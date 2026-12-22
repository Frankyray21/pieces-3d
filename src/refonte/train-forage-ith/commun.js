// Train de forage ITH : matières usées, surfaces tournées à rayon variable (méplats, cannelures, rainures) et cache des
// pièces. Les pièces se construisent le long de X (x = hauteur), en MILLIMÈTRES, puis `piece` les met debout, en mètres.
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { THREE, PI, TAU, tourner, filet as filetIth, tour as tourIth } from '../_ith/outils.js';
import { withFinish } from '../../viewer/materials.js';
import { usureCubex, cuireUsure } from '../../viewer/usure.js';
import { salir } from './salete.js';

export { THREE, PI, TAU, tourner };
// Surfaces sans arête vive à écailler (filets graissés, petits tours) : pas de dents de scie dans l'usure.
const lisse = (o) => { o.traverse((q) => { if (q.isMesh) q.geometry.userData.lisse = true; }); return o; };
export const filet = (...a) => lisse(filetIth(...a)), tour = (...a) => lisse(tourIth(...a));

// ------------------------------------------------------------------ matières
// Dernier argument : réglages de salete.js.
const std = (color, metalness, roughness, fin, o, sale) => () => sali(withFinish(new THREE.MeshStandardMaterial({ color, metalness, roughness }), fin, o), sale);
const phy = (color, roughness, clearcoat, fin, o, sale) => () => sali(withFinish(new THREE.MeshPhysicalMaterial({ color, roughness, clearcoat, clearcoatRoughness: 0.4 }), fin, o), sale);
const sali = (m, o) => (o ? salir(m, o) : m);
const BOUE = 0x857b6b, GRAISSE = 0x33271f;
const DEF = {
  // F11 : ocre plus ou moins grisée d'une tige à l'autre, crasse en long sur toute la longueur ; noir luisant à peine sali
  jaune: phy(0xc58c2c, 0.5, 0.35, 'paint', { tint: 0.02, rough: 0.2, cs: 2.6 }, { teinte: 0.34, crasse: 0.15, rayures: 1, aretes: 0.2, bas: 0.35, ecart: 0.42, nuage: 0.05, grain: 0.3, long: 2.6, poussiere: 0.5, terre: 0x5f4f39, nu: 0x4b3e2c }),
  noir: phy(0x1d1e20, 0.42, 0.55, 'paintDark', { tint: 0.1, rough: 0.4, cs: 2.6 }, { teinte: 0.3, crasse: 0.05, rayures: 0.75, aretes: 0.2, bas: 0.2, nuage: 0.1, grain: 0.3, long: 1.2, poussiere: 0.18, terre: 0x6f675b, nu: 0x67635c }),
  bout: std(0xa9a69e, 0.85, 0.4, 'machined', { rough: 0.32, tint: 0.05, tache: 0.2 }, { teinte: 0.3, crasse: 0.12, rouille: 0.08, rayures: 0.6, aretes: 0.6, bas: 0.25, nuage: 0.1, grain: 0.4, long: 1.5, terre: 0x6e6455, nu: 0xc9c5bc }), // bouts nus des tiges
  filet: std(0x5a5148, 0.8, 0.34, 'machined', { rough: 0.3, tint: 0.1, tache: 0.5 }, { teinte: 0.45, crasse: 0.28, rouille: 0.08, rayures: 0.15, aretes: 0, bas: 0, terre: GRAISSE, nu: 0x9a948a }), // filets graissés, brunis
  // F08, étape 7 : filet du driver sub en acier propre, fond des gorges noir
  filetSec: std(0x8f8c86, 0.9, 0.34, 'machined', { rough: 0.25, tint: 0.06, tache: 0.3 }, { teinte: 0.25, crasse: 0.1, rayures: 0.2, aretes: 0, bas: 0, nuage: 0.15, terre: GRAISSE, nu: 0xbab7b0 }),
  filetGras: std(0x4c4138, 0.72, 0.3, 'machined', { rough: 0.4, tint: 0.12, tache: 0.5 }, { teinte: 0.5, crasse: 0.45, rayures: 0.1, aretes: 0, bas: 0, terre: GRAISSE, nu: 0x9a948a }),
  graisse: phy(0x3b2925, 0.24, 0.9, 'plastic', { fine: 0.03, wave: 0.04, rough: 0.3, tint: 0.15 }), // F08, étape 8
  alesage: std(0x2b2826, 0.25, 0.95, 'cast', { fine: 0.05 }),
  // F02 : acier noir gras, boue séchée beige et éraflures réparties partout
  fourreau: phy(0x211f1e, 0.36, 0.5, 'paintDark', { tint: 0.12, rough: 0.45, cs: 3 }, { teinte: 0.3, crasse: 0.05, rouille: 0, rayures: 0.8, aretes: 0.6, bas: 0.12, nuage: 0.1, grain: 0.6, long: 1, poussiere: 0.5, terre: BOUE, nu: 0x857f75 }),
  tete: std(0x918c84, 0.95, 0.3, 'cast', { fine: 0.03, tint: 0.08, tache: 0.4 }, { teinte: 0.25, crasse: 0.08, rouille: 0.9, rayures: 0.45, aretes: 0.75, bas: 0.3, nuage: 0.15, plaques: 0.12, terre: 0x776d60, nu: 0xc4c0b7 }), // F08 brun gris, F04 rouillé
  queue: std(0x9b978f, 0.95, 0.27, 'machined', { rough: 0.32, tint: 0.1, tache: 0.6 }, { teinte: 0.25, crasse: 0.07, rouille: 0.9, rayures: 0.5, aretes: 0.6, bas: 0, nuage: 0.15, terre: 0x54483b, nu: 0xcfcbc3 }),
  carbure: std(0xc4c6c6, 0.75, 0.36, 'chrome', { tint: 0.05 }),
  sertissage: std(0x2a2623, 0.5, 0.75, 'cast', { fine: 0.05 }),
  plastique: std(0xe4e1d6, 0, 0.5, 'plastic'),
  chuck: std(0x99958d, 0.96, 0.27, 'machined', { rough: 0.25, tint: 0.06, tache: 0.3 }, { teinte: 0.22, crasse: 0.05, rouille: 0, rayures: 0.6, aretes: 0.7, bas: 0.12, nuage: 0.12, terre: 0x6a6052, nu: 0xcfcbc3 }),
  anneau: phy(0xe0bb10, 0.5, 0.3, 'paint', { tint: 0.12 }, { teinte: 0.25, crasse: 0.14, rayures: 0.4, aretes: 1, bas: 0, reste: 0.55, terre: 0x4a4238, nu: 0x8a867e, peinture: 0x6d675e }), // F08 : peinture jaune sur acier
  saver: std(0x3f4043, 0.8, 0.4, 'machined', { rough: 0.36, tint: 0.1, tache: 0.6 }, { teinte: 0.25, crasse: 0.06, rouille: 0, rayures: 0.55, aretes: 0.7, bas: 0.15, nuage: 0.1, plaques: 0.12, terre: 0x6a6052, nu: 0xa9a59d }), // F18 : noir
  // F03 : fonte brune, boue, restes de peinture jaune dans la cuvette et dessus ; F04 : fût rouillé
  casse: std(0x70604f, 0.3, 0.8, 'cast', { fine: 0.2, wave: 0.04, tint: 0.2, cs: 3 }, { teinte: 0.4, crasse: 0.12, rouille: 0.55, rayures: 0.35, aretes: 0.5, bas: 0, reste: 0.6, nuage: 0.2, grain: 1, long: 0.25, plaques: 0.4, terre: 0x968c7c, nu: 0xa39b8d, peinture: 0x9c7c33 }),
  fut: std(0x5a4537, 0.3, 0.82, 'cast', { fine: 0.18, wave: 0.03, tint: 0.2, cs: 3 }, { teinte: 0.4, crasse: 0.1, rouille: 0.72, rayures: 0.35, aretes: 0.4, bas: 0.35, nuage: 0.2, grain: 1, long: 0.4, plaques: 0.15, terre: 0x7d7362, nu: 0x8f8578 }),
  rouge: phy(0xa8191d, 0.45, 0.5, 'paint', { tint: 0.1, rough: 0.35 }, { teinte: 0.16, crasse: 0.05, rayures: 0.16, aretes: 0.12, bas: 0.3, terre: 0x7a6d5e, nu: 0x8c6660 }),
  essieu: std(0x9a9893, 0.88, 0.42, 'machined'),
  gaine: std(0xa3a3a0, 0, 0.72, 'rubber'),
  pneuChariot: std(0x202021, 0, 0.86, 'rubber'),
};
const CAOU = { plastique: 'plastiqueTubePied', gaine: 'caoutchoucGaine', pneuChariot: 'caoutchoucPneu' }; // noms lus par usure.js
const mats = new Map();
export function M(n) {
  if (typeof n !== 'string') return n;
  if (!mats.has(n)) { const m = DEF[n](); m.name = CAOU[n] || `ith-${n}`; if (['carbure', 'plastique', 'graisse', 'sertissage'].includes(n)) m.userData.usee = true; mats.set(n, m); }
  return mats.get(n);
}

// ------------------------------------------------------------------ surfaces
/** Triangles à normales données. */
export class Sac {
  constructor() { this.p = []; this.n = []; this.u = []; }
  tri(a, b, c, na, nb = na, nc = na) { this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); this.n.push(na[0], na[1], na[2], nb[0], nb[1], nb[2], nc[0], nc[1], nc[2]); }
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
export function relief(contour, ang, m, { saute = null, creux = false, vif = 0.8, bords = true } = {}) { // bords : false, surface sans arête à user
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
  const LOIN = 20, dist = (p, q) => { const x = p[0] - q[0], y = p[1] - q[1], z = p[2] - q[2]; return Math.sqrt(x * x + y * y + z * z); };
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
    const bb = bords ? bord(i, j, -1, 0) : LOIN, bh = bords ? bord(i, j, 1, 0) : LOIN, bg = bords ? bord(i, j, 0, -1) : LOIN, bd = bords ? bord(i, j, 0, 1) : LOIN, k0 = (j + 1) % A;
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
  // Ø et longueurs de la norme. Pas : six gros filets ronds sur la hauteur, comptés sur la photo F02 du marteau de 6 po
  // (95,3 mm de long mesurés aussi) ; la norme REG en ferait 15. Le 2 3/8 reprend la même proportion.
  '2-3-8': { r0: 34.15, L: 76.2, pas: 12.2, prof: 2.6, ame: 14 }, // Ø 68,3 à l'épaulement, cône 1/6
  '3-1-2': { r0: 47.65, L: 95.3, pas: 15.2, prof: 3.4, ame: 22 }, // Ø 95,3
};
/**
 * Gros filet rond en hélice à droite : crête large et émoussée, gorge étroite. R : rayon des crêtes en x0. Au bout libre
 * (bout) les gorges se referment sur une lèvre pleine ; ailleurs elles s'éteignent sur l'âme.
 */
const filets = new Map(); // même filet, autre hauteur : géométrie partagée
export function filetRond(x0, x1, R, o) {
  const k = JSON.stringify([+(x1 - x0).toFixed(3), +R.toFixed(3), o]);
  if (!filets.has(k)) filets.set(k, tracerFilet(0, x1 - x0, R, o));
  const f = filets.get(k).clone(); f.position.x = x0; return f;
}
function tracerFilet(x0, x1, R, { pas, prof, cone, interne = false, bout = false, m = 'filet', seg = 40, n = 10, p = 3.2 }) {
  const N = Math.ceil(((x1 - x0) / pas) * n), l = [];
  for (let i = 0; i <= N; i++) {
    const x = x0 + ((x1 - x0) * i) / N, f0 = Math.min(1, (x - x0) / (pas * 0.35)), f1 = Math.min(1, (x1 - x) / (pas * 0.6));
    l.push([x, (a) => {
      const t = (((x - x0) / pas - a / TAU) % 1 + 1) % 1, g = Math.abs(2 * t - 1) ** p; // g = 1 au fond de la gorge
      if (interne) return R + (x - x0) * cone - prof * g * Math.min(f0, f1);
      return R + (x - x0) * cone - prof * (1 - (1 - g) * f0) * (bout ? f1 : 1);
    }]);
  }
  return lisse(relief(interne ? l.reverse() : l, angles(seg), m, { vif: 0.2, creux: interne, bords: false }));
}
/** Bout mâle conique dont l'épaulement est à x = E : contour de l'âme (à la suite de l'extérieur) et filet en hélice. */
export function male(t) {
  const p = API[t], r = (x) => p.r0 - p.prof - 0.25 - x / 12;
  return {
    contour: (E) => [[E, r(0) + 0.6], [E + 4, r(4)], [E + p.L - 7, r(p.L - 7)], [E + p.L - 7, p.r0 - (p.L - 7) / 12 - 0.05], [E + p.L - 2.5, p.r0 - p.L / 12 - 0.1], [E + p.L - 0.7, p.r0 - p.L / 12 - 1], [E + p.L, p.r0 - p.L / 12 - 2.8], [E + p.L, p.ame + 2], [E + p.L - 2, p.ame]],
    filet: (E) => filetRond(E + 3.5, E + p.L - 7, p.r0 - 3.5 / 12, { pas: p.pas, prof: p.prof, cone: -1 / 12, bout: true }),
  };
}
/** Bout femelle conique ouvert vers le bas en x = 0 : contour de l'alésage (de l'âme vers le bas) et filet intérieur. */
export function femelle(t, m = 'filet') {
  const p = API[t], r = (x) => p.r0 + 0.65 - x / 12, L = p.L + 6;
  return {
    contour: [[L + 14, p.ame], [L, r(L) - 1], [L - 1, r(L)], [6, r(6)], [5, p.r0 + 1.6], [1.6, p.r0 + 1.9], [0, p.r0 + 3.2]],
    filet: () => filetRond(6, L - 2, r(6) - 0.2, { pas: p.pas, prof: p.prof, cone: -1 / 12, interne: true, m }),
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
export function piece(cle, fabrique, { debout = true, graisse = 0.05, echelle = 0.001, rouille = 0.35, frotte = null } = {}) {
  if (!pieces.has(cle)) {
    let o = new THREE.Group(); o.add(...[fabrique()].flat(5).filter(Boolean));
    if (debout) o = tourner(o, 'y');
    const e = new THREE.Group(); e.add(o); e.scale.setScalar(echelle);
    const g = fondre(e), graine = ((h) => h - Math.floor(h))(Math.sin([...cle].reduce((h, c) => (h * 31 + c.charCodeAt(0)) % 9973, 7) * 12.9898) * 43758.5453); // brassée : deux clés voisines donnent deux motifs sans rapport
    g.traverse((q) => { // graine, hauteur et rouille de la pièce, lues par salete.js
      if (!q.isMesh) return;
      const P = q.geometry.attributes.position, a = new Float32Array(P.count * 4);
      for (let i = 0; i < P.count; i++) { a[i * 4] = graine; a[i * 4 + 1] = Math.max(0, P.getY(i)); a[i * 4 + 2] = rouille; a[i * 4 + 3] = frotte ? frotte(P.getY(i) / echelle) : 0; }
      q.geometry.setAttribute('aSale', new THREE.BufferAttribute(a, 4));
    });
    usureCubex(g, { solY: 0, graisse, neuve: true }); // ni pastilles de rouille ni éclats : la saleté vient de salete.js
    pieces.set(cle, g);
  }
  return pieces.get(cle).clone();
}
export const place = (o, p) => { o.position.set(...p); return o; };
