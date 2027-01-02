// Pure logic: dates, which session is due, and how a session unfolds. No DOM here.
import { EXERCISES, LEVELS, PHASES } from './data.js';
import { repLength } from './figure.js';

export const DEFAULTS = {
  version: 1,
  set: { side: null, level: 0, days: [1, 3, 5], twice: [], voice: true, sound: true, time: '19:00', surgery: null, cleared: false },
  off: { jump: true, hop: true },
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

// The session for one day. A strength day warms up, does the daily list, then the strength list.
// `part` splits a day with two sessions: 1 is the daily list, 2 is the strength list, or the daily list again on other days.
// `easy` keeps only the daily list, one set each and no hold over 5 minutes.
export function sessionFor(state, date, easy = false, part = 0) {
  const { stage, plan } = stageOn(state, date);
  if (stage === 'waiting') return { stage, kind: 'none', list: [] };
  const strength = Boolean(plan.strength) && state.set.days.includes(date.getDay()) && !easy && part !== 1;
  const extra = strength ? plan.strength : [];
  const all = planList([...extra.filter((x) => x === 'march'), ...(strength && part === 2 ? [] : plan.daily), ...extra.filter((x) => x !== 'march')], state.off);
  const list = [...all.filter((ex) => !ex.last), ...all.filter((ex) => ex.last)];
  return { stage, plan, kind: strength ? 'strength' : 'daily', list: easy ? list.map((ex) => ({ ...ex, sets: 1, ...(ex.hold && { hold: Math.min(ex.hold, 300) }) })) : list };
}

// One entry per day. The first version logged a morning (am) and an evening (pm) session; those days still count.
export const entryOn = (log, date) => { const e = log[dayKey(date)]; return e?.two ?? e?.day ?? e?.pm ?? e?.am ?? null; };

export const isDouble = (state, date) => state.set.twice.includes(date.getDay());
// A day logged with `of: 2` was planned with two sessions.
export const isHalf = (log, date) => { const e = log[dayKey(date)]; return e?.of === 2 && !e.two; };

// Which session is due: 0 for the only one, 1 or 2 on a day with two, null when the day is done.
export function partDue(state, date) {
  const done = Boolean(entryOn(state.log, date));
  if (!isDouble(state, date)) return done ? null : 0;
  return !done ? 1 : isHalf(state.log, date) ? 2 : null;
}

// The log for a day once `part` is finished.
export const logged = (day, part, entry) => (part === 2 ? { ...day, two: entry } : part === 1 ? { day: entry, of: 2 } : { day: entry });

// The last finished session says how the knee felt; "worse" makes the next one easier.
export function lastFeel(state, today) {
  for (let i = 0; i <= 2; i++) {
    const day = state.log[dayKey(addDays(today, -i))];
    for (const k of ['two', 'day', 'pm', 'am']) if (day?.[k]?.feel) return day[k].feel;
  }
  return null;
}

// Asking for a language isn't enough: without that exact accent, a phone may fall back to its own language.
// Picks an installed English voice, or null when there is none. Undefined while the list is still loading.
export function pickVoice(voices) {
  if (!voices.length) return undefined;
  const rank = (v) => {
    const lang = v.lang.replace('_', '-').toLowerCase();
    if (!/^en(g)?(-|$)/.test(lang)) return 0;
    return (/-(ie|irl)/.test(lang) ? 6 : /-(gb|gbr)/.test(lang) ? 4 : 2) + (v.localService ? 1 : 0);
  };
  const best = voices.reduce((a, b) => (rank(b) > rank(a) ? b : a));
  return rank(best) ? best : null;
}

// The hold worth a countdown in each rep, if any. Shorter ones are over before you can read a number.
export const longHold = (ex) => (ex.mode === 'reps' ? ex.beats.find((b) => b.say === 'Hold' && b.s >= 2) ?? null : null);

// Which second of the rep it is, lined up with the countdown of its hold, so the tick and the number change together.
export function tickOf(ex, at) {
  const hold = longHold(ex), start = hold ? ex.beats.slice(0, ex.beats.indexOf(hold)).reduce((sum, b) => sum + b.s, 0) : 0;
  return Math.floor(at - (start % 1) + 1e-6);
}

// What the voice says when a part of a rep starts: the count, then only the word that ends a long hold ("Relax").
export function spoken(ex, index, rep) {
  if (index === 0) return rep === ex.reps ? `${rep}. Last one.` : String(rep);
  const held = ex.beats[index - 1];
  return held.say === 'Hold' && held.s >= 5 ? `${ex.beats[index].say}.` : null;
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
export function calendarLink(time, from, appUrl) {
  const [h, m] = time.split(':').map(Number);
  let start = new Date(from.getFullYear(), from.getMonth(), from.getDate(), h, m);
  if (start <= from) start = new Date(from.getFullYear(), from.getMonth(), from.getDate() + 1, h, m);
  const end = new Date(start.getTime() + 15 * 6e4);
  const q = new URLSearchParams({
    action: 'TEMPLATE',
    text: 'Knee exercises',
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
  if (!Array.isArray(set.twice)) set.twice = [];
  for (const k of ['days', 'twice']) set[k] = set[k].filter((d) => Number.isInteger(d) && d >= 0 && d <= 6);
  if (!src.set?.time && src.set?.pm) set.time = src.set.pm;
  delete set.am; delete set.pm;
  if (!/^\d\d:\d\d$/.test(set.time)) set.time = base.set.time;
  if (set.surgery && (!/^\d{4}-\d\d-\d\d$/.test(set.surgery) || dayKey(fromKey(set.surgery)) !== set.surgery)) set.surgery = null;
  const log = {};
  for (const [k, v] of Object.entries(src.log ?? {})) if (/^\d{4}-\d\d-\d\d$/.test(k) && v && typeof v === 'object') log[k] = v;
  return { version: 1, set, off: { ...base.off, ...src.off }, log, goals: { ...src.goals } };
}

export const totalDone = (log) => Object.keys(log).filter((k) => entryOn(log, fromKey(k))).length;
export const weekDone = (log, now) => weekOf(now).filter((d) => entryOn(log, d)).length;

const SAYINGS = ['Small steps count.', 'Slow and steady is still moving.', 'Ten good minutes beat a perfect plan.', 'Turning up is the hard part.', 'One session at a time.'];

// The greeting for the first opening of a day. It only states facts the app knows, plus one short saying.
export function greeting(state, now) {
  const h = now.getHours();
  const title = h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  const day = Math.round(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) / 864e5);
  const saying = SAYINGS[day % SAYINGS.length];
  const total = totalDone(state.log), week = weekDone(state.log, now), { until, stage } = stageOn(state, now);
  const facts = [];
  if (week > 1) facts.push(`${week} sessions done this week already.`);
  if (total > 1) facts.push(`You've done ${total} sessions so far.`);
  if (stage === 'prehab' && until) facts.push(`${until} day${until > 1 ? 's' : ''} until surgery, and you're getting ready for it.`);
  return { title, saying, fact: facts.length ? facts[day % facts.length] : total ? 'You\'ve made a start.' : 'Your first session is ready when you are.' };
}
