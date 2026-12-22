// Raccords de boyau de la LP12 : mêmes places et mêmes sorties que _commun/raccords.js (les tracés calculés restent bons), mais
// aux proportions du catalogue des raccords JIC sertis : six-pans d'environ 2 rayons de boyau, douille courte (3,4 rayons) à
// peine plus grosse que le boyau, sertie à huit pans, zinc terni. Deux finesses : complète, et légère (machine entière).
import * as THREE from 'three';
import { prise, prisePosee, corde as cordeCommune, raccord as raccordCommun } from '../_commun/raccords.js';
import { S } from '../cubex-mri-5200/outils.js';
import { fondre } from './fusion.js';
import { withFinish, mat as matiereVue } from '../../viewer/materials.js';
import { CORDES } from './cordes.js';
export { prise, prisePosee };

let HV = null;
/** Quatre gommes noires et mates au lieu d'une : neuve, courante, frottée, à tresse de textile. Même place, même gomme d'une vue à l'autre. */
const gommes = () => (HV ||= [[0x121314, 0.62, 0.12], [0x18191a, 0.74, 0.05], [0x1f1f1f, 0.86, 0], [0x232322, 0.94, 0]].map(([color, roughness, clearcoat], i) => {
  const m = new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness, specularIntensity: 0.6, clearcoat, clearcoatRoughness: 0.5 }); m.name = `hose4845-${i}`; return withFinish(m, 'rubber', { tint: 0.2, fine: i > 1 ? 0.16 : 0.05 });
}));
const gomme = (p, r) => gommes()[Math.floor(1e3 * Math.abs(Math.sin(Math.round(p.x * 50) * 1.7 + Math.round(p.y * 50) * 2.9 + Math.round(p.z * 50) * 4.3 + r * 900))) % 4];

/**
 * Boyau rond le long de points : comme gaine() des raccords communs, mais les anneaux suivent la courbure (un tous les 9° de
 * coude, 14 rayons au plus en ligne droite) : les boucles sont rondes et les bouts droits ne coûtent rien.
 */
export function gaine(points, r, mat = 'hose', { radial = r > 0.0125 ? 12 : 9, leger = false } = {}) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), false, 'centripetal'), n = c.points.length - 1, F = [];
  for (let i = 0; i < n; i++) { const k = Math.max(n < 4 ? 4 : 1, Math.min(12, Math.ceil(c.points[i].distanceTo(c.points[i + 1]) / (r * 1.1)))); for (let j = 0; j < k; j++) F.push(c.getPoint((i + j / k) / n)); }
  F.push(c.getPoint(1));
  // Pointes de courbure entre deux points du tracé : adoucies (déplacement de l'ordre du millimètre), bouts intacts.
  for (let k = 0; k < 6; k++) { const Q = F.map((p, i) => (i < 3 || i > F.length - 4 ? p : p.clone().multiplyScalar(0.5).addScaledVector(F[i - 1], 0.25).addScaledVector(F[i + 1], 0.25))); Q.forEach((q, i) => { F[i] = q; }); }
  // Coude plus serré que 6,5 rayons : il s'ouvre en déplaçant ses voisins de quelques millimètres (un boyau ne se casse pas).
  if (F.length > 12 && c.getLength() > 45 * r) {
    // Tableaux de nombres ; seul le voisinage d'un coude trop serré est repris au tour suivant.
    const n = F.length, X = new Float64Array(3 * n), f2 = (1 / (6.5 * r)) ** 2; F.forEach((p, i) => p.toArray(X, 3 * i));
    let marque = new Uint8Array(n).fill(1);
    for (let k = 0; k < 90; k++) {
      let vu = false; const lisse = new Uint8Array(n), suite = new Uint8Array(n);
      for (let i = 4; i < n - 4; i++) {
        if (!marque[i]) continue; const o = 3 * i, a = o - 6, b = o + 6, ux = X[o] - X[a], uy = X[o + 1] - X[a + 1], uz = X[o + 2] - X[a + 2], vx = X[b] - X[o], vy = X[b + 1] - X[o + 1], vz = X[b + 2] - X[o + 2], lu = Math.hypot(ux, uy, uz), lv = Math.hypot(vx, vy, vz), h = (lu + lv) / 2;
        if (2 - (2 * (ux * vx + uy * vy + uz * vz)) / (lu * lv) < h * h * f2) continue;
        vu = true; lisse[i - 1] = lisse[i] = lisse[i + 1] = 1; for (let j = i - 4; j <= i + 4; j++) suite[j] = 1;
      }
      if (!vu) break; const Y = X.slice(); marque = suite;
      for (let j = 3; j < n - 3; j++) if (lisse[j]) for (let q = 3 * j; q < 3 * j + 3; q++) X[q] = 0.5 * Y[q] + 0.25 * (Y[q - 3] + Y[q + 3]);
    }
    F.forEach((p, i) => p.fromArray(X, 3 * i));
  }
  const m = F.length, T = F.map((_, i) => F[Math.min(m - 1, i + 1)].clone().sub(F[Math.max(0, i - 1)]).normalize()), seuil = Math.cos(leger ? 0.2 : 0.155), garde = [0];
  let dernier = 0, long = 0;
  for (let i = 1; i < m - 1; i++) { long += F[i].distanceTo(F[i - 1]); const w0 = T[i + 1].dot(T[dernier]); if (w0 < seuil || long > 14 * r || Math.sqrt(Math.max(0, 2 - 2 * w0)) * long > 0.55 * r) { garde.push(i); dernier = i; long = 0; } }
  garde.push(m - 1);
  if (garde.length < 5) { garde.length = 0; const k = Math.min(4, m - 1); for (let i = 0; i <= k; i++) garde.push(Math.round((i * (m - 1)) / k)); }
  const pos = [], nor = [], uv = [], I = [], u = new THREE.Vector3(), w = new THREE.Vector3(), M = radial + 1; let t0 = T[0];
  u.set(Math.abs(t0.y) > 0.9 ? 1 : 0, Math.abs(t0.y) > 0.9 ? 0 : 1, 0);
  garde.forEach((i, k) => {
    const t = T[i], p = F[i]; u.addScaledVector(t, -u.dot(t)).normalize(); w.crossVectors(t, u);
    for (let j = 0; j <= radial; j++) { const a = ((j % radial) / radial) * 2 * Math.PI, C = Math.cos(a), Q = Math.sin(a), x = u.x * C + w.x * Q, y = u.y * C + w.y * Q, z = u.z * C + w.z * Q; pos.push(p.x + x * r, p.y + y * r, p.z + z * r); nor.push(x, y, z); uv.push(k / (garde.length - 1), j / radial); }
    if (k) for (let j = 0; j < radial; j++) { const a = (k - 1) * M + j, b = a + 1, d = a + M, e = d + 1; I.push(a, b, d, d, b, e); }
  });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.userData.edgeAngle = 70; g.parameters = { path: c, radius: r };
  const o = new THREE.Mesh(g, mat === 'hose' ? gomme(c.points[0], r) : typeof mat === 'string' ? matiereVue(mat) : mat); o.userData.noEdges = true; return o;
}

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
/** Zinc clair satiné des raccords (photo du compartiment moteur) : ni chrome, ni miroir, mais franchement plus clair que la gomme. */
export const zincRaccord = () => (ZR ||= (() => {
  const m = new THREE.MeshStandardMaterial({ color: 0xb6b7b2, metalness: 0.7, roughness: 0.46, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  m.name = 'raccordZingue'; return withFinish(m, 'cast', { tint: 0.22, fine: 0.05 });
})());

const cache = new Map(), une = (k, f) => { if (!cache.has(k)) cache.set(k, geo(f())); return cache.get(k); };
const geo = (o) => { let g = null; o.updateMatrixWorld(true); o.traverse((m) => { if (m.isMesh) g ||= m.geometry; }); return g; };
const tour = (r, p, seg) => S.lathe(p.map(([x, y]) => [x * r, y * r]), 'zinc', { seg });
/** Six-pans chanfreiné : s = surplat, de y0 à y1 (en rayons). */
const six = (r, s, y0, y1, leger) => leger ? tour(r, [[s * 0.577, y0], [s * 0.577, y1 - 0.08], [s * 0.36, y1]], 6) : tour(r, [[s * 0.36, y0], [s * 0.52, y0], [s * 0.577, y0 + 0.07], [s * 0.577, y1 - 0.07], [s * 0.52, y1], [s * 0.36, y1]], 6);
const facettes = (r, leger) => (leger ? (r > 0.017 ? 11 : 8) : r > 0.02 ? 22 : r > 0.0125 ? 18 : 12);
const qualite = () => { const q = S.setQuality(1); S.setQuality(q); return q; };
/** Géométries d'un raccord : a (adaptateur), e (écrou tournant), d (douille sertie). */
export const formeRaccord = (k, r, leger = false) => une(`${k}${r}${leger}${qualite()}`, () => {
  const n = facettes(r, leger);
  if (k === 'a' && leger) return fondre(tour(r, [[1.14, -0.06], [1.14, 0.12]], n), six(r, 2.02, 0.1, 0.86, true), tour(r, [[0.8, 0.8], [0.76, 1.4]], n));
  if (k === 'a') return fondre(tour(r, [[1.14, -0.06], [1.14, 0.1], [0.8, 0.1]], n), six(r, 2.02, 0.1, 0.86), tour(r, [[0.82, 0.8], [0.76, 1.0], [0.76, 1.4]], n));
  if (k === 'e') return fondre(six(r, 2.18, 0, 0.95, leger), tour(r, leger ? [[1.0, 0.9], [0.9, 1.45]] : [[1.03, 0.9], [1.03, 1.18], [0.68, 1.42], [0, 1.5]], n));
  if (leger) return fondre(tour(r, [[0.62, -0.15], [1.2, 0.86], [1.2, 4.0], [0.98, 4.1]], r > 0.0125 ? 10 : 8));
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
