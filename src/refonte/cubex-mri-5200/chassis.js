// F08 : châssis, glissière transversale, support et actionneur rotatif. Cotes : modèle SolidWorks, contrôlées sur F03.
import { S, cordonRond, THREE, M, G, T, P, PI, rad, V, fondre, rr, arc, conge, tz, tx, ty, bloc, hss, pliage, vis, visDir, tourne, soud, tuyau, boyauPts, verin, vanne, raccord, coude, cylAB, barre, INCL, PIED, duMat } from './outils.js';

export const GL = { A: [0.7, 1.04], a: rad(-30), e: 0.5427, z0: -0.008 };   // rail arrière, pente, entraxe des rails
const surPente = (u, n) => [GL.A[0] + u * Math.cos(GL.a) - n * Math.sin(GL.a), GL.A[1] + u * Math.sin(GL.a) + n * Math.cos(GL.a)];
/** Repère de la glissière : X le long de la pente (vers l'avant), Y perpendiculaire, Z en travers. */
const pente = (o) => T(G(o), [GL.A[0], GL.A[1], 0], [0, 0, GL.a]);
const PIV = [1.225, 1.575];

function longeron(z) {
  const [xa, ya] = surPente(-0.051, -0.051), [xb, yb] = surPente(0.051, -0.051), [xc, yc] = surPente(GL.e - 0.051, -0.051), [xd, yd] = surPente(GL.e + 0.06, -0.051);
  return tz(conge([[-2.06, 0.818], [0.47, 0.818, 0.05], [xa, ya], [xb, yb], [xc, yc], [xd, yd], [1.215, 0.7, 0.01], [0.965, 0.235, 0.07], [0.89, 0.178, 0.06], [-1.17, 0.178, 0.02], [-1.83, 0.4, 0.02], [-2.095, 0.383, 0.03], [-2.146, 0.42, 0.036], [-2.1, 0.458, 0.03], [-2.06, 0.482]], 0), 0.019, 'red', {
    z, trous: [[-1.178, 0.376, 0.14], [-2.106, 0.42, 0.0165], [-1.94, 0.655, 0.011],
      ...[-0.97, -0.21, 0.557].map((x) => rr(0.066, 0.04, 0.004, 2, x, 0.199).reverse())],
  });
}
function chassis() {
  const zg = 0.4805, D = 0.962, trav = (x, y, w, h, z = D / 2) => hss([x, y, -z], [x, y, z], w, h, 'red', { creux: true, t: 0.0063 });
  const g = G(longeron(-0.4905), longeron(0.4805));
  // Traverses : quatre plats sous le plancher (affleurent les longerons), tubes 3 × 2 à l'arrière et au bas
  for (const x of [-1.355, -0.87, -0.387, 0.433]) {
    g.add(bloc(x - 0.024, x + 0.024, 0.767, 0.819, -0.5, 0.49, 'red', 0.003));
    for (const s of [1, -1]) g.add(tx([[s > 0 ? zg - 0.01 : -0.48, 0.767], [s > 0 ? zg - 0.11 : -0.38, 0.767], [s > 0 ? zg - 0.01 : -0.48, 0.66]], 0.01, 'red', { x }));
    g.add(vis([-0.45, 0, 0.44].map((z) => [x, 0.8185, z]), 0.0127));
  }
  g.add(trav(-1.99, 0.78, 0.076, 0.051), trav(-1.89, 0.78, 0.051, 0.051), trav(-1.53, 0.78, 0.051, 0.051), trav(-1.46, 0.545, 0.076, 0.051), trav(-2.0, 0.545, 0.076, 0.051));
  g.add(trav(-0.97, 0.199, 0.051, 0.051), trav(-0.21, 0.199, 0.051, 0.051), trav(0.557, 0.199, 0.051, 0.051), trav(0.93, 0.262, 0.051, 0.051, 0.482));
  g.add(hss([0.615, 0.23, -0.43], [0.615, 0.84, -0.43], 0.1, 0.1, 'red', { creux: true }));
  // Croisillons du fond
  for (const [x0, x1, s] of [[-0.95, -0.23, 1], [-0.95, -0.23, -1], [-0.19, 0.535, 1], [-0.19, 0.535, -1]]) g.add(hss([x0, 0.199 + (s > 0 ? 0 : 0.0), -0.455 * s], [x1, 0.199, 0.44 * s], 0.045, 0.045, 'red'));
  // Berceaux du réservoir d'air
  for (const x of [-0.565, -0.21]) g.add(tx([...arc(0.049, 0.485, 0.214, 215, 325, 10), [0.225, 0.222], [-0.127, 0.222]], 0.02, 'red', { x }), bloc(x - 0.04, x + 0.04, 0.222, 0.232, -0.14, 0.24, 'red'));
  // Demi-lunes de renfort au passage des moteurs, portes de visite boulonnées et platines des chenilles
  for (const s of [1, -1]) {
    const z = s > 0 ? 0.5 : -0.51;
    g.add(tz([...arc(-1.178, 0.376, 0.186, 100, 260, 14), ...arc(-1.178, 0.376, 0.143, 260, 100, 14)], 0.024, 'red', { z: z + s * 0.002 }));
    g.add(P(vis(arc(-1.178, 0.376, 0.165, 115, 245, 3).map(([x, y]) => [x, y, 0]), 0.012, { axis: s > 0 ? 'z' : '-z' }), [0, 0, z + s * 0.014]));
    for (const x of [-0.68, 0.293]) {
      g.add(tz(rr(0.448, 0.303, 0.004, 1, x, 0.332), 0.014, 'red', { z: z - s * 0.003 }));
      g.add(vis([[-0.2, -0.13], [0.2, -0.13], [-0.2, 0.13], [0.2, 0.13], [0, 0.13], [0, -0.13]].map(([a, b]) => [x + a, 0.332 + b, z + s * 0.004]), 0.0143, { axis: s > 0 ? 'z' : '-z' }));
    }
    g.add(soud([[-2.05, 0.545, s * 0.468], [-1.95, 0.545, s * 0.468]], 0.008));
    g.add(S.ring(0.03, 0.016, 0.012, 'red', { axis: 'z', pos: [-2.106, 0.42, s > 0 ? 0.496 : -0.506] }));
  }
  // Deux rails de glissière 4 × 4, bouts ouverts, avec leurs goussets
  const zl = [-0.843, 0.833];
  for (const u of [0, GL.e]) {
    const [x, y] = surPente(u, 0);
    const o = hss([0, 0, zl[0]], [0, 0, zl[1]], 0.1016, 0.1016, 'red', { creux: true, t: 0.0063 }); g.add(T(G(o), [x, y, 0], [0, 0, GL.a]));
  }
  for (const s of [1, -1]) for (const [u0, u1] of [[0.052, 0.17], [GL.e - 0.17, GL.e - 0.052]]) {
    const z = s > 0 ? 0.49 : -0.5, l = u0 < 0.1 ? 1 : -1;
    g.add(pente(ty(l > 0 ? [[u0, z], [u1, z], [u0, z + s * 0.11]] : [[u1, z], [u0, z], [u1, z + s * 0.11]], 0.012, 'red', { y: 0.02 })));
    g.add(pente(ty(l > 0 ? [[u0, z - s * 0.02], [u1, z - s * 0.02], [u0, z - s * 0.13]] : [[u1, z - s * 0.02], [u0, z - s * 0.02], [u1, z - s * 0.13]], 0.012, 'red', { y: -0.02 })));
  }
  for (const s of [1, -1]) for (const u of [0, GL.e]) g.add(pente(soud([[u - 0.05, -0.052, s * 0.5], [u + 0.05, -0.052, s * 0.5]], 0.009)));
  // Platines du vérin de glissière, au bout des rails, et leurs goussets
  for (const s of [1, -1]) {
    const z = s > 0 ? 0.838 : -0.848;
    g.add(pente(tz(conge([[0.06, 0.0], [0.27, 0.0], [0.27, -0.2, 0.05], [0.1, -0.2, 0.05], [0.06, -0.12]], 0.004), 0.01, 'red', { z, trous: [[0.17, -0.1, 0.0165]] })));
    for (const u of [0.075, 0.255]) g.add(pente(tx(s > 0 ? [[z, 0], [z, -0.085], [z - 0.07, 0]] : [[z, 0], [z + 0.07, 0], [z, -0.085]], 0.008, 'red', { x: u })));
  }
  for (const s of [1, -1]) { const z = s > 0 ? 0.833 : -0.843; g.add(pente(soud([[0.063, 0.001, z], [0.267, 0.001, z]], 0.008)), pente(soud([[0.052, 0.027, s > 0 ? 0.4915 : -0.5015], [0.052, 0.027, s > 0 ? 0.598 : -0.608]], 0.007))); }
  // Barreaudage protecteur des fenêtres (tige pliée, F08)
  for (const x of [-0.66, 0.02, 0.33]) g.add(tuyau([[x, 0.76, -0.44], [x, 0.52, -0.44], [x, 0.52, -0.12], [x, 0.76, -0.12]], 0.008, 'red', { radial: 8 }), barre([x, 0.52, -0.28], [x, 0.76, -0.28], 0.008, 'red', 8));
  return g;
}
/** Repère incliné comme le mât (pied PIED) pour l'actionneur. */
const incline = (o) => T(G(o), PIED, [0, 0, INCL]);
/** Orifices des valves d'équilibrage 14 (y, z) dans le repère de la valve, face arrière. */
export const EQUI = [[-0.022, -0.011], [0.008, 0.012]];
export const ACT = [-0.51, 1.636];   // axe des tourillons dans ce repère

export const F08 = (api, { sansFixations = false } = {}) => {
  const pt = (ref, o, e, opt) => api.part(ref, fondre(o), e, opt);
  pt(4, chassis(), [0, 0, 0], { labelAt: [-1.6, 0.6, 0.5] });

  // 1 à 3 : vérin de glissière, traversant
  const [cx, cy] = [0.873, 0.812];
  pt(1, T(G(
    S.shell(0.0445, 0.036, 0.93, 'red', { axis: 'z', seg: 32 }), ...[1, -1].map((s) => T(S.ring(0.051, 0.021, 0.04, 'red', { axis: 'z', seg: 32 }), [0, 0, s * 0.45])),
    T(S.ring(0.053, 0.044, 0.018, 'red', { axis: 'z' }), [0, 0, 0.03]), T(S.ring(0.053, 0.044, 0.018, 'red', { axis: 'z' }), [0, 0, -0.03]),
    S.cyl(0.0205, 1.72, 'chrome', { axis: 'z', seg: 24 }), ...[1, -1].map((s) => T(S.cyl(0.0142, 0.07, 'steel', { axis: 'z', seg: 18 }), [0, 0, s * 0.858])),
    ...[1, -1].map((s) => T(S.nut(0.026, 0.016, 'zinc'), [0, 0.055, s * 0.41])),
  ), [cx, cy, -0.005]), [0, -0.75, 0.35]);
  for (const s of [1, -1]) {
    pt(2, T(S.ring(0.034, 0.015, 0.006, 'zinc', { axis: 'z', seg: 28 }), [cx, cy, s > 0 ? 0.846 : -0.856]), [0, -0.75, 0.35 + s * 0.2], { noLabel: s < 0 });
    pt(3, T(S.nut(0.043, 0.026, 'zinc', { axis: 'z' }), [cx, cy, s > 0 ? 0.862 : -0.872]), [0, -0.75, 0.35 + s * 0.3], { noLabel: s < 0 });
  }
  // 26 à 29 : bandes de glissement boulonnées sur les rails
  const nb = [-0.79, -0.61, -0.41, -0.2, 0, 0.2, 0.4, 0.6, 0.78];
  const piles = [[29, 0.0508, 0.0098, 0.1016, 0, 0.5], [28, 0.0608, 0.0128, 0.05, 0.0258, 0.62], [27, 0.0738, 0.003, 0.062, 0.02, 0.74], [26, 0.077, 0.0127, 0.0889, 0.0065, 0.86]];
  for (const [ref, n, ep, l, dec, haut] of piles) for (const k of [0, 1]) {
    const u = k ? GL.e + dec : -dec;
    // chants en retrait l'un de l'autre et barre de dessus chanfreinée : deux barres nettes, percées d'une rangée de trous (F04)
    const o = ty(rr(l - (ref === 27 ? 0.007 : ref === 28 ? 0.005 : ref === 29 ? 0.001 : 0), 1.676, 0.002, 1, 0, 0), ep, 'red', { bevel: ref === 26 ? 0.0012 : 0, trous: nb.map((z) => [k ? 0.012 : -0.012, z, ref === 26 ? 0.0135 : 0.008]) });
    const g = G(T(o, [u, n + ep / 2, -0.005], [PI / 2, 0, 0]));
    if (ref === 26) for (const z of nb) g.add(T(S.nut(0.0205, 0.007, 'darkSteel'), [u + (k ? 0.012 : -0.012), n + 0.0035, z - 0.005]));
    pt(ref, pente(g), [haut * 0.5 * (k ? 1.1 : 0.6), haut * 0.75, 0], { noLabel: k > 0 });
  }
  // 25 : support d'actionneur (bâti noir) : semelle glissante, deux flasques caissonnés, paliers fendus, oreilles des vérins
  const z0 = GL.z0;
  const flasque = conge([[0.645, 1.118], [1.112, 0.848], [1.205, 1.07, 0.04], [1.305, 1.32, 0.06], [1.303, 1.56], [1.292, 1.62], [1.15, 1.615], [1.13, 1.53, 0.03], [1.075, 1.49, 0.02]], 0);
  const sup = G(pente(ty(rr(0.545, 0.9, 0.006, 2, 0.271, z0), 0.0122, 'black', { y: 0.0672, trous: [[0.4, 0.25, 0.013], [0.4, -0.27, 0.013]] })));
  for (const s of [1, -1]) {
    const z = z0 + s * 0.355;
    const tr = [[1.13, 0.957, 0.0235], [PIV[0], PIV[1], 0.052]];
    sup.add(tz(flasque, 0.012, 'black', { z: z + s * 0.031, trous: tr, bevel: 0.0014 }), tz(flasque, 0.012, 'black', { z: z - s * 0.031, trous: tr }));
    sup.add(soud([[0.69, 1.146], [1.06, 1.475]].map(([x, y]) => [x, y, z + s * 0.0245]), 0.008, 'black'), T(cordonRond(0.0815, 0.007, 'black', { axis: 'z' }), [PIV[0], PIV[1], z + s * 0.038]));
    // champs du caisson
    for (const [a, b] of [[[0.66, 1.113], [1.075, 1.483]], [[1.297, 1.5], [1.3, 1.325]], [[1.298, 1.32], [1.2, 1.075]], [[1.197, 1.065], [1.115, 0.862]]]) {
      const L = Math.hypot(b[0] - a[0], b[1] - a[1]), an = Math.atan2(b[1] - a[1], b[0] - a[0]);
      sup.add(T(S.box(L, 0.01, 0.052, 'black'), [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, z], [0, 0, an]));
    }
    sup.add(T(S.ring(0.081, 0.0505, 0.086, 'black', { axis: 'z', seg: 40 }), [PIV[0], PIV[1], z]));
    sup.add(T(S.box(0.03, 0.05, 0.086, 'black', { r: 0.004 }), [PIV[0] - 0.086, PIV[1] + 0.02, z]), T(S.box(0.004, 0.02, 0.0865, 'darkSteel'), [PIV[0] - 0.1, PIV[1] + 0.02, z]));
    sup.add(vis([[PIV[0] - 0.086, PIV[1] + 0.045, z + 0.02], [PIV[0] - 0.086, PIV[1] + 0.045, z - 0.02]], 0.0127));
    // oreilles basses des vérins de basculement
    for (const d of [-0.024, 0.024]) sup.add(pente(tz(conge([[0.335, 0.073], [0.465, 0.073], [0.425, 0.135, 0.03], [0.365, 0.135, 0.03]], 0), 0.012, 'black', { z: z0 + s * 0.255 + d, trous: [] })));
    sup.add(soud([[...surPente(0.04, 0.076), z + s * 0.04], [...surPente(0.52, 0.076), z + s * 0.04]], 0.01, 'black'));
  }
  // tirant du vérin de glissière sous la semelle
  sup.add(pente(tz(conge([[0.1, 0.06], [0.3, 0.06], [0.26, -0.135, 0.03], [0.14, -0.135, 0.03]], 0), 0.022, 'black', { z: z0 + 0.0, trous: [[0.268, -0.111, 0.054]].filter(() => false) })));
  sup.add(T(S.ring(0.062, 0.0535, 0.05, 'black', { axis: 'z', seg: 32 }), [cx, cy, z0]));
  // croisillon et voile entre les flasques
  sup.add(tz(conge([[0.70, 1.1], [1.1, 0.87], [1.0, 1.12], [0.86, 1.2]], 0.01), 0.01, 'black', { z: z0 + 0.31 }), tz(conge([[0.70, 1.1], [1.1, 0.87], [1.0, 1.12], [0.86, 1.2]], 0.01), 0.01, 'black', { z: z0 - 0.31 }));
  pt(25, sup, [0.42, 0.45, 0], { labelAt: [1.0, 1.25, 0.35] });

  // 15 : actionneur rotatif à crémaillères (corps, quatre tubes, deux têtes, tourillons)
  const [ax, ay] = ACT;
  const act = G(
    bloc(ax - 0.125, ax + 0.075, ay - 0.142, ay + 0.142, -0.178, 0.162, 'red', 0.006), bloc(ax - 0.1, ax + 0.055, ay - 0.172, ay + 0.172, -0.148, 0.132, 'red', 0.006),
    ...[1, -1].flatMap((h) => [...[-0.078, 0.062].map((z) => T(S.cyl(0.0605, 0.33, 'red', { seg: 32 }), [ax - 0.025, ay + h * 0.32, z])),
      bloc(ax - 0.105, ax + 0.055, ay + h * 0.475, ay + h * 0.558, -0.148, 0.132, 'red', 0.005),
      vis([[-0.09, -0.12], [0.04, -0.12], [-0.09, 0.105], [0.04, 0.105], [-0.09, -0.008], [0.04, -0.008]].map(([x, z]) => [ax + x, ay + h * 0.558, z]), 0.0159, { axis: h > 0 ? 'y' : '-y', m: 'darkSteel' })]),
    T(tourne([[0, -0.4075], [0.042, -0.4075], [0.0455, -0.404], [0.0455, 0.404], [0.042, 0.4075], [0, 0.4075]], 'red', 'z', undefined, 36), [ax, ay, z0]), ...[1, -1].map((s) => T(S.cyl(0.007, 0.0012, 'darkSteel', { axis: 'z', seg: 12 }), [ax, ay, z0 + s * 0.4079])),
    T(S.cyl(0.108, 0.02, 'red', { axis: 'x', seg: 48 }), [ax - 0.13, ay, z0]), T(S.cyl(0.118, 0.05, 'red', { axis: 'x', seg: 48 }), [ax + 0.095, ay, z0]),
    vis(arc(0, 0, 0.092, 0, 315, 7).map(([a, b]) => [ax - 0.14, ay + a, z0 + b]), 0.01, { axis: '-x', m: 'darkSteel' }),
    ...[1, -1].map((h) => T(S.nut(0.034, 0.02, 'zinc', { axis: '-x' }), [ax - 0.115, ay + h * 0.515, z0])),
  );
  const cartel = S.nameplate(0.09, 0.05); act.add(T(cartel, [ax - 0.128, ay + 0.1, 0.09], [0, -PI / 2, 0]));
  pt(15, incline(act), [0.3, 1.05, 0], { labelAt: duMat([ax, ay + 0.3, 0.06]) });
  // 23 plateau de sortie, 22 demi-brides
  const xf = ax + 0.12;
  pt(23, incline(T(G(tourne([[0, 0], [0.075, 0], [0.075, 0.03], [0.09, 0.042], [0.09, 0.06], [0.148, 0.06], [0.148, 0.0795], [0, 0.0795]], 'red', 'x', undefined, 56), T(S.cyl(0.05, 0.012, 'steel', { axis: 'x', seg: 36 }), [0.082, 0, 0]),
    vis(arc(0, 0, 0.062, 0, 330, 11).map(([a, b]) => [0.0795, a, b]), 0.01, { axis: 'x', m: 'darkSteel', rondelle: false })), [xf, ay, z0])), [0.75, 1.0, 0]);
  for (const s of [1, -1]) {
    const c = [...arc(0, 0, 0.128, 4, 176, 22), ...arc(0, 0, 0.092, 176, 4, 22)].map(([a, b]) => [a, b]);
    pt(22, incline(T(G(tx(s > 0 ? c.map(([a, b]) => [b, a]) : c.map(([a, b]) => [-b, a]), 0.022, 'red', { x: 0 }), vis(arc(0, 0, 0.112, 20, 160, 4).map(([a, b]) => [0.011, a, s * b]), 0.0143, { axis: 'x', m: 'darkSteel' })), [xf + 0.035, ay, z0])), [0.55, 1.0, s * 0.28], { noLabel: s < 0 });
  }
  // 17 leviers, 18 bagues, 24 vérins de basculement, 16 axes, 14 valves d'équilibrage
  const haut = [1.178, 1.678], bas = [1.13, 0.957];
  for (const s of [1, -1]) {
    const z = z0 + s * 0.255, o = { noLabel: s < 0 }, dir = Math.atan2(haut[1] - PIV[1], haut[0] - PIV[0]);
    const oreille = (d) => tz((() => { const ux = Math.cos(dir), uy = Math.sin(dir), nx = -uy, ny = ux, L = 0.113; return [...arc(PIV[0], PIV[1], 0.074, (dir * 180) / PI + 70, (dir * 180) / PI + 290, 16), ...arc(PIV[0] + ux * L, PIV[1] + uy * L, 0.034, (dir * 180) / PI - 80, (dir * 180) / PI + 80, 10)]; })(), 0.018, 'red', { z: z + d, trous: [[PIV[0], PIV[1], 0.0495], [haut[0], haut[1], 0.0165]] });
    pt(17, G(T(S.ring(0.074, 0.054, 0.108, 'red', { axis: 'z', seg: 40 }), [...PIV, z]), oreille(-0.034), oreille(0.034)), [-0.15, 1.15, s * 0.35], o);
    pt(18, T(S.ring(0.0538, 0.0492, 0.112, 'brass', { axis: 'z', seg: 40 }), [...PIV, z]), [-0.05, 0.9, s * 0.62], o);
    pt(24, verin([...bas, z], [...haut, z], 0.0475, 0.0225, 0.5, { ro: 0.03, eo: 0.034, ports: false }), [-0.45, 0.85, s * 0.45], o);
    for (const [q, k] of [[haut, 1], [bas, 0]]) pt(16, T(G(S.cyl(0.0162, 0.112, 'zinc', { axis: 'z', seg: 20 }), T(S.cyl(0.022, 0.006, 'zinc', { axis: 'z', seg: 20 }), [0, 0, s * 0.058])), [...q, z]), [-0.3, k ? 1.35 : 0.6, s * 0.75], { noLabel: s < 0 || !k });
    // valve d'équilibrage portée par le vérin : tubes d'acier vers les deux orifices du fût, deux orifices vers l'arrière
    const c = [1.14 - 0.066, 1.17, z], tb = (q) => tuyau([[c[0], c[1] + Math.sign(q[1] - c[1]) * 0.04, z], [c[0] - 0.004, q[1], z], q], 0.0065, 'zinc', { rc: 0.02, radial: 10 });
    pt(14, G(T(G(S.box(0.045, 0.075, 0.05, 'castAlu', { r: 0.003 }), T(S.nut(0.016, 0.018, 'zinc', { axis: '-x' }), [-0.03, 0.028, -s * 0.013]), T(S.cyl(0.004, 0.016, 'zinc', { axis: 'x', seg: 10 }), [-0.044, 0.028, -s * 0.013]), T(S.nut(0.022, 0.016, 'zinc'), [0, -0.045, 0]), T(S.nut(0.022, 0.016, 'zinc'), [0, 0.045, 0]), ...EQUI.map(([y, dz]) => T(S.cyl(0.0095, 0.003, 'zinc', { axis: 'x', seg: 14 }), [-0.0225, y, dz]))), c, [0, 0, 0.065]), tb([1.092, 1.025, z]), tb([1.114, 1.385, z]), T(S.nut(0.022, 0.012, 'zinc', { axis: 'x' }), [1.086, 1.025, z]), T(S.nut(0.022, 0.012, 'zinc', { axis: 'x' }), [1.106, 1.385, z])), [-0.75, 0.55, s * 0.25], o);
  }

  // 12 réservoir d'air (fonds bombés), 9-10 raccords, 8 collecteur d'échappement du surpresseur, 11 soupape
  const R = 0.2115, ra = [-0.373, 0.485, 0.049];
  const dome = (s) => Array.from({ length: 9 }, (_, i) => { const t = (i / 8) * (PI / 2); return [R * Math.cos(t), s * (0.335 + 0.115 * Math.sin(t))]; });
  const cuve = tourne([...dome(-1).reverse(), ...dome(1)], 'black', 'x', undefined, 56);
  pt(12, T(G(cuve, ...[-0.335, 0.335].map((x) => T(cordonRond(R, 0.007, 'black', { axis: 'x' }), [x, 0, 0])), ...[-1, 1].map((s) => T(S.cyl(0.043, 0.05, 'black', { axis: 'x', seg: 28 }), [s * 0.452, 0, 0])),
    ...[-0.236, -0.104, -0.02, 0.06, 0.14].map((x, i) => T(S.cyl(i < 1 ? 0.032 : 0.018, 0.03, 'black', { seg: 20 }), [x, R + 0.005, -0.006])), T(S.box(0.2, 0.004, 0.1, 'black'), [0.05, R * 0.985, -0.1], [-0.5, 0, 0]),
    T(S.nameplate(0.12, 0.07), [0.05, 0.1, R * 0.9], [-0.48, 0, 0])), ra), [-0.5, 0.95, 0]);
  const xm = -0.6, zm = 0.042;
  pt(10, T(raccord(0.021, 0.062), [xm, 0.693, zm]), [-0.55, 1.15, 0]);
  pt(9, T(raccord(0.021, 0.05), [xm, 0.735, zm]), [-0.55, 1.3, 0]);
  const col = tz(conge([[-0.075, -0.02], [-0.04, -0.065], [0.04, -0.065], [0.075, -0.02], [0.05, 0.045], [0.0, 0.065], [-0.05, 0.045]], 0.004), 0.076, 'zinc');
  pt(8, T(G(col, T(S.nut(0.056, 0.018, 'zinc', { axis: 'y' }), [0, 0.066, 0]), P(S.nut(0.05, 0.018, 'zinc'), [-0.066, 0.014, 0], [0, 0, 1.15]), P(S.nut(0.05, 0.018, 'zinc'), [0.066, 0.014, 0], [0, 0, -1.15])), [xm, 0.838, zm]), [-0.55, 1.5, 0]);
  pt(11, T(G(raccord(0.013, 0.045), T(S.cyl(0.021, 0.075, 'castAlu', { seg: 20 }), [0, 0.075, 0]), T(S.cyl(0.015, 0.03, 'castAlu', { axis: 'x', seg: 16 }), [0.028, 0.055, 0]), T(S.nut(0.03, 0.018, 'castAlu'), [0, 0.12, 0]), T(S.cyl(0.013, 0.045, 'castAlu', { seg: 16 }), [0, 0.15, 0]), T(S.cyl(0.006, 0.02, 'castAlu', { seg: 10 }), [0, 0.18, 0]), T(S.box(0.004, 0.075, 0.014, 'zinc'), [-0.024, 0.135, 0], [0, 0, -0.14])), [-0.477, 0.69, zm]), [-0.35, 1.35, 0]);
  // 13 refroidisseur d'air
  pt(13, G(tz(rr(0.012, 0.62, 0.003, 1, 0.547, 0.54), 0.294, 'black', { z: -0.232 }),
    T(S.box(0.112, 0.56, 0.19, 'black', { r: 0.045 }), [0.612, 0.54, -0.23]), ...[-0.372, -0.092].map((z) => bloc(0.54, 0.6, 0.23, 0.85, z - 0.003, z + 0.003, 'black')),
    ...Array.from({ length: 14 }, (_, i) => bloc(0.56, 0.672, 0.3 + i * 0.036, 0.304 + i * 0.036, -0.318, -0.142, 'black')),
    vis([[0.54, 0.82, -0.12], [0.54, 0.82, -0.345], [0.54, 0.26, -0.12], [0.54, 0.26, -0.345]], 0.0127, { axis: '-x' })), [0.2, 1.1, -0.1]);
  // 7 boyau d'air 2 po : du réservoir à la vanne arrière, et au refroidisseur
  pt(7, boyauPts([[-0.848, 0.485, 0.049], [-0.98, 0.485, 0.05], [-1.14, 0.49, 0.06], [-1.36, 0.555, 0.17], [-1.56, 0.612, 0.25], [-1.75, 0.624, 0.266], [-1.985, 0.624, 0.266]], 0.0295, { m: M.tresse }), [-0.1, 0.75, 0.0]);
  pt(7, boyauPts([[0.102, 0.485, 0.049], [0.2, 0.48, 0.048], [0.31, 0.44, -0.02], [0.4, 0.375, -0.12], [0.545, 0.335, -0.17]], 0.0295, { m: M.tresse }), [0.1, 0.9, 0.0], { noLabel: true });
  // 6 bride en deux coquilles, 5 vanne haute pression 2 po
  pt(6, T(collier(0.031, 0.105, 0.04), [-2.0, 0.624, 0.266]), [-0.75, 0.55, 0]);
  pt(5, T(vanne(0.05), [-2.108, 0.624, 0.266], [0, PI, 0]), [-1.0, 0.55, 0]);
  // 19 à 21 : plaque de passage des boyaux, à droite du support
  const pz = [1.045, 1.215, -0.56];
  pt(21, T(G(...[-0.135, 0.135].map((x) => T(S.cyl(0.011, 0.19, 'red', { axis: 'z', seg: 14 }), [x, 0, -0.03])), bloc(-0.14, 0.14, -0.012, 0.012, 0.045, 0.06, 'red')), pz, [0, 0, 1.05]), [0.05, 0.75, -0.45]);
  const plaq = (n, m, d) => tz(rr(0.27, 0.085, 0.004, 1), 0.008, 'red', { trous: Array.from({ length: n * m }, (_, i) => [-0.115 + ((i % n) * 0.23) / (n - 1), m > 1 ? (Math.floor(i / n) - (m - 1) / 2) * 0.042 : 0, d]) });
  pt(19, T(G(P(plaq(6, 2, 0.0115), [0, -0.012, -0.075], [PI / 2 - 0.35, 0, 0])), pz, [0, 0, 1.05]), [0.15, 0.85, -0.6]);
  pt(20, T(G(P(plaq(4, 1, 0.019), [0, 0.022, 0.012], [PI / 2 - 0.35, 0, 0])), pz, [0, 0, 1.05]), [0.25, 0.95, -0.75]);
  // 30 à 33 : prises d'eau et d'air sur le longeron gauche
  [[-1.822, 32, 0.0127], [-1.752, 32, 0.0127], [-1.682, 33, 0.019]].forEach(([x, ref, d], i) => {
    const z = -0.5;
    pt(30, T(G(T(S.nut(0.04, 0.014, 'zinc', { axis: 'z' }), [0, 0.02, 0.012]), T(S.box(0.03, 0.03, 0.03, 'zinc', { r: 0.008 }), [0, 0.02, -0.012]), T(S.nut(0.034, 0.014, 'zinc'), [0, -0.006, -0.012])), [x, 0.632, z - 0.008]), [-0.25, 0.1, -0.6], { noLabel: i > 0 });
    pt(31, T(T(raccord(0.0105, 0.04), null, [PI, 0, 0]), [x, 0.618, z - 0.02]), [-0.25, 0.0, -0.7], { noLabel: i > 0 });
    pt(ref, T(G(P(vanne(d * 0.95 + 0.004), null, [0, 0, -PI / 2])), [x, 0.555, z - 0.02], [0, PI / 2, 0]), [-0.25, -0.12, -0.8], { noLabel: i === 1 });
  });
  return { view: { dir: [1.1, 0.75, 1.15] } };
};

/** Bride de tuyau en deux coquilles (split bloc) dans le plan YZ, axe du tuyau selon X. */
export function collier(r, h = r * 3.4, ep = 0.04, m = 'blue') {
  const w = r * 2.7, demi = (s) => { const a = [...arc(0, 0, r, s > 0 ? 180 : 0, s > 0 ? 0 : -180, 12)]; return s > 0 ? [[-w / 2, 0.0015], ...a.map(([x, y]) => [x, y + 0.0015]), [w / 2, 0.0015], [w / 2, h / 2], [-w / 2, h / 2]] : [[w / 2, -0.0015], ...a.map(([x, y]) => [x, y - 0.0015]), [-w / 2, -0.0015], [-w / 2, -h / 2], [w / 2, -h / 2]]; };
  // boulons aux quatre coins des plaques d'extrémité
  return G(P(tx(demi(1), ep, m), null), P(tx(demi(-1), ep, m), null), bloc(-ep * 0.45, ep * 0.45, h / 2, h / 2 + 0.006, -w / 2, w / 2, 'zinc'),
    vis([[0, h / 2 + 0.006, -w * 0.36], [0, h / 2 + 0.006, w * 0.36]], 0.0095, { tete: 'hex' }), S.shell(r, r * 0.8, ep * 1.5, 'blackCast', { axis: 'x', seg: 24 }));
}
