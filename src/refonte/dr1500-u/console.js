// Console de commande (P026) : hors manuel, d'après une seule photo du client. Cotes et réserves : notes de la liste.
// Repère local : origine au sol sous le montant, +Z vers l'opérateur (face inclinée et télécommande).
import { S, MAT, arrondi, rect, tole, pave, tubeCarre, fusion, copie, loft, jonc } from './_outils.js';

const { at, group } = S;
const G = MAT.consoleGris, N = MAT.noirMat, P = 'galva';
const W = 0.46, YC = 0.5, YT = 0.7, INC = 31 * Math.PI / 180;
/** Départ du gros câble : sortie du presse-étoupe, en haut à l'arrière du boîtier. */
export const CABLE = { p: [-0.17, 0.895, -0.182], d: [0, 0, -1], r: 0.0135 };
/** cable : faux dans la place de travail, où un seul câble continu va jusqu'au coffret électrique du groupe. */
export function P026(api, { cable = true } = {}) {
  // Pied : plaque à bords tombés, montant, deux goussets.
  api.part(1, fusion(tole(rect(-0.31, -0.2, 0.31, 0.22, 0.006), 0.005, P, { plan: 'xz', c: 0.0275, holes: [[-0.2, 0.02, 0.008], [0.2, 0.02, 0.008]] }), pave(-0.31, 0.31, 0, 0.026, 0.215, 0.22, P), pave(-0.31, 0.31, 0, 0.026, -0.2, -0.195, P), pave(-0.31, -0.305, 0, 0.026, -0.2, 0.22, P), pave(0.305, 0.31, 0, 0.026, -0.2, 0.22, P)), [0, -0.12, 0]);
  api.part(2, fusion(tubeCarre([0, 0.03, 0], [0, YC - 0.006, 0], 0.09, 0.09, P), pave(-0.09, 0.09, YC - 0.007, YC - 0.001, -0.08, 0.08, P), S.weld([[-0.045, 0.031, 0.047], [0.045, 0.031, 0.047]], 0.006, P)), [0, 0, 0]);
  for (const s of [-1, 1]) api.part(3, fusion(tole(arrondi([[s * 0.045, 0.03], [s * 0.175, 0.03], [s * 0.175, 0.045], [s * 0.055, 0.2], [s * 0.045, 0.2]], 0.002), 0.006, P, { c: 0.0 }), S.weld([[s * 0.05, 0.031, 0.004], [s * 0.17, 0.031, 0.004]], 0.005, P)), [s * 0.15, 0, 0], { noLabel: s < 0 });
  // Caisson et tête inclinée.
  const zf = 0.15, zd = -0.15, w = W / 2;
  api.part(4, fusion(S.box(W, YT - YC, zf - zd, G, { r: 0.006, pos: [0, (YT + YC) / 2, 0] }), S.box(W + 0.002, 0.003, 0.008, 'black', { pos: [0, YT - 0.002, zf - 0.004] })), [0, 0.05, 0], { labelAt: [0.15, 0.6, zf] });
  // Profil de la tête (z, y) : lèvre basse débordante, face inclinée, dessus fuyant.
  const L = 0.325, y0 = YT + 0.03, z0 = zf + 0.03, dy = Math.cos(INC) * L, dz = -Math.sin(INC) * L;
  const prof = [[zd - 0.002, YT + 0.001], [z0, YT + 0.001], [z0, y0], [z0 + dz, y0 + dy], [zd - 0.002, y0 + dy - 0.02]];
  const sect = (x, k = 0) => { const c = [(zd + zf) / 2, YT + 0.13]; return prof.map(([z, y]) => [x, y + (c[1] - y) * k, z + (c[0] - z) * k]); };
  // Repère de la face inclinée : u = X, v le long de la pente depuis le bas, n = normale sortante.
  const face = (o) => at(group(o), [0, y0, z0], [-INC, 0, 0]);
  api.part(5, fusion(loft([sect(-w - 0.004, 0.012), sect(-w - 0.001), sect(w + 0.001), sect(w + 0.004, 0.012)], G, { lisse: 0.3 }), face(S.box(0.365, 0.245, 0.0012, MAT.ecran, { pos: [-0.012, 0.148, 0.0008] }))), [0, 0.18, 0], { labelAt: [0.2, YT + 0.06, zf] });
  const F = [-0.012, 0.148];        // centre de la fenêtre, décalé vers le bas et la gauche
  api.part(6, face(fusion(tole(rect(-w + 0.004, 0.004, w - 0.004, L - 0.004, 0.006), 0.004, G, { c: 0.0026, holes: [rect(F[0] - 0.1775, F[1] - 0.1175, F[0] + 0.1775, F[1] + 0.1175, 0.004)] }))), [0, 0.3, 0.16]);
  const vis = fusion(at(S.cyl(0.0068, 0.005, 'brass', { axis: 'z', seg: 6 }), [0, 0, 0.0025]), at(S.cyl(0.008, 0.0012, 'brass', { axis: 'z', seg: 20 }), [0, 0, 0.0006]));
  [[-0.205, 0.02], [0.205, 0.02], [-0.205, 0.305], [0.205, 0.305]].forEach(([u, v], i) => api.part(7, face(copie(vis, [u, v, 0.0046])), [0, 0.36, 0.22], { noLabel: i !== 1 }));
  api.part(8, face(pave(F[0] - 0.177, F[0] + 0.177, F[1] - 0.117, F[1] + 0.117, 0.0022, 0.0034, 'glass')), [0, 0.24, 0.1]);
  const rond = (u, v, r, a, b) => face(fusion(at(S.cyl(r, 0.0008, a, { axis: 'z', seg: 32 }), [u, v, 0.005]), at(S.ring(r * 0.72, r * 0.6, 0.0006, b, { axis: 'z', seg: 28 }), [u, v, 0.0055])));
  api.part(9, rond(-0.196, 0.262, 0.018, MAT.orange, 'white'), [0, 0.42, 0.28]);
  api.part(10, face(fusion(tole(arrondi([[0.176, 0.276], [0.212, 0.276], [0.212, 0.258, 0.008], [0.194, 0.244, 0.006], [0.176, 0.258, 0.008]], 0.002), 0.0008, 'white', { c: 0.005 }), tole(arrondi([[0.179, 0.273], [0.209, 0.273], [0.209, 0.2595, 0.007], [0.194, 0.248, 0.005], [0.179, 0.2595, 0.007]], 0.002), 0.0008, 'blue', { c: 0.0055 }))), [0, 0.42, 0.28]);
  api.part(11, rond(0.196, 0.062, 0.0185, 'red', 'white'), [0, 0.42, 0.28]);
  for (const [i, u] of [-0.06, 0.05].entries()) api.part(12, face(S.box(0.045, 0.014, 0.0007, 'cream', { pos: [u, 0.297, 0.005], rot: [0, 0, i ? 0.03 : -0.02] })), [0, 0.42, 0.28], { noLabel: i > 0 });
  // Flanc droit : presse-étoupe, patte, appareil à touches et ses câbles.
  const mol = (pts, r, m = N) => S.tube(pts, r, m, { seg: 44, ends: 'none', radial: 10 });
  api.part(13, fusion(at(S.cyl(0.017, 0.012, 'black', { axis: 'x', seg: 6 }), [w + 0.006, 0.615, 0.075]), at(S.cyl(0.013, 0.022, 'black', { axis: 'x', seg: 20 }), [w + 0.02, 0.615, 0.075]), mol([[w + 0.02, 0.615, 0.075], [w + 0.055, 0.614, 0.078], [w + 0.085, 0.632, 0.07], [w + 0.1, 0.67, 0.052], [w + 0.105, 0.7, 0.035]], 0.0055)), [0.2, 0, 0]);
  const Q = [w + 0.125, 0.775, 0.045], rq = [-0.42, -0.12, 0];
  api.part(27, fusion(pave(w, w + 0.004, 0.655, 0.695, -0.05, 0.03, G), S.box(0.105, 0.035, 0.005, 'galva', { pos: [w + 0.052, 0.69, 0.0] }), S.box(0.005, 0.07, 0.035, 'galva', { pos: [w + 0.1, 0.72, 0.003] })), [0.12, 0, 0]);
  const t26 = [S.box(0.17, 0.215, 0.034, N, { r: 0.01 }), S.box(0.12, 0.17, 0.0015, MAT.ecran, { pos: [0.018, 0.005, 0.0176] }), S.box(0.13, 0.18, 0.001, 'black', { r: 0.0004, pos: [0.018, 0.005, 0.0171] })];
  for (let i = 0; i < 7; i++) t26.push(S.box(0.018, 0.015, 0.004, i === 3 ? 'charcoal' : 'gunmetal', { r: 0.0018, pos: [-0.067, 0.08 - i * 0.0265, 0.0185] }));
  t26.push(S.box(0.06, 0.06, 0.012, N, { r: 0.003, pos: [-0.02, -0.02, -0.022] }));
  api.part(26, at(fusion(...t26), Q, rq), [0.32, 0.05, 0]);
  // Petits câbles : ils passent derrière le montant (photo) et remontent sous le boîtier (entrée supposée).
  api.part(28, fusion(mol([[w + 0.1, 0.68, 0.03], [w + 0.1, 0.6, 0.02], [w + 0.07, 0.5, 0.0], [w + 0.01, 0.42, -0.03], [w - 0.09, 0.385, -0.052], [0.055, 0.392, -0.0625], [0.005, 0.415, -0.0635], [-0.012, 0.45, -0.0635], [-0.014, 0.489, -0.0635]], 0.0065), at(S.cyl(0.011, 0.012, 'black', { seg: 6 }), [-0.014, 0.487, -0.0635]), S.box(0.02, 0.02, 0.012, N, { r: 0.003, pos: [w + 0.1, 0.682, 0.032] })), [0.25, -0.08, 0]);
  api.part(28, fusion(mol([[w + 0.14, 0.68, 0.02], [w + 0.145, 0.59, 0.005], [w + 0.12, 0.47, -0.02], [w + 0.04, 0.37, -0.05], [w - 0.08, 0.345, -0.065], [0.05, 0.352, -0.072], [-0.02, 0.385, -0.075], [-0.044, 0.44, -0.068], [-0.046, 0.489, -0.0635]], 0.0045), at(S.cyl(0.009, 0.012, 'black', { seg: 6 }), [-0.046, 0.487, -0.0635]), S.box(0.016, 0.02, 0.012, N, { r: 0.003, pos: [w + 0.14, 0.682, 0.022] })), [0.3, -0.12, 0], { noLabel: true });
  // Gros câble noir au dos du boîtier : presse-étoupe, puis le câble qui tombe et se couche au sol (seul, il est débranché).
  const [cx, cy] = CABLE.p, sol = CABLE.r + 0.002;
  const g14 = [at(S.cyl(0.026, 0.014, 'black', { axis: 'z', seg: 6 }), [cx, cy, zd - 0.006]), at(group(S.lathe([[0, 0], [0.021, 0], [0.021, 0.015], [0.0155, 0.024], [0.0137, 0.024], [0.0137, 0.004], [0, 0.004]], 'black', { axis: 'z', seg: 24 })), [cx, cy, zd - 0.013], [0, Math.PI, 0])];
  if (cable) g14.push(jonc([[cx, cy, zd - 0.02], [cx, cy, zd - 0.06], [cx, cy - 0.022, zd - 0.115], [cx - 0.002, cy - 0.085, zd - 0.16], [cx - 0.006, cy - 0.2, zd - 0.178], [cx - 0.01, 0.42, zd - 0.18], [cx - 0.01, 0.19, zd - 0.18], [cx, 0.085, zd - 0.19], [cx + 0.04, 0.026, zd - 0.215], [cx + 0.12, sol, zd - 0.245], [cx + 0.24, sol, zd - 0.262], [cx + 0.36, sol, zd - 0.24], [cx + 0.46, sol, zd - 0.19]], CABLE.r, 'rubber', { radial: 14 }));
  api.part(14, fusion(...g14), [0, 0.1, -0.25]);
  // Tablette supposée.
  const zt = 0.33, yt = 0.535, inc = 0.42;
  const TL = (o) => at(group(o), [0, yt, zt], [inc, 0, 0]);   // repère de la télécommande : penchée vers l'opérateur
  api.part(15, fusion(tubeCarre([-0.12, 0.525, zf - 0.002], [-0.12, 0.525, zt - 0.02], 0.025, 0.025, G), tubeCarre([0.12, 0.525, zf - 0.002], [0.12, 0.525, zt - 0.02], 0.025, 0.025, G), TL(S.box(0.34, 0.004, 0.2, G, { pos: [0, -0.012, 0] })), TL(S.box(0.34, 0.022, 0.004, G, { pos: [0, -0.002, 0.099] })), pave(-0.15, -0.09, 0.5, 0.55, zf, zf + 0.005, G), pave(0.09, 0.15, 0.5, 0.55, zf, zf + 0.005, G)), [0, -0.15, 0.1]);
  // Télécommande : coque à deux ponts, bandeau arqué au fond (−Z local), leviers sur le pont haut.
  const c = [], demi = 0.205;
  const co = [[-demi, 0.0], [-demi + 0.03, -0.01], [demi - 0.03, -0.01], [demi, 0.0], [demi, 0.05], [-demi, 0.05]];
  c.push(loft([[-0.105, 0.8], [-0.095, 1], [0.0, 1], [0.095, 0.95], [0.108, 0.8]].map(([z, k]) => co.map(([x, y]) => [x * (0.9 + 0.1 * k), (y - 0.02) * k + 0.02, z])), N));
  c.push(loft([[-0.128, 0.11], [-0.02, 0.098], [0.0, 0.055]].map(([z, h]) => [[-demi + 0.012, 0.045, z], [demi - 0.012, 0.045, z], [demi - 0.012, h, z], [-demi + 0.012, h, z]]), N));
  const arc = Array.from({ length: 15 }, (_, i) => { const u = -1 + i / 7; return [u * (demi - 0.004), 0.205 - 0.04 * u * u]; });
  c.push(at(group(tole([[-demi + 0.004, 0.09], [demi - 0.004, 0.09], ...arc.slice().reverse()], 0.02, N)), [0, 0, -0.092], [-0.35, 0, 0]));
  // Joues : profil en pente douce du bandeau vers l'avant, arêtes arrondies.
  const pente = (u) => 0.058 + 0.132 * Math.pow(1 - u, 1.7);
  for (const s of [-1, 1]) c.push(loft(Array.from({ length: 11 }, (_, i) => {
    const u = i / 10, z = -0.128 + 0.232 * u, h = pente(u) * (i === 0 || i === 10 ? 0.93 : 1), a = s * (demi - 0.02), e = s * (demi + 0.006);
    return [[a, 0, z], [e - s * 0.005, 0, z], [e, 0.006, z], [e, h - 0.012, z], [e - s * 0.004, h - 0.003, z], [e - s * 0.011, h, z], [a + s * 0.006, h, z], [a, h - 0.006, z]];
  }), N, { lisse: 0.9 }));
  api.part(16, TL(fusion(...c)), [0, 0.0, 0.4], { labelAt: [0, 0.05, 0.1] });
  for (const s of [-1, 1]) api.part(17, TL(fusion(loft(Array.from({ length: 13 }, (_, i) => {
    const u = i / 12, z = -0.115 + 0.24 * u, b = pente(u) * 0.62 + 0.012, e0 = 0.006 + 0.022 * Math.pow(Math.sin(Math.PI * Math.min(1, 0.06 + u * 0.92)), 0.4), x = s * (demi + 0.003);
    return [[x, 0.002, z], [x + s * e0 * 0.7, 0.004, z], [x + s * e0, 0.013, z], [x + s * e0, b - 0.013, z], [x + s * e0 * 0.7, b - 0.003, z], [x, b, z]];
  }), 'red', { lisse: 0.9 }), pave(s * (demi - 0.055), s * (demi + 0.02), 0.012, 0.034, 0.108, 0.122, 'red', 0.005))), [s * 0.12, 0, 0.4], { noLabel: s > 0 });
  const lev = fusion(S.box(0.027, 0.006, 0.062, 'charcoal', { r: 0.002, pos: [0, 0.001, 0] }), at(S.lathe([[0.0135, 0], [0.012, 0.008], [0.009, 0.012], [0.006, 0.02], [0, 0.02], [0, 0]], 'rubber', { seg: 20 }), [0, 0.003, 0.004]), S.rod([0, 0.02, 0.004], [0, 0.045, 0.002], 0.0035, 'steel', 10), loft([[[-0.007, 0.042, -0.004], [0.007, 0.042, -0.004], [0.007, 0.042, 0.008], [-0.007, 0.042, 0.008]], [[-0.0125, 0.062, -0.0055], [0.0125, 0.062, -0.0055], [0.0125, 0.062, 0.0065], [-0.0125, 0.062, 0.0065]], [[-0.0105, 0.082, -0.005], [0.0105, 0.082, -0.005], [0.0105, 0.082, 0.002], [-0.0105, 0.082, 0.002]]], 'black', { lisse: 0.8 }), S.box(0.005, 0.002, 0.003, MAT.vertLed, { pos: [-0.006, 0.0045, -0.025] }), S.box(0.005, 0.002, 0.003, 'white', { pos: [0.006, 0.0045, -0.025] }));
  for (let i = 0; i < 8; i++) api.part(18, TL(at(lev.clone(), [(i - 3.5) * 0.039, 0.1, -0.05], [0.09 + (i % 3) * 0.004, 0, 0])), [0, 0.14, 0.4], { noLabel: i !== 7 });
  const bd = (o) => TL(at(group(o), [0, 0, -0.092], [-0.35, 0, 0]));
  const v19 = [S.box(0.2, 0.034, 0.0012, 'black', { r: 0.0005, pos: [0, 0.172, 0.0106] })];
  for (let i = 0; i < 5; i++) v19.push(S.box(0.003, 0.018, 0.001, i < 2 ? MAT.vertLed : 'grey', { pos: [-0.026 + i * 0.008, 0.174, 0.0115] }));
  for (const u of [-0.075, -0.055, 0.045, 0.065, 0.085]) v19.push(at(S.cyl(0.0045, 0.001, 'grey', { axis: 'z', seg: 16 }), [u, 0.172, 0.0115], null, [1.6, 0.8, 1]));
  v19.push(S.box(0.022, 0.016, 0.001, 'safety', { pos: [0.012, 0.15, 0.0108] }), S.box(0.012, 0.012, 0.0012, 'white', { pos: [0.026, 0.15, 0.011] }));
  api.part(19, bd(fusion(...v19)), [0, 0.16, 0.36]);
  api.part(20, TL(at(fusion(S.box(0.055, 0.02, 0.052, 'grey', { r: 0.004, pos: [0, 0.008, 0] }), S.box(0.057, 0.003, 0.054, 'red', { r: 0.001, pos: [0, 0.018, 0] }), S.lathe([[0, 0.018], [0.021, 0.018], [0.02, 0.028], [0.012, 0.03], [0.012, 0.04], [0.0185, 0.043], [0.02, 0.05], [0.0185, 0.056], [0.012, 0.0595], [0, 0.06]], 'red', { seg: 32 }), S.ring(0.0215, 0.012, 0.008, 'safety', { pos: [0, 0.023, 0], seg: 32 })), [0.0, 0.052, 0.05])), [0, 0.2, 0.55]);
  const pont = (o, x, z) => TL(at(group(o), [x, 0.05, z]));
  api.part(21, pont(fusion(S.ring(0.011, 0.0085, 0.006, 'zinc', { pos: [0, 0.003, 0], seg: 24 }), S.cyl(0.0085, 0.009, 'green', { seg: 24, pos: [0, 0.0045, 0] })), -0.05, 0.045), [0, 0.16, 0.5]);
  const inter = fusion(S.cyl(0.0095, 0.005, 'zinc', { seg: 6, pos: [0, 0.0025, 0] }), S.lathe([[0.008, 0.005], [0.0065, 0.012], [0.0045, 0.014], [0, 0.014], [0, 0.005]], 'rubber', { seg: 16 }), S.rod([0, 0.012, 0], [0.002, 0.03, -0.004], 0.0028, 'black', 10), at(S.ball(0.0055, 'black'), [0.002, 0.031, -0.004]));
  [[-0.15, 0.04], [-0.1, 0.045], [0.095, 0.045], [0.135, 0.045], [0.17, 0.04]].forEach(([x, z], i) => { const o = pont(inter.clone(), x, z); o.children[0].rotation.y = i * 1.3; api.part(22, o, [0, 0.16, 0.5], { noLabel: i !== 0 }); });
  api.part(23, pont(fusion(S.ring(0.0125, 0.0095, 0.005, 'zinc', { pos: [0, 0.0025, 0], seg: 24 }), S.lathe([[0, 0], [0.0095, 0], [0.0095, 0.008], [0.007, 0.013], [0, 0.014]], 'black', { seg: 24 })), 0.055, 0.05), [0, 0.16, 0.5]);
  // Arceau avant : plaque inox du bout gauche au milieu, deux montants relevés et percés.
  const zi = 0.127;
  api.part(24, TL(fusion(tole(arrondi([[-0.185, 0.0], [0.035, 0.0], [0.035, 0.085, 0.008], [0.012, 0.085, 0.008], [0.012, 0.045, 0.012], [-0.162, 0.045, 0.012], [-0.162, 0.085, 0.008], [-0.185, 0.085, 0.008]], 0.004), 0.003, 'inox', { c: zi, holes: [[-0.1735, 0.073, 0.004], [0.0235, 0.073, 0.004]] }), pave(-0.17, 0.02, -0.002, 0.001, 0.1, zi, 'inox'))), [0, 0, 0.66]);
  [[-0.14, 'red'], [-0.075, 'safety'], [-0.01, MAT.orange]].forEach(([x, m], i) => api.part(25, TL(fusion(at(S.cyl(0.016, 0.0007, m, { axis: 'z', seg: 28 }), [x, 0.022, zi + 0.0019], null, i === 1 ? [0.8, 1, 1] : [1.4, 0.75, 1]), at(S.cyl(0.0095, 0.0007, 'cream', { axis: 'z', seg: 24 }), [x, 0.022, zi + 0.0023], null, i === 1 ? [0.8, 1, 1] : [1.4, 0.6, 1]))), [0, 0, 0.74], { noLabel: i > 0 }));
  return { view: { dir: [0.55, 0.6, 1] } };
}
