import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dailyPlan, dateKey, addDays } from '../js/plan.js';

// 3 Übungen pro Gruppe; je eine Gruppe hat eine Ausdauer-Übung
const mk = (id, group, goals) => ({ id, group, goals });
const DATA = ['upper', 'legs', 'core', 'full'].flatMap(g => [
  mk(`${g}1`, g, ['fit', 'endurance']), mk(`${g}2`, g, ['fit', 'strength']), mk(`${g}3`, g, ['fit']),
]);
const byId = Object.fromEntries(DATA.map(e => [e.id, e]));
const S = { goal: 'fit', level: 2, count: 6 };

test('same day and settings give the same plan', () => {
  assert.deepEqual(dailyPlan('2026-12-01', S, DATA), dailyPlan('2026-12-01', S, DATA));
});

test('plan has requested length and no duplicates', () => {
  for (const count of [3, 4, 6, 8]) {
    const p = dailyPlan('2026-12-01', { ...S, count }, DATA);
    assert.equal(p.length, count);
    assert.equal(new Set(p).size, count);
  }
});

test('groups are filled in order upper, legs, core, full', () => {
  assert.deepEqual(dailyPlan('2026-12-01', S, DATA).map(id => byId[id].group), ['upper', 'legs', 'core', 'full', 'upper', 'legs']);
  assert.deepEqual(dailyPlan('2026-12-01', { ...S, count: 3 }, DATA).map(id => byId[id].group), ['upper', 'legs', 'core']);
});

test('plans differ from the previous day most of the time', () => {
  let overlap = 0, total = 0, day = '2026-12-01';
  for (let i = 0; i < 30; i++) {
    const next = addDays(day, 1);
    const a = dailyPlan(day, { ...S, count: 4 }, DATA), b = dailyPlan(next, { ...S, count: 4 }, DATA);
    overlap += b.filter(id => a.includes(id)).length; total += 4; day = next;
  }
  assert.ok(overlap / total < 0.5, `overlap ${overlap / total}`);
});

test('goal endurance favours endurance exercises', () => {
  let withGoal = 0, without = 0, day = '2026-12-01';
  for (let i = 0; i < 60; i++) {
    for (const id of dailyPlan(day, { ...S, goal: 'endurance', count: 4 }, DATA)) byId[id].goals.includes('endurance') ? withGoal++ : without++;
    day = addDays(day, 1);
  }
  assert.ok(withGoal > without, `${withGoal} vs ${without}`);
});

test('changing count on the same day changes the plan length', () => {
  assert.equal(dailyPlan('2026-12-01', { ...S, count: 4 }, DATA).length, 4);
  assert.equal(dailyPlan('2026-12-01', { ...S, count: 7 }, DATA).length, 7);
});

test('count larger than exercises in a group still fills from other groups', () => {
  const small = DATA.filter(e => e.id.endsWith('1'));
  const p = dailyPlan('2026-12-01', { ...S, count: 8 }, small);
  assert.equal(p.length, 4); // nur 4 Übungen vorhanden: nie mehr als vorhanden, keine Duplikate
});

test('dateKey uses local time and addDays crosses months', () => {
  assert.equal(dateKey(new Date(2026, 11, 31, 23, 59)), '2026-12-31');
  assert.equal(dateKey(new Date(2027, 0, 1, 0, 5)), '2027-01-01');
  assert.equal(addDays('2026-12-31', 1), '2027-01-01');
  assert.equal(addDays('2026-03-01', -1), '2026-02-28');
});
