// Decides which reminders are due. Pure functions, so they are easy to test.
import { shift, weekday, monday } from './public/logic.js';

const GRACE_MIN = 15; // still send if the server was briefly down
const MAX_AGAIN = 3; // how many times a missed reminder moves back in one day
const LATER_MIN = 60; // the Later button, for goals that are not reminded again
const DAY_MIN = 24 * 60;

// record.sent[id] = { day, time, n, next }: n reminders sent for that day and time,
// and the minute of the day for the next one, or null. Version 1 stored only the day.
function sentToday(record, r, day) {
  const s = record.sent?.[r.id];
  if (s === day) return { n: 1, next: null };
  return s?.day === day && s.time === r.time ? s : null;
}

export function localNow(tz, date = new Date()) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: tz, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit',
  }).formatToParts(date).map((x) => [x.type, x.value]));
  const day = `${p.year}-${p.month}-${p.day}`;
  return { day, weekday: new Date(`${day}T00:00:00Z`).getUTCDay(), minutes: Number(p.hour) * 60 + Number(p.minute) };
}

export function dueReminders(record, date = new Date()) {
  const now = localNow(record.tz, date);
  return record.reminders.filter((r) => {
    if (!r.days.includes(now.weekday) || r.doneOn === now.day) return false;
    if (r.weekly && r.week === monday(now.day) && r.weekDone >= r.weekly) return false;
    const s = sentToday(record, r, now.day);
    if (s) return s.next !== null && now.minutes >= s.next;
    const [h, m] = r.time.split(':').map(Number);
    const late = now.minutes - (h * 60 + m);
    return late >= 0 && late < GRACE_MIN;
  }).map((r) => ({ ...r, day: now.day, minutes: now.minutes, n: sentToday(record, r, now.day)?.n || 0 }));
}

// What to remember once a due reminder has gone out: when to try again if it is missed.
export function afterSend(r) {
  const next = r.minutes + r.again;
  return { day: r.day, time: r.time, n: r.n + 1, next: r.again > 0 && r.n < MAX_AGAIN && next < DAY_MIN ? next : null };
}

// The Later button: remind again after the goal's gap, but still today.
export function postpone(r, sent, now) {
  const n = sent?.day === now.day && sent.time === r.time ? sent.n : 0;
  return { day: now.day, time: r.time, n, next: Math.min(now.minutes + (r.again || LATER_MIN), DAY_MIN - 1) };
}

const gap = (min) => (min < 60 ? `${min} min` : `${min / 60} h`);
export function message(r) {
  const streak = r.streak > 0 && r.day <= r.streakUntil ? `${r.streak}-day streak` : '';
  const body = r.n > 0
    ? (streak ? `There's still time today to keep your ${streak}.` : "There's still time today. A short session counts.")
    : (streak ? `You're on a ${streak}. Check in today to keep it.` : 'Time to start. Check in when you finish.');
  return { title: r.title, body, tag: r.id, url: `/#${r.id}`, id: r.id, day: r.day, later: `In ${gap(r.again || LATER_MIN)}` };
}

// Records a check-in made from a notification. The app sends exact figures when next opened.
export function markDone(r, day) {
  if (r.doneOn >= day) return r;
  const week = monday(day);
  let next = shift(day, 1);
  for (let i = 0; i < 6 && r.days.length && !r.days.includes(weekday(next)); i++) next = shift(next, 1);
  const alive = r.streak > 0 && day <= r.streakUntil;
  return {
    ...r, doneOn: day, streak: alive ? r.streak + 1 : 1,
    streakUntil: alive && r.streakUntil > next ? r.streakUntil : next,
    week, weekDone: (r.week === week ? r.weekDone : 0) + 1,
  };
}
