// Tête de rotation de l'unité 2500 (photos 1 et 12), à la place du carter du dessin F18 : gros réducteur à trois lobes, aussi large que le mât,
// en deux demi-carters, un gros boulon debout dans chaque creux, tambour rond dessous, col rouge et platine carrée autour du pivot.
// Repère du mât (F18) ; semelle, axe de forage, orifices des moteurs et dessous de la tête restent ceux du dessin. Cotes des lobes : photo 12.
import { S, G, T, PI, arc, ty, bloc, vis, tourne, versAxe, soud, fondre, M } from '../cubex-mri-5200/outils.js';

const X = 0.522, CU = [1, -1], O = [0.5, 0];
const joindre = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };
/** Distance au bord du carter vu de dessus : lobe de la broche, lobe de chaque moteur, col vers la semelle, creux arrondis entre eux. */
function champ(x, z) {
  const a = Math.abs(z), broche = Math.hypot(x - X, z) - 0.206, moteur = Math.hypot(x - 0.503, a - 0.213) - 0.112, col = Math.max(a - 0.2, 0.334 - x, x - 0.5);
  return joindre(joindre(broche, moteur, 0.045), col, 0.05);
}
/** Contour en retrait de e, n points, dans le sens attendu par ty (de l'arrière vers +Z puis l'avant). */
function contour(e, n = 132) {
  return Array.from({ length: n }, (_, i) => {
    const t = PI - (i / n) * 2 * PI, c = Math.cos(t), s = Math.sin(t); let a = 0, b = 0.5;
    for (let k = 0; k < 26; k++) { const m = (a + b) / 2; if (champ(O[0] + c * m, s * m) + e < 0) a = m; else b = m; }
    return [O[0] + c * a, s * a];
  });
}
const rayon = (t) => { const c = Math.cos(t), s = Math.sin(t); let a = 0, b = 0.5; for (let k = 0; k < 26; k++) { const m = (a + b) / 2; if (champ(O[0] + c * m, s * m) < 0) a = m; else b = m; } return a; };
/** Creux entre la broche et les moteurs : là où le bord est le plus près du centre, devant puis derrière. */
function creux() {
  const l = [], N = 720, r = Array.from({ length: N }, (_, i) => rayon((i / N) * 2 * PI));
  for (let i = 0; i < N; i++) if (r[i] < r[(i + 1) % N] && r[i] <= r[(i + N - 1) % N]) { const t = (i / N) * 2 * PI; if (Math.cos(t) > -0.75) l.push([t, r[i]]); }
  return l;
}

/** Carter du réducteur : remplace la pièce 3 de F18. */
export function carterLobes() {
  const m = 'red', n = 'blackCast', g = G(), tour = (p, q) => tourne(p, q, 'y', [X, 0, 0], 64);
  // deux demi-carters et leur joint sombre, en retrait ; couvercle boulonné sur le pourtour
  g.add(ty(contour(0), 0.112, m, { y: 1.578, bevel: 0.006 }), ty(contour(0.005), 0.008, n, { y: 1.6365 }), ty(contour(0), 0.114, m, { y: 1.696, bevel: 0.006 }), ty(contour(0.02), 0.011, m, { y: 1.758, bevel: 0.0025 }));
  g.add(vis(Array.from({ length: 15 }, (_, i) => { const t = (-140 + i * 20) * PI / 180, r = rayon(t) - 0.036; return [O[0] + r * Math.cos(t), 1.7635, r * Math.sin(t)]; }), 0.0127, { m: M.boulon }));
  // gros boulon debout dans chaque creux, entre deux bossages venus de fonderie
  for (const [t, r] of creux()) {
    const p = [O[0] + (r + 0.008) * Math.cos(t), (r + 0.008) * Math.sin(t)];
    for (const [y, h] of [[1.603, 0.062], [1.67, 0.062]]) g.add(T(S.cyl(0.026, h, m, { seg: 26 }), [p[0], y, p[1]]));
    g.add(vis([[p[0], 1.701, p[1]]], 0.0254, { m: M.boulon }), T(S.nut(0.038, 0.022, M.boulon), [p[0], 1.561, p[1]]));
  }
  // tambour du mandrin : presque aussi large que le lobe, gorge, joint noir dessous, deux bouchons
  g.add(tour([[0, 1.448], [0.178, 1.448], [0.188, 1.456], [0.188, 1.494], [0.184, 1.497], [0.184, 1.504], [0.188, 1.507], [0.188, 1.526], [0, 1.526]], m), tour([[0, 1.4385], [0.166, 1.4385], [0.17, 1.4425], [0.17, 1.449], [0, 1.449]], n));
  for (const a of [38, -64]) { const c = Math.cos((a * PI) / 180), s = Math.sin((a * PI) / 180), o = G(T(S.cyl(0.017, 0.006, m, { seg: 22 }), [0, 0.002, 0]), T(S.nut(0.024, 0.012, 'zinc'), [0, 0.01, 0])); versAxe([X + 0.188 * c, 1.476, 0.188 * s], [c, 0, s]).decompose(o.position, o.quaternion, o.scale); g.add(o); }
  // semelle du dessin, nervures
  g.add(bloc(0.3118, 0.3375, 1.5, 1.775, -0.212, 0.212, m, 0.003), ...CU.flatMap((s) => [ty([[0.336, s * 0.13], [0.336, s * 0.195], [0.375, s * 0.13]], 0.012, m, { y: 1.51 }), ty([[0.336, s * 0.13], [0.336, s * 0.195], [0.375, s * 0.13]], 0.012, m, { y: 1.768 }), soud([[0.338, 1.52, s * 0.2], [0.338, 1.755, s * 0.2]], 0.008)]));
  // col rouge du pivot, platine carrée à quatre boulons où entre le boyau d'air
  g.add(tour([[0, 1.762], [0.118, 1.762], [0.118, 1.779], [0.112, 1.785], [0.1, 1.788], [0.1, 1.926], [0.094, 1.934], [0, 1.934]], m), T(S.box(0.196, 0.022, 0.176, m, { r: 0.012 }), [X, 1.946, 0]), vis(CU.flatMap((a) => CU.map((b) => [X + a * 0.078, 1.957, b * 0.068])), 0.0143, { m: M.boulon }), vis(arc(X, 0, 0.109, 22, 337, 7).map(([x, z]) => [x, 1.779, z]), 0.0095, { m: M.boulon, rondelle: false }));
  return fondre(g);
}
/** Pose le carter à lobes dans la tête d'un mât déjà construit (F14) ; moteurs gris-blanc de poussière collée (photo 1). */
export function teteLobes(f18, repeindre, pale) {
  const l = []; f18.traverse((o) => { if (['3', '4', '6'].includes(o.userData.partRef)) l.push(o); });
  for (const o of l) {
    if (o.userData.partRef === '3') { o.clear(); o.add(...carterLobes().children); }
    if (o.userData.partRef === '4') repeindre(o, { blackCast: pale });
  }
}
