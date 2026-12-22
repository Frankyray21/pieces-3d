// Arêtes vives convexes d'une géométrie non indexée : distance de chaque point du triangle à ses arêtes exposées,
// en barycentrique (trois entiers de 16 bits par sommet, ÷ 4 m). Tables de hachage plates : ≈ 60 ns par coin.
import * as THREE from 'three';

export const PORTEE = 4;   // m
let CAP = 0, TS, TA, SU, KA, KB, IDS, IX, IY, IZ, FN;
function reserver(nv) {
  let c = 1024; while (c < nv * 2) c *= 2;
  if (c > CAP) { CAP = c; TS = new Int32Array(c); TA = new Int32Array(c); SU = new Int32Array(c); KA = new Int32Array(c); KB = new Int32Array(c); IDS = new Int32Array(c); IX = new Int32Array(c); IY = new Int32Array(c); IZ = new Int32Array(c); FN = new Float32Array(c * 2); }
  return c - 1;
}
export function cuireAretes(geo) {
  const p = geo.attributes.position.array, N = geo.attributes.normal?.array, nv = geo.attributes.position.count, masque = reserver(nv);
  TS.fill(0, 0, masque + 1); TA.fill(0, 0, masque + 1);
  let nu = 0;
  for (let v = 0; v < nv; v++) {
    const x = Math.round(p[v * 3] * 5e3), y = Math.round(p[v * 3 + 1] * 5e3), z = Math.round(p[v * 3 + 2] * 5e3);
    let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)); h = (h ^ (h >>> 15)) & masque;
    for (;;) {
      const id = TS[h] - 1;
      if (id < 0) { TS[h] = nu + 1; IX[nu] = x; IY[nu] = y; IZ[nu] = z; IDS[v] = nu++; break; }
      if (IX[id] === x && IY[id] === y && IZ[id] === z) { IDS[v] = id; break; }
      h = (h + 1) & masque;
    }
  }
  const out = new Uint16Array(nv * 4).fill(65535), nt = nv / 3;
  for (let t = 0; t < nt; t++) {
    const o = t * 9, ux = p[o + 3] - p[o], uy = p[o + 4] - p[o + 1], uz = p[o + 5] - p[o + 2], vx = p[o + 6] - p[o], vy = p[o + 7] - p[o + 1], vz = p[o + 8] - p[o + 2];
    let a = uy * vz - uz * vy, b = uz * vx - ux * vz, c = ux * vy - uy * vx; const l = Math.sqrt(a * a + b * b + c * c) || 1;
    FN[t * 3] = a / l; FN[t * 3 + 1] = b / l; FN[t * 3 + 2] = c / l;
  }
  const poser = (c) => {   // l'arête opposée au coin c est exposée
    const t = (c / 3) | 0, k = c % 3, i = t * 3 + (k + 1) % 3, j = t * 3 + (k + 2) % 3;
    const ax = p[j * 3] - p[i * 3], ay = p[j * 3 + 1] - p[i * 3 + 1], az = p[j * 3 + 2] - p[i * 3 + 2], bx = p[c * 3] - p[i * 3], by = p[c * 3 + 1] - p[i * 3 + 1], bz = p[c * 3 + 2] - p[i * 3 + 2];
    const la = ax * ax + ay * ay + az * az || 1, cx = ay * bz - az * by, cy = az * bx - ax * bz, cz = ax * by - ay * bx, h = Math.sqrt((cx * cx + cy * cy + cz * cz) / la);
    out[i * 4 + k] = 0; out[j * 4 + k] = 0; out[c * 4 + k] = Math.min(65535, (h / PORTEE) * 65535);
  };
  const meme = (v, u) => !N || N[v * 3] * N[u * 3] + N[v * 3 + 1] * N[u * 3 + 1] + N[v * 3 + 2] * N[u * 3 + 2] > 0.97;
  // Chaque arête attend son second triangle ; celles qui restent seules sont des bords libres de tôle.
  for (let c = 0; c < nt * 3; c++) {
    const t = (c / 3) | 0, k = c % 3, i = t * 3 + (k + 1) % 3, j = t * 3 + (k + 2) % 3; let a = IDS[i], b = IDS[j];
    if (a === b) continue;
    if (a > b) { const x = a; a = b; b = x; }
    let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663); h = (h ^ (h >>> 15)) & masque;
    for (;;) {
      const e = TA[h];
      if (!e) { TA[h] = c + 1; KA[h] = a; KB[h] = b; SU[h] = 0; break; }
      if (KA[h] === a && KB[h] === b) {
        SU[h] = 1;
        const c2 = e - 1, t2 = (c2 / 3) | 0, dot = FN[t * 3] * FN[t2 * 3] + FN[t * 3 + 1] * FN[t2 * 3 + 1] + FN[t * 3 + 2] * FN[t2 * 3 + 2];
        if (dot < 0.94) {
          const creux = (p[c2 * 3] - p[i * 3]) * FN[t * 3] + (p[c2 * 3 + 1] - p[i * 3 + 1]) * FN[t * 3 + 1] + (p[c2 * 3 + 2] - p[i * 3 + 2]) * FN[t * 3 + 2];
          if (creux < 0) {
            const i2 = t2 * 3 + (c2 % 3 + 1) % 3, j2 = t2 * 3 + (c2 % 3 + 2) % 3, vi = IDS[i2] === IDS[i] ? i2 : j2, vj = vi === i2 ? j2 : i2;
            if (!(meme(i, vi) && meme(j, vj))) { poser(c); poser(c2); }
          }
        }
        break;
      }
      h = (h + 1) & masque;
    }
  }
  for (let h = 0; h <= masque; h++) if (TA[h] && !SU[h]) poser(TA[h] - 1);
  geo.setAttribute('aPatA', new THREE.BufferAttribute(out, 4, true));
}
