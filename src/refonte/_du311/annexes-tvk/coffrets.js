// P232 : capots des coffrets électriques, posés à leur place : origine = repère de la machine (sol, milieu des chenilles).
// P382 : télésurveillance ; P384 / P374 : coffret DCU. Porte vers la gauche de la machine (-Z).
import { S, THREE, M, G, T, P, PI, rad, fondre, tz, tx, ty, bloc, vis, visDir, soud, bague, cylE, conge, rr, arc, poser, visCreuse, imprime, barre, pliage, piano } from '../outils.js';
import { prise, vers, plus, hexa, cylY, capotU, tuyau } from './pieces.js';

export const P232 = (api, o = {}) => {
  const l = !!o.ensemble, m = 'rougeMRI', t = 0.003;
  // 4 : pupitre principal ; pan extérieur, dessus en pente, bord rabattu ; ouvert dessous et aux deux bouts. Dans la machine, le pan
  // descend jusqu'à couvrir le chant du pont (dessus du pont à 0,823), comme sur P010 et P232 ; à part, il s'arrête où l'on voit dessous.
  const X = [-1.23, -0.37], z0 = -0.95, yb = l ? 0.802 : 0.9, prof = [[z0, yb], [z0, 1.74], [z0 + 0.33, 1.83], [z0 + 0.45, 1.83], [z0 + 0.45, 1.765]];
  const p4 = G(tx(pliage(prof, t, 0.02), X[1] - X[0], m, { x: (X[0] + X[1]) / 2 }));

  api.part('4', fondre(p4), [0, 0, -0.5]);
  // Le pupitre lui-même, dessiné sans repère sous son capot (P232) : armoire fermée posée sur le pont, porte vers le dehors, trois paumelles et
  // deux loquets. Montré dans la machine seulement : sans lui, on voyait le vide par les deux bouts du capot.
  if (l) {
    const [a, b] = [X[0] + 0.035, X[1] - 0.035], y0 = 0.8235, y1 = 1.728, zp = z0 + 0.03, zd = z0 + 0.4, c = 'grey';
    const g = [bloc(a, b, y0 + 0.012, y1, zp, zd, c, 0.006), bloc(a + 0.02, b - 0.02, y0, y0 + 0.012, zp + 0.02, zd - 0.02, 'black', 0.002), bloc(a + 0.004, b - 0.004, y0 + 0.022, y1 - 0.012, zp - 0.017, zp - 0.002, c, 0.004), bloc(a - 0.006, b + 0.006, y1 - 0.001, y1 + 0.008, zp - 0.02, zd + 0.006, c, 0.003)];
    for (const y of [y0 + 0.16, (y0 + y1) / 2, y1 - 0.14]) g.push(cylE('y', y - 0.035, y + 0.035, 0.0065, b + 0.005, zp - 0.008, 'zinc', 12), bloc(b - 0.001, b + 0.0035, y - 0.03, y + 0.03, zp - 0.002, zp + 0.035, 'zinc', 0.001));
    for (const y of [y0 + 0.24, y1 - 0.24]) g.push(bloc(a - 0.004, a + 0.001, y - 0.03, y + 0.03, zp - 0.012, zp + 0.03, 'zinc', 0.001), bloc(a - 0.012, a - 0.004, y - 0.022, y + 0.012, zp - 0.006, zp + 0.012, 'zinc', 0.002));
    api.add(fondre(g));
  }
  api.part('3', fondre(tx(pliage([[z0 + 0.4535, 1.823], [z0 + 0.4535, 1.785]], 0.005), X[1] - X[0] - 0.02, 'zinc', { x: (X[0] + X[1]) / 2 })), [0, 0.12, 0.35]);
  // 5 : tableau de puissance ; pan arrière, dessus, bord replié sous le réservoir
  const Z5 = [-0.44, 0.45], xR = -2.79, xA = -2.415;
  const p5 = G(tz(pliage([[xR, 0.475], [xR, 1.59], [xA, 1.59], [xA, 1.55]], t, 0.024), Z5[1] - Z5[0], m, { z: (Z5[0] + Z5[1]) / 2 }));
  api.part('5', fondre(p5), [-0.55, 0, 0]);
  for (const [i, z] of [-0.295, 0.305].entries()) api.part('1', fondre(G(tz(pliage([[xA + 0.002, 1.622], [xA + 0.002, 1.583], [xA + 0.045, 1.583]], 0.004, 0.006), 0.05, 'zinc', { z }), bloc(xA - 0.006, xA - 0.002, 1.545, 1.6, z - 0.02, z + 0.02, 'zinc', 0.001))), [-0.2, 0.15, 0], { noLabel: i > 0 });
  // 6 et 7 : coffrets de translation et du moteur, sur le réservoir ; U renversés à lèvres d'arrêt
  const XC = -2.683, petit = (z) => { const g = G(P(capotU(0.262, 0.39, 0.262, t, m, 0.018), [XC, 2.10, z])); for (const s of [-1, 1]) g.add(tz(conge([[-0.112, 0], [0.112, 0], [0.112, -0.016, 0.006], [-0.112, -0.016, 0.006]].map(([x, y, r]) => [x + XC, y + 2.1, r]), 0).reverse(), t, m, { z: z + s * 0.1295 })); return fondre(g); };
  api.part('6', petit(-0.395), [0, 0.35, 0]); api.part('7', petit(0.385), [0, 0.35, 0]);
  // 2 : couvercle du coffre de batterie, bords rabattus et découpés
  const [bx, by, bz] = [-2.70, 1.035, -0.70], L2 = 0.68, D2 = 0.24;
  const p2 = G(ty(conge([[-L2 / 2, -D2 / 2], [L2 / 2, -D2 / 2], [L2 / 2, D2 / 2], [-L2 / 2, D2 / 2]].map(([a, b]) => [a + bx, b + bz]), 0.004), t, m, { y: by }));
  p2.add(tz(conge([[-L2 / 2, 0], [-L2 / 2, -0.09, 0.012], [-0.14, -0.09, 0.006], [-0.14, -0.045], [-0.06, -0.045], [-0.06, -0.09, 0.006], [0.12, -0.09, 0.006], [0.12, -0.045], [0.2, -0.045], [0.2, -0.09, 0.006], [L2 / 2, -0.09, 0.012], [L2 / 2, 0]].map(([x, y, r]) => [x + bx, y + by, r]), 0), t, m, { z: bz - D2 / 2 + t / 2 }));
  p2.add(tz([[-L2 / 2, 0], [-L2 / 2, -0.03], [L2 / 2, -0.03], [L2 / 2, 0]].map(([x, y]) => [x + bx, y + by]), t, m, { z: bz + D2 / 2 - t / 2 }));
  for (const s of [-1, 1]) p2.add(tx(conge([[-D2 / 2, 0], [-D2 / 2, -0.09, 0.02], [D2 / 2 - 0.06, -0.05, 0.02], [D2 / 2, 0]].map(([z, y, r]) => [z + bz, y + by, r]), 0), t, m, { x: bx + s * (L2 / 2 - t / 2) }));
  api.part('2', fondre(p2), [0, 0.25, -0.25]);
  // 8 et 9 : deux U croisés du coupe-batterie, vissés ensemble sur le dessus
  const [cx, cy, cz] = [-3.01, 1.472, -0.665], a = 0.2, b = 0.35, h = 0.31;
  api.part('8', fondre(T(P(capotU(b, h, a, t, m, 0.024), null, [0, PI / 2, 0]), [cx, cy, cz])), [0, 0.2, -0.12]);
  const u9 = G(P(capotU(a + 2 * t, h, b * 0.98, t, m, 0.02), [cx, cy + t, cz]));
  u9.add(ty(conge([[-a / 2, -b / 2 - 0.018], [a / 2, -b / 2 - 0.018], [a / 2, -b / 2 + 0.02], [-a / 2, -b / 2 + 0.02]].map(([x, z]) => [x + cx, z + cz]), 0.01), t, m, { y: cy + t / 2 + 0.0005 }));
  api.part('9', fondre(u9), [0, 0.38, -0.12]);
  [-0.065, 0.065].forEach((x, i) => {
    const q = [cx + x, cy + t, cz - b / 2 + 0.045], nl = { noLabel: i > 0 };
    api.part('10', T(S.bolt(0.0095, 0.019, 'zinc'), [q[0], q[1] + 0.0017, q[2]]), [0, 0.52, -0.12], nl);
    if (l) return;
    api.part('11', bague(0.0103, 0.005, q[1], q[1] + 0.0017, 'zinc', 'y', [q[0], 0, q[2]], 22), [0, 0.45, -0.12], nl);
    api.part('11', bague(0.0103, 0.005, q[1] - 2 * t - 0.0017, q[1] - 2 * t, 'zinc', 'y', [q[0], 0, q[2]], 22), [0, 0.08, -0.12], { noLabel: true });
    api.part('12', T(S.nut(0.0143, 0.0083, 'zinc'), [q[0], q[1] - 2 * t - 0.006, q[2]]), [0, 0.04, -0.12], nl);
  });
};

const LC = 0.254, HC = 0.316, DC = 0.128; // coffret 10 × 12 × 5 po (proportions de P384)
/** Connecteur Deutsch : corps, collerette, languette ; le long de -Y depuis y. */
const deutsch = (x, y, z, w, m, voies) => G(bloc(x - w / 2, x + w / 2, y - 0.03, y, z - 0.0085, z + 0.0085, m, 0.003), bloc(x - w / 2 - 0.002, x + w / 2 + 0.002, y - 0.033, y - 0.026, z - 0.0105, z + 0.0105, m, 0.002), bloc(x - w * 0.28, x + w * 0.28, y - 0.05, y - 0.03, z - 0.0075, z + 0.0075, m, 0.002), bloc(x - 0.004, x + 0.004, y - 0.046, y - 0.018, z - 0.0135, z - 0.0095, m, 0.001));
// Bâti porte vers +Z (vue de face du manuel), puis tourné : porte vers -Z. Origine au centre du dos du coffret.
export const P384 = (api, o = {}) => {
  const l = !!o.ensemble, D = (ob) => P(ob, null, [0, PI, 0]), t = 0.0016, m = 'grey', E = (x, y, z) => [-x, y, -z];
  const ouvre = l ? 0 : rad(112);
  const c = G(bloc(-LC / 2, LC / 2, -HC / 2, HC / 2, 0, t, m, 0.0006));
  for (const s of [-1, 1]) c.add(bloc(s * LC / 2, s * (LC / 2 - t), -HC / 2, HC / 2, 0, DC - 0.02, m, 0.0005), bloc(-LC / 2, LC / 2, s * HC / 2, s * (HC / 2 - t), 0, DC - 0.02, m, 0.0005));
  c.add(tz(rr(LC, HC, 0.003, 2), 0.002, m, { z: DC - 0.02, trous: [rr(LC - 0.03, HC - 0.03, 0.004, 2)] }));
  for (const s of [-1, 1]) for (const x of [-0.084, 0.084]) c.add(tz(conge([[x - 0.023, 0], [x + 0.023, 0], [x + 0.023, 0.018, 0.006], [x - 0.023, 0.018, 0.006]].map(([a, b, r]) => [a, s * (HC / 2 - 0.002 + b), r]).sort(() => 0), 0)[s > 0 ? 'slice' : 'reverse'](), 0.002, m, { z: 0.0005, trous: [[x + (x < 0 ? -0.008 : 0.008), s * (HC / 2 + 0.0065), 0.0042]] }));
  // platine intérieure et ses quatre goujons
  c.add(tz(rr(0.209, 0.268, 0.002, 2), 0.002, 'white', { z: 0.012, trous: [[-0.096, -0.126, 0.0035], [0.096, -0.126, 0.0035], [-0.096, 0.126, 0.0035], [0.096, 0.126, 0.0035]] }));
  if (!l) for (const x of [-0.096, 0.096]) for (const y of [-0.126, 0.126]) c.add(cylE('z', 0.001, 0.02, 0.0032, x, y, 'zinc', 12), T(S.nut(0.0111, 0.005, 'zinc', { axis: 'z' }), [x, y, 0.0156]));
  if (!l) c.add(...(piano('y', -0.142, 0.142, -LC / 2 - 0.003, DC - 0.016, 0.003, 'zinc')));
  // porte à bord roulé, joint, charnière à gauche ; ouverte dans sa propre feuille pour montrer la platine
  const po = G(tz(rr(LC + 0.004, HC + 0.004, 0.004, 3), t, m, { z: DC - t / 2 }));
  for (const s of [-1, 1]) po.add(bloc(s * (LC / 2 + 0.002), s * (LC / 2 + 0.0005), -HC / 2 - 0.002, HC / 2 + 0.002, DC - 0.019, DC, m, 0.0005), bloc(-LC / 2 - 0.002, LC / 2 + 0.002, s * (HC / 2 + 0.002), s * (HC / 2 + 0.0005), DC - 0.019, DC, m, 0.0005));
  if (!l) po.add(tz(rr(LC - 0.006, HC - 0.006, 0.006, 3), 0.006, 'rubber', { z: DC - 0.005, trous: [rr(LC - 0.03, HC - 0.03, 0.005, 3)] }));
  const gond = [-LC / 2 - 0.003, 0, DC - 0.016], tourne = (ob) => T(G(T(G(ob), [-gond[0], 0, -gond[2]])), gond, [0, -ouvre, 0]);
  c.add(tourne(po));
  // deux grenouillères à vis
  for (const y of [0.094, -0.09]) c.add(bloc(LC / 2, LC / 2 + 0.003, y - 0.015, y + 0.015, 0.075, 0.1, 'zinc', 0.001), tz(conge([[LC / 2 + 0.004, -0.014], [LC / 2 + 0.02, -0.014, 0.005], [LC / 2 + 0.02, 0.014, 0.005], [LC / 2 + 0.004, 0.014]].map(([a, b, r]) => [a, b + y, r]), 0), 0.0025, 'zinc', { z: 0.088 }), cylE('z', 0.07, 0.093, 0.0035, LC / 2 + 0.011, y, 'zinc', 12), T(S.nut(0.0095, 0.004, 'zinc', { axis: 'z' }), [LC / 2 + 0.011, y, 0.0915]));
  api.part('1', D(fondre(c)), [0, 0, 0], { labelAt: [0.08, 0.15, -0.03] });
  const et = imprime('dcu', 0.107, 0.046, (g, W, H) => { g.strokeStyle = g.fillStyle = '#16171a'; g.lineWidth = H * 0.02; g.strokeRect(H * 0.03, H * 0.03, W - H * 0.06, H * 0.94); g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = `${H * 0.2}px Arial`; g.fillText('DCU', W / 2, H * 0.2); g.beginPath(); g.moveTo(W * 0.22, H * 0.36); g.lineTo(W * 0.78, H * 0.36); g.stroke(); g.fillText('DATA COLLECTION', W / 2, H * 0.57); g.fillText('UNIT', W / 2, H * 0.82); for (const x of [0.04, 0.96]) { g.beginPath(); g.arc(W * x, H / 2, H * 0.05, 0, 7); g.stroke(); } }, { px: 4000 });
  api.part('26', D(tourne(T(G(et), [0.0, 0.067, DC + 0.0006]))), l ? [0, 0, 0] : [0.05, 0, -0.05]);
  // 22, 23 : câbles sortant des presse-étoupe ; connecteurs au bout
  const zb = 0.062, xa = -0.061, xc = 0.061, yb = -HC / 2, pr = {};
  const presse = (x) => D(fondre(vers([x, yb, zb], [0, -1, 0], hexa(0.026, 0.001, 0.007, 'plastic'), cylY(0.0115, 0.006, 0.012, 'plastic'), hexa(0.0225, 0.01, 0.02, 'plastic'), S.lathe([[0.0062, 0.02], [0.0112, 0.02], [0.0105, 0.026], [0.0062, 0.03], [0.0062, 0.02]], 'plastic', { seg: 24 }))));
  api.part('17', presse(xa), [0, -0.05, 0]); api.part('17', presse(xc), [0, -0.05, 0], { noLabel: true });
  const cable = (x, r) => D(fondre(S.tube([[-0.047 + x * 0.06, 0.05, 0.084], [-0.047 + x * 0.06, 0.047, 0.099], [-0.05 + x * 0.06, 0.02, 0.105], [-0.05 + x * 0.35, -0.07, 0.1], [x, yb + 0.045, zb + 0.012], [x, yb + 0.02, zb], [x, yb, zb], [x, yb - 0.075, zb]], r, 'plastic', { seg: 60 })));
  api.part('22', cable(xa, 0.0048), [0, -0.1, 0]); api.part('23', cable(xc, 0.0042), [0, -0.1, 0]);
  api.part('6', D(fondre(G(deutsch(xa, yb - 0.1, zb, 0.021, 'plastic'), T(S.lathe([[0.0055, 0], [0.0095, 0], [0.009, 0.012], [0.0065, 0.02], [0.0055, 0.02], [0.0055, 0]], 'plastic', { seg: 20 }), [xa, yb - 0.1, zb])))), [0, -0.16, 0]);
  api.part('8', D(fondre(G(deutsch(xc, yb - 0.1, zb, 0.024, 'plastic'), T(S.lathe([[0.005, 0], [0.0105, 0], [0.01, 0.012], [0.0065, 0.02], [0.005, 0.02], [0.005, 0]], 'plastic', { seg: 20 }), [xc, yb - 0.1, zb])))), [0, -0.16, 0]);
  api.part('5', D(fondre(G(vers([0, yb, zb], [0, -1, 0], hexa(0.0205, 0.0, 0.003, 'zinc'), cylY(0.0082, 0, 0.021, 'zinc', 24), cylY(0.0025, 0.02, 0.022, 'brass', 10)), l ? null : S.tube([[0, yb + 0.004, zb], [0.0, yb + 0.04, zb], [-0.03, yb + 0.09, zb + 0.008], [-0.026, 0.0, 0.092], [-0.016, 0.06, 0.09], [-0.012, 0.062, 0.078]], 0.0022, 'plastic', { seg: 50 })))), [0, -0.05, -0.05]);
  pr.antenne = prise(E(0, yb - 0.021, zb), [0, -1, 0]); pr.alim = prise(E(xa, yb - 0.15, zb), [0, -1, 0]); pr.can = prise(E(xc, yb - 0.15, zb), [0, -1, 0]);
  if (l) return { view: { prises: pr } };
  for (const [i, x] of [xa, xc].entries()) {
    api.part('18', D(bague(0.0145, 0.0105, yb - 0.0012, yb, 'rubber', 'y', [x, 0, zb], 24)), [0, -0.03, 0], { noLabel: i > 0 });
    api.part('19', D(fondre(T(S.nut(0.0275, 0.005, 'plastic'), [x, yb + t + 0.0026, zb]))), [0, 0.03, 0], { noLabel: i > 0 });
  }
  api.part('20', D(S.shell(0.0068, 0.0049, 0.038, 'black', { seg: 20, pos: [xa, yb - 0.064, zb] })), [0, -0.12, 0]);
  api.part('21', D(S.shell(0.0074, 0.0043, 0.038, 'black', { seg: 20, pos: [xc, yb - 0.064, zb] })), [0, -0.12, 0]);
  const cale = (x, y, w, mm, n) => D(fondre(T(tz(rr(w, 0.008, 0.002, 2), 0.004, mm, { trous: Array.from({ length: n }, (_, i) => [(i - (n - 1) / 2) * w / (n + 0.6), 0, 0.0013]) }), [x, y, zb], [PI / 2, 0, 0])));
  api.part('7', cale(xa, yb - 0.152, 0.011, 'orange', 2), [0, -0.21, 0]); api.part('9', cale(xc, yb - 0.152, 0.013, 'green', 3), [0, -0.21, 0]);
  const broche = (x, y, mm = 'brass') => D(fondre(T(G(cylY(0.0009, -0.008, 0, mm, 8), cylY(0.0014, 0, 0.012, mm, 10)), [x, y, zb])));
  [xa - 0.003, xa + 0.003, xc - 0.004, xc, xc + 0.004].forEach((x, i) => api.part('10', broche(x, yb - 0.128), [0, -0.25, 0], { noLabel: i > 0 }));
  // rallonge CAN : raccord en Y, bouchon de résistance, cales et contacts, branchés sous le connecteur 3 voies
  const yy = yb - 0.158;
  api.part('11', D(fondre(G(bloc(xc - 0.013, xc + 0.013, yy - 0.024, yy, zb - 0.0095, zb + 0.0095, 'plastic', 0.003), ...[-1, 1].map((s) => P(bloc(-0.012, 0.012, -0.034, 0, -0.009, 0.009, 'plastic', 0.003), [xc + s * 0.012, yy - 0.02, zb], [0, 0, s * 0.32]))))), [0, -0.32, 0]);
  const br = (s, d) => [xc + s * (0.012 + Math.sin(0.32) * d), yy - 0.02 - Math.cos(0.32) * d, zb];
  const inc = (ob, s, d) => D(fondre(T(G(ob), br(s, d), [0, 0, s * 0.32])));
  api.part('14', inc(bloc(-0.006, 0.006, -0.004, 0, -0.004, 0.004, 'orange', 0.001), 1, 0.034), [0, -0.38, 0]);
  api.part('15', inc(bloc(-0.006, 0.006, -0.004, 0, -0.004, 0.004, 'bleuRoi', 0.001), -1, 0.034), [0, -0.38, 0]);
  api.part('12', inc(G(bloc(-0.011, 0.011, -0.03, 0, -0.0085, 0.0085, 'black', 0.003), bloc(-0.008, 0.008, -0.036, -0.03, -0.0065, 0.0065, 'green', 0.002)), 1, 0.039), [0, -0.44, 0]);
  [[-1, -0.0045], [-1, 0.0045]].forEach(([s, x], i) => api.part('13', inc(vers([x, 0, 0], [0, -1, 0], cylY(0.0018, 0, 0.012, 'white', 12), cylY(0.0026, 0.01, 0.014, 'white', 12)), s, 0.039), [0, -0.44, 0], { noLabel: i > 0 }));
  for (let i = 0; i < 6; i++) { const s = i < 3 ? 1 : -1; api.part('16', inc(T(cylY(0.0014, -0.007, 0.007, 'zinc', 10), [((i % 3) - 1) * 0.004, 0, 0]), s, 0.03), [0, -0.5, 0], { noLabel: i > 0 }); }
  // 2 : unité de collecte ; corps coulé à ailettes, trois pattes, pastille ronde, connecteurs
  const u = G(tz(conge([[-0.067, -0.106], [0.06, -0.107], [0.071, -0.095], [0.076, 0], [0.071, 0.096], [0.06, 0.107], [-0.067, 0.106], [-0.075, 0]], 0.012), 0.03, 'castAlu', { z: 0.028, bevel: 0.003 }));
  for (let i = 0; i < 17; i++) { const x = -0.034 + i * 0.0051; u.add(bloc(x, x + 0.002, -0.098, 0.098, 0.043, 0.058, 'castAlu')); }
  u.add(bloc(0.048, 0.067, -0.084, 0.084, 0.043, 0.056, 'castAlu', 0.004), cylE('z', 0.043, 0.0615, 0.038, 0.0, 0.0, 'castAlu', 48), bloc(-0.02, 0.021, -0.075, 0.0, 0.043, 0.0605, 'castAlu', 0.002));
  u.add(tz(conge([[-0.067, -0.086], [-0.026, -0.086], [-0.026, 0.086], [-0.067, 0.086]], 0.005), 0.008, 'castAlu', { z: 0.047 }), tz(rr(0.018, 0.047, 0.005, 3, -0.017, 0.06), 0.016, 'castAlu', { z: 0.052 }));
  for (const [x, y] of [[-0.079, 0.097], [-0.079, -0.097], [0.085, 0.0]]) u.add(tz(arc(x, y, 0.0095, 0, 354, 22), 0.008, 'castAlu', { z: 0.018, trous: [[x, y, 0.0036]] }), barre([x, y, 0.018], [x * 0.8, y * 0.92, 0.018], 0.0045, 'castAlu', 8));
  for (const y of [0.075, 0.061, 0.047]) u.add(cylE('z', 0.058, 0.069, 0.0032, -0.017, y, 'brass', 14), T(S.nut(0.008, 0.002, 'brass', { axis: 'z' }), [-0.017, y, 0.061]));
  for (const [x, y, r] of [[-0.056, 0.01, 0.0075], [-0.056, -0.022, 0.0095], [-0.038, -0.038, 0.007], [-0.056, -0.053, 0.0075], [-0.038, -0.071, 0.007], [-0.058, -0.076, 0.007]]) u.add(cylE('z', 0.05, 0.057, r, x, y, 'black', 20));
  u.add(vis([[-0.018, 0.018, 0.0615], [0.018, 0.018, 0.0615], [-0.018, -0.018, 0.0615], [0.018, -0.018, 0.0615]], 0.0035, { axis: 'z', tete: 'socket', rondelle: false }));
  api.part('2', D(fondre(u)), [0, 0, -0.16]);
  api.part('3', D(fondre(G(tz(rr(0.029, 0.052, 0.006, 4, -0.047, 0.053), 0.026, 'plastic', { z: 0.064 }), tz(rr(0.022, 0.044, 0.004, 4, -0.047, 0.053), 0.004, 'black', { z: 0.079 })))), [0, 0, -0.24]);
  for (let i = 0; i < 5; i++) api.part('4', D(fondre(cylE('z', 0.075, 0.087, 0.0011, -0.053 + (i % 3) * 0.006, 0.06 - Math.floor(i / 3) * 0.01, 'brass', 8))), [0, 0, -0.3], { noLabel: i > 0 });
  [[-0.079, 0.097], [-0.079, -0.097], [0.085, 0.0]].forEach(([x, y], i) => {
    api.part('25', D(bague(0.0058, 0.0034, 0.022, 0.0236, 'zinc', 'z', [x, y, 0], 18)), [0, 0, -0.2], { noLabel: i > 0 });
    api.part('24', D(T(P(visCreuse(0.006, 0.012, 'zinc'), null, [PI / 2, 0, 0]), [x, y, 0.0236])), [0, 0, -0.22], { noLabel: i > 0 });
  });
  return { view: { prises: pr } };
};

// P382 : origine au centre du dos du support du coffret DCU ; antenne sur le garde des soupapes de translation, au-dessus et vers l'avant de la machine.
export const P382 = (api, o = {}) => {
  const l = !!o.ensemble, A = [0.101, 0.789, 0.86], t = 0.003;
  const g = G(tz(conge([[-0.127, -0.18], [0.127, -0.18], [0.127, 0.18], [-0.127, 0.18]], 0.012), t, 'rougeMRI', { z: -t / 2, trous: [[-0.092, 0.1645], [0.092, 0.1645], [-0.092, -0.1645], [0.092, -0.1645]].map(([x, y]) => [x, y, 0.0034]) }));
  g.add(ty(pliage([[-0.127, -t / 2], [-0.148, -t / 2], [-0.148, 0.034]], t, 0.006), 0.27, 'rougeMRI'));
  for (const s of [-1, 1]) g.add(tx(conge([[-0.002, -0.022], [0.05, -0.022, 0.012], [0.05, 0.022, 0.012], [-0.002, 0.022]].map(([z, y, r]) => [z, y + s * 0.13, r]), 0), t, 'rougeMRI', { x: -0.148, trous: [[0.034, s * 0.13, 0.0042]] }));
  api.part('3', fondre(g), [0, 0, 0]);
  api.part('4', poser(api, l ? 'P384' : 'P384', [0, 0, -t], null, { ...o, ensemble: true }), [0, 0, -0.35]);
  const pr = { alim: null };
  if (!l) {
    [[-0.092, 0.1645], [0.092, 0.1645], [-0.092, -0.1645], [0.092, -0.1645]].forEach(([x, y], i) => {
      api.part('7', bague(0.0078, 0.0034, -t - 0.0035, -t - 0.002, 'zinc', 'z', [x, y, 0], 20), [0, 0, -0.45], { noLabel: i > 0 });
      api.part('5', T(S.bolt(0.0064, 0.0127, 'zinc', { axis: '-z' }), [x, y, -t - 0.0035]), [0, 0, -0.52], { noLabel: i > 0 });
    });
    [0.13, -0.13].forEach((y, i) => {
      api.part('8', bague(0.009, 0.0042, -0.151, -0.1495, 'zinc', 'x', [0, y, 0.034], 20), [-0.1, 0, 0], { noLabel: i > 0 });
      api.part('6', T(S.bolt(0.0079, 0.019, 'zinc', { axis: '-x' }), [-0.151, y, 0.034]), [-0.16, 0, 0], { noLabel: i > 0 });
    });
  } else api.part('5', vis([[-0.092, 0.1645, -0.005], [0.092, 0.1645, -0.005], [-0.092, -0.1645, -0.005], [0.092, -0.1645, -0.005]], 0.0064, { axis: '-z' }), [0, 0, 0]);
  api.part('1', fondre(T(G(S.lathe([[0, 0], [0.0215, 0], [0.0225, 0.001], [0.0225, 0.012], [0.0205, 0.014], [0.0195, 0.07], [0.016, 0.079], [0.008, 0.083], [0, 0.0835]], 'white', { seg: 32 }), hexa(0.024, -0.014, -0.006, 'zinc'), cylY(0.0079, -0.03, 0, 'zinc', 20)), A)), [0, 0.15, 0]);
  // câble N-N de 4 m : descend de l'antenne, longueur en trop lovée et attachée derrière le support, puis connecteur sous le coffret
  const c0 = [A[0], A[1] - 0.03, A[2]], c1 = [0, -0.158 - 0.021, -t - 0.062], C = [0.02, -0.02, 0.045], pts = [c0, [A[0], A[1] - 0.12, A[2] - 0.0], [0.21, 0.60, 0.80], [0.225, 0.56, 0.45], [0.225, 0.54, 0.16], [0.215, 0.40, 0.05], [0.155, 0.15, 0.035]];
  const N = l ? 24 : 40; for (let i = 0; i <= N; i++) { const a = -0.35 - (i / N) * 2 * PI * 1.93; pts.push([C[0] + Math.cos(a) * (0.12 + (i % 2) * 0.0015), C[1] + 0.02 + Math.sin(a) * 0.12, C[2] + (i / N - 0.5) * 0.026]); }
  pts.push([0.13, -0.16, 0.05], [0.07, -0.3, 0.0], [0.01, -0.29, -0.055], [c1[0], c1[1] - 0.05, c1[2]], c1);
  const fN = (p, d) => vers(p, d, hexa(0.019, 0, 0.012, 'zinc'), cylY(0.0095, 0.011, 0.024, 'zinc', 22), cylY(0.0068, 0.023, 0.04, 'black', 16));
  const ca = G(S.tube(pts, 0.0052, 'plastic', { seg: l ? 150 : 320, radial: l ? 7 : 12, ends: 'none' }), fN(c0, [0, -1, 0]), fN(c1, [0, -1, 0]));
  for (const a of [0.8, 2.4, 4.0]) ca.add(T(S.torus(0.013, 0.002, 'black', { axis: 'y' }), [C[0] + Math.cos(a) * 0.12, C[1] + 0.02 + Math.sin(a) * 0.12, C[2]], [0, 0, a]));
  api.part('2', fondre(ca), [0.1, 0, 0.35]);
  return { view: { prises: { alim: prise([0.061, -0.158 - 0.15, -t - 0.062], [0, -1, 0]), can: prise([-0.061, -0.158 - 0.15, -t - 0.062], [0, -1, 0]) } } };
};
