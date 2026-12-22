// Capots de la DU311 sur roues : formes communes, dans le repère de la machine. Cotes : RELEVE.md (vues d'équerre de P422,
// 218,3 px/m ; P010, 131 px/m ; plan de P220, 196,5 px/m).
import { S, THREE, V, PI, rad, M, G, T, fondre, geoDe, tole, tz, bloc, hss, cylE, vis, arrondi, rect, versAxe, miroir } from '../outils.js';
import { mat } from '../../../viewer/materials.js';
export { S, THREE, V, PI, rad, M, G, T, fondre, geoDe, tole, bloc, hss, cylE, vis, arrondi, rect, versAxe, miroir, mat };

export const R = 'rougeMRI', EP = 0.0042;
/** Capots : joint des deux capots XJ, avant XA, arrière XR ; demi-largeur W ; pli des portes arrière XF ; arrondi du bord RB. */
export const XJ = -2.66, XA = -1.19, XR = -3.96, W = 0.9, XF = -3.4, RB = 0.044;
export const YA = 2.103, YJ = 2.066, YB = 1.122, PENTE = 0.0794, PENTEM = (YA - YJ) / (XA - XJ);
/** Dessus du toit. */
export const yt = (x) => (x > XJ - 0.001 ? YJ + (x - XJ) * PENTEM : YJ + (x - XJ) * PENTE);
const TH = Math.atan((W - 0.862) / (XF - XR)); // pan coupé des portes du compresseur, vers l'arrière
/** Face extérieure d'une porte (z > 0) à la cote x. */
export const zf = (x) => (x > XF ? W : W - (XF - x) * Math.tan(TH));

/** Tôle gauche : grille de points extérieurs, épaisseur ep vers l'intérieur (côté du point « dedans »). */
export function nappe(P, ep, m = R, dedans = [-3.2, 1.4, 0]) {
  const I = P.length, J = P[0].length, p = P.map((l) => l.map(V)), n = p.map((l) => l.map(() => new THREE.Vector3())), c = V(dedans);
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  let s = 0;
  for (let i = 0; i < I; i++) for (let j = 0; j < J; j++) {
    a.subVectors(p[Math.min(I - 1, i + 1)][j], p[Math.max(0, i - 1)][j]); b.subVectors(p[i][Math.min(J - 1, j + 1)], p[i][Math.max(0, j - 1)]);
    if (a.lengthSq() < 1e-12) { const k = i ? i - 1 : 1; a.subVectors(p[i][Math.min(J - 1, j + 1)], p[k][j]); }
    n[i][j].crossVectors(a, b).normalize(); s += n[i][j].dot(b.subVectors(p[i][j], c));
  }
  const f = s < 0 ? -1 : 1, pos = [], nor = [];
  const q = p.map((l, i) => l.map((v, j) => v.clone().addScaledVector(n[i][j].multiplyScalar(f), -ep)));
  const quad = (A, B, C, D, na, nb, nc, nd) => { for (const [v, w] of f > 0 ? [[A, na], [B, nb], [C, nc], [A, na], [C, nc], [D, nd]] : [[A, na], [C, nc], [B, nb], [A, na], [D, nd], [C, nc]]) { pos.push(v.x, v.y, v.z); nor.push(w.x, w.y, w.z); } };
  const neg = (v) => v.clone().negate();
  for (let i = 0; i < I - 1; i++) for (let j = 0; j < J - 1; j++) {
    quad(p[i][j], p[i + 1][j], p[i + 1][j + 1], p[i][j + 1], n[i][j], n[i + 1][j], n[i + 1][j + 1], n[i][j + 1]);
    quad(q[i][j], q[i][j + 1], q[i + 1][j + 1], q[i + 1][j], neg(n[i][j]), neg(n[i][j + 1]), neg(n[i + 1][j + 1]), neg(n[i + 1][j]));
  }
  const bord = (A, B, C, D) => { const w = new THREE.Vector3().crossVectors(a.subVectors(B, A), b.subVectors(D, A)).normalize(); if (f < 0) w.negate(); quad(A, B, C, D, w, w, w, w); };
  for (let i = 0; i < I - 1; i++) { bord(p[i][0], q[i][0], q[i + 1][0], p[i + 1][0]); bord(p[i][J - 1], p[i + 1][J - 1], q[i + 1][J - 1], q[i][J - 1]); }
  for (let j = 0; j < J - 1; j++) { bord(p[0][j], p[0][j + 1], q[0][j + 1], q[0][j]); bord(p[I - 1][j], q[I - 1][j], q[I - 1][j + 1], p[I - 1][j + 1]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return new THREE.Mesh(g, mat(m));
}
/** Penche des tôles bâties à plat : y += k (x − x0) ; normales justes. */
export function pencher(o, k, x0) {
  const g = fondre(o), m = new THREE.Matrix4().set(1, 0, 0, 0, k, 1, 0, -k * x0, 0, 0, 1, 0, 0, 0, 0, 1);
  g.traverse((c) => { if (c.isMesh) { c.updateMatrix(); c.geometry = c.geometry.clone().applyMatrix4(c.matrix).applyMatrix4(m); c.position.set(0, 0, 0); c.quaternion.identity(); c.scale.set(1, 1, 1); } });
  return g;
}
/** Contour (x, z) des portes du compresseur, côté droit : flanc, pan, coin arrière. Rend [x, z, nx, nz] : départ, pli, puis le coin (normale sortante). */
export function trace(n, rc = 0.05, x0 = XJ) {
  const nx = -Math.sin(TH), nz = Math.cos(TH), cx = XR + rc, cz = zf(cx) - rc / nz;
  const c = [cx, cz];
  const out = [[x0, W, 0, 1], [XF, W, nx / 2, Math.sqrt(1 - nx * nx / 4)]];
  const a0 = Math.atan2(nz, nx);
  for (let i = 0; i <= n; i++) { const a = a0 + ((PI - a0) * i) / n; out.push([c[0] + rc * Math.cos(a), c[1] + rc * Math.sin(a), Math.cos(a), Math.sin(a)]); }
  return out;
}
/** Bord supérieur arrondi (quart de rond de rayon RB) le long d'un tracé ; s : côté (+1 droite, −1 gauche). */
export function rebord(tr, s, n, ep = EP) {
  const P = tr.map(([x, z, nx, nz]) => Array.from({ length: n + 1 }, (_, k) => { const a = (k / n) * (PI / 2), d = RB * (1 - Math.cos(a)), X = x - nx * d, Z = z - nz * d; return [X, yt(X) - RB + RB * Math.sin(a), s * Z]; }));
  return nappe(P, ep, R, [-2.6, 1.4, 0]);
}
/** Coin vertical arrondi, du bas yb au bord supérieur. */
export const coin = (tr, s, yb, ep = EP) => nappe(tr.map(([x, z]) => [[x, yb, s * z], [x, yt(x) - RB, s * z]]), ep);
/** Panneau du pan coupé (x < XF) : contour en (x, y) posé dans le plan penché. */
export function pan(c, s, trous = [], ep = EP, dz = 0, m = R) {
  const g = tole('z', c.map(([x, y]) => [(x - XF) / Math.cos(TH), y]), 0, ep, m, trous.map((h) => (Array.isArray(h[0]) ? h.map(([x, y]) => [(x - XF) / Math.cos(TH), y]) : [(h[0] - XF) / Math.cos(TH), h[1], h[2]])));
  g.position.z += dz - ep / 2;
  return T(G(g), [XF, 0, s * W], [0, s * -TH, 0], [1, 1, s]);
}
/** Pose un objet dessiné face à +Z sur la face extérieure d'une porte. */
export const surPorte = (o, x, y, s, dz = 0) => { const g = T(G(o), [x, y, s * (zf(x) + dz)], [0, (s < 0 ? PI : 0) + (x < XF ? -s * TH : 0), 0]); return g; };

/** Tôle perforée en chevrons (briques en quinconce) : liste de trous. garde(x, y) : faux là où la tôle reste pleine. */
export function briques(x0, x1, y0, y1, nr, pas, { n = 1, garde } = {}) {
  const out = [], h = (y1 - y0) / (nr - 0.28), hb = h * 0.72, lb = pas - (h - hb);
  for (let r = 0; r < nr; r++) for (let k = -1; k * pas < x1 - x0; k++) {
    const a = Math.max(x0, x0 + k * pas + (r % 2 ? pas / 2 : 0)), b = Math.min(x1, x0 + k * pas + (r % 2 ? pas / 2 : 0) + lb), y = y0 + r * h;
    if (b - a < 0.014 || (garde && !garde((a + b) / 2, y + hb / 2))) continue;
    out.push(arrondi([[a, y], [b, y], [b, y + hb], [a, y + hb]], 0.0055, n).reverse());
  }
  return out;
}
/** Poignée à palette encastrée CP001102 (face +Z, centre à l'origine) : cadre, cuvette, palette, quatre vis. TP : trou de la tôle. */
export const TP = (x, y) => rect(x - 0.052, y - 0.036, x + 0.052, y + 0.036).reverse();
export function palette(e) {
  const o = [tole('z', arrondi([[-0.068, -0.05], [0.068, -0.05], [0.068, 0.05], [-0.068, 0.05]], 0.01, e ? 2 : 5), 0.0012, 0.0024, 'inox', [rect(-0.05, -0.034, 0.05, 0.034).reverse()])];
  o.push(bloc(-0.05, 0.05, -0.034, 0.034, -0.024, -0.022, 'inox'), bloc(-0.0515, -0.05, -0.034, 0.034, -0.024, 0.001, 'inox'), bloc(0.05, 0.0515, -0.034, 0.034, -0.024, 0.001, 'inox'), bloc(-0.05, 0.05, 0.034, 0.0355, -0.024, 0.001, 'inox'), bloc(-0.05, 0.05, -0.0355, -0.034, -0.024, 0.001, 'inox'));
  o.push(T(S.box(0.066, 0.062, 0.003, 'inox', { r: 0.001 }), [0.012, 0, -0.005], [0, -0.09, 0]), cylE('y', -0.033, 0.033, 0.0035, -0.022, -0.0045, 'steel', 8));
  o.push(vis([[-0.059, 0.041, 0.0024], [0.059, 0.041, 0.0024], [-0.059, -0.041, 0.0024], [0.059, -0.041, 0.0024]], 0.005, { axis: 'z', len: 0.001, tete: 'button', rondelle: false }));
  return fondre(o);
}
/** Plaque CX010437 (support d'étiquette) : coins bas arrondis, deux rivets ; face +Z. */
export const plaquette = (w = 0.133, h = 0.197, e = false, cote = 1) => fondre(tole('z', arrondi([[-w / 2, -h / 2, cote > 0 ? 0.013 : 0], [w / 2, -h / 2, cote > 0 ? 0 : 0.013], [w / 2, h / 2, cote > 0 ? 0 : 0.013], [-w / 2, h / 2, cote > 0 ? 0.013 : 0]], 0, e ? 3 : 6), 0.0012, 0.0024, R),
  vis([[-cote * (w / 2 - 0.012), h / 2 - 0.018, 0.0024], [-cote * (w / 2 - 0.012), -h / 2 + 0.018, 0.0024]], 0.005, { axis: 'z', len: 0.001, tete: 'button', rondelle: false }));
/** Loquet rotatif CP001104 / CP001105 : boîtier, rochet en fourche, deux vis. Bouche vers +X, plaque dans le plan XY. */
export function loquet() {
  return fondre(tole('z', arrondi([[-0.045, -0.036], [0.034, -0.036], [0.034, -0.012], [0.004, -0.008, 0.006], [0.004, 0.008, 0.006], [0.034, 0.012], [0.034, 0.036], [-0.045, 0.036]], 0.004), 0.002, 0.004, 'zinc'), bloc(-0.04, -0.004, -0.031, 0.031, 0.004, 0.02, 'black', 0.003),
    tole('z', arrondi([[-0.012, -0.024], [0.03, -0.024, 0.008], [0.032, -0.012, 0.004], [0.006, -0.007, 0.005], [0.006, 0.007, 0.005], [0.02, 0.012, 0.004], [0.016, 0.022, 0.006], [-0.012, 0.026, 0.01]], 0.003), 0.0075, 0.006, 'steel'), vis([[-0.03, 0.022, 0.02], [-0.03, -0.022, 0.02]], 0.0064, { axis: 'z', len: 0.002 }), cylE('z', 0.004, 0.026, 0.006, -0.006, 0.018, 'zinc', 12));
}
/** Vérin à gaz de a (rotule du fût, en haut) à b (rotule de la tige, en bas) ; rf : rayon du fût. */
export function gaz(a, b, rf = 0.0115, e = false) {
  const A = V(a), B = V(b), L = A.distanceTo(B), seg = e ? 10 : 20, Lf = L * 0.56;
  const g = G(S.lathe([[0, 0.012], [0.0055, 0.012], [0.0055, 0.03], [rf * 0.8, 0.034], [rf, 0.038], [rf, Lf - 0.004], [rf * 0.86, Lf], [0, Lf]], 'black', { seg }), S.lathe([[0.004, Lf], [0.004, L - 0.034]], 'chrome', { seg: e ? 8 : 14 }), S.lathe([[0, L - 0.036], [0.0062, L - 0.036], [0.0062, L - 0.012], [0, L - 0.012]], 'zinc', { seg: 10 }),
    ...[0, L].map((y) => new THREE.Mesh(new THREE.SphereGeometry(0.0095, e ? 8 : 14, e ? 6 : 10), mat('zinc'))).map((m, i) => T(m, [0, i ? L : 0, 0])));
  versAxe(A, B.clone().sub(A)).decompose(g.position, g.quaternion, g.scale);
  return fondre(G(g));
}
/** Rotation d'un point ou d'un objet autour d'un axe (portes ouvertes). */
export const tourner = (c, axe, a) => new THREE.Matrix4().makeTranslation(...c).multiply(new THREE.Matrix4().makeRotationAxis(V(axe), a)).multiply(new THREE.Matrix4().makeTranslation(-c[0], -c[1], -c[2]));
export const enveloppe = (o, m) => { if (!m) return o; const g = G(o); m.decompose(g.position, g.quaternion, g.scale); return g; };
/** Panneau d'isolant acoustique : mousse et face en mylar argenté vers l'intérieur. norm : axe, sens : vers l'intérieur. */
export const mousse = (pts, axe, c, s, trous = []) => fondre(tole(axe, pts, c + s * 0.011, 0.02, 'rubber', trous), tole(axe, pts, c + s * 0.0215, 0.001, 'inox', trous));
