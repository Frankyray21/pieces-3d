// Peinture du rack : bleu ardoise terni (photo), partie en longues plages jusqu'à l'acier gris le long des arêtes, frottée sur les
// faces, poudrée de roc. L'image suit le développé du tube : un tour en largeur, 1,80 m en hauteur. Deux images : les arceaux, que la
// poussière grise au pied, et la plate-forme, plus poussiéreuse partout ; le bleu reste visible dessous.
import * as THREE from 'three';
import { NAVIGATEUR, rampe, texture, toile } from '../_racks/bois.js';
import { matiere } from '../_racks/acier.js';

export const LONG = 1800;                                  // mm couverts par l'image en hauteur
const FACE = 51;                                           // côté du tube de 2 po
const mod = (a, n) => ((a % n) + n) % n;
const HASARD = Float32Array.from({ length: 8192 }, (_, k) => { const v = Math.sin(k * 127.1 + 74.7) * 43758.5453; return v - Math.floor(v); });
/** Bruit de valeur, 0 à 1, nx × ny cases sur l'image, sans couture : valeurs d'une ligne de l'image, rangées dans T. */
function ligne(T, v, nx, ny, g) {
  const y = v * ny, j = Math.floor(y), b = rampe(0, 1, y - j), j0 = mod(j, ny) * 1009, j1 = mod(j + 1, ny) * 1009, n = T.length;
  for (let i = 0, k = -1, a = 0, c = 0; i < n; i++) {
    const x = (i / n) * nx, q = Math.floor(x), f = x - q;
    if (q !== k) { const h = (p) => { const m = (p % nx) * 97 + g * 3571; return HASARD[(m + j0) & 8191] * (1 - b) + HASARD[(m + j1) & 8191] * b; }; k = q; a = h(q); c = h(q + 1); }
    T[i] = a + (c - a) * f * f * (3 - 2 * f);
  }
}
const q = new Float64Array(3);
const vers = (r, v, b, t) => { q[0] += (r - q[0]) * t; q[1] += (v - q[1]) * t; q[2] += (b - q[2]) * t; };
const images = new Map();
function image(sol) {
  if (!images.has(sol)) {
    const W = 256, H = 1536, c = toile(W, H), l = toile(W, H), xc = c.getContext('2d'), xl = l.getContext('2d'), ic = xc.createImageData(W, H), il = xl.createImageData(W, H), g = sol ? 60 : 10;
    const N = [[4, 6], [8, 17], [62, 12], [96, 31], [34, 260], [4, 6], [4, 19], [4, 74]].map(([x, y], k) => ({ x, y, g: g + k, T: new Float32Array(k < 5 ? W : 4) }));
    for (let j = 0; j < H; j++) {
      const v = 1 - (j + 0.5) / H, y = v * LONG, pied0 = 0.62 * Math.exp(-((y / 210) ** 1.25)), pied1 = 0.3 * Math.exp(-y / 480);
      for (const n of N) ligne(n.T, v, n.x, n.y, n.g);
      const [L0, L1, R0, R1, D0, Z0, Z1, D1] = N.map((n) => n.T);
      for (let i = 0; i < W; i++) {
        const u = i / W, w = mod(u * 4 - 0.5, 1), d = Math.min(w, 1 - w) * FACE, ar = mod(Math.round(u * 4 - 0.5), 4);
        // Grands nuages de 20 à 40 cm, étirés en long ; traînées de 3 mm sur 15 cm ; grain au pixel, à peine visible.
        const large = 0.62 * L0[i] + 0.38 * L1[i], raie = 0.6 * R0[i] + 0.4 * R1[i], grain = HASARD[(i * 131 + j * 757 + g) & 8191] - 0.5;
        // Arêtes : peinture partie sur 1 à 7 mm, par plages de 10 à 60 cm ; presque intacte entre deux. Bord de plage découpé au doigt.
        const bord = 0.3 + (sol ? 9 : 7) * rampe(0.42, 0.78, 0.7 * Z0[ar] + 0.3 * Z1[ar]) * (0.45 + 0.48 * D1[ar] + 0.32 * D0[i]) - d, nu = rampe(-0.45, 0.45, bord);
        // Faces frottées en long : le bleu y pâlit par traînées, jamais jusqu'au métal.
        const frotte = rampe(0.52, 0.9, 0.62 * raie + 0.38 * large), k = 0.9 + 0.17 * large + 0.05 * grain, m = 0.93 + 0.14 * raie, f = rampe(0, 1.3, bord);
        q[0] = 66 * k; q[1] = 90 * k; q[2] = 119 * k;
        vers(116, 131, 147, 0.34 * frotte);
        vers(70, 72, 78, 0.4 * rampe(-2.6, 0, bord) * (1 - nu));
        vers((92 + 40 * f) * m, (90 + 45 * f) * m, (90 + 50 * f) * m, nu); // brun en lisière, acier gris au milieu
        // Poussière de roc : voile continu, plus épais au pied des arceaux (gris jusqu'à mi-hauteur) et partout sur la plate-forme, où le
        // bleu revient en longues traînées essuyées.
        const n = 0.72 * large + 0.28 * raie, e = 0.97 + 0.07 * grain + 0.05 * raie;
        const poudre = Math.min(0.86, sol ? 0.24 + 0.42 * rampe(0.24, 0.76, n) - 0.16 * frotte : 0.05 + 0.13 * rampe(0.3, 0.8, n) + pied0 * (0.75 + 0.45 * large) + pied1) * (1 - 0.55 * nu);
        vers(143 * e, 148 * e, 149 * e, poudre);
        const o = (j * W + i) * 4;
        ic.data[o] = q[0]; ic.data[o + 1] = q[1]; ic.data[o + 2] = q[2]; ic.data[o + 3] = 255;
        il.data[o] = 255 * (1 - nu) * (1 - poudre); il.data[o + 1] = 255 * Math.min(1, 0.72 + 0.24 * poudre - 0.24 * nu - 0.08 * frotte); il.data[o + 2] = 255 * 0.5 * nu * f; il.data[o + 3] = 255;
      }
    }
    xc.putImageData(ic, 0, 0); xl.putImageData(il, 0, 0);
    const m = texture(c), r = texture(l, false); for (const t of [m, r]) { t.wrapS = t.wrapT = THREE.RepeatWrapping; t.needsUpdate = true; }
    images.set(sol, { m, r });
  }
  return images.get(sol);
}
const PATINE = { arete: 0, eclats: 0, eraflures: 0.5, poussiere: 0.2, crasse: 0.3, f: 3.1, fond: 0x8d8c88, fondMetal: 0.4, fondRugosite: 0.55, terre: 0x92928e };
const bleu = (nom, sol, params, patine, bas) => {
  const m = matiere(nom, 'bleuRoi', { color: NAVIGATEUR ? 0xffffff : 0x47617f, roughness: NAVIGATEUR ? 1 : 0.72, metalness: NAVIGATEUR ? 1 : 0.05, clearcoat: 0.16, clearcoatRoughness: 0.5, ...params }, 'paintSatin', { fine: 0.03, tint: 0.1 }, { ...PATINE, ...patine }, bas);
  if (NAVIGATEUR && !m.map) { const t = image(sol); m.map = t.m; m.roughnessMap = m.metalnessMap = m.clearcoatMap = t.r; m.needsUpdate = true; }
  return m;
};
export const BLEU = bleu('bleu-rack', false, {}, {}, { haut: 0.1, force: 0.2 });
/** Plate-forme et passages de fourche : même bleu, plus de poussière, surtout sur les dessus. */
export const BLEU_SOL = bleu('bleu-rack-sol', true, { clearcoat: 0.08 }, { poussiere: 0.24 }, { haut: 0.05, force: 0.16 });
/** Tôle du dessus, hors du développé d'un tube : bleu presque partout gris de roc, essuyé où les boîtes glissent. */
export const BLEU_TOLE = matiere('bleu-rack-tole', 'bleuRoi', { color: 0x6a7888, roughness: 0.82, clearcoat: 0 }, 'paintSatin', { fine: 0.03, tint: 0.12 }, { ...PATINE, arete: 0.0012, eraflures: 0.7, poussiere: 0.5, crasse: 0.3, f: 1.7 }, null);
/** Cordons : peints avec le reste, crasse et rouille dans les creux des vaguelettes. */
export const BLEU_CORDON = matiere('bleu-rack-cordon', 'bleuRoi', { color: 0x4d6076, roughness: 0.6, clearcoat: 0.2 }, 'paintRust', { rust: 0.34, rs: 26, re: 0.6, rh: 0.4, tint: 0.2, large: 0 }, { ...PATINE, eraflures: 0, poussiere: 0.42, crasse: 0.95, f: 11 }, null);

/** Place d'un point sur le tour d'un profilé (0 au milieu de la face +b, 1 après un tour). */
const tour = (b, c) => (Math.abs(b) >= Math.abs(c) ? (b > 0 ? 0 : 4) - c / b : (c < 0 ? 2 : 6) + b / c) / 8;
/**
 * Coordonnées de l'image pour des triangles de tôlerie dont le panneau porte `tube` : { o, axe, b, c, hb, hc, v0, u0, sens } (mm) :
 * origine sur l'axe, axe, directions et demi-côtés du profilé, décalages propres à la pièce.
 */
export function developper(g, tris) {
  const uv = g.attributes.uv, a = new THREE.Vector3(), b = new THREE.Vector3(), r = new THREE.Vector3();
  tris.forEach((t, k) => {
    const d = t[0].pan.tube; if (!d) return;
    a.subVectors(t[1].p, t[0].p).cross(b.subVectors(t[2].p, t[0].p)).normalize();
    const bout = Math.abs(a.dot(d.axe)) > 0.75, L = t.map((s) => { r.subVectors(s.p, d.o); return [r.dot(d.b) / d.hb, r.dot(d.c) / d.hc, r.dot(d.axe)]; });
    if (bout) { L.forEach(([x, y, s], i) => uv.setXY(k * 3 + i, d.u0 + 0.25 * x * 0.5, d.v0 + (s + y * d.hc) / LONG)); return; }
    const q = L.map(([x, y]) => mod(tour(x, y), 1)), m = Math.max(...q);
    L.forEach(([, , s], i) => uv.setXY(k * 3 + i, d.u0 + d.sens * (m - q[i] > 0.5 ? q[i] + 1 : q[i]), d.v0 + s / LONG));
  });
  uv.needsUpdate = true;
  return g;
}
