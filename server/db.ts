import path from 'node:path';
import { createClient, type ResultSet } from '@libsql/client/http';
import { hashPassword } from './auth.js';
import { DATA_DIR, ensureStorageDirs } from './paths.js';

export type SqlParam = string | number | null;

export interface RunResult {
  lastInsertRowid: number;
  changes: number;
}

export interface DbQueryExecutor {
  get<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T | undefined>;
  all<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T[]>;
  run(sql: string, params?: SqlParam[]): Promise<RunResult>;
}

export interface DbAdapter extends DbQueryExecutor {
  readonly mode: 'turso' | 'sqlite';
  exec(sql: string): Promise<void>;
  transaction<T>(fn: (tx: DbQueryExecutor) => Promise<T>): Promise<T>;
  close(): void;
}

function mapResultRows<T>(res: ResultSet): T[] {
  return res.rows.map((row) =>
    Object.fromEntries(res.columns.map((col, idx) => [col, row[idx]])) as T
  );
}

function createTursoAdapter(rawUrl: string, authToken?: string): DbAdapter {
  const url = rawUrl.replace(/^libsql:\/\//i, 'https://');
  const client = createClient({
    url,
    authToken: authToken?.trim() || undefined,
  });

  const makeExecutor = (
    executeFn: (stmt: { sql: string; args: SqlParam[] }) => Promise<ResultSet>
  ): DbQueryExecutor => ({
    async get<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T | undefined> {
      const res = await executeFn({ sql, args: params });
      if (res.rows.length === 0) return undefined;
      return mapResultRows<T>(res)[0];
    },
    async all<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T[]> {
      const res = await executeFn({ sql, args: params });
      return mapResultRows<T>(res);
    },
    async run(sql: string, params: SqlParam[] = []): Promise<RunResult> {
      const res = await executeFn({ sql, args: params });
      return {
        lastInsertRowid: Number(res.lastInsertRowid ?? 0),
        changes: Number(res.rowsAffected ?? 0),
      };
    },
  });

  const baseExecutor = makeExecutor((stmt) => client.execute(stmt));

  return {
    mode: 'turso',
    ...baseExecutor,
    async exec(sql: string): Promise<void> {
      await client.executeMultiple(sql);
    },
    async transaction<T>(fn: (tx: DbQueryExecutor) => Promise<T>): Promise<T> {
      const tx = await client.transaction('write');
      const txExec = makeExecutor((stmt) => tx.execute(stmt));
      try {
        const result = await fn(txExec);
        await tx.commit();
        return result;
      } catch (err) {
        try {
          await tx.rollback();
        } catch {
          // ignore rollback error
        }
        throw err;
      } finally {
        tx.close();
      }
    },
    close(): void {
      client.close();
    },
  };
}

async function createLocalSqliteAdapter(): Promise<DbAdapter> {
  ensureStorageDirs();
  const { DatabaseSync } = await import('node:sqlite');
  const dbPath = path.join(DATA_DIR, 'rj-shoes.db');
  const sqlite = new DatabaseSync(dbPath);
  sqlite.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
  `);

  const executor: DbQueryExecutor = {
    async get<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T | undefined> {
      const row = sqlite.prepare(sql).get(...params);
      if (!row) return undefined;
      return { ...(row as Record<string, unknown>) } as T;
    },
    async all<T = Record<string, unknown>>(sql: string, params: SqlParam[] = []): Promise<T[]> {
      const rows = sqlite.prepare(sql).all(...params);
      return rows.map((row) => ({ ...(row as Record<string, unknown>) }) as T);
    },
    async run(sql: string, params: SqlParam[] = []): Promise<RunResult> {
      const res = sqlite.prepare(sql).run(...params);
      return {
        lastInsertRowid: Number(res.lastInsertRowid ?? 0),
        changes: Number(res.changes ?? 0),
      };
    },
  };

  let txQueue: Promise<unknown> = Promise.resolve();

  return {
    mode: 'sqlite',
    ...executor,
    async exec(sql: string): Promise<void> {
      sqlite.exec(sql);
    },
    transaction<T>(fn: (tx: DbQueryExecutor) => Promise<T>): Promise<T> {
      const runTx = async () => {
        sqlite.exec('BEGIN');
        try {
          const result = await fn(executor);
          sqlite.exec('COMMIT');
          return result;
        } catch (err) {
          try {
            sqlite.exec('ROLLBACK');
          } catch {
            // ignore rollback error
          }
          throw err;
        }
      };

      const next = txQueue.then(runTx, runTx);
      txQueue = next.catch(() => undefined);
      return next;
    },
    close(): void {
      sqlite.close();
    },
  };
}

let activeAdapter: DbAdapter | null = null;
let adapterPromise: Promise<DbAdapter> | null = null;

async function getAdapter(): Promise<DbAdapter> {
  if (activeAdapter) return activeAdapter;
  if (!adapterPromise) {
    adapterPromise = (async () => {
      const tursoUrl = process.env.TURSO_DATABASE_URL?.trim();
      const adapter = tursoUrl
        ? createTursoAdapter(tursoUrl, process.env.TURSO_AUTH_TOKEN)
        : await createLocalSqliteAdapter();
      activeAdapter = adapter;
      return adapter;
    })().catch((err) => {
      adapterPromise = null;
      throw err;
    });
  }
  return adapterPromise;
}

export const db: DbAdapter = {
  get mode(): 'turso' | 'sqlite' {
    return process.env.TURSO_DATABASE_URL?.trim() ? 'turso' : 'sqlite';
  },
  async get<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T | undefined> {
    return (await getAdapter()).get<T>(sql, params);
  },
  async all<T = Record<string, unknown>>(sql: string, params?: SqlParam[]): Promise<T[]> {
    return (await getAdapter()).all<T>(sql, params);
  },
  async run(sql: string, params?: SqlParam[]): Promise<RunResult> {
    return (await getAdapter()).run(sql, params);
  },
  async exec(sql: string): Promise<void> {
    return (await getAdapter()).exec(sql);
  },
  async transaction<T>(fn: (tx: DbQueryExecutor) => Promise<T>): Promise<T> {
    return (await getAdapter()).transaction(fn);
  },
  close(): void {
    activeAdapter?.close();
    activeAdapter = null;
    adapterPromise = null;
  },
};

export async function initSchema(): Promise<void> {
  await db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'admin',
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS categories (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      urdu_name TEXT NOT NULL DEFAULT '',
      slug TEXT NOT NULL UNIQUE,
      image_url TEXT NOT NULL DEFAULT '',
      display_order INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      urdu_name TEXT NOT NULL DEFAULT '',
      slug TEXT NOT NULL UNIQUE,
      sku TEXT NOT NULL DEFAULT '',
      description TEXT NOT NULL DEFAULT '',
      price INTEGER NOT NULL,
      compare_at_price INTEGER,
      category_id INTEGER NOT NULL,
      image_url TEXT NOT NULL DEFAULT '',
      gallery_json TEXT NOT NULL DEFAULT '[]',
      sizes_json TEXT NOT NULL DEFAULT '[]',
      colors_json TEXT NOT NULL DEFAULT '[]',
      stock INTEGER NOT NULL DEFAULT 0,
      badge TEXT NOT NULL DEFAULT '',
      is_featured INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      rating REAL NOT NULL DEFAULT 4.8,
      review_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (category_id) REFERENCES categories(id) ON DELETE RESTRICT
    );

    CREATE TABLE IF NOT EXISTS orders (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_number TEXT NOT NULL UNIQUE,
      customer_name TEXT NOT NULL,
      customer_phone TEXT NOT NULL,
      customer_email TEXT NOT NULL DEFAULT '',
      city TEXT NOT NULL DEFAULT 'Karachi',
      area TEXT NOT NULL DEFAULT '',
      address TEXT NOT NULL,
      notes TEXT NOT NULL DEFAULT '',
      payment_method TEXT NOT NULL DEFAULT 'cod',
      payment_status TEXT NOT NULL DEFAULT 'unpaid',
      status TEXT NOT NULL DEFAULT 'pending',
      subtotal INTEGER NOT NULL,
      delivery_fee INTEGER NOT NULL DEFAULT 0,
      discount_amount INTEGER NOT NULL DEFAULT 0,
      coupon_code TEXT NOT NULL DEFAULT '',
      total_amount INTEGER NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      updated_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS order_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      order_id INTEGER NOT NULL,
      product_id INTEGER,
      product_name TEXT NOT NULL,
      product_image TEXT NOT NULL DEFAULT '',
      size TEXT NOT NULL DEFAULT '',
      color TEXT NOT NULL DEFAULT '',
      unit_price INTEGER NOT NULL,
      quantity INTEGER NOT NULL,
      line_total INTEGER NOT NULL,
      FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE SET NULL
    );

    CREATE TABLE IF NOT EXISTS coupons (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      code TEXT NOT NULL UNIQUE,
      discount_type TEXT NOT NULL DEFAULT 'percent',
      discount_value INTEGER NOT NULL,
      min_order_amount INTEGER NOT NULL DEFAULT 0,
      is_active INTEGER NOT NULL DEFAULT 1,
      usage_count INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS reviews (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      product_id INTEGER NOT NULL,
      customer_name TEXT NOT NULL,
      city TEXT NOT NULL DEFAULT 'Karachi',
      rating INTEGER NOT NULL,
      comment TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now')),
      FOREIGN KEY (product_id) REFERENCES products(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS contact_messages (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      email TEXT NOT NULL DEFAULT '',
      subject TEXT NOT NULL DEFAULT '',
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS store_settings (
      key TEXT PRIMARY KEY,
      value TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS media_files (
      filename TEXT PRIMARY KEY,
      mime_type TEXT NOT NULL,
      data_base64 TEXT NOT NULL,
      created_at TEXT NOT NULL DEFAULT (datetime('now'))
    );
  `);
}

export async function seedDatabase(): Promise<void> {
  const userRow = await db.get<{ count: number | string }>('SELECT COUNT(*) AS count FROM users');
  const userCount = Number(userRow?.count ?? 0);
  if (userCount === 0) {
    const adminEmail = process.env.ADMIN_EMAIL?.trim() || 'admin@rjshoes.pk';
    const adminPassword = process.env.ADMIN_PASSWORD?.trim() || 'Admin@123';
    await db.run('INSERT INTO users (name, email, password_hash, role) VALUES (?, ?, ?, ?)', [
      'RJ Admin',
      adminEmail,
      hashPassword(adminPassword),
      'admin',
    ]);
  }

  const catRow = await db.get<{ count: number | string }>('SELECT COUNT(*) AS count FROM categories');
  const catCount = Number(catRow?.count ?? 0);
  if (catCount === 0) {
    const categories = [
      {
        name: "Men's Shoes",
        urdu_name: 'مردوں کے جوتے',
        slug: 'mens-shoes',
        image_url: '/images/mens-black-oxford.jpg',
        display_order: 1,
      },
      {
        name: "Women's Shoes",
        urdu_name: 'خواتین کے جوتے',
        slug: 'womens-shoes',
        image_url: '/images/womens-nude-flats.jpg',
        display_order: 2,
      },
      {
        name: "Kids' Shoes",
        urdu_name: 'بچوں کے جوتے',
        slug: 'kids-shoes',
        image_url: '/images/kids-sports.jpg',
        display_order: 3,
      },
      {
        name: 'Sports Shoes',
        urdu_name: 'اسپورٹس جوتے',
        slug: 'sports-shoes',
        image_url: '/images/sports-neon.jpg',
        display_order: 4,
      },
      {
        name: 'Casual Shoes',
        urdu_name: 'کیژول جوتے',
        slug: 'casual-shoes',
        image_url: '/images/formal-brown.jpg',
        display_order: 5,
      },
      {
        name: 'Sandals & Slippers',
        urdu_name: 'چپل اور سینڈل',
        slug: 'sandals-slippers',
        image_url: '/images/sandals-black.jpg',
        display_order: 6,
      },
    ];

    for (const c of categories) {
      await db.run(
        'INSERT INTO categories (name, urdu_name, slug, image_url, display_order) VALUES (?, ?, ?, ?, ?)',
        [c.name, c.urdu_name, c.slug, c.image_url, c.display_order]
      );
    }
  }

  const prodRow = await db.get<{ count: number | string }>('SELECT COUNT(*) AS count FROM products');
  const prodCount = Number(prodRow?.count ?? 0);
  if (prodCount === 0) {
    const getCatId = async (slug: string): Promise<number> => {
      const row = await db.get<{ id: number }>('SELECT id FROM categories WHERE slug = ?', [slug]);
      return row ? Number(row.id) : 1;
    };

    const products = [
      {
        name: 'Nike Running Shoes',
        urdu_name: 'نائکی رننگ جوتے',
        slug: 'nike-running-shoes',
        sku: 'RJ-SPR-001',
        description:
          'Lightweight breathable mesh running shoes engineered with a responsive cushioned EVA sole for everyday jogging, gym workouts, and long walks in Karachi.',
        price: 3499,
        compare_at_price: 4299,
        category_id: await getCatId('sports-shoes'),
        image_url: '/images/nike-running.jpg',
        sizes_json: JSON.stringify(['6', '7', '8', '9', '10', '11']),
        colors_json: JSON.stringify(['Jet Black / White', 'Charcoal']),
        stock: 25,
        badge: 'Best Seller',
        is_featured: 1,
        rating: 4.9,
        review_count: 2,
      },
      {
        name: 'Adidas Classic Shoes',
        urdu_name: 'ایڈیڈاس کلاسک جوتے',
        slug: 'adidas-classic-shoes',
        sku: 'RJ-CAS-002',
        description:
          'Crisp white synthetic leather court sneakers featuring signature three-stripe contrast detailing and a non-slip rubber cupsole for all-day street style.',
        price: 3999,
        compare_at_price: 4699,
        category_id: await getCatId('casual-shoes'),
        image_url: '/images/adidas-classic.jpg',
        sizes_json: JSON.stringify(['6', '7', '8', '9', '10', '11']),
        colors_json: JSON.stringify(['White / Black Stripes']),
        stock: 18,
        badge: 'Best Seller',
        is_featured: 1,
        rating: 4.8,
        review_count: 1,
      },
      {
        name: 'Kids Sports Shoes',
        urdu_name: 'بچوں کے اسپورٹس جوتے',
        slug: 'kids-sports-shoes',
        sku: 'RJ-KID-003',
        description:
          'Fun, vibrant blue and red athletic sneakers for active kids. Easy-fasten dual velcro straps, padded ankle collar, and high-grip cushioned sole.',
        price: 1999,
        compare_at_price: 2499,
        category_id: await getCatId('kids-shoes'),
        image_url: '/images/kids-sports.jpg',
        sizes_json: JSON.stringify(['1', '2', '3', '4', '5']),
        colors_json: JSON.stringify(['Royal Blue / Red']),
        stock: 30,
        badge: 'Hot',
        is_featured: 1,
        rating: 4.9,
        review_count: 1,
      },
      {
        name: 'Girls Shoes',
        urdu_name: 'بچیوں کے جوتے',
        slug: 'girls-shoes',
        sku: 'RJ-KID-004',
        description:
          'Adorable pastel pink strap sneakers with delicate bow accent and ultra-soft memory-foam insole designed for comfort at school and outings.',
        price: 1799,
        compare_at_price: 2199,
        category_id: await getCatId('kids-shoes'),
        image_url: '/images/girls-pink.jpg',
        sizes_json: JSON.stringify(['1', '2', '3', '4', '5']),
        colors_json: JSON.stringify(['Pastel Pink']),
        stock: 22,
        badge: 'Popular',
        is_featured: 1,
        rating: 4.8,
        review_count: 1,
      },
      {
        name: 'Formal Shoes',
        urdu_name: 'فارمل لیدر جوتے',
        slug: 'formal-shoes',
        sku: 'RJ-MEN-005',
        description:
          'Hand-finished tan brown slip-on leather loafers with cushioned arch support—perfect for office wear, Eid gatherings, and formal occasions.',
        price: 3299,
        compare_at_price: 3999,
        category_id: await getCatId('mens-shoes'),
        image_url: '/images/formal-brown.jpg',
        sizes_json: JSON.stringify(['7', '8', '9', '10', '11']),
        colors_json: JSON.stringify(['Tan Brown']),
        stock: 16,
        badge: 'Premium',
        is_featured: 1,
        rating: 4.7,
        review_count: 1,
      },
      {
        name: 'Classic Black Oxford',
        urdu_name: 'کلاسک بلیک آکسفورڈ',
        slug: 'classic-black-oxford',
        sku: 'RJ-MEN-006',
        description:
          'Timeless glossy black lace-up Oxford dress shoes crafted for weddings, corporate meetings, and sharp formal dressing.',
        price: 3699,
        compare_at_price: 4200,
        category_id: await getCatId('mens-shoes'),
        image_url: '/images/mens-black-oxford.jpg',
        sizes_json: JSON.stringify(['7', '8', '9', '10', '11']),
        colors_json: JSON.stringify(['Jet Black']),
        stock: 14,
        badge: 'Formal',
        is_featured: 0,
        rating: 4.8,
        review_count: 0,
      },
      {
        name: 'Blush Bow Ballet Flats',
        urdu_name: 'خواتین کی بیلے فلیٹس',
        slug: 'blush-bow-ballet-flats',
        sku: 'RJ-WOM-007',
        description:
          'Graceful blush-nude women’s ballet flats with soft cushioned lining and signature bow front—lightweight comfort from morning to evening.',
        price: 2199,
        compare_at_price: 2699,
        category_id: await getCatId('womens-shoes'),
        image_url: '/images/womens-nude-flats.jpg',
        sizes_json: JSON.stringify(['5', '6', '7', '8', '9']),
        colors_json: JSON.stringify(['Blush Nude', 'Cream']),
        stock: 20,
        badge: 'New',
        is_featured: 0,
        rating: 4.9,
        review_count: 0,
      },
      {
        name: 'Neon Pro Sports Runner',
        urdu_name: 'نیون پرو اسپورٹس رنر',
        slug: 'neon-pro-sports-runner',
        sku: 'RJ-SPR-008',
        description:
          'High-energy black and neon lime running shoes built with shock-absorbing heel pods and breathable knit upper for serious training.',
        price: 3799,
        compare_at_price: 4499,
        category_id: await getCatId('sports-shoes'),
        image_url: '/images/sports-neon.jpg',
        sizes_json: JSON.stringify(['7', '8', '9', '10', '11']),
        colors_json: JSON.stringify(['Black / Neon Lime']),
        stock: 12,
        badge: 'Trending',
        is_featured: 0,
        rating: 4.7,
        review_count: 0,
      },
      {
        name: 'Tan Leather Casual Loafer',
        urdu_name: 'ٹین کیژول لوفر',
        slug: 'tan-leather-casual-loafer',
        sku: 'RJ-CAS-009',
        description:
          'Smart-casual brown loafers pairing effortlessly with jeans or chinos, offering flexible traction and breathable inner lining.',
        price: 2999,
        compare_at_price: 3500,
        category_id: await getCatId('casual-shoes'),
        image_url: '/images/formal-brown.jpg',
        sizes_json: JSON.stringify(['7', '8', '9', '10', '11']),
        colors_json: JSON.stringify(['Cognac Tan']),
        stock: 15,
        badge: '',
        is_featured: 0,
        rating: 4.6,
        review_count: 0,
      },
      {
        name: 'Karachi Comfort Leather Sandals',
        urdu_name: 'آرام دہ لیدر سینڈل',
        slug: 'karachi-comfort-leather-sandals',
        sku: 'RJ-SND-010',
        description:
          'Durable black leather strap comfort sandals tailored for Pakistan’s warm weather with ergonomic contoured footbed and adjustable grip.',
        price: 1899,
        compare_at_price: 2299,
        category_id: await getCatId('sandals-slippers'),
        image_url: '/images/sandals-black.jpg',
        sizes_json: JSON.stringify(['7', '8', '9', '10', '11']),
        colors_json: JSON.stringify(['Classic Black']),
        stock: 28,
        badge: 'Comfort',
        is_featured: 0,
        rating: 4.8,
        review_count: 0,
      },
    ];

    const insertProdSql = `
      INSERT INTO products (
        name, urdu_name, slug, sku, description, price, compare_at_price,
        category_id, image_url, gallery_json, sizes_json, colors_json,
        stock, badge, is_featured, is_active, rating, review_count
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, ?, ?)
    `;

    for (const p of products) {
      await db.run(insertProdSql, [
        p.name,
        p.urdu_name,
        p.slug,
        p.sku,
        p.description,
        p.price,
        p.compare_at_price,
        p.category_id,
        p.image_url,
        JSON.stringify([p.image_url]),
        p.sizes_json,
        p.colors_json,
        p.stock,
        p.badge,
        p.is_featured,
        p.rating,
        p.review_count,
      ]);
    }

    const firstProd = await db.get<{ id: number }>('SELECT id FROM products WHERE slug = ?', ['nike-running-shoes']);
    const secondProd = await db.get<{ id: number }>('SELECT id FROM products WHERE slug = ?', ['adidas-classic-shoes']);
    const thirdProd = await db.get<{ id: number }>('SELECT id FROM products WHERE slug = ?', ['kids-sports-shoes']);
    const fourthProd = await db.get<{ id: number }>('SELECT id FROM products WHERE slug = ?', ['girls-shoes']);
    const fifthProd = await db.get<{ id: number }>('SELECT id FROM products WHERE slug = ?', ['formal-shoes']);

    const insertReviewSql =
      'INSERT INTO reviews (product_id, customer_name, city, rating, comment) VALUES (?, ?, ?, ?, ?)';
    if (firstProd) {
      await db.run(insertReviewSql, [
        firstProd.id,
        'Bilal Ahmed',
        'Karachi (Gulshan)',
        5,
        'Bohat hi aaramdeh aur lightweight shoes hain, same-day delivery mil gayi!',
      ]);
      await db.run(insertReviewSql, [
        firstProd.id,
        'Hamza Raza',
        'Karachi (DHA)',
        5,
        'Quality is top-notch for Rs. 3,499. Sole cushioning is super comfortable.',
      ]);
    }
    if (secondProd) {
      await db.run(insertReviewSql, [
        secondProd.id,
        'Usman Tariq',
        'Lahore',
        5,
        'Clean white finish aur stitching zabardast hai. Totally worth it.',
      ]);
    }
    if (thirdProd) {
      await db.run(insertReviewSql, [
        thirdProd.id,
        'Sadia Kamran',
        'Karachi (Clifton)',
        5,
        'My son loves these! Velcro straps are easy and sturdy.',
      ]);
    }
    if (fourthProd) {
      await db.run(insertReviewSql, [
        fourthProd.id,
        'Ayesha Noor',
        'Karachi (North Nazimabad)',
        5,
        'Color bilkul picture jaisa hai, boht cute aur soft hain.',
      ]);
    }
    if (fifthProd) {
      await db.run(insertReviewSql, [
        fifthProd.id,
        'Faisal Siddiqui',
        'Islamabad',
        5,
        'Office wear ke liye best loafers hain, finish bohat classy hai.',
      ]);
    }
  }

  const couponRow = await db.get<{ count: number | string }>('SELECT COUNT(*) AS count FROM coupons');
  const couponCount = Number(couponRow?.count ?? 0);
  if (couponCount === 0) {
    await db.run(
      'INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, is_active, usage_count) VALUES (?, ?, ?, ?, 1, ?)',
      ['RJ10', 'percent', 10, 1500, 1]
    );
    await db.run(
      'INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, is_active, usage_count) VALUES (?, ?, ?, ?, 1, ?)',
      ['KARACHI200', 'fixed', 200, 2000, 0]
    );
  }

  const orderRow = await db.get<{ count: number | string }>('SELECT COUNT(*) AS count FROM orders');
  const orderCount = Number(orderRow?.count ?? 0);
  if (orderCount === 0) {
    const p1 = await db.get<{ id: number; name: string; image_url: string; price: number }>(
      'SELECT id, name, image_url, price FROM products WHERE slug = ?',
      ['nike-running-shoes']
    );
    const p2 = await db.get<{ id: number; name: string; image_url: string; price: number }>(
      'SELECT id, name, image_url, price FROM products WHERE slug = ?',
      ['kids-sports-shoes']
    );

    if (p1) {
      const o1 = await db.run(
        `INSERT INTO orders (
          order_number, customer_name, customer_phone, customer_email, city, area, address,
          notes, payment_method, payment_status, status, subtotal, delivery_fee, discount_amount, coupon_code, total_amount
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'cod', 'paid', 'delivered', ?, 200, 0, '', ?)`,
        [
          'RJ-2026-1001',
          'Zainab Malik',
          '03001234567',
          'zainab@example.com',
          'Karachi',
          'Gulshan-e-Iqbal Block 13-D',
          'House 42-B, Street 4, Near Disco Bakery',
          'Call before delivery please',
          p1.price,
          p1.price + 200,
        ]
      );

      await db.run(
        'INSERT INTO order_items (order_id, product_id, product_name, product_image, size, color, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [o1.lastInsertRowid, p1.id, p1.name, p1.image_url, '8', 'Jet Black / White', p1.price, 1, p1.price]
      );
    }

    if (p2) {
      const o2 = await db.run(
        `INSERT INTO orders (
          order_number, customer_name, customer_phone, customer_email, city, area, address,
          notes, payment_method, payment_status, status, subtotal, delivery_fee, discount_amount, coupon_code, total_amount
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'cod', 'unpaid', 'pending', ?, 200, 200, 'RJ10', ?)`,
        [
          'RJ-2026-1002',
          'Saad Qureshi',
          '03219876543',
          '',
          'Karachi',
          'PECHS Block 6',
          'Flat 302, Noor Residency, Shahrah-e-Faisal',
          'Evening delivery preferred',
          p2.price,
          p2.price,
        ]
      );

      await db.run(
        'INSERT INTO order_items (order_id, product_id, product_name, product_image, size, color, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
        [o2.lastInsertRowid, p2.id, p2.name, p2.image_url, '3', 'Royal Blue / Red', p2.price, 1, p2.price]
      );
    }
  }

  const settingsDefaults: Record<string, string> = {
    store_name: 'RJ Shoes',
    tagline: 'Fashion bhi, Aaram bhi',
    hero_subtitle: 'Har Kadam Mein Style...',
    whatsapp_number: '03222178251',
    whatsapp_intl: '923222178251',
    delivery_fee_karachi: '200',
    delivery_fee_nationwide: '300',
    free_delivery_threshold: '5000',
    announcement_text: 'Free Delivery in Karachi on orders above Rs. 5,000 • Use code RJ10 for 10% OFF!',
    store_address: 'Saddar & Tariq Road Footwear Market, Karachi, Pakistan',
  };

  for (const [k, v] of Object.entries(settingsDefaults)) {
    await db.run('INSERT OR IGNORE INTO store_settings (key, value) VALUES (?, ?)', [k, v]);
  }
}

export async function initDatabase(): Promise<void> {
  await initSchema();
  await seedDatabase();
}

let initPromise: Promise<void> | null = null;

export function ensureDatabaseReady(): Promise<void> {
  if (!initPromise) {
    initPromise = initDatabase().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}
