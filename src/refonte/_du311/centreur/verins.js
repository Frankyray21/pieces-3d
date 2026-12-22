// Vérins du centreur et du déflecteur. Chaque vérin d'ouverture est bâti le long de +X : œil du fond à l'origine, œil de
// tige à x = L, axes des yeux selon Y.
import { S, PI, M, G, T, cylE, bague, disque, tourne, tz, tx, ty, bloc, circlip, torique, axeY, cannele } from '../outils.js';
import { liste, jic, bossage, vers, rotule, bouchon, rr } from './base.js';

const aX = (o, x = 0) => axeY(o, 'x', [x, 0, 0]);
/** Plaquette d'œil : contour rond raccordé à un fût carré, épaisseur e selon Y. */
const oeilPlat = (R, L, larg, e, m, trou) => {
  const p = [];
  for (let i = 0; i <= 20; i++) { const a = PI * 0.3 + (i / 20) * PI * 1.4; p.push([R * Math.cos(a), R * Math.sin(a)]); }
  p.push([R * 0.95, -larg], [L, -larg], [L, larg], [R * 0.95, larg]);
  return ty(p, e, m, { trous: [[0, 0, trou]] });
};

/** P094 (TVK) = P124 (roues) : vérin Ø3 po × 4 1/2 po. Origine : œil du fond ; L : distance des yeux (0,362 rentré à 0,476 sorti). */
export function P094(api, opts = {}) {
  const { ensemble, L = 0.362, orif = [0, 0, 1] } = opts, p = liste(api, opts, ['14']), R = 0.0447, r = 0.0159, F = 0.0365, B = 0.2925;
  // 15 : fond, tube, bossages (P094, 75,7 px/po)
  p('15', [oeilPlat(0.0345, F + 0.002, 0.031, 0.032, M.rouge, 0.0212), aX(tourne([[0, F], [0.041, F], [0.041, F + 0.004], [0.0395, F + 0.008], [R, F + 0.01], [R, B - 0.012], [0.0381, B - 0.012], [0.0381, F + 0.02], [0, F + 0.02]], M.rouge, 'y', undefined, ensemble ? 32 : 48)),
    aX(S.torus(0.0405, 0.0035, M.rouge, { axis: 'y', pos: [0, F + 0.007, 0] })),
    ...[F + 0.027, B - 0.052].map((x) => bossage(orif.map((v, i) => (i ? v * 0.0615 : x)), orif, 0.0145, 0.0185)),
    axeY(S.cyl(0.0045, 0.003, 'zinc', { seg: 6 }), 'z', [0, 0, -0.034])], [-0.05, 0, 0]);
  const xt = L - 0.0785; // bout du contre-écrou
  p('11', [aX([disque(r, ensemble ? B - 0.02 : F + 0.05, xt + 0.012, 'chrome', 'y', [0, 0, 0], 28), S.cyl(0.0127, 0.055, 'steel', { seg: 24, pos: [0, xt + 0.036, 0] })]), ...[-1, 1].map((s) => bloc(xt - 0.018, xt, -0.009, 0.009, s * 0.0141 - 0.0012, s * 0.0141 + 0.0012, 'darkSteel'))], [0.1, 0, 0]);
  p('1', aX(tourne([[r + 0.0004, B - 0.006], [r + 0.0004, B - 0.045], [0.0379, B - 0.045], [0.0379, B - 0.012], [R, B - 0.012], [R, B - 0.0012], [R - 0.0012, B], [r + 0.006, B], [r + 0.0004, B - 0.006]], M.noir, 'y', undefined, 40)), [0.06, 0, 0]);
  p('17', aX(S.lathe([[0.0127, xt], [0.0205, xt], [0.022, xt + 0.0015], [0.022, xt + 0.0115], [0.0205, xt + 0.013], [0.0127, xt + 0.013]], 'zinc', { seg: 6 })), [0.14, 0, 0]);
  p('12', [T(oeilPlat(0.0345, 0.036, 0.021, 0.032, M.rouge, 0.0212), [L, 0, 0], [0, PI, 0]), aX(tourne([[0.0127, L - 0.065], [0.021, L - 0.065], [0.0225, L - 0.063], [0.0225, L - 0.036], [0.016, L - 0.028], [0, L - 0.028]], M.rouge, 'y', undefined, 28))], [0.18, 0, 0]);
  const rot = [0, L].map((x) => T(rotuleSeule(), [x, 0, 0]));
  // 13 et 14 : chaque repère est écrit deux fois dans la liste (un par œil) ; un seul objet réunit la paire
  p('13', rot, [0, 0.07, 0]);
  p('14', [0, L].map((x) => T(G(circlip(0.0222, 0.0034, 0.0148, 0.0016)), [x, 0, 0])), [0, 0.1, 0]);
  const orifs = [F + 0.027, B - 0.052].map((x) => ({ p: orif.map((v, i) => (i ? v * 0.0615 : x)), d: orif }));
  if (!ensemble) {
    if (!opts.raccorde) p.n('16', orifs.map((q) => bouchon(q.p, q.d, 0.0068)), orif.map((v) => v * 0.05));
    const xp = xt - 0.253 > F + 0.02 ? xt - 0.253 : F + 0.03;
    p('6', aX(tourne([[0.0125, xp], [0.0375, xp], [0.0375, xp + 0.004], [0.0345, xp + 0.004], [0.0345, xp + 0.009], [0.0375, xp + 0.009], [0.0375, xp + 0.022], [0.017, xp + 0.022], [0.0125, xp + 0.017], [0.0125, xp]], 'steel', 'y', undefined, 40)), [-0.16, 0, 0]);
    p('10', aX(S.nut(0.0365, 0.014, 'zinc', { pos: [0, xp - 0.007, 0] })), [-0.2, 0, 0]);
    const s = [torique(0.0365, 0.0016, xp + 0.0065), torique(0.0372, 0.0014, B - 0.028), bague(0.0212, r + 0.0003, B - 0.024, B - 0.017, M.jointVert), bague(0.0205, r + 0.0003, B - 0.008, B - 0.002, M.joint), bague(0.0381, 0.0355, xp + 0.012, xp + 0.017, M.polymereBlanc)];
    p('18', aX(s), [-0.12, 0, 0]);
  }
  return { view: { dir: [0.5, 0.6, 1], prises: { fond: orifs[0], tige: orifs[1] }, section: { axis: 'z' } } };
}
const rotuleSeule = () => G(bague(0.0212, 0.0165, -0.0125, 0.0125, 'steel', 'y', [0, 0, 0], 30), S.lathe([[0.0128, -0.0165], [0.0148, -0.0165], [0.0168, 0], [0.0148, 0.0165], [0.0128, 0.0165], [0.0128, -0.0165]], 'chrome', { seg: 30 }));

/** P038 : vérin Ø2 po × 6 po du déflecteur. Origine : œil du fond ; œil de tige à x = L (0,368 rentré à 0,520 sorti). */
export function P038(api, opts = {}) {
  const { ensemble, L = 0.368, orif = [0, 1, 0] } = opts, p = liste(api, opts), R = 0.0318, r = 0.0159, F = 0.03, B = 0.281;
  const orifs = [F + 0.038, B - 0.036].map((x) => ({ p: orif.map((v, i) => (i ? v * 0.0465 : x)), d: orif }));
  p('2', [axeY(bague(0.0254, 0.0129, -0.0318, 0.0318, M.rouge, 'y', [0, 0, 0], 36), 'y'), bloc(0.018, F + 0.006, -0.024, 0.024, -0.021, 0.021, M.rouge, 0.004),
    axeY(tourne([[0, F], [R - 0.004, F], [R, F + 0.004], [R, B - 0.002], [R - 0.002, B], [0.021, B], [0.021, B + 0.0025], [r + 0.0004, B + 0.0025], [r + 0.0004, B - 0.01], [0, B - 0.01]], M.rouge, 'y', undefined, ensemble ? 28 : 44), 'x'),
    axeY([S.cyl(r, L - B - 0.03, 'chrome', { seg: 24, pos: [0, (L + B - 0.03) / 2, 0] }), S.cyl(0.0125, 0.035, 'steel', { seg: 20, pos: [0, L - 0.036, 0] })], 'x'),
    ...[-1, 1].map((s) => bloc(L - 0.066, L - 0.052, s * 0.0143 - 0.001, s * 0.0143 + 0.001, -0.008, 0.008, 'darkSteel')),
    ...orifs.map((q) => bossage(q.p, q.d, 0.0118, 0.018))], [-0.03, 0, 0]);
  // 1 : œil de tige tourné, deux méplats, collet fendu serré par la vis 3
  p('1', [T(S.extrude([...Array.from({ length: 25 }, (_, i) => { const a = -0.82 + (i / 24) * 1.64; return [0.0355 * Math.cos(a), 0.0355 * Math.sin(a)]; }), ...Array.from({ length: 25 }, (_, i) => { const a = PI - 0.82 + (i / 24) * 1.64; return [0.0355 * Math.cos(a), 0.0355 * Math.sin(a)]; })], 0.05, M.acier, { holes: [[0, 0, 0.0129]], bevel: 0.003 }), [L, 0, 0], [PI / 2, 0, 0]),
    axeY(tourne([[0.0126, L - 0.053], [0.0255, L - 0.053], [0.027, L - 0.0515], [0.027, L - 0.034], [0.023, L - 0.028], [0, L - 0.028]], M.acier, 'y', undefined, 36), 'x')], [0.12, 0, 0]);
  p('3', T(G(S.cyl(0.0048, 0.019, M.noir, { seg: 14 }), S.cyl(0.0027, 0.0008, 'black', { seg: 6, pos: [0, 0.0096, 0] })), [L - 0.043, 0.0185, 0]), [0.12, 0.05, 0]);
  return { view: { dir: [0.6, 0.6, 1], prises: { fond: orifs[0], tige: orifs[1] } } };
}

/** P114 : vérin de verrou Ø2,25 po × 1,88 po. Origine : dessus de la bride, sur l'axe ; tige vers le haut ; orifices vers +Z. */
export function P114(api, opts = {}) {
  const { ensemble, sortie = 0 } = opts, p = liste(api, opts), k = 0.0254 / 127; // page : 127 px/po
  const yb = (px) => (px - 915) * k; // dessus de la bride = 0
  const vq = [390, 737].map((px) => ({ p: [0, yb(px), 0.0547], d: [0, 0, 1] }));
  const carre = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * PI; return [0.0616 * Math.cos(a), 0.0616 * Math.sin(a)]; });
  p('1', [tourne([[0, yb(312)], [0.0372, yb(312)], [0.039, yb(320)], [0.039, yb(955)], [0.0325, yb(955)], [0.0325, yb(910)], [0.0287, yb(905)], [0.0287, yb(375)], [0, yb(375)]], M.rouge, 'y', undefined, ensemble ? 30 : 48),
    ty(carre, 0.013, M.rouge, { y: yb(882), trous: [[0, 0, 0.038], ...[0, 1, 2, 3].map((i) => { const a = PI / 4 + (i * PI) / 2; return [0.0505 * Math.cos(a), 0.0505 * Math.sin(a), 0.0051]; })] }),
    ...vq.map((q) => bossage(q.p, q.d, 0.0118, 0.018))], [0, -0.04, 0]);
  p('2', T(G(tourne([[0, yb(375)], [0.011, yb(375)], [0.011, yb(480)], [0.0196, yb(490)], [0.0196, yb(1090)], [0.0145, yb(1186)], [0, yb(1186)]], 'chrome', 'y', undefined, 36)), [0, sortie, 0]), [0, 0.12, 0]);
  if (!ensemble) {
    p('3', T(G(tourne([[0.011, yb(376)], [0.0284, yb(376)], [0.0284, yb(425)], [0.0258, yb(425)], [0.0258, yb(460)], [0.0284, yb(460)], [0.0284, yb(478)], [0.011, yb(478)], [0.011, yb(376)]], 'steel', 'y', undefined, 40)), [0, sortie, 0]), [0, 0.03, 0]);
    p('11', T(G(bague(0.0286, 0.0259, yb(427), yb(458), M.polymereBlanc)), [0, sortie, 0]), [0, 0.045, 0]);
    p('4', tourne([[0.0197, yb(720)], [0.0265, yb(720)], [0.0265, yb(785)], [0.0286, yb(790)], [0.0286, yb(822)], [0.0266, yb(822)], [0.0266, yb(848)], [0.0286, yb(848)], [0.0286, yb(910)], [0.0245, yb(910)], [0.0245, yb(880)], [0.0197, yb(880)], [0.0197, yb(720)]], 'brass', 'y', undefined, 40), [0, 0.07, 0]);
    p('5', G(circlip(0.0322, 0.005, yb(918), 0.0016)), [0, 0.1, 0]);
    p('7', torique(0.0276, 0.0011, yb(830)), [0, 0.055, 0]); p('8', bague(0.0285, 0.0268, yb(838), yb(846), M.polymereBlanc), [0, 0.06, 0]);
    p('9', bague(0.0228, 0.0198, yb(808), yb(832), M.jointVert), [0, 0.082, 0]); p('10', bague(0.0236, 0.0198, yb(882), yb(910), M.joint), [0, 0.09, 0]);
    p('6', G(torique(0.0276, 0.0011, yb(836)), bague(0.0286, 0.0262, yb(430), yb(440), M.joint)), [0, 0.05, 0]);
  }
  return { view: { dir: [0.7, 0.35, 1], prises: { fond: vq[0], tige: vq[1] }, section: { axis: 'x' } } };
}
