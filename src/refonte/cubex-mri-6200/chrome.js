// Tiges de vérin chromées. Le studio du site, presque uni, ne donne à un cylindre poli qu'un gris mat et deux filets blancs :
// ces tiges portent leur propre décor à refléter (panneaux clairs, creux sombres, sol, rouge voisin), en bandes le long de la tige.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';

/** Panneaux du décor : [azimut, demi-largeur, bord fondu (degrés), intensité]. */
const PANNEAUX = [[14, 7, 6, 0.95], [62, 18, 16, 0.17], [118, 4, 5, 0.6], [168, 20, 14, 0.13], [214, 6, 6, 0.85], [262, 14, 12, 0.15], [316, 5, 5, 0.7]];
let decor = null;
function reflets() {
  if (decor) return decor;
  const W = 256, H = 128, d = new Uint16Array(W * H * 4), h = THREE.DataUtils.toHalfFloat, s = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t); };
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
    const az = (i / W) * 360, el = ((j + 0.5) / H - 0.5) * 180;
    // ciel clair, bande sombre à l'horizon, sol gris
    let L = el > 0 ? 0.035 + 0.27 * s((el - 18) / 45) : 0.025 + 0.06 * s((-el - 14) / 40);
    const v = s((72 - Math.abs(el)) / 25);
    for (const [a, l, f, k] of PANNEAUX) { const e = Math.abs(((az - a + 540) % 360) - 180); L += k * v * s((l + f - e) / f); }
    const rouge = 0.05 * v * s((26 - Math.abs(((az - 288 + 540) % 360) - 180)) / 12), q = 4 * (j * W + i);
    d[q] = h(L + rouge); d[q + 1] = h(L * 1.01 + rouge * 0.12); d[q + 2] = h(L * 1.05 + rouge * 0.1); d[q + 3] = h(1);
  }
  decor = new THREE.DataTexture(d, W, H, THREE.RGBAFormat, THREE.HalfFloatType);
  decor.mapping = THREE.EquirectangularReflectionMapping; decor.colorSpace = THREE.LinearSRGBColorSpace; decor.wrapS = THREE.RepeatWrapping;
  decor.magFilter = decor.minFilter = THREE.LinearFilter; decor.needsUpdate = true;
  return decor;
}
let M = null;
export function chromeTige() {
  if (M) return M;
  M = new THREE.MeshPhysicalMaterial({ color: 0xd3d8dc, metalness: 1, roughness: 0.11 }); M.name = 'chromeTige';
  withFinish(M, 'chrome'); M.envMap = reflets(); M.envMapIntensity = 1;
  return M;
}
/** Remplace le chrome uni des tiges d'un ensemble. */
export function chromer(o) { o.traverse((c) => { if (c.isMesh && c.material.name === 'chrome') c.material = chromeTige(); }); return o; }
