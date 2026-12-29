import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dailyPlan, stretchPlan, dateKey, addDays, SPLIT } from '../js/plan.js';
import { EXERCISES, STRETCHES } from '../js/exercises.js';

const byId = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
const S = { goal: 'fit', level: 2, count: 6 };
const inArea = (id, area) => byId[id].group === area;
const slots = (plan, level) => plan.reduce((n, id) => n + (byId[id].variants[level].sides ? 2 : 1), 0);

test('same session and settings give the same plan', () => {
  assert.deepEqual(dailyPlan(4, S), dailyPlan(4, S));
});

test('left and right count as two: every training fills exactly count places, no duplicates', () => {
  for (const level of [1, 2, 3]) for (const goal of ['fit', 'strength', 'endurance', 'gentle']) for (const count of [3, 4, 5, 6, 7, 8]) for (let session = 0; session < 12; session++) {
    const p = dailyPlan(session, { goal, level, count }), at = `${level}/${goal}/${count}/${session}`;
    assert.equal(slots(p, level), count, at);
    assert.equal(new Set(p).size, p.length, at);
  }
});

test('each training covers the two areas of its split day, alternating', () => {
  for (let session = 0; session < 6; session++) {
    const [a, b] = SPLIT[session % 3];
    const p = dailyPlan(session, S);
    assert.ok(inArea(p[0], a), `${session}: starts with ${a}`);
    assert.ok(p.some(id => inArea(id, b)) && p.every(id => inArea(id, a) || inArea(id, b)), `${session}: ${p}`);
  }
});

test('every area has at least 4 exercises, so 8 per training never repeat', () => {
  for (const area of SPLIT.flat()) assert.ok(EXERCISES.filter(e => e.group === area).length >= 4, area);
});

test('consecutive trainings share no exercise', () => {
  for (const goal of ['fit', 'gentle', 'endurance']) for (let session = 0; session < 30; session++) {
    const a = dailyPlan(session, { ...S, goal, count: 8 }), b = dailyPlan(session + 1, { ...S, goal, count: 8 });
    assert.deepEqual(a.filter(id => b.includes(id)), [], `${goal} ${session}`);
  }
});

test('an area goes through all its exercises before one repeats', () => {
  const seen = [0, 3, 6].flatMap(s => dailyPlan(s, { ...S, count: 4 }).filter(id => inArea(id, 'legs')));
  assert.equal(new Set(seen.slice(0, 4)).size, 4, seen.join());
});

test('an area with enough exercises for the goal uses only those', () => {
  for (let s = 2; s < 30; s += 3) for (const id of dailyPlan(s, { ...S, goal: 'endurance', count: 6 }).filter(id => inArea(id, 'cardio'))) {
    assert.ok(byId[id].goals.includes('endurance'), id);
  }
});

test('too few exercises in an area: never more than available, no duplicates', () => {
  const small = [{ id: 'l1', group: 'legs', goals: ['fit'] }, { id: 'c1', group: 'core', goals: ['fit'] }];
  assert.deepEqual(dailyPlan(0, { ...S, count: 8 }, small), ['l1', 'c1']);
});

test('dateKey uses local time and addDays crosses months', () => {
  assert.equal(dateKey(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
  assert.equal(dateKey(new Date(2027, 0, 1, 0, 5)), '2027-01-01');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});

test('as many stretches as exercises, for the areas of the day, standing before floor', () => {
  const st = Object.fromEntries(STRETCHES.map(e => [e.id, e]));
  for (const count of [3, 4, 5, 6, 7, 8]) for (const level of [1, 2, 3]) for (let session = 0; session < 60; session++) {
    const p = stretchPlan(session, { ...S, level, count }).map(id => st[id]), at = `${count}/${level}/${session}: ${p.map(e => e.id)}`;
    assert.equal(p.reduce((n, e) => n + (e.variants[level].sides ? 2 : 1), 0), count, at);
    assert.equal(new Set(p).size, p.length, at);
    assert.deepEqual([...new Set(p.map(e => e.group))].sort(), [...SPLIT[session % 3]].sort(), at);
    assert.ok(p.every((e, i) => !i || !p[i - 1].floor || e.floor), at);
  }
});

test('with 6 places every stretch gets its turn', () => {
  const seen = new Set(Array.from({ length: 60 }, (_, session) => stretchPlan(session, { ...S, count: 6 })).flat());
  assert.deepEqual(STRETCHES.map(e => e.id).filter(id => !seen.has(id)), []);
});
