import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EXERCISES, STRETCHES } from '../js/exercises.js';
import { CONTACT, LANGS, STRINGS, t, pickLang } from '../js/i18n.js';

const GROUPS = ['legs', 'glutes', 'core', 'back', 'arms', 'cardio'];
const GOALS = ['fit', 'strength', 'endurance', 'gentle'];

test('exercise ids are unique', () => {
  const ids = [...EXERCISES, ...STRETCHES].map(e => e.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('every exercise has valid group, goals and 3 variants with texts in all languages', () => {
  for (const e of EXERCISES) {
    assert.ok(GROUPS.includes(e.group), `${e.id} group`);
    assert.ok(e.goals.length > 0 && e.goals.every(g => GOALS.includes(g)), `${e.id} goals`);
    for (const lvl of [1, 2, 3]) {
      const v = e.variants[lvl];
      assert.ok(v, `${e.id} variant ${lvl}`);
      for (const l of LANGS) {
        assert.ok(v.name[l]?.trim(), `${e.id}/${lvl} name ${l}`);
        assert.ok(v.howto[l]?.trim(), `${e.id}/${lvl} howto ${l}`);
      }
      assert.equal(typeof v.jump, 'boolean');
    }
    assert.equal(e.variants[1].jump, false, `${e.id} level 1 must not jump`);
  }
});

test('every variant has 2 to 4 poses and a tempo', () => {
  for (const e of EXERCISES) for (const lvl of [1, 2, 3]) {
    const v = e.variants[lvl];
    assert.ok(v.poses.length >= 2 && v.poses.length <= 4, `${e.id}/${lvl} poses`);
    assert.ok(v.tempo > 0, `${e.id}/${lvl} tempo`);
  }
});

test('every UI string exists in all three languages', () => {
  for (const key of Object.keys(STRINGS.de)) for (const l of LANGS) assert.ok(STRINGS[l][key], `${l}.${key}`);
  for (const l of LANGS) assert.equal(Object.keys(STRINGS[l]).length, Object.keys(STRINGS.de).length, l);
});

test('t falls back to German, then to the key, and fills placeholders', () => {
  assert.equal(t('it', 'missing.key'), 'missing.key');
  assert.equal(t('xx', 'app.name'), STRINGS.de['app.name']);
  assert.equal(t('de', 'home.streak', { n: 5 }).includes('5'), true);
});

test('pickLang maps phone language to de/it/en', () => {
  assert.equal(pickLang('it-CH'), 'it');
  assert.equal(pickLang('en-US'), 'en');
  assert.equal(pickLang('de-CH'), 'de');
  assert.equal(pickLang('fr-CH'), 'de');
  assert.equal(pickLang(undefined), 'de');
});

test('every stretch has a valid group and texts in all languages', () => {
  for (const e of STRETCHES) assert.ok(GROUPS.includes(e.group), e.id);
  for (const e of STRETCHES) for (const l of LANGS) assert.ok(e.variants[1].name[l]?.trim() && e.variants[1].howto[l]?.trim(), `${e.id} ${l}`);
});

test('contact for the privacy page is filled in', () => {
  assert.ok(CONTACT.name.trim());
  assert.match(CONTACT.email, /^[^@\s]+@[^@\s]+\.[^@\s]+$/);
});
