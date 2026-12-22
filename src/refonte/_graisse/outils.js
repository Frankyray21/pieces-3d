// Commun aux petits objets du groupe « graisse » : tournage fin (congés, moletages, six-pans chanfreinés) et matières
// cuites point par point (teinte, rugosité, part de métal) sur le développé de la pièce : crasse, rouille et métal nu
// tombent là où la photo les montre. Aucune dépendance au navigateur (textures de données).
import * as THREE from 'three';
import { creaseNormals } from '../../viewer/shapes.js';
import { withFinish } from '../../viewer/materials.js';

export const MM = 0.001;
export const TAU = Math.PI * 2;
export const borne = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const doux = (a, b, v) => { const t = borne((v - a) / (b - a)); return t * t * (3 - 2 * t); };
export const mel = (a, b, t) => a + (b - a) * t;
/** Mélange de deux teintes [r, v, b] (0 à 255). */
export const teinte = (a, b, t) => [mel(a[0], b[0], t), mel(a[1], b[1], t), mel(a[2], b[2], t)];

/** Suite pseudo-aléatoire à graine fixe. */
export function alea(s = 1) {
  return () => { s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const NB = 32, GRILLE = (() => { const r = alea(71), g = new Float32Array(NB ** 3); for (let i = 0; i < g.length; i++) g[i] = r(); return g; })();
/** Bruit 3D lissé, 0 à 1. */
export function bruit(x, y, z) {
  const ix = Math.floor(x), iy = Math.floor(y), iz = Math.floor(z);
  let fx = x - ix, fy = y - iy, fz = z - iz;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy); fz = fz * fz * (3 - 2 * fz);
  const g = (a, b, c) => GRILLE[(((ix + a) & 31) * NB + ((iy + b) & 31)) * NB + ((iz + c) & 31)];
  return mel(mel(mel(g(0, 0, 0), g(1, 0, 0), fx), mel(g(0, 1, 0), g(1, 1, 0), fx), fy), mel(mel(g(0, 0, 1), g(1, 0, 1), fx), mel(g(0, 1, 1), g(1, 1, 1), fx), fy), fz);
}
/** Bruit en octaves, 0 à 1 (moyenne 0,5). f : taches par mm. */
export function fbm(x, y, z, f, n = 4) {
  let s = 0, a = 0.5, t = 0;
  for (let i = 0; i < n; i++) { s += a * bruit(x * f + i * 7.3, y * f + i * 3.1, z * f + i * 5.7); t += a; a *= 0.55; f *= 2.07; }
  return s / t;
}

/** Congés sur un profil : pts [[r, y, rayon?], …] en mm ; les angles à rayon deviennent des arcs de n pas. */
export function conges(pts, n = 5) {
  const out = [];
  pts.forEach(([x, y, r], i) => {
    if (!r || i === 0 || i === pts.length - 1) { out.push([x, y]); return; }
    const A = pts[i - 1], B = pts[i + 1], la = Math.hypot(A[0] - x, A[1] - y), lb = Math.hypot(B[0] - x, B[1] - y);
    const ua = [(A[0] - x) / la, (A[1] - y) / la], ub = [(B[0] - x) / lb, (B[1] - y) / lb];
    const ang = Math.acos(borne(ua[0] * ub[0] + ua[1] * ub[1], -1, 1)), t = Math.min(r / Math.tan(ang / 2), la * 0.499, lb * 0.499);
    const p = [x + ua[0] * t, y + ua[1] * t], q = [x + ub[0] * t, y + ub[1] * t];
    for (let k = 0; k <= n; k++) { const u = k / n, v = 1 - u; out.push([v * v * p[0] + 2 * u * v * x + u * u * q[0], v * v * p[1] + 2 * u * v * y + u * u * q[1]]); }
  });
  return out;
}
/** Courbe lissée (Catmull-Rom) par des points [r, y]. */
export function courbe(pts, n = 40) {
  return new THREE.CatmullRomCurve3(pts.map(([x, y]) => new THREE.Vector3(x, y, 0)), false, 'centripetal').getPoints(n).map((p) => [p.x, p.y]);
}

/**
 * Pièce tournée autour de Y (mm → m). prof : [[r, y], …] montant par l'extérieur. rayon(a, r, y) : rayon corrigé
 * (moletage, bosse) ; deplace(a, r, y) : [r, y] corrigés. mat : matière, ou fonction cuire(...) recevant le profil. pli : angle vif (rad).
 */
export function tour(prof, mat, { seg = 96, rayon = null, deplace = null, pli = 0.55, aretes = false } = {}) {
  const L = [0];
  for (let i = 1; i < prof.length; i++) L.push(L[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
  const T = L[L.length - 1], n = prof.length, pos = [], uv = [], v = (i, j) => {
    const a = (j / seg) * TAU, [r0, y0] = prof[i], [r, y] = deplace ? deplace(a, r0, y0) : [rayon && r0 > 0 ? rayon(a, r0, y0) : r0, y0];
    pos.push(r * Math.sin(a) * MM, y * MM, r * Math.cos(a) * MM); uv.push(j / seg, L[i] / T);
  };
  for (let i = 0; i < n - 1; i++) {
    if (L[i + 1] - L[i] < 1e-6) continue;
    for (let j = 0; j < seg; j++) {
      if (prof[i][0] > 1e-6) { v(i, j); v(i, j + 1); v(i + 1, j); }
      if (prof[i + 1][0] > 1e-6) { v(i, j + 1); v(i + 1, j + 1); v(i + 1, j); }
    }
  }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3));
  g = creaseNormals(g, pli);
  const m = new THREE.Mesh(g, typeof mat === 'function' ? mat(prof, L, T) : mat);
  if (!aretes) m.userData.noEdges = true;
  return m;
}
/**
 * Six-pans tourné autour de Y : surplat s, de y0 à y1, alésage ri, chanfreins ronds de cb (bas) et ch (haut) mm sur le
 * rayon : l'arête du chanfrein est l'arc exact où le cône coupe chaque pan. mat reçoit le profil, comme tour().
 */
export function hexa(s, y0, y1, ri, mat, { cb = 2.4, ch = 2.4, phase = 0, pente = 0.5 } = {}) {
  const R = (s / 2 / Math.cos(Math.PI / 6)) * 0.985;
  const pan = (a) => { const t = ((((a + phase) % (TAU / 6)) + TAU / 6) % (TAU / 6)) - TAU / 12; return Math.min(s / 2 / Math.cos(t), R); };
  const prof = [[ri, y0], [R - cb, y0], [R, y0 + cb * pente], [R, y1 - ch * pente], [R - ch, y1], [ri, y1], [ri, y0]];
  return tour(prof, mat, { seg: 144, pli: 0.3, deplace: (a, r, y) => {
    if (r === ri) return [r, y];
    const h = pan(a), bas = y < (y0 + y1) / 2, c = bas ? cb : ch;
    if (r < R - 0.001) return [Math.min(r, h), y];
    const d = Math.max(0, h - (R - c)) * pente;
    return [h, bas ? y0 + d : y1 - d];
  } });
}

const cache = new Map();
/**
 * Matière cuite sur le développé d'une pièce tournée : cuire(nom, fn, options) → à donner à tour(). fn(p) reçoit
 * { x, y, z, a, r } en mm (point du profil, hors moletage) et rend [r, v, b (0-255), rugosité, métal].
 */
export function cuire(nom, fn, { w = 512, h = 256, fini = 'machined', reglages = null, params = {} } = {}) {
  return (prof, L, T) => {
    if (cache.has(nom)) return cache.get(nom);
    const c = new Uint8Array(w * h * 4), o = new Uint8Array(w * h * 4);
    let k = 0;
    for (let j = 0; j < h; j++) {
      const s = ((j + 0.5) / h) * T;
      while (k < L.length - 2 && L[k + 1] < s) k++;
      const t = borne((s - L[k]) / (L[k + 1] - L[k] || 1)), r = mel(prof[k][0], prof[k + 1][0], t), y = mel(prof[k][1], prof[k + 1][1], t);
      for (let i = 0; i < w; i++) {
        const a = ((i + 0.5) / w) * TAU, q = fn({ x: r * Math.sin(a), y, z: r * Math.cos(a), a, r }), e = (j * w + i) * 4;
        c[e] = borne(q[0], 0, 255); c[e + 1] = borne(q[1], 0, 255); c[e + 2] = borne(q[2], 0, 255); c[e + 3] = 255;
        o[e] = 255; o[e + 1] = borne(q[3]) * 255; o[e + 2] = borne(q[4]) * 255; o[e + 3] = 255;
      }
    }
    const m = matiereTextures(nom, c, o, w, h, fini, reglages, params);
    cache.set(nom, m);
    return m;
  };
}
/** Matière à deux textures (teinte ; rugosité et métal). */
export function matiereTextures(nom, c, o, w, h, fini, reglages, params) {
  const tex = (d, srgb) => {
    const t = new THREE.DataTexture(d, w, h, THREE.RGBAFormat);
    t.wrapS = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.generateMipmaps = true; t.anisotropy = 8; t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.needsUpdate = true;
    return t;
  };
  const orm = tex(o, false);
  const m = withFinish(new THREE.MeshPhysicalMaterial({ color: 0xffffff, map: tex(c, true), roughness: 1, metalness: 1, roughnessMap: orm, metalnessMap: orm, ...params }), fini, reglages);
  m.name = nom;
  return m;
}
/** Matière unie, à finition, en cache. */
export function unie(nom, color, { metal = 0, rug = 0.5, fini = 'machined', reglages = null, ...params } = {}) {
  if (!cache.has(nom)) {
    const m = withFinish(new THREE.MeshPhysicalMaterial({ color, metalness: metal, roughness: rug, ...params }), fini, reglages);
    m.name = nom;
    cache.set(nom, m);
  }
  return cache.get(nom);
}
