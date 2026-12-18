import { Router } from 'express';
import { z } from 'zod';
import { query } from '../db/pool';
import { requireAuth } from '../middleware/auth';
import { HttpError, wrap } from '../utils/http';
import { publicUser } from './auth';

export const profileRouter = Router();
profileRouter.use(requireAuth);

const cardOut = (c: any) => ({
  id: c.id, holderName: c.holder_name, brand: c.brand, last4: c.last4, expiry: c.expiry, isDefault: c.is_default,
});

profileRouter.get('/', wrap(async (req, res) => {
  const u = (await query('SELECT * FROM users WHERE id = $1', [req.user!.id]))[0];
  const cards = await query('SELECT * FROM cards WHERE user_id = $1 ORDER BY is_default DESC, id', [req.user!.id]);
  res.json({ user: publicUser(u), cards: cards.map(cardOut) });
}));

// Update name, email, address and contact number.
profileRouter.put('/', wrap(async (req, res) => {
  const b = z.object({
    name: z.string().min(1), surname: z.string().min(1), email: z.email(),
    contactNumber: z.string().min(9), address: z.string().min(5),
  }).parse(req.body);
  const rows = await query(
    `UPDATE users SET name=$1, surname=$2, email=lower($3), contact_number=$4, address=$5 WHERE id=$6 RETURNING *`,
    [b.name, b.surname, b.email, b.contactNumber, b.address, req.user!.id],
  );
  res.json({ user: publicUser(rows[0]) });
}));

const newCard = z.object({
  holderName: z.string().min(2),
  number: z.string().transform((v) => v.replace(/\D/g, '')).pipe(z.string().regex(/^\d{13,19}$/, 'Invalid card number')),
  expiry: z.string().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, 'Expiry must be MM/YY'),
});

// Add a card (becomes the default).
profileRouter.post('/cards', wrap(async (req, res) => {
  const b = newCard.parse(req.body);
  await query('UPDATE cards SET is_default = false WHERE user_id = $1', [req.user!.id]);
  const brand = b.number.startsWith('4') ? 'Visa' : /^5[1-5]/.test(b.number) ? 'Mastercard' : 'Card';
  const rows = await query(
    `INSERT INTO cards (user_id, holder_name, brand, last4, expiry, is_default) VALUES ($1,$2,$3,$4,$5,true) RETURNING *`,
    [req.user!.id, b.holderName, brand, b.number.slice(-4), b.expiry],
  );
  res.status(201).json({ card: cardOut(rows[0]) });
}));

profileRouter.put('/cards/:id/default', wrap(async (req, res) => {
  const id = Number(req.params.id);
  const owned = await query('SELECT id FROM cards WHERE id = $1 AND user_id = $2', [id, req.user!.id]);
  if (!owned.length) throw new HttpError(404, 'Card not found.');
  await query('UPDATE cards SET is_default = (id = $1) WHERE user_id = $2', [id, req.user!.id]);
  res.json({ ok: true });
}));

profileRouter.delete('/cards/:id', wrap(async (req, res) => {
  await query('DELETE FROM cards WHERE id = $1 AND user_id = $2', [Number(req.params.id), req.user!.id]);
  res.json({ ok: true });
}));