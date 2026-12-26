// Petites fabriques du groupe « cabine » : boulonnerie partagée, cintres, métal déployé, coussins, matières du poste.
import { THREE, S, G, T, P, C, PI, V, geoDe, fondre, gaine, pliage, tx as tx0, ty as ty0, tz as tz0, versAxe } from '../commun.js';
import { mat, withFinish } from '../../../viewer/materials.js';
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';

const cache = new Map();
/** Facettes demandées (1 : feuille vue seule ; moins : machine entière). */
export const qualite = () => { const q = S.setQuality(1); S.setQuality(q); return q; };
export const memo = (k, f) => { const c = k.startsWith('m:') ? k : `${k}@${qualite()}`; if (!cache.has(c)) cache.set(c, f()); return cache.get(c); };
const matiere = (nom, p, fin, reg) => memo(`m:${nom}`, () => { const m = new THREE.MeshPhysicalMaterial({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, metalness: 0, ...p }); m.name = nom; return withFinish(m, fin, reg); });
export const Q = {
  get vinyle() { return matiere('vinyleSiege', { color: 0x222326, roughness: 0.52, clearcoat: 0.12, clearcoatRoughness: 0.6 }, 'rubber', { fine: 0.09, fs: 60, tint: 0.06 }); },
  get plastique() { return matiere('plastiqueSiege', { color: 0x2b2d30, roughness: 0.62 }, 'plastic', { fine: 0.09, fs: 45 }); },
  get sangle() { return matiere('sangle', { color: 0x35373a, roughness: 0.88 }, 'rubber', { fine: 0.2, fs: 90 }); },
  get antiderapant() { return matiere('antiderapant', { color: 0x1d1d1d, roughness: 0.98 }, 'rubber', { fine: 0.5, fs: 120 }); },
  get extincteur() { return matiere('rougeExtincteur', { color: 0xb80f17, roughness: 0.3, clearcoat: 0.8, clearcoatRoughness: 0.15 }, 'paint', { fine: 0.02 }); },
};

// ------------------------------------------------ boulonnerie : une géométrie par taille, posée face d'appui en p, tête vers d
const maille = (g, m) => new THREE.Mesh(g, typeof m === 'string' ? mat(m) : m);
export const boulonGeo = (d, L) => memo(`b${d}/${L}`, () => geoDe(T(S.cyl(d * 0.866, d * 0.64, 'zinc', { seg: 6 }), [0, d * 0.32, 0]), T(S.cyl(d / 2, L, 'zinc', { seg: 10 }), [0, -L / 2, 0])));
export const bombeeGeo = (d, L) => memo(`bh${d}/${L}`, () => geoDe(S.lathe([[0, 0], [d * 0.95, 0], [d * 0.9, d * 0.2], [d * 0.62, d * 0.46], [d * 0.34, d * 0.54], [d * 0.3, d * 0.25], [0, d * 0.25]], 'zinc', { seg: 16 }), T(S.cyl(d / 2, L, 'zinc', { seg: 10 }), [0, -L / 2, 0])));
export const creuseGeo = (d, L) => memo(`bs${d}/${L}`, () => geoDe(S.lathe([[0, 0], [d * 0.75, 0], [d * 0.75, d * 0.9], [d * 0.68, d], [d * 0.42, d], [d * 0.38, d * 0.45], [0, d * 0.45]], 'zinc', { seg: 16 }), T(S.cyl(d / 2, L, 'zinc', { seg: 10 }), [0, -L / 2, 0])));
export const rondelleGeo = (d, t = 0.0025, D = 2.1) => memo(`r${d}/${t}/${D}`, () => geoDe(S.lathe([[d * 0.53, 0], [(d * D) / 2, 0], [(d * D) / 2, t], [d * 0.53, t]], 'zinc', { seg: 14 })));
export const ecrouGeo = (d) => memo(`n${d}`, () => geoDe(T(S.cyl(d * 0.866, d * 0.95, 'zinc', { seg: 6 }), [0, d * 0.475, 0]), S.lathe([[d * 0.68, d * 0.9], [d * 0.62, d * 1.12], [d * 0.5, d * 1.12], [d * 0.5, d * 1.3], [0, d * 1.3]], 'zinc', { seg: 12 })));
export function pose1(geo, p, d, m = 'zinc') { const o = maille(geo, m); versAxe(p, d).decompose(o.position, o.quaternion, o.scale); return o; }
/** Un objet par exemplaire : liste de [point, direction], éclatés de k mètres selon leur direction. */
export function serie(api, ref, geo, liste, k = 0.1, m = 'zinc') {
  liste.forEach(([p, d], i) => { const v = V(d).normalize().multiplyScalar(k); api.part(ref, pose1(geo, p, d, m), v.toArray(), { noLabel: i > 0 }); });
}

// ------------------------------------------------ tôles
/** Trous ronds en polygones légers (10 côtés pour un trou de boulon, 20 pour une grande ouverture). */
const legers = (o) => (o?.trous ? { ...o, trous: o.trous.map((h) => (Array.isArray(h[0]) ? h : Array.from({ length: h[2] < 0.012 ? 10 : 20 }, (_, i, N = h[2] < 0.012 ? 10 : 20) => [h[0] + h[2] * Math.cos((i / N) * 2 * PI), h[1] + h[2] * Math.sin((i / N) * 2 * PI)]))) } : o);
export const tx = (p, e, m, o) => tx0(p, e, m, legers(o));
export const ty = (p, e, m, o) => ty0(p, e, m, legers(o));
export const tz = (p, e, m, o) => tz0(p, e, m, legers(o));
/** Arc de pliage (Bézier) du point A au point B, sommet S. */
export const cintre = (A, Sx, B, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, s = 1 - t; return [s * s * A[0] + 2 * s * t * Sx[0] + t * t * B[0], s * s * A[1] + 2 * s * t * Sx[1] + t * t * B[1]]; });
/** Ruban de tôle : ligne moyenne (z, y), épaisseur t, de x0 à x1. */
export const ruban = (ligne, t, x0, x1, m = C.rouge) => tx(pliage(ligne, t, 0), x1 - x0, m, { x: (x0 + x1) / 2 });
/** Polygone convexe (sens direct ou non) rétréci de e. */
export function retrait(pts, e) {
  let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; });
  const s = Math.sign(a), n = pts.length;
  const lignes = pts.map((p, i) => { const q = pts[(i + 1) % n], l = Math.hypot(q[0] - p[0], q[1] - p[1]); const nx = (-(q[1] - p[1]) / l) * s, ny = ((q[0] - p[0]) / l) * s; return [p[0] + nx * e, p[1] + ny * e, (q[0] - p[0]) / l, (q[1] - p[1]) / l]; });
  return pts.map((_, i) => { const [x, y, u, v] = lignes[(i + n - 1) % n], [X, Y, U, W] = lignes[i], d = u * W - v * U; const t = ((X - x) * W - (Y - y) * U) / d; return [x + u * t, y + v * t]; });
}
/** Paroi plane verticale de a à b (x, z), dessous ya → yb, dessus yh, épaisseur t. */
export function mur(a, b, ya, yb, yh, t = 0.005, m = C.rouge) {
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  const o = S.extrude([[0, ya], [L, yb], [L, yh], [0, yh]], t, m);
  return T(o, [a[0], 0, a[1]], [0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0]);
}
/**
 * Métal déployé dans le plan (u, y), centré : losanges de pas pu × pv, brin e × f. Chaque rangée est un brin en zigzag
 * qui touche ses voisins aux nœuds ; légère torsion du brin hors du plan.
 */
export function deploye(w, h, { pu = 0.07, pv = 0.054, e = 0.0045, f = 0.005, m = C.noir } = {}) {
  const g = memo(`dep${w}/${h}/${pu}/${pv}`, () => {
    const nu = Math.round((w / pu) * 2), nv = Math.round((h / pv) * 2), du = w / nu, dv = h / nv, pos = [], idx = [];
    for (let j = 0; j < nv; j++) {
      const base = pos.length / 3;
      for (let i = 0; i <= nu; i++) {
        const u = -w / 2 + i * du, haut = (i + j) % 2, y = -h / 2 + (j + haut) * dv, w0 = haut ? 0.0022 : -0.0022;
        pos.push(u, y - e / 1.3, w0, u, y, w0 - f * 0.6, u, y + e / 1.3, w0 + (haut ? f * 0.5 : -f * 0.1));
        if (i) for (let k = 0; k < 3; k++) { const a = base + (i - 1) * 3 + k, b = base + (i - 1) * 3 + ((k + 1) % 3), c = a + 3, d = b + 3; idx.push(a, b, c, b, d, c); }
      }
      const z = base + nu * 3; idx.push(base, base + 2, base + 1, z, z + 1, z + 2);   // bouts du brin fermés
    }
    let q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); q.setIndex(idx); q = q.toNonIndexed(); q.computeVertexNormals(); q.userData.edgeAngle = 89; return q;
  });
  const o = maille(g, m); o.userData.noEdges = true; return o;
}
/** Coussin : boîte w × h × d (x, y, z) à arêtes rondes r, déformée par fn(v) ; normales lisses. */
export function coussin(w, h, d, r, fn = null, m = Q.vinyle, [nx, ny, nz] = [12, 6, 12]) {
  let g = new THREE.BoxGeometry(w, h, d, nx, ny, nz); g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-5);
  const p = g.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3(), I = [w / 2 - r, h / 2 - r, d / 2 - r];
  // Les rangs du bord suivent l'arrondi à angles égaux (deux ou trois par quart de tour).
  const ser = (t, H, n) => { const u = Math.round((1 - Math.abs(t / H)) * (n / 2)), k = n >= 12 ? 3 : 2, s = Math.sign(t); return u <= k ? s * (H - r + r * Math.tan(((k - u) / k) * (PI / 4))) : (t / H) * ((H - r) / (1 - (2 * k) / n)); };
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); v.set(ser(v.x, w / 2, nx), ser(v.y, h / 2, ny), ser(v.z, d / 2, nz));
    q.set(...v.toArray().map((c, k) => Math.max(-I[k], Math.min(I[k], c)))); v.sub(q); if (v.length() > 1e-6) v.setLength(r); v.add(q);
    if (fn) fn(v); p.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals(); return maille(g, m);
}
/** Attache de capot en caoutchouc (Hood Fastener) : debout selon Y, face +Z, poignée en T en haut. */
export const attache = () => { const g = memo('attache', () => fondre(
  T(S.box(0.034, 0.03, 0.012, 'zinc'), [0, -0.075, 0.006]), T(S.cyl(0.0045, 0.044, 'zinc', { axis: 'x', seg: 8 }), [0, -0.07, 0.016]),
  T(S.extrude([[-0.011, -0.075], [0.011, -0.075], [0.016, 0.03], [0.019, 0.045], [0.014, 0.078], [-0.014, 0.078], [-0.019, 0.045], [-0.016, 0.03]], 0.011, 'rubber', { bevel: 0 }), [0, 0, 0.019]),
  T(S.cyl(0.0052, 0.072, 'zinc', { axis: 'x', seg: 8 }), [0, 0.058, 0.019]), T(S.cyl(0.0085, 0.02, 'rubber', { axis: 'x', seg: 8 }), [0, 0.058, 0.019]),
  T(S.box(0.026, 0.022, 0.014, 'zinc'), [0, 0.03, 0.007]),
)); return g.clone(); };
/** Cordon de soudure léger (tôles vues à un mètre) : bourrelet à écailles, un anneau par largeur de cordon. */
export function cordon(pts, e = 0.007, m = C.rouge) {
  if (m === C.rouge) m = C.cordon;   // un ton plus sombre que la tôle : le cordon se lit comme une ligne
  const pos = [], idx = [], A = pts.map(V), k = qualite() < 1 ? 3 : 5, pas = qualite() < 1 ? 6 : 2.6; let j = 0;
  const h = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3();
  for (let q = 0; q < A.length - 1; q++) {
    const d = A[q + 1].clone().sub(A[q]), L = d.length(), n = Math.max(2, Math.round(L / (e * pas))); d.normalize();
    h.set(0, 1, 0); if (Math.abs(d.y) > 0.9) h.set(1, 0, 0); u.crossVectors(d, h).normalize(); w.crossVectors(d, u);
    const base = pos.length / 3;
    for (let i = 0; i <= n; i++) { const r = (e / 2) * (i % 2 ? 1.12 : 0.86), o = A[q].clone().addScaledVector(d, (L * i) / n); for (j = 0; j < k; j++) { const a = (j / k) * 2 * PI, c = Math.cos(a) * r, s = Math.sin(a) * r; pos.push(o.x + u.x * c + w.x * s, o.y + u.y * c + w.y * s, o.z + u.z * c + w.z * s); if (i < n) { const b = base + i * k + j, f = base + i * k + ((j + 1) % k); idx.push(b, f, b + k, f, f + k, b + k); } } }
    if (k > 3) for (let i = 1; i < k - 1; i++) { const z = base + n * k; idx.push(base, base + i + 1, base + i, z, z + i, z + i + 1); }   // les deux bouts
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); g.userData.edgeAngle = 89;
  return maille(g, m);
}
export { P, fondre, PI };

/** Câble à deux manchons moulés : points de passage, rayon ; chaque manchon ferme le bout et entre dans l'appareil. */
export function cable(pts, r, o = {}) {
  const n = pts.length, v = (q) => new THREE.Vector3(...q), man = (p, q) => { const m = S.lathe([[0, -5 * r], [r * 1.3, -5 * r], [r * 1.42, -4.5 * r], [r * 1.42, r * 0.8], [r * 1.1, r * 1.2], [0, r * 1.2]], o.m || 'black', { seg: 10 }); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v(p).sub(v(q)).normalize()); m.position.set(...p); return m; };
  return G(gaine(pts, r, 'hose', { radial: 8, ...o }), man(pts[0], pts[1]), man(pts[n - 1], pts[n - 2]));
}
