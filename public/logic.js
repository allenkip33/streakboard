// Dates and streaks. Pure functions shared by the app and the tests.
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const parse = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const shift = (s, n) => { const d = parse(s); d.setDate(d.getDate() + n); return iso(d); };
export const weekday = (s) => parse(s).getDay();

export const monday = (s) => shift(s, -((weekday(s) + 6) % 7));

export const FREEZES = 2; // missed days forgiven per calendar month
const HORIZON = 60; // how far ahead to look for the day a streak would end

// done(day): something was logged. due(day): the day was scheduled.
// need(sunday): check-ins that week had to reach, or 0. Weeks run Monday to Sunday.
// Rest days never break a streak, and today only breaks it once it is over.
// Freezes cover misses from freezeFrom on, so older streaks stay as they were.
function streaks({ done, due, need, first, today, freezeFrom }) {
  if (!first || first > today) return { current: 0, best: 0, frozen: [], freezesLeft: FREEZES, until: today };
  let run = 0, best = 0, count = 0, now;
  const used = {}, frozen = [];
  const miss = (d, n) => {
    const m = d.slice(0, 7), total = (used[m] || 0) + n;
    if (run && freezeFrom && d >= freezeFrom && total <= FREEZES) { used[m] = total; frozen.push(d); } else run = 0;
  };
  // Past today, pretend nothing more is logged to find when the streak ends.
  for (let d = first, end = shift(today, HORIZON); d <= end; d = shift(d, 1)) {
    if (weekday(d) === 1) count = 0;
    const did = d <= today && done(d);
    if (did) { run++; count++; best = Math.max(best, run); }
    if (d === today) now = { current: run, best, frozen: [...frozen], freezesLeft: FREEZES - (used[d.slice(0, 7)] || 0) };
    if (!did && due(d)) miss(d, 1);
    if (weekday(d) === 0 && need(d) > count) miss(d, need(d) - count);
    if (d >= today && !run) return { ...now, until: d };
  }
  return { ...now, until: shift(today, HORIZON) };
}
const firstDay = (logs) => logs.flatMap((l) => Object.keys(l)).sort()[0];

// Each entry in g.past is the schedule that applied before its `until` day.
const planOn = (g, d) => (g.past || []).find((p) => d < p.until) || g;
const scheduled = (g, d) => { const p = planOn(g, d); return !p.weekly && p.days.includes(weekday(d)); };
// The week a goal starts, or changes to or from weekly, is not counted.
function weekNeed(g, sunday, first) {
  const start = shift(sunday, -6);
  if (start < first) return 0;
  return Math.min(...Array.from({ length: 7 }, (_, i) => planOn(g, shift(start, i)).weekly || 0));
}
export function reschedule(g, next, today) {
  const past = g.past || [], key = (p) => `${[...p.days].sort()}/${p.weekly || 0}`;
  if (key(g) === key(next) || past.at(-1)?.until === today) return { ...next, past };
  return { ...next, past: [...past, { until: today, days: g.days, weekly: g.weekly || 0 }] };
}

export function goalStreak(g, today, freezeFrom) {
  const first = firstDay([g.log]);
  return streaks({ done: (d) => g.log[d] > 0, due: (d) => scheduled(g, d), need: (s) => weekNeed(g, s, first), first, today, freezeFrom });
}
export function overallStreak(goals, today, freezeFrom) {
  const first = firstDay(goals.map((g) => g.log));
  return streaks({
    done: (d) => goals.some((g) => g.log[d] > 0),
    due: (d) => goals.some((g) => g.created <= d && scheduled(g, d)),
    // Any check-in counts here, so only the easiest weekly goal has to be matched.
    need: (s) => { const ns = goals.filter((g) => g.created <= shift(s, -6)).map((g) => weekNeed(g, s, first)).filter(Boolean); return ns.length ? Math.min(...ns) : 0; },
    first, today, freezeFrom,
  });
}

export const weekCount = (g, day) => Array.from({ length: 7 }, (_, i) => shift(monday(day), i)).filter((d) => g.log[d] > 0).length;
export const dueOn = (g, day) => (g.weekly ? weekCount(g, day) < g.weekly : g.days.includes(weekday(day)));

// What the server needs to send one goal's reminder while the app is closed.
export function reminderFor(g, today, freezeFrom) {
  const s = goalStreak(g, today, freezeFrom);
  return { id: g.id, title: g.name, time: g.remind, again: g.again ?? 0, days: g.days, doneOn: g.log[today] ? today : '', streak: s.current, streakUntil: s.until, weekly: g.weekly || 0, week: monday(today), weekDone: weekCount(g, today) };
}

// Progress lives in one browser: suggest a backup after 3 weeks and 7 new check-ins.
export function backupDue({ goals, backupAt = '', backupSnooze = '' }, today) {
  const since = backupAt || firstDay(goals.map((g) => g.log));
  if (!since || today < shift(since, 21) || today < backupSnooze) return false;
  return goals.flatMap((g) => Object.keys(g.log)).filter((d) => d > backupAt).length >= 7;
}

export const taskCount = (g) => {
  const all = g.milestones.flatMap((m) => m.tasks);
  return { done: all.filter((t) => t.done).length, total: all.length };
};

// "# Heading" starts a milestone; any other line is a task.
export function parseOutline(text) {
  const out = [];
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('#')) { out.push({ name: line.replace(/^#+\s*/, '') || 'Milestone', tasks: [] }); continue; }
    if (!out.length) out.push({ name: 'Tasks', tasks: [] });
    const name = line.replace(/^([-*•]|\d+[.)])\s+/, '').replace(/^\[[ x]\]\s*/i, '');
    if (name) out.at(-1).tasks.push({ name, done: /^([-*•]\s+)?\[x\]/i.test(line) });
  }
  return out;
}
export const toOutline = (ms) => ms.map((m) => [`# ${m.name}`, ...m.tasks.map((t) => `- ${t.name}`)].join('\n')).join('\n\n');

// Reads an edited plan, keeping ticks and notes. Tasks still under the same milestone
// are matched first; what is left is matched by name, so milestones can be renamed.
export function mergeOutline(text, old) {
  const pool = old.flatMap((m) => m.tasks.map((t) => ({ m: m.name, t })));
  const take = (test) => { const i = pool.findIndex(test); return i < 0 ? null : pool.splice(i, 1)[0].t; };
  const next = parseOutline(text), found = new Map();
  for (const m of next) for (const t of m.tasks) found.set(t, take((o) => o.m === m.name && o.t.name === t.name));
  for (const m of next) for (const t of m.tasks) if (!found.get(t)) found.set(t, take((o) => o.t.name === t.name));
  return next.map((m) => ({ name: m.name, tasks: m.tasks.map((t) => ({ name: t.name, note: found.get(t)?.note || '', done: t.done || !!found.get(t)?.done })) }));
}
