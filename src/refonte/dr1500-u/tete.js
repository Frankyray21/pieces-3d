// Tête de rotation XBH 091 (p. 12-13) et kit d'adaptateur, transmission et moteur (p. 11). Repère : X de la machine,
// origine en Y et Z sur l'axe des tiges ; l'ensemble se pose donc à [0, AXE, 0]. Chaîne triple de 1 po de pas, 46
// mailles, 12 et 24 dents (écrits) ; roulements 6224, 3222 et 6213 aux cotes normalisées ; le reste est mesuré.
import { S, THREE, PO, MAT, arrondi, rect, cercle, oblong, tole, pave, fusion, visCreuse, visPression, boulon, copie, cylE, coude, chaine, autour, pignon, lettres, loft, ecrou } from './_outils.js';
import { TETE, ARBRE2, MANDRIN_X, AXE, TABLE } from './cotes.js';

const { at, group } = S;
const R = 'red', ACIER = MAT.acierDoux;
const { x0, x1, bas, haut, z0, z1 } = TETE;
const [Y2, Z2] = [ARBRE2.y, ARBRE2.z];
const XC = (x0 + x1) / 2;
/** Tour d'axe X : profil fermé [rayon, x], axe passant par (y, z). */
const tx = (pts, m, y = 0, z = 0, seg = 64) => { const q = pts[0][0] > 0 ? [...pts, pts[0]] : pts; return at(S.lathe(q, m, { axis: 'x', seg }), [0, y, z]); };
const rond = (n, r, ph = 0) => Array.from({ length: n }, (_, i) => { const a = ph + (i / n) * 2 * Math.PI; return [Math.sin(a) * r, Math.cos(a) * r, a]; });
const anneau = (a, b, r1, r0, m, y = 0, z = 0, seg = 56) => tx([[r0, a], [r1, a], [r1, b], [r0, b]], m, y, z, seg);
/** Pièce d'axe Y tournée vers +X (tête vers l'avant) ou −X. */
const vers = (o, s, p) => at(group(o), p, [0, 0, s > 0 ? -Math.PI / 2 : Math.PI / 2]);
const PIV = { z: 0.232, y: TABLE.y1 + 0.042 - AXE };

function carter() {
  const g = [], t = 0.02;
  // Tunnel sous le carter au droit des oreilles de la table : passage de l'axe de pivot (supposé, voir RELEVE.md).
  const tun = [[0.268, bas], [0.268, PIV.y + 0.034, 0.02], [0.196, PIV.y + 0.034, 0.02], [0.196, bas]];
  const face = arrondi([[z0, bas], [z0, haut - 0.012], [z1, haut - 0.012], [z1, bas], ...tun], 0, 5);
  g.push(tole(face, t, R, { plan: 'zy', c: x1 - t / 2, holes: [[0, 0, 0.128], [Z2, Y2, 0.074]] }));
  g.push(tole(face, t, R, { plan: 'zy', c: x0 + t / 2, holes: [[0, 0, 0.128], [Z2, Y2, 0.066], [0.185, 0.095, 0.03]] }));
  g.push(pave(x0 + t, x1 - t, bas, haut - 0.012, z0, z0 + 0.016, R), pave(x0 + t, x1 - t, bas, haut - 0.012, z1 - 0.016, z1, R));
  g.push(pave(x0 + t, x1 - t, bas, bas + 0.014, z0, 0.196, R), pave(x0 + t, x1 - t, bas, bas + 0.014, 0.268, z1, R), pave(x0 + t, x1 - t, PIV.y + 0.032, PIV.y + 0.042, 0.19, 0.274, R));
  // Tube de l'axe de pivot, entre les deux oreilles de la table.
  g.push(cylE([XC - 0.062, PIV.y, PIV.z], [XC + 0.062, PIV.y, PIV.z], 0.026, R, 28), pave(XC - 0.055, XC + 0.055, PIV.y, PIV.y + 0.034, PIV.z - 0.013, PIV.z + 0.013, R));
  // Montants d'angle du petit côté, creux vertical entre les deux.
  for (const x of [x0 + 0.012, x1 - 0.012]) g.push(pave(x - 0.012, x + 0.012, bas, haut - 0.012, z0 - 0.007, z0, R));
  // Patte à deux encoches prise par les boulons à œil.
  const pat = arrondi([[x0 + 0.012, z0 + 0.002], [x0 + 0.012, z0 - 0.046, 0.008], [-0.818, z0 - 0.046, 0.004], [-0.8145, z0 - 0.024, 0.008], [-0.7955, z0 - 0.024, 0.008], [-0.792, z0 - 0.046, 0.004], [-0.678, z0 - 0.046, 0.004], [-0.6745, z0 - 0.024, 0.008], [-0.6555, z0 - 0.024, 0.008], [-0.652, z0 - 0.046, 0.004], [x1 - 0.004, z0 - 0.046, 0.006], [x1 - 0.004, z0 + 0.002]], 0, 5);
  g.push(tole(pat, 0.018, R, { plan: 'xz', c: TABLE.y1 + 0.0605 - AXE }));
  g.push(S.weld([[x0 + 0.02, TABLE.y1 + 0.07 - AXE, z0 - 0.001], [x1 - 0.01, TABLE.y1 + 0.07 - AXE, z0 - 0.001]], 0.006, MAT.cordon));
  // Poignée en fer rond, soudée aux deux montants.
  const yh = 0.108, zh = z0 - 0.006;
  g.push(S.tube([[x1 - 0.013, yh, zh + 0.004], [x1 - 0.013, yh, zh - 0.026], [x1 - 0.03, yh, zh - 0.047], [XC, yh, zh - 0.052], [x0 + 0.03, yh, zh - 0.047], [x0 + 0.013, yh, zh - 0.026], [x0 + 0.013, yh, zh + 0.004]], 0.0095, R, { seg: 36 }));
  for (const x of [x0 + 0.013, x1 - 0.013]) g.push(S.weldRing(0.0098, 0.0045, MAT.cordon, { axis: 'z', pos: [x, yh, zh - 0.001] }));
  for (const z of [z0 + 0.001, z1 - 0.001]) g.push(S.weld([[x1 - t, bas + 0.02, z], [x1 - t, haut - 0.02, z]], 0.005, MAT.cordon), S.weld([[x0 + t, bas + 0.02, z], [x0 + t, haut - 0.02, z]], 0.005, MAT.cordon));
  return fusion(...g);
}
const COUV = [[x1 - 0.012, z0 + 0.012], [XC, z0 + 0.012], [x0 + 0.012, z0 + 0.012], [x1 - 0.012, z1 - 0.012], [XC, z1 - 0.012], [x0 + 0.012, z1 - 0.012], ...[-0.03, 0.155, 0.34].flatMap((z) => [[x1 - 0.012, z], [x0 + 0.012, z]])];
function couvercle() {
  const g = [tole(rect(x0 - 0.002, z0 - 0.002, x1 + 0.002, z1 + 0.002, 0.004), 0.0095, R, { plan: 'xz', c: haut - 0.0073, holes: COUV.map(([x, z]) => [x, z, 0.0053]) })];
  // Ovale du fabricant (deux anneaux et lettres en relief), reniflard rond à grille.
  const ov = (a, b) => Array.from({ length: 64 }, (_, i) => [XC + Math.cos((i / 64) * 2 * Math.PI) * b, 0.155 + Math.sin((i / 64) * 2 * Math.PI) * a]);
  g.push(tole(ov(0.125, 0.066), 0.0016, R, { plan: 'xz', c: haut - 0.0018, holes: [ov(0.121, 0.062)] }), tole(ov(0.093, 0.047), 0.0016, R, { plan: 'xz', c: haut - 0.0018, holes: [ov(0.0895, 0.0435)] }));
  const l = lettres('XBH', 0.046, { w: 0.036, e: 0.009, t: 0.002, material: R, jeu: 0.018 });
  g.push(at(l, [XC, haut - 0.0016, 0.155], [-Math.PI / 2, 0, -Math.PI / 2]));
  g.push(at(S.ring(0.021, 0.016, 0.004, 'darkSteel', { seg: 28 }), [XC, haut - 0.001, -0.075]), at(S.cyl(0.0165, 0.002, 'black', { seg: 28 }), [XC, haut - 0.002, -0.075]));
  for (const r of [0.004, 0.008, 0.012]) g.push(at(S.torus(r, 0.0007, 'darkSteel'), [XC, haut - 0.0008, -0.075]));
  return fusion(...g);
}
export function P012(api) {
  const e = (ref, o, d, opt) => api.part(ref, o, d, opt);
  const serie = (ref, o, pts, d, quel = 0) => pts.forEach((p, i) => e(ref, typeof o === 'function' ? o(p, i) : copie(o, p), d, { noLabel: i !== quel }));
  e(1, carter(), [0, 0, 0], { labelAt: [x1, bas + 0.02, z0 + 0.01] });
  e(18, couvercle(), [0, 0.42, 0], { labelAt: [XC, haut, 0.42] });
  serie(31, boulon(3 / 8 * PO, PO), COUV.map(([x, z]) => [x, haut - 0.0025, z]), [0, 0.52, 0], 3);

  // ---- broche et son avant (vers le trou)
  const rb = 0.0445;
  e(9, fusion(tx([[rb, -1.012], [0.050, -1.012], ...S.thread(0.0538, -1.008, -0.895, { pitch: 0.0085, maxTurns: 14 }), [0.0552, -0.893], [0.0552, -0.78], [0.0615, -0.778], [0.0615, -0.70], [0.0602, -0.698], [0.0602, -0.60], ...S.thread(0.0585, -0.597, -0.528, { pitch: 0.0055, maxTurns: 13 }), [0.055, -0.524], [rb, -0.524]], 'steel')), [0, 0, -0.9], { labelAt: [-0.72, 0.05, 0] });
  e(6, fusion(tx([[0.0905, -0.645], [0.1078, -0.645], [0.1078, -0.692], [0.1275, -0.692], [0.1275, x1], [0.1735, x1], [0.1735, x1 + 0.018], [0.171, x1 + 0.0205], [0.137, x1 + 0.0205], [0.133, x1 + 0.0235], [0.124, x1 + 0.024], [0.112, x1 + 0.047], [0.109, x1 + 0.049], [0.0905, x1 + 0.049]], R), ...rond(3, 0.119, 0.5).map(([y, z]) => vers(S.cyl(0.0068, 0.002, 'black', { seg: 14 }), 1, [x1 + 0.036, y, z]))), [0.34, 0, 0], { labelAt: [x1 + 0.02, -0.13, -0.1] });
  const v27 = boulon(0.5 * PO, 2.25 * PO);
  serie(27, ([y, z]) => vers(v27.clone(), 1, [x1 + 0.0205, y, z]), rond(10, 0.1565, 0.2), [0.5, 0, 0], 6);
  const roul = (ro, ri, w, x, y = 0, z = 0) => at(fusion(S.bearing(ro, ri, w, 'steel', { axis: 'x' })), [x, y, z]);
  e(3, roul(0.1075, 0.0602, 0.04, -0.668), [0.22, 0, 0]);
  const sp = (a, r1, r0) => fusion(anneau(a, a + 0.0125, r1, r0 + 0.007, 'rubber'), tx([[r0, a + 0.004], [r0 + 0.004, a + 0.001], [r0 + 0.008, a + 0.003], [r0 + 0.008, a + 0.009], [r0 + 0.001, a + 0.008]], 'rubber'));
  e(4, sp(-0.636, 0.0903, 0.0685), [0.44, 0, 0]); e(4, sp(-0.6, 0.0903, 0.0685), [0.62, 0, 0], { noLabel: true });
  e(11, fusion(tx([[0.0605, -0.647], [0.067, -0.647], [0.0685, -0.645], [0.0685, -0.583], [0.0605, -0.583]], 'chrome')), [0.72, 0, 0]);
  // 24 modifié : disque à douze crans qui sert au compte-tours (note rouge de la page).
  const cr = [];
  for (let i = 0; i < 12; i++) { const a = (i / 12) * 2 * Math.PI, d = 0.13; for (const [q, r] of [[-d, 0.0885], [-d * 0.8, 0.0775], [d * 0.8, 0.0775], [d, 0.0885], [d + 0.13, 0.0885]]) cr.push([Math.sin(a + q) * r, Math.cos(a + q) * r]); }
  e(24, fusion(tole(cr, 0.0095, 'zinc', { plan: 'zy', c: -0.578, holes: [[0, 0, 0.061]] })), [0.82, 0, 0]);
  const t29 = rond(9, 0.072).map(([y, z]) => [z, y, 0.0095]);
  e(23, fusion(tole(cercle(0, 0, 0.0845, 64), 0.03, ACIER, { plan: 'zy', c: -0.5575, holes: [[0, 0, 0.0588], ...t29] }), ...rond(3, 0.0843, 0.8).map(([y, z, a]) => at(S.box(0.03, 0.003, 0.011, 'black'), [-0.5575, y, z], [-a + Math.PI / 2, 0, 0]))), [0.93, 0, 0], { labelAt: [-0.5575, 0.084, 0] });
  t29.forEach(([z, y], i) => e(29, vers(visPression(0.75 * PO, PO), 1, [-0.5435, y, z]), [1.02, 0, 0], { noLabel: i > 0 }));
  e(22, fusion(tx([[0.0588, -0.5415], [0.0745, -0.5415], [0.0755, -0.54], [0.0755, -0.5245], [0.0745, -0.523], [0.0588, -0.523]], ACIER), ...rond(3, 0.0675, 0.45).map(([y, z]) => vers(S.cyl(0.0068, 0.0015, 'black', { seg: 14 }), 1, [-0.5228, y, z]))), [1.1, 0, 0]);
  const v30 = visCreuse(5 / 16 * PO, 1.5 * PO);
  e(26, fusion(tx([[0.036, -0.553], [0.0443, -0.553], [0.0443, -0.5255], [0.05, -0.523], [0.05, -0.518], [0.036, -0.515]], 'steel')), [1.18, 0, 0]);
  e(25, fusion(tx([[0.0385, -0.5225], [0.0675, -0.5225], [0.0675, -0.506], [0.065, -0.503], [0.045, -0.503], [0.0385, -0.509]], ACIER)), [1.27, 0, 0]);
  rond(3, 0.0675, 0.45).forEach(([y, z], i) => e(30, vers(v30.clone(), 1, [-0.531, y, z]), [1.12, 0, 0], { noLabel: true || i }));
  rond(3, 0.0575, 1.3).forEach(([y, z], i) => e(30, vers(v30.clone(), 1, [-0.5108, y, z]), [1.36, 0, 0], { noLabel: i > 0 }));

  // ---- arrière : palier, couvercle, manchon, entretoise du mandrin
  e(7, fusion(tx([[0.1003, -0.777], [0.1275, -0.777], [0.1275, x0], [0.1755, x0], [0.1755, x0 - 0.0165], [0.1003, x0 - 0.0165]], R)), [-0.28, 0, 0], { labelAt: [x0, 0.16, 0] });
  e(5, at(fusion(S.bearing(0.1, 0.0553, 0.0698, 'steel', { axis: 'x' }), anneau(-0.036, 0.036, 0.083, 0.072, MAT.bronze)), [-0.8135, 0, 0]), [-0.16, 0, 0]);
  e(8, fusion(tx([[0.092, x0 - 0.0165], [0.1755, x0 - 0.0165], [0.1755, MANDRIN_X + 0.001], [0.092, MANDRIN_X + 0.001]], R), tx([[0.0775, -0.872], [0.092, -0.872], [0.092, -0.852], [0.0775, -0.852]], R)), [-0.42, 0, 0], { labelAt: [MANDRIN_X, 0.16, 0] });
  e(2, sp(-0.866, 0.0773, 0.0618), [-0.34, 0, 0]); e(2, sp(-0.882, 0.0773, 0.0618), [-0.5, 0, 0], { noLabel: true });
  e(12, fusion(tx([[0.0555, -0.885], [0.0615, -0.885], [0.0618, -0.883], [0.0618, -0.85], [0.0555, -0.85]], 'chrome')), [-0.62, 0, 0]);
  e(37, fusion(anneau(-0.896, -0.8855, 0.0625, 0.0555, 'steel')), [-0.7, 0, 0]);
  const tr = fusion(S.torus(0.0565, 0.0018, 'rubber', { axis: 'x' }));
  e(42, copie(tr, [-0.842, 0, 0]), [0, 0, -0.72]); e(42, copie(at(fusion(S.torus(0.061, 0.0018, 'rubber', { axis: 'x' })), [0, 0, 0]), [-0.655, 0, 0]), [0, 0, -0.78], { noLabel: true });

  // ---- chaîne et pignons
  const ec = 1.153 * PO, rp = PO / 2 / Math.sin(Math.PI / 24), rm = PO / 2 / Math.sin(Math.PI / 12);
  const roue = (n, m, trou) => { const d = pignon(n, PO, 0.0145, m, { trou }); return [-1, 0, 1].map((k) => at(d.clone(), [k * ec, 0, 0], [0, Math.PI / 2, 0])); };
  e(10, at(fusion(...roue(24, 'darkSteel', 0.068), anneau(-0.048, 0.048, 0.081, 0.0618, 'darkSteel')), [XC, 0, 0]), [0, 0.1, -0.52]);
  const cle = fusion(tole(oblong([-0.031, 0], [0.031, 0], 0.0095), 0.0125, 'steel', { plan: 'xz' }));
  e(39, copie(cle, [XC, 0.0625, 0]), [0, 0.12, -0.75]); e(39, copie(cle, [XC, -0.0625, 0]), [0, -0.12, -0.75], { noLabel: true });
  // Trajet dans le plan (−z, y), tourné ensuite vers l'axe X.
  const traj = autour([0, 0], rp, [-Z2, Y2], rm);
  e(19, at(chaine(traj, PO, { rangs: 3, ecart: ec }), [XC, 0, 0], [0, Math.PI / 2, 0]), [0, 0.3, 0], { labelAt: [0, 0.1, 0] });
  e(41, at(fusion(...roue(12, 'steel', 0), tx([[0, -0.108], [0.021, -0.108], [0.0225, -0.106], [0.0225, -0.085], [0.0324, -0.085], [0.0324, -0.055], [0.038, -0.055], [0.038, 0.055], [0.0324, 0.055], [0.0324, 0.084], [0.018, 0.084], [0.018, 0.1], [0, 0.1]], 'steel'), at(S.gear(0.019, 0.0222, 13, 0.03, 'steel', { axis: 'x' }), [-0.118, 0, 0])), [XC, Y2, Z2]), [0, 0.06, 0.42]);
  e(13, roul(0.06, 0.0325, 0.023, -0.6515, Y2, Z2), [0.22, 0, 0]); e(13, roul(0.06, 0.0325, 0.023, -0.812, Y2, Z2), [-0.18, 0, 0], { noLabel: true });

  // ---- couvercle de pompe, pompe de circulation et filtre (face avant, bout +Z)
  e(14, fusion(tx([[0.034, -0.64], [0.0735, -0.64], [0.0735, x1], [0.102, x1], [0.102, x1 + 0.013], [0.1, x1 + 0.015], [0.078, x1 + 0.015], [0.074, x1 + 0.0225], [0.034, x1 + 0.0225]], R, Y2, Z2)), [0.3, 0, 0], { labelAt: [x1 + 0.02, Y2 + 0.08, Z2] });
  rond(6, 0.0885, 0.3).forEach(([y, z], i) => e(32, vers(boulon(3 / 8 * PO, 1.5 * PO), 1, [x1 + 0.015, Y2 + y, Z2 + z]), [0.42, 0, 0], { noLabel: i !== 1 }));
  rond(4, 0.063, 0.25).forEach(([y, z], i) => e(33, vers(visPression(3 / 8 * PO, 3 / 8 * PO), 1, [x1 + 0.0232, Y2 + y, Z2 + z]), [0.36, 0, 0], { noLabel: i > 0 }));
  const xp = x1 + 0.0225, F = MAT.fonteGrise;
  const pompe = [pave(xp, xp + 0.016, Y2 - 0.036, Y2 + 0.036, Z2 - 0.046, Z2 + 0.046, F, 0.003)];
  const huit = [...cercle(0, 0.019, 0.036, 20, 0).slice(0, 11), ...cercle(0, -0.019, 0.036, 20, Math.PI).slice(0, 11)];
  pompe.push(at(group(tole(huit, 0.05, F, { plan: 'zy' })), [xp + 0.041, Y2, Z2], [Math.PI / 2, 0, 0]), at(group(tole(huit.map(([a, b]) => [a * 1.06, b * 1.05]), 0.022, F, { plan: 'zy' })), [xp + 0.078, Y2, Z2], [Math.PI / 2, 0, 0]));
  for (const s of [-1, 1]) for (const q of [-1, 1]) pompe.push(vers(visCreuse(0.0063, 0.02), 1, [xp + 0.089, Y2 + s * 0.026, Z2 + q * 0.04]));
  for (const s of [-1, 1]) pompe.push(at(S.cyl(0.0155, 0.014, F, { axis: 'x', seg: 24 }), [xp + 0.094, Y2, Z2 + s * 0.021]), at(S.ring(0.0145, 0.0095, 0.004, 'steel', { axis: 'x', seg: 24 }), [xp + 0.1025, Y2, Z2 + s * 0.021]), at(S.cyl(0.0095, 0.003, 'black', { axis: 'x', seg: 18 }), [xp + 0.1015, Y2, Z2 + s * 0.021]));
  e(44, fusion(...pompe), [0.55, -0.04, 0], { labelAt: [xp + 0.09, Y2, Z2] });
  for (const [s, q] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) e(35, vers(boulon(5 / 16 * PO, 0.75 * PO), 1, [xp + 0.016, Y2 + s * 0.029, Z2 + q * 0.039]), [0.68, -0.02, 0], { noLabel: !(s < 0 && q < 0) });
  const xf = x1 + 0.062, yf = 0.125, zf = z1 - 0.045;
  e(20, fusion(S.box(0.062, 0.056, 0.062, 'black', { r: 0.012, pos: [xf, yf, zf] }), S.box(0.04, 0.04, 0.045, 'black', { r: 0.004, pos: [xf - 0.043, yf, zf] }),
    at(S.cyl(0.022, 0.016, 'black', { axis: 'x', seg: 28 }), [xf + 0.036, yf, zf]), at(S.cyl(0.022, 0.014, 'black', { axis: 'z', seg: 28 }), [xf, yf, zf + 0.036]), at(S.cyl(0.018, 0.014, 'black', { axis: 'z', seg: 28 }), [xf, yf, zf - 0.036]),
    at(S.cyl(0.013, 0.012, 'zinc', { axis: 'x', seg: 6 }), [xf + 0.048, yf, zf]), at(S.cyl(0.012, 0.018, 'black', { seg: 20 }), [xf, yf + 0.034, zf]), at(S.cyl(0.0085, 0.006, 'red', { seg: 16 }), [xf, yf + 0.046, zf]),
    S.lathe([[0.0275, -0.03], [0.0275, -0.036], [0.025, -0.04], [0.025, -0.122], [0.018, -0.132], [0.012, -0.134], [0.012, -0.142], [0, -0.142]], 'black', { seg: 36, pos: [xf, yf, zf] })), [0.42, 0.16, 0], { labelAt: [xf, yf + 0.02, zf + 0.03] });
  e(21, at(fusion(S.cyl(0.0195, 0.082, 'white', { seg: 30 }), S.cyl(0.0205, 0.006, 'black', { seg: 30, pos: [0, 0.042, 0] }), S.cyl(0.0205, 0.006, 'black', { seg: 30, pos: [0, -0.042, 0] })), [xf, yf - 0.078, zf]), [0.42, -0.1, 0.1]);
  for (const s of [-1, 1]) e(36, vers(boulon(0.25 * PO, 2.5 * PO), 1, [xf - 0.0225, yf + 0.0145 * s, zf + 0.0255]), [0.55, 0.16, 0], { noLabel: s < 0 });
  // Pattes du refroidisseur retiré (repère 45 rayé) : restent boulonnées sur le bout +Z, où elles portent la valve 49.
  const zb = z1 + 0.0001;
  for (const x of [XC - 0.045, XC + 0.045]) {
    e(50, fusion(tole(arrondi([[zb, 0.02], [zb, 0.10], [zb + 0.006, 0.10], [zb + 0.006, 0.066, 0.004], [zb + 0.075, 0.066], [zb + 0.075, 0.06], [zb + 0.006, 0.03]], 0), 0.034, R, { plan: 'zy', c: x })), [0, 0, 0.14], { noLabel: x < XC });
    for (const y of [0.032, 0.088]) e(34, at(group(boulon(0.25 * PO, 0.75 * PO)), [x + 0.011, y, zb + 0.006], [Math.PI / 2, 0, 0]), [0, 0, 0.24], { noLabel: !(x > XC && y > 0.05) });
  }
  const zv = z1 + 0.045, yv = 0.096;
  e(49, fusion(S.box(0.13, 0.056, 0.05, 'black', { r: 0.005, pos: [XC, yv, zv] }), at(S.cyl(0.0185, 0.018, 'zinc', { axis: 'x', seg: 24 }), [XC + 0.074, yv, zv]), at(S.cyl(0.014, 0.03, 'zinc', { axis: 'x', seg: 24 }), [XC - 0.08, yv, zv]),
    S.box(0.02, 0.022, 0.012, 'zinc', { r: 0.003, pos: [XC - 0.1, yv, zv] }), S.rod([XC - 0.1, yv + 0.006, zv], [XC - 0.128, yv + 0.105, zv], 0.0045, 'zinc', 12), at(S.ball(0.0145, 'black'), [XC - 0.13, yv + 0.114, zv]),
    ...[-0.042, 0, 0.042].map((d) => at(S.ring(0.013, 0.0085, 0.006, 'zinc', { seg: 6 }), [XC + d, yv + 0.031, zv])), ...[-0.042, 0, 0.042].map((d) => at(S.cyl(0.0085, 0.002, 'black', { seg: 14 }), [XC + d, yv + 0.0295, zv]))), [0, 0.12, 0.24]);

  // ---- arrière de l'arbre menant
  e(15, fusion(tx([[0.045, -0.862], [0.0745, -0.862], [0.0745, x0], [0.0655, x0], [0.0655, -0.824], [0.045, -0.824]], ACIER, Y2, Z2)), [-0.42, 0, 0]);
  e(16, fusion(anneau(-0.85, -0.8375, 0.0448, 0.0275, 'rubber', Y2, Z2), anneau(-0.852, -0.85, 0.0448, 0.033, 'darkSteel', Y2, Z2)), [-0.34, 0, 0]);
  e(43, fusion(tx([[0, x0 - 0.009], [0.037, x0 - 0.009], [0.039, x0 - 0.007], [0.039, x0], [0.0297, x0], [0.0297, x0 + 0.018], [0, x0 + 0.018]], ACIER, 0.095, 0.185), ...[-1, 1].map((s) => vers(S.bolt(0.0063, 0.01, 'zinc'), -1, [x0 - 0.009, 0.095 + s * 0.031, 0.185]))), [-0.3, 0.06, 0]);
  e(17, at(fusion(S.torus(0.0285, 0.0018, 'rubber', { axis: 'x' })), [x0 + 0.01, 0.095, 0.185]), [-0.18, 0.06, 0]);
  // 28 : trois vis sur la cage avant, trois sur le couvercle arrière ; 38 : graisseurs.
  rond(3, 0.1565, 0.2 + Math.PI / 10).forEach(([y, z], i) => e(28, vers(visPression(0.5 * PO, PO), 1, [x1 + 0.0195, y, z]), [0.42, 0, 0], { noLabel: i > 0 }));
  rond(3, 0.0852, 0.6).forEach(([y, z]) => e(28, vers(visPression(0.5 * PO, 0.0165), -1, [-0.8722, y, z]), [-0.54, 0, 0], { noLabel: true }));
  const gr = fusion(at(S.cyl(0.0062, 0.006, 'zinc', { seg: 6 }), [0, 0.003, 0]), S.lathe([[0, 0.006], [0.0038, 0.006], [0.0033, 0.011], [0.0042, 0.0135], [0.0025, 0.017], [0, 0.017]], 'zinc', { seg: 12 }));
  e(38, vers(gr.clone(), 1, [x1 + 0.037, 0.119 * Math.cos(2.6), 0.119 * Math.sin(2.6)]), [0.42, -0.05, 0]); e(38, at(gr.clone(), [x0 - 0.024, 0.1755, 0]), [-0.42, 0.08, 0], { noLabel: true });
  // Petit côté −Z : deux bouchons carrés, thermomètre, coude de retour.
  for (const s of [-1, 1]) e(46, at(fusion(S.cyl(0.0125, 0.006, 'zinc', { axis: 'z', seg: 24 }), S.box(0.0165, 0.0165, 0.016, 'zinc', { r: 0.0015, pos: [0, 0, -0.011] })), [XC + s * 0.026, 0.0, z0 - 0.002], [0, 0, s * 0.2]), [0, 0, -0.14], { noLabel: s > 0 });
  e(48, at(fusion(S.gauge(0.027, { axis: '-z' })), [XC, -0.056, z0 - 0.008]), [0, 0, -0.16]);
  e(47, at(coude(0.0143), [XC, haut + 0.017, 0.43], [0, Math.PI / 2, 0]), [0, 0.5, 0.1]);
  const bg = fusion(S.lathe([[0.0127, -0.0111], [0.0205, -0.0111], [0.0205, -0.0085], [0.01746, -0.0085], [0.01746, 0.0111], [0.0127, 0.0111], [0.0127, -0.0111]], 'steel', { axis: 'x', seg: 28 }));
  for (const s of [-1, 1]) e(40, at(bg.clone(), [XC + s * 0.058, PIV.y, PIV.z], [0, s < 0 ? 0 : Math.PI, 0]), [s * 0.12, -0.12, 0], { noLabel: s < 0 });
  e('p11', api.sub('P011'), [-0.5, 0.1, 0.1]);
  e('p18', at(group(api.sub('P018')), [MANDRIN_X, 0, 0], [0, 0, Math.PI / 2]), [-0.95, 0, 0]);
  return { view: { dir: [0.8, 0.6, -1] } };
}
// ================================================================== p. 11 : adaptateur, transmission, moteur
/**
 * Orifices du moteur, repère de la machine : face de la bride et direction de sortie. A6VM160, code d'orifices 52 : A et B
 * à bride SAE sur deux côtés opposés (celui du dessus se voit p. 11, l'autre est donc dessous) ; D : drain du carter,
 * en face du bouchon dessiné du côté −Z.
 */
export const MOTEUR = { A: { p: [-1.515, AXE + Y2 + 0.126, Z2], d: [0, 1, 0] }, B: { p: [-1.515, AXE + Y2 - 0.126, Z2], d: [0, -1, 0] }, D: { p: [-1.3105, AXE + Y2 + 0.02, Z2 + 0.096], d: [0, 0, 1] } };
export function P011(api) {
  const g4 = [], N = 'black', y = Y2, z = Z2, pl = (q, r = 0.02) => rect(z - q, y - q, z + q, y + q, r, 5);
  // 90-148 : bride à quatre trous et corps à dessus décalé.
  const c = 0.082, xa = -0.862;
  const tr = [-1, 1].flatMap((a) => [-1, 1].map((b) => [z + a * c, y + b * c, 0.0072]));
  g4.push(tole(pl(0.102), 0.017, R, { plan: 'zy', c: xa + 0.0085 - 0.008, holes: [[z, y, 0.0748], ...tr] }));
  const co = arrondi([[z - 0.09, y - 0.078], [z + 0.09, y - 0.078], [z + 0.09, y + 0.088], [z - 0.09, y + 0.088]], 0.018);
  g4.push(tole(co, 0.075, R, { plan: 'zy', c: xa - 0.044, holes: [[z, y, 0.052]] }), tole(pl(0.102), 0.016, R, { plan: 'zy', c: xa - 0.0885, holes: [[z, y, 0.052], ...tr] }));
  api.part(4, fusion(...g4, ...tr.map(([a, b]) => vers(boulon(0.0127, 0.03), -1, [xa - 0.0085, b, a]))), [0.12, 0, 0], { labelAt: [xa - 0.04, y + 0.088, z] });
  api.part(3, at(fusion(S.gear(0.0185, 0.022, 14, 0.035, 'steel', { axis: 'x', pos: [0.045, 0, 0] }), anneau(-0.035, 0.028, 0.034, 0.0185, 'steel')), [-0.915, y, z]), [0.02, 0.17, 0]);
  // Transmission : bride avant à quatre encoches, col à dégagements, tambour, bride arrière.
  const xb = xa - 0.0965, T = 'charcoal', g2 = [];
  g2.push(tole(pl(0.1, 0.03), 0.018, T, { plan: 'zy', c: xb - 0.009, holes: [-1, 1].flatMap((a) => [-1, 1].map((b) => [z + a * c, y + b * c, 0.0085])) }));
  g2.push(tx([[0, xb + 0.006], [0.05, xb + 0.006], [0.05, xb - 0.018], [0.086, xb - 0.018], [0.086, xb - 0.055], [0.13, xb - 0.066], [0.1335, xb - 0.07], [0.1335, xb - 0.183], [0.1375, xb - 0.185], [0.1375, xb - 0.197], [0.12, xb - 0.2], [0.09, xb - 0.215], [0, xb - 0.215]], T, y, z, 72));
  g2.push(at(S.gear(0.0165, 0.0185, 14, 0.032, 'steel', { axis: 'x' }), [xb + 0.022, y, z]));
  for (const [, , a] of rond(4, 1, 0)) g2.push(at(group(pave(xb - 0.058, xb - 0.018, 0.08, 0.098, -0.03, 0.03, T, 0.004)), [0, y, z], [a, 0, 0]));
  g2.push(tole(pl(0.103, 0.022), 0.017, T, { plan: 'zy', c: xb - 0.2235 }));
  g2.push(at(S.cyl(0.0125, 0.008, 'zinc', { seg: 6 }), [xb - 0.12, y + 0.135, z]), at(S.cyl(0.0085, 0.01, 'zinc', { axis: 'z', seg: 6 }), [xb - 0.13, y - 0.02, z + 0.134]));
  for (const [dy, dz] of rond(12, 0.127, 0.13)) g2.push(vers(visCreuse(0.0079, 0.012), -1, [xb - 0.1965, y + dy, z + dz]));
  api.part(2, fusion(...g2), [-0.12, 0, 0], { labelAt: [xb - 0.12, y + 0.13, z - 0.02] });
  // Moteur AA6VM160 à plateau incliné : bride carrée, corps qui s'incline, bloc d'orifices, distributeur HD.
  const xm = xb - 0.232, g1 = [], B = 'gunmetal';
  g1.push(tole(pl(0.103, 0.024), 0.02, B, { plan: 'zy', c: xm - 0.01 }));
  for (const a of [-1, 1]) for (const b of [-1, 1]) g1.push(vers(boulon(0.0159, 0.035), -1, [xm - 0.02, y + b * c, z + a * c]));
  g1.push(at(S.gear(0.0185, 0.021, 16, 0.05, 'steel', { axis: 'x' }), [xm + 0.026, y, z]), anneau(xm, xm + 0.006, 0.076, 0.03, B, y, z), anneau(xm, xm + 0.008, 0.04, 0.021, 'rubber', y, z));
  const sect = (x, ry, rz, dy) => Array.from({ length: 28 }, (_, i) => { const a = (i / 28) * 2 * Math.PI, k = 1 / Math.pow(Math.pow(Math.abs(Math.cos(a)), 3) + Math.pow(Math.abs(Math.sin(a)), 3), 1 / 3); return [x, y + dy + Math.sin(a) * ry * k, z + Math.cos(a) * rz * k]; });
  g1.push(loft([sect(xm - 0.018, 0.08, 0.08, 0), sect(xm - 0.07, 0.084, 0.082, 0.002), sect(xm - 0.17, 0.088, 0.084, 0.01), sect(xm - 0.225, 0.092, 0.088, 0.012)], B, { lisse: 0.7 }));
  g1.push(loft([sect(xm - 0.222, 0.1, 0.095, 0.01), sect(xm - 0.236, 0.104, 0.099, 0.01), sect(xm - 0.29, 0.104, 0.099, 0.01), sect(xm - 0.33, 0.086, 0.085, 0.008), sect(xm - 0.345, 0.06, 0.062, 0.006)], B, { lisse: 0.7 }));
  for (const [dy, dz] of [[0.092, -0.075], [0.092, 0.075], [-0.072, 0.075], [-0.072, -0.075]]) g1.push(vers(visCreuse(0.0127, 0.03), 1, [xm - 0.213, y + dy, z + dz]));
  // Plages des orifices A (dessus) et B (dessous), brides SAE à quatre vis.
  const xo = MOTEUR.A.p[0];
  for (const q of [-1, 1]) {
    g1.push(S.box(0.092, 0.04, 0.084, B, { r: 0.005, pos: [xo, y + q * 0.106, z] }), at(S.cyl(0.0165, 0.002, 'black', { seg: 28 }), [xo, y + q * 0.1265, z]));
    for (const a of [-1, 1]) for (const b of [-1, 1]) g1.push(at(S.cyl(0.0055, 0.002, 'black', { seg: 12 }), [xo + a * 0.034, y + q * 0.1265, z + b * 0.03]));
  }
  // Boîtiers du distributeur à l'arrière, purge et bouchon latéral.
  g1.push(S.box(0.075, 0.095, 0.062, B, { r: 0.006, pos: [xm - 0.335, y - 0.02, z - 0.062] }), S.box(0.05, 0.05, 0.07, B, { r: 0.005, pos: [xm - 0.345, y + 0.05, z + 0.03] }), at(S.cyl(0.014, 0.014, 'zinc', { seg: 6 }), [xm - 0.335, y + 0.034, z - 0.062]), at(S.cyl(0.009, 0.014, 'zinc', { axis: 'z', seg: 6 }), [xm - 0.335, y - 0.03, z - 0.099]), at(S.cyl(0.011, 0.02, 'black', { axis: 'z', seg: 16 }), [xm - 0.29, y - 0.035, z - 0.105]));
  for (const dy of [-0.055, 0.015]) for (const dx of [-0.028, 0.028]) g1.push(at(group(visCreuse(0.0063, 0.02)), [xm - 0.335 + dx, y + dy, z - 0.093], [-Math.PI / 2, 0, 0]));
  g1.push(at(S.cyl(0.016, 0.012, B, { axis: 'z', seg: 24 }), [xm - 0.12, y - 0.01, z - 0.088]), at(S.cyl(0.011, 0.008, 'zinc', { axis: 'z', seg: 6 }), [xm - 0.12, y - 0.01, z - 0.096]));
  // Bossage du drain, du côté +Z, percé et fileté.
  const D = MOTEUR.D.p, yD = D[1] - AXE; g1.push(at(S.cyl(0.0195, 0.018, B, { axis: 'z', seg: 26 }), [D[0], yD, D[2] - 0.009]), at(S.cyl(0.0125, 0.002, 'black', { axis: 'z', seg: 20 }), [D[0], yD, D[2] + 0.0002]));
  g1.push(at(S.nameplate(0.06, 0.03, { material: 'zinc' }), [xm - 0.12, y + 0.03, z - 0.0815], [0, Math.PI, 0]));
  api.part(1, fusion(...g1), [-0.36, 0.02, 0], { labelAt: [xm - 0.12, y + 0.09, z - 0.03] });
  return { view: { dir: [0.75, 0.55, -1] } };
}
void THREE; void ecrou;
