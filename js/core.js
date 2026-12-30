// Pure logic: dates, which session is due, and how a session unfolds. No DOM here.
import { EXERCISES, LEVELS, PHASES } from './data.js';
import { repLength } from './figure.js';

export const DEFAULTS = {
  version: 1,
  set: { side: null, level: 0, days: [1, 3, 5], voice: true, sound: true, am: '08:00', pm: '19:00', surgery: null, cleared: false },
  off: { bike: true, jump: true, hop: true },
  log: {},
  goals: {},
};

const pad = (v) => String(v).padStart(2, '0');
export const dayKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
export const addDays = (d, count) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + count);
export const daysBetween = (a, b) =>
  Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())) / 864e5);

// Where she is on a given day: 'prehab', 'waiting' (operated, rehab not cleared yet) or 'rehab'.
export function stageOn(state, date) {
  const { surgery, cleared, level } = state.set;
  const since = surgery ? daysBetween(fromKey(surgery), date) : -1;
  if (since < 0) return { stage: 'prehab', plan: LEVELS[level], until: surgery ? -since : null };
  const plan = PHASES.filter((p) => p.from * 7 <= since).pop();
  return { stage: cleared ? 'rehab' : 'waiting', plan, since };
}

export const entryOf = (item) => (Array.isArray(item) ? { id: item[0], ...EXERCISES[item[0]], ...item[1] } : { id: item, ...EXERCISES[item] });

export function planList(items, off = {}) {
  return items.map(entryOf).filter((ex) => !off[ex.id]);
}

// The exercises for one slot ('am' or 'pm') on one day. `easy` keeps only the daily list, one set each and no hold over 5 minutes.
export function sessionFor(state, date, slot, easy = false) {
  const { stage, plan } = stageOn(state, date);
  if (stage === 'waiting') return { stage, kind: 'none', list: [] };
  const strength = slot === 'pm' && plan.strength && state.set.days.includes(date.getDay()) && !easy;
  const list = planList(strength ? plan.strength : plan.daily, state.off);
  return { stage, plan, kind: strength ? 'strength' : 'daily', list: easy ? list.map((ex) => ({ ...ex, sets: 1, ...(ex.hold && { hold: Math.min(ex.hold, 300) }) })) : list };
}

// The last finished session says how the knee felt; "worse" makes the next ones easier.
export function lastFeel(state, today) {
  for (let i = 0; i <= 2; i++) {
    const day = state.log[dayKey(addDays(today, -i))];
    for (const slot of ['pm', 'am']) if (day?.[slot]?.feel) return day[slot].feel;
  }
  return null;
}

export const workSeconds = (ex) => (ex.mode === 'hold' ? ex.hold : ex.reps * repLength(ex));

// Flattens a list of exercises into timed steps.
export function buildSteps(list, side) {
  const other = side === 'left' ? 'right' : 'left';
  const steps = [];
  list.forEach((ex, e) => {
    const sides = ex.sides === 'each' ? [side, other] : ex.sides === 'injured' ? [side] : [null];
    steps.push({ type: 'ready', ex, e, side: sides[0], set: 1, s: 12 });
    for (let set = 1; set <= ex.sets; set++) {
      sides.forEach((s, i) => {
        if (i > 0) steps.push({ type: 'switch', ex, e, side: s, set, s: 8 });
        steps.push({ type: 'work', ex, e, side: s, set, s: workSeconds(ex) });
      });
      if (set < ex.sets) steps.push({ type: 'rest', ex, e, side: sides[0], set: set + 1, s: ex.rest });
    }
  });
  return steps;
}

export const totalSeconds = (steps) => steps.reduce((sum, s) => sum + s.s, 0);
export const minutes = (list, side) => Math.max(1, Math.round(totalSeconds(buildSteps(list, side ?? 'left')) / 60));

export function dose(ex) {
  const amount = ex.mode === 'hold' ? (ex.hold >= 60 ? `${ex.hold / 60} min` : `${ex.hold} seconds`) : `${ex.reps} reps`;
  const sets = ex.sets > 1 ? `${ex.sets} sets of ${amount}` : amount;
  return ex.sides === 'each' ? `${sets}, each leg` : sets;
}

export function weekOf(date) {
  const monday = addDays(date, -((date.getDay() + 6) % 7));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
}

export function monthGrid(year, month) {
  const first = new Date(year, month, 1);
  const lead = (first.getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  return [...Array(lead).fill(null), ...Array.from({ length: count }, (_, i) => new Date(year, month, i + 1))];
}

const stamp = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}T${pad(d.getHours())}${pad(d.getMinutes())}00`;

// A daily event in Google Calendar, prefilled. She only has to press Save.
export function calendarLink(slot, time, from, appUrl) {
  const [h, m] = time.split(':').map(Number);
  let start = new Date(from.getFullYear(), from.getMonth(), from.getDate(), h, m);
  if (start <= from) start = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1, h, m);
  const end = new Date(start.getTime() + 15 * 6e4);
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: slot === 'am' ? 'Morning exercises' : 'Evening exercises',
    dates: `${stamp(start)}/${stamp(end)}`,
    recur: 'RRULE:FREQ=DAILY',
    details: `Open the app: ${appUrl}`,
  });
  return `https://calendar.google.com/calendar/render?${q}`;
}

// Accepts only a backup this app could have written.
export function readBackup(text) {
  const data = JSON.parse(text);
  if (!data || typeof data !== 'object' || data.version !== 1 || !data.set || typeof data.set !== 'object' || !data.log || typeof data.log !== 'object') throw new Error('Not a backup');
  return merge(data);
}

export function merge(data) {
  const base = structuredClone(DEFAULTS);
  const src = data ?? {};
  const set = { ...base.set, ...src.set };
  if (!['left', 'right', null].includes(set.side)) set.side = null;
  if (!Number.isInteger(set.level) || !LEVELS[set.level]) set.level = 0;
  if (!Array.isArray(set.days)) set.days = base.set.days;
  set.days = set.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  for (const k of ['am', 'pm']) if (!/^\d\d:\d\d$/.test(set[k])) set[k] = base.set[k];
  if (set.surgery && (!/^\d{4}-\d\d-\d\d$/.test(set.surgery) || dayKey(fromKey(set.surgery)) !== set.surgery)) set.surgery = null;
  const log = {};
  for (const [k, v] of Object.entries(src.log ?? {})) if (/^\d{4}-\d\d-\d\d$/.test(k) && v && typeof v === 'object') log[k] = v;
  return { version: 1, set, off: { ...base.off, ...src.off }, log, goals: { ...src.goals } };
}
