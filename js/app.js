import { EXERCISES, LEVELS, PHASES, PERIODS, PREHAB_GOALS, SURGEON_QUESTIONS, WARNINGS, SOURCES } from './data.js';
import { figureSvg, drawFigure, poseAt } from './figure.js';
import * as core from './core.js';
import { play } from './player.js';

const KEY = 'kneework';
const $ = (sel, root = document) => root.querySelector(sel);
const view = $('#view'), nav = $('#nav'), sheet = $('#sheet');

let state = load();
const ui = { tab: 'today', section: 'prehab', period: 0, month: null, full: false };
let installEvent = null;

function load() {
  try { return core.merge(JSON.parse(localStorage.getItem(KEY))); } catch { return core.merge(null); }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { toast('This phone could not save. Free up some space and try again.'); }
}

const icons = {
  today: '<path d="M8 5l11 7-11 7z"/>',
  calendar: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>',
  plan: '<path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01"/>',
  settings: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
const SLOT = { am: 'Morning', pm: 'Evening' };
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const long = (d) => d.toLocaleDateString('en-IE', { weekday: 'long', day: 'numeric', month: 'long' });
const isDone = (date, slot) => Boolean(state.log[core.dayKey(date)]?.[slot]);
const marks = (date) => `<span class="marks"><i class="${isDone(date, 'am') ? 'on' : ''}"></i><i class="${isDone(date, 'pm') ? 'on' : ''}"></i></span>`;
const doneText = (date) => (isDone(date, 'am') && isDone(date, 'pm') ? 'both sessions done' : isDone(date, 'am') ? 'morning done' : isDone(date, 'pm') ? 'evening done' : 'nothing done');
const strengthDays = () => {
  const names = [1, 2, 3, 4, 5, 6, 0].filter((d) => state.set.days.includes(d)).map((d) => DAY[d]);
  return names.length ? names.join(', ') : 'no days chosen';
};

function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('on');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('on'), 3500);
}

const seg = (act, options, current, label) => `<div class="seg" role="group" aria-label="${label}" style="--n:${options.length};--i:${current}"><span class="slide"></span>${options
  .map((o, i) => `<button data-act="${act}" data-v="${i}" aria-pressed="${i === current}">${o}</button>`).join('')}</div>`;
const live = (ex) => figureSvg(ex, 0).replace('<svg ', `<svg data-live="${ex.id}" `);
const check = (id, text) => `<button class="check" data-act="goal" data-v="${id}" aria-pressed="${Boolean(state.goals[id])}"><span class="box">${svg('tick')}</span><span>${text}</span></button>`;

// ---------- Today ----------
function todayView() {
  const now = new Date();
  const where = core.stageOn(state, now);
  // Before 14:00 offer the morning session, after that the evening one. A missed morning stays available in the list below.
  const early = now.getHours() < 14;
  const slot = early && !isDone(now, 'am') ? 'am' : !isDone(now, 'pm') ? 'pm' : null;
  const head = `<div class="top"><h2>${long(now)}</h2><button class="icon" data-act="settings" aria-label="Settings">${svg('settings')}</button></div>`;
  let panel;

  if (where.stage === 'waiting') {
    panel = `<div class="now"><h1>Rest first, then rehab</h1><p>You entered ${long(core.fromKey(state.set.surgery))} ${state.set.surgery.slice(0, 4)} as your surgery date, ${where.since} day${where.since === 1 ? '' : 's'} ago. The rehab plan follows that date, so check it's right.</p><p>Start when your surgeon or physio says you can, because the graft and any meniscus repair change what is safe.</p>
      <button class="tape" data-act="cleared">They cleared me to start</button><button class="link" data-act="see-rehab">See the rehab plan</button></div>`;
  } else if (!slot) {
    const demo = core.entryOf('bridge');
    panel = `<div class="now">${live(demo)}<h1>${isDone(now, 'am') ? 'Both sessions done' : 'Evening session done'}</h1><p>That's it for today. Let the knee rest.</p></div>`;
  } else {
    const worse = core.lastFeel(state, now) === 'worse';
    const easy = worse && !ui.full;
    const s = core.sessionFor(state, now, slot, easy);
    const count = s.list.length;
    const lead = s.list.find((ex) => ex.id !== 'bike' && ex.id !== 'kneepress') ?? s.list[0];
    panel = count
      ? `<div class="now">${live(lead)}
        <h1>${SLOT[slot]} ${s.kind === 'strength' ? 'strength session' : 'session'}</h1>
        <p>${count} exercise${count > 1 ? 's' : ''}, about ${core.minutes(s.list, state.set.side)} minutes</p>
        ${easy ? '<div class="note">Your knee felt worse last time, so this one is short and light. If it is still sore or swollen tomorrow, rest it and call your physio.</div>' : ''}
        <button class="tape" data-act="start" data-v="${slot}" data-easy="${easy ? 1 : ''}">Start</button>
        ${easy ? '<button class="link" data-act="full">Do the normal session instead</button>' : ''}</div>`
      : `<div class="now"><h1>No exercises switched on</h1><p>Turn some back on in your plan.</p><button class="tape" data-act="tab" data-v="plan">Open the plan</button></div>`;
  }

  const slots = where.stage === 'waiting' ? '' : `<div class="slots">${['am', 'pm'].map((k) => {
    const done = isDone(now, k);
    return `<button class="slot ${done ? 'done' : ''}" data-act="${done ? 'day' : 'start'}" data-v="${done ? core.dayKey(now) : k}">
      <span><b>${SLOT[k]}</b></span><span class="state">${done ? 'Done' : 'Start'}</span></button>`;
  }).join('')}</div>`;

  const week = core.weekOf(now);
  const past = week.filter((d) => d <= now);
  const total = past.reduce((sum, d) => sum + isDone(d, 'am') + isDone(d, 'pm'), 0);
  const strip = `<div class="week">${week.map((d) => `<button class="day ${core.dayKey(d) === core.dayKey(now) ? 'today' : ''}" data-act="day" data-v="${core.dayKey(d)}" aria-label="${long(d)}, ${doneText(d)}">${DAY[d.getDay()]}${marks(d)}</button>`).join('')}</div>
    <p class="tally muted small">${total ? `${total} session${total > 1 ? 's' : ''} done this week.` : 'Your week fills in as you finish sessions.'}${where.until ? ` ${where.until} day${where.until > 1 ? 's' : ''} until surgery.` : ''}</p>`;
  const install = installEvent ? `<div class="install"><p>Keep Kneework on your home screen. It works offline too.</p><button class="plain" data-act="install">Install</button></div>` : '';
  return head + panel + slots + strip + install;
}

// ---------- Calendar ----------
function calendarView() {
  const now = new Date();
  ui.month ??= [now.getFullYear(), now.getMonth()];
  const [y, m] = ui.month;
  const cells = core.monthGrid(y, m);
  const days = cells.filter(Boolean);
  const active = days.filter((d) => isDone(d, 'am') || isDone(d, 'pm')).length;
  const title = new Date(y, m, 1).toLocaleDateString('en-IE', { month: 'long', year: 'numeric' });
  return `<div class="month"><button class="icon" data-act="month" data-v="-1" aria-label="Previous month">${svg('left')}</button><h1>${title}</h1><button class="icon" data-act="month" data-v="1" aria-label="Next month">${svg('right')}</button></div>
    <div class="grid" id="grid">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<span class="head">${DAY[d]}</span>`).join('')}
    ${cells.map((d) => (d ? `<button class="day ${core.dayKey(d) === core.dayKey(now) ? 'today' : d > now ? 'future' : ''}" data-act="day" data-v="${core.dayKey(d)}" aria-label="${long(d)}, ${doneText(d)}">${d.getDate()}${marks(d)}</button>` : '<span></span>')).join('')}</div>
    <div class="legend"><span class="marks"><i></i><i></i></span><p class="muted small">Top is the morning, bottom is the evening. Tap a day to change it.</p></div>
    <p class="muted" style="margin-top:.75rem">${active ? `You exercised on ${active} day${active > 1 ? 's' : ''} this month.` : 'No sessions this month yet.'}</p>`;
}

function daySheet(key) {
  const date = core.fromKey(key);
  const future = date > new Date();
  const feel = { good: 'Knee felt fine', sore: 'A bit sore', worse: 'Worse than usual' };
  openSheet(long(date), future ? '<p>This day hasn\'t happened yet.</p>' : `<p class="muted">Did a session without the app? Tick it here.</p>${['am', 'pm'].map((s) => {
    const e = state.log[key]?.[s];
    return `<button class="check" data-act="mark" data-v="${key}" data-slot="${s}" aria-pressed="${Boolean(e)}"><span class="box">${svg('tick')}</span><span><b>${SLOT[s]}</b>${e?.feel && feel[e.feel] ? `<br><span class="muted small">${feel[e.feel]}</span>` : ''}</span></button>`;
  }).join('')}`);
}

// ---------- Plan ----------
const exRow = (item) => {
  const ex = core.entryOf(item), off = state.off[ex.id];
  return `<button class="row ${off ? 'off' : ''}" data-act="exercise" data-v="${ex.id}">${figureSvg(ex, ex.beats[0].s)}<span><b>${ex.name}</b><span class="muted small">${core.dose(ex)}</span></span><span class="tag">${off ? 'Off' : ''}</span></button>`;
};
const lists = (plan) => `<section><h2>${plan.strength ? 'Every day' : 'Morning and evening'}</h2>${plan.strength ? '<p class="muted small">Mornings, and evenings without strength</p>' : ''}${plan.daily.map(exRow).join('')}</section>
  ${plan.strength ? `<section><h2>Strength evenings</h2><p class="muted small">${strengthDays()}. Change the days in settings.</p>${plan.strength.map(exRow).join('')}</section>` : ''}`;

function planView() {
  const rehab = ui.section === 'rehab';
  return `<div class="top"><h1>Your plan</h1><button class="icon" data-act="settings" aria-label="Settings">${svg('settings')}</button></div>
    ${seg('section', ['Prehab', 'Rehab'], rehab ? 1 : 0, 'Before or after surgery')}${rehab ? rehabView() : prehabView()}`;
}

function prehabView() {
  const level = LEVELS[state.set.level];
  return `<h2>Your level</h2>${seg('level', LEVELS.map((l) => l.name), state.set.level, 'Level')}
    <p><b>${level.about}.</b> ${level.next}</p>${lists(level)}
    <section><h2>Goals before surgery</h2>${PREHAB_GOALS.map(([id, t]) => check(id, t)).join('')}</section>
    <section>${surgeryField()}<details><summary>Questions for your surgeon</summary><ul>${SURGEON_QUESTIONS.map((q) => `<li>${q}</li>`).join('')}</ul></details>${warnings()}</section>`;
}

const surgeryField = () => `<label class="field"><span><b>Surgery date</b><br><span class="muted small">Leave empty until you know it</span></span><input type="date" id="surgery" value="${state.set.surgery ?? ''}"></label>`;
const warnings = () => `<details><summary>When to stop and get help</summary><p><b>Call 112 or 999 now</b></p><ul>${WARNINGS.urgent.map((w) => `<li>${w}</li>`).join('')}</ul><p><b>Contact your doctor or hospital the same day</b></p><ul>${WARNINGS.sameDay.map((w) => `<li>${w}</li>`).join('')}</ul><p><b>Tell your physio before the next session</b></p><ul>${WARNINGS.soon.map((w) => `<li>${w}</li>`).join('')}</ul></details>`;

function rehabView() {
  const here = core.stageOn(state, new Date());
  const current = here.stage === 'prehab' ? null : here.plan.id;
  return `<div class="advice"><p>This is a guide, not a prescription. Your surgeon and physio set the real pace, and milestones matter more than dates.</p></div>
    ${surgeryField()}
    ${state.set.surgery ? `<button class="check" data-act="toggle-cleared" aria-pressed="${state.set.cleared}"><span class="box">${svg('tick')}</span><span>My surgeon or physio has checked this plan and cleared me to start it</span></button>` : ''}
    ${seg('period', PERIODS.map((p) => p.replace(' months', '').replace(' to ', '–')), ui.period, 'Months after surgery')}
    <h2>${PERIODS[ui.period]}</h2>
    ${PHASES.filter((p) => p.period === ui.period).map((p) => `<section>${p.id === current ? '<span class="here">You are here</span>' : ''}<h2>${p.name}</h2><p class="muted">${p.about}</p>
      <h3 style="margin-top:1rem">Milestones</h3>${p.goals.map(([id, t]) => check(id, t)).join('')}
      <details ${p.id === current ? 'open' : ''}><summary>Exercises</summary>${lists(p)}</details></section>`).join('')}
    <section>${warnings()}</section>`;
}

function exerciseSheet(id) {
  const ex = core.entryOf(id);
  openSheet(ex.name, `<div class="stagebox">${live(ex)}</div><ol class="how">${ex.how.map((h) => `<li>${h}</li>`).join('')}</ol>
    <p>${ex.watch}</p><p class="muted" style="margin-top:.75rem">You need: ${ex.kit.toLowerCase()}</p>
    <button class="toggle" role="switch" data-act="include" data-v="${id}" aria-checked="${!state.off[id]}"><span><b>In my sessions</b>${ex.clearance ? '<br><span class="muted small">Turn on only when your physio agrees</span>' : ''}</span><span class="switch"></span></button>
    <div class="stack"><button class="tape" data-act="try" data-v="${id}">Try it now</button>
    ${ex.video ? `<a class="plain" href="${ex.video.url}" target="_blank" rel="noopener">Watch it in the ${ex.video.by} video</a>` : ''}</div>`);
}

// ---------- Settings ----------
function settingsSheet() {
  const s = state.set;
  const toggle = (k, label) => `<button class="toggle" role="switch" data-act="opt" data-v="${k}" aria-checked="${s[k]}"><b>${label}</b><span class="switch"></span></button>`;
  openSheet('Settings', `<h3>Injured knee</h3>${seg('side', ['Left', 'Right'], s.side === 'right' ? 1 : 0, 'Injured knee')}
    <h3>Strength evenings</h3><p class="muted small">Three a week, with a day off in between.</p><div class="days">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button data-act="weekday" data-v="${d}" aria-pressed="${s.days.includes(d)}">${DAY[d]}</button>`).join('')}</div>
    <section><h2>Daily reminders</h2><p class="muted small">Pick a time and add it to Google Calendar, then press Save there. To move a reminder later, edit it in Google Calendar.</p>
    ${['am', 'pm'].map((k) => `<div class="field"><label><b>${SLOT[k]}</b><br><input type="time" id="time-${k}" data-time="${k}" value="${s[k]}"></label><button class="plain" data-act="remind" data-v="${k}">Add reminder</button></div>`).join('')}</section>
    <section><h2>During sessions</h2>${toggle('voice', 'Voice')}${toggle('sound', 'Beeps and vibration')}</section>
    <section><h2>Your data</h2><p class="muted small">Everything stays on this phone. Save a backup before you change phone or clear Chrome.</p><div class="stack"><button class="plain" data-act="backup">Save a backup</button><button class="plain" data-act="restore">Restore a backup</button></div></section>
    <section><h2>About</h2><p class="small">Kneework is a tracker, not medical advice. The plan follows the E3 Rehab video, hospital leaflets and published guidelines. Show it to your physio or surgeon before you rely on it.</p>
    <details><summary>Sources</summary><ul>${SOURCES.map(([t, u]) => `<li><a href="${u}" target="_blank" rel="noopener">${t}</a></li>`).join('')}</ul></details>${warnings()}</section>`);
}

function backup() {
  const url = URL.createObjectURL(new Blob([JSON.stringify(state)], { type: 'application/json' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: `kneework-${core.dayKey(new Date())}.json` });
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1e4);
  toast('Backup saved to your downloads');
}
function restore() {
  const input = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
  input.onchange = async () => {
    try {
      const next = core.readBackup(await input.files[0].text());
      if (!confirm('Replace everything on this phone with this backup?')) return;
      state = next; save(); sheet.close(); render(); toast('Backup restored');
    } catch { toast('That file is not a Kneework backup. Pick the .json file you saved.'); }
  };
  input.click();
}

// ---------- Shell ----------
function openSheet(title, body) {
  sheet.innerHTML = `<div class="top"><h2 id="sheet-title">${title}</h2><button class="icon" data-act="close" aria-label="Close">${svg('close')}</button></div>${body}`;
  if (!sheet.open) sheet.showModal();
  sheet.scrollTop = 0;
}

function welcomeView() {
  if (ui.knee) return `<div class="welcome"><h1>How is your ${ui.knee} knee today?</h1><p class="muted">This picks your starting level. You can change it any time in your plan.</p>
    <div class="stack"><button class="plain choice" data-act="start-level" data-v="0"><b>Stiff</b><br>It doesn't fully straighten or bend yet</button>
    <button class="plain choice" data-act="start-level" data-v="1"><b>Moving well</b><br>It straightens and bends, but the leg feels weak</button>
    <button class="plain choice" data-act="start-level" data-v="2"><b>Getting stronger</b><br>I walk normally and my physio has me on strength work</button></div></div>`;
  return `<div class="welcome"><div class="stagebox">${live(core.entryOf('slr'))}</div><h1>Which knee is injured?</h1>
    <p class="muted">The pink tape shows the knee you're working on. Check the exercises with your physio or surgeon before you start.</p>
    <div class="pick"><button class="tape" data-act="knee" data-v="left">Left</button><button class="tape" data-act="knee" data-v="right">Right</button></div></div>`;
}

const TABS = [['today', 'Today'], ['calendar', 'Calendar'], ['plan', 'Plan']];
function render({ top = false } = {}) {
  const ready = Boolean(state.set.side);
  nav.hidden = !ready;
  view.innerHTML = !ready ? welcomeView() : ui.tab === 'today' ? todayView() : ui.tab === 'calendar' ? calendarView() : planView();
  if (!nav.firstChild) nav.innerHTML = `<span class="slide"></span>${TABS.map(([id, t]) => `<button data-act="tab" data-v="${id}">${svg(id)}${t}</button>`).join('')}`;
  TABS.forEach(([id], i) => {
    const b = nav.querySelector(`[data-v="${id}"]`);
    if (id === ui.tab) { b.setAttribute('aria-current', 'page'); $('.slide', nav).style.transform = `translateX(${i * 100}%)`; } else b.removeAttribute('aria-current');
  });
  if (top) { scrollTo(0, 0); view.focus({ preventScroll: true }); }
}

// Rebuilds the screen but lets a segmented control glide from its old position.
function renderSeg(act, from, draw = render) {
  draw();
  const el = document.querySelector(`.seg:has([data-act="${act}"])`);
  if (!el) return;
  const to = el.style.getPropertyValue('--i');
  el.style.setProperty('--i', from);
  el.getBoundingClientRect();
  el.style.setProperty('--i', to);
  el.querySelector('[aria-pressed="true"]')?.focus({ preventScroll: true });
}

function startSession(slot, easy) {
  const s = core.sessionFor(state, new Date(), slot, easy);
  if (!s.list.length) return;
  const key = core.dayKey(new Date());
  play({
    list: s.list, side: state.set.side, options: state.set, logged: true,
    onOption: (k, v) => { state.set[k] = v; save(); },
    onDone: (feel) => {
      (state.log[key] ??= {})[slot] = { at: new Date().toISOString(), kind: s.kind, feel: feel ?? null };
      if (feel) ui.full = false;
      save();
    },
    onClose: () => render({ top: true }),
  });
}

const actions = {
  tab(v) { ui.tab = v; if (v === 'calendar') ui.month = null; render({ top: true }); },
  knee(v) { ui.knee = v; render({ top: true }); },
  'start-level'(v) { state.set.side = ui.knee; state.set.level = Number(v); save(); navigator.storage?.persist?.(); render({ top: true }); },
  start(v, el) { startSession(v, el.dataset.easy === '1' || (el.classList.contains('slot') && core.lastFeel(state, new Date()) === 'worse' && !ui.full)); },
  full() { ui.full = true; render(); },
  cleared() { state.set.cleared = true; save(); render({ top: true }); },
  'toggle-cleared'() { state.set.cleared = !state.set.cleared; save(); render(); },
  'see-rehab'() { ui.section = 'rehab'; ui.period = core.stageOn(state, new Date()).plan.period ?? 0; ui.tab = 'plan'; render({ top: true }); },
  day: daySheet,
  mark(key, el) {
    const slot = el.dataset.slot, day = (state.log[key] ??= {});
    if (day[slot]) { delete day[slot]; el.querySelector('.small')?.remove(); } else day[slot] = { at: null, kind: 'manual', feel: null };
    if (!Object.keys(day).length) delete state.log[key];
    save(); el.setAttribute('aria-pressed', Boolean(state.log[key]?.[slot])); render();
  },
  month(v) {
    const d = new Date(ui.month[0], ui.month[1] + Number(v), 1);
    ui.month = [d.getFullYear(), d.getMonth()];
    render();
    if (!reduced.matches) $('#grid').animate([{ transform: `translateX(${v * 24}px)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 250, easing: 'ease-out' });
    view.querySelector(`[data-act="month"][data-v="${v}"]`).focus();
  },
  section(v) {
    const from = ui.section === 'rehab' ? 1 : 0;
    ui.section = v === '1' ? 'rehab' : 'prehab';
    const here = core.stageOn(state, new Date());
    if (v === '1' && here.stage !== 'prehab') ui.period = here.plan.period;
    renderSeg('section', from);
  },
  level(v) { const from = state.set.level; state.set.level = Number(v); save(); renderSeg('level', from); },
  period(v) { const from = ui.period; ui.period = Number(v); renderSeg('period', from); },
  side(v) { const from = state.set.side === 'right' ? 1 : 0; state.set.side = v === '1' ? 'right' : 'left'; save(); const y = sheet.scrollTop; renderSeg('side', from, settingsSheet); sheet.scrollTop = y; },
  goal(v, el) {
    if (state.goals[v]) delete state.goals[v]; else state.goals[v] = core.dayKey(new Date());
    save(); el.setAttribute('aria-pressed', Boolean(state.goals[v]));
  },
  exercise: exerciseSheet,
  include(v, el) { state.off[v] = !state.off[v]; save(); el.setAttribute('aria-checked', !state.off[v]); render(); },
  try(v) { sheet.close(); play({ list: [{ ...core.entryOf(v), sets: 1 }], side: state.set.side, options: state.set, logged: false, onOption: (k, o) => { state.set[k] = o; save(); }, onDone() {}, onClose: () => render() }); },
  settings: settingsSheet,
  opt(v, el) { state.set[v] = !state.set[v]; save(); el.setAttribute('aria-checked', state.set[v]); },
  weekday(v, el) {
    const d = Number(v), days = state.set.days;
    state.set.days = days.includes(d) ? days.filter((x) => x !== d) : [...days, d];
    save(); el.setAttribute('aria-pressed', state.set.days.includes(d)); render();
  },
  remind(v) { window.open(core.calendarLink(v, state.set[v], new Date(), location.href.split(/[?#]/)[0]), '_blank', 'noopener'); },
  backup, restore,
  close() { sheet.close(); },
  async install() { const e = installEvent; installEvent = null; await e?.prompt(); render(); },
};

document.addEventListener('click', (e) => {
  if (e.target === sheet) return sheet.close();
  const el = e.target.closest('[data-act]');
  if (el && !el.closest('#player')) actions[el.dataset.act]?.(el.dataset.v, el);
});
document.addEventListener('change', (e) => {
  if (e.target.id === 'surgery') {
    state.set.surgery = e.target.value || null;
    state.set.cleared = false;
    save(); render();
    toast(state.set.surgery ? 'Surgery date saved' : 'Surgery date removed');
  }
  if (e.target.dataset.time && e.target.value) { state.set[e.target.dataset.time] = e.target.value; save(); }
});

// One loop animates every figure marked as live.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let last = 0;
function tick(ms) {
  if (ms - last > 32) {
    last = ms;
    for (const el of document.querySelectorAll('[data-live]')) {
      if (reduced.matches && !el.closest('#sheet')) continue;
      const ex = EXERCISES[el.dataset.live];
      el.innerHTML = drawFigure(ex, poseAt(ex, ms / 1000).pose);
    }
  }
  requestAnimationFrame(tick);
}
requestAnimationFrame(tick);

// A new day may have started while the app was in the background.
let shown = core.dayKey(new Date());
document.addEventListener('visibilitychange', () => {
  const key = core.dayKey(new Date());
  if (!document.hidden && key !== shown) { shown = key; ui.full = false; if (!$('#player').open) render(); }
});
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; if (ui.tab === 'today' && !$('#player').open) render(); });
addEventListener('appinstalled', () => { installEvent = null; render(); });
if ('serviceWorker' in navigator && !['localhost', '127.0.0.1'].includes(location.hostname)) navigator.serviceWorker.register('sw.js');

render();
