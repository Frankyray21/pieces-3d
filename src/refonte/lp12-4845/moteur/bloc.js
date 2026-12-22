// Moteur CAT C4.4 (1013316) : silhouettes des pages 8 et 20 du manuel (vues droite et gauche), couleurs de la photo du
// compartiment. Avant du moteur (ventilateur) vers -X, volant vers +X ; turbo du côté -Z, démarreur et filtres du côté +Z.
import { C, S, THREE, G, T, PI, tx, ty, tz, bloc, conge, fondre, tourne, tuyau, texte, imprime, arc, rr } from '../commun.js';
import { withFinish } from '../../../viewer/materials.js';
import { tetes, visH, tube, dresse, ronde, bruit, cube, manchon, chemin } from './base.js';

const Y0 = 1.38, YV = 1.56;                        // vilebrequin, ventilateur (z = 0)
const lx = (prof, m, y, z, seg = 40) => T(tourne(prof, m, 'x', undefined, seg), [0, y, z]);
const tige = (a, b, r, m) => S.rod(a, b, r, m, 10);

function carter(J) {
  // Bloc : jupe large, col vers la culasse, nervures et bossages de dessablage.
  const p = conge([[-0.18, 1.2], [0.18, 1.2], [0.18, 1.46, 0.02], [0.146, 1.515, 0.03], [0.146, 1.722], [-0.14, 1.722], [-0.14, 1.515, 0.03], [-0.18, 1.46, 0.02]], 0);
  const o = [T(tx(p, 0.53, J, { bevel: 0.003 }), [-1.8175, 0, 0])];
  for (const s of [-1, 1]) {
    for (const y of [1.225, 1.302, 1.41]) o.push(cube(-2.075, -1.555, y - 0.006, y + 0.006, s * 0.178, s * 0.187, J));
    for (const x of [-2.05, -1.92, -1.79, -1.66, -1.58]) o.push(cube(x - 0.006, x + 0.006, 1.222, 1.415, s * 0.178, s * 0.186, J));
    // Bouchons de dessablage emboutis et pattes de fonderie sur le haut des cylindres.
    for (const x of [-1.62, -1.75, -1.99]) o.push(T(tourne([[0.03, 0], [0.028, 0.006], [0.0225, 0.006], [0.02, 0.002], [0, 0.002]], J, 'z', undefined, 20), [x, 1.62, s * 0.1435], s < 0 ? [0, PI, 0] : null));
    o.push(cube(-2.07, -1.565, 1.545, 1.557, s * 0.14, s * 0.152, J));
  }
  // Côté du turbo (dessin de la page 8) : deux portes de fonderie à coins ronds sur le haut du bloc, bride du reniflard et son
  // embout, bossages du bas et butées de coulée près de la distribution.
  const pose = (l, z, ep) => T(tz(conge(l, 0.01, 3), ep, J, { bevel: 0.0025 }), [0, 0, z]);
  for (const [a, b] of [[-1.682, -1.59], [-2.052, -1.955]]) o.push(pose([[a, 1.53], [b, 1.53], [b, 1.662], [a, 1.662]], -0.1435, 0.009), tetes([[a + 0.012, 1.542, -0.148], [b - 0.012, 1.542, -0.148], [b - 0.012, 1.65, -0.148], [a + 0.012, 1.65, -0.148]], [0, 0, -1], 0.007));
  o.push(pose([[-1.905, 1.548], [-1.845, 1.548], [-1.845, 1.6], [-1.905, 1.6]], -0.1435, 0.012), visH([-1.875, 1.574, -0.1495], [0, 0, -1], 0.012, 0.004));
  o.push(pose([[-1.725, 1.392], [-1.652, 1.392], [-1.652, 1.45], [-1.725, 1.45]], -0.184, 0.016), tetes([[-1.714, 1.403, -0.192], [-1.663, 1.403, -0.192], [-1.663, 1.439, -0.192], [-1.714, 1.439, -0.192]], [0, 0, -1], 0.007), T(tourne([[0, 0], [0.015, 0], [0.015, 0.012], [0.011, 0.014], [0.011, 0.02], [0, 0.02]], 'castAlu', 'z', undefined, 16), [-1.688, 1.421, -0.192], [0, PI, 0]));
  o.push(pose([[-1.982, 1.226], [-1.89, 1.226], [-1.89, 1.316], [-1.982, 1.316]], -0.1835, 0.013), tetes([[-1.971, 1.237, -0.19], [-1.901, 1.237, -0.19], [-1.901, 1.305, -0.19], [-1.971, 1.305, -0.19]], [0, 0, -1], 0.008), pose([[-1.96, 1.25], [-1.912, 1.25], [-1.912, 1.292], [-1.96, 1.292]], -0.1905, 0.004));
  for (const [x, l] of [[-1.632, 0.044], [-1.575, 0.034], [-1.79, 0.03]]) o.push(T(tx(conge([[-0.178, 1.208], [-0.198, 1.208], [-0.198, 1.236], [-0.178, 1.262]], 0.003), l, J), [x, 0, 0]));
  for (const y of [1.468, 1.422, 1.352]) o.push(bloc(-2.083, -2.052, y - 0.009, y + 0.009, -0.193, -0.176, J, 0.002));
  // Carter d'huile : bride, partie profonde à l'avant (page 8), bouchon de vidange.
  const q = conge([[-2.085, 1.2], [-1.56, 1.2], [-1.565, 1.155, 0.02], [-1.665, 1.15, 0.02], [-1.685, 1.087, 0.022], [-2.055, 1.087, 0.022], [-2.075, 1.16]], 0);
  o.push(tz(q, 0.29, J, { bevel: 0.008 }), bloc(-2.09, -1.557, 1.194, 1.2065, -0.168, 0.168, C.noir));
  for (const s of [-1, 1]) o.push(tetes(Array.from({ length: 8 }, (_, i) => [-2.06 + i * 0.066, 1.194, s * 0.157]), [0, -1, 0], 0.008));
  o.push(visH([-1.72, 1.087, 0.05], [0, -1, 0], 0.02, 0.006));
  // Vis de masse et manocontact d'huile (prises.js).
  o.push(visH([-1.7, 1.24, 0.186], [0, 0, 1], 0.01, 0.01), T(tourne([[0, 0], [0.01, 0], [0.01, 0.022], [0.006, 0.026], [0.006, 0.036], [0, 0.036]], 'brass', 'z', undefined, 12), [-2.0, 1.43, 0.18]));
  return o;
}

function culasse(J) {
  const o = [bloc(-2.083, -1.553, 1.722, 1.727, -0.142, 0.147, 'darkSteel'), bloc(-2.08, -1.555, 1.727, 1.832, -0.125, 0.135, J)];
  // Vis de culasse et bossages des conduits.
  for (const s of [-1, 1]) for (let i = 0; i < 5; i++) o.push(T(S.cyl(0.014, 0.05, J, { seg: 12 }), [-2.05 + i * 0.12, 1.757, s < 0 ? -0.121 : 0.131]));
  // Bossages en A entre les conduits, trois vis chacun (page 8).
  for (const x of [-2.058, -1.935, -1.805, -1.675, -1.578]) { const w = x < -2 || x > -1.6 ? 0.014 : 0.024; o.push(T(tz(conge([[-w, 1.732], [w, 1.732], [w, 1.752], [0.011, 1.812], [-0.011, 1.812], [-w, 1.752]], 0.004, 2), 0.016, J, { bevel: 0.002 }), [x, 0, -0.131]), tetes(w < 0.02 ? [[x, 1.742, -0.139], [x, 1.8, -0.139]] : [[x - 0.014, 1.742, -0.139], [x + 0.014, 1.742, -0.139], [x, 1.8, -0.139]], [0, 0, -1], 0.009)); }
  // Cache-culbuteurs jaune : base à rebord, dessus bombé, nervures, bouchon de remplissage noir.
  const c = conge([[-0.128, 1.832], [0.128, 1.832], [0.128, 1.846, 0.004], [0.112, 1.85, 0.006], [0.1, 1.925, 0.03], [0, 1.934], [-0.1, 1.925, 0.03], [-0.112, 1.85, 0.006], [-0.128, 1.846, 0.004]], 0);
  o.push(T(tx(c, 0.5, J, { bevel: 0.006 }), [-1.82, 0, 0]));
  for (let i = 0; i < 4; i++) o.push(T(tx(conge([[-0.104, 1.846], [0.104, 1.846], [0.094, 1.93, 0.03], [0, 1.939], [-0.094, 1.93, 0.03]], 0), 0.008, J), [-2.0 + i * 0.12, 0, 0]));
  // Quadrillage de nervures des flancs du cache (page 8) : deux filets couchés, sept debout.
  for (const c of [-1, 1]) { for (const [y, z] of [[1.875, 0.1105], [1.9, 0.1065]]) o.push(cube(-2.066, -1.574, y - 0.0025, y + 0.0025, c * (z - 0.004), c * (z + 0.0035), J)); for (let i = 0; i < 7; i++) { const x = -2.062 + i * 0.0805; o.push(T(S.box(0.005, 0.07, 0.008, J), [x, 1.886, c * 0.1085], [c * -0.16, 0, 0])); } }
  o.push(tetes([-2.04, -1.92, -1.8, -1.68, -1.6].flatMap((x) => [[x, 1.8465, 0.12], [x, 1.8465, -0.12]]), [0, 1, 0], 0.008));
  o.push(T(tourne([[0, 0], [0.036, 0], [0.036, 0.004], [0.031, 0.006], [0.031, 0.016], [0.027, 0.02], [0, 0.02]], C.noir, 'y', undefined, 24), [-1.64, 1.932, 0.035]), bloc(-1.665, -1.615, 1.951, 1.957, 0.031, 0.039, C.noir));
  o.push(T(S.at(G(texte('CAT', 0.075, 0.032, { fond: '#d9a514', encre: '#17181a', cadre: false, gras: 900 })), [0, 0, 0]), [-1.86, 1.894, -0.112], [0, PI, 0]));
  for (const [x, y] of [[-2.062, 1.802], [-2.035, 1.765], [-2.066, 1.755]]) o.push(visH([x, y, -0.125], [0, 0, -1], 0.012, 0.005, J));
  // Œillets de levage.
  for (const [x, z] of [[-2.05, 0.142], [-1.585, -0.138]]) o.push(T(tz(conge([[-0.02, 0], [0.02, 0], [0.02, 0.05], [0.012, 0.09, 0.012], [-0.012, 0.09, 0.012], [-0.02, 0.05]], 0), 0.008, C.noir, { trous: [[0, 0.066, 0.011]] }), [x, 1.79, z]));
  return o;
}

function distribution(J) {
  // Carter de distribution, moyeu de ventilateur et pompe à eau, amortisseur et poulies à trois gorges.
  const p = conge([[-0.17, 1.2], [0.17, 1.2], [0.172, 1.46, 0.03], [0.15, 1.6, 0.04], [0.135, 1.72, 0.02], [-0.13, 1.72, 0.02], [-0.15, 1.6, 0.04], [-0.172, 1.46, 0.03]], 0);
  const o = [T(tx(p, 0.026, J), [-2.0955, 0, 0]), T(tx(conge([[-0.155, 1.225], [0.155, 1.225], [0.16, 1.45, 0.04], [0.13, 1.61, 0.05], [0.08, 1.685, 0.05], [-0.08, 1.685, 0.05], [-0.13, 1.61, 0.05], [-0.16, 1.45, 0.04]], 0), 0.046, J, { bevel: 0.006 }), [-2.13, 0, 0])];
  o.push(tetes([[1.24, 0.14], [1.24, -0.14], [1.24, 0.05], [1.24, -0.05], [1.34, 0.148], [1.34, -0.148], [1.44, 0.145], [1.44, -0.145], [1.55, 0.125], [1.55, -0.125], [1.66, 0.06], [1.66, -0.06]].map(([y, z]) => [-2.159, y, z]), [-1, 0, 0], 0.009));
  const poulie = (R, y, jante) => [lx([[0.02, -2.2], [R - 0.012, -2.2], ...[0, 1, 2].flatMap((i) => { const x = -2.2 - i * 0.0172; return [[R, x - 0.0012], [R, x - 0.0032], [R - 0.013, x - 0.0082], [R - 0.013, x - 0.0102], [R, x - 0.0152]]; }), [R - 0.004, -2.2535], [R * 0.72, -2.2535], [R * 0.7, jante], [R * 0.34, jante], [R * 0.32, -2.2535], [0, -2.2535]].map(([r, x]) => [r, -x]), C.noir, y, 0, 44)];
  // Profil tourné le long de +X : poulies retournées pour garder l'extérieur vers -X.
  for (const [R, y, j] of [[0.094, Y0, -2.232], [0.085, YV, -2.23]]) { const q = G(...poulie(R, 0, j)); q.position.set(0, y, 0); q.rotation.y = PI; o.push(G(q)); }
  o.push(lx([[0, -2.2], [0.05, -2.2], [0.05, -2.15], [0, -2.15]], J, Y0, 0, 24), lx([[0, -2.2], [0.036, -2.2], [0.046, -2.18], [0.062, -2.17], [0.066, -2.15], [0, -2.15]], J, YV, 0, 28));
  o.push(visH([-2.2535, Y0, 0], [-1, 0, 0], 0.024, 0.02), tetes(arc(YV, 0, 0.044, 0, 288, 4).map(([y, z]) => [-2.2535, y, z]), [-1, 0, 0], 0.01));
  // Nez du moyeu et entretoise du ventilateur (le ventilateur est la ligne 24 de P039).
  o.push(lx([[0, -2.279], [0.034, -2.279], [0.034, -2.25], [0, -2.25]], 'castAlu', YV, 0, 24));
  // Entrée d'eau : tubulure de fonte de la pompe vers le côté droit, puis vers le bas, sous l'alternateur.
  o.push(tube([[-2.165, 1.5, 0.05], [-2.165, 1.47, 0.12], [-2.165, 1.468, 0.35], [-2.165, 1.45, 0.388], [-2.28, 1.45, 0.388], [-2.28, 1.385, 0.388]], 0.0265, J, { rc: 0.045, bords: [false, true] }));
  o.push(T(S.box(0.012, 0.05, 0.02, C.noir), [-2.13, 1.43, 0.165]), S.rod([-2.13, 1.43, 0.165], [-2.15, 1.45, 0.2], 0.006, C.noir, 8));
  // Boîtier du thermostat et sortie d'eau vers la durite haute.
  o.push(bloc(-2.135, -2.078, 1.745, 1.835, -0.05, 0.05, J), tube([[-2.12, 1.79, 0], [-2.205, 1.79, 0], [-2.205, 1.868, 0]], 0.0265, J, { rc: 0.04, bords: [false, true] }), tetes([[-2.136, 1.82, 0.04], [-2.136, 1.82, -0.04], [-2.136, 1.755, 0.04], [-2.136, 1.755, -0.04]], [-1, 0, 0], 0.008));
  o.push(T(tourne([[0, 0], [0.011, 0], [0.011, 0.012], [0.006, 0.014], [0.006, 0.026], [0, 0.026]], 'brass', 'z', undefined, 12), [-2.05, 1.8, -0.125], [0, PI, 0]));
  return o;
}
/** Courroie de ventilateur, troisième gorge ; les deux autres sont à l'alternateur (P067). */
export function courroie(xs, poulies) {
  // Enveloppe convexe de cercles [y, z, r] parcourus dans l'ordre, brin extérieur.
  const n = poulies.length, pts = [];
  const tang = poulies.map((a, i) => { const b = poulies[(i + 1) % n], d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d), an = Math.atan2(d[1], d[0]) - Math.acos((a[2] - b[2]) / L); return an; });
  poulies.forEach((c, i) => { let a0 = tang[(i + n - 1) % n], a1 = tang[i]; while (a1 < a0) a1 += 2 * PI; const m = Math.max(3, Math.ceil((a1 - a0) / 0.22)); for (let k = 0; k <= m; k++) { const a = a0 + ((a1 - a0) * k) / m; pts.push([c, a]); } });
  const ligne = (e) => pts.map(([c, a]) => [c[1] + (c[2] + e) * Math.sin(a), c[0] + (c[2] + e) * Math.cos(a)]);
  return fondre(...xs.map((x) => T(tx(ligne(0.0005), 0.0125, 'rubber', { trous: [ligne(-0.0085).reverse()] }), [x, 0, 0])));
}

function volant(J) {
  const o = [lx([[0.2, -1.555], [0.215, -1.555], [0.215, -1.462], [0.226, -1.46], [0.226, -1.44], [0.17, -1.44], [0.17, -1.45], [0.165, -1.46], [0.165, -1.53], [0, -1.53], [0, -1.555]], J, Y0, 0, 56)];
  // Volant au fond de la cloche, couronne dentée suggérée.
  o.push(lx([[0, -1.53], [0.163, -1.53], [0.163, -1.462], [0.155, -1.455], [0.06, -1.455], [0.055, -1.462], [0, -1.462]], 'castIron', Y0, 0, 48));
  for (const s of [-1, 1]) o.push(T(tx(conge([[0.12, 1.285], [0.225, 1.305], [0.225, 1.455], [0.12, 1.5]].map(([z, y]) => [s * z, y]), 0), 0.07, J), [-1.505, 0, 0]));
  // Pied de la cloche, reniflard et logement du lanceur de démarreur (côté +Z, en haut).
  o.push(T(tz([[-1.555, 1.17], [-1.462, 1.17], [-1.462, 1.24], [-1.555, 1.24]], 0.22, J), [0, 0, 0]));
  o.push(lx([[0, -1.565], [0.062, -1.565], [0.062, -1.47], [0, -1.47]], J, 1.512, 0.175, 28));
  return o;
}

function demarreur() {
  const y = 1.512, z = 0.195, N = C.noir;
  return [lx([[0, -1.8], [0.042, -1.8], [0.046, -1.795], [0.046, -1.66], [0.05, -1.655], [0.05, -1.565], [0, -1.565]], N, y, z, 28), lx([[0.0462, -1.79], [0.0472, -1.79], [0.0472, -1.775], [0.0462, -1.775]], 'zinc', y, z, 28),
    lx([[0, -1.745], [0.024, -1.745], [0.024, -1.655], [0, -1.655]], N, y + 0.012, z + 0.067, 20), lx([[0, -1.8], [0.0045, -1.8], [0.0045, -1.745], [0, -1.745]], 'brass', y + 0.004, z + 0.067, 10), S.at(S.nut(0.011, 0.006, 'brass', { axis: 'x' }), [-1.756, y + 0.004, z + 0.067]),
    bloc(-1.72, -1.68, y - 0.004, y + 0.02, z + 0.035, z + 0.06, N), tetes([[-1.8, y + 0.03, z], [-1.8, y - 0.03, z]], [-1, 0, 0], 0.007), bloc(-1.66, -1.6, y - 0.06, y - 0.03, z - 0.04, z - 0.01, N)];
}

function gauche(J) {
  // Côté +Z : collecteur d'admission et son entrée, pompe d'injection, tubes d'injecteurs, filtre à huile et sa tête.
  const o = [T(tx(conge([[0.13, 1.752], [0.2, 1.752, 0.02], [0.222, 1.8, 0.03], [0.205, 1.85, 0.03], [0.13, 1.846]], 0), 0.27, J, { bevel: 0.006 }), [-1.665, 0, 0]), tube([[-1.6, 1.84, 0.185], [-1.6, 1.9, 0.185]], 0.0285, J, { bords: [false, true] })];
  o.push(tetes([-1.78, -1.72, -1.66, -1.55].map((x) => [x, 1.84, 0.21]), [0, 0.5, 0.85], 0.008));
  o.push(...['a', 'b', 'c'].map((_, i) => cube(-1.77 + i * 0.075, -1.716 + i * 0.075, 1.79, 1.81, 0.217, 0.2235, J)));
  o.push(bloc(-1.965, -1.815, 1.598, 1.7, 0.15, 0.252, 'castAlu'), lx([[0, -2.0], [0.05, -2.0], [0.05, -1.955], [0, -1.955]], 'castAlu', 1.648, 0.2, 28), T(S.box(0.06, 0.05, 0.03, C.noir), [-1.92, 1.655, 0.263]), lx([[0, -1.81], [0.036, -1.81], [0.036, -1.775], [0.03, -1.77], [0, -1.77]], 'steel', 1.65, 0.2, 24));
  for (let i = 0; i < 4; i++) { const z = 0.2 + (i % 2 ? 0.014 : -0.014), y = 1.65 + (i > 1 ? 0.014 : -0.014), x = -2.02 + i * 0.12; o.push(tuyau([[-1.795, y, z], [-1.755 + i * 0.006, y, z], [-1.755 + i * 0.006, 1.72 + i * 0.004, 0.235 + i * 0.002], [x, 1.722 + i * 0.004, 0.233 - i * 0.001], [x, 1.775, 0.17], [x, 1.8, 0.13]], 0.0032, 'zinc', { rc: 0.02, radial: 7 })); }
  // Filtre à huile vissé sous sa tête (page 20).
  o.push(bloc(-1.955, -1.875, 1.305, 1.365, 0.175, 0.285, J), T(tourne([[0, 1.108], [0.036, 1.108], [0.046, 1.114], [0.048, 1.13], [0.048, 1.296], [0.044, 1.305], [0, 1.305]], 'white', 'y', undefined, 32), [-1.915, 0, 0.238]));
  const e = ronde('catfiltre', 0.0486, 0.09, 1.9, (g, W, H) => { g.fillStyle = '#17181a'; g.fillRect(0, H * 0.58, W, H * 0.42); g.fillStyle = '#e8b51a'; g.beginPath(); g.moveTo(W * 0.62, H * 0.58); g.lineTo(W * 0.72, H * 0.34); g.lineTo(W * 0.82, H * 0.58); g.fill(); g.fillStyle = '#17181a'; g.font = `900 ${H * 0.36}px Arial`; g.textAlign = 'center'; g.fillText('CAT', W * 0.42, H * 0.46); g.fillStyle = '#f2f2ee'; g.font = `700 ${H * 0.14}px Arial`; g.fillText('ENGINE OIL FILTER', W * 0.5, H * 0.82); }, { fond: '#efefea' });
  e.position.set(-1.915, 1.21, 0.238); o.push(e);
  // Jauge d'huile.
  o.push(tuyau([[-1.72, 1.29, 0.17], [-1.72, 1.32, 0.225], [-1.735, 1.44, 0.23]], 0.005, 'zinc', { rc: 0.03, radial: 7 }), T(S.torus(0.012, 0.0025, 'safety', { axis: 'z' }), [-1.737, 1.456, 0.23]));
  // Platine de l'alternateur sur la culasse.
  o.push(bloc(-2.2, -2.07, 1.7, 1.75, 0.1, 0.13, J));
  return o;
}

const cT = new Map();
const teinte = (nom, color) => { if (!cT.has(nom)) cT.set(nom, withFinish(Object.assign(new THREE.MeshStandardMaterial({ color, metalness: 0, roughness: 0.6 }), { name: nom }), 'plastic')); return cT.get(nom); };
/** Aluminium du compresseur : terni par la chaleur et l'huile. */
const aluTerni = () => { if (!cT.has('alu')) cT.set('alu', withFinish(Object.assign(new THREE.MeshStandardMaterial({ color: 0x77736b, metalness: 0.55, roughness: 0.6 }), { name: 'aluTurbo4845' }), 'cast', { tint: 0.32, fine: 0.12 })); return cT.get('alu'); };
function droite(J) {
  // Côté -Z : collecteur d'échappement et turbo de fonte rouillée, compresseur d'aluminium, conduites d'huile.
  const R = C.rouille, o = [];
  o.push(lx([[0, -2.04], [0.022, -2.04], [0.026, -2.03], [0.026, -1.565], [0.022, -1.555], [0, -1.555]], R, 1.722, -0.16, 20));
  for (let i = 0; i < 4; i++) { const x = -2.0 + i * 0.13; o.push(cube(x - 0.034, x + 0.034, 1.735, 1.8, -0.137, -0.125, R), tuyau([[x, 1.768, -0.13], [x, 1.76, -0.16], [x + (i < 2 ? 0.02 : -0.01), 1.722, -0.16]], 0.022, R, { rc: 0.03, radial: 10 }), tetes([[x - 0.025, 1.745, -0.137], [x + 0.025, 1.79, -0.137]], [0, 0, -1], 0.008, 'darkSteel')); }
  const y = 1.635, z = -0.3;
  // Turbine : volute en colimaçon nourrie par le pied du collecteur, coude de sortie dressé vers la bride d'échappement.
  o.push(volute(-1.795, y, z, 0.04, 0.011, 0.0245, [[1.665, -0.245], [1.69, -0.215], [1.702, -0.17]], R), lx([[0, -1.815], [0.036, -1.815], [0.044, -1.805], [0.044, -1.782], [0.03, -1.772], [0, -1.772]], R, y, z, 26));
  o.push(manchon(chemin([[-1.81, y, z], [-1.83, y, -0.293], [-1.83, 1.704, -0.283]], 0.03, 0.007), 0.036, R, { radial: 18 }), T(tourne([[0.034, 0], [0.052, 0], [0.052, 0.012], [0.034, 0.012]], R, 'y', undefined, 28), [-1.83, 1.703, -0.283]), tetes(arc(-1.83, -0.283, 0.046, 45, 315, 3).map(([a, b]) => [a, 1.703, b]), [0, -1, 0], 0.007, 'darkSteel'));
  o.push(T(tourne([[0, 0], [0.0345, 0], [0.0345, 0.0008], [0, 0.0008]], 'rubber', 'y', undefined, 20), [-1.83, 1.712, -0.283]));
  o.push(bloc(-1.832, -1.758, 1.672, 1.732, -0.192, -0.178, R));
  // Corps central et compresseur.
  o.push(lx([[0, -1.775], [0.034, -1.775], [0.028, -1.765], [0.028, -1.695], [0.044, -1.685], [0.05, -1.68], [0, -1.68]], R, y, z, 24), bloc(-1.76, -1.72, y - 0.045, y - 0.02, z - 0.022, z + 0.022, R));
  o.push(volute(-1.652, y, z, 0.053, 0.009, 0.0215, [[1.665, -0.245], [1.69, -0.236]], aluTerni()), lx([[0, -1.682], [0.062, -1.682], [0.062, -1.672], [0.05, -1.664], [0.05, -1.63], [0.044, -1.615], [0.044, -1.566], [0.039, -1.566], [0.036, -1.6], [0, -1.6]], aluTerni(), y, z, 32), lx([[0, -1.605], [0.01, -1.6], [0.007, -1.585], [0, -1.583]], 'steel', y, z, 12));
  for (let i = 0; i < 7; i++) { const a = (i * 2 * PI) / 7; const f = T(S.box(0.012, 0.024, 0.0015, 'steel'), [-1.598, y + Math.cos(a) * 0.02, z + Math.sin(a) * 0.02], [a, 0.5, 0]); o.push(f); }
  o.push(tube([[-1.652, 1.655, -0.238], [-1.652, 1.69, -0.232], [-1.652, 1.745, -0.2]], 0.0245, aluTerni(), { rc: 0.03, bords: [false, true] }));
  // Arrivée et retour d'huile du turbo.
  o.push(tuyau([[-1.742, y + 0.028, z], [-1.742, 1.69, z + 0.02], [-1.742, 1.69, -0.19], [-1.735, 1.6, -0.165], [-1.735, 1.5, -0.165]], 0.0045, 'zinc', { rc: 0.03, radial: 7 }), tuyau([[-1.742, y - 0.04, z], [-1.742, 1.52, z + 0.02], [-1.742, 1.44, -0.215], [-1.742, 1.43, -0.175]], 0.011, 'zinc', { rc: 0.05, radial: 10 }), T(S.box(0.045, 0.035, 0.012, 'zinc'), [-1.742, 1.43, -0.188]));
  // Solénoïde noir et plaque du moteur (photo).
  o.push(bloc(-2.07, -1.99, 1.655, 1.7, -0.172, -0.138, C.noir), bloc(-2.055, -2.005, 1.665, 1.69, -0.18, -0.17, C.noir));
  o.push(T(S.nameplate(0.1, 0.05, { material: 'inox' }), [-1.95, 1.355, -0.1885], [0, PI, 0]));
  // Fils du côté du turbo (photo) : gaine annelée bridée au bord du cache-culbuteurs, brins vers le solénoïde, la sonde d'eau et le
  // manocontact. Chaque brin part de la gaine et finit dans un connecteur.
  const yg = 1.853, zg = -0.137, brin = (p, m, r = 0.0032) => o.push(tuyau(p, r, m, { rc: 0.02, radial: 6 })), bout = (x, y, z, e = [0.012, 0.02, 0.012]) => o.push(T(S.box(...e, C.noir, { r: 0.002 }), [x, y, z]));
  o.push(manchon(chemin([[-1.575, yg - 0.05, -0.133], [-1.585, yg, zg], [-1.8, yg, zg], [-2.045, yg, zg], [-2.062, 1.79, -0.146], [-2.04, 1.715, -0.156]], 0.03, 0.0052), (x) => 0.0085 + 0.0011 * Math.sign(Math.sin((x * 2 * PI) / 0.0104)), C.noir, { radial: 8 }));
  for (const x of [-1.62, -1.74, -1.86, -1.98]) o.push(cube(x - 0.006, x + 0.006, yg - 0.012, yg + 0.012, zg - 0.0115, zg + 0.012, 'zinc'));
  bout(-2.04, 1.707, -0.156, [0.03, 0.022, 0.022]);
  brin([[-2.055, 1.815, -0.143], [-2.058, 1.812, -0.17], [-2.05, 1.8, -0.158]], teinte('filVert4845', 0x2f8a4e)); bout(-2.05, 1.8, -0.156, [0.014, 0.014, 0.014]);
  brin([[-1.92, yg - 0.008, zg - 0.004], [-1.925, 1.79, -0.18], [-1.93, 1.66, -0.176], [-2.0, 1.6, -0.168], [-2.01, 1.677, -0.186]], teinte('filVert4845', 0x2f8a4e));
  brin([[-1.9, yg - 0.008, zg - 0.004], [-1.905, 1.78, -0.186], [-1.915, 1.64, -0.18], [-2.02, 1.585, -0.17], [-2.03, 1.668, -0.183]], teinte('filBlanc4845', 0xcfc8b4)); bout(-2.02, 1.678, -0.184, [0.045, 0.02, 0.01]);
  return o;
}

/** Volute de turbo : tube qui grossit sur un tour, d'axe X, et sort vers le haut par les points donnés [y, z]. */
function volute(x, y, z, R, r0, r1, sortie, m) {
  const p = [], n = 30; for (let i = 0; i <= n; i++) { const a = -5.5 + (5.5 * i) / n; p.push([x, y + R * Math.sin(a), z + R * Math.cos(a)]); }
  const c = new THREE.CatmullRomCurve3([...p, ...sortie.map(([a, b]) => [x, a, b])].map((v) => new THREE.Vector3(...v)), false, 'centripetal');
  const Lt = c.getLength(), Lv = 5.5 * R;
  return manchon(c.getSpacedPoints(36), (s) => (s < Lv ? r0 + ((r1 - r0) * s) / Lv : r1 + 0.003 * Math.min(1, (s - Lv) / (Lt - Lv))), m, { radial: 13 });
}

export function moteurC44() {
  const J = C.jauneCat;
  const g = fondre(...carter(J), ...culasse(J), ...distribution(J), ...volant(J), ...demarreur(), ...gauche(J), ...droite(J));
  g.add(courroie([-2.2075], [[Y0, 0, 0.09], [YV, 0, 0.081]]));
  return g;
}
void ty; void imprime; void rr; void dresse; void bruit; void tige;
