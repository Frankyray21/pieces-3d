// Boyaux de la DU311-TK branchés avec les raccords communs (src/refonte/_commun/raccords.js) : adaptateur sur
// l'orifice, écrou tournant, coude au besoin, douille sertie, boyau dans l'axe. Fichier partagé (préfixe « _ »).
//  - boyau(cle, A, B, r, o) : A et B sont des prises { p, d } (centre de la face de l'orifice, direction de sortie),
//    r le rayon extérieur du boyau (0,0070 pour 1/4 po, 0,0090 pour 3/8, 0,0110 pour 1/2, 0,0150 pour 3/4,
//    0,0190 pour 1 po, 0,0335 pour 2 po) ; o : versA / versB (sortie voulue : coude 45 ou 90), raccordA / raccordB
//    (options de raccord()), nuA / nuB pour un bout sans raccord commun (œil de banjo, cannelure, collier : la pièce le
//    dessine elle-même, au besoin avec banjo() ou collier()), via (points de passage), long ou mou, raideur, courbe,
//    sol : hauteur du sol (repère de la machine), où un boyau lourd peut se poser ; bas : pesanteur dans le repère de la
//    pièce si elle n'est pas posée debout ;
//    route : { pas, marge } pour un boyau couru le long du châssis (chemin cherché à la cuisson, tenu tous les pas m) ;
//  - les tracés, longs à calculer (_corde.js), sont cuits dans _traces.js sous leur clé, au contact des vraies pièces de
//    la machine : après tout changement de prise, de via ou de pièce voisine, relancer
//      node src/models/du311/cuire-traces.mjs [clé…]
//  - les maillages portent geometry.userData.fin : _ensemble.js ne les tasse pas et ne les fond qu'entre eux.
import * as THREE from 'three';
import * as S from '../../../viewer/shapes.js';
import { mat as matiere } from '../../../viewer/materials.js';
import { prise, prisePosee, raccord } from '../../../refonte/_commun/raccords.js';
import { depart, latte } from './_corde.js';
import { TRACES } from './_traces.js';

export { prise, prisePosee };

/** Prise de la pièce posée par at(objet, position, rotation) : même pose, sans l'écrire deux fois. */
export const priseEn = (q, pos = [0, 0, 0], rot = [0, 0, 0]) => prisePosee(q, new THREE.Matrix4().compose(
  new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1)));

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
const fin = (o) => { o.traverse((m) => { if (m.isMesh) m.geometry.userData.fin = true; }); return o; };

/** Raccord commun seul (bout de tube, bouchon tenu par son écrou…), à pleine finesse quelle que soit la vue (petits : 0,9). */
export function embout(q, r, o = {}) {
  const q0 = S.setQuality(r < 0.0095 ? 0.9 : 1);
  const e = raccord(q, r, o);
  S.setQuality(q0);
  fin(e.objet);
  return e;
}

const Y = new THREE.Vector3(0, 1, 0);
const oriente = (o, p, d) => { o.position.copy(p); o.quaternion.setFromUnitVectors(Y, d); return o; };
/** Douille sertie le long de Y (y = 0 à son entrée côté raccord), avec son col : bouts dessinés par la pièce. */
const profilDouille = (r) => {
  const p = [[0, -0.9 * r], [0.62 * r, -0.9 * r], [0.62 * r, -0.1 * r], [1.2 * r, 0]];
  for (let i = 0; i < 3; i++) { const y = (0.45 + i * 1.25) * r; p.push([1.32 * r, y], [1.22 * r, y + 0.12 * r], [1.22 * r, y + 0.4 * r], [1.32 * r, y + 0.52 * r]); }
  p.push([1.32 * r, 4.1 * r], [1.24 * r, 4.2 * r], [0.98 * r, 4.2 * r], [0.98 * r, 2.4 * r]);
  return p;
};

/**
 * Œil de banjo serti : centre p de l'œil, axe d de sa vis creuse, sortie s du boyau (perpendiculaire à d), re et e
 * rayon et épaisseur de l'œil. Rend { objet, p, d } : le boyau part de la douille.
 */
export function banjo(p, d, s, r, { re = 1.45 * r, e = 1.85 * r, trou = 0.7 * r, mat = 'zinc' } = {}) {
  const C = V(p), D = V(d).normalize(), T = V(s).normalize(), g = new THREE.Group();
  g.add(oriente(S.lathe([[trou, -e / 2], [re * 0.9, -e / 2], [re, -e * 0.36], [re, e * 0.36], [re * 0.9, e / 2], [trou, e / 2]], mat, { seg: 18 }), C, D));
  const c = C.clone().addScaledVector(T, re + 0.75 * r);
  g.add(oriente(S.lathe(profilDouille(r), mat, { seg: 14 }), c, T));
  return { objet: fin(g), p: c.clone().addScaledVector(T, 0.7 * r), d: T };
}

/** Collier à vis sans fin serré sur un boyau enfilé : centre p, axe d, rayon r du boyau. */
export function collier(p, d, r, { l = 0.013, tour = 0, mat = 'zinc' } = {}) {
  const g = new THREE.Group(), D = V(d).normalize(), b = new THREE.Group();
  b.add(S.lathe([[r * 0.99, -l / 2], [r + 0.0012, -l / 2], [r + 0.0016, -l * 0.4], [r + 0.0016, l * 0.4], [r + 0.0012, l / 2], [r * 0.99, l / 2]], mat, { seg: r > 0.02 ? 28 : 16 }));
  b.add(S.at(S.box(0.018, l * 1.05, 0.01, mat, { r: 0.0015 }), [0, 0, r + 0.0055]));
  b.add(S.at(S.bolt(0.0065, 0.026, mat, { axis: 'x' }), [0.015, 0, r + 0.0062]));
  b.rotation.y = tour;
  g.add(b);
  return fin(oriente(g, V(p), D));
}

/** Prise au bout d'un mâle JIC (siège du cône, comme seat() de _avance_a.js) : l'écrou tournant le couvre en entier. */
export const surMale = (q, r) => { const d = V(q.d).normalize(); return { p: V(q.p).addScaledVector(d, -1.5 * r), d }; };

/** Points d'un tracé cuit [[x, y, z], …] pour ce qui suit un boyau (sangles, attaches), ou null. */
export const pointsCuits = (cle) => {
  const t = TRACES[cle]; if (!t) return null;
  return Array.from({ length: t.length / 3 }, (_, i) => [t[3 * i] / 1e4, t[3 * i + 1] / 1e4, t[3 * i + 2] / 1e4]);
};

/** Points du boyau : cuits (_traces.js, dixièmes de millimètre) ou, à défaut, calculés sans les obstacles. */
function trace(cle, a, b, r, o) {
  const t = TRACES[cle];
  if (t && !globalThis.CUISSON_DU311) {
    const p = [];
    for (let i = 0; i < t.length; i += 3) p.push(new THREE.Vector3(t[i] / 1e4, t[i + 1] / 1e4, t[i + 2] / 1e4));
    if (p[0].distanceTo(a.p) < 1e-3 && p.at(-1).distanceTo(b.p) < 1e-3) return p;
  }
  if (globalThis.CUISSON_DU311) return depart(a, b, r, o.via).getSpacedPoints(24);
  (globalThis.TRACES_ABSENTS_DU311 ??= new Set()).add(cle);
  return latte(a, b, r, { ...o, tours: 1500 });
}

/** Gaine à anneaux inégaux : serrés dans les courbes (8° au plus, 4° pour les gros boyaux), rares dans les longues droites. */
class Anneaux extends THREE.Curve {
  constructor(p, t) { super(); this.p = p; this.t = t; }
  getPointAt(u, o = new THREE.Vector3()) { return o.copy(this.p[Math.round(u * (this.p.length - 1))]); }
  getTangentAt(u, o = new THREE.Vector3()) { return o.copy(this.t[Math.round(u * (this.t.length - 1))]); }
}
function gaine(points, r, mat, radial = r > 0.0125 ? 12 : 9) {
  const c = new THREE.CatmullRomCurve3(points, false, 'centripetal'), n = Math.max(16, Math.round(c.getLength() / (0.8 * r)));
  c.arcLengthDivisions = Math.max(200, 4 * n);
  const P = [], T = []; let garde = null, long = 0, tour = 0, avant = null;
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n), t = c.getTangentAt(i / n);
    if (avant) { long += p.distanceTo(avant.p); tour += t.angleTo(avant.t); }
    if (!garde || i === n || i < 3 || i > n - 3 || tour > (r > 0.022 ? 0.07 : 0.13) || long > 26 * r) { P.push(p); T.push(t); garde = p; long = tour = 0; }
    avant = { p, t };
  }
  const g = new THREE.TubeGeometry(new Anneaux(P, T), P.length - 1, r, radial, false);
  g.userData.edgeAngle = 70;
  const m = new THREE.Mesh(g, typeof mat === 'string' ? matiere(mat) : mat);
  m.userData.noEdges = true;
  return m;
}

/** Boyau complet entre deux prises : raccords, douilles et gaine (voir en tête de fichier). */
export function boyau(cle, A, B, r, { versA = null, versB = null, raccordA = {}, raccordB = {}, nuA = false, nuB = false, mat = 'hose', matRaccord = 'zinc', radial, circuit = null, ...o } = {}) {
  const g = new THREE.Group();
  const nu = (q) => ({ p: V(q.p), d: V(q.d).normalize() });
  const a = nuA ? nu(A) : embout(A, r, { vers: versA, mat: matRaccord, ...raccordA });
  const b = nuB ? nu(B) : embout(B, r, { vers: versB, mat: matRaccord, ...raccordB });
  const pts = trace(cle, a, b, r, o);
  const m = gaine(pts, r, mat, radial);
  m.geometry.userData.fin = true;
  if (globalThis.CUISSON_DU311 || globalThis.CONTROLE_DU311) g.userData.axe = { cle, r, a, b, o, pts, gaine: m };
  if (circuit) { const [id, nom, de, vers] = circuit; Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: vers }); }
  g.add(m);
  if (a.objet) g.add(a.objet);
  if (b.objet) g.add(b.objet);
  return g;
}
