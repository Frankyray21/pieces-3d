// Outils du groupe moteur : visserie légère, colliers, tuyaux cintrés, durites enfilées sur leurs piquages.
// Repère des assemblages (mètres) : X vers l'avant, Y vers le haut, Z vers la droite de l'opérateur ; machine posée à y = 0.
import * as THREE from 'three';
import { axe, cleDe } from '../roulage/acheminement.js';
import { mat, withFinish } from '../../../viewer/materials.js';
import { S, G, T, V, PI, fondre, geoDe, versAxe, tuyau, gaine, cordePesante } from '../commun.js';

export { mat };
const memo = new Map();
/** Facettes demandées (1 : feuille vue seule ; moins : machine entière). */
export const qualite = () => { const q = S.setQuality(1); S.setQuality(q); return q; };
/** Nombre de facettes n ramené à la qualité demandée. */
export const nq = (n, min = 8) => Math.max(Math.min(n, min), Math.round(n * qualite()));
const une = (k, f) => { const c = `${k}@${qualite()}`; if (!memo.has(c)) memo.set(c, f()); return memo.get(c); };
const M = (m) => (typeof m === 'string' ? mat(m) : m);
/** Pose une géométrie dont Y suit la direction d ; tour : rotation autour d'elle. */
export function dresse(geo, m, p, d = [0, 1, 0], tour = 0) {
  const o = new THREE.Mesh(geo.isBufferGeometry ? geo : geoDe(geo), M(m));
  versAxe(p, d).decompose(o.position, o.quaternion, o.scale);
  if (tour) o.rotateY(tour);
  return o;
}

// ---------------------------------------------------------------- visserie (une pièce = un objet, géométries partagées)
const six = (s, y0, y1, trou = 0) => [[trou, y0], [s * 0.53, y0], [s * 0.577, y0 + (y1 - y0) * 0.12], [s * 0.577, y1 - (y1 - y0) * 0.16], [s * 0.5, y1], [trou, y1]];
/** Vis à tête hexagonale : dessous de la tête en p, tête vers d, tige de longueur L vers -d. */
export const visH = (p, d, D, L, m = 'zinc') => dresse(une(`v${D}:${L}`, () => geoDe(
  S.lathe(six(D * 1.5, 0, D * 0.64), 'zinc', { seg: 6 }),
  S.lathe([[0, -L], [D * 0.4, -L], [D * 0.5, -L + D * 0.12], [D * 0.5, 0.0005]], 'zinc', { seg: 7 }))), m, p, d);
/** Rondelle posée sur p, vers d. */
export const rond = (p, d, R, t = 0.0025, trou = R * 0.5, m = 'zinc') => dresse(une(`r${R}:${t}:${trou}`, () => geoDe(S.lathe([[R * 0.8, 0], [R, 0], [R, t], [trou, t]], 'zinc', { seg: R > 0.02 ? 20 : 14 }))), m, p, d);
/** Écrou frein (bague de nylon) posé sur p, vers d. */
export const ecrou = (p, d, D, m = 'zinc') => dresse(une(`e${D}`, () => geoDe(
  S.lathe(six(D * 1.5, 0, D * 0.8, D * 0.4), 'zinc', { seg: 6 }), S.lathe([[D * 0.66, D * 0.8], [D * 0.62, D * 1.02], [D * 0.45, D * 1.02]], 'zinc', { seg: 10 }))), m, p, d);
/** Petites vis d'un organe, fondues : têtes au bout des normales d. */
export const tetes = (pts, d, D, m = 'zinc') => { const t = une(`h${D}`, () => geoDe(S.lathe(six(D * 1.5, 0, D * 0.64).slice(1), 'zinc', { seg: 6 }))), g = G(...pts.map((p) => dresse(t, m, p, d))); return fondre(g); };

// ---------------------------------------------------------------- colliers
/** Collier à vis tangente autour d'un tuyau de rayon R (axe d), boîtier de vis tourné de a (rad). */
export function collier(p, d, R, { w = 0.013, a = 0, m = 'inox' } = {}) {
  const g = une(`c${R.toFixed(4)}:${w}`, () => geoDe(
    S.lathe([[R - 0.0008, -w / 2], [R + 0.0013, -w / 2], [R + 0.0013, w / 2], [R - 0.0008, w / 2]], 'zinc', { seg: 24 }),
    cube(R + 0.0007, R + 0.0077, -w * 0.475, w * 0.475, -0.01, 0.01, 'zinc'),
    T(S.lathe([[0, -0.016], [0.0032, -0.016], [0.0032, 0.011], [0.0052, 0.011], [0.0052, 0.017], [0, 0.017]], 'zinc', { seg: 8, axis: 'z' }), [R + 0.0062, 0, 0.002])));
  return dresse(g, m, p, d, a);
}
/** Collier à boulon en T (durites d'air) : bande large, deux tourillons, tige filetée et ressort. */
export function collierT(p, d, R, { w = 0.02, a = 0 } = {}) {
  const g = une(`t${R.toFixed(4)}:${w}`, () => geoDe(
    S.lathe([[R - 0.001, -w / 2], [R + 0.0026, -w / 2 + 0.0008], [R + 0.003, 0], [R + 0.0026, w / 2 - 0.0008], [R - 0.001, w / 2]], 'zinc', { seg: 34 }),
    ...[-1, 1].map((s) => T(S.cyl(0.0065, w * 0.92, 'zinc', { seg: 12 }), [R + 0.007, 0, s * 0.016])),
    cube(R, R + 0.004, -w * 0.35, w * 0.35, -0.025, 0.025, 'zinc'),
    T(S.cyl(0.0032, 0.07, 'zinc', { axis: 'z', seg: 8 }), [R + 0.008, 0, 0.006]),
    T(S.nut(0.012, 0.007, 'zinc', { axis: 'z' }), [R + 0.008, 0, 0.034])));
  return dresse(g, 'inox', p, d, a);
}

// ---------------------------------------------------------------- tuyaux et durites
/** Ligne brisée aux coins arrondis, échantillonnée au pas donné : points et tangentes. */
export function chemin(pts, rc = 0.06, pas = 0.012) {
  const v = pts.map(V), c = new THREE.CurvePath(); let p = v[0];
  for (let i = 1; i < v.length - 1; i++) {
    const u = v[i - 1].clone().sub(v[i]), w = v[i + 1].clone().sub(v[i]), e = Math.min(rc, u.length() * 0.49, w.length() * 0.49);
    const a = v[i].clone().addScaledVector(u.normalize(), e), b = v[i].clone().addScaledVector(w.normalize(), e);
    if (p.distanceTo(a) > 1e-5) c.add(new THREE.LineCurve3(p, a)); c.add(new THREE.QuadraticBezierCurve3(a, v[i], b)); p = b;
  }
  c.add(new THREE.LineCurve3(p, v[v.length - 1]));
  const L = c.getLength(), n = Math.max(6, Math.round(L / pas)), out = [];
  for (let i = 0; i <= n; i++) out.push(c.getPointAt(i / n));
  return out;
}
/** Gaine de rayon variable r(s, a) le long d'un chemin : isolant matelassé, soufflets. bouts : faces fermées. */
export function manchon(pts, r, m, { radial = 18, bouts = true } = {}) {
  const P = [], N = [], UV = [], I = [], n = pts.length; let nx = null, L = 0;
  const tan = pts.map((p, i) => pts[Math.min(n - 1, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize());
  pts.forEach((q, i) => {
    if (i) L += q.distanceTo(pts[i - 1]);
    const t = tan[i];
    if (!nx) nx = Math.abs(t.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
    nx = nx.clone().addScaledVector(t, -nx.dot(t)).normalize(); const ny = new THREE.Vector3().crossVectors(t, nx);
    for (let j = 0; j <= radial; j++) { const a = ((j % radial) / radial) * 2 * PI, k = nx.clone().multiplyScalar(Math.cos(a)).addScaledVector(ny, Math.sin(a)), R = typeof r === 'function' ? r(L, a) : r; P.push(q.x + k.x * R, q.y + k.y * R, q.z + k.z * R); UV.push((j / radial) * 2, L / 0.17); }
    if (i) for (let j = 0; j < radial; j++) { const a = (i - 1) * (radial + 1) + j, b = a + radial + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  });
  if (bouts) for (const i of [0, n - 1]) {
    const k = P.length / 3, q = pts[i]; P.push(q.x, q.y, q.z); UV.push(0, 0);
    for (let j = 0; j <= radial; j++) { const o = (i * (radial + 1) + j) * 3; P.push(P[o], P[o + 1], P[o + 2]); UV.push(j / radial, 0); }
    for (let j = 1; j <= radial; j++) i ? I.push(k, k + j, k + j + 1) : I.push(k, k + j + 1, k + j);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2)); g.setIndex(I); g.computeVertexNormals();
  // Couture : mêmes normales au premier et au dernier rang.
  const na = g.attributes.normal; for (let i = 0; i < n; i++) { const a = i * (radial + 1), b = a + radial, w = new THREE.Vector3(na.getX(a) + na.getX(b), na.getY(a) + na.getY(b), na.getZ(a) + na.getZ(b)).normalize(); na.setXYZ(a, w.x, w.y, w.z); na.setXYZ(b, w.x, w.y, w.z); }
  const o = new THREE.Mesh(g, M(m)); o.userData.noEdges = true; void N; return o;
}
/** Durite de caoutchouc coudée, bouts fermés sur le piquage qu'elle coiffe. */
export const durite = (pts, r, { rc = r * 2, radial = 18, m = 'rubber' } = {}) => tuyau(pts, r, m, { rc, radial });
/** Tube de métal, avec le bourrelet qui retient la durite à chaque bout voulu (bords : [début, fin]). */
export function tube(pts, r, m, { rc = r * 2, radial = 18, bords = [true, true] } = {}) {
  const v = pts.map(V), o = [tuyau(pts, r, m, { rc, radial })], b = une(`b${r}`, () => geoDe(S.lathe([[r * 0.98, -0.0035], [r + 0.0022, 0], [r * 0.98, 0.0035]], 'zinc', { seg: 18 })));
  const k = v.length - 1;
  if (bords[0]) { const d = v[1].clone().sub(v[0]).normalize(); o.push(dresse(b, m, v[0].clone().addScaledVector(d, 0.006), d)); }
  if (bords[1]) { const d = v[k - 1].clone().sub(v[k]).normalize(); o.push(dresse(b, m, v[k].clone().addScaledVector(d, 0.006), d)); }
  return fondre(...o);
}

/** Raccord cannelé posé en p selon d : six-pans puis queue de longueur 0,03 ; le boyau s'y enfile en b (voir queue()). */
export const cannele = (p, d, r, m = 'zinc') => dresse(une(`q${r}`, () => geoDe(
  S.lathe([[0, -0.004], [r * 0.95, -0.004], [r * 0.95, 0.001]], 'zinc', { seg: 12 }),
  S.lathe(six(r * 2.5, 0, 0.012), 'zinc', { seg: 6 }),
  S.lathe([[r * 0.8, 0.012], [r * 0.8, 0.02], [r * 0.7, 0.02], [r * 0.82, 0.021], [r * 0.7, 0.028], [r * 0.82, 0.029], [r * 0.66, 0.037], [0, 0.037]], 'zinc', { seg: 14 }))), m, p, d);
/** Où commence le boyau sur ce raccord. */
export const queue = (p, d) => ({ p: V(p).addScaledVector(V(d).normalize(), 0.0135), d: V(d).normalize() });
/** Place du collier sur le bout d'un boyau. */
export const surBout = (q, s = 0.013) => q.p.clone().addScaledVector(q.d, s);
/** Boyau souple entre deux queues cannelées, pendu par son poids. */
export const souple = (A, B, r, o = {}) => gaine(cordePesante(A, B, r, { courbe: 7, ...o }), r, o.m || 'hose', { radial: 12, pas: 2.6 });

/** Boyau dont l'axe est calculé dans la machine complète (roulage/calcul-traces.mjs), autour de ce qui l'entoure ; repère du moteur, à 0,26 m du sien. */
export const trace = (A, B, r, o = {}) => { const m = gaine(axe(A, B, r, { groupe: 'electrique', dec: 0.26, ...o }), r, o.m || 'hose', { radial: 12, pas: 2.6 }), d = (q) => ({ p: V(q.p).add(V([0.26, 0, 0])) }); m.userData.trace = cleDe(d(A), d(B), r); return m; };

/** Étiquette enroulée : image dessinée sur un arc de cylindre (axe Y local, milieu vers +Z). */
export function ronde(cle, R, h, arc, dessin, { fond = '#1d1e20', seg = 28, px = 1700, rough = 0.6 } = {}) {
  const g = une(`g${cle}`, () => { const x = new THREE.CylinderGeometry(R, R, h, seg, 1, true, -arc / 2, arc); return x; });
  const m = une(`m${cle}`, () => {
    if (typeof document === 'undefined') return mat('black');
    const c = document.createElement('canvas'), W = R * arc, k = Math.min(px, 2600 / Math.max(W, h));
    c.width = Math.round(W * k); c.height = Math.round(h * k);
    const x = c.getContext('2d'); x.fillStyle = fond; x.fillRect(0, 0, c.width, c.height); dessin(x, c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    const q = new THREE.MeshStandardMaterial({ map: t, roughness: rough }); q.name = `imprime-${cle}`; return q;
  });
  const o = new THREE.Mesh(g, m); o.userData.imprime = true; o.userData.noEdges = true; return o;
}
/** Bruit doux et répétable, entre -1 et 1. */
export const bruit = (x, a, k = 1) => Math.sin(x * 61 * k + 3 * Math.sin(a * 2 + k)) * 0.5 + Math.sin(a * 3 + x * 23 * k) * 0.3 + Math.sin(a * 5 - x * 97 * k + 1.7) * 0.2;
/** Froissé d'une toile métallisée ficelée : gros plis en travers, un peu obliques, et bosses molles entre les liens ; presque pas de hasard d'un sommet au suivant (il taillait la toile en écailles). */
export const froisse = (s, a, k = 1) => { const h = Math.sin(Math.round(s * 1000) * 12.9898 + Math.round(a * 100) * 78.233 + k * 37.7) * 43758.5453, r = h - Math.floor(h), pli = 1 - 2 * Math.abs(Math.sin(s * 34 * k + a * 0.8 + 1.1 * Math.sin(a * 2 + k) + 0.4 * Math.sin(a * 5 + s * 40))); return 0.05 * (2 * r - 1) + 0.5 * pli * (0.55 + 0.45 * Math.sin(a * 3 + s * 21 * k + k)) + 0.42 * bruit(s, a, k); };
/** Pose plusieurs exemplaires d'une même ligne : seul le premier porte la bulle. */
export const serie = (api, ref, objets, ecl) => objets.forEach((o, i) => api.part(ref, o, typeof ecl === 'function' ? ecl(i) : ecl, { noLabel: i > 0 }));

/** Relief de la toile : plis mous à crête vive, la plupart en travers du tuyau, sur une trame croisée de 2,6 mm ; raccordable d'un bord à l'autre. */
function plis() {
  if (typeof document === 'undefined') return null;
  const N = 256, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d'), d = g.createImageData(N, N); let s = 4845; const h = () => (s = (s * 16807) % 2147483647) / 2147483647;
  const P = Array.from({ length: 54 }, () => { const t = (h() - 0.5) * (h() < 0.7 ? 0.9 : 2.8); return [h() * N, h() * N, Math.cos(t), Math.sin(t), 22 + 60 * h(), 4 + 9 * h(), (h() < 0.62 ? 1 : -0.8) * (22 + 40 * h())]; });
  for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
    let v = 112;
    for (const [px, py, cs, sn, l, w, q] of P) { let a = x - px, b = y - py; a -= N * Math.round(a / N); b -= N * Math.round(b / N); const le = (a * cs + b * sn) / l; if (le * le > 5) continue; const tr = Math.abs(b * cs - a * sn + 5 * le * le) / w; if (tr < 5) v += q * Math.exp(-le * le - tr); }
    v += 5 * (((x + y) >> 1) & 1 ? 1 : -1) * (((x - y + N) >> 1) & 1 ? 1 : -1);
    const i = (y * N + x) * 4; d.data[i] = d.data[i + 1] = d.data[i + 2] = Math.max(0, Math.min(255, v)); d.data[i + 3] = 255;
  }
  g.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4; return t;
}
/** Toile métallisée des couvertures Firwin (photo : tissu aluminé gris, froissé, serré par ses colliers). */
export const toile = () => une('toile', () => { const m = new THREE.MeshStandardMaterial({ color: 0x9b9e9f, metalness: 0.62, roughness: 0.52, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); m.name = 'isolantFirwin2'; const f = plis(); if (f) { m.bumpMap = f; m.bumpScale = 2.6; } return withFinish(m, 'cast', { fine: 0.12, wave: 0.02, fs: 60, tint: 0.08, rough: 0.15 }); });

/** Étiquette collée sur un cylindre couché (axe X) : L le long de X, hauteur h sur l'arc ; se lit depuis -Z. */
export function couchee(cle, R, L, h, dessin, o = {}) {
  const g = une(`k${cle}`, () => { const q = new THREE.PlaneGeometry(L, h, 1, 16), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const a = p.getY(i) / R; p.setXYZ(i, p.getX(i), R * Math.sin(a), R * Math.cos(a)); } q.computeVertexNormals(); return q; });
  const m = ronde(`${cle}i`, L / 2, h, 2, dessin, o).material, c = new THREE.Mesh(g, m); c.rotation.y = PI; c.userData.imprime = true; c.userData.noEdges = true; return G(c);
}

/** Petit bloc à arêtes vives (nervures, pattes) : douze triangles. */
export function cube(x0, x1, y0, y1, z0, z1, m) { const o = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)), M(m)); o.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return o; }
