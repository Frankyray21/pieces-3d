// Position de forage de la LP12 MRI 4845 (vue F001), d'après les trois photos de la machine au front.
// La pose s'obtient en faisant jouer les articulations du bras GA035 (manuel DR Fab, pages 1 à 8) à partir de la
// géométrie de transport (P004 : points GA, P001 : MAT) : chaque articulation est une rotation ou une translation
// appliquée, dans le repère de la machine, aux pièces qui sont en aval d'elle ; toutes nulles, on retrouve le
// transport. Chaîne (de la tour vers le mât) :
//   1. bras GA038 autour de l'axe A de la tour (vérin de levée 13 entre la tour et le bras) ;
//   2. support IMO GA051 autour de l'axe avant C du bras (vérin d'inclinaison 14 entre les oreilles arrière du bras,
//      œil TL, et le support, œil TH) ;
//   3. première couronne WD-H 0300 (sur le support, axe le long de la tête, piqué de GA.T en transport) : elle fait
//      tourner la structure en « L » GA058 ;
//   4. seconde couronne (sur le flanc de la structure en « L », axe transversal en transport) : elle fait tourner la
//      glissière GA046 ;
//   5. mât DR-0119 coulissant dans les quatre brides en V de la glissière (sélecteur « STINGER CYLINDER / MAST
//      EXTENSION » du bras).
// Les stabilisateurs avant (P004, lignes 16 et 17) tournent autour de l'axe de leur bras sur la chape du cadre.
import * as THREE from 'three';
import { MAT } from './dim.js';
import { GA } from './parts/P004.js';

const deg = Math.PI / 180;

// Valeurs des articulations en position de forage (degrés, mètres) et ce qui les justifie.
export const POSE_FORAGE = {
  // Bras abaissé de 2° autour de A (négatif : l'avant descend). C'est sa butée : en transport, le dessous du bras
  // n'est qu'à 4,5 cm au-dessus de la dalle rouge (P004 repère 18) ; à −2°, il reste 1 cm. Le vérin de levée rentre
  // de 1,6 cm (tige sortie 0,14 m sur un fût de 0,37 m).
  bras: -2,
  // Support IMO tourné de −60° autour de C (la tête pique vers le bas) : c'est ce qui descend le mât vers le sol,
  // le bras ne pouvant plus descendre. Le vérin d'inclinaison sort : tige 0,92 m pour un fût de 1,09 m (course
  // presque entière). Le mât est alors à 1,26 m (axe) : le plus bas que permettent les articulations du modèle ;
  // les photos le placent plus bas, vers 1 m (voir docs/unites/lp12-4845.md).
  inclinaison: -60,
  // Première couronne : un demi-tour. Le mât, couché à droite table vers la droite en transport, passe du côté
  // gauche de la structure en « L », table tournée vers la gauche : la tête de rotation est du côté de l'appareil
  // sur les deux photos (vue d'ensemble prise du côté gauche, tête de forage prise de l'avant gauche).
  couronne1: 180,
  // Seconde couronne : calculée pour mettre le mât à l'horizontale (photos : tige et mât horizontaux, tige
  // pointée vers l'avant dans le front) ; null = calcul automatique.
  couronne2: null,
  // Coulisse du mât dans la glissière (positif : le mât avance) : 1,42 m. La table est en bout de course avant
  // (photo de la tête : mandrin contre le serre-tiges) ; en transport, la glissière serre les glissières en V juste
  // devant elle, et les brides et la table se partagent ces mêmes glissières : le mât ne peut avancer qu'en
  // passant la glissière derrière la table (1,42 m : 2 cm de jeu avec la garde de lubrification sous la table).
  // Le bout arrière du mât (x ≈ 4,4) est alors devant la roue avant gauche, comme sur la vue d'ensemble, et la
  // tête du bras au-dessus de la moitié arrière du mât.
  coulisse: 1.42,
  // Stabilisateurs avant abaissés autour de l'axe de leur bras sur la chape (négatif : le pied descend) jusqu'à
  // poser les dents au sol (photos : pied denté au sol de chaque côté).
  stabilisateurs: -19,
};

// Tige de forage NQ en place (ligne 14 de F001, hors manuel) : Ø ext. 69,9 mm, Ø int. 60,3 mm ; bout avant à
// TIGE.sortie dans le repère du mât (devant la plaque d'ancrage, x = 0,2), là où la photo la voit entrer dans le front.
export const TIGE = { r: 0.06985 / 2, ri: 0.0603 / 2, sortie: 1.4 };

const rotAutour = (p, u, a) => {
  const t = new THREE.Matrix4().makeTranslation(p[0], p[1], p[2]);
  const r = new THREE.Matrix4().makeRotationAxis(new THREE.Vector3(...u).normalize(), a);
  const ti = new THREE.Matrix4().makeTranslation(-p[0], -p[1], -p[2]);
  return t.multiply(r).multiply(ti);
};

/** Points de la tête en transport (repère machine) : centre de la première couronne Ra, axe de la tête, centre Q2 de la seconde couronne. */
export function teteTransport() {
  const ca = Math.cos(GA.T), sa = Math.sin(GA.T);
  const Ra = [GA.P[0] - 0.2 * ca, GA.P[1] + 0.2 * sa, GA.ZB];
  const ax = [ca, -sa, 0];
  // (seconde couronne : xb = −0,1 dans le repère de la tête, P009 ; son axe passe par l'axe du mât, P004 repère 9)
  const Q2 = [Ra[0] - 0.1 * ca, Ra[1] + 0.1 * sa, GA.ZB];
  return { Ra, ax, Q2 };
}

/**
 * Matrices de la chaîne (repère machine) pour une pose : bras, support (support IMO et tout ce qu'il porte),
 * lcouronne (structure en « L »), glissiere, mat ; plus la pose effective (couronne2 calculée).
 */
export function chaine(pose = POSE_FORAGE) {
  const { Ra, ax, Q2 } = teteTransport();
  const A = [GA.A[0], GA.A[1], GA.ZB], C = [GA.C[0], GA.C[1], GA.ZB];
  const bras = rotAutour(A, [0, 0, 1], (pose.bras || 0) * deg);
  const support = bras.clone().multiply(rotAutour(C, [0, 0, 1], (pose.inclinaison || 0) * deg));
  const lcouronne = support.clone().multiply(rotAutour(Ra, ax, (pose.couronne1 || 0) * deg));
  // Seconde couronne : rotation autour de son axe (z en transport) ; automatique = mât horizontal.
  let b2 = pose.couronne2;
  const dirMat = new THREE.Vector3(Math.cos(MAT.pente), -Math.sin(MAT.pente), 0);
  if (b2 == null) {
    const d = dirMat.clone().transformDirection(lcouronne);
    const z = new THREE.Vector3(0, 0, 1).transformDirection(lcouronne);
    // angle (autour de z) qui ramène d à l'horizontale vers l'avant
    const a = Math.atan2(d.y, d.x);
    b2 = (-a * Math.sign(z.z)) / deg;
  }
  const glissiere = lcouronne.clone().multiply(rotAutour([Q2[0], Q2[1], 0], [0, 0, 1], b2 * deg));
  const s = pose.coulisse || 0;
  const mat = glissiere.clone().multiply(new THREE.Matrix4().makeTranslation(dirMat.x * s, dirMat.y * s, 0));
  // Vérin d'inclinaison : son fût (et la garde GP0246 qui le couvre) tourne autour de l'œil TL du bras pour suivre
  // l'œil TH du support.
  const TL = [GA.TL[0], GA.TL[1], GA.ZB], TH = [GA.TH[0], GA.TH[1], GA.ZB];
  const th = new THREE.Vector3(...TH).applyMatrix4(rotAutour(C, [0, 0, 1], (pose.inclinaison || 0) * deg));
  const dA = Math.atan2(th.y - TL[1], th.x - TL[0]) - Math.atan2(TH[1] - TL[1], TH[0] - TL[0]);
  const verin14 = bras.clone().multiply(rotAutour(TL, [0, 0, 1], dA));
  return { bras, support, lcouronne, glissiere, mat, verin14, stabilisateurs: (pose.stabilisateurs || 0) * deg, pose: { ...pose, couronne2: b2 } };
}

/** Point (repère machine, transport) transformé par une matrice de la chaîne. */
export const point = (M, p) => new THREE.Vector3(...p).applyMatrix4(M).toArray();

/** Matrice du repère du mât (P014 : x vers l'avant, y côté table, z vers la droite) vers le repère machine. */
export function repereMat(K) {
  const o = new THREE.Object3D();
  o.position.set(MAT.x, MAT.y, MAT.z);
  o.rotation.set(0, 0, -MAT.pente);
  o.updateMatrix();
  return K.mat.clone().multiply(o.matrix).multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
}
