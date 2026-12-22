// P328 réservoir hydraulique de 34 gal et P326 réservoir équipé, bâtis dans le repère de la machine (P326 face avant 512 px/m,
// P328 vue de droite 472,5 px/m, P212 dessus). Pan coupé arrière : normale (-0,894, 0, ±0,447), pointe à x = 0,092.
import { S, G, T, V, PI, THREE, fondre, tole, conge, rr, soud, poser, pose, axes, prise, nez, repere, J, droit, boutDroit, coudeJ, boutCoude, prisesDe, brancher, bouchonNoye, lot, boulon, rond, ecrou, long, racc, texte, coudeR, droitR } from './base.js';
import { reniflard, regard } from '../porteur-tvk/graisse.js';
import { ov } from './appui.js';
const R = 'rougeMRI', NX = 0.8944, NZ = 0.4472;
const XF = 0.51, XA = 0.092, ZC = 0.38, YB = 0.96, YH = 1.712, XC = XA + ZC / 2;
/** Repères des pans arrière : X le long du pan (0 à la pointe), Y vers le haut, Z vers l'extérieur. */
export const PAN = { d: axes([NZ, 0, NX], [0, 1, 0], [-NX, 0, NZ], [XA, 0, 0]), g: axes([-NZ, 0, NX], [0, 1, 0], [-NX, 0, -NZ], [XA, 0, 0]) };
const surPan = (M, s, y, d) => V([s, y, d]).applyMatrix4(M).toArray();
/** Tôle plane quelconque : sommets 3D dans l'ordre, épaisseur centrée. */
function plaque(pts, t, m = R, trous = []) {
  const p = pts.map(V), n = new THREE.Vector3(); p.forEach((a, i) => n.add(new THREE.Vector3().crossVectors(a, p[(i + 1) % p.length]))); n.normalize();
  const x = p[1].clone().sub(p[0]).normalize(), M = axes(x, new THREE.Vector3().crossVectors(n, x), n, p[0]), I = M.clone().invert();
  return pose(G(S.extrude(p.map((q) => { const v = q.clone().applyMatrix4(I); return [v.x, v.y]; }), t, m, { holes: trous })), M);
}
// Trous de la cloison (P326, tableau « Bulkhead Port Info ») : colonne A (arrière) et colonne B (avant), du haut vers le bas.
export const TROUS = [
  ['A', 1.537, 4, 'feu_4'], ['B', 1.5155, 12, 'feu_12'], ['A', 1.492, 6, 'ev3_pompe100'], ['B', 1.469, 8, 'feu_8'], ['A', 1.448, 6, 'lx_ls'], ['B', 1.4245, 6, 'air_mine'], ['A', 1.403, 6, 'ev2_ev1'], ['B', 1.3695, 12, 'pression_avance'],
  ['A', 1.338, 6, 'desaeration'], ['B', 1.306, 12, 'pression'], ['A', 1.268, 6, 'frein_service'], ['B', 1.2275, 16, 'eau'], ['A', 1.19, 6, 'frein_stationnement'], ['B', 1.1515, 16, 'retour'], ['A', 1.113, 6, 'frein_transmission'], ['B', 1.073, 16, 'reservoirs'],
];
const S8 = 0.4155, COL = { A: 0.114, B: 0.074 }, T8 = 0.0095, B8 = [0.985, 1.613];
const rTrou = (b) => J[b] * 1.12;

export function P328(api, opts = {}) {
  const e = !!opts.ensemble, { part } = api, pr = {}, t = 0.008;
  const xf = (z) => XA + Math.abs(z) / 2 + t / 2, zi = 0.243, zm = 0.147, yj = 1.132, yf = 1.218;
  const profil = [[-ZC, YB], [-zi, YB], [-zi, yj], [-zm, yf], [zm, yf], [zi, yj], [zi, YB], [ZC, YB], [ZC, YH], [-ZC, YH]];
  // ---- 4 réservoir soudé : façade échancrée, flancs, pans arrière, fond en marches, semelles, bossages et embases
  const bos = [[0.134, 1.376, 6], [0.001, 1.376, 6], [-0.134, 1.376, 6], [0.067, 1.331, 12], [-0.067, 1.331, 12], [0.134, 1.288, 16], [0.001, 1.288, 16], [-0.134, 1.288, 16], [0.313, 0.997, 16], [-0.311, 0.997, 16]];
  const hb = (b) => (b === 6 ? 0.013 : 0.018);
  const o = [tole('x', profil, XF - t / 2, t, R)];
  for (const s of [1, -1]) {
    o.push(tole('z', [[XC, YB], [XF - t, YB], [XF - t, YH], [XC, YH]], s * (ZC - t / 2), t, R));
    // pan arrière : même échancrure que la façade, vue de biais
    const M = s > 0 ? PAN.d : PAN.g, q = (z, y) => [s * z / NX, y];
    const c = [q(0, yf), q(zm, yf), q(zi, yj), q(zi, YB), q(ZC, YB), q(ZC, YH), q(0, YH)];
    o.push(pose(G(tole('z', s > 0 ? c : c.reverse(), -t / 2, t, R)), M));
    o.push(plaque([[xf(zi), yj, s * zi], [XF - t, yj, s * zi], [XF - t, YB, s * zi], [xf(zi), YB, s * zi]], t));
    o.push(plaque([[xf(zi), yj, s * zi], [xf(zm), yf, s * zm], [XF - t, yf, s * zm], [XF - t, yj, s * zi]], t));
    // semelle de fixation débordant du flanc, deux trous de 3/4, gousset arrière
    const f = [[xf(zi), s * zi], [XF, s * zi], [XF, s * 0.444, 0.015], [0.207, s * 0.444, 0.015], [0.207, s * 0.27, 0.01]];
    o.push(tole('y', conge(s > 0 ? f : f.reverse(), 0), YB + 0.005, 0.0098, R, [[0.28, s * 0.42, 0.0105], [0.44, s * 0.42, 0.0105]]));
    o.push(plaque([[0.212, YB + 0.01, s * 0.43], [XC, YB + 0.01, s * ZC], [XC, YB + 0.11, s * ZC]], 0.006));
    // panneau enfoncé du flanc : cadre à retours
    o.push(tole('z', rr(0.171, 0.57, 0.012, 3, 0.3415, 1.265), s * (ZC + 0.002), 0.004, R, [rr(0.155, 0.554, 0.008, 3, 0.3415, 1.265)]));
    // embases d'aspiration : fond de bride en creux, quatre trous taraudés
    if (s > 0) for (const [y, L, H] of [[1.2725, 0.122, 0.1], [1.163, 0.1, 0.122]]) {
      o.push(tole('x', rr(L, H, 0.006, 3, 0.297, y), XF + 0.0125, 0.025, R), S.ring(0.047, 0.0318, 0.0008, 'steel', { axis: 'x', seg: 36, pos: [XF + 0.0252, y, 0.297] }), S.cyl(0.0318, 0.0012, 'black', { axis: 'x', seg: 32, pos: [XF + 0.0252, y, 0.297] }));
      if (!e) for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) o.push(S.cyl(0.0058, 0.0014, 'black', { axis: 'x', seg: 12, pos: [XF + 0.0252, y + b * (L > H ? 0.0254 : 0.04445), 0.297 + a * (L > H ? 0.04445 : 0.0254)] }));
    }
  }
  o.push(tole('y', [[XF - t, -zm], [XF - t, zm], [xf(zm), zm], [XA + t, 0], [xf(zm), -zm]], yf, t, R));
  o.push(tole('y', [[XF, -ZC - 0.002], [XF, ZC + 0.002], [XC, ZC + 0.002], [XA - 0.002, 0], [XC, -ZC - 0.002]], YH - t / 2, t, R, [rr(0.19, 0.38, 0.03, 4, 0.3525, 0)]));
  for (const [z, y, b] of bos) o.push(S.ring(J[b] * 1.62, J[b] * 0.97, hb(b) + 0.003, R, { axis: 'x', seg: e ? 14 : 26, pos: [XF + hb(b) / 2 - 0.0015, y, z] }), S.cyl(J[b], 0.001, 'black', { axis: 'x', seg: 16, pos: [XF + 0.002, y, z] }));
  const sr = -0.336;                                          // regards, sur le pan gauche près de l'angle
  for (const y of [1.645, 1.542, 1.439]) o.push(pose(G(S.ring(0.022, 0.0125, 0.012, R, { axis: 'z', seg: 24, pos: [sr, y, 0.006] })), PAN.g));
  o.push(pose(G(S.ring(0.03, 0.0168, 0.018, R, { axis: 'z', seg: 26, pos: [0.33, 1.02, 0.009] })), PAN.d));
  // deux potelets de brides de boyaux en haut de l'angle arrière droit
  o.push(pose(G(tole('z', conge([[0.325, 1.6], [0.41, 1.6], [0.41, 1.765, 0.012], [0.325, 1.765, 0.012]], 0), 0.005, 0.0095, R)), PAN.d));
  if (!e) for (const s of [1, -1]) o.push(soud([[XC, YB, s * ZC], [XC, YH, s * ZC]], 0.007), soud([[XF, YH, s * ZC], [XC, YH, s * ZC], [XA, YH, 0]], 0.007), soud([[XF - 0.004, YB + 0.01, s * ZC], [XC + 0.02, YB + 0.01, s * ZC]], 0.007), soud([[XF, YB, s * zi], [XF, yj, s * zi], [XF, yf, s * zm], [XF, yf, 0]], 0.006));
  if (!e) o.push(soud([[XA - 0.002, yf, 0], [XA - 0.002, YH, 0]], 0.007), T(texte('HYDRAULIC OIL  HUILE HYDRAULIQUE', 0.2, 0.05), [XF + 0.0008, 1.6, 0], [0, PI / 2, 0]));
  part('4', fondre(o), [0, 0, 0]);
  // ---- couvercle 5, joint 6, reniflard 3, jauge 1, protecteur 9
  const xc = 0.3525, cad = (k = 0) => rr(0.273 - k, 0.47 - k, 0.05, e ? 4 : 8, xc, 0);
  const lg = [0.23, 0.475].flatMap((x) => [-0.132, -0.045, 0.045, 0.132].map((z) => [x, z])), bt = [0.264, 0.3525, 0.441].flatMap((x) => [-0.2236, 0.2236].map((z) => [x, z]));
  const pb = [...lg, ...bt].map(([x, z]) => [x, z]), tr = e ? [] : pb.map(([x, z]) => [x, z, 0.0055]);
  const T5 = YH + 0.022, garde = pb.filter(([x, z]) => x > 0.47 && Math.abs(z) < 0.05), libre = pb.filter((p) => !garde.includes(p));
  const F = [0.349, 0.0615], N = [0.349, -0.048];
  part('6', tole('y', cad(), YH + 0.005, 0.0098, 'rubber', [rr(0.19, 0.38, 0.03, 4, xc, 0), ...tr]), [0, 0.1, 0]);
  part('5', tole('y', cad(), YH + 0.016, 0.0118, R, [...tr, [...F, 0.0205], [...N, 0.0135]]), [0, 0.2, 0]);
  part('3', T(fondre(S.cyl(0.026, 0.004, 'zinc', { seg: e ? 18 : 30, pos: [0, 0.002, 0] }), T(G(reniflard(e)), [0, -0.012, 0], null, [1.2, 1.1, 1.2])), [F[0], T5, F[1]]), [0, 0.36, 0]);
  part('1', T(fondre(S.cyl(0.0135, 0.02, 'zinc', { seg: 18, pos: [0, -0.006, 0] }), S.nut(0.034, 0.014, 'zinc', { pos: [0, 0.007, 0] }), S.lathe([[0, 0.014], [0.013, 0.014], [0.013, 0.03], [0.009, 0.034], [0.009, 0.042], [0, 0.042]], 'zinc', { seg: 20 }),
    T(S.box(0.028, 0.028, 0.028, 'black', { r: 0.004 }), [0, 0.056, 0]), S.cyl(0.0085, 0.02, 'black', { axis: 'z', seg: 16, pos: [0, 0.054, -0.022] }), S.cyl(0.003, 0.006, 'zinc', { seg: 10, pos: [0, 0.073, 0] }),
    e ? null : S.cyl(0.006, 0.3, 'zinc', { seg: 12, pos: [0, -0.165, 0] })), [N[0], T5, N[1]]), [0, 0.36, 0]);
  pr.niveau = prise([N[0], T5 + 0.054, N[1] - 0.032], [0, 0, -1]);
  const pli = conge([[0.264, T5 + 0.012], [0.264, 1.843, 0.02], [0.44, 1.843, 0.02], [0.44, T5 + 0.0035, 0.008], [0.4885, T5 + 0.0035]], 0, e ? 3 : 6), g = [], d = [];
  pli.forEach((p, i) => { const a = pli[Math.max(0, i - 1)], b = pli[Math.min(pli.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l * 0.003, ny = (b[0] - a[0]) / l * 0.003; g.push([p[0] + nx, p[1] + ny]); d.push([p[0] - nx, p[1] - ny]); });
  // la patte du protecteur est plus étroite : corps large au-dessus, langue percée à l'avant
  part('9', fondre(tole('z', [...g, ...d.reverse()], 0, 0.094, R), tole('y', [[0.27, -0.103], [0.434, -0.103], [0.434, 0.103], [0.27, 0.103]], 1.843, 0.006, R),
    tole('x', conge([[-0.103, 1.843], [0.103, 1.843], [0.103, T5 + 0.03, 0.02], [-0.103, T5 + 0.03, 0.02]], 0), 0.264, 0.006, R), tole('x', conge([[-0.103, 1.843], [0.103, 1.843], [0.103, T5 + 0.05, 0.02], [-0.103, T5 + 0.05, 0.02]], 0), 0.44, 0.006, R)), [0, 0.5, 0]);
  const H = [0, 1, 0], b11 = libre.map(([x, z]) => [[x, T5 + 0.002, z], H]), b12 = garde.map(([x, z]) => [[x, T5 + 0.0085, z], H]);
  lot(api, '11', b11, boulon(0.0095, 0.025, e), [0, 0.3, 0], { e }); lot(api, '12', b12, boulon(0.0095, 0.032, e), [0, 0.6, 0], { e });
  lot(api, '16', [...long(b11, -0.002), ...long(b12, -0.002), ...pb.filter((p, i) => i < 2).map(([x, z]) => [[x, YH - 0.0102, z], [0, -1, 0]])], rond(0.0095, 0.002), [0, 0.26, 0], { e, fin: true });
  // ---- 2 regards de niveau à bille, 10 bouchon de vidange noyé
  [1.645, 1.542, 1.439].forEach((y, i) => part('2', pose(G(regard()), repere(surPan(PAN.g, sr, y, 0.012), [-NX, 0, -NZ])), [-0.12, 0, -0.06], { noLabel: i > 0 }));
  part('10', pose(G(bouchonNoye(0.0165, 'black')), repere(surPan(PAN.d, 0.33, 1.02, 0.018), [-NX, 0, NZ])), [-0.12, 0, 0.06]);
  // ---- cloison 8 et ses deux équerres 7
  const L = PAN.d, dn = [-NX, 0, NZ], dt = [NZ, 0, NX], dm = [-NZ, 0, -NX], M8 = axes(dn, [0, 1, 0], dm, surPan(L, S8, 0, 0)); // X : sortie du pan ; Z : vers l'arrière
  part('8', pose(G(tole('z', conge([[0.052, B8[0], 0.012], [0.136, B8[0], 0.012], [0.136, B8[1], 0.012], [0.052, B8[1], 0.012]], 0), 0, T8, R, [...TROUS.map(([c, y, b]) => [COL[c], y, rTrou(b)]), ...[1.003, 1.595].flatMap((y) => [0.072, 0.118].map((x) => [x, y, 0.007]))])), M8), [0, 0, 0.18]);
  const b13 = [], b14 = [];
  [1.003, 1.595].forEach((y, i) => {
    const ye = [y - 0.022, y + 0.022], s7 = S8 - T8 / 2;
    part('7', fondre(pose(G(tole('z', conge([[0.31, ye[0], 0.01], [s7, ye[0]], [s7, ye[1]], [0.31, ye[1], 0.01]], 0), 0.0048, 0.0095, R, [[0.33, y, 0.007], [0.372, y, 0.007]])), L),
      pose(G(tole('z', conge([[0.0, ye[0]], [0.136, ye[0], 0.01], [0.136, ye[1], 0.01], [0.0, ye[1]]], 0), T8 / 2 + 0.0049, 0.0095, R, [[0.072, y, 0.007], [0.118, y, 0.007]])), M8)), [-0.08, 0, 0.1], { noLabel: i > 0 });
    [0.33, 0.372].forEach((s) => b13.push([surPan(L, s, y, 0.0096 + 0.003), dn]));
    [0.072, 0.118].forEach((x) => b14.push([V([x, y, -T8 / 2 - 0.0026]).applyMatrix4(M8).toArray(), dt]));
  });
  const arr = b14.map(([p]) => [V(p).addScaledVector(V(dm), T8 + 0.0026 + 0.0098 + 0.0001).toArray(), dm]);
  lot(api, '13', b13, boulon(0.0127, 0.025, e), 0.12, { e }); lot(api, '17', long(b13, -0.003), rond(0.0127, 0.003), 0.09, { e, fin: true });
  lot(api, '14', b14, boulon(0.0127, 0.038, e), [0.1, 0, 0.26], { e });
  lot(api, '15', [...long(b14, -0.0026), ...arr], rond(0.0127, 0.0026), 0.05, { e, fin: true }); lot(api, '18', long(arr, 0.0026), ecrou(0.0127), 0.09, { e, fin: true });
  // ---- orifices nus (raccordés sur P326)
  const nom = ['petit_d', 'petit_m', 'petit_g', 'moyen_d', 'moyen_g', 'gros_d', 'gros_m', 'gros_g', 'bas_d', 'bas_g'];
  bos.forEach(([z, y, b], i) => { pr[nom[i]] = prise([XF + hb(b), y, z], [1, 0, 0]); });
  pr.aspiration_haut = prise([XF + 0.025, 1.2725, 0.297], [1, 0, 0]); pr.aspiration_bas = prise([XF + 0.025, 1.163, 0.297], [1, 0, 0]);
  TROUS.forEach(([c, y, , n]) => { const p = V([COL[c], y, 0]).applyMatrix4(M8); pr[`trou_${n}`] = prise(p.toArray(), dt); });
  return { view: { dir: [0.9, 0.55, 0.8], prises: pr } };
}

/** Union de cloison posée au centre d'un trou : côté tout droit, côté « sortie » droit ou coudé ; prises des deux nez. */
function union(api, ref, pr, nom, b, p, dir, ep, angle, sortie, ecl, k, bouts) {
  const y = ep / 2 + 0.0003, g = G(angle ? coudeR(b, b, angle) : droitR(b, b)), h = G(droitR(b, b));
  const M = repere(p, dir, sortie), un = fondre(T(g, [0, y, 0]), T(h, [0, -y, 0], [PI, 0, 0]));
  api.part(ref, pose(G(un), M), ecl, k);
  const t = (angle * PI) / 180, bo = angle ? boutCoude(b, b, angle) : [0, boutDroit(b, b), 0];
  pr[`${bouts[0]}_${nom}`] = { ...nez(M, [bo[0], bo[1] + y, 0], [Math.sin(t), Math.cos(t), 0]), taille: b };
  pr[`${bouts[1]}_${nom}`] = { ...nez(M, [0, -y - boutDroit(b, b), 0], [0, -1, 0]), taille: b };
}
const RB6 = 0.009, RB16 = 0.019;
// Équerre de cloison 2, sur le châssis arrière : base et inclinaison lues sur P212 (le faisceau y arrive dans l'axe).
export const EQ2 = { p: [-0.135, 0.92, -0.42], a: 0.40 };

export function P326(api, opts = {}) {
  const e = !!opts.ensemble, { part } = api, pr = {}, o1 = poser(api, 'P328', [0, 0, 0], null, opts);
  part('1', o1, [0, 0, 0]);
  const q = prisesDe(o1);
  pr.niveau = q.niveau; pr.aspiration_haut = q.aspiration_haut; pr.aspiration_bas = q.aspiration_bas;
  // ---- raccords de façade : 14 (coudes de 1 po), 15 (coudes 1 → 1/2), 16 et 17 (droits)
  const X = [1, 0, 0], bas = (z) => [0, -1, z];
  const f = (ref, nom, or, a, b, angle, so, i) => racc(api, ref, pr, nom, a, b, q[or].p.toArray(), X, so, [0.12, 0, 0], { angle, k: { noLabel: i > 0 } });
  ['petit_d', 'petit_m', 'petit_g'].forEach((n, i) => f('16', ['prelevement_d', 'desaeration', 'prelevement_g'][i], n, 6, 6, 0, null, i));
  ['moyen_d', 'moyen_g'].forEach((n, i) => f('17', ['retour_12_d', 'retour_12_g'][i], n, 12, 12, 0, null, i));
  f('14', 'reservoirs', 'gros_d', 16, 16, 90, bas(0.35), 0); f('14', 'retour_16_m', 'gros_m', 16, 16, 90, bas(-0.75), 1); f('14', 'retour_16_g', 'gros_g', 16, 16, 90, bas(-0.75), 2);
  f('15', 'drain_d', 'bas_d', 16, 8, 90, bas(0), 0); f('15', 'drain_g', 'bas_g', 16, 8, 90, bas(0), 1);
  // ---- unions coudées à 45 degrés de la cloison du réservoir
  const dt = V([NZ, 0, NX]), av = [NX, 0, -NZ], ref45 = { 4: '3', 6: '4', 8: '5', 12: '6', 16: '7' }, vu = {};
  TROUS.forEach(([, , b, n]) => { union(api, ref45[b], pr, n, b, q[`trou_${n}`].p, dt, T8, 45, av, [0.06, 0, 0.14], { noLabel: !!vu[b] }, ['cloison_av', 'cloison_ar']); vu[b] = 1; });
  // ---- 2 équerre de cloison du châssis arrière : cloison percée, voile du fond, dos plié, semelle à boutonnières
  const M2 = axes([Math.cos(EQ2.a), 0, -Math.sin(EQ2.a)], [0, 1, 0], [Math.sin(EQ2.a), 0, Math.cos(EQ2.a)], EQ2.p), tE = 0.0095; // X le long de la cloison, Z vers le réservoir
  const y0 = 0.09, y1 = 0.71, zc = 0.035, xA = -0.022, xB = 0.018, dy = 0.92;
  part('2', pose(G(fondre(
    tole('z', conge([[-0.045, y0, 0.012], [0.045, y0, 0.012], [0.045, y1, 0.02], [-0.045, y1, 0.02]], 0), zc, tE, R, TROUS.map(([c, y, b]) => [c === 'A' ? xA : xB, y - dy, rTrou(b)])),
    tole('z', conge([[-0.045, 0.03, 0.012], [0.045, 0.03, 0.012], [0.045, y1, 0.02], [-0.045, y1, 0.02]], 0), zc - 0.115, tE, R),
    // dos reliant les deux voiles, ajouré ; rallonge des brides de boyaux ; semelle et ses joues
    tole('x', conge([[zc - 0.115, 0.05], [zc, 0.09], [zc, y1 - 0.01], [zc - 0.115, y1 - 0.01]], 0), -0.047, 0.006, R, e ? [] : [rr(0.06, 0.1, 0.012, 3, zc - 0.0575, 0.2), rr(0.06, 0.1, 0.012, 3, zc - 0.0575, 0.42)]),
    tole('z', conge([[-0.04, y1 - 0.03], [0.04, y1 - 0.03], [0.04, y1 + 0.115, 0.012], [-0.04, y1 + 0.115, 0.012]], 0), zc - 0.011, 0.008, R),
    tole('y', conge([[-0.045, -0.105, 0.015], [0.045, -0.105, 0.015], [0.045, 0.06, 0.015], [-0.045, 0.06, 0.015]], 0), 0.005, 0.0098, R, [-0.052, 0.012].map((z) => ov(0, z, 0.052, 0.0145))),
    [-1, 1].map((s) => tole('x', conge([[-0.1, 0.005], [0.055, 0.005], [0.055, 0.04, 0.02], [zc + 0.003, 0.11], [zc - 0.02, 0.11], [zc - 0.03, 0.05, 0.02], [-0.075, 0.05, 0.02], [-0.08, 0.1], [-0.1, 0.1]], 0), s * 0.0445, 0.008, R)),
    e ? null : [soud([[-0.04, 0.012, 0.057], [0.04, 0.012, 0.057]], 0.006)])), M2), [-0.25, 0, -0.1]);
  // brides à boyaux doubles dessinées sur l'équerre et sur le réservoir (non numérotées)
  const bride2 = () => fondre(T(S.box(0.07, 0.066, 0.036, 'plastic', { r: 0.004 }), [0, 0, 0.018]), T(S.box(0.022, 0.07, 0.003, 'zinc'), [0, 0, 0.0375]), e ? null : [[-0.0165, 0.0165].map((y) => S.cyl(0.0125, 0.0715, 'black', { axis: 'x', seg: 14, pos: [0, y, 0.018] })), S.boltSet([[0, 0, 0.039]], 0.008, 0.001, 'zinc', { axis: 'z' })]);
  api.add(pose(G(T(bride2(), [0, y1 + 0.075, zc - 0.007])), M2)); for (const y of [1.645, 1.72]) api.add(pose(G(T(bride2(), [0.367, y, 0.0098])), PAN.d));
  const V2 = (x, y, z) => V([x, y, z]).applyMatrix4(M2).toArray(), dz = V([0, 0, 1]).transformDirection(M2);
  const ref2 = { 4: ['8', 90], 6: ['9', 90], 8: ['11', 0], 12: ['12', 0], 16: ['13', 0] }, vu2 = {};
  TROUS.forEach(([c, y, b, n]) => {
    const [r, a] = n === 'air_mine' ? ['10', 0] : ref2[b], ar = dz.clone().negate();
    union(api, r, pr, n, b, V2(c === 'A' ? xA : xB, y - dy, zc), ar, tE, a, V([c === 'A' ? -1 : 1, 0, 0]).transformDirection(M2), [-0.3, 0, -0.18], { noLabel: !!vu2[r] }, ['equerre_ar', 'equerre_av']); vu2[r] = 1;
  });
  // ---- les deux boyaux dessinés sur la planche (non numérotés) : désaération et communication entre réservoirs
  const ST = { raccordA: { adapt: false }, raccordB: { adapt: false } }, vis2 = (n) => { const q = pr[n]; return { p: q.p.clone().addScaledVector(q.d, -0.35 * J[q.taille]), d: q.d }; }, // écrou vissé jusque sur le filet
    H = (A, B, r, o) => api.add(brancher(vis2(A), vis2(B), r, { ...ST, sol: 0.5, ...(e ? { radial: 7 } : {}), ...o }));
  const corps = [[XC - 0.03, XF + 0.01, YB, YH, -ZC, ZC]];
  H('desaeration', 'cloison_av_desaeration', RB6, { via: [[0.64, 1.376, 0.012], [0.665, 1.37, 0.12], [0.63, 1.355, 0.33], [0.5, 1.345, 0.455], [0.33, 1.338, 0.475]], mou: 1.02, boites: corps });
  H('reservoirs', 'cloison_av_reservoirs', RB16, { via: [[0.6, 1.17, 0.19], [0.6, 1.05, 0.32], [0.52, 1.03, 0.455], [0.36, 1.05, 0.5]], mou: 1.02, boites: corps });
  for (const [n, r] of [['desaeration', RB6], ['reservoirs', RB16]]) H(`cloison_ar_${n}`, `equerre_av_${n}`, r, { mou: 1.012 });
  // ---- visserie : 18, 20, 22 sur la semelle de l'équerre ; 19, 21, 23 sur les semelles du réservoir
  const haut = [0, 1, 0], b18 = [-0.052, 0.012].map((z) => [V2(0.012, 0.0099 + 0.0055, z), haut]), b19 = [1, -1].flatMap((s) => [0.28, 0.44].map((x) => [[x, YB + 0.0099 + 0.0078, s * 0.42], haut]));
  lot(api, '18', b18, boulon(0.0127, 0.038, e), [-0.25, 0.14, -0.1], { e }); lot(api, '22', long(b18, -0.003), rond(0.0127, 0.003, 0.9), [-0.25, 0.11, -0.1], { e, fin: true }); lot(api, '20', long(b18, -0.0055), rond(0.0127, 0.0025), [-0.25, 0.08, -0.1], { e, fin: true });
  lot(api, '19', b19, boulon(0.019, 0.038, e), [0, 0.18, 0], { e }); lot(api, '23', long(b19, -0.0045), rond(0.019, 0.0045, 0.9), [0, 0.13, 0], { e, fin: true }); lot(api, '21', long(b19, -0.0078), rond(0.019, 0.0033), [0, 0.09, 0], { e, fin: true });
  return { view: { dir: [-0.9, 0.55, 0.9], prises: pr } };
}
