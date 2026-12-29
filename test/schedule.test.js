import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildSteps, currentPhase, totalSeconds } from '../js/schedule.js';

const ids6 = ['a', 'b', 'c', 'd', 'e', 'f'];
const count = (steps, type) => steps.filter(s => s.type === type).length;

test('6 exercises, 3 rounds, 60/20/60 gives 18 work, 15 rest, 2 round rests, 1500 s', () => {
  const s = buildSteps(ids6, { work: 60, rest: 20, roundRest: 60, rounds: 3 });
  assert.equal(count(s, 'work'), 18);
  assert.equal(count(s, 'rest'), 15);
  assert.equal(count(s, 'roundRest'), 2);
  assert.equal(totalSeconds(s), 1500);
  assert.equal(s.at(-1).type, 'work');
});

test('4 exercises, 1 round, 45/15 gives no round rest and 225 s', () => {
  const s = buildSteps(['a', 'b', 'c', 'd'], { work: 45, rest: 15, roundRest: 60, rounds: 1 });
  assert.equal(count(s, 'work'), 4);
  assert.equal(count(s, 'rest'), 3);
  assert.equal(count(s, 'roundRest'), 0);
  assert.equal(totalSeconds(s), 225);
});

test('pauses carry the id, round and index of the next exercise', () => {
  const s = buildSteps(['a', 'b'], { work: 30, rest: 10, roundRest: 40, rounds: 2 });
  assert.deepEqual(s.map(x => [x.type, x.id, x.round, x.index]), [
    ['work', 'a', 1, 0], ['rest', 'b', 1, 1], ['work', 'b', 1, 1],
    ['roundRest', 'a', 2, 0], ['work', 'a', 2, 0], ['rest', 'b', 2, 1], ['work', 'b', 2, 1],
  ]);
});

test('currentPhase finds the step from elapsed time', () => {
  const s = buildSteps(ids6, { work: 60, rest: 20, roundRest: 60, rounds: 3 });
  assert.deepEqual(currentPhase(s, 0), { stepIndex: 0, remainingMs: 60000, done: false });
  assert.deepEqual(currentPhase(s, 61000), { stepIndex: 1, remainingMs: 19000, done: false });
  // nach 10 Minuten (z.B. Handy gesperrt): 5 x 80 + 60 + Rundenpause 60 + 80 = 600 -> Beginn Schritt 14
  assert.deepEqual(currentPhase(s, 600000), { stepIndex: 14, remainingMs: 60000, done: false });
  assert.deepEqual(currentPhase(s, 615500), { stepIndex: 14, remainingMs: 44500, done: false });
  assert.equal(currentPhase(s, 1500000).done, true);
  assert.equal(currentPhase(s, 9e9).done, true);
});

test('stretching comes last: 10 s to change, then 30 s per entry without rests', () => {
  const steps = buildSteps(['a', 'b'], { work: 10, rest: 5, roundRest: 20, rounds: 2 }, ['s@L', 's@R', 'c']);
  assert.deepEqual(steps.slice(-5).map(s => [s.type, s.id, s.seconds]), [['work', 'b', 10], ['stretchRest', 's@L', 10], ['stretch', 's@L', 30], ['stretch', 's@R', 30], ['stretch', 'c', 30]]);
});
