// Famille « soupapes » : atelier de pose, raccords JIC, petites pièces. Les raccords forgés et leurs nez viennent du porteur.
import * as O from '../outils.js';
import { J, droit, boutDroit, coudeJ, boutCoude, te, boutTe, repere, nez, orifice, bouchon as bouchonJ } from '../porteur-tvk/base.js';
export * from '../outils.js';
export { J, droit, boutDroit, coudeJ, te, repere, orifice };
const { S, G, V, T, THREE, PI, M, fondre } = O;
// Filets absents de la table commune : SAE-5 (1/2-20) et SAE-10 (7/8-14).
J[5] ??= 0.0064; J[10] ??= 0.0111;

/** Vrai pendant la construction d'une vue d'ensemble : facettes et détails réduits. */
export const etat = { leger: false };
export const leger = (l) => Object.fromEntries(Object.entries(l).map(([id, f]) => [id, (api, o = {}) => {
  if (!o.ensemble) return f(api, o);
  const q = S.setQuality(0.3), l0 = etat.leger; etat.leger = true;
  try { return f(api, o); } finally { S.setQuality(q); etat.leger = l0; }
}]));

/** Bloc à arêtes cassées ; arêtes vives dans la vue d'ensemble. */
export const bloc = (a, b, c, d, e, f, m, r) => O.bloc(a, b, c, d, e, f, m, etat.leger ? 0 : r);

/** Matrice de pose donnée par les directions que prennent X, Y et Z, et l'origine locale c ramenée à zéro. */
export const base = (x, y, z, c = [0, 0, 0]) => { const m = new THREE.Matrix4().makeBasis(V(x), V(y), V(z)); return m.multiply(new THREE.Matrix4().makeTranslation(-c[0], -c[1], -c[2])); };
export const DROIT = base([1, 0, 0], [0, 1, 0], [0, 0, 1]);
/**
 * Enregistreur : l'assemblage est décrit dans son repère local, puis tourné comme sur la machine.
 * A(ref, objet, écl.) ; A.n(ref, [objets], écl. ou fonction) ; A.q(nom, prise) ; A.sub(ref, id, matrice, écl., opts) ; A.vue().
 */
export function atelier(api, opts = {}, mat4 = DROIT) {
  const dir = (e) => V(e || [0, 0, 0]).transformDirection(mat4).multiplyScalar(V(e || [0, 0, 0]).length()).toArray(), prises = {};
  const pose = (o) => { const g = G(o); g.applyMatrix4(mat4); return fondre(g); };
  const A = (ref, o, e, k) => api.part(ref, pose(o), dir(e), k);
  A.n = (ref, l, e) => {
    if (opts.ensemble) { A(ref, l, typeof e === 'function' ? e(0) : e); return; }
    l.forEach((o, i) => A(ref, o, typeof e === 'function' ? e(i) : e, { noLabel: i > 0 }));
  };
  A.q = (n, q) => { prises[n] = { ...q, p: V(q.p).applyMatrix4(mat4), d: V(q.d).transformDirection(mat4) }; };
  /** Sous-feuille déjà tournée par son propre builder : posée par une matrice donnée dans le repère de l'assemblage. */
  A.sub = (ref, id, m = null, e, o = {}) => { const s = api.sub(id, { ...opts, ...o }); if (m) m.decompose(s.position, s.quaternion, s.scale); api.part(ref, s, dir(e)); return s; };
  A.vue = (d = [1, 0.7, 0.8]) => ({ view: { dir: d, prises } });
  return A;
}
/** Pose d'un objet bâti autour de +Y le long de d au point p ; X local vers « sortie ». */
export const vers = (o, p, d, sortie) => { const g = G(o); repere(p, d, sortie).decompose(g.position, g.quaternion, g.scale); return g; };

// ------------------------------------------------ raccords : chacun rend { o, q } ; q = prise au nez du mâle
const six = (s, y0, h, m = 'zinc') => S.nut(s, h, m, { pos: [0, y0 + h / 2, 0] });
export const male = (r, y, m = 'zinc') => S.lathe([[0, y], [r * 0.86, y], [r * 0.86, y + r * 0.35], [r, y + r * 0.45], [r, y + r * 1.25], [r * 0.6, y + r * 1.8], [r * 0.42, y + r * 1.8], [r * 0.42, y + r * 0.9], [0, y + r * 0.9]], m, { seg: 16 });
const cour = (p, d, k) => V(p).addScaledVector(V(d).normalize(), k).toArray();
/** Droit (055), a : orifice, b : JIC. */
export const D = (a, b, p, d) => { const m = repere(p, d); return { o: vers(droit(a, b), p, d), q: nez(m, [0, boutDroit(a, b), 0], [0, 1, 0]) }; };
/** Le même coude forgé, à peu de facettes, pour la vue d'ensemble. */
const coudeL = (a, b, an) => { const r = J[a], q = J[b], h = (r + q) * 1.5, w = q * 1.9, t = (-an * PI) / 180; return G(six(r * 2.3, r * 0.2, r * 0.6), S.cyl(r * 0.92, h - r * 0.8, 'zinc', { seg: 8, open: true, pos: [0, (h + r * 0.8) / 2 - q * 0.4, 0] }), T(S.box(w, w, w, 'zinc'), [0, h, 0], [0, 0, an === 90 ? 0 : -PI / 8]), T(G(maleL(q, w * 0.53)), [0, h, 0], [0, 0, t])); };
const maleL = (r, y) => S.lathe([[r * 0.95, y], [r, y + r * 0.6], [r, y + r * 1.42], [r * 0.6, y + r * 1.97], [r * 0.42, y + r * 1.97], [0, y + r * 1.1]], 'zinc', { seg: 8 });
/** Coude 90 (052) ou 45 (051), sortie vers s. */
export const C = (a, b, p, d, s, an = 90) => { const m = repere(p, d, s), t = (an * PI) / 180; return { o: vers(etat.leger ? coudeL(a, b, an) : coudeJ(a, b, an), p, d, s), q: nez(m, boutCoude(a, b, an), [Math.sin(t), Math.cos(t), 0]) }; };
/** L'écrou tournant recouvre le mâle : il commence en retrait du nez. */
const recul = (r) => -r * 1.3;
const ecrouT = (r) => G(six(r * 2.75, 0, r * 1.45), S.cyl(r * 1.12, r * 0.4, 'zinc', { seg: 16, pos: [0, r * 1.6, 0] }));
/** Coude tournant (009) sur le nez q, sortie vers s ; long (019) : tube cintré de hauteur h. */
export function CT(a, q, s, h = 0) {
  const r = J[a], p = cour(q.p, q.d, recul(r)), w = r * 1.85;
  const m = repere(p, q.d, s);
  if (!h) { const y = r * 1.6 + w * 0.55; const g = G(ecrouT(r), T(S.box(w, w, w, 'zinc', etat.leger ? {} : { r: w * 0.17 }), [0, y, 0]), T(G(male(r, w * 0.55), S.cyl(r * 0.95, w * 0.3, 'zinc', { seg: 16, pos: [0, w * 0.5, 0] })), [0, y, 0], [0, 0, -PI / 2])); return { o: vers(g, p, q.d, s), q: nez(m, [w * 0.55 + r * 1.8, y, 0], [1, 0, 0]) }; }
  const x = r * 3.1, g = G(ecrouT(r), O.tuyau([[0, r * 1.4, 0], [0, h, 0], [x, h, 0]], r * 0.92, 'zinc', { rc: r * 2.2, radial: etat.leger ? 9 : 16 }), vers(G(six(r * 2.2, 0, r * 0.8), male(r, r * 0.7)), [x, h, 0], [1, 0, 0]));
  return { o: vers(g, p, q.d, s), q: nez(m, [x + r * 2.5, h, 0], [1, 0, 0]) };
}
/** Té tournant (011) sur le nez q, branche latérale vers s : { o, droit, cote }. */
export function TT(a, q, s) {
  const r = J[a], p = cour(q.p, q.d, recul(r)), m = repere(p, q.d, s), b = boutTe(a);
  return { o: vers(te(a), p, q.d, s), droit: nez(m, b.droit, [0, 1, 0]), cote: nez(m, b.cote, [1, 0, 0]) };
}
/** Réduction tournante (010) : femelle a, mâle b. */
export function R(a, b, q) {
  const r = J[a], k = J[b], p = cour(q.p, q.d, recul(r)), m = repere(p, q.d);
  return { o: vers(G(ecrouT(r), S.lathe([[0, r * 1.7], [r * 1.05, r * 1.7], [k * 1.15, r * 2.3], [0, r * 2.3]], 'zinc', { seg: 16 }), six(k * 2.3, r * 2.25, k * 0.9), male(k, r * 2.25 + k * 0.85)), p, q.d), q: nez(m, [0, r * 2.25 + k * 2.65, 0], [0, 1, 0]) };
}
/** Droit à écrou tournant (042) : NPT a dans l'orifice, femelle JIC b au bout. longueur : LT(a, b). */
export const LT = (a, b) => J[a] * 1.6 + J[b] * 1.95;
export const S42 = (a, b, p, d) => ({ o: vers(G(six(J[a] * 2.4, 0, J[a] * 1.2), S.cyl(J[a] * 0.95, J[a] * 0.7, 'zinc', { seg: 14, pos: [0, J[a] * 1.4, 0] }), T(ecrouT(J[b]), [0, J[a] * 1.6 + J[b] * 1.95, 0], [PI, 0, 0]), S.cyl(J[b] * 0.8, 0.0006, 'black', { seg: 14, pos: [0, LT(a, b), 0] })), p, d), q: { p: V(cour(p, d, LT(a, b))), d: V(d), femelle: true } });
/** Mamelon à six pans (207). */
export const mamelon = (r, L, p, d) => vers(G(S.cyl(r, L, 'zinc', { seg: 16, pos: [0, L / 2, 0] }), six(r * 2.5, L * 0.28, L * 0.44)), p, d);

// ------------------------------------------------ boulonnerie
const bv = (d, L) => S.bolt(d, etat.leger ? 0 : L, 'zinc');
export const rondelle = (d, e = 0.0017, y = 0) => etat.leger ? S.cyl(d * 1.12, e, 'zinc', { seg: 8, pos: [0, y + e / 2, 0] }) : S.washer(d * 1.12, d * 0.54, e, 'zinc', { pos: [0, y + e / 2, 0] });
/** Vis (tête vers d, portée en p) et rondelles : { v, w }. */
export const visser = (d0, L, p, d, e = 0.0017) => ({ v: vers(T(bv(d0, L), [0, e, 0]), p, d), w: vers(rondelle(d0, e), p, d) });
export const bouchon = (a, p, d) => vers(bouchonJ(a), p, d);
/** Bouchon à six pans creux affleurant. */
export const noye = (r, p, d, m = 'zinc') => vers(G(S.lathe([[0, -0.001], [r * 1.25, -0.001], [r * 1.25, 0.0006], [r * 1.05, 0.0012], [r * 0.55, 0.0012], [r * 0.55, -0.001]], m, { seg: 18 }), S.cyl(r * 0.52, 0.0008, 'black', { seg: 6, pos: [0, 0.0004, 0] })), p, d);
export const marque = (mot, h, p, rot, fond = '#9a9c9b') => (etat.leger ? null : T(O.texte(mot, h * (0.62 * mot.length + 0.3), h, { fond, cadre: false }), p, rot));
void M;
