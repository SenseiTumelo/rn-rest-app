import 'dotenv/config';
import { Pool } from 'pg';


export const pool = new Pool({ connectionString: process.env.DATABASE_URL });

export const query = <T = any>(text: string, params: unknown[] = []) =>
  pool.query(text, params).then((r) => r.rows as T[]);