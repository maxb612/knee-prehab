// Draws the animated person who demonstrates each exercise.
//
// Units are SVG user units. The floor is y = 160. Angles are in degrees on screen:
// 0 points right, 90 points down, -90 points up, 180 points left.
//
// A pose is { h: [x, y] hip, t: trunk angle (hip to neck), A: leg, B: leg, ha: hand, hb: hand }.
// Leg A is the working leg and is drawn in front. A leg is either
//   [x, y]          the ankle position; the knee is solved for, or
//   { a, s }        the thigh and shin angles.
// Optional: fA / fB foot angles, dy: vertical gap between the hips (lying on the side),
// hw: half hip width (front view), kA / kB: which way the knee bends (1 or -1).

export const FLOOR = 160;
const THIGH = 40, SHIN = 38, TRUNK = 46, UPPER = 23, FORE = 22, FOOT = 14;
const rad = (d) => (d * Math.PI) / 180;
const deg = (r) => (r * 180) / Math.PI;
const go = ([x, y], angle, len) => [x + Math.cos(rad(angle)) * len, y + Math.sin(rad(angle)) * len];

// Two-segment limb from p towards q. Returns the middle joint and the end.
export function solve(p, q, l1, l2, side) {
  const dx = q[0] - p[0], dy = q[1] - p[1];
  const raw = Math.hypot(dx, dy) || 0.001;
  const d = Math.min(Math.max(raw, Math.abs(l1 - l2) + 0.5), l1 + l2 - 0.01);
  const ux = dx / raw, uy = dy / raw;
  const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
  const off = Math.sqrt(Math.max(l1 * l1 - along * along, 0)) * side;
  return {
    mid: [p[0] + ux * along + uy * off, p[1] + uy * along - ux * off],
    end: [p[0] + ux * d, p[1] + uy * d],
  };
}

const mix = (a, b, p) => a + (b - a) * p;
const mixPt = (a, b, p) => [mix(a[0], b[0], p), mix(a[1], b[1], p)];

function legAngles(leg, hip, side) {
  if (!Array.isArray(leg)) return leg;
  const { mid, end } = solve(hip, leg, THIGH, SHIN, side);
  return {
    a: deg(Math.atan2(mid[1] - hip[1], mid[0] - hip[0])),
    s: deg(Math.atan2(end[1] - mid[1], end[0] - mid[0])),
  };
}

function mixLeg(l0, l1, h0, h1, side, p) {
  if (Array.isArray(l0) && Array.isArray(l1)) return mixPt(l0, l1, p);
  const x = legAngles(l0, h0, side), y = legAngles(l1, h1, side);
  return { a: mix(x.a, y.a, p), s: mix(x.s, y.s, p) };
}

export function mixPose(p0, p1, p) {
  const out = { ...p0 };
  out.h = mixPt(p0.h, p1.h, p);
  out.t = mix(p0.t, p1.t, p);
  out.A = mixLeg(p0.A, p1.A, p0.h, p1.h, p0.kA ?? 1, p);
  out.B = mixLeg(p0.B, p1.B, p0.h, p1.h, p0.kB ?? 1, p);
  out.ha = mixPt(p0.ha, p1.ha, p);
  out.hb = mixPt(p0.hb ?? p0.ha, p1.hb ?? p1.ha, p);
  for (const f of ['fA', 'fB']) {
    if (p0[f] !== undefined && p1[f] !== undefined) out[f] = mix(p0[f], p1[f], p);
  }
  return out;
}

const n = (v) => Math.round(v * 10) / 10;
const line = (pts, cls) => `<polyline class="${cls}" points="${pts.map((p) => n(p[0]) + ',' + n(p[1])).join(' ')}"/>`;

function joints(pose) {
  const [hx, hy] = pose.h;
  const hw = pose.hw ?? 0, dy = pose.dy ?? 0;
  const make = (leg, side, foot, dir) => {
    const hip = [hx + hw * dir, hy - dy * dir];
    const k = side ?? 1;
    const ang = legAngles(leg, hip, k);
    const knee = go(hip, ang.a, THIGH);
    const ankle = go(knee, ang.s, SHIN);
    const f = foot ?? ang.s - 90;
    return { hip, knee, ankle, heel: go(ankle, f + 150, 5), toe: go(ankle, f + 8, FOOT) };
  };
  const neck = go(pose.h, pose.t, TRUNK);
  const shoulder = go(pose.h, pose.t, TRUNK - 5);
  const arm = (hand, k) => {
    const s = solve(shoulder, hand, UPPER, FORE, k ?? -1);
    return [shoulder, s.mid, s.end];
  };
  return {
    neck, shoulder,
    head: go(pose.h, pose.t, TRUNK + 14),
    A: make(pose.A, pose.kA, pose.fA, 1),
    B: make(pose.B, pose.kB, pose.fB, -1),
    armA: arm(pose.ha, pose.ea),
    armB: arm(pose.hb ?? pose.ha, pose.eb ?? pose.ea),
  };
}

// The pink tape marks the injured knee.
function tape(leg) {
  const up = mixPt(leg.knee, leg.hip, 0.3), down = mixPt(leg.knee, leg.ankle, 0.3);
  return line([up, leg.knee, down], 'f-tape');
}

function leg(l, cls) {
  return line([l.hip, l.knee, l.ankle], `f-leg ${cls}`) + line([l.heel, l.toe], `f-foot ${cls}`);
}

function hair(j, pose) {
  const [x, y] = j.head;
  // A ponytail on the side opposite the face.
  const back = pose.face ?? (Math.abs(pose.t) > 140 ? 100 : pose.t - 80);
  const root = go([x, y], back, 9), end = go(root, back + (Math.abs(pose.t) > 140 ? 40 : -55), 11);
  return line([root, end], 'f-hair');
}

const props = {
  mat: () => '<rect class="p-mat" x="22" y="158" width="196" height="5" rx="2.5"/>',
  floor: () => '<rect class="p-mat" x="10" y="160" width="220" height="3" rx="1.5"/>',
  towel: (x, y, r) => `<circle class="p-soft" cx="${x}" cy="${y}" r="${r}"/><circle class="p-line" cx="${x}" cy="${y}" r="${r * 0.45}"/>`,
  support: (x) => `<path class="p-hard" d="M${x} 160V84M${x} 122h26M${x + 26} 160v-38"/>`,
  seat: (x, y) => `<path class="p-hard" d="M${x} ${y - 38}V160M${x} ${y}h36M${x + 36} 160V${y}"/>`,
  wall: (x) => `<path class="p-hard" d="M${x} 160V20"/>`,
  ball: (x, y, r) => `<circle class="p-soft" cx="${x}" cy="${y}" r="${r}"/>`,
  step: (x, w, h) => `<rect class="p-block" x="${x}" y="${FLOOR - h}" width="${w}" height="${h}" rx="3"/>`,
  bike: () => '<path class="p-hard" d="M92 100v14l28 22 26-46M120 136l-30 22h70zM78 98h28M146 90l-8-10h14"/><circle class="p-line" cx="120" cy="136" r="14"/>',
};

export function drawFigure(ex, pose, tapeOnA = true) {
  const j = joints(pose);
  const back = [], front = [];
  for (const [name, ...args] of ex.props ?? []) (name === 'mat' || name === 'floor' ? back : front).push(props[name](...args));
  let extra = '';
  if (ex.band) extra += line([mixPt(j.A.knee, j.A.hip, 0.2), mixPt(j.B.knee, j.B.hip, 0.2)], 'f-band');
  if (ex.weight) extra += `<circle class="p-weight" cx="${n(j.armA[2][0])}" cy="${n(j.armA[2][1] + 4)}" r="6"/>`;
  const frontView = pose.hw ? 'near' : 'far';
  return back.join('') + front.join('')
    + line(j.armB, `f-arm ${frontView}`)
    + leg(j.B, frontView) + (tapeOnA ? '' : tape(j.B))
    + hair(j, pose)
    + line([pose.h, j.shoulder], 'f-trunk')
    + leg(j.A, 'near') + (tapeOnA ? tape(j.A) : '')
    + `<circle class="f-head" cx="${n(j.head[0])}" cy="${n(j.head[1])}" r="9.5"/>`
    + line(j.armA, 'f-arm near') + extra;
}

const ease = (p) => (p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2);

export const repLength = (ex) => ex.beats.reduce((sum, b) => sum + b.s, 0);

// Pose and spoken beat at `t` seconds into one repetition.
export function poseAt(ex, t) {
  const total = repLength(ex);
  let at = ((t % total) + total) % total;
  let from = ex.beats[ex.beats.length - 1].to;
  for (let i = 0; i < ex.beats.length; i++) {
    const b = ex.beats[i];
    if (at < b.s) {
      const p = b.linear ? at / b.s : ease(at / b.s);
      return { pose: mixPose(ex.poses[from], ex.poses[b.to], from === b.to ? 0 : p), beat: b, index: i, left: b.s - at };
    }
    at -= b.s;
    from = b.to;
  }
  return { pose: ex.poses[from], beat: ex.beats[0], index: 0, left: 0 };
}

// Floor exercises are cropped closer, so the figure stays easy to see from a distance.
export const viewBox = (ex) => (ex.props?.[0]?.[0] === 'mat' ? '20 52 200 114' : '0 -14 240 182');

export function figureSvg(ex, t = 0, tapeOnA = true, cls = 'figure') {
  return `<svg class="${cls}" viewBox="${viewBox(ex)}" aria-hidden="true">${drawFigure(ex, poseAt(ex, t).pose, tapeOnA)}</svg>`;
}
