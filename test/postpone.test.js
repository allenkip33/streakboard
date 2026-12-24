import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import * as R from '../reminders.js';
import { reminderFor } from '../public/logic.js';

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-'));
const { server, tick } = await import('../server.js');

const DAY = '2026-12-24';
const at = (t) => new Date(`${DAY}T${t}:00Z`);
const record = (o = {}) => ({ tz: 'UTC', sent: {}, reminders: [{ id: 'a', title: 'Study', time: '19:00', days: [4], doneOn: '', streak: 3, streakUntil: DAY, again: 60, ...o }] });
// Runs the clock over the given times and returns when a reminder went out.
function sentAt(rec, times) {
  return times.filter((t) => {
    const due = R.dueReminders(rec, at(t));
    for (const r of due) rec.sent[r.id] = R.afterSend(r);
    return due.length > 0;
  });
}
const EVERY_20_MIN = Array.from({ length: 72 }, (_, i) => `${String(Math.floor(i / 3)).padStart(2, '0')}:${String((i % 3) * 20).padStart(2, '0')}`);

test('a missed reminder moves back by the chosen gap, up to three times', () => {
  assert.deepEqual(sentAt(record(), EVERY_20_MIN), ['19:00', '20:00', '21:00', '22:00']);
});

test('with the gap off there is one reminder', () => {
  assert.deepEqual(sentAt(record({ again: 0 }), EVERY_20_MIN), ['19:00']);
});

test('postponed reminders never run into the next day', () => {
  assert.deepEqual(sentAt(record({ time: '23:20', again: 30 }), [...EVERY_20_MIN, '23:50', '23:59']), ['23:20', '23:50']);
});

test('checking in stops postponed reminders', () => {
  const rec = record();
  sentAt(rec, ['19:00']);
  rec.reminders[0].doneOn = DAY;
  assert.deepEqual(sentAt(rec, EVERY_20_MIN), []);
});

test('a postponed reminder survives server downtime', () => {
  const rec = record();
  sentAt(rec, ['19:00']);
  assert.deepEqual(sentAt(rec, ['20:50']), ['20:50']);
});

test('moving a goal to a later time reminds again at that time', () => {
  const rec = record({ again: 0 });
  sentAt(rec, ['19:00']);
  rec.reminders[0].time = '21:00';
  assert.deepEqual(sentAt(rec, EVERY_20_MIN.slice(57)), ['21:00']);
});

test('records written by the previous version are not reminded twice', () => {
  const rec = record();
  rec.sent.a = DAY;
  assert.deepEqual(sentAt(rec, EVERY_20_MIN), []);
});

test('a follow-up says there is still time', () => {
  const rec = record();
  sentAt(rec, ['19:00']);
  const m = R.message(R.dueReminders(rec, at('20:00'))[0]);
  assert.match(m.body, /still time/i);
  assert.match(m.body, /3-day streak/);
  assert.equal(m.later, 'In 1 h');
});

test('Later postpones from the moment it is tapped, even when the gap is off', () => {
  const r = record({ again: 0 }).reminders[0];
  assert.equal(R.postpone(r, undefined, { day: DAY, minutes: 19 * 60 + 25 }).next, 20 * 60 + 25);
  assert.equal(R.postpone(r, undefined, { day: DAY, minutes: 23 * 60 + 30 }).next, 23 * 60 + 59);
});

test('the app sends the chosen gap to the server', () => {
  const g = { id: 'a', name: 'x', target: 5, remind: '19:00', created: DAY, days: [4], weekly: 0, past: [], log: {}, again: 30 };
  assert.equal(reminderFor(g, DAY).again, 30);
});

test('server: postpones on its own and with the Later button', async (t) => {
  await new Promise((r) => server.listen(0, r));
  t.after(() => { server.closeAllConnections(); server.close(); });
  const post = (u, b) => fetch(`http://127.0.0.1:${server.address().port}${u}`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const ec = crypto.createECDH('prime256v1'); ec.generateKeys();
  const endpoint = 'https://fcm.googleapis.com/fcm/send/postpone';
  const subscription = { endpoint, keys: { p256dh: ec.getPublicKey('base64url'), auth: crypto.randomBytes(16).toString('base64url') } };
  const sync = { subscription, tz: 'UTC', reminders: record().reminders };
  assert.equal((await post('/api/sync', sync)).status, 200);
  let sent = 0;
  const send = async () => { sent++; return 201; };
  await tick(at('19:00'), send); await post('/api/sync', sync); await tick(at('19:30'), send);
  assert.equal(sent, 1);
  await tick(at('20:00'), send);
  assert.equal(sent, 2, 'opening the app must not cancel the postponed reminder');
  const today = R.localNow('UTC').day;
  assert.equal((await post('/api/later', { endpoint, id: 'a', day: today })).status, 200);
  assert.equal((await post('/api/later', { endpoint, id: 'a', day: '2020-01-01' })).status, 400);
  assert.equal((await post('/api/later', { endpoint, id: 'nope', day: today })).status, 404);
});
