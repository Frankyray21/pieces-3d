// Clé à molette de 12 po : forme des trois pièces (corps, mâchoire mobile, molette), en millimètres.
//
// Cotes de la fiche (page P001) : 304,8 mm hors tout, tête de 67,7 mm, 16,4 mm d'épais, molette de 17,9 mm, faces des
// mâchoires à 22,5° du manche, 25,3 mm d'ouverture montrée, manche de 24 à 32 mm. Le reste est supposé (RELEVE.md).
//
// Plan de la clé : u le long du manche (0 au bout du trou, 304,8 au bec), v en travers (mâchoire mobile du côté +).
// Repère de la tête : p le long des faces des mâchoires, vers le bec ; q dans le sens de l'ouverture. q = 0 : face fixe,
// p = 0 : fond de la bouche, sur lequel la mâchoire mobile coulisse.
// Repère 3D : X = −v, Y = épaisseur, Z = L/2 − u (tête vers −Z).
import * as THREE from 'three';
import { axe, boite, contour, croiser, distance, lisse, mailler, oter, unir, volume } from '../_molette/solide.js';

const { abs, hypot, max, min, sin, cos, PI } = Math;
export const L = 304.8, LARGEUR = 67.7, EPAIS = 16.4, D_MOLETTE = 17.9, ANGLE = (22.5 * PI) / 180, OUVERTURE = 25.3;
const ct = cos(ANGLE), st = sin(ANGLE), UM = 264.4, VM = -4.7; // fond de la bouche, au pied de la face fixe

/** Repère de la tête → plan de la clé, et retour. */
export const versUV = (p, q) => [UM + p * ct - q * st, VM + p * st + q * ct];
export const versPQ = (u, v) => [(u - UM) * ct + (v - VM) * st, -(u - UM) * st + (v - VM) * ct];
/** Sens de l'ouverture de la mâchoire mobile dans le repère 3D. */
export const OUVRE = new THREE.Vector3(-ct, 0, st);

// Mécanisme (supposé) : crémaillère ronde sous le fond de la bouche, molette parallèle, logée dans une fenêtre du corps.
export const PAS = 5.2;                               // pas du filet de la molette et des dents
const CREM = { p: -8.6, r: 5.4, jeu: 0.3, col: 3.1 }; // axe et rayon de la crémaillère, demi-épaisseur du col
export const VIS = { p: -20.4, q: 16.5, l: 16.4 };    // axe et milieu de la molette, sa longueur
const FENETRE = { p0: -30.6, p1: -10, q: 8.8 };

// ------------------------------------------------------------------ corps
const t = (p, q, r) => [...versUV(p, q), r];
export const CORPS = contour([
  t(0, 0, 1.6),                                       // fond de la bouche
  t(39.6, 0, 1.6), t(40.7, -8.5, 6),                  // bec de la mâchoire fixe
  t(29, -23.2, 36), t(-5, -34.35, 44),                 // dos, d'une seule courbe jusqu'au col
  [213, -13.2, 60], [176, -11.9, 200],
  [0, -15.9, 15.7], [0, 15.9, 15.7],                  // bout du manche
  [176, 11.9, 200], [209, 12.8, 45],
  t(-18.5, 38.6, 10), t(-14, 44.1, 6), t(0, 42.4, 2.2),  // épaule, où sort la crémaillère
]);
const NERF = 4.6;                                     // largeur de la nervure autour de la cuvette
const flanc = (u) => 15.9 - (4 * u) / 176 - NERF;              // paroi de la cuvette : droite d'un bout à l'autre
export const CUVETTE = contour([
  [35, -flanc(35), 5], [35, flanc(35), 5], [194, flanc(194), 5.5], [194, -flanc(194), 5.5],
]);
const TROU = contour([0, 1, 2, 3, 4, 5].map((k) => { const a = (k * PI) / 3, r = 8.9 / cos(PI / 6); return [15.9 + r * cos(a), r * sin(a), 2.6]; }));
export const AME = 2.4;                               // demi-épaisseur au fond de la cuvette

/** Demi-épaisseur du corps le long du manche : 10,6 mm au manche, 16,4 mm à la tête, bec aminci. */
const demi = (u, p) => 5.3 + (EPAIS / 2 - 5.3) * lisse(184, 236, u) - 1.9 * lisse(6, 42, p);

const rayon = (u) => 1.7 - 0.6 * lisse(232, 262, u);         // arrondi des arêtes : plus vif aux mâchoires

export function corps() {
  const dc = distance(CORPS), dr = distance(CUVETTE), dt = distance(TROU);
  const f = (x, y, z) => {
    const u = L / 2 - z, v = -x, a = abs(y), [p, q] = versPQ(u, v);
    let d = croiser(dc(u, v), a - demi(u, p), rayon(u));
    if (d > 6) return d;
    if (u < 40) d = oter(d, dt(u, v), 1.1);
    if (u > 28 && u < 204) d = oter(d, croiser(dr(u, v), AME - a, 1.1), 0.8);   // cuvette : fond raccordé, bord cassé
    if (u > 205) {
      const jq = -21 - q;                                                       // perçage borgne depuis l'épaule
      d = oter(d, max(hypot(p - CREM.p, y) - CREM.r - CREM.jeu, jq), 0.7);
      d = oter(d, max(a - CREM.col - CREM.jeu, abs(p + 5) - 7, jq), 0.6);    // fente où passe le col
      d = oter(d, boite(p - (FENETRE.p0 + FENETRE.p1) / 2, q - VIS.q, (FENETRE.p1 - FENETRE.p0) / 2, FENETRE.q, 2.2), 0.8);
    }
    return d;
  };
  const uv = (d) => (x, z) => d(L / 2 - z, -x), h = (x, z) => { const u = L / 2 - z; return demi(u, versPQ(u, -x)[0]); };
  const fen = (x, z) => { const [p, q] = versPQ(L / 2 - z, -x); return -boite(p - (FENETRE.p0 + FENETRE.p1) / 2, q - VIS.q, (FENETRE.p1 - FENETRE.p0) / 2, FENETRE.q, 2.2); };
  const neg = (d) => (x, z) => -d(x, z);
  const aretes = [
    { d: uv(dc), h, r: (x, z) => rayon(L / 2 - z) }, { d: neg(uv(dt)), h, r: 1.1 }, { d: fen, h, r: 0.8 },
    { d: neg(uv(dr)), h, r: 0.8 }, { d: uv(dr), h: () => AME, r: 1.1, creux: true },
  ];
  // Fond de la cuvette brut de forge, plus terne que les faces polies.
  // La crasse tient au pied de la nervure et dans la fenêtre de la molette.
  const teinte = (x, y, z) => { const u = L / 2 - z, r = dr(u, -x), a = abs(y); return (1 - (0.2 + 0.3 * lisse(-3.2, -0.9, r)) * lisse(-0.2, -1.2, r) * (a < AME + 0.9 ? 1 : 0)) * (u > 205 && fen(x, z) > 0.2 && a < demi(u, versPQ(u, -x)[0]) - 0.8 ? 0.5 : 1); };
  // Grille couchée le long du manche : ses lignes suivent la nervure et les flancs, qui se resserrent vers la tête. Une paroi
  // reste ainsi dans la même rangée de mailles d'un bout à l'autre, et son reflet file droit. La tête garde une grille droite.
  const ecart = (z) => (flanc(min(max(L / 2 - z, 0), 194)) - flanc(88)) * lisse(-L / 2 + 78, -L / 2 + 106, z), pince = (x) => lisse(0, 6.5, abs(x)) * Math.sign(x), couche = (x, z) => x + ecart(z) * pince(x);
  const X = axe([[-42, 0.95], [-15.2, 0.62], [-7.2, 0.95], [7.2, 0.62], [15.2, 0.95], [40, 1]]), Y = axe([[-10, 0.94], [10, 1]]);
  const Z = axe([[-L / 2 - 1.5, 0.9], [-70, 1], [-50, 0.95], [-32, 5], [104, 2], [111, 0.95], [L / 2 + 1.5, 1]]);
  const par = (g) => (typeof g === 'function' ? (x, z) => g(couche(x, z), z) : g);
  const geo = mailler((x, y, z) => f(couche(x, z), y, z), X, Y, Z, { ombre: 0.62, brute: f, couche, aretes: aretes.map((a) => ({ ...a, d: par(a.d), h: par(a.h), r: par(a.r) })), teinte: (x, y, z) => teinte(couche(x, z), y, z) });
  const P = geo.attributes.position, N = geo.attributes.normal, n = new THREE.Vector3(), e = 0.01;
  for (let i = 0; i < P.count; i++) {
    const x = P.getX(i) * 1000, z = P.getZ(i) * 1000, dx = (couche(x + e, z) - couche(x - e, z)) / (2 * e), dz = (couche(x, z + e) - couche(x, z - e)) / (2 * e), nx = N.getX(i) / dx;
    n.set(nx, N.getY(i), N.getZ(i) - nx * dz).normalize(); P.setX(i, couche(x, z) / 1000); N.setXYZ(i, n.x, n.y, n.z);
  }
  geo.userData.cm3 = volume(geo);
  return geo;
}

// ------------------------------------------------------------------ mâchoire mobile (repère de la tête, face en q = 0)
export const MOBILE = contour([
  [0.12, 0, 0.9], [0.12, 23, 3], [4, 24.6, 6], [21, 18.6, 30], [38.6, 8.2, 5], [39.4, 0, 1.6],
]);
/** Fond des dents de la crémaillère : q = k × PAS. */
export function machoire() {
  const dm = distance(MOBILE), r = CREM.r;
  const f = (q, y, p) => {
    const a = abs(y), corps = croiser(dm(p, q), a - (EPAIS / 2 - 1.9 * lisse(6, 42, p)), 1.0);
    // Crémaillère : barre ronde, bouts chanfreinés, dents taillées dessous.
    let c = croiser(hypot(p - CREM.p, y) - r, abs(q - 2.5) - 22.5, 1);
    const e = abs(q / PAS - Math.round(q / PAS)) * PAS;                           // écart au creux le plus proche
    c = oter(c, max(e * 0.95 + (p - (CREM.p - r + 2.5)) * 0.31 - 0.75, p - (CREM.p - r + 2.5)), 0.25);
    const col = croiser(max(a - CREM.col, max(p - 1.5, CREM.p - p)), abs(q - 2.5) - 22, 1);
    return unir(unir(c, col, 0.6), corps, 0.8);
  };
  const aretes = [{ d: (q, p) => dm(p, q), h: (q, p) => EPAIS / 2 - 1.9 * lisse(6, 42, p), r: 1 }];
  const geo = mailler(f, axe([[-21, 0.62], [29.5, 1]]), axe([[-10, 0.87], [10, 1]]), axe([[-15.2, 0.6], [1, 0.95], [40.6, 1]]), { aretes });
  // (q, y, p) → repère 3D de la clé, tête en place, mâchoires fermées.
  const m = new THREE.Matrix4().makeBasis(new THREE.Vector3(-ct, 0, st), new THREE.Vector3(0, 1, 0), new THREE.Vector3(-st, 0, -ct));
  const [u, v] = versUV(0, 0);
  m.setPosition(-v / 1000, 0, (L / 2 - u) / 1000);
  return geo.applyMatrix4(m);
}

// ------------------------------------------------------------------ molette : filet en hélice, axe le long de Z
export function molette() {
  const R = D_MOLETTE / 2, n = 60, pos = [], nor = [], col = [], I = [];
  const m = 62, z0 = -VIS.l / 2, dz = VIS.l / m, creux = 2.5;
  const rayon = (a, z) => {
    let e = z / PAS - a / (2 * PI); e = abs(e - Math.round(e)) * PAS;              // 0 au milieu du filet
    const r = R - creux * lisse(1.0, 2.0, e);
    return min(r, R - 1.5 + (VIS.l / 2 - abs(z)) * 1.1);                         // bouts chanfreinés
  };
  for (let j = 0; j <= m; j++) for (let i = 0; i <= n; i++) {
    const a = (i / n) * 2 * PI, z = z0 + j * dz, r = rayon(a, z), h = 0.05;
    const ra = (rayon(a + h / R, z) - rayon(a - h / R, z)) / (2 * h), rz = (rayon(a, min(z + h, -z0)) - rayon(a, max(z - h, z0))) / (min(z + h, -z0) - max(z - h, z0));
    const N = new THREE.Vector3(cos(a) + sin(a) * ra, sin(a) - cos(a) * ra, -rz).normalize();
    pos.push(r * cos(a) / 1000, r * sin(a) / 1000, z / 1000); nor.push(N.x, N.y, N.z);
    const o = 1 - 0.62 * min(1, (R - r) / creux); col.push(o, o, o * 0.98);
    if (j < m && i < n) { const q = j * (n + 1) + i; I.push(q, q + 1, q + n + 2, q, q + n + 2, q + n + 1); }
  }
  for (const s of [-1, 1]) {                                                    // faces des bouts
    const o = pos.length / 3; pos.push(0, 0, (s * VIS.l) / 2000); nor.push(0, 0, s); col.push(0.8, 0.8, 0.78);
    for (let i = 0; i <= n; i++) { const a = (i / n) * 2 * PI, r = rayon(a, (s * VIS.l) / 2); pos.push(r * cos(a) / 1000, r * sin(a) / 1000, (s * VIS.l) / 2000); nor.push(0, 0, s); col.push(0.8, 0.8, 0.78); if (i < n) I.push(...(s > 0 ? [o, o + 1 + i, o + 2 + i] : [o, o + 2 + i, o + 1 + i])); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex(I); geo.userData.edgeAngle = 179;
  return geo;
}
/** Tour de la molette pour que son filet tombe dans les dents, à l'ouverture g (mm). */
export const tour = (g) => ((VIS.q - g) / PAS) * 2 * PI;
