// P031 — Installation du moteur CAT C4.4, section A 628-2439-A (manuel 2011076, pages 6 et 7 ; feuilles P031, P032).
// Repère : REPÈRE DU PORTEUR (dim.js) : origine au sol sous l'axe d'articulation, x vers l'avant (côté foreuse),
// y vers le haut, z vers la droite. Posé à l'identité par P029 (et, par lui, par la ligne 2 de P028).
// Implantation reprise du bloc « 2 » de P028 (moteur sous le capot AR.capot, entre la cabine et l'articulation) :
// volant et carter de volant SAE 3 vers l'avant (pompe d'avancement, section B / P051), ventilateur et radiateur
// vers la cabine. Le moteur se construit dans un repère moteur (« E ») : x = 0 sur la face du carter de volant,
// +x vers le ventilateur, y = 0 sur l'axe du vilebrequin, +z du côté échappement / turbo (gauche de la machine) ;
// e2m() le ramène au repère du porteur (face SAE à x = −1,44 m, vilebrequin à y = 1,38 m).
// Encombrement du moteur ≈ 0,85 (x, de −2,29 à −1,44, moyeu de ventilateur compris) × 0,84 (y, de 1,08 à 1,92) × 0,66 m
// (z). Le ventilateur et le refroidisseur d'air de suralimentation sont au radiateur (P039, ligne 14) ; orifices du
// moteur exportés dans MOT (sortie du compresseur, entrée d'admission, thermostat, pompe à eau, gazole).
// Cotes : C4.4 (4 cylindres en ligne, alésage 105 mm, course 127 mm, entraxe des cylindres ≈ 135 mm) d'après les
// données du constructeur, carter de volant SAE 3 (bride Ø 451 mm, perçage Ø 428,6 mm) et volant SAE 10 (dessin
// P051) ; visserie d'après la liste (M12 × 40, 5/8 × 3-1/2, 3/4 × 4-1/2) ; supports avant CAT 3054, consoles
// arrière et plots d'après les coupes A-A, C-C et les détails B, D, E (échelle du dessin) ; disposition des
// accessoires (pompe d'injection, filtre à gazole jaune « CAT », boîtier électronique, colonne d'admission au bout
// volant côté droit, turbo et coude enveloppé côté gauche) d'après les photos ph04, ph26 et ph33. Le reste est estimé.
import * as THREE from 'three';
import { sousOu, slab, rrect, rect, arc, tole, toleXZ, bande, decal } from '../outils.js';
import { AR } from './P028.js';
import { ESSIEU_AR, ROUE } from '../dim.js';
import { flexible } from '../cassette/souple.js';

const IN = 0.0254;
const I = (v) => v * IN;

// Implantation du moteur dans le repère du porteur.
export const MOT = {
  XS: -1.44, // face arrière du carter de volant SAE 3 (côté pompe)
  YC: 1.38, // axe du vilebrequin
  sae: { outR: 0.2255, boltR: 0.2143 }, // SAE 3 : bride Ø 451 mm, 12 trous sur Ø 428,6 mm
};
/** Point du repère moteur → repère du porteur. */
export const e2m = ([x, y, z]) => [MOT.XS - x, MOT.YC + y, -z];
// Orifices utiles aux autres assemblages (repère du porteur).
MOT.turbOut = e2m([0.375, 0.335, 0.3]); // sortie de turbine (bride verticale, vers le haut)
MOT.compIn = e2m([0.13, 0.25, 0.3]); // entrée du compresseur (vers l'avant de la machine)
MOT.fuelIn = e2m([0.45, 0.2, -0.27]); // entrée de gazole sur la tête de filtre (côté droit)
MOT.fuelRet = e2m([0.66, 0.43, -0.17]); // retour de gazole au-dessus de la culasse
MOT.filtre = e2m([0.45, 0.165, -0.215]); // dessous de la tête de filtre à gazole (cartouche vers le bas)
MOT.ventil = e2m([0.85, 0.18, 0]); // face du moyeu du ventilateur (ventilateur : P039)
MOT.cacOut = e2m([0.34, 0.36, 0.4]); // sortie du compresseur vers le refroidisseur d'air (bout de l'embout, vers −x)
MOT.cacIn = e2m([0.16, 0.53, -0.195]); // entrée du collecteur d'admission (embout vertical, vers +y)
MOT.thermo = e2m([0.79, 0.48, 0]); // sortie du boîtier de thermostat (embout vers −x, vers le radiateur)
MOT.pompeEau = e2m([0.7, 0.12, -0.15]); // entrée de la pompe à eau (embout vers +z)

/** Enveloppe des objets construits dans le repère moteur pour les poser dans le repère du porteur. */
export function enMoteur(S, ...objs) {
  const g = S.group(...objs);
  g.position.set(MOT.XS, MOT.YC, 0);
  g.rotation.y = Math.PI;
  return S.group(g);
}

/** Moteur CAT C4.4 complet (repère moteur), en quelques maillages fusionnés par matière. */
export function moteurC44(api) {
  const { S } = api;
  const { box, cyl, lathe, at, group, merged, extrude, tube } = S;
  const bx = (x0, x1, y0, y1, z0, z1, mat, r = 0) => box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), mat,
    { r, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] });
  // Extrusion selon x d'un contour [[z, y], ...] entre x0 et x1.
  const slabX = (pts, x0, x1, mat, holes = []) => {
    const m = extrude(pts.map(([z, y]) => [-z, y]), x1 - x0, mat, { holes: holes.map(([z, y, r]) => [-z, y, r]) });
    m.rotation.y = Math.PI / 2;
    m.position.x = (x0 + x1) / 2;
    return m;
  };
  const yel = [], iron = [], alu = [], blk = [], stl = [], dark = [], rub = [], wht = [];
  const J = 'safety';
  const cylX = [0.205, 0.34, 0.475, 0.61];

  // Carter de volant SAE 3 (fonte peinte) : bride ronde, cloche nervurée, semelle vers le carter d'huile.
  yel.push(lathe([[0.1, 0], [MOT.sae.outR, 0], [MOT.sae.outR, 0.02], [0.214, 0.028], [0.205, 0.08], [0.195, 0.13], [0.1, 0.13]], J, { axis: 'x', seg: 48 }));
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    const g = group(bx(0.026, 0.13, -0.006, 0.006, 0, 0.035, J));
    g.children[0].position.z = 0.205;
    g.rotation.x = a;
    yel.push(g);
  }
  yel.push(bx(0.02, 0.13, -0.235, -0.12, -0.16, 0.16, J, 0.012));
  // Bossage du démarreur (côté échappement, en bas) et bossages des consoles arrière.
  yel.push(at(cyl(0.062, 0.05, J, { axis: 'x', seg: 28 }), [0.045, -0.1, 0.2]));
  for (const s of [-1, 1]) yel.push(bx(0.02, 0.11, -0.07, 0.07, s * 0.19, s * 0.225, J, 0.008));
  // Bloc-cylindres : chemise d'eau, bossages des cylindres, nervures, bouchons de dessablage, rail du carter.
  yel.push(bx(0.13, 0.7, -0.11, 0.33, -0.16, 0.16, J, 0.012));
  yel.push(bx(0.14, 0.69, 0.1, 0.325, -0.162, 0.162, J, 0.008));
  for (const x of cylX) for (const s of [-1, 1]) yel.push(at(cyl(0.03, 0.21, J, { seg: 20 }), [x, 0.215, s * 0.13]));
  for (const x of [0.14, 0.272, 0.407, 0.542, 0.68]) for (const s of [-1, 1]) yel.push(bx(x - 0.007, x + 0.007, -0.1, 0.1, s * 0.16 - 0.012, s * 0.16 + 0.014, J, 0.003));
  for (const x of [0.27, 0.54]) for (const s of [-1, 1]) stl.push(at(cyl(0.017, 0.004, 'steel', { axis: 'z', seg: 16 }), [x, 0.2, s * 0.188]));
  yel.push(bx(0.135, 0.695, -0.122, -0.108, -0.17, 0.17, J, 0.003));
  // Carter d'huile : partie plate sur toute la longueur, puisard profond côté ventilateur, bouchon de vidange.
  yel.push(bx(0.14, 0.69, -0.17, -0.122, -0.16, 0.16, J, 0.012));
  yel.push(bx(0.4, 0.68, -0.3, -0.16, -0.145, 0.145, J, 0.02));
  for (let i = 0; i < 12; i++) for (const s of [-1, 1]) stl.push(at(cyl(0.005, 0.005, 'steel', { seg: 6 }), [0.16 + i * 0.047, -0.128, s * 0.165]));
  stl.push(at(S.nut(0.022, 0.012, 'steel'), [0.6, -0.306, 0.06]));
  // Culasse, joint, cache-culbuteurs nervuré (jaune), vis, bouchon de remplissage noir.
  yel.push(bx(0.15, 0.69, 0.33, 0.45, -0.155, 0.155, J, 0.008));
  dark.push(bx(0.145, 0.695, 0.327, 0.333, -0.16, 0.16, 'darkSteel'));
  yel.push(bx(0.17, 0.67, 0.45, 0.535, -0.122, 0.122, J, 0.025));
  yel.push(bx(0.165, 0.675, 0.45, 0.462, -0.128, 0.128, J, 0.004));
  for (const z of [-0.07, 0, 0.07]) yel.push(bx(0.2, 0.64, 0.53, 0.542, z - 0.006, z + 0.006, J, 0.003));
  for (const x of [0.26, 0.42, 0.58]) {
    rub.push(at(cyl(0.016, 0.01, 'rubber', { seg: 14 }), [x, 0.54, -0.035]));
    stl.push(at(S.nut(0.015, 0.01, 'steel'), [x, 0.55, -0.035]));
  }
  blk.push(lathe([[0, 0], [0.032, 0], [0.033, 0.006], [0.03, 0.026], [0, 0.028]], 'black', { seg: 24, pos: [0.22, 0.535, 0.05] }));
  blk.push(bx(0.205, 0.235, 0.56, 0.572, 0.044, 0.056, 'black', 0.004));
  // Carter de distribution (face avant du moteur) et ses vis.
  const tcase = [[-0.185, -0.16], [-0.185, 0.17], [-0.155, 0.21], [-0.155, 0.31], [-0.12, 0.38], [0.12, 0.38], [0.185, 0.27], [0.185, -0.16], [0.1, -0.21], [-0.1, -0.21]];
  yel.push(slabX(tcase, 0.7, 0.745, J));
  tcase.forEach(([z0, y0], i) => {
    const [z1, y1] = tcase[(i + 1) % tcase.length];
    stl.push(at(S.bolt(0.008, 0.01, 'steel', { axis: 'x' }), [0.751, ((y0 + y1) / 2) * 0.93, ((z0 + z1) / 2) * 0.93]));
  });
  // Amortisseur et poulie de vilebrequin (gorges poly-V).
  const gorges = (r, x0, n, w = 0.0055) => {
    const p = [];
    for (let k = 0; k < n; k++) { const x = x0 + k * w; p.push([r, x], [r - 0.004, x + w * 0.5]); }
    p.push([r, x0 + n * w]);
    return p;
  };
  dark.push(lathe([[0, 0.745], [0.045, 0.745], [0.045, 0.75], [0.1, 0.75], [0.1, 0.772], [0.092, 0.775], ...gorges(0.092, 0.775, 6), [0.092, 0.812], [0.05, 0.815], [0, 0.815]], 'darkSteel', { axis: 'x', seg: 40 }));
  stl.push(at(S.bolt(0.018, 0.01, 'steel', { axis: 'x' }), [0.822, 0, 0]));
  // Pompe à eau, moyeu et poulie du ventilateur ; boîtier de thermostat et piquage de sortie vers le radiateur.
  const WP = { y: 0.18, z: 0 };
  yel.push(lathe([[0, 0.745], [0.06, 0.745], [0.06, 0.765], [0.035, 0.775], [0, 0.775]], J, { axis: 'x', seg: 28, pos: [0, WP.y, WP.z] }));
  dark.push(lathe([[0.02, 0.775], [0.07, 0.775], ...gorges(0.07, 0.779, 6), [0.07, 0.815], [0.04, 0.818], [0.04, 0.84], [0.02, 0.84]], 'darkSteel', { axis: 'x', seg: 32, pos: [0, WP.y, WP.z] }));
  yel.push(bx(0.66, 0.74, 0.43, 0.5, -0.04, 0.05, J, 0.012));
  yel.push(lathe([[0.022, 0.0], [0.026, 0.0], [0.026, 0.06], [0.029, 0.064], [0.026, 0.068], [0.026, 0.08], [0.022, 0.08]], J, { axis: 'x', seg: 20, pos: [0.71, 0.48, 0.0] }));
  // Moyeu-entretoise du ventilateur (le ventilateur lui-même est la ligne 24 du radiateur, P039) ; entrée d'eau de la
  // pompe (piquage vers la droite).
  dark.push(lathe([[0.02, 0.84], [0.055, 0.84], [0.055, 0.85], [0.02, 0.85]], 'darkSteel', { axis: 'x', seg: 28, pos: [0, WP.y, WP.z] }));
  yel.push(at(cyl(0.03, 0.05, J, { axis: 'z', seg: 20 }), [0.7, 0.12, -0.09]));
  yel.push(lathe([[0.022, 0], [0.026, 0], [0.026, 0.035], [0.029, 0.039], [0.026, 0.043], [0.026, 0.06], [0.022, 0.06]], J, { axis: '-z', seg: 20, pos: [0.7, 0.12, -0.09] }));
  // Tendeur de courroie (l'alternateur, sa chaise et les courroies sont l'installation 626-9709, P067).
  const TN = { y: 0.06, z: -0.13 };
  yel.push(bx(0.72, 0.745, 0.03, 0.1, -0.15, -0.1, J, 0.006));
  dark.push(lathe([[0.01, 0.775], [0.03, 0.775], [0.032, 0.778], [0.032, 0.81], [0.03, 0.813], [0.01, 0.813]], 'darkSteel', { axis: 'x', seg: 24, pos: [0, TN.y, TN.z] }));
  // Collecteur d'échappement (fonte, côté gauche) : quatre pipes, bride vers la turbine.
  iron.push(cyl(0.033, 0.46, 'castIron', { axis: 'x', seg: 20, pos: [0.41, 0.385, 0.2] }));
  for (const x of cylX) iron.push(bx(x - 0.026, x + 0.026, 0.355, 0.415, 0.155, 0.205, 'castIron', 0.008));
  iron.push(tube([[0.375, 0.37, 0.215], [0.375, 0.33, 0.25], [0.375, 0.3, 0.262]], 0.032, 'castIron', { seg: 10, radial: 16 }));
  // Turbocompresseur (axe selon x) : volute de turbine en fonte, corps de paliers, volute de compresseur en alu,
  // entrée axiale vers l'avant de la machine, sortie de turbine vers le haut, soupape de décharge.
  const TB = { y: 0.25, z: 0.3 };
  iron.push(lathe([[0, 0.33], [0.07, 0.33], [0.076, 0.345], [0.076, 0.395], [0.058, 0.42], [0, 0.42]], 'castIron', { axis: 'x', seg: 28, pos: [0, TB.y, TB.z] }));
  iron.push(at(S.torus(0.06, 0.022, 'castIron', { axis: 'x' }), [0.37, TB.y, TB.z]));
  iron.push(cyl(0.034, 0.07, 'castIron', { seg: 20, pos: [0.375, 0.3, TB.z] }));
  iron.push(lathe([[0.028, 0], [0.05, 0], [0.05, 0.01], [0.028, 0.01]], 'castIron', { seg: 24, pos: [0.375, 0.325, TB.z] }));
  stl.push(cyl(0.034, 0.07, 'steel', { axis: 'x', seg: 20, pos: [0.295, TB.y, TB.z] }));
  alu.push(lathe([[0, 0.18], [0.05, 0.18], [0.074, 0.195], [0.082, 0.225], [0.076, 0.252], [0.04, 0.262], [0, 0.262]], 'castAlu', { axis: 'x', seg: 28, pos: [0, TB.y, TB.z] }));
  alu.push(lathe([[0.03, 0.13], [0.04, 0.13], [0.04, 0.142], [0.043, 0.146], [0.04, 0.15], [0.045, 0.182], [0.03, 0.182]], 'castAlu', { axis: 'x', seg: 24, pos: [0, TB.y, TB.z] }));
  // Sortie du compresseur : coude alu vers le refroidisseur d'air du radiateur (P039), bourrelet de durite.
  alu.push(tube([[0.225, TB.y + 0.06, TB.z + 0.04], [0.24, 0.35, 0.385], [0.34, 0.36, 0.4]], 0.026, 'castAlu', { seg: 12, radial: 16 }));
  alu.push(at(S.torus(0.026, 0.003, 'castAlu', { axis: 'x' }), [0.325, 0.36, 0.4]));
  stl.push(at(cyl(0.026, 0.045, 'steel', { axis: 'z', seg: 18 }), [0.3, 0.17, 0.39]));
  stl.push(S.rod([0.3, 0.17, 0.37], [0.36, 0.2, 0.36], 0.0025, 'steel', 6));
  stl.push(tube([[0.24, 0.2, 0.34], [0.26, 0.17, 0.37], [0.29, 0.17, 0.37]], 0.003, 'steel', { seg: 12, radial: 6 }));
  // Collecteur d'admission (fonte, côté droit, le long de la culasse) et sa colonne d'entrée montante au bout volant,
  // où arrive le tuyau noir du refroidisseur d'air (P039, photo ph04).
  yel.push(bx(0.17, 0.67, 0.35, 0.43, -0.2, -0.155, J, 0.015));
  for (const x of cylX) yel.push(bx(x - 0.03, x + 0.03, 0.36, 0.42, -0.165, -0.15, J, 0.006));
  yel.push(at(cyl(0.034, 0.08, J, { seg: 24 }), [0.16, 0.44, -0.195]));
  yel.push(lathe([[0.03, 0], [0.034, 0], [0.034, 0.03], [0.037, 0.034], [0.034, 0.038], [0.034, 0.05], [0.03, 0.05]], J, { seg: 24, pos: [0.16, 0.48, -0.195] }));
  // Pompe d'injection rotative (côté droit, au milieu du bloc, en arrière de l'alternateur de P067), tuyaux haute
  // pression vers la culasse.
  yel.push(lathe([[0, 0.355], [0.05, 0.355], [0.056, 0.375], [0.056, 0.515], [0.07, 0.525], [0.07, 0.535], [0, 0.535]], J, { axis: 'x', seg: 28, pos: [0, 0.1, -0.215] }));
  yel.push(bx(0.375, 0.475, 0.1, 0.145, -0.25, -0.18, J, 0.01));
  blk.push(at(cyl(0.017, 0.05, 'black', { axis: 'z', seg: 14 }), [0.415, 0.12, -0.27]));
  for (let k = 0; k < 4; k++) {
    const x = cylX[k];
    stl.push(tube([[0.37, 0.115 + k * 0.008, -0.255], ...(k < 3 ? [[[0.28, 0.35, 0.5][k], 0.26, -0.21], [x, 0.29, -0.2]] : [[0.5, 0.2, -0.178], [0.54, 0.29, -0.156]]), [x, 0.325, -0.158]], 0.0035, 'steel', { seg: 18, radial: 6 }));
  }
  // Tête de filtre à gazole (côté droit) avec pompe d'amorçage ; la cartouche est P033 (repère 12).
  yel.push(bx(0.41, 0.49, 0.165, 0.235, -0.255, -0.175, J, 0.01));
  yel.push(bx(0.43, 0.47, 0.17, 0.23, -0.175, -0.155, J, 0.006));
  blk.push(at(cyl(0.02, 0.03, 'black', { seg: 16 }), [0.45, 0.25, -0.215]));
  stl.push(at(S.fitting(0.012, 0.03, 'brass', { axis: '-z' }), [0.45, 0.2, -0.255]));
  // Embout de retour de gazole (cannelé) sur le flanc droit de la culasse.
  stl.push(at(cyl(0.009, 0.05, 'brass', { axis: 'z', seg: 12 }), [0.66, 0.43, -0.18]));
  stl.push(tube([[0.43, 0.19, -0.26], [0.42, 0.16, -0.26], [0.4, 0.145, -0.245]], 0.005, 'steel', { seg: 16, radial: 6 }));
  // Boîtier électronique (noir, ailettes, connecteur) sur le flanc droit du bloc (photo ph04).
  blk.push(bx(0.14, 0.33, 0.02, 0.2, -0.205, -0.18, 'black', 0.006));
  for (let k = 0; k < 6; k++) blk.push(bx(0.15, 0.32, 0.03 + k * 0.03, 0.036 + k * 0.03, -0.212, -0.205, 'black'));
  blk.push(bx(0.2, 0.26, 0.2, 0.23, -0.21, -0.185, 'black', 0.004));
  rub.push(S.cable([[0.23, 0.23, -0.2], [0.3, 0.25, -0.215], [0.37, 0.18, -0.25], [0.41, 0.15, -0.255]], 0.006));
  // Filtre à huile (cartouche blanche) et sa tête, côté droit, au bas du bloc.
  yel.push(bx(0.27, 0.35, -0.02, 0.04, -0.205, -0.16, J, 0.008));
  wht.push(lathe([[0, -0.21], [0.045, -0.21], [0.05, -0.2], [0.05, -0.04], [0.046, -0.03], [0, -0.03]], 'white', { seg: 24, pos: [0.31, 0, -0.245] }));
  dark.push(lathe([[0, -0.03], [0.04, -0.03], [0.04, -0.02], [0, -0.02]], 'darkSteel', { seg: 20, pos: [0.31, 0, -0.245] }));
  // Démarreur (côté gauche, au carter de volant) : nez, moteur, solénoïde, bornes, câble rouge.
  blk.push(cyl(0.05, 0.19, 'black', { axis: 'x', seg: 24, pos: [0.165, -0.1, 0.2] }));
  blk.push(cyl(0.028, 0.12, 'black', { axis: 'x', seg: 18, pos: [0.16, -0.035, 0.2] }));
  // (bornes écartées du support moteur avant, plaque à x = 0,11 du repère moteur)
  for (const x of [0.15, 0.2]) stl.push(at(cyl(0.005, 0.02, 'copper', { axis: 'z', seg: 8 }), [x, -0.035, 0.232]));
  // (liaison courte du contacteur au moteur du démarreur, sur la deuxième borne ; la première reçoit le câble de P079)
  const cableDem = S.cable([[0.2, -0.035, 0.243], [0.212, -0.04, 0.262], [0.222, -0.066, 0.264], [0.222, -0.086, 0.246]], 0.0055);
  // Jauge d'huile (tube, poignée jaune), anneaux de levage, reniflard, plaque signalétique.
  stl.push(tube([[0.545, -0.12, -0.165], [0.548, 0.15, -0.2], [0.55, 0.36, -0.235]], 0.005, 'steel', { seg: 24, radial: 8 }));
  yel.push(at(S.torus(0.014, 0.004, 'yellow', { axis: 'z' }), [0.55, 0.38, -0.235]));
  for (const [x, z] of [[0.68, 0.12], [0.16, -0.12]]) {
    const anneau = extrude([[-0.03, 0], [0.03, 0], [0.025, 0.06], [0, 0.075], [-0.025, 0.06]], 0.012, J, { holes: [[0, 0.05, 0.014]] });
    anneau.rotation.y = Math.PI / 2;
    anneau.position.set(x, 0.45, z);
    yel.push(anneau);
  }
  // (reniflard : durite basse pression, enfilée sur l'embout du flanc du couvre-culasse et serrée par un collier à vis ; bout bas
  //  coupé droit, ouvert à l'air sous le carter, à côté du démarreur)
  const reniflard = flexible(S, [[0.32, 0.496, 0.128], [0.32, 0.496, 0.17], [0.314, 0.45, 0.228], [0.306, 0.3, 0.238], [0.307, 0.1, 0.228], [0.31, -0.05, 0.215], [0.31, -0.2, 0.206], [0.31, -0.25, 0.204]], 0.009, { cle: 'P031 reniflard' });
  reniflard.remove(...reniflard.children.filter((c) => c.userData.isTubeEnds));
  stl.push(at(lathe([[0, 0], [0.0135, 0], [0.0135, 0.007], [0.0085, 0.008], [0.0085, 0.022], [0, 0.022]], 'steel', { axis: 'z', seg: 20 }), [0.32, 0.496, 0.121]),
    at(S.ring(0.0115, 0.0088, 0.009, 'zinc', { axis: 'z', seg: 20 }), [0.32, 0.496, 0.14]), at(S.nut(0.007, 0.012, 'zinc', { axis: 'x' }), [0.32, 0.5095, 0.14]));
  const plaque = at(S.nameplate(0.1, 0.045), [0.42, 0.5, -0.123]);
  plaque.rotation.y = Math.PI;
  // Bossages des supports avant (CAT 3054) sur les flancs du bloc.
  for (const s of [-1, 1]) yel.push(bx(0.56, 0.68, -0.1, 0.06, s * 0.16, s * 0.18, J, 0.006));

  const g = group(
    merged(yel, J), merged(iron, 'castIron'), merged(alu, 'castAlu'), merged(blk, 'black'), merged(stl, 'steel'),
    merged(dark, 'darkSteel'), merged(rub, 'rubber'), merged(wht, 'white'), cableDem, reniflard, plaque,
  );
  return enMoteur(S, g);
}

export default function P031(api) {
  const { S } = api;
  const { at, group, box, cyl, extrude, merged } = S;
  const E = (...o) => enMoteur(S, ...o);

  // 1 — moteur CAT C4.4 (1013316).
  api.part('1', moteurC44(api), [0, 0, 0], { labelAt: e2m([0.42, 0.56, 0]) });

  // 2 — circuit de carburant (626-9361, P033), dans le repère du porteur.
  api.part('2', group(sousOu(api, 'P033', () => group(
    S.hose([MOT.fuelIn, [MOT.fuelIn[0] + 0.1, MOT.fuelIn[1] - 0.2, 0.5], [-2.4, 1.5, 0.66]], 0.012),
  ))), [0, 0.1, 0.55]);

  // 3 / 4 — supports avant CAT 3054 gauche et droit : platine boulonnée au flanc du bloc, deux goussets en
  // biais vers l'extérieur et le bas (coupe A-A), semelle posée sur le plot (détail B). Repère moteur.
  const YP = -0.37; // dessus de la semelle des supports avant (repère moteur) ; plot dessous
  const ZP = 0.3; // entraxe des plots avant (repère moteur, de part et d'autre)
  const support = (s) => {
    const p = [];
    p.push(box(0.12, 0.17, 0.014, 'safety', { r: 0.003, pos: [0.62, -0.02, s * 0.187] }));
    for (const x of [0.575, 0.665]) {
      const gs = extrude([[0.194, 0.05], [0.194, -0.1], [ZP - 0.05, YP + 0.012], [ZP + 0.05, YP + 0.012], [0.235, 0.05]], 0.012, 'safety');
      gs.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
      gs.position.x = x;
      p.push(gs);
    }
    p.push(box(0.13, 0.016, 0.12, 'safety', { r: 0.003, pos: [0.62, YP + 0.008, s * ZP] }));
    return E(group(...p));
  };
  // Les goussets sont extrudés dans le plan (z, y) : le signe s est porté par la rotation autour de y.
  api.part('3', support(1), [0, 0, -0.3]);
  api.part('4', support(-1), [0, 0, 0.3]);

  // 5 — consoles arrière (628-2651) : âme boulonnée au flanc du carter de volant, bras vers l'extérieur,
  // semelle percée posée sur le plot 20 (coupe C-C, détails D et E).
  const YR = -0.1, ZR = 0.34; // dessus de la semelle des consoles arrière (repère moteur)
  for (const s of [1, -1]) {
    const c = group(
      box(0.1, 0.16, 0.016, 'red', { r: 0.003, pos: [0.065, 0.0, s * 0.233] }),
      box(0.1, 0.02, ZR + 0.065 - 0.241, 'red', { r: 0.003, pos: [0.065, YR - 0.01, s * (ZR + 0.065 + 0.241) / 2] }),
      box(0.012, 0.09, 0.12, 'red', { pos: [0.021, YR + 0.045, s * 0.3] }),
      box(0.012, 0.09, 0.12, 'red', { pos: [0.109, YR + 0.045, s * 0.3] }),
    );
    api.part('5', E(c), [0.25, 0, s * -0.3]);
  }

  // 6 — plots caoutchouc avant (1003754) sous les semelles ; 7 — vis 5/8 × 3-1/2 ; 12 — rondelles 5/8 (sous la tête
  // et sous le plot) ; 11 — rondelles 3/4 sous la tôle du châssis ; 9 — écrous 5/8.
  const hP = 0.045;
  for (const s of [1, -1]) {
    const p = [0.62, YP, s * ZP];
    api.part('6', E(group(
      at(cyl(0.05, 0.006, 'steel', { seg: 28 }), [p[0], YP - 0.003, p[2]]),
      at(cyl(0.046, hP - 0.012, 'rubber', { seg: 28 }), [p[0], YP - hP / 2, p[2]]),
      at(cyl(0.05, 0.006, 'steel', { seg: 28 }), [p[0], YP - hP + 0.003, p[2]]),
    )), [0, -0.12, s * -0.12]);
    api.part('12', E(at(S.washer(I(0.66), I(0.34), I(0.12), 'zinc'), [p[0], YP + 0.016 + I(0.06), p[2]])), [0, 0.12, 0]);
    api.part('7', E(S.bolt(I(0.625), I(3.5), 'zinc', { pos: [p[0], YP + 0.016 + I(0.12), p[2]] })), [0, 0.25, 0]);
    api.part('12', E(at(S.washer(I(0.66), I(0.34), I(0.12), 'zinc'), [p[0], YP - hP - I(0.06), p[2]])), [0, -0.18, 0]);
    // tôle du châssis (≈ 12 mm, hors liste) entre la rondelle 12 et la rondelle 11
    api.part('11', E(at(S.washer(I(0.8), I(0.41), I(0.15), 'zinc'), [p[0], YP - hP - I(0.12) - 0.012 - I(0.075), p[2]])), [0, -0.25, 0]);
    api.part('9', E(S.nut(I(0.9375), I(0.6), 'zinc', { pos: [p[0], YP - hP - I(0.12) - 0.012 - I(0.15) - I(0.3), p[2]] })), [0, -0.32, 0]);
  }

  // 8 — vis M12 × 40 (×16) et 10 — rondelles 1/2 (×16) : 4 par support avant (flanc du bloc), 4 par console
  // arrière (flanc du carter de volant), têtes vers l'extérieur.
  for (const s of [1, -1]) {
    const pts = [];
    for (const dx of [-0.035, 0.035]) for (const dy of [-0.06, 0.03]) pts.push([0.62 + dx, -0.02 + dy, s * 0.194]);
    for (const dx of [-0.03, 0.03]) for (const dy of [-0.05, 0.05]) pts.push([0.065 + dx, dy, s * 0.241]);
    for (const q of pts) {
      api.part('10', E(at(S.washer(0.0125, 0.0066, 0.0025, 'zinc', { axis: 'z' }), [q[0], q[1], q[2] + s * 0.00125])), [0, 0, -s * 0.06]);
      const b = S.bolt(0.012, 0.04, 'zinc', { axis: s > 0 ? 'z' : '-z', pos: [q[0], q[1], q[2] + s * 0.0025] });
      api.part('8', E(b), [0, 0, -s * 0.12]);
    }
  }

  // 20 — plots caoutchouc arrière (1013339) sous les semelles des consoles ; 22 — vis 3/4 × 4-1/2 ; 13 — rondelles
  // larges (sous la tête et sous l'écrou) ; 21 — rondelles larges Ø 4,25 po sous la console du châssis ; 23 — écrous.
  for (const s of [1, -1]) {
    const x = 0.065, z = s * ZR, yb = YR - 0.02; // dessous de la semelle
    api.part('20', E(group(
      at(cyl(0.055, 0.04, 'rubber', { seg: 28 }), [x, yb - 0.02, z]),
      at(cyl(0.035, 0.03, 'rubber', { seg: 24 }), [x, yb - 0.065, z]),
      at(cyl(0.016, 0.075, 'steel', { seg: 16 }), [x, yb - 0.04, z]),
    )), [0, -0.1, s * -0.1]);
    api.part('13', E(at(S.washer(I(1.25), I(0.41), I(0.1), 'zinc'), [x, YR + I(0.05), z])), [0, 0.12, 0]);
    api.part('22', E(S.bolt(I(0.75), I(4.5), 'zinc', { pos: [x, YR + I(0.1), z] })), [0, 0.25, 0]);
    // console du châssis (hors liste) de yb − 0,04 à yb − 0,052 ; rondelle Ø 4,25 po dessous, puis rondelle large, écrou.
    // (posée sur la tôle du cadre, dont le dessus est à yb − 0,08)
    api.part('21', E(at(S.washer(I(2.125), I(0.41), I(0.12), 'zinc'), [x, yb - 0.08 + I(0.062), z])), [0, -0.18, 0]);
    api.part('13', E(at(S.washer(I(1.25), I(0.41), I(0.1), 'zinc'), [x, yb - 0.08 - I(0.12) - I(0.05), z])), [0, -0.24, 0]);
    api.part('23', E(S.nut(I(1.125), I(0.7), 'zinc', { pos: [x, yb - 0.08 - I(0.22) - I(0.35), z] })), [0, -0.3, 0]);
  }

  // 14 — installation du radiateur (628-0510, P039) ; forme de secours : faisceau noir derrière le ventilateur et
  // vase d'expansion qui dépasse du capot (bloc 2 de P028).
  const { capot } = AR;
  api.part('14', group(sousOu(api, 'P039', () => group(
    box(0.1, 0.62, 0.7, 'blackCast', { pos: [capot.x0 + 0.2, 1.55, 0] }),
    box(0.7, 0.15, 0.56, 'blackCast', { r: 0.015, pos: [-1.9, capot.haut + 0.085, 0] }),
    at(cyl(0.035, 0.03, 'brass', { axis: 'y' }), [-2.05, capot.haut + 0.17, -0.12]),
  ))), [-0.5, 0.2, 0]);

  // 15 — capots et garde-boue (628-2646, P047) ; forme de secours : tôles du bloc 2 de P028.
  api.part('15', group(sousOu(api, 'P047', () => capotsSecours(api))), [0, 1.3, 0]);

  // 28 — pédales (628-2713, P049), au plancher de la cabine (repère du porteur).
  // Pédales tournées d'un quart de tour (bouts vers −z) : l'opérateur, assis à droite, regarde vers la console
  // (−z) ; ph02 montre les patins pointés vers la console, au pied de son bout arrière. P049 est construit pédales
  // vers +x autour de (−3,30 ; 0,11) : on le pivote autour de ce point et on le pose à (−3,32 ; 0,02).
  {
    // Rotation de +90° autour de y (x → −z) : translation = (−3,32 ; 0,02) − R·(−3,30 ; 0,11) = (−3,43 ; −3,28).
    api.part('28', at(group(sousOu(api, 'P049', () => box(0.4, 0.02, 0.3, 'red', { pos: [-3.3, 0.67, 0.12] }))), [-3.43, 0, -3.28], [0, Math.PI / 2, 0]), [-0.3, 0.3, 0]);
  }

  return { view: { dir: [0.9, 0.55, 1.0] } };
}

/** Capots et garde-boue simplifiés (forme de secours de P047, d'après le bloc 2 de P028). */
function capotsSecours(api) {
  const { S } = api;
  const { capot, aile, caisson, ZE } = AR;
  const g = S.group();
  for (const s of [-1, 1]) {
    const fl = slab(api, rect((capot.x0 + capot.x1) / 2, (capot.bas + capot.haut) / 2, capot.x1 - capot.x0, capot.haut - capot.bas),
      [rrect(-2.2, 1.55, -1.33, 1.9, 0.06)], 0.012, 'red');
    g.add(S.at(fl, [0, 0, s * (ZE - 0.01)]));
    for (const x of [-1.5, -2.02]) g.add(S.at(bande(api, 0.2, 0.045, 'b'), [x, 1.943, s * (ZE - 0.003)], s > 0 ? null : [0, Math.PI, 0]));
  }
  g.add(toleXZ(api, rect((capot.x0 + capot.x1) / 2, 0, capot.x1 - capot.x0, 2 * ZE), 0.012, capot.haut, 'red', [rect(-1.9, 0, 0.74, 0.6)]));
  g.add(S.box(0.012, capot.haut - caisson.haut, 1.2, 'red', { pos: [capot.x1, (capot.haut + caisson.haut) / 2, 0] }));
  const R = ROUE.r, cx = ESSIEU_AR - (ESSIEU_AR + 1.88), ra = 0.66, da = Math.sqrt(ra * ra - 0.06 * 0.06);
  const flanc = [[aile.x1, 0.5], [aile.x1, aile.haut], [aile.x0, aile.haut], [aile.x0, 0.5], [cx - da, 0.5],
    ...arc(cx, R, ra, Math.PI + 0.091, -0.091, 28), [cx + da, 0.5]];
  for (const s of [-1, 1]) {
    g.add(S.at(tole(api, flanc, 0.012, 'red'), [0, 0, s * (ZE - 0.006)]));
    g.add(S.box(aile.x1 - aile.x0, 0.012, 0.4, 'red', { pos: [(aile.x0 + aile.x1) / 2, aile.haut, s * (ZE - 0.2)] }));
    g.add(S.at(decal(api, 'lp12', 0.3), [-2.47, 1.3, s * (ZE + 0.001)], s > 0 ? null : [0, Math.PI, 0]));
  }
  return g;
}
