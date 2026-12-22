// F10 : moteur électrique 115 HP (WEG), lanterne et pompes Rexroth. Axe selon Z ; ventilateur et poulie côté -Z.
import { S, THREE, M, G, T, P, PI, rad, V, fondre, rr, arc, conge, tz, tx, ty, bloc, pliage, vis, visDir, tourne, tuyau, versAxe, geoDe } from './outils.js';

export const MOT = { x: 0.112, y: 1.112 };
const zt = (prof, m, seg = 56) => tourne(prof, m, 'z', undefined, seg);

/** Ailettes longitudinales entre z0 et z1 (rayon intérieur r, contour extérieur presque carré de demi-côté q). */
function ailettes(z0, z1, r, q, m) {
  const o = [];
  for (const [cote, n] of [[0, 15], [1, 13], [2, 13], [3, 9]]) for (let i = 0; i < n; i++) {
    const t = -0.86 + (1.72 * i) / (n - 1);
    if (cote === 1 && Math.abs(t) < 0.32) continue;            // boîte à bornes côté +X
    if (cote === 3 && Math.abs(t) > 0.62) continue;
    const u = t * q * 0.93, h0 = Math.sqrt(Math.max(r * r - u * u, 0.004)) - 0.02, h1 = q * (1.0 - 0.05 * Math.abs(t) ** 3);
    if (h1 - h0 < 0.012) continue;
    const L = z1 - z0 - 0.03 * (1 - Math.abs(t)), f = T(S.box(0.0052, h1 - h0, L, m, { r: 0.0012 }), [0, 0, 0]);
    const g = T(G(T(f, [u, (h0 + h1) / 2, (z0 + z1) / 2])), null, [0, 0, [0, -PI / 2, PI / 2, PI][cote]]);
    o.push(g);
  }
  return o;
}
function moteur() {
  const m = 'blue', B = M.fonteB;
  const g = G(
    // carcasse, flasques, capot de ventilateur
    zt([[0, -0.46], [0.215, -0.46], [0.215, 0.05], [0, 0.05]], B),
    zt([[0, 0.03], [0.236, 0.03], [0.246, 0.04], [0.246, 0.118], [0.225, 0.13], [0.225, 0.145], [0.168, 0.145], [0.16, 0.132], [0.135, 0.128], [0.13, 0.1], [0.06, 0.1], [0.055, 0.118], [0, 0.118]], B),
    zt([[0, -0.684], [0.06, -0.684], [0.17, -0.676], [0.193, -0.655], [0.2, -0.6], [0.215, -0.555], [0.244, -0.5], [0.252, -0.468], [0.252, -0.45], [0.215, -0.45], [0, -0.45]], m),
    ...ailettes(-0.45, 0.035, 0.215, 0.248, B),
    // bossages de levage et de flasque
    ...[1, -1].flatMap((s) => [T(S.box(0.055, 0.045, 0.06, B, { r: 0.006 }), [s * 0.188, 0.178, -0.38]), T(S.box(0.055, 0.045, 0.05, B, { r: 0.006 }), [s * 0.19, 0.18, 0.035]), T(S.box(0.055, 0.045, 0.05, B, { r: 0.006 }), [s * 0.19, -0.165, 0.035])]),
    ...[1, -1].map((s) => vis([[s * 0.19, 0.18, 0.06], [s * 0.19, -0.165, 0.06]], 0.0159, { axis: 'z', m: 'blue' })),
    T(G(S.torus(0.03, 0.0085, 'blue', { axis: 'z' }), T(S.cyl(0.013, 0.02, 'blue', { seg: 14 }), [0, -0.036, 0]), T(S.cyl(0.02, 0.012, 'blue', { seg: 18 }), [0, -0.045, 0])), [0, 0.297, -0.06]),
    T(G(S.torus(0.026, 0.0075, 'blue', { axis: 'z' }), T(S.cyl(0.012, 0.02, 'blue', { seg: 14 }), [0, -0.032, 0])), [-0.205, 0.215, 0.036], [0, 0, 0.75]),
    // pattes à quatre trous, voile évidé
    ...[1, -1].map((s) => G(
      T(tx(conge([[-0.44, 0], [-0.44, 0.032, 0.008], [-0.385, 0.04], [-0.36, 0.095, 0.02], [-0.09, 0.095, 0.02], [-0.065, 0.04], [0.03, 0.032, 0.008], [0.03, 0], [-0.1, 0], [-0.11, 0.009], [-0.3, 0.009], [-0.31, 0]].reverse(), 0), 0.075, B, { trous: [rr(0.09, 0.034, 0.016, 4, -0.21, 0.052).reverse()] }), [s * 0.188, -0.25, 0]),
      T(S.box(0.06, 0.13, 0.3, B, { r: 0.012 }), [s * 0.165, -0.14, -0.215]),
      ...[-0.405, -0.005].flatMap((z) => [T(S.cyl(0.012, 0.0025, 'darkSteel', { seg: 16 }), [s * 0.205, -0.213, z])]))),
    vis([[0.215, -0.216, -0.395], [-0.215, -0.216, -0.395], [0.215, -0.216, -0.005], [-0.215, -0.216, -0.005]], 0.0191),
    // arbres
    zt([[0, -0.76], [0.028, -0.76], [0.0301, -0.757], [0.0301, -0.684], [0, -0.684]], 'steel', 32), zt([[0, 0.118], [0.0325, 0.118], [0.0325, 0.236], [0.0305, 0.238], [0, 0.238]], 'steel', 32),
  );
  // grille du ventilateur : fentes concentriques sombres
  for (let k = 0; k < 6; k++) { const r = 0.075 + k * 0.0145; for (let q = 0; q < 4; q++) { const c = [...arc(0, 0, r + 0.0032, q * 90 + 6, q * 90 + 84, 10), ...arc(0, 0, r - 0.0032, q * 90 + 84, q * 90 + 6, 10)]; g.add(tz(c, 0.002, 'rubber', { z: -0.6835 + (r / 0.17) ** 3 * 0.006 })); } }
  g.add(vis(arc(0, 0, 0.2, 12, 348, 7).map(([x, y]) => [x, y, 0.144]), 0.0159, { axis: 'z', m: 'zinc' }));
  // boîte à bornes en dépouille, couvercle boulonné, marque moulée WEG du dessin F10
  const bb = [[-0.115, 0.13], [-0.13, 0.1], [-0.14, -0.1], [-0.12, -0.13], [0.12, -0.13], [0.14, -0.1], [0.13, 0.1], [0.115, 0.13]].map(([z, y]) => [z - 0.17, y - 0.01]);
  g.add(tx(conge(bb, 0.018), 0.12, B, { x: 0.27 }), tx(conge(bb.map(([z, y]) => [-0.17 + (z + 0.17) * 1.05, -0.01 + (y + 0.01) * 1.05]), 0.02), 0.014, m, { x: 0.335 }), tx(conge(bb.map(([z, y]) => [-0.17 + (z + 0.17) * 0.93, -0.01 + (y + 0.01) * 0.93]), 0.03), 0.055, m, { x: 0.366, bevel: 0.006 }));
  g.add(vis([[0.342, 0.108, -0.063], [0.342, 0.108, -0.277], [0.342, -0.128, -0.063], [0.342, -0.128, -0.277]], 0.011, { axis: 'x', m: 'zinc' }));
  const L = (z, y, l, h) => T(S.box(0.004, h, l, m), [0.401, y, z]);
  g.add(marque(0.401, -0.17, L));
  g.add(T(S.cyl(0.026, 0.05, 'zinc', { seg: 6 }), [0.28, -0.165, -0.24]), T(S.cyl(0.02, 0.06, 'black', { seg: 18 }), [0.28, -0.205, -0.24]));
  // plaque signalétique
  g.add(T(S.nameplate(0.13, 0.062), [-0.219, 0.09, -0.21], [0, -PI / 2, 0]), T(S.box(0.02, 0.075, 0.145, B, { r: 0.003 }), [-0.212, 0.09, -0.21]));
  return g;
}
/** Lettres moulées WEG lues depuis +X (Z décroît vers la droite du lecteur). */
function marque(x, zc, L) {
  const seg = (u, y, l, h) => L(zc - u, y - 0.01, l, h);
  return G(
    seg(-0.075, 0, 0.007, 0.05), seg(-0.055, -0.006, 0.007, 0.038), seg(-0.035, 0, 0.007, 0.05), seg(-0.055, -0.0225, 0.045, 0.006),
    seg(-0.018, 0, 0.007, 0.05), seg(-0.002, 0.0215, 0.03, 0.007), seg(-0.002, 0, 0.026, 0.007), seg(-0.002, -0.0215, 0.03, 0.007),
    seg(0.03, 0, 0.007, 0.05), seg(0.046, 0.0215, 0.032, 0.007), seg(0.046, -0.0215, 0.032, 0.007), seg(0.061, -0.012, 0.007, 0.024), seg(0.055, -0.001, 0.016, 0.007),
  );
}
/** Pompe à pistons A10VO le long de +Z depuis sa bride ; k : échelle (71 : 1 ; 28 : 0.76). */
function pompe(k, L, reg) {
  const m = 'blackCast', g = G(
    tz(conge([[-0.1, 0.022, 0.018], [-0.04, 0.074, 0.03], [0.04, 0.074, 0.03], [0.1, 0.022, 0.018], [0.1, -0.022, 0.018], [0.04, -0.074, 0.03], [-0.04, -0.074, 0.03], [-0.1, -0.022, 0.018]]), 0.02, m, { z: 0.01 }),
    zt([[0, 0.015], [0.07, 0.015], [0.074, 0.03], [0.083, 0.07], [0.086, 0.15], [0.08, 0.165], [0, 0.165]], m, 36),
    tz(conge([[-0.082, 0.05, 0.02], [-0.05, 0.085, 0.02], [0.05, 0.085, 0.02], [0.082, 0.05, 0.02], [0.088, -0.03, 0.02], [0.06, -0.085, 0.02], [-0.06, -0.085, 0.02], [-0.088, -0.03, 0.02]]), 0.085, m, { z: 0.205, bevel: 0.003 }),
    T(S.box(0.07, 0.05, 0.08, m, { r: 0.01 }), [0, 0.085, 0.12]), T(S.nut(0.034, 0.014, 'zinc'), [0, 0.114, 0.12]), T(S.nut(0.024, 0.012, 'zinc'), [0.045, 0.09, 0.05]),
    ...[1, -1].map((s) => T(S.box(0.03, 0.075, 0.075, m, { r: 0.004 }), [s * 0.083, -0.005, 0.2])),
    vis([[0.08, 0, 0.02], [-0.08, 0, 0.02]], 0.0159, { axis: 'z' }), vis([[0.06, 0.06, 0.2475], [-0.06, 0.06, 0.2475], [0.065, -0.06, 0.2475], [-0.065, -0.06, 0.2475]], 0.0127, { axis: 'z', m: 'darkSteel' }),
  );
  if (reg) g.add(T(S.box(0.05, 0.055, 0.13, m, { r: 0.005 }), [0.045, 0.11, 0.21]), T(S.nut(0.022, 0.02, 'zinc', { axis: 'z' }), [0.035, 0.115, 0.285]), T(S.cyl(0.006, 0.03, 'zinc', { axis: 'z', seg: 10 }), [0.035, 0.115, 0.3]), T(S.nut(0.022, 0.02, 'zinc', { axis: 'z' }), [0.058, 0.1, 0.285]), T(S.cyl(0.006, 0.026, 'zinc', { axis: 'z', seg: 10 }), [0.058, 0.1, 0.3]));
  g.scale.set(k, k, L / 0.2475);
  return G(g);
}
/** Orifices des quatre coudes (bout libre et direction), pour les boyaux de la vue d'ensemble. */
export const PORTS = {};
/** Coude sur bride : base b sur la face de la pompe, sortie n (normale), virage vers d. */
function coudeBride(r, b, n, d, h, l) {
  const B = V(b), N = V(n), D = V(d);
  const p1 = B.clone().addScaledVector(N, h), p2 = p1.clone().addScaledVector(D, l);
  const t = tuyau([B, p1, p2], r, 'zinc', { rc: r * 2.4, radial: 16 }); const c = G(T(S.cyl(r * 1.45, r * 0.6, 'zinc', { seg: 24 }), [0, 0, 0]), T(S.nut(r * 2.9, r * 0.9, 'zinc'), [0, -r * 0.75, 0]));
  versAxe(p2, d).decompose(c.position, c.quaternion, c.scale);
  return { o: G(t, c), bout: p2.addScaledVector(D, r * 0.3).toArray() };
}
/** Demi-bride (côté s) sur une face de normale ±X ou ±Y. */
function demiBride(r, b, n, s) {
  const g = G(G(ty([...arc(0, 0, r * 1.12, -80, 80, 10).reverse(), [r * 0.25, r * 1.9], [r * 1.6, r * 2.1], [r * 2.0, r * 1.5], [r * 2.0, -r * 1.5], [r * 1.6, -r * 2.1], [r * 0.25, -r * 1.9]].reverse(), r * 0.75, 'zinc', { y: r * 0.375 }), vis([[r * 1.4, r * 0.75, r * 1.35], [r * 1.4, r * 0.75, -r * 1.35]], r * 0.55, { m: 'darkSteel' })));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(n)); g.quaternion.copy(q); g.position.set(...b);
  if (s < 0) g.children[0].rotation.y = PI;
  return G(g);
}

export const F10 = (api) => {
  const pt = (ref, o, e, opt) => api.part(ref, fondre(T(G(o), [MOT.x, MOT.y, 0])), e, opt);
  pt(5, moteur(), [0, 0, 0], { labelAt: [MOT.x, MOT.y + 0.26, -0.25] });
  // Poulie à trois gorges C de 9 po, moyeu conique, boulons, clavette
  pt(4, zt([[0.055, -0.788], [0.1, -0.788], [0.102, -0.78], [0.1145, -0.788], [0.1145, -0.783], [0.098, -0.777], [0.098, -0.769], [0.1145, -0.763], [0.1145, -0.758], [0.098, -0.752], [0.098, -0.744], [0.1145, -0.738], [0.1145, -0.733], [0.098, -0.727], [0.098, -0.719], [0.1145, -0.713], [0.1145, -0.707], [0.055, -0.707], [0.055, -0.788]], 'zinc', 56), [0, 0, -0.35]);
  pt(1, zt([[0.0305, -0.804], [0.074, -0.804], [0.076, -0.802], [0.076, -0.79], [0.0545, -0.79], [0.052, -0.72], [0.0305, -0.72]], 'zinc', 48), [0, 0, -0.62]);
  for (let i = 0; i < 3; i++) { const a = (i / 3) * 2 * PI + 0.5; pt(2, T(S.bolt(0.011, 0.03, 'darkSteel', { axis: '-z', washer: true }), [Math.cos(a) * 0.064, Math.sin(a) * 0.064, -0.804]), [0, 0, -0.8], { noLabel: i > 0 }); }
  pt(3, bloc(-0.008, 0.008, 0.027, 0.038, -0.795, -0.72, 'steel', 0.0008), [0, 0.16, -0.5]);
  // Accouplement dans la lanterne
  const demiAcc = (z0, s) => G(S.shell(0.05, 0.033, 0.034, 'zinc', { axis: 'z', pos: [0, 0, z0], seg: 40 }), ...[0, 1, 2].map((k) => { const a0 = k * 120 + (s > 0 ? 0 : 60); return tz([...arc(0, 0, 0.05, a0, a0 + 46, 6), ...arc(0, 0, 0.035, a0 + 46, a0, 6)], 0.022, 'zinc', { z: z0 + s * 0.028 }); }));
  pt(6, bloc(-0.009, 0.009, 0.028, 0.04, 0.18, 0.232, 'steel', 0.0008), [0, 0.2, 0.18]);
  pt(7, demiAcc(0.2, 1), [0, 0.0, 0.32]);
  pt(9, G(S.ring(0.034, 0.02, 0.02, 'rubber', { axis: 'z', pos: [0, 0, 0.229] }), ...Array.from({ length: 6 }, (_, k) => tz([...arc(0, 0, 0.049, k * 60 + 48, k * 60 + 58, 3), ...arc(0, 0, 0.03, k * 60 + 58, k * 60 + 48, 3)], 0.02, 'rubber', { z: 0.229 }))), [0, 0, 0.42]);
  pt(8, G(demiAcc(0.258, -1), S.shell(0.033, 0.016, 0.03, 'zinc', { axis: 'z', pos: [0, 0, 0.262] })), [0, 0, 0.52]);
  // Lanterne d'aluminium : bride ronde, tronc de pyramide ajouré, bride de pompe
  const zl0 = 0.146, zl1 = 0.345;
  const pan = (a) => { // un côté de la lanterne : trapèze entre la bride ronde et la bride hexagonale
    const w0 = 0.118, w1 = 0.085, r0 = 0.172, r1 = 0.1, L = zl1 - zl0 - 0.02, pl = Math.atan2(r0 - r1, L), h = Math.hypot(L, r0 - r1);
    const o = tz(conge([[-w0, 0], [w0, 0], [w1, h], [-w1, h]].reverse(), 0), 0.009, 'castAlu', { trous: a === 0 ? [conge([[-0.06, 0.03, 0.01], [0.06, 0.03, 0.01], [0.05, 0.13, 0.01], [-0.05, 0.13, 0.01]], 0).reverse()] : [] });
    return P(P(o, [0, r0, zl0 + 0.018], [PI / 2 + pl, 0, 0]), null, [0, 0, (a * PI) / 2]);
  };
  pt(11, G(zt([[0.13, zl0], [0.226, zl0], [0.228, zl0 + 0.002], [0.228, zl0 + 0.016], [0.226, zl0 + 0.018], [0.13, zl0 + 0.018], [0.13, zl0]], 'castAlu', 64),
    ...[0, 1, 2, 3].map(pan), ...[45, 135, 225, 315].map((a) => T(G(T(S.box(0.045, 0.012, 0.19, 'castAlu', { r: 0.003 }), [0, 0.156, zl0 + 0.1], [0.42, 0, 0])), null, [0, 0, rad(a)])),
    tz(conge([[-0.12, 0.03, 0.01], [-0.08, 0.1, 0.01], [0.08, 0.1, 0.01], [0.12, 0.03, 0.01], [0.12, -0.03, 0.01], [0.08, -0.1, 0.01], [-0.08, -0.1, 0.01], [-0.12, -0.03, 0.01]]), 0.02, 'castAlu', { z: zl1 - 0.01, trous: [[0, 0, 0.0635]] })), [0, 0, 0.66]);
  { const pl = Math.atan2(0.072, 0.179); pt(10, P(S.box(0.15, 0.004, 0.13, 'orange', { r: 0.0015 }), [0, 0.147, zl0 + 0.098], [pl, 0, 0]), [0, 0.32, 0.66]); }
  [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(([sx, sy], i) => pt(12, T(S.bolt(0.0159, 0.03, 'darkSteel', { axis: 'z' }), [sx * 0.143, sy * 0.143, zl0 + 0.018]), [sx * 0.1, sy * 0.1, 0.8], { noLabel: i > 0 }));
  // Pompe principale A10VO71 et pompe A10VO28 en bout
  const z71 = 0.346, z28 = 0.62;
  pt(16, T(pompe(1, 0.27, false), [0, 0, z71]), [0, 0, 0.95]);
  pt(23, T(pompe(0.8, 0.205, true), [0, 0, z28]), [0, 0, 1.2]);
  // orifices de fuite des deux pompes (sur le dessus)
  PORTS.drain71 = [MOT.x, MOT.y + 0.121, z71 + (0.12 * 0.27) / 0.2475]; PORTS.drain28 = [MOT.x, MOT.y + 0.8 * 0.121, z28 + (0.12 * 0.205) / 0.2475];
  // Brides fendues, joints, coudes : aspirations vers le bas (32, 20), refoulements vers le haut (16, 12)
  const lignes = [
    { r: 0.0255, b: [-0.088, -0.005, z71 + 0.205], n: [-1, 0, 0], d: [-0.707, -0.33, -0.625], h: 0.06, l: 0.06, br: 14, jo: 15, co: 13, cle: 'aspi71', e: [-0.35, -0.2, 0.95] },
    { r: 0.0145, b: [0.099, -0.005, z71 + 0.205], n: [1, 0, 0], d: [0, 1, 0], h: 0.045, l: 0.05, br: 18, jo: 17, co: 19, cle: 'ref71', e: [0.35, 0.25, 0.95] },
    { r: 0.017, b: [-0.072, -0.005, z28 + 0.16], n: [-1, 0, 0], d: [-0.707, -0.33, -0.625], h: 0.045, l: 0.045, br: 25, jo: 24, co: 26, cle: 'aspi28', e: [-0.35, -0.2, 1.2] },
    { r: 0.0115, b: [0.08, -0.005, z28 + 0.16], n: [1, 0, 0], d: [0, 1, 0], h: 0.038, l: 0.045, br: 21, jo: 22, co: 20, cle: 'ref28', e: [0.35, 0.25, 1.2] },
  ];
  for (const q of lignes) {
    const c = coudeBride(q.r, q.b, q.n, V(q.d).normalize().toArray(), q.h, q.l);
    PORTS[q.cle] = { p: [c.bout[0] + MOT.x, c.bout[1] + MOT.y, c.bout[2]], d: V(q.d).normalize().toArray(), r: q.r };
    const e = (k) => [q.e[0] * k, q.e[1] * k, q.e[2]];
    pt(q.jo, T(S.torus(q.r * 1.05, 0.0022, 'rubber', { axis: 'x' }), [q.b[0] + q.n[0] * 0.001, q.b[1], q.b[2]]), e(0.35));
    for (const s of [1, -1]) pt(q.br, demiBride(q.r, q.b, q.n, s), [e(0.7)[0], e(0.7)[1] + s * 0.03, q.e[2]], { noLabel: s < 0 });
    pt(q.co, c.o, e(1.1));
  }
  return { view: { dir: [1, 0.65, 1.0] } };
};
