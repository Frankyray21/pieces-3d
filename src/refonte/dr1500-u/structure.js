// Structure de la foreuse : assise (p. 3), mât (p. 4), table (p. 5), kit de poulie (p. 6), et les pièces qui n'ont que la
// vue éclatée de la p. 2 et la couverture : traîneau, plaque d'ancrage, vérins d'inclinaison, pattes, axes, bloc I/O.
// Tout est tracé dans le repère de la foreuse (cotes.js) : les sous-assemblages se posent sans déplacement.
import { S, THREE, PO, MAT, arrondi, rect, cercle, oblong, tole, pave, tubeCarre, pliage, fusion, miroirZ, visCreuse, visPression, ecrou, boulon, lettres, loft, cylE, copie } from './_outils.js';
import { GLISSIERE } from './matieres.js';
import { AXE, MAT_, ASSISE, PIVOT, TABLE, SKID, FEED, SELLE, POULIE } from './cotes.js';

const { at, group } = S;
const R = 'red';
const soude = (pts, e = 0.007, m = MAT.cordon) => S.weld(pts, e, m);

// ================================================================== p. 3 : assise GA601
const OREILLE = { x: -0.945, y: 0.625, z: 0.54 };      // tête du vérin d'inclinaison
export const PIED_TILT = { x: -1.83, y: 0.155, z: 0.54 };
export const PATTE = { haut: [-1.885, 0.705, 0.452], bas: [-1.60, 0.165, 0.452] };
const X_CLAMP = [-0.49, -1.215, -2.0];
export const GOULOTTE = { x0: -1.49, x1: -0.74, z0: 0.43, z1: 0.755, y: 0.80 };
/** Trous du passe-cloison de la goulotte, d'après la p. 3 : [z, y, rayon] ; rangée haute, rangée basse, six petits. */
export const PASSE = [
  [0.721, 0.909, 0.018], [0.664, 0.909, 0.018], [0.614, 0.912, 0.0135], [0.564, 0.913, 0.0135],
  [0.719, 0.834, 0.018], [0.662, 0.832, 0.018], [0.607, 0.833, 0.0135], [0.562, 0.832, 0.0135],
  [0.695, 0.868, 0.0105], [0.639, 0.868, 0.0105], [0.589, 0.868, 0.0105], [0.536, 0.867, 0.0105], [0.495, 0.870, 0.0105], [0.470, 0.834, 0.0105],
];
/** Plaque passe-cloison : épaisseur, face extérieure (vers l'arrière) et les six petits trous, à la taille du 1/2 po. */
export const PLAQUE = { ep: 0.0065, x: GOULOTTE.x0 - 0.002 - 0.0065 / 2, demiPouce: PASSE.slice(8), eau: PASSE[0] };

function assiseSoudee() {
  const { x0, x1, y, ep } = ASSISE, g = [];
  const H = 0.38;
  // Dessus découpé : large au droit des clamps, deux oreilles pour les vérins d'inclinaison, échancrures arrondies.
  const cote = (s) => [[x1, s * H], [-0.60, s * H, 0.05], [-0.72, s * 0.455, 0.12], [-0.775, s * 0.605, 0.02], [-0.985, s * 0.605, 0.02], [-1.0, s * 0.47, 0.05], [-1.06, s * 0.355, 0.07], [-1.5, s * 0.345], [x0, s * H]];
  const contour = arrondi([...cote(-1), ...cote(1).reverse()], 0, 8);
  const trous = [];
  for (const x of X_CLAMP) for (const s of [-1, 1]) for (let i = 0; i < 4; i++) trous.push([x - 0.066 + i * 0.044, s * 0.285, 0.0085]);
  g.push(tole(contour, ep, R, { plan: 'xz', c: y - ep / 2, holes: trous }));
  // Rives rapportées, plus hautes que le fond (la feuille montre un pas des deux côtés) : le mât glisse entre elles.
  for (const s of [-1, 1]) g.push(tole(rect(x0, s > 0 ? 0.234 : -0.345, x1, s > 0 ? 0.345 : -0.234), 0.016, R, { plan: 'xz', c: y + 0.008, holes: trous.filter((t) => t[1] * s > 0) }));
  // Âmes longitudinales sous le dessus, plus profondes au milieu, avec aile inférieure.
  const ame = arrondi([[x1 - 0.02, y - ep], [x1 - 0.02, 0.70], [-0.55, 0.66, 0.03], [-1.1, 0.645, 0.03], [-1.16, 0.565, 0.02], [-1.5, 0.565, 0.02], [-1.56, 0.65, 0.02], [-1.86, 0.66, 0.05], [-1.96, 0.70, 0.02], [x0 + 0.02, 0.70], [x0 + 0.02, y - ep]], 0);
  for (const s of [-1, 1]) {
    g.push(tole(ame, 0.0127, R, { c: s * 0.332, holes: [[-1.72, 0.712, 0.016]] }));
    g.push(pave(-1.49, -1.17, 0.557, 0.567, s * 0.30, s * 0.345, R));
    g.push(soude([[-0.42, y - ep, s * 0.341], [-2.08, y - ep, s * 0.341]]));
  }
  // Traverses : tube avant et arrière porté par des flasques, tourillons Ø 2 po usinés aux bouts.
  for (const px of PIVOT.x) {
    const yb = PIVOT.y;
    g.push(cylE([px, yb, -0.40], [px, yb, 0.40], 0.030, R, 28));
    for (const s of [-1, 1]) {
      const fl = arrondi([[px - 0.085, y - ep], [px - 0.055, yb - 0.02], [px - 0.03, yb - 0.052], [px + 0.03, yb - 0.052], [px + 0.055, yb - 0.02], [px + 0.075, y - ep]], 0.028, 6);
      g.push(tole(fl, 0.022, R, { c: s * 0.385 }));
      g.push(at(S.cyl(0.056, 0.03, R, { axis: 'z', seg: 36 }), [px, yb, s * 0.41]), S.weldRing(0.057, 0.007, MAT.cordon, { axis: 'z', pos: [px, yb, s * 0.397] }));
      g.push(at(S.cyl(1 * PO, 0.155, 'steel', { axis: 'z', seg: 36 }), [px, yb, s * 0.50]));
      g.push(tole(arrondi([[px - 0.055, y - ep], [px - 0.045, yb + 0.01], [px - 0.02, yb - 0.04], [px + 0.03, yb - 0.04], [px + 0.055, y - ep]], 0.02), 0.012, R, { c: s * 0.14 }));
    }
  }
  // Oreilles des vérins d'inclinaison (chape renforcée sous l'aile), percées pour la bague de 1 1/4 po.
  for (const s of [-1, 1]) {
    const o = arrondi([[-0.80, y - ep], [-0.90, OREILLE.y - 0.03, 0.03], [OREILLE.x - 0.005, OREILLE.y - 0.048, 0.03], [-0.99, OREILLE.y, 0.03], [-0.985, y - ep]], 0, 6);
    for (const dz of [-0.052, 0.052]) g.push(tole(o, 0.016, R, { c: s * (OREILLE.z + dz), holes: [[OREILLE.x, OREILLE.y, 0.0205]] }));
    g.push(pave(-0.88, -0.80, y - ep - 0.05, y - ep, s * 0.36, s * 0.585, R));
    g.push(soude([[-0.80, y - ep, s * 0.60], [-0.98, y - ep, s * 0.60]]));
    // Quatre axes de rangement à gousset (avant et arrière, des deux côtés).
    for (const px of [-0.50, PATTE.haut[0]]) {
      g.push(cylE([px, PATTE.haut[1], s * 0.335], [px, PATTE.haut[1], s * 0.50], 0.0125, 'steel', 18));
      g.push(cylE([px, PATTE.haut[1], s * 0.335], [px, PATTE.haut[1], s * 0.41], 0.017, R, 18));
      g.push(tole([[s * 0.339, PATTE.haut[1] + 0.012], [s * 0.41, PATTE.haut[1] + 0.012], [s * 0.41, PATTE.haut[1] - 0.012], [s * 0.36, PATTE.haut[1] - 0.075], [s * 0.339, PATTE.haut[1] - 0.075]], 0.01, R, { plan: 'zy', c: px }));
    }
  }
  // Chape arrière du vérin de déplacement du mât, sous le dessus.
  for (const s of [-1, 1]) g.push(tole(arrondi([[-1.66, y - ep], [-1.64, 0.70, 0.02], [-1.58, 0.70, 0.02], [-1.55, y - ep]], 0), 0.014, R, { c: s * 0.036, holes: [[-1.61, 0.717, 0.013]] }));
  return fusion(...g);
}
/** Goulotte des boyaux du côté +Z : tôle pliée ouverte à l'avant, passe-cloison perforé à l'arrière. */
function goulotte() {
  const { x0, x1, z0, z1, y } = GOULOTTE, t = 0.005, g = [];
  g.push(pave(x0, x1, y - t, y, z0, z1, R));
  const flanc = arrondi([[x0, y], [x1, y], [x1 - 0.05, y + 0.105], [x0, y + 0.105]], 0);
  g.push(tole(flanc, t, R, { c: z0 }), tole(flanc, t, R, { c: z1 }));
  for (const [z, s] of [[z0, 1], [z1, -1]]) g.push(cylE([x0, y + 0.106, z + s * 0.004], [x1 - 0.05, y + 0.106, z + s * 0.004], 0.006, R, 10));
  // Plaque : partie haute du côté extérieur (+Z), marche basse et axe rond du côté de l'assise (p. 2 et 3).
  g.push(tole(arrondi([[z0, y - 0.002], [z1, y - 0.002], [z1, y + 0.145], [z0 + 0.09, y + 0.145], [z0 + 0.078, y + 0.094], [z0, y + 0.092]], 0.006), PLAQUE.ep, 'darkSteel', { plan: 'zy', c: x0 - 0.002, holes: PASSE }));
  g.push(cylE([x0 + 0.0085, y + 0.062, z0 + 0.012], [x0 + 0.0085, y + 0.152, z0 + 0.012], 0.007, 'steel', 14));
  for (const x of [x0 + 0.17, x0 + 0.42]) g.push(pave(x - 0.002, x + 0.002, y, y + 0.0015, z0 + 0.01, z1 - 0.01, R));
  // Berceau crénelé sous le bac, et équerre soudée à l'assise.
  for (const x of [x1 - 0.06, x0 + 0.1]) g.push(tole([[0.345, y - 0.012], [0.345, y - 0.05], [0.44, y - 0.05], [0.44, y - 0.03], [0.50, y - 0.03], [0.50, y - 0.045], [0.60, y - 0.045], [0.60, y - 0.03], [0.70, y - 0.03], [0.72, y - 0.005], [0.36, y - 0.005]], 0.008, R, { plan: 'zy', c: x }));
  g.push(soude([[x0 + 0.02, y + 0.003, z0 + 0.005], [x1 - 0.02, y + 0.003, z0 + 0.005]], 0.005));
  return fusion(...g);
}

export function P003(api) {
  const y = ASSISE.y;
  api.part(1, group(assiseSoudee(), goulotte()), [0, 0, 0]);
  const clamp = fusion(tole([[0.236, y + 0.0165], [0.236, y + 0.0165], [0.345, y + 0.0165], [0.345, y + 0.040], [0.208, y + 0.040], [0.208, y + 0.0265], [0.236, y + 0.0265]].slice(1), 0.19, R, { plan: 'zy', c: 0 }));
  const vis = boulon(5 / 8 * PO, 2 * PO, 'blackOxide');
  for (const x of X_CLAMP) for (const s of [-1, 1]) {
    api.part(2, at(s > 0 ? clamp.clone() : clamp.clone(), [x, 0, 0], [0, s > 0 ? 0 : Math.PI, 0]), [0, 0.3, 0], { noLabel: !(x === X_CLAMP[2] && s < 0) });
    for (let i = 0; i < 4; i++) api.part(9, copie(vis, [x - 0.066 + i * 0.044, y + 0.040, s * 0.285]), [0, 0.44, 0], { noLabel: !(x === X_CLAMP[2] && s > 0 && i === 3) });
  }
  const bague = fusion(S.lathe([[1.0 * PO, -0.03], [1.42 * PO, -0.03], [1.42 * PO, -0.008], [1.34 * PO, -0.006], [1.34 * PO, 0.006], [1.42 * PO, 0.008], [1.42 * PO, 0.03], [1.0 * PO, 0.03], [1.0 * PO, -0.03]], MAT.bronze, { axis: 'z', seg: 36 }));
  const jonc = fusion(at(S.torus(1.04 * PO, 0.0019, 'blackOxide', { axis: 'z' })), pave(-0.006, 0.006, 1.04 * PO, 1.04 * PO + 0.006, -0.0012, 0.0012, 'blackOxide'));
  for (const px of PIVOT.x) for (const s of [-1, 1]) {
    api.part(3, copie(bague, [px, PIVOT.y, s * PIVOT.z]), [0, 0, s * 0.22], { noLabel: s > 0 });
    api.part(4, copie(jonc, [px, PIVOT.y, s * (PIVOT.z + 0.042)]), [0, 0, s * 0.34], { noLabel: s > 0 });
  }
  const pin = fusion(at(S.cyl(0.625 * PO, 0.135, 'steel', { axis: 'z', seg: 28 }), [0, 0, 0]), tole(arrondi([[-0.026, -0.02], [0, -0.03], [0.026, -0.02], [0.02, 0.05], [-0.02, 0.05]], 0.018), 0.007, 'darkSteel', { c: 0.068, holes: [[0, 0.034, 0.005]] }), at(S.bolt(0.0095, 0.012, MAT.zincJaune, { axis: 'z' }), [0, 0.034, 0.072]));
  const coussinet = fusion(S.ring(0.0205, 0.0159, 0.022, MAT.bronze, { axis: 'z', seg: 28 }));
  for (const s of [-1, 1]) {
    api.part(7, at(pin.clone(), [OREILLE.x, OREILLE.y, s * OREILLE.z], [0, s > 0 ? 0 : Math.PI, 0]), [0, 0, s * 0.34], { noLabel: s > 0 });
    for (const dz of [-0.052, 0.052]) api.part(5, copie(coussinet, [OREILLE.x, OREILLE.y, s * (OREILLE.z + dz)]), [0, 0, s * (0.16 + dz)], { noLabel: !(s < 0 && dz > 0) });
  }
  // Vérin HCL-2548 (déplacement du mât), couché sous le dessus : chape de tige vers l'avant.
  const V = [];
  const vy = 0.717, xa = -1.61, xt = -0.15, L0 = 0.62;
  V.push(cylE([xa + 0.045, vy, 0], [xa + L0 + 0.24, vy, 0], 0.0335, 'black', 32), cylE([xa + 0.04, vy, 0], [xa + 0.075, vy, 0], 0.036, 'black', 32));
  V.push(cylE([xa + L0 + 0.02, vy, 0], [xa + L0 + 0.27, vy, 0], 0.0352, 'black', 32), cylE([xa + L0 + 0.27, vy, 0], [xa + L0 + 0.285, vy, 0], 0.031, 'darkSteel', 24));
  V.push(cylE([xa + L0 + 0.28, vy, 0], [xt - 0.05, vy, 0], 0.019, 'chrome', 24));
  for (const x of [xa + 0.1, xa + L0 + 0.24]) V.push(at(S.cyl(0.011, 0.02, 'black', { axis: 'z', seg: 16 }), [x, vy, 0.04]), at(S.cyl(0.008, 0.012, 'steel', { axis: 'z', seg: 6 }), [x, vy, 0.055]));
  for (const [x, d] of [[xa, 1], [xt, -1]]) for (const s of [-1, 1]) V.push(tole(arrondi([[x - d * 0.024, vy - 0.024], [x + d * 0.05, vy - 0.024], [x + d * 0.05, vy + 0.024], [x - d * 0.024, vy + 0.024]], 0.02), 0.011, 'darkSteel', { c: s * 0.017, holes: [[x, vy, 0.0128]] }));
  api.part(8, fusion(...V), [0.25, -0.26, 0], { labelAt: [-1.1, vy, 0] });
  const pinV = fusion(at(S.cyl(0.0127, 0.085, 'steel', { axis: 'z', seg: 24 }), [0, 0, 0]), at(S.cyl(0.019, 0.008, 'steel', { axis: 'z', seg: 24 }), [0, 0, -0.046]), at(S.cyl(0.006, 0.002, 'black', { axis: 'z', seg: 12 }), [0, 0, -0.051]));
  api.part(6, copie(pinV, [xt, vy, 0]), [0.25, -0.26, -0.2]);
  api.part(6, copie(pinV, [xa, vy, 0]), [0.25, -0.26, -0.2], { noLabel: true });
  return { view: { dir: [0.75, 0.75, -1] } };
}

// ================================================================== p. 4 : mât MA601
const VIS_X = (() => { const a = -0.565, out = [a, a - 0.052]; for (let i = 1; i <= 15; i++) out.push(a - 0.052 - i * 0.1524); out.push(out.at(-1) - 0.11, out.at(-1) - 0.162); return out; })();
const BANDE = { x1: -0.54, x0: VIS_X.at(-1) - 0.03 };
function matSoude() {
  const { x0, y0, y1, w } = MAT_, g = [], W = w / 2;
  const fen = rect(x0 + 0.13, y1 - 0.135, x0 + 0.64, y1 - 0.045, 0.006);
  for (const s of [-1, 1]) {
    // Profil latéral : âme, aile du haut à chanfrein intérieur, semelle du bas débordante prise par les clamps.
    g.push(tole(rect(x0 + 0.02, y0 + 0.012, -0.02, y1 - 0.012), 0.0127, R, { c: s * 0.192, holes: [fen, [-0.105, FEED.y, 0.038]] }));
    g.push(tole(arrondi([[s * (W - 0.066), y1 - 0.016], [s * W, y1 - 0.016], [s * W, y1], [s * (W - 0.066), y1]], 0.002), MAT_.x1 - x0 - 0.04, R, { plan: 'zy', c: (x0 - 0) / 2 }));
    g.push(tole([[s * 0.186, y1 - 0.016], [s * 0.162, y1 - 0.016], [s * 0.186, y1 - 0.045]], -x0 - 0.04, R, { plan: 'zy', c: x0 / 2 }));
    g.push(tole(arrondi([[s * 0.13, y0], [s * W, y0], [s * W, y0 + 0.022], [s * 0.212, y0 + 0.022], [s * 0.199, y0 + 0.046], [s * 0.186, y0 + 0.046], [s * 0.186, y0 + 0.016], [s * 0.13, y0 + 0.016]], 0.002), -x0 - 0.04, R, { plan: 'zy', c: x0 / 2 }));
    g.push(at(S.ring(0.052, 0.0375, 0.022, R, { axis: 'z', seg: 36 }), [-0.105, FEED.y, s * 0.205]));
    g.push(at(S.ring(0.024, 0.0125, 0.02, 'darkSteel', { axis: 'z', seg: 28 }), [x0 + 0.74, y1 - 0.085, s * 0.203]));
    for (const x of [-0.34, -0.82, -1.44, -1.94, -2.55]) {
      g.push(tole(rect(x - 0.045, 0.912, x + 0.045, 0.952, 0.012), 0.009, R, { c: s * 0.2025 }));
      for (const d of [-0.028, 0.028]) g.push(at(S.cyl(0.0042, 0.003, 'zinc', { axis: 'z', seg: 14 }), [x + d, 0.932, s * 0.2078]));
    }
    for (const x of [x0 + 0.33, x0 + 0.42]) g.push(at(S.cyl(0.008, 0.002, 'black', { axis: 'z', seg: 14 }), [x, y1 - 0.16, s * 0.1985]));
    g.push(soude([[-0.05, y1 - 0.017, s * 0.200], [x0 + 0.05, y1 - 0.017, s * 0.200]], 0.006));
  }
  // Cordons des deux plaques de bout sur les profilés : âme, aile du haut, semelle ; bossage de l'axe du vérin d'avance.
  for (const s of [-1, 1]) {
    for (const x of [x0 + 0.0225, -0.0275]) g.push(...(x < -1 ? [soude([[x, y0 + 0.052, s * 0.2], [x, y1 - 0.022, s * 0.2]], 0.009)] : []), soude([[x, y1 + 0.0005, s * (W - 0.062)], [x, y1 + 0.0005, s * (W - 0.002)]], 0.008), soude([[x, y0 + 0.002, s * (W + 0.0008)], [x, y0 + 0.021, s * (W + 0.0008)]], 0.007));
    g.push(S.weldRing(0.053, 0.007, MAT.cordon, { axis: 'z', pos: [-0.105, FEED.y, s * 0.1995] }));
    for (const d of [-1, 1]) g.push(soude([[-0.0265, 1.046, s * 0.12 + d * 0.0095], [-0.0265, 1.112, s * 0.12 + d * 0.0095]], 0.007));
  }
  // Fond ouvert à traverses ; plaque arrière percée au centre.
  for (const x of [-0.25, -0.95, -1.7, -2.4, -3.0]) g.push(pave(x - 0.05, x + 0.05, y0 + 0.002, y0 + 0.012, -0.135, 0.135, R));
  g.push(tole(arrondi([[-W - 0.012, y0 - 0.03], [W + 0.012, y0 - 0.03], [W + 0.012, y1 + 0.006], [-W - 0.012, y1 + 0.006]], 0.018), 0.02, R, { plan: 'zy', c: x0 + 0.01, holes: [[0, 0.93, 0.05], [-0.10, 0.99, 0.009], [0.10, 0.99, 0.009], [-0.10, 0.86, 0.009], [0.10, 0.86, 0.009]] }));
  for (const s of [-1, 1]) g.push(tole(arrondi([[s * 0.186, y1 - 0.05], [s * 0.12, y1 - 0.05], [s * 0.10, y1 - 0.09], [s * 0.13, y1 - 0.14], [s * 0.186, y1 - 0.16]], 0.014), 0.014, R, { plan: 'zy', c: x0 + 0.075 }));
  // Plaque de pied en V : deux cornes percées, fente centrale, petites lumières.
  const pied = [[-0.13, 0.70, 0.03], [0.13, 0.70, 0.03], [0.235, 0.80, 0.03], [0.295, 1.27, 0.05], [0.285, 1.41, 0.045], [0.215, 1.44, 0.04], [0.165, 1.32, 0.12], [0.085, 1.12, 0.06], [0.03, 1.07, 0.03], [-0.03, 1.07, 0.03], [-0.085, 1.12, 0.06], [-0.165, 1.32, 0.12], [-0.215, 1.44, 0.04], [-0.285, 1.41, 0.045], [-0.295, 1.27, 0.05], [-0.235, 0.80, 0.03]];
  const tr = [];
  for (const s of [-1, 1]) tr.push([s * 0.248, 1.385, 0.021], [s * 0.205, 1.25, 0.011], [s * 0.185, 1.17, 0.019], [s * 0.15, 0.775, 0.010], [s * 0.165, 1.05, 0.010], oblong([s * 0.115, 1.0], [s * 0.12, 1.05], 0.008));
  g.push(tole(arrondi(pied, 0, 7), 0.025, R, { plan: 'zy', c: -0.0125, holes: tr }));
  for (const s of [-1, 1]) g.push(soude([[-0.027, 0.81, s * 0.200], [-0.027, 1.02, s * 0.200]], 0.009), tole([[-0.025, 1.0], [-0.13, 1.0], [-0.025, 1.12]], 0.016, R, { c: s * 0.12 }));
  // Selle de la base du serre-tiges : plaque épaisse fendue, neuf taraudages au plan coté de la p. 25.
  const sel = [];
  for (const dx of [-1, 0, 1]) for (const dz of [-1, 0, 1]) if (dz || dx < 1) sel.push([SELLE.x + dx * 4.625 * PO, dz * 7.625 * PO, 0.0088]);
  g.push(tole(arrondi([[SELLE.x - 0.155, -0.226], [SELLE.x + 0.155, -0.226], [SELLE.x + 0.155, 0.226], [SELLE.x - 0.155, 0.226]], 0.012), 0.026, R, { plan: 'xz', c: 1.053, holes: [...sel, rect(SELLE.x - 0.157, -0.02, SELLE.x + 0.07, 0.02)] }));
  // Patte sous le mât (vérin de déplacement) et capteur de fin de course à galet de la couverture.
  for (const s of [-1, 1]) g.push(tole(arrondi([[-0.24, y0], [-0.18, 0.69, 0.02], [-0.12, 0.69, 0.02], [-0.09, y0]], 0), 0.012, R, { c: s * 0.034, holes: [[-0.15, 0.717, 0.013]] }));
  const c = [pave(-2.80, -2.50, 0.985, 0.992, -0.232, -0.2, 'zinc'), pave(-2.80, -2.795, 0.945, 0.992, -0.25, -0.2, 'zinc'), S.box(0.12, 0.045, 0.042, MAT.noirMat, { r: 0.004, pos: [-2.46, 0.955, -0.225] }), loft([[[-2.40, 0.935, -0.242], [-2.40, 0.975, -0.242], [-2.40, 0.975, -0.208], [-2.40, 0.935, -0.208]], [[-2.34, 0.947, -0.231], [-2.34, 0.962, -0.231], [-2.34, 0.962, -0.219], [-2.34, 0.947, -0.219]]], MAT.noirMat), at(S.ring(0.0135, 0.005, 0.008, 'steel', { axis: 'z' }), [-2.322, 0.952, -0.225])];
  return fusion(...g, ...c);
}
/** Cordons d'angle de la vue d'ensemble (12 à 14 mm : ceux de tôles de 1/2 po), par-dessus les cordons fins des feuilles. */
export function cordonsMat() {
  const { x0, y0, y1, w } = MAT_, W = w / 2, g = [];
  for (const s of [-1, 1]) {
    g.push(soude([[-0.04, y1 - 0.019, s * 0.2015], [x0 + 0.04, y1 - 0.019, s * 0.2015]], 0.012), soude([[-0.04, y0 + 0.048, s * 0.201], [x0 + 0.04, y0 + 0.048, s * 0.201]], 0.012));
    for (const [x, d] of [[x0 + 0.0235, 1], [-0.0285, -1]]) { g.push(soude([[x, y0 + 0.05, s * 0.202], [x, y1 - 0.02, s * 0.202]], 0.014)); g.push(soude([[x + d * 0.001, y1 + 0.001, s * (W - 0.064)], [x + d * 0.001, y1 + 0.001, s * (W - 0.002)]], 0.012), soude([[x, y0 + 0.002, s * (W + 0.001)], [x, y0 + 0.021, s * (W + 0.001)]], 0.012)); }
  }
  return fusion(...g);
}
export function cordonsPatins() {
  const g = [], h = SKID.h;
  for (const s of [-1, 1]) {
    g.push(soude([[-0.345, h + 0.003, s * 0.394], [-2.115, h + 0.003, s * 0.394]], 0.014));
    for (const px of PIVOT.x) { const av = px > -1; for (const [x, z] of [[av ? px + 0.05 : px - 0.092, 0.582], [av ? px - 0.05 : px - 0.045, 0.558], [av ? px - 0.15 : px + 0.055, 0.558]]) for (const d of [-1, 1]) g.push(soude([[x + d * 0.0092, h + 0.0035, s * 0.4], [x + d * 0.0092, h + 0.0035, s * z]], 0.013)); }
    for (const [xa, xb, z] of [[-0.135, -0.325, 0.385], [-2.37, -2.6, 0.4]]) g.push(soude([[xa, h + 0.003, s * (z + 0.012)], [xb, h + 0.003, s * (z + 0.012)]], 0.013));
  }
  return fusion(...g);
}
/** fin (vue d'ensemble) : vis de la bande d'usure en acier gras au lieu du noir, cordons d'angle plus forts. */
export function P004(api, { fin = false } = {}) {
  api.part(1, fin ? group(matSoude(), cordonsMat()) : matSoude(), [0, 0, 0], { labelAt: [-2.9, 1.04, -0.2] });
  const trous = VIS_X.map((x) => x);
  const H = MAT_.y1;
  for (const s of [-1, 1]) {
    const b = fusion(tole(rect(BANDE.x0, s > 0 ? 0.166 : -0.236, BANDE.x1, s > 0 ? 0.236 : -0.166, 0.002), 0.0155, GLISSIERE, { plan: 'xz', c: H + 0.008, holes: trous.map((x) => [x, s * 0.196, 0.0105]) }), pave(BANDE.x0, BANDE.x1, H - 0.012, H + 0.0158, s * 0.2295, s * 0.236, GLISSIERE));
    api.part(2, b, [0, s > 0 ? 0.42 : 0.3, 0], { noLabel: s > 0, labelAt: [-2.4, H, -0.2] });
  }
  const v = fusion(S.lathe([[0, -0.019], [0.0063, -0.019], [0.0063, -0.007], [0.0103, 0], [0.0045, 0], [0.0045, -0.005], [0, -0.005]], fin ? 'darkSteel' : 'blackOxide', { seg: 16 }));
  for (const s of [-1, 1]) VIS_X.forEach((x, i) => api.part(6, copie(v, [x, H + 0.0152, s * 0.196]), [0, s > 0 ? 0.62 : 0.5, 0], { noLabel: !(s > 0 && i === 12) }));
  // Vérin d'avance DR-FE3560H : œil de tige sur l'axe avant, corps de 3 1/2 po d'alésage tenu par la table.
  const y = FEED.y, V = [];
  V.push(at(S.ring(0.049, 0.0325, 0.13, 'black', { axis: 'z', seg: 40 }), [-0.105, y, 0]));
  V.push(cylE([-0.15, y, 0], [-0.21, y, 0], 0.0318, 'chrome', 28));
  V.push(S.box(0.055, 0.118, 0.118, 'black', { r: 0.006, pos: [-0.232, y, 0] }), S.box(0.012, 0.11, 0.11, 'darkSteel', { r: 0.004, pos: [-0.2, y, 0] }));
  V.push(S.boltSet([[-0.194, y + 0.042, 0.042], [-0.194, y - 0.042, 0.042], [-0.194, y + 0.042, -0.042], [-0.194, y - 0.042, -0.042]], 0.0127, 0.01, 'blackOxide', { axis: 'x', washer: false }));
  V.push(cylE([-0.25, y, 0], [-2.05, y, 0], 0.0508, 'black', 40), cylE([-1.93, y, 0], [-1.965, y, 0], 0.056, 'black', 40), cylE([-2.03, y, 0], [-2.12, y, 0], 0.047, 'black', 36));
  V.push(S.box(0.045, 0.03, 0.045, 'black', { r: 0.004, pos: [-0.30, y + 0.058, 0] }), S.box(0.045, 0.03, 0.045, 'black', { r: 0.004, pos: [-1.90, y + 0.06, 0] }));
  V.push(cylE([-0.31, y + 0.066, 0], [-1.89, y + 0.066, 0], 0.0072, 'darkSteel', 12));
  V.push(loft([[-0.86, 1], [-0.95, 1]].map(([x]) => [[x, y + 0.03, -0.058], [x, y + 0.062, -0.052], [x, y + 0.068, 0], [x, y + 0.062, 0.052], [x, y + 0.03, 0.058], [x, y - 0.04, 0.056], [x, y - 0.04, -0.056]]), 'black'));
  V.push(S.box(0.13, 0.032, 0.06, 'black', { r: 0.004, pos: [-1.55, y + 0.068, 0] }));
  for (const x of [-1.52, -1.585]) V.push(at(S.cyl(0.015, 0.01, 'steel', { seg: 6 }), [x, y + 0.089, 0]), at(S.cyl(0.009, 0.004, 'black', { seg: 16 }), [x, y + 0.095, 0]));
  V.push(at(S.fitting(0.024, 0.05, 'steel', { elbow: true }), [-2.09, y + 0.055, 0], [0, Math.PI / 2, 0]));
  api.part(8, fusion(...V), [0.05, 0.42, 0.55], { labelAt: [-1.9, y, 0] });
  api.part(3, fusion(at(S.cyl(1.25 * PO, 0.43, 'steel', { axis: 'z', seg: 36 }), [-0.105, y, 0.0]), at(S.cyl(0.049, 0.012, 'steel', { axis: 'z', seg: 36 }), [-0.105, y, 0.222])), [0, 0, 0.55]);
  const bg = fusion(S.ring(0.0373, 0.0319, 0.05, MAT.bronze, { axis: 'z', seg: 36 }));
  for (const s of [-1, 1]) api.part(7, copie(bg, [-0.105, y, s * 0.194]), [0, 0, s * 0.2], { noLabel: s > 0 });
  api.part(4, at(fusion(S.ring(0.047, 0.0102, 0.0095, R, { axis: 'z', seg: 36 })), [-0.105, y, -0.224]), [0, 0, -0.32]);
  api.part(5, at(fusion(S.bolt(0.75 * PO, 1.5 * PO, MAT.zincJaune, { axis: '-z', washer: true })), [-0.105, y, -0.229]), [0, 0, -0.44]);
  return { view: { dir: [0.75, 0.75, -1] } };
}

// ================================================================== p. 5 : table MA609
export const PIVOT_TETE = { z: 0.232, y: TABLE.y1 + 0.042 };
export function P005(api) {
  const { x0, x1, y0, y1, w } = TABLE, W = w / 2 + 0.012, g = [], xm = (x0 + x1) / 2;
  const xb = [x1 - 0.045, x1 - 0.25, x1 - 0.5, x0 + 0.045], xp = [x1 - 0.14, xm, x0 + 0.14];
  const tr = [];
  for (const s of [-1, 1]) { for (const x of xb) tr.push([x, s * 0.252, 0.0102]); for (const x of xp) tr.push([x, s * 0.195, 0.0066]); }
  g.push(tole(rect(x0, -W, x1, W, 0.004), y1 - y0, R, { plan: 'xz', c: (y0 + y1) / 2, holes: tr }));
  const xt = [-0.655, -0.815];   // oreilles et blocs au droit du carter de la tête
  const { z: pz, y: py } = PIVOT_TETE;
  for (const x of xt) g.push(tole(arrondi([[pz - 0.034, y1], [pz + 0.034, y1], [pz + 0.034, py + 0.034], [pz - 0.034, py + 0.034]], 0.033, 9).filter((p) => p[1] >= y1 - 1e-6), 0.02, R, { plan: 'zy', c: x, holes: [[pz, py, 0.0175]] }));
  // Deux blocs d'appui à talons sous le carter, bloc des boulons à œil du côté −Z.
  for (const z of [0.14, -0.13]) {
    g.push(pave(-0.80, -0.67, y1, y1 + 0.011, z - 0.022, z + 0.022, R));
    g.push(soude([[-0.80, y1 + 0.002, z - 0.024], [-0.67, y1 + 0.002, z - 0.024]]));
  }
  g.push(tole([[-0.205, y1], [-0.262, y1], [-0.262, y1 + 0.052], [-0.24, y1 + 0.06], [-0.216, y1 + 0.06], [-0.216, y1 + 0.03], [-0.205, y1 + 0.03]], 0.052, R, { plan: 'zy', c: -0.735 }));
  for (const x of [-0.665, -0.805]) {
    g.push(pave(x - 0.026, x - 0.012, y1, y1 + 0.052, -0.262, -0.216, R), pave(x + 0.012, x + 0.026, y1, y1 + 0.052, -0.262, -0.216, R));
    g.push(cylE([x, y1 + 0.03, -0.238], [x, y1 + 0.098, -0.238], 0.0079, 'zinc', 14), at(S.ring(0.015, 0.006, 0.019, 'zinc', { axis: 'x', seg: 20 }), [x, y1 + 0.028, -0.238]));
    g.push(at(ecrou(5 / 8 * PO, { embase: true }), [x, y1 + 0.074, -0.238]));
  }
  g.push(cylE([-0.632, y1 + 0.028, -0.238], [-0.84, y1 + 0.028, -0.238], 0.0062, 'steel', 14), at(S.nut(0.019, 0.011, 'zinc', { axis: 'x' }), [-0.845, y1 + 0.028, -0.238]), at(S.bolt(0.0125, 0.01, 'zinc', { axis: 'x' }), [-0.631, y1 + 0.028, -0.238]));
  // Quatre jambes qui descendent de part et d'autre du vérin d'avance.
  for (const x of [xm + 0.09, xm - 0.09]) for (const s of [-1, 1]) g.push(pave(x - 0.045, x + 0.045, 0.853, y0, s * 0.056, s * 0.078, R));
  g.push(soude([[x1 - 0.02, y0, 0.057], [x0 + 0.02, y0, 0.057]], 0.004));
  api.part(1, fusion(...g), [0, 0, 0], { labelAt: [xm - 0.2, y1, 0] });
  for (const s of [-1, 1]) {
    const Z = (z) => s * z;
    const fentes = xb.map((x) => rect(x - 0.0105, 0.24, x + 0.0105, 0.272).map(([a, b]) => [a, Z(b)]));
    api.part(2, fusion(tole(rect(x0 + 0.005, 0, x1 - 0.005, 0.0655).map(([a, b]) => [a, Z(0.2065 + b)]), 0.0078, MAT.teflon, { plan: 'xz', c: 1.0602, holes: fentes }),
      pave(x0 + 0.005, x1 - 0.005, 0.992, 1.0563, Z(0.2375), Z(0.272), MAT.teflon), tole([[Z(0.206), 1.0], [Z(0.215), 0.992], [Z(0.238), 0.992], [Z(0.238), 1.0225], [Z(0.206), 1.0225]], x1 - x0 - 0.01, MAT.teflon, { plan: 'zy', c: xm })), [0, 0, s * 0.28], { noLabel: s > 0 });
    api.part(3, fusion(pave(x0 + 0.006, x1 - 0.006, 0.992, 1.063, Z(0.2725), Z(0.2795), 'steel')), [0, 0, s * 0.40], { noLabel: s > 0 });
    // Côté de table : U plié, retours en bout échancrés.
    const bout = arrondi([[Z(0.205), 0.984], [Z(0.292), 0.984], [Z(0.292), 1.0635], [Z(0.262), 1.0635], [Z(0.255), 1.012], [Z(0.205), 1.0]], 0.006);
    api.part(4, fusion(tole(rect(x0, 0.205, x1, 0.292).map(([a, b]) => [a, Z(b)]), 0.0075, R, { plan: 'xz', c: 0.98825, holes: xb.map((x) => [x, Z(0.252), 0.0102]) }), tole(rect(x0, 0.986, x1, 1.0635), 0.0095, R, { c: Z(0.2872), holes: xp.map((x) => [x, 1.026, 0.0066]) }),
      tole(bout, 0.0075, R, { plan: 'zy', c: x0 + 0.004 }), tole(bout, 0.0075, R, { plan: 'zy', c: x1 - 0.004 })), [0, 0, s * 0.55], { noLabel: s > 0 });
    const b8 = boulon(0.75 * PO, 5 * PO, MAT.zincJaune), e13 = ecrou(0.75 * PO, { embase: true });
    xb.forEach((x, i) => {
      api.part(8, copie(b8, [x, y1, s * 0.252]), [0, 0.3, s * 0.06], { noLabel: !(s < 0 && i === 0) });
      api.part(13, at(e13.clone(), [x, 0.9845, s * 0.252], [Math.PI, 0, 0]), [0, -0.16, s * 0.06], { noLabel: !(s < 0 && i === 0) });
    });
    const v9 = visPression(0.5 * PO, PO, MAT.zincJaune, true), v11 = visPression(0.5 * PO, 2.5 * PO, MAT.zincJaune, true), e10 = ecrou(0.5 * PO);
    xp.forEach((x, i) => {
      api.part(9, copie(v9, [x, y1 + 0.004, s * 0.195]), [0, 0.2, 0], { noLabel: !(s < 0 && i === 0) });
      api.part(11, at(v11.clone(), [x, 1.026, s * 0.331], [s * Math.PI / 2, 0, 0]), [0, 0, s * 0.80], { noLabel: !(s < 0 && i === 0) });
      api.part(10, at(e10.clone(), [x, 1.026, s * 0.292], [s * Math.PI / 2, 0, 0]), [0, 0, s * 0.68], { noLabel: !(s < 0 && i === 0) });
    });
  }
  api.part(5, fusion(tole(rect(xm - 0.15, -0.085, xm + 0.15, 0.085, 0.004), 0.0127, R, { plan: 'xz', c: 0.8465, holes: [-1, 1].flatMap((a) => [-1, 1].map((b) => [xm + a * 0.115, b * 0.067, 0.007])) })), [0, -0.24, 0]);
  const b12 = boulon(0.5 * PO, PO, MAT.zincJaune);
  for (const a of [-1, 1]) for (const b of [-1, 1]) api.part(12, at(b12.clone(), [xm + a * 0.115, 0.840, b * 0.067], [Math.PI, 0, 0]), [0, -0.36, 0], { noLabel: !(a > 0 && b < 0) });
  const bg = fusion(S.lathe([[0.0127, -0.011], [0.0205, -0.011], [0.0205, -0.008], [0.01746, -0.008], [0.01746, 0.0112], [0.0127, 0.0112], [0.0127, -0.011]], 'darkSteel', { axis: 'x', seg: 32 }));
  xt.forEach((x, i) => api.part(7, at(bg.clone(), [x, py, pz], [0, i ? 0 : Math.PI, 0]), [i ? -0.02 : 0.02, 0.26, 0.2], { noLabel: !!i }));
  return { view: { dir: [0.75, 0.75, -1] } };
}

// ================================================================== p. 6 : kit de poulie MA616
export function P006(api) {
  const [hx, hy] = POULIE.haut, [bx, by] = POULIE.bas, g = [];
  const t = 0.0065, zc = 0.057;
  const dos = [[-4.02, 1.295], [-3.965, 1.06], [-3.90, 0.85], [-3.80, 0.63], [-3.70, 0.445]];
  const pres = arrondi([...dos, [-3.62, 0.42, 0.06], [-3.55, 0.45, 0.05], [-3.545, 0.55, 0.05], [-3.70, 0.70, 0.03], [-3.73, 0.80], [-3.73, 1.00, 0.02], [-3.80, 1.09, 0.03], [-3.845, 1.21, 0.06], [-3.87, 1.30, 0.05]], 0.02, 6);
  const loin = arrondi([[-4.03, 1.40, 0.05], [-3.985, 1.12], [-3.90, 0.85], [-3.80, 0.63], [-3.70, 0.445], [-3.62, 0.42, 0.06], [-3.55, 0.45, 0.05], [-3.545, 0.55, 0.05], [-3.70, 0.70, 0.03], [-3.73, 0.80], [-3.73, 1.00, 0.02], [-3.80, 1.12, 0.03], [-3.78, 1.24, 0.02], [-3.80, 1.27, 0.015], [-3.83, 1.40, 0.05]], 0.02, 6);
  const trous = [[hx, hy, 0.0175], [bx, by, 0.0105]];
  g.push(tole(pres, t, R, { c: -zc, holes: [...trous, oblong([-3.83, 0.93], [-3.80, 0.90], 0.006), [-3.835, 0.98, 0.005], [-3.835, 0.965, 0.005]] }), tole(loin, t, R, { c: zc, holes: trous }));
  // Tôle du dos à trois lumières, pliée le long des flasques.
  for (let i = 0; i < 3; i++) {
    const a = dos[i], b = dos[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const q = tole(rect(-L / 2, -zc, L / 2, zc), 0.005, R, { plan: 'xz', holes: [rect(-L * 0.36, -zc * 0.55, L * 0.36, zc * 0.55, 0.016)] });
    g.push(at(group(q), [(a[0] + b[0]) / 2 + 0.006, (a[1] + b[1]) / 2 + 0.002, 0], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]));
  }
  // Caisson de la poulie : la tôle du dos est soudée aux deux flasques, en retrait de leur bord.
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const [a, b] = [dos[i], dos[i + 1]], f = (k) => [a[0] + (b[0] - a[0]) * k + 0.002, a[1] + (b[1] - a[1]) * k + 0.001, s * (zc - 0.0045)]; g.push(soude([f(0.04), f(0.96)], 0.007)); }
  // Plaque boulonnée au dos du mât : bosse haute, passage rond à encoche.
  const pl = arrondi([[-0.24, 1.055, 0.01], [-0.205, 1.075, 0.02], [-0.16, 1.09, 0.03], [-0.125, 1.21, 0.04], [0.03, 1.215, 0.03], [0.125, 1.09, 0.05], [0.24, 1.055, 0.01], [0.24, 0.80, 0.02], [0.15, 0.755, 0.02], [-0.15, 0.755, 0.02], [-0.24, 0.80, 0.02]].map(([z, y, r]) => [z, y, r]), 0, 6);
  const pt = [[-0.10, 0.99], [0.10, 0.99], [-0.10, 0.86], [0.10, 0.86]];
  g.push(tole(pl, 0.0127, R, { plan: 'zy', c: -3.6865, holes: [arrondi([...cercle(0, 0.93, 0.045, 22, 0.35), [0.055, 0.935], [0.055, 0.925]], 0), ...pt.map(([z, y]) => [z, y, 0.0075])] }));
  g.push(S.boltSet(pt.map(([z, y]) => [-3.693, y, z]), 0.0127, 0.05, MAT.zincJaune, { axis: '-x' }));
  for (const [z, y] of pt) g.push(at(S.nut(0.019, 0.011, 'zinc', { axis: 'x' }), [-3.654, y, z]));
  // Pivot à fourche et tube du ressort de rappel, du côté −Z.
  for (const s of [-1, 1]) g.push(tole(arrondi([[-3.69, 0.79], [-3.69, 0.70], [-3.62, 0.665, 0.03], [-3.58, 0.70, 0.03], [-3.60, 0.76]], 0.006), 0.010, R, { c: s * 0.078, holes: [[-3.625, 0.705, 0.0068]] }), at(S.ring(0.023, 0.007, 0.012, R, { axis: 'z', seg: 24 }), [-3.625, 0.705, s * 0.068]));
  for (const s of [-1, 1]) for (const d of [-1, 1]) g.push(soude([[-3.679, 0.708, s * 0.078 + d * 0.0062], [-3.679, 0.782, s * 0.078 + d * 0.0062]], 0.006));
  g.push(at(S.shell(0.027, 0.0185, 0.105, R, { axis: 'x', seg: 32 }), [-3.805, 0.785, -0.115]), S.box(0.02, 0.07, 0.085, R, { r: 0.005, pos: [-3.75, 0.785, -0.103] }));
  g.push(at(S.nut(0.044, 0.022, 'darkSteel', { axis: 'x' }), [-3.868, 0.785, -0.115]));
  for (const x of [-3.80, -3.88]) g.push(S.box(0.012, 0.03, 0.02, R, { pos: [x, 1.0 - (x + 3.8) * -2.4 * 0, -0.068] }));
  api.part(1, fusion(...g), [0, 0, 0], { labelAt: [-3.9, 0.95, 0] });

  // Poulies, axes, roulements et rondelles : empilés le long de Z.
  const poulieH = fusion(S.lathe([[0.034, -0.041], [0.075, -0.041], [0.075, -0.034], [0.06, -0.026], [0.056, -0.016], [0.06, -0.012], [0.06, -0.008], [0.052, 0], [0.06, 0.008], [0.06, 0.012], [0.056, 0.016], [0.06, 0.026], [0.075, 0.034], [0.075, 0.041], [0.034, 0.041], [0.034, -0.041]], 'darkSteel', { axis: 'z', seg: 48 }));
  const poulieB = fusion(S.lathe([[0.022, -0.045], [0.064, -0.045], [0.064, -0.040], [0.047, -0.024], [0.044, 0], [0.047, 0.024], [0.064, 0.040], [0.064, 0.045], [0.022, 0.045], [0.022, -0.045]], 'darkSteel', { axis: 'z', seg: 48 }));
  const axeH = fusion(S.lathe([[0, -0.066], [0.030, -0.066], [0.031, -0.062], [0.031, -0.074], [0.004, -0.0745], [0, -0.07]].slice(0, 1).concat([[0.031, -0.066]], [[0.031, -0.050 - 0.002], [0.0171, -0.052], [0.0171, 0.066], [0.0095, 0.066], [0.0095, 0.092], [0, 0.092]]), 'steel', { axis: 'z', seg: 32 }), at(S.cyl(0.031, 0.014, 'steel', { axis: 'z', seg: 32 }), [0, 0, -0.068]), S.box(0.012, 0.024, 0.012, R, { pos: [-0.034, 0, -0.066] }));
  const axeB = fusion(S.lathe([[0, -0.066], [0.021, -0.066], [0.021, -0.061], [0.0102, -0.061], [0.0102, 0.066], [0.0095, 0.066], [0.0095, 0.09], [0, 0.09]], 'steel', { axis: 'z', seg: 28 }), S.box(0.01, 0.018, 0.01, R, { pos: [-0.024, 0, -0.064] }));
  const rlt = (ro, ri, w) => fusion(S.bearing(ro, ri, w, 'steel', { axis: 'z' }));
  const rH = rlt(0.034, 0.0171, 0.018), rB = rlt(0.022, 0.0102, 0.014);
  const wH = fusion(S.ring(0.031, 0.0171, 0.002, 'zinc', { axis: 'z' })), wB = fusion(S.ring(0.02, 0.0102, 0.002, 'zinc', { axis: 'z' }));
  const w34 = fusion(S.ring(0.0254, 0.0103, 0.0034, 'zinc', { axis: 'z' })), n34 = at(ecrou(0.75 * PO, { nylon: true }), [0, 0, 0], [Math.PI / 2, 0, 0]);
  const pile = (x, y, refs, P, A, Rl, W, zr, zw) => {
    api.part(refs.poulie, copie(P, [x, y, 0]), [0, 0, 0.32]);
    api.part(refs.axe, copie(A, [x, y, 0]), [0, 0, -0.42]);
    for (const s of [-1, 1]) {
      api.part(refs.rlt, copie(Rl, [x, y, s * zr]), [0, 0, 0.32 + s * 0.12], { noLabel: s < 0 });
      api.part(refs.w, copie(W, [x, y, s * zw]), [0, 0, 0.32 + s * 0.2], { noLabel: s < 0 });
    }
    api.part(refs.r34, copie(w34, [x, y, 0.0632]), [0, 0, 0.6]);
    api.part(refs.e, group(at(n34.clone(), [x, y, 0.065])), [0, 0, 0.7]);
  };
  pile(hx, hy, { poulie: 2, axe: 4, rlt: 6, w: 7, r34: 8, e: 9 }, poulieH, axeH, rH, wH, 0.031, 0.0425);
  pile(bx, by, { poulie: 3, axe: 5, rlt: 10, w: 11, r34: 12, e: 13 }, poulieB, axeB, rB, wB, 0.037, 0.0465);
  api.part(14, at(fusion(S.bolt(0.5 * PO, 5 * PO + 0.045, MAT.zincJaune, { axis: '-z', washer: true }), at(S.nut(0.019, 0.011, 'zinc', { axis: 'z' }), [0, 0, 0.176])), [-3.625, 0.705, -0.084]), [0.15, -0.1, -0.3]);
  api.part(15, at(fusion(S.spring(0.0135, 0.0025, 0.075, 9, 'darkSteel', { axis: 'x', perTurn: 16, radial: 6 })), [-3.80, 0.785, -0.115]), [-0.12, -0.02, -0.12]);
  api.part(16, at(fusion(S.bolt(1.0 * PO, 0.045, 'blackOxide', { axis: '-x' }), at(S.cyl(0.008, 0.02, 'steel', { axis: 'x' }), [0.055, 0, 0])), [-3.90, 0.785, -0.115]), [-0.3, 0, -0.12]);
  return { view: { dir: [-0.9, 0.45, -1] } };
}

// ================================================================== p. 2 et couverture : pièces sans feuille propre
/**
 * Un patin (côté −Z) en tôle épaisse, creux : dessus plat percé d'outre en outre, rive extérieure en biseau, joue
 * intérieure, dessous relevé en rampe aux deux bouts où l'on voit la tranche des tôles, deux fourreaux de fourches ouverts.
 */
function patin() {
  const { x0, x1, zi, zo, h } = SKID, e = 0.0095, v = 0.034, zt = zo - 0.052, bout = h - 0.028, rampe = 0.17, g = [];
  const trous = [x0 - 0.10, x1 + 0.10], fourches = [-0.81, -1.69], F = 0.115;
  const bas = (x) => Math.max(0, bout * (1 - Math.min(x0 - x, x - x1) / rampe));
  const zb = (y) => (y <= v ? zo : zt + ((h - y) / (h - v)) * (zo - zt));   // rive extérieure à la hauteur y
  g.push(tole(rect(x1, -zt, x0, -zi, 0.004), e, R, { plan: 'xz', c: h - e / 2, holes: trous.map((x) => [x, -0.47, 0.031]) }));
  // Joue intérieure, ouverte au droit des fourreaux.
  g.push(tole([[x0, h - e], [x0, bout], [x0 - rampe, 0], [x1 + rampe, 0], [x1, bout], [x1, h - e]], e, R, { c: -zi - e / 2, holes: fourches.map((x) => rect(x - F, 0.012, x + F, 0.082)) }));
  // Dessous plat et deux rampes percées, à la largeur que laisse le biseau.
  g.push(pave(x1 + rampe, x0 - rampe, 0, e, -zi - e, -zo + 0.001, R));
  const a = Math.atan2(bout, rampe), L = Math.hypot(bout, rampe);
  for (const [xh, s] of [[x0, 1], [x1, -1]]) {
    // Contour déplié : u le long de la rampe depuis le haut, z en travers ; il suit la coupe du biseau.
    const u = (y) => ((bout - y) / bout) * L, pts = [[0, -zi - e], [0, -zb(bout) + 0.001], [u(v), -zo + 0.001], [L, -zo + 0.001], [L, -zi - e]];
    const q = tole(pts.map(([x, z]) => [-s * x, z]), e, R, { plan: 'xz', c: e / 2, holes: [[-s * (0.10 / Math.cos(a)), -0.47, 0.031]] });
    g.push(at(group(q), [xh, bout, 0], [0, 0, s * a]));
  }
  // Rive en biseau puis droite, interrompue par les fourreaux.
  const n = new THREE.Vector2(h - v, zo - zt).normalize();        // normale (z vers l'extérieur, y vers le haut)
  const bord = [x1, ...[...fourches].reverse().flatMap((x) => [x - F, x + F]), x0];
  const xv = rampe * (1 - v / bout);                               // la rampe croise le bas du biseau
  for (let k = 0; k < bord.length; k += 2) {
    const xs = [bord[k], bord[k + 1]];
    for (const x of [x1 + xv, x1 + rampe, x0 - rampe, x0 - xv]) if (x > xs[0] + 1e-6 && x < xs[1] - 1e-6) xs.push(x);
    xs.sort((p, q) => q - p);
    const biseau = (x) => { const y = Math.max(bas(x), v), z = zb(y); return [[x, h, -zt], [x, y, -z], [x, y - n.y * e * 0.2, -z + n.x * e], [x, h - n.y * e, -zt + n.x * e]]; };
    g.push(loft(xs.map(biseau), R));
    const droit = xs.filter((x) => bas(x) <= v + 1e-6).map((x) => [[x, v, -zo], [x, Math.min(v - 0.0006, bas(x)), -zo], [x, Math.min(v - 0.0006, bas(x)), -zo + e], [x, v, -zo + e]]);
    if (droit.length > 1) g.push(loft(droit, R));
  }
  // Fourreaux : quatre tôles, ouverts des deux côtés, à fleur de la rive.
  for (const x of fourches) for (const [a0, a1, b0, b1] of [[x - F, x + F, 0.012, 0.019], [x - F, x + F, 0.075, 0.082], [x - F, x - F + 0.009, 0.019, 0.075], [x + F - 0.009, x + F, 0.019, 0.075]]) g.push(pave(a0, a1, b0, b1, -zi + 0.004, -zo - 0.0025, R));
  // Cordons : biseau sur le dessus, fourreaux sur la rive.
  for (let k = 0; k < bord.length; k += 2) g.push(soude([[bord[k] + 0.006, h - 0.001, -zt + 0.001], [bord[k + 1] - 0.006, h - 0.001, -zt + 0.001]], 0.006));
  for (const x of fourches) for (const s of [-1, 1]) g.push(soude([[x + s * F, h - 0.012, -zt - 0.012], [x + s * F, 0.036, -zo - 0.0005]], 0.007));
  return g;
}

/** Frame skud FA601 : deux patins à passages de fourches, flancs découpés, montants des split-blocs, traverses. */
const MORTAISES = [[-0.366, 0.27], [-0.411, 0.27], [-0.366, 0.496], [-2.0, 0.27], [-2.045, 0.27]];
export function traineau() {
  const g = [];
  const { x0, x1, zi, zo, h } = SKID;
  // Un côté (z négatif), puis son symétrique.
  const c = [];
  c.push(...patin());
  // Flanc : deux ailes hautes et berceau du treuil au milieu.
  const fl = arrondi([[-0.33, h - 0.005], [-0.33, 0.60, 0.02], [-0.64, 0.605, 0.03], [-0.69, 0.56, 0.02], [-0.70, 0.46, 0.015], [-0.725, 0.43, 0.03], [-0.75, 0.26, 0.06], [-0.84, 0.15, 0.10], [-1.58, 0.15, 0.12], [-1.72, 0.30, 0.08], [-1.78, 0.52, 0.04], [-1.82, 0.585, 0.03], [-1.87, 0.605, 0.02], [-2.12, 0.605, 0.02], [-2.13, 0.40], [-2.13, h - 0.005]], 0, 7);
  c.push(tole(fl, 0.0127, R, { c: -0.385, holes: [[-0.70, 0.395, 0.013], [-1.0, 0.123, 0.011], [-1.80, 0.555, 0.010], [-1.76, 0.34, 0.012], [-0.66, 0.565, 0.010], [-1.90, 0.19, 0.007], [-1.93, 0.19, 0.007], ...MORTAISES.map(([x, y]) => rect(x - 0.0115, y - 0.0085, x + 0.0115, y + 0.0085))] }));
  // Tenons des tablettes dans leurs mortaises (petits rectangles de la couverture), un cordon au pied de chacun.
  for (const [x, y] of MORTAISES) c.push(pave(x - 0.0098, x + 0.0098, y - 0.0068, y + 0.0068, -0.379, -0.3895, R));
  for (const z of [-0.393, -0.377]) c.push(soude([[-0.34, h + 0.002, z], [-2.12, h + 0.002, z]], 0.010));
  for (const [x, y] of [[-0.705, 0.55], [-0.72, 0.40], [-1.775, 0.55]]) c.push(at(S.cyl(0.013, 0.02, R, { axis: 'z', seg: 20 }), [x, y, -0.38]));
  // Montants : goussets en équerre de part et d'autre de chaque split-bloc, tablettes à lumière entre eux.
  for (const px of PIVOT.x) {
    const top = PIVOT.y - 0.047;
    // Couverture : un grand gousset effilé vers le haut du côté du bout, deux montants étroits et deux tablettes entre eux ;
    // le montant qui porte le split-bloc monte jusqu'à lui, l'autre s'arrête à la tablette du haut.
    const av = px > -1, [xg, xh, xb] = av ? [px + 0.05, px - 0.05, px - 0.15] : [px - 0.092, px - 0.045, px + 0.055], yt = top - 0.122;
    const fente = [rect(-0.44, 0.33, -0.425, 0.365)], bas = [rect(-0.44, 0.24, -0.425, 0.262)];
    c.push(tole(arrondi([[-0.388, h], [-0.59, h], [-0.59, h + 0.035], [-0.478, top], [-0.388, top]], 0.003), 0.0127, R, { plan: 'zy', c: xg, holes: fente }));
    c.push(tole(arrondi([[-0.388, h], [-0.565, h], [-0.565, yt + 0.01], [-0.535, top], [-0.388, top]], 0.003), 0.0127, R, { plan: 'zy', c: xh, holes: bas }));
    c.push(tole(arrondi([[-0.388, h], [-0.565, h], [-0.565, yt + 0.006], [-0.388, yt + 0.006]], 0.003), 0.0127, R, { plan: 'zy', c: xb, holes: bas }));
    c.push(pave(px - 0.058, px + 0.058, top - 0.012, top, -0.388, -0.56, R));
    const [xa, xz] = [Math.min(xh, xb) + 0.0055, Math.max(xh, xb) - 0.0055], xm = (xa + xz) / 2;
    for (const y of [0.27, yt]) {
      c.push(tole(rect(xa, -0.558, xz, -0.388), 0.0095, R, { plan: 'xz', c: y, holes: [oblong([xm - 0.015, -0.49], [xm + 0.015, -0.49], 0.011)] }));
      for (const [x, d] of [[xa, 1], [xz, -1]]) c.push(soude([[x + d * 0.003, y - 0.006, -0.40], [x + d * 0.003, y - 0.006, -0.552]], 0.007));
    }
    // Cordons d'angle : pied des tôles sur le patin, tôles sur le flanc.
    for (const [x, z, y1] of [[xg, -0.58, top], [xh, -0.558, top - 0.012], [xb, -0.558, yt]]) for (const d of [-1, 1]) c.push(soude([[x + d * 0.0085, h + 0.0025, -0.398], [x + d * 0.0085, h + 0.0025, z]], 0.009), soude([[x + d * 0.0085, h + 0.012, -0.394], [x + d * 0.0085, y1 - 0.02, -0.394]], 0.008));
    // Split-bloc boulonné : deux demi-paliers, quatre vis, bout de tourillon visible.
    for (const [a, b] of [[-0.045, -0.0012], [0.0012, 0.045]]) c.push(S.extrude(arrondi(a < 0 ? [[-0.052, a], [0.052, a], [0.052, b], ...Array.from({ length: 13 }, (_, i) => { const q = (-i / 12) * Math.PI; return [Math.cos(q) * 0.0364, Math.sin(q) * 0.0364 + b]; }), [-0.052, b]] : [[0.052, a], [0.052, b], [-0.052, b], [-0.052, a], ...Array.from({ length: 13 }, (_, i) => { const q = Math.PI - (i / 12) * Math.PI; return [Math.cos(q) * 0.0364, Math.sin(q) * 0.0364 + a]; })], 0), 0.072, R));
    for (const m of c.slice(-2)) m.position.set(px, PIVOT.y, -PIVOT.z);
    c.push(S.boltSet([-1, 1].flatMap((a) => [-1, 1].map((b) => [px + a * 0.043, PIVOT.y + 0.045, -PIVOT.z + b * 0.022])), 0.0127, 0.03, MAT.zincJaune));
    for (const a of [-1, 1]) c.push(at(S.nut(0.02, 0.011, 'zinc'), [px + a * 0.043, top - 0.018, -PIVOT.z]));
  }
  // Chape du pied de vérin d'inclinaison, pattes de levage avant et arrière.
  const P = PIED_TILT;
  for (const dz of [-0.036, 0.036]) c.push(tole(arrondi([[P.x + 0.13, h - 0.004], [P.x + 0.02, P.y + 0.03, 0.02], [P.x - 0.03, P.y + 0.032, 0.02], [P.x - 0.13, h - 0.004]], 0), 0.0127, R, { c: -(P.z + dz), holes: [[P.x, P.y, 0.0165]] }));
  c.push(tole(arrondi([[-0.13, h], [-0.13, 0.20, 0.03], [-0.19, 0.245, 0.035], [-0.26, 0.245, 0.02], [-0.33, 0.21], [-0.33, h]], 0), 0.019, R, { c: -0.385, holes: [[-0.205, 0.19, 0.027]] }));
  c.push(tole(arrondi([[-2.36, h], [-2.60, h], [-2.74, 0.155, 0.045], [-2.745, 0.245, 0.05], [-2.65, 0.25, 0.04]], 0, 8), 0.019, R, { c: -0.40, holes: [[-2.695, 0.20, 0.027]] }));
  for (const dz of [-0.036, 0.036]) for (const d of [-1, 1]) c.push(soude([[P.x - 0.12, h + 0.002, -(P.z + dz + d * 0.0082)], [P.x + 0.12, h + 0.002, -(P.z + dz + d * 0.0082)]], 0.007));
  for (const [xa, xb, z] of [[-0.135, -0.325, -0.385], [-2.37, -2.60, -0.40]]) for (const d of [-1, 1]) c.push(soude([[xa, h + 0.0025, z + d * 0.0115], [xb, h + 0.0025, z + d * 0.0115]], 0.009));
  // Patte de rangement basse de la jambe.
  const Q = PATTE.bas;
  c.push(tole(arrondi([[Q[0] - 0.05, h], [Q[0] + 0.05, h], [Q[0] + 0.024, Q[1] + 0.024, 0.02], [Q[0] - 0.024, Q[1] + 0.024, 0.02]], 0), 0.0095, R, { c: -Q[2], holes: [[Q[0], Q[1], 0.0105]] }));
  c.push(at(S.cyl(0.0095, 0.075, 'steel', { axis: 'z', seg: 18 }), [Q[0], Q[1], -Q[2]]), at(S.cyl(0.015, 0.006, 'steel', { axis: 'z', seg: 18 }), [Q[0], Q[1], -Q[2] - 0.036]));
  const cote = fusion(...c);
  g.push(cote, miroirZ(cote.clone()));
  // Plaque du fabricant du côté −Z : place, taille et mise en page de la couverture (sigle, puis lignes de texte illisibles).
  g.push(at(group(plaqueDR()), [-0.602, 0.485, -0.3917], [0, Math.PI, 0]));
  // Traverses avant et arrière ; l'avant porte « DR FAB » découpé et un grand jour en bas.
  const w = 0.379;
  const jour = arrondi([[-0.27, 0.10], [0.27, 0.10], [0.27, 0.285, 0.03], [-0.27, 0.285, 0.03]], 0);
  void jour;
  const panneau = arrondi([[-w, h], [-0.27, h], [-0.27, 0.285, 0.03], [0.27, 0.285, 0.03], [0.27, h], [w, h], [w, 0.60], [0.25, 0.60, 0.02], [0.19, 0.625, 0.02], [-0.19, 0.625, 0.02], [-0.25, 0.60, 0.02], [-w, 0.60]], 0);
  g.push(tole(panneau, 0.0127, R, { plan: 'zy', c: -0.345 }));
  const dr = lettres('DR', 0.10, { w: 0.075, e: 0.017, t: 0.0136, material: MAT.noirMat, jeu: 0.045 }), fab = lettres('FAB', 0.10, { w: 0.062, e: 0.017, t: 0.0136, material: MAT.noirMat, jeu: 0.03 });
  g.push(at(dr, [-0.345, 0.535, 0.055], [0, Math.PI / 2, 0]), at(fab, [-0.345, 0.40, 0.02], [0, Math.PI / 2, 0]));
  g.push(tole(arrondi([[-w, h], [w, h], [w, 0.60], [0.22, 0.60, 0.05], [0.16, 0.36, 0.06], [-0.16, 0.36, 0.06], [-0.22, 0.60, 0.05], [-w, 0.60]], 0), 0.0127, R, { plan: 'zy', c: -2.10 }));
  g.push(pliage([[0, 0], [0, 0.05], [0.055, 0.05]], 0.008, 2 * w, R, { r: 0.01 }));
  g.at(-1).position.set(-0.335, 0.098, 0);
  // Fond du treuil : deux longerons plats où se boulonne le socle 206-414.
  for (const x of [-0.79, -1.47]) g.push(pave(x - 0.05, x + 0.05, 0.068, 0.0805, -0.367, 0.367, R));
  return fusion(...g);
}

/** Plaque du fabricant, 115 × 80 mm : tôle claire, sigle du manuel en haut, cinq lignes d'encre, quatre rivets. Face vers +Z. */
function plaqueDR() {
  const w = 0.115, h = 0.08, g = [tole(rect(-w / 2, -h / 2, w / 2, h / 2, 0.004), 0.0016, 'inox', { c: 0.0008 })];
  const trait = (x0, x1, y, e) => g.push(pave(x0, x1, y - e / 2, y + e / 2, 0.0014, 0.0019, MAT.encre));
  for (const [y0, y1] of [[-h / 2 + 0.004, -h / 2 + 0.005], [h / 2 - 0.005, h / 2 - 0.004]]) trait(-w / 2 + 0.004, w / 2 - 0.004, (y0 + y1) / 2, 0.001);
  g.push(at(lettres('DR', 0.016, { w: 0.013, e: 0.0036, t: 0.0008, material: MAT.encre, jeu: 0.005 }), [0, 0.021, 0.0017]));
  [[-0.036, 0.036], [-0.028, 0.03], [-0.044, 0.044], [-0.044, 0.02], [-0.044, 0.038]].forEach(([a, b], i) => trait(a, b, 0.004 - i * 0.0078, i ? 0.0021 : 0.003));
  for (const x of [-1, 1]) for (const y of [-1, 1]) g.push(at(S.cyl(0.0026, 0.0016, 'zinc', { axis: 'z', seg: 12 }), [x * (w / 2 - 0.007), y * (h / 2 - 0.0105), 0.0022]));
  return fusion(...g);
}

/** Vérin d'inclinaison HBU3532 (noir) entre le pied et l'oreille, tuyaux durs et bloc de retenue sur le corps. */
export function verinTilt(s) {
  const a = new THREE.Vector3(PIED_TILT.x, PIED_TILT.y, 0), b = new THREE.Vector3(OREILLE.x, OREILLE.y, 0), L = a.distanceTo(b);
  const g = [];
  g.push(at(S.ring(0.036, 0.0165, 0.056, 'black', { axis: 'z', seg: 32 }), [0, 0, 0]), at(S.ring(0.040, 0.0165, 0.066, 'black', { axis: 'z', seg: 32 }), [L, 0, 0]));
  g.push(cylE([0.03, 0, 0], [L - 0.095, 0, 0], 0.0495, 'black', 40), cylE([L - 0.125, 0, 0], [L - 0.085, 0, 0], 0.053, 'black', 40), cylE([L - 0.085, 0, 0], [L - 0.03, 0, 0], 0.0222, 'chrome', 28));
  g.push(S.weldRing(0.0495, 0.007, 'black', { axis: 'x', pos: [0.032, 0, 0] }));
  // Bloc de valve sur le dessus, deux tubes d'acier vers les orifices.
  g.push(S.box(0.105, 0.042, 0.05, 'black', { r: 0.004, pos: [L * 0.47, 0.068, 0] }));
  for (const [x, z] of [[0.05, 0], [0.032, 0.013], [0.014, -0.013]]) g.push(at(S.cyl(0.0105, 0.02, 'zinc', { axis: 'x', seg: 6 }), [L * 0.47 - 0.055 - x * 0.2, 0.068 + z * 0.4, z]), at(S.cyl(0.0075, 0.018, 'steel', { axis: 'x', seg: 12 }), [L * 0.47 - 0.072, 0.068 + z * 0.4, z]));
  for (const x of [0.075, L - 0.14]) g.push(at(S.cyl(0.014, 0.022, 'black', { seg: 18 }), [x, 0.055, 0]), at(S.cyl(0.0105, 0.02, 'zinc', { seg: 6 }), [x, 0.074, 0]));
  const tuyau = (pts) => S.tube(pts, 0.0048, 'zinc', { seg: 30, ends: 'none', radial: 8, tension: 0.2 });
  g.push(tuyau([[0.075, 0.08, 0], [0.079, 0.093, 0], [0.095, 0.098, 0], [L * 0.30, 0.09, 0], [L * 0.36, 0.076, 0], [L * 0.42, 0.072, 0]]));
  g.push(tuyau([[L - 0.14, 0.08, 0], [L - 0.145, 0.094, 0], [L - 0.165, 0.099, 0], [L * 0.66, 0.088, 0], [L * 0.60, 0.073, 0], [L * 0.52, 0.071, 0]]));
  const o = fusion(...g);
  return at(group(o), [PIED_TILT.x, PIED_TILT.y, s * PIED_TILT.z], [0, 0, Math.atan2(b.y - a.y, b.x - a.x)]);
}
export function pinTilt(s) {
  return at(fusion(at(S.cyl(0.0159, 0.105, 'steel', { axis: 'z', seg: 28 }), [0, 0, 0]), tole(arrondi([[-0.022, -0.022], [0.022, -0.022], [0.018, 0.045], [-0.018, 0.045]], 0.016), 0.007, 'darkSteel', { c: 0.055, holes: [[0, 0.03, 0.005]] }), at(S.bolt(0.0095, 0.012, MAT.zincJaune, { axis: 'z' }), [0, 0.03, 0.0585])), [PIED_TILT.x, PIED_TILT.y, s * PIED_TILT.z], [0, s > 0 ? 0 : Math.PI, 0]);
}
/** Patte d'extension rangée sur le flanc : tube à bandes noires, bloc à broche, deux chapes. */
export function patte(s) {
  const a = PATTE.bas, b = PATTE.haut, L = Math.hypot(b[0] - a[0], b[1] - a[1]), g = [];
  for (const x of [0, L]) { const d = x ? -1 : 1; for (const z of [-0.0145, 0.0145]) g.push(tole(arrondi([[x - d * 0.024, -0.024], [x + d * 0.045, -0.024], [x + d * 0.045, 0.024], [x - d * 0.024, 0.024]], 0.021), 0.009, R, { c: z, holes: [[x, 0, 0.0125]] })); g.push(cylE([x + d * 0.04, 0, 0], [x + d * 0.055, 0, 0], 0.031, R, 28)); }
  g.push(cylE([0.05, 0, 0], [L - 0.05, 0, 0], 0.0245, R, 32), cylE([L * 0.46, 0, 0], [L - 0.05, 0, 0], 0.0282, R, 32));
  for (const x of [L * 0.17, L * 0.63]) for (let i = 0; i < 9; i++) g.push(at(S.cyl(x > L / 2 ? 0.0293 : 0.0256, 0.0052, MAT.noirMat, { axis: 'x', seg: 28 }), [x + i * 0.0062, 0, 0]));
  g.push(S.box(0.062, 0.05, 0.05, R, { r: 0.003, pos: [L * 0.40, 0, -s * -0.006] }), at(S.bolt(0.022, 0.03, 'zinc', { axis: s > 0 ? 'z' : '-z' }), [L * 0.40, 0, s * 0.043]), at(S.cyl(0.011, 0.03, MAT.noirMat, { axis: 'z' }), [L * 0.40, 0, s * 0.03]));
  return at(group(fusion(...g)), [a[0], a[1], s * a[2]], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]);
}
/** Plaque d'ancrage MA617 : bouclier nervuré devant le pied du mât, passage des tiges, cornes d'arrimage. */
export function ancrage() {
  const g = [], x = 0.05;
  const devant = arrondi([[-0.045, 0.665, 0.02], [-0.02, 0.69, 0.02], [0.02, 0.69, 0.02], [0.045, 0.665, 0.02], [0.12, 0.665, 0.045], [0.145, 0.83], [0.225, 1.17, 0.03], [0.10, 1.60, 0.035], [0.022, 1.615, 0.02], [0.018, 1.36, 0.015], [-0.018, 1.36, 0.015], [-0.022, 1.615, 0.02], [-0.10, 1.60, 0.035], [-0.225, 1.17, 0.03], [-0.145, 0.83], [-0.12, 0.665, 0.045]], 0, 6);
  const trous = [arrondi([...cercle(0, AXE, 0.062, 28, -Math.PI / 2 + 0.2).slice(0, 27), [-0.012, AXE - 0.06], [-0.010, 1.045], [0.010, 1.045], [0.012, AXE - 0.06]].filter((p) => p[1] > AXE - 0.0575 || Math.abs(p[0]) < 0.0125), 0), oblong([-0.075, 0.90], [-0.075, 1.0], 0.030), oblong([0.075, 0.90], [0.075, 1.0], 0.030), oblong([-0.072, 0.72], [-0.066, 0.775], 0.022), oblong([0.072, 0.72], [0.066, 0.775], 0.022), [0.155, 1.19, 0.013], [0.17, 1.10, 0.013], [-0.155, 1.19, 0.013], [-0.17, 1.10, 0.013]];
  g.push(tole(devant, 0.019, R, { plan: 'zy', c: x, holes: trous }));
  // Plaque d'appui, plus large, à cornes percées (chaînes ou broches d'ancrage).
  const cote = (s) => [[s * 0.16, 0.80, 0.03], [s * 0.255, 0.86, 0.03], [s * 0.30, 1.22, 0.05], [s * 0.30, 1.32, 0.05], [s * 0.225, 1.345, 0.05], [s * 0.20, 1.41, 0.04], [s * 0.225, 1.50, 0.04], [s * 0.185, 1.545, 0.04], [s * 0.09, 1.55, 0.02]];
  g.push(tole(arrondi([...cote(1), [0.024, 1.42, 0.01], [0.024, 1.33, 0.02], [-0.024, 1.33, 0.02], [-0.024, 1.42, 0.01], ...cote(-1).reverse()], 0, 6), 0.019, R, { plan: 'zy', c: 0.0115 + 0.0105, holes: [...cercle(0, AXE, 0.085, 32).length ? [cercle(0, AXE, 0.028, 4).length ? [0, AXE - 0.06, 0.001] : null].filter(Boolean) : [], [0.262, 1.283, 0.02], [-0.262, 1.283, 0.02], [0.185, 1.50, 0.02], [-0.185, 1.50, 0.02], oblong([-0.075, 0.92], [-0.075, 1.0], 0.034), oblong([0.075, 0.92], [0.075, 1.0], 0.034)] }));
  // Nervures de rive soudées devant la tôle.
  const nerv = (pts, e = 0.014, h = 0.05) => { for (let i = 1; i < pts.length; i++) { const [za, ya] = pts[i - 1], [zb, yb] = pts[i], L = Math.hypot(zb - za, yb - ya); const m = S.box(h, L + e * 0.6, e, R, { r: 0.003 }); g.push(at(m, [x + 0.009 + h / 2, (ya + yb) / 2, (za + zb) / 2], [Math.atan2(zb - za, yb - ya), 0, 0]));
    // Un cordon de chaque côté, au pied de la nervure.
    const uz = (zb - za) / L, uy = (yb - ya) / L, k = 0.006, p = e / 2 + 0.0018; for (const d of [-1, 1]) g.push(soude([[x + 0.0105, ya + uy * k - uz * p * d, za + uz * k + uy * p * d], [x + 0.0105, yb - uy * k - uz * p * d, zb - uz * k + uy * p * d]], 0.008)); } };
  for (const s of [-1, 1]) {
    nerv([[s * 0.095, 1.585], [s * 0.214, 1.17], [s * 0.138, 0.83], [s * 0.115, 0.69]]);
    nerv([[s * 0.028, 1.60], [s * 0.030, 1.375], [s * 0.19, 1.27]].slice(0, 2));
    nerv([[s * 0.034, 1.375], [s * 0.17, 1.30]]);
    nerv([[s * 0.022, 0.70], [s * 0.022, 0.83]], 0.012, 0.04);
  }
  nerv([[-0.13, 0.835], [0.13, 0.835]]);
  // Six boulons d'assemblage avec le pied du mât.
  for (const [z, y] of [[0.155, 1.19], [0.17, 1.10], [0.175, 0.86]]) for (const s of [-1, 1]) g.push(at(S.ring(0.019, 0.008, 0.003, 'zinc', { axis: 'x' }), [x + 0.011, y, s * z]), at(S.nut(0.0285, 0.016, 'zinc', { axis: 'x' }), [x + 0.02, y, s * z]), at(S.cyl(0.0095, 0.05, 'zinc', { axis: 'x' }), [x + 0.012, y, s * z]));
  return fusion(...g);
}
/** Bloc I/O MA618 : boîtier d'entrées-sorties boulonné sur le couvercle de la tête (couverture et p. 2). */
export const IO = { x: -0.735, y: AXE + 0.182, z: 0.165 };
export function blocIO() {
  const g = [], { x, y, z } = IO, L = 0.262, W = 0.15, H = 0.105;
  g.push(pave(x - W / 2 - 0.004, x + W / 2 + 0.026, y, y + 0.004, z - L / 2, z + L / 2, R));
  g.push(S.box(W, H, L, R, { r: 0.004, pos: [x, y + 0.004 + H / 2, z] }));
  g.push(S.box(W + 0.006, 0.0025, L + 0.006, R, { r: 0.001, pos: [x, y + H + 0.0052, z] }), S.box(W + 0.006, 0.016, 0.0025, R, { pos: [x, y + H - 0.003, z - L / 2 - 0.0025] }));
  for (let i = 0; i < 6; i++) g.push(S.box(0.005, 0.0012, 0.018, 'black', { pos: [x - W / 2 + 0.014, y + H + 0.0068, z - L / 2 + 0.035 + i * 0.038] }));
  for (const dz of [-0.11, 0.11]) g.push(at(S.bolt(0.0095, 0.012, MAT.zincJaune, { washer: true }), [x + W / 2 + 0.014, y + 0.004, z + dz]));
  for (const [dy, dz] of [[0.02, -0.11], [0.02, 0.09], [0.09, -0.02], [0.085, -0.11]]) g.push(at(S.cyl(0.0035, 0.002, 'black', { axis: 'x', seg: 10 }), [x + W / 2 + 0.0006, y + dy, z + dz]));
  // Presse-étoupe du petit côté −Z.
  g.push(at(S.cyl(0.013, 0.014, 'black', { axis: 'z', seg: 6 }), [x + 0.02, y + 0.03, z - L / 2 - 0.006]), at(S.cyl(0.010, 0.02, MAT.noirMat, { axis: 'z', seg: 18 }), [x + 0.02, y + 0.03, z - L / 2 - 0.02]));
  return fusion(...g);
}
