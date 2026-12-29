#!/usr/bin/env node
/* ArusKu MVP server — Vite build (dist/) + SQLite + authentication. Zero npm dependencies.
 * Storage : SQLite via Node builtin node:sqlite (Node >= 22.5); automatic fallback
 *           to JSON files (data/auth.json + data/state.json) on older Node.
 * Auth    : username+password (scrypt hash, salt per user), session cookie HttpOnly.
 *           Data tiap user terisolasi di user_state. User pertama (khususnya user
 *           bootstrap "ronank") mewarisi data versi sebelum-auth (tabel app_state
 *           lama dimigrasi otomatis; password awal dibuat acak & ditulis ke
 *           data/bootstrap-password.txt, wajib diganti saat login pertama).
 * Run: node server.mjs   (PORT/HOST/DATA_DIR env; bind 127.0.0.1 default)
 */
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.PORT || 8787);
const HOST = process.env.HOST || '127.0.0.1';
const DATA_DIR = process.env.ARUSK_DATA_DIR || process.env.DATA_DIR || path.join(__dirname, 'data');
const AUTH_FILE = path.join(DATA_DIR, 'auth.json');
const JSON_STATE = path.join(DATA_DIR, 'state.json');
const BOOTSTRAP_FILE = path.join(DATA_DIR, 'bootstrap-password.txt');
const MAX_BODY = 5 * 1024 * 1024;
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const STATIC_ROOT = fs.existsSync(path.join(__dirname, 'dist', 'index.html'))
  ? path.join(__dirname, 'dist')
  : __dirname;
const MIME = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.png': 'image/png', '.ico': 'image/x-icon', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json',
};

fs.mkdirSync(DATA_DIR, { recursive: true });
const startedAt = Date.now();
const nowISO = () => new Date().toISOString();
const normalizeUser = (u) => String(u || '').trim().toLowerCase();
const validUsername = (u) => /^[a-z0-9_.-]{3,32}$/.test(u);
function hashPassword(password, salt) {
  return crypto.scryptSync(String(password), salt, 64).toString('hex');
}
function newSalt() { return crypto.randomBytes(16).toString('hex'); }
function verifyPassword(password, salt, expectedHex) {
  try {
    const got = crypto.scryptSync(String(password), salt, 64);
    const exp = Buffer.from(expectedHex, 'hex');
    return got.length === exp.length && crypto.timingSafeEqual(got, exp);
  } catch { return false; }
}
function genPassword() {
  let p = '';
  while (p.length < 14) p += crypto.randomBytes(16).toString('base64url').replace(/[^a-zA-Z0-9]/g, '');
  return p.slice(0, 14);
}
const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');

/* ---------------- storage (SQLite or JSON fallback) ---------------- */
let db = null;
let storage = 'json-fallback';
let storagePath = AUTH_FILE;
try {
  const { DatabaseSync } = await import('node:sqlite');
  db = new DatabaseSync(path.join(DATA_DIR, 'arusk.db'));
  db.exec(`CREATE TABLE IF NOT EXISTS users (username TEXT PRIMARY KEY, pass_hash TEXT NOT NULL, salt TEXT NOT NULL, must_change INTEGER NOT NULL DEFAULT 0, created_at TEXT NOT NULL);
           CREATE TABLE IF NOT EXISTS sessions (token_hash TEXT PRIMARY KEY, username TEXT NOT NULL, expires_at TEXT NOT NULL);
           CREATE TABLE IF NOT EXISTS user_state (username TEXT PRIMARY KEY, state TEXT NOT NULL, updated_at TEXT NOT NULL);`);
  storage = 'sqlite';
  storagePath = path.join(DATA_DIR, 'arusk.db');
} catch (e) {
  console.warn(`[arusku] node:sqlite tidak tersedia (${e.message}) — fallback ke JSON file.`);
}

function jsonRead() {
  try { return JSON.parse(fs.readFileSync(AUTH_FILE, 'utf8')); }
  catch { return { users: {}, sessions: {}, states: {} }; }
}
function jsonWrite(data) {
  const tmp = AUTH_FILE + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, AUTH_FILE);
}
const store = db ? {
  getUser(u) { return db.prepare('SELECT * FROM users WHERE username = ?').get(u) || null; },
  userCount() { return db.prepare('SELECT COUNT(*) AS c FROM users').get().c; },
  createUser(u, hash, salt, mustChange) {
    db.prepare('INSERT INTO users (username, pass_hash, salt, must_change, created_at) VALUES (?, ?, ?, ?, ?)')
      .run(u, hash, salt, mustChange ? 1 : 0, nowISO());
  },
  setPassword(u, hash, salt, mustChange) {
    db.prepare('UPDATE users SET pass_hash = ?, salt = ?, must_change = ? WHERE username = ?')
      .run(hash, salt, mustChange ? 1 : 0, u);
  },
  deleteUserSessions(u) { db.prepare('DELETE FROM sessions WHERE username = ?').run(u); },
  createSession(tokenHash, u, exp) { db.prepare('INSERT OR REPLACE INTO sessions (token_hash, username, expires_at) VALUES (?, ?, ?)').run(tokenHash, u, exp); },
  getSession(tokenHash) {
    const r = db.prepare('SELECT * FROM sessions WHERE token_hash = ?').get(tokenHash);
    if (!r) return null;
    if (new Date(r.expires_at).getTime() < Date.now()) { db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash); return null; }
    return r.username;
  },
  deleteSession(tokenHash) { db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash); },
  getState(u) {
    const r = db.prepare('SELECT state, updated_at FROM user_state WHERE username = ?').get(u);
    return r ? { exists: true, state: JSON.parse(r.state), savedAt: r.updated_at } : { exists: false, state: null };
  },
  putState(u, state) {
    const t = nowISO();
    db.prepare('INSERT INTO user_state (username, state, updated_at) VALUES (?, ?, ?) ON CONFLICT(username) DO UPDATE SET state = excluded.state, updated_at = excluded.updated_at')
      .run(u, JSON.stringify(state), t);
    return t;
  },
} : {
  getUser(u) { return jsonRead().users[u] || null; },
  userCount() { return Object.keys(jsonRead().users).length; },
  createUser(u, hash, salt, mustChange) { const d = jsonRead(); d.users[u] = { pass_hash: hash, salt, must_change: mustChange ? 1 : 0, created_at: nowISO() }; jsonWrite(d); },
  setPassword(u, hash, salt, mustChange) { const d = jsonRead(); if (d.users[u]) { d.users[u].pass_hash = hash; d.users[u].salt = salt; d.users[u].must_change = mustChange ? 1 : 0; } jsonWrite(d); },
  deleteUserSessions(u) { const d = jsonRead(); for (const k of Object.keys(d.sessions)) if (d.sessions[k].username === u) delete d.sessions[k]; jsonWrite(d); },
  createSession(tokenHash, u, exp) { const d = jsonRead(); d.sessions[tokenHash] = { username: u, expires_at: exp }; jsonWrite(d); },
  getSession(tokenHash) {
    const d = jsonRead(); const s = d.sessions[tokenHash];
    if (!s) return null;
    if (new Date(s.expires_at).getTime() < Date.now()) { delete d.sessions[tokenHash]; jsonWrite(d); return null; }
    return s.username;
  },
  deleteSession(tokenHash) { const d = jsonRead(); delete d.sessions[tokenHash]; jsonWrite(d); },
  getState(u) { const d = jsonRead(); const r = d.states[u]; return r ? { exists: true, state: r.state, savedAt: r.updated_at } : { exists: false, state: null }; },
  putState(u, state) { const d = jsonRead(); const t = nowISO(); d.states[u] = { state, updated_at: t }; jsonWrite(d); return t; },
};

/* ---------------- bootstrap user + migrasi data lama ---------------- */
function ensureBootstrapUser() {
  const username = normalizeUser(process.env.ARUSK_BOOTSTRAP_USER || 'ronank');
  if (!validUsername(username)) { console.warn('[arusku] ARUSK_BOOTSTRAP_USER tidak valid, memakai "ronank"'); }
  const bootUser = validUsername(username) ? username : 'ronank';
  if (!store.getUser(bootUser)) {
    let password = process.env.ARUSK_BOOTSTRAP_PASSWORD || '';
    let generated = false;
    if (!password) { password = genPassword(); generated = true; }
    const salt = newSalt();
    store.createUser(bootUser, hashPassword(password, salt), salt, true);
    console.warn(`[arusku] User bootstrap "${bootUser}" dibuat (password awal ${generated ? 'acak, lihat ' + BOOTSTRAP_FILE : 'dari env'}). Wajib diganti saat login pertama.`);
    if (generated) {
      try {
        fs.writeFileSync(BOOTSTRAP_FILE, `username: ${bootUser}\npassword: ${password}\n\nGanti password ini setelah login pertama. File ini terhapus otomatis setelah password diubah.\n`, { mode: 0o600 });
      } catch (e) { console.warn('[arusku] Gagal menulis bootstrap-password.txt:', e.message); }
    }
  }
  // Migrasi data pra-auth (app_state/state.json lama) ke user bootstrap — idempoten, jalan tiap boot.
  // Tidak pernah menimpa state user yang sudah ada: bila sudah terisi, data lama hanya dibackup ke file.
  try {
    if (db) {
      const hasLegacy = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name='app_state'").get();
      if (hasLegacy) {
        const row = db.prepare('SELECT state FROM app_state WHERE id = 1').get();
        if (row) {
          if (store.getState(bootUser).exists) {
            const bak = path.join(DATA_DIR, 'legacy-app-state-backup.json');
            if (!fs.existsSync(bak)) fs.writeFileSync(bak, row.state);
            console.warn('[arusku] app_state lama ditemukan tapi state user sudah ada — TIDAK ditimpa, backup di legacy-app-state-backup.json');
          } else {
            store.putState(bootUser, JSON.parse(row.state));
            console.log('[arusku] Data lama (app_state) dimigrasi ke user bootstrap.');
          }
          db.prepare('DELETE FROM app_state WHERE id = 1').run();
        }
      }
    } else if (fs.existsSync(JSON_FILE)) {
      const legacy = JSON.parse(fs.readFileSync(JSON_FILE, 'utf8'));
      if (store.getState(bootUser).exists) {
        fs.renameSync(JSON_FILE, JSON_FILE + '.legacy-backup');
        console.warn('[arusku] state.json lama ditemukan tapi state user sudah ada — TIDAK ditimpa, disimpan sebagai state.json.legacy-backup');
      } else {
        store.putState(bootUser, legacy);
        fs.renameSync(JSON_FILE, JSON_FILE + '.migrated');
        console.log('[arusku] Data lama (state.json) dimigrasi ke user bootstrap.');
      }
    }
  } catch (e) { console.warn('[arusku] Migrasi data lama gagal:', e.message); }
}
ensureBootstrapUser();

/* ---------------- http helpers ---------------- */
function sendJson(res, code, obj) {
  res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = []; let size = 0;
    req.on('data', (c) => { size += c.length; if (size > MAX_BODY) req.destroy(); else chunks.push(c); });
    req.on('end', () => { try { resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}')); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}
function sessionToken(req) {
  const raw = req.headers.cookie || '';
  for (const part of raw.split(';')) {
    const [k, v] = part.trim().split('=');
    if (k === 'arusk_session' && v) return v;
  }
  return null;
}
function authedUser(req) {
  const t = sessionToken(req);
  return t ? store.getSession(sha256(t)) : null;
}
function setSessionCookie(res, username) {
  store.deleteUserSessions(username);
  const token = crypto.randomBytes(32).toString('hex');
  const exp = new Date(Date.now() + SESSION_TTL_MS).toISOString();
  store.createSession(sha256(token), username, exp);
  res.setHeader('Set-Cookie', `arusk_session=${token}; HttpOnly; Path=/; SameSite=Lax; Max-Age=${Math.round(SESSION_TTL_MS / 1000)}`);
  return token;
}
function clearSessionCookie(res) {
  res.setHeader('Set-Cookie', 'arusk_session=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0');
}
const loginFailures = new Map();
const registerAttempts = new Map();
function _recent(map, req, windowMs) {
  const ip = req.socket.remoteAddress || 'unknown';
  const now = Date.now();
  const arr = (map.get(ip) || []).filter((t) => now - t < windowMs);
  map.set(ip, arr);
  return { ip, arr, now };
}
function loginRateLimited(req) { return _recent(loginFailures, req, 10 * 60 * 1000).arr.length >= 10; }
function recordLoginFailure(req) { const r = _recent(loginFailures, req, 10 * 60 * 1000); r.arr.push(r.now); loginFailures.set(r.ip, r.arr); }
function clearLoginFailures(req) { loginFailures.delete(req.socket.remoteAddress || 'unknown'); }
function registerRateLimited(req) { const r = _recent(registerAttempts, req, 10 * 60 * 1000); r.arr.push(r.now); registerAttempts.set(r.ip, r.arr); return r.arr.length > 20; }

function serveFile(res, urlPath) {
  const rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
  const abs = path.normalize(path.join(STATIC_ROOT, rel));
  const blocked = !abs.startsWith(STATIC_ROOT) || rel.includes('data/') || rel.endsWith('.db') || rel.endsWith('.migrated') || rel.endsWith('bootstrap-password.txt');
  if (blocked) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Not Found'); }
  fs.readFile(abs, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' }); return res.end('Not Found — jalankan build dulu: npm run build'); }
    res.writeHead(200, { 'Content-Type': MIME[path.extname(abs)] || 'application/octet-stream', 'Cache-Control': 'no-cache' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  try {
    if (url.pathname === '/api/health' && req.method === 'GET') {
      return sendJson(res, 200, { ok: true, app: 'arusk-mvp', version: '0.3.0', authRequired: true, storage, dbPath: storagePath, uptimeSec: Math.round((Date.now() - startedAt) / 1000) });
    }
    if (url.pathname === '/api/auth/register' && req.method === 'POST') {
      if (registerRateLimited(req)) return sendJson(res, 429, { error: 'Terlalu banyak percobaan. Coba lagi nanti.' });
      const body = await readBody(req).catch(() => ({}));
      const username = normalizeUser(body.username);
      const password = String(body.password || '');
      if (!validUsername(username)) return sendJson(res, 400, { error: 'Username 3-32 karakter: huruf/angka/titik/strip/underscore.' });
      if (password.length < 8) return sendJson(res, 400, { error: 'Password minimal 8 karakter.' });
      if (store.getUser(username)) return sendJson(res, 409, { error: 'Username sudah terdaftar.' });
      const salt = newSalt();
      store.createUser(username, hashPassword(password, salt), salt, false);
      setSessionCookie(res, username);
      return sendJson(res, 200, { ok: true, username, mustChangePassword: false });
    }
    if (url.pathname === '/api/auth/login' && req.method === 'POST') {
      if (loginRateLimited(req)) return sendJson(res, 429, { error: 'Terlalu banyak percobaan gagal. Coba lagi dalam beberapa menit.' });
      const body = await readBody(req).catch(() => ({}));
      const username = normalizeUser(body.username);
      const user = store.getUser(username);
      if (!user || !verifyPassword(body.password || '', user.salt, user.pass_hash)) {
        recordLoginFailure(req);
        return sendJson(res, 401, { error: 'Username atau password salah.' });
      }
      clearLoginFailures(req);
      setSessionCookie(res, username);
      return sendJson(res, 200, { ok: true, username, mustChangePassword: !!user.must_change });
    }
    if (url.pathname === '/api/auth/logout' && req.method === 'POST') {
      const t = sessionToken(req);
      if (t) store.deleteSession(sha256(t));
      clearSessionCookie(res);
      return sendJson(res, 200, { ok: true });
    }
    if (url.pathname === '/api/auth/me' && req.method === 'GET') {
      const username = authedUser(req);
      if (!username) return sendJson(res, 401, { error: 'unauthorized' });
      const user = store.getUser(username);
      return sendJson(res, 200, { username, mustChangePassword: user ? !!user.must_change : false });
    }
    if (url.pathname === '/api/auth/change-password' && req.method === 'POST') {
      const username = authedUser(req);
      if (!username) return sendJson(res, 401, { error: 'unauthorized' });
      const body = await readBody(req).catch(() => ({}));
      const user = store.getUser(username);
      if (!user || !verifyPassword(body.currentPassword || '', user.salt, user.pass_hash)) {
        return sendJson(res, 401, { error: 'Password saat ini salah.' });
      }
      const np = String(body.newPassword || '');
      if (np.length < 8) return sendJson(res, 400, { error: 'Password baru minimal 8 karakter.' });
      const salt = newSalt();
      store.setPassword(username, hashPassword(np, salt), salt, false);
      try { if (fs.existsSync(BOOTSTRAP_FILE)) fs.unlinkSync(BOOTSTRAP_FILE); } catch {}
      setSessionCookie(res, username);
      return sendJson(res, 200, { ok: true, username, mustChangePassword: false });
    }
    if (url.pathname === '/api/state') {
      const username = authedUser(req);
      if (!username) return sendJson(res, 401, { error: 'unauthorized' });
      if (req.method === 'GET') return sendJson(res, 200, store.getState(username));
      if (req.method === 'PUT') {
        const state = await readBody(req).catch(() => null);
        if (!state || !Array.isArray(state.accounts) || !Array.isArray(state.transactions)) {
          return sendJson(res, 400, { error: 'state tidak valid' });
        }
        return sendJson(res, 200, { ok: true, savedAt: store.putState(username, state) });
      }
      return sendJson(res, 405, { error: 'method tidak diizinkan' });
    }
    if (url.pathname.startsWith('/api/')) return sendJson(res, 404, { error: 'endpoint tidak ditemukan' });
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end('Method Not Allowed'); }
    return serveFile(res, url.pathname);
  } catch (e) {
    console.error('[arusku] error:', e);
    return sendJson(res, 500, { error: 'internal error' });
  }
});

server.listen(PORT, HOST, () => {
  console.log(`ArusKu MVP (Vue+Vite+${storage}+auth) jalan di http://${HOST}:${PORT}`);
  console.log(`Storage: ${storagePath}`);
  console.log(`Static : ${STATIC_ROOT}`);
});
for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => server.close(() => process.exit(0)));
