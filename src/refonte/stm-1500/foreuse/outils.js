// Outils de tracé de la foreuse STM-1500 : cotes en MILLIMÈTRES (relevé des pages du manuel), sorties en mètres.
import * as THREE from 'three';
import * as S from '../../../viewer/shapes.js';
import { mat as matiere } from '../../../viewer/materials.js';
import { cordonDe } from '../../_machines/peinture.js';

export { S, THREE };
export const k = 0.001;
/** Pouce en mm. */
export const po = 25.4;
const P3 = ([x, y, z]) => [x * k, y * k, z * k];

// ------------------------------------------------------------------ profils plans
/** Rectangle à coins arrondis (contour de points). */
export function rr(u0, u1, v0, v1, r = 0, n = 3) {
  if (u1 < u0) [u0, u1] = [u1, u0];
  if (v1 < v0) [v0, v1] = [v1, v0];
  if (!r) return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const out = [];
  for (const [cu, cv, a0] of [[u1 - r, v0 + r, -90], [u1 - r, v1 - r, 0], [u0 + r, v1 - r, 90], [u0 + r, v0 + r, 180]]) {
    for (let i = 0; i <= n; i++) { const a = ((a0 + (90 * i) / n) * Math.PI) / 180; out.push([cu + r * Math.cos(a), cv + r * Math.sin(a)]); }
  }
  return out;
}
/** Arc de cercle en points (degrés). */
export function arc(cu, cv, r, a0, a1, n = 12) {
  return Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + ((a1 - a0) * i) / n) * Math.PI) / 180; return [cu + r * Math.cos(a), cv + r * Math.sin(a)]; });
}
/** Trou oblong (polygone) centré, longueur hors tout L, largeur d, incliné de a degrés. */
export function oblong(cu, cv, L, d, a = 0) {
  const c = Math.cos((a * Math.PI) / 180), s = Math.sin((a * Math.PI) / 180), h = (L - d) / 2;
  return [...arc(h, 0, d / 2, -90, 90, 6), ...arc(-h, 0, d / 2, 90, 270, 6)].map(([u, v]) => [cu + u * c - v * s, cv + u * s + v * c]);
}
const horaire = (p) => { let a = 0; p.forEach(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; a += x * v - u * y; }); return a < 0; };
const mPts = (p) => (horaire(p) ? [...p].reverse() : p).map(([u, v]) => [u * k, v * k]);
const mTrous = (h) => h.map((t) => (Array.isArray(t[0]) ? mPts(t).reverse() : t.map((v) => v * k)));

/** Tôle découpée, contour dans le plan XY, épaisseur de z0 à z1. holes : [x, y, r] ou polygones. */
export function tXY(pts, z0, z1, mat = 'red', holes = []) {
  return S.at(S.extrude(mPts(pts), Math.abs(z1 - z0) * k, mat, { holes: mTrous(holes) }), [0, 0, ((z0 + z1) / 2) * k]);
}
/** Tôle découpée, contour [z, y], épaisseur de x0 à x1. */
export function tYZ(pts, x0, x1, mat = 'red', holes = []) {
  return S.at(S.extrude(mPts(pts), Math.abs(x1 - x0) * k, mat, { holes: mTrous(holes) }), [((x0 + x1) / 2) * k, 0, 0], [0, -Math.PI / 2, 0]);
}
/** Tôle découpée, contour [x, z], épaisseur de y0 à y1. */
export function tXZ(pts, y0, y1, mat = 'red', holes = []) {
  return S.at(S.extrude(mPts(pts), Math.abs(y1 - y0) * k, mat, { holes: mTrous(holes) }), [0, ((y0 + y1) / 2) * k, 0], [Math.PI / 2, 0, 0]);
}
/** Bloc par ses étendues. */
export function bx(x0, x1, y0, y1, z0, z1, mat = 'red', r = 2) {
  const w = Math.abs(x1 - x0), h = Math.abs(y1 - y0), d = Math.abs(z1 - z0);
  return S.box(w * k, h * k, d * k, mat, { r: Math.min(r, w * 0.3, h * 0.3, d * 0.3) * k, pos: [((x0 + x1) / 2) * k, ((y0 + y1) / 2) * k, ((z0 + z1) / 2) * k] });
}
const surAxe = (axis, m, c1, c2) => (axis === 'x' ? [m, c1, c2] : axis === 'y' ? [c1, m, c2] : [c1, c2, m]);
/** Cylindre plein : de a à b le long de l'axe, centre (c1, c2) dans l'ordre x, y, z des deux autres axes. */
export function cy(axis, r, a, b, c1, c2, mat = 'red', seg = 28) {
  return S.cyl(r * k, Math.abs(b - a) * k, mat, { axis, seg, pos: P3(surAxe(axis, (a + b) / 2, c1, c2)) });
}
/** Tube / bague creuse. */
export function tu(axis, R, ri, a, b, c1, c2, mat = 'red', seg = 32) {
  return S.ring(R * k, ri * k, Math.abs(b - a) * k, mat, { axis, seg, pos: P3(surAxe(axis, (a + b) / 2, c1, c2)) });
}
/** Pièce tournée d'axe donné ; profil [[r, position], ...] : sens et fermeture (pièce creuse) réglés ici. */
export function to(axis, prof, c1, c2, mat = 'red', seg = 36, base = 0) {
  prof = horaire(prof) ? [...prof].reverse() : prof;
  const [a, b] = [prof[0], prof[prof.length - 1]];
  if ((a[0] > 0 || b[0] > 0) && (a[0] !== b[0] || a[1] !== b[1])) prof = [...prof, a];
  return S.lathe(prof.map(([r, y]) => [r * k, y * k]), mat, { axis, seg, pos: P3(surAxe(axis, base, c1, c2)) });
}
/** Profilé creux (HSS) à coins roulés. */
export const hX = (x0, x1, y0, y1, z0, z1, t = 6.35, mat = 'red', trous = []) => tYZ(rr(z0, z1, y0, y1, t * 1.6), x0, x1, mat, [rr(Math.min(z0, z1) + t, Math.max(z0, z1) - t, y0 + t, y1 - t, t * 0.8), ...trous]);
export const hY = (x0, x1, y0, y1, z0, z1, t = 6.35, mat = 'red') => tXZ(rr(x0, x1, z0, z1, t * 1.6), y0, y1, mat, [rr(Math.min(x0, x1) + t, Math.max(x0, x1) - t, Math.min(z0, z1) + t, Math.max(z0, z1) - t, t * 0.8)]);
export const hZ = (x0, x1, y0, y1, z0, z1, t = 6.35, mat = 'red') => tXY(rr(x0, x1, y0, y1, t * 1.6), z0, z1, mat, [rr(x0 + t, x1 - t, y0 + t, y1 - t, t * 0.8)]);

// Un cordon peint se lit à la poussière grasse que ses écailles retiennent : matière à lui (cordonDe), que repeindre() fait suivre la tôle.
const bourrelet = (m) => (/^(red|redDark|black|umBlue|grey)$/.test(m) ? cordonDe(matiere(m)) : m);
/** Cordon de soudure, points en mm ; s : côté du cordon (le bourrelet déborde d'un quart). */
export const cord = (pts, s = 7, mat = 'red', closed = false) => S.weld(pts.map(P3), s * k * 1.25, bourrelet(mat), { closed });
export const cordR = (axis, R, pos, s = 7, mat = 'red') => S.weldRing(R * k, s * k * 1.25, bourrelet(mat), { axis, pos: P3(pos) });

/** Pose un objet : position en mm, rotation en degrés. */
export function ps(obj, [x, y, z] = [0, 0, 0], rot) {
  S.at(obj, [x * k, y * k, z * k], rot ? rot.map((a) => (a * Math.PI) / 180) : null);
  return obj;
}
/** Groupe posé. */
export const gr = (objs, pos, rot) => ps(S.group([objs].flat(Infinity)), pos, rot);
/** Copie symétrique par rapport au plan z = 0 (géométrie retournée, normales justes). */
export function mz(obj) {
  const m = souder(obj);
  for (const c of m.children) {
    const g = c.geometry = c.geometry.clone();
    for (const n of ['position', 'normal']) {
      const a = g.attributes[n].array;
      for (let i = 0; i < a.length; i += 9) {
        for (let j = 0; j < 9; j += 3) a[i + j + 2] *= -1;
        for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; }
      }
    }
  }
  return m;
}

/** Pièce mécanosoudée : fusionne tout par matière (un maillage par matière). */
export function souder(...objs) {
  const g = S.group(objs.flat(Infinity).filter(Boolean));
  g.updateMatrixWorld(true);
  const par = new Map();
  g.traverse((o) => { if (o.isMesh) { if (!par.has(o.material)) par.set(o.material, []); par.get(o.material).push(o); } });
  const out = new THREE.Group();
  for (const [mat, ms] of par) {
    const geos = ms.map((o) => { const c = new THREE.Mesh(o.geometry); c.matrixAutoUpdate = false; c.matrix.copy(o.matrixWorld); c.matrixWorldNeedsUpdate = true; return c; });
    const m = S.merged(geos, 'steel');
    m.material = mat;
    out.add(m);
  }
  return out;
}

// ------------------------------------------------------------------ pièces répétées (géométrie partagée)
const cache = new Map();
/** Même géométrie pour tous les exemplaires. */
export function memo(cle, fab) {
  const q = S.setQuality(1); S.setQuality(q); if (q < 1) cle += `@${q}`; // vue d'ensemble : facettes allégées, cache à part
  if (!cache.has(cle)) {
    const g = souder(fab());
    g.traverse((o) => { if (o.isMesh) o.userData.hautUsure = 0.8; }); // géométrie partagée : hauteur d'usure moyenne
    cache.set(cle, g);
  }
  return cache.get(cle).clone();
}
const ROT = { y: null, '-y': [180, 0, 0], x: [0, 0, -90], '-x': [0, 0, 90], z: [90, 0, 0], '-z': [-90, 0, 0] };
const orienter = (o, axis, pos) => gr([o], pos, ROT[axis]);

/** Boulon à tête hexagonale : tête vers +axe, dessous de tête en pos. d en pouces, L en pouces. */
export const vis = (d, L, axis = 'y', pos = [0, 0, 0], mat = 'blackOxide') => orienter(memo(`vis${d}_${L}_${mat}`, () => S.bolt(d * po * k, L * po * k, mat)), axis, pos);
export const visCHC = (d, L, axis = 'y', pos = [0, 0, 0], mat = 'blackOxide') => orienter(memo(`chc${d}_${L}_${mat}`, () => {
  const D = d * po;
  return [S.lathe([[0, -L * po], [D / 2, -L * po], [D / 2, 0], [D * 0.75, 0], [D * 0.75, D * 0.9], [D * 0.68, D], [D * 0.42, D], [D * 0.36, D * 0.45], [0, D * 0.45]].map(([r, y]) => [r * k, y * k]), mat, { seg: 16 })];
}), axis, pos);
export const rond = (d, axis = 'y', pos = [0, 0, 0], mat = 'zinc') => orienter(memo(`rond${d}_${mat}`, () => S.ring(d * po * 1.02 * k, d * po * 0.54 * k, d * po * 0.17 * k, mat, { seg: 20, pos: [0, d * po * 0.085 * k, 0] })), axis, pos);
/** Rondelle fendue (frein). */
export const frein = (d, axis = 'y', pos = [0, 0, 0], mat = 'blackOxide') => orienter(memo(`frein${d}_${mat}`, () => {
  const D = d * po, R = D * 0.86, r = D * 0.53, t = D * 0.24;
  const pts = [...arc(0, 0, R, 6, 354, 18), ...arc(0, 0, r, 354, 6, 18)];
  return tXZ(pts, 0, t, mat);
}), axis, pos);
export const ecr = (d, axis = 'y', pos = [0, 0, 0], mat = 'blackOxide') => orienter(memo(`ecr${d}_${mat}`, () => S.nut(d * po * 1.5 * k, d * po * 0.87 * k, mat, { pos: [0, d * po * 0.435 * k, 0] })), axis, pos);
/** Écrou frein (bague nylon). */
export const ecrFrein = (d, axis = 'y', pos = [0, 0, 0], mat = 'zinc') => orienter(memo(`ecrF${d}_${mat}`, () => {
  const D = d * po;
  return [S.nut(D * 1.5 * k, D * 0.75 * k, mat, { pos: [0, D * 0.375 * k, 0] }), S.lathe([[D * 0.45, D * 0.75], [D * 0.68, D * 0.75], [D * 0.6, D], [D * 0.45, D]].map(([r, y]) => [r * k, y * k]), mat, { seg: 18 })];
}), axis, pos);
/** Écrou à embase. */
export const ecrEmbase = (d, axis = 'y', pos = [0, 0, 0], mat = 'zinc') => orienter(memo(`ecrE${d}_${mat}`, () => {
  const D = d * po;
  return [S.lathe([[D * 0.52, 0], [D * 1.35, 0], [D * 1.35, D * 0.18], [D * 0.85, D * 0.4], [D * 0.52, D * 0.4]].map(([r, y]) => [r * k, y * k]), mat, { seg: 24 }), S.nut(D * 1.6 * k, D * 1.0 * k, mat, { pos: [0, D * 0.85 * k, 0] })];
}), axis, pos);
/** Goupille bêta (R) : brin droit le long de −Y au travers de l'axe, boucle en haut, brin ondulé côté +X. d = diamètre de l'axe (po). */
export const beta = (d, axis = 'y', pos = [0, 0, 0], tour = 0) => orienter(gr([memo(`beta${d}`, () => {
  const D = d * po, f = D * 0.09, h = D * 0.5 + f;
  const pts = [[0, -D * 1.75], [0, -D * 0.6], [0, D * 0.6], [0.05 * D, D * 1.25], [-D * 0.3, D * 1.7], [-D * 0.1, D * 2.35], [D * 0.5, D * 2.45], [D * 0.85, D * 1.95], [D * 0.62, D * 1.35], [h * 0.75, D * 0.85], [h * 1.05, D * 0.2], [h * 1.05, -D * 0.2], [h * 0.6, -D * 0.72], [h * 0.85, -D * 1.15], [D * 0.95, -D * 1.6]];
  return S.tube(pts.map(([x, y]) => [x * k, y * k, 0]), f * k, 'steel', { seg: 70, radial: 7 });
})], [0, 0, 0], [0, tour, 0]), axis, pos);
/** Maillon de chaîne (fil f, longueur hors tout L), allongé selon Y. */
export const maillon = (f = 4.8, L = 32, mat = 'zinc') => memo(`maillon${f}_${L}_${mat}`, () => {
  const w = f * 1.75, h = L / 2 - f / 2 - w;
  const pts = [...arc(0, h, w, 0, 180, 6), ...arc(0, -h, w, 180, 360, 6)];
  return S.tube(pts.map(([x, y]) => [x * k, y * k, 0]), (f / 2) * k, mat, { seg: 30, closed: true, radial: 6 });
});
/** Chaîne de n maillons pendue entre deux points (mm) : chaînette ; un bout peut pendre libre (b = null). */
export function chaine(a, b, n, { f = 4.8, L = 32, mat = 'zinc' } = {}) {
  const pas = L - 2 * f, out = [];
  let pts;
  if (!b) pts = Array.from({ length: n + 1 }, (_, i) => [a[0], a[1] - i * pas, a[2]]);
  else {
    // Corde pesante : on cherche la flèche qui donne la longueur voulue.
    const len = n * pas, A = new THREE.Vector3(...a), B = new THREE.Vector3(...b);
    let lo = 0, hi = len;
    const pt = (t, s) => { const p = A.clone().lerp(B, t); p.y -= 4 * s * t * (1 - t); return p; };
    const lg = (s) => { let l = 0, p = pt(0, s); for (let i = 1; i <= 24; i++) { const q = pt(i / 24, s); l += q.distanceTo(p); p = q; } return l; };
    for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (lg(m) < len) lo = m; else hi = m; }
    const c = new THREE.CatmullRomCurve3(Array.from({ length: 25 }, (_, i) => pt(i / 24, lo)));
    pts = c.getSpacedPoints(n).map((p) => p.toArray());
  }
  for (let i = 0; i < n; i++) {
    const A = new THREE.Vector3(...pts[i]), B = new THREE.Vector3(...pts[i + 1]);
    const m = maillon(f, L, mat);
    m.position.copy(A).add(B).multiplyScalar(0.5 * k);
    const d = B.sub(A).normalize();
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), i % 2 ? Math.PI / 2 : 0));
    out.push(m);
  }
  return out;
}
/** Boulon à œil 5/8 (UM-020-656B) : œil à l'origine (axe Z), tige vers +Y. */
export const oeil = (pos, h = 95) => gr([memo(`oeil${h}`, () => {
  const D = 0.625 * po;
  return [tu('z', D * 1.05, D * 0.53, -D * 0.55, D * 0.55, 0, 0, 'blackOxide', 24), S.lathe([[0, D * 0.8 * k], ...[...S.thread(D / 2 * k, D * 1.4 * k, h * k, { pitch: 0.0023, maxTurns: 20 })], [0, h * k]], 'blackOxide', { seg: 14 })];
})], pos);
/** Graisseur droit. */
export const zerk = (axis = 'y', pos = [0, 0, 0], s = 1) => orienter(memo(`zerk${s}`, () => [
  S.nut(9 * s * k, 5 * s * k, 'brass', { pos: [0, 2.5 * s * k, 0] }),
  S.lathe([[0, 5], [3, 5], [2.4, 8], [3.2, 10], [2.2, 12.5], [0, 12.8]].map(([r, y]) => [r * s * k, y * s * k]), 'brass', { seg: 12 })]), axis, pos);

// ------------------------------------------------------------------ hydraulique
/** Raccord droit JIC mâle × mâle (tiret : 16es de pouce), partie vissée vers −axe, cône vers +axe ; hauteur visible h. */
export const jic = (t, axis = 'y', pos = [0, 0, 0], mat = 'zinc') => orienter(memo(`jic${t}_${mat}`, () => {
  const d = (t / 16) * po, D = d + 7;
  const F = S.thread(D / 2 * k, (D * 0.62) * k, (D * 1.15) * k, { pitch: 0.0016, maxTurns: 6 });
  return [S.nut(D * 1.25 * k, D * 0.5 * k, mat, { pos: [0, D * 0.33 * k, 0] }),
    S.lathe([[0, 0], [D * 0.62 * k, 0], [D * 0.62 * k, D * 0.08 * k], [D * 0.42 * k, D * 0.1 * k], [D * 0.42 * k, D * 0.6 * k], ...F, [D * 0.33 * k, D * 1.4 * k], [0, D * 1.4 * k]], mat, { seg: 18 })];
}), axis, pos);
/** Hauteur d'un raccord droit (mm) : là où l'écrou du boyau prend. */
export const hJic = (t) => ((t / 16) * po + 7) * 0.62;
/** Coude 90° : queue filetée le long de +axe (vers la pièce : −axe), sortie dans la direction donnée par tour (degrés autour de l'axe). */
export function coude(t, axis = 'y', pos = [0, 0, 0], tour = 0, mat = 'zinc') {
  const o = memo(`coude${t}_${mat}`, () => {
    const d = (t / 16) * po, D = d + 7, H = D * 1.05;
    const pts = [[0, D * 0.4, 0], [0, H * 0.75, 0], [D * 0.09, H * 0.96, 0], [D * 0.35, H * 1.05, 0], [D * 0.7, H * 1.05, 0]];
    const F = S.thread(D / 2 * k, D * 0.9 * k, D * 1.42 * k, { pitch: 0.0016, maxTurns: 6 });
    const bout = S.lathe([[0, 0.6 * D * k], [D * 0.58 * k, 0.6 * D * k], [D * 0.58 * k, 0.78 * D * k], [D * 0.42 * k, 0.8 * D * k], ...F, [D * 0.33 * k, D * 1.65 * k], [0, D * 1.65 * k]], mat, { seg: 18 });
    return [S.nut(D * 1.2 * k, D * 0.42 * k, mat, { pos: [0, D * 0.25 * k, 0] }), S.tube(pts.map(P3), D * 0.44 * k, mat, { seg: 14, radial: 12, ends: 'none' }), S.box(D * 0.95 * k, D * 0.95 * k, D * 0.9 * k, mat, { r: D * 0.2 * k, pos: [0, H * 1.0 * k, 0] }), gr([bout], [0, H * 1.05, 0], [0, 0, -90])];
  });
  const g = orienter(gr([o], [0, 0, 0], [0, tour, 0]), axis, pos); g.userData.tour = tour;
  return g;
}
/** Point de départ (mm) d'un boyau sur un coude, repère du coude : [avance, hauteur]. */
export const boutCoude = (t) => { const D = (t / 16) * po + 7; return [D * 1.0, D * 1.1]; };
/** Bouchon femelle JIC vissé sur un raccord mâle auquel le manuel ne donne pas de boyau. q : { p (mm), d }, là où prendrait l'écrou. */
export function capuchon(t, q, mat = 'zinc') {
  const D = (t / 16) * po + 7, o = memo(`capuchon${t}_${mat}`, () => [S.nut(D * 1.25 * k, D * 0.62 * k, mat, { pos: [0, D * 0.25 * k, 0] }), S.lathe([[0, D * 0.5 * k], [D * 0.56 * k, D * 0.5 * k], [D * 0.52 * k, D * 0.72 * k], [D * 0.42 * k, D * 0.8 * k], [0, D * 0.8 * k]], mat, { seg: 18 })]);
  const g = new THREE.Group(); g.add(o); g.position.set(...q.p.map((v) => v * k)); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...q.d).normalize());
  return g;
}
/** Prise (mm, repère de l'assemblage) d'un coude posé par coude(). */
export const priseCoude = (o, t) => { const q = boutCoude(t), a = ((o.userData.tour || 0) * Math.PI) / 180; return prise(o, [q[0] * Math.cos(a), q[1], -q[0] * Math.sin(a)], [Math.cos(a), 0, -Math.sin(a)]); };
/** Coude dont la sortie regarde vers dir (l'angle autour de l'axe est calculé). */
export function coudeVers(t, axis, pos, dir, mat = 'zinc') {
  const o = coude(t, axis, pos, 0, mat), a = new THREE.Vector3(0, 1, 0).applyQuaternion(o.quaternion), d0 = new THREE.Vector3(1, 0, 0).applyQuaternion(o.quaternion);
  const d = new THREE.Vector3(...dir).projectOnPlane(a).normalize(), an = Math.atan2(new THREE.Vector3().crossVectors(d0, d).dot(a), d0.dot(d));
  o.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(a, an));
  o.userData.ports = [prise(o, [boutCoude(t)[0], boutCoude(t)[1], 0], [1, 0, 0])];
  return o;
}
/** Point (mm, repère de l'assemblage) et direction d'un orifice donné dans le repère de l'objet posé. */
export const prise = (o, p, d) => { o.updateMatrix(); return { p: new THREE.Vector3(...p).multiplyScalar(k).applyMatrix4(o.matrix).divideScalar(k).toArray(), d: new THREE.Vector3(...d).applyQuaternion(o.quaternion).toArray() }; };
/** Orifices d'un té posé : [+X, −X, +Y] de son repère. */
export const prisesTe = (o, t) => { const h = ((t / 16) * po + 7) * 1.12; return [prise(o, [h, 0, 0], [1, 0, 0]), prise(o, [-h, 0, 0], [-1, 0, 0]), prise(o, [0, h, 0], [0, 1, 0])]; };
/** Boyau d'un orifice à l'autre : part et arrive dans l'axe des raccords, passe par les points donnés (mm). */
export const lien = (A, B, via, r, material, endMaterial, e = 30) => { const av = (o, n) => o.p.map((c, i) => c + o.d[i] * n); return boyau([A.p, av(A, e), ...via, av(B, e), B.p], r, material, endMaterial); };
/** Nomme l'orifice d'un raccord (t : tiret ; droit ou coudé) pour que la vue d'ensemble y branche un boyau. */
export function marquer(o, nom, t, estCoude = true) { const q = boutCoude(t), a = ((o.userData.tour || 0) * Math.PI) / 180; o.userData.prise = estCoude ? { nom, p: [q[0] * Math.cos(a) * k, q[1] * k, -q[0] * Math.sin(a) * k], d: [Math.cos(a), 0, -Math.sin(a)] } : { nom, p: [0, hJic(t) * k, 0], d: [0, 1, 0] }; return o; }
/** Té tournant : corps cube, trois sorties (±X et +Y). */
export function te(t, pos = [0, 0, 0], rot, mat = 'brass') {
  return gr([memo(`te${t}_${mat}`, () => {
    const d = (t / 16) * po, D = d + 7;
    const br = (rot2) => gr([S.lathe([[0, 0], [D * 0.42 * k, 0], [D * 0.42 * k, 0.75 * D * k], [D * 0.62 * k, 0.75 * D * k], [D * 0.62 * k, 1.1 * D * k], [D * 0.5 * k, 1.1 * D * k], [D * 0.5 * k, 1.5 * D * k], [0, 1.5 * D * k]], mat, { seg: 14 })], [0, 0, 0], rot2);
    return [S.box(D * 0.92 * k, D * 0.92 * k, D * 0.92 * k, mat, { r: D * 0.16 * k }), br([0, 0, 0]), br([0, 0, 90]), br([0, 0, -90])];
  })], pos, rot);
}
/** Boyau (points en mm). r = rayon extérieur en mm. */
export const boyau = (pts, r, material = 'hose', endMaterial = 'zinc') => S.hose(pts.map(P3), r * k, { material, endMaterial });

/**
 * Corde pesante : boyau posé par simulation (chaînons de longueur fixe, raideur de courbure, gravité, sol, boîtes à
 * contourner). pts = tracé de départ (m) ; d0, d1 = directions de sortie des raccords ; mou = excédent de longueur.
 */
export function poser(pts, r, { d0, d1, sol = true, boites = [], mou = 1.0, tours = 480, pas = 0.055, raide = 0.35, courbe = 9.5 } = {}) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const L0 = c.getLength(), n = Math.max(12, Math.round((L0 * mou) / pas)), seg = (L0 * mou) / n;
  const p = c.getSpacedPoints(n), q = p.map((v) => v.clone());
  const fixe = new Set([0, n]);
  const tenir = (i0, dir, s) => { if (!dir) return; const d = new THREE.Vector3(...dir).normalize(); for (let j = 1; j <= 2; j++) { p[i0 + s * j].copy(p[i0]).addScaledVector(d, seg * j); fixe.add(i0 + s * j); } };
  tenir(0, d0, 1); tenir(n, d1, -1);
  // Point repoussé hors des obstacles par la face la plus proche.
  const sortir = (o0) => {
    for (const b of boites) {
      // Boîte droite [x0, x1, y0, y1, z0, z1], ou { b, c: [x, y], a } : tournée de a (rad) autour d'un axe Z.
      const [x0, x1, y0, y1, z0, z1] = b.b || b, o = o0;
      if (b.b) { const X = o.x - b.c[0], Y = o.y - b.c[1], C = Math.cos(b.a), Q = Math.sin(b.a); o.x = b.c[0] + X * C + Y * Q; o.y = b.c[1] - X * Q + Y * C; }
      if (o.x > x0 - r && o.x < x1 + r && o.y > y0 - r && o.y < y1 + r && o.z > z0 - r && o.z < z1 + r) {
        const f = [[o.x - x0 + r, 'x', x0 - r], [x1 + r - o.x, 'x', x1 + r], [o.y - y0 + r, 'y', y0 - r], [y1 + r - o.y, 'y', y1 + r], [o.z - z0 + r, 'z', z0 - r], [z1 + r - o.z, 'z', z1 + r]].filter((u) => !(sol && u[1] === 'y' && u[2] < r));
        f.sort((a, b) => a[0] - b[0]);
        o[f[0][1]] = f[0][2];
      }
      if (b.b) { const X = o.x - b.c[0], Y = o.y - b.c[1], C = Math.cos(b.a), Q = Math.sin(b.a); o.x = b.c[0] + X * C - Y * Q; o.y = b.c[1] + X * Q + Y * C; }
    }
  };
  const v = new THREE.Vector3(), m = new THREE.Vector3();
  for (let t = 0; t < tours; t++) {
    for (let i = 0; i <= n; i++) {
      if (fixe.has(i)) { q[i].copy(p[i]); continue; }
      v.copy(p[i]).sub(q[i]).multiplyScalar(0.93);
      q[i].copy(p[i]);
      if (sol && p[i].y <= r + 0.0015) { v.x *= 0.35; v.z *= 0.35; }
      p[i].add(v); p[i].y -= 0.0016;
    }
    for (let it = 0; it < 5; it++) {
      for (let i = 0; i < n; i++) {
        v.copy(p[i + 1]).sub(p[i]);
        const d = v.length() || 1e-6, e = (d - seg) / d, a = fixe.has(i), b = fixe.has(i + 1);
        if (a && b) continue;
        const w = a || b ? 1 : 0.5;
        if (!a) p[i].addScaledVector(v, e * w);
        if (!b) p[i + 1].addScaledVector(v, -e * w);
      }
      // Raideur : chaque nœud tiré vers le milieu de ses voisins.
      for (let i = 1; i < n; i++) if (!fixe.has(i)) { m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5).sub(p[i]); p[i].addScaledVector(m, raide); }
      // Rayon de courbure minimal : deux nœuds voisins d'un même arc ne se rapprochent pas en deçà de la corde.
      for (const e of [2, 4, 6]) { const c0 = 2 * courbe * r * Math.sin((e * seg) / (2 * courbe * r)); if (e * seg < 2.6 * courbe * r) for (let i = 0; i + e <= n; i++) {
        v.copy(p[i + e]).sub(p[i]); const d = v.length() || 1e-6; if (d >= c0) continue;
        const a = fixe.has(i), b = fixe.has(i + e); if (a && b) continue; const w = ((d - c0) / d) * (a || b ? 1 : 0.5);
        if (!a) p[i].addScaledVector(v, w); if (!b) p[i + e].addScaledVector(v, -w);
      } }
      for (let i = 0; i <= n; i++) {
        if (fixe.has(i)) continue;
        if (sol && p[i].y < r) p[i].y = r;
        sortir(p[i]);
      }
    }
  }
  // Derniers plis de la simulation effacés, sans quitter le sol ni les raccords.
  for (let t = 0; t < 14; t++) for (let i = 4; i < n - 3; i++) if (!fixe.has(i) && (t < 5 || (i > 8 && i < n - 8))) { const y = p[i].y; m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5); p[i].lerp(m, 0.6); if (sol && p[i].y < Math.max(r, Math.min(y, r + 0.002))) p[i].y = r; sortir(p[i]); }
  return p.map((o) => o.toArray());
}

// ------------------------------------------------------------------ divers
/** Lettres « UM » du logo découpées dans les tôles : polygones (trous), h = hauteur, penchées. */
export function logoUM(x, y, h, dir = 1) {
  const s = h, t = 0.22, inc = 0.28;
  const U = [[0, 1], [t, 1], [t, 0.32], [0.32, t], [0.6, t], [0.7, 0.32], [0.7, 1], [0.7 + t, 1], [0.7 + t, 0.2], [0.76, 0], [0.16, 0], [0, 0.2]];
  const M = [[1.1, 0], [1.1, 1], [1.36, 1], [1.62, 0.55], [1.88, 1], [2.14, 1], [2.14, 0], [1.92, 0], [1.92, 0.62], [1.62, 0.16], [1.32, 0.62], [1.32, 0]];
  return [U, M].map((L) => L.map(([a, b]) => [x + dir * (a + b * inc) * s, y + b * s]));
}
/** Poignée en étrier (rond de 16) : deux pattes de longueur p, écart e, le long de X, sortant vers +Y. */
export const poignee = (e, p, r = 8, mat = 'red') => S.tube([[-e / 2, 0, 0], [-e / 2, p - r * 1.6, 0], [-e / 2 + r * 0.8, p - r * 0.35, 0], [-e / 2 + r * 2.4, p, 0], [e / 2 - r * 2.4, p, 0], [e / 2 - r * 0.8, p - r * 0.35, 0], [e / 2, p - r * 1.6, 0], [e / 2, 0, 0]].map(P3), r * k, mat, { seg: 60, radial: 12, tension: 0.35 });

/** Chaîne à rouleaux autour de deux pignons, plan XY (mm), centrée en z. Retourne les pièces à souder. */
export function chaineRouleaux([x0, y0], r0, [x1, y1], r1, pas, z, { w = pas * 0.62, h = pas * 0.42, mat = 'gunmetal' } = {}) {
  const D = Math.hypot(x1 - x0, y1 - y0), th = Math.atan2(y1 - y0, x1 - x0), al = Math.acos((r0 - r1) / D), pt = [];
  const aj = (cx, cyy, r, a0, a1) => { const n = Math.max(3, Math.round(Math.abs(a1 - a0) * r / (pas * 0.2))); for (let i = 0; i <= n; i++) { const a = a0 + ((a1 - a0) * i) / n; pt.push(new THREE.Vector2(cx + r * Math.cos(a), cyy + r * Math.sin(a))); } };
  aj(x0, y0, r0, th + al, th + 2 * Math.PI - al); aj(x1, y1, r1, th - al, th + al); pt.push(pt[0].clone());
  let L = 0; for (let i = 1; i < pt.length; i++) L += pt[i].distanceTo(pt[i - 1]);
  const n = Math.round(L / pas / 2) * 2, p = L / n, pos = [];
  let s = 0, c = 0;
  for (let i = 1; i < pt.length; i++) { const l = pt[i].distanceTo(pt[i - 1]); while (c <= s + l + 1e-6 && pos.length < n) { pos.push(pt[i - 1].clone().lerp(pt[i], (c - s) / (l || 1))); c += p; } s += l; }
  const out = [], t = pas * 0.1;
  pos.forEach((a, i) => {
    const b = pos[(i + 1) % n], m = a.clone().add(b).multiplyScalar(0.5), an = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI, e = w / 2 + (i % 2 ? t * 1.2 : 0);
    for (const sz of [-1, 1]) out.push(gr([memo(`plaq${pas}_${mat}`, () => tXY([...arc(pas / 2, 0, h, -70, 70, 3), ...arc(-pas / 2, 0, h, 110, 250, 3)], -t / 2, t / 2, mat))], [m.x, m.y, z + sz * (e + t / 2)], [0, 0, an]));
    out.push(cy('z', pas * 0.31, z - w / 2, z + w / 2, a.x, a.y, 'steel', 8), cy('z', pas * 0.18, z - w / 2 - t * 2.4, z + w / 2 + t * 2.4, a.x, a.y, 'steel', 6));
  });
  return out;
}
