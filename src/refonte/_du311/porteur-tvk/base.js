// Repères de relevé du porteur : les trois vues d'équerre de P330 (pixels de la page) ramenées en mètres dans le repère
// de la machine. Échelle 170 px/m (châssis de 39 po = 170 px entre faces, 162 po = 700 px ; pas de chaîne 154 mm).
import * as O from '../outils.js';
export * from '../outils.js';
export { prise, prisePosee, brancher, raccord as raccordBoyau } from '../../_commun/raccords.js';
import { mat } from '../../../viewer/materials.js';
export { mat };
const { S, THREE, G, T, V, bloc, fondre, geoDe, PI } = O;

export const E330 = 170;
/** Vue de côté : x et y ; vue de dessus : x et z (px de P330). */
export const X = (p) => (p - 843) / E330;
export const Y = (p) => (1467 - p) / E330;
export const Z = (p) => (p - 837) / E330;
/** Bloc donné en pixels de P330 (x et y de la vue de côté, z de la vue de dessus). */
export const bx = (x0, x1, y0, y1, z0, z1, m = 'rougeMRI', r) => bloc(X(x0), X(x1), Y(y1), Y(y0), Z(z0), Z(z1), m, r);

/** Rayon des filets JIC selon la grosseur (seizièmes de pouce), et rayon extérieur du boyau qui s'y branche. */
export const J = { 2: 0.0052, 4: 0.0056, 6: 0.0071, 8: 0.0095, 12: 0.0135, 16: 0.0167, 20: 0.0206, 24: 0.0238 };
export const RB = { 4: 0.007, 6: 0.009, 8: 0.011, 12: 0.015, 16: 0.019, 20: 0.024, 24: 0.028 };
const sg = (r) => (r > 0.014 ? 18 : 14);
/** Bout mâle JIC à cône de 37 degrés, le long de +Y à partir de y. */
const male = (r, y, m) => S.lathe([[0, y], [r * 0.86, y], [r * 0.86, y + r * 0.35], [r, y + r * 0.45], [r, y + r * 1.25], [r * 0.6, y + r * 1.8], [r * 0.42, y + r * 1.8], [r * 0.42, y + r * 0.9], [0, y + r * 0.9]], m, { seg: sg(r) });
/** Vue d'ensemble (facettes réduites) : six-pans plein, sans le trou que l'on ne voit pas ; quatre fois plus vite que l'écrou percé. */
const reduit = () => { const q = S.setQuality(1); S.setQuality(q); return q < 1; };
const six6 = (s, h, m) => (reduit() ? S.lathe([[0, -h / 2], [s * 0.5, -h / 2], [s * 0.577, -h * 0.4], [s * 0.577, h * 0.4], [s * 0.5, h / 2], [0, h / 2]], m, { seg: 6 }) : S.nut(s, h, m));
const hexa = (r, h, y, m) => T(six6(r * 2.3, h, m), [0, y + h / 2, 0]);
/** Adaptateur droit : hexagone de l'orifice (a), mâle JIC (b), le long de +Y. Bout : longueur rendue par bout(). */
export const droit = (a, b, m = 'zinc') => { const r = J[a], q = J[b]; return fondre(S.cyl(r * 0.96, r * 0.3, m, { seg: sg(r), pos: [0, r * 0.1, 0] }), hexa(r, r * 0.95, r * 0.2, m), S.cyl(q * 1.05, r * 0.5, m, { seg: sg(q), pos: [0, r * 1.3, 0] }), male(q, r * 1.45, m)); };
export const boutDroit = (a, b) => J[a] * 1.45 + J[b] * 1.8;
/** Coude forgé : orifice à l'origine vers -Y, corps, mâle JIC vers +X (90) ou à 45 degrés. */
export function coudeJ(a, b, angle = 90, m = 'zinc') {
  const r = J[a], q = J[b], h = r * 1.5 + q * 1.5, w = q * 1.9;
  const g = G(S.cyl(r * 0.96, r * 0.3, m, { seg: sg(r), pos: [0, r * 0.1, 0] }), hexa(r, r * 0.6, r * 0.2, m), S.cyl(r * 0.92, h - r * 0.8, m, { seg: sg(r), pos: [0, (h + r * 0.8) / 2 - q * 0.4, 0] }),
    T(S.box(w, w, w, m, { r: w * 0.16 }), [0, h, 0], [0, 0, angle === 90 ? 0 : -PI / 8]));
  const d = G(male(q, w * 0.62, m), S.cyl(q * 0.95, w * 0.4, m, { seg: sg(q), pos: [0, w * 0.5, 0] }));
  g.add(T(d, [0, h, 0], [0, 0, (-angle * PI) / 180]));
  return fondre(g);
}
export const boutCoude = (a, b, angle = 90) => { const q = J[b], h = J[a] * 1.5 + q * 1.5, l = q * 1.9 * 0.62 + q * 1.8, t = (angle * PI) / 180; return [Math.sin(t) * l, h + Math.cos(t) * l, 0]; };
/** Bouchon à six pans (MORB) ; bouchon noyé (NPT). */
export const bouchon = (a, m = 'zinc') => { const r = J[a]; return fondre(S.cyl(r * 0.96, r * 0.3, m, { seg: sg(r), pos: [0, r * 0.1, 0] }), hexa(r, r * 0.85, r * 0.2, m), S.cyl(r * 0.8, r * 0.8, m, { seg: 14, pos: [0, r * 0.62, 0] })); };
export const bouchonNoye = (r, m = 'zinc') => S.lathe([[0, r * -0.8], [r, r * -0.8], [r * 1.04, r * 0.12], [r * 0.95, r * 0.2], [r * 0.5, r * 0.2], [r * 0.5, -r * 0.4], [0, -r * 0.4]], m, { seg: 14 });
/** Té tournant : femelle tournante à l'origine, mâles vers +Y et +X. */
export function te(a, m = 'zinc') {
  const q = J[a], w = q * 1.9, h = q * 1.4 + w * 0.9;
  return fondre(hexa(q, q * 1.3, 0, m), S.cyl(q, h, m, { seg: sg(q), pos: [0, h / 2, 0] }), T(S.box(w, w, w, m, { r: w * 0.15 }), [0, h, 0]), T(G(male(q, w * 0.5, m)), [0, h, 0]), T(G(male(q, w * 0.5, m)), [0, h, 0], [0, 0, -PI / 2]));
}
export const boutTe = (a) => { const q = J[a], w = q * 1.9, h = q * 1.4 + w * 0.9; return { droit: [0, h + w * 0.5 + q * 1.8, 0], cote: [w * 0.5 + q * 1.8, h, 0] }; };
/** Pose : Y de l'objet suivant dir, X suivant « sortie ». Rend la matrice (pour les prises aussi). */
export function repere(pos, dir, sortie = null) {
  const y = V(dir).normalize(); let x = sortie ? V(sortie) : new THREE.Vector3(Math.abs(y.x) > 0.9 ? 0 : 1, 0, Math.abs(y.x) > 0.9 ? 1 : 0);
  x.addScaledVector(y, -x.dot(y)).normalize();
  return new THREE.Matrix4().makeBasis(x, y, new THREE.Vector3().crossVectors(x, y)).setPosition(V(pos));
}
export const pose = (o, M) => { M.decompose(o.position, o.quaternion, o.scale); return o; };
/** Bout d'un raccord posé : prise au nez du mâle JIC (brancher(…, { raccordA: { adapt: false } })). */
export const nez = (M, p, d) => { const q = V(p).applyMatrix4(M); const e = V(d).transformDirection(M); return { p: q, d: e, male: true }; };

/** Taraudage vu : embouchure fraisée et fond sombre, posé sur une face (Y sortant). */
export const orifice = (r, m = 'castAlu') => G(S.ring(r * 1.45, r, 0.0012, 'steel', { axis: 'y', seg: 18 }), S.cyl(r, 0.0016, 'black', { seg: 18 }));
export const PF = (o, pos, dir, sortie) => pose(G(o), repere(pos, dir, sortie));

/** Tube carré de structure entre deux points de P330 déjà en mètres. */
export const carre = (a, b, w, h = w, o = {}) => O.hss(a, b, w, h, 'rougeMRI', o);
/** Une pièce répétée posée par matrices, géométrie commune. */
export const inst = (o) => geoDe(o);
/** Sous-assemblage s'il existe, sinon boîte de repérage grise à sa place (dims x, y, z ; centre c dans son repère). */
export function sousOuBoite(api, id, pos, rot, opts, dims, c = [0, 0, 0]) {
  let o;
  try { o = api.sub(id, opts); } catch (e) {
    if (!/introuvable/.test(e.message)) throw e;
    o = G(T(S.box(dims[0], dims[1], dims[2], 'grey', { r: 0.004 }), c)); o.userData.boiteDeRepere = id;
  }
  o.position.set(...pos); if (rot) o.rotation.set(...rot);
  return o;
}
/** Coordonnées d'une couronne de n points de rayon R autour de l'axe Z. */
export const couronne = (n, R, z = 0, a0 = 0, cx = 0, cy = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 2 * PI; return [cx + Math.cos(a) * R, cy + Math.sin(a) * R, z]; });

/** Vue d'un builder écrit dans le repère de la machine : tout est ramené à l'origine O de l'assemblage. */
export function decale(api, o) {
  const O0 = V(o), pr = {};
  return { ...api, O: O0, prises: pr,
    part: (r, obj, e, k) => { obj.position.sub(O0); return api.part(r, obj, e, k); },
    add: (obj) => { obj.position.sub(O0); return api.add(obj); },
    /** Prises ramenées à l'origine ; locales : prises déjà dans le repère de l'assemblage. */
    fin: (locales = {}) => ({ ...Object.fromEntries(Object.entries(pr).map(([n, q]) => [n, { ...q, p: q.p.clone().sub(O0) }])), ...locales }) };
}
/** Boulonnerie d'un repère : une pièce par exemplaire, ou une seule fondue dans la vue d'ensemble. dir : sens de la tête. */
export function boulons(api, ref, pts, dir, d, L, ecl, { m = 'zinc', e = false, forme = null, fin = false } = {}) {
  if (e && fin) return;
  const geo = geoDe(forme ? forme() : S.bolt(d, e ? 0 : L, m, { washer: false }));
  const un = (p) => { const o = new THREE.Mesh(geo, mat(m)); return pose(o, repere(p, dir)); };
  if (e) api.part(ref, fondre(pts.map(un)), ecl); else pts.forEach((p, i) => api.part(ref, un(p), ecl, { noLabel: i > 0 }));
}
export const rondelle = (d, h = d * 0.18) => () => S.washer(d * 1.05, d * 0.54, h, 'zinc', { pos: [0, h / 2, 0] });
export const ecrouF = (d) => () => S.nut(d * 1.55, d * 0.85, 'zinc', { pos: [0, d * 0.43, 0] });
