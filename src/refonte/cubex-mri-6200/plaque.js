// P03 : plaque principale 10071400 (F07, F08, F09). Repère : centre de la plaque, dessus à y = 0, X vers le mât.
// Plaque de 72 3/8 × 66 × 1 po ; bossages soudés à 3 1/4 po au plus au-dessus (4 1/4 po hors tout).
import { S, G, T, PI, fondre, rr } from '../cubex-mri-5200/outils.js';
import { PO, cordon, filets, soud, tz, tx, ty } from './commun6200.js';

const EP = PO, L = 72.375 * PO, W = 66 * PO;
export const TROUS_FIXATION = [-0.894, -0.404, 0.078, 0.893].flatMap((x) => [-0.432, -0.178, 0, 0.178, 0.432].map((z) => [x, z]));
const D2 = [[0.264, -0.558], [0.219, -0.467], [0.503, -0.441], [0.459, -0.35], [0.411, 0.416], [0.448, 0.511], [0.162, 0.512], [0.199, 0.606]];
const D3 = [[0.058, 0.559], [0.017, 0.62], [0.088, 0.639]], D4 = [[0.009, -0.064], [0.009, 0.064]];
const D6 = [[-0.643, -0.354], [-0.325, -0.354], [-0.643, -0.049], [-0.325, -0.049]];
const D7 = [[-0.162, -0.245], [-0.061, -0.271], [-0.162, -0.169], [-0.061, -0.144], [0.334, 0.644], [0.395, 0.716]];
const D8 = [-0.74, -0.093, 0.589].flatMap((x) => [-0.794, -0.706].map((z) => [x, z]));
/** Barre ronde soudée dans la plaque : rayon r, trou taraudé rt, hauteur h au-dessus ; nez : [rayon, hauteur] (F09). */
function barreRonde(r, rt, h, nez) {
  const c = 0.0045, haut = nez
    ? [[r, h - 0.0015], [r - 0.0015, h], [nez[0], h], [nez[0], h + nez[1] - 0.0016], [nez[0] - 0.0016, h + nez[1]], [rt, h + nez[1]]]
    : [[r, h - 0.002], [r - 0.002, h], [rt + 0.001, h], [rt, h - 0.001]];
  const H = h + (nez ? nez[1] : 0);
  return G(S.lathe([[rt, -EP], [r - c * 2, -EP], [r - 0.0002, -EP + c * 2], ...haut, [rt, H - 0.001], [rt, -EP]], 'red', { seg: r > 0.03 ? 36 : r > 0.02 ? 26 : 20 }),
    filets(rt, H - 0.0015, 3, 0.0028), T(S.cyl(rt * 1.02, 0.002, 'darkSteel', { seg: 18 }), [0, H - 0.016, 0]),
    T(cordon(r + 0.0012, 0.0062), [0, 0.0008, 0]));
}
const rect = (x0, x1, z0, z1, r) => rr(x1 - x0, z1 - z0, r, 5, (x0 + x1) / 2, (z0 + z1) / 2);

export const P03 = (api) => {
  const pt = (ref, o, e, opt) => api.part(ref, fondre(o), e, opt);
  const trous = [
    ...TROUS_FIXATION.map(([x, z]) => [x, z, 0.0143]),
    ...D2.map(([x, z]) => [x, z, 0.0258]), ...D3.map(([x, z]) => [x, z, 0.0166]), ...D4.map(([x, z]) => [x, z, 0.0258]), ...D6.map(([x, z]) => [x, z, 0.0512]), ...D7.map(([x, z]) => [x, z, 0.0166]), ...D8.map(([x, z]) => [x, z, 0.0224]),
    rect(0.109, 0.6, -0.239, 0.242, 0.01),        // ouverture sous le moteur
    rect(-0.554, -0.428, -0.406, 0.073, 0.026), rect(-0.829, -0.728, -0.29, -0.103, 0.01), rect(0.766, 0.843, 0.229, 0.431, 0.01),
    rect(-0.027, 0.051, -0.472, -0.394, 0.01), rect(0.446, 0.524, 0.296, 0.374, 0.01),
  ];
  pt(1, ty(rr(L, W, 0.05, 8), EP, 'red', { y: -EP / 2, trous }), [0, 0, 0], { labelAt: [-0.6, 0.01, 0.45] });
  const jeu = (ref, l, geo, e) => l.forEach(([x, z], i) => pt(ref, T(geo(), [x, 0, z]), e, { noLabel: i > 0 }));
  jeu(2, D2, () => barreRonde(0.0254, 0.0048, 3.25 * PO), [0, 0.35, 0]);
  jeu(3, D3, () => barreRonde(0.0163, 0.004, 0.5 * PO), [0, 0.28, 0]);
  jeu(4, D4, () => barreRonde(0.0254, 0.0066, 0.5 * PO), [0, 0.28, 0]);
  jeu(6, D6, () => barreRonde(0.0508, 0.0068, PO), [0, 0.3, 0]);
  jeu(7, D7, () => barreRonde(0.0163, 0.0052, 0.5 * PO, [0.0085, 0.0045]), [0, 0.28, 0]);
  // 8 : 2843019, appui de collier Stauff 2 po : 1 3/4 po, nez de 0,76 × 3/8 po, taraudé 7/16-14 (F09)
  jeu(8, D8, () => barreRonde(0.875 * PO, 0.0048, 0.875 * PO, [0.38 * PO, 0.375 * PO]), [0, 0.32, 0]);
  // 5 : patte pliée 2843016 soudée au coin (deux trous de 1/4 po, dégagement central)
  const x0 = -0.8795, x1 = -0.6695, z = 0.7295, m = 'red';
  const pied = [[x0, z], [x1, z], [x1, z + 0.042], [x1 - 0.004, z + 0.046], [x1 - 0.036, z + 0.046], [x1 - 0.042, z + 0.021], [x0 + 0.042, z + 0.021], [x0 + 0.036, z + 0.046], [x0 + 0.004, z + 0.046], [x0, z + 0.042]];
  pt(5, G(ty(pied, 0.0048, m, { y: 0.0026, trous: [[x0 + 0.018, z + 0.034, 0.0032], [x1 - 0.018, z + 0.034, 0.0032]] }),
    T(tz(rr(x1 - x0, 0.052, 0.003, 2, 0, 0), 0.0048, m), [(x0 + x1) / 2, 0.028, z + 0.0002]),
    T(tx([[-0.0024, -0.0024], [0.0024, -0.0024], [0.0024, 0.0024], [-0.0024, 0.0024]], x1 - x0 - 0.004, m), [(x0 + x1) / 2, 0.0035, z]),
    T(ty(rr(x1 - x0, 0.05, 0.004, 2), 0.0048, m, { trous: [[-0.06, 0, 0.0036], [0.05, 0, 0.0036]] }), [(x0 + x1) / 2, 0.0525, z - 0.023]),
    soud([[x0 + 0.045, 0.002, z + 0.0225], [x1 - 0.045, 0.002, z + 0.0225]], 0.0055), soud([[x0, 0.002, z - 0.003], [x1, 0.002, z - 0.003]], 0.006)), [0, 0.2, 0.15]);
  return { view: { dir: [-0.55, 1.05, 0.95] } };
};
