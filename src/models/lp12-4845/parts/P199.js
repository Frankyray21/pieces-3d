// P199 — Goupille de verrouillage d'articulation LP12 626-0516 (manuel 2011076, pages 174 et 175).
// Montage posé sur le porteur : repère du porteur (origine au sol sous l'axe d'articulation, x vers l'avant,
// z vers la droite). Configuration de roulage (« TRAM CONFIGURATION », détail A) : la goupille est rangée
// debout dans les pattes de rangement de la face avant du caisson avant droit (réservoir 628-3848), retenue par une
// goupille d'arrêt (2) sous la patte basse ; la seconde goupille d'arrêt reste dans son trou de l'oreille
// haute de l'embase du cadre avant, à côté du trou de verrouillage (détail A). En configuration verrouillée,
// la goupille traverse l'embase du cadre avant et le cadre motorisé près de l'axe d'articulation.
// Côté : les vues en plan des pages 174 et 188 sont des vues de dessus (x vers la droite, z vers le bas : le
// caisson des batteries, à gauche sur ph26, y est en haut ; le réservoir hydraulique à bouchon de remplissage et
// trappe ronde, à droite sur ph04, en bas) : rangement côté DROIT, z ≈ +0,56 m, devant le caisson (x ≈ -0,33 m).
// Cotes estimées (aucune n'est imprimée) : goupille Ø 1-1/4 po × 28 po, poignée en T Ø 3/4 po × 6 po, trou
// d'arrêt Ø 7/16 po ; goupilles d'arrêt à anneau Ø 3/8 po × 2-1/2 po.
// Les pattes de rangement (cadre motorisé, repère 1 de P028) sont dessinées pour situer la goupille (sans repère).
// Hors tout ≈ 0,51 (x) × 0,73 (y, de 0,62 à 1,35 m) × 0,51 (z) m.
import * as THREE from 'three';
import { RAIL, inch } from '../dim.js';
import { AR, DXR } from './P028.js';

const I = inch;
export const RANGEMENT = { x: AR.caisson.x1 + 0.05, z: 0.56, y0: 0.62, L: I(28) };

/** Goupille d'arrêt à anneau (626-2197) le long de +x local : tige, tête, anneau de verrouillage ressort. */
function arret(api) {
  const { S } = api;
  const r = I(0.1875), L = I(2.5);
  return S.group(
    S.lathe([[0, 0], [r * 0.7, 0], [r, I(0.06)], [r, L - I(0.12)], [r * 1.5, L - I(0.12)], [r * 1.5, L], [0, L]], 'zinc', { axis: 'x', seg: 16 }),
    S.at(S.torus(I(0.6), I(0.05), 'zinc', { axis: 'z' }), [L - I(0.6), -I(0.6), 0]),
  );
}

export default function P199(api) {
  const { S } = api;
  const { at, group, lathe, box, cyl } = S;
  const { x: X, z: Z, y0: Y0, L } = RANGEMENT;
  const r = I(0.625);

  // Pattes de rangement soudées sur la face avant du caisson (situation, sans repère).
  {
    const g = group();
    for (const y of [Y0 + 0.12, Y0 + L - 0.1]) {
      g.add(S.plate(0.09, 0.07, I(0.375), 'red', { holes: [[0.02, 0, I(0.7)]], r: 0.01 }));
      g.children[g.children.length - 1].position.set(X - 0.02, y, Z);
    }
    api.add(g);
  }

  // 1 — goupille de verrouillage soudée : tige à bout chanfreiné, trou d'arrêt, poignée en T soudée en haut.
  {
    const yb = Y0 + 0.07; // trou d'arrêt, sous la patte basse
    const prof = [[0, 0], [r - I(0.12), 0], [r, I(0.12)], [r, L], [0, L]];
    const g = group(
      lathe(prof, 'steel', { seg: 32 }),
      at(cyl(I(0.22), 2 * r + 0.001, 'blackOxide', { axis: 'z', seg: 12 }), [0, yb - Y0, 0]),
      at(cyl(I(0.375), I(6), 'red', { axis: 'x', seg: 20 }), [0, L + I(0.375), 0]),
      S.weldRing(r + 0.002, 0.005, 'red', { axis: 'y', pos: [0, L - 0.003, 0] }),
      at(cyl(r + I(0.06), I(0.3), 'red', { seg: 32 }), [0, L - I(0.15), 0]),
    );
    api.part('1', at(g, [X, Y0, Z]), [0.25, 0.35, 0], { labelAt: [0, L / 2, 0] });
  }

  // 2 — goupilles d'arrêt (×2) : sous la patte basse (au travers de la goupille), et dans l'oreille du cadre avant.
  {
    const a1 = at(group(arret(api)), [X, Y0 + 0.07, Z + I(1.25)], [0, Math.PI / 2, 0]);
    api.part('2', a1, [0.15, -0.05, 0.15]);
    const a2 = group(arret(api));
    a2.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 1, 0));
    a2.position.set(I(3) - DXR, RAIL + I(8.6) - I(2.5) + I(0.12), -I(3.5)); // oreille du cadre avant : annule le décalage du corps
    api.part('2', a2, [0, 0.3, 0]);
  }
  return { view: { dir: [1, 0.6, -1.2] } };
}
