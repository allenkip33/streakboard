import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { encrypt, vapidHeader, createVapidKeys } from '../push.js';
import { dueReminders, localNow, message, markDone } from '../reminders.js';
import { goalStreak, overallStreak, parseOutline, toOutline, mergeOutline, reschedule, dueOn, weekCount, backupDue, reminderFor } from '../public/logic.js';
import { TEMPLATES } from '../public/templates.js';

process.env.DATA_DIR = fs.mkdtempSync(path.join(os.tmpdir(), 'sb-'));
const { server, tick, validEndpoint } = await import('../server.js');

test('encryption matches the RFC 8291 example', () => {
  const out = encrypt('When I grow up, I want to be a watermelon', {
    keys: { p256dh: 'BCVxsr7N_eNgVRqvHtD0zTZsEc6-VV-JvLexhqUzORcxaOzi6-AYWXvTBHm4bjyPjs7Vd8pZGH6SRpkNtoIAiw4', auth: 'BTBZMqHH6r4Tts7J_aSIgg' },
  }, { privateKey: 'yfWPiYE-n46HLnH0KqZOF1fJJU3MYrct3AELtAQ-oRw', salt: 'DGv6ra1nlYgDCS1FRnbzlw' });
  assert.equal(out.toString('base64url'), 'DGv6ra1nlYgDCS1FRnbzlwAAEABBBP4z9KsN6nGRTbVYI_c7VJSPQTBtkgcy27mlmlMoZIIgDll6e3vCYLocInmYWAmS6TlzAC8wEqKK6PBru3jl7A_yl95bQpu6cVPTpK4Mqgkf1CXztLVBSt2Ks3oZwbuwXPXLWyouBWLVWGNWQexSgSxsj_Qulcy4a-fN');
});

test('VAPID token is signed with the public key it names', () => {
  const keys = createVapidKeys();
  const [, t] = vapidHeader('https://fcm.googleapis.com/x', keys, 'mailto:a@b.c').match(/t=([^,]+)/);
  const [a, b, s] = t.split('.');
  const pub = Buffer.from(keys.publicKey, 'base64url');
  const key = crypto.createPublicKey({ format: 'jwk', key: { kty: 'EC', crv: 'P-256', x: pub.subarray(1, 33).toString('base64url'), y: pub.subarray(33).toString('base64url') } });
  assert.ok(crypto.verify('sha256', Buffer.from(`${a}.${b}`), { key, dsaEncoding: 'ieee-p1363' }, Buffer.from(s, 'base64url')));
});

test('streaks: rest days are safe, missed days break, today is still open', () => {
  const g = (log, days) => ({ log: Object.fromEntries(log.map((d) => [d, 30])), days, created: '2026-12-01' });
  const daily = [0, 1, 2, 3, 4, 5, 6];
  const three = goalStreak(g(['2026-12-21', '2026-12-22', '2026-12-23'], daily), '2026-12-24');
  assert.deepEqual([three.current, three.best], [3, 3]);
  assert.equal(goalStreak(g(['2026-12-21', '2026-12-22'], daily), '2026-12-24').current, 0);
  assert.equal(goalStreak(g(['2026-12-18', '2026-12-21'], [1, 2, 3, 4, 5]), '2026-12-21').current, 2); // Fri then Mon
  assert.equal(goalStreak(g([], daily), '2026-12-24').current, 0);
  assert.equal(overallStreak([g(['2026-12-22'], daily), g(['2026-12-23'], daily)], '2026-12-24').current, 2);
});

test('outline parsing', () => {
  assert.deepEqual(parseOutline('# One\n- a\n2. b\n\n# Two\n- [x] c'), [
    { name: 'One', tasks: [{ name: 'a', done: false }, { name: 'b', done: false }] }, { name: 'Two', tasks: [{ name: 'c', done: true }] }]);
});

test('reminders use the device time zone, chosen days and skip finished days', () => {
  const at = new Date('2026-12-24T16:00:00Z'); // 19:00 Thursday in Nairobi
  assert.deepEqual(localNow('Africa/Nairobi', at), { day: '2026-12-24', weekday: 4, minutes: 1140 });
  const rec = (r) => ({ tz: 'Africa/Nairobi', reminders: [{ id: 'a', time: '19:00', days: [4], ...r }] });
  assert.equal(dueReminders(rec(), at).length, 1);
  assert.equal(dueReminders(rec({ time: '19:01' }), at).length, 0);
  assert.equal(dueReminders(rec({ days: [5] }), at).length, 0);
  assert.equal(dueReminders(rec({ doneOn: '2026-12-24' }), at).length, 0);
});

test('only real push services are accepted', () => {
  assert.ok(validEndpoint('https://fcm.googleapis.com/fcm/send/abc'));
  for (const bad of ['http://fcm.googleapis.com/x', 'https://127.0.0.1/', 'https://fcm.googleapis.com.evil.test/', 'https://evilnotify.windows.com.test/', 'file:///etc/passwd']) assert.ok(!validEndpoint(bad), bad);
});

test('server: sync, send once, block bad input and path traversal', async (t) => {
  t.after(() => { server.closeAllConnections(); server.close(); }); // also when an assertion fails
  await new Promise((r) => server.listen(0, r));
  const base = `http://127.0.0.1:${server.address().port}`;
  const post = (u, b) => fetch(base + u, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(b) });
  const ec = crypto.createECDH('prime256v1'); ec.generateKeys();
  const subscription = { endpoint: 'https://fcm.googleapis.com/fcm/send/abc', keys: { p256dh: ec.getPublicKey('base64url'), auth: crypto.randomBytes(16).toString('base64url') } };
  const body = { subscription, tz: 'Africa/Nairobi', reminders: [{ id: 'goal-1', title: 'Study', time: '19:00', days: [4], doneOn: '', streak: 3, streakUntil: '2026-12-24' }] };
  assert.equal((await post('/api/sync', body)).status, 200);
  assert.equal((await post('/api/sync', { ...body, subscription: { ...subscription, endpoint: 'https://169.254.169.254/' } })).status, 400);
  const sent = [];
  const send = async (_s, m) => { sent.push(m); return 201; };
  await tick(new Date('2026-12-24T16:00:10Z'), send);
  await post('/api/sync', body);
  await tick(new Date('2026-12-24T16:00:40Z'), send);
  assert.equal(sent.length, 1);
  assert.match(sent[0].body, /3-day streak/);
  const done = (day) => post('/api/done', { endpoint: subscription.endpoint, id: 'goal-1', day });
  assert.equal((await done('nonsense')).status, 400);
  assert.equal((await post('/api/done', { endpoint: 'https://fcm.googleapis.com/other', id: 'goal-1', day: '2026-12-24' })).status, 404);
  assert.equal((await done('2026-12-24')).status, 200);
  await tick(new Date('2026-12-31T16:00:00Z'), send); // next Thursday, app never opened
  assert.match(sent.pop().body, /4-day streak/);
  await post('/api/sync', body);
  await tick(new Date('2027-01-07T16:00:00Z'), async () => 410); // expired device is forgotten
  await tick(new Date('2027-01-07T16:01:00Z'), send);
  assert.equal(sent.length, 1);
  assert.equal((await fetch(`${base}/`)).status, 200);
  assert.equal((await fetch(`${base}/..%2fserver.js`)).status, 404);
});

/* ---------- schedules, freezes, weekly goals ---------- */
const DAILY = [0, 1, 2, 3, 4, 5, 6];
const range = (a, b) => { const out = []; for (let d = new Date(`${a}T12:00:00Z`); d <= new Date(`${b}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1)) out.push(d.toISOString().slice(0, 10)); return out; };
const goal = (log, o = {}) => ({ id: 'a', name: 'Goal', target: 30, remind: '19:00', created: '2026-01-01', days: DAILY, weekly: 0, past: [], milestones: [], ...o, log: Object.fromEntries(log.map((d) => [d, 30])) });

test('changing the days of a goal keeps the streak already earned', () => {
  const log = range('2026-12-01', '2026-12-24').filter((d) => new Date(d).getUTCDay() !== 0);
  const g = goal(log, { days: [1, 2, 3, 4, 5, 6] });
  assert.equal(goalStreak(g, '2026-12-24').current, 21);
  Object.assign(g, reschedule(g, { days: DAILY, weekly: 0 }, '2026-12-24'));
  assert.deepEqual(g.days, DAILY);
  assert.equal(goalStreak(g, '2026-12-24').current, 21);
  assert.equal(goalStreak(g, '2026-12-28').current, 0, 'new days count from now on');
});

test('several schedule edits on one day keep only the schedule before that day', () => {
  const g = goal([], { days: [1] });
  Object.assign(g, reschedule(g, { days: [2], weekly: 0 }, '2026-12-24'));
  Object.assign(g, reschedule(g, { days: [3], weekly: 0 }, '2026-12-24'));
  assert.deepEqual(g.past, [{ until: '2026-12-24', days: [1], weekly: 0 }]);
  assert.deepEqual(reschedule(g, { days: [3], weekly: 0 }, '2026-12-25').past, g.past, 'no change, no entry');
});

test('two missed days a month are frozen, a third breaks the streak', () => {
  const g = goal(['2026-12-10', '2026-12-12', '2026-12-14']);
  const s = goalStreak(g, '2026-12-14', '2026-12-01');
  assert.deepEqual([s.current, s.frozen, s.freezesLeft], [3, ['2026-12-11', '2026-12-13'], 0]);
  assert.equal(goalStreak(g, '2026-12-16', '2026-12-01').current, 0);
});

test('freezes never change days before the feature arrived', () => {
  const s = goalStreak(goal(['2026-12-10', '2026-12-12']), '2026-12-12', '2026-12-12');
  assert.deepEqual([s.current, s.freezesLeft], [1, 2]);
});

test('weekly goals break only when a week ends short', () => {
  const g = goal(['2026-12-07', '2026-12-09', '2026-12-13', '2026-12-15', '2026-12-16', '2026-12-17'], { weekly: 3 });
  assert.equal(goalStreak(g, '2026-12-27').current, 6, 'Sunday is still open');
  assert.equal(goalStreak(g, '2026-12-28').current, 0);
  assert.equal(goalStreak(goal(['2026-12-12'], { weekly: 3 }), '2026-12-14').current, 1, 'the starting week is free');
});

test('a freeze covers one missing check-in of a weekly goal', () => {
  const g = goal(['2026-12-07', '2026-12-09'], { weekly: 3 });
  const s = goalStreak(g, '2026-12-14', '2026-12-01');
  assert.deepEqual([s.current, s.freezesLeft], [2, 1]);
});

test('overall streak survives gaps when the only goal is weekly', () => {
  const g = goal(['2026-12-07', '2026-12-10'], { weekly: 2 });
  assert.equal(overallStreak([g], '2026-12-14').current, 2);
  assert.equal(overallStreak([g], '2026-12-21').current, 0);
});

test('a weekly goal is due until its week is complete', () => {
  const g = goal(['2026-12-21', '2026-12-22'], { weekly: 2 });
  assert.equal(weekCount(g, '2026-12-24'), 2);
  assert.equal(dueOn(g, '2026-12-24'), false);
  assert.equal(dueOn(g, '2026-12-28'), true);
});

/* ---------- reminders ---------- */
test('a reminder does not claim a streak that has already ended', () => {
  const r = reminderFor(goal(['2026-12-20', '2026-12-21']), '2026-12-21');
  assert.deepEqual([r.streak, r.streakUntil, r.doneOn], [2, '2026-12-22', '2026-12-21']);
  assert.match(message({ ...r, day: '2026-12-22' }).body, /2-day streak/);
  assert.doesNotMatch(message({ ...r, day: '2026-12-23' }).body, /streak/);
});

test('the last day of a streak allows for rest days', () => {
  assert.equal(reminderFor(goal(['2026-12-18'], { days: [1, 5] }), '2026-12-18').streakUntil, '2026-12-21');
});

test('weekly reminders stop when the week is complete and return on Monday', () => {
  const r = reminderFor(goal(['2026-12-21', '2026-12-22'], { weekly: 2 }), '2026-12-22');
  const at = (d) => dueReminders({ tz: 'UTC', reminders: [r] }, new Date(`${d}T19:00:00Z`)).length;
  assert.deepEqual([at('2026-12-24'), at('2026-12-28')], [0, 1]);
});

test('Done from a notification counts once and completes the week', () => {
  const r = reminderFor(goal(['2026-12-21'], { weekly: 2 }), '2026-12-21');
  const once = markDone(r, '2026-12-23');
  assert.deepEqual([once.doneOn, once.streak, once.weekDone], ['2026-12-23', 2, 2]);
  assert.deepEqual(markDone(once, '2026-12-23'), once);
  assert.equal(markDone(reminderFor(goal(['2026-12-01']), '2026-12-01'), '2026-12-24').streak, 1, 'an ended streak restarts');
});

/* ---------- plans, backups, templates ---------- */
test('renaming a milestone keeps ticks and notes', () => {
  const ms = [{ name: 'Week 1', tasks: [{ name: 'Read', note: 'n', done: true }, { name: 'Run', note: '', done: false }] }];
  assert.deepEqual(mergeOutline(toOutline(ms).replace('Week 1', 'Start'), ms), [{ ...ms[0], name: 'Start' }]);
});

test('a new task is not ticked because another milestone has the same name', () => {
  const ms = [{ name: 'Week 1', tasks: [{ name: 'Review', note: '', done: true }] }];
  assert.deepEqual(mergeOutline('# Week 0\n- Review\n# Week 1\n- Review', ms).map((m) => m.tasks[0].done), [false, true]);
});

test('backup nudge waits for three weeks and seven new check-ins', () => {
  const goals = [goal(range('2026-12-01', '2026-12-10'))];
  assert.equal(backupDue({ goals }, '2026-12-21'), false);
  assert.equal(backupDue({ goals }, '2026-12-22'), true);
  assert.equal(backupDue({ goals, backupSnooze: '2026-12-29' }, '2026-12-22'), false);
  assert.equal(backupDue({ goals, backupAt: '2026-12-11' }, '2027-02-01'), false, 'nothing new to save');
  assert.equal(backupDue({ goals: [] }, '2026-12-22'), false);
});

test('templates are complete and survive the plan editor', () => {
  assert.ok(TEMPLATES.length >= 4);
  for (const t of TEMPLATES) {
    assert.ok(t.name && t.target > 0 && t.milestones.length, t.name);
    assert.deepEqual(mergeOutline(toOutline(t.milestones), t.milestones), t.milestones.map((m) => ({ name: m.name, tasks: m.tasks.map((x) => ({ name: x.name, note: x.note || '', done: false })) })));
  }
});
