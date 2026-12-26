// P408 : outillage de la tête (la feuille dit « pas d'illustration ») : formes tirées des désignations et des pièces servies
// (six pans du raccord d'usure, cannelures du pignon, plats du corps d'émerillon). Origine : centre du sol, outils à plat.
import { S, PI, fondre, tole, tourne, conge, cannele, cylE, M } from '../outils.js';

export function outillage(api, { ensemble = false } = {}) {
  const seg = ensemble ? 20 : 40;
  // 1 clé dynamométrique à déclic, carré de 3/4 po
  const y = 0.03, z1 = 0.33;
  api.part('1', S.at(fondre(
    cylE('x', -0.3, 0.3, 0.0165, 0, 0, 'chrome', seg), S.lathe([[0.012, 0.3], [0.0195, 0.3], [0.021, 0.303], [0.021, 0.43], [0.0195, 0.436], [0.013, 0.438], [0, 0.438]], M.polymere, { axis: 'x', seg }),
    ...Array.from({ length: 9 }, (_, i) => S.torus(0.0212, 0.0012, M.polymere, { axis: 'x', pos: [0.315 + i * 0.0125, 0, 0] })),
    cylE('x', 0.262, 0.3, 0.0185, 0, 0, 'steel', seg), cylE('x', 0.19, 0.258, 0.0172, 0, 0, 'zinc', seg),
    S.box(0.075, 0.026, 0.022, 'chrome', { r: 0.004, pos: [-0.325, 0, 0] }),
    S.lathe([[0, -0.018], [0.033, -0.018], [0.0355, -0.015], [0.0355, 0.012], [0.033, 0.016], [0, 0.016]], 'chrome', { seg, pos: [-0.385, 0, 0] }),
    S.lathe([[0, 0.016], [0.02, 0.016], [0.019, 0.019], [0, 0.019]], 'steel', { seg, pos: [-0.385, 0, 0] }), S.box(0.019, 0.024, 0.019, 'chrome', { r: 0.002, pos: [-0.385, -0.0255, 0] }), S.at(S.box(0.022, 0.004, 0.007, 'black', { r: 0.001 }), [-0.366, 0.0195, 0], [0, 0.5, 0])), [0, 0.0385, z1]), [0, 0.1, 0.1]);
  // 2 clé de déblocage du raccord d'usure : œil six pans, bras et carré femelle de 3/4 po pour la clé dynamométrique
  const s = 0.0795 / Math.cos(PI / 6), hexa = Array.from({ length: 6 }, (_, i) => [-0.2 + Math.cos(((i + 0.5) * PI) / 3) * s, 0.03 + Math.sin(((i + 0.5) * PI) / 3) * s]);
  const ext = []; for (let i = 0; i <= 30; i++) { const a = 0.42 + (i / 30) * (2 * PI - 0.84); ext.push([-0.2 + Math.cos(a) * 0.125, 0.03 + Math.sin(a) * 0.125]); }
  const carre = (x, z, c) => [[x - c, z - c], [x + c, z - c], [x + c, z + c], [x - c, z + c]];
  api.part('2', fondre(tole('y', conge([...ext, [0.02, -0.004, 0.05], [0.36, -0.004, 0.034], [0.36, 0.064, 0.034], [0.02, 0.064, 0.05]], 0, 5), 0.016, 0.032, 'safety', [hexa, carre(0.318, 0.03, 0.0098)]),
    tourne([[0.0145, 0.032], [0.026, 0.032], [0.026, 0.04], [0.025, 0.041], [0.0145, 0.041]], 'steel', 'y', [0.318, 0, 0.03], seg)), [0, 0.06, 0]);
  // 3 arrêtoir de la clé, filet n° 28 : bague filetée à rebord
  api.part('3', S.at(fondre(tourne([[0.02, 0], [0.0725, 0], [0.074, 0.0015], [0.074, 0.0125], [0.0725, 0.014], [0.02, 0.014]], 'steel', 'y', undefined, seg + 16),
    tourne([[0.02, 0.014], [0.0515, 0.014], ...Array.from({ length: 6 }, (_, i) => [[0.0488 - i * 0.0008, 0.018 + i * 0.0085], [0.052 - i * 0.0008, 0.021 + i * 0.0085], [0.052 - i * 0.0008, 0.0245 + i * 0.0085]]).flat(), [0.044, 0.07], [0.02, 0.07]], 'steel', 'y', undefined, seg + 8),
    S.cyl(0.0203, 0.071, 'black', { seg: 24, pos: [0, 0.0352, 0] })), [-0.32, 0, -0.24]), [0, 0.12, -0.05]);
  // 4 deux bloque-pignons cannelés : bout cannelé des moteurs, bride à deux trous
  [0, 1].forEach((i) => api.part('4', S.at(fondre(
    tole('y', conge([[-0.05, -0.0645], [0.05, -0.0645], [0.05, 0.0645], [-0.05, 0.0645]], 0.018, 5), 0.0065, 0.013, 'steel', [[0.0225, 0.0485, 0.007], [0.0225, -0.0485, 0.007], [-0.0225, 0.0485, 0.007], [-0.0225, -0.0485, 0.007]]),
    tourne([[0, 0.013], [0.0408, 0.013], [0.0408, 0.019], [0.04, 0.02], [0, 0.02]], 'steel', 'y', undefined, seg), S.cyl(0.0158, 0.022, 'steel', { seg, pos: [0, 0.03, 0] }), cannele(0.0172, 0.04, 0.07, 14, 'steel'), S.lathe([[0, 0.07], [0.0155, 0.07], [0.014, 0.072], [0, 0.072]], 'steel', { seg })), [-0.09 + i * 0.17, 0, -0.24]), [0, 0.12, -0.05], { noLabel: i > 0 }));
  // 5 clé de déblocage de l'émerillon : mâchoire sur les plats du corps
  const g = 0.0765, f = [[0.4 - 0.02, -0.24 - 0.115, 0.03], [0.4 - 0.075, -0.24 - 0.115, 0.02], [0.4 - 0.075, -0.24 - g, 0.004], [0.4 + 0.03, -0.24 - g, 0.02], [0.4 + 0.03, -0.24 + g, 0.02], [0.4 - 0.075, -0.24 + g, 0.004], [0.4 - 0.075, -0.24 + 0.115, 0.02], [0.4 - 0.02, -0.24 + 0.115, 0.03]];
  api.part('5', S.at(fondre(tole('y', conge([...f, [0.4 + 0.085, -0.24 + 0.075, 0.03], [0.4 + 0.12, -0.24 + 0.032, 0.03], [0.4 + 0.42, -0.24 + 0.032, 0.03], [0.4 + 0.42, -0.24 - 0.032, 0.03], [0.4 + 0.12, -0.24 - 0.032, 0.03], [0.4 + 0.085, -0.24 - 0.075, 0.03]], 0, 5), 0.0127, 0.0254, 'safety', [carre(0.4 + 0.385, -0.24, 0.0098)])), [-0.13, 0, 0]), [0, 0.08, 0]);
  return { view: { dir: [0.5, 0.8, 1] } };
}
