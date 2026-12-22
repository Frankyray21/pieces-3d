// Implantation de l'équipement sur la plaque principale 10071400 de la Cubex 6200, et orifices qui en découlent :
// une seule source pour le modèle (index.js) et pour le calcul des boyaux (scripts/cordes-*.mjs).
//
// Les plots soudés de la plaque (sondés sur le STL du client) disent où va chaque pièce, et les photos de la 2819 le
// confirment : quatre gros plots (repère 6) à 12,4 × 12,1 po, juste devant le réservoir, reçoivent les pattes du moteur
// électrique, en travers de la machine, grille à gauche et pompes à droite ; les deux groupes de quatre plots de part et
// d'autre de la grande ouverture portent les deux banques de valves. Les boyaux des banques descendent vers l'ouverture.
import * as THREE from 'three';

const T = (x, y, z) => new THREE.Matrix4().makeTranslation(x, y, z);
/** Pose : tourne de a autour de la verticale de [x, z] = de, amène ce point en vers, lève de dy. */
const pose = (de, a, vers, dy) => T(vers[0], dy, vers[1]).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(T(-de[0], 0, -de[1]));

/** Des places de la 5200 (plaque F09 posée à x 1,66 ; y 0,78) aux places de la 6200. */
export const POSES = {
  // Moteur et pompes : sur les gros plots (dessus à 0,806). Miroir avant-arrière : aspirations du côté du réservoir,
  // refoulements vers les banques (photos de la 2819).
  F10: T(3.172, 0.026, 0.10).multiply(new THREE.Matrix4().makeScale(-1, 1, 1)),
  // Banque de forage à droite, orifices vers l'ouverture (−Z) ; banque de réglage à gauche, orifices vers +Z.
  forage: pose([1.25, 0.32], Math.PI / 2, [1.90, 0.5125], 0.083),
  reglage: pose([0.90, 0.32], -Math.PI / 2, [1.955, -0.455], 0.083),
  // Boîtes de jonction, couvercle vers l'extérieur : « J » contre la banque de réglage (photo 9 de la 2819), l'autre devant
  // la banque de forage.
  boite9: pose([1.28, 0.6], 0, [2.33, 0.68], 0),
  boite10: pose([0.94, 0.6], Math.PI, [1.95, -0.69], 0),
};
/** Pièces de la F09 par groupe de pose. */
export const GROUPE = { F10: 'F10', 9: 'boite9', 10: 'boite10', 11: 'forage', 12: 'forage', 13: 'forage', 14: 'forage', 16: 'forage', 18: 'reglage', 19: 'reglage', 20: 'reglage' };

const V = (p) => new THREE.Vector3(...p), rond = (v) => v.toArray().map((x) => +x.toFixed(4));
/** Orifice repéré à sa place de la 5200, amené à sa place de la 6200. */
const amene = (q, M) => ({ p: rond(V(q[0]).applyMatrix4(M)), d: rond(V(q[1]).transformDirection(M)) });

/** Orifices des pièces posées sur la plaque. */
export const ORIFICES = {
  refoulement71: amene([[1.908, 1.24, 0.39], [-1, 0, 0]], POSES.F10),
  refoulement28: amene([[1.938, 1.21, 0.563], [-1, 0, 0]], POSES.F10),
  aspiration71: amene([[2.372, 0.928, 0.39], [1, -1, 0]], POSES.F10),
  aspiration28: amene([[2.3015, 0.9385, 0.563], [1, -1, 0]], POSES.F10),
  moteur: [-0.23, -0.14].map((z) => amene([[2.196, 1.34, z], [1, 0, 0]], POSES.F10)),
  /** Banque de forage F09.16 : section i (0 à 6), orifice k (0 ou 1), sous le bouchon. */
  forage: (i, k) => amene([[1.327, 0.8825 + 0.045 * i, 0.395 + (k ? 0.025 : -0.025)], [1, 0, 0]], POSES.forage),
  foragePression: amene([[1.33, 1.2, 0.395], [1, 0, 0]], POSES.forage),
  forageRetour: [0.36, 0.44].map((z) => amene([[1.33, 0.838, z], [1, 0, 0]], POSES.forage)),
  /** Banque de réglage F09.20 : section i (0 à 5), orifice k. */
  reglage: (i, k) => amene([[0.977, 0.8825 + 0.045 * i, 0.395 + (k ? 0.025 : -0.025)], [1, 0, 0]], POSES.reglage),
  reglagePression: amene([[0.98, 1.155, 0.395], [1, 0, 0]], POSES.reglage),
  reglageRetour: amene([[0.98, 0.838, 0.395], [1, 0, 0]], POSES.reglage),
  /** Presse-étoupes sous les boîtes de jonction (trois par boîte). */
  boite9: [-0.075, 0, 0.075].map((x) => amene([[1.28 + x, 0.85, 0.6], [0, -1, 0]], POSES.boite9)),
  boite10: [-0.075, 0, 0.075].map((x) => amene([[0.94 + x, 0.85, 0.6], [0, -1, 0]], POSES.boite10)),
  // Bagues du flanc droit du réservoir (dessin 10102610, repères 4, 6 et 7 ; trous sondés sur le STL).
  reservoir2po: { p: [0.328, 0.888, 0.502], d: [0, 0, 1] },
  reservoir112: { p: [0.154, 0.888, 0.502], d: [0, 0, 1] },
  reservoirRetour: { p: [0.226, 1.371, 0.5], d: [0, 0, 1] },
};

/** Vérins stabilisateurs : [x, z du vérin, z d'appui, y de la ferrure]. */
export const VERINS = [[0.42, 0.66, 0.5, 0.68], [0.42, -0.66, -0.5, 0.68], [3.0, 1.03, 0.85, 0.8], [3.0, -1.03, -0.85, 0.8]];
/** Bloc de clapets du vérin (photo de la 2819, vérin arrière droit) : deux orifices vers l'arrière ; traversées du flanc. */
export function orificesVerin([x, z, zA, yBr], k) {
  const s = Math.sign(z), y = yBr + 0.035;
  return {
    bloc: { p: [x - 0.115, y, z + (k ? 0.022 : -0.022)], d: [-1, 0, 0] },
    // Arrière : flanc du châssis ; avant : longeron incliné du cadre avant (faces sondées sur le STL).
    flanc: x < 1 ? { p: [x - (k ? 0.31 : 0.26), 0.7, s * 0.495], d: [0, 0, s] } : { p: [k ? 2.74 : 2.8, k ? 0.985 : 0.955, s * 0.838], d: [0, 0, s] },
  };
}

/** Cloison des boyaux du mât, debout sur la poutre du cadre avant (fiche 6200, page 1 : plaque à rangée de raccords). */
export const CLOISON = { x: 2.745, e: 0.012, y0: 1.06, y1: 1.27, yR: 1.18, z: [-0.11, -0.16, -0.21, -0.26], plats: [[-0.31, -0.06], [0.2, 0.4]] };
/** Conduite d'air et d'eau : bride de la cloison (z), descente (x) et pied sur la traverse avant du châssis (y). */
export const CONDUITE_AIR = { z: 0.3, x: 2.62, y: 0.76, r: 0.024 };
export const traversee = (z, dy = 0) => ({
  arriere: { p: [CLOISON.x - CLOISON.e / 2, CLOISON.yR + dy, z], d: [-1, 0, 0] },
  avant: { p: [CLOISON.x + CLOISON.e / 2, CLOISON.yR + dy, z], d: [1, 0, 0] },
});

/** Platine du mât : huit trous sur la face gauche (−Z). */
export const platine = (i, k) => ({ p: [k ? 3.62 : 3.58, 1.51 + 0.04 * i, -0.192], d: [0, 0, -1] });
/** Coudes des moteurs de rotation (sortie vers le haut) ; entrée d'eau et d'air du joint tournant, à droite. */
export const TETE = {
  moteurs: [-0.19, -0.14, 0.14, 0.19].map((z) => ({ p: [4.306, 2.155, z], d: [0, 1, 0] })),
  joint: { p: [4.19, 2.37, 0.036], d: [0, 0, 1] },
};
/** Console arrière : dessous (quatre câbles), côté gauche, dessus ; traverse arrière du châssis. */
export const CONSOLE = {
  dessous: [0, 1, 2, 3].map((i) => ({ p: [-0.112, 0.82, -0.13 + i * 0.11], d: [0, -1, 0] })),
  traverse: [0, 1, 2, 3].map((i) => ({ p: [0.023, 0.48, (-0.13 + i * 0.11) * 0.9], d: [-1, 0, 0] })),
  gauche: { p: [-0.112, 0.95, -0.25], d: [0, 0, -1] },
  dessus: { p: [-0.17, 1.54, 0.18], d: [0, 1, 0] },
};
/** Presse-étoupes du plateau et du dessus du réservoir. */
export const surPlaque = (x, z) => ({ p: [x, 0.78, z], d: [0, 1, 0] });

/** Aspirations : bague du réservoir, sens du coude, rayon du tube, longueur droite avant le cintre. Celle de la pompe 28 part
 *  de la bague arrière et passe à l'extérieur du coude de l'autre (photo de la 2819, côté droit). */
export const ASPIRATIONS = {
  71: [ORIFICES.reservoir2po, [1, 0, 0], 0.030, { nez: 0.02 }],
  28: [ORIFICES.reservoir112, [1, 0, 0], 0.024, { nez: 0.115 }],
};
/** Prise du câble de la console sur le côté arrière de la boîte J. */
export const PRISE_J = { p: [1.8, 0.98, -0.69], d: [-1, 0, 0] };
/** Attaches du câble de la boîte J sur le flanc gauche du réservoir (z = −0,50) : centre du câble, sens du câble. */
export const ATTACHES = [0.2, 0.48].map((x) => ({ p: [x, 0.9, -0.514], d: [1, 0, 0], n: [0, 0, -1] }));
