import http from 'node:http';
import { createApiHandler } from './app.mjs';
import { openProgressDb } from './db.mjs';
import { createProgressRepo } from './progressRepo.mjs';

const PORT = Number(process.env.PORT || 3001);
const DB_PATH = process.env.DB_PATH || '/app/data/progress.db';

const db = openProgressDb(DB_PATH);
const repo = createProgressRepo(db);
const server = http.createServer(createApiHandler({ repo }));

function shutdown(signal) {
  console.log(`[sqlite-api] Received ${signal}, closing database...`);
  server.close(() => {
    try {
      db.close();
    } catch {
      // ignore
    }
    process.exit(0);
  });
  setTimeout(() => process.exit(0), 5000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[sqlite-api] Listening on http://0.0.0.0:${PORT}`);
});
