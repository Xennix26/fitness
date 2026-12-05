import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULTS, load, save, reset, clamp, exportText, mergeBackup } from '../js/storage.js';

const fakeStore = (init = {}) => {
  const m = { ...init };
  return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; }, m };
};
const throwingStore = { getItem() { throw new Error('blocked'); }, setItem() { throw new Error('blocked'); }, removeItem() { throw new Error('blocked'); } };
const EMPTY = { settings: null, trainedDays: [], completedSinceSuggestion: 0 };

test('defaults follow the concept, beginners get 4 exercises', () => {
  assert.deepEqual(DEFAULTS(2), { lang: 'de', goal: 'fit', level: 2, work: 60, rest: 20, roundRest: 60, count: 6, rounds: 3 });
  assert.equal(DEFAULTS(1).count, 4);
});

test('empty, broken or blocked storage leads to first-run setup', () => {
  assert.deepEqual(load(fakeStore()), EMPTY);
  assert.deepEqual(load(fakeStore({ 'fba.v1': '{kaputt' })), EMPTY);
  assert.deepEqual(load(fakeStore({ 'fba.v1': '"text"' })), EMPTY);
  assert.deepEqual(load(throwingStore), EMPTY);
  assert.deepEqual(load(undefined), EMPTY);
  assert.doesNotThrow(() => save(EMPTY, throwingStore));
  assert.doesNotThrow(() => save(EMPTY, undefined));
});

test('save and load round-trip, trained days without duplicates', () => {
  const st = fakeStore();
  const state = { settings: DEFAULTS(2), trainedDays: ['2026-12-01', '2026-12-01', '2026-12-02'], completedSinceSuggestion: 3 };
  save(state, st);
  assert.deepEqual(load(st), { ...state, trainedDays: ['2026-12-01', '2026-12-02'] });
});

test('loaded settings are completed with defaults and clamped', () => {
  const st = fakeStore({ 'fba.v1': JSON.stringify({ settings: { level: 1, count: 12 }, trainedDays: 'x' }) });
  const s = load(st);
  assert.equal(s.settings.count, 8);
  assert.equal(s.settings.work, 60);
  assert.deepEqual(s.trainedDays, []);
});

test('clamp keeps values in range and on 5-second steps', () => {
  const c = clamp({ ...DEFAULTS(2), count: 12, rounds: 0, work: 7, rest: 99, roundRest: 200, level: 5 });
  assert.deepEqual([c.count, c.rounds, c.work, c.rest, c.roundRest, c.level], [8, 1, 15, 60, 180, 3]);
  assert.equal(clamp({ ...DEFAULTS(2), work: 62 }).work, 60);
});

test('blocked localStorage (getter throws) does not crash load, save or reset', () => {
  const orig = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, get() { throw new Error('SecurityError'); } });
  try {
    assert.deepEqual(load(), { settings: null, trainedDays: [], completedSinceSuggestion: 0 });
    assert.doesNotThrow(() => save({ settings: null, trainedDays: [], completedSinceSuggestion: 0 }));
    assert.doesNotThrow(() => reset());
  } finally {
    if (orig) Object.defineProperty(globalThis, 'localStorage', orig); else delete globalThis.localStorage;
  }
});

test('backup round trip adds missing days and keeps existing settings', () => {
  const phone = { settings: { ...DEFAULTS(2), goal: 'gentle' }, trainedDays: ['2026-12-03', '2026-12-04'], completedSinceSuggestion: 1 };
  const file = exportText({ settings: DEFAULTS(1), trainedDays: ['2026-12-01', '2026-12-03', 'kaputt'], completedSinceSuggestion: 0 });
  const { state, added } = mergeBackup(phone, file);
  assert.deepEqual(state.trainedDays, ['2026-12-01', '2026-12-03', '2026-12-04']);
  assert.equal(added, 1);
  assert.equal(state.settings.goal, 'gentle');
});

test('backup on a fresh phone takes the settings from the file', () => {
  const { state } = mergeBackup({ settings: null, trainedDays: [], completedSinceSuggestion: 0 }, exportText({ settings: DEFAULTS(3), trainedDays: ['2026-12-01'] }));
  assert.equal(state.settings.level, 3);
  assert.deepEqual(state.trainedDays, ['2026-12-01']);
});

test('a broken or foreign file is refused', () => {
  const s = { settings: null, trainedDays: [], completedSinceSuggestion: 0 };
  assert.throws(() => mergeBackup(s, 'kein json'));
  assert.throws(() => mergeBackup(s, '{"foo": 1}'));
});
