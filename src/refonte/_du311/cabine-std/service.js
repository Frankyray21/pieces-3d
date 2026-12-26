// P234 : compartiment de service (P236 en éclaté), dans le repère de la machine : côté droit (+Z), sous l'arrière de la cabine.
// P238 : clapet de décharge 150 psi. Origine : centre du corps ; cartouche vers +Y, comme posé dans P234.
import { S, G, T, P, V, PI, fondre, tole, conge, rect, bloc, cylE, bague, hss, pan, long2, collecte, monte, mem, lot, boulon, rond, ecr, droit, boutDroit, coudeJ, boutCoude, te, boutTe, bouchon, visse, J, repere, pose, prise, poser, prisesDe, XS, YS, XD, ZS, ov, plus, pliage } from './base.js';
import { M } from '../outils.js';
const R = 'rougeMRI', t = 0.0048, ZE = 1.0, SEM = YS(1420), TAB = 1.067;

/** Loquet encastré : cuvette ronde, barrette et serrure, face +Z. */
const loquet = (e) => mem('loquet' + e, () => [S.lathe([[0.038, 0], [0.038, 0.004], [0.0365, 0.006], [0.03, 0.006], [0.026, 0.002], [0.0, 0.002]], 'black', { axis: 'z', seg: e ? 16 : 32 }), S.box(0.019, 0.058, 0.008, 'black', { r: 0.003, pos: [0, 0, 0.007] }), S.cyl(0.0055, 0.004, 'zinc', { axis: 'z', seg: 12, pos: [0, -0.012, 0.011] })]);
/** Charnière à lame soudée, axe Y, demi-hauteur h. */
const gond = (e) => mem('gond' + e, () => [S.cyl(0.0085, 0.05, R, { seg: e ? 10 : 18, pos: [0, 0.0256, 0] }), S.cyl(0.0085, 0.05, R, { seg: e ? 10 : 18, pos: [0, -0.0256, 0] }), S.cyl(0.0045, 0.012, 'steel', { seg: 10, pos: [0, 0.056, 0] })]);

function bati(e) {
  const g = G(), A = (...o) => g.add(...o.flat(9)), n = e ? 3 : 6;
  const xR = XS(816), xC = XS(1167), xB = XS(905), xT = XS(768), yB = 0.4, yH = YS(1077), yA = YS(1412), yT = YS(1180), xF = XD(392);
  // portes : contours [x, y]
  const p1 = (d) => conge([[XS(853) - d, YS(1279) - d], [XS(1034) - d, YS(1279) - d, 0.03], [XS(1034) - d, YS(1407) - d], [XS(1142) + d, YS(1407) - d], [XS(1142) + d, YS(1101) + d], [XS(853) - d, YS(1101) + d]], 0.038, n);
  const p3 = (d) => conge([[-0.85 - d, 0.443 - d], [-0.409 + d, 0.443 - d], [-0.409 + d, 0.785 + d], [-0.85 - d, 0.785 + d]], 0.038, n), niche = conge([[XS(928), YS(1408)], [XS(1019), YS(1408)], [XS(1019), YS(1293)], [XS(928), YS(1293)]], 0.012, n);
  // face extérieure, d'une seule tôle ; pointe qui suit l'aile
  A(tole('z', [...conge([[xB, yB], [xC, yB], [xC, yH], [xR, yH], [xR, yT, 0.008], [xT, yT, 0.012], [xT + 0.001, yT - 0.014], [xB, yA]], 0, n)], ZE - t / 2, t, R, [p1(-0.014), niche, p3(-0.014)]));
  // pan coupé : moitié haute jusqu'au bout, moitié basse courte
  const a = [xC, ZE - t / 2], Lh = long2([xC, 1], [xF, ZS(430)]), dir = [(xF - xC) / Lh, (ZS(430) - 1) / Lh], b = [a[0] + dir[0] * Lh, a[1] + dir[1] * Lh], Lb = 0.155;
  const kp = Lh / (1295 - 1167), q1 = (1183 - 1167) * kp, q2 = (1277 - 1167) * kp, p2 = (d) => conge([[q1 - d, YS(1407) - d], [q2 + d, YS(1407) - d], [q2 + d, YS(1101) + d], [q1 - d, YS(1101) + d]], 0.038, n);
  A(pan(a, b, [[0, yB], [Lb, yB], [Lb, YS(1424)], [Lh, YS(1424)], [Lh, yH], [0, yH]], t, R, [p2(-0.014)]));
  // dessus à grande ouverture, fond, dos à redan, bouts
  const zi = ZS(413), zb = ZS(378), xe = xF;
  A(tole('y', [[xR, ZE], [xC, ZE], [xe, b[1]], [xe, zi + 0.004], [xR, zi + 0.004]], yH - t / 2, t, R, [conge([[XD(842), ZS(441)], [XD(842), ZS(535)], [XD(533), ZS(535)], [XD(452), ZS(455)], [XD(448), ZS(441)]], 0.012, n)]));
  A(tole('z', [[xR, yT - 0.17], [xe, yT - 0.17], [xe, yH], [xR, yH]].map(([x, y], i) => (i < 2 ? [x, 1.131] : [x, y])), zi + t / 2, t, R), tole('y', rect(-0.919, zb, xe, zi + t), 1.131 - t / 2, t, R));
  A(tole('z', [[xB, yB], [-0.254, yB], [-0.254, SEM], [-0.118, SEM], [-0.118, 1.131], [xB, 1.131]], zb + t / 2, t, R));
  A(tole('x', [[zi, 1.131], [b[1], 1.131], [b[1], yH], [zi, yH]], xe - t / 2, t, R), tole('x', [[zb, SEM], [b[1] + 0.03, SEM], [b[1] + 0.03, 1.131], [zb, 1.131]], xe - 0.03, t, R), tole('x', rect(zb, yB, ZE - 0.118, SEM), -0.254 - t / 2, t, R));
  A(tole('x', [[zb, yB], [ZE - t, yB], [ZE - t, yA], [zb, yA]], xB + t / 2, 0.0064, R), tole('x', rect(zi, yT, ZE - t, yH), xR + t / 2, t, R));
  A(tole('y', [[xR, ZE - t], [xT + 0.004, ZE - t], [xT + 0.004, zi + 0.12], [xR, zi + 0.02]], yT - t / 2, t, R));
  const f1 = [xT + 0.002, yT - 0.006], f2 = [xB, yA + 0.002], lp = Math.hypot(f2[0] - f1[0], f2[1] - f1[1]);
  A(T(G(S.box(lp, t, ZE - zi - 0.004 - t, R)), [(f1[0] + f2[0]) / 2, (f1[1] + f2[1]) / 2, (ZE + zi) / 2], [0, 0, Math.atan2(f2[1] - f1[1], f2[0] - f1[0])]));
  // fond et dessus du coffre des batteries, tablette des blocs hydrauliques, équerre des prises de pression
  for (const y of [yB + 0.004, SEM - 0.004]) A(tole('y', [[xB, zb], [-0.254, zb], [-0.254, ZE - 0.116], [xC, ZE - t], [xB, ZE - t]], y, 0.008, R));
  A(tole('y', [[-0.98, ZS(440)], [-0.98, ZE - t], [-0.42, ZE - t], [-0.29, 0.9], [-0.29, ZS(440)]], TAB - 0.0024, t, R, [conge([[-0.71, 0.752], [-0.505, 0.752], [-0.505, 0.812], [-0.71, 0.812]], 0.012, n)])); // lumière de passage des boyaux derrière les blocs : supposée, cachée par les portes
  // niche du coupe-batterie
  const x0 = XS(928), x1 = XS(1019), y0 = YS(1408), y1 = YS(1293), zn = ZS(488);
  A(tole('z', rect(x0, y0, x1, y1), zn, t, R), tole('x', rect(zn, y0 + 0.02, ZE - t, y1), x0, t, R), tole('x', rect(zn, y0 + 0.02, ZE - t, y1), x1, t, R), tole('y', rect(x0, zn, x1, ZE - t), y1, t, R), T(G(S.box(x1 - x0, t, ZE - zn, R)), [(x0 + x1) / 2, y0 + 0.012, (ZE + zn) / 2], [0.12, 0, 0]));
  // portes à coins arrondis, un peu en retrait, joint, loquets et charnières
  A(tole('z', p1(-0.004), ZE + 0.001, 0.004, R), tole('z', p3(-0.004), ZE + 0.001, 0.004, R), tole('z', p1(0.0002), ZE - 0.0016, 0.004, 'rubber', [p1(-0.0045)]), tole('z', p3(0.0002), ZE - 0.0016, 0.004, 'rubber', [p3(-0.0045)]), pan([a[0] - dir[1] * 0.0034, a[1] + dir[0] * 0.0034], [b[0] - dir[1] * 0.0034, b[1] + dir[0] * 0.0034], p2(-0.004), 0.004, R), pan([a[0] - dir[1] * 0.0008, a[1] + dir[0] * 0.0008], [b[0] - dir[1] * 0.0008, b[1] + dir[0] * 0.0008], p2(0.0002), 0.004, 'rubber', [p2(-0.0045)]));
  if (!e) A(tole('z', p1(0.0005), ZE - 0.0085, 0.006, 'rubber', [p1(-0.012)]), tole('z', p3(0.0005), ZE - 0.0085, 0.006, 'rubber', [p3(-0.012)]));
  for (const [x, y] of [[XS(882), YS(1235)], [-0.80, 0.705]]) A(T(G(loquet(e)), [x, y, ZE + 0.003]));
  const an = Math.atan2(-dir[1], dir[0]), sur = (s, y, d) => [a[0] + dir[0] * s - dir[1] * d, y, a[1] + dir[1] * s + dir[0] * d];
  A(T(G(loquet(e)), sur(q1 + 0.052, YS(1255), 0.0055), [0, an, 0]));
  for (const [x, y] of [[XS(1144), YS(1143)], [XS(1144), YS(1383)], [-0.404, 0.70], [-0.404, 0.52]]) A(T(G(gond(e)), [x, y, ZE + 0.007]));
  for (const y of [YS(1143), YS(1383)]) A(T(G(gond(e)), sur(q2 + 0.004, y, 0.0095)));
  // plaque support des électrovannes sur le dos (P236), socle des accumulateurs
  A(tole('z', rect(-0.80, 1.155, -0.12, 1.37), ZS(419), 0.008, R, []), tole('y', conge([[-0.86, ZS(385)], [-0.38, ZS(385)], [-0.38, ZS(480)], [-0.86, ZS(480)]], 0.02, n), SEM + 0.004, 0.0064, R, [ov(-0.62, ZS(433), 0.14, 0.02, 0.019, n)]));
  if (!e) A(bloc(-0.5, -0.47, yB + 0.008, yB + 0.05, ZE - 0.05, ZE - 0.02, R));
  return fondre(g);
}
const vanneGeo = (e) => mem('v3' + e, () => [ // sélecteur 3 voies : corps, tige, bobine carrée, connecteur DIN ; origine au centre du corps
  S.box(0.048, 0.062, 0.04, 'castAlu', { r: 0.002 }), S.nut(0.026, 0.01, 'zinc', { pos: [0, 0.036, 0] }), S.cyl(0.0205, 0.046, M.bobine, { seg: e ? 14 : 26, pos: [0, 0.064, 0] }), S.cyl(0.008, 0.012, 'zinc', { seg: 12, pos: [0, 0.093, 0] }), S.nut(0.02, 0.007, 'zinc', { pos: [0, 0.0905, 0] }), S.box(0.03, 0.03, 0.03, M.bobine, { r: 0.003, pos: [-0.008, 0.066, 0.032] }), S.cyl(0.0065, 0.014, M.bobine, { seg: 10, pos: [-0.008, 0.046, 0.036] })]);
const navetteGeo = () => mem('navette', () => [S.box(0.026, 0.044, 0.026, 'zinc', { r: 0.0015 }), S.nut(0.015, 0.004, 'zinc', { axis: 'z', pos: [0, 0, 0.0145] })]);
const tourn = () => [S.nut(0.0175, 0.012, 'zinc', { pos: [0, 0.006, 0] }), S.cyl(0.0062, 0.012, 'zinc', { seg: 12, pos: [0, 0.017, 0] }), S.nut(0.015, 0.007, 'zinc', { pos: [0, 0.0205, 0] })]; // 22 : femelle tournante (y = 0) à mâle NPT (y = 0,026)

export function P234(api, opts = {}) {
  const e = !!opts.ensemble, c = collecte(api, e), pr = {}, m1 = (l) => l[0];
  c.mets('15', bati(e), [0, 0, 0]);
  const d6 = () => [droit(6, 6)], n6 = [[0, boutDroit(6, 6), 0], [0, 1, 0]], c6 = () => [coudeJ(6, 6)], nc6 = [boutCoude(6, 6), [1, 0, 0]], te6 = () => [droitTe()], T6 = boutDroit(6, 6);
  const droitTe = () => fondre(S.nut(J[6] * 2.3, J[6] * 0.95, 'zinc', { pos: [0, J[6] * 0.7, 0] }), S.cyl(J[6] * 1.05, 0.012, 'zinc', { seg: 12, pos: [0, 0.012, 0] }), T(G(te(6)), [0, 0.006, 0])), bt = boutTe(6), nt = [[[0, bt.droit[1] + 0.006, 0], [0, 1, 0]], [[bt.cote[0], bt.cote[1] + 0.006, 0], [1, 0, 0]]];
  // ---- 11 : sept sélecteurs sur la plaque du dos. Orifice 1 = bas, 2 = avant (bas), 3 = haut ; répartition lue sur P510 et P236 :
  // té 27 : 1 et 3 de SOL1 et SOL2, 1 de SOL3 ; té 23 : 3 de SOL6 ; bouchon 30 : 2 de SOL4 ; navettes sous SOL6 (1) et SOL7 (2)
  const yv = 1.262, zv = ZS(419) + 0.004 + 0.0125 + 0.02, xs = Array.from({ length: 7 }, (_, i) => -0.662 + 0.0667 * i);
  const plan = [['27', '27', '29'], ['27', '27', '29'], ['24', '27', '29'], ['24', '29', '30'], ['24', '29', '29'], ['23', '29', '24'], ['24', '24', '24']] /* [3, 1, 2] */;
  xs.forEach((x, i) => {
    const N = i + 1; c.mets('11', T(G(vanneGeo(e)), [x, yv, zv]), [0, 0.1, 0.16]);
    if (!e) c.mets(i === 2 || i === 3 ? '37' : '35', S.bolt(0.0064, 0.06, 'zinc', { axis: 'z', pos: [x + 0.017, yv - 0.02, zv + 0.02] }), [0, 0.1, 0.3]);
    c.mets('15', bloc(x - 0.024, x + 0.024, yv - 0.031, yv + 0.031, zv - 0.0325, zv - 0.0202, R, 0.001), [0, 0, 0]);
    const [h, b, f] = plan[i];
    [[h, 'haut', [x + 0.004, yv + 0.014, zv + 0.02], [0, 0, 1], [0, 1, 0]], [f, 'avant', [x - 0.006, yv - 0.014, zv + 0.02], [0, 0, 1], [0, -1, 0]], [b, 'bas', [x, yv - 0.031, zv - 0.004], [0, -1, 0], [0, 0, 1]]].forEach(([r, k, p, d, s]) => {
      const ec = [0, d[1] * 0.12, d[2] * 0.26], nom = `ev${N}_${k}`;
      if (r === '24') pr[nom] = m1(monte(c, '24', 'c6', c6, p, d, s, ec, [nc6])); else if (r === '29') pr[nom] = m1(monte(c, '29', 'd6', d6, p, d, s, ec, [n6]));
      else if (r === '30') monte(c, '30', 'b6', () => [bouchon(6)], p, d, s, ec); else { const [u, v] = monte(c, r, 'te6', te6, p, d, s, ec, nt); pr[nom] = u; pr[nom + '2'] = v; }
    });
  });
  // ---- 10 : sélecteurs de circuit (navettes) : 22 sur le mâle, deux sorties 21 ou 20
  const navette = (nez, k, dA, dB, rA, rB) => {
    const D = V(nez.d), o0 = V(nez.p).addScaledVector(D, -0.0105); monte(c, '22', 'r22', tourn, o0, nez.d, null, D.toArray().map((v) => v * 0.2));
    const cc = o0.clone().addScaledVector(D, 0.024 + 0.013), Q = repere(cc, dA, D), ob = pose(G(navetteGeo()), Q); c.mets('10', ob, D.toArray().map((v) => v * 0.26));
    for (const [nom, d, r] of [['a', dA, rA], ['b', dB, rB]]) {
      const p = cc.clone().addScaledVector(V(d), 0.022), ec = D.clone().multiplyScalar(0.26).addScaledVector(V(d), 0.06).toArray();
      pr[`navette${k}_${nom}`] = r === '21' ? m1(monte(c, '21', 'd46', () => [droit(4, 6)], p, d, null, ec, [[[0, boutDroit(4, 6), 0], [0, 1, 0]]])) : m1(monte(c, '20', 'c46', () => [coudeJ(4, 6)], p, d, D, ec, [[boutCoude(4, 6), [1, 0, 0]]]));
    }
  };
  navette(pr.ev6_bas, 1, [1, 0, 0], [-1, 0, 0], '21', '20'); navette(pr.ev7_bas, 2, [1, 0, 0], [-1, 0, 0], '21', '21');
  // ---- 1 : vanne à bille #6 ORB sur son équerre ; 29 aux deux bouts, navette au bout arrière
  const vb = [-0.80, 1.262, zv + 0.012], g1 = G(S.box(0.052, 0.04, 0.034, 'steel', { r: 0.002, pos: vb }), S.cyl(0.0075, 0.02, 'steel', { seg: 14, pos: [vb[0], vb[1] + 0.03, vb[2]] }), S.nut(0.015, 0.006, 'zinc', { pos: [vb[0], vb[1] + 0.041, vb[2]] }));
  g1.add(S.tube([[vb[0], vb[1] + 0.037, vb[2]], [vb[0], vb[1] + 0.04, vb[2] + 0.02], [vb[0], vb[1] + 0.075, vb[2] + 0.04], [vb[0], vb[1] + 0.12, vb[2] + 0.05]], 0.005, 'red', { seg: 16 }), T(S.box(0.07, 0.006, 0.05, 'zinc'), [vb[0], vb[1] - 0.023, vb[2]]), bloc(vb[0] - 0.035, vb[0] + 0.035, vb[1] - 0.026, vb[1] + 0.04, vb[2] - 0.031, vb[2] - 0.025, 'zinc', 0.001));
  c.mets('1', fondre(g1), [-0.12, 0.05, 0.16]);
  for (const [k, d] of [['ar', -1], ['av', 1]]) pr[`vanne_${k}`] = m1(monte(c, '29', 'd6', d6, [vb[0] + d * 0.026, vb[1], vb[2]], [d, 0, 0], null, [d * 0.06 - 0.12, 0.05, 0.16], [n6]));
  navette(pr.vanne_ar, 3, [0, 1, 0], [0, -1, 0], '20', '21'); delete pr.vanne_ar;
  if (!e) for (const s of [-1, 1]) { c.mets('32', S.bolt(0.0064, 0.0254, 'zinc', { axis: 'z', pos: [vb[0] + s * 0.028, vb[1] + 0.032, vb[2] - 0.025] }), [0, 0.05, 0.28]); c.mets('40', S.bolt(0.0095, 0.1, 'zinc', { axis: 'y', pos: [vb[0] + s * 0.028, vb[1] - 0.0185, vb[2] + 0.018] }), [-0.12, 0.2, 0.16]); }
  // ---- 4 : clapet P238 à droite de la plaque, assez à gauche pour que son té et son boyau tiennent derrière le pan coupé
  const pc = [xs[6] + 0.054, yv - 0.02, zv - 0.004], cl = poser(api, 'P238', pc, null, opts); c.mets('4', cl, [0.1, 0.1, 0.16]); cl.updateMatrixWorld(true); const pq = prisesDe(cl);
  for (const [k, r] of [['1', '27'], ['2', '29']]) { const q = pq[k]; if (r === '27') { const [u, v] = monte(c, '27', 'te6', te6, q.p, q.d, [0, 0, 1], [0.1, 0.1, 0.26], nt); pr.clapet_1 = u; pr.clapet_12 = v; } else pr.clapet_2 = m1(monte(c, '29', 'd6', d6, q.p, q.d, null, [0.1, 0.0, 0.16], [n6])); }
  if (!e) c.mets('36', S.bolt(0.0064, 0.114, 'zinc', { axis: 'z', pos: [pc[0] + 0.011, pc[1] - 0.014, pc[2] + 0.0165] }), [0.1, 0.1, 0.3]);
  // ---- blocs de la tablette : 14 (pressostats), 13 (prises de pression), 12 (desserrage de frein)
  const z0 = ZS(487), z1 = ZS(526), X14 = [XD(682), XD(547)], X13 = [XD(733), XD(684)], X12 = [XD(765), XD(735)], Yb = 1.199, zm = (z0 + z1) / 2, py = [561, 582, 603, 625, 646, 667].map(XD);
  const perce = (x, y, z, d) => pose(G(mem('perce', () => [S.ring(0.0098, 0.0062, 0.0012, 'steel', { seg: 16 }), S.cyl(0.0062, 0.0014, 'black', { seg: 12 })])), repere([x, y, z], d));
  c.mets('14', fondre(bloc(X14[0], X14[1], TAB, Yb, z0, z1, 'steel', 0.002), e ? null : py.map((x) => perce(x + 0.012, 1.10, z1, [0, 0, 1]))), [0, 0.1, 0.34]); c.mets('13', bloc(X13[0], X13[1], TAB, Yb - 0.01, ZS(500), z1, 'steel', 0.002), [-0.06, 0.1, 0.34]); c.mets('12', bloc(X12[0], X12[1], TAB, 1.135, ZS(447), z1, 'steel', 0.002), [-0.14, 0.1, 0.34]);
  const presso = () => mem('presso', () => [S.nut(0.0245, 0.014, 'zinc', { pos: [0, 0.009, 0] }), S.cyl(0.0085, 0.004, 'zinc', { seg: 14, pos: [0, 0.002, 0] }), S.lathe([[0.0118, 0.016], [0.0118, 0.034], [0.0095, 0.037], [0, 0.037]], 'zinc', { seg: e ? 12 : 20 }), S.box(0.016, 0.022, 0.0135, 'plastic', { r: 0.002, pos: [0, 0.047, 0] }), S.box(0.0085, 0.006, 0.003, 'plastic', { pos: [0, 0.05, 0.008] })]);
  const psi = [['8', py[0], ZS(497)], ['9', py[0], ZS(516)], ['7', py[1], zm], ['6', py[2], zm], ['5', py[3], zm], ['5', py[4], zm], ['5', py[5], zm]];
  psi.forEach(([r, x, z], i) => { c.mets(r, T(G(presso()), [x, Yb, z]), [0, 0.22, 0.34]); pr[`pressostat_${i + 1}`] = prise([x, Yb + 0.058, z], [0, 1, 0]); });
  const a46 = () => [droit(4, 6)], na = [[0, boutDroit(4, 6), 0], [0, 1, 0]], XT = [...py.map((x) => [x, z0, 1.165]), [XD(697), ZS(500), 1.155], [XD(721), ZS(500), 1.155]];
  XT.forEach(([x, z, y], i) => { pr[`bloc_pression_${i + 1}`] = m1(monte(c, '28', 'd64', a46, [x, y, z], [0, 0, -1], null, [0, 0.1, 0.24], [na])); });
  // 2 : prises de mesure #4 ORB à capuchon moleté, à travers l'équerre
  const mes = () => [S.cyl(0.006, 0.012, 'zinc', { seg: 12, pos: [0, 0.004, 0] }), S.nut(0.017, 0.007, 'zinc', { pos: [0, 0.0135, 0] }), S.lathe([[0, 0.017], [0.0068, 0.017], [0.0068, 0.024], [0.0088, 0.0245], [0.0088, 0.038], [0.0078, 0.0395], [0, 0.0395]], 'black', { seg: e ? 12 : 20 })];
  XT.forEach(([x, , y], i) => { monte(c, '2', 'mes' + e, mes, [x, y, z1], [0, 0, 1], null, [0, 0.1, 0.5]); pr[`mesure_${i + 1}`] = prise([x, y, z1 + 0.0395], [0, 0, 1]); });
  c.mets('15', tole('z', conge([[X13[0] - 0.012, TAB], [X14[1] + 0.012, TAB], [X14[1] + 0.012, Yb + 0.004], [X13[0] - 0.012, Yb + 0.004]], 0.006, 3), z1 + 0.0075, 0.0032, R, XT.map(([x, , y]) => [x, y, 0.0105])), [0, 0.1, 0.42]);
  if (!e) {
    for (const [r, l] of [['35', [[X14[0] + 0.012, 1.08], [X14[1] - 0.012, 1.08]]], ['33', [[X13[0] + 0.007, 1.08], [X13[1] - 0.007, 1.08]]]]) for (const [x, y] of l) { c.mets(r, S.bolt(0.0064, 0.089, 'zinc', { axis: 'z', pos: [x, y, z1 + 0.0092] }), [0, 0.1, 0.6]); c.mets('48', S.nut(0.0111, 0.0065, 'zinc', { axis: 'z', pos: [x, y, (r === '33' ? ZS(500) : z0) - 0.0035] }), [0, 0.1, 0.2]); }
    for (const [x, y] of [[X14[0] + 0.012, 1.18], [X14[1] - 0.012, 1.18]]) c.mets('48', S.nut(0.0111, 0.0065, 'zinc', { axis: 'z', pos: [x, y, z0 - 0.0035] }), [0, 0.1, 0.2]);
    for (const x of [X12[0] + 0.008, X12[1] - 0.008]) for (const z of [ZS(451), ZS(522)]) c.mets('34', S.bolt(0.0064, 0.076, 'zinc', { pos: [x, 1.135, z] }), [-0.14, 0.24, 0.34]);
    for (const x of [xs[0] - 0.05, xs[6] + 0.035]) for (const [r, o, d] of [['41', S.washer(0.0085, 0.0034, 0.0016, 'zinc', { axis: 'z', pos: [x, 1.17, ZS(419) + 0.0048] }), 0.22], ['44', S.washer(0.0062, 0.0034, 0.0016, 'zinc', { axis: 'z', pos: [x, 1.17, ZS(419) + 0.0066] }), 0.25]]) c.mets(r, o, [0, 0.1, d]);
  }
  // bloc 12 : 24, 29, 29 (dessus), 25 + 19 + 17 + 16 (bout, #12), coude réduit
  const xm = (X12[0] + X12[1]) / 2, zt = [457, 476, 496, 516].map(ZS);
  pr.frein_1 = m1(monte(c, '24', 'c6', c6, [xm, 1.135, zt[0]], [0, 1, 0], [-1, 0, 0], [-0.14, 0.2, 0.34], [nc6]));
  pr.frein_2 = m1(monte(c, '29', 'd6', d6, [xm, 1.135, zt[1]], [0, 1, 0], null, [-0.14, 0.2, 0.34], [n6])); pr.frein_3 = m1(monte(c, '29', 'd6', d6, [xm, 1.135, zt[3]], [0, 1, 0], null, [-0.14, 0.2, 0.34], [n6]));
  pr.frein_4 = m1(monte(c, '29', 'd6', d6, [xm, 1.135, zt[2]], [0, 1, 0], null, [-0.14, 0.2, 0.34], [n6])); // frein_3 = SOL3, 4 = SOL2, 2 = SOL1, 1 (coude) = P3 de P260
  const n25 = m1(monte(c, '25', 'c12', () => [coudeJ(12, 12)], [X12[0], 1.1, ZS(470)], [-1, 0, 0], [0, 0, 1], [-0.24, 0.1, 0.34], [[boutCoude(12, 12), [1, 0, 0]]]));
  const s19 = V(n25.p).addScaledVector(V(n25.d), -0.022).toArray(), [u19, v19] = monte(c, '19', 'te12', () => [te(12)], s19, n25.d, [0, -1, 0], [-0.24, 0.1, 0.4], [[boutTe(12).droit, [0, 1, 0]], [boutTe(12).cote, [1, 0, 0]]]);
  pr.frein_accu = u19;
  const s17 = V(v19.p).addScaledVector(V(v19.d), -0.02).toArray(), n17 = m1(monte(c, '17', 'red126', () => [S.nut(0.0315, 0.02, 'zinc', { pos: [0, 0.01, 0] }), T(G(droit(6, 6)), [0, 0.018, 0])], s17, v19.d, null, [-0.24, 0.02, 0.4], [[[0, 0.018 + T6, 0], [0, 1, 0]]]));
  monte(c, '16', 'cap6', () => [S.nut(0.0172, 0.014, 'zinc', { pos: [0, 0.007, 0] }), S.cyl(0.0072, 0.002, 'zinc', { seg: 14, pos: [0, 0.015, 0] })], V(n17.p).addScaledVector(V(n17.d), -0.0115).toArray(), n17.d, null, [-0.24, -0.06, 0.4]);
  // ---- 3 : accumulateurs à piston, colliers fendus, coude #12-06 et té tournant
  [[ZS(407), 1], [ZS(455), 2]].forEach(([z, k]) => {
    const r = 0.034, ya = YS(1398), x0 = -0.845, x1 = -0.375, g = G(S.lathe([[0, x0], [r * 0.9, x0], [r, x0 + 0.004], [r, x1 - 0.004], [r * 0.9, x1], [0.012, x1], [0.012, x1 + 0.02], [0, x1 + 0.02]], 'black', { axis: 'x', seg: e ? 18 : 36, pos: [0, ya, z] }), T(S.nut(0.044, 0.012, 'zinc', { axis: 'x' }), [x0 - 0.005, ya, z]));
    for (const x of [-0.745, -0.475]) { g.add(tole('x', [[z - 0.0515, SEM + 0.0075], [z + 0.0515, SEM + 0.0075], [z + 0.0515, ya - 0.0008], ...Array.from({ length: 9 }, (_, i) => [z + 0.0345 * Math.cos((-PI * i) / 8), ya - 0.0008 + 0.0345 * Math.sin((-PI * i) / 8)]), [z - 0.0515, ya - 0.0008]], x, 0.032, M.polymere), tole('x', [[z + 0.0515, ya + 0.0008], [z + 0.0515, ya + 0.045], [z - 0.0515, ya + 0.045], [z - 0.0515, ya + 0.0008], ...Array.from({ length: 9 }, (_, i) => [z - 0.0345 * Math.cos((PI * i) / 8), ya + 0.0008 + 0.0345 * Math.sin((PI * i) / 8)])], x, 0.032, M.polymere), bloc(x - 0.016, x + 0.016, ya + 0.045, ya + 0.048, z - 0.05, z + 0.05, 'zinc', 0.001), S.boltSet([-0.043, 0.043].map((q) => [x, ya + 0.048, z + q]), 0.0064, e ? 0 : 0.09, 'zinc')); }
    c.mets('3', fondre(g), [-0.55, 0, -0.1]);
    const n26 = m1(monte(c, '26', 'c126', () => [coudeJ(12, 6)], [x0 - 0.011, ya, z], [-1, 0, 0], [0, 1, 0], [-0.62, 0, -0.1], [[boutCoude(12, 6), [1, 0, 0]]])), s = V(n26.p).addScaledVector(V(n26.d), -0.0115).toArray();
    const [u, v] = monte(c, '18', 'tt6', () => [te(6)], s, n26.d, [-1, 0, 0], [-0.62, 0.07, -0.1], [[bt.droit, [0, 1, 0]], [bt.cote, [1, 0, 0]]]); pr[`accu_${k}_haut`] = u; pr[`accu_${k}_cote`] = v;
  });
  // 38, 45, 42 : vis de 5/16 po (la liste donne 0 pour 38 et dix rondelles : vis montrées sans repère) des plaques du dos et du socle
  if (!e) for (const [p, a] of [...[[-0.79, 1.36], [-0.79, 1.165], [-0.13, 1.36], [-0.13, 1.165], [-0.46, 1.36], [-0.46, 1.165]].map(([x, y]) => [[x, y, ZS(419) + 0.004], [0, 0, 1]]), ...[[-0.85, ZS(393)], [-0.85, ZS(476)], [-0.39, ZS(393)], [-0.39, ZS(476)]].map(([x, z]) => [[x, SEM + 0.0072, z], [0, 1, 0]])]) {
    c.mets('42', pose(G(S.washer(0.0087, 0.0042, 0.0016, 'zinc', { pos: [0, 0.0008, 0] })), repere(p, a)), V(a).multiplyScalar(0.1).toArray()); c.mets('45', pose(G(S.washer(0.0068, 0.0042, 0.002, 'zinc', { pos: [0, 0.0026, 0] })), repere(p, a)), V(a).multiplyScalar(0.13).toArray()); c.mets(null, pose(G(S.bolt(0.0079, 0.019, 'zinc', { pos: [0, 0.0036, 0] })), repere(p, a)), V(a).multiplyScalar(0.17).toArray());
  }
  // ---- 31 : batteries de 12 V (groupe 31) et leur bride 39, 43, 46, 47 ; coupe-batterie dans la niche
  if (!e) [XS(957), XS(1057)].forEach((x, i) => { const w = 0.173, l = 0.32, h = 0.215, z = 0.79, y = 0.41; c.mets('31', fondre(bloc(x - w / 2, x + w / 2, y, y + h * 0.88, z - l / 2, z + l / 2, 'plastic', 0.005), bloc(x - w / 2 - 0.002, x + w / 2 + 0.002, y + h * 0.86, y + h, z - l / 2 - 0.002, z + l / 2 + 0.002, 'black', 0.006), [-1, 1].map((s) => [S.cyl(0.014, 0.006, i ? 'red' : 'plastic', { seg: 16, pos: [x + s * 0.05, y + h + 0.003, z + 0.12] }), S.cyl(0.0048, 0.022, 'zinc', { seg: 12, pos: [x + s * 0.05, y + h + 0.014, z + 0.12] })])), [0, -0.1, 0.5]); });
  [[XS(1113), 0.90], [XS(1113), 0.68], [XS(925) - 0.02, 0.62]].forEach(([x, z]) => { if (e) return; const y = 0.408; c.mets('39', S.bolt(0.0095, 0.032, 'zinc', { pos: [x, y + 0.0065, z] }), [0, 0.1, 0.4]); c.mets('43', S.washer(0.0105, 0.005, 0.002, 'zinc', { pos: [x, y + 0.0055, z] }), [0, 0.06, 0.4]); c.mets('46', S.washer(0.0092, 0.005, 0.0024, 'zinc', { pos: [x, 0.3985, z] }), [0, -0.05, 0]); c.mets('47', S.nut(0.0143, 0.0083, 'zinc', { pos: [x, 0.393, z] }), [0, -0.09, 0]); });
  const cx = XS(968), cy = YS(1330), zn = ZS(488);
  const cb = G(tole('z', conge([[cx - 0.034, cy - 0.022], [cx - 0.022, cy - 0.044], [cx + 0.022, cy - 0.044], [cx + 0.034, cy - 0.022], [cx + 0.034, cy + 0.022], [cx + 0.022, cy + 0.044], [cx - 0.022, cy + 0.044], [cx - 0.034, cy + 0.022]], 0.004, 3), zn + 0.02, 0.034, 'black'), cylE('z', zn + 0.036, zn + 0.1, 0.017, cx, cy, 'black', 20), tole('z', conge([[cx - 0.048, cy], [cx, cy - 0.013], [cx + 0.048, cy], [cx, cy + 0.013]], 0.004, 3), zn + 0.106, 0.014, 'red'), S.boltSet([[cx - 0.027, cy + 0.0, zn + 0.037], [cx + 0.027, cy, zn + 0.037]], 0.0064, 0, 'zinc', { axis: 'z' }));
  c.mets('15', fondre(cb), [0, 0, 0.3]);
  if (!e) for (const [x, y] of [[XS(928) + 0.01, YS(1300)], [XS(1019) - 0.01, YS(1300)], [XS(928) + 0.01, YS(1395)], [XS(1019) - 0.01, YS(1395)]]) { c.mets('49', S.nut(0.0143, 0.01, 'zinc', { axis: '-z', pos: [x, y, zn - 0.0075] }), [0, 0, -0.12]); }
  if (!e) for (const s of [-1, 1]) { c.mets('49', S.nut(0.0143, 0.01, 'zinc', { pos: [vb[0] + s * 0.028, vb[1] - 0.031, vb[2] + 0.018] }), [-0.12, -0.02, 0.16]); c.mets('43', S.washer(0.0105, 0.005, 0.002, 'zinc', { pos: [vb[0] + s * 0.028, vb[1] - 0.0195, vb[2] + 0.018] }), [-0.12, 0.12, 0.16]); }
  // ---- 50 : deux équerres vers le châssis (support de la boîte de jonction) ; 53, 51, 52, 54
  [XD(598), XD(753)].forEach((x) => {
    const w = 0.04, z = ZS(378), y = YS(1353), zf = ZS(190);
    c.mets('50', fondre(T(G(S.extrude(pliage([[zf, y], [z - 0.0032, y], [z - 0.0032, 1.121]], 0.0064, 0.012), w, R)), [x, 0, 0], [0, -PI / 2, 0]), tole('x', [[z - 0.006, y + 0.003], [z - 0.006, y + 0.075], [z - 0.11, y + 0.003]].reverse(), x, 0.0064, R)), [0, 0, -0.35]);
    if (e) return;
    const yb = 1.092, d = 0.0111; c.mets('53', S.bolt(d, 0.032, 'zinc', { axis: '-z', pos: [x, yb, z - 0.0085] }), [0, 0, -0.5]); c.mets('51', S.washer(0.0117, 0.0058, 0.002, 'zinc', { axis: 'z', pos: [x, yb, z - 0.0075] }), [0, 0, -0.45]); c.mets('51', S.washer(0.0117, 0.0058, 0.002, 'zinc', { axis: 'z', pos: [x, yb, z + 0.006] }), [0, 0, 0.05]); c.mets('52', S.washer(0.0095, 0.0058, 0.0026, 'zinc', { axis: 'z', pos: [x, yb, z + 0.0083] }), [0, 0, 0.09]); c.mets('54', S.nut(0.0159, 0.0095, 'zinc', { axis: 'z', pos: [x, yb, z + 0.0144] }), [0, 0, 0.13]);
  });
  c.fin(['15', '12']);
  // noms d'après le numéro d'orifice (P510) : evN_1, evN_2, evN_3, « b » = seconde sortie du té ; clapet_p1 (bout), clapet_p2 / p2b (côté)
  xs.forEach((_, i) => [['bas', '1'], ['avant', '2'], ['haut', '3']].forEach(([a, k]) => { const o = pr[`ev${i + 1}_${a}`]; if (!o) return; pr[`ev${i + 1}_${k}`] = o; const b = pr[`ev${i + 1}_${a}2`]; if (b) pr[`ev${i + 1}_${k}b`] = b; else pr[`ev${i + 1}_${a}2`] = o; }));
  pr.clapet_p1 = pr.clapet_2; pr.clapet_p2 = pr.clapet_1; pr.clapet_p2b = pr.clapet_12; pr.clapet_3 = pr.clapet_2; // clapet_3 : ancien nom, P238 n'a que deux orifices raccordés
  return { view: { dir: [0.75, 0.45, 1], prises: pr } };
}

/** P238 : corps en fonte 3 orifices, cartouche réglable. */
export function P238(api, { ensemble: e = false } = {}) {
  const w = 0.03, h = 0.052, d = 0.033, seg = e ? 12 : 28;
  const face = (p, q) => pose(G(S.ring(0.0118, 0.0086, 0.0012, 'steel', { seg }), S.cyl(0.0086, 0.0014, 'black', { seg })), repere(p, q));
  const g = G(S.box(w, h, d, M.fonteN, { r: 0.0018 })); if (!e) g.add(face([w / 2, 0.006, 0], [1, 0, 0]), face([0, -h / 2, 0], [0, -1, 0]), face([0, 0.006, d / 2], [0, 0, 1]), S.ring(0.0048, 0.0034, 0.0008, 'steel', { axis: 'z', pos: [0.011, -0.014, d / 2] }));
  api.part('2', fondre(g), [0, -0.05, 0]);
  api.part('1', T(G(S.lathe([[0.0075, -0.03], [0.0075, -0.002], [0.0135, 0], [0.0135, 0.003], [0.0108, 0.004]], 'zinc', { seg }), S.nut(0.0238, 0.012, 'zinc', { pos: [0, 0.009, 0] }), S.lathe([[0, 0.014], [0.0102, 0.014], [0.0102, 0.026], [0.009, 0.028], [0, 0.028]], 'zinc', { seg }), S.nut(0.0143, 0.006, 'zinc', { pos: [0, 0.031, 0] }), S.lathe([[0, 0.032], [0.0042, 0.032], [0.0042, 0.047], [0.0037, 0.0478], [0.002, 0.0478], [0.002, 0.044], [0, 0.044]], 'zinc', { seg })), [0, h / 2, 0]), [0, 0.06, 0]);
  return { view: { dir: [0.6, 0.45, 1], prises: { 1: prise([w / 2, 0.006, 0], [1, 0, 0]), 2: prise([0, -h / 2, 0], [0, -1, 0]), 3: prise([0, 0.006, d / 2], [0, 0, 1]) } } };
}
void [P, bague, hss, lot, boulon, rond, ecr, visse, plus];
