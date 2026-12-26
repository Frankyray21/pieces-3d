// Boyaux de la vue d'ensemble : pendus à deux crochets de tige ronde (P01, à droite), ils tombent au pied de la paroi et se
// suivent au sol jusque devant la console, vers la foreuse. Un seul relevé, partagé par les boyaux et par le sol qui les reçoit.
// Mètres ; paroi z = 0, sol y = 0. Rayons de courbure gardés au-dessus de 0,2 m (2 po) et de 0,17 m (1 po).
import { S, THREE, V, M } from './outils.js';

/** Crochets : dessus de la tige où portent les boyaux, portée, fil du treillis où ils sont pris. */
export const CROCHETS = [{ x: 0.62, y: 1.5, l: 0.13, fil: 1.7 }, { x: 1.85, y: 1.55, l: 0.2, fil: 1.8 }];
const Z = 0.084;                                          // axe d'un boyau de 2 po contre le treillis
const RJ = 0.112 / 2;                                     // demi-écart des bouts dans un raccord de 2 po
const DS = 0.02;

/** Courbe lisse par les points, relevée tous les 2 cm depuis le raccord et coupée à la longueur du boyau. */
function trace(points, longueur) {
  let p = new THREE.CatmullRomCurve3(points.map(V), false, 'centripetal').getSpacedPoints(Math.round(longueur / DS) * 2);
  for (let t = 0; t < 40; t++) p = p.map((v, i) => (i < 5 || i > p.length - 3 ? v : p[i - 1].clone().add(p[i + 1]).multiplyScalar(0.25).addScaledVector(v, 0.5)));
  const c = new THREE.CatmullRomCurve3(p, false, 'centripetal'); c.arcLengthDivisions = p.length * 4;
  const n = Math.round(longueur / DS), L = c.getLength();
  if (L < longueur - 0.01) throw new Error(`Tracé trop court : ${L.toFixed(2)} m pour ${longueur} m`);
  return Array.from({ length: n + 1 }, (_, i) => c.getPointAt(Math.min(1, (i * longueur) / n / L)));
}
/** Brin au sol : poutre pesante posée sur la boue et par-dessus les boyaux déjà là. yBout : axe du raccord du bout libre. */
function poser(p, r, dessous, k, yBout) {
  const n = p.length - 1, sol = p.map((v) => v.y < r + 0.03), bas = p.map((v) => {
    let b = r;
    for (const [q, R] of dessous) for (const w of q) { const d = Math.hypot(v.x - w.x, v.z - w.z); if (d < r + R && w.y < 0.3) b = Math.max(b, w.y + Math.sqrt((r + R) ** 2 - d * d) + 0.001); }
    return b;
  });
  const m = Math.round((0.075 * k + 0.02) / DS), fin = sol[n] ? n - m : n, y = p.map((v, i) => (i <= m ? 0.0492 * k : sol[n] && i >= fin ? yBout : sol[i] ? bas[i] : v.y));
  for (let t = 0; t < 1200; t++) for (let i = Math.max(2, m + 1); i < Math.min(n - 1, fin); i++) if (sol[i]) y[i] = Math.max(bas[i], 0.4 * y[i] + 0.6 * ((4 * (y[i - 1] + y[i + 1]) - y[i - 2] - y[i + 2]) / 6 - 0.0000022));
  p.forEach((v, i) => { if (sol[i]) v.y = y[i]; });
  return p;
}

let LIGNES = null;
/** Lignes { G, D, c, a } : points de l'axe du raccord vers chacun des deux bouts libres ; milieu et cap (rad, 0 = +X) du raccord. */
export function lignes({ jaune, hp, tresse, eau }) {
  if (LIGNES) return LIGNES;
  const [h1, h2] = CROCHETS, deja = [];
  const ligne = (c, a, k, G, D) => {
    const ax = V([Math.cos(a), 0, Math.sin(a)]), O = V([c[0], 0.0492 * k, c[1]]);
    const fait = [[G, -1], [D, 1]].map(([q, s]) => {
      const p0 = O.clone().addScaledVector(ax, s * RJ * k), l = poser(trace([p0, p0.clone().addScaledVector(ax, s * 0.09 * k), p0.clone().addScaledVector(ax, s * 0.2 * k).setY(q.r), ...q.par.map((v) => (v.length === 2 ? [v[0], q.r, v[1]] : v))], q.L), q.r, deja, k, 0.0492 * k);
      return [l, q.r];
    });
    deja.push(...fait);
    return { c, a, G: fait[0][0], D: fait[1][0] };
  };
  const arche = (h, r, z, l = 0.24) => [[h.x - l, h.y - 0.17 + r, z], [h.x - l / 2, h.y - 0.045 + r, z], [h.x, h.y + r, z], [h.x + l / 2, h.y - 0.045 + r, z], [h.x + l, h.y - 0.17 + r, z]];
  // Haute pression : boyau tressé venu de la droite, puis 4 m au pied de la paroi, vers la gauche.
  const HP = ligne([2.16, 0.64], Math.PI + 0.06, 1, { r: tresse, L: 1.5, par: [[2.8, 0.67], [3.24, 0.84], [3.64, 0.93], [4.1, 0.96]] },
    { r: hp, L: 4, par: [[1.55, 0.53], [1.05, 0.47], [0.45, 0.53], [-0.15, 0.53], [-0.62, 0.66], [-0.96, 0.98], [-1.2, 1.4], [-1.56, 1.8], [-2.1, 2.05]] });
  // Basse pression, jaune : bout libre pendu à droite, feston entre les deux crochets, chute le long de la paroi, raccord au sol.
  const BP = ligne([-0.2, 0.27], Math.PI - 0.1, 1, { r: jaune, L: 4, par: [[0.13, jaune + 0.012, 0.22], [0.27, 0.13, 0.17], [0.345, 0.35, 0.12], [0.36, 0.7, Z + 0.008], [0.355, 1.05, Z], ...arche(h1, jaune, Z), [0.98, 1.27, Z], [1.23, 1.19, Z + 0.004], [1.49, 1.29, Z], ...arche(h2, jaune, Z), [2.14, 1.2, Z], [2.15, 0.9, Z], [2.15, 0.5, Z]] },
    { r: jaune, L: 4, par: [[-0.62, 0.33], [-1.02, 0.56], [-1.3, 0.93], [-1.5, 1.34], [-1.84, 1.68], [-2.3, 1.86], [-2.74, 2.06], [-3.1, 2.3], [-3.6, 2.6]] });
  // Eau : une boucle au second crochet, chute, raccord au sol, puis entre le jaune et la paroi.
  const z0 = Z + jaune + eau + 0.002, z1 = z0 + 2 * eau + 0.002;
  const EAU = ligne([1.44, 0.24], Math.PI + 0.1, 0.6, { r: eau, L: 4, par: [[1.57, eau + 0.01, 0.215], [1.625, 0.11, 0.19], [1.64, 0.3, 0.165], [1.62, 0.7, z0], [1.6, 1.1, z0], ...arche(h2, eau, z0, 0.21), [2.115, 1.12, z0], [2.09, 0.9, z0 + 0.006], [1.97, 0.76, z0 + 0.016], [1.8, 0.75, z0 + 0.03], [1.68, 0.87, z1], [1.635, 1.1, z1], ...arche({ x: h2.x + 0.012, y: h2.y }, eau, z1, 0.19), [2.08, 1.16, z1 + 0.01], [2.085, 0.9, z1 + 0.012], [2.085, 0.5, z1 + 0.012]] },
    { r: eau, L: 4, par: [[0.95, 0.33], [0.45, 0.35], [0.02, 0.4], [-0.38, 0.41], [-0.66, 0.3], [-0.96, 0.24], [-1.22, 0.46], [-1.38, 0.82], [-1.72, 1.04], [-2.14, 1.02], [-2.7, 0.94], [-3.2, 0.9]] });
  return (LIGNES = { jaune: BP, hp: HP, eau: EAU });
}

/** Crochet de tige ronde Ø 16 mm : pris au fil du treillis, il descend à la paroi, passe sous les boyaux et relève son bout (P01). */
export function crochetBoyau({ x, y, l, fil }) {
  const r = 0.008, z = 0.016, bas = y - r, h = fil - bas;
  const p = [[0.014, h - 0.03, -0.024], [0.01, h + 0.005, -0.014], [0.007, h + 0.0145, -0.002], [0.004, h + 0.004, z - 0.003], [0, h - 0.05, z], [0, 0.05, z], [0, 0.012, z + 0.01], [0, 0, z + 0.036], [0, -0.001, z + l * 0.55], [0, 0.001, z + l], [0, 0.018, z + l + 0.028], [0, 0.07, z + l + 0.042]].map(([a, b, c]) => [x + a, bas + b, c]);
  return S.tube(p, r, M('boulonNoir'), { seg: 100, radial: 12, ends: 'none' });
}
