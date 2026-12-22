// Allègement des vues d'ensemble : les détails plus petits que « pas » (chanfreins de têtes de vis, filets, gorges) sont repliés sur un sommet voisin.
// Chaque sommet garde sa place exacte tant qu'aucun voisin n'est à moins d'un pas ; les normales ne changent pas, les surfaces restent fermées.
import { THREE } from '../outils.js';

function replier(g, pas) {
  const P = g.attributes.position, N = g.attributes.normal, I = g.index, n = I ? I.count : P.count;
  if (!N || n < 90) return g;
  const p = P.array, nr = N.array, k = 1 / pas, nv = P.count, rep = new Int32Array(nv);
  // table à adressage ouvert : cellule -> premier sommet rencontré
  let t = 1; while (t < nv * 2) t <<= 1;
  const tab = new Int32Array(t).fill(-1), cle = new Int32Array(t);
  for (let v = 0, i = 0; v < nv; v++, i += 3) {
    // cellule sur 32 bits (X sur 3 m, Y et Z sur 6 m : plus que toute pièce de l'avance)
    const c = ((Math.floor(p[i] * k) & 1023) << 22) | ((Math.floor(p[i + 1] * k) & 2047) << 11) | (Math.floor(p[i + 2] * k) & 2047);
    let h = Math.imul(c, 0x9e3779b1); h = (h ^ (h >>> 15)) & (t - 1);
    while (tab[h] >= 0 && cle[h] !== c) h = (h + 1) & (t - 1);
    if (tab[h] < 0) { tab[h] = v; cle[h] = c; }
    rep[v] = tab[h];
  }
  const op = new Float32Array(n * 3), on = new Float32Array(n * 3); let m = 0;
  for (let i = 0; i < n; i += 3) {
    const a = I ? I.array[i] : i, b = I ? I.array[i + 1] : i + 1, c = I ? I.array[i + 2] : i + 2, A = rep[a], B = rep[b], C = rep[c];
    if (A === B || B === C || A === C) continue;
    for (let s = 0; s < 3; s++, m += 3) {
      const r = (s === 0 ? A : s === 1 ? B : C) * 3, v = (s === 0 ? a : s === 1 ? b : c) * 3;
      op[m] = p[r]; op[m + 1] = p[r + 1]; op[m + 2] = p[r + 2]; on[m] = nr[v]; on[m + 1] = nr[v + 1]; on[m + 2] = nr[v + 2];
    }
  }
  if (m > n * 3 * 0.9) return g;
  const o = new THREE.BufferGeometry(); o.userData.replie = true;
  o.setAttribute('position', new THREE.BufferAttribute(op.slice(0, m), 3)); o.setAttribute('normal', new THREE.BufferAttribute(on.slice(0, m), 3));
  return o;
}
/** Allège tous les maillages d'un objet (les étiquettes imprimées et les boyaux gardent leur géométrie). */
export function alleger(o, pas = 0.003) {
  o.traverse((q) => { if (q.isMesh && !q.material.map && !/^hose/.test(q.material.name)) q.geometry = replier(q.geometry, pas); });
  return o;
}
