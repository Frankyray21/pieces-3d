// Repères et cotes communes de la foreuse DR Fabrication DR600-MU (manuel de pièces DR-MU-108-20, 27 pages).
//
// UNITÉS : mètres (IN = 0,0254 m). Angles en radians.
//
// REPÈRE FOREUSE (P002) : origine au sol, au milieu de l'empattement, dans le plan médian du châssis ;
//   X vers l'avant (côté tête de rotation et serre-tiges, à l'opposé du compartiment moteur) ; Y vers le haut ;
//   Z vers la droite quand on regarde vers l'avant (repère direct).
//   Pose de référence = position de transport de la couverture (page 1) : table de rotation à 0°, table
//   coulissante rentrée, plaque de tilt à plat, mât couché vers l'avant, tête avancée près du serre-tiges.
//
// Chaque assemblage est construit dans son REPÈRE LOCAL décrit ci-dessous ; sauf mention, c'est le repère
// foreuse (posé à l'identité par P002). Les fichiers parts/Pxxx.js lisent leurs cotes d'interface ici.
//
// SOURCES ET CONFIANCE :
//   [manuel]  désignation ou cote écrite dans le manuel (mât de 102 po, course d'avance de 40 po, pneus 7.00-15,
//             visserie et roulements désignés) ;
//   [norme]   dimension normalisée d'une pièce désignée ;
//   [mesure]  proportion mesurée sur un dessin (couverture p. 1, vues p. 2 à 27) : précision de 10 à 15 % ;
//   [estimé]  choix raisonné faute de cote.
// Le manuel n'a AUCUN plan d'encombrement : toutes les cotes d'ensemble ci-dessous sont [mesure] ou [estimé],
// calées sur le mât de 102 po et le pneu 7.00-15.

export const IN = 0.0254;

// ---------------------------------------------------------------------------------------------------------
// Roues et châssis (P005 ; boîtes de roue P006, kit de pneus P011, jacks de coin P012).
export const ROUE = {
  x: [0.775, -0.775], // essieux avant et arrière (empattement 1,55 m) [mesure]
  r: 0.36, // rayon du pneu ORCA 7.00-15 (Ø ≈ 0,72 m) [norme, pneu plein]
  rJante: 0.19, // jante de 15 po [norme]
  larg: 0.19, // largeur d'un pneu [norme : 7 po]
  zInt: 0.41, zExt: 0.62, // plans médians des roues intérieure et extérieure (jumelées) [estimé]
};
ROUE.y = ROUE.r; // axe des roues

export const CHASSIS = {
  x0: -1.32, x1: 1.4, // bouts du châssis FA001 [mesure]
  z: 0.29, // demi-largeur entre les roues [estimé]
  y0: 0.3, top: 0.6, // dessous et dessus [mesure]
  // Slew drive HB-018 de la table (P005 rep. 2), axe vertical, posé sur le dessus du châssis à l'avant.
  slew: { x: 0.95, z: 0, top: 0.7, r: 0.27 }, // dessus de la couronne = dessous de la table inférieure [mesure]
  // Jacks de coin (P012, 4) : axe du tube [mesure]. Sabot relevé à 0,10 m du sol en transport.
  jack: { x: [1.3, -1.22], z: 0.5, yPied: 0.1 },
};

// ---------------------------------------------------------------------------------------------------------
// Compartiment moteur PA076 (P003), repère foreuse. Boulonné à l'arrière du châssis (face avant en x1).
export const COMPART = {
  x0: -3.15, x1: -1.32, // arrière et avant [mesure]
  z: 0.6, // demi-largeur [mesure]
  y0: 0.22, top: 1.7, // dessous (chanfreiné) et toit [mesure]
  // Crochets de remorquage à l'arrière (couverture) : le timon FA006 (P002 rep. T) s'y accroche.
  crochet: { x: -3.15, y: 0.36, z: 0.25 },
  // Bras d'appui du mât en transport (couverture) : dépasse vers l'avant jusqu'à xAppui, sous le mât.
  xAppui: -0.45,
};

// ---------------------------------------------------------------------------------------------------------
// Tables (repère foreuse, table à 0°, coulisse rentrée).
// Table de rotation inférieure GA007 (P015) : tourne sur le slew drive du châssis.
export const TABLE_INF = { x0: 0.45, x1: 2.0, z: 0.4, y0: 0.7, top: 0.78 }; // [mesure]
// Table supérieure GA013 (P014) : coulisse le long de X sur la table inférieure (plaques d'usure).
export const TABLE_SUP = {
  x0: 0.75, x1: 2.05, z: 0.4, y0: 0.78, top: 0.92, // [mesure]
  pivotTilt: { x: 1.95, y: 0.9, z: 0.33 }, // axes des pins de base du tilt GA009 (±z) [mesure]
  ancrageVerin: { x: 0.95, y: 0.88, z: 0.35 }, // chapes arrière des vérins de tilt (±z) [mesure]
};

// Capots (P013), repère foreuse.
export const CAPOTS = {
  chassis: { x0: -1.3, x1: 0.3, z: 0.45, y0: 0.6, top: 1.0 }, // Frame Hood FA020 [mesure]
  table: { x0: 0.25, x1: 1.1, z: 0.42, y0: 0.92, top: 1.18 }, // Slide Table Hood FA021, arrière en pente [mesure]
};

// ---------------------------------------------------------------------------------------------------------
// Système de tilt GA010 (P026), repère foreuse, plaque à plat (transport).
// La plaque pivote sur les deux pins de base (TABLE_SUP.pivotTilt), poussée par les deux vérins de tilt ;
// elle porte le twin slew drive HJ-031 (axe perpendiculaire à la plaque : vertical en transport), dont la
// couronne porte l'unité de retenue du mât GA011 (P016 rep. 11).
export const TILT = {
  axe: { x: 1.4, z: 0 }, // axe du twin slew drive [mesure]
  plaqueTop: 1.03, ep: 0.03, // dessus et épaisseur de la plaque [estimé]
  slewTop: 1.17, slewR: 0.24, // dessus de la couronne = dessous du disque de l'unité de retenue [estimé]
  oreilleVerin: { x: 1.8, y: 0.95, z: 0.35 }, // oreilles de la plaque où poussent les vérins (±z) [mesure]
};

// ---------------------------------------------------------------------------------------------------------
// Mât MA021 (P016), repère foreuse, mât couché le long de X, pied (base du serre-tiges) vers l'avant.
// Section du mât : boîte w (Z) × h (Y) ; la tête coulisse sur sa face +Z ; l'unité de retenue GA011 le tient par
// sa face −Z (6 clamps MP0007) ; son disque horizontal est boulonné sur le twin slew drive ; le treuil wireline
// est boulonné sur la bride de l'unité de retenue, du côté −Z.
export const MAT = {
  x0: 0.0, x1: 2.59, // tête (kit de poulie) et pied : 102 po [manuel]
  y: 1.34, z: 0.24, // centre de la section [estimé]
  w: 0.2, h: 0.28, // section [mesure]
  course: 40 * IN, // course du vérin d'avance HF-026 [manuel d'opération]
  retenue: { x0: 0.65, x1: 2.15, bride: { z: -0.3, x: [0.75, 1.55], y: [1.2, 1.76] } }, // GA011 [mesure]
};
// Axe de forage (parallèle au mât, du côté +Z).
export const AXE = { y: MAT.y, z: 0.6 };

// Unité de rotation MA029 (P018). REPÈRE LOCAL : origine sur l'axe de la broche, au centre du carter de tête ;
// +X = sens du forage (vers le mandrin, le serre-tiges et le trou) ; Y vers le haut ; face d'appui sur la table
// de forage MA023 dans le plan local z = −mountZ. Le mandrin (P019) ne doit pas dépasser x = +0,80 local.
export const TETE = { pos: [1.45, AXE.y, AXE.z], mountZ: 0.2 };
// Serre-tiges 55-1500 (P020). REPÈRE LOCAL : origine sur l'axe, sur la face d'appui contre la base 55-4000 ;
// corps vers −X (longueur ≤ 0,32) ; +X = sens du forage.
export const SERRE = { pos: [MAT.x1, AXE.y, AXE.z] };
// Treuil wireline 206-100 (P024). REPÈRE LOCAL : celui du dessin (treuil posé sur sa base, plan d'appui y = 0,
// Y vers le haut, axe du tambour le long de Z local, origine au centre de l'empreinte de la base) ; empreinte
// ≤ 0,80 (X) × 0,56 (Z). Posé debout contre la bride de GA011 : +Y local → −Z foreuse, +Z local → +Y foreuse.
export const TREUIL = { pos: [1.15, 1.48, MAT.retenue.bride.z - 0.012], rot: [-Math.PI / 2, 0, 0] };

// ---------------------------------------------------------------------------------------------------------
// Objets posés à part dans P002.
export const ECRAN = { pos: [-0.3, 0, 1.75], rot: [0, -Math.PI / 2, 0] }; // P027 : pied de l'écran, au sol, à droite
// P027 REPÈRE LOCAL : origine au sol au centre du pied, Y vers le haut, écran tourné vers +X local.
