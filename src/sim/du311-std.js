// Description mécanique du DU311 s/n 10703 pour la simulation (hors site) :
// corps mobiles et liaisons, commandes (débattements, vitesses), verrouillages,
// positions prédéfinies et translation du porteur articulé. Les axes viennent des
// constantes des modèles (layout.js, slide.js, feed.js, reardeck.js) : modifier un
// modèle déplace la liaison correspondante.
// Vitesses : elles découlent du circuit hydraulique (débits des tiroirs, sections
// des vérins, cylindrées) ; données du manuel de pièces quand il les donne, sinon
// estimations signalées comme telles.
import { AXLE, WHEEL } from '../models/du311-std/layout.js';
import { SLIDE } from '../models/du311-std/slide.js';
import { FEED } from '../models/du311-std/feed.js';
import { feedToMachine as fm } from '../models/du311-std/machine.js';
import { REEL, DRIVE } from '../models/du311-std/reardeck.js';
import { IN, LPM } from './hydraulics.js';
import { POUCE_T } from '../models/du311-std/parts/P108.js';
// alias : _carousel.js exporte aussi un STINGER (encoche du carrousel)
import { STINGER as VERIN_ELINDE } from '../models/du311-std/parts/P064.js';
import { CENT } from '../models/du311-std/parts/_feedcent.js';
import { BORD_ENTONNOIR } from '../models/du311-std/parts/P034.js';

const DEG = Math.PI / 180;
const C = FEED.car, K = FEED.clamp;

// ---------------------------------------------------------------- géométrie du carrousel

const T = FEED.transfer; // alvéole atteinte par les bras de serrage (repère de l'avance)
// Angle d'un vecteur (x, z) autour de +Y, dans le sens des rotations three.js.
const ang = (x, z) => Math.atan2(-z, x);
const CLAMP_IN = ang(T[0] - K.x, T[1] - K.z) - ang(0 - K.x, FEED.AX - K.z); // bras dans le carrousel
// Axe du pouce pivotant (repère de l'avance) : point POUCE_T du bras posé à l'axe de forage (comme dans P108).
const POUCE = (() => {
  const th = Math.atan2(-(FEED.AX - K.z), -K.x), [tx, tz] = POUCE_T;
  return [K.x + Math.cos(th) * tx + Math.sin(th) * tz, K.z - Math.sin(th) * tx + Math.cos(th) * tz];
})();
/** Rotation du carrousel qui amène l'alvéole k au point de transfert (alvéole 1 : 0). */
export const carouselAngle = (k) => -(k * 2 * Math.PI) / 17;

// ---------------------------------------------------------------- appui du mât sur son support

// Pour la translation, le mât est à l'horizontale et repose sur le support (manuel de l'utilisateur p. 161), l'avance
// placée dans le support (p. 159) : berceau en V du support de mât P228, repère 6. Le basculement va de l'horizontale à
// 15° au-delà de la verticale (déchargement de 105°, p. 173) : butées à 90° (horizontale) et à -15° (BODIES).
// Dans le modèle 3D, le dessous du mât touche le berceau avant l'horizontale, sauf avance très sortie (le manuel ne cote
// ni la hauteur du support ni celle du pivot de basculement) : le mât s'arrête à l'angle de contact mesuré sur le modèle
// (APPUI), posé sur le berceau. Écart au manuel, en attendant une correction de la géométrie : couché, le mât n'est à
// l'horizontale que l'avance sortie de 0,155 m ou plus, et il ne repose alors pas sur le berceau (poutre d'avance P058 à
// 36 mm au-dessus, à la butée).
// Mesure : triangles du mât (pièces portées par le basculement) et du berceau tramés sur une grille de 2,5 mm du plan
// horizontal (1 mm pour vérifier), angle où le jeu s'annule trouvé par dichotomie, tous les 5 mm d'extension.
// APPUI : [extension de l'avance (m), angle de contact (°)], Swing et Mast Slide à 0, angles arrondis vers le bas.
// Pièce du mât qui touche : poutre d'avance P058 ou bloc de distributeurs P140 jusqu'à 0,09 m, cadre du carrousel P098
// au-delà. Dans les rampes (-0,165 à -0,14, 0,065 à 0,11 et 0,14 m), la pièce bute contre le flanc du berceau au lieu de
// se poser dessus. Au-delà de 90° (avance sortie de 0,155 m ou plus), le contact est hors d'atteinte.
// Mesures à refaire si la glissière, P058, P098, P140 ou P228 changent (vérifiées par check-sim.mjs, 3 bis).
const APPUI = [
  [-0.251, 91.12], [-0.17, 91.09], [-0.165, 90.78], [-0.16, 90.41], [-0.155, 90.04], [-0.15, 89.66], [-0.145, 89.27],
  [-0.14, 88.89], [-0.135, 88.63], [-0.02, 88.63], [-0.015, 88.4], [-0.01, 88.26], [0.06, 88.33], [0.065, 88.03],
  [0.07, 87.55], [0.075, 87.08], [0.08, 86.63], [0.085, 86.18], [0.09, 85.75], [0.095, 85.55], [0.1, 85.32],
  [0.105, 84.9], [0.11, 84.49], [0.115, 84.31], [0.135, 84.31], [0.14, 84.07], [0.145, 83.81], [0.46, 83.81],
  [0.465, 83.46], [0.47, 83.2], [0.475, 83.13], [0.74, 83.13],
];
/** Points de mesure de l'appui : [extension de l'avance (m), basculement au contact (rad)] (vérifications). */
export const POINTS_APPUI = APPUI.map(([e, a]) => [e, a * DEG]);
/** Basculement (rad) où le mât centré touche son support, pour une extension de l'avance (m) : entre deux mesures, la
 *  plus petite des deux (la pièce qui touche peut changer entre elles). */
export function tiltAppui(ext) {
  let i = 0;
  while (i < APPUI.length - 2 && ext > APPUI[i + 1][0]) i++;
  return Math.min(APPUI[i][1], APPUI[i + 1][1]) * DEG;
}
// Mât décalé (Swing, Mast Slide) : selon le côté et l'extension, il touche plus tôt (sur un flanc du V ou un bord du
// berceau), au même angle ou plus tard. Mesures (mêmes trames) : à l'extension de translation, 0,68° plus tôt par
// degré de Swing d'un côté, 0,71° plus tard de l'autre, et 0,028° par millimètre de Mast Slide ; plus tôt de 6,77° au
// plus sur les décalages essayés (Swing sur 360° par pas de 2,5 à 5°, Mast Slide sur toute sa course, extension sur
// toute sa course). Pire cas : avance tournée de 140 à 175° et sortie de 0,175 m ou plus, bras de serrage P108 en
// dessous, contact à 84,32° au lieu de 91,09°.
// Le simulateur retient le cas le plus défavorable, sans le signe (|Swing|, |Mast Slide|), arrondi vers le haut :
// 0,7° par degré, 0,03° par millimètre, 7° au plus. Le mât décalé s'arrête donc au-dessus du berceau, jamais dedans ;
// Swing et Mast Slide sont libres une fois le mât relevé de 7° au-dessus de son support.
export const DECALE_APPUI = { roll: 0.7, shift: 30, max: 7 * DEG }; // ° par °, ° par m, rad
/** Part de l'enfoncement due au décalage du mât (rad). */
export const decalageAppui = (v) => Math.min(DECALE_APPUI.max, DECALE_APPUI.roll * Math.abs(v('roll')) + DECALE_APPUI.shift * DEG * Math.abs(v('shift')));
// Mât centré, posé sur son support : décalage de moins de 0,05° (Swing à -90.0 à l'écran et Mast Slide à moins de
// 1,7 mm de sa position de transport, soit moins de 2 mm de jeu au berceau). Plus décalé, le mât arrêté par
// decalageAppui reste au-dessus du berceau (estimation de la tolérance : le manuel n'en donne pas).
export const CENTRE_APPUI = 0.05 * DEG;
/**
 * Enfoncement du mât dans son support (rad) pour les valeurs v(corps) du rig : positif, le mât entrerait dans le
 * berceau (un mouvement qui l'augmente s'arrête : pilote du simulateur, simulation de la page du modèle).
 */
export const appuiSupport = (v) => v('tilt') - tiltAppui(v('ext')) + decalageAppui(v);
// Pose de translation : estimation, le manuel ne cote pas l'extension de l'avance (mât à l'horizontale reposant sur le
// support, avance placée dans le support, p. 159 et 161). Avance rentrée à 0,3 m (dans la course de 39 po, p. 175) :
// cadre du carrousel P098 (de l'avance) posé à plat sur le berceau, mât centré, Dump à 6,2° à l'écran (90° moins le
// basculement). Autres poses évaluées sur le modèle :
// - avance sortie de 0,155 à 0,251 m (contact à 90,04-91,12°, au-delà de la butée) : mât à l'horizontale, en butée,
//   mais la poutre P058 reste à 36 mm au-dessus du berceau, non posée ;
// - avance sortie de 0,14 à 0,15 m : P058 bute contre le flanc du berceau à 88,89-89,66°, 47 à 72 mm au-dessus du fond ;
// - avance entre -0,135 et -0,02 m : bloc de distributeurs P140 posé à 88,63° (Dump à 1,4°), mais le cadre de la
//   glissière (P170, repère 17) entre de 166 mm dans les garde-boue du porteur (P292, repères 51 et 52), contre 120 mm
//   à 0,3 m, et d'autres pièces du porteur sont touchées (limite connue de la géométrie, check-sim.mjs, 3 bis).
export const EXT_TRANSPORT = 0.3;
export const TILT_APPUI = tiltAppui(EXT_TRANSPORT);
/** Mât couché pour rouler : à l'horizontale, sur son support (p. 161) ; à 5° près (tolérance du simulateur, le manuel n'en donne pas). */
export const matCouche = (v) => v('tilt') > TILT_APPUI - 5 * DEG;

// ---------------------------------------------------------------- corps et liaisons

export const BODIES = [
  // porteur : articulation centrale (braquage), roues, stabilisateurs
  { name: 'front', parent: 'chassis', type: 'rev', axis: [0, 1, 0], origin: [0, 0, 0], min: -35 * DEG, max: 35 * DEG },
  ...[['wFL', 'front', AXLE.front, -1], ['wFR', 'front', AXLE.front, 1], ['wRL', 'chassis', AXLE.rear, -1], ['wRR', 'chassis', AXLE.rear, 1]]
    .map(([name, parent, x, s]) => ({ name, parent, type: 'rev', axis: [0, 0, 1], origin: [x, AXLE.y, s * WHEEL.z] })),
  { name: 'jackL', parent: 'chassis', type: 'pri', axis: [0, 1, 0], min: 0, max: 0.18 },
  { name: 'jackR', parent: 'chassis', type: 'pri', axis: [0, 1, 0], min: 0, max: 0.18 },
  { name: 'outL', parent: 'front', type: 'pri', axis: [0, 1, 0], min: 0, max: 0.24 },
  { name: 'outR', parent: 'front', type: 'pri', axis: [0, 1, 0], min: 0, max: 0.24 },
  // glissière : basculement du cadre, translation latérale, actionneur rotatif
  // basculement : de l'horizontale (90°) à 15° au-delà de la verticale (-15°), déchargement de 105° (p. 173) ; couché,
  // le mât s'arrête avant sur son support (appuiSupport : pilote du simulateur, simulation de la page du modèle)
  { name: 'tilt', parent: 'front', type: 'rev', axis: [0, 0, 1], origin: [SLIDE.pivot.x, SLIDE.pivot.y, 0], min: -15 * DEG, max: 90 * DEG },
  // glissement : 30 po (762 mm) au total (manuel de l'utilisateur p. 98 et 172 ; vérins P178 de 30 po) ;
  // la glissière est dessinée à 267 mm de sa butée gauche (vérins P178 sortis de 267 mm au repos)
  { name: 'shift', parent: 'tilt', type: 'pri', axis: [0, 0, 1], min: -0.267, max: 0.495 },
  { name: 'roll', parent: 'shift', type: 'rev', axis: [1, 0, 0], origin: [SLIDE.rot.x, SLIDE.rot.y, 0], min: -180 * DEG, max: 180 * DEG },
  // avance : extension sur le MCP, course de la tête, rotation de la broche
  // extension de l'avance : 39 po (991 mm) au total (p. 175), dans la course du vérin P158 (sorti de 251 mm au repos) ;
  // fond du vérin au support du haut du cadre du carrousel, tige à la chape du bas de la plaque du MCP (p. 98, 156 et
  // 160) : le vérin raccourcit quand l'avance sort (ext diminue, pied du mât vers le sol) et s'allonge quand elle rentre
  { name: 'ext', parent: 'roll', type: 'pri', axis: [0, 1, 0], min: -0.251, max: 0.74 },
  { name: 'feed', parent: 'ext', type: 'pri', axis: [0, 1, 0], min: -2.05, max: 0 },
  { name: 'spin', parent: 'feed', type: 'rev', axis: [0, 1, 0], origin: fm([0, 0, FEED.AX]) },
  // carrousel, bras de serrage, élindes, plaque coulissante
  { name: 'carousel', parent: 'ext', type: 'rev', axis: [0, 1, 0], origin: fm([C.x, 0, C.z]) },
  { name: 'clamp', parent: 'ext', type: 'rev', axis: [0, 1, 0], origin: fm([K.x, 0, K.z]), min: Math.min(CLAMP_IN, 0), max: Math.max(CLAMP_IN, 0) },
  // élindes gauche et droite indépendantes (« Les élindes supérieure, inférieure, gauche et droite fonctionnent
  // indépendamment », p. 176 ; soupapes 7 à 10 de la rangée de configuration, p. 104) : un vérin P064 par côté, deux
  // tiges indépendantes chacun (p. 95, repère 8). R = droite de la machine (+Z, STINGER_PLACES[0] de P064) ; L = gauche
  // (−Z, côté carrousel, STINGER_PLACES[1]).
  // Course : 24 po (610 mm) par tige, en haut comme en bas (STINGER.stroke de P064 : vérin « STINGER CYLINDER - 6FT »
  // CX036209 symétrique, mêmes pièces aux deux bouts, CX077007-003 à -006, manuel de pièces p. 64-65). La p. 176 du
  // manuel de l'utilisateur donne 72 po en haut et 24 po en bas, mais pour un mât de 10 pi ; ce mât est de 12 pi
  // (tiges de 6 pi, p. 95) : la course vient du vérin, pas de cette page.
  ...['L', 'R'].flatMap((c) => [
    { name: `stingUp${c}`, parent: 'ext', type: 'pri', axis: [0, 1, 0], min: 0, max: VERIN_ELINDE.stroke },
    { name: `stingDn${c}`, parent: 'ext', type: 'pri', axis: [0, -1, 0], min: 0, max: VERIN_ELINDE.stroke },
  ]),
  { name: 'slip', parent: 'ext', type: 'pri', axis: [0, 0, 1], min: 0, max: 0.1 }, // vers -X de l'avance
  // pouce pivotant des deux bras de serrage (P108, repère 13, et son petit vérin) : 0 = gueule fermée sur la
  // tige (mâchoires P088), -100° = gueule grande ouverte (la tige entre ou sort de la fourche)
  { name: 'pouce', parent: 'clamp', type: 'rev', axis: [0, 1, 0], origin: fm([POUCE[0], 0, POUCE[1]]), min: -100 * DEG, max: 0 },
  // mâchoires du guide-mèche (P048 dans leurs tubes P036, vérins de centrage CM47360) : 0 = fermées
  // (alésage Ø 3,56 po), jusqu'à l'ouverture maximale de 8 3/4 po (222 mm, p. 94) ; ouvertes au départ
  { name: 'cjawA', parent: 'ext', type: 'pri', axis: [0, 0, -1], min: 0, max: 0.0658, value: 0.0658 },
  { name: 'cjawB', parent: 'ext', type: 'pri', axis: [0, 0, 1], min: 0, max: 0.0658, value: 0.0658 },
  // pont arrière : enrouleur de câble, volant du surpresseur, poulie du moteur
  { name: 'reel', parent: 'chassis', type: 'rev', axis: [1, 0, 0], origin: [REEL.x, REEL.y, 0] },
  { name: 'flywheel', parent: 'chassis', type: 'rev', axis: [0, 0, 1], origin: [DRIVE.x, DRIVE.yComp, DRIVE.z] },
  { name: 'sheave', parent: 'chassis', type: 'rev', axis: [0, 0, 1], origin: [DRIVE.x, DRIVE.yMotor, DRIVE.z] },
];

// Pièces de la tête de rotation (sous-assemblage P050 repris du TVK) qui tournent
// avec la broche : raccord d'usure, insert cannelé, piston cannelé.
export const RULES = [
  { path: ['8', '4', '3'], body: 'spin' },
  { path: ['8', '4', '5'], body: 'spin' },
  { path: ['8', '4', '1'], body: 'spin' },
  // poulie du surpresseur Le Roi (P416 → P420 → P430 → P432 → P434 : poulie 9,
  // clavette 19, rondelle 20, rondelle frein 21, vis 22) : tourne avec le volant
  ...['9', '19', '20', '21', '22'].map((ref) => ({ path: ['9', '7', '3', '10', '4', ref], body: 'flywheel' })),
];

// ---------------------------------------------------------------- commandes

// Une commande pilote un ou plusieurs corps vers une consigne ; chaque corps est
// une fonction hydraulique (section de distributeur, voir HYDRAULICS). scale / unit :
// affichage (degrés, mm…).
export const CONTROLS = [
  { group: 'Porteur', items: [
    { id: 'front', label: 'Direction (articulation)', scale: 1 / DEG, unit: '°', digits: 0 },
    { id: 'jacks', label: 'Stabilisateurs arrière (levée)', bodies: ['jackL', 'jackR'], scale: 1000, unit: 'mm', digits: 0 },
    { id: 'outriggers', label: 'Stabilisateurs avant (levée)', bodies: ['outL', 'outR'], scale: 1000, unit: 'mm', digits: 0 },
  ] },
  { group: 'Glissière', items: [
    { id: 'tilt', label: 'Basculement du cadre', scale: 1 / DEG, unit: '°', digits: 0 },
    { id: 'shift', label: 'Translation latérale', scale: 1000, unit: 'mm', digits: 0 },
    { id: 'roll', label: "Rotation de l'avance", scale: 1 / DEG, unit: '°', digits: 0 },
  ] },
  { group: 'Avance', items: [
    { id: 'ext', label: "Extension de l'avance (MCP)", scale: 1000, unit: 'mm', digits: 0 },
    { id: 'feed', label: 'Course de la tête de rotation', scale: 1000, unit: 'mm', digits: 0 },
    // curseur commun aux quatre élindes (page de développement) ; le simulateur les mène une à une
    { id: 'stingers', label: 'Vérins d’élinde', bodies: ['stingUpL', 'stingUpR', 'stingDnL', 'stingDnR'], scale: 1000, unit: 'mm', digits: 0 },
    { id: 'slip', label: 'Plaque coulissante (ouverture)', scale: 1000, unit: 'mm', digits: 0 },
  ] },
  { group: 'Carrousel', items: [
    { id: 'clamp', label: 'Bras de serrage (vers le carrousel)', scale: -1 / DEG, unit: '°', digits: 0 },
  ] },
];

export const SPEEDS = {
  sheave: 2 * Math.PI * 2, // rad/s affichés (vitesse réelle ~30 tr/s, trop rapide à l'écran)
};

// ---------------------------------------------------------------- verrouillages

// Chaque règle peut bloquer un sens de mouvement d'une commande ; message affiché (msg en français,
// msgEn en anglais pour le simulateur de l'opérateur ; la page sim.html lit msg).
// v(id) : valeur courante d'un corps.
export const INTERLOCKS = [
  { cmd: 'drive', when: (v) => v('jackL') < 0.17 || v('jackR') < 0.17 || v('outL') < 0.23 || v('outR') < 0.23,
    msg: 'Translation bloquée : relever les stabilisateurs avant et arrière.',
    msgEn: 'Tramming blocked: raise the front and rear outriggers.' },
  { cmd: 'feed', dir: -1, when: (v) => v('feed') <= -0.2 && Math.abs(v('clamp')) < Math.abs(CLAMP_IN) * 0.6,
    msg: "Tête bloquée : écarter les bras de serrage de l'axe de forage avant de descendre.",
    msgEn: 'Head blocked: move the clamp arms off the drill axis before lowering.' },
  { cmd: 'clamp', dir: 1, when: (v) => v('feed') < -0.2 && Math.abs(v('clamp')) < Math.abs(CLAMP_IN) * 0.6 + 0.01,
    msg: "Bras bloqués : remonter la tête de rotation avant de ramener les bras sur l'axe.",
    msgEn: 'Arms blocked: raise the rotation head before bringing the arms back onto the drill axis.' },
  { cmd: 'carousel', when: (v) => Math.abs(v('clamp')) > Math.abs(CLAMP_IN) * 0.4,
    msg: 'Indexage bloqué : bras de serrage engagés dans le carrousel.',
    msgEn: 'Indexing blocked: clamp arms engaged in the carousel.' },
];
export const CLAMP_STROKE = CLAMP_IN;

// ---------------------------------------------------------------- circuit hydraulique

// Groupes de pompage (manuel : P334 groupe électrique, P246 moteur diesel), pompes,
// distributeurs Danfoss PVG 32 (P396, P400, P404, P148 ; débit nominal de chaque
// tiroir : 34,3 / 26,4 / 10,6 / 6,6 / 2,6 / 1,3 gal/min = 130 / 100 / 40 / 25 / 10 /
// 5 L/min) et actionneurs. L'affectation des sections aux fonctions n'est pas
// donnée par le manuel de pièces : elle est déduite des tiroirs (débit, type
// moteur ou vérin, commande proportionnelle ou tout-ou-rien) et des organes.
// src : origine de chaque valeur ; « estimé » quand le manuel ne la donne pas.
const ROT = 2 * Math.PI;
export const HYDRAULICS = {
  drivers: [
    { id: 'elec', label: 'Groupe de pompage électrique', kW: 44.7, rpm: 1780, src: 'P334 : moteur 60 HP, 575 V, 60 Hz (4 pôles, 1780 tr/min)' },
    { id: 'diesel', label: 'Moteur diesel Mercedes 904', kW: 130, rpm: 2000, src: 'Spécifications : 174 HP ; régime de travail estimé' },
  ],
  pumps: [
    { id: 'P1', label: 'Pompe 100 cm³ (forage)', driver: 'elec', cc: 100, pMax: 210, margin: 20, standby: 25, src: 'P334 : CP001047 ; pression maximale estimée (3000 psi)' },
    { id: 'P2', label: 'Pompe 74 cm³ (mise en place)', driver: 'elec', cc: 74, pMax: 210, margin: 20, standby: 25, src: 'P334 : CP001048 ; pression maximale estimée (3000 psi)' },
    { id: 'D1', label: 'Pompe 90 cm³ (translation)', driver: 'diesel', cc: 90, pMax: 414, margin: 0, standby: 20, src: 'P246 : CP000392 ; limiteurs 6000 psi' },
    { id: 'D2', label: 'Pompe 32 cm³ (direction)', driver: 'diesel', cc: 32, pMax: 175, margin: 10, standby: 15, src: 'P246 : CP000413 ; pression estimée' },
  ],
  // spool : débit nominal du tiroir (L/min) ; prop : commande proportionnelle (sinon tout-ou-rien)
  functions: [
    // distributeur de forage (pompe 100 cm³)
    { id: 'spin', label: 'Rotation de la tête', body: 'spin', pump: 'P1', spool: 130, prop: true, gravity: false,
      act: { type: 'mot', disp: 1.857e-3 / ROT }, src: '2 moteurs ME12 sur roue dentée (P050) ; cylindrée à la broche estimée pour 70 tr/min à 130 L/min (moteur standard : 0 à 70 tr/min, p. 95 et 181)' },
    { id: 'slip', label: 'Plaque coulissante', body: 'slip', pump: 'P1', spool: 10, prop: false, gravity: false,
      act: { type: 'cyl', n: 2, bore: 0.05, rod: 0.028, ram: 'slip' }, src: '2 vérins de plaque coulissante (P032) ; alésage du modèle 3D' },
    // distributeur d'avance
    { id: 'feed', label: "Vérin d'avance", body: 'feed', pump: 'P1', spool: 100, prop: true,
      act: { type: 'cyl', ported: true, bore: 3.125 * IN, rod: 1.75 * IN, g: 1 }, src: 'P070 : vérin à tiges creuses, piston Ø 3 1/8 po ; tiges estimées' },
    // distributeur de mise en place (pompe 74 cm³)
    { id: 'tilt', label: 'Basculement du cadre', body: 'tilt', pump: 'P2', spool: 25, prop: true,
      act: { type: 'cyl', n: 2, bore: 0.1, rod: 0.055, ram: 'dumpR' }, src: '2 vérins de basculement CX000675 (P168) ; alésage du modèle 3D' },
    { id: 'shift', label: 'Translation latérale', body: 'shift', pump: 'P2', spool: 25, prop: true,
      act: { type: 'cyl', n: 2, bore: 3.25 * IN, rod: 1.75 * IN, ram: 'shift' }, src: 'P178 : 2 vérins Ø 3,25 po × 30 po ; tige estimée' },
    { id: 'roll', label: "Rotation de l'avance", body: 'roll', pump: 'P2', spool: 5, prop: true,
      act: { type: 'mot', disp: 5e-3 / ROT }, src: 'Actionneur rotatif à crémaillères (P174), tiroir 1,3 gal/min ; cylindrée estimée (5 L/tour)' },
    { id: 'ext', label: "Extension de l'avance", body: 'ext', pump: 'P2', spool: 25, prop: true,
      act: { type: 'cyl', n: 1, bore: 4 * IN, rod: 2.25 * IN, ram: 'mcp' }, src: 'P158 : vérin Ø 4,00 po, tige Ø 2 1/4 po (p. 158)' },
    // une soupape par élinde (rangée de configuration, p. 104 : repères 7 à 10), une tige de vérin P064 chacune
    ...[['stingUpL', 'Élinde supérieure gauche'], ['stingDnL', 'Élinde inférieure gauche'], ['stingUpR', 'Élinde supérieure droite'], ['stingDnR', 'Élinde inférieure droite']]
      .map(([id, label]) => ({ id, label, body: id, pump: 'P2', spool: 25, prop: true,
        act: { type: 'cyl', n: 1, bore: 3.5 * IN, rod: 3 * IN, g: 1 }, src: 'P064 : un vérin stinger par côté, alésage 3 1/2 po et tige Ø 3 po (trousse de joints CX077007-SK « 3.5X3.0 », manuel de pièces p. 64-65) ; une soupape par élinde (p. 104, repères 7 à 10)' })),
    // stabilisateurs avant gauche et droit : une soupape chacun dans la rangée de configuration (p. 104, repères 1 et 2)
    ...[['outL', 'Stabilisateur avant gauche'], ['outR', 'Stabilisateur avant droit']]
      .map(([id, label]) => ({ id, label, body: id, pump: 'P2', spool: 25, prop: true, gravity: false, support: true,
        act: { type: 'cyl', n: 1, bore: 4 * IN, rod: 2.5 * IN, g: -1 }, src: 'P316, P324 (stabilisateurs avant) ; une soupape chacun (p. 104, repères 1 et 2) ; alésage estimé' })),
    // stabilisateurs arrière : une seule soupape pour les deux, dans la rangée de soupapes de déplacement du module
    // moteur (p. 107, repère 2), avec la direction (repère 1) : son débit se partage entre les deux vérins, simulés
    // chacun par une fonction de la moitié du tiroir (25 L/min au total, estimé : tiroir non relevé). Pompe : celle de
    // la direction (D2) ; le manuel ne dit pas quelle pompe du moteur diesel alimente cette rangée (pompe 13, p. 107 :
    // « principalement le déplacement et la configuration »).
    ...[['jackL', 'Stabilisateur arrière gauche'], ['jackR', 'Stabilisateur arrière droit']]
      .map(([id, label]) => ({ id, label, body: id, pump: 'D2', spool: 12.5, prop: true, gravity: false, support: true,
        act: { type: 'cyl', n: 1, bore: 4 * IN, rod: 2.5 * IN, g: -1 }, src: 'Une soupape pour les deux stabilisateurs arrière (p. 107, repère 2), débit partagé ; tiroir (25 L/min) et alésage estimés' })),
    // distributeur du carrousel (tout-ou-rien)
    { id: 'carousel', label: 'Indexage du carrousel', body: 'carousel', pump: 'P2', spool: 25, prop: false, gravity: false,
      act: { type: 'mot', disp: (25 * LPM) / (90 * DEG) }, src: 'Moteur Ross MG24 (P108) ; réduction estimée (90°/s)' },
    { id: 'clamp', label: 'Bras de serrage', body: 'clamp', pump: 'P2', spool: 25, prop: false, gravity: false,
      act: { type: 'cyl', n: 1, bore: 3 * IN, rod: 1.5 * IN, g: -(6.125 * IN) / Math.abs(CLAMP_IN) }, src: 'P122 : vérin Ø 3 po × 6 1/8 po ; levier d\'après la course' },
    // moteur diesel : translation hydrostatique et direction
    { id: 'drive', label: 'Translation', pump: 'D1', spool: 180, prop: true, gravity: false,
      act: { type: 'mot', disp: (180 * LPM) / 1.4 }, src: 'Pompe 90 cm³ (P246), moteur P310, boîte CP000397 ; 5 km/h estimé' },
    { id: 'front', label: 'Direction', body: 'front', pump: 'D2', spool: 22, prop: true, gravity: false,
      act: { type: 'cyl', crossed: true, bore: 3 * IN, rod: 1.5 * IN, ram: 'steerR' }, src: 'P306 : 2 vérins Ø 3 po × 15 po en opposition ; débit estimé (22 L/min : butée à butée en 6 s environ, translation à la télécommande)' },
  ],
  // Distributeurs (affichage) : sections dans l'ordre du manuel ; fn : fonction simulée.
  banks: [
    { label: 'Distributeur de forage', ref: 'P404', pump: 'P1', sections: [
      { fn: 'spin', spool: '34,3 MOT-LS' }, { fn: 'slip', spool: '2,6 CYL' },
      { label: 'Pompe à eau (P338)', spool: '10,6 MOT' }, { label: 'Centreur (P032)', spool: '6,6 MOT-LS' },
      { label: 'Section non identifiée', spool: '6,6 MOT' }, { label: 'Section non identifiée', spool: '6,6 MOT' }] },
    { label: "Distributeur d'avance", ref: 'P396', pump: 'P1', sections: [{ fn: 'feed', spool: '26,4 CYL-LS' }] },
    // dix sections, comme les dix soupapes de la rangée de configuration (p. 104) : stabilisateurs avant gauche et
    // droit, extension d'avance, balancement, glissement, déchargement, quatre élindes
    { label: 'Distributeur de mise en place', ref: 'P400', pump: 'P2', sections: [
      ...['tilt', 'shift'].map((fn) => ({ fn, spool: '6,6 MOT' })), { fn: 'roll', spool: '1,3 MOT' },
      ...['ext', 'stingUpL', 'stingDnL', 'stingUpR', 'stingDnR', 'outL', 'outR'].map((fn) => ({ fn, spool: '6,6 MOT' }))] },
    { label: 'Distributeur du carrousel', ref: 'P148', pump: 'P2', sections: [
      { fn: 'carousel', spool: '6,6 MOT-LS' }, { fn: 'clamp', spool: '6,6 MOT-LS' }, { label: 'Mâchoires des bras', spool: '2,6 CYL-LS' }] },
    { label: 'Translation', ref: 'P246, P310', pump: 'D1', sections: [{ fn: 'drive', spool: 'hydrostatique' }] },
    // rangée de soupapes de déplacement du module moteur (p. 107) : direction (repère 1) et stabilisateurs arrière
    // (repère 2 : une soupape pour les deux, tiroir non relevé ; une ligne par vérin simulé)
    { label: 'Rangée de soupapes de déplacement', ref: 'p. 107, P292', pump: 'D2', sections: [
      { fn: 'front', spool: 'orbitrol' }, { fn: 'jackL', spool: 'non relevé, ½ soupape' }, { fn: 'jackR', spool: 'non relevé, ½ soupape' }] },
  ],
  // Masses des corps (kg, estimées ; poids total de la machine : 50 809 lb, vue générale). Élindes : 68 kg par tige
  // mobile, volume des pièces mobiles du vérin P064 dessinées d'après le manuel de pièces (tige chromée Ø 3 po de 1,7 m,
  // piston, écrou, entretoise de course, capuchon) en acier à 7,85 t/m³ ; le manuel ne donne pas leur masse.
  masses: { tilt: 650, shift: 450, roll: 300, ext: 1100, feed: 120, spin: 230, carousel: 160, clamp: 70, stingUpL: 68, stingUpR: 68, stingDnL: 68, stingDnR: 68, slip: 25 },
};
export const MACHINE_MASS = 50809 * 0.4536;
// Part du poids de la machine reprise par chaque stabilisateur en appui (estimée),
// et levée en deçà de laquelle le stabilisateur porte la machine.
// Mise à niveau non simulée : les quatre stabilisateurs (deux à gauche, deux à droite) servent à mettre l'unité à
// niveau sur un sol accidenté (p. 101 ; inclinaisons avant et latérale de 0° pendant le forage, p. 37). Le sol du
// poste de forage est plat (y = 0) : la machine y est de niveau quand les quatre portent ; abaisser un stabilisateur
// pose son patin au sol sans soulever ni incliner le porteur (la charge ne sert qu'au calcul des pressions).
export const SUPPORT = { share: { outL: 0.275, outR: 0.275, jackL: 0.225, jackR: 0.225 }, contact: 0.03 };
export const ROLLING = 0.03; // résistance au roulement (fraction du poids)

// ---------------------------------------------------------------- contact au sol

/** Bas du taillant du marteau fond-de-trou rangé dans le centreur (repère de l'avance) ; course de rangement estimée
 *  (le manuel ne la donne pas). */
export const HAMMER_STOW = -0.2;

/**
 * Pied du mât (repère de l'avance) : dessous du bord roulé de l'entonnoir dévieur P034, sous le centreur fixe P032 qui
 * le place à cp(0, CENT.box.y0, 0) ; cercle de rayon r autour de l'axe de forage, à la hauteur y. Mât dressé (inclinaison
 * nulle ou négative), c'est le point le plus bas de l'avance (incliné de +10°, les têtes des vérins P064 descendent ~6 mm
 * plus bas, mesuré sur le modèle) : il touche le sol quand l'avance sort (« Feed Extend » jusqu'au contact du sol, p. 171, étape 4 ;
 * pied du mât en contact avec la roche, p. 175), les patins des élindes inférieures rentrées restant 42 mm plus haut
 * (FEED.stingerFoot), comme sur les figures des p. 94 et 176.
 */
export const PIED_MAT = { y: CENT.top + (CENT.box.y0 + BORD_ENTONNOIR.y) * IN, r: BORD_ENTONNOIR.r * IN };

// Points qui ne doivent pas passer sous le sol (repère machine au repos) : patins des élindes inférieures, pied du mât
// (bord de l'entonnoir), taillant du marteau rangé, coins du bas du mât, bas du carrousel. Une commande qui en ferait
// descendre un sous le sol s'arrête au contact (pendant le forage, le marteau est dans le trou mais les commandes sont
// verrouillées).
export const GROUND = [
  // patins des élindes inférieures : FEED.stingers[0] à droite (+Z), [1] à gauche (côté carrousel)
  ...FEED.stingers.map(([x, z], i) => ({ body: i ? 'stingDnL' : 'stingDnR', p: fm([x, FEED.stingerFoot, z]) })),
  // bord de l'entonnoir : douze points (mât incliné, le plus bas est sur le bord ; écart à la corde de 6 mm × sin de
  // l'inclinaison au plus)
  ...Array.from({ length: 12 }, (_, k) => k * Math.PI / 6).map((a) => ({ body: 'ext', p: fm([PIED_MAT.r * Math.cos(a), PIED_MAT.y, FEED.AX + PIED_MAT.r * Math.sin(a)]) })),
  { body: 'ext', p: fm([0, HAMMER_STOW, FEED.AX]) },
  ...[[-0.25, -0.2], [0.25, -0.2], [-0.25, 0.25], [0.25, 0.25]].map(([x, z]) => ({ body: 'ext', p: fm([x, 0, z]) })),
  { body: 'ext', p: fm([C.x, C.y0 - 0.05, C.z]) },
];

/** Hauteur du point de contact le plus bas pour les valeurs courantes (sol à y = 0) ; corps : seulement les points de
 *  ce corps (« ext » : pied du mât ; « stingDnL » : patin de l'élinde inférieure gauche, par exemple). */
export function groundClearance(rig, corps) {
  rig.computeJ();
  let min = Infinity;
  for (const g of GROUND) {
    if (corps && g.body !== corps) continue;
    const e = rig.bodies.get(g.body).J.elements;
    min = Math.min(min, e[1] * g.p[0] + e[5] * g.p[1] + e[9] * g.p[2] + e[13]);
  }
  return min;
}

// ---------------------------------------------------------------- positions

// Étapes successives (chaque étape attend que les consignes soient atteintes).
export const PRESETS = {
  forage: { label: 'Position de forage', stages: [
    { tilt: 0, roll: 0, shift: 0 },
    { ext: 0, feed: 0, slip: 0, clamp: 0 },
    { outriggers: 0, jacks: 0 },
  ] },
  translation: { label: 'Position de translation', stages: [
    { stingers: 0, slip: 0, clamp: 0 },
    { feed: 0, ext: EXT_TRANSPORT },
    { roll: 0, shift: 0 },
    // mât posé sur son support (p. 161)
    { tilt: TILT_APPUI },
    { outriggers: 0.24, jacks: 0.18 },
  ] },
  calage: { label: 'Calage (élindes au toit et au sol)', stages: [
    { outriggers: 0, jacks: 0 },
    { tilt: 0 },
    { stingers: 0.35 },
  ] },
};

// ---------------------------------------------------------------- translation

/**
 * Translation du porteur articulé : la pose est celle de l'articulation au sol
 * (x, z, cap θ du châssis arrière). Le milieu de l'essieu arrière avance de ds
 * selon le cap ; le cap tourne de ds·sin γ / (Lf + Lr·cos γ) (articulation
 * centrale, roues sans glissement). Retourne ds pour faire tourner les roues.
 */
export function driveStep(pose, gamma, ds) {
  const Lr = -AXLE.rear, Lf = AXLE.front;
  const h = (t) => [Math.cos(t), -Math.sin(t)];
  let [hx, hz] = h(pose.heading);
  const rx = pose.x - Lr * hx + ds * hx, rz = pose.z - Lr * hz + ds * hz;
  pose.heading += (ds * Math.sin(gamma)) / (Lf + Lr * Math.cos(gamma));
  [hx, hz] = h(pose.heading);
  pose.x = rx + Lr * hx;
  pose.z = rz + Lr * hz;
  return ds;
}

/**
 * Braquage de dγ sans translation (porteur articulé, pneus sans glissement latéral) : le milieu de l'essieu arrière
 * reste en place, le châssis arrière tourne de −Lf·dγ / (Lf + Lr·cos γ) autour de lui, le châssis avant tourne du
 * reste ; l'articulation (la pose) se déplace. Retourne le chemin roulé par le milieu de l'essieu avant (roues).
 */
export function steerStep(pose, gamma, dgamma) {
  const Lr = -AXLE.rear, Lf = AXLE.front;
  const h = (t) => [Math.cos(t), -Math.sin(t)];
  let [hx, hz] = h(pose.heading);
  const rx = pose.x - Lr * hx, rz = pose.z - Lr * hz;
  const g = gamma + dgamma / 2;
  const dth = (-Lf * dgamma) / (Lf + Lr * Math.cos(g));
  pose.heading += dth;
  [hx, hz] = h(pose.heading);
  pose.x = rx + Lr * hx;
  pose.z = rz + Lr * hz;
  return Lr * dth * Math.sin(g);
}

export const WHEEL_R = WHEEL.r;
export const REEL_DRUM = 0.3; // rayon moyen d'enroulement du câble
export const RATIO = 0.131 / 0.28; // poulie moteur / volant du surpresseur
