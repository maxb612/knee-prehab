import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../js/core.js';
import { EXERCISES, CHEER, LEVELS, PHASES, PREHAB_GOALS } from '../js/data.js';
import { poseAt, drawFigure, repLength, solve } from '../js/figure.js';

const state = (set = {}, extra = {}) => core.merge({ set: { side: 'left', ...set }, ...extra });
const wed = new Date(2026, 11, 30, 19);

test('every plan entry exists and doses are sane', () => {
  for (const plan of [...LEVELS, ...PHASES]) for (const item of [...plan.daily, ...(plan.strength ?? [])]) {
    const ex = core.entryOf(item);
    assert.ok(ex.name, `${plan.id}: ${ex.id}`);
    assert.ok(ex.sets >= 1 && (ex.mode === 'hold' ? ex.hold > 0 : ex.reps > 0), ex.id);
  }
});

test('nothing in the plans needs gym equipment', () => {
  for (const plan of [...LEVELS, ...PHASES]) for (const item of [...plan.daily, ...(plan.strength ?? [])]) {
    assert.doesNotMatch(core.entryOf(item).kit, /bike|machine|dumbbell|barbell|gym/i, plan.id);
  }
});

test('the greeting only states facts from the log', () => {
  const now = new Date(2026, 11, 30, 9);
  assert.equal(core.greeting(state(), now).fact, 'Your first session is ready when you are.');
  const log = { '2026-12-28': { am: {}, pm: {} }, '2026-12-30': { am: {} }, '2026-12-01': { am: {} } };
  assert.equal(core.totalDone(log), 3);
  assert.equal(core.weekDone(log, now), 2);
  assert.equal(core.greeting(state({}, { log }), now).title, 'Good morning');
});

test('progress saved by the first version still loads', () => {
  const old = { version: 1, set: { side: 'left', level: 1, am: '08:00', pm: '20:30' }, off: { bike: true, jump: true, hop: true }, log: { '2026-12-30': { am: { feel: 'good' } } }, goals: { 'pre-walk': '2026-12-30' } };
  const s = core.readBackup(JSON.stringify(old));
  assert.deepEqual([s.set.level, s.log, s.goals, s.set.time], [1, old.log, old.goals, '20:30']);
  assert.ok(core.entryOn(s.log, wed));
  assert.ok(!('am' in s.set) && !('pm' in s.set));
  assert.ok(core.sessionFor(s, wed).list.length > 5);
});

test('goal ids are unique', () => {
  const ids = [...PREHAB_GOALS, ...PHASES.flatMap((p) => p.goals)].map(([id]) => id);
  assert.equal(new Set(ids).size, ids.length);
});

test('figures never produce NaN and stay above the floor', () => {
  for (const [id, ex] of Object.entries({ ...EXERCISES, cheer: CHEER })) for (let t = 0; t < repLength(ex); t += 0.05) {
    const { pose } = poseAt(ex, t), out = drawFigure(ex, pose);
    assert.ok(!out.includes('NaN'), id);
    for (const m of out.matchAll(/class="f-(?:leg|foot|arm)[^"]*" points="([^"]+)"/g)) for (const p of m[1].split(' ')) {
      const y = Number(p.split(',')[1]);
      assert.ok(y <= 162, `${id} at ${t.toFixed(2)}: y=${y}`);
    }
  }
});

test('planted feet are within reach of the hip', () => {
  for (const [id, ex] of Object.entries(EXERCISES)) ex.poses.forEach((p, i) => {
    for (const k of ['A', 'B']) if (Array.isArray(p[k])) {
      const hip = [p.h[0] + (p.hw ?? 0) * (k === 'A' ? 1 : -1), p.h[1]];
      const d = Math.hypot(p[k][0] - hip[0], p[k][1] - hip[1]);
      assert.ok(d <= 78.6, `${id} pose ${i} leg ${k}: ${d.toFixed(1)}`);
    }
  });
});

test('knees never bend backwards', () => {
  for (const [id, ex] of Object.entries(EXERCISES)) for (let t = 0; t < repLength(ex); t += 0.05) {
    const { pose } = poseAt(ex, t);
    if (pose.hw) continue;
    for (const k of ['A', 'B']) if (!Array.isArray(pose[k])) assert.ok(pose[k].s - pose[k].a >= -1.01, `${id} ${k} ${t}`);
  }
});

test('limb solver keeps segment lengths', () => {
  const { mid, end } = solve([0, 0], [30, 40], 40, 38, 1);
  assert.ok(Math.abs(Math.hypot(...mid) - 40) < 1e-6);
  assert.ok(Math.abs(Math.hypot(end[0] - mid[0], end[1] - mid[1]) - 38) < 1e-6);
});

test('one session a day, longer on strength days', () => {
  assert.equal(core.sessionFor(state(), wed).kind, 'daily', 'level 1 has no strength list');
  const s = state({ level: 1 });
  assert.equal(core.sessionFor(s, wed).kind, 'strength');
  assert.equal(core.sessionFor(s, core.addDays(wed, 1)).kind, 'daily');
  const ids = core.sessionFor(s, wed).list.map((ex) => ex.id);
  assert.equal(ids[0], 'march');
  assert.equal(ids.at(-1), 'heelprop');
  for (const x of LEVELS[1].daily) assert.ok(ids.includes(x), x);
});

test('chosen weekdays are split into two sessions', () => {
  const s = state({ level: 1, twice: [3, 4] }), thu = core.addDays(wed, 1), ids = (d, p) => core.sessionFor(s, d, false, p).list.map((ex) => ex.id);
  assert.equal(core.partDue(s, wed), 1);
  assert.ok(!ids(wed, 1).includes('march') && ids(wed, 2).includes('march'));
  assert.deepEqual([...ids(wed, 1), ...ids(wed, 2)].sort(), ids(wed, 0).sort(), 'a strength day is only split, nothing is added');
  assert.deepEqual(ids(thu, 2), ids(thu, 1));
  s.log[core.dayKey(wed)] = core.logged(null, 1, { feel: 'good' });
  assert.ok(core.isHalf(s.log, wed));
  assert.equal(core.partDue(s, wed), 2);
  s.log[core.dayKey(wed)] = core.logged(s.log[core.dayKey(wed)], 2, { feel: 'sore' });
  assert.equal(core.partDue(s, wed), null);
  assert.equal(core.lastFeel(s, wed), 'sore');
  assert.equal(core.weekDone(s.log, wed), 1);
  assert.equal(core.partDue(s, core.addDays(wed, 2)), 0);
});

test('choosing two sessions after finishing the day does not ask for more', () => {
  const s = state({ level: 1 });
  s.log[core.dayKey(wed)] = core.logged(null, 0, { feel: 'good' });
  s.set.twice = [3];
  assert.equal(core.partDue(s, wed), null);
});

test('no exercise appears twice in a session', () => {
  for (const p of [...LEVELS, ...PHASES]) {
    const ids = [...p.daily, ...(p.strength ?? [])].map((x) => core.entryOf(x).id);
    assert.equal(new Set(ids).size, ids.length, p.id);
  }
});

test('an easy session is short: daily list, one set each', () => {
  const easy = core.sessionFor(state({ level: 1 }), wed, true);
  assert.equal(easy.kind, 'daily');
  assert.ok(easy.list.every((ex) => ex.sets === 1));
});

test('jumps and hops are off until switched on', () => {
  const s = state({ surgery: '2026-06-01', cleared: true });
  const ids = core.sessionFor(s, wed).list.map((e) => e.id);
  assert.ok(ids.length && !ids.includes('jump') && !ids.includes('hop'));
  for (const l of LEVELS) assert.ok(!JSON.stringify(l).match(/"jump"|"hop"/));
});

test('no hamstring loading in the first 12 weeks after surgery', () => {
  for (const p of PHASES.filter((x) => x.from < 12)) assert.ok(!JSON.stringify([p.daily, p.strength]).match(/hamcurl|hamslide|bridge|deadlift|kickstand/), p.id);
});

test('stage follows the surgery date and needs clearance', () => {
  assert.equal(core.stageOn(state(), wed).stage, 'prehab');
  assert.equal(core.stageOn(state({ surgery: '2026-12-31' }), wed).until, 1);
  assert.equal(core.stageOn(state({ surgery: '2026-12-30' }), wed).stage, 'waiting');
  assert.deepEqual(core.sessionFor(state({ surgery: '2026-12-30' }), wed).list, []);
  const at = (days) => core.stageOn(state({ surgery: core.dayKey(core.addDays(wed, -days)), cleared: true }), wed).plan.id;
  assert.deepEqual([0, 13, 14, 41, 42, 90, 91, 181, 182, 272, 273, 500].map(at), ['w0', 'w0', 'w2', 'w2', 'w6', 'w6', 'm3', 'm3', 'm6', 'm6', 'm9', 'm9']);
});

test('dates survive clock changes', () => {
  assert.equal(core.daysBetween(new Date(2027, 2, 27), new Date(2027, 2, 29)), 2);
  assert.equal(core.dayKey(core.addDays(new Date(2026, 9, 24, 23), 2)), '2026-10-26');
});

test('steps alternate legs, injured first, and rest between sets', () => {
  const ex = core.entryOf(['lunge', { sets: 2 }]);
  const steps = core.buildSteps([ex], 'left').map((s) => `${s.type}:${s.side}`);
  assert.deepEqual(steps, ['ready:left', 'work:left', 'switch:right', 'work:right', 'rest:left', 'work:left', 'switch:right', 'work:right']);
});

test('session lengths are realistic', () => {
  for (const [i, l] of LEVELS.entries()) {
    const s = state({ level: i });
    const daily = core.minutes(core.sessionFor(s, core.addDays(wed, 1)).list, 'left'), strength = core.minutes(core.sessionFor(s, wed).list, 'left');
    console.log(l.name, 'daily', daily, 'min, strength', strength, 'min');
    assert.ok(daily <= 20 && strength <= 40, `${l.name} ${daily}/${strength}`);
  }
});

test('the last answer drives the next session', () => {
  const s = state({}, { log: { '2026-12-29': { am: { feel: 'worse' }, pm: { feel: 'good' } } } });
  assert.equal(core.lastFeel(s, wed), 'good');
  s.log['2026-12-30'] = { am: { feel: 'worse' } };
  assert.equal(core.lastFeel(s, wed), 'worse');
  assert.equal(core.lastFeel(s, core.addDays(wed, 5)), null);
});

test('backups round-trip and junk is refused', () => {
  const s = state({ level: 2 }, { log: { '2026-12-30': { am: { feel: 'good' } } } });
  assert.deepEqual(core.readBackup(JSON.stringify(s)), s);
  for (const bad of ['{}', 'null', '[]', 'x', '{"version":1}']) assert.throws(() => core.readBackup(bad));
  const odd = core.merge({ set: { side: '<b>', level: 9, voice: true, time: '"><img>', surgery: '<x>' }, log: { '<img>': {} } });
  assert.deepEqual([odd.set.side, odd.set.level, odd.set.time, odd.set.surgery, Object.keys(odd.log).length], [null, 0, '19:00', null, 0]);
});

test('calendar link starts at the next occurrence and repeats daily', () => {
  const u = new URL(core.calendarLink('08:00', wed, 'https://x.test/'));
  assert.equal(u.searchParams.get('dates'), '20261231T080000/20261231T081500');
  assert.equal(u.searchParams.get('recur'), 'RRULE:FREQ=DAILY');
});

test('month grid starts on Monday', () => {
  const g = core.monthGrid(2027, 0);
  assert.equal(g.findIndex(Boolean), 4);
  assert.equal(g.filter(Boolean).length, 31);
});

test('a bad backup cannot put impossible values in the app', () => {
  assert.throws(() => core.readBackup('{"version":1,"set":null,"log":{}}'));
  assert.throws(() => core.readBackup('{"version":1,"set":{},"log":null}'));
  assert.equal(core.merge({ set: { surgery: '2026-99-99' } }).set.surgery, null);
  assert.equal(core.merge({ set: { level: '1' } }).set.level, 0);
});

test('the easy session cuts long holds as well as sets', () => {
  const s = core.merge({ set: { side: 'left', level: 0 } });
  const easy = core.sessionFor(s, new Date(2026, 11, 30), true).list;
  assert.ok(easy.every((ex) => ex.sets === 1 && (ex.hold ?? 0) <= 300));
});

test('the voice counts and says when a long hold ends, nothing more', () => {
  const words = (id, rep = 3) => EXERCISES[id].beats.map((b, i) => core.spoken(EXERCISES[id], i, rep));
  assert.deepEqual(words('kneepress'), ['3', null, 'Relax.']);
  assert.deepEqual(words('standquad'), ['3', null, 'Relax.']);
  assert.deepEqual(words('slr'), ['3', null, null]);
  assert.equal(words('kneepress', EXERCISES.kneepress.reps)[0], '10. Last one.');
  for (const [id, ex] of Object.entries(EXERCISES)) if (ex.mode === 'reps') ex.beats.forEach((b, i) => { if (b.say === 'Relax') assert.ok(core.spoken(ex, i, 2), id); });
});

test('the voice is always English', () => {
  const v = (lang, localService = true) => ({ lang, localService });
  const pick = (...list) => core.pickVoice(list)?.lang;
  assert.equal(pick(v('fr-FR'), v('en-US'), v('fr-CA')), 'en-US');
  assert.equal(pick(v('en_US'), v('fr_FR'), v('en_GB')), 'en_GB');
  assert.equal(pick(v('en-GB'), v('en-IE', false)), 'en-IE');
  assert.equal(core.pickVoice([v('en-GB', false), v('en-GB')]).localService, true);
  assert.equal(core.pickVoice([v('fr-FR'), v('es-ES')]), null);
  assert.equal(core.pickVoice([]), undefined);
});

test('holds of two seconds or more get a countdown', () => {
  assert.equal(core.longHold(EXERCISES.kneepress).s, 10);
  assert.equal(core.longHold(EXERCISES.slr).s, 2);
  assert.equal(core.longHold(EXERCISES.minisquat), null);
  assert.equal(core.longHold(EXERCISES.plank), null);
  for (const [id, ex] of Object.entries(EXERCISES)) assert.ok(ex.beats.filter((b) => b.say === 'Hold' && b.s >= 2).length <= 1, id);
});

test('the ticks follow the countdown of the hold', () => {
  for (const [id, ex] of Object.entries(EXERCISES)) {
    const hold = core.longHold(ex);
    if (!hold) continue;
    const start = ex.beats.slice(0, ex.beats.indexOf(hold)).reduce((sum, b) => sum + b.s, 0);
    for (let k = 1; k < hold.s; k++) assert.equal(core.tickOf(ex, start + k) - core.tickOf(ex, start + k - 0.01), 1, id);
  }
});
