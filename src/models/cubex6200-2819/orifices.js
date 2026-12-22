// Orifices propres à l'unité 2819, d'après ses photos : une seule source pour le modèle (index.js) et pour le calcul des
// boyaux (scripts/cordes-cubex6200-2819.mjs). Repère machine, mètres.

/** Banque de forage (photos 4 à 6) : colonne de neuf sections, leviers à droite (+Z), boyaux à gauche (−Z). */
export const BANQUE = { x: 1.91, z: 0.5, y0: 0.935, h: 0.058, n: 9 };
const { x: XB, z: ZB, y0: Y0, h: HB, n: NB } = BANQUE;
export const sectionForage = (i, k) => ({ p: [XB + (k ? 0.045 : -0.045), Y0 + HB * (i + 0.5), ZB - 0.078], d: [0, 0, -1] });
export const FORAGE = {
  retour: { p: [XB - 0.1, Y0 - 0.03, ZB - 0.02], d: [-1, 0, 0] },
  pression: { p: [XB - 0.1, Y0 + HB * NB + 0.03, ZB - 0.035], d: [-1, 0, 0] },
  decharge: { p: [XB - 0.1, Y0 + HB * NB + 0.03, ZB + 0.035], d: [-1, 0, 0] },
};
/** Bloc de décharge couché au pied de la banque (photos 4 et 5). */
export const BLOC = { x: 1.5, y: 0.8245, z: 0.6, retour: { p: [1.4, 0.8245, 0.582], d: [-1, 0, 0] }, dessus: { p: [1.5, 0.867, 0.6], d: [0, 1, 0] } };

/** Bloc des retours, dans l'axe du filtre à cartouche, au haut de l'avant du réservoir (photo 6) : huit sorties dessous. */
export const RETOURS = { x0: 0.565, x1: 0.905, y0: 1.42, y1: 1.52, z: 0.46, filtre: [0.475, 0.46] };
export const sortieRetour = (i) => ({ p: [0.597 + 0.0395 * i, RETOURS.y0, RETOURS.z], d: [0, -1, 0] });
/** Drains des pompes : dessous de la pompe extérieure (28), dessous de la pompe intérieure (71). */
export const DRAINS = { 28: { p: [1.13, 0.998, 0.6], d: [0, -1, 0] }, 71: { p: [1.13, 0.978, 0.375], d: [0, -1, 0] } };

/** Cloison des boyaux debout sur la poutre du cadre avant : deux rangées de neuf traversées. */
export const CLOISON = { x: 2.745, e: 0.012, y0: 1.06, y1: 1.245, z0: -0.56, z1: -0.06 };
const zc = (j) => -0.1 - 0.052 * j, yc = (l) => 1.135 + 0.066 * l;
/** Traversée j (0 à 8, de l'axe vers la gauche), rangée l (0 bas, 1 haut) ; cote arrière ou avant. */
export const traversee = (j, l, avant) => ({ p: [CLOISON.x + (avant ? 1 : -1) * CLOISON.e / 2, yc(l), zc(j)], d: [avant ? 1 : -1, 0, 0] });

/** Embases des boyaux au dos du mât (photos 6 et 8) et sur son flanc gauche (photos 1, 8 et 11). */
export const dosDuMat = (i) => ({ p: [3.446, 1.32 + Math.floor(i / 4) * 0.1, 0.12 + (i % 4) * 0.05], d: [-1, 0, 0] });
export const flancDuMat = (i) => ({ p: [3.65, 1.55 + i * 0.1, -0.209], d: [0, 0, -1] });

/** Conduite grise du flanc gauche (photos 9 à 11), sur les trois paires de plots soudés du bord de la plaque
 *  (x 0,855 ; 1,50 ; 2,185 ; z −0,75) : arrivée du réseau à l'arrière, vanne, boyau du joint tournant à l'avant. */
export const CONDUITE = { y: 0.862, z: -0.75, x0: 0.24, x1: 2.215, r: 0.04, brides: [0.855, 1.5, 2.185], vanne: 1.69 };
export const NEZ = { p: [CONDUITE.x1 + 0.082, CONDUITE.y, CONDUITE.z], d: [1, 0, 0] }; // bout du mamelon avant
export const ARRIVEE = { p: [CONDUITE.x0 - 0.0, CONDUITE.y, CONDUITE.z - 0.055], d: [0, 0, -1] };

/** Boîte « J » : presse-étoupes de son côté arrière et de son côté avant (photos 9 et 10). */
export const BOITE_J = { dy: 0.07 };
export const etoupeJ = (i) => ({ p: [1.8, 0.99 + 0.045 * i, -0.67], d: [-1, 0, 0] });
export const etoupeJAvant = (i) => ({ p: [2.1, 1.12 + 0.05 * i, -0.67], d: [1, 0, 0] });
/** Bobine de la vanne de la conduite ; petite boîte du flanc gauche du réservoir (photo 10). */
export const VANNE = { p: [CONDUITE.vanne, CONDUITE.y + 0.181, CONDUITE.z], d: [0, 1, 0] };
export const COFFRET = { x: 0.16, y: 1.12, z: -0.5, w: 0.2, h: 0.16, e: 0.07 };

/** Extincteur de la cage : axe du corps, et côté du boyau (tourné de 30° pour passer à côté de la patte du réservoir). */
const pe = [-0.15, 0.36, 0.55], ce = Math.cos(Math.PI / 6), se = Math.sin(Math.PI / 6);
/** Point à la distance e de l'axe de l'extincteur, du côté du boyau, à la hauteur h de son pied. */
export const extincteur = (e, h) => [pe[0] - e * ce, pe[1] + h, pe[2] + e * se];
export const EXTINCTEUR = { pied: pe, tour: Math.PI / 6, valve: { p: extincteur(0.022, 0.555), d: [-ce, 0, se] }, buse: { p: extincteur(0.112, 0.26), d: [0, 1, 0] } };
