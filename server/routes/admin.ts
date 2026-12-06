import path from 'node:path';
import { Router } from 'express';
import multer from 'multer';
import { asyncHandler } from '../asyncHandler.js';
import { requireAdmin } from '../auth.js';
import { db } from '../db.js';
import { formatProduct, getSettingsMap } from './storefront.js';

const router = Router();
router.use(requireAdmin);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/png', 'image/webp', 'image/gif'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new Error('Only JPG, PNG, WEBP, or GIF images are allowed.'));
    }
  },
});

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function uniqueProductSlug(baseName: string, excludeId?: number): Promise<string> {
  const base = slugify(baseName) || `shoe-${Date.now()}`;
  let candidate = base;
  let idx = 2;
  while (true) {
    const row = excludeId
      ? await db.get<{ id: number }>('SELECT id FROM products WHERE slug = ? AND id != ?', [
          candidate,
          excludeId,
        ])
      : await db.get<{ id: number }>('SELECT id FROM products WHERE slug = ?', [candidate]);
    if (!row) return candidate;
    candidate = `${base}-${idx++}`;
  }
}

async function uniqueCategorySlug(baseName: string, excludeId?: number): Promise<string> {
  const base = slugify(baseName) || `category-${Date.now()}`;
  let candidate = base;
  let idx = 2;
  while (true) {
    const row = excludeId
      ? await db.get<{ id: number }>('SELECT id FROM categories WHERE slug = ? AND id != ?', [
          candidate,
          excludeId,
        ])
      : await db.get<{ id: number }>('SELECT id FROM categories WHERE slug = ?', [candidate]);
    if (!row) return candidate;
    candidate = `${base}-${idx++}`;
  }
}

router.post(
  '/upload',
  upload.single('image'),
  asyncHandler(async (req, res) => {
    if (!req.file) {
      res.status(400).json({ error: 'No image file uploaded.' });
      return;
    }

    const ext = path.extname(req.file.originalname).toLowerCase() || '.png';
    const base =
      path
        .basename(req.file.originalname, ext)
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, '-')
        .slice(0, 40) || 'image';
    const filename = `${Date.now()}-${base}${ext}`;

    await db.run(
      'INSERT OR REPLACE INTO media_files (filename, mime_type, data_base64) VALUES (?, ?, ?)',
      [filename, req.file.mimetype, req.file.buffer.toString('base64')]
    );

    res.json({ url: `/uploads/${filename}` });
  })
);

router.get(
  '/analytics',
  asyncHandler(async (_req, res) => {
    const revenueRow = await db.get<{ totalRevenue: number | string }>(
      "SELECT COALESCE(SUM(total_amount), 0) AS totalRevenue FROM orders WHERE status != 'cancelled'"
    );
    const ordersCount = await db.get<{ count: number | string }>('SELECT COUNT(*) AS count FROM orders');
    const pendingCount = await db.get<{ count: number | string }>(
      "SELECT COUNT(*) AS count FROM orders WHERE status = 'pending'"
    );
    const deliveredCount = await db.get<{ count: number | string }>(
      "SELECT COUNT(*) AS count FROM orders WHERE status = 'delivered'"
    );
    const productsCount = await db.get<{ count: number | string }>(
      'SELECT COUNT(*) AS count FROM products'
    );
    const lowStockItems = await db.all(
      'SELECT id, name, sku, stock, image_url, price FROM products WHERE stock <= 5 ORDER BY stock ASC LIMIT 8'
    );
    const unreadMessages = await db.get<{ count: number | string }>(
      'SELECT COUNT(*) AS count FROM contact_messages WHERE is_read = 0'
    );

    const statusBreakdown = await db.all('SELECT status, COUNT(*) AS count FROM orders GROUP BY status');
    const recentOrders = await db.all('SELECT * FROM orders ORDER BY id DESC LIMIT 6');
    const topProducts = await db.all(
      `SELECT oi.product_name, SUM(oi.quantity) AS units_sold, SUM(oi.line_total) AS revenue
       FROM order_items oi
       JOIN orders o ON o.id = oi.order_id
       WHERE o.status != 'cancelled'
       GROUP BY oi.product_name
       ORDER BY units_sold DESC
       LIMIT 5`
    );

    res.json({
      kpis: {
        totalRevenue: Number(revenueRow?.totalRevenue ?? 0),
        totalOrders: Number(ordersCount?.count ?? 0),
        pendingOrders: Number(pendingCount?.count ?? 0),
        deliveredOrders: Number(deliveredCount?.count ?? 0),
        totalProducts: Number(productsCount?.count ?? 0),
        lowStockCount: lowStockItems.length,
        unreadMessages: Number(unreadMessages?.count ?? 0),
      },
      statusBreakdown,
      lowStockItems,
      recentOrders,
      topProducts,
    });
  })
);

router.get(
  '/products',
  asyncHandler(async (req, res) => {
    const { search, category } = req.query as { search?: string; category?: string };
    const where: string[] = ['1 = 1'];
    const params: Array<string | number> = [];

    if (search && search.trim()) {
      where.push('(LOWER(p.name) LIKE ? OR LOWER(p.sku) LIKE ? OR p.urdu_name LIKE ?)');
      const term = `%${search.trim().toLowerCase()}%`;
      params.push(term, term, `%${search.trim()}%`);
    }

    if (category && category !== 'all') {
      where.push('p.category_id = ?');
      params.push(Number(category));
    }

    const rows = await db.all<Parameters<typeof formatProduct>[0]>(
      `SELECT p.*, c.name AS category_name, c.urdu_name AS category_urdu_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE ${where.join(' AND ')}
       ORDER BY p.id DESC`,
      params
    );

    res.json({ products: rows.map(formatProduct) });
  })
);

router.post(
  '/products',
  asyncHandler(async (req, res) => {
    const {
      name,
      urdu_name,
      sku,
      description,
      price,
      compare_at_price,
      category_id,
      image_url,
      gallery,
      sizes,
      colors,
      stock,
      badge,
      is_featured,
      is_active,
    } = req.body as {
      name?: string;
      urdu_name?: string;
      sku?: string;
      description?: string;
      price?: number;
      compare_at_price?: number | null;
      category_id?: number;
      image_url?: string;
      gallery?: string[];
      sizes?: string[];
      colors?: string[];
      stock?: number;
      badge?: string;
      is_featured?: boolean;
      is_active?: boolean;
    };

    if (!name?.trim() || price === undefined || Number(price) < 0 || !category_id) {
      res.status(400).json({ error: 'Product name, valid price, and category are required.' });
      return;
    }

    const slug = await uniqueProductSlug(name);
    const generatedSku = sku?.trim() || `RJ-${Date.now().toString().slice(-6)}`;
    const primaryImage = (image_url || '/images/nike-running.jpg').trim();
    const galleryArr = Array.isArray(gallery) && gallery.length > 0 ? gallery : [primaryImage];
    const sizesArr = Array.isArray(sizes) ? sizes : ['7', '8', '9', '10'];
    const colorsArr = Array.isArray(colors) ? colors : ['Black'];

    const result = await db.run(
      `INSERT INTO products (
        name, urdu_name, slug, sku, description, price, compare_at_price,
        category_id, image_url, gallery_json, sizes_json, colors_json,
        stock, badge, is_featured, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        name.trim(),
        (urdu_name || '').trim(),
        slug,
        generatedSku,
        (description || '').trim(),
        Math.round(Number(price)),
        compare_at_price ? Math.round(Number(compare_at_price)) : null,
        Number(category_id),
        primaryImage,
        JSON.stringify(galleryArr),
        JSON.stringify(sizesArr),
        JSON.stringify(colorsArr),
        Math.max(0, Math.round(Number(stock) || 0)),
        (badge || '').trim(),
        is_featured ? 1 : 0,
        is_active === false ? 0 : 1,
      ]
    );

    const created = await db.get<Parameters<typeof formatProduct>[0]>(
      `SELECT p.*, c.name AS category_name, c.urdu_name AS category_urdu_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`,
      [Number(result.lastInsertRowid)]
    );

    res.status(201).json({ product: formatProduct(created!) });
  })
);

router.put(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const existing = await db.get<Record<string, unknown>>('SELECT * FROM products WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const {
      name,
      urdu_name,
      sku,
      description,
      price,
      compare_at_price,
      category_id,
      image_url,
      gallery,
      sizes,
      colors,
      stock,
      badge,
      is_featured,
      is_active,
    } = req.body as {
      name?: string;
      urdu_name?: string;
      sku?: string;
      description?: string;
      price?: number;
      compare_at_price?: number | null;
      category_id?: number;
      image_url?: string;
      gallery?: string[];
      sizes?: string[];
      colors?: string[];
      stock?: number;
      badge?: string;
      is_featured?: boolean;
      is_active?: boolean;
    };

    if (!name?.trim() || price === undefined || Number(price) < 0 || !category_id) {
      res.status(400).json({ error: 'Product name, valid price, and category are required.' });
      return;
    }

    const slug = await uniqueProductSlug(name, id);
    const primaryImage = (image_url || String(existing.image_url)).trim();
    const galleryArr = Array.isArray(gallery) && gallery.length > 0 ? gallery : [primaryImage];
    const sizesArr = Array.isArray(sizes) ? sizes : ['7', '8', '9', '10'];
    const colorsArr = Array.isArray(colors) ? colors : ['Black'];

    await db.run(
      `UPDATE products SET
        name = ?, urdu_name = ?, slug = ?, sku = ?, description = ?, price = ?,
        compare_at_price = ?, category_id = ?, image_url = ?, gallery_json = ?,
        sizes_json = ?, colors_json = ?, stock = ?, badge = ?,
        is_featured = ?, is_active = ?, updated_at = datetime('now')
       WHERE id = ?`,
      [
        name.trim(),
        (urdu_name || '').trim(),
        slug,
        (sku || String(existing.sku || '')).trim(),
        (description || '').trim(),
        Math.round(Number(price)),
        compare_at_price ? Math.round(Number(compare_at_price)) : null,
        Number(category_id),
        primaryImage,
        JSON.stringify(galleryArr),
        JSON.stringify(sizesArr),
        JSON.stringify(colorsArr),
        Math.max(0, Math.round(Number(stock) || 0)),
        (badge || '').trim(),
        is_featured ? 1 : 0,
        is_active === false ? 0 : 1,
        id,
      ]
    );

    const updated = await db.get<Parameters<typeof formatProduct>[0]>(
      `SELECT p.*, c.name AS category_name, c.urdu_name AS category_urdu_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.id = ?`,
      [id]
    );

    res.json({ product: formatProduct(updated!) });
  })
);

router.delete(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const result = await db.run('DELETE FROM products WHERE id = ?', [id]);
    if (Number(result.changes) === 0) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }
    res.json({ ok: true });
  })
);

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const rows = await db.all(
      `SELECT c.*, COUNT(p.id) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.display_order ASC, c.id ASC`
    );
    res.json({ categories: rows });
  })
);

router.post(
  '/categories',
  asyncHandler(async (req, res) => {
    const { name, urdu_name, image_url, display_order } = req.body as {
      name?: string;
      urdu_name?: string;
      image_url?: string;
      display_order?: number;
    };
    if (!name?.trim()) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const slug = await uniqueCategorySlug(name);
    const result = await db.run(
      'INSERT INTO categories (name, urdu_name, slug, image_url, display_order) VALUES (?, ?, ?, ?, ?)',
      [name.trim(), (urdu_name || '').trim(), slug, (image_url || '').trim(), Number(display_order) || 0]
    );

    const created = await db.get('SELECT * FROM categories WHERE id = ?', [
      Number(result.lastInsertRowid),
    ]);
    res.status(201).json({ category: created });
  })
);

router.put(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const { name, urdu_name, image_url, display_order } = req.body as {
      name?: string;
      urdu_name?: string;
      image_url?: string;
      display_order?: number;
    };
    if (!name?.trim()) {
      res.status(400).json({ error: 'Category name is required.' });
      return;
    }
    const slug = await uniqueCategorySlug(name, id);
    const result = await db.run(
      'UPDATE categories SET name = ?, urdu_name = ?, slug = ?, image_url = ?, display_order = ? WHERE id = ?',
      [name.trim(), (urdu_name || '').trim(), slug, (image_url || '').trim(), Number(display_order) || 0, id]
    );

    if (Number(result.changes) === 0) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    const updated = await db.get('SELECT * FROM categories WHERE id = ?', [id]);
    res.json({ category: updated });
  })
);

router.delete(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const usage = await db.get<{ count: number | string }>(
      'SELECT COUNT(*) AS count FROM products WHERE category_id = ?',
      [id]
    );
    const count = Number(usage?.count ?? 0);
    if (count > 0) {
      res.status(400).json({
        error: `Cannot delete category with ${count} assigned product(s). Reassign or delete those products first.`,
      });
      return;
    }
    const result = await db.run('DELETE FROM categories WHERE id = ?', [id]);
    if (Number(result.changes) === 0) {
      res.status(404).json({ error: 'Category not found.' });
      return;
    }
    res.json({ ok: true });
  })
);

router.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const { status, search } = req.query as { status?: string; search?: string };
    const where: string[] = ['1 = 1'];
    const params: Array<string | number> = [];

    if (status && status !== 'all') {
      where.push('status = ?');
      params.push(status);
    }
    if (search && search.trim()) {
      where.push('(LOWER(order_number) LIKE ? OR LOWER(customer_name) LIKE ? OR customer_phone LIKE ?)');
      const term = `%${search.trim().toLowerCase()}%`;
      params.push(term, term, `%${search.trim()}%`);
    }

    const orders = await db.all<{ id: number; [key: string]: unknown }>(
      `SELECT * FROM orders WHERE ${where.join(' AND ')} ORDER BY id DESC`,
      params
    );

    const enriched = await Promise.all(
      orders.map(async (o) => ({
        ...o,
        items: await db.all('SELECT * FROM order_items WHERE order_id = ?', [Number(o.id)]),
      }))
    );

    res.json({ orders: enriched });
  })
);

router.put(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const { status, payment_status } = req.body as { status?: string; payment_status?: string };

    const existing = await db.get<{ id: number; status: string; payment_status: string }>(
      'SELECT * FROM orders WHERE id = ?',
      [id]
    );

    if (!existing) {
      res.status(404).json({ error: 'Order not found.' });
      return;
    }

    const validStatuses = ['pending', 'confirmed', 'packed', 'shipped', 'delivered', 'cancelled'];
    const nextStatus = status && validStatuses.includes(status) ? status : existing.status;
    const nextPayment =
      payment_status && ['unpaid', 'paid'].includes(payment_status)
        ? payment_status
        : existing.payment_status;

    try {
      const updatedOrderWithItems = await db.transaction(async (tx) => {
        if (existing.status !== 'cancelled' && nextStatus === 'cancelled') {
          const items = await tx.all<{ product_id: number | null; quantity: number }>(
            'SELECT product_id, quantity FROM order_items WHERE order_id = ?',
            [id]
          );
          for (const item of items) {
            if (item.product_id) {
              await tx.run(
                "UPDATE products SET stock = stock + ?, updated_at = datetime('now') WHERE id = ?",
                [Number(item.quantity), Number(item.product_id)]
              );
            }
          }
        }

        await tx.run(
          "UPDATE orders SET status = ?, payment_status = ?, updated_at = datetime('now') WHERE id = ?",
          [nextStatus, nextPayment, id]
        );

        const updatedOrder = await tx.get('SELECT * FROM orders WHERE id = ?', [id]);
        const items = await tx.all('SELECT * FROM order_items WHERE order_id = ?', [id]);
        return { ...updatedOrder, items };
      });

      res.json({ order: updatedOrderWithItems });
    } catch (err) {
      res.status(500).json({ error: err instanceof Error ? err.message : 'Failed to update order.' });
    }
  })
);

router.get(
  '/coupons',
  asyncHandler(async (_req, res) => {
    const coupons = await db.all('SELECT * FROM coupons ORDER BY id DESC');
    res.json({ coupons });
  })
);

router.post(
  '/coupons',
  asyncHandler(async (req, res) => {
    const { code, discount_type, discount_value, min_order_amount, is_active } = req.body as {
      code?: string;
      discount_type?: 'percent' | 'fixed';
      discount_value?: number;
      min_order_amount?: number;
      is_active?: boolean;
    };

    if (!code?.trim() || !discount_value || Number(discount_value) <= 0) {
      res.status(400).json({ error: 'Coupon code and positive discount value are required.' });
      return;
    }

    try {
      const result = await db.run(
        'INSERT INTO coupons (code, discount_type, discount_value, min_order_amount, is_active) VALUES (?, ?, ?, ?, ?)',
        [
          code.trim().toUpperCase(),
          discount_type === 'fixed' ? 'fixed' : 'percent',
          Math.round(Number(discount_value)),
          Math.max(0, Math.round(Number(min_order_amount) || 0)),
          is_active === false ? 0 : 1,
        ]
      );
      const created = await db.get('SELECT * FROM coupons WHERE id = ?', [
        Number(result.lastInsertRowid),
      ]);
      res.status(201).json({ coupon: created });
    } catch {
      res.status(400).json({ error: 'A coupon with this code already exists.' });
    }
  })
);

router.put(
  '/coupons/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const { is_active, discount_value, min_order_amount } = req.body as {
      is_active?: boolean;
      discount_value?: number;
      min_order_amount?: number;
    };
    const existing = await db.get<{
      id: number;
      is_active: number;
      discount_value: number;
      min_order_amount: number;
    }>('SELECT * FROM coupons WHERE id = ?', [id]);
    if (!existing) {
      res.status(404).json({ error: 'Coupon not found.' });
      return;
    }
    await db.run(
      'UPDATE coupons SET is_active = ?, discount_value = ?, min_order_amount = ? WHERE id = ?',
      [
        is_active !== undefined ? (is_active ? 1 : 0) : Number(existing.is_active),
        discount_value !== undefined
          ? Math.round(Number(discount_value))
          : Number(existing.discount_value),
        min_order_amount !== undefined
          ? Math.round(Number(min_order_amount))
          : Number(existing.min_order_amount),
        id,
      ]
    );
    const updated = await db.get('SELECT * FROM coupons WHERE id = ?', [id]);
    res.json({ coupon: updated });
  })
);

router.delete(
  '/coupons/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    await db.run('DELETE FROM coupons WHERE id = ?', [id]);
    res.json({ ok: true });
  })
);

router.get(
  '/messages',
  asyncHandler(async (_req, res) => {
    const messages = await db.all('SELECT * FROM contact_messages ORDER BY id DESC');
    res.json({ messages });
  })
);

router.put(
  '/messages/:id/read',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    const { is_read } = req.body as { is_read?: boolean };
    await db.run('UPDATE contact_messages SET is_read = ? WHERE id = ?', [is_read === false ? 0 : 1, id]);
    res.json({ ok: true });
  })
);

router.delete(
  '/messages/:id',
  asyncHandler(async (req, res) => {
    const id = Number(req.params.id);
    await db.run('DELETE FROM contact_messages WHERE id = ?', [id]);
    res.json({ ok: true });
  })
);

router.put(
  '/settings',
  asyncHandler(async (req, res) => {
    const updates = req.body as Record<string, string>;
    for (const [k, v] of Object.entries(updates)) {
      if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
        await db.run(
          'INSERT INTO store_settings (key, value) VALUES (?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value',
          [k, String(v)]
        );
      }
    }
    res.json({ settings: await getSettingsMap() });
  })
);

export default router;
