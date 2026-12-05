import { addDays } from './plan.js';

const dayNum = key => { const [y, m, d] = key.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / 864e5); };

// Serie: ein verpasster Tag pro 7 Tage ist erlaubt (flexibler Ruhetag), ein zweiter setzt zurück.
export function streak(trainedDays, today) {
  const set = new Set(trainedDays);
  const first = [...set].filter(d => d <= today).sort()[0];
  if (!first) return 0;
  let start = null, free = null;
  for (let d = first; d < today; d = addDays(d, 1)) {
    if (set.has(d)) start ??= d;
    else if (start) {
      if (free && dayNum(d) - dayNum(free) < 7) { start = null; free = null; }
      else free = d;
    }
  }
  if (set.has(today)) start ??= today;
  return start ? [...set].filter(d => d >= start && d <= today).length : 0;
}

export function isRestDay(trainedDays, today) {
  const set = new Set(trainedDays);
  if (set.has(today)) return false;
  for (let i = 1; i <= 6; i++) if (!set.has(addDays(today, -i))) return false;
  return true;
}

export const progressionDue = completed => completed >= 6;

export function applyProgression(s, choice) {
  if (choice === 'level') return { ...s, level: Math.min(3, s.level + 1) };
  return { ...s, work: Math.min(120, s.work + 5) };
}

// Längste Serie nach denselben Regeln wie streak(): für jeden Trainingstag die Serie bis dahin.
export function longestStreak(trainedDays) {
  const days = [...new Set(trainedDays)].sort();
  return days.reduce((best, d, i) => Math.max(best, streak(days.slice(0, i + 1), d)), 0);
}

// Einseitige Übungen kommen zweimal: erst links, dann rechts. Format "id@L" / "id@R".
export const withSides = (ids, isSided) => ids.flatMap(id => (isSided(id) ? [`${id}@L`, `${id}@R`] : [id]));
