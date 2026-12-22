// Cuisson rapide de l'usure (attribut aUsure) des maillages de la machine entière : mêmes valeurs que cuireUsure() de
// src/viewer/usure.js, avec des tables d'adressage à la place des Map (la vue s'ouvre plus d'une seconde plus tôt). Une
// géométrie passée ici porte userData.usure : usureCubex() n'a plus qu'à choisir ses matières.
import * as THREE from 'three';

const BORD = 2, HAUT = 8;                    // mêmes plages que usure.js (m)
let TA = 0, tete, suite, cle;                // tables réutilisées d'une géométrie à l'autre
const tables = (n) => { let t = 1024; while (t < 2 * n) t *= 2; if (t > TA) { TA = t; tete = new Int32Array(t); suite = new Int32Array(t * 2); cle = new Int32Array(t * 6); } tete.fill(-1, 0, t); return t - 1; };
const q = (v) => Math.round(v * 5e3);

/** g : géométrie sans index ; e : éléments de la matrice vers le repère des hauteurs ; haut : hauteur imposée ou null. */
function cuire(g, e, solY, haut) {
  const p = g.attributes.position.array, n = g.attributes.normal?.array, nv = p.length / 3, nt = nv / 3, ids = new Int32Array(nv), out = new Uint16Array(nv * 4);
  let M = tables(nv), nb = 0;
  for (let v = 0; v < nv; v++) {
    const x = q(p[3 * v]), y = q(p[3 * v + 1]), z = q(p[3 * v + 2]), h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & M;
    let i = tete[h]; while (i >= 0 && (cle[3 * i] !== x || cle[3 * i + 1] !== y || cle[3 * i + 2] !== z)) i = suite[i];
    if (i < 0) { i = nb++; cle[3 * i] = x; cle[3 * i + 1] = y; cle[3 * i + 2] = z; suite[i] = tete[h]; tete[h] = i; }
    ids[v] = i;
  }
  // Demi-arêtes chaînées par paire de sommets soudés.
  M = tables(nv);
  const ha = (a, b) => (a < b ? Math.imul(a, 73856093) ^ Math.imul(b, 19349663) : Math.imul(b, 73856093) ^ Math.imul(a, 19349663)) & M;
  for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) { const a = ids[3 * t + (k + 1) % 3], b = ids[3 * t + (k + 2) % 3], c = 3 * t + k; cle[2 * c] = a; cle[2 * c + 1] = b; if (a === b) continue; const h = ha(a, b); suite[c] = tete[h]; tete[h] = c; }
  for (let t = 0; t < nt; t++) {
    const o = 9 * t, ax = p[o + 3] - p[o], ay = p[o + 4] - p[o + 1], az = p[o + 5] - p[o + 2], bx = p[o + 6] - p[o], by = p[o + 7] - p[o + 1], bz = p[o + 8] - p[o + 2];
    let nx = ay * bz - az * by, ny = az * bx - ax * bz, nz = ax * by - ay * bx; const aire = Math.sqrt(nx * nx + ny * ny + nz * nz); if (aire > 0) { nx /= aire; ny /= aire; nz /= aire; }
    for (let k = 0; k < 3; k++) {
      const va = 3 * t + (k + 1) % 3, vb = 3 * t + (k + 2) % 3, A = ids[va], B = ids[vb], dx = p[3 * vb] - p[3 * va], dy = p[3 * vb + 1] - p[3 * va + 1], dz = p[3 * vb + 2] - p[3 * va + 2], lab = Math.sqrt(dx * dx + dy * dy + dz * dz);
      let nombre = 0, convexe = false;
      if (A !== B) for (let c = tete[ha(A, B)]; c >= 0; c = suite[c]) {
        if (!((cle[2 * c] === A && cle[2 * c + 1] === B) || (cle[2 * c] === B && cle[2 * c + 1] === A))) continue;
        nombre++; const u = (c / 3) | 0; if (u === t || convexe) continue;
        // Normales continues aux deux sommets communs : surface lisse, pas une arête.
        let lisse = true;
        if (n) for (let j = 0; j < 3 && lisse; j++) { const w = 3 * u + j, i = ids[w], v = i === A ? va : i === B ? vb : -1; if (v >= 0 && n[3 * v] * n[3 * w] + n[3 * v + 1] * n[3 * w + 1] + n[3 * v + 2] * n[3 * w + 2] < 0.97) lisse = false; }
        if (lisse) continue;
        if ((p[3 * c] - p[3 * va]) * nx + (p[3 * c + 1] - p[3 * va + 1]) * ny + (p[3 * c + 2] - p[3 * va + 2]) * nz < -1e-5 * (lab + 1e-3)) convexe = true;
      }
      if (nombre <= 1) convexe = true;       // bord libre d'une tôle
      const h = convexe ? Math.round(Math.min((lab > 0 ? aire / lab : 0) / BORD, 1) * 65535) : 65535;
      for (let j = 0; j < 3; j++) out[4 * (3 * t + j) + k] = convexe && j !== k ? 0 : h;
    }
  }
  hauteurs(p, nv, out, e, solY, haut); poser(g, out);
}
function hauteurs(p, nv, out, e, solY, haut) {
  for (let v = 0; v < nv; v++) { const y = haut ?? e[1] * p[3 * v] + e[5] * p[3 * v + 1] + e[9] * p[3 * v + 2] + e[13] - solY; out[4 * v + 3] = Math.round(Math.min(1, Math.max(0, y / HAUT)) * 65535); }
}
const poser = (g, out) => { g.setAttribute('aUsure', new THREE.BufferAttribute(out, 4, true)); g.userData.usure = true; };

const SOUPLE = /^(rubber|hose|plastic|cream|urethane|braid|caoutchouc|spirale|spiralenoire|plastique)/i;
/** Cuit tous les maillages salissables de la vue (hauteurs prises au sol de son repère). */
export function cuireVue(vue) {
  vue.updateMatrixWorld(true); const inv = vue.matrixWorld.clone().invert(), M = new THREE.Matrix4(), plats = new Map();
  vue.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || o.geometry.userData.usure) return;
    const m = o.material; if (!m.isMeshStandardMaterial || m.map || m.transparent || !o.geometry.attributes.position.array || o.geometry.attributes.position.isInterleavedBufferAttribute) return;
    const e = M.multiplyMatrices(inv, o.matrixWorld).elements, haut = o.userData.hautUsure ?? null, fin = m.userData.fin;
    if (o.geometry.index && (SOUPLE.test(m.name) || fin === 'rubber' || fin === 'plastic')) {
      const p = o.geometry.attributes.position, out = new Uint16Array(p.count * 4).fill(65535); hauteurs(p.array, p.count, out, e, 0, haut); poser(o.geometry, out); return;
    }
    if (o.geometry.index) { const k = o.geometry.uuid; if (!plats.has(k)) plats.set(k, o.geometry.toNonIndexed()); const g = plats.get(k); o.geometry = g; if (g.userData.usure) return; }
    cuire(o.geometry, e, 0, haut);
  });
}
