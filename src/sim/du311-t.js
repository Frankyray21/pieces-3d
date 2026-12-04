// Description mécanique du DU311-T (foreuse sur chenilles, s/n 10680, modèle « du311 » de pieces-3d) pour la
// simulation : corps mobiles, étiquetage des pièces du modèle, vérins, circuit hydraulique, appuis au sol,
// translation sur chenilles. Pendant du fichier du311-std.js (porteur articulé sur pneus).
//
// Le modèle du311 ne porte pas d'étiquettes de simulation : etiqueterDU311T() les pose après la construction,
// d'après les repères du manuel de pièces et la position des pièces. Repère machine : X vers l'avant (côté mât),
// Y vers le haut, +Z côté gauche du manuel (LH, côté enrouleur).
//
// Sources : manuel de pièces DU311-TVK s/n 10680 (pages citées Pxxx), fiche technique Sandvik DU311-T
// (vitesses de translation 1,2 et 2,2 km/h, basculement 90° arrière / 15° avant, glissière 762 mm, extension
// d'avance 54 po, rotation 360°). « estimé » : valeur que ces documents ne donnent pas.
//
// Limites du modèle (dessins du manuel non cotés) :
//   - axe de rotation du mât à 1,52 m du sol (fiche Sandvik : 1,79 m) : le mât est posé sur le porteur d'après
//     les vues du manuel de pièces ;
//   - arbre de basculement en (1,90 ; 1,02), chapes des vérins de basculement et implantation du pont avant
//     estimés ;
//   - glissière : ± 0,25 m de part et d'autre du milieu (SLIDE170.course), au lieu de 762 mm au total : le
//     châssis de glissière du modèle est plus étroit que le vrai ;
//   - pas de manuel de l'utilisateur de la DU311-T : la télécommande ERIS (A8 ECO sur trépied, schémas
//     électriques du manuel de pièces) est supposée avoir les mêmes modes et couches que celle de la DU311.
import * as THREE from 'three';
import { LPM, IN } from './hydraulics.js';
import { GLIS } from '../models/du311/parts/P168.js';
import { SLIDE170, DUMP170 } from '../models/du311/parts/P170.js';
import { CYL178 } from '../models/du311/parts/P178.js';
import { CYL028 } from '../models/du311/parts/P028.js';
import { STINGER } from '../models/du311/parts/P164.js';
import { TRACK } from '../models/du311/parts/_porteur.js';
import { XT } from '../models/du311/parts/P328.js';
import { CHAINE336 } from '../models/du311/parts/P336.js';
import { AXE_FORAGE } from '../models/du311/feed.js';

const DEG = Math.PI / 180;

// ---------------------------------------------------------------- implantation (repère machine)

// Glissière P170 : son origine (centre de l'actionneur rotatif) dans le repère machine (GLIS de P168).
const GLISSIERE = { x: GLIS[0], y: GLIS[1] };
/** Axe de basculement du mât : arbre de la glissière dans ses paliers (14 de P170), sur le porteur. */
export const PIVOT = { x: GLISSIERE.x + SLIDE170.pivot[0], y: GLISSIERE.y + SLIDE170.pivot[1] };
// Vérins de basculement P176 : chape du châssis de glissière (œil de tige), pattes du porteur (pied).
const CHAPE = { x: GLISSIERE.x + DUMP170.eye[0], y: GLISSIERE.y + DUMP170.eye[1] };
const PIED_BASCULE = { x: GLISSIERE.x + DUMP170.pied[0], y: GLISSIERE.y + DUMP170.pied[1] };
/** Course des stabilisateurs CM31106 jusqu'au sol (pied à 0,09 m du sol, vérin rentré : P328). */
export const GARDE_STAB = 0.09;
/** Courses (m). */
export const COURSES = {
  // ± : le châssis de glissière du modèle (estimé, non coté) laisse 0,25 m de chaque côté avant que les
  // bossages des plaques butent sur les colonnes ; la machine réelle fait 762 mm (30 po) au total
  glissiere: SLIDE170.course,
  extension: CYL028.stroke, // 54 po (vérins P028), le mât descend
  elinde: STINGER.stroke, // 48 po par côté (P164)
};
/** Basculement : 15° vers l'avant, 90° vers l'arrière (mât couché, dos sur l'appui 18 du porteur). */
export const BASCULE = { avant: -15 * DEG, arriere: 90 * DEG };

// ---------------------------------------------------------------- corps

export const BODIES = [
  // porteur : barbotins des deux chenilles (les maillons suivent le tracé, voir chenilles.js), stabilisateurs
  { name: 'barbG', parent: 'chassis', type: 'rev', axis: [0, 0, 1], origin: [XT + CHAINE336.barbotin.x, CHAINE336.barbotin.y, TRACK.gauge / 2] },
  { name: 'barbD', parent: 'chassis', type: 'rev', axis: [0, 0, 1], origin: [XT + CHAINE336.barbotin.x, CHAINE336.barbotin.y, -TRACK.gauge / 2] },
  { name: 'outF', parent: 'chassis', type: 'pri', axis: [0, 1, 0], min: -GARDE_STAB, max: 0 },
  { name: 'outR', parent: 'chassis', type: 'pri', axis: [0, 1, 0], min: -GARDE_STAB, max: 0 },
  // glissière : basculement du châssis de glissière (positif : mât vers l'arrière), translation latérale,
  // actionneur rotatif
  { name: 'tilt', parent: 'chassis', type: 'rev', axis: [0, 0, 1], origin: [PIVOT.x, PIVOT.y, 0], min: BASCULE.avant, max: BASCULE.arriere },
  { name: 'shift', parent: 'tilt', type: 'pri', axis: [0, 0, 1], min: -COURSES.glissiere, max: COURSES.glissiere },
  { name: 'roll', parent: 'shift', type: 'rev', axis: [1, 0, 0], origin: [GLISSIERE.x, GLISSIERE.y, 0], min: -180 * DEG, max: 180 * DEG },
  // avance : le mât coulisse sur la plaque de liaison (MCP) ; 0 = vérins d'extension rentrés (mât au plus haut),
  // négatif = le mât descend vers le sol
  { name: 'ext', parent: 'roll', type: 'pri', axis: [0, 1, 0], min: -COURSES.extension, max: 0 },
  // élindes (vérins stinger 50/50) : tiges hautes vers le toit, tiges basses (et leurs rallonges) vers le sol
  { name: 'stingUp', parent: 'ext', type: 'pri', axis: [0, 1, 0], min: 0, max: COURSES.elinde },
  { name: 'stingDn', parent: 'ext', type: 'pri', axis: [0, -1, 0], min: 0, max: COURSES.elinde },
];

// ---------------------------------------------------------------- étiquetage du modèle

const _b = new THREE.Box3();
const _v = new THREE.Vector3();

/** Pièces directes d'un assemblage qui portent un des repères. */
const pieces = (asm, ...refs) => (asm.userData.parts || []).filter((p) => refs.includes(p.userData.partRef));

/**
 * Pose les étiquettes de simulation sur le modèle du311 (P010) complété du porteur détaillé P328 :
 * userData.body (corps suivi), userData.ram (vérins détaillés) et userData.rodSide (pièces côté tige).
 * À appeler avant de construire le Rig. Retourne les points d'appui au sol et quelques repères.
 */
export function etiqueterDU311T(root) {
  root.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(root.matrixWorld).invert();
  const tous = (id) => { const out = []; root.traverse((o) => { if (o.userData.assemblyId === id) out.push(o); }); return out; };
  const un = (id) => { const [o] = tous(id); if (!o) throw new Error(`DU311-T : assemblage ${id} introuvable`); return o; };
  /** Boîte et centre d'un objet dans le repère machine. */
  const boite = (o) => _b.setFromObject(o).clone().applyMatrix4(inv);
  const centre = (o) => boite(o).getCenter(new THREE.Vector3());
  /** Centre d'un objet dans le repère d'un parent. */
  const centreDans = (o, parent) => _b.setFromObject(o).getCenter(new THREE.Vector3()).applyMatrix4(new THREE.Matrix4().copy(parent.matrixWorld).invert());
  const corps = (o, nom) => { o.userData.body = nom; };

  // ------------------------------------------------ glissière P170 (repère 2 de P168)
  const p170 = un('P170');
  const o170 = new THREE.Vector3().setFromMatrixPosition(p170.matrixWorld).applyMatrix4(inv);
  if (Math.hypot(o170.x - GLISSIERE.x, o170.y - GLISSIERE.y, o170.z) > 1e-3) throw new Error('DU311-T : la glissière P170 a changé de place dans le modèle');
  for (const p of p170.userData.parts) {
    const ref = p.userData.partRef, c = centre(p);
    if (['8', '15', '1', '11', '17'].includes(ref)) corps(p, 'tilt');
    else if (['4', '5', '9', '23', '25', '10', '12', '13', '6', '2', '16', '7'].includes(ref)) corps(p, 'shift');
    else if (['3', '21', '24'].includes(ref)) {
      // axes des vérins de basculement et leurs plaquettes d'arrêt : ceux du pied restent sur le porteur, ceux de
      // la chape suivent le châssis de glissière ; vis des plaques porte-actionneur et des chapeaux (glissière)
      if (c.x > PIED_BASCULE.x + 0.4) corps(p, c.x < GLISSIERE.x - 0.28 ? 'tilt' : 'shift');
    } else if (ref === '20') corps(p, c.z > 0 ? 'tilt' : 'shift'); // goupilles : œil de fond (colonne) ou œil de tige (plaque)
    // 14, 22, 26 : paliers de l'arbre de basculement, boulonnés sur le porteur (châssis)
  }
  // Bloc de graissage (1) et support du laser d'alignement (3, P180) de P168 : sur les colonnes du châssis
  for (const p of pieces(un('P168'), '1', '3')) corps(p, 'tilt');
  // Actionneur rotatif P172 : l'arbre de sortie et sa bride tournent avec le mât
  const p172 = un('P172');
  for (const p of pieces(p172, '7', '24', '30', '31', '32', '33', '18', '39', '42', '38', '41', '37', '44')) corps(p, 'roll');

  // Vérins de basculement P176 (repère 18) : pied sur le porteur, œil de tige dans la chape du châssis de glissière.
  // Le modèle les pose mât vertical, tige sortie (pièces marquées tigeSortie par P170) : ils rentrent quand le mât
  // se couche vers l'arrière.
  const L_BASC = Math.hypot(CHAPE.x - PIED_BASCULE.x, CHAPE.y - PIED_BASCULE.y);
  for (const v of pieces(p170, '18')) {
    for (const p of v.userData.parts) if (p.userData.tigeSortie) p.userData.rodSide = true;
    v.userData.ram = { id: centre(v).z > 0 ? 'dumpG' : 'dumpD', a: 'chassis', b: 'tilt', pins: { rear: [0, 0, 0], rod: [L_BASC, 0, 0] } };
  }
  // Vérins de glissière P178 (repère 19) : œil de fond sur la colonne +Z, œil de tige sur le bras de la plaque RH.
  // Le modèle les pose glissière au milieu, tige sortie de la demi-course (pièces marquées tigeSortie par P170) :
  // ils sont rentrés en butée quand la glissière est à fond vers +Z.
  for (const v of pieces(p170, '19')) {
    for (const p of v.userData.parts) if (p.userData.tigeSortie) p.userData.rodSide = true;
    v.userData.ram = { id: centre(v).y > GLISSIERE.y ? 'glisH' : 'glisB', a: 'tilt', b: 'shift', pins: { rear: [0, 0, 0], rod: [CYL178.pinRetracted + SLIDE170.course, 0, 0] } };
  }

  // ------------------------------------------------ plaque de liaison du mât P024 (repère 1 de P010)
  const p024 = un('P024');
  for (const p of p024.userData.parts) {
    const ref = p.userData.partRef;
    if (ref === '2') corps(p, 'roll'); // plaque P026 sur la bride de l'actionneur
    else if (ref === '1' || ref === '4') corps(p, 'ext'); // vis et écrous des chapes de fond, sur le mât
    else if (ref === '3') {
      // vérin d'extension P028 : fond sur le mât, chape de tige sur l'oreille de la plaque
      for (const q of pieces(p, '12', '13', '11', '7', '8', '9', '10')) q.userData.rodSide = true;
      p.userData.ram = { id: centre(p).z > 0 ? 'extG' : 'extD', a: 'ext', b: 'roll', pins: { rear: [0, 0, 0], rod: [0, CYL028.pinRetracted, 0] } };
    }
  }

  // ------------------------------------------------ avance P032 (repère 2 de P010) : tout suit le mât
  const p032 = un('P032');
  corps(p032, 'ext');
  for (const st of tous('P164')) {
    for (const p of pieces(st, '5', '9', '8', '6', '1')) corps(p, centreDans(p, st).y > 0 ? 'stingUp' : 'stingDn');
  }
  const rallonges = pieces(p032, '8');
  rallonges.forEach((p) => corps(p, 'stingDn'));

  // ------------------------------------------------ porteur détaillé P328 : stabilisateurs et barbotins
  for (const st of tous('P332')) {
    const nom = centre(st).x > XT ? 'outF' : 'outR';
    // cylindre mobile 38 (pied rotulé), sa tête 31 et sa garniture
    for (const p of pieces(st, '38', '31', '29', '30', '15', '28', '14', '12', '27', '13')) corps(p, nom);
  }
  for (const ch of tous('P336')) {
    const nom = centre(ch).z > 0 ? 'barbG' : 'barbD';
    for (const p of pieces(ch, '13', '14', '15')) corps(p, nom);
    // moyeu tournant du réducteur P338 (carter 2, couvercle 1 et sa visserie, bouchons, plaque)
    for (const red of pieces(ch, '10')) for (const p of pieces(red, '1', '2', '16', '23', '25', '26', '35', '40', '42', '44', '45', '46', '47', '50')) corps(p, nom);
  }

  // ------------------------------------------------ finition P012 : étiquettes et sangles, sur la pièce la plus proche
  const p012 = tous('P012')[0];
  if (p012) {
    const feuilles = [];
    const descendre = (asm) => { for (const p of asm.userData.parts || []) (p.userData.isAssembly ? descendre(p) : feuilles.push(p)); };
    descendre(p012);
    // boîtes de tous les maillages hors finition, avec le corps qu'ils suivent
    const cibles = [];
    root.traverse((o) => {
      if (!o.isMesh || !o.geometry?.attributes?.position) return;
      let nom = 'chassis', verin = null, tige = false;
      for (let a = o; a && a !== root; a = a.parent) {
        if (a === p012) return;
        if (a.userData.rodSide) tige = true;
        if (a.userData.ram && !verin) verin = a.userData.ram;
        if (a.userData.body !== undefined && nom === 'chassis' && !verin) nom = a.userData.body;
      }
      if (verin) nom = tige ? verin.b : verin.a;
      cibles.push({ box: boite(o), nom });
    });
    for (const f of feuilles) {
      const c = centre(f);
      let meilleur = null, dMin = Infinity, vMin = Infinity;
      for (const t of cibles) {
        const d = t.box.distanceToPoint(c);
        if (d > dMin + 1e-4) continue;
        const vol = t.box.getSize(_v).x * _v.y * _v.z;
        if (d < dMin - 1e-4 || vol < vMin) { meilleur = t; dMin = d; vMin = vol; }
      }
      if (meilleur && meilleur.nom !== 'chassis') corps(f, meilleur.nom);
    }
  }

  // ------------------------------------------------ points d'appui au sol (repère machine, au repos)
  // bas du déflecteur de roche (repère 2 de P032) : quatre coins et centre ; patins des rallonges d'élinde
  const sol = [];
  for (const d of pieces(p032, '2')) {
    const b = boite(d);
    for (const x of [b.min.x, b.max.x]) for (const z of [b.min.z, b.max.z]) sol.push({ body: 'ext', p: [x, b.min.y, z] });
    sol.push({ body: 'ext', p: [(b.min.x + b.max.x) / 2, b.min.y, 0] });
  }
  for (const r of rallonges) { const b = boite(r); sol.push({ body: 'stingDn', p: [(b.min.x + b.max.x) / 2, b.min.y, (b.min.z + b.max.z) / 2] }); }
  // bouts des tiges hautes (capuchons d'usure) : appui au toit
  const toit = tous('P164').map((st) => { const o = new THREE.Vector3().setFromMatrixPosition(st.matrixWorld).applyMatrix4(inv); return { body: 'stingUp', p: [o.x, o.y + STINGER.ends[1], o.z] }; });
  // axe de forage (tête de rotation, centreur, plaque à coins) : deux points dans le repère machine au repos,
  // portés par le mât (corps ext) ; b est 1 m au-dessus de a
  const vers = new THREE.Matrix4().multiplyMatrices(inv, p032.matrixWorld);
  const axe = {
    a: new THREE.Vector3(0, 0, AXE_FORAGE).applyMatrix4(vers).toArray(),
    b: new THREE.Vector3(0, 1, AXE_FORAGE).applyMatrix4(vers).toArray(),
  };
  return { sol, toit, axe, avance: p032, glissiere: p170 };
}

/** Hauteur du point le plus bas d'une liste { body, p } pour les valeurs courantes (repère machine). */
export function hauteurMin(rig, points) {
  rig.computeJ();
  let min = Infinity;
  for (const g of points) {
    const e = rig.bodies.get(g.body).J.elements;
    min = Math.min(min, e[1] * g.p[0] + e[5] * g.p[1] + e[9] * g.p[2] + e[13]);
  }
  return min;
}

/** Position courante d'un point { body, p } (repère machine). */
export function pointCourant(rig, g, out = new THREE.Vector3()) {
  return out.set(...g.p).applyMatrix4(rig.bodies.get(g.body).J);
}

// ---------------------------------------------------------------- circuit hydraulique

/** Vitesse de translation simulée : petite vitesse de la fiche Sandvik (1,2 km/h ; grande vitesse 2,2 km/h). */
export const VITESSE_LENTE = 1.2 / 3.6;
const ROT = 2 * Math.PI;
const Q_CHENILLE = 65; // L/min par chenille (estimé ; la pompe de 74 cm³ du diesel donne 170 L/min à 2300 tr/min)

// Groupe électrique 60 HP et ses deux pompes (P208 ; schémas HS-10680, P425 à P429), moteur diesel Deutz et sa
// pompe de 74 cm³ pour la translation (P242), distributeurs à commande électrique : mise en place 8 sections
// (P192), translation 7 sections dont 2 de chenille (P216). Tiroirs de 25 L/min (6,6 gal/min) comme sur le DU311
// standard, sauf mention ; g : longueur de vérin par unité de liaison quand la géométrie du modèle ne la donne pas.
export const HYDRAULICS = {
  drivers: [
    { id: 'elec', label: 'Groupe de pompage électrique', kW: 44.7, rpm: 1780, src: 'P208 : moteur 60 HP, 575 V, 60 Hz (4 pôles, 1780 tr/min)' },
    { id: 'diesel', label: 'Moteur diesel Deutz D914L04', kW: 58, rpm: 2300, src: 'P256 : Deutz D914L04 ; puissance et régime estimés (58 kW à 2300 tr/min)' },
  ],
  pumps: [
    { id: 'P1', label: 'Pompe 100 cm³ (forage)', driver: 'elec', cc: 100, pMax: 210, margin: 20, standby: 25, src: 'P208 : CP001047 ; pression maximale estimée (3000 psi)' },
    { id: 'P2', label: 'Pompe 74 cm³ (mise en place)', driver: 'elec', cc: 74, pMax: 210, margin: 20, standby: 25, src: 'P208 : CP001048 ; pression maximale estimée (3000 psi)' },
    { id: 'D1', label: 'Pompe 74 cm³ du moteur diesel (translation)', driver: 'diesel', cc: 74, pMax: 210, margin: 20, standby: 25, src: 'P242 : CP001049, raccordée en parallèle de la pompe électrique par deux clapets ; pression maximale estimée' },
  ],
  functions: [
    { id: 'tilt', label: 'Basculement du mât', body: 'tilt', pump: 'P2', spool: 25, prop: true,
      act: { type: 'cyl', n: 2, bore: 6 * IN, rod: 2.5 * IN, g: -0.2 }, src: 'P176 : 2 vérins Ø 6 × 23 1/8 po, tige Ø 2 1/2 ; bras de levier estimé (0,2 m)' },
    { id: 'shift', label: 'Glissière', body: 'shift', pump: 'P2', spool: 25, prop: true,
      act: { type: 'cyl', n: 2, bore: 3.25 * IN, rod: 1.75 * IN, g: -1 }, src: 'P178 : 2 vérins Ø 3 1/4 × 30 po, tige Ø 1 3/4' },
    { id: 'roll', label: 'Rotation du mât', body: 'roll', pump: 'P2', spool: 5, prop: true, gravity: false,
      act: { type: 'mot', disp: 5e-3 / ROT }, src: 'P172 : actionneur rotatif CM44400 ; cylindrée estimée (5 L/tour), tiroir 1,3 gal/min' },
    { id: 'ext', label: "Extension de l'avance", body: 'ext', pump: 'P2', spool: 25, prop: true,
      act: { type: 'cyl', n: 2, bore: 3 * IN, rod: 1.75 * IN, g: -1 }, src: 'P028 : 2 vérins Ø 3 × 54 po, tige Ø 1 3/4' },
    { id: 'stingUp', label: 'Élindes supérieures', body: 'stingUp', pump: 'P2', spool: 25, prop: true,
      act: { type: 'cyl', n: 2, bore: 3.5 * IN, rod: 3 * IN, g: 1 }, src: 'P164 : 2 vérins 50/50 Ø 3 1/2, tige Ø 3, 48 po par côté' },
    { id: 'stingDn', label: 'Élindes inférieures', body: 'stingDn', pump: 'P2', spool: 25, prop: true,
      act: { type: 'cyl', n: 2, bore: 3.5 * IN, rod: 3 * IN, g: 1 }, src: 'P164 : 2 vérins 50/50 Ø 3 1/2, tige Ø 3, 48 po par côté' },
    ...[['outF', 'Stabilisateurs avant'], ['outR', 'Stabilisateurs arrière']].map(([id, label]) => ({
      id, label, body: id, pump: 'P2', spool: 25, prop: true, gravity: false, support: true,
      act: { type: 'cyl', n: 2, bore: 4.6 * IN, rod: 2.75 * IN, g: -1 }, src: 'P332 : 2 vérins CM31106 (cylindre mobile Ø 5 1/4, tige creuse Ø 2 3/4) ; alésage du modèle 3D' })),
    ...[['chG', 'Chenille gauche'], ['chD', 'Chenille droite']].map(([id, label]) => ({
      id, label, pump: 'D1', spool: Q_CHENILLE, prop: true, gravity: false,
      act: { type: 'mot', disp: (Q_CHENILLE * LPM) / VITESSE_LENTE }, src: 'P216 : 2 sections de translation ; P338 : réducteur et moteur à frein intégré ; cylindrée ramenée au chemin pour 1,2 km/h (fiche Sandvik, petite vitesse)' })),
  ],
  // Masses des corps (kg, estimées ; machine complète : 38 317 lb, vue générale P010).
  masses: { tilt: 450, shift: 350, roll: 250, ext: 2300, stingUp: 60, stingDn: 80 },
};
export const MACHINE_MASS = 38317 * 0.4536;
// Part du poids reprise par chaque paire de stabilisateurs en appui (estimée) ; un stabilisateur porte dans ses
// derniers millimètres avant le sol (base : valeur du corps au sol).
export const SUPPORT = { share: { outF: 0.5, outR: 0.5 }, contact: 0.03, base: -GARDE_STAB };
export const ROLLING = 0.08; // résistance au roulement sur chenilles (fraction du poids, estimée)
/** Fonctions de translation : la résistance au roulement se partage entre elles. */
export const TRACTION = ['chG', 'chD'];
/**
 * Effort de ripage par chenille (N) quand la machine pivote : les patins glissent de côté. Moment résistant
 * μ·P·L/4 (P : poids, L : longueur d'appui des chenilles), repris par les deux chenilles à une voie d'écart.
 * μ = 0,5 (acier sur roc, estimé).
 */
export const RIPAGE = (0.5 * MACHINE_MASS * 9.81 * (CHAINE336.folle.x - CHAINE336.barbotin.x)) / 4 / TRACK.gauge;

// ---------------------------------------------------------------- translation sur chenilles

/** Voie : entraxe des deux chenilles. */
export const VOIE = TRACK.gauge;

/**
 * Translation sur chenilles (direction par différence de vitesse) : dG et dD sont les chemins parcourus par la
 * chenille gauche (+Z) et la droite (−Z). La machine tourne autour du milieu de ses chenilles (x = XT) ; le cap
 * est compté comme pour le porteur articulé (avant = [cos θ, −sin θ]), il augmente quand la chenille gauche va
 * plus vite. La pose est celle de l'origine du modèle.
 */
export function trackStep(pose, dG, dD) {
  const h = (t) => [Math.cos(t), -Math.sin(t)];
  const ds = (dG + dD) / 2, dth = (dG - dD) / VOIE;
  let [hx, hz] = h(pose.heading);
  let cx = pose.x + XT * hx, cz = pose.z + XT * hz;
  [hx, hz] = h(pose.heading + dth / 2);
  cx += ds * hx; cz += ds * hz;
  pose.heading += dth;
  [hx, hz] = h(pose.heading);
  pose.x = cx - XT * hx;
  pose.z = cz - XT * hz;
  return ds;
}

/** Angle du barbotin (rad) pour un chemin parcouru d par sa chenille : 2 dents par pas de chaîne. */
export const angleBarbotin = (d) => -(d / CHAINE336.PITCH) * CHAINE336.barbotin.parPas;
