import base from '../stm-1500/index.js';
import { foreusePosee, DEG } from '../stm-1500/pose.js';
import { UP } from '../stm-1500/rig.js';
import { vueEnsembleUnite, DISPOSITION_TYPE } from '../stm-1500/ensemble-unite.js';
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
  const rouge = peinture('rouge-2873', 'rougeMine', 0xb3201c, { rust: 0, rs: 7, rh: 0.3 }); // mât, tête, table : rouge vif
  const noir = peinture('noir-2873', 'blackCast', 0x1a1816, { rust: 0.08, rs: 4, rz: 0.8, re: 0.6, rh: 0.5, rc: 0.2 }); // traîneau, treuil
  const moteur = peinture('gris-2873-moteur', 'castIron', 0x6d6860, { rust: 0.18, rs: 16, rz: 0.5, re: 0.8, rh: 1, rc: 0.1 }); // moteur de rotation gris, sali (60917)
  moteur.metalness = 0.1;
  return {
    ...POSE,
    moteur,
    couleurs: { 1: noir, 4: noir, 2: rouge, 10: rouge, 11: rouge, 3: rouge, 5: rouge, 9: rouge, 12: rouge, 15: rouge, 16: rouge, 17: rouge, 18: rouge },
    usure: { 2: { graisse: 0.5 }, 11: { graisse: 0.6 }, 9: { graisse: 0.4 }, 1: { graisse: 0.7 }, 4: { graisse: 0.5 } },
  };
}

function P010(api) {
  // Plaque de pied à fentes agrandies et pine d'ancrage glissée dans celle du bas (pine.js).
  return foreusePosee(avecPine(api), base, reglagesPose());
}

/**
 * Rotation A et B, du sol vers les raccords du moteur de la tête : même tracé que le modèle de type (viaRotation de
 * ensemble-unite.js), mais la tête est au milieu de sa course (avance 1,5 m) : les derniers points suivent la tête
 * (corps « Tete ») et le faisceau monte sur le flanc +Z de la poutre juste derrière elle, puis pend jusqu'au plancher.
 */
function viaRotationTete(J, i, { HEAD_PORTS, HEAD_PORT_N, pointPose }) {
  const p = HEAD_PORTS[i], [nx, ny] = HEAD_PORT_N;
  const A = POSE.valeurs.avance;
  const M = (q) => pointPose(J, 'Mat', q).toArray();
  const T = (q) => pointPose(J, 'Tete', q).toArray();
  const zf = 0.42 + 0.05 * i;
  const xm = p[0] - A - 0.45 - 0.08 * i; // repère du mât au repos : derrière la tête
  const haut = M([xm, 0.88, zf + 0.04]);
  const fl = 0.047, dz = 0.06 * i;
  const sol = [haut[0] - 0.15 - 0.06 * i, fl, 1.05 + dz];
  const mi = [haut[0] * 0.55 + sol[0] * 0.45, haut[1] * 0.45, (haut[2] + sol[2]) / 2 + 0.1];
  const contour = -2.25;
  return [
    [contour - 0.06 * i, fl, -0.75 - dz], [contour - 0.06 * i, fl, 0.6 + dz], [sol[0] - 0.35, fl, sol[2]],
    sol, [sol[0] + 0.03, 0.3, sol[2] - 0.03], mi, haut,
    T([p[0] - 0.25, p[1] + 0.02, zf - 0.02]),
    T([p[0] + nx * 0.12, p[1] + ny * 0.12, p[2] + 0.03]), T([p[0] + nx * 0.06, p[1] + ny * 0.06, p[2]]), T(p),
  ];
}

function P002(api) {
  return vueEnsembleUnite(api, {
    // Faisceau de rotation (photos de l'arrière gauche) : quitte la tête vers l'arrière et pend du côté de la poutre.
    rotation: { via: viaRotationTete },
    // Contrôleur de sécurité « CONSOLE SYSTEM » de Machines Roger sur le dessus des commandes (photo 60920).
    console: consoleSystem2873(api),
    // Porte de la boîte électrique du groupe : métal déployé rouge, panneau de commande et sectionneur (photos).
    groupe: groupe2873(api),
    // Groupe hydraulique tourné bout pour bout à sa place du modèle de type : la porte de la boîte électrique fait
    // face à la console (François, 16 décembre : « le power pack n'est pas du bon bord »).
    // Les boyaux du groupe longent son flanc +Z (côté opposé à la porte) jusqu'au bout −X, où ils rejoignent leur tracé.
    groupeTour: (i) => [[1.45, 0.045, 0.85 + 0.07 * i], [-1.5, 0.045, 0.85 + 0.07 * i], [-2.05, 0.045, 0.3 - 0.05 * i]],
    disposition: { ...DISPOSITION_TYPE, groupe: { ...DISPOSITION_TYPE.groupe, yaw: DISPOSITION_TYPE.groupe.yaw + Math.PI } },
    salete: 0.8, // machine plus propre que les autres
    plancher: [
      { x0: -4.95, x1: 1.45, z0: -3.2, z1: 2.0 },
      { x0: -4.95, x1: 1.45, z0: -8.75, z1: -3.2 },
    ],
    tige: { x0: -1.4, x1: 1.53, bandes: [] },
  });
}

export default {
  ...base,
  P002,
  P010,
};
