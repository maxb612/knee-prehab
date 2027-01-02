// The guided session: shows the movement, counts reps or seconds, and moves on by itself.
import { buildSteps, dose, longHold, pickVoice, spoken, tickOf, totalSeconds } from './core.js';
import { drawFigure, figureSvg, poseAt, repLength, viewBox } from './figure.js';
import { CHEER } from './data.js';

const root = document.querySelector('#player');
const cap = (s) => s[0].toUpperCase() + s.slice(1);

// ---------- Sound ----------
let audio = null;
function beep(freq = 660, length = 0.09, delay = 0, volume = 0.35) {
  if (!audio) return;
  const at = audio.currentTime + delay, osc = audio.createOscillator(), gain = audio.createGain();
  osc.frequency.value = freq;
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.exponentialRampToValueAtTime(volume, at + 0.01);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(audio.destination);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

// The first call makes the phone load its list of voices.
export const englishVoice = () => ('speechSynthesis' in window ? pickVoice(speechSynthesis.getVoices()) : null);
englishVoice();

// The finishing tune: a quick run up, then a bright chord.
function fanfare() {
  [[523, 0], [659, 0.11], [784, 0.22]].forEach(([f, at]) => { beep(f, 0.16, at); beep(f * 2, 0.1, at, 0.08); });
  [784, 1047, 1319].forEach((f) => beep(f, 0.9, 0.36, 0.2));
  beep(2093, 0.5, 0.48, 0.08);
}

export function play({ list, side, options, logged, praise, onOption, onDone, onClose }) {
  const steps = buildSteps(list, side), total = totalSeconds(steps);
  const opt = { voice: options.voice, sound: options.sound };
  let i = 0, t = 0, paused = false, over = null, before = 0, raf = 0, last = 0, rep = -1, part = -1, second = -1, tick = null, lock = null, closed = false;

  try { audio ??= new AudioContext(); audio.resume(); } catch { audio = null; }
  const tone = (...a) => opt.sound && beep(...a);
  // A passing second: the same sound as a new rep, much shorter and softer.
  const soft = () => tone(660, 0.05, 0, 0.07);
  const buzz = (p) => opt.sound && navigator.vibrate?.(p);
  const say = (text, cut = true) => {
    const voice = englishVoice();
    if (!opt.voice || voice === null) return;
    if (cut) speechSynthesis.cancel();
    speechSynthesis.speak(Object.assign(new SpeechSynthesisUtterance(text), voice ? { voice, lang: voice.lang } : { lang: 'en-US' }));
  };
  const wake = async () => { try { lock = await navigator.wakeLock?.request('screen'); if (closed) lock?.release(); } catch { lock = null; } };

  root.innerHTML = `<div class="p-top"><button class="icon" data-p="quit" aria-label="Leave session"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18"/></svg></button><span class="where"></span><button class="icon" data-p="voice"><svg viewBox="0 0 24 24"><path d="M4 9.5v5h4l5 4v-13l-5 4z"/><path class="waves"/></svg></button></div>
    <div class="bar"><i></i></div>
    <div class="p-text"><h1></h1><p class="leg"></p><p class="cue"></p><div class="nums"><div class="count"></div><svg class="ring" viewBox="0 0 44 44" aria-hidden="true"><circle cx="22" cy="22" r="19"/><circle class="left" cx="22" cy="22" r="19" pathLength="1"/><text x="22" y="22"></text></svg></div><p class="beat"></p></div>
    <div class="p-fig"><svg class="figure" aria-hidden="true"></svg></div>
    <div class="p-ctl"><button data-p="back">Back</button><button class="main" data-p="pause">Pause</button><button data-p="skip">Skip</button></div>`;
  const q = (s) => root.querySelector(s);
  const el = { where: q('.where'), bar: q('.bar i'), fig: q('.p-fig svg'), name: q('h1'), leg: q('.leg'), count: q('.count'), ring: q('.ring'), ringLeft: q('.ring .left'), ringText: q('.ring text'), beat: q('.beat'), cue: q('.cue'), pause: q('[data-p="pause"]'), voice: q('[data-p="voice"]'), waves: q('.waves'), skip: q('[data-p="skip"]') };
  const put = (node, html) => { if (node.innerHTML !== html) node.innerHTML = html; };

  function showVoice() {
    el.voice.setAttribute('aria-label', opt.voice ? 'Turn voice off' : 'Turn voice on');
    el.waves.setAttribute('d', opt.voice ? 'M16.5 9a4 4 0 010 6M19 6.5a8 8 0 010 11' : 'M16 9.5l5 5M21 9.5l-5 5');
  }

  // The ring empties during a hold. Between holds it waits, full and dimmed.
  function showHold(hold, left) {
    el.ring.classList.toggle('on', left !== null);
    el.ringLeft.style.strokeDashoffset = left === null ? 0 : 1 - left / hold.s;
    put(el.ringText, String(Math.ceil(left ?? hold.s)));
  }

  function enter(n, quiet = false) {
    i = n; t = 0; rep = -1; part = -1; second = -1; tick = null;
    const s = steps[i], ex = s.ex;
    before = totalSeconds(steps.slice(0, i));
    el.where.textContent = `Exercise ${s.e + 1} of ${list.length}`;
    el.fig.setAttribute('viewBox', viewBox(ex));
    el.name.textContent = s.type === 'rest' ? 'Rest' : s.type === 'switch' ? 'Switch legs' : ex.name;
    const hurt = s.side === side;
    el.leg.className = `leg ${s.side && hurt ? 'hurt' : ''}`;
    const setText = s.type === 'work' ? (ex.sets > 1 ? `set ${s.set} of ${ex.sets}` : '1 set') : s.type === 'ready' ? dose({ ...ex, sides: '' }) : '';
    const legText = s.side ? `${cap(s.side)} leg` : 'Both legs';
    el.leg.textContent = s.type === 'rest' ? `Next: set ${s.set} of ${ex.sets}` : [legText, setText].filter(Boolean).join(', ');
    el.cue.textContent = s.type === 'ready' ? ex.how.join(' ') : s.type === 'work' ? ex.watch : '';
    const hold = s.type === 'work' && longHold(ex);
    el.ring.style.display = hold ? '' : 'none';
    if (hold) showHold(hold, null);
    el.beat.textContent = s.type === 'ready' ? 'Get ready' : '';
    el.skip.textContent = s.type === 'work' ? 'Skip' : 'Go now';
    if (quiet) return;
    if (s.type === 'ready') say(`${ex.name}. ${s.side ? `${s.side} leg.` : ''} ${dose(ex)}.`);
    if (s.type === 'switch') say(`Switch to your ${s.side} leg.`);
    if (s.type === 'rest') { say('Rest.'); tone(520, 0.2); buzz(120); }
    if (s.type === 'work') { tone(880, 0.18); buzz(80); if (ex.mode === 'hold') say('Go.'); }
  }

  function frame(ms) {
    raf = requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min((ms - last) / 1000, 0.25));
    last = ms;
    if (over) return;
    if (!paused) t += dt;
    let s = steps[i];
    if (t >= s.s) {
      if (i + 1 >= steps.length) return finish();
      enter(i + 1);
      s = steps[i];
    }
    const ex = s.ex, tapeOnA = !s.side || s.side === side;
    const moving = s.type === 'work' || s.type === 'ready' || s.type === 'switch';
    const now = poseAt(ex, moving ? t : 0);
    el.fig.innerHTML = drawFigure(ex, now.pose, tapeOnA);
    el.bar.style.transform = `translateX(${Math.min(0, ((before + t) / total) * 100 - 100)}%)`;

    const left = Math.max(1, Math.ceil(s.s - t));
    if (s.type === 'work' && ex.mode === 'reps') {
      const r = Math.min(ex.reps, Math.floor(t / repLength(ex) + 1e-6) + 1);
      put(el.count, `${r}<small>of ${ex.reps}</small>`);
      put(el.beat, now.beat.say);
      const hold = longHold(ex);
      if (hold) showHold(hold, now.beat === hold ? now.left : null);
      const sec = tickOf(ex, t - (r - 1) * repLength(ex));
      let loud = tick === null;
      if (r !== rep || now.index !== part) {
        const first = r !== rep, text = spoken(ex, now.index, r);
        rep = r; part = now.index;
        if (text && opt.voice && englishVoice() !== null) say(text); else if (text) { tone(first ? 660 : 495); loud = true; }
      }
      if (sec !== tick) { tick = sec; if (!loud) soft(); }
    } else {
      put(el.count, left >= 60 ? `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}` : String(left));
      if (s.type === 'work' && left === Math.round(s.s / 2) && second !== left && s.s >= 20) say('Halfway.');
      if (left !== second && !paused) { if (left <= 3) tone(740); else if (s.type === 'work' && second !== -1) soft(); }
      second = left;
    }
  }

  function setPaused(on) {
    paused = on;
    el.pause.textContent = on ? 'Resume' : 'Pause';
    if (on) window.speechSynthesis?.cancel();
  }

  function panel(html) {
    over?.remove();
    over = document.createElement('div');
    over.className = 'p-over';
    over.innerHTML = html;
    root.append(over);
    over.querySelector('button')?.focus();
  }
  function resume() { over?.remove(); over = null; setPaused(false); el.pause.focus(); }

  function askQuit() {
    if (!logged) return close();
    if (over) return over.dataset.done ? close() : resume();
    window.speechSynthesis?.cancel();
    panel(`<h1>Leave this session?</h1><button class="tape" data-p="resume">Keep going</button><button class="answer" data-p="count">Count it as done and leave</button><button class="answer" data-p="leave">Leave without saving</button>`);
  }

  function finish() {
    onDone(null);
    if (!logged) { tone(660, 0.15); tone(880, 0.3, 0.16); return close(false); }
    window.speechSynthesis?.cancel();
    if (opt.sound) fanfare();
    buzz([60, 50, 60, 50, 200]);
    setTimeout(() => { if (!closed) say('Well done!', false); }, 1300);
    // Strips of tape fly out once. The angles are fixed so they never cover the question.
    const strips = Array.from({ length: 14 }, (_, k) => `<i style="--x:${Math.round(Math.cos((k / 14) * 6.283) * 46)}cqw;--y:${Math.round(Math.sin((k / 14) * 6.283) * 17 - 4)}cqh;--r:${k * 67}deg"></i>`).join('');
    panel(`<div class="party">${figureSvg(CHEER, 0.45).replace('<svg ', '<svg data-live="cheer" ')}<span class="strips" aria-hidden="true">${strips}</span></div>
      <h1>Well done!</h1><p class="praise">${praise?.() ?? ''}</p><h2>How is your knee?</h2>
      <button class="answer" data-p="feel" data-v="good">Fine<span>No more pain than before</span></button>
      <button class="answer" data-p="feel" data-v="sore">A bit sore<span>Tired muscles or mild ache</span></button>
      <button class="answer" data-p="feel" data-v="worse">Worse<span>More pain or swelling than usual</span></button>`);
    over.dataset.done = '1';
  }

  function feel(v) {
    onDone(v);
    if (v !== 'worse') return close(false);
    panel(`<h1>Go easy on it</h1><p>Put your leg up and cool the knee for up to 20 minutes, with a damp towel between the ice and your skin. Your next session will be shorter.</p>
      <p>Call your physio if it is still worse tomorrow. Contact a doctor today if your calf is hot, swollen or painful, your knee is locked, hot or suddenly very swollen, you can't put weight on it, you have a fever, or your foot feels numb or cold.</p><button class="tape" data-p="leave">OK</button>`);
    over.dataset.done = '1';
  }

  function close(hush = true) {
    if (closed) return;
    closed = true;
    cancelAnimationFrame(raf);
    if (hush) window.speechSynthesis?.cancel();
    lock?.release?.().catch(() => {});
    document.removeEventListener('visibilitychange', onVisible);
    root.onclick = root.oncancel = root.onclose = null;
    if (root.open) root.close();
    root.innerHTML = '';
    onClose();
  }
  const onVisible = () => { if (document.hidden) { if (!over) setPaused(true); } else wake(); };

  const act = {
    quit: askQuit, resume, leave: () => close(),
    count: () => { onDone(null); close(); },
    pause: () => setPaused(!paused),
    skip: () => (i + 1 >= steps.length ? finish() : (setPaused(false), enter(i + 1))),
    back: () => {
      // Within the first two seconds, go to the previous exercise step. Otherwise restart this one.
      let n = i;
      if (t < 2) { n = Math.max(0, i - 1); while (n > 0 && steps[n].type !== 'work' && steps[n].type !== 'ready') n--; }
      setPaused(false); enter(n);
    },
    voice: () => { opt.voice = !opt.voice; onOption('voice', opt.voice); if (!opt.voice) window.speechSynthesis?.cancel(); showVoice(); },
    feel: (b) => feel(b.dataset.v),
  };
  root.onclick = (e) => { const b = e.target.closest('[data-p]'); if (b) act[b.dataset.p]?.(b); };
  root.oncancel = (e) => { e.preventDefault(); askQuit(); };
  root.onclose = () => close();
  document.addEventListener('visibilitychange', onVisible);

  showVoice();
  root.showModal();
  el.pause.focus();
  wake();
  enter(0);
  last = performance.now();
  raf = requestAnimationFrame(frame);
}
