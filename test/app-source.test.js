import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

// app.js braucht den Browser; diese Tests sichern zwei Regeln direkt im Quelltext ab.
const src = readFileSync(new URL('../js/app.js', import.meta.url), 'utf8');
const fn = name => src.slice(src.indexOf(`function ${name}(`), src.indexOf('\n}\n', src.indexOf(`function ${name}(`)));

test('training timer uses the wall clock (performance.now stops while the phone sleeps)', () => {
  assert.equal(/performance\.now\(\)/.test(src), false);
});

test('resuming after pause asks for the wake lock again', () => {
  assert.match(fn('togglePause'), /wakeLock\(\)/);
});

test('a workout counts once its last exercise has started', () => {
  assert.match(fn('showStep'), /isStretch \|\| step === run\.steps\.findLast\(x => x\.type === 'work'\)\) markTrained\(\)/);
});
