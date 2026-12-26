// P488 : accessoires du pont arrière, bâtis à leur place dans le repère de la machine (relevés par les deux vues de P488).
import { S, THREE, PI, M, R, yt, G, T, fondre, tole, bloc, hss, cylE, vis, arrondi, rect, nappe, mat } from './commun.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/** Isolateur de vibration : platine losange, cloche de caoutchouc, goujon et écrou. */
const isolateur = (e) => fondre(tole('y', arrondi([[-0.045, 0, 0.012], [-0.014, -0.03, 0.012], [0.014, -0.03, 0.012], [0.045, 0, 0.012], [0.014, 0.03, 0.012], [-0.014, 0.03, 0.012]], 0, e ? 2 : 5), 0.002, 0.004, 'black', [[-0.034, 0, 0.0042], [0.034, 0, 0.0042]]),
  S.lathe([[0.027, 0.004], [0.027, 0.012], [0.022, 0.026], [0.016, 0.03], [0, 0.03]], 'rubber', { seg: e ? 16 : 32 }), S.ring(0.0165, 0.005, 0.004, 'zinc', { axis: 'y', seg: 24, pos: [0, 0.032, 0] }), T(S.nut(0.016, 0.008, 'zinc'), [0, 0.038, 0]), S.cyl(0.0048, 0.018, 'zinc', { seg: 10, pos: [0, 0.047, 0] }));
/** Feu à DEL rond de 4 po dans son anneau de caoutchouc, face vers −X. */
function feu(rouge, e) {
  const o = [T(S.lathe([[0.049, -0.02], [0.0565, -0.02], [0.0605, -0.004], [0.0605, 0.004], [0.056, 0.009], [0.0505, 0.006], [0.0505, -0.02]], 'rubber', { seg: e ? 24 : 48 }), [0, 0, 0], [0, 0, PI / 2]),
    T(S.lathe([[0, 0.0065], [0.03, 0.0062], [0.046, 0.003], [0.0505, -0.002], [0.0505, -0.018], [0, -0.018]].reverse(), rouge ? 'red' : 'white', { seg: e ? 24 : 48 }), [0, 0, 0], [0, 0, PI / 2])];
  if (!e) for (const [n, q] of [[1, 0], [6, 0.016], [12, 0.032]]) for (let i = 0; i < n; i++) { const a = (i / n) * 2 * PI; o.push(cylE('x', -0.0078, -0.004, 0.0044, q * Math.cos(a), q * Math.sin(a), rouge ? 'red' : 'chrome', 12)); }
  return fondre(o);
}
/** Grille ronde du ventilateur : anneaux concentriques soudés sur des rayons, moyeu ; plan XY, face −Z. */
function grille(r, e) {
  const l = [], n = 22, tr = (g) => l.push(g.index ? g.toNonIndexed() : g);
  for (let i = 0; i < n; i++) { const q = 0.052 + ((r - 0.058) * i) / (n - 1); tr(new THREE.TorusGeometry(q, 0.0026, e ? 3 : 6, e ? Math.max(18, Math.round(q * 150)) : Math.max(28, Math.round(q * 260)))); }
  for (let i = 0; i < 12; i++) { const g = new THREE.CylinderGeometry(0.0032, 0.0032, r - 0.03, e ? 5 : 8); g.translate(0, (r + 0.03) / 2, 0); g.rotateZ((i / 12) * 2 * PI); g.translate(0, 0, 0.0045); tr(g); }
  const h = new THREE.CylinderGeometry(0.034, 0.034, 0.005, e ? 18 : 32); h.rotateX(PI / 2); tr(h);
  for (const g of l) for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  return new THREE.Mesh(mergeGeometries(l, false), M.ajoure);
}

export function P488(api, { ensemble: e = false } = {}) {
  const { part } = api, n = e ? 3 : 7, sg = e ? 12 : 24, cote = [1, -1];
  // 9 : poteaux à crochets, tube de 3 po enfilé dans le coin du châssis, collier et deux crochets de 1 po
  const PX = -4.14, PZ = 0.881;
  cote.forEach((s, i) => part('9', fondre(cylE('y', 1.105, 2.045, 0.0385, PX, s * PZ, R, e ? 20 : 40), cylE('y', 2.0445, 2.048, 0.036, PX, s * PZ, R, e ? 20 : 40), cylE('y', 1.085, 1.118, 0.0455, PX, s * PZ, R, e ? 20 : 40), cylE('y', 0.925, 1.085, 0.0385, PX, s * PZ, R, e ? 20 : 40), e ? null : vis([[PX - 0.0385, 0.96, s * PZ], [PX - 0.0385, 1.05, s * PZ]].map((p) => p), 0.0127, { axis: 'x' }),
    [1.714, 1.17].flatMap((y) => [S.tube([[PX - 0.03, y, s * PZ], [PX - 0.13, y, s * PZ], [PX - 0.18, y + 0.012, s * PZ], [PX - 0.22, y + 0.05, s * PZ], [PX - 0.232, y + 0.10, s * PZ], [PX - 0.232, y + 0.305, s * PZ]], 0.0167, R, { seg: e ? 18 : 44, radial: e ? 9 : 18, tension: 0.35, ends: 'none' }), T(new THREE.Mesh(new THREE.SphereGeometry(0.0167, sg, 6, 0, 2 * PI, 0, PI / 2), mat(R)), [PX - 0.232, y + 0.305, s * PZ], null, [1, 0.35, 1])])), [-0.15, 0.35, s * 0.2], { noLabel: i > 0 }));

  // 10, 11 : jupes latérales sous le pare-chocs ; 8 : broches
  const jupe = (s) => {
    const x0 = -2.70, x1 = -3.40, x2 = -4.02, zb = 0.892, dz = 0.036, th = Math.atan(dz / (x1 - x2)), L = (x1 - x2) / Math.cos(th), ep = 0.0048, lum = (x, y) => arrondi([[x - 0.062, y - 0.016], [x + 0.062, y - 0.016], [x + 0.062, y + 0.016], [x - 0.062, y + 0.016]], 0.0155, e ? 2 : 5).reverse();
    const o = [tole('z', [[x1, 0.55], [x0, 0.55], [x0, 1.025], [x1, 1.025]], s * zb, ep, R, [lum(-2.905, 0.945), lum(-3.285, 0.945)])];
    const h = G(tole('z', [[-L, 0.765], [0, 0.55], [0, 1.025], [-L, 1.025]], 0, ep, R)); T(h, [x1, 0, s * zb], [0, -s * th, 0]); o.push(h);
    o.push(bloc(x0 - ep, x0, 0.55, 1.025, s * (zb - 0.03), s * zb, R), bloc(x1, x0, 0.55, 0.5548, s * (zb - 0.03), s * zb, R), bloc(x2, x1, 1.02, 1.025, s * (zb - 0.055), s * (zb - 0.02), R));
    const p = tole('z', [[-L, 0.765], [0, 0.55], [0, 0.555], [-L, 0.77]], 0, 0.03, R); T(p, [x1, 0, s * (zb - 0.014)], [0, -s * th, 0]); o.push(p);
    for (const [x, y] of [[-2.735, 0.572], [-3.385, 0.57]]) o.push(tole('x', arrondi([[s * 0.885, y - 0.02], [s * 0.934, y - 0.02, 0.016], [s * 0.934, y + 0.02, 0.016], [s * 0.885, y + 0.02]], 0, n), x, 0.006, R, [[s * 0.916, y, 0.0075]]));
    for (const x of [-2.80, -3.72]) o.push(bloc(x - 0.02, x + 0.02, 0.985, 0.991, s * (zb - 0.045 - (x < x1 ? 0.02 : 0)), s * (zb - 0.002 - (x < x1 ? 0.02 : 0)), R));
    return fondre(o);
  };
  part('10', jupe(-1), [0, -0.1, -0.45]); part('11', jupe(1), [0, -0.1, 0.45]);
  let k = 0;
  for (const s of cote) for (const x of [-2.80, -3.72]) { const z = s * (0.87 - (x < -3.4 ? 0.02 : 0)); part('8', fondre(S.tube([[x, 0.945, z], [x, 1.035, z], [x + 0.008, 1.052, z], [x + 0.045, 1.054, z]], 0.0064, 'zinc', { seg: 24, radial: e ? 6 : 12, tension: 0.2 }), S.ring(0.0115, 0.0064, 0.003, 'zinc', { axis: 'y', seg: 16, pos: [x, 0.9925, z] })), [0, 0.12, s * 0.45], { noLabel: k++ > 0 }); }

  // 18 : carénage du ventilateur et sa grille
  const cx = -3.25, cy = 1.348, ra = 0.332, z0 = -0.874, z1 = -0.68, yb = 1.06, arc = Array.from({ length: (e ? 18 : 40) + 1 }, (_, i) => { const a = -0.10 + ((PI + 0.2) * i) / (e ? 18 : 40); return [cx + ra * Math.cos(a), cy + ra * Math.sin(a)]; });
  const pied = (q) => [[cx + q * 0.352, 1.24], [cx + q * 0.372, 1.15], [cx + q * 0.40, yb]], ct = [...pied(1).reverse(), ...arc, ...pied(-1)];
  const carene = [tole('z', ct, z0 + 0.0015, 0.003, R, [Array.from({ length: e ? 40 : 80 }, (_, i) => { const a = (-i / (e ? 40 : 80)) * 2 * PI; return [cx + 0.304 * Math.cos(a), Math.max(cy + 0.304 * Math.sin(a), yb + 0.004)]; })]),
    nappe(ct.map(([x, y]) => [[x, y, z0], [x, y, z1]]), 0.003, R, [cx, cy - 0.1, -0.78]), T(grille(0.31, e), [cx, cy, z0 - 0.0035])];
  for (const q of [1, -1]) carene.push(bloc(cx + q * 0.398, cx + q * 0.455, yb, yb + 0.005, z0 + 0.03, z1, R, 0.001), e ? null : vis([[cx + q * 0.43, yb + 0.005, z0 + 0.06], [cx + q * 0.43, yb + 0.005, z1 - 0.03]], 0.0095));
  part('18', fondre(carene), [0, 0.2, -0.75]);
  // 17 : garde-courroie en goutte derrière le ventilateur
  const g1 = [-3.24, 1.14, 0.15], g2 = [-2.95, 0.80, 0.12], an = Math.atan2(g2[1] - g1[1], g2[0] - g1[0]), arcG = ([x, y, r], a0, a1) => Array.from({ length: (e ? 8 : 20) + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (e ? 8 : 20); return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
  const gc = [...arcG(g1, an + PI / 2, an + 1.5 * PI), ...arcG(g2, an - PI / 2, an + PI / 2)];
  part('17', fondre(tole('z', gc, -0.655, 0.0034, R, e ? [] : [[g1[0], g1[1], 0.035]]), nappe([...gc, gc[0]].map(([x, y]) => [[x, y, -0.655], [x, y, -0.56]]), 0.0034, R, [-3.1, 0.97, -0.6]), bloc(-3.16, -3.10, 1.215, 1.221, -0.655, -0.57, R)), [0.1, 0, -0.35]);
  // 19 : socle du moteur 75 HP ; 2 : support du dévidoir ; 16 : plaque arrondie
  part('19', tole('y', arrondi([[-3.46, -0.47], [-3.28, -0.47], [-3.26, -0.43], [-3.16, -0.43], [-3.14, -0.47], [-3.04, -0.47], [-3.04, -0.13], [-3.14, -0.13], [-3.16, -0.17], [-3.34, -0.17], [-3.36, -0.13], [-3.46, -0.13]], 0.012, n), 0.93, 0.0254, R, [arrondi([[-3.39, -0.40], [-3.12, -0.40], [-3.12, -0.21], [-3.39, -0.21]], 0.02, n).reverse(), ...(e ? [] : [[-3.435, -0.43, 0.009], [-3.435, -0.17, 0.009], [-3.065, -0.43, 0.009], [-3.065, -0.17, 0.009], [-3.435, -0.39, 0.0065], [-3.065, -0.39, 0.0065], [-3.065, -0.21, 0.0065]])]), [0, -0.25, 0]);
  const dx = -3.348, dz = 0.42;
  part('2', fondre(tole('y', rect(dx - 0.13, dz - 0.13, dx + 0.13, dz + 0.13, 0.01), 1.175, 0.0127, R, [rect(dx - 0.045, dz - 0.045, dx + 0.045, dz + 0.045, 0.015).reverse(), ...(e ? [] : [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => [dx + a * 0.108, dz + b * 0.108, 0.0075]))]), tole('y', rect(dx - 0.05, dz - 0.115, dx + 0.17, dz + 0.115, 0.02), 0.812, 0.0191, R, e ? [] : [[-0.025, -0.09], [0.145, -0.09], [0.145, 0.09], [-0.025, 0.09]].map(([a, b]) => [dx + a, dz + b, 0.009])),
    ...[-0.07, 0.07].map((z) => tole('z', arrondi([[dx - 0.10, 1.169], [dx + 0.07, 1.169], [dx + 0.15, 0.82], [dx - 0.03, 0.82], [dx - 0.035, 1.02, 0.05]], 0, n), dz + z, 0.0095, R)), T(bloc(-0.005, 0.005, -0.178, 0.178, -0.066, 0.066, R), [dx + 0.108, 0.9945, dz], [0, 0, Math.atan2(0.08, 0.349)])), [0, 0.3, 0]);
  part('16', tole('x', arrondi([[0.05, 0.94], [0.40, 0.94], [0.40, 1.24, 0.17], [0.40, 1.35, 0.17], [0.05, 1.35, 0.17], [0.05, 1.2]], 0.004, e ? 5 : 12), -2.995, 0.0048, R), [0.3, 0, 0.1]);

  // 14 : guide-câble à rouleaux ; 3 : sangle de guide ; 12 : poignée ; 15 : échelle à rouleaux de l'avant
  const xg = -4.015, zg = [0.46, 0.695], rouleau = (axe, a, b, r, u, v) => [cylE(axe, a, b, r, u, v, 'steel', sg), cylE(axe, a - 0.02, b + 0.02, 0.0065, u, v, 'zinc', 10)];
  part('14', fondre(...zg.map((z, i) => [bloc(xg - 0.045, xg + 0.045, 0.99, 1.86, z - 0.003, z + 0.003, R, 0.001), bloc(xg - 0.045, xg - 0.04, 0.99, 1.86, z, z + (i ? -0.025 : 0.025), R), bloc(xg + 0.04, xg + 0.045, 0.99, 1.86, z, z + (i ? -0.025 : 0.025), R)]), bloc(xg - 0.045, xg + 0.045, 0.985, 0.991, zg[0], zg[1], R), bloc(xg - 0.045, xg + 0.045, 1.859, 1.865, zg[0], zg[1], R),
    rouleau('z', zg[0] + 0.004, zg[1] - 0.004, 0.018, xg, 1.80), rouleau('z', zg[0] + 0.004, zg[1] - 0.004, 0.018, xg, 1.055), rouleau('y', 1.08, 1.775, 0.018, xg + 0.012, zg[0] + 0.055), rouleau('y', 1.08, 1.775, 0.018, xg + 0.012, zg[1] - 0.055), e ? null : vis(zg.flatMap((z) => [[xg + 0.03, 1.865, z + (z < 0.5 ? 0.03 : -0.03)], [xg - 0.03, 1.865, z + (z < 0.5 ? 0.03 : -0.03)]]), 0.0095)), [-0.35, 0, 0]);
  part('3', fondre(tole('y', arrondi([[-4.06, 0.45], [-3.99, 0.42], [-3.90, 0.14], [-3.82, 0.05], [-3.775, 0.06], [-3.77, 0.40], [-3.95, 0.705], [-4.06, 0.705]].reverse(), 0.012, n), 1.8725, 0.0064, R, [arrondi([[-4.03, 0.56], [-3.99, 0.56], [-3.99, 0.575], [-4.03, 0.575]], 0.007, 3).reverse()]), bloc(-3.776, -3.770, 1.80, 1.872, 0.07, 0.30, R, 0.001), bloc(-3.94, -3.934, 1.83, 1.872, 0.45, 0.60, R, 0.001)), [-0.25, 0.3, 0]);
  part('12', fondre(S.tube([[-4.05, 1.883, 0.475], [-4.15, 1.883, 0.475], [-4.172, 1.883, 0.495], [-4.172, 1.883, 0.66], [-4.15, 1.883, 0.68], [-4.05, 1.883, 0.68]], 0.0064, R, { seg: e ? 30 : 70, radial: e ? 6 : 12, tension: 0.12 }), bloc(-4.075, -4.045, 1.876, 1.8795, 0.46, 0.695, R, 0.001)), [-0.4, 0.35, 0]);
  const xe = -2.712, ze = [0.38, 0.648];
  part('15', fondre(...ze.map((z, i) => [bloc(xe - 0.022, xe + 0.022, 0.965, 1.925, z - 0.0048, z + 0.0048, R, 0.002), bloc(xe - 0.022, xe - 0.017, 0.965, 1.925, z, z + (i ? -0.02 : 0.02), R)]), ...[0.985, 1.905].map((y) => tole('x', [[ze[0], y - 0.018], [ze[1], y - 0.018], [ze[1], y + 0.018], [ze[0], y + 0.018]], xe - 0.02, 0.0048, R, e ? [] : [[0.45, y, 0.006], [0.514, y, 0.006], [0.578, y, 0.006]])), ...[1.48, 1.235, 1.06].map((y) => rouleau('z', ze[0] + 0.006, ze[1] - 0.006, 0.019, xe, y)), e ? null : [1.48, 1.235, 1.06].flatMap((y) => [T(S.nut(0.019, 0.01, 'zinc', { axis: 'z' }), [xe, y, ze[1] + 0.01]), T(S.nut(0.019, 0.01, 'zinc', { axis: 'z' }), [xe, y, ze[0] - 0.01])])), [0.5, 0, 0]);

  // 5 : pare-chocs marchepied ; 6 : tôle de marche ; 13 : marche escamotable jaune
  const bp = [[-4.095, 0.475], [-4.225, 0.41], [-4.30, 0.31], [-4.30, -0.31], [-4.225, -0.41], [-4.095, -0.475]], lp = arrondi(bp.map(([x, z], i) => [x, z, i > 0 && i < 5 ? 0.04 : 0]), 0, n);
  part('5', fondre(nappe(lp.map(([x, z]) => [[x, 0.745, z], [x, 0.797, z]]), 0.0095, R, [-4.12, 0.77, 0]), bloc(-4.10, -4.09, 0.735, 0.855, -0.475, 0.475, R, 0.002), ...[-0.485, 0.485].map((z) => T(G(tole('z', arrondi([[-4.155, 0.735], [-4.085, 0.735], [-4.085, 0.865], [-4.155, 0.865]], 0.034, n), 0, 0.0127, R, e ? [] : [[-4.12, 0.765, 0.008], [-4.12, 0.835, 0.008]])), [0, 0, z])), ...[-0.2, 0.2].map((z) => bloc(-4.295, -4.10, 0.75, 0.79, z - 0.004, z + 0.004, R)), e ? null : vis([-0.42, -0.14, 0.14, 0.42].map((z) => [-4.10, 0.828, z]).map(([x, y, z]) => [-x, y, -z]), 0.0127, { axis: 'x' }).rotateY(PI)), [-0.4, -0.05, 0]);
  const tr = []; for (let i = 0; i < 17; i++) for (let j = 0; j < 4; j++) { const z = -0.40 + i * 0.05, x = -4.265 + j * 0.043; if (Math.abs(z) < 0.31 + (x + 4.28) * 0.95) tr.push([x, z, 0.0095]); }
  part('6', fondre(tole('y', arrondi([[-4.10, 0.455], [-4.218, 0.395], [-4.288, 0.30], [-4.288, -0.30], [-4.218, -0.395], [-4.10, -0.455]], 0.012, n), 0.7995, 0.0048, 'galva', e ? tr.map(([x, z, r]) => rect(x - r, z - r, x + r, z + r).reverse()) : tr), e ? null : vis([[-4.115, 0.802, 0.43], [-4.115, 0.802, -0.43], [-4.27, 0.802, 0.28], [-4.27, 0.802, -0.28]], 0.0095, { tete: 'button', rondelle: false })), [-0.4, 0.2, 0]);
  part('13', fondre(...[-0.25, 0.25].map((z) => [cylE('y', 0.505, 0.742, 0.0145, -4.337, z, 'safety', sg), cylE('y', 0.68, 0.742, 0.021, -4.337, z, 'safety', sg), cylE('y', 0.4845, 0.512, 0.021, -4.337, z, 'safety', sg), bloc(-4.342, -4.332, 0.735, 0.785, z - 0.016, z + 0.016, 'safety', 0.003), cylE('x', -4.35, -4.295, 0.0065, 0.768, z, 'zinc', 12)]), hss([-4.337, 0.474, -0.31], [-4.337, 0.474, 0.31], 0.062, 0.021, 'safety', { r: 0.003 }), ...Array.from({ length: e ? 0 : 16 }, (_, i) => bloc(-4.36, -4.314, 0.4845, 0.4865, -0.28 + i * 0.0365, -0.268 + i * 0.0365, 'black'))), [-0.55, -0.15, 0]);

  // feux : 24 pattes, 25 rouges, 26 blancs
  cote.forEach((s, i) => {
    part('24', fondre(tole('x', arrondi([[s * 0.685, 0.822], [s * 0.83, 0.822], [s * 0.83, 0.975], [s * 0.685, 0.975]], 0.012, n), -4.028, 0.0048, R, [Array.from({ length: e ? 20 : 40 }, (_, j) => { const a = (-j / (e ? 20 : 40)) * 2 * PI * s; return [s * 0.757 + 0.053 * Math.cos(a), 0.90 + 0.053 * Math.sin(a)]; })]), bloc(-4.026, -3.96, 0.822, 0.827, s * 0.685, s * 0.83, R, 0.001)), [-0.15, 0, s * 0.15], { noLabel: i > 0 });
    part('25', T(feu(true, e), [-4.034, 0.90, s * 0.757]), [-0.32, 0, s * 0.15], { noLabel: i > 0 }); part('26', T(feu(false, e), [-4.034, 0.885, s * 0.565]), [-0.32, 0, s * 0.05], { noLabel: i > 0 });
    // 4 : tôles pliées des feux blancs, côté centre
    part('4', fondre(tole('x', arrondi([[s * 0.375, 0.86], [s * 0.49, 0.86], [s * 0.49, 0.965], [s * 0.375, 0.965]], 0.008, n), -4.00, 0.0048, R, e ? [] : [[s * 0.395, 0.945, 0.0065], [s * 0.47, 0.945, 0.0065]]), bloc(-4.0, -3.93, 0.858, 0.863, s * 0.395, s * 0.47, R, 0.001)), [-0.15, 0.1, 0], { noLabel: i > 0 });
  });
  // 7 : capot du pare-chocs arrière
  part('7', fondre(T(G(bloc(-0.075, 0.075, -0.0024, 0.0024, -0.13, 0.13, R, 0.001)), [-3.965, 0.995, 0], [0, 0, 0.35]), bloc(-3.898, -3.893, 0.94, 1.022, -0.13, 0.13, R, 0.001), bloc(-4.038, -4.033, 0.90, 0.972, -0.13, 0.13, R, 0.001)), [-0.1, 0.25, 0]);

  // 20 : boîtier de la caméra de déplacement, sur le bord arrière du toit
  const bx = -3.93, by = yt(-3.93) + 0.002;
  part('20', fondre(bloc(bx - 0.040, bx + 0.040, by + 0.083, by + 0.087, -0.044, 0.044, R, 0.001), bloc(bx - 0.040, bx + 0.040, by - 0.002, by + 0.083, 0.041, 0.044, R), bloc(bx - 0.040, bx + 0.040, by - 0.002, by + 0.083, -0.044, -0.041, R), tole('x', [[-0.044, by - 0.004], [0.044, by - 0.004], [0.044, by + 0.087], [-0.044, by + 0.087]], bx - 0.0415, 0.003, R, [[0, by + 0.045, 0.024]]), tole('x', [[-0.042, by - 0.001], [0.042, by - 0.001], [0.042, by + 0.083], [-0.042, by + 0.083]], bx + 0.039, 0.003, 'black'), e ? null : vis([[bx - 0.033, by + 0.087, 0.036], [bx - 0.033, by + 0.087, -0.036], [bx + 0.033, by + 0.087, 0.036], [bx + 0.033, by + 0.087, -0.036]], 0.005, { rondelle: false })), [-0.1, 0.4, 0]);
  // 21, 22 : supports de l'extincteur automatique
  part('21', fondre(tole('y', arrondi([[-3.91, -0.33], [-3.84, -0.42], [-3.64, -0.42], [-3.57, -0.33], [-3.57, -0.18], [-3.64, -0.09], [-3.84, -0.09], [-3.91, -0.18]], 0.01, n), 1.055, 0.0064, R, e ? [] : [[-3.86, -0.35, 0.0055], [-3.62, -0.35, 0.0055], [-3.62, -0.16, 0.0055], [-3.86, -0.16, 0.0055]]), bloc(-3.78, -3.70, 0.94, 1.052, -0.30, -0.294, R), bloc(-3.78, -3.70, 0.94, 0.946, -0.36, -0.294, R)), [-0.1, 0.25, -0.1]);
  part('22', fondre(tole('y', rect(-3.80, -0.735, -3.66, -0.50, 0.004), 1.63, 0.0048, R, e ? [] : [[-3.78, -0.715, 0.004], [-3.68, -0.715, 0.004], [-3.78, -0.52, 0.004], [-3.68, -0.52, 0.004]]), tole('x', [[-0.735, 1.36], [-0.50, 1.36], [-0.50, 1.628], [-0.735, 1.628]], -3.6625, 0.0048, R, e ? [] : [[-0.71, 1.38, 0.004], [-0.525, 1.38, 0.004], [-0.71, 1.60, 0.004], [-0.525, 1.60, 0.004]]), bloc(-3.665, -3.62, 1.36, 1.68, -0.7398, -0.735, R, 0.001)), [-0.1, 0.35, -0.15]);
  // 1, 23 : isolateurs et cales du coffret haute tension
  const iso = [[-3.80, 1.868, 0.371, 1], [-3.80, 1.868, -0.371, 1], [-4.0, 0.945, 0.2, 0], [-4.0, 0.945, -0.2, 0], [-3.90, 0.985, 0.14, 0], [-3.90, 0.985, -0.14, 0]];
  iso.forEach(([x, y, z, h], i) => part('1', T(isolateur(e), h ? [x - 0.012, y, z] : [x, y, z], h ? [0, 0, PI / 2] : null), h ? [-0.35, 0.05, 0] : [0, 0.25, 0], { noLabel: i > 0 }));
  cote.forEach((s, i) => part('23', tole('x', arrondi([[s * 0.371 - 0.065, 1.838], [s * 0.371 + 0.065, 1.838], [s * 0.371 + 0.065, 1.898], [s * 0.371 - 0.065, 1.898]], 0.008, n), -3.80, 0.0127, R, e ? [] : [[s * 0.371 - 0.05, 1.868, 0.0068], [s * 0.371 + 0.05, 1.868, 0.0068]]), [-0.22, 0, 0], { noLabel: i > 0 }));
  return { view: { dir: [-1, 0.55, 0.9] } };
}
