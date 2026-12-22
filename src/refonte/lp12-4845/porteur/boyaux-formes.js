// Formes des boyaux vers la tête : tube sur points calculés, gaine tressée et sa spirale « queue de cochon », liens.
import { S, G, THREE, fondre } from '../commun.js';
import { mat as matiere } from '../../../viewer/materials.js';

const V3 = THREE.Vector3, Y = new V3(0, 1, 0);
let MG = null, MS = null, MB = null;
/** Textile tressé noir, gris de poussière ; relief de tresse dessiné. */
const matGaine = () => (MG ||= (() => {
  const m = new THREE.MeshStandardMaterial({ color: 0x6d6961, metalness: 0, roughness: 0.97 }); m.name = 'gaineTressee';
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'); g.fillStyle = '#aaaaaa'; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const a = (i + j) % 2; g.save(); g.translate(i * 16 + 8, j * 16 + 8); g.rotate(a ? 0.75 : -0.75); g.fillStyle = a ? '#d6d6d6' : '#c4c4c4'; g.fillRect(-9, -4.5, 18, 9); g.fillStyle = '#b4b4b4'; g.fillRect(-9, -1.6, 18, 0.9); g.fillRect(-9, 1.4, 18, 0.9); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; m.map = t; m.bumpMap = t; m.bumpScale = 0.4;
  }
  return m;
})());
const matSpirale = () => (MS ||= Object.assign(new THREE.MeshStandardMaterial({ color: 0x5d5a53, metalness: 0, roughness: 0.85 }), { name: 'gaineSpirale' }));
const matLien = () => (MB ||= Object.assign(new THREE.MeshStandardMaterial({ color: 0x191919, metalness: 0, roughness: 0.5 }), { name: 'lienPlastique' }));

/** Ajoute un anneau dans les coudes marqués, sur la courbe qui passe par les points voisins. */
function affiner(P0, r, an = 0.33) {
  const P = [P0[0]], n = P0.length, T = P0.map((p, i) => { const a = P0[Math.max(0, i - 1)], b = P0[Math.min(n - 1, i + 1)], u = p.clone().sub(a), v = b.clone().sub(p), lu = u.length() || 1, lv = v.length() || 1; return i && i < n - 1 ? u.multiplyScalar(lv / lu).add(v.multiplyScalar(lu / lv)).normalize() : b.clone().sub(a).normalize(); });
  for (let i = 1; i < n; i++) {
    const l = P0[i].distanceTo(P0[i - 1]), a = T[i].angleTo(T[i - 1]), k = Math.min(4, Math.max(1, Math.ceil(a / an)), Math.max(1, Math.floor(l / (0.5 * r))));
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
/** Boyau ouvert à ses deux bouts (les douilles les ferment). */
export function tube(P0, r) {
  const F = reperes(affiner(P0, r)), seg = r > 0.0125 ? 9 : 6, pos = [], nor = [], I = [];
  F.forEach(({ p, u, w }, i) => { for (let j = 0; j < seg; j++) { const a = (j / seg) * 2 * Math.PI, k = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)); pos.push(p.x + k.x * r, p.y + k.y * r, p.z + k.z * r); nor.push(k.x, k.y, k.z); }
    if (i) for (let j = 0; j < seg; j++) { const a = (i - 1) * seg + j, b = (i - 1) * seg + ((j + 1) % seg), c = a + seg, d = b + seg; I.push(a, b, c, c, b, d); } });
  return maillage(pos, nor, I, null, matiere('hose'));
}
/** Couette : gaine tressée à double paroi, spirale de plastique enroulée dessus, collier serré à chaque bout. */
export function gaineTressee(A, r, ep) {
  let c = new THREE.CatmullRomCurve3(A, false, 'centripetal'); const L = c.getLength(), n = Math.round(L / 0.028), F = reperes(c.getSpacedPoints(n)), seg = 18, pos = [], nor = [], uv = [], I = [];
  // Profil : lèvre intérieure, retournement, dehors, retournement, lèvre intérieure (gaine fermée sur elle-même).
  const M = seg + 1, couches = [[2, r - 0.009, -1], [0, r - 0.009, -1], [0, r - 0.002, 0], ...F.map((_, i) => [i, r * (1 - 0.018 * ((i * 7) % 3 === 0 ? 1 : 0)), 1]), [n, r - 0.002, 0], [n, r - 0.009, -1], [n - 2, r - 0.009, -1], ...Array.from({ length: Math.floor((n - 4) / 4) }, (_, k) => [n - 2 - 4 * (k + 1), r - 0.009, -1]).filter(([i]) => i > 3)];
  couches.forEach(([i, R, s], k) => { const { p, t, u, w } = F[i], bout = k < 3 ? -1 : k > n + 3 ? 1 : 0; for (let j = 0; j < M; j++) { const a = (j / seg) * 2 * Math.PI, d = u.clone().multiplyScalar(Math.cos(a)).addScaledVector(w, Math.sin(a)), N = s === 0 ? t.clone().multiplyScalar(bout) : d.clone().multiplyScalar(s); pos.push(p.x + d.x * R, p.y + d.y * R, p.z + d.z * R); nor.push(N.x, N.y, N.z); uv.push((j / seg) * 6, (i / n) * (L / 0.07)); }
    if (k) for (let j = 0; j < seg; j++) { const a = (k - 1) * M + j, b = a + 1, e = a + M, f = b + M; I.push(a, b, e, e, b, f); } });
  // La gaine se referme en dedans : les deux lèvres se rejoignent (paroi intérieure, jamais vue).
  const z = couches.length - 1; for (let j = 0; j < seg; j++) { const a = z * M + j, b = a + 1, e = j, f = j + 1; I.push(a, b, e, e, b, f); }
  const o = G(maillage(pos, nor, I, uv, matGaine()));
  // Spirale : bande bombée, un tour tous les 5 cm.
  const pas = 0.05, la = 0.032, tours = (L - 0.09) / pas, m = Math.round(tours * 11), sp = [], sn = [], si = [], pr = [[-0.5, -0.0006], [-0.36, ep], [0.36, ep], [0.5, -0.0006]];
  const sur = (x) => { const y = Math.max(0, Math.min(n - 1e-4, (x / L) * n)), i = Math.floor(y), f = y - i, a = F[i], b = F[i + 1]; return { p: a.p.clone().lerp(b.p, f), t: a.t.clone().lerp(b.t, f).normalize(), u: a.u.clone().lerp(b.u, f), w: a.w.clone().lerp(b.w, f) }; };
  for (let i = 0; i <= m; i++) { const a = (i / m) * tours * 2 * Math.PI, x = 0.045 + (i / m) * (L - 0.09), q = pr.map(([k, h]) => { const s = sur(x + k * la), d = s.u.clone().multiplyScalar(Math.cos(a)).addScaledVector(s.w, Math.sin(a)); return [s.p.addScaledVector(d, r + h), d, s.t, k]; });
    for (const [p, d, t, k] of q) { sp.push(p.x, p.y, p.z); const N = d.clone().addScaledVector(t, k * 1.1).normalize(); sn.push(N.x, N.y, N.z); }
    if (i) for (let j = 0; j < 3; j++) { const a = (i - 1) * 4 + j, b = a + 1, c2 = a + 4, d = b + 4; si.push(a, c2, b, c2, d, b); }
    if (i === 0) si.push(0, 1, 2, 0, 2, 3); if (i === m) { const a = i * 4; si.push(a, a + 2, a + 1, a, a + 3, a + 2); } if (i) { const a = (i - 1) * 4; si.push(a, a + 3, a + 4, a + 4, a + 3, a + 7); } }
  o.add(maillage(sp, sn, si, null, matSpirale()));
  // Colliers à vis, un à chaque bout.
  for (const [i, s] of [[0, 1], [n, -1]]) { const { p, t, u } = F[i], e = r + 0.0022, c = p.clone().addScaledVector(t, s * 0.02), g = G(S.ring(e, e - 0.003, 0.013, 'zinc', { seg: 32 }), S.cyl(0.0055, 0.026, 'zinc', { axis: 'x', seg: 8, pos: [0, 0, e + 0.004] }), S.box(0.02, 0.013, 0.006, 'zinc'));
    g.children[2].position.set(0, 0, e + 0.001); g.position.copy(c); g.quaternion.setFromUnitVectors(Y, t); o.add(g); }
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

const legers = new Map();
/**
 * Petits raccords : mêmes cotes et mêmes places que _commun/raccords.js, avec moins de facettes.
 * Les morceaux se suivent dans l'ordre : adaptateur (sauf mâle déjà posé), écrou tournant, coude, douille sertie.
 */
export function alleger(objet, r, adapt = true) {
  const gros = r > 0.0125 ? 4 : 0;   // gros raccords : un peu plus de facettes
  const geo = (k, f) => { const c = `${k}${r}`; if (!legers.has(c)) { let g; const o = f(); o.updateMatrixWorld(true); o.traverse((m) => { if (m.isMesh) g = m.geometry.clone().applyMatrix4(m.matrixWorld); }); legers.set(c, g); } return legers.get(c); };
  const l = (pts, seg) => S.lathe(pts.map(([x, y]) => [x * r, y * r]), 'zinc', { seg: seg > 6 ? seg + gros : seg }), six = (s, h, y) => l([[s * 0.42, y - h / 2], [s * 0.577, y - h * 0.36], [s * 0.577, y + h * 0.36], [s * 0.42, y + h / 2]], 6);
  const A = () => fondre(l([[1.22, -0.06], [1.22, 0.12]], 8), six(2.35, 0.8, 0.5), l([[0.84, 0.85], [0.76, 1.06], [0.76, 1.4]], 6));
  const E = () => fondre(six(2.5, 0.95, 0.48), l([[1.12, 0.88], [1.12, 1.25], [0.7, 1.5], [0, 1.5]], 8));
  const D = () => fondre(l([[0.66, -0.15], [0.66, 0.45], [1.24, 0.7], [1.34, 0.85], [1.34, 1.9], [1.21, 2.08], [1.34, 2.3], [1.34, 3.5], [1.21, 3.68], [1.34, 3.9], [1.34, 5.2], [0.98, 5.3], [0.98, 3.9]], 8));
  const m = objet.children, n = m.length; let i = 0;
  if (adapt) m[i++].geometry = geo('a', A); m[i].geometry = geo('e', E); m[n - 1].geometry = geo('d', D);
  return objet;
}
