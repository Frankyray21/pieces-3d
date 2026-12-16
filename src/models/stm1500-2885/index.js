import base from '../stm-1500/index.js';
import { foreusePosee, DEG } from '../stm-1500/pose.js';
import { vueEnsembleUnite } from '../stm-1500/ensemble-unite.js';
import { mat, withFinish } from '../../viewer/materials.js';
import { polirGlissieres, apiQuiNote } from '../stm1500-2877/glissieres.js';
import { viaTraineauBascule } from '../stm1500-2877/traineau.js';
import { viaRotationFaisceau, boyauxHorsManuel } from '../stm1500-2877/faisceau.js';
import { TREUIL_RETOURNE, boyauxMoteurRetourne } from './treuil.js';

// STM-1500, unité MRI 2885 — unité réelle du registre, modélisée d'après les photos de la machine elle-même
// (docs/unites/stm1500-2885.md : caméras, pose, écarts). Deuxième STM-1500 du registre, après la 2877 : même
// assistant de pose, valeurs mesurées sur les photos de cette machine-ci.
//   P010 : la foreuse du modèle de type posée comme sur les photos (assistant src/models/stm-1500/pose.js) ;
//   P002 : vue d'ensemble de l'unité (src/models/stm-1500/ensemble-unite.js) : foreuse posée, console et groupe à
//          leur place du modèle de type, boyaux menés aux raccords dans la nouvelle pose, plancher.
// Pose (calage conjoint caméra + pose sur vue-ensemble, vérifié sur vue-cote) : mât basculé de 40° (pied vers le
// bas, ± 3°), relevage de 0,31 m, rallonge du kit de poulie sortie (5608 − 4202 mm, page 1.01 « with extension »),
// jambes UM-064-400D posées entre le traîneau, devant le treuil, et le dessous de la poutre près de son bout arrière.
// Couleurs et état, comme sur les photos (vue-ensemble, tete-glissiere surtout) : poutre d'avance (2) noircie, flanc
// noir de crasse et de graisse, bords rouges ; table (11) usée jusqu'au métal par endroits ; tête, rallonge et poulie
// rouges, un peu ternies ; jambes rouge sombre ; traîneau (1) et treuil (4) noirs, ternes. Peintures propres à
// l'unité (clones : les matières communes ne changent pas), comme pour la 2877.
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
  valeurs: { basculeBas: 40 * DEG, relevage: 0.31 },
  rallonge: 1.406,
  jambes: { bas: [-0.6, 0.15, 0.44], haut: [-1.5, 0.80, 0.31], matiere: 'redDark' },
};
function reglagesPose() {
  const poutre = peinture('noir-2885-poutre', 'blackCast', 0x2e1d1a, { rust: 0.26, rs: 5, rz: 0.8, re: 0.5 }); // flanc noirci, reflets bruns
  const table = peinture('rouge-2885-table', 'rougeMine', 0x6e3a2e, { rust: 0.48, rs: 4, rz: 0.8, re: 0.6, rh: 0.8, rc: 0.5 }); // table usée, rouillée
  const rouge = peinture('rouge-2885', 'rougeMine', 0x98221d, { rust: 0.18, rs: 6, rz: 0.9, re: 0.6, rh: 0.7, rc: 0.5 }); // tête, rallonge, vérins
  const noir = peinture('noir-2885', 'blackCast', 0x2a2724, { rust: 0.28, rs: 4, rz: 0.8, re: 0.6, rh: 0.5, rc: 0.2 }); // traîneau, treuil
  return {
    ...POSE,
    couleurs: { 1: noir, 4: noir, 2: poutre, 11: table, 9: rouge, 10: rouge, 3: rouge, 5: rouge, 12: rouge, 15: rouge, 16: rouge, 17: rouge, 18: rouge },
    usure: { 2: { graisse: 0.9 }, 11: { graisse: 1 }, 9: { graisse: 0.6 }, 1: { graisse: 0.4 }, 4: { graisse: 0.4 } },
  };
}

// Treuil retourné (version UM-032-100A_L « reversed mechanic » de la page 8.0 ; vue-arriere : carter de chaîne et
// volant du côté +Z) : builders du treuil propres à l'unité (treuil.js), pris par la foreuse P010 (api.sub).
const BUILDERS = { ...base, ...TREUIL_RETOURNE };

function P010(api) {
  // Glissières de la poutre polies à nu par le passage de la table (photos) : peau d'acier propre à l'unité.
  // Boyaux du moteur du treuil refaits depuis ses raccords, passés du côté +Z avec la transmission.
  const objets = [];
  const vue = foreusePosee(boyauxMoteurRetourne(apiQuiNote(api, objets)), BUILDERS, reglagesPose());
  polirGlissieres(api, objets, 'glissiere-2885');
  return vue;
}

const FAISCEAU = { couche: 0.01 }; // petits boyaux couchés sur les gaines des boyaux de rotation

function P002(api) {
  return vueEnsembleUnite(api, {
    // Pompe à eau FMC 435 du manuel, branchée sur la sortie WATER PUMP OUT de la console (demande de François).
    pompe: { ligne: '6' },
    // Faisceau de la tête (vue-arriere, vue-ensemble, tete-glissiere) : rotation A et B, drain du moteur et ouverture
    // du mandrin le long du flanc +Z de la poutre, puis pendus en vrac jusqu'au plancher (même tracé que la 2877).
    rotation: { via: viaRotationFaisceau(FAISCEAU) },
    // Boyau extérieur du sélecteur droit : traverse sous le boyau d'avance qui descend du pied du mât basculé.
    traineau: { via: viaTraineauBascule },
    ajouts: boyauxHorsManuel('5', FAISCEAU, { gaines: true }), // boyaux de rotation sous gaines grises annelées
    // Plancher sous toute la place : la foreuse, la console et le groupe hydraulique (disposition du modèle de type)
    // reposent sur les planches. Deux pans jointifs, bord avant à x = 1,45 m, devant lequel descend le pied du mât.
    plancher: [
      { x0: -4.95, x1: 1.45, z0: -3.2, z1: 2.0 },
      { x0: -4.95, x1: 1.45, z0: -8.75, z1: -3.2 },
    ],
  });
}

export default {
  ...BUILDERS,
  P002,
  P010,
};
