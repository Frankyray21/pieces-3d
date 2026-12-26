// Couvercle du pont avant P332, manomètres P348, boîte de jonction P330, télésurveillance P372.
import { S, G, T, V, PI, YS, ZP, fondre, tole, conge, rr, soud, poser, pose, prise, prisesDe, repere, nez, coudeR, boutCoude, hss, texte, imprime, lot, boulon, rond, ecrou, long } from './base.js';
import { vers, hexa, cylY } from '../annexes-tvk/pieces.js';
import { CADRANS, panneau, ov } from './appui.js';
const R = 'rougeMRI';

// ------------------------------------------------------------ P332 : origine sur l'axe de la machine, x = 1,50, dessus du bâti (y = 1,5215)
export const O332 = [1.5, 1.5215, 0];
export function P332(api, opts = {}) {
  const { part } = api, e = !!opts.ensemble, X0 = O332[0], c = (l) => l.map(([x, z, r]) => [x - X0, z, r ?? 0.012]), t = 0.0048, H = 0.075, xp = 1.75 - X0, zb = [-0.42, -0.21, 0, 0.21, 0.42], ys = -0.035;
  // ---- 8 tôle de pont, bord avant plié
  const g = [[1.127, -0.825], [1.813, -0.825], [1.813, -0.511], [1.75, -0.511], [1.75, 0.508], [1.877, 0.508], [1.877, 0.826], [1.127, 0.826], [1.127, 0.613], [1.079, 0.613], [1.079, -0.619], [1.127, -0.619]];
  const tg = [[1.84, -0.687], [1.91, 0.684], [1.105, -0.787], [1.105, 0.787]].map(([x, z]) => [x - X0, z]);
  const patte = ([x, z], s) => [tole('y', conge([[x - 0.022, z - 0.028], [x + 0.022, z - 0.028], [x + 0.022, z + 0.028], [x - 0.022, z + 0.028]], 0.01), t / 2 - 0.0002, t, R, [[x, z, 0.008]]), T(S.box(0.024, t * 0.9, 0.05, R), [x - s * 0.025, t / 2, z])];
  part('8', fondre(tole('y', conge(c(g), 0), t / 2, t, R, e ? [] : [-0.55, -0.2, 0.2, 0.55].map((z) => [1.2 - X0, z, 0.006])), tole('x', conge([[-0.508, 0.002], [0.505, 0.002], [0.505, -H, 0.012], [-0.508, -H, 0.012]], 0), xp - t / 2, t, R, zb.map((z) => [z, ys, 0.0055])),
    patte(tg[0], 1), patte(tg[1], 1), patte(tg[2], -1), patte(tg[3], -1), e ? null : soud([[xp, 0.003, -0.5], [xp, 0.003, 0.5]], 0.004, R)), [0, 0, 0]);
  // ---- 1 goupilles à dégagement rapide, poignée en T
  tg.forEach((p, i) => part('1', T(fondre(S.cyl(0.0063, 0.06, 'steel', { seg: 14, pos: [0, -0.024, 0] }), S.lathe([[0, 0.005], [0.0105, 0.005], [0.0115, 0.009], [0.009, 0.016], [0.0075, 0.034], [0, 0.034]], 'zinc', { seg: 20 }), S.cyl(0.0062, 0.05, 'zinc', { axis: 'z', seg: 14, pos: [0, 0.038, 0] }), S.cyl(0.003, 0.004, 'steel', { seg: 10, pos: [0, 0.046, 0] }), S.sphere ? S.sphere(0.0022, 'steel', { pos: [0.006, -0.046, 0] }) : null), [p[0], 0, p[1]]), [0, 0.18, 0], { noLabel: i > 0 }));
  // ---- 6 bavette de caoutchouc, pincée sous le feuillard 3 ; bas relevé de 8 cm au passage des trois gros boyaux de pression, de retour et d'eau (supposé)
  part('6', tole('x', conge([[-0.59, -0.012, 0.01], [0.59, -0.012, 0.01], [0.59, -0.41, 0.015], [0.06, -0.41], [0.055, -0.465, 0.015], [-0.055, -0.465, 0.015], [-0.06, -0.41], [-0.135, -0.41], [-0.145, -0.33, 0.02], [-0.47, -0.33, 0.02], [-0.48, -0.41], [-0.59, -0.41, 0.015]], 0), xp + 0.0033, 0.0062, 'rubber', zb.map((z) => [z, ys, 0.0055])), [0.12, 0, 0]);
  part('3', tole('x', conge([[-0.45, ys - 0.019, 0.006], [0.45, ys - 0.019, 0.006], [0.45, ys + 0.019, 0.006], [-0.45, ys + 0.019, 0.006]], 0), xp + 0.0097, 0.0062, R, zb.map((z) => [z, ys, 0.0055])), [0.22, 0, 0]);
  // ---- 5 tapis avant entre les bras, 4 plats de retenue, 7 tiges filetées et 2 goupilles à double anneau
  const y5 = 0.97 - O332[1], d = [[1.755, 0.462], [1.945, 0.462], [1.945, 0.282], [2.056, 0.282], [2.398, 0.427], [2.398, 0.482], [2.69, 0.482], [2.69, 0.267], [2.967, 0.267]], q = c([...d, ...d.map(([x, z]) => [x, -z]).reverse()]);
  part('5', tole('y', conge(q, 0), y5, 0.0095, 'rubber', [-1, 1].flatMap((s) => [[2.215, s * 0.396, 0.008], [2.346, s * 0.449, 0.008]].map(([x, z, r]) => [x - X0, z, r])).filter(() => false)), [0, -0.12, 0]);
  [-1, 1].forEach((s, i) => {
    const pl = [[2.185, s * 0.33], [2.38, s * 0.413], [2.38, s * 0.535], [2.185, s * 0.435]].map(([x, z]) => [x - X0, z]), u = [[2.215, s * 0.396], [2.346, s * 0.452]].map(([x, z]) => [x - X0, z]);
    part('4', tole('y', conge(s > 0 ? pl : pl.reverse(), 0.012), y5 + 0.0048 + 0.0048, 0.0095, R, u.map(([a, b]) => [a, b, 0.0075])), [0, 0.06, s * 0.06], { noLabel: i > 0 });
    u.forEach(([x, z], k) => {
      part('7', T(fondre(S.cyl(0.0064, 0.075, 'zinc', { seg: 14, pos: [0, 0.014, 0] }), S.nut(0.019, 0.01, 'zinc', { pos: [0, -0.02, 0] }), S.nut(0.019, 0.01, 'zinc', { pos: [0, 0.0193, 0] })), [x, y5, z]), [0, 0.12, s * 0.06], { noLabel: i + k > 0 });
      part('2', T(fondre(S.cyl(0.0019, 0.05, 'zinc', { axis: 'x', seg: 8, pos: [0.004, 0, 0] }), S.torus(0.0095, 0.0014, 'zinc', { axis: 'z', pos: [0.012, 0.0085, 0] }), S.torus(0.0075, 0.0014, 'zinc', { axis: 'z', pos: [0.031, 0.0065, 0] })), [x, y5 + 0.04, z], [0, s * 0.4, 0]), [0.05, 0.16, s * 0.06], { noLabel: i + k > 0 });
    });
  });
  return { view: { dir: [0.9, 0.7, 0.7], prises: {} } };
}

// ------------------------------------------------------------ P348 : origine au trou du milieu de l'aile arrière, face du panneau (18 de P228)
const NOMS = ['pression', 'avance', 'rotation', 'retenue', 'abaissement', 'eau'];
export const O348 = [0.29, 1.354, ZP(568)];
export function P348(api, opts = {}) {
  const { part } = api, e = !!opts.ensemble, pr = {}, [ox, oy, oz] = O348, seg = e ? 22 : 40;
  if (!e) { const p = G(panneau(api, oz, 0.456, e)); p.position.set(-ox, -oy, -oz); api.add(p); }
  const cadran = (max, n, unite) => imprime(`mano${max}`, 0.058, 0.058, (g, W, H) => {
    const c = W / 2; g.clearRect(0, 0, W, H); g.fillStyle = '#f4f4ef'; g.beginPath(); g.arc(c, c, c, 0, 7); g.fill(); g.strokeStyle = g.fillStyle = '#16171a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${W * 0.085}px Arial`;
    for (let i = 0; i <= n * 5; i++) { const a = PI * (0.75 + (1.5 * i) / (n * 5)), m = i % 5 === 0; g.lineWidth = W * (m ? 0.012 : 0.005); g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.92, c + Math.sin(a) * c * 0.92); g.lineTo(c + Math.cos(a) * c * (m ? 0.78 : 0.85), c + Math.sin(a) * c * (m ? 0.78 : 0.85)); g.stroke(); if (m) g.fillText(String((max / n) * (i / 5)), c + Math.cos(a) * c * 0.6, c + Math.sin(a) * c * 0.6); }
    g.fillText(unite, c, c * 1.3); const a = PI * 0.75; g.lineWidth = W * 0.018; g.beginPath(); g.moveTo(c - Math.cos(a) * c * 0.2, c - Math.sin(a) * c * 0.2); g.lineTo(c + Math.cos(a) * c * 0.8, c + Math.sin(a) * c * 0.8); g.stroke(); g.beginPath(); g.arc(c, c, c * 0.08, 0, 7); g.fill();
  }, { fond: 'rgba(0,0,0,0)' });
  let k2 = 0;
  CADRANS.forEach(([x, y], i) => {
    const p = [x - ox, y - oy, 0], eau = i === 5, ref = eau ? '1' : '2', nl = { noLabel: !eau && k2++ > 0 };
    // face vers -Z ; boîtier derrière la tôle, collerette devant, raccord au centre du dos
    const corps = fondre(S.lathe([[0, 0.001], [0.0318, 0.001], [0.0325, 0.03], [0.029, 0.034], [0, 0.034]], 'black', { axis: 'z', seg }), S.lathe([[0.0305, -0.012], [0.0335, -0.012], [0.0362, -0.009], [0.0385, -0.003], [0.0385, -0.0002], [0.0305, -0.0002], [0.0305, -0.012]], 'black', { axis: 'z', seg }),
      S.cyl(0.0305, 0.003, 'white', { axis: 'z', seg, pos: [0, 0, -0.0055] }), S.nut(0.0145, 0.018, 'brass', { axis: 'z', pos: [0, 0, 0.042] }));
    part(ref, T(G(corps, e || typeof document === 'undefined' ? null : T(G(cadran(eau ? 1000 : 5000, eau ? 4 : 5, 'psi')), [0, 0, -0.0073], [0, PI, 0])), p), [0, 0, -0.14], nl);
    const M = repere([p[0], p[1], 0.05], [0, 0, 1], i < 4 ? [0, -1, 0] : [1, 0, 0]);
    part('3', pose(G(coudeR(6, 6)), M), [0, 0, 0.12], { noLabel: i > 0 }); pr[NOMS[i]] = { ...nez(M, boutCoude(6, 6), [1, 0, 0]), taille: 6 };
  });
  const xb = 0.0065, b = [1.05, 1.354, 1.66].map((y) => [[xb + 0.0025, y - oy, ZP(557) - oz], [1, 0, 0]]), ar = b.map(([p]) => [[xb - 0.0145, p[1], p[2]], [-1, 0, 0]]);
  lot(api, '4', b, boulon(0.0095, 0.025, e), 0.09, { e }); lot(api, '5', [...long(b, -0.0025), ...ar], rond(0.0095, 0.0024, 0.9), 0.05, { e, fin: true }); lot(api, '6', long(ar, 0.0024), ecrou(0.0095), 0.1, { e, fin: true });
  return { view: { dir: [0.35, 0.3, -1], prises: pr } };
}

// ------------------------------------------------------------ P330 : boîte de 6 × 8 × 4 po ; origine au centre du dos, porte vers +Z
export function P330(api, opts = {}) {
  const { part } = api, e = !!opts.ensemble, pr = {}, w = 0.154, h = 0.211, d = 0.094, m = 'grey', t = 0.0016;
  const pat = (s) => tole('z', conge([[-0.0645, s * (h / 2 - 0.02)], [0.0645, s * (h / 2 - 0.02)], [0.0645, s * (h / 2 + 0.017), 0.013], [-0.0645, s * (h / 2 + 0.017), 0.013]].sort(() => 0)[s > 0 ? 'slice' : 'reverse'](), 0), 0.001, 0.002, m, s > 0 ? [[-0.0515, h / 2 + 0.007, 0.004], [0.0515, h / 2 + 0.007, 0.004]] : [[-0.0515, -h / 2 - 0.007, 0.004], [0.0515, -h / 2 - 0.007, 0.004]]);
  part('1', fondre(tole('z', rr(w, h, 0.004, 3), 0.0025, t, m, [[0.0, -0.04, 0.0165]]), [-1, 1].map((s) => [T(S.box(t, h, d, m), [s * (w / 2 - t / 2), 0, d / 2 + 0.002]), T(S.box(w, t, d, m), [0, s * (h / 2 - t / 2), d / 2 + 0.002])]), pat(1), pat(-1),
    T(S.box(w + 0.007, h + 0.004, 0.014, m, { r: 0.0025 }), [0, 0, d + 0.007]), T(S.box(w - 0.004, h - 0.004, 0.003, 'rubber'), [0, 0, d - 0.0005]),
    S.cyl(0.0024, h - 0.025, 'zinc', { seg: 12, pos: [-w / 2 - 0.0055, 0, d - 0.004] }), Array.from({ length: e ? 0 : 9 }, (_, i) => S.shell(0.0032, 0.0025, 0.0125, m, { seg: 12, pos: [-w / 2 - 0.0055, -0.085 + i * 0.0212, d - 0.004] })),
    // deux griffes à vis, à droite
    [0.05, -0.052].map((y) => [T(S.box(0.016, 0.031, 0.0022, 'zinc'), [w / 2 + 0.008, y, d - 0.014]), T(S.box(0.0022, 0.031, 0.026, 'zinc'), [w / 2 + 0.0145, y, d - 0.002]), T(S.box(0.014, 0.031, 0.0022, 'zinc'), [w / 2 + 0.009, y, d + 0.0105]), S.cyl(0.003, 0.03, 'zinc', { axis: 'z', seg: 12, pos: [w / 2 + 0.0085, y, d - 0.014] }), S.cyl(0.005, 0.004, 'zinc', { axis: 'z', seg: 16, pos: [w / 2 + 0.0085, y, d + 0.0135] })])), [0, 0, 0]);
  part('2', T(e ? S.box(0.09, 0.0385, 0.001, 'white') : G(imprime('hpjb', 0.09, 0.0385, (g, W, H) => { g.fillStyle = '#f2f2ee'; g.fillRect(0, 0, W, H); g.strokeStyle = g.fillStyle = '#16171a'; g.lineWidth = H * 0.02; g.strokeRect(H * 0.02, H * 0.02, W - H * 0.04, H * 0.96); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `600 ${H * 0.22}px Arial`; g.fillText('HPJB', W / 2, H * 0.2); g.fillRect(W * 0.2, H * 0.38, W * 0.6, H * 0.015); g.fillText('HYDRAULIC PUMP', W / 2, H * 0.55); g.fillText('JUNCTION BOX', W / 2, H * 0.81); }), [-0.04, 0.04].map((x) => S.cyl(0.0018, 0.0016, 'zinc', { axis: 'z', seg: 10, pos: [x, 0, 0.0002] }))), [0.002, 0.041, d + 0.0146]), [0, 0, 0.08]);
  const conn = () => fondre(S.nut(0.047, 0.005, 'zinc', { pos: [0, -0.0045, 0] }), S.cyl(0.0165, 0.012, 'zinc', { seg: 22, pos: [0, -0.002, 0] }), S.lathe([[0.0165, 0], [0.0225, 0], [0.0225, 0.004], [0.0165, 0.004], [0.0165, 0]], 'rubber', { seg: 26 }), S.nut(0.048, 0.01, 'zinc', { pos: [0, 0.009, 0] }), S.cyl(0.0205, 0.006, 'zinc', { seg: 24, pos: [0, 0.017, 0] }), S.lathe([[0.0168, 0.019], [0.0236, 0.019], [0.024, 0.021], [0.024, 0.039], [0.022, 0.042], [0.0168, 0.042], [0.0168, 0.03], [0, 0.03]], 'zinc', { seg: 12 }));
  part('3', pose(G(conn()), repere([0.0445, h / 2, 0.047], [0, 1, 0])), [0, 0.09, 0]); pr.conduit_haut = prise([0.0445, h / 2 + 0.04, 0.047], [0, 1, 0]);
  part('3', pose(G(conn()), repere([0, -0.04, 0.0015], [0, 0, -1])), [0, 0, -0.09], { noLabel: true }); pr.conduit_moteur = prise([0, -0.04, -0.0385], [0, 0, -1]);
  return { view: { dir: [0.7, 0.45, 1], prises: pr } };
}

// ------------------------------------------------------------ P372 : origine au centre du dos du support 5 ; coffret vers -Z (porte)
export const A372 = [-0.815, 0.515, 1.445]; // antenne : poteau arrière droit du toit (P372), et non à côté du capot
export function P372(api, opts = {}) {
  const { part } = api, e = !!opts.ensemble, t = 0.003, A = A372, tr = [[-0.092, 0.1645], [0.092, 0.1645], [-0.092, -0.1645], [0.092, -0.1645]];
  part('5', fondre(tole('z', conge([[-0.127, -0.18], [0.127, -0.18], [0.127, 0.18], [-0.127, 0.18]], 0.012), -t / 2, t, R, tr.map(([x, y]) => [x, y, 0.0034])),
    // patte pliée à droite, vers l'arrière, à deux boulons
    tole('y', conge([[-0.1275, -t], [-0.1275, 0.0], [-0.142, 0.0], [-0.142, 0.05], [-0.145, 0.05], [-0.145, -t]].reverse(), 0), 0, 0.075, R), tole('x', conge([[-t, -0.0375], [0.062, -0.0375, 0.012], [0.062, 0.0375, 0.012], [-t, 0.0375]], 0), -0.1435, t, R, [[0.045, 0.021, 0.0036], [0.045, -0.021, 0.0036]])), [0, 0, 0]);
  const o4 = poser(api, 'P374', [0, 0, -t], null, { ...opts, ensemble: true }), q = prisesDe(o4); part('4', o4, [0, 0, -0.3]);
  // ---- 2 ordinateur : boîtier coulé à ailettes, connecteurs ronds ; monté sur la platine, derrière la porte
  const zc = -0.05;
  part('2', T(fondre(tole('z', conge([[-0.065, -0.095], [0.065, -0.095], [0.075, 0], [0.065, 0.095], [-0.065, 0.095], [-0.075, 0]], 0.012), 0, 0.026, 'castAlu'), e ? null : Array.from({ length: 13 }, (_, i) => T(S.box(0.002, 0.18, 0.01, 'castAlu'), [-0.058 + i * 0.0045, 0, -0.018])), S.cyl(0.035, 0.012, 'castAlu', { axis: 'z', seg: 32, pos: [0.012, 0.004, -0.018] }),
    T(S.box(0.02, 0.046, 0.022, 'plastic', { r: 0.003 }), [0.05, 0.06, -0.02]), [0.02, 0, -0.022, -0.044, -0.066].map((y) => S.cyl(0.0075, 0.012, 'black', { axis: 'z', seg: 16, pos: [0.05, y, -0.018] })), [0.074, 0.06, 0.046].map((y) => S.cyl(0.0034, 0.014, 'brass', { axis: 'z', seg: 12, pos: [0.03, y, -0.02] }))), [0, 0, zc]), [0, 0, -0.55]);
  const b = tr.map(([x, y]) => [[x, y, -t - 0.0035], [0, 0, -1]]), b2 = [0.021, -0.021].map((y) => [[-0.145 - 0.0014, y, 0.045], [-1, 0, 0]]);
  lot(api, '7', [...b, ...b2], boulon(0.00635, 0.016, e), 0.14, { e }); lot(api, '8', [...long(b, -0.0014), ...long(b2, -0.0014)], rond(0.00635, 0.0014), 0.09, { e, fin: true });
  // ---- 1 antenne sur sa patte 6 à l'arrière de la cabine, 3 câble N-N de 5 m
  part('6', T(tole('y', conge([[-0.019, -0.025, 0.019], [-0.019, 0.075, 0.004], [0.019, 0.075, 0.004], [0.019, -0.025, 0.019]].reverse(), 0), -0.0015, 0.003, R, [[0, 0, 0.0082], [0, 0.055, 0.006]]), A, [0, Math.PI / 2, 0]), [0, 0.08, 0]);
  part('1', T(fondre(S.lathe([[0, 0], [0.0215, 0], [0.0225, 0.001], [0.0225, 0.012], [0.0205, 0.014], [0.0195, 0.07], [0.016, 0.079], [0.008, 0.083], [0, 0.0835]], 'white', { seg: e ? 18 : 32 }), hexa(0.024, -0.0135, -0.0055), cylY(0.0079, -0.03, 0, 'zinc', 18)), A), [0, 0.2, 0]);
  // câble couché sur l'arête de la cloison arrière, descendu au montant gauche, lové derrière la joue du coffret, puis passe-fil dans la joue
  const c0 = [A[0], A[1] - 0.03, A[2]], c1 = q.antenne.p.toArray(), l = (x, y, z) => [x + 0.35, y - 1.72, z + 0.56], pts = [c0, l(-1.165, 2.152, 0.882), l(-1.147, 2.1495, 0.84), l(-1.134, 2.149, 0.76), l(-1.128, 2.149, 0.60), l(-1.128, 2.149, 0), l(-1.128, 2.149, -0.60), l(-1.110, 2.150, -0.678), l(-1.084, 2.105, -0.70), l(-1.083, 1.90, -0.70), l(-1.083, 1.56, -0.70), l(-1.083, 1.25, -0.70), l(-1.065, 1.165, -0.70), l(-1.0, 1.137, -0.70), l(-0.78, 1.137, -0.70), l(-0.55, 1.137, -0.70), l(-0.50, 1.16, -0.70)];
  const n = e ? 20 : 40, C = [-0.446, 1.29, -0.62]; for (let i = 0; i <= n; i++) { const a = -PI * 0.75 - (i / n) * 2 * PI * 1.8; pts.push(l(C[0] + (0.5 - i / n) * 0.02, C[1] + Math.sin(a) * 0.09, C[2] + Math.cos(a) * 0.09)); }
  const pf = l(-0.418, 1.45, -0.605); pts.push([pf[0] - 0.02, pf[1] - 0.006, pf[2]], pf, [pf[0] + 0.03, pf[1], pf[2] - 0.004], [c1[0] - 0.012, -0.283, c1[2] + 0.004], [c1[0], c1[1] - 0.055, c1[2]], [c1[0], c1[1] - 0.012, c1[2]]);
  const fN = (p, d) => vers(p, d, hexa(0.019, 0, 0.012), cylY(0.0095, 0.011, 0.024, 'zinc', 20), cylY(0.0068, 0.023, 0.04, 'black', 14));
  const colliers = [[[-1.128, 2.1475, 0.4], 0], [[-1.128, 2.1475, -0.2], 0], [[-1.0855, 1.75, -0.70], 1]].map(([m, v]) => T(S.box(v ? 0.007 : 0.02, v ? 0.016 : 0.012, v ? 0.022 : 0.012, 'plastic', { r: 0.001 }), l(...m)));
  part('3', fondre(S.tube([...pts.slice(0, 1).map(([x, y, z]) => [x, y - 0.012, z]), ...pts.slice(1)], 0.0037, 'black', { ends: 'none', seg: e ? 170 : 420, radial: e ? 6 : 9 }), fN(c0, [0, -1, 0]), fN(c1, [0, -1, 0]), S.ring(0.0105, 0.0037, 0.009, 'rubber', { axis: 'x', seg: 14, pos: pf }), colliers, [0.6, 2.4, 4.4].map((a) => T(S.box(0.03, 0.006, 0.026, 'plastic', { r: 0.001 }), l(C[0], C[1] + Math.sin(a) * 0.09, C[2] + Math.cos(a) * 0.09), [-a, 0, 0]))), [0, -0.12, 0.05]);
  void V; void YS; void hss; void texte; void ov;
  return { view: { dir: [-0.6, 0.45, -1], prises: { alim: q.alim, can: q.can, antenne: prise(c0, [0, -1, 0]) } } };
}
