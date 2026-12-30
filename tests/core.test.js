import test from 'node:test';
import assert from 'node:assert/strict';
import * as core from '../js/core.js';
import { EXERCISES, LEVELS, PHASES, PREHAB_GOALS } from '../js/data.js';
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

test('goal ids are unique', () => {
  const ids = [...PREHAB_GOALS, ...PHASES.flatMap((p) => p.goals)].map(([id]) => id);
  assert.equal(new Set(ids).size, ids.length);
});

test('figures never produce NaN and stay above the floor', () => {
  for (const [id, ex] of Object.entries(EXERCISES)) for (let t = 0; t < repLength(ex); t += 0.05) {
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

test('strength only on chosen evenings', () => {
  assert.equal(core.sessionFor(state(), wed, 'pm').kind, 'daily', 'level 1 has no strength list');
  const s = state({ level: 1 });
  assert.equal(core.sessionFor(s, wed, 'pm').kind, 'strength');
  assert.equal(core.sessionFor(s, wed, 'am').kind, 'daily');
  assert.equal(core.sessionFor(s, core.addDays(wed, 1), 'pm').kind, 'daily');
});

test('an easy session is short: daily list, one set each', () => {
  const easy = core.sessionFor(state({ level: 1 }), wed, 'pm', true);
  assert.equal(easy.kind, 'daily');
  assert.ok(easy.list.every((ex) => ex.sets === 1));
});

test('jumps and hops are off until switched on', () => {
  const s = state({ surgery: '2026-06-01', cleared: true });
  const ids = core.sessionFor(s, wed, 'pm').list.map((e) => e.id);
  assert.ok(ids.length && !ids.includes('jump') && !ids.includes('hop'));
  for (const l of LEVELS) assert.ok(!JSON.stringify(l).match(/"jump"|"hop"/));
});

test('no hamstring loading in the first 12 weeks after surgery', () => {
  for (const p of PHASES.filter((x) => x.from < 12)) assert.ok(!JSON.stringify([p.daily, p.strength]).match(/hamcurl|bridge|deadlift/), p.id);
});

test('stage follows the surgery date and needs clearance', () => {
  assert.equal(core.stageOn(state(), wed).stage, 'prehab');
  assert.equal(core.stageOn(state({ surgery: '2026-12-31' }), wed).until, 1);
  assert.equal(core.stageOn(state({ surgery: '2026-12-30' }), wed).stage, 'waiting');
  assert.deepEqual(core.sessionFor(state({ surgery: '2026-12-30' }), wed, 'am').list, []);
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
    const am = core.minutes(core.sessionFor(s, wed, 'am').list, 'left'), pm = core.minutes(core.sessionFor(s, wed, 'pm').list, 'left');
    console.log(l.name, 'daily', am, 'min, strength', pm, 'min');
    assert.ok(am <= 20 && pm <= 35, `${l.name} ${am}/${pm}`);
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
  const odd = core.merge({ set: { side: '<b>', level: 9, voice: true, am: '"><img>', surgery: '<x>' }, log: { '<img>': {} } });
  assert.deepEqual([odd.set.side, odd.set.level, odd.set.am, odd.set.surgery, Object.keys(odd.log).length], [null, 0, '08:00', null, 0]);
});

test('calendar link starts at the next occurrence and repeats daily', () => {
  const u = new URL(core.calendarLink('am', '08:00', wed, 'https://x.test/'));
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
  const easy = core.sessionFor(s, new Date(2026, 11, 30), 'pm', true).list;
  assert.ok(easy.every((ex) => ex.sets === 1 && (ex.hold ?? 0) <= 300));
});
