// STM-1500 réelles (lot 6) : foreuse de la nouvelle base posée comme sur les photos d'une machine, puis sa place de travail.
// Repère de la base : m, x = 0 au milieu du traîneau, pied du mât vers −x, treuil vers +x, côté hydraulique vers −z, sol à y = 0.
// Les cotes de pose sont en mm, comme dans src/refonte/stm-1500/foreuse/.
import * as THREE from 'three';
import base from '../stm-1500/index.js';
import { PIV, jambe } from '../stm-1500/foreuse/traineau.js';
import { piedMonte } from '../stm-1500/foreuse/mat.js';
import { orifices as orificesDe, boyauxForeuse, boitesTreuil, TRAINEAU, SUPPORT } from '../stm-1500/foreuse/boyaux.js';
import { boutsMoteur } from '../stm-1500/foreuse/tete.js';
import { prise } from '../_commun/raccords.js';
import { retirer, repeindre, user } from './peinture.js';

export { base };
export const k = 0.001;
export const COURSE = 1808;          // course de la table (page 1.01)
const RAD = Math.PI / 180;

/**
 * Pose d'une machine :
 *   incl      bascule du mât en degrés, pied vers le bas (0 : mât horizontal) ;
 *   relevage  mât avancé vers le pied dans son support (mm, 0 à 914) ;
 *   avance    table et tête reculées vers le treuil (mm, 0 : contre le pied, 1808 : fond de course) ;
 *   treuil    déplacement du treuil sur le traîneau (mm, négatif : vers l'avant, sous le support) ;
 *   rallonge  false : rallonge non montée, plaque de poulie boulonnée au connecteur (page 1.01, longueur 4 202 mm) ;
 *   jambes    { bas: [x, y, z], haut: [x, y, z] } : haut dans le repère du mât (z : écart de chaque côté), ou null.
 */
export const POSE0 = { incl: 0, relevage: 0, avance: 0, treuil: 0, rallonge: true, jambes: null };

/** Point (mm) du support, puis du mât (glissé du relevage), dans le repère de la foreuse posée (mm). */
export const outilsPose = (pose) => {
  const p = { ...POSE0, ...pose }, a = p.incl * RAD, C = Math.cos(a), Q = Math.sin(a);
  const support = ([x, y, z = 0]) => [PIV[0] + (x - PIV[0]) * C - (y - PIV[1]) * Q, PIV[1] + (x - PIV[0]) * Q + (y - PIV[1]) * C, z];
  const mat = ([x, y, z = 0]) => support([x - p.relevage, y, z]);
  const dir = ([x, y, z = 0]) => [x * C - y * Q, x * Q + y * C, z];
  return { p, a, support, mat, tete: ([x, y, z = 0]) => mat([x + p.avance, y, z]), dir, m: (q) => q.map((v) => v * k) };
};

/**
 * Foreuse posée (P010). peintures : { repère: { matière d'origine: matière } } ('*' : toutes les pièces) ;
 * usure : { repère: profil } ; sans : repères non montés ; retouche(repère, objet) : dernier mot de l'unité sur une pièce.
 * boyaux : { cle: identifiant de l'unité (tracés), inverse: treuil à mécanique inversée, viaA, viaB, mat, finir(objet) } : boyaux de la
 * foreuse (sélecteurs, treuil, bascule, relevage), les mêmes que ceux du modèle de type (schéma de la page 4.14).
 */
export function foreusePosee(api, pose, { peintures = {}, usure = {}, sans = [], retouche = null, vue = null, boyaux = {} } = {}) {
  const O = outilsPose(pose), { p, a } = O, hors = new Set(sans.map(String));
  const eclat = ([x, y, z]) => O.dir([x, y, z]);
  /** Tourne avec le support autour de l'axe avant du traîneau ; g : glissement le long du mât (mm). */
  const tourner = (o, g = 0) => {
    const q = new THREE.Group(), r = new THREE.Group();
    q.add(o); q.position.set((g - PIV[0]) * k, -PIV[1] * k, 0); r.add(q); r.rotation.z = a; r.position.set(PIV[0] * k, PIV[1] * k, 0);
    return r;
  };
  const finir = (ref, o) => {
    if (peintures['*']) repeindre(o, peintures['*']);
    if (peintures[ref]) repeindre(o, peintures[ref]);
    if (usure[ref] || usure['*']) user(o, usure[ref] || usure['*']);
    return retouche?.(ref, o) || o;
  };
  const garde = []; // pièces qui portent des orifices nommés
  const fixe = (ref, o, ex, op) => { if (!hors.has(ref)) garde.push(api.part(ref, finir(ref, o), ex, op)); };
  const support = (ref, f, ex, op) => { if (!hors.has(ref)) garde.push(api.part(ref, tourner(finir(ref, f())), eclat(ex), op)); };
  const mat = (ref, f, ex, op) => { if (!hors.has(ref)) api.part(ref, tourner(finir(ref, f()), -p.relevage), eclat(ex), op); };
  const table = (ref, f, ex, op) => { if (!hors.has(ref)) api.part(ref, tourner(finir(ref, f()), p.avance - p.relevage), eclat(ex), op); };

  fixe('1', api.sub('P011', { cales: true }), [0, -0.35, 0]);
  { const t = api.sub('P042'), g = new THREE.Group(); t.position.set((1172 + p.treuil) * k, 57 * k, 0); g.add(t); fixe('4', g, [0.9, 0, 0]); }
  support('5', () => api.sub('P012'), [0, 0, 0]);
  mat('2', () => api.sub('P013', { partie: 'poutre' }), [0, 0.45, 0]);
  mat('10', () => {
    const r = api.sub('P013', { partie: 'rallonge' });
    if (p.rallonge) return r;
    // Sans rallonge : la plaque de poulie (page 1.5) se boulonne au bout du connecteur ; 5 608 − 4 202 = 1 406 mm.
    retirer(r, '27', '6', '24', '10');
    for (const o of [...r.children]) {
      const b = new THREE.Box3().setFromObject(o), x = (b.min.x + b.max.x) / 2;
      if (['8', '9'].includes(o.userData.partRef) && x > 2.55) r.remove(o);
      else if (['25', '26'].includes(o.userData.partRef)) glisser(o, -1.406);
    }
    if (r.userData.parts) r.userData.parts = r.userData.parts.filter((o) => o.parent === r);
    return r;
  }, [0.75, 0.45, 0]);
  mat('3', piedMonte, [-0.55, 0.2, 0]);
  mat('15', () => api.sub('P014'), [-0.35, 0.45, 0]);
  mat('16', () => api.sub('P032', { enPlace: true }), [-0.75, 0.75, 0]);
  table('11', () => api.sub('P018'), [0, 0.8, 0]);
  table('9', () => api.sub('P048', { enPlace: true }), [0, 1.25, 0]);
  table('20', () => api.sub('P029', { enPlace: true }), [0.5, 1.25, 0]);
  mat('17', () => {
    // Vérin d'avance à deux étages (page 1.11) : tiges fixées aux bouts de la poutre, fût accroché à la table, tube entre les deux.
    const v = api.sub('P021'), fut = ['2', '23', '22', '17', '11', '15', '12', '20', '6', '7', '8'], tube = ['1', '26', '21', '16', '9', '14', '10', '19'];
    for (const o of v.children) {
      const r = o.userData.partRef;
      const surFut = fut.includes(r) || (r === '13' && contient(o, 'AVANCE'));
      if (surFut) glisser(o, p.avance * k); else if (tube.includes(r)) glisser(o, p.avance * k * 0.74);
    }
    return v;
  }, [0.35, 0.2, 0.55]);
  support('12', () => api.sub('P019', { qui: 'relevage', A: [-432, 683], B: [1480 - p.relevage, 682] }), [0.35, 0.1, 0.75]);
  mat('19', () => api.sub('P023'), [0, 0.6, -0.6]);
  const B = O.support([-328, 575]);
  for (const s of [-1, 1]) fixe('18', api.sub('P019', { qui: 'bascule', A: [0, 168], B: [B[0], B[1]], z: s * 465, retourne: true, sortie: s }), [0, 0, s * 0.5], { noLabel: s < 0 });
  if (p.jambes) {
    const { bas, haut } = p.jambes, w = O.mat(haut);
    for (const s of [-1, 1]) {
      const j = new THREE.Group(), d = new THREE.Vector3(w[0] - bas[0], w[1] - bas[1], s * (haut[2] - bas[2])), L = d.length();
      const col = { ...api, S: api.S, part: (_, o) => { j.add(o); return o; }, add: (o) => { j.add(o); return o; } };
      jambe(col, (o) => { const g = new THREE.Group(); g.add(o); return g; }, L);
      // Axes des broches gardés selon Z autant que l'angle de la jambe le permet.
      const X = d.clone().normalize(), Y = new THREE.Vector3(0, 0, 1).cross(X).normalize(), Z = X.clone().cross(Y);
      j.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z));
      j.position.set(bas[0] * k, bas[1] * k, s * bas[2] * k);
      const g = new THREE.Group(); g.add(j);
      fixe('14', g, [0.3, 0, s * 0.4], { noLabel: s < 0 });
    }
  }
  const { cle, inverse, finir: fini, ...ob } = boyaux;
  for (const o of boyauxForeuse(orificesDe(garde), (q) => O.m(O.support(q.map((v) => v / k))), PIV.map((v) => v * k), a, Math.atan2(B[1] - 168, B[0]), { cle: `${cle}/P010`, treuil: { dx: p.treuil * k, inverse }, ...ob })) { fini?.(o); api.add(o); }
  return { view: { dir: vue || [-0.55, 0.42, 1] } };
}
/** Déplace une pièce d'un sous-ensemble déjà construit (sa position de repos aussi, dont se sert la vue éclatée). */
export const glisser = (o, dx, dy = 0, dz = 0) => { for (const q of [o.position, o.userData.basePos]) if (q) { q.x += dx; q.y += dy; q.z += dz; } return o; };
function contient(o, nom) { let v = false; o.traverse((q) => { if (q.userData.prise?.nom?.startsWith(nom)) v = true; }); return v; }

/** Orifices nommés d'un objet posé, dans le repère du monde (m) : { nom: [prise, …] }. */
export function orifices(racine) {
  racine.updateMatrixWorld(true);
  const l = {};
  racine.traverse((o) => { const q = o.userData.prise; if (q) (l[q.nom] ||= []).push(prise(new THREE.Vector3(...q.p).applyMatrix4(o.matrixWorld), new THREE.Vector3(...q.d).transformDirection(o.matrixWorld))); });
  return l;
}
/** Orifices A et B du moteur de rotation, la foreuse posée. */
export const orificesMoteur = (pose) => { const O = outilsPose(pose); return boutsMoteur().map((o) => prise(O.m(O.tete(o.p)), O.dir(o.d))); };

/**
 * Obstacles de la foreuse posée (m), pour les boyaux : { traineau, support, poutre, tete } ; poutre : âmes, semelles, traverses et
 * vérin d'avance, ouverte dessous comme la vraie ; tete : table, moteur, transmission, mandrin, serre-tiges et pied. inverse : treuil à
 * mécanique inversée ; capot : hauteur du treuil (m), 0,62 capot relevé, 0,5 rabattu.
 */
export function obstacles(pose, { inverse = false, capot = 0.62 } = {}) {
  const O = outilsPose(pose), { p } = O, c = PIV.map((v) => v * k), dt = p.treuil * k, g = -p.relevage * k, h = (p.avance - p.relevage) * k;
  const T = (b, d = 0) => ({ b: [b[0] + d, b[1] + d, b[2], b[3], b[4], b[5]], c, a: O.a }), M = (l) => l.map((b) => T(b, g)), H = (l) => l.map((b) => T(b, h));
  const B = O.support([-328, 575]).map((v) => v * k), a = Math.atan2(B[1] - 0.168, B[0]), L = Math.hypot(B[0], B[1] - 0.168);
  return {
    traineau: [...TRAINEAU, ...boitesTreuil(dt, inverse), [1.2 + dt, 1.98 + dt, 0.2, capot, -0.4, 0.4], inverse ? [1.2 + dt, 1.95 + dt, 0.05, 0.56, -0.54, -0.4] : [1.2 + dt, 1.95 + dt, 0.05, 0.56, 0.4, 0.54],
      ...[-1, 1].map((s) => ({ b: [-0.03, L + 0.05, 0.118, 0.218, s * 0.465 - 0.05, s * 0.465 + 0.05], c: [0, 0.168], a }))],
    support: [...SUPPORT.slice(0, -1), [-0.42, 1.48 - p.relevage * k, 0.643, 0.723, -0.04, 0.04], [-0.4, 0.4, 0.57, 0.74, -0.54, -0.352], [-0.4, 0.4, 0.57, 0.74, 0.352, 0.54]].map((b) => T(b)),
    poutre: M([[-0.83, 2.22, 0.713, 0.965, -0.272, -0.17], [-0.83, 2.22, 0.713, 0.965, 0.17, 0.272], [-0.83, 2.2, 0.79, 0.91, -0.065, 0.065], ...[[0.845, 0.92], [1.08, 1.152], [1.565, 1.64], [2.14, 2.2], [-0.6, -0.56]].map(([x, y]) => [x, y, 0.724, 0.774, -0.218, 0.218]),
      [1.455, 1.65, 0.665, 0.715, -0.13, 0.13], [2.2, 2.62, 0.742, 0.963, -0.228, 0.228], [-1.0, -0.96, 0.656, 1.48, -0.235, 0.235]]),
    tete: [...H([[-0.36, 0.52, 0.965, 1.09, -0.41, 0.41], [0.07, 0.41, 1.08, 1.392, -0.155, 0.155], [0.02, 0.372, 1.1, 1.49, -0.45, -0.2], [0.37, 0.56, 1.17, 1.42, -0.46, -0.24], [0.54, 0.76, 1.17, 1.48, -0.46, -0.24]]), ...M([[-0.79, -0.4, 0.965, 1.47, -0.2, 0.2], [-0.735, -0.405, 0.965, 0.985, -0.342, 0.342]])],
  };
}

/** Tige de forage dans l'axe de la broche, de x0 à x1 (mm, repère du mât), posée. */
export function tige(api, pose, x0, x1, matiere, r = 0.0278) {
  const O = outilsPose(pose), g = new THREE.Group(), { S } = api, n = Math.ceil((x1 - x0) / 3048);
  for (let i = 0; i < n; i++) { const A = O.m(O.mat([x0 + (i * (x1 - x0)) / n, 1235])), B = O.m(O.mat([x0 + ((i + 1) * (x1 - x0)) / n - (i < n - 1 ? 3 : 0), 1235])); g.add(S.rod(A, B, r, matiere, 28)); }
  return g;
}
export { prise };
