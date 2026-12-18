import { Router } from 'express';
import { query } from '../db/pool';
import { HttpError, wrap } from '../utils/http';

export const menuRouter = Router();

const itemOut = (r: any) => ({
  id: r.id, name: r.name, description: r.description, price: Number(r.price),
  emoji: r.emoji, imageUrl: r.image_url, prepMinutes: r.prep_minutes,
  available: r.available, categoryId: r.category_id, category: r.category,
});

// Public: anyone (including guests) can browse.
menuRouter.get('/categories', wrap(async (_req, res) => {
  res.json({ categories: await query('SELECT id, name, emoji FROM categories ORDER BY sort, id') });
}));

menuRouter.get('/items', wrap(async (req, res) => {
  const { categoryId, search } = req.query as Record<string, string | undefined>;
  const rows = await query(
    `SELECT f.*, c.name AS category FROM food_items f JOIN categories c ON c.id = f.category_id
     WHERE f.available = true
       AND ($1::int IS NULL OR f.category_id = $1)
       AND ($2::text IS NULL OR f.name ILIKE '%' || $2 || '%')
     ORDER BY c.sort, f.id`,
    [categoryId ? Number(categoryId) : null, search || null],
  );
  res.json({ items: rows.map(itemOut) });
}));

menuRouter.get('/items/:id', wrap(async (req, res) => {
  const rows = await query(
    `SELECT f.*, c.name AS category FROM food_items f JOIN categories c ON c.id = f.category_id WHERE f.id = $1`,
    [Number(req.params.id)],
  );
  if (!rows.length) throw new HttpError(404, 'Food item not found.');
  const options = await query('SELECT id, kind, name, price FROM item_options WHERE item_id = $1 ORDER BY id', [rows[0].id]);
  res.json({ item: itemOut(rows[0]), options: options.map((o) => ({ ...o, price: Number(o.price) })) });
}));

menuRouter.get('/restaurant', wrap(async (_req, res) => {
  const r = (await query('SELECT * FROM restaurant WHERE id = 1'))[0];
  res.json({ restaurant: {
    name: r.name, address: r.address, phone: r.phone, email: r.email,
    openingHours: r.opening_hours, deliveryFee: Number(r.delivery_fee),
  } });
}));