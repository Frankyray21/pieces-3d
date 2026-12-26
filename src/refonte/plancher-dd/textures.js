// Images dessinées une fois sur canevas (navigateur) : bruit périodique, carte de couleur et carte de relief. Dans Node
// (contrôles, exports), aucune image : les matières gardent leur couleur unie.
import * as THREE from 'three';

export const NAVIGATEUR = typeof document !== 'undefined';
export const hasard = (a, b = 0, c = 0) => { const h = Math.sin(a * 12.9898 + b * 78.233 + c * 37.719) * 43758.5453; return h - Math.floor(h); };
export const pente = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

const T = 256;
let TAB = null;
const table = () => (TAB ??= Float32Array.from({ length: T * T }, (_, k) => hasard(k % T, (k / T) | 0, 3)));
/** Bruit de valeur périodique : p × q cases sur la tuile, g : tirage. */
export function bruit(u, v, p, q = p, g = 0) {
  const t = table(), x = u * p, y = v * q, i = Math.floor(x), j = Math.floor(y);
  let a = x - i, b = y - j; a = a * a * (3 - 2 * a); b = b * b * (3 - 2 * b);
  const i0 = ((i % p) + p) % p, i1 = (i0 + 1) % p, j0 = ((j % q) + q) % q, j1 = (j0 + 1) % q, gx = g * 37, gy = g * 71;
  const l0 = ((j0 + gy) & 255) * T, l1 = ((j1 + gy) & 255) * T, c0 = (i0 + gx) & 255, c1 = (i1 + gx) & 255;
  const A = t[l0 + c0], B = t[l0 + c1], C = t[l1 + c0], D = t[l1 + c1];
  return A + (B - A) * a + (C - A) * b + (A - B - C + D) * a * b;
}
export function nuage(u, v, p, q, g, n = 4) { let s = 0, a = 0.5, t = 0; for (let i = 0; i < n; i++) { s += a * bruit(u, v, p << i, q << i, g + i * 5); t += a; a *= 0.5; } return s / t; }

const toile = (l, h) => { const c = document.createElement('canvas'); c.width = l; c.height = h; return c; };
export function image(c, couleur = true) {
  const t = new THREE.CanvasTexture(c);
  if (couleur) t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}
/** Dessin libre sur canevas (panneaux, cartes) ; null hors navigateur. */
export function dessin(l, h, f) {
  if (!NAVIGATEUR) return null;
  const c = toile(l, h); f(c.getContext('2d'), l, h);
  return image(c);
}
/** f(u, v, sortie) remplit [r, g, b, hauteur m] ; [mu, mv] : grandeur réelle de la tuile. */
export function cartes(l, h, mu, mv, f, relief = 1) {
  const a = toile(l, h), xa = a.getContext('2d'), ia = xa.createImageData(l, h), H = new Float32Array(l * h), s = [0, 0, 0, 0];
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < l; i++, k++) {
    f(i / l, j / h, s);
    ia.data[k * 4] = s[0]; ia.data[k * 4 + 1] = s[1]; ia.data[k * 4 + 2] = s[2]; ia.data[k * 4 + 3] = 255; H[k] = s[3];
  }
  xa.putImageData(ia, 0, 0);
  const b = toile(l, h), xb = b.getContext('2d'), ib = xb.createImageData(l, h), fx = (relief * l) / (2 * mu), fy = (relief * h) / (2 * mv);
  for (let j = 0, k = 0; j < h; j++) for (let i = 0; i < l; i++, k++) {
    const x = (H[j * l + ((i + 1) % l)] - H[j * l + ((i + l - 1) % l)]) * fx, y = (H[((j + 1) % h) * l + i] - H[((j + h - 1) % h) * l + i]) * fy, n = 1 / Math.hypot(x, y, 1);
    ib.data[k * 4] = (0.5 - x * n * 0.5) * 255; ib.data[k * 4 + 1] = (0.5 + y * n * 0.5) * 255; ib.data[k * 4 + 2] = (0.5 + n * 0.5) * 255; ib.data[k * 4 + 3] = 255;
  }
  xb.putImageData(ib, 0, 0);
  return { map: image(a), normalMap: image(b, false) };
}
