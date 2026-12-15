// Foreuse au diamant Epiroc Diamec Smart 6 (« U6 ») avec manipulateur de tiges RHS.
//
// Sources : manuels d'opération Diamec Smart 6 (Manipulation 4745771915, Sécurité 3756492299, Entretien 5379187979)
// et manuel du manipulateur de tiges RHS (TIS0001490.005 fr-FR, 2023 ; édition anglaise 6991 5327 01c, 2016).
// Ce sont des manuels d'opération : aucune liste de pièces, aucun plan coté de détail. Les repères sont ceux des
// figures « Composants principaux » des manuels ; les pièces visibles mais non repérées ont un repère ajouté.
//
// Publié et repris tel quel (section 9 du manuel de manipulation, châssis de glissière de 1800) : patin de
// 2 700 mm, largeur hors tout de 1 100 mm, groupe PU6E de 1 845 × 790 × 1 250 mm, alésages (78 mm à la broche A-N,
// 102 mm au porte-tige), tubes d'étai de 50 mm, rallonge de mât de 3,5 à 4,5 m, manipulateur d'environ 600 kg.
// Mesuré par le client sur la machine : axe de la tige à 56 po du plancher, glissière à plat au plus bas.
// Tout le reste est relevé sur les figures des manuels (vue de côté 9.1, vues 2.4 et 4.3) et sur les photos de la
// machine du client (couleurs, côté du capot et du manipulateur) : formes simplifiées, cotes estimées.
//
// La cage grillagée de la foreuse n'est pas modélisée (demande du client). Boyaux et câbles non modélisés.
//
// Repère : x vers l'avant (sens du forage, console murale), y vers le haut, z vers la droite de la machine.
// Le capot des vannes est à droite (+z), le manipulateur de tiges à gauche (−z). Mètres.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';

const DEG = Math.PI / 180;
export const IN = 0.0254;

// ------------------------------------------------------------------ cotes (m)

export const COTE = {
  /** Publié (9.1, châssis 1800) : A longueur, B hauteur, C patin, D largeur, en transport (avec la cage). */
  transport: { A: 3.8, B: 2.1, C: 2.7, D: 1.1 },
  /** Publié (9.4, châssis 1800) : dimensions de travail. */
  travail: { A: 3.598, B: 3.598, C: 4.488, D: 3.588, E: 4.478 },
  /** Mesuré par le client : axe de la tige au plus bas, glissière à plat. */
  axeBas: 56 * IN,
  patin: { long: 2.7, large: 0.9, haut: 0.13, lisse: 0.1 },
  /** Relevé sur la vue de côté 9.1 (échelle : patin de 2 700 mm). */
  poutre: { long: 2.92, haut: 0.12, large: 0.24, arriere: -1.94, avant: 0.98 },
  /** Axe du forage au-dessus de l'axe de bascule, et axe de la poutre (relevés). */
  axe: 0.51, poutreY: 0.21,
  bras: { long: 1.31, base: [-0.3, 0.3] },
  capot: { long: 0.9, haut: 0.62, large: 0.39, x0: 0.15, y0: 0.16, z0: 0.26 },
  /** Publié (9.14) : groupe PU6E. */
  pu6e: { A: 1.845, B: 1.25, C: 0.79 },
  /** Publié : diamètres (m). */
  broche: 0.078, porteTige: 0.102, tubeEtai: 0.05,
  /** Tige de calibre N de 3 m (le manuel RHS : tiges A, B, N et H de 1,5 et 3 m ; 100 kg au plus). */
  tige: { d: 0.07, long: 3 },
  /** Guidage du manipulateur (relevé). */
  rhs: { poutre: 2.9, z: -0.36, y: 0.16, pivot: [0.36, -0.52], course: 0.84, support: 1.3 },
};

// ------------------------------------------------------------------ matières

const M = {};
function matiere(nom) {
  if (M[nom]) return M[nom];
  const peinture = { metalness: 0, roughness: 0.42, specularIntensity: 1, clearcoat: 0.75, clearcoatRoughness: 0.14 };
  const defs = {
    // Jaune Epiroc, relevé sur les photos de la machine.
    jaune: [{ ...peinture, color: 0xf2bd00 }, 'paint'],
    // Patin et capot : gris anthracite (photos).
    anthracite: [{ ...peinture, color: 0x4a4d55, roughness: 0.5, clearcoat: 0.4 }, 'paintSatin'],
    capot: [{ ...peinture, color: 0x3c3e45, roughness: 0.55, clearcoat: 0.3 }, 'paintSatin'],
    // Coffrets et couvercles du manipulateur : acier inoxydable brossé (photos).
    inox: [{ color: 0xb4b8bb, metalness: 0.9, roughness: 0.42 }, 'machined'],
    // Tubes galvanisés (rallonges, pied du tableau de bord).
    galva: [{ color: 0xaeb4b8, metalness: 0.85, roughness: 0.5 }, 'cast'],
    // Tige de forage : acier brun-gris.
    tige: [{ color: 0x4c4741, metalness: 0.85, roughness: 0.45 }, 'machined', { stretch: 10 }],
    ecran: [{ color: 0x2a7fc0, emissive: 0x1a5f9a, emissiveIntensity: 0.7, roughness: 0.25, metalness: 0 }, null],
    bande: [{ ...peinture, color: 0xeeeeea, roughness: 0.38 }, 'paint'],
    sarcelle: [{ ...peinture, color: 0x1a9bb0 }, 'paint'],
    rouge: [{ ...peinture, color: 0xc8141c }, 'paint'],
    noirMat: [{ color: 0x202226, metalness: 0.1, roughness: 0.6 }, 'plastic'],
  };
  const [p, fini, reglages] = defs[nom];
  let m = 'clearcoat' in p ? new THREE.MeshPhysicalMaterial(p) : new THREE.MeshStandardMaterial(p);
  if (fini) m = withFinish(m, fini, reglages || null);
  m.name = `diamec-${nom}`;
  m.polygonOffset = true;
  m.polygonOffsetFactor = 1;
  m.polygonOffsetUnits = 1;
  return (M[nom] = m);
}

// ------------------------------------------------------------------ pose

/**
 * Pose de la glissière : axe de bascule (monde) au bout du bras du positionneur, et angle de la glissière.
 * incl : inclinaison vers le bas de l'avant (rad) ; hauteur : hauteur de l'axe de bascule.
 */
export function pose({ incl = 0, hauteur = COTE.axeBas - COTE.axe } = {}) {
  const [bx, by] = COTE.bras.base;
  const phi = Math.asin((hauteur - by) / COTE.bras.long);
  const pivot = [bx + COTE.bras.long * Math.cos(phi), hauteur];
  /** Point du repère de la glissière → monde. */
  const monde = (x, y, z = 0) => [pivot[0] + x * Math.cos(incl) + y * Math.sin(incl), pivot[1] - x * Math.sin(incl) + y * Math.cos(incl), z];
  return { incl, phi, pivot, monde };
}
/** À plat, au plus bas (photos du client, vue d'ensemble). */
export const POSE_PLAT = {};
/** Inclinée de 55° vers le bas, console murale au sol, jambes arrière posées (figures 2.4 et 4.2.1). */
export const POSE_INCLINEE = { incl: 55 * DEG, hauteur: 1.02 };

// ------------------------------------------------------------------ unité de forage

/** Poulie à gorge, axe z. */
function poulie(S, r, e) {
  return S.group(
    S.lathe([[r * 0.25, -e / 2], [r, -e / 2], [r, -e * 0.3], [r * 0.82, 0], [r, e * 0.3], [r, e / 2], [r * 0.25, e / 2]], 'darkSteel', { axis: 'z', seg: 36 }),
    S.cyl(r * 0.25, e * 1.5, 'steel', { axis: 'z', seg: 16 }),
  );
}

/**
 * Pièces de l'unité de forage : [[repère, objet, éclaté], …], dans le repère du monde.
 * opts : pose ; tete : place du dispositif de rotation le long de la glissière ; jambes : jambes arrière posées ;
 * poulieRepliee : support des poulies rabattu sous l'axe (tige manipulée à l'arrière).
 */
export function uniteForage(S, { incl, hauteur, tete = -0.45, jambes = false, poulieRepliee = false } = {}) {
  const P = pose({ incl, hauteur });
  const C = COTE, J = matiere('jaune');
  const pieces = [];
  /** Groupe dans le repère de la glissière (origine à l'axe de bascule). */
  const glissiere = (...objets) => {
    const g = S.group(...objets);
    g.position.set(P.pivot[0], P.pivot[1], 0);
    g.rotation.z = -P.incl;
    return g;
  };
  const yp = C.poutreY, ya = C.axe;

  // ---- 6 : patin (traîneau), lisses percées, traverses en tube carré, tôle du pont tournant.
  {
    const { long, large, haut, lisse } = C.patin, h = long / 2, b = 0.07;
    const profil = [[-h + b, 0], [h - b, 0], [h, b], [h, haut], [-h, haut], [-h, b]];
    const trous = [];
    for (let x = -1.05; x <= 1.06; x += 0.14) if (Math.abs(x + 0.7) > 0.17 && Math.abs(x - 0.1) > 0.17) trous.push([x, haut * 0.5, 0.017]);
    const lisses = [-1, 1].map((s) => S.at(S.extrude(profil, lisse, matiere('anthracite'), { holes: trous }), [0, 0, s * (large / 2 - lisse / 2)]));
    const traverses = [-0.7, 0.1].map((x) => S.box(0.22, haut, large - 2 * lisse, matiere('anthracite'), { pos: [x, haut / 2, 0] }));
    // Bouts ouverts des traverses dans les flancs (photos).
    const bouts = [-0.7, 0.1].flatMap((x) => [-1, 1].map((s) => S.box(0.17, haut * 0.62, 0.004, matiere('noirMat'), { pos: [x, haut / 2, s * (large / 2 + 0.001)] })));
    const tole = S.box(1.02, 0.012, large - 2 * lisse, matiere('anthracite'), { pos: [-0.3, haut + 0.006, 0] });
    const barres = [-1.24, 1.24].map((x) => S.cyl(0.03, large - 2 * lisse, matiere('anthracite'), { axis: 'z', pos: [x, haut * 0.55, 0] }));
    // Platines d'ancrage aux quatre coins (boulons d'ancrage, 4.2.1).
    const platines = [-1, 1].flatMap((sx) => [-1, 1].map((sz) => S.at(S.plate(0.2, 0.16, 0.012, matiere('anthracite'), { holes: [[-0.06, -0.045, 0.011], [0.06, -0.045, 0.011], [-0.06, 0.045, 0.011], [0.06, 0.045, 0.011]] }), [sx * 1.1, haut + 0.006, sz * (large / 2 - 0.08)])));
    pieces.push(['6', S.group(...lisses, ...traverses, ...bouts, tole, ...barres, ...platines), [0, -0.5, 0]]);
  }

  // ---- 13 : pont tournant (4.2.7), sur la tôle du patin.
  const [bx, by] = C.bras.base, y0 = C.patin.haut + 0.012;
  {
    const couronne = S.lathe([[0.1, 0], [0.31, 0], [0.31, 0.025], [0.24, 0.045], [0.1, 0.045]], J, { seg: 48, pos: [bx, y0, 0] });
    const boulons = S.boltCircle(12, 0.275, 0.014, 0.03, 'steel', { pos: [bx, y0 + 0.03, 0] });
    // Brides de blocage (blocs sombres autour de la couronne).
    const brides = [45, 135, 225, 315].map((a) => S.at(S.box(0.11, 0.05, 0.07, 'darkSteel', { r: 0.004 }), [bx + 0.345 * Math.cos(a * DEG), y0 + 0.025, 0.345 * Math.sin(a * DEG)], [0, -a * DEG, 0]));
    pieces.push(['13', S.group(couronne, boulons, ...brides), [0, -0.25, 0]]);
  }

  // ---- 12 : positionneur — socle, bras, deux vérins de relevage, vérin de bascule.
  {
    const L = C.bras.long, c = Math.cos(P.phi), s = Math.sin(P.phi);
    const sur = (t, d = 0) => [bx + t * L * c - d * s, by + t * L * s + d * c];
    const joue = [[-0.2, 0], [0.5, 0], [0.5, 0.06], [0.08, by - y0 - 0.045 + 0.09], [-0.08, by - y0 - 0.045 + 0.09], [-0.2, 0.06]];
    const socle = [-1, 1].map((k) => S.at(S.extrude(joue, 0.02, J, { holes: [[0, by - y0 - 0.045, 0.028]] }), [bx, y0 + 0.045, k * 0.1]));
    const axeBase = S.cyl(0.027, 0.26, 'steel', { axis: 'z', pos: [bx, by, 0] });
    const bras = S.group(S.box(L, 0.17, 0.15, J, { r: 0.012 }), S.box(0.52, 0.045, 0.004, matiere('bande'), { pos: [0.05, 0, 0.077] }), S.box(0.52, 0.045, 0.004, matiere('bande'), { pos: [0.05, 0, -0.077] }));
    bras.position.set(...sur(0.5), 0);
    bras.rotation.z = P.phi;
    const tete = S.cyl(0.085, 0.16, J, { axis: 'z', pos: [...sur(1), 0] });
    const axeTete = S.cyl(0.03, 0.34, 'steel', { axis: 'z', pos: [...sur(1), 0] });
    const verin = (a, b, z, alesage) => {
      const dx = b[0] - a[0], dy = b[1] - a[1];
      const v = S.hydCylinder(Math.hypot(dx, dy), alesage, { material: 'black', ext: 0.4 });
      v.position.set(a[0], a[1], z);
      v.rotation.z = Math.atan2(dy, dx);
      return v;
    };
    const pied = [bx + 0.4, y0 + 0.11], attache = sur(0.66, -0.13);
    const relevage = [-1, 1].map((k) => verin(pied, attache, k * 0.115, 0.09));
    const chapes = [-1, 1].map((k) => S.box(0.09, 0.1, 0.05, J, { pos: [...sur(0.66, -0.1), k * 0.115] }));
    // Vérin de bascule : du bras à la chape arrière du berceau de la glissière (photo « swing plate et pivot »).
    const haut = P.monde(-0.75, 0.03), bas = sur(0.25, 0.12);
    const bascule = verin(bas, haut, 0, 0.08);
    const chapeBas = S.box(0.1, 0.1, 0.07, J, { pos: [...sur(0.25, 0.09), 0] });
    pieces.push(['12', S.group(...socle, axeBase, bras, tete, axeTete, ...relevage, ...chapes, bascule, chapeBas), [0, -0.1, -0.45]]);
  }

  // ---- 1 : châssis de glissière — poutre, rails, vérin d'avance direct, berceau, flasques de bout.
  {
    const { long, haut, large, arriere, avant } = C.poutre, xm = (arriere + avant) / 2;
    const poutre = S.box(long, haut, large, J, { r: 0.008, pos: [xm, yp, 0] });
    const rails = [-1, 1].map((k) => S.box(long - 0.1, 0.014, 0.036, 'steel', { pos: [xm, yp + haut / 2 + 0.007, k * 0.092] }));
    const fut = S.cyl(0.042, 1.95, matiere('inox'), { axis: 'x', pos: [arriere + 0.1 + 0.975, yp + haut / 2 + 0.046, 0] });
    const tigeV = S.cyl(0.022, 0.72, 'chrome', { axis: 'x', pos: [arriere + 2.05 + 0.36, yp + haut / 2 + 0.046, 0] });
    const flasque = (x) => S.at(S.extrude([[-0.27, -0.13], [0.27, -0.13], [0.27, 0.08], [0.15, 0.15], [-0.15, 0.15], [-0.27, 0.08]], 0.03, J, { holes: [[-0.19, 0, 0.027], [0.19, 0, 0.027]] }), [x, yp, 0], [0, Math.PI / 2, 0]);
    const berceau = S.box(1.0, 0.13, 0.3, J, { r: 0.01, pos: [-0.2, yp - haut / 2 - 0.065, 0] });
    const joues = [-1, 1].map((k) => S.at(S.extrude([[-0.2, 0.03], [0.2, 0.03], [0.07, -0.1], [-0.07, -0.1]], 0.02, J, { holes: [[0, -0.03, 0.03]] }), [0, 0.03, k * 0.105]));
    const chapeAr = S.box(0.12, 0.1, 0.08, J, { pos: [-0.75, 0.04, 0] });
    pieces.push(['1', glissiere(poutre, ...rails, fut, tigeV, flasque(avant - 0.015), flasque(arriere + 0.015), berceau, ...joues, chapeAr), [0, 0.25, 0]]);
  }

  // ---- 14 : tubes de rallonge (mât télescopique), un de chaque côté de la poutre.
  const xAv = 1.33, xAr = -2.55, zt = 0.19;
  for (const k of [-1, 1]) pieces.push(['14', glissiere(S.cyl(C.tubeEtai / 2, xAv - xAr, matiere('galva'), { axis: 'x', seg: 24, pos: [(xAv + xAr) / 2, yp, k * zt] })), [0, 0, k * 0.35]]);

  // ---- 4 : console murale, au bout avant des tubes de rallonge.
  {
    const barre = S.box(0.03, 0.11, 0.66, J, { r: 0.004, pos: [xAv + 0.015, yp, 0] });
    const colliers = [-1, 1].map((k) => S.cyl(0.042, 0.07, J, { axis: 'x', pos: [xAv - 0.04, yp, k * zt] }));
    pieces.push(['4', glissiere(barre, ...colliers), [0.45, 0, 0]]);
  }

  // ---- 9 et 10 : poulie supérieure et poulie de tige, au bout arrière des tubes de rallonge.
  {
    const traverse = S.box(0.07, 0.08, 2 * zt + 0.1, J, { r: 0.006, pos: [xAr + 0.035, yp, 0] });
    const r = 0.12, a = poulieRepliee ? 12 * DEG : 62 * DEG, l = poulieRepliee ? 0.24 : 0.25;
    const cx = xAr - l * Math.cos(a), cy = yp + l * Math.sin(a);
    const flasques = [-1, 1].map((k) => S.at(S.extrude([[0.05, -0.05], [0.05, 0.05], [-l - 0.06, 0.05], [-l - 0.06, -0.05]], 0.012, J, { holes: [[-l, 0, 0.016]] }), [xAr, yp, k * 0.045], [0, 0, -a]));
    const sup = S.at(poulie(S, r, 0.05), [cx, cy, 0]);
    pieces.push(['9', glissiere(traverse, ...flasques, sup), [-0.4, 0.25, 0]]);
    const patte = S.box(0.14, 0.012, 0.09, J, { pos: [xAr + 0.14, yp + 0.05, 0.1] });
    const chape = [-1, 1].map((k) => S.box(0.012, 0.13, 0.09, J, { pos: [xAr + 0.14 + k * 0.03, yp + 0.11, 0.1] }));
    const tig = S.at(poulie(S, 0.065, 0.036), [xAr + 0.14, yp + 0.13, 0.1], [0, Math.PI / 2, 0]);
    pieces.push(['10', glissiere(patte, ...chape, tig), [-0.2, 0.4, 0.2]]);
  }

  // ---- 2 : dispositif de rotation (unité de rotation à broche creuse et mandrin).
  {
    const x = tete;
    const chariot = S.box(0.56, 0.03, 0.3, J, { r: 0.004, pos: [x, yp + 0.089, 0] });
    const patins = [-1, 1].flatMap((kx) => [-1, 1].map((kz) => S.box(0.12, 0.04, 0.06, 'darkSteel', { pos: [x + kx * 0.2, yp + 0.082, kz * 0.092] })));
    const socle = S.box(0.3, 0.1, 0.22, J, { pos: [x, ya - 0.16, 0] });
    const carter = S.box(0.3, 0.33, 0.38, J, { r: 0.03, pos: [x, ya, 0] });
    const mandrin = S.lathe([[0.05, 0], [0.15, 0], [0.15, 0.17], [0.11, 0.21], [0.05, 0.21]], J, { axis: 'x', seg: 40, pos: [x + 0.15, 0, 0] });
    mandrin.position.y += ya;
    const nez = S.shell(0.095, C.broche / 2, 0.07, 'darkSteel', { axis: 'x', seg: 36, pos: [x + 0.395, ya, 0] });
    const broche = S.shell(0.062, C.broche / 2, 0.16, 'steel', { axis: 'x', seg: 36, pos: [x - 0.23, ya, 0] });
    // Moteur hydraulique, au-dessus à l'arrière, et son renvoi.
    const renvoi = S.box(0.1, 0.2, 0.24, J, { r: 0.02, pos: [x - 0.12, ya + 0.2, 0] });
    const moteur = S.cyl(0.085, 0.26, 'black', { axis: 'x', pos: [x - 0.3, ya + 0.22, 0] });
    const culasse = S.box(0.07, 0.15, 0.15, 'darkSteel', { r: 0.01, pos: [x - 0.455, ya + 0.22, 0] });
    pieces.push(['2', glissiere(chariot, ...patins, socle, carter, mandrin, nez, broche, renvoi, moteur, culasse), [0, 0.6, 0]]);
  }

  // ---- 3 : porte-tige, à l'avant de la glissière (ouverture hydraulique, fermeture au gaz).
  {
    const x = C.poutre.avant - 0.17;
    const pied = S.box(0.18, ya - 0.13 - yp - 0.06, 0.24, J, { pos: [x, (ya - 0.13 + yp + 0.06) / 2, 0] });
    const corps = S.box(0.2, 0.26, 0.3, J, { r: 0.02, pos: [x, ya, 0] });
    const bride = S.shell(0.135, C.porteTige / 2, 0.025, 'zinc', { axis: 'x', seg: 40, pos: [x + 0.112, ya, 0] });
    const vis = S.boltCircle(8, 0.112, 0.012, 0.02, 'steel', { axis: 'x', pos: [x + 0.125, ya, 0] });
    const arriere = S.shell(0.1, C.porteTige / 2, 0.02, 'darkSteel', { axis: 'x', seg: 36, pos: [x - 0.11, ya, 0] });
    const gaz = [-1, 1].map((k) => S.cyl(0.058, 0.16, J, { axis: 'z', pos: [x, ya, k * 0.23] }));
    const fonds = [-1, 1].map((k) => S.cyl(0.05, 0.02, 'steel', { axis: 'z', pos: [x, ya, k * 0.32] }));
    pieces.push(['3', glissiere(pied, corps, bride, vis, arriere, ...gaz, ...fonds), [0.25, 0.5, 0]]);
  }

  // ---- 8 : palan de travail au câble (treuil), suspendu sous l'arrière de la glissière.
  {
    const x = -1.35, y = -0.36;
    const pendards = [-1, 1].map((k) => S.at(S.extrude([[-0.09, 0], [0.09, 0], [0.09, yp - 0.06 - y], [-0.09, yp - 0.06 - y]], 0.014, J), [x, y, k * 0.165]));
    const flasques = [-1, 1].map((k) => S.cyl(0.22, 0.012, J, { axis: 'z', seg: 40, pos: [x, y, k * 0.14] }));
    const fut = S.cyl(0.1, 0.28, J, { axis: 'z', pos: [x, y, 0] });
    const cable = S.cyl(0.165, 0.262, 'darkSteel', { axis: 'z', seg: 40, pos: [x, y, 0] });
    const carterT = S.cyl(0.2, 0.06, matiere('anthracite'), { axis: 'z', seg: 40, pos: [x, y, 0.205] });
    const moteur = S.cyl(0.07, 0.15, 'black', { axis: 'z', pos: [x, y, -0.25] });
    pieces.push(['8', glissiere(...pendards, ...flasques, fut, cable, carterT, moteur), [-0.3, -0.2, 0.5]]);
  }

  // ---- 5 : vannes de réglage sous leur capot, à droite du patin ; découpe d'accès aux vannes du positionneur.
  {
    const { long, haut, large, x0, y0: yc, z0 } = C.capot, ch = 0.07;
    const profil = [[0, 0], [large, 0], [large, haut - ch], [large - ch, haut], [ch, haut], [0, haut - ch]];
    const caisse = S.at(S.extrude(profil, long, matiere('capot')), [x0 + long / 2, yc, z0], [0, -Math.PI / 2, 0]);
    const decoupe = S.box(0.46, 0.26, 0.006, matiere('noirMat'), { pos: [x0 + long / 2, yc + haut * 0.5, z0 + large + 0.002] });
    const leviers = [-0.12, 0, 0.12].map((dx) => S.group(S.cyl(0.006, 0.09, 'steel', { pos: [x0 + long / 2 + dx, yc + haut * 0.5 + 0.03, z0 + large + 0.02] }), S.ball(0.014, 'black', { pos: [x0 + long / 2 + dx, yc + haut * 0.5 + 0.08, z0 + large + 0.02] })));
    const bandeau = S.box(0.006, haut - 0.2, 0.06, matiere('sarcelle'), { pos: [x0 - 0.002, yc + haut / 2 - 0.02, z0 + large - 0.06] });
    const supports = [0.2, 0.7].map((dx) => S.box(0.06, 0.05, large, matiere('anthracite'), { pos: [x0 + dx, yc - 0.02, z0 + large / 2] }));
    pieces.push(['5', S.group(caisse, decoupe, ...leviers, bandeau, ...supports), [0, 0, 0.6]]);
  }

  // ---- 7 : jambes arrière (tubes d'étai télescopiques), du patin au haut du mât.
  if (jambes) {
    for (const k of [-1, 1]) {
      const bas = new THREE.Vector3(-1.24, C.patin.haut * 0.55 + 0.05, k * 0.27), haut = new THREE.Vector3(...P.monde(xAr + 0.4, yp, k * (zt + 0.06)));
      const mi = bas.clone().lerp(haut, 0.52);
      const g = S.group(S.rod(bas, mi, 0.03, 'black', 20), S.rod(mi, haut, C.tubeEtai / 2, matiere('galva'), 20), S.cyl(0.04, 0.06, 'darkSteel', { axis: 'z', pos: bas.toArray() }), S.cyl(0.04, 0.06, 'darkSteel', { axis: 'z', pos: haut.toArray() }));
      pieces.push(['7', g, [-0.5, 0, k * 0.4]]);
    }
  }
  return { pieces, P };
}

// ------------------------------------------------------------------ manipulateur de tiges RHS

/**
 * Pièces du manipulateur de tiges, dans le repère de la glissière (origine à l'axe de bascule, x vers l'avant) :
 * [[repère, objet, éclaté], …]. chariot : place du bras le long de la poutrelle de guidage. La tige est tenue dans
 * l'axe du forage (position « centre du forage M1 »).
 */
export function manipulateur(S, { chariot = -1.35, tige = true } = {}) {
  const C = COTE, R = C.rhs, J = matiere('jaune'), I = matiere('inox');
  const pieces = [];
  const xc = chariot, [py, pz] = R.pivot;
  const portee = Math.hypot(C.axe - py, -pz), theta = Math.atan2(-pz, C.axe - py);
  /** Groupe dans le repère du bras : origine à l'axe de pivotement, y vers la tige, z en travers. */
  const bras = (...objets) => {
    const g = S.group(...objets);
    g.position.set(xc, py, pz);
    g.rotation.x = theta;
    return g;
  };
  const demi = R.course / 2, uc = portee - 0.14; // colonnes de la glissière de tige

  // ---- A : poutrelle de guidage, fixée aux deux flasques de bout de la glissière (10 vis M16).
  {
    const x0 = C.poutre.arriere - 0.05, x1 = x0 + R.poutre, xm = (x0 + x1) / 2;
    const caisson = S.box(R.poutre, 0.18, 0.14, J, { r: 0.008, pos: [xm, R.y, R.z] });
    const dessus = S.box(R.poutre - 0.3, 0.008, 0.1, I, { pos: [xm, R.y + 0.094, R.z] });
    const fente = S.box(1.9, 0.022, 0.004, matiere('noirMat'), { pos: [xm, R.y, R.z - 0.071] });
    const bouchon = S.cyl(0.06, 0.03, 'black', { axis: 'x', pos: [x1 + 0.015, R.y, R.z] });
    const visB = S.boltCircle(5, 0.035, 0.008, 0.012, 'steel', { axis: 'x', pos: [x1 + 0.032, R.y, R.z] });
    const pattes = [C.poutre.arriere + 0.045, C.poutre.avant - 0.045].map((x) => S.group(
      S.at(S.extrude([[R.z + 0.07, R.y - 0.09], [-0.12, R.y - 0.09], [-0.12, C.poutreY + 0.07], [R.z + 0.07, R.y + 0.09]], 0.02, J, { holes: [[-0.19, C.poutreY, 0.03]] }), [x, 0, 0], [0, -Math.PI / 2, 0]),
      // Anneau de levage (B, section 10.1).
      S.at(S.extrude([[-0.035, 0], [0.035, 0], [0.035, 0.05], [0, 0.08], [-0.035, 0.05]], 0.016, J, { holes: [[0, 0.04, 0.016]] }), [x, R.y + 0.09, R.z], [0, -Math.PI / 2, 0]),
    ));
    pieces.push(['A', S.group(caisson, dessus, fente, bouchon, visB, ...pattes), [0, -0.3, -0.5]]);
  }

  // ---- B : bras principal — chariot sur la poutrelle, actionneur de pivotement, deux flasques, glissière de tige.
  {
    const selle = S.box(0.34, 0.06, 0.2, J, { r: 0.006, pos: [xc, R.y + 0.125, R.z] });
    const flancs = S.box(0.34, 0.24, 0.03, J, { pos: [xc, R.y + 0.03, R.z - 0.087] });
    const pivoteur = S.cyl(0.1, 0.4, J, { axis: 'x', seg: 36, pos: [xc, py, pz] });
    const fonds = [-1, 1].map((k) => S.cyl(0.075, 0.03, 'darkSteel', { axis: 'x', pos: [xc + k * 0.215, py, pz] }));
    const flasque = [[-0.11, -0.02], [0.11, -0.02], [0.13, portee - 0.2], [0.1, portee - 0.03], [-0.1, portee - 0.03], [-0.13, portee - 0.2]].map(([z, y]) => [z, y]);
    const flasques = [-1, 1].map((k) => S.at(S.extrude(flasque, 0.02, J, { holes: [[0, 0.11, 0.045], [0, 0.24, 0.035]] }), [k * demi, 0, 0], [0, -Math.PI / 2, 0]));
    const entretoises = [0.03, 0.19].map((u) => S.cyl(0.03, R.course, J, { axis: 'x', pos: [0, u, 0] }));
    const colonnes = [-1, 1].map((k) => S.cyl(0.03, R.course + 0.06, 'chrome', { axis: 'x', seg: 28, pos: [0, uc, k * 0.075] }));
    // Câble d'arrêt d'urgence le long du bras (6.1.3).
    const cableAU = S.cyl(0.004, R.course + R.support - 0.1, matiere('rouge'), { axis: 'x', seg: 8, pos: [-(R.support - 0.1) / 2, 0.12, 0.14] });
    pieces.push(['B', S.group(selle, flancs, pivoteur, ...fonds, bras(...flasques, ...entretoises, ...colonnes, cableAU)), [0, -0.1, -0.6]]);
  }

  // ---- D : revêtement extérieur (fourreau du vérin de la glissière de tige, entre les préhenseurs).
  pieces.push(['D', bras(S.cyl(0.05, 0.3, J, { axis: 'x', seg: 32, pos: [0, uc, 0] })), [0, 0.5, -0.3]]);

  // ---- E : préhenseurs de tige (deux), sur les colonnes ; mâchoires à galets autour de la tige.
  for (const k of [-1, 1]) {
    const x = k * 0.21;
    const corps = S.box(0.09, 0.13, 0.24, J, { r: 0.008, pos: [x, uc, 0] });
    const col = S.box(0.07, 0.14, 0.1, J, { pos: [x, uc + 0.085, 0] });
    const machoires = [-1, 1].map((s) => S.box(0.05, 0.14, 0.03, 'darkSteel', { r: 0.005, pos: [x, portee - 0.01, s * (C.tige.d / 2 + 0.031)] }));
    const galets = [-1, 1].flatMap((s) => [-1, 1].map((t) => S.cyl(0.016, 0.06, 'steel', { axis: 'x', seg: 16, pos: [x, portee + t * 0.03, s * (C.tige.d / 2 + 0.014)] })));
    const verinP = S.cyl(0.028, 0.16, 'black', { axis: 'z', pos: [x, uc + 0.02, -0.17] });
    pieces.push(['E', bras(corps, col, ...machoires, ...galets, verinP), [k * 0.25, 0.55, -0.15]]);
  }

  // ---- F : support de tige, au bout de deux tiges de guidage, avec le capteur d'extrémité de tige.
  {
    const x1 = -demi, x0 = x1 - R.support;
    const guides = [-1, 1].map((k) => S.cyl(0.0125, R.support, matiere('galva'), { axis: 'x', seg: 14, pos: [(x0 + x1) / 2, uc, k * 0.075] }));
    const ressort = S.spring(0.03, 0.006, 0.14, 7, 'darkSteel', { axis: 'x', pos: [x1 - 0.08, uc, 0.075] });
    const traverse = S.box(0.03, 0.06, 0.24, J, { r: 0.004, pos: [x0, uc, 0] });
    const potence = S.at(S.extrude([[-0.05, uc - 0.03], [0.05, uc - 0.03], [0.035, portee - 0.06], [-0.035, portee - 0.06]], 0.016, J), [x0, 0, 0], [0, -Math.PI / 2, 0]);
    // Berceau en demi-coquille sous la tige.
    const berceau = S.at(S.extrude(Array.from({ length: 13 }, (_, i) => { const a = -Math.PI / 2 + (i / 12) * Math.PI; return [Math.cos(a) * 0.058, Math.sin(a) * 0.058]; }).concat(Array.from({ length: 13 }, (_, i) => { const a = Math.PI / 2 - (i / 12) * Math.PI; return [Math.cos(a) * 0.042, Math.sin(a) * 0.042]; })), 0.1, I), [x0, portee, 0], [0, -Math.PI / 2, 0]);
    pieces.push(['F', bras(...guides, ressort, traverse, potence, berceau), [-0.5, 0.2, -0.3]]);
  }

  // ---- C : pince à cordon, à l'avant du bras (côté dispositif de rotation).
  {
    const x = demi + 0.13;
    const tole = S.at(S.extrude([[-0.1, 0.2], [0.1, 0.2], [0.07, portee - 0.09], [-0.07, portee - 0.09]], 0.012, I), [demi + 0.03, 0, 0], [0, -Math.PI / 2, 0]);
    const console = S.box(0.2, 0.05, 0.12, J, { pos: [x - 0.03, portee - 0.115, 0] });
    const mors = [-1, 1].map((s) => S.box(0.07, 0.11, 0.035, J, { r: 0.006, pos: [x, portee - 0.03, s * (C.tige.d / 2 + 0.02)] }));
    const garnitures = [-1, 1].map((s) => S.box(0.06, 0.05, 0.012, 'darkSteel', { pos: [x, portee, s * (C.tige.d / 2 + 0.004)] }));
    pieces.push(['C', bras(tole, console, ...mors, ...garnitures), [0.45, 0.3, -0.2]]);
  }

  // ---- G : bloc de valves, sur le flanc extérieur du chariot.
  {
    const z = R.z - 0.105;
    const tole = S.box(0.26, 0.24, 0.012, J, { r: 0.004, pos: [xc + 0.06, R.y - 0.02, z - 0.03] });
    const bloc = S.box(0.16, 0.14, 0.09, 'darkSteel', { r: 0.004, pos: [xc + 0.06, R.y - 0.04, z - 0.085] });
    const bobines = [-0.05, 0, 0.05].map((dx) => S.cyl(0.018, 0.07, 'black', { pos: [xc + 0.06 + dx, R.y + 0.06, z - 0.085] }));
    pieces.push(['G', S.group(tole, bloc, ...bobines), [0.15, -0.35, -0.5]]);
  }

  // ---- H : commutateur (coffret de raccordement en acier inoxydable), à l'arrière du chariot.
  {
    const z = R.z - 0.19;
    const coffret = S.box(0.24, 0.26, 0.13, I, { r: 0.012, pos: [xc - 0.3, R.y + 0.02, z] });
    const prises = Array.from({ length: 6 }, (_, i) => S.cyl(0.012, 0.02, 'black', { axis: 'x', seg: 12, pos: [xc - 0.425, R.y - 0.06 + (i % 3) * 0.07, z - 0.03 + Math.floor(i / 3) * 0.06] }));
    const patte = S.box(0.16, 0.05, 0.14, J, { pos: [xc - 0.22, R.y + 0.02, R.z - 0.105] });
    pieces.push(['H', S.group(coffret, ...prises, patte), [-0.3, -0.3, -0.55]]);
  }

  // ---- T : tige de forage tenue par le manipulateur (ne fait pas partie du manipulateur).
  if (tige) {
    const x1 = demi + 0.75, x0 = x1 - C.tige.long;
    const corps = S.shell(C.tige.d / 2, C.tige.d / 2 - 0.005, C.tige.long, matiere('tige'), { axis: 'x', seg: 32, pos: [(x0 + x1) / 2, portee, 0] });
    pieces.push(['T', bras(corps), [0, 0.9, 0]]);
  }
  return pieces;
}

// ------------------------------------------------------------------ groupe de puissance, tableau de bord, bimanuelle

/** Groupe de puissance électrique PU6E (2.4.1, 9.14) : [[repère, objet, éclaté], …], posé au sol, long de x. */
export function groupePuissance(S) {
  const { A, B, C: larg } = COTE.pu6e, J = matiere('jaune'), G = matiere('anthracite');
  const pieces = [];
  const hb = 0.14, b = 0.09;
  // D : châssis à passages de fourches.
  const lisses = [-1, 1].map((k) => S.at(S.extrude([[-A / 2 + b, 0], [A / 2 - b, 0], [A / 2, b], [A / 2, hb], [-A / 2, hb], [-A / 2, b]], 0.06, G, { holes: [[[-0.45, 0.04], [-0.25, 0.04], [-0.25, 0.1], [-0.45, 0.1]], [[0.25, 0.04], [0.45, 0.04], [0.45, 0.1], [0.25, 0.1]]] }), [0, 0, k * (larg / 2 - 0.03)]));
  const fond = S.box(A - 0.1, 0.03, larg - 0.12, G, { pos: [0, hb - 0.015, 0] });
  const montants = [-1, 1].flatMap((kx) => [-1, 1].map((kz) => S.box(0.05, B - hb, 0.05, G, { pos: [kx * (A / 2 - 0.025), (B + hb) / 2, kz * (larg / 2 - 0.025)] })));
  pieces.push(['D', S.group(...lisses, fond, ...montants), [0, -0.4, 0]]);
  // C : carrosserie (panneaux jaunes, bandeau gris à mi-hauteur, toit).
  const hp = (B - hb - 0.06) / 2;
  const panneaux = [-1, 1].flatMap((kz) => [0, 1].map((n) => S.box(A - 0.1, hp - 0.02, 0.02, J, { r: 0.004, pos: [0, hb + 0.03 + hp / 2 + n * (hp + 0.02), kz * (larg / 2 - 0.01)] })));
  const bandeaux = [-1, 1].map((kz) => S.box(A - 0.1, 0.03, 0.016, G, { pos: [0, hb + 0.03 + hp + 0.005, kz * (larg / 2 - 0.012)] }));
  const toit = S.box(A, 0.03, larg, J, { r: 0.006, pos: [0, B - 0.015, 0] });
  const fondAr = S.box(0.02, B - hb - 0.04, larg - 0.1, J, { pos: [-A / 2 + 0.01, (B + hb) / 2, 0] });
  const cloison = S.box(0.02, B - hb - 0.04, larg - 0.1, matiere('noirMat'), { pos: [A / 2 - 0.3, (B + hb) / 2, 0] });
  pieces.push(['C', S.group(...panneaux, ...bandeaux, toit, fondAr, cloison), [0, 0.6, 0]]);
  // A : tableau de démarreur (3.2) : six voyants, quatre commandes.
  {
    const x = A / 2 - 0.1, h = 0.46, y = B - 0.06 - h / 2;
    const coffret = S.box(0.2, h, larg - 0.14, J, { r: 0.008, pos: [x, y, 0] });
    const bandeauV = S.box(0.006, 0.07, 0.46, matiere('noirMat'), { pos: [x + 0.102, y + 0.13, 0] });
    const voyants = Array.from({ length: 6 }, (_, i) => S.cyl(0.016, 0.012, 'white', { axis: 'x', seg: 16, pos: [x + 0.108, y + 0.13, -0.19 + i * 0.076] }));
    const plaques = Array.from({ length: 4 }, (_, i) => S.group(S.box(0.006, 0.12, 0.07, matiere('noirMat'), { pos: [x + 0.102, y - 0.07, -0.18 + i * 0.12] }), S.cyl(0.018, 0.02, 'white', { axis: 'x', seg: 16, pos: [x + 0.112, y - 0.09, -0.18 + i * 0.12] })));
    pieces.push(['A', S.group(coffret, bandeauV, ...voyants, ...plaques), [0.45, 0.2, 0]]);
  }
  // B : moteur électrique (90 kW à 1 450 tr/min), dans le bas, côté tableau ; pompes derrière.
  {
    const x = A / 2 - 0.36, y = hb + 0.3;
    const carcasse = S.cyl(0.21, 0.5, G, { axis: 'x', seg: 40, pos: [x, y, 0] });
    const ailettes = Array.from({ length: 9 }, (_, i) => S.cyl(0.222, 0.012, G, { axis: 'x', seg: 40, pos: [x - 0.2 + i * 0.05, y, 0] }));
    const capotV = S.cyl(0.2, 0.1, J, { axis: 'x', seg: 40, pos: [x + 0.3, y, 0] });
    const pattes = S.box(0.36, 0.05, 0.36, G, { pos: [x, hb + 0.04, 0] });
    const boite = S.box(0.16, 0.1, 0.16, G, { r: 0.01, pos: [x, y + 0.24, 0] });
    pieces.push(['B', S.group(carcasse, ...ailettes, capotV, pattes, boite), [0.7, -0.1, 0]]);
  }
  return pieces;
}

/** Tableau de bord sur son pied (3.1) : [[repère, objet, éclaté], …]. Face de l'opérateur vers +z. */
export function tableauBord(S) {
  const J = matiere('jaune'), Gv = matiere('galva');
  const pieces = [];
  // E : pied réglable en hauteur — deux béquilles, traverse, colonne.
  {
    const tubes = [
      S.tube([[-0.32, 0.03, 0.28], [-0.26, 0.3, 0.1], [0.26, 0.3, 0.1], [0.32, 0.03, 0.28]], 0.024, Gv, { sharp: true, radial: 14 }),
      S.rod([0, 0.3, 0.1], [0, 0.03, -0.3], 0.024, Gv, 14),
      S.rod([0, 0.3, 0.1], [0, 0.98, 0], 0.027, Gv, 16),
    ];
    const semelles = [[-0.32, 0.28], [0.32, 0.28], [0, -0.3]].map(([x, z]) => S.cyl(0.055, 0.012, Gv, { seg: 24, pos: [x, 0.006, z] }));
    const bague = S.cyl(0.036, 0.06, 'darkSteel', { pos: [0, 0.62, 0.03] });
    pieces.push(['E', S.group(...tubes, ...semelles, bague), [0, -0.35, 0]]);
  }
  // Pupitre jaune et dessus noir, incliné vers l'opérateur.
  const pupitre = S.group();
  pupitre.position.set(0, 1.04, 0.02);
  pupitre.rotation.x = 12 * DEG;
  const dans = (o) => { const g = S.group(o); g.position.copy(pupitre.position); g.rotation.copy(pupitre.rotation); return g; };
  const coffre = S.group(S.box(0.4, 0.13, 0.3, J, { r: 0.012 }), S.box(0.38, 0.006, 0.28, matiere('noirMat'), { pos: [0, 0.066, 0] }), S.box(0.42, 0.34, 0.02, J, { r: 0.006, pos: [0, 0.22, -0.16] }));
  pieces.push(['G', dans(coffre), [0, 0, -0.4]]);
  // A : écran tactile, dressé à l'arrière du pupitre.
  pieces.push(['A', dans(S.group(S.box(0.38, 0.3, 0.035, matiere('noirMat'), { r: 0.006, pos: [0, 0.23, -0.132] }), S.box(0.3, 0.22, 0.004, matiere('ecran'), { pos: [0, 0.235, -0.113] }))), [0, 0.45, 0]]);
  // B : bouton de réglage ; C : levier de commande ; D : arrêt d'urgence.
  pieces.push(['B', dans(S.group(S.cyl(0.036, 0.03, 'black', { seg: 28, pos: [-0.1, 0.085, 0.02] }), S.cyl(0.042, 0.008, 'black', { seg: 28, pos: [-0.1, 0.072, 0.02] }))), [-0.25, 0.3, 0.2]]);
  pieces.push(['C', dans(S.group(S.cyl(0.04, 0.008, 'steel', { seg: 24, pos: [0.11, 0.072, 0.02] }), S.cyl(0.03, 0.03, 'rubber', { r2: 0.014, pos: [0.11, 0.09, 0.02] }), S.cyl(0.011, 0.09, 'black', { pos: [0.11, 0.145, 0.02] }), S.cyl(0.018, 0.05, 'black', { pos: [0.11, 0.2, 0.02] }))), [0.3, 0.3, 0.2]]);
  pieces.push(['D', dans(S.group(S.cyl(0.03, 0.022, J, { seg: 24, pos: [0.02, 0.078, 0.09] }), S.cyl(0.024, 0.02, matiere('rouge'), { seg: 24, pos: [0.02, 0.098, 0.09] }))), [0, 0.3, 0.4]]);
  // F : extincteur, sur le support du tableau (manuel RHS, 6.2.1).
  pieces.push(['F', S.group(S.cyl(0.055, 0.32, matiere('rouge'), { seg: 28, pos: [0, 0.78, 0.1] }), S.cyl(0.02, 0.05, 'darkSteel', { pos: [0, 0.96, 0.1] }), S.box(0.02, 0.012, 0.08, 'black', { pos: [0, 0.99, 0.12] })), [0.4, 0, 0.3]]);
  return pieces;
}

/** Panneau de commande à deux mains et pédale (manuel RHS, 7.1 et 7.3) : [[repère, objet, éclaté], …]. */
export function bimanuelle(S) {
  const N = matiere('noirMat');
  const pieces = [];
  const y = 0.95;
  const pied = S.group(S.box(0.4, 0.008, 0.4, N, { pos: [0, 0.004, 0] }), S.rod([0, 0, 0], [0, y - 0.05, 0], 0.022, N, 16));
  const boitier = S.box(0.46, 0.1, 0.16, N, { r: 0.008, pos: [0, y, 0] });
  pieces.push(['C', S.group(pied, boitier), [0, -0.3, 0]]);
  // A : arrêt d'urgence, au milieu.
  pieces.push(['A', S.group(S.cyl(0.03, 0.02, matiere('jaune'), { seg: 24, pos: [0, y + 0.06, 0] }), S.cyl(0.022, 0.022, matiere('rouge'), { seg: 24, pos: [0, y + 0.08, 0] })), [0, 0.3, 0]]);
  // B : deux boutons opérateur sous leur visière (à actionner des deux mains).
  for (const k of [-1, 1]) {
    const x = k * 0.17;
    const bouton = S.cyl(0.035, 0.03, N, { seg: 24, r2: 0.03, pos: [x, y + 0.065, 0] });
    const visiere = S.at(S.extrude(Array.from({ length: 17 }, (_, i) => { const a = (i / 16) * Math.PI; return [Math.cos(a) * 0.085, Math.sin(a) * 0.085]; }), 0.006, N), [x, y + 0.115, -0.02], [-Math.PI / 2, 0, 0]);
    const dos = S.box(0.17, 0.065, 0.006, N, { pos: [x, y + 0.085, -0.06] });
    pieces.push(['B', S.group(bouton, visiere, dos), [k * 0.25, 0.25, 0]]);
  }
  // P : pédale d'arrêt des fonctions automatiques, posée au sol.
  pieces.push(['P', S.group(S.box(0.1, 0.02, 0.2, N, { r: 0.004, pos: [0.42, 0.01, 0.1] }), S.at(S.box(0.09, 0.016, 0.17, matiere('rouge'), { r: 0.004 }), [0.42, 0.045, 0.1], [-8 * DEG, 0, 0])), [0.3, 0, 0.2]]);
  return pieces;
}

// ------------------------------------------------------------------ assemblages

const poser = (api, pieces) => pieces.forEach(([ref, o, e]) => api.part(ref, o, e));
const unir = (S, pieces, pos = null, rotY = 0) => {
  const g = S.group(...pieces.map((p) => p[1]));
  if (pos) g.position.set(...pos);
  g.rotation.y = rotY;
  return g;
};

/** P01 : la place de forage — foreuse à plat avec son manipulateur, groupe de puissance, tableau de bord, bimanuelle. */
export function P01(api) {
  const { S } = api;
  const { pieces, P } = uniteForage(S, { ...POSE_PLAT, tete: -0.3, poulieRepliee: true });
  api.part('1', S.group(...pieces.map((p) => p[1])), [0, 0, 0.9]);
  const rhs = unir(S, manipulateur(S), [P.pivot[0], P.pivot[1], 0]);
  api.part('2', rhs, [0, 0.3, -1.1]);
  // Disposition des unités (4.1.1) : groupe de puissance d'un côté, opérateur de l'autre, hors de la zone de danger.
  api.part('3', unir(S, groupePuissance(S), [-0.4, 0, 3.0], Math.PI), [0, 0, 0.8]);
  api.part('4', unir(S, tableauBord(S), [-2.6, 0, -2.5], Math.PI * 0.85), [-0.5, 0, -0.5]);
  api.part('5', unir(S, bimanuelle(S), [-1.7, 0, -2.6], Math.PI * 0.95), [0.2, 0, -0.7]);
  return { view: { dir: [-0.62, 0.42, -0.66] } };
}

/** P02 : unité de forage, glissière inclinée, console murale au sol et jambes arrière posées (figure 2.4). */
export function P02(api) {
  poser(api, uniteForage(api.S, { ...POSE_INCLINEE, jambes: true }).pieces);
  return { view: { dir: [0.45, 0.35, 0.82] } };
}

/** P03 : manipulateur de tiges RHS seul, tige en main (figure 4.3 du manuel RHS). */
export function P03(api) {
  for (const [ref, o, e] of manipulateur(api.S)) {
    const g = api.S.group(o);
    g.position.set(1.4, 0.3, 0.4);
    api.part(ref, g, e);
  }
  return { view: { dir: [-0.6, 0.45, -0.66] } };
}

export function P04(api) {
  poser(api, groupePuissance(api.S));
  return { view: { dir: [0.75, 0.35, 0.56] } };
}

export function P05(api) {
  poser(api, tableauBord(api.S));
  return { view: { dir: [0.35, 0.3, 0.89] } };
}

export function P06(api) {
  poser(api, bimanuelle(api.S));
  return { view: { dir: [0.3, 0.45, 0.84] } };
}

export default { P01, P02, P03, P04, P05, P06 };
