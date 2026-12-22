// Embouts des boyaux de la 5200 (type et unité 2500) : même place et même interface que raccord() de _commun/raccords.js,
// mais proportions selon le diamètre (un 1/4 po a une longue douille mince, un 2 po une douille courte et large), corps
// zingué, douille ternie, et moins de facettes sur les petits.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as S from '../../viewer/shapes.js';
import { mat, withFinish } from '../../viewer/materials.js';

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p)), Y = new THREE.Vector3(0, 1, 0);
const ternis = new Map();
/** Zinc terni : 0 douille grise mate, 1 corps, 2 chromatage jaune passé (petites lignes). */
function terni(k) {
  if (!ternis.has(k)) {
    const m = new THREE.MeshStandardMaterial({ color: [0x8f9091, 0xa3a5a6, 0x9c8d5e][k], metalness: 0.62, roughness: [0.5, 0.4, 0.46][k], polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
    m.name = ['zinc-douille', 'zinc-terni', 'zinc-jaune'][k];
    ternis.set(k, withFinish(m, 'machined', { fine: 0.05 }));
  }
  return ternis.get(k);
}
const cache = new Map(), memo = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
const lot = (...l) => mergeGeometries(l.flatMap((o) => { const r = []; o.updateMatrixWorld(true); o.traverse((c) => { if (!c.isMesh) return; const g = c.geometry.index ? c.geometry.toNonIndexed() : c.geometry.clone(); g.applyMatrix4(c.matrixWorld); for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k); r.push(g); }); return r; }), false);
const seg = (r) => (r > 0.02 ? 16 : r > 0.0125 ? 12 : r > 0.006 ? 9 : 8);
const tour = (p, r, n = seg(r)) => S.lathe(p.map(([a, b]) => [a * r, b * r]), 'zinc', { seg: n });
/** Six-pans chanfreiné de y0 à y1, surplat s (en rayons). */
const six = (r, s, y0, y1) => { const c = (y1 - y0) * 0.14; return tour([[s * 0.42, y0], [s * 0.5, y0], [s * 0.577, y0 + c], [s * 0.577, y1 - c], [s * 0.5, y1], [s * 0.3, y1]], r, 6); };

// Longueurs en rayons, le long de l'axe : écrou, col, douille ; interpolées entre 1/4 po (petit) et 2 po (gros).
const part = (r) => Math.min(1, Math.max(0, (r - 0.0072) / (0.0285 - 0.0072)));
const cote = (r, a, b) => a + (b - a) * part(r);
const ADAPT = 0.85, ECROU = 1.25, COL = 0.5, ENTREE = 1.0;
const LD = (r) => cote(r, 4.3, 2.5), RD = (r) => cote(r, 1.5, 1.38);

const adaptateur = (r) => memo(`a${r}`, () => lot(tour([[1.2, -0.06], [1.2, 0.09], [0.9, 0.09]], r), six(r, cote(r, 2.7, 2.5), 0.06, 0.8)));
const ecrou = (r) => memo(`e${r}`, () => lot(six(r, cote(r, 2.9, 2.7), 0, cote(r, 0.95, 0.75)), tour([[1.12, 0.6], [1.08, cote(r, 1.1, 0.9)], [0.7, 1.25], [0, 1.25]], r)));
const douille = (r) => memo(`d${r}`, () => {
  const L = LD(r), R = RD(r), m = r > 0.02 ? 4 : r > 0.0105 ? 3 : 2, e = (L - 0.9) / m, p = [[0.66, -0.15], [R * 0.93, COL], [R, COL + 0.12]];
  for (let i = 0; i < m; i++) { const y = COL + 0.45 + i * e; p.push([R, y], [R * 0.87, y + 0.1], [R * 0.87, y + e * 0.4], [R, y + e * 0.42 + 0.12]); }
  p.push([R, COL + L - 0.1], [R * 0.94, COL + L], [0.98, COL + L]);
  return lot(tour(p, r));
});

/** Voir raccord() de _commun/raccords.js. Rend { objet, p, d }. */
export function raccord(q, r, { vers = null, coude = null, adapt = true, mat: zinc = null } = {}) {
  const g = new THREE.Group(), D = V(q.d).normalize(), corps = zinc && zinc !== 'zinc' ? (typeof zinc === 'string' ? mat(zinc) : zinc) : terni(r < 0.008 ? 2 : 1), fut = zinc && zinc !== 'zinc' ? corps : terni(0);
  const poser = (geo, p, d, m) => { const o = new THREE.Mesh(geo, m); o.position.copy(p); o.quaternion.setFromUnitVectors(Y, d); g.add(o); return o; };
  let p = V(q.p), d = D.clone();
  if (adapt) { poser(adaptateur(r), p, D, corps); p.addScaledVector(D, ADAPT * r); }
  poser(ecrou(r), p, D, corps); p.addScaledVector(D, ECROU * r);
  if (vers) {
    const W = V(vers).normalize(), an = (D.angleTo(W) * 180) / Math.PI, angle = coude ?? (an < 25 ? 0 : an < 68 ? 45 : 90);
    if (angle) {
      const N = W.clone().addScaledVector(D, -W.dot(D)); if (N.lengthSq() < 1e-8) N.set(D.y, D.z, D.x).cross(D);
      N.normalize();
      const R = cote(r, 2.6, 1.9) * r, A = (angle * Math.PI) / 180, p0 = p.clone().addScaledVector(D, -0.2 * r), pts = [p0];
      for (let i = 0; i <= 8; i++) { const t = (A * i) / 8; pts.push(p0.clone().addScaledVector(D, 0.2 * r + R * Math.sin(t)).addScaledVector(N, R * (1 - Math.cos(t)))); }
      d = D.clone().multiplyScalar(Math.cos(A)).addScaledVector(N, Math.sin(A)).normalize();
      pts.push(pts.at(-1).clone().addScaledVector(d, 0.35 * r));
      const m = poser(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, false, 'centripetal'), r > 0.0125 ? 12 : 8, cote(r, 0.68, 0.8) * r, Math.max(7, seg(r) - 3), false), new THREE.Vector3(), Y, corps); m.userData.coude = true;
      p = pts.at(-1).clone();
    }
  }
  poser(douille(r), p, d, fut);
  return { objet: g, p: p.clone().addScaledVector(d, (COL + ENTREE) * r), d };
}

/** Réglage de la patine pour ces zincs : l'embout reste lisible entre deux boyaux poussiéreux (index.js des deux machines). */
export const ZINCS = Object.fromEntries(['zinc-douille', 'zinc-terni', 'zinc-jaune'].map((n) => [n, { poussiere: 0.35, huile: 0.35, frottements: 0.3 }]));
