import { pool } from './index';
import * as fs from 'fs';
import * as path from 'path';

async function seed() {
  const sqlPath = path.join(__dirname, '../../migrations/002_seed.sql');
  const sql = fs.readFileSync(sqlPath, 'utf8');
  await pool.query(sql);
  console.log('Seed complete — example Property, Tenant, and Lease inserted.');
  await pool.end();
}

seed().catch((err) => {
  console.error('Seed failed:', err.message);
  process.exit(1);
});
