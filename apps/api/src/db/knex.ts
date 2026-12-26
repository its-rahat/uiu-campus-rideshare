import path from 'node:path';
import dotenv from 'dotenv';
import knex, { type Knex } from 'knex';

dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error('DATABASE_URL must be set in apps/api/.env');
}

const db: Knex = knex({
  client: 'pg',
  connection: databaseUrl,
  pool: { min: 0, max: 10 },
});

export default db;
