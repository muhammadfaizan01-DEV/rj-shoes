import { Router } from 'express';
import { asyncHandler } from '../asyncHandler.js';
import { db } from '../db.js';

const router = Router();

interface ProductRow {
  id: number;
  name: string;
  urdu_name: string;
  slug: string;
  sku: string;
  description: string;
  price: number;
  compare_at_price: number | null;
  category_id: number;
  category_name: string;
  category_urdu_name: string;
  category_slug: string;
  image_url: string;
  gallery_json: string;
  sizes_json: string;
  colors_json: string;
  stock: number;
  badge: string;
  is_featured: number;
  is_active: number;
  rating: number;
  review_count: number;
  created_at: string;
  updated_at: string;
}

export function safeJsonParse<T>(raw: string, fallback: T): T {
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function formatProduct(row: ProductRow) {
  return {
    id: Number(row.id),
    name: row.name,
    urdu_name: row.urdu_name,
    slug: row.slug,
    sku: row.sku,
    description: row.description,
    price: Number(row.price),
    compare_at_price: row.compare_at_price !== null ? Number(row.compare_at_price) : null,
    category_id: Number(row.category_id),
    category_name: row.category_name,
    category_urdu_name: row.category_urdu_name,
    category_slug: row.category_slug,
    image_url: row.image_url,
    gallery: safeJsonParse<string[]>(row.gallery_json, []),
    sizes: safeJsonParse<string[]>(row.sizes_json, []),
    colors: safeJsonParse<string[]>(row.colors_json, []),
    stock: Number(row.stock),
    badge: row.badge,
    is_featured: Boolean(row.is_featured),
    is_active: Boolean(row.is_active),
    rating: Number(row.rating),
    review_count: Number(row.review_count),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

export async function getSettingsMap(): Promise<Record<string, string>> {
  const rows = await db.all<{ key: string; value: string }>('SELECT key, value FROM store_settings');
  const map: Record<string, string> = {};
  for (const r of rows) {
    map[r.key] = r.value;
  }
  return map;
}

router.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    res.json({ settings: await getSettingsMap() });
  })
);

router.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const rows = await db.all(
      `SELECT c.*, COUNT(CASE WHEN p.is_active = 1 THEN 1 END) AS product_count
       FROM categories c
       LEFT JOIN products p ON p.category_id = c.id
       GROUP BY c.id
       ORDER BY c.display_order ASC, c.id ASC`
    );
    res.json({ categories: rows });
  })
);

router.get(
  '/products',
  asyncHandler(async (req, res) => {
    const { search, category, featured, minPrice, maxPrice, size, inStock, sort } = req.query as Record<
      string,
      string | undefined
    >;

    const where: string[] = ['p.is_active = 1'];
    const params: Array<string | number> = [];

    if (search && search.trim()) {
      where.push('(LOWER(p.name) LIKE ? OR LOWER(p.description) LIKE ? OR p.urdu_name LIKE ? OR LOWER(c.name) LIKE ?)');
      const term = `%${search.trim().toLowerCase()}%`;
      params.push(term, term, `%${search.trim()}%`, term);
    }

    if (category && category !== 'all') {
      if (/^\d+$/.test(category)) {
        where.push('p.category_id = ?');
        params.push(Number(category));
      } else {
        where.push('c.slug = ?');
        params.push(category);
      }
    }

    if (featured === 'true' || featured === '1') {
      where.push('p.is_featured = 1');
    }

    if (minPrice && !Number.isNaN(Number(minPrice))) {
      where.push('p.price >= ?');
      params.push(Number(minPrice));
    }

    if (maxPrice && !Number.isNaN(Number(maxPrice))) {
      where.push('p.price <= ?');
      params.push(Number(maxPrice));
    }

    if (inStock === 'true' || inStock === '1') {
      where.push('p.stock > 0');
    }

    let orderBy = 'p.is_featured DESC, p.id ASC';
    if (sort === 'price_asc') orderBy = 'p.price ASC, p.id ASC';
    else if (sort === 'price_desc') orderBy = 'p.price DESC, p.id ASC';
    else if (sort === 'newest') orderBy = 'p.id DESC';

    const sql = `
      SELECT p.*, c.name AS category_name, c.urdu_name AS category_urdu_name, c.slug AS category_slug
      FROM products p
      JOIN categories c ON c.id = p.category_id
      WHERE ${where.join(' AND ')}
      ORDER BY ${orderBy}
    `;

    let products = (await db.all<ProductRow>(sql, params)).map(formatProduct);

    if (size && size.trim()) {
      const targetSize = size.trim();
      products = products.filter((p) => p.sizes.includes(targetSize));
    }

    res.json({ products });
  })
);

router.get(
  '/products/:slug',
  asyncHandler(async (req, res) => {
    const slug = String(req.params.slug);
    const row = await db.get<ProductRow>(
      `SELECT p.*, c.name AS category_name, c.urdu_name AS category_urdu_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.slug = ? AND p.is_active = 1`,
      [slug]
    );

    if (!row) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const productId = Number(row.id);
    const categoryId = Number(row.category_id);

    const reviews = await db.all('SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC', [
      productId,
    ]);

    const relatedRows = await db.all<ProductRow>(
      `SELECT p.*, c.name AS category_name, c.urdu_name AS category_urdu_name, c.slug AS category_slug
       FROM products p
       JOIN categories c ON c.id = p.category_id
       WHERE p.is_active = 1 AND p.id != ? AND (p.category_id = ? OR p.is_featured = 1)
       ORDER BY (p.category_id = ?) DESC, p.is_featured DESC, p.id ASC
       LIMIT 4`,
      [productId, categoryId, categoryId]
    );

    res.json({
      product: formatProduct(row),
      reviews,
      related: relatedRows.map(formatProduct),
    });
  })
);

router.post(
  '/products/:slug/reviews',
  asyncHandler(async (req, res) => {
    const slug = String(req.params.slug);
    const { customer_name, city, rating, comment } = req.body as {
      customer_name?: string;
      city?: string;
      rating?: number;
      comment?: string;
    };

    if (!customer_name?.trim() || !comment?.trim()) {
      res.status(400).json({ error: 'Name and review comment are required.' });
      return;
    }

    const numericRating = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));

    const product = await db.get<{ id: number }>(
      'SELECT id FROM products WHERE slug = ? AND is_active = 1',
      [slug]
    );

    if (!product) {
      res.status(404).json({ error: 'Product not found.' });
      return;
    }

    const productId = Number(product.id);
    await db.run(
      'INSERT INTO reviews (product_id, customer_name, city, rating, comment) VALUES (?, ?, ?, ?, ?)',
      [productId, customer_name.trim(), (city || 'Karachi').trim(), numericRating, comment.trim()]
    );

    const stats = await db.get<{ cnt: number | string; avg_rating: number | string }>(
      'SELECT COUNT(*) AS cnt, AVG(rating) AS avg_rating FROM reviews WHERE product_id = ?',
      [productId]
    );

    const reviewCount = Number(stats?.cnt ?? 0);
    const roundedAvg = Math.round(Number(stats?.avg_rating ?? 5) * 10) / 10;
    await db.run('UPDATE products SET rating = ?, review_count = ? WHERE id = ?', [
      roundedAvg,
      reviewCount,
      productId,
    ]);

    const reviews = await db.all('SELECT * FROM reviews WHERE product_id = ? ORDER BY id DESC', [
      productId,
    ]);

    res.status(201).json({ reviews, rating: roundedAvg, review_count: reviewCount });
  })
);

router.post(
  '/coupons/validate',
  asyncHandler(async (req, res) => {
    const { code, subtotal } = req.body as { code?: string; subtotal?: number };
    if (!code?.trim()) {
      res.status(400).json({ error: 'Please enter a coupon code.' });
      return;
    }
    const cleanCode = code.trim().toUpperCase();
    const orderSubtotal = Math.max(0, Number(subtotal) || 0);

    const coupon = await db.get<{
      id: number;
      code: string;
      discount_type: 'percent' | 'fixed';
      discount_value: number;
      min_order_amount: number;
    }>('SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1', [cleanCode]);

    if (!coupon) {
      res.status(404).json({ error: 'Invalid or expired coupon code.' });
      return;
    }

    const minOrderAmount = Number(coupon.min_order_amount);
    const discountValue = Number(coupon.discount_value);

    if (orderSubtotal < minOrderAmount) {
      res.status(400).json({
        error: `Minimum order of Rs. ${minOrderAmount.toLocaleString('en-PK')} required for code ${coupon.code}.`,
      });
      return;
    }

    let discount =
      coupon.discount_type === 'percent'
        ? Math.round((orderSubtotal * discountValue) / 100)
        : discountValue;
    discount = Math.min(discount, orderSubtotal);

    res.json({
      valid: true,
      coupon: {
        code: coupon.code,
        discount_type: coupon.discount_type,
        discount_value: discountValue,
        discount_amount: discount,
      },
    });
  })
);

router.post(
  '/orders',
  asyncHandler(async (req, res) => {
    const {
      customer_name,
      customer_phone,
      customer_email,
      city,
      area,
      address,
      notes,
      coupon_code,
      items,
    } = req.body as {
      customer_name?: string;
      customer_phone?: string;
      customer_email?: string;
      city?: string;
      area?: string;
      address?: string;
      notes?: string;
      coupon_code?: string;
      items?: Array<{ product_id: number; quantity: number; size?: string; color?: string }>;
    };

    if (!customer_name?.trim() || !customer_phone?.trim() || !address?.trim()) {
      res.status(400).json({ error: 'Name, phone number, and delivery address are required.' });
      return;
    }

    if (!Array.isArray(items) || items.length === 0) {
      res.status(400).json({ error: 'Your cart is empty.' });
      return;
    }

    const settings = await getSettingsMap();
    const freeThreshold = Number(settings.free_delivery_threshold || 5000);
    const karachiFee = Number(settings.delivery_fee_karachi || 200);
    const nationwideFee = Number(settings.delivery_fee_nationwide || 300);
    const targetCity = (city || 'Karachi').trim();

    try {
      const result = await db.transaction(async (tx) => {
        let subtotal = 0;
        const resolvedItems: Array<{
          product_id: number;
          product_name: string;
          product_image: string;
          size: string;
          color: string;
          unit_price: number;
          quantity: number;
          line_total: number;
        }> = [];

        for (const item of items) {
          const qty = Math.max(1, Math.round(Number(item.quantity) || 1));
          const product = await tx.get<{
            id: number;
            name: string;
            price: number;
            stock: number;
            image_url: string;
            is_active: number;
          }>('SELECT id, name, price, stock, image_url, is_active FROM products WHERE id = ?', [
            Number(item.product_id),
          ]);

          if (!product || !product.is_active) {
            throw new Error('One of the products in your cart is no longer available.');
          }

          if (Number(product.stock) < qty) {
            throw new Error(`Insufficient stock for "${product.name}". Only ${product.stock} left.`);
          }

          const unitPrice = Number(product.price);
          const lineTotal = unitPrice * qty;
          subtotal += lineTotal;

          await tx.run("UPDATE products SET stock = stock - ?, updated_at = datetime('now') WHERE id = ?", [
            qty,
            Number(product.id),
          ]);

          resolvedItems.push({
            product_id: Number(product.id),
            product_name: product.name,
            product_image: product.image_url,
            size: (item.size || '').trim(),
            color: (item.color || '').trim(),
            unit_price: unitPrice,
            quantity: qty,
            line_total: lineTotal,
          });
        }

        let discountAmount = 0;
        let appliedCoupon = '';

        if (coupon_code && coupon_code.trim()) {
          const cleanCode = coupon_code.trim().toUpperCase();
          const coupon = await tx.get<{
            id: number;
            code: string;
            discount_type: 'percent' | 'fixed';
            discount_value: number;
            min_order_amount: number;
          }>('SELECT * FROM coupons WHERE UPPER(code) = ? AND is_active = 1', [cleanCode]);

          if (coupon && subtotal >= Number(coupon.min_order_amount)) {
            const discountVal = Number(coupon.discount_value);
            discountAmount =
              coupon.discount_type === 'percent'
                ? Math.round((subtotal * discountVal) / 100)
                : discountVal;
            discountAmount = Math.min(discountAmount, subtotal);
            appliedCoupon = coupon.code;
            await tx.run('UPDATE coupons SET usage_count = usage_count + 1 WHERE id = ?', [
              Number(coupon.id),
            ]);
          }
        }

        const baseDelivery = targetCity.toLowerCase() === 'karachi' ? karachiFee : nationwideFee;
        const deliveryFee = subtotal >= freeThreshold ? 0 : baseDelivery;
        const totalAmount = Math.max(0, subtotal - discountAmount + deliveryFee);

        const randomDigits = Math.floor(1000 + Math.random() * 9000);
        const orderNumber = `RJ-2026-${randomDigits}`;

        const insertOrder = await tx.run(
          `INSERT INTO orders (
            order_number, customer_name, customer_phone, customer_email, city, area, address,
            notes, payment_method, payment_status, status, subtotal, delivery_fee, discount_amount, coupon_code, total_amount
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'unpaid', 'pending', ?, ?, ?, ?, ?)`,
          [
            orderNumber,
            customer_name.trim(),
            customer_phone.trim(),
            (customer_email || '').trim(),
            targetCity,
            (area || '').trim(),
            address.trim(),
            (notes || '').trim(),
            'cod',
            subtotal,
            deliveryFee,
            discountAmount,
            appliedCoupon,
            totalAmount,
          ]
        );

        const orderId = Number(insertOrder.lastInsertRowid);

        for (const ri of resolvedItems) {
          await tx.run(
            'INSERT INTO order_items (order_id, product_id, product_name, product_image, size, color, unit_price, quantity, line_total) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)',
            [
              orderId,
              ri.product_id,
              ri.product_name,
              ri.product_image,
              ri.size,
              ri.color,
              ri.unit_price,
              ri.quantity,
              ri.line_total,
            ]
          );
        }

        const createdOrder = await tx.get('SELECT * FROM orders WHERE id = ?', [orderId]);
        const createdItems = await tx.all('SELECT * FROM order_items WHERE order_id = ?', [orderId]);

        return { order: createdOrder, items: createdItems };
      });

      res.status(201).json(result);
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to place order.';
      res.status(400).json({ error: message });
    }
  })
);

router.get(
  '/orders/track',
  asyncHandler(async (req, res) => {
    const { orderNumber, phone } = req.query as { orderNumber?: string; phone?: string };
    if (!orderNumber?.trim() || !phone?.trim()) {
      res.status(400).json({ error: 'Order number and phone number are required.' });
      return;
    }

    const order = await db.get<{
      id: number;
      customer_phone: string;
      [key: string]: unknown;
    }>('SELECT * FROM orders WHERE UPPER(order_number) = UPPER(?)', [orderNumber.trim()]);

    if (!order) {
      res.status(404).json({ error: 'No order found with that order number.' });
      return;
    }

    const normalizeDigits = (val: string) => val.replace(/\D/g, '').slice(-10);
    if (normalizeDigits(order.customer_phone) !== normalizeDigits(phone)) {
      res.status(404).json({ error: 'Phone number does not match this order.' });
      return;
    }

    const items = await db.all('SELECT * FROM order_items WHERE order_id = ?', [Number(order.id)]);
    res.json({ order, items });
  })
);

router.post(
  '/contact',
  asyncHandler(async (req, res) => {
    const { name, phone, email, subject, message } = req.body as {
      name?: string;
      phone?: string;
      email?: string;
      subject?: string;
      message?: string;
    };

    if (!name?.trim() || !message?.trim()) {
      res.status(400).json({ error: 'Name and message are required.' });
      return;
    }

    await db.run(
      'INSERT INTO contact_messages (name, phone, email, subject, message) VALUES (?, ?, ?, ?, ?)',
      [
        name.trim(),
        (phone || '').trim(),
        (email || '').trim(),
        (subject || 'General Inquiry').trim(),
        message.trim(),
      ]
    );

    res.status(201).json({ ok: true, message: 'Shukriya! Your message has been sent to RJ Shoes.' });
  })
);

export default router;
