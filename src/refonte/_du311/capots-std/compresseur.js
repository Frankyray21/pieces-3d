// Capot du compresseur (P422) et ses portes gauche (P424), du dessus (P426) et droite (P428), bâtis dans le repère de la machine.
import { S, THREE, V, PI, M, R, EP, XJ, XR, XF, W, RB, YB, PENTE, yt, zf, G, T, fondre, tole, bloc, hss, cylE, vis, arrondi, rect, nappe, pencher, trace, rebord, coin, pan, surPorte, briques, TP, palette, plaquette, loquet, gaz, tourner, enveloppe, mousse } from './commun.js';
import { poser } from '../outils.js';


/** Matrice d'ouverture d'une porte latérale (charnière au joint des capots). */
const ouvre = (s, on) => (on ? tourner([XJ - 0.01, 0, s * (W - 0.02)], [0, 1, 0], s * 1.05) : null);
const bh = (e) => (e ? 1 : 3);

/** Charnière de porte CX007248 : deux platines, deux nœuds et l'axe vertical ; s : côté. */
const charniere = (y, s, e) => fondre(bloc(XJ - 0.03, XJ - 0.017, y - 0.036, y + 0.036, s * 0.772, s * 0.872, R, 0.004), cylE('y', y - 0.036, y - 0.012, 0.011, XJ - 0.0235, s * 0.876, R, e ? 10 : 18), cylE('y', y - 0.011, y + 0.036, 0.011, XJ - 0.0235, s * 0.876, R, e ? 10 : 18), cylE('y', y - 0.042, y + 0.042, 0.006, XJ - 0.0235, s * 0.876, 'zinc', 10),
  e ? null : vis([[XJ - 0.017, y + 0.018, s * 0.798], [XJ - 0.017, y - 0.018, s * 0.798]], 0.0095, { axis: 'x' }));

/** Cadre intérieur d'une porte : barres plates et cornières en retrait du bord (vues par les ouvertures). */
const cadre = (s, l) => l.map(([x0, x1, y0, y1, p = 0.022]) => bloc(x0, x1, y0, y1, s * (Math.min(zf(x0), zf(x1)) - EP - p), s * (Math.min(zf(x0), zf(x1)) - EP), R));

export function P424(api, { ensemble: e = false, ouvert = false } = {}) {
  const s = -1, { part } = api, M4 = ouvre(s, ouvert), p = (r, o, d, k) => part(r, enveloppe(o, M4), d, k), x0 = XJ - 0.005, n = e ? 4 : 8;
  const cx = -3.241, cy = 1.371, r = 0.2965, na = e ? 20 : 44;
  const a0 = Math.asin((YB - cy) / r), a1 = Math.acos((XF - cx) / r), arc = (a, b, k) => Array.from({ length: k + 1 }, (_, i) => { const t = a + ((b - a) * i) / k; return [cx + r * Math.cos(t), cy + r * Math.sin(t)]; });
  const tr = trace(n, 0.05, x0), xp = tr[2][0];
  const hx = -3.705, hy = 1.274, o = [];
  o.push(T(tole('z', [[x0, YB], [cx + r * Math.cos(a0), YB], ...arc(a0, a1, na).slice(1), [XF, yt(XF) - RB], [x0, yt(x0) - RB]].reverse(), 0, EP, R), [0, 0, s * (W - EP / 2)]));
  o.push(pan([[XF, yt(XF) - RB], ...arc(a1, PI - a0, na), [xp, YB], [xp, yt(xp) - RB]], s, [TP(hx, hy)]));
  o.push(rebord(tr, s, n), coin(tr.slice(2), s, YB));
  // retour arrière : fenêtre et bord tombé
  const zi = 0.42, za = tr[tr.length - 1][1];
  const ar = tole('x', [[s * za, YB], [s * zi, YB], [s * zi, yt(XR) - 0.004], [s * za, yt(XR) - RB]], XR + EP / 2, EP, R, [arrondi([[s * 0.478, 1.492], [s * 0.774, 1.492], [s * 0.774, 1.748], [s * 0.478, 1.748]], 0.025, n)]);
  o.push(ar, nappe([[za, 0], [zi, 0]].map(([z]) => Array.from({ length: n + 1 }, (_, k) => { const a = (k / n) * (PI / 2); return [XR + RB * (1 - Math.cos(a)), yt(XR + RB * (1 - Math.cos(a))) - RB + RB * Math.sin(a), s * z]; })), EP));
  o.push(cadre(s, []), bloc(XR + EP, XR + 0.03, YB, yt(XR) - 0.05, s * zi, s * (zi + 0.004), R));
  // collet en oméga autour de la grille, patin du bas
  const rb = r + 0.016, k = e ? 28 : 60, b0 = -0.62, col = Array.from({ length: k + 1 }, (_, i) => { const t = b0 + ((PI - 2 * b0) * i) / k, f = (q) => { const x = cx + q * Math.cos(t), y = cy + q * Math.sin(t); return [x, Math.max(y, YB), s * (zf(x) + 0.007)]; }; return [f(rb), f(r - 0.001)]; });
  o.push(nappe(col, 0.012, R, [cx, cy, 0]));
  for (const q of [1, -1]) { const X = (d) => cx + q * d, c = [[X(0.176), YB + 0.005], [X(0.324), YB + 0.005], [X(0.29), YB + 0.03, 0.03], [X(0.262), YB + 0.075, 0.03], [X(0.268), YB + 0.12], [X(0.244), YB + 0.093]]; o.push(T(tole('z', arrondi(q > 0 ? c : c.reverse(), 0, 4), 0, 0.011, R), [0, 0, s * (Math.min(W, zf(X(0.25))) + 0.0015)])); }
  o.push(bloc(-3.71, -2.80, YB - 0.001, YB + 0.0085, s * (W - 0.03), s * (W + 0.031), R, 0.002));
  // cadre intérieur
  if (!e) o.push(cadre(s, [[XF, x0, 1.85, 1.875], [x0 - 0.028, x0 - 0.002, YB, yt(x0) - 0.05], [XR + 0.055, XR + 0.08, YB, yt(XR) - 0.05], [XR + 0.06, XF, 1.85, 1.875]]), bloc(-3.19, -3.02, 1.875, 1.97, s * (W - 0.012), s * (W - EP), R));
  if (!e) o.push(vis([[x0 - 0.05, yt(x0 - 0.05), s * (W - 0.05)], [XF - 0.45, yt(XF - 0.45), s * (0.8)]], 0.006, { len: 0.001, tete: 'button', rondelle: false }));
  p('1', fondre(o), [0, 0, -0.55]);
  for (const y of [1.753, 1.305]) p('2', charniere(y, s, e), [0.25, 0, -0.3]);
  p('5', surPorte(palette(e), hx, hy, s, 0.0002), [0, -0.05, -0.8]);
  p('6', surPorte(plaquette(0.133, 0.197, e, -1), -3.857, 1.342, s, 0.0002), [0, 0.1, -0.85]);
  if (!e) {
    p('3', T(loquet(), [-3.86, 1.335, s * 0.82], [0, PI, 0]), [0, 0, 0.35]);
    p('4', fondre(bloc(-3.86, -3.72, 1.283, 1.287, s * 0.80, s * 0.828, 'zinc', 0.001), bloc(-3.725, -3.72, 1.262, 1.287, s * 0.80, s * 0.828, 'zinc', 0.001)), [0, 0, 0.25]);
    const zz = s * (W - EP - 0.001), zp = -s;
    p('7', mousse(arrondi([[x0 - 0.035, YB + 0.03], [x0 - 0.035, 1.845], [XF + 0.01, 1.845], [XF + 0.01, 1.72], [-3.05, 1.69, 0.12], [-2.86, 1.45, 0.2], [-2.9, YB + 0.07, 0.02], [-2.75, YB + 0.03]], 0.004), 'z', zz, zp), [0, 0, 0.3]);
    p('8', mousse(rect(XF + 0.01, 1.885, x0 - 0.035, 1.952), 'z', zz, zp, [rect(-3.2, 1.89, -3.01, 1.945).reverse()]), [0, 0.12, 0.3]);
    p('9', mousse(arrondi([[s * 0.8, YB + 0.03], [s * 0.45, YB + 0.03], [s * 0.45, 1.44], [s * 0.52, 1.44], [s * 0.52, 1.24, 0.03], [s * 0.735, 1.24, 0.03], [s * 0.735, 1.47], [s * 0.8, 1.47]], 0.004), 'x', XR + EP, 1), [-0.35, 0, 0.1]);
    p('10', mousse(rect(s * 0.8, 1.765, s * 0.45, 1.88), 'x', XR + EP, 1), [-0.35, 0.15, 0.1]);
    const z2 = s * (W - EP - 0.0235); p('11', fondre(bloc(XF + 0.01, x0 - 0.035, 1.80, 1.85, z2 - 0.0003, z2 + 0.0003, 'inox'), bloc(x0 - 0.085, x0 - 0.035, YB + 0.03, 1.85, z2 - 0.0003, z2 + 0.0003, 'inox')), [0, 0, 0.42]);
  }
  return { view: { dir: [-0.7, 0.5, -1] } };
}

export function P428(api, { ensemble: e = false, ouvert = false } = {}) {
  const s = 1, { part } = api, M4 = ouvre(s, ouvert), p = (r, o, d, k) => part(r, enveloppe(o, M4), d, k), x0 = XJ - 0.005, n = e ? 4 : 8, tr = trace(n, 0.05, x0), xp = tr[2][0];
  const hx = -3.572, hy = 1.283, yh = 1.471, zt = 0.676, xe = XR + 0.13, o = [];
  o.push(tole('z', [[XF, YB], [x0, YB], [x0, yt(x0) - RB], [XF, yt(XF) - RB]], W - EP / 2, EP, M.ajoure, briques(-3.318, -2.727, 1.227, 1.735, 13, 0.0975, { n: bh(e) })));
  o.push(pan([[XF, YB], [XF, yt(XF) - RB], [xp, yt(xp) - RB], [xp, yh], [xe, yh], [xe, YB]].reverse(), s, [TP(hx, hy)]));
  o.push(rebord(tr, s, n), coin(tr.slice(2), s, yh));
  // dessus : bande de 0,22 m, percée près de l'arrière ; retour arrière
  const lim = tr.map(([x, z, nx, nz]) => [x - nx * RB, z - nz * RB]);
  o.push(pencher(tole('y', [[x0, zt], ...lim, [XR + RB, zt]].filter((q, i, l) => !i || Math.hypot(q[0] - l[i - 1][0], q[1] - l[i - 1][1]) > 1e-3), yt(XJ) - EP / 2, EP, R, e ? [] : [[-3.80, 0.75, 0.0055], [-3.85, 0.75, 0.004]]), PENTE, XJ));
  const za = tr[tr.length - 1][1];
  o.push(tole('x', [[za, yh], [zt, yh], [zt, yt(XR) - RB], [za, yt(XR) - RB]], XR + EP / 2, EP, R), nappe([za, zt].map((z) => Array.from({ length: n + 1 }, (_, k) => { const a = (k / n) * (PI / 2), X = XR + RB * (1 - Math.cos(a)); return [X, yt(X) - RB + RB * Math.sin(a), z]; })), EP));
  // bords tombés et montants vus par la grille
  o.push(bloc(XR + EP, XR + 0.03, yh, yh + 0.004, zt, za, R), pencher(bloc(XR + 0.05, x0, yt(XJ) - 0.03, yt(XJ) - EP, zt, zt + 0.004, R), PENTE, XJ), ...cadre(s, [[-3.40, -3.362, YB, yt(XF) - 0.05, 0.03], [x0 - 0.03, x0 - 0.002, YB, yt(x0) - 0.05], [-3.40, x0, YB, YB + 0.025]]));
  if (!e) o.push(cadre(s, [[xe, xe + 0.025, YB, yh], [-3.40, x0, 1.775, 1.8]]), bloc(-3.19, -3.02, 1.85, 1.96, s * (W - 0.012), s * (W - EP), R), vis([[x0 - 0.05, yt(x0 - 0.05), 0.852], [-3.80, yt(-3.8), 0.84]], 0.006, { len: 0.001, tete: 'button', rondelle: false }));
  p('1', fondre(o), [0, 0, 0.55]);
  for (const y of [1.753, 1.305]) p('2', charniere(y, s, e), [0.25, 0, 0.3]);
  p('5', surPorte(palette(e), hx, hy, s, 0.0002), [0, -0.05, 0.8]);
  p('6', surPorte(plaquette(0.108, 0.19, e, -1), -3.462, 1.325, s, 0.0002), [0, 0.1, 0.85]);
  if (!e) {
    p('3', T(loquet(), [-3.45, 1.325, 0.85]), [0, 0, -0.35]);
    p('4', fondre(bloc(-3.56, -3.44, 1.276, 1.28, 0.83, 0.858, 'zinc', 0.001), bloc(-3.56, -3.555, 1.255, 1.28, 0.83, 0.858, 'zinc', 0.001)), [0, 0, -0.25]);
    const zz = W - EP - 0.008, tz = zf(-3.85) - EP - 0.012;
    p('7', mousse([[-3.42, 1.5], [-3.42, 1.945], [-3.9, 1.905], [-3.9, 1.5]], 'z', tz, -1), [0, 0, -0.3]);
    p('8', mousse(arrondi([[-3.8, YB + 0.03], [-3.8, 1.46], [-3.59, 1.46], [-3.59, 1.38], [-3.7, 1.38], [-3.7, 1.19], [-3.42, 1.19], [-3.42, YB + 0.03]], 0.003), 'z', tz, -1), [0, -0.08, -0.3]);
    p('9', mousse(rect(-3.35, 1.81, x0 - 0.035, 1.945), 'z', zz, -1, [rect(-3.2, 1.83, -3.01, 1.935).reverse()]), [0, 0.1, -0.3]);
    p('10', mousse(rect(0.69, 1.5, 0.8, 1.9), 'x', XR + EP, 1), [-0.3, 0.1, 0]);
    p('11', fondre(bloc(-3.9, -3.42, 1.86, 1.9, tz - 0.0235, tz - 0.0229, 'inox'), bloc(-3.47, -3.42, 1.5, 1.86, tz - 0.0235, tz - 0.0229, 'inox')), [0, 0, -0.42]);
  }
  return { view: { dir: [-0.6, 0.5, 1] } };
}

export function P426(api, { ensemble: e = false, ouvert = false } = {}) {
  const { part } = api, M4 = ouvert ? tourner([XJ - 0.015, yt(XJ) - 0.02, 0], [0, 0, 1], -1.15) : null, p = (r, o, d, k) => part(r, enveloppe(o, M4), d, k), x0 = XJ - 0.005, tr = trace(e ? 4 : 8, 0.05, x0), n = e ? 4 : 8;
  const Y = yt(XJ), z1 = 0.386, zj = 0.004, k = (o) => pencher(o, PENTE, XJ), lim = tr.slice(0, 3).map(([x, z, nx, nz]) => [x - nx * (RB + zj), -(z - nz * (RB + zj))]);
  const xn = XR + 0.055, bord = zf(xn) - RB - zj;
  const c = [[x0, z1], [XR + RB, z1], [XR + RB, -0.414], [xn, -0.414], [xn, -bord], lim[2], lim[1], lim[0]].reverse(), t4 = [0.0065, 0.009];
  const o = [tole('y', c, Y - EP / 2, EP, R, e ? [] : [...[-0.02, 0, 0.02].map((z) => [-3.885, z, 0.005]), ...[[-2.914, -0.573], [-2.8, -0.573]].map(([x, z]) => rect(x - t4[1], z - t4[0], x + t4[1], z + t4[0]).reverse())])];
  const ob = [k(G(o))];
  // bords tombés, raidisseurs
  ob.push(nappe([z1, -0.414].map((z) => Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * (PI / 2), X = XR + RB * (1 - Math.cos(a)); return [X, yt(X) - RB + RB * Math.sin(a), z]; })), EP), bloc(XR, XR + EP, yt(XR) - 0.075, yt(XR) - RB, -0.414, z1, R));
  ob.push(k(G(bloc(x0 - EP, x0, Y - 0.045, Y - EP, -0.85, z1, R), bloc(XR + 0.055, x0, Y - 0.03, Y - EP, z1 - EP, z1, R))));
  if (!e) ob.push(k(G(hss([-3.553, Y - 0.026, z1 - 0.01], [-3.553, Y - 0.026, -0.83], 0.05, 0.04, R), hss([-3.53, Y - 0.026, -0.229], [x0 - 0.01, Y - 0.026, -0.229], 0.04, 0.04, R), ...[-0.72, 0.3].map((z) => tole('y', rect(-3.24, z - 0.07, -3.04, z + 0.07), Y - 0.007, 0.005, R)))));
  p('1', fondre(ob), [0, 0.6, 0]);
  for (const z of [0.21, -0.665]) p('2', fondre(bloc(XJ - 0.03, XJ - 0.018, 1.955, 2.045, z - 0.037, z + 0.037, R, 0.004), cylE('z', z - 0.037, z - 0.012, 0.011, XJ - 0.02, Y - 0.02, R, e ? 10 : 18), cylE('z', z - 0.011, z + 0.037, 0.011, XJ - 0.02, Y - 0.02, R, e ? 10 : 18), e ? null : vis([[XJ - 0.018, 1.975, z - 0.018], [XJ - 0.018, 1.975, z + 0.018]], 0.0095, { axis: 'x' })), [0.3, 0.3, 0]);
  for (const z of [0.238, -0.371]) p('6', k(T(G(plaquette(0.195, 0.135, e, 1)), [-3.607, Y + 0.0002, z], [-PI / 2, 0, PI / 2])), [0, 0.75, 0]);
  if (!e) {
    const yl = Y - 0.075;
    for (const z of [-0.368, 0.245]) p('3', k(T(loquet(), [-3.62, yl + 0.02, z], [0, 0, -PI / 2])), [0, 0.35, 0]);
    for (const z of [-0.62, -0.42, -0.30, 0.17, 0.31]) p('4', k(fondre(bloc(-3.665, -3.64, Y - 0.095, Y - EP, z - 0.002, z + 0.002, R), bloc(-3.665, -3.625, Y - EP - 0.004, Y - EP, z, z + 0.02, R))), [0, 0.4, 0]);
    p('5', k(fondre(bloc(-3.655, -3.65, Y - 0.092, Y - 0.066, -0.68, 0.335, 'zinc'), bloc(-3.655, -3.62, Y - 0.092, Y - 0.088, 0.31, 0.335, 'zinc'), bloc(-3.655, -3.62, Y - 0.092, Y - 0.088, -0.68, -0.655, 'zinc'))), [0, 0.28, 0]);
    p('7', k(T(S.spring(0.0056, 0.0012, 0.07, 22, 'zinc', { axis: 'z' }), [-3.645, Y - 0.06, -0.235])), [0, 0.22, 0]);
    const f = (c2) => k(mousse(c2, 'y', Y - EP - 0.001, -1));
    p('8', f(rect(-3.52, -0.2, -2.72, z1 - 0.02)), [0, 0.2, 0]); p('9', f(arrondi([[-3.52, -0.255], [-3.52, -0.83], [-2.93, -0.83], [-2.93, -0.655], [-2.72, -0.655], [-2.72, -0.255]], 0.003)), [0, 0.2, 0]); p('10', f(rect(-3.88, -0.78, -3.585, z1 - 0.02)), [0, 0.2, 0]);
    p('11', k(fondre(bloc(-3.52, -3.47, Y - 0.0275, Y - 0.0269, -0.2, z1 - 0.02, 'inox'), bloc(-3.47, -2.72, Y - 0.0275, Y - 0.0269, -0.2, -0.15, 'inox'))), [0, 0.12, 0]);
  }
  return { view: { dir: [-0.7, 0.9, 0.8] } };
}

/** Plaque de gâche CX007500 et son axe CP001718 : plaque dans le plan (u, v), axe w ; bâtis autour de l'axe. */
const gache = () => fondre(tole('z', arrondi([[-0.045, -0.034], [0.016, -0.02, 0.012], [0.016, 0.02, 0.012], [-0.045, 0.034]], 0.004), 0, 0.0064, R), vis([[-0.03, 0.019, 0.0032], [-0.03, -0.019, 0.0032]], 0.0095, { axis: 'z' }));
const axeG = () => fondre(cylE('z', -0.004, 0.032, 0.0064, 0, 0, 'steel', 16), cylE('z', -0.006, -0.0032, 0.009, 0, 0, 'steel', 16));

export function P422(api, opts = {}) {
  const e = !!opts.ensemble, { part } = api, on = !!opts.ouvert, xb = [-2.742, -2.688];
  part('1', poser(api, 'P426', [0, 0, 0], null, opts), [0, 0.7, 0]); part('22', poser(api, 'P424', [0, 0, 0], null, opts), [0, 0, -0.75]); part('23', poser(api, 'P428', [0, 0, 0], null, opts), [0, 0, 0.75]);
  // 13 traverse ; 9 poteau du milieu et sa tablette ; 10, 11 montants des charnières
  const Yp = [1.93, 2.002];
  part('13', fondre(hss([(xb[0] + xb[1]) / 2, (Yp[0] + Yp[1]) / 2, 0.81], [(xb[0] + xb[1]) / 2, (Yp[0] + Yp[1]) / 2, -0.81], 0.054, 0.072, R, { creux: !e }), ...[0.78, -0.78].map((z) => bloc(XJ - 0.029, XJ - 0.024, 1.93, 2.0, z - 0.02, z + 0.02, R)), e ? null : cylE('x', xb[1], xb[1] + 0.001, 0.006, 1.966, 0.6, 'black', 12)), [0, 0.25, 0]);
  part('9', fondre(hss([xb[0] + 0.027, 0.952, 0], [xb[0] + 0.027, 1.93, 0], 0.075, 0.054, R, { creux: !e }), bloc(xb[1], xb[1] + 0.006, 1.90, 1.993, -0.037, 0.037, R, 0.002), bloc(xb[1], xb[1] + 0.006, 0.948, 1.05, -0.037, 0.037, R, 0.002), bloc(-2.95, -2.70, 1.414, 1.4245, -0.164, 0.33, R, 0.002), ...[0.04, -0.044].map((z) => tole('z', [[-2.90, 1.414], [-2.742, 1.414], [-2.742, 1.35]], z, 0.006, R)), bloc(-2.75, -2.744, 1.44, 1.69, -0.058, -0.037, R),
    e ? null : vis([[xb[1] + 0.006, 1.965, 0.02], [xb[1] + 0.006, 1.965, -0.02], [xb[1] + 0.006, 0.985, 0.02], [xb[1] + 0.006, 0.985, -0.02]], 0.0127, { axis: 'x' })), [0.3, 0, 0]);
  const montant = (s) => fondre(tole('x', arrondi([[s * 0.812, 2.0], [s * 0.86, 2.0], [s * 0.86, 1.33], [s * 0.854, 0.907], [s * 0.784, 0.907], [s * 0.784, 1.12], [s * 0.812, 1.33]], 0.004), XJ - 0.0385, 0.012, R, e ? [] : [[s * 0.836, 1.962, 0.007], [s * 0.836, 1.98, 0.007], [s * 0.819, 1.087, 0.008], [s * 0.819, 0.94, 0.008]]), bloc(xb[0], XJ - 0.044, 0.907, 1.12, s * 0.784, s * 0.79, R), ...(e ? [] : [vis([[XJ - 0.0325, 1.087, s * 0.819], [XJ - 0.0325, 0.94, s * 0.819]], 0.0127, { axis: 'x' })]));
  part('10', montant(-1), [0.2, 0, -0.35]); part('11', montant(1), [0.2, 0, 0.35]);
  // 4 barre de gâche arrière gauche ; 7 support des gyrophares
  part('4', fondre(bloc(-3.865, -3.81, 0.788, 1.80, -0.825, -0.815, R, 0.002), bloc(-3.865, -3.81, 0.788, 1.05, -0.815, -0.805, R, 0.002), e ? null : vis([[-3.837, 0.955, -0.825], [-3.837, 0.815, -0.825]].map(([x, y, z]) => [x, y, -z]), 0.0127, { axis: 'z' }).rotateY(PI).translateX(3.837 * 2)), [-0.25, 0, -0.35]);
  const fb = [0.678, 0.558, 0.442].map((z) => arrondi(Array.from({ length: e ? 10 : 20 }, (_, i) => { const a = (i / (e ? 10 : 20)) * 2 * PI; return [-2.838 + 0.028 * Math.cos(a), z + 0.028 * Math.sin(a)]; }), 0));
  part('7', fondre(tole('y', arrondi([[-2.885, 0.397], [-2.885, 0.719], [-2.783, 0.719], [-2.783, 0.397]], 0.008), 2.105, 0.005, R, fb), bloc(-2.79, -2.785, 2.004, 2.104, 0.455, 0.665, R), bloc(-2.79, -2.69, 2.002, 2.0065, 0.455, 0.665, R, 0.001), e ? null : vis([[-2.725, 2.0065, 0.64], [-2.725, 2.0065, 0.49]], 0.0095)), [0, 0.35, 0.2]);
  // 8 tableau des manomètres, 18 tôle pliée au-dessus, 6 support du bouchon de remplissage
  const tm = [[-0.618, 1.651, 0.0515], [-0.52, 1.606, 0.032], [-0.72, 1.606, 0.032], [-0.569, 1.539, 0.032], [-0.667, 1.539, 0.032]];
  part('8', fondre(tole('x', arrondi([[-0.45, 1.49], [-0.45, 1.754], [-0.762, 1.754], [-0.762, 1.52], [-0.735, 1.49]], 0.004), -2.80, 0.004, R, tm), bloc(-2.86, -2.80, 1.488, 1.492, -0.735, -0.45, R), bloc(-2.86, -2.80, 1.49, 1.754, -0.766, -0.762, R)), [0.35, 0, -0.1]);
  part('18', fondre(bloc(-2.86, -2.79, 1.757, 1.761, -0.762, -0.487, R), bloc(-2.794, -2.79, 1.761, 1.795, -0.762, -0.487, R)), [0.35, 0.1, -0.1]);
  part('6', fondre(tole('x', arrondi([[-0.71, 1.60], [-0.81, 1.60], [-0.81, 1.52], [-0.76, 1.52]], 0.004), -3.265, 0.005, R), bloc(-3.30, -3.23, 1.596, 1.60, -0.81, -0.74, R, 0.001)), [-0.1, 0.25, 0]);
  // 5 tôle des gâches du capot du dessus ; 21 gâche de la porte droite
  part('5', fondre(bloc(-3.66, -3.655, 1.846, 1.93, -0.388, 0.295, R), bloc(-3.655, -3.585, 1.846, 1.851, -0.388, 0.295, R)), [-0.2, 0.15, 0]);
  part('21', fondre(bloc(-3.385, -3.38, 1.24, 1.42, 0.78, 0.862, R, 0.001), bloc(-3.45, -3.38, 1.24, 1.42, 0.776, 0.78, R, 0.001)), [0, 0, 0.3]);
  // supports des boyaux (A) et du filtre coalescent (B)
  part('A', fondre(tole('y', arrondi([[-3.6, 0.03], [-3.6, 0.085], [-2.74, 0.085], [-2.74, 0.03]], 0.006), 1.905, 0.006, R, e ? [] : [-3.4, -3.25, -3.1, -2.95].map((x) => [x, 0.058, 0.008])), bloc(-2.748, -2.742, 1.905, 1.99, 0.03, 0.085, R), bloc(-3.604, -3.598, 1.851, 1.905, 0.03, 0.085, R)), [0, 0.2, 0]);
  part('B', fondre(bloc(-2.752, -2.746, 1.82, 1.99, -0.19, -0.127, R, 0.001), bloc(-2.84, -2.752, 1.82, 1.826, -0.19, -0.127, R, 0.001), cylE('y', 1.785, 1.86, 0.022, -2.80, -0.158, R, e ? 12 : 24)), [0, 0.2, -0.1]);
  if (e) return { view: { dir: [-1, 0.6, 0.9] } };
  // gâches (3) et axes (12) : deux au-dessus, une par porte
  const pg = [[[-3.62, 1.905, 0.228], [0, 0, PI / 2], [0, 0.25, 0]], [[-3.62, 1.905, -0.385], [0, 0, PI / 2], [0, 0.25, 0]], [[-3.835, 1.335, -0.79], [0, PI, 0], [0, 0, -0.25]], [[-3.42, 1.325, 0.8], [0, 0, 0], [0, 0, 0.25]]];
  pg.forEach(([a, r, d], i) => { part('3', T(gache(), a, r), d, { noLabel: i > 0 }); part('12', T(axeG(), a, r), d.map((v) => v * 1.5), { noLabel: i > 0 }); });
  for (let i = 0; i < 18; i++) { const s = i % 2 ? 1 : -1, k = i >> 1; part('2', bloc(XJ - 0.0325 + (k % 3) * 0.0017, XJ - 0.0312 + (k % 3) * 0.0017, [1.717, 1.269, 1.05][Math.floor(k / 3)], [1.789, 1.341, 1.12][Math.floor(k / 3)], s * 0.79, s * 0.835, 'zinc'), [0.45 + 0.02 * k, 0, s * 0.35], { noLabel: i > 0 }); }
  // vérins à gaz : dessus (14), portes (19), leurs pivots (20)
  const mt = on ? tourner([XJ - 0.015, yt(XJ) - 0.02, 0], [0, 0, 1], -1.15) : null, ap = (p, m) => (m ? V(p).applyMatrix4(m).toArray() : p);
  [0.3, -0.72].forEach((z, i) => { part('14', gaz(ap([-3.14, 1.99, z], mt), [-2.80, 1.96, z]), [0, 0.3, 0], { noLabel: i > 0 }); part('20', fondre(bloc(-2.83, -2.742, 1.94, 1.946, z - 0.02, z + 0.02, R, 0.001), cylE('y', 1.946, 1.955, 0.006, -2.80, z, 'zinc', 12), vis([[-2.77, 1.946, z]], 0.0095)), [0, 0.2, 0], { noLabel: i > 0 }); });
  [-1, 1].forEach((s, i) => part('19', gaz(ap([-3.105, 1.91, s * 0.865], ouvre(s, on)), [-2.76, 1.895, s * 0.74]), [0, 0.1, s * 0.45], { noLabel: i > 0 }));
  // béquille du capot du dessus
  part('16', fondre(bloc(-2.95, -2.90, 2.02, 2.026, -0.80, -0.75, R, 0.001), cylE('z', -0.81, -0.74, 0.0065, -2.925, 2.005, 'zinc', 12)), [0, 0.45, 0]);
  part('17', fondre(tole('z', arrondi([[-2.79, 1.93], [-2.742, 1.93], [-2.742, 1.975], [-2.768, 2.0, 0.012], [-2.785, 1.985, 0.008]], 0.002), -0.775, 0.008, R), cylE('z', -0.79, -0.755, 0.0065, -2.768, 1.98, 'zinc', 12)), [0, 0.3, 0]);
  part('15', fondre(tole('z', arrondi([[-3.03, 1.93], [-2.76, 1.968], [-2.756, 1.99], [-3.03, 1.957]], 0.006), -0.783, 0.005, R, [arrondi([[-3.0, 1.94], [-2.8, 1.969], [-2.8, 1.977], [-3.0, 1.948]], 0.003).reverse()])), [0, 0.38, 0]);
  return { view: { dir: [-1, 0.6, 0.9] } };
}
