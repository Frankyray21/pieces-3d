// Petites pièces et matières propres au groupe « mat » (glissière DR-0119, X-Spec, Boyles).
import { filet } from '../soudure.js';
import * as THREE from 'three';
import { withFinish } from '../../../viewer/materials.js';
import { S, G, T, C, PI, tuyau, versAxe, barre, prise, fondre, tx as tx0, ty as ty0, tz as tz0 } from '../commun.js';

const cache = new Map();
const matiere = (nom, p, fin, reg) => {
  if (!cache.has(nom)) { const K = p.clearcoat !== undefined ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial; const m = new K({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...p }); m.name = nom; cache.set(nom, withFinish(m, fin, reg)); }
  return cache.get(nom);
};
export const N = {
  // Visserie grade 8 zinguée jaune.
  get jaune() { return matiere('zincJaune4845', { color: 0x8f7a4c, metalness: 0.7, roughness: 0.52 }, 'machined', { fine: 0.08 }); },
  get usine() { return matiere('usine4845', { color: 0x8d9092, metalness: 0.82, roughness: 0.38 }, 'machined', { fine: 0.1 }); },
  // Mandrin au front : rouge de la photo ; tambour central noirci par la graisse et la chaleur.
  get rougeMandrin() { return matiere('rouge-4845-mandrin', { color: 0x9a1619, metalness: 0, roughness: 0.46, clearcoat: 0.45, clearcoatRoughness: 0.28 }, 'paint', { tint: 0.22, rough: 0.3, wave: 0.008 }); },
  get brunMandrin() { return matiere('brun-4845-mandrin', { color: 0x4a2620, metalness: 0.15, roughness: 0.5 }, 'cast', { tint: 0.28, fine: 0.06 }); },
  // Plaque d'ancrage au front : acier brut, rouille brun gris, restes de peinture (photo).
  get plaqueBrute() { return matiere('acier-4845-plaque', { color: 0x7c7064, metalness: 0.34, roughness: 0.72 }, 'paintRust', { fine: 0.14, tint: 0.3, large: 0.4, rust: 0.13 }); },
  // La même plaque hors du trou : acier brut gris brun, moins rouillé, faces frottées.
  get plaqueUsee() { return matiere('acier-4845-plaque-usee', { color: 0x857b70, metalness: 0.42, roughness: 0.62 }, 'paintRust', { fine: 0.12, tint: 0.24, large: 0.4, rust: 0.06 }); },
  // Serre-tiges : noir terni, usé jusqu'au gris (photo de la tête).
  get noirTerni() { return matiere('noirTerni4845', { color: 0x313130, metalness: 0.28, roughness: 0.56 }, 'cast', { fine: 0.09, tint: 0.3, large: 0.5 }); },
  // Bagues, broche et coiffes frottées par les tiges.
  get poli() { return matiere('acierPoli4845', { color: 0xb9b2a4, metalness: 0.9, roughness: 0.24 }, 'machined', { fine: 0.06 }); },
  // Rails en V de la glissière : acier frotté et gras, sombre.
  get rail() { return matiere('rail4845', { color: 0x54524e, metalness: 0.5, roughness: 0.46 }, 'machined', { fine: 0.12 }); },
  get teflon() { return matiere('teflon4845', { color: 0xdcdad2, metalness: 0, roughness: 0.55 }, 'plastic'); },
  get moteur() { return matiere('noirMoteur4845', { color: 0x222426, metalness: 0.05, roughness: 0.52, clearcoat: 0.25, clearcoatRoughness: 0.4 }, 'cast', { fine: 0.07 }); },
  get bleu() { return matiere('ressortBleu', { color: 0x1c4c96, metalness: 0.2, roughness: 0.45 }, 'paint'); },
};

/** Vues d'ensemble : visserie et cordons allégés (mêmes formes vues de loin). allege(true, f) construit f() ainsi. */
let leger = false;
export const allege = (oui, f) => { const avant = leger; leger = avant || !!oui; try { return f(); } finally { leger = avant; } };
export const estLeger = () => leger;
/** Cordon de soudure ; ruban simple dans les vues d'ensemble. */
export const soud = (pts, e = 0.008, m = 'red') => filet(pts, e * 1.25, m, { leger });

/** Jeu de boulons en un maillage ; simple tête et rondelle dans les vues d'ensemble. */
export const jeu = (pts, d, len, m, { axis = 'y', washer = true, head = 'hex' } = {}) => {
  if (!leger) return S.boltSet(pts, d, len, m, { axis, washer, head });
  const t = washer ? d * 0.16 : 0, s = d * 0.866, D = { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], '-x': [-1, 0, 0], '-y': [0, -1, 0], '-z': [0, 0, -1] }[axis];
  return fondre(...pts.flatMap((p) => [washer ? S.lathe([[d * 1.02, 0], [d * 1.02, t], [0, t]], m, { seg: 12 }) : null, S.lathe([...(head === 'square' ? [[0, -len], [d * 0.45, -len], [d * 0.5, -len + d * 0.1], [d * 0.5, 0]] : []), [s, t], [s, t + d * 0.52], [s * 0.86, t + d * 0.64], [0, t + d * 0.64]], m, { seg: head === 'square' ? 4 : 6 })].filter(Boolean).map((o) => { const g = G(o); versAxe(p, D).decompose(g.position, g.quaternion, g.scale); return g; })));
};
/** Couronne : n points (y, z) de rayon R, angle compté de +Y vers +Z (degrés). */
export const cour = (n, R, a0 = 0, cy = 0, cz = 0) => Array.from({ length: n }, (_, i) => { const a = ((a0 + (360 * i) / n) * PI) / 180; return [cy + R * Math.cos(a), cz + R * Math.sin(a), a]; });
/** Boulon : tête posée au point p, vers +axe ; e : épaisseur des rondelles déjà posées dessous. */
export function boulon(p, axis, d, len, { m = N.jaune, tete = 'hex', rondelle = false, e = 0 } = {}) {
  const q = [...p], s = axis[0] === '-' ? -1 : 1, i = { x: 0, y: 1, z: 2 }[axis.slice(-1)]; q[i] += s * e;
  if (leger) len = Math.min(len, d * 0.6);
  if (tete === 'socket') return chc(q, axis, d, len, m);
  return S.bolt(d, len, m, { axis, head: tete, washer: rondelle, pos: q });
}
/** Vis à tête cylindrique six pans creux, face d'appui au point p. */
function chc(p, axis, d, len, m) {
  const r = d / 2, R = d * 0.75, a = d * 0.46;
  const o = G(S.lathe([[0, -len], [r * 0.8, -len], [r, -len + r * 0.4], [r, 0], [R, 0], [R, d * 0.92], [R * 0.93, d], [a, d], [a, d * 0.45]], m, { seg: leger ? 10 : 14 }), S.lathe([[0, d * 0.42], [a, d * 0.42], [a, d * 1.001]].map(([x, y], i) => [x, i === 2 ? d * 0.5 : y]), 'black', { seg: 6 }));
  versAxe(p, { x: [1, 0, 0], y: [0, 1, 0], z: [0, 0, 1], '-x': [-1, 0, 0], '-y': [0, -1, 0], '-z': [0, 0, -1] }[axis]).decompose(o.position, o.quaternion, o.scale);
  return o;
}
const dec = (p, axis, h) => { const q = [...p], s = axis[0] === '-' ? -1 : 1; q[{ x: 0, y: 1, z: 2 }[axis.slice(-1)]] += s * h; return q; };
/** Rondelle posée au point p (face d'appui), épaisseur e ; dans les vues d'ensemble, sans la face cachée. */
export const plate = (p, axis, R, r, e, m = 'zinc') => leger ? S.lathe([[R, 0], [R, e * 0.8], [R * 0.94, e], [r, e]], m, { axis, seg: 14, pos: p }) : S.ring(R, r, e, m, { axis: axis.slice(-1), seg: 18, pos: dec(p, axis, e / 2) });
/** Rondelle fendue (Grower). */
export function fendue(p, axis, d, m = 'zinc') {
  if (leger) return S.lathe([[d * 0.86, 0], [d * 0.86, d * 0.22], [d * 0.5, d * 0.22]], m, { axis, seg: 12, pos: p });
  const e = d * 0.22, o = S.extrude([...Array(17)].map((_, i) => { const a = 0.12 + (i / 16) * (2 * PI - 0.24); return [Math.cos(a) * d * 0.86, Math.sin(a) * d * 0.86]; }).concat([...Array(17)].map((_, i) => { const a = 2 * PI - 0.12 - (i / 16) * (2 * PI - 0.24); return [Math.cos(a) * d * 0.53, Math.sin(a) * d * 0.53]; })), e, m);
  const g = G(o); versAxe([0, 0, 0], [0, 0, 1]); const k = axis.slice(-1); if (k === 'x') o.rotation.y = PI / 2; if (k === 'y') o.rotation.x = PI / 2;
  g.position.set(...dec(p, axis, e / 2)); return g;
}
export const ecrou = (p, axis, d, m = 'zinc') => leger ? S.lathe([[0, 0], [d * 0.86, 0], [d * 0.86, d * 0.8], [d * 0.78, d * 0.86], [d * 0.4, d * 0.86], [d * 0.4, d * 0.7]], m, { axis, seg: 6, pos: p }) : S.nut(d * 1.5, d * 0.86, m, { axis: axis.slice(-1), pos: dec(p, axis, d * 0.43) });
/** Graisseur droit, posé au point p, direction d. */
export function graisseur(p, d, k = 1) {
  const g = S.lathe([[0, 0], [0.003 * k, 0], [0.003 * k, 0.002 * k], [0.0052 * k, 0.002 * k], [0.0052 * k, 0.007 * k], [0.0032 * k, 0.008 * k], [0.0022 * k, 0.012 * k], [0.0033 * k, 0.0145 * k], [0.0018 * k, 0.018 * k], [0, 0.018 * k]], 'zinc', { seg: 10 });
  const o = G(g); versAxe(p, d).decompose(o.position, o.quaternion, o.scale); return o;
}
/** Bossage taraudé : couronne usinée et trou noir, face au point p, direction d, rayon r. */
export function bossage(p, d, r, h, m) {
  const o = G(S.lathe([[r * 0.62, -h], [r * 1.5, -h], [r * 1.5, -h * 0.12], [r * 1.4, 0], [r * 0.62, 0], [r * 0.62, -h]], m, { seg: 20 }), S.lathe([[0, -h * 0.6], [r * 0.62, -h * 0.6]], 'black', { seg: 14 }));
  versAxe(p, d).decompose(o.position, o.quaternion, o.scale); return o;
}
/** Coude mâle 90° posé au point p : sort selon d, tourne vers w. Rend l'objet et la prise au bout du mâle (JIC). */
export function coudeMale(p, d, w, r, h = r * 3.2) {
  const D = new THREE.Vector3(...d), W = new THREE.Vector3(...w), P0 = new THREE.Vector3(...p);
  const A = P0.clone().addScaledVector(D, h), B = A.clone().addScaledVector(W, h);
  const hexa = (q, dir, s, e) => { const n = G(S.nut(s, e, 'zinc')); versAxe(q, dir).decompose(n.position, n.quaternion, n.scale); return n; };
  const o = G(hexa(P0.clone().addScaledVector(D, r * 0.5), D, r * 2.6, r), tuyau([P0, A, B], r * 0.85, 'zinc', { rc: r * 1.3, radial: 12 }),
    G(T(S.box(r * 2.1, r * 2.1, r * 2.1, 'zinc', { r: r * 0.4 }), A.toArray())), hexa(B.clone().addScaledVector(W, -r * 0.55), W, r * 2.3, r * 0.8));
  return { objet: o, prise: prise(B.toArray(), w) };
}
export { barre, C, S, G, T, THREE };
/** Pièce de révolution autour de X, profil fermé [[r, x], …] donné dans n'importe quel sens. */
export function revo(p, m, seg = 40, pos, axis = 'x') {
  let a = 0; p.forEach(([r, x], i) => { const [s, y] = p[(i + 1) % p.length]; a += r * y - s * x; });
  return S.lathe(a < 0 ? [...p].reverse() : p, m, { axis, seg, pos });
}
/** Objet déplacé (sans toucher à sa pose propre). */
export const dep = (o, p, r) => { const g = G(o); g.position.set(...p); if (r) g.rotation.set(...r); return g; };
/** Objet dont la face +Z est tournée vers d (plaques sur un flanc). */
export const versZ = (o, p, d) => { const g = G(o); g.position.set(...p); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(...d).normalize()); return g; };
// Tôles : trous ronds en polygones selon leur grosseur (40 côtés par défaut), plus simples encore dans les vues d'ensemble.
const rond = (h) => { if (Array.isArray(h[0]) || h.length < 3) return h; const r = h[2], n = leger ? (r < 0.012 ? 8 : r < 0.03 ? 14 : r < 0.07 ? 24 : 34) : (r < 0.012 ? 16 : r < 0.03 ? 24 : 40); return Array.from({ length: n }, (_, i) => [h[0] + r * Math.cos((-2 * PI * i) / n), h[1] + r * Math.sin((-2 * PI * i) / n)]); };
const al = (f) => (p, e, m, o = {}) => f(p, e, m, { ...o, trous: (o.trous || []).map(rond) });
export const tx = al(tx0), ty = al(ty0), tz = al(tz0);
