// Boulon d'ancrage standard TIME 83-52 « ANCHOR BOLT NW/L 5' », refait à neuf d'après la photo de la page du produit (P01)
// et le tableau des cotes (P02). Voir RELEVE.md : publié, relevé en proportion, supposé.
// Repère en millimètres : x le long du boulon, du nez fileté (0) vers la tige du bout ; couché sur le sol.
import { avecPatine, outil } from '../../models/patine-outils.js'; // matière seulement
import { filet, piece, placer, sixPans, tour } from '../_serrage/formes.js';

const MM = 0.001, L = 1524;
const NEZ = { r: 32.5, l: 39 }, FILET = { r: 34, l: 133, spires: 18 }, CORPS = 69.85 / 2;
const PORTEE = { r: 17.5, l: 71 }, BOUT = { r: 13, l: 98 };
const X1 = NEZ.l + FILET.l, X2 = L - PORTEE.l - BOUT.l, X3 = L - BOUT.l;

const M = {
  corps: () => outil('ancrage-corps', 'darkSteel', { color: 0x453c33, roughness: 0.4, metalness: 0.72 }, 'oxide', { fine: 0.03, tint: 0.3, rough: 0.25, cs: 3.2, env: 1.8 }, { arete: 0.0005, eclats: 0, eraflures: 0.5, poussiere: 0.12, crasse: 0.45, f: 5, fond: 0x9b958b, fondMetal: 0.8 }),
  usine: () => outil('ancrage-usine', 'steel', { color: 0xa5a49b, roughness: 0.27 }, 'machined', { fine: 0.018, env: 2.2 }, { arete: 0.0004, eclats: 0, eraflures: 0.3, poussiere: 0.06, crasse: 0.3, f: 9, fond: 0xd0cfc8, fondMetal: 0.95 }),
  clair: () => outil('ancrage-portee', 'steel', { color: 0x9ba09a, roughness: 0.4 }, 'machined', { fine: 0.05, env: 2 }, { arete: 0.0004, eclats: 0, eraflures: 0.6, poussiere: 0.1, crasse: 0.25, f: 11, fond: 0xd6d6d0, fondMetal: 0.9 }),
  sombre: () => outil('ancrage-bout', 'darkSteel', { color: 0x403c37, roughness: 0.38, metalness: 0.8 }, 'oxide', { tint: 0.15 }, { arete: 0.0007, eclats: 0, eraflures: 0.4, poussiere: 0.08, crasse: 0.35, f: 9, fond: 0xa09d96, fondMetal: 0.85 }),
};

/** P01 : le boulon entier, d'un seul repère. */
function P01(api) {
  const six = sixPans(PORTEE.r * 2, PORTEE.l + 6).rotateY(Math.PI / 2);
  const g = piece(
    // Nez lisse chanfreiné et gorge d'entrée du filet.
    [tour([[0, NEZ.r - 5], [0.8, NEZ.r - 4], [5, NEZ.r - 0.4], [6.5, NEZ.r], [NEZ.l - 1, NEZ.r], [NEZ.l + 1, NEZ.r - 1.4], [NEZ.l + 3, NEZ.r - 1.4]], 72), M.usine()],
    [filet(FILET.r, 2.1, FILET.l / FILET.spires, NEZ.l, X1 - 1.5, { seg: 60, parPas: 8, fuite: [5, 0], plat: 0.16 }), M.usine()],
    // Gorge de sortie, puis corps rond et lisse aux arêtes cassées.
    [tour([[X1 - 4, 31.6], [X1 - 0.2, 31.6]], 60), M.usine()],
    [tour([[X1 - 0.6, 31], [X1 - 0.6, CORPS - 1.6], [X1 + 0.9, CORPS], ...[0.2, 0.4, 0.6, 0.8].map((t) => [X1 + (X2 - X1) * t, CORPS]), [X2 - 5, CORPS], [X2 - 2.4, CORPS - 0.6], [X2 - 0.6, CORPS - 2.6], [X2, CORPS - 5]], 80), M.corps()],
    // Portée claire à pans (faces planes et arêtes droites sur la photo), puis bout rond, plus mince et sombre.
    [placer(six, (X2 - 6) * MM, 0, 0), M.clair()],
    [tour([[X3 - 4, BOUT.r], [X3 + 40, BOUT.r], [L - 3, BOUT.r], [L - 0.6, BOUT.r - 1.6], [L, BOUT.r - 3]], 48), M.sombre()],
  );
  g.position.set((-L / 2) * MM, CORPS * MM, 0);
  api.part('1', g, [0, 0.15, 0], { labelAt: [L * 0.42 * MM, CORPS * MM, 0] });
  return { view: { dir: [-0.45, 0.5, 0.74], section: { axis: 'z', pos: 0.5 } } };
}

export default { P01: avecPatine(P01) };
export const refonte = { date: '2026-12-22', sources: 'photo de la page du produit TIME (P01) et tableau des cotes (P02) ; diamètre du corps supposé' };
