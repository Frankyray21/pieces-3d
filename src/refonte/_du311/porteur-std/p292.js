// P292 porteur complet sur roues, dans le repère de la machine : y = 0 au sol, x = 0 au milieu des essieux, z = 0 dans l'axe.
import { S, G, T, V, PI, XE, YE, ZE, XP, ZP, XC, YC, XB, YB, REP, fondre, tole, bloc, rr, conge, bague, cylE, rosace, soud, prise, droit, boutDroit, coudeJ, boutCoude, te, boutTe, bouchonNoye, J, PF, poser, prisesDe, sousOuBoite, repere, pose, visse, lot, boulon, rond, ecr, long, ov, brideSAE, geoDe, mat, THREE, trousC } from './base.js';
import { pliage, tuyau } from '../outils.js';
import { roue, moyeu, ZV } from './roues.js';
import { chassisAv, chassisAr, aileAv, AXE_AV } from './chassis.js';
import { boite, essieu, arbre, etriers, HB, PORTS_ESSIEU, FERME, MOT } from './ligne.js';
import { COLLIERS, poseCollier, demiCollier, plaqueCollier } from './tuyaux.js';
const R = 'rougeMRI', Y1 = [0, 1, 0];
const [XA] = REP.art, [XG, YL] = REP.boite, XF = 0.517; // boîte ; frein
export const POSES = {
  frein: [XF, YL, 0], moteur: [XG - 0.06, YL + HB, 0],
  verin: (s) => { const a = REP.dirAr, b = REP.dirAv; return { p: [a[0], a[1], s * a[2]], ang: -Math.atan2(s * (b[2] - a[2]), b[0] - a[0]), course: Math.hypot(b[0] - a[0], b[2] - a[2]) - FERME }; },
  stab: (s) => [REP.stab[0], REP.stab[1], s * REP.stab[2]],
};
export function P292(api, opts = {}) {
  const e = !!opts.ensemble, { part } = api; api.prises = {};
  const un = (ref, o, ecl, k) => part(ref, o, ecl, k), L = (ref, l, f, ecl, o = {}) => lot(api, ref, l, f, ecl, { e, ...o }), fin = { fin: true };
  const eAv = [0.55, 0, 0], eAr = [-0.55, 0, 0]; // les deux châssis s'écartent autour de l'articulation
  // ---------------------------------------------------------- châssis, ailes
  un('53', chassisAv(e), eAv); un('46', chassisAr(e), eAr);
  un('51', aileAv(1, e), [0.55, 0.45, 0.25]); un('52', aileAv(-1, e), [0.55, 0.45, -0.25]);
  // ---------------------------------------------------------- essieux, roues
  un('5', T(essieu(-1, { e }), [XE, YE, 0]), [0.55, -0.5, 0]); un('6', T(essieu(1, { e, tourillon: true }), [-XE, YE, 0]), [-0.55, -0.5, 0]);
  const moy = []; let k = 0;
  for (const x of [XE, -XE]) for (const s of [1, -1]) { un('3', T(roue(e), [x, YE, s * ZE], [0, s > 0 ? 0 : PI, (k * 0.13) % 0.3]), [x > 0 ? 0.55 : -0.55, 0, s * 0.55], { noLabel: k++ > 0 }); moy.push(T(moyeu(e), [x, YE, s * ZE], [0, s > 0 ? 0 : PI, k * 0.7])); }
  api.add ? api.add(fondre(moy)) : null; // moyeux : compris dans les essieux (lignes 5 et 6), sans repère propre
  L('16', AXE_AV.map((p) => [p, [0, -1, 0]]), boulon(0.0254, 0.305, e), [0.55, -0.8, 0]);
  for (const s of [-1, 1]) un('38', fondre(tole('y', rr(XP(512) - XP(578), 0.15, 0.012, 3, (XP(512) + XP(578)) / 2, s * 0.617), 0.443, 0.0254, R, e ? [] : AXE_AV.filter((p) => p[2] * s > 0).map((p) => [p[0], p[2], 0.0135]))), [0.55, -0.68, 0], { noLabel: s > 0 });
  L('112', AXE_AV.map((p) => [[p[0], 0.6895, p[2]], Y1]), ecr(0.0254, 0.0218), [0.55, 0.3, 0]); L('113', AXE_AV.map((p) => [[p[0], 0.7115, p[2]], Y1]), ecr(0.0254, 0.0138), [0.55, 0.36, 0], fin);
  // tourillon arrière : quatre vis de 1 po × 6 po par-dessous, rondelles
  const v21 = [-XE + 0.268, -XE - 0.262].flatMap((x) => [-0.145, 0.145].map((z) => [[x, YE + 0.0845, z], [0, -1, 0]]));
  L('106', v21, rond(0.0254, 0.005, 0.85), [-0.55, -0.62, 0], fin); L('21', long(v21, 0.005), boulon(0.0254, 0.152, e), [-0.55, -0.7, 0]);
  // butoirs de l'essieu arrière et retenues
  for (const [i, s] of [[0, -1], [1, 1]]) {
    const x = -XE - 0.005, z = s * 0.43;
    un('39', T(S.box(0.082, 0.052, 0.12, 'rubber', { r: 0.008 }), [x, YE + 0.193, z]), [-0.55, -0.2, 0], { noLabel: i > 0 });
    un('40', fondre(tole('y', rr(0.2, 0.11, 0.004, 2, x, z), YE + 0.2255, 0.0127, R)), [-0.55, -0.1, 0], { noLabel: i > 0 });
  }
  const but = [-1, 1].flatMap((s) => [-0.085, 0.085].map((d) => [-XE - 0.005 + d, s * 0.43]));
  const bas98 = but.map(([x, z]) => [[x, YE + 0.219, z], [0, -1, 0]]), fr98 = [[-0.105, -1], [-0.035, -1], [-0.105, 1], [-0.035, 1]].map(([x, s]) => [[XF + x, YL - 0.079, s * 0.156], Y1]);
  L('102', bas98, rond(0.0159), [-0.55, -0.25, 0], fin); L('98', [...long(bas98, 0.0028), ...long(fr98, 0)], boulon(0.0159, 0.095, e), 0.3);
  const h98 = [...but.map(([x, z]) => [[x, YE + 0.282, z], Y1]), ...fr98.map(([p]) => [[p[0], 0.484, p[2]], [0, -1, 0]])];
  L('105', h98, rond(0.0159, 0.004, 0.85), 0.16, fin); L('111', long(h98, 0.004), ecr(0.0159), 0.22);
  // ---------------------------------------------------------- transmission
  un('7', T(boite(e), [XG, YL, 0]), [-0.55, -0.35, 0]);
  const F1 = [XE - 0.345, YE], F2 = [XF + 0.182, YL], F3 = [XF - 0.182, YL], F4 = [XG + 0.137, YL], F5 = [XG - 0.137, YL], F6 = [-XE + 0.345, YE];
  un('9', arbre(F2, F1, e, true), [0.55, -0.32, 0]); un('9', arbre(F4, F3, e, true), [0, -0.42, 0], { noLabel: true }); un('14', arbre(F6, F5, e, true), [-0.55, -0.42, 0]);
  // étriers : tournés vers la fourche qui les porte
  [[F1, 1], [F2, -1], [F3, 1], [F4, -1], [F5, 1], [F6, -1]].forEach(([p, s], i) => un('10', T(etriers(e), [p[0], p[1], 0], [0, s > 0 ? PI : 0, 0]), [p[0] > 0.4 ? 0.55 : p[0] < -0.6 ? -0.55 : 0, -0.55, 0], { noLabel: i > 0 }));
  un('43', poser(api, 'P308', POSES.frein, null, opts), [0.55, 0.3, 0]);
  const mo = poser(api, 'P310', POSES.moteur, null, opts); un('50', mo, [-0.55, 0.4, 0]);
  const mb = trousC(4, 0.113, 0, PI / 4).map(([z, y]) => [[POSES.moteur[0] - 0.026, POSES.moteur[1] + y, z], [-1, 0, 0]]);
  L('1', long(mb, 0.003), boulon(0.016, 0.055, e), [-0.9, 0.4, 0]);
  const gb = [-1, 1].flatMap((s) => [0.08, 0.042].map((y) => [[XG + 0.027, YL + y, s * 0.147], [1, 0, 0]]));
  L('107', gb, rond(0.0143, 0.003, 0.95), [-0.5, 0, 0], fin); L('95', long(gb, 0.003), boulon(0.0143, 0.114, e), [-0.4, 0, 0]);
  // anneaux de sécurité des arbres : étriers en fer plat sous les tôles, deux vis chacun
  const boucles = [[XC(708), YC(490), -1, 0.55], [XC(931), 0.5095, 1, 0.55], [XC(1238), 0.561, -1, -0.55]], b94 = [];
  boucles.forEach(([x, y, d, ex], i) => {
    const hy = d < 0 ? y : y, b = d < 0 ? [[-0.125, 0], [-0.078, 0], [-0.078, -0.165], [0.078, -0.165], [0.078, 0], [0.125, 0]] : [[-0.125, 0], [-0.078, 0], [-0.078, 0.2], [0.078, 0.2], [0.078, 0], [0.125, 0]];
    un('31', T(S.extrude(pliage(b, 0.0065, 0.016), 0.038, R), [x, hy + d * 0.0035, 0], [0, PI / 2, 0]), [ex, -0.62, 0], { noLabel: i > 0 });
    for (const z of [-0.102, 0.102]) b94.push([[x, hy + d * 0.007, z], [0, d, 0]]);
  });
  // ---------------------------------------------------------- articulation (P302, coupe E-E)
  const art = [[0.8765, 0.947, 0.813, '33', '34', 0.96], [0.429, 0.4965, 0.362, '32', '35', 0.509]], h94 = [];
  art.forEach(([ym, yh, yb, rp, rm, yt], i) => {
    const s = i ? -1 : 1, d = [0, i ? -0.3 : 0.45, 0], q = (o) => T(G(o), [XA, 0, 0]), nl = { noLabel: i > 0 };
    // axe : tête en bas sous la plaque basse, corps Ø 2 3/4, portée, filetage 1 1/2
    un(rp, q(S.lathe([[0, yb - 0.03], [0.012, yb - 0.03], [0.012, yb + 0.01], [0.012, yb - 0.0301], [0.064, yb - 0.03], [0.064, yb - 0.016], [0.0445, yb - 0.013], [0.0445, yh - 0.02], [0.033, yh - 0.018], [0.033, yh + 0.012], [0.019, yh + 0.014], [0.019, yt + 0.066], [0.017, yt + 0.068], [0, yt + 0.068]], 'steel', { seg: e ? 20 : 36 })), [0, d[1] * 1.6, 0]);
    un('17', q(T(S.nut(0.0572, 0.033, 'zinc'), [0, yt + 0.034, 0])), [0, d[1] * 2.0, 0], nl);
    un('36', q(T(S.ring(0.068, 0.0195, 0.0127, 'steel', { seg: e ? 24 : 40 }), [0, yt + 0.0085, 0])), [0, d[1] * 1.8, 0], nl);
    if (!e) for (let j = 0; j < 5; j++) un('37', q(S.ring(0.046, 0.0335, 0.0008, 'steel', { seg: 32, pos: [0, yt - 0.003 + j * 0.0009, 0] })), [0, d[1] * 1.7 + j * 0.006, 0], { noLabel: i + j > 0 });
    un(rm, q(bague(0.0472, 0.0445, yh - 0.02, yh + 0.0125, 'steel', 'y', [0, 0, 0], 36)), [0, d[1] * 1.4, 0]);
    if (!e) un('24', q(fondre(S.lathe([[0.0445, ym - 0.036], [0.054, ym - 0.036], [0.0605, ym - 0.018], [0.0625, ym], [0.0605, ym + 0.018], [0.054, ym + 0.036], [0.0445, ym + 0.036], [0.0445, ym - 0.036]], 'steel', { seg: 40 }), S.lathe([[0.0632, ym - 0.024], [0.0632, ym + 0.024], [0.061, ym + 0.022], [0.0629, ym], [0.061, ym - 0.022], [0.0632, ym - 0.024]], 'brass', { seg: 40 }))), [0, d[1] * 0.7, 0], nl);
    for (const c of [1, -1]) {
      un('2', q(fondre(tole('y', Array.from({ length: e ? 28 : 56 }, (_, j) => { const a = (j / (e ? 28 : 56)) * 2 * PI; return [Math.cos(a) * 0.107, Math.sin(a) * 0.107]; }), ym + c * 0.0329, 0.015, R, [[0, 0, 0.052], ...(e ? [] : trousC(8, 0.088, 0.0068, PI / 8))]))), [0, d[1] * (c > 0 ? 1.1 : 0.4), 0], { noLabel: i > 0 || c < 0 });
      for (const [a, b] of trousC(8, 0.088, 0, PI / 8)) h94.push([[XA + a, ym + c * 0.0404, b], [0, c, 0]]);
    }
  });
  L('101', h94, rond(0.0127), 0.16, fin); L('94', [...long(h94, 0.0022), ...long(b94, 0.003)], boulon(0.0127, 0.0254, e), 0.2); L('104', b94, rond(0.0127, 0.003, 0.85), 0.14, fin);
  for (const s of [-1, 1]) un('61', bloc(XA - 0.006, XA + 0.006, 0.327, 0.333, s * 0.066, s * 0.09, 'steel', 0.001), [0, -0.5, s * 0.1], { noLabel: s > 0 });
  // ---------------------------------------------------------- vérins de direction et axes expansibles
  [-1, 1].forEach((s, i) => { const q = POSES.verin(s), o = poser(api, 'P306', q.p, null, { ...opts, course: q.course }); o.quaternion.setFromEuler(new THREE.Euler(0, q.ang, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), s > 0 ? PI : 0)); o.userData.nomPrise = s < 0 ? 'direction_g' : 'direction_d'; un('29', o, [0, 0.1, s * 0.7], { noLabel: i > 0 }); });
  const axe = () => fondre(cylE('y', -0.07, 0.07, 0.0254, 0, 0, 'steel', e ? 16 : 28), ...[-1, 1].flatMap((s) => [S.lathe([[0, 0.066], [0.0254, 0.066], [0.0255, 0.071], [0.04, 0.071], [0.04, 0.078], [0.024, 0.081], [0, 0.081]].map(([r, y]) => [r, y * s]).sort((a, b) => 0), 'zinc', { seg: e ? 16 : 28 }), T(S.nut(0.028, 0.014, 'zinc'), [0, s * 0.088, 0]), s > 0 && !e ? S.cyl(0.0085, 0.01, 'zinc', { seg: 12, pos: [0, 0.099, 0] }) : null]));
  let ka = 0; for (const [x, , z] of [REP.dirAv, REP.dirAr]) for (const s of [-1, 1]) un('11', T(axe(), [x, 0.625, s * z]), [0, 0.4, s * 0.7], { noLabel: ka++ > 0 });
  // ---------------------------------------------------------- barre de verrouillage, goupilles
  const xb0 = XB(710), xb1 = XB(905), zb = 0.558;
  un('30', fondre(tole('y', conge([[xb0, 0.511], [xb1, 0.511], [xb1, 0.607, 0.012], [xb0, 0.607, 0.047], [xb0, 0.52, 0.047]], 0, e ? 2 : 5), 0.336, 0.0222, R, [[xb0 - 0.045, zb, 0.021], ov(XP(780), zb, 0.098, 0.004, 0.0038, 3), [XP(816), zb, 0.017], [XP(901), zb, 0.017]])), [0.55, -0.25, 0.35]);
  [XP(816), XP(901)].forEach((x, i) => {
    un('41', T(fondre(cylE('y', 0.306, 0.425, 0.0159, 0, 0, 'zinc', 18), bague(0.027, 0.0159, 0.396, 0.404, 'zinc', 'y', [0, 0, 0], 20), T(S.torus(0.02, 0.0035, 'zinc', { axis: 'x' }), [0, 0.438, 0])), [x, 0, zb]), [0.55, 0.1, 0.35], { noLabel: i > 0 });
    un('12', T(fondre(S.tube([[0, 0, -0.03], [0, 0, 0.022], [0, 0.003, 0.034], [0, 0.017, 0.036], [0, 0.021, 0.024], [0, 0.017, 0.0], [0, 0.019, -0.03]], 0.0022, 'zinc', { seg: e ? 14 : 40, radial: 6 })), [x, 0.314, zb]), [0.55, -0.4, 0.35], { noLabel: i > 0 });
  });
  // ---------------------------------------------------------- anneau de guidage 54, broche en T, goupille, cales
  const yt = YB(841) + 0.0035, zt = ZP(1012), xt0 = XB(548), xt1 = XB(673);
  un('54', fondre(cylE('x', xt1, xt0, 0.0125, yt + 0.013, zt, R, 18), T(S.ring(0.038, 0.032, 0.05, R, { axis: 'y', seg: 32 }), [xt1 - 0.036, yt + 0.013, zt], [PI / 2, 0, 0])), [0.55, 0.75, 0.25]);
  un('15', T(fondre(cylE('y', -0.035, 0.03, 0.0048, 0, 0, 'zinc', 12), cylE('y', 0.022, 0.036, 0.008, 0, 0, 'zinc', 14), cylE('z', -0.024, 0.024, 0.005, 0, 0.041, 'zinc', 12), S.torus(0.009, 0.0012, 'zinc', { axis: 'x', pos: [0, 0.03, 0] }), S.tube([[0, 0.03, 0.009], [-0.01, 0.0, 0.03], [-0.05, -0.0085, 0.04], [-0.085, -0.0095, 0.02], [-0.11, -0.009, 0.0]], 0.0013, 'zinc', { seg: 30, radial: 5 })), [XB(551), yt + 0.013, zt]), [0.55, 0.95, 0.25]);
  L('89', [[[XB(562), yt - 0.008, zt], [0, -1, 0]]], () => G(S.bolt(0.0095, 0.057, 'zinc', { washer: false }), S.cyl(0.0047, 0.05, 'zinc', { seg: 10, pos: [0, -0.024, 0] })), [0.55, 0.3, 0.25]); L('114', [[[XB(562), yt + 0.026, zt], Y1]], () => G(S.nut(0.0143, 0.0085, 'zinc', { pos: [0, 0.0042, 0] }), S.ring(0.006, 0.0035, 0.003, 'white', { pos: [0, 0.0095, 0] })), [0.55, 0.85, 0.25]);
  { // support des cales de roue, derrière l'aile avant gauche
    const x0 = XP(676), x1 = XP(718), z0 = ZP(566), z1 = ZP(479), o = [];
    o.push(bloc(x1, x0, 1.012 - 0.0065, 1.012, z1, z0, R), bloc(x1, x1 + 0.005, 0.73, 1.012, z1, z0, R), T(S.extrude(pliage([[0, 0.0], [-0.046, 0.0], [-0.046, 0.05]], 0.005, 0.006), z0 - z1, R), [x1, 0.735, (z0 + z1) / 2]));
    for (const z of [z0 - 0.045, z1 + 0.09]) o.push(S.box(0.006, 0.055, 0.024, 'black', { pos: [x1 - 0.0465, 0.763, z] }));
    o.push(bloc(XP(738), XP(716), 0.86, 1.03, ZP(554) - 0.003, ZP(554) + 0.003, R), bloc(XP(722), XP(686), 0.86, 1.02, ZP(474), ZP(474) + 0.005, R));
    un('42', fondre(o), [0.35, 0.2, -0.6]);
    const zz = (ZP(474) + ZP(554)) / 2;
    un('44', fondre(cylE('z', ZP(472) - 0.03, ZP(556), 0.0125, XP(726), 0.945, R, 18), cylE('z', ZP(472) - 0.036, ZP(472) - 0.03, 0.021, XP(726), 0.945, R, 18), T(S.box(0.03, 0.03, 0.006, R, { r: 0.002 }), [XP(714), 0.945, ZP(472) - 0.027])), [0.2, 0.2, -0.85]); void zz;
    un('28', T(fondre(cylE('z', -0.045, 0.02, 0.005, 0, 0, 'zinc', 12), cylE('y', -0.024, 0.024, 0.0048, 0, -0.05, 'zinc', 12), S.torus(0.011, 0.0015, 'zinc', { axis: 'z', pos: [0, 0, 0.012] })), [XP(700), 0.945, ZP(472) - 0.016]), [0.4, 0.2, -1.0]);
  }
  // ---------------------------------------------------------- bavettes et barres
  const dv = V([XB(1232) - XB(1275), YB(972) - YB(903), 0]).normalize(), nv = V([-dv.y, dv.x, 0]).negate(); if (nv.x < 0) nv.negate();
  const bo88 = [];
  [-1, 1].forEach((s, i) => {
    const z = (s * (0.62 + ZP(1015))) / 2, w = ZP(1015) - 0.62, bas = V([XB(1275), YB(903), z]), a = Math.atan2(dv.y, dv.x);
    const pl = (d0, d1, ep, off, m, l = w, r = 0.02) => { const c = bas.clone().addScaledVector(dv, (d0 + d1) / 2).addScaledVector(nv, off); const o = S.extrude(rr(d1 - d0, l, r, 3), ep, m); const g = G(o); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(dv, V([0, 0, 1]), dv.clone().cross(V([0, 0, 1])))); g.position.copy(c); return g; }; void a;
    un('48', pl(-0.055, 0.218, 0.0095, -0.0085, 'rubber', w - 0.012), [-0.4, -0.12, s * 0.3], { noLabel: i > 0 });
    un('49', pl(-0.05, -0.012, 0.0065, -0.0165, R, w - 0.03, 0.002), [-0.45, -0.2, s * 0.3], { noLabel: i > 0 });
    for (const d of [-0.125, -0.042, 0.042, 0.125]) bo88.push([bas.clone().addScaledVector(dv, -0.031).addScaledVector(nv, 0.0035).add(V([0, 0, d])).toArray(), nv.toArray()]);
  });
  // ---------------------------------------------------------- plaques 47 des parois d'aile
  const xm = (XB(1372) + XB(1478)) / 2, v47 = [];
  for (const s of [-1, 1]) { const tr = [[-0.18, 0.05], [-0.18, -0.05], [0, 0.1], [0, -0.1], [0.18, 0.05], [0.18, -0.05]]; un('47', fondre(tole('z', ov(xm, 1.055, 0.205, 0.107, 0.1, e ? 3 : 8), s * 0.6265, 0.0065, R)), [-0.55, 0.2, s * 0.25], { noLabel: s > 0 }); for (const [a, b] of tr) v47.push([[xm + a, 1.055 + b * 0.95, s * 0.63], [0, 0, s]]); }
  // ---------------------------------------------------------- tuyauteries, colliers
  const pav = sousOuBoite(api, 'P312', [0, 0, 0], null, opts, [0.1, 0.1, 0.1]), par = sousOuBoite(api, 'P314', [0, 0, 0], null, opts, [0.1, 0.1, 0.1]);
  if (opts.sansTuyauAv) prisesDe(pav); // P208 : la tuyauterie P216 tient cette place
  un('67', pav, [0.55, 0.55, 0]); un('68', par, [-0.55, 0.6, 0]);
  const cols = [...COLLIERS.av, ...COLLIERS.ar], v92 = [], ec = (c) => [c[0][0] > 0 ? 0.55 : -0.55, 0.7, 0];
  cols.forEach((c, i) => {
    un('26', poseCollier(demiCollier(e), c), ec(c), { noLabel: i > 0 }); un('27', poseCollier(plaqueCollier(e), c), V(ec(c)).add(V([0, 0.06, 0])).toArray(), { noLabel: i > 0 });
    const M = repere(c[0], c[2], c[1]); for (const z of [-0.042, 0.042]) v92.push([V([0, 0.0458, z]).applyMatrix4(M).toArray(), c[2]]);
  });
  L('92', v92.slice(0, 6), boulon(0.0111, 0.108, e), [0.4, 0.85, 0]); L('93', v92.slice(6), boulon(0.0111, 0.114, e), [-0.55, 0.85, 0]);
  // supports de colliers : tôle formée sur la poutre arrière (65), plaques sur les poteaux droits (66)
  const [cA, cB, cC, cD] = COLLIERS.ar, v86 = [...v47], v109 = [];
  un('65', T(S.extrude(pliage([[-0.118, -0.062], [-0.07, -0.062], [-0.062, 0.0], [0.062, 0.0], [0.07, -0.062], [0.118, -0.062]], 0.008, 0.008), 0.05, R), [cD[0][0], cD[0][1] - 0.0435, cD[0][2]], [0, PI / 2, 0]), [-0.55, 0.35, 0]);
  for (const z of [-0.096, 0.096]) v109.push([[cD[0][0], cD[0][1] - 0.101, cD[0][2] + z], Y1]);
  [cB, cC].forEach((c, i) => { const x = REP.poteaux.x[i], d = i ? 1 : -1; un('66', fondre(bloc(c[0][0] - 0.028, c[0][0] + 0.028, c[0][1] - 0.0525, c[0][1] - 0.041, c[0][2] - 0.115, c[0][2] + 0.055, R, 0.002), bloc(c[0][0] - 0.028, c[0][0] + 0.028, c[0][1] - 0.053, c[0][1] + 0.05, c[0][2] - 0.115, c[0][2] - 0.105, R, 0.002)), [-0.55, 0.3, 0.1], { noLabel: i > 0 }); for (const y of [0.002, 0.036]) v109.push([[c[0][0], c[0][1] + y, c[0][2] - 0.104], [0, 0, 1]]); void x; void d; });
  // ---------------------------------------------------------- petits supports de boyaux (57 à 64)
  const S57 = [-1, 1].map((s) => [XP(1075), s * 0.2]);
  S57.forEach(([x, z], i) => { const s = Math.sign(z), a = s * 0.85; un('57', T(fondre(bloc(-0.16, 0.012, 0.0, 0.0095, -0.021, 0.021, R, 0.001), bloc(-0.172, -0.16, -0.075, 0.0095, -0.021, 0.021, R, 0.001)), [XP(1062), 0.902, s * 0.31], [0, s * 0.62, 0]), [-0.4, 0.3, s * 0.2], { noLabel: i > 0 }); v86.push([[XP(1062) - 0.0, 0.9115, s * 0.31], Y1]); void a; void x; });
  [-1, 1].forEach((s, i) => { const x = XP(1185), c = [[0.518, 0.70], [0.518, 0.76], [0.33, 0.76], [0.33, 0.70]].map(([z, y]) => [s * z, y]); un('58', T(S.extrude(pliage(c, 0.0065, 0.008), 0.054, R), [x, 0, 0], [0, -PI / 2, 0]), [-0.45, 0.35, s * 0.2], { noLabel: i > 0 }); v86.push([[x, 0.722, s * 0.514], [0, 0, -s]]); });
  { const x = -1.25 - 0.052, z = REP.poteaux.z[1]; // 62 : plaque percée derrière le poteau avant droit ; 63 : poteau arrière gauche ; 64 : devant le poteau avant gauche
    un('62', fondre(tole('x', conge([[z - 0.05, 1.02], [z + 0.17, 1.02], [z + 0.17, 1.21], [z - 0.05, 1.21]], 0.006), -1.19, 0.0065, R, [[0.105, 1.18], [0.105, 1.115], [0.105, 1.05]].map(([a, y]) => [z + a, y, 0.022]))), [-0.45, 0.5, 0.1]);
    for (const y of [1.05, 1.18]) v86.push([[-1.1865, y, z - 0.02], [1, 0, 0]]); void x;
    const zg = REP.poteaux.z[0]; un('63', T(S.extrude(pliage([[0, 0], [0.06, 0], [0.06, 0.09], [0.12, 0.09]], 0.0065, 0.006), 0.1, R), [-1.89, 1.18, zg - 0.0], [0, 0, 0]), [-0.55, 0.5, -0.1]);
    v86.push([[-1.865, 1.184, zg + 0.028], Y1], [[-1.865, 1.184, zg - 0.028], Y1]);
    un('64', fondre(T(S.extrude(pliage([[0, 0], [0.12, 0], [0.12, 0.05]], 0.0065, 0.008), 0.06, R), [-1.199, 0.98, -0.13]), bloc(-1.2, -1.193, 0.94, 0.983, -0.24, -0.1, R)), [-0.45, 0.45, -0.1]);
    v86.push([[-1.1925, 0.96, -0.235], [1, 0, 0]], [[-1.1925, 0.96, -0.175], [1, 0, 0]]);
  }
  { // 59 : collier de tuyau du radiateur, sur le poteau arrière droit ; 55 : support sur le pan de l'aile droite ; 56 : vidanges
    const x = -1.95, z = REP.poteaux.z[1], xq = XP(1533);
    un('59', fondre(bloc(xq - 0.004, xq + 0.004, 1.12, 1.27, 0.365, 0.4, R), T(S.torus(0.03, 0.0045, 'zinc', { axis: 'x' }), [xq, 1.225, 0.45]), bloc(xq - 0.012, xq + 0.012, 1.185, 1.192, 0.31, 0.49, R)), [-0.6, 0.6, 0.3]);
    v86.push([[xq + 0.004, 1.14, 0.3825], [1, 0, 0]], [[xq + 0.004, 1.165, 0.3825], [1, 0, 0]]); void x; void z;
    const xs = XP(1421); un('55', fondre(tole('y', rr(0.055, 0.075, 0.003, 2, xs, 0.70), 1.2905, 0.006, R), T(S.torus(0.013, 0.003, 'zinc', { axis: 'x' }), [xs - 0.02, 1.308, 0.655]), bloc(xs - 0.024, xs - 0.016, 1.2935, 1.301, 0.62, 0.72, R)), [-0.55, 0.8, 0.2]);
    L('85', [-0.013, 0.013].map((d) => [[xs + 0.01, 1.2935, 0.70 + d], Y1]), boulon(0.0095, 0.016, e), [-0.55, 0.9, 0.2]);
    un('56', fondre(tole('x', conge([[0.09, 0.395], [0.24, 0.395], [0.24, 0.64], [0.155, 0.64], [0.09, 0.5]].map(([a, y]) => [a + 0.16, y]), 0.008), -0.34, 0.0095, R, [[0.31, 0.485, 0.028], [0.36, 0.575, 0.018]]), ...[[0.31, 0.485, 0.021], [0.36, 0.575, 0.0135]].map(([z2, y, r]) => G(S.nut(r * 2.1, 0.05, 'zinc', { axis: 'x', pos: [-0.34, y, z2] }), S.cyl(r * 0.8, 0.075, 'zinc', { axis: 'x', seg: 18, pos: [-0.34, y, z2] })))), [0, -0.35, 0.35]);
    v86.push([[-0.3352, 0.417, 0.28], [1, 0, 0]], [[-0.3352, 0.417, 0.37], [1, 0, 0]]);
  }
  // ---------------------------------------------------------- additif des essieux : flacon posé près de l'essieu arrière (P292)
  if (!e) un('23', T(fondre(S.lathe([[0, 0], [0.032, 0], [0.034, 0.004], [0.034, 0.1], [0.028, 0.118], [0.013, 0.126], [0.013, 0.134], [0, 0.134]], 'white', { seg: 28 }), S.lathe([[0, 0.132], [0.0155, 0.132], [0.0155, 0.15], [0, 0.151]], 'black', { seg: 20 }), S.ring(0.0345, 0.0335, 0.06, 'yellow', { seg: 28, pos: [0, 0.055, 0] })), [XP(1454), 0.8, 0.0]), [-0.55, 0.5, 0]);
  // ---------------------------------------------------------- stabilisateurs arrière, écrans de capteur
  const st = {}; [-1, 1].forEach((s) => { const o = sousOuBoite(api, s > 0 ? 'P324' : 'P316', POSES.stab(s), null, { ...opts, course: 0 }, [0.13, 0.66, 0.16], [0, 0.33, 0]); un(s > 0 ? '70' : '69', o, [-0.55, 0, s * 0.45]); st[s] = o; });
  const vj = []; for (const s of [-1, 1]) for (const dx of [-0.0965, 0.0965]) for (let i = 0; i < 7; i++) vj.push([[REP.stab[0] + dx, 0.594 + i * 0.05715, s * (0.785 + 0.0095)], [0, 0, s]]);
  const v97 = vj.filter((_, i) => i !== 7);
  L('108', [...vj, ...mb], rond(0.0159), 0.1, fin); L('97', long(v97, 0.0028), boulon(0.0159, 0.038, e), 0.16); L('96', long([vj[7]], 0.0028), boulon(0.0159, 0.0254, e), 0.16);
  [-1, 1].forEach((s) => { const x0 = XB(1669), x1 = XB(1693), z = s * 0.8; un(s > 0 ? '60' : '45', fondre(bloc(x0 - 0.02, x0 + 0.045, YB(952), YB(896), z, z + s * 0.0065, R, 0.001), T(S.extrude(conge([[x1, YB(938)], [x0, YB(938)], [x0, YB(909)], [x1, YB(909)]], 0.004), 0.0065, R, { holes: [ov((x0 + x1) / 2, YB(923.5), 0.018, 0.036, 0.0145, 4).map(([a, b]) => [a, b])] }), [0, 0, z + s * 0.07]), bloc(x1, x1 + 0.0065, YB(938), YB(909), z, z + s * 0.07, R, 0.001)), [-0.7, 0.2, s * 0.6]); });
  // ---------------------------------------------------------- distributeurs de pression et de retour, soupape d'équilibrage (P294)
  const zb0 = 0.7, by = 0.689, xm2 = XP(1262), dimB = [0.065, 0.068, 0.145], g8 = 0.5 * 0.145;
  const PM = M8(); const blocs = [[0.252, 1], [-0.248, -1]];
  blocs.forEach(([z, s], i) => un('8', T(PM.clone(), [xm2, by + 0.034, z]), [-0.55, 0.4, s * 0.15], { noLabel: i > 0 }));
  const vs = blocs.flatMap(([z]) => [-0.02, 0.02].map((d) => [[xm2 + d * 1.2, by + 0.068, z + 0.0], Y1])); const lz = [];
  L('99', vs, rond(0.00635, 0.0014), [-0.55, 0.5, 0], fin); L('84', long(vs, 0.0014), boulon(0.00635, 0.089, e), [-0.55, 0.56, 0]);
  const vz = 0.004, vx = XP(1261), VB = [0.094, 0.075, 0.134];
  un('4', T(fondre(S.box(VB[0], VB[1], VB[2], 'castAlu', { r: 0.003 }), ...[-0.022, 0.022].flatMap((d) => [S.nut(0.0285, 0.012, 'zinc', { axis: 'x', pos: [-VB[0] / 2 - 0.006, 0, d] }), S.cyl(0.0105, 0.03, 'zinc', { axis: 'x', seg: 18, pos: [-VB[0] / 2 - 0.022, 0, d] }), S.nut(0.014, 0.008, 'zinc', { axis: 'x', pos: [-VB[0] / 2 - 0.04, 0, d] })])), [vx, by + 0.0375, vz]), [-0.55, 0.5, 0]);
  const v90 = [-0.05, 0.05].map((d) => [[vx + 0.02, by + 0.075, vz + d], Y1]);
  // raccords : bloc droit (retour : 82, 81, 78, 78, 75, bouchons 83) ; bloc gauche (pression : 73, 74, 75, 76, 77, 78, 81, 81)
  const zf = [1, 0, 0], xF = xm2 + 0.0325, pt = (x, y, z) => [x, y, z], EC = [-0.4, 0.45, 0], j = 0;
  const D = (ref, a, b, p, d, nom, r) => visse(api, ref, droit(a, b), [[0, boutDroit(a, b), 0], Y1], p, d, null, V(d).multiplyScalar(0.12).add(V(EC)).toArray(), nom, r);
  const C = (ref, a, b, p, d, s, nom, r, ang = 90) => visse(api, ref, coudeJ(a, b, ang), [boutCoude(a, b, ang), [Math.sin((ang * PI) / 180), Math.cos((ang * PI) / 180), 0]], p, d, s, V(d).multiplyScalar(0.12).add(V(EC)).toArray(), nom, r);
  const [zD, zG] = [blocs[0][0], blocs[1][0]], my = by + 0.034; void zb0; void dimB; void g8; void lz; void j; void pt; void zf;
  // P294 et P506 : le bloc droit est en fait le collecteur de PRESSION et le gauche celui de RETOUR ; noms d'origine gardés, voir colP_ et colT_ plus bas
  // 82 : la liste dit 12-08, mais le boyau 98 (P508) est de 12 : nez de 12
  D('82', 12, 12, [xF, my, zD + 0.033], [1, 0, 0], 'retour_1', 0.015); D('81', 12, 6, [xF, my, zD - 0.033], [1, 0, 0], 'retour_2', 0.009);
  C('78', 16, 12, [xm2, my, zD + 0.0725], [0, 0, 1], [0, 1, 0], 'retour_bout_ext', 0.015); C('78', 16, 12, [xm2, my, zD - 0.0725], [0, 0, -1], [0, 1, 0], 'retour_bout_int', 0.015);
  C('75', 12, 12, [xm2 - 0.0325, my, zD - 0.033], [-1, 0, 0], [0, 1, 0], 'retour_arriere', 0.015);
  const p83 = [[[xm2 - 0.0325, my, zD + 0.033], [-1, 0, 0]], [[xm2, by + 0.068, zD + 0.05], Y1], [[xm2, by + 0.068, zD - 0.05], Y1]];
  p83.forEach(([p, d], i) => un('83', PF(fondre(bouchonNoye(J[12] * 0.98)), p, d), V(d).multiplyScalar(0.1).add(V(EC)).toArray(), { noLabel: i > 0 }));
  D('81', 12, 6, [xF, my, zG + 0.033], [1, 0, 0], 'pression_1', 0.009); D('81', 12, 6, [xF, my, zG - 0.033], [1, 0, 0], 'pression_2', 0.009);
  C('74', 16, 16, [xm2, my, zG + 0.0725], [0, 0, 1], [0.4, 1, 0], 'pression_P', 0.019, 45); C('78', 16, 12, [xm2, my, zG - 0.0725], [0, 0, -1], [0, 1, 0], 'pression_bout', 0.015);
  C('75', 12, 12, [xm2, by + 0.068, zG + 0.05], Y1, [0.3, 0, 1], 'pression_3', 0.015); C('76', 12, 6, [xm2, by + 0.068, zG - 0.05], Y1, [1, 0, 0], 'pression_4', 0.009);
  C('73', 12, 16, [xm2 - 0.0325, my, zG + 0.033], [-1, 0, 0], [0, 1, 0], 'pression_5', 0.019, 45); C('77', 12, 8, [xm2 - 0.0325, my, zG - 0.033], [-1, 0, 0], [0, 1, 0], 'pression_6', 0.011);
  api.prises.colP_mano = { p: V([xm2 - 0.0325, my, zD + 0.033]), d: V([-1, 0, 0]), r: 0.007 }; // boyau 5 + 17 (n° 4) vers le manomètre du système
  { const q = api.prises; Object.assign(q, { colP_vanneFrein: q.retour_bout_int, colP_pilote: q.retour_2, colP_cloison: q.retour_arriere, colP_distributeur: q.retour_1, colP_filtre: q.retour_bout_ext, colT_distributeur: q.pression_bout, colT_drainTranslation: q.pression_2, colT_clapets: q.pression_1, colT_accumulateurs: q.pression_4, colT_vanneFrein: q.pression_6, colT_ventilateur: q.pression_3, colT_cloison: q.pression_5, colT_refroidisseur: q.pression_P }); }
  // soupape : deux coudes de bout avec té (dont un à orifice calibré), deux raccords droits devant
  [1, -1].forEach((s, i) => {
    const nc = C('76', 12, 6, [vx, by + 0.0375, vz + s * VB[2] / 2], [0, 0, s], [0, 1, 0]);
    const M = repere(nc.p, nc.d, [-1, 0, 0]), b = boutTe(6); un('72', pose(G(te(6)), M), [-0.55, 0.75, s * 0.1], { noLabel: i > 0 });
    for (const [n, q, d] of [['droit', b.droit, Y1], ['cote', b.cote, [1, 0, 0]]]) api.prises[`soupape_${s > 0 ? 'd' : 'g'}_${n}`] = { p: V(q).applyMatrix4(M), d: V(d).transformDirection(M), male: true, r: 0.009 };
    if (s > 0) un('25', pose(G(S.ring(0.0042, 0.0008, 0.002, 'brass', { seg: 14, pos: [0, 0.002, 0] })), M), [-0.55, 0.68, 0.1]);
  });
  D('81', 12, 6, [vx + VB[0] / 2, by + 0.0375, vz - 0.024], [1, 0, 0], 'soupape_1', 0.009); D('81', 12, 6, [vx + VB[0] / 2, by + 0.0375, vz + 0.024], [1, 0, 0], 'soupape_2', 0.009);
  // soupape de commande du ventilateur (13), sur le poteau arrière droit
  const fx = -1.95, fz = REP.poteaux.z[1] + 0.0508 + 0.032, fy = 1.08;
  un('13', T(fondre(S.box(0.09, 0.2, 0.063, 'castAlu', { r: 0.003 }), S.nut(0.03, 0.02, 'zinc', { axis: 'z', pos: [0, 0.03, 0.041] }), S.cyl(0.017, 0.045, 'bobine' in S ? 'black' : 'black', { axis: 'z', seg: 24, pos: [0, 0.03, 0.072] }), S.box(0.03, 0.022, 0.022, 'black', { r: 0.003, pos: [0.026, 0.03, 0.075] }), S.nut(0.02, 0.01, 'zinc', { axis: 'z', pos: [0, 0.03, 0.098] }), S.nut(0.022, 0.012, 'zinc', { axis: 'z', pos: [0, -0.05, 0.037] })), [fx, fy, fz]), [-0.55, 0.55, 0.3]);
  const EV = [-0.55, 0.55, 0.3];
  const D13 = (ref, a, b, p, d, nom) => visse(api, ref, droit(a, b), [[0, boutDroit(a, b), 0], Y1], p, d, null, V(d).multiplyScalar(0.12).add(V(EV)).toArray(), nom, 0.015);
  D13('80', 12, 12, [fx + 0.022, fy + 0.1, fz], Y1, 'ventilateur_1'); visse(api, '75', coudeJ(12, 12), [boutCoude(12, 12), [1, 0, 0]], [fx - 0.022, fy + 0.1, fz], Y1, [-1, 0, 0.6], [-0.55, 0.7, 0.3], 'ventilateur_2', 0.015);
  D13('80', 12, 12, [fx + 0.022, fy - 0.1, fz], [0, -1, 0], 'ventilateur_3'); D13('80', 12, 12, [fx - 0.022, fy - 0.1, fz], [0, -1, 0], 'ventilateur_4');
  v90.push([[fx + 0.033, fy + 0.07, fz + 0.0315], [0, 0, 1]], [[fx - 0.033, fy - 0.07, fz + 0.0315], [0, 0, 1]]);
  L('90', long(v90, 0.005), boulon(0.0095, 0.0635, e), 0.25);
  // deux vis de 5 po du poteau arrière gauche (serre-câble) : tête sur la face extérieure
  const v91 = [1.24, 1.29].map((y) => [[-1.95, y, REP.poteaux.z[0] - 0.0508], [0, 0, -1]]);
  L('91', long(v91, 0.005), boulon(0.0095, 0.127, e), 0.2);
  // ---------------------------------------------------------- raccords du moteur, des essieux, des stabilisateurs
  const pm = (q) => ({ p: V(q.p).add(V(POSES.moteur)), d: V(q.d) });
  { const q = pm(MOT.drain); visse(api, '18', droit(16, 16), [[0, boutDroit(16, 16), 0], Y1], q.p, q.d, null, [-0.55, 0.6, 0], 'moteur_drain', 0.019); }
  [['pilote', '_pilote'], ['regul', '_regulation']].forEach(([n, nom], i) => { const q = pm(MOT[n]); visse(api, '20', droit(6, 6), [[0, boutDroit(6, 6), 0], Y1], q.p, q.d, null, [-0.75, 0.4, i * 0.05], `moteur${nom}`, 0.009); });
  ['A', 'B'].forEach((n, i) => { const q = pm(MOT[n]); un('22', fondre(pose(G(brideSAE(0.0205, e, 0.014)), repere(q.p, q.d, [0, 1, 0]))), V(q.d).multiplyScalar(0.25).add(V([-0.55, 0.4, 0])).toArray(), { noLabel: i > 0 }); api.prises[`moteur_${n}`] = { p: q.p, d: q.d, r: 0.024, bride: true }; });
  // freins : un raccord et un té par orifice d'essieu ; le reste des raccords droits M14 ferme les orifices de purge
  let n19 = 0; const d19 = (p, d, nom) => { const q = visse(api, '19', droit(6, 6), [[0, boutDroit(6, 6), 0], Y1], p, d, null, [p[0] > 0 ? 0.55 : -0.55, 0.25, 0], nom, 0.009); void n19++; return q; };
  // té à écrou tournant sur la branche (FA01007) : les deux sorties sont à l'horizontale, sous le réservoir de carburant qui passe juste au-dessus
  const teBranche = (a) => { const q = J[a], w = q * 1.9, h = q * 1.4 + w * 0.9, y = w * 0.5, m = () => G(S.lathe([[0, y], [q * 0.86, y], [q * 0.86, y + q * 0.35], [q, y + q * 0.45], [q, y + q * 1.25], [q * 0.6, y + q * 1.8], [q * 0.42, y + q * 1.8], [q * 0.42, y + q * 0.9], [0, y + q * 0.9]], 'zinc', { seg: 16 })); return fondre(S.nut(q * 2.3, q * 1.3, 'zinc', { pos: [0, q * 0.65, 0] }), S.cyl(q, h, 'zinc', { seg: 16, pos: [0, h / 2, 0] }), T(S.box(w, w, w, 'zinc', { r: w * 0.15 }), [0, h, 0]), ...[-1, 1].map((k) => T(m(), [0, h, 0], [0, 0, k * PI / 2]))); };
  // P508 : par essieu, deux tés du même côté (service et stationnement : gauche à l'avant, droite à l'arrière) et deux raccords nus de l'autre
  [[XE, 'av', -1], [-XE, 'ar', 1]].forEach(([x, n, st0], j) => ['service', 'stationnement'].forEach((f, i) => {
    const [a, b, c] = PORTS_ESSIEU[i], z = Math.abs(c), px = x + (x > 0 ? -a : a);
    const q = d19([px, YE + b, st0 * z], Y1), M = repere(q.p, q.d, [0, 0, -st0]), bt = boutTe(6), nom = `essieu_${n}_${f}`;
    un('71', pose(G(teBranche(6)), M), [x > 0 ? 0.55 : -0.55, 0.32, 0], { noLabel: i + j > 0 });
    for (const [m, w, d] of [['a', [-bt.cote[0], bt.cote[1], 0], [-1, 0, 0]], ['b', bt.cote, [1, 0, 0]]]) api.prises[`${nom}_${m}`] = { p: V(w).applyMatrix4(M), d: V(d).transformDirection(M), male: true, r: 0.009 };
    d19([px, YE + b, -st0 * z], Y1, `${nom}_x`);
  }));
  { // anciens noms
    const q = api.prises; [['frein_av_g', 'essieu_av_service', 'a', 'b'], ['frein_ar_d', 'essieu_ar_service', 'a', 'b']].forEach(([o, m, u, v]) => { q[`${o}_droit`] = q[`${m}_${u}`]; q[`${o}_cote`] = q[`${m}_${v}`]; });
    [['av', 'd', 'g'], ['ar', 'g', 'd']].forEach(([n, x, t]) => { q[`frein_${n}_${x}_droit`] = q[`essieu_${n}_service_x`]; q[`frein_${n}_${x}_cote`] = q[`essieu_${n}_stationnement_x`]; q[`tambour_${n}_${x}`] = q[`essieu_${n}_stationnement_x`]; q[`tambour_${n}_${t}`] = q[`essieu_${n}_stationnement_a`]; });
  }
  d19(V([0.012, 0.0935, 0.0935]).add(V(POSES.frein)).toArray(), [0, 1, 1], 'frein_stationnement'); d19([POSES.moteur[0] - 0.335, POSES.moteur[1] + 0.176, 0.02], Y1, 'moteur_commande');
  for (const s of [-1, 1]) { const q = prisesDe(st[s]); for (const [n, d] of [['R', 'rentree'], ['E', 'sortie']]) if (q[n]) visse(api, '79', droit(6, 6), [[0, boutDroit(6, 6), 0], Y1], q[n].p, q[n].d, null, [-0.55, 0.3, s * 0.6], `stab_${s > 0 ? 'd' : 'g'}_${d}`, 0.009); }
  // vérins de direction : orifices nus, dans le repère de la machine
  for (const s of [-1, 1]) { const q = POSES.verin(s), M = new THREE.Matrix4().compose(V(q.p), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, q.ang, 0)).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), s > 0 ? PI : 0)), V([1, 1, 1])); for (const [n, x] of [['fond', 0.129], ['tige', 0.672]]) api.prises[`direction_${s > 0 ? 'd' : 'g'}_${n}`] = { p: V([x, 0, 0.0665]).applyMatrix4(M), d: V([0, 0, 1]).transformDirection(M), r: 0.009 }; }
  for (const [n, o] of [['tuyau_av', pav], ['tuyau_ar', par]]) for (const [m, q] of Object.entries(prisesDe(o))) api.prises[`${n}_${m}`] = { ...q, r: 0.0302, bride: true };
  // ---------------------------------------------------------- visserie de 3/8 po, dans l'ordre du manuel
  const v87 = [0.013, 0.05].flatMap((dx) => [ZP(487), ZP(543)].map((z) => [[XP(684) - dx - 0.03 + 0.03, 1.012, z], Y1]));
  { // les trois dernières vis de 1 po : semelles des supports 58 et 63
    v86.push([[XP(1185), 0.742, 0.514], [0, 0, -1]], [[XP(1185), 0.742, -0.514], [0, 0, 1]], [[-1.1865, 1.115, 0.239], [1, 0, 0]]);
    // les plaques 65 et 66 prennent les six rondelles Nord-Lock du repère 109
    v86.push(...v109);
  }
  const rs = [...v86.slice(0, v86.length - 6), ...bo88, ...v87, ...v91, ...v90];
  L('103', rs, rond(0.0095, 0.0022, 0.85), 0.1, fin); L('100', [...bo88, ...v87, ...v91, ...v90, ...v86.slice(-9, -6), ...v86.slice(12, 14)], rond(0.0095, 0.0014), 0.07, fin);
  L('109', v109, rond(0.0095, 0.0022, 0.95), [-0.55, 0.4, 0], fin);
  L('86', long(v86, 0.0024), boulon(0.0095, 0.0254, e), 0.14); L('88', long(bo88, 0.0036), boulon(0.0095, 0.0445, e), 0.2); L('87', long(v87, 0.0036), boulon(0.0095, 0.0318, e), 0.2);
  const ner = [...bo88.map(([p, d]) => [V(p).addScaledVector(V(d), -0.0255).toArray(), V(d).negate().toArray()]), ...v86.slice(-6).map(([p, d]) => [V(p).addScaledVector(V(d), -0.0115).toArray(), V(d).negate().toArray()])];
  L('110', ner, ecr(0.0095), 0.16, fin);
  const anchors = { articulation: [XA, 0.96, 0], axe_verin_ar: REP.dirAr, axe_verin_av: REP.dirAv, stab_d: POSES.stab(1), stab_g: POSES.stab(-1) };
  return { view: { dir: [0.75, 0.55, -0.85], prises: api.prises, anchors } };
}
/** Bloc foré (CP000407) : deux canaux en long, orifices, chanfreins. Origine au milieu ; long selon Z. */
function M8() { return fondre(S.box(0.065, 0.068, 0.145, 'castAlu', { r: 0.002 }), ...[-1, 1].flatMap((s) => [S.cyl(0.0205, 0.0012, 'steel', { axis: 'z', seg: 20, pos: [0, 0, s * 0.0728] }), S.cyl(0.018, 0.0012, 'steel', { axis: 'x', seg: 20, pos: [s * 0.0328, 0, 0.033] }), S.cyl(0.018, 0.0012, 'steel', { axis: 'x', seg: 20, pos: [s * 0.0328, 0, -0.033] })])); }
void [YC, soud, rosace, tuyau, geoDe, mat, prise, ZV];
