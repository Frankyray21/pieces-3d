// Boyau branché à ses deux bouts, comme brancher() de ../_commun/raccords.js. Le tracé, long à simuler, est lu dans traces.js
// quand les deux bouts n'ont pas bougé ; sinon il est recalculé. Refaire traces.js après un changement de tracé : refaire-traces.mjs.
import * as THREE from 'three';
import { raccord, corde, gaine } from '../_commun/raccords.js';
import TRACES from './traces.js';

const pres = (t, i, p) => Math.hypot(t[i] - p.x * 1e4, t[i + 1] - p.y * 1e4, t[i + 2] - p.z * 1e4) < 12;
/** Ajoute les tracés d'une machine réelle (src/refonte/stm1500-NNNN/traces.js) ; ses clés commencent par son identifiant. */
export const ajouterTraces = (t) => Object.assign(TRACES, t);
/** Ouvre les coudes plus serrés que le rayon R, bouts tenus : la ligne se détend peu à peu autour de chaque pli. */
function assouplir(p, R, bas) {
  const n = p.length, a = new THREE.Vector3(), b = new THREE.Vector3(), m = new THREE.Vector3();
  for (let t = 0; t < 400; t++) {
    const zone = new Set();
    for (let i = 2; i < n - 2; i++) { a.copy(p[i]).sub(p[i - 1]); b.copy(p[i + 1]).sub(p[i]); const an = a.angleTo(b); if (an > 1e-3 && (a.length() + b.length()) / 2 / an < R) for (let j = i - 7; j <= i + 7; j++) if (j > 2 && j < n - 3) zone.add(j); }
    if (!zone.size) break;
    for (const i of zone) { m.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(4).sub(p[i - 2]).sub(p[i + 2]).multiplyScalar(1 / 6); p[i].lerp(m, 0.8); if (bas !== null && p[i].y < bas) p[i].y = bas; }
  }
}
/** Boîtes assez près du chemin prévu pour gêner le boyau (les autres ne font que ralentir le calcul). */
function proches(boites, A, B, via, m = 0.4) {
  const P = [A.p, ...via, B.p].map((v) => (v.isVector3 ? v : new THREE.Vector3(...v))), l = [];
  for (let i = 0; i + 1 < P.length; i++) { const n = Math.ceil(P[i].distanceTo(P[i + 1]) / 0.1) || 1; for (let j = 0; j <= n; j++) l.push(P[i].clone().lerp(P[i + 1], j / n)); }
  return boites.filter((q) => {
    const [x0, x1, y0, y1, z0, z1] = q.b || q, C = q.b ? Math.cos(q.a) : 1, S = q.b ? Math.sin(q.a) : 0, [cx, cy] = q.b ? q.c : [0, 0];
    return l.some((v) => { const X = v.x - cx, Y = v.y - cy, x = cx + X * C + Y * S, y = cy - X * S + Y * C; return x > x0 - m && x < x1 + m && y > y0 - m && y < y1 + m && v.z > z0 - m && v.z < z1 + m; });
  });
}
/** Points du boyau, du bout a au bout b ({ p, d } rendus par raccord). boites peut être une fonction (évaluée si l'on simule). */
export function trace(cle, a, b, r, { boites = [], ...o } = {}) {
  const dev = globalThis.__traces, t = TRACES[cle]; // dev : table remplie par refaire-traces.mjs
  if (t && pres(t, 0, a.p) && pres(t, t.length - 3, b.p) && (!dev || dev.garde?.(cle, [a.p, a.d, b.p, b.d, r, o]))) return Array.from({ length: t.length / 3 }, (_, i) => new THREE.Vector3(t[i * 3] / 1e4, t[i * 3 + 1] / 1e4, t[i * 3 + 2] / 1e4));
  const { souple, ...q } = o, p = corde(a, b, r, { boites: typeof boites === 'function' ? boites() : boites, ...q });
  if (souple) assouplir(p, souple * r, q.sol === null || q.sol === false ? null : (q.sol || 0) + r);
  dev?.set(cle, p.flatMap((v) => v.toArray().map((c) => Math.round(c * 1e4))));
  return p;
}
/** Mêmes options que brancher(). cle : nom du tracé ; userData.points : tracé suivi (pour les boyaux posés après lui). */
export function poseBoyau(cle, A, B, r, { versA = null, versB = null, raccordA = {}, raccordB = {}, mat = 'hose', matRaccord = 'zinc', circuit = null, radial, ...o } = {}) {
  const a = raccord(A, r, { vers: versA, mat: matRaccord, ...raccordA }), b = raccord(B, r, { vers: versB, mat: matRaccord, ...raccordB });
  const pts = trace(cle, a, b, r, o), m = gaine(pts, r, mat, radial ? { radial } : {});
  if (circuit) { const [id, nom, de, vers] = circuit; Object.assign(m.userData, { circuit: id, circuitLabel: nom, circuitFrom: de, circuitTo: vers }); }
  const g = new THREE.Group(); g.add(m, a.objet, b.objet); g.userData.points = pts; g.userData.rayon = r;
  return g;
}
/** Obstacles d'un boyau déjà posé : une boîte par tronçon ; au sol, elle descend jusqu'au sol (l'autre boyau passe par-dessus). */
export const boitesDe = (g) => { const { points: p, rayon: r } = g.userData, l = []; for (let i = 0; i + 1 < p.length; i++) { const [a, b] = [p[i], p[i + 1]], y = Math.min(a.y, b.y) - r; l.push([Math.min(a.x, b.x) - r * 0.8, Math.max(a.x, b.x) + r * 0.8, y < 0.03 ? -0.01 : y, Math.max(a.y, b.y) + r, Math.min(a.z, b.z) - r * 0.8, Math.max(a.z, b.z) + r * 0.8]); } return l; };

/** Suite de boyaux d'une même place : chacun contourne les obstacles et ceux déjà posés (au sol, il passe par-dessus). */
export function poseur(prefixe, { boites: fixes = [], ajouter = null, ...defauts } = {}) {
  const poses = [];
  const mener = (nom, A, B, r, { boites = [], ...o } = {}) => { const g = poseBoyau(`${prefixe}/${nom}`, A, B, r, { ...defauts, boites: () => proches([...fixes, ...(typeof boites === 'function' ? boites() : boites), ...poses.flatMap(boitesDe)], A, B, o.via || []), ...o }); g.userData.nom = nom; poses.push(g); return ajouter ? ajouter(g) : g; };
  return { poses, mener };
}

/** Point de l'outil « Entretien » posé sur la pièce même (plusieurs exemplaires : une pastille chacun). id : celui d'entretien.json. */
export const etiquette = (o, type, id) => { o.userData.entretien = { type, id }; return o; };
