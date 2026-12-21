// Assistants du compartiment moteur (P003), de la pompe à eau (P004) et du pied d'écran (P027) de la DR600-MU.
// Tout est en mètres ; les fonctions reçoivent api.S (bibliothèque de formes).

import { mat as materiau } from '../../../viewer/materials.js';

/** Boîte donnée par deux coins opposés [x, y, z]. */
export function bx(S, a, b, mat = 'yellow', r = 0) {
  return S.box(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1]), Math.abs(b[2] - a[2]), mat, {
    r, pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
  });
}

/** Rectangle [x0, y0, x1, y1] en polygone. */
export const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

/** Tôle dans un plan z = cste : contour [[x, y]…], épaisseur t centrée sur z ; trous ronds ou polygones. */
export function toleZ(S, outline, t, z, mat = 'yellow', holes = []) {
  return S.at(S.extrude(outline, t, mat, { holes }), [0, 0, z]);
}

/** Tôle dans un plan x = cste : contour [[z, y]…], épaisseur t centrée sur x. */
export function toleX(S, outline, t, x, mat = 'yellow', holes = []) {
  const m = ([z, y]) => [-z, y];
  return S.at(S.extrude(outline.map(m), t, mat, { holes: holes.map((h) => (Array.isArray(h[0]) ? h.map(m) : [-h[0], h[1], h[2]])) }), [x, 0, 0], [0, Math.PI / 2, 0]);
}

/** Tôle horizontale : contour [[x, z]…], dessus à y, épaisseur t vers le bas. */
export function toleY(S, outline, t, y, mat = 'yellow', holes = []) {
  return S.at(S.extrude(outline, t, mat, { holes }), [0, y - t / 2, 0], [Math.PI / 2, 0, 0]);
}

/** Contour convexe rétréci de d vers l'intérieur (décalage parallèle des côtés). */
export function retrait(pts, d) {
  const n = pts.length;
  let aire = 0;
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; aire += a[0] * b[1] - b[0] * a[1]; }
  const s = Math.sign(aire);
  const cote = (i) => {
    const a = pts[(i + n) % n], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const u = [(b[0] - a[0]) / l, (b[1] - a[1]) / l];
    return { p: [a[0] - s * u[1] * d, a[1] + s * u[0] * d], u };
  };
  return pts.map((_, i) => {
    const A = cote(i - 1), B = cote(i);
    const k = ((B.p[0] - A.p[0]) * B.u[1] - (B.p[1] - A.p[1]) * B.u[0]) / (A.u[0] * B.u[1] - A.u[1] * B.u[0]);
    return [A.p[0] + A.u[0] * k, A.p[1] + A.u[1] * k];
  });
}

/** Têtes de vis (six pans bas) en un seul maillage : points [x, y, z], axe 'x', 'y' ou 'z'. */
export function tetesVis(S, pts, axis = 'z', { r = 0.007, h = 0.006, mat = 'zinc' } = {}) {
  return S.merged(pts.map((p) => S.cyl(r, h, mat, { axis, seg: 6, pos: p })), mat);
}

/** Charnière piano peinte, le long de X ou de Y, centrée en c : nœuds alternés et deux ailes minces ; aile = axe de
 *  la largeur des ailes ('x', 'y' ou 'z'). */
export function charniere(S, axis, long, c, aile, { r = 0.0055, l = 0.05, mat = 'yellow' } = {}) {
  const n = Math.max(3, Math.round(long / 0.06)), p = long / n, g = [];
  const k = { x: 0, y: 1, z: 2 }[axis];
  for (let i = 0; i < n; i++) {
    const q = [...c]; q[k] += -long / 2 + p * (i + 0.5);
    g.push(S.cyl(r, p - 0.004, mat, { axis, seg: 10, pos: q }));
  }
  const d = [0.0025, 0.0025, 0.0025]; d[k] = long; d[{ x: 0, y: 1, z: 2 }[aile]] = l;
  g.push(S.box(...d, mat, { pos: c }));
  return S.merged(g, mat);
}

/** Grillage coupé au contour convexe `poly` (chaque fil s'arrête au bord), dans le plan z. */
export function grillagePoly(S, poly, pas, z, mat = 'black', e = 0.0035) {
  const bars = [];
  const coupe = (k, v) => { // intersections du contour avec la droite coord k = v
    const r = [];
    poly.forEach((a, i) => {
      const b = poly[(i + 1) % poly.length];
      if ((a[k] - v) * (b[k] - v) < 0) r.push(a[1 - k] + ((v - a[k]) / (b[k] - a[k])) * (b[1 - k] - a[1 - k]));
    });
    return r.length === 2 ? r.sort((x, y) => x - y) : null;
  };
  for (const k of [0, 1]) {
    const c = poly.map((p) => p[k]), a = Math.min(...c), L = Math.max(...c) - a, n = Math.round(L / pas);
    for (let i = 1; i < n; i++) {
      const v = a + (L * i) / n, r = coupe(k, v);
      if (!r) continue;
      const l = r[1] - r[0], m = (r[0] + r[1]) / 2;
      bars.push(k === 0 ? S.box(e, l, e, mat, { pos: [v, m, z] }) : S.box(l, e, e, mat, { pos: [m, v, z + e * 0.6] }));
    }
  }
  return S.merged(bars, mat);
}

/**
 * Panneau de côté embouti (couverture et p. 3) : aile plate vissée sur le caisson, bord plié en biais, face en saillie,
 * pleine ou à fenêtre grillagée. Contour convexe [[x, y]…], face d'appui dans le plan z, saillie vers le signe s de z.
 */
export function panneauPlie(api, outline, z, s, { aile = 0.035, biais = 0.035, h = 0.028, fenetre = null, pas = 0.032 } = {}) {
  const S = api.S, T = api.THREE, e = 0.003;
  const c1 = retrait(outline, aile), c2 = retrait(outline, aile + biais);
  const rings = [[outline, 0], [c1, 0], [c2, h]];
  if (fenetre) { const c3 = retrait(outline, aile + biais + fenetre); rings.push([c3, h], [c3, h - 0.014]); }
  const pos = [];
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  const peau = (dz, inv) => {
    const P = ([x, y], q) => [x, y, z + s * (q + dz)];
    const quad = (a, b, c, d) => { if (inv) { tri(a, c, b); tri(a, d, c); } else { tri(a, b, c); tri(a, c, d); } };
    for (let r = 0; r + 1 < rings.length; r++) {
      const [A, qa] = rings[r], [B, qb] = rings[r + 1];
      A.forEach((_, i) => { const j = (i + 1) % A.length; quad(P(A[i], qa), P(A[j], qa), P(B[j], qb), P(B[i], qb)); });
    }
    if (!fenetre) for (let i = 1; i + 1 < c2.length; i++) { const t = [P(c2[0], h), P(c2[i], h), P(c2[i + 1], h)]; if (inv) tri(t[0], t[2], t[1]); else tri(...t); }
  };
  peau(e, s < 0); peau(0, s > 0);
  const geo = new T.BufferGeometry();
  geo.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new T.Float32BufferAttribute(new Array((pos.length / 3) * 2).fill(0), 2));
  geo.computeVertexNormals();
  const g = S.group(new T.Mesh(geo, materiau('yellow')));
  if (fenetre) g.add(grillagePoly(S, retrait(outline, aile + biais + fenetre - 0.004), pas, z + s * (h - 0.012)));
  // Vis de l'aile : une à chaque bout des côtés et une au milieu.
  const m = retrait(outline, aile / 2), v = [];
  m.forEach((a, i) => { const b = m[(i + 1) % m.length]; for (const t of [0.12, 0.5, 0.88]) v.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, z + s * (e + 0.003)]); });
  g.add(tetesVis(S, v, 'z'));
  return g;
}
