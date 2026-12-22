// Allègement des formes prises dans la machine entière : les détails plus fins que « pas » (chanfreins, écailles de soudure,
// facettes d'un perçage de 3 mm) se ferment sur leur sommet voisin et leurs triangles disparaissent. Les pièces vues seules
// gardent leur géométrie d'origine ; une géométrie partagée n'est traitée qu'une fois.
import * as THREE from 'three';

const faits = new Map(), box = new THREE.Box3(), dim = new THREE.Vector3();
function reduire(geo, pas) {
  const P = geo.attributes.position, idx = geo.index?.array, nt = (idx ? idx.length : P.count) / 3;
  if (nt < 24 || P.isInterleavedBufferAttribute) return geo;
  box.setFromBufferAttribute(P).getSize(dim);
  const e = Math.min(pas, dim.length() * 0.03); if (e < 1e-4) return geo;
  // Regroupement des sommets : chacun rejoint le premier représentant à moins de e, dans sa case ou les voisines.
  const e2 = e * e, a = P.array, n = P.count, rep = new Int32Array(n), tete = new Map(), suiv = new Int32Array(n).fill(-1);
  const inv = 1 / e, ox = box.min.x, oy = box.min.y, oz = box.min.z, cle = (i, j, k) => (i * 2097152 + j) * 2097152 + k;
  // Sommets confondus d'abord (géométries sans index) : une seule recherche par position.
  const exact = new Map();
  for (let v = 0; v < n; v++) {
    const x = a[3 * v], y = a[3 * v + 1], z = a[3 * v + 2], kx = cle(Math.round((x - ox) * 2e4), Math.round((y - oy) * 2e4), Math.round((z - oz) * 2e4));
    const deja = exact.get(kx); if (deja !== undefined) { rep[v] = deja; continue; }
    const fx = (x - ox) * inv, fy = (y - oy) * inv, fz = (z - oz) * inv, i = Math.floor(fx) + 1, j = Math.floor(fy) + 1, k = Math.floor(fz) + 1;
    let r = -1, m = e2;
    for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) for (let dk = -1; dk <= 1; dk++) {
      for (let q = tete.get(cle(i + di, j + dj, k + dk)) ?? -1; q >= 0; q = suiv[q]) { const u = a[3 * q] - x, w = a[3 * q + 1] - y, t = a[3 * q + 2] - z, d = u * u + w * w + t * t; if (d < m) { m = d; r = q; } }
    }
    if (r < 0) { r = v; const c = cle(i, j, k); suiv[v] = tete.get(c) ?? -1; tete.set(c, v); }
    rep[v] = r; exact.set(kx, r);
  }
  const garde = [];
  for (let t = 0; t < nt; t++) { const i = idx ? idx[3 * t] : 3 * t, j = idx ? idx[3 * t + 1] : 3 * t + 1, k = idx ? idx[3 * t + 2] : 3 * t + 2, A = rep[i], B = rep[j], D = rep[k]; if (A !== B && B !== D && A !== D) garde.push(i, j, k); }
  if (garde.length < 24 || garde.length > nt * 3 * 0.92) return geo;
  const g = new THREE.BufferGeometry(), place = new Int32Array(n).fill(-1), ordre = [];
  for (const v of garde) if (place[v] < 0) { place[v] = ordre.length; ordre.push(v); }
  for (const [nom, at] of Object.entries(geo.attributes)) {
    if (at.isInterleavedBufferAttribute) return geo;
    const s = at.itemSize, o = new at.array.constructor(ordre.length * s), pos = nom === 'position';
    ordre.forEach((v, i) => { const q = pos ? rep[v] : v; for (let c = 0; c < s; c++) o[i * s + c] = at.array[q * s + c]; });
    g.setAttribute(nom, new THREE.BufferAttribute(o, s, at.normalized));
  }
  g.setIndex(garde.map((v) => place[v])); g.userData = { ...geo.userData }; return g;
}
/** Allège tous les maillages d'un objet déjà posé (sauf les étiquettes) ; renvoie l'objet. */
export function allegerObjet(o, pas = 0.0025) {
  o.traverse((m) => {
    if (!m.isMesh || m.userData.imprime || !m.geometry?.attributes.position || m.geometry.morphAttributes?.position) return;
    const c = `${m.geometry.uuid}:${pas}`; if (!faits.has(c)) faits.set(c, reduire(m.geometry, pas));
    m.geometry = faits.get(c);
  });
  return o;
}
