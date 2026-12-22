// P033 — Circuit de carburant CAT 626-9361 (manuel 2011076, pages 8 et 9 ; feuilles P033, P034).
// Repère : REPÈRE DU PORTEUR (dim.js), posé à l'identité par P031 (ligne 2).
// Schéma du manuel : réservoir (1, P035) → raccords 3 / 4 / 10 et colliers 7 → boyau 5/8 po (2) → séparateur d'eau (11)
// → boyau 2 → filtre à gazole du moteur (12, colliers 7) ; retour : culasse (colliers 6 « * ») → boyau 3/4 po (5) →
// raccords 8 / 4 / 3 sur le réservoir. Réservoir couché en travers derrière le radiateur (P035 / P037) ; piquages d'aspiration
// et de retour sur ses deux plaques de visite (x = −2,67, z = 0,61 aspiration et 0,41 retour ; dessus des raccords à y = 1,404). Orifices du moteur pris dans
// P031 (MOT.fuelIn, MOT.fuelRet, MOT.filtre). Raccords aux cotes SAE des désignations (2081-16-8 : réduction
// 1 po × 1/2 po NPT ; 2089-6-6 : coude 3/8 po ; mamelon 1SA6MP10 et cannelé 3/8 po) ; cartouches : filtre CAT jaune
// (Ø 95 × 160 mm, photo ph04) et séparateur d'eau à bol transparent (Ø 95 × 190 mm, estimé). Cheminement estimé.
import * as THREE from 'three';
import { sousOu } from '../outils.js';
import { assouplir, gaine } from '../cassette/souple.js';
import { MOT } from './P031.js';
import { wormClamp } from '../../du311-std/parts/_engine.js';

const IN = 0.0254;
const I = (v) => v * IN;

// Piquages du réservoir (dessus des raccords 2082-12 des plaques de visite de P037, posé par P035) et séparateur
// d'eau (repère du porteur).
export const CARB = {
  asp: [-2.67, 1.404, 0.61], // aspiration (plaque de visite côté remplissage du réservoir P037, raccord 5)
  ret: [-2.67, 1.404, 0.41], // retour (autre plaque de visite)
  sep: [-2.1, 1.36, 0.47], // dessous de la tête du séparateur d'eau
};

/** Objet construit le long de +y local, amené sur la direction dir et posé en pos. */
function oriente(obj, pos, dir) {
  const g = new THREE.Group();
  g.add(obj);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...dir).normalize());
  g.position.set(...pos);
  return g;
}

export default function P033(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, merged } = S;
  const { asp, ret, sep } = CARB;

  // 1 — installation du réservoir de carburant (626-1525, P035), objet de situation.
  api.part('1', group(sousOu(api, 'P035', () => group(
    box(0.5, 0.5, 0.36, 'red', { r: 0.02, pos: [-2.4, 1.2, 0.72] }),
  ))), [0, -0.2, 0.4]);

  // 3 — réductions 2081-16-8 (1 po × 1/2 po NPT, ×2) vissées dans les piquages du dessus.
  const reduc = () => merged([
    S.at(S.nut(I(1.375), I(0.3), 'zinc'), [0, I(0.15), 0]),
    S.at(S.cyl(I(0.6), I(0.35), 'zinc', { seg: 16 }), [0, I(-0.1), 0]),
  ], 'zinc');
  for (const p of [asp, ret]) api.part('3', at(reduc(), [p[0], p[1], p[2]]), [0, 0.12, 0]);
  // 4 — coudes 2089-6-6 (×2) : mâle NPT vertical, sortie horizontale vers l'avant.
  const coude = () => group(
    merged([
      S.at(S.cyl(I(0.33), I(0.5), 'brass', { seg: 14 }), [0, I(0.25), 0]),
      S.at(S.box(I(0.75), I(0.75), I(0.75), 'brass', { r: 0.002 }), [0, I(0.75), 0]),
      S.at(S.cyl(I(0.33), I(0.5), 'brass', { axis: 'x', seg: 14 }), [I(0.6), I(0.75), 0]),
    ], 'brass'),
  );
  const y4 = asp[1] + I(0.3);
  for (const p of [asp, ret]) api.part('4', at(coude(), [p[0], y4, p[2]]), [0, 0.2, 0]);
  const yb = y4 + I(0.75); // axe des sorties horizontales (vers +x)
  // 10 — mamelon 1SA6MP10 (aspiration) : six-pans et cannelure 5/8 po ; 8 — raccord cannelé 3/8 po (retour).
  const cannele = (r, L) => S.lathe([[0, 0], [r * 0.9, 0], [r * 1.25, L * 0.2], [r, L * 0.25], [r * 1.25, L * 0.5], [r, L * 0.55], [r * 1.25, L * 0.8], [r, L * 0.85], [r * 0.9, L], [0, L]], 'brass', { seg: 16 });
  const xb = I(0.95);
  api.part('10', group(
    at(S.nut(I(0.75), I(0.3), 'brass', { axis: 'x' }), [asp[0] + xb + I(0.15), yb, asp[2]]),
    oriente(cannele(I(0.3), I(1.1)), [asp[0] + xb + I(0.3), yb, asp[2]], [1, 0, 0]),
  ), [0.12, 0.15, 0]);
  api.part('8', group(
    at(S.nut(I(0.6875), I(0.3), 'brass', { axis: 'x' }), [ret[0] + xb + I(0.15), yb, ret[2]]),
    oriente(cannele(I(0.2), I(1.0)), [ret[0] + xb + I(0.3), yb, ret[2]], [1, 0, 0]),
  ), [0.12, 0.15, 0]);

  // 11 — séparateur d'eau (élément, objet de situation) : tête alu, cartouche noire, bol transparent, robinet de purge.
  const sepObj = group(
    box(0.12, 0.05, 0.1, 'castAlu', { r: 0.008, pos: [sep[0], sep[1] + 0.025, sep[2]] }),
    at(cyl(I(0.4), 0.04, 'castAlu', { axis: 'x', seg: 14 }), [sep[0] - 0.07, sep[1] + 0.03, sep[2]]),
    at(cyl(I(0.4), 0.04, 'castAlu', { axis: 'x', seg: 14 }), [sep[0] + 0.07, sep[1] + 0.03, sep[2]]),
    lathe([[0, -0.12], [0.046, -0.12], [0.048, -0.112], [0.048, -0.01], [0.044, 0], [0, 0]], 'black', { seg: 28, pos: sep }),
    lathe([[0, -0.19], [0.03, -0.19], [0.044, -0.17], [0.046, -0.12], [0, -0.12]], 'glass', { seg: 28, pos: sep }),
    at(cyl(0.008, 0.02, 'black', { seg: 10 }), [sep[0], sep[1] - 0.2, sep[2]]),
  );
  api.part('11', sepObj, [0, -0.25, 0]);

  // 12 — élément filtre à gazole (cartouche jaune « CAT », objet de situation) vissé sous la tête du moteur.
  const F = MOT.filtre;
  api.part('12', group(
    lathe([[0, -0.165], [0.04, -0.165], [0.0475, -0.15], [0.0475, -0.015], [0.044, 0], [0, 0]], 'safety', { seg: 28, pos: F }),
    at(S.ring(0.044, 0.03, 0.006, 'darkSteel', { seg: 24 }), [F[0], F[1] - 0.003, F[2]]),
    at(S.nameplate(0.04, 0.07, { material: 'black', ink: 'white' }), [F[0], F[1] - 0.085, F[2] + 0.048]),
  ), [0, -0.3, 0]);

  // 2 — boyau à carburant 5/8 po (aspiration, 12 pi) : réservoir → séparateur → filtre du moteur.
  const tankOut = [asp[0] + xb + I(1.4), yb, asp[2]];
  const sepIn = [sep[0] - 0.09, sep[1] + 0.03, sep[2]], sepOut = [sep[0] + 0.09, sep[1] + 0.03, sep[2]];
  const engIn = [MOT.fuelIn[0], MOT.fuelIn[1], MOT.fuelIn[2] - 0.008]; // (enfilé sur l'embout cannelé du moteur)
  const r2 = I(0.45);
  // (boyaux enfilés sur des embouts cannelés et serrés par les colliers 6 et 7)
  let rang = 0;
  const tuyau = (pts, r) => gaine(assouplir(pts, r, { tete: 2.4 * r, courbure: 6, cle: `P033 ${++rang}` }), r, 'hose', { radial: 12 });
  api.part('2', group(
    tuyau([tankOut, [tankOut[0] + 0.04, tankOut[1], tankOut[2] - 0.035], [tankOut[0] + 0.065, tankOut[1] - 0.004, 0.5], [sepIn[0] - 0.1, sepIn[1], 0.49], [sepIn[0] - 0.04, sepIn[1], sepIn[2]], sepIn], r2), // (contourne le bout arrière du flanc du capot moteur)
    tuyau([sepOut, [sepOut[0] + 0.07, sepOut[1], sepOut[2]], [-1.95, 1.42, 0.42], [-1.89, 1.52, 0.36], [engIn[0], engIn[1], engIn[2] + 0.05], engIn], r2),
  ), [0, 0.1, 0.15]);

  // 7 — colliers 5/8 po HS-10 (×4) aux bouts du boyau d'aspiration.
  const collier = (D, p, dir) => oriente(wormClamp(S, D), p, dir);
  const D2 = 2 * r2 + 0.003;
  api.part('7', collier(D2, [tankOut[0] - 0.012, tankOut[1], tankOut[2]], [1, 0, 0]), [0.05, 0.12, 0]);
  api.part('7', collier(D2, [sepIn[0] - 0.012, sepIn[1], sepIn[2]], [1, 0, 0]), [-0.05, 0.12, 0]);
  api.part('7', collier(D2, [sepOut[0] + 0.012, sepOut[1], sepOut[2]], [1, 0, 0]), [0.05, 0.12, 0]);
  api.part('7', collier(D2, [engIn[0], engIn[1], engIn[2] + 0.014], [0, 0, 1]), [0, 0.12, 0.06]);

  // 5 — boyau de retour 3/4 po (96 po) : culasse → raccord cannelé du réservoir (à l'extérieur de l'alternateur P067) ;
  //     6 — colliers (×2) aux deux bouts.
  const r5 = I(0.5);
  const engRet = MOT.fuelRet, tankRet = [ret[0] + xb + I(1.3), yb, ret[2]];
  api.part('5', tuyau([[engRet[0], engRet[1], engRet[2] + 0.02], [engRet[0], engRet[1] + 0.03, engRet[2] + 0.12], [-2.2, 1.7, 0.375],
    [-2.42, 1.53, 0.41], [tankRet[0] + 0.12, tankRet[1] + 0.04, tankRet[2]], tankRet], r5), [0, 0.15, 0.15]);
  // Embout de retour sur la culasse (fait partie du moteur) : le collier serre le boyau sur lui.
  const D5 = 2 * r5 + 0.003;
  api.part('6', collier(D5, [engRet[0], engRet[1] + 0.012, engRet[2] + 0.06], [0, 0.3, 1]), [0, 0.15, 0.05]);
  api.part('6', collier(D5, [tankRet[0] - 0.01, tankRet[1], tankRet[2]], [1, 0, 0]), [0.05, 0.15, 0]);

  return { view: { dir: [0.6, 0.6, 1.0] } };
}
