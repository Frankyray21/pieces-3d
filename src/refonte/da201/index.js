// Manipulateur de tiges Sandvik DA201 (porteur PT50), refait à neuf d'après les photos de la machine et la nomenclature
// du manuel. Relevé des cotes : RELEVE.md. P01 : l'ensemble.
import { THREE, S, M, at, fus, serie, conge, rect, tole, bte, cyl, barre, boulon, boulons, soud, gaine, caillebotis, cintre, grp } from './outils.js';
import { P03 } from './chenilles.js';
import { P02 } from './verins.js';
import { P11, charge } from './cassette.js';
import { P12, P13, FY, ZG } from './avant.js';
import { P14, P15, P16, P17, P18, P19, P22, P23, P24, YB, tourner } from './grue.js';
import { P04, P05, P06, P07, P08, P10, P26, P27, XM0, XM1, ZM, YH, XC0, XC1, ZC, YC1 } from './module.js';
import { P09, P25, P28 } from './hydelec.js';
import { CLOISON, CROCHETS, manchon, passage, RM, PASSAGES, circuits } from './circuit.js';

const XP0 = -1.8, XP1 = -1.36;                 // plateforme de l'opérateur
const P01 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k), N = 'noirChassis';

  // --- 31 : châssis noir, plateau, plateforme arrière gauche, coffre des batteries
  const f = [];
  const joue = conge([[-1.36, 0.7], [-1.36, 0.36, 0.02], [-1.27, 0.27, 0.05], [1.12, 0.27, 0.05], [1.25, 0.4, 0.05], [1.25, 0.7]], 0);
  // passages de boyaux des longerons, bordés de caoutchouc
  const lum = (b, m = 0) => rect(b[0] + m, b[1] + m, b[2] - m, b[3] - m, 0.018), bord = (b) => [lum(b, -0.003), [lum(b, 0.0035)]];
  for (const s of [1, -1]) {
    f.push(tole('xy', joue, s * 0.36, 0.0127, N, [[-1.28, 0.38, 0.018], [1.17, 0.42, 0.018], lum(PASSAGES.arriere), lum(PASSAGES.avant)]));
    for (const b of [PASSAGES.arriere, PASSAGES.avant]) { const [o, t] = bord(b); f.push(tole('xy', o, s * 0.36, 0.02, 'rubber', t)); }
  }
  f.push(bte(-1.35, 0.27, -0.355, 1.1, 0.282, 0.355, N), bte(1.238, 0.36, -0.36, 1.25, 0.415, 0.36, N), bte(1.238, 0.585, -0.36, 1.25, 0.7, 0.36, N), ...[-1, 1].map((s) => bte(1.238, 0.41, s * 0.13 + ZG, 1.25, 0.6, s * 0.36, N)));
  for (const x of [-0.9, -0.36, 0.36, 0.9]) for (const s of [1, -1]) f.push(bte(x - 0.055, 0.3, s * 0.36, x + 0.055, 0.41, s * 0.455, N, 0.004));
  // traverses qui portent les quatre stabilisateurs
  // l'encoche du haut laisse passer les deux boyaux du vérin
  const [ea, eh, eb] = PASSAGES.encoche, trav = [[0.36, 0.3], [0.715, 0.3], [0.715, 0.69], [eb, 0.69], [eb, eh], [ea, eh], [ea, 0.69], [0.36, 0.69]];
  for (const s of [1, -1]) { const q = trav.map(([z, y]) => [s * z, y]); if (s < 0) q.reverse(); f.push(tole('zy', q, 1.196, 0.072, N), tole('zy', q, -1.133, 0.066, N)); }
  // plateau : tôle de 3/4 po sur cornières
  const pl = [[1.19, -0.745], [1.19, 0.745], [-1.68, 0.745], [-1.68, 0.09], [XP1 + 0.01, 0.09], [XP1 + 0.01, -0.715], [XM0 - 0.02, -0.745]];
  f.push(tole('xz', conge(pl, 0.01), 0.7105, 0.019, N, [[-0.32, 0.1, 0.06], rect(...PASSAGES.trappe, 0.02)]));
  for (const s of [1, -1]) f.push(bte(s > 0 ? -1.66 : -1.18, 0.655, s * 0.735, 1.17, 0.7, s * 0.725, N));
  f.push(boulons([0.36, 0.52, -0.2, -0.33, 1.15].flatMap((x) => [1, -1].map((s) => [x, 0.72, s * 0.71])), 0.0127, 0.02, 'y', 'darkSteel'));
  // plateforme : flanc, fond, tablette, caillebotis et lisse avant
  const zq = -0.715, zi = 0.075;
  f.push(tole('xy', conge([[XP0, 0.4, 0.04], [XP1 + 0.16, 0.4, 0.03], [XP1 + 0.16, 0.79], [XP0 + 0.06, 0.79, 0.02], [XP0, 0.55, 0.12]], 0), zq, 0.0095, N), bte(XP1 - 0.004, 0.41, zq, XP1 + 0.004, 0.79, zi, N),
    tole('xz', conge([[XM0, zq - 0.075], [XM0, zi + 0.01], [XP1 - 0.02, zi + 0.01], [XP1 - 0.02, -0.4, 0.1], [XP1 - 0.12, -0.6, 0.1], [XP0 + 0.05, -0.62, 0.03], [XP0 + 0.05, zq - 0.075, 0.03]], 0.006), 0.794, 0.0095, N),
    at(caillebotis(XP1 - XP0 - 0.02, zi - zq - 0.01, { pas: 0.03, pasT: 0.1, h: 0.03, m: N }), [(XP0 + XP1) / 2, 0.45, (zq + zi) / 2]), bte(XP0 - 0.006, 0.4, zq, XP0, 0.452, zi, N, 0.002), bte(XP0, 0.405, zi - 0.008, XP1, 0.452, zi, N), ...[-0.5, -0.2].map((z) => bte(XP0, 0.395, z - 0.02, XP1, 0.418, z + 0.02, N)));
  // coffre des batteries sous le refroidisseur, poteau du coin
  const zb = 0.51;
  f.push(bte(-1.7, 0.34, 0.082, -1.37, 0.348, zb, N), bte(-1.7, 0.34, 0.08, -1.37, 0.7, 0.088, N), bte(-1.7, 0.34, zb, -1.37, 0.7, zb + 0.008, N), bte(-1.375, 0.34, 0.08, -1.367, 0.7, zb, N), bte(-1.712, 0.335, zb + 0.002, -1.66, 0.7, zb + 0.03, N, 0.003), bte(-1.712, 0.688, 0.08, -1.66, 0.702, 0.74, N, 0.003));
  // œillet de remorquage et sa manille
  f.push(tole('xy', conge([[-1.49, 0.4], [-1.36, 0.4], [-1.36, 0.27], [-1.49, 0.29]], 0.03), -0.42, 0.025, 'grisChenille', [[-1.45, 0.325, 0.017]]), cyl(0.0125, 0.1, 'galva', 'z', [-1.45, 0.325, -0.42]), S.tube([[-1.45, 0.325, -0.462], [-1.455, 0.26, -0.462], [-1.46, 0.215, -0.445], [-1.46, 0.2, -0.42], [-1.46, 0.215, -0.395], [-1.455, 0.26, -0.378], [-1.45, 0.325, -0.378]], 0.0115, M('galva'), { seg: 36 }), ...[-1, 1].map((s) => cyl(0.021, 0.02, 'galva', 'z', [-1.45, 0.325, -0.42 + s * 0.042])));
  f.push(soud([[-1.35, 0.7, 0.368], [1.24, 0.7, 0.368]], 0.008, N), soud([[-1.35, 0.7, -0.368], [1.24, 0.7, -0.368]], 0.008, N));
  p(31, grp(f), [0, 0, 0], { labelAt: [1.1, 0.72, 0.7] });
  // batteries (deux de 12 V en série pour le 24 V) : visibles porte ouverte ; elles ne sont pas à la nomenclature
  api.add(fus(...[0.2, 0.385].map((z) => grp(bte(-1.66, 0.35, z - 0.085, -1.41, 0.55, z + 0.085, 'plastic', 0.006), ...[-1.62, -1.45].map((x) => cyl(0.009, 0.02, 'brass', 'y', [x, 0.56, z]))))));
  p(16, grp(bte(-1.55, 0.556, 0.095, -1.51, 0.566, 0.49, 'zinc', 0.002), ...[0.1, 0.485].map((z) => S.stud(0.0095, 0.03, M('zinc'), { pos: [-1.53, 0.562, z] })), ...[0.1, 0.485].map((z) => barre([-1.53, 0.35, z], [-1.53, 0.56, z], 0.0045, 'zinc', 8))), [-0.45, 0, 0]);

  // --- porteur, stabilisateurs
  api.part(5, api.sub('P03'), [0, -0.45, 0]);
  for (const [x, s, r] of [[1.352, 1, 0], [1.352, -1, 0], [-1.286, 1, Math.PI], [-1.286, -1, Math.PI]]) api.part(1, at(api.sub('P02'), [x, 0.045, s * 0.615], [0, r, 0]), [Math.sign(x) * 0.35, 0, s * 0.3]);

  // --- module arrière
  api.part(6, api.sub('P04'), [0, 0.9, 0.2]);
  api.part(9, api.sub('P05', { monte: true }), [0, 0.55, -0.35]);
  api.part(10, api.sub('P06'), [-0.3, 0, 0]);
  api.part(21, api.sub('P10'), [-0.2, 0.55, 0]);
  api.part(14, api.sub('P08'), [-0.45, 0, 0]);
  api.part(12, api.sub('P07'), [0, 0.6, 0]);
  p(11, grp(bte(XC0 + 0.01, YC1 + 0.001, 0.6, XC0 + 0.09, YC1 + 0.005, 0.71, 'rouge', 0.001), bte(XC0 + 0.018, YC1 + 0.005, 0.625, XC0 + 0.072, YC1 + 0.026, 0.685, 'rouge', 0.003), boulons([[XC0 + 0.075, YC1 + 0.005, 0.612], [XC0 + 0.075, YC1 + 0.005, 0.698]], 0.0079, 0.015, 'y')), [-0.15, 0.4, 0]);
  p(15, grp(cintre([[XC0 + 0.09, 1.5, ZC + 0.002], [XC0 + 0.09, 1.5, ZC - 0.075], [XC0 + 0.09, 0.88, ZC - 0.075], [XC0 + 0.09, 0.88, ZC + 0.002]], 0.0205, 'vertMenthe', 0.05), ...[0.88, 1.5].map((y) => S.ring(0.034, 0.02, 0.006, M('vertMenthe'), { axis: 'z', pos: [XC0 + 0.09, y, ZC - 0.004] }))), [-0.35, 0, -0.2]);
  p(27, grp(S.shell(0.052, 0.049, 0.32, M('rouge'), { pos: [-1.012, YH + 0.18, 0.2], seg: 32 }).rotateZ(0.156), S.plate(0.17, 0.17, 0.005, M('rouge'), { r: 0.01, holes: [[0, 0, 0.05]] }).translateX(-0.985).translateY(YH + 0.004).translateZ(0.2)), [0, 0.65, -0.1]);
  p(8, grp(S.lathe([[0.066, YH + 0.006], [0.07, YH + 0.006], [0.07, YH + 0.014], [0.06, YH + 0.02], [0.063, YH + 0.028], [0.054, YH + 0.034], [0.057, YH + 0.042], [0.053, YH + 0.046], [0.05, YH + 0.046]], M('rubber'), { seg: 36, pos: [-0.99, 0, 0.2] })), [0, 0.45, -0.15]);
  // 20 : coupe-batterie dans l'ouverture du flanc droit ; 22 : équerre de l'arrêt d'urgence du flanc gauche
  p(20, grp(bte(-0.79, 0.775, 0.66, -0.64, 0.95, 0.664, 'zinc', 0.001), bte(-0.75, 0.82, 0.664, -0.68, 0.9, 0.692, 'plastic', 0.004), S.lathe([[0, 0], [0.018, 0], [0.018, 0.008], [0.008, 0.01], [0.008, 0.018], [0, 0.018]], M('red'), { axis: 'z', seg: 28, pos: [-0.715, 0.86, 0.692] }), bte(-0.722, 0.835, 0.702, -0.708, 0.885, 0.712, 'red', 0.003)), [0, 0, 0.55]);
  p(22, grp(bte(-1.06, 1.02, -ZM + 0.105, -0.91, 1.17, -ZM + 0.109, 'rouge', 0.001), bte(-1.06, 1.02, -ZM + 0.006, -1.056, 1.05, -ZM + 0.109, 'rouge', 0.001), bte(-0.914, 1.02, -ZM + 0.006, -0.91, 1.05, -ZM + 0.109, 'rouge', 0.001)), [0, 0, -0.5]);
  // 32 : socle à passages de fourches sous le refroidisseur ; 33 : tôle rabattue de la plateforme ; 34 : bavette avant
  p(32, grp(tole('xy', rect(XC0 + 0.02, 0.722, XC1, 0.8, 0.003), ZM - 0.004, 0.006, 'galva', [rect(-1.57, 0.742, -1.44, 0.782, 0.006), rect(-1.17, 0.742, -1.04, 0.782, 0.006), [-1.305, 0.762, 0.009]]), bte(XC0 + 0.02, 0.722, ZC + 0.002, XC0 + 0.026, 0.8, ZM - 0.004, 'rouge', 0.001), bte(XC0 - 0.005, 0.7225, ZC + 0.002, XC0 + 0.03, 0.728, ZM, 'rouge', 0.001), cyl(0.02, 0.006, 'zinc', 'x', [XC0 + 0.018, 0.762, 0.38])), [-0.3, 0, 0.3]);
  p(33, grp(tole('xy', conge([[XM0 + 0.004, 0.7205], [XM0 + 0.16, 0.7205], [XM0 + 0.16, 0.7245], [XM0 + 0.008, 0.7245], [XM0 + 0.008, 0.798], [XM0 + 0.004, 0.798]], 0), (ZC - 0.7) / 2, 0.76)), [-0.2, 0.2, 0]);
  p(34, grp(bte(1.186, 0.7205, -0.3, 1.26, 0.7265, 0.3, 'rouge', 0.002), bte(1.254, 0.66, -0.3, 1.26, 0.7265, 0.3, 'rouge', 0.002)), [0.3, 0.1, 0]);

  // --- cassette, ses huit guides, et la charge
  const gc = grp(S.box(0.2, 0.0127, 0.062, M('rouge')).translateY(0.0064), ...[-1, 1].map((s) => bte(s * 0.044 - 0.005, 0.012, -0.024, s * 0.044 + 0.005, 0.15, 0.03, 'rouge', 0.002)), bte(-0.049, 0.012, -0.03, 0.049, 0.15, -0.021, 'rouge', 0.002), boulons([[-0.08, 0.0127, 0], [0.08, 0.0127, 0]], 0.0127, 0.02, 'y', 'darkSteel'));
  serie(api, 23, fus(gc), [[0.003, 0.72, 0.783], [1.055, 0.72, 0.783]].concat([[0.003, 0.72, -0.783], [1.055, 0.72, -0.783]]).map((q) => [q, q[2] > 0 ? [0, 0, 0] : [0, Math.PI, 0]]), (q) => [0, 0.05, Math.sign(q[2]) * 0.3]);
  const gb = grp(bte(0, 0, -0.045, 0.012, 0.13, 0.045, 'rouge', 0.003), bte(-0.055, 0, -0.045, 0.012, 0.011, 0.045, 'rouge', 0.003), tole('xy', [[0.002, 0.01], [-0.045, 0.01], [0.002, 0.1]], 0, 0.009), boulons([[-0.036, 0.011, -0.028], [-0.036, 0.011, 0.028]], 0.0127, 0.02, 'y', 'darkSteel'));
  serie(api, 24, fus(gb), [[[-0.29, 0.72, 0.55], [0, 0, 0]], [[-0.29, 0.72, -0.55], [0, 0, 0]], [[1.125, 0.72, 0.42], [0, Math.PI / 2, 0]], [[1.125, 0.72, -0.42], [0, -Math.PI / 2, 0]]], (q) => [q[0] < 0 ? -0.05 : 0.2, 0.05, 0]);
  api.part(26, api.sub('P11'), [0, 0.75, 0]);
  charge().forEach(({ o, e }, i) => api.part('T', o, [e[0], e[1] + 0.75, e[2]], { noLabel: i > 0 }));

  // --- flèche, supports, manipulateur ; chemin de boyaux de la flèche
  api.part(30, api.sub('P13'), [0.25, -0.25, 0]);
  api.part(29, api.sub('P12'), [0.75, 0, 0]);
  api.part(35, api.sub('P14'), [0.35, 0.75, 0.1]);
  const ch = [], pas = 0.05, yb = 0.335, rc = 0.075, zt = -0.235, hb = 2 * rc;
  const mail = fus(...[-1, 1].map((s) => tole('xy', conge([[-0.031, -0.018], [0.031, -0.018], [0.031, 0.018], [-0.031, 0.018]], 0.014), s * 0.045, 0.006, 'plastic', [[-0.02, 0, 0.004], [0.02, 0, 0.004]])), bte(-0.012, 0.012, -0.045, 0.012, 0.017, 0.045, 'plastic'), bte(-0.012, -0.017, -0.045, 0.012, -0.012, 0.045, 'plastic'));
  const L1 = 1.35, L2 = 0.75, arc = Math.PI * rc, tot = L1 + arc + L2;
  for (let d = pas / 2; d < tot; d += pas) { const m = mail.clone(); if (d < L1) m.position.set(-1.05 + d + 0.0, yb, zt); else if (d < L1 + arc) { const a = -Math.PI / 2 + (d - L1) / rc; m.position.set(-1.05 + L1 + Math.cos(a) * rc, yb + rc + Math.sin(a) * rc, zt); m.rotation.z = a + Math.PI / 2; } else m.position.set(-1.05 + L1 - (d - L1 - arc), yb + hb, zt); ch.push(m); }
  p(28, grp(ch, bte(-1.1, 0.283, zt - 0.055, 0.32, 0.31, zt - 0.05, N), bte(-1.1, 0.283, zt + 0.05, 0.32, 0.31, zt + 0.055, N), bte(-1.1, 0.283, zt - 0.055, 0.32, 0.287, zt + 0.055, N), bte(-0.47, yb + hb - 0.03, zt - 0.05, -0.4, yb + hb + 0.03, ZG - 0.08, N, 0.003)), [0, -0.35, -0.55]);

  // --- cloison des coupleurs, crochets du faisceau, gaine, sangles, barre du treuil
  // 19 : cloison des coupleurs, tôle inclinée entre le module et la cassette, boulonnée au module et appuyée sur un gousset
  const cl = grp(tole('xy', rect(-0.064, -0.082, 0.064, 0.064, 0.008), 0, 0.0095, 'rouge', [CLOISON.P, CLOISON.T, CLOISON.L].map(([a, b], i) => [a, -b, i < 2 ? 0.0185 : 0.0125])));
  cl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(CLOISON.e1, CLOISON.e2.clone().negate(), CLOISON.n.clone().negate())); cl.position.copy(CLOISON.c);
  p(19, grp(cl, tole('zy', [[-0.745, 0.7205], [-0.64, 0.7205], [-0.69, 0.862], [-0.745, 0.841]], -0.268, 0.006), tole('zy', [[-0.745, 0.72], [-0.685, 0.72], [-0.685, 0.8], [-0.745, 0.8]], -0.397, 0.006)), [0, 0, -0.42]);
  p(13, grp(...CROCHETS.map(([x, y]) => grp(tole('zy', conge([[-0.752, y - 0.02], [-0.752, y - 0.12], [-0.74, y - 0.12], [-0.74, y], [-0.752, y]], 0), x, 0.05), bte(x - 0.016, y - 0.012, -0.962, x + 0.016, y, -0.74, 'rouge', 0.002), bte(x - 0.016, y - 0.012, -0.97, x + 0.016, y + 0.11, -0.962, 'rouge', 0.002), boulons([[x, y - 0.095, -0.752]], 0.0095, 0.02, '-z')))), [0, 0.2, -0.45]);
  { // manchon du faisceau, resserré sur les trois boyaux par un ruban à ses deux bouts
    const m = manchon(), ruban = (a, b) => { const g = grp(S.lathe([[RM * 0.98, -0.022], [RM + 0.002, -0.021], [RM + 0.002, 0.006], [0.0315, 0.02], [0.0285, 0.036], [0, 0.036]], M('hose'), { seg: 24 })); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), a.clone().sub(b).normalize()); g.position.copy(a); return g; };
    p(25, grp(gaine(m, RM, 0.085, 'gaineManchon'), ruban(m[0], m[3]), ruban(m.at(-1), m.at(-4))), [0, 0, -0.8]);
  }
  // courtes sangles autoagrippantes autour des paquets de boyaux nus, puis du faisceau du bras et des trois descentes
  const sangle = (l, h) => { const e = 0.003, R = Math.min(l, h) * 0.32; return tole('zy', rect(-l / 2 - e, -h / 2 - e, l / 2 + e, h / 2 + e, R + e), 0, 0.022, 'courroie', [rect(-l / 2, -h / 2, l / 2, h / 2, R)]); };
  for (const [i, t, l, h] of [[6.75, 1, 0.096, 0.073], [9.5, 1, 0.096, 0.073], [11.3, 1, 0.096, 0.073]]) { const q = passage(i, t); p(4, at(grp(sangle(l, h)), q.p, [0, 0, q.a]), [0, -0.1, -0.75]); }
  for (const [i, t, l, h] of [[1.1, 1.5, 0.096, 0.104], [2, 1.5, 0.096, 0.104], [2.9, 1.5, 0.096, 0.104]]) { const q = passage(i, t); p(3, at(grp(sangle(l, h)), q.p, [0, 0, q.a]), [0, 0.1, -0.75]); }
  for (const s of [1, -1]) { const g = grp(at(grp(S.shell(0.0285, 0.0252, 0.022, M('courroie'), { axis: 'y', seg: 24 })), [1.279, YB - 0.41, ZG + s * 0.078], [0, 0, -0.35])); p(3, tourner(g), [0, 0.2, 0.3]); }
  { const q = passage(8.1, 1); p(3, at(grp(sangle(0.096, 0.073)), q.p, [0, 0, q.a]), [0, -0.1, -0.75]); }
  for (const z of [-0.64, -0.515, -0.39]) p(4, at(grp(sangle(0.082, 0.021)), [-1.3, 0.81, z]), [-0.3, 0.2, 0]);   // câbles du panneau d'alimentation, sur la tablette
  // barre du treuil à sangle, rangée sur le bord droit du plateau devant le module
  p(2, grp(barre([0.2, 0.735, 0.725], [0.9, 0.735, 0.725], 0.0125, 'zinc'), S.lathe([[0, 0], [0.0095, 0], [0.0095, 0.05], [0, 0.05]], M('zinc'), { axis: 'x', pos: [0.9, 0.735, 0.725] }), ...[0.32, 0.8].map((x) => bte(x - 0.012, 0.72, 0.707, x + 0.012, 0.752, 0.743, 'zinc', 0.003))), [0, 0.05, 0.45]);

  { const t = fus(...circuits(true).translation.map((x) => x.objet)); t.userData.lot = 'translation'; api.add(t); }   // chenilles et stabilisateurs : sans repère au manuel
  api.part('H', api.sub('P25', { monte: true }), [0, 0.15, -0.3], { labelAt: [0.58, 0.85, -0.85] });
  api.part('E', api.sub('P28', { monte: true }), [-0.1, 0.35, 0.1], { labelAt: [-1.5, 1.4, -0.5] });
  return { view: { dir: [1.05, 0.55, 1.15] } };
};

export default { P01, P02, P03, P04, P05, P06, P07, P08, P09, P10, P11, P12, P13, P14, P15, P16, P17, P18, P19, P22, P23, P24, P25, P26, P27, P28 };
export const refonte = {
  date: '2026-12-22',
  sources: 'photos de la machine (vues de côté, de face, arrière et détails), nomenclature du manuel de pièces DA201, fiche publique du Hiab T-CLX 018',
  usure: { vue: 'P01', options: { neuve: true, solY: 0, poussiere: 0.25 } },
};
