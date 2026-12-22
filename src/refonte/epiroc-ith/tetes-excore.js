// Têtes de carottier Excore : surface B (P010), N/N2 (P022), H (P039) ; souterrain BU (P068), NU/N2U (P077), HU (P086).
// Un constructeur, trois tailles (TA) et six planches (PL). Cotes en millimètres ici, converties à l'appel des outils ;
// relevé dans RELEVE-excore.md. Repère : chapeau du tube intérieur à x = 0, lance vers +X, face avant (vue d'ouverture) +Z.
// Fonctionnement lu sur les planches : le piston de verrou (autour du col du corps) porte la goupille du milieu, qui traverse le
// boîtier et la lumière du col ; le ressort, retenu par le guide vissé en haut du col, le pousse entre les cliquets. Tirer la
// lance remonte le boîtier et le piston : les cliquets se referment.
import * as O from '../_ith/outils.js';

const { THREE, MM, PI, TAU, M, fondre, pose } = O;
const F = PI / 2; // face avant
const mm = (l) => l.map((q) => q.map((v) => v * MM));
/**
 * O.tour (et ce qui s'en sert : tube, goupille, vis, butée, graisseur) rend certaines normales à l'angle « longueur du segment »
 * au lieu de l'angle de la paroi, et des faces à l'envers. Remis d'aplomb ici, avant toute pose ; sans effet sur une pièce juste.
 */
function droit(obj) {
  obj.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.normal || o.geometry.index) return;
    const P = o.geometry.attributes.position, N = o.geometry.attributes.normal, v = (A, i) => [A.getX(i), A.getY(i), A.getZ(i)];
    for (let i = 0; i < P.count; i += 3) {
      const p = [v(P, i), v(P, i + 1), v(P, i + 2)], n = [v(N, i), v(N, i + 1), v(N, i + 2)];
      let faux = false;
      n.forEach((q, j) => {
        const h = Math.hypot(q[1], q[2]);
        if (h < 1e-6) return;
        const s = q[1] > 0 ? 1 : -1, l = (q[2] * s) / h, w = Math.hypot(p[j][1], p[j][2]) > 1e-7 ? p[j] : p.reduce((a, b) => (Math.hypot(b[1], b[2]) > Math.hypot(a[1], a[2]) ? b : a)), r = Math.hypot(w[1], w[2]);
        if (!(l > 1e-5 && l < 0.3) || Math.abs(q[1] * w[2] - q[2] * w[1]) < 1e-5 * r * h) return;
        faux = true; N.setXYZ(i + j, q[0], (s * h * w[1]) / r, (s * h * w[2]) / r); n[j] = v(N, i + j);
      });
      if (!faux) continue;
      const a = [0, 1, 2].map((k) => p[1][k] - p[0][k]), b = [0, 1, 2].map((k) => p[2][k] - p[0][k]), m = [0, 1, 2].map((k) => n[0][k] + n[1][k] + n[2][k]);
      if ((a[1] * b[2] - a[2] * b[1]) * m[0] + (a[2] * b[0] - a[0] * b[2]) * m[1] + (a[0] * b[1] - a[1] * b[0]) * m[2] < 0) { P.setXYZ(i + 1, ...p[2]); P.setXYZ(i + 2, ...p[1]); N.setXYZ(i + 1, ...n[2]); N.setXYZ(i + 2, ...n[1]); }
    }
  });
  return obj;
}
const tour = (pts, m, o) => droit(O.tour(mm(pts), m, { seg: 60, ...o }));
const anneau = (x0, x1, ro, ri, m, c = 0.6) => droit(O.tube(x0 * MM, x1 * MM, ro * MM, ri * MM, m, { c: c * MM }));
/** O.perce, avec les parois des trous ronds (et des bouts ronds des lumières) lissées au lieu de facettes. */
function perce(ext, int, trous, m, o) {
  const g = O.perce(mm(ext), mm(int), trous, m, o), ronds = trous.flatMap((t) => t.ronds || []);
  g.traverse((q) => {
    if (!q.isMesh) return;
    const P = q.geometry.attributes.position, N = q.geometry.attributes.normal;
    for (let i = 0; i < P.count; i += 3) {
      const ny = N.getY(i), nz = N.getZ(i), y0 = P.getY(i), z0 = P.getZ(i), d0 = Math.hypot(y0, z0);
      if (Math.abs(ny * y0 + nz * z0) > 0.12 * d0 || Math.abs(N.getX(i)) > 0.9999) continue; // paroi de perçage seulement
      for (const [x, a, r, R, cote, cs = 0] of ronds) {
        const v = [i, i + 1, i + 2].map((k) => { const b = Math.atan2(P.getZ(k), P.getY(k)) - a, s = Math.atan2(Math.sin(b), Math.cos(b)); return [P.getX(k) - x, s * R, a + s]; });
        if (!v.every(([dx, ds]) => Math.abs(Math.hypot(dx, ds) - r) < 0.04 * r && dx * cote > -0.05 * r && ds * cs > -0.05 * r)) continue;
        v.forEach(([dx, ds, b], k) => { const l = Math.hypot(dx, ds); N.setXYZ(i + k, -dx / l, (ds / l) * Math.sin(b), (-ds / l) * Math.cos(b)); });
        break;
      }
    }
  });
  return g;
}
const trou = (x, a, r, R, n = r < 5 ? 16 : 22) => Object.assign(O.trou(x * MM, a, r * MM, R * MM, n), { ronds: [[x * MM, a, r * MM, R * MM, 0]] });
const lumiere = (x0, x1, a, l, R, c) => Object.assign(O.lumiere(x0 * MM, x1 * MM, a, l * MM, R * MM, c === undefined ? undefined : c * MM),
  { ronds: c === undefined ? [[(x0 + l / 2) * MM, a, (l / 2) * MM, R * MM, -1], [(x1 - l / 2) * MM, a, (l / 2) * MM, R * MM, 1]]
    : [-1, 1].flatMap((i) => [-1, 1].map((j) => [(i < 0 ? x0 + c : x1 - c) * MM, a + (j * (l / 2 - c)) / R, c * MM, R * MM, i, j])) });
const filet = (x0, x1, R, pas, prof, o = {}) => O.filet(x0 * MM, x1 * MM, R * MM, { pas: pas * MM, prof: prof * MM, seg: 40, ...o });
const goup = (r, L, x, y, m, axe = 'z', o = {}) => fondre(pose(droit(O.goupille(r * MM, L * MM, m, { axe, ...o })), [x * MM, y * MM, 0]));

// ------------------------------------------------------------------ outils propres à cette famille
const sgn = (c) => { let s = 0; c.forEach((p, i) => { const q = c[(i + 1) % c.length]; s += p[0] * q[1] - q[0] * p[1]; }); return Math.sign(s); };
/** Plaque découpée [x, z] (contour, trous), dessous plat à y0, dessus y1(z) : constante, ou rayon de cylindre { R }. */
function plaque(contour, trous, y0, y1, m, axeN = 1) {
  const pos = [], nor = [], tout = [contour, ...trous], R = y1.R;
  const h = R ? (z) => Math.sqrt(Math.max(0, R * R - z * z)) : () => y1;
  const nh = R ? (z) => [0, h(z) / R, z / R] : () => [0, 1, 0];
  const tri = (a, b, c, na, nb, nc) => {
    const u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => c[i] - a[i]);
    const k = (u[1] * v[2] - u[2] * v[1]) * na[0] + (u[2] * v[0] - u[0] * v[2]) * na[1] + (u[0] * v[1] - u[1] * v[0]) * na[2];
    if (k < 0) { [b, c] = [c, b]; [nb, nc] = [nc, nb]; }
    for (const p of [a, b, c]) pos.push(p[0] * MM, p[1] * MM * axeN, p[2] * MM * axeN);
    for (const n of [na, nb, nc]) nor.push(n[0], n[1] * axeN, n[2] * axeN);
  };
  const quad = (a, b, c, d, na, nb = na, nc = na, nd = na) => { tri(a, b, c, na, nb, nc); tri(a, c, d, na, nc, nd); };
  const zs = tout.flat().map((p) => p[1]), zmin = Math.min(...zs), zmax = Math.max(...zs);
  const bords = [...zs, ...Array.from({ length: 19 }, (_, i) => zmin + ((zmax - zmin) * i) / 18)].sort((a, b) => a - b).filter((z, i, l) => !i || z - l[i - 1] > 1e-5);
  for (let i = 0; i + 1 < bords.length; i++) {
    const a = bords[i], b = bords[i + 1], zm = (a + b) / 2, xs = [];
    for (const c of tout) c.forEach((p, j) => {
      let q = c[(j + 1) % c.length];
      if (p[1] > q[1]) [p, q] = [q, p];
      if (p[1] > zm || q[1] < zm || q[1] - p[1] < 1e-7) return;
      const f = (z) => p[0] + ((q[0] - p[0]) * (z - p[1])) / (q[1] - p[1]);
      xs.push([f(a), f(b)]);
    });
    xs.sort((u, v) => u[0] + u[1] - v[0] - v[1]);
    for (let j = 0; j + 1 < xs.length; j += 2) {
      const [l, r] = [xs[j], xs[j + 1]];
      quad([l[0], h(a), a], [r[0], h(a), a], [r[1], h(b), b], [l[1], h(b), b], nh(a), nh(a), nh(b), nh(b));
      quad([l[0], y0, a], [r[0], y0, a], [r[1], y0, b], [l[1], y0, b], [0, -1, 0]);
    }
  }
  tout.forEach((c, k) => {
    const s = sgn(c) * (k ? -1 : 1);
    c.forEach((p, i) => {
      const q = c[(i + 1) % c.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      if (l < 1e-6) return;
      const n = [(s * (q[1] - p[1])) / l, 0, (-s * (q[0] - p[0])) / l], ps = [0, 1, 2, 3, 4].map((t) => [p[0] + ((q[0] - p[0]) * t) / 4, p[1] + ((q[1] - p[1]) * t) / 4]);
      for (let t = 0; t < 4; t++) quad([ps[t][0], y0, ps[t][1]], [ps[t + 1][0], y0, ps[t + 1][1]], [ps[t + 1][0], h(ps[t + 1][1]), ps[t + 1][1]], [ps[t][0], h(ps[t][1]), ps[t][1]], n);
    });
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return O.maille(g, m);
}
const cercle = (x, z, r, n = 40) => Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * TAU) / n + 0.01), z + r * Math.sin((i * TAU) / n + 0.01)]);

/** Méplats usinés sur une partie cylindrique (x0 à x1, rayon R) : plans à la distance d de l'axe, aux angles donnés. */
function meplats(obj, x0, x1, R, d, angles) {
  const e = 2e-5, X0 = x0 * MM - e, X1 = x1 * MM + e, Rm = R * MM, D = d * MM, demi = Math.acos(d / R);
  const plan = (y, z) => { const a = Math.atan2(z, y); for (const t of angles) { const q = Math.atan2(Math.sin(a - t), Math.cos(a - t)); if (Math.abs(q) <= demi + 1e-6) return [t, q]; } return null; };
  obj.traverse((o) => {
    if (!o.isMesh) return;
    const P = o.geometry.attributes.position, N = o.geometry.attributes.normal, sur = (i) => P.getX(i) > X0 && P.getX(i) < X1 && Math.abs(Math.hypot(P.getY(i), P.getZ(i)) - Rm) < e;
    for (let i = 0; i < P.count; i += 3) {
      const t = [i, i + 1, i + 2], s = t.map(sur);
      if (!s.some(Boolean)) continue;
      const c = plan((P.getY(i) + P.getY(i + 1) + P.getY(i + 2)) / 3, (P.getZ(i) + P.getZ(i + 1) + P.getZ(i + 2)) / 3);
      const paroi = s.every(Boolean) && t.every((k) => Math.abs(N.getX(k)) < 0.3 && N.getY(k) * P.getY(k) + N.getZ(k) * P.getZ(k) > 0.9 * Rm);
      t.forEach((k, j) => {
        if (!s[j]) return;
        const q = plan(P.getY(k), P.getZ(k));
        if (q) { const r = Math.min(Rm, D / Math.cos(q[1])), a = q[0] + q[1]; P.setXYZ(k, P.getX(k), r * Math.cos(a), r * Math.sin(a)); }
      });
      if (paroi && c) t.forEach((k) => N.setXYZ(k, 0, Math.cos(c[0]), Math.sin(c[0])));
    }
  });
  return obj;
}
const SIX = Array.from({ length: 6 }, (_, i) => F + (i * PI) / 3);

/** Ressort en fil plat (P086, repère 29) : section b (axiale) × e (radiale), hélice à droite. */
function ressortPlat(x0, x1, Rm, b, e, spires, m) {
  const pos = [], idx = [], n = Math.round(spires * 40), L = x1 - x0 - b;
  for (let i = 0; i <= n; i++) {
    const t = i / 40, a = t * TAU, fin = Math.min(1, t, spires - t), bb = b * (0.35 + 0.65 * fin), u = t / spires, x = x0 + b / 2 + L * u;
    for (const [sx, sr] of [[-1, 1], [1, 1], [1, 1], [1, -1], [1, -1], [-1, -1], [-1, -1], [-1, 1]]) { const r = Rm + (sr * e) / 2; pos.push((x + (sx * bb) / 2) * MM, r * Math.cos(a) * MM, r * Math.sin(a) * MM); }
    if (i) for (let k = 0; k < 8; k += 2) { const p = (i - 1) * 8 + k, q = i * 8 + k; idx.push(p, q, p + 1, p + 1, q, q + 1); }
  }
  for (const [o, s] of [[0, 1], [n * 8, -1]]) idx.push(...(s > 0 ? [o, o + 2, o + 4, o, o + 4, o + 6] : [o, o + 4, o + 2, o, o + 6, o + 4]));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const h = g.toNonIndexed(); // sens des faces : vers l'extérieur du fil
  const P = h.attributes.position, N = h.attributes.normal, c = new THREE.Vector3();
  let s = 0; for (let i = 0; i < 48; i++) { c.fromBufferAttribute(P, i); const r = Math.hypot(c.y, c.z); s += ((N.getY(i) * c.y + N.getZ(i) * c.z) / r) * (r - Rm * MM); }
  if (s < 0) for (let i = 0; i < P.count; i += 3) { for (const A of [P, N]) { const v = [0, 1, 2].map((k) => A.array[(i + 1) * 3 + k]); for (let k = 0; k < 3; k++) { A.array[(i + 1) * 3 + k] = A.array[(i + 2) * 3 + k]; A.array[(i + 2) * 3 + k] = v[k]; } } } if (s < 0) for (let i = 0; i < N.array.length; i++) N.array[i] *= -1;
  return O.maille(h, m);
}

// ------------------------------------------------------------------ tailles (mm ; r = rayon)
const TA = {
  B: {
    Rc: 20.85, Ric: 16.8, L: 224, bas: 18, piv: 43, mil: 105, haut: 179.5, gueule: [20, 27.5, 13.7], // boîtier : axes des goupilles depuis le bas ; gueule : profondeur, largeur, rayon
    g: { haut: [4.76, 41.3], mil: [3.17, 41.3], bas: [3.17, 41.3], cl: [3.17, 19] },
    corps: { r: 15.6, ri: 11.4, ep: 74.5, col: 11, haut: 134, bride: 8, rb: 22 }, py: 8.6, hw: 7.4, s: 1, tip: 26.8, ecl: 8,
    piston: [87, 111, 12.8], guide: [5, 8], ress: [13.3, 0.95, 7], base: [160, 203, 8],
    nez: 15, tet: 20, colb: 10, lb: 92, rbas: 20.4, rcol: 22.4, passe: [45, 10.5, 10.5],
    ecrou: [19, 35], ax: { r1: 11.1, L1: 52, col: 23, rc: 21.3, r2: 9.85, r3: 7.85 }, jeu: 0.6,
    clap: 9, rond: 2.5, pal: 43, fp: 21, rfp: 18, bh: 13, bhR: 14.8, bb: 12, bbR: 14.8, rs: [54, 11.2, 3.6, 5], eb: [14, 24], cap: 147,
    Rcap: 21.4, Ep: 22.6, bille: 8.5, soup: { r: 14.6, bride: 18.3, b: 14.2, L: [16, 5, 8] }, zone: [22, 43, 11.4], tg: [34, 5.2],
    ug: { cp: 28, rl: 22.6, lip: 5, bloc: 44, rbl: 21.2, plat: 0.9, nez: 15.8, joint: 23, rj: 23.4 },
  },
  N: {
    Rc: 25.7, Ric: 21.2, L: 279, bas: 14, piv: 46, mil: 124, haut: 215, gueule: [24, 31, 8],
    g: { haut: [6.35, 50.8], mil: [3.97, 50.8], bas: [3.17, 50.8], cl: [3.97, 25.4] },
    corps: { r: 20.3, ri: 15, ep: 97, col: 14, haut: 173, bride: 10, rb: 28.6 }, py: 11.3, hw: 9, s: 1.28, tip: 32, ecl: 10,
    piston: [111, 135, 17], guide: [5, 10], ress: [17.4, 1.35, 7], base: [192, 244, 9],
    nez: 17, tet: 24, colb: 13, lb: 118, rbas: 24.2, rcol: 29, passe: [58, 15, 27],
    ecrou: [22, 45], ax: { r1: 14.25, L1: 61, col: 27, rc: 27.6, r2: 12, r3: 9.5 }, jeu: 0.6,
    clap: 11, rond: 2.5, pal: 57, fp: 25, rfp: 23.5, bh: 17, bhR: 23.4, bb: 15, bbR: 19.6, rs: [65, 14.6, 4.6, 5.5], eb: [17, 28.6], cap: 185,
    Rcap: 27.8, Ep: 29.7, bille: 11, soup: { r: 19.4, bride: 24.2, b: 15.5, L: [20, 7, 10] }, zone: [30, 55, 14.5], tg: [43, 6],
    ug: { cp: 36, rl: 28.8, lip: 6, bloc: 50, rbl: 25.6, plat: 0.9, nez: 18.3, joint: 27, rj: 30.4 },
  },
  H: {
    Rc: 35.2, Ric: 29.1, L: 330, bas: 16, piv: 50, mil: 142, haut: 251, gueule: [36, 47, 20],
    g: { haut: [6.35, 69.85], mil: [4.76, 69.85], bas: [3.17, 69.85], cl: [4.76, 38.1] },
    corps: { r: 27.5, ri: 21, ep: 106, col: 19, haut: 200, bride: 12, rb: 37.2 }, py: 16, hw: 11.6, s: 1.42, tip: 42.5, ecl: 13,
    piston: [118, 158, 23], guide: [5, 13], ress: [24, 1.35, 6], base: [222, 277, 16],
    nez: 20, tet: 28, colb: 22, lb: 138, rbas: 31, rcol: 36.4, passe: [71, 15, 15],
    ecrou: [28, 57], ax: { r1: 15.85, L1: 74, col: 38, rc: 36, r2: 14.3, r3: 12.6 }, jeu: 0.6,
    clap: 12, rond: 3, pal: 78, fp: 28, rfp: 31, bh: 18, bhR: 30, bb: 16, bbR: 25.5, rs: [76, 19.5, 5.6, 5.5], eb: [22, 38], cap: 215,
    Rcap: 36.4, Ep: 38.4, bille: 11, soup: { r: 21, bride: 26.5, b: 18, L: [24, 7, 11] }, zone: [32, 60, 15], tg: [47, 7],
    ug: { cp: 44, rl: 37.4, lip: 8, bloc: 72, rbl: 29, plat: 0.84, nez: 20.5, joint: 32, rj: 39.6 },
  },
};

// ------------------------------------------------------------------ pièces
function lance(x, m) { // pièce 1, commune à toutes les tailles : fourche à x, pointe à x + 102
  const R = 13.5, y0 = 7.35, z = Math.sqrt(R * R - y0 * y0) - 0.02;
  const joue = [[x + 3, -z], [x, -z + 4], [x, z - 4], [x + 3, z], [x + 31, z], [x + 31, -z]], trous = [cercle(x + 12, 0, 5.6)];
  return fondre(
    plaque(joue, trous, y0, { R }, m), plaque(joue, trous, y0, { R }, m, -1),
    perce([[x + 31, R], [x + 58, R]], [[x + 31, 6.9], [x + 58, 6.9]], [F, -F].map((a) => lumiere(x + 36, x + 41, a, 15, R, 0.6)), m, { seg: 60 }),
    tour(O.adoucir([[x + 57.9, 0], [x + 57.9, R], [x + 58, R], [x + 70, 7, 1.5], [x + 80, 7, 1.2], [x + 80.6, 9.2, 0.5], [x + 82, 9.2, 0.6], [x + 101, 1.4, 1], [x + 102, 0]]), m, { seg: 60 }));
}
function base(t, X, p, m) { // pièce 5 : corps creux, lumières de la goupille, langue à cran en V
  const [b0, b1, col] = t.base, R = t.Ric - 0.4, Ri = R * 0.72, xc = X + t.haut, r = t.g.haut[0] + 0.5, w = t.s;
  const a = X + b0, b = X + b1, l = (b1 - b0) * 0.28;
  return fondre(
    perce([[a, R - 1.2], [a + 1.2, R], [b - 1.6, R], [b, R - 1.6]], [[a, Ri + 1], [a + 1, Ri], [b, Ri]], [F, -F].map((t2) => lumiere(xc - l, xc + l + 1, t2, r * 2, R)), m),
    tour([[b - 5, 0], [b - 5, Ri + 0.02], [b - 0.01, Ri + 0.02], [b, 13.5], [b + col, 13.5], [b + col, 0]], m, { seg: 60 }),
    plaque([[p - 14, -12.6], [p + 1, -12.6], [p + 16, -8], [p + 16, -6], [p + 9.6, 0], [p + 16, 6], [p + 16, 8], [p + 1, 12.6], [p - 14, 12.6]], [cercle(p, 0, 5.65)], -7.1, 7.1, m));
}
function boitier(t, X, p, m) { // pièce 6
  const { Rc: R, Ric: Ri, L } = t, x = (v) => X + v, [pg, lg, cg] = t.gueule, tr = [];
  const ext = [[X, R - 0.7], [x(0.7), R]], g0 = L * 0.835, n = p.t === 'H' ? 4 : 5, pas = (L * 0.075) / n;
  for (let i = 0; i < n; i++) { const g = x(g0 + i * pas); ext.push([g, R], [g + 0.35, R - 0.35], [g + pas * 0.42, R - 0.35], [g + pas * 0.42 + 0.35, R]); }
  ext.push([x(L - 0.7), R], [x(L), R - 0.7]);
  const ap = Math.acos(t.py / R), s = t.s;
  for (const a of [F, -F]) {
    tr.push(trou(x(t.haut), a, t.g.haut[0] + 0.25, R), trou(x(t.mil), a, t.g.mil[0] + 0.25, R), trou(x(t.bas), a, t.g.bas[0] + 0.25, R));
    tr.push(lumiere(x(L - pg), x(L + 60), a, lg, R, cg)); // gueule ouverte du côté de la lance
  }
  for (const a of [ap, -ap, PI - ap, PI + ap]) tr.push(trou(x(t.piv), a, t.g.cl[0] + 0.5, R));
  for (const a of [0, PI]) {
    const w = t.ecl + 1.6, u0 = t.piv + 18 * s, u1 = t.piv + 61 * s;
    tr.push(lumiere(x(u0), x(u1), a, w, R, 0.7)); // fenêtre à angles vifs (P077)
    if (p.t !== 'B') tr.push(lumiere(x(u0 - 2), x(u0 + 7), a, w + 7, R, 2)); // pied élargi de la fenêtre
    if (p.encoche) tr.push(lumiere(X - 40, x(L * 0.082), a, p.t === 'N' ? 22 : 24, R, p.t === 'N' ? 2.5 : 9));
    if (p.t === 'B') tr.push(lumiere(x(13), x(20), a, 15, R, 2));
  }
  return fondre(perce(ext, [[X, Ri + 0.6], [x(0.6), Ri], [x(L - 0.6), Ri], [x(L), Ri + 0.6]], tr, m, { seg: 60 }), O.aretesTrous(tr, R * MM, m, { l: 0.0006, x0: X * MM, x1: x(L * 0.83) * MM }));
}
function cliquet(t, X, s, m) { // pièces 14 et 15 : plaque coudée, dos carré vers le câble, rampe vers la couronne
  const k = t.s, h = t.hw, v = t.tip - t.py, sh = new THREE.Shape(), P = [];
  for (let i = 0; i <= 14; i++) { const a = F + (i * PI) / 14; P.push([h * Math.cos(a), h * Math.sin(a) * -1]); } // pied rond, de v = -h à +h
  const c = [...P.reverse().map(([a, b]) => [a, -b]), [4 * k, -h * 0.95], [25 * k, -h * 0.05], [38 * k, v - 13.5 * k], [41 * k, v - 13.8 * k], [55 * k - 1.5, v - 6.8 * k], [55 * k, v - 6 * k], [55 * k, v], [35 * k, v], [16 * k, h], [2, h]];
  if (Math.abs(c[0][1] + h) > 0.1) c.splice(0, 15, ...c.slice(0, 15).reverse());
  const arr = [...c.slice(0, 15), ...O.adoucir([c[14], ...c.slice(15), c[0]], 3 * k, 4).slice(1, -1)];
  arr.forEach(([a, b], i) => (i ? sh.lineTo(a * MM, b * MM) : sh.moveTo(a * MM, b * MM)));
  sh.holes.push(new THREE.Path().absarc(0, 0, (t.g.cl[0] + 0.15) * MM, 0, TAU, true));
  const b = 0.4, g = new THREE.ExtrudeGeometry(sh, { depth: (t.ecl - 2 * b) * MM, bevelEnabled: true, bevelThickness: b * MM, bevelSize: b * MM, bevelOffset: -b * MM, bevelSegments: 1, curveSegments: 20 });
  g.translate(0, 0, (-t.ecl / 2 + b) * MM);
  const o = O.maille(g, m), q = new THREE.Group(); q.add(o); if (s < 0) o.rotation.x = PI;
  q.position.set((X + t.piv) * MM, s * t.py * MM, 0);
  return fondre(q);
}
/** Corps supérieur (13 / 14). X : bas du boîtier ; C : dessus de la bride (surface) ; T : portée du bas (surface) ou joint (souterrain). */
function corpsHaut(t, X, C, p, m, bas) {
  const c = t.corps, x = (v) => X + v, tr = [], u = t.ug, ext = [], int = [];
  if (p.sout) { // embout qui porte les deux joints, collerette, bloc à méplats
    const [n0, n1] = bas, bl0 = n1 + u.lip, rn = u.nez;
    ext.push([n0, rn - 1.4], [n0 + 1.4, rn], [n1, rn], [n1, u.rl - 0.8], [n1 + 0.8, u.rl], [bl0, u.rl], [bl0, u.rbl], [C - (p.t === 'H' ? 8 : 0), u.rbl]);
    if (p.t === 'H') ext.push([C - 8, c.rb - 1], [C, c.rb - 1]);
    int.push([n0, 10.8 * (p.t === 'B' ? 1 : 1.15)], [bl0 + 1, 10.8 * (p.t === 'B' ? 1 : 1.15)], [bl0 + 1, c.ri]);
    const lw = p.t === 'B' ? 11 : p.t === 'N' ? 13 : 17, lx = bl0 + 4;
    for (const a of [F, -F]) tr.push(lumiere(lx, lx + lw * 1.65, a, lw, u.rbl));
  } else {
    const n0 = C - c.bride - t.nez, rn = c.r * 0.965;
    ext.push([n0, rn - 1.8], [n0 + 1.2, rn - 1.2], [C - c.bride, rn - 1.2], [C - c.bride, c.rb - 0.8], [C - c.bride + 0.8, c.rb], [C - 0.8, c.rb], [C, c.rb - 0.8]);
    int.push([n0, c.ri - 1.5], [C, c.ri - 1.5], [C, c.ri]);
  }
  ext.push([C, c.r]);
  if (!p.sout) { const y = X + t.bas + 6; ext.push([y - 4, c.r], [y - 3, c.r - 1], [y - 1, c.r - 1], [y, c.r]); }
  ext.push([x(c.ep) - 0.8, c.r], [x(c.ep), c.r - 0.8], [x(c.ep), c.col - 0.7], [x(t.mil) - 16 * t.s, c.col - 0.7], [x(t.mil) - 14 * t.s, c.col], [x(c.haut) - 1, c.col], [x(c.haut), c.col - 1]);
  int.push([x(c.ep) - 4, c.ri], [x(c.ep) - 4, 4.85], [x(c.haut), 4.85]);
  const lb = t.g.bas[0] * 2 + 1.2, lm = t.g.mil[0] * 2 + 1, cr = 14 * t.s, ap = Math.acos(t.py / c.r);
  for (const a of [F, -F]) tr.push(lumiere(x(t.bas) - lb * 0.6, x(t.bas) + cr, a, lb, c.r), lumiere(x(t.mil) - lm * 0.55, x(t.mil) + cr, a, lm, c.col));
  for (const a of [0, PI]) tr.push(lumiere(x(t.piv) - t.hw - 1.5, x(c.ep) + (p.t === 'B' ? 6 : 1.5), a, t.ecl + 1, c.r, 1.5));
  for (const a of [ap, -ap, PI - ap, PI + ap]) tr.push(trou(x(t.piv), a, t.g.cl[0] + 0.2, c.r));
  const o = perce(ext, int, tr, m, { seg: 72 }), g = [];
  if (p.sout) {
    const [n0, n1] = bas, b0 = n1 + u.lip, b1 = C - (p.t === 'H' ? 8 : 0);
    meplats(o, b0, b1, u.rbl, u.rbl * u.plat, p.t === 'H' ? [F, -F] : SIX);
    g.push(filet(n0 + 1.5, n0 + t.ug.fil, u.nez + 0.9, 2.5, 0.9, { m }));
  } else g.push(filet(C - c.bride - t.nez + 1.5, C - c.bride - 1.5, c.r * 0.965, 2.5, 1.2, { m }));
  return fondre(o, g);
}
function corpsBas(t, T, p, m) { // pièces 19, 20 et 21 : portée de l'épaulement, collet, trous de passage d'eau, taraudage de l'axe
  const x = (v) => T - v, R = t.rbas, rn = t.corps.r * 0.965, rt = t.rtete, [hx, hw, hl] = t.passe, y0 = T - t.lb, yc = T - t.tet - t.colb, bq = t.nez + 14, rb = t.ax.r1;
  const re = p.sout ? t.ug.nezc : rn;
  const ext = [[y0, R - 1], [y0 + 1, R], [yc - 9, R], ...(p.sout || p.t === 'N' ? [[yc - 5, R], [yc - 1.5, t.rcol - 1.2]] : [[yc - 1.2, R], [yc - 1.2, t.rcol - 1]]), [yc, t.rcol],
    ...(p.sout ? [[yc + t.colb * 0.45, t.rcol], [yc + t.colb * 0.5, t.rcol - 0.9], [yc + t.colb * 0.6, t.rcol - 0.9], [yc + t.colb * 0.65, t.rcol]] : []), [x(t.tet) - 0.01, t.rcol], [x(t.tet), rt], [T - 1, rt], [T, rt - 1]];
  const int = [[y0, rb + 0.8], [y0 + 0.8, rb], [x(hx + hl * 0.5 + 9), rb], [x(hx + hl * 0.5 + 9), 9.6], [x(bq + 8.3), 9.6], [x(bq + 6.8), 11.8], [x(bq), 11.8], [x(bq), 15.02], [x(t.nez), 15.02], ...(re > 15.1 ? [[x(t.nez), re]] : []), [T - 1, re], [T, re + 1]];
  const tr = [0, 1, 2, 3].map((i) => (p.t === 'N' && !p.sout ? lumiere(x(hx + hl / 2), x(hx - hl / 2), i * F + F, hw, R) : trou(x(hx), i * F + (p.sout || p.t === 'N' ? F : F / 2), hw / 2, R)));
  return fondre(perce(ext, int, tr, m, { seg: 84 }));
}
function axe(t, x0, x1, xh, p, m) { // x0 : dessous du collet ; x1 : bas du gros fût ; xh : bas de l'axe
  const a = t.ax, c = x0 + a.col, L = c + a.L1, g = [];
  const pr = [[xh, 0], [xh, a.r3 - 2.2], [xh + 1.5, a.r3 - 1.1], [x1 - t.bb - 6, a.r3 - 1.1], [x1 - t.bb - 5, a.r3], [x1, a.r3], [x1, a.r2 - 0.5], [x1 + 0.5, a.r2], [x0, a.r2]];
  const haut = [[c, a.r1 - 2.4], [c + 4, a.r1 - 2.4], [c + 5.5, a.r1 - 1.3], [L - 1.5, a.r1 - 1.3], [L, a.r1 - 2.6], [L, 3.2], [L - 24, 3.2], [L - 25.5, 0]];
  if (p.sout) {
    const o = tour([...pr, [x0, a.rc - 2], [x0 + 2, a.rc], [c - 2, a.rc], [c, a.rc - 2], ...haut], m, { seg: 72 });
    g.push(meplats(o, x0 + 2, c - 2, a.rc, a.rc * 0.9, SIX));
  } else g.push(tour([...pr, [x0, a.rc - 1.5], [x0 + 0.8, a.rc - 0.4], [x0 + 3.4, a.rc - 0.4], [x0 + 4, a.rc - 1.2], [c - 1.4, a.rc - 1.2], [c, a.rc - 2.6], ...haut], m, { seg: 72 }));
  g.push(filet(c + 5.5, L - 1.5, a.r1 - 0.1, a.r1 * 0.26, 1.2, { forme: 'v', m }), filet(xh + 1.5, x1 - t.bb - 6, a.r3 - 0.1, a.r3 * 0.28, 1, { forme: 'v', m }));
  return fondre(g);
}
/** Bande du milieu d'un joint à lèvre, moulée de stries fines dans l'axe (P077, vue assemblée) ; sans, le joint reste lisse. */
function strier(o, R, oui) {
  if (oui) o.traverse((q) => {
    if (!q.isMesh) return;
    const P = q.geometry.attributes.position, N = q.geometry.attributes.normal, pas = TAU / 120, r0 = (R - 1) * MM;
    for (let i = 0; i < P.count; i += 3) {
      const t = [i, i + 1, i + 2], a = t.map((k) => Math.atan2(P.getZ(k), P.getY(k)));
      if (!t.every((k) => Math.hypot(P.getY(k), P.getZ(k)) > r0)) continue;
      const am = Math.atan2(t.reduce((s, k) => s + P.getZ(k), 0), t.reduce((s, k) => s + P.getY(k), 0)), pente = Math.floor((am + TAU) / pas) % 2 ? 1 : -1;
      t.forEach((k, j) => {
        const y = N.getY(k), z = N.getZ(k), d = pente * 0.13;
        N.setXYZ(k, N.getX(k), y - d * Math.sin(a[j]), z + d * Math.cos(a[j]));
        if (Math.round((a[j] + TAU) / pas) % 2) { const f = 1 - (0.06 * MM) / (R * MM); P.setXYZ(k, P.getX(k), P.getY(k) * f, P.getZ(k) * f); }
      });
    }
  });
  return fondre(o);
}
const clapet = (x, t, ri) => { const R = t.Rcap - 0.2, e = t.clap; return fondre(tour(O.adoucir([[x, ri], [x, R - 3.2], [x + e * 0.24, R - 0.4], [x + e * 0.5, R], [x + e * 0.76, R - 0.4], [x + e, R - 3.2], [x + e, ri]], 1.4), 'noirClapet', { creux: true })); };
const roulement = (x0, x1, ro, ri, m) => { const r1 = ri + (ro - ri) * 0.62, e = 0.7; return fondre(tour([[x0, ro - e], [x0 + e, ro], [x1 - e, ro], [x1, ro - e], [x1, r1 + 0.8], [x1 - 1.4, r1 + 0.5], [x1 - 1.4, r1 - 0.5], [x1, r1 - 0.8], [x1, ri + e], [x1 - e, ri], [x0 + e, ri], [x0, ri + e]], m, { creux: true })); };
const buteeB = (x0, x1, ro, ri, m, n = 12) => droit(O.butee(x0 * MM, x1 * MM, ro * MM, ri * MM, { n, m }));
function palier(t, x, p, m, exp) { // logement de roulements : x = appui sur le chapeau
  const H = x + t.pal - (exp ? t.bh : 0), y = x - t.fp, r2 = t.ax.r2 + 0.4, R = t.Rcap, ch = exp ? 3.5 : 0.8, n = t.bh * (p.t === 'H' ? 2 : 1);
  const pr = [[y, t.rfp - 2.6], [y + 1.4, t.rfp - 1.2], [x - 3.5, t.rfp - 1.2], [x - 3, t.rfp - 1.6], [x, t.rfp - 1.6], [x, R - 0.6], [x + 0.6, R], [H - ch, R], [H, R - ch], ...(exp ? [[H, r2]] : [[H, t.bhR + 0.15], [H - n, t.bhR + 0.15], [H - n, r2]]), [y, r2]];
  return fondre(tour(pr, m, { creux: true }), filet(y + 1.4, x - 4, t.rfp, 2.6, 1.2, { m }));
}
/** Chapeau (29, 30 ou 31) : tube, bille d'arrêt et soupape vissée en bas, trous d'évacuation. */
function chapeau(t, p, mc, ms) {
  const { Rcap: R, cap: L, zone: [z0, z1, rz], tg: [xg, rg], soup: s } = t, [la, lb, lc] = s.L, ro = Math.max(t.rs[1] + t.rs[2] + 1, t.eb[1] / 2 / Math.cos(PI / 6) + 1), g = [];
  const special = p.epaule, zf = z0, rcb = s.bride + 0.8, rf = t.rfp + 0.1;
  const xb = special ? -lb : z0 - lc - lb, sx = xb - la; // bride de la soupape
  let ext;
  if (special) ext = [[0, R - 3.6], [1.2, R - 2.4], [15, R - 2.4], [15, t.Ep - 0.8], [15.8, t.Ep], [20, t.Ep], [20.8, t.Ep - 0.8], [20.8, special], [L - 0.5, special], [L, special - 0.5]];
  else ext = [[0, R - 0.8], [0.8, R], [L - 0.6, R], [L, R - 0.6]];
  const yt = L - t.fp - 2;
  const int = [[0, special ? s.r + 0.15 : rcb + 0.6], ...(special ? [] : [[0.6, rcb], [xb + lb, rcb], [xb + lb, s.r + 0.15]]), [zf, s.r + 0.15], [zf, rz], [z1, rz], [z1 + (ro - rz) * 0.5, ro], [yt, ro], [yt, rf], [L - 0.8, rf], [L, rf + 0.8]].filter((q, i, l) => !i || q[0] >= l[i - 1][0]);
  const an = p.t === 'H' && p.sout ? [0, 1, 2, 3, 4, 5, 6, 7].map((i) => F + (i * PI) / 4) : [0, 1, 2, 3].map((i) => F + p.ag + i * F);
  const Re = special && xg > 21 ? special : R;
  g.push(perce(ext, int, an.map((a) => trou(xg, a, rg, Re)), mc, { seg: 84 }));
  // soupape à bille : filet, bride, embout à deux méplats, alésage
  const q = tour(O.adoucir([[sx, s.b - 1], [sx + 1, s.b], [xb, s.b], [xb, s.bride - 0.8], [xb + 0.8, s.bride], [xb + lb - 0.8, s.bride], [xb + lb, s.bride - 0.8], [xb + lb, s.r - 1.1], [xb + lb + lc - 1, s.r - 1.1], [xb + lb + lc, s.r - 2], [xb + lb + lc, t.bille * 0.95], [xb + lb + lc - 4, t.bille * 0.62], [sx + 1, t.bille * 0.62], [sx, t.bille * 0.62 + 1]]), ms, { creux: true, seg: 60 });
  meplats(q, sx + 1, xb, s.b, s.b * 0.86, p.t === 'B' ? [F, -F] : SIX);
  g.push(q, filet(xb + lb + 1, xb + lb + lc - 1, s.r, 2, 1.05, { forme: 'v', m: ms }), pose(O.bille(t.bille * MM, 'poli'), [(xb + lb + lc - 4 + t.bille * 0.78) * MM, 0, 0]));
  // siège vissé du graisseur, au fond du trou de face
  const a = an[0], gr = anneau(0, 3, rg - 0.05, 1.7, mc, 0.3); g.push(O.radial(gr, xg * MM, rz * MM, a));
  const o = fondre(g); o.userData.hasInterior = true;
  return [o, xg, rz + 3, a];
}

// ------------------------------------------------------------------ montage
function tete(nom, p) {
  return (api) => {
    const t = { ...TA[p.t] }; t.rtete = t.Rcap - (p.t === 'B' ? 1.6 : 2.2); if (p.Rcap) t.Rcap = p.Rcap; t.ug = { ...t.ug, fil: 20, nezc: t.corps.r * 0.965 };
    const c = p.m, r = p.r, E = O.eclate(api, p.tourne), u = t.ug;
    // positions le long de l'axe, du chapeau (0) à la lance
    const xp = t.cap, H = xp + t.pal, clap = [], ron = [];
    let x = H; for (let i = 0; i < 2; i++) { ron.push(x); x += t.rond; clap.push(x); x += t.clap; }
    const xc = x, x1 = xp - t.fp, xh = x1 - t.bb - t.rs[0] - t.eb[0] - 3, xb0 = xc + t.ax.col + t.jeu + t.ecrou[0], T = xb0 + t.lb; // T : haut du corps inférieur
    const n1 = T + u.cp + 2 * u.joint; // souterrain : dessus des joints
    const C = p.sout ? n1 + u.lip + u.bloc + (p.t === 'H' ? 8 : 0) : T + t.corps.bride, X = C + p.jeu;
    const piv = X + t.base[1] + t.base[2] + 14;
    // lance
    E.part(r.lance, lance(piv - 12, c.lance), { rang: 'P', ordre: 9 });
    E.part(r.gl, goup(5.55, 25.4, piv, 0, c.goup, 'y', { spirale: true }), { suit: r.lance, dec: [-0.036, 0.034, 0] });
    E.part(r.ressDet, fondre(O.ressort((piv + 20.4) * MM, (piv + 45.8) * MM, 4.7 * MM, 0.7 * MM, 11, 'ressort', { rad: 6, tour: 18 })), { rang: 'P', ordre: 8 });
    E.part(r.detente, fondre(tour([[piv + 10.3, 0], [piv + 10.7, 0.9], [piv + 16.8, 6.7], [piv + 26.8, 6.7], [piv + 27.3, 6.2], [piv + 27.3, 5.6], [piv + 20, 5.6], [piv + 20, 0]], c.petit, { seg: 40 })), { rang: 'P', ordre: 7 });
    E.part(r.base, base(t, X, piv, c.lance), { rang: 'P', ordre: 6 });
    // boîtier, piston, ressort, guide
    const dy = t.Rc * MM + 0.016;
    E.part(r.boitier, boitier(t, X, p, c.boitier), { rang: 'P', ordre: 5 });
    E.part(r.gHaut, goup(...t.g.haut, X + t.haut, 0, c.gHaut), { suit: r.boitier, dec: [0, dy, 0] });
    E.part(r.gMil, goup(...t.g.mil, X + t.mil, 0, c.gPetit), { suit: r.boitier, dec: [0, dy, 0] });
    if (r.gBas) E.part(r.gBas, goup(...t.g.bas, X + t.bas, 0, c.gPetit), { suit: r.boitier, dec: [0, dy, 0] });
    const h = t.corps.haut, [gb, gd] = t.guide, Rg = t.Ric - 0.5;
    E.part(r.vis, fondre(pose(droit(O.vis(9.4 * MM, 31.75 * MM, 14.3 * MM, 6.2 * MM, c.vis)), [(X + h + gb + gd) * MM, 0, 0])), { rang: 'P', ordre: 4 });
    E.part(r.guide, fondre(tour([[X + h, t.ress[0] - t.ress[1] - 0.6], [X + h + gb, t.ress[0] - t.ress[1] - 0.6], [X + h + gb, Rg - 0.8], [X + h + gb + 0.8, Rg], [X + h + gb + gd - 0.8, Rg], [X + h + gb + gd, Rg - 0.8], [X + h + gb + gd, 5], [X + h, 5]], c.petit, { creux: true })), { rang: 'P', ordre: 3 });
    E.part(r.ress, fondre(O.ressort((X + t.piston[1]) * MM, (X + h + gb) * MM, t.ress[0] * MM, t.ress[1] * MM, t.ress[2], c.ress, { rad: 7 })), { rang: 'P', ordre: 2 });
    const [p0, p1, rp] = t.piston, cn = t.corps.col + 0.25, pc = X + p1 - (p1 - p0) * 0.52;
    E.part(r.piston, fondre(perce([[X + p0, rp - 1.5], [X + p0 + 1.5, rp], [pc - 2.5, rp], [pc, Rg], [X + p1 - 0.8, Rg], [X + p1, Rg - 0.8]], [[X + p0, cn], [X + p1 - 1.5, cn], [X + p1, cn + 1.5]], [F, -F].map((a) => trou(X + t.mil, a, t.g.mil[0] + 0.15, Rg)), c.petit)), { rang: 'P', ordre: 1 });
    // corps supérieur, cliquets
    const nb = T + u.cp - u.fil;
    E.part(r.corps, corpsHaut(t, X, C, p, c.corps, [nb, n1]), { rang: 'A', ordre: 9 });
    for (const s of [1, -1]) {
      const d = t.corps.haut - t.piv + t.hw + 20; // au-delà du col, dans la rangée du corps
      E.part(r.cliquet, cliquet(t, X, s, c.cliquet), { suit: r.corps, dec: [d * MM, s * 5 * MM, 0] });
      E.part(r.gCliq, goup(...t.g.cl, X + t.piv, s * t.py, c.gCliq), { suit: r.corps, dec: [(d + 61 * t.s + 14) * MM, s * 5 * MM, 0] });
    }
    if (p.sout) {
      for (let i = 1; i >= 0; i--) { // joints à lèvre, lèvre vers le câble
        const a = T + u.cp + i * u.joint, b = a + u.joint - 0.5, R = u.rj, ri = u.nez + 0.05, e = (R - ri);
        E.part(r.joint, strier(tour(O.adoucir([[a, ri], [a, R - 2.6, 1.6], [a + 2.6, R - 0.8, 1.5], [b - 5, R, 1], [b - 2.2, R - 1.4, 1], [b - 2.2, R - e * 0.36, 0.4], [b - u.joint * 0.42, R - e * 0.46, 1], [b - u.joint * 0.42, R - e * 0.56, 1], [b, R - e * 0.62, 0.8], [b, ri]], 0, 3), c.joint, { creux: true, seg: p.stries ? 120 : 56 }), R, p.stries), { rang: 'A', ordre: 7 + i });
      }
      const rc = u.rbl + 0.1, y = T + u.cp, re = u.nezc, f = T - t.nez, rb = u.nez + 0.05;
      const o = tour([[f, re - 1.8], [f + 1, re - 1.1], [T, re - 1.1], [T, rc - 1], [T + 1, rc], [y - 1, rc], [y, rc - 1], [y, rb + 1], [y - 1, rb], [y - u.fil - 2, rb], [y - u.fil - 2, 11], [f, 11]], c.coupleur, { creux: true, seg: 72 });
      E.part(r.coupleur, fondre(meplats(o, T + 1, y - 1, rc, rc * 0.905, SIX), filet(f + 1, T - 1.5, re, 2.5, 1.1, { m: c.coupleur })), { rang: 'A', ordre: 6 });
    }
    // bague indicatrice, épaulement, bille, corps inférieur, écrou, axe
    const q = T - t.nez - 13.6;
    E.part(r.bague, fondre(tour([[q, 14.2], [q + 0.6, 14.8], [q + 4, 14.8], [q + 4.8, 13.9], [q + 6.4, 13.9], [q + 7.2, 14.8], [q + 12.8, 14.8], [q + 13.4, 14.2], [q + 13.4, 11.6], [q + 12, 10.4], [q + 1.5, 10.4], [q, 11.4]], c.bague, { creux: true, seg: 48 })), { rang: 'A', ordre: 5 });
    E.part(r.epaul, fondre(anneau(T - t.tet, T, t.Ep, t.rtete + 0.05, c.epaul, 1)), { rang: 'A', ordre: 4.5 });
    E.part(r.bille, fondre(O.bille(11 * MM, 'poli', [(q - 2.2) * MM, 0, 0])), { rang: 'A', ordre: 4 });
    E.part(r.corpsBas, corpsBas(t, T, p, c.corpsBas), { rang: 'A', ordre: 3 });
    const [eh, es] = t.ecrou;
    E.part(r.ecrou, fondre(O.ecrou((xb0 - eh) * MM, xb0 * MM, es * MM, t.ax.r1 * 2 * MM, c.ecrou)), { rang: 'A', ordre: 2 });
    E.part(r.axe, axe(t, xc, x1, xh, p, c.axe), { rang: 'A', ordre: 1 });
    // clapets, rondelles, butées, palier, ressort, écrou, chapeau
    const ra = t.ax.r2 + 0.06, r3 = t.ax.r3 + 0.05;
    clap.forEach((a, i) => { E.part(r.clapet, clapet(a, t, ra), { rang: 'S', ordre: 8 + 2 * i }); E.part(r.rondelle, fondre(anneau(ron[i], ron[i] + t.rond, t.Rcap, ra, c.rondelle, 0.3)), { rang: 'S', ordre: 7 + 2 * i }); });
    const nbt = p.t === 'H' ? 2 : 1;
    for (let i = 0; i < nbt; i++) { const a = H - (i + 1) * t.bh + 0.05, b = H - i * t.bh - 0.05; E.part(r.butHaut, p.t === 'B' ? buteeB(a, b, t.bhR, ra, c.roul) : roulement(a, b, t.bhR, ra, c.roul), { rang: 'S', ordre: 6 - i * 0.5 }); }
    E.part(r.palier, palier(t, xp, p, c.palier, p.expose), { rang: 'S', ordre: 5 });
    E.part(r.butBas, buteeB(x1 - t.bb, x1 - 0.05, t.bbR, r3, c.roul, p.t === 'B' ? 12 : 14), { rang: 'S', ordre: 4 });
    const [Lr, Rr, fr, sp] = t.rs, s0 = x1 - t.bb - Lr;
    E.part(r.ressort, fondre(p.plat ? ressortPlat(s0, s0 + Lr, Rr, 9.6, 10.4, 5.6, c.ressort) : O.ressort(s0 * MM, (s0 + Lr) * MM, Rr * MM, fr * MM, sp, c.ressort, { rad: 10, tour: 32 })), { rang: 'S', ordre: 3 });
    const [he, se] = t.eb;
    E.part(r.ecrouBas, fondre(O.ecrou((s0 - he * 0.72) * MM, s0 * MM, se * MM, t.ax.r3 * 2 * MM, c.ecrouBas), tour([[s0 - he, t.ax.r3 + 0.8], [s0 - he, se / 2 - 2.6], [s0 - he * 0.72, se / 2 - 0.6], [s0 - he * 0.72, t.ax.r3 + 0.05]], c.ecrouBas, { creux: true, seg: 40 })), { rang: 'S', ordre: 2 });
    const [ch, xg, rg, ag] = chapeau(t, p, c.chapeau, c.soupape);
    E.part(r.chapeau, ch, { rang: 'S', ordre: 1 });
    E.part(r.graisseur, fondre(droit(O.graisseur(xg * MM, (rg - 0.6) * MM, ag, c.graisseur, p.t === 'B' ? 0.66 : 0.95))), { suit: r.chapeau, dec: [0, 0.002, (t.Rcap + 12) * MM] });
    E.poser(['P', 'A', 'S'], { ecart: 0.02 });
    return { view: { ...O.VUE, anchors: { shoulder: (T - t.tet) * MM, latch: (X + t.piv + 45 * t.s) * MM, top: (piv + 90) * MM } } };
  };
}

// ------------------------------------------------------------------ planches : repères de la liste, teintes et détails du dessin
const rep = (s) => Object.fromEntries(s.split(' ').map((q) => q.split(':')));
const R10 = rep('lance:1 gl:2 ressDet:3 detente:4 base:5 boitier:6 gHaut:7 gMil:8 gBas:8 vis:9 guide:10 ress:11 piston:12 corps:13 cliquet:14 gCliq:15 bague:16 epaul:17 bille:18 corpsBas:19 ecrou:20 axe:21 clapet:22 rondelle:23 butHaut:24 palier:25 butBas:26 ressort:27 ecrouBas:28 chapeau:29 graisseur:30');
const R22 = rep('lance:1 gl:2 ressDet:3 detente:4 base:5 boitier:6 gHaut:7 gMil:8 gBas:9 vis:10 guide:11 ress:12 piston:13 corps:14 cliquet:15 gCliq:16 bague:17 epaul:18 bille:19 corpsBas:20 ecrou:21 axe:22 clapet:23 rondelle:24 butHaut:25 palier:26 butBas:27 ressort:28 ecrouBas:29 chapeau:30 graisseur:31');
const R68 = rep('lance:1 gl:2 ressDet:3 detente:4 base:5 boitier:6 gHaut:7 gMil:8 gBas:8 vis:9 guide:10 ress:11 piston:12 corps:13 cliquet:14 gCliq:15 joint:16 coupleur:17 bague:18 epaul:19 bille:20 corpsBas:21 ecrou:22 axe:23 clapet:24 rondelle:25 butHaut:26 palier:27 butBas:26 ressort:28 ecrouBas:29 chapeau:30 graisseur:31');
const { gBas, ...R77 } = rep('lance:1 gl:2 ressDet:3 detente:4 base:5 boitier:6 gHaut:7 gMil:8 gBas:0 vis:9 guide:10 ress:11 piston:12 corps:13 cliquet:14 gCliq:15 joint:16 coupleur:17 bague:18 epaul:19 bille:20 corpsBas:21 ecrou:22 axe:23 clapet:24 rondelle:25 butHaut:26 palier:27 butBas:28 ressort:29 ecrouBas:30 chapeau:31 graisseur:32');
const clair = { lance: 'acier', goup: 'grisBleu', petit: 'grisBleu', boitier: 'grisBleu', corps: 'grisBleu', cliquet: 'grisBleu', gHaut: 'noir', gPetit: 'usine', gCliq: 'inox', vis: 'inox', ress: 'ressort', bague: 'usine', epaul: 'acier', corpsBas: 'acier', ecrou: 'zingueJaune', axe: 'acier', rondelle: 'acierFonce', roul: 'inox', palier: 'usine', ressort: 'vertRessort', ecrouBas: 'inox', chapeau: 'noir', soupape: 'usine', graisseur: 'laiton', coupleur: 'acierFonce', joint: 'jauneJoint' };
const sombre = { ...clair, ...Object.fromEntries('lance goup petit boitier corps gHaut gPetit gCliq vis ress bague epaul corpsBas axe roul palier ressort ecrouBas chapeau soupape'.split(' ').map((k) => [k, 'bruni'])), cliquet: 'usine', rondelle: 'inox', graisseur: 'acier' };
const sout = { ...clair, lance: 'acierFonce', gHaut: 'inox', corpsBas: 'acierFonce', epaul: 'acierFonce', axe: 'acierFonce', bague: 'acier', rondelle: 'grisBleu', roul: 'acier', palier: 'grisBleu', chapeau: 'usine', soupape: 'grisBleu', graisseur: 'acier' };

export default {
  P010: tete('P010', { t: 'B', r: R10, jeu: 5, ag: 0.42, m: clair }),
  P022: tete('P022', { t: 'N', r: R22, jeu: 0.6, ag: 0.5, encoche: true, m: sombre }),
  P039: tete('P039', { t: 'H', r: R22, jeu: 7, ag: 0.4, encoche: true, m: { ...clair, boitier: 'acier', corps: 'acier', petit: 'grisBleu' } }),
  P068: tete('P068', { t: 'B', r: R68, sout: true, jeu: 0.6, ag: 0, expose: true, m: sout }),
  P077: tete('P077', { t: 'N', r: R77, sout: true, jeu: 0.6, ag: 0, encoche: true, epaule: 29.4, Rcap: 25.7, tourne: 0.62, stries: true, m: { ...sout, chapeau: 'grisBleu' } }),
  P086: tete('P086', { t: 'H', r: R77, sout: true, jeu: 0.6, ag: 0, plat: true, m: { ...sout, petit: 'noir', ecrou: 'acier', ressort: 'teflon', ecrouBas: 'noir', palier: 'acierFonce', gHaut: 'inox' } }),
};
