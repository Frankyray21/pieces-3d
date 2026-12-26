// Formes de tôlerie partagées par la boîte à lunch et le coffre à outils refaits à neuf (mètres, Y vers le haut).
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as S from '../../viewer/shapes.js';
import { mat, withFinish } from '../../viewer/materials.js';

export { S, THREE };
export const PI = Math.PI;

/** Matière propre au modèle, avec la finition `fin` de la palette et ses réglages. */
export function matiere(nom, p, fin, reglages = null) {
  const Cl = 'clearcoat' in p ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const m = new Cl({ metalness: 0, roughness: 0.5, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...p });
  m.name = nom;
  return withFinish(m, fin, reglages);
}

/** Pose un objet dans un groupe : position, rotation (radians). */
export function pose(o, p = [0, 0, 0], r = null) {
  const g = new THREE.Group();
  g.add(o);
  g.position.set(...p);
  if (r) g.rotation.set(...r);
  return g;
}

/** Fusionne des objets : un maillage par matière. */
export function fus(...objs) {
  const r = new THREE.Group();
  objs.flat(Infinity).filter(Boolean).forEach((o) => r.add(o));
  r.updateMatrixWorld(true);
  const par = new Map();
  r.traverse((o) => {
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv', 'aEtat'].includes(k)) g.deleteAttribute(k); // aEtat : état d'usure (core-knocker/atelier.js)
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(o.matrixWorld);
    if (o.matrixWorld.determinant() < 0) g = retourner(g);
    if (!par.has(o.material)) par.set(o.material, []);
    par.get(o.material).push(g);
  });
  const out = new THREE.Group();
  for (const l of par.values()) if (l.some((g) => g.attributes.aEtat)) for (const g of l) if (!g.attributes.aEtat) g.setAttribute('aEtat', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 4), 4));
  for (const [m, l] of par) out.add(new THREE.Mesh(l.length > 1 ? mergeGeometries(l) : l[0], m));
  return out;
}

/** Remet à l'endroit les triangles d'une géométrie symétrisée. */
function retourner(g) {
  for (const a of Object.values(g.attributes)) {
    const n = a.itemSize, t = a.array;
    for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) { const x = t[(i + 1) * n + k]; t[(i + 1) * n + k] = t[(i + 2) * n + k]; t[(i + 2) * n + k] = x; }
  }
  return g;
}

/** Ligne brisée [x, y, r?] aux coins arrondis ; ferme : contour fermé. */
export function arrondi(pts, r0 = 0, { ferme = true, n = 5 } = {}) {
  const out = [], N = pts.length;
  for (let i = 0; i < N; i++) {
    const [x, y, r = r0] = pts[i];
    if (!r || (!ferme && (i === 0 || i === N - 1))) { out.push([x, y]); continue; }
    const A = pts[(i + N - 1) % N], B = pts[(i + 1) % N];
    const la = Math.hypot(A[0] - x, A[1] - y), lb = Math.hypot(B[0] - x, B[1] - y);
    const u = [(A[0] - x) / la, (A[1] - y) / la], v = [(B[0] - x) / lb, (B[1] - y) / lb];
    const c = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
    if (c > 3.12) { out.push([x, y]); continue; }
    const d = Math.min(r / Math.tan(c / 2), la * 0.48, lb * 0.48), rr = d * Math.tan(c / 2), h = Math.hypot(d, rr);
    const lm = Math.hypot(u[0] + v[0], u[1] + v[1]), cx = x + ((u[0] + v[0]) / lm) * h, cy = y + ((u[1] + v[1]) / lm) * h;
    const a0 = Math.atan2(y + u[1] * d - cy, x + u[0] * d - cx);
    let da = Math.atan2(y + v[1] * d - cy, x + v[0] * d - cx) - a0;
    while (da > PI) da -= 2 * PI;
    while (da < -PI) da += 2 * PI;
    for (let k = 0; k <= n; k++) out.push([cx + Math.cos(a0 + (da * k) / n) * rr, cy + Math.sin(a0 + (da * k) / n) * rr]);
  }
  return out;
}
export const rect = (x0, y0, x1, y1, r = 0, n = 5) => arrondi([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, { n });
export const cercle = (cx, cy, r, n = 32, a0 = 0, a1 = 2 * PI) => Array.from({ length: n + (a1 - a0 > 6.28 ? 0 : 1) }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });

/** Contour d'une bande d'épaisseur t suivant la ligne moyenne pts (tôle pliée vue par la tranche). */
export function bande(pts, t) {
  const g = [], d = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[Math.min(pts.length - 1, i + 1)];
    const n1 = nrm(a, b) || nrm(b, c), n2 = nrm(b, c) || n1;
    const mx = n1[0] + n2[0], my = n1[1] + n2[1], k = t / (mx * mx + my * my) ;
    g.push([b[0] + mx * k, b[1] + my * k]); d.push([b[0] - mx * k, b[1] - my * k]);
  }
  return [...d, ...g.reverse()];
}
const nrm = (a, b) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return l < 1e-9 ? null : [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; };

/**
 * Tôle pliée : ligne moyenne [z, y, r?] (r : rayon du pli), épaisseur t, extrudée selon X sur la longueur L (centrée).
 */
export function pliee(pts, t, L, m, r = 0) {
  const o = S.extrude(bande(arrondi(pts, r, { ferme: false, n: 6 }), t), L, m);
  o.rotation.y = -PI / 2; // x du profil → z
  return fus(o);
}

/** Maillage à partir de triangles bruts, normales lissées sous l'angle `pli`. */
export function maillage(pos, m, pli = 0.6) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  return new THREE.Mesh(S.creaseNormals(g, pli), mat(m));
}

/**
 * Peau tendue entre des anneaux fermés de même nombre de points [x, y, z] ; bouts fermés en éventail. Les anneaux peuvent
 * tourner dans un sens ou dans l'autre : le volume signé, bouts compris, dit où est le dehors, et les triangles le suivent.
 */
export function peau(anneaux, m, { pli = 0.6, bouts = [true, true] } = {}) {
  const pos = [], N = anneaux[0].length;
  let vol = 0;
  const tri = (a, b, c, garde = true) => {
    vol += a[0] * (b[1] * c[2] - b[2] * c[1]) + a[1] * (b[2] * c[0] - b[0] * c[2]) + a[2] * (b[0] * c[1] - b[1] * c[0]);
    if (garde) pos.push([a, b, c]);
  };
  for (let i = 0; i < anneaux.length - 1; i++) for (let j = 0; j < N; j++) {
    const A = anneaux[i][j], B = anneaux[i][(j + 1) % N], C = anneaux[i + 1][j], D = anneaux[i + 1][(j + 1) % N];
    tri(A, B, D); tri(A, D, C);
  }
  const centre = (r) => [0, 1, 2].map((k) => r.reduce((s, p) => s + p[k], 0) / N);
  const a = anneaux[0], z = anneaux.at(-1), ca = centre(a), cz = centre(z);
  for (let j = 0; j < N; j++) {
    tri(ca, a[(j + 1) % N], a[j], bouts[0]);
    tri(cz, z[j], z[(j + 1) % N], bouts[1]);
  }
  return maillage(pos.flatMap(([p, q, r]) => (vol < 0 ? [...p, ...r, ...q] : [...p, ...q, ...r])), m, pli);
}

/** Lame pliée : stations { p: [y, z], w: demi-largeur } dans le plan YZ, largeur selon X, épaisseur t aux bords cassés. */
export function lame(st, t, m, x = 0) {
  const e = t * 0.3;
  return peau(st.map((s, i) => {
    const a = st[Math.max(0, i - 1)].p, b = st[Math.min(st.length - 1, i + 1)].p, n = nrm(a, b);
    const pt = (u, h) => [x + u, s.p[0] + n[0] * h, s.p[1] + n[1] * h];
    const w = s.w, h = t / 2;
    return [pt(-w + e, -h), pt(w - e, -h), pt(w, -h + e), pt(w, h - e), pt(w - e, h), pt(-w + e, h), pt(-w, h - e), pt(-w, -h + e)];
  }), m, { pli: 0.5 });
}

/** Contour décalé vers l'intérieur de d (contour dense, sens direct). */
export function retrait(pts, d) {
  const N = pts.length;
  return pts.map((p, i) => {
    const a = nrm(pts[(i + N - 1) % N], p), b = nrm(p, pts[(i + 1) % N]);
    const n1 = a || b, n2 = b || a, mx = n1[0] + n2[0], my = n1[1] + n2[1], k = (2 * d) / Math.max(0.6, mx * mx + my * my);
    return [p[0] + mx * k, p[1] + my * k];
  });
}

/**
 * Plaque emboutie sur le plan XY : bord roulé de rayon r jusqu'au dessus plat à z = h. trous : [x, y, r] ;
 * chaque trou reçoit une cuvette de profondeur `cuv` et, si riv > 0, une tête de rivet bombée de rayon riv.
 */
export function emboutie(contour, h, r, m, { trous = [], cuv = 0, riv = 0, n = 5, mRiv = m } = {}) {
  const pos = [], N = contour.length, rings = [contour.map(([x, y]) => [x, y, 0])];
  for (let k = 0; k <= n; k++) { const a = (k / n) * PI / 2; rings.push(retrait(contour, r * (1 - Math.cos(a))).map(([x, y]) => [x, y, h - r + r * Math.sin(a)])); }
  for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < N; j++) {
    const A = rings[i][j], B = rings[i][(j + 1) % N], C = rings[i + 1][j], D = rings[i + 1][(j + 1) % N];
    pos.push(...A, ...B, ...D, ...A, ...D, ...C);
  }
  const haut = rings.at(-1), sh = new THREE.Shape(haut.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [x, y, q] of trous) sh.holes.push(new THREE.Path(cercle(x, y, q, 28).reverse().map(([a, b]) => new THREE.Vector2(a, b))));
  const cg = new THREE.ShapeGeometry(sh).toNonIndexed(), cp = cg.attributes.position;
  for (let i = 0; i < cp.count; i++) pos.push(cp.getX(i), cp.getY(i), h);
  const out = [maillage(pos, m, 0.7)];
  for (const [x, y, q] of trous) {
    if (cuv) out.push(pose(S.lathe([[0, h - cuv], [q * 0.72, h - cuv], [q * 0.9, h - cuv * 0.6], [q, h]].reverse(), m, { axis: 'z', seg: 28 }), [x, y, 0]));
    if (riv) out.push(tete(riv, [x, y, h - cuv], mRiv));
  }
  return fus(out);
}

/** Tête de rivet bombée (axe Z), assise en p. */
export function tete(r, p, m, bombe = 0.62) {
  const pr = [];
  for (let i = 0; i <= 7; i++) { const a = (i / 7) * PI / 2; pr.push([r * Math.cos(a), r * bombe * Math.sin(a)]); }
  const o = fus(S.lathe(pr, m, { axis: 'z', seg: 24 }));
  o.children.forEach((c) => { c.geometry = S.creaseNormals(c.geometry, 0.8); });
  return pose(o, p);
}

/** Tige à section elliptique (a(s) dans le plan XY, b(s) selon Z) le long d'un chemin plan [x, y]. */
export function tigePlate(ch, a, b, m, seg = 20) {
  const L = [0];
  for (let i = 1; i < ch.length; i++) L.push(L[i - 1] + Math.hypot(ch[i][0] - ch[i - 1][0], ch[i][1] - ch[i - 1][1]));
  return peau(ch.map((p, i) => {
    const n = nrm(ch[Math.max(0, i - 1)], ch[Math.min(ch.length - 1, i + 1)]), s = L[i] / L.at(-1), A = a(s), B = b(s);
    return Array.from({ length: seg }, (_, j) => { const t = (j / seg) * 2 * PI, u = Math.cos(t) * A, w = -Math.sin(t) * B; return [p[0] + n[0] * u, p[1] + n[1] * u, w]; });
  }), m, { pli: 0.9 });
}

/** Courbe lisse (Catmull-Rom centripète) passant par des points [x, y]. */
export const courbe = (pts, n = 40) => new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(n).map((p) => [p.x, p.y]);

/** Densifie une ligne brisée (pas au plus `pas`). */
export function dense(pts, pas) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const a = pts[i - 1], b = pts[i], n = Math.max(1, Math.ceil(Math.hypot(...b.map((v, k) => v - a[k])) / pas));
    for (let k = 1; k <= n; k++) out.push(a.map((v, j) => v + ((b[j] - v) * k) / n));
  }
  return out;
}

/** Tôle peinte de deux couleurs : m1 du côté de la direction `dir` et sur la tranche, m2 de l'autre côté. */
export function bicolore(objet, dir, m1, m2, seuil = -0.6) {
  const src = fus(objet), d = new THREE.Vector3(...dir).normalize(), out = new THREE.Group();
  for (const o of src.children) {
    const g = o.geometry, P = g.attributes.position, A = [[], []], v = [0, 1, 2].map(() => new THREE.Vector3()), n = new THREE.Vector3(), w = new THREE.Vector3();
    for (let i = 0; i < P.count; i += 3) {
      v.forEach((q, k) => q.fromBufferAttribute(P, i + k));
      n.crossVectors(w.subVectors(v[1], v[0]), v[2].clone().sub(v[0])).normalize();
      A[n.dot(d) < seuil ? 1 : 0].push(i, i + 1, i + 2);
    }
    A.forEach((ids, k) => {
      if (!ids.length) return;
      const q = new THREE.BufferGeometry();
      for (const nom of ['position', 'normal', 'uv']) {
        const a = g.attributes[nom], t = new Float32Array(ids.length * a.itemSize);
        ids.forEach((id, i) => { for (let c = 0; c < a.itemSize; c++) t[i * a.itemSize + c] = a.array[id * a.itemSize + c]; });
        q.setAttribute(nom, new THREE.BufferAttribute(t, a.itemSize));
      }
      out.add(new THREE.Mesh(q, mat(k ? m2 : m1)));
    });
  }
  return out;
}
