import { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { HttpError } from '../utils/http';

export type AuthUser = { id: number; role: 'customer' | 'admin' };

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}

const secret = () => process.env.JWT_SECRET || 'dev-secret';

export const signToken = (user: AuthUser) => jwt.sign(user, secret(), { expiresIn: '7d' });

// Blocks the request unless a valid "Authorization: Bearer <token>" header is sent.
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization ?? '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : '';
  try {
    req.user = jwt.verify(token, secret()) as AuthUser;
    next();
  } catch {
    next(new HttpError(401, 'Please log in to continue.'));
  }
}

export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== 'admin') return next(new HttpError(403, 'Admins only.'));
  next();
}