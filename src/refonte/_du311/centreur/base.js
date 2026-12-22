// Centreurs DU311 : cotes communes, raccords JIC, vérins, petites pièces répétées. Repère : axe du trou à x = z = 0,
// y = 0 sous le corps du centreur (dessous de la tôle basse) ; X vers l'avant, Z vers la droite de la machine.
import { S, THREE, PI, M, G, T, V, fondre, cylE, bague, disque, tourne, tz, tx, ty, bloc, versAxe, soud, axeY, visCreuse, rr as rr0, conge as conge0, arc as arc0 } from '../outils.js';

/** Cotes tirées de P102 (vue de dessus et coupes à 488 px/m) et de P092 (az 220,4, él 39,3, 984 px/m). */
export const C = {
  H: 0.156, ep: 0.0205, YT: 0.078,        // hauteur du corps, tôles, axe des mors
  xp: -0.541, zp: 0.292, xpf: -0.306,     // pivots : ouvrant V30, fixe
  zb: 0.388, yv: -0.138,                  // axe de la chape du vérin d'ouverture
  xf: -0.937, zf: 0.138,                  // ancrage du vérin d'ouverture sur le pied de mât
  zJ: 0.357,                              // face des flasques porte-vérins
};

/** Enregistreur : une pièce par exemplaire ; dans une vue d'ensemble, un seul maillage par repère et par matière. */
export function liste(api, { ensemble = false } = {}, caches = []) {
  // caches : repères invisibles une fois montés, omis dans la vue d'ensemble
  const f = (ref, objs, ecl = [0, 0, 0], o) => (ensemble && caches.includes(ref) ? null : api.part(ref, fondre(objs), ecl, o));
  f.n = (ref, objs, ecl) => {
    if (ensemble) { if (!caches.includes(ref)) api.part(ref, fondre(objs), typeof ecl === 'function' ? ecl(0) : ecl); return; }
    objs.forEach((x, i) => api.part(ref, fondre(x), typeof ecl === 'function' ? ecl(i) : ecl, { noLabel: i > 0 }));
  };
  return f;
}
/** Pose le long d'une direction : objet bâti autour de Y. */
export function vers(o, p, d) { const g = G(o); versAxe(p, d).decompose(g.position, g.quaternion, g.scale); return g; }
const hexa = (s, y0, y1, m = 'zinc') => S.lathe([[0, y0], [s * 0.53, y0], [s * 0.575, y0 + s * 0.06], [s * 0.575, y1 - s * 0.06], [s * 0.53, y1], [0, y1]], m, { seg: 6 });
const boutJic = (y, m = 'zinc') => S.lathe([[0.0064, y], [0.0064, y + 0.002], [0.0071, y + 0.003], [0.0071, y + 0.0105], [0.0062, y + 0.0118], [0.0044, y + 0.0165], [0.0036, y + 0.0165], [0.0036, y + 0.006], [0, y + 0.006]], m, { seg: 14 });
export const JIC = 0.0165;
/** Adaptateur JIC-6 posé sur un orifice : droit, coude 90 ou 45 degrés (sort = direction de sortie). Rend { o, q } ; q = bout du mâle. */
export function jic(p, d, { sort = null, angle = 90, m = 'zinc', h = 0.03 } = {}) {
  const P = V(p), D = V(d).normalize();
  const g = [vers(G(enSerie.leger ? null : S.cyl(0.0088, 0.003, m, { seg: 16, pos: [0, 0.0015, 0] }), hexa(0.0185, enSerie.leger ? -0.0002 : 0.003, 0.0115, m)), P, D)];
  if (!sort) { g.push(vers(boutJic(0.0115, m), P, D)); return { o: g, q: { p: P.addScaledVector(D, 0.0115 + JIC).toArray(), d: D.toArray() } }; }
  const W = V(sort).normalize(), N = W.clone().addScaledVector(D, -W.dot(D)).normalize(), a = (angle * PI) / 180;
  const E = D.clone().multiplyScalar(Math.cos(a)).addScaledVector(N, Math.sin(a));
  const K = P.clone().addScaledVector(D, h - 0.006), B = K.clone().addScaledVector(E, 0.0145);
  g.push(S.rod(P.clone().addScaledVector(D, 0.009), K, 0.0082, m, 14), S.ball(0.0092, m, { pos: K.toArray() }), S.rod(K, B, 0.0086, m, 14), vers(boutJic(0, m), B, E));
  return { o: g, q: { p: B.addScaledVector(E, JIC).toArray(), d: E.toArray() } };
}
/** Bossage d'orifice soudé sur un fût, le long de d, face au point p. */
export const bossage = (p, d, r = 0.0135, h = 0.016, m = M.rouge) => vers(G(S.lathe([[0, -h], [r * 1.05, -h], [r, -h + 0.002], [r, -0.0015], [r - 0.0015, 0], [0.0075, 0], [0.0068, -0.002], [0, -0.002]], m, { seg: 20 }), S.cyl(0.0066, 0.0006, 'black', { seg: 12, pos: [0, -0.0016, 0] })), p, d);
/** Bouchon à six pans creux affleurant dans un bloc. */
export const bouchon = (p, d, r = 0.0085, m = 'zinc') => vers(G(S.lathe([[0, 0], [r * 1.5, 0], [r * 1.5, 0.0004], [r * 1.12, 0.0005], [r * 1.1, 0.002], [r * 0.95, 0.0028], [r * 0.5, 0.0028], [r * 0.5, 0.0005], [0, 0.0005]], m, { seg: 20 }), S.cyl(r * 0.5, 0.0006, 'black', { seg: 6, pos: [0, 0.0009, 0] })), p, d);
/** Rondelle plate ou fendue, axe Y, dessous à y0. */
export const rond = (d, h, y0 = 0, { k = 2.1, fendue = false } = {}) => (fendue ? fendueGeo(d, h, y0)
  : bague((d * k) / 2, d * 0.53, y0, y0 + h, 'zinc', 'y', [0, 0, 0], 22));
function fendueGeo(d, h, y0) {
  const p = []; const n = 18;
  for (let i = 0; i <= n; i++) { const a = 0.1 + (i / n) * (2 * PI - 0.2); p.push([Math.cos(a) * d * 0.82, Math.sin(a) * d * 0.82]); }
  for (let i = n; i >= 0; i--) { const a = 0.1 + (i / n) * (2 * PI - 0.2); p.push([Math.cos(a) * d * 0.53, Math.sin(a) * d * 0.53]); }
  return ty(p, h, 'zinc', { y: y0 + h / 2 });
}
/** Vis à tête hexagonale : tête posée à l'origine, tige vers -Y. */
export const visH = (d, L, m = 'zinc') => S.bolt(d, L, m);
export const ecrouH = (d, y0 = 0, { nylon = false, m = 'zinc' } = {}) => G(S.nut(d * 1.5, d * 0.87, m, { pos: [0, y0 + d * 0.435, 0] }), nylon ? S.lathe([[d * 0.52, y0 + d * 0.87], [d * 0.7, y0 + d * 0.87], [d * 0.66, y0 + d * 1.12], [d * 0.52, y0 + d * 1.12]], M.boyau, { seg: 18 }) : null);
export { visCreuse };
/** Vis à tête fraisée, tête affleurante à l'origine, tige vers -Y. */
export const visF = (d, L, m = 'blackOxide') => G(S.lathe([[0, -L], [d * 0.45, -L], [d / 2, -L + d * 0.1], [d / 2, -d * 0.6], [d, -0.0006], [d, 0], [d * 0.36, 0], [d * 0.36, -d * 0.4], [0, -d * 0.4]], m, { seg: 18 }));
/** Contour [x, y] d'une patte : cercle (c, r) prolongé jusqu'à un bord droit. */
export function patte(cx, cy, r, dx, dy, L, larg = r) {
  const a = Math.atan2(dy, dx), out = [];
  for (let i = 0; i <= 12; i++) { const t = a - PI / 2 - (i / 12) * PI; out.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]); }
  const n = [-Math.sin(a), Math.cos(a)], u = [Math.cos(a), Math.sin(a)];
  return [...out, [cx + u[0] * L + n[0] * larg, cy + u[1] * L + n[1] * larg], [cx + u[0] * L - n[0] * larg, cy + u[1] * L - n[1] * larg]];
}
/** Révolution partielle fermée aux bouts (demi-coquilles) : profil fermé [r, y], angles en radians (0 = +X, PI/2 = +Z). */
/** Cordon de soudure, omis dans la vue d'ensemble. */
export const enSerie = { leger: false };
/** Contours arrondis, à facettes réduites dans la vue d'ensemble. */
export const conge = (p, r, n) => conge0(p, r, enSerie.leger ? 2 : n);
export const arc = (cx, cy, r, a0, a1, n = 10) => arc0(cx, cy, r, a0, a1, enSerie.leger ? Math.max(3, Math.round(n * 0.5)) : n);
export const rr = (w, h, r, n = 4, ...o) => rr0(w, h, r, enSerie.leger ? 2 : n, ...o);
export const S0 = (...a) => (enSerie.leger ? null : soud(...a));
export function demiTour(prof, m, a0, da, seg = 36) {
  const n = seg, P = [], I = []; const K = prof.length;
  const pt = (k, a) => [prof[k][0] * Math.cos(a), prof[k][1], prof[k][0] * Math.sin(a)];
  for (let i = 0; i < n; i++) {
    const a = a0 + (i / n) * da, b = a0 + ((i + 1) / n) * da;
    for (let k = 0; k < K; k++) { const l = (k + 1) % K, A = pt(k, a), B = pt(l, a), D = pt(k, b), E = pt(l, b); P.push(...A, ...B, ...D, ...B, ...E, ...D); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  const aire = prof.reduce((s, p, i) => { const q = prof[(i + 1) % K]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  if (aire < 0) { const t = g.attributes.position.array; for (let i = 0; i < t.length; i += 9) for (let j = 0; j < 3; j++) { const x = t[i + 3 + j]; t[i + 3 + j] = t[i + 6 + j]; t[i + 6 + j] = x; } }
  const h = S.creaseNormals ? S.creaseNormals(g, 0.5) || g : g; if (!h.attributes.normal) h.computeVertexNormals();
  const o = new THREE.Mesh(h, S.box(1, 1, 1, m).material);
  const bout = (a) => { const e = tz(prof, 0.0012, m); const w = G(e); w.rotation.y = -a; return w; };
  void I; return G(o, bout(a0 + 0.004), bout(a0 + da - 0.004));
}
/** Cisaille une pièce plane : y += pente × (x − x0), pour x > x0. */
export function incline(o, pente, x0) {
  o.updateMatrixWorld(true);
  const out = [];
  o.traverse((c) => {
    if (!c.isMesh) return;
    const g = (c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone()).applyMatrix4(c.matrixWorld), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, p.getY(i) + pente * Math.max(0, p.getX(i) - x0));
    for (const k of Object.keys(g.attributes)) if (k !== 'position') g.deleteAttribute(k);
    g.computeVertexNormals(); out.push(new THREE.Mesh(g, c.material));
  });
  return G(out);
}
/** Œil à rotule : corps (épaisseur e selon Y), bague, rotule percée d. */
export const rotule = (R, d, e, m = M.rouge) => G(bague(R, d * 0.78, -e / 2, e / 2, m, 'y', [0, 0, 0], 32), bague(d * 0.78, d * 0.62, -e * 0.4, e * 0.4, 'steel', 'y', [0, 0, 0], 28), S.lathe([[d / 2, -e * 0.52], [d * 0.56, -e * 0.52], [d * 0.63, 0], [d * 0.56, e * 0.52], [d / 2, e * 0.52], [d / 2, -e * 0.52]], 'chrome', { seg: 28 }));
export const goupille = (r, y0, y1, m = 'steel') => disque(r, y0, y1, m, 'y', [0, 0, 0], 28);
