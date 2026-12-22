// P266 radiateur et ventilateur de 24 po (feuilles P258 et P266), P270 refroidisseur d'huile à deux ventilateurs (P270, P252).
import { S, G, T, V, PI, rr, conge, tz, tx, ty, arc, dir, hexa, plein6, cylD, rond, vis, vis1, rondelle, ecrou, tuyau, tourne, pave, C, chantier, soud, allege, prise, chacun } from './base.js';
import { texte, imprime, piano } from '../outils.js';
import { moteurVentilateur } from './hydro.js';

/** Origine de P266 : centre du ventilateur, dans le plan de la face avant du radiateur. */
export const O266 = [-2.424, 1.404, 0];
/** Orifices du radiateur (repère de la machine, sortie vers +X) : eau 2 po, dégazage 1 po, air 3 po. */
export const RAD = { eauHaut: [-2.27, 1.822, 0.29], eauBas: [-2.27, 0.968, 0.267], event: [-2.29, 1.80, 0.232], pointeau: [-2.424, 1.868, 0.40], airHaut: [-2.27, 1.814, -0.291], airBas: [-2.27, 0.991, -0.358] };
const xt = (p, m, seg, pos) => tourne(p, m, 'x', pos, seg);

/** Roue de 24 po à huit pales et grille à fils concentriques (n° 1). */
function ventilateur(e) {
  const o = [], n = e ? 24 : 48, x = -2.3, y = 1.404, m = 'plastic';
  o.push(xt([[0, x - 0.03], [0.075, x - 0.03], [0.08, x - 0.022], [0.08, x + 0.022], [0.07, x + 0.03], [0, x + 0.03]].reverse(), m, n, [0, y, 0]));
  const pale = conge([[0.07, -0.03], [0.17, -0.055], [0.3, -0.062], [0.3035, -0.03], [0.302, 0.05], [0.18, 0.05], [0.07, 0.03]], 0.012, 3);
  for (let i = 0; i < 8; i++) { const a = (i * PI) / 4 + 0.2, g = T(G(T(tz(pale, 0.005, m), null, [0.5, 0, 0])), null, [0, -PI / 2, 0]); o.push(T(G(T(G(g), null, [a, 0, 0])), [x, y, 0])); }
  const w = -2.212; for (let i = 0; i < (e ? 9 : 19); i++) { const r = 0.09 + (i * 0.225) / (e ? 8 : 18); o.push(T(tuyauRond(r, 0.0019, e ? 28 : 56), [w - (r > 0.27 ? (r - 0.27) * 0.5 : 0), y, 0])); }
  for (let i = 0; i < (e ? 6 : 12); i++) { const a = (i * PI) / (e ? 3 : 6) + 0.15, c = Math.cos(a), s = Math.sin(a); o.push(tuyau([[w - 0.002, y + 0.08 * c, 0.08 * s], [w - 0.002, y + 0.27 * c, 0.27 * s], [w - 0.03, y + 0.328 * c, 0.328 * s]], 0.0022, 'black', { rc: 0.01, radial: 5 })); }
  return G(o);
}

function tuyauRond(R, r, n) { return tourne([[R - r, 0], [R, -r], [R + r, 0], [R, r]], 'black', 'x', undefined, n); }

export const P266 = (api, opts = {}) => {
  const a0 = allege(!!opts.ensemble), { pt, pr, e } = chantier(api, opts, O266), m = 'black', o = [], n = e ? 24 : 40, xf = -2.424, xr = -2.61, Y0 = 0.913, Y1 = 1.901;
  // montants en U soudés aux boîtes à eau, chapeaux percés
  for (const s of [1, -1]) {
    o.push(tx([[s * 0.579, Y0], [s * 0.574, Y0], [s * 0.574, Y1], [s * 0.579, Y1]], xf - xr, m, { x: (xf + xr) / 2 }), pave(xf - 0.005, xf, Y0, Y1, Math.min(s * 0.579, s * 0.52), Math.max(s * 0.579, s * 0.52), m, 0.001), pave(xr, xr + 0.005, Y0, Y1, Math.min(s * 0.579, s * 0.52), Math.max(s * 0.579, s * 0.52), m, 0.001));
    o.push(ty(rr(0.186, 0.059, 0.004, 2, (xf + xr) / 2, s * 0.5495), 0.008, m, { y: Y0 + 0.004, trous: [[-2.56, s * 0.55, 0.0065], [-2.475, s * 0.55, 0.0065]] }), ty(rr(0.19, 0.062, 0.005, 3, (xf + xr) / 2, s * 0.5495), 0.01, m, { y: Y1 - 0.004, trous: [[-2.517, s * 0.55, 0.0075]] }), pave(xr, xf, 1.77, 1.835, Math.min(s * 0.52, s * 0.574), Math.max(s * 0.52, s * 0.574), m, 0.004));
    if (!e) o.push(vis([1.05, 1.2, 1.35, 1.5, 1.65].map((y) => [xf + 0.001, y, s * 0.548]), 0.0095, { axis: 'x' }));
  }
  // boîte à eau du haut (côté droit) plus haute que la boîte d'air ; cloison ; boîtes du bas
  o.push(tz(rr(0.18, 0.218, 0.022, e ? 3 : 6, -2.52, 1.88), 0.651, m, { z: 0.1945 }), tz(rr(0.18, 0.13, 0.022, e ? 3 : 6, -2.52, 1.836), 0.409, m, { z: -0.3355 }), pave(xr - 0.004, xf + 0.008, 1.745, 1.993, -0.134, -0.128, m, 0.001), tz(rr(0.17, 0.095, 0.018, e ? 3 : 5, -2.52, 0.965), 1.045, m, { z: 0 }), pave(xr, xf, 0.914, 1.012, -0.11, -0.104, m, 0.001));
  o.push(rond([-2.51, 1.988, 0.43], [0, 1, 0], [[0, 0], [0.027, 0], [0.027, 0.012], [0.036, 0.014], [0.037, 0.02], [0.037, 0.027], [0.03, 0.033], [0, 0.034]], 'zinc', n), tuyau([[-2.51, 1.994, 0.45], [-2.51, 1.994, 0.497]], 0.0045, 'zinc', { radial: 8 }));
  for (const z of [0.46, -0.09]) o.push(rond([xf - 0.004, 1.868, z], [1, 0, 0], [[0, 0], [0.017, 0], [0.017, 0.009], [0, 0.009]], m, 20), plein6([xf + 0.005, 1.868, z], [1, 0, 0], 0.014, 0.01, 'zinc'));
  o.push(rond([xf - 0.004, 1.868, 0.06], [1, 0, 0], [[0.008, 0], [0.018, 0], [0.018, 0.009], [0.008, 0.009], [0.008, 0]], m, 20), rond([xf - 0.004, RAD.pointeau[1], RAD.pointeau[2]], [1, 0, 0], [[0, 0], [0.017, 0], [0.017, 0.009], [0, 0.009]], m, 20));
  // faisceaux à ailettes, faces avant et arrière
  o.push(pave(-2.59, -2.44, 1.0, 1.79, -0.522, 0.522, C.ailettes, 0.001));
  const nf = e ? 22 : 60; for (let i = 0; i < nf; i++) { const y = 1.02 + (i * 0.745) / (nf - 1); o.push(pave(xr + 0.006, xr + 0.022, y, y + 0.004, -0.52, 0.52, 'blackCast', 0.0005)); }
  o.push(pave(xr + 0.004, xr + 0.02, 1.0, 1.78, -0.112, -0.102, m, 0.001));
  // tubulures, bourrelet au bout
  const tub = (p, r) => o.push(rond([xf - 0.02, p[1], p[2]], [1, 0, 0], [[r - 0.004, 0], [r, 0], [r, p[0] - xf + 0.012], [r + 0.0022, p[0] - xf + 0.014], [r + 0.0022, p[0] - xf + 0.018], [r, p[0] - xf + 0.02], [r - 0.004, p[0] - xf + 0.02], [r - 0.004, 0]], m, n));
  tub(RAD.eauHaut, 0.0254); tub(RAD.eauBas, 0.0254); tub(RAD.event, 0.0127); tub(RAD.airHaut, 0.0381); tub(RAD.airBas, 0.0381);
  // buse : caisson plié percé du passage du ventilateur, virole et retour des tôles
  const xc = -2.30, y0 = 1.03, y1 = 1.772;
  o.push(tx(rr(1.04, y1 - y0, 0.006, 3, 0, (y0 + y1) / 2), 0.004, m, { x: xc, trous: [[0, 1.404, 0.325]] }));
  o.push(ty(rr(xc - xf, 1.04, 0.003, 2, (xc + xf) / 2, 0), 0.004, m, { y: y1 - 0.002, trous: [[-2.35, 0.29, 0.03]] }), ty(rr(xc - xf, 1.04, 0.003, 2, (xc + xf) / 2, 0), 0.004, m, { y: y0 + 0.002 }), ...[1, -1].map((s) => tz([[xf, y0], [xc, y0], [xc, y1], [xf, y1]], 0.004, m, { z: s * 0.518 })));
  o.push(xt([[0.325, xc - 0.03], [0.329, xc - 0.03], [0.329, xc + 0.078], [0.333, xc + 0.082], [0.325, xc + 0.082], [0.325, xc - 0.03]], m, e ? 40 : 80, [0, 1.404, 0]));
  // croisillon à quatre plats et moyeu porte-moteur ; huit pattes de la virole
  o.push(xt([[0.066, -2.236], [0.072, -2.236], [0.072, -2.178], [0.066, -2.178], [0.066, -2.236]], m, n, [0, 1.404, 0]), xt([[0.028, -2.186], [0.067, -2.186], [0.067, -2.178], [0.028, -2.178], [0.028, -2.186]], m, n, [0, 1.404, 0]));
  for (const q of [1, 0, -1, 2]) { const a = [0.32, 0.32 + PI / 2, 0.32 + PI, 0.32 - PI / 2][(q + 4) % 4], c = Math.cos(a), s = Math.sin(a), k = [-s * 0.045, c * 0.045]; o.push(S.rod([-2.2, 1.404 + 0.05 * c + k[0], 0.05 * s + k[1]], [-2.2, 1.404 + 0.05 * c + k[0], 0.05 * s + k[1]].map((v, i) => (i ? v + [0, c, s][i] * 0.281 : v)), 0.0001, m, 3), T(G(T(S.box(0.036, 0.285, 0.005, m, { r: 0.001 }), [0, 0.19, 0.055])), [-2.198, 1.404, 0], [a, 0, 0])); }
  for (let i = 0; i < 8; i++) { const a = (i * PI) / 4 + 0.1 + (i % 2) * 0.35; o.push(T(G(pave(-0.05, -0.004, 0.329, 0.334, -0.017, 0.017, m, 0.001), pave(-0.006, -0.002, 0.331, 0.372, -0.017, 0.017, m, 0.001), e ? [] : vis([[-0.002, 0.354, 0]], 0.008, { axis: 'x' })), [-2.215, 1.404, 0], [a, 0, 0])); }
  // tôle de garde et patte du collecteur du ventilateur (P258), avis de danger, plaque du fabricant
  o.push(pave(xc + 0.001, xc + 0.004, 1.17, 1.745, 0.40, 0.52, m, 0.001), pave(xc + 0.004, xc + 0.014, 1.41, 1.56, 0.42, 0.54, m, 0.003), pave(-2.36, xc + 0.003, 1.772, 1.776, -0.52, -0.40, m, 0.001), pave(-2.36, xc + 0.003, 1.6, 1.774, -0.5245, -0.521, m, 0.001));
  if (!e) o.push(T(imprime('danger-ventilo', 0.12, 0.072, (g, W, H) => { g.fillStyle = '#c81e1e'; g.beginPath(); g.ellipse(W / 2, H * 0.28, W * 0.4, H * 0.2, 0, 0, 7); g.fill(); g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `900 ${H * 0.24}px Arial`; g.fillText('DANGER', W / 2, H * 0.29); g.fillStyle = '#111'; g.font = `700 ${H * 0.13}px Arial`; g.fillText('DO NOT OPERATE', W / 2, H * 0.63); g.fillText('WITHOUT GUARDS', W / 2, H * 0.82); }), [xc + 0.0026, 1.66, -0.33], [0, PI / 2, 0]), T(S.nameplate(0.055, 0.17), [-2.49, 1.63, -0.5795], [0, PI, 0]), soud([[xf - 0.002, 1.775, 0.52], [xf - 0.002, 1.775, -0.128]], 0.005, m), soud([[xf - 0.002, 1.775, -0.134], [xf - 0.002, 1.775, -0.53]], 0.005, m));
  pt(2, o, [0, 0, 0]);
  pt(1, ventilateur(e), [0.45, 0, 0]);
  if (!opts.monte && !e) { const g = moteurVentilateur(false).o; g.position.sub(V(O266)); api.add(G(g)); }
  allege(a0);
  return { view: { dir: [1, 0.6, -0.9], prises: pr({ eauHaut: prise(RAD.eauHaut, [1, 0, 0]), eauBas: prise(RAD.eauBas, [1, 0, 0]), event: prise(RAD.event, [1, 0, 0]), pointeau: prise([xf + 0.005, RAD.pointeau[1], RAD.pointeau[2]], [1, 0, 0]), airHaut: prise(RAD.airHaut, [1, 0, 0]), airBas: prise(RAD.airBas, [1, 0, 0]) }) } };
};

/** Origine de P270 : milieu du faisceau. Long selon X, faisceau vers +Z (dehors), ventilateurs vers -Z (moteur). */
export const O270 = [-2.0, 1.655, 0.872];
export const P270 = (api, opts = {}) => {
  const a0 = allege(!!opts.ensemble), { pt, pr, e } = chantier(api, opts, O270), m = 'black', n = e ? 24 : 48, xg = -2.49, xd = -1.51, yb = 1.405, yh = 1.905, z0 = 0.837, z1 = 0.868; // en retrait des renforts de la porte ajourée
  const o = [], bx = (x0, x1) => o.push(tz(rr(x1 - x0, yh - yb, 0.006, 3, (x0 + x1) / 2, (yh + yb) / 2), z1 - z0, m, { z: (z0 + z1) / 2, bevel: 0.002 }), rond([(x0 + x1) / 2, yh, 0.872], [0, 1, 0], [[0, 0], [0.024, 0], [0.024, 0.004], [0, 0.004]], m, 24), plein6([(x0 + x1) / 2, yh + 0.004, 0.872], [0, 1, 0], 0.05, 0.014, 'zinc'));
  bx(xg, xg + 0.07); bx(xd - 0.07, xd);
  o.push(pave(xg + 0.068, xd - 0.068, yb, yb + 0.012, z0, z1, m, 0.002), pave(xg + 0.068, xd - 0.068, yh - 0.012, yh, z0, z1, m, 0.002), pave(xg + 0.069, xd - 0.069, yb + 0.01, yh - 0.01, z0 + 0.006, z1 - 0.012, C.ailettes, 0.001));
  const nf = e ? 20 : 44; for (let i = 0; i < nf; i++) { const y = yb + 0.022 + (i * 0.452) / (nf - 1); o.push(pave(xg + 0.069, xd - 0.069, y, y + 0.0045, z1 - 0.013, z1 - 0.002, 'blackCast', 0.0005)); }
  if (!e) for (let i = 0; i < 56; i++) o.push(pave(xg + 0.085 + i * 0.0148, xg + 0.0862 + i * 0.0148, yb + 0.014, yh - 0.014, z1 - 0.011, z1 - 0.005, 'darkSteel', 0.0002));
  // orifices filetés vers -Z : deux de 1 1/2 po (aux bouts opposés) et un de purge
  const ps = [[xd - 0.035, 1.815, 0.0245], [xg + 0.035, 1.475, 0.0245], [xg + 0.035, 1.835, 0.014]];
  ps.forEach(([x, y, r]) => o.push(rond([x, y, z0 + 0.002], [0, 0, -1], [[r * 0.78, 0.004], [r * 1.35, 0], [r * 1.35, 0.034], [r * 1.25, 0.037], [r * 0.82, 0.037], [r * 0.78, 0.033], [r * 0.78, 0.004]], m, 32), cylD([x, y, z0 - 0.005], [0, 0, 1], r * 0.8, 0.002, 'black', 24)));
  o.push(plein6([ps[2][0], ps[2][1], z0 - 0.034], [0, 0, -1], 0.03, 0.01, 'zinc'));
  // caisson et ses deux ventilateurs électriques (couverts par la ligne 3)
  const zc = 0.752, x0 = xg + 0.072, x1 = xd - 0.072, F = [(x0 * 3 + x1) / 4 - 0.002, (x0 + x1 * 3) / 4 + 0.002], Rf = 0.2, yc = 1.655;
  o.push(tz([[x0, yb - 0.028], [x1, yb - 0.028], [x1, yh + 0.004], [x0, yh + 0.004]], 0.003, m, { z: zc, trous: F.map((x) => [x, yc, Rf - 0.012]) }), pave(x0, x1, yh + 0.001, yh + 0.004, zc, z0 - 0.004, m, 0.001), pave(x0, x1, yb - 0.028, yb - 0.025, zc, z0 - 0.004, m, 0.001), ...[x0, x1 - 0.003].map((x) => pave(x, x + 0.003, yb - 0.028, yh + 0.004, zc, z0 - 0.004, m, 0.001)));
  for (const x of F) {
    o.push(rond([x, yc, zc], [0, 0, -1], [[Rf - 0.012, 0], [Rf + 0.012, 0], [Rf + 0.012, 0.004], [Rf, 0.012], [Rf - 0.004, 0.034], [Rf - 0.012, 0.036], [Rf - 0.012, 0]], 'plastic', n), rond([x, yc, zc - 0.05], [0, 0, -1], [[0, 0], [0.054, 0], [0.054, 0.012], [0.03, 0.024], [0, 0.026]], 'plastic', n));
    for (let i = 0; i < (e ? 5 : 11); i++) { const r = 0.062 + i * (e ? 0.031 : 0.0125); o.push(rond([x, yc, zc - 0.052 + (r - 0.06) * 0.14], [0, 0, 1], [[r - 0.0022, 0], [r, -0.0022], [r + 0.0022, 0], [r, 0.0022], [r - 0.0022, 0]], 'plastic', n)); }
    for (let i = 0; i < 12; i++) { const a = (i * PI) / 6; o.push(S.rod([x + 0.05 * Math.cos(a), yc + 0.05 * Math.sin(a), zc - 0.053], [x + (Rf - 0.008) * Math.cos(a), yc + (Rf - 0.008) * Math.sin(a), zc - 0.032], 0.003, 'plastic', 6)); }
    for (let i = 0; i < 8; i++) { const a = (i * PI) / 4; o.push(T(G(T(tx(conge([[-0.02, 0.045], [0.024, 0.05], [0.036, 0.18], [-0.03, 0.182]], 0.006, 2), 0.003, 'plastic'), null, [0, 0.6, 0])), [x, yc, zc - 0.012], [0, 0, a])); }
    o.push(cylD([x, yc, zc + 0.03], [0, 0, -1], 0.052, 0.07, 'plastic', 28)); if (!e) o.push(vis([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [x + a * 0.133, yc + b * 0.158, zc - 0.003]), 0.0064, { axis: '-z' }));
  }
  pt(3, o, [0, 0, 0]);
  // charnière à piano du haut, supports du bas
  pt(5, [...piano('x', x0 + 0.004, x1 - 0.004, yh + 0.014, z0 - 0.002, 0.0045, 'zinc'), pave(x0 + 0.004, x1 - 0.004, yh + 0.006, yh + 0.0085, zc + 0.02, z0 - 0.004, 'zinc', 0.0005), pave(x0 + 0.004, x1 - 0.004, yh - 0.024, yh + 0.012, z0 - 0.0035, z0 - 0.001, 'zinc', 0.0005)], [0, 0.2, 0]);
  const xs = Array.from({ length: 4 }, (_, i) => x0 + 0.11 + i * 0.205);
  pt(2, [tx(conge([[0.79, 1.372], [0.836, 1.372], [0.836, 1.44], [0.822, 1.44], [0.79, 1.40]], 0.004, 2), 0.005, m, { x: xd - 0.068, trous: [[0.808, 1.385, 0.0045]] }), pave(xd - 0.068, xd - 0.03, 1.40, 1.44, 0.832, 0.8365, m, 0.001)], [0.12, -0.1, 0]);
  pt(4, [tz(conge([[x0, 1.378], [x0 + 0.02, 1.36], [x1 - 0.02, 1.36], [x1, 1.378], [x1, 1.404], [x0, 1.404]], 0, 2), 0.005, m, { z: 0.8335, trous: xs.map((x) => [x, 1.371, 0.006]) }), pave(x0, x1, 1.3985, 1.4035, 0.8335, 0.90, m, 0.001)], [0, -0.16, 0]);
  // vérin à gaz : rotules aux deux bouts
  const vb = [xd - 0.061, 1.386, 0.81], vh = [xd - 0.061, 1.745, 0.775];
  pt(1, [S.rod(vb, [vb[0], 1.60, 0.789], 0.009, 'black', 20), S.rod([vb[0], 1.60, 0.789], vh, 0.004, 'chrome', 14), ...[vb, vh].map((p) => G(S.ball(0.009, 'zinc', { pos: p }), S.rod(p, [p[0] - 0.012, p[1], p[2]], 0.004, 'zinc', 10)))], [0.2, 0, -0.1]);
  // visserie de 5/16 : 7 sur la charnière (dessus), 7 sur son retour, 4 au support du bas, 2 au vérin
  const D = 0.0079, ch = Array.from({ length: 7 }, (_, i) => x0 + 0.05 + (i * (x1 - x0 - 0.1)) / 6), P = [...ch.map((x) => ({ p: [x, yh + 0.0088, 0.79], d: [0, 1, 0], b: 0.0135 })), ...ch.map((x) => ({ p: [x, yh - 0.008, z0 - 0.0038], d: [0, 0, -1], b: 0 })), ...xs.map((x) => ({ p: [x + 0.09, 1.3975, 0.87], d: [0, -1, 0], b: 0 })), { p: [xd - 0.077, 1.386, 0.81], d: [-1, 0, 0], b: 0 }, { p: [xd - 0.077, 1.745, 0.775], d: [-1, 0, 0], b: 0 }];
  const k = (q, t) => V(q.p).addScaledVector(V(q.d), t), ec = (q, t) => V(q.d).multiplyScalar(t).toArray();
  P.forEach((q, i) => { const w = i < 10; if (w) pt(7, rondelle(q.p, q.d, D), ec(q, 0.06), { noLabel: i > 0, cache: true }); pt(6, vis1(k(q, 0.0032 + (w ? 0.0016 : 0)), q.d, D, 0.019), ec(q, 0.12), { noLabel: i > 0, cache: i > 6 }); });
  // 21 rondelles à ressort : une par vis et une de rechange au support du vérin
  P.forEach((q, i) => pt(8, rondelle(k(q, i < 10 ? 0.0016 : 0), q.d, D), ec(q, 0.09), { noLabel: i > 0, cache: true })); pt(8, rondelle([xd - 0.0555, 1.386, 0.81], [1, 0, 0], D), [0.05, 0, 0], { noLabel: true, cache: true });
  P.slice(0, 14).forEach((q, i) => pt(9, ecrou(k(q, i < 7 ? -0.0085 : -0.0085), V(q.d).negate().toArray(), D), ec(q, -0.07), { noLabel: i > 0, cache: true }));
  allege(a0);
  return { view: { dir: [-0.6, 0.45, -1], prises: pr({ entree: prise([ps[0][0], ps[0][1], z0 - 0.035], [0, 0, -1]), sortie: prise([ps[1][0], ps[1][1], z0 - 0.035], [0, 0, -1]) }) } };
};
void chacun; void hexa; void arc; void texte;
