// P049 pédales, P175 et P177 extincteur, P221 porte-bâton lumineux.
import { S, G, T, P, C, PI, conge, rr, hss, fondre, gaine, tuyau, sous, imprime, cylAB, THREE } from '../commun.js';
import { serie, boulonGeo, bombeeGeo, rondelleGeo, ecrouGeo, Q, cintre, cordon, cable, tx, ty, tz } from './petit.js';
import { yAile } from './capots.js';
import { CAB } from './cabine.js';

// ---------------------------------------------------------------- P049 (page 24) : talon vers -X, pointe vers +X
/** Pédale : semelle nervurée ; talon à l'origine, le long de +X, inclinée de a ; nervures en long ou en travers. */
function semelle(L, l, enLong) {
  const g = G(T(S.box(L, 0.012, l, 'blackCast', { r: 0.005 }), [L / 2, 0, 0]), T(S.box(L - 0.01, 0.014, l - 0.012, Q.antiderapant, { r: 0.004 }), [L / 2, 0.009, 0]));
  if (enLong) { const n = 8; for (let i = 0; i < n; i++) { const z = -l / 2 + 0.013 + (i * (l - 0.026)) / (n - 1); g.add(T(S.box(L * 0.62, 0.005, 0.0062, Q.antiderapant), [L * 0.34, 0.0175, z]), T(S.box(L * 0.24, 0.005, 0.0062, Q.antiderapant), [L * 0.85, 0.0175, z])); } }
  else for (const [a, b, n] of [[0.03, 0.3, 7], [0.5, 0.7, 5], [0.73, 0.97, 6]]) for (let i = 0; i < n; i++) g.add(T(S.box(0.0062, 0.006, l - 0.012, Q.antiderapant), [L * (a + ((b - a) * i) / (n - 1)), 0.018, 0]));
  if (!enLong) g.add(T(S.box(0.045, 0.01, l, 'blackCast', { r: 0.004 }), [L * 0.4, 0.002, 0]));
  return fondre(g);
}
export function P049(api) {
  const y = 0.671;
  api.part('1', ty(conge([[-3.481, -0.111, 0.016], [-3.481, 0.331, 0.016], [-3.4, 0.331, 0.02], [-3.119, 0.21, 0.02], [-3.119, 0.0, 0.02], [-3.33, -0.111, 0.02]], 0, 5), 0.012, C.rouge, { y: y - 0.006 }), [0, -0.12, 0]);
  // Accélérateur (28°) : semelle à nervures en long, embase en acier plié, capteur et son câble.
  const a = (28 * PI) / 180, p3 = G(P(semelle(0.285, 0.098, true), [-3.448, y + 0.03, 0.205], [0, 0, a]));
  p3.add(ty(conge([[-3.468, 0.17, 0.014], [-3.468, 0.24, 0.014], [-3.24, 0.235, 0.01], [-3.24, 0.165, 0.01]], 0, 4), 0.004, 'zinc', { y: y + 0.002 }), T(S.cyl(0.006, 0.108, 'zinc', { axis: 'z', seg: 12 }), [-3.444, y + 0.024, 0.205]));
  for (const z of [0.168, 0.242]) p3.add(tz(conge([[-3.458, y + 0.002], [-3.43, y + 0.002], [-3.43, y + 0.034, 0.012], [-3.458, y + 0.034, 0.012]], 0, 4), 0.004, 'zinc', { z }));
  p3.add(T(S.box(0.05, 0.05, 0.05, 'plastic', { r: 0.009 }), [-3.29, y + 0.03, 0.185]), T(S.cyl(0.014, 0.012, 'zinc', { axis: 'z', seg: 18 }), [-3.29, y + 0.036, 0.156]), hssBras([-3.29, y + 0.05, 0.205], [-3.262, y + 0.11, 0.205]), T(S.cyl(0.011, 0.05, 'black', { axis: 'z', seg: 16 }), [-3.262, y + 0.111, 0.205]));
  p3.add(cable([[-3.29, y + 0.036, 0.152], [-3.29, y + 0.034, 0.128], [-3.274, y + 0.026, 0.1], [-3.24, y + 0.0205, 0.0935], [-3.205, y + 0.0205, 0.092], [-3.166, y + 0.021, 0.092]], 0.0062), P(G(T(S.box(0.048, 0.022, 0.026, 'black', { r: 0.004 }), [0.02, 0, 0]), T(S.box(0.02, 0.006, 0.012, 'black'), [0.022, 0.014, 0])), [-3.168, y + 0.021, 0.092]));
  p3.add(T(S.torus(0.0074, 0.0016, 'black', { axis: 'x' }), [-3.222, y + 0.0205, 0.0927]), T(S.box(0.012, 0.014, 0.012, 'black'), [-3.222, y + 0.007, 0.0927]), T(S.box(0.034, 0.011, 0.02, 'black'), [-3.145, y + 0.0055, 0.092]));   // attache et bride sur la tablette
  api.part('3', p3, [0, 0.25, 0.12]);
  // Frein (25°) : semelle à nervures en travers, corps en fonte d'aluminium à couvercle bombé et patte à trois boulons.
  const b = (25 * PI) / 180, p4 = G(P(semelle(0.33, 0.088, false), [-3.448, y + 0.046, 0.02], [0, 0, b]));
  p4.add(ty(conge([[-3.475, -0.055, 0.018], [-3.475, 0.075, 0.018], [-3.43, 0.075, 0.014], [-3.415, 0.045, 0.01], [-3.33, 0.045, 0.01], [-3.29, 0.02, 0.018], [-3.29, -0.055, 0.018]], 0, 5), 0.012, 'castAlu', { y: y + 0.006, bevel: 0 }));
  const corps = conge([[-3.445, y + 0.01], [-3.305, y + 0.01], [-3.3, y + 0.06, 0.03], [-3.335, y + 0.105, 0.03], [-3.4, y + 0.1, 0.035], [-3.445, y + 0.05, 0.02]], 0, 7);
  p4.add(tz(corps, 0.075, 'castAlu', { z: -0.062, bevel: 0.003 }), tz(corps.map(([u, v]) => [-3.372 + (u + 3.372) * 0.96, y + 0.05 + (v - y - 0.05) * 0.94]), 0.006, 'black', { z: -0.105 }), P(S.lathe([[0.046, 0], [0.044, 0.012], [0.036, 0.022], [0.02, 0.027], [0, 0.028]], 'black', { seg: 28 }), [-3.372, y + 0.052, -0.107], [-PI / 2, 0, 0], [1, 1, 0.82]));
  p4.add(S.boltSet([[-3.425, y + 0.03, -0.108], [-3.32, y + 0.03, -0.108], [-3.37, y + 0.094, -0.108]], 0.005, 0.006, 'zinc', { axis: '-z', washer: false }));
  p4.add(T(S.cyl(0.012, 0.09, 'steel', { axis: 'z', seg: 16 }), [-3.36, y + 0.07, 0.0]), hssBras([-3.36, y + 0.07, 0.02], [-3.36, y + 0.092, 0.02]), S.rod([-3.405, y + 0.012, 0.03], [-3.41, y + 0.055, 0.03], 0.0055, 'zinc', 10), T(S.nut(0.016, 0.008, 'zinc'), [-3.405, y + 0.02, 0.03]), T(S.nut(0.016, 0.008, 'zinc'), [-3.408, y + 0.044, 0.03]));
  api.part('4', p4, [0, 0.25, -0.12]);
  serie(api, '2', bombeeGeo(0.0079, 0.019), [[-3.455, -0.085, y], [-3.455, 0.305, y], [-3.145, 0.19, y], [-3.145, 0.022, y], [-3.456, 0.205, y + 0.004], [-3.252, 0.222, y + 0.004], [-3.252, 0.178, y + 0.004]].map(([x, z, h]) => [[x, h, z], [0, 1, 0]]), 0.12);
  const v = [[-3.457, -0.04], [-3.452, 0.06], [-3.307, -0.04]].map(([x, z]) => [x, y + 0.012, z]);
  serie(api, '6', rondelleGeo(0.0095, 0.0032, 1.8), v.map((p) => [p, [0, 1, 0]]), 0.09); serie(api, '5', boulonGeo(0.0095, 0.03), v.map(([x, h, z]) => [[x, h + 0.0032, z], [0, 1, 0]]), 0.15);
  return { view: { dir: [-0.75, 0.75, 0.45] } };
}
const hssBras = (a, b) => hss(a, b, 0.012, 0.022, 'zinc', { r: 0.003, haut: [1, 0, 0] });

// ---------------------------------------------------------------- P177 (page 152) : bouteille debout, plan de pose x = 0
const AX = -0.098, RB = 0.0755;
const etiquette = () => {
  const m = imprime('extincteur-abc', 0.16, 0.2, (c, w, h) => {
    c.fillStyle = '#c0c4c6'; c.fillRect(0, 0, w, h); c.fillStyle = '#b1121a'; c.fillRect(0, 0, w, h * 0.17); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `800 ${h * 0.085}px Arial`; c.fillText('FIRE EXTINGUISHER', w / 2, h * 0.085, w * 0.92); c.fillStyle = '#131313'; c.font = `800 ${h * 0.1}px Arial`; c.fillText('20 LB', w / 2, h * 0.25);
    ['A', 'B', 'C'].forEach((l, i) => { const x = w * (0.22 + i * 0.28), y = h * 0.43; c.fillStyle = ['#1c7a35', '#b1121a', '#15509a'][i]; c.fillRect(x - w * 0.11, y - w * 0.11, w * 0.22, w * 0.22); c.fillStyle = '#fff'; c.font = `800 ${w * 0.17}px Arial`; c.fillText(l, x, y + h * 0.005); });
    c.fillStyle = '#131313'; c.textAlign = 'left'; c.font = `700 ${h * 0.042}px Arial`; ['1. PULL PIN', '2. AIM NOZZLE AT BASE OF FIRE', '3. SQUEEZE LEVER', '4. SWEEP SIDE TO SIDE'].forEach((t, i) => c.fillText(t, w * 0.08, h * (0.64 + i * 0.085), w * 0.86));
  }, { px: 3500 });
  const a = 2.05; m.geometry = new THREE.CylinderGeometry(RB + 0.0006, RB + 0.0006, 0.2, 28, 1, true, -a / 2, a); return m;
};
export function P177(api) {
  // Support : dos en tôle pliée, tablette, sangle à genouillère ; la bouteille s'y appuie.
  const s = G(T(S.box(0.004, 0.36, 0.075, 'black'), [-0.002, 0.18, 0]), T(S.box(0.15, 0.004, 0.09, 'black'), [-0.077, 0.002, 0]), S.boltSet([[-0.004, 0.05, 0], [-0.004, 0.31, 0]], 0.0095, 0.01, 'zinc', { axis: '-x' }));
  for (const z of [-1, 1]) s.add(T(S.box(0.02, 0.36, 0.003, 'black'), [-0.012, 0.18, z * 0.036]));
  s.add(T(S.box(0.016, 0.03, 0.04, 'black'), [-0.0135, 0.235, 0]), T(S.shell(RB + 0.0032, RB + 0.0008, 0.026, 'zinc', { seg: 40 }), [AX, 0.235, 0]), T(S.box(0.026, 0.03, 0.03, 'zinc', { r: 0.004 }), [AX - RB - 0.012, 0.235, 0.022]), T(S.box(0.01, 0.055, 0.02, 'zinc', { r: 0.003 }), [AX - RB - 0.027, 0.248, 0.022]));
  api.part('1', s, [0.12, 0, 0]);
  const e = G(S.lathe([[0, 0.012], [0.05, 0.012], [0.056, 0.005], [0.07, 0.005], [RB, 0.013], [RB, 0.44], [RB * 0.97, 0.456], [RB * 0.8, 0.47], [0.045, 0.478], [0.043, 0.49], [0.019, 0.492], [0.019, 0.5], [0, 0.5]], Q.extincteur, { seg: 44 }).translateX(AX));
  e.add(T(S.cyl(0.0165, 0.055, 'brass', { seg: 22 }), [AX, 0.522, 0]), T(S.box(0.03, 0.03, 0.026, 'brass', { r: 0.004 }), [AX, 0.552, 0]), T(S.gauge(0.0165, { axis: 'z' }), [AX, 0.525, 0.017]));
  // Poignées : la basse droite, la haute relevée (dessin de la page 152), goupille et plomb.
  const pr = (pts, t) => T(S.extrude(conge(pts, 0.006, 4), t, 'black'), [0, 0, 0]);
  e.add(pr([[AX - 0.012, 0.553], [AX + 0.055, 0.552], [AX + 0.098, 0.54], [AX + 0.1, 0.552], [AX + 0.055, 0.565], [AX - 0.012, 0.567]], 0.02), pr([[AX - 0.016, 0.565], [AX - 0.006, 0.565], [AX + 0.002, 0.589], [AX + 0.05, 0.606], [AX + 0.098, 0.617], [AX + 0.096, 0.629], [AX + 0.045, 0.619], [AX - 0.01, 0.6]], 0.022), T(S.torus(0.011, 0.0014, 'zinc', { axis: 'z' }), [AX + 0.01, 0.576, 0.026]), S.rod([AX + 0.002, 0.576, -0.02], [AX + 0.002, 0.576, 0.026], 0.0022, 'zinc', 8));
  e.add(T(S.nut(0.022, 0.014, 'brass', { axis: 'x' }), [AX - 0.022, 0.535, 0]), gaine([[AX - 0.028, 0.535, 0], [AX - 0.055, 0.533, 0], [AX - 0.088, 0.505, 0], [AX - 0.0935, 0.46, 0], [AX - 0.0935, 0.36, 0], [AX - 0.0935, 0.205, 0]], 0.0095, 'hose', { radial: 12 }), T(S.shell(0.0132, 0.0092, 0.02, 'black', { seg: 18 }), [AX - 0.0935, 0.212, 0]), T(S.box(0.012, 0.016, 0.014, 'black'), [AX - 0.0805, 0.212, 0])   // agrafe de lance collée à la bouteille
    , T(S.lathe([[0, -0.052], [0.0065, -0.052], [0.0105, 0], [0.0125, 0.004], [0.0125, 0.02], [0.0098, 0.022]], 'black', { seg: 18 }), [AX - 0.0935, 0.2, 0]));
  e.add(T(etiquette(), [AX, 0.115, 0], [0, 0, 0]));
  api.part('2', e, [-0.25, 0.05, 0]);
  return { view: { dir: [0.05, 0.12, 1] } };
}
/** Extincteur couché en long sur le garde-boue du côté de l'opérateur, tête vers la cabine, support au plan de l'aile. */
export function P175(api) {
  const z = 0.79, a = Math.atan(0.15), n = 0.003;
  api.part('1', sous(api, 'P177', [-1.31, yAile(z) + n * Math.cos(a), z - n * Math.sin(a)], [PI - a, 0, PI / 2], {}, [-0.2, 0, 0, 0.63, -0.08, 0.08]));
  return { view: { dir: [0.2, 0.75, 0.9] } };
}

// ---------------------------------------------------------------- P221 (page 196) : tube de 2 po derrière la façade
export function P221(api) {
  const x0 = CAB.face + 0.006, yc = 0.93, zc = -0.22, xt = x0 + 0.0115 + 0.0302, L = 0.27;
  const g = G(tx(conge([[zc - 0.025, yc - 0.092], [zc + 0.025, yc - 0.092], [zc + 0.025, yc + 0.092], [zc - 0.025, yc + 0.092]], 0.006, 3), 0.0115, C.rouge, { x: x0 + 0.00575, trous: [[zc, yc - 0.065, 0.0055], [zc, yc + 0.065, 0.0055]] }), T(S.shell(0.03, 0.0262, L, C.rouge, { axis: 'z', seg: 32 }), [xt, yc, zc]));
  for (const s of [-1, 1]) g.add(cordon([[x0 + 0.012, yc + s * 0.012, zc - 0.024], [x0 + 0.012, yc + s * 0.012, zc + 0.024]], 0.007, C.rouge));
  api.part('1', fondre(g), [0.1, 0, 0]);
  for (const s of [-1, 1]) api.part('2', P(S.lathe([[0.03, -0.004], [0.0365, -0.004], [0.0365, 0.022], [0.034, 0.03], [0.026, 0.0355], [0.012, 0.038], [0, 0.0385]], 'blackCast', { seg: 32 }), [xt, yc, zc + s * (L / 2 - 0.018)], [s * PI / 2, 0, 0]), [0.1, 0, s * 0.16], { noLabel: s > 0 });
  const d = 0.0095, Y = [yc - 0.065, yc + 0.065];
  serie(api, '4', rondelleGeo(d, 0.002), Y.flatMap((y) => [[[CAB.face, y, zc], [-1, 0, 0]], [[x0 + 0.0115, y, zc], [1, 0, 0]]]), 0.06);
  serie(api, '3', boulonGeo(d, 0.038), Y.map((y) => [[CAB.face - 0.002, y, zc], [-1, 0, 0]]), 0.14); serie(api, '5', ecrouGeo(d), Y.map((y) => [[x0 + 0.0135, y, zc], [1, 0, 0]]), 0.12);
  return { view: { dir: [0.85, 0.45, 0.6] } };
}
