// Train de forage ITH : matières usées, surfaces tournées à rayon variable (méplats, cannelures, rainures) et cache des
// pièces. Les pièces se construisent le long de X (x = hauteur), en MILLIMÈTRES, puis `piece` les met debout, en mètres.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { THREE, PI, TAU, tourner, filet as filetIth, tour as tourIth } from '../_ith/outils.js';
import { withFinish } from '../../viewer/materials.js';
import { usureCubex, cuireUsure } from '../../viewer/usure.js';

export { THREE, PI, TAU, tourner };
// Surfaces sans arête vive à écailler (filets graissés, petits tours) : pas de dents de scie dans l'usure.
const lisse = (o) => { o.traverse((q) => { if (q.isMesh) q.geometry.userData.lisse = true; }); return o; };
export const filet = (...a) => lisse(filetIth(...a)), tour = (...a) => lisse(tourIth(...a));

// ------------------------------------------------------------------ matières
const std = (color, metalness, roughness, fin, o) => () => withFinish(new THREE.MeshStandardMaterial({ color, metalness, roughness }), fin, o);
const phy = (color, roughness, clearcoat, fin, o) => () => withFinish(new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: 0.4 }), fin, o);
const DEF = {
  jaune: phy(0xc98f1f, 0.55, 0.2, 'paint', { tint: 0.34, rough: 0.4, cs: 2.6 }), // jaune ocre des tiges, F11
  noir: phy(0x232427, 0.48, 0.3, 'paintDark', { tint: 0.3, rough: 0.4, cs: 2.6 }),
  bout: std(0xb2b0aa, 0.93, 0.38, 'machined', { rough: 0.32, tint: 0.16, tache: 0.7 }), // bouts nus des tiges
  meplat: std(0x9d9a93, 0.9, 0.42, 'machined', { rough: 0.3, tint: 0.16, tache: 0.8 }),
  filet: std(0x625a50, 0.86, 0.34, 'machined', { rough: 0.4, tint: 0.24, tache: 0.6 }), // filets graissés, brunis
  alesage: std(0x2b2826, 0.25, 0.95, 'cast', { fine: 0.05 }),
  fourreau: std(0x8d8a83, 0.9, 0.38, 'machined', { rough: 0.4, tint: 0.22, tache: 0.9, stretch: 6 }),
  bruni: std(0x75716a, 0.82, 0.42, 'machined', { rough: 0.4, tint: 0.24, tache: 0.9, stretch: 6 }), // marteau du chariot, F02
  noirMarteau: phy(0x383634, 0.5, 0.2, 'paintDark', { tint: 0.34, rough: 0.45, cs: 3 }),
  tete: std(0xa5a29b, 0.82, 0.46, 'cast', { fine: 0.06, tint: 0.2, tache: 0.7 }), // tête du bit : acier forgé poli par le roc
  queue: std(0xa9a7a2, 0.94, 0.33, 'machined', { rough: 0.32, tint: 0.16, tache: 0.7 }),
  carbure: std(0xd6d9db, 0.9, 0.2, 'chrome', { tint: 0.05 }),
  sertissage: std(0x3c3835, 0.6, 0.7, 'cast', { fine: 0.05 }),
  plastique: std(0xe9e6da, 0, 0.55, 'plastic'),
  chuck: std(0x9b9893, 0.93, 0.34, 'machined', { rough: 0.32, tint: 0.17, tache: 0.7 }),
  anneau: phy(0xdcb012, 0.5, 0.3, 'paint', { tint: 0.24 }),
  saver: std(0x757678, 0.85, 0.4, 'machined', { rough: 0.36, tint: 0.2, tache: 0.7 }),
  casse: std(0x72604f, 0.42, 0.82, 'cast', { rust: 0.25, rs: 11, rz: 0.5, re: 1, rh: 0.4, rc: 0.35, tint: 0.34, cs: 3 }),
  fut: std(0x5a4537, 0.42, 0.85, 'cast', { rust: 0.3, rs: 11, rz: 0.5, re: 1, rh: 0.4, rc: 0.35, tint: 0.34, cs: 3 }),
  rouge: phy(0xa8191d, 0.45, 0.5, 'paint', { tint: 0.2, rough: 0.35 }),
  essieu: std(0x9a9893, 0.88, 0.42, 'machined'),
  gaine: std(0xa3a3a0, 0, 0.72, 'rubber'),
  pneuChariot: std(0x202021, 0, 0.86, 'rubber'),
};
const CAOU = { plastique: 'plastiqueTubePied', gaine: 'caoutchoucGaine', pneuChariot: 'caoutchoucPneu' }; // noms lus par usure.js
const mats = new Map();
export function M(n) {
  if (typeof n !== 'string') return n;
  if (!mats.has(n)) { const m = DEF[n](); m.name = CAOU[n] || `ith-${n}`; if (n === 'carbure') m.userData.usee = true; mats.set(n, m); }
  return mats.get(n);
}

// ------------------------------------------------------------------ surfaces
/** Triangles à normales données. */
export class Sac {
  constructor() { this.p = []; this.n = []; this.u = []; }
  tri(a, b, c, na, nb = na, nc = na) { this.p.push(...a, ...b, ...c); this.n.push(...na, ...nb, ...nc); }
  mesh(m, creux = false) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((this.p.length / 3) * 2), 2));
    if (this.u.length) g.userData.bords = this.u;
    const o = new THREE.Mesh(g, M(m)); if (creux) o.userData.hasInterior = true;
    return o;
  }
}
const val = (v, a) => (typeof v === 'function' ? v(a) : v);
/** Angles réguliers, plus ceux où la forme casse (bords de méplat, flancs de cannelure). */
export function angles(n, plus = []) {
  const l = [...Array.from({ length: n }, (_, k) => (k * TAU) / n), ...plus.map((a) => ((a % TAU) + TAU) % TAU)].sort((a, b) => a - b);
  const o = l.filter((a, i) => !i || a - l[i - 1] > 2e-5);
  if (TAU - o[o.length - 1] < 2e-5) o.pop();
  return o;
}
/**
 * Surface tournée dont le rayon (et au besoin la hauteur) varie avec l'angle : contour = [[x, r], …] parcouru comme `tour`
 * (extérieur vers +X, retour par l'alésage), x et r nombres ou fonctions de a. Arêtes vives au-delà d'environ 37°.
 * saute(i, a) : vrai pour laisser ouverte la bande i (entre les stations i et i + 1) à l'angle a.
 */
export function relief(contour, ang, m, { saute = null, creux = false, vif = 0.8 } = {}) {
  const A = ang.length, S = contour.length, s = new Sac(), pt = [];
  for (const [x, r] of contour) pt.push(ang.map((a) => { const q = val(r, a); return [val(x, a), q * Math.cos(a), q * Math.sin(a)]; }));
  const fn = [];
  for (let i = 0; i + 1 < S; i++) {
    const l = [];
    for (let j = 0; j < A; j++) {
      const k = (j + 1) % A, a = pt[i][j], b = pt[i][k], c = pt[i + 1][k], d = pt[i + 1][j];
      const u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [d[0] - b[0], d[1] - b[1], d[2] - b[2]]; // diagonales
      const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], q = Math.hypot(...n);
      const am = ang[j] + ((k ? ang[k] : TAU) - ang[j]) / 2;
      l.push(q < 1e-7 || saute?.(i, am) ? null : [n[0] / q, n[1] / q, n[2] / q, q]);
    }
    fn.push(l);
  }
  const nr = (i, j, f) => { // normale au sommet (i, j) vue de la facette f
    let x = 0, y = 0, z = 0;
    for (const [p, q] of [[i - 1, j - 1], [i - 1, j], [i, j - 1], [i, j]]) {
      const g = fn[p]?.[(q + A) % A];
      if (g && g[0] * f[0] + g[1] * f[1] + g[2] * f[2] > vif) { x += g[0] * g[3]; y += g[1] * g[3]; z += g[2] * g[3]; }
    }
    const l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l];
  };
  // Distance (mm) aux arêtes vives convexes, le long du méridien puis du tour : l'usure les suit sans dents de scie.
  const LOIN = 60, dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const bord = (i, j, di, dj) => { // longueur de surface lisse au-delà de la facette, du côté (di, dj)
    let t = 0, a = i, b = j;
    while (t < LOIN) {
      const f = fn[a][b], x = a + di, y = (b + dj + A) % A, g = fn[x]?.[y];
      if (!g) return LOIN;
      if (f[0] * g[0] + f[1] * g[1] + g[2] * f[2] <= vif) { // convexe : la voisine plonge sous le plan de la facette
        const c = (u, v) => [0, 1, 2].map((k) => (pt[u][v][k] + pt[u + 1][v][k] + pt[u][(v + 1) % A][k] + pt[u + 1][(v + 1) % A][k]) / 4), p = c(a, b), q = c(x, y);
        return (q[0] - p[0]) * f[0] + (q[1] - p[1]) * f[1] + (q[2] - p[2]) * f[2] < 0 ? t : LOIN;
      }
      t += di ? dist(pt[x][y], pt[x + 1][y]) : dist(pt[x][y], pt[x][(y + 1) % A]);
      a = x; b = y;
      if (dj && b === j) return LOIN;
    }
    return LOIN;
  };
  for (let i = 0; i + 1 < S; i++) for (let j = 0; j < A; j++) {
    const f = fn[i][j]; if (!f) continue;
    const bb = bord(i, j, -1, 0), bh = bord(i, j, 1, 0), bg = bord(i, j, 0, -1), bd = bord(i, j, 0, 1), k0 = (j + 1) % A;
    const hg = dist(pt[i][j], pt[i + 1][j]), hd = dist(pt[i][k0], pt[i + 1][k0]), lb = dist(pt[i][j], pt[i][k0]), lh = dist(pt[i + 1][j], pt[i + 1][k0]), G = bg <= bd;
    const Ua = [bb, bh + hg, G ? bg : bd + lb], Ub = [bb, bh + hd, G ? bg + lb : bd], Uc = [bb + hd, bh, G ? bg + lh : bd], Ud = [bb + hg, bh, G ? bg : bd + lh];
    const k = (j + 1) % A, a = pt[i][j], b = pt[i][k], c = pt[i + 1][k], d = pt[i + 1][j];
    const na = nr(i, j, f), nb = nr(i, j + 1, f), nc = nr(i + 1, j + 1, f), nd = nr(i + 1, j, f);
    if (Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]) > 1e-6) { s.tri(a, b, c, na, nb, nc); s.u.push(...Ua, ...Ub, ...Uc); }
    if (Math.hypot(c[0] - d[0], c[1] - d[1], c[2] - d[2]) > 1e-6) { s.tri(a, c, d, na, nc, nd); s.u.push(...Ua, ...Uc, ...Ud); }
  }
  return s.mesh(m, creux);
}
/** Plaque plane (contour [[y, z], …], trous) à la hauteur x, tournée vers sens (+1 : +X, -1 : -X). */
export function plan(contour, trous, x, sens, m) {
  const v = (l) => l.map(([y, z]) => new THREE.Vector2(y, z)), c = v(contour), t = trous.map(v);
  if (THREE.ShapeUtils.isClockWise(c)) c.reverse();
  t.forEach((h) => { if (!THREE.ShapeUtils.isClockWise(h)) h.reverse(); });
  const f = THREE.ShapeUtils.triangulateShape(c, t), p = [c, ...t].flat().map((q) => [x, q.x, q.y]), s = new Sac();
  for (const [a, b, d] of f) sens > 0 ? s.tri(p[a], p[b], p[d], [1, 0, 0]) : s.tri(p[a], p[d], p[b], [-1, 0, 0]);
  return s.mesh(m);
}

/** Deux méplats opposés à ±h de l'axe, normale à l'angle a0 : rayon à l'angle a sur une barre de rayon R. */
export const meplat = (R, h, a0) => (a) => Math.min(R, h / Math.max(1e-6, Math.abs(Math.cos(a - a0))));
/** Entaille plate fraisée de xa à xb : flancs droits et congé de fraise c au fond. */
export const entaille = (xa, xb, R, h, a0, c) => {
  const f = (e) => meplat(R, h + e, a0);
  return [[xa, R], [xa, f(c)], [xa + c * 0.13, f(c * 0.5)], [xa + c * 0.5, f(c * 0.13)], [xa + c, f(0)], [xb - c, f(0)], [xb - c * 0.5, f(c * 0.13)], [xb - c * 0.13, f(c * 0.5)], [xb, f(c)], [xb, R]];
};
export const anglesMeplat = (R, h, a0, c = 0) => [0, PI].flatMap((q) => [0, c * 0.13, c * 0.5, c].flatMap((e) => { const d = Math.acos(Math.min(1, (h + e) / R)); return [a0 + q - d, a0 + q + d]; }));

// ------------------------------------------------------------------ filets API REG
export const API = {
  '2-3-8': { r0: 34.15, L: 76.2, pas: 5.08, prof: 2.9, ame: 14 }, // Ø 68,3 à l'épaulement, 5 filets au pouce, cône 1/6
  '3-1-2': { r0: 47.65, L: 95.3, pas: 6.35, prof: 3.6, ame: 22 }, // Ø 95,3, 4 filets au pouce
};
/** Bout mâle conique dont l'épaulement est à x = E : contour de l'âme (à la suite de l'extérieur) et filet en hélice. */
export function male(t) {
  const p = API[t], r = (x) => p.r0 - p.prof - 0.25 - x / 12;
  return {
    contour: (E) => [[E, r(0) + 0.6], [E + 4, r(4)], [E + p.L - 4, r(p.L - 4)], [E + p.L, r(p.L) - 2.2], [E + p.L, p.ame + 2], [E + p.L - 2, p.ame]],
    filet: (E) => filet(E + 3.5, E + p.L - 2.5, p.r0 - 3.5 / 12, { pas: p.pas, prof: p.prof, cone: -1 / 12, forme: 'v', m: M('filet'), seg: 44 }),
  };
}
/** Bout femelle conique ouvert vers le bas en x = 0 : contour de l'alésage (de l'âme vers le bas) et filet intérieur. */
export function femelle(t, m = 'filet') {
  const p = API[t], r = (x) => p.r0 + 0.65 - x / 12, L = p.L + 6;
  return {
    contour: [[L + 14, p.ame], [L, r(L) - 1], [L - 1, r(L)], [6, r(6)], [5, p.r0 + 1.6], [1.6, p.r0 + 1.9], [0, p.r0 + 3.2]],
    filet: () => filet(6, L - 2, r(6) - 0.25 - p.prof, { pas: p.pas, prof: p.prof, cone: -1 / 12, interne: true, forme: 'v', m: M(m), seg: 40 }),
  };
}

/** Un maillage par matière, arêtes d'usure cuites pièce par pièce (hauteur fixe de 1,6 m : pas de boue du sol). */
function fondre(racine) {
  racine.updateMatrixWorld(true);
  const par = new Map(), out = new THREE.Group();
  racine.traverse((o) => {
    if (o.userData.hasInterior) out.userData.hasInterior = true;
    if (!o.isMesh) return;
    const src = o.geometry, g = src.index ? src.toNonIndexed() : src.clone(), n = g.attributes.position.count;
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal'].includes(k)) g.deleteAttribute(k);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(n * 2), 2));
    g.applyMatrix4(o.matrixWorld);
    const B = src.userData.bords;
    if (B || src.userData.lisse) {
      const u = new Uint16Array(n * 4).fill(65535);
      for (let i = 0; i < n; i++) { if (B) for (let k = 0; k < 3; k++) u[i * 4 + k] = Math.min(1, B[i * 3 + k] / 2000) * 65535; u[i * 4 + 3] = 0.2 * 65535; }
      g.setAttribute('aUsure', new THREE.BufferAttribute(u, 4, true));
    } else cuireUsure(g, null, 0, 1.6);
    g.userData = {};
    if (!par.has(o.material)) par.set(o.material, []);
    par.get(o.material).push(g);
  });
  for (const [m, l] of par) { const g = l.length === 1 ? l[0] : mergeGeometries(l, false); g.userData = { edgeAngle: 40, usure: true }; out.add(new THREE.Mesh(g, m)); }
  return out;
}

// ------------------------------------------------------------------ pièces finies, en cache
const pieces = new Map();
/** Pièce construite une seule fois (géométrie partagée), usée, puis clonée à chaque emploi. debout : X du dessin → Y. */
export function piece(cle, fabrique, { debout = true, graisse = 0.25, echelle = 0.001 } = {}) {
  if (!pieces.has(cle)) {
    let o = new THREE.Group(); o.add(...[fabrique()].flat(5).filter(Boolean));
    if (debout) o = tourner(o, 'y');
    const e = new THREE.Group(); e.add(o); e.scale.setScalar(echelle);
    const g = fondre(e);
    usureCubex(g, { solY: 0, graisse });
    pieces.set(cle, g);
  }
  return pieces.get(cle).clone();
}
export const place = (o, p) => { o.position.set(...p); return o; };
