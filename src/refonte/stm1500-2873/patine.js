// Patine de l'unité 2873, d'après ses photos : foreuse presque neuve, rouge vif, à traces de gants et éraflures ; traîneau et treuil noirs gras ;
// la crasse va au groupe (60921, 60923) ; madriers sombres et mouillés.
import { outilsPose, k } from '../_machines/stm.js';

export const PATINE = (pose) => {
  const O = outilsPose(pose), P = (q, r) => [...O.m(O.tete(q)), r], M = (q, r) => [...O.m(O.mat(q)), r];
  return {
    cle: '2873', axe: [1, 0, 0],
    // Mandrin et sortie de broche, joint de la tête et du moteur, serre-tiges, sélecteurs.
    foyers: [P([-60, 1235, 0], 0.2), P([420, 1235, 0], 0.19), P([200, 1290, -330], 0.24), M([-600, 1235, 0], 0.26), [0, 0.42, 0, 0.42], [(1600 + pose.treuil) * k, 0.3, 0, 0.5]],
    // Foreuse presque neuve, rouge vif : crasse aux plis et aux boulons, traces de gants aux chants, éraflures (60909, 60915, 60917).
    defaut: { creux: 0.75, dessus: 0.3, poussiere: 0x5d564d, fine: 0.26, graisse: 0.85, aretes: 0.45, eraflures: 0.3, ecailles: 0.06, sousPeinture: 0x4a4039, coulures: 0.4, lustre: 0.75, terni: 0.55, mains: 0.55 },
    pieces: {
      // Traîneau et treuil : noir gras et humide, boue brune au ras du sol.
      1: { creux: 0.7, dessus: 0.45, boue: 0.9, hautBoue: 0.24, teinteBoue: 0x4a3f33, graisse: 0.8, aretes: 0.75, ecailles: 0.22, terni: 0.75, mains: 0 },
      4: { creux: 0.7, dessus: 0.45, boue: 0.75, hautBoue: 0.3, teinteBoue: 0x4a3f33, graisse: 0.85, aretes: 0.7, terni: 0.75, mains: 0 },
      3: { eraflures: 0.75, aretes: 0.95, ecailles: 0.2, coulures: 0.7, mains: 0.85 }, 10: { eraflures: 0.7, aretes: 0.95, ecailles: 0.16, mains: 0.8 },
      9: { dessus: 0.22, fine: 0.16, eraflures: 0.15, ecailles: 0.03 }, 16: { encrasse: 0.4, creux: 0.7, dessus: 0.4, graisse: 0.8, terni: 0.8 }, 11: { dessus: 0.5, eraflures: 0.7, aretes: 0.7 }, 5: { creux: 0.8, dessus: 0.5 },
    },
    sauf: /^(chrome|tigeRouillee)/,
  };
};
/** Groupe : photos 60921 et 60923, rouge éraflé, poussière grise au fond des tôles ; console : inox gris sali. */
export const PATINE_PLACE = {
  cle: '2873-place', defaut: { creux: 0.62, dessus: 0.7, poussiere: 0x5f584f, fine: 0.5, encrasse: 0.3, boue: 0.8, hautBoue: 0.2, teinteBoue: 0x4d4338, aretes: 0.75, eraflures: 0.6, ecailles: 0.46, sousPeinture: 0x77726b, coulures: 0.8, lustre: 0.8, terni: 0.5, mains: 0.8 },
  pieces: { 3: { creux: 0.8, dessus: 0.6, fine: 0.3, encrasse: 0.25, ecailles: 0, eraflures: 0.3, coulures: 0.6, mains: 0.6 } }, sauf: /^chrome/,
};
export const BOIS = { nom: 'planches-2873', teinte: 0x7b6245, roux: 0x574230, use: 0x958160, crasse: 0x3a2d20, ocre: 0x755e3a, contraste: 0.3, usure: 0.45, boue: 0.8, eau: 0.92, pieds: [[0.1, 0, 1.2, 0.34], [3.9, -4.4, 0.8, 0.6]] };
