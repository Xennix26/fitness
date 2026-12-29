import { test } from 'node:test';
import assert from 'node:assert/strict';
import { resolvePose, lerpPose, joints, SEG, poseAt } from '../js/figure.js';
import { EXERCISES, STRETCHES } from '../js/exercises.js';

const near = (a, b, eps = 0.5) => Math.abs(a - b) < eps;
const A = { x: 100, y: 112, torso: 180, head: 180, armL: [0, 0], armR: [0, 0], legL: [0, 0], legR: [0, 0] };
const B = { x: 100, y: 140, torso: 150, head: 150, armL: [90, 90], armR: [90, 90], legL: [-20, 40], legR: [-20, 40] };

test('lerpPose returns the ends at t=0 and t=1 and the middle at 0.5', () => {
  assert.deepEqual(lerpPose(A, B, 0), A);
  assert.deepEqual(lerpPose(A, B, 1), B);
  const m = lerpPose(A, B, 0.5);
  assert.equal(m.y, 126);
  assert.deepEqual(m.armL, [45, 45]);
  assert.deepEqual(m.legL, [-10, 20]);
});

test('lerpPose takes the short way round for angles', () => {
  const m = lerpPose({ ...A, armL: [170, 0] }, { ...A, armL: [-170, 0] }, 0.5);
  assert.ok(near(Math.abs(m.armL[0]), 180), String(m.armL[0]));
});

test('standing pose puts feet on the ground (y=180)', () => {
  const j = joints(resolvePose({ x: 100, y: 112, torso: 180, armL: [0, 0], legL: [0, 0] }));
  assert.ok(near(j.footL[1], 180) && near(j.footR[1], 180));
});

test('limb target is reached when in range, and knees bend forward', () => {
  const p = resolvePose({ x: 80, y: 140, torso: 145, armL: [90, 90], legL: { to: [104, 180], bend: -1 } });
  const j = joints(p);
  assert.ok(near(j.footL[0], 104) && near(j.footL[1], 180), j.footL.join());
  assert.ok(j.kneeL[0] > 92, `knee x ${j.kneeL[0]}`);
  assert.deepEqual(p.legR, p.legL); // fehlendes rechtes Bein = linkes
});

test('unreachable target gives a straight limb pointing at it', () => {
  const p = resolvePose({ x: 100, y: 100, torso: 180, armL: [0, 0], legL: { to: [100, 300], bend: -1 } });
  assert.ok(near(p.legL[0], 0) && near(p.legL[1], 0));
});

test('every exercise pose resolves to finite numbers and stays inside the picture', () => {
  for (const e of [...EXERCISES, ...STRETCHES]) for (const lvl of [1, 2, 3]) for (const raw of e.variants[lvl].poses) {
    const p = resolvePose(raw);
    for (const k of ['armL', 'armR', 'legL', 'legR']) assert.ok(p[k].every(Number.isFinite), `${e.id}/${lvl} ${k}`);
    const j = joints(p);
    for (const [name, [x, y]] of Object.entries(j)) {
      assert.ok(x >= 0 && x <= 200 && y >= 0 && y <= 182, `${e.id}/${lvl} ${name} ${x.toFixed(0)},${y.toFixed(0)}`);
    }
    assert.ok(j.head[1] - SEG.headR >= 0 && j.head[1] + SEG.headR <= 184, `${e.id}/${lvl} head ${j.head[1].toFixed(0)}`);
  }
});

test('poseAt stays in range, also for a first frame slightly before the start', () => {
  for (const ms of [-16, 0, 300, 999, 1000, 1500, 2999, 3000, 12345]) {
    const { i, f } = poseAt(ms, 1000, 3);
    assert.ok(i >= 0 && i <= 2 && f >= 0 && f <= 1, `ms ${ms}: i ${i}, f ${f}`);
  }
  assert.deepEqual(poseAt(-16, 1000, 3), { i: 0, f: 0 });
  assert.deepEqual(poseAt(1500, 1000, 3), { i: 1, f: 0.5 });
});

test('pictogram head floats free of the torso', () => {
  // Rumpfkappe (Breite 21, Radius 10.5) + Lücke + Kopfradius
  assert.ok(SEG.neck - 10.5 - SEG.headR >= 2, `gap ${SEG.neck - 10.5 - SEG.headR}`);
});
