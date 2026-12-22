// P314 admission d'air de mine de la TVK, P308 admission auxiliaire 2 po, P310 actionneur de la vanne, P312 purge manuelle.
import { S, THREE, M, G, T, P, V, PI, rad, fondre, tz, tx, ty, bloc, vis, visDir, soud, bague, disque, cylE, conge, rr, arc, trousC, cercle, vers, plus, hexa, cylY, mat, prise, brancher, nez, neg, RT, RJ, FM, Z, tube, malleable, reduction, bride, percageBride, droit, coudeJic, teJic, bouchonJic, robinet, grosBoyau, goujon, jointPlat, visCreuse, maleJic, texte } from './fer.js';
import { filtre, joint, bride20, tirant, TIR, DEMI } from './filtres.js';
const R3 = RT[48], R2 = RT[32], X1 = [1, 0, 0], X_ = [-1, 0, 0], Y1 = [0, 1, 0], Y_ = [0, -1, 0], Z1 = [0, 0, 1], Z_ = [0, 0, -1], Q = Math.SQRT1_2;
export const A3 = 0.0785, A2 = 0.0572; // du centre à la face des raccords 3 po (cl. 150) et 2 po
/** Assemblage de brides : joint, quatre boulons 5/8. p : plan de joint, d : vers la seconde bride ; ts : épaisseurs. */
export function boulonner(api, l, refs, p, d, e, premier, { t = [0.0238, 0.0238], tour = PI / 4, joint: jo = true } = {}) {
  if (jo) api.part(refs.joint, jointPlat(plus(p, d, -0.0008), d, 0.0746, 0.0445), e(0), { noLabel: !premier });
  const u = percageBride(p, d, tour);
  u.forEach((c, i) => {
    const a = plus(c, d, -t[0]), b = plus(c, d, t[1]), g = goujon(a, b, 0.0159), nl = { noLabel: !premier || i > 0 };
    api.part(refs.vis, g.vis, e(-1), nl); api.part(refs.ecrou, g.ecrou, e(1.2), nl);
    if (refs.deux) g.rond.forEach((r, k) => api.part(refs.rond, r, e(k ? 0.9 : -0.8), { noLabel: !premier || i > 0 || k > 0 }));
    else api.part(refs.rond, g.rond[1], e(0.9), nl);
  });
}
// ------------------------------------------------------------------------------------------------ P314
/** Origine : centre de la vanne à trois voies ; filtres vers l'arrière (-X), rampe vers l'avant ; axe des tuyaux selon X. */
export const P314 = (api, o = {}) => {
  const l = !!o.ensemble, pr = {}, XT = -0.751, XS = -0.562, XG = -0.3625, FL = 0.1916;
  // té d'entrée, tuyau vertical de 27 po, collier de câble anti-fouet, coude vers l'arrière
  const te = [XT, 0, 0], et = [-0.42, 0, 0];
  api.part('40', malleable(te, [X1, X_, Y_], A3, R3), et);
  api.part('8', reduction([XT - A3, 0, 0], X_, R3, RT[8]), [-0.52, 0, 0]);
  const j27 = coudeJic([XT - A3 - R3 * 0.42, 0, 0], X_, Z1, 6, 8); api.part('27', j27.o, [-0.6, 0, 0]); pr.signal_entree = j27.q;
  api.part('11', tube([XT, -A3 + 0.026, 0], [XT, -A3 + 0.026 - 0.686, 0], R3, 'black'), [-0.42, -0.14, 0]);
  const yc = -0.7155, fo = G(ty(conge([...arc(0, 0, 0.062, -75, 75, 12), [0.03, 0.062], [-0.055, 0.03, 0.01], [-0.125, 0.018, 0.018], [-0.125, -0.018, 0.018], [-0.055, -0.03, 0.01], [0.03, -0.062]], 0).reverse(), 0.0065, 'zinc', { y: yc + 0.02, trous: [[0, 0, R3 + 0.0007], [-0.105, 0, 0.0085], [-0.075, 0.0, 0.006]] }), ty(conge([[0.0, 0.05], [0.0, 0.088, 0.012], [0.03, 0.088, 0.012], [0.035, 0.04]], 0).reverse(), 0.0065, 'zinc', { y: yc + 0.02, trous: [[0.016, 0.073, 0.0065]] }),
    S.torus(0.013, 0.0045, 'zinc', { axis: 'z', pos: [-0.105, yc + 0.007, 0] }), S.torus(0.013, 0.0045, 'zinc', { axis: 'x', pos: [-0.115, yc + 0.02, 0] }), S.torus(0.011, 0.004, 'zinc', { axis: 'x', pos: [0.016, yc + 0.009, 0.074] }));
  api.part('16', T(fondre(fo), [XT, 0, 0]), [-0.42, -0.26, 0]);
  const ce = [XT, -A3 + 0.026 - 0.686 + 0.024 - A3, 0]; api.part('39', malleable(ce, [Y1, X_], A3, R3), [-0.42, -0.4, 0]);
  pr.air_mine = prise(plus(ce, X_, A3), X_);
  // mamelon, séparateur d'eau, filtre 1 micron, joints, tirants, bride à oreilles
  api.part('41', tube([XT + A3 - 0.024, 0, 0], [XS - DEMI + 0.022, 0, 0], R3, 'black'), [-0.34, 0, 0]);
  api.part('3', T(G(filtre(l, -0.449, false)), [XS, 0, 0]), [-0.26, 0, 0]); api.part('4', T(G(filtre(l, -0.589, true)), [XG, 0, 0]), [-0.13, 0, 0]);
  const xj = XS + DEMI, x20 = XG + DEMI;
  api.part('19', T(G(joint(XG - DEMI - xj)), [xj, 0, 0]), [-0.195, 0, 0]);
  api.part('19', T(G(joint(0.005)), [x20, 0, 0]), [-0.09, 0, 0], { noLabel: true });
  api.part('20', T(G(bride20()), [x20 + 0.005, 0, 0]), [-0.06, 0, 0]);
  TIR.forEach((yz, i) => tirant(api, l, { tige: '18', rond: '45', ecrou: '1' }, XS - DEMI, x20 + 0.021, yz, (k) => [k < 0 ? -0.36 : k > 0 ? 0.0 : -0.19, k ? 0 : 0.0, k ? 0 : (i ? -0.12 : 0.12)], i === 0));
  // vanne à trois voies : corps cubique, couvercles boulonnés, trois cols à brides
  api.part('41', tube([x20 + 0.012, 0, 0], [-FL - 0.004, 0, 0], R3, 'black'), [-0.03, 0, 0], { noLabel: true });
  const v = G(bloc(-0.077, 0.077, -0.077, 0.077, -0.077, 0.077, 'castIron', 0.006)), a = 0.057, cv = conge([[-0.071, -0.071], [0.071, -0.071], [0.071, 0.071], [-0.071, 0.071]], 0.008);
  for (const [d, r] of [[X1, [0, 0, 0]], [X_, 0], [Z_, 0]]) { v.add(vers([0, 0, 0], d, S.lathe([[0.062, 0.076], [0.06, 0.086], [0.053, 0.096], [0.053, FL - 0.034], [0.058, FL - 0.0255]], 'castIron', { seg: l ? 26 : 44 })), bride(plus([0, 0, 0], d, FL), d, { m: 'castIron' }), vers([0, 0, 0], d, T(G(tz(cv, 0.012, 'castIron', { bevel: 0.001 })), [0, 0.082, 0], [PI / 2, 0, 0]))); }
  v.add(T(G(tz(cv, 0.014, 'castIron', { z: 0.083, bevel: 0.0015 }))), T(G(tz(cv, 0.014, 'castIron', { z: 0.083, bevel: 0.0015 })), null, [-PI / 2, 0, 0]));
  const c4 = [[a, a], [a, -a], [-a, a], [-a, -a]];
  v.add(vis(c4.map(([p, q]) => [p, q, 0.0905]), 0.0127, { axis: 'z' }), vis(c4.map(([p, q]) => [p, 0.0905, q]), 0.0127, { axis: 'y' }));
  if (!l) v.add(vis(c4.map(([p, q]) => [0.088, p, q]), 0.0127, { axis: 'x' }), vis(c4.map(([p, q]) => [-0.088, p, q]), 0.0127, { axis: '-x' }), vis(c4.map(([p, q]) => [p, q, -0.088]), 0.0127, { axis: '-z' }), T(S.nameplate(0.07, 0.04), [0, 0, 0.0908]));
  v.add(S.lathe([[0, -0.111], [0.03, -0.111], [0.0325, -0.108], [0.0325, -0.09], [0.042, -0.082], [0.042, -0.076]], 'castIron', { seg: 32 }), vis([[0.024, -0.111, 0], [-0.024, -0.111, 0]], 0.0095, { axis: '-y', len: 0.004 }), cylE('y', -0.135, -0.11, 0.0125, 0, 0, 'steel', 22), bloc(-0.008, 0.008, -0.158, -0.134, -0.008, 0.008, 'steel', 0.001));
  api.part('17', fondre(v), [0.12, 0, 0]);
  const rb = { joint: '14', vis: '43', rond: '44', ecrou: '46' };
  // brides 13 et leurs boulons
  api.part('13', bride([-FL, 0, 0], X1), [0.0, 0, 0]); boulonner(api, l, rb, [-FL, 0, 0], X1, (k) => [0.05 + k * 0.05, 0, 0], true);
  api.part('13', bride([FL, 0, 0], X_), [0.26, 0, 0], { noLabel: true }); boulonner(api, l, rb, [FL, 0, 0], X_, (k) => [0.2 - k * 0.05, 0, 0], false);
  api.part('13', bride([0, 0, -FL], Z1), [0.12, 0, -0.14], { noLabel: true }); boulonner(api, l, rb, [0, 0, -FL], Z1, (k) => [0.12, 0, -0.08 + k * 0.05], false);
  // prise atmosphérique : réduction 3 × 2, mamelon, coude, épurateur à bain
  const zA = -0.302; api.part('9', reduction([0, 0, -FL - 0.031], Z_, R3, R2), [0.12, 0, -0.2]);
  api.part('10', tube([0, 0, -FL - 0.031 + 0.004], [0, 0, zA + A2 - 0.02], R2, 'black'), [0.12, 0, -0.26]);
  api.part('12', malleable([0, 0, zA], [Z1, Y1], A2, R2), [0.12, 0, -0.32]);
  const ep = G(S.lathe([[R2 * 0.9, A2 - 0.02], [R2, A2 - 0.02], [R2, 0.09], [0.045, 0.094], [0.094, 0.0965], [0.0995, 0.1], [0.0995, 0.1035], [0.097, 0.105], [0.097, 0.218], [0.0965, 0.222], [0.1, 0.2245], [0.1, 0.228], [0.096, 0.2305], [0.03, 0.235], [0, 0.2355]], 'grey', { seg: l ? 36 : 72 }), cylY(0.0045, 0.23, 0.252, 'zinc', 12), hexa(0.018, 0.2352, 0.24, 'zinc'), cylY(0.008, 0.24, 0.247, 'zinc', 16), ...[-1, 1].map((s) => T(S.box(0.019, 0.013, 0.003, 'zinc', { r: 0.0012 }), [s * 0.0135, 0.2475, 0], [0, 0, s * 0.55])));
  if (!l) for (let i = 0; i < 40; i++) ep.add(P(bloc(0.0968, 0.0974, 0.108, 0.114, -0.004, 0.004, 'black'), null, [0, (i * PI) / 20, 0]));
  api.part('5', T(fondre(ep), [0, 0, zA]), [0.12, 0.18, -0.32]);
  // boyau de 3 po vers la rampe, brides à 45 degrés
  const F = [0.81, -0.362, 0], w = [Q, -Q, 0], w_ = neg(w), eH = [0.42, 0, 0], eF = (k) => [0.5 + k * 0.04, -0.06 - k * 0.04, 0];
  api.part('15', grosBoyau(prise([FL + 0.031, 0, 0], X1), prise(plus(F, w, -0.031), w_), 0.051, R3 * 0.98, { ensemble: l, L1: 0.07 }), eH);
  api.part('13', bride(F, w), eF(0), { noLabel: true }); api.part('13', bride(F, w_), eF(2.6), { noLabel: true }); boulonner(api, l, rb, F, w, (k) => eF(1.3 + k * 1.2), false, { tour: PI / 4 });
  const CE = [0.972, -0.524, 0], A45 = 0.0552, CX = [1.2286, -0.524, 0], er = [0.72, -0.14, 0];
  api.part('42', tube(plus(F, w, 0.006), plus(CE, w_, A45 - 0.022), R3, 'black'), [0.64, -0.12, 0]);
  api.part('38', malleable(CE, [w_, X1], A45, R3), er);
  api.part('42', tube(plus(CE, X1, A45 - 0.024), plus(CX, X_, A3 - 0.024), R3, 'black'), [0.8, -0.14, 0], { noLabel: true });
  api.part('37', malleable(CX, [X1, X_, Z1, Z_], A3, R3), [0.88, -0.14, 0]);
  const h = R3 * 0.42, exp = (d, k) => [0.88 + d[0] * k, -0.14, d[2] * k];
  [X1, Z1, Z_].forEach((d, i) => api.part('36', reduction(plus(CX, d, A3), d, R3, RT[24]), exp(d, 0.08), { noLabel: i > 0 }));
  const k1 = coudeJic(plus(CX, X1, A3 + h), X1, Y1, 24, 24, { a: 0.046 }), k2 = coudeJic(plus(CX, Z1, A3 + h), Z1, Y1, 24, 24, { a: 0.046 }), k3 = coudeJic(plus(CX, Z_, A3 + h), Z_, [Q, 0, -Q], 24, 24, { a: 0.046, b: 0.04 });
  api.part('29', k1.o, exp(X1, 0.16)); api.part('29', k2.o, exp(Z1, 0.16), { noLabel: true }); api.part('25', k3.o, exp(Z_, 0.16));
  pr.vers_centre = k1.q; pr.vers_droite = k2.q; pr.vers_gauche = k3.q;
  // lecture de pression : sous le col côté filtres, tés, contacteur différentiel, robinet
  const pb = [-0.128, -0.053, 0], el = (k) => [0.1, -0.05 - k, 0];
  const j30 = droit(pb, Y_, 6), t1 = teJic(j30.q.p.toArray(), Y_, Z_, 6), t2 = teJic(t1.q1.p.toArray(), Y_, Z_, 6);
  api.part('30', j30.o, el(0.03)); api.part('24', t1.o, el(0.07)); api.part('24', t2.o, el(0.12), { noLabel: true });
  const p33 = t1.q2.p.toArray(); api.part('33', fondre(vers(p33, Z_, hexa(0.0185, 0.001, 0.0125, Z), cylY(0.0075, 0.012, 0.0155, Z, 14), hexa(0.0175, 0.015, 0.031, Z))), [0.1, -0.12, -0.06]);
  const p7 = plus(p33, Z_, 0.03), sw = G(vers(p7, Z_, cylY(RT[4], -0.006, 0.004, Z, 14), hexa(0.022, 0.002, 0.014, 'castAlu')), bloc(p7[0] - 0.019, p7[0] + 0.019, p7[1] - 0.016, p7[1] + 0.038, p7[2] - 0.066, p7[2] - 0.013, 'castAlu', 0.003), cylE('z', p7[2] - 0.0665, p7[2] - 0.0645, 0.0165, p7[0], p7[1] + 0.008, 'black', 24), vers([p7[0], p7[1] + 0.012, p7[2] - 0.04], Y1, cylY(0.0125, 0.025, 0.036, 'plastic', 18), hexa(0.02, 0.034, 0.045, 'plastic'), cylY(0.0085, 0.044, 0.058, 'plastic', 16)), T(S.nameplate(0.026, 0.02), [p7[0] + 0.0192, p7[1] + 0.012, p7[2] - 0.04], [0, PI / 2, 0]));
  api.part('7', fondre(sw), [0.1, -0.12, -0.12]);
  const p32 = [p7[0], p7[1] - 0.004, p7[2] - 0.066], j32 = coudeJic(p32, Z_, Y_, 6, 4, { a: 0.017 }); api.part('32', j32.o, [0.1, -0.12, -0.2]); pr.contact_diff = j32.q;
  const p22 = t2.q2.p.toArray(), cc = plus(p22, Z_, 0.019), e22 = plus(cc, Y_, 0.0125);
  api.part('22', fondre(vers(p22, Z_, hexa(0.0185, 0.001, 0.0115, Z)), S.rod(p22, cc, 0.0072, Z, 14), S.rod(cc, e22, 0.0072, Z, 14), T(new THREE.Mesh(new THREE.SphereGeometry(0.0078, 14, 10), mat(Z)), cc), vers(e22, Y_, maleJic(RJ[6], 0, Z))), [0.1, -0.19, -0.05]);
  const t3 = teJic(e22, Y_, X_, 6); api.part('24', t3.o, [0.1, -0.24, -0.05], { noLabel: true }); pr.lecture_1 = t3.q1; pr.lecture_2 = t3.q2;
  const p34 = t2.q1.p.toArray(); api.part('34', fondre(vers(p34, Y_, hexa(0.0185, 0.001, 0.0125, Z), hexa(0.0175, 0.0125, 0.0205, Z), cylY(RT[6], 0.02, 0.031, Z, 14))), el(0.17));
  const c6 = plus(p34, Y_, 0.0405); api.part('6', robinet(c6, Y_, Z1, Y_, RT[6], { L: 0.042, m: 'brass', Lv: 0.062, gaine: 'black' }), el(0.22));
  const j30b = droit(plus(c6, Y_, 0.021), Y_, 6); api.part('30', j30b.o, el(0.27), { noLabel: true }); pr.purge_lecture = j30b.q;
  const j30c = droit([0.126, -0.053, 0], Y_, 6); api.part('30', j30c.o, el(0.05), { noLabel: true }); pr.lecture_vanne = j30c.q;
  // purge du séparateur : raccord, té, coude tournant, purgeur à flotteur
  const ps = [XS, -0.4555, 0], j31 = droit(ps, Y_, 12, 8), ed = (k) => [-0.26, -0.08 - k, 0]; api.part('31', j31.o, ed(0));
  const tp = j31.q.p.toArray(), ct = plus(tp, Y_, 0.035), g = plus(ct, X_, 0.026), dr = plus(ct, X1, 0.026);
  api.part('21', fondre(vers(tp, Y_, hexa(0.0335, 0.001, 0.02, Z), cylY(0.0135, 0.018, 0.035, Z, 18)), S.rod(g, dr, 0.0135, Z, 18), T(S.box(0.0275, 0.0275, 0.0275, Z, { r: 0.004 }), ct), vers(g, X_, maleJic(RJ[12], 0, Z)), vers(dr, X1, maleJic(RJ[12], 0, Z))), ed(0.06)); pr.purge = nez(prise(g, X_));
  const cq = plus(dr, X1, 0.036), eq = plus(cq, Y_, 0.026);
  api.part('23', fondre(vers(dr, X1, hexa(0.0335, 0.001, 0.02, Z), cylY(0.0135, 0.018, 0.036, Z, 18)), S.rod(cq, eq, 0.0135, Z, 18), T(new THREE.Mesh(new THREE.SphereGeometry(0.0145, 18, 12), mat(Z)), cq), vers(eq, Y_, maleJic(RJ[12], 0, Z))), [-0.2, -0.1, 0]);
  api.part('35', fondre(vers(eq, Y_, hexa(0.0335, 0.001, 0.02, Z), hexa(0.0285, 0.02, 0.029, Z), cylY(RT[8], 0.028, 0.04, Z, 18))), [-0.2, -0.17, 0]);
  const yf = eq[1] - 0.03, xf = eq[0]; const fd = G(bloc(xf - 0.021, xf + 0.021, yf - 0.092, yf, -0.022, 0.022, 'castAlu', 0.005), T(new THREE.Mesh(new THREE.SphereGeometry(0.05, l ? 22 : 40, l ? 14 : 26), mat('castAlu')), [xf - 0.045, yf - 0.05, 0]), cylE('x', xf - 0.05, xf - 0.044, 0.0545, yf - 0.05, 0, 'castAlu', l ? 28 : 48), vis([0, 1, 2, 3].map((i) => [xf - 0.042, yf - 0.05 + Math.cos(i * PI / 2 + PI / 4) * 0.045, Math.sin(i * PI / 2 + PI / 4) * 0.045]), 0.006, { axis: 'x' }));
  api.part('2', fondre(fd), [-0.2, -0.26, 0]);
  const j26 = coudeJic([xf - 0.0205, yf - 0.014, 0.012], Z1, X_, 6, 4, { a: 0.022 }); api.part('26', T(j26.o, [0.0205, 0, 0]), [-0.2, -0.26, 0.08]); j26.q.p.x += 0.0205; pr.event_purgeur = j26.q;
  const j28 = coudeJic([xf + 0.0205, yf - 0.066, 0], X1, Y_, 12, 8, { a: 0.026 }); api.part('28', j28.o, [-0.12, -0.3, 0]); pr.purgeur = j28.q;
  return { view: { prises: pr, anchors: { vanne: V([0, 0, 0]), carre: V([0, -0.158, 0]) } } };
};
// ------------------------------------------------------------------------------------------------ P308
/** Origine : face libre du manchon arrière (air de mine auxiliaire), tuyau selon +X. */
export const P308 = (api, o = {}) => {
  const l = !!o.ensemble, m = 'black', E = [1.458, -0.322, -0.115], A45 = 0.0427, d = [-Q, Q, 0];
  const manchon = (x) => fondre(S.lathe([[R2 * 0.9, 0.0], [R2 + 0.001, 0], [0.0365, 0.0], [0.038, 0.002], [0.038, 0.084], [0.0365, 0.086], [R2 * 0.9, 0.086]], m, { axis: 'x', seg: l ? 24 : 44, pos: [x, 0, 0] }), S.lathe([[R2 * 0.9, 0.0005], [0, 0.0005]].reverse(), 'black', { axis: 'x', seg: 20, pos: [x, 0, 0] }));
  api.part('5', manchon(0), [-0.3, 0, 0]);
  api.part('10', tube([0.062, 0, 0], [0.367, 0, 0], R2, m), [-0.2, 0, 0]);
  api.part('1', robinet([0.41, 0, 0], X1, [0, 0.35, 0.94], X_, R2, { L: 0.13, m: 'brass', Lv: 0.2, gaine: 'safety' }), [-0.1, 0, 0]);
  api.part('9', tube([0.45, 0, 0], [0.577, 0, 0], R2, m), [0, 0, 0]);
  api.part('5', manchon(0.553), [0.08, 0, 0], { noLabel: true });
  const j4 = droit([0.639, 0, 0], X1, 32); api.part('4', j4.o, [0.16, 0, 0]);
  // clapet à ressort, mamelon de 4 po, coude 45, tuyau de 65 po, coude et raccord vers le haut
  const cl = plus(E, d, 0.19), hc = 0.078, bt = plus(cl, d, hc);
  const eC = [0.4, -0.1, 0];
  api.part('2', fondre(vers(cl, d, hexa(0.078, -hc, -hc + 0.028, 'brass'), hexa(0.078, hc - 0.028, hc, 'brass'), S.lathe([[0.036, -hc + 0.027], [0.05, -0.036], [0.0545, -0.03], [0.0545, 0.001], [0.053, 0.0022], [0.053, 0.0038], [0.0545, 0.005], [0.0545, 0.03], [0.05, 0.036], [0.036, hc - 0.027]], 'brass', { seg: l ? 26 : 48 }))), eC);
  api.part('8', tube(plus(E, d, A45 - 0.02), plus(cl, d, -hc + 0.012), R2, m), [0.46, -0.16, 0]);
  api.part('6', malleable(E, [d, X1], A45, R2, m), [0.5, -0.2, 0]);
  const x0 = E[0] + A45 - 0.021, x1 = x0 + 1.651; api.part('11', tube([x0, E[1], E[2]], [x1, E[1], E[2]], R2, m), [0.62, -0.2, 0]);
  const C = [x1 - 0.021 + A2, E[1], E[2]]; api.part('7', malleable(C, [X_, Y1], A2, R2, m), [0.78, -0.2, 0]);
  const j7 = droit(plus(C, Y1, A2 - 0.002), Y1, 32); api.part('4', j7.o, [0.78, -0.08, 0], { noLabel: true });
  // boyau de 2 po : écrou tournant côté raccord, bout fileté côté clapet
  const q = j4.q.p.toArray(), a = plus(q, X1, 0.05), b = plus(bt, d, 0.03);
  api.part('3', G(fondre(vers(q, X1, hexa(0.074, 0.001, 0.042, Z), cylY(0.034, 0.041, 0.046, Z, 28), hexa(0.066, 0.045, 0.052, Z)), vers(bt, d, cylY(R2, -0.018, 0.006, Z, 28), hexa(0.066, 0.004, 0.03, Z))), grosBoyau(prise(a, X1), prise(b, d), 0.0365, 0.028, { ensemble: l, L1: 0.05 })), [0.28, -0.02, 0]);
  return { view: { prises: { air_auxiliaire: prise([0, 0, 0], X_), sortie: j7.q } } };
};
// ------------------------------------------------------------------------------------------------ P310
/** Origine : axe de l'arbre, face supérieure du bloc (sous l'équerre). Crémaillères selon X. */
export const P310 = (api, o = {}) => {
  const l = !!o.ensemble, L = 0.05, W = 0.043, H = 0.079, g = G(bloc(-L, L, -H, 0, -W, W, 'castAlu', 0.0025)), pr = {}, ports = [];
  if (!l) g.add(...[[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => cylE('y', 0, 0.0004, 0.004, a * (L - 0.012), b * (W - 0.011), 'black', 14)), T(S.nameplate(0.075, 0.045, { material: 'inox' }), [-0.004, -0.045, W + 0.0008]));
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    const z = k * 0.0215, y = -0.036, x = s * L, e = s * (L + 0.034);
    g.add(cylE('x', x, e, 0.0165, y, z, 'steel', l ? 14 : 28), bloc(Math.min(e, e + s * 0.009), Math.max(e, e + s * 0.009), y - 0.0225, y + 0.0225, z - 0.0208, z + 0.0208, 'castAlu', 0.0012));
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) { const p = [0, y + a * 0.0165, z + b * 0.0148]; g.add(cylE('x', x, e, 0.0032, p[1], p[2], 'zinc', 8)); if (!l) g.add(vers([e + s * 0.009, p[1], p[2]], [s, 0, 0], visCreuse(0.0062, 0.004, 'zinc'))); }
    ports.push([[e + s * 0.009, y, z], [s, 0, 0], s]);
  }
  g.add(cylE('y', -0.002, 0.034, 0.0117, 0, 0, 'steel', 28), bloc(-0.0035, 0.0035, 0.006, 0.0342, 0.0095, 0.0121, 'black'));
  g.add(vers([-0.02, -0.03, W], Z1, hexa(0.0142, 0, 0.012, Z), cylY(0.0085, 0.012, 0.019, Z, 16), cylY(0.0035, 0.019, 0.023, Z, 10)));
  api.part('1', fondre(g), [0, 0.12, 0]);
  let i = 0, t = 0; for (const [p, d, s] of ports) {
    const c = coudeJic(p, d, Y_, 6, 4, { a: 0.0175, b: 0.0155 }); api.part('2', c.o, [d[0] * 0.09, 0, 0], { noLabel: i > 0 });
    const nom = `${s < 0 ? 'arriere' : 'avant'}_${p[2] > 0 ? 'droite' : 'gauche'}`;
    if (s < 0) { const q = teJic(c.q.p.toArray(), Y_, X_, 6); api.part('3', q.o, [-0.09, -0.09, 0], { noLabel: t++ > 0 }); pr[nom] = q.q1; pr[`${nom}_cote`] = q.q2; } else pr[nom] = c.q;
    i++;
  }
  return { view: { prises: pr, anchors: { arbre: V([0, 0.034, 0]) } } };
};
// ------------------------------------------------------------------------------------------------ P312
/** Origine : milieu de la face d'appui de la patte, contre le poteau ; patte face à +X, robinet vertical. */
export const P312 = (api, o = {}) => {
  const l = !!o.ensemble, t = 0.005, c = [0.043, 0, 0.055], C = M.rouge;
  const oreille = conge([[0.0005, 0.03], [0.05, 0.03, 0.02], [0.072, 0.055, 0.03], [0.05, 0.1], [0.0005, 0.1]], 0.006, l ? 4 : 10);
  api.part('2', fondre(tx(conge([[-0.03, -0.075, 0.01], [0.012, -0.075, 0.01], [0.03, -0.01], [0.1, 0.0], [0.1, 0.0025], [0.03, 0.045], [-0.03, 0.055]], 0.004).reverse(), t, C, { x: t / 2, trous: [conge([[-0.007, -0.052], [0.001, -0.052], [0.001, -0.018], [-0.007, -0.018]], 0.0038), conge([[-0.007, 0.0], [0.001, 0.0], [0.001, 0.036], [-0.007, 0.036]], 0.0038)] }), ty(oreille.reverse(), t, C, { y: 0, trous: [[c[0], c[2], 0.0137]] }), bloc(0, 0.045, -0.032, 0.0025, 0.0965, 0.1015, C, 0.0015)), [-0.1, -0.02, 0]);
  const r = RJ[12];
  api.part('4', fondre(vers([c[0], t / 2, c[2]], Y1, cylY(0.0132, -0.03, 0.001, Z, 20), hexa(0.0318, 0.0005, 0.009, Z), hexa(0.03, 0.0095, 0.018, Z), cylY(RT[12], 0.017, 0.031, Z, 20)), vers([c[0], -t / 2, c[2]], Y_, hexa(0.0318, 0.0002, 0.008, Z), cylY(r, 0.007, 0.026, Z, 20), maleJic(r, 0.02, Z))), [0, -0.07, 0]);
  const cy = 0.0205 + 0.043; api.part('1', robinet([c[0], cy, c[2]], Y1, X1, Z_, RT[12], { L: 0.086, m: 'brass', Lv: 0.13, gaine: 'black' }), [0, 0.06, 0]);
  const j = coudeJic([c[0], cy + 0.043, c[2]], Y1, Z_, 12, 12, { a: 0.031, b: 0.03 }); api.part('3', j.o, [0, 0.13, 0]);
  return { view: { prises: { entree: j.q, sortie: nez(prise([c[0], -t / 2 - 0.0205, c[2]], Y_)) } } };
};
