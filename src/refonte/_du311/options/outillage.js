// Options de la TVK : P400, P402 (clé de déblocage), P404 (chaîne de 11 maillons), P406 (trousse du vérin de déblocage).
// P402 : origine sur l'axe du boulon 12 (pivot des mâchoires), manche vers +X, broches selon Z ; la tige se place dessous.
// P404 : origine au premier axe, chaîne couchée sur le côté (axes selon Y). P406, P400 : pièces posées au sol, y = 0.
// Échelles : boulon 3 de 3/4 po sur P402 (1,12 mm/px le long des axes 1,37), pas de 1 1/2 po sur P404 (voir RELEVE.md).
import { S, M, T, G, P, THREE, V, fondre, geoDe, tz, ty, tx, rr, mat, PI, rad, PO, conge, bague, disque, R, imprime } from './base.js';
import { mot, F } from './pictos.js';

const AC = 'darkSteel', FO = 'castIron';
const cercle = (x, y, r, n = 22) => [...Array(n)].map((_, i) => [x + r * Math.cos((i * 2 * PI) / n), y + r * Math.sin((i * 2 * PI) / n)]);
/** Vis six-pans entre z0 et z1, tête à z1, écrou à z0. */
const boulonZ = (d, z0, z1, x, y, { ecrou = true, rebut = 0 } = {}) => G(S.cyl(d / 2, z1 - z0 + d * 1.1, 'zinc', { axis: 'z', seg: 24, pos: [x, y, (z0 + z1) / 2 - d * 0.55 + rebut] }), S.nut(d * 1.5, d * 0.65, 'zinc', { axis: 'z', pos: [x, y, z1 + d * 0.33] }), ecrou && S.nut(d * 1.5, d * 0.85, 'zinc', { axis: 'z', pos: [x, y, z0 - d * 0.43] }));

// ---------------------------------------------------------------- P402
const J = { z: 0.033, e: 0.015 }, H10 = [0.004, 0.05], H4 = [-0.03, -0.052];
export function P402(api, opts = {}) {
  // 11 : mâchoire double forgée ; trois trous alignés en haut, becs écartés autour de la tige (axe à y = -0,155).
  const ext = conge([[-0.024, 0.052, 0.03], [0.004, 0.086, 0.034], [0.034, 0.058, 0.03], [0.036, 0.0, 0.03], [0.062, -0.034, 0.03], [0.107, -0.088, 0.016], [0.104, -0.118, 0.008], [0.078, -0.13, 0.006], [0.05, -0.098, 0.03], [0.006, -0.082, 0.05], [-0.044, -0.1, 0.03], [-0.064, -0.14, 0.006], [-0.094, -0.128, 0.008], [-0.1, -0.09, 0.03], [-0.062, -0.03, 0.04], [-0.034, 0.012, 0.03]], 0, 6);
  const nerv = conge([[-0.006, -0.03, 0.02], [0.03, -0.02, 0.02], [0.054, -0.048, 0.014], [0.088, -0.092, 0.01], [0.05, -0.084, 0.02], [0.004, -0.068, 0.03], [-0.02, -0.07, 0.014]], 0, 5), ext2 = ext.map(([x, y]) => [x * 0.985, y * 0.985 - 0.0005]);
  const trous = [cercle(...H10, 0.0082), cercle(0, 0, 0.0138), cercle(...H4, 0.0098)], m = [];
  for (const s of [-1, 1]) {
    m.push(tz(ext, J.e * 0.62, M.fonteN, { z: s * (J.z - J.e * 0.19), trous, bevel: 0.0012 }), tz(ext2, J.e * 0.4, FO, { z: s * (J.z + J.e * 0.3), trous: [...trous, nerv], bevel: 0.0012 }));
    for (const [c, r] of [[[0, 0], 0.0138], [H10, 0.0082], [H4, 0.0098]]) m.push(T(bague(r + 0.0085, r, -0.0025, 0.0025, FO, 'z', [c[0], c[1], 0], 28), [0, 0, s * (J.z + J.e / 2 + 0.002)]));
  }
  // Traverses des becs, où logent les garnitures.
  const becs = [[0.082, -0.106, rad(-55)], [-0.076, -0.115, rad(51)]];
  for (const [x, y, a] of becs) m.push(P(T(S.box(0.022, 0.024, J.z * 2 - J.e + 0.002, FO, { r: 0.004 }), [0, 0.004, 0]), [x, y, 0], [0, 0, a]));
  api.part('11', G(fondre(m)), [-0.16, -0.1, 0]);
  // 6 : garnitures moletées, deux par bec ; 5 et 13 : clavettes et leurs ressorts, dans le bec.
  const garn = geoDe(T(S.box(0.026, 0.012, 0.03, AC, { r: 0.0008 }), [0, 0, 0]), ...[...Array(7)].flatMap((_, i) => [...Array(8)].map((__, k) => P(S.box(0.0022, 0.0022, 0.0022, AC), [-0.0105 + i * 0.0035, -0.0062, -0.0124 + k * 0.0035], [PI / 4, 0, PI / 4]))));
  let i = 0; for (const [x, y, a] of becs) for (const s of [-1, 1]) {
    const at = (u, z) => [x + Math.sin(a) * -u, y + Math.cos(a) * u, z], d = [Math.sin(a) * 0.09, -Math.cos(a) * 0.09, 0], o = new THREE.Mesh(garn, mat(AC)); o.position.set(...at(-0.0125, s * 0.0162)); o.rotation.z = a; api.part('6', o, d, { noLabel: i > 0 });
    if (!opts.ensemble) { const c = S.lathe([[0, -0.0065], [0.0028, -0.0065], [0.0032, -0.006], [0.0032, 0.001], [0.0022, 0.0015], [0.0022, 0.0045], [0, 0.0045]], 'steel', { seg: 16 }); c.position.set(...at(-0.0015, s * 0.0162)); c.rotation.z = a; api.part('5', c, d.map((v) => v * 0.6), { noLabel: i > 0 }); const sp = S.spring(0.0026, 0.0006, 0.009, 6, 'zinc'); sp.position.set(...at(0.0065, s * 0.0162)); sp.rotation.z = a; api.part('13', sp, d.map((v) => v * 0.32), { noLabel: i > 0 }); }
    i++;
  }
  // 7 : manche forgé : tête fendue entre les mâchoires, bossage du boulon 3, bras en I qui s'amincit, œil au bout.
  const zt = J.z - J.e / 2 - 0.0012, tete = conge([[-0.026, 0.058, 0.026], [-0.02, 0.078, 0.02], [0.03, 0.078, 0.02], [0.07, 0.056, 0.02], [0.1, 0.05, 0.004], [0.1, -0.022, 0.004], [0.07, -0.024, 0.014], [0.02, -0.036, 0.016], [-0.024, -0.024, 0.018]], 0, 6), h = [];
  for (const s of [-1, 1]) h.push(tz(tete, 0.0135, FO, { z: s * (zt - 0.0068), trous: [cercle(...H10, 0.0082), cercle(0, 0, 0.0178)], bevel: 0.0014 }));
  h.push(tz(conge([[0.024, 0.074, 0.01], [0.066, 0.053, 0.01], [0.1, 0.048], [0.1, -0.02], [0.068, -0.022, 0.01], [0.03, -0.03, 0.01]], 0, 4), zt * 2 - 0.02, FO));
  h.push(S.lathe([[0.0108, -0.024], [0.034, -0.024], [0.037, -0.021], [0.037, 0.049], [0.034, 0.052], [0.0108, 0.052]], FO, { seg: 40, pos: [0.118, 0, 0] }), S.lathe([[0.0108, 0.052], [0.026, 0.052], [0.026, 0.0545], [0.0108, 0.0545]], 'steel', { seg: 32, pos: [0.118, 0, 0] }));
  const xb = 0.57, prof = (u) => conge([[0.13, 0.05 - u], [0.2, 0.045 - u, 0.05], [xb - 0.03, 0.034 - u, 0.05], [xb, 0.031 - u, 0.012], [xb, -0.005 + u, 0.012], [xb - 0.03, -0.008 + u, 0.05], [0.2, -0.018 + u, 0.05], [0.13, -0.022 + u]], 0, 4);
  h.push(tz(prof(0.0012), 0.017, M.fonteN)); const cadre = conge([[0.19, 0.0315, 0.012], [xb - 0.055, 0.0215, 0.01], [xb - 0.055, 0.0045, 0.008], [0.19, -0.0065, 0.012]], 0, 5);
  for (const s of [-1, 1]) h.push(tz(prof(0), 0.0125, FO, { z: s * 0.0135, trous: [cadre], bevel: 0.0016 }));
  h.push(S.lathe([[0.0128, -0.022], [0.026, -0.022], [0.0285, -0.0195], [0.0285, 0.0195], [0.026, 0.022], [0.0128, 0.022], [0.0128, -0.022]], FO, { axis: 'z', seg: 36, pos: [xb + 0.012, 0.013, 0] }));
  api.part('7', G(fondre(h)), [0.12, 0.06, 0]);
  api.part('8', bague(0.0178, 0.0128, -zt, zt, 'brass', 'z', [0, 0, 0], 28), [0.06, 0.02, 0.16]);
  // Broches : 12 (3/4 × po, pivot), 10 (goupille), 4 (axe du maillon maître).
  const L = J.z + J.e / 2 + 0.0046; api.part('12', boulonZ(0.0252, -L, L, 0, 0), [0, 0, 0.26]);
  const g10 = G(S.lathe([[0, -L - 0.01], [0.0068, -L - 0.01], [0.0078, -L - 0.0085], [0.0078, L], [0.0135, L], [0.0135, L + 0.006], [0.012, L + 0.0075], [0, L + 0.0075]], 'zinc', { axis: 'z', seg: 24, pos: [H10[0], H10[1], 0] }), goupille(0.0028, 0.03, [H10[0], H10[1], -L - 0.0055])); api.part('10', G(fondre(g10)), [0, 0, 0.2]);
  api.part('4', disque(0.0094, -L + 0.001, L - 0.001, 'steel', 'z', [...H4, 0], 28), [-0.02, 0, -0.18]);
  // 1 et 2 : ressort et son guide dans la tête ; 3 : boulon de suspension ; 9 : bielle de suspension à grand anneau.
  if (!opts.ensemble) { api.part('2', T(S.spring(0.0052, 0.0014, 0.052, 13, 'black'), [0.048, 0.047, 0]), [-0.03, 0.12, 0]); api.part('1', S.lathe([[0, 0.05], [0.0034, 0.05], [0.0036, 0.082], [0.0062, 0.0825], [0.0062, 0.088], [0.005, 0.0892], [0, 0.0892]], 'steel', { seg: 20, pos: [0.048, 0, 0] }), [-0.03, 0.2, 0]); }
  api.part('3', G(fondre(S.cyl(0.0095, 0.118, 'zinc', { seg: 24, pos: [0.118, -0.0005, 0] }), S.nut(0.0285, 0.0125, 'zinc', { pos: [0.118, 0.0608, 0] }), bague(0.0185, 0.01, -0.0405, -0.0375, 'zinc', 'y', [0.118, 0, 0], 28), bague(0.0158, 0.01, -0.0445, -0.0405, 'zinc', 'y', [0.118, 0, 0], 24), S.nut(0.0285, 0.0165, 'zinc', { pos: [0.118, -0.0528, 0] }))), [0.02, 0.18, 0]);
  const a = rad(-14), Lh = 0.2, xh = [0.118 + Math.cos(a) * Lh, -Math.sin(a) * Lh], n = [Math.sin(a), Math.cos(a)];
  const bar = [[0.024, 0.018], [0.05, 0.0115], [Lh - 0.05, 0.0115], [Lh - 0.026, 0.02], [Lh - 0.026, -0.02], [Lh - 0.05, -0.0115], [0.05, -0.0115], [0.024, -0.018]].map(([u, v]) => [0.118 + Math.cos(a) * u + n[0] * v, -Math.sin(a) * u + n[1] * v]);
  api.part('9', G(fondre(ty(conge(bar, 0.006), 0.011, FO, { y: -0.031, bevel: 0.0015 }), bague(0.027, 0.0105, -0.0372, -0.0248, FO, 'y', [0.118, 0, 0], 32), bague(0.037, 0.0262, -0.0372, -0.0248, FO, 'y', [xh[0], 0, xh[1]], 44))), [0.06, -0.16, 0]);
  return { view: { dir: [-0.55, 0.5, 1], prises: {} }, };
}
/** Goupille fendue en travers d'un axe : œil d'un côté, branches ouvertes de l'autre, le long de Y. */
function goupille(d, L, [x, y, z]) { const g = []; for (const s of [-1, 1]) g.push(S.tube([[s * d * 0.25, L / 2 + d * 2, 0], [s * d * 0.95, L / 2 + d * 1.1, 0], [s * d * 0.25, L / 2 - d * 0.2, 0], [s * d * 0.25, -L * 0.32, 0], [s * d * 1.7, -L * 0.52, 0]], d * 0.27, 'zinc', { seg: 18, radial: 7 })); return T(G(g), [x, y, z]); }

// ---------------------------------------------------------------- P404
const pas = 1.5 * PO, ep = 0.0044, NC = 11, larg = NC * ep;
/** Plaque de maillon en huit, de l'axe 0 à l'axe « pas », dans le plan XZ. */
const huit = (() => { const r = 0.0165, p = []; for (let i = 0; i <= 12; i++) { const a = rad(-128 + (256 * i) / 12); p.push([pas + Math.cos(a) * r, Math.sin(a) * r]); } p.push([pas / 2, 0.0098]); for (let i = 0; i <= 12; i++) { const a = rad(52 + (256 * i) / 12); p.push([Math.cos(a) * r, Math.sin(a) * r]); } p.push([pas / 2, -0.0098]); return p; })();
/** Maillons feuilletés entre les axes pts ([x, z]) : plaques alternées. rang : parité de départ. */
function maillons(pts, rang = 0, y0 = larg / 2 + 0.002) {
  const o = [], plaque = geoDe(ty(huit, ep * 0.93, AC));
  for (let i = 0; i < pts.length - 1; i++) { const a = Math.atan2(pts[i + 1][1] - pts[i][1], pts[i + 1][0] - pts[i][0]); for (let k = (i + rang) % 2; k < NC; k += 2) { const m = new THREE.Mesh(plaque, mat(AC)); m.position.set(pts[i][0], y0 + (k - (NC - 1) / 2) * ep, pts[i][1]); m.rotation.y = -a; o.push(m); } }
  return o;
}
const axeC = ([x, z], L = larg + 0.002, r = 0.0058, y0 = larg / 2 + 0.002) => disque(r, y0 - L / 2, y0 + L / 2, 'steel', 'y', [x, 0, z], 22);
/** Doigts qui s'emboîtent dans les maillons du bout, puis corps : le long de +X depuis l'axe, y centré. */
const doigts = (impairs) => { const r = 0.0165, p = [[0.026, r], [0.026, -r], ...[...Array(13)].map((_, i) => { const a = rad(-90 - (180 * i) / 12); return [Math.cos(a) * r, Math.sin(a) * r]; })]; return Array.from({ length: NC }, (_, k) => k).filter((k) => k % 2 === (impairs ? 1 : 0)).map((k) => ty(p, ep * 0.93, AC, { y: (k - (NC - 1) / 2) * ep, bevel: 0.0003 })); };
export function P404(api, opts = {}) {
  const pts = [[0, 0]]; let a = 0; for (let i = 0; i < 11; i++) { pts.push([pts[i][0] + Math.cos(a) * pas, pts[i][1] + Math.sin(a) * pas]); if (i > 2 && i < 9) a += rad(20); }
  const y0 = larg / 2 + 0.002, ms = 6; // l'éclisse remplace l'axe du milieu
  api.part('1', G(fondre(maillons(pts), pts.slice(1, -1).filter((_, i) => i + 1 !== ms).map((p) => axeC(p)))), [0, 0, 0]);
  api.part('7', G(fondre(S.cyl(0.0058, larg + 0.024, 'zinc', { seg: 22, pos: [pts[ms][0], y0 - 0.002, pts[ms][1]] }), S.nut(0.0185, 0.0075, 'zinc', { pos: [pts[ms][0], y0 + larg / 2 + 0.004, pts[ms][1]] }), S.nut(0.0185, 0.0085, 'zinc', { pos: [pts[ms][0], y0 - larg / 2 - 0.0048, pts[ms][1]] }))), [0, 0.12, 0]);
  // 3 : vis à doigts ; 4 : écrou à tourillons ; 2 : axe à tête.
  const rv = 0.011, vis = G(fondre(doigts(true).map((o) => T(o, null)).map((o) => P(o, [0, 0, 0], [0, PI, 0])), tx(conge([[-0.0165, -larg / 2], [0.0165, -larg / 2], [0.0165, larg / 2], [-0.0165, larg / 2]].map(([z, y]) => [z, y, 0.003])), 0.01, AC, { x: -0.031 }), S.lathe([[0.0165, -0.036], [0.013, -0.052], [rv, -0.066], [rv, -0.074]].reverse(), AC, { axis: 'x', seg: 28 }), T(S.lathe([[0, 0], ...S.thread(rv, 0, 0.088, { pitch: 0.0032 }), [0, 0.088]], AC, { seg: 26 }), [-0.072, 0, 0], [0, 0, PI / 2])));
  vis.position.set(0, y0, 0); api.part('3', vis, [-0.06, 0, 0]);
  api.part('2', G(fondre(axeC(pts[0], larg + 0.003), S.cyl(0.0085, 0.004, 'steel', { seg: 24, pos: [0, y0 + larg / 2 + 0.0035, 0] }))), [0, 0.1, 0]);
  const c = [tx(conge([[-0.03, -0.015, 0.006], [0.03, -0.015, 0.006], [0.03, 0.008, 0.012], [0.016, 0.024, 0.012], [-0.016, 0.024, 0.012], [-0.03, 0.008, 0.012]], 0, 5), 0.026, FO, { bevel: 0.0015, trous: [cercle(0, 0, rv * 1.02)] }), S.ring(0.0175, rv * 1.02, 0.007, FO, { axis: 'x', pos: [-0.0155, 0, 0], seg: 32 })];
  for (const s of [-1, 1]) c.push(P(S.cyl(0.0115, 0.018, FO, { axis: 'z', seg: 24 }), [0.002, -0.002, s * 0.036]), T(S.box(0.036, 0.013, 0.013, FO, { r: 0.004 }), [0.004, -0.0125, s * 0.024]));
  const ec = G(fondre(c)); ec.position.set(-0.118, y0, 0); ec.rotation.x = PI / 2; api.part('4', ec, [-0.14, 0, 0]);
  // 5 : maillon maître, œil simple ; 6 : son axe.
  const f = pts.at(-1), rotY = -a, mm = G(fondre(doigts(true).map((o) => o), ty([[0.0225, -0.0165], [0.034, -0.0165], [0.034, 0.0165], [0.0225, 0.0165]], larg, AC, { bevel: 0.0006 }), ty(conge([[0.03, 0.0165], [0.045, 0.0125, 0.01], [0.062, 0.0175, 0.01], [0.074, 0.0175], [0.074, -0.0175], [0.062, -0.0175, 0.01], [0.045, -0.0125, 0.01], [0.03, -0.0165]], 0, 5), larg * 0.62, AC, { bevel: 0.0008 }), bague(0.0205, 0.0096, -larg * 0.31, larg * 0.31, AC, 'y', [0.078, 0, 0], 36)));
  mm.position.set(f[0], y0, f[1]); mm.rotation.y = rotY; api.part('5', mm, [Math.cos(a) * 0.08, 0, Math.sin(a) * 0.08]); api.part('6', axeC(f, larg + 0.001), [Math.cos(a) * 0.04, 0.1, Math.sin(a) * 0.04]);
  void opts; return { view: { dir: [0.2, 1, 1], prises: {} } };
}

// ---------------------------------------------------------------- P406
/** Coupleur rapide 1/4 po le long de +X depuis la face de l'orifice. */
const coupleur = (femelle) => fondre(S.nut(0.0205, 0.008, 'zinc', { axis: 'x', pos: [0.004, 0, 0] }), femelle
  ? S.lathe([[0.0095, 0.008], [0.0095, 0.014], [0.0132, 0.0145], [0.0136, 0.016], [0.0136, 0.034], [0.0128, 0.036], [0.0092, 0.036], [0.0088, 0.026], [0, 0.026]], 'zinc', { axis: 'x', seg: 28 }) : S.lathe([[0.0088, 0.008], [0.0088, 0.013], [0.0076, 0.0135], [0.0076, 0.024], [0.0064, 0.025], [0.0064, 0.028], [0.0076, 0.029], [0.0076, 0.034], [0.006, 0.037], [0, 0.037]], 'zinc', { axis: 'x', seg: 28 }));
export function P406(api, opts = {}) {
  // Vérin à double effet, œils aux deux bouts, couché sur deux portées ; orifices 1/4 po vers le haut.
  const Rb = 0.041, y = 0.05, xa = -0.27, xf = -0.232, xt = 0.13, xo = 0.27, c = [S.lathe([[0, xf], [0.043, xf], [0.0445, xf + 0.002], [0.0445, xf + 0.03], [Rb, xf + 0.034], [Rb, xt - 0.036], [0.0455, xt - 0.032], [0.0455, xt - 0.003], [0.043, xt], [0.021, xt], [0.021, xt + 0.004], [0.0165, xt + 0.004]], M.rouge, { axis: 'x', seg: 48, pos: [0, y, 0] }), S.cyl(0.0159, xo - 0.03 - xt, 'chrome', { axis: 'x', seg: 32, pos: [(xo - 0.03 + xt) / 2, y, 0] }), S.lathe([[0, 0], [0.0225, 0], [0.024, 0.002], [0.024, 0.02], [0.018, 0.026], [0, 0.026]], 'steel', { axis: 'x', seg: 32, pos: [xo - 0.052, y, 0] })];
  for (const [x, m] of [[xa, M.rouge], [xo, 'steel']]) c.push(S.ring(0.0285, 0.0137, 0.032, m, { axis: 'z', seg: 36, pos: [x, y, 0] }), S.ring(0.0215, 0.0135, 0.035, 'steel', { axis: 'z', seg: 32, pos: [x, y, 0] })); c.push(T(S.box(0.022, 0.044, 0.03, M.rouge, { r: 0.003 }), [xa + 0.03, y, 0]), T(S.box(0.02, 0.034, 0.028, 'steel', { r: 0.003 }), [xo - 0.03, y, 0]), S.weldRing(0.027, 0.005, M.rouge, { axis: 'x', pos: [xf - 0.001, y, 0] }));
  const op = [xf + 0.052, xt - 0.054]; for (const x of op) c.push(S.lathe([[0.0145, Rb - 0.004], [0.0145, Rb + 0.0105], [0.0135, Rb + 0.0115], [0.0072, Rb + 0.0115]], M.rouge, { seg: 28, pos: [x, y, 0] }));
  api.part('7', G(fondre(c)), [0, 0, 0]);
  const top = y + Rb + 0.0115, dr = (o, x) => { const g = G(o); g.rotation.z = PI / 2; g.position.set(x, top, 0); return g; };
  api.part('5', dr(coupleur(false), op[0]), [0, 0.07, 0]); api.part('6', dr(coupleur(true), op[1]), [0, 0.07, 0]);
  // Capuchon et bouchon antipoussière, au bout de leur cordon, posés sur les coupleurs.
  const cap = G(fondre(S.lathe([[0.0085, 0.021], [0.0115, 0.021], [0.0118, 0.0225], [0.0118, 0.0405], [0.0105, 0.0425], [0, 0.0425]], 'rubber', { seg: 28 }), S.tube([[0.011, 0.038, 0], [0.024, 0.036, 0.004], [0.026, 0.016, 0.004], [0.0135, 0.0105, 0]], 0.0016, mat('plastiqueNoir'), { seg: 20, radial: 7 }), S.ring(0.0135, 0.0088, 0.003, 'rubber', { pos: [0, 0.0105, 0], seg: 24 }))), bou = G(fondre(S.lathe([[0, 0.0275], [0.0072, 0.0275], [0.0078, 0.036], [0.0128, 0.0365], [0.0128, 0.0415], [0.0115, 0.043], [0, 0.043]], mat('rougeAnsul'), { seg: 28 }), S.tube([[0.0118, 0.04, 0], [0.027, 0.037, -0.004], [0.028, 0.016, -0.004], [0.0125, 0.0105, 0]], 0.0016, mat('rougeAnsul'), { seg: 20, radial: 7 }), S.ring(0.013, 0.0095, 0.003, mat('rougeAnsul'), { pos: [0, 0.0108, 0], seg: 24 })));
  cap.position.set(op[0], top, 0); bou.position.set(op[1], top, 0); api.part('2', cap, [0, 0.14, 0]); api.part('3', bou, [0, 0.14, 0]);
  // Axes à tête et goupilles fendues dans les deux œils.
  [xa, xo].forEach((x, i) => { api.part('1', S.lathe([[0, -0.034], [0.0112, -0.034], [0.0127, -0.0325], [0.0127, 0.024], [0.019, 0.024], [0.019, 0.0295], [0.0175, 0.031], [0, 0.031]], 'zinc', { axis: 'z', seg: 32, pos: [x, y, 0] }), [0, 0, 0.12], { noLabel: i > 0 }); api.part('4', G(fondre(goupille(0.0042, 0.04, [x, y, -0.027]))), [0, 0, -0.08], { noLabel: i > 0 }); });
  void opts; return { view: { dir: [0.35, 0.5, 1], prises: { fond: R.prise([op[0], top, 0], [0, 1, 0]), tige: R.prise([op[1], top, 0], [0, 1, 0]) } } };
}

// ---------------------------------------------------------------- P400
/** Seau de graisse de 16 kg (Unirex EP 2) : métal, anse, couvercle à pattes. */
function seau() {
  const et = imprime('unirex', 0.36, 0.17, (g, W, H) => { const k = W / 100; g.save(); g.scale(k, k); const h = H / k; F(g, `M0 0H100V${h}H0Z`, '#1f4e9c'); F(g, `M0 0H100V7H0Z M0 ${h - 7}H100V${h}H0Z`, '#d8261c'); mot(g, 'UNIREX EP 2', 50, h * 0.42, 13, '#fff', { al: 'center', gras: '700' }); mot(g, 'GRAISSE / GREASE   16 kg', 50, h * 0.68, 5, '#fff', { al: 'center' }); g.restore(); });
  et.geometry = new THREE.CylinderGeometry(0.1432, 0.1412, 0.17, 24, 1, true, -1.26, 2.52); et.position.y = 0.17;
  const c = [S.lathe([[0, 0.004], [0.13, 0.004], [0.136, 0], [0.138, 0.004], [0.138, 0.01], [0.1405, 0.1], [0.143, 0.255], [0.1465, 0.262], [0.143, 0.27], [0.1445, 0.33]], 'white', { seg: 56 }), S.lathe([[0.1445, 0.32], [0.152, 0.32], [0.153, 0.324], [0.153, 0.338], [0.15, 0.342], [0.138, 0.342], [0.136, 0.336], [0, 0.336]], 'white', { seg: 56 }), ...[...Array(20)].map((_, i) => { const a = (i * PI) / 10; return S.box(0.004, 0.02, 0.03, 'white', { r: 0.0012, pos: [Math.cos(a) * 0.1535, 0.329, Math.sin(a) * 0.1535], rot: [0, -a, 0] }); })];
  for (const s of [-1, 1]) c.push(S.cyl(0.013, 0.01, 'zinc', { axis: 'x', seg: 20, pos: [s * 0.146, 0.29, 0] })); const an = []; for (let i = 0; i <= 18; i++) { const a = (PI * i) / 18; an.push([Math.cos(a) * 0.156, 0.29 - Math.sin(a) * 0.075, Math.sin(a) * 0.158]); } c.push(S.tube(an, 0.0024, 'zinc', { seg: 40, radial: 8 }), S.cyl(0.008, 0.09, 'black', { axis: 'x', seg: 16, pos: [0, 0.2155, 0.1605] }));
  return G(fondre(c), et);
}
/** Coffre d'outillage en tôle, si la trousse n'est pas encore modélisée. */
const coffre = () => G(fondre(tz(rr(0.42, 0.17, 0.004, 3, 0, 0.09), 0.2, M.rouge, { bevel: 0.002 }), T(S.box(0.428, 0.03, 0.208, M.rouge, { r: 0.004 }), [0, 0.18, 0]), ...[-0.12, 0.12].map((x) => T(S.box(0.028, 0.04, 0.006, 'zinc', { r: 0.001 }), [x, 0.16, 0.106])), S.tube([[-0.06, 0.196, 0], [-0.06, 0.225, 0], [0.06, 0.225, 0], [0.06, 0.196, 0]], 0.005, 'black', { sharp: true, seg: 24, radial: 10 })));
export function P400(api, opts = {}) {
  if (opts.ensemble) { const s = api.sub('P412', opts); api.part('9', s, null); return { view: { prises: s.userData.view?.prises || {} } }; }
  const sub = (id) => { try { return api.sub(id); } catch { return coffre(); } }, poseSol = (ref, o, x, z, ry = 0, rx = 0) => { o.rotation.set(rx, ry, 0); o.position.set(x, 0, z); o.updateMatrixWorld(true); const b = new THREE.Box3().setFromObject(o), c = b.getCenter(new THREE.Vector3()); o.position.set(x + (x - c.x), -b.min.y, z + (z - c.z)); api.part(ref, o, [0, 0.15, 0.1]); };
  poseSol('1', seau(), -1.05, 0.15, -0.3); poseSol('2', sub('P402'), -0.42, 0.0, 0, 0); poseSol('3', sub('P404'), -0.38, 0.42);
  const y0 = larg / 2 + 0.002; api.part('4', G(fondre(T(boulonZ(0.0116, 0, larg + 0.014, 0, 0), [0, 0.0093, 0]))).translateX(0.02).translateZ(0.44), [0, 0.1, 0.1]);
  const ct = [[0, 0], [pas, 0], [2 * pas, 0]]; api.part('5', T(G(fondre(maillons(ct, 0, y0), axeC(ct[1]))), [0.09, 0, 0.46]), [0, 0.1, 0.1]);
  poseSol('6', sub('P406'), 0.62, 0.66); poseSol('7', sub('P408'), 0.42, -0.02); poseSol('8', sub('P410'), 1.3, 0.2);
  const s = sub('P412'); s.position.set(0, 0, -2.35); api.part('9', s, [0, 0, -0.3]);
  return { view: { dir: [0, 0.8, 1], prises: {} } };
}
