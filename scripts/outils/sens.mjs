// Sens des faces, par le calcul : chaque maillage est découpé en morceaux d'un seul tenant (sommets confondus soudés), et le
// volume signé d'un morceau fermé dit de quel côté regardent ses faces. Volume négatif : le morceau est à l'envers.
// Une cavité intérieure (peau du dedans d'un corps creux) sort aussi : elle ne se voit pas, à écarter de l'œil.

/** Morceaux fermés à l'envers d'une géométrie : [{ aire, volume, triangles, min, max }], du plus grand au plus petit. */
export function morceauxAlEnvers(geo, { bord = 0.02 } = {}) {
  const P = geo.attributes.position, I = geo.index, n = I ? I.count : P.count;
  if (!n || n % 3) return [];
  const cle = new Map(), id = new Int32Array(P.count), Q = 2e6; // soudure à 0,5 micron
  for (let i = 0; i < P.count; i++) {
    const k = `${Math.round(P.getX(i) * Q)},${Math.round(P.getY(i) * Q)},${Math.round(P.getZ(i) * Q)}`;
    let j = cle.get(k); if (j === undefined) cle.set(k, (j = cle.size)); id[i] = j;
  }
  const pere = Int32Array.from({ length: cle.size }, (_, i) => i);
  const tete = (i) => { while (pere[i] !== i) i = pere[i] = pere[pere[i]]; return i; };
  const T = [];
  for (let t = 0; t < n; t += 3) {
    const s = [0, 1, 2].map((q) => (I ? I.getX(t + q) : t + q)), [a, b, c] = s.map((x) => id[x]);
    if (a === b || b === c || a === c) continue;
    T.push(s[0], s[1], s[2]); pere[tete(a)] = tete(b); pere[tete(b)] = tete(c);
  }
  const M = new Map(), N = cle.size;
  const morceau = (i) => { const r = tete(id[i]); let m = M.get(r); if (!m) M.set(r, (m = { aire: 0, volume: 0, triangles: 0, o: [P.getX(i), P.getY(i), P.getZ(i)], min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9], bords: new Map() })); return m; };
  for (let t = 0; t < T.length; t += 3) {
    const m = morceau(T[t]), v = [0, 1, 2].map((q) => [P.getX(T[t + q]) - m.o[0], P.getY(T[t + q]) - m.o[1], P.getZ(T[t + q]) - m.o[2]]);
    const [a, b, c] = v, u = b.map((x, k) => x - a[k]), w = c.map((x, k) => x - a[k]);
    m.aire += Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
    m.volume += (a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
    m.triangles++;
    for (const p of v) for (let k = 0; k < 3; k++) { m.min[k] = Math.min(m.min[k], p[k] + m.o[k]); m.max[k] = Math.max(m.max[k], p[k] + m.o[k]); }
    // Arête parcourue dans un sens par un triangle, dans l'autre par son voisin : le compte retombe à zéro.
    for (let q = 0; q < 3; q++) { const x = id[T[t + q]], y = id[T[t + (q + 1) % 3]], s = x < y ? 1 : -1, k = s > 0 ? x * N + y : y * N + x; const e = (m.bords.get(k) || 0) + s; if (e) m.bords.set(k, e); else m.bords.delete(k); }
  }
  const out = [];
  for (const m of M.values()) {
    const ouvert = m.bords.size / (1.5 * m.triangles);
    if (ouvert <= bord && m.volume < -1e-4 * m.aire ** 1.5) out.push({ aire: m.aire, volume: m.volume, triangles: m.triangles, min: m.min, max: m.max });
  }
  return out.sort((a, b) => b.aire - a.aire);
}
