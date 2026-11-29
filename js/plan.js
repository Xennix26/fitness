import { EXERCISES } from './exercises.js';

const ORDER = ['upper', 'legs', 'core', 'full'];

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

function pick(key, { goal, level, count }, exercises, avoid) {
  const rnd = seeded(`${key}|${goal}|${level}|${count}`);
  const chosen = [];
  for (let i = 0; i < Math.min(count, exercises.length); i++) {
    const free = exercises.filter(e => !chosen.includes(e.id));
    const inGroup = free.filter(e => e.group === ORDER[i % 4]);
    const pool = inGroup.length ? inGroup : free;
    const w = pool.map(e => (e.goals.includes(goal) ? 4 : 1) / (avoid.includes(e.id) ? 2 : 1));
    let r = rnd() * w.reduce((a, b) => a + b, 0), j = 0;
    while (r >= w[j] && j < pool.length - 1) r -= w[j++];
    chosen.push(pool[j].id);
  }
  return chosen;
}

export function dailyPlan(key, settings, exercises = EXERCISES) {
  return pick(key, settings, exercises, pick(addDays(key, -1), settings, exercises, []));
}
