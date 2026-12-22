// Overshots de sécurité Excore II : surface B, N, H (p. 17, 32, 48), souterrain BU, NU, HU (p. 69, 71, 80, 88) et trousse à
// rouleaux (p. 55). Cotes en MILLIMÈTRES dans ce fichier (converties par les petits outils ci-dessous) ; relevé et parts supposées
// dans RELEVE-exoshot.md. Bouche à x = 0, câble vers +X ; les cliquets battent dans le plan XY, l'axe de pivot est selon Z.
import * as K from '../_ith/outils.js';
import { withFinish } from '../../viewer/materials.js';

const { THREE, MM, PI, TAU, M, fondre } = K;
const conv = (l) => l.map(([x, r]) => [x * MM, r * MM]);
/**
 * Normales des pièces tournées : `tour()` d'outils.js donne aux arêtes vives une normale d'angle constant (longueur du segment prise
 * pour l'angle), d'où des faces plates ou retournées. On la redresse ici d'après la position ; sans effet si outils.js est corrigé.
 */
function droit(o) {
  o.traverse((me) => {
    const p = me.geometry?.attributes.position, n = me.geometry?.attributes.normal;
    if (!me.isMesh || p.count <= 6) return;
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i), z = p.getZ(i), r = Math.hypot(y, z), a = n.getY(i), b = n.getZ(i);
      if (r < 1e-9 || Math.abs(a * z - b * y) < 1e-6 * r) continue;
      const nr = Math.sign(a) * Math.hypot(a, b);
      n.setXYZ(i, n.getX(i), (nr * y) / r, (nr * z) / r);
    }
    const v = (at, i) => new THREE.Vector3().fromBufferAttribute(at, i);
    for (let i = 0; i < p.count; i += 3) {
      const A = v(p, i), B = v(p, i + 1), C = v(p, i + 2), N = v(n, i).add(v(n, i + 1)).add(v(n, i + 2));
      if (B.clone().sub(A).cross(C.clone().sub(A)).dot(N) >= 0) continue;
      const nb = v(n, i + 1), nc = v(n, i + 2);
      p.setXYZ(i + 1, ...C.toArray()); p.setXYZ(i + 2, ...B.toArray()); n.setXYZ(i + 1, ...nc.toArray()); n.setXYZ(i + 2, ...nb.toArray());
    }
  });
  return o;
}
const T = (pts, m, o) => droit(K.tour(conv(pts), m, o));
const goup = (...a) => droit(K.goupille(...a)), barreR = (...a) => droit(K.barre(...a));
const TC = (pts, m, o = {}) => T(pts, m, { ...o, creux: true });
const TB = (x0, x1, ro, ri, m, c = 0.6, seg = 64) => droit(K.tube(x0 * MM, x1 * MM, ro * MM, ri * MM, m, { c: c * MM, seg }));
const F = (x0, x1, R, pas, prof, m, o = {}) => K.filet(x0 * MM, x1 * MM, R * MM, { pas: pas * MM, prof: prof * MM, m, seg: 44, ...o });
const PC = (ext, int, trous, m, o) => K.perce(conv(ext), conv(int), trous, m, o);
const rond = (x, a, r, R) => K.trou(x * MM, a, r * MM, R * MM);
const en = (o, x, y = 0, z = 0) => { const g = new THREE.Group(); g.add(o); g.position.set(x * MM, y * MM, z * MM); return g; };
const autourX = (o, a) => { const g = new THREE.Group(); g.add(o); g.rotation.x = a; return g; };

// ------------------------------------------------------------------ solides convexes ajoutés et retirés (corps fraisés)
// Un solide : faces f = [{ v, n }] et plans pl = [nx, ny, nz, d] (dehors si n·p > d). Le corps = union des pleins moins les vides.
const EPS = 1e-6;
const cote = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2] - p[3];
function boite(f) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const p of f.v) for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], p[i]); b[i + 3] = Math.max(b[i + 3], p[i]); } return b; }
const face = (v, n) => { const f = { v, n }; f.b = boite(f); return f; };
function solide(f, pl) { const b = [1e9, 1e9, 1e9, -1e9, -1e9, -1e9]; for (const q of f) for (let i = 0; i < 3; i++) { b[i] = Math.min(b[i], q.b[i]); b[i + 3] = Math.max(b[i + 3], q.b[i + 3]); } return { f, pl, b }; }
function couper(f, pl) { // [dehors, dedans]
  const d = f.v.map((p) => cote(pl, p));
  if (d.every((x) => x <= EPS)) return [null, f];
  if (d.every((x) => x >= -EPS)) return [f, null];
  const o = [[], []], n = [[], []];
  f.v.forEach((p, i) => {
    const j = (i + 1) % f.v.length, q = f.v[j];
    if (d[i] >= -EPS) { o[0].push(p); n[0].push(f.n[i]); }
    if (d[i] <= EPS) { o[1].push(p); n[1].push(f.n[i]); }
    if ((d[i] > EPS && d[j] < -EPS) || (d[i] < -EPS && d[j] > EPS)) {
      const t = d[i] / (d[i] - d[j]), m = p.map((x, k) => x + (q[k] - x) * t), nn = f.n[i].map((x, k) => x + (f.n[j][k] - x) * t);
      for (const k of [0, 1]) { o[k].push(m); n[k].push(nn); }
    }
  });
  return [0, 1].map((k) => (o[k].length > 2 ? face(o[k], n[k]) : null));
}
const loin = (a, b) => [0, 1, 2].some((i) => a[i] > b[i + 3] + EPS || a[i + 3] < b[i] - EPS);
function trier(l, s, garde) { // garde 0 : ce qui est dehors ; 1 : ce qui est dedans
  const out = [];
  for (const f of l) {
    if (loin(f.b, s.b)) { if (!garde) out.push(f); continue; }
    let c = f; const dehors = [];
    for (const pl of s.pl) { const [o, i] = couper(c, pl); if (o) dehors.push(o); c = i; if (!c) break; }
    if (garde) { if (c) out.push(c); } else out.push(...(c ? dehors : [f]));
  }
  return out;
}
function corps(pleins, vides, m) {
  const pos = [], nor = [], faces = [];
  const sortir = (f, s) => faces.push([f, s]);
  pleins.forEach((s, i) => { let l = s.f; pleins.forEach((q, j) => { if (j !== i) l = trier(l, q, 0); }); vides.forEach((q) => { l = trier(l, q, 0); }); l.forEach((f) => sortir(f, 1)); });
  vides.forEach((s, i) => pleins.forEach((p, j) => {
    let l = trier(s.f, p, 1);
    for (let q = 0; q < j; q++) l = trier(l, pleins[q], 0);
    vides.forEach((q, r) => { if (r !== i) l = trier(l, q, 0); });
    l.forEach((f) => sortir(f, -1));
  }));
  // sommets posés au milieu de l'arête d'une voisine : on les y ajoute, sinon des points de lumière percent les joints
  const vu = new Set(), som = [];
  for (const [f] of faces) for (const p of f.v) { const c = p.map((x) => Math.round(x * 2e4)).join(); if (!vu.has(c)) { vu.add(c); som.push(p); } }
  som.sort((a, b) => a[0] - b[0]);
  const debut = (x) => { let a = 0, b = som.length; while (a < b) { const m = (a + b) >> 1; if (som[m][0] < x) a = m + 1; else b = m; } return a; };
  const e = 1e-4, pose3 = (p, n, s) => { const l = Math.hypot(...n) || 1; pos.push(...p.map((x) => x * MM)); nor.push(...n.map((x) => (x * s) / l)); };
  for (const [f, s] of faces) {
    const v = [], n = [];
    f.v.forEach((p, i) => {
      const j = (i + 1) % f.v.length, q = f.v[j], d = q.map((x, k) => x - p[k]), L = Math.hypot(...d), sur = [];
      if (L < 1e-5) return;
      v.push(p); n.push(f.n[i]);
      const xb = Math.max(p[0], q[0]) + e, y0 = Math.min(p[1], q[1]) - e, y1 = Math.max(p[1], q[1]) + e, z0 = Math.min(p[2], q[2]) - e, z1 = Math.max(p[2], q[2]) + e;
      for (let k = debut(Math.min(p[0], q[0]) - e); k < som.length && som[k][0] <= xb; k++) {
        const w = som[k]; if (w[1] < y0 || w[1] > y1 || w[2] < z0 || w[2] > z1) continue;
        const t = ((w[0] - p[0]) * d[0] + (w[1] - p[1]) * d[1] + (w[2] - p[2]) * d[2]) / L;
        if (t > 2e-4 && t < L - 2e-4 && Math.hypot(w[0] - p[0] - (d[0] * t) / L, w[1] - p[1] - (d[1] * t) / L, w[2] - p[2] - (d[2] * t) / L) < e) sur.push([t / L, w]);
      }
      for (const [t, w] of sur.sort((a, b) => a[0] - b[0])) { v.push(w); n.push(f.n[i].map((x, k) => x + (f.n[j][k] - x) * t)); }
    });
    if (v.length < 3) continue;
    if (v.length === f.v.length) { for (let i = 1; i + 1 < v.length; i++) for (const k of [0, i, i + 1]) pose3(v[k], n[k], s); continue; }
    const moy = (l) => [0, 1, 2].map((k) => l.reduce((t, x) => t + x[k], 0) / l.length), c = moy(v), cn = moy(n);
    v.forEach((p, i) => { const j = (i + 1) % v.length; pose3(c, cn, s); pose3(p, n[i], s); pose3(v[j], n[j], s); });
  }
  // orientation : chaque triangle regarde du côté de sa normale
  for (let i = 0; i < pos.length; i += 9) {
    const u = [0, 1, 2].map((k) => pos[i + 3 + k] - pos[i + k]), w = [0, 1, 2].map((k) => pos[i + 6 + k] - pos[i + k]);
    const z = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]];
    if (z[0] * (nor[i] + nor[i + 3] + nor[i + 6]) + z[1] * (nor[i + 1] + nor[i + 4] + nor[i + 7]) + z[2] * (nor[i + 2] + nor[i + 5] + nor[i + 8]) < 0) {
      for (let k = 0; k < 3; k++) { [pos[i + 3 + k], pos[i + 6 + k]] = [pos[i + 6 + k], pos[i + 3 + k]]; [nor[i + 3 + k], nor[i + 6 + k]] = [nor[i + 6 + k], nor[i + 3 + k]]; }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return K.maille(g, m, true);
}
/** Solide tourné convexe : profil [[x, r], …] concave vers l'axe. */
function rev(pr, n = 72) {
  const f = [], pl = [], at = ([x, r], a) => [x, r * Math.cos(a), r * Math.sin(a)];
  for (let i = 0; i + 1 < pr.length; i++) {
    const [p, q] = [pr[i], pr[i + 1]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l, nr = (q[0] - p[0]) / l;
    for (let k = 0; k < n; k++) {
      const a = (k * TAU) / n, b = ((k + 1) * TAU) / n, c = (a + b) / 2, N = (t) => [nx, nr * Math.cos(t), nr * Math.sin(t)];
      f.push(face([at(p, a), at(q, a), at(q, b), at(p, b)].filter((_, j) => (j === 0 || j === 3 ? p[1] > 0 || j === 0 : q[1] > 0 || j === 1)), [N(a), N(a), N(b), N(b)].slice(0, p[1] > 0 && q[1] > 0 ? 4 : 3)));
      const h = Math.cos((b - a) / 2), v = [nx * h, nr * Math.cos(c), nr * Math.sin(c)], w = at(p, a), e = Math.hypot(...v);
      pl.push([...v.map((t) => t / e), (v[0] * w[0] + v[1] * w[1] + v[2] * w[2]) / e]);
    }
  }
  for (const [p, s] of [[pr[0], -1], [pr[pr.length - 1], 1]]) {
    pl.push([s, 0, 0, s * p[0]]);
    if (p[1] > 0) f.push(face(Array.from({ length: n }, (_, k) => at(p, (k * TAU) / n)), Array(n).fill([s, 0, 0])));
  }
  return solide(f, pl);
}
/** Prisme convexe : contour [[x, y, nx?, ny?], …] (sens direct) étiré de z0 à z1. */
function prisme(pts, z0, z1) {
  const f = [], pl = [], n = pts.length;
  pts.forEach((p, i) => {
    const q = pts[(i + 1) % n], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy), N = [dy / l, -dx / l, 0];
    if (l < 1e-9) return;
    const lisse = (u) => (u[2] == null || u[2] * N[0] + u[3] * N[1] < 0.9 ? N : [u[2], u[3], 0]);
    f.push(face([[p[0], p[1], z0], [q[0], q[1], z0], [q[0], q[1], z1], [p[0], p[1], z1]], [lisse(p), lisse(q), lisse(q), lisse(p)]));
    pl.push([...N, N[0] * p[0] + N[1] * p[1]]);
  });
  for (const [z, s] of [[z0, -1], [z1, 1]]) { f.push(face(pts.map((p) => [p[0], p[1], z]), Array(n).fill([0, 0, s]))); pl.push([0, 0, s, s * z]); }
  return solide(f, pl);
}
/** Contour oblong (rayon des coins c) centré sur y : x0 à x1, largeur w. */
function oblong(x0, x1, w, c = w / 2, y = 0, n = 10) {
  const h = w / 2, o = [];
  for (const [cx, cy, t] of [[x1 - c, y + h - c, 0], [x0 + c, y + h - c, 1], [x0 + c, y - h + c, 2], [x1 - c, y - h + c, 3]]) for (let i = 0; i <= n; i++) { const a = ((t + i / n) * PI) / 2, u = [Math.cos(a), Math.sin(a)]; const p = [cx + c * u[0], cy + c * u[1], ...u], d = o[o.length - 1]; if (!d || Math.hypot(d[0] - p[0], d[1] - p[1]) > 1e-6) o.push(p); }
  if (Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) < 1e-6) o.pop();
  return o;
}
/** Déplace un solide : fonction linéaire L sur les vecteurs, puis translation t. */
function bouger(s, L, t = [0, 0, 0]) {
  return solide(s.f.map((f) => face(f.v.map((p) => L(p).map((x, i) => x + t[i])), f.n.map(L))), s.pl.map(([a, b, c, d]) => { const n = L([a, b, c]); return [...n, d + n[0] * t[0] + n[1] * t[1] + n[2] * t[2]]; }));
}
const zVersY = (s) => bouger(s, ([x, y, z]) => [x, z, -y]); // prisme selon Z → selon Y
const trouZ = (x, y, r, z0, z1, n = 32) => bouger(rev([[z0, r], [z1, r]], n), ([a, b, c]) => [b, c, a], [x, y, 0]);
/** Garde la part du solide sous chaque plan [nx, ny, nz, d] (méplats). */
function meplat(s, plans) {
  for (const p of plans) {
    const n = p.slice(0, 3), a = Math.abs(n[0]) < 0.8 ? [1, 0, 0] : [0, 1, 0];
    const cr = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    let u = cr(n, a); u = u.map((x) => x / Math.hypot(...u)); const w = cr(n, u), G = 2000;
    let c = face([[-G, -G], [G, -G], [G, G], [-G, G]].map(([i, j]) => n.map((x, k) => x * p[3] + u[k] * i + w[k] * j)), Array(4).fill(n));
    for (const q of s.pl) { c = couper(c, q)[1]; if (!c) break; }
    s = solide([...s.f.map((f) => couper(f, p)[1]).filter(Boolean), ...(c ? [c] : [])], [...s.pl, p]);
  }
  return s;
}
const carre = (h, axes = 'yz') => [...axes].flatMap((c) => (c === 'y' ? [[0, 1, 0, h], [0, -1, 0, h]] : [[0, 0, 1, h], [0, 0, -1, h]]));
const incline = (x0, h0, x1, h1, axes = 'yz') => { const l = Math.hypot(x1 - x0, h1 - h0), a = -(h1 - h0) / l, b = (x1 - x0) / l, d = a * x0 + b * h0; return [...axes].flatMap((c) => [1, -1].map((s) => (c === 'y' ? [a, s * b, 0, d] : [a, 0, s * b, d]))); };

// ------------------------------------------------------------------ matières de chaque planche
let CITRON;
const citron = () => (CITRON ??= Object.assign(M('jauneJoint').clone(), { name: 'caoutchoucCitron', color: new THREE.Color(0xb3aa10) })); // joints jaune-vert des p. 71, 80, 88
// Noirs de la p. 69 : trois brunissages voisins (corps, pièces tournées, cliquets) pour que les pièces se séparent à l'œil.
const NOIRS = {}, noir = (n, color, metalness, roughness, o) => () => (NOIRS[n] ??= withFinish(Object.assign(new THREE.MeshStandardMaterial({ color, metalness, roughness }), { name: n, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), 'oxide', { tint: 0.18, rough: 0.3, wave: 0.001, fine: 0.015, env: 2.3, large: 0.22, ...o }));
const noirCorps = noir('noirCorps', 0x343736, 0.72, 0.36), noirTourne = noir('noirTourne', 0x4c504f, 0.8, 0.32), noirCliquet = noir('noirCliquet', 0x7d827f, 0.72, 0.38);
const TEINTES = {
  P017: { evase: true, c: 'bruni', cl: 'noir', e: 'acierFonce', n: 'bruni', col: 'olive', axe: 'noir', g: 'acierFonce' },
  P071: { c: 'bruni', cl: 'noir', e: 'acierFonce', n: 'bruni', col: 'bruni', axe: 'acierFonce', g: 'acierFonce', j: citron, but: 'acierFonce', ec: 'acierFonce' },
  P069: { c: 'noir', c1: noirCorps, c2: noirTourne, cl: noirCliquet, e: 'acier', n: 'laiton', col: noirCorps, axe: 'usine', g: 'laiton', j: citron, but: 'grisBleu', ec: 'acier' },
  N: { c: 'olive', cl: 'usine', e: 'zingueJaune', n: 'olive', col: 'olive', axe: 'bruni', g: 'laiton', j: citron, but: 'usine', ec: 'olive' },
};

// ------------------------------------------------------------------ émerillon de câble 3760016262 (commun à toutes les tailles)
// x0 : face du corps (ou de la barre) où s'appuie le collier.
function emerillon(x0, t) {
  const s = x0 + 18.1; // épaulement du boulon à œil, au ras du collier
  const dome = Array.from({ length: 9 }, (_, i) => [24.2 + 14.3 * Math.sin((i * PI) / 16), 14.3 * Math.cos((i * PI) / 16)]); dome[8][1] = 0;
  const oeil = bouger(rev([[0, 13.6], [0.7, 14.3], ...dome]), (v) => v, [s, 0, 0]);
  const gorge = (k) => { const a = 0.6, c = Math.cos(a), n = Math.sin(a) * k; return bouger(rev([[0, 5.2], [60, 5.2]], 36), ([x, y, z]) => [x * c - z * n, y, x * n + z * c], [s + 19, 0, 0]); };
  const boulon = fondre(corps([oeil], [trouZ(s + 19, 0, 5.2, -30, 30, 36), gorge(1), gorge(-1)], t.c),
    T([[s - 70, 0], [s - 70, 5.2], [s - 69, 5.75], [s - 36, 5.75], [s - 35, 6.25], [s + 1, 6.25], [s + 1, 0]], t.c, { seg: 40 }), F(s - 69.3, s - 36, 6.35, 1.27, 0.6, t.c, { forme: 'v', seg: 32 }));
  const ri = 6.7, collier = fondre(TC([[x0 - 18.6, 11], [x0 - 17.8, 11.6], [x0 - 3, 11.6], [x0 - 2.6, 11], [x0, 11], [x0, 14.7], [x0 + 3, 14.7], [x0 + 3, 13.5], [x0 + 17.2, 13.5], [x0 + 17.9, 12.8], [x0 + 17.9, ri], [x0 - 18.6, ri]], t.col), F(x0 - 18, x0 - 3, 12.35, 1.8, 0.75, t.col, { forme: 'v' }));
  const rm = 9.2, rl = fondre(TB(x0 - 27.6, x0 - 25, 11.7, ri, 'inox', 0.4, 48), TB(x0 - 21.4, x0 - 18.8, 11.7, ri, 'inox', 0.4, 48), TB(x0 - 23.9, x0 - 22.5, rm + 1.7, rm - 1.7, 'laiton', 0.15, 40),
    Array.from({ length: 14 }, (_, i) => billette((x0 - 23.2) * MM, rm * MM * Math.cos((i * TAU) / 14), rm * MM * Math.sin((i * TAU) / 14))));
  const ec = [0, 1].map((i) => fondre(K.ecrou((x0 - 38.9 - i * 11.3) * MM, (x0 - 27.8 - i * 11.3) * MM, 0.01905, 0.0127, t.e)));
  const manchon = (x) => { // Nicopress ovale : deux passages de câble de 3/16
    const n = 48, L = 22.6, c = 3.9, r = 4.4, g = [], taille0 = t.evase ? 0.77 : 0.985; // évasé seulement sur la p. 17
    const shape = new THREE.Shape(); const pt = [];
    for (let i = 0; i <= n; i++) { const a = (i / n) * TAU, u = Math.cos(a), v = Math.sin(a); const y = v * r + Math.sign(Math.abs(v) < 1e-9 ? 0 : v) * c; pt.push([r * u, y]); if (Math.abs(v) < 1e-9) pt.pop(); }
    // section à deux lobes : la taille se creuse entre les deux passages (p. 69)
    const taille = (y) => Math.sign(y[0]) * (Math.abs(y[0]) - 1.25 * Math.cos(Math.min(1, Math.abs(y[1]) / c) * PI / 2) ** 2), cote = (s2) => Array.from({ length: 13 }, (_, i) => [s2 * r, s2 * (-c + (2 * c * i) / 12)]);
    const haut = pt.filter((q) => q[1] > c + 0.01), bas = pt.filter((q) => q[1] < -c - 0.01);
    shape.setFromPoints([...cote(1), ...haut, ...cote(-1), ...bas].map((q) => (Math.abs(q[1]) <= c + 1e-6 ? new THREE.Vector2(taille(q), q[1]) : new THREE.Vector2(...q))));
    for (const s2 of [1, -1]) { const h = new THREE.Path(); h.absarc(0, s2 * 3.3, 2.55, 0, TAU, true); shape.holes.push(h); }
    const geo = new THREE.ExtrudeGeometry(shape, { depth: L, bevelEnabled: false, steps: 12, curveSegments: 20 });
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) { const z = (p.getZ(i) / L) * 2 - 1, k = taille0 + (1 - taille0) * z * z; p.setXY(i, p.getX(i) * k, p.getY(i) * k); }
    geo.computeVertexNormals(); geo.rotateY(PI / 2); geo.scale(MM, MM, MM); geo.translate(x * MM, 0, 0);
    const lisse = K.S.creaseNormals(geo, 0.6), N = lisse.attributes.normal; for (let i = 0; i < N.count; i++) if (Math.hypot(N.getX(i), N.getY(i), N.getZ(i)) < 0.5) N.setXYZ(i, 0, N.getY(i) || 1, 0);
    g.push(K.maille(lisse, t.n, true));
    return fondre(g);
  };
  return { boulon, collier, roulement: rl, ecrous: ec, manchons: [manchon(s + 39), manchon(s + 63.4)], haut: s + 86, oeil: s };
}
/** Bout creux qui reçoit l'émerillon (x1 : face) : alésage fileté, chambre des écrous et de graisse. */
const chambre = (x1, x0) => [[x0, 4.2], [x1 - 60, 4.2], [x1 - 58, 11.5], [x1 - 1, 11.5], [x1, 12.6]];
const BILLE = new THREE.SphereGeometry(0.0019, 16, 10);
const billette = (x, y, z) => { const o = new THREE.Mesh(BILLE, M('poli')); o.position.set(x, y, z); return o; };
const graisseurEn = (x, m, a = 0.95) => fondre(K.radial(K.S.group(K.sixpans(0, 0.003, 0.0072, 0, m),
  T([[3, 3], [5.5, 2.1], [7, 2.1], [8.5, 3.1], [9.8, 2.6], [10.8, 1.2], [10.8, 0]], m, { seg: 28 })), x * MM, 0.0041, a));

// ------------------------------------------------------------------ tête à cliquets
// Cotes en mm de la tête B (3760016295), mesurées p. 71 ; la tête N (3760016244) est à l'échelle 1,27.
const TETE = { L: 244, bout: 20, pivot: 107.7, gp: 136.5, res: 146, s: 18.27 };
const U = 0.2295; // mm par pixel du dessin des cliquets
/** Cliquet de levage : contour relevé sur la p. 71 (u : depuis le dos, v : depuis la pointe). levre : bec du bout haut (p. 17, 71). */
function cliquet(k, m, { levre = false, studs = [0] } = {}) {
  const P2 = ([u, v]) => [(TETE.bout + v * U) * k, (16.75 - u * U) * k], h = 7.2 * k;
  const ext = (pts, trous, z0, z1) => {
    const s = new THREE.Shape(pts.map((p) => new THREE.Vector2(...P2(p))));
    for (const [u, v, r] of trous) { const h2 = new THREE.Path(), c = P2([u, v]); h2.absarc(c[0], c[1], r, 0, TAU, true); s.holes.push(h2); }
    const g = new THREE.ExtrudeGeometry(s, { depth: z1 - z0, bevelEnabled: false, curveSegments: 28 }); g.translate(0, 0, z0); g.scale(MM, MM, MM); return K.maille(g, m);
  };
  const haut = levre ? [[0, 547], [-17, 547], [-17, 575], [21, 575]] : [[0, 566], [9, 575], [21, 575]];
  const dos = ext([[0, 42], ...haut, [21, 334], [70, 334], [70, 272], [28, 122], [28, 49], [53, 53], [53, 24], [36, 0]], [], -h, h);
  const arc = []; // lobe percé, à mi-épaisseur : les deux cliquets se croisent sur l'axe
  for (let i = 0; i <= 16; i++) { const a = -PI / 2 + 0.06 + (i / 16) * 1.72; arc.push([73 + 48 * Math.cos(a), 382 + 48 * Math.sin(a)]); }
  const lobe = ext([[21, 334], [70, 334], ...arc, [99, 519], [91, 519], [83, 467], [76, 452], [66, 445], [57, 447], [49, 455], [21, 500]], [[73, 382, 6.5 * k]], 0.15 * k, h);
  const tet = studs.map((z) => en(K.tourner(barreR(-0.0022 * k, 0.0022 * k, (studs.length > 1 ? 1.75 : 2.5) * k * MM, m, { c: 0.0003, seg: 24 }), 'y'), TETE.res * k, 9.8 * k, z * k));
  return fondre(dos, lobe, tet);
}
const NEZ = (x) => [rev([[-1, 16.4], [6, 12.4]], 48), rev([[-1, 12.4], [x, 12.4]], 48)];
/** Corps de tête. type : 'S' (p. 17, 71 : poches des barres de libération, épaulé), 'U' (p. 69), 'N' (p. 32, 48, 80, 88). */
function tete(k, type, cou, taraud, m, { goupilles = false } = {}) {
  const { L, pivot, gp, s } = TETE, c = cou / k, ta = taraud / k, S = type === 'S', R1 = s / Math.cos(PI / 6), R2 = s / Math.cos(PI / 9);
  const ep = S ? 131 : 144;
  const pleins = [rev([[90, c], [L - 1.4, c], [L, c - 1.4]])];
  if (S) pleins.push(meplat(rev([[25, R2], [ep - 0.8, R2], [ep, R2 - 0.8]]), carre(s)), meplat(rev([[0, 18.7], [13, R1], [29.5, R1], [33.5, R2 - 0.2]]), [...carre(s, 'z'), ...incline(0, 15.8, 13, s, 'z')]));
  else pleins.push(meplat(rev(type === 'U' ? [[0, 17.2], [2, 18.6], [7, R1], [ep - 7, R1], [ep, c - 0.3]] : [[0, R1 - 0.7], [0.7, R1], [ep - 7, R1], [ep, c - 0.3]]), [...carre(s), ...(type === 'U' ? incline(0, 14.8, 13, s) : [])]));
  const haut = S ? 158 : type === 'U' ? 162 : 172, fente = oblong(17, haut, 15, 7.4).filter((p) => p[0] > 60);
  const vides = [zVersY(prisme([[17, 7.5], [17, -7.5], ...fente.filter((p) => p[1] < 0).sort((a, b) => a[0] - b[0]), ...fente.filter((p) => p[1] >= 0).sort((a, b) => b[0] - a[0])], -40, 40)), ...NEZ(66),
    rev([[100, ta], [L + 1, ta]], 48), rev([[L - 1.6, ta - 0.4], [L + 0.2, ta + 1.6]], 48), trouZ(gp, 0, 3.25 / k, -40, 40, 28), prisme(oblong(17.7, 30.5, 8.6), -40, 40),
    zVersY(trouZ(212, 0, 4.85 / k, 0, 40, 28))];
  if (S) {
    vides.push(prisme(oblong(101.2, 124, 13.1), -40, 40), prisme(oblong(67, 120.5, 18.8, 2.4), 13.8, 40), prisme(oblong(67, 120.5, 18.8, 2.4), -40, -13.8), prisme(oblong(67.4, 76.5, 16.6, 2.2), -40, 40));
  } else {
    vides.push(prisme(oblong(101.2, 118, 13.1), -40, 40), prisme(oblong(97, 122.4, 21.4), 12.3, 40), prisme(oblong(97, 122.4, 21.4), -40, -12.3), prisme(oblong(57, 81, 13), -40, 40));
    if (type === 'N') vides.push(zVersY(trouZ(9.4, 0, 3.5 / k, -40, 40, 28)));
    if (goupilles) for (const a of [1, 3, 5, 7]) vides.push(bouger(rev([[17.4 / k, 2.45 / k], [40, 2.45 / k]], 24), ([x, y, z]) => { const q = (a * PI) / 4, C = Math.cos(q), D = Math.sin(q); return [y, x * C - z * D, x * D + z * C]; }, [28 / k, 0, 0]));
  }
  const g = corps(pleins, vides, m); g.scale.setScalar(k);
  return fondre(g, F((178) * k, L * k - 1, taraud - 0.15, taraud > 8 ? 2.54 : 2.1, 0.9, m, { interne: true, forme: 'v', seg: 32 }));
}
/** Pièces du mécanisme communes, à leur place : ressort(s), goupille, axe, rondelles, anneau. */
const ressortCliquets = (k, z = 0, fin = false) => fondre(en(K.tourner(K.ressort(-0.0119 * k, 0.0119 * k, (fin ? 2.75 : 3.8) * k * MM, (fin ? 0.42 : 0.55) * k * MM, fin ? 9 : 8, 'ressort', { rad: 7, tour: 20 }), 'y'), TETE.res * k, 0, z * k));
const goupilleTete = (k, L, m) => fondre(en(goup(0.003175, L * MM, m), TETE.gp * k));
function axePivot(k, m, rondelleTete) { // axe à tête (N, H et p. 69), gorge de l'anneau au bout
  const r = 6.35 * k, t = rondelleTete ? 14.5 : 12.4, z = (v) => v * k;
  return fondre(en(K.tourner(T([[z(-17.6), 0], [z(-17.6), r - 0.8], [z(-17), r], [z(-16.4), r], [z(-16.4), r - 1], [z(-15.2), r - 1], [z(-15.2), r], [z(t), r], [z(t), z(9.6)], [z(17.6), z(9.6)], [z(18.2), z(9)], [z(18.2), 0]], m, { seg: 48 }), '-z').rotateY(PI), TETE.pivot * k));
}
const retenue = (k, cote2, m = 'acierFonce') => fondre(en(K.tourner(TB(cote2 > 0 ? 12.4 * k : -14.9 * k, cote2 > 0 ? 14.4 * k : -12.4 * k, 9.8 * k, 6.5 * k, m, 0.4, 48), 'z'), TETE.pivot * k));
const anneau = (k, m = 'acier') => fondre(en(K.tourner(TC([[-16.2 * k, 5.5 * k], [-16.2 * k, 7 * k], [-15.4 * k, 7 * k], [-15.4 * k, 5.5 * k]], m, { seg: 40, arc: TAU * 0.78, a0: 0.5 }), 'z'), TETE.pivot * k));
const cliquets = (k, m, o) => [cliquet(k, m, o), autourX(cliquet(k, m, o), PI)].map((c) => fondre(c));
/** Barre de libération : plaque percée, coudée, dans la poche du méplat. */
function barreLib(m) {
  const g = corps([prisme(oblong(78.5, 117.1, 18, 3.6), 14.05, 17.1), prisme(oblong(79, 97, 17.99, 1), 16, 18.1)], [trouZ(TETE.pivot, 0, 6.5, 0, 40, 40)], m);
  return fondre(g);
}
function manchonProtection(m) {
  const e = meplat(rev([[115.3, 20.2], [118.6, 21.9], [139, 21.9], [145.3, 20.2]]), [...carre(21.2), ...incline(136, 21.2, 145.3, 19.95)]);
  return fondre(corps([e], [rev([[110, 19.7], [150, 19.7]]), trouZ(128, 0, 2.6, -40, 40, 28), zVersY(trouZ(128, 0, 2.6, -40, 40, 28))], m));
}

// ------------------------------------------------------------------ coulisse et barre de charge
const SURF = {
  B: { k: 1, L: 244, cou: 16.3, tar: 7.15, tige: [54, 316, 8.9, 11.9, 11], ecrou: [22.2, 12.3], pas: 2.12, tube: [426, 464, 17, 12.7], manchon: [177, 240, 21, 17.4], barre: [757, 37, 12.6] },
  N: { k: 1.27, L: 309.9, cou: 22, tar: 9.53, tige: [62, 489, 10.6, 14.9, 14], ecrou: [28.6, 16.3], pas: 2.54, tube: [606, 526, 22.5, 16], manchon: [226, 374, 27.3, 23], barre: [757, 45, 15.8] },
};
function vis34(x0, L, d, m) { // filet arrondi à grand pas des barres et corps
  return F(x0, x0 + L, d, 7.6, 1.5, m);
}
function tubeCoulisse(d, m) {
  const [x, L, R, ri] = d.tube, [,, rt] = d.tige, a = x + 5, b = x + L;
  const e = [[x, R - 4.2], [x + 0.01, R - 3.6], [a - 0.01, R - 3.6], [a, R - 0.8], [a + 0.8, R], [b - 0.8, R], [b, R - 0.8]], i = [[x, rt + 0.45], [x + 24, rt + 0.45], [x + 24, ri], [b - d.barre[1] - 6, ri], [b - d.barre[1] - 5, d.barre[2] - 1.4], [b - 0.6, d.barre[2] - 1.4], [b, d.barre[2]]];
  const tr = []; for (const X of [x + 34, x + 78, b - 72]) for (const s of [0, PI]) tr.push(rond(X, s + (X === x + 34 ? 0.0 : PI / 2) + 0.35, X === x + 34 ? 4.6 : 3.4, R));
  return fondre(PC(e, i, tr, m));
}
function tigeCoulisse(d, m) {
  const [f, L, r, rt, h] = d.tige, x = d.L - f, y = x + L;
  return fondre(T([[x, 0], [x, d.tar - 1.6], [x + 1.2, d.tar - 0.95], [x + f + 14, d.tar - 0.95], [x + f + 14, d.tar - 0.4], [x + f + 18, d.tar - 0.4], [x + f + 19.5, r], [y - h - 2, r], [y - h, r + 1.2], [y - h, rt], [y - 1, rt], [y, rt - 1], [y, 0]], m, { seg: 56 }), F(x + 1, x + f + 14, d.tar, d.pas, 0.9, 'filetHuile', { forme: 'v' }));
}
const ecrouJam = (d, m) => fondre(K.ecrou((d.L + 0.2) * MM, (d.L + 0.2 + d.ecrou[1]) * MM, d.ecrou[0] * MM, 2 * d.tar * MM, m));
function barreCharge(d, m, chanfrein) {
  const x = d.tube[0] + d.tube[1], [L, f, r] = d.barre, R = d.tube[2], y = x + L, c = chanfrein;
  const e = [[x - f, r - 2.4], [x - f + 1.5, r - 1.5], [x - 0.02, r - 1.5], [x, R - 1], [x + 1, R], [y - c, R], [y, Math.max(R - c * 0.9, 14.4)]];
  return { obj: fondre(PC(e, [[x - f, 0.01], [y - 84, 0.01], [y - 80, 4.2], ...chambre(y, y - 80).slice(1)], [rond(y - 70, 0.95, 6.6, R)], m), vis34(x - f + 1, f - 3, r, m), F(y - 24, y - 0.6, 11.55, 1.8, 0.65, m, { interne: true, forme: 'v', seg: 36 })), y };
}
function manchonLiberation(d, m, N) {
  const [x, L, R, ri] = d.manchon, y = x + L, tr = [];
  for (const s of [0, PI]) {
    if (N) { tr.push(K.lumiere((x - 9) * MM, (x + 34) * MM, 0.75 + s, 0.0075, R * MM), K.lumiere((x + 18) * MM, (x + 58) * MM, 1.45 + s, 0.0065, R * MM)); } else tr.push(K.lumiere((y - 30) * MM, (y + 9) * MM, 0.6 + s, 0.008, R * MM));
  }
  return fondre(PC([[x, R - 0.8], [x + 0.8, R], [y - 0.8, R], [y, R - 0.8]], [[x, ri + 0.6], [x + 0.6, ri], [y - 0.6, ri], [y, ri + 0.6]], tr, m));
}
const visPression = (k, cou, m) => { // 3/8 x 5/8, six pans creux, dans le cou
  const g = T([[-15.9, 0], [-15.9, 3], [-14.6, 4.1], [-0.6, 4.1], [0, 3.6], [0, 2.4], [-5, 2.4], [-5, 0]], m, { seg: 30 });
  return fondre(K.radial(K.S.group(g, F(-14.8, -0.5, 4.72, 1.5, 0.6, m, { forme: 'v', seg: 30 })), 212 * k * MM, (cou - 0.3) * MM, 0));
};
function goupilleSecurite(k, y0, m = 'acier') { // goupille à billes avec bouton et anneau, p. 32 et 48
  const g = K.S.group(T([[-58, 0], [-58, 2.2], [-57, 3.1], [0, 3.1], [0, 5.6], [2.2, 5.6], [2.2, 4.3], [14, 4.3], [14, 8.2], [15, 9], [17.6, 9], [18.6, 8.2], [18.6, 3], [22, 2.6], [22, 0]], m, { seg: 40 }));
  for (const z of [1, -1]) g.add(K.bille(0.0013, 'poli', [-0.0545, 0, z * 0.0027]));
  const an = K.maille(new THREE.TorusGeometry(0.0095, 0.00085, 10, 44), m); an.position.set(0.029, 0, 0); g.add(an);
  return fondre(K.radial(g, 9.4 * k * MM, y0 * MM, 0));
}
function outilLiberation(k, z, m) { // clé en T, lame dans la fenêtre basse (au dos)
  const g = [K.S.group(new THREE.Mesh(new THREE.BoxGeometry(0.0115, 0.0042, 0.034), M(m)))]; g[0].position.z = 0.017;
  g.push(K.tourner(TB(-3, 3, 11, 1, m, 0.8, 40), 'z').translateZ(-0.003), K.tourner(barreR(-0.112, 0, 0.0036, m, { seg: 28 }), 'z'));
  const s = new THREE.Shape(), D = [[-7, 0], [-9, 8], [-16, 14], [-32, 16], [-36, 13], [-40, 16], [-52, 17], [-58, 21], [-59, 27], [-55, 33], [-46, 34], [0, 33]];
  s.setFromPoints(new THREE.SplineCurve([...D, ...D.slice(0, -1).reverse().map(([a, b]) => [-a, b])].map((p) => new THREE.Vector2(...p))).getPoints(110));
  const h = new THREE.Path(); h.absellipse(0, 24, 9, 4.5, 0, TAU, true); s.holes.push(h);
  const geo = new THREE.ExtrudeGeometry(s, { depth: 6, bevelEnabled: true, bevelSize: 1.4, bevelThickness: 1.4, bevelSegments: 4, curveSegments: 24 });
  geo.translate(0, 0, -3); geo.rotateX(-PI / 2); geo.scale(MM, MM, MM); // plat dans le plan XZ, manche vers -Z
  g.push(K.maille(geo, m).translateZ(-0.106));
  return fondre(en(K.S.group(...g), 69 * k, 0, z));
}
function manchonAdaptateur(m) { // H : 3760016269, quatre goupilles 3/16 x 3/4 le portent à distance de la tête N
  const R = 36.75, tr = [1, 3, 5, 7].map((a) => rond(28, (a * PI) / 4, 2.45, R)); tr.push(rond(9.4 * 1.27, 0, 3.6, R), rond(9.4 * 1.27, PI, 3.6, R));
  return fondre(PC([[0, R - 2.2], [2.2, R], [79, R], [80, R - 1]], [[0, 29], [1.6, 27.3], [7, 27.3], [8.5, 32.9], [79, 32.9], [80, 33.7]], tr, m));
}
const goupillesAdaptateur = (m) => [1, 3, 5, 7].map((a) => fondre(K.radial(goup(0.00238, 0.019, m, { axe: 'x' }), 0.028, 0.0271, (a * PI) / 4)));

function surface(api, taille, t, R) {
  const B = taille === 'B', d = SURF[B ? 'B' : 'N'], k = d.k, H = taille === 'H', E = K.eclate(api);
  const p = (role, o, op = {}) => (Array.isArray(o) ? o.forEach((q, i) => E.part(R[role], q, typeof op === 'function' ? op(i) : op)) : E.part(R[role], o, op));
  p('tete', tete(k, B ? 'S' : 'N', d.cou, d.tar, t.c, { goupilles: H }), { rang: 'T' });
  p('cliquets', cliquets(k, t.cl, { levre: B }), { rang: 'P' });
  p('ressort', ressortCliquets(k), { rang: 'P' });
  p('goupille', goupilleTete(k, B ? 34.9 : 44.45, B ? 'acierFonce' : 'acier'), { rang: 'P' });
  p('visP', visPression(k, d.cou, 'bruni'), { rang: 'P' });
  if (B) {
    p('axe', fondre(en(goup(0.00635, 0.0381, t.axe, { spirale: true }), TETE.pivot)), { rang: 'P' });
    p('barres', [barreLib(t.cl), autourX(barreLib(t.cl), PI)].map((o) => fondre(o)), { rang: 'P' });
    p('protection', manchonProtection(t.c), { rang: 'T', ordre: 0.3 });
  } else {
    p('axe', axePivot(k, t.axe), { rang: 'P' }); p('retenue', retenue(k, -1), { rang: 'P' }); p('anneau', anneau(k), { rang: 'P' });
    p('securite', goupilleSecurite(k, H ? 37 : TETE.s * k + 0.1), { rang: 'P' });
    p('outil', outilLiberation(k, -TETE.s * k - 0.1, 'noir'), { rang: 'P', ordre: 0.2 });
    if (H) { p('adaptateur', manchonAdaptateur(t.c), { rang: 'T' }); p('gAdapt', goupillesAdaptateur('usine'), (i) => ({ rang: 'P', ordre: 0.001 + i * 0.001 })); }
  }
  p('ecrou', ecrouJam(d, t.e), { rang: 'T', ordre: 0.35 }); p('tige', tigeCoulisse(d, t.c), { rang: 'T', ordre: 0.6 });
  p('manchonLib', manchonLiberation(d, B ? t.c : 'grisBleu', !B), { rang: 'A' }); p('tube', tubeCoulisse(d, t.c), { rang: 'A' });
  const b = barreCharge(d, t.c, B ? 1.2 : 9); p('barre', b.obj, { rang: 'B' });
  const e = poserEmerillon(p, b.y, t, 'S');
  p('graisseur', graisseurEn(b.y - 70, t.g), { rang: 'S' });
  E.poser(['S', 'B', 'A', 'T', 'P'], { ecart: B ? 0.02 : H ? 0.034 : 0.026 });
  return { view: { ...K.VUE, anchors: { mouth: 0, top: e.haut * MM } } };
}
function poserEmerillon(p, x, t, rang) {
  const e = emerillon(x, t);
  p('collier', e.collier, { rang }); p('roulement', e.roulement, { rang }); p('ecrous', e.ecrous, { rang }); p('oeil', e.boulon, { rang, ordre: (x + 30) * MM }); p('manchons', e.manchons, { rang });
  return e;
}

// ------------------------------------------------------------------ souterrain : clapet et joints de pompage
// adapt : [Ø collier, L collier, Ø fil. haut, L, L fil. bas] ; loquet : [Ø corps, L, Ø collet, L, Ø haut, L, trou] ; siege : [Ø bride, L, Ø fouloir, Ø tige, L tige, filet sur L]
const SOUT = {
  B: { k: 1, cou: 16.3, tar: 7.15, L: 244, adapt: [37, 24, 21.4, 30, 23], loquet: [39.7, 65, 42.5, 16, 38, 20.6, 8], siege: [42.5, 27, 32.6, 25.4, 108, 52], joint: [45, 28.5], ecrou: ['six', 38.1, 22], chapeau: [42.5, 60, 42.9] },
  N: { k: 1.27, cou: 22, tar: 9.53, L: 309.9, adapt: [47.5, 30, 28, 34, 22], loquet: [47, 76, 56.7, 16, 52, 19, 9], siege: [56.7, 24, 36, 25.4, 116, 50, 33, 61], joint: [59.6, 30], ecrou: ['six', 38.1, 22], chapeau: [42.5, 60, 42.9], rondelle: [54.5, 3.2] },
  H: { k: 1.27, cou: 22, tar: 9.53, L: 309.9, adapt: [47.5, 34, 31.6, 38, 24], loquet: [61, 92, 72.5, 24, 67, 20, 12], siege: [72.3, 32, 46.6, 38.1, 122, 60], joint: [77, 32], ecrou: ['rond', 73, 27], chapeau: [51, 84, 50.8] },
};
function adaptateur(d, x, m) {
  const [D, L, D2, L2, L3] = d.adapt, R = D / 2, r = D2 / 2, t = d.tar;
  const c = corps([meplat(rev([[x, R - 1], [x + 1, R], [x + L - 1, R], [x + L, R - 1]]), carre(R * 0.9, 'y'))], [], m); // deux prises de clé
  return fondre(c, T([[x - L3, 0], [x - L3, t - 1.8], [x - L3 + 1.2, t - 0.9], [x - 3, t - 0.9], [x - 2.4, t - 1.6], [x + 1, t - 1.6]], m), F(x - L3 + 0.8, x - 3, t, 2.3, 0.9, 'filetHuile', { forme: 'v' }),
    T([[x + L - 1, r - 2.2], [x + L + 3, r - 2.2], [x + L + 3.6, r - 1.2], [x + L + L2 - 1.5, r - 1.2], [x + L + L2, r - 2.4], [x + L + L2, 0]], m), F(x + L + 3.6, x + L + L2 - 1, r, 3.2, 1.2, 'filetHuile', { forme: 'v' }));
}
function loquetBas(d, x, m) {
  const [D, L, D2, L2, D3, L3, h] = d.loquet, g = d.siege[2] / 2, a = d.adapt, R = D / 2, x1 = x + L, x2 = x1 + L2, x3 = x2 + L3;
  const e = [[x, R - 1.2], [x + 1.2, R], [x1 - 0.8, R], [x1, D2 / 2 - 0.8], [x1 + 0.8, D2 / 2], [x2 - 0.8, D2 / 2], [x2, D2 / 2 - 0.8], [x2 + 0.01, D3 / 2], [x3 - 1, D3 / 2], [x3, D3 / 2 - 1]];
  const i = [[x, a[2] / 2], [x + 1, a[2] / 2 - 0.1], [x + a[3] + 2, a[2] / 2 - 0.1], [x + a[3] + 6, 13.2], [x3 - 36, 13.2], [x3 - 36, 14.9], [x3 - 19, 14.9], [x3 - 18.6, g - 0.1], [x3 - 0.8, g - 0.1], [x3, g + 0.7]];
  const X = x1 - h - 3, tr = [0, 1, 2, 3].map((q) => rond(X, PI / 4 + (q * PI) / 2, h, R));
  return { obj: fondre(PC(e, i, tr, m)), bas: x3 - 36, haut: x3 };
}
function siege(d, x, m, hex) { // x : face du loquet
  const [D, L, Df, Dt, Lt, Lf, D2, L2] = d.siege, R = D / 2, y = x + L, z = y + Lt, rt = Dt / 2;
  const c = hex ? corps([meplat(rev([[x, R - 1.5], [x + 1.5, R], [y - 1.5, R], [y, R - 1.5]]), Array.from({ length: 6 }, (_, i) => [0, Math.cos((i * PI) / 3), Math.sin((i * PI) / 3), 19.6]))], [rev([[x - 9, 8], [y + 9, 8]], 48)], m)
    : corps([meplat(rev([[x, R - 1.2], [x + 1.2, R], [y - 1.2, R], [y, R - 1.2]]), carre(R * 0.92, 'y'))], [rev([[x - 9, 8], [y + 9, 8]], 48)], m);
  const f = TC([[x - 17.8, Df / 2 - 2.2], [x - 16.8, Df / 2 - 1.1], [x - 3, Df / 2 - 1.1], [x - 2.4, Df / 2 - 1.8], [x + 0.5, Df / 2 - 1.8], [x + 0.5, 8], [x - 7, 8], [x - 10, 11.4], [x - 17.8, 11.4]], m);
  const p = D2 ? [[y - 0.5, D2 / 2], [y + L2 - 0.6, D2 / 2], [y + L2, D2 / 2 - 0.6], [y + L2, rt - 1.2]] : [[y - 0.5, rt], [z - Lf - 1.5, rt], [z - Lf, rt - 1.2]];
  return fondre(c, f, F(x - 17, x - 3, Df / 2, 2.8, 1.1, m, { forme: 'v' }), TC([...p, [z - 1.4, rt - 1.2], [z, rt - 2.4], [z, 8], [y - 0.5, 8]], m), F(z - Lf + (D2 ? 6 : 0.5), z - 1, rt, Dt > 30 ? 4.23 : 3.175, 1.2, 'filetHuile', { forme: 'v' }));
}
function jointLevre(d, x, m) { // coupelle à lèvre : ouverte vers le câble (la poussée de l'eau l'écarte)
  const [D, L] = d.joint, R = D / 2, ri = (d.siege[6] || d.siege[3]) / 2 + 0.05, w = (R - ri), rn = ri + w * 0.42;
  return fondre(TC([...K.adoucir([[x, ri], [x, R - 1.9, 0.8], [x + 1.6, R - 0.7, 0.6], [x + L * 0.12, R - 0.6, 2], [x + L * 0.52, R, 6], [x + L - 3.4, R], [x + L - 2.4, R - 0.9, 0.5], [x + L - 2.4, R - w * 0.27, 0.5], [x + L * 0.6, R - w * 0.36, 1], [x + L * 0.6, rn, 1], [x + L, rn - 0.6, 0.8], [x + L, ri]])], m, { seg: 80 }));
}
function contreEcrou(d, x, m) {
  const [f, D, L] = d.ecrou, r = d.siege[3] / 2;
  if (f === 'six') return fondre(K.ecrou(x * MM, (x + L) * MM, D * MM, 2 * r * MM, m));
  return fondre(TC([[x, D / 2 - 1.5], [x + 1.5, D / 2], [x + L - 1.5, D / 2], [x + L, D / 2 - 1.5], [x + L, r + 1], [x + L - 1.2, r - 0.05], [x + 1.2, r - 0.05], [x, r + 1]], m), F(x + 1, x + L - 1, r - 1.1, 4.23, 1, m, { interne: true, forme: 'v' }));
}
function chapeau(d, x, m) {
  const [D, L] = d.chapeau, R = D / 2, y = x + L, rt = d.siege[3] / 2, pris = y - 9.5;
  const e = [[x, R - 0.8], [x + 0.8, R], [y - 2.4, R], [y, R - 1.6]], i = [[x, rt], [x + L - 32, rt - 0.05], [x + L - 28, rt - 0.05], [y - 19.6, rt - 0.05], [y - 19.5, 9.5], [y - 0.5, 9.5], [y, 10]];
  const tr = [0, 1, 2, 3].map((q) => rond(x + L * 0.55, 0.6 + (q * PI) / 2, L > 70 ? 8 : 6.2, R)); // passages d'eau
  for (const a of [PI / 2, -PI / 2]) tr.push(rond(pris, a, 2.45, R));
  return { obj: fondre(PC(e, i, tr, m)), goupille: pris, haut: y };
}
function corpsEmerillon(x, m) { // 3760007767 : tenon Ø 18,7 dans le chapeau, percé pour la goupille de cisaillement
  const y = x + 82.6, e = [[x - 19, 8.3], [x - 18, 9.3], [x - 1.5, 9.3], [x - 1.2, 8.8], [x, 8.8], [x, 13.5], [x + 0.8, 14.3], [y - 0.8, 14.3], [y, 13.6]];
  const tr = [rond(x + 12.6, 0.95, 6.4, 14.3)]; for (const a of [PI / 2, -PI / 2]) tr.push(rond(x - 9.5, a, 2.42, 9.3));
  return { obj: fondre(PC(e, [[x - 19, 1.6], [x + 2, 1.6], [x + 3, 4.2], ...chambre(y, x).slice(1)], tr, m), F(y - 24, y - 0.6, 11.55, 1.8, 0.65, m, { interne: true, forme: 'v', seg: 36 })), y };
}
function souterrain(api, taille, t, R, type) {
  const c1 = t.c1?.() ?? t.c, c2 = t.c2?.() ?? t.c, tc = typeof t.cl === 'function' ? t.cl() : t.cl; if (typeof t.col === 'function') t = { ...t, c: c2, col: t.col() };
  const d = SOUT[taille], k = d.k, E = K.eclate(api), H = taille === 'H', S = type === 'S';
  const p = (role, o, op = {}) => (Array.isArray(o) ? o.forEach((q, i) => E.part(R[role], q, typeof op === 'function' ? op(i) : op)) : E.part(R[role], o, op));
  p('tete', tete(k, type, d.cou, d.tar, c1, { goupilles: H }), { rang: 'T' });
  p('cliquets', cliquets(k, tc, { levre: S, studs: S ? [-3.6, 3.6] : [0] }), (i) => ({ rang: 'T', ordre: (S ? 0.21 : 0.26) + i * 0.001 }));
  p('ressort', S ? [ressortCliquets(k, -3.6, true), ressortCliquets(k, 3.6, true)] : ressortCliquets(k), { rang: 'P' });
  p('goupille', goupilleTete(k, k === 1 ? 34.9 : 44.45, S ? 'acierFonce' : 'acier'), { rang: 'P' });
  if (S) {
    p('axe', fondre(en(goup(0.00635, 0.0381, t.axe, { spirale: true }), TETE.pivot)), { rang: 'P' });
    p('barres', [barreLib(t.cl), autourX(barreLib(t.cl), PI)].map((o) => fondre(o)), { rang: 'P' });
    p('protection', manchonProtection(t.c), { rang: 'T', ordre: 0.2 });
  } else {
    const deux = k > 1;
    p('axe', axePivot(k, t.axe, deux), { rang: 'P' }); p('retenue', deux ? [retenue(k, -1), retenue(k, 1)] : retenue(k, -1, 'acier'), { rang: 'P' }); p('anneau', anneau(k), { rang: 'P' });
  }
  if (H) { p('adaptateurH', manchonAdaptateur(t.c), { rang: 'T' }); p('gAdapt', goupillesAdaptateur('usine'), (i) => ({ rang: 'P', ordre: 0.001 + i * 0.001 })); }
  let x = d.L + 0.1;
  p('adapt', adaptateur(d, x, c2), { rang: 'A' }); x += d.adapt[1] + 1; // gorge de 1 mm entre les épaulements : les pièces se séparent à l'œil
  const l = loquetBas(d, x, c1); p('loquet', l.obj, { rang: 'A' });
  p('bague', fondre(TC([[l.bas + 0.1, 13.9], [l.bas + 0.9, 14.7], [l.bas + 5, 14.7], [l.bas + 5.6, 14.1], [l.bas + 9.4, 14.1], [l.bas + 10, 14.7], [l.bas + 14.1, 14.7], [l.bas + 14.9, 13.9], [l.bas + 14.9, 11.2], [l.bas + 13.4, 10.2], [l.bas + 1.6, 10.2], [l.bas + 0.1, 11.2]], t.but)), { rang: 'A' });
  p('bille', fondre(K.bille(0.011, 'poli', [(l.bas + 18.2) * MM, 0, 0])), { rang: 'A' });
  x = l.haut + 1; const y = x + d.siege[1];
  p('siege', siege(d, x, c2, taille === 'B'), { rang: 'A', ordre: x * MM });
  const Lj = d.joint[1], j = [y + 0.2, y + 0.4 + Lj];
  p('joints', j.map((q) => jointLevre(d, q, t.j())), { rang: 'A' });
  x = j[1] + Lj + 0.1;
  if (d.rondelle) { p('rondelle', fondre(TB(x, x + d.rondelle[1], d.rondelle[0] / 2, 12.9, t.c, 0.3)), { rang: 'A' }); x += d.rondelle[1] + 0.1; }
  p('contreEcrou', contreEcrou(d, x, t.ec), { rang: 'A' }); x += d.ecrou[2] + 0.1;
  const c = chapeau(d, x, c1); p('chapeau', c.obj, { rang: 'S' });
  const b = corpsEmerillon(c.haut + 0.1, c2); p('corps', b.obj, { rang: 'S' });
  p('cisaillement', fondre(en(K.tourner(T([[-d.chapeau[2] / 2, 0], [-d.chapeau[2] / 2, 2], [-d.chapeau[2] / 2 + 0.4, 2.38], [d.chapeau[2] / 2 - 0.4, 2.38], [d.chapeau[2] / 2, 2], [d.chapeau[2] / 2, 0]], 'acier', { seg: 24 }), 'z'), c.goupille)), { rang: 'P', ordre: 9 });
  const e = poserEmerillon(p, b.y, t, 'S');
  p('graisseur', graisseurEn(b.y - 70, t.g), { rang: 'P', ordre: 10 });
  E.poser(['S', 'A', 'T', 'P'], { ecart: H ? 0.028 : 0.018 });
  return { view: { ...K.VUE, anchors: { mouth: 0, top: e.haut * MM } } };
}

// ------------------------------------------------------------------ trousse à rouleaux (p. 55), taille B
function rouleau(m) { // Ø 44 x 9,8, épaulé et chanfreiné, alésé pour la goupille de 3/8
  const R = 22, h = 4.9;
  return T([[-h, 5], [-h, 13], [-h + 1.1, 14], [-h + 1.1, R - 3.2], [-h + 3.4, R - 0.6], [-h + 4, R], [h - 4, R], [h - 3.4, R - 0.6], [h - 1.1, R - 3.2], [h - 1.1, 14], [h, 13], [h, 5]], m, { creux: true, seg: 64 });
}
/** Corps à rouleaux : trois lumières traversantes décalées de 60°, une goupille en travers de chacune. */
function corpsRouleaux(ext, int, xs, a0, R, m, plus = []) {
  const tr = [...plus], pieces = [], r0 = int.find((q, i) => int[i + 1][0] > xs[0])[1];
  const loges = xs.flatMap((x) => [[x - 28, r0], [x - 27.9, 14], [x + 27.9, 14], [x + 28, r0]]), k = int.findIndex((q) => q[0] > xs[0]);
  int = [...int.slice(0, k), ...loges, ...int.slice(k)]; // logement évidé : le rouleau tourne sans toucher
  xs.forEach((x, i) => {
    const a = a0 + (i - 1) * (PI / 3);
    for (const s of [0, PI]) tr.push(K.lumiere((x - 27) * MM, (x + 27) * MM, a + s, 0.0122, R * MM), rond(x, a + PI / 2 + s, 4.8, R));
    pieces.push({ x, a });
  });
  return { obj: PC(ext, int, tr, m), pieces };
}
function p055(api) {
  const t = { ...TEINTES.P017, evase: false, col: 'acierFonce', c: 'acierFonce' }, E = K.eclate(api), d = { ...SURF.B, L: 276, tube: [448, 464, 17, 12.7] };
  const p = (ref, o, op) => E.part(ref, o, op);
  // corps inférieur : 253 mm, tenon fileté 9/16 en bas (vers la tête), taraudage de la tige en haut
  const f = 23, bas = corpsRouleaux([[f, 16], [f + 1, 17], [f + 25, 17], [f + 25.5, 16.6], [d.L - 1, 16.6], [d.L, 15.6]], [[f, 0.01], [f + 17, 0.01], [f + 17.5, 6.9], [d.L - 1, 6.9], [d.L, 7.8]], [f + 48, f + 108, f + 169], 1.05, 17, 'bruni');
  p('9', fondre(bas.obj, T([[0, 0], [0, 5.4], [1.2, 6.2], [f - 3, 6.2], [f - 2.4, 5.6], [f + 0.5, 5.6]], 'acierFonce'), F(0.8, f - 3, 7.14, 2.12, 0.9, 'filetHuile', { forme: 'v' })), { rang: 'B' });
  p('8', ecrouJam(d, 'acier'), { rang: 'B' });
  p('7', tigeCoulisse(d, 'acier'), { rang: 'A' });
  p('6', tubeCoulisse(d, 'acierFonce'), { rang: 'A' });
  // corps supérieur : 398 mm, filet à grand pas en bas dans le tube, émerillon en haut
  const x = d.tube[0] + d.tube[1], y = x + 398, [, L, r] = d.barre;
  const haut = corpsRouleaux([[x - L, r - 2.4], [x - L + 1.5, r - 1.5], [x - 0.02, r - 1.5], [x, 16], [x + 1, 17], [y - 2, 17], [y, 15]], [[x - L, 2.5], [y - 84, 2.5], [y - 80, 4.2], ...chambre(y, y - 80).slice(1)], [x + 96, x + 188, x + 280], PI / 2, 17, 'bruni', [rond(y - 70, 0.95, 6.4, 17)]);
  p('2', fondre(haut.obj, vis34(x - L + 1, L - 3, r, 'bruni')), { rang: 'S' });
  for (const [c, rg] of [[bas, 'Q'], [haut, 'R']]) for (const q of c.pieces) {
    p('5', fondre(en(autourX(K.tourner(rouleau('acierFonce'), 'z'), q.a), q.x)), { rang: rg });
    p('4', fondre(en(autourX(goup(0.00476, 0.03175, 'olive'), q.a), q.x)), { rang: rg, ordre: (q.x + 20) * MM });
  }
  const e = emerillon(y, { ...t, e: 'acier' });
  // émerillon dessiné pièce par pièce sur la planche : deux manchons, l'œil, le collier, le roulement, deux écrous
  for (const q of [...e.ecrous, e.roulement, e.collier]) p('1', q, { rang: 'S' });
  p('1', e.boulon, { rang: 'S', ordre: (y + 30) * MM });
  for (const q of e.manchons) p('1', q, { rang: 'S' });
  p('3', graisseurEn(y - 70, 'laiton'), { rang: 'R', ordre: 9 });
  E.poser(['R', 'S', 'A', 'B', 'Q'], { ecart: 0.022 });
  return { view: { ...K.VUE, anchors: { mouth: 0, top: e.haut * MM } } };
}

// ------------------------------------------------------------------ repères de chaque planche
const NOMS_N = { manchons: '1', oeil: '2', collier: '3', roulement: '4', ecrous: '5', graisseur: '6', barre: '7', tube: '8', manchonLib: '9', tige: '10', ressort: '11', goupille: '12', tete: '13', retenue: '14', anneau: '15', axe: '16', cliquets: '17', securite: '18', visP: '19', outil: '20', ecrou: '21' };
const NOMS_NU = { manchons: '1', oeil: '2', collier: '3', roulement: '4', ecrous: '5', graisseur: '6', corps: '7', cisaillement: '8', chapeau: '9', contreEcrou: '10', joints: '11', rondelle: '12', siege: '13', bille: '14', bague: '15', loquet: '16', adapt: '17', ressort: '18', goupille: '19', tete: '20', retenue: '21', anneau: '22', axe: '23', cliquets: '24' };
export default {
  P017: (api) => surface(api, 'B', TEINTES.P017, { manchons: '1', oeil: '2', roulement: '3', collier: '4', ecrous: '5', graisseur: '6', barre: '7', tube: '8', manchonLib: '9', tige: '10', ecrou: '11', ressort: '12', protection: '13', visP: '14', tete: '15', axe: '16', goupille: '17', barres: '18', cliquets: '19' }),
  P032: (api) => surface(api, 'N', TEINTES.N, NOMS_N),
  P048: (api) => surface(api, 'H', TEINTES.N, { ...NOMS_N, adaptateur: '22', gAdapt: '23' }),
  P055: p055,
  P069: (api) => souterrain(api, 'B', TEINTES.P069, { manchons: '1', oeil: '2', collier: '3', roulement: '4', ecrous: '5', graisseur: '6', corps: '7', cisaillement: '8', chapeau: '9', contreEcrou: '10', joints: '11', siege: '12', bille: '13', bague: '14', loquet: '15', adapt: '16', anneau: '17', retenue: '18', ressort: '19', goupille: '20', axe: '21', cliquets: '22', tete: '23' }, 'U'),
  P071: (api) => souterrain(api, 'B', TEINTES.P071, { manchons: '1', oeil: '2', roulement: '3', collier: '4', ecrous: '5', corps: '6', graisseur: '7', cisaillement: '8', chapeau: '9', contreEcrou: '10', joints: '11', siege: '12', bille: '13', bague: '14', loquet: '15', adapt: '16', tete: '17', goupille: '18', protection: '19', ressort: '20', axe: '21', barres: '22', cliquets: '23' }, 'S'),
  P080: (api) => souterrain(api, 'N', TEINTES.N, NOMS_NU, 'N'),
  P088: (api) => souterrain(api, 'H', TEINTES.N, { ...NOMS_NU, adaptateurH: '25', gAdapt: '26' }, 'N'),
};
