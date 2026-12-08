// P059 — Siège de l'opérateur 628-4040 (manuel 2011076, pages 34 et 35).
// Montage posé sur le porteur : repère du porteur (origine au sol sous l'axe d'articulation, x vers l'avant,
// z vers la droite). Place et orientation du repère 4 de P028 : socle centré en x = -3,18, z = 0,42 sur le
// plancher de la cabine (AR.cab.sol), l'opérateur assis de côté regarde vers -z (vers la console), dos à la
// paroi droite.
// Socle 625-2089 : tôle pliée en oméga (dessus 0,40 × 0,36 m, hauteur 0,25 m, semelles boulonnées au
// plancher) — estimé d'après la vue de la page 34 et la photo de la cabine ; quatre vis HHCS 5/16-18 × 1 po
// (dessous du dessus du socle → glissières du siège) et quatre vis au plancher avec rondelles trempées et
// écrous freinés 5/16 (désignations de la liste). Siège 1013808 : sous-assemblage P061.
// Hors tout ≈ 0,66 (x) × 1,35 (y, du dessous du plancher au haut de la rallonge) × 0,71 (z) m (repère du porteur).
import { AR } from './P028.js';
import { inch } from '../dim.js';
import { bent, M } from '../outils.js';
import { sousOu } from '../outils.js';

const HS = 0.25; // hauteur du socle (dessus de la tôle)
const T = inch(0.1875); // tôle de 3/16 po
const D = inch(0.3125); // vis 5/16 po
const PLANCHER = inch(0.375); // tôle du plancher (larmée 3/8 po, estimée)

/**
 * Installation d'un siège (opérateur ou passager) : socle, visserie, siège P061.
 * refs : { socle, vis, rondelle, siege, ecrou } ; pos, ry : place du centre du socle au plancher et rotation
 * autour de y (le siège regarde vers +x de son repère avant rotation).
 */
export function installationSiege(api, refs, pos, ry) {
  const { S } = api;
  const { at, group, box } = S;
  const c = Math.cos(ry), s = Math.sin(ry);
  const pose = (obj) => at(group(obj), pos, [0, ry, 0]);
  const ecl = ([x, y, z]) => [x * c + z * s, y, -x * s + z * c];

  // 1 — socle soudé : oméga plié (semelles, flancs, dessus), raidisseurs avant et arrière, trous des vis.
  {
    const zf = 0.235, zw = 0.18;
    const ligne = [[-zf, T / 2], [-zw, T / 2], [-zw, HS - T / 2], [zw, HS - T / 2], [zw, T / 2], [zf, T / 2]];
    const omega = bent(api, ligne, T, 0.4, 'red');
    const g = group(at(omega, [0, 0, 0], [0, -Math.PI / 2, 0]));
    // Tôles de fermeture avant et arrière, ouvertes en bas (passage du balai).
    for (const x of [0.2 - T / 2, -0.2 + T / 2]) {
      g.add(box(T, HS - 0.06 - T, 2 * zw - 2 * T, 'red', { pos: [x, 0.06 + (HS - 0.06 - T) / 2, 0] }));
    }
    // Trous des vis (dessus et semelles) : pastilles sombres.
    const trous = [];
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      trous.push(at(S.cyl(D * 0.55, 0.0006, 'blackOxide', { seg: 12 }), [sx * 0.16, HS + 0.0003, sz * 0.14]));
    }
    g.add(S.merged(trous, 'blackOxide'));
    api.part(refs.socle, pose(g), ecl([0, 0.05, 0.35]));
  }

  // 5 (opérateur) / 4 (passager) — siège à suspension 1013808 posé sur le socle.
  const siege = sousOu(api, 'P061', () => group(
    box(0.4, 0.17, 0.4, 'black', { pos: [0, 0.085, 0] }),
    box(0.47, 0.1, 0.5, 'plastic', { r: 0.035, pos: [0.01, 0.23, 0] }),
    at(box(0.08, 0.6, 0.47, 'plastic', { r: 0.035 }), [-0.25, 0.55, 0], [0, 0, 0.17]),
  ));
  api.part(refs.siege, pose(at(group(siege), [0, HS, 0])), ecl([0, 0.55, 0]));

  // 2 / 3 / 6 — visserie : quatre vis du dessus (tête sous la tôle, vers les glissières), quatre vis au plancher.
  const ep = Math.max(D * 0.16, 0.0012); // épaisseur des rondelles (bibliothèque)
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    // Dessus du socle : rondelle puis vis vissée par-dessous dans la glissière.
    const p = [sx * 0.16, HS - T, sz * 0.14];
    api.part(refs.rondelle, pose(at(S.washer(D * 1.05, D * 0.54, ep, 'zinc'), [p[0], p[1] - ep / 2, p[2]])), ecl([0, -0.1, 0]));
    api.part(refs.vis, pose(at(S.bolt(D, inch(1), 'zinc'), [p[0], p[1] - ep, p[2]], [Math.PI, 0, 0])), ecl([0, -0.16, 0]));
    // Semelles : vis tête en haut, rondelle sous la tête, écrou freiné sous la tôle du plancher.
    const q = [sx * 0.13, T, sz * 0.21];
    api.part(refs.rondelle, pose(at(S.washer(D * 1.05, D * 0.54, ep, 'zinc'), [q[0], q[1] + ep / 2, q[2]])), ecl([0, 0.12, sz * 0.05]));
    api.part(refs.vis, pose(at(S.bolt(D, inch(1), 'zinc'), [q[0], q[1] + ep, q[2]])), ecl([0, 0.2, sz * 0.05]));
    const hn = D * 0.9;
    api.part(refs.ecrou, pose(group(
      S.nut(inch(0.5), hn * 0.7, 'zinc', { pos: [q[0], -PLANCHER - hn * 0.35, q[2]] }),
      S.at(S.cyl(inch(0.22), hn * 0.3, M.noirMat, { seg: 16 }), [q[0], -PLANCHER - hn * 0.85, q[2]]),
    )), ecl([0, -0.12, sz * 0.05]));
  }
}

export default function P059(api) {
  const { cab } = AR;
  installationSiege(api, { socle: '1', vis: '2', rondelle: '3', siege: '5', ecrou: '6' }, [-3.18, cab.sol, 0.42], Math.PI / 2);
  return { view: { dir: [-1, 0.8, 1.2] } };
}
