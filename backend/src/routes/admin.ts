import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool';
import { requireAdmin, requireAuth } from '../middleware/auth';
import { HttpError, wrap } from '../utils/http';

export const adminRouter = Router();
adminRouter.use(requireAuth, requireAdmin);

// ---------- Dashboard numbers for the charts ----------
adminRouter.get('/stats', wrap(async (_req, res) => {
  const [totals] = await query(
    `SELECT count(*)::int AS orders, coalesce(sum(total),0)::float AS revenue,
            coalesce(avg(total),0)::float AS average FROM orders WHERE status <> 'cancelled'`);
  const [customers] = await query(`SELECT count(*)::int AS n FROM users WHERE role = 'customer'`);
  const daily = await query(
    `SELECT to_char(d, 'YYYY-MM-DD') AS day,
            coalesce(count(o.id),0)::int AS orders, coalesce(sum(o.total),0)::float AS revenue
     FROM generate_series(current_date - interval '13 days', current_date, interval '1 day') d
     LEFT JOIN orders o ON o.created_at::date = d::date AND o.status <> 'cancelled'
     GROUP BY d ORDER BY d`);
  const topItems = await query(
    `SELECT item_name AS name, sum(quantity)::int AS sold, sum(line_total)::float AS revenue
     FROM order_items oi JOIN orders o ON o.id = oi.order_id AND o.status <> 'cancelled'
     GROUP BY item_name ORDER BY sold DESC LIMIT 6`);
  const byCategory = await query(
    `SELECT c.name, coalesce(sum(oi.line_total),0)::float AS revenue
     FROM categories c
     LEFT JOIN food_items f ON f.category_id = c.id
     LEFT JOIN order_items oi ON oi.item_id = f.id
     LEFT JOIN orders o ON o.id = oi.order_id AND o.status <> 'cancelled'
     GROUP BY c.name, c.sort ORDER BY c.sort`);
  const byStatus = await query(`SELECT status AS name, count(*)::int AS value FROM orders GROUP BY status ORDER BY status`);
  res.json({ totals: { ...totals, customers: customers.n }, daily, topItems, byCategory, byStatus });
}));

// ---------- Orders ----------
adminRouter.get('/orders', wrap(async (_req, res) => {
  const orders = await query('SELECT * FROM orders ORDER BY created_at DESC LIMIT 200');
  const items = await query('SELECT * FROM order_items WHERE order_id = ANY($1::int[]) ORDER BY id', [orders.map((o) => o.id)]);
  res.json({ orders: orders.map((o) => ({
    id: o.id, userId: o.user_id, customer: o.customer_name, contactNumber: o.contact_number,
    address: o.delivery_address, total: Number(o.total), status: o.status, createdAt: o.created_at,
    paymentRef: o.payment_ref,
    items: items.filter((i) => i.order_id === o.id).map((i) => ({ name: i.item_name, quantity: i.quantity, options: i.options })),
  })) });
}));

adminRouter.put('/orders/:id/status', wrap(async (req, res) => {
  const { status } = z.object({ status: z.enum(['paid', 'preparing', 'on_the_way', 'delivered', 'cancelled']) }).parse(req.body);
  const rows = await query('UPDATE orders SET status = $1 WHERE id = $2 RETURNING id, status', [status, Number(req.params.id)]);
  if (!rows.length) throw new HttpError(404, 'Order not found.');
  res.json({ order: rows[0] });
}));

// ---------- Food items ----------
const itemSchema = z.object({
  categoryId: z.number().int(),
  name: z.string().min(1),
  description: z.string().default(''),
  price: z.number().min(0),
  emoji: z.string().default('🍽️'),
  imageUrl: z.string().nullable().optional(),
  prepMinutes: z.number().int().min(1).default(15),
  available: z.boolean().default(true),
  options: z.array(z.object({
    kind: z.enum(['side', 'drink', 'extra', 'ingredient']),
    name: z.string().min(1),
    price: z.number().min(0).default(0),
  })).default([]),
});

adminRouter.get('/items', wrap(async (_req, res) => {
  const items = await query(
    `SELECT f.*, c.name AS category FROM food_items f JOIN categories c ON c.id = f.category_id ORDER BY c.sort, f.id`);
  const options = await query('SELECT * FROM item_options ORDER BY id');
  res.json({ items: items.map((r) => ({
    id: r.id, categoryId: r.category_id, category: r.category, name: r.name, description: r.description,
    price: Number(r.price), emoji: r.emoji, imageUrl: r.image_url, prepMinutes: r.prep_minutes, available: r.available,
    options: options.filter((o) => o.item_id === r.id).map((o) => ({ id: o.id, kind: o.kind, name: o.name, price: Number(o.price) })),
  })) });
}));

async function saveOptions(itemId: number, options: z.infer<typeof itemSchema>['options']) {
  await query('DELETE FROM item_options WHERE item_id = $1', [itemId]);
  for (const o of options) {
    await query('INSERT INTO item_options (item_id, kind, name, price) VALUES ($1,$2,$3,$4)', [itemId, o.kind, o.name, o.price]);
  }
}

adminRouter.post('/items', wrap(async (req, res) => {
  const b = itemSchema.parse(req.body);
  const rows = await query(
    `INSERT INTO food_items (category_id, name, description, price, emoji, image_url, prep_minutes, available)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING id`,
    [b.categoryId, b.name, b.description, b.price, b.emoji, b.imageUrl ?? null, b.prepMinutes, b.available],
  );
  await saveOptions(rows[0].id, b.options);
  res.status(201).json({ id: rows[0].id });
}));

adminRouter.put('/items/:id', wrap(async (req, res) => {
  const b = itemSchema.parse(req.body);
  const id = Number(req.params.id);
  const rows = await query(
    `UPDATE food_items SET category_id=$1, name=$2, description=$3, price=$4, emoji=$5, image_url=$6, prep_minutes=$7, available=$8
     WHERE id=$9 RETURNING id`,
    [b.categoryId, b.name, b.description, b.price, b.emoji, b.imageUrl ?? null, b.prepMinutes, b.available, id],
  );
  if (!rows.length) throw new HttpError(404, 'Food item not found.');
  await saveOptions(id, b.options);
  res.json({ ok: true });
}));

adminRouter.delete('/items/:id', wrap(async (req, res) => {
  await query('DELETE FROM food_items WHERE id = $1', [Number(req.params.id)]);
  res.json({ ok: true });
}));

// ---------- Categories ----------
adminRouter.get('/categories', wrap(async (_req, res) => {
  res.json({ categories: await query('SELECT id, name, emoji FROM categories ORDER BY sort, id') });
}));

adminRouter.post('/categories', wrap(async (req, res) => {
  const b = z.object({ name: z.string().min(1), emoji: z.string().default('🍽️') }).parse(req.body);
  const rows = await query(
    `INSERT INTO categories (name, emoji, sort) VALUES ($1,$2,(SELECT coalesce(max(sort),0)+1 FROM categories)) RETURNING id, name, emoji`,
    [b.name, b.emoji]);
  res.status(201).json({ category: rows[0] });
}));

// ---------- Restaurant details ----------
adminRouter.put('/restaurant', wrap(async (req, res) => {
  const b = z.object({
    name: z.string().min(1), address: z.string().min(1), phone: z.string().min(1),
    email: z.email(), openingHours: z.string().min(1), deliveryFee: z.number().min(0),
  }).parse(req.body);
  await query(
    `UPDATE restaurant SET name=$1, address=$2, phone=$3, email=$4, opening_hours=$5, delivery_fee=$6 WHERE id=1`,
    [b.name, b.address, b.phone, b.email, b.openingHours, b.deliveryFee]);
  res.json({ ok: true });
}));