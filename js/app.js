import { EXERCISES, CHEER, LEVELS, PHASES, PERIODS, PREHAB_GOALS, SURGEON_QUESTIONS, WARNINGS, SOURCES } from './data.js';
import { figureSvg, drawFigure, poseAt } from './figure.js';
import * as core from './core.js';
import { englishVoice, play } from './player.js';

const KEY = 'kneework';
const $ = (sel, root = document) => root.querySelector(sel);
const view = $('#view'), nav = $('#nav'), sheet = $('#sheet');

let state = load();
const HELLO = 'kneework-hello';
const greeted = () => { try { return localStorage.getItem(HELLO) === core.dayKey(new Date()); } catch { return true; } };
const ui = { tab: 'today', hello: !greeted(), section: 'prehab', period: 0, month: null, full: false };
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
  left: '<path d="M15 5l-7 7 7 7"/>', right: '<path d="M9 5l7 7-7 7"/>', down: '<path d="M5 9l7 7 7-7"/>', tick: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', close: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const svg = (name) => `<svg viewBox="0 0 24 24" aria-hidden="true">${icons[name]}</svg>`;
const DAY = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const long = (d) => d.toLocaleDateString('en-IE', { weekday: 'long', day: 'numeric', month: 'long' });
const isDone = (date) => Boolean(core.entryOn(state.log, date));
const mark = (date) => `<i class="mark ${core.isHalf(state.log, date) ? 'half' : isDone(date) ? 'on' : ''}">${isDone(date) && !core.isHalf(state.log, date) ? svg('tick') : ''}</i>`;
const doneText = (date) => (core.isHalf(state.log, date) ? 'one of two sessions done' : isDone(date) ? 'done' : 'no session');
const sessionName = (s, part) => (part === 1 ? 'First session' : part === 2 ? 'Second session' : s.kind === 'strength' ? 'Strength day' : 'Today\'s session');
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
  const where = core.stageOn(state, now), part = core.partDue(state, now);
  const head = `<div class="top"><h2>${long(now)}</h2><button class="icon" data-act="settings" aria-label="Settings">${svg('settings')}</button></div>`;
  let panel;

  if (where.stage === 'waiting') {
    panel = `<div class="now"><h1>Rest first, then rehab</h1><p>You entered ${long(core.fromKey(state.set.surgery))} ${state.set.surgery.slice(0, 4)} as your surgery date, ${where.since} day${where.since === 1 ? '' : 's'} ago. The rehab plan follows that date, so check it's right.</p><p>Start when your surgeon or physio says you can, because the graft and any meniscus repair change what is safe.</p>
      <button class="tape" data-act="cleared">They cleared me to start</button><button class="link" data-act="see-rehab">See the rehab plan</button></div>`;
  } else if (part === null) {
    panel = `<div class="now"><svg class="figure" data-live="cheer" viewBox="${CHEER.view}" aria-hidden="true"></svg><h1>Done for today</h1><p>${where.plan.again ? 'If your knee feels stiff later, a light round helps.' : 'Let the knee rest. See you tomorrow.'}</p>
      ${where.plan.again ? '<button class="plain wide" data-act="again">Do a light round</button>' : ''}</div>`;
  } else {
    const worse = core.lastFeel(state, now) === 'worse';
    const easy = worse && !ui.full;
    const s = core.sessionFor(state, now, easy, part);
    const count = s.list.length;
    // A standing exercise fills the panel better than a lying one.
    const lead = s.list.find((ex) => ex.id !== 'march' && ex.props[0][0] !== 'mat') ?? s.list.find((ex) => ex.id !== 'kneepress') ?? s.list[0];
    panel = count
      ? `<div class="now">${lead.props[0][0] === 'mat' ? live(lead) : live({ ...lead, view: CHEER.view })}
        <h1>${sessionName(s, part)}</h1>
        <p>${part === 2 ? 'First one done. ' : ''}${count} exercise${count > 1 ? 's' : ''}, about ${core.minutes(s.list, state.set.side)} minutes</p>
        ${easy ? '<div class="note">Your knee felt worse last time, so this one is short and light. If it is still sore or swollen tomorrow, rest it and call your physio.</div>' : ''}
        <button class="tape" data-act="start" data-easy="${easy ? 1 : ''}">Start</button>
        ${easy ? '<button class="link" data-act="full">Do the normal session instead</button>' : ''}</div>`
      : `<div class="now"><h1>No exercises switched on</h1><p>Turn some back on in your plan.</p><button class="tape" data-act="tab" data-v="plan">Open the plan</button></div>`;
  }

  const week = core.weekOf(now);
  const total = core.weekDone(state.log, now);
  const strip = `<div class="week">${week.map((d) => `<button class="day ${core.dayKey(d) === core.dayKey(now) ? 'today' : ''}" data-act="day" data-v="${core.dayKey(d)}" aria-label="${long(d)}, ${doneText(d)}">${DAY[d.getDay()]}${mark(d)}</button>`).join('')}</div>
    <p class="tally muted small">${total ? `${total} day${total > 1 ? 's' : ''} done this week.` : 'Your week fills in as you finish sessions.'}${where.until ? ` ${where.until} day${where.until > 1 ? 's' : ''} until surgery.` : ''}</p>`;
  return head + panel + strip;
}

const installRow = () => (installEvent ? '<div class="install"><p>Keep Kneework on your home screen. It works offline too.</p><button class="plain" data-act="install">Install</button></div>' : '');

// First opening of the day.
function helloView() {
  const g = core.greeting(state, new Date());
  return `<div class="hello"><svg class="figure" data-live="cheer" viewBox="${CHEER.view}" aria-hidden="true"></svg><h1>${g.title}</h1><p class="saying">${g.saying}</p><p>${g.fact}</p>
    <button class="tape" data-act="hello">Let's go</button></div>`;
}

// What is coming, before anything starts to count.
function readySheet(easy, again = false) {
  const now = new Date(), part = again ? 0 : core.partDue(state, now), s = core.sessionFor(state, now, easy, part);
  if (!s.list.length) return;
  const kit = [...new Set(s.list.map((ex) => ex.kit).filter((k) => k !== 'None'))];
  openSheet(again ? 'A light round' : sessionName(s, part), `<p>${s.list.length} exercise${s.list.length > 1 ? 's' : ''}, about ${core.minutes(s.list, state.set.side)} minutes. ${kit.length ? 'Have these ready:' : 'You need nothing but some space.'}</p>
    ${kit.length ? `<ul class="kit">${kit.map((k) => `<li>${k}</li>`).join('')}</ul>` : ''}
    <div class="todo">${s.list.map((ex) => `<div class="row">${figureSvg(ex, ex.beats[0].s)}<span><b>${ex.name}</b><span class="muted small">${core.dose(ex)}</span></span></div>`).join('')}</div>`,
    `<button class="tape" data-act="begin" data-easy="${easy ? 1 : ''}" data-again="${again ? 1 : ''}">Start now</button>`);
}

// ---------- Calendar ----------
function calendarView() {
  const now = new Date();
  ui.month ??= [now.getFullYear(), now.getMonth()];
  const [y, m] = ui.month;
  const cells = core.monthGrid(y, m);
  const days = cells.filter(Boolean);
  const active = days.filter(isDone).length;
  const title = new Date(y, m, 1).toLocaleDateString('en-IE', { month: 'long', year: 'numeric' });
  return `<div class="month"><button class="icon" data-act="month" data-v="-1" aria-label="Previous month">${svg('left')}</button><h1>${title}</h1><button class="icon" data-act="month" data-v="1" aria-label="Next month">${svg('right')}</button></div>
    <div class="grid" id="grid">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<span class="head">${DAY[d]}</span>`).join('')}
    ${cells.map((d) => (d ? `<button class="day ${core.dayKey(d) === core.dayKey(now) ? 'today' : d > now ? 'future' : ''}" data-act="day" data-v="${core.dayKey(d)}" aria-label="${long(d)}, ${doneText(d)}">${d.getDate()}${mark(d)}</button>` : '<span></span>')).join('')}</div>
    <p class="muted" style="margin-top:.75rem">${active ? `You exercised on ${active} day${active > 1 ? 's' : ''} this month.` : 'No sessions this month yet.'} Tap a day to change it.</p>`;
}

function daySheet(key) {
  const date = core.fromKey(key);
  const future = date > new Date();
  const feel = { good: 'Knee felt fine', sore: 'A bit sore', worse: 'Worse than usual' };
  const day = state.log[key], first = day && (day.day ?? day.pm ?? day.am), two = core.isDouble(state, date) || day?.of === 2;
  const box = (part, e, label) => `<button class="check" data-act="mark" data-v="${key}" data-part="${part}" aria-pressed="${Boolean(e)}"><span class="box">${svg('tick')}</span><span><b>${label}</b>${feel[e?.feel] ? `<br><span class="muted small">${feel[e.feel]}</span>` : ''}</span></button>`;
  const weekday = date.toLocaleDateString('en-IE', { weekday: 'long' });
  openSheet(long(date), `${future ? '' : `<p class="muted">Did your exercises without the app? Tick it here.</p>${two ? box(1, first, 'First session done') + box(2, day?.two, 'Second session done') : box(0, first, 'Session done')}`}
    <button class="toggle" role="switch" data-act="double" data-v="${key}" aria-checked="${core.isDouble(state, date)}"><span><b>Two sessions every ${weekday}</b><br><span class="muted small">${state.set.days.includes(date.getDay()) ? 'Everyday exercises first, strength later' : 'The everyday exercises, twice'}</span></span><span class="switch"></span></button>`);
}

// ---------- Plan ----------
const exRow = (item) => {
  const ex = core.entryOf(item), off = state.off[ex.id];
  return `<button class="row ${off ? 'off' : ''}" data-act="exercise" data-v="${ex.id}">${figureSvg(ex, ex.beats[0].s)}<span><b>${ex.name}</b><span class="muted small">${core.dose(ex)}</span></span><span class="tag">${off ? 'Off' : ''}</span></button>`;
};
const lists = (plan) => `<section><h2>Every day</h2>${plan.daily.map(exRow).join('')}</section>
  ${plan.strength ? `<section><h2>Added on strength days</h2><p class="muted small">${strengthDays()}. Change the days in settings.</p>${plan.strength.map(exRow).join('')}</section>` : ''}`;

function planView() {
  const rehab = ui.section === 'rehab';
  return `<div class="top"><h1>Your plan</h1><button class="icon" data-act="settings" aria-label="Settings">${svg('settings')}</button></div>
    ${seg('section', ['Prehab', 'Rehab'], rehab ? 1 : 0, 'Before or after surgery')}${rehab ? rehabView() : prehabView()}`;
}

function prehabView() {
  const levels = LEVELS.map((l, i) => {
    const mine = i === state.set.level, ids = new Set([...l.daily, ...(l.strength ?? [])].map((x) => core.entryOf(x).id));
    return `<details class="level" data-k="${l.id}"><summary><span>${mine ? '<span class="here">Your level</span><br>' : ''}<b>Level ${l.name}: ${l.about}</b><br><span class="muted small">${ids.size} exercises</span></span>${svg('down')}</summary>
      ${mine ? '' : `<button class="plain wide" data-act="level" data-v="${i}">Make this my level</button>`}<p class="advice">${l.next}</p>${lists(l)}</details>`;
  }).join('');
  return `<h2>4 levels before surgery</h2><p class="muted">Each level has its own exercises. Tap a level to see them. Your sessions follow the level you choose.</p>${levels}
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
    <p>${ex.watch}</p>${ex.load ? `<p class="advice"><b>With your small weights</b><br>${ex.load} Add them once every rep is easy and your knee is calm the next day.</p>` : ''}<p class="muted" style="margin-top:.75rem">You need: ${ex.kit.toLowerCase()}</p>
    <button class="toggle" role="switch" data-act="include" data-v="${id}" aria-checked="${!state.off[id]}"><span><b>In my sessions</b>${ex.clearance ? '<br><span class="muted small">Turn on only when your physio agrees</span>' : ''}</span><span class="switch"></span></button>
    <div class="stack"><button class="tape" data-act="try" data-v="${id}">Try it now</button>
    ${ex.video ? `<a class="plain" href="${ex.video.url}" target="_blank" rel="noopener">Watch it in the ${ex.video.by} video</a>` : ''}</div>`);
}

// ---------- Settings ----------
function settingsSheet() {
  const s = state.set;
  const toggle = (k, label) => `<button class="toggle" role="switch" data-act="opt" data-v="${k}" aria-checked="${s[k]}"><b>${label}</b><span class="switch"></span></button>`;
  const weekdays = (k) => `<div class="days">${[1, 2, 3, 4, 5, 6, 0].map((d) => `<button data-act="weekday" data-k="${k}" data-v="${d}" aria-pressed="${s[k].includes(d)}">${DAY[d]}</button>`).join('')}</div>`;
  openSheet('Settings', `<h3>Injured knee</h3>${seg('side', ['Left', 'Right'], s.side === 'right' ? 1 : 0, 'Injured knee')}
    <h3>Strength days</h3><p class="muted small">Three a week, with a day off in between.</p>${weekdays('days')}
    <section><h3>Days with two sessions</h3><p class="muted small">The first is the everyday list. The second is your strength list on strength days, or the everyday list again.</p>${weekdays('twice')}</section>
    <section><h2>Daily reminder</h2><p class="muted small">Pick a time and add it to Google Calendar, then press Save there. To move the reminder later, edit it in Google Calendar.</p>
    <div class="field"><label><b>Every day at</b><br><input type="time" id="time" value="${s.time}"></label><button class="plain" data-act="remind">Add reminder</button></div></section>
    ${installEvent ? `<section>${installRow()}</section>` : ''}<section><h2>During sessions</h2>${toggle('voice', 'Voice')}${englishVoice() === null ? '<p class="muted small">This device has no English voice, so you\'ll hear beeps instead. Add English in its text-to-speech settings.</p>' : ''}${toggle('sound', 'Sounds and vibration')}</section>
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
function openSheet(title, body, foot = '') {
  sheet.innerHTML = `<div class="top"><h2 id="sheet-title">${title}</h2><button class="icon" data-act="close" aria-label="Close">${svg('close')}</button></div><div class="body">${body}</div>${foot ? `<div class="foot">${foot}</div>` : ''}`;
  if (!sheet.open) sheet.showModal();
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
  const ready = Boolean(state.set.side), hello = ready && ui.hello;
  nav.hidden = !ready || hello;
  document.body.classList.toggle('greet', hello);
  view.classList.toggle('fit', ready && !hello && ui.tab === 'today');
  const open = [...view.querySelectorAll('details[data-k]')].filter((d) => d.open).map((d) => d.dataset.k);
  view.innerHTML = !ready ? welcomeView() : hello ? helloView() : ui.tab === 'today' ? todayView() : ui.tab === 'calendar' ? calendarView() : planView();
  if (!nav.firstChild) nav.innerHTML = `<span class="slide"></span>${TABS.map(([id, t]) => `<button data-act="tab" data-v="${id}">${svg(id)}${t}</button>`).join('')}`;
  TABS.forEach(([id], i) => {
    const b = nav.querySelector(`[data-v="${id}"]`);
    if (id === ui.tab) { b.setAttribute('aria-current', 'page'); $('.slide', nav).style.transform = `translateX(${i * 100}%)`; } else b.removeAttribute('aria-current');
  });
  if (!top) for (const k of open) { const d = view.querySelector(`details[data-k="${k}"]`); if (d) d.open = true; }
  if (top) { view.scrollTop = 0; view.focus({ preventScroll: true }); }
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

function startSession(easy, again) {
  const now = new Date(), key = core.dayKey(now), part = again ? 0 : core.partDue(state, now), s = core.sessionFor(state, now, easy, part);
  if (!s.list.length) return;
  play({
    list: s.list, side: state.set.side, options: state.set, logged: !again,
    praise: () => { if (part === 1) return 'First session done. One more later today.'; const w = core.weekDone(state.log, now); return w > 1 ? `That's ${w} days this week.` : 'That\'s your first day this week.'; },
    onOption: (k, v) => { state.set[k] = v; save(); },
    onDone: (feel) => {
      if (again) return;
      state.log[key] = core.logged(state.log[key], part, { at: new Date().toISOString(), kind: s.kind, feel: feel ?? null });
      if (feel) ui.full = false;
      save();
    },
    onClose: () => render({ top: true }),
  });
}

function flipDay(k, d) {
  const days = state.set[k];
  state.set[k] = days.includes(d) ? days.filter((x) => x !== d) : [...days, d];
  save(); render();
}
// Redraws the open day and keeps the focus where it was.
function refreshDay(key, el) {
  const { act, part } = el.dataset;
  daySheet(key);
  (sheet.querySelector(`[data-act="${act}"]${part ? `[data-part="${part}"]` : ''}`) ?? sheet.querySelector('.check, .toggle')).focus({ preventScroll: true });
}

const actions = {
  tab(v) { ui.tab = v; if (v === 'calendar') ui.month = null; render({ top: true }); },
  knee(v) { ui.knee = v; render({ top: true }); },
  'start-level'(v) { state.set.side = ui.knee; state.set.level = Number(v); save(); navigator.storage?.persist?.(); actions.hello(); },
  hello() { ui.hello = false; try { localStorage.setItem(HELLO, core.dayKey(new Date())); } catch { /* shown again next time */ } render({ top: true }); },
  begin(v, el) { sheet.close(); startSession(el.dataset.easy === '1', el.dataset.again === '1'); },
  start(v, el) { readySheet(el.dataset.easy === '1'); },
  again() { readySheet(true, true); },
  full() { ui.full = true; render(); },
  cleared() { state.set.cleared = true; save(); render({ top: true }); },
  'toggle-cleared'() { state.set.cleared = !state.set.cleared; save(); render(); },
  'see-rehab'() { ui.section = 'rehab'; ui.period = core.stageOn(state, new Date()).plan.period ?? 0; ui.tab = 'plan'; render({ top: true }); },
  day: daySheet,
  mark(key, el) {
    const part = Number(el.dataset.part), on = el.getAttribute('aria-pressed') !== 'true', entry = { at: null, kind: 'manual', feel: null };
    if (part === 2 && !on) delete state.log[key].two;
    else if (!on) delete state.log[key];
    else state.log[key] = core.logged(part === 2 ? { ...(state.log[key] ?? { day: entry }), of: 2 } : null, part, entry);
    save(); render(); refreshDay(key, el);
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
  level(v) { state.set.level = Number(v); save(); render({ top: true }); toast(`You're on level ${LEVELS[v].name}`); },
  period(v) { const from = ui.period; ui.period = Number(v); renderSeg('period', from); },
  side(v) { const from = state.set.side === 'right' ? 1 : 0; state.set.side = v === '1' ? 'right' : 'left'; save(); const y = $('.body', sheet).scrollTop; renderSeg('side', from, settingsSheet); $('.body', sheet).scrollTop = y; },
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
    const k = el.dataset.k;
    flipDay(k, Number(v));
    el.setAttribute('aria-pressed', state.set[k].includes(Number(v)));
  },
  double(key, el) {
    flipDay('twice', core.fromKey(key).getDay());
    refreshDay(key, el);
  },
  remind() { window.open(core.calendarLink(state.set.time, new Date(), location.href.split(/[?#]/)[0]), '_blank', 'noopener'); },
  backup, restore,
  close() { sheet.close(); },
  async install() { const e = installEvent; installEvent = null; await e?.prompt(); render(); },
};

document.addEventListener('click', (e) => {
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
  if (e.target.id === 'time' && e.target.value) { state.set.time = e.target.value; save(); }
});

// One loop animates every figure marked as live.
const reduced = matchMedia('(prefers-reduced-motion: reduce)');
let last = 0;
function tick(ms) {
  if (ms - last > 32) {
    last = ms;
    for (const el of document.querySelectorAll('[data-live]')) {
      if (reduced.matches && !el.closest('#sheet') && el.firstChild) continue;
      const ex = EXERCISES[el.dataset.live] ?? CHEER;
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
  if (!document.hidden && key !== shown) { shown = key; ui.full = false; ui.hello = true; if (!$('#player').open) render(); }
});
// Chrome's "Desktop site" option lays the page out about 980px wide and shrinks it to fit the phone.
// Zooming by the same factor brings back the phone layout.
function fitScreen() {
  const factor = matchMedia('(pointer: coarse)').matches ? Math.max(innerWidth / screen.width, 1 / (window.visualViewport?.scale || 1)) : 1;
  document.documentElement.style.zoom = factor > 1.2 ? factor : '';
}
addEventListener('resize', fitScreen);
addEventListener('load', fitScreen);
fitScreen();

addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvent = e; });
addEventListener('appinstalled', () => { installEvent = null; render(); });
if ('serviceWorker' in navigator && !['localhost', '127.0.0.1'].includes(location.hostname)) navigator.serviceWorker.register('sw.js');

render();
