// Aides de la famille « tete » : solides à dépouille, dents, visserie en rosace.
import * as THREE from 'three';
import { mat } from '../../../viewer/materials.js';
import { S, PI, fondre, axeY, tole, versAxe, G } from '../outils.js';

/** Couvercle triangulé d'un contour [x, z] à la cote y ; trous : contours ou [x, z, r]. */
function couvercle(pts, trous, y, haut, pos, nor) {
  const fc = trous.map((t) => (typeof t[0] === 'number' ? cercleP(t[0], t[1], t[2], 40) : t));
  const v2 = (l) => l.map(([a, b]) => new THREE.Vector2(a, b));
  const C = v2(pts), H = fc.map(v2);
  if (THREE.ShapeUtils.isClockWise(C)) C.reverse();
  for (const h of H) if (!THREE.ShapeUtils.isClockWise(h)) h.reverse();
  const tout = [...C, ...H.flat()];
  for (const f of THREE.ShapeUtils.triangulateShape(C, H)) {
    const l = haut ? [f[2], f[1], f[0]] : f;   // (x, z) direct vu de dessus = sens horaire en Y
    for (const i of l) { pos.push(tout[i].x, y, tout[i].y); nor.push(0, haut ? 1 : -1, 0); }
  }
}
export const cercleP = (cx, cz, r, n = 48) => Array.from({ length: n }, (_, i) => [cx + Math.cos((i / n) * 2 * PI) * r, cz + Math.sin((i / n) * 2 * PI) * r]);
/** Décalage d'un contour fermé vers l'intérieur (petit retrait d), points correspondants. */
export function retrait(pts, d) {
  const n = pts.length; let aire = 0;
  pts.forEach((p, i) => { const q = pts[(i + 1) % n]; aire += p[0] * q[1] - q[0] * p[1]; });
  const s = Math.sign(aire);
  return pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [p[0] - (s * (b[1] - a[1]) * d) / l, p[1] + (s * (b[0] - a[0]) * d) / l];
  });
}
/** Paroi entre niveaux [{ y, pts }] du bas vers le haut ; dehors : normales sortantes. */
function paroi(niv, dehors, pos, nor) {
  const n = niv[0].pts.length;
  let aire = 0; niv[0].pts.forEach((p, i) => { const q = niv[0].pts[(i + 1) % n]; aire += p[0] * q[1] - q[0] * p[1]; });
  const s = (aire > 0 ? 1 : -1) * (dehors ? 1 : -1);
  const nrm = niv.map(({ pts }) => pts.map((p, i) => {
    const a = pts[(i + n - 1) % n], b = pts[(i + 1) % n];
    const e1 = [p[0] - a[0], p[1] - a[1]], e2 = [b[0] - p[0], b[1] - p[1]], u = (e) => { const l = Math.hypot(...e) || 1; return [(s * e[1]) / l, (-s * e[0]) / l]; };
    return [u(e1), u(e2)];
  }));
  for (let k = 0; k < niv.length - 1; k++) {
    const A = niv[k], B = niv[k + 1], dy = B.y - A.y;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, P = [[A.pts[i], A.y, k, i, 1], [A.pts[j], A.y, k, j, 0], [B.pts[j], B.y, k + 1, j, 0], [B.pts[i], B.y, k + 1, i, 1]];
      const ret = Math.hypot(A.pts[i][0] - B.pts[i][0], A.pts[i][1] - B.pts[i][1]);
      const v = P.map(([p, y, kk, ii, w]) => {
        const f = nrm[kk][ii], m = f[0][0] * f[1][0] + f[0][1] * f[1][1] > 0.86 ? [(f[0][0] + f[1][0]) / 2, (f[0][1] + f[1][1]) / 2] : f[w ? 1 : 0];
        const l = Math.hypot(...m) || 1, pente = ret > Math.abs(dy) * 0.3 ? (ret / Math.abs(dy)) * (dehors ? -1 : 1) : 0, q = [m[0] / l, pente, m[1] / l], lq = Math.hypot(...q);
        return [[p[0], y, p[1]], q.map((c) => c / lq)];
      });
      for (const l of s > 0 ? [[0, 2, 1], [0, 3, 2]] : [[0, 1, 2], [0, 2, 3]]) for (const t of l) { pos.push(...v[t][0]); nor.push(...v[t][1]); }
    }
  }
}
/**
 * Pièce de fonderie d'axe Y : niv = niveaux extérieurs [{ y, pts }] du bas vers le haut ; creux = niveaux intérieurs (même
 * idée) ; dessus, dessous : trous des faces ; fond : { y, trous } face intérieure du fond.
 */
export function fonderie(niv, matiere, { creux = null, dessus = [], dessous = [], fond = null } = {}) {
  const pos = [], nor = [], b = niv[0], h = niv.at(-1);
  paroi(niv, true, pos, nor);
  couvercle(h.pts, creux && creux.at(-1).y >= h.y - 1e-6 ? [creux.at(-1).pts, ...dessus] : dessus, h.y, true, pos, nor);
  couvercle(b.pts, creux && creux[0].y <= b.y + 1e-6 ? [creux[0].pts, ...dessous] : dessous, b.y, false, pos, nor);
  if (creux) { paroi(creux, false, pos, nor); if (fond) couvercle(creux[fond.haut ? creux.length - 1 : 0].pts, fond.trous || [], fond.y, !fond.haut, pos, nor); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  return new THREE.Mesh(g, typeof matiere === 'string' ? mat(matiere) : matiere);
}
/** Engrenage à denture droite en développante simplifiée, axe Y, percé. */
export function engrenage(z, module, y0, y1, alesage, m = 'steel', cx = 0, cz = 0, phase = 0) {
  const r = (z * module) / 2, rt = r + module * 0.95, rp = r - module * 1.2, p = [], s = (2 * PI) / z;
  for (let i = 0; i < z; i++) for (const [f, q] of [[-0.36, rp], [-0.25, r], [-0.13, rt], [0.13, rt], [0.25, r], [0.36, rp]]) { const a = phase + (i + f) * s; p.push([Math.cos(a) * q, Math.sin(a) * q]); }
  const o = tole('y', p, (y0 + y1) / 2, y1 - y0, m, alesage ? [[0, 0, alesage]] : []); o.position.x += cx; o.position.z += cz; return G(o);
}
/** Cannelures intérieures : bague dont l'alésage est denté. */
export function moyeuCannele(rExt, rInt, n, y0, y1, m = 'steel', creux = 0.14) {
  const p = [], s = (2 * PI) / n;
  for (let i = 0; i < n; i++) for (const [f, q] of [[0, 1], [0.42, 1], [0.5, 1 + creux], [0.92, 1 + creux]]) { const a = (i + f) * s; p.push([Math.cos(a) * rInt * q, Math.sin(a) * rInt * q]); }
  return tole('y', cercleP(0, 0, rExt, 56), (y0 + y1) / 2, y1 - y0, m, [p]);
}
/** Vis à tête hexagonale (dessous de tête à l'origine, tête vers +dir), rondelle à part. */
export function visH(d, L, m = 'zinc') {
  return G(S.bolt(d, L, m));
}
/** Vis à tête 12 pans à embase (TPFS). */
export function vis12(d, L, m = 'blackOxide') {
  const p = []; for (let i = 0; i < 24; i++) { const a = (i / 24) * 2 * PI, r = d * (i % 2 ? 0.66 : 0.75); p.push([Math.cos(a) * r, Math.sin(a) * r]); }
  return fondre(S.lathe([[0, -L], [d * 0.42, -L], [d * 0.5, -L + d * 0.12], [d * 0.5, 0], [d * 1.0, 0], [d * 1.0, d * 0.22], [d * 0.78, d * 0.36], [0, d * 0.36]], m, { seg: 20 }), tole('y', p, d * 0.68, d * 0.7, m), S.cyl(d * 0.34, d * 0.02, 'black', { seg: 12, pos: [0, d * 1.035, 0] }));
}
/** Pose un objet bâti le long de +Y : origine en pos, +Y vers dir. */
export function surAxe(o, pos, dir) { const g = G(o); versAxe(pos, dir).decompose(g.position, g.quaternion, g.scale); return g; }
/** Orifice hydraulique lamé dans une face : collerette usinée et trou sombre ; +Y sort. */
export const orifice = (r, m = 'steel') => G(
  S.lathe([[r, 0.0002], [r * 1.55, 0.0002], [r * 1.55, 0.0012], [r * 1.02, 0.0012], [r, -0.0002]], m, { seg: 28 }),
  S.lathe([[r * 0.98, 0.0012], [r * 0.9, 0.0008], [r * 0.9, 0.0006], [0, 0.0006]], 'black', { seg: 24 }));
export { axeY };
