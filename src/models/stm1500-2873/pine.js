import REFS from '../stm-1500/refs.js';
import { toleDuPied, PIED_FT, PIED_FENTES } from '../stm-1500/drill.js';
import { FOOT_X } from '../stm-1500/layout.js';

// Plaque de pied FBRA-002-305BB de l'unité 2873 et sa pine d'ancrage (demande de François, 16 décembre : « la plaque
// doit avoir des fentes pour être en mesure de glisser la pine d'ancrage »).
//   — Les deux fentes de la plaque (30 × 100 mm au manuel) sont agrandies à 46 × 136 mm : assez pour qu'une barre
//     de Ø 32 mm y glisse en biais.
//   — Pine d'ancrage : barre d'acier Ø 32 mm glissée dans la fente du bas, qui ressort de 4 cm derrière la plaque et
//     descend vers l'avant jusqu'au sol au pied de la paroi, comme sur la BTI 4845 (docs/unites/lp12-4845.md).
//     Longueur et angle estimés (aucune photo ne la montre en place).
export const FENTE_2873 = { l: 0.045, r: 0.023 };
export const PINE_2873 = { r: 0.016, angle: 60 * (Math.PI / 180), derriere: 0.04, sol: -0.03 };

/** Pine d'ancrage, repère de la plaque de pied (celui de la foreuse) : du bout arrière au bout planté au sol. */
function pine(api) {
  const { rod, cyl, group, at } = api.S;
  const { r, angle, derriere, sol } = PINE_2873;
  const c = [FOOT_X - PIED_FT / 2, PIED_FENTES[1], 0]; // centre de la fente du bas
  const d = [Math.cos(angle), -Math.sin(angle), 0]; // vers l'avant et vers le bas
  const tArr = -(derriere + PIED_FT / 2) / d[0], tSol = (sol - c[1]) / d[1];
  const P = (t) => [c[0] + t * d[0], c[1] + t * d[1], 0];
  const pointe = 0.05;
  return group(
    rod(P(tArr), P(tSol - pointe), r, 'darkSteel', 16),
    // Pointe conique du bout planté.
    at(cyl(r, pointe, 'darkSteel', { axis: 'x', r2: 0.004, seg: 16 }), P(tSol - pointe / 2), [0, 0, -angle]),
  );
}

/**
 * Enveloppe l'api de P010 : à l'enregistrement de la plaque de pied (repère 3), sa tôle est remplacée par celle aux
 * fentes agrandies et la pine y est ajoutée (elle suit la plaque dans la pose).
 */
export function avecPine(api) {
  const ref = REFS.P010['FBRA-002-305BB'];
  return {
    ...api,
    part(r, obj, ...reste) {
      if (String(r) === ref && obj.children?.length) {
        const ancienne = obj.children[0];
        const neuve = toleDuPied(api, { fente: FENTE_2873 });
        obj.remove(ancienne);
        obj.add(neuve);
        obj.add(pine(api));
      }
      return api.part(r, obj, ...reste);
    },
  };
}
