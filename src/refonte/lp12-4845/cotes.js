// Cotes communes de la BTI LP12 MRI 4845 (mètres). Repère machine : X vers l'avant (foreuse), Y vers le haut, Z vers la
// droite de l'opérateur, origine au sol sous l'axe d'articulation. Sources et réserves : RELEVE.md.
import * as THREE from 'three';

export const PO = 0.0254;
export const po = (v) => v * PO;

// Porteur : dessin coté 628-2450 pour le cadre avant ; roues 12.00-20 ; empattement mesuré sur les photos.
export const ROUE = { r: 0.56, w: 0.314, z: 0.838 };
export const RAIL = 0.85;                       // dessus des longerons du cadre avant (axe de roue + 11,4 po)
export const ESSIEU_AV = po(102.0625);
export const ESSIEU_AR = -1.62;
export const PIONS = { x: [po(52.25), po(142.25)], z: po(16.75) };
export const CASSETTE = { x0: 0.5, x1: 2.03, y: 1.0, z: 0.98 };   // plancher gris de la cassette (photos)

// Bras GA035 : origine de P004 sur le dessus du cadre avant.
export const BRAS = [3.6, RAIL, 0];
const deg = Math.PI / 180;
// Points d'articulation du bras (repère machine, transport), plan médian z = ZB.
export const GA = {
  ZB: -0.31,
  A: [3.21, 1.76],       // axe du bras sur la tour (base pivot)
  B: [3.86, 1.39],       // coude du bras
  C: [5.15, 1.39],       // axe avant du bras (support IMO)
  TL: [3.28, 1.98],      // œil du vérin d'inclinaison sur le bras
  TH: [4.71, 1.81],      // œil du vérin d'inclinaison sur le support IMO
  T: 20 * deg,           // piqué de la tête en transport
  P: [5.625, 1.515],     // centre de la plaque avant de la structure en L
};
// Mât (P014) en transport : origine au bout avant, couché sur la droite, avant penché vers le bas.
export const MAT = { x: 5.66, y: 1.57, z: 0.36, pente: 8.5 * deg };
export const MAST = { L: po(110), broche: 0.34 };  // axe des tiges à y = 0,34 du repère de P014
export const TABLE_X = -0.94;                      // centre de la table dans P014

/** Pose d'un objet : position, rotation (rad, ordre XYZ). */
export const pose = (pos, rot = [0, 0, 0]) => new THREE.Matrix4().compose(new THREE.Vector3(...pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), new THREE.Vector3(1, 1, 1));
/** Applique une matrice à un objet déjà posé (à gauche). */
export function deplacer(o, M) { o.updateMatrix(); const m = M.clone().multiply(o.matrix); m.decompose(o.position, o.quaternion, o.scale); return o; }

// ---------------------------------------------------------------- position de forage (F001), d'après les photos au front
export const POSE_FORAGE = { bras: -2, inclinaison: -60, couronne1: 180, coulisse: 1.42, stabilisateurs: -18.75 };
const tour = (p, u, a) => new THREE.Matrix4().makeTranslation(...p).multiply(new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...u).normalize(), a)).multiply(new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]));
/**
 * Déplacements (repère machine, à gauche) de chaque maillon entre le transport et la pose p :
 *   bras (P007, sélecteur, vérin de levée suivi), support (P008), lcouronne (P009), glissiere (P010), mat (P014),
 *   verin14 (fût du vérin d'inclinaison et sa garde), stabilisateurs (angle, rad). Tout à zéro : transport.
 */
export function chaine(p = POSE_FORAGE) {
  const Z = GA.ZB, ca = Math.cos(GA.T), sa = Math.sin(GA.T), z = [0, 0, 1];
  const Ra = [GA.P[0] - 0.2 * ca, GA.P[1] + 0.2 * sa, Z], Q2 = [Ra[0] - 0.1 * ca, Ra[1] + 0.1 * sa, 0];
  const TL = [...GA.TL, Z], TH = [...GA.TH, Z], C = [...GA.C, Z];
  const bras = tour([...GA.A, Z], z, p.bras * deg), inc = tour(C, z, p.inclinaison * deg);
  const support = bras.clone().multiply(inc), lcouronne = support.clone().multiply(tour(Ra, [ca, -sa, 0], p.couronne1 * deg));
  // Seconde couronne : elle ramène le mât à l'horizontale.
  const dir = new THREE.Vector3(Math.cos(MAT.pente), -Math.sin(MAT.pente), 0), d = dir.clone().transformDirection(lcouronne), zz = new THREE.Vector3(0, 0, 1).transformDirection(lcouronne);
  const b2 = -Math.atan2(d.y, d.x) * Math.sign(zz.z);
  const glissiere = lcouronne.clone().multiply(tour(Q2, z, b2));
  const mat = glissiere.clone().multiply(new THREE.Matrix4().makeTranslation(dir.x * p.coulisse, dir.y * p.coulisse, 0));
  const th = new THREE.Vector3(...TH).applyMatrix4(inc);
  const verin14 = bras.clone().multiply(tour(TL, z, Math.atan2(th.y - TL[1], th.x - TL[0]) - Math.atan2(TH[1] - TL[1], TH[0] - TL[0])));
  return { bras, support, lcouronne, glissiere, mat, verin14, th: th.applyMatrix4(bras), stabilisateurs: p.stabilisateurs * deg };
}
/** Pose du mât (P014) en transport. */
export const POSE_MAT = pose([MAT.x, MAT.y, MAT.z], [Math.PI / 2, -MAT.pente, 0]);

// Axe de la « couette » en forage (repère machine) : corde lourde posée sur le support IMO (sommet 2,07 m), puis pendante
// jusqu'à la tête. Demande du client du 12 décembre 2026 : jamais d'arche libre ; ne pas remonter.
export const COUETTE = [[4.21, 1.055, 0.755], [4.445, 1.06, 0.712], [4.594, 1.088, 0.614], [4.707, 1.163, 0.494], [4.796, 1.279, 0.385], [4.874, 1.415, 0.291], [4.94, 1.566, 0.21], [4.999, 1.725, 0.139], [5.056, 1.882, 0.068], [5.135, 1.993, -0.04], [5.231, 2.055, -0.177], [5.281, 2.065, -0.252], [5.38, 2.049, -0.403], [5.468, 2.005, -0.553], [5.541, 1.917, -0.689], [5.615, 1.83, -0.827], [5.696, 1.775, -0.98], [5.793, 1.772, -1.133], [5.932, 1.794, -1.246], [6.101, 1.801, -1.303], [6.22, 1.79, -1.31]];
