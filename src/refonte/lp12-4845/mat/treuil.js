// Treuil de câble X-Spec XW-900 / XW-1300 (P012) et sa vis d'enroulement (P013) : pages 9 et 10 du GA035.
// P012 : X vers l'avant (sortie du câble), axe du tambour sur Z, chaîne du côté -Z, moteur du côté +Z.
// P013 : axe de la vis sur Z, origine au milieu ; posé dans P012 tourné d'un demi-tour.
import { S, G, T, C, PI, conge, fondre, bloc, arc, rr, sous, prise } from '../commun.js';
import { N, boulon, plate, fendue, ecrou, revo, dep, barre, soud, graisseur, bossage, estLeger, tx, ty, tz } from './outils.js';

const P38 = 0.0095, P12 = 0.0127, P516 = 0.0079;
const rz = (p, m, seg = 32, pos) => revo(p, m, seg, pos, 'z');
const bz = (a, b, z0, z1, m, seg = 30, pos) => rz([[a, z0], [b, z0], [b, z1], [a, z1], [a, z0]], m, seg, pos);
/** Vis à épaulement (tête cylindrique creuse, portée lisse, bout fileté) le long de axe. */
const epaule = (p, axe, L) => { const g = G(S.lathe([[0, -L - 0.016], [0.0044, -L - 0.016], [0.0047, -L], [0.0063, -L], [0.0063, 0], [0.0095, 0], [0.0095, 0.0075], [0.0085, 0.008], [0.004, 0.008], [0.004, 0.0035], [0, 0.0035]], 'blackOxide', { axis: axe, seg: 18 })); g.position.set(...p); return g; };

export function P013(api, { leger = false } = {}) {
  const m = C.rouge, K = leger ? { noLabel: true } : {};
  // Porte-roulements : plaques en équerre, alésage, trou de l'arbre de guidage, pattes à vis.
  for (const [ref, s] of [['1', 1], ['3', -1]]) {
    const c = conge([[-0.075, -0.114], [0.045, -0.114], [0.075, -0.075], [0.075, 0.075], [-0.075, 0.075]], 0.006);
    api.part(ref, fondre(tz(c, 0.012, m, { z: s * 0.1975, trous: [[0, 0, 0.0165], [0, -0.0535, 0.0085]] }), tz(c, 0.017, m, { z: s * 0.183, trous: [[0, 0, 0.0276], [0, -0.0535, 0.0172]] }),
      ...[[-0.062, 0.062], [0.062, 0.062], [0.062, -0.055]].map(([x, y]) => dep(S.cyl(0.0055, 0.0012, 'black', { axis: 'z', seg: 14 }), [x, y, s * 0.2037]))), [0, 0, s * 0.32], K);
    api.part('2', T(S.bearing(0.0275, 0.015, 0.013, C.acier, { axis: 'z' }), [0, 0, s * 0.182]), [0, 0, s * 0.24], K);
  }
  // Vis à deux filets croisés (losanges) : rainures hélicoïdales droite et gauche, bouts usinés.
  const vis = [rz([[0, -0.19], [0.0148, -0.19], [0.0148, -0.172], [0.019, -0.17], [0.019, 0.17], [0.0148, 0.172], [0.0148, 0.206], [0.0127, 0.208], [0.0127, 0.309], [0, 0.309]], C.acier, 34)];
  for (const s of [-1, 1]) vis.push(S.tube([...Array(181)].map((_, i) => { const t = i / 180, a = s * t * 9 * 2 * PI; return [0.0176 * Math.cos(a), 0.0176 * Math.sin(a), -0.13 + 0.26 * t]; }), 0.0024, 'blackOxide', { seg: 420, radial: 6 }));
  api.part('4', fondre(...vis), [0, 0, 0], K);
  api.part('5', bz(0.0066, 0.0222, -0.195, -0.1905, C.acier), [0, 0, -0.42], K);
  api.part('23', boulon([0, 0, -0.195], '-z', P12, 0.032), [0, 0, -0.5], K);
  api.part('9', rz([[0, -0.187], [0.0112, -0.187], [0.0112, -0.176], [0.0168, -0.174], [0.0168, 0.174], [0.0112, 0.176], [0.0112, 0.187], [0, 0.187]], 'chrome', 30, [0, -0.0535, 0]), [0, -0.16, 0], K);
  api.part('14', bloc(-0.062, -0.0495, -0.114, -0.0835, -0.1745, 0.1745, m, 0.0015), [-0.12, -0.12, 0], K);
  for (const s of [-1, 1]) {
    api.part('22', fendue([-0.056, -0.099, s * 0.2035], s > 0 ? 'z' : '-z', P516), [0, 0, s * 0.42], K);
    api.part('25', boulon([-0.056, -0.099, s * 0.2035], s > 0 ? 'z' : '-z', P516, 0.032, { e: 0.0018 }), [0, 0, s * 0.46], K);
  }
  // Bloc suiveur : deux alésages en croix, tenon bas autour de l'arbre de guidage.
  api.part('6', fondre(tz(conge([[-0.051, -0.03], [-0.03, -0.03], [-0.03, -0.08], [0.03, -0.08], [0.03, -0.03], [0.051, -0.03], [0.051, 0.051], [-0.051, 0.051]], 0.003), 0.087, m, { trous: [[0, 0, 0.0255], [0, -0.0535, 0.0215]] }), dep(S.shell(0.0325, 0.0185, 0.006, m, { axis: 'x' }), [-0.052, 0, 0])), [0, 0, 0], K);
  for (const s of [-1, 1]) {
    api.part('7', bz(0.0193, 0.0254, s * 0.0295 - 0.0125, s * 0.0295 + 0.0125, C.laiton), [0, 0, s * 0.11], K);
    api.part('8', dep(tz([...arc(0, 0, 0.0262, 100, 440, 24), ...arc(0, 0, 0.0215, 440, 100, 24)], 0.0013, 'blackOxide'), [0, 0, s * 0.0438]), [0, 0, s * 0.15], K);
  }
  api.part('10', bz(0.017, 0.0214, -0.043, 0.043, 'black', 28, [0, -0.0535, 0]), [0, -0.1, 0.12], K);
  api.part('11', dep(tz([...arc(0, 0, 0.022, 100, 440, 24), ...arc(0, 0, 0.0182, 440, 100, 24)], 0.0013, 'blackOxide'), [0, -0.0535, 0.0442]), [0, -0.1, 0.18], K);
  // Doigt suiveur, son chapeau à deux vis et le graisseur ; second graisseur au bloc.
  api.part('12', revo([[0, -0.051], [0.018, -0.051], [0.018, -0.024], [0.008, -0.022], [0.006, -0.0155], [0, -0.0155]], C.laiton, 24), [-0.14, 0, 0], K);
  api.part('13', fondre(revo([[0, -0.0625], [0.031, -0.0625], [0.0327, -0.061], [0.0327, -0.0552], [0, -0.0552]], m, 30)), [-0.2, 0, 0], K);
  for (const s of [-1, 1]) api.part('24', boulon([-0.0625, 0, s * 0.024], '-x', P38, 0.0254), [-0.26, 0, 0], K);
  api.part('15', graisseur([-0.0625, 0, 0], [-1, 0, 0]), [-0.3, 0, 0], K);
  api.part('15', graisseur([0.051, 0.022, 0], [1, 0, 0]), [0.1, 0, 0], K);
  api.part('26', dep(S.nut(0.0064, 0.0064, 'blackOxide'), [0.042, 0.0488, 0.0355]), [0.05, 0.1, 0.05], K);
  // Porte-galets : tôle pliée ajourée, deux flasques à trois bossages.
  const y0 = 0.051, flasque = (z) => tz([[-0.05, y0], [0.05, y0], [0.074, 0.073, 0], ...arc(0.0965, 0.0915, 0.019, -70, 90, 8), [0.05, 0.11], [0.03, 0.144], [-0.045, 0.144], ...arc(-0.0555, 0.1285, 0.0165, 80, 170, 6), ...arc(-0.0965, 0.0915, 0.019, 90, 250, 8), [-0.074, 0.073]], 0.0065, m, { z, trous: [[0.0965, 0.0915, 0.0066], [-0.0965, 0.0915, 0.0066], [-0.0555, 0.1285, 0.0066], [0.0105, 0.0765, 0.0], rr(0.072, 0.009, 0.0044, 4, 0.0, 0.0855), rr(0.052, 0.009, 0.0044, 4, 0.005, 0.107)].filter((t) => t.length !== 3 || t[2] > 0) });
  api.part('18', fondre(flasque(-0.0405), flasque(0.0405), bloc(-0.05, 0.05, y0, y0 + 0.0085, -0.0375, 0.0375, m), ty(conge([[-0.03, -0.0375], [0.049, -0.0375], [0.049, 0.0375], [-0.03, 0.0375]], 0.003), 0.0075, m, { y: 0.1405, trous: [[0.0605 - 0.02, 0.016, 0.0064], [0.0605 - 0.02, -0.016, 0.0064]] }), soud([[-0.048, y0 + 0.004, 0.0442], [0.048, y0 + 0.004, 0.0442]], 0.005, m)), [0, 0.16, 0], K);
  for (const s of [-1, 1]) api.part('20', rz([[0.0064, -0.036], [0.0125, -0.036], [0.0127, -0.034], [0.0127, 0.034], [0.0125, 0.036], [0.0064, 0.036], [0.0064, -0.036]], C.acier, 24, [0, 0, 0]).rotateX(0) && dep(S.shell(0.0127, 0.0064, 0.062, C.acier), [0.0405, 0.0995, s * 0.016]), [0.02, 0.3, s * 0.06], K);
  api.part('20', dep(S.shell(0.0135, 0.0064, 0.072, C.acier, { axis: 'z' }), [-0.0555, 0.1285, 0]), [-0.12, 0.26, 0], K);
  for (const s of [-1, 1]) api.part('19', dep(rz([[0.0064, -0.036], [0.0255, -0.036], [0.0255, -0.029], [0.013, -0.0225], [0.013, 0.0225], [0.0255, 0.029], [0.0255, 0.036], [0.0064, 0.036], [0.0064, -0.036]], C.acier, 30), [s * 0.0965, 0.0915, 0]), [s * 0.16, 0.16, 0], K);
  for (const s of [-1, 1]) api.part('27', epaule([0.0405, 0.1443, s * 0.016], 'y', 0.082), [0.02, 0.42, s * 0.06], K);
  for (const [x, y] of [[-0.0965, 0.0915], [0.0965, 0.0915], [-0.0555, 0.1285]]) {
    api.part('27', epaule([x, y, 0.0438], 'z', 0.0885), [x * 1.4, 0.16, 0.3], K);
    api.part('28', dep(G(S.nut(0.0143, 0.0085, 'zinc', { axis: 'z' }), S.shell(0.0062, 0.0046, 0.004, C.bleuMoteur, { axis: 'z', pos: [0, 0, -0.006] })), [x, y, -0.0493]), [x * 1.4, 0.16, -0.24], K);
  }
  for (const x of [-0.036, 0.022]) for (const z of [-0.029, 0.029]) {
    api.part('16', fendue([x, y0 + 0.0085, z], 'y', P38), [0, 0.34, 0], K);
    api.part('17', boulon([x, y0 + 0.0085, z], 'y', P38, 0.032, { e: 0.0021 }), [0, 0.38, 0], K);
  }
  api.part('21', dep(S.shell(0.004, 0.0024, 0.05, C.acier), [0, 0, 0.248]), [0, 0.12, 0.2], K);
  return { view: { dir: [-0.9, 0.7, 0.9] } };
}

// ---------------------------------------------------------------- P012
const D = { x: 0.006, y: 0.178 }, V = { x: 0.282, y: 0.132 };          // axes du tambour et de la vis
/** Orifices du moteur du treuil. */
export const PRISES_TREUIL = { moteurA: prise([D.x - 0.013, D.y + 0.055, 0.372], [0, 1, 0]), moteurB: prise([D.x + 0.017, D.y + 0.055, 0.372], [0, 1, 0]) };
/** Chaîne 40 : suite de maillons le long d'une boucle tendue sur deux pignons. */
function chaine40(R2, R1, z) {
  const p = 0.0127, dx = D.x - V.x, dy = D.y - V.y, L = Math.hypot(dx, dy), a = Math.atan2(dy, dx), f = Math.acos((R2 - R1) / L), b = L * Math.sin(f);
  const seg = [b, 2 * R1 * f, b, R2 * (2 * PI - 2 * f)], tot = seg.reduce((s, v) => s + v), n = 2 * Math.round(tot / p / 2), o = [];
  const e = (c, r, t) => [c[0] + r * Math.cos(t), c[1] + r * Math.sin(t)], v = [V.x, V.y], d = [D.x, D.y];
  const pt = (s) => {
    if (s < b) { const [x, y] = e(v, R2, a + f); return [x + Math.cos(a + f - PI / 2) * s, y + Math.sin(a + f - PI / 2) * s, a + f - PI / 2]; }
    s -= b; if (s < seg[1]) { const t = a + f - s / R1; return [...e(d, R1, t), t - PI / 2]; }
    s -= seg[1]; if (s < b) { const [x, y] = e(d, R1, a - f), t = a - f - PI / 2; return [x + Math.cos(t) * s, y + Math.sin(t) * s, t]; }
    s -= b; const t = a - f - s / R2; return [...e(v, R2, t), t - PI / 2];
  };
  const r = 0.0052, huit = [...arc(-p / 2, 0, r, 90, 270, 5), ...arc(p / 2, 0, r, -90, 90, 5)];
  for (let i = 0; i < n; i++) { const [x, y, t] = pt(((i + 0.5) * tot) / n), w = i % 2 ? 0.0058 : 0.0076; o.push(dep(G(tz(huit, 0.0013, 'steel', { z: w }), tz(huit, 0.0013, 'steel', { z: -w }), i % 2 ? T(S.cyl(0.004, 0.011, 'steel', { axis: 'z', seg: 8 }), [-p / 2, 0, 0]) : null, i % 2 ? T(S.cyl(0.004, 0.011, 'steel', { axis: 'z', seg: 8 }), [p / 2, 0, 0]) : null), [x, y, z], [0, 0, t])); }
  return fondre(...o);
}
/** Tôle perforée : trous en quinconce dans le rectangle [x0, x1] x [y0, y1]. */
const perfo = (x0, x1, y0, y1, r = 0.0042, p = 0.0125) => { const o = []; let k = 0; for (let y = y0 + r; y <= y1 - r; y += p * 0.866, k++) for (let x = x0 + r + (k % 2) * p / 2; x <= x1 - r; x += p) o.push(arc(x, y, r, 0, 300, 5)); return o; };

export function P012(api) {
  const m = C.rouge, Z = 0.2095;
  // Base : tôle ajourée et quatre blocs d'attache taraudés.
  api.part('3', fondre(ty(conge([[-0.19, -0.2025], [0.19, -0.2025], [0.19, 0.2025], [-0.19, 0.2025]], 0.004), 0.0125, m, { y: 0.0063, trous: [rr(0.17, 0.13, 0.014, 4, -0.055, 0), rr(0.07, 0.1, 0.014, 4, 0.12, 0), [-0.16, -0.12, 0.0075], [-0.16, 0.12, 0.0075], [0.15, -0.14, 0.0075], [0.15, 0.14, 0.0075]] }),
    ...[-1, 1].flatMap((s) => [-0.1365, 0.1565].map((x) => bloc(x - 0.032, x + 0.032, 0.0125, 0.044, s * 0.174, s * 0.2028, m, 0.002))), soud([[-0.168, 0.0125, 0.173], [-0.105, 0.0125, 0.173]], 0.006, m)), [0, -0.2, 0]);
  // Flasques : dôme autour du tambour, talon arrière, avancée basse vers la vis.
  const flasque = (s) => tz(conge([[-0.185, 0.0, 0.012], [0.3, 0.0, 0.012], [0.37, 0.035, 0.012], [0.37, 0.1, 0.006], [0.355, 0.107, 0.006], [0.355, 0.16, 0.012], [0.19, 0.16, 0.022], [0.19, 0.21, 0.0], ...arc(D.x, D.y, 0.193, 12, 172, 28).map((q) => [...q, 0]), [-0.185, 0.06, 0.01]], 0, 5), 0.0127, m, { z: s * Z, trous: [[D.x, D.y, 0.058], [V.x, V.y, 0.021], [-0.165, 0.022, 0.0105], [0.02, 0.022, 0.0075]] });
  api.part('4', flasque(-1), [0, 0, -0.3]); api.part('5', flasque(1), [0, 0, 0.3]);
  // Tambour : fût, joues à bourrelet, arbre à portées et rainure ; enroulement de câble absent (dessin).
  api.part('6', fondre(rz([[0, -0.186], [0.062, -0.186], [0.062, 0.186], [0, 0.186]], m, 40), ...[-1, 1].map((s) => rz([[0.02, s * 0.186], [0.02, s * 0.1955], [0.147, s * 0.1955], [0.15, s * 0.194], [0.15, s * 0.184], [0.147, s * 0.182], [0.06, s * 0.186]], m, 52)),
    rz([[0, -0.284], [0.0118, -0.284], [0.0127, -0.283], [0.0127, -0.256], [0.0252, -0.255], [0.0252, 0.24], [0, 0.24]], C.acier, 28), dep(S.cyl(0.009, 0.002, 'black', { axis: 'x', seg: 14 }), [0.0615, 0, 0.16])).translateX(D.x).translateY(D.y), [0, 0.12, 0]);
  api.part('40', bloc(D.x - 0.0032, D.x + 0.0032, D.y + 0.0095, D.y + 0.0158, -0.282, -0.2575, C.acier), [0, 0.1, -0.7]);
  // Quatre entretoises et leurs vis aux deux bouts.
  const ent = [[0.1135, 0.3065], [-0.0085, 0.3445], [-0.1225, 0.2855], [-0.1465, 0.1065]];
  const vis = (ref, x, y, s, o = {}) => { const a = s > 0 ? 'z' : '-z', z = s * 0.2159; api.part('34', fendue([x, y, z], a, P38), [0, 0, s * 0.38], { noLabel: true }); api.part(ref, boulon([x, y, z], a, P38, 0.026, { e: 0.0021 }), [0, 0, s * 0.42], o); };
  for (const [x, y] of ent) { api.part('9', rz([[0, -0.2028], [0.0095, -0.2028], [0.0095, 0.2028], [0, 0.2028]], C.acier, 18, [x, y, 0]), [x * 1.4, 0.2, 0]); for (const s of [-1, 1]) vis('23', x, y, s); }
  // Paliers à flasque et leurs vis.
  for (const s of [-1, 1]) {
    const a = s > 0 ? 'z' : '-z';
    api.part('36', dep(fondre(rz([[0.0255, s * 0.2159], [0.069, s * 0.2159], [0.069, s * 0.2285], [0.05, s * 0.2295], [0.045, s * 0.242], [0.0255, s * 0.242], [0.0255, s * 0.2159]], C.fonteN, 40), bz(0.0254, 0.033, Math.min(s * 0.24, s * 0.2525), Math.max(s * 0.24, s * 0.2525), C.acier), graisseur([0.04, 0.02, s * 0.236], [0.6, 0.3, s * 0.7])), [D.x, D.y, 0]), [0, 0, s * 0.46]);
    for (const t of [45, 135, 225, 315]) { const x = D.x + 0.0565 * Math.cos((t * PI) / 180), y = D.y + 0.0565 * Math.sin((t * PI) / 180); api.part('30', plate([x, y, s * 0.2285], a, 0.0103, 0.005, 0.0016), [0, 0, s * 0.56]); api.part('24', boulon([x, y, s * 0.2285], a, P38, 0.032, { e: 0.0016 }), [0, 0, s * 0.6]); }
  }
  // Côté moteur : anneau codeur, cloche, moteur orbital WL et ses quatre vis.
  api.part('16', dep(fondre(tz([...Array(8)].flatMap((_, i) => [...arc(0, 0, 0.063, i * 45 + 5, i * 45 + 33, 5), ...arc(0, 0, 0.054, i * 45 + 35, i * 45 + 48, 2)]), 0.0175, C.acier, { z: 0.264, trous: [[0, 0, 0.0256]] })), [D.x, D.y, 0]), [0, 0, 0.72]);
  for (const s of [0, 1]) api.part('28', dep(S.nut(0.0078, 0.0095, 'blackOxide', { axis: s ? 'x' : 'y' }), [D.x + (s ? 0.05 : 0), D.y + (s ? 0 : 0.05), 0.264]), [s * 0.1, 0.1, 0.72]);
  api.part('15', dep(fondre(rz([[0.083, 0.2159], [0.108, 0.2159], [0.108, 0.2255], [0.0905, 0.2255], [0.088, 0.278], [0.082, 0.29], [0.045, 0.29], [0.045, 0.281], [0.079, 0.281], [0.083, 0.274], [0.083, 0.2159]], m, 48), bossage([0.0885, 0, 0.255], [1, 0, 0], 0.007, 0.006, m)), [D.x, D.y, 0]), [0, 0, 0.9]);
  for (const t of [30, 90, 150, 210, 270, 330]) vis2(api, t);
  api.part('39', dep(fondre(tz(rr(0.106, 0.106, 0.02, 4), 0.013, C.noir, { z: 0.2967 }), rz([[0, 0.302], [0.043, 0.302], [0.043, 0.318], [0, 0.318]], C.noir, 32), tz(rr(0.092, 0.092, 0.024, 5), 0.026, C.noir, { z: 0.33 }), tz(rr(0.089, 0.089, 0.024, 5), 0.009, C.acier, { z: 0.3475 }), tz(rr(0.092, 0.1, 0.02, 5), 0.047, C.noir, { z: 0.376 }),
    ...[-0.013, 0.017].map((x) => bossage([x, 0.055, 0.372], [0, 1, 0], 0.0095, 0.007, C.noir)), ...[45, 135, 225, 315].map((t) => dep(S.bolt(P516, 0.01, 'blackOxide', { axis: 'z' }), [0.0465 * Math.cos((t * PI) / 180) * 0.8, 0.0465 * Math.sin((t * PI) / 180) * 0.8, 0.3995])),
    rz([[0, 0.23], [0.0145, 0.23], [0.0158, 0.232], [0.0158, 0.292], [0, 0.292]], C.acier, 14), T(S.nameplate(0.05, 0.022), [0.0465, 0, 0.375], [0, PI / 2, 0])), [D.x, D.y, 0]), [0, 0, 1.15]);
  for (const [x, y] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) api.part('27', boulon([D.x + x * 0.042, D.y + y * 0.042, 0.3032], 'z', P12 * 0.94, 0.032, { m: 'blackOxide', tete: 'socket' }), [0, 0, 1.4]);
  for (const x of [D.x - 0.083]) for (const s of [-1, 1]) api.part('17', rz([[0, s * 0.2159], [0.0092, s * 0.2159], [0.0092, s * 0.241], [0, s * 0.241]], C.acier, 18, [x, D.y + 0.0875, 0]), [0, 0.1, s * 0.5]);
  // Vis d'enroulement et ses huit vis à travers les flasques.
  api.part('8', sous(api, 'P013', [V.x, V.y, 0], [0, PI, 0], {}), [0.4, 0, 0]);
  for (const x of [0.22, 0.344]) for (const y of [0.0295, 0.147]) for (const s of [-1, 1]) {
    const a = s > 0 ? 'z' : '-z';
    api.part('34', fendue([x, y, s * 0.2159], a, P38), [0, 0, s * 0.38], { noLabel: true });
    api.part('25', boulon([x, y, s * 0.2159], a, P38, 0.044, { e: 0.0021 }), [0, 0, s * 0.42]);
  }
  for (const x of [-0.1495, -0.1235, 0.1445, 0.1695]) for (const s of [-1, 1]) {
    const a = s > 0 ? 'z' : '-z';
    api.part('35', fendue([x, 0.029, s * 0.2159], a, P12), [0, -0.06, s * 0.36]);
    api.part('26', boulon([x, 0.029, s * 0.2159], a, P12, 0.032, { e: 0.0028 }), [0, -0.06, s * 0.42]);
  }
  // Transmission : pignons, chaîne 40, tendeur Rosta, débrayage à poignée.
  const zc = -0.2705, dent = (n) => 0.00635 / Math.sin(PI / n);
  api.part('1', dep(fondre(S.gear(dent(14) - 0.004, dent(14) + 0.0045, 14, 0.0072, 'darkSteel', { axis: 'z', hole: 0.0128 }), bz(0.0128, 0.021, 0.0036, 0.0125, 'darkSteel')), [D.x, D.y, zc]), [0, 0, -0.75]);
  api.part('33', dep(tz([...arc(0, 0, 0.0155, 110, 430, 20), ...arc(0, 0, 0.0121, 430, 110, 20)], 0.0011, 'blackOxide'), [D.x, D.y, -0.2788]), [0, 0, -0.85]);
  api.part('21', dep(fondre(S.gear(dent(50) - 0.004, dent(50) + 0.0045, 50, 0.0072, 'darkSteel', { axis: 'z', hole: 0.024 }), bz(0.0128, 0.0325, -0.0115, 0.047, C.laiton), ...[0, 180].map((t) => dep(S.cyl(0.0085, 0.0076, 'black', { axis: 'z', seg: 18 }), [0.06 * Math.cos(t / 57.3 + 0.5), 0.06 * Math.sin(t / 57.3 + 0.5), 0]))), [V.x, V.y, zc]), [0.12, 0, -0.75]);
  api.part('20', chaine40(dent(50), dent(14), zc), [0, -0.12, -0.75]);
  api.part('38', fondre(rz([[0, -0.257], [0.0215, -0.257], [0.0215, -0.2162], [0, -0.2162]], C.bleuMoteur, 24, [0.04, 0.036, 0]), dep(S.box(0.082, 0.026, 0.0065, C.alu, { r: 0.004 }), [0.072, 0.052, -0.2595], [0, 0, 0.5])), [0, -0.16, -0.5]);
  api.part('37', dep(fondre(S.gear(0.0165, 0.0232, 10, 0.0072, 'darkSteel', { axis: 'z', hole: 0.005 }), S.cyl(0.0058, 0.026, 'zinc', { axis: 'z', seg: 14 })), [0.1065, 0.083, zc]), [0, -0.12, -0.62]);
  api.part('32', boulon([0.04, 0.036, -0.2628], '-z', 0.008, 0.045, { m: 'zinc' }), [0, -0.16, -0.85]);
  api.part('7', dep(fondre(rz([[0.0135, -0.293], [0.03, -0.293], [0.034, -0.302], [0.062, -0.303], [0.069, -0.2935], [0.082, -0.2935], [0.088, -0.297], [0.089, -0.304], [0.0855, -0.31], [0.079, -0.3], [0.071, -0.299], [0.064, -0.309], [0.033, -0.308], [0.027, -0.299], [0.0135, -0.299], [0.0135, -0.293]], m, 52), bz(0.013, 0.021, -0.316, -0.284, m), barre([0.066, 0.03, -0.304], [0.066, 0.03, -0.3215], 0.0075, 'black', 16)), [V.x - 0.006, V.y, 0]), [0.15, 0, -1.15]);
  api.part('2', bz(0.0066, 0.0222, -0.3205, -0.316, C.acier, 28, [V.x - 0.006, V.y, 0]), [0.15, 0, -1.3]);
  api.part('22', dep(S.spring(0.0098, 0.0013, 0.021, 6, C.acier, { axis: 'z' }), [V.x - 0.006, V.y, -0.331]), [0.15, 0, -1.4]);
  api.part('29', epaule([V.x - 0.006, V.y, -0.3425], '-z', 0.032), [0.15, 0, -1.55]);
  // Carters : chaîne (droite), avant perforé à fenêtre, tambour perforé, tôle de garde, gauche.
  const cc = conge([[-0.09, 0.115, 0.03], [-0.095, 0.185, 0.05], [-0.04, 0.245, 0.05], [0.06, 0.265, 0.03], [0.3, 0.262, 0.03], [0.394, 0.215, 0.03], [0.394, 0.045, 0.03], [0.34, 0.006, 0.03], [0.24, 0.006, 0.03]], 0, 6), ci = conge([[-0.086, 0.117, 0.028], [-0.091, 0.184, 0.048], [-0.037, 0.2415, 0.048], [0.061, 0.2615, 0.028], [0.299, 0.2585, 0.028], [0.3905, 0.213, 0.028], [0.3905, 0.047, 0.028], [0.338, 0.0095, 0.028], [0.241, 0.0095, 0.028]], 0, 6);
  api.part('10', fondre(tz(cc, 0.074, m, { z: -0.2585, trous: [ci] }), tz(cc, 0.003, m, { z: -0.294, trous: [[V.x - 0.006, V.y, 0.036]] }), ...[[-0.0805, 0.1775], [0.0565, 0.254], [0.1075, 0.0255], [0.3625, 0.122]].map(([x, y]) => dep(tz(rr(0.026, 0.026, 0.006, 3), 0.0032, m, { trous: [[0, 0, 0.005]] }), [x, y, -0.2203]))), [0, 0, -1]);
  for (const [x, y] of [[-0.0805, 0.1775], [0.0565, 0.254], [0.1075, 0.0255], [0.3625, 0.122]]) { api.part('34', fendue([x, y, -0.2219], '-z', P38), [0, 0, -0.46], { noLabel: true }); api.part('23', boulon([x, y, -0.2219], '-z', P38, 0.026, { e: 0.0021 }), [0, 0, -0.5]); }
  const xf = 0.407, zg = 0.2;
  // Panneau avant (fenêtre du câble) et dessus incliné, chacun perforé ; joues tubulaires.
  const avant = tx(conge([[-zg, 0.056], [zg, 0.056], [zg, 0.284], [-zg, 0.284]], 0.004), 0.003, m, { x: xf - 0.0065, trous: [rr(0.33, 0.046, 0.022, 6, 0, 0.243), ...perfo(-0.16, 0.16, 0.085, 0.165)] });
  const dessus = dep(T(S.extrude([[-0.105, -zg], [0.105, -zg], [0.105, zg], [-0.105, zg]], 0.003, m, { holes: perfo(-0.05, 0.06, -0.15, 0.15) }), null, [PI / 2, 0, 0]), [0.302, 0.287, 0], [0, 0, 0]);
  api.part('11', fondre(avant, dessus, ...[-1, 1].flatMap((s) => [S.tube([[0.2, 0.278, s * (zg + 0.003)], [0.29, 0.289, s * (zg + 0.003)], [0.395, 0.288, s * (zg + 0.003)], [0.404, 0.27, s * (zg + 0.003)], [0.404, 0.035, s * (zg + 0.003)]], 0.0065, m, { seg: 40, radial: 8 }), tz(conge([[0.375, 0.03], [0.405, 0.03], [0.405, 0.2], [0.375, 0.2]], 0.006), 0.004, m, { z: s * 0.2175, trous: [[0.3885, 0.061, 0.005], [0.3885, 0.183, 0.005]] })])), [0.75, 0.15, 0]);
  for (const y of [0.061, 0.183]) for (const s of [-1, 1]) { const a = s > 0 ? 'z' : '-z'; api.part('23', boulon([0.3885, y, s * 0.2195], a, P38, 0.026), [0.8, 0.1, s * 0.2]); api.part('31', ecrou([0.3885, y, s * 0.2155], s > 0 ? '-z' : 'z', P38), [0.8, 0.1, s * 0.1]); }
  api.part('13', tx(conge([[-0.198, 0.209], [0.198, 0.209], [0.198, 0.278], [-0.198, 0.278]], 0.005), 0.0045, 'black', { x: 0.4015, trous: [rr(0.33, 0.007, 0.003, 3, 0, 0.243)] }), [1.0, 0.15, 0]);
  api.part('14', tx(conge([[-0.198, 0.209], [0.198, 0.209], [0.198, 0.278], [-0.198, 0.278]], 0.005), 0.004, C.acier, { x: 0.4125, trous: [rr(0.33, 0.046, 0.022, 6, 0, 0.243)] }), [1.15, 0.15, 0]);
  for (const [y, z] of [[0.27, -0.173], [0.27, 0.173], [0.217, -0.173], [0.217, 0.173]]) { api.part('23', boulon([0.4145, y, z], 'x', P38, 0.026), [1.3, 0.15, 0]); api.part('31', ecrou([0.396, y, z], '-x', P38), [0.62, 0.15, 0]); }
  // Carter du tambour : tôle pliée à trois pans, suit le dôme des flasques.
  const pans = [[-0.176, 0.235], [-0.142, 0.333], [-0.02, 0.382], [0.09, 0.36], [0.182, 0.262]], ch = [];
  for (let i = 0; i < 4; i++) { const [a, b] = [pans[i], pans[i + 1]], l = Math.hypot(b[0] - a[0], b[1] - a[1]); ch.push(dep(T(S.extrude([[-l / 2, -0.2], [l / 2, -0.2], [l / 2, 0.2], [-l / 2, 0.2]], 0.003, m, { holes: i === 0 ? [] : perfo(-l / 2 + 0.016, l / 2 - 0.016, -0.155, 0.155) }), null, [PI / 2, 0, 0]), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0], [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])])); }
  const pattes = [[0.1485, 0.2815], [-0.0825, 0.3305]];
  api.part('12', fondre(...ch, ...pattes.flatMap(([x, y]) => [-1, 1].map((s) => tz(conge([[x - 0.016, y - 0.016], [x + 0.016, y - 0.016], [x + 0.016, y + 0.022], [x - 0.016, y + 0.022]], 0.005), 0.003, m, { z: s * 0.2174, trous: [[x, y, 0.005]] })))), [0, 0.45, 0]);
  for (const [x, y] of pattes) for (const s of [-1, 1]) { const a = s > 0 ? 'z' : '-z'; api.part('34', fendue([x, y, s * 0.2189], a, P38), [0, 0.45, s * 0.1], { noLabel: true }); api.part('23', boulon([x, y, s * 0.2189], a, P38, 0.026, { e: 0.0021 }), [0, 0.45, s * 0.14]); }
  api.part('18', fondre(T(S.extrude([[0.322, 0.052], [0.322, 0.0555], [0.401, 0.0555], [0.4045, 0.052], [0.4045, 0.0], [0.401, 0.0], [0.401, 0.052]], 0.402, m), [0, 0, 0])), [0.5, -0.3, 0]);
  for (const z of [-0.127, 0.127]) api.part('23', boulon([0.4045, 0.04, z], 'x', P38, 0.026), [0.65, -0.3, 0]);
  api.part('19', tz(conge([[0.148, 0.172], [0.24, 0.17], [0.375, 0.17], [0.41, 0.17], [0.41, 0.29], [0.235, 0.29], [0.148, 0.262]], 0.008), 0.003, m, { z: 0.2207, trous: [[0.176, 0.241, 0.005], [0.232, 0.188, 0.005], [0.3245, 0.188, 0.005]] }), [0, 0.1, 0.6]);
  for (const [x, y] of [[0.176, 0.241], [0.232, 0.188], [0.3245, 0.188]]) { api.part('23', boulon([x, y, 0.2222], 'z', P38, 0.026), [0, 0.1, 0.74]); }
  return { view: { dir: [1, 0.75, -0.95] } };
}
function vis2(api, t) {
  const x = D.x + 0.099 * Math.cos((t * PI) / 180), y = D.y + 0.099 * Math.sin((t * PI) / 180);
  api.part('34', fendue([x, y, 0.2255], 'z', P38), [0, 0, 1.0], { noLabel: true });
  api.part('23', boulon([x, y, 0.2255], 'z', P38, 0.0254, { e: 0.0021 }), [0, 0, 1.05]);
}
