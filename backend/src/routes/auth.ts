import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { z } from 'zod';
import { pool, query } from '../db/pool';
import { requireAuth, signToken } from '../middleware/auth';
import { HttpError, wrap } from '../utils/http';

export const authRouter = Router();

const cardSchema = z.object({
  holderName: z.string().min(2),
  number: z.string().transform((v) => v.replace(/\D/g, '')).pipe(z.string().regex(/^\d{13,19}$/, 'Invalid card number')),
  expiry: z.string().regex(/^(0[1-9]|1[0-2])\/\d{2}$/, 'Expiry must be MM/YY'),
});

const registerSchema = z.object({
  name: z.string().min(1),
  surname: z.string().min(1),
  email: z.email(),
  password: z.string().min(6, 'Password needs at least 6 characters'),
  contactNumber: z.string().min(9),
  address: z.string().min(5),
  card: cardSchema,
});

const brandOf = (n: string) => (n.startsWith('4') ? 'Visa' : /^5[1-5]/.test(n) ? 'Mastercard' : 'Card');

export const publicUser = (u: any) => ({
  id: u.id, name: u.name, surname: u.surname, email: u.email,
  contactNumber: u.contact_number, address: u.address, role: u.role,
});

authRouter.post('/register', wrap(async (req, res) => {
  const b = registerSchema.parse(req.body);
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const hash = await bcrypt.hash(b.password, 10);
    const u = (await client.query(
      `INSERT INTO users (name, surname, email, password_hash, contact_number, address)
       VALUES ($1,$2,lower($3),$4,$5,$6) RETURNING *`,
      [b.name, b.surname, b.email, hash, b.contactNumber, b.address],
    )).rows[0];
    // Only the last 4 digits are kept. The full card number and CVV are never stored.
    await client.query(
      `INSERT INTO cards (user_id, holder_name, brand, last4, expiry, is_default) VALUES ($1,$2,$3,$4,$5,true)`,
      [u.id, b.card.holderName, brandOf(b.card.number), b.card.number.slice(-4), b.card.expiry],
    );
    await client.query('COMMIT');
    res.status(201).json({ token: signToken({ id: u.id, role: u.role }), user: publicUser(u) });
  } catch (e) {
    await client.query('ROLLBACK');
    if ((e as { code?: string }).code === '23505') throw new HttpError(409, 'An account with this email already exists.');
    throw e;
  } finally {
    client.release();
  }
}));

authRouter.post('/login', wrap(async (req, res) => {
  const { email, password } = z.object({ email: z.string().min(1), password: z.string().min(1) }).parse(req.body);
  const u = (await query('SELECT * FROM users WHERE email = lower($1)', [email]))[0];
  if (!u || !(await bcrypt.compare(password, u.password_hash))) {
    throw new HttpError(401, 'Incorrect email or password.');
  }
  res.json({ token: signToken({ id: u.id, role: u.role }), user: publicUser(u) });
}));

authRouter.get('/me', requireAuth, wrap(async (req, res) => {
  const u = (await query('SELECT * FROM users WHERE id = $1', [req.user!.id]))[0];
  if (!u) throw new HttpError(401, 'Account not found.');
  res.json({ user: publicUser(u) });
}));