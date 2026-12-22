import base from '../stm-1500/index.js';
import { foreusePosee } from '../stm-1500/pose.js';
import { vueEnsembleUnite } from '../stm-1500/ensemble-unite.js';
import { UP } from '../stm-1500/rig.js';
import { viaRotationGaine, tenirPlaque, boyauxDeLaTete } from '../stm-1500/boyaux-photo.js';
import { mat, withFinish } from '../../viewer/materials.js';
import { polirGlissieres, apiQuiNote } from '../stm1500-2877/glissieres.js';

// STM-1500, unité MRI 2884 — unité réelle du registre, modélisée d'après les photos de la machine elle-même
// (docs/unites/stm1500-2884.md). Troisième STM-1500 du registre, après la 2877 et la 2885 : même assistant de pose,
// valeurs relevées sur les quatre photos de cette machine-ci (visite du 16 décembre).
//   P010 : la foreuse du modèle de type posée comme sur les photos (assistant src/models/stm-1500/pose.js) ;
//   P002 : vue d'ensemble de l'unité (src/models/stm-1500/ensemble-unite.js) : foreuse posée, console et groupe à
//          leur place du modèle de type, boyaux menés aux raccords dans la nouvelle pose, plancher.
// Pose (photos 60900, 60901 et 60902) : mât à l'horizontale, pied vers le mur, avancé dans son support ; tête de
// rotation au bout avant de sa course, contre le pied ; treuil glissé sous le support ; rallonge du kit de poulie rentrée
// (page 1.02) ; jambes UM-064-400D non posées. Corrigé le 21 décembre 2026 : le bout brun à poulie des photos, pris
// d'abord pour le pied, est le bout arrière du mât (docs/unites/stm1500-2884.md).
// Couleurs et état : poutre rouge sombre, noircie (lettres « STM » sur le flanc), table rouge éraflée, tête rouge vif
// avec son moteur beige, kit de poulie et guide de tiges brun rouille, traîneau noir couvert de boue sèche ; plaques des
// raccords du dos de la console jaunes (photo 60903), au lieu de crème sur la 2877 et la 2885.
const PEINTURES = new Map();
function peinture(nom, base, couleur, reglages) {
  if (!PEINTURES.has(nom)) {
    const m = mat(base).clone();
    m.name = nom;
    if (base === 'blackCast') { m.clearcoat = 0; m.roughness = 0.75; } // noir terni, sans vernis (photos)
    if (couleur != null) m.color.setHex(couleur);
    PEINTURES.set(nom, withFinish(m, 'paintRust', reglages));
  }
  return PEINTURES.get(nom);
}

export const POSE = {
  valeurs: { avance: 0, relevage: UP.relevage, treuilAvance: UP.treuil },
  rallonge: 0,
  sans: ['20'], // émerillon d'eau non monté : aucune photo ne le montre derrière la tête
};
function reglagesPose() {
  const poutre = peinture('rouge-2884-poutre', 'rougeMine', 0x86383a, { rust: 0.1, rs: 9, rz: 0.85, re: 0.6, rh: 0.8, rc: 0.5 }); // poutre rouge sombre, noircie de graisse
  const brun = peinture('brun-2884-poulie', 'rougeMine', 0x7a5535, { rust: 0.35, rs: 7, rz: 0.8, re: 0.6, rh: 0.8, rc: 0.5 }); // kit de poulie et guide de tiges, au bout arrière
  const table = peinture('rouge-2884-table', 'rougeMine', 0xa24247, { rust: 0.14, rs: 8, rz: 0.8, re: 0.6, rh: 0.8, rc: 0.5 }); // table rouge éraflée, tachée
  const rouge = peinture('rouge-2884', 'rougeMine', 0xc93f43, { rust: 0.02, rs: 8, rz: 0.9, re: 0.6, rh: 0.7, rc: 0.5 }); // tête, vérins
  const noir = peinture('noir-2884', 'blackCast', 0x38352d, { rust: 0.04, rs: 8, rz: 0.8, re: 0.6, rh: 0.5, rc: 0.25 }); // traîneau
  const serre = peinture('noir-2884-serre-tiges', 'blackCast', 0x3a2f28, { rust: 0.3, rs: 11, rz: 0.6, re: 0.7, rh: 0.7, rc: 0.2 }); // corps du serre-tiges : non visible, comme sur la 2873
  const moteur = peinture('beige-2884-moteur', 'castIron', 0xa0937a, { rust: 0.2, rs: 16, rz: 0.5, re: 0.8, rh: 1, rc: 0.1 }); // moteur de rotation beige, taché de rouille et de graisse (60901)
  moteur.metalness = 0.05;
  return {
    ...POSE,
    moteur,
    couleurs: { 1: noir, 4: noir, 2: poutre, 10: brun, 11: table, 3: poutre, 5: noir, 9: rouge, 12: poutre, 15: poutre, 16: serre, 17: poutre, 18: poutre },
    usure: { 2: { graisse: 0.55 }, 11: { graisse: 0.7 }, 9: { graisse: 0.45 }, 1: { graisse: 0.4, haut: 0.33 }, 4: { graisse: 0.5 } },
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

// Faisceau de la tête sous gaine (photos 60901 et 60902) : couché sur la poutre, replié par-dessus son bord +Z vers le
// tiers arrière, puis ramené vers l'avant jusqu'à la plaque à raccords ; boyaux jaunes du refroidisseur.
const TETE = { repli: -0.62, dessus: true, eau: { x: 0.35, lover: [-1.5, 1.5], rayon: 0.4 } };

function P002(api) {
  return vueEnsembleUnite(api, {
    rotation: { via: viaRotationGaine(TETE), tenir: (i) => tenirPlaque(i, undefined, TETE.repli) },
    ajouts: boyauxDeLaTete(TETE),
    // Les quatre photos sont prises du côté +Z, de l'arrière : même côté à l'ouverture.
    vue: { dir: [-0.3, 0.42, 1.0] },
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
