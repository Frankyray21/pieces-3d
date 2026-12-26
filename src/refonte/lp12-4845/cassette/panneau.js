// Repère 9 de P001 : armoire inox « UNI-DRILL » (plan PA-UNI, feuille P238 : deux coffrets 24 x 20 x 10 po accolés, portes,
// commandes, plaquettes), toit débordant et berceau (photo), et coffret du récepteur de télécommande sur poteau (SEC PANEL).
import { S, G, T, C, THREE, fondre, bloc, tz, ty, tourne, conge, rr, hss, imprime, texte, tuyau } from '../commun.js';
import { SOL, AILE } from './prises.js';
import { vis, ecrou } from './formes.js';

const X0 = 1.48, X1 = 2.496, Y0 = 1.4, Y1 = 2.01, ZE = -0.985, ZI = -0.731, XM = (X0 + X1) / 2;
/** Point du plan P238 (vue avant : 678 px pour 1,016 m, 405 px pour 0,61 m) vers la porte ; la gauche du plan est vers l'avant. */
const px = (u, v) => [X1 - ((u - 270) / 678) * (X1 - X0), Y1 - ((v - 262) / 405) * (Y1 - Y0)];

function bouton(u, v, col, { lum = false, mot, sel = false } = {}) {
  const [x, y] = px(u, v), z = ZE - 0.022, o = [];
  o.push(T(S.box(0.03, 0.042, 0.0012, 'black'), [x, y + 0.006, z - 0.0006]), S.ring(0.0145, 0.0105, 0.006, 'zinc', { axis: 'z', pos: [x, y, z - 0.004], seg: 20 }), S.cyl(0.0105, 0.009, col, { axis: 'z', pos: [x, y, z - 0.0055], seg: 18 }));
  if (sel) o.push(T(S.box(0.006, 0.022, 0.014, 'black', { r: 0.002 }), [x, y, z - 0.014], [0, 0, 0.6]));
  if (mot) o.push(T(texte(mot, 0.027, 0.011, { fond: '#17181a', encre: '#f2f2ee', cadre: false }), [x, y + 0.0195, z - 0.0014], [0, Math.PI, 0]));
  return o;
}
function armoire() {
  const g = G(), I = C.inox, zp = ZE - 0.022;
  for (const [a, b] of [[X0, XM - 0.001], [XM + 0.001, X1]]) {
    g.add(bloc(a, b, Y0, Y1, ZE, ZI, I, 0.004), bloc(a + 0.004, b - 0.004, Y0 + 0.006, Y1 - 0.006, zp, ZE - 0.003, I, 0.006), bloc(a + 0.008, b - 0.008, Y0 + 0.01, Y1 - 0.01, ZE - 0.004, ZE + 0.001, 'rubber'));
  }
  // Charnières aux bords extérieurs, serrures à compression au milieu (plan).
  g.add(fondre(...[X0, X1].flatMap((x) => [Y0 + 0.07, Y1 - 0.07].map((y) => S.cyl(0.006, 0.06, 'steel', { pos: [x, y, ZE - 0.012], seg: 10 }))), ...[-1, 1].map((s) => S.cyl(0.011, 0.008, 'steel', { axis: 'z', pos: [XM + s * 0.037, (Y0 + Y1) / 2, zp - 0.004], seg: 16 }))), ...[-1, 1].map((s) => T(S.box(0.014, 0.004, 0.002, 'black'), [XM + s * 0.037, (Y0 + Y1) / 2, zp - 0.0085])));
  // Porte avant : clavier du démarreur, sectionneur, boutons.
  const [kx, ky] = px(418, 330);
  g.add(T(S.box(0.054, 0.1, 0.012, 'plastic', { r: 0.004 }), [kx, ky, zp - 0.006]), T(imprime('hmi-ssw', 0.046, 0.088, (c, W, H) => {
    c.fillStyle = '#e9ece8'; c.fillRect(0, 0, W, H); c.fillStyle = '#1c2a22'; c.fillRect(W * 0.12, H * 0.06, W * 0.76, H * 0.28); c.fillStyle = '#9fd6a6'; c.font = `700 ${H * 0.12}px monospace`; c.textAlign = 'center'; c.fillText('READY', W / 2, H * 0.24);
    ['ESC', '▲', 'SET', '◄', '▼', '►', 'I', 'O', 'JOG'].forEach((t, i) => { const x = W * (0.2 + (i % 3) * 0.3), y = H * (0.45 + Math.floor(i / 3) * 0.17); c.fillStyle = i === 6 ? '#2a8a3c' : i === 7 ? '#c02020' : '#3a4148'; c.beginPath(); c.arc(x, y, W * 0.115, 0, 7); c.fill(); c.fillStyle = '#fff'; c.font = `700 ${H * 0.055}px Arial`; c.fillText(t, x, y + H * 0.02); });
  }), [kx, ky, zp - 0.0125], [0, Math.PI, 0]));
  const [dx, dy] = px(507, 405);
  g.add(T(S.box(0.075, 0.075, 0.006, 'black', { r: 0.004 }), [dx, dy, zp - 0.003]), T(imprime('sectionneur', 0.066, 0.066, (c, W, H) => { c.fillStyle = '#c9cccd'; c.fillRect(0, 0, W, H); c.fillStyle = '#b5141a'; c.font = `800 ${H * 0.13}px Arial`; c.textAlign = 'center'; c.fillText('O  OFF', W / 2, H * 0.16); c.fillStyle = '#16181a'; c.fillText('I  ON', W * 0.8, H * 0.55); }), [dx, dy, zp - 0.0062], [0, Math.PI, 0]), S.cyl(0.024, 0.02, 'black', { axis: 'z', pos: [dx, dy, zp - 0.016], seg: 24 }), T(S.box(0.017, 0.058, 0.02, 'black', { r: 0.004 }), [dx, dy, zp - 0.032], [0, 0, -0.75]));
  const [ax, ay] = px(355, 548);
  g.add(S.cyl(0.03, 0.002, 'safety', { axis: 'z', pos: [ax, ay, zp - 0.001], seg: 30 }), S.cyl(0.011, 0.02, 'zinc', { axis: 'z', pos: [ax, ay, zp - 0.011], seg: 18 }), tourne([[0, -0.036], [0.015, -0.035], [0.02, -0.029], [0.02, -0.021], [0, -0.021]], 'red', 'z', [ax, ay, zp], 26), T(texte('EMERGENCY STOP', 0.06, 0.012, { fond: '#17181a', encre: '#f2f2ee', cadre: false }), [ax, ay + 0.04, zp - 0.0007], [0, Math.PI, 0]));
  g.add(...bouton(439, 495, 'green', { mot: 'POWER ON' }), ...bouton(482, 495, 'black', { mot: 'SPEED', sel: true }), ...bouton(397, 548, 'green', { mot: 'GC START' }), ...bouton(439, 548, 'black', { mot: 'LIGHT', sel: true }), ...bouton(397, 598, 'lampRed', { mot: 'SOFTSTART' }), ...bouton(439, 598, 'lampRed', { mot: 'GND FAULT' }), ...bouton(533, 598, 'red', { mot: 'STOP' }), ...bouton(576, 598, 'green', { mot: 'START' }));
  const [mx, my] = px(482, 474); g.add(T(texte('MUD MIXER', 0.05, 0.012), [mx, my, zp - 0.0006], [0, Math.PI, 0]));
  // Porte arrière : hublot boulonné, écusson UNI-DRILL, ouïe.
  const [hx, hy] = px(672, 345);
  g.add(T(S.box(0.138, 0.19, 0.008, I, { r: 0.006 }), [hx, hy, zp - 0.004]), T(S.box(0.086, 0.135, 0.002, 'black'), [hx, hy, zp - 0.0085]), T(S.box(0.086, 0.135, 0.002, 'glass'), [hx, hy, zp - 0.0105]), vis([[-1, -1], [1, -1], [-1, 0.05], [1, 0.05], [-1, 1], [1, 1]].map(([a, b]) => [hx + a * 0.057, hy + b * 0.08, zp - 0.008]), 0.006, { axis: '-z', len: 0.006 }));
  const [ux, uy] = px(695, 590);
  g.add(T(imprime('unidrill', 0.185, 0.15, (c, W, H) => {
    c.fillStyle = '#d5d7d7'; c.fillRect(0, 0, W, H); c.strokeStyle = '#1b1d20'; c.lineWidth = H * 0.02; c.beginPath(); c.roundRect(H * 0.03, H * 0.03, W - H * 0.06, H * 0.94, H * 0.09); c.stroke();
    c.lineWidth = H * 0.085; c.lineCap = 'round'; c.beginPath(); c.moveTo(W * 0.2, H * 0.17); c.lineTo(W * 0.2, H * 0.42); c.arc(W * 0.32, H * 0.42, W * 0.12, Math.PI, 0, true); c.lineTo(W * 0.44, H * 0.17); c.stroke(); c.beginPath(); c.moveTo(W * 0.56, H * 0.17); c.lineTo(W * 0.56, H * 0.56); c.lineTo(W * 0.66, H * 0.56); c.arc(W * 0.66, H * 0.365, H * 0.195, Math.PI / 2, -Math.PI / 2, true); c.lineTo(W * 0.56, H * 0.17); c.stroke();
    c.fillStyle = '#1b1d20'; c.textAlign = 'center'; c.font = `900 ${H * 0.19}px Arial Black, Arial`; c.fillText('UNI-DRILL', W / 2, H * 0.89, W * 0.86);
  }), [ux, uy, zp - 0.0008], [0, Math.PI, 0]));
  const [gx, gy] = px(895, 580); g.add(fondre(...Array.from({ length: 9 }, (_, i) => T(S.box(0.13, 0.008, 0.005, 'black', { r: 0.001 }), [gx, gy + (i - 4) * 0.0145, zp - 0.002]))));
  // Flanc avant (vue LEFT EXT. du plan) : embase inclinée de la prise d'alimentation, deux prises 120 V étanches.
  const x = X1;
  const plan = G(T(S.box(0.012, 0.15, 0.15, 'castAlu', { r: 0.004 }), [0.006, 0, 0]), tourne([[0.058, 0.0], [0.058, 0.05], [0.066, 0.055], [0.066, 0.085], [0.052, 0.09], [0.05, 0.03]], 'castAlu', 'x', [0, 0, 0], 30), tourne([[0, 0.088], [0.054, 0.088], [0.056, 0.095], [0.054, 0.112], [0, 0.114]], 'castAlu', 'x', [0, 0, 0], 28), S.cyl(0.006, 0.06, 'zinc', { axis: 'z', pos: [0.1, 0.058, 0], seg: 10 }), vis([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [0.012, a * 0.06, b * 0.06]), 0.01, { axis: 'x' }));
  g.add(T(plan, [x + 0.03, Y1 - 0.13, -0.86], [0, 0, -0.5]), tz([[x, Y1 - 0.03], [x + 0.075, Y1 - 0.06], [x - 0.002, Y1 - 0.21], [x, Y1 - 0.21]], 0.15, I, { z: -0.86 }));
  for (const [z, t] of [[-0.93, 'AUXILIARY 16A'], [-0.81, 'LIGHT 10A']]) g.add(T(S.box(0.035, 0.115, 0.085, 'lightGrey', { r: 0.006 }), [x + 0.0175, Y0 + 0.095, z]), T(S.box(0.02, 0.095, 0.072, 'grey', { r: 0.008 }), [x + 0.043, Y0 + 0.095, z]), S.cyl(0.004, 0.07, 'zinc', { axis: 'z', pos: [x + 0.038, Y0 + 0.148, z], seg: 8 }), T(texte(t, 0.08, 0.014), [x + 0.0008, Y0 + 0.17, z], [0, Math.PI / 2, 0]));
  // Connecteurs ILME sous le coffret arrière (vue BOTTOM) et câbles qui descendent vers le plancher.
  const bas = [[1.72, 0.07], [1.63, 0.05], [1.55, 0.05]];
  g.add(fondre(...bas.map(([a, l]) => bloc(a - 0.022, a + 0.022, Y0 - 0.045, Y0, -0.86 - l / 2, -0.86 + l / 2, 'grey', 0.004))));
  bas.forEach(([a], i) => g.add(S.cyl(0.013, 0.03, 'plastic', { pos: [a, Y0 - 0.058, -0.86], seg: 14 }), tuyau([[a, Y0 - 0.05, -0.86], [a, SOL + 0.1, -0.84], [a + 0.02, SOL + 0.012 + i * 0.001, -0.74 - i * 0.03], [a + 0.05, SOL + 0.012, -0.66 - i * 0.025], [2.0, SOL + 0.012, -0.645 + i * 0.0005]].slice(0, 4), 0.0085, 'plastic', { rc: 0.07, radial: 8 })));
  // Alimentation du moteur : câble 4C du flanc arrière jusqu'à la boîte à bornes.
  g.add(T(ecrou(0.055, 0.03, 'plastic', { axis: 'x' }), [X0 - 0.014, Y0 + 0.1, -0.765]), tuyau([[X0 - 0.02, Y0 + 0.1, -0.765], [X0 - 0.14, Y0 + 0.1, -0.765], [X0 - 0.2, Y0 + 0.24, -0.72], [0.98, 1.7, -0.68], [0.97, 1.64, -0.62], [0.97, 1.64, -0.52]], 0.017, 'plastic', { rc: 0.09, radial: 10 }));
  return g;
}
function berceau() {
  const g = G(), F = C.grisFonce, zs = [-0.955, -0.76];
  // Quatre montants (arrière sur le plancher, avant sur le garde-boue), cadre porteur, consoles, toit débordant.
  const ms = [[1.55, SOL], [2.43, AILE]];
  g.add(fondre(...ms.flatMap(([x, y]) => zs.flatMap((z) => [hss([x, y + 0.008, z], [x, Y0 - 0.03, z], 0.045, 0.045, F), bloc(x - 0.04, x + 0.04, y, y + 0.008, z - 0.03, z + 0.03, F)])),
    ...zs.map((z) => hss([X0 - 0.02, Y0 - 0.02, z], [X1 + 0.02, Y0 - 0.02, z], 0.04, 0.038, F)), ...ms.map(([x]) => hss([x, Y0 - 0.055, zs[0]], [x, Y0 - 0.055, zs[1]], 0.035, 0.03, F)),
    ...[X0 + 0.03, X1 - 0.03].map((x) => bloc(x - 0.02, x + 0.02, Y0 - 0.02, 2.085, ZI, ZI + 0.012, F)),
    bloc(X0 - 0.08, X1 + 0.2, 2.085, 2.092, -1.07, -0.68, F, 0.002), bloc(X0 - 0.08, X1 + 0.2, 2.05, 2.085, -1.07, -1.064, F), bloc(X0 - 0.08, X1 + 0.2, 2.05, 2.085, -0.686, -0.68, F),
    ...[X0 + 0.03, X1 - 0.03].map((x) => bloc(x - 0.003, x + 0.003, 2.02, 2.085, -1.0, ZI + 0.01, F))));
  g.add(vis(ms.flatMap(([x, y]) => zs.map((z) => [x + 0.033, y + 0.008, z])), 0.008), vis([X0 + 0.03, X1 - 0.03].flatMap((x) => [1.5, 1.95].map((y) => [x, y, ZI + 0.012])), 0.01, { axis: 'z' }));
  return g;
}
function telecommande() {
  // SEC PANEL : coffret inox 12 x 12 x 6 po sur poteau, antenne, câble vers l'armoire.
  const g = G(), x = 2.88, z = -0.79, y0 = 1.62, w = 0.305;
  g.add(fondre(hss([x, AILE + 0.008, z], [x, y0 + w - 0.03, z], 0.045, 0.045, C.grisFonce), bloc(x - 0.05, x + 0.05, AILE, AILE + 0.008, z - 0.05, z + 0.05, C.grisFonce), ...[0.05, 0.25].map((h) => bloc(x - 0.1, x + 0.1, y0 + h - 0.014, y0 + h + 0.014, z - 0.03, z - 0.0225, C.grisFonce))));
  g.add(vis([[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => [x + a * 0.037, AILE + 0.008, z + b * 0.037]), 0.01));
  const a = z - 0.03, b = a - 0.15;
  g.add(bloc(x - w / 2, x + w / 2, y0, y0 + w, b, a, C.inox, 0.004), bloc(x - w / 2 + 0.003, x + w / 2 - 0.003, y0 + 0.004, y0 + w - 0.004, b - 0.02, b - 0.003, C.inox, 0.006), bloc(x - w / 2 + 0.007, x + w / 2 - 0.007, y0 + 0.008, y0 + w - 0.008, b - 0.004, b, 'rubber'),
    S.cyl(0.011, 0.008, 'steel', { axis: 'z', pos: [x - w / 2 + 0.035, y0 + w / 2, b - 0.024], seg: 16 }), fondre(...[0.06, 0.245].map((h) => S.cyl(0.006, 0.05, 'steel', { pos: [x + w / 2 + 0.002, y0 + h, b - 0.01], seg: 10 }))));
  g.add(S.cyl(0.012, 0.012, 'black', { pos: [x - 0.06, y0 + w + 0.006, a - 0.07], seg: 14 }), S.rod([x - 0.06, y0 + w + 0.01, a - 0.07], [x - 0.06, y0 + w + 0.15, a - 0.07], 0.005, 'black', 10));
  // Câble W52 à 25 conducteurs, attaché au poteau puis couché sur le garde-boue.
  g.add(S.cyl(0.013, 0.03, 'plastic', { pos: [x - 0.04, y0 - 0.015, a - 0.07], seg: 14 }), tuyau([[x - 0.04, y0 - 0.02, a - 0.07], [x - 0.04, y0 - 0.16, a - 0.07], [x - 0.04, y0 - 0.25, z - 0.03], [x - 0.04, AILE + 0.05, z - 0.03], [x - 0.12, AILE + 0.009, z - 0.03], [2.52, AILE + 0.009, z - 0.03], [2.36, AILE + 0.05, z - 0.05], [2.33, Y0 - 0.05, -0.86], [2.33, Y0, -0.86]], 0.0085, 'plastic', { rc: 0.06, radial: 8 }), S.cyl(0.014, 0.03, 'plastic', { pos: [2.33, Y0 - 0.015, -0.86], seg: 14 }),
    fondre(S.ring(0.036, 0.034, 0.012, C.noir, { pos: [x, 1.32, z], seg: 14 })));
  return g;
}
export const panneau = () => G(armoire(), berceau(), telecommande());
