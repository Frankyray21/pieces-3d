// Clés mixtes 12 pans : forme d'une clé de grandeur donnée, aux cotes du tableau de la page P001 (n° 3108 à 3140), en mm.
//
// La clé est d'abord forgée à plat (contour dans le plan, épaisseur variable d'un bout à l'autre), puis le col de l'œil est
// plié à 15°, comme la vraie. Repère : X largeur, Y épaisseur (œil relevé vers +Y), Z longueur (bout de la fourche à z = 0).
import * as THREE from 'three';
import { axe, croiser, lisse, mailler, oter } from '../_molette/solide.js';

const { abs, cos, hypot, max, min, sin, PI } = Math;
export const IN = 25.4, INCLINAISON = (15 * PI) / 180, JEU = 1.004; // jeu des ouvertures : fiche
const FOURCHE = (15 * PI) / 180;                                   // angle de la fourche : supposé, l'angle usuel

/** Grandeur → n° de catalogue, longueur L, fourche W × T, œil Wb × Tb (po), poids (lb) : page P001. Les deux
 * derniers nombres, section du manche (mm), sont calculés pour que la masse (7,85 g/cm³) égale le poids publié. */
export const COTES = {
  '1/4': ['3108', 5, 0.6, 0.17, 0.42, 0.23, 0.06, 8.1, 3.4], '5/16': ['3110', 5.5, 0.7, 0.18, 0.54, 0.25, 0.06, 7.1, 3],
  '3/8': ['3112', 6, 0.79, 0.2, 0.59, 0.3, 0.08, 7.9, 3.3], '7/16': ['3114', 6.5, 0.92, 0.23, 0.69, 0.33, 0.12, 9.4, 3.9],
  '1/2': ['3116', 7, 1.09, 0.25, 0.76, 0.36, 0.16, 10.3, 4.3], '9/16': ['3118', 7.5, 1.2, 0.28, 0.84, 0.35, 0.21, 11.6, 4.9],
  '5/8': ['3120', 8.06, 1.32, 0.29, 0.93, 0.41, 0.25, 11.9, 5], '11/16': ['3122', 8.87, 1.45, 0.31, 1.03, 0.42, 0.33, 13.2, 5.5],
  '3/4': ['3124', 9.75, 1.57, 0.33, 1.09, 0.45, 0.41, 14.2, 5.9], '13/16': ['3126', 10.62, 1.68, 0.35, 1.19, 0.46, 0.56, 16.4, 6.9],
  '7/8': ['3128', 11.5, 1.79, 0.38, 1.31, 0.48, 0.67, 17, 7.2], '15/16': ['3130', 12.37, 1.9, 0.41, 1.39, 0.51, 0.75, 17, 7.2],
  '1 po': ['3132', 13.25, 2.01, 0.44, 1.5, 0.55, 0.92, 18.2, 7.6], '1 1/16': ['3134', 14.12, 2.14, 0.47, 1.61, 0.58, 1.14, 19.7, 8.3],
  '1 1/8': ['3136', 15.37, 2.26, 0.5, 1.69, 0.61, 1.23, 19, 8], '1 1/4': ['3140', 16.75, 2.51, 0.48, 1.86, 0.7, 1.7, 22.1, 9.3],
};
export const GRANDEURS = Object.keys(COTES);
export const nominale = (g) => g.replace(' po', '').split(' ').reduce((a, t) => { const [n, d] = t.split('/'); return a + (d ? n / d : +n); }, 0);

/** Tête à fourche dans le plan : disque coupé au bout des becs, et l'ouverture à fond arrondi à en retirer. */
const fourche = (c) => {
  const cf = cos(FOURCHE), sf = sin(FOURCHE), ab = (x, z) => [(c.zf - z) * cf + x * sf, (z - c.zf) * sf + x * cf];
  return {
    disque: (x, z) => { const [a, b] = ab(x, z); return croiser(hypot(a, b) - c.R, a - c.bec, c.ra); },
    ouvrir: (d, x, z) => { const [a, b] = ab(x, z); return oter(d, croiser(abs(b) - c.w / 2, -(a + c.fond), 0.2 * c.S), 0.05 * c.S); },
  };
};
/** Col entre le manche (demi-largeur m) et une tête ronde (rayon R, centre z0, manche du côté s) : arc de rayon q tangent aux deux. */
const col = (m, R, z0, s, q) => {
  const ax = m + q, az = Math.sqrt((R + q) ** 2 - ax * ax);
  return (x, z) => { const u = abs(x), v = (z - z0) * s; return v < 0 || v > az || u * az > v * ax ? 1e3 : q - hypot(u - ax, v - az); };
};

/** Cotes en mm et repères le long de la clé à plat. */
export function cotes(g) {
  const [pn, L, W, T, Wb, Tb, lb, ms, ts] = COTES[g], S = nominale(g) * IN, c = { pn, S, L: L * IN, W: W * IN, T: T * IN, Wb: Wb * IN, Tb: Tb * IN, lb, ms, ts, w: S * JEU };
  c.R = c.W / 2; c.Ro = c.Wb / 2;
  c.bec = 0.73 * c.R;                                               // bout des mâchoires, le long de l'axe de la fourche
  c.fond = 0.56 * S;                                                // fond de la fourche, derrière le centre de l'écrou
  c.ra = 0.07 * S;                                                  // arrondi des coins des becs
  c.arr = min(0.07 * S, c.T * 0.3);                                 // arrondi des arêtes des têtes
  // Centre de la fourche : le point le plus avancé des becs arrondis est à z = 0.
  c.zf = 0; const tete = fourche(c); let z0 = 0;
  for (let i = -40; i <= 40; i++) { const x = (i / 40) * c.R; let z = -1.05 * c.R; while (z < z0 && tete.ouvrir(tete.disque(x, z), x, z) > 0) z += 0.004 * c.R; z0 = min(z0, z); }
  c.zf = -z0;
  // Centre de l'œil une fois plié, puis longueur à plat du col.
  const bout = (c.Ro - c.arr) * cos(INCLINAISON) + (c.Tb / 2 - c.arr) * sin(INCLINAISON) + c.arr;
  c.zo = c.L - bout;
  c.lp = 0.5 * S;                                                   // longueur pliée
  const rp = c.lp / INCLINAISON, debut = c.Ro * 0.96;               // l'œil lui-même reste droit
  c.pli = c.zo - debut * cos(INCLINAISON) - rp * sin(INCLINAISON);  // début du pli
  c.rp = rp; c.zp = c.pli + c.lp + debut;                           // centre de l'œil sur la clé à plat
  return c;
}

/** Plie un point de la clé à plat (z au-delà du début du pli) : retourne [y, z] et l'angle. */
export function plier(c, y, z) {
  const s = z - c.pli; if (s <= 0) return [y, z, 0];
  const a = min(s, c.lp) / c.rp, reste = max(0, s - c.lp);
  return [c.rp * (1 - cos(a)) + reste * sin(a) + y * cos(a), c.pli + c.rp * sin(a) + reste * cos(a) - y * sin(a), a];
}

const cale = (S) => 0.606 * S;                                      // alésage rond qui reçoit les 12 pans
/** Peau forgée de la clé, sans les 12 pans (alésage rond). */
export function forge(c) {
  const { S, R } = c, m = c.ms / 2, tete = fourche(c), ca = col(m, R, c.zf, 1, 1.7 * S), co = col(m, c.Ro, c.zp, -1, 1.1 * S);
  const plan = (x, z) => {
    const manche = max(abs(x) - m, c.zf + 0.75 * R - z, z - c.zp);
    const d = tete.ouvrir(min(tete.disque(x, z), manche, ca(x, z), hypot(x, z - c.zp) - c.Ro, co(x, z)), x, z);
    return max(d, cale(S) - hypot(x, z - c.zp));
  };
  const h = (x, z) => c.ts / 2 + (c.T / 2 - c.ts / 2) * lisse(c.zf + 1.75 * R, c.zf + 0.72 * R, z) + (c.Tb / 2 - c.ts / 2) * lisse(c.zp - c.Ro - 0.55 * S, c.zp - c.Ro * 0.86, z);
  const rm = c.ts * 0.42, r = (x, z) => c.arr + (rm - c.arr) * lisse(c.zf + 0.95 * R, c.zf + 1.9 * R, z) * lisse(c.zp - c.Ro * 0.95, c.zp - c.Ro - 0.6 * S, z);
  let lx = NaN, lz = NaN, ld = 0, lh = 0, lr = 0;
  const f = (x, y, z) => {
    if (x !== lx || z !== lz) { lx = x; lz = z; ld = plan(x, z); lh = h(x, z); lr = r(x, z); }
    return croiser(ld, abs(y) - lh, lr);
  };
  const za = c.zf + 1.05 * R, zb = c.zf + 2.1 * R, zc = c.pli - 0.35 * S, zd = c.zp - c.Ro * 1.05;
  const p = 0.0312 * c.W, X = axe([[-R - 1.6 * p, p], [R + 1.6 * p, 1]]), H = max(c.T, c.Tb) / 2;
  const Z = axe([[-1.6 * p, p], [za, 1.6 * p], [zb, (zc - zb) / 12], [zc, 1.7 * p], [zd, p], [c.zp + c.Ro + 1.6 * p, 1]]);
  const Y = axe([[-H - 1.9 * p, 1.35 * p], [H + 1.9 * p, 1]]);
  return courber(c, mailler(f, X, Y, Z, { aretes: [{ d: plan, h, r }], ombre: 0.4 }));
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

/** Les 12 pans de l'œil : deux hexagones croisés, entrée chanfreinée, dans l'alésage. Normales à facettes nettes. */
export function pans(c) {
  const { S, w } = c, pos = [], nor = [], col = [], pointe = w / 2 / cos(PI / 6) * 0.992, creux = w / 2 / cos(PI / 12), ch = 0.045 * S, H = c.Tb / 2, re = cale(S) + 0.045 * S;
  const v = (a, rr, y) => [rr * sin(a), y, c.zp + rr * cos(a)];
  const quad = (A, B, C, D, na, nb, t) => { for (const [q, n, k] of [[A, na, 0], [B, nb, 1], [C, nb, 2], [A, na, 0], [C, nb, 2], [D, na, 3]]) { pos.push(q[0] / 1000, q[1] / 1000, q[2] / 1000); nor.push(...n); col.push(t[k], t[k] * 0.99, t[k] * 0.97); } };
  // re-entrée : dans l'hexagone, un sommet tous les 30°, un creux entre deux.
  for (let k = 0; k < 24; k++) {
    const a = (k * PI) / 12, b = ((k + 1) * PI) / 12, ra = k % 2 ? creux * 0.9999 : pointe, rb = k % 2 ? pointe : creux * 0.9999;
    const A = v(a, ra, 0), B = v(b, rb, 0), dx = B[0] - A[0], dz = B[2] - A[2], l = hypot(dx, dz), m = (a + b) / 2; let n = [dz / l, 0, -dx / l]; if (n[0] * sin(m) + n[2] * cos(m) > 0) n = n.map((q) => -q);
    const y0 = H - ch;
    quad(v(a, ra, -y0), v(b, rb, -y0), v(b, rb, y0), v(a, ra, y0), n, n, [0.62, 0.62, 0.62, 0.62]);
    for (const s of [1, -1]) {
      const na = [-sin(a) * 0.62, s * 0.78, -cos(a) * 0.62], nb = [-sin(b) * 0.62, s * 0.78, -cos(b) * 0.62], up = [0, s, 0], rc = pointe + 0.3 * ch;
      const q = [v(a, ra, s * y0), v(b, rb, s * y0), v(b, rc, s * (H + 0.02)), v(a, rc, s * (H + 0.02))], e = [v(a, rc, s * (H + 0.02)), v(b, rc, s * (H + 0.02)), v(b, re, s * (H + 0.02)), v(a, re, s * (H + 0.02))];
      if (s > 0) { quad(...q, na, nb, [0.7, 0.7, 0.95, 0.95]); quad(...e, up, up, [0.95, 0.95, 1, 1]); }
      else { quad(q[1], q[0], q[3], q[2], nb, na, [0.7, 0.7, 0.95, 0.95]); quad(e[1], e[0], e[3], e[2], up, up, [0.95, 0.95, 1, 1]); }
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  geo.setIndex([...Array(pos.length / 3).keys()]); geo.userData.edgeAngle = 179;
  // Sens des triangles : accordé à la normale.
  const I = geo.index.array;
  for (let i = 0; i < I.length; i += 3) {
    const [a, b, d] = [I[i] * 3, I[i + 1] * 3, I[i + 2] * 3], u = [0, 1, 2].map((t) => pos[b + t] - pos[a + t]), q = [0, 1, 2].map((t) => pos[d + t] - pos[a + t]);
    if ((u[1] * q[2] - u[2] * q[1]) * nor[a] + (u[2] * q[0] - u[0] * q[2]) * nor[a + 1] + (u[0] * q[1] - u[1] * q[0]) * nor[a + 2] < 0) { I[i + 1] = d / 3; I[i + 2] = b / 3; }
  }
  return courber(c, geo);
}
