// Rayon de visée (coupe-visee.js) à travers une pièce. three.js essaie tous les triangles d'une pièce dont la boîte est touchée :
// 8 000 à 40 000 par rayon dans la tête, un tiers du temps de la page (critique « vitesse » du 2026-12-22). Ici, les triangles d'une
// pièce sont rangés une fois en boîtes emboîtées (gardées par géométrie), et seules les boîtes que le rayon traverse sont ouvertes :
// quelques dizaines de triangles essayés. Mêmes calculs, donc mêmes réponses que Mesh.raycast ; rien n'est alloué, sauf le point retenu.
import * as THREE from 'three';

const PEU = 8; // triangles d'une boîte qu'on ne partage plus (réglage essayé dans Node)
const _i = new THREE.Matrix4(), _r = new THREE.Ray(), _s = new THREE.Sphere(), _h = new THREE.Vector3();
const A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3(), Q = new THREE.Vector3(), P = new THREE.Vector3();
const pile = new Int32Array(128);
const rangees = new WeakMap(); // géométrie → ses boîtes (pas dans userData : une copie de géométrie partage celui de l'original)

/** Cette pièce se vise-t-elle ici ? (une seule matière, tous ses triangles, pas d'exemplaires ni de formes mêlées ; sinon Mesh.raycast) */
export function visable(o) {
  const g = o.geometry, p = g.attributes.position;
  return o.raycast === THREE.Mesh.prototype.raycast && !Array.isArray(o.material) && !o.isInstancedMesh && !o.isBatchedMesh && !o.isSkinnedMesh && !!p && p.itemSize === 3 && !p.isInterleavedBufferAttribute && !p.normalized && !g.morphAttributes.position
    && g.drawRange.start === 0 && g.drawRange.count === Infinity;
}

/** Range les triangles de g en boîtes : bornes (6 nombres par boîte), suite (boîte partagée : sa 2e moitié, la 1re vient juste après ;
 *  dernière boîte : son premier triangle dans ordre), nb (0 : partagée ; sinon ses triangles). */
export function ranger(g) {
  const p = g.attributes.position, ix = g.index, a = p.array, I = ix?.array, n = ((ix ? ix.count : p.count) / 3) | 0;
  const ordre = new Uint32Array(n), mi = new Float32Array(3 * n), max = Math.max(1, 2 * Math.ceil(n / 2)); // (au moins un triangle par boîte)
  let bornes = new Float32Array(6 * max), suite = new Uint32Array(max), nb = new Uint8Array(max), fin = 0;
  const som = (t, k) => 3 * (I ? I[3 * t + k] : 3 * t + k);
  for (let t = 0; t < n; t++) {
    ordre[t] = t;
    const u = som(t, 0), v = som(t, 1), w = som(t, 2);
    for (let c = 0; c < 3; c++) mi[3 * t + c] = (Math.min(a[u + c], a[v + c], a[w + c]) + Math.max(a[u + c], a[v + c], a[w + c])) / 2;
  }
  const agrandir = () => { const f = (T, k) => { const N = new T.constructor(T.length * 2); N.set(T); return N; }; bornes = f(bornes); suite = f(suite); nb = f(nb); };
  function boite(de, a1) { // triangles ordre[de…a1[ ; rend le numéro de la boîte
    if (fin === nb.length) agrandir();
    const b = fin++;
    let x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity, cx0 = Infinity, cy0 = Infinity, cz0 = Infinity, cx1 = -Infinity, cy1 = -Infinity, cz1 = -Infinity;
    for (let i = de; i < a1; i++) {
      const t = ordre[i];
      for (let k = 0; k < 3; k++) { const s = som(t, k), x = a[s], y = a[s + 1], z = a[s + 2]; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; if (z < z0) z0 = z; if (z > z1) z1 = z; }
      const x = mi[3 * t], y = mi[3 * t + 1], z = mi[3 * t + 2];
      if (x < cx0) cx0 = x; if (x > cx1) cx1 = x; if (y < cy0) cy0 = y; if (y > cy1) cy1 = y; if (z < cz0) cz0 = z; if (z > cz1) cz1 = z;
    }
    const e = 2e-6 * Math.max(x1 - x0, y1 - y0, z1 - z0) + 1e-6 * Math.max(Math.abs(x0), Math.abs(x1), Math.abs(y0), Math.abs(y1), Math.abs(z0), Math.abs(z1)); // (un rien de plus large : arrondis)
    bornes[6 * b] = x0 - e; bornes[6 * b + 1] = y0 - e; bornes[6 * b + 2] = z0 - e; bornes[6 * b + 3] = x1 + e; bornes[6 * b + 4] = y1 + e; bornes[6 * b + 5] = z1 + e;
    if (a1 - de <= PEU) { nb[b] = a1 - de; suite[b] = de; return b; }
    const dx = cx1 - cx0, dy = cy1 - cy0, dz = cz1 - cz0, c = dx >= dy && dx >= dz ? 0 : dy >= dz ? 1 : 2, m = c === 0 ? (cx0 + cx1) / 2 : c === 1 ? (cy0 + cy1) / 2 : (cz0 + cz1) / 2;
    let i = de, j = a1 - 1;
    while (i <= j) if (mi[3 * ordre[i] + c] < m) i++; else { const t = ordre[i]; ordre[i] = ordre[j]; ordre[j] = t; j--; }
    if (i === de || i === a1) i = (de + a1) >> 1; // (tous du même côté)
    boite(de, i);
    const d = boite(i, a1);
    suite[b] = d;
    return b;
  }
  if (n) boite(0, n);
  return { p, version: p.version, ix, vix: ix?.version, ordre, bornes: bornes.slice(0, 6 * fin), suite: suite.slice(0, fin), nb: nb.slice(0, fin) };
}

export const compte = { triangles: 0 }; // (essais : triangles essayés)
/** Boîtes de g, ou null si sa forme change en ce moment (bague indicatrice qui cède) : tous ses triangles sont alors essayés, et elle
 *  n'est rangée de nouveau qu'une fois arrêtée. */
function boitesDe(g) {
  const p = g.attributes.position, ix = g.index;
  let G = rangees.get(g);
  if (!G || G.p !== p || G.ix !== ix) rangees.set(g, G = ranger(g));
  else if (G.version !== p.version || G.vix !== ix?.version) {
    if (G.vue !== p.version) { G.vue = p.version; G.essais = 0; }
    if (++G.essais < 6) return null;
    rangees.set(g, G = ranger(g));
  }
  return G;
}
/** Range d'avance les pièces visables de racine, une par une (générateur : la coupe s'en sert quand rien d'autre ne travaille). */
export function* rangerTout(racine) {
  const l = [];
  racine.traverse((o) => { if (o.isMesh && !o.userData.verre && !o.userData.contour && visable(o) && !l.includes(o.geometry)) l.push(o.geometry); });
  for (const g of l) if (g.attributes.position && !rangees.has(g)) { boitesDe(g); yield; }
}

let a = null, I = null, mat = null, M = null, monde = null, enleveP = null, mieux = Infinity, trouve = false; // rayon en cours
function essayer(t) {
  const x = 3 * (I ? I[3 * t] : 3 * t), y = 3 * (I ? I[3 * t + 1] : 3 * t + 1), z = 3 * (I ? I[3 * t + 2] : 3 * t + 2);
  A.set(a[x], a[x + 1], a[x + 2]); B.set(a[y], a[y + 1], a[y + 2]); C.set(a[z], a[z + 1], a[z + 2]);
  if (!_r.intersectTriangle(A, B, C, false, Q)) return;
  const d = Q.applyMatrix4(M).distanceTo(monde.origin);
  if (d >= mieux || enleveP(mat, Q)) return;
  mieux = d; trouve = true; P.copy(Q);
}
/**
 * Premier point de la pièce o (matière m) sur le rayon (monde) que enleve(m, point) ne retire pas, ajouté à touches comme le ferait
 * Mesh.raycast avec les deux faces des triangles ; loin : distance d'une pièce déjà trouvée, rien à chercher au-delà. Rend la distance.
 */
export function viser(o, m, rayon, enleve, touches, loin = Infinity) {
  const g = o.geometry;
  if (!g.boundingSphere) g.computeBoundingSphere();
  _s.copy(g.boundingSphere).applyMatrix4(o.matrixWorld);
  if (!_s.containsPoint(rayon.origin) && !rayon.intersectSphere(_s, _h)) return loin;
  _r.copy(rayon).applyMatrix4(_i.copy(o.matrixWorld).invert());
  if (!_r.intersectsBox(g.boundingBox)) return loin;
  const G = boitesDe(g), p = g.attributes.position;
  a = p.array; I = g.index?.array; mat = m; M = o.matrixWorld; monde = rayon; enleveP = enleve; mieux = loin; trouve = false;
  if (!G) { const n = ((I ? g.index.count : p.count) / 3) | 0; compte.triangles += n; for (let t = 0; t < n; t++) essayer(t); } else if (G.nb.length) {
    const { bornes, suite, nb, ordre } = G, { origin: { x: ox, y: oy, z: oz }, direction: d } = _r, kx = 1 / d.x, ky = 1 / d.y, kz = 1 / d.z;
    // (le long d'un rayon, la distance dans le monde est proportionnelle à celle du repère de la pièce)
    const k = (1 + 1e-6) / (Q.copy(d).add(_r.origin).applyMatrix4(M).distanceTo(rayon.origin) || 1);
    let h = 0;
    pile[h++] = 0;
    while (h) {
      // le rayon traverse-t-il cette boîte, avant ce qu'on a déjà trouvé ? (un 0 × ∞ ne compte pas)
      const b = pile[--h], q = 6 * b;
      let t0 = 0, t1 = mieux * k, u = (bornes[q] - ox) * kx, v = (bornes[q + 3] - ox) * kx, w;
      if (u > v) { w = u; u = v; v = w; } if (u > t0) t0 = u; if (v < t1) t1 = v;
      u = (bornes[q + 1] - oy) * ky; v = (bornes[q + 4] - oy) * ky;
      if (u > v) { w = u; u = v; v = w; } if (u > t0) t0 = u; if (v < t1) t1 = v;
      u = (bornes[q + 2] - oz) * kz; v = (bornes[q + 5] - oz) * kz;
      if (u > v) { w = u; u = v; v = w; } if (u > t0) t0 = u; if (v < t1) t1 = v;
      if (t0 > t1) continue;
      const n = nb[b];
      if (!n) { pile[h++] = suite[b]; pile[h++] = b + 1; continue; }
      compte.triangles += n;
      for (let j = suite[b]; j < suite[b] + n; j++) essayer(ordre[j]);
    }
  }
  if (trouve) touches.push({ object: o, point: P.clone(), distance: mieux, face: null });
  return mieux;
}
