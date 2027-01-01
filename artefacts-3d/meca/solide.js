// Solides taillés : un corps de fonderie se fait plein, puis on le perce et on l'ouvre comme un vrai écorché.
// Chaque face garde la matière de l'outil qui l'a faite : M.usine pour un alésage, M.coupe pour la tranche ouverte.
// Le calcul est long (10 à 30 ms par outil) : tout passe par cuire(), qui garde le résultat et que la page reçoit déjà calculé.
import * as THREE from 'three';
import { ADDITION, Brush, Evaluator, INTERSECTION, SUBTRACTION } from 'three-bvh-csg';
import { M, TAU, groupe, maille, nomMatiere } from './outils.js';

const calcul = new Evaluator(); calcul.useGroups = true; calcul.attributes = ['position', 'normal'];
/** Pièce fermée (maille, groupe ou géométrie) prête à tailler. Les groupes sont réunis un par un. */
function brosse(o, matiere) {
  if (o instanceof Brush) return o;
  if (o.isBufferGeometry) o = maille(o, matiere || M.gris);
  o.updateWorldMatrix(true, true);
  if (!o.isMesh) { const L = []; o.traverse((c) => c.isMesh && L.push(c)); return L.map((c) => brosse(c)).reduce((a, b) => calcul.evaluate(a, b, ADDITION)); }
  const g = new THREE.BufferGeometry(), src = o.geometry;
  g.setAttribute('position', src.attributes.position.clone()); g.setAttribute('normal', src.attributes.normal.clone());
  g.setIndex(src.index ? src.index.clone() : [...Array(src.attributes.position.count).keys()]); g.applyMatrix4(o.matrixWorld);
  if (o.matrixWorld.determinant() < 0) { const I = g.index; for (let i = 0; i < I.count; i += 3) { const a = I.getX(i); I.setX(i, I.getX(i + 1)); I.setX(i + 1, a); } }
  const b = new Brush(g, o.material); b.updateMatrixWorld(true); return b;
}
const faire = (op) => (a, ...outils) => outils.flat().filter(Boolean).reduce((s, q) => { const r = calcul.evaluate(s, brosse(q), op); r.updateMatrixWorld(true); return r; }, brosse(a));
/** a moins les outils : soustraire(corps, cylindre, ...). Un outil doit dépasser la face qu'il perce. */
export const soustraire = faire(SUBTRACTION);
export const unir = faire(ADDITION);
export const intersecter = faire(INTERSECTION);

/** Cylindre plein d'axe 'x', 'y' ou 'z' entre a et b, centré sur (u, v) dans les deux autres axes, pris dans l'ordre x, y, z. Matière d'une surface usinée par défaut. */
export function foret(axe, a, b, r, u = 0, v = 0, m = M.usine, n = 28) {
  const g = new THREE.CylinderGeometry(r, r, b - a, n), c = (a + b) / 2;
  if (axe === 'x') { g.rotateZ(Math.PI / 2); g.translate(c, u, v); } else if (axe === 'y') g.translate(u, c, v); else { g.rotateX(Math.PI / 2); g.translate(u, v, c); }
  return maille(g, m);
}
/** Alésage à gradins d'axe X : [[x0, x1, r], ...], en un seul outil quand les gradins se suivent. */
export const gradins = (troncons, m = M.usine, n = 36) => troncons.map(([a, b, r]) => foret('x', a, b, r, 0, 0, m, n));
export const pave = (x0, x1, y0, y1, z0, z1, m = M.gris) => { const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0); g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2); return maille(g, m); };
/** Pavé aux arêtes adoucies (bloc de fonderie ou d'aluminium) ; r : rayon des quatre arêtes suivant X, ch : chanfrein des deux bouts. */
export function bloc(x0, x1, y0, y1, z0, z1, r = 0.006, m = M.gris, ch = r * 0.5) {
  const l = z1 - z0, h = y1 - y0, s = new THREE.Shape(), a = -l / 2 + ch, b = -h / 2 + ch, L = l - 2 * ch, H = h - 2 * ch, k = Math.max(1e-4, r - ch);
  s.moveTo(a + k, b); s.lineTo(a + L - k, b); s.quadraticCurveTo(a + L, b, a + L, b + k); s.lineTo(a + L, b + H - k); s.quadraticCurveTo(a + L, b + H, a + L - k, b + H); s.lineTo(a + k, b + H); s.quadraticCurveTo(a, b + H, a, b + H - k); s.lineTo(a, b + k); s.quadraticCurveTo(a, b, a + k, b);
  const g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0 - 2 * ch, bevelEnabled: ch > 0, bevelThickness: ch, bevelSize: ch, bevelSegments: 1, curveSegments: 4 }); g.translate(0, 0, ch); g.rotateY(Math.PI / 2); g.translate(x0, (y0 + y1) / 2, (z0 + z1) / 2);
  return maille(g, m);
}
/** Outil d'ouverture : tout ce qui est devant le plan z = z0 (la moitié tournée vers l'œil), entre x0 et x1. Ses faces deviennent des tranches (M.coupe). */
export const devantPlan = (z0 = 0, x0 = -5, x1 = 5, h = 5) => pave(x0, x1, -h, h, z0, z0 + 10, M.coupe);
/** Outil d'ouverture en quartier, comme ouvert(a, b) : angles en degrés depuis le haut (+Y) vers l'œil (+Z). */
export function quartier(a = -15, b = 105, x0 = -5, x1 = 5, R = 5) {
  const n = Math.max(2, Math.ceil((b - a) / 30)), s = new THREE.Shape(); s.moveTo(0, 0);
  for (let i = 0; i <= n; i++) { const t = ((a + ((b - a) * i) / n) * TAU) / 360; s.lineTo(-R * Math.sin(t), R * Math.cos(t)); }
  const g = new THREE.ExtrudeGeometry(s, { depth: x1 - x0, bevelEnabled: false }); g.rotateY(Math.PI / 2); g.translate(x0, 0, 0);
  return maille(g, M.coupe);
}

const CUITS = (globalThis.__SOLIDES__ ||= {}), faits = new Map();
/** Un solide taillé, sous un nom qui dit tout ce qui le fait changer (options, ouvert ou fermé). Le calcul ne se fait qu'une fois. Rend un groupe : une maille par matière. */
export function cuire(nom, tailler) {
  if (!faits.has(nom)) faits.set(nom, CUITS[nom] ? CUITS[nom].map(decoder) : separer(tailler()));
  return groupe(...faits.get(nom).map(([g, m]) => maille(g, M[m] || M.gris)));
}
/** Solides calculés depuis l'ouverture de la page, sous une forme compacte : sert à la construction de la page, qui les emporte déjà faits. */
export const cuits = () => Object.fromEntries([...faits].map(([k, L]) => [k, L.map(coder)]));
/** Une géométrie par matière, sommets communs réunis. */
function separer(r) {
  const b = brosse(r), G = b.geometry, P = G.attributes.position, R = G.attributes.normal, I = G.index, mats = [].concat(b.material), n = I ? I.count : P.count, par = new Map();
  for (const { start, count, materialIndex } of G.groups.length ? G.groups : [{ start: 0, count: n, materialIndex: 0 }]) {
    const nom = nomMatiere(mats[materialIndex]); if (!nom) throw new Error('solide.js : les pièces à tailler prennent une matière de M');
    if (!par.has(nom)) par.set(nom, { pos: [], nor: [], idx: [], vus: new Map() }); const q = par.get(nom);
    for (let i = start; i < Math.min(n, start + count); i += 3) {
      const T = [0, 1, 2].map((k) => { const v = I ? I.getX(i + k) : i + k, c = [P.getX(v), P.getY(v), P.getZ(v)].map((x) => Math.round(x * 2e5)), d = [R.getX(v), R.getY(v), R.getZ(v)].map((x) => Math.round(x * 60)), cle = `${c},${d}`; if (!q.vus.has(cle)) { q.vus.set(cle, q.pos.length / 3); q.pos.push(...c.map((x) => x / 2e5)); q.nor.push(R.getX(v), R.getY(v), R.getZ(v)); } return q.vus.get(cle); });
      if (T[0] !== T[1] && T[1] !== T[2] && T[0] !== T[2]) q.idx.push(...T);
    }
  }
  return [...par].filter(([, q]) => q.idx.length).map(([nom, q]) => [geo(q.pos, q.nor, q.idx), nom]);
}
function geo(pos, nor, idx) { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2)); g.setIndex(idx); return g; }
const b64 = (t) => { const u = new Uint8Array(t.buffer); let s = ''; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); };
const lire = (s, T) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < u.length; i++) u[i] = b.charCodeAt(i); return new T(u.buffer); };
/** Positions sur 16 bits dans leur boîte, normales sur 8 bits. */
function coder([g, m]) {
  const P = g.attributes.position.array, N = g.attributes.normal.array, I = g.index.array, mn = [1e9, 1e9, 1e9], mx = [-1e9, -1e9, -1e9]; for (let i = 0; i < P.length; i++) { const k = i % 3; mn[k] = Math.min(mn[k], P[i]); mx[k] = Math.max(mx[k], P[i]); }
  const e = mx.map((v, k) => Math.max(1e-6, v - mn[k]) / 65535);
  return [m, mn.map((v) => +v.toFixed(6)), e.map((v) => +v.toPrecision(7)), b64(Uint16Array.from(P, (v, i) => Math.round((v - mn[i % 3]) / e[i % 3]))), b64(Int8Array.from(N, (v) => Math.round(v * 127))), b64(P.length / 3 > 65535 ? Uint32Array.from(I) : Uint16Array.from(I)), P.length / 3 > 65535 ? 1 : 0];
}
function decoder([m, mn, e, p, n, i, long]) { const P = Float32Array.from(lire(p, Uint16Array), (v, k) => mn[k % 3] + v * e[k % 3]), N = Float32Array.from(lire(n, Int8Array), (v) => v / 127); return [geo(P, N, [...lire(i, long ? Uint32Array : Uint16Array)]), m]; }
