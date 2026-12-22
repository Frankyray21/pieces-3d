import base from '../stm-1500/index.js';
import { foreusePosee, DEG } from '../stm-1500/pose.js';
import { UP } from '../stm-1500/rig.js';
import { vueEnsembleUnite, DISPOSITION_TYPE } from '../stm-1500/ensemble-unite.js';
import { viaRotationGaine, tenirPlaque, boyauxDeLaTete } from '../stm-1500/boyaux-photo.js';
import { consoleSystem2873 } from './console-system.js';
import { groupe2873 } from './groupe.js';
import { avecPine } from './pine.js';
import { mat, withFinish } from '../../viewer/materials.js';

// STM-1500, unité MRI 2873 — unité réelle du registre, modélisée d'après les photos de la machine elle-même
// (docs/unites/stm1500-2873.md : photos, caméras, pose, écarts). Troisième STM-1500 du registre, après la 2877 et
// la 2885 : même assistant de pose, valeurs mesurées sur les photos de cette machine-ci.
//   P010 : la foreuse du modèle de type posée comme sur les photos (assistant src/models/stm-1500/pose.js) ;
//   P002 : vue d'ensemble de l'unité (src/models/stm-1500/ensemble-unite.js) : foreuse posée, console et groupe à
//          leur place du modèle de type, boyaux menés aux raccords dans la nouvelle pose, plancher, tige en place.
// Pose : contrairement aux deux autres, le mât n'est pas basculé : il est à l'horizontale, pied contre la paroi, pour
// un trou horizontal ; tête au milieu de sa course, tige dans le mandrin jusqu'au serre-tiges.
// État : peinture rouge vive, propre, à peine ternie (machine bien plus propre que la 2877 et la 2885) ; traîneau
// noir, gras et boueux. Peintures propres à l'unité (clones : les matières communes ne changent pas).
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
  valeurs: { basculeBas: 0 * DEG, relevage: UP.relevage, avance: 1.5, treuilAvance: UP.treuil },
  rallonge: 0,
  sans: ['20'],
};
function reglagesPose() {
  const rouge = peinture('rouge-2873', 'rougeMine', 0xc23a3e, { rust: 0, rs: 7, rh: 0.3 }); // mât, tête, table : rouge vif
  const noir = peinture('noir-2873', 'blackCast', 0x242322, { rust: 0.015, rs: 4, rz: 0.8, re: 0.6, rh: 0.5, rc: 0.2 }); // traîneau, treuil
  const serre = peinture('noir-2873-serre-tiges', 'blackCast', 0x3a2f28, { rust: 0.3, rs: 11, rz: 0.6, re: 0.7, rh: 0.7, rc: 0.2 }); // corps du serre-tiges noir, rouillé (60909)
  const moteur = peinture('gris-2873-moteur', 'castIron', 0x6d6860, { rust: 0.18, rs: 16, rz: 0.5, re: 0.8, rh: 1, rc: 0.1 }); // moteur de rotation gris, sali (60917)
  moteur.metalness = 0.1;
  return {
    ...POSE,
    moteur,
    couleurs: { 1: noir, 4: noir, 2: rouge, 10: rouge, 11: rouge, 3: rouge, 5: rouge, 9: rouge, 12: rouge, 15: rouge, 16: serre, 17: rouge, 18: rouge },
    // Poutre, table et poulie éraflées et tachées (60909, 60917) ; tête et moteur plus propres.
    usure: { 2: { graisse: 0.6, neuve: false }, 11: { graisse: 0.7, neuve: false }, 9: { graisse: 0.45 }, 16: { graisse: 0.7, neuve: false }, 1: { graisse: 0.5, neuve: false, haut: 0.42 }, 4: { graisse: 0.6, neuve: false }, 10: { graisse: 0.4, neuve: false }, 3: { graisse: 0.3, neuve: false }, 5: { graisse: 0.5, neuve: false } },
  };
}

function P010(api) {
  // Plaque de pied à fentes agrandies et pine d'ancrage glissée dans celle du bas (pine.js).
  return foreusePosee(avecPine(api), base, reglagesPose());
}

// Faisceau de la tête sous gaine, repli derrière la tête, plaque à raccords et boyaux jaunes (photos 60909 et 60918).
const TETE = { repli: -1.62, eau: { x: 0.95, lover: [-1.35, 1.42] } };

// Tige brun rouille (60909, 60918), plus claire que la tige usée du modèle de type.
let TIGE = null;
const tigeRouillee = () => { if (!TIGE) { TIGE = mat('rodRust').clone(); TIGE.name = 'tige-2873'; TIGE.color.setHex(0x7b5c42); } return TIGE; };

function P002(api) {
  return vueEnsembleUnite(api, {
    // Faisceau de rotation (photos de l'arrière gauche) : quitte la tête vers l'arrière et pend du côté de la poutre.
    rotation: { via: viaRotationGaine(TETE), tenir: (i) => tenirPlaque(i) },
    ajouts: boyauxDeLaTete(TETE),
    // Contrôleur de sécurité « CONSOLE SYSTEM » de Machines Roger sur le dessus des commandes (photo 60920).
    console: consoleSystem2873(api),
    // Porte de la boîte électrique du groupe : métal déployé rouge, panneau de commande et sectionneur (photos).
    groupe: groupe2873(api),
    // Groupe hydraulique tourné bout pour bout à sa place du modèle de type : la porte de la boîte électrique fait
    // face à la console (François, 16 décembre : « le power pack n'est pas du bon bord »).
    // Les boyaux du groupe longent son flanc +Z (côté opposé à la porte) depuis le bout le plus proche de la console et
    // montent droit à leur raccord ; aucun ne fait le tour du groupe.
    groupeTour: (i, via) => { const [x] = via[5], [, y, z] = via[4]; return [[1.5, y, z + 0.08], [x + 0.62, y, z], [x + 0.14, y, z], ...via.slice(5)]; },
    disposition: { ...DISPOSITION_TYPE, groupe: { ...DISPOSITION_TYPE.groupe, yaw: DISPOSITION_TYPE.groupe.yaw + Math.PI } },
    salete: 0.8, // machine plus propre que les autres
    plancher: [
      { x0: -4.95, x1: 1.45, z0: -3.2, z1: 2.0 },
      { x0: -4.95, x1: 1.45, z0: -8.75, z1: -3.2 },
    ],
    tige: { x0: -1.4, x1: 1.53, bandes: [], matiere: tigeRouillee() },
  });
}

export default {
  ...base,
  P002,
  P010,
};
