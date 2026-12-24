// Serves the app and sends reminders. No dependencies: Node 20 or newer.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { createVapidKeys, sendPush } from './push.js';
import { dueReminders, message, markDone, afterSend, postpone, localNow } from './reminders.js';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), 'public');
const DATA = process.env.DATA_DIR || path.join(path.dirname(ROOT), 'data');
const PORT = Number(process.env.PORT || 3000);
const SUBJECT = process.env.VAPID_SUBJECT || 'mailto:admin@example.com';
const MAX_BODY = 32 * 1024;
const MAX_RECORDS = Number(process.env.MAX_DEVICES || 20000);

fs.mkdirSync(DATA, { recursive: true, mode: 0o700 });
const readJson = (f, fallback) => {
  try { return JSON.parse(fs.readFileSync(path.join(DATA, f), 'utf8')); }
  catch (e) { if (e.code === 'ENOENT') return fallback; throw e; }
};
const writeJson = (f, v) => {
  const to = path.join(DATA, f);
  fs.writeFileSync(`${to}.tmp`, JSON.stringify(v), { mode: 0o600 });
  fs.renameSync(`${to}.tmp`, to);
};

let vapid = process.env.VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY
  ? { publicKey: process.env.VAPID_PUBLIC_KEY, privateKey: process.env.VAPID_PRIVATE_KEY }
  : readJson('vapid.json', null);
if (!vapid) { vapid = createVapidKeys(); writeJson('vapid.json', vapid); }

const records = new Map(Object.entries(readJson('devices.json', {})));
let dirty = false;
const flush = () => { if (dirty) { dirty = false; writeJson('devices.json', Object.fromEntries(records)); } };
setInterval(flush, 2000).unref();

// The server POSTs to these URLs, so only accept real browser push services (prevents SSRF).
const PUSH_HOSTS = [/^fcm\.googleapis\.com$/, /\.push\.services\.mozilla\.com$/, /\.push\.apple\.com$/, /\.notify\.windows\.com$/];
export function validEndpoint(s) {
  try {
    const u = new URL(s);
    return s.length < 1000 && u.protocol === 'https:' && !u.port && !u.username && PUSH_HOSTS.some((h) => h.test(u.hostname));
  } catch { return false; }
}
const DAY = /^\d{4}-\d\d-\d\d$/;
const count = (v, max = Infinity) => (Number.isInteger(v) && v >= 0 && v <= max ? v : 0);
const str = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
function parseSync(b) {
  const s = b?.subscription;
  if (!str(s?.endpoint, 1000) || !validEndpoint(s.endpoint)) return null;
  if (!str(s.keys?.p256dh, 100) || !str(s.keys?.auth, 40)) return null;
  const pub = Buffer.from(s.keys.p256dh, 'base64url');
  if (pub.length !== 65 || pub[0] !== 4 || Buffer.from(s.keys.auth, 'base64url').length !== 16) return null;
  if (!str(b.tz, 60)) return null;
  try { new Intl.DateTimeFormat('en', { timeZone: b.tz }); } catch { return null; }
  if (!Array.isArray(b.reminders) || b.reminders.length > 50) return null;
  const reminders = [];
  for (const r of b.reminders) {
    if (!str(r?.id, 40) || !/^[a-z0-9-]+$/.test(r.id) || !str(r.title, 120) || !/^([01]\d|2[0-3]):[0-5]\d$/.test(r.time)) return null;
    if (!Array.isArray(r.days) || !r.days.every((d) => Number.isInteger(d) && d >= 0 && d < 7)) return null;
    reminders.push({
      id: r.id, title: r.title, time: r.time, days: [...new Set(r.days)],
      doneOn: DAY.test(r.doneOn) ? r.doneOn : '',
      streak: count(r.streak), streakUntil: DAY.test(r.streakUntil) ? r.streakUntil : '',
      weekly: count(r.weekly, 7), week: DAY.test(r.week) ? r.week : '', weekDone: count(r.weekDone, 7),
      again: count(r.again, 720),
    });
  }
  return { subscription: { endpoint: s.endpoint, keys: { p256dh: s.keys.p256dh, auth: s.keys.auth } }, tz: b.tz, reminders };
}
const keyFor = (endpoint) => crypto.createHash('sha256').update(endpoint).digest('hex');

const hits = new Map();
setInterval(() => hits.clear(), 60_000).unref();
function limited(req) {
  // Set TRUST_PROXY=1 only behind a proxy that appends the real address.
  const fwd = process.env.TRUST_PROXY === '1' && req.headers['x-forwarded-for'];
  const ip = fwd ? String(fwd).split(',').pop().trim() : req.socket.remoteAddress;
  const n = (hits.get(ip) || 0) + 1;
  hits.set(ip, n);
  return n > 60;
}

const HEADERS = {
  'Content-Security-Policy': "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data:; connect-src 'self'; manifest-src 'self'; worker-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'",
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Strict-Transport-Security': 'max-age=31536000',
};
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const reply = (res, code, body = '', type = 'application/json') => {
  res.writeHead(code, { ...HEADERS, 'Content-Type': type, 'Cache-Control': 'no-cache' });
  res.end(typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body));
};
async function readBody(req) {
  let size = 0; const parts = [];
  for await (const c of req) { size += c.length; if (size > MAX_BODY) throw new Error('too large'); parts.push(c); }
  return JSON.parse(Buffer.concat(parts).toString('utf8'));
}

async function api(req, res, url) {
  if (url === '/api/health') return reply(res, 200, { ok: true });
  if (url === '/api/key' && req.method === 'GET') return reply(res, 200, { key: vapid.publicKey });
  if (req.method !== 'POST') return reply(res, 405, { error: 'method' });
  if (limited(req)) return reply(res, 429, { error: 'slow down' });
  if (!/^application\/json/.test(req.headers['content-type'] || '')) return reply(res, 415, { error: 'json only' });
  let body;
  try { body = await readBody(req); } catch { return reply(res, 400, { error: 'bad request' }); }
  if (url === '/api/sync') {
    const rec = parseSync(body);
    if (!rec) return reply(res, 400, { error: 'invalid' });
    const k = keyFor(rec.subscription.endpoint);
    if (!records.has(k) && records.size >= MAX_RECORDS) return reply(res, 503, { error: 'full' });
    records.set(k, { ...rec, sent: records.get(k)?.sent || {} });
    dirty = true;
    return reply(res, 200, { ok: true });
  }
  if (url === '/api/test') {
    const rec = records.get(keyFor(String(body?.endpoint)));
    if (!rec) return reply(res, 404, { error: 'unknown' });
    const status = await sendPush(rec.subscription, { title: 'Reminders are on', body: 'This is how they will look.', tag: 'test', url: '/' }, vapid, SUBJECT).catch(() => 0);
    return reply(res, status >= 200 && status < 300 ? 200 : 502, { status });
  }
  if (url === '/api/done' || url === '/api/later') { // buttons on a notification
    if (!DAY.test(body?.day) || Number.isNaN(Date.parse(body.day))) return reply(res, 400, { error: 'invalid' });
    const rec = records.get(keyFor(String(body.endpoint)));
    const i = rec ? rec.reminders.findIndex((r) => r.id === body.id) : -1;
    if (i < 0) return reply(res, 404, { error: 'unknown' });
    const now = localNow(rec.tz), r = rec.reminders[i];
    if (url === '/api/later') {
      if (body.day !== now.day) return reply(res, 400, { error: 'past' });
      rec.sent = { ...rec.sent, [r.id]: postpone(r, rec.sent?.[r.id], now) };
    } else {
      if (body.day > now.day) return reply(res, 400, { error: 'future' });
      rec.reminders[i] = markDone(r, body.day);
    }
    dirty = true;
    return reply(res, 200, { ok: true });
  }
  if (url === '/api/unsubscribe') {
    if (records.delete(keyFor(String(body?.endpoint)))) dirty = true;
    return reply(res, 200, { ok: true });
  }
  return reply(res, 404, { error: 'not found' });
}

export const server = http.createServer((req, res) => {
  const url = req.url.split('?')[0];
  if (url.startsWith('/api/')) return void api(req, res, url).catch(() => { if (!res.headersSent) reply(res, 500, { error: 'server' }); });
  if (req.method !== 'GET' && req.method !== 'HEAD') return reply(res, 405);
  let rel;
  try { rel = decodeURIComponent(url === '/' ? '/index.html' : url); } catch { return reply(res, 400); }
  const file = path.join(ROOT, path.normalize(rel));
  if (!file.startsWith(ROOT + path.sep)) return reply(res, 404);
  fs.readFile(file, (err, buf) => (err ? reply(res, 404, 'Not found', 'text/plain') : reply(res, 200, buf, TYPES[path.extname(file)] || 'application/octet-stream')));
});

let running = false;
export async function tick(now = new Date(), send = sendPush) {
  if (running) return;
  running = true;
  try {
    for (const [k, rec] of records) {
      for (const r of dueReminders(rec, now)) {
        let status = 0;
        try { status = await send(rec.subscription, message(r), vapid, SUBJECT); } catch { /* retried next tick */ }
        if (status === 404 || status === 410) { records.delete(k); dirty = true; break; }
        if (status >= 200 && status < 300) {
          // A sync may have replaced the record while the push was in flight.
          const cur = records.get(k);
          if (cur) { cur.sent = { ...cur.sent, [r.id]: afterSend(r) }; dirty = true; }
        }
      }
    }
  } finally { running = false; }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  server.listen(PORT, () => console.log(`Streakboard on http://localhost:${PORT}`));
  setInterval(tick, 20_000);
  for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => { flush(); process.exit(0); });
}
