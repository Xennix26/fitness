import { test } from 'node:test';
import assert from 'node:assert/strict';
import { streak, isRestDay, progressionDue, applyProgression, longestStreak, withSides } from '../js/progress.js';
import { addDays, dateKey } from '../js/plan.js';

// Muster ab 2026-12-01: T = trainiert, - = nicht trainiert. Gibt [trainedDays, today] zurück; today = Tag nach dem Muster.
function days(pattern, start = '2026-12-01') {
  const trained = [];
  [...pattern].forEach((c, i) => { if (c === 'T') trained.push(addDays(start, i)); });
  return [trained, addDays(start, pattern.length)];
}

test('after 6 training days the next day is a rest day and streak stays 6', () => {
  const [d, today] = days('TTTTTT');
  assert.equal(isRestDay(d, today), true);
  assert.equal(streak(d, today), 6);
});

test('not a rest day after only 5 training days', () => {
  const [d, today] = days('-TTTTT');
  assert.equal(isRestDay(d, today), false);
});

test('rest day does not break the streak', () => {
  const [d, today] = days('TTTTTT-TTT');
  assert.equal(streak(d, today), 9);
});

test('one missed day within a week is allowed', () => {
  const [d, today] = days('TTT-TTT');
  assert.equal(streak(d, today), 6);
});

test('two missed days within 7 days restart the streak', () => {
  const [d, today] = days('TT-T-TT');
  assert.equal(streak(d, today), 2);
});

test('two missed days 8 days apart keep the streak', () => {
  const [d, today] = days('T-TTTTTTT-T');
  assert.equal(streak(d, today), 9);
});

test('today not yet trained does not count as missed, today trained counts', () => {
  const [d, today] = days('TTT');
  assert.equal(streak(d, today), 3);
  assert.equal(streak([...d, today], today), 4);
});

test('last training 60 days ago gives streak 0', () => {
  assert.equal(streak(['2026-10-01'], '2026-11-30'), 0);
  assert.equal(streak([], '2026-11-30'), 0);
});

test('a workout finished at 00:05 counts for the new day', () => {
  const finished = dateKey(new Date(2026, 11, 2, 0, 5));
  assert.equal(streak(['2026-12-01', finished], '2026-12-02'), 2);
});

test('progression is due after 6 completed workouts', () => {
  assert.equal(progressionDue(5), false);
  assert.equal(progressionDue(6), true);
});

test('applyProgression raises level or time within limits', () => {
  const s = { level: 2, work: 60, count: 6 };
  assert.deepEqual(applyProgression(s, 'level'), { level: 3, work: 60, count: 6 });
  assert.deepEqual(applyProgression(s, 'time'), { level: 2, work: 65, count: 6 });
  assert.deepEqual(applyProgression({ ...s, level: 3 }, 'level'), { ...s, level: 3 });
  assert.deepEqual(applyProgression({ ...s, work: 120 }, 'time'), { ...s, work: 120 });
});

test('longestStreak finds the best run, also after a break', () => {
  const [d] = days('TTTTT--TT');
  assert.equal(longestStreak(d), 5);
  assert.equal(longestStreak([]), 0);
  assert.equal(longestStreak(days('TTT-TTTT')[0]), 7); // ein freier Tag erlaubt
});

test('withSides doubles one-sided exercises, left first', () => {
  assert.deepEqual(withSides(['a', 'b', 'c'], id => id === 'b'), ['a', 'b@L', 'b@R', 'c']);
});
