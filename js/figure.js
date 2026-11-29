// Strichfigur in einem 200x200-Bild, Boden bei y=180.
// Pose: { x, y (Hüfte), torso, head?, front?, armL, armR?, legL, legR? }
// Winkel in Grad: 0 = nach unten, 90 = nach rechts, 180 = nach oben. Gliedmassen absolut, nicht relativ.
// Gliedmasse: [oben, unten] oder { to: [x, y], bend: 1 | -1 } (Zielpunkt, Gelenk wird berechnet).
export const SEG = { torso: 50, neck: 13, headR: 10, ua: 26, fa: 24, th: 34, sh: 34, shoulderW: 13, hipW: 8 };

const R = Math.PI / 180;
const dir = a => [Math.sin(a * R), Math.cos(a * R)];
const ang = (dx, dy) => Math.atan2(dx, dy) / R;
const add = (p, a, len) => { const [dx, dy] = dir(a); return [p[0] + dx * len, p[1] + dy * len]; };

function roots(p) {
  const hip = [p.x, p.y], sh = add(hip, p.torso, SEG.torso);
  if (!p.front) return { hip, sh, shL: sh, shR: sh, hipL: hip, hipR: hip };
  const [tx, ty] = dir(p.torso), n = [-ty, tx]; // senkrecht zum Rumpf
  const off = (q, w, s) => [q[0] + n[0] * w * s, q[1] + n[1] * w * s];
  return { hip, sh, shL: off(sh, SEG.shoulderW, -1), shR: off(sh, SEG.shoulderW, 1), hipL: off(hip, SEG.hipW, -1), hipR: off(hip, SEG.hipW, 1) };
}

function solve(root, limb, l1, l2) {
  if (Array.isArray(limb)) return limb;
  const [tx, ty] = limb.to, dx = tx - root[0], dy = ty - root[1];
  const dist = Math.hypot(dx, dy) || 1e-6;
  const d = Math.min(l1 + l2 - 1e-3, Math.max(Math.abs(l1 - l2) + 1e-3, dist));
  const u = [dx / dist, dy / dist], b = limb.bend ?? 1;
  const a = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
  const e = [root[0] + a * u[0] - h * u[1] * b, root[1] + a * u[1] + h * u[0] * b];
  const end = [root[0] + d * u[0], root[1] + d * u[1]];
  return [ang(e[0] - root[0], e[1] - root[1]), ang(end[0] - e[0], end[1] - e[1])];
}

export function resolvePose(p) {
  const r = roots(p);
  const armR = p.armR ?? p.armL, legR = p.legR ?? p.legL;
  return {
    front: !!p.front, x: p.x, y: p.y, torso: p.torso, head: p.head ?? p.torso,
    armL: solve(r.shL, p.armL, SEG.ua, SEG.fa), armR: solve(r.shR, armR, SEG.ua, SEG.fa),
    legL: solve(r.hipL, p.legL, SEG.th, SEG.sh), legR: solve(r.hipR, legR, SEG.th, SEG.sh),
  };
}

export function joints(p) {
  const r = roots(p);
  const limb = (root, [a, b], l1, l2) => { const m = add(root, a, l1); return [m, add(m, b, l2)]; };
  const [elbowL, handL] = limb(r.shL, p.armL, SEG.ua, SEG.fa), [elbowR, handR] = limb(r.shR, p.armR, SEG.ua, SEG.fa);
  const [kneeL, footL] = limb(r.hipL, p.legL, SEG.th, SEG.sh), [kneeR, footR] = limb(r.hipR, p.legR, SEG.th, SEG.sh);
  return { hip: r.hip, shoulder: r.sh, head: add(r.sh, p.head, SEG.neck), shL: r.shL, shR: r.shR, hipL: r.hipL, hipR: r.hipR,
    elbowL, handL, elbowR, handR, kneeL, footL, kneeR, footR };
}

const mix = (a, b, t) => a + (b - a) * t;
const mixAng = (a, b, t) => { const d = ((b - a + 540) % 360) - 180; return a + d * t; };

export function lerpPose(a, b, t) {
  if (t === 0) return a;
  if (t === 1) return b;
  const l = k => [mixAng(a[k][0], b[k][0], t), mixAng(a[k][1], b[k][1], t)];
  return { front: a.front, x: mix(a.x, b.x, t), y: mix(a.y, b.y, t), torso: mixAng(a.torso, b.torso, t), head: mixAng(a.head, b.head, t),
    armL: l('armL'), armR: l('armR'), legL: l('legL'), legR: l('legR') };
}

// ---- Zeichnen (nur Browser) ----
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; };

function drawProps(svg, props = []) {
  for (const pr of props) {
    if (pr.type === 'wall') svg.append(el('rect', { x: pr.x, y: 40, width: 8, height: 140, class: 'fig-prop' }));
    if (pr.type === 'chair') {
      const top = 180 - pr.h;
      svg.append(el('path', { d: `M${pr.x} 180 V${top} H${pr.x + pr.w} V180 M${pr.x} ${top} V${top - 38}`, class: 'fig-prop-line' }));
    }
  }
}

export function createFigure(svg, props) {
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.replaceChildren();
  svg.append(el('line', { x1: 8, y1: 181, x2: 192, y2: 181, class: 'fig-ground' }));
  drawProps(svg, props);
  const g = el('g', { class: 'fig' });
  const mk = cls => { const p = el('polyline', { class: cls }); g.append(p); return p; };
  const parts = { armL: mk('fig-far'), legL: mk('fig-far'), body: mk('fig-near'), legR: mk('fig-near'), armR: mk('fig-near') };
  const head = el('circle', { r: SEG.headR, class: 'fig-head' });
  g.append(head);
  svg.append(g);
  return pose => {
    const j = joints(pose), pts = (...ps) => ps.map(q => q.map(n => n.toFixed(1)).join(',')).join(' ');
    const far = pose.front ? 'fig-near' : 'fig-far';
    parts.armL.setAttribute('class', far); parts.legL.setAttribute('class', far);
    parts.armL.setAttribute('points', pts(j.shL, j.elbowL, j.handL));
    parts.armR.setAttribute('points', pts(j.shR, j.elbowR, j.handR));
    parts.legL.setAttribute('points', pts(j.hipL, j.kneeL, j.footL));
    parts.legR.setAttribute('points', pts(j.hipR, j.kneeR, j.footR));
    parts.body.setAttribute('points', pose.front ? pts(j.shL, j.shR, j.shoulder, j.hip, j.hipL, j.hipR, j.hip, j.shoulder) : pts(j.hip, j.shoulder));
    head.setAttribute('cx', j.head[0].toFixed(1)); head.setAttribute('cy', j.head[1].toFixed(1));
  };
}

// Pose i und Anteil f zur Zeit ms, hin und zurück (0→1→…→n→…→1→0).
// Der erste requestAnimationFrame-Zeitstempel kann knapp vor performance.now() liegen, daher max(0).
export function poseAt(ms, tempo, count) {
  const n = count - 1, cycle = (Math.max(0, ms) / tempo) % (2 * n);
  const pos = cycle <= n ? cycle : 2 * n - cycle;
  const i = Math.min(n - 1, Math.floor(pos));
  return { i, f: pos - i };
}

// Spielt die Posen hin und zurück ab. Gibt eine Stopp-Funktion zurück.
export function animate(svg, variant) {
  const draw = createFigure(svg, variant.props);
  const poses = variant.poses.map(resolvePose);
  const still = globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let raf, t0 = performance.now();
  const frame = now => {
    const { i, f } = poseAt(now - t0, variant.tempo, poses.length);
    draw(still ? poses[Math.round(i + f)] : lerpPose(poses[i], poses[i + 1], (1 - Math.cos(Math.PI * f)) / 2));
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  return () => cancelAnimationFrame(raf);
}
