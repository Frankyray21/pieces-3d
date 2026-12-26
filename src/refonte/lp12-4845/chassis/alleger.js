// Allègement des formes prises dans la machine entière : les détails plus fins que « pas » (chanfreins, écailles de soudure,
// facettes d'un perçage de 3 mm) se ferment sur leur sommet voisin et leurs triangles disparaissent. Les pièces vues seules
// gardent leur géométrie d'origine ; une géométrie partagée n'est traitée qu'une fois. Un corps fermé plus mince que le pas (tôle,
// sangle, bande collée) garde son épaisseur : le pas y est ramené au tiers, sinon ses deux faces se fermeraient l'une sur l'autre.
import * as THREE from 'three';

let TA = 0, tete, suiv, exact, suivE;
const tables = (n) => { let t = 256; while (t < 2 * n) t *= 2; if (t > TA) { TA = t; tete = new Int32Array(t); suiv = new Int32Array(t); exact = new Int32Array(t); suivE = new Int32Array(t); } tete.fill(-1, 0, t); exact.fill(-1, 0, t); return t - 1; };
/** Carré du pas de chaque sommet unique (id : premier sommet au même endroit), selon l'épaisseur 2 V / S de son corps. */
function pasDesCorps(a, idx, nt, id, e) {
  const n = id.length, pere = new Int32Array(n), pas = new Float32Array(n).fill(e * e), Q = new Float64Array(5 * n), chef = (i) => { while (pere[i] !== i) i = pere[i] = pere[pere[i]]; return i; };
  for (let v = 0; v < n; v++) pere[v] = v;
  const S = (t) => (idx ? idx[t] : t);
  for (let t = 0; t < 3 * nt; t += 3) { const i = chef(id[S(t)]), j = chef(id[S(t + 1)]); if (i !== j) pere[j] = i; const k = chef(id[S(t + 2)]); if (i !== k) pere[k] = i; }
  for (let t = 0; t < 3 * nt; t += 3) {
    const i = 3 * S(t), j = 3 * S(t + 1), k = 3 * S(t + 2), c = chef(id[i / 3]), ux = a[j] - a[i], uy = a[j + 1] - a[i + 1], uz = a[j + 2] - a[i + 2], vx = a[k] - a[i], vy = a[k + 1] - a[i + 1], vz = a[k + 2] - a[i + 2];
    const x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, q = 5 * c, o = 3 * c;
    Q[q] += (a[i] - a[o]) * x + (a[i + 1] - a[o + 1]) * y + (a[i + 2] - a[o + 2]) * z; Q[q + 1] += Math.sqrt(x * x + y * y + z * z); Q[q + 2] += x; Q[q + 3] += y; Q[q + 4] += z;
  }
  for (let v = 0; v < n; v++) if (id[v] === v) {
    const q = 5 * chef(v), s = Q[q + 1], ep = (2 / 3) * Math.abs(Q[q]) / s;                       // Q : 6 V, puis 2 S et ses composantes
    if (ep < 1.3 * e && Math.hypot(Q[q + 2], Q[q + 3], Q[q + 4]) < 0.01 * s) pas[v] = (0.35 * ep) ** 2;   // peau ouverte : pas d'épaisseur à garder
  }
  return pas;
}
// Rangé par la géométrie elle-même (WeakMap), et non par son numéro : refaite à chaque ouverture de la machine, elle y laissait
// 55 Mo de plus à chaque retour à la vue d'ensemble. Une géométrie gardée d'une ouverture à l'autre n'est toujours traitée qu'une fois.
const faits = new WeakMap(), box = new THREE.Box3(), dim = new THREE.Vector3();
function reduire(geo, pas) {
  const P = geo.attributes.position, idx = geo.index?.array, nt = (idx ? idx.length : P.count) / 3;
  if (nt < 24 || P.isInterleavedBufferAttribute) return geo;
  { const q = P.array, m = [1e9, 1e9, 1e9], M = [-1e9, -1e9, -1e9]; for (let i = 0; i < q.length; i += 3) for (let c = 0; c < 3; c++) { const v = q[i + c]; if (v < m[c]) m[c] = v; if (v > M[c]) M[c] = v; } box.min.fromArray(m); box.max.fromArray(M); box.getSize(dim); }
  const e = Math.min(pas, dim.length() * 0.03); if (e < 1e-4) return geo;
  // Regroupement des sommets : chacun rejoint le représentant le plus proche à moins de e, dans sa case (large de 2 e) ou les sept plus proches voisines (tables
  // d'adressage : deux cases qui tombent au même rang ne gênent pas, la distance tranche).
  const a = P.array, n = P.count, rep = new Int32Array(n), id = new Int32Array(n), M = tables(n), inv = 0.5 / e, ox = box.min.x, oy = box.min.y, oz = box.min.z;
  const h = (i, j, k) => (Math.imul(i, 73856093) ^ Math.imul(j, 19349663) ^ Math.imul(k, 83492791)) & M;
  for (let v = 0; v < n; v++) {
    const x = a[3 * v], y = a[3 * v + 1], z = a[3 * v + 2], c0 = h(Math.round((x - ox) * 2e4), Math.round((y - oy) * 2e4), Math.round((z - oz) * 2e4));
    let r = exact[c0]; while (r >= 0 && !(Math.abs(a[3 * r] - x) < 2e-5 && Math.abs(a[3 * r + 1] - y) < 2e-5 && Math.abs(a[3 * r + 2] - z) < 2e-5)) r = suivE[r];
    if (r >= 0) id[v] = r; else { id[v] = v; suivE[v] = exact[c0]; exact[c0] = v; }
  }
  const e2 = pasDesCorps(a, idx, nt, id, e);
  for (let v = 0; v < n; v++) {
    if (id[v] !== v) { rep[v] = rep[id[v]]; continue; }          // sommets confondus : une seule recherche par position
    const x = a[3 * v], y = a[3 * v + 1], z = a[3 * v + 2], fx = (x - ox) * inv, fy = (y - oy) * inv, fz = (z - oz) * inv, i = Math.floor(fx), j = Math.floor(fy), k = Math.floor(fz);
    let r = -1, m = e2[v]; const di = fx - i < 0.5 ? -1 : 1, dj = fy - j < 0.5 ? -1 : 1, dk = fz - k < 0.5 ? -1 : 1;
    for (let w8 = 0; w8 < 8; w8++) {
      for (let q = tete[h(w8 & 1 ? i + di : i, w8 & 2 ? j + dj : j, w8 & 4 ? k + dk : k)]; q >= 0; q = suiv[q]) { const u = a[3 * q] - x, w = a[3 * q + 1] - y, t = a[3 * q + 2] - z, d = u * u + w * w + t * t; if (d < m) { m = d; r = q; } }
    }
    if (r < 0) { r = v; const c = h(i, j, k); suiv[v] = tete[c]; tete[c] = v; }
    rep[v] = r;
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
    const g = m.geometry; let par = faits.get(g); if (!par) faits.set(g, par = new Map());
    if (!par.has(pas)) par.set(pas, reduire(g, pas));
    m.geometry = par.get(pas);
  });
  return o;
}
