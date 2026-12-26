// Formes des boyaux vers la tête : tube sur points calculés, gaine de bande enroulée, liens.
import { S, G, THREE, fondre } from '../commun.js';
import { habille, gaine } from '../raccords.js';
import { mat as matiere, withFinish } from '../../../viewer/materials.js';

const V3 = THREE.Vector3, Y = new V3(0, 1, 0);
let MG = null, MB = null;
/** Bande tissée gris foncé de la couette (photo de la tête) : mate, trame fine en relief. */
const matGaine = () => (MG ||= (() => {
  const m = new THREE.MeshStandardMaterial({ color: 0x363635, metalness: 0, roughness: 0.96 }); m.name = 'gaineTextile';
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#808080'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 32; i++) for (let j = 0; j < 32; j++) { const v = 128 + ((i + j) % 2 ? 46 : -46) + 26 * Math.sin(i * 7.3 + j * 3.1); g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(i * 4, j * 4 + 0.6, 4, 2.8); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; m.bumpMap = t; m.bumpScale = 0.5;
  }
  return withFinish(m, 'rubber', { tint: 0.3, fine: 0.1 });
})());
const matLien = () => (MB ||= Object.assign(new THREE.MeshStandardMaterial({ color: 0x191919, metalness: 0, roughness: 0.5 }), { name: 'lienPlastique' }));

/** Repère qui suit l'axe sans tourner. */
export function reperes(A) { let u = null; const n = A.length; return A.map((p, i) => { const t = A[Math.min(n - 1, i + 1)].clone().sub(A[Math.max(0, i - 1)]).normalize(); u ||= Math.abs(t.y) > 0.9 ? new V3(1, 0, 0) : Y.clone(); u = u.clone().addScaledVector(t, -u.dot(t)).normalize(); return { p, t, u, w: t.clone().cross(u) }; }); }
function maillage(pos, nor, I, uv, mat) {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(I); g.userData.edgeAngle = 70;
  const m = new THREE.Mesh(g, mat); m.userData.noEdges = true; return m;
}
/** Boyau ouvert à ses deux bouts (les douilles les ferment) : anneaux selon la courbure (raccords.js). */
export const tube = (P0, r) => gaine(P0, r, 'hose', { radial: r > 0.0125 ? 10 : 7, leger: true });
/**
 * Couette : bande de textile enroulée en spirale serrée sur les boyaux (photos au front). Chaque tour recouvre le précédent : lèvre
 * franche, puis la bande redescend vers le tour suivant ; pas et tension un peu inégaux, quelques tours relâchés. Le maillage
 * suit la spirale, si bien que les lèvres restent nettes. Jamais plus grosse que r + ep.
 */
export function gaineTressee(A, r, ep) {
  const c = new THREE.CatmullRomCurve3(A, false, 'centripetal'), L = c.getLength(), n = Math.round(L / 0.0125), F = reperes(c.getSpacedPoints(n)), seg = 36, M = seg + 1, pos = [], uv = [], I = [];
  let g0 = 4845; const hasard = () => { g0 = (g0 * 16807) % 2147483647; return g0 / 2147483647; };
  // Départ de chaque tour (pas de 30 à 62 mm), hauteur de sa lèvre, relâchement : un tour sur trois bâille.
  const tours = []; for (let x = -0.06; x < L + 0.12; x += 0.03 + 0.032 * hasard()) tours.push({ x, h: 0.0022 + 0.0052 * hasard(), o: 6.28 * hasard(), k: hasard() < 0.35 ? 0.0085 : 0.003 });
  const place = (s) => { const f = Math.max(0, Math.min(1, s / L)) * n, i = Math.min(n - 1, Math.floor(f)), t = f - i, a = F[i], b = F[i + 1]; return { p: a.p.clone().lerp(b.p, t), u: a.u.clone().lerp(b.u, t), w: a.w.clone().lerp(b.w, t) }; };
  // Rangs d'un tour : sous la lèvre du précédent, lèvre arrondie, plat de la bande.
  const RANGS = [[0, 0], [0.05, 0.5], [0.15, 0.95], [0.36, 0.9], [0.68, 0.4]];
  const rang = (f) => {
    for (let j = 0; j < M; j++) {
      const tour = (j % seg) / seg, a = tour * 2 * Math.PI + (j === seg ? 2 * Math.PI : 0), q = f(j / seg), T = place(q.s), C = Math.cos(a), S1 = Math.sin(a), bout = Math.min(q.s, L - q.s);
      const y = q.lisse ? q.y : Math.min(ep, -0.0052 + q.y + 0.0017 * Math.sin(2 * a + q.s * 9) + 0.0012 * Math.sin(3 * a - q.s * 23) + 0.0007 * Math.sin(5 * a - q.s * 31)), R = r + (bout < 0.03 ? Math.min(y, -0.004 + 0.12 * Math.max(0, bout)) : y);
      pos.push(T.p.x + (T.u.x * C + T.w.x * S1) * R, T.p.y + (T.u.y * C + T.w.y * S1) * R, T.p.z + (T.u.z * C + T.w.z * S1) * R); uv.push((j / seg) * 9.37, q.s / 0.0467 + (j / seg) * 0.31);
    }
  };
  let N = 0; const relie = () => { if (N++) for (let j = 0; j < seg; j++) { const a = (N - 2) * M + j, b = a + 1, e = a + M, f = b + M; I.push(a, b, e, e, b, f); } };
  const creux = r - 0.0095;
  rang(() => ({ s: 0.024, y: creux - r, lisse: true })); relie(); rang(() => ({ s: 0, y: creux - r, lisse: true })); relie();
  for (let k = 0; k < tours.length - 2; k++) for (const [t, h] of RANGS) {
    const A1 = tours[k], B1 = tours[k + 1], D1 = tours[k + 2];
    const s = (v) => { const a = A1.x + (B1.x - A1.x) * v, b = B1.x + (D1.x - B1.x) * v; const ondule = (q) => q.k * Math.sin(6.28 * v + q.o) + 0.0008 * Math.sin(18.8 * v + 3 * q.o); return a + (b - a) * t + ondule(A1) * (1 - t) * (1 - v) + ondule(B1) * ((1 - t) * v + t * (1 - v)) + ondule(D1) * t * v; };
    if (s(0) > L && s(1) > L) break; if (s(1) < 0) continue;
    rang((v) => ({ s: Math.max(0, Math.min(L, s(v))), y: h * (A1.h * (1 - v) + B1.h * v) })); relie();
  }
  rang(() => ({ s: L, y: creux - r, lisse: true })); relie();
  // Doublure : pas de 30 mm, sans quoi ses cordes traversent la bande au creux des coudes.
  for (let s = L - 0.024; s > 0.03; s -= 0.03) { rang(() => ({ s, y: creux - r, lisse: true })); relie(); }
  rang(() => ({ s: 0.024, y: creux - r, lisse: true })); relie();
  const m = maillage(pos, new Array(pos.length).fill(0), I, uv, matGaine()); m.geometry.computeVertexNormals();
  // Couture du maillage : la fin d'un rang est le début du rang d'un tour plus loin sur la bande, même normale.
  const H = m.geometry.attributes.normal, P = m.geometry.attributes.position, par = new Map(), cle = (i) => `${Math.round(P.getX(i) * 4e3)},${Math.round(P.getY(i) * 4e3)},${Math.round(P.getZ(i) * 4e3)}`;
  for (let k = 0; k < N; k++) for (const i of [k * M, k * M + seg]) { const q = cle(i); if (!par.has(q)) par.set(q, []); par.get(q).push(i); }
  for (const l of par.values()) if (l.length > 1) { const v = new V3(); for (const i of l) v.add(new V3(H.getX(i), H.getY(i), H.getZ(i))); v.normalize(); for (const i of l) H.setXYZ(i, v.x, v.y, v.z); }
  const o = G(m);
  for (const [i, s] of [[0, 1], [n, -1]]) { const { p, t } = F[i], g = G(S.ring(r + 0.0006, r - 0.004, 0.009, matLien(), { seg: 30 }), S.box(0.011, 0.012, 0.006, matLien())); g.children[1].position.set(0, 0, r + 0.0015); g.position.copy(p).addScaledVector(t, s * 0.016); g.quaternion.setFromUnitVectors(Y, t); o.add(g); }
  return o;
}
/** Lien de plastique serré autour des boyaux qui passent près de p (plan de normale d). */
export function lien(p, d, axes, portee, large = 0.007) {
  const u = Math.abs(d.y) > 0.9 ? new V3(1, 0, 0) : Y.clone(); u.addScaledVector(d, -u.dot(d)).normalize(); const w = d.clone().cross(u), C = [];
  for (const { P, r } of axes) for (let i = 1; i < P.length; i++) { const a = P[i - 1].clone().sub(p), b = P[i].clone().sub(p), x = a.dot(d), y = b.dot(d); if (x * y > 0 || x === y) continue; const c = a.lerp(b, x / (x - y)); if (c.length() < portee) C.push([c.dot(u), c.dot(w), r + (r > 0.05 ? 0.0022 : 0.0006)]); }
  if (C.length < 2) return null;
  const pts = C.flatMap(([x, y, r]) => { const n = r > 0.05 ? 30 : 9; return Array.from({ length: n }, (_, i) => [x + r * Math.cos((i * 2 * Math.PI) / n), y + r * Math.sin((i * 2 * Math.PI) / n)]); }).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]), moitie = (l) => { const h = []; for (const q of l) { while (h.length > 1 && cr(h.at(-2), h.at(-1), q) <= 1e-9) h.pop(); h.push(q); } h.pop(); return h; };
  const H = [...moitie(pts), ...moitie([...pts].reverse())], n = H.length, pos = [], nor = [], I = [], cx = H.reduce((s, q) => s + q[0], 0) / n, cy = H.reduce((s, q) => s + q[1], 0) / n;
  H.forEach((q, i) => { const a = H[(i + n - 1) % n], b = H[(i + 1) % n], nx = b[1] - a[1], ny = a[0] - b[0], l = Math.hypot(nx, ny) || 1; const N = u.clone().multiplyScalar(nx / l).addScaledVector(w, ny / l), c = p.clone().addScaledVector(u, q[0]).addScaledVector(w, q[1]);
    for (const [e, s] of [[0, -1], [0.0016, -1], [0.0016, 1], [0, 1]]) { const x = c.clone().addScaledVector(N, e).addScaledVector(d, (s * large) / 2); pos.push(x.x, x.y, x.z); nor.push(N.x, N.y, N.z); } });
  for (let i = 0; i < n; i++) for (let j = 0; j < 4; j++) { const a = i * 4 + j, b = i * 4 + ((j + 1) % 4), c = ((i + 1) % n) * 4 + j, e = ((i + 1) % n) * 4 + ((j + 1) % 4); I.push(a, c, b, b, c, e); }
  const o = G(maillage(pos, nor, I, null, matLien())), t = H[0], tete = S.box(large * 1.3, 0.005, large * 1.1, matLien()); tete.position.copy(p).addScaledVector(u, t[0]).addScaledVector(w, t[1]).addScaledVector(u, Math.sign(t[0] - cx) * 0.002); o.add(tete); return o;
}

/** Petits raccords de la machine entière : mêmes places, moins de facettes (raccords.js). */
export const alleger = (objet, r, adapt = true) => habille(objet, r, adapt, true);
