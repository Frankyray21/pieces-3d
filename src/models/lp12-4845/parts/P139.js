// P139 — Système de filtration portatif 628-3877 « Portable Filtration System Installation » (manuel 2011076,
// pages 114 et 115) : ligne 111 de la tuyauterie 628-2443 (P117).
// Montage posé sur le porteur : REPÈRE DU PORTEUR (dim.js : origine au sol sous l'axe d'articulation, x vers l'avant,
// y vers le haut, z vers la droite) ; P117 l'insère à l'identité.
// Place (vue d'ensemble et détail A du dessin, photo ph26) : sur la tablette du garde-boue GAUCHE (y = 1,49), sous le
// tube d'admission d'air (P225) qui passe au-dessus et en dedans : groupe de filtration 1013413 (2) couché selon x,
// moteur électrique noir vers l'avant, bloc de pompe en fonte d'alu et cuve de filtre debout à l'arrière ; support
// 628-3865 (1) boulonné sur la tablette par deux vis 3/8 (4), rondelles (5) dessus et dessous, écrous Nylstop (6) ;
// collier à tourillon (7 du dessin : 3) autour du moteur, sur la selle du support.
// Le groupe 1013413 comprend aussi (photo ph26) le boyau d'aspiration et la lance rigide de remplissage, rangée
// debout dans son godet (P141), et le boyau de refoulement terminé par un coupleur, branché sur le coupleur de
// remplissage de la tôle de traversée de P117 (schéma 628-2441 : « oil fill unit », « rigid wand for filling from
// a barrel »).
// Cotes : vis 3/8-16 × 1-1/4 (liste), tablette 1/4 po (P047) ; moteur Ø 90 × 200 mm, bloc 90 mm, cuve Ø 84 × 140 mm,
// support 160 × 120 mm : estimés à l'échelle du détail A (rapportée au tube d'admission de 4 po) et à la photo ;
// boyaux -12 (aspiration) et -8 (refoulement) estimés. Hors tout ≈ 1,7 × 1,2 × 0,2 m (boyaux et lance compris) ;
// groupe seul ≈ 0,33 × 0,26 × 0,12 m (x de −1,66 à −1,33).
import * as THREE from 'three';
import { AR } from './P028.js';
import { LANCE, ATTACHE_TABLETTE } from './P141.js';
import { COUPLEUR_REMPLISSAGE } from './P117.js';
import { flexible } from '../cassette/souple.js';
import { tBoltClamp, bolt as vis, nut as ecrou, washer as rondelle, washerT } from '../../du311-std/parts/_engine.js';

/** Groupe de filtration : axe du moteur (selon x) et bloc de pompe. */
export const FILTRATION = { z: -0.89, y: 1.561, xb: [-1.645, -1.555], xm: [-1.555, -1.355] };

export default function P139(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, extrude, merged } = S;
  const ys = AR.aile.haut; // dessus de la tablette
  const tt = 0.00635; // tablette 1/4 po
  const { z: z0, y: yc, xb, xm } = FILTRATION;
  const xs = -1.43; // milieu du support (selle et collier)

  // 1 — support 628-3865 : semelle à patte en pointe (deux trous en diagonale), selle en V sous le moteur.
  const trous = [[-1.497, -0.935], [-1.363, -0.845]];
  {
    const g = group();
    const sem = [[-1.51, -0.95], [-1.352, -0.95], [-1.352, -0.83], [-1.385, -0.83], [-1.385, -0.826], [-1.51, -0.826]];
    const pts = [[-0.08, -0.06], [0.078, -0.06], [0.078, 0.06], [-0.08, 0.06], [-0.095, 0.0], [-0.08, -0.06]].map(([u, v]) => [u, v]);
    g.add(at(extrude(pts.slice(0, 5), 0.006, 'red', { holes: trous.map(([x, z]) => [x - xs, z - z0, 0.0055]), bevel: 0.001 }), [xs, ys + 0.003, z0], [Math.PI / 2, 0, 0]));
    void sem;
    // Selle : deux joues en V soudées, appui du moteur.
    const yS = yc - 0.045; // génératrice basse du moteur
    for (const s of [-1, 1]) g.add(at(box(0.06, 0.006, 0.04, 'red', { r: 0.001 }), [xs, (ys + 0.006 + yS) / 2 + 0.004, z0 + s * 0.022], [s * 0.6, 0, 0]));
    g.add(box(0.06, yS - ys - 0.008, 0.012, 'red', { pos: [xs, (ys + 0.006 + yS) / 2 - 0.004, z0] }));
    api.part('1', g, [0, -0.12, -0.15]);
  }
  // 4, 5, 6 — vis 3/8 × 1-1/4 (×2), rondelles trempées (×4, sous la tête et sous la tablette), écrous Nylstop (×2).
  for (const [x, z] of trous) {
    const wt = washerT(0.375);
    const y1 = ys + 0.006; // dessus de la semelle
    api.part('5', at(rondelle(S, 0.375), [x, y1, z]), [0, 0.15, 0]);
    api.part('4', at(vis(S, 0.375, 1.25), [x, y1 + wt, z]), [0, 0.28, 0]);
    api.part('5', at(rondelle(S, 0.375), [x, ys - tt, z], [Math.PI, 0, 0]), [0, -0.12, 0]);
    api.part('6', at(ecrou(S, 0.375, { nylon: true }), [x, ys - tt - wt, z], [Math.PI, 0, 0]), [0, -0.2, 0]);
  }

  // 2 — groupe de filtration portatif 1013413 : moteur, bloc de pompe, cuve de filtre, boyaux, lance.
  {
    const g = group();
    // Moteur à courant continu : carcasse noire, flasques, borne rouge et capuchon sur le dessus.
    const L = xm[1] - xm[0];
    g.add(at(lathe([[0, 0], [0.04, 0], [0.045, 0.006], [0.045, L - 0.03], [0.042, L - 0.02], [0.03, L], [0, L]], 'black', { axis: 'x', seg: 24 }), [xm[0], yc, z0]));
    g.add(at(S.ring(0.0465, 0.04, 0.012, 'darkSteel', { axis: 'x', seg: 24 }), [xm[0] + 0.012, yc, z0]));
    g.add(at(cyl(0.012, 0.012, 'darkSteel', { axis: 'x', seg: 16 }), [xm[1] + 0.004, yc, z0]));
    for (const [u, v] of [[0, 1], [0, -1], [1, 0], [-1, 0]]) g.add(at(cyl(0.003, L - 0.01, 'zinc', { axis: 'x', seg: 8 }), [xm[0] + L / 2, yc + u * 0.04, z0 + v * 0.04]));
    g.add(box(0.05, 0.022, 0.036, 'black', { r: 0.004, pos: [xm[0] + 0.07, yc + 0.052, z0] }));
    g.add(at(cyl(0.008, 0.018, 'red', { axis: 'y', seg: 14 }), [xm[0] + 0.06, yc + 0.07, z0 + 0.006]));
    g.add(at(cyl(0.005, 0.014, 'zinc', { axis: 'y', seg: 10 }), [xm[0] + 0.085, yc + 0.07, z0 - 0.008]));
    g.add(S.cable([[xm[0] + 0.06, yc + 0.078, z0 + 0.006], [xm[0] + 0.03, yc + 0.11, z0 + 0.03], [xm[0] + 0.12, yc + 0.03, z0 + 0.06], [xm[0] + 0.2, ys + 0.02, z0 + 0.07]], 0.004, { material: 'red' }));
    // Bloc de pompe (fonte d'alu) à pieds sur la tablette, carter d'engrenages côté moteur.
    const xc = (xb[0] + xb[1]) / 2;
    g.add(box(xb[1] - xb[0], 0.09, 0.09, 'castAlu', { r: 0.008, pos: [xc, yc, z0] }));
    g.add(at(cyl(0.04, 0.012, 'castAlu', { axis: 'x', seg: 28 }), [xb[1] + 0.004, yc, z0]));
    for (const s of [-1, 1]) g.add(box(0.07, yc - 0.045 - ys, 0.014, 'castAlu', { pos: [xc, (ys + yc - 0.045) / 2, z0 + s * 0.035] }));
    for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) g.add(at(cyl(0.0045, 0.005, 'zinc', { axis: 'x', seg: 10 }), [xb[0] - 0.002, yc + u * 0.032, z0 + v * 0.032]));
    // Cuve de filtre debout sur le bloc : tête, bol, six-pans de vidange en haut, indicateur.
    const yF = yc + 0.045;
    g.add(at(lathe([[0, 0], [0.044, 0], [0.044, 0.02], [0.042, 0.022], [0.042, 0.13], [0.036, 0.14], [0, 0.14]], 'castAlu', { seg: 24 }), [xc, yF, z0]));
    g.add(at(S.ring(0.045, 0.042, 0.006, 'castAlu', { seg: 32 }), [xc, yF + 0.024, z0]));
    g.add(at(S.nut(0.022, 0.01, 'castAlu'), [xc, yF + 0.14, z0]));
    g.add(at(cyl(0.007, 0.014, 'green', { axis: 'z', seg: 12 }), [xc + 0.02, yF + 0.012, z0 + 0.046]));
    // Orifices : aspiration à l'arrière du bloc (raccord coudé vers le bas), refoulement sur le flanc intérieur.
    const asp = [xb[0] - 0.026, yc - 0.012, z0];
    g.add(at(cyl(0.012, 0.024, 'zinc', { axis: 'x', seg: 6 }), [xb[0] - 0.012, yc - 0.012, z0]));
    g.add(at(box(0.026, 0.026, 0.026, 'zinc', { r: 0.004 }), asp));
    const ref = [xc + 0.02, yc - 0.02, z0 + 0.045];
    g.add(at(cyl(0.01, 0.022, 'zinc', { axis: 'z', seg: 6 }), [ref[0], ref[1], ref[2] + 0.011]));
    // Boyau d'aspiration (-12) : du bloc, le long du bord de la tablette (posé dessus, sans la traverser), sous l'attache, jusqu'au haut de la lance.
    const ra = 0.016;
    const { x: xl, z: zl, y0: yl0, y1: yl1, r: rl } = LANCE;
    const T = ATTACHE_TABLETTE;
    const haut = [xl + 0.013, yl1 + 0.033, zl]; // sortie du coude en haut de la lance (vers le groupe)
    g.add(flexible(S, [[asp[0], asp[1] - 0.013, asp[2]], [asp[0], asp[1] - 0.05, asp[2]], [asp[0] - 0.12, ys + ra + 0.006, T.z], [-2.0, ys + ra + 0.006, T.z],
      [-2.25, ys + ra + 0.006, T.z], [T.x, Math.max(T.y, ys + ra + 0.004), T.z], [T.x - 0.1, ys + 0.09, T.z - 0.02], [xl + 0.1, haut[1] - 0.02, zl], haut], ra, { cle: 'P139 aspiration' }));
    // Lance rigide : tube debout dans le godet, coude en haut, crépine en bas.
    g.add(S.rod([xl, yl0, zl], [xl, yl1, zl], rl, 'zinc', 20));
    g.add(at(lathe([[0, 0], [rl + 0.004, 0], [rl + 0.004, 0.03], [rl, 0.034], [0, 0.034]], 'zinc', { seg: 16 }), [xl, yl0 - 0.002, zl]));
    g.add(at(S.nut(0.03, 0.02, 'zinc'), [xl, yl1, zl]));
    g.add(at(box(0.026, 0.026, 0.026, 'zinc', { r: 0.004 }), [xl, yl1 + 0.033, zl]));
    // Boyau de refoulement (-8) : du flanc du bloc vers l'avant, par-dessus le bout de la tablette, au coupleur.
    const C = COUPLEUR_REMPLISSAGE; // bout du coupleur mâle du boyau, enfiché dans le coupleur de la tôle
    const rr = 0.011;
    // (il quitte la tablette assez tôt pour arriver d'aplomb dans le coupleur, par une courbe de neuf centimètres)
    g.add(flexible(S, [[ref[0], ref[1], ref[2] + 0.022], [ref[0], ref[1], ref[2] + 0.06], [ref[0] + 0.1, ys + rr + 0.008, ref[2] + 0.05], [-1.36, ys + rr + 0.006, -0.825], [-1.2, ys + 0.08, -0.81],
      [C[0] - 0.09, C[1] + 0.2, C[2]], [C[0], C[1] + 0.15, C[2]], [C[0], C[1] + 0.064, C[2]]], rr, { cle: 'P139 refoulement' }));
    // Coupleur mâle à face plane au bout du boyau (dans le coupleur de remplissage de P117).
    g.add(at(lathe([[0, 0], [0.011, 0], [0.011, 0.02], [0.016, 0.024], [0.016, 0.05], [0.013, 0.055], [0, 0.055]], 'steel', { seg: 18 }), [C[0], C[1] + 0.012, C[2]]));
    g.add(at(S.nut(0.026, 0.012, 'steel'), [C[0], C[1] + 0.058, C[2]]));
    api.part('2', g, [0, 0.3, 0], { labelAt: [xc, yc + 0.09, z0] });
  }

  // 3 — collier à tourillon autour du moteur, sur la selle.
  {
    const c = tBoltClamp(S, 0.092, { w: 0.022, mat: 'zinc' });
    const h = new THREE.Group();
    h.add(c);
    h.rotation.z = Math.PI / 2;
    h.rotation.x = Math.PI / 2; // tourillon vers le haut
    api.part('3', at(group(h), [xs, yc, z0]), [0, 0.2, -0.05]);
  }
  return { view: { dir: [0.9, 0.7, -1.2] } };
}
