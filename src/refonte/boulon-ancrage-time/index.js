// Boulon d'ancrage standard TIME 83-52 « ANCHOR BOLT NW/L 5' », refait à neuf d'après la photo de la page du produit (P01)
// et le tableau des cotes (P02). Voir RELEVE.md : publié, relevé en proportion, supposé.
// Repère en millimètres : x le long du boulon, du nez fileté (0) vers la tige du bout ; couché sur le sol.
import { avecVrai, vrai } from '../_serrage/vrai.js';
import { grille, piece, placer, sixPans, tour } from '../_serrage/formes.js';

const MM = 0.001, L = 1524;
const NEZ = { r: 32.5, l: 39 }, FILET = { r: 33.6, l: 133, spires: 18, h: 1.7 }, CORPS = 69.85 / 2;
const PORTEE = { r: 17.5, l: 71 }, BOUT = { r: 13, l: 98 };
const X1 = NEZ.l + FILET.l, X2 = L - PORTEE.l - BOUT.l, X3 = L - BOUT.l;

// Raccords où la crasse se loge (abscisse et demi-largeur, mm).
const joint = (x, r) => ({ c: [x * MM, 0, 0], r: r * MM, t: 0, k: [1, 0, 0] });
const M = {
  // Acier brut de laminage : calamine brun-noir finement marbrée, traits en long, quelques éraflures.
  corps: () => vrai('ancrage-corps', 'darkSteel', { color: 0x3a312b, roughness: 0.31, metalness: 0.68 }, 'machined', { env: 1.8, rough: 0.02, fine: 0.004, wave: 0.001 }, { f: 36, fil: [0.5, 1, 1], sens: [0.02, 1, 1], brosse: 0.36, grain: 0.012, fg: 1600, marbre: 0.27, couleur2: 0x51463d, mat: 0.24, arete: 0.0008, nu: 0x98938a, nuMetal: 0.85, nuRug: 0.36, rouille: 0.05, raies: 0.12, salete: 0.5, terre: 0x453b31, poussiere: 0.035, lieux: [joint(X1 + 2, 5), joint(X2 - 1, 5)] }),
  usine: () => vrai('ancrage-usine', 'steel', { color: 0xa9a9a2, roughness: 0.3 }, 'machined', { env: 2, rough: 0.02 }, { f: 34, sens: [1, 0.03, 0.03], brosse: 0.34, grain: 0.006, fg: 2200, marbre: 0.2, couleur2: 0x807d72, mat: 0.3, arete: 0.0004, nu: 0xd2d2cc, nuMetal: 0.95, nuRug: 0.28, raies: 0.25, salete: 0.55, terre: 0x3a342c, poussiere: 0.02, lieux: [joint(X1, 4)] }),
  clair: () => vrai('ancrage-portee', 'steel', { color: 0x92958a, roughness: 0.4 }, 'machined', { env: 1.6, rough: 0.02 }, { f: 60, sens: [1, 0.05, 0.05], brosse: 0.75, grain: 0.02, fg: 1400, marbre: 0.38, couleur2: 0x686a60, mat: 0.45, arete: 0.0007, nu: 0xc9cac2, nuMetal: 0.95, nuRug: 0.3, raies: 0.35, salete: 0.6, terre: 0x3b342b, poussiere: 0.02, lieux: [joint(X2, 5), joint(X3, 4)] }),
  sombre: () => vrai('ancrage-bout', 'darkSteel', { color: 0x342f2a, roughness: 0.38, metalness: 0.72 }, 'machined', { env: 1.8, rough: 0.02 }, { f: 60, fil: [0.35, 1, 1], sens: [0.04, 1, 1], brosse: 0.4, grain: 0.014, marbre: 0.5, couleur2: 0x5a5147, mat: 0.3, arete: 0.0007, nu: 0xa09d96, nuMetal: 0.85, raies: 0.25, salete: 0.5, terre: 0x453b31, poussiere: 0.03, lieux: [joint(X3, 4)] }),
};

/** Filet rapporté sur un noyau : une bande enroulée, crêtes et fonds arrondis ; il s'efface aux deux bouts. */
function filetPlat(x0, x1) {
  const { r, h, spires } = FILET, pas = FILET.l / spires, tr = (x1 - x0) / pas - 1, seg = 64, n = Math.round(tr * seg), fond = r - h;
  return grille(Array.from({ length: n + 1 }, (_, i) => {
    const t = i / seg, a = t * Math.PI * 2, x = x0 + pas * (0.5 + t), k = Math.min(1, t / 0.9, (tr - t) / 0.7), c = fond + h * Math.max(0, k);
    const onde = Array.from({ length: 13 }, (_, m) => { const u = -0.5 + m / 12; return [u, fond + (c - fond) * (0.5 + 0.5 * Math.cos(u * Math.PI * 2)) ** 0.8]; });
    return [[-0.5, fond - 0.8], ...onde, [0.5, fond - 0.8]].reverse().map(([u, q]) => [x + u * pas, Math.cos(a) * q, Math.sin(a) * q]);
  }), { crease: 1.2 });
}

/** P01 : le boulon entier, d'un seul repère. */
function P01(api) {
  const six = sixPans(PORTEE.r * 2, PORTEE.l + 6).rotateY(Math.PI / 2);
  const pas = filetPlat(NEZ.l + 0.5, X1 + 0.5); pas.userData.edgeAngle = 180;
  const g = piece(
    // Nez lisse chanfreiné, puis fond du filet.
    [tour([[0, NEZ.r - 5], [0.8, NEZ.r - 4], [5, NEZ.r - 0.4], [6.5, NEZ.r], [NEZ.l - 1, NEZ.r], [NEZ.l, NEZ.r - 0.4], [NEZ.l + 1.2, FILET.r - FILET.h],
      ...[0.25, 0.5, 0.75].map((t) => [NEZ.l + 4 + (FILET.l - 12) * t, FILET.r - FILET.h]), [X1 + 0.6, FILET.r - FILET.h]], 80), M.usine()],
    [pas, M.usine()],
    // Corps rond, au ras du filet (ni gorge ni bague sur la photo), aux arêtes cassées.
    [tour([[X1, 31], [X1, CORPS - 1.5], [X1 + 1.5, CORPS - 0.15], [X1 + 2.2, CORPS], ...[0.2, 0.4, 0.6, 0.8].map((t) => [X1 + (X2 - X1) * t, CORPS]), [X2 - 5, CORPS], [X2 - 2.4, CORPS - 0.6], [X2 - 0.6, CORPS - 2.6], [X2, CORPS - 5]], 96), M.corps()],
    // Portée claire à pans (faces planes et arêtes droites sur la photo), puis bout rond, plus mince et sombre.
    [placer(six, (X2 - 6) * MM, 0, 0), M.clair()],
    [tour([[X3 - 4, BOUT.r], [X3 + 40, BOUT.r], [L - 4.6, BOUT.r], [L - 4.2, BOUT.r - 0.2], [L - 0.5, BOUT.r - 3.6], [L, BOUT.r - 4.2]], 48), M.sombre()],
  );
  g.position.set((-L / 2) * MM, CORPS * MM, 0);
  api.part('1', g, [0, 0.15, 0], { labelAt: [L * 0.42 * MM, CORPS * MM, 0] });
  return { view: { dir: [-0.45, 0.5, 0.74], section: { axis: 'z', pos: 0.5 } } };
}

export default { P01: avecVrai(P01) };
export const refonte = { date: '2026-12-22', sources: 'photo de la page du produit TIME (P01) et tableau des cotes (P02) ; diamètre du corps supposé' };
