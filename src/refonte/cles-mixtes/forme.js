// Clés mixtes 12 pans : forme d'une clé de grandeur donnée, aux cotes du tableau de la page P001 (n° 3108 à 3140), en mm.
//
// La clé est d'abord forgée à plat, puis le col de l'œil est plié à 15°. Elle est décrite par son contour vu de dessus et par
// la hauteur de ses deux faces : la peau suit le contour point par point (arrondi d'arête en anneaux parallèles, normales
// exactes), si bien qu'aucun reflet ne se brise aux cols.
// Repère : X largeur, Y épaisseur (œil relevé vers +Y), Z longueur (bout de la fourche à z = 0).
import * as THREE from 'three';
import { boite, croiser, lisse, oter } from '../_molette/solide.js';

const { abs, atan2, cos, hypot, max, min, sin, sqrt, PI } = Math;
export const IN = 25.4, INCLINAISON = (15 * PI) / 180, JEU = 1.004; // jeu des ouvertures : fiche
export const FOURCHE = (15 * PI) / 180;                            // angle de la fourche : supposé, l'angle usuel
export const CREUX = 0.11;                                         // gouttière, sur l'épaisseur du manche, par face : supposée
export const PLAT = 0.42;                                          // épaisseur du manche sur sa largeur : supposé

/** Grandeur → n° de catalogue, longueur L, fourche W × T, œil Wb × Tb (po), poids (lb) : page P001. Dernier nombre :
 * largeur du manche (mm), calculée pour que la masse (7,85 g/cm³) égale le poids publié. */
export const COTES = {
  '1/4': ['3108', 5, 0.6, 0.17, 0.42, 0.23, 0.06, 8.286], '5/16': ['3110', 5.5, 0.7, 0.18, 0.54, 0.25, 0.06, 7.158],
  '3/8': ['3112', 6, 0.79, 0.2, 0.59, 0.3, 0.08, 7.943], '7/16': ['3114', 6.5, 0.92, 0.23, 0.69, 0.33, 0.12, 9.377],
  '1/2': ['3116', 7, 1.09, 0.25, 0.76, 0.36, 0.16, 10.283], '9/16': ['3118', 7.5, 1.2, 0.28, 0.84, 0.35, 0.21, 11.627],
  '5/8': ['3120', 8.06, 1.32, 0.29, 0.93, 0.41, 0.25, 11.808], '11/16': ['3122', 8.87, 1.45, 0.31, 1.03, 0.42, 0.33, 13.124],
  '3/4': ['3124', 9.75, 1.57, 0.33, 1.09, 0.45, 0.41, 14.085], '13/16': ['3126', 10.62, 1.68, 0.35, 1.19, 0.46, 0.56, 16.442],
  '7/8': ['3128', 11.5, 1.79, 0.38, 1.31, 0.48, 0.67, 17.004], '15/16': ['3130', 12.37, 1.9, 0.41, 1.39, 0.51, 0.75, 16.892],
  '1 po': ['3132', 13.25, 2.01, 0.44, 1.5, 0.55, 0.92, 18.062], '1 1/16': ['3134', 14.12, 2.14, 0.47, 1.61, 0.58, 1.14, 19.596],
  '1 1/8': ['3136', 15.37, 2.26, 0.5, 1.69, 0.61, 1.23, 18.793], '1 1/4': ['3140', 16.75, 2.51, 0.48, 1.86, 0.7, 1.7, 22.036],
};
export const GRANDEURS = Object.keys(COTES);
export const nominale = (g) => g.replace(' po', '').split(' ').reduce((a, t) => { const [n, d] = t.split('/'); return a + (d ? n / d : +n); }, 0);

/** Repère de la fourche : a vers le fond (0 au centre de la tête), b en travers. */
export const repereFourche = (c) => { const cf = cos(FOURCHE), sf = sin(FOURCHE); return (x, z) => [(z - c.zf) * cf - x * sf, (z - c.zf) * sf + x * cf]; };
/** Tête à fourche dans le plan : disque aux becs arrondis, et l'ouverture, à fond en arc, à en retirer. */
const fourche = (c) => {
  const ab = repereFourche(c), { S, R, w } = c;
  return {
    disque: (x, z) => { const [a, b] = ab(x, z); return croiser(hypot(a, b) - R, -a - c.bec, 0.2 * S); },
    ouvrir: (d, x, z) => { const [a, b] = ab(x, z), ro = 0.6 * w, u = a - c.fond + ro; return oter(d, croiser(abs(b) - w / 2, hypot(max(u, 0), b) - ro + min(u, 0), 0.09 * S), 0.09 * S); },
  };
};
/** Col entre le manche (demi-largeur m) et une tête ronde (rayon R, centre z0, manche du côté s) : arc de rayon q tangent aux deux. */
const col = (m, R, z0, s, q) => {
  const ax = m + q, az = sqrt((R + q) ** 2 - ax * ax);
  return { az, d: (x, z) => { const u = abs(x), v = (z - z0) * s; return v < 0 || v > az || u * az > v * ax ? 1e3 : q - hypot(u - ax, v - az); } };
};

/** Cotes en mm et repères le long de la clé à plat. ms : largeur du manche (celle du tableau par défaut). */
export function cotes(g, ms = COTES[g][7]) {
  const [pn, L, W, T, Wb, Tb, lb] = COTES[g], S = nominale(g) * IN, c = { pn, S, L: L * IN, W: W * IN, T: T * IN, Wb: Wb * IN, Tb: Tb * IN, lb, ms, ts: ms * PLAT, w: S * JEU };
  c.R = c.W / 2; c.Ro = c.Wb / 2;
  c.bec = 0.7 * c.R;                                                // bout des mâchoires, le long de l'axe de la fourche
  c.fond = 0.58 * S;                                                // fond de la fourche, derrière le centre de l'écrou
  c.arr = min(0.075 * S, c.T * 0.24);                               // arrondi des arêtes des têtes
  // Centre de la fourche : le point le plus avancé des becs arrondis est à z = 0.
  c.zf = 0; const tete = fourche(c), plan = (x, z) => tete.ouvrir(tete.disque(x, z), x, z); let z0 = 0;
  for (let i = -150; i <= 150; i++) { const x = (i / 150) * c.R; let a = -1.05 * c.R, b = a; while (b < z0 + 0.04 * c.R && plan(x, b) > 0) { a = b; b += 0.02 * c.R; } if (plan(x, b) > 0) continue; for (let k = 0; k < 14; k++) { const m = (a + b) / 2; if (plan(x, m) > 0) a = m; else b = m; } z0 = min(z0, b); }
  c.zf = -z0;
  // Centre de l'œil une fois plié, puis longueur à plat du col.
  const bout = (c.Ro - c.arr) * cos(INCLINAISON) + (c.Tb / 2 - c.arr) * sin(INCLINAISON) + c.arr;
  c.zo = c.L - bout;
  c.lp = 0.7 * S;                                                   // longueur pliée
  const rp = c.lp / INCLINAISON, debut = c.Ro * 0.96;               // l'œil lui-même reste droit
  c.pli = c.zo - debut * cos(INCLINAISON) - rp * sin(INCLINAISON);  // début du pli
  c.rp = rp; c.zp = c.pli + c.lp + debut;                           // centre de l'œil sur la clé à plat
  c.yo = rp * (1 - cos(INCLINAISON)) + debut * sin(INCLINAISON);    // hauteur du centre de l'œil
  return c;
}

/** Plie un point de la clé à plat (z au-delà du début du pli) : retourne [y, z] et l'angle. */
export function plier(c, y, z) {
  const s = z - c.pli; if (s <= 0) return [y, z, 0];
  const a = min(s, c.lp) / c.rp, reste = max(0, s - c.lp);
  return [c.rp * (1 - cos(a)) + reste * sin(a) + y * cos(a), c.pli + c.rp * sin(a) + reste * cos(a) - y * sin(a), a];
}

/** Triangulation de Delaunay de points [x, z] (ajout un par un). */
function delaunay(pts, jeu) {
  const n = pts.length, X = new Float64Array(n + 3), Z = new Float64Array(n + 3);
  pts.forEach(([x, z], i) => { X[i] = x + jeu * sin(i * 12.9898); Z[i] = z + jeu * sin(i * 78.233) + 2e-3 * abs(x); }); // cellules en rectangle : même diagonale partout, sinon le reflet se brise
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9; for (let i = 0; i < n; i++) { x0 = min(x0, X[i]); x1 = max(x1, X[i]); z0 = min(z0, Z[i]); z1 = max(z1, Z[i]); }
  const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, D = max(x1 - x0, z1 - z0) * 60;
  X[n] = mx - D; Z[n] = mz - D; X[n + 1] = mx + D; Z[n + 1] = mz - D; X[n + 2] = mx; Z[n + 2] = mz + D;
  const cercle = (a, b, c) => { const ax = X[a], az = Z[a], bx = X[b] - ax, bz = Z[b] - az, cx = X[c] - ax, cz = Z[c] - az, d = 2 * (bx * cz - bz * cx), B = bx * bx + bz * bz, C = cx * cx + cz * cz, u = (cz * B - bz * C) / d, v = (bx * C - cx * B) / d; return [a, b, c, ax + u, az + v, u * u + v * v]; };
  let T = [cercle(n, n + 1, n + 2)]; const fini = [];
  const ordre = [...Array(n).keys()].sort((a, b) => Z[a] - Z[b]);
  for (const i of ordre) {
    const x = X[i], z = Z[i], bord = new Map(), garde = [];
    for (const t of T) {
      const dz = z - t[4]; if (dz > 0 && dz * dz > t[5]) { fini.push(t); continue; } // balayage selon z : plus jamais touché
      if ((x - t[3]) ** 2 + dz * dz < t[5]) for (const [p, q] of [[t[0], t[1]], [t[1], t[2]], [t[2], t[0]]]) { const k = p < q ? p * 1e5 + q : q * 1e5 + p; if (bord.has(k)) bord.set(k, null); else bord.set(k, [p, q]); }
      else garde.push(t);
    }
    T = garde; for (const e of bord.values()) if (e) T.push(cercle(e[0], e[1], i));
  }
  return [...fini, ...T].filter((t) => t[0] < n && t[1] < n && t[2] < n);
}

const SUB = 3;                                                     // points par pan
/** Contour des 12 pans : creux et pointes en alternance tous les 15°, chaque pan reste plan. a : angle, r : rayon (mm). */
function contourPans(c) {
  const pointe = c.w / 2 / cos(PI / 6), creux = c.w / 2 / cos(PI / 12), Q = [], P = [];
  for (let k = 0; k <= 24; k++) { const a = (k * PI) / 12, r = k % 2 ? creux : pointe; Q.push([r * sin(a), r * cos(a)]); }
  for (let k = 0; k < 24; k++) {
    const [x0, z0] = Q[k], dx = Q[k + 1][0] - x0, dz = Q[k + 1][1] - z0, l = hypot(dx, dz), m = ((k + 0.5) * PI) / 12, s = dz * sin(m) - dx * cos(m) > 0 ? -1 : 1;
    for (let j = 0; j <= SUB; j++) { const x = x0 + (dx * j) / SUB, z = z0 + (dz * j) / SUB; P.push({ k, j, a: atan2(x, z), r: hypot(x, z), n: [(s * dz) / l, 0, (-s * dx) / l] }); }
  }
  return P;
}
const ALESAGE = 0.612;                                             // bord de l'entrée chanfreinée des 12 pans, × S
/** Peau forgée de la clé ; l'œil est percé d'un trou rond que pans() remplit. */
export function forge(c) {
  const { S, R, Ro, zf, zp } = c, m = c.ms / 2, tete = fourche(c), ca = col(m, R, zf, 1, 2.3 * S), co = col(m, Ro, zp, -1, 2 * S);
  const plan = (x, z) => {
    const manche = max(abs(x) - m, zf + 0.75 * R - z, z - zp);
    return tete.ouvrir(min(tete.disque(x, z), manche, ca.d(x, z), hypot(x, z - zp) - Ro, co.d(x, z)), x, z);
  };
  const za = zf + ca.az + 0.02 * S, zb = zp - co.az - 0.02 * S;      // partie droite du manche
  // Faces : têtes plates, raccord qui les entoure, manche creusé d'une gouttière à peine sensible (profil supposé).
  const lg = (zb - za) / 2 - 0.15 * S, zm = (za + zb) / 2, wg = 0.25 * c.ms;
  const h = (x, z) => {
    const g = boite(x, z - zm, wg, lg, wg), fuite = lisse(lg, lg - 1.7 * c.ms, abs(z - zm)); // elle s'éteint aux deux bouts
    return c.ts / 2 + (c.T - c.ts) / 2 * lisse(R * 1.5, R * 1.02, hypot(x, z - zf)) + (c.Tb - c.ts) / 2 * lisse(Ro + 0.75 * S, Ro * 1.02, hypot(x, z - zp)) - CREUX * c.ts * lisse(0.07 * c.ms, -0.2 * c.ms, g) * fuite;
  };
  const face = (x, z) => { const e = 0.01 * S, gx = (h(x + e, z) - h(x - e, z)) / (2 * e), gz = (h(x, z + e) - h(x, z - e)) / (2 * e), l = hypot(gx, 1, gz); return [-gx / l, 1 / l, -gz / l]; };
  const rayon = (z) => c.arr + (0.4 * c.ts - c.arr) * lisse(zf + 0.9 * R, zf + ca.az, z) * lisse(zp - Ro * 0.9, zp - co.az, z);
  const grad = (x, z) => { const e = 1e-3 * S, gx = plan(x + e, z) - plan(x - e, z), gz = plan(x, z + e) - plan(x, z - e), l = hypot(gx, gz); return [gx / l, gz / l]; };
  // Contour : marche le long de d = 0, ramenée sur la courbe à chaque pas, puis éclaircie selon la courbure.
  const brut = []; let x = -m, z = zm; const pas = 0.014 * S;
  for (let k = 0; k < 9000; k++) {
    const [gx, gz] = grad(x, z); brut.push([x, z, gx, gz]);
    x += -gz * pas; z += gx * pas;
    const [ux, uz] = grad(x, z); for (let q = 0; q < 3; q++) { const d = plan(x, z); x -= ux * d; z -= uz * d; }
    if (k > 20 && hypot(x + m, z - zm) < pas * 0.8) break;
  }
  const C = [], stations = []; { const n = 9, p = 0.1 * S; for (let k = 0; k <= 9; k++) stations.push(za + p * k, zb - p * k); for (let k = 1; k < n; k++) stations.push(za + 9 * p + ((zb - za - 18 * p) * k) / n); stations.sort((a, b) => a - b); }
  // La marche part du milieu du manche, du côté −X : chaque côté droit reçoit les mêmes stations, le reste suit la courbure.
  let da = 0, dl = 0, cote = 0;
  for (let i = 0; i < brut.length; i++) {
    const p = brut[i], sg = Math.sign(p[0]);
    if (p[1] > za - 0.05 * S && p[1] < zb + 0.05 * S) {
      if (cote === sg) continue;
      if (cote === 1 && sg < 0) break;
      cote = sg; da = 1; for (const s of sg < 0 ? stations.slice().reverse() : stations) C.push([sg * m, s, sg, 0]);
      continue;
    }
    const q = brut[i - 1];
    da += abs(atan2(q[2] * p[3] - q[3] * p[2], q[2] * p[2] + q[3] * p[3])); dl += pas;
    if (da > 0.095 || dl > 0.1 * S) { C.push(p); da = 0; dl = 0; }
  }
  const nc = C.length, pos = [], nor = [], coul = [], I = [];
  // Crasse : dans la gouttière du manche, au fond de la fourche et dans les cols.
  const ton = (x0, z0) => { const [a, b] = repereFourche(c)(x0, z0); return 1 - 0.1 * lisse(0.05 * c.ms, -0.05 * c.ms, abs(boite(x0, z0 - zm, wg, lg, wg)) - 0.02 * c.ms) * lisse(lg, lg - 1.7 * c.ms, abs(z0 - zm)) - 0.2 * lisse(0.5 * S, 0.1 * S, hypot(a - 0.58 * S, b)); };
  const sommet = (x0, y0, z0, n, t = 1) => { pos.push(x0 / 1000, y0 / 1000, z0 / 1000); nor.push(...n); const k = t * ton(x0, z0); coul.push(k, k * 0.992, k * 0.975); return pos.length / 3 - 1; };
  const PHI = [0, 0.32, 0.64, 0.98, PI / 2], anneaux = [];
  for (const s of [1, -1]) for (const f of PHI) {
    anneaux.push(C.map(([px, pz, nx, nz]) => { const r = rayon(pz), e = r * (1 - cos(f)), qx = px - nx * e, qz = pz - nz * e, F = face(qx, qz), v = [cos(f) * nx + sin(f) * F[0], sin(f) * F[1] * s, cos(f) * nz + sin(f) * F[2]], l = hypot(...v); return sommet(qx, s * (h(qx, qz) - r * (1 - sin(f))), qz, v.map((t) => t / l)); }));
  }
  const bande = (A, B, inv) => { for (let i = 0; i < nc; i++) { const j = (i + 1) % nc, q = [A[i], A[j], B[j], B[i]]; if (inv) q.reverse(); I.push(q[0], q[1], q[2], q[0], q[2], q[3]); } };
  const K = PHI.length;
  let aire = 0; for (let i = 0; i < nc; i++) { const p = C[i], q = C[(i + 1) % nc]; aire += p[0] * q[1] - q[0] * p[1]; }
  const inv = aire > 0; // contour parcouru de +x vers +z : on retourne
  for (let k = 0; k < K - 1; k++) { bande(anneaux[k], anneaux[k + 1], inv); bande(anneaux[K + k], anneaux[K + k + 1], !inv); }
  bande(anneaux[K], anneaux[0], inv);
  // Faces : le dernier anneau, le trou de l'œil et des points intérieurs, triangulés.
  const pts = C.map(([px, pz, nx, nz]) => { const r = rayon(pz); return [px - nx * r, pz - nz * r]; }), bord = pts.slice(), trou = contourPans(c).filter((o) => o.j < SUB), nt = trou.length, re = ALESAGE * S;
  for (const { a } of trou) pts.push([re * sin(a), zp + re * cos(a)]);
  const g = 0.082 * S, dedans = (px, pz) => { let o = false; for (let i = 0, j = nc - 1; i < nc; j = i++) { const a = bord[i], b = bord[j]; if (a[1] > pz !== b[1] > pz && px < ((b[0] - a[0]) * (pz - a[1])) / (b[1] - a[1]) + a[0]) o = !o; } return o; };
  const semer = (px, pz, marge) => { if (plan(px, pz) < -(rayon(pz) + marge) && hypot(px, pz - zp) > re + marge) pts.push([px, pz]); };
  for (let j = 0, pz = 0; pz < c.zp + Ro; j++, pz = j * g * 0.87) if (pz < za - 0.05 * S || pz > zb + 0.05 * S) for (let i = -36; i <= 36; i++) semer((i + (j % 2) / 2) * g, pz, 0.045 * S);
  const centre = lg - wg;                                           // bouts de la gouttière : demi-cercles concentriques
  for (const s of stations) if (abs(s - zm) < centre - 0.03 * S) for (const k of [0, 0.07, 0.13, 0.17, 0.2, 0.23, 0.26, 0.29, 0.32]) for (const q of k ? [1, -1] : [1]) pts.push([q * k * c.ms, s]);
  for (const s of [1, -1]) {
    pts.push([0, zm + s * centre]);
    for (const [k, n] of [[0.07, 7], [0.13, 11], [0.17, 15], [0.2, 17], [0.23, 17], [0.26, 17], [0.29, 17], [0.32, 17]]) for (let i = 0; i < n; i++) { const a = (i / (n - 1) - 0.5) * PI; pts.push([k * c.ms * sin(a), zm + s * (centre + k * c.ms * cos(a))]); }
    for (let j = 1; j < 3; j++) for (const k of [-0.27, -0.14, 0, 0.14, 0.27]) pts.push([k * c.ms, zm + s * (lg + (0.055 + 0.07 * j) * S)]);
  }
  const T = delaunay(pts, 1e-5 * S).filter((t) => { const px = (pts[t[0]][0] + pts[t[1]][0] + pts[t[2]][0]) / 3, pz = (pts[t[0]][1] + pts[t[1]][1] + pts[t[2]][1]) / 3; return hypot(px, pz - zp) > re * 0.9995 * cos(PI / nt) && dedans(px, pz); });
  for (const s of [1, -1]) {
    const an = anneaux[s > 0 ? K - 1 : 2 * K - 1], ids = pts.map(([px, pz], i) => (i < nc ? an[i] : (() => { const F = face(px, pz); return sommet(px, s * h(px, pz), pz, [F[0], s * F[1], F[2]]); })()));
    for (const [a, b, d] of T) { const A = pts[a], B = pts[b], E = pts[d], v = (B[0] - A[0]) * (E[1] - A[1]) - (E[0] - A[0]) * (B[1] - A[1]); if (abs(v) < 1e-9) continue; I.push(...((v < 0) === s > 0 ? [ids[a], ids[b], ids[d]] : [ids[a], ids[d], ids[b]])); }
  }
  return courber(c, geometrie(pos, nor, coul, I));
}
function geometrie(pos, nor, coul, I) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(coul, 3));
  geo.setIndex(I); geo.userData.edgeAngle = 179; // l'arrondi de forge se lit à ses reflets : pas de contour tracé
  return geo;
}

/** Applique le pli du col à une géométrie faite à plat (mètres). */
function courber(c, geo) {
  const P = geo.attributes.position, N = geo.attributes.normal;
  for (let i = 0; i < P.count; i++) {
    const [y, z, a] = plier(c, P.getY(i) * 1000, P.getZ(i) * 1000), ny = N.getY(i), nz = N.getZ(i);
    P.setY(i, y / 1000); P.setZ(i, z / 1000); N.setY(i, ny * cos(a) + nz * sin(a)); N.setZ(i, nz * cos(a) - ny * sin(a));
  }
  geo.computeBoundingBox();
  return geo;
}

/** Les 12 pans de l'œil : deux hexagones croisés, entrée fraisée en cône qui découpe un feston au bord de chaque pan. */
export function pans(c) {
  const { S, zp } = c, pos = [], nor = [], coul = [], I = [], H = c.Tb / 2, re = ALESAGE * S, pointe = c.w / 2 / cos(PI / 6), creux = c.w / 2 / cos(PI / 12), pente = 0.8;
  const s3 = (a, r, y, n, t) => { pos.push((r * sin(a)) / 1000, y / 1000, (zp + r * cos(a)) / 1000); nor.push(...n); coul.push(t, t * 0.985, t * 0.955); return pos.length / 3 - 1; };
  const quad = (A, B, C, D, s) => I.push(...(s ? [A, B, C, A, C, D] : [A, C, B, A, D, C]));
  const P = contourPans(c);
  for (let i = 0; i < P.length - 1; i++) {
    const p = P[i], q = P[i + 1], n = p.n; if (p.k !== q.k) continue;
    const y = (o) => H - (re - o.r) * pente, t = (o) => 0.78 - 0.6 * lisse(creux, pointe, o.r);
    const m = [p, q].map((o) => s3(o.a, o.r, 0, n, t(o) * 0.72));
    for (const s of [1, -1]) {
      const b = [p, q].map((o) => s3(o.a, o.r, s * y(o), n, t(o)));
      quad(m[0], m[1], b[1], b[0], s < 0);
      const cn = (o) => { const f = hypot(1, 1 / pente); return [-sin(o.a) / f, s / pente / f, -cos(o.a) / f]; };
      const u = [p, q].map((o) => s3(o.a, o.r, s * y(o), cn(o), 0.9)), v = [p, q].map((o) => s3(o.a, re, s * H, cn(o), 0.97));
      quad(u[0], u[1], v[1], v[0], s < 0);
    }
  }
  // Sens des triangles : accordé à la normale.
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, d] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((t) => pos[b + t] - pos[a + t]), q = [0, 1, 2].map((t) => pos[d + t] - pos[a + t]);
    if ((u[1] * q[2] - u[2] * q[1]) * nor[a] + (u[2] * q[0] - u[0] * q[2]) * nor[a + 1] + (u[0] * q[1] - u[1] * q[0]) * nor[a + 2] < 0) { const v = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = v; }
  }
  return courber(c, geometrie(pos, nor, coul, I));
}
