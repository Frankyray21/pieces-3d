// Raccords de boyau de la LP12 : mêmes places et mêmes sorties que _commun/raccords.js (les tracés calculés restent bons), mais
// aux proportions du catalogue des raccords JIC sertis : six-pans d'environ 2 rayons de boyau, douille courte (3,4 rayons) à
// peine plus grosse que le boyau, sertie à huit pans, zinc terni. Deux finesses : complète, et légère (machine entière).
import * as THREE from 'three';
import { prise, prisePosee, corde as cordeCommune, gaine, raccord as raccordCommun } from '../_commun/raccords.js';
import { S, fondre } from '../cubex-mri-5200/outils.js';
import { withFinish } from '../../viewer/materials.js';
import { CORDES } from './cordes.js';
export { prise, prisePosee, gaine };

const mm = (v) => { const p = v.isVector3 ? v.toArray() : v; return p.map((x) => Math.round(x * 1e3)).join(','); };
/** Rempli par calcul-cordes.mjs : relevé des cordes simulées. */
export const releveCordes = { liste: null };
/**
 * corde() des raccords communs ; le résultat est lu dans cordes.js quand calcul-cordes.mjs l'a déjà calculé (clé : rayon, bouts,
 * mou, points de passage). Un orifice ou un passage déplacé redonne une simulation : jamais un boyau en l'air.
 */
export function corde(A, B, r, o = {}) {
  const cle = `${Math.round(r * 1e4)} ${mm(A.p)} ${mm(B.p)} ${o.mou ?? ''} ${(o.via || []).map(mm).join(' ')}`;
  if (CORDES[cle] && !releveCordes.liste) { const p = CORDES[cle].map((x) => new THREE.Vector3(x[0] / 1e4, x[1] / 1e4, x[2] / 1e4)); p[0].copy(A.p); p[p.length - 1].copy(B.p); return p; }
  const p = cordeCommune(A, B, r, o); if (releveCordes.liste) releveCordes.liste[cle] = p.map((v) => v.toArray().map((x) => Math.round(x * 1e4))); return p;
}

let ZR = null;
/** Zinc bichromaté terni des raccords (photo du compartiment moteur) : ni chrome, ni miroir. */
export const zincRaccord = () => (ZR ||= (() => {
  const m = new THREE.MeshStandardMaterial({ color: 0x8f8d82, metalness: 0.72, roughness: 0.56, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  m.name = 'raccordZingue'; return withFinish(m, 'cast', { tint: 0.22, fine: 0.05 });
})());

const cache = new Map(), une = (k, f) => { if (!cache.has(k)) cache.set(k, geo(f())); return cache.get(k); };
const geo = (o) => { let g = null; o.updateMatrixWorld(true); o.traverse((m) => { if (m.isMesh) g ||= m.geometry; }); return g; };
const tour = (r, p, seg) => S.lathe(p.map(([x, y]) => [x * r, y * r]), 'zinc', { seg });
/** Six-pans chanfreiné : s = surplat, de y0 à y1 (en rayons). */
const six = (r, s, y0, y1) => tour(r, [[s * 0.36, y0], [s * 0.52, y0], [s * 0.577, y0 + 0.07], [s * 0.577, y1 - 0.07], [s * 0.52, y1], [s * 0.36, y1]], 6);
const facettes = (r, leger) => (leger ? (r > 0.0125 ? 11 : 8) : r > 0.02 ? 22 : r > 0.0125 ? 18 : 12);
const qualite = () => { const q = S.setQuality(1); S.setQuality(q); return q; };
/** Géométries d'un raccord : a (adaptateur), e (écrou tournant), d (douille sertie). */
export const formeRaccord = (k, r, leger = false) => une(`${k}${r}${leger}${qualite()}`, () => {
  const n = facettes(r, leger);
  if (k === 'a') return fondre(tour(r, [[1.14, -0.06], [1.14, 0.1], [0.8, 0.1]], n), six(r, 2.02, 0.1, 0.86), tour(r, [[0.82, 0.8], [0.76, 1.0], [0.76, 1.4]], n));
  if (k === 'e') return fondre(six(r, 2.18, 0, 0.95), tour(r, leger ? [[1.0, 0.9], [0.94, 1.3], [0, 1.5]] : [[1.03, 0.9], [1.03, 1.18], [0.68, 1.42], [0, 1.5]], n));
  if (leger) return fondre(tour(r, [[0.6, -0.15], [0.6, 0.5], [1.14, 0.78], [1.2, 0.92], [1.2, 3.98], [1.08, 4.1], [0.98, 4.1]], r > 0.0125 ? 10 : 8));
  // Sertissage : huit pans écrasés entre deux bourrelets ronds.
  return fondre(tour(r, [[0.6, -0.15], [0.6, 0.5], [0.98, 0.7], [1.17, 0.78], [1.21, 0.9], [1.21, 1.12], [1.12, 1.24]], n), tour(r, [[1.1, 1.18], [1.2, 1.3], [1.2, 3.52], [1.1, 3.64]], 8), tour(r, [[1.12, 3.58], [1.21, 3.7], [1.21, 3.98], [1.12, 4.1], [0.98, 4.1], [0.98, 3.2]], n));
});

/** Comme raccord() des raccords communs (mêmes options, même départ du boyau), formes de la LP12 ; petits raccords et machine entière : formes légères. */
export function raccord(q, r, o = {}) {
  const x = raccordCommun(q, r, { ...o, mat: o.mat && o.mat !== 'zinc' ? o.mat : zincRaccord() });
  return { ...x, objet: habille(x.objet, r, o.adapt !== false, o.leger ?? r < 0.0125) };
}
/** Remplace les morceaux d'un raccord, dans leur ordre : adaptateur (s'il y en a un), écrou, coude, douille. */
export function habille(objet, r, adapt = true, leger = false) {
  const m = objet.children, n = m.length; let i = 0;
  if (adapt) m[i++].geometry = formeRaccord('a', r, leger);
  m[i].geometry = formeRaccord('e', r, leger); m[n - 1].geometry = formeRaccord('d', r, leger);
  return objet;
}
/** brancher() des raccords communs, avec ces raccords. */
export function brancher(A, B, r, { versA = null, versB = null, raccordA = {}, raccordB = {}, mat = 'hose', matRaccord = null, circuit = null, radial, ...o } = {}) {
  const a = raccord(A, r, { vers: versA, mat: matRaccord, ...raccordA }), b = raccord(B, r, { vers: versB, mat: matRaccord, ...raccordB });
  const m = gaine(corde(a, b, r, o), r, mat, radial ? { radial } : {}), g = new THREE.Group();
  if (circuit) { const [id, nom, de, vers] = circuit; Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: vers }); }
  g.add(m, a.objet, b.objet); return g;
}
