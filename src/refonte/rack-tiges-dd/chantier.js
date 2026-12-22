// Décor de P02, refait dans ce dossier : paroi de roc sautée et front de taille, sol de roche, grillage et soutènement
// (photos des étapes 3, 8 et 13), section de plancher en 3 × 8 sur madriers 6 × 6.
// Repère du chantier (m) : X le long de la paroi (front de taille à gauche), Y = 0 au-dessus du plancher, +Z vers la
// galerie ; pieds du support à Z = 0. La paroi est dessinée autour de ses deux points d'appui et du trou : le roc y
// passe exactement au plan des pattes du haut.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { solRoc, uvPosition, TUILE } from '../../models/plancher-dd/matieres.js';
import { rocBleu as roc, boisGris as boisChantier, uvBois, TUILE_ROC } from './matieres.js';
import { IN, T2, XP, H_TOP, WALL, W } from '../../models/rack-tiges-dd/support.js';
import { creaseNormals } from '../../viewer/shapes.js';
import { fusion, tire, galva, plaqueRouille, acier } from './commun.js';

const PI = 12 * IN, B66 = 6 * IN, P3 = 3 * IN, P8 = 8 * IN;
export const DECK = B66 + P3, SEC = 16 * PI, DRILL = { z: -0.35 };
export const WALL_Z = W(0, H_TOP + T2 / 2, -WALL)[2]; // plan d'appui des pattes du haut
export const FT5 = 60 * IN;
/** Place de la section de plancher (16 × 16 pi) : son bout au front de taille, sa rive à 35 cm de la paroi. */
const X0 = 3.29, Z0 = -1.81;
const DZ = [-SEC / 2 - Z0, SEC / 2 - Z0], DX = [-X0, SEC - X0];
export const X_FACE = -X0 - 0.13;
const X_FIN = DX[1] + 0.32, HAUT = 2.95;
export const fromDeck = (x, y, z) => [x - X0, y - DECK, z - Z0];
export function place(S, o) { return S.group(S.at(o, [-X0, -DECK, -Z0])); }

// ------------------------------------------------------------------ relief
const h3 = (a, b, c) => { const h = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return h - Math.floor(h); };
const doux = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
function val(x, y, g) {
  const i = Math.floor(x), j = Math.floor(y), u = doux(0, 1, x - i), v = doux(0, 1, y - j);
  return (h3(i, j, g) * (1 - u) + h3(i + 1, j, g) * u) * (1 - v) + (h3(i, j + 1, g) * (1 - u) + h3(i + 1, j + 1, g) * u) * v - 0.5;
}
const fbm = (x, y, g) => val(x, y, g) + 0.5 * val(x * 2.1, y * 2.1, g + 1) + 0.25 * val(x * 4.3, y * 4.3, g + 2);
/** Cinq tirages par pan, gardés en table : le relief est demandé des centaines de milliers de fois. */
const TIRAGES = new Map();
const tirages = (g) => TIRAGES.get(g) || TIRAGES.set(g, Float64Array.from({ length: 64 * 64 * 5 }, (_, i) => { const c = (i / 5) | 0; return h3(c & 63, c >> 6, g + (i % 5)); })).get(g);
/** Pans de dynamitage : chaque éclat est un plan incliné prolongé jusqu'au plan voisin (surface continue, arêtes franches). */
function pans(x, y, lx, ly, incl, saut, g) {
  const u = x / lx, v = y / ly, i = Math.floor(u), j = Math.floor(v);
  const k = saut * 0.035; // arêtes franches
  const T = tirages(g);
  let m = 0;
  for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) {
    const a = i + p, b = j + q, c = ((b & 63) * 64 + (a & 63)) * 5, du = u - (a + 0.15 + 0.7 * T[c]), dv = v - (b + 0.15 + 0.7 * T[c + 1]);
    m += Math.exp(-(saut * T[c + 2] + incl * (du * lx * (T[c + 3] - 0.5) * 1.6 + dv * ly * (T[c + 4] - 0.6) * 1.8) + 0.24 * (du * du + dv * dv) * ly) / k);
  }
  return k * Math.log(m); // vu de la galerie : bosses à arêtes, comme un roc cassé et non comme une croûte creusée
}
/** Bancs obliques de la roche, bords tordus par un bruit large ; moyenne proche de zéro. */
export function relief(x, y, g) {
  const w = 0.09 * val(x * 1.7, y * 1.7, g + 60), X = 0.93 * x + 0.36 * y + w, Y = 0.93 * y - 0.36 * x + 0.09 * val(y * 1.7, x * 1.7, g + 61);
  // Différence de deux relevés de même courbure : pans plans, crêtes et creux francs, aucune bosse molle.
  const p = (a, b, l, m, i, s, k) => pans(a, b, l, m, i, s, k) - pans(a + 0.37 * l, b + 0.61 * m, l, m, i, s, k + 7);
  return -0.02 + 0.05 * fbm(x * 0.8, y * 0.8, g) + p(X, Y, 0.78, 0.5, 0.26, 0.15, g + 20) + 0.9 * p(X + 3, Y, 0.31, 0.22, 0.34, 0.055, g + 40);
}
const ARM_Y = W(0, H_TOP, -WALL)[1];
const calme = (x, y) => Math.min(doux(0.09, 0.34, Math.hypot(x, y - FT5)), doux(0.085, 0.28, Math.hypot(Math.abs(x) - XP, y - ARM_Y)));
/** Bosses plafonnées en douceur : la foreuse, la chaîne et les pattes gardent leur place. */
const plafond = (r, m, k = 0.014) => m - k * Math.log(1 + Math.exp((m - r) / k));
const paroi = (x, y) => plafond(relief(x, y, 1), 0.055) * calme(x, y);
/** Face de la paroi (Z) au point (x, y). */
export const rockAt = (x, y) => WALL_Z + paroi(x, y);
/** Sol de roche (Y) sous le point (x, z). */
export const solAt = (x, z) => -DECK - P3 - 0.036 + 0.03 * fbm(x * 0.8, z * 0.8, 71) + 0.02 * val(x * 3.3, z * 3.3, 80);
/** Bord cassé de l'écorché. */
const casse = (a, s) => 0.075 * val(a * 1.6, s, 90) + 0.05 * val(a * 5, s, 91);

const GRIS = new THREE.Color(0x7c838b), CLAIR = new THREE.Color(0xa9adb0), SOMBRE = new THREE.Color(0x565c63), TERRE = new THREE.Color(0x837a6d);
/** Teinte du roc : dessus des ressauts poudreux, dessous et creux sombres, bas éclaboussé de boue. creux(p) : 0 à 1. */
function teinter(g, creux) {
  const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = n.getY(i), a = x + z;
    k.copy(GRIS).lerp(CLAIR, Math.min(1, doux(0.05, 0.75, ny) * 0.5 + doux(0.1, 0.45, fbm(a * 0.8 + 40, y * 1.1 + 9, 41)) * 0.3)).lerp(SOMBRE, Math.min(0.85, doux(0.05, 0.75, -ny) * 0.5 + creux(x, y, z) * 0.45));
    k.lerp(TERRE, 0.55 * (1 - doux(-0.25, 0.75 + 0.5 * val(a * 2.3, 1, 44), y)));
    k.toArray(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
}
/** Nappe (nu × nv) : f(u, v) → point ; plan : axes des coordonnées de texture. Une seule nappe d'un tenant, donc sans couture. */
function nappe(nu, nv, f, m, plan, retourne, creux = () => 0) {
  const pos = [], uv = [], idx = [], t = m === roc() ? TUILE_ROC : TUILE.sol;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); pos.push(q[0], q[1], q[2]); uv.push(q[plan[0]] / t, q[plan[1]] / t); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1, q = (i + j) % 2 ? [a, b, d, a, d, c] : [a, b, c, b, d, c];
    if (retourne) for (let k = 0; k < 6; k += 3) [q[k + 1], q[k + 2]] = [q[k + 2], q[k + 1]];
    idx.push(...q);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  if (m === roc()) teinter(g, creux);
  const o = new THREE.Mesh(m === roc() ? creaseNormals(g, 0.3) : g, m); // pans plats, arêtes vives : un roc cassé, pas une étoffe
  o.userData.noEdges = true;
  return o;
}
const EP = 0.6, FOND = -DECK - 0.34; // épaisseur du massif gardée derrière la face (le trou de 18 po y tient) ; dessous de l'écorché
/**
 * Massif de roche : face relevée f(u, v), tirée de `ep` dans la direction d ; dessus et bouts fermés et cassés eux aussi. Le
 * dos des parois ne se voit jamais (voir ecorche) : il n'est pas dessiné. plan : axes de la texture de la face.
 * cotes : bords à fermer parmi 'h' (v = 1), 'b' (v = 0), 'g' (u = 0), 'd' (u = 1), 'f' (le fond).
 */
function massif(nu, nv, f, d, ep, cotes, m, plan, retourne, creux) {
  const D = new THREE.Vector3(...d), prof = d.findIndex((v) => v), L = [nappe(nu, nv, f, m, plan, retourne, creux)];
  const cran = (p, g) => 0.13 * val(p[0] * 1.3 + p[2], p[1] * 1.3 - p[2], g) + 0.07 * val(p[0] * 4 + p[2] * 3, p[1] * 4 + p[2] * 2, g + 1);
  const au = (u, v, t) => { // t : 0 à la face, 1 au dos
    const p = f(u, v), e = ep * t + cran(p, 120) * t * 1.2, q = [p[0] + D.x * e, p[1] + D.y * e, p[2] + D.z * e], b = Math.sin(Math.PI * t) * 0.09, w = b * (val(q[0] * 2.6 + q[1], q[2] * 2.6 + q[1], 130) + 0.6 * val(q[0] * 7, q[2] * 7 + q[1] * 5, 131));
    const n = u === 0 || u === 1 ? 0 : 1; // le bord rentre ou sort un peu : cassure
    return D.y ? [q[0] + (n ? 0 : w), q[1], q[2] + (n ? w : 0)] : D.z ? [q[0] + (n ? 0 : w), q[1] + (n ? w : 0), q[2]] : [q[0], q[1] + (n ? w : 0), q[2] + (n ? 0 : w)];
  };
  const nt = Math.max(4, Math.round(ep / 0.05)), h = [plan[0], prof], c = [prof, plan[1]];
  if (cotes.includes('h')) L.push(nappe(nu, nt, (u, t) => au(u, 1, t), m, h, retourne));
  if (cotes.includes('b')) L.push(nappe(nu, nt, (u, t) => au(u, 0, t), m, h, !retourne));
  if (cotes.includes('g')) L.push(nappe(nt, nv, (t, v) => au(0, v, t), m, c, !retourne));
  if (cotes.includes('d')) L.push(nappe(nt, nv, (t, v) => au(1, v, t), m, c, retourne));
  if (cotes.includes('f')) L.push(nappe(nu >> 2, nv >> 2, (u, v) => au(u, v, 1), m, plan, !retourne));
  return L;
}
/**
 * Vue en écorché : une paroi disparaît, avec tout ce qu'elle porte (treillis, plaques), quand la caméra passe derrière elle.
 * dehors(p) : position de la caméra dans le repère du chantier.
 */
const OEIL = new THREE.Vector3();
function ecorche(objets, dehors) {
  for (const o of objets) o.traverse((m) => {
    if (!m.isMesh) return;
    m.onBeforeRender = (_r, _s, cam) => {
      let q = m; while (q.parent && !q.userData.isAssembly) q = q.parent;
      m.geometry.setDrawRange(0, dehors(q.worldToLocal(OEIL.setFromMatrixPosition(cam.matrixWorld))) ? 0 : Infinity);
    };
  });
}
const derriereMur = (p) => p.z < WALL_Z + 0.06, derriereFront = (p) => p.x < X_FACE + 0.25;
/**
 * Éclats témoins : quand la paroi s'efface, un morceau de la même roche reste sous chaque patte du haut et autour du boulon à
 * œil. Leur face est celle de la paroi ; ils sont minces, pour laisser voir la tige du boulon qui s'enfonce dans le trou.
 */
function temoins() {
  return [[-XP, ARM_Y, 0.14, 0.09], [0, FT5, 0.14, 0.1], [XP, ARM_Y, 0.14, 0.09]].map(([cx, cy, r, ep], n) => {
    const N = 35, C = 7, prof = [[0, 0], [0.5, 0], [1, 0], [1, 0], [1.04, 0.45], [0.97, 0.9], [0.97, 0.9], [0.5, 1], [0, 1]], hz = (a, b) => h3(a, b, 160 + n);
    const o = nappe(N, prof.length - 1, (u, v) => {
      const i = Math.round(u * N) % N, j = Math.round(v * (prof.length - 1)), [q, t] = prof[j], k = Math.floor(i / (N / C)), f = (i % (N / C)) / (N / C);
      // Contour à sept cassures droites ; dos scié par la même cassure, presque plan et un peu de travers.
      const coin = (c) => { const m = c % C, b = ((m + 0.7 * (hz(m, 1) - 0.5)) / C) * 2 * Math.PI, R = r * (0.88 + 0.42 * hz(m, 2)); return [R * 1.15 * Math.cos(b), R * Math.sin(b)]; };
      const [ax, ay] = coin(k), [bx, by] = coin(k + 1), dent = 1 + (j > 1 ? 0.05 * (hz(i, 3) - 0.5) : 0) + (j === 4 ? 0.12 * (hz(k, 4) - 0.5) : 0), x = cx + q * dent * (ax + (bx - ax) * f), y = cy + q * dent * (ay + (by - ay) * f);
      return [x, y, rockAt(x, y) - t * (ep + 0.22 * (x - cx) * (hz(1, 5) - 0.5) + 0.3 * (y - cy) * (hz(1, 6) - 0.5)) - (j === 7 ? 0.012 * hz(k, 7) : 0), x + 0.3 * t, y + 0.2 * t];
    }, roc(), [3, 4], false);
    o.onBeforeRender = (_r, _s, cam) => { let q = o; while (q.parent && !q.userData.isAssembly) q = q.parent; o.geometry.setDrawRange(0, derriereMur(q.worldToLocal(OEIL.setFromMatrixPosition(cam.matrixWorld))) ? Infinity : 0); };
    return o;
  });
}
function roche() {
  const pieds = FOND - 0.01, xm = X_FACE - EP + 0.04;
  // Paroi : elle continue derrière le front de taille, pour que le coin soit plein.
  const creux = (g) => (a, y) => 1 - doux(-0.09, 0, relief(a, y, g));
  const c1 = creux(1), c5 = creux(5);
  const mur = massif(236, 124, (u, v) => {
    const x0 = xm + u * (X_FIN - xm), y = pieds + v * (HAUT + casse(x0, 1) - pieds), x = u > 0.97 ? x0 + casse(y, 2) * ((u - 0.97) / 0.03) : x0;
    return [x, y, rockAt(x, y)];
  }, [0, 0, -1], EP, 'hgd', roc(), [0, 1], false, (x, y) => c1(x, y));
  const zf = DZ[1] + 0.3;
  const front = massif(196, 124, (u, v) => {
    const z0 = WALL_Z - 0.3 + u * (zf - WALL_Z + 0.3), y = pieds + v * (HAUT + casse(z0, 3) - pieds), z = u > 0.97 ? z0 + casse(y, 4) * ((u - 0.97) / 0.03) : z0;
    return [X_FACE + plafond(relief(z, y, 5), 0.09), y, z];
  }, [-1, 0, 0], EP - 0.08, 'hgd', roc(), [2, 1], true, (x, y, z) => c5(z, y));
  // Le sol passe sous la paroi et sous le front : aucun jour au pied.
  const sol = massif(140, 150, (u, v) => {
    const a = X_FACE - 0.3, z = WALL_Z - 0.35 + v * (zf - WALL_Z + 0.35), x1 = X_FIN + casse(z, 5), x = a + u * (x1 - a), zz = v > 0.96 ? z + casse(x, 6) * ((v - 0.96) / 0.04) : z;
    return [x, solAt(x, zz) + 0.006 * val(x * 26, zz * 26, 60), zz];
  }, [0, -1, 0], -FOND - DECK - P3 + 0.0, 'hbgdf', solRoc(), [0, 2], true);
  ecorche(mur, derriereMur); ecorche(front, derriereFront);
  // Pierres tombées, au pied de la paroi et autour du plancher ; rien là où la chaîne se pose (étape 6).
  const cailloux = [], base = new THREE.IcosahedronGeometry(1, 1);
  for (let k = 0; k < 170; k++) {
    const r = (i) => h3(k, i, 5), bord = k % 3;
    const x = bord === 0 ? X_FACE + 0.12 + r(1) * (X_FIN - X_FACE - 0.2) : bord === 1 ? DX[1] + 0.06 + r(1) * 0.2 : X_FACE + 0.1 + r(1) * (X_FIN - X_FACE - 0.2);
    const z = bord === 0 ? WALL_Z + 0.06 + r(2) * 0.24 : bord === 1 ? WALL_Z + 0.2 + r(2) * (zf - WALL_Z - 0.3) : DZ[1] + 0.06 + r(2) * 0.18;
    if (z < 0 && Math.abs(x) < 1.45) continue;
    const t = 0.012 + r(3) ** 3 * 0.075, g = base.clone(), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const q = 0.72 + 0.5 * h3(Math.round(p.getX(i) * 50) + k, Math.round(p.getY(i) * 50), Math.round(p.getZ(i) * 50)); p.setXYZ(i, p.getX(i) * q * t, p.getY(i) * q * t * 0.7, p.getZ(i) * q * t); }
    g.rotateY(r(4) * 6.3); g.translate(x, solAt(x, z) + t * 0.3, z); g.computeVertexNormals();
    cailloux.push(g);
  }
  const pierres = fusion(cailloux, roc());
  uvPosition(pierres.geometry, TUILE_ROC); teinter(pierres.geometry, () => 0);
  return [...mur, ...front, ...sol, ...temoins(), pierres];
}

// ------------------------------------------------------------------ grillage et soutènement
/** Plaques de boulon : [x, y] ; aucune sur le trou de 18 po ni sous les pattes du haut. */
const PLAQUES = [[0.62, 0.55], [1.24, 0], [1.9, 0.6], [2.5, 0.15]].flatMap(([y, d]) => { const l = []; for (let x = X_FACE + 0.45 + d; x < X_FIN - 0.25; x += 1.18) l.push([x + 0.09 * (h3(x, y, 8) - 0.5), y + 0.09 * (h3(x, y, 9) - 0.5)]); return l; })
  .filter(([x, y]) => Math.hypot(x, y - FT5) > 0.3 && Math.hypot(Math.abs(x) - XP, y - ARM_Y) > 0.26);
/** Point le plus avancé du roc à moins de r. */
const devant = (x, y, r) => { let m = paroi(x, y); for (let k = 0; k < 16; k++) { const a = k * 0.393, q = r * (k % 2 ? 1 : 0.55); m = Math.max(m, paroi(x + q * Math.cos(a), y + q * Math.sin(a))); } return m; };
/**
 * Treillis tendu devant le roc (photos des étapes 3, 8 et 13) : une nappe lisse posée sur les bosses, qui ne rentre jamais dans
 * la roche ; seules les plaques de boulon et les pattes du support la plaquent contre la paroi.
 */
let NAPPE = null;
function tendu(x, y) {
  const pas = 0.06, x0 = X_FACE - 0.3, y0 = -0.2, nx = Math.ceil((X_FIN + 0.3 - x0) / pas), ny = Math.ceil((HAUT + 0.3 - y0) / pas);
  if (!NAPPE) {
    const R = new Float32Array(nx * ny), M = new Float32Array(nx * ny), F = new Float32Array(nx * ny), en = (T, i, j) => T[Math.min(ny - 1, Math.max(0, j)) * nx + Math.min(nx - 1, Math.max(0, i))];
    for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) R[j * nx + i] = devant(x0 + i * pas, y0 + j * pas, 0.035);
    const tour = (r, f) => { for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) f(i, j, r); };
    tour(4, (i, j, r) => { let m = -1; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (a * a + b * b <= r * r + 1) m = Math.max(m, en(R, i + a, j + b)); M[j * nx + i] = m; });
    tour(3, (i, j, r) => { let t = 0, w = 0; for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) { const q = Math.max(0, 1 - Math.hypot(a, b) / (r + 1)); t += q * en(M, i + a, j + b); w += q; } F[j * nx + i] = t / w; });
    NAPPE = F;
  }
  const u = (x - x0) / pas, v = (y - y0) / pas, i = Math.min(nx - 2, Math.max(0, Math.floor(u))), j = Math.min(ny - 2, Math.max(0, Math.floor(v))), a = u - i, b = v - j, T = NAPPE, k = j * nx + i;
  let z = (T[k] * (1 - a) + T[k + 1] * a) * (1 - b) + (T[k + nx] * (1 - a) + T[k + nx + 1] * a) * b;
  for (const [px, py] of [...PLAQUES, [XP, ARM_Y], [-XP, ARM_Y]]) { const d = Math.hypot(x - px, y - py); if (d < 0.42) z += (devant(px, py, 0.09) - z) * (1 - doux(0.08, 0.42, d)); }
  return Math.max(z, devant(x, y, 0.03));
}
function grillage() {
  const P = 4 * IN, x0 = X_FACE + 0.1, x1 = X_FIN - 0.2, y0 = 0.12, y1 = 2.7, f = 0.0021, fils = [];
  const z = (x, y, d) => WALL_Z + tendu(x, y) + 0.004 + d;
  const fil = (pts) => { // fil soudé : prisme à quatre pans le long des points
    const pos = [], idx = [];
    pts.forEach((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], t = new THREE.Vector3(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize();
      const n = new THREE.Vector3(0, 0, 1).addScaledVector(t, -t.z).normalize(), c = t.clone().cross(n);
      for (let k = 0; k < 4; k++) { const q = (k / 4) * 2 * Math.PI, u = Math.cos(q) * f, v = Math.sin(q) * f; pos.push(p[0] + n.x * u + c.x * v, p[1] + n.y * u + c.y * v, p[2] + n.z * u + c.z * v); }
    });
    for (let i = 0; i < pts.length - 1; i++) for (let k = 0; k < 4; k++) { const a = i * 4 + k, b = i * 4 + ((k + 1) % 4); idx.push(a, b, a + 4, b, b + 4, a + 4); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
    g.setIndex(idx); g.computeVertexNormals();
    fils.push(g);
  };
  const suite = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);
  // Mailles calées pour que le trou (x = 0, 5 pi) tombe au milieu de l'une d'elles.
  for (let k = Math.ceil((y0 - FT5) / P - 0.5); FT5 + (k + 0.5) * P < y1; k++) { const y = FT5 + (k + 0.5) * P; fil(suite(x0, x1, 90).map((x) => { const w = y + 0.006 * Math.sin(x * 3 + k); return [x, w, z(x, w, 0)]; })); }
  for (let k = Math.ceil(x0 / P - 0.5); (k + 0.5) * P < x1; k++) { const x = (k + 0.5) * P; fil(suite(y0, y1, 42).map((y) => { const w = x + 0.006 * Math.sin(y * 3.4 + k * 2); return [w, y, z(w, y, 0.0042)]; })); }
  const g = fusion(fils, galva());
  g.userData.grillage = true; // écarté par le contrôle chiffré (check-rack)
  return g;
}
function soutenement(S) {
  const g = S.group();
  let n = 0;
  for (const [x, y] of PLAQUES) {
    const b = S.group(), c = 0.072 + 0.006 * h3(n, 1, 3);
    const plaque = [[-c, -c, 0.008], [c, -c, 0.008], [c, c, 0.008], [-c, c, 0.008]].flatMap(([a, e]) => [[a, e]]);
    if (n++ % 3) { // tube fendu : plaque rouillée bombée, anneau soudé au bout du tube
      b.add(S.at(tire(plaque, 0.006, plaqueRouille(), { trous: [[0, 0, 0.021]], b: 0.0012 }), [0, 0, 0.003]),
        S.lathe([[0.022, 0], [0.05, 0.004], [0.032, 0.013], [0.022, 0.016]], plaqueRouille(), { axis: 'z', seg: 28 }),
        S.shell(0.0195, 0.0165, 0.045, acier(), { axis: 'z', pos: [0, 0, 0.0105], seg: 22 }), S.torus(0.0225, 0.004, acier(), { axis: 'z', pos: [0, 0, 0.02] }));
    } else { // barre d'armature : plaque, écrou, bout de tige filetée
      b.add(S.at(tire(plaque, 0.008, galva(), { b: 0.0014 }), [0, 0, 0.004]), S.ring(0.026, 0.0115, 0.006, acier(), { axis: 'z', pos: [0, 0, 0.011] }), S.nut(0.034, 0.02, acier(), { axis: 'z', pos: [0, 0, 0.024] }),
        S.cyl(0.0105, 0.07, acier(), { axis: 'z', pos: [0, 0, 0.045], seg: 14 }));
    }
    b.rotation.z = 0.5 * (h3(n, 2, 3) - 0.5);
    g.add(S.at(b, [x, y, WALL_Z + tendu(x, y) + 0.0105]));
  }
  return g;
}

// ------------------------------------------------------------------ plancher
/** Pièce de bois brut, fil le long de son grand côté. */
function bois(S, t, pos, k, rot = 0) {
  const m = S.box(...t, boisChantier(h3(pos[0], pos[1] + k, pos[2]) * 7), { pos, r: 0.004 });
  uvBois(m.geometry, t, k + pos[0] * 13.7 + pos[2] * 3.1);
  const a = t.indexOf(Math.max(...t)), n = m.geometry.attributes.position.count, v = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) v[i * 3 + a] = 1;
  m.geometry.setAttribute('aGrain', new THREE.BufferAttribute(v, 3));
  m.rotation.y = rot;
  return m;
}
function plancher(S) {
  const g = S.group(), n = Math.round(SEC / P8), zc = (DZ[0] + DZ[1]) / 2;
  for (let i = 0; i < n; i++) { // planches de 3 × 8 en travers ; bouts inégaux de quelques millimètres
    const x = DX[0] + (i + 0.5) * P8, l = SEC - 0.018 * h3(i, 3, 7);
    g.add(bois(S, [P8 - 0.0025, P3, l], [x, -P3 / 2 - 0.0012 * h3(i, 5, 7), zc - 0.006 * h3(i, 6, 7)], i));
  }
  const vis = [], tf = (x) => { for (const z of [DZ[0] + B66 / 2, DZ[1] - B66 / 2]) vis.push([x, 0, z]); };
  tf(DX[0] + 0.5 * P8); tf(DX[1] - 1.5 * P8); tf(DX[1] - 0.5 * P8);
  g.add(S.boltSet(vis, 0.0127, 0.03, acier(), { axis: 'y' }));
  const cale = new Map(); // blocages et coins : un maillage par teinte de bois
  const range = (o) => { o.updateMatrix(); const q = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry; if (!q.attributes.aGrain) q.setAttribute('aGrain', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 3).map((_, i) => (i % 3 ? 0 : 1)), 3)); q.applyMatrix4(o.matrix); const m = o.material; (cale.get(m) || cale.set(m, []).get(m)).push(q); };
  for (let j = 0; j < 7; j++) { // madriers 6 × 6 le long de la galerie, blocages 3 × 8 et paires de coins
    const z = DZ[0] + B66 / 2 + (j * (SEC - B66)) / 6;
    g.add(bois(S, [SEC, B66 - 0.002, B66], [(DX[0] + DX[1]) / 2, -P3 - B66 / 2 - 0.001, z], 40 + j));
    for (let i = 0; i < 6; i++) {
      const x = DX[0] + 0.16 + i * 0.9, l = 24 * IN, zb = Math.min(Math.max(z, DZ[0] + l / 2), DZ[1] - l / 2), sol = Math.max(solAt(x, z), solAt(x, z - 0.15), solAt(x, z + 0.15)) - 0.012;
      range(bois(S, [P8, P3, l], [x, sol + P3 / 2, zb], 60 + i * 7 + j));
      const h = -DECK - (sol + P3);
      if (h > 0.004) for (const s of [-1, 1]) { // deux coins opposés comblent le jeu
        const c = tire([[-0.12, -h / 2], [0.12, -h / 2], [0.12, -h / 2 + 0.003], [-0.12, h / 2 - 0.0]], 0.042, boisChantier(2), { b: 0 });
        if (s > 0) c.rotation.y = Math.PI;
        range(S.at(c, [x + s * 0.03, -DECK - h / 2, z + s * 0.023]));
      }
    }
  }
  for (const [m, l] of cale) g.add(new THREE.Mesh(mergeGeometries(l, false), m));
  return g;
}
/** Fond de trou marqué au front de taille (étape 1, avec les lignes de tir). */
function cible(S, z, y) {
  const g = S.group(S.ring(0.17, 0.145, 0.006, 'fluoRed', { axis: 'x' }), S.ring(0.095, 0.07, 0.006, 'fluoRed', { axis: 'x' }), S.cyl(0.025, 0.006, 'fluoRed', { axis: 'x' }));
  return S.at(g, [X_FACE + 0.1, y, z]);
}
export function decor(api) {
  const S = api.S, porte = S.group(grillage(), soutenement(S));
  ecorche([porte], derriereMur);
  return {
    rock: S.group(...roche(), porte),
    deck: S.group(plancher(S)),
    cibles: S.group(cible(S, DRILL.z - Z0, 1.45), cible(S, DRILL.z + 1.3 - Z0, 1.65)),
  };
}
