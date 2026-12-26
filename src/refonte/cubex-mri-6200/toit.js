// P02 : toit 10071900 (F01 à F06). Repère : centre du cadre de 87 × 39 po, y = 0 au bas du poteau latéral (dessus du cadre à
// 27 po), X vers le réservoir. Tubes carrés 2 × 2 × 1/4 po, tôles de 1/8 po à bords pliés à 45°.
import { S, G, T, P, PI, rad, V, fondre, rr, hss, conge, THREE } from '../cubex-mri-5200/outils.js';
import { PO, soud, tz, tx, ty } from './commun6200.js';

const Lx = 87 * PO, Lz = 39 * PO, W2 = 2 * PO, YC = 27 * PO, YA = YC - PO, xg = -Lx / 2, xd = Lx / 2, zr = Lz / 2 - PO;
const EP = PO / 8, YS = YC + 0.0008, XT = xg + (35.8125 + 3) * PO;          // XT : axe de la traverse (35 13/16 po entre tubes)
const X0 = -1.1445, X1 = 1.1705, ZB = 22.0625 * PO, PLI = 0.0365;           // tôles : 91 1/8 po hors tout, 44 1/8 po de large
const m = 'red';
// Couleurs : le même constructeur montre, sur la 5200 (couverture F01 et vues F03), des tôles de toit et une trappe noires sur un cadre et un
// support de flèche rouges ; aucune photo de la 6200 au dossier ne dit le contraire.
const mt = 'black';
/** Platine 10062101 : 6 × 2 × 3/8 po, deux trous oblongs. Longueur selon Z, hauteur selon Y, épaisseur selon X. */
const platine = () => tx(rr(6 * PO, W2, 0.004, 2), 0.375 * PO, m, { trous: [[-0.058, 0], [0.058, 0]].map(([z, y]) => rr(0.0175, 0.0125, 0.006, 4, z, y)) });
function cadre() {
  const t = (a, b, o = {}) => hss(a, b, W2, W2, m, { t: 0.25 * PO, ...o }), g = G();
  // Cadre à onglets : longs côtés et bouts ; la jonction est soudée et meulée, une ligne de soudure à 45° la marque
  for (const s of [1, -1]) {
    g.add(t([xg + 0.0005, YA, s * zr], [xd - 0.0005, YA, s * zr]));
    g.add(t([s > 0 ? xd - PO : xg + PO, YA, -zr + PO], [s > 0 ? xd - PO : xg + PO, YA, zr - PO]));
    for (const q of [1, -1]) g.add(soud([[q * (Lx / 2 - 0.004), YC + 0.0003, s * (Lz / 2 - 0.004)], [q * (Lx / 2 - W2), YC + 0.0003, s * (Lz / 2 - W2)]], 0.0045), soud([[q * (Lx / 2 - 0.004), YC - W2, s * (Lz / 2 - 0.004)], [q * (Lx / 2 - W2), YC - W2, s * (Lz / 2 - W2)]], 0.006));
  }
  g.add(t([XT, YA, -zr + PO], [XT, YA, zr - PO]));
  for (const s of [1, -1]) g.add(soud([[XT - PO, YC - W2 + 0.002, s * (zr - PO - 0.001)], [XT - PO, YC - 0.003, s * (zr - PO - 0.001)]], 0.006), soud([[XT + PO, YC - W2 + 0.002, s * (zr - PO - 0.001)], [XT + PO, YC - 0.003, s * (zr - PO - 0.001)]], 0.006));
  // Poteau central (10062112) sur sa platine, 32 po
  const yb = -0.1115;
  g.add(t([XT, yb, 0], [XT, YC - W2, 0], { haut: [1, 0, 0] }), P(platine(), [XT, yb - 0.0048, 0], [0, 0, PI / 2]));
  const ceint = (x, z, y) => soud([[x - PO, y, z - PO], [x + PO, y, z - PO], [x + PO, y, z + PO], [x - PO, y, z + PO], [x - PO, y, z - PO]], 0.0065);
  g.add(ceint(XT, 0, yb + 0.001), ceint(XT, 0, YC - W2 - 0.001));
  // Poteau latéral (10062111) et sa contreplaque 10062113 à deux trous, 7 1/2 po au-dessus du bas
  const xp = xg + W2 + PO;
  g.add(t([xp, 0, -zr], [xp, YC - W2, -zr], { haut: [1, 0, 0], creux: true }), ceint(xp, -zr, YC - W2 - 0.001));
  g.add(T(tz(rr(W2 - 0.002, 8 * PO, 0.01, 4), 0.375 * PO, m, { trous: [[0, 3.55 * PO, 0.0068], [0, -3.55 * PO, 0.0068]] }), [xp, 11.5 * PO, -zr + PO + 0.0049]), soud([[xp - 0.023, 7.7 * PO, -zr + PO + 0.002], [xp - 0.023, 15.3 * PO, -zr + PO + 0.002]], 0.006), soud([[xp + 0.023, 7.7 * PO, -zr + PO + 0.002], [xp + 0.023, 15.3 * PO, -zr + PO + 0.002]], 0.006));
  // Deux jambes inclinées à 99° (10062105), platine au bout, patte percée à 9 13/16 po du haut
  const A = [xg + PO, YC - W2 + 0.004], q = [-1.1905, 0.1005], N = [Math.cos(rad(28.36)), Math.sin(rad(28.36))];
  const u = [q[0] - A[0], q[1] - A[1]], Lu = Math.hypot(...u), d = [u[0] / Lu, u[1] / Lu], n = [-d[1], d[0]];
  for (const s of [1, -1]) {
    const z = s * zr;
    g.add(t([A[0] - d[0] * 0.012, A[1] - d[1] * 0.012, z], [q[0] + d[0] * 0.004, q[1] + d[1] * 0.004, z], { haut: [1, 0, 0] }));
    const c = [q[0] - N[0] * 0.003 + 0.002, q[1] - N[1] * 0.012, z];
    g.add(P(platine(), c, [0, 0, rad(28.36)]));
    g.add(soud([[c[0] + 0.004, c[1] + 0.022, z - PO], [c[0] + 0.004, c[1] + 0.022, z + PO]], 0.007), soud([[A[0] - PO, A[1] - 0.004, z - PO], [A[0] + PO, A[1] - 0.004, z - PO]], 0.006), soud([[A[0] - PO, A[1] - 0.004, z + PO], [A[0] + PO, A[1] - 0.004, z + PO]], 0.006));
    const p = [A[0] + d[0] * 0.262, A[1] + d[1] * 0.262], zz = s * (zr - PO - 0.0275);
    g.add(T(G(tx(rr(0.057, 0.051, 0.007, 4), 0.25 * PO, m, { trous: [[-s * 0.007, 0, 0.0115]] })), [p[0], p[1], zz], [0, 0, Math.atan2(n[1], n[0]) + PI]), soud([[p[0] - 0.004, p[1] - 0.022, s * (zr - PO)], [p[0] - 0.012, p[1] + 0.022, s * (zr - PO)]], 0.006));
    // Bout réservoir : gousset 10062110 de 3/8 po et platine inclinée comme le réservoir (20°)
    const go = [[xd - 0.064, YC - W2 + 0.001], [xd + 0.002, YC - W2 + 0.001], [xd + 0.002, YC - 0.026, 0.004], [xd + 0.016, YC - 0.026, 0.012], [xd + 0.045, 0.606, 0.012], [xd + 0.074, 0.588], [xd + 0.043, 0.502], [xd + 0.036, 0.497, 0.008]];
    g.add(tz(conge(go, 0, 4), 0.375 * PO, m, { z }));
    const pc = [xd + 0.0655, 0.5365];
    g.add(P(P(platine(), null, [PI / 2, 0, 0]), [pc[0], pc[1], z], [0, 0, rad(20.2)]));
    g.add(soud([[xd + 0.044, 0.5, z + s * 0.0055], [xd + 0.073, 0.585, z + s * 0.0055]], 0.006), soud([[xd - 0.06, YC - W2, z + s * 0.0055], [xd, YC - W2, z + s * 0.0055]], 0.006), soud([[xd - 0.06, YC - W2, z - s * 0.0055], [xd, YC - W2, z - s * 0.0055]], 0.006));
  }
  // Platine d'angle 10071903 : 14 5/8 × 7 1/8 × 3/8 po, 13/16 po sous le dessus ; deux passages de 1 9/16 po, huit trous
  const px = (a) => XT + PO + (a - 511) * 0.002773, pz = (b) => -zr + PO + (b - 92) * 0.002773;
  g.add(ty([[511, 143], [563, 92], [613, 92], [613, 133], [567, 180], [511, 180]].map(([a, b]) => [px(a), pz(b)]), 0.375 * PO, m, { y: YC - 0.8125 * PO, trous: [[px(575), pz(109), 0.02], [px(541), pz(149), 0.02], ...[[562, 112], [595, 111], [562, 131], [595, 131], [528, 152], [561, 152], [528, 172], [561, 172]].map(([a, b]) => [px(a), pz(b), 0.0064])] }));
  g.add(soud([[px(563), YC - 0.0258, pz(93)], [px(613), YC - 0.0258, pz(93)]], 0.006), soud([[px(512), YC - 0.0258, pz(143)], [px(512), YC - 0.0258, pz(180)]], 0.006));
  // Pattes 10062115 (sous le côté, à 10 1/2 po du bout) et 10062116 (côté intérieur, à 80°)
  g.add(T(tx(rr(W2 - 0.002, 3 * PO, 0.006, 3), 0.25 * PO, m, { trous: [[0, -0.02, 0.007]] }), [xd - 10.5 * PO, YC - W2 - 1.5 * PO + 0.001, zr]), soud([[xd - 10.5 * PO + 0.004, YC - W2, zr - 0.024], [xd - 10.5 * PO + 0.004, YC - W2, zr + 0.024]], 0.006));
  g.add(T(tx(rr(0.057, 0.044, 0.006, 4), 0.25 * PO, m, { trous: [[-0.006, 0, 0.0105]] }), [xd - 6.5 * PO - 0.0045, YA, zr - PO - 0.027], [0, rad(10), 0]));
  return g;
}
/** Tôle de toit : trois bords pliés à 45° (R 1/8), dégagée de 1 1/16 po le long du support de boom. s : côté du bout plié. */
function tole(xb, xj, s, trous) {
  // Section d'un bord plié : à plat puis à 45° vers le bas, hauteur hors tout 1 9/16 po
  const g = G(), bord = ZB - PLI, xf = xb - s * PLI, dz = 17.8 * PO, xn = xj + s * 1.0625 * PO;
  g.add(ty([[xj, -bord], [xj, -dz], [xn, -dz], [xn, dz], [xj, dz], [xj, bord], [xf, bord], [xf, -bord]], EP, mt, { y: YS + EP / 2, trous }));
  const e = EP * Math.SQRT1_2;
  // Bords : prismes à onglet vrai (bouts coupés à 45° au coin)
  const prisme = (p) => { const geo = new THREE.BufferGeometry(), v = [], F = [[0, 1, 2, 3], [7, 6, 5, 4], [0, 4, 5, 1], [1, 5, 6, 2], [2, 6, 7, 3], [3, 7, 4, 0]]; for (const f of F) for (const k of [0, 1, 2, 0, 2, 3]) v.push(...p[f[k]]); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); return geo; };
  const y1 = YS + EP, y0 = YS, B = PLI + 0.0005, H = PLI;
  const add = (p) => { const o = S.box(0.01, 0.01, 0.01, mt); let geo = prisme(p); const a = geo.attributes; const c = new THREE.Vector3(...p[0]).add(V(p[6])).multiplyScalar(0.5); const w = new THREE.Vector3(a.position.getX(0), a.position.getY(0), a.position.getZ(0)).sub(c); if (w.dot(new THREE.Vector3(a.normal.getX(0), a.normal.getY(0), a.normal.getZ(0))) < 0) geo = prisme([p[3], p[2], p[1], p[0], p[7], p[6], p[5], p[4]]); o.geometry = geo; g.add(o); };
  // long du bord Z (deux côtés)
  for (const q of [1, -1]) add([[xj, y1, q * bord], [xj, y1 - H, q * (bord + B)], [xj, y1 - H - e, q * (bord + B - e)], [xj, y0, q * (bord - e * 0.4)], [xf, y1, q * bord], [xf + s * B, y1 - H, q * (bord + B)], [xf + s * (B - e), y1 - H - e, q * (bord + B - e)], [xf - s * e * 0.4, y0, q * (bord - e * 0.4)]]);
  add([[xf, y1, bord], [xf + s * B, y1 - H, bord + B], [xf + s * (B - e), y1 - H - e, bord + B - e], [xf - s * e * 0.4, y0, bord - e * 0.4], [xf, y1, -bord], [xf + s * B, y1 - H, -bord - B], [xf + s * (B - e), y1 - H - e, -bord - B + e], [xf - s * e * 0.4, y0, -bord + e * 0.4]]);
  // Arrondi du pli : fine baguette de 1/8 po
  for (const q of [1, -1]) g.add(S.rod([xj, y1 - 0.0016, q * (bord - 0.0004)], [xf, y1 - 0.0016, q * (bord - 0.0004)], 0.0017, mt, 10));
  g.add(S.rod([xf - s * 0.0004, y1 - 0.0016, bord], [xf - s * 0.0004, y1 - 0.0016, -bord], 0.0017, mt, 10));
  return g;
}
/** Vis de toit 60030601 : tête ronde percée d'un trou de broche, rondelle soudée, filet 1/2-13. */
function visToit() {
  const r = 0.0066, h = 0.0155, g = G();
  g.add(S.lathe([[0, -0.019], [0.0052, -0.019], [0.0061, -0.017], [0.0061, 0], [0.0125, 0], [0.0128, 0.0004], [0.0128, 0.0024], [r, 0.0026], [r, h - 0.0012], [r - 0.0012, h], [0, h]], 'zinc', { seg: 26 }));
  g.add(T(S.cyl(0.0022, r * 2.02, 'black', { axis: 'x', seg: 12 }), [0, 0.0095, 0]));
  return g;
}
const TRAP = [0.9455, -0.352], OR = [-0.081, -0.0785];
const zb = 18.5 * PO, x4 = [-1.055, XT - 2 * PO + 0.0005, XT + 2 * PO, 1.031];

export const P02 = (api) => {
  const pt = (ref, o, e, opt) => api.part(ref, fondre(o), e, opt), tr = (l) => l.flatMap((x) => [[x, zb, 0.0072], [x, -zb, 0.0072]]);
  pt(1, cadre(), [0, 0, 0], { labelAt: [-1.13, 0.4, 0.47] });
  pt(3, tole(X0, XT - 0.0006, -1, tr(x4.slice(0, 2))), [-0.12, 0.35, 0], { labelAt: [-0.7, 0.695, 0.2] });
  pt(2, tole(X1, XT + 0.0006, 1, [...tr(x4.slice(2)), [...TRAP, 0.1], ...[1, -1].map((s) => [TRAP[0] + s * OR[0], TRAP[1] + s * OR[1], 0.0072])]), [0.12, 0.35, 0], { labelAt: [0.5, 0.695, 0.25] });
  const yt = YS + EP, e4 = (i) => [i < 4 ? -0.12 : 0.12, 0.5, 0];
  x4.flatMap((x) => [[x, -zb], [x, zb]]).forEach(([x, z], i) => pt(4, T(visToit(), [x, yt, z], [0, 0.5 + i * 1.3, 0]), e4(i), { noLabel: i > 0 }));
  // 5 : trappe ronde à deux oreilles (24022004), tenue par deux vis de toit
  const R = 4.375 * PO, a0 = Math.atan2(OR[1], OR[0]), c = [];
  for (const k of [0, 1]) {
    const a = a0 + k * PI, o = [Math.cos(a) * 0.1128, Math.sin(a) * 0.1128];
    for (let i = 0; i <= 10; i++) { const b = a - rad(75) + (rad(150) * i) / 10; c.push([o[0] + Math.cos(b) * 0.0175, o[1] + Math.sin(b) * 0.0175]); }
    for (let i = 1; i < 26; i++) { const b = a + rad(11) + (rad(158) * i) / 26; c.push([Math.cos(b) * R, Math.sin(b) * R]); }
  }
  pt(5, T(ty(c, 0.0048, mt, { trous: [[...OR, 0.0072], [-OR[0], -OR[1], 0.0072]] }), [TRAP[0], yt + 0.0026, TRAP[1]]), [0.12, 0.5, 0], { labelAt: [TRAP[0], yt + 0.01, TRAP[1]] });
  for (const s of [1, -1]) pt(4, T(visToit(), [TRAP[0] + s * OR[0], yt + 0.0052, TRAP[1] + s * OR[1]], [0, s, 0]), [0.12, 0.64, 0], { noLabel: true });
  // 6 : support de boom (10062119) : semelle posée sur la traverse, âme de 1 po à deux cornes
  const ys = YC, h = 0.375 * PO, zz = 17.6875 * PO;
  const ame = conge([[-0.31, 0], [0.31, 0], [0.345, 0.05, 0.05], [0.383, 0.112, 0.008], [0.362, 0.13, 0.008], [0.306, 0.0745, 0.006], [-0.306, 0.0745, 0.006], [-0.362, 0.13, 0.008], [-0.383, 0.112, 0.008], [-0.345, 0.05, 0.05]], 0, 5);
  pt(6, T(G(ty(rr(2.06 * PO, 2 * zz, 0.006, 3), h, m, { y: h / 2, trous: [[0, 16.92 * PO, 0.0072], [0, -16.92 * PO, 0.0072]] }), T(tx(ame, PO, m), [0, h, 0]),
    ...[1, -1].map((s) => soud([[s * 0.0135, h + 0.001, -0.306], [s * 0.0135, h + 0.001, 0.306]], 0.008))), [XT, ys, 0]), [0, 0.62, 0], { labelAt: [XT, ys + 0.08, 0.1] });
  // 7 à 9 : boulons 1/2-13 × 3 1/2 po à travers la traverse, rondelle frein et écrou dessous
  for (const s of [1, -1]) {
    const z = s * 16.92 * PO, nl = { noLabel: s < 0 };
    pt(9, T(G(T(S.bolt(0.0127, 3.5 * PO, 'zinc'), [0, 0, 0])), [XT, ys + h, z]), [0, 0.85, 0], nl);
    pt(7, T(G(T(tz([...Array.from({ length: 25 }, (_, i) => { const b = rad(8 + (i * 344) / 24); return [Math.cos(b) * 0.0112, Math.sin(b) * 0.0112]; }), ...Array.from({ length: 25 }, (_, i) => { const b = rad(352 - (i * 344) / 24); return [Math.cos(b) * 0.0067, Math.sin(b) * 0.0067]; })], 0.0031, 'zinc'), null, [PI / 2, 0, 0])), [XT, YC - W2 - 0.0016, z]), [0, -0.2, 0], nl);
    pt(8, T(S.nut(0.75 * PO, 0.4375 * PO, 'zinc'), [XT, YC - W2 - 0.0032 - 0.0056, z]), [0, -0.32, 0], nl);
  }
  return { view: { dir: [-0.75, 0.75, 1.0] } };
};
