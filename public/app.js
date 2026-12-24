import './queue.js';
import { FREEZES, iso, parse, shift, weekday, goalStreak, overallStreak, taskCount, toOutline, mergeOutline, monday, reschedule, dueOn, weekCount, backupDue, reminderFor } from './logic.js';
import { TEMPLATES } from './templates.js';

const KEY = 'streakboard-v1';
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const $ = (id) => document.getElementById(id);
const uid = () => crypto.randomUUID().slice(0, 13);
const today = () => iso(new Date());
const plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
const mins = (n) => (n < 60 ? `${n} min` : `${Math.floor(n / 60)} h${n % 60 ? ` ${n % 60} min` : ''}`);
const nice = (d) => parse(d).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });

// h('p', {class:'x', onclick:fn}, 'text', child): text is never treated as HTML.
function h(tag, props = {}, ...kids) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === false || v == null) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'value' || k === 'checked' || k === 'open') e[k] = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  e.append(...kids.flat().filter((x) => x != null && x !== false));
  return e;
}

/* ---------- data ---------- */
const AGAIN = [30, 60, 120, 0]; // minutes until a missed reminder comes back, or never
function clean(raw) {
  const list = Array.isArray(raw?.goals) ? raw.goals : null;
  if (!list) throw new Error('Not a Streakboard backup');
  const day = /^\d{4}-\d\d-\d\d$/;
  const days = (v) => [...new Set((Array.isArray(v) ? v : []).filter((d) => Number.isInteger(d) && d >= 0 && d < 7))];
  const weekly = (v) => (Number.isInteger(v) && v > 0 && v < 7 ? v : 0);
  const date = (v, other) => (day.test(v) ? v : other);
  return { freezeFrom: date(raw.freezeFrom, today()), backupAt: date(raw.backupAt, ''), backupSnooze: date(raw.backupSnooze, ''), goals: list.slice(0, 50).map((g) => ({
    id: /^[a-z0-9-]{1,40}$/.test(g.id) ? g.id : uid(),
    name: String(g.name || 'Goal').slice(0, 80),
    color: Number.isInteger(g.color) && g.color >= 0 && g.color < 6 ? g.color : 0,
    days: days(g.days),
    weekly: weekly(g.weekly),
    past: (Array.isArray(g.past) ? g.past : []).filter((p) => day.test(p?.until)).map((p) => ({ until: p.until, days: days(p.days), weekly: weekly(p.weekly) })).sort((a, b) => (a.until < b.until ? -1 : 1)),
    target: Math.min(1440, Math.max(1, Math.round(Number(g.target)) || 30)),
    remind: /^([01]\d|2[0-3]):[0-5]\d$/.test(g.remind) ? g.remind : '',
    again: AGAIN.includes(g.again) ? g.again : 60,
    created: day.test(g.created) ? g.created : today(),
    log: Object.fromEntries(Object.entries(g.log || {}).filter(([d, n]) => day.test(d) && n > 0).map(([d, n]) => [d, Math.min(1440, Math.round(n) || 1)])),
    milestones: (Array.isArray(g.milestones) ? g.milestones : []).map((m) => ({
      name: String(m.name || 'Milestone').slice(0, 200),
      tasks: (Array.isArray(m.tasks) ? m.tasks : []).map((t) => ({ name: String(t.name || 'Task').slice(0, 500), note: String(t.note || '').slice(0, 1000), done: !!t.done })),
    })),
  })) };
}
const blank = () => ({ goals: [], freezeFrom: today(), backupAt: '', backupSnooze: '' });
let state = blank();
let broken = false; // saved data exists but could not be read: never overwrite it silently
function load() {
  let raw = null;
  try { raw = localStorage.getItem(KEY); } catch { return; }
  if (!raw) { state = blank(); return; }
  try { state = clean(JSON.parse(raw)); } catch { broken = true; return; }
  // Fix the day freezes start for data saved before they existed.
  if (!raw.includes('"freezeFrom"')) try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* tried again next time */ }
}
// Returns false, and says so on screen, if the browser refused to store the data.
function save() {
  let ok = true;
  $('toast').hidden = true; // an older Undo must not revert newer changes
  try {
    if (broken) { localStorage.setItem(`${KEY}-unreadable`, localStorage.getItem(KEY)); broken = false; }
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch { ok = false; toast('This browser could not save your data. Free some space or leave private mode.'); }
  render();
  queueSync();
  return ok;
}
load();
navigator.storage?.persist?.().catch(() => {});
addEventListener('storage', (e) => { if (e.key === KEY) { load(); render(); } });

let toastTimer;
function toast(text, undo) {
  const t = $('toast');
  t.replaceChildren(h('span', {}, text), undo ? h('button', { onclick: () => { t.hidden = true; undo(); } }, 'Undo') : '');
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 7000);
}
// Runs a change and offers to undo it.
function change(text, fn) {
  const before = JSON.stringify(state);
  fn();
  const ok = save();
  if (ok && text) toast(text, () => { state = JSON.parse(before); save(); });
  return ok;
}
let linked = false; // plays the link animation once, right after today's check-in
function logDay(g, day, n) {
  linked = !!n && day === today() && !g.log[day];
  change(n ? `${mins(n)} logged ${day === today() ? 'today' : `on ${nice(day)}`}` : `Removed the check-in for ${nice(day)}`, () => { if (n) g.log[day] = n; else delete g.log[day]; });
}

/* ---------- views ---------- */
function hero() {
  const t = today(), s = overallStreak(state.goals, t, state.freezeFrom), did = state.goals.some((g) => g.log[t] > 0);
  const rest = state.goals.length && !state.goals.some((g) => dueOn(g, t));
  const say = !state.goals.length ? ['Start your chain', 'Add a goal, do a little each day and watch the links join up.']
    : did ? ['Today is linked', `Your best run is ${plural(s.best, 'day')}.`]
      : rest ? ['Rest day', 'Your streak is safe. A bonus session still counts.']
        : s.current ? ['Keep the chain going', 'Check in to any goal today to add a link.'] : ['Start a new chain', 'One check-in today gets you to day 1.'];
  const links = Array.from({ length: 14 }, (_, i) => shift(t, i - 13)).map((d) => {
    const on = state.goals.some((g) => g.log[d] > 0), ice = !on && s.frozen.includes(d);
    return h('li', { class: `${on ? 'done' : ice ? 'ice' : ''} ${d === t ? `now${linked ? ' new' : ''}` : ''}`, 'aria-label': `${nice(d)}: ${on ? 'done' : ice ? 'streak freeze used' : 'no check-in'}` }, h('i'), DAYS[weekday(d)][0]);
  });
  return [h('div', { class: 'score' }, h('b', { 'aria-hidden': 'true' }, String(s.current)), h('div', {}, h('p', {}, `${s.current}-day streak`), h('h1', {}, say[0]), h('p', {}, say[1]))), h('ol', { class: 'chain' }, links)];
}

function card(g) {
  const t = today(), s = goalStreak(g, t, state.freezeFrom), c = taskCount(g), n = g.log[t];
  return h('article', { class: `goal c${g.color}${n ? ' did' : ''}` },
    h('div', { class: 'what' }, h('a', { class: 'title', href: `#${g.id}`, id: `t-${g.id}` }, g.name), h('p', { class: 'mut' }, planText(g))),
    n ? h('button', { id: `c-${g.id}`, 'aria-label': `${g.name}: ${mins(n)} done today. Change`, onclick: () => logDialog(g, t) }, `✓ ${mins(n)}`)
      : h('button', { class: 'primary', id: `c-${g.id}`, 'aria-label': `Check in to ${g.name}, ${mins(g.target)}`, onclick: () => logDay(g, t, g.target) }, 'Check in'),
    week(g, s, t), h('span', { class: `pill ${s.current ? '' : 'zero'}` }, plural(s.current, 'day')),
    c.total ? h('div', { class: 'meter' }, h('div', { class: 'bar' }, bar(c.done / c.total * 100)), `${c.done} of ${c.total} tasks`) : null);
}
// This week, Monday to Sunday, as a small chain.
function week(g, s, t) {
  const days = Array.from({ length: 7 }, (_, i) => shift(monday(t), i));
  return h('div', { class: 'week', role: 'img', 'aria-label': `${plural(weekCount(g, t), 'check-in')} this week${g.weekly ? ` of ${g.weekly}` : ''}` },
    days.map((d) => h('span', { class: [g.log[d] ? 'done' : s.frozen.includes(d) && 'ice', d === t && 'now', !g.weekly && !g.days.includes(weekday(d)) && 'rest'].filter(Boolean).join(' ') }, h('i'), DAYS[weekday(d)][0])));
}
function bar(pct) { const b = h('span'); b.style.width = `${pct}%`; return b; }
const times = (n) => (n === 1 ? 'once a week' : n === 2 ? 'twice a week' : `${n} times a week`);
const planText = (g) => `${mins(g.target)}, ${scheduleText(g)}${g.remind ? ` at ${g.remind}` : ''}`;
const scheduleText = (g) => (g.weekly ? times(g.weekly) : g.days.length === 7 ? 'every day' : g.days.length ? [...g.days].sort((a, b) => (a || 7) - (b || 7)).map((d) => DAYS[d]).join(' ') : 'any day');

function home() {
  if (!state.goals.length) {
    return [h('div', { class: 'empty' }, h('h2', {}, 'What do you want to keep up?'), h('p', {}, 'Start blank, paste a plan you already have, or pick a ready-made one.'),
      h('div', { class: 'row' }, h('button', { class: 'primary', id: 'add', onclick: () => goalDialog() }, 'Add a goal'), TEMPLATES.map((x, i) => h('button', { id: `tpl-${i}`, onclick: () => goalDialog(null, i) }, x.name))))];
  }
  const t = today(), due = state.goals.filter((g) => dueOn(g, t) || g.log[t]), other = state.goals.filter((g) => !due.includes(g));
  const left = due.filter((g) => !g.log[t]).length;
  return [
    backupDue(state, t) ? nudge() : null,
    h('section', {}, h('div', { class: 'head' }, h('div', {}, h('h2', {}, 'Today'), h('p', { class: 'mut' }, due.length ? (left ? `${left} left to do` : 'All done') : 'Nothing scheduled')), h('button', { class: 'primary', id: 'add', onclick: () => goalDialog() }, 'Add a goal')), h('div', { class: 'goals' }, due.map(card))),
    other.length ? h('section', {}, h('div', { class: 'head' }, h('h2', {}, 'Not due today')), h('div', { class: 'goals' }, other.map(card))) : null];
}

function nudge() {
  return h('section', { class: 'nudge' }, h('div', {}, h('h2', {}, 'Save a backup'), h('p', {}, 'Your progress is only in this browser. Clearing site data would erase it.')),
    h('div', { class: 'row' }, h('button', { class: 'primary', id: 'nudge-save', onclick: backup }, 'Download backup'), h('button', { id: 'nudge-later', onclick: () => { state.backupSnooze = shift(today(), 7); save(); } }, 'Later')));
}

const openSets = {}; // which milestones are unfolded, per goal
function goalPage(g) {
  const t = today(), s = goalStreak(g, t, state.freezeFrom), total = Object.values(g.log).reduce((a, b) => a + b, 0), c = taskCount(g);
  const start = shift(t, -weekday(t) - 7 * 15);
  const dayText = (d) => `${nice(d)}: ${g.log[d] ? mins(g.log[d]) : s.frozen.includes(d) ? 'streak freeze used' : 'no check-in'}`;
  const cells = Array.from({ length: 16 * 7 }, (_, i) => shift(start, i)).map((d) => (d > t ? h('span', { class: 'void' })
    : h('button', { id: `d-${d}`, class: [g.log[d] ? 'on' : s.frozen.includes(d) && 'ice', d === t && 'today', !g.log[d] && !g.days.includes(weekday(d)) && 'rest'].filter(Boolean).join(' '), title: dayText(d), 'aria-label': dayText(d), onclick: () => logDialog(g, d) })));
  const cur = g.milestones.findIndex((m) => m.tasks.some((x) => !x.done));
  const open = openSets[g.id] ??= new Set([cur]);
  return [h('div', { class: `c${g.color}` },
    h('p', {}, h('a', { href: '#', id: 'back' }, 'All goals')),
    h('div', { class: 'head' }, h('div', {}, h('h2', {}, g.name), h('p', { class: 'mut' }, `${planText(g)}${g.remind ? '' : ', no reminder'}`)),
      h('div', { class: 'row' }, h('button', { class: 'primary', id: 'log', onclick: () => logDialog(g, t) }, g.log[t] ? 'Change today' : 'Check in'), h('button', { id: 'edit', onclick: () => goalDialog(g) }, 'Edit'))),
    h('div', { class: 'cols' }, h('div', { class: 'side' },
    h('div', { class: 'stats' }, h('div', {}, h('b', {}, String(s.current)), 'day streak'), h('div', {}, h('b', {}, String(s.best)), 'best streak'), h('div', {}, h('b', {}, String(Math.round(total / 6) / 10)), 'hours logged'), h('div', {}, h('b', {}, c.total ? `${Math.round(c.done / c.total * 100)}%` : String(Object.keys(g.log).length)), c.total ? 'tasks done' : 'check-ins')),
    h('section', {}, h('div', { class: 'head' }, h('div', {}, h('h3', {}, 'Activity'), h('p', { class: 'mut' }, `Choose a day to add or fix a check-in. ${s.freezesLeft} of ${FREEZES} streak freezes left this month.`))), h('div', { class: 'heat' }, cells))),
    h('section', {}, h('div', { class: 'head' }, h('h3', {}, 'Milestones')),
      g.milestones.length ? g.milestones.map((m, i) => h('details', { open: open.has(i), ontoggle: (e) => { if (e.target.open) open.add(i); else open.delete(i); } },
        h('summary', { id: `m-${i}` }, m.name, h('span', {}, `${m.tasks.filter((x) => x.done).length}/${m.tasks.length}`)),
        h('div', {}, m.tasks.map((x, j) => h('label', { class: 'task' }, h('input', { type: 'checkbox', id: `k-${i}-${j}`, checked: x.done, onchange: (e) => { x.done = e.target.checked; save(); } }), h('span', {}, x.name, x.note ? h('small', {}, x.note) : null))))))
        : h('p', { class: 'mut' }, 'No milestones. Use Edit to paste a list of tasks, or keep this as a simple daily habit.'))))];
}

function render() {
  const focus = document.activeElement?.id;
  const id = location.hash.slice(1), g = state.goals.find((x) => x.id === id);
  $('hero').replaceChildren(...(g ? [] : hero()));
  $('main').replaceChildren(...(broken ? [h('p', { class: 'err' }, 'Your saved data could not be read. Restore a backup from Settings; a copy of the unreadable data will be kept.')] : []), ...(g ? goalPage(g) : home()).filter(Boolean));
  linked = false;
  document.title = g ? `${g.name} · Streakboard` : 'Streakboard';
  if (focus && !$('dlg').open) $(focus)?.focus({ preventScroll: true });
}
addEventListener('hashchange', () => { render(); scrollTo(0, 0); });

/* ---------- dialogs ---------- */
const dlg = $('dlg');
dlg.addEventListener('click', (e) => { if (e.target === dlg && !dlg.querySelector('form')) dlg.close(); });
function show(title, ...kids) { dlg.replaceChildren(h('div', { class: 'set' }, h('h2', { id: 'dlg-title' }, title), ...kids)); if (!dlg.open) dlg.showModal(); }
const close = () => dlg.close();

function logDialog(g, day) {
  const f = h('form', { onsubmit: (e) => { e.preventDefault(); const n = Math.round(Number(f.elements.min.value)); close(); logDay(g, f.elements.day.value, n); } },
    h('div', { class: 'two' }, h('label', {}, 'Day', h('input', { type: 'date', name: 'day', id: 'f-day', value: day, max: today(), required: true })), h('label', {}, 'Minutes', h('input', { type: 'number', name: 'min', id: 'f-min', min: 1, max: 1440, required: true, value: g.log[day] || g.target, inputmode: 'numeric' }))),
    h('div', { class: 'end' }, g.log[day] ? h('button', { type: 'button', class: 'danger', onclick: () => { close(); logDay(g, day, 0); } }, 'Remove') : null, h('button', { type: 'button', onclick: close }, 'Cancel'), h('button', { class: 'primary' }, 'Save')));
  show(g.name, f);
}

function goalDialog(g, tpl = '') {
  const v = g || { name: '', days: [1, 2, 3, 4, 5, 6], weekly: 0, target: 30, remind: '19:00', again: 60, color: state.goals.length % 6, milestones: [] };
  const err = h('p', { class: 'err', role: 'alert' });
  const pick = h('select', { id: 'g-tpl', onchange: () => useTpl() }, h('option', { value: '' }, 'Blank goal'), TEMPLATES.map((t, i) => h('option', { value: i }, t.name)));
  const plan = h('textarea', { id: 'g-plan', placeholder: '# First milestone\n- A task\n- Another task', value: toOutline(v.milestones), spellcheck: 'false' });
  const name = h('input', { id: 'g-name', required: true, maxlength: 80, value: v.name, autocomplete: 'off' });
  const target = h('input', { id: 'g-target', type: 'number', min: 1, max: 1440, required: true, value: v.target, inputmode: 'numeric' });
  const remind = h('input', { id: 'g-remind', type: 'time', value: v.remind });
  const again = h('select', { id: 'g-again' }, AGAIN.map((n) => h('option', { value: n }, n ? `${n < 60 ? mins(n) : plural(n / 60, 'hour')} later` : 'No repeat')));
  again.value = v.again;
  function useTpl() { const t = TEMPLATES[pick.value]; if (!t) { plan.value = ''; return; } name.value = t.name; often.value = t.weekly || 0; showDays(); target.value = t.target; plan.value = toOutline(t.milestones); }
  const often = h('select', { id: 'g-often', onchange: () => showDays() }, h('option', { value: 0 }, 'On set days'), [1, 2, 3, 4, 5, 6].map((n) => h('option', { value: n }, `${times(n)[0].toUpperCase()}${times(n).slice(1)}`)));
  often.value = v.weekly;
  const pickDays = h('fieldset', {}, h('legend', {}, 'Days'), h('div', { class: 'days' }, [1, 2, 3, 4, 5, 6, 0].map((d) => h('label', {}, h('input', { type: 'checkbox', name: 'day', id: `g-d${d}`, value: d, checked: v.days.includes(d) }), DAYS[d]))), h('small', {}, 'Days you leave off are rest days and never break your streak.'));
  function showDays() { pickDays.hidden = often.value !== '0'; }
  showDays();
  const f = h('form', { onsubmit: submit },
    g ? null : h('label', {}, 'Start from', pick),
    h('label', {}, 'Goal name', name),
    h('div', { class: 'two' }, h('label', {}, 'Minutes a day', target), h('label', {}, 'How often', often)), pickDays,
    h('div', { class: 'two' }, h('label', {}, 'Remind me at', remind), h('label', {}, 'If missed, repeat', again), h('small', { class: 'mut' }, 'A missed reminder moves back up to 3 times that day and stops when you check in.')),
    h('fieldset', {}, h('legend', {}, 'Colour'), h('div', { class: 'colors' }, ['Blue', 'Rose', 'Teal', 'Purple', 'Orange', 'Green'].map((n, i) => h('label', { class: `c${i}` }, h('input', { type: 'radio', name: 'color', id: `g-c${i}`, value: i, checked: v.color === i, 'aria-label': n }))))),
    h('label', {}, 'Milestones and tasks (optional)', h('small', {}, 'Start a milestone with #. Put each task on its own line. You can paste a plan from anywhere.'), plan),
    h('div', { class: 'end' }, err, g ? h('button', { type: 'button', class: 'danger', onclick: () => { close(); location.hash = ''; change(`Deleted ${g.name}`, () => { state.goals = state.goals.filter((x) => x.id !== g.id); }); } }, 'Delete goal') : null, h('button', { type: 'button', onclick: close }, 'Cancel'), h('button', { class: 'primary' }, g ? 'Save' : 'Add goal')));
  function submit(e) {
    e.preventDefault();
    const weekly = Number(often.value);
    const days = weekly ? [0, 1, 2, 3, 4, 5, 6] : [...f.querySelectorAll('[name=day]:checked')].map((x) => Number(x.value));
    if (!days.length) { err.textContent = 'Choose at least one day.'; return; }
    if (!name.value.trim()) { err.textContent = 'Give the goal a name.'; return; }
    // Keep ticks and notes for tasks whose text has not changed.
    const milestones = mergeOutline(plan.value, [...v.milestones, ...(TEMPLATES[pick.value]?.milestones || [])]);
    const next = { name: name.value.trim(), target: Number(target.value), remind: remind.value, again: Number(again.value), color: Number(f.querySelector('[name=color]:checked').value), milestones };
    close();
    let ok;
    if (g) { delete openSets[g.id]; ok = change('Saved', () => Object.assign(g, next, reschedule(g, { days, weekly }, today()))); }
    else ok = change(null, () => state.goals.push({ id: uid(), created: today(), log: {}, days, weekly, past: [], ...next }));
    if (ok && next.remind && !sub && Notification_ok()) toast('Turn on reminders in Settings to be notified.');
  }
  show(g ? 'Edit goal' : 'Add a goal', f);
  if (tpl !== '') { pick.value = tpl; useTpl(); }
}

$('open-settings').addEventListener('click', settings);
function settings() {
  const msg = h('p', { class: 'mut', role: 'status' }, remindStatus());
  const file = h('input', { type: 'file', id: 's-file', accept: 'application/json,.json', onchange: async () => {
    try {
      const next = clean(JSON.parse(await file.files[0].text()));
      close(); location.hash = ''; change(`Restored ${plural(next.goals.length, 'goal')}`, () => { state = { ...next, backupAt: today() }; });
    } catch { note.textContent = 'That file is not a Streakboard backup. Nothing was changed.'; }
  } });
  const note = h('p', { class: 'err', role: 'alert' });
  const run = (fn) => async (e) => { e.target.disabled = true; msg.textContent = 'Working…'; try { await fn(); msg.textContent = remindStatus(); } catch (x) { msg.textContent = x.message; } e.target.disabled = false; if (dlg.open) buttons(); };
  const box = h('div', { class: 'row' });
  const buttons = () => box.replaceChildren(...(sub
    ? [h('button', { class: 'primary', onclick: async () => { await sync(); const r = await post('/api/test', { endpoint: sub.endpoint }).catch(() => null); msg.textContent = r?.ok ? 'Test sent. It should appear in a few seconds.' : 'The test could not be sent. Check the connection and try again.'; } }, 'Send a test'), h('button', { onclick: run(disable) }, 'Turn off')]
    : [h('button', { class: 'primary', onclick: run(enable) }, 'Turn on reminders')]));
  buttons();
  show('Settings',
    h('div', {}, h('h3', {}, 'Reminders'), msg, box, h('p', { class: 'mut' }, 'Each goal has its own time. If you miss it, the reminder moves back until you check in. Goal names and times are sent to this site\'s server so it can remind you.')),
    h('div', {}, h('h3', {}, 'Backup'), h('p', { class: 'mut' }, 'Your progress is stored in this browser only. Save a backup to move it to another device.'), h('button', { onclick: backup }, 'Download backup'), h('label', {}, 'Restore a backup', h('small', {}, 'This replaces what is here now.'), file), note),
    h('div', { class: 'end' }, h('button', { onclick: close }, 'Close')));
}
function backup() {
  state.backupAt = today();
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(state, null, 1)], { type: 'application/json' })), download: `streakboard-${today()}.json` });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  save();
}

/* ---------- reminders ---------- */
let reg = null, sub = null, syncTimer;
const Notification_ok = () => 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
const post = (url, body) => fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
function remindStatus() {
  if (!Notification_ok()) return /iPhone|iPad/.test(navigator.userAgent) ? 'On iPhone and iPad, first tap Share, then Add to Home Screen, and open the app from there.' : 'This browser does not support reminders.';
  if (Notification.permission === 'denied') return 'Notifications are blocked. Allow them for this site in your browser settings.';
  return sub ? 'Reminders are on for this device.' : 'Reminders are off on this device.';
}
async function enable() {
  if (!Notification_ok()) throw new Error(remindStatus());
  if (await Notification.requestPermission() !== 'granted') throw new Error('Notifications were not allowed.');
  reg = await navigator.serviceWorker.ready;
  const { key } = await (await fetch('/api/key')).json();
  try { sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key }); }
  catch { throw new Error('This browser could not reach its notification service. Try again, or use another browser.'); }
  if (!await sync()) throw new Error('Saved on this device, but the server did not answer. It will try again next time you open the app.');
}
async function disable() {
  await post('/api/unsubscribe', { endpoint: sub.endpoint }).catch(() => {});
  await sub.unsubscribe(); sub = null;
}
async function sync() {
  if (!sub) return false;
  const t = today();
  const reminders = state.goals.filter((g) => g.remind && g.days.length).map((g) => reminderFor(g, t, state.freezeFrom));
  try { return (await post('/api/sync', { subscription: sub.toJSON(), tz: Intl.DateTimeFormat().resolvedOptions().timeZone, reminders })).ok; } catch { return false; }
}
function queueSync() { clearTimeout(syncTimer); syncTimer = setTimeout(sync, 600); }
addEventListener('online', queueSync);
// Logs check-ins made with the Done button on a notification.
async function drain() {
  const items = await self.checkinQueue.take().catch(() => []);
  const added = [];
  for (const { id, day } of items) {
    const g = state.goals.find((x) => x.id === id);
    if (g && day <= today() && !g.log[day]) { g.log[day] = g.target; added.push(g.name); }
  }
  if (!added.length) return;
  if (save()) toast(`Checked in: ${[...new Set(added)].join(', ')}`);
  else for (const x of items) await self.checkinQueue.add(x).catch(() => {});
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (e) => { if (typeof e.data?.open === 'string') location.hash = e.data.open; if (e.data?.checkedIn) drain(); });
  navigator.serviceWorker.register('/sw.js').then(async () => { reg = await navigator.serviceWorker.ready; sub = await reg.pushManager?.getSubscription() ?? null; await drain(); queueSync(); }).catch(() => {});
}

render();
// Move on to the new day if the app is left open past midnight.
let shown = today();
const newDay = () => { if (shown !== today() && !dlg.open) { shown = today(); render(); queueSync(); } };
setInterval(newDay, 30_000);
document.addEventListener('visibilitychange', () => { newDay(); if (!document.hidden) drain(); });
drain();
