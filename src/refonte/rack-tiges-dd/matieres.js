// Matières du décor propres à ce modèle : roc sauté gris bleuté à éclats anguleux (photos des étapes 3, 8 et 13) et bois de
// plancher gris-brun, sali de boue (photo de l'étape 13). Dessinées une fois ; couleurs unies dans Node (contrôles).
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { carteSale, TUILE } from '../../models/plancher-dd/matieres.js';

const NAVIGATEUR = typeof document !== 'undefined', cache = new Map();
const h = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
const mod = (a, n) => ((a % n) + n) % n;
const doux = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function table(n, g) { const T = new Float32Array(n * n); for (let i = 0; i < n * n; i++) T[i] = h(i % n, Math.floor(i / n), g); return T; }
const T = new Map(), tab = (n, g) => T.get(n * 100 + g) || T.set(n * 100 + g, table(n, g)).get(n * 100 + g);
/** Bruit de valeur périodique, n cases sur la tuile. */
function bruit(u, v, n, g) {
  const t = tab(n, g), x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = doux(0, 1, x - i), b = doux(0, 1, y - j), at = (p, q) => t[mod(q, n) * n + mod(p, n)];
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}
const somme = (u, v, n, g, o = 4) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * bruit(u, v, n << i, g + i); t += a; a *= 0.5; } return s / t; };
/** Éclats : le plus haut des plans inclinés d'un semis irrégulier (arêtes droites, faces planes) ; retourne hauteur, numéro, arête. */
function facettes(u, v, n, g, pente, o) {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), A = tab(n, g), B = tab(n, g + 1), C = tab(n, g + 2), D = tab(n, g + 3), E = tab(n, g + 4);
  let m = -9, m2 = -9;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const k = mod(j + b, n) * n + mod(i + a, n), dx = x - (i + a + A[k]), dy = y - (j + b + B[k]);
    const z = C[k] * 0.55 + (D[k] - 0.5) * pente * dx + (E[k] - 0.5) * pente * dy - 0.75 * Math.max(Math.abs(dx * 0.9 + dy * 0.35), Math.abs(dy * 0.95 - dx * 0.3), Math.abs(dx - dy) * 0.62);
    if (z > m) { m2 = m; m = z; o.k = k; } else if (z > m2) m2 = z;
  }
  o.z = m; o.bord = m - m2; o.t = C[o.k]; o.t2 = D[o.k];
  return o;
}
export function rocBleu() {
  if (cache.has('roc')) return cache.get('roc');
  const plus = {};
  if (NAVIGATEUR) {
    const n = 1024, H = new Float32Array(n * n), toile = () => { const c = document.createElement('canvas'); c.width = c.height = n; return c; };
    const cc = toile(), xc = cc.getContext('2d'), ic = xc.createImageData(n, n), a = {}, b = {}, c = {};
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = i / n, v = j / n, w = (somme(u, v, 16, 3, 2) - 0.5) * 0.012;
      facettes(u + w, v - w, 7, 10, 1.5, a); facettes(u - w * 1.3, v + w, 19, 20, 1.6, b); facettes(u, v, 61, 30, 1.4, c);
      const fin = somme(u, v, 64, 40, 3), gros = somme(u, v, 5, 50, 4), k = j * n + i;
      H[k] = 0.05 * a.z + 0.026 * b.z + 0.007 * c.z + 0.004 * fin;
      let l = 103 + 30 * (a.t2 - 0.5) + 26 * (b.t2 - 0.5) + 14 * (c.t2 - 0.5) + 34 * (fin - 0.5) + 30 * (gros - 0.5);
      l *= 1 - 0.3 * (1 - doux(0, 0.03, a.bord)) * fin * 1.5 - 0.16 * (1 - doux(0, 0.05, b.bord));
      const poudre = 0.4 * doux(0.52, 0.72, somme(u, v, 9, 60, 5)), brun = 0.5 * doux(0.6, 0.74, somme(u, v, 7, 70, 4));
      l += (142 - l) * poudre;
      ic.data.set([l * (0.955 + 0.17 * brun), l * (1 + 0.01 * brun), l * (1.045 - 0.27 * brun), 255], k * 4);
    }
    xc.putImageData(ic, 0, 0);
    const cn = toile(), xn = cn.getContext('2d'), im = xn.createImageData(n, n), f = (0.75 * n) / (2 * TUILE.roc), at = (i, j) => H[mod(j, n) * n + mod(i, n)];
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = (at(i + 1, j) - at(i - 1, j)) * f, dy = (at(i, j + 1) - at(i, j - 1)) * f, l = Math.hypot(dx, dy, 1); im.data.set([(-dx / l * 0.5 + 0.5) * 255, (dy / l * 0.5 + 0.5) * 255, (0.5 / l + 0.5) * 255, 255], (j * n + i) * 4); }
    xn.putImageData(im, 0, 0);
    const tex = (c2, s) => { const t = new THREE.CanvasTexture(c2); if (s) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
    plus.map = tex(cc, true); plus.normalMap = tex(cn, false);
  }
  const m = withFinish(new THREE.MeshStandardMaterial({ color: NAVIGATEUR ? 0xffffff : 0x6d7072, roughness: 0.94, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...plus }), 'rock', { fine: 0.1, wave: 0.02, tint: 0.12 });
  m.name = 'rackn-roc'; cache.set('roc', m);
  return m;
}
// Planches foulées par les bottes : gris-brun, presque sans jaune, chaque pièce un peu différente.
const TONS = [0x8d8579, 0x7f776b, 0x979083, 0x756e64, 0x8a8071, 0x9c9282, 0x827a72];
export function boisGris(k) {
  k = Math.floor(k) % TONS.length;
  const nom = `rackn-bois-${k}`;
  if (!cache.has(nom)) {
    const m = withFinish(new THREE.MeshStandardMaterial({ color: TONS[k], roughness: 0.92, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...(NAVIGATEUR ? carteSale() : {}) }), 'wood', { tint: 0.14, grain: 0.36 });
    m.name = nom; cache.set(nom, m);
  }
  return cache.get(nom);
}
