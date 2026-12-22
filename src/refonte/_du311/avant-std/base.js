// Relevé du pont avant : P230 (quatre vues d'équerre, 252 px/m) et P212 (dessus de la machine, 228,9 px/m) ramenées en mètres
// dans le repère de la machine. Contrôles : essieu avant x = 1,604 ; axe d'articulation x = 0,018 ; plaque avant x = 1,98.
export * from '../porteur-tvk/base.js';
import { S, G, T, V, PI, fondre, geoDe, pose, repere, mat, THREE, nez, J, coudeJ, droit, boutCoude, boutDroit } from '../porteur-tvk/base.js';

export const E = 252;
/** P230 : dessus (px vertical → x, px horizontal → z), face avant (z, y), côté gauche (x, y). */
export const XP = (p) => 1.0318 + (p - 641.5) / E, ZP = (p) => (434 - p) / E;
export const XS = (p) => 1.0318 - (p - 994.5) / E, YS = (p) => 0.96 + (1232.5 - p) / E;
/** P212 : dessus de la machine. */
export const XM = (p) => (p - 724.9) / 228.9, ZM = (p) => (p - 813.7) / 228.9;

/** Pièces répétées : une par exemplaire (quantité du manuel), ou une seule fondue en vue d'ensemble. l : [[p, dir]…]. */
export function lot(api, ref, l, forme, ecl, { e = false, fin = false, m = 'zinc', suite = false } = {}) {
  if (e && fin) return;
  const geo = geoDe(forme()), un = ([p, d]) => pose(new THREE.Mesh(geo, mat(m)), repere(p, d));
  const ec = (d) => (typeof ecl === 'number' ? V(d).normalize().multiplyScalar(ecl).toArray() : ecl);
  if (e) { api.part(ref, fondre(l.map(un)), ec(l[0][1])); return; }
  l.forEach((q, i) => api.part(ref, un(q), ec(q[1]), { noLabel: suite || i > 0 }));
}
export const boulon = (d, L, e) => () => S.bolt(d, e ? 0 : L, 'zinc', { washer: false });
export const rond = (d, h = d * 0.17, k = 1.05) => () => S.washer(d * k, d * 0.53, h, 'zinc', { pos: [0, h / 2, 0] });
export const ecrou = (d, h = d * 0.86) => () => S.nut(d * 1.5, h, 'zinc', { pos: [0, h / 2, 0] });
export const long = (l, k) => l.map(([p, d]) => [V(p).addScaledVector(V(d).normalize(), k).toArray(), d]);

/** Raccord JIC posé : a orifice, b nez ; rend le nez (mâle) et l'inscrit dans pr. */
export function racc(api, ref, pr, nom, a, b, p, d, sortie, ecl, { angle = 0, k } = {}) {
  const M = repere(p, d, sortie), t = (angle * PI) / 180;
  api.part(ref, pose(G(angle ? coudeR(a, b, angle) : droitR(a, b)), M), ecl ?? V(d).multiplyScalar(0.1).toArray(), k);
  const q = { ...(angle ? nez(M, boutCoude(a, b, angle), [Math.sin(t), Math.cos(t), 0]) : nez(M, [0, boutDroit(a, b), 0], [0, 1, 0])), taille: b };
  if (nom) pr[nom] = q;
  return q;
}
J[10] ??= 0.0111; J[40] ??= 0.036; J[32] ??= 0.029;
/** Repère quelconque donné par ses trois axes et son origine. */
export const axes = (x, y, z, o = [0, 0, 0]) => new THREE.Matrix4().makeBasis(V(x), V(y), V(z)).setPosition(V(o));
export const seg3 = (e, a, b) => (e ? a : b);
/** Bâtit une autre feuille et n'en garde que les formes voulues, rangées par repère. */
export function formes(f, api, opts, garde) {
  const o = {}, r = f({ ...api, sub: () => new THREE.Group(), add: () => {}, part: (k, x) => { if (garde.includes(k)) (o[k] ||= []).push(x); return x; } }, opts);
  return { o, prises: r.view.prises };
}
/** Raccords allégés de la vue d'ensemble : mêmes cotes que droit() et coudeJ(), une dizaine de pans. */
export const mode = { leger: false };
const cl = (r, y0, y1, n = 8) => S.cyl(r, y1 - y0, 'zinc', { seg: n, pos: [0, (y0 + y1) / 2, 0] });
const nezL = (q, y) => S.lathe([[q, y], [q, y + q * 1.25], [q * 0.5, y + q * 1.8], [0, y + q * 1.8]], 'zinc', { seg: 8 });
export const droitR = (a, b) => { if (!mode.leger) return droit(a, b); const r = J[a], q = J[b]; return fondre(cl(r * 1.3, 0, r * 1.15, 6), nezL(q, r * 1.1)); };
export const coudeR = (a, b, an = 90) => {
  if (!mode.leger) return coudeJ(a, b, an);
  const r = J[a], q = J[b], h = r * 1.5 + q * 1.5, w = q * 1.9;
  return fondre(cl(r * 1.3, 0, r * 0.8, 6), cl(r * 0.92, r * 0.7, h), T(G(S.box(w, w, w, 'zinc', { r: 0 }), nezL(q, w * 0.45)), [0, h, 0], [0, 0, (-an * PI) / 180]));
};
