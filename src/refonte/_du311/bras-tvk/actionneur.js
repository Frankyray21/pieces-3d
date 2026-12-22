// P080 : vérin rotatif 180° du bras à tiges. Origine : axe du corps, mi-hauteur ; plateau tournant (arbre) vers +Y ; pattes vers −X ;
// bloc de la valve d'équilibrage vers +X, orifices V1 (+Z) et V2 (−Z). Cotes : P072 (415 px/m) ; détails : éclaté de P080.
import { S, G, T, PI, fondre, bague, disque, tourne, tole, rosace, trousC, conge, torique, cannele, visCreuse, bloc, M } from '../outils.js';
import { prise } from '../../_commun/raccords.js';

export const ACT = { R: 0.055, H: 0.206, xPatte: 0.089, zPatte: 0.073, yPatte: 0.067, eP: 0.0245, xBloc: 0.0985, percage: 0.0385 };
export function P080(api, { ensemble: e = false, monte = false } = {}) {
  const n = e ? 28 : 64, R = ACT.R, h = ACT.H / 2, prises = {}, p = (r, o, ecl, k) => api.part(r, fondre(o), ecl, k ? { noLabel: true } : {});
  const c = [e ? tourne([[0, -h + 0.008], [R - 0.0015, -h + 0.008], [R, -h + 0.0095], [R, h - 0.0095], [R - 0.0015, h - 0.008], [0, h - 0.008]], M.noir, 'y', undefined, n) : bague(R, 0.0455, -h + 0.008, h - 0.008, M.noir, 'y', [0, 0, 0], n)];
  // deux pattes transversales : barre percée de deux trous 3/4, reliée au tube
  for (const s of [-1, 1]) {
    const y = s * ACT.yPatte;
    c.push(tole('y', [[-ACT.xPatte, -0.094], [-0.052, -0.094], [-0.052, -0.052], [-0.03, -0.045], [-0.03, 0.045], [-0.052, 0.052], [-0.052, 0.094], [-ACT.xPatte, 0.094]], y, 0.038, M.noir));
    if (!e) for (const z of [-1, 1]) c.push(S.cyl(0.0098, 0.0008, 'black', { axis: 'x', seg: 18, pos: [-0.0517, y, z * ACT.zPatte] }));
  }
  // méplat du bloc et orifices bouchonnés du corps
  c.push(bloc(R - 0.012, R + 0.003, -0.062, 0.062, -0.024, 0.024, M.noir, e ? 0 : 0.003));
  p('1', c, [0, 0, 0]);
  [[1, 0.03], [1, -0.03]].forEach(([s, y], i) => p(i ? '8' : '7', [bague(0.0115, 0.004, 0, 0.003, 'steel', 'z', [0, y, -R - 0.002], e ? 12 : 24), T(S.nut(0.0125, 0.006, 'zinc', { axis: 'z' }), [0, y, -R - 0.003])], [0, 0, -0.09]));
  // arbre et plateau : huit trous taraudés 3/8, trou central, deux goupilles
  const a = [tourne([[0.011, h], [0.0505, h], [0.0535, h - 0.0015], [0.0535, h - 0.0065], [0.0475, h - 0.0075], ...(e ? [[0, h - 0.0075]] : [[0.0452, h - 0.02], [0.0452, h - 0.028], [0.029, h - 0.032], [0.029, h - 0.062], [0.026, h - 0.064], [0.026, -h + 0.06], [0.019, -h + 0.058], [0.019, -h + 0.014], [0.011, -h + 0.014], [0.011, h]])], 'steel', 'y', undefined, n)];
  if (e) a.push(S.cyl(0.011, 0.0008, 'black', { seg: 16, pos: [0, h, 0] }));
  else { a.push(cannele(0.0268, -h + 0.06, h - 0.07, 22, 'steel', 0.1), cannele(0.0195, -h + 0.015, -h + 0.035, 24, 'steel', 0.1)); rosace(8, ACT.percage, ([x, z]) => a.push(S.cyl(0.0048, 0.0008, 'black', { seg: 14, pos: [x, h, z] }))); }
  p('2', a, [0, 0.32, 0]);
  // couvercle de fond
  p('4', [tourne([[0.0205, -h], [0.0505, -h], [0.0535, -h + 0.0015], [0.0535, -h + 0.0065], [0.0475, -h + 0.0075], ...(e ? [[0, -h + 0.0075], [0, -h]] : [[0.0452, -h + 0.02], [0.0452, -h + 0.03], [0.0205, -h + 0.03], [0.0205, -h]])], 'steel', 'y', undefined, n), ...(e ? [S.cyl(0.02, 0.001, 'darkSteel', { seg: 20, pos: [0, -h, 0] })] : [])], [0, -0.24, 0]);
  if (!e) {
    p('3', [bague(0.0452, 0.029, -0.012, 0.014, 'steel', 'y', [0, 0, 0], n), bague(0.038, 0.0285, -0.062, -0.012, 'steel', 'y', [0, 0, 0], n), cannele(0.0395, -0.062, -0.014, 30, 'steel', 0.12)], [0.26, 0, 0]);
    [0, 1].forEach((i) => p('9', S.cyl(0.004, 0.014, 'steel', { seg: 14, pos: [(i ? -1 : 1) * 0.0215, -h + 0.007, 0] }), [0, -0.34, 0], i));
    for (let i = 0; i < 6; i++) { const haut = i < 2, an = (i / (haut ? 2 : 4)) * 2 * PI + 0.6; p('10', bague(0.0042, 0.0018, haut ? h - 0.006 : -h, haut ? h + 0.0004 : -h + 0.006, 'blackOxide', 'y', [Math.cos(an) * 0.0445, 0, Math.sin(an) * 0.0445], 12), [0, haut ? 0.4 : -0.3, 0], i); }
    // trousses : joints (11 à 16) et bagues d'usure (17, 18)
    const J = [['11*', 0.0275, 0.003, 0.012, 1], ['12*', 0.0445, 0.003, 0.03, 1], ['13*', 0.0195, 0.0018, 0.044, 1], ['14*', 0.0435, 0.0026, 0.058, 2], ['15*', 0.0185, 0.0014, 0.07, 1], ['16*', 0.0495, 0.0018, 0.084, 2]];
    for (const [r, R1, t, y, q] of J) for (let i = 0; i < q; i++) p(r, torique(R1, t, (i ? -1 : 1) * y, r === '15*' ? M.polymereBlanc : M.joint), [-0.24 - y * 0.6, 0, 0], i);
    for (let i = 0; i < 2; i++) { const s = i ? -1 : 1; p('17*', bague(0.0452, 0.0425, s * 0.07 - 0.006, s * 0.07 + 0.006, 'brass', 'y', [0, 0, 0], n), [0.42, 0, 0], i); p('18*', bague(0.0505, 0.0445, s * 0.09 - 0.001, s * 0.09 + 0.001, M.polymereBlanc, 'y', [0, 0, 0], n), [0.42, 0, 0], i); }
    // trousses présentées à côté sur la feuille du vérin seulement
    if (!monte) p('20', [0, 1, 2, 3].map((i) => torique(0.034 - i * 0.005, 0.0016, -0.13 - i * 0.004, M.joint)), [-0.42, 0, 0]);
    if (!monte) p('21', [bague(0.036, 0.0335, -0.136, -0.126, 'brass'), bague(0.034, 0.028, -0.123, -0.1212, M.polymereBlanc)], [0.6, 0, 0]);
  }
  // valve d'équilibrage : bloc usiné, encoches, cartouches en bout, trois vis
  const x0 = R + 0.003, x1 = ACT.xBloc, w = 0.036, hb = 0.0425, b = [];
  b.push(tole('z', [[x0, -hb], [x1, -hb], [x1, hb], [x0, hb]], 0, 2 * w, 'castAlu', []));
  for (const s of [-1, 1]) {
    b.push(disque(0.0135, 0, 0.0035, 'zinc', 'y', [(x0 + x1) / 2, s > 0 ? hb : -hb - 0.0035, s * 0.012], e ? 12 : 24), T(S.nut(0.012, 0.004, 'blackOxide'), [(x0 + x1) / 2, s * (hb + 0.005), s * 0.012]));
    b.push(bague(0.0102, 0.0066, 0, 0.0006, 'steel', 'z', [(x0 + x1) / 2, 0, s > 0 ? w : -w - 0.0006], e ? 12 : 24), S.cyl(0.0066, 0.0005, 'black', { axis: 'z', seg: 14, pos: [(x0 + x1) / 2, 0, s * (w + 0.0002)] }));
    prises[s > 0 ? 'V1' : 'V2'] = prise([(x0 + x1) / 2, 0, s * (w + 0.0006)], [0, 0, s]);
  }
  p('19', b, [0.12, 0, 0]);
  const vv = [-0.0165, 0, 0.0165].map((y) => T(visCreuse(0.0079, 0.045, 'blackOxide', 'x'), [x1 - 0.001, y, 0.004]));
  if (e) p('5', [-0.0165, 0, 0.0165].map((y) => S.cyl(0.0055, 0.006, 'blackOxide', { axis: 'x', seg: 10, pos: [x1 + 0.003, y, 0.004] })), [0.2, 0, 0]);
  else { p('5', vv, [0.2, 0, 0]); p('6', [-0.0165, 0, 0.0165].map((y) => bague(0.0068, 0.0041, 0, 0.0012, 'zinc', 'x', [x1 - 0.0008, y, 0.004], 20)), [0.16, 0, 0]); }
  return { view: { dir: [0.9, 0.5, -0.8], prises } };
}
