// Outils du groupe « chassis » : cotes en pouces converties en mètres, tôles pliées percées, flancs coudés, cordons.
import * as THREE from 'three';
import { S, G, T, C, PO, PI, tx, ty, tz, conge, rr, fondre } from '../commun.js';
import { mat } from '../../../viewer/materials.js';

/** Finesse courante des formes : allégée (< 1) quand la pièce est prise dans la machine entière. */
export const qualite = () => { const q = S.setQuality(1); S.setQuality(q); return q; };
export const p = (v) => v * PO;
/** Points en pouces → mètres (le troisième nombre d'un point de profil est un rayon de congé). */
export const pp = (l) => l.map((q) => q.map(p));
/** Contour en pouces, coins arrondis [x, y, r] ; trous : [x, y, r] ou contour. */
export const contour = (l, n = 5) => conge(pp(l), 0, n);
/** Trou rond en polygone (mètres) : juste assez de facettes selon le rayon. */
export const rond = (x, y, r) => { const n = Math.max(9, Math.min(40, Math.round(8 + r * 270))); return Array.from({ length: n }, (_, i) => [x + r * Math.cos((2 * PI * i) / n), y + r * Math.sin((2 * PI * i) / n)]); };
const trou = (h) => (Array.isArray(h[0]) ? contour(h) : rond(...h.map(p)));
const lame = (f) => (l, y0, y1, m = C.rouge, trous = []) => f(contour(l), p(y1 - y0), m, { [f === tx ? 'x' : f === ty ? 'y' : 'z']: p((y0 + y1) / 2), trous: trous.map(trou) });
/** Tôle en plan (x, z) entre deux hauteurs ; de profil (z, y) entre deux x ; de profil (x, y) entre deux z. Pouces. */
export const enPlan = lame(ty), enTravers = lame(tx), enLong = lame(tz);
export const pave = (x0, x1, y0, y1, z0, z1, m = C.rouge, r) => T(S.box(p(Math.abs(x1 - x0)), p(Math.abs(y1 - y0)), p(Math.abs(z1 - z0)), m, r ? { r: p(r) } : {}), pp([[(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]])[0]);
/** Contour oblong (deux demi-cercles) centré, demi-longueur a selon x, demi-largeur b. */
export const oblong = (cx, cy, a, b, n = 7) => {
  const o = [];
  const [L, r, v] = a >= b ? [a - b, b, 0] : [b - a, a, 1];
  for (const s of [1, -1]) for (let i = 0; i <= n; i++) { const t = (v ? 0 : -PI / 2) + (s < 0 ? PI : 0) + (i / n) * PI; o.push([cx + (v ? 0 : s * L) + r * Math.cos(t), cy + (v ? s * L : 0) + r * Math.sin(t)]); }
  return o;
};
/** Rectangle à coins ronds en pouces. */
export const carre = (cx, cy, w, h, r = 0.75) => rr(w, h, r, 4, cx, cy);
/** Cordon de soudure le long de points (pouces), écailles marquées, léger. */
export function cordon(l, e = 0.012, m = C.rouge) {
  const pts = pp(l).map((q) => new THREE.Vector3(...q)), c = new THREE.CurvePath();
  for (let i = 1; i < pts.length; i++) c.add(new THREE.LineCurve3(pts[i - 1], pts[i]));
  const n = Math.max(4, Math.min(200, Math.round((c.getLength() / (e * 1.15)) * (qualite() < 1 ? 0.46 : 1)))), k = qualite() < 1 ? 4 : 6, g = new THREE.TubeGeometry(c, n, e * 0.6, k, false), a = g.attributes.position, q = new THREE.Vector3(), v = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, q); const f = (i % 2 ? 1.08 : 0.86) * Math.min(1, 0.4 + Math.min(i, n - i) * 0.4); for (let j = 0; j <= k; j++) { const o = i * (k + 1) + j; v.fromBufferAttribute(a, o).sub(q).multiplyScalar(f).add(q); a.setXYZ(o, v.x, v.y, v.z); } }
  g.computeVertexNormals(); g.userData.edgeAngle = 80;
  return new THREE.Mesh(g, (m.name ?? m) === 'red' ? C.cordon : mat(m));
}

const extr = (pts, ep, m, trous = []) => {
  const f = new THREE.Shape(pts.map((q) => new THREE.Vector2(q[0], q[1])));
  for (const h of trous) { const c = new THREE.Path(); if (Array.isArray(h[0])) c.setFromPoints(h.map((q) => new THREE.Vector2(q[0], q[1]))); else c.absarc(h[0], h[1], h[2], 0, 2 * PI, true); f.holes.push(c); }
  const g = new THREE.ExtrudeGeometry(f, { depth: ep, bevelEnabled: false, curveSegments: qualite() < 1 ? 8 : 14 });
  g.translate(0, 0, -ep / 2);
  return new THREE.Mesh(g, mat(m));
};
/**
 * Tôle pliée (pouces) : ligne moyenne pts [[x, y]…] dans le plan (x, y), rayon de pli rp, étendue en z de −dz à +dz (dz :
 * nombre, ou fonction du point) ; trous : { rang du panneau: [[u, z, r] ou contour en (u, z)] }, u compté depuis le début
 * du panneau (sommet théorique du pli).
 */
export function tolePliee(pts, t, dz, { rp = 0.9, m = C.rouge, trous = {}, z = 0 } = {}) {
  const g = G(), D = typeof dz === 'function' ? dz : () => dz, n = pts.length - 1;
  const dir = [], lg = [];
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); lg.push(l); dir.push([(b[0] - a[0]) / l, (b[1] - a[1]) / l]); }
  const pli = [];
  for (let i = 1; i < n; i++) { const [a, b] = [dir[i - 1], dir[i]], ang = Math.atan2(a[0] * b[1] - a[1] * b[0], a[0] * b[0] + a[1] * b[1]); pli[i] = { ang, d: rp * Math.tan(Math.abs(ang) / 2) }; }
  for (let i = 0; i < n; i++) {
    const u0 = pli[i]?.d || 0, u1 = lg[i] - (pli[i + 1]?.d || 0), a = pts[i], d = dir[i];
    const z0 = D([a[0] + d[0] * u0, a[1] + d[1] * u0]), z1 = D([a[0] + d[0] * u1, a[1] + d[1] * u1]);
    const o = extr(pp([[u0, -z0], [u1, -z1], [u1, z1], [u0, z0]]), p(t), m, (trous[i] || []).map(trou));
    const X = new THREE.Vector3(d[0], d[1], 0), Y = new THREE.Vector3(0, 0, 1), Z = new THREE.Vector3().crossVectors(X, Y);
    o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); o.position.set(p(a[0]), p(a[1]), p(z)); g.add(o);
    if (pli[i + 1]) {
      const q = pts[i + 1], { ang, d: e } = pli[i + 1], s = Math.sign(ang), nx = [-d[1] * s, d[0] * s];
      const c = [q[0] - d[0] * e + nx[0] * rp, q[1] - d[1] * e + nx[1] * rp], a0 = Math.atan2(-nx[1], -nx[0]), k = 5, E = [], I = [];
      for (let j = 0; j <= k; j++) { const w = a0 + (ang * j) / k; E.push([c[0] + (rp + t / 2) * Math.cos(w), c[1] + (rp + t / 2) * Math.sin(w)]); I.push([c[0] + (rp - t / 2) * Math.cos(w), c[1] + (rp - t / 2) * Math.sin(w)]); }
      const b = extr(pp([...E, ...I.reverse()]), p(2 * D(q)), m); b.geometry = S.creaseNormals(b.geometry, 0.6); b.position.z = p(z); g.add(b);
    }
  }
  return g;
}
/**
 * Flanc coudé : profil vu de côté (haut(x), bas(x)) aux abscisses xs, face extérieure en plan ze(x), épaisseur t vers
 * l'intérieur ; cote ±1. Sommets sur toutes les abscisses : le coude suit vraiment le pli de la tôle. Pouces.
 */
export function flancCoude(xs, haut, bas, ze, t, cote, m = C.rouge) {
  const st = xs.map((x) => { const e = 0.05, d = (ze(x + e) - ze(x - e)) / (2 * e), l = Math.hypot(1, d), n = [-d / l, 1 / l]; return { x, z: ze(x), xi: x - n[0] * t, zi: ze(x) - n[1] * t, h: haut(x), b: bas(x) }; });
  const v = [];
  const quad = (a, b, c, d) => { for (const q of cote > 0 ? [a, b, c, a, c, d] : [a, c, b, a, d, c]) v.push(p(q[0]), p(q[1]), p(q[2] * cote)); };
  const E = (s, y) => [s.x, y, s.z], I = (s, y) => [s.xi, y, s.zi];
  for (let i = 0; i < st.length - 1; i++) {
    const a = st[i], b = st[i + 1];
    quad(E(a, a.b), E(b, b.b), E(b, b.h), E(a, a.h));
    quad(I(b, b.b), I(a, a.b), I(a, a.h), I(b, b.h));
    quad(E(a, a.h), E(b, b.h), I(b, b.h), I(a, a.h));
    quad(I(a, a.b), I(b, b.b), E(b, b.b), E(a, a.b));
  }
  const a = st[0], b = st.at(-1);
  quad(I(a, a.b), E(a, a.b), E(a, a.h), I(a, a.h));
  quad(E(b, b.b), I(b, b.b), I(b, b.h), E(b, b.h));
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  return new THREE.Mesh(S.creaseNormals(g, 0.45), mat(m));
}
/** Valeur sur une ligne brisée [[x, y]…]. */
export const ligne = (l) => (x) => { let i = 1; while (i < l.length - 1 && x > l[i][0]) i++; const [a, b] = [l[i - 1], l[i]]; return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]); };
/** Barre ronde fermée ou ouverte suivant des points (pouces). */
export function barreRonde(l, r, m = C.rouge, ferme = true, n = 0, radial = 8) {
  const c = new THREE.CatmullRomCurve3(pp(l).map((q) => new THREE.Vector3(...q)), ferme, 'centripetal');
  const o = new THREE.Mesh(new THREE.TubeGeometry(c, n || l.length * 2, p(r), qualite() < 1 ? Math.min(radial, 6) : radial, ferme), mat(m));
  o.geometry.userData.edgeAngle = 75;
  return o;
}
/** Tourne un objet construit pour le côté droit (+z) vers le côté gauche : miroir vrai. */
export const miroirZ = (o) => { const g = G(o); g.scale.z = -1; return g; };
const memo = new Map();
export const unefois = (nom, f) => { const cle = `${nom}@${qualite()}`; if (!memo.has(cle)) memo.set(cle, f()); return memo.get(cle); };
/** Exemplaire d'un groupe déjà construit : géométries et matières partagées. */
export const copie = (cle, f) => unefois(cle, f).clone(true);
const Y = new THREE.Vector3(0, 1, 0);
/** Boulon hexagonal nu : tête chanfreinée posée en pos (mètres), tige vers −dir. */
export function boulon(d, len, pos, dir, m = 'zinc') {
  const g = copie(`b${d}:${len}:${m}`, () => fondre(
    S.lathe([[d * 0.866, 0], [d * 0.866, d * 0.52], [d * 0.76, d * 0.64], [0, d * 0.64]], m, { seg: 6 }), S.lathe([[0, -len], [d * 0.42, -len], [d * 0.5, -len + d * 0.1], [d * 0.5, 0]], m, { seg: 8 })));
  g.position.set(...pos); g.quaternion.setFromUnitVectors(Y, new THREE.Vector3(...dir).normalize());
  return G(g);
}
/** Rondelle plate, ou fendue (« Lockwasher »), posée en pos sur sa face, épaisseur vers dir. */
export function rondelle(re, ri, e, pos, dir, frein = false, m = 'zinc') {
  const g = copie(`r${re}:${ri}:${e}:${frein}`, () => {
    const n = re > 0.014 ? 16 : 12;
    if (!frein) return fondre(S.lathe([[ri, 0], [re, 0], [re, e], [ri, e], [ri, 0]], m, { seg: n }));
    const f = new THREE.Shape(), a = 0.09, l = [];
    for (let i = 0; i <= n - 2; i++) { const w = a + ((2 * PI - 2 * a) * i) / (n - 2); l.push([w, re]); }
    f.setFromPoints([...l, ...l.map(([w]) => [w, ri]).reverse()].map(([w, r]) => new THREE.Vector2(r * Math.cos(w), r * Math.sin(w))));
    const q = new THREE.ExtrudeGeometry(f, { depth: e, bevelEnabled: false }); q.rotateX(-PI / 2);
    return fondre(new THREE.Mesh(S.creaseNormals(q), mat(m)));
  });
  g.position.set(...pos); g.quaternion.setFromUnitVectors(Y, new THREE.Vector3(...dir).normalize());
  return G(g);
}
