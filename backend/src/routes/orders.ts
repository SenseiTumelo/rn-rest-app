import { Router } from 'express';
import { z } from 'zod';
import { pool, query } from '../db/pool';
import { requireAuth } from '../middleware/auth';
import { chargeCard } from '../services/payment';
import { HttpError, wrap } from '../utils/http';

export const ordersRouter = Router();
ordersRouter.use(requireAuth); // only registered users can order

const orderSchema = z.object({
  items: z.array(z.object({
    itemId: z.number().int(),
    quantity: z.number().int().min(1).max(50),
    optionIds: z.array(z.number().int()).default([]),          // sides, drinks, extras
    removedIngredientIds: z.array(z.number().int()).default([]), // ingredients left out
  })).min(1, 'Your cart is empty.'),
  deliveryAddress: z.string().min(5, 'Enter a drop-off address.'),
  cardId: z.number().int(),
});

// The server re-calculates every price from the database. It never trusts prices sent by the phone.
export async function priceLine(line: z.infer<typeof orderSchema>['items'][number]) {
  const item = (await query('SELECT * FROM food_items WHERE id = $1 AND available = true', [line.itemId]))[0];
  if (!item) throw new HttpError(400, 'One of the items is no longer available.');
  const opts = await query('SELECT * FROM item_options WHERE item_id = $1', [line.itemId]);
  const byId = new Map(opts.map((o) => [o.id, o]));

  const chosen = line.optionIds.map((id) => {
    const o = byId.get(id);
    if (!o || o.kind === 'ingredient') throw new HttpError(400, `Invalid option for ${item.name}.`);
    return o;
  });
  const removed = line.removedIngredientIds.map((id) => {
    const o = byId.get(id);
    if (!o || o.kind !== 'ingredient') throw new HttpError(400, `Invalid ingredient for ${item.name}.`);
    return o;
  });
  if (chosen.filter((o) => o.kind === 'side').length > 2) throw new HttpError(400, 'You can pick at most 2 sides.');

  // Sides are included in the price. Drinks and extras are add-ons.
  const unit = Number(item.price) + chosen.reduce((s, o) => s + (o.kind === 'side' ? 0 : Number(o.price)), 0);
  const labels = [...chosen.map((o) => o.name), ...removed.map((o) => `No ${o.name.toLowerCase()}`)];
  return { item, unit, lineTotal: unit * line.quantity, labels };
}

ordersRouter.post('/', wrap(async (req, res) => {
  const b = orderSchema.parse(req.body);
  const user = (await query('SELECT * FROM users WHERE id = $1', [req.user!.id]))[0];
  const card = (await query('SELECT * FROM cards WHERE id = $1 AND user_id = $2', [b.cardId, req.user!.id]))[0];
  if (!card) throw new HttpError(400, 'Choose a card to pay with.');

  const lines = await Promise.all(b.items.map(priceLine));
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const fee = Number((await query('SELECT delivery_fee FROM restaurant WHERE id = 1'))[0]?.delivery_fee ?? 0);
  const total = subtotal + fee;

  const payment = await chargeCard({ amount: total, last4: card.last4 });
  if (!payment.ok) throw new HttpError(402, payment.error);

  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const order = (await client.query(
      `INSERT INTO orders (user_id, customer_name, contact_number, delivery_address, card_last4, subtotal, delivery_fee, total, payment_ref)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [user.id, `${user.name} ${user.surname}`, user.contact_number, b.deliveryAddress, card.last4, subtotal, fee, total, payment.reference],
    )).rows[0];
    for (const [i, l] of lines.entries()) {
      await client.query(
        `INSERT INTO order_items (order_id, item_id, item_name, quantity, unit_price, line_total, options)
         VALUES ($1,$2,$3,$4,$5,$6,$7)`,
        [order.id, l.item.id, l.item.name, b.items[i].quantity, l.unit, l.lineTotal, JSON.stringify(l.labels)],
      );
    }
    await client.query('COMMIT');
    res.status(201).json({ order: { id: order.id, total: Number(order.total), status: order.status, paymentRef: order.payment_ref } });
  } catch (e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
}));

// Price preview used by the cart/checkout screens, so the phone shows the same numbers the server will charge.
ordersRouter.post('/quote', wrap(async (req, res) => {
  const items = orderSchema.shape.items.parse(req.body.items);
  const lines = await Promise.all(items.map(priceLine));
  const subtotal = lines.reduce((s, l) => s + l.lineTotal, 0);
  const fee = Number((await query('SELECT delivery_fee FROM restaurant WHERE id = 1'))[0]?.delivery_fee ?? 0);
  res.json({ subtotal, deliveryFee: fee, total: subtotal + fee });
}));

ordersRouter.get('/mine', wrap(async (req, res) => {
  const orders = await query('SELECT * FROM orders WHERE user_id = $1 ORDER BY created_at DESC', [req.user!.id]);
  const items = await query(
    'SELECT * FROM order_items WHERE order_id = ANY($1::int[]) ORDER BY id',
    [orders.map((o) => o.id)],
  );
  res.json({ orders: orders.map((o) => ({
    id: o.id, total: Number(o.total), status: o.status, createdAt: o.created_at, deliveryAddress: o.delivery_address,
    items: items.filter((i) => i.order_id === o.id).map((i) => ({
      name: i.item_name, quantity: i.quantity, lineTotal: Number(i.line_total), options: i.options,
    })),
  })) });
}));