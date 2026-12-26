// Place de travail des STM-1500 réelles (lot 6) : console (P078) et groupe (P068) posés, puis les boyaux entre les trois machines, d'après
// le schéma hydraulique de la page 4.14 du manuel, comme le modèle de type (src/refonte/stm-1500/foreuse/ensemble.js).
// Repère de la foreuse posée : m, sol à y = 0, pied vers −x, console côté −z.
//
//   const W = placeStm(api, POSE, F, { cle: 'stm1500-2873' });     console et groupe posés, reliés (pression 16, pression 12, retour, drain)
//   W.ligne('ROT_A', B, r, { via, … });                             un boyau du dos de la console à une prise B
//   api.part('2', W.groupe.o); api.part('3', W.console.o); api.add(W.boyaux);
//
// Schéma → coupleurs du dos de la console : ROTATION A et B → moteur de la tête ; FEED (avance) A et B → vérin d'avance ; WIRE LINE, deux
// lignes → sélecteur 26A ; CHUCK → mandrin ; FOOT CLAMP → serre-tiges. Les lignes de la foreuse même (26A → treuil ; 27C, 27D → 26B →
// bascule et relevage) sont posées avec elle par foreusePosee(). Le schéma ne nomme pas les coupleurs : INCL. A est supposé la seconde
// ligne du 26A, INCL. B le mandrin et SETUP 1 le serre-tiges. Les coupleurs sans destination restent bouchés.
// Tracés calculés d'avance dans le traces.js de l'unité : node src/refonte/stm-1500/refaire-traces.mjs --eq <id>.
import * as THREE from 'three';
import { mat as matiere } from '../../viewer/materials.js';
import { prise } from '../_commun/raccords.js';
import { poseur, toron } from '../stm-1500/pose-boyau.js';
import { PLACE, poserMachine, liaisonsGroupe, males } from '../stm-1500/foreuse/ensemble.js';
import { PIV } from '../stm-1500/foreuse/traineau.js';
import { bout } from '../stm-1500/foreuse/boyaux.js';
import { outilsPose, orifices, orificesMoteur, obstacles, k } from './stm.js';

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));

// ------------------------------------------------------------------ pièces de raccordement
const tole = (l, h, p, m = 'red') => new THREE.Mesh(new THREE.BoxGeometry(l, h, p), matiere(m));
const poserBoite = (o, x, y, z) => { o.position.set(x, y, z); return o; };
/** Capuchon vissé sur une prise qui reste ouverte. */
export function capuchon(q, r, m = 'plastic') {
  const c = new THREE.Mesh(new THREE.CylinderGeometry(1.25 * r, 1.35 * r, 2 * r, 20), matiere(m));
  c.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(q.d)); c.position.copy(V(q.p)).addScaledVector(V(q.d), r);
  return c;
}

/**
 * Gaine en ruban spiralé autour d'une ligne centrale (points), rayon R : recouvrement en hélice, bouts resserrés.
 * Ouverte à ses deux bouts : les boyaux y passent.
 */
export function rubanSpirale(ligne, R, { pas = 0.055, relief = 0.0035, couleur = 0x17181a, serre = 0.72 } = {}) {
  const c = new THREE.CatmullRomCurve3(ligne.map(V), false, 'centripetal'), L = c.getLength(), n = Math.max(24, Math.round(L / 0.0085)), m = 22, f = c.computeFrenetFrames(n, false);
  const P = [], I = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, q = c.getPointAt(u), s = u * L, bout = Math.min(1, Math.min(s, L - s) / 0.03);
    for (let j = 0; j <= m; j++) {
      const a = (j / m) * 2 * Math.PI, dent = (((s / pas - j / m) % 1) + 1) % 1, w = R * (serre + (1 - serre) * bout) * (1 + 0.035 * Math.sin(s * 23 + 2 * Math.sin(a))) + relief * (dent < 0.9 ? dent / 0.9 : (1 - dent) / 0.1);
      P.push(q.x + (f.normals[i].x * Math.cos(a) + f.binormals[i].x * Math.sin(a)) * w, q.y + (f.normals[i].y * Math.cos(a) + f.binormals[i].y * Math.sin(a)) * w, q.z + (f.normals[i].z * Math.cos(a) + f.binormals[i].z * Math.sin(a)) * w);
      if (i < n && j < m) { const x = i * (m + 1) + j, y = x + m + 1; I.push(x, x + 1, y, y, x + 1, y + 1); }
    }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals();
  const o = new THREE.Mesh(g, RUBAN(couleur)); o.userData.noEdges = true; return o;
}
const RUB = new Map();
const RUBAN = (h) => { if (!RUB.has(h)) RUB.set(h, Object.assign(new THREE.MeshStandardMaterial({ color: h, roughness: 0.62, metalness: 0, side: THREE.DoubleSide }), { name: `ruban-spirale-${h.toString(16)}` })); return RUB.get(h); };

/** Plaque de raccords fixée au coin avant du support : boyaux de la tête d'un côté (+x), boyaux du sol de l'autre (−x). centre en mm. */
export function plaqueRaccords(O, [x, y, z], trous) {
  const g = new THREE.Group();
  g.add(tole(0.01, 0.17, 0.2), poserBoite(tole(0.13, 0.012, 0.2), 0.06, -0.079, 0), poserBoite(tole(0.13, 0.05, 0.14), 0.066, -0.098, 0.13));
  g.position.set(...O.m(O.support([x, y, z]))); g.rotation.z = O.a;
  const q = (dy, dz, s) => prise(O.m(O.support([x + s * 5, y + dy, z + dz])), O.dir([s, 0, 0]));
  return { o: g, entree: (n) => q(...trous[n], 1), sortie: (n) => q(...trous[n], -1) };
}
/** Petites boîtes droites couvrant l'emprise d'un objet tourné : [x0, x1, y0, y1, z0, z1] locales. */
export function emprise(M, [x0, x1, y0, y1, z0, z1], pas = 0.24) {
  const l = [], nx = Math.max(1, Math.round((x1 - x0) / pas)), nz = Math.max(1, Math.round((z1 - z0) / pas)), a = (x1 - x0) / nx, b = (z1 - z0) / nz;
  const e = M.elements, C = Math.abs(e[0]), Q = Math.abs(e[8]), plein = C < 0.02 || Q < 0.02;
  if (plein) { const p = V([x0, y0, z0]).applyMatrix4(M), q = V([x1, y1, z1]).applyMatrix4(M); return [[Math.min(p.x, q.x), Math.max(p.x, q.x), y0, y1, Math.min(p.z, q.z), Math.max(p.z, q.z)]]; }
  for (let i = 0; i < nx; i++) for (let j = 0; j < nz; j++) { const c = V([x0 + (i + 0.5) * a, y0, z0 + (j + 0.5) * b]).applyMatrix4(M), hx = ((a * C + b * Q) / 2) * 0.86, hz = ((a * Q + b * C) / 2) * 0.86; l.push([c.x - hx, c.x + hx, y0, y1, c.z - hz, c.z + hz]); }
  return l;
}

// ------------------------------------------------------------------ place de travail
/** Capot du treuil (repères 23, 24, 25 de P042) rabattu de 52,5° en position basse, la longueur « capot baissé » de la page 8.0. */
export function rabattreCapot(objet) {
  const vus = [];
  objet.traverse((o) => { if (['23', '24', '25'].includes(o.userData.partRef) && o.parent.children.some((q) => q.userData.partRef === '18')) vus.push(o); });
  for (const o of vus) { const p = V([0.546, 0.245, 0]), M4 = new THREE.Matrix4().makeTranslation(p.x, p.y, 0).multiply(new THREE.Matrix4().makeRotationZ((-52.5 * Math.PI) / 180)).multiply(new THREE.Matrix4().makeTranslation(-p.x, -p.y, 0)); o.applyMatrix4(M4); if (o.userData.basePos) o.userData.basePos.copy(o.position); }
  return objet;
}

/** Lignes du schéma au départ de la console : coupleur, circuit, nom, étiquettes de départ et d'arrivée. */
const LIGNES = {
  ROT_A: ['ROT_A', 'rotation-a', 'Rotation A : console → moteur de la tête', 'ROTATION A', "Tête : orifice A du moteur de rotation (repère 24 du schéma)"],
  ROT_B: ['ROT_B', 'rotation-b', 'Rotation B : console → moteur de la tête', 'ROTATION B', "Tête : orifice B du moteur de rotation (repère 24 du schéma)"],
  AVANCE_A: ['AVANCE_A', 'avance', "Avance : console → vérin d'avance, orifice avant", 'AVANCE A', "Vérin d'avance UM-064-100Z : orifice avant du fût (6801-12-12)"],
  AVANCE_B: ['AVANCE_B', 'recul', "Recul : console → vérin d'avance, orifice arrière", 'AVANCE B', "Vérin d'avance UM-064-100Z : orifice arrière du fût (6801-12-12)"],
  WIRE_LINE: ['WIRE_LINE', 'avance-treuil', 'Console → sélecteur mât / treuil gauche, raccord avant', 'WIRE LINE', 'Foreuse : sélecteur DF10-6B-12L gauche, raccord avant (6400-8-8)'],
  INCL_A: ['INCL_A', 'avance-treuil', 'Console → sélecteur mât / treuil gauche, raccord arrière', 'INCL. A', 'Foreuse : sélecteur DF10-6B-12L gauche, raccord arrière (6400-8-8)'],
  MANDRIN: ['INCL_B', 'mandrin', 'Mandrin : console → mandrin Boyles', 'INCL. B', 'Tête : mandrin Boyles H (coude 2501-8-6)'],
  SERRE: ['SETUP_1', 'serre-tiges', 'Serre-tiges : console → serre-tiges du pied', 'SETUP 1', 'Serre-tiges Boyles, dessus du corps'],
};

/** Axe du tas au plancher, du dos de la console (place du modèle de type) vers le pied de la foreuse. */
export const VERS_PIED = [[0.95, -1.9], [0.62, -1.62], [0.15, -1.42], [-0.28, -1.18], [-0.56, -0.98]];
/** Chemins de la console (à la place du modèle de type) au sélecteur gauche (26A) : par-dessus le patin, devant le poteau avant. */
export const VERS_26A = {
  INCL_A: { versB: [-0.75, 0.66, 0], via: [[0.81, 0.27, -2.5], [0.79, 0.04, -2.2], ...toron(VERS_PIED, 0), [-0.58, 0.08, -0.74], [-0.62, 0.185, -0.46], [-0.63, 0.19, -0.27], [-0.6, 0.25, -0.1], [-0.53, 0.33, 0.04], [-0.44, 0.32, 0.115]] },
  WIRE_LINE: { versB: [-1, 0, 0], via: [[1.08, 0.98, -2.52], [1.03, 0.65, -2.36], [0.98, 0.2, -2.12], ...toron(VERS_PIED, 1), [-0.68, 0.08, -0.7], [-0.71, 0.185, -0.42], [-0.72, 0.16, -0.15], [-0.66, 0.15, 0.06], [-0.53, 0.17, 0.11]] },
};

/** Boyaux des coupleurs du haut de la console : ils tombent presque droit au plancher. */
const TOMBANTS = new Set(['WIRE_LINE', 'SERRE']);
/**
 * Pose la console et le groupe, et les relie.
 *   cle       identifiant de l'unité, préfixe de ses tracés ;
 *   console   [[x, y, z], ry] ; par défaut celle du modèle de type ;
 *   groupe    [[x, y, z], ry], avec relier(mener, G, C) pour ses boyaux ; par défaut, la place et les boyaux du modèle de type, tournés
 *             avec la console si elle est ailleurs ;
 *   branches  coupleurs que cette machine utilise en plus (SETUP_1 pour le serre-tiges) ;
 *   mat       matière des boyaux ; treuil : { inverse, capot } (voir obstacles()) ; boites : obstacles en plus.
 * Rend { O, console, groupe, boyaux (THREE.Group), orif(nom, côté), rot (prises A et B du moteur), obs (obstacles), mener(nom, A, B, r, options),
 * ligne(nom, B, r, options), poses, fixes (obstacles de tous les boyaux), LIGNES }.
 */
export function placeStm(api, pose, F, { cle, console: pc = PLACE.console, groupe: pg = null, relier = null, branches = [], mat = 'hose', treuil = {}, boites = [] } = {}) {
  const O = outilsPose(pose), obs = obstacles(pose, treuil), boyaux = new THREE.Group();
  // Boyaux du groupe calculés à la place du modèle de type, puis tournés d'un bloc avec la console et le groupe.
  const type = pc === PLACE.console, M = new THREE.Matrix4();
  const C = poserMachine(api, 'P078', pc, { branches });
  // Plaque du pied et assise du serre-tiges, un peu plus larges que le gabarit commun : les boyaux qui les longent ne les entament pas.
  { const g = -O.p.relevage * k; for (const b of [[-1.0, -0.96, 0.656, 1.48], [-0.98, -0.4, 0.93, 1.13]]) obs.poutre.push({ b: [b[0] + g, b[1] + g, b[2], b[3], -0.262, 0.262], c: PIV.map((v) => v * k), a: O.a }); }
  let G;
  if (relier) G = poserMachine(api, 'P068', pg);
  else {
    const G0 = poserMachine(api, 'P068', PLACE.groupe), C0 = type ? C : { an: (n) => { const q = C.o.userData.view.anchors[n], m = new THREE.Matrix4().makeRotationY(PLACE.console[1]).setPosition(...PLACE.console[0]); return { p: V(q.p).applyMatrix4(m).toArray(), d: V(q.d).transformDirection(m).toArray(), r: q.r }; } };
    if (!type) M.multiplyMatrices(C.M, new THREE.Matrix4().makeRotationY(PLACE.console[1]).setPosition(...PLACE.console[0]).invert());
    const g = new THREE.Group(), P = poseur('P002', { ajouter: (o) => (g.add(o), o), mou: 1.01, mat });
    liaisonsGroupe((n, A, B, r, o) => P.mener(n, A, B, r, { ...males(A, B), ...o }), G0, C0);
    G = G0;
    if (!type) {
      for (const o of [g, G.o]) o.applyMatrix4(M);
      for (const p of P.poses) p.userData.points = p.userData.points.map((v) => v.clone().applyMatrix4(M));
      G.M.premultiply(M); G.au = (q) => V(q).applyMatrix4(G.M).toArray();
    }
    boyaux.add(g); G.poses = P.poses;
  }
  const fixes = [...obs.traineau, ...emprise(C.M, [-0.4, 0.4, 0, 1.45, -0.386, 0.42]), ...emprise(C.M, [-0.01, 0.34, 0.79, 1.18, -0.55, -0.38]), ...boites];
  const P = poseur(cle, { ajouter: (o) => (boyaux.add(o), o), mou: 1.01, souple: 6, mat, boites: fixes });
  if (G.poses) P.poses.push(...G.poses);
  // Raccord selon la prise : déjà mâle (moteur, console, foreuse) ou orifice nu.
  const mener = (nom, A, B, r, { raccordA, raccordB, ...o } = {}) => P.mener(nom, A, B, r, { ...(TOMBANTS.has(nom) ? { poids: 3 } : {}), raccordA: { ...(A.male || A.nom ? bout(A) : {}), ...raccordA }, raccordB: { ...(B.male || B.nom ? bout(B) : {}), ...raccordB }, ...o });
  if (relier) relier(mener, G, C);
  const nommes = orifices(F);
  const orif = (nom, cote = 0) => { const q = (nommes[nom] || []).find((x) => !cote || Math.sign(x.p.z) === cote); if (!q) throw new Error(`orifice introuvable : ${nom}`); return { p: q.p.toArray(), d: q.d.toArray(), nom }; };
  const rot = orificesMoteur(pose).map((q) => ({ p: q.p.toArray(), d: q.d.toArray(), male: true }));
  /** Boyau de la console à la prise B ; o.vers : autre étiquette d'arrivée (plaque de raccords). */
  const ligne = (nom, B, r, { vers, etiquette, ...o }) => { const [c, id, titre, coupleur, a] = LIGNES[nom], A = C.an(c); return mener(nom, A, B, r, { circuit: [id, etiquette || titre, `Console : coupleur ${coupleur}`, vers || a], ...o }); };
  return { O, console: C, groupe: G, boyaux, orif, rot, obs, mener, ligne, poses: P.poses, fixes, LIGNES };
}
export { k, prise };
