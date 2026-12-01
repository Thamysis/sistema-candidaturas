import http from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DatabaseSync } from 'node:sqlite';
import { seedPresentation } from './seed/presentation.js';
import { handleApi, hashPassword } from './api-handler.js';
import { schema } from './database-schema.js';

const root = path.dirname(fileURLToPath(import.meta.url));
const databasePath = process.env.LUNO_DB_PATH || path.join(root, 'data', 'lunojob.sqlite');
if (databasePath !== ':memory:') await mkdir(path.dirname(databasePath), { recursive: true });
const db = new DatabaseSync(databasePath);
db.exec('PRAGMA busy_timeout=5000');
db.exec('PRAGMA journal_mode=WAL; PRAGMA foreign_keys=ON');
db.exec(schema);

// Atualiza instalações novas e bancos anteriores antes de receber requisições.
const profileColumns = ["cpf", "phone", "birthdate", "civil_status", "social_networks", "experience", "education"];
db.exec("BEGIN IMMEDIATE");
try {
  const existingColumns = new Set(db.prepare("PRAGMA table_info(users)").all().map(({ name }) => name));
  for (const column of profileColumns) {
    if (!existingColumns.has(column)) {
      db.exec(`ALTER TABLE users ADD COLUMN ${column} TEXT NOT NULL DEFAULT ''`);
    }
  }
  db.exec("COMMIT");
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
}

const PORT = Number(process.env.PORT || 3000);
const localQueries = {
  get: (sql, ...args) => db.prepare(sql).get(...args),
  all: (sql, ...args) => db.prepare(sql).all(...args),
  run: (sql, ...args) => db.prepare(sql).run(...args),
};
const mime={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.js':'text/javascript; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.webp':'image/webp','.ico':'image/x-icon'};
const staticFiles = new Set(['/styles.css', '/app.js', '/logo.svg', '/assets/equipe.webp']);
const server = http.createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
    if (url.pathname.startsWith('/api/')) return await handleApi(localQueries, req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405).end();
      return;
    }
    const file = staticFiles.has(url.pathname) ? url.pathname.slice(1) : 'index.html';
    const full = path.join(root, file);
    if (!existsSync(full)) {
      res.writeHead(404).end();
      return;
    }
    const data = await readFile(full);
    res.writeHead(200, {
      'Content-Type': mime[path.extname(full)] || 'application/octet-stream',
      'Cache-Control': 'no-cache',
      'X-Content-Type-Options': 'nosniff',
    });
    res.end(req.method === 'HEAD' ? undefined : data);
  } catch (error) {
    if (!res.headersSent) res.writeHead(500);
    res.end();
    console.error(error.code || error.name);
  }
});

if (process.argv.includes('--seed')) {
  try {
    seedPresentation(db, databasePath, hashPassword);
  } finally {
    db.close();
  }
} else if (process.env.NODE_ENV !== 'test') {
  server.listen(PORT, () => console.log(`LunoJob em http://localhost:${PORT}`));
}
export { server, db };
