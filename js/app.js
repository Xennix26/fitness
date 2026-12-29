import { EXERCISES, STRETCHES } from './exercises.js';
import { CONTACT, LANGS, t, pickLang } from './i18n.js';
import { dailyPlan, stretchPlan, dateKey, SPLIT } from './plan.js';
import { buildSteps, currentPhase, totalSeconds } from './schedule.js';
import { streak, isRestDay, progressionDue, applyProgression, longestStreak, withSides } from './progress.js';
import { DEFAULTS, LIMITS, load, save, reset, clamp, exportText, mergeBackup } from './storage.js';
import { animate } from './figure.js';

const app = document.getElementById('app');
const BY_ID = Object.fromEntries([...EXERCISES, ...STRETCHES].map(e => [e.id, e]));
let state = load();
let lang = state.settings?.lang ?? pickLang(navigator.language);
let stops = [];
let trainAnyway = false;
let run = null;

const T = (k, v) => t(lang, k, v);
const streakText = n => T(n === 1 ? 'home.streak1' : 'home.streak', { n });
const base = slot => slot.split('@')[0]; // "donkeykick@L" -> "donkeykick"
const sideOf = slot => slot.split('@')[1];
const variant = slot => BY_ID[base(slot)].variants[state.settings.level];
const nameOf = slot => variant(slot).name[lang] + (sideOf(slot) ? ` (${T(`side.${sideOf(slot)}`)})` : '');
const minutes = sec => T('unit.min', { n: Math.max(1, Math.round(sec / 60)) });
const persist = () => save(state);
const sessionOf = today => state.trainedDays.filter(d => d < today).length; // Trainings vor heute bestimmen den Wechsel
const MILESTONES = [3, 7, 14, 21, 30, 50, 75, 100, 150, 200, 365];
const oneOf = (prefix, n) => T(`${prefix}.${1 + Math.floor(Math.random() * n)}`);

function markTrained() {
  const today = dateKey();
  if (!state.trainedDays.includes(today)) state.trainedDays.push(today);
  persist();
}

function clear() {
  stops.forEach(s => s());
  stops = [];
  document.documentElement.lang = lang;
  window.scrollTo(0, 0);
}

function figure(container, id) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('role', 'img');
  svg.setAttribute('aria-label', nameOf(id));
  if (sideOf(id) === 'R') svg.style.transform = 'scaleX(-1)'; // rechte Seite: gespiegelt
  container.append(svg);
  stops.push(animate(svg, variant(id)));
}

// ---------- Einstellungsfelder (Ersteinrichtung und Einstellungen) ----------
const FIELDS = [['work', 'set.work', 's'], ['rest', 'set.rest', 's'], ['roundRest', 'set.roundRest', 's'], ['count', 'set.count', ''], ['rounds', 'set.rounds', '']];

function stepperHtml(s) {
  return FIELDS.map(([k, label, unit]) => `
    <div class="stepper">
      <span>${T(label)}</span>
      <button type="button" class="round" data-k="${k}" data-d="-1" aria-label="−">−</button>
      <output data-out="${k}">${s[k]}${unit ? ' ' + unit : ''}</output>
      <button type="button" class="round" data-k="${k}" data-d="1" aria-label="+">+</button>
    </div>`).join('') + `<p class="total" data-total></p>`;
}

function bindSteppers(root, s) {
  const refresh = () => {
    for (const [k, , unit] of FIELDS) root.querySelector(`[data-out="${k}"]`).textContent = `${s[k]}${unit ? ' ' + unit : ''}`;
    const sec = totalSeconds(buildSteps(Array(s.count).fill('x'), s, Array(s.count).fill('x')));
    root.querySelector('[data-total]').textContent = T('set.total', { n: minutes(sec) });
  };
  root.querySelectorAll('.stepper button').forEach(b => b.addEventListener('click', () => {
    const k = b.dataset.k;
    Object.assign(s, clamp({ ...s, [k]: s[k] + Number(b.dataset.d) * LIMITS[k][2] }));
    refresh();
  }));
  refresh();
}

const choiceHtml = (name, options, current) => options.map(([val, title, desc]) => `
  <button type="button" class="choice ${val === current ? 'on' : ''}" data-${name}="${val}">
    <b>${title}</b>${desc ? `<small>${desc}</small>` : ''}
  </button>`).join('');

const LANG_NAMES = { de: 'Deutsch', it: 'Italiano', en: 'English' };
const goalOptions = () => ['fit', 'strength', 'endurance', 'gentle'].map(g => [g, T(`goal.${g}`), T(`goal.${g}.d`)]);
const levelOptions = () => [1, 2, 3].map(l => [String(l), T(`level.${l}`), T(`level.${l}.d`)]);

const healthHtml = () => `<ul>${[1, 2, 3, 4].map(i => `<li>${T(`health.${i}`)}</li>`).join('')}</ul>`;

// ---------- Ersteinrichtung ----------
function onboarding(step = 0, draft = { lang, goal: 'fit', level: 2 }) {
  clear();
  const next = d => onboarding(step + 1, d);
  if (step === 0) {
    app.innerHTML = `<section class="screen">
      <h1>${T('app.name')}</h1><p>${T('onb.welcome')}</p>
      <h2>${T('onb.lang')}</h2>
      <div class="choices">${choiceHtml('lang', LANGS.map(l => [l, LANG_NAMES[l]]), draft.lang)}</div>
      <button class="primary" data-next>${T('btn.next')}</button></section>`;
    app.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { lang = draft.lang = b.dataset.lang; onboarding(0, draft); });
    app.querySelector('[data-next]').onclick = () => next(draft);
  } else if (step === 1) {
    app.innerHTML = `<section class="screen"><h2>${T('health.title')}</h2>${healthHtml()}
      <button class="primary" data-next>${T('health.ok')}</button>
      <div class="row"><button class="ghost" data-back>${T('btn.back')}</button></div></section>`;
    app.querySelector('[data-next]').onclick = () => next(draft);
    app.querySelector('[data-back]').onclick = () => onboarding(0, draft);
  } else if (step === 2) {
    app.innerHTML = `<section class="screen"><h2>${T('onb.goal')}</h2>
      <div class="choices">${choiceHtml('goal', goalOptions(), draft.goal)}</div>
      <div class="row"><button class="ghost" data-back>${T('btn.back')}</button></div></section>`;
    app.querySelectorAll('[data-goal]').forEach(b => b.onclick = () => next({ ...draft, goal: b.dataset.goal }));
    app.querySelector('[data-back]').onclick = () => onboarding(1, draft);
  } else if (step === 3) {
    app.innerHTML = `<section class="screen"><h2>${T('onb.level')}</h2>
      <div class="choices">${choiceHtml('level', levelOptions(), String(draft.level))}</div>
      <div class="row"><button class="ghost" data-back>${T('btn.back')}</button></div></section>`;
    app.querySelectorAll('[data-level]').forEach(b => b.onclick = () => next({ ...draft, level: Number(b.dataset.level) }));
    app.querySelector('[data-back]').onclick = () => onboarding(2, draft);
  } else {
    const s = { ...DEFAULTS(draft.level), ...draft };
    app.innerHTML = `<section class="screen"><h2>${T('onb.setup')}</h2>${stepperHtml(s)}
      <button class="primary" data-save>${T('btn.next')}</button>
      <div class="row"><button class="ghost" data-back>${T('btn.back')}</button></div></section>`;
    bindSteppers(app, s);
    app.querySelector('[data-back]').onclick = () => onboarding(3, draft);
    app.querySelector('[data-save]').onclick = () => { state.settings = clamp(s); persist(); home(); };
  }
}

// ---------- Startbildschirm ----------
function home() {
  clear();
  const s = state.settings, today = dateKey();
  const session = sessionOf(today);
  const sided = id => variant(id).sides;
  const plan = withSides(dailyPlan(session, s), sided);
  const stretches = withSides(stretchPlan(session, s), sided);
  const sec = totalSeconds(buildSteps(plan, s, stretches));
  const item = id => `<li data-fig="${id}"><div class="mini"></div><div><b>${nameOf(id)}</b>
        <small>${T(`group.${BY_ID[base(id)].group}`)}</small></div></li>`;
  const n = streak(state.trainedDays, today);
  const done = state.trainedDays.includes(today);
  const rest = !trainAnyway && isRestDay(state.trainedDays, today);
  const prog = progressionDue(state.completedSinceSuggestion);

  app.innerHTML = `<section class="screen">
    <header class="top"><h1>${T('app.name')}</h1>
      <span><button class="icon" data-history aria-label="${T('hist.title')}">📅</button>
      <button class="icon" data-settings aria-label="${T('settings.title')}">⚙</button></span></header>
    ${n > 0 ? `<p class="streak">🔥 ${streakText(n)}</p>` : ''}
    ${prog ? `<div class="card prog"><h2>${T('prog.title')}</h2><p>${T('prog.text')}</p>
      <button class="secondary" data-prog="time">${T('prog.time')}</button>
      ${s.level < 3 ? `<button class="secondary" data-prog="level">${T('prog.level')}</button>` : ''}
      <button class="ghost" data-prog="no">${T('prog.no')}</button></div>` : ''}
    ${rest ? `<div class="card rest"><h2>${T('home.rest')}</h2><p>${T('home.restText')}</p>
      <button class="ghost" data-anyway>${T('home.trainAnyway')}</button></div>` : `
      ${done ? `<p class="done-today">✓ ${T('home.doneToday')}</p>` : ''}
      <h2>${T('home.today')}</h2>
      <p class="areas">${SPLIT[session % SPLIT.length].map(g => T(`group.${g}`)).join(' + ')}</p>
      <p class="meta">${minutes(sec)} · ${T('set.rounds')}: ${s.rounds} · ${s.work}/${s.rest} s</p>
      <ol class="plan">${plan.map(item).join('')}</ol>
      <h2>${T('run.stretch')}</h2>
      <ol class="plan">${stretches.map(item).join('')}</ol>
      <button class="primary big" data-start>${T('btn.start')}</button>`}
  </section>`;

  app.querySelectorAll('[data-fig]').forEach(li => figure(li.querySelector('.mini'), li.dataset.fig));
  app.querySelector('[data-settings]').onclick = settings;
  app.querySelector('[data-history]').onclick = () => history();
  app.querySelector('[data-start]')?.addEventListener('click', () => startRun(plan, stretches));
  app.querySelector('[data-anyway]')?.addEventListener('click', () => { trainAnyway = true; home(); });
  app.querySelectorAll('[data-prog]').forEach(b => b.onclick = () => {
    if (b.dataset.prog !== 'no') state.settings = clamp(applyProgression(s, b.dataset.prog));
    state.completedSinceSuggestion = 0;
    persist(); home();
  });
}

// ---------- Training ----------
let audio = null;
function beep(freq = 880, ms = 120) {
  try {
    audio ??= new (window.AudioContext || window.webkitAudioContext)();
    const o = audio.createOscillator(), g = audio.createGain();
    o.frequency.value = freq;
    g.gain.setValueAtTime(0.25, audio.currentTime);
    g.gain.exponentialRampToValueAtTime(0.001, audio.currentTime + ms / 1000);
    o.connect(g).connect(audio.destination);
    o.start(); o.stop(audio.currentTime + ms / 1000);
  } catch { /* kein Ton möglich */ }
}

async function wakeLock() {
  try { run.lock = await navigator.wakeLock?.request('screen'); } catch { /* nicht unterstützt */ }
}

function startRun(plan, stretches) {
  beep(660, 60); // Audio im Klick freischalten (iOS)
  const steps = buildSteps(plan, state.settings, stretches);
  run = { plan, stretches, steps, elapsed: 0, since: Date.now(), running: true, shown: -1, lastBeep: null };
  wakeLock();
  renderRunShell();
  run.timer = setInterval(tick, 200);
  tick();
}

// Wanduhr (Date.now) statt Leistungsuhr: läuft auch weiter, während das Handy schläft. max(0) schützt vor Uhrumstellung.
const elapsedNow = () => run.elapsed + (run.running ? Math.max(0, Date.now() - run.since) : 0);

function renderRunShell() {
  clear();
  app.innerHTML = `<section class="screen run">
    <p class="progress" data-progress></p>
    <p class="phase" data-phase></p>
    <p class="cheer" data-cheer></p>
    <div class="fig-big" data-big></div>
    <h2 data-name></h2>
    <div class="count" data-count aria-live="off"></div>
    <details data-howto><summary>${T('run.howto')}</summary><p data-howto-text></p></details>
    <div class="row controls">
      <button class="secondary" data-pause>${T('run.pause')}</button>
      <button class="secondary" data-skip>${T('run.skip')}</button>
    </div>
    <button class="ghost" data-stop>${T('run.stop')}</button>
  </section>`;
  app.querySelector('[data-pause]').onclick = togglePause;
  app.querySelector('[data-skip]').onclick = skip;
  app.querySelector('[data-stop]').onclick = () => {
    if (run.steps[run.shown].type.startsWith('stretch')) return endRun(true); // Übungen sind geschafft
    if (confirm(T('run.stopConfirm'))) endRun(false);
  };
}

function togglePause() {
  if (run.running) { run.elapsed = elapsedNow(); run.running = false; }
  else { run.since = Date.now(); run.running = true; if (!run.lock || run.lock.released) wakeLock(); }
  app.querySelector('[data-pause]').textContent = T(run.running ? 'run.pause' : 'run.resume');
}

function skip() {
  const { stepIndex } = currentPhase(run.steps, elapsedNow());
  const target = run.steps.slice(0, stepIndex + 1).reduce((a, s) => a + s.seconds * 1000, 0);
  run.elapsed = target; run.since = Date.now();
  tick();
}

function tick() {
  if (!run) return;
  const ph = currentPhase(run.steps, elapsedNow());
  if (ph.done) { beep(1046, 400); return endRun(true); }
  const step = run.steps[ph.stepIndex], secLeft = Math.ceil(ph.remainingMs / 1000);
  if (ph.stepIndex !== run.shown) {
    if (run.shown >= 0) beep(step.type === 'work' ? 1046 : 523, 250);
    run.shown = ph.stepIndex;
    showStep(step);
  }
  app.querySelector('[data-count]').textContent = secLeft;
  if (secLeft <= 3 && run.running && run.lastBeep !== `${ph.stepIndex}-${secLeft}`) {
    run.lastBeep = `${ph.stepIndex}-${secLeft}`;
    beep(880, 100);
  }
}

function showStep(step) {
  stops.forEach(s => s()); stops = [];
  const s = state.settings, v = variant(step.id), isWork = step.type === 'work', isStretch = step.type.startsWith('stretch');
  app.querySelector('.run').classList.toggle('resting', !isWork);
  app.querySelector('[data-progress]').textContent = isStretch ? `${step.index + 1}/${run.stretches.length}` : `${T('run.round', { r: step.round, R: s.rounds })} · ${T('run.ex', { i: step.index + 1, n: run.plan.length })}`;
  app.querySelector('[data-phase]').textContent = isWork ? '' : step.type === 'stretch' ? T('run.stretch') : `${T({ rest: 'run.rest', roundRest: 'run.roundRest', stretchRest: 'run.stretch' }[step.type])} · ${T('run.next')}:`;
  app.querySelector('[data-name]').textContent = nameOf(step.id);
  app.querySelector('[data-cheer]').textContent = step.type === 'roundRest' ? oneOf('cheer', 8) : '';
  // Ab der letzten Übung zählt der Tag schon, falls das Handy die App vor dem Ende schliesst.
  if (isStretch || step === run.steps.findLast(x => x.type === 'work')) markTrained();
  app.querySelector('[data-howto-text]').textContent = v.howto[lang];
  const big = app.querySelector('[data-big]');
  big.replaceChildren();
  figure(big, step.id);
}

function endRun(completed) {
  clearInterval(run.timer);
  try { run.lock?.release(); } catch { /* egal */ }
  run = null;
  if (!completed) return home();
  const today = dateKey(); // Abschlusszeitpunkt zählt
  state.completedSinceSuggestion += 1;
  markTrained();
  clear();
  const n = streak(state.trainedDays, today);
  app.innerHTML = `<section class="screen done">
    <h1>${T('done.title')}</h1>
    <p>${MILESTONES.includes(n) ? T('done.milestone', { n }) : oneOf('done.text', 6)}</p>
    <p class="streak">🔥 ${streakText(n)}</p>
    <p class="meta">${T('done.count', { n: state.trainedDays.length })}</p>
    <button class="primary" data-home>OK</button></section>`;
  app.querySelector('[data-home]').onclick = () => { trainAnyway = false; home(); };
}

// ---------- Verlauf ----------
function history(month = dateKey().slice(0, 7)) {
  clear();
  const today = dateKey(), set = new Set(state.trainedDays);
  const [y, m] = month.split('-').map(Number);
  const first = new Date(y, m - 1, 1, 12), days = new Date(y, m, 0).getDate();
  const shift = (first.getDay() + 6) % 7; // Montag zuerst
  const monthName = first.toLocaleDateString(lang, { month: 'long', year: 'numeric' });
  const weekdays = Array.from({ length: 7 }, (_, i) => new Date(2026, 10, 30 + i, 12).toLocaleDateString(lang, { weekday: 'narrow' })); // 30.11.2026 ist ein Montag
  const cells = Array(shift).fill('<span></span>').concat(Array.from({ length: days }, (_, i) => {
    const key = `${month}-${String(i + 1).padStart(2, '0')}`;
    return `<span class="${set.has(key) ? 'on' : ''} ${key === today ? 'today' : ''}">${i + 1}</span>`;
  }));
  const thisMonth = state.trainedDays.filter(d => d.startsWith(today.slice(0, 7))).length;
  const stat = (n, label) => `<div><b>${n}</b><small>${label}</small></div>`;
  const step = n => dateKey(new Date(y, m - 1 + n, 1, 12)).slice(0, 7);

  app.innerHTML = `<section class="screen">
    <header class="top"><h1>${T('hist.title')}</h1></header>
    <div class="stats">${stat(state.trainedDays.length, T('hist.total'))}${stat(longestStreak(state.trainedDays), T('hist.longest'))}${stat(thisMonth, T('hist.month'))}</div>
    <div class="month"><button class="icon" data-m="-1" aria-label="${T('hist.prev')}">‹</button><h2>${monthName}</h2>
      <button class="icon" data-m="1" aria-label="${T('hist.next')}">›</button></div>
    <div class="cal">${weekdays.map(w => `<small>${w}</small>`).join('')}${cells.join('')}</div>
    <h2>${T('hist.backupTitle')}</h2><p class="meta">${T('hist.backupNote')}</p>
    <button class="secondary" data-backup>${T('hist.backup')}</button>
    <button class="secondary" data-restore>${T('hist.restore')}</button>
    <input type="file" accept=".json,application/json" data-file hidden>
    <div class="row"><button class="ghost" data-back>${T('btn.back')}</button></div>
  </section>`;
  app.querySelectorAll('[data-m]').forEach(b => b.onclick = () => history(step(Number(b.dataset.m))));
  app.querySelector('[data-back]').onclick = home;
  app.querySelector('[data-backup]').onclick = backup;
  const input = app.querySelector('[data-file]');
  app.querySelector('[data-restore]').onclick = () => input.click();
  input.onchange = async () => {
    try {
      const { state: merged, added } = mergeBackup(state, await input.files[0].text());
      state = merged; persist();
      alert(T('hist.loaded', { n: added }));
    } catch { alert(T('hist.loadError')); }
    history(month);
  };
}

// Teilen-Menü auf dem Handy (dort "In Dateien sichern"), sonst normaler Download.
async function backup() {
  const name = `fitness_verlauf_${dateKey().slice(2).replaceAll('-', '')}.json`;
  const file = new File([exportText(state)], name, { type: 'application/json' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

// ---------- Einstellungen ----------
function settings() {
  clear();
  const s = { ...state.settings };
  const render = () => {
    clear();
    app.innerHTML = `<section class="screen">
      <header class="top"><h1>${T('settings.title')}</h1></header>
      <h2>${T('onb.lang')}</h2><div class="choices inline">${choiceHtml('lang', LANGS.map(l => [l, LANG_NAMES[l]]), s.lang)}</div>
      <h2>${T('onb.goal')}</h2><div class="choices">${choiceHtml('goal', goalOptions(), s.goal)}</div>
      <h2>${T('onb.level')}</h2><div class="choices">${choiceHtml('level', levelOptions(), String(s.level))}</div>
      <h2>${T('onb.setup')}</h2>${stepperHtml(s)}
      <button class="primary" data-save>${T('btn.save')}</button>
      <div class="row"><button class="ghost" data-cancel>${T('btn.cancel')}</button></div>
      <button class="ghost" data-info>${T('info.title')}</button>
      <button class="danger" data-reset>${T('settings.reset')}</button>
    </section>`;
    bindSteppers(app, s);
    app.querySelectorAll('[data-lang]').forEach(b => b.onclick = () => { lang = s.lang = b.dataset.lang; render(); });
    app.querySelectorAll('[data-goal]').forEach(b => b.onclick = () => { s.goal = b.dataset.goal; render(); });
    app.querySelectorAll('[data-level]').forEach(b => b.onclick = () => { s.level = Number(b.dataset.level); render(); });
    app.querySelector('[data-save]').onclick = () => { state.settings = clamp(s); persist(); home(); };
    app.querySelector('[data-cancel]').onclick = () => { lang = state.settings.lang; home(); };
    app.querySelector('[data-info]').onclick = () => info(render); // render behält ungespeicherte Änderungen
    app.querySelector('[data-reset]').onclick = () => {
      if (!confirm(T('settings.resetConfirm'))) return;
      reset(); state = load(); lang = pickLang(navigator.language); onboarding();
    };
  };
  render();
}

// ---------- Gesundheit, Datenschutz, Kontakt (auch direkt unter /#info) ----------
function info(back) {
  clear();
  app.innerHTML = `<section class="screen">
    <h1>${T('info.title')}</h1>
    <h2>${T('info.health')}</h2>${healthHtml()}
    <h2>${T('info.privacy')}</h2>${[1, 2, 3, 4, 5].map(i => `<p>${T(`info.p${i}`)}</p>`).join('')}
    <h2>${T('info.contact')}</h2><p>${CONTACT.name}<br><a href="mailto:${CONTACT.email}">${CONTACT.email}</a></p>
    <button class="primary" data-back>${T('btn.back')}</button></section>`;
  app.querySelector('[data-back]').onclick = back;
}

// "Heute" neu berechnen, wenn die App wieder sichtbar wird (z.B. am nächsten Morgen)
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState !== 'visible') return;
  if (run) { if (run.running) wakeLock(); tick(); }
  else if (state.settings && app.querySelector('[data-start], [data-anyway]')) home();
});

try { navigator.storage?.persist?.()?.catch(() => {}); } catch { /* Browser bittet nicht um dauerhaften Speicher */ }
const start = () => { if (state.settings) home(); else onboarding(); };
if (location.hash === '#info') info(() => { location.hash = ''; start(); }); else start();
