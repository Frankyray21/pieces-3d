// Boulon d'ancrage standard TIME 83-52 « ANCHOR BOLT NW/L 5' », refait à neuf d'après la photo de la page du produit (P01)
// et le tableau des cotes (P02). Voir RELEVE.md : publié, relevé en proportion, supposé.
// Repère en millimètres : x le long du boulon, du nez fileté (0) vers la tige du bout ; couché sur le sol.
import { piece } from '../_serrage/formes.js';
import { filet, revolution, sixPansX } from './formes.js';
import { corps, portee, tige, usine } from './matiere.js';

const MM = 0.001, L = 1524;
const NEZ = { r: 32.5, l: 39 }, FILET = { r: 34, l: 133, spires: 18, h: 1.1 }, CORPS = 69.85 / 2;
const PORTEE = { plats: 35, l: 71 }, BOUT = { r: 13, l: 98 };
const X1 = NEZ.l + FILET.l, X2 = L - PORTEE.l - BOUT.l, X3 = L - BOUT.l;
// Logement de la portée dans le bout du corps : le jeu fait un anneau noir autour des pans (photo).
const LOGE = { r: 21.6, l: 12 };

/** P01 : le boulon entier, d'un seul repère. */
function P01(api) {
  const g = piece(
    // Nez lisse chanfreiné, gorge peu profonde à l'entrée du filet.
    [revolution([[0, 0], [0, NEZ.r - 2.6, 0.5], [2.6, NEZ.r, 0.9], [NEZ.l - 1, NEZ.r, 0.8, 0.15], [NEZ.l, NEZ.r - 0.9, 0.5, 0.7], [NEZ.l + 3, NEZ.r - 0.9, 0, 0], [NEZ.l + 3, 0]], 96, { dc: 4 }), usine()],
    // Filet taillé dans la masse : spires serrées, peu profondes, d'un seul tenant.
    [filet({ r: FILET.r, h: FILET.h, pas: FILET.l / FILET.spires, x0: NEZ.l + 2.6, x1: X1 + 0.4, seg: 64 }), usine()],
    // Corps : épaulement cassé, long fût lisse, lèvre arrondie qui se referme sur la portée, logement au fond noir.
    [revolution([[X1, 0], [X1, CORPS - 1.5, 0.3], [X1 + 1.5, CORPS, 1.2], [X2, CORPS, 3.4], [X2, LOGE.r + 1.2, 0.5, 0.2], [X2 - 1.2, LOGE.r, 0.4, 0], [X2 - LOGE.l, LOGE.r, 0.8], [X2 - LOGE.l, 0]], 128, { da: 4, dc: 5 }), corps()],
    // Portée claire à six pans, puis tige ronde plus mince et sombre.
    [sixPansX({ plats: PORTEE.plats, x0: X2 - LOGE.l + 0.1, x1: X3 }), portee()],
    [revolution([[X3 - 4, 0], [X3 - 4, BOUT.r], [L - 3.2, BOUT.r, 1.2], [L, BOUT.r - 3.2, 0.6], [L, 0]], 64), tige()],
  );
  g.position.set((-L / 2) * MM, CORPS * MM, 0);
  api.part('1', g, [0, 0.15, 0], { labelAt: [L * 0.42 * MM, CORPS * MM, 0] });
  return { view: { dir: [-0.45, 0.5, 0.74], section: { axis: 'z', pos: 0.5 } } };
}

export default { P01 };
export const refonte = { date: '2026-12-26', sources: 'photo de la page du produit TIME (P01) et tableau des cotes (P02) ; diamètre du corps supposé' };
