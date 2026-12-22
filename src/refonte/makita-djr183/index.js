// Scie alternative sans fil Makita DJR183Z (18 V LXT, outil seul), refaite à neuf par Opus 5.6 d'après les deux images
// du produit (photo de trois quarts et vue de côté). Demande de François gardée : le nom de la marque n'est pas écrit.
//   scie.js : l'outil (P01) ; sciage.js : 2 × 4 scié à l'horizontale (P02) ; decoupe.js + plan.js : découpe libre (P03).
import { P01 } from './scie.js';
import { P02, STEPS } from './sciage.js';
import { P03 } from './decoupe.js';

export { STEPS };
export const refonte = { date: '2026-12-22', sources: 'Photo de trois quarts et vue de côté du produit ; longueur, course et cadence publiées par Makita' };
export default { P01, P02, P03 };
