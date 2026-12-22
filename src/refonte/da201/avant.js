// P12 : support de valves à l'avant (plaque des leviers, garde à phares). P13 : flèche horizontale coulissante
// (« boom ») sous le plateau, avec son vérin de 60 po de course : elle avance la grue, qui tient à son bout.
import { S, M, PO, at, fus, serie, conge, rect, tole, bte, cyl, barre, boulon, boulons, soud, cintre, deco, grp } from './outils.js';
import { prise } from '../_commun/raccords.js';

export const XS = 2.0, ZS = -0.08;            // plaque avant : abscisse, milieu en travers
export const FY = 0.5, FC = 0.076;            // flèche : axe, demi-côté (6 po)
export const XG = 1.7, ZG = -0.06;            // axe de la grue sur le bout de la flèche

/** Traversée de cloison de la conduite de pression, sur la petite équerre à gauche du col (photo de face). */
export const UNION = { bas: prise([1.955, 0.343, -0.178], [0, -1, 0]), haut: prise([1.955, 0.392, -0.178], [0, 1, 0]) };

export const P12 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k);
  const cont = [[-0.31, 1.06], [-0.31, 0.697], [-0.135, 0.544], [-0.135, 0.35], [0.037, 0.35], [0.037, 0.544], [0.31, 0.834], [0.31, 1.06]].map(([a, y]) => [ZS - a, y]);
  // plaque et bords repliés vers la machine
  const f = [tole('zy', cont, XS, 0.0095)];
  for (let i = 0; i < cont.length - 1; i++) {
    const a = cont[i], b = cont[i + 1], prof = i === 1 ? 0.055 : i >= 2 && i <= 4 ? 0.09 : 0.11;   // bord incliné de droite plus court : passage des boyaux
    const L = Math.hypot(b[0] - a[0], b[1] - a[1]), o = S.box(prof, 0.0095, L, M('rouge'), { r: 0.003 });
    const g = grp(o); o.rotation.x = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    at(g, [XS - prof / 2, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2]); f.push(g);
  }
  // attache au bout de la flèche
  f.push(bte(XS - 0.09, 0.37, ZS - 0.055, 1.905, 0.62, ZS + 0.15, 'rouge', 0.004), bte(1.9, 0.4, ZG - 0.1, 1.912, 0.6, ZG + 0.1, 'rouge', 0.003));
  // équerre de la traversée de cloison, à gauche du col
  f.push(bte(1.915, 0.36, -0.232, 1.996, 0.3695, -0.12, 'rouge', 0.002), tole('zy', [[-0.12, 0.3695], [-0.225, 0.3695], [-0.12, 0.45]], 1.99, 0.008), cyl(0.02, 0.049, 'zinc', 'y', [1.955, 0.3675, -0.178], { seg: 6 }), cyl(0.0235, 0.007, 'zinc', 'y', [1.955, 0.3735, -0.178], { seg: 6 }), cyl(0.0235, 0.007, 'zinc', 'y', [1.955, 0.3565, -0.178], { seg: 6 }));
  p(1, grp(f), [0, 0, 0]);
  // plaque du bas : renfort boulonné sur le col
  p(4, tole('zy', rect(ZS - 0.03, 0.36, ZS + 0.13, 0.42, 0.006), XS + 0.009, 0.009), [0.25, -0.05, 0]);
  // garde des phares, tube carré, montants et jambes
  const zo = 0.49, t = 0.011, g = [];
  g.push(cintre([[XS - 0.03, 1.02, ZS + zo], [XS - 0.03, 1.245, ZS + zo], [XS - 0.03, 1.245, ZS - zo], [XS - 0.03, 1.02, ZS - zo]], t, 'noirGrue', 0.025));
  for (const s of [1, -1]) g.push(barre([XS - 0.03, 1.03, ZS + s * zo], [XS - 0.03, 0.9, ZS + s * 0.318], t, 'noirGrue'), barre([XS - 0.03, 1.245, ZS + s * 0.322], [XS - 0.03, 0.88, ZS + s * 0.322], t, 'noirGrue'), bte(XS - 0.045, 0.88, ZS + s * 0.312, XS - 0.015, 0.97, ZS + s * 0.334, 'noirGrue', 0.002),
    bte(XS - 0.045, 1.1, ZS + s * 0.325, XS - 0.012, 1.16, ZS + s * 0.352, 'noirGrue', 0.003));
  p(2, grp(g), [0, 0.3, 0]);
  // support d'arrêt d'urgence : boîte rouge en porte-à-faux, à droite
  p(3, grp(bte(XS - 0.13, 0.80, ZS + 0.31, XS - 0.015, 0.935, ZS + 0.315, 'rouge', 0.002), bte(XS - 0.13, 0.925, ZS + 0.315, XS - 0.015, 0.935, ZS + 0.44, 'rouge', 0.003), bte(XS - 0.13, 0.80, ZS + 0.315, XS - 0.015, 0.81, ZS + 0.44, 'rouge', 0.003), bte(XS - 0.022, 0.80, ZS + 0.315, XS - 0.013, 0.935, ZS + 0.44, 'rouge', 0.003), bte(XS - 0.13, 0.80, ZS + 0.435, XS - 0.015, 0.935, ZS + 0.443, 'rouge', 0.003)), [0, 0, 0.3]);

  // --- boulonnerie, par groupes : [diamètre, longueur, pièces]
  const V = (d, l) => fus(S.bolt(d, l, M('zinc'), { axis: 'x' }));
  const R = (d, k = 1) => fus(S.washer(d * 1.05, d * 0.53, d * 0.16 * k, M('zinc'), { axis: 'x' }));
  const E = (d) => fus(S.nut(d * 1.5, d * 0.85, M('zinc'), { axis: 'x' }));
  const x = XS + 0.005, dx = (l, q) => l.map(([a, b, c]) => [a + q, b, c]);
  // 5/16 : six vis des supports du distributeur, deux longues pour l'équerre, quatre courtes pour l'arrêt d'urgence
  const p11 = [[0.235, 0.985], [0.235, 0.905], [-0.235, 0.985], [-0.235, 0.905], [0.16, 0.76], [-0.07, 0.76]].map(([z, y]) => [x, y, ZS + z]);
  const pL = [[x, 0.655, ZS + 0.16], [x, 0.655, ZS - 0.07]];
  const pC = [[XS - 0.11, 0.945], [XS - 0.045, 0.945], [XS - 0.11, 0.79], [XS - 0.045, 0.79]].map(([a, y]) => [a, y > 0.9 ? 0.912 : 0.823, ZS + 0.3225]);
  const ex = (k) => [k, 0, 0];
  serie(api, 5, V(0.0079, 0.0254), dx(p11, 0.002), ex(0.34));
  serie(api, 18, V(0.0079, 0.057), dx(pL, 0.004), ex(0.34));
  serie(api, 10, R(0.0079), dx(pL, 0.0015), ex(0.26));
  serie(api, 21, fus(S.bolt(0.0079, 0.019, M('zinc'), { axis: 'z' })), pC, [0, 0, 0.62]);
  serie(api, 20, R(0.0079), [...dx(p11, 0.001), ...pC.map((q) => [[q[0], q[1], q[2] - 0.001], [0, -Math.PI / 2, 0]])], (q) => (q[2] > ZS + 0.3 ? [0, 0, 0.5] : ex(0.22)));
  serie(api, 19, E(0.0079), [...dx(p11.slice(0, 4), -0.014), ...dx(pL, -0.014)], ex(-0.3));
  // 3/8 : quatre pour la plaque des leviers et la garde
  const p1 = [[XS - 0.024, 0.9, ZS + 0.334], [XS - 0.024, 0.95, ZS + 0.334]], p2 = [[XS - 0.024, 0.9, ZS - 0.334], [XS - 0.024, 0.95, ZS - 0.334]];
  const rz = [0, -Math.PI / 2, 0], rz2 = [0, Math.PI / 2, 0];
  serie(api, 6, V(0.0095, 0.032), p1.map((q) => [q, rz]), [0, 0, 0.3]);
  serie(api, 7, V(0.0095, 0.038), p2.map((q) => [q, rz2]), [0, 0, -0.3]);
  serie(api, 11, R(0.0095), [...p1, ...p2].flatMap((q) => [1, -1].map((k) => [[q[0], q[1], q[2] - Math.sign(q[2] - ZS) * (k > 0 ? 0.001 : 0.034)], rz])), (q) => [0, 0, Math.sign(q[2] - ZS) * 0.2]);
  serie(api, 17, E(0.0095), [...p1, ...p2].map((q) => [[q[0], q[1], q[2] - Math.sign(q[2] - ZS) * 0.04], rz]), (q) => [0, 0, Math.sign(q[2] - ZS) * -0.12]);
  // 1/2 : plaque du bas ; 3/4 : attache à la flèche
  const p14 = [[XS + 0.0135, 0.39, ZS + 0.005], [XS + 0.0135, 0.39, ZS + 0.095]], p17 = [[XS - 0.045, 0.5, ZS + 0.148], [XS - 0.045, 0.56, ZS + 0.148]];
  serie(api, 8, V(0.0127, 0.044), dx(p14, 0.006), ex(0.5));
  serie(api, 12, R(0.0127), dx(p14, 0.001), ex(0.4));
  serie(api, 14, R(0.0127, 1.3), dx(p14, 0.0035), ex(0.45));
  serie(api, 15, E(0.0127), dx(p14, -0.03), ex(-0.35));
  serie(api, 9, V(0.019, 0.07), p17.map((q) => [[q[0], q[1], q[2] + 0.004], rz]), [0, 0, 0.42]);
  serie(api, 13, R(0.019), p17.flatMap((q) => [0.0025, -0.052].map((k) => [[q[0], q[1], q[2] + k], rz])), [0, 0, 0.3]);
  serie(api, 16, E(0.019), p17.map((q) => [[q[0], q[1], q[2] - 0.062], rz]), [0, 0, 0.2]);
  return { view: { dir: [1.2, 0.35, 0.65] } };
};

export const P13 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k);
  const a = -0.35, b = 1.9, c = FC;
  // flèche : tube carré de 6 po, plaque du bout avant pour la couronne, chape du vérin
  const tube = (x0, x1) => {
    const t = 0.0127, o = rect(-c, -c, c, c, 0.016), i = rect(-c + t, -c + t, c - t, c - t, 0.006);
    const m = S.extrude(o, x1 - x0, M('noirChassis'), { holes: [i] }); m.rotation.y = Math.PI / 2; return at(grp(m), [(x0 + x1) / 2, FY, ZG]);
  };
  p(2, grp(
    tube(a, b), bte(1.5, FY + c, ZG - 0.17, 1.9, FY + c + 0.019, ZG + 0.17, 'noirChassis', 0.004),
    ...[-1, 1].map((s) => tole('xy', [[1.42, FY + c - 0.02], [1.5, FY + c + 0.004], [1.88, FY + c + 0.004], [1.88, FY - 0.04], [1.6, FY - 0.04]], ZG + s * (c + 0.006), 0.012, 'noirChassis')),
    soud([[1.5, FY + c, ZG + c + 0.013], [1.88, FY + c, ZG + c + 0.013]], 0.009, 'noirChassis'),
    ...[0.075, 0.125].map((d) => tole('xy', conge([[0.36, FY + 0.05], [0.36, FY - 0.05], [0.46, FY - 0.03, 0.03], [0.46, FY + 0.03, 0.03]], 0), ZG + c + d - 0.045, 0.012, 'noirChassis', [[0.42, FY, 0.0135]])),
  ), [0, 0, 0]);
  // supports à patins
  const xs = [0.62, 1.16], E = 0.03;
  for (const x of xs) {
    const h = c + E, H = h + 0.02;
    const m = S.extrude(rect(-H, -H, H, H, 0.008), 0.15, M('rouge'), { holes: [rect(-h, -h, h, h)] }); m.rotation.y = Math.PI / 2;
    p(4, grp(at(grp(m), [x, FY, ZG]), bte(x - 0.09, FY + H, ZG - 0.26, x + 0.09, FY + H + 0.016, ZG + 0.26, 'rouge', 0.003),
      ...[-1, 1].flatMap((s) => [bte(x - 0.075, FY - 0.09, ZG + s * H, x - 0.063, FY + H, ZG + s * (H + 0.09), 'rouge', 0.002), bte(x + 0.063, FY - 0.09, ZG + s * H, x + 0.075, FY + H, ZG + s * (H + 0.09), 'rouge', 0.002)]),
      soud([[x - 0.076, FY + H, ZG + H], [x + 0.076, FY + H, ZG + H]], 0.008)), [0, 0, 0.0]);
    // huit patins, quatre plaques d'appui, quatre capuchons
    for (const s of [1, -1]) {
      p(6, bte(x - 0.06, FY + s * (c + 0.001), ZG - 0.05, x + 0.06, FY + s * (c + 0.018), ZG + 0.05, 'cream', 0.002), [0, s * 0.32, 0]);
      p(6, bte(x - 0.06, FY - 0.05, ZG + s * (c + 0.001), x + 0.06, FY + 0.05, ZG + s * (c + 0.018), 'cream', 0.002), [0, 0, s * 0.3]);
      p(5, bte(x - 0.06, FY - 0.05, ZG + s * (c + 0.019), x + 0.06, FY + 0.05, ZG + s * (c + 0.028), 'steel', 0.0015), [0, 0, s * 0.4]);
      p(3, bte(x + 0.0755, FY - 0.06, ZG + s * (c + 0.004), x + 0.0845, FY + 0.06, ZG + s * (c + 0.045), 'rouge', 0.002), [0.2, 0, s * 0.12]);
    }
  }
  // vérin de 2,50 × 1,50 × 60 po, rentré, à droite de la flèche
  const zc = ZG + c + 0.055, xA = -1.38, xB = 0.42, r = 1.25 * PO;
  p(1, grp(
    S.shell(r + 0.0065, r, 1.62, M('noirGrue'), { axis: 'x', pos: [-0.5, FY, zc] }), cyl(r + 0.0085, 0.05, 'noirGrue', 'x', [0.3, FY, zc]), cyl(r + 0.0065, 0.03, 'noirGrue', 'x', [-1.315, FY, zc]),
    cyl(0.75 * PO, 0.1, 'chrome', 'x', [0.35, FY, zc]), cyl(r - 0.001, 0.04, 'steel', 'x', [0.23, FY, zc]),
    S.ring(0.032, 0.0128, 0.034, M('noirGrue'), { axis: 'z', pos: [xB, FY, zc] }), S.ring(0.034, 0.0128, 0.034, M('noirGrue'), { axis: 'z', pos: [xA + 0.03, FY, zc] }),
    ...[-1.28, 0.27].map((x) => grp(bte(x - 0.018, FY + r, zc - 0.018, x + 0.018, FY + r + 0.022, zc + 0.018, 'noirGrue', 0.002), S.fitting(0.018, 0.035, M('zinc'), { axis: 'y' }).translateX(x).translateY(FY + r + 0.02).translateZ(zc))),
  ), [0, 0, 0.42]);
  // axes de 1 po × 2,63 po, retenus par une vis de 3/8
  const xs2 = [xA + 0.03, xB];
  for (const x of xs2) {
    p(8, grp(cyl(0.0127, 2.63 * PO, 'steel', 'z', [x, FY, zc]), bte(x - 0.012, FY - 0.03, zc + 0.036, x + 0.012, FY + 0.012, zc + 0.041, 'steel', 0.001)), [0, 0, 0.62]);
    p(12, boulon(0.0095, 0.019, 'z', [x, FY - 0.02, zc + 0.043]), [0, 0, 0.78]);
    p(16, S.washer(0.0105, 0.005, 0.0022, M('zinc'), { axis: 'z', pos: [x, FY - 0.02, zc + 0.0421] }), [0, 0, 0.7]);
  }
  // butée de la grue
  p(7, grp(bte(1.44, FY + c + 0.019, ZG - 0.11, 1.52, FY + c + 0.031, ZG + 0.11, 'rouge', 0.003), bte(1.47, FY + c + 0.03, ZG - 0.045, 1.49, FY + c + 0.13, ZG + 0.045, 'rouge', 0.004), tole('xy', [[1.49, FY + c + 0.03], [1.49, FY + c + 0.11], [1.52, FY + c + 0.03]], ZG, 0.012)), [0, 0.3, 0]);
  const bz = [-0.08, 0.08].map((d) => ZG + d);
  serie(api, 9, fus(S.bolt(0.019, 0.07, M('zinc'))), bz.map((z) => [1.46, FY + c + 0.035, z]), [0, 0.5, 0]);
  serie(api, 10, fus(S.washer(0.02, 0.01, 0.003, M('zinc'))), bz.flatMap((z) => [[1.46, FY + c + 0.0325, z], [1.46, FY + c - 0.02, z]]), (q) => [0, q[1] > FY + c ? 0.4 : -0.2, 0]);
  serie(api, 11, fus(S.nut(0.0286, 0.017, M('zinc'))), bz.map((z) => [1.46, FY + c - 0.031, z]), [0, -0.3, 0]);
  // capuchons : 1/2 po ; réglage des patins : 3/4 po avec contre-écrous
  const p13 = [], p14 = [];
  for (const x of xs) for (const s of [1, -1]) {
    for (const y of [-0.045, 0.045]) p13.push([x + 0.086, FY + y, ZG + s * (c + 0.026)]);
    for (const d of [-0.035, 0.035]) { p14.push([[x + d, FY, ZG + s * (c + E + 0.05)], s > 0 ? [Math.PI / 2, 0, 0] : [-Math.PI / 2, 0, 0], [0, 0, s]]); p14.push([[x + d, FY + s * (c + E + 0.05), ZG + 0.06 * s], s > 0 ? [0, 0, 0] : [Math.PI, 0, 0], [0, s, 0]]); }
  }
  serie(api, 13, fus(S.bolt(0.0127, 0.019, M('zinc'), { axis: 'x' })), p13, [0.34, 0, 0]);
  serie(api, 14, fus(S.bolt(0.019, 0.05, M('zinc'))), p14, (q, i) => p14[i][2].map((v) => v * 0.55));
  serie(api, 15, fus(S.nut(0.0286, 0.011, M('zinc'))), p14.map(([q, rr, d]) => [[q[0], q[1] - d[1] * 0.022, q[2] - d[2] * 0.022], rr]), (q, i) => p14[i][2].map((v) => v * 0.45));
  return { view: { dir: [0.8, 0.6, 1.1] } };
};
