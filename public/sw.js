// Offline copy of the app, plus reminder notifications.
importScripts('/queue.js');
const CACHE = 'streakboard-v3'; // raise this number when you change any file
const FILES = ['/', '/style.css', '/app.js', '/logic.js', '/queue.js', '/templates.js', '/manifest.webmanifest', '/icon-192.png'];

self.addEventListener('install', (e) => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES))); });
self.addEventListener('activate', (e) => e.waitUntil(
  caches.keys().then((ks) => Promise.all(ks.filter((k) => k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim())));

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return;
  // Network first, so updates arrive; saved copy when offline.
  e.respondWith(fetch(e.request).then((r) => {
    if (r.ok) { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); }
    return r;
  }).catch(async () => (await caches.match(e.request)) || (e.request.mode === 'navigate' && await caches.match('/')) || Response.error()));
});

// renotify: a postponed reminder replaces the missed one and still makes a sound.
const notify = (d) => self.registration.showNotification(d.title || 'Streakboard', {
  body: d.body || 'Time to check in.', tag: d.tag, renotify: !!d.tag, icon: '/icon-192.png', badge: '/badge.png', data: d,
  actions: d.id && d.day ? [{ action: 'done', title: 'Done' }, { action: 'later', title: d.later || 'Later' }] : [],
});
self.addEventListener('push', (e) => {
  let d = {};
  try { d = e.data.json(); } catch { /* use defaults */ }
  e.waitUntil(notify(d));
});
self.addEventListener('notificationclick', (e) => {
  e.notification.close();
  if (e.action === 'done') return e.waitUntil(checkIn(e.notification.data));
  if (e.action === 'later') return e.waitUntil(later(e.notification.data));
  const to = new URL(e.notification.data?.url || '/', location.origin).href;
  e.waitUntil(self.clients.matchAll({ type: 'window' }).then(async (ws) => {
    if (!ws[0]) return self.clients.openWindow(to);
    await ws[0].focus();
    ws[0].postMessage({ open: new URL(to).hash });
  }));
});
// Logs a check-in without opening the app, then tells any open tab and the server.
async function checkIn({ id, day }) {
  await self.checkinQueue.add({ id, day });
  for (const w of await self.clients.matchAll({ type: 'window' })) w.postMessage({ checkedIn: true });
  await tell('/api/done', { id, day });
}
async function later(d) {
  if (!await tell('/api/later', { id: d.id, day: d.day })) await notify({ ...d, body: 'Could not postpone this reminder. Check your connection and try again.' });
}
async function tell(url, item) {
  const sub = await self.registration.pushManager.getSubscription();
  if (!sub) return false;
  return fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ endpoint: sub.endpoint, ...item }) }).then((r) => r.ok, () => false);
}
