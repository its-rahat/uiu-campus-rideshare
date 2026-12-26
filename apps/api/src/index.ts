import express from 'express';
import db from './db/knex';

const app = express();
const port = Number(process.env.PORT ?? 3000);

app.get('/health', async (_request, response) => {
  try {
    await db.raw('select 1');
    response.json({ status: 'ok', database: 'connected' });
  } catch {
    response.status(503).json({ status: 'error', database: 'unavailable' });
  }
});

app.listen(port, () => {
  console.log(`API listening on port ${port}`);
});
