// Petite quincaillerie hydraulique du groupe « roulage » : raccords droits, coudes, tés, bouchons, demi-brides SAE.
// Chaque raccord se visse sur une prise et rend la prise suivante (bout du mâle, « male : true » : le boyau s'y
// raccorde sans second adaptateur). R : rayon du taraudage, r : rayon extérieur du boyau qui suivra.
import * as THREE from 'three';
import { S as formes, G, T, prise, fondre, versAxe, tuyau, V } from '../commun.js';
import { raccord } from '../../_commun/raccords.js';
import { relier, poserGaine } from './acheminement.js';

export const R = { 4: 0.007, 6: 0.009, 8: 0.011, 10: 0.0125, 12: 0.015, 16: 0.019, 20: 0.024, 32: 0.032 };
/** Révolution : profil [rayon, hauteur] donné dans n'importe quel sens, remis dehors vers dehors. */
export function tour(profil, m, o = {}) {
  let a = 0; profil.forEach(([x, y], i) => { const [u, v] = profil[(i + 1) % profil.length]; a += x * v - u * y; });
  return S.lathe(a < 0 ? profil.slice().reverse() : profil, m, o);
}
/** Vue de la machine entière : mêmes pièces, mêmes places, facettes réduites. allege(f) construit f() dans ce mode. */
let LEGER = false;
export function allege(oui, f) { const avant = LEGER; LEGER = oui || avant; try { return f(); } finally { LEGER = avant; } }
const tete = (d, L) => { const h = formes.lathe([[0, 0], [d * 0.92, 0], [d * 0.92, d * 0.62], [0, d * 0.64]], 'zinc', { seg: 6 }); return h; };
/** Cordons de soudure : laissés de côté dans la vue de la machine entière (3 à 4 mm de large). */
export const cordonFin = (f) => (...x) => (LEGER ? new THREE.Group() : f(...x));
export const S = { ...formes,
  lathe: (p, m, o = {}) => formes.lathe(p, m, LEGER && o.seg > 10 ? { ...o, seg: Math.max(10, Math.round(o.seg * 0.5)) } : o),
  bolt: (d, L, m, o = {}) => (LEGER && o.axis !== 'x' ? (o.axis === 'z' ? T(G(tete(d)), [0, 0, 0], [Math.PI / 2, 0, 0]) : tete(d)) : formes.bolt(d, L, m, o)),
  nut: (d, h, m, o = {}) => (LEGER ? T(G(formes.lathe([[0, -h / 2], [d * 0.577, -h / 2], [d * 0.577, h / 2], [0, h / 2]], m, { seg: 6 })), [0, 0, 0], o.axis === 'x' ? [0, 0, Math.PI / 2] : o.axis === 'z' ? [Math.PI / 2, 0, 0] : [0, 0, 0]) : formes.nut(d, h, m, o)),
  box: (x, y, z, m, o) => (LEGER ? formes.box(x, y, z, m) : formes.box(x, y, z, m, o)),
  cyl: (r, h, m, o = {}) => formes.cyl(r, h, m, LEGER ? { ...o, seg: Math.min(o.seg || 24, r > 0.05 ? 24 : r > 0.02 ? 14 : 8) } : o),
  ring: (a, b, h, m, o = {}) => formes.ring(a, b, h, m, LEGER ? { ...o, seg: Math.min(o.seg || 32, a > 0.05 ? 28 : a > 0.02 ? 14 : 8) } : o),
  boltSet: (l, d, L, m, o) => (LEGER && !o ? fondre(...l.map((p) => T(tete(d), p))) : formes.boltSet(l, d, L, m, o)),
};
const memo = new Map();
const M = (k0, f) => { const k = `${LEGER ? 'l' : ''}${k0}`; if (!memo.has(k)) memo.set(k, f()); return memo.get(k).clone(); };
const seg = (r) => (LEGER ? 9 : r > 0.02 ? 20 : r > 0.0125 ? 14 : 12);
const poser = (o, p, d) => { versAxe(p, d).decompose(o.position, o.quaternion, o.scale); return G(o); };
const suite = (p, d) => ({ ...prise(p, d), male: true });
const hexa = (s, h, y) => S.lathe([[0, y - h / 2], [s * 0.5, y - h / 2], [s * 0.577, y - h * 0.36], [s * 0.577, y + h * 0.36], [s * 0.5, y + h / 2], [0, y + h / 2]], 'zinc', { seg: 6 });
const male = (r, y0, L) => S.lathe([[0.84 * r, y0], [0.84 * r, L + 0.05 * r], [0.76 * r, L + 0.1 * r], [0.76 * r, L + 0.45 * r], [0.55 * r, L + 0.45 * r], [0.55 * r, y0]], 'zinc', { seg: seg(r) });

/** Raccord droit : embase vissée (rayon de port rp), six-pans, bout mâle vers le boyau r. */
export function droit(q, r, rp = r) {
  const m = Math.max(r, rp), L = 0.1 * rp + 0.8 * m + 0.35 * r;
  const o = M(`d${r}:${rp}`, () => fondre(S.lathe([[0, -0.06 * rp], [1.22 * rp, -0.06 * rp], [1.22 * rp, 0.1 * rp], [0, 0.1 * rp]], 'zinc', { seg: seg(rp) }), hexa(2.35 * m, 0.8 * m, 0.1 * rp + 0.4 * m), male(r, 0.1 * rp + 0.5 * m, L)));
  return { objet: poser(o, q.p, q.d), prise: suite(V(q.p).addScaledVector(q.d, L), q.d) };
}
/** Coude forgé (90 par défaut) : embase six-pans, corps coudé, bout mâle vers « vers ». */
export function coude(q, vers, r, rp = r, angle = 90) {
  const D = V(q.d).normalize(), W = V(vers), N = W.addScaledVector(D, -W.dot(D)).normalize(), m = Math.max(r, rp);
  const a = (angle * Math.PI) / 180, h = 0.1 * rp + 0.7 * m, c = h + 1.5 * r;
  const o = M(`c${r}:${rp}:${angle}`, () => {
    const u = [Math.sin(a), Math.cos(a), 0], L = 2.3 * r, b = (t) => [u[0] * t, c + u[1] * t, 0];
    const bout = poser(G(hexa(2.05 * r, 0.7 * r, 1.45 * r), male(r, 1.2 * r, L)), [0, c, 0], u);
    return fondre(S.lathe([[0, -0.06 * rp], [1.2 * rp, -0.06 * rp], [1.2 * rp, 0.1 * rp], [0, 0.1 * rp]], 'zinc', { seg: seg(rp) }), hexa(2.35 * m, 0.6 * m, 0.1 * rp + 0.3 * m), tuyau([[0, h * 0.8, 0], [0, c, 0], b(1.5 * r)], 0.98 * r, 'zinc', { rc: 0.9 * r, radial: LEGER ? 7 : 12 }), bout);
  });
  const Z = new THREE.Vector3().crossVectors(N, D), g = o;
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(N, D, Z)); g.position.copy(q.p);
  const d = N.clone().multiplyScalar(Math.sin(a)).addScaledVector(D, Math.cos(a));
  return { objet: G(g), prise: suite(V(q.p).addScaledVector(D, c).addScaledVector(d, 2.3 * r), d) };
}
/** Té d'union : entrée vissée ou libre en p, deux branches opposées selon « axe » (une seule si run), pied. Rend [branche +, branche -, pied]. */
export function te(p, axe, pied, r, run = false) {
  const A = V(axe).normalize(), P = V(pied).normalize(), Z = new THREE.Vector3().crossVectors(P, A), L = 2.3 * r;
  const o = M(`t${r}:${run}`, () => {
    const b = (u) => poser(G(hexa(2.05 * r, 0.6 * r, 1.45 * r), male(r, 1.2 * r, L)), [0, 0, 0], u);
    return fondre(T(S.cyl(1.02 * r, (run ? 1.7 : 3.2) * r, 'zinc', { seg: 14 }), [0, run ? 0.75 * r : 0, 0]), T(S.cyl(1.02 * r, 1.9 * r, 'zinc', { axis: 'x', seg: 14 }), [0.8 * r, 0, 0]), S.ball(1.16 * r, 'zinc'), b([0, 1, 0]), ...(run ? [] : [b([0, -1, 0])]), b([1, 0, 0]));
  });
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(P, A, Z)); o.position.set(...p);
  const f = (d) => suite(V(p).addScaledVector(d, L), d);
  return { objet: G(o), prises: [f(A), f(A.clone().negate()), f(P)] };
}
/** Bouchon six-pans vissé (tête apparente), ou capuchon posé sur un mâle. */
export function bouchon(q, r) {
  const o = q.male
    ? M(`k${r}`, () => fondre(S.lathe([[0.8 * r, 0], [1.12 * r, 0], [1.12 * r, 0.2 * r], [0, 0.2 * r]], 'zinc', { seg: seg(r) }), hexa(2.3 * r, 0.9 * r, 0.55 * r), S.lathe([[0, 1 * r], [0.95 * r, 1 * r], [0.8 * r, 1.15 * r], [0, 1.15 * r]], 'zinc', { seg: seg(r) })))
    : M(`b${r}`, () => fondre(S.lathe([[0, -0.05 * r], [1.25 * r, -0.05 * r], [1.25 * r, 0.12 * r], [0, 0.12 * r]], 'zinc', { seg: seg(r) }), hexa(2 * r, 0.6 * r, 0.42 * r)));
  return poser(o, q.p, q.d);
}
/** Entraxes des vis des brides SAE code 62 : [selon u, selon w], diamètre de vis (m). */
export const SAE = { 12: [0.0508, 0.0238, 0.010], 16: [0.0572, 0.0278, 0.0127], 20: [0.0667, 0.0318, 0.0127], 32: [0.0778, 0.0429, 0.0127] };
/**
 * Bride SAE en deux moitiés sur la prise q ; u : direction du grand entraxe. vis : false quand les vis sont des lignes
 * à part (rendues dans positions). Rend la prise de sortie (bout du col à bride).
 */
export function bride(q, u, n, { vis = true } = {}) {
  const [a, b, dv] = SAE[n], r = R[n], D = V(q.d).normalize(), U = V(u).addScaledVector(D, -V(u).dot(D)).normalize(), W = new THREE.Vector3().crossVectors(U, D), e = r * 0.95;
  const o = M(`f${n}:${vis}`, () => {
    const w = b + 2.3 * dv, l = a + 2.3 * dv, demi = (s) => { // demi-bride, contour (x : U, z : W)
      const pts = [[-l / 2, s * 0.0006], [-l / 2, s * (w / 2 - 0.008)], [-l / 2 + 0.008, s * w / 2], [l / 2 - 0.008, s * w / 2], [l / 2, s * (w / 2 - 0.008)], [l / 2, s * 0.0006]];
      const rr = r * 1.02; for (let i = 0; i <= (LEGER ? 4 : 10); i++) { const t = (Math.PI * i) / (LEGER ? 4 : 10); pts.push([rr * Math.cos(t), s * Math.max(0.0006, rr * Math.sin(t))]); }
      return T(S.extrude(s > 0 ? pts : pts.slice().reverse(), e, 'darkSteel'), [0, e / 2, 0], [Math.PI / 2, 0, 0]);
    };
    const c = [demi(1), demi(-1), S.lathe([[0.62 * r, 0], [r, 0], [r, e * 0.6], [0.8 * r, e + 0.002], [0.8 * r, e + 0.5 * r], [0.62 * r, e + 0.5 * r], [0.62 * r, 0]], 'zinc', { seg: 20 })];
    if (vis) c.push(S.boltSet([[a / 2, e, b / 2], [-a / 2, e, b / 2], [a / 2, e, -b / 2], [-a / 2, e, -b / 2]], dv, dv * 1.2, 'zinc'));
    return fondre(...c);
  });
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(U, D, W)); o.position.copy(q.p);
  const positions = [[1, 1], [-1, 1], [1, -1], [-1, -1]].map(([i, j]) => V(q.p).addScaledVector(D, e).addScaledVector(U, (i * a) / 2).addScaledVector(W, (j * b) / 2));
  return { objet: G(o), prise: suite(V(q.p).addScaledVector(D, e), D), positions };
}
/** Vis à tête hexagonale posée en p, tête vers d ; rondelle à part. */
export const visSeule = (p, d, dv, L) => poser(M(`v${dv}:${L}`, () => G(S.bolt(dv, L, 'zinc'))), p, d);
export const rondelle = (p, d, dv, e = 0.002) => poser(M(`r${dv}:${e}`, () => T(S.ring(dv * 1.05, dv * 0.55, e, 'zinc', { seg: LEGER ? 7 : 16 }), [0, e / 2, 0])), p, d);
/** Boyau entre deux prises ; un bout « male » ne reçoit pas de second adaptateur. */
/** Dans la vue de la machine entière, boyau simplifié ; sinon f. */
export const selonVue = (f) => (A, B, r, o) => (LEGER ? boyauLeger(A, B, r, o) : f(A, B, r, o));
export const enLeger = () => LEGER;
export const boyau = (A, B, r, o = {}) => {
  const n = { sol: false, radial: r < 0.012 ? 7 : r < 0.02 ? 8 : 11, ...o, raccordA: { adapt: !A.male, ...o.raccordA }, raccordB: { adapt: !B.male, ...o.raccordB } };
  return LEGER ? boyauLeger(A, B, r, n) : relier(A, B, r, n);
};
const simple = {
  a: (r) => S.lathe([[1.2 * r, 0], [1.3 * r, 0.1 * r], [1.3 * r, 0.9 * r], [0.8 * r, 1 * r]], 'zinc', { seg: 6 }),
  e: (r) => S.lathe([[1.25 * r, 0], [1.44 * r, 0.1 * r], [1.44 * r, 0.95 * r], [0.7 * r, 1.5 * r]], 'zinc', { seg: 6 }),
  d: (r) => S.lathe([[0.66 * r, -0.15 * r], [0.66 * r, 0.45 * r], [1.34 * r, 0.8 * r], [1.34 * r, 5.25 * r], [0.98 * r, 5.3 * r]], 'zinc', { seg: 8 }),
};
/** Remplace l'adaptateur, l'écrou et la douille d'un raccord commun par leurs formes simplifiées (géométries partagées). */
export function simplifier(objet, r, adapt = false) {
  const noms = adapt ? ['a', 'e', 'd'] : ['e', 'd'];
  objet.children.filter((c) => !c.userData.coude).forEach((c, i) => { const g = G(M(`s${noms[i]}${r}`, () => fondre(simple[noms[i]](r)))); g.position.copy(c.position); g.quaternion.copy(c.quaternion); objet.remove(c); objet.add(g); });
}
/** Même tracé et mêmes raccords que relier(), formes simplifiées. */
function boyauLeger(A, B, r, { versA = null, versB = null, raccordA, raccordB, circuit = null, radial, ...o }) {
  const bout = (q, vers, k) => { const x = raccord(q, r, { vers, ...k }); simplifier(x.objet, r, k.adapt); return x; };
  const a = bout(A, versA, raccordA), b = bout(B, versB, raccordB);
  return poserGaine(a, b, r, o, circuit, { radial: r > 0.02 ? 8 : r > 0.012 ? 6 : 5, pas: 3.2 });
}
/** Bossage taraudé ouvert, du plan de base jusqu'à la prise. */
export const bossage = (q, r, h, mat = 'red') => poser(S.lathe([[1.5 * r, -h], [1.5 * r, -0.0015], [1.42 * r, 0], [0.82 * r, 0], [0.82 * r, -Math.min(h, r)], [0, -Math.min(h, r)]], mat, { seg: seg(r) + 4 }), q.p, q.d);
