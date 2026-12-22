// Pièces répétées du bras GA035 : boulonnerie, axes, bagues, moteurs, frein, couronne WDH300, blocs. Une géométrie par pièce,
// clonée ensuite. Sauf mention, axe +Y et pied à l'origine.
import { S, G, T, C, V, THREE, geoDe, fondre, versAxe, arc, prise, tz as tz0, tx as tx0 } from '../commun.js';

const cache = new Map();
export const memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k).clone(); };
/** Pose un objet d'axe +Y au point p, vers n. */
export const vers = (o, p, n) => { const g = G(o); versAxe(p, n).decompose(g.position, g.quaternion, g.scale); return g; };
const boulon = (d, L) => memo(`b${d}:${L}`, () => {
  const h = d * 0.64, s = d * 0.866, r = d / 2;
  return fondre(S.lathe([[r, 0], [s, 0], [s, h * 0.8], [s * 0.84, h], [0, h]], 'zinc', { seg: 6 }),
    S.lathe([[0, -L], [r * 0.86, -L], [r, -L + r * 0.4], [r, 0]], 'zinc', { seg: 6 }));
});
const ecrou = (d) => memo(`e${d}`, () => fondre(S.lathe([[r0(d), 0], [d * 0.82, 0], [d * 0.866, d * 0.06], [d * 0.866, d * 0.76], [d * 0.74, d * 0.84], [r0(d), d * 0.84], [r0(d), 0]], 'zinc', { seg: 6 })));
const r0 = (d) => d * 0.46;
const rondelle = (d, re, t) => memo(`r${d}:${re}:${t}`, () => fondre(T(S.lathe([[re, 0], [re, t], [d * 0.53, t]], 'zinc', { seg: 11 }), [0, 0, 0])));
const grower = (d) => memo(`g${d}`, () => { const t = d * 0.2, re = d * 0.8; return fondre(S.lathe([[re, 0], [re, t], [d * 0.53, t]], 'steel', { seg: 9 })); });
/**
 * Boulon posé : face d'appui p, tête vers n. refs : v (vis), g (grower), r (rondelle), puis e, re, ge côté écrou.
 * serre : épaisseur serrée (place de l'écrou).
 */
export function fixer(api, refs, p, n, d, L, { serre = 0, large = 1.35, ecl = 1, dirEcl = null } = {}) {
  const N = V(n).normalize(), at = (s) => V(p).addScaledVector(N, s), t = Math.max(0.0028, d * 0.13), E = (k) => (dirEcl ? V(dirEcl).multiplyScalar(k * ecl) : N.clone().multiplyScalar(k * ecl)).toArray();
  let s = 0;
  if (refs.r) { api.part(refs.r, vers(rondelle(d, d * large, t), at(s), N), E(0.05), { noLabel: true }); s += t; }
  if (refs.g) { api.part(refs.g, vers(grower(d), at(s), N), E(0.07), { noLabel: true }); s += d * 0.2; }
  if (refs.v) api.part(refs.v, vers(boulon(d, L + s), at(s), N), E(0.11));
  if (!refs.e) return;
  const M = N.clone().negate(), bt = (k) => V(p).addScaledVector(N, -serre - k), F = (k) => M.clone().multiplyScalar(k * ecl).toArray();
  s = 0;
  if (refs.re) { api.part(refs.re, vers(rondelle(d, d * large, t), bt(s), M), F(0.05), { noLabel: true }); s += t; }
  if (refs.ge) { api.part(refs.ge, vers(grower(d), bt(s), M), F(0.07), { noLabel: true }); s += d * 0.2; }
  api.part(refs.e, vers(ecrou(d), bt(s), M), F(0.1));
}
export const ecrouPose = (d, p, n) => vers(ecrou(d), p, n);
/** Vis d'un seul maillage (hors liste). */
export const visFond = (pts, n, d, L = d) => fondre(...pts.map((p) => vers(boulon(d, L), p, n)));

/** Bague : rayons, longueur, axe Z, centrée . */
export const bague = (re, ri, L, m = C.acier) => memo(`bg${re}:${ri}:${L}`, () => {
  const h = L / 2, c = 0.0025;
  return T(S.lathe([[ri + c, -h], [re - c, -h], [re, -h + c], [re, h - c], [re - c, h], [ri + c, h], [ri, h - c], [ri, -h + c], [ri + c, -h]], m, { axis: 'z', seg: 24 }));
});
/** Graisseur 1/8 po, axe +Y. */
export const graisseur = () => memo('gr', () => fondre(S.lathe([[0, 0], [0.0062, 0], [0.0062, 0.006], [0, 0.006]], 'zinc', { seg: 6 }), S.lathe([[0.0036, 0.006], [0.0036, 0.011], [0.0026, 0.013], [0.0036, 0.016], [0.0024, 0.019], [0, 0.0195]], 'brass', { seg: 10 })));
/** Pastille d'arrêt GP0201 : disque percé de quatre trous, axe Z, face extérieure vers +Z, posée sur z = 0. */
export const pastille = (r = 0.07) => memo(`pa${r}`, () => T(S.extrude(arc(0, 0, r, 0, 360, 30).slice(0, -1), 0.014, C.rouge, { holes: [[0, 0, 0.008]] }), [0, 0, 0.007]));
/** Plaque en goutte des axes GA037, GA041, GA042, GA043 : trou central, encoche de la vis ; a = direction de l'encoche. */
const goutte = (R, L) => { // pointe vers +X, encoche ouverte
  const p = arc(0, 0, R, 62, 298, 20), w = 0.0075;
  return [...p, [L, -0.017], [L, -w], ...arc(L - 0.022, 0, w, 270, 90, 6), [L, w], [L, 0.017]];
};
/** Axe à plaque en goutte : axe Z, plaque côté z = zp (signe s), arrêt au bout opposé z0. r : rayon ; a : angle de l'encoche. */
export function axeGoutte(r, zp, z0, a = 0, { R = r * 1.55, L = 0.075 } = {}) {
  const s = Math.sign(zp - z0), t = 0.012, len = Math.abs(zp - z0);
  const tige = S.lathe([[0, 0], [r * 0.5, 0], [r * 0.56, 0.002], [r * 0.56, 0.018], [r - 0.003, 0.02], [r, 0.023], [r, len]], C.acier, { axis: 'y', seg: 32 });
  const pl = T(S.extrude(goutte(R, L), t, C.zinc, { holes: [[0, 0, r * 0.45]] }), [0, 0, zp + (s * t) / 2], [0, 0, a]);
  return G(T(G(tige), [0, 0, z0], [s * Math.PI / 2, 0, 0]), pl);
}
export const encoche = (a, L = 0.075) => [Math.cos(a) * (L - 0.022), Math.sin(a) * (L - 0.022)];
/** Losange GP0204 (bride à deux vis), axe Z, épaisseur ep, trou central ; a : angle du grand axe. */
export const losange = (a, z, ep = 0.012, e = 0.052) => T(S.extrude([...arc(0, 0, 0.036, 50, 130, 8), ...arc(-e, 0, 0.017, 110, 250, 8), ...arc(0, 0, 0.036, 230, 310, 8), ...arc(e, 0, 0.017, 290, 430, 8)], ep, C.rouge, { holes: [[0, 0, 0.012]] }), [0, 0, z], [0, 0, a]);

/** Moteur hydraulique HBJ-24 : bride à y = 0, corps vers +Y, orifices du côté +X. Rm : rayon. */
export const HBJ = { L: 0.158, ports: [[0.056, 0.047, 0], [0.056, 0.083, 0]] };
export const moteurHBJ = () => memo('hbj', () => {
  const r = 0.047, n = C.noir, o = [
    S.lathe([[0, 0], [0.036, 0], [0.036, 0.012], [0.041, 0.02], [0.041, 0.03], [r, 0.034], [r, 0.098], [r * 0.95, 0.1], [r, 0.102], [r, 0.121], [r * 0.95, 0.123], [r, 0.125], [r, 0.146], [r - 0.004, 0.15], [0, 0.15]], n, { seg: 24 }),
    // Bride à deux oreilles (selon Z) et fentes.
    T(S.extrude([...arc(0, 0, 0.043, 40, 140, 10), ...arc(-0.04, 0, 0.012, 110, 250, 6), ...arc(0, 0, 0.043, 220, 320, 10), ...arc(0.04, 0, 0.012, 290, 430, 6)], 0.012, n), [0, 0.006, 0], [Math.PI / 2, 0, Math.PI / 2]),
    T(S.box(0.022, 0.078, 0.05, n, { r: 0.006 }), [0.045, 0.065, 0]),
  ];
  for (const p of HBJ.ports) o.push(S.lathe([[0.0085, 0], [0.0135, 0], [0.0135, 0.0015], [0.0085, 0.0015], [0.0085, 0]], 'steel', { axis: 'x', seg: 16, pos: [0.0555, p[1], p[2]] }));
  for (let i = 0; i < 7; i++) { const a = (i / 7) * 2 * Math.PI; o.push(T(boulon(0.008, 0.004), [Math.cos(a) * 0.036, 0.15, Math.sin(a) * 0.036])); }
  o.push(...[-1, 1].map((s) => T(boulon(0.0095, 0.012), [0, 0.012, s * 0.04])));
  return fondre(...o);
});
/** Frein multidisque White 620 : même axe, bride à y = 0, orifice de desserrage côté +X. */
export const FREIN = { L: 0.086, port: [0.0515, 0.052, 0] };
export const freinWhite = () => memo('frein', () => {
  const g = C.grisFonce, o = [S.lathe([[0, 0], [0.034, 0], [0.034, 0.01], [0.042, 0.016], [0.044, 0.034], [0.05, 0.038], [0.05, 0.068], [0.048, 0.07], [0.048, 0.073], [0.05, 0.075], [0.05, 0.084], [0.047, 0.086], [0, 0.086]], g, { seg: 32 })];
  for (let i = 0; i < 5; i++) { const a = ((i + 0.5) / 5) * 2 * Math.PI; o.push(T(S.box(0.018, 0.034, 0.016, g, { r: 0.004 }), [Math.cos(a) * 0.041, 0.021, -Math.sin(a) * 0.041], [0, a, 0])); }
  o.push(S.lathe([[0, 0], [0.0125, 0], [0.0125, 0.007], [0.0085, 0.007], [0.0085, 0.001], [0, 0.001]], g, { axis: 'x', seg: 14, pos: [0.0445, 0.052, 0] }));
  return fondre(...o);
});
/** Manchon cannelé CP-1006T-12514T, centré. */
export const manchon = () => memo('mc', () => fondre(S.gear(0.0165, 0.0195, 14, 0.05, C.acier, { axis: 'y', hole: 0.011 })));

// Couronne à deux vis sans fin IMO WDH300 : axe +Y, face fixe à y = 0, face tournante à y = H ; vis selon X, moteurs vers +X.
export const WDH = { H: 0.136, R: 0.2, ecart: 0.18, y: 0.066, bout: 0.172, r: 0.051 };
export const couronneWDH = () => memo('wdh', () => {
  const { R, H, ecart, y, bout, r } = WDH, m = C.rouge, o = [];
  o.push(S.lathe([[0.108, 0], [R - 0.004, 0], [R, 0.004], [R, 0.112], [R - 0.006, 0.12], [0.168, 0.12], [0.168, 0.117], [0.108, 0.117], [0.108, 0]], m, { seg: 60 }));
  o.push(S.lathe([[0.1, 0.004], [0.162, 0.1175], [0.166, 0.121], [0.166, H - 0.002], [0.164, H], [0.1, H], [0.096, H - 0.004], [0.096, 0.004]], C.acier, { seg: 44 }));
  // Joint entre les deux bagues, vis à six pans creux de la bague.
  o.push(S.lathe([[0.1665, 0.1195], [0.1665, 0.123], [0.1715, 0.123], [0.1715, 0.1195]].reverse(), 'rubber', { seg: 48 }));
  for (let i = 0; i < 24; i++) { const a = ((i + 0.5) / 24) * 2 * Math.PI; o.push(S.lathe([[0.0075, 0], [0.0075, 0.005], [0.0036, 0.005], [0, 0.001]], 'darkSteel', { seg: 6, pos: [Math.cos(a) * 0.184, 0.12, Math.sin(a) * 0.184] })); }
  for (const s of [-1, 1]) {
    o.push(S.lathe([[0, -bout - 0.012], [r - 0.004, -bout - 0.012], [r, -bout - 0.009], [r, -bout + 0.002], [r - 0.002, -bout + 0.003], [r - 0.002, -bout + 0.005], [r, -bout + 0.006], [r, bout - 0.004], [r - 0.003, bout], [0, bout]], m, { axis: 'x', seg: 28, pos: [0, y, s * ecart] }));
    // Raccordement du carter de vis à la couronne.
    o.push(T(S.box(0.2, 0.094, 0.075, m, { r: 0.012 }), [0, y, s * (ecart - 0.045)]));
    for (let i = 0; i < 4; i++) { const a = (i / 4) * 2 * Math.PI + 0.78; o.push(vers(S.lathe([[0.0035, 0], [0.0075, 0], [0.0075, 0.007], [0.0035, 0.007], [0.0035, 0.002], [0, 0.002]], 'darkSteel', { seg: 8 }), [-bout - 0.012, y + Math.cos(a) * 0.033, s * ecart + Math.sin(a) * 0.033], [-1, 0, 0])); }
    for (const u of [-0.1, 0, 0.1]) o.push(S.lathe([[0, 0], [0.0075, 0], [0.0075, 0.002], [0, 0.002]], 'zinc', { axis: 'z', seg: 10, pos: [u, y, s * (ecart + r - 0.001)] }));
  }
  return fondre(...o);
});

/** Bloc anti-choc YGI : 0,075 (X) × 0,05 (Y) × 0,085 (Z), centré ; orifices V1, V2 sur +X ou ±Z, C1..C4 sur la face -Y. */
export const YGI = { C: [[-0.017, -0.025, -0.024], [0.017, -0.025, -0.024], [-0.017, -0.025, 0.024], [0.017, -0.025, 0.024]], V: { x: [[0.0375, 0, -0.024], [0.0375, 0, 0.024]], z: [[0, 0, -0.0425], [0, 0, 0.0425]] } };
export const blocYGI = (f = 'x') => memo(`ygi${f}`, () => {
  const o = [T(S.box(0.075, 0.05, 0.085, C.alu, { r: 0.0025 }))];
  for (const p of YGI.C) o.push(S.lathe([[0.007, 0], [0.0125, 0], [0.0125, 0.001], [0.007, 0.001], [0.007, 0]], 'steel', { axis: 'y', seg: 14, pos: [p[0], p[1] - 0.001, p[2]] }));
  for (const p of YGI.V[f]) o.push(S.lathe([[0.007, -0.001], [0.0115, -0.001], [0.0115, 0.001], [0.007, 0.001], [0.007, -0.001]], 'steel', { axis: f, seg: 14, pos: p }));
  return fondre(...o);
});
/** Cartouche d'équilibrage CBCALHN (Sun), vissée à l'origine, axe +Y. */
export const cartouche = () => memo('cbca', () => fondre(
  S.lathe([[0, 0], [0.0128, 0], [0.0128, 0.009], [0.0105, 0.011], [0, 0.011]], 'zinc', { seg: 6 }),
  S.lathe([[0.0098, 0.011], [0.0098, 0.03], [0.0085, 0.032], [0, 0.032]], 'zinc', { seg: 16 }),
  S.lathe([[0.0085, 0.031], [0.0085, 0.036], [0, 0.036]], 'zinc', { seg: 6 }), S.lathe([[0.004, 0.036], [0.004, 0.046], [0, 0.046]], 'darkSteel', { seg: 10 })));

/** Contour d'une bande de demi-largeur h autour d'une ligne brisée (sans les bouts) : { haut, bas }. */
export function bande(l, h) {
  const n = l.length, haut = [], bas = [];
  for (let i = 0; i < n; i++) {
    const a = l[Math.max(0, i - 1)], b = l[i], c = l[Math.min(n - 1, i + 1)];
    const u = i ? [b[0] - a[0], b[1] - a[1]] : [c[0] - b[0], c[1] - b[1]], v = i < n - 1 ? [c[0] - b[0], c[1] - b[1]] : u;
    const lu = Math.hypot(...u), lv = Math.hypot(...v), n1 = [-u[1] / lu, u[0] / lu], n2 = [-v[1] / lv, v[0] / lv];
    const m = [n1[0] + n2[0], n1[1] + n2[1]], k = h / ((m[0] * n1[0] + m[1] * n1[1]) || 1);
    haut.push([b[0] + m[0] * k, b[1] + m[1] * k]); bas.push([b[0] - m[0] * k, b[1] - m[1] * k]);
  }
  return { haut, bas };
}
/** Matrice d'un repère (X, Y, Z donnés, orthonormés) posé en p. */
export const repere = (p, X, Y) => { const x = V(X).normalize(), y = V(Y).normalize(), z = new THREE.Vector3().crossVectors(x, y); return new THREE.Matrix4().makeBasis(x, y, z).setPosition(V(p)); };
export const poser = (o, M) => { const g = G(o); M.decompose(g.position, g.quaternion, g.scale); return g; };
/** Prise locale d'une pièce posée par M. */
export const local = (p, d, M) => { const q = prise(p, d); return { p: q.p.applyMatrix4(M), d: q.d.transformDirection(M) }; };
export { geoDe };

/** Cordon de soudure allégé (écailles larges, quatre pans) : les longs cordons du bras restent dans le budget. */
export function soud(pts, e = 0.009, m = 'red') {
  const c = new THREE.CurvePath(), v = pts.map(V); for (let i = 1; i < v.length; i++) c.add(new THREE.LineCurve3(v[i - 1], v[i]));
  const n = Math.max(6, Math.min(30, Math.round(c.getLength() / (e * 1.6)))), g = new THREE.TubeGeometry(c, n, e / 2, 4, false), p = g.attributes.position, o = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i <= n; i++) { c.getPointAt(i / n, o); const k = (i % 2 ? 1.02 : 0.84) * Math.min(1, 0.4 + Math.min(i, n - i) * 0.4); for (let j = 0; j <= 4; j++) { const a = i * 5 + j; q.fromBufferAttribute(p, a).sub(o).multiplyScalar(k).add(o); p.setXYZ(a, q.x, q.y, q.z); } }
  g.computeVertexNormals(); g.userData.edgeAngle = 75;
  const b = S.box(0.01, 0.01, 0.01, m); return new THREE.Mesh(g, b.material);
}

// Tôles : trous ronds en polygones selon leur grosseur (les 40 côtés d'un cercle par défaut coûtent cher sur les couronnes).
const rond = (h) => { if (Array.isArray(h[0])) return h; const n = h[2] < 0.012 ? 8 : h[2] < 0.03 ? 14 : h[2] < 0.05 ? 24 : 34; return Array.from({ length: n }, (_, i) => [h[0] + h[2] * Math.cos((-2 * Math.PI * i) / n), h[1] + h[2] * Math.sin((-2 * Math.PI * i) / n)]); };
const alleger = (o = {}) => ({ ...o, trous: (o.trous || []).map(rond) });
export const tz = (p, e, m, o) => tz0(p, e, m, alleger(o));
export const tx = (p, e, m, o) => tx0(p, e, m, alleger(o));
