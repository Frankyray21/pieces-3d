// Machine complète : les détails de quelques millimètres sont fondus (sommets rapprochés), invisibles à cette échelle ; les feuilles
// elles-mêmes gardent toutes leurs facettes. Une géométrie partagée n'est traitée qu'une fois.
import * as THREE from 'three';

const NQ = 2.2;
/** Fond les sommets d'une même cellule (pas, m) et de même normale approchée ; retire les triangles devenus plats. */
function fusionner(g, pas) {
  const P = g.attributes.position.array, N = g.attributes.normal?.array, X = g.index?.array, nv = P.length / 3, nt = (X ? X.length : nv) / 3;
  if (!N || nt < 60 || g.attributes.position.isInterleavedBufferAttribute || Object.keys(g.attributes).some((k) => k !== 'position' && k !== 'normal' && k !== 'uv')) return null;
  const pc = new Map(), pid = new Int32Array(nv), vc = new Map(), vid = new Int32Array(nv), px = [], np = [], nn = [], k1 = 1 / pas;
  for (let i = 0; i < nv; i++) {
    const a = 3 * i, k = (Math.round(P[a] * k1) + 4000) * 67108864 + (Math.round(P[a + 1] * k1) + 4000) * 8192 + Math.round(P[a + 2] * k1) + 4000;
    let c = pc.get(k); if (c === undefined) { c = pc.size; pc.set(k, c); px.push(P[a], P[a + 1], P[a + 2]); } pid[i] = c;
    const q = c * 512 + (Math.round(N[a] * NQ) + 3) * 64 + (Math.round(N[a + 1] * NQ) + 3) * 8 + Math.round(N[a + 2] * NQ) + 3;
    let v = vc.get(q); if (v === undefined) { v = vc.size; vc.set(q, v); np.push(c); nn.push(N[a], N[a + 1], N[a + 2]); } vid[i] = v;
  }
  const t = [];
  for (let i = 0; i < nt * 3; i += 3) { const a = X ? X[i] : i, b = X ? X[i + 1] : i + 1, c = X ? X[i + 2] : i + 2; if (pid[a] === pid[b] || pid[b] === pid[c] || pid[a] === pid[c]) continue; t.push(vid[a], vid[b], vid[c]); }
  if (t.length > nt * 3 * 0.92 || !t.length) return null;
  const o = new THREE.BufferGeometry(), pos = new Float32Array(np.length * 3); for (let i = 0; i < np.length; i++) { const c = np[i] * 3; pos[3 * i] = px[c]; pos[3 * i + 1] = px[c + 1]; pos[3 * i + 2] = px[c + 2]; }
  o.setAttribute('position', new THREE.BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(nn), 3)); o.setIndex(t); o.userData = { ...g.userData };
  return o;
}
/** Allège tous les maillages d'un objet déjà posé. garder(mesh) : maillages laissés tels quels. */
// Zinc et laiton (raccords) : deux fois moins, les boyaux s'y vissent.
export function simplifier(racine, pas = 0.0035, garder = () => false) {
  const vus = new Map();
  racine.traverse((m) => {
    if (!m.isMesh || garder(m) || m.material?.map || Array.isArray(m.material)) return; const g = m.geometry; let r = vus.get(g);
    if (r === undefined) { r = fusionner(g, /zinc|brass/i.test(m.material.name || '') ? pas * 0.5 : pas); vus.set(g, r); }
    if (r) m.geometry = r;
  });
}
