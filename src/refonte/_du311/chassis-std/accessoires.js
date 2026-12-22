// P010, hors des feuilles : coffrets électriques (ligne 1, contenu en P542), roue de secours (3), télécommande ERIS sur son pied (5),
// câble CAN de 50 pi lové (4). Places : planche P010 ; formes et couleurs : photos U046, U099, U112.
import { THREE, S, T, G, M, PI, fondre, tole, conge, bloc, cylE, bague, tuyau, rect, imprime, V } from '../outils.js';
import { roue } from '../porteur-std/roues.js';
import { inoxBrosse } from './habillage.js';

/** Panneau d'alimentation principal : façade vers −X ; w = z, h = y ; origine au coin bas, milieu de la façade. */
export function panneauArriere() {
  const w = 0.72, h = 0.90, x = -4.10, y0 = 1.02, u = (a) => (a - 0.5) * w, v = (b) => y0 + (1 - b) * h, gris = 'lightGrey', o = [], X = 'x';
  // u : 0 à gauche, 1 à droite, vu de l'arrière (droite = −z... la façade regarde −X : la droite de la photo est +z)
  o.push(bloc(x + 0.028, x + 0.30, y0, y0 + h, -w / 2, w / 2, gris, 0.012), bloc(x + 0.006, x + 0.026, y0 + 0.008, y0 + h - 0.008, -w / 2 + 0.006, w / 2 - 0.006, gris, 0.006));
  const bouton = (a, b, m, r = 0.0125) => o.push(cylE(X, x - 0.003, x + 0.007, r * 1.3, v(b), u(a), 'black', 16), cylE(X, x - 0.012, x - 0.002, r, v(b), u(a), m, 16));
  for (const a of [0.205, 0.445]) o.push(bloc(x - 0.004, x + 0.008, v(0.30) - 0.028, v(0.30) + 0.028, u(a) - 0.026, u(a) + 0.026, 'black', 0.003));
  for (const [a, b, m] of [[0.17, 0.43, 'green'], [0.245, 0.43, 'yellow'], [0.17, 0.52, 'white'], [0.245, 0.52, 'red'], [0.33, 0.30, 'white'], [0.33, 0.43, 'white'], [0.33, 0.52, 'blue'], [0.42, 0.43, 'green'], [0.495, 0.43, 'green'], [0.42, 0.52, 'white'], [0.495, 0.52, 'red']]) bouton(a, b, m);
  o.push(bloc(x - 0.014, x + 0.008, v(0.215), v(0.095), u(0.18), u(0.45), 'black', 0.01)); // affichage
  o.push(cylE(X, x - 0.001, x + 0.008, 0.034, v(0.47), u(0.635), 'yellow', 24), S.lathe([[0.012, 0], [0.012, 0.018], [0.022, 0.022], [0.0225, 0.034], [0.018, 0.039], [0, 0.04]], 'red', { seg: 20, axis: 'x', pos: [0, 0, 0] }));
  { const p = o.pop(); o.push(T(G(p), [x, v(0.47), u(0.635)], [0, PI, 0])); }
  o.push(cylE(X, x - 0.01, x + 0.007, 0.012, v(0.29), u(0.635), 'steel', 14), bloc(x - 0.022, x - 0.008, v(0.29) - 0.003, v(0.29) + 0.018, u(0.635) - 0.004, u(0.635) + 0.004, 'black', 0.001));
  o.push(bloc(x - 0.016, x + 0.008, v(0.445), v(0.245), u(0.82), u(0.965), 'steel', 0.006), cylE(X, x - 0.05, x - 0.01, 0.017, v(0.39), u(0.89), 'steel', 16), T(G(S.box(0.016, 0.028, 0.125, 'steel', { r: 0.005 })), [x - 0.052, v(0.385), u(0.95)], [-0.25, 0, 0])); // sectionneur
  for (const b of [0.585, 0.745]) o.push(bloc(x - 0.05, x + 0.008, v(b + 0.045), v(b - 0.045), u(0.625), u(0.79), 'grey', 0.008), bloc(x - 0.058, x - 0.048, v(b) - 0.016, v(b) + 0.016, u(0.66), u(0.755), 'black', 0.004), bloc(x - 0.004, x + 0.007, v(b + 0.075), v(b + 0.055), u(0.64), u(0.76), 'white', 0.001)); // disjoncteurs
  o.push(bloc(x - 0.055, x + 0.008, v(0.96), v(0.875), u(0.65), u(0.77), 'grey', 0.008), cylE(X, x - 0.07, x - 0.05, 0.026, v(0.918), u(0.71), 'grey', 18));
  o.push(bloc(x - 0.045, x + 0.008, v(0.965), v(0.88), u(0.80), u(0.93), 'grey', 0.008), cylE(X, x - 0.095, x - 0.04, 0.036, v(0.918), u(0.865), 'lightGrey', 22)); // prises
  for (const b of [0.02, 0.98]) for (const a of [0.3, 0.98]) o.push(bloc(x - 0.004, x + 0.03, v(b) - 0.012, v(b) + 0.012, u(a) - 0.014, u(a) + 0.014, 'steel', 0.002)); // loquets, charnières
  // cadre rouge au dos, sur la traverse arrière
  o.push(bloc(x + 0.302, x + 0.32, y0 + 0.02, y0 + h - 0.02, -0.30, 0.30, M.rouge), bloc(x + 0.03, x + 0.32, y0 - 0.028, y0 - 0.002, -0.33, 0.33, M.rouge));
  const ry = -PI / 2, ec = imprime('du-panneau-ecran', 0.115, 0.062, (g, W, H) => { g.fillStyle = '#8fa9b5'; g.fillRect(0, 0, W, H); g.fillStyle = '#e8f1f4'; g.fillRect(W * 0.06, H * 0.12, W * 0.88, H * 0.2); g.fillStyle = '#26363d'; for (let i = 0; i < 3; i++) g.fillRect(W * 0.1, H * (0.44 + i * 0.17), W * (0.7 - i * 0.12), H * 0.07); });
  const plaque = imprime('du-panneau-plaque', 0.10, 0.032, (g, W, H) => { g.fillStyle = '#b3261e'; g.fillRect(0, 0, W, H); g.fillStyle = '#f3efe8'; for (let i = 0; i < 3; i++) g.fillRect(W * 0.08, H * (0.2 + i * 0.24), W * (0.8 - i * 0.18), H * 0.1); });
  return G(fondre(...o), T(G(ec), [x - 0.0148, v(0.155), u(0.285)], [0, ry, 0]), T(G(plaque), [x + 0.0048, v(0.95), u(0.44)], [0, ry, 0]));
}
/** Coffret inox avant droit : porte vers +Z, charnières à gauche, deux loquets, étiquette ; équerres au support. */
export function coffretAvant() {
  const [x0, x1, y0, y1, z0, z1] = [0.356, 0.975, 1.08, 1.67, 0.60, 0.85], IX = inoxBrosse(), o = [];
  o.push(bloc(x0, x1, y0, y1, z0, z1 - 0.03, IX, 0.004), bloc(x0 - 0.004, x1 + 0.004, y0 - 0.004, y1 + 0.004, z1 - 0.026, z1, IX, 0.005), T(new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0 - 0.004, y1 - y0 - 0.004), inoxBrosse(true)), [(x0 + x1) / 2, (y0 + y1) / 2, z1 + 0.0003]), bloc(x0 - 0.02, x1 + 0.02, y1 + 0.004, y1 + 0.008, z0 - 0.005, z1 + 0.025, IX, 0.0015));
  for (const y of [1.20, 1.55]) o.push(cylE('y', y - 0.03, y + 0.03, 0.007, x0 - 0.006, z1 - 0.024, IX, 12), cylE('z', z1 - 0.002, z1 + 0.012, 0.014, x1 - 0.05, y, IX, 18), bloc(x1 - 0.062, x1 - 0.038, y - 0.004, y + 0.004, z1 + 0.010, z1 + 0.017, 'steel', 0.001));
  for (const x of [x0 + 0.12, x0 + 0.22, x0 + 0.32, x0 + 0.42]) o.push(cylE('y', y0 - 0.03, y0 + 0.002, 0.014, x, 0.70, 'black', 12));
  o.push(bloc(x0 + 0.05, x1 - 0.05, y0 + 0.05, y0 + 0.09, z0 - 0.02, z0, M.rouge), bloc(x0 + 0.05, x1 - 0.05, y1 - 0.12, y1 - 0.08, z0 - 0.02, z0, M.rouge));
  // étiquette rouge à flèche blanche, en haut à droite de la porte (U099 ; petit texte illisible sur la photo, montré en traits)
  const fleche = imprime('du-coffret-fleche', 0.15, 0.062, (g, W, H) => { g.fillStyle = '#c3303a'; g.fillRect(0, 0, W, H); g.fillStyle = '#f4f1ec'; g.beginPath(); [[0.12, 0.36], [0.62, 0.36], [0.62, 0.16], [0.92, 0.48], [0.62, 0.80], [0.62, 0.60], [0.12, 0.60]].forEach(([a, c], k) => g[k ? 'lineTo' : 'moveTo'](a * W, c * H)); g.fill(); g.fillRect(W * 0.08, H * 0.08, W * 0.4, H * 0.07); g.fillRect(W * 0.08, H * 0.86, W * 0.62, H * 0.06); });
  return G(fondre(...o), T(G(fleche), [0.86, 1.605, z1 + 0.0008]));
}
/** Roue de secours, debout à côté de la machine comme sur la planche. */
export const roueSecours = () => { const o = roue(true); o.position.set(0.78, 0.546, 2.88); return G(o); };
/** Télécommande ERIS (orange, coins noirs, écran, deux manettes, arrêt d'urgence) sur un tréteau à trois pattes ; écran vers +X. */
export function eris() {
  const or = 'orange', n = 'black', o = [];
  o.push(tole('z', conge([[-0.19, 0.16], [0.19, 0.16], [0.20, 0.52], [-0.20, 0.52]], 0.03, 4), 0, 0.09, or, [rect(-0.135, 0.265, 0.135, 0.46, 0.012)]), bloc(-0.14, 0.14, 0.255, 0.47, -0.04, 0.02, n, 0.004));
  o.push(tole('x', conge([[-0.04, 0.02], [0.15, 0.02], [0.15, 0.08], [0.045, 0.20], [-0.04, 0.20]], 0.015, 3), 0, 0.34, or));
  for (const s of [-1, 1]) {
    o.push(bloc(s * 0.155, s * 0.235, 0.0, 0.115, -0.045, 0.165, n, 0.018), bloc(s * 0.135, s * 0.21, 0.455, 0.53, -0.052, 0.05, n, 0.018));
    o.push(bloc(s * 0.155, s * 0.215, 0.115, 0.122, 0.03, 0.115, 'steel', 0.004), S.lathe([[0.03, 0.122], [0.025, 0.135], [0.012, 0.15], [0.011, 0.17]], n, { seg: 14, pos: [s * 0.185, 0, 0.075] }));
    o.push(T(G(S.box(0.036, 0.125, 0.042, n, { r: 0.012 })), [s * 0.185, 0.225, 0.072], [-0.12, 0, s * 0.1]), T(G(S.box(0.044, 0.04, 0.05, n, { r: 0.01 })), [s * 0.193, 0.292, 0.066], [-0.12, 0, s * 0.1]));
    [['red', -0.009], ['green', 0.009]].forEach(([m, d]) => o.push(cylE('z', 0.088, 0.096, 0.006, s * 0.193 + d, 0.297, m, 10)));
    o.push(tuyau([[s * 0.225, 0.05, -0.04], [s * 0.30, 0.07, -0.06], [s * 0.31, 0.26, -0.02], [s * 0.27, 0.46, -0.05], [s * 0.19, 0.495, -0.03]], 0.0095, n, { rc: 0.04, radial: 10 }));
  }
  const au = S.lathe([[0.010, 0], [0.010, 0.012], [0.019, 0.016], [0.019, 0.026], [0, 0.03]], 'red', { seg: 18 }); o.push(T(G(au), [-0.03, 0.125, 0.112], [0.82, 0, 0]));
  const ecr = T(G(imprime('eris-ecran', 0.255, 0.185, (g, W, H) => { const d = g.createLinearGradient(0, 0, 0, H); d.addColorStop(0, '#d8ebee'); d.addColorStop(1, '#b4d2d8'); g.fillStyle = d; g.fillRect(0, 0, W, H); })), [0, 0.3625, 0.0215]);
  const bande = T(G(imprime('eris-bande', 0.12, 0.024, (g, W, H) => { g.fillStyle = '#f0cf1d'; g.fillRect(0, 0, W, H); g.fillStyle = '#1b1b1b'; g.beginPath(); g.arc(W * 0.2, H / 2, H * 0.3, 0, 7); g.fill(); g.fillRect(W * 0.8, H * 0.2, W * 0.08, H * 0.6); })), [0.02, 0.222, 0.0465]);
  const H = 0.80, tete = T(G(fondre(...o), ecr, bande), [0, H + 0.02, -0.02], [-0.42, 0, 0]);
  const pied = [bloc(-0.24, 0.24, H - 0.022, H - 0.004, -0.10, 0.17, 'steel', 0.004)]; // plateau, trois pattes écartées, traverse et jambe de force (planche P010)
  for (const s of [-1, 1]) pied.push(S.rod([s * 0.20, H - 0.015, 0.14], [s * 0.29, 0.012, 0.36], 0.0155, 'steel', 12), S.rod([s * 0.292, 0.03, 0.364], [s * 0.296, 0, 0.373], 0.021, 'rubber', 12));
  pied.push(S.rod([0, H - 0.015, -0.08], [0, 0.012, -0.36], 0.0155, 'steel', 12), S.rod([0, 0.03, -0.354], [0, 0, -0.364], 0.021, 'rubber', 12), S.rod([-0.25, 0.36, 0.262], [0.25, 0.36, 0.262], 0.009, 'steel', 10), S.rod([0, H - 0.06, -0.09], [0, 0.36, 0.262], 0.011, 'steel', 10), S.nut(0.022, 0.014, 'steel', { pos: [0, 0.372, 0.262] }));
  return T(G(tete, fondre(...pied)), [2.06, 0, 2.69], [0, PI / 2, 0]);
}
/** Câbles du boîtier P374 : du connecteur, le long du flanc de la cabine, puis par-dessous son arête vers l'intérieur (trajet supposé). */
export function cablesP374() {
  const o = [], tube = (p, r, seg) => S.tube(p, r, 'black', { seg, radial: 6 });
  o.push(tube([[-0.29, 1.42, -0.62], [-0.289, 1.39, -0.626], [-0.286, 1.34, -0.629], [-0.285, 1.22, -0.629], [-0.285, 1.13, -0.628], [-0.286, 1.095, -0.612], [-0.288, 1.105, -0.588], [-0.29, 1.18, -0.58], [-0.33, 1.28, -0.575]], 0.0045, 44));
  o.push(tube([[-0.41, 1.42, -0.62], [-0.408, 1.385, -0.624], [-0.40, 1.32, -0.62], [-0.385, 1.27, -0.605], [-0.36, 1.26, -0.585], [-0.33, 1.28, -0.575]], 0.0045, 30));
  for (const y of [1.32, 1.19]) o.push(S.box(0.026, 0.012, 0.012, 'black', { r: 0.002, pos: [-0.281, y, -0.628] }), S.bolt(0.0048, 0.01, 'zinc', { axis: '-z', pos: [-0.273, y, -0.634] }));
  return fondre(...o);
}
/** Câble de la sonde du petit réservoir avant gauche (P218) : du connecteur, le long du flanc du châssis derrière la roue, vers le tableau de manomètres. */
export function cableP218() {
  const o = [S.tube([[0.955, 0.412, -0.812], [0.985, 0.412, -0.80], [1.02, 0.425, -0.73], [1.035, 0.46, -0.61], [1.04, 0.52, -0.535], [1.04, 0.62, -0.519], [1.04, 0.80, -0.519], [1.02, 0.92, -0.519], [0.965, 1.02, -0.505], [0.90, 1.075, -0.46], [0.84, 1.09, -0.40]], 0.0035, 'black', { seg: 60, radial: 6 })];
  for (const [y, x] of [[0.60, 1.04], [0.80, 1.04]]) o.push(S.box(0.026, 0.010, 0.011, 'black', { r: 0.002, pos: [x + 0.006, y, -0.5185] }), S.bolt(0.0048, 0.01, 'zinc', { axis: '-z', pos: [x + 0.013, y, -0.523] }));
  return fondre(...o);
}
/** Câble CAN de 50 pi (15,2 m) : Ø 14 mm, sept tours lovés au sol, un bout au pupitre, connecteur rond à l'autre. */
export function cableCan() {
  const r = 0.007, c = [3.1, 2.64], R0 = 0.34, pts = [], n = 6.6 * 24;
  for (let i = 0; i <= n; i++) { const a = PI + (i / 24) * 2 * PI, k = Math.floor(i / 24) % 2, q = R0 - 0.022 * ((i / 24) % 3) + 0.006 * Math.sin(a * 3.1), y = r + 0.0008 + 0.0135 * Math.min(4, i / 34) + 0.002 * k; pts.push([c[0] + q * Math.cos(a), y, c[1] + q * Math.sin(a)]); }
  const debut = [[1.985, 0.85, 2.60], [1.95, 0.74, 2.57], [2.02, 0.42, 2.50], [2.22, 0.08, 2.46], [2.42, 0.009, 2.52], [2.62, 0.009, 2.56]], f = pts.at(-1);
  const q = [...debut, ...pts, [f[0] - 0.12, 0.03, f[2] - 0.10], [f[0] - 0.24, 0.0135, f[2] - 0.12]];
  const b = q.at(-1), a = q.at(-2), d = V(b).sub(V(a)).normalize(), fin = V(b).addScaledVector(d, 0.05).toArray();
  return G(S.tube(q, r, 'black', { seg: 330, radial: 6 }), S.rod(b, fin, 0.0125, 'steel', 14), S.rod(debut[0], [2.0, 0.90, 2.61], 0.012, 'steel', 14));
}

