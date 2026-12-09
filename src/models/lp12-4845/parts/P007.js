// P007 — Bras de positionnement GA038 (manuel DR Fab GA035, rév. B, page 4/10).
// Repère : celui de P004 (bras GA035) : cotes écrites dans le repère de la machine puis décalées de
// O = [-BRAS.x, -BRAS.y, 0] ; x vers l'avant, y vers le haut, z vers la droite. P004 l'insère sans transformation :
// api.part('2', api.sub('P007'), éclaté).
// Hors tout (repère machine) : x 3,10 à 5,26 m, y 1,22 à 2,03 m, z −0,45 à −0,17 m (plan du bras ZB = −0,31 m).
// Composition : bras coudé mécano-soudé (ensemble GA038 lui-même, sans ligne) : deux flasques de 20 mm
// prolongés à l'arrière par les oreilles du vérin d'inclinaison, semelles dessus et dessous, moyeux des axes
// A (pivot sur la tour) et C (support IMO), trous d'allègement, butée avant, cales et patte ; bagues des axes
// A et C (2), entretoises de pivot entre le bras et les flasques de la tour (3), bagues du fond du vérin
// d'inclinaison (1) et axe (6) à plaque d'encoche ; axe de la tige du vérin de levée (7) dans ses bagues (4),
// retenu de l'autre côté par la plaque chapeau (5) et deux vis 1/2 (9 à 11) ; graisseurs des moyeux (8).
// Cotes : contour, axes A et C et œil du vérin de levée repris de P004 (profil gauche des photos) ; axes de 3 po
// (GP0342 = bague de l'axe GP0345 de 3 po), visserie d'après les désignations ; diamètres des autres axes, bagues,
// oreilles et trous d'allègement estimés d'après l'échelle du dessin.
import { inch, BRAS } from '../dim.js';
import { GA, SEL } from './P004.js';
import { tole, arc, decal } from '../outils.js';
import { bague, axe, graisseur, pile, poser, RP, RF } from './P006.js';

export default function P007(api) {
  const { S } = api;
  const { at, group, box, ring } = S;
  const { ZB, A, C, TL } = GA;
  const O = [-BRAS.x, -BRAS.y, 0];
  const L = (o) => at(group(o), O);
  const part = (ref, o, ex, opt) => api.part(ref, L(o), ex, opt);
  const M = [3.62, 1.47];                 // œil de tige du vérin de levée (P004, repère 13)
  const d = 0.11, zf = 0.05, ef = 0.02;   // rayon des bouts, plans des flasques (ZB ± zf), épaisseur
  const zo = zf + ef / 2;
  const r3 = inch(1.5), rM = inch(0.875), rT = inch(0.75);

  // ---------------------------------------------------------------- bras mécano-soudé (GA038, sans ligne)
  {
    const g = group();
    const contour = [
      ...arc(A[0], A[1], d, (240.3 * Math.PI) / 180, (150 * Math.PI) / 180, 8),
      [TL[0] - 0.05, TL[1] - 0.06], ...arc(TL[0], TL[1], 0.05, Math.PI, 0, 10), [TL[0] + 0.05, 1.9], [3.36, 1.801],
      [3.889, 1.5], [C[0], 1.5], ...arc(C[0], C[1], d, Math.PI / 2, -Math.PI / 2, 12),
      [3.831, 1.28], [3.156, 1.664],
    ];
    const jours = [[A[0], A[1], 0.046], [C[0], C[1], 0.046], [TL[0], TL[1], 0.026], [M[0], M[1], inch(1.25)],
      [3.45, 1.62, 0.035], [3.8, 1.42, 0.033], [3.98, 1.39, 0.04], [4.12, 1.39, 0.04], [4.26, 1.39, 0.04],
      [4.42, 1.39, 0.04], [4.75, 1.39, 0.04]];
    for (const s of [-1, 1]) {
      const z = ZB + s * zf;
      g.add(at(tole(api, contour, ef, 'red', jours), [0, 0, z]));
      // Bossages extérieurs de l'œil du vérin et des oreilles ; ergots des plaques d'encoche.
      g.add(at(ring(0.05, inch(1.25), 0.01, 'red', { axis: 'z', seg: 32 }), [M[0], M[1], z + s * (ef / 2 + 0.005)]));
      g.add(at(ring(0.045, 0.026, 0.012, 'red', { axis: 'z', seg: 28 }), [TL[0], TL[1], z + s * (ef / 2 + 0.006)]));
    }
    g.add(at(S.cyl(0.006, 0.012, 'steel', { axis: 'z' }), [TL[0] - 0.005, TL[1] - 0.075, ZB - zo - 0.018]));
    g.add(at(S.cyl(0.006, 0.012, 'steel', { axis: 'z' }), [M[0] + 0.03, M[1] - 0.05, ZB + zo + 0.016]));
    // Semelles entre les deux flasques (dessus et dessous), cordons de soudure.
    const semelle = (a, b) => {
      g.add(at(box(Math.hypot(b[0] - a[0], b[1] - a[1]), 0.014, 2 * zf - ef, 'red'), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, ZB], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]));
      for (const s of [-1, 1]) g.add(S.weld([[a[0], a[1], ZB + s * (zf - ef / 2 - 0.003)], [b[0], b[1], ZB + s * (zf - ef / 2 - 0.003)]], 0.005, 'red'));
    };
    semelle([3.3, 1.835 - 0.007], [3.889, 1.5 - 0.007]); semelle([3.889, 1.5 - 0.007], [C[0] - 0.09, 1.5 - 0.007]);
    semelle([3.2, 1.64 + 0.007], [3.831, 1.28 + 0.007]); semelle([3.831, 1.28 + 0.007], [C[0] - 0.09, 1.28 + 0.007]);
    // Moyeux traversants des axes A et C, nervures du moyeu avant.
    for (const Q of [A, C]) g.add(at(ring(0.07, 0.046, 0.13, 'red', { axis: 'z', seg: 40 }), [Q[0], Q[1], ZB]));
    for (const a of [2.3, 2.9, 3.5, 4.1]) g.add(at(box(0.035, 0.012, 2 * zf - ef, 'red'), [C[0] + Math.cos(a) * 0.087, C[1] + Math.sin(a) * 0.087, ZB], [0, 0, a]));
    // Butée avant sur le dessus (traverse à deux montants), cales coniques sur les flancs, patte dessous.
    g.add(box(0.05, 0.035, 2 * zo + 0.02, 'red', { r: 0.003, pos: [C[0] - 0.18, 1.525, ZB] }));
    for (const s of [-1, 1]) {
      g.add(box(0.05, 0.05, 0.012, 'red', { pos: [C[0] - 0.18, 1.53, ZB + s * (zo + 0.004)] }));
      g.add(at(box(0.05, 0.06, 0.02, 'red', { r: 0.003 }), [C[0] - 0.22, 1.32, ZB + s * (zo + 0.01)], [0, 0, 0.12]));
    }
    g.add(box(0.06, 0.05, 0.02, 'red', { pos: [C[0] - 0.45, 1.248, ZB] }));
    // Platine du sélecteur (repère 15 de P004) contre le flasque gauche.
    g.add(box(0.09, 0.09, 0.004, 'red', { pos: [SEL.c[0], SEL.c[1], ZB - zo - 0.002] }));
    // Étiquette du sélecteur « STINGER CYLINDER / MAST EXTENSION » (photos).
    g.add(at(decal(api, 'stinger', 0.1), [C[0] - 0.21, 1.39, ZB - zo - 0.0015], [0, Math.PI, 0]));
    api.add(L(g));
  }

  // ---------------------------------------------------------------- 2 — bagues des axes A et C, 3 — entretoises de pivot
  for (const Q of [A, C]) for (const s of [-1, 1]) part('2', bague(api, 0.046, r3, 0.045, [Q[0], Q[1], ZB + s * 0.0425], 'z'), [0, 0, s * 0.3]);
  for (const s of [-1, 1]) part('3', bague(api, 0.06, r3, 0.078, [A[0], A[1], ZB + s * 0.105], 'z'), [0, 0.12, s * 0.42]);

  // ---------------------------------------------------------------- 8 — graisseurs des moyeux
  part('8', graisseur(api, [A[0] - 0.03, A[1] + 0.064, ZB], 'y'), [0, 0.25, 0]);
  part('8', graisseur(api, [C[0], C[1] - 0.07, ZB], '-y'), [0, -0.25, 0]);

  // ---------------------------------------------------------------- 1 — bagues du fond du vérin d'inclinaison, 6 — axe
  for (const s of [-1, 1]) part('1', bague(api, 0.026, rT, 0.032, [TL[0], TL[1], ZB + s * (zf + 0.006)], 'z'), [0, 0.1, s * 0.22]);
  part('6', at(axe(api, rT, 2 * zo + 0.026, [0, 0, 0], 'z', { tete: { R: 0.026, e: 0.04 } }), [TL[0], TL[1], ZB - 0.007], [0, 0, -Math.PI / 2]), [0, 0.15, -0.45]);

  // ---------------------------------------------------------------- 4 — bagues de l'œil du vérin de levée, 7 — axe de tige
  for (const s of [-1, 1]) part('4', bague(api, inch(1.25), rM, ef, [M[0], M[1], ZB + s * zf], 'z'), [0, -0.1, s * 0.22]);
  part('7', at(axe(api, rM, 2 * zo + 0.03, [0, 0, 0], 'z', { tete: { R: 0.032, e: 0.045 } }), [M[0], M[1], ZB + 0.009], [0, Math.PI, -0.6]), [0, -0.15, 0.5]);

  // ---------------------------------------------------------------- 5 — plaque chapeau côté gauche, 9 à 11 — vis 1/2
  {
    const z0 = ZB - zo - 0.01;
    const pts = [];
    for (let k = 0; k <= 12; k++) { const a = -Math.PI / 2 + (k / 12) * Math.PI; pts.push([0.055 + Math.cos(a) * 0.022, Math.sin(a) * 0.022]); }
    for (let k = 0; k <= 12; k++) { const a = Math.PI / 2 + (k / 12) * Math.PI; pts.push([-0.055 + Math.cos(a) * 0.022, Math.sin(a) * 0.022]); }
    const g = group(
      at(S.extrude(pts, 0.01, 'red', { holes: [[0.055, 0, 0.0075], [-0.055, 0, 0.0075]], bevel: 0.001 }), [0, 0, -0.005]),
      ring(rM + 0.006, rM - 0.004, 0.012, 'red', { axis: 'z', pos: [0, 0, 0.006] }),
    );
    const a = 0.25;
    part('5', at(g, [M[0], M[1], z0], [0, 0, a]), [0, -0.1, -0.4]);
    for (const s of [-1, 1]) {
      const p = [M[0] + s * 0.055 * Math.cos(a), M[1] + s * 0.055 * Math.sin(a), z0 - 0.01];
      const pl = pile(api, p, '-z', { fw: RP.n5, lw: RF[5], d: 0.5, len: 1, mat: 'brass', bride: true });
      poser(api, { fw: '9', lw: '10', tete: '11' }, { fw: L(pl.fw), lw: L(pl.lw), tete: L(pl.tete) }, '-z', 0.2);
    }
  }

  return { view: { dir: [-0.5, 0.4, -1] } };
}
