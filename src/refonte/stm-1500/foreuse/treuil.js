// Treuil de câble 10 000 pi UM-032-100A (pages 8.0 à 8.4), capot en position haute. Repère local : x = 0 au bout avant du
// bâti (813 long), y = 0 sous le bâti, z = 0 au milieu ; transmission et volant côté +Z.
import { S, k, tXY, tYZ, tXZ, bx, cy, tu, to, hX, hY, hZ, rr, arc, oblong, cord, cordR, gr, souder, memo, vis, rond, ecr, ecrFrein, zerk, jic, marquer, logoUM, chaineRouleaux } from './outils.js';

const N = 'black';
const T0 = [546, 245];      // axe du tambour
const LV = 400;             // entraxe tambour → vis-mère
const A0 = 40.9;            // capot relevé (page 1.01) ; −11,6° en position basse
const MO = [186, 168];      // axe du moteur
/** Repère du capot : origine à l'axe du tambour, X vers la vis-mère. */
const cap = (o) => gr([o], [T0[0], T0[1], 0], [0, 0, A0]);
const dirCap = (a, b, c) => { const r = (A0 * Math.PI) / 180; return [a * Math.cos(r) - b * Math.sin(r), a * Math.sin(r) + b * Math.cos(r), c]; };
const n1 = (i) => ({ noLabel: i > 0 });

const bati = () => souder(
  // Cadre bas en tube 4 × 2, longerons hauts, traverses.
  [-1, 1].map((s) => (s > 0 ? hX(0, 813, 0, 101.6, 299, 349.5, 6, N) : hX(0, 813, 0, 101.6, -349.5, -299, 6, N))),
  hZ(0, 50.8, 0, 101.6, -299, 299, 6, N), hZ(762, 813, 0, 101.6, -299, 299, 6, N),
  [-1, 1].map((s) => (s > 0 ? hX(105, 690, 101.6, 165, 300, 388, 6, N) : hX(105, 690, 101.6, 165, -388, -300, 6, N))),
  [-1, 1].map((s) => [cord([[108, 103, s * 351], [688, 103, s * 351]], 8, N), bx(440, 652, 165, 171, s * 306, s * 384, N, 1)]),
  // Poteaux avant et anses de manutention.
  [-1, 1].map((s) => [s > 0 ? hY(55, 105, 101.6, 230, 250, 300, 6, N) : hY(55, 105, 101.6, 230, -300, -250, 6, N), bx(56, 104, 228, 233, s * 251, s * 299, N, 1),
    tXY([[56, 128], [56, 226], [30, 222], ...arc(28, 205, 20, 95, 215, 6), [44, 140]], s * 275 - 6, s * 275 + 6, N, [oblong(34, 196, 40, 16, 60)])]),
  // Six trous bagués du tube avant (page 8.1), pattes du bras inférieur, tige de renvoi.
  [-190, 0, 190].flatMap((z) => [30, 74].map((y) => [tu('x', 13, 8, -2, 1, y, z, N, 20), tu('x', 13, 8, 50, 53, y, z, N, 20)])),
  [-1, 1].map((s) => [tXY([[224, 165], [224, 185], ...arc(248, 181, 18, 160, 20, 8), [272, 185], [272, 165]], s * 372 - 5, s * 372 + 5, N, [[248, 181, 7]]), tYZ([[s * 300, 165], [s * 366, 165], [s * 366, 172], [s * 306, 172], [s * 306, 200], [s * 300, 200]], 172, 206, N), tYZ([[s * 300, 165], [s * 366, 165], [s * 366, 172], [s * 306, 172], [s * 306, 200], [s * 300, 200]], 368, 402, N)]));

/** Coussinet à semelle HCPE211. */
const palier = () => memo('hcpe211', () => [
  tXY([[-105, 0], [105, 0], [105, 20], [74, 26], [58, 60], ...arc(0, 74, 56, -10, 190, 20), [-58, 60], [-74, 26], [-105, 20]], -27, 27, 'castIron', [[0, 74, 44]]),
  tu('z', 44, 25.6, -34, 34, 0, 74, 'steel', 36), tu('z', 36, 25.6, 34, 46, 0, 74, 'gunmetal', 30), gr([zerk('y')], [0, 128, 0]), [-82, 82].map((x) => bx(x - 14, x + 14, 18, 22, -14, 14, 'castIron', 2))]);

export const etape4 = (api, { sans = null } = {}) => {
  const Tz = T0;
  api.part('8', bati(), [0, -0.15, 0]);
  // Tambour : flasques, fût, arbre, câble enroulé (note de la page 8.0).
  const spires = [], zA = -262, zB = 206, pc = 6.35;
  const rc = 146, prof = [[rc - 3, zA]];
  for (let z = zA; z < zB - 1; z += pc) prof.push([rc - 2.6, z], [rc, z + pc * 0.3], [rc, z + pc * 0.7]);
  prof.push([rc - 3, zB], [100, zB], [100, zA]);
  spires.push(to('z', prof, Tz[0], Tz[1], 'steel', 44));
  api.part('9', souder([[-278, -268], [212, 222]].map(([a, b]) => [to('z', [[26, a], [246, a], [248, a + 2], [248, b - 2], [246, b], [26, b]], Tz[0], Tz[1], N, 72), cordR('z', 86, [Tz[0], Tz[1], a < 0 ? b : a], 8, N)]), tu('z', 85, 78, -268, 212, Tz[0], Tz[1], N, 48), cy('z', 25.4, -398, 440, Tz[0], Tz[1], 'steel', 32), spires,
    S.tube([[T0[0] + 140, T0[1] + 40, 60], [T0[0] + 190, T0[1] + 128, 24], [T0[0] + 262, T0[1] + 228, 6], [T0[0] + 322, T0[1] + 318, 0]].map((p) => p.map((v) => v * k)), 0.003, 'steel', { seg: 30, radial: 6 })), [0, 0.28, 0]);
  // Paliers, leurs boulons et rondelles de tension.
  for (const s of [-1, 1]) {
    api.part('7', gr([palier()], [Tz[0], Tz[1] - 74, s * 345], s < 0 ? [0, 180, 0] : null), [0, 0.16, s * 0.1]);
    for (const x of [-82, 82]) { api.part('6', rond(0.5, 'y', [Tz[0] + x, Tz[1] - 52, s * 345], 'blackOxide'), [0, 0.24, s * 0.1], { noLabel: s < 0 || x > 0 }); api.part('4', vis(0.5, 1.75, 'y', [Tz[0] + x, Tz[1] - 49, s * 345]), [0, 0.32, s * 0.1], { noLabel: s < 0 || x > 0 }); }
    // Chapes de pivot du capot : bague et triangle.
    api.part('13', souder(tXY([[T0[0] - 118, 171], [T0[0] + 128, 171], ...arc(T0[0], T0[1], 47, 10, 170, 16)], s * 384 - 5, s * 384 + 5, N, [[T0[0], T0[1], 30]]), tu('z', 47, 38, s > 0 ? 379 : -404, s > 0 ? 404 : -379, T0[0], T0[1], N, 36), cordR('z', 47, [T0[0], T0[1], s * 390], 6, N)), [0, 0.1, s * 0.22], n1(s < 0 ? 1 : 0));
  }
  // Moteur White RE12, sa platine, raccords.
  const [mx, my] = MO;
  api.part('18', souder(cy('z', 62, 56, 84, mx, my, 'blackCast', 40), [0, 1, 2].map((i) => tu('z', 60, 40, 85 + i * 13, 96 + i * 13, mx, my, 'blackCast', 40)), cy('z', 58, 84, 124, mx, my, 'blackCast', 36), cy('z', 56, 124, 176, mx, my, 'blackCast', 36), tXY([[mx - 34, my], [mx + 34, my], [mx + 30, my + 66], [mx - 30, my + 66]], 136, 178, 'blackCast'), cy('z', 48, 176, 196, mx, my, 'blackCast', 32), tXY(Array.from({ length: 8 }, (_, i) => arc(mx, my, i % 2 ? 56 : 72, i * 45 - 14 + 22.5, i * 45 + 14 + 22.5, 3)).flat(), 196, 212, 'blackCast'), cy('z', 16, 212, 296, mx, my, 'steel', 24),
    [-60, 0, 60, 120, 180, 240].map((a) => cy('z', 6, 52, 56, mx + 46 * Math.cos(a * Math.PI / 180), my + 46 * Math.sin(a * Math.PI / 180), 'blackOxide', 6))), [0, 0.06, -0.24]);
  for (const x of [-22, 22]) api.part('1', marquer(jic(12, 'y', [mx + x, my + 65, 157]), x < 0 ? 'TREUIL_A' : 'TREUIL_B', 12, false), [0, 0.18, -0.24], { noLabel: x > 0 });
  api.part('17', souder(tXY([[mx - 128, 103], [mx + 82, 103], [mx + 82, my + 30], [mx + 40, my + 84], [mx - 40, my + 84], [mx - 110, my + 40]], 212, 222, N, [[mx, my, 40], [mx - 96, my - 30, 10], ...[45, 135, 225, 315].map((a) => [mx + 62 * Math.cos(a * Math.PI / 180), my + 62 * Math.sin(a * Math.PI / 180), 5.6])])), [0, 0.06, -0.12]);
  [45, 135, 225, 315].forEach((a, i) => api.part('3', vis(0.4375, 1.5, 'z', [mx + 62 * Math.cos(a * Math.PI / 180), my + 62 * Math.sin(a * Math.PI / 180), 222]), [0, 0.06, 0.1], n1(i)));
  for (const [i, y] of [[0, my - 30], [1, 122]]) { const x = i ? mx + 62 : mx - 96; api.part('20', rond(0.75, '-z', [x, y, 212]), [0, 0.02, -0.3], n1(i)); api.part('5', vis(0.75, 2.5, '-z', [x, y, 208.6]), [0, 0.02, -0.38], n1(i)); }
  // Transmission par chaîne 80 : 14 et 28 dents.
  const zc = 262, r28 = 113.4, r14 = 57;
  api.part('12', souder(S.gear((r28 - 9) * k, (r28 + 6) * k, 28, 0.0146, 'blackOxide', { axis: 'z', hole: 0.0256, pos: [T0[0] * k, T0[1] * k, zc * k] }), tu('z', 46, 25.6, zc - 30, zc + 7, T0[0], T0[1], 'blackOxide', 36)), [0, 0.24, 0.12]);
  api.part('11', souder(S.gear((r14 - 9) * k, (r14 + 6) * k, 14, 0.0146, 'blackOxide', { axis: 'z', hole: 0.0162, pos: [mx * k, my * k, zc * k] }), tu('z', 34, 16.2, zc + 7, zc + 28, mx, my, 'blackOxide', 30)), [0, 0.1, 0.16]);
  api.part('16', souder(chaineRouleaux(T0, r28, MO, r14, 25.4, zc)), [0, 0.18, 0.26]);
  api.part('14', bx(T0[0] - 6.3, T0[0] + 6.3, T0[1] + 21, T0[1] + 33, zc - 28, zc + 22, 'steel', 1), [0, 0.38, 0.12]);
  api.part('15', bx(mx - 4, mx + 4, my + 13, my + 21, zc - 6, zc + 29, 'steel', 1), [0, 0.2, 0.2]);
  api.part('21', cy('x', 4.7, T0[0] + 34, T0[0] + 46.5, T0[1], zc - 18, 'blackOxide', 12), [0.1, 0.24, 0.12]);
  api.part('22', cy('x', 3.9, mx + 25, mx + 34.5, my, zc + 18, 'blackOxide', 12), [0.1, 0.1, 0.16]);
  // Carter 80 : enveloppe des deux pignons, ouverte vers le bas, trois pattes.
  const R1 = 142, R2 = 84, D = Math.hypot(mx - T0[0], my - T0[1]), th = Math.atan2(my - T0[1], mx - T0[0]), al = Math.acos((R1 - R2) / D), de = (a) => (a * 180) / Math.PI;
  const dessus = [...arc(T0[0], T0[1], R1, -28, de(th - al), 26), ...arc(mx, my, R2, de(th - al), 196, 10)];
  const dessous = [...arc(T0[0], T0[1], R1 - 3.2, -28, de(th - al), 26), ...arc(mx, my, R2 - 3.2, de(th - al), 196, 10)].reverse();
  api.part('10', souder(tXY([...dessus, ...dessous], 226, 296, N), tXY([...dessus, [mx - 78, 104], [mx + 230, 104], [T0[0] - 60, 172], [T0[0] + 60, 172], [T0[0] + 125, 178]], 293, 296.5, N, [[T0[0], T0[1], 62], [mx, my, 24]]),
    [[mx - 92, 168], [mx + 150, 292], [T0[0] + 70, 372]].map(([x, y]) => [cy('z', 8, 222, 302, x, y, 'blackOxide', 6), bx(x - 12, x + 12, y - 12, y + 12, 226, 232, N, 1)]), [mx + 12, mx + 210].map((x) => tYZ([[293, 104], [334, 104], [334, 108], [297, 108], [297, 150], [293, 150]].map(([a, b]) => [a, b + 61.5]), x - 18, x + 18, N))), [0, 0.12, 0.42]);
  [mx + 12, mx + 210].forEach((x, i) => { api.part('19', rond(0.375, 'y', [x, 169.6, 318]), [0, 0.1, 0.5], n1(i)); api.part('2', vis(0.375, 1, 'y', [x, 171.5, 318]), [0, 0.16, 0.5], n1(i)); });
  if (sans !== 'P041') api.part('25', api.sub('P041', { seul: true }), [0, 0.5, 0]);
  if (sans !== 'P040') api.part('24', api.sub('P040', { seul: true }), [0, 0.5, 0.3]);
  if (sans !== 'P039') api.part('23', api.sub('P039', { seul: true }), [0, 0.5, 0.5]);
  return { view: { dir: [-0.95, 0.7, 1.0] } };
};

const contexte = (api, seul, id) => { if (!seul) api.add(api.sub('P042', { sans: id })); };

// ------------------------------------------------------------------ 8.3 : capot, bras, vis-mère, guide-câble
export const etape3 = (api, { seul = false } = {}) => {
  contexte(api, seul, 'P041');
  const c = (ref, o, [a, b, z], op) => api.part(ref, cap(o), dirCap(a, b, z), op);
  // Capot arrière 105A : joues à œil de pivot, fond, dos, lisière de charnière.
  const joue = [...arc(0, 0, 58, 110, 262, 16), [335, -128], [456, -80], [462, -70], [462, 92], [452, 100], [350, 118], [306, 158], [250, 150]];
  const tole = (x0, y0, x1, y1, z0, z1, t = 4) => { const L = Math.hypot(x1 - x0, y1 - y0); return gr([bx(0, L, -t / 2, t / 2, z0, z1, N, 1)], [x0, y0, 0], [0, 0, (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI]); };
  c('1', souder([-1, 1].map((s) => [tXY(joue, s * 396 - 3, s * 396 + 3, N, [[0, 0, 38.5], [LV, 0, 34], ...[45, 135, 225, 315].map((a) => [LV + 50 * Math.cos(a * Math.PI / 180), 50 * Math.sin(a * Math.PI / 180), 5.2])]), cord([[340, -125, s * 391], [454, -79, s * 391]], 6, N)]),
    tole(460, -78, 460, 98, -394, 394, 5), tole(335, -126, 459, -78, -394, 394, 4), tole(307, 156, 346, 121, -394, 394, 4), tole(346, 121, 346, 100, -394, 394, 4), tole(460, 97, 440, 104, -394, 394, 4),
    [-1, 1].flatMap((s) => [[-222, -188], [-298, -264]].map(([a, b]) => cy('z', 10, s > 0 ? -b : a, s > 0 ? -a : b, 309, 164, N, 16)))), [0.05, 0.05, 0]);
  // Capot avant 108A : trois pans pliés, joues, fenêtre, logo découpé.
  const L1 = Math.hypot(163, -57), an = (Math.atan2(-57, 163) * 180) / Math.PI;
  const logo = logoUM(0, 0, 1).map((P) => P.map(([a, b]) => [118 + (b - 1) * 62, -58 + a * 50]));
  c('2', souder(gr([tXZ(rr(0, L1, -392, 392, 1), -2, 2, N, [rr(10, 52, -178, 178, 4), ...logo.map((P) => P.map(([x, z]) => [Math.min(x + 40, L1 - 6), z]))])], [50, 298, 0], [0, 0, an]), tole(213, 241, 306, 160, -392, 392, 4),
    [-1, 1].map((s) => tXY([[48, 297], [213, 240], [303, 160], [250, 135], [60, 104], [-9, 102]], s * 389 - 2.5, s * 389 + 2.5, N)), [-1, 1].flatMap((s) => [[-264, -222], [-188, -180], [-306, -298]].map(([a, b]) => cy('z', 10, s > 0 ? -b : a, s > 0 ? -a : b, 309, 164, N, 16))), [-1, 1].map((s) => cy('z', 5.5, s * 243 - 74, s * 243 + 74, 309, 164, 'steel', 12))), [-0.12, 0.16, 0]);
  // Vis-mère croisée, paliers PFL206 et roulements SB206.
  const helice = (sg) => S.tube(Array.from({ length: 169 }, (_, i) => { const t = i / 168, a = sg * t * 12 * Math.PI * 2; return [(LV + 19.6 * Math.cos(a)) * k, 19.6 * Math.sin(a) * k, (-268 + 536 * t) * k]; }), 0.0038, 'gunmetal', { seg: 420, radial: 6 });
  c('5', souder(to('z', [[0, -414], [15.8, -414], [15.8, -345], [22, -340], [22, 340], [15.8, 345], [15.8, 470], [12.5, 472], [12.5, 556], [0, 556]], LV, 0, 'steel', 30), helice(1), helice(-1)), [0.32, 0.1, 0]);
  const losange = [...arc(0, 0, 42, -50, 50, 8), ...arc(0, 58, 14, 40, 140, 6), ...arc(0, 0, 42, 130, 230, 8), ...arc(0, -58, 14, 220, 320, 6)];
  for (const s of [-1, 1]) {
    for (const [i, e] of [[0, 1], [1, -1]]) c('13', gr([memo('pfl206', () => tXY(losange, -1.6, 1.6, 'zinc', [[0, 0, 26], [0, 58, 5], [0, -58, 5]]))], [LV, 0, s * (396 + e * 5)], [0, 0, 45]), [0.12, 0, s * (0.16 + e * 0.05)], { noLabel: s < 0 || i > 0 });
    c('14', gr([memo('sb206', () => [tu('z', 31, 24, -8, 8, 0, 0, 'steel', 32), tu('z', 23.6, 20.6, -7, 7, 0, 0, 'rubber', 28), tu('z', 20.5, 16, -9, 19, 0, 0, 'steel', 28)])], [LV, 0, s * 396], s < 0 ? [0, 180, 0] : null), [0.12, 0, s * 0.16], n1(s < 0 ? 1 : 0));
    for (const [j, a] of [[0, 135], [1, 315]]) {
      const x = LV + 58 * Math.cos(a * Math.PI / 180), y = 58 * Math.sin(a * Math.PI / 180), ax = s > 0 ? 'z' : '-z', n = { noLabel: s < 0 || j > 0 };
      c('7', rond(0.375, ax, [x, y, s * 402.6]), [0.12, 0, s * 0.28], n); c('9', vis(0.375, 1.25, ax, [x, y, s * 404.5]), [0.12, 0, s * 0.34], n);
      c('7', rond(0.375, s > 0 ? '-z' : 'z', [x, y, s * 389.4]), [0.12, 0, s * 0.02], { noLabel: true }); c('11', ecrFrein(0.375, s > 0 ? '-z' : 'z', [x, y, s * 387.6]), [0.12, 0, -s * 0.03], n);
    }
    // Circlip du pivot, bras télescopiques à trous.
    c('15', gr([memo('circlip76', () => tXY([...arc(0, 0, 53, -75, 255, 26), ...arc(0, 0, 47.6, 255, -75, 26)], -1.2, 1.2, 'gunmetal'))], [0, 0, s * 402]), [0, 0, s * 0.3], n1(s < 0 ? 1 : 0));
    const B0 = [248, 181], r = (A0 * Math.PI) / 180, B1 = [T0[0] + 293 * Math.cos(r) - 121 * Math.sin(r), T0[1] + 293 * Math.sin(r) + 121 * Math.cos(r)];
    const La = Math.hypot(B1[0] - B0[0], B1[1] - B0[1]), g = (o) => gr([o], [B0[0], B0[1], 0], [0, 0, (Math.atan2(B1[1] - B0[1], B1[0] - B0[0]) * 180) / Math.PI]);
    const trous = Array.from({ length: 11 }, (_, i) => [56 + i * 25.4, 0, 6.9]);
    api.part('3', g(tXY(oblong(170, 0, 380, 32), s * 406 - 3.2, s * 406 + 3.2, N, [[-4, 0, 6.8], ...trous, [342, 0, 6.8]])), [-0.05, 0, s * 0.28], n1(s < 0 ? 1 : 0));
    api.part('4', g(tXY(oblong((La + 240) / 2, 0, La - 240 + 40, 32), s * 412.8 - 3.2, s * 412.8 + 3.2, N, [[La, 0, 6.8], [259.2, 0, 6.9], [284.6, 0, 6.9], [310, 0, 6.9]])), [0.05, 0.05, s * 0.36], n1(s < 0 ? 1 : 0));
    const ax = s > 0 ? 'z' : '-z', op = s > 0 ? '-z' : 'z';
    api.part('8', g(rond(0.5, ax, [0, 0, s * 409.4])), [-0.05, 0, s * 0.42], { noLabel: s < 0 }); api.part('8', g(rond(0.5, op, [0, 0, s * 366])), [-0.05, 0, s * 0.02], { noLabel: true });
    api.part('10', g(vis(0.5, 1.5, ax, [0, 0, s * 411.6])), [-0.05, 0, s * 0.48], { noLabel: s < 0 }); api.part('12', g(ecr(0.5, op, [0, 0, s * 363.8])), [-0.05, 0, -s * 0.02], { noLabel: s < 0 });
    // Deux vis de liaison des bras, vis d'attache au capot.
    for (const x of [259.2, 310]) api.part('9', g(vis(0.375, 1.25, ax, [x, 0, s * 418])), [0.02, 0.02, s * 0.44], { noLabel: true });
    for (const z of [416, 392]) api.part('8', g(rond(0.5, z > 400 ? ax : op, [La, 0, s * z])), [0.05, 0.05, s * 0.44], { noLabel: true });
    api.part('9', g(vis(0.375, 1.25, ax, [La, 0, s * 418.2])), [0.05, 0.05, s * 0.5], { noLabel: true });
  }
  // Guide-câble UM-041-014F : bloc de bronze sur la vis, cadre à quatre rouleaux.
  const q = (ref, o, [a, b, z], op) => c(ref, o, [a + 0.05, b + 0.18, z], op);
  q('17', bx(LV - 36, LV + 36, -34, 38, -38, 38, 'gunmetal', 3), [0, 0, 0]);
  for (const s of [-1, 1]) q('16', tu('z', 27, 22.2, s > 0 ? 34 : -42, s > 0 ? 42 : -34, LV, 0, 'brass', 32), [0, 0, s * 0.1], n1(s < 0 ? 1 : 0));
  q('18', souder(cy('y', 15, 38, 58, LV, 0, 'zinc', 24), cy('y', 12, 26, 38, LV, 0, 'zinc', 20)), [0, 0.1, 0]);
  const cadre = [];
  for (const z of [-46, 46]) cadre.push(tXY([[LV - 34, 58], [LV + 34, 58], [LV + 34, 84], [LV - 6, 150], [LV - 52, 150], [LV - 52, 96]], z - 3.5, z + 3.5, N, [[LV - 40, 138, 5], [LV - 40, 106, 5]]));
  q('20', souder(cadre, bx(LV - 38, LV + 38, 58, 65, -56, 56, N, 1), [-1, 1].map((s) => bx(LV - 56, LV - 50, 92, 152, s * 40 - 10, s * 40 + 10, N, 1))), [0, 0.06, 0]);
  [[-28, -44], [28, -44], [-28, 44], [28, 44]].forEach(([x, z], i) => q('19', vis(0.375, 1.5, 'y', [LV + x, 65, z * 0.62]), [0, 0.16, 0], n1(i)));
  q('21', zerk('y', [LV, 65, 0]), [0, 0.2, 0]);
  const rl = [[-40, 138, 0], [-40, 106, 0]];
  rl.forEach(([x, y], i) => { q('22', to('z', [[5.2, -41], [14, -41], [15.5, -39], [15.5, 39], [14, 41], [5.2, 41]], LV + x, y, 'steel', 28), [-0.08, 0.05, 0], n1(i)); q('23', souder(cy('z', 5, -60, 56, LV + x, y, 'zinc', 14), cy('z', 8.5, 50, 56, LV + x, y, 'zinc', 6)), [-0.08, 0.05, 0.14], n1(i)); });
  for (const s of [-1, 1]) { q('22', to('y', [[5.2, 94], [12.5, 94], [14, 96], [14, 148], [12.5, 150], [5.2, 150]], LV - 72, s * 27, 'steel', 26), [-0.14, 0.05, s * 0.03], { noLabel: true }); q('23', souder(cy('y', 5, 84, 160, LV - 72, s * 27, 'zinc', 14), cy('y', 8.5, 158, 164, LV - 72, s * 27, 'zinc', 6), bx(LV - 74, LV - 52, 86, 92, s * 27 - 8, s * 27 + 8, N, 1), bx(LV - 74, LV - 52, 151, 157, s * 27 - 8, s * 27 + 8, N, 1)), [-0.14, 0.1, s * 0.03], { noLabel: true }); }
  [138, 106].forEach((y, i) => q('24', S.tube([[-10, 10], [0, 9], [6, 0], [0, -9], [-10, -10]].map(([a, b]) => [(LV - 40 + b) * k, (y + b * 0.4) * k, (-55 + a * 0.4) * k]), 0.0014, 'zinc', { seg: 20, radial: 6 }), [-0.08, 0.05, -0.1], n1(i)));
  return { view: { dir: [-0.95, 0.75, 1.0] } };
};

// ------------------------------------------------------------------ 8.2 : pignons et chaîne 35
const Z35 = 434;
export const etape2 = (api, { seul = false } = {}) => {
  contexte(api, seul, 'P040');
  const c = (ref, o, z) => api.part(ref, cap(o), [0, 0, z]);
  const r70 = 106.2, r11 = 16.9;
  c('5', to('z', [[16, 407], [20, 407], [20, 446], [24, 446], [24, 449], [16, 449]], LV, 0, 'brass', 30), 0.12);
  c('3', souder(S.gear((r70 - 3.6) * k, (r70 + 2.4) * k, 70, 0.0043, 'blackOxide', { axis: 'z', hole: 0.0205, pos: [LV * k, 0, Z35 * k] }), tu('z', 34, 20.4, 412, Z35, LV, 0, 'blackOxide', 34)), 0.22);
  c('8', souder(chaineRouleaux([LV, 0], r70, [0, 0], r11, 9.525, Z35, { w: 7 })), 0.36);
  c('7', to('z', [[25.6, 405], [36, 405], [37.4, 407], [37.4, 416], [36, 418], [25.6, 418]], 0, 0, 'gunmetal', 36), 0.12);
  c('1', gr([memo('circlip60', () => tXY([...arc(0, 0, 33, -78, 258, 24), ...arc(0, 0, 29, 258, -78, 24)], -1, 1, 'gunmetal'))], [0, 0, 419.5]), 0.18);
  c('4', to('z', [[0, 440.5], [12.6, 440.5], [12.6, 458], [11, 460], [0, 460]], 0, 0, 'steel', 26), 0.24);
  c('2', souder(S.gear((r11 - 3.6) * k, (r11 + 2.4) * k, 11, 0.0043, 'blackOxide', { axis: 'z', hole: 0.0127, pos: [0, 0, Z35 * k] }), tu('z', 14, 12.7, Z35 + 2, Z35 + 14, 0, 0, 'blackOxide', 24)), 0.3);
  c('6', bx(10, 15, -2.4, 2.4, 440, 459, 'steel', 0.5), 0.36);
  return { view: { dir: [-0.55, 0.6, 1.1] } };
};

// ------------------------------------------------------------------ 8.1 : carter 35, volant à friction
export const etape1 = (api, { seul = false } = {}) => {
  contexte(api, seul, 'P039');
  const c = (ref, o, z, op, a = 0, b = 0) => api.part(ref, cap(o), dirCap(a, b, z), op);
  const D = LV, R1 = 124, R2 = 42, al = (Math.acos((R1 - R2) / D) * 180) / Math.PI;
  const tour = (d) => [...arc(LV, 0, R1 - d, -180 + al, 180 - al, 34), ...arc(0, 0, R2 - d, 180 - al, 180 + al, 14)];
  c('6', souder(tXY(tour(0), 460, 463.2, N, [[LV, 0, 62], [96, 0, 5.4], [268, 62, 5.4], [268, -62, 5.4]]), tXY(tour(0), 410, 461, N, [tour(3.2)]), bx(150, 205, -20, 18, 463.2, 464.2, 'safety', 0), bx(155, 200, -14, -11, 464.1, 464.6, 'black', 0), bx(155, 190, -5, -2, 464.1, 464.6, 'black', 0), bx(155, 197, 4, 11, 464.1, 464.6, 'black', 0)), 0.22);
  [[96, 0], [268, 62], [268, -62]].forEach(([x, y], i) => { c('9', rond(0.375, 'z', [x, y, 463.2]), 0.32, n1(i)); c('2', vis(0.375, 3.5, 'z', [x, y, 465]), 0.4, n1(i)); });
  c('8', to('z', [[16.2, 464], [48, 464], [50, 466], [50, 500], [58, 504], [92, 506], [95, 509], [95, 528], [92, 531], [80, 531], [78, 516], [36, 512], [34, 508], [34, 480], [16.2, 480]], LV, 0, 'castAlu', 60), 0.5);
  for (const s of [-1, 1]) c('3', cy('z', 6.3, 438, 470, LV + s * 28, s * 12, 'zinc', 16), 0.42, n1(s < 0 ? 1 : 0));
  c('4', cy('y', 4.7, -38, 38, LV, 420, 'zinc', 14), 0.1, undefined, 0, 0.16);
  c('5', S.spring(0.023, 0.0029, 0.05, 5, 'gunmetal', { axis: 'z', pos: [LV * k, 0, 0.508] }), 0.64);
  c('7', souder(tu('z', 32, 9.8, 534, 540, LV, 0, 'bleuRoi', 36)), 0.74);
  c('9', rond(0.375, 'z', [LV, 0, 556]), 0.8, { noLabel: true });
  c('1', vis(0.375, 1.25, 'z', [LV, 0, 557.8]), 0.88);
  return { view: { dir: [-0.55, 0.6, 1.1] } };
};
export { T0, MO };
