// Pièces communes de la famille mat-tvk : raccords JIC, coudes de cloison, collier plat de 4 po, câble d'acier.
import { S as S0, THREE, V, G, T, fondre, PI, rad, bague, disque, tz, ty, tx, rr, bloc as bloc0, tuyau } from '../outils.js';
import { prise } from '../../_commun/raccords.js';

// Vue d'ensemble : six-pans et blocs simplifiés. Chaque builder dit au départ s'il est vu dans la machine (alleger).
let leger = false;
export const alleger = (e) => { leger = !!e; };
export const S = { ...S0,
  nut: (s, h, m = 'steel', o = {}) => (leger ? S0.lathe([[s * 0.28, -h / 2], [s * 0.577, -h / 2], [s * 0.577, h / 2], [s * 0.28, h / 2]], m, { seg: 6, axis: o.axis, pos: o.pos }) : S0.nut(s, h, m, o)),
  box: (w, h, d, m, o = {}) => S0.box(w, h, d, m, leger ? { ...o, r: 0 } : o) };
export const bloc = (x0, x1, y0, y1, z0, z1, m, r) => bloc0(x0, x1, y0, y1, z0, z1, m, leger ? 0 : r);

/** Filetage JIC (mâle évasé 37°) : diamètre extérieur selon la taille ; rayon du boyau qui s'y branche. */
export const D = { 4: 0.0111, 6: 0.0143, 8: 0.0191, 10: 0.0222, 12: 0.027, 16: 0.0333, 32: 0.0635 };
export const RB = { 4: 0.007, 6: 0.009, 8: 0.011, 12: 0.015, 32: 0.034 };
/** Cotes du mât dans son repère (axe de forage à x = 0, dessous de la semelle à y = 0). */
export const MAT = { XF: -0.47, XB: -0.76, XM: -0.615, HW: 0.2125, H: 3.048, XV: -0.58, ZS: 0.4925 };

/** Pose un objet bâti le long de +Y : son Y suit dir, son X se rapproche de ref. */
export function ori(o, pos, dir = [0, 1, 0], ref = [1, 0, 0]) {
  const y = V(dir).normalize(), x = V(ref); x.addScaledVector(y, -x.dot(y));
  if (x.lengthSq() < 1e-6) { x.set(y.y, y.z, y.x); x.addScaledVector(y, -x.dot(y)); }
  x.normalize();
  const g = G(o); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y))); g.position.copy(V(pos)); return g;
}
export const avance = (p, d, l) => V(p).addScaledVector(V(d).normalize(), l).toArray();
const seg = (e) => (e ? 8 : 20);
/** Bout mâle JIC le long de +Y depuis 0 ; longueur 0,95 D. */
export function male(d, e = false, m = 'zinc') {
  const r = d / 2, L = d * 0.95, p = [[0, 0], [r * 0.86, 0]];
  if (e) p.push([r * 0.97, d * 0.1], [r * 0.97, d * 0.6]);
  else for (let i = 0; i < 6; i++) { const y = d * (0.1 + i * 0.09); p.push([r * 0.88, y], [r, y + d * 0.03], [r, y + d * 0.055], [r * 0.88, y + d * 0.09]); }
  p.push([r * 0.84, d * 0.68], [r * 0.56, L], [r * 0.4, L], [r * 0.4, L * 0.45], [0, L * 0.45]);
  return S.lathe(p, m, { seg: seg(e) });
}
/** Vue d'ensemble (facettes réduites) : six-pans plein, sans le trou que l'on ne voit pas ; quatre fois plus vite que l'écrou percé. */
const reduit = () => { const q = S.setQuality(1); S.setQuality(q); return q < 1; };
const six6 = (s, h, m) => (reduit() ? S.lathe([[0, -h / 2], [s * 0.5, -h / 2], [s * 0.577, -h * 0.4], [s * 0.577, h * 0.4], [s * 0.5, h / 2], [0, h / 2]], m, { seg: 6 }) : S.nut(s, h, m));
export const hexa = (d, h, y = 0, m = 'zinc') => T(six6(d * 1.3, h, m), [0, y + h / 2, 0]);
/** Adaptateur droit posé sur un orifice (MORB ou NPT) : { o, q } ; q = prise au collet du mâle (adapt : false). */
export function droit(pos, dir, t, { e = false, L = 0.35 } = {}) {
  const d = D[t], h = d * (0.42 + L);
  return { o: ori(G(S.lathe([[d * 0.56, -0.0005], [d * 0.62, 0], [d * 0.62, d * 0.1], [d * 0.5, d * 0.12]], 'zinc', { seg: seg(e) }), hexa(d, h - d * 0.1, d * 0.1), T(male(d, e), [0, h, 0])), pos, dir), q: prise(avance(pos, dir, h + d * 0.25), dir) };
}
/** Coude à 90° posé sur un orifice : écrou de blocage, corps forgé, bout mâle vers « vers ». */
export function coude(pos, dir, vers, t, { e = false, L = 0.95 } = {}) {
  const d = D[t], h = d * (0.35 + L), y = V(dir).normalize(), v = V(vers); v.addScaledVector(y, -v.dot(y)).normalize();
  const o = G(S.lathe([[0.3 * d, 0], [d * 0.62, 0], [d * 0.62, d * 0.1], [d * 0.45, d * 0.12]], 'zinc', { seg: seg(e) }), hexa(d, d * 0.35, d * 0.1), S.cyl(d * 0.43, h - d * 0.4, 'zinc', { seg: seg(e), pos: [0, d * 0.4 + (h - d * 0.4) / 2, 0] }),
    // corps à méplats, coin arrondi
    T(S.box(d * 0.98, d * 1.0, d * 0.94, 'zinc', { r: d * 0.24 }), [d * 0.02, h, 0]),
    ori(G(S.cyl(d * 0.44, d * 0.5, 'zinc', { seg: seg(e), pos: [0, d * 0.6, 0] }), T(male(d, e), [0, d * 0.82, 0])), [0, h, 0], [1, 0, 0], [0, 1, 0]));
  const c = avance(pos, dir, h);
  return { o: ori(o, pos, dir, v), q: prise(avance(c, v, d * 1.07), v), c };
}
/** Raccord de cloison coudé (écrou devant la tôle, coude derrière) : p sur la face avant, ep épaisseur. */
export function cloison90(p, avant, vers, t, ep, { e = false } = {}) {
  const d = D[t], av = V(avant).normalize(), ar = av.clone().negate();
  const b = coude(avance(p, ar, ep), ar.toArray(), vers, t, { e, L: 0.75 });
  const o = ori(G(bague(d * 0.78, d * 0.45, 0, d * 0.12, 'zinc', 'y', [0, 0, 0], e ? 10 : 20), hexa(d * 1.08, d * 0.36, d * 0.12), S.cyl(d * 0.48, ep + d * 0.7, 'zinc', { seg: seg(e), pos: [0, d * 0.35 - ep / 2, 0] }), T(male(d, e), [0, d * 0.48, 0])), p, avant);
  return { o: G(o, b.o), devant: prise(avance(p, avant, d * 0.73), avant), derriere: b.q };
}
/** Raccord de cloison droit. */
export function cloison(p, avant, t, ep, { e = false } = {}) {
  const d = D[t], ar = V(avant).negate().toArray();
  const o = ori(G(hexa(d * 1.08, d * 0.36, 0), S.cyl(d * 0.48, ep + d * 0.5, 'zinc', { seg: seg(e), pos: [0, -ep / 2, 0] }), T(male(d, e), [0, d * 0.36, 0])), p, avant);
  const b = ori(G(hexa(d * 1.05, d * 0.42, 0), T(male(d, e), [0, d * 0.42, 0])), avance(p, ar, ep), ar);
  return { o: G(o, b), devant: prise(avance(p, avant, d * 0.61), avant), derriere: prise(avance(p, ar, ep + d * 0.67), ar) };
}
/** Écrou tournant JIC femelle au bout d'un raccord, le long de +Y. */
export const ecrouT = (d, e) => G(hexa(d * 1.04, d * 0.6, 0), S.lathe([[d * 0.6, d * 0.55], [d * 0.6, d * 0.75], [d * 0.43, d * 0.88], [d * 0.43, d * 1.1]], 'zinc', { seg: seg(e) }));
/** Bouchon femelle JIC, le long de +Y. */
export const capuchon = (d) => G(hexa(d * 1.02, d * 0.72, 0), S.lathe([[d * 0.6, d * 0.7], [d * 0.6, d * 0.8], [d * 0.5, d * 0.92], [0, d * 0.92]], 'zinc', { seg: 18 }));

/**
 * Collier plat de 4 po (CP001009) : axe du tube à l'origine selon Y, face d'appui à z = L (0,0695), boulons à x = ±0,057.
 * Corps en U plié, selle en V arrondi, feuillard et boulons à écrou.
 */
export const LC = 0.0695;
export function collier4({ e = false, saillie = 0.02 } = {}) {
  const R = 0.0516, h = 0.02, n = e ? 14 : 30, o = [];
  const dos = [], a0 = 58;
  for (let i = 0; i <= 10; i++) { const a = rad(90 + a0 - (2 * a0 * i) / 10); dos.push([Math.cos(a) * R, Math.sin(a) * R]); }
  o.push(ty([[-0.068, 0.028], [-0.0465, 0.028], ...dos, [0.0465, 0.028], [0.068, 0.028], [0.068, LC - 0.003], [0.065, LC], [-0.065, LC], [-0.068, LC - 0.003]], 0.003, 'zinc', { y: h / 2 - 0.0015 }));
  o.push(ty([[-0.068, 0.028], [-0.0465, 0.028], ...dos, [0.0465, 0.028], [0.068, 0.028], [0.068, LC - 0.003], [0.065, LC], [-0.065, LC], [-0.068, LC - 0.003]], 0.003, 'zinc', { y: -h / 2 + 0.0015 }));
  o.push(bloc(-0.067, 0.067, -h / 2, h / 2, LC - 0.003, LC, 'zinc', 0.001));
  // feuillard : demi-tour derrière le tube, brins jusqu'aux pattes
  const l = [[0.0575, 0.03], [R + 0.0015, 0.004]];
  for (let i = 0; i <= n; i++) { const a = rad(4 - (188 * i) / n); l.push([Math.cos(a) * (R + 0.0014), Math.sin(a) * (R + 0.0014)]); }
  l.push([-0.0575, 0.03]);
  const ext = [], int = [];
  l.forEach((p, i) => { const a = l[Math.max(0, i - 1)], b = l[Math.min(l.length - 1, i + 1)], k = Math.hypot(b[0] - a[0], b[1] - a[1]); const nx = (b[1] - a[1]) / k, ny = -(b[0] - a[0]) / k; ext.push([p[0] - nx * 0.0013, p[1] - ny * 0.0013]); int.push([p[0] + nx * 0.0013, p[1] + ny * 0.0013]); });
  o.push(ty([...ext, ...int.reverse()], 0.016, 'zinc'));
  for (const s of [-1, 1]) {
    o.push(bloc(s * 0.0505, s * 0.0695, -h / 2 - 0.0035, h / 2 + 0.0035, 0.022, 0.042, 'zinc', 0.002));
    o.push(S.cyl(0.0048, LC + saillie - 0.03, 'zinc', { axis: 'z', seg: 12, pos: [s * 0.057, 0, (LC + saillie + 0.03) / 2] }));
  }
  return fondre(o);
}
/** Écrous et rondelles du collier (devant la pièce serrée) : z = face avant. */
export const ecrousCollier = (z) => fondre([-1, 1].map((s) => G(bague(0.0105, 0.005, 0, 0.0018, 'zinc', 'z', [s * 0.057, 0, z], 18), T(S.nut(0.0143, 0.0085, 'zinc', { axis: 'z' }), [s * 0.057, 0, z + 0.006]))));

/** Boulon posé : tête à p, tige de longueur L selon dir ; rondelle, écrou au besoin. Rend { vis, rond, ecrou }. */
export function boulon(p, dir, d, L, { e = false, rond = 0.0025, jeu = 0 } = {}) {
  const a = V(dir).normalize(), k = d * 0.625;
  const tete = G(S.lathe([[0, -k], [d * 0.72, -k], [d * 0.86, -k * 0.84], [d * 0.86, -0.0002], [0, 0]], 'zinc', { seg: 6 }));
  const vis = e ? tete : G(tete, S.cyl(d / 2, L, 'zinc', { seg: 14, pos: [0, L / 2, 0] }));
  const base = avance(p, a, -rond - jeu);
  return { vis: ori(vis, base, a.toArray()), rond: ori(bague(d * 1.05, d * 0.53, 0, rond, 'zinc', 'y', [0, 0, 0], e ? 12 : 20), avance(p, a, -rond), a.toArray()) };
}
export const ecrou = (p, dir, d) => ori(G(T(S.nut(d * 1.5, d * 0.87, 'zinc'), [0, d * 0.435, 0])), p, dir);
export const rondelle = (p, dir, d, e, ep = 0.0025) => ori(bague(d * 1.05, d * 0.53, 0, ep, 'zinc', 'y', [0, 0, 0], e ? 12 : 20), p, dir);

/** Câble d'acier toronné (points) : âme et hélice de surface par la section. */
export function cable(pts, r, e = false, m = 'galva') {
  const c = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal'), n = e ? 40 : Math.min(420, Math.round(c.getLength() / (r * 1.1)));
  const g = new THREE.TubeGeometry(c, n, r, e ? 6 : 12, false);
  if (!e) {
    // torons : la section ondule en tournant le long du câble
    const a = g.attributes.position, k = 13;
    for (let i = 0; i <= n; i++) { const q = c.getPointAt(i / n); for (let j = 0; j < k; j++) { const o = i * k + j, f = 1 - 0.14 * (0.5 + 0.5 * Math.cos(6 * ((j / 12) * 2 * PI) + i * 0.55)); a.setXYZ(o, q.x + (a.getX(o) - q.x) * f, q.y + (a.getY(o) - q.y) * f, q.z + (a.getZ(o) - q.z) * f); } }
    g.computeVertexNormals();
  }
  const o = new THREE.Mesh(g, S.box(1, 1, 1, m).material); o.userData.noEdges = true; return o;
}
/** Patte d'attache anti-fouet de 2 po (CX030490) : plaque percée, deux manilles. Axe du trou = Y, oreilles vers +X ; épaisseur 0 à 0,0095. */
export function antifouet(e = false) {
  const r0 = 0.0305, R = 0.05, o = [], ep = 0.0095;
  const c = [];
  for (let i = 0; i <= 16; i++) { const a = rad(75 + (210 * i) / 16); c.push([Math.cos(a) * R, Math.sin(a) * R]); }
  c.push([0.05, -0.058], [0.078, -0.066], [0.099, -0.058], [0.103, -0.04], [0.092, -0.025], [0.079, -0.014], [0.075, 0], [0.079, 0.014], [0.092, 0.025], [0.103, 0.04], [0.099, 0.058], [0.078, 0.066], [0.05, 0.058]);
  o.push(T(ty(c, ep, 'zinc', { trous: [[0, 0, r0], [0.084, 0.043, 0.0085], [0.084, -0.043, 0.0085]], bevel: 0.0008 }), [0, ep / 2, 0]));
  for (const s of [-1, 1]) {
    const b = [0.084, 0, s * 0.043], y = ep / 2, w = 0.0095, L = 0.036, k = 0.7071;
    const at = (u, v) => [b[0] + 0.004 + u * k, y + v, b[2] + s * u * k];
    o.push(tuyau([at(L, -w), at(0.004, -w), at(-0.008, 0), at(0.004, w), at(L, w)], 0.004, 'galva', { rc: 0.012, radial: e ? 6 : 10 }));
    for (const v of [-w, w]) o.push(bague(0.0078, 0.004, v - 0.0042, v + 0.0042, 'galva', 'y', [at(L + 0.003, 0)[0], y, at(L + 0.003, 0)[2]], e ? 8 : 16));
    o.push(S.cyl(0.004, w * 2 + 0.018, 'galva', { seg: e ? 6 : 10, pos: at(L + 0.003, 0.002) }), T(S.nut(0.0125, 0.006, 'galva'), at(L + 0.003, -w - 0.0075)));
  }
  return fondre(o);
}
/** Raccord droit de 2 po (NPT mâle vers JIC 32), le long de +Y : hexagone à y = 0, filet NPT vers −Y. */
export const droit32 = (e, npt = 0.03) => fondre(G(S.cyl(0.0302, npt, 'zinc', { seg: e ? 14 : 28, pos: [0, -npt / 2, 0] }), T(S.nut(0.07, 0.02, 'zinc'), [0, 0.01, 0]), T(male(D[32], e), [0, 0.02, 0])));
export const L32 = 0.02 + D[32] * 0.25;
/** Aide : pièce fondue, étiquette au premier exemplaire. */
export const poseur = (api) => (r, o, ecl = [0, 0, 0], k = 0) => api.part(r, fondre(o), ecl, k ? { noLabel: true } : {});
export { rr, tz, tx, ty, disque, bague };
