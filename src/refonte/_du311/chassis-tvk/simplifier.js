// Machine complète : les détails de quelques millimètres sont fondus (sommets rapprochés), invisibles à cette échelle ; les feuilles
// elles-mêmes gardent toutes leurs facettes. Une géométrie partagée n'est traitée qu'une fois.
import * as THREE from 'three';

const NQ = 2.2, EP = 0.0005;
// Tables à adressage ouvert, gardées d'une géométrie à l'autre : dix fois moins de travail qu'une Map par sommet.
let TP = new Int32Array(1 << 12), TV = new Int32Array(1 << 12);
const melange = (a, b, c) => { let h = Math.imul(a, 73856093) ^ Math.imul(b, 19349663) ^ Math.imul(c, 83492791); h = Math.imul(h ^ (h >>> 15), 0x9e3779b1); return h ^ (h >>> 13); };
/** Fond les sommets d'une même cellule (pas, m) et de même normale approchée ; retire les triangles devenus plats. */
function fusionner(g, pas) {
  const P = g.attributes.position.array, N = g.attributes.normal?.array, X = g.index?.array, nv = P.length / 3, nt = (X ? X.length : nv) / 3;
  if (!N || nt < 60 || g.attributes.position.isInterleavedBufferAttribute || Object.keys(g.attributes).some((k) => k !== 'position' && k !== 'normal' && k !== 'uv')) return null;
  // Peu d'arêtes plus courtes que le pas : rien à gagner, on évite la table (deux tiers des maillages)
  let court = 0; const p2 = 1.6 * pas * pas, vise = nt * 0.07;
  for (let i = 0; i < nt * 3 && court < vise; i += 3) {
    const a = 3 * (X ? X[i] : i), b = 3 * (X ? X[i + 1] : i + 1), c = 3 * (X ? X[i + 2] : i + 2), ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2], wx = ux - vx, wy = uy - vy, wz = uz - vz;
    if (ux * ux + uy * uy + uz * uz < p2 || vx * vx + vy * vy + vz * vz < p2 || wx * wx + wy * wy + wz * wz < p2) court++;
  }
  if (court < vise) return null;
  let t = 1 << 6; while (t < nv * 2) t <<= 1; if (TP.length < t) { TP = new Int32Array(t); TV = new Int32Array(t); } TP.fill(-1, 0, t); TV.fill(-1, 0, t);
  const k1 = 1 / pas, cel = new Int32Array(nv * 3), prem = new Int32Array(nv), pid = new Int32Array(nv), vid = new Int32Array(nv), nor = new Int32Array(nv), de = new Int32Array(nv); let nc = 0, ns = 0;
  for (let i = 0, a = 0; i < nv; i++, a += 3) {
    const x = Math.round(P[a] * k1), y = Math.round(P[a + 1] * k1), z = Math.round(P[a + 2] * k1); let h = melange(x, y, z) & (t - 1), c;
    for (;;) { c = TP[h]; if (c < 0) { c = nc++; TP[h] = c; cel[3 * c] = x; cel[3 * c + 1] = y; cel[3 * c + 2] = z; break; } if (cel[3 * c] === x && cel[3 * c + 1] === y && cel[3 * c + 2] === z) break; h = (h + 1) & (t - 1); }
    pid[i] = c;
  }
  // Tôle plus mince que le pas : ses deux faces tomberaient l'une sur l'autre et la pièce se verrait tantôt de face, tantôt de
  // dos. Une cellule où deux faces se tournent le dos est coupée en deux au milieu de l'épaisseur (jusqu'à trois directions).
  const ref = new Int32Array(nc * 3).fill(-1), devant = new Float32Array(nc * 3).fill(-1e9), dos = new Float32Array(nc * 3).fill(1e9);
  for (let i = 0, a = 0; i < nv; i++, a += 3) for (let q = 3 * pid[i], f = q + 3; q < f; q++) {
    const r = ref[q]; if (r < 0) { ref[q] = a; devant[q] = P[a] * N[a] + P[a + 1] * N[a + 1] + P[a + 2] * N[a + 2]; break; }
    const e = N[a] * N[r] + N[a + 1] * N[r + 1] + N[a + 2] * N[r + 2], d = P[a] * N[r] + P[a + 1] * N[r + 1] + P[a + 2] * N[r + 2];
    if (e > 0.8) { if (d > devant[q]) devant[q] = d; break; } if (e < -0.8) { if (d < dos[q]) dos[q] = d; break; }
  }
  const sous = new Int32Array(nc * 8).fill(-1); let np = 0;
  for (let i = 0, a = 0; i < nv; i++, a += 3) {
    let k = 8 * pid[i];
    for (let j = 0, q = 3 * pid[i]; j < 3; j++, q++) { const r = ref[q]; if (r >= 0 && devant[q] - dos[q] > EP && P[a] * N[r] + P[a + 1] * N[r + 1] + P[a + 2] * N[r + 2] > (devant[q] + dos[q]) / 2) k += 1 << j; }
    let c = sous[k]; if (c < 0) { c = sous[k] = np++; prem[c] = a; } pid[i] = c;
    const n = (Math.round(N[a] * NQ) + 3) * 64 + (Math.round(N[a + 1] * NQ) + 3) * 8 + Math.round(N[a + 2] * NQ) + 3; let u = melange(c, n, 7) & (t - 1), w;
    for (;;) { w = TV[u]; if (w < 0) { w = ns++; TV[u] = w; de[w] = i; nor[w] = n; break; } if (pid[de[w]] === c && nor[w] === n) break; u = (u + 1) & (t - 1); }
    vid[i] = w;
  }
  const T = ns > 65535 ? new Uint32Array(nt * 3) : new Uint16Array(nt * 3); let m = 0;
  for (let i = 0; i < nt * 3; i += 3) { const a = X ? X[i] : i, b = X ? X[i + 1] : i + 1, c = X ? X[i + 2] : i + 2; if (pid[a] === pid[b] || pid[b] === pid[c] || pid[a] === pid[c]) continue; T[m] = vid[a]; T[m + 1] = vid[b]; T[m + 2] = vid[c]; m += 3; }
  if (m > nt * 3 * 0.92 || !m) return null;
  const o = new THREE.BufferGeometry(), pos = new Float32Array(ns * 3), nn = new Float32Array(ns * 3);
  for (let i = 0; i < ns; i++) { const a = 3 * de[i], c = prem[pid[de[i]]], q = 3 * i; pos[q] = P[c]; pos[q + 1] = P[c + 1]; pos[q + 2] = P[c + 2]; nn[q] = N[a]; nn[q + 1] = N[a + 1]; nn[q + 2] = N[a + 2]; }
  o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(nn, 3)); o.setIndex(new THREE.BufferAttribute(T.slice(0, m), 1)); o.userData = { ...g.userData };
  return o;
}
/** Allège tous les maillages d'un objet déjà posé. garder(mesh) : maillages laissés tels quels. */
// Zinc et laiton (raccords) : moins (fin × pas) et 5 mm au plus, les boyaux s'y vissent.
export function simplifier(racine, pas = 0.0035, garder = () => false, fin = 0.5) {
  const vus = new Map();
  racine.traverse((m) => {
    if (!m.isMesh || garder(m) || m.material?.map || Array.isArray(m.material)) return; const g = m.geometry; let r = vus.get(g);
    if (r === undefined) { r = g.userData.replie ? null : fusionner(g, /zinc|brass/i.test(m.material.name || '') ? Math.min(pas * fin, 0.00525) : pas); vus.set(g, r); }
    if (r) m.geometry = r;
  });
}
