// Mêmes formes que ../outils.js et ../mat-tvk/commun.js ; vues dans la machine (alleger), elles perdent leurs arêtes cassées, leurs
// cordons et une partie de leurs facettes : la famille entière reste sous 150 000 triangles.
import * as O from '../outils.js';
import * as C from '../mat-tvk/commun.js';
const { THREE, T, PI } = O;
let lg = false;
export const alleger = (e) => { lg = !!e; C.alleger(e); };
/** Assemblage lié : le drapeau du parent est rétabli après la construction de l'enfant. */
export const poser = (...a) => { const v = lg, o = O.poser(...a); alleger(v); return o; };
const brut = (pts, ep, m, trous) => { const h = trous.map((t) => new THREE.Path(Array.isArray(t[0]) ? t.map(([x, y]) => new THREE.Vector2(x, y)) : O.arc(t[0], t[1], t[2], 0, 360, 8).slice(0, -1).map(([x, y]) => new THREE.Vector2(x, y)))); const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))); s.holes.push(...h); const g = new THREE.ExtrudeGeometry(s, { depth: ep, bevelEnabled: false }); g.translate(0, 0, -ep / 2); return new THREE.Mesh(g, C.S.box(1, 1, 1, m).material); };
const R = 'rougeMRI';
export const tz = (p, ep, m = R, o = {}) => (lg ? T(brut(p, ep, m, o.trous || []), [0, 0, o.z || 0]) : O.tz(p, ep, m, o));
export const tx = (p, ep, m = R, o = {}) => (lg ? T(brut(p, ep, m, o.trous || []), [o.x || 0, 0, 0], [0, -PI / 2, 0]) : O.tx(p, ep, m, o));
export const ty = (p, ep, m = R, o = {}) => (lg ? T(brut(p, ep, m, o.trous || []), [0, o.y || 0, 0], [PI / 2, 0, 0]) : O.ty(p, ep, m, o));
export const soud = (...a) => (lg ? O.G() : O.soud(...a));
const tour = (pf, m, axe, pos, seg) => C.S.lathe(pf, m, { axis: axe, pos, seg });
export const bague = (re, ri, a, b, m = 'steel', axe = 'y', pos = [0, 0, 0], seg = 48) => (lg ? tour([[ri, a], [re, a], [re, b], [ri, b]], m, axe, pos, Math.min(seg, 24)) : O.bague(re, ri, a, b, m, axe, pos, seg));
export const disque = (r, a, b, m = 'steel', axe = 'y', pos = [0, 0, 0], seg = 48) => (lg ? tour([[0, a], [r, a], [r, b], [0, b]], m, axe, pos, Math.min(seg, 24)) : O.disque(r, a, b, m, axe, pos, seg));
export function hss(a, b, w, h = w, m = R, o = {}) {
  if (!lg) return O.hss(a, b, w, h, m, o);
  const g = O.hss(a, b, w, h, m, { ...o, creux: false }), rc = o.r ?? Math.min(w, h) * 0.16, L = O.V(a).distanceTo(O.V(b)), q = brut(O.rr(w, h, rc, 2), L, m, []); q.position.copy(g.position); q.quaternion.copy(g.quaternion); return q;
}
const rd = (d, ep) => C.S.lathe([[d * 0.6, 0], [d * 1.05, 0], [d * 1.05, ep], [d * 0.6, ep]], 'zinc', { seg: 10 });
export const boulon = (p, dir, d, L, o = {}) => { if (!lg) return C.boulon(p, dir, d, L, o); const { rond = 0.0025, jeu = 0 } = o, k = d * 0.625, a = O.V(dir).normalize().toArray();
  return { vis: C.ori(C.S.lathe([[0, -k], [d * 0.86, -k], [d * 0.86, 0]], 'zinc', { seg: 6 }), C.avance(p, a, -rond - jeu), a), rond: C.ori(rd(d, rond), C.avance(p, a, -rond), a) }; };
export const rondelle = (p, dir, d, e, ep = 0.0025) => (lg ? C.ori(rd(d, ep), p, dir) : C.rondelle(p, dir, d, e, ep));
/** Cloison coudée : au loin, écrou, bouts mâles et coude sans filets. */
export function cloison90(p, avant, vers, t, ep, o = {}) {
  const c = C.cloison90(p, avant, vers, t, ep, o); if (!lg) return c;
  const d = C.D[t], cy = (r, h, y, s = 8) => C.S.cyl(r, h, 'zinc', { seg: s, pos: [0, y, 0] }), ar = O.V(avant).negate().toArray(), v = O.V(vers).normalize().toArray(), k = C.avance(p, ar, ep + d * 1.1);
  return { ...c, o: O.G(C.ori(O.G(cy(d * 0.72, d * 0.45, d * 0.22, 6), cy(d * 0.47, d * 0.95, d * 0.92)), p, avant), C.ori(O.G(cy(d * 0.72, d * 0.45, d * 0.22, 6), cy(d * 0.45, d * 1.1, d * 0.55)), C.avance(p, ar, ep), ar), C.ori(cy(d * 0.47, d * 1.9, d * 0.5), k, v)) };
}
