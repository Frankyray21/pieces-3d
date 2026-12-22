// P14 à P24 : grue Hiab T-CLX 018 (bras hexagonal à deux rallonges, colonne, couronne d'orientation) et pince à tiges.
// La grue est construite « bras vers l'arrière, dans l'axe » ; tourner() l'oriente ensuite comme sur les photos.
import { THREE, S, M, PO, at, fus, serie, conge, rect, tole, bte, cyl, barre, boulon, boulons, soud, cintre, deco, cercle, grp } from './outils.js';
import { XG, ZG, FY, FC } from './avant.js';
import { prise } from '../_commun/raccords.js';

export const ANGLE = 0.385;                    // 22° vers la droite (photo de face)
export const YB = 1.93;                       // axe du bras
export const XAV = 1.82;                      // bout avant du bras
const Y0 = FY + FC + 0.019;                   // dessus de la flèche
/** Oriente un objet construit dans l'axe autour de l'axe de la couronne. */
export function tourner(o) { const g = new THREE.Group(), h = new THREE.Group(); h.position.set(-XG, 0, -ZG); h.add(o); g.add(h); g.position.set(XG, 0, ZG); g.rotation.y = ANGLE; return g; }
/** Point du repère « dans l'axe » amené à sa place sur la machine. */
export function pt([x, y, z]) { const c = Math.cos(ANGLE), s = Math.sin(ANGLE), a = x - XG, b = z - ZG; return [XG + c * a + s * b, y, ZG - s * a + c * b]; }
/** Direction du repère « dans l'axe » amenée sur la machine. */
export const dir = ([u, v, w]) => { const c = Math.cos(ANGLE), s = Math.sin(ANGLE); return [c * u + s * w, v, c * w - s * u]; };
const pr = (p, d) => prise(pt(p), dir(d));

const hexa = (hw, hh) => conge([[-hw, -hh * 0.62], [-hw * 0.3, -hh], [hw * 0.3, -hh], [hw, -hh * 0.62], [hw, hh * 0.62], [hw * 0.3, hh], [-hw * 0.3, hh], [-hw, hh * 0.62]], 0.008, 3).map(([z, y]) => [z + ZG, y + YB]);
/** Caisson hexagonal creux de x0 à x1. */
const caisson = (hw, hh, t, x0, x1, m = 'noirGrue') => { const o = tole('zy', hexa(hw, hh), (x0 + x1) / 2, Math.abs(x1 - x0), m, [hexa(hw - t, hh - t)]); o.userData.hasInterior = true; return o; };
const verin = (a, b, r, rt, sortie, m = 'noirGrue') => {   // vérin de a (fond) à b (œil de tige)
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B), f = L * (1 - sortie), g = new THREE.Group();
  g.add(cyl(r, f, m, 'x', [f / 2, 0, 0]), cyl(r * 1.13, r * 0.9, m, 'x', [f - r * 0.45, 0, 0]), cyl(r * 1.06, r * 0.5, m, 'x', [r * 0.25, 0, 0]), cyl(rt, L - f + 0.02, 'chrome', 'x', [(L + f) / 2 - 0.01, 0, 0]));
  g.position.copy(A); g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), B.sub(A).normalize()); return g;
};

export const P16 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k);
  const I = [0.052, 0.1], J = [0.043, 0.09], K = [0.034, 0.08];
  // --- bras intérieur : caisson, collet de sortie, chape, colonne et vérin de levage
  const xc = XG + 0.0, ya = Y0 + 0.165, yp = 1.775, tab = 'noirGrue';
  const col = (() => { const m = S.extrude(rect(-0.062, -0.062, 0.062, 0.062, 0.012), 0.9, M(tab), { holes: [rect(-0.052, -0.052, 0.052, 0.052, 0.006)] }); m.rotation.x = Math.PI / 2; return at(grp(m), [xc, ya + 0.45, ZG]); })();
  const tete = conge([[xc - 0.07, 1.56], [xc + 0.068, 1.56], [xc + 0.072, 1.76, 0.05], [xc + 0.03, 1.822, 0.04], [xc - 0.03, 1.822, 0.04], [xc - 0.07, 1.74]], 0.012);
  const joueB = conge([[1.8, 1.845], [1.79, 1.79, 0.03], [xc + 0.03, 1.735, 0.04], [xc - 0.04, 1.735, 0.04], [1.6, 1.79, 0.05], [1.53, 1.75, 0.03], [1.46, 1.75, 0.03], [1.39, 1.845]], 0.01);
  const yo = 1.785, bx = 1.495;
  p(1, grp(
    caisson(I[0], I[1], 0.007, XAV, 0.8), caisson(I[0] + 0.009, I[1] + 0.009, 0.0115, 0.86, 0.8), caisson(I[0] + 0.004, I[1] + 0.004, 0.007, XAV, XAV - 0.03),
    ...[-1, 1].map((s) => soud([[XAV - 0.03, YB + s * 0.02, ZG + 0.057], [XAV - 0.03, YB + 0.05, ZG + 0.057]], 0.006, tab)),
    col, bte(xc - 0.1, ya, ZG - 0.1, xc + 0.1, ya + 0.018, ZG + 0.1, tab, 0.003),
    ...[[1, 0], [-1, 0], [0, 1], [0, -1]].map(([a, b]) => (a ? tole('xy', [[xc + a * 0.06, ya + 0.016], [xc + a * 0.095, ya + 0.016], [xc + a * 0.06, ya + 0.1]], ZG, 0.01, tab) : tole('zy', [[ZG + b * 0.06, ya + 0.016], [ZG + b * 0.095, ya + 0.016], [ZG + b * 0.06, ya + 0.1]], xc, 0.01, tab))),
    ...[-1, 1].map((s) => tole('xy', tete, ZG + s * 0.069, 0.014, tab)), ...[-1, 1].map((s) => tole('xy', joueB, ZG + s * 0.046, 0.012, tab)),
    cyl(0.0195, 0.18, 'steel', 'z', [xc, yp, ZG]), ...[-1, 1].map((s) => cyl(0.034, 0.012, tab, 'z', [xc, yp, ZG + s * 0.082])), ...[-1, 1].map((s) => cyl(0.02, 0.008, 'zinc', 'z', [xc, yp, ZG + s * 0.092], { seg: 6 })),
    // vérin de levage, chape au bas de la colonne
    ...[-1, 1].map((s) => tole('xy', conge([[xc - 0.06, ya + 0.02], [xc - 0.06, ya + 0.14], [bx + 0.03, ya + 0.1, 0.02], [bx + 0.02, ya + 0.03, 0.02]], 0), ZG + s * 0.036, 0.012, tab)),
    verin([bx + 0.06, ya + 0.07, ZG], [bx, yo, ZG], 0.036, 0.02, 0.31), cyl(0.016, 0.1, 'steel', 'z', [bx + 0.06, ya + 0.07, ZG]), S.ring(0.034, 0.016, 0.05, M(tab), { axis: 'z', pos: [bx + 0.06, ya + 0.07, ZG] }), S.ring(0.032, 0.015, 0.05, M(tab), { axis: 'z', pos: [bx, yo, ZG] }), cyl(0.015, 0.13, 'steel', 'z', [bx, yo, ZG]),
    bte(bx + 0.005, 1.42, ZG - 0.05, xc - 0.05, 1.46, ZG + 0.05, tab, 0.004),
    // bloc de retenue du vérin de levage, ses deux orifices (côté droit) et les tubes d'acier vers les deux bouts du fût
    bte(1.514, 1.03, ZG + 0.026, 1.566, 1.128, ZG + 0.06, tab, 0.004), cintre([[1.536, 1.12, ZG + 0.043], [1.518, 1.435, ZG + 0.043], [1.517, 1.45, ZG + 0.02]], 0.0055, 'steel', 0.012, 8), cintre([[1.543, 1.04, ZG + 0.043], [1.552, 0.905, ZG + 0.043], [1.553, 0.89, ZG + 0.02]], 0.0055, 'steel', 0.012, 8),
    // inscriptions du bras, des deux côtés
    ...[1, -1].flatMap((s) => [['HIAB', 1.42, 0.13, 0.036, '#c23b22'], ['T-CLX 018', 1.63, 0.19, 0.036, '#d8d6cf']].map(([t, x, w, h, c]) => { const d = texteBras(t, w, h, c); d.position.set(x, YB, ZG + s * 0.0535); d.rotation.y = s > 0 ? 0 : Math.PI; return d; })),
    // plaque de charge, sur la face droite de la colonne
    at(tableau(), [xc, 1.3, ZG + 0.0645]),
  ), [0, 0, 0]);

  // --- rallonge I et son vérin du dessus ; rallonge II et son vérin du flanc gauche
  p(2, grp(
    caisson(J[0], J[1], 0.006, 1.7, 0.68), caisson(J[0] + 0.01, J[1] + 0.01, 0.0115, 0.735, 0.68), bte(0.68, YB + 0.09, ZG - 0.03, 0.735, YB + 0.165, ZG + 0.03, tab, 0.008),
    verin([1.76, YB + 0.139, ZG + 0.005], [0.7, YB + 0.139, ZG + 0.005], 0.029, 0.016, 0.16), cyl(0.0095, 0.75, 'steel', 'x', [1.305, YB + 0.181, ZG + 0.005]), bte(1.655, YB + 0.158, ZG - 0.018, 1.72, YB + 0.204, ZG + 0.05, tab, 0.004), bte(0.872, YB + 0.158, ZG - 0.09, 0.945, YB + 0.2, ZG + 0.025, tab, 0.004),
    cyl(0.009, 0.09, 'zinc', 'z', [0.7, YB + 0.139, ZG], { seg: 12 }),
  ), [-0.65, 0, 0]);
  p(3, grp(
    caisson(K[0], K[1], 0.006, 1.6, 0.5), caisson(K[0] + 0.011, K[1] + 0.012, 0.0115, 0.6, 0.545), bte(0.545, YB - 0.045, ZG - 0.125, 0.6, YB + 0.03, ZG - 0.04, tab, 0.008),
    verin([1.7, YB - 0.012, ZG - 0.095], [0.56, YB - 0.012, ZG - 0.095], 0.029, 0.016, 0.2), cyl(0.009, 0.08, 'zinc', 'y', [0.572, YB - 0.008, ZG - 0.095], { seg: 12 }),
    // bloc d'orifices du vérin II et son tube rigide ; peigne à brides sous le bout du bras
    bte(0.87, YB - 0.064, ZG - 0.198, 0.945, YB + 0.008, ZG - 0.09, tab, 0.004), cyl(0.0095, 0.74, 'steel', 'x', [1.31, YB - 0.05, ZG - 0.112]), bte(1.655, YB - 0.064, ZG - 0.126, 1.69, YB - 0.03, ZG - 0.085, tab, 0.004),
    bte(0.49, YB - 0.108, ZG - 0.045, 0.512, YB - 0.078, ZG + 0.045, tab, 0.002), bte(0.505, YB - 0.108, ZG - 0.08, 0.545, YB - 0.1, ZG + 0.156, tab, 0.002),
    bte(0.49, YB - 0.082, ZG - 0.05, 0.505, YB + 0.082, ZG + 0.05, tab, 0.004),
  ), [-1.25, 0, 0]);
  // --- axes, attaches de vérin, vis et rondelles
  p(5, grp(cyl(0.012, 0.13, 'steel', 'z', [1.755, YB + 0.139, ZG]), cyl(0.018, 0.006, 'steel', 'z', [1.755, YB + 0.139, ZG + 0.068])), [0, 0.2, 0.25]);
  p(6, grp(cyl(0.012, 0.12, 'steel', 'y', [1.7, YB - 0.012, ZG - 0.095]), cyl(0.018, 0.006, 'steel', 'y', [1.7, YB + 0.05, ZG - 0.095])), [0, 0.2, -0.25]);
  const at7 = [1, -1].map((s) => [1.755, YB + 0.139, ZG + s * 0.046]), at9 = [1, -1].map((s) => [1.7, YB - 0.012 + s * 0.042, ZG - 0.075]);
  serie(api, 7, fus(tole('xy', conge([[-0.03, -0.06], [0.03, -0.06], [0.022, 0.022], [-0.022, 0.022]], 0.014), 0, 0.012, tab, [[0, 0, 0.0125]])), at7, (q) => [0.1, 0.2, Math.sign(q[2] - ZG) * 0.14]);
  serie(api, 9, fus(tole('xz', conge([[-0.03, 0.03], [0.03, 0.03], [0.022, -0.042], [-0.022, -0.042]], 0.014), 0, 0.012, tab, [[0, -0.02, 0.0125]])), at9, (q) => [0.1, (q[1] - YB) * 3, -0.2]);
  const rz = [Math.PI / 2, 0, 0], v8 = fus(S.bolt(0.008, 0.012, M('zinc'))), v6 = fus(S.bolt(0.006, 0.012, M('zinc'))), w8 = fus(S.washer(0.008, 0.0042, 0.0016, M('zinc')));
  const p8 = [1, -1].flatMap((s) => [-0.016, 0.016].map((d) => [[1.755 + d, YB + 0.095, ZG + s * 0.0525], [s * Math.PI / 2, 0, 0]]));
  serie(api, 8, v8, p8.map(([q, r]) => [[q[0], q[1], q[2] + Math.sign(q[2] - ZG) * 0.0016], r]), (q) => [0.1, 0.2, Math.sign(q[2] - ZG) * 0.3]);
  serie(api, 11, w8, p8.map(([q, r]) => [[q[0], q[1], q[2] + Math.sign(q[2] - ZG) * 0.0008], r]), (q) => [0.1, 0.2, Math.sign(q[2] - ZG) * 0.24]);
  serie(api, 10, v6, [1, -1].flatMap((s) => [-0.016, 0.016].map((d) => [[1.7 + d, YB - 0.012 + s * 0.048, ZG - 0.062], s > 0 ? [0, 0, 0] : [Math.PI, 0, 0]])), (q) => [0.1, (q[1] - YB) * 5, -0.2]);
  // cales, butées, patins de glissement à la sortie des caissons
  const c0 = fus(bte(-0.03, -0.022, -0.0005, 0.03, 0.022, 0, 'zinc')), c1 = fus(bte(-0.03, -0.022, -0.001, 0.03, 0.022, 0, 'zinc'));
  [1, -1].forEach((s) => { serie(api, 12, c0, [[0.83, YB, ZG + s * 0.0615]], [-0.1, 0, s * 0.2]); serie(api, 12, c1, [[0.83, YB, ZG + s * 0.0628]], [-0.1, 0, s * 0.26]); });
  serie(api, 13, fus(bte(-0.012, -0.03, -0.006, 0.012, 0.03, 0.006, tab, 0.002)), [1, -1].map((s) => [1.62, YB, ZG + s * 0.0405]), (q) => [0.4, 0, Math.sign(q[2] - ZG) * 0.25]);
  serie(api, 20, fus(S.bolt(0.008, 0.022, M('zinc'), { axis: 'z' })), [[[1.62, YB + 0.018, ZG + 0.0465]], [[1.62, YB + 0.018, ZG - 0.0465], [0, Math.PI, 0]]], (q) => [0.4, 0, Math.sign(q[2] - ZG) * 0.33]);
  const pat = fus(bte(-0.028, -0.004, -0.02, 0.028, 0.004, 0.02, 'cream', 0.0015)), cg = [[0.83, 0.0945], [0.71, 0.0845]].flatMap(([x, h]) => [1, -1].map((s) => [x, YB + s * h, ZG]));
  serie(api, 18, pat, cg, (q) => [q[0] > 0.8 ? 0 : -0.4, Math.sign(q[1] - YB) * 0.22, 0]);
  const c18 = (k) => cg.map((q) => [q[0], q[1] + Math.sign(q[1] - YB) * k, q[2]]);
  serie(api, 19, fus(bte(-0.028, -0.0005, -0.02, 0.028, 0.0005, 0.02, 'zinc')), c18(0.0046), (q) => [q[0] > 0.8 ? 0 : -0.4, Math.sign(q[1] - YB) * 0.27, 0]);
  serie(api, 19, fus(bte(-0.028, -0.001, -0.02, 0.028, 0.001, 0.02, 'zinc')), c18(0.0062), (q) => [q[0] > 0.8 ? 0 : -0.4, Math.sign(q[1] - YB) * 0.31, 0]);
  serie(api, 21, fus(S.bolt(0.008, 0.016, M('zinc'), { axis: 'z' })), [[[0.7, YB + 0.139, ZG + 0.046]], [[0.572, YB - 0.008, ZG - 0.126], [0, Math.PI, 0]]], (q) => [-0.7, 0, Math.sign(q[2] - ZG) * 0.2]);
  return { view: { dir: [0.35, 0.35, 1.2] } };
};
function texteBras(t, w, h, c) {
  return deco(w, h, (g, W, H) => { g.fillStyle = c; g.font = `700 ${H * 0.95}px "Arial Narrow", Arial, sans-serif`; g.textBaseline = 'middle'; const l = g.measureText(t).width; g.save(); g.scale(W / l, 1); g.fillText(t, 0, H * 0.54); g.restore(); }, { ppm: 3000 });
}
/** Tableau de charge redessiné (valeurs publiques du T-CLX 018 à deux rallonges : 995 kg à 1,2 m, 920 à 2,0 m, 610 à 3,0 m). */
function tableau() {
  const g = grp(bte(-0.05, -0.085, -0.0005, 0.05, 0.085, 0.0009, 'zinc'));
  const d = deco(0.096, 0.166, (c, W, H) => {
    c.fillStyle = '#f1efe8'; c.fillRect(0, 0, W, H); c.fillStyle = '#c8321f'; c.fillRect(0, 0, W, 22);
    c.fillStyle = '#fff'; c.font = '900 15px Arial'; c.textBaseline = 'middle'; c.fillText('HIAB', 5, 12); c.font = '700 9px Arial'; c.textAlign = 'right'; c.fillText('T-CLX 018', W - 5, 12);
    const x0 = 12, y0 = 118, kx = 25, ky = 0.079; c.strokeStyle = '#9a9a94'; c.lineWidth = 0.4;
    for (let i = 0; i <= 3; i++) { c.beginPath(); c.moveTo(x0 + i * kx, y0); c.lineTo(x0 + i * kx, 32); c.stroke(); }
    for (let i = 0; i <= 4; i++) { c.beginPath(); c.moveTo(x0, y0 - i * 250 * ky); c.lineTo(x0 + 3.15 * kx, y0 - i * 250 * ky); c.stroke(); }
    const P = [[1.2, 995], [2.0, 920], [3.0, 610]];
    c.strokeStyle = '#c8321f'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(x0 + 0.4 * kx, y0 - 995 * ky); P.forEach(([a, b]) => c.lineTo(x0 + a * kx, y0 - b * ky)); c.lineTo(x0 + 3 * kx, y0); c.stroke();
    c.fillStyle = '#1b1b1b'; c.textAlign = 'center'; c.font = '700 6.5px Arial';
    P.forEach(([a, b]) => { c.beginPath(); c.arc(x0 + a * kx, y0 - b * ky, 1.6, 0, 7); c.fill(); }); [1, 2, 3].forEach((i) => c.fillText(`${i} m`, x0 + i * kx, y0 + 6));
    c.strokeStyle = '#1b1b1b'; c.lineWidth = 0.5; c.font = '700 8px Arial';
    ['m', ...P.map((q) => q[0].toFixed(1))].forEach((t, i) => { c.strokeRect(6 + i * 21, 130, 21, 14); c.fillText(t, 16.5 + i * 21, 137.5); }); ['kg', ...P.map((q) => q[1])].forEach((t, i) => { c.strokeRect(6 + i * 21, 144, 21, 14); c.fillText(String(t), 16.5 + i * 21, 151.5); });
  }, { fond: '#f1efe8', ppm: 5200 });
  d.position.z = 0.0013; g.add(d); return g;
}

export const P17 = (api) => {
  const pos = [[0.795, 0.1005], [0.675, 0.0905]].flatMap(([x, h]) => [1, -1].map((s) => [[x, YB + s * h, ZG], s > 0 ? [0, 0, 0] : [Math.PI, 0, 0]]));
  const k = (v) => (q) => [q[0] > 0.7 ? 0.08 : -0.08, Math.sign(q[1] - YB) * v, 0], d = (h, x = 0, z = 0) => pos.map(([q, r]) => [[q[0] + x, q[1] + Math.sign(q[1] - YB) * h, q[2] + z], r]);
  serie(api, 3, fus(bte(-0.03, -0.006, -0.018, 0.03, 0.006, 0.018, 'cream', 0.002)), pos, k(0));
  serie(api, 4, fus(tole('xz', conge([[-0.034, -0.02], [0.034, -0.02], [0.034, 0.02], [-0.034, 0.02]], 0.006), 0.012, 0.01, 'noirGrue'), bte(-0.036, -0.012, -0.022, -0.026, 0.017, 0.022, 'noirGrue', 0.002)), pos, k(0.05));
  serie(api, 1, fus(S.bolt(0.016, 0.035, M('zinc'))), d(0.017), k(0.12));
  serie(api, 2, fus(S.nut(0.024, 0.013, M('zinc')), S.ring(0.0165, 0.0085, 0.003, M('zinc')).translateY(0.006)), d(-0.013), k(-0.03));
  return { view: { dir: [0.5, 0.5, 1.1] } };
};

export const P18 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k), y1 = Y0 + 0.019, y2 = y1 + 0.121;
  const vis = (n, R, ph = 0) => Array.from({ length: n }, (_, i) => { const a = ph + (i / n) * 2 * Math.PI; return [XG + Math.cos(a) * R, 0, ZG + Math.sin(a) * R]; });
  p(3, tole('xz', conge([[-0.19, -0.165], [0.19, -0.165], [0.19, 0.165], [-0.19, 0.165]], 0.03).map(([x, z]) => [x + XG, z + ZG]), Y0 + 0.0095, 0.019, 'noirChassis', [[XG, ZG, 0.07], ...vis(8, 0.135, 0.2).map((q) => [q[0], q[2], 0.0085])]), [0, -0.22, 0]);
  // couronne SE9B : carter, anneau tournant, vis sans fin et moteur
  const w = ZG + 0.17, ym = y1 + 0.052;
  p(2, grp(
    S.lathe([[0.075, y1], [0.152, y1], [0.158, y1 + 0.006], [0.158, y1 + 0.082], [0.152, y1 + 0.088], [0.13, y1 + 0.09], [0.075, y1 + 0.09], [0.075, y1]], M('blackCast'), { seg: 64, pos: [XG, 0, ZG] }),
    S.lathe([[0.072, y1 + 0.09], [0.128, y1 + 0.09], [0.13, y1 + 0.094], [0.13, y2 - 0.003], [0.127, y2], [0.072, y2], [0.072, y1 + 0.09]], M('steel'), { seg: 64, pos: [XG, 0, ZG] }), S.torus(0.13, 0.0035, M('rubber'), { pos: [XG, y1 + 0.092, ZG] }),
    cyl(0.047, 0.32, 'blackCast', 'x', [XG, ym, w]), bte(XG - 0.12, y1 + 0.006, ZG + 0.06, XG + 0.12, y1 + 0.084, w, 'blackCast', 0.01), ...[-1, 1].map((s) => cyl(0.056, 0.016, 'blackCast', 'x', [XG + s * 0.155, ym, w])),
    boulons([0, 1, 2, 3].map((i) => [XG + 0.163, ym + Math.cos(i * 1.571 + 0.785) * 0.045, w + Math.sin(i * 1.571 + 0.785) * 0.045]), 0.008, 0.01, 'x', 'zinc', 0.0117),
    cyl(0.042, 0.12, 'noirGrue', 'x', [XG - 0.225, ym, w]), cyl(0.045, 0.03, 'noirGrue', 'x', [XG - 0.3, ym, w]), bte(XG - 0.312, ym - 0.042, w + 0.02, XG - 0.27, ym + 0.042, w + 0.055, 'noirGrue', 0.004),
    S.ball(0.004, M('zinc'), { pos: [XG + 0.05, ym + 0.049, w] }),
  ), [0, 0, 0]);
  const anc = tourner(grp(tole('xz', cercle(XG, ZG, 0.15, 56), y2 + 0.0105, 0.021, 'noirChassis', [[XG, ZG, 0.04]]), S.weldRing(0.09, 0.006, M('noirChassis'), { pos: [XG, y2 + 0.021, ZG] })));
  p(4, anc, [0, 0.22, 0]);
  // 16 vis M12 dans l'anneau tournant ; 15 vis à tête creuse de 5/8 (carter), rondelles de blocage
  serie(api, 1, fus(S.bolt(0.012, 0.04, M('zinc'))), vis(16, 0.128).map((q) => [q[0], y2 + 0.0235, q[2]]), [0, 0.4, 0]);
  serie(api, 6, fus(S.washer(0.0125, 0.0063, 0.0025, M('zinc'))), vis(8, 0.128).map((q) => [q[0], y2 + 0.0222, q[2]]), [0, 0.31, 0]);
  const c58 = fus(S.lathe([[0, 0.0045], [0.0062, 0.0045], [0.0062, 0.016], [0.0119, 0.016], [0.0119, 0], [0.0079, 0], [0.0079, -0.076], [0, -0.076]].reverse(), M('blackOxide'), { seg: 20 }));
  serie(api, 5, c58, vis(15, 0.142, 0.1).map((q) => [[q[0], Y0 - 0.0225, q[2]], [Math.PI, 0, 0]]), [0, -0.42, 0]);
  serie(api, 7, fus(S.washer(0.0145, 0.0082, 0.003, M('zinc'))), vis(15, 0.142, 0.1).slice(0, 8).map((q) => [q[0], Y0 - 0.0208, q[2]]), [0, -0.32, 0]);
  return { view: { dir: [0.8, 0.6, 1.1] } };
};

export const P15 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(tourner(o)), e, k), ps = (r, proto, poses, e) => poses.forEach((q) => { const o = proto.clone(); const g = grp(o); at(g, Array.isArray(q[0]) ? q[0] : q, Array.isArray(q[0]) ? q[1] : null); api.part(r, grp(tourner(g)), typeof e === 'function' ? e(Array.isArray(q[0]) ? q[0] : q) : e); });
  api.part(2, tourner(api.sub('P16')), [0, 0.12, 0]);
  api.part(6, tourner(api.sub('P17')), [-0.25, 0.12, 0.45]);
  api.part(10, api.sub('P18'), [0, -0.3, 0]);
  // bout du bras : plaque de la pince, axe et ses deux joues
  p(5, grp(bte(0.468, YB - 0.1, ZG - 0.075, 0.488, YB + 0.1, ZG + 0.075, 'noirGrue', 0.004), boulons([[-0.075, -0.055], [-0.075, 0.055], [0.075, -0.055], [0.075, 0.055]].map(([y, z]) => [0.468, YB + y, ZG + z]), 0.0127, 0.03, '-x', 'zinc', 0.021)), [-0.35, 0, 0]);
  p(8, grp(cyl(0.0125, 0.15, 'steel', 'z', [0.64, YB + 0.139, ZG]), cyl(0.019, 0.006, 'steel', 'z', [0.64, YB + 0.139, ZG + 0.076])), [-0.2, 0.3, 0.2]);
  for (const s of [1, -1]) p(9, tole('xy', conge([[0.6, YB + 0.07], [0.68, YB + 0.07], [0.67, YB + 0.165], [0.61, YB + 0.165]], 0.014), ZG + s * 0.058, 0.01, 'noirGrue', [[0.64, YB + 0.139, 0.013]]), [-0.2, 0.3, s * 0.16]);
  p(7, grp(bte(0.95, YB + 0.101, ZG - 0.05, 1.09, YB + 0.106, ZG + 0.05, 'noirGrue', 0.001), bte(0.95, YB + 0.101, ZG + 0.047, 1.09, YB + 0.215, ZG + 0.052, 'noirGrue', 0.001), bte(0.95, YB + 0.211, ZG - 0.03, 1.09, YB + 0.216, ZG + 0.052, 'noirGrue', 0.001)), [0, 0.35, 0.1]);
  p(1, boulon(0.008, 0.016, 'y', [1.02, YB + 0.2165, ZG + 0.01]), [0, 0.45, 0.1]);
  // colliers : deux de 2 1/2 po (faisceaux), dix de 3/4 po (boyaux du bras)
  for (const s of [1, -1]) p(3, grp(at(S.ring(0.041, 0.034, 0.03, M('noirGrue'), { axis: 'y', seg: 28 }), [COLLIER[0], YB + COLLIER[1], ZG + s * COLLIER[2]], [0, 0, -0.42]), barre([COLLIER[0] - 0.012, YB + COLLIER[1] + 0.03, ZG + s * 0.05], [1.337, YB - 0.186, ZG + s * 0.0565], 0.0035, 'zinc', 8)), [0, -0.1, s * 0.35]);
  const bride = fus(tole('zy', conge([[-0.019, -0.001], [0.019, -0.001], [0.019, 0.022], [-0.019, 0.022]], 0.006), 0, 0.016, 'plastic', [[0, 0.011, 0.0095]]), S.bolt(0.006, 0.001, M('zinc')).translateY(0.022));
  // six sous le bout du bras (rangée des boyaux de la pince), deux sur chaque tube rigide des vérins
  ps(4, bride, [...PEIGNE.z.map((z) => [[PEIGNE.x, YB - 0.108, ZG + z], [Math.PI, 0, 0]]), ...[1.17, 1.5].map((x) => [[x, YB + 0.17, ZG + 0.005], [0, 0, 0]]), ...[1.17, 1.5].map((x) => [[x, YB - 0.04, ZG - 0.1075], [Math.PI + 0.4225, 0, 0]])], (q) => (q[0] < 0.6 ? [-0.1, -0.25, 0] : [0, q[1] > YB + 0.1 ? 0.3 : 0.05, q[1] > YB + 0.1 ? 0.05 : -0.35]));
  // porte-boyaux : bras coudés sous le bras, et maillons de chaîne 4/0
  const hang = (s) => grp(tole('xy', conge([[1.06, YB - 0.095], [1.08, YB - 0.115, 0.02], [1.3, YB - 0.115, 0.02], [1.33, YB - 0.155, 0.02], [1.355, YB - 0.155, 0.012], [1.36, YB - 0.1, 0.02], [1.33, YB - 0.06, 0.03], [1.06, YB - 0.06, 0.02], [1.02, YB - 0.12, 0.02], [1.02, YB - 0.155, 0.012], [1.045, YB - 0.16, 0.012]], 0.006), ZG + s * 0.0565, 0.008, 'noirGrue', [[1.337, YB - 0.137, 0.007], [1.034, YB - 0.137, 0.007]]), boulons([[1.1, YB - 0.085, ZG + s * 0.0605], [1.26, YB - 0.085, ZG + s * 0.0605]], 0.0095, 0.012, s > 0 ? 'z' : '-z'));
  for (const s of [1, -1]) {
    p(11, hang(s), [0, -0.15, s * 0.4]);
    const lien = (() => { const a = 0.017, b = 0.013, P = []; for (let i = 0; i < 24; i++) { const t = (i / 24) * 2 * Math.PI; P.push([Math.cos(t) * b, Math.sin(t) * b + Math.sign(Math.sin(t)) * a, 0]); } return S.tube(P, 0.0032, M('zinc'), { closed: true, seg: 40, radial: 8 }); })();
    p(14, at(grp(lien), [1.337, YB - 0.137 - 0.024, ZG + s * 0.0565], [0, Math.PI / 2, 0]), [0, -0.25, s * 0.4]);
  }
  // phares du bras : potence coudée et barre
  const xl = 1.79;
  p(13, grp(bte(xl - 0.035, YB - 0.05, ZG - 0.064, xl + 0.01, YB + 0.03, ZG - 0.054, 'noirGrue', 0.002), S.tube([[xl - 0.012, YB, ZG - 0.07], [xl - 0.012, YB + 0.06, ZG - 0.085], [xl - 0.012, YB + 0.085, ZG - 0.13], [xl - 0.012, YB + 0.21, ZG - 0.13], [xl - 0.012, YB + 0.222, ZG - 0.1]], 0.008, M('noirGrue'), { seg: 40 })), [0.15, 0.1, -0.3]);
  p(12, grp(bte(xl - 0.03, YB + 0.218, ZG - 0.22, xl + 0.012, YB + 0.226, ZG + 0.22, 'noirGrue', 0.002), bte(xl + 0.008, YB + 0.2, ZG - 0.22, xl + 0.013, YB + 0.226, ZG + 0.22, 'noirGrue', 0.001)), [0.15, 0.3, 0]);
  for (const dz of [-0.09, -0.115]) { p(15, boulon(0.0079, 0.035, 'y', [xl - 0.012, YB + 0.2285, ZG + dz]), [0.15, 0.42, 0]); p(16, S.washer(0.0085, 0.0042, 0.002, M('zinc'), { pos: [xl - 0.012, YB + 0.2271, ZG + dz] }), [0.15, 0.36, 0]); }
  return { view: { dir: [0.35, 0.35, 1.2] } };
};

// ------------------------------------------------------------------ pince
const PX = 0.224, PY = YB - 0.02, INC = 0.68;      // axe du poignet, inclinaison du corps
/** Point et direction du repère du corps de la pince, ramenés dans le repère « dans l'axe ». */
const co = ([x, y, z]) => { const c = Math.cos(Math.PI + INC), s = Math.sin(Math.PI + INC); return [PX + c * x - s * y, PY + s * x + c * y, ZG + z]; };
const cod = ([x, y]) => { const c = Math.cos(Math.PI + INC), s = Math.sin(Math.PI + INC); return [c * x - s * y, s * x + c * y, 0]; };
/** Rangée de brides sous le bout du bras, collier de faisceau pendu à chaque porte-boyaux (x, hauteur / YB, écart / ZG). */
export const PEIGNE = { x: 0.525, y: -0.119, z: [-0.057, -0.019, 0.019, 0.057, 0.095, 0.133] };
export const COLLIER = [1.318, -0.31, 0.078];
/** Orifices de la grue et de la pince, une seule définition, au repère de la machine. Affectation : voir circuit.js. */
export const PRISES = {
  levage: [1.1, 1.058].map((y) => ({ ...pr([1.54, y, ZG + 0.06], [0, 0, 1]) })),
  rallonge: [pr([1.72, YB + 0.185, ZG + 0.006], [1, 0, 0]), pr([1.69, YB + 0.181, ZG + 0.05], [0, 0, 1])],
  liaisonI: [-0.042, -0.072].map((z) => pr([0.945, YB + 0.181, ZG + z], [1, 0, 0])), liaisonII: [-0.15, -0.18].map((z) => pr([0.945, YB - 0.012, ZG + z], [1, 0, 0])),
  poignet1: [-1, 1].map((s) => pr([0.375, YB + s * 0.047, ZG - 0.064], [0, 0, -1])), poignet2: [0.019, -0.019].map((d) => pr([PX + d, PY - 0.062, ZG + 0.045], [0, -1, 0])),
  rotateur: [0.18, 0.24].map((x) => pr(co([x, 0.068, 0]), cod([0, 1]))), pince: [0.412, 0.487].map((x) => pr(co([x, 0.183, 0]), cod([0, 1]))),
  couronne: [0.021, -0.021].map((d) => prise([XG - 0.291, Y0 + 0.071 + d, ZG + 0.225], [0, 0, 1])),
};
/** Repère du corps de la pince : +X le long du corps, vers les mâchoires. */
const corps = (o) => { const g = grp(o); g.position.set(PX, PY, ZG); g.rotation.z = Math.PI + INC; return g; };
/** Actionneur rotatif hydraulique (axe Z) : corps, brides boulonnées, bouts d'arbre. */
const actionneur = (r, L) => grp(cyl(r, L, 'noirGrue', 'z', [0, 0, 0]), ...[-1, 1].flatMap((s) => [cyl(r * 1.12, 0.022, 'noirGrue', 'z', [0, 0, s * (L / 2 - 0.011)]), cyl(r * 0.72, 0.012, 'steel', 'z', [0, 0, s * (L / 2 + 0.006)])]), bte(r * 0.4, -r * 0.8, -L * 0.36, r + 0.014, r * 0.8, L * 0.36, 'noirGrue', 0.006));

export const P19 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k), dz = [0, 0, 0];
  const ax = 0.375, rA = 0.056, LA = 0.215, LB = 0.185;
  // poignet 1 : axe vertical, fixé à la plaque du bout du bras
  const A = actionneur(rA, LA); A.rotation.x = Math.PI / 2; p(1, grp(at(grp(A), [ax, YB, ZG]), ...[-1, 1].map((s) => cyl(0.0125, 0.016, 'noirGrue', 'z', [ax, YB + s * 0.047, ZG - 0.056]))), [0.1, 0, 0]);
  // étrier 1 : cadre en C qui tourne avec l'arbre du poignet 1
  const yh = LA / 2 + 0.013, w = 0.056;
  p(6, grp(bte(0.3, YB + yh, ZG - w, ax + 0.05, YB + yh + 0.0127, ZG + w, 'noirGrue', 0.003), bte(0.3, YB - yh - 0.0127, ZG - w, ax + 0.05, YB - yh, ZG + w, 'noirGrue', 0.003), tole('xy', conge([[0.302, YB - yh - 0.0127], [0.302, YB + yh + 0.0127], [0.288, YB + yh + 0.0127], [0.288, YB - yh - 0.0127]], 0), ZG, 2 * w, 'noirGrue'),
    ...[-1, 1].map((s) => soud([[0.303, YB + s * yh, ZG - w + 0.004], [0.303, YB + s * yh, ZG + w - 0.004]], 0.007, 'noirGrue'))), [-0.1, 0.0, 0.0]);
  // poignet 2 : axe horizontal, derrière l'étrier
  p(1, grp(at(actionneur(0.05, LB), [PX, PY, ZG]), ...[-0.019, 0.019].map((d) => cyl(0.0125, 0.022, 'noirGrue', 'y', [PX + d, PY - 0.051, ZG + 0.045]))), [-0.1, 0.25, 0]);
  p(7, grp(bte(0.18, PY + 0.063, ZG - 0.06, 0.29, PY + 0.068, ZG + 0.06, 'rougePince', 0.001), tole('xy', conge([[0.281, PY + 0.05], [0.288, PY + 0.05], [0.288, PY + 0.068], [0.281, PY + 0.068]], 0), ZG, 0.12)), [0, 0.42, 0]);
  // étrier 2 : chape rouge inclinée
  const flasque = conge([[-0.055, -0.05, 0.05], [-0.055, 0.05, 0.05], [0.05, 0.062], [0.13, 0.045], [0.13, -0.045], [0.05, -0.062]], 0.012, 6);
  const zf = LB / 2 + 0.019;
  p(6, corps(grp(...[-1, 1].map((s) => tole('xy', flasque, s * (zf + 0.002), 0.0175, 'rougePince')), bte(0.118, -0.06, -zf - 0.0105, 0.1335, 0.06, zf + 0.0105, 'rougePince', 0.003), ...[-1, 1].map((s) => soud([[0.117, -0.05, s * (zf - 0.008)], [0.117, 0.05, s * (zf - 0.008)]], 0.007)))), [-0.25, -0.12, 0]);
  // rotateur 360° dans l'axe du corps
  p(2, corps(grp(cyl(0.052, 0.15, 'noirGrue', 'x', [0.215, 0, 0]), cyl(0.066, 0.016, 'noirGrue', 'x', [0.142, 0, 0]), cyl(0.066, 0.02, 'noirGrue', 'x', [0.285, 0, 0]), cyl(0.058, 0.03, 'steel', 'x', [0.31, 0, 0]), cyl(0.075, 0.016, 'noirGrue', 'x', [0.328, 0, 0]),
    ...[0.18, 0.24].map((x) => cyl(0.012, 0.024, 'zinc', 'y', [x, 0.056, 0], { seg: 6 })))), [-0.42, -0.35, 0]);
  api.part(5, corps(at(api.sub('P22'), [0.337, 0, 0])), [-0.62, -0.6, 0]);
  // --- longues vis de 10,5 po au travers de l'étrier 1, avec leurs entretoises et écrous borgnes
  for (const s of [1, -1]) {
    const q = [0.32, YB, ZG + s * 0.036];
    p(4, S.shell(0.0143, 0.0102, 2 * yh, M('steel'), { pos: q, seg: 24 }), [-0.05, 0, s * 0.3]);
    p(11, S.bolt(0.019, 10.5 * PO, M('zinc'), { pos: [q[0], YB + yh + 0.0165, q[2]] }), [-0.05, 0.42, s * 0.3]);
    p(3, S.lathe([[0, -0.03], [0.0095, -0.03], [0.012, -0.028], [0.0143, -0.017], [0.0143, 0], [0, 0]], M('zinc'), { seg: 24, pos: [q[0], YB - yh - 0.0165, q[2]] }), [-0.05, -0.35, s * 0.3]);
  }
  // --- boulonnerie : brides des actionneurs (3/8 × 1 po), pattes (3/8 × 1,25 po), étriers (3/4 × 3,25 po)
  const v1 = fus(S.bolt(0.0095, 0.0254, M('zinc'), { axis: 'z' })), v2 = fus(S.bolt(0.0095, 0.032, M('zinc'), { axis: 'z' })), r1 = fus(S.washer(0.0105, 0.005, 0.0022, M('zinc'), { axis: 'z' }));
  const pose = (g, r, proto, e) => { const o = new THREE.Group(); o.add(proto.clone()); const h = g(o); api.part(r, h, e, { noLabel: true }); };
  const cer = (n, R, ph = 0) => Array.from({ length: n }, (_, i) => [Math.cos(ph + i * 2 * Math.PI / n) * R, Math.sin(ph + i * 2 * Math.PI / n) * R]);
  let prem = true;
  const vr = (g, v, e, m = 9, k = 0.0022) => { // vis et sa rondelle
    const o = grp(v.clone()); o.children[0].position.z = k; api.part(m, g(o), e, { noLabel: !prem }); const w1 = grp(r1.clone()); w1.children[0].position.z = 0.0011; api.part(14, g(w1), e.map((x) => x * 0.75), { noLabel: !prem }); prem = false;
  };
  for (const s of [1, -1]) {
    for (const [a, b] of cer(8, 0.047)) vr((o) => { const g = grp(at(o, [0, 0, 0], s > 0 ? [0, 0, 0] : [0, Math.PI, 0])); g.position.set(PX + a * 0.94, PY + b * 0.94, ZG + s * LB / 2); return g; }, v1, [0, 0, s * 0.35]);
    for (const [a, b] of cer(8, 0.049, 0.39)) vr((o) => { const g = grp(at(o, [0, 0, 0], [-s * Math.PI / 2, 0, 0])); g.position.set(ax + a, YB + s * LA / 2, ZG + b); return g; }, v1, [0.12, s * 0.3, 0]);
  }
  for (const [y, z] of cer(8, 0.058, 0.39)) vr((o) => corps(at(grp(at(o, [0, 0, 0], [0, -Math.PI / 2, 0])), [0.1175, y * 0.8, z * 0.8])), v2, [-0.2, 0.1, 0], 10);
  const v34 = fus(S.bolt(0.019, 0.083, M('zinc'), { axis: 'x' })), w34 = fus(S.washer(0.02, 0.0097, 0.003, M('zinc'), { axis: 'x' })), n34 = fus(S.nut(0.0286, 0.016, M('zinc'), { axis: 'x' }));
  const p34 = [];
  for (const y of [-0.075, 0.075]) for (const z of [-0.042, 0.042]) p34.push([[0.2885, YB + y, ZG + z], [0, Math.PI, 0], (o) => o]);
  for (const y of [-0.048, 0.048]) for (const z of [-0.048, 0.048]) p34.push([[0.336, y, z], [0, 0, 0], corps]);
  p34.forEach(([q, r, f], i) => {
    const s = r[1] ? -1 : 1, mk = (o, d) => f(at(grp(o.clone()), [q[0] + s * d, q[1], q[2]], r)), e = i < 4 ? [-0.2, 0.05, 0] : [-0.2, -0.2, 0];
    api.part(12, mk(v34, 0.003), e, { noLabel: i > 0 }); api.part(15, mk(w34, 0.0015), e.map((v) => v * 0.7), { noLabel: i > 0 });
    api.part(15, mk(w34, -0.055), e.map((v) => v * 0.3), { noLabel: true }); api.part(16, mk(n34, -0.0645), e.map((v) => v * 0.15), { noLabel: i > 0 });
  });
  for (const s of [1, -1]) for (const y of [1, -1]) api.part(15, at(fus(S.washer(0.02, 0.0097, 0.003, M('zinc'))), [0.32, YB + y * (yh + 0.0145), ZG + s * 0.036]), [-0.05, y * 0.3, s * 0.3], { noLabel: true });
  for (const z of [-0.03, 0.03]) { p(8, boulon(0.0063, 0.03, 'y', [0.235, PY + 0.0695, ZG + z]), [0, 0.52, 0]); p(13, S.washer(0.007, 0.0033, 0.0014, M('zinc'), { pos: [0.235, PY + 0.0687, ZG + z] }), [0, 0.47, 0]); }
  return { view: { dir: [0.35, 0.3, 1.2] } };
};

// Mâchoires, repère local : +X vers la tige, tige de Ø 89 mm (axe Z) serrée au centre T.
const TX = 0.235, PV = [0.115, 0.062], RI = 0.058, ZA = 0.055, ZM = 0.032, CA = [0.045, 0.14], CB = [0.232, 0.13];
const arc = (a, b, r = RI, n = 12) => Array.from({ length: n + 1 }, (_, i) => { const t = ((a + ((b - a) * i) / n) * Math.PI) / 180; return [TX + Math.cos(t) * r, Math.sin(t) * r]; });
const fixe = () => {
  const f = conge([...[[0.012, -0.062], [0.12, -0.092, 0.03], [0.235, -0.094, 0.04], [0.318, -0.06, 0.03], [0.316, -0.012, 0.006]], ...arc(-12, -140), ...[[0.16, 0.012], [0.153, 0.062, 0.03], [0.125, 0.098, 0.03], [0.075, 0.098, 0.02], [0.072, 0.145, 0.026], [0.05, 0.168, 0.02], [0.012, 0.165, 0.01]]], 0, 5);
  return grp(...[-1, 1].map((s) => tole('xy', f, s * (ZA + 0.0024), 0.0175, 'rougePince', [[...PV, 0.019], [...CA, 0.0128]])), bte(0, -0.072, -0.075, 0.0165, 0.168, 0.075, 'rougePince', 0.003),
    tole('xy', conge([[0.12, -0.085], [0.235, -0.0875], [0.235, -0.075], [0.12, -0.07]], 0.004), 0, 0.1, 'rougePince'), bte(0.016, -0.03, -0.05, 0.028, 0.05, 0.05, 'rougePince', 0.002),
    ...[-1, 1].map((s) => soud([[0.0175, -0.055, s * (ZA + 0.0125)], [0.0175, 0.155, s * (ZA + 0.0125)]], 0.007)));
};
const mobile = () => {
  const f = conge([...[[0.085, 0.045, 0.02], [0.09, 0.088, 0.025], [0.17, 0.11, 0.03], [0.205, 0.156, 0.02], [0.256, 0.156, 0.025], [0.315, 0.075, 0.04], [0.319, 0.012, 0.006]], ...arc(12, 140), ...[[0.15, 0.036, 0.02], [0.11, 0.032, 0.02]]], 0, 5);
  return grp(...[-1, 1].map((s) => tole('xy', f, s * ZM, 0.0127, 'rougePince', [[...PV, 0.0162], [...CB, 0.0128]])), tole('xy', conge([[0.17, 0.088], [0.2, 0.1], [0.262, 0.098], [0.298, 0.06], [0.286, 0.052], [0.255, 0.086], [0.205, 0.088], [0.176, 0.077]], 0.003), 0, 0.056, 'rougePince'));
};
const coquille = (a, b) => [...arc(a, b, RI - 0.001), ...arc(b, a, 0.0448)];

export const P23 = (api) => {
  api.part(1, fus(fixe()), [0, 0, 0]);
  for (const s of [1, -1]) api.part(2, fus(S.shell(0.75 * PO, 0.625 * PO, 1.5 * PO * 0.55, M('brass'), { axis: 'z', pos: [...PV, s * (ZA + 0.003)] })), [0, 0, s * 0.14]);
  return { view: { dir: [0.6, 0.4, 1.1] } };
};
export const P24 = (api) => { api.part(1, fus(mobile()), [0, 0.01, 0]); return { view: { dir: [0.6, 0.4, 1.1] } }; };

export const P22 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k);
  api.part(12, api.sub('P23'), [0, -0.1, 0]);
  api.part(13, api.sub('P24'), [0.1, 0.18, 0]);
  p(1, grp(verin([...CA, 0], [...CB, 0], 0.027, 0.0127, 0.34), S.ring(0.024, 0.0127, 0.042, M('noirGrue'), { axis: 'z', pos: [...CA, 0] }), S.ring(0.022, 0.0127, 0.04, M('steel'), { axis: 'z', pos: [...CB, 0] }), ...[0.075, 0.15].map((x) => cyl(0.008, 0.022, 'zinc', 'y', [x, 0.172, 0], { seg: 6 }))), [0, 0.32, 0]);
  const axe = (r, L, [x, y], zo = 0) => grp(cyl(r, L * PO, 'steel', 'z', [x, y, zo]), bte(x - 0.009, y - 0.03, zo + (L * PO) / 2 - 0.004, x + 0.009, y + 0.006, zo + (L * PO) / 2, 'steel', 0.001));
  p(7, axe(0.0127, 4.13, CB), [0.05, 0.2, 0.26]);
  p(8, axe(0.0127, 5.47, CA), [0, 0.2, 0.3]);
  p(9, axe(0.0159, 5.47, PV), [0, 0, 0.3]);
  // rondelles de butée
  const rd = (R, r, e) => fus(S.ring(R, r, e, M('brass'), { axis: 'z', seg: 28 }));
  serie(api, 4, rd(0.0235, 0.0162, 0.0016), [1, -1].flatMap((s) => [[...PV, s * 0.0395], [...PV, s * 0.0475]]), (q) => [0, 0, Math.sign(q[2]) * (Math.abs(q[2]) > 0.04 ? 0.18 : 0.12)]);
  serie(api, 5, rd(0.0235, 0.0162, 0.0032), [1, -1].map((s) => [...PV, s * 0.0435]), (q) => [0, 0, Math.sign(q[2]) * 0.15]);
  serie(api, 6, rd(0.0195, 0.013, 0.0016), [1, -1].flatMap((s) => [[...CA, s * 0.0225], [...CB, s * 0.0225]]), (q) => [0, 0.2, Math.sign(q[2]) * 0.12]);
  // garnitures de serrage
  p(11, tole('xy', coquille(22, 132), 0, 0.075, 'darkSteel'), [0.12, 0.06, 0]);
  p(10, tole('xy', coquille(-22, -132), 0, 0.1, 'darkSteel'), [0.12, -0.05, 0]);
  // graisseurs, vis des axes et du flasque
  serie(api, 2, fus(cyl(0.004, 0.008, 'zinc', 'z', [0, 0, 0], { seg: 6 }), cyl(0.0028, 0.01, 'zinc', 'y', [0, 0.006, 0.004]), S.ball(0.0033, M('zinc'), { pos: [0, 0.012, 0.004] })), [[...CA, -0.0735], [...PV, -0.0735]].map((q) => [q, [0, Math.PI, 0]]), [0, 0, -0.2]);
  p(3, grp(cyl(0.004, 0.008, 'zinc', 'z', [...CB, -0.0565], { seg: 6 }), S.ball(0.0033, M('zinc'), { pos: [...CB, -0.0625] })), [0.05, 0.2, -0.2]);
  const v = [[...CA, 0.0695], [...PV, 0.0695], [...CB, 0.0525]].map(([x, y, z]) => [x, y - 0.022, z]);
  serie(api, 14, fus(S.bolt(0.0095, 0.019, M('zinc'), { axis: 'z' })), v.map(([x, y, z]) => [x, y, z + 0.0022]), (q) => [0, 0.05, 0.4]);
  serie(api, 16, fus(S.washer(0.0105, 0.005, 0.0022, M('zinc'), { axis: 'z' })), v.map(([x, y, z]) => [x, y, z + 0.0011]), (q) => [0, 0.05, 0.35]);
  const f = [-0.055, 0.12].flatMap((y) => [-0.064, 0.064].map((z) => [0.0165, y, z])).concat([[0.0165, 0.02, 0.064], [0.0165, 0.02, -0.064], [0.0165, 0.155, 0.02], [0.0165, 0.155, -0.02]]);
  serie(api, 15, fus(S.bolt(0.0127, 0.032, M('zinc'), { axis: 'x' })), f.map(([x, y, z]) => [x + 0.003, y, z]), [0.1, 0, 0]);
  serie(api, 17, fus(S.washer(0.0135, 0.0067, 0.003, M('zinc'), { axis: 'x' })), f.map(([x, y, z]) => [x + 0.0015, y, z]), [0.05, 0, 0]);
  return { view: { dir: [0.6, 0.4, 1.1] } };
};

export const P14 = (api) => {
  api.part(1, api.sub('P15'), [0, 0, 0]);
  api.part(2, tourner(api.sub('P19')), [-0.35, 0.1, 0.25]);
  return { view: { dir: [0.35, 0.45, 1.2] } };
};
