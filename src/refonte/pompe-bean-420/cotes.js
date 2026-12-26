// Cotes de la pompe Bean 420 (American Manufacturing AL0918B), en pouces. Repère : X le long de la pompe, 0 à l'axe des
// clapets, + vers le carter ; Y vers le haut, 0 sous les pattes ; Z en travers, 0 à l'axe ; arbre d'entrée du côté −Z.

/** Cotes écrites au manuel : figure 7, tableau 8, section 2.0. */
export const COTE = {
  long: 23.219, large: 15, haut: 11.375, refoulement: 8.375,
  arbre: { x: 11.875, y: 8.062, d: 1.125, bout: 8.75, saillie: 2.536, clavette: { w: 0.25, len: 1.812 } },
  fixation: { avant: { x: 5, z: 4.25 }, arriere: { x: 17.687, z: 4.2815 }, filet: 0.5 },
  alesage: 2.25, course: 2.25, maneton: 2.874, crosse: 2.75, axePied: 1, rapport: 3.6,
};
/** Mesures sur les figures 2A, 2B, 3 et 7, à l'échelle que donnent les cotes écrites. */
export const RELEVE = {
  axeCyl: 5.25, pas: 3, vilebrequin: 15.433, avant: -3.86, bille: 15 / 16,
  goujon: { z: [-4.5, -1.5, 1.5, 4.5], y: 1.5, d: 0.5 },
  bloc: { x0: -1.19, x1: 3.63, y0: 3.06, y1: 7.54, z: 5.24 },
  collecteur: { x: 1.455, y0: 6.75, y1: 9.22 }, // colonne haute (figure 3)
  bout: { x: 1.73, y0: 6.57, y1: 9.9, z: 6.25, r: 0.65 }, // blocs de bout du refoulement (figure 7)
  colonne: { r: 1.37, collet: 1.5, y0: 1.26, y1: 1.94 },
  chemise: { x0: 1, x1: 4.3, ro: 1.375 },
  bati: { x0: 3.945, bride: 17.83, x1: 18.43, z: 5.48, haut: 9.75, avantZ: 4.99 },
};
/** Creux entre la jupe du bloc et le bâti (pouces) : jamais éclairé, il ne montre qu'une ligne sombre (photo, page 7). */
export const CREUX = { min: [1.52, 3.3, -4.92], max: [4.38, 7.27, 4.92] };
export const CY = RELEVE.axeCyl, XV = RELEVE.vilebrequin, AR = COTE.arbre;
export const ZC = [-RELEVE.pas, 0, RELEVE.pas];
const entraxe = Math.hypot(XV - AR.x, AR.y - CY);
/** Denture : jamais dessinée ; calculée de l'entraxe mesuré et du rapport écrit (pas diamétral 10). */
export const DENTURE = { pignon: entraxe / (1 + COTE.rapport), roue: (entraxe * COTE.rapport) / (1 + COTE.rapport), z1: 20, z2: 72, largeur: 1 };
export const BIELLE = 5.75;
/** Boîtiers : cercle des vis, angles (degrés, vus de côté), alésage du bâti, épaisseurs. */
export const PALIER = { r: 2.35, angles: [180, 60, -60], trou: 1.98, jeu: 0.06, bride: 0.28 };
export const BOITIER = { r: 1.55, angles: [150, 30, 270], trou: 1.25, joint: 0.04, bride: 0.32 };
/** Face de la bride du boîtier d'entraînement, et bout de son nez, depuis l'axe de la pompe. */
export const FACE_ENTRAINEMENT = RELEVE.bati.z + BOITIER.joint + BOITIER.bride;
export const NEZ = COTE.arbre.bout - COTE.arbre.saillie;
export const rad = (a) => (a * Math.PI) / 180;
/** Calage des trois manetons : celui du milieu au point mort arrière. */
export const CALAGE = [rad(120), 0, rad(-120)];
export const maneton = (a) => [XV + (COTE.course / 2) * Math.cos(a), CY + (COTE.course / 2) * Math.sin(a)];
export const xPied = (a) => { const [x, y] = maneton(a); return x - Math.sqrt(BIELLE ** 2 - (y - CY) ** 2); };
/** Orifices (centre de la face, direction de sortie) : ce que le circuit d'eau branche. */
export const ORIFICES = {
  refoulementArbre: { p: [0, COTE.refoulement, -RELEVE.bout.z], d: [0, 0, -1] },
  refoulementBorgne: { p: [0, COTE.refoulement, RELEVE.bout.z], d: [0, 0, 1] },
  aspiration: { p: [0, RELEVE.colonne.y0, 0], d: [0, -1, 0] },
  arbre: { p: [AR.x, AR.y, -AR.bout], d: [0, 0, -1] },
};
