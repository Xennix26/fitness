import { EXERCISES } from './exercises.js';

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

// session = Anzahl Trainingstage vor heute. Jeder Bereich hat eine feste Reihenfolge, die reihum abgearbeitet wird:
// eine Übung kommt erst wieder, wenn alle anderen ihres Bereichs dran waren.
export function dailyPlan(session, { goal, level, count }, exercises = EXERCISES) {
  const areas = SPLIT[session % SPLIT.length], visit = Math.floor(session / SPLIT.length);
  const lists = areas.map((area, a) => {
    const need = Math.ceil((count - a) / 2);
    const pool = exercises.filter(e => e.group === area);
    const rnd = seeded(`${area}|${goal}|${level}`);
    const fit = shuffled(pool.filter(e => e.goals.includes(goal)), rnd);
    const list = (fit.length >= need ? fit : [...fit, ...shuffled(pool.filter(e => !fit.includes(e)), rnd)]).map(e => e.id);
    const n = Math.min(need, list.length);
    return Array.from({ length: n }, (_, i) => list[(visit * n + i) % list.length]);
  });
  const out = []; // abwechselnd Bereich 1, Bereich 2
  for (let i = 0; i < Math.max(...lists.map(l => l.length)); i++) for (const l of lists) if (l[i]) out.push(l[i]);
  return out;
}
