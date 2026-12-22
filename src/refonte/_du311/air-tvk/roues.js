// Version à roues : P482/P484 filtre à air et séparateur d'eau, P486 vanne papillon à actionneur, P462 vanne de dérivation.
import { S, THREE, M, G, T, P, V, PI, rad, fondre, tz, tx, ty, bloc, vis, visDir, bague, cylE, conge, rr, arc, trousC, cercle, poser, prisesDe, vers, plus, hexa, cylY, mat, prise, nez, neg, RT, RJ, FM, Z, tube, malleable, reduction, bride, droit, coudeJic, robinet, visCreuse } from './fer.js';
import { fonte } from '../annexes-tvk/pieces.js';
import { filtre, joint, bride20, tirant, TIR, DEMI } from './filtres.js';
import { boulonner, A3 } from './admission.js';
const R3 = RT[48], X1 = [1, 0, 0], X_ = [-1, 0, 0], Y1 = [0, 1, 0], Y_ = [0, -1, 0], Z1 = [0, 0, 1], Z_ = [0, 0, -1], Q = Math.SQRT1_2;
/** Demi-manchon soudé sur un tuyau : rend l'objet et l'orifice. */
const piquage = (p, d, r) => ({ o: vers(p, d, S.lathe([[r * 1.5, -0.006], [r * 1.5, 0.016], [r * 1.42, 0.0175], [r, 0.0175], [r, 0.004]], 'black', { seg: 22 }), S.torus(r * 1.55, 0.0025, 'black', { pos: [0, 0.0005, 0] })), p: plus(p, d, 0.0175) });
const bouchonCarre = (p, d, r, m = FM) => fondre(vers(p, d, cylY(r, -r, r * 0.35, m, 20), bloc(-r * 0.62, r * 0.62, r * 0.3, r * 1.5, -r * 0.62, r * 0.62, m, r * 0.12)));
// ------------------------------------------------------------------------------------------------ P486
/** Origine : centre du papillon, tuyau selon Z ; actionneur dessous (comme sur P430). */
export const P486 = (api, o = {}) => {
  const l = !!o.ensemble, sg = l ? 32 : 64, g = G();
  g.add(S.lathe([[0.041, -0.0215], [0.058, -0.0215], [0.06, -0.019], [0.063, -0.0185], [0.0655, -0.016], [0.0655, -0.006], [0.0625, -0.0045], [0.0625, 0.0045], [0.0655, 0.006], [0.0655, 0.016], [0.063, 0.0185], [0.06, 0.019], [0.058, 0.0215], [0.041, 0.0215]], 'castIron', { axis: 'z', seg: sg }), S.lathe([[0.0395, -0.0228], [0.053, -0.0228], [0.053, -0.0212], [0.041, -0.0205], [0.041, 0.0205], [0.053, 0.0212], [0.053, 0.0228], [0.0395, 0.0228], [0.0395, -0.0228]], 'black', { axis: 'z', seg: sg }));
  g.add(S.lathe([[0, -0.0035], [0.036, -0.0025], [0.0398, 0], [0.036, 0.0025], [0, 0.0035]], 'inox', { axis: 'z', seg: sg }), cylE('y', -0.04, 0.04, 0.0075, 0, 0, 'inox', 18));
  g.add(cylE('y', 0.058, 0.112, 0.0215, 0, 0, 'castIron', 28), cylE('y', -0.17, -0.058, 0.0215, 0, 0, 'castIron', 28), T(tz(rr(0.074, 0.074, 0.008), 0.018, 'castIron', { bevel: 0.001 }), [0, -0.172, 0], [PI / 2, 0, 0]));
  api.part('3', fondre(g), [0, 0.12, 0]);
  // support plié en caisson, corps extrudé à piston double, couvercles, axe à carré
  const a = G(tx([...rr(0.114, 0.05, 0.012, 5, 0, -0.2065)], 0.066, 'black', { trous: [rr(0.104, 0.04, 0.008, 4, 0, -0.2065).reverse()] }), vis([[-0.025, -0.186, -0.025], [0.025, -0.186, -0.025], [-0.025, -0.186, 0.025], [0.025, -0.186, 0.025]], 0.008, { axis: '-y' }), cylE('y', -0.232, -0.18, 0.008, 0, 0, 'steel', 16));
  const y = -0.282, c = conge([[-0.041, -0.05], [-0.018, -0.05], [-0.015, -0.046], [0.015, -0.046], [0.018, -0.05], [0.041, -0.05], [0.0455, -0.044], [0.0455, 0.044], [0.041, 0.05], [0.018, 0.05], [0.015, 0.046], [-0.015, 0.046], [-0.018, 0.05], [-0.041, 0.05], [-0.0455, 0.044], [-0.0455, -0.044]], 0.004);
  a.add(T(tz(c, 0.156, 'castAlu', { bevel: 0.0008 }), [0, y, 0]));
  for (const s of [-1, 1]) { a.add(T(P(fonte([[0, 0.044, 0.0375, 0.35], [0.014, 0.0435, 0.037, 0.35], [0.025, 0.041, 0.035, 0.35], [0.0265, 0.036, 0.03, 0.4], [0.0266, 0.002, 0.002, 1]].reverse(), 'castAlu', 40), null, [s * PI / 2, 0, 0]), [0, y, s * 0.078])); if (!l) a.add(vis([[0.032, y + 0.026], [-0.032, y + 0.026], [0.032, y - 0.026], [-0.032, y - 0.026]].map(([p, q]) => [p, q, s * 0.1045]), 0.006, { axis: s > 0 ? 'z' : '-z', tete: 'socket', rondelle: false }), T(S.box(0.05, 0.012, 0.002, 'black'), [0, y, s * 0.1052]), T(S.box(0.012, 0.05, 0.002, 'black'), [0, y, s * 0.1052])); }
  a.add(cylE('y', y - 0.062, y - 0.049, 0.013, 0, 0, 'plastic', 20), T(S.box(0.03, 0.008, 0.01, 'safety', { r: 0.002 }), [0, y - 0.064, 0]));
  api.part('1', fondre(a), [0, -0.14, 0]);
  // électrovanne NAMUR sur la face avant (+X), bobine à l'arrière
  const e = G(bloc(0.0455, 0.076, y - 0.021, y + 0.021, -0.07, 0.05, M.bobine, 0.003), bloc(0.0455, 0.07, y - 0.018, y + 0.018, -0.088, -0.07, M.bobine, 0.002), bloc(0.046, 0.074, y - 0.014, y + 0.036, -0.122, -0.088, M.bobine, 0.004), cylE('y', y + 0.036, y + 0.054, 0.008, 0.06, -0.105, 'black', 16), bloc(0.0465, 0.0735, y + 0.004, y + 0.03, -0.146, -0.122, 'plastic', 0.003), cylE('z', -0.128, -0.12, 0.009, 0.06, y - 0.005, 'zinc', 14), vis([[0.076, y + 0.013, -0.045], [0.076, y - 0.013, 0.035]], 0.005, { axis: 'x', tete: 'socket', rondelle: false }));
  const pr = {}; [['3', -0.034], ['1', -0.008], ['5', 0.018]].forEach(([n, z]) => { e.add(vers([0.061, y - 0.021, z], Y_, bague(0.0095, 0.0066, 0, 0.0006, 'zinc', 'y', [0, 0, 0], 18), S.lathe([[0.0066, 0.0003], [0, 0.0003]], 'black', { seg: 14 }))); pr[`orifice_${n}`] = prise([0.061, y - 0.021, z], Y_); });
  api.part('2', fondre(e), [0.13, -0.14, 0]);
  return { view: { prises: pr } };
};
// ------------------------------------------------------------------------------------------------ P482
/** Origine : centre du papillon ; séparateur d'eau à droite (+Z), filtre 1 micron à gauche, rampe à l'arrière gauche. */
export const P482 = (api, o = {}) => {
  const l = !!o.ensemble, pr = {}, zS = 0.31, zF = -0.33, eS = [0, 0, 0.3], QY = -PI / 2;
  // les pièces de filtres.js ont leur axe selon X : +X devient +Z
  const tour = (x, z) => P(x, [0, 0, z], [0, QY, 0]);
  const pap = poser(api, 'P486', [0, 0, 0], null, o), h = 0.0238;
  api.part('2', pap, [0.0, -0.25, 0]);
  const hv = 0.0232; // demi-largeur de la vanne papillon, manchette comprise
  api.part('6', bride([0, 0, hv], Z_), [0, 0, 0.1]); api.part('6', bride([0, 0, -hv], Z1), [0, 0, -0.1], { noLabel: true });
  const L6 = hv + 0.0215, qb = trousC(4, 0.0762, 1, PI / 4);
  qb.forEach(([x, y], i) => { const nl = { noLabel: i > 0 };
    api.part('32', fondre(vers([x, y, L6 + 0.003], Z1, hexa(0.0238, 0, 0.0099, Z)), cylE('z', -L6 - 0.026, L6 + 0.003, 0.0077, x, y, Z, l ? 10 : 16)), [0, 0, 0.22], nl);
    api.part('33', cylE('z', L6, L6 + 0.003, 0.0165, x, y, Z, l ? 12 : 22), [0, 0, 0.17], nl); api.part('33', cylE('z', -L6 - 0.003, -L6, 0.0165, x, y, Z, l ? 12 : 22), [0, 0, -0.17], { noLabel: true });
    api.part('35', fondre(vers([x, y, -L6 - 0.003], Z_, hexa(0.0238, 0, 0.0137, Z))), [0, 0, -0.2], nl); });
  // tuyaux 3 po à piquages 3/8
  const z1 = zS - DEMI + 0.022, tA = G(tube([0, 0, hv + 0.006], [0, 0, z1], R3)), zp = 0.106, tB = G(tube([0, 0, -hv - 0.006], [0, 0, zF + DEMI + 0.012], R3)), zq = -0.11;
  const pA1 = piquage([0, R3, zp], Y1, RT[6]), pA2 = piquage([0, -R3, zp], Y_, RT[6]), pB1 = piquage([0, R3, zq], Y1, RT[6]), pB2 = piquage([0, -R3, zq], Y_, RT[6]);
  api.part('7', fondre(tA, pA1.o, pA2.o), [0, 0, 0.18]); api.part('7', fondre(tB, pB1.o, pB2.o), [0, 0, -0.18], { noLabel: true });
  const k1 = droit(pA1.p, Y1, 6), k2 = droit(pA2.p, Y_, 6); api.part('20', k1.o, [0, 0.08, 0.18]); api.part('20', k2.o, [0, -0.08, 0.18], { noLabel: true }); pr.amont_haut = k1.q; pr.amont_bas = k2.q;
  const k16 = coudeJic(pB1.p, Y1, [Q, 0, Q], 6); api.part('16', k16.o, [0, 0.08, -0.18]); pr.aval_haut = k16.q;
  api.part('24', fondre(vers(pB2.p, Y_, cylY(RT[6] * 0.98, -0.006, 0.0008, Z, 18), S.lathe([[0.0048, 0.0009], [0, 0.0009]], 'black', { seg: 6 }))), [0, -0.08, -0.18]);
  // séparateur et sa purge
  api.part('3', tour(filtre(l, -0.449, false), zS), eS);
  const pb = [0, -0.4555, zS], r8 = RT[8], te = G(vers(pb, Y_, cylY(r8, -0.01, 0.006, Z, 18), cylY(0.0125, 0.004, 0.05, Z, 18), hexa(0.0285, 0.03, 0.05, Z)), S.rod(plus(pb, Y_, 0.024), plus(plus(pb, Y_, 0.024), X1, 0.03), 0.0145, Z, 18), T(S.box(0.028, 0.028, 0.028, Z, { r: 0.004 }), plus(pb, Y_, 0.024)));
  api.part('23', fondre(te), [0, -0.1, 0.3]); const j21 = droit(plus(plus(pb, Y_, 0.024), X1, 0.03), X1, 6, 8); api.part('21', j21.o, [0.08, -0.1, 0.3]); pr.separateur_cote = j21.q;
  const purge = (p, e0, i) => {
    api.part('22', fondre(vers(p, Y_, cylY(RT[8], -0.008, 0.004, Z, 18), hexa(0.0238, 0.003, 0.013, Z), cylY(RT[6], 0.012, 0.026, Z, 18))), [e0[0], e0[1] - 0.05, e0[2]], { noLabel: i > 0 });
    const c = plus(p, Y_, 0.042); api.part('5', robinet(c, Y_, [Q, 0, -Q], [-Q * 0.6, -0.8, -Q * 0.6], RT[6], { L: 0.044, m: 'brass', Lv: 0.07, gaine: 'zinc' }), [e0[0], e0[1] - 0.1, e0[2]], { noLabel: i > 0 });
    const j = droit(plus(c, Y_, 0.022), Y_, 6); api.part('20', j.o, [e0[0], e0[1] - 0.15, e0[2]], { noLabel: true }); return j.q;
  };
  pr.purge_separateur = purge(plus(pb, Y_, 0.05), [0, -0.1, 0.3], 0);
  // entrée : mamelon, coude, tuyau à deux piquages 1 1/4, coude vers l'extérieur
  const zE = zS + DEMI + 0.014 + A3, yP = -0.43, zc = [0, 0, zE];
  api.part('31', tube([0, 0, zS + DEMI - 0.02], [0, 0, zE - A3 + 0.024], R3), [0, 0, 0.42]);
  api.part('29', malleable(zc, [Z_, Y_], A3, R3), [0, 0, 0.52]);
  const pd = piquage([-Q * R3, -0.2, zE + Q * R3], [-Q, 0, Q], RT[20]), pe = piquage([Q * R3, -0.2, zE - Q * R3], [Q, 0, -Q], RT[20]);
  api.part('8', fondre(tube([0, -A3 + 0.024, zE], [0, yP + A3 - 0.024, zE], R3), pd.o, pe.o), [0, -0.12, 0.52]);
  api.part('30', bouchonCarre(pd.p, [-Q, 0, Q], RT[20]), [-0.1, -0.12, 0.62]);
  const k17 = coudeJic(pe.p, [Q, 0, -Q], Y_, 20); api.part('17', k17.o, [0.1, -0.12, 0.42]); pr.air_auxiliaire = k17.q;
  api.part('29', malleable([0, yP, zE], [Y1, Z1], A3, R3), [0, -0.24, 0.52], { noLabel: true }); pr.air_mine = prise([0, yP, zE + A3], Z1);
  // filtre 1 micron entre deux brides à tirants
  api.part('4', tour(filtre(l, -0.589, true), zF), [0, 0, -0.3]); pr.purge_filtre = purge([0, -0.595, zF], [0, -0.05, -0.3], 1);
  api.part('12', tour(joint(0.005), zF + DEMI), [0, 0, -0.25]); api.part('12', tour(joint(0.005), zF - DEMI - 0.005), [0, 0, -0.36], { noLabel: true });
  api.part('13', tour(bride20(), zF + DEMI + 0.005), [0, 0, -0.22]);
  const zb = zF - DEMI - 0.005;
  api.part('10', fondre(vers([0, 0, zb], Z_, S.lathe([[0.0445, 0], [0.056, 0], [0.056, 0.007], [0.05, 0.0075], [0.05, 0.02]], 'castAlu', { seg: 40 }), ty(cercle(0, 0, 0.062, 8), 0.018, 'castAlu', { y: 0.027, trous: [[0, 0, 0.0445]] }), cylY(R3, 0.034, 0.055, 'castAlu', 36))), [0, 0, -0.44]);
  for (const s of [-1, 1]) { const c = conge([...arc(0, 0, 0.0665, s > 0 ? 2 : 182, s > 0 ? 178 : 358, 16), ...(s > 0 ? [[-0.0665, 0.006], [-0.095, 0.02 - 0.03, 0.01]] : [])].slice(0, 17).concat(arc(0, 0, 0.0512, s > 0 ? 178 : 358, s > 0 ? 2 : 182, 16)), 0);
    const oreille = (([y, z]) => tx(conge([[z * 0.72, y - s * 0.004], [z * 1.2, y - 0.014, 0.01], [z * 1.2, y + 0.014, 0.01], [z * 0.72, y + s * 0.022]], 0.002), 0.013, 'castAlu', { x: -0.0065, trous: [[z, y, 0.0068]] }))(TIR[s > 0 ? 0 : 1]);
    api.part('14', tour(fondre(tx(c, 0.013, 'castAlu', { x: -0.0068 }), oreille), zb), [0, s * 0.06, -0.4], { noLabel: s < 0 }); }
  TIR.forEach((yz, i) => tirant(api, l, { tige: '11', rond: '34', ecrou: '1' }, zF - DEMI - 0.018, zF + DEMI + 0.021, yz, (k) => [k ? 0 : (i ? -0.14 : 0.14), 0, k < 0 ? -0.48 : k > 0 ? -0.17 : -0.3], i === 0, (x) => P(x, null, [0, QY, 0])));
  // sortie : coude, tuyau long, coude 45, mamelon, croix à trois réductions
  const zH = zb - 0.055 + 0.022 - A3, xL = -0.42, A45 = 0.0552, c28 = [xL, 0, zH], u = [-Q, 0, Q];
  api.part('29', malleable([0, 0, zH], [Z1, X_], A3, R3), [0, 0, -0.52], { noLabel: true });
  const pq = piquage([-0.2, R3, zH], Y1, RT[4]), pr2 = piquage([-0.2, -R3, zH], Y_, RT[4]);
  api.part('9', fondre(tube([-A3 + 0.024, 0, zH], [xL + A45 - 0.022, 0, zH], R3), pq.o, pr2.o), [-0.1, 0, -0.52]); pr.lecture = prise(pq.p, Y1);
  api.part('25', bouchonCarre(pr2.p, Y_, RT[4], Z), [-0.1, -0.08, -0.52]);
  api.part('28', malleable(c28, [X1, u], A45, R3), [-0.2, 0, -0.52]);
  const CX = plus(c28, u, A45 + 0.014 + A3); api.part('31', tube(plus(c28, u, A45 - 0.022), plus(CX, u, -A3 + 0.022), R3), [-0.28, 0, -0.46], { noLabel: true });
  api.part('27', malleable(CX, [neg(u), u, Y1, Y_], A3, R3), [-0.36, 0, -0.4]);
  const hr = R3 * 0.42, ex = (d, k) => [-0.36 + d[0] * k, d[1] * k, -0.4 + d[2] * k];
  [u, Y1, Y_].forEach((d, i) => { api.part('26', reduction(plus(CX, d, A3), d, R3, RT[24]), ex(d, 0.08), { noLabel: i > 0 }); const c = coudeJic(plus(CX, d, A3 + hr), d, i ? u : [-1, 0, 0], 24, 24, { a: 0.046, b: i ? undefined : 0.04 }); api.part(i ? '18' : '15', c.o, ex(d, 0.16), { noLabel: i > 1 }); pr[['vers_compresseur', 'vers_compresseur_haut', 'vers_compresseur_bas'][i]] = c.q; });
  // raccords pneumatiques de l'électrovanne de l'actionneur
  const pp = prisesDe(pap); Object.keys(pp).sort().forEach((k, i) => { const j = droit(pp[k].p.toArray(), pp[k].d.toArray(), 6, 4); api.part('19', j.o, [0.0, -0.36, 0], { noLabel: i > 0 }); pr[`actionneur_${k}`] = j.q; });
  return { view: { prises: pr } };
};
// ------------------------------------------------------------------------------------------------ P462
/** Origine : centre de la vanne de dérivation (rép. 1), ligne d'air selon X, entrée du côté +X ; groupe d'eau dessous, à part. */
export const P462 = (api, o = {}) => {
  const l = !!o.ensemble, sg = l ? 26 : 48, r = RT[20], pr = {}, m = 'zinc';
  // vanne 2 voies pilotée : corps en croix à six pans, actionneur rond, quatre vis
  const v = G(cylE('x', -0.045, 0.045, 0.029, 0, 0, 'brass', sg), T(S.nut(0.056, 0.026, 'brass', { axis: 'x' }), [-0.052, 0, 0]), T(S.nut(0.056, 0.026, 'brass', { axis: 'x' }), [0.052, 0, 0]), S.lathe([[0, -0.062], [0.033, -0.062], [0.033, -0.035], [0.036, -0.02], [0.036, 0.012], [0.028, 0.026], [0.03, 0.04]], 'brass', { seg: sg }), T(S.nut(0.07, 0.026, 'brass'), [0, -0.058, 0]), S.lathe([[0.03, 0.038], [0.05, 0.04], [0.052, 0.043], [0.052, 0.088], [0.0495, 0.0905], [0.02, 0.0915], [0.02, 0.097], [0, 0.097]], 'castAlu', { seg: sg }), bague(0.053, 0.049, 0.0585, 0.0605, 'black', 'y', [0, 0, 0], sg),
    ...[0, 1, 2, 3].map((i) => vers([Math.cos(i * PI / 2) * 0.043, 0.0905, Math.sin(i * PI / 2) * 0.043], Y1, visCreuse(0.006, 0.004, 'zinc'))), T(S.nameplate(0.034, 0.026), [0, 0.0, 0.0368]), ...[-1, 1].map((s) => cylE('x', s * 0.0652, s * 0.0655, r, 0, 0, 'black', 24)));
  api.part('1', fondre(v), [0, 0, 0]);
  const j11 = droit([0, 0.097, 0], Y1, 6, 4); api.part('11', j11.o, [0, 0.07, 0]);
  const q = j11.q.p.toArray(); api.part('3', fondre(vers(q, Y1, hexa(0.0185, 0.001, 0.024, m), cylY(0.0067, 0.023, 0.027, m, 16), S.lathe([[0, 0.026], [0.0064, 0.026], [RJ[6], 0.028], [RJ[6], 0.035], [0.0045, 0.04], [0.002, 0.04], [0.002, 0.036], [0, 0.036]], m, { seg: 18 }))), [0, 0.14, 0]); pr.pilote = nez(prise(plus(q, Y1, 0.0265), Y1));
  // tés de ligne 1 1/4 : bout mâle, corps à pans, branche taraudée
  const te = (x, s, d) => fondre(cylE('x', x, x + s * 0.024, r, 0, 0, m, sg), T(S.nut(0.052, 0.074, m, { axis: 'x' }), [x + s * 0.058, 0, 0]), vers([x + s * 0.058, 0, 0], d, cylY(0.0265, 0, 0.044, m, sg), hexa(0.0515, 0.02, 0.044, m), S.lathe([[r, 0.0443], [0, 0.0443]], 'black', { seg: 22 })), cylE('x', x + s * 0.0951, x + s * 0.0954, r, 0, 0, 'black', 22));
  const xA = -0.045, cA = xA - 0.058; api.part('19', te(xA, -1, Y1), [-0.12, 0, 0]);
  const j13 = droit([cA, 0.044, 0], Y1, 20); api.part('13', j13.o, [-0.12, 0.09, 0]); pr.sortie_air = j13.q;
  const xe = xA - 0.095; api.part('20', reduction([xe, 0, 0], X_, r, RT[8], m), [-0.2, 0, 0]);
  const j8 = coudeJic([xe - r * 0.42, 0, 0], X_, Z_, 6, 8); api.part('8', j8.o, [-0.28, 0, 0]); pr.lecture = j8.q;
  // mamelon, clapet inox, second té, coude 45
  api.part('21', tube([0.046, 0, 0], [0.1476, 0, 0], r, m), [0.1, 0, 0]);
  const xc = 0.176; api.part('2', T(fondre(S.lathe([[0.029, -0.046], [0.029, -0.026], [0.041, -0.02], [0.0445, -0.014], [0.0445, -0.002], [0.043, 0], [0.0445, 0.002], [0.0445, 0.014], [0.041, 0.02], [0.029, 0.026], [0.029, 0.046]], 'inox', { axis: 'x', seg: sg }), T(S.nut(0.056, 0.022, 'inox', { axis: 'x' }), [-0.036, 0, 0]), T(S.nut(0.056, 0.022, 'inox', { axis: 'x' }), [0.036, 0, 0]), cylE('x', 0.0471, 0.0474, r, 0, 0, 'black', 22)), [xc, 0, 0]), [0.2, 0, 0]);
  const xB = xc + 0.036, cB = xB + 0.058, xf = xB + 0.095; api.part('19', te(xB, 1, Z_), [0.3, 0, 0], { noLabel: true });
  const j7 = coudeJic([xf, 0, 0], X1, [Q, 0, Q], 20, 20, { b: 0.036 }); api.part('7', j7.o, [0.4, 0, 0]); pr.entree_air = j7.q;
  // soupape de décharge pilotée sur la branche du second té
  const pz = [cB, 0, -0.044]; api.part('18', reduction(pz, Z_, r, RT[12], m), [0.3, 0, -0.08]);
  const p14 = plus(pz, Z_, r * 0.42), c14 = plus(p14, Z_, 0.032), e14 = plus(c14, X1, 0.03);
  api.part('14', fondre(vers(p14, Z_, cylY(RT[12], -0.01, 0.012, m, 20)), S.rod(plus(p14, Z_, 0.006), c14, 0.0165, m, 20), S.rod(c14, e14, 0.0165, m, 20), T(new THREE.Mesh(new THREE.SphereGeometry(0.0172, 20, 14), mat(m)), c14), vers(e14, X1, hexa(0.036, -0.014, 0, m), S.lathe([[RT[12], 0.0003], [0, 0.0003]], 'black', { seg: 18 }))), [0.3, 0, -0.16]);
  const s5 = fondre(vers(e14, X1, cylY(RT[12], -0.01, 0.01, 'brass', 20), hexa(0.034, 0.008, 0.022, 'brass'), cylY(0.0185, 0.021, 0.036, 'brass', 28), cylY(0.022, 0.035, 0.085, 'brass', 32), cylY(0.0165, 0.084, 0.122, 'brass', 28), hexa(0.024, 0.121, 0.131, 'brass'), cylY(0.0055, 0.13, 0.15, 'steel', 14)), S.rod(plus(plus(e14, X1, 0.146), Y1, -0.034), plus(plus(e14, X1, 0.146), Y1, 0.034), 0.0035, 'steel', 12), vers(plus(e14, X1, 0.06), Y1, cylY(0.0175, 0, 0.034, 'brass', 24)));
  api.part('5', s5, [0.4, 0, -0.16]);
  const j9 = coudeJic(plus(plus(e14, X1, 0.06), Y1, 0.034), Y1, X_, 6, 12); api.part('9', j9.o, [0.4, 0.09, -0.16]); pr.decharge = j9.q;
  // groupe d'eau : électrovanne 1 po, coude, manchon du support (référence du dessin), réduction, robinet à pointeau
  const W = [0.13, -0.3, 0.08], ps = [W[0], W[1], W[2]], r16 = RT[16], up = (d) => plus(ps, Y1, d);
  let ev = null; try { // entrée en haut, bobine vers l'arrière gauche
    ev = T(P(poser(api, 'P464', [0, 0, 0], null, o), null, [PI / 2, 0, 0]), ps, [0, -PI / 4, 0]);
  } catch { ev = null; }
  const he = ev ? Math.max(0.03, ...Object.values(prisesDe(ev)).filter((q) => q.d.y > 0.9).map((q) => q.p.y - ps[1])) : 0.046; // demi-hauteur du corps de l'électrovanne, orifices sur l'axe vertical
  if (!ev) ev = fondre(vers(up(0), Y1, S.lathe([[0.0225, -he], [0.0225, -0.018], [0.018, -0.012], [0.018, 0.012], [0.0225, 0.018], [0.0225, he]], 'brass', { seg: sg }), hexa(0.045, -he, -he + 0.016, 'brass'), hexa(0.045, he - 0.016, he, 'brass')), vers(up(0), [-Q, 0, Q], cylY(0.026, 0.01, 0.03, 'brass', 32), cylY(0.033, 0.03, 0.046, 'brass', 32), cylY(0.012, 0.046, 0.06, 'zinc', 20)), T(P(bloc(-0.022, 0.022, -0.025, 0.025, 0.056, 0.098, M.bobine, 0.005), null, [0, -PI / 4, 0]), up(0)));
  api.part('6', ev, [0.0, -0.1, 0.12]);
  const j10 = coudeJic(up(he), Y1, [Q, 0, Q], 16); api.part('10', j10.o, [0, 0, 0.12]); pr.entree_eau = j10.q;
  const yb = -he; api.part('16', fondre(vers(up(yb), Y_, cylY(r16, -0.012, 0.005, m, 22), hexa(0.0365, 0.004, 0.018, m), cylY(r16, 0.017, 0.034, m, 22))), [0, -0.16, 0.12]);
  const ym = yb - 0.02, sup = G(vers(up(ym), Y_, S.lathe([[r16, 0], [0.0215, 0], [0.0215, 0.056], [r16, 0.056], [r16, 0]], M.rouge, { seg: sg })), T(P(G(bloc(-0.0045, 0.0045, -0.048, -0.008, 0.019, 0.095, M.rouge, 0.001), bloc(-0.05, 0.05, -0.05, -0.006, 0.095, 0.104, M.rouge, 0.002)), null, [0, -3 * PI / 4, 0]), up(ym)));
  const reference = fondre(sup); reference.name = 'support de référence'; api.add(reference);
  const y17 = ym - 0.056; api.part('17', fondre(vers(up(y17), Y_, cylY(r16, -0.014, 0.003, m, 22), hexa(0.0365, 0.002, 0.014, m), S.lathe([[RT[8], 0.0142], [0, 0.0142]], 'black', { seg: 16 }))), [0, -0.26, 0.12]);
  const y15 = y17 - 0.014; api.part('15', fondre(vers(up(y15), Y_, cylY(RT[8], -0.008, 0.003, m, 18), hexa(0.0222, 0.002, 0.011, m), cylY(RT[8], 0.01, 0.022, m, 18))), [0, -0.31, 0.12]);
  const yn = y15 - 0.012, cn = up(yn - 0.031), ax = [Q, 0, -Q].map((x) => x);
  const cr = G(); for (let i = 0; i < 4; i++) cr.add(P(bloc(0.006, 0.034, 0.066, 0.078, -0.006, 0.006, 'brass', 0.002), null, [0, (i * PI) / 2, 0]));
  api.part('4', fondre(vers(cn, Y1, hexa(0.0335, -0.031, 0.031, 'brass')), vers(cn, ax, cylY(0.0125, 0.012, 0.024, 'brass', 20), hexa(0.0285, 0.023, 0.044, 'brass'), hexa(0.021, 0.0435, 0.055, 'brass'), cylY(0.0045, 0.054, 0.08, 'steel', 12), cylY(0.0095, 0.066, 0.078, 'brass', 18), hexa(0.0095, 0.078, 0.083, 'zinc'), cr)), [0, -0.38, 0.12]);
  const j12 = droit(up(yn - 0.062), Y_, 8); api.part('12', j12.o, [0, -0.46, 0.12]); pr.sortie_eau = j12.q;
  return { view: { prises: pr } };
};
