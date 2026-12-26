const path = require('node:path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL must be set in apps/api/.env');
}

module.exports = {
  development: {
    client: 'pg',
    connection: process.env.DATABASE_URL,
    pool: { min: 0, max: 10 },
    migrations: {
      directory: path.join(__dirname, 'src/db/migrations'),
      extension: 'cjs',
      loadExtensions: ['.cjs'],
    },
    seeds: {
      directory: path.join(__dirname, 'src/db/seeds'),
      extension: 'cjs',
      loadExtensions: ['.cjs'],
    },
  },
};
