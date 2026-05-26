import { Pool } from 'pg';
import * as dotenv from 'dotenv';

dotenv.config();

export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
});

export const query = (text: string, params?: unknown[]) =>
  pool.query(text, params);

export const queryOne = async (text: string, params?: unknown[]) => {
  const result = await pool.query(text, params);
  return result.rows[0] ?? null;
};
