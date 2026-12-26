// Train de tiges du DU311 piloté par l'opérateur (simulateur d'opérateur, hors site) : 17 tiges Ø 3 1/2 po × 6 pi
// dans le carrousel, marteau fond-de-trou vissé sous la tête de rotation, plaque coulissante, pinces du bras de
// tiges, mâchoires du guide-mèche, piston cannelé, percussion et pénétration (manuel de l'utilisateur, p. 186 à 207
// et 232 à 235).
//
// Rien n'est automatique hors du verrouillage de la foreuse (Drill Lock : avance et rotation pendant le forage, recul
// de deux secondes à la fin) et de l'antiblocage Accrafeed : chaque joint fileté se visse ou se dévisse sous la
// rotation de la tête, chaque tige ne bouge que tenue par quelque chose (filet, plaque engagée sur ses méplats, pinces
// serrées, alvéole, fond du trou). Une commande qui ferait tomber une tige, plier le bras ou entrer en collision est
// refusée, avec la page du manuel.
//
// Forces sur la tête de rotation selon le sous-mode de forage (défaut, forage manuel, Accrafeed, forage inversé :
// p. 141 à 148, 182, 230 à 235, 253-254) : abaissement, retenue, levage, poids du train ; la charge sur le taillant, la
// rotation et le débit d'eau règlent la pénétration (p. 183 à 186, 217, 233) ; la pression de rotation vient du circuit.
//
// Repère de l'avance (pied du mât à y = 0, axe de forage en x = 0, z = FEED.AX). Chaque objet (tige, marteau) est
// décrit par la hauteur y de son bas (face du manchon d'une tige, face du taillant du marteau) ; son épaulement
// supérieur est à y + L, son filet mâle de y + L à y + L + PIN (le filet mâle est en haut : le train tenu par la
// plaque présente son filet mâle, p. 202, étape 11 ; la tête a un raccord d'usure à manchon). Un joint engagé à la
// fraction e (0 : début du filet, 1 : serré) met le bas de l'objet du dessus à PIN·(1 − e) au-dessus de l'épaulement
// de celui du dessous.
import * as THREE from 'three';
import { FEED } from '../models/du311-std/feed.js';
import { feedToMachine as fm } from '../models/du311-std/machine.js';
import { CENT, SLIP } from '../models/du311-std/parts/_feedcent.js';
import { carouselAngle, CLAMP_STROKE, HAMMER_STOW, HYDRAULICS } from '../sim/du311-std.js';
import { actuatorAreas, BAR, PSI } from '../sim/hydraulics.js';

const DEG = Math.PI / 180;
const IN = 0.0254;
const PI_M = 0.3048;
const RAD = (2 * Math.PI) / 60; // tr/min → rad/s
const N = 17;
const PAS = (2 * Math.PI) / N;
const C = FEED.car;

// Tige de 6 pi (p. 95) ; masse estimée (30 kg : le manuel ne la donne pas).
export const TIGE = { L: 72 * IN, r: 1.75 * IN, masse: 30 };
// Marteau et taillant : face du taillant à y = 0 ; taillant Ø 120 mm (estimé, dans la plage de 115 à 133 mm des
// taillants d'un marteau de 4 po, p. 183), corps Ø 100 mm, hauteur du taillant (bitL, 0,1 m) et de l'embout supérieur à
// méplats (sub, 0,25 m) estimés. Longueur et masse du marteau estimées (marteau de 4 po, p. 183-184 ; le manuel ne donne
// ni l'une ni l'autre).
export const MARTEAU = { L: 1.1, r: 0.05, bit: 0.06, bitL: 0.1, sub: 0.25, masse: 48 };
const SECTIONS = [[0, MARTEAU.bitL, MARTEAU.bit], [MARTEAU.bitL, MARTEAU.L - MARTEAU.sub, MARTEAU.r], [MARTEAU.L - MARTEAU.sub, MARTEAU.L, TIGE.r]];
export const PIN = 0.05; // longueur du filet mâle (estimée : le manuel ne cote pas les filets)
const EMBOUT = 0.25; // embout supérieur (méplats) d'une tige (estimé)
const TOURS = 3; // tours de filet du début de l'engagement au serrage (estimé)
// Rotation inverse qui casse un joint serré : 15°, estimée. La p. 205 (étape 5) demande une rotation inverse de 60 à 90°
// pour casser le joint, jamais plus d'un quart de tour : le joint cède ici avant la fin de cette rotation, et le
// dépassement du quart de tour reste une faute (quart-tour).
const RUPT = 15 * DEG;
// Plaque coulissante de 1 1/4 po posée sur le caisson du centreur.
export const PLAQUE = { bas: CENT.top, haut: CENT.top + SLIP.T };
// Haut (épaulement) du train posé sur la plaque engagée : le filet mâle finit 5 mm sous la rampe du carrousel, la
// tige amenée par le bras passe au-dessus. Les méplats (90 mm) laissent au train 58 mm de jeu vertical dans la plaque.
// En fin de course, la tête est 2,5 mm sous cette hauteur (« relever jusqu'à ce que les méplats soient alignés »,
// p. 200, étape 1) : le train posé sur la plaque y pend au-dessus du fond du trou, la plaque porte son poids.
const RAMPE = C.y0 + 0.0375; // dessus de la rampe du carrousel : bas d'une tige rangée
export const JOINT = RAMPE - 0.005 - PIN;
export const FENETRE = 0.058;
const MEP = { haut: JOINT - PLAQUE.haut, bas: JOINT + FENETRE - PLAQUE.bas }; // méplats sous l'épaulement
const SAVER = FEED.tdY - 0.37; // face du raccord d'usure de la tête à course nulle
const BRAS = FEED.clamp.arms;
const BRAS_HAUT = Math.max(...BRAS) + 0.06; // dessus des pinces du haut, avec jeu
// Mâchoires du guide-mèche : cotes (m) et vitesse v (m/s par mâchoire) estimées, le manuel ne les donne pas.
const GUIDE = { bande: [-0.011, 0.046], r0: 0.0452, max: 0.0658, v: 0.06, guide: 0.0058 };
// Pinces du bras de tiges : ouverture maximale du pouce, vitesse et seuils estimés (le manuel ne les donne pas).
const POUCE_MAX = 100 * DEG; // estimé
const V_POUCE = 0.8; // fraction d'ouverture par seconde (estimée)
const SERRE = 0.03; // pinces serrées sous 3 % d'ouverture (estimé)
const OUVERT = 0.45; // pinces ouvertes au-delà de 45 % : la tige entre ou sort de la fourche (estimé)
// Bras dégagé du carrousel jusqu'à 45 % de sa course (fraction de CLAMP_STROKE) : il reste à 2,4 cm au moins du volume
// balayé par le carrousel en rotation (tiges rangées comprises, rayon 0,314 m), pinces serrées ou grandes ouvertes.
// Au-delà, le pouce grand ouvert y entre dès 50 % de la course, la fourche fermée dès 69 % (mesure du modèle : sommets
// des corps clamp et pouce comparés au rayon du carrousel par tranche de hauteur ; le manuel ne donne pas cette cote).
// Le carrousel ne tourne pas avec le bras au-delà (refus 'car-bras'), et le bras n'y va pas tant que le carrousel tourne
// ou reste arrêté entre deux alvéoles (arrêt à BRAS_DEGAGE, refus 'car-index').
const BRAS_DEGAGE = 0.45;
// Indicateurs STAGE : positions estimées (le manuel ne les chiffre pas). STAGE 2 : tête proche de la position haute
// (p. 201, étape 6) ; STAGE 1 : bas de la tige tenue par la tête jusqu'à 6 cm au-dessus de la rampe du carrousel
// (p. 207, étape 12).
export const STAGE2 = -0.06; // course de la tête
const STAGE1 = 0.06;
const COLLET = 0.25; // m, estimé : collier de roche qui guide le taillant (p. 233, étape 9)
// m/s : pénétration d'un marteau fond-de-trou (ordre de grandeur, estimé : le manuel ne donne pas de vitesse de
// pénétration ; la vitesse de rotation n'y change presque rien, p. 183)
export const ROP = 0.01;
const LEVE = 0.004; // m, estimée : levée qui retire le poids de la plaque (rôle : p. 202, étape 14 ; valeur non donnée)
const RPM_MAX = 70; // p. 95 et 181
/** Vitesse de rotation (tr/min) réglée pour Drill Lock (Rotation Increase, Rotation Decrease, p. 145). */
const rpmVerrou = (s) => RPM_MAX * Math.max(0.15, s.rotationVitesse / 100);
const RPM_VISSAGE = 60; // tr/min, estimée : rotation rapide (p. 144), au plus 70 tr/min (p. 181)
// m/s, estimées : avance lente au vissage et levage lent au dévissage (p. 144) ; recul automatique (fin de Drill
// Lock, profondeur prédéfinie, antiblocage Accrafeed), dont la distance se règle dans l'écran de configuration (p. 230)
const V_VISSAGE = 0.04, V_DEVISSAGE = 0.02, V_RECUL = 0.02;
const T_RECUL = 2; // s : deux secondes (p. 230 et 233)
// Ouverture du tiroir d'avance en Drill Lock : 50 %, vitesse prédéfinie de l'Accrafeed (p. 230, étape 5) ; estimée en
// forage manuel (p. 145 : « la vitesse d'avance devient automatique », sans valeur).
const V_LOCK = 0.5;
// N, estimée : réaction du roc sur l'avance pour le circuit (entre 7 500 N à 18 bar et 10 500 N à 24 bar pour un RH460
// 4 po, p. 184). La charge sur le taillant elle-même vient des forces d'avance (forcesAvance, CHARGE_CONSEILLEE) ;
// elle n'est pas donnée au circuit : jusqu'à 70 kN en sous-mode par défaut, elle calerait l'avance au fond du trou.
const BIT_LOAD = 8000;
// N·m (estimés) : couple résistant de la broche, libre ou au fond du trou, et sa croissance avec la profondeur. 20 N·m
// par mètre : à 30 m, 1 200 N·m, soit environ 49 bar (705 psi) de pression de rotation, sous le seuil de l'antiblocage
// Accrafeed (1200 psi), qui sert aux trous de plus de 30 m (p. 230). cale : couple d'un joint calé.
const COUPLE = { libre: 300, forage: 600, parMetre: 20, cale: 4000 };
// Trou qui se bloque en terrain fracturé (p. 240 et 241) : les débris diminuent, la pression de rotation monte, le
// taillant n'avance presque plus. Le manuel ne donne ni durée ni pression : valeurs du simulateur. T_BLOQUE s de
// percussion du premier signe au train coincé ; T_NETTOIE s de rotation, taillant décollé, pour nettoyer un trou tout à
// fait bloqué, que l'air de rinçage soit ouvert, réduit ou coupé (p. 241) ; COUPLE_BLOQUE : couple au fond
// presque triplé, soit une pression de rotation un peu sous les 1200 psi de l'antiblocage (p. 230) ; SANS_ROTATION :
// recul (m) sans tourner compté comme une faute. Les signes sont nets dès les premières secondes (racine de
// l'avancement) : débris réduits de moitié et pression d'une fois et demie en deux secondes environ.
const T_BLOQUE = 20, T_NETTOIE = 8, COUPLE_BLOQUE = 1.8, SANS_ROTATION = 0.1;
// Amorçage (p. 233, étapes 7 à 9 : avancer lentement jusqu'au roc, tourner lentement, avancer et tourner doucement jusqu'au
// collier). Sans rotation, le taillant ne fait que son empreinte (m), puis le trou n'avance plus : effet estimé. « Lentement »
// n'est pas chiffré par le manuel, limites du simulateur pour le conseil affiché : rotation sous celle du forage (45 tr/min,
// p. 183), approche du roc à la moitié de la pleine vitesse de l'avance au plus (m/s).
const EMPREINTE = 0.03, RPM_COLLIER = 45, V_APPROCHE = 0.15;
// Rinçage du trou avant de couper l'eau et l'air (p. 200 et 204, étape 2) : s d'air rotation arrêtée, méplats alignés, taillant
// décollé du fond. Le manuel ne donne pas de durée : valeur du simulateur.
export const RINCAGE = 5;
// kg : tête de rotation et son chariot (masses des corps spin et feed du circuit, du311-std.js, estimées) ; leur poids
// pèse sur l'avance comme celui du train qu'elle tient (forcesAvance), et le levage le compte aussi (hydraulics.js).
export const MASSE_TETE = HYDRAULICS.masses.feed + HYDRAULICS.masses.spin;

// ---- forces d'avance, pression de rotation, Accrafeed et eau (estimations : le manuel ne donne ni la force ou la
// pression d'avance, ni la loi entre la retenue et la pression de rotation, ni la correspondance entre % et l/min)
// Force à 100 % d'abaissement, de retenue ou de levage : 207 bar (3000 psi, pression de la tête à son couple nominal,
// p. 95, et pression maximale estimée de la pompe P1, du311-std.js ; hypothèse) × section du vérin d'avance à tiges
// creuses (même section dans les deux sens, hydraulics.js) ≈ 70 kN. Estimée.
const A_AVANCE = actuatorAreas(HYDRAULICS.functions.find((f) => f.id === 'feed').act).ext; // m²
const P_AVANCE_MAX = 207; // bar
export const F_AVANCE_MAX = A_AVANCE * P_AVANCE_MAX * BAR;
// Charge conseillée sur le taillant d'un marteau RH460 4 po (p. 184) : 10 500 N à 24 bar (air de forage avec le
// surpresseur, 350 à 400 psi, p. 186) ; à l'air de collier, 4 600 N, colonne de 10 bar (pression de l'air de collier
// non donnée : estimé).
export const CHARGE_CONSEILLEE = { forage: 10500, collier: 4600 };
// Réglage de forage fait : charge conseillée à 20 % près (tolérance du simulateur), rotation de 45 à 52 tr/min en roche
// dure à mi-dure (p. 183). Mêmes bornes pour les étapes et les fautes (scenarios.js, REGLAGES).
export const PRES_CHARGE = 0.2, RPM_FORAGE = [45, 52];
// Trou que l'opérateur amorce lui-même (départ « forage ») : la charge et la rotation se règlent Drill Lock actif (p. 233,
// étape 13), pendant que le taillant descend. Au forage accéléré de la page, la course finirait avant qu'on ait lu l'étape :
// dès le collier de roche, ce qui reste de course dure donc T_REGLAGE s de percussion tant que les réglages ne sont pas
// bons. Ils le sont : le forage accéléré reprend. Jamais faits : la course finit quand même (faute « reglages-oublies »).
const T_REGLAGE = 90;
// Antiblocage Accrafeed : pression de rotation avant de 1200 psi, réglage d'usine (p. 230, 231), ≈ 82,7 bar. La
// décharge de rotation avant (1400 psi par défaut, p. 232) n'est pas simulée.
export const P_ANTIBLOCAGE = (1200 * PSI) / BAR;
// Pompe à eau réglée de 0 à 100 % (p. 217) ; 100 % ≈ 20 l/min, haut de l'injection de 8 à 20 l/min qui humidifie les
// déblais et les chasse du trou (p. 186). Correspondance estimée (p. 254 : environ 12 l/min à 225 tr/min de la pompe ;
// vitesse maximale non donnée).
export const EAU_LPM_MAX = 20, EAU_LPM_MIN = 8;
/** Longueur forée sans eau (m) avant de compter la faute « forage à sec » (choix du simulateur, pas du manuel). */
const A_SEC = 0.05;
/** Charge sur le taillant (N) comptée comme une faute : plus du double de celle conseillée à 24 bar (p. 184), gardée sur
 *  A_SEC m forés. Choix du simulateur : le manuel dit « excessif », sans donner de seuil. */
const TROP_DE_POIDS = 2 * CHARGE_CONSEILLEE.forage;
// Eau injectée qui rend les déblais tout à fait foncés (l), et eau injectée par mètre foré au réglage par défaut
// (44 %, environ 9 l/min pour environ 1 m/min) : estimées.
const EAU_MOUILLE = 30, EAU_PAR_M = 9;
// Pleine échelle des jauges de pression de l'écran ERIS : 207 bar (3000 psi, p. 95). Estimée : les copies d'écran ne
// sont pas graduées.
const P_JAUGE = 207;

// Bouche du trou : disque noir au ras du sol, décalé en profondeur contre le scintillement avec le sol.
const TROU = new THREE.MeshStandardMaterial({ color: 0x0b0a09, roughness: 1, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
// Déblais du trou en cours : bourrelet annulaire ouvert au centre (la bouche reste visible), mince comme les couronnes
// de cuttings des trous déjà forés (decor/cuttings.js : crête de 2 à 4 cm, étalée sur 1,0 × 0,8 m ; les foreurs
// arrosent, l'air et l'eau chassent les déblais du trou, p. 186). Texture de cuttings du sol (uCuttings, decor/sol.js)
// une fois chargée. Couleur sèche, et foncée à mesure que l'eau injectée les humidifie (p. 186 ; E.trou.mouille).
const DEBLAIS_SEC = new THREE.Color(0xc9c2b8), DEBLAIS_MOUILLE = new THREE.Color(0x6e6862);
const DEBLAIS = new THREE.MeshStandardMaterial({ color: DEBLAIS_SEC, roughness: 0.97, side: THREE.DoubleSide });
// Bourrelet : profil de BOURRELET.n points de la bouche (MARTEAU.bit + 0,012 m) au bord extérieur, BOURRELET.seg
// secteurs. Volume évacué : section du taillant × foisonnement (1,5), dont seule une part (garde, estimée) reste en
// bourrelet autour du collet ; le reste est soufflé et chassé par l'eau. Garde calée pour qu'un trou de 6 m donne une
// couronne comme celles des trous déjà forés (rayon extérieur d'environ 0,5 m, crête de 3 à 4 cm).
const BOURRELET = { n: 20, seg: 32, foison: 1.5, garde: 0.15, hMax: 0.038, rMax: 0.55, crete: 0.25 };

/** Section à méplats (deux plats parallèles de largeur l) extrudée le long de Y, de y0 à y1. */
function meplats(S, r, l, y0, y1, mat) {
  const pts = [];
  for (let i = 0; i < 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    pts.push([Math.max(-l / 2, Math.min(l / 2, Math.cos(a) * r)), Math.sin(a) * r]);
  }
  const m = S.extrude(pts, y1 - y0, mat);
  m.rotation.x = -Math.PI / 2;
  m.position.y = (y0 + y1) / 2;
  return m;
}

/** Tige : manchon (filet femelle) en bas, tube, embout supérieur à méplats, filet mâle en haut. */
function maillageTige(S) {
  const { L, r } = TIGE;
  const m0 = L - MEP.bas, m1 = L - MEP.haut;
  return S.group(
    S.at(S.cyl(r, 0.12, 'steel', { seg: 24 }), [0, 0.06, 0]),
    S.at(S.cyl(r * 0.99, L - 0.12 - EMBOUT, 'charcoal', { seg: 24 }), [0, 0.12 + (L - 0.12 - EMBOUT) / 2, 0]),
    S.at(S.cyl(r, m0 - (L - EMBOUT), 'steel', { seg: 24 }), [0, (L - EMBOUT + m0) / 2, 0]),
    meplats(S, r, 0.074, m0, m1, 'steel'),
    S.at(S.cyl(r, L - m1, 'steel', { seg: 24 }), [0, (m1 + L) / 2, 0]),
    S.at(S.cyl(0.033, PIN, 'steel', { r2: 0.026, seg: 16 }), [0, L + PIN / 2, 0]),
  );
}

/** Marteau fond-de-trou et taillant à boutons. */
function maillageMarteau(S) {
  const { L, r, bit, bitL, sub } = MARTEAU;
  const m0 = L - MEP.bas, m1 = L - MEP.haut;
  return S.group(
    S.at(S.cyl(bit, bitL, 'steel', { seg: 28 }), [0, bitL / 2, 0]),
    ...Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * Math.PI * 2, rr = i % 3 === 0 ? bit * 0.35 : bit * 0.72;
      return S.at(S.cyl(0.007, 0.01, 'darkSteel', { seg: 8 }), [Math.cos(a) * rr, -0.003, Math.sin(a) * rr]);
    }),
    S.at(S.cyl(r, L - sub - bitL, 'darkSteel', { seg: 28 }), [0, bitL + (L - sub - bitL) / 2, 0]),
    S.at(S.cyl(TIGE.r, m0 - (L - sub), 'steel', { seg: 24 }), [0, (L - sub + m0) / 2, 0]),
    meplats(S, TIGE.r, 0.074, m0, m1, 'steel'),
    S.at(S.cyl(TIGE.r, L - m1, 'steel', { seg: 24 }), [0, (m1 + L) / 2, 0]),
    S.at(S.cyl(0.033, PIN, 'steel', { r2: 0.026, seg: 16 }), [0, L + PIN / 2, 0]),
  );
}

/** Alvéole k au repos du carrousel (repère de l'avance). */
const pocheXZ = (k) => {
  const a = FEED.pocketA0 + k * PAS;
  return [C.x + C.rp * Math.cos(a), C.z - C.rp * Math.sin(a)];
};

/**
 * @param o.rig, o.root (racine du modèle), o.scene, o.S (formes), o.plant
 * @param o.hSol (x, z) → hauteur du sol (monde)
 * @param o.emit (événement) ; o.dire (texte) ; o.t2 (fr, en) → texte dans la langue affichée
 */
export function creerTrain({ rig, root, scene, S, plant, hSol = () => 0, emit = () => {}, dire = () => {}, t2 = (fr) => fr }) {
  const v = (b) => rig.get(b);
  const _m = new THREE.Matrix4(), _t = new THREE.Matrix4(), _r = new THREE.Matrix4(), _J = new THREE.Matrix4();
  const _a = new THREE.Vector3(), _b = new THREE.Vector3();
  const _mE = new THREE.Matrix4(), _mC = new THREE.Matrix4(), _mK = new THREE.Matrix4();

  // ---------------------------------------------------------------- objets
  const items = [];
  for (let k = 0; k < N; k++) {
    const mesh = maillageTige(S);
    mesh.name = `tige ${k + 1}`;
    items.push({ id: k + 1, kind: 'tige', mesh, L: TIGE.L, m: TIGE.masse, lieu: 'poche', k, y: RAMPE, ang: 0, bas: null });
  }
  const marteau = { id: 0, kind: 'marteau', mesh: maillageMarteau(S), L: MARTEAU.L, m: MARTEAU.masse, lieu: 'axe', y: HAMMER_STOW, ang: 0, bas: null };
  marteau.mesh.name = 'marteau fond-de-trou';
  items.push(marteau);
  for (const it of items) {
    it.mesh.matrixAutoUpdate = false;
    it.mesh.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    root.add(it.mesh);
  }

  const E = {
    axe: [marteau],   // objets sur l'axe de forage, du bas vers le haut
    td: null,         // joint de la tête : { item, eng, casse, rupt, quart, faute (quart de tour dépassé) }
    pince: null,      // objet dans la fourche du bras (pinces fermées autour)
    o: 0,             // ouverture des pinces du bras (0 serrées, 1 grandes ouvertes)
    c: GUIDE.guide,   // ouverture des mâchoires du guide-mèche (m, de chaque côté)
    plaqueSur: null,  // objet tenu par la plaque engagée sur ses méplats
    plaqueBute: false,
    spline: false,    // piston cannelé engagé
    trou: null,       // { sol, fond, collet, groupe, x, z }
    trous: [],
    rpm: 0, percussion: false, taux: 0, pression: 0,
    carCible: 0, recul: 0, ajuste: false, lockPrec: false, finCourse: false, indexPrec: 0,
    surFond: false, refus: new Map(), fautes: new Set(), vitesse: 1, rocDur: 1, eauBasse: false,
    masses: [],
    // forces et pressions (forcesAvance) : charge sur le taillant (N), pression de rotation (bar), retenue de
    // l'Accrafeed (fraction de F_AVANCE_MAX), antiblocage en cours (s), trépan coincé (blocage : multiplie le couple
    // au fond, p. 230 ; 0 par défaut, posé par un essai ou un scénario), pression de levage (bar), verticale de l'axe ;
    // rotation calée au pas précédent (sens, 0 sinon), cycle d'antiblocage en cours, avance en appui (taillant au fond
    // ou course arrêtée par une butée : le vérin monte à sa pression de réglage)
    charge: 0, pRot: 0, rotAvant: false, retenueAuto: 0, antiblocage: 0, blocage: 0, pLevage: 0, cosAxe: 1,
    cale: 0, cycleAntiblocage: false, appui: false, pAvance: 0,
    // Reset Hole Depth (p. 137) : profondeur réelle (m) prise pour zéro de la profondeur affichée, et dernier compte
    // de remises à zéro vu (s.resetProfondeur, eris.js ; null : pas encore lu)
    origine: 0, resetVu: null, resetAuRoc: false, aSec: 0, tropPoids: 0,
    // trou qui se bloque (bloquer) : profondeur (m) où il commence (null : roche saine), avancement de 0 à 1, taillant
    // décollé depuis, recul sans rotation (m), profondeur où le trou a été nettoyé (null : pas encore), débris qui sortent
    // (part de la normale, effets.js)
    fissure: null, bouchon: 0, decolle: false, sansRotation: 0, propre: null, hFond: 0, debris: 1,
    // amorçage : hauteur de la tête au pas précédent (m), vitesse de descente (m/s), durées sans rotation et trop vite (s)
    fPrec: null, vDescente: 0, tSansTour: 0, tVite: 0, rince: 0, vuAligne: false,
    // temps qu'il reste pour régler la charge et la rotation (s, T_REGLAGE)
    tReglage: 0,
  };

  const haut = (it) => it.y + it.L;
  const pointe = (it) => it.y + it.L + PIN;
  const transfert = () => (((Math.round(-v('carousel') / PAS)) % N) + N) % N;
  const indexe = () => Math.abs(v('carousel') - carouselAngle(Math.round(-v('carousel') / PAS))) < 0.004;
  const pleine = (k) => items.some((it) => it.lieu === 'poche' && it.k === k);
  const brasAxe = () => Math.abs(v('clamp')) < 2e-3;
  const brasCarrousel = () => Math.abs(v('clamp') - CLAMP_STROKE) < 2e-3;
  const presAxe = () => Math.abs(v('clamp')) < Math.abs(CLAMP_STROKE) * 0.6;
  const brasDegage = () => v('clamp') / CLAMP_STROKE < BRAS_DEGAGE;
  /** Carrousel en cours d'indexage (alvéole visée pas encore atteinte). */
  const carTourne = () => Math.abs(E.carCible - v('carousel')) > 1e-6;
  const serre = () => E.o < SERRE;
  const ouvert = () => E.o >= OUVERT;
  const dansZoneBras = (it) => it.y < BRAS[1] + 0.06 && pointe(it) > BRAS[0] - 0.06;

  /** Objets liés à la tête par leurs filets, du haut vers le bas. */
  function chaine() {
    if (!E.td) return [];
    const out = [E.td.item];
    for (let i = E.axe.indexOf(E.td.item); i > 0 && E.axe[i].bas; i--) out.push(E.axe[i - 1]);
    return out;
  }
  /** Joint k de la chaîne : 0 = tête ↔ ch[0], k = ch[k-1] ↔ ch[k]. */
  const joint = (ch, k) => (k === 0 ? E.td : ch[k - 1].bas);
  /** Place la chaîne d'après la course f de la tête. */
  function poserChaine(f, ch = chaine()) {
    if (!ch.length) return;
    let top = SAVER + f - (1 - E.td.eng) * PIN;
    for (let k = 0; k < ch.length; k++) {
      const it = ch[k];
      it.y = top - it.L;
      if (k + 1 < ch.length) top = it.y - (1 - it.bas.eng) * PIN;
    }
  }
  const tenuRot = (it) => it === E.plaqueSur || (it === E.pince && serre());

  // ---------------------------------------------------------------- sol et trou
  /**
   * Points de l'axe de forage à y = 0 (_a) et y = 1 (_b) du repère de l'avance : dans le monde, ou (monde faux) dans le
   * repère de la machine, sans recalculer les matrices du modèle.
   */
  function extremitesAxe(monde = true) {
    // seule la matrice de la racine sert (le reste vient du rig) : pas de parcours de toute la machine
    if (monde) root.updateWorldMatrix(true, false);
    rig.computeJ();
    rig.bodyMatrix('ext', _m);
    if (monde) _J.multiplyMatrices(root.matrixWorld, _m); else _J.copy(_m);
    _a.set(...fm([0, 0, FEED.AX])).applyMatrix4(_J);
    _b.set(...fm([0, 1, FEED.AX])).applyMatrix4(_J);
  }
  /**
   * Composante verticale du vecteur unitaire de l'axe de forage, du taillant vers la tête : 1 mât dressé, 0 couché.
   * Le porteur reste de niveau (cap seul, pilote.poser) : la verticale de la machine est celle du monde.
   */
  function cosAxe() {
    extremitesAxe(false);
    return _b.y - _a.y;
  }
  /** Hauteur (repère de l'avance) où l'axe de forage coupe le sol ; -Infinity si l'axe n'est pas tourné vers le sol. */
  function solAxe() {
    extremitesAxe();
    const dy = _b.y - _a.y;
    if (dy < 0.5) return -Infinity;
    let y = -_a.y / dy;
    for (let i = 0; i < 3; i++) y = (hSol(_a.x + y * (_b.x - _a.x), _a.z + y * (_b.z - _a.z)) - _a.y) / dy;
    return y;
  }
  let solCache = null;
  const fondEff = () => (E.trou ? E.trou.fond : (solCache ??= solAxe()));

  /** Point de l'axe de forage à la hauteur y du repère de l'avance (monde). */
  function pointAxe(y, out = new THREE.Vector3()) {
    root.updateWorldMatrix(true, false);
    rig.computeJ();
    _J.multiplyMatrices(root.matrixWorld, rig.bodyMatrix('ext', _m));
    return out.set(...fm([0, y, FEED.AX])).applyMatrix4(_J);
  }
  /** Le trou en cours reste celui de l'axe tant que le marteau y est ; marteau sorti et mât déplacé : nouveau trou. */
  function suivreTrou() {
    if (!E.trou || marteau.y < E.trou.sol + 0.005) return;
    const p = pointAxe(E.trou.sol, _a);
    if (Math.hypot(p.x - E.trou.x, p.z - E.trou.z) > 0.03) E.trou = null;
  }

  function ouvrirTrou(sol) {
    const p = pointAxe(sol);
    const y = hSol(p.x, p.z);
    const bouche = S.at(S.cyl(MARTEAU.bit + 0.012, 0.006, TROU, { seg: 28 }), [p.x, y + 0.002, p.z]);
    // bourrelet : géométrie de révolution recalculée en place (majBourrelet) ; un matériau par trou (humidité propre)
    const r0 = MARTEAU.bit + 0.012;
    const geo = new THREE.LatheGeometry(Array.from({ length: BOURRELET.n }, (_, i) => new THREE.Vector2(r0 + i * 1e-4, 0)), BOURRELET.seg);
    const mat = DEBLAIS.clone();
    const tas = new THREE.Mesh(geo, mat);
    tas.name = 'déblais du trou';
    tas.position.set(p.x, y, p.z);
    const groupe = S.group(bouche, tas);
    groupe.name = `trou ${E.trous.length + 1}`;
    groupe.traverse((o) => { if (o.isMesh) o.receiveShadow = true; });
    scene.add(groupe);
    E.trou = { sol, fond: sol, collet: false, groupe, tas, x: p.x, z: p.z, y, volume: 0, vTrace: -1, eau: 0, mouille: 0, mTrace: -1 };
    E.trous.push(E.trou);
    E.origine = 0;
    majBourrelet(E.trou);
  }
  /** Hauteur relative du profil du bourrelet (0 à 1) à la fraction u de sa largeur : crête au quart, bord égrené. */
  const profilBourrelet = (u) => (u < BOURRELET.crete ? Math.sin((Math.PI / 2) * (u / BOURRELET.crete)) ** 0.7
    : 1 - THREE.MathUtils.smootherstep(u, BOURRELET.crete, 1));
  /** Volume (m³) d'un bourrelet de largeur w et de crête h : ∫ 2π r y(r) dr, par la méthode des trapèzes. */
  function volumeBourrelet(w, h) {
    const r0 = MARTEAU.bit + 0.012, n = BOURRELET.n - 1;
    let V = 0;
    for (let i = 0; i < n; i++) {
      const a = i / n, b = (i + 1) / n;
      V += 0.5 * (2 * Math.PI) * ((r0 + a * w) * profilBourrelet(a) + (r0 + b * w) * profilBourrelet(b)) * h * (w / n);
    }
    return V;
  }
  /**
   * Bourrelet de déblais du trou t, d'après son volume (t.volume) et son humidité (t.mouille) : il ne fait que grossir.
   * La crête monte d'abord (jusqu'à BOURRELET.hMax, à raison de 0,3 fois la largeur), puis la largeur seule ; au-delà
   * de rMax, la forme reste la même. Recalculé quand le volume a changé de plus de 2 % (ou d'un premier centimètre cube).
   */
  function majBourrelet(t) {
    const mat = t.tas.material;
    // texture de cuttings du sol, une fois chargée (decor/cuttings.js)
    if (uDecor?.uCutAmt?.value > 0 && mat.map !== uDecor.uCuttings.value) { mat.map = uDecor.uCuttings.value; mat.needsUpdate = true; }
    if (Math.abs(t.mouille - t.mTrace) > 0.01) { t.mTrace = t.mouille; mat.color.lerpColors(DEBLAIS_SEC, DEBLAIS_MOUILLE, t.mouille); mat.roughness = 0.97 - 0.35 * t.mouille; }
    if (t.vTrace >= 0 && t.volume - t.vTrace < Math.max(1e-6, 0.02 * t.vTrace)) return;
    t.vTrace = t.volume;
    const r0 = MARTEAU.bit + 0.012, wMax = BOURRELET.rMax - r0;
    const forme = (w) => Math.min(BOURRELET.hMax, 0.3 * w);
    let w = wMax;
    if (volumeBourrelet(wMax, forme(wMax)) > t.volume) {
      let a = 0, b = wMax;
      for (let k = 0; k < 24; k++) { const m = (a + b) / 2; if (volumeBourrelet(m, forme(m)) < t.volume) a = m; else b = m; }
      w = (a + b) / 2;
    }
    const h = forme(w);
    // sommets : chaque point du profil, posé sur le sol réel (hSol) sous lui, plus la hauteur du bourrelet ; UV planes
    // à l'échelle de la texture des cuttings du sol (tuile de 1,3 m)
    const P = t.tas.geometry.attributes.position, UV = t.tas.geometry.attributes.uv, n = BOURRELET.n, seg = BOURRELET.seg;
    for (let j = 0; j <= seg; j++) {
      const phi = (j / seg) * Math.PI * 2, sn = Math.sin(phi), cs = Math.cos(phi);
      for (let i = 0; i < n; i++) {
        const u = i / (n - 1), r = r0 + u * Math.max(w, 1e-3), x = r * sn, z = r * cs;
        const k = j * n + i;
        P.setXYZ(k, x, hSol(t.x + x, t.z + z) - t.y + h * profilBourrelet(u) - 0.002 * u, z);
        UV.setXY(k, (t.x + x) / 1.3, (t.z + z) / 1.3);
      }
    }
    P.needsUpdate = true; UV.needsUpdate = true;
    t.tas.geometry.computeVertexNormals();
    t.tas.geometry.computeBoundingSphere();
    t.tas.visible = t.volume > 0;
  }
  /** Déblais sortis du trou en cours de Δ mètres forés (sous percussion seulement) ; eau injectée (t.eau, litres) et
   * humidité des déblais qui en découle. */
  function deblais(t, dProf, qEau, dt) {
    if (dProf > 0) t.volume += dProf * Math.PI * MARTEAU.bit ** 2 * BOURRELET.foison * BOURRELET.garde;
    // humidité : l'eau injectée (l/min) mouille les déblais ; EAU_MOUILLE litres (estimé) les rendent tout à fait
    // foncés. Jamais en arrière : rien ne les sèche pendant la partie.
    if (qEau > 0) t.eau += (qEau / 60) * dt;
    t.mouille = Math.min(1, t.eau / EAU_MOUILLE);
    majBourrelet(t);
  }
  /** Débit d'eau injecté (l/min) : pompe à eau en marche et eau de la mine présente (p. 186, 217). */
  const debitEau = (s) => (s.eau && !E.eauBasse ? (EAU_LPM_MAX * (Number.isFinite(s.debitEau) ? s.debitEau : 44)) / 100 : 0);
  let uDecor = null;
  const profondeur = () => (E.trou ? Math.max(0, E.trou.sol - E.trou.fond) : 0);
  /** Reset Hole Depth (p. 137 : amener le foret au contact de la surface, puis remettre la profondeur du trou à zéro) :
   * la profondeur affichée et la profondeur prédéfinie partent de la position du taillant à la remise à zéro.
   * resetAuRoc : la dernière remise à zéro a été faite taillant au roc (étape du scénario « Forer »). */
  function suivreReset(s) {
    const n = s.resetProfondeur || 0;
    if (E.resetVu === null) { E.resetVu = n; return; }
    if (n !== E.resetVu) { E.resetVu = n; E.origine = profondeur(); E.resetAuRoc = !!E.trou || E.surFond; }
  }
  const profondeurAffichee = () => Math.max(0, profondeur() - E.origine);

  // ---------------------------------------------------------------- refus (un message par appui)
  const actifs = new Set();
  function refuser(cle, fr, en, evt) {
    actifs.add(cle);
    if (E.refus.has(cle)) return;
    const msg = t2(fr, en);
    E.refus.set(cle, msg);
    dire(msg);
    emit({ type: 'verrou', msg, cle, refus: { fr, en } });
    if (evt) emit({ type: evt });
  }

  // ---------------------------------------------------------------- rotation et filets
  /**
   * Rotation de la tête de da (rad, positif vers l'avant : sens horaire vu de dessus, sens du forage).
   * Le couple passe par les joints entre la tête et le premier objet tenu en rotation (plaque, pinces serrées) :
   * vers l'avant, le premier joint non serré se visse ; vers l'arrière, le premier joint desserré se dévisse, sinon le
   * premier joint candidat casse (15°). Le piston cannelé bloque le joint de la tête. Sans objet tenu, tout tourne.
   * Retourne { da (rotation de la broche), df (déplacement imposé par le filet), cale }.
   */
  function tourner(da, manuel) {
    const ch = chaine();
    if (!ch.length || !da) return { da, df: 0 };
    const avec = (k, a) => { for (let i = 0; i < k; i++) ch[i].ang -= a; }; // objets au-dessus du joint k : avec la tête
    let h = ch.findIndex(tenuRot);
    // taillant au fond : le frottement sur la roche retient le train, la rotation du forage serre un joint lâche (p. 203)
    const fond = h < 0 && da > 0 && E.surFond && ch[ch.length - 1] === marteau;
    if (fond) h = ch.length - 1;
    if (h < 0) { avec(ch.length, da); return { da, df: 0 }; }
    if (da > 0) {
      let k = -1;
      for (let i = 0; i <= h; i++) { if (i === 0 && E.spline) continue; if (joint(ch, i).eng < 1) { k = i; break; } }
      if (k < 0 && fond) { avec(ch.length, da); return { da, df: 0 }; }
      if (k < 0) return { da: 0, df: 0, cale: true };
      const J = joint(ch, k);
      const d = Math.min(1 - J.eng, da / (2 * Math.PI * TOURS));
      J.eng += d; J.rupt = 0;
      if (J.eng >= 1 - 1e-9) {
        // joint resserré : un nouveau cassage repart de zéro (et peut de nouveau donner la faute du quart de tour)
        J.eng = 1; J.casse = false; J.quart = 0; J.faute = false;
        emit({ type: 'serre', joint: k === 0 ? 'tete' : 'train', item: ch[Math.min(k, ch.length - 1)].id });
      }
      const a = d * 2 * Math.PI * TOURS;
      avec(k, a);
      return { da: a, df: -PIN * d };
    }
    const a = -da;
    const cand = [];
    for (let i = 0; i <= h; i++) if (!(i === 0 && E.spline)) cand.push(i);
    if (!cand.length) return { da: 0, df: 0, cale: true };
    const lache = cand.find((i) => joint(ch, i).casse || joint(ch, i).eng < 1);
    if (lache !== undefined) {
      const J = joint(ch, lache);
      const d = Math.min(J.eng, a / (2 * Math.PI * TOURS));
      J.eng -= d;
      const ad = d * 2 * Math.PI * TOURS;
      J.quart = (J.quart || 0) + ad;
      // procédure de désaccouplement : rotation inverse de 60 à 90°, jamais plus d'un quart de tour (p. 191 ; p. 205,
      // étape 5). Une faute par joint de tête cassé : la remontée en casse un par tige.
      if (lache === 0 && manuel && E.plaqueSur && J.quart > 90 * DEG && !J.faute) { J.faute = true; emit({ type: 'quart-tour' }); }
      avec(lache, -ad);
      if (J.eng <= 1e-9) separer(ch, lache);
      return { da: -ad, df: PIN * d };
    }
    const k = cand[0];
    const J = joint(ch, k);
    J.rupt = (J.rupt || 0) + a;
    avec(k, -a);
    if (J.rupt >= RUPT) { J.casse = true; J.quart = J.rupt; emit({ type: 'casse', joint: k === 0 ? 'tete' : 'train', item: ch[Math.min(k, ch.length - 1)].id }); }
    return { da: -a, df: 0 };
  }

  function separer(ch, k) {
    if (k === 0) {
      emit({ type: 'separe', joint: 'tete', item: E.td.item.id });
      E.td = null;
    } else {
      emit({ type: 'separe', joint: 'train', item: ch[k - 1].id });
      ch[k - 1].bas = null;
    }
  }

  // ---------------------------------------------------------------- limites de la tête
  function limites(f0, ch = chaine()) {
    const fb = rig.bodies.get('feed');
    const L = { lo: fb.min, hi: fb.max, rLo: 'course', rHi: 'course', sous: null };
    const plancher = (f, r, it = null) => { if (f > L.lo) { L.lo = f; L.rLo = r; L.sous = it; } };
    const plafond = (f, r) => { if (f < L.hi) { L.hi = f; L.rHi = r; } };
    const bas = ch.length ? ch[ch.length - 1] : null;
    const yBas = bas ? bas.y : SAVER + f0;
    const iBas = bas ? E.axe.indexOf(bas) : E.axe.length;
    const dessous = iBas > 0 ? E.axe[iBas - 1] : null;
    if (dessous) plancher(f0 + pointe(dessous) - yBas, 'contact', dessous);
    if (presAxe()) plancher(BRAS_HAUT - SAVER, 'bras');
    for (const it of ch) {
      if (it === E.plaqueSur) { plancher(f0 + JOINT - haut(it), 'plaque'); plafond(f0 + JOINT + FENETRE - haut(it), 'plaque-haut'); }
      if (it === E.pince && serre()) { plancher(f0, 'pinces'); plafond(f0, 'pinces'); }
      if (it.kind === 'marteau') {
        const fond = fondEff();
        if (fond > -Infinity) plancher(f0 + fond - it.y, 'fond');
        plafond(f0 + HAMMER_STOW - it.y, 'racleurs');
        for (const [y0, y1, r] of SECTIONS) {
          if (r <= GUIDE.r0 + E.c + 1e-4) continue;
          const a = it.y + y0, b = it.y + y1;
          if (b <= GUIDE.bande[0] + 1e-4) plafond(f0 + GUIDE.bande[0] - b, 'guide');
          else if (a >= GUIDE.bande[1] - 1e-4) plancher(f0 + GUIDE.bande[1] - a, 'guide');
        }
      }
    }
    if (!E.plaqueSur && v('slip') < 0.05 && yBas >= PLAQUE.haut - 1e-4) plancher(f0 + PLAQUE.haut - yBas, 'plaque-fermee');
    if (L.lo > L.hi) L.hi = L.lo = Math.min(Math.max(f0, L.lo), L.hi);
    return L;
  }

  // ---------------------------------------------------------------- objets à la hauteur de la plaque et du guide
  const aLaPlaque = () => E.axe.find((it) => it.y < PLAQUE.haut && haut(it) > PLAQUE.bas) || null;
  const meplatsAlignes = (it) => it && haut(it) >= JOINT - 1e-4 && haut(it) <= JOINT + FENETRE + 1e-4;
  /** Ouverture minimale des mâchoires du guide-mèche (contact avec la section dans la bande). */
  function guideMin() {
    let c = 0;
    for (const it of E.axe) {
      const secs = it.kind === 'marteau' ? SECTIONS : [[0, it.L, TIGE.r]];
      for (const [y0, y1, r] of secs) {
        if (it.y + y1 > GUIDE.bande[0] && it.y + y0 < GUIDE.bande[1]) c = Math.max(c, r - GUIDE.r0);
      }
    }
    return c;
  }

  // ---------------------------------------------------------------- forces d'avance
  /** Fraction (0 à 1) d'un réglage de la console en % (abaissement, retenue). */
  const reglage = (x) => Math.min(100, Math.max(0, Number(x) || 0)) / 100;
  /**
   * Forces sur la tête de rotation (N) selon le sous-mode de forage (p. 141) :
   *   - défaut : pressions d'avance et de levage maximales, retenue minimale, non réglables (p. 141 et 254) ;
   *   - forage manuel : abaissement et retenue réglés par l'opérateur (p. 145 et 182) ;
   *   - Accrafeed : abaissement réglé par l'opérateur, retenue commandée par la pression de rotation (p. 147, 230, 231) ;
   *   - forage inversé : l'abaissement règle la pression du palan (levage) au lieu de la pression d'avance (p. 148).
   * poids : poids de la tête, de son chariot et des objets qu'elle tient, le long de l'axe ; en bas du trou, il s'ajoute
   * à l'abaissement (p. 234 ;
   * le forage en haut du trou, où il s'y opposerait, n'est pas simulé : solAxe). nette : force du taillant sur le fond
   * quand l'avance y appuie (abaissement + poids − retenue ; la retenue peut annuler l'abaissement, p. 253).
   */
  function forcesAvance(s, ch) {
    // Drill Lock n'existe qu'en forage manuel ou en Accrafeed (p. 145, 147), le forage inversé avec le forage manuel
    // (p. 148) : hors de ces sous-modes, sous-mode par défaut
    const regle = !!(s.manual || s.accrafeed || s.lock || s.reverse);
    // Forage inversé : l'abaissement règle le palan ; la poussée n'est plus réglée par lui et reste maximale, comme en
    // sous-mode par défaut (p. 254 ; interprétation : le manuel ne donne pas la pression d'avance en forage inversé).
    const abaissement = regle && !s.reverse ? reglage(s.pulldown) * F_AVANCE_MAX : F_AVANCE_MAX;
    const levage = s.reverse ? reglage(s.pulldown) * F_AVANCE_MAX : F_AVANCE_MAX; // hors forage inversé : maximal (p. 254)
    // retenue minimale en sous-mode par défaut (p. 254) ; liée à la pression de rotation en Accrafeed (p. 231)
    const retenue = !regle ? 0 : s.accrafeed ? E.retenueAuto * F_AVANCE_MAX : reglage(s.holdback) * F_AVANCE_MAX;
    const poids = 9.81 * ch.reduce((m, it) => m + it.m, MASSE_TETE) * Math.max(0, E.cosAxe);
    return { abaissement, retenue, levage, poids, nette: abaissement + poids - retenue };
  }

  // ---------------------------------------------------------------- commandes → demandes au circuit
  let cmdCour = {};
  // contrôle du toit pour la tête qui monte, posé par le pilote (setLimiteToit) : (f0, f1) → mouvement permis
  let limiteToit = null;
  /**
   * cmd : { avance (-1..1, + vers l'avant), rotation (-1..1, + vers l'avant), vissage (+1 Makeup, -1 Breakout),
   *         plaque (+1 Slip In, -1 Slip Out), guide (+1 Centralizer In, -1 Out), bras (+1 Arm In, -1 Arm Out),
   *         pinces (+1 Clamp Close, -1 Clamp Open), carrousel (+1 Rotate In, -1 Rotate Out) }
   * s : état de la console ERIS ; ok : circuit hydraulique disponible.
   */
  function preparer(dt, cmd, s, ok) {
    cmdCour = cmd;
    // un refus reste affiché tant que la commande refusée est maintenue (un message par appui)
    for (const cle of [...E.refus.keys()]) if (!actifs.has(cle)) E.refus.delete(cle);
    actifs.clear();
    const dem = [];
    solCache = null;
    suivreTrou();
    const ch = chaine();
    // taillant au fond, ou percussion au pas précédent : le fond a reculé de la pénétration de ce pas (quelques
    // millimètres en temps accéléré) et la tête l'y suit
    const auFond = E.surFond || E.percussion;
    E.cosAxe = cosAxe();
    // ---- verrouillage de la foreuse (p. 145) : avance et rotation automatiques ; recul de 2 s quand il tombe
    // (p. 233, étape 15). La chute est notée ici, mais le recul n'est armé qu'une fois la machine en état de marche
    // (plus bas) : Drill Lock coupé par l'arrêt d'urgence ou l'arrêt de la pompe ne fait pas reculer l'avance, tout
    // s'arrête (p. 44-45).
    const chute = E.lockPrec && !s.lock && (ch.some((it) => it.kind === 'marteau') && E.trou && (marteau.y - E.trou.fond) < 0.06);
    // le recul de fin de Drill Lock remplace un antiblocage en cours ; hors Accrafeed, pas d'antiblocage (p. 230)
    if ((E.lockPrec && !s.lock) || !s.accrafeed) E.antiblocage = 0;
    E.lockPrec = s.lock;
    if (!s.lock) E.finCourse = false;
    // pompe arrêtée ou arrêt d'urgence : toutes les fonctions en cours sont arrêtées (p. 44-45). L'indexage du
    // carrousel en cours est annulé comme le recul : au redémarrage, le carrousel ne repart pas seul vers l'alvéole
    // visée avant l'arrêt (mouvements inopinés du carrousel, p. 200), ni sur un appui fait pendant l'arrêt.
    if (!ok) {
      E.recul = 0; E.antiblocage = 0; E.charge = 0; E.pLevage = 0; E.rotAvant = false;
      E.carCible = v('carousel'); E.indexPrec = cmd.carrousel || 0;
      return dem;
    }
    if (chute) {
      E.recul = T_RECUL; E.ajuste = false;
      emit({ type: 'recul' });
    }
    // après le recul de 2 s, l'opérateur ajuste l'avance à la main pour aligner les méplats (p. 233, étape 16) :
    // ajuste passe à vrai au premier mouvement d'avance commandé une fois le recul fini
    if (!(E.recul > 0) && cmd.avance) E.ajuste = true;
    let rpm = 0, feed = null, manuel = false;
    if (E.recul > 0) {
      feed = { fn: 'feed', v: V_RECUL };
    } else if (s.lock) {
      rpm = rpmVerrou(s);
      // vitesse d'avance automatique (p. 145) : l'abaissement règle une pression (p. 182), pas la vitesse. Ouverture du
      // tiroir de 50 %, vitesse prédéfinie de l'Accrafeed (réglage par défaut du menu de configuration, p. 230, étape 5) ;
      // en forage manuel et en forage inversé, le manuel ne la donne pas : même valeur, estimée. Elle reste au-dessus de
      // la pénétration en temps accéléré (×20 : 0,2 m/s), pour que le taillant suive le fond sans à-coups.
      feed = { fn: 'feed', s: -V_LOCK, ext: auFond ? BIT_LOAD : 0 };
    } else if (cmd.vissage > 0) {
      rpm = RPM_VISSAGE * cmd.vissage;
      feed = { fn: 'feed', v: -V_VISSAGE };
    } else if (cmd.vissage < 0) {
      rpm = -RPM_VISSAGE * -cmd.vissage;
      feed = { fn: 'feed', v: V_DEVISSAGE };
    } else {
      if (cmd.rotation) { rpm = RPM_MAX * cmd.rotation; manuel = cmd.rotation < 0; }
      // la course de la manette règle la vitesse d'avance (p. 141, 182) ; 0,6 : vitesse réduite en forage manuel ou
      // Accrafeed (estimée)
      if (cmd.avance) feed = { fn: 'feed', s: -cmd.avance * (s.manual || s.accrafeed ? 0.6 : 1), ext: cmd.avance > 0 && auFond ? BIT_LOAD : 0 };
    }
    // antiblocage Accrafeed en cours : l'avance recule pendant deux secondes pour éloigner le taillant du roc et rincer
    // le trou, quelle que soit la commande d'avance ; la rotation continue (p. 230 et 235)
    if (E.antiblocage > 0 && !(E.recul > 0)) feed = { fn: 'feed', v: V_RECUL };
    E.manuelInverse = manuel;

    // ---- forces d'avance (forcesAvance)
    const f = forcesAvance(s, ch);
    const descend = !!feed && ((feed.s ?? 0) < 0 || (feed.v ?? 0) < 0);
    const monte = !!feed && ((feed.s ?? 0) > 0 || (feed.v ?? 0) > 0);
    // la retenue peut totalement compenser l'abaissement (p. 253) : l'avance ne descend plus (le vissage impose sa
    // course par le filet et se fait en sous-mode par défaut, retenue minimale)
    if (descend && !cmd.vissage && f.nette <= 0) {
      feed = null;
      // sans retenue (mât couché : la tête ne pèse plus le long de l'axe), c'est l'abaissement qui manque (p. 253 :
      // avance nulle dans un sens, vérifier que la pression d'abaissement est suffisante)
      if (f.retenue > 0) refuser('retenue', 'La retenue compense totalement l’abaissement : l’avance ne descend plus (p. 253). Diminuer la retenue.',
        'Holdback fully cancels pulldown: the feed no longer moves down (p. 253). Lower the holdback.');
      else refuser('abaissement', 'Pression d’abaissement nulle : l’avance ne descend pas (p. 253). Augmenter l’abaissement.',
        'Zero pulldown pressure: the feed does not move down (p. 253). Increase pulldown.');
    }
    // force du taillant sur le fond quand l'avance y appuie (charge sur le taillant, p. 183-184)
    E.charge = feed && descend ? Math.max(0, f.nette) : 0;
    // levage : pression du vérin d'avance qui lève la tête, son chariot et ce qu'elle porte, frottement du vérin
    // compris (le frottement dans le trou n'est pas simulé), calculée par le circuit (hydraulics.js) ; l'affichage de
    // la pression de retenue indique la pression (force) de levage pendant l'extraction (p. 234)
    E.pLevage = monte ? plant.hyd.pressure('feed', 1, plant.carried()) : 0;
    // forage inversé : la pression du palan, réglée par l'abaissement, doit suffire à lever le train (p. 148). Un vérin
    // limité en pression avance à sa vitesse tant que la charge reste sous la limite, et cale au-delà, à la pression
    // du palan. (Le dévissage impose sa course par le filet et se fait en sous-mode par défaut, levage maximal.)
    const pPalan = f.levage / A_AVANCE / BAR;
    if (monte && !cmd.vissage && E.pLevage > pPalan) {
      feed = null;
      E.pLevage = pPalan;
      refuser('palan', 'Forage inversé : la pression du palan, réglée par l’abaissement, ne suffit pas à lever la tête et ce qu’elle porte (p. 148). Augmenter l’abaissement.',
        'Reverse drilling: the hoist pressure, set by pulldown, is too low to lift the top drive and what it carries (p. 148). Increase pulldown.');
    }

    // rotation vers l'avant interdite avec le piston cannelé engagé (p. 203)
    if (rpm > 0 && E.spline) {
      refuser('cannelure', 'Piston cannelé engagé : ne jamais tourner vers l’avant (p. 203). Le désengager d’abord.',
        'Spline piston engaged: never rotate forward (p. 203). Disengage it first.', 'cannelure-avant');
      rpm = 0;
    }
    E.rotAvant = rpm > 0;
    if (rpm) {
      // couple résistant : forage au fond (verrouillé, ou rotation vers l'avant), sinon rotation libre. Une charge
      // excessive sur le taillant augmente le couple, donc la pression de rotation (p. 184 et 234 ; loi estimée, au plus
      // le double) ; un trépan coincé ou un trou qui se bloque aussi (E.blocage, p. 230 et 240).
      const conseillee = s.air ? CHARGE_CONSEILLEE.forage : CHARGE_CONSEILLEE.collier;
      const exces = Math.min(2, Math.max(0, E.charge / conseillee - 1));
      // Rotation calée au pas précédent dans le même sens (joint serré et objet tenu, ou fin de Makeup « à pleine
      // puissance », p. 234, étape 26) : le moteur force, la pression de rotation monte (couple estimé COUPLE.cale).
      const couple = E.cale && E.cale === Math.sign(rpm) ? COUPLE.cale
        : auFond && (s.lock || cmd.rotation > 0)
          ? (COUPLE.forage + COUPLE.parMetre * profondeur()) * (1 + 0.5 * exces) * (1 + (E.blocage || 0))
          : COUPLE.libre * (1 + (E.blocage || 0));
      dem.push({ fn: 'spin', v: -rpm * RAD, ext: couple });
    }
    if (feed) dem.push(feed);

    // ---- plaque coulissante
    if (cmd.plaque > 0) {
      if (Math.abs(E.rpm) > 1 || rpm) refuser('plaque-rot', 'Arrêter la rotation avant d’engager la plaque coulissante (p. 200, étape 2).', 'Stop rotation before engaging the slip plate (p. 200, step 2).');
      else { const d = plant.toward('slip', 0); if (d) dem.push(d); }
    } else if (cmd.plaque < 0 && v('slip') < rig.bodies.get('slip').max) {
      const X = E.plaqueSur;
      const lieAuTd = X && chaine().includes(X);
      const tenuBras = X && (segmentDe(X).includes(E.pince) && serre());
      if (X && !lieAuTd && !tenuBras && !surFondSeg(segmentDe(X))) {
        refuser('chute', 'Le train tomberait dans le trou : visser d’abord la tête sur le train (p. 207, étapes 16 et 17).', 'The string would drop into the hole: make up the top drive on it first (p. 207, steps 16-17).', 'chute');
      } else if (X && lieAuTd && haut(X) < JOINT + LEVE && !surFondSeg(segmentDe(X))) {
        refuser('chargee', 'Retirer d’abord le poids de la plaque : avance en marche arrière, un peu (p. 202, étape 14).', 'Lift the weight off the slip plate first: feed reverse a little (p. 202, step 14).', 'plaque-chargee');
      } else { const d = plant.toward('slip', rig.bodies.get('slip').max); if (d) dem.push(d); }
    }

    // ---- bras de tiges
    if (cmd.bras > 0 && v('clamp') < 0) {
      const R = E.pince && E.pince.lieu === 'bras' ? E.pince : null;
      const haute = E.axe.length ? E.axe[E.axe.length - 1] : null;
      if (SAVER + v('feed') < BRAS_HAUT && !R) refuser('bras-td', 'Tête trop basse : la remonter au-dessus des bras avant de les amener sur l’axe.', 'Top drive too low: raise it above the arms before bringing them to the axis.');
      else if (R && SAVER + v('feed') < pointe(R) + 0.005) refuser('stage2', 'Remonter la tête jusqu’à STAGE 2 avant d’amener la tige sur l’axe (p. 201, étape 6).', 'Raise the top drive to STAGE 2 before bringing the rod to the axis (p. 201, step 6).');
      else if (R && haute && pointe(haute) > R.y - 0.002) refuser('axe-encombre', 'Axe de forage encombré : le train dépasse sous la tige (méplats sur la plaque, p. 200, étape 1).', 'Drill axis obstructed: the string sticks up under the rod (flats on the slip plate, p. 200, step 1).');
      else if (!R && !ouvert() && E.axe.some(dansZoneBras)) refuser('bras-ouvrir', 'Ouvrir complètement les pinces avant d’amener le bras sur la tige (p. 206, étape 10).', 'Open the clamp fully before bringing the arm to the rod (p. 206, step 10).');
      else if (R && !serre()) refuser('bras-guide', 'Serrer les pinces sur la tige avant de déplacer le bras (p. 201, étape 7).', 'Close the clamp on the rod before moving the arm (p. 201, step 7).');
      else { const d = plant.toward('clamp', 0); if (d) dem.push(d); }
    } else if (cmd.bras < 0 && v('clamp') > CLAMP_STROKE) {
      const X = E.pince;
      const lie = X && X.lieu === 'axe' && (chaine().includes(X) || X.bas || E.axe[E.axe.indexOf(X) + 1]?.bas);
      const k = transfert();
      if (X && lie && !ouvert()) refuser('bras-lie', 'Tige encore vissée : ouvrir complètement les pinces, ou la dévisser d’abord (p. 202, étape 13 ; p. 207, étape 14).', 'Rod still made up: open the clamp fully, or break it out first (p. 202, step 13; p. 207, step 14).');
      else if (X && !lie && !serre()) refuser('bras-guide', 'Serrer les pinces sur la tige avant de déplacer le bras (p. 207, étape 13).', 'Close the clamp on the rod before moving the arm (p. 207, step 13).');
      else if (X && !lie && (X.y < RAMPE - 0.002 || X.y > RAMPE + STAGE1)) refuser('stage1', 'Hauteur de la tige : la placer au niveau du carrousel (STAGE 1) avant de la ranger (p. 207, étape 12).', 'Rod height: bring it level with the carousel (STAGE 1) before storing it (p. 207, step 12).');
      else if (X && !lie && (pleine(k) || !indexe())) refuser('alveole', 'Alvéole du carrousel occupée : tourner le carrousel vers l’extérieur jusqu’à une alvéole vide (p. 207, étape 15).', 'Carousel slot occupied: rotate the carousel out to an empty slot (p. 207, step 15).');
      else if (!X && !ouvert() && (pleine(k) || !indexe())) refuser('fourche', 'Ouvrir les pinces : la fourche fermée ne peut pas entrer dans l’alvéole occupée.', 'Open the clamp: the closed fork cannot enter the occupied slot.');
      // au-delà de BRAS_DEGAGE, le bras entre dans le volume balayé par le carrousel : refusé tant que le carrousel
      // tourne ou reste arrêté entre deux alvéoles (pompe arrêtée ou arrêt d'urgence pendant un indexage, p. 44-45) ;
      // la fourche, même grande ouverte et vide, y heurterait une tige rangée. Le bras va au carrousel une fois la
      // tige suivante amenée à sa position (p. 202, étape 13).
      else if (!brasDegage() && (!indexe() || carTourne())) refuser('car-index', 'Carrousel en rotation ou arrêté entre deux alvéoles : attendre la fin de l’indexage, ou l’amener sur une alvéole (Rotate In ou Rotate Out), avant d’y entrer le bras.', 'Carousel turning or stopped between two slots: wait for indexing to finish, or bring it onto a slot (Rotate In or Rotate Out), before moving the arm in.');
      else { const d = plant.toward('clamp', CLAMP_STROKE); if (d) dem.push(d); }
    }

    // ---- carrousel : un appui = une alvéole (Rotate In : tige suivante ; Rotate Out : alvéole précédente). Il peut
    // tourner à tout moment pendant le forage (p. 202, remarque de l'étape 13), sauf si le bras, entre l'axe et le
    // carrousel, est dans le volume qu'il balaie (brasDegage).
    if (cmd.carrousel && cmd.carrousel !== E.indexPrec) {
      if (!brasDegage() && !brasCarrousel()) refuser('car-bras', 'Bras entre l’axe et le carrousel : la fourche toucherait les tiges du carrousel en rotation. L’amener dans le carrousel ou le ramener vers l’axe.', 'Arm between the axis and the carousel: the fork would hit the carousel rods while turning. Bring it into the carousel or back toward the axis.');
      else if (brasCarrousel() && !ouvert()) refuser('car-pinces', 'Ouvrir complètement les pinces du bras avant de tourner le carrousel (p. 202, étape 13).', 'Open the arm clamp fully before rotating the carousel (p. 202, step 13).');
      else {
        // carrousel sur une alvéole (même tolérance qu'indexe) : l'alvéole voisine. Arrêté entre deux alvéoles (pompe
        // arrêtée ou arrêt d'urgence pendant un indexage) : la plus proche dans le sens demandé, sans en sauter une.
        const kc = -E.carCible / PAS, kr = Math.round(kc);
        const k = Math.abs(kc - kr) * PAS < 0.004 ? kr + cmd.carrousel : cmd.carrousel > 0 ? Math.floor(kc) + 1 : Math.ceil(kc) - 1;
        E.carCible = carouselAngle(k);
      }
    }
    E.indexPrec = cmd.carrousel || 0;
    if (Math.abs(E.carCible - v('carousel')) > 1e-6) { const d = plant.toward('carousel', E.carCible); if (d) dem.push(d); }

    return dem;
  }

  /** Segment (objets liés par leurs filets) qui contient it, du bas vers le haut. */
  function segmentDe(it) {
    let i = E.axe.indexOf(it);
    if (i < 0) return [it];
    while (i > 0 && E.axe[i].bas) i--;
    const out = [E.axe[i]];
    while (i + 1 < E.axe.length && E.axe[i + 1].bas) out.push(E.axe[++i]);
    return out;
  }
  const surFondSeg = (seg) => seg[0].kind === 'marteau' && E.trou && seg[0].y - E.trou.fond < 0.002;

  // ---------------------------------------------------------------- application d'un pas
  function appliquer(res, dt, s, ok) {
    const cmd = cmdCour;
    let bouge = false;
    // ---- rotation
    const rs = res.get('spin');
    let tour = { da: 0, df: 0 };
    if (rs?.qdot) {
      const daCmd = -rs.qdot * dt; // > 0 vers l'avant
      tour = tourner(daCmd, E.manuelInverse);
      E.cale = tour.cale ? Math.sign(daCmd) : 0;
      if (tour.cale && !cmd.vissage) {
        refuser('cale', 'Rotation calée : joint serré et objet tenu (plaque ou pinces). Vérifier la plaque, les pinces et le piston cannelé.',
          'Rotation stalled: tight joint and a held part (plate or clamp). Check the plate, the clamp and the spline piston.');
      }
      if (tour.da) { rig.set('spin', v('spin') - tour.da); bouge = true; }
    }
    if (!rs?.qdot) E.cale = 0;
    E.rpm = dt > 0 ? (tour.da / dt) / RAD : 0;
    E.pression = tour.cale ? 1 : 0;
    // pression de rotation (bar) donnée par le circuit : frottement + couple résistant / cylindrée (hydraulics.js)
    E.pRot = ok ? rs?.p || 0 : 0;
    const pAvant = E.rotAvant ? E.pRot : 0;
    // Accrafeed : la retenue suit la pression de rotation avant (p. 230 et 231 : le trépan se bloque, la pression de
    // rotation augmente, la retenue aussi et soulage le taillant ; elle retombe avec la pression). Loi estimée : nulle
    // sous 60 % du seuil de l'antiblocage, égale à l'abaissement au seuil, lissée sur environ une seconde.
    const cibleRetenue = s.accrafeed ? Math.min(1, Math.max(0, (pAvant - 0.6 * P_ANTIBLOCAGE) / (0.4 * P_ANTIBLOCAGE))) * reglage(s.pulldown) : 0;
    E.retenueAuto += (cibleRetenue - E.retenueAuto) * Math.min(1, dt);
    // antiblocage (mode Accrafeed, p. 231 et 235) : pression de rotation avant de 1200 psi ou plus, l'avance recule
    // pendant deux secondes ; si la pression y reste, le cycle recommence (« cycle continu », p. 230)
    // pendant le forage seulement : pas pendant un Makeup ou un Breakout, dont la course est imposée par le filet. Le
    // message n'est dit qu'au premier recul d'un cycle continu ; il le sera de nouveau quand la pression sera retombée.
    if (E.antiblocage > 0) E.antiblocage = Math.max(0, E.antiblocage - dt);
    else if (s.accrafeed && ok && !cmd.vissage && pAvant >= P_ANTIBLOCAGE) {
      E.antiblocage = T_RECUL;
      emit({ type: 'antiblocage' });
      if (!E.cycleAntiblocage) dire(t2('Antiblocage Accrafeed : pression de rotation de 1200 psi ou plus, l’avance recule pendant deux secondes ; le cycle recommence tant que la pression y reste (p. 230).',
        'Accrafeed anti-jam: rotation pressure at or above 1200 psi, the feed backs off for two seconds; the cycle repeats while the pressure stays there (p. 230).'));
      E.cycleAntiblocage = true;
    } else if (pAvant < P_ANTIBLOCAGE || !s.accrafeed) E.cycleAntiblocage = false;

    // ---- avance
    const f0 = v('feed');
    const ch = chaine();
    const lim = limites(f0, ch);
    let f1 = f0;
    if (tour.df) f1 = Math.min(rig.bodies.get('feed').max, Math.max(rig.bodies.get('feed').min, f0 + tour.df));
    else if (res.get('feed')?.qdot) {
      f1 = Math.min(lim.hi, Math.max(lim.lo, f0 + res.get('feed').qdot * dt));
      // tête qui monte : le haut de l'avance garde ses distances au toit, comme le mât (pilote.teteSousToit)
      if (f1 > f0 && limiteToit && !limiteToit(f0, f1)) f1 = f0;
    }
    if (f1 !== f0) { rig.set('feed', f1); bouge = true; }
    poserChaine(v('feed'), ch);
    const contre = res.get('feed')?.qdot < 0 && v('feed') <= lim.lo + 1e-6 ? lim.rLo : '';
    // avance qui descend : arrêtée par une butée (appui), ou libre, à la pression que le circuit calcule (hydraulics.js)
    E.appui = !!contre;
    E.pAvance = ok && res.get('feed')?.qdot < 0 ? res.get('feed').p || 0 : 0;
    const libre = !cmd.vissage && !tour.df; // avance commandée seule (le vissage impose la course par le filet)
    if (libre && contre === 'bras') refuser('td-bras', 'Tête bloquée : écarter le bras de tiges de l’axe avant de descendre.', 'Top drive blocked: swing the rod arm away from the axis before lowering.');
    if (libre && contre === 'pinces') refuser('td-pinces', 'Tige serrée par les pinces du bras : les desserrer légèrement pour la descendre (p. 202, étape 10).', 'Rod held by the arm clamp: loosen it slightly to lower it (p. 202, step 10).');
    if (libre && contre === 'plaque') refuser('td-plaque', 'Train posé sur la plaque coulissante : elle porte le poids.', 'String resting on the slip plate: it carries the weight.');
    if (libre && contre === 'guide') refuser('td-guide', 'Mâchoires du guide-mèche fermées : le taillant ne passe pas.', 'Centralizer jaws closed: the bit cannot pass.');
    if (res.get('feed')?.qdot > 0 && v('feed') >= lim.hi - 1e-6 && lim.rHi === 'racleurs' && ch.length) refuser('racleurs', 'Marteau rangé : le taillant est sous les racleurs du centreur.', 'Hammer stored: the bit is under the centralizer wipers.');

    // ---- début de vissage au contact (Makeup ou rotation vers l'avant) : l'objet du dessous doit être tenu
    if (contre === 'contact' && lim.sous && (cmd.vissage > 0 || cmd.rotation > 0)) {
      const sous = lim.sous;
      if (tenuRot(sous) || segmentDe(sous).some(tenuRot)) {
        if (ch.length) ch[ch.length - 1].bas = { eng: 1e-3, casse: false, rupt: 0, quart: 0 };
        else E.td = { item: sous, eng: 1e-3, casse: false, rupt: 0, quart: 0 };
        if (!ch.length && E.spline) E.spline = false;
        // item : objet du dessous ; dessus : objet qui s'y visse (null : la tête de rotation)
        emit({ type: 'engage', item: sous.id, dessus: ch.length ? ch[ch.length - 1].id : null });
      } else refuser('vis-libre', 'Objet du dessous libre en rotation : fermer la plaque sur ses méplats ou serrer les pinces avant de visser.', 'Part below free to turn: close the slip plate on its flats or clamp it before making up.');
    } else if (contre === 'contact' && !cmd.vissage && !s.lock) refuser('contact', 'Contact des filets : passer en Mise en place (Makeup) pour visser (p. 201, étape 9).', 'Threads in contact: use Makeup to screw them together (p. 201, step 9).');

    // ---- piston cannelé (p. 205, étape 6) : s'engage dans les cannelures de l'objet vissé à la tête
    const sp = !!s.spline && !!E.td && E.td.eng > 0.8;
    if (sp !== E.spline) { E.spline = sp; emit({ type: sp ? 'cannelure' : 'cannelure-off' }); }

    // ---- plaque coulissante
    const rsl = res.get('slip');
    if (rsl?.qdot) {
      const s0 = v('slip');
      let s1 = plant.step('slip', rsl.qdot, dt, rsl.qdot < 0 ? 0 : rig.bodies.get('slip').max);
      const X = aLaPlaque();
      E.plaqueBute = false;
      if (rsl.qdot < 0 && X && !meplatsAlignes(X)) { if (s1 < 0.05) { s1 = Math.min(s0, Math.max(s1, 0.05)); E.plaqueBute = true; } }
      rig.set('slip', s1);
      if (s1 < 0.045 && X && meplatsAlignes(X) && E.plaqueSur !== X) { E.plaqueSur = X; emit({ type: 'plaque', item: X.id }); }
      if (s1 >= 0.045 && E.plaqueSur) { emit({ type: 'plaque-libre', item: E.plaqueSur.id }); E.plaqueSur = null; }
      bouge = true;
    }
    if (E.plaqueBute && cmd.plaque > 0) refuser('plaque-bute', 'La plaque bute sur la tige : aligner les méplats sur la plaque (p. 200, étape 1).', 'The plate bears on the rod: align the flats with the plate (p. 200, step 1).');

    // ---- mâchoires du guide-mèche (cinématique, pompe en marche)
    if (ok && cmd.guide) {
      const c1 = Math.min(GUIDE.max, Math.max(guideMin(), E.c - cmd.guide * GUIDE.v * dt));
      if (c1 !== E.c) { E.c = c1; bouge = true; }
    }

    // ---- bras
    const rcl = res.get('clamp');
    if (rcl?.qdot) {
      const g0 = v('clamp');
      // Arm Out vers un carrousel qui tourne ou reste entre deux alvéoles : arrêt au bord du volume balayé (refus
      // 'car-index' au pas suivant)
      const tgt = rcl.qdot > 0 ? 0 : brasDegage() && (!indexe() || carTourne()) ? BRAS_DEGAGE * CLAMP_STROKE : CLAMP_STROKE;
      const X = E.pince;
      // tige libre serrée qui quitte l'axe : elle suit le bras
      if (X && X.lieu === 'axe' && rcl.qdot < 0 && serre()) { E.axe.splice(E.axe.indexOf(X), 1); X.lieu = 'bras'; }
      // fourche ouverte qui quitte une tige vissée
      if (X && X.lieu === 'axe' && rcl.qdot < 0 && ouvert()) E.pince = null;
      rig.set('clamp', plant.step('clamp', rcl.qdot, dt, tgt));
      if (v('clamp') !== g0) bouge = true;
      // tige amenée sur l'axe : elle rejoint la colonne de l'axe
      if (brasAxe() && E.pince && E.pince.lieu === 'bras') {
        const R = E.pince;
        R.lieu = 'axe';
        const i = E.axe.findIndex((it) => it.y > R.y);
        E.axe.splice(i < 0 ? E.axe.length : i, 0, R);
        emit({ type: 'tige-axe', item: R.id });
      }
    }

    // ---- pinces du bras (cinématique)
    // fermer les pinces dans le carrousel en rotation ou arrêté entre deux alvéoles : la fourche se refermerait à
    // travers une tige rangée. Les pinces se ferment sur la tige amenée à la position du bras (p. 202, étape 13).
    const pincesCar = ok && cmd.pinces > 0 && !brasDegage() && (!indexe() || carTourne());
    // bras relâché avant la butée côté axe (quelques millimètres) : la fourche se refermerait à côté de la tige, à vide
    const pincesAVide = ok && cmd.pinces > 0 && !pincesCar && !E.pince && !brasAxe() && presAxe() && E.axe.some(dansZoneBras);
    if (pincesAVide) refuser('bras-butee', 'Bras pas tout à fait sur l’axe : le rentrer jusqu’à la butée (Arm In maintenu) avant de fermer les pinces sur la tige (p. 206, étape 10).', 'Arm not fully on the axis: bring it in to the stop (hold Arm In) before closing the clamp on the rod (p. 206, step 10).');
    if (pincesCar) refuser('car-index-pinces', 'Carrousel en rotation ou arrêté entre deux alvéoles : attendre la fin de l’indexage, ou l’amener sur une alvéole (Rotate In ou Rotate Out), avant de fermer les pinces (p. 202, étape 13).', 'Carousel turning or stopped between two slots: wait for indexing to finish, or bring it onto a slot (Rotate In or Rotate Out), before closing the clamp (p. 202, step 13).');
    if (ok && cmd.pinces && !pincesCar && !pincesAVide) {
      let o1 = Math.min(1, Math.max(0, E.o - cmd.pinces * V_POUCE * dt));
      const X = E.pince;
      if (cmd.pinces < 0 && X && o1 >= SERRE) {
        // desserrer : la tige ne doit pas tomber (vissée, posée sur la plaque ou au fond, ou rendue à l'alvéole)
        const enPoche = brasCarrousel() && X.lieu === 'bras' && indexe() && !pleine(transfert());
        const tenue = X.lieu === 'axe' && (chaine().includes(X) || segmentDe(X).some((it) => it === E.plaqueSur) || segmentDe(X).length > 1);
        if (!enPoche && !tenue) {
          o1 = Math.min(o1, SERRE - 1e-3);
          refuser('pinces-chute', 'La tige tomberait : la visser d’abord, ou la ranger dans une alvéole vide.', 'The rod would drop: make it up first, or store it in an empty slot.');
        } else if (enPoche && X.lieu === 'bras') {
          X.lieu = 'poche'; X.k = transfert();
          E.pince = null;
          emit({ type: 'tige-rangee', item: X.id, k: X.k });
        }
      }
      if (o1 !== E.o) { E.o = o1; bouge = true; }
    }
    // fourche fermée autour d'un objet
    if (!E.pince && E.o < OUVERT) {
      if (brasAxe()) E.pince = E.axe.find((it) => it.kind === 'tige' && it.y < BRAS[0] && haut(it) > BRAS[1]) || null;
      else if (brasCarrousel() && indexe()) {
        const R = items.find((it) => it.lieu === 'poche' && it.k === transfert());
        if (R && E.o < SERRE) { R.lieu = 'bras'; E.pince = R; emit({ type: 'tige-prise', item: R.id }); }
      }
    }
    if (E.pince && E.o >= OUVERT) {
      if (E.pince.lieu === 'bras' && brasCarrousel()) { E.pince.lieu = 'poche'; E.pince.k = transfert(); }
      E.pince = null;
    }

    // ---- carrousel
    const rk = res.get('carousel');
    if (rk?.qdot) { rig.set('carousel', plant.step('carousel', rk.qdot, dt, E.carCible)); bouge = true; }

    // ---- percussion et pénétration
    bouge = forer(dt, s, ok) || bouge;

    // ---- objets non liés à la tête : ils reposent sur la plaque, le fond, ou l'objet du dessous
    const ch2 = chaine();
    for (const seg of segments()) {
      if (ch2.includes(seg[0]) || ch2.includes(seg[seg.length - 1])) continue;
      if (seg.includes(E.pince) && serre()) continue;
      let rest = -Infinity;
      if (E.plaqueSur && seg.includes(E.plaqueSur)) rest = Math.max(rest, JOINT - (haut(E.plaqueSur) - seg[0].y));
      if (seg[0].kind === 'marteau') rest = Math.max(rest, fondEff());
      const i = E.axe.indexOf(seg[0]);
      if (i > 0) rest = Math.max(rest, pointe(E.axe[i - 1]));
      if (!E.plaqueSur && v('slip') < 0.05 && seg[0].y >= PLAQUE.haut - 1e-3) rest = Math.max(rest, PLAQUE.haut);
      if (rest === -Infinity) rest = seg[0].y - 1;
      const dy = rest - seg[0].y;
      if (Math.abs(dy) < 1e-7) continue;
      const pas = dy < 0 ? Math.max(dy, -1 * dt) : dy;
      for (const it of seg) it.y += pas;
      bouge = true;
    }
    { const fd = fondEff(); E.surFond = fd > -Infinity && E.axe.includes(marteau) && marteau.y - fd < 0.002; }
    for (const it of items) if (it.lieu === 'poche' && it.y !== RAMPE) { it.y = it.y > RAMPE ? Math.max(RAMPE, it.y - dt) : RAMPE; bouge = true; }

    // ---- état affiché et masses portées
    afficher(s, ok);
    E.masses = calculerMasses();
    return bouge;
  }

  /** Groupes d'objets de l'axe liés par leurs filets, du bas vers le haut. */
  function segments() {
    const out = [];
    let cur = null;
    for (const it of E.axe) { if (cur && it.bas) cur.push(it); else { cur = [it]; out.push(cur); } }
    return out;
  }

  // ---------------------------------------------------------------- forage
  /** Trou qui se bloque (p. 240 et 241), passé la profondeur E.fissure : il se bloque tant que le taillant frappe au fond,
   *  se nettoie taillant décollé, tête en rotation. air : air de rinçage dans le trou. */
  function bloquer(dt, air) {
    const h = E.trou ? marteau.y - E.trou.fond : 0, monte = Math.max(0, h - E.hFond);
    E.hFond = h;
    if (E.fissure === null || (!E.bouchon && !(E.percussion && profondeur() >= E.fissure))) return;
    if (E.percussion) {
      if (!E.bouchon) emit({ type: 'blocage' });
      if (E.decolle) {
        E.decolle = false;
        emit({ type: 'force' });
        dire(t2('Le trou n’est pas nettoyé : ne pas pousser. Reculer doucement l’avance en gardant la rotation, jusqu’à ce que les débris ressortent (p. 241).', 'The hole is not clean: do not push. Reverse the feed gently while keeping the rotation on, until the cuttings come out again (p. 241).'));
      }
      const avant = E.bouchon;
      E.bouchon = Math.min(1, avant + dt / T_BLOQUE);
      if (avant < 1 && E.bouchon >= 1) {
        emit({ type: 'coince' });
        dire(t2('Trop tard : plus de débris, le train est coincé. Désactiver Drill Lock, réduire l’air (Collar Air), puis reculer doucement l’avance en gardant la rotation (p. 241).', 'Too late: no more cuttings, the string is stuck. Turn Drill Lock off, reduce the air (Collar Air), then reverse the feed gently while keeping the rotation on (p. 241).'));
      }
    } else if (h > 0.02) {
      E.decolle = true;
      if (E.rpm > 5) {
        E.bouchon = Math.max(0, E.bouchon - dt / T_NETTOIE);
        if (!E.bouchon) {
          E.fissure = null; E.decolle = false; E.propre = profondeur();
          emit({ type: 'trou-propre' });
          const signe = air ? t2('Les débris ressortent, la pression de rotation est retombée', 'The cuttings come out again, the rotation pressure has dropped') : t2('La pression de rotation est retombée', 'The rotation pressure has dropped');
          dire(signe + t2(' : le trou est propre. Former un collet dans la roche fracturée, à l’air de collier et à l’eau (p. 241).', ': the hole is clean. Form a collar in the fractured rock, with collar air and water (p. 241).'));
        }
      } else if (!(E.recul > 0)) {
        const avant = E.sansRotation;
        E.sansRotation += monte;
        if (avant <= SANS_ROTATION && E.sansRotation > SANS_ROTATION) {
          emit({ type: 'sans-rotation' });
          dire(t2('Garder la rotation en reculant : manette droite en bas à gauche (p. 241).', 'Keep the rotation on while reversing: right joystick down and left (p. 241).'));
        }
      }
    }
    E.blocage = COUPLE_BLOQUE * Math.sqrt(E.bouchon);
    E.debris = Math.max(0, 1 - 1.5 * Math.sqrt(E.bouchon));
  }
  /** Charge et rotation réglées pour forer (valeurs de la console, comme les étapes : etat()) ? */
  const regle = () => Math.abs(E.chargeReglee / CHARGE_CONSEILLEE.forage - 1) <= PRES_CHARGE && E.rpmReglee >= RPM_FORAGE[0] && E.rpmReglee <= RPM_FORAGE[1];
  function forer(dt, s, ok) {
    const ch = chaine();
    const lie = ch.includes(marteau);
    const fond = fondEff();
    E.surFond = fond > -Infinity && marteau.y - fond < 0.002;
    // l'avance appuie le taillant sur le roc : Drill Lock ou avance vers l'avant, hors recul et antiblocage, avec une
    // charge sur le taillant (forcesAvance)
    const pousse = lie && (s.lock || cmdCour.avance > 0) && !(E.recul > 0) && !(E.antiblocage > 0) && E.charge > 0;
    const air = ok && (s.air || s.collar) && s.compresseur && !s.estop;
    E.percussion = E.surFond && pousse && air && ok;
    E.taux = 0;
    if (E.recul > 0) E.recul = Math.max(0, E.recul - dt);
    s.recul = E.recul;
    bloquer(dt, air);
    // vitesse de descente de la tête, gardée quelques pas : au contact, l'avance est déjà arrêtée par le roc
    const f1 = v('feed');
    E.vDescente = Math.max(((E.fPrec ?? f1) - f1) / dt, 0.7 * E.vDescente);
    E.fPrec = f1;
    if (!E.percussion) E.tSansTour = E.tVite = 0; // conseils d'amorçage : comptés d'un seul tenant
    // rinçage : compté dès que les méplats ont été alignés (la tête peut bouger ensuite), annoncé seulement à cette place
    const la = meplatsAlignes(aLaPlaque());
    E.vuAligne = !E.percussion && (E.vuAligne || !!la);
    if (E.percussion) E.rince = 0;
    else if (E.vuAligne && E.trou && air && lie && !E.surFond && Math.abs(E.rpm) < 1) {
      const avant = E.rince;
      E.rince += dt;
      if (la && !avant) dire(t2('Le trou se rince : garder l’air ouvert quelques secondes (p. 200, étape 2).', 'The hole is being flushed: keep the air on for a few seconds (p. 200, step 2).'));
      else if (la && avant < RINCAGE && E.rince >= RINCAGE) dire(t2('Trou rincé : couper l’eau, puis l’air (p. 200, étape 3).', 'Hole flushed: turn off the water, then the air (p. 200, step 3).'));
    }
    if (!E.percussion) {
      // fin de course pendant le forage verrouillé (p. 233, étape 14)
      if (s.lock && lie && v('feed') <= rig.bodies.get('feed').min + 1e-4 && !E.finCourse) {
        E.finCourse = true;
        emit({ type: 'fin-course' });
        dire(t2('Fin de course de l’avance : désactiver Drill Lock, l’avance recule pendant deux secondes (p. 233, étape 15).', 'End of feed stroke: turn Drill Lock off; the feed backs off for two seconds (p. 233, step 15).'));
      }
      return false;
    }
    if (!E.trou) {
      ouvrirTrou(fond); emit({ type: 'trou' });
      if (E.vDescente > V_APPROCHE) dire(t2('Roc abordé trop vite : avancer lentement, manette à peine poussée ou par petits coups (p. 233, étape 7).', 'Rock approached too fast: feed slowly, joystick barely pushed or in short taps (p. 233, step 7).'));
    }
    suivreReset(s);
    const p0 = profondeur();
    // amorçage sans rotation, ou à la vitesse du forage : conseil, une fois par manque (p. 233, étapes 8 et 9)
    if (p0 < COLLET) {
      const av = [E.tSansTour, E.tVite];
      E.tSansTour = E.rpm <= 5 ? E.tSansTour + dt : 0;
      E.tVite = E.rpm > RPM_COLLIER ? E.tVite + dt : 0;
      if (av[0] < 1 && E.tSansTour >= 1) dire(t2('Le trou n’avance pas sans rotation : tourner lentement en avançant, manette droite en haut à gauche, jusqu’au collier de roche (p. 233, étapes 8 et 9).', 'The hole does not advance without rotation: rotate slowly while feeding, right joystick up and left, until the rock collar forms (p. 233, steps 8 and 9).'));
      else if (av[1] < 0.5 && E.tVite >= 0.5) dire(t2('Rotation trop rapide pour amorcer : tourner doucement jusqu’au collier de roche, manette à peine poussée ou par petits coups (p. 233, étapes 8 et 9).', 'Rotation too fast for collaring: rotate gently until the rock collar forms, joystick barely pushed or in short taps (p. 233, steps 8 and 9).'));
    }
    // fautes d'amorçage (p. 232 et 233)
    if (p0 < COLLET && s.air && !E.fautes.has('air-tot')) { E.fautes.add('air-tot'); emit({ type: 'air-tot' }); }
    if (p0 < COLLET && E.c > 0.02 && !E.fautes.has('guide-ouvert')) { E.fautes.add('guide-ouvert'); emit({ type: 'guide-ouvert' }); }
    if (ch.some((it, k) => joint(ch, k).eng < 0.98 || joint(ch, k).casse) && !E.fautes.has('joint-lache')) {
      E.fautes.add('joint-lache'); emit({ type: 'joint-lache' });
      dire(t2('Joint fileté pas serré : le serrer avant de forer, avec la pleine puissance de la tête (p. 203).', 'Threaded joint not tight: make it up before drilling, with full top drive power (p. 203).'));
    }
    // facteurs de la pénétration (estimés) : air de collier, ou air de forage avec le surpresseur (p. 186, 233) ; tête
    // qui tourne ou non (la vitesse de rotation n'y change presque rien, p. 183) ; avant le collier, sans rotation, rien de
    // plus que l'empreinte du taillant (p. 233, étapes 8 et 9)
    const kAir = s.air ? 1 : 0.35;
    const kRot = E.rpm > 5 ? 1 : p0 >= COLLET ? 0.25 : p0 < EMPREINTE ? 0.25 : 0;
    // charge sur le taillant (p. 183-184) : insuffisante, l'énergie de frappe reste dans le marteau ; au-delà de la charge
    // conseillée, un poids supplémentaire n'augmente presque plus la pénétration (p. 233, étape 10). Loi estimée.
    const conseillee = s.air ? CHARGE_CONSEILLEE.forage : CHARGE_CONSEILLEE.collier;
    const kCharge = 0.3 + 0.7 * Math.min(1, E.charge / conseillee);
    // débit d'eau (pompe réglée de 0 à 100 %, p. 217) : sous 8 l/min, les déblais sont mal humidifiés et chassés du trou
    // (p. 186). Effet estimé.
    const qEau = debitEau(s);
    const eau = 0.6 + 0.4 * Math.min(1, qEau / EAU_LPM_MIN);
    // trou qui se bloque : le taillant n'avance presque plus, et le temps accéléré s'efface (on voit les signes en temps réel)
    const taux = ((ROP * kAir * kRot * kCharge * eau) / (E.rocDur || 1)) * (1 - E.bouchon);
    E.taux = taux;
    let acc = 1 + ((E.vitesse || 1) - 1) * Math.max(0, 1 - 5 * E.bouchon);
    if (E.tReglage > 0 && p0 >= COLLET && !regle()) {
      // charge excessive : en temps réel, elle se paie en mètres forés (trop-poids)
      const reste = (v('feed') - rig.bodies.get('feed').min) / E.tReglage;
      acc = Math.min(acc, E.charge > TROP_DE_POIDS ? 1 : reste / taux);
      E.tReglage -= dt;
    }
    E.trou.fond -= taux * acc * dt;
    const p1 = profondeur();
    s.profondeurTotale = (s.profondeurTotale || 0) + (p1 - p0) / PI_M;
    // trop de poids sur le taillant : couple de rotation en hausse, trou dévié (p. 184), foret usé (p. 233, étape 10)
    if (E.charge > TROP_DE_POIDS) {
      E.tropPoids += p1 - p0;
      if (E.tropPoids > A_SEC) {
        if (!E.fautes.has('trop-poids')) { E.fautes.add('trop-poids'); emit({ type: 'trop-poids' }); }
        dire(t2('Beaucoup trop de poids sur le taillant : baisser l’abaissement (Pulldown Decrease). Charge conseillée : 10 500 N pour un marteau de 4 po à 24 bar (p. 184) ; plus de poids n’avance presque pas plus vite et use le foret (p. 233).', 'Far too much weight on the bit: lower the pulldown (Pulldown Decrease). Recommended load: 10,500 N for a 4 in hammer at 24 bar (p. 184); more weight hardly drills faster and wears the bit (p. 233).'));
      }
    }
    // forage à sec (eau coupée ou débit à 0 %) : une quantité suffisante d'eau réduit la poussière (p. 217), dangereuse à
    // respirer (p. 77 et 78, silice). Compté une fois, après A_SEC m forés sans eau : ouvrir l'eau en retard d'un
    // instant n'est pas une faute.
    if (qEau <= 0) E.aSec += p1 - p0;
    if (E.aSec > A_SEC && !E.fautes.has('a-sec')) { E.fautes.add('a-sec'); emit({ type: 'a-sec' }); }
    if (qEau <= 0 && E.aSec > A_SEC) dire(t2('Forage à sec : arrêter, ouvrir l’eau (Water) et régler son débit (p. 217). La poussière de silice est dangereuse à respirer (p. 77-78).', 'Dry drilling: stop, turn on the water (Water) and set its flow (p. 217). Silica dust is dangerous to breathe (p. 77-78).'));
    if (!E.trou.collet && p1 >= COLLET) { E.trou.collet = true; emit({ type: 'collet' }); }
    deblais(E.trou, p1 - p0, qEau, dt);
    // profondeur prédéfinie (p. 137) : le forage s'arrête et l'avance recule pendant deux secondes
    if (s.lock && s.preset > 0 && p1 - E.origine >= s.preset * PI_M) {
      s.lock = false; s.profondeurAtteinte = true; s.R = { x: 0, y: 0 };
      E.recul = T_RECUL; E.lockPrec = false; E.ajuste = false;
      emit({ type: 'profondeur', depth: p1 });
      emit({ type: 'recul' });
      dire(t2('Profondeur de trou prédéfinie atteinte : le forage s’arrête et l’avance recule pendant deux secondes.', 'Preset hole depth reached: drilling stops and the feed backs off for two seconds.'));
    }
    return true;
  }

  // ---------------------------------------------------------------- affichage
  function stage() {
    const f = v('feed');
    const td = E.td?.item;
    if (td && td.kind === 'tige' && !td.bas && td.y >= RAMPE - 0.002 && td.y <= RAMPE + STAGE1) return 1;
    if (!td && f >= STAGE2) return 2;
    return 0;
  }
  function afficher(s, ok) {
    s.stage = stage();
    s.rpm = E.rpm;
    s.taux = (E.taux / PI_M) * 60;
    suivreReset(s);
    s.profondeur = profondeurAffichee() / PI_M;
    s.tiges = dansLeTrou();
    // jauges de pression de l'écran ERIS (ecran.js), en fraction de la pleine échelle P_JAUGE : abaissement et retenue
    // appliqués quand l'avance pousse ; quand elle lève (extraction du train, recul, antiblocage), la jauge de retenue
    // indique la pression (force) de levage (p. 234) ; pression de rotation dans les deux sens (p. 181). Pompe arrêtée
    // ou arrêt d'urgence (ok faux) : pas de pression, jauges au repos (p. 44-45). Le vérin d'avance, limité en
    // pression, ne monte à la pression d'abaissement réglée qu'en appui (taillant au fond ou course arrêtée par une
    // butée) ; quand il descend librement, il est à la pression de sa charge, calculée par le circuit.
    const f = forcesAvance(s, chaine());
    E.chargeReglee = Math.max(0, f.nette);
    E.rpmReglee = rpmVerrou(s);
    const leve = E.pLevage > 0;
    const pousse = ok && !leve && (s.lock || (cmdCour.avance || 0) > 0);
    const appui = E.appui || E.surFond || E.percussion;
    const jauge = (force) => Math.min(1, force / A_AVANCE / BAR / P_JAUGE); // pression du vérin d'avance
    s.pressions = {
      abaissement: !pousse ? 0 : appui ? jauge(f.abaissement) : Math.min(1, (E.pAvance || 0) / P_JAUGE),
      retenue: leve ? Math.min(1, E.pLevage / P_JAUGE) : pousse ? jauge(f.retenue) : 0,
      rotation: Math.min(1, E.pRot / P_JAUGE),
    };
  }
  /** Tiges sous la plaque ou engagées dans le trou (vissées sur le marteau). */
  function dansLeTrou() {
    const seg = segmentDe(marteau);
    return seg.filter((it) => it.kind === 'tige').length;
  }

  function calculerMasses() {
    const ch = new Set(chaine());
    const f = v('feed');
    return items.map((it) => {
      const yc = it.y + it.L / 2;
      if (it.lieu === 'poche') { const [x, z] = pocheXZ(it.k); return { body: 'carousel', m: it.m, c: new THREE.Vector3(...fm([x, yc, z])) }; }
      if (it.lieu === 'bras') return { body: 'clamp', m: it.m, c: new THREE.Vector3(...fm([0, yc, FEED.AX])) };
      if (ch.has(it)) return { body: 'feed', m: it.m, c: new THREE.Vector3(...fm([0, yc - f, FEED.AX])) };
      return { body: 'ext', m: it.m, c: new THREE.Vector3(...fm([0, yc, FEED.AX])) };
    });
  }
  plant.setCarried(() => E.masses);

  /** Matrices des tiges et du marteau d'après leur support (après rig.apply). */
  function placer() {
    rig.computeJ();
    rig.set('pouce', -E.o * POUCE_MAX);
    rig.set('cjawA', E.c);
    rig.set('cjawB', E.c);
    rig.computeJ();
    const Je = rig.bodyMatrix('ext', _mE), Jc = rig.bodyMatrix('clamp', _mC), Jk = rig.bodyMatrix('carousel', _mK);
    const beta = v('carousel'), gamma = v('clamp');
    for (const it of items) {
      let J = Je, x = 0, z = FEED.AX, yaw = 0;
      if (it.lieu === 'poche') { J = Jk; [x, z] = pocheXZ(it.k); yaw = beta; } else if (it.lieu === 'bras') { J = Jc; yaw = gamma; }
      _t.makeTranslation(...fm([x, it.y, z]));
      _r.makeRotationY(it.ang - yaw);
      it.mesh.matrix.multiplyMatrices(J, _t).multiply(_r);
      it.mesh.matrixWorldNeedsUpdate = true;
    }
  }

  // ---------------------------------------------------------------- états de départ
  /**
   * nom : 'transport' (marteau rangé, guide-mèche fermé), 'forage' (idem, guide-mèche ouvert), 'fin-marteau' (marteau
   * foré sur toute la course, recul fait), 'fore' (marteau et n tiges dans le trou, fin de course et recul faits),
   * 'forage-en-cours' (marteau et tige 1, taillant au fond), 'train-range' (marteau rangé, trou de n tiges fini au pied
   * du mât).
   */
  function depart(nom, n = 1) {
    for (const t of E.trous) { scene.remove(t.groupe); t.groupe.traverse((o) => { o.geometry?.dispose?.(); if (o === t.tas) o.material.dispose(); }); }
    Object.assign(E, {
      axe: [marteau], td: null, pince: null, o: 0, c: GUIDE.guide, plaqueSur: null, plaqueBute: false, spline: false,
      trou: null, trous: [], rpm: 0, percussion: false, taux: 0, recul: 0, ajuste: false, lockPrec: false, finCourse: false,
      indexPrec: 0, surFond: false, fautes: new Set(), eauBasse: false,
      charge: 0, chargeReglee: 0, rpmReglee: 0, pRot: 0, rotAvant: false, retenueAuto: 0, antiblocage: 0, blocage: 0, pLevage: 0, cosAxe: 1,
      cale: 0, cycleAntiblocage: false, appui: false, pAvance: 0,
    // Reset Hole Depth (p. 137) : profondeur réelle (m) prise pour zéro de la profondeur affichée, et dernier compte
    // de remises à zéro vu (s.resetProfondeur, eris.js ; null : pas encore lu)
    origine: 0, resetVu: null, resetAuRoc: false, aSec: 0, tropPoids: 0,
    fissure: null, bouchon: 0, decolle: false, sansRotation: 0, propre: null, hFond: 0, debris: 1,
    fPrec: null, vDescente: 0, tSansTour: 0, tVite: 0, rince: 0, vuAligne: false, tReglage: nom === 'forage' ? T_REGLAGE : 0,
    });
    E.refus.clear();
    for (const it of items) { it.ang = 0; it.bas = null; if (it.kind === 'tige') { it.lieu = 'poche'; it.k = it.id - 1; it.y = RAMPE; } }
    marteau.lieu = 'axe';
    rig.set('slip', rig.bodies.get('slip').max);
    let nTrou = 0, f = HAMMER_STOW + MARTEAU.L - SAVER, idx = 0;
    if (nom === 'forage') E.c = GUIDE.max;
    if (nom === 'fin-marteau') { f = 0.32 - SAVER; }
    if (nom === 'fore') { nTrou = n; f = 0.32 - SAVER; idx = n; }
    if (nom === 'forage-en-cours') { nTrou = 1; f = -0.6; idx = 1; }
    // tiges dans le trou, vissées
    const pile = [marteau];
    for (let i = 0; i < nTrou; i++) {
      const it = items[i];
      it.lieu = 'axe'; it.bas = { eng: 1, casse: false, rupt: 0, quart: 0 };
      pile.push(it);
    }
    E.axe = pile;
    E.td = { item: pile[pile.length - 1], eng: 1, casse: false, rupt: 0, quart: 0 };
    rig.set('feed', f);
    poserChaine(f);
    // carrousel : alvéole idx au transfert, sa tige serrée par le bras
    rig.set('carousel', carouselAngle(idx));
    E.carCible = carouselAngle(idx);
    rig.set('clamp', CLAMP_STROKE);
    const R = items.find((it) => it.lieu === 'poche' && it.k === idx);
    if (R) { R.lieu = 'bras'; E.pince = R; }
    E.o = R ? 0 : 1;
    rig.computeJ();
    if (nom !== 'transport' && nom !== 'forage') {
      const sol = solAxe();
      if (sol > -Infinity) {
        ouvrirTrou(sol);
        // train rangé : marteau dans le centreur, trou de n tiges au pied du mât (taillant où l'aurait laissé 'fore')
        const taillant = nom === 'train-range' ? 0.32 - MARTEAU.L - n * TIGE.L : marteau.y;
        E.trou.fond = nom === 'forage-en-cours' ? marteau.y : taillant - 0.04;
        E.trou.collet = true;
        // déblais déjà sortis de la profondeur de départ ; trou foré à l'eau depuis le collet (p. 186) : EAU_PAR_M
        // litres par mètre (estimé), sauf le marteau seul, amorcé à l'air de collier (p. 233)
        if (nom !== 'fin-marteau') E.trou.eau = profondeur() * EAU_PAR_M;
        deblais(E.trou, profondeur(), 0, 0);
      }
    }
    E.masses = calculerMasses();
    placer();
  }

  /** Reprend après un arrêt (le recul automatique ne reprend pas). */
  function etat() {
    const ch = chaine();
    return {
      f: v('feed'), td: E.td ? { id: E.td.item.id, eng: E.td.eng, casse: E.td.casse, quart: E.td.casse ? E.td.quart : E.td.rupt || 0 } : null, // quart : rotation inverse depuis le joint serré (rad)
      chaine: ch.map((it) => it.id), axe: E.axe.map((it) => ({ id: it.id, y: it.y, bas: it.bas && { ...it.bas } })),
      plaque: E.plaqueSur ? 'engagee' : v('slip') >= rig.bodies.get('slip').max - 1e-4 ? 'ouverte' : E.plaqueBute ? 'bute' : 'fermee',
      plaqueSur: E.plaqueSur?.id ?? null, aligne: meplatsAlignes(aLaPlaque()), chargee: !!E.plaqueSur && haut(E.plaqueSur) < JOINT + LEVE,
      pince: E.o < SERRE ? 'serree' : E.o < OUVERT ? 'guide' : 'ouverte', pinceSur: E.pince?.id ?? null, o: E.o,
      bras: v('clamp') / CLAMP_STROKE, guide: E.c, spline: E.spline, stage: stage(), percussion: E.percussion,
      profondeur: profondeur(), collet: !!E.trou?.collet, trou: !!E.trou, surFond: E.surFond, resetAuRoc: E.resetAuRoc,
      tigesTrou: dansLeTrou(), carrousel: items.filter((it) => it.lieu === 'poche').length, transfert: transfert(),
      alveolePleine: pleine(transfert()), carIndexe: indexe(), marteauRange: chaine().includes(marteau) && marteau.y >= HAMMER_STOW - 0.01,
      rpm: E.rpm, taux: E.taux, recul: E.recul, ajuste: !!E.ajuste,
      // réglages de la console traduits : charge que l'avance mettrait sur le taillant (N), rotation de Drill Lock (tr/min)
      chargeReglee: E.chargeReglee, rpmReglee: E.rpmReglee,
      // trou qui se bloque : avancement (0 à 1), taillant au-dessus du fond (m), profondeur où il a été nettoyé
      bouchon: E.bouchon, hFond: E.hFond, propre: E.propre, rince: E.rince,
      charge: E.charge, pRot: E.pRot, antiblocage: E.antiblocage, retenueAuto: E.retenueAuto, pLevage: E.pLevage,
    };
  }

  depart('transport');
  return {
    E, items, marteau, depart, preparer, appliquer, placer, etat, profondeur, dansLeTrou, solAxe, stage,
    /** Roche fracturée d (m) plus bas que le fond actuel : le trou s'y bloquera (scénario « blocage »). */
    fracturer: (d) => { E.fissure = profondeur() + d; },
    /** Contrôle du toit appelé quand la tête monte (pilote.js) : f(f0, f1) rend false pour la laisser en f0. */
    setLimiteToit: (f) => { limiteToit = f; },
    /** Uniformes du sol (decor/sol.js) : la texture des cuttings (uCuttings) habille le bourrelet une fois chargée. */
    debitEau,
    setDecor: (u) => { uDecor = u; for (const t of E.trous) { t.mTrace = -1; majBourrelet(t); } },
    dansCarrousel: () => items.filter((it) => it.lieu === 'poche').length,
    /** Taillant sous le collet : le mât, le porteur et les stabilisateurs ne bougent plus (p. 173 et 175). */
    dansTrou: () => !!E.trou && E.axe.includes(marteau) && marteau.y < E.trou.sol - 0.005,
    /** Taillant vissé à la tête et à moins de 5 cm du roc (ou du fond du trou) : le forage va commencer. */
    presDuSol: () => chaine().includes(marteau) && marteau.y - fondEff() < 0.05,
    geometrie: { SAVER, RAMPE, JOINT, FENETRE, PIN, PLAQUE, BRAS_HAUT, STAGE2, COLLET, MEP },
  };
}
