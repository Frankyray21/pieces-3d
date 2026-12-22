// Cotes et petites formes communes du carrousel de 6 pi. Repère de P108, P136, P114, P116, P090 : axe du barillet x = z = 0, dessous de la
// plaque du bas y = 0, orientation montée (X avant, Z vers le mât). Cotes : élévation de P108 (300 px/m) et plan de P118 (349 px/m) ; RELEVE.md.
import { S, G, T, V, PI, THREE, fondre, arc, rad, versAxe } from '../outils.js';
import { alleger, boulon, poser as poserL, ty, tz, tx, bague, disque, hss, soud, rondelle } from '../mat-std/leger.js';
import { ori, ecrou, avance } from '../mat-tvk/commun.js';
import { brideP } from '../mat-std/commun.js';
export { S, G, T, V, PI, THREE, fondre, arc, rad, versAxe, alleger, boulon, ty, tz, tx, bague, disque, hss, soud, rondelle, ori, ecrou, avance, brideP };

/** Barillet et bras : A = axe de l'arbre du bras (x, z) ; hauteurs des plaques, brides, moyeux ; vérins des bras. */
export const K = {
  A: [0.517, 0.032], L: 0.518, th: Math.atan2(0.032, 0.517), ep: 0.0167, yh: 2.017, couv: 2.103, jupe: 0.232, Re: 0.3, Ri: 0.205, Rp: 0.2525, rp: 0.046,
  brides: [0.39, 1.3283, 1.63], joints: [0.5867, 1.1417], moteur: [-0.11, -0.143], bras: [-0.048, 2.15],
  v5: { a: [-0.063, 0.117], b: [0.4088, 0.101], y: [-0.071, 2.173] }, v2: { a: [0.1107, -0.0413], b: [0.6011, -0.0645], y: 2.23 },
  mors: [0.5825, 1.434], butee: [0.3435, -0.077, 2.15, -0.048], cap: rad(139), pince: [0.32, -0.093], face: 0.39, stinger: [-0.511, 0.208], banc: [-0.338, 2.1, 0.067],
};
/** Angle du logement servi par la pince (au repos du bras), d'où la phase des étoiles. */
export const PRISE = (() => { const c = Math.cos(K.cap), s = Math.sin(K.cap), [u, v] = K.pince; return [K.A[0] + u * c + v * s, K.A[1] + u * s - v * c]; })();
export const PHASE = Math.atan2(PRISE[1], PRISE[0]);

/** Poseur d'un assemblage : p(rep, objets, éclaté) ; p.n(rep, [objets], éclaté ou fonction) = un exemplaire par objet, un seul maillage dans la machine. */
export function poseur(api, o = {}) {
  const e = !!o.ensemble; alleger(e);
  const p = (r, ob, ec = [0, 0, 0], k) => api.part(r, fondre(ob), ec, k ? { noLabel: true } : {});
  p.n = (r, l, ec = [0, 0, 0]) => { const f = typeof ec === 'function' ? ec : () => ec; if (e) p(r, l, f(0)); else l.forEach((q, i) => p(r, q, f(i), i)); };
  /** Boulons : pts = [[position, sens d'enfoncement]…] ; repères de la vis et de la rondelle ; éclaté à l'opposé du sens. */
  p.b = (rv, rr, pts, d, L, k = 0.12, jeu = 0, base = [0, 0, 0]) => {
    const b = pts.map(([q, s]) => boulon(q, s, d, L, { e, jeu, rond: d * 0.13 })), ec = (f) => (i) => V(pts[i][1]).normalize().multiplyScalar(-f).add(V(base)).toArray();
    p.n(rv, b.map((x) => x.vis), ec(k)); if (rr) p.n(rr, b.map((x) => x.rond), ec(k * 0.7));
  };
  p.sub = (r, id, pos, rot, ec, opts = {}, k) => { const s = poserL(api, id, pos, rot, { ...o, ...opts, ensemble: e }); api.part(r, s, ec, k ? { noLabel: true } : {}); return s; };
  p.e = e; return p;
}
/** Paroi cylindrique d'axe Y : rayon extérieur r, épaisseur t, angles (degrés), hauteurs. */
export const mur = (r, t, a0, a1, y0, y1, m = 'rougeMRI', e = false) => { const n = Math.max(3, Math.ceil(Math.abs(a1 - a0) / (e ? 12 : 4))); return ty([...arc(0, 0, r, a0, a1, n), ...arc(0, 0, r - t, a1, a0, n)], y1 - y0, m, { y: (y0 + y1) / 2 }); };
/** Tourne un point (u, v) : u le long de l'angle a (de X vers Z), v à +90 degrés de X vers −Z. */
export const uv = (o, a, u, v) => [o[0] + u * Math.cos(a) + v * Math.sin(a), o[1] + u * Math.sin(a) - v * Math.cos(a)];
/** Cannelure : contour denté. */
export const dents = (R, r, n = 10) => Array.from({ length: n }, (_, i) => { const a = (i / n) * 2 * PI, k = PI / n; return [[r, -k * 0.98], [R, -k * 0.52], [R, k * 0.52], [r, k * 0.98]].map(([q, d]) => [q * Math.cos(a + d), q * Math.sin(a + d)]); }).flat();
/** Collier P (CP001250) vissé : pied au point p, vis selon n, boucle d'axe ax. */
export const collierP = (r, e, p, n, ax, m = 'zinc') => { const x = V(n).cross(V(ax)); return ori(brideP(r, e, m), p, n, x.toArray()); };
/** Goupille à patte (CX016274) : axe Ø1 po × 3 po, patte en goutte avec boutonnière ; portée y = 0, tige vers −Y, patte vers +X. */
export function goupille(e) {
  const pat = []; for (let i = 0; i <= 12; i++) { const a = rad(100 + (i / 12) * 160); pat.push([Math.cos(a) * 0.021, Math.sin(a) * 0.021]); } for (let i = 0; i <= 8; i++) { const a = rad(-80 + (i / 8) * 160); pat.push([0.031 + Math.cos(a) * 0.0125, Math.sin(a) * 0.0125]); }
  return G(ty(pat, 0.0063, 'zinc', { y: 0.0032, trous: e ? [] : [[0.032, 0, 0.0052], [0, 0, 0.009]] }), S.lathe([[0, -0.0765], [0.0098, -0.0765], [0.0127, -0.071], [0.0127, 0], [0.009, 0.002], [0, 0.002]], 'steel', { seg: e ? 12 : 28 }));
}
/** Graisseur 1/8 NPT le long de +Y. */
export const graisseur = (e) => G(T(S.nut(0.0111, 0.006, 'zinc'), [0, 0.003, 0]), S.lathe([[0.004, 0.006], [0.0042, 0.009], [0.0024, 0.0105], [0.0033, 0.0125], [0.002, 0.0145], [0, 0.0147]], 'zinc', { seg: e ? 6 : 14 }));
