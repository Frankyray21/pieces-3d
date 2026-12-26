// Repère 6 de P001 : moteur électrique 125 HP, 1800 tr/min, 575 V (plan, bulle 46), cloche, pompe principale à cylindrée
// variable (44/45), clapet et départs de pression (56), pompe de rotation en circuit fermé (47) et son gavage (67).
import { S, G, T, C, THREE, fondre, bloc, tx, tz, tourne, conge, rr, texte, imprime, P } from '../commun.js';
import { PRISES, SOL } from './prises.js';
import { bossages, vis, ecrou } from './formes.js';

const X = 0.92, Y = 1.34;
const disc = (R, z0, z1, m, seg = 40) => T(S.cyl(R, z1 - z0, m, { axis: 'z', seg }), [X, Y, (z0 + z1) / 2]);
const cercle = (n, R, z, ph = 0) => Array.from({ length: n }, (_, i) => { const a = ph + (i / n) * 2 * Math.PI; return [X + R * Math.cos(a), Y + R * Math.sin(a), z]; });

function moteur() {
  const g = G(), R = 0.225, H = 0.258, n = 44, ail = [];
  // Carcasse à ailettes, d'un seul profil.
  for (let i = 0; i < n; i++) { const a = (i / n) * 2 * Math.PI, d = 0.022; for (const [r, k] of [[R, -2.6], [H, -0.9], [H, 0.9], [R, 2.6]]) ail.push([X + r * Math.cos(a + k * d), Y + r * Math.sin(a + k * d)]); }
  g.add(tz(ail, 0.565, C.bleuMoteur, { z: -0.3825 }));
  // Flasque avant, capot de ventilateur à grille perforée (côté gauche).
  g.add(tourne([[0.05, -0.02], [0.2, -0.02], [0.262, -0.045], [0.272, -0.06], [0.272, -0.1], [0.2, -0.105]].reverse(), C.bleuMoteur, 'z', [X, Y, 0], 44));
  g.add(tourne([[0.2, -0.66], [0.278, -0.66], [0.284, -0.675], [0.284, -0.87], [0.268, -0.905], [0.225, -0.925], [0.225, -0.92], [0.1, -0.92]].reverse(), C.bleuMoteur, 'z', [X, Y, 0], 48));
  // Mailles de la grille : trous sombres sur la tôle bleue, un seul maillage plat.
  const pts = []; for (let i = -12; i <= 12; i++) for (let j = -11; j <= 11; j++) { const u = (i + (j % 2 ? 0.5 : 0)) * 0.0205, v = j * 0.0178; if (Math.hypot(u, v) < 0.205) pts.push([u, v]); }
  g.add(disc(0.225, -0.926, -0.92, C.bleuMoteur, 44));
  const tr = new THREE.CircleGeometry(0.0076, 5); g.add(T(fondre(...pts.map(([u, v]) => { const m = S.box(0.001, 0.001, 0.001, 'black'); m.geometry = tr; m.position.set(u, v, 0); return m; })), [X, Y, -0.9266], [0, Math.PI, 0]));
  g.add(vis(cercle(8, 0.281, -0.7).map((p) => p).filter((p) => p[1] > Y - 0.2), 0.006, { axis: '-z' }));
  // Pattes, glissières, boulons.
  const pattes = [-0.2, -0.55].flatMap((z) => [-1, 1].flatMap((s) => [bloc(X + s * 0.13, X + s * 0.27, SOL + 0.05, SOL + 0.078, z - 0.05, z + 0.05, C.bleuMoteur, 0.004),
    tz([[X + s * 0.15, SOL + 0.075], [X + s * 0.25, SOL + 0.075], [X + s * 0.215, Y - 0.1], [X + s * 0.15, Y - 0.17]], 0.024, C.bleuMoteur, { z: z - 0.03 }), tz([[X + s * 0.15, SOL + 0.075], [X + s * 0.25, SOL + 0.075], [X + s * 0.215, Y - 0.1], [X + s * 0.15, Y - 0.17]], 0.024, C.bleuMoteur, { z: z + 0.03 })]));
  g.add(fondre(...pattes));
  g.add(fondre(...[-1, 1].flatMap((s) => [bloc(X + s * 0.15, X + s * 0.25, SOL + 0.042, SOL + 0.05, -0.72, -0.05, C.grisFonce), bloc(X + s * 0.17, X + s * 0.23, SOL, SOL + 0.042, -0.72, -0.05, C.grisFonce)]), vis([-0.2, -0.55].flatMap((z) => [-1, 1].map((s) => [X + s * 0.24, SOL + 0.078, z])), 0.018)));
  // Boîte à bornes sur le dessus (note de la liste), couvercle vissé, presse-étoupe du câble de l'armoire.
  g.add(fondre(bloc(X - 0.11, X + 0.11, Y + 0.225, Y + 0.375, -0.5, -0.24, C.bleuMoteur, 0.012), bloc(X - 0.118, X + 0.118, Y + 0.375, Y + 0.387, -0.508, -0.232, C.bleuMoteur, 0.008)),
    vis([[-0.1, -0.49], [0.1, -0.49], [-0.1, -0.25], [0.1, -0.25]].map(([a, z]) => [X + a, Y + 0.387, z]), 0.008), T(ecrou(0.06, 0.03, 'plastic', { axis: 'z' }), [X + 0.05, Y + 0.3, -0.515]));
  // Anneau de levage et plaque signalétique (valeurs du plan).
  g.add(G(S.torus(0.026, 0.008, 'zinc', { axis: 'z', pos: [X, Y + 0.31, -0.14] }), S.cyl(0.016, 0.03, 'zinc', { pos: [X, Y + 0.268, -0.14], seg: 14 })));
  g.add(T(imprime('moteur125', 0.13, 0.085, (c, W, h) => {
    c.strokeStyle = '#222'; c.lineWidth = 3; c.strokeRect(6, 6, W - 12, h - 12); c.fillStyle = '#16181b'; c.textAlign = 'left'; c.font = `700 ${h * 0.15}px Arial`;
    ['MOTEUR ÉLECTRIQUE', '125 HP   1800 RPM', '575 VAC   3 PH   60 HZ'].forEach((t, i) => c.fillText(t, W * 0.08, h * (0.3 + i * 0.24), W * 0.84));
  }, { fond: '#c9cccd' }), [X + 0.2592, Y + 0.02, -0.375], [0, Math.PI / 2, 0]));
  return g;
}
function pompes() {
  const g = G(), q = PRISES.pompe45, r = PRISES.pompe47, F = 'blackCast';
  // Cloche d'accouplement en aluminium coulé, fenêtres sombres, boulons.
  g.add(tourne([[0.05, -0.022], [0.235, -0.022], [0.235, 0.0], [0.2, 0.006], [0.165, 0.1], [0.165, 0.118], [0.12, 0.12]], 'castAlu', 'z', [X, Y, 0], 48));
  g.add(vis(cercle(8, 0.217, 0.002, 0.39), 0.014, { axis: 'z' }), vis(cercle(4, 0.143, 0.119, 0.785), 0.014, { axis: 'z' }));
  g.add(fondre(...[0.4, 2.74].map((a) => { const o = S.box(0.075, 0.004, 0.06, 'black', { r: 0.001 }); return T(o, [X + 0.184 * Math.cos(a), Y + 0.184 * Math.sin(a), 0.052], [0, 0, a - Math.PI / 2]); })));
  // Pompe principale : bride, carter, couvercle arrière, commande sur le dessus.
  const carre = (w, h, rr0, z0, z1, m = F, dx = 0, dy = 0) => tz(rr(w, h, rr0, 5, X + dx, Y + dy), z1 - z0, m, { z: (z0 + z1) / 2, bevel: 0.004 });
  g.add(fondre(carre(0.25, 0.25, 0.09, 0.124, 0.146), carre(0.21, 0.225, 0.085, 0.15, 0.36), carre(0.23, 0.21, 0.03, 0.364, 0.43),
    bloc(X - 0.06, X + 0.07, Y + 0.09, Y + 0.115, 0.16, 0.42, F, 0.006), bloc(X - 0.12, X - 0.09, Y + 0.03, Y + 0.1, 0.17, 0.25, F, 0.008), bloc(X + 0.07, X + 0.12, Y + 0.04, Y + 0.125, 0.16, 0.24, F, 0.006),
    S.cyl(0.055, 0.03, F, { axis: 'x', pos: [X + 0.112, Y, 0.34], seg: 28 }), bloc(X + 0.105, X + 0.127, Y - 0.075, Y + 0.075, 0.3, 0.38, F, 0.012)),
    vis([[-0.06, -0.028], [0.06, -0.028], [-0.06, 0.028], [0.06, 0.028]].map(([a, b]) => [X + 0.127, Y + a, 0.34 + b]), 0.012, { axis: 'x' }),
    vis([[-0.095, -0.085], [0.095, -0.085], [-0.095, 0.085], [0.095, 0.085]].map(([a, b]) => [X + a, Y + b, 0.43]), 0.012, { axis: 'z' }));
  // Bloc du clapet 56 : un départ vers le filtre 48, deux vers P2 (banc 16, bloc 6).
  g.add(fondre(bloc(X - 0.075, X + 0.075, Y + 0.115, Y + 0.19, 0.225, 0.36, C.noir, 0.003)), vis([[-0.055, 0.24], [0.055, 0.24], [-0.055, 0.345], [0.055, 0.345]].map(([a, z]) => [X + a, Y + 0.19, z]), 0.01),
    T(ecrou(0.034, 0.012, 'zinc'), [X, Y + 0.196, 0.292]));
  // Pompe de rotation 47 : bride, carter à deux flasques, bloc de commande à deux bobines (S18, S19), pompe de gavage.
  g.add(fondre(carre(0.2, 0.2, 0.07, 0.436, 0.456), carre(0.185, 0.2, 0.07, 0.46, 0.64), carre(0.205, 0.2, 0.03, 0.644, 0.7), carre(0.13, 0.13, 0.05, 0.704, 0.82),
    bloc(X - 0.115, X - 0.08, Y - 0.085, Y + 0.13, 0.49, 0.64, F, 0.008), S.cyl(0.045, 0.02, F, { pos: [0.92, 1.265, 0.77], seg: 24 })),
    fondre(bloc(X - 0.05, X + 0.05, Y + 0.1, Y + 0.145, 0.49, 0.62, C.noir, 0.003), ...[-1, 1].map((s) => T(S.cyl(0.02, 0.055, 'plastic', { axis: 'x', seg: 18 }), [X + s * 0.078, Y + 0.123, 0.555]))), ...[-1, 1].map((s) => T(S.box(0.022, 0.026, 0.028, 'lightGrey', { r: 0.002 }), [X + s * 0.085, Y + 0.153, 0.555])),
    vis([[-0.085, -0.08], [0.085, -0.08], [-0.085, 0.08], [0.085, 0.08]].map(([a, b]) => [X + a, Y + b, 0.7]), 0.012, { axis: 'z' }));
  // Filtre de gavage vissé au flanc (bulle 67).
  g.add(fondre(...bossages([q.filtre, q.p2banc, q.p2pattes, r.a, r.b, r.drain, q.drain, q.ls], F, 0.035)), ...bossages([r.gavage], F, 0.03, 1.35));
  g.add(T(S.cyl(0.048, 0.01, 'zinc', { axis: 'x', seg: 28 }), [1.045, 1.34, 0.34]));
  return g;
}
export const moteurPompes = () => G(moteur(), pompes());
