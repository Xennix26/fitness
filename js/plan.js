import { EXERCISES, STRETCHES } from './exercises.js';

// 3er-Wechsel: jedes Training übt zwei Bereiche, nach drei Trainings beginnt es von vorn.
export const SPLIT = [['legs', 'core'], ['glutes', 'back'], ['arms', 'cardio']];

export function dateKey(d = new Date()) {
  const p = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function addDays(key, n) {
  const [y, m, d] = key.split('-').map(Number);
  return dateKey(new Date(y, m - 1, d + n, 12)); // Mittag: keine Probleme mit Sommerzeit
}

function seeded(str) {
  let h = 2166136261;
  for (const c of str) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { // mulberry32
    h = (h + 0x6D2B79F5) | 0;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled(list, rnd) {
  const a = [...list];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

// Nimmt ab Position start Übungen, bis need Plätze belegt sind. Eine Übung mit links und rechts belegt 2 Plätze;
// passt sie nicht mehr, kommt die nächste, die passt. extra: Reserve (Übungen für andere Ziele), nur wenn die Liste nicht reicht.
function take(list, start, need, slots, extra = []) {
  const out = [];
  let used = 0;
  const order = [...list.map((_, k) => list[(start + k) % list.length]), ...extra];
  for (const id of order) {
    if (used >= need) break;
    if (used + slots(id) <= need) { out.push(id); used += slots(id); }
  }
  // Bleibt ein Platz frei und gibt es nur noch Übungen mit links und rechts: eine einfache Übung gegen eine solche tauschen.
  const twoSided = order.find(id => slots(id) === 2 && !out.includes(id));
  const single = out.findLastIndex(id => slots(id) === 1);
  if (used === need - 1 && twoSided && single >= 0) { out[single] = twoSided; used += 1; }
  return { out, used };
}

// session = Anzahl Trainingstage vor heute. Jeder Bereich hat eine feste Reihenfolge, die reihum abgearbeitet wird:
// eine Übung kommt erst wieder, wenn alle anderen ihres Bereichs dran waren.
// Rückgabe: Übungs-IDs ohne Seite. Die App macht aus einseitigen Übungen "id@L" und "id@R"; zusammen ergibt das genau count Plätze.
export function dailyPlan(session, { goal, level, count }, exercises = EXERCISES) {
  const areas = SPLIT[session % SPLIT.length], visit = Math.floor(session / SPLIT.length);
  const slots = id => (exercises.find(e => e.id === id).variants?.[level]?.sides ? 2 : 1);
  let spare = 0; // Plätze, die der erste Bereich nicht füllen konnte, gehen an den zweiten
  const lists = areas.map((area, a) => {
    const base = Math.ceil((count - a) / 2);
    const pool = exercises.filter(e => e.group === area);
    const rnd = seeded(`${area}|${goal}|${level}`);
    const fit = shuffled(pool.filter(e => e.goals?.includes(goal)), rnd);
    const list = (fit.length >= base ? fit : [...fit, ...shuffled(pool.filter(e => !fit.includes(e)), rnd)]).map(e => e.id);
    const extra = pool.map(e => e.id).filter(id => !list.includes(id));
    let pos = 0;
    for (let v = 0; v < visit; v++) pos += take(list, pos, base, slots).out.length;
    const { out, used } = take(list, pos, base + spare, slots, extra);
    spare = base + spare - used;
    return out;
  });
  const out = []; // abwechselnd Bereich 1, Bereich 2
  for (let i = 0; i < Math.max(...lists.map(l => l.length)); i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}

// Gleich viele Dehnungen wie Übungen, für dieselben Bereiche. Zuerst im Stehen, dann am Boden, damit man nur einmal wechselt.
export function stretchPlan(session, settings) {
  const floor = id => (STRETCHES.find(s => s.id === id).floor ? 1 : 0);
  return dailyPlan(session, settings, STRETCHES).sort((a, b) => floor(a) - floor(b));
}
