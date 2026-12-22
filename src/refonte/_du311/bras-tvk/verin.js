// P078 (chenilles) et P134 (roues) : vérin de pince Ø3 1/2 x 2 29/32 po. Coupe A-A du manuel : 2,655 points par mm (alésage 88,9 mm).
// Origine : axe de l'œil de fond ; +X vers la tige ; les deux yeux ont leur axe selon Y ; orifices vers +Y.
import { S, G, T, PI, fondre, bague, disque, tourne, bloc, torique, tole, arc, circlip, M } from '../outils.js';
import { prise } from '../../_commun/raccords.js';

export const VERIN = { L0: 0.3134, course: 0.0738, xFond: 0.0618, xTige: 0.170, zPort: 0.0693 };
const oeil = (R, r, ep, m, x, seg) => bague(R, r, -ep / 2, ep / 2, m, 'y', [x, 0, 0], seg);

export function P078(api, { ensemble: e = false, sortie = 0.045, oeilCroise = !e, bouchons = true } = {}) {
  const n = e ? 24 : 56, d = sortie, prises = {}, X = (p, m = M.rouge, x = 0) => tourne(p, m, 'x', [x, 0, 0], n), p = (r, o, ecl, k) => api.part(r, fondre(o), ecl, k ? { noLabel: true } : {});
  const xe = VERIN.L0 + d;
  // corps soudé : œil de fond, plaque de fond et sa gorge de soudure, tube, deux bossages
  const c = [oeil(0.0286, 0.0197, 0.0316, M.rouge, 0, n), tole('y', [[0.02, -0.0286], [0.036, -0.0286], [0.036, 0.0286], [0.02, 0.0286], ...arc(0, 0, 0.0284, 45, -45, 8)], 0, 0.0316, M.rouge)];
  c.push(X([[0, 0.035], [0.0508, 0.035], [0.0508, 0.0385], [0.0462, 0.0422], [0.0508, 0.047], [0.0508, 0.2015], [0.0445, 0.2015], ...(e ? [[0, 0.2015]] : [[0.0445, 0.047], [0, 0.047]])]));
  for (const [nom, x] of [['fond', VERIN.xFond], ['tige', VERIN.xTige]]) {
    c.push(tourne([[0.0121, 0.045], [0.0121, 0.066], [0.0112, 0.0673], [0.0076, 0.0673], [0.0072, 0.0655], [0.0068, 0.0655], [0.0068, 0.052], [0, 0.052]], M.rouge, 'y', [x, 0, 0], e ? 14 : 28), S.cyl(0.0067, 0.0008, 'black', { seg: 14, pos: [x, 0.056, 0] }));
    if (!e) c.push(S.weldRing(0.0135, 0.005, M.rouge, { pos: [x, 0.0502, 0] }));
    prises[nom] = prise([x, 0.0673, 0], [0, 1, 0]);
  }
  p('5', c, [0, 0, 0]);
  // tête vissée affleurante, deux trous de clé
  const t = [X([[0.0159, 0.166], [0.036, 0.166], [0.0415, 0.171], [0.0415, 0.176], [0.0443, 0.178], [0.0443, 0.2015], [0.0508, 0.2015], [0.0508, 0.2055], [0.0494, 0.2079], [0.0159, 0.2079], [0.0159, 0.166]], 'steel')];
  for (const s of [-1, 1]) t.push(S.cyl(0.0042, 0.0008, 'black', { axis: 'x', seg: 14, pos: [0.208, 0, s * 0.034] }));
  p('6', t, [0.1, 0, 0]);
  // tige, réduit d'extrémité à deux méplats
  p('7', [X([[0, e ? 0.2 : 0.045], [0.0109, e ? 0.2 : 0.045], ...(e ? [] : [[0.0109, 0.0905], [0.0159, 0.092]]), [0.0159, 0.2079 + d], [0.0127, 0.2119 + d], [0.0127, 0.2219 + d], [0.0109, 0.2219 + d], [0.0109, 0.27 + d], [0, 0.27 + d]], 'chrome')], [0.26, 0, 0]);
  p('10', T(S.nut(0.0333, 0.0125, 'zinc', { axis: 'x' }), [0.2286 + d, 0, 0]), [0.34, 0, 0]);
  // bout réglable : manchon taraudé et œil en goutte ; axe tourné de 90° sur la feuille du vérin seul, dans l'axe Y au montage
  const g = G(X([[0.0112, 0.235], [0.0178, 0.235], [0.0191, 0.2365], [0.0191, 0.273], [0.018, 0.2757], [0, 0.2757]], 'steel', d),
    tole('y', [[xe - 0.0385, -0.022], [xe - 0.0385, 0.022], ...arc(xe, 0, 0.0348, 160, -160, e ? 18 : 40)], 0, 0.0318, 'steel', [[xe, 0, 0.0197]]),
    S.cyl(0.005, 0.0006, 'black', { axis: 'z', seg: 14, pos: [xe, 0, -0.0345] }));
  const rot = G(T(g, null, oeilCroise ? [PI / 2, 0, 0] : null));
  p('4', rot, [0.42, 0, 0]);
  // rotules et circlips dans les deux yeux
  [[0, false], [xe, oeilCroise]].forEach(([x, cr], i) => {
    const q = (o) => T(G(o), [x, 0, 0], cr ? [PI / 2, 0, 0] : null), dx = i ? 0.42 : 0, ec = (k) => (cr ? [dx, 0, 0.06 * k] : [dx, 0.06 * k, 0]);
    p('3', q([bague(0.0196, 0.0165, -0.0095, 0.0095, 'darkSteel', 'y', [0, 0, 0], n), tourne([[0.0128, -0.0142], [0.0148, -0.0142], [0.0168, -0.008], [0.0174, 0], [0.0168, 0.008], [0.0148, 0.0142], [0.0128, 0.0142], [0.0128, -0.0142]], 'steel', 'y', undefined, n)]), ec(1), i);
    if (!e) p('2', T(q(circlip(0.0197, 0.004, 0, 0.0013)), [x, cr ? 0 : 0.0118, cr ? 0.0118 : 0]), ec(1.8), i);
  });
  if (bouchons && !e) [VERIN.xFond, VERIN.xTige].forEach((x, i) => p('9', [T(S.nut(0.0142, 0.0062, 'zinc'), [x, 0.0704, 0]), S.cyl(0.0064, 0.012, 'zinc', { seg: 18, pos: [x, 0.062, 0] })], [0, 0.07, 0], i));
  if (!e) {
    p('8', X([[0.011, 0.0545], [0.0125, 0.0545], [0.0125, 0.0645], [0.0438, 0.0645], [0.0438, 0.0905], [0.0425, 0.092], [0.011, 0.092], [0.011, 0.0545]], 'steel'), [0.02, 0, 0.16]);
    p('1', T(S.nut(0.0333, 0.021, 'zinc', { axis: 'x' }), [0.0585, 0, 0]), [-0.03, 0, 0.16]);
    p('11', [0.0444, 0.0444, 0.0415, 0.0415, 0.017, 0.017].map((r, i) => T(torique(r, 0.0022 + (i % 2) * 0.0008, 0, i % 2 ? M.joint : M.jointVert), [0.075 + i * 0.024, 0, 0], [0, 0, PI / 2])), [0, -0.16, 0]);
  }
  return { view: { dir: [0.75, 0.6, 0.9], prises, longueur: xe } };
}
