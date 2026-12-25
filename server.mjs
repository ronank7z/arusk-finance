#!/usr/bin/env node
/* ArusKu MVP server — Vite build (dist/) + SQLite state API. Zero npm dependencies.
 * Storage: SQLite via Node builtin node:sqlite (Node >= 22.5); automatic fallback
 * to data/state.json on older Node. An existing state.json is migrated into SQLite
 * on first boot (renamed to state.json.migrated as backup).
 * Run: node server.mjs   (PORT env default 8787, binds 127.0.0.1 only)
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '127.0.0.1';
const DATA_DIR = process.env.ARUSK_DATA_DIR || process.env.DATA_DIR || path.join(__dirname, 'data');
const DB_FILE = path.join(DATA_DIR, 'arusk.db');
const JSON_FILE = path.join(DATA_DIR, 'state.json');
const MAX_BODY = 5 * 1024 * 1024;
const STATIC_ROOT = fs.existsSync(path.join(__dirname, 'dist', 'index.html'))
  ? path.join(__dirname, 'dist')
  : __dirname;

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
};

fs.mkdirSync(DATA_DIR, { recursive: true });

let db = null;
let storage = 'json-fallback';
let storagePath = JSON_FILE;
try {
  const { DatabaseSync } = await import('node:sqlite');
  db = new DatabaseSync(DB_FILE);
  db.exec('CREATE TABLE IF NOT EXISTS app_state (id INTEGER PRIMARY KEY CHECK (id = 1), state TEXT NOT NULL, updated_at TEXT NOT NULL)');
  storage = 'sqlite';
  storagePath = DB_FILE;
} catch (e) {
  console.warn(`[arusku] node:sqlite tidak tersedia (${e.message}) — fallback ke JSON file.`);
}

function writeState(state) {
  const now = new Date().toISOString();
  if (db) {
    db.prepare('INSERT INTO app_state (id, state, updated_at) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at')
      .run(JSON.stringify(state), now);
  } else {
    const tmp = JSON_FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(state));
    fs.renameSync(tmp, JSON_FILE);
  }
  return now;
}
function readState() {
  if (db) {
    const row = db.prepare('SELECT state, updated_at FROM app_state WHERE id = 1').get();
    if (row) return { exists: true, state: JSON.parse(row.state), savedAt: row.updated_at };
    // one-time migration from legacy JSON file
    if (fs.existsSync(JSON_FILE)) {
      try {
        const state = JSON.parse(fs.readFileSync(JSON_FILE, 'utf8'));
        const savedAt = writeState(state);
        fs.renameSync(JSON_FILE, JSON_FILE + '.migrated');
        console.log(`[arusku] Migrasi state.json -> SQLite selesai (backup: state.json.migrated)`);
        return { exists: true, state, savedAt };
      } catch (e) { /* fall through to empty */ }
    }
    return { exists: false, state: null };
  }
  try {
    const raw = fs.readFileSync(JSON_FILE, 'utf8');
    return { exists: true, state: JSON.parse(raw), savedAt: fs.statSync(JSON_FILE).mtime.toISOString() };
  } catch (e) {
    if (e.code === 'ENOENT') return { exists: false, state: null };
    return { exists: false, state: null, error: String(e.message || e) };
  }
}

const startedAt = Date.now();
function sendJson(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function serveFile(res, urlPath) {
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const abs = path.normalize(path.join(STATIC_ROOT, rel));
  const blocked = !abs.startsWith(STATIC_ROOT) || rel.includes('data/') || rel.endsWith('.db') || rel.endsWith('.migrated');
  if (blocked) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Not Found'); }
  fs.readFile(abs, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Not Found — jalankan build dulu: npm run build'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(abs)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/api/health' && req.method === 'GET') {
    return sendJson(res, 200, { ok: true, app: 'arusk-mvp', version: '0.2.0', storage, dbPath: storagePath, uptimeSec: Math.round((Date.now() - startedAt) / 1000) });
  }
  if (url.pathname === '/api/state') {
    if (req.method === 'GET') return sendJson(res, 200, readState());
    if (req.method === 'PUT') {
      const chunks = []; let size = 0;
      req.on('data', (c) => { size += c.length; if (size > MAX_BODY) req.destroy(); else chunks.push(c); });
      req.on('end', () => {
        try {
          const state = JSON.parse(Buffer.concat(chunks).toString('utf8'));
          if (!state || !Array.isArray(state.accounts) || !Array.isArray(state.transactions)) {
            return sendJson(res, 400, { ok: false, error: 'state tidak valid' });
          }
          sendJson(res, 200, { ok: true, savedAt: writeState(state) });
        } catch (e) { sendJson(res, 400, { ok: false, error: String(e.message || e) }); }
      });
      return;
    }
    return sendJson(res, 405, { ok: false, error: 'method tidak diizinkan' });
  }
  if (url.pathname.startsWith('/api/')) return sendJson(res, 404, { ok: false, error: 'endpoint tidak ditemukan' });
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end('Method Not Allowed'); }
  return serveFile(res, url.pathname);
});

server.listen(PORT, HOST, () => {
  console.log(`ArusKu MVP (Vue+Vite+${storage}) jalan di http://${HOST}:${PORT}`);
  console.log(`Storage: ${storagePath}`);
  console.log(`Static : ${STATIC_ROOT}`);
});
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => server.close(() => process.exit(0)));
