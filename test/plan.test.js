import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dailyPlan, dateKey, addDays, SPLIT } from '../js/plan.js';
import { EXERCISES } from '../js/exercises.js';

const byId = Object.fromEntries(EXERCISES.map(e => [e.id, e]));
const S = { goal: 'fit', level: 2, count: 6 };
const inArea = (id, area) => byId[id].group === area;

test('same session and settings give the same plan', () => {
  assert.deepEqual(dailyPlan(4, S), dailyPlan(4, S));
});

test('plan has requested length and no duplicates for every goal and day of the split', () => {
  for (const goal of ['fit', 'strength', 'endurance', 'gentle']) for (const count of [3, 4, 6, 8]) for (let session = 0; session < 9; session++) {
    const p = dailyPlan(session, { ...S, goal, count });
    assert.equal(p.length, count, `${goal}/${count}/${session}`);
    assert.equal(new Set(p).size, count, `${goal}/${count}/${session}`);
  }
});

test('each training covers the two areas of its split day, alternating', () => {
  for (let session = 0; session < 6; session++) {
    const [a, b] = SPLIT[session % 3];
    const p = dailyPlan(session, S);
    p.forEach((id, i) => assert.ok(inArea(id, i % 2 ? b : a), `${session}: ${id} at ${i} should be ${i % 2 ? b : a}`));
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
