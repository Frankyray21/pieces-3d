// Raccords forgés, brides et bouchons du groupe « pompe ». Chaque fonction se pose sur un orifice (prise) et rend
// { o, s } : l'objet et la ou les prises de ses bouts mâles à portée conique, où le boyau se visse (raccord sans adaptateur).
import * as THREE from 'three';
import { S, G, T, V, fondre, versAxe, prise, gaine, rr, lunules } from '../commun.js';
import { relier } from '../roulage/acheminement.js';
import { selonVue, enLeger } from '../roulage/pieces.js';

const fac = (r) => (r > 0.0125 ? 18 : 12);
/** Objet dessiné le long de +Y, posé sur l'orifice q ; tour : angle autour de l'axe. */
export function surPrise(o, q, tour = 0) {
  const g = G(o); if (tour) o.rotation.y = tour;
  versAxe(q.p, q.d).decompose(g.position, g.quaternion, g.scale); return g;
}
export const le = (q, k) => q.p.clone().addScaledVector(q.d, k);
const hexa = (s, y0, y1, m) => S.lathe([[0, y0], [s * 0.5, y0], [s * 0.577, y0 + s * 0.07], [s * 0.577, y1 - s * 0.07], [s * 0.5, y1], [0, y1]], m, { seg: 6 });
/** Bout mâle : collet, filets, portée à 37° ; l'écrou du boyau commence en y0. */
const male = (r, y0, m) => S.lathe([[0.9 * r, y0 - 0.02 * r], [0.84 * r, y0], [0.84 * r, y0 + 0.1 * r], [0.76 * r, y0 + 0.14 * r], [0.76 * r, y0 + 0.4 * r], [0.5 * r, y0 + 0.55 * r], [0, y0 + 0.55 * r]], m, { seg: fac(r) });

/** Raccord droit. rb : grosseur du bout vissé dans la pièce ; joint : collet du bossage SAE. */
export function droit(q, r, { rb = r, m = 'zinc', joint = true, L = 0 } = {}) {
  const h = Math.max(r, rb), y1 = 0.1 * rb + 0.85 * h, y2 = y1 + (0.12 + L) * r;
  const o = fondre(S.lathe([[0, -0.08 * rb], [1.15 * rb, -0.08 * rb], [1.15 * rb, joint ? 0.12 * rb : 0], [0, joint ? 0.12 * rb : 0]], m, { seg: fac(rb) }), hexa(2.3 * h, 0.08 * rb, y1, m),
    S.lathe([[0.95 * r, y1 - 0.02 * r], [0.95 * r, y2], [0.8 * r, y2]], m, { seg: fac(r) }), male(r, y2, m));
  return { o: surPrise(o, q), s: { p: le(q, y2), d: q.d.clone() } };
}
/** Raccord forgé à plusieurs bouts (coude, té) : sorties = directions dans le repère de l'assemblage. */
export function forge(q, sorties, r, { rb = r, h = null, bras = 1.9 * r, m = 'zinc', tournant = false } = {}) {
  const H = h ?? 0.95 * rb + 1.15 * r, g = G(), s = [];
  g.add(surPrise(G(S.lathe([[0, -0.08 * rb], [1.15 * rb, -0.08 * rb], [1.15 * rb, 0.1 * rb], [0, 0.1 * rb]], m, { seg: fac(rb) }), hexa((tournant ? 2.5 : 2.3) * rb, 0.02 * rb, 0.88 * rb, m),
    S.lathe([[0, 0.8 * rb], [0.98 * r, 0.8 * rb], [0.98 * r, H], [0, H]], m, { seg: fac(r) })), q));
  const c = le(q, H);
  // Corps forgé : bloc aux arêtes rondes, aligné sur les bras.
  const w = V(sorties.find((d) => Math.abs(V(d).normalize().dot(q.d)) < 0.9) ?? [q.d.y, q.d.z, q.d.x]).normalize(), z = new THREE.Vector3().crossVectors(w, q.d).normalize();
  const b = S.box(2.1 * r, 2.1 * r, 2.1 * r, m, { r: 0.5 * r }); b.position.copy(c); b.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(q.d, z), q.d, z)); g.add(b);
  for (const d of sorties) {
    const D = V(d).normalize();
    g.add(surPrise(G(S.lathe([[0, 0], [0.95 * r, 0], [0.95 * r, bras - 0.35 * r], [1.08 * r, bras - 0.3 * r], [1.08 * r, bras], [0.8 * r, bras]], m, { seg: fac(r) }), male(r, bras, m)), { p: c, d: D }));
    s.push({ p: c.clone().addScaledVector(D, bras), d: D });
  }
  return { o: fondre(g), s };
}
/** Raccord de cloison : q posé sur la tôle, d vers l'avant ; ep : épaisseur. Rend les prises avant et arrière. */
export function cloison(q, r, ep, { m = 'zinc', avant = null } = {}) {
  const dos = { p: le(q, -ep), d: q.d.clone().negate() }, a = 1.0 * r;
  const o = fondre(surPrise(G(hexa(2.5 * r, 0, 0.8 * r, m), S.lathe([[0, 0.7 * r], [0.95 * r, 0.7 * r], [0.95 * r, a], [0.8 * r, a]], m, { seg: fac(r) }), avant ? G() : male(r, a, m)), q),
    surPrise(G(S.lathe([[0, 0], [1.4 * r, 0], [1.4 * r, 0.12 * r], [0, 0.12 * r]], m, { seg: fac(r) }), hexa(2.5 * r, 0.12 * r, 0.75 * r, m), S.lathe([[0, 0.6 * r], [0.93 * r, 0.6 * r], [0.93 * r, 1.05 * r], [0.8 * r, 1.05 * r]], m, { seg: fac(r) }), male(r, 1.05 * r, m)), dos));
  return { o, avant: { p: le(q, a), d: q.d.clone() }, arriere: { p: le(dos, 1.05 * r), d: dos.d } };
}
/** Bouchon à empreinte, dans son manchon soudé (manchon : hauteur, 0 pour aucun). */
export function bouchon(q, r, { m = 'zinc', manchon = 0.35, empreinte = true } = {}) {
  const h = manchon * r, k = 0.36 * r;
  return surPrise(fondre(
    manchon ? S.lathe([[0, -0.1 * r], [1.5 * r, -0.1 * r], [1.5 * r, h - 0.08 * r], [1.42 * r, h], [1.02 * r, h], [1.02 * r, h - 0.2 * r]], 'steel', { seg: fac(r) + 6 }) : G(),
    S.lathe([[0, h * 0.4], [r, h * 0.4], [r, h + 0.18 * r], [0.9 * r, h + 0.28 * r], [empreinte ? k * 1.16 : 0, h + 0.28 * r]], m, { seg: fac(r) + 6 }),
    ...(empreinte ? [S.lathe([[k * 1.17, h + 0.281 * r], [k * 1.17, h + 0.0 * r], [0, h + 0.0 * r]], 'rubber', { seg: 6 }), lunules(1.17 * k, h + 0.27 * r, m)] : [])), q);
}
/** Trous de fixation des brides SAE code 61 : [entraxe long, entraxe court, rayon de tête, diamètre des vis]. */
export const SAE61 = { 16: { a: 0.0524, b: 0.0262, R: 0.0222, d: 0.0095, e: 0.0165 }, 32: { a: 0.0778, b: 0.0429, R: 0.0357, d: 0.0127, e: 0.021 } };
/** Vis d'une bride : quatre points dans le repère de la bride (Y sortant), long côté selon X. */
export const trousBride = (n) => { const { a, b } = SAE61[n]; return [[a / 2, b / 2], [a / 2, -b / 2], [-a / 2, b / 2], [-a / 2, -b / 2]]; };
/** Deux demi-brides et la tête à épaulement ; long côté vertical si tour = 0 sur un flanc. */
export function bride(q, n, { tour = 0, visIncluses = false } = {}) {
  const { a, b, R, d, e } = SAE61[n], W = a + 2.5 * d, H = b + 2.5 * d, g = G(), k = 26;
  const demi = (s) => {
    const p = []; const y0 = 0.0009;
    p.push([-W / 2 + 0.008, H / 2], [W / 2 - 0.008, H / 2], [W / 2, H / 2 - 0.008], [W / 2, y0], [R * 0.86, y0]);
    for (let i = 1; i < k; i++) { const t = (Math.PI * i) / k; p.push([R * 0.86 * Math.cos(t), Math.max(y0, R * 0.86 * Math.sin(t))]); }
    p.push([-R * 0.86, y0], [-W / 2, y0], [-W / 2, H / 2 - 0.008]);
    const o = S.extrude(p.map(([x, y]) => [x, y * s]), e, 'zinc', { bevel: 0.0012 });
    o.rotation.x = -Math.PI / 2; o.position.y = e / 2 + 0.0015; return o;
  };
  g.add(demi(1), demi(-1), S.lathe([[0, 0], [R, 0], [R, 0.006], [R * 0.84, 0.007], [R * 0.84, e + 0.006], [R * 0.7, e + 0.008], [0, e + 0.008]], 'zinc', { seg: 28 }));
  if (visIncluses) g.add(S.boltSet(trousBride(n).map(([x, z]) => [x, e + 0.0015, z]), d, e * 1.6, 'zinc'));
  return { o: surPrise(fondre(g), q, tour), s: { p: le(q, e + 0.007), d: q.d.clone() }, e };
}
/** Boyau entre deux bouts mâles (raccords déjà posés). */
export const boyau = (A, B, r, o = {}) => selonVue(relier)(A, B, r, { sol: false, tours: 90, ...o, raccordA: { adapt: false, ...(o.raccordA || {}) }, raccordB: { adapt: false, ...(o.raccordB || {}) } });
/** Gros boyau d'aspiration court : douilles serties courtes sur des brides. */
export function boyauBrides(A, B, r, points = []) {
  const d = (q) => surPrise(fondre(S.lathe([[0, -0.004], [0.86 * r, -0.004], [0.86 * r, 0.25 * r], [1.17 * r, 0.32 * r], ...[0, 1, 2, 3].flatMap((i) => [[1.17 * r, (0.55 + i * 0.42) * r], [1.1 * r, (0.6 + i * 0.42) * r], [1.1 * r, (0.7 + i * 0.42) * r], [1.17 * r, (0.75 + i * 0.42) * r]]), [1.17 * r, 2.2 * r], [1.1 * r, 2.28 * r], [0.99 * r, 2.28 * r], [0.99 * r, 1.4 * r]], 'zinc', { seg: 28 })), q);
  const a = le(A, 0.8 * r), b = le(B, 0.8 * r);
  const c = new THREE.CubicBezierCurve3(a, le(A, 0.8 * r + a.distanceTo(b) * 0.45), le(B, 0.8 * r + a.distanceTo(b) * 0.45), b);
  return G(gaine(c.getPoints(24), r, 'hose', enLeger() ? { radial: 12, pas: 1.6 } : { radial: 24, pas: 0.7 }), d(A), d(B));
}
export { prise, rr, T };
