// Décor commun aux places de travail (rack-tiges-dd, securite-chantier, air-eau-electricite) : roc sauté en vraie épaisseur,
// treillis tendu sur ses bosses, sol de boue mouillée. Mètres. Le relief et les teintes viennent de la matière (poussière,
// eau, boue) ; aucune ombre n'est peinte.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { withFinish } from '../../viewer/materials.js';
import { creaseNormals } from '../../viewer/shapes.js';
import { uvPosition } from '../../models/plancher-dd/matieres.js';
import { eclats } from './eclats.js';

const NAVIGATEUR = typeof document !== 'undefined', cache = new Map();

// ------------------------------------------------------------------ hasard et relief
export const h3 = (a, b, c) => { const v = Math.sin(a * 127.1 + b * 311.7 + c * 74.7) * 43758.5453; return v - Math.floor(v); };
export const doux = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const mod = (a, n) => ((a % n) + n) % n;
/** Bruit de valeur, −0,5 à 0,5. */
export function val(x, y, g) {
  const i = Math.floor(x), j = Math.floor(y), u = doux(0, 1, x - i), v = doux(0, 1, y - j);
  return (h3(i, j, g) * (1 - u) + h3(i + 1, j, g) * u) * (1 - v) + (h3(i, j + 1, g) * (1 - u) + h3(i + 1, j + 1, g) * u) * v - 0.5;
}
export const fbm = (x, y, g) => val(x, y, g) + 0.5 * val(x * 2.1, y * 2.1, g + 1) + 0.25 * val(x * 4.3, y * 4.3, g + 2);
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
/** Bancs obliques de la roche, bords tordus par un bruit large ; moyenne proche de zéro (m). */
export function relief(x, y, g) {
  const w = 0.09 * val(x * 1.7, y * 1.7, g + 60), X = 0.93 * x + 0.36 * y + w, Y = 0.93 * y - 0.36 * x + 0.09 * val(y * 1.7, x * 1.7, g + 61);
  // Différence de deux relevés de même courbure : pans plans, crêtes et creux francs, aucune bosse molle.
  const p = (a, b, l, m, i, s, k) => pans(a, b, l, m, i, s, k) - pans(a + 0.37 * l, b + 0.61 * m, l, m, i, s, k + 7);
  return -0.02 + 0.05 * fbm(x * 0.8, y * 0.8, g) + p(X, Y, 0.78, 0.5, 0.26, 0.15, g + 20) + 0.9 * p(X + 3, Y, 0.31, 0.22, 0.34, 0.055, g + 40);
}
/** Bosses plafonnées en douceur au niveau m. */
export const plafond = (r, m, k = 0.014) => m - k * Math.log(1 + Math.exp((m - r) / k));

// ------------------------------------------------------------------ matière du roc
function table(n, g) { const T = new Float32Array(n * n); for (let i = 0; i < n * n; i++) T[i] = h3(i % n, Math.floor(i / n), g); return T; }
const T = new Map(), tab = (n, g) => T.get(n * 100 + g) || T.set(n * 100 + g, table(n, g)).get(n * 100 + g);
/** Bruit de valeur périodique, n cases sur la tuile. */
function bruit(u, v, n, g) {
  const t = tab(n, g), x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), a = doux(0, 1, x - i), b = doux(0, 1, y - j), at = (p, q) => t[mod(q, n) * n + mod(p, n)];
  return (at(i, j) * (1 - a) + at(i + 1, j) * a) * (1 - b) + (at(i, j + 1) * (1 - a) + at(i + 1, j + 1) * a) * b;
}
const somme = (u, v, n, g, o = 4) => { let s = 0, a = 0.5, t = 0; for (let i = 0; i < o; i++) { s += a * bruit(u, v, n << i, g + i); t += a; a *= 0.5; } return s / t; };
/** Case la plus proche d'un semis irrégulier (n × n, périodique) : numéro, vecteur vers son centre, écart à la voisine. */
function cassure(u, v, n, g, o) {
  const x = u * n, y = v * n, i = Math.floor(x), j = Math.floor(y), A = tab(n, g), B = tab(n, g + 1);
  let d1 = 9, d2 = 9;
  for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) {
    const k = mod(j + b, n) * n + mod(i + a, n), dx = x - (i + a + 0.1 + 0.8 * A[k]), dy = y - (j + b + 0.1 + 0.8 * B[k]), d = dx * dx + dy * dy;
    if (d < d1) { d2 = d1; d1 = d; o.k = k; o.dx = dx; o.dy = dy; } else if (d < d2) d2 = d;
  }
  o.bord = Math.sqrt(d2) - Math.sqrt(d1);
  o.h = (tab(n, g + 3)[o.k] - 0.5) * o.dx + (tab(n, g + 4)[o.k] - 0.5) * o.dy;
  return o;
}
const toile = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const enTexture = (c, srgb) => { const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; return t; };
/** Carte de normales d'un relief H (n × n, mètres), tuile de `cote` mètres. */
function normales(H, n, cote) {
  const c = toile(n), x = c.getContext('2d'), im = x.createImageData(n, n), f = n / (2 * cote), at = (i, j) => H[mod(j, n) * n + mod(i, n)];
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const dx = (at(i + 1, j) - at(i - 1, j)) * f, dy = (at(i, j + 1) - at(i, j - 1)) * f, l = Math.hypot(dx, dy, 1); im.data.set([(-dx / l * 0.5 + 0.5) * 255, (dy / l * 0.5 + 0.5) * 255, (0.5 / l + 0.5) * 255, 255], (j * n + i) * 4); }
  x.putImageData(im, 0, 0);
  return enTexture(c, false);
}
export const TUILE_ROC = 2.6;
/**
 * Roc sauté gris : grands pans de 30 à 60 cm, éclats de 10 à 20 cm surtout là où il est cassé menu, surface de cassure grenue
 * entre les deux, joints fins et interrompus, poussière pâle retenue par les ressauts. Des facettes toutes de la même taille
 * faisaient « papier chiffonné » ou « crépi ». Les grandes différences de teinte (poussière, bas mouillé, creux) viennent des
 * couleurs par sommet (teinterRoc) : la tuile reste discrète.
 */
export function rocSaute() {
  if (cache.has('roc')) return cache.get('roc');
  const plus = {};
  if (NAVIGATEUR) {
    const n = 1024, H = new Float32Array(n * n), cc = toile(n), xc = cc.getContext('2d'), ic = xc.createImageData(n, n), a = {}, b = {}, e0 = {}, e1 = {}, e2 = {};
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const u = i / n, v = j / n, w = somme(u, v, 9, 3, 4) - 0.5, z = somme(u, v, 9, 8, 4) - 0.5;
      // Semis cisaillé (reste périodique) et bords tordus : ni damier, ni alvéoles.
      cassure(u + 0.14 * w, v + u + 0.14 * z, 7, 10, a); cassure(u - v + 0.1 * z, u + v + 0.1 * w, 12, 20, b);
      const fin = somme(u, v, 70, 40, 3), grain = h3(i, j, 7), moyen = somme(u, v, 20, 45, 3), k = j * n + i, menu = doux(0.46, 0.64, somme(u, v, 4, 90, 3));
      const j1 = (1 - doux(0, 0.04, a.bord)) * doux(0.52, 0.68, somme(u, v, 6, 80, 3)), j2 = (1 - doux(0, 0.06, b.bord)) * doux(0.56, 0.7, somme(u, v, 11, 84, 3));
      // Bancs cisaillés : les grands pans s'allongent en travers, comme sur les photos.
      const p0 = eclats(u + 0.04 * w, v + u + 0.04 * z, 5, 3, 0.36, e0), p1 = eclats(u + v + 0.02 * w, v - u + 0.02 * z, 9, 1, 0.42, e1), p2 = eclats(u + 0.01 * z, v + 0.01 * w, 36, 2, 0.4, e2);
      H[k] = 0.15 * p0 + 0.075 * p1 * (0.45 + 0.55 * menu) + 0.0085 * p2 * menu + 0.013 * (moyen - 0.5) + 0.0052 * (fin - 0.5) + 0.0011 * (grain - 0.5) - 0.005 * j1 - 0.0016 * j2;
      let l = 184 + 34 * (e0.ton - 0.5) + 34 * (e1.ton - 0.5) + 22 * menu * (e2.ton - 0.5) + 70 * (fin - 0.5) + 24 * (moyen - 0.5) + 30 * (grain - 0.5) + 24 * e0.arete + 18 * e1.arete * (0.4 + 0.6 * menu) + 9 * e2.arete * menu; // arêtes cassées, plus pâles
      l *= 1 - 0.34 * j1 - 0.14 * j2;
      const poudre = 0.24 * doux(0.5, 0.75, somme(u, v, 13, 60, 4)) * doux(-0.25, 0.3, b.h * 1.4 + a.h);
      l += (228 - l) * poudre;
      const rouille = 0.5 * j1 * doux(0.55, 0.7, somme(u, v, 5, 70, 2)); // les joints seuls laissent couler un peu de rouille
      ic.data.set([l * (1 + 0.22 * rouille), l, l * (1 - 0.3 * rouille), 255], k * 4);
    }
    xc.putImageData(ic, 0, 0);
    plus.map = enTexture(cc, true); plus.normalMap = normales(H, n, TUILE_ROC);
  }
  const m = withFinish(new THREE.MeshStandardMaterial({ color: NAVIGATEUR ? 0xffffff : 0xb0b0b0, vertexColors: true, roughness: 0.94, metalness: 0, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...plus }), 'rock', { fine: 0.08, wave: 0.01, tint: 0.05, tache: 0, roche: 0, env: 0.35 });
  m.name = 'roc-saute'; cache.set('roc', m);
  return m;
}
const TONS = { gris: 0x7c838b, clair: 0xa9adb0, sombre: 0x565c63, terre: 0x837a6d, bas: -0.25, haut: 0.75, boue: 0.55 };
/** Teinte du roc : dessus des ressauts poudreux, dessous et creux sombres, bas éclaboussé de boue. creux(x, y, z) : 0 à 1. */
export function teinterRoc(g, creux = () => 0, tons = {}) {
  const t = { ...TONS, ...tons }, G = new THREE.Color(t.gris), C = new THREE.Color(t.clair), S = new THREE.Color(t.sombre), B = new THREE.Color(t.terre);
  const p = g.attributes.position, n = g.attributes.normal, c = new Float32Array(p.count * 3), k = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i), ny = n.getY(i), a = x + z;
    k.copy(G).lerp(C, Math.min(1, doux(0.05, 0.75, ny) * 0.5 + doux(0.1, 0.45, fbm(a * 0.8 + 40, y * 1.1 + 9, 41)) * 0.3)).lerp(S, Math.min(0.85, doux(0.05, 0.75, -ny) * 0.3 + creux(x, y, z) * 0.12));
    k.lerp(B, t.boue * (1 - doux(t.bas, t.haut + 0.5 * (t.haut - t.bas) * val(a * 2.3, 1, 44), y)));
    k.toArray(c, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(c, 3));
}

// ------------------------------------------------------------------ nappes et massifs
/**
 * Flancs raides d'une face : texture projetée de côté ou de dessus, par plages de quelques mailles, au lieu d'une projection de
 * face qui s'y étirait en peigne. g : nappe indexée (normales lissées) ; o : la même en triangles séparés, dans le même ordre.
 */
function redresser(g, o, nu, nv, plan, t) {
  const n = g.attributes.normal, w = nu + 1, N = 3 - plan[0] - plan[1], uv = o.attributes.uv, p = o.attributes.position, A = new Uint8Array(nu * nv), at = (i, j, k) => Math.abs(n.array[(Math.min(nv, Math.max(0, j)) * w + Math.min(nu, Math.max(0, i))) * 3 + k]);
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const s = [0, 0, 0];
    for (let b = -1; b <= 2; b++) for (let a = -1; a <= 2; a++) for (let k = 0; k < 3; k++) s[k] += at(i + a, j + b, k);
    let m = N; for (let k = 0; k < 3; k++) if (k !== N && s[k] > 1.35 * s[N] && (m === N || s[k] > s[m])) m = k;
    A[j * nu + i] = m;
  }
  for (let q = 0; q < p.count; q++) {
    const m = A[Math.floor(q / 6)];
    if (m === N) continue;
    const c = [p.getX(q), p.getY(q), p.getZ(q)], [a, b] = m === 1 ? [0, 2] : m === 0 ? [2, 1] : [0, 1];
    uv.setXY(q, c[a] / t + 0.31, c[b] / t + 0.17);
  }
}
/**
 * Nappe (nu × nv) : f(u, v) → point, d'un seul tenant, donc sans couture. plan : axes des coordonnées de texture, ou null :
 * longueurs développées (bouts et dessus, qui tournent en tous sens : aucun étirement). teinte(g) : couleurs par sommet ;
 * vif : angle (rad) au-delà duquel une arête reste vive ; 0 : tout est lissé.
 */
export function nappe(nu, nv, f, m, { plan = null, tuile = TUILE_ROC, retourne = false, teinte = null, vif = 0.5 } = {}) {
  const pos = [], uv = [], idx = [], t = tuile;
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = f(i / nu, j / nv); pos.push(q[0], q[1], q[2]); if (plan) uv.push(q[plan[0]] / t, q[plan[1]] / t); }
  if (!plan) {
    const w = nu + 1, d = (a, b) => Math.hypot(pos[a * 3] - pos[b * 3], pos[a * 3 + 1] - pos[b * 3 + 1], pos[a * 3 + 2] - pos[b * 3 + 2]) / t;
    for (let k = 0; k < (nu + 1) * (nv + 1); k++) uv.push(k % w ? uv[(k - 1) * 2] + d(k, k - 1) : 0.37, k >= w ? uv[(k - w) * 2 + 1] + d(k, k - w) : 0.21);
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + 1, c = a + nu + 1, d = c + 1, q = (i + j) % 2 ? [a, b, d, a, d, c] : [a, b, c, b, d, c];
    if (retourne) for (let k = 0; k < 6; k += 3) [q[k + 1], q[k + 2]] = [q[k + 2], q[k + 1]];
    idx.push(...q);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx); g.computeVertexNormals();
  if (teinte) teinte(g);
  const o = new THREE.Mesh(vif ? creaseNormals(g, vif) : g, m); // pans plats, arêtes vives : un roc cassé, pas une étoffe
  if (vif && plan) redresser(g, o.geometry, nu, nv, plan, t);
  o.userData.noEdges = true;
  return o;
}
/**
 * Massif de roche : face relevée f(u, v), tirée de `ep` dans la direction d ; dessus, bouts et dos fermés et cassés eux aussi.
 * cotes : bords à fermer parmi 'h' (v = 1), 'b' (v = 0), 'g' (u = 0), 'd' (u = 1), 'f' (le fond). o : réglages de `nappe` ;
 * teinte(g, face) : face vaut vrai pour la face relevée ; face : faux pour ne rendre que les bords ; dos(x, y) : pans du fond (m),
 * pour un massif large dont on voit bien le dos.
 */
export function massif(nu, nv, f, d, ep, cotes, m, { plan, teinte = null, face = true, dos = null, ...o } = {}) {
  const D = new THREE.Vector3(...d), R = !!o.retourne, bord = { ...o, teinte: teinte && ((g) => teinte(g, false)) }, L = face ? [nappe(nu, nv, f, m, { ...o, plan, teinte: teinte && ((g) => teinte(g, true)) })] : [];
  const cran = (p, g) => 0.13 * val(p[0] * 1.3 + p[2], p[1] * 1.3 - p[2], g) + 0.07 * val(p[0] * 4 + p[2] * 3, p[1] * 4 + p[2] * 2, g + 1);
  const au = (u, v, t) => { // t : 0 à la face, 1 au dos
    const p = f(u, v), e = ep * t + cran(p, 120) * t * Math.min(1.2, ep * 3), q = [p[0] + D.x * e, p[1] + D.y * e, p[2] + D.z * e], b = Math.sin(Math.PI * t) * Math.min(0.075, ep * 0.25), w = b * (val(q[0] * 2.6 + q[1], q[2] * 2.6 + q[1], 130) + 0.6 * val(q[0] * 7, q[2] * 7 + q[1] * 5, 131));
    const n = u === 0 || u === 1 ? 0 : 1; // le bord rentre ou sort un peu : cassure
    return D.y ? [q[0] + (n ? 0 : w), q[1], q[2] + (n ? w : 0)] : D.z ? [q[0] + (n ? 0 : w), q[1] + (n ? w : 0), q[2]] : [q[0], q[1] + (n ? w : 0), q[2] + (n ? 0 : w)];
  };
  const nt = Math.max(4, Math.round(ep / 0.05));
  if (cotes.includes('h')) L.push(nappe(nu, nt, (u, t) => au(u, 1, t), m, bord));
  if (cotes.includes('b')) L.push(nappe(nu, nt, (u, t) => au(u, 0, t), m, { ...bord, retourne: !R }));
  if (cotes.includes('g')) L.push(nappe(nt, nv, (t, v) => au(0, v, t), m, { ...bord, retourne: !R }));
  if (cotes.includes('d')) L.push(nappe(nt, nv, (t, v) => au(1, v, t), m, bord));
  if (cotes.includes('f')) {
    const fond = (u, v) => { const p = au(u, v, 1); if (dos) { const e = dos(p[0], p[1]) * doux(0, 0.05, Math.min(u, 1 - u, v, 1 - v)); p[0] += D.x * e; p[1] += D.y * e; p[2] += D.z * e; } return p; };
    L.push(nappe(Math.max(6, dos ? Math.round(nu / 1.6) : nu >> 2), Math.max(6, dos ? Math.round(nv / 1.6) : nv >> 2), fond, m, { ...bord, plan, retourne: !R }));
  }
  return L;
}
/** Bord cassé d'une dalle (m), le long de l'abscisse a. */
export const casse = (a, s) => 0.075 * val(a * 1.6, s, 90) + 0.05 * val(a * 5, s, 91);

// ------------------------------------------------------------------ treillis tendu
/** Fil soudé : prisme à `k` pans le long de points [x, y, z], ajouté à l'accumulateur A. */
function brin(A, pts, f, k = 5) {
  const b0 = A.pos.length / 3, t = new THREE.Vector3(), n = new THREE.Vector3(), c = new THREE.Vector3();
  pts.forEach((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    t.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).normalize(); n.set(0, 0, 1).addScaledVector(t, -t.z).normalize(); c.crossVectors(t, n);
    for (let j = 0; j < k; j++) { const q = (j / k) * 2 * Math.PI, u = Math.cos(q), v = Math.sin(q), N = [n.x * u + c.x * v, n.y * u + c.y * v, n.z * u + c.z * v]; A.nor.push(...N); A.pos.push(p[0] + N[0] * f, p[1] + N[1] * f, p[2] + N[2] * f); }
  });
  for (let i = 0; i < pts.length - 1; i++) for (let j = 0; j < k; j++) { const a = b0 + i * k + j, b = b0 + i * k + ((j + 1) % k); A.idx.push(a, b, a + k, b, b + k, a + k); }
}
/**
 * Treillis soudé tendu devant un roc : une nappe posée sur les bosses, qui pend et gondole entre les plaques de boulon, seules à
 * la plaquer contre la pierre. x, y : étendue ; roc(x, y) → z ; plaques : [x, y] ; libre(x, y) : 0 où le treillis reste dans le
 * plan z = 0 (objets accrochés, nœuds), 1 ailleurs ; fixe(x, y) : 0 où la maille reste d'équerre (fils que quelque chose accroche). Fils verticaux devant, horizontaux derrière, axe des fils en multiples de la
 * maille à partir de `origine`. Rend { z(x, y), geo }.
 */
export function treillisTendu({ x: [a, b], y: [c, d], roc, plaques = [], libre = () => 1, fixe = libre, maille = 0.1, f = 0.0027, origine = [0, 0], poche = 0.05, tors = 0.05, graine = 1, tenue = 0.36 }) {
  const pas = 0.035, m0 = 0.14, x0 = a - m0, y0 = c - m0, nx = Math.ceil((b - a + 2 * m0) / pas) + 1, ny = Math.ceil((d - c + 2 * m0) / pas) + 1, lim = (v, n) => Math.min(n - 1, Math.max(0, v));
  const devant = (x, y, r) => { let m = roc(x, y); for (let k = 0; k < 12; k++) { const q = k * 0.5236, e = r * (k % 2 ? 1 : 0.55); m = Math.max(m, roc(x + e * Math.cos(q), y + e * Math.sin(q))); } return m; };
  const R = new Float32Array(nx * ny), M = new Float32Array(nx * ny), F = new Float32Array(nx * ny), en = (q, i, j) => q[lim(j, ny) * nx + lim(i, nx)];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) R[j * nx + i] = devant(x0 + i * pas, y0 + j * pas, 0.02);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let m = -9; for (let q = -4; q <= 4; q++) for (let p = -4; p <= 4; p++) if (p * p + q * q <= 17) m = Math.max(m, en(R, i + p, j + q)); M[j * nx + i] = m; }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { let t = 0, w = 0; for (let q = -3; q <= 3; q++) for (let p = -3; p <= 3; p++) { const e = Math.max(0, 1 - Math.hypot(p, q) / 4); t += e * en(M, i + p, j + q); w += e; } F[j * nx + i] = t / w; }
  const appui = plaques.map(([px, py]) => devant(px, py, 0.085));
  const z = (x, y) => {
    const u = (x - x0) / pas, v = (y - y0) / pas, i = lim(Math.floor(u), nx - 1), j = lim(Math.floor(v), ny - 1), p = u - i, q = v - j, k = j * nx + i;
    let h = (F[k] * (1 - p) + F[k + 1] * p) * (1 - q) + (F[k + nx] * (1 - p) + F[k + nx + 1] * p) * q, lache = 1;
    plaques.forEach(([px, py], n) => { const e = Math.hypot(x - px, y - py); if (e < tenue) h += (appui[n] - h) * (1 - doux(0.08, tenue, e)); lache = Math.min(lache, doux(0.1, 0.45, e)); });
    h = Math.max(h, devant(x, y, 0.02)) + f + poche * lache * Math.max(0, fbm(x * 1.7 + 5 * graine, y * 2.1, 160) + 0.12);
    return h * libre(x, y);
  };
  const A = { pos: [], nor: [], idx: [] }, al = (k) => h3(k, graine, 17), tordre = (x, y) => { const k = tors * fixe(x, y); return [x + k * fbm(x * 1.2 + 3 * graine, y * 1.4, 140), y + k * fbm(x * 1.1, y * 1.2 + 7 * graine, 150)]; };
  const suite = (p, q, n, g) => Array.from({ length: n + 1 }, (_, i) => g(p + ((q - p) * i) / n)), pts = (l) => Math.max(6, Math.round(l / 0.036));
  for (let k = Math.ceil((a - origine[0]) / maille + 0.02); origine[0] + k * maille < b - 0.002; k++) { const x = origine[0] + k * maille, p = c + 0.022 * al(k), q = d - 0.022 * al(k + 50); brin(A, suite(p, q, pts(q - p), (y) => { const [X, Y] = tordre(x, y); return [X, Y, z(X, Y)]; }), f); }
  for (let k = Math.ceil((c - origine[1]) / maille + 0.02); origine[1] + k * maille < d - 0.002; k++) { const y = origine[1] + k * maille, p = a + 0.022 * al(k + 100), q = b - 0.022 * al(k + 150); brin(A, suite(p, q, pts(q - p), (x) => { const [X, Y] = tordre(x, y); return [X, Y, z(X, Y) - 2 * f]; }), f); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(A.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(A.nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((A.pos.length / 3) * 2), 2)); g.setIndex(A.idx); g.userData.edgeAngle = 180;
  return { z, geo: g };
}
/** Fil du treillis : zinc terni, un peu bruni. */
export function filTreillis() {
  if (!cache.has('fil')) { const m = withFinish(new THREE.MeshStandardMaterial({ color: 0xa3a9aa, metalness: 0.45, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }), 'galva', { tint: 0.2 }); m.name = 'fil-treillis'; cache.set('fil', m); }
  return cache.get('fil');
}

// ------------------------------------------------------------------ sol de boue
const TUILE_BOUE = 0.55, TAB = Float32Array.from({ length: 65536 }, (_, i) => h3(i * 0.731, i * 1.37, 3));
/** Bruit rapide (0 à 1) lu dans une table de 256 cases de côté. */
function vite(x, y) {
  const i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, u = a * a * (3 - 2 * a), v = b * b * (3 - 2 * b), p = (j & 255) << 8, q = ((j + 1) & 255) << 8, r = i & 255, s = (i + 1) & 255;
  return (TAB[p + r] * (1 - u) + TAB[p + s] * u) * (1 - v) + (TAB[q + r] * (1 - u) + TAB[q + s] * u) * v;
}
/** Relief fin de la boue : gravier noyé à demi, grains, petites croûtes ; tuile de 55 cm. */
function graviers() {
  if (cache.has('graviers')) return cache.get('graviers');
  const n = 512, H = new Float32Array(n * n), mm = n / (TUILE_BOUE * 1000);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n, v = j / n; H[j * n + i] = 0.0042 * (somme(u, v, 9, 210, 4) - 0.5) + 0.0011 * (bruit(u, v, 90, 215) - 0.5) + 0.0008 * (h3(i, j, 9) - 0.5); }
  for (let k = 0; k < 820; k++) {
    const x = h3(k, 1, 21) * n, y = h3(k, 2, 21) * n, r = (1.4 + 8 * h3(k, 3, 21) ** 4) * mm, a = 0.7 + 0.5 * h3(k, 4, 21), R = Math.ceil(r * 1.4), an = h3(k, 5, 21) * 3.1, co = Math.cos(an), si = Math.sin(an);
    for (let q = -R; q <= R; q++) for (let p = -R; p <= R; p++) { const e = Math.hypot((p * co + q * si) / a, (q * co - p * si) * a) / r; if (e < 1) { const o = mod(y + q | 0, n) * n + mod(x + p | 0, n); H[o] += (r / mm / 1000) * 0.55 * Math.sqrt(1 - e * e) * (0.75 + 0.5 * h3(k, p >> 1, q >> 1)); } }
  }
  const t = normales(H, n, TUILE_BOUE); t.channel = 1;
  cache.set('graviers', t);
  return t;
}
/** Lit des boyaux posés : écart au flanc du tube le plus proche et son rayon, relevés sur une grille de 2 cm. */
function litDeBoue(lignes, x0, x1, z0, z1) {
  const q = 0.02, nx = Math.ceil((x1 - x0) / q) + 2, nz = Math.ceil((z1 - z0) / q) + 2, E = new Float32Array(nx * nz).fill(1), R = new Float32Array(nx * nz), n = 8, rien = [1, 0];
  for (const [pts, r] of lignes) for (const p of pts) {
    if (p.y > r + 0.05) continue; // brin en l'air
    const a = Math.round((p.x - x0) / q), b = Math.round((p.z - z0) / q);
    for (let j = Math.max(0, b - n); j <= Math.min(nz - 1, b + n); j++) for (let i = Math.max(0, a - n); i <= Math.min(nx - 1, a + n); i++) { const e = Math.hypot(x0 + i * q - p.x, z0 + j * q - p.z) - r, k = j * nx + i; if (e < E[k]) { E[k] = e; R[k] = r; } }
  }
  return (x, z) => { const u = (x - x0) / q, v = (z - z0) / q, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= nx - 1 || j >= nz - 1) return rien; const s = u - i, t = v - j, k = j * nx + i, e = (E[k] * (1 - s) + E[k + 1] * s) * (1 - t) + (E[k + nx] * (1 - s) + E[k + nx + 1] * s) * t; return e > 0.2 ? rien : [e, R[k] || R[k + 1] || R[k + nx] || R[k + nx + 1]]; };
}
const segment = (x, z, [xa, za, xb, zb]) => { const dx = xb - xa, dz = zb - za, t = Math.min(1, Math.max(0, ((x - xa) * dx + (z - za) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - xa - t * dx, z - za - t * dz); };
/** Distance signée au contour d'un appui : [x, z, r] ou [x, z, demi-largeur, demi-profondeur, angle]. */
const contour = (x, z, [cx, cz, a, b, r = 0]) => { if (b == null) return Math.hypot(x - cx, z - cz) - a; const c = Math.cos(r), s = Math.sin(r), u = Math.abs((x - cx) * c - (z - cz) * s) - a, v = Math.abs((x - cx) * s + (z - cz) * c) - b; return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(0, Math.max(u, v)); };
/**
 * Sol de galerie en boue de forage (photos des places de travail) : boue grise sombre, luisante là où elle est mouillée, plus pâle
 * où elle sèche, gravier à demi noyé, ornières, flaques ; il remonte un peu au pied de ce qui y est posé ou enfoncé. Le dessus reste
 * sous y = 0, sauf ces bourrelets : tout ce qui est posé garde son appui.
 * appuis : [x, z, r] ou [x, z, a, b, angle] ; tubes : [x, z, r, h] (boue remontée de h) ; flaques : [x, z, rx, rz, creux] ;
 * ornieres : [xa, za, xb, zb, demi-largeur, creux] ; talus : [xa, za, xb, zb, h] (pied d'une paroi) ; lignes : [points, rayon] des
 * boyaux et câbles posés, à demi pris dans la boue (points serrés, axe du tube). Rend un groupe et sa hauteur.
 */
export function solBoue({ x: [x0, x1], z: [z0, z1], pas = 0.024, ep = 0.15, bords = 0.2, graine = 5, appuis = [], tubes = [], flaques = [], ornieres = [], talus = [], lignes = [], cailloux = 220, mouille = 0.6 }) {
  const G = new THREE.Group(), eau = -0.034, lit = lignes.length ? litDeBoue(lignes, x0, x1, z0, z1) : null;
  const h = (x, z) => {
    let y = -0.011 + 0.011 * fbm(x * 1.5, z * 1.5, graine) + 0.007 * fbm(x * 6, z * 6, graine + 3) + 0.004 * val(x * 23, z * 23, graine + 6);
    for (const o of ornieres) { const l = o[4] * (1 + 0.5 * val(x * 2.2 + z, z * 2.2, graine + 8)), e = segment(x, z + 0.16 * val(x * 0.9, 7, graine) + 0.07 * val(x * 2.7, 9, graine), o); y += o[5] * (0.34 * Math.exp(-(((e - l * 1.25) / (l * 0.35)) ** 2)) * (0.6 + val(x * 9, z * 9, 31)) - doux(l, l * 0.45, e) * (0.8 + 0.9 * val(x * 1.9, z * 4, 33))); }
    for (const [cx, cz, rx, rz, p] of flaques) { const e = Math.hypot((x - cx) / rx, (z - cz) / rz); if (e < 2.4) y -= p * doux(1.25, 0.45, e + 0.95 * fbm(x * 2.3, z * 3.4, graine + 11) + 0.3 * val(x * 11, z * 13, graine + 12)); }
    for (const t of talus) y += t[4] * Math.exp(-segment(x, z, t) / (0.05 + 0.04 * (0.5 + val(x * 5, z * 5, 41)))) * (0.9 + 0.9 * fbm(x * 7, z * 7, 43));
    for (const a of appuis) { const e = contour(x, z, a); if (e > 0.14) continue; const k = doux(0.075, 0.004, e); y = y * (1 - k) - 0.0012 * k + (e > -0.004 ? 0.009 * (0.75 + 1.3 * fbm(x * 11, z * 11, 47)) * Math.exp(-(((e - 0.01) / 0.017) ** 2)) : 0); }
    for (const [cx, cz, r, m] of tubes) { const e = Math.max(0, Math.hypot(x - cx, z - cz) - r); if (e < 0.25) y = Math.max(y, m * Math.exp(-e / (0.035 + 0.03 * (0.5 + val(x * 8, z * 8, 51)))) * (0.8 + 0.8 * fbm(x * 9, z * 9, 53)) + y * doux(0, 0.1, e)); }
    if (lit) { const [e, r] = lit(x, z); if (e < 0.13) { const b = r * (0.3 + 0.42 * val(x * 5, z * 5, 57) + 0.24 * val(x * 17, z * 17, 58)); y = Math.max(y, b - (b + 0.012) * doux(0, 0.05 + 0.03 * val(x * 7, z * 7, 59), e) - 0.1 * doux(0.07, 0.13, e)); } }
    return y;
  };
  // Bord cassé, sans angle droit.
  const dent = (a, s) => bords * (0.42 + 0.62 * val(a * 1.7, s, 61) + 0.34 * val(a * 5.3, s, 62) + 0.16 * val(a * 15, s, 63));
  const place = (u, v) => { const z = z0 + v * (z1 - z0), X = x0 + u * (x1 - x0), g = x0 + dent(z, 1), d = x1 - dent(z, 2), b = z0 + dent(X, 3), t = z1 - dent(X, 4); return [g + u * (d - g), b + v * (t - b)]; };
  const f = (u, v) => { const [x, z] = place(u, v); return [x, h(x, z), z]; };
  const nx = Math.round((x1 - x0) / pas), nz = Math.round((z1 - z0) / pas), P = [], U = [], U1 = [], I = [];
  for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const p = f(i / nx, j / nz); P.push(...p); U.push((p[0] - x0) / (x1 - x0), 1 - (p[2] - z0) / (z1 - z0)); U1.push(p[0] / TUILE_BOUE, -p[2] / TUILE_BOUE); }
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1; I.push(...((i + j) % 2 ? [a, d, b, a, c, d] : [a, c, b, b, c, d])); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('uv1', new THREE.Float32BufferAttribute(U1, 2)); g.setIndex(I); g.computeVertexNormals(); g.userData.edgeAngle = 180;
  const dessus = new THREE.Mesh(g, boue({ x0, x1, z0, z1, h, graine, mouille })); dessus.userData.noEdges = true; G.add(dessus);
  const tons = { gris: 0x5d5b57, clair: 0x76736d, sombre: 0x434240, boue: 0 };
  for (const m of massif(Math.round(nx / 2), Math.round(nz / 2), f, [0, -1, 0], ep, 'hbgdf', rocSaute(), { plan: [0, 2], retourne: true, face: false, teinte: (q) => teinterRoc(q, () => 0, tons) })) G.add(m);
  // Eau : une nappe à niveau sous la boue ; elle paraît dans les flaques et au fond des ornières, au contour que la boue lui laisse.
  if (flaques.length) { const d = bords + 0.09, L = x1 - x0 - 2 * d, l = z1 - z0 - 2 * d, q = new THREE.PlaneGeometry(L, l), t = q.attributes.uv; for (let i = 0; i < t.count; i++) t.setXY(i, t.getX(i) * L / 0.9, t.getY(i) * l / 0.9); const o = new THREE.Mesh(q.rotateX(-Math.PI / 2).translate((x0 + x1) / 2, eau, (z0 + z1) / 2), eauBoueuse()); o.userData.noEdges = true; G.add(o); }
  // Pierres tombées : surtout au pied des parois, quelques-unes ailleurs, jamais sous un objet.
  const pierres = [], base = [0, 1].map((k) => new THREE.IcosahedronGeometry(1, k));
  for (let k = 0; k < cailloux; k++) {
    const r = (i) => h3(k, i, graine + 70), t = 0.004 + 0.05 * r(3) ** 4; let x, z;
    if (talus.length && k % 3) { const [xa, za, xb, zb] = talus[k % talus.length], u = r(1), d = 0.03 + 0.3 * r(2) ** 2, nx1 = -(zb - za), nz1 = xb - xa, l = Math.hypot(nx1, nz1) || 1, s = nz1 / l * ((z0 + z1) / 2 - za) + nx1 / l * ((x0 + x1) / 2 - xa) > 0 ? 1 : -1; x = xa + (xb - xa) * u + s * (nx1 / l) * d; z = za + (zb - za) * u + s * (nz1 / l) * d; }
    else { const p = place(0.04 + 0.92 * r(1), 0.05 + 0.9 * r(2)); x = p[0]; z = p[1]; }
    if (appuis.some((a) => contour(x, z, a) < t + 0.012) || tubes.some((a) => Math.hypot(x - a[0], z - a[1]) < a[2] + t) || (lit && lit(x, z)[0] < t + 0.004)) continue;
    const q = base[t > 0.02 ? 1 : 0].clone(), p = q.attributes.position;
    for (let i = 0; i < p.count; i++) { const e = 0.55 + 0.75 * h3(Math.round(p.getX(i) * 50) + k, Math.round(p.getY(i) * 50), Math.round(p.getZ(i) * 50)); p.setXYZ(i, p.getX(i) * e * t * (0.9 + 0.5 * r(6)), p.getY(i) * e * t * 0.6, p.getZ(i) * e * t); }
    q.rotateY(r(4) * 6.3); q.translate(x, h(x, z) + t * 0.12, z); q.computeVertexNormals();
    const c = new Float32Array(p.count * 3).fill(0.16 + 0.2 * r(5)); q.setAttribute('color', new THREE.BufferAttribute(c, 3)); pierres.push(q);
  }
  if (pierres.length) { const q = mergeGeometries(pierres); uvPosition(q, TUILE_ROC); const o = new THREE.Mesh(q, rocSaute()); o.userData.noEdges = true; G.add(o); }
  G.name = 'decor-sol';
  G.userData.hauteur = h;
  return G;
}
/** Eau de forage grise : elle renvoie la galerie ; surface à peine ridée, boue en suspension par nuages. */
function eauBoueuse() {
  if (!cache.has('eau')) {
    const plus = {};
    if (NAVIGATEUR) {
      const n = 256, H = new Float32Array(n * n), c = toile(n), x = c.getContext('2d'), im = x.createImageData(n, n);
      for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const u = i / n, v = j / n, k = j * n + i, w = somme(u, v, 3, 300, 3), z = somme(u, v, 4, 310, 4); H[k] = 0.012 * (w - 0.5) + 0.0016 * (somme(u, v, 11, 320, 2) - 0.5); const l = 66 + 46 * (z - 0.5); im.data.set([l * 0.98, l, l * 0.99, 255], k * 4); }
      x.putImageData(im, 0, 0); plus.map = enTexture(c, true); plus.normalMap = normales(H, n, 0.9);
    }
    const m = new THREE.MeshPhysicalMaterial({ color: NAVIGATEUR ? 0xffffff : 0x43474a, roughness: 0.1, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.7, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...plus }); m.name = 'eau-boueuse-sol'; if (plus.normalMap) m.clearcoatNormalMap = plus.normalMap; cache.set('eau', m);
  }
  return cache.get('eau');
}
/** Matière du dessus : une image pour tout le sol (teinte et lustre selon l'eau), relief fin en tuile. */
function boue({ x0, x1, z0, z1, h, graine, mouille }) {
  const m = new THREE.MeshStandardMaterial({ color: 0x4d4b47, roughness: 0.6, metalness: 0, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  if (NAVIGATEUR) {
    const lx = x1 - x0, lz = z1 - z0, W = Math.min(2048, Math.round(lx * 280)), H = Math.round((W * lz) / lx), c = toile(W, H), l = toile(W, H), xc = c.getContext('2d'), xl = l.getContext('2d'), ic = xc.createImageData(W, H), il = xl.createImageData(W, H);
    // Eau : plus dans les creux, plages larges et inégales ; relevée tous les 3 cm puis interpolée.
    const q = 0.03, nx = Math.ceil(lx / q) + 2, nz = Math.ceil(lz / q) + 2, E = new Float32Array(nx * nz), F = new Float32Array(nx * nz);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const x = x0 + i * q, z = z0 + j * q, y = h(x, z), k = j * nx + i; E[k] = mouille + 0.62 * fbm(x * 0.9 + 4, z * 1.1, graine + 90) + 0.75 * doux(-0.004, -0.03, y) - 0.3 - 0.35 * doux(0, 0.03, y); F[k] = fbm(x * 3.1, z * 3.1, graine + 95); }
    for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) {
      const u = ((i + 0.5) / W) * lx, v = ((j + 0.5) / H) * lz, a = u / q, b = v / q, p = Math.floor(a), r = Math.floor(b), s = a - p, t = b - r, k = r * nx + p, lire = (A) => (A[k] * (1 - s) + A[k + 1] * s) * (1 - t) + (A[k + nx] * (1 - s) + A[k + nx + 1] * s) * t;
      const g1 = vite(u * 210, v * 210), g2 = vite(u * 74 + 9, v * 74), g3 = vite(u * 21 + 3, v * 21 + 5), g = 0.45 * g1 + 0.35 * g2 + 0.2 * g3, e = lire(E) + 0.34 * (g3 - 0.5) + 0.26 * (g2 - 0.5), mo = doux(0.16, 0.6, e), tr = doux(0.62, 1, e), f2 = lire(F);
      const cl = doux(0.8, 0.92, vite(u * 96 + 31, v * 96 + 7)) * (1 - 0.6 * mo), n = (0.8 + 0.4 * g) * (1 + 0.16 * f2);
      const R = (114 - 50 * mo - 20 * tr) * n + 22 * cl, o = (j * W + i) * 4;
      ic.data.set([R, R * 0.985, R * (0.945 + 0.02 * mo), 255], o);
      il.data.set([255, 255 * Math.min(1, 0.96 - 0.38 * mo - 0.24 * tr + 0.16 * (g - 0.5)), 0, 255], o);
    }
    xc.putImageData(ic, 0, 0); xl.putImageData(il, 0, 0);
    m.color.set(0xffffff); m.roughness = 1; m.map = enTexture(c, true); m.roughnessMap = enTexture(l, false); m.normalMap = graviers(); m.normalScale.set(0.62, 0.62);
    for (const t of [m.map, m.roughnessMap]) t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
  }
  withFinish(m, 'rock', { fine: 0.05, wave: 0, tint: 0.05, tache: 0, roche: 0, env: 1 });
  m.name = 'boue-mouillee';
  return m;
}
