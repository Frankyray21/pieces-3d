// Eau : P324 (vanne 3 voies), P366 (arrivée d'eau TVK), P474 (arrivée d'eau roues), P346 (électrovanne 1 po).
import * as P from './pieces.js';
import { S, M, G, T, PI, fondre, tz, tx, ty, bloc, conge, prise, etat, N, J, vers, plus, cyl, tube, hexa } from './pieces.js';

const bas = [0, -1, 0], haut = [0, 1, 0], av = [1, 0, 0], ar = [-1, 0, 0], zz = [0, 0, 1], mz = [0, 0, -1], DN = { noLabel: true };

// P324. Origine : milieu du dessous de la semelle ; dos de l'étrier vers l'avant (+X), ouverture vers l'arrière, manette vers +Z.
export const P324 = (api) => {
  const pr = {}, L = 0.16, D = 0.07, H = 0.126, t = 0.0064, x1 = D / 2 - t / 2, n = 6;
  const pl = (s) => ty(conge([[-D / 2, -L / 2], [x1 - 0.008, -L / 2], [x1 - 0.008, L / 2], [-D / 2, L / 2]].map((p, i) => [...p, i % 3 ? 0 : 0.014]), 0, 6).reverse(), t, 'rougeMRI', { y: s ? H - t / 2 : t / 2, trous: s ? [[-0.004, -0.006, 0.0163]] : [[-0.006, -0.0535, 0.0068], [-0.006, 0.0535, 0.0068]], bevel: 0.0001 });
  const li = [[x1 - 0.0082, t / 2], ...Array.from({ length: n }, (_, i) => { const a = (PI / 2) * ((i + 1) / n); return [x1 - 0.008 + Math.sin(a) * 0.008, t / 2 + 0.008 - Math.cos(a) * 0.008]; }), ...Array.from({ length: n }, (_, i) => { const a = (PI / 2) * (i / n); return [x1 - 0.008 + Math.cos(a) * 0.008, H - t / 2 - 0.008 + Math.sin(a) * 0.008]; }), [x1 - 0.0082, H - t / 2]];
  api.part('2', fondre(pl(0), pl(1), tz(P.lev(li, t), L, 'rougeMRI')), [0, 0, 0]);
  const c = [-0.004, H - t - 0.0245, -0.006], a = 0.0215, m = 'inox', E = [0, 0.09, 0];
  const g = G(T(bloc(-a, a, -0.0245, 0.0235, -a, a, m, 0.002), c)); // corps et trois bouts taraudés
  for (const [d, q] of [[zz, a], [mz, a], [bas, 0.0245]]) g.add(vers(plus(c, d, q - 0.001), d, tube(0.0157, N[8], 0, 0.0165, m, 34), P.fondNoir(N[8], 0.004)));
  g.add(vers([c[0], H - 0.0005, c[2]], haut, tube(0.02, 0.011, 0.0008, 0.0022, 'zinc', 30), P.hexaCreux(0.034, 0.0022, 0.0095, 0.013, 'zinc'), cyl(0.0155, -0.012, 0.012, m, 28), cyl(0.0105, 0.011, 0.024, 'black', 24)));
  // manette moulée : moyeu, corps effilé
  g.add(T(tx(conge([[-0.027, 0.0165], [-0.006, 0.0165], [0.03, 0.021], [0.092, 0.024], [0.092, 0.0375], [0.02, 0.0385], [-0.006, 0.0405], [-0.027, 0.0395]].map(([z, y]) => [z, y]), 0.0025), 0.0185, M.polymere, { bevel: 0.0022 }), [c[0], H, c[2]]), T(cyl(0.0145, 0.0135, 0.0395, M.polymere, 28), [c[0], H, c[2]]));
  api.part('1', fondre(g), E);
  const c3 = P.coude(plus(c, zz, a + 0.0155), zz, [0, -0.7071, 0.7071], N[8], J[8], { b: J[8] * 1.6 }); api.part('3', fondre(c3.o), [0, 0.09, 0.08]); pr.forage = c3.q;
  const c4 = P.coude(plus(c, bas, 0.0245 + 0.0155), bas, ar, N[8], J[8], { a: 0.02 }); api.part('4', fondre(c4.o), [-0.02, 0.05, 0]); pr.pompe = c4.q;
  const p6 = plus(c, mz, a + 0.0155), k = plus(p6, mz, 0.0245), q = plus(k, bas, 0.024);
  api.part('6', fondre(vers(p6, mz, P.filet(N[8], -0.009, 0.006)), P.tuyau([plus(p6, mz, 0.003), k, plus(q, haut, 0.006)], 0.0135, 'zinc', { rc: 0.013, radial: 20 }), vers(plus(q, haut, 0.0115), bas, P.hexaCreux(0.0285, 0, 0.0115, N[8], 'zinc'))), [0, 0.09, -0.08]);
  const c5 = P.coude(q, bas, ar, N[8], J[6]); api.part('5', fondre(c5.o), [0, 0.03, -0.08]); pr.lavage = c5.q;
  for (const [i, z] of [-0.0535, 0.0535].entries()) { api.part('7', T(S.bolt(0.0127, 0.038, 'zinc'), [-0.006, t + 0.0027, z]), [-0.09, 0.03, 0], { noLabel: i > 0 }); if (!etat.l) api.part('8', T(tube(0.0135, 0.0067, 0.0001, 0.0026, 'zinc', 24), [-0.006, t, z]), [-0.09, 0.012, 0], { noLabel: i > 0 }); }
  return { view: { prises: pr } };
};

/** Coude 1 po mâle-femelle : portée p, entrée d, bouche s. */
const coudeMF = (p, d, s, m = 'zinc') => { const c = plus(p, d, 0.036), e = plus(c, s, 0.034); return { o: fondre(vers(p, d, P.filet(N[16], -0.012, 0.01, m)), P.tuyau([plus(p, d, 0.004), c, plus(e, s, -0.005)], 0.0205, m, { rc: 0.02, radial: 26 }), vers(plus(e, s, -0.0165), s, P.hexaCreux(0.0435, 0, 0.0165, N[16], m))), e }; };
/** Régulateur-crépine 1 po : cloche, bride boulonnée, corps en bronze, crépine vers le bas, union du côté -X. Axe X, centre à l'origine. */
function regulateur() {
  const m = 'brass', g = G(S.lathe([[0, 0.028], [0.05, 0.028], [0.052, 0.03], [0.052, 0.0365], [0.05, 0.038], [0.049, 0.038], [0.0525, 0.0385], [0.0525, 0.0455], [0.05, 0.0475], [0.037, 0.05], [0.0325, 0.056], [0.0285, 0.108], [0.026, 0.117], [0.02, 0.121], [0, 0.121]], 'castIron', { seg: 52 }));
  g.add(vers([0, 0, 0], haut, hexa(0.0205, 0.12, 0.129), P.filet(0.006, 0.128, 0.146), hexa(0.0143, 0.145, 0.153)));
  if (!etat.l) g.add(S.boltCircle(8, 0.0455, 0.0062, 0.004, 'zinc', { axis: 'y', pos: [0, 0.0465, 0], washer: false }));
  g.add(cyl(0.031, -0.024, 0.0295, m, 40), cyl(0.0265, -0.034, -0.02, m, 36), hexa(0.045, -0.045, -0.033, m));
  g.add(vers([0, 0, 0], av, cyl(0.0215, 0.01, 0.052, m, 30), P.hexaCreux(0.0435, 0.047, 0.062, N[16], m)), vers([0, 0, 0], ar, cyl(0.0215, 0.01, 0.046, m, 30), hexa(0.0555, 0.044, 0.062, m), cyl(0.0225, 0.061, 0.066, m, 30), P.hexaCreux(0.043, 0.066, 0.083, N[16], m)));
  // logement incliné de la crépine
  g.add(vers([-0.03, -0.006, 0], [-0.35, -0.94, 0], cyl(0.0175, 0, 0.034, m, 28), hexa(0.034, 0.033, 0.043, m)));
  return fondre(g);
}
// P366. Origine : milieu de la face d'appui (dessous) ; ligne le long de X, sortie vers la pompe à l'avant (+X), vannes à l'arrière (-X) et dehors (-Z).
export const P366 = (api) => {
  const pr = {}, y = 0.0565, A = P.TF[16][0], g = 0.01, Ln = 0.043, e = (x, h = 0, z = 0) => [x, h, z];
  const xr = -0.005; api.part('2', T(regulateur(), [xr, y, 0]), e(0));
  const r1 = [xr + 0.062, y, 0], r0 = [xr - 0.083, y, 0];
  api.part('10', fondre(P.mamelon(r1, av, Ln, 16)), e(0.08)); const t1 = P.teF([r1[0] + Ln + A, y, 0], av, zz, 16); api.part('9', fondre(t1.o), e(0.16));
  const c5 = P.coude(t1.e, av, [0.7071, 0.7071, 0], N[16], J[16], { b: J[16] * 1.55 }); api.part('5', fondre(c5.o), e(0.26)); pr.versPompe = c5.q;
  const reduc = (p, d, rn) => fondre(vers(p, d, P.filet(N[16], -0.012, 0.003, 'zinc'), P.hexaCreux(0.0365, 0.0025, 0.013, rn, 'zinc')));
  api.part('7', reduc(t1.b, zz, N[4]), e(0.16, 0, 0.08)); const c3 = P.coude(plus(t1.b, zz, 0.013), zz, [0, 0.7071, 0.7071], N[4], J[4], { b: J[4] * 1.7 }); api.part('3', fondre(c3.o), e(0.16, 0.02, 0.15)); pr.manometre = c3.q;
  api.part('10', fondre(P.mamelon(r0, ar, Ln, 16)), e(-0.08), DN); const t2 = P.teF([r0[0] - Ln - A, y, 0], av, haut, 16); api.part('9', fondre(t2.o), e(-0.16), DN);
  api.part('11', fondre(P.mamelon(t2.b, haut, g, 16)), e(-0.16, 0.05)); const t3 = P.teF(plus(t2.b, haut, g + A), av, bas, 16); api.part('9', fondre(t3.o), e(-0.16, 0.12), DN);
  api.part('8', reduc(t3.e, av, N[8]), e(-0.08, 0.12)); const c4 = P.coude(plus(t3.e, av, 0.013), av, [0.7071, 0.7071, 0], N[8], J[8], { b: J[8] * 1.6 }); api.part('4', fondre(c4.o), e(-0.01, 0.14)); pr.derivation = c4.q;
  const V = { L: 0.082, k: 0.58, m: 'brass' };
  api.part('11', fondre(P.mamelon(t3.e0, ar, g, 16)), e(-0.23, 0.12), DN); const v1 = P.vanneBille(plus(t3.e0, ar, g + 0.041), av, haut, { ...V, levier: ar }); api.part('1', fondre(v1.o), e(-0.32, 0.12)); pr.eauMine2 = prise(v1.e0, ar);
  const c6 = coudeMF(t2.e0, ar, mz); api.part('6', c6.o, e(-0.26)); api.part('11', fondre(P.mamelon(c6.e, mz, g, 16)), e(-0.26, 0, -0.07), DN);
  const v2 = P.vanneBille(plus(c6.e, mz, g + 0.041), zz, haut, { ...V, levier: mz }); api.part('1', fondre(v2.o), e(-0.26, 0, -0.16), DN); pr.eauMine = prise(v2.e0, mz);
  return { view: { prises: pr } };
};

// P474. Origine : plan de la tôle traversée, à mi-hauteur des deux passages ; vannes vers l'arrière (-X), raccords vers l'avant (+X).
export const P474 = (api) => {
  const pr = {}, hautV = [0, 0.0475, -0.02], basV = [0, -0.0475, 0.02], V = { L: 0.082, k: 0.58, m: 'brass' }, ep = 0.022;
  for (const [i, c] of [hautV, basV].entries()) {
    const nl = { noLabel: i > 0 }, f = plus(c, ar, ep), a = plus(c, av, ep);
    api.add(fondre(vers(f, av, tube(0.024, N[16], 0, ep * 2, 'zinc', 32)))); // manchon soudé dans la tôle (dessiné en fond, hors liste)
    api.part('6', fondre(vers(f, ar, P.filet(N[16], -0.012, 0.004), hexa(0.0365, 0.0035, 0.0165), P.filet(N[16], 0.016, 0.028))), [-0.08, 0, 0], nl);
    const v = P.vanneBille(plus(f, ar, 0.02 + 0.041), av, i ? zz : haut, { ...V, levier: ar }); api.part('1', fondre(v.o), [-0.17, 0, 0], nl); pr[i ? 'eauMine2' : 'eauMine'] = prise(v.e0, ar);
    if (!i) { const k = P.coude(a, av, bas, N[16], J[16]); api.part('2', fondre(k.o), [0.1, 0, 0]); pr.lavage = k.q; continue; }
    const k = coudeMF(a, av, bas); api.part('5', k.o, [0.1, 0, 0]); const Ln = 0.1524 - 0.033; api.part('8', fondre(P.mamelon(k.e, bas, Ln, 16)), [0.1, -0.08, 0]);
    const t = P.teF(plus(k.e, bas, Ln + P.TF[16][0]), bas, mz, 16, 'zinc'); api.part('7', fondre(t.o), [0.1, -0.17, 0]);
    const d = P.droit(t.b, mz, N[16], J[16]); api.part('3', fondre(d.o), [0.1, -0.17, -0.09]); pr.versPompe = d.q;
    const p = t.e, w = plus(p, bas, 0.045), r = J[16];
    api.part('4', fondre(vers(p, bas, P.filet(N[16], -0.012, 0.008), hexa(r * 2.2, 0.0065, 0.018), cyl(r * 1.1, 0.017, 0.068), hexa(r * 2.2, 0.03, 0.06), P.nez(r, 0.068)), vers(w, mz, cyl(r * 1.1, 0, 0.032), P.nez(r, 0.032))), [0.1, -0.26, 0]);
    pr.depart1 = { ...prise(plus(p, bas, 0.068), bas), male: true }; pr.depart2 = { ...prise(plus(w, mz, 0.032), mz), male: true };
  }
  return { view: { prises: pr } };
};

// P346. Origine : axe de passage de la vanne (Z), au milieu ; bobine en haut, couvercle de membrane et gaine vers +X. opts.tour : rotation de la bobine.
export const P346 = (api, o = {}) => {
  const m = 'brass', L = 0.052, a = o.tour || 0, tr = (x) => { const g = T(G(x), null, [0, a, 0]); return G(g); }, ee = (x, y) => [Math.cos(a) * x, y, -Math.sin(a) * x], g = G();
  g.add(vers([0, 0, -L], zz, cyl(0.022, 0, 2 * L, m, 36)));
  for (const d of [zz, mz]) g.add(vers([0, 0, d[2] * L], d, tube(0.0245, N[16], -0.016, 0.0006, m, 36), P.fondNoir(N[16], -0.008)));
  g.add(vers([0.004, 0, 0], av, cyl(0.034, 0.0, 0.028, m, 40)), cyl(0.0185, 0.012, 0.052, m, 30), bloc(0, 0.034, 0.045, 0.07, -0.012, 0.012, m, 0.006));
  // membrane : deux brides boulonnées et couvercle bombé
  const br = (x0, x1, r) => vers([x0, 0.008, 0], av, ty(conge([[-r, -r], [r, -r], [r, r], [-r, r]], r * 0.62, 8), x1 - x0, m, { y: (x1 - x0) / 2, bevel: 0.0012 }));
  g.add(br(0.0305, 0.0418, 0.0475), br(0.0424, 0.0555, 0.0475), vers([0.055, 0.008, 0], av, S.lathe([[0, 0], [0.036, 0], [0.034, 0.008], [0.0225, 0.0145], [0.0225, 0.0175], [0, 0.0175]], m, { seg: 40 })), S.boltSet([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([y, z]) => [0.0555, 0.008 + y * 0.0355, z * 0.0355]), 0.0079, 0.004, 'zinc', { axis: 'x' }), vers([-0.022, 0, 0], ar, hexa(0.017, 0, 0.012, m)));
  // tube plongeur, écrou, bobine
  g.add(cyl(0.0125, 0.068, 0.078, m, 24), hexa(0.0225, 0.0775, 0.0855, 'zinc'));
  g.add(tr(G(bloc(-0.0135, 0.054, 0.0862, 0.1355, -0.026, 0.026, 'black', 0.004), T(cyl(0.0105, 0.135, 0.1412, 'zinc', 24), [0.018, 0, 0]), vers([0.0535, 0.112, 0], av, cyl(0.0172, 0, 0.034, 'black', 30)), etat.l ? null : T(S.nameplate(0.034, 0.024, { material: 'zinc' }), [0.02, 0.111, 0.0262]))));
  g.children.at(-1).position.set(-0.018 * Math.cos(a) + 0, 0, 0.018 * Math.sin(a)); // bobine centrée sur la tige
  api.part('1', fondre(g), [0, 0, 0]);
  const y = 0.112, x0 = 0.0875 - 0.018, ga = (...l) => tr(vers([x0, y, 0], av, ...l)), l = etat.l;
  if (!l) api.part('3', fondre(ga(tube(0.0205, 0.0105, 0.0002, 0.0055, M.joint, 30))), ee(0.03, 0));
  api.part('2', fondre(ga(cyl(0.0205, 0.0058, 0.009, 'black', 30), hexa(0.031, 0.009, 0.0225, 'black'), cyl(0.0162, 0.022, 0.044, 'black', 28), tube(0.0166, 0.0115, 0.028, 0.0415, 'black', 6))), ee(0.06, 0));
  const c0 = 0.0435, c1 = 0.32, n = l ? 0 : 84, p = [[0, c0 - 0.004]]; // gaine annelée 3/8 po, 12 po
  if (l) p.push([0.0104, c0 - 0.004], [0.0104, c1]); else for (let i = 0; i < n; i++) { const u = c0 - 0.004 + ((c1 - c0 + 0.004) * i) / n, h = (c1 - c0 + 0.004) / n; p.push([0.0091, u], [0.0109, u + h * 0.18], [0.0109, u + h * 0.62], [0.0091, u + h * 0.8]); }
  p.push([0, c1]); api.part('4', ga(S.lathe(p, 'plastic', { seg: 20 })), ee(0.11, 0));
  api.part('7', fondre(ga(S.lathe([[0, c1 - 0.016], [0.0117, c1 - 0.016], [0.0119, c1 + 0.028], [0.0095, c1 + 0.037], [0.0095, c1 + 0.042], [0, c1 + 0.042]], 'black', { seg: 24 }))), ee(0.17, 0));
  api.part('5', fondre(ga(cyl(0.0108, c1 + 0.041, c1 + 0.0485, 'plastic', 24), cyl(0.0092, c1 + 0.048, c1 + 0.074, 'plastic', 24), bloc(-0.0118, 0.0118, c1 + 0.0735, c1 + 0.1, -0.0095, 0.0095, 'plastic', 0.0015), bloc(-0.0065, 0.0065, c1 + 0.083, c1 + 0.103, 0.0092, 0.012, 'plastic', 0.001))), ee(0.24, 0));
  if (!l) for (const [i, z] of [-0.005, 0.005].entries()) api.part('6', ga(T(G(cyl(0.0012, c1 + 0.085, c1 + 0.1045, 'brass', 10)), [z, 0, 0])), ee(0.29, 0), { noLabel: i > 0 });
  const dir = P.unit(ee(1, 0));
  return { view: { prises: { entree: prise([0, 0, -L - 0.0006], mz), sortie: prise([0, 0, L + 0.0006], zz), elec: prise(plus([0, y, 0], dir, x0 + c1 + 0.1), dir) } } };
};
