// Formes communes des petits outils du groupe « serrage » (pince à sertir, core knocker, boulon d'ancrage, coupleur).
// Tout est calculé ici, en millimètres ou en pouces selon l'appelant, puis mis à l'échelle par `ech` (vers le mètre).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { creaseNormals, facesPlanes } from '../../viewer/shapes.js';

const TAU = Math.PI * 2;

/** Contour à coins arrondis : points [x, y, rayon] ; rend une liste de points [x, y] (arc tangent à chaque coin). */
export function arrondir(pts, pas = 0.22) {
  const n = pts.length, out = [];
  pts.forEach((p, i) => {
    const r = p[2] || 0, a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]], lu = Math.hypot(...u), lv = Math.hypot(...v);
    if (!r || !lu || !lv) { out.push([p[0], p[1]]); return; }
    const cu = u.map((k) => k / lu), cv = v.map((k) => k / lv), ang = Math.acos(Math.max(-1, Math.min(1, cu[0] * cv[0] + cu[1] * cv[1])));
    if (Math.PI - ang < 0.02) { out.push([p[0], p[1]]); return; }
    const t = Math.min(r / Math.tan(ang / 2), lu * 0.49, lv * 0.49), rr = t * Math.tan(ang / 2), h = rr / Math.sin(ang / 2);
    const m = [cu[0] + cv[0], cu[1] + cv[1]], lm = Math.hypot(...m), c = [p[0] + (m[0] / lm) * h, p[1] + (m[1] / lm) * h];
    const a0 = Math.atan2(p[1] + cu[1] * t - c[1], p[0] + cu[0] * t - c[0]);
    let da = Math.atan2(p[1] + cv[1] * t - c[1], p[0] + cv[0] * t - c[0]) - a0;
    da = ((da + Math.PI * 3) % TAU) - Math.PI;
    const k = Math.max(2, Math.ceil(Math.abs(da) / pas));
    for (let j = 0; j <= k; j++) out.push([c[0] + Math.cos(a0 + (da * j) / k) * rr, c[1] + Math.sin(a0 + (da * j) / k) * rr]);
  });
  return out;
}
/** Arc de cercle (degrés), bouts compris. */
export function arc(cx, cy, r, d0, d1, n = Math.max(3, Math.ceil(Math.abs(d1 - d0) / 11))) {
  return Array.from({ length: n + 1 }, (_, i) => { const a = ((d0 + ((d1 - d0) * i) / n) * Math.PI) / 180; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
}
/** Courbe lisse passant par les points. */
export const courbe = (pts, n = 24) => new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(n).map((p) => [p.x, p.y]);

/** Épaisseur découpée dans un contour [x, y], de z0 à z1, arêtes adoucies de b ; trous [x, y, r] ou contours. */
export function prisme(pts, z0, z1, b = 0.8, trous = [], ech = 0.001, bseg = 2) {
  const q = pts.filter((p, i) => { const o = pts[(i + 1) % pts.length]; return Math.hypot(p[0] - o[0], p[1] - o[1]) > 1e-3; });
  const f = new THREE.Shape(q.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const t of trous) f.holes.push(new THREE.Path((Array.isArray(t[0]) ? t : arc(t[0], t[1], t[2], 360, 12, 29)).map(([x, y]) => new THREE.Vector2(x, y))));
  const g = facesPlanes(new THREE.ExtrudeGeometry(f, { depth: z1 - z0 - 2 * b, bevelEnabled: b > 0, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: bseg, steps: 1 }));
  g.translate(0, 0, z0 + b);
  g.scale(ech, ech, ech);
  return creaseNormals(g, 0.6);
}

/** Grille de sommets (rangs × tour fermé) en surface lisse ; bouts : 0 ouvert, 1 bouché à plat. */
export function grille(rangs, { ech = 0.001, bouts = [1, 1], crease = 0.75 } = {}) {
  const pos = [], m = rangs[0].length;
  const tri = (a, b, c) => { for (const p of [a, b, c]) pos.push(p[0] * ech, p[1] * ech, p[2] * ech); };
  for (let i = 0; i < rangs.length - 1; i++) for (let j = 0; j < m; j++) {
    const k = (j + 1) % m, a = rangs[i][j], b = rangs[i][k], c = rangs[i + 1][j], d = rangs[i + 1][k];
    tri(a, b, c); tri(b, d, c);
  }
  [[rangs[0], bouts[0], 1], [rangs[rangs.length - 1], bouts[1], 0]].forEach(([r, on, inv]) => {
    if (!on) return;
    const c = r.reduce((t, p) => [t[0] + p[0] / m, t[1] + p[1] / m, t[2] + p[2] / m], [0, 0, 0]);
    for (let j = 0; j < m; j++) { const k = (j + 1) % m; if (inv) tri(c, r[k], r[j]); else tri(c, r[j], r[k]); }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.userData.edgeAngle = 55;
  return creaseNormals(g, crease);
}

/** Surface autour de X : r(x, a) aux abscisses xs. */
export function autourX(xs, r, seg = 40, o = {}) {
  return grille(xs.map((x) => Array.from({ length: seg }, (_, j) => { const a = (j / seg) * TAU, q = typeof r === 'function' ? r(x, a) : r; return [x, Math.cos(a) * q, Math.sin(a) * q]; })), o);
}
/** Solide de révolution autour de X, profil [[x, r], …] parcouru dans le sens des x croissants pour une face extérieure ; ferme : profil bouclé (tube). */
export function tour(profil, seg = 48, { ferme = false, ...o } = {}) {
  const p = ferme ? [...profil, profil[0]] : profil;
  return grille(p.map(([x, r]) => Array.from({ length: seg }, (_, j) => { const a = (j / seg) * TAU; return [x, Math.cos(a) * r, Math.sin(a) * r]; })), { bouts: ferme ? [0, 0] : [1, 1], crease: 0.45, ...o });
}

/** Corps balayé dans le plan (x, y) : axe [[x, y], …], section(t, i) → [[u, z], …] (u : à droite de la marche). */
export function balaye(axe, section, o = {}) {
  const n = axe.length;
  return grille(axe.map((p, i) => {
    const a = axe[Math.max(0, i - 1)], b = axe[Math.min(n - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = (b[1] - a[1]) / l, ny = -(b[0] - a[0]) / l;
    return section(i / (n - 1), i).slice().reverse().map(([u, z, v = 0]) => [p[0] + nx * u - ny * v, p[1] + ny * u + nx * v, z]);
  }), o);
}

/** Tube rond le long d'une courbe 3D (points THREE ou [x, y, z]). */
export function rond(pts, r, { n = 60, seg = 16, ech = 0.001, lisse = true, bouts = [1, 1], ovale = [1, 1] } = {}) {
  const V = pts.map((p) => new THREE.Vector3(...p));
  const c = lisse ? new THREE.CatmullRomCurve3(V, false, 'centripetal') : null, P = lisse ? c.getSpacedPoints(n) : V, m = P.length;
  let N = null;
  return grille(P.map((p, i) => {
    const T = P[Math.min(m - 1, i + 1)].clone().sub(P[Math.max(0, i - 1)]).normalize();
    if (!N) N = Math.abs(T.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    N = N.clone().addScaledVector(T, -N.dot(T)).normalize();
    const B = T.clone().cross(N), q = typeof r === 'function' ? r(i / (m - 1)) : r;
    return Array.from({ length: seg }, (_, j) => { const a = (j / seg) * TAU, v = p.clone().addScaledVector(N, Math.cos(a) * q * ovale[0]).addScaledVector(B, Math.sin(a) * q * ovale[1]); return [v.x, v.y, v.z]; });
  }), { ech, bouts });
}

/** Filet hélicoïdal vrai autour de X, de x0 à x1 : sommet r, fond r − h ; fuite : longueur où le filet s'efface à chaque bout. */
export function filet(r, h, pas, x0, x1, { seg = 32, parPas = 6, fuite = [pas, pas], plat = 0.18, bouts = [1, 1], ech = 0.001 } = {}) {
  const n = Math.max(2, Math.round(((x1 - x0) / pas) * parPas));
  const xs = Array.from({ length: n + 1 }, (_, i) => x0 + ((x1 - x0) * i) / n);
  return autourX(xs, (x, a) => {
    const f = (((x / pas - a / TAU) % 1) + 1) % 1, v = Math.min(1, Math.max(0, (Math.abs(f - 0.5) * 2 - plat) / (1 - 2 * plat)));
    const k0 = fuite[0] ? Math.min(1, (x - x0) / fuite[0]) : 1, k1 = fuite[1] ? Math.min(1, (x1 - x) / fuite[1]) : 1;
    // Entrée : chanfrein (le sommet baisse) ; sortie : le fond remonte.
    return Math.min(r - h * v, r - h * (1 - k0)) * k1 + (1 - k1) * r;
  }, seg, { ech, bouts, crease: 1.1 });
}

/** Six-pans autour de Z, de z = 0 à h, chanfrein conique sur le dessus (et le dessous) ; trou facultatif. */
export function sixPans(plats, h, { dessous = false, trou = 0, ech = 0.001, seg = 60 } = {}) {
  const ap = plats / 2, rc = ap * 0.95, t30 = Math.tan(Math.PI / 6);
  const R = (a) => ap / Math.cos(((a + Math.PI / 6) % (Math.PI / 3)) - Math.PI / 6);
  const anneau = (f) => Array.from({ length: seg }, (_, j) => { const a = (j / seg) * TAU, [q, z] = f(R(a)); return [Math.cos(a) * q, Math.sin(a) * q, z]; });
  const rangs = [];
  if (trou) rangs.push(anneau(() => [trou, h * 0.12]), anneau(() => [trou * 1.12, 0]));
  if (dessous) rangs.push(anneau(() => [rc, 0]), anneau((q) => [q, (q - rc) * t30])); else rangs.push(anneau((q) => [q, 0]));
  rangs.push(anneau((q) => [q, h - (q - rc) * t30]), anneau(() => [rc, h]));
  if (trou) rangs.push(anneau(() => [trou * 1.12, h]), anneau(() => [trou, h * 0.88]), anneau(() => [trou, h * 0.12]));
  return grille(rangs, { ech, bouts: trou ? [0, 0] : [1, 1], crease: 0.4 });
}

/** Maillages d'une même matière réunis dans un groupe. */
export function piece(...paires) {
  const g = new THREE.Group();
  for (const [geo, m] of paires) g.add(new THREE.Mesh(geo, m));
  return g;
}
export const versZ = (geo) => geo.rotateY(-Math.PI / 2); // axe X → axe Z
export const placer = (geo, x, y, z) => geo.translate(x, y, z);

/** Applique une matrice à une géométrie non indexée ; si elle retourne l'espace (miroir), les triangles sont retournés aussi. */
export function cuire(g, m) {
  g.applyMatrix4(m);
  if (m.determinant() < 0) for (const k of Object.keys(g.attributes)) {
    const { array: a, itemSize: n } = g.attributes[k];
    for (let i = 0; i < a.length; i += 3 * n) for (let j = 0; j < n; j++) { const t = a[i + n + j]; a[i + n + j] = a[i + 2 * n + j]; a[i + 2 * n + j] = t; }
  }
  return g;
}
/** Réunit en un seul maillage les géométries d'une même matière (enfants directs, déjà en place). */
export function fondre(obj) {
  const par = new Map(), g = new THREE.Group();
  for (const o of obj.children) { const l = par.get(o.material); const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry; if (l) l.push(q); else par.set(o.material, [q]); }
  for (const [m, l] of par) { const f = l.length > 1 ? mergeGeometries(l) : l[0]; f.userData.edgeAngle = 55; g.add(new THREE.Mesh(f, m)); }
  g.userData = obj.userData;
  return g;
}
