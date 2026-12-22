// Repères de relevé de la cabine et du compartiment (DU311 sur roues), ramenés dans le repère de la machine. Voir RELEVE.md.
// La cabine est en travers : l'avant du conducteur regarde la GAUCHE de la machine (-Z) ; sa droite, l'avant (+X).
import { S, G, T, P, V, PI, THREE, fondre, geoDe, mat, repere, pose, J, tole, conge, pliage, imprime, boutDroit, boutCoude, boutTe } from '../porteur-std/base.js';
export * from '../porteur-std/base.js';
import { prise } from '../../_commun/raccords.js';
export { prise };

/** P280, vue de côté (297 px/m) : z et y ; vue de dessous : x. */
export const Z = (p) => 1.0 - (p - 682) / 297;
export const Y = (p) => 1.053 + (646 - p) / 297;
export const X = (d) => -0.4475 - (d - 1658) / 297;
/** P282, vue de dessus (324 px/m) : z et x. */
export const Z2 = (p) => 1.0 - (p - 424.5) / 324;
export const X2 = (r) => -0.1074 - (701 - r) / 324;
/** P234, vue de face (470,6 px/m) : x et y ; vue de dessus : z ; vue de bout : z. */
export const XS = (p) => -0.363 + (p - 1167) / 470.6;
export const YS = (p) => 0.4 + (1604 - p) / 470.6;
export const XD = (p) => -0.09 - (p - 392) / 470.6;
export const ZS = (p) => 1.0 - (564 - p) / 470.6;

/** Bâti dans un repère « conducteur » (x devant lui, z à sa droite), rendu dans l'axe de la machine. */
export const COND = [0, PI / 2, 0];
export const cond = (o, pos = [0, 0, 0]) => P(o, pos, COND);

/** Tôle verticale entre deux points [x, z] : contour [s, y] (s le long de A vers B), épaisseur centrée sur le plan. */
export function pan(A, B, pts, t, m = 'rougeMRI', trous = []) {
  const u = V([B[0] - A[0], 0, B[1] - A[1]]).normalize(), g = G(tole('z', pts, 0, t, m, trous));
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u, V([0, 1, 0]), V([-u.z, 0, u.x])));
  g.position.set(A[0], 0, A[1]);
  return G(g);
}
export const long2 = (A, B) => Math.hypot(B[0] - A[0], B[1] - A[1]);
/** Bord supérieur roulé d'une tôle, de A à B (3D), rabattu vers « dedans », lèvre descendante. */
export function rebord(A, B, dedans, { w = 0.043, h = 0.05, l = 0.022, t = 0.005, m = 'rougeMRI', r = 0.013 } = {}) {
  const a = V(A), b = V(B), z = b.clone().sub(a), L = z.length(); z.normalize();
  let x = V(dedans); x.addScaledVector(z, -x.dot(z)).normalize(); const y = new THREE.Vector3().crossVectors(z, x); const s = y.y < 0 ? -1 : 1;
  const pts = pliage([[0, -h * s], [0, 0], [w, 0], [w, -l * s]], t, r);
  const o = G(S.extrude(pts, L, m));
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); o.position.copy(a).add(b).multiplyScalar(0.5);
  return G(o);
}
/** Oreille de levage : contour arrondi percé, normale selon l'axe. */
export function oreille(n, c, a0, y0, w, h, t, trou = 0.013, m = 'rougeMRI') {
  return tole(n, conge([[a0 - w * 0.75, y0], [a0 + w * 0.75, y0], [a0 + w / 2, y0 + h, w * 0.46], [a0 - w / 2, y0 + h, w * 0.46]], 0, 6), c, t, m, [[a0, y0 + h - w * 0.52, trou]]);
}
const memoire = new Map();
/** Forme répétée : bâtie une fois, clonée ensuite (géométries partagées). */
export const mem = (k, f) => { if (!memoire.has(k)) memoire.set(k, fondre(f())); return memoire.get(k).clone(); };
/** Collecte : un objet par exemplaire dans la feuille ; un seul maillage par repère et par matière en mode ensemble. */
export function collecte(api, e) {
  const M = new Map();
  return { e,
    mets(ref, o, ecl = [0, 0, 0]) { if (!M.has(ref)) M.set(ref, []); M.get(ref).push([o, ecl]); return o; },
    fin(uniques = []) { for (const [ref, l] of M) if (ref === null) l.forEach(([o]) => api.add(o)); else if (e || uniques.includes(ref)) api.part(ref, fondre(l.map((q) => q[0])), l[0][1]); else l.forEach(([o, k], i) => api.part(ref, o, k, { noLabel: i > 0 })); },
  };
}
/** Mêmes raccords pour la machine complète : six-pans et nez, même encombrement. */
const hx = (r, a, b) => new THREE.Mesh(new THREE.CylinderGeometry(r, r, b - a, 6, 1).translate(0, (a + b) / 2, 0), mat('zinc'));
const nx = (r, a, b) => new THREE.Mesh(new THREE.CylinderGeometry(r * 0.7, r, b - a, 9, 1, true).translate(0, (a + b) / 2, 0), mat('zinc'));
const dl = (a, b) => () => [hx(J[a] * 1.3, 0, J[a] * 1.2), nx(J[b], J[a] * 1.2, boutDroit(a, b)), hx(J[b] * 0.7, boutDroit(a, b) - 0.001, boutDroit(a, b))];
const cl = (a, b) => () => { const [x, y] = boutCoude(a, b); return [hx(J[a] * 1.25, 0, y + J[b] * 0.8), T(G(nx(J[b], 0, x)), [0, y, 0], [0, 0, -PI / 2]), T(G(hx(J[b] * 0.7, x - 0.001, x)), [0, y, 0], [0, 0, -PI / 2])]; };
const tl = (a, d = 0) => () => { const { droit: [, h], cote: [x, y] } = boutTe(a); return [hx(J[a] * 1.3, 0, y + d), nx(J[a], y + d, h + d), T(G(nx(J[a], 0, x)), [0, y + d, 0], [0, 0, -PI / 2])]; };
const LEGERS = { d6: dl(6, 6), d46: dl(4, 6), d64: dl(6, 4), d44: dl(4, 4), d8: dl(8, 8), d12: dl(12, 12), d16: dl(16, 16), c6: cl(6, 6), c46: cl(4, 6), c24: cl(2, 4), c12: cl(12, 12), c126: cl(12, 6), tt6: tl(6), te12: tl(12), te6: tl(6, 0.006) };
/** Raccord posé : forme bâtie vers +Y, bouts locaux [[p, d]…] ; rend les nez (prises mâles) dans le repère de la feuille. */
export function monte(c, ref, k, f, pos, dir, sortie, ecl, bouts = []) {
  const M = repere(pos, dir, sortie), l = c.e && LEGERS[k]; c.mets(ref, pose(G(l ? mem('l' + k, l) : mem(k, f)), M), ecl);
  return bouts.map(([p, d]) => ({ p: V(p).applyMatrix4(M), d: V(d).transformDirection(M), male: true }));
}
export const plus = (p, d, l) => V(p).addScaledVector(V(d).normalize(), l).toArray();

// ------------------------------------------------ tôle larmée d'aluminium (photos U116)
let larmes = null;
function matLarmes() {
  if (larmes) return larmes;
  if (typeof document === 'undefined') return (larmes = mat('castAlu'));
  const img = (fond, trait) => {
    const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.fillStyle = fond; g.fillRect(0, 0, 256, 256);
    for (let i = -1; i < 5; i++) for (let j = -1; j < 5; j++) { g.save(); g.translate(i * 64 + 32, j * 64 + 32); g.rotate((i + j) % 2 ? PI / 4 : -PI / 4); g.fillStyle = trait; g.beginPath(); g.ellipse(0, 0, 27, 7, 0, 0, 2 * PI); g.fill(); g.restore(); }
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / 0.11, 1 / 0.11); t.anisotropy = 8; return t;
  };
  const map = img('#9c9d9d', '#c9caca'); map.colorSpace = THREE.SRGBColorSpace;
  larmes = new THREE.MeshStandardMaterial({ map, bumpMap: img('#000', '#fff'), bumpScale: 1.6, metalness: 0.62, roughness: 0.42, polygonOffset: true, polygonOffsetFactor: 0 });
  larmes.name = 'alu-larme';
  return larmes;
}
/** Tôle larmée : tôle d'aluminium et sa face relevée. n : normale (x, y), sens : côté des larmes. */
export function larmee(n, pts, c, t, sens = 1, trous = []) {
  const s = new THREE.Shape(pts.map(([a, b]) => new THREE.Vector2(a, b)));
  for (const h of trous) { const p = new THREE.Path(); if (Array.isArray(h[0])) p.setFromPoints(h.map(([a, b]) => new THREE.Vector2(a, b))); else p.absarc(h[0], h[1], h[2], 0, 2 * PI, true); s.holes.push(p); }
  const g = new THREE.ShapeGeometry(s, 8), q = g.attributes.position, nn = g.attributes.normal, e = c + sens * (t / 2 + 0.0004);
  const d = n === 'y' ? -1 : -1; // contour [x, z] ou [z, y] : la face de la forme regarde -Y ou -X
  for (let i = 0; i < q.count; i++) { const a = q.getX(i), b = q.getY(i); if (n === 'y') { q.setXYZ(i, a, e, b); nn.setXYZ(i, 0, sens, 0); } else { q.setXYZ(i, e, b, a); nn.setXYZ(i, sens, 0, 0); } }
  if (sens !== d) { const I = g.index.array; for (let i = 0; i < I.length; i += 3) { const k = I[i + 1]; I[i + 1] = I[i + 2]; I[i + 2] = k; } }
  return G(tole(n, pts, c, t, 'castAlu', trous), new THREE.Mesh(g, matLarmes()));
}
/** Cadran de manomètre imprimé (psi), rayon r, face +Z. */
export function cadran(max, r, part = 0.35) {
  const o = imprime(`cadran${max}`, 0.06, 0.06, (g, W) => {
    const c = W / 2; g.strokeStyle = '#17181a'; g.fillStyle = '#17181a'; g.textAlign = 'center'; g.textBaseline = 'middle';
    for (let i = 0; i <= 50; i++) { const a = ((-225 + i * 5.4) * PI) / 180, R = W * 0.44, l = i % 10 ? W * 0.03 : W * 0.07; g.lineWidth = i % 10 ? W * 0.006 : W * 0.014; g.beginPath(); g.moveTo(c + Math.cos(a) * R, c + Math.sin(a) * R); g.lineTo(c + Math.cos(a) * (R - l), c + Math.sin(a) * (R - l)); g.stroke(); }
    g.font = `700 ${W * 0.075}px Arial`; for (let i = 0; i <= 5; i++) { const a = ((-225 + i * 54) * PI) / 180; g.fillText(String((max / 5) * i), c + Math.cos(a) * W * 0.3, c + Math.sin(a) * W * 0.3); }
    g.font = `700 ${W * 0.08}px Arial`; g.fillText('psi', c, c + W * 0.22);
    const a = ((-225 + 270 * part * 0.4) * PI) / 180; g.strokeStyle = '#b3201c'; g.lineWidth = W * 0.022; g.beginPath(); g.moveTo(c - Math.cos(a) * W * 0.08, c - Math.sin(a) * W * 0.08); g.lineTo(c + Math.cos(a) * W * 0.36, c + Math.sin(a) * W * 0.36); g.stroke(); g.beginPath(); g.arc(c, c, W * 0.035, 0, 7); g.fill();
  }, { fond: '#f4f3ec', px: 6000 });
  o.geometry = new THREE.CircleGeometry(r, 28); return o;
}
void [fondre, geoDe, J, T];
