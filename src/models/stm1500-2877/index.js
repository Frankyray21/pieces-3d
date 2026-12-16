import base from '../stm-1500/index.js';
import { foreusePosee, DEG } from '../stm-1500/pose.js';
import { vueEnsembleUnite } from '../stm-1500/ensemble-unite.js';
import { mat, withFinish } from '../../viewer/materials.js';
import { polirGlissieres, apiQuiNote } from './glissieres.js';
import REFS from '../stm-1500/refs.js';
import { viaTraineauBascule } from './traineau.js';
import { viaRotationFaisceau, boyauxHorsManuel } from './faisceau.js';

// STM-1500, unité MRI 2877 — unité réelle du registre, modélisée d'après les photos de la machine elle-même
// (docs/unites/stm1500-2877.md : caméras, pose, écarts).
//   P010 : la foreuse du modèle de type posée comme sur les photos (assistant src/models/stm-1500/pose.js) ;
//   P002 : vue d'ensemble de l'unité (src/models/stm-1500/ensemble-unite.js) : foreuse posée, console et groupe à
//          leur place du modèle de type, boyaux menés aux raccords dans la nouvelle pose, plancher, tige en place.
// Pose : mât basculé de 37° (pied vers le bas, ± 3°), relevage en bout de course, rallonge du kit de poulie sortie
// (5608 − 4202 mm, page 1.01 « with extension »), jambes UM-064-400D posées entre le traîneau et le mât.
// Couleurs : traîneau (1) et treuil (4) noirs, jambes brun rouille, comme sur les photos ; le reste rouge.
// Émerillon d'eau (20) retiré : la tige est en place dans le mandrin (photo-5).
// État de la machine (photos 1 à 5, photo-5 surtout) : bien plus usée que l'usure « en service » seule. Peinture rouge
// ternie et écaillée, rouille brune par plaques sur les flancs du mât et sur la table, traîneau et treuil noirs mais
// rouillés et ternes ; graisse noire sur le mât, la table et la tête. Peintures propres à l'unité (clones : les
// matières communes ne changent pas), puis profil d'usure par repère (userData.usureProfil, src/viewer/usure.js).
const PEINTURES = new Map();
function peinture(nom, base, couleur, reglages) {
  if (!PEINTURES.has(nom)) {
    const m = mat(base).clone();
    m.name = nom;
    if (couleur != null) m.color.setHex(couleur);
    PEINTURES.set(nom, withFinish(m, 'paintRust', reglages));
  }
  return PEINTURES.get(nom);
}

export const POSE = {
  valeurs: { basculeBas: 37 * DEG, relevage: 0.25 },
  rallonge: 1.406,
  jambes: { bas: [-0.95, 0.20, 0.44], haut: [-1.45, 0.80, 0.31], matiere: 'rodRust' },
  sans: ['20'],
};
function reglagesPose() {
  // Rouge brique terni (photo-5 : la peinture tire sur le brun), rouille en grandes plaques sur le mât et la table.
  const rougeMat = peinture('rouge-2877-mat', 'rougeMine', 0x83291f, { rust: 0.34, rs: 4.5, rz: 0.9, re: 0.6, rh: 0.8, rc: 0.5 }); // mât, rallonge
  const rougeTable = peinture('rouge-2877-table', 'rougeMine', 0x7a2a1f, { rust: 0.48, rs: 4, rz: 0.8, re: 0.6, rh: 0.8, rc: 0.5 }); // table : plus rouillée
  const rougeTete = peinture('rouge-2877-tete', 'rougeMine', 0x8c2a22, { rust: 0.2, rs: 6, rz: 0.9, re: 0.6, rh: 0.7, rc: 0.5 }); // tête, vérins, support
  const noir = peinture('noir-2877', 'blackCast', 0x2b2622, { rust: 0.32, rs: 4, rz: 0.8, re: 0.6, rh: 0.5, rc: 0.25 }); // traîneau, treuil
  return {
    ...POSE,
    couleurs: { 1: noir, 4: noir, 2: rougeMat, 10: rougeMat, 11: rougeTable, 3: rougeTete, 5: rougeTete, 9: rougeTete, 12: rougeTete, 15: rougeTete, 16: rougeTete, 17: rougeTete, 18: rougeTete },
    usure: { 2: { graisse: 0.9 }, 11: { graisse: 1 }, 9: { graisse: 0.6 }, 17: { graisse: 0.6 }, 1: { graisse: 0.45 }, 4: { graisse: 0.45 } },
  };
}

function P010(api) {
  // Glissières de la poutre polies à nu par le passage de la table (photos) : peau d'acier propre à l'unité.
  const objets = [];
  const vue = foreusePosee(apiQuiNote(api, objets), base, reglagesPose());
  polirGlissieres(api, objets, 'glissiere-2877');
  return vue;
}

/**
 * Tôle perforée sur l'ouverture de contrôle du câble du capot avant UM-032-108A (photo-3 et photo-4). Le manuel
 * (pages 8.0 à 8.3) laisse cette ouverture de 98 × 356 mm à jour ; sur l'unité, une tôle perforée rouillée la couvre :
 * ligne hors manuel. Posée sur le pan avant du capot, débordant de 10 mm, trous hexagonaux en quinconce.
 */
function tolePerforee(api, { drill }) {
  const { THREE, S } = api;
  let capot = null;
  drill.traverse((o) => { if (!capot && o.userData.partRef === REFS.P041['UM-032-108A'] && o.parent?.userData.assemblyId === 'P041') capot = o; });
  if (!capot) return;
  // Pans du capot : groupes dont l'unique enfant est la tôle couchée (rotation x = −π/2) ; le second est le pan avant.
  const pans = [];
  capot.traverse((o) => { if (o.isGroup && o.children.length === 1 && o.children[0].isMesh && Math.abs(o.children[0].rotation.x + Math.PI / 2) < 1e-6) pans.push(o); });
  const pan = pans[1];
  if (!pan) return;
  // Longueur du pan avant (pli Fp → bord T, winch.js) : 0,1656 m ; ouverture de 30 à 128 mm du pli, |z| ≤ 0,178.
  const l = Math.hypot(0.209 - 0.0506, 0.242 - 0.303), m = 0.01;
  const u0 = -l / 2 + 0.03 - m, u1 = -l / 2 + 0.128 + m, v0 = -0.178 - m, v1 = 0.178 + m;
  const trous = [];
  let rang = 0;
  for (let v = v0 + 0.012; v <= v1 - 0.012; v += 0.011 * 0.866, rang++) {
    for (let u = u0 + 0.01 + (rang % 2) * 0.0055; u <= u1 - 0.01; u += 0.011) {
      trous.push(Array.from({ length: 6 }, (_, k) => { const a = (k / 6) * Math.PI * 2 + Math.PI / 6; return new THREE.Vector2(u + Math.cos(a) * 0.0038, v + Math.sin(a) * 0.0038); }));
    }
  }
  const forme = new THREE.Shape([new THREE.Vector2(u0, v0), new THREE.Vector2(u1, v0), new THREE.Vector2(u1, v1), new THREE.Vector2(u0, v1)]);
  trous.forEach((h) => forme.holes.push(new THREE.Path(h)));
  const ep = 0.002;
  const geo = new THREE.ExtrudeGeometry(forme, { depth: ep, bevelEnabled: false });
  const tole = S.merged([new THREE.Mesh(geo)], 'rodRust');
  // Même passage que la tôle du pan (plan local XY couché, épaisseur vers le dessus) : posée sur le dessus du pan.
  tole.rotation.x = -Math.PI / 2;
  tole.position.y = 0.0025;
  const g = S.group(tole);
  pan.updateMatrixWorld(true);
  g.applyMatrix4(pan.matrixWorld);
  api.part('6', g, [0, 0.4, 0]);
}

// Réglages du faisceau de la tête : départs du flanc (abscisse du mât au repos ; les jambes sont accrochées à −1,45).
// photo-1 : le faisceau passe en boucle au-dessus de la poutre avant de pendre du côté +Z (hauteurs de boucle, m).
const FAISCEAU = { boucles: [0.16, 0.12, 0.2, 0.14] };

function P002(api) {
  return vueEnsembleUnite(api, {
    // Pompe à eau FMC 435 du manuel, branchée sur la sortie WATER PUMP OUT de la console (demande de François).
    pompe: { ligne: '8' },
    // Faisceau de la tête (photo-1, photo-3, photo-4, photo-5) : rotation A et B, drain du moteur et ouverture du
    // mandrin le long du flanc +Z de la poutre, puis pendus en vrac jusqu'au plancher (faisceau.js).
    rotation: { via: viaRotationFaisceau(FAISCEAU) },
    // Boyau extérieur du sélecteur droit : traverse sous le boyau d'avance qui descend du pied du mât basculé.
    traineau: { via: viaTraineauBascule },
    ajouts: (api, o) => { tolePerforee(api, o); boyauxHorsManuel('7', FAISCEAU)(api, o); },
    // Plancher sous toute la place : la foreuse, la console et le groupe hydraulique (boîtes : x de −4,68 à 2,13 m,
    // z de −8,45 à 0,57 m) reposent tous sur les planches. Deux pans jointifs (planches de longueur courante), bord
    // avant gardé à x = 1,45 m, devant lequel descend le pied du mât (photos 1, 3 et 5).
    plancher: [
      { x0: -4.95, x1: 1.45, z0: -3.2, z1: 2.0 },
      { x0: -4.95, x1: 1.45, z0: -8.75, z1: -3.2 },
    ],
    tige: { x0: -1.85, x1: 1.53, bandes: [-0.6, -1.2] },
  });
}

export default {
  ...base,
  P002,
  P010,
};
