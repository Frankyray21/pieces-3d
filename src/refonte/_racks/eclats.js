// Éclats de roc sauté pour les cartes de relief des parois (rack-tiges-dd, plancher-dd). Différence de deux enveloppes de
// paraboloïdes de même courbure : elle s'annule partout, il reste des pans exactement plans, à crêtes et à creux francs,
// sans dômes ni écailles. Périodique sur la tuile.
const T = new Map();
const h = (a, b) => { const v = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return v - Math.floor(v); };
const mod = (a, n) => ((a % n) + n) % n;
function enveloppe(x, y, n, g, pente, o) {
  let t = T.get(n * 1000 + g);
  if (!t) T.set(n * 1000 + g, (t = Float32Array.from({ length: n * n * 6 }, (_, i) => h((i % 6) * 7.31 + 6 * g + 0.37, ((i / 6) | 0) * 1.618 + 0.11))));
  const i = Math.floor(x), j = Math.floor(y);
  let m = 9, m2 = 9;
  for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
    const k = (mod(j + q, n) * n + mod(i + p, n)) * 6, a = x - (i + p + 0.05 + 0.9 * t[k]), b = y - (j + q + 0.05 + 0.9 * t[k + 1]);
    const z = 0.35 * t[k + 2] + 2 * pente * ((t[k + 3] - 0.5) * a + (t[k + 4] - 0.5) * b) + 0.75 * (a * a + b * b);
    if (z < m) { m2 = m; m = z; o.ton = t[k + 5]; } else if (z < m2) m2 = z;
  }
  o.bord = m2 - m;
  return -m;
}
const A = {}, B = {};
/** Hauteur (en largeurs de case) au point (u, v), n × n cases. o.arete : 1 sur une crête ; o.ton : 0 à 1, propre au pan. */
export function eclats(u, v, n, g, pente, o) {
  const x = u * n, y = v * n, z = enveloppe(x, y, n, 2 * g, pente, A) - enveloppe(x + 0.37, y + 0.61, n, 2 * g + 1, pente, B);
  o.arete = Math.max(0, 1 - B.bord / 0.05); o.ton = (A.ton + B.ton) / 2;
  return z;
}
