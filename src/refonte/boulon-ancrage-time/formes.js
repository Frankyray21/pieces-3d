// Formes du boulon d'ancrage, en millimètres, normales calculées exactement (et non déduites des facettes) : sur un tube long
// et lisse, un demi-degré d'écart suffit à plier un reflet. Chaque sommet porte aUsi = [creux, arête] (0 à 1), qui dit à la
// matière où la graisse se loge et où l'acier est frotté.
import * as THREE from 'three';

const TAU = Math.PI * 2, MM = 0.001;

/** Triangles accumulés : sommet = [x, y, z, nx, ny, nz, creux, arête]. */
function nappe() {
  const p = [], n = [], a = [];
  const s = (v) => { p.push(v[0] * MM, v[1] * MM, v[2] * MM); n.push(v[3], v[4], v[5]); a.push(v[6], v[7]); };
  const egal = (u, v) => Math.abs(u[0] - v[0]) + Math.abs(u[1] - v[1]) + Math.abs(u[2] - v[2]) < 1e-6;
  const tri = (u, v, w) => { if (!egal(u, v) && !egal(v, w) && !egal(u, w)) { s(u); s(v); s(w); } };
  return {
    quad: (u, v, w, z) => { tri(u, v, w); tri(v, z, w); }, tri,
    fin: () => {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((p.length / 3) * 2), 2));
      g.setAttribute('aUsi', new THREE.Float32BufferAttribute(a, 2));
      g.userData.edgeAngle = 55;
      return g;
    },
  };
}

/**
 * Contour [[x, r, rayon, usure], …], l'extérieur à gauche de la marche (x croissant : face extérieure) ; usure (1 par défaut) :
 * force de l'arête ou du creux à cet angle. Rend des bandes de points
 * [x, r, nx, nr, creux, arête] : droites et arrondis tangents, chacun avec sa normale propre. Près d'un angle saillant ou
 * rentrant, l'arête et le creux s'éteignent en fondu sur da et dc millimètres.
 */
export function contour(pts, { da = 1.6, dc = 2.2, pas = 0.24 } = {}) {
  const N = pts.length, B = [], coin = [];
  const dir = (i) => { const [x0, r0] = pts[i], [x1, r1] = pts[i + 1], l = Math.hypot(x1 - x0, r1 - r0); return [(x1 - x0) / l, (r1 - r0) / l, l]; };
  for (let i = 0; i < N; i++) {
    if (!i || i === N - 1) { coin.push({ t: 0, s: 0 }); continue; }
    const u = dir(i - 1), v = dir(i), k = u[0] * v[1] - u[1] * v[0], ang = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
    const t = Math.min((pts[i][2] || 0) * Math.tan(ang / 2), u[2] * 0.48, v[2] * 0.48);
    coin.push({ t, R: t / Math.max(1e-6, Math.tan(ang / 2)), s: ang < 0.05 ? 0 : Math.sign(k), ang });
  }
  const at = (c, i) => { const f = pts[i][3] ?? 1; return [c.s > 0 ? f : 0, c.s < 0 ? f : 0]; };
  for (let i = 0; i < N - 1; i++) {
    const d = dir(i), a = coin[i], b = coin[i + 1], n = [-d[1], d[0]], l0 = a.t, l1 = d[2] - b.t, L = l1 - l0;
    const P = (l, c, e) => [pts[i][0] + d[0] * l, pts[i][1] + d[1] * l, n[0], n[1], c, e];
    const A = at(a, i), Z = at(b, i + 1), ta = a.s ? Math.min(a.s < 0 ? da : dc, L * 0.45) : 0, tz = b.s ? Math.min(b.s < 0 ? da : dc, L * 0.45) : 0;
    const bande = [P(l0, A[0], A[1])];
    if (ta) bande.push(P(l0 + ta, 0, 0));
    if (tz) bande.push(P(l1 - tz, 0, 0));
    bande.push(P(l1, Z[0], Z[1]));
    B.push(bande);
    if (b.t > 0) {
      const e = dir(i + 1), m = [-e[1], e[0]], a0 = Math.atan2(n[1], n[0]), q = Math.max(2, Math.ceil(b.ang / pas)), c = [pts[i + 1][0] - d[0] * b.t + n[0] * b.R * b.s, pts[i + 1][1] - d[1] * b.t + n[1] * b.R * b.s];
      let D = Math.atan2(m[1], m[0]) - a0; D = ((D + Math.PI * 3) % TAU) - Math.PI;
      B.push(Array.from({ length: q + 1 }, (_, j) => { const w = a0 + (D * j) / q, x = Math.cos(w), y = Math.sin(w); return [c[0] - x * b.R * b.s, c[1] - y * b.R * b.s, x, y, Z[0], Z[1]]; }));
    }
  }
  return B;
}

const rayonnant = (q, a) => { const c = Math.cos(a), s = Math.sin(a); return [q[0], c * q[1], s * q[1], q[2], c * q[3], s * q[3], q[4], q[5]]; };
/** Solide de révolution autour de X ; coupes : abscisses où recouper les longues droites (facettes moins étirées). */
export function revolution(pts, seg = 96, o = {}) {
  const m = nappe();
  for (const b of contour(pts, o)) for (let i = 0; i < b.length - 1; i++) {
    const k = Math.max(1, Math.ceil(Math.abs(b[i + 1][0] - b[i][0]) / 240));
    const R = Array.from({ length: k + 1 }, (_, h) => b[i].map((v, c) => v + ((b[i + 1][c] - v) * h) / k));
    for (let h = 0; h < k; h++) for (let j = 0; j < seg; j++) {
      const a = (j / seg) * TAU, e = ((j + 1) / seg) * TAU;
      m.quad(rayonnant(R[h], a), rayonnant(R[h], e), rayonnant(R[h + 1], a), rayonnant(R[h + 1], e));
    }
  }
  return m.fin();
}

/**
 * Filet à droite d'un seul tenant, taillé entre x0 et x1 : sommet plat de rayon r, profondeur h, flancs droits, coins cassés.
 * Il naît du fond à l'entrée et y retourne à la sortie ; deux disques le ferment.
 */
export function filet({ r, h, pas, x0, x1, plat = 0.5, flanc = 0.12, seg = 96 }) {
  const f = r - h, w = plat * pas, d = flanc * pas, e = (pas - w - 2 * d) / 2, m = nappe(), K = pas / TAU;
  const B = contour([[0, f], [e, f, 0.9], [e + d, r, 0.9], [e + d + w, r, 0.9], [e + 2 * d + w, f, 0.9], [pas, f]], { da: 0.7, dc: 0.5, pas: 0.3 });
  const vue = (q, a) => {
    const x = Math.min(x1, Math.max(x0, x0 + q[0] + K * a)), v = Math.max(0, Math.min(1, (x - x0) / (0.8 * pas), (x1 - x) / (0.6 * pas))), k = v * v * (3 - 2 * v);
    const R = f + (q[1] - f) * k, nx = q[2] * k, nt = -nx * (K / R), l = Math.hypot(nx, q[3], nt) || 1, c = Math.cos(a), s = Math.sin(a);
    // Le fond est d'autant plus sale qu'il est creux ; le sommet reste frotté.
    return [x, c * R, s * R, nx / l, (c * q[3] - s * nt) / l, (s * q[3] + c * nt) / l, Math.min(1, Math.max(0, (r - R) / h)), 0];
  };
  const n = Math.ceil((x1 - x0) / pas) * seg;
  for (const b of B) for (let i = 0; i < b.length - 1; i++) for (let j = -seg; j < n; j++) {
    const a = (j / seg) * TAU, z = ((j + 1) / seg) * TAU;
    if (Math.max(b[i][0], b[i + 1][0]) + K * z <= 0 || Math.min(b[i][0], b[i + 1][0]) + K * a >= x1 - x0) continue;
    m.quad(vue(b[i], a), vue(b[i], z), vue(b[i + 1], a), vue(b[i + 1], z));
  }
  for (let j = 0; j < seg; j++) for (const [x, s] of [[x0, -1], [x1, 1]]) {
    const P = (k) => [x, Math.cos((k / seg) * TAU) * f, Math.sin((k / seg) * TAU) * f, s, 0, 0, 1, 0], o = [x, 0, 0, s, 0, 0, 1, 0];
    if (s < 0) m.tri(o, P(j + 1), P(j)); else m.tri(o, P(j), P(j + 1));
  }
  return m.fin();
}

/** Barre à six pans le long de X, de x0 à x1 : faces planes, arêtes cassées de c, chanfrein tourné à 30° au bout x1. */
export function sixPansX({ plats, x0, x1, casse = 0.55, chanfrein = 1.6, da = 2.6, n = 10 }) {
  const ap = plats / 2, dem = Math.PI / 6, y0 = ap * Math.tan(dem) - casse, rc = ap / Math.cos(dem) - chanfrein - casse * 0.5, t = Math.tan(dem), m = nappe();
  const Y = [-y0, -y0 + da, ...Array.from({ length: n - 1 }, (_, i) => -y0 + da + ((2 * y0 - 2 * da) * (i + 1)) / n), y0 - da, y0];
  const P = (f, y, x, nn, cr, ar) => { const a = f * 2 * dem, c = Math.cos(a), s = Math.sin(a); return [x, c * ap - s * y, s * ap + c * y, ...(nn || [0, c, s]), cr, ar]; };
  const fin = (y) => x1 - Math.max(0, Math.hypot(ap, y) - rc) * t;
  const cone = (f, y) => { const a = f * 2 * dem + Math.atan2(y, ap); return [Math.cos(dem), Math.sin(dem) * Math.cos(a), Math.sin(dem) * Math.sin(a)]; };
  const rang = (f, y, ar) => { const e = fin(y); return [P(f, y, x0, null, 1, ar), P(f, y, x0 + 9, null, 0.35, ar), P(f, y, x0 + 24, null, 0, ar), P(f, y, e - da, null, 0, ar), P(f, y, e, null, 0, 1)]; };
  const bout = (f, y) => { const a = f * 2 * dem + Math.atan2(y, ap), q = Math.min(rc, Math.hypot(ap, y)); return [x1, Math.cos(a) * q, Math.sin(a) * q]; };
  for (let f = 0; f < 6; f++) {
    const R = Y.map((y, i) => rang(f, y, i === 0 || i === Y.length - 1 ? 1 : 0)), S = rang((f + 1) % 6, -y0, 1);
    const paire = (A, B, fa, ya, fb, yb) => {
      for (let k = 0; k < A.length - 1; k++) m.quad(A[k], B[k], A[k + 1], B[k + 1]);
      const ea = A[A.length - 1], eb = B[B.length - 1], na = cone(fa, ya), nb = cone(fb, yb), ba = bout(fa, ya), bb = bout(fb, yb);
      m.quad([...ea.slice(0, 3), ...na, 0, 1], [...eb.slice(0, 3), ...nb, 0, 1], [...ba, ...na, 0, 1], [...bb, ...nb, 0, 1]);
      m.tri([...ba, 1, 0, 0, 0, 1], [...bb, 1, 0, 0, 0, 1], [x1, 0, 0, 1, 0, 0, 1, 0]);
      m.tri([...B[0].slice(0, 3), -1, 0, 0, 1, 0], [...A[0].slice(0, 3), -1, 0, 0, 1, 0], [x0, 0, 0, -1, 0, 0, 1, 0]);
    };
    for (let i = 0; i < Y.length - 1; i++) paire(R[i], R[i + 1], f, Y[i], f, Y[i + 1]);
    paire(R[Y.length - 1], S, f, y0, (f + 1) % 6, -y0);
  }
  return m.fin();
}
