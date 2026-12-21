import base from '../stm-1500/index.js';
import { foreusePosee } from '../stm-1500/pose.js';
import { vueEnsembleUnite } from '../stm-1500/ensemble-unite.js';
import { mat, withFinish } from '../../viewer/materials.js';
import { polirGlissieres, apiQuiNote } from '../stm1500-2877/glissieres.js';

// STM-1500, unité MRI 2884 — unité réelle du registre, modélisée d'après les photos de la machine elle-même
// (docs/unites/stm1500-2884.md). Troisième STM-1500 du registre, après la 2877 et la 2885 : même assistant de pose,
// valeurs relevées sur les quatre photos de cette machine-ci (visite du 16 décembre).
//   P010 : la foreuse du modèle de type posée comme sur les photos (assistant src/models/stm-1500/pose.js) ;
//   P002 : vue d'ensemble de l'unité (src/models/stm-1500/ensemble-unite.js) : foreuse posée, console et groupe à
//          leur place du modèle de type, boyaux menés aux raccords dans la nouvelle pose, plancher.
// Pose (photos 60900, 60901 et 60902) : mât à l'horizontale, pied vers le mur, pour un trou horizontal ; tête de
// rotation reculée au bout arrière de sa course ; rallonge du kit de poulie rentrée (page 1.02) ; jambes UM-064-400D
// non posées (deux pièces semblables traînent au plancher devant la foreuse, non identifiées avec certitude).
// Couleurs et état : poutre rouge terni et rouillée (lettres « STM » sur le flanc), table brun rouille, tête rouge vif
// avec son moteur beige, pied du mât (plaque, serre-tiges, guide de tiges et poulie) brun rouille, traîneau noir ; plaques des raccords du dos de la console jaunes (photo 60903), au lieu de crème sur la 2877 et la 2885.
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

const S = 1.808; // course de la table (rig.js, FEED.stroke) : avance = S, tête au bout arrière de la poutre

export const POSE = {
  valeurs: { avance: S },
  rallonge: 0,
  // Émerillon d'eau (repère 20) non monté : aucune photo ne le montre derrière la tête reculée ; posé avec la tête au bout
  // arrière de la course, il restait en l'air avec ses boyaux.
  sans: ['20'],
};
function reglagesPose() {
  const poutre = peinture('rouge-2884-poutre', 'rougeMine', 0x7e2a20, { rust: 0.4, rs: 4.5, rz: 0.85, re: 0.6, rh: 0.8, rc: 0.5 }); // poutre rouge terni, rouillée
  const brun = peinture('brun-2884-pied', 'rougeMine', 0x6b4a2c, { rust: 0.6, rs: 4, rz: 0.8, re: 0.6, rh: 0.8, rc: 0.5 }); // pied du mât brun rouille
  const table = peinture('brun-2884-table', 'rougeMine', 0x6a3426, { rust: 0.5, rs: 4, rz: 0.8, re: 0.6, rh: 0.8, rc: 0.5 }); // table très rouillée
  const rouge = peinture('rouge-2884', 'rougeMine', 0xb0201a, { rust: 0.12, rs: 6, rz: 0.9, re: 0.6, rh: 0.7, rc: 0.5 }); // tête, vérins
  const noir = peinture('noir-2884', 'blackCast', 0x2c2420, { rust: 0.34, rs: 4, rz: 0.8, re: 0.6, rh: 0.5, rc: 0.25 }); // traîneau
  const moteur = peinture('beige-2884-moteur', 'castIron', 0xa0937a, { rust: 0.2, rs: 16, rz: 0.5, re: 0.8, rh: 1, rc: 0.1 }); // moteur de rotation beige, taché de rouille et de graisse (60901)
  moteur.metalness = 0.05;
  return {
    ...POSE,
    moteur,
    couleurs: { 1: noir, 4: noir, 2: poutre, 10: brun, 11: table, 3: brun, 5: noir, 9: rouge, 12: poutre, 15: brun, 16: brun, 17: poutre, 18: poutre },
    usure: { 2: { graisse: 0.9 }, 11: { graisse: 1 }, 9: { graisse: 0.6 }, 1: { graisse: 0.5 }, 4: { graisse: 0.4 } },
  };
}

function P010(api) {
  // Glissières de la poutre polies à nu par le passage de la table, comme sur les deux autres STM du registre.
  const objets = [];
  const vue = foreusePosee(apiQuiNote(api, objets), base, reglagesPose());
  polirGlissieres(api, objets, 'glissiere-2884');
  return vue;
}

// Plaques du dos de la console (photo 60903) : jaunes, rouillées, lettres sombres. Le modèle de type les a crème.
let JAUNE = null;
function plaquesJaunes(cons) {
  JAUNE ??= withFinish(Object.assign(mat('cream').clone(), { name: 'jaune-2884-plaque' }), 'paintRust', { rust: 0.3, rs: 5, rz: 0.8, re: 0.6, rh: 0.6, rc: 0.4 });
  JAUNE.color.setHex(0xd8cf3a);
  cons.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material?.name === 'cream') o.material = JAUNE;
    else if (/^marquage-console-(raccords|stm)$/.test(o.material?.name || '')) {
      const m = o.material.clone();
      m.color.setRGB(1, 1, 0.42); // fond crème dessiné → jaune, lettres sombres gardées
      o.material = m;
    }
  });
}

/**
 * Boyaux de rotation A et B (photos 60900 à 60902) : la tête est reculée au bout arrière de la poutre, les boyaux
 * sortent des coudes du moteur, passent par-dessus le côté droit (+Z) juste derrière la tête et retombent au plancher,
 * puis filent au sol vers l'arrière du traîneau et la console (côté −Z). Le tracé du faisceau de la 2877 et de la 2885
 * (tête près du pied, boyaux couchés le long de la poutre) ne convient pas à une tête reculée.
 */
function viaRotationRecule(J, i, { HEAD_PORTS, HEAD_PORT_N, pointPose }) {
  const r = 0.022, fl = 0.025 + r;
  const p = pointPose(J, 'Tete', HEAD_PORTS[i]).toArray();
  const [nx, ny] = HEAD_PORT_N;
  const dz = 0.09 * i;
  return [
    [-2.45, fl, -0.75 - 0.06 * i], [-2.45, fl, 1.0 + dz], [p[0] - 0.75, fl, 1.0 + dz],
    [p[0] - 0.55, 0.45, 0.88 + dz], [p[0] - 0.42, 0.95, 0.66 + dz], [p[0] - 0.3, 1.25, 0.45 + dz],
    [p[0] + nx * 0.2, p[1] + ny * 0.2 + 0.03, p[2] + 0.02], [p[0] + nx * 0.07, p[1] + ny * 0.07, p[2]], p,
  ];
}

function P002(api) {
  return vueEnsembleUnite(api, {
    // Boyaux de rotation de la tête reculée : par-dessus le côté droit, jusqu'au plancher (photos 60900 à 60902).
    rotation: { via: viaRotationRecule },
    console: plaquesJaunes,
    // Plancher de madriers sous toute la place (les quatre photos).
    plancher: [
      { x0: -4.95, x1: 1.6, z0: -3.2, z1: 2.2 },
      { x0: -4.95, x1: 1.6, z0: -8.75, z1: -3.2 },
    ],
  });
}

export default {
  ...base,
  P002,
  P010,
};
