// Exercises, plans and milestones. Everything the app says about the knee lives here.
// Sources are listed at the bottom (SOURCES) and shown in the app.

// Royal United Hospitals Bath demonstrations.
const yt = (id) => ({ by: 'hospital', url: `https://www.youtube.com/watch?v=${id}` });
// "ACL Rehab: Do This BEFORE Surgery!" by E3 Rehab, opened at the right second.
const e3 = (sec) => ({ by: 'E3 Rehab', url: `https://www.youtube.com/watch?v=SpXehhPPJbQ&t=${sec}s` });

// Lying on the back, head on the left.
const back = { h: [110, 151], t: 180, ha: [112, 156], ea: 1, fB: 0 };
// Standing, facing right.
const stand = { h: [105, 77], t: -90, A: [105, 154], B: [105, 154], fA: 0, fB: 0, ha: [112, 78] };

export const EXERCISES = {
  kneepress: {
    name: 'Quad set',
    how: ['Sit or lie with your heel on a rolled towel.', 'Pull your toes towards you and push the back of your knee down.', 'Squeeze your thigh hard for 10 seconds.'],
    watch: 'Get the knee as straight as the other one. For more stretch, pull your foot up with a strap.',
    kit: 'Rolled towel', mode: 'reps', sets: 1, reps: 10, sides: 'injured', rest: 20, video: e3(223),
    props: [['mat'], ['towel', 177, 153, 5]],
    poses: [
      { h: [100, 151], t: -118, A: [175.5, 143], B: [140, 154], fA: -62, fB: 0, ha: [66, 156], ea: 1 },
      { h: [100, 151], t: -118, A: [178, 144], B: [140, 154], fA: -106, fB: 0, ha: [66, 156], ea: 1 },
    ],
    beats: [{ to: 1, s: 1, say: 'Press' }, { to: 1, s: 10, say: 'Hold' }, { to: 0, s: 2, say: 'Relax' }],
  },
  heelslide: {
    name: 'Heel slide',
    how: ['Lie on your back with both legs straight.', 'Slide your heel towards your bottom as far as is comfortable.', 'Hold for a few seconds, then slide back out.'],
    watch: 'Some stretch is fine, sharp pain is not. Pull gently on a strap or towel around your foot to bend further.',
    kit: 'Socks or a strap', mode: 'reps', video: e3(300), sets: 1, reps: 10, sides: 'injured', rest: 20,
    props: [['mat']],
    poses: [
      { ...back, A: [186, 153], B: [186, 153], fA: -80, fB: -85 },
      { ...back, A: [137, 154], B: [186, 153], fA: -12, fB: -85 },
    ],
    beats: [{ to: 1, s: 3, say: 'Slide in' }, { to: 1, s: 3, say: 'Hold' }, { to: 0, s: 3, say: 'Slide out' }],
  },
  slr: {
    name: 'Straight leg raise',
    how: ['Lie on your back with your other knee bent.', 'Tighten your thigh and lock the knee straight.', 'Lift the leg about 15 cm, hold, then lower slowly.'],
    watch: 'If the knee bends as you lift, lower it, tighten your thigh again and restart.',
    kit: 'None', mode: 'reps', sets: 1, reps: 10, sides: 'injured', rest: 30, video: e3(423),
    props: [['mat']],
    poses: [
      { ...back, A: { a: 1, s: 1 }, B: [146, 154], fA: -96 },
      { ...back, A: { a: -22, s: -22 }, B: [146, 154], fA: -119 },
    ],
    beats: [{ to: 1, s: 1.5, say: 'Lift' }, { to: 1, s: 2, say: 'Hold' }, { to: 0, s: 2, say: 'Lower' }],
  },
  heelprop: {
    name: 'Heel prop',
    how: ['Rest your heel on a rolled towel with nothing under the knee.', 'Let the knee sink straight under its own weight.', 'Relax and breathe.'],
    watch: 'Uncomfortable is fine, unbearable is not. If your knee isn\'t straight yet, do this 4 to 6 times a day.',
    last: true, // long and restful, so it closes the session
    kit: 'Rolled towel', mode: 'hold', sets: 1, hold: 600, sides: 'injured', rest: 20, video: e3(190),
    props: [['mat'], ['towel', 177, 153, 5]],
    poses: [
      { h: [100, 151], t: -118, A: [177, 143.5], B: [140, 154], fA: -78, fB: 0, ha: [66, 156], ea: 1 },
      { h: [100, 151], t: -116, A: [177.6, 144], B: [140, 154], fA: -84, fB: 0, ha: [66, 156], ea: 1 },
    ],
    beats: [{ to: 1, s: 3, say: 'Relax' }, { to: 0, s: 3, say: 'Relax' }],
  },
  innerrange: {
    name: 'Short arc quads',
    how: ['Lie on your back with a firm cushion under your knee.', 'Lift your heel until the knee is straight.', 'Hold for a moment, then lower slowly.'],
    watch: 'Keep the back of your knee on the cushion the whole time. No added weight unless your physio agrees.',
    kit: 'Firm cushion', mode: 'reps', sets: 2, reps: 10, sides: 'injured', rest: 40, video: e3(465),
    props: [['mat'], ['towel', 147, 149, 9]],
    poses: [
      { ...back, A: { a: -20, s: 24 }, B: [186, 153], fB: -85 },
      { ...back, A: { a: -20, s: -19 }, B: [186, 153], fB: -85 },
    ],
    beats: [{ to: 1, s: 1.5, say: 'Straighten' }, { to: 1, s: 2, say: 'Hold' }, { to: 0, s: 2, say: 'Lower' }],
  },
  bridge: {
    name: 'Bridge',
    how: ['Lie on your back, knees bent, feet flat.', 'Squeeze your bottom and push through your heels.', 'Lift until your body makes a straight line, then lower.'],
    watch: 'Keep your hips level and your knees in line with your feet.',
    load: 'Rest one across the front of your hips and hold it there.',
    kit: 'None', mode: 'reps', sets: 3, reps: 10, sides: 'both', rest: 40, video: yt('3kQfcIUXI28'),
    props: [['mat']],
    poses: [
      { ...back, A: [146, 154], B: [146, 154], fA: 0 },
      { ...back, h: [104, 128], t: 150, A: [146, 154], B: [146, 154], fA: 0, ha: [104, 156] },
    ],
    beats: [{ to: 1, s: 1.5, say: 'Lift' }, { to: 1, s: 2, say: 'Hold' }, { to: 0, s: 2, say: 'Lower' }],
  },
  bridge1: {
    name: 'Single-leg bridge',
    how: ['Start as for a bridge, then straighten one leg.', 'Push through the heel that is on the floor and lift.', 'Hold, then lower slowly.'],
    watch: 'If one hip drops, go back to two feet.',
    kit: 'None', mode: 'reps', sets: 2, reps: 8, sides: 'each', rest: 40, video: yt('3kQfcIUXI28'),
    props: [['mat']],
    poses: [
      { ...back, A: [146, 154], B: { a: -48, s: -48 }, fA: 0, fB: -120 },
      { ...back, h: [104, 128], t: 150, A: [146, 154], B: { a: -34, s: -34 }, fA: 0, fB: -110, ha: [104, 156] },
    ],
    beats: [{ to: 1, s: 1.5, say: 'Lift' }, { to: 1, s: 2, say: 'Hold' }, { to: 0, s: 2, say: 'Lower' }],
  },
  sideleg: {
    name: 'Side-lying leg lift',
    how: ['Lie on your side with the working leg on top.', 'Keep it straight and lift it to hip height.', 'Hold for 5 seconds, then lower slowly.'],
    watch: 'Roll slightly forward. Your toes point ahead, not at the ceiling.',
    kit: 'None', mode: 'reps', sets: 2, reps: 8, sides: 'each', rest: 30, video: yt('-3wpGzwc3Io'),
    props: [['mat']],
    poses: [
      { h: [110, 147], t: 180, dy: 5, face: -90, A: { a: 2, s: 2 }, B: { a: 4, s: 4 }, fA: 8, fB: 8, ha: [96, 154], hb: [27, 152], ea: 1, eb: 1 },
      { h: [110, 147], t: 180, dy: 5, face: -90, A: { a: -27, s: -27 }, B: { a: 4, s: 4 }, fA: -21, fB: 8, ha: [96, 154], hb: [27, 152], ea: 1, eb: 1 },
    ],
    beats: [{ to: 1, s: 1.5, say: 'Lift' }, { to: 1, s: 5, say: 'Hold' }, { to: 0, s: 2, say: 'Lower' }],
  },
  hamcurl: {
    name: 'Standing hamstring curl',
    how: ['Hold a chair and keep your knees side by side.', 'Bend your knee and bring your heel up behind you.', 'Hold for 5 seconds, then lower slowly.'],
    watch: 'Stay tall. Only bend as far as is comfortable.',
    kit: 'Chair', mode: 'reps', sets: 2, reps: 10, sides: 'injured', rest: 40, video: yt('9QaAZGzRNAQ'),
    props: [['floor'], ['support', 142]],
    poses: [
      { ...stand, ha: [142, 84], A: { a: 90, s: 90 }, fA: 0 },
      { ...stand, ha: [142, 84], A: { a: 90, s: 178 }, fA: 92 },
    ],
    beats: [{ to: 1, s: 1.5, say: 'Curl' }, { to: 1, s: 5, say: 'Hold' }, { to: 0, s: 2, say: 'Lower' }],
  },
  minisquat: {
    name: 'Mini squat',
    how: ['Stand with your feet hip-width apart.', 'Send your hips back and bend your knees a little, about 30 degrees.', 'Push through your heels to stand up.'],
    watch: 'Share the weight evenly. It\'s easy to lean on the good leg.',
    load: 'Hold one against your chest.',
    kit: 'None', mode: 'reps', sets: 3, reps: 10, sides: 'both', rest: 40,
    props: [['floor']],
    poses: [
      { ...stand },
      { ...stand, h: [94, 85], t: -68, ha: [148, 70] },
    ],
    beats: [{ to: 1, s: 2, say: 'Down' }, { to: 1, s: 1, say: 'Hold' }, { to: 0, s: 1.5, say: 'Up' }],
  },
  calfraise: {
    name: 'Calf raise',
    how: ['Hold a chair with your knees straight.', 'Rise slowly onto your toes.', 'Lower slowly until your heels touch.'],
    watch: 'Keep the weight over your big toes.',
    load: 'Hold one in your free hand.',
    kit: 'Chair', mode: 'reps', sets: 3, reps: 12, sides: 'both', rest: 30, video: yt('CcdYOdt0MiU'),
    props: [['floor'], ['support', 142]],
    poses: [
      { ...stand, ha: [142, 84] },
      { ...stand, h: [110, 69], A: [110, 146], B: [110, 146], fA: 42, fB: 42, ha: [142, 84] },
    ],
    beats: [{ to: 1, s: 1.5, say: 'Up' }, { to: 1, s: 1, say: 'Hold' }, { to: 0, s: 2, say: 'Lower' }],
  },
  calfraise1: {
    name: 'Single-leg calf raise',
    how: ['Hold a chair and stand on one leg.', 'Rise slowly onto your toes, knee straight.', 'Lower slowly until your heel touches.'],
    watch: 'Stop the set when you can\'t reach the same height.',
    load: 'Hold one in your free hand.',
    kit: 'Chair', mode: 'reps', sets: 2, reps: 12, sides: 'each', rest: 30, video: yt('CcdYOdt0MiU'),
    props: [['floor'], ['support', 142]],
    poses: [
      { ...stand, B: { a: 84, s: 150 }, fB: 62, ha: [142, 84] },
      { ...stand, h: [110, 69], A: [110, 146], B: { a: 84, s: 150 }, fA: 42, fB: 62, ha: [142, 84] },
    ],
    beats: [{ to: 1, s: 1.5, say: 'Up' }, { to: 1, s: 1, say: 'Hold' }, { to: 0, s: 2, say: 'Lower' }],
  },
  balance: {
    name: 'Single-leg stand',
    how: ['Stand on one leg next to something you can grab.', 'Keep your knee soft and your hips level.', 'Look at a fixed point.'],
    watch: 'Too easy? Turn your head slowly from side to side.',
    kit: 'None', mode: 'hold', sets: 2, hold: 30, sides: 'injured', rest: 20, video: e3(556),
    props: [['floor']],
    poses: [
      { ...stand, h: [104, 78], t: -91, B: { a: 40, s: 118 }, fB: 28, ha: [142, 62], hb: [70, 64], ea: -1, eb: 1 },
      { ...stand, h: [106, 78], t: -88, B: { a: 44, s: 116 }, fB: 28, ha: [144, 66], hb: [70, 60], ea: -1, eb: 1 },
    ],
    beats: [{ to: 1, s: 1.6, say: 'Steady' }, { to: 0, s: 1.6, say: 'Steady' }],
  },
  sitstand: {
    name: 'Sit to stand',
    how: ['Sit near the front of a chair, arms forward.', 'Lean forward and stand up without using your hands.', 'Sit back down slowly.'],
    watch: 'Keep your weight even on both feet.',
    load: 'Hold one against your chest.',
    kit: 'Chair', mode: 'reps', sets: 3, reps: 10, sides: 'both', rest: 40,
    props: [['floor'], ['seat', 50, 124]],
    poses: [
      { ...stand, h: [76, 114], t: -84, A: [114, 154], B: [114, 154], ha: [118, 78] },
      { ...stand, h: [82, 109], t: -52, A: [114, 154], B: [114, 154], ha: [150, 84] },
      { ...stand, h: [113, 77], t: -90, A: [114, 154], B: [114, 154], ha: [146, 62] },
    ],
    beats: [{ to: 1, s: 0.8, say: 'Lean' }, { to: 2, s: 1.4, say: 'Stand' }, { to: 2, s: 0.5, say: 'Tall' }, { to: 1, s: 1.6, say: 'Lower' }, { to: 0, s: 0.8, say: 'Sit' }],
  },
  sitstand1: {
    name: 'Single-leg sit to stand',
    how: ['Sit on a high chair, one foot flat, the other leg out in front.', 'Put your weight through the flat foot and stand up.', 'Lower yourself down slowly.'],
    watch: 'Keep your knee over your second toe. Use a higher seat if it wobbles.',
    kit: 'High chair', mode: 'reps', sets: 2, reps: 8, sides: 'each', rest: 45,
    props: [['floor'], ['seat', 50, 116]],
    poses: [
      { ...stand, h: [76, 106], t: -84, A: [110, 154], B: { a: 22, s: 22 }, fB: -60, ha: [120, 74] },
      { ...stand, h: [84, 101], t: -52, A: [110, 154], B: { a: 18, s: 18 }, fB: -64, ha: [152, 80] },
      { ...stand, h: [109, 78], t: -88, A: [110, 154], B: { a: 50, s: 56 }, fB: -20, ha: [144, 62] },
    ],
    beats: [{ to: 1, s: 0.8, say: 'Lean' }, { to: 2, s: 1.6, say: 'Stand' }, { to: 2, s: 0.5, say: 'Tall' }, { to: 1, s: 2, say: 'Lower' }, { to: 0, s: 0.8, say: 'Sit' }],
  },
  lunge: {
    name: 'Split squat',
    how: ['Take a long step and keep both feet where they are.', 'Bend both knees and lower straight down.', 'Push through the front heel to come up.'],
    watch: 'Only go as low as stays comfortable. Front knee over your second toe.',
    load: 'Hold one in each hand, arms by your sides.',
    kit: 'Chair for balance', mode: 'reps', sets: 2, reps: 8, sides: 'each', rest: 45, video: yt('80YigWXZsOw'),
    props: [['floor']],
    poses: [
      { ...stand, h: [104, 84], A: [134, 154], B: [73, 149], fB: 40, ha: [118, 86] },
      { ...stand, h: [104, 102], A: [134, 154], B: [73, 149], fB: 46, ha: [118, 102] },
    ],
    beats: [{ to: 1, s: 2, say: 'Down' }, { to: 1, s: 1, say: 'Hold' }, { to: 0, s: 1.5, say: 'Up' }],
  },
  crabwalk: {
    name: 'Crab walk',
    how: ['Sit into a mini squat, feet hip-width apart.', 'Step sideways, then let the other foot follow.', 'One step out and one step back is one rep.'],
    watch: 'Stay low and don\'t let your knees fall inwards. Add a band above the knees when it feels easy.',
    kit: 'Band (optional)', mode: 'reps', sets: 3, reps: 8, sides: 'both', rest: 40, video: yt('fxbHkFiBzKA'), band: true,
    props: [['floor']],
    poses: [0, 1, 2].map((i) => {
      const hip = [92, 106, 120][i], a = [108, 136, 136][i], b = [76, 76, 104][i];
      return { h: [hip, 84], t: -90, hw: 7, kA: 1, kB: -1, A: [a, 154], B: [b, 154], fA: 18, fB: 146, ha: [hip + 14, 74], hb: [hip - 14, 74], ea: -1, eb: 1 };
    }),
    beats: [{ to: 1, s: 0.9, say: 'Step' }, { to: 2, s: 0.9, say: 'Follow' }, { to: 1, s: 0.9, say: 'Back' }, { to: 0, s: 0.9, say: 'Follow' }],
  },
  clocksquat: {
    name: 'Clock squat',
    how: ['Stand on one leg as if you were in the middle of a clock.', 'Bend a little and reach the other foot forward.', 'Stand up, then reach it behind you. That is one rep.'],
    watch: 'Small and steady beats deep. Keep something close to hold.',
    kit: 'None', mode: 'reps', sets: 2, reps: 6, sides: 'injured', rest: 40, video: yt('J8VHWAOdbGQ'),
    props: [['floor']],
    poses: [
      { ...stand, B: { a: 66, s: 120 }, fB: 25, ha: [130, 74], hb: [80, 76], ea: -1, eb: 1 },
      { ...stand, h: [94, 88], t: -76, B: [146, 146], fB: -10, ha: [138, 64], hb: [72, 74], ea: -1, eb: 1 },
      { ...stand, h: [100, 88], t: -60, B: [47, 144], fB: 50, ha: [150, 72], hb: [92, 86], ea: -1, eb: 1 },
    ],
    beats: [{ to: 1, s: 1.6, say: 'Reach forward' }, { to: 0, s: 1.4, say: 'Stand' }, { to: 2, s: 1.6, say: 'Reach back' }, { to: 0, s: 1.4, say: 'Stand' }],
  },
  deadlift1: {
    name: 'Single-leg deadlift',
    how: ['Stand on one leg with the knee slightly bent.', 'Tip forward from the hip as the other leg goes back.', 'Squeeze your bottom to stand up again.'],
    watch: 'Keep your back flat and your hips square.',
    load: 'Hold one in the hand opposite the leg you stand on.',
    kit: 'None', mode: 'reps', sets: 2, reps: 8, sides: 'each', rest: 45, video: yt('7RWkEhJ4VlQ'),
    props: [['floor']],
    poses: [
      { ...stand, B: { a: 96, s: 100 }, fB: 14, ha: [112, 80] },
      { ...stand, h: [98, 80], t: -18, B: { a: 162, s: 166 }, fB: 80, ha: [140, 110] },
    ],
    beats: [{ to: 1, s: 2.2, say: 'Tip' }, { to: 1, s: 0.6, say: 'Hold' }, { to: 0, s: 1.8, say: 'Stand' }],
  },
  stepup: {
    name: 'Step-up',
    how: ['Put one foot flat on a low step.', 'Push through that foot and stand up tall.', 'Step back down slowly with the other foot.'],
    watch: 'Don\'t push off the back foot. Keep your knee over your second toe.',
    kit: 'Low step', mode: 'reps', sets: 2, reps: 8, sides: 'each', rest: 45, video: yt('oEqanebIQKs'),
    props: [['floor'], ['step', 118, 60, 20]],
    poses: [
      { ...stand, h: [104, 79], t: -84, A: [136, 134], B: [98, 154], ha: [120, 80] },
      { ...stand, h: [136, 58], t: -90, A: [136, 134], B: [146, 104], fB: 10, ha: [150, 60] },
    ],
    beats: [{ to: 1, s: 1.6, say: 'Up' }, { to: 1, s: 1.5, say: 'Hold' }, { to: 0, s: 2.2, say: 'Down slowly' }],
  },
  march: {
    name: 'Marching',
    how: ['Stand tall near a wall or a chair.', 'Lift one knee to about hip height, put the foot down, then lift the other.', 'Keep an easy rhythm you could chat at.'],
    watch: 'This is your warm-up. When it feels easy, step over a few rolled towels on the floor.',
    kit: 'None', mode: 'hold', sets: 1, hold: 180, sides: 'both', rest: 20, video: e3(585),
    props: [['floor']],
    poses: [
      { ...stand, ha: [92, 78], hb: [124, 70] },
      { ...stand, A: { a: 18, s: 96 }, fA: 6, ha: [88, 74], hb: [130, 60] },
      { ...stand, ha: [124, 70], hb: [92, 78] },
      { ...stand, B: { a: 18, s: 96 }, fB: 6, ha: [130, 60], hb: [88, 74] },
    ],
    beats: [1, 2, 3, 0].map((to) => ({ to, s: 0.55, say: 'March' })),
  },
  weightshift: {
    name: 'Weight shifts',
    how: ['Stand with your feet hip-width apart, a chair within reach.', 'Slowly move your weight onto one leg, then onto the other.', 'Keep both feet on the floor.'],
    watch: 'Put as much weight on the injured leg as is comfortable, with the knee straight.',
    kit: 'Chair for balance', mode: 'reps', sets: 1, reps: 10, sides: 'both', rest: 20, video: e3(556),
    props: [['floor']],
    poses: [98, 114].map((x) => ({ h: [x, 80], t: -90, hw: 7, kA: 1, kB: -1, A: [122, 154], B: [90, 154], fA: 18, fB: 146, ha: [x + 17, 78], hb: [x - 17, 78], ea: -1, eb: 1 })),
    beats: [{ to: 1, s: 1.5, say: 'Shift' }, { to: 1, s: 1.5, say: 'Hold' }, { to: 0, s: 1.5, say: 'Other side' }, { to: 0, s: 1.5, say: 'Hold' }],
  },
  quadiso: {
    name: 'Leg extension hold',
    how: ['Sit on a heavy chair and loop a belt around its back leg and your ankle.', 'Set the belt so your knee stays bent, foot a little in front of you.', 'Push your shin into the belt as if to straighten your knee, and hold.'],
    watch: 'Build up the push over a few seconds. Nothing should move. Push less if the front of your knee hurts.',
    kit: 'Heavy chair and a belt', mode: 'hold', sets: 3, hold: 30, sides: 'injured', rest: 40, video: e3(474),
    props: [['floor'], ['seat', 50, 116], ['strap', 52, 146, 130, 146]],
    poses: [
      { ...stand, h: [76, 106], t: -88, A: { a: 7, s: 68 }, B: [108, 154], fA: -14, ha: [82, 118] },
      { ...stand, h: [76, 106], t: -93, A: { a: 6, s: 66 }, B: [108, 154], fA: -20, ha: [82, 118] },
    ],
    beats: [{ to: 1, s: 1.8, say: 'Push' }, { to: 1, s: 2, say: 'Push' }, { to: 0, s: 1.8, say: 'Push' }],
  },
  hamslide: {
    name: 'Hamstring slide',
    how: ['Lie on your back, knees bent, heels on a towel on a smooth floor.', 'Lift your hips, then slide your heels away slowly.', 'Pull your heels back in and lower your hips.'],
    watch: 'Only slide as far as you can control. Too hard? Lower your hips before you pull back in.',
    kit: 'Towel on a smooth floor', mode: 'reps', sets: 2, reps: 8, sides: 'both', rest: 45,
    props: [['mat']],
    poses: [
      { ...back, A: [146, 154], B: [146, 154], fA: -14, fB: -14 },
      { ...back, h: [104, 128], t: 150, A: [146, 154], B: [146, 154], fA: -14, fB: -14, ha: [104, 156] },
      { ...back, h: [106, 136], t: 160, A: [174, 153], B: [174, 153], fA: -40, fB: -40, ha: [106, 156] },
    ],
    beats: [{ to: 1, s: 1.3, say: 'Lift' }, { to: 2, s: 2.5, say: 'Slide out' }, { to: 1, s: 1.8, say: 'Pull in' }, { to: 0, s: 1.2, say: 'Lower' }],
  },
  kickstand: {
    name: 'Kickstand deadlift',
    how: ['Stand on one leg with the other foot just behind you, resting on its toes.', 'Push your hips back and tip forward with a flat back.', 'Squeeze your bottom to stand up again.'],
    watch: 'Nearly all your weight stays on the front foot. The front knee stays slightly bent.',
    load: 'Hold one in each hand and let them slide down your thighs.',
    kit: 'None', mode: 'reps', sets: 2, reps: 8, sides: 'each', rest: 45, video: e3(743),
    props: [['floor']],
    poses: [
      { ...stand, B: [88, 149], fB: 40, ha: [111, 78] },
      { ...stand, h: [92, 83], t: -28, B: [88, 149], fB: 40, ha: [130, 106] },
    ],
    beats: [{ to: 1, s: 2.2, say: 'Tip' }, { to: 1, s: 0.6, say: 'Hold' }, { to: 0, s: 1.8, say: 'Stand' }],
  },
  legext: {
    name: 'Seated leg extension',
    how: ['Sit tall on a high chair with your thigh supported.', 'Straighten your knee as far as it goes.', 'Hold for a moment, then lower slowly.'],
    watch: 'If the front of your knee hurts, stop lower. Your own leg is enough weight until your physio says otherwise.',
    kit: 'High chair', mode: 'reps', sets: 3, reps: 10, sides: 'injured', rest: 40, video: e3(474),
    props: [['floor'], ['seat', 50, 116]],
    poses: [
      { ...stand, h: [76, 106], t: -88, A: { a: 7, s: 92 }, B: [114, 154], fA: 2, ha: [82, 118] },
      { ...stand, h: [76, 106], t: -92, A: { a: 5, s: 8 }, B: [114, 154], fA: -84, ha: [82, 118] },
    ],
    beats: [{ to: 1, s: 1.5, say: 'Straighten' }, { to: 1, s: 2, say: 'Hold' }, { to: 0, s: 2.5, say: 'Lower' }],
  },
  standquad: {
    name: 'Standing quad set',
    how: ['Stand with a small ball or cushion between the back of your knee and a wall.', 'Squeeze your thigh and press the knee straight into it.', 'Hold for 5 seconds, then relax.'],
    watch: 'Keep your heel down and stand tall.',
    kit: 'Ball or cushion', mode: 'reps', sets: 2, reps: 10, sides: 'injured', rest: 30, video: e3(410),
    props: [['floor'], ['wall', 82], ['ball', 93, 116, 9]],
    poses: [
      { ...stand, h: [104, 81], A: [107, 154], B: [107, 154] },
      { ...stand, h: [107, 76.5], A: [107, 154], B: [107, 154] },
    ],
    beats: [{ to: 1, s: 1, say: 'Press' }, { to: 1, s: 5, say: 'Hold' }, { to: 0, s: 1.5, say: 'Relax' }],
  },
  backwalk: {
    name: 'Backward walking',
    how: ['Clear a straight path, or use a corridor.', 'Walk backwards slowly with a hand on the wall, toes first, then heel.', 'Straighten your knee fully with each step.'],
    watch: 'Stop and turn around at the end, don\'t twist on your foot. Skip this one if your knee gives way.',
    kit: 'Clear corridor', mode: 'hold', sets: 1, hold: 180, sides: 'both', rest: 20, video: e3(586),
    props: [['floor']],
    poses: [
      { ...stand, h: [105, 80], A: [124, 154], B: [86, 152], fA: 0, fB: 18, ha: [92, 84], hb: [120, 82] },
      { ...stand, h: [105, 78], A: [104, 142], B: [105, 154], fA: 16, fB: 0, ha: [106, 82], hb: [106, 82] },
      { ...stand, h: [105, 80], A: [86, 152], B: [124, 154], fA: 18, fB: 0, ha: [120, 82], hb: [92, 84] },
      { ...stand, h: [105, 78], A: [105, 154], B: [104, 142], fA: 0, fB: 16, ha: [106, 82], hb: [106, 82] },
    ],
    beats: [1, 2, 3, 0].map((to) => ({ to, s: 0.45, say: 'Step back', linear: true })),
  },
  // A front plank rather than a side plank: a side plank loads the outer ligament of the lower knee.
  plank: {
    name: 'Plank',
    how: ['Lie face down, elbows under your shoulders.', 'Tuck your toes and lift your hips until your body makes a straight line.', 'Breathe and hold.'],
    watch: 'Keep your bottom level with your back. Too hard? Rest on your knees.',
    kit: 'None', mode: 'hold', sets: 2, hold: 20, sides: 'both', rest: 30,
    props: [['mat']],
    poses: [
      { h: [104, 136], t: 188, face: 100, A: [180, 147], B: [180, 147], fA: 62, fB: 62, ha: [48, 156], hb: [48, 156], ea: -1, eb: -1 },
      { h: [104, 138], t: 189, face: 100, A: [180, 147], B: [180, 147], fA: 62, fB: 62, ha: [48, 156], hb: [48, 156], ea: -1, eb: -1 },
    ],
    beats: [{ to: 1, s: 1.8, say: 'Breathe' }, { to: 0, s: 1.8, say: 'Breathe' }],
  },
  anklepump: {
    name: 'Ankle pumps',
    how: ['Lie with your legs straight.', 'Pull your toes up towards you, then point them away.', 'Keep a steady rhythm.'],
    watch: 'This keeps the blood moving. Do it often in the first days.',
    kit: 'None', mode: 'reps', sets: 1, reps: 20, sides: 'both', rest: 15,
    props: [['mat']],
    poses: [
      { ...back, A: [186, 152], B: [186, 152], fA: -42, fB: -42 },
      { ...back, A: [186, 152], B: [186, 152], fA: -112, fB: -112 },
    ],
    beats: [{ to: 1, s: 1, say: 'Pull up' }, { to: 0, s: 1, say: 'Point' }],
  },
  jump: {
    name: 'Jump and land',
    how: ['Stand with your feet hip-width apart.', 'Jump straight up.', 'Land softly on both feet, knees bent and in line with your toes.'],
    watch: 'A quiet landing is a good landing. Your physio should clear you first.',
    kit: 'None', mode: 'reps', sets: 2, reps: 8, sides: 'both', rest: 60, video: yt('DUPtaxTfHbw'), clearance: true,
    props: [['floor']],
    poses: [
      { ...stand },
      { ...stand, h: [90, 100], t: -58, ha: [84, 104] },
      { ...stand, h: [106, 62], A: [106, 139], B: [106, 139], fA: 50, fB: 50, ha: [128, 26] },
    ],
    beats: [{ to: 1, s: 1, say: 'Bend' }, { to: 2, s: 0.35, say: 'Jump' }, { to: 1, s: 0.4, say: 'Land softly' }, { to: 1, s: 1, say: 'Freeze' }, { to: 0, s: 1.2, say: 'Stand' }],
  },
  hop: {
    name: 'Single-leg hop',
    how: ['Stand on one leg with a soft knee.', 'Make a small hop straight up.', 'Land softly on the same leg, knee in line with your toes, and freeze.'],
    watch: 'Stay low and quiet. Your physio should clear you first.',
    kit: 'None', mode: 'reps', sets: 2, reps: 6, sides: 'each', rest: 60, video: yt('DUPtaxTfHbw'), clearance: true,
    props: [['floor']],
    poses: [
      { ...stand, B: { a: 60, s: 140 }, fB: 50, ha: [128, 72] },
      { ...stand, h: [94, 90], t: -66, B: { a: 60, s: 140 }, fB: 50, ha: [90, 92] },
      { ...stand, h: [106, 68], A: [106, 145], B: { a: 50, s: 130 }, fA: 45, fB: 40, ha: [136, 46] },
    ],
    beats: [{ to: 1, s: 1, say: 'Bend' }, { to: 2, s: 0.3, say: 'Hop' }, { to: 1, s: 0.35, say: 'Land softly' }, { to: 1, s: 1.2, say: 'Freeze' }, { to: 0, s: 1.2, say: 'Stand' }],
  },
};

// Not an exercise: the greeting and the end of a session.
export const CHEER = {
  view: '30 -10 180 178', props: [['floor']],
  poses: [[80, 154, 26, 86, 26], [77, 152, 7, 88, 7]].map(([y, ax, ay, bx, by]) => ({ h: [120, y], t: -90, hw: 7, kA: 1, kB: -1, A: [132, 154], B: [108, 154], fA: 18, fB: 146, ha: [ax, ay], hb: [bx, by], ea: -1, eb: 1 })),
  beats: [{ to: 1, s: 0.45 }, { to: 0, s: 0.45 }],
};

// One session a day: the daily list, plus the strength list on strength days.
// On the weekdays she picks, the day is split into two sessions (see sessionFor).
// `again` offers a second, light round, for the stages where a stiff knee needs moving more often.
// An entry is an exercise id, or [id, overrides].
// Levels 1 and 2 follow phase 1 of the E3 Rehab video, levels 3 and 4 its phase 2.
export const LEVELS = [
  {
    id: 'l1', name: '1', about: 'Settle the knee and get it moving',
    next: 'Move up when the swelling has settled, your knee goes fully straight and bends well, and these leave no extra pain the next day.',
    daily: ['kneepress', 'heelslide', 'innerrange', 'weightshift', 'heelprop'], strength: null, again: true,
  },
  {
    id: 'l2', name: '2', about: 'Switch the thigh back on',
    next: 'Move up when there is little swelling, you walk without a limp and you can do a straight leg raise without the knee bending.',
    daily: ['kneepress', 'heelslide', 'heelprop'],
    strength: ['march', 'legext', ['slr', { sets: 3 }], 'standquad', ['balance', { sets: 3 }], 'backwalk'],
  },
  {
    id: 'l3', name: '3', about: 'Start building strength',
    next: 'Move up when you finish every rep with good control and no extra pain or swelling the next day.',
    daily: ['kneepress', 'heelslide', 'balance'],
    strength: ['march', 'minisquat', 'kickstand', 'bridge', 'legext', 'hamcurl', 'sideleg', 'calfraise'],
  },
  {
    id: 'l4', name: '4', about: 'Load one leg at a time',
    next: 'This is the top level before surgery. Add your small weights when it gets easy.',
    daily: ['kneepress', 'heelslide', 'balance'],
    strength: ['march', 'lunge', 'deadlift1', 'quadiso', 'bridge1', 'hamslide', 'plank', 'calfraise1', 'clocksquat'],
  },
];

export const PREHAB_GOALS = [
  ['pre-straight', 'My knee goes fully straight, like the other one'],
  ['pre-bend', 'My knee bends as far as the other one'],
  ['pre-swell', 'There is little or no swelling'],
  ['pre-slr', 'I can do a straight leg raise without the knee bending'],
  ['pre-walk', 'I walk without a limp'],
  ['pre-strength', 'My thigh strength is around 90% of the other leg (ask your physio to test it)'],
];

// `from` is in weeks after surgery. The app picks the last phase that has started.
export const PHASES = [
  {
    id: 'w0', period: 0, from: 0, name: 'Weeks 0 to 2', about: 'Settle the knee and get it straight',
    daily: ['anklepump', 'kneepress', 'heelslide', 'slr', 'heelprop'], strength: null, again: true,
    goals: [
      ['w0-straight', 'My knee goes fully straight'],
      ['w0-90', 'My knee bends to 90 degrees by the end of week 1'],
      ['w0-quad', 'I can tighten my thigh and see the kneecap move'],
      ['w0-crutch', 'I walk without crutches by about week 2, when my physio agrees'],
    ],
  },
  {
    id: 'w2', period: 0, from: 2, name: 'Weeks 2 to 6', about: 'Walk well and switch the thigh back on',
    daily: ['kneepress', 'heelslide', ['slr', { sets: 2 }], 'balance'],
    strength: [['calfraise', { sets: 2 }], ['minisquat', { sets: 2 }]], again: true,
    goals: [
      ['w2-110', 'My knee bends past 110 degrees'],
      ['w2-slr', 'I can do a straight leg raise without the knee bending'],
      ['w2-stairs', 'I climb stairs one foot after the other'],
      ['w2-bend', 'My knee bends to within 10 degrees of the other one by about week 5'],
    ],
  },
  {
    id: 'w6', period: 0, from: 6, name: 'Weeks 6 to 12', about: 'Build a base of strength',
    daily: ['kneepress', 'heelslide', 'slr', 'balance'],
    strength: ['march', 'sitstand', ['stepup', { reps: 8 }], 'minisquat', ['calfraise', { reps: 15 }], ['clocksquat', { reps: 5 }]],
    goals: [
      ['w6-full', 'My knee moves like the other one'],
      ['w6-walk', 'I walk normally'],
      ['w6-swell', 'There is only a trace of swelling'],
      ['w6-80', 'My thigh strength is above 80% of the other leg (physio test)'],
    ],
  },
  {
    id: 'm3', period: 1, from: 13, name: 'Months 3 to 6', about: 'Get strong on one leg and start running',
    daily: ['heelslide', 'balance'],
    strength: ['march', 'lunge', 'stepup', 'bridge1', 'deadlift1', 'calfraise1', 'clocksquat'],
    goals: [
      ['m3-full', 'Full movement and no swelling'],
      ['m3-squat', 'I can do a controlled single-leg squat'],
      ['m3-bridge', '20 or more single-leg bridges, at least 85% of the other side'],
      ['m3-calf', '20 or more single-leg calf raises, at least 85% of the other side'],
      ['m3-balance', 'I balance on one leg for 43 seconds with my eyes open'],
      ['m3-run', 'My physio has cleared me to start running'],
    ],
  },
  {
    id: 'm6', period: 2, from: 26, name: 'Months 6 to 9', about: 'Jump, land and change direction',
    daily: ['heelslide', 'balance'],
    strength: ['march', 'sitstand1', 'stepup', 'deadlift1', 'crabwalk', 'calfraise1', 'jump', 'hop'],
    goals: [
      ['m6-hop', 'My hop tests are above 95% of the other side (physio test)'],
      ['m6-chair', '22 or more single-leg squats from a chair on both sides'],
      ['m6-agility', 'I have worked through an agility programme with my physio'],
      ['m6-turn', 'My physio has cleared me to twist and pivot'],
    ],
  },
  {
    id: 'm9', period: 3, from: 39, name: 'Months 9 to 12', about: 'Return to sport step by step',
    daily: ['balance', 'bridge1'],
    strength: ['march', 'sitstand1', 'lunge', 'deadlift1', 'crabwalk', 'calfraise1', 'jump', 'hop'],
    goals: [
      ['m9-nine', 'At least 9 months have passed since surgery'],
      ['m9-test', 'I have passed my return-to-sport tests'],
      ['m9-ready', 'I feel confident and want to play again'],
      ['m9-warm', 'I do a prevention warm-up before every training session and match'],
    ],
  },
];

export const PERIODS = ['0 to 3 months', '3 to 6 months', '6 to 9 months', '9 to 12 months'];

export const SURGEON_QUESTIONS = [
  'When could the surgery be, and what has to be ready before then?',
  'Are there exercises or movements I should avoid until then?',
  'Which graft do you suggest for me, and why?',
  'If the meniscus needs a repair, what changes in my rehab?',
  'Will I need a brace or crutches, and for how long?',
  'Should I change any of my regular medicines before surgery?',
  'When do I start physio afterwards, and with whom?',
  'When can I drive and go back to work?',
];

export const WARNINGS = {
  urgent: ['Chest pain, trouble breathing or coughing up blood'],
  sameDay: [
    'A hot, swollen or painful calf',
    'A knee that is locked and won\'t bend or straighten',
    'A knee that suddenly swells a lot, or that you can\'t put weight on',
    'A foot that is numb, tingling, weak, cold or pale',
    'Fever, or a hot, red knee',
    'After surgery: a wound that leaks, opens or gets redder',
  ],
  soon: ['A knee that keeps giving way, catching or swelling after exercise'],
};

export const SOURCES = [
  ['E3 Rehab, ACL rehab before surgery (video)', 'https://www.youtube.com/watch?v=SpXehhPPJbQ'],
  ['Royal United Hospitals Bath, prehab booklet and videos', 'https://www.ruh.nhs.uk/patients/patient_information/PHY034_ACL_prehab_booklet.pdf'],
  ['University Hospitals Plymouth, prehab leaflet', 'https://www.plymouthhospitals.nhs.uk/display-pil/pil-anterior-cruciate-ligament-reconstruction-prehabilitation-6900'],
  ['Leeds Teaching Hospitals, knee ligament surgery exercises', 'https://www.leedsth.nhs.uk/patients/staying-well/shape-up-for-surgery/your-surgery/knee-ligament-surgery/exercises/'],
  ['St George\'s Hospital, patient passport', 'https://www.stgeorges.nhs.uk/wp-content/uploads/2025/10/THE_ACL_01.pdf'],
  ['Clinical guideline with milestones after surgery (2012)', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC3576892'],
  ['Review of 36 prehab studies (2025)', 'https://pubmed.ncbi.nlm.nih.gov/40276858/'],
];
