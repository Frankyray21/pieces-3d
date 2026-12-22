// Formes des boyaux vers la tête : tube sur points calculés, gaine de textile plissée, liens.
import { S, G, THREE, fondre } from '../commun.js';
import { habille } from '../raccords.js';
import { mat as matiere, withFinish } from '../../../viewer/materials.js';

const V3 = THREE.Vector3, Y = new V3(0, 1, 0);
let MG = null, MB = null;
/** Textile tissé gris foncé de la couette (photo de la tête) : mat, trame fine en relief. */
const matGaine = () => (MG ||= (() => {
  const m = new THREE.MeshStandardMaterial({ color: 0x474745, metalness: 0, roughness: 0.96 }); m.name = 'gaineTextile';
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) { const v = 128 + ((i + j) % 2 ? 46 : -46) + 26 * Math.sin(i * 7.3 + j * 3.1); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * 4, j * 4 + 0.6, 4, 2.8); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; m.bumpMap = t; m.bumpScale = 0.5;
  }
  return withFinish(m, 'rubber', { tint: 0.3, fine: 0.1 });
})());
const matLien = () => (MB ||= Object.assign(new THREE.MeshStandardMaterial({ color: 0x191919, metalness: 0, roughness: 0.5 }), { name: 'lienPlastique' }));

/** Ajoute un anneau dans les coudes marqués, sur la courbe qui passe par les points voisins. */
function affiner(P0, r, an = 0.24) {
  const P = [P0[0]], n = P0.length, T = P0.map((p, i) => { const a = P0[Math.max(0, i - 1)], b = P0[Math.min(n - 1, i + 1)], u = p.clone().sub(a), v = b.clone().sub(p), lu = u.length() || 1, lv = v.length() || 1; return i && i < n - 1 ? u.multiplyScalar(lv / lu).add(v.multiplyScalar(lu / lv)).normalize() : b.clone().sub(a).normalize(); });
  for (let i = 1; i < n; i++) {
    const l = P0[i].distanceTo(P0[i - 1]), a = T[i].angleTo(T[i - 1]), k = Math.min(5, Math.max(1, Math.ceil(a / an)), Math.max(1, Math.floor(l / (0.5 * r))));
    for (let j = 1; j < k; j++) { const t = j / k, t2 = t * t, t3 = t2 * t; P.push(P0[i - 1].clone().multiplyScalar(2 * t3 - 3 * t2 + 1).addScaledVector(T[i - 1], (t3 - 2 * t2 + t) * l).addScaledVector(P0[i], 3 * t2 - 2 * t3).addScaledVector(T[i], (t3 - t2) * l)); }
    P.push(P0[i]);
  }
  return P;
}
/** Repère qui suit l'axe sans tourner. */
export function reperes(A) { let u = null; const n = A.length; return A.map((p, i) => { const t = A[Math.min(n - 1, i + 1)].clone().sub(A[Math.max(0, i - 1)]).normalize(); u ||= Math.abs(t.y) > 0.9 ? new V3(1, 0, 0) : Y.clone(); u = u.clone().addScaledVector(t, -u.dot(t)).normalize(); return { p, t, u, w: t.clone().cross(u) }; }); }
function maillage(pos, nor, I, uv, mat) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.userData.edgeAngle = 70;
  const m = new THREE.Mesh(g, mat); m.userData.noEdges = true; return m;
}
/** Retire les anneaux inutiles des bouts droits (moins de 5° cumulés, 14 rayons au plus). */
function degraisser(P, r) {
  if (P.length < 4) return P; const o = [P[0]], d = (a, b) => b.clone().sub(a).normalize(); let t = d(P[0], P[1]), k = 0;
  for (let i = 1; i < P.length - 1; i++) { const u = d(P[i], P[i + 1]); if (u.dot(t) < 0.9962 || P[i + 1].distanceTo(P[k]) > 14 * r) { o.push(P[i]); k = i; t = u; } }
  o.push(P[P.length - 1]); return o;
}
/** Boyau ouvert à ses deux bouts (les douilles les ferment). */
export function tube(P0, r) {
  const F = reperes(affiner(degraisser(P0, r), r)), seg = r > 0.0125 ? 10 : 7, pos = [], nor = [], I = [];
  F.forEach(({ p, u, w }, i) => { for (let j = 0; j < seg; j++) { const a = (j / seg) * 2 * Math.PI, k = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); pos.push(p.x + k.x * r, p.y + k.y * r, p.z + k.z * r); nor.push(k.x, k.y, k.z); }
    if (i) for (let j = 0; j < seg; j++) { const a = (i - 1) * seg + j, b = (i - 1) * seg + ((j + 1) % seg), c = a + seg, d = b + seg; I.push(a, b, c, c, b, d); } });
  return maillage(pos, nor, I, null, matiere('hose'));
}
/**
 * Couette : gaine de textile passée sur les boyaux (photos au front). Elle est trop longue : elle se tasse en plis de travers,
 * inégaux, plus serrés au creux des coudes ; un lien de plastique la ferme à chaque bout. Jamais plus grosse que r + ep.
 */
export function gaineTressee(A, r, ep) {
  const c = new THREE.CatmullRomCurve3(A, false, 'centripetal'), L = c.getLength(), n = Math.round(L / 0.0095), F = reperes(c.getSpacedPoints(n)), seg = 26, M = seg + 1, pos = [], uv = [], I = [];
  let g0 = 4845; const hasard = () => { g0 = (g0 * 16807) % 2147483647; return g0 / 2147483647; };
  // Plis : place, penché (amplitude et sens), hauteur, largeur ; certains ne font qu'une partie du tour.
  const plis = []; for (let x = 0.03; x < L - 0.03; x += 0.02 + 0.036 * hasard() ** 1.4) plis.push({ x, k: 0.005 + 0.02 * hasard(), f: 6.28 * hasard(), h: 0.0035 + 0.0055 * hasard(), l: 0.007 + 0.009 * hasard(), part: hasard() < 0.45 ? 0.35 + 0.65 * hasard() : 0, o: 6.28 * hasard() });
  const rayon = (i, a) => {
    const s = (i / n) * L, d = Math.min(s, L - s), p = F[i], q = F[Math.min(n, i + 6)], b = F[Math.max(0, i - 6)], cx = q.t.x - b.t.x, cy = q.t.y - b.t.y, cz = q.t.z - b.t.z, C = Math.cos(a), S1 = Math.sin(a), creux = Math.min(1, 1.6 * Math.max(0, (p.u.x * C + p.w.x * S1) * cx + (p.u.y * C + p.w.y * S1) * cy + (p.u.z * C + p.w.z * S1) * cz));
    let y = -0.0052 + 0.0013 * Math.sin(2 * a + s * 9) + 0.0009 * Math.sin(3 * a - s * 23);
    for (const f of plis) { const e = s - f.x - f.k * Math.sin(a + f.f); if (e < -0.03 || e > 0.03) continue; const m = f.part ? Math.max(0, Math.min(1, 0.55 + Math.cos(a - f.o) + f.part * 0.3)) : 1; y += f.h * m * (1 + 0.8 * creux) * Math.exp(-((e / (e > 0 ? f.l * 0.55 : f.l)) ** 2)); }   // un flanc plus raide que l'autre
    y = Math.min(ep, y); return r + (d < 0.03 ? Math.min(y, -0.004 + 0.12 * d) : y);
  };
  // Profil : lèvre intérieure, dehors plissé, lèvre intérieure (gaine refermée sur elle-même, paroi intérieure jamais vue).
  const couches = [[2, -1], [0, -1], ...F.map((_, i) => [i, 1]), [n, -1], [n - 2, -1], ...Array.from({ length: Math.floor((n - 4) / 10) }, (_, k) => [n - 2 - 10 * (k + 1), -1]).filter(([i]) => i > 8)];
  couches.forEach(([i, dehors], k) => { const { p, u, w } = F[i]; for (let j = 0; j < M; j++) { const a = ((j % seg) / seg) * 2 * Math.PI, R = dehors > 0 ? rayon(i, a) : r - 0.0095, C = Math.cos(a) * R, S1 = Math.sin(a) * R; pos.push(p.x + u.x * C + w.x * S1, p.y + u.y * C + w.y * S1, p.z + u.z * C + w.z * S1); uv.push((j / seg) * 7, (i / n) * (L / 0.06)); }
    if (k) for (let j = 0; j < seg; j++) { const a = (k - 1) * M + j, b = a + 1, e = a + M, f = b + M; I.push(a, b, e, e, b, f); } });
  const z = couches.length - 1; for (let j = 0; j < seg; j++) { const a = z * M + j, b = a + 1, e = j, f = j + 1; I.push(a, b, e, e, b, f); }
  const m = maillage(pos, new Array(pos.length).fill(0), I, uv, matGaine()); m.geometry.computeVertexNormals();
  const N = m.geometry.attributes.normal; for (let k = 0; k <= z; k++) { const a = k * M, b = a + seg, v = new V3(N.getX(a) + N.getX(b), N.getY(a) + N.getY(b), N.getZ(a) + N.getZ(b)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(b, v.x, v.y, v.z); }
  const o = G(m);
  for (const [i, s] of [[0, 1], [n, -1]]) { const { p, t } = F[i], g = G(S.ring(r + 0.0006, r - 0.004, 0.009, matLien(), { seg: 30 }), S.box(0.011, 0.012, 0.006, matLien())); g.children[1].position.set(0, 0, r + 0.0015); g.position.copy(p).addScaledVector(t, s * 0.016); g.quaternion.setFromUnitVectors(Y, t); o.add(g); }
  return o;
}
/** Lien de plastique serré autour des boyaux qui passent près de p (plan de normale d). */
export function lien(p, d, axes, portee, large = 0.007) {
  const u = Math.abs(d.y) > 0.9 ? new V3(1, 0, 0) : Y.clone(); u.addScaledVector(d, -u.dot(d)).normalize(); const w = d.clone().cross(u), C = [];
  for (const { P, r } of axes) for (let i = 1; i < P.length; i++) { const a = P[i - 1].clone().sub(p), b = P[i].clone().sub(p), x = a.dot(d), y = b.dot(d); if (x * y > 0 || x === y) continue; const c = a.lerp(b, x / (x - y)); if (c.length() < portee) C.push([c.dot(u), c.dot(w), r + 0.0006]); }
  if (C.length < 2) return null;
  const pts = C.flatMap(([x, y, r]) => Array.from({ length: 9 }, (_, i) => [x + r * Math.cos((i * Math.PI) / 4.5), y + r * Math.sin((i * Math.PI) / 4.5)])).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), moitie = (l) => { const h = []; for (const q of l) { while (h.length > 1 && cr(h.at(-2), h.at(-1), q) <= 1e-9) h.pop(); h.push(q); } h.pop(); return h; };
  const H = [...moitie(pts), ...moitie([...pts].reverse())], n = H.length, pos = [], nor = [], I = [], cx = H.reduce((s, q) => s + q[0], 0) / n, cy = H.reduce((s, q) => s + q[1], 0) / n;
  H.forEach((q, i) => { const a = H[(i + n - 1) % n], b = H[(i + 1) % n], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny) || 1; const N = u.clone().multiplyScalar(nx / l).addScaledVector(w, ny / l), c = p.clone().addScaledVector(u, q[0]).addScaledVector(w, q[1]);
    for (const [e, s] of [[0, -1], [0.0016, -1], [0.0016, 1], [0, 1]]) { const x = c.clone().addScaledVector(N, e).addScaledVector(d, (s * large) / 2); pos.push(x.x, x.y, x.z); nor.push(N.x, N.y, N.z); } });
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + ((j + 1) % 4), c = ((i + 1) % n) * 4 + j, e = ((i + 1) % n) * 4 + ((j + 1) % 4); I.push(a, c, b, b, c, e); }
  const o = G(maillage(pos, nor, I, null, matLien())), t = H[0], tete = S.box(large * 1.3, 0.005, large * 1.1, matLien()); tete.position.copy(p).addScaledVector(u, t[0]).addScaledVector(w, t[1]).addScaledVector(u, Math.sign(t[0] - cx) * 0.002); o.add(tete); return o;
}

/** Petits raccords de la machine entière : mêmes places, moins de facettes (raccords.js). */
export const alleger = (objet, r, adapt = true) => habille(objet, r, adapt, true);
