// Têtes de carottier OWL (L-Latch et standard) : un seul constructeur, réglé planche par planche (voir RELEVE-owl.md).
// Axe X, bas du chapeau du tube intérieur à x = 0, lance vers +X. Goupilles du boîtier selon Z, cliquets vers ±Y (photos p. 5 et 63).
import { THREE, S, M, MM, PO, PI, TAU, adoucir, trou, lumiere, filet, brin, ressort, bille, sixpans, ecrou, radial, tourner, marque, maille, fondre, eclate, VUE, aretesTrous, bouts, perce as percer } from '../_ith/outils.js';

// ------------------------------------------------------------------ outils propres aux OWL
/**
 * Pièce tournée, même contrat que tour() d'outils.js (contour par l'extérieur vers +X, retour par l'alésage). Refaite ici parce que
 * celle du lot donne un angle faux aux normales des segments non lissés (facettes plates, faces retournées) ; les petites pièces
 * qui en dépendent (tube, barre, goupille, butée, vis, graisseur) la suivent.
 */
function tour(contour, m = 'acier', { seg = 64, creux = false, arc = TAU, a0 = 0 } = {}) {
  const pr = creux ? [...contour, contour[0]] : contour, pos = [], nor = [], sg = [];
  for (let i = 0; i + 1 < pr.length; i++) { const dx = pr[i + 1][0] - pr[i][0], dr = pr[i + 1][1] - pr[i][1], l = Math.hypot(dx, dr); if (l > 1e-9) sg.push({ p: pr[i], q: pr[i + 1], n: [-dr / l, dx / l] }); }
  const mix = (a, b) => { if (!a || !b || a.n[0] * b.n[0] + a.n[1] * b.n[1] < 0.913) return null; const n = [a.n[0] + b.n[0], a.n[1] + b.n[1]], l = Math.hypot(...n); return [n[0] / l, n[1] / l]; };
  sg.forEach((s, i) => {
    const na = mix(sg[i - 1], s) || s.n, nb = mix(s, sg[i + 1]) || s.n;
    for (let k = 0; k < seg; k++) {
      const t = a0 + (k * arc) / seg, u = a0 + ((k + 1) * arc) / seg, v = (p, n, a) => [p[0], p[1] * Math.cos(a), p[1] * Math.sin(a), n[0], n[1] * Math.cos(a), n[1] * Math.sin(a)];
      const A = v(s.p, na, t), B = v(s.q, nb, t), C = v(s.q, nb, u), D = v(s.p, na, u);
      for (const tr of [s.q[1] > 1e-9 ? [A, C, B] : null, s.p[1] > 1e-9 ? [A, D, C] : null]) if (tr) for (const w of tr) { pos.push(w[0], w[1], w[2]); nor.push(w[3], w[4], w[5]); }
    }
  });
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  return maille(g, m, creux);
}
const tube = (x0, x1, ro, ri, m, { c = 0.0006, seg = 64 } = {}) => tour([[x0, ro - c], [x0 + c, ro], [x1 - c, ro], [x1, ro - c], [x1, ri + c], [x1 - c, ri], [x0 + c, ri], [x0, ri + c]], m, { creux: true, seg });
const barre = (x0, x1, r, m, { c = 0.0006, seg = 48 } = {}) => tour([[x0, 0], [x0, r - c], [x0 + c, r], [x1 - c, r], [x1, r - c], [x1, 0]], m, { seg });
/** Goupille élastique fendue (ou enroulée : spirale), centrée à l'origine, le long de l'axe donné. */
function goupille(r, L, m, { axe = 'z', spirale = false } = {}) {
  const e = r * 0.26, c = r * 0.22, g = new THREE.Group(), A = [0.22, 0.22 + TAU * 0.93];
  g.add(tour([[-L / 2, r - c], [-L / 2 + c, r], [L / 2 - c, r], [L / 2, r - c], [L / 2, r - e], [-L / 2, r - e]], m, { creux: true, seg: 28, arc: A[1] - A[0], a0: A[0] }));
  A.forEach((a, i) => { const q = new THREE.Mesh(new THREE.BoxGeometry(L - 2 * c, e * 0.98, 0.00005), M(m)), h = new THREE.Group(); q.position.y = r - e / 2; h.add(q); h.rotation.x = a + (i ? -1 : 1) * 0.0001; g.add(h); });
  if (spirale) for (const [k, l] of [[0.66, 0.2], [0.4, 0.4]]) g.add(tour([[-L / 2 + c * 0.4, r * k], [L / 2 - c * 0.4, r * k], [L / 2 - c * 0.4, r * (k - l)], [-L / 2 + c * 0.4, r * (k - l)]], m, { creux: true, seg: 18 }));
  else g.add(tour([[-L * 0.3, 0], [-L * 0.3, r - e * 0.9], [L * 0.3, r - e * 0.9], [L * 0.3, 0]], 'joint', { seg: 16 })); // fond sombre de l'alésage
  return tourner(g, axe);
}
/** Butée à billes : deux bagues, une cage et des billes visibles. */
function butee(x0, x1, ro, ri, { n = 14, m = 'inox' } = {}) {
  const L = x1 - x0, e = L * 0.31, rm = (ro + ri) / 2, xm = (x0 + x1) / 2, b = Math.min(L * 0.25, (ro - ri) * 0.42, (rm * PI * 0.9) / n), g = [];
  g.push(tube(x0, x0 + e, ro, ri, m, { c: L * 0.05, seg: 56 }), tube(x1 - e, x1, ro, ri, m, { c: L * 0.05, seg: 56 }), tube(xm - L * 0.1, xm + L * 0.1, rm + b * 0.7, rm - b * 0.7, 'laiton', { c: L * 0.02, seg: 40 }));
  for (let i = 0; i < n; i++) { const a = (i * TAU) / n, q = new THREE.Mesh(BILLE, M('poli')); q.position.set(xm, rm * Math.cos(a), rm * Math.sin(a)); q.scale.setScalar(b); g.push(q); }
  return g;
}
const BILLE = new THREE.SphereGeometry(1, 14, 9);
/** Vis à tête six-pans : dessous de tête en x = 0, tige filetée vers -X. */
function vis(d, L, sp, h, m) {
  const r = d / 2, pr = d * 0.07;
  return S.group(sixpans(0, h, sp, 0, m, { chanfrein: [false, true] }), tour([[-L, 0], [-L, r - pr * 1.8], [-L + pr, r - pr], [0, r - pr]], m, { seg: 32 }), filet(-L + pr, -0.001, r, { pas: d * 0.15, prof: pr, forme: 'v', m, seg: 32 }));
}
/** Graisseur 1/4-28 droit, pied en r, sortant à l'angle a. */
const graisseur = (x, r, a, m) => radial(S.group(sixpans(0, 0.003, 0.0072, 0, m), tour([[0.003, 0], [0.003, 0.003], [0.0055, 0.0021], [0.007, 0.0021], [0.0085, 0.0031], [0.0098, 0.0026], [0.0108, 0.0012], [0.0108, 0]], m, { seg: 22 })), x, r, a);
/** Retouche les sommets d'un objet (géométrie non indexée) : f(position, normale, sommets du triangle) modifie sur place. */
function retoucher(o, f) {
  o.traverse((q) => {
    if (!q.isMesh || q.geometry.index) return; // sphères et fils de three.js : déjà justes
    const p = q.geometry.attributes.position, n = q.geometry.attributes.normal, v = [0, 1, 2].map(() => new THREE.Vector3()), w = [0, 1, 2].map(() => new THREE.Vector3());
    for (let i = 0; i < p.count; i += 3) {
      for (let k = 0; k < 3; k++) { v[k].fromBufferAttribute(p, i + k); w[k].fromBufferAttribute(n, i + k); }
      f(v, w);
      for (let k = 0; k < 3; k++) { p.setXYZ(i + k, v[k].x, v[k].y, v[k].z); n.setXYZ(i + k, w[k].x, w[k].y, w[k].z); }
    }
  });
  return o;
}
/**
 * Méplats de clé fraisés sur une pièce de révolution, entre x0 et x1, aux angles af. R : rayon à cet endroit ; demi : demi-angle
 * du méplat, multiple du pas des facettes. Le profil doit avoir une marche fictive (xm - 4e-5, xm) au bout du méplat.
 */
function meplats(o, x0, x1, R, af, demi) {
  const h = R * Math.cos(demi), E = 1.4e-5;
  return retoucher(o, (v, w) => {
    let plats = 0, dir = 0;
    for (const p of v) {
      const r = Math.hypot(p.y, p.z);
      if (p.x < x0 - E || p.x > x1 + E || r < h - E) continue;
      for (const a of af) {
        const d = p.y * Math.cos(a) + p.z * Math.sin(a);
        if (d < h - E) continue;
        const k = h / d; p.y *= k; p.z *= k; plats++; dir = a;
      }
    }
    if (!plats) return;
    const n = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0]));
    if (n.lengthSq() < 1e-26) return;
    n.normalize();
    if (Math.abs(n.y * Math.cos(dir) + n.z * Math.sin(dir)) > 0.999) { for (const q of w) q.set(0, Math.cos(dir), Math.sin(dir)); } else if (Math.abs(n.x) > 0.9) { const s = Math.sign(n.x); for (const q of w) q.set(s, 0, 0); }
  });
}
/** Corps percé (perce d'outils.js), chaque triangle élargi de quelques microns : bouche les fentes entre colonnes, qui scintillaient. */
const perce = (...a) => retoucher(percer(...a), (v) => { const c = v[0].clone().add(v[1]).add(v[2]).divideScalar(3); for (const p of v) p.addScaledVector(p.clone().sub(c).normalize(), 6e-6); });
/** Fourche : deux joues prises dans un rond de rayon R, séparées d'une fente de demi-largeur g, percées des trous donnés (selon Z). */
function fourche(x0, x1, R, g, rg, xg, m, c = 0.001) {
  const ri = R * 0.3, t = Math.asin(g / R), n = 0.0002, mur = (a) => [[x0 - 1, a - t], [x1 + 1, a - t], [x1 + 1, a + t], [x0 - 1, a + t]];
  const o = percer([[x0, R - c], [x0 + c, R], [x1, R]], [[x0, ri], [x1, ri]], [mur(0), mur(PI), trou(xg, PI / 2, rg, R, 32), trou(xg, 1.5 * PI, rg, R, 32)], m, { seg: 64 });
  return retoucher(o, (v, w) => {
    let k = 0;
    for (const p of v) if (Math.hypot(p.y, p.z) < ri + n) { const s = Math.sign(p.z) || 1; p.set(p.x, (p.y / ri) * R, s * g); k++; }
    if (k === 3) for (const [i, q] of w.entries()) q.set(0, 0, -Math.sign(v[i].z));
  });
}
/** Plaque découpée dans le plan XY, d'épaisseur z0 → z1, arêtes cassées. trous : [[x, y, r], …]. */
function plaque(pts, z0, z1, m, trous = [], b = 0.0005) {
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const [x, y, r] of trous) { const h = new THREE.Path(); h.absarc(x, y, r, 0, TAU, true); s.holes.push(h); }
  const g = S.facesPlanes(new THREE.ExtrudeGeometry(s, { depth: z1 - z0 - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 28 }));
  g.translate(0, 0, z0 + b);
  return maille(g, m);
}
const arc = (x, y, r, a0, a1, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + ((a1 - a0) * i) / n; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
/** Contour d'une biellette : gros œil (x0, y0, r0) et petit bout (x1, y1, r1), réunis par leurs tangentes. */
function oeil(x0, y0, r0, x1, y1, r1) {
  const d = Math.hypot(x1 - x0, y1 - y0), a = Math.atan2(y1 - y0, x1 - x0), b = Math.acos((r0 - r1) / d);
  return [...arc(x0, y0, r0, a + b, a + TAU - b, 26), ...arc(x1, y1, r1, a - b, a + b, 14)];
}
/** Fil rond plié suivant une suite de points. */
const fil = (pts, r, m) => { const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'); return brin(c, pts.length * 5, r, m, 10); };
/** Marche fictive d'un profil : départ d'un méplat (voir meplats). */
const pas0 = (x, r) => [[x - 4e-5, r], [x, r]];

// ------------------------------------------------------------------ cotes par série (mm)
// D : chapeau, clapets, collet de l'axe ; Dc / Ri : boîtier de rappel ; Ds : épaulement ; bas : [fût, bague, col] du corps inférieur.
const N = {
  D: 56, Dc: 51.5, Ri: 22.6, Ds: 59.4, chap: 200, pal: [42, 30], but: 15, clap: 10.5, rond: 2.5, col: 28, sp: 46, ecr: 24, low: 80, ring: 14, ep: 20,
  dBas: [46.5, 55.4, 50.6], goujon: 14.6, axe: [12, 9], arb: 24, but2: 14, res: 52, fr: 16, spf: 27, nez: [19, 13, 20], bag: [14.6, 14], t: 9.2,
  gb: [0.5 * PO, 2 * PO], gp: [0.5 * PO, 1.5 * PO], port: 17,
  h: { ring: 40, port: 24, boit: 44, pivot: 72, tip: 142, p1: 151, p2: 251, fin: 289, top: 206 },
};
const B = {
  D: 42.5, Dc: 42.2, Ri: 18.2, Ds: 45.2, chap: 162, pal: [32, 26], but: 12, clap: 8.5, rond: 2.2, col: 22, sp: 37, ecr: 19, low: 62, ring: 11, ep: 18,
  dBas: [37.5, 42.4, 39.4], goujon: 11, axe: [7.4, 7.4], arb: 0, but2: 12, res: 38, fr: 13, spf: 22, nez: [15.4, 10.5, 15], bag: [14.2, 13], t: 7,
  gb: [0.375 * PO, 1.625 * PO], gp: [0.375 * PO, 1.25 * PO], port: 13,
  h: { ring: 34, port: 20, boit: 37, pivot: 54, tip: 106, p1: 113, p2: 188, fin: 237, top: 152 },
};
const H = {
  D: 73.5, Dc: 71.5, Ri: 31, Ds: 76.8, chap: 212, pal: [50, 30], but: 16, clap: 11.5, rond: 3, col: 34, sp: 54, ecr: 28, low: 92, ring: 17, ep: 20,
  dBas: [62, 72.4, 67], goujon: 16.6, axe: [15.4, 11.6], arb: 22, but2: 16, res: 58, fr: 18, spf: 34, nez: [25.4, 15, 22], bag: [14.6, 14], t: 11,
  gb: [0.5 * PO, 2.75 * PO], gp: [0.5 * PO, 2 * PO], port: 22, marche: 1.4,
  h: { ring: 48, port: 29, boit: 51, pivot: 86, tip: 162, p1: 171, p2: 281, fin: 340, top: 238 },
};
const P = {
  ...H, D: 98, Ds: 102, chap: 234, Dn: 74, pal: [66, 26], clap: 11, rond: 3, col: 26, sp: 57.15, ecr: 32, low: 96, ring: 14, ep: 25,
  dBas: [68, 76, 70.6], goujon: 19, axe: [15.4, 13], arb: 0, but: 16, res: 46, fr: 24, spf: 45, coll: 76, marche: 0,
};
const mince = { // corps supérieur à collerette mince : le boîtier descend jusqu'à elle, encoches ouvertes en bas (P042, P053, souterraines)
  B: { ring: 7, port: 24, boit: 8.5, pivot: 46, tip: 97, p1: 104, p2: 184, fin: 236, top: 146, g9: 15, mince: true },
  N: { ring: 8, port: 32, boit: 10, pivot: 56, tip: 118, p1: 127, p2: 221, fin: 262, top: 180, g9: 17, mince: true },
  H: { ring: 9, port: 36, boit: 11, pivot: 78, tip: 156, p1: 165, p2: 283, fin: 341, top: 242, g9: 20, mince: true },
};
export const SERIES = { B, N, NTW: { ...N, D: 60.5, Ds: 63.4 }, H, HTW: { ...H, D: 77, Ds: 80 }, P, mince };

/**
 * Tête OWL complète. c : série (SERIES) plus les réglages de la planche :
 *   refs : { nom: repère }, lien : L-Latch (biellettes) ou standard, sout : souterraine (joints rouges), teintes, spires.
 */
export function teteOwl(api, c) {
  const E = eclate(api), k = c.refs, h = c.h, mm = (x) => x * MM, P1 = [];
  const Dn = c.Dn ?? c.D, estP = c.serie === 'P', T = { corps: 'noir', boit: 'bruni', haut: 'bruni', chap: 'noir', axe: 'acier', palier: 'usine', res: 'ressort', ecrou: 'zingueJaune', cliq: 'noir', gp: 'noir', biel: 'noir', grais: 'inox', adapt: 'usine', ...c.teintes };
  const mis = (nom, o, opts) => { if (!k[nom]) throw new Error(`Repère manquant : ${nom}`); P1.push([k[nom], fondre(o), opts]); };
  const av = (o, x, y = 0, z = 0) => { o.position.set(o.position.x + x, o.position.y + y, o.position.z + z); return o; };
  let ord = 0; const suite = (rang) => ({ rang, ordre: -(ord++) });

  // ================================================================ bas : chapeau, soupape, palier, axe
  const C = mm(c.chap), R = mm(Dn / 2), Rb = mm(c.D / 2), rc = R - mm(estP ? 6 : 4.6), pal0 = C + mm(c.pal[0]), rs = mm(c.soup ?? (c.D < 50 ? 16 : 21));
  const xs = mm(estP ? 64 : 44), xb = xs + mm(7.6); // haut du corps de soupape, centre de la bille (portée de rayon 8)
  const nb = c.butees ?? [1, 1];
  // empilage au-dessus du palier
  let x = pal0; const cote = {};
  const buts = [];
  if (estP) { cote.con = [x, x + mm(24)]; x += mm(24); } else for (let i = 0; i < nb[0]; i++) { buts.push([x, x + mm(c.but)]); x += mm(c.but); }
  const pile = estP ? ['clapet', 'rondelle', 'clapet', 'rondelle'] : ['rondelle', 'clapet', 'rondelle', 'clapet'];
  cote.pile = pile.map((n) => { const e = mm(n === 'clapet' ? c.clap : c.rond), q = [n, x, x + e]; x += e; return q; });
  const col0 = x, col1 = x + mm(c.col), ec1 = col1 + mm(c.ecr), nord = estP ? mm(5) : 0, Z0 = ec1 + nord + mm(estP ? 0 : 1.5);
  const gouj = Z0 + mm(c.low * 0.42), U0 = Z0 + mm(c.low + c.ring + c.ep);
  // sous le palier : butée, ressort, écrou frein
  const pb = C - mm(c.pal[1]), b20 = pb - mm(c.but2 ?? c.but), rsp0 = b20 - mm(c.res), fr1 = rsp0 - mm(estP ? 3 : 0), fr0 = fr1 - mm(c.fr), bout = fr0 - mm(5);
  const ra = mm(c.axe[0]), rb = mm(c.axe[1]), xa = pb - mm(c.arb ? 2 : 0);

  // ---- écrou, axe
  const re = mm(c.goujon);
  const L1 = suite('B');
  const ecr = [ecrou(col1, ec1, mm(c.sp), re * 2 + 0.0002, T.ecrou)];
  const colR = mm((c.coll ?? c.D - 1.6) / 2), demi = PI / 6, xm = col0 + mm(c.col * 0.2);
  const collet = meplats(tour([[col0, ra * 0.9], [col0, colR - 0.001], [col0 + 0.001, colR], ...pas0(xm, colR), [col1 - 0.0012, colR], [col1, colR - 0.0012], [col1, re * 0.8]], T.axe, { seg: 72 }), xm, col1, colR, [(70 * PI) / 180, (250 * PI) / 180], demi);
  const pf = mm(1), axe = [
    collet,
    tour([[bout, 0], [bout, rb - 0.002], [bout + 0.0015, rb - pf], [rsp0 + 0.004, rb - pf], [rsp0 + 0.004, rb], [xa, rb], ...(ra > rb ? [[xa, ra - 0.0008], [xa + 0.0008, ra]] : []), [col0 + 0.0005, ra]], T.axe, { seg: 48 }),
    filet(bout + 0.001, rsp0 + 0.003, rb, { pas: 0.002, prof: pf, forme: 'v', m: T.axe, seg: 30 }),
    tour([[col1 - 0.0002, re - pf], [gouj - 0.003, re - pf], [gouj, re - 0.0035], [gouj, 0.0016], [gouj - 0.003, 0]], T.axe, { seg: 48 }),
    filet(col1 + 0.0015, gouj - 0.003, re, { pas: 0.0032, prof: pf, forme: 'v', m: T.axe, seg: 36 }),
  ];

  // ---- clapets, rondelles, butées
  const cl = (x0, x1) => { const e = x1 - x0, i = ra + 0.0002, o = Rb + 0.0002; return tour(adoucir([[x0, i + 0.001], [x0, i + (o - i) * 0.45, 0.001], [x0 + e * 0.14, i + (o - i) * 0.62, 0.001], [x0 + e * 0.14, o - 0.0012, 0.0016], [x0 + e * 0.3, o, 0.0014], [x1 - e * 0.3, o, 0.0022], [x1, o - e * 0.34, 0.002], [x1, i + 0.001], [x1 - 0.001, i], [x0 + 0.001, i]], 0, 3), 'jauneClapet', { creux: true, seg: 64 }); };
  const ro = (x0, x1) => tube(x0, x1, estP ? Rb - 0.001 : Rb - 0.0012, ra + 0.0003, 'inox', { c: 0.0004 });
  const but = (x0, x1, o = R * 0.93, i = ra) => [...butee(x0, x1, o - 0.0014, i + 0.0001, { n: 14 }), tube(x0 + 0.0002, x1 - 0.0002, o, o - 0.0013, 'usine', { c: 0.0005, seg: 72 })]; // cage extérieure pleine (photos p. 5 et 63)

  // ---- palier
  const rp = rc - 0.0001, prf = mm(1.2), pal = [];
  if (estP) { // P : palier en cuvette, deux butées dedans, graisseur sur le côté
    const xw = C + mm(24), g = trou(C + mm(9), PI / 2 + 0.5, 0.0042, R, 24);
    pal.push(perce([[pb, rp - prf - 0.001], [pb + 0.001, rp - prf], [C, rp - prf], [C, R - 0.001], [C + 0.001, R], [pal0 - 0.001, R], [pal0, R - 0.001]], [[pb, ra + 0.0004], [xw, ra + 0.0004], [xw, R - 0.0085], [pal0, R - 0.0085]], [g], T.palier));
    pal.push(filet(pb + 0.001, C - 0.001, rp, { pas: 0.004, prof: prf, m: T.palier, seg: 36 }));
  } else {
    const o = R - 0.0004, xp = C + mm(c.pal[0] * 0.62);
    pal.push(tour([[pb, rp - prf - 0.001], [pb + 0.001, rp - prf], [C - 0.002, rp - prf], [C, rp - prf - 0.0008], [C, o - 0.0006], [C + 0.0006, o], [xp, o], [xp + 0.0003, o - 0.0005], [xp + 0.0012, o - 0.0005], [xp + 0.0015, o], [pal0 - 0.0015, o], [pal0, o - 0.0015], [pal0, ra + 0.0012], [pal0 - 0.0008, ra + 0.0004], [pb + 0.0006, ra + 0.0004], [pb, ra + 0.001]], T.palier, { creux: true, seg: 72 }));
    pal.push(filet(pb + 0.001, C - 0.002, rp, { pas: 0.004, prof: prf, m: T.palier, seg: 36 }));
  }

  // ---- chapeau du tube intérieur : filet du tube en bas, soupape, orifices, cloison graissée, chambre des butées
  const web0 = xb + mm(14), web1 = web0 + mm(15), ch = Math.max(mm(12.6), R - mm(9)), nu = c.sout || estP ? 0 : mm(17);
  const cl0 = C - mm(76), cl1 = C - mm(46);
  const ext = estP
    ? [[0, Rb - 0.0012], [0.0012, Rb], [mm(48), Rb], [mm(58), R], ...pas0(cl0, R), [cl1, R], [cl1 + 4e-5, R], [C - 0.001, R], [C, R - 0.001]]
    : c.marche ? [[nu, R], [C * 0.36, R], [C * 0.36 + 0.002, R - mm(c.marche)], [C - 0.001, R - mm(c.marche)], [C, R - mm(c.marche) - 0.001]] : [[nu, nu ? R : R - 0.001], ...(nu ? [] : [[0.001, R]]), [C - 0.001, R], [C, R - 0.001]];
  const rt = Rb - mm(estP ? 7 : 3.8), xt = xs - mm(estP ? 34 : 24), int0 = [[0, rt], [xt, rt], [xt, rs], [xs + 0.001, rs], [xs + 0.001, ch], [web0, ch], [web0 + 0.003, 0.0032], [web1 - 0.004, 0.0032], [web1, rc], [C, rc]];
  const xg = (web0 + web1) / 2 - 0.0003, ag = PI / 2 + 0.75;
  const or = [0, 1, 2, 3].map((i) => trou(xb + 0.0005, 0.42 + (i * PI) / 2 + (c.sout ? 0.5 : 0), mm(c.D < 50 ? 5 : 6.4), R));
  const couper = (pr, a) => { const i = pr.findIndex((p) => p[0] >= a - 1e-9), [x0, r0] = pr[Math.max(0, i - 1)]; return pr[i][0] - a < 1e-6 ? pr.slice(i) : [[a, r0], ...pr.slice(i)]; };
  const chap = [perce(ext, couper(int0, nu), estP ? or : [...or, trou(xg, ag, 0.00415, R, 24)], T.chap, { seg: 72 })];
  if (estP) meplats(chap[0], cl0, cl1, R, [PI / 2, 1.5 * PI], (25 * PI) / 180); // plats de clé fraisés de la planche P053
  if (nu) chap.push(tour([[0, Rb - 0.0012], [0.0012, Rb], [nu, Rb], [nu, rt], [0, rt]], 'usine', { creux: true, seg: 72 }));
  chap.push(filet(0.001, Math.min(xt, mm(20)) - 0.001, rt - mm(1), { pas: 0.004, prof: mm(0.98), interne: true, m: nu ? 'usine' : T.chap, seg: 28 }));
  chap.push(filet(pb + 0.002, C - 0.002, rc - mm(1), { pas: 0.004, prof: mm(0.98), interne: true, m: T.chap, seg: 28 }));

  // ---- soupape : corps vissé, bille posée sur sa portée
  const ss = xs - mm(estP ? 30 : 22), cr = rs - 0.0001;
  const soup = [];
  if (estP) soup.push(perce([[ss - mm(8), cr * 0.8], [xs - mm(12), cr * 0.8], [xs - mm(10), cr], [xs + mm(18), cr], ], [[ss - mm(8), 0.0085], [xs - 0.003, 0.0085], [xs, 0.0088], [xs, 0.0135], [xs + mm(18), 0.0135]], [trou(xs + mm(21.5) - mm(6), 0, 0.0024, cr), trou(xs + mm(15.5), PI, 0.0024, cr)], T.chap));
  else {
    const bas = ss - mm(6), cx = xs - mm(13), fente = c.soupFendue;
    let corps = perce([[bas, cr * 0.76], [bas + 0.001, cr * 0.8], ...(fente ? [] : pas0(cx, cr * 0.8)), [cx + 0.0001, cr * 0.8], [cx + 0.0011, cr], [xs - 0.001, cr], [xs, cr - 0.001]], [[bas, 0.0098], [xs - 0.004, 0.0082], [xs - 0.0008, 0.008], [xs, 0.0092]], fente ? [0, PI].map((a) => lumiere(bas - 0.01, bas + 0.006, a, 0.007, cr * 0.8, 0.0005)) : [], T.chap);
    if (!fente) corps = meplats(corps, bas, cx, cr * 0.8, [PI / 2, 1.5 * PI], PI / 6);
    soup.push(corps, filet(cx + 0.002, xs - 0.001, cr + 0.0004, { pas: 0.002, prof: 0.0004, forme: 'v', m: T.chap }));
  }

  // ---- mise en vue du bas (rangée B, du haut vers le bas de la planche)
  if (estP) mis('nord', nordlock(ec1, Z0, re), { ...suite('H'), ordre: -900 });
  mis('ecrou', ecr, L1);
  mis('axe', axe, suite('B'));
  [...cote.pile].reverse().forEach(([n, x0, x1]) => mis(n, n === 'clapet' ? cl(x0, x1) : ro(x0, x1), suite('B')));
  if (estP) {
    const [x0, x1] = cote.con, i = ra + 0.0003;
    mis('conique', tour([[x0, i], [x0, mm(38)], [x0 + 0.001, mm(39)], [x1 - 0.004, Rb - 0.0015], [x1, Rb - 0.0015], [x1, i]], 'acierFonce', { creux: true, seg: 72 }), suite('B'));
    const xw = C + mm(24), e = mm(c.but);
    for (const j of [1, 0]) mis('butee', but(xw + j * (e + 0.0002), xw + j * (e + 0.0002) + e, R - 0.0087), suite('B'));
    mis('palier', pal, suite('B'));
    mis('graisseur', graisseur(C + mm(9), R - 0.0095, PI / 2 + 0.5, 'laiton'), { suit: k.palier, dec: [-0.03, -0.085, 0] });
    mis('butee', but(b20, pb, rc - 0.003, rb), suite('B'));
    mis('ressort', ressort(rsp0, b20, rb + 0.0062, 0.0036, 3, T.res), suite('B'));
    mis('rondFine', tube(fr1, rsp0, rb + 0.012, rb + 0.0003, 'inox', { c: 0.0004 }), suite('B'));
    mis('frein', [ecrou(fr0 + 0.005, fr1, mm(c.spf), rb * 2, 'usine'), tour([[fr0, rb], [fr0, rb + 0.0035], [fr0 + 0.0015, mm(c.spf) * 0.46], [fr0 + 0.005, mm(c.spf) * 0.48], [fr0 + 0.005, rb]], 'usine', { creux: true, seg: 48 }), tube(fr0 - 0.0004, fr0 + 0.004, rb + 0.003, rb, 'teflon', { c: 0.0003 })], suite('B'));
    mis('douille', tube(xs + mm(18.4 + 0.2), xs + mm(29), 0.0133, 0.0095, 'usine', { c: 0.0008 }), suite('B'));
    mis('bille2', bille(0.011, 'poli', [xb - 0.0004, 0, 0]), suite('B'));
    mis('soupape', soup, suite('B'));
    mis('gSoupape', av(goupille(0.00235, 1.75 * PO * 0.985, 'usine', { axe: 'y', spirale: true }), xs + mm(15.5)), { suit: k.soupape, dec: [0, -0.06, 0] });
    mis('chapeau', chap, suite('B'));
  } else {
    [...buts].reverse().forEach(([x0, x1]) => { if (c.buteesUnies) P1.but = [but(x0, x1), but(b20, pb, rc - 0.0008, rb)]; else mis('butee', but(x0, x1), suite('B')); });
    if (P1.but) mis('butee', P1.but, suite('B'));
    mis('palier', pal, suite('B'));
    if (!P1.but) mis(k.suspension ? 'suspension' : 'butee', but(b20, pb, Math.min(rc - 0.0008, rb + 0.0115), rb), suite('B'));
    const ri = rb + 0.0004, ff = mm(c.D < 50 ? 2.2 : 3), rm = ri + ff;
    mis('ressort', ressort(rsp0, b20, rm, ff, c.spires?.[1] ?? 4.5, T.res), suite('B'));
    const sf = mm(c.spf), co = fr0 + (fr1 - fr0) * 0.42; // écrou frein (Stover) : bout conique déformé
    mis('frein', [ecrou(co, fr1, sf, rb * 2, 'usine'), tour([[fr0, rb], [fr0, sf * 0.4], [fr0 + 0.001, sf * 0.42], [co, sf * 0.495], [co, rb]], 'usine', { creux: true, seg: 48 })], suite('B'));
    mis('chapeau', chap, suite('B'));
    mis('graisseur', graisseur(xg, R - 0.0118, ag, T.grais), { suit: k.chapeau, dec: [0, -mm(c.D * 0.5 + 10), 0.03] });
    mis('bille2', bille(0.011, 'poli', [xb, 0, 0]), suite('B'));
    mis('soupape', soup, suite('B'));
  }

  // ================================================================ corps inférieur
  ord = 100;
  const [d0, d1, d2] = c.dBas.map((d) => mm(d / 2)), xr0 = Z0 + mm(c.low), xr1 = xr0 + mm(c.ring), nz = c.nez.map(mm), bg = c.bag.map(mm);
  const bagHaut = U0 - nz[2] - (estP ? mm(24) : 0), bagBas = bagHaut - bg[1], xmp = Z0 + mm(c.low * 0.36);
  const rCav = mm(12.4), interieur = c.sout
    ? [[Z0, re + 0.0002], [gouj + 0.002, re + 0.0002], [gouj + 0.004, rCav], [U0 - nz[2], rCav], [U0 - nz[2], nz[0]], [U0, nz[0]]]
    : [[Z0, re + 0.0002], [gouj + 0.002, re + 0.0002], [gouj + 0.004, estP ? 0.0105 : rCav], ...(estP ? [[bagBas - mm(30), 0.0105], [bagBas - mm(30), bg[0] + 0.0001]] : [[bagBas, rCav], [bagBas, bg[0] + 0.0001]]), [U0 - nz[2] - 0.0005, bg[0] + 0.0001], [U0 - nz[2] - 0.0005, nz[0]], [U0, nz[0]]];
  const xport = Z0 + mm(c.low) - mm(c.low * 0.24), rport = mm(c.D < 50 ? 6.2 : Math.min(10, c.low * 0.105));
  const corpsBas = meplats(perce(
    [[Z0, d0 - 0.0012], [Z0 + 0.0012, d0], ...pas0(xmp, d0), [xr0 - 0.002, d0], [xr0, d1 - 0.0012], [xr0 + 0.0012, d1], [xr0 + mm(c.ring * 0.5), d1], [xr0 + mm(c.ring * 0.5) + 0.0006, d1 - 0.0012], [xr0 + mm(c.ring * 0.5) + 0.0022, d1 - 0.0012], [xr0 + mm(c.ring * 0.5) + 0.0028, d1], [xr1 - 0.0006, d1], [xr1, d1 - 0.0006], [xr1, d2], [U0 - 0.0008, d2], [U0, d2 - 0.0008]],
    interieur, [0, 1, 2, 3].map((i) => 0.42 + (i * PI) / 2).map((a) => lumiere(xport - rport * 1.25, xport + rport * 1.25, a, rport * 2, d0)), T.corps, { seg: 72 }), Z0 - 0.001, xmp - 3e-5, d0, [(70 * PI) / 180, (250 * PI) / 180], PI / 6);
  const basObj = [corpsBas, filet(Z0 + 0.001, gouj, re + 0.0002 - mm(1), { pas: 0.0032, prof: mm(0.98), interne: true, forme: 'v', m: T.corps }), filet(U0 - nz[2] + 0.002, U0 - 0.001, nz[0] - mm(1), { pas: 0.003, prof: mm(0.98), interne: true, m: T.corps, seg: 28 })];
  const epO = mm(c.Ds / 2), [epE, epI] = bouts([[xr1 + 0.0001, epO - 0.003], [xr1 + 0.0032, epO], [U0 - 0.0014, epO], [U0 - 0.0002, epO - 0.0012]], [[xr1 + 0.0001, d2 + 0.0002], [U0 - 0.0002, d2 + 0.0002]]), epaul = tour([...epE, ...epI.reverse()], c.sout || !estP ? 'noir' : 'acierFonce', { creux: true, seg: 80 });

  // ================================================================ étage souterrain : siège, joints à lèvre, raccord
  let V0 = U0;
  const parts = {};
  const mBag = estP ? 'usine' : 'noirClapet', bagueObj = (x0) => tour([[x0, 0.0098], [x0, bg[0] - 0.001], [x0 + 0.001, bg[0]], [x0 + bg[1] * 0.36, bg[0]], [x0 + bg[1] * 0.42, bg[0] - 0.0007], [x0 + bg[1] * 0.58, bg[0] - 0.0007], [x0 + bg[1] * 0.64, bg[0]], [x0 + bg[1] - 0.001, bg[0]], [x0 + bg[1], bg[0] - 0.001], [x0 + bg[1], 0.0112], [x0 + bg[1] - 0.002, 0.0098]], mBag, { creux: true, seg: 56 });
  const pistonObj = (xc, L, m) => [bille(0.0109, m, [xc, 0, 0]), tour([[xc + 0.009, 0.0052], [xc + 0.012, 0.0047], [xc + L - 0.006, 0.0047], [xc + L - 0.004, 0.0068], [xc + L - 0.001, 0.0068], [xc + L, 0.006], [xc + L, 0]], m, { seg: 36 })];
  const sousG9 = (xc) => V0 + mm(h.g9 - 1.5) - c.g9[0] / 2 - xc; // la tige s'arrête sous la goupille basse
  const nezFil = (x1, m) => filet(x1 - nz[2] + 0.001, x1 - 0.0012, nz[0] - 0.0001, { pas: 0.003, prof: mm(1), m, seg: 36 });
  if (c.sout) {
    const [cs, sj, La, rtu] = c.etage.map(mm), rj = epO + 0.0006, A0 = U0 + cs + 2 * sj + 0.0004, y1 = A0 + mm(22);
    const xcm = U0 + cs * 0.12, ca = Rb - 0.0006;
    parts.siege = [meplats(tour([[U0 - nz[2], nz[1] * 0.8], [U0 - nz[2], nz[0] - 0.002], [U0 - nz[2] + 0.001, nz[0] - mm(1.1)], [U0 - 0.001, nz[0] - mm(1.1)], [U0, nz[0] - mm(1.6)], [U0, ca - 0.0008], [U0 + 0.0008, ca], ...pas0(xcm + 0.001, ca), [U0 + cs - 0.0008, ca], [U0 + cs, ca - 0.0008], [U0 + cs, rtu], [y1 - mm(16), rtu], [y1 - mm(16), rtu - 0.001], [y1 - 0.001, rtu - 0.001], [y1, rtu - 0.002], [y1, 0.0092], [y1 - 0.004, 0.008], [U0 - nz[2] + 0.004, 0.008]], T.adapt, { creux: true, seg: 72 }), xcm + 0.001, U0 + cs, ca, [PI / 2 + 1, 1.5 * PI + 1], PI / 6), nezFil(U0, T.adapt), filet(y1 - mm(15), y1 - 0.001, rtu, { pas: 0.003, prof: mm(1), m: T.adapt, seg: 28 })];
    parts.joints = [0, 1].map((i) => { // joint à lèvre : large bague lisse aux bords arrondis (P081, photo p. 63), une gorge entre les deux
      const a = U0 + cs + 0.0002 + i * sj, b = a + sj - 0.0002, r = rj, c1 = Math.min(0.0062, (r - rtu) * 0.55);
      return tour(adoucir([[a, rtu + 0.0002], [a, r - c1 - 0.0006], [a + 0.0001, r - c1], [a + 0.0009, r - 0.0009, c1], [a + c1 + 0.0012, r], [b - c1 - 0.0012, r], [b - 0.0009, r - 0.0009, c1], [b - 0.0001, r - c1], [b, r - c1 - 0.0006], [b, rtu + 0.0002]], 0, 8), 'rougeJoint', { creux: true, seg: 72 });
    });
    const A1 = A0 + La, xbg = y1 + 0.0002; V0 = A1;
    const xmA = A0 + La * 0.42;
    parts.adapt = [meplats(perce([[A0, Rb - 0.0016], [A0 + 0.0012, Rb - 0.0004], ...pas0(xmA, Rb - 0.0004), [A1 - 0.001, Rb - 0.0004], [A1, Rb - 0.0014]], [[A0, rtu + 0.0001], [y1, rtu + 0.0001], [y1, Math.max(bg[0] + 0.0001, rtu - 0.001)], [xbg + bg[1] + 0.0004, bg[0] + 0.0001], [xbg + bg[1] + 0.004, Math.max(rCav, nz[1])], [A1 - nz[2] - 0.0002, Math.max(rCav, nz[1])], [A1 - nz[2] - 0.0002, nz[0]], [A1, nz[0]]], [], T.adapt), A0 - 0.001, xmA - 3e-5, Rb - 0.0004, [PI / 2 + 0.45, 1.5 * PI + 0.45], PI / 6), filet(A1 - nz[2] + 0.002, A1 - 0.001, nz[0] - mm(1), { pas: 0.003, prof: mm(0.98), interne: true, m: T.adapt, seg: 28 })];
    parts.bague = bagueObj(xbg);
    parts.piston = pistonObj(xbg + bg[1] + 0.0052, sousG9(xbg + bg[1] + 0.0052), 'noir');
  } else {
    parts.bague = bagueObj(bagBas);
    if (estP) parts.piston = pistonObj(bagHaut + 0.0052, sousG9(bagHaut + 0.0052), 'usine'); else parts.bille = bille(0.011, 'poli', [bagBas - 0.0052, 0, 0]);
    if (estP) parts.rInd = ressort(bagBas - mm(29.8), bagBas - 0.0002, 0.0118, 0.0021, 5, 'vertRessort');
  }

  // ================================================================ haut : corps supérieur, boîtier, cliquets, lance
  const X = (q) => V0 + mm(q), Rc = mm(c.Dc / 2), Ri = mm(c.Ri), Rh = Ri - 0.0003, t = mm(c.t), [gd, gl] = c.gb, rg = gd / 2, [pd, pl] = c.gp, rpv = pd / 2;
  const fz = PI / 2, bore = Math.min(Rh - mm(6.5), mm(c.D < 50 ? 10.4 : c.D < 65 ? 15.4 : 21)), rn = c.lien ? Ri - mm(c.D < 50 ? 5.4 : c.D < 65 ? 5.2 : 7.4) : Rh, xn = X(h.p1) - rg - mm(1);
  const bore2 = Math.min(bore, rn - mm(3.4)), Rf = h.mince ? Math.min(Rb, mm(c.D < 50 ? 21.8 : 36)) - 0.0002 : Math.min(Rb, mm(36.4)), Rr = Rc - 0.0002, top = X(h.top);
  const fl = mm(h.mince ? h.ring : 7), extH = [[V0 - nz[2], nz[0] - mm(1.8)], [V0 - nz[2] + 0.001, nz[0] - mm(1.1)], [V0 - 0.001, nz[0] - mm(1.1)], [V0, nz[0] - mm(1.4)], [V0, Rf - 0.0008], [V0 + 0.0008, Rf], [V0 + fl - 0.0008, Rf], [V0 + fl, Rf - 0.0008]];
  if (!h.mince) extH.push([V0 + fl, Rr], [X(h.ring) - 0.002, Rr], [X(h.ring), Rr - 0.002]);
  extH.push([h.mince ? V0 + fl : X(h.ring), Rh]);
  if (c.lien) extH.push([xn - 0.0014, Rh], [xn, Rh - 0.0014], [xn, rn]);
  extH.push([top - 0.0015, rn], [top, rn - 0.0015]);
  const intH = [[V0 - nz[2], nz[1]], [V0 + 0.002, nz[1]], [V0 + 0.004, Math.min(bore, Rh)], [xn - 0.002, bore], [xn, bore2], [top - mm(20), bore2], [top - mm(17), c.lien ? 0.0042 : 0.002], [top, c.lien ? 0.0042 : 0.002]];
  const w = 2 * t + 0.0012, port = mm(h.mince ? c.port * 0.72 : c.port) / 2, xpv = X(h.pivot), xti = X(h.tip), x1 = X(h.p1), x2 = X(h.p2);
  const trH = [
    ...[0, PI].map((a) => lumiere(xpv - rpv - mm(6), x1 + rg + mm(c.lien ? 3 : 14), a, w, Rh, 0.0025)),
    ...[fz, 3 * fz].flatMap((a) => [trou(xpv, a, rpv, Rh, 32), lumiere(x1 - rg - 0.0002, x1 + rg + mm(24), a, gd + 0.0004, rn), trou(X(h.port), a, port, h.mince ? Rh : Rr, 40)]),
    ...(h.mince ? [] : [0, PI].map((a) => trou(X(h.port), a, port, Rr, 40))),
  ];
  const court9 = c.g9 && c.g9[1] < 1.9 * Rh; // goupille plus courte que le corps : elle ne prend que lui (P081)
  if (c.g9) trH.push(...[0, PI].map((a) => (court9 ? trou(X(h.g9), a, (c.g9[0]) / 2, Rh, 28) : lumiere(X(h.g9) - (c.g9[0]) / 2 - 0.0002, X(h.g9) + mm(c.D < 50 ? 14 : 24), a, c.g9[0] + 0.0004, Rh))));
  if (!c.lien) trH.push(...[fz, 3 * fz].map((a) => trou(xpv + mm(c.D < 50 ? 17 : 23), a, mm(c.D < 50 ? 2.4 : 3), Rh, 24)));
  const haut = [perce(extH, intH, trH, T.haut, { seg: 60 }), nezFil(V0, T.haut)];

  // boîtier de rappel
  const cx0 = X(h.boit), cx1 = X(h.fin), un = c.encoche ?? 'U', Rn = Rc * 0.74, xU = cx1 - mm(un === 'U' ? c.Dc * 0.36 : 13);
  const U = (a) => { const lg = Rn; return [...Array.from({ length: 17 }, (_, i) => { const q = PI / 2 + (i * PI) / 16; return [xU + (cx1 - xU) * (1 + Math.cos(q)) , a + (lg * Math.sin(q)) / Rc]; }), [cx1 + 0.02, a - lg / Rc], [cx1 + 0.02, a + lg / Rc]]; };
  const trC = [
    ...(c.sout && un === 'U' ? [fz, 3 * fz] : [0, PI]).map((a) => (un === 'U' ? U(a) : lumiere(xU, cx1 + 0.03, a, Rc * 0.62, Rc, 0.002))), // souterraine : bouche ouverte du côté des goupilles (photo p. 63)
    ...[0, PI].flatMap((a) => [lumiere(xpv + mm(c.D < 50 ? 3 : 5), xti + mm(4), a, w + 0.0006, Rc, 0.003)]),
    ...[fz, 3 * fz].flatMap((a) => [trou(x1, a, rg, Rc, 32), trou(x2, a, rg, Rc, 32)]),
  ];
  if (h.mince) trC.push(...[fz, 3 * fz].map((a) => lumiere(cx0 - 0.03, X(h.port) + port + 0.002, a, port * 2.3, Rc, 0.003)));
  if (c.g9 && !court9) trC.push(...[0, PI].map((a) => trou(X(h.g9), a, (c.g9[0]) / 2, Rc, 24)));
  if (c.trou2) trC.push(...[fz, 3 * fz].map((a) => trou(x2 + mm(c.D < 50 ? 17 : 22), a, rg * 0.9, Rc, 28)));
  const boit = [perce([[cx0, Rc - 0.0012], [cx0 + 0.0012, Rc], [cx1 - 0.0012, Rc], [cx1, Rc - 0.0012]], [[cx0, Ri + 0.0008], [cx0 + 0.0008, Ri], [cx1 - 0.0008, Ri], [cx1, Ri + 0.0008]], trC, T.boit, { seg: 72 })];
  boit.push(aretesTrous(trC, Rc, T.boit, { l: 0.0008, x0: cx0, x1: cx1 }));
  if (c.sout) boit.push(marque('FORDIA', x2 - mm(c.Dc * 0.8), Rc, fz, mm(c.Dc * 0.36), { couleur: '#d8bf7a', police: '800 {h}px Arial, sans-serif' }));

  // cliquet : dans le plan XY, z ≥ 0 ; le second est tourné d'un demi-tour autour de l'axe
  const yT = epO + mm(2.6), r0 = Math.min(rpv + mm(c.D < 50 ? 4 : 5.4), Rh - 0.001), yk = c.lien ? rg + mm(c.D < 50 ? 6.6 : 9.4) : 0, rk = mm(c.D < 50 ? 3.7 : 5), xk = xti + mm(0.5), z0 = 0.0002;
  const ang = Math.atan2(yk || Ri * 0.5, xti - xpv);
  const cliquet = () => {
    const dos = arc(xpv, 0, r0, PI / 2 + ang * 1.2, 1.5 * PI + ang, 18), ram = [[xti - mm(c.D < 50 ? 30 : 38), Rc - 0.001], [xti - mm(c.D < 50 ? 15 : 21), yT], [xti - 0.001, yT], [xti, yT - 0.001]];
    const inn = [xpv + r0 * Math.sin(ang), -r0 * Math.cos(ang)];
    if (c.lien) {
      const xe = xk - rk - 0.0005, yi = yk - rk;
      const corps = plaque([...ram.slice().reverse(), ...dos, [xe, yi], [xe, yk + rk + 0.0006], [xti, yk + rk + 0.0006]], z0, t, T.cliq, [[xpv, 0, rpv + 0.0002]]);
      const lang = plaque([[xe - 0.004, yi + 0.0006], [xk, yi], ...arc(xk, yk, rk, -PI / 2, PI / 2, 12), [xk, yk + rk + 0.002], [xe - 0.004, yk + rk + 0.002]], z0, t / 2 - 0.0002, T.cliq, [[xk, yk, rk * 0.52]], 0.0003);
      return [corps, lang];
    }
    const e = mm(c.D < 50 ? 7 : 10), xq = xti - mm(c.D < 50 ? 13 : 17), yq = yT - e; // doigt du haut et creux arrondi où pousse la branche du ressort
    return [plaque([...ram.slice().reverse(), ...dos, [xq - mm(6), Math.max(yq - mm(7) - Math.max(0, yT - mm(33)), 0.0005)], ...arc(xq + mm(1), yq, mm(5), -PI * 0.62, -0.05, 8), [xq + mm(6.2), yq], [xti, yq + mm(1)]], z0, t, T.cliq, [[xpv, 0, rpv + 0.0002]]), inn && null];
  };
  const demiTour = (l) => { const g = new THREE.Group(); g.add(...l.flat().filter(Boolean)); g.rotation.x = PI; return g; };
  const bielle = () => [plaque(oeil(x1, 0, rg + mm(c.D < 50 ? 2.6 : 3.4), xk, yk, rk), t / 2 + 0.0001, t, T.biel, [[x1, 0, rg + 0.0001]], 0.0004), av(new THREE.Mesh(new THREE.CylinderGeometry(rk * 0.5, rk * 0.5, t / 2, 24).rotateX(PI / 2), M(T.biel)), xk, yk, t / 4 + 0.0004)];

  // lance articulée et sa base : pivot en xq
  const xq = cx1 + mm(33), sh = cx1 + mm(un === 'U' ? -5 : 4), rl = 0.0143, gf = 0.0056, ro2 = Ri - 0.0003, bb = x2 - mm(c.D < 50 ? 19 : 21), F = xq + 0.013;
  const dEp = ro2 - Math.max(0.0148, ro2 - mm(8)), ep5 = un === 'U' ? [[sh - mm(9), ro2], [sh - mm(5), ro2 - dEp * 0.14], [sh - mm(2), ro2 - dEp * 0.45], [sh, ro2 - dEp]] : [[sh - 0.002, ro2], [sh, ro2 - 0.002]]; // épaule arrondie, en retrait dans l'échancrure (photo p. 63)
  const base = [
    perce([[bb, ro2 - 0.001], [bb + 0.001, ro2], ...ep5], [[bb, ro2 - mm(5)], [x2 + rg + mm(9), ro2 - mm(5)], [x2 + rg + mm(13), 0.004], [sh, 0.004]], [fz, 3 * fz].map((a) => lumiere(c.baseFendue ? bb - 0.02 : x2 - rg - mm(9), x2 + rg + 0.0002, a, gd + 0.0005, ro2, rg)), T.corps, { seg: 72 }),
    tour([[sh - 0.0002, 0], [sh - 0.0002, 0.0147], [sh + 0.0012, 0.0136], [xq - 0.0165, 0.0136], [xq - 0.0155, 0.0126], [xq - 0.0155, 0]], T.corps, { seg: 56 }),
    plaque([[xq - 0.0175, -0.0126], [xq + 0.001, -0.0126], [xq + 0.0068, -0.0085], [xq + 0.0068, -0.0052], [xq + 0.0098, -0.0052], [xq + 0.0066, 0], [xq + 0.0098, 0.0052], [xq + 0.0068, 0.0052], [xq + 0.0068, 0.0085], [xq + 0.001, 0.0126], [xq - 0.0175, 0.0126]], -gf + 0.0002, gf - 0.0002, T.corps, [[xq, 0, 0.0056]]),
  ];
  const yb = xq + 0.041, lance = [
    fourche(xq - 0.0125, F, rl, gf, 0.00557, xq, T.corps),
    tour(adoucir([[yb, 0], [yb, 0.005], [F, 0.005], [F, rl], [xq + 0.0225, rl, 0.0012], [xq + 0.0335, 0.0074, 0.003], [xq + 0.0455, 0.0072, 0.001], [xq + 0.0462, 0.0108, 0.0006], [xq + 0.049, 0.0108, 0.001], [xq + 0.0685, 0.0016, 0.0014], [xq + 0.0702, 0]], 0, 5), T.corps, { seg: 72 }),
  ];
  const plon = retoucher(barre(xq + 0.0066, xq + 0.0235, 0.0048, T.corps, { c: 0.0004, seg: 40 }), (v, n) => { // bout en biseau dans le cran de la base
    let q = 0; for (const p of v) if (p.x < xq + 0.0072) { p.x = xq + 0.0068 + Math.abs(p.y) * 0.62; q++; }
    if (q === 3) for (const [i, o] of n.entries()) o.set(-0.85, Math.sign(v[i].y + v[(i + 1) % 3].y + v[(i + 2) % 3].y) * 0.53, 0);
  });

  // ================================================================ mise en vue du haut (rangée H, de la lance au corps inférieur)
  ord = 0;
  const pin = (r, L, xx, axe, m = T.gp, spirale = false) => av(goupille(r, L * 0.995, m, { axe, spirale }), xx), dy = Rc * 2;
  mis('lance', lance, suite('H'));
  mis('rLance', ressort(xq + 0.0237, yb - 0.0002, 0.0039, 0.0006, 8, 'ressort', { rad: 6, tour: 20 }), suite('H'));
  mis('plongeur', plon, suite('H'));
  mis('base', base, suite('H'));
  mis('gLance', pin(0.0055, PO, xq, 'z', T.gp, true), { suit: k.base, dec: [0, 0.055, 0.02] });
  mis('boitier', boit, suite('H'));
  for (const q of [x2, x1]) mis('gBoitier', pin(rg - 0.00005, gl, q, 'z', T.gb ?? T.gp, c.spirale), { suit: k.boitier, dec: [0, Rc + 0.035, 0.03] });
  if (c.g9) mis('gBas', pin((c.g9[0]) / 2 - 0.00005, c.g9[1], X(h.g9), 'y', T.gp, c.spirale), { suit: k.boitier, dec: [-0.022, court9 ? Rc + 0.045 : dy + 0.035, 0] });
  if (c.lien) {
    const rw = Ri - mm(1.6), e = mm(3.4), v = vis(0.375 * PO, 0.75 * PO * 0.97, 0.0143, 0.0061, 'usine'); v.position.x = top + e;
    mis('vis', v, suite('H'));
    mis('rondCliq', tour([[top + 0.0001, 0.005], [top + 0.0001, rw - 0.0006], [top + 0.0006, rw], [top + e - 0.0006, rw], [top + e, rw - 0.0006], [top + e, 0.005]], 'usine', { creux: true, seg: 64 }), suite('H'));
    const f = mm(c.D < 50 ? 0.95 : c.D < 65 ? 1 : 1.5);
    mis('rCliquet', ressort(x1 + rg, top, (rn + 0.0004 + f + rw) / 2, f, c.spires?.[0] ?? 8, 'ressort', { rad: 7, tour: 22 }), suite('H'));
  } else { // ressort de torsion : enroulé sur la goupille basse du boîtier, une branche dans le creux de chaque cliquet
    const f = mm(c.D < 50 ? 0.9 : 1.2), rr = rg + f + mm(0.5), pts = [], xf = xti - mm(c.D < 50 ? 13 : 17), yf = yT - mm(c.D < 50 ? 7 : 10) - mm(3.6), tz = t * 0.55;
    const a1 = PI * 0.72, tours = 3, n = 60;
    pts.push([xf - 0.001, yf - 0.001, tz], [(xf + x1) / 2 - 0.002, (yf + rr) / 2 + 0.001, tz * 0.95]);
    for (let i = 0; i <= n; i++) { const u = i / n, a = a1 - u * (tours * TAU - (TAU - 2 * a1) + 0 * PI); pts.push([x1 + rr * Math.cos(a), rr * Math.sin(a), tz * (0.75 - 1.5 * u)]); }
    pts.push([(xf + x1) / 2 - 0.002, -(yf + rr) / 2 - 0.001, -tz * 0.95], [xf - 0.001, -yf + 0.001, -tz]);
    mis('rCliquet', fil(pts, f, 'ressort'), suite('H'));
  }
  mis('haut', haut, suite('H'));
  const dl = Rc + 0.03;
  mis('cliquet', cliquet(), { suit: k.haut, dec: [-0.01, dl, 0] });
  mis('cliquet', demiTour(cliquet()), { suit: k.haut, dec: [-0.01, -dl, 0] });
  if (c.lien) { mis('biellette', bielle(), { suit: k.haut, dec: [0.045, dl + 0.01, 0] }); mis('biellette', demiTour(bielle()), { suit: k.haut, dec: [0.045, -dl - 0.01, 0] }); }
  mis('gPivot', pin(rpv - 0.00005, pl, xpv, 'z'), { suit: k.haut, dec: [-mm(h.pivot) + 0.002, Rc + 0.045, 0.02] });
  if (c.sout) {
    mis('piston', parts.piston, suite('H')); mis('bague', parts.bague, suite('H')); mis('adaptateur', parts.adapt, suite('H'));
    mis('joint', parts.joints[1], suite('H')); mis('joint', parts.joints[0], suite('H')); mis('siege', parts.siege, suite('H'));
    // planches souterraines : l'épaulement et le corps inférieur ouvrent la seconde colonne
    mis('epaulement', epaul, { rang: 'B', ordre: 20 }); mis('corpsBas', basObj, { rang: 'B', ordre: 10 });
  } else if (estP) {
    mis('piston', parts.piston, suite('H')); mis('epaulement', epaul, suite('H')); mis('bague', parts.bague, suite('H')); mis('rInd', parts.rInd, suite('H')); mis('corpsBas', basObj, suite('H'));
  } else {
    mis('epaulement', epaul, suite('H')); mis('bague', parts.bague, suite('H')); mis('bille', parts.bille, suite('H')); mis('corpsBas', basObj, suite('H'));
  }
  P1.forEach(([ref, o, opts]) => E.part(ref, o, opts));
  const vides = Array.from({ length: Math.ceil((c.Dc * 0.95 + 18) / 22) }, (_, i) => `v${i}`);
  E.poser(['H', ...vides, 'B'], { ecart: 0.018, axe: 'H' });
  return { view: { ...VUE, anchors: { shoulder: xr1, latch: (xpv + xti) / 2, top: xq + 0.0702 } } };
}

/** Paire de rondelles Nord-lock : deux bagues striées en vis-à-vis. */
function nordlock(x0, x1, r) {
  const e = (x1 - x0) / 2, o = r + 0.0085, g = [];
  for (const [a, b] of [[x0, x0 + e], [x0 + e, x1]]) g.push(tube(a + 0.0001, b - 0.0001, o, r + 0.0004, 'inox', { c: 0.0003 }));
  for (let i = 0; i < 24; i++) { const d = new THREE.Mesh(STRIE, M('usine')), q = new THREE.Group(); d.position.set(x1 - 0.0001, r + 0.0045, 0); q.add(d); q.rotation.x = (i * TAU) / 24; g.push(q); }
  return g;
}
const STRIE = new THREE.BoxGeometry(0.0004, 0.007, 0.0012);
