// Patine de l'unité 2873, d'après ses photos : rouge resté vif sous une poussière de roc grise, moteur et mandrin encrassés, pied et bout de
// table éraflés, traîneau et treuil noirs gras à boue grise au ras du sol, madriers sombres et mouillés.
import { outilsPose, k } from '../_machines/stm.js';

export const PATINE = (pose) => {
  const O = outilsPose(pose), P = (q, r) => [...O.m(O.tete(q)), r], M = (q, r) => [...O.m(O.mat(q)), r];
  return {
    cle: '2873', axe: [1, 0, 0],
    // Mandrin et sortie de broche, joint de la tête et du moteur, serre-tiges, sélecteurs.
    foyers: [P([-60, 1235, 0], 0.2), P([420, 1235, 0], 0.19), P([200, 1290, -330], 0.24), M([-600, 1235, 0], 0.26), [0, 0.42, 0, 0.42], [(1600 + pose.treuil) * k, 0.3, 0, 0.5]],
    defaut: { creux: 0.55, dessus: 0.36, poussiere: 0x77726a, graisse: 0.75, aretes: 0.55, eraflures: 0.35, ecailles: 0.12, sousPeinture: 0x3a2a24, coulures: 0.4, lustre: 0.75, terni: 0.55 },
    pieces: {
      1: { creux: 0.32, dessus: 0.3, boue: 0.7, hautBoue: 0.15, teinteBoue: 0x5e5850, poussiere: 0x5a5650, graisse: 0.8, ecailles: 0.2, sousPeinture: 0x4a3a30, terni: 0.7 },
      4: { creux: 0.35, dessus: 0.38, boue: 0.6, hautBoue: 0.2, teinteBoue: 0x5e5850, poussiere: 0x5a5650, graisse: 0.85, terni: 0.75 },
      3: { creux: 0.6, dessus: 0.75, boue: 0.6, hautBoue: 1.1, teinteBoue: 0x57504a, eraflures: 1, aretes: 1, ecailles: 0.42, coulures: 1, lustre: 1.1 },
      16: { creux: 0.4, dessus: 0.3, graisse: 0.8, terni: 0.8 }, 11: { eraflures: 0.7, aretes: 0.75 }, 5: { boue: 0.4, hautBoue: 0.6, teinteBoue: 0x6f6a64 },
    },
    sauf: /^(chrome|tigeRouillee)/,
  };
};
/** Groupe : photos 60921 et 60923, rouge éraflé, poussière grise au fond des tôles ; console : inox gris sali. */
export const PATINE_PLACE = {
  cle: '2873-place', defaut: { creux: 0.5, dessus: 0.42, poussiere: 0x716c65, boue: 0.7, hautBoue: 0.22, teinteBoue: 0x77716a, aretes: 0.6, eraflures: 0.45, ecailles: 0.3, sousPeinture: 0x4b3a33, coulures: 0.45, lustre: 0.7, terni: 0.4 },
  pieces: { 3: { ecailles: 0, eraflures: 0.3, dessus: 0.35 } }, sauf: /^chrome/,
};
export const BOIS = { nom: 'planches-2873', teinte: 0x6a5036, uni: 0.7, clarte: 0.68, contraste: 0.55, passage: 0.55, crasse: 0x3c342c, eau: 0.75, rugosite: 0.7 };
