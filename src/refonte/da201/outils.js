// Outils du modèle DA201 refait à neuf : tôles à congés, grilles, boyaux, gaines, décalcomanies.
// Repère de la machine (mètres) : +X vers l'avant (grue), +Y en haut, +Z à droite ; sol à y = 0 ; x = 0 au milieu des
// chenilles. Presque toutes les feuilles sont construites directement à leur place dans ce repère.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as S from '../../viewer/shapes.js';
import { mat, withFinish } from '../../viewer/materials.js';

import { Sali } from './matieres.js';

export { THREE, S };
export const PO = 0.0254;
const V3 = (a) => (a.isVector3 ? a : new THREE.Vector3(...a));

// ------------------------------------------------------------------ matières
const defMat = {
  rouge: () => sali('rouge', 1, 'paint', { color: 0xb3171a, roughness: 0.42, clearcoat: 0.75, clearcoatRoughness: 0.18 }),
  rougePince: () => sali('rougePince', 10, 'paint', { color: 0xb3171a, roughness: 0.42, clearcoat: 0.75, clearcoatRoughness: 0.18 }),
  noirGrue: () => peinture('noirGrue', 0x2b2c2e, 0.5),
  noirChassis: () => sali('noirChassis', 15, 'paintDark', { color: 0x232427, roughness: 0.55, clearcoat: 0.55, clearcoatRoughness: 0.24 }),
  // chenilles : acier des patins, des maillons, du barbotin, et peinture noire du cadre (IMG 2115 et 2117)
  patin: () => sali('patinChenille', 3, 'cast', { color: 0x74726d, metalness: 0.65, roughness: 0.55 }, true),
  maillon: () => sali('maillonChenille', 4, 'cast', { color: 0x4c4a46, metalness: 0.5, roughness: 0.62 }, true),
  barbotin: () => sali('barbotin', 5, 'cast', { color: 0x4b4a48, metalness: 0.6, roughness: 0.6 }, true),
  cadreChenille: () => sali('cadreChenille', 6, 'paintDark', { color: 0x242526, roughness: 0.5, clearcoat: 0.25, clearcoatRoughness: 0.4 }, true),
  moyeu: () => sali('moyeu', 12, 'cast', { color: 0x9b9a93, metalness: 0.25, roughness: 0.6 }, true),
  galet: () => sali('galetChenille', 12, 'cast', { color: 0x94928b, metalness: 0.35, roughness: 0.55 }, true, 4),
  boue: () => sali('boue', 13, 'cast', { color: 0x86827a, roughness: 0.96, specularIntensity: 0.2 }, true),
  cordon: () => sali('cordon', 14, 'paint', { color: 0x9c1518, roughness: 0.62, clearcoat: 0.2, clearcoatRoughness: 0.4 }),
  grisChenille: () => sali('grisChenille', 4, 'cast', { color: 0x7d7b76, metalness: 0.6, roughness: 0.6 }, true),
  hose: () => sali('hoseNoir', 7, 'rubber', { color: 0x272726, roughness: 0.7, specularIntensity: 0.5 }, true),
  boyauGris: () => sali('hoseGris', 7, 'rubber', { color: 0x302f2d, roughness: 0.74, specularIntensity: 0.5 }, true, 3),
  boyauClair: () => sali('hoseClair', 7, 'rubber', { color: 0x42403c, roughness: 0.78, specularIntensity: 0.45 }, true, 7),
  gaine: () => sali('spiralenoire-gaine', 8, 'plastic', { color: 0x1f2021, roughness: 0.6, specularIntensity: 0.55 }, true),
  gaineManchon: () => sali('spiralenoire-gaine-manchon', 8, 'plastic', { color: 0x232324, roughness: 0.68, specularIntensity: 0.45 }, true, 5),
  zincTerni: () => sali('zincTerni', 9, 'machined', { color: 0x8d8b84, metalness: 0.85, roughness: 0.52 }, true),
  // intérieur des capots derrière les grilles : noir mat, sans reflet
  noirFond: () => { const m = nom(new THREE.MeshStandardMaterial({ color: 0x060607, metalness: 0, roughness: 1, envMapIntensity: 0.15 }), 'noirFond'); m.userData.usee = true; return m; },
  courroie: () => withFinish(nom(new THREE.MeshStandardMaterial({ color: 0x1c1c1c, metalness: 0, roughness: 0.8 }), 'rubberCourroie'), 'rubber'),
  sangle: () => sali('sangle', 11, 'rubber', { color: 0xa87c1e, roughness: 0.92, specularIntensity: 0.3 }, true),
};
// seize tiges, seize teintes et seize dessins : de l'acier terni au brun, aucune n'est pareille
const TEINTES = [0x6d6a66, 0x5b534b, 0x7d7870, 0x54504c, 0x6a5a4c, 0x75716c, 0x4f4a47, 0x665f58];
for (let i = 0; i < 16; i++) defMat[`tige${i}`] = () => sali(`tige${i}`, 2, 'machined', { color: TEINTES[(i * 5) % 8], metalness: 0.88, roughness: 0.38 + ((i * 7) % 5) * 0.035 }, true, i + 1);
/** Matière à saleté dessinée (matieres.js) ; seule : l'usure générale de la vue d'ensemble ne s'y ajoute pas. */
function sali(n, dessin, fini, p, seule = false, graine = 0) {
  const m = nom(new Sali({ metalness: 0, specularIntensity: 1, ...p }), n);
  m.sali = [dessin, graine]; m.userData.usee = seule;
  return withFinish(m, fini);
}
function nom(m, n) { m.name = n; m.polygonOffset = true; m.polygonOffsetFactor = 1; m.polygonOffsetUnits = 1; return m; }
function peinture(n, color, roughness = 0.48) {
  const m = nom(new THREE.MeshPhysicalMaterial({ color, metalness: 0, roughness, specularIntensity: 1, clearcoat: 0.55, clearcoatRoughness: 0.24 }), n);
  return withFinish(m, 'paintDark');
}
const cacheMat = new Map();
/** Matière du modèle (définie ci-dessus) ou de la palette commune. */
export function M(n) {
  if (typeof n !== 'string') return n;
  if (!defMat[n]) return mat(n);
  if (!cacheMat.has(n)) cacheMat.set(n, defMat[n]());
  return cacheMat.get(n);
}

// ------------------------------------------------------------------ assemblage
export const at = (o, pos, rot) => S.at(o, pos, rot);
export const grp = (...a) => S.group(...a);
/** Fusionne un objet en un maillage par matière (moins d'appels de dessin). */
export function fus(...objs) {
  const src = objs.length === 1 && objs[0].isObject3D ? objs[0] : S.group(...objs.flat(3).filter(Boolean));
  const root = new THREE.Group();
  root.add(src);
  root.updateMatrixWorld(true);
  const par = new Map();
  let creux = false;
  root.traverse((o) => {
    if (o.userData.hasInterior) creux = true;
    if (!o.isMesh) return;
    let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    for (const k of Object.keys(g.attributes)) if (!['position', 'normal', 'uv'].includes(k)) g.deleteAttribute(k);
    if (!g.attributes.uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(g.attributes.position.count * 2), 2));
    g.applyMatrix4(o.matrixWorld);
    if (o.matrixWorld.determinant() < 0) retourner(g);
    if (!par.has(o.material)) par.set(o.material, []);
    par.get(o.material).push(g);
  });
  const out = new THREE.Group();
  for (const [m, gs] of par) {
    const g = gs.length === 1 ? gs[0] : mergeGeometries(gs, false);
    g.userData.edgeAngle = 50;
    out.add(new THREE.Mesh(g, m));
  }
  if (creux) out.userData.hasInterior = true;
  return out;
}
function retourner(g) {
  for (const a of Object.values(g.attributes)) {
    const n = a.itemSize, t = a.array;
    for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) { const x = t[i * n + k]; t[i * n + k] = t[(i + 2) * n + k]; t[(i + 2) * n + k] = x; }
  }
}
/** Enregistre n exemplaires (géométrie partagée) d'une pièce : poses = [[x, y, z], [rx, ry, rz]?]. */
export function serie(api, ref, proto, poses, eclate) {
  poses.forEach((p, i) => {
    const pos = Array.isArray(p[0]) ? p[0] : p, rot = Array.isArray(p[0]) ? p[1] : null;
    const o = proto.clone();
    const g = new THREE.Group();
    g.add(o);
    at(g, pos, rot);
    api.part(ref, g, typeof eclate === 'function' ? eclate(pos, i) : eclate);
  });
}

// ------------------------------------------------------------------ tôles
/** Polygone [[x, y, r?], …] à coins arrondis (r : congé de ce coin, rd : congé par défaut). */
export function conge(pts, rd = 0, n = 5) {
  const out = [];
  pts.forEach((p, i) => {
    const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length];
    const r0 = p[2] ?? rd;
    if (!(r0 > 0)) { out.push([p[0], p[1]]); return; }
    const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]];
    const lu = Math.hypot(...u), lv = Math.hypot(...v);
    u[0] /= lu; u[1] /= lu; v[0] /= lv; v[1] /= lv;
    const ang = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
    if (ang > 3.1) { out.push([p[0], p[1]]); return; }
    const d = Math.min(r0 / Math.tan(ang / 2), lu * 0.48, lv * 0.48), r = d * Math.tan(ang / 2);
    const w = [u[0] + v[0], u[1] + v[1]], lw = Math.hypot(...w), h = r / Math.sin(ang / 2);
    const c = [p[0] + (w[0] / lw) * h, p[1] + (w[1] / lw) * h];
    const s = [p[0] + u[0] * d - c[0], p[1] + u[1] * d - c[1]], e = [p[0] + v[0] * d - c[0], p[1] + v[1] * d - c[1]];
    const a0 = Math.atan2(s[1], s[0]);
    let da = Math.atan2(e[1], e[0]) - a0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    for (let k = 0; k <= n; k++) out.push([c[0] + Math.cos(a0 + (da * k) / n) * r, c[1] + Math.sin(a0 + (da * k) / n) * r]);
  });
  return out;
}
export const rect = (x0, y0, x1, y1, r = 0) => conge([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r);
const cercle = (x, y, r, n = 40) => Array.from({ length: n }, (_, i) => [x + Math.cos((i / n) * 2 * Math.PI) * r, y + Math.sin((i / n) * 2 * Math.PI) * r]);
export { cercle };
/**
 * Tôle découpée : contour dans le plan 'xy' ([x, y]), 'zy' ([z, y]) ou 'xz' ([x, z]), épaisseur e centrée sur la cote
 * c de l'axe restant. holes : [x, y, r] ou polygones.
 */
export function tole(plan, pts, c, e, m = 'rouge', holes = []) {
  const o = S.extrude(pts, e, M(m), { holes });
  if (plan === 'xy') { o.position.z = c; return o; }
  const g = new THREE.Group();
  g.add(o);
  if (plan === 'zy') { o.rotation.y = -Math.PI / 2; g.position.x = c; } else { o.rotation.x = Math.PI / 2; g.position.y = c; }
  return g;
}
/** Boîte par ses bornes. */
export function bte(x0, y0, z0, x1, y1, z1, m = 'rouge', r = 0) {
  return S.box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), M(m), { r, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] });
}
export const cyl = (r, len, m, axis, pos, o = {}) => S.cyl(r, len, M(m), { axis, pos, ...o });
export const barre = (a, b, r, m, seg = 14) => S.rod(a, b, r, M(m), seg);
/** Auréole de crasse autour d'une vis posée sur une tôle debout, qui coule un peu vers le bas (quatre dessins) ; bas : tôle sous la vis. */
let auMat = null;
function aureole(d, axis, p, i, bas = 1) {
  if (typeof document === 'undefined') return null;
  if (!auMat) {
    const c = document.createElement('canvas'), N = 128; c.width = 4 * N; c.height = N;
    const g = c.getContext('2d'); let s = 11; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let k = 0; k < 4; k++) for (let j = 0; j < 260; j++) {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 25, bas = Math.sin(a) > 0.35 ? 1 + rnd() * 1.1 : 1, x = N * (k + 0.5) + Math.cos(a) * r, y = 44 + Math.sin(a) * r * bas, q = 3 + rnd() * 8;
      const t = g.createRadialGradient(x, y, 0, x, y, q); t.addColorStop(0, `rgba(${34 + rnd() * 20 | 0},${24 + rnd() * 14 | 0},18,0.11)`); t.addColorStop(1, 'rgba(30,22,17,0)'); g.fillStyle = t; g.fillRect(x - q, y - q, 2 * q, 2 * q);
    }
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    auMat = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 0.9, metalness: 0, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
    auMat.name = 'aureole';
  }
  // Rectangle réduit au dessin (le reste de sa case est transparent) et à la tôle : il ne dépasse pas dans le vide.
  const w = d * 5.2, o = new THREE.PlaneGeometry(w, w), u = o.attributes.uv, k = i & 3;
  for (let j = 0; j < 4; j++) {
    const x = u.getX(j) ? 100 / 128 : 28 / 128, y = u.getY(j) ? 8 / 128 : Math.min(108 / 128, 44 / 128 + bas / w);
    o.attributes.position.setXY(j, (x - 0.5) * w, (0.5 - y) * w); u.setXY(j, (x + k) / 4, 1 - y);
  }
  const m = new THREE.Mesh(o, auMat), s = axis[0] === '-' ? -1 : 1;
  m.rotation.y = axis.endsWith('x') ? (s * Math.PI) / 2 : s < 0 ? Math.PI : 0;
  m.position.set(p[0], p[1] - w * 0.156, p[2]); m.position[axis.at(-1)] += s * 0.0004;
  return m;
}
let nVis = 0;
const debout = (axis) => /[xz]$/.test(axis || '');
const aureoles = (pts, d, axis, m, bas) => (debout(axis) && m === 'zinc' && d < 0.013 ? pts.map((p) => aureole(d, axis, p, nVis++, bas)).filter(Boolean) : []);
export const boulon = (d, len, axis, pos, m = 'zinc') => S.group(S.bolt(d, len, M(m), { axis, pos, washer: true }), ...aureoles([pos], d, axis, m));
export const boulons = (pts, d, len, axis, m = 'zinc', bas) => S.group(S.boltSet(pts, d, len, M(m), { axis }), ...aureoles(pts, d, axis, m, bas));
/** Cordon de soudure ; sur les tôles rouges il est plus fort et sa crasse le détache de la tôle. */
export const soud = (pts, w = 0.007, m = 'rouge', o) => (m === 'rouge' ? S.weld(pts, w * 1.35, M('cordon'), o) : S.weld(pts, w, M(m), o));
/**
 * Boue séchée en épaisseur : nappe sur une surface (u, v) → { p, n } ; relief(u, v) rend l'épaisseur (m), rien là où elle est nulle.
 * uv.x garde l'épaisseur relative : le bord mince prend la teinte de la tôle, le coeur est plus pâle.
 */
export function croute(surface, nu, nv, relief, m = 'boue') {
  const H = [], P = [], V = [], w = nu + 1, pos = [], uv = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const u = i / nu, v = j / nv, h = i && j && i < nu && j < nv ? relief(u, v) : 0, { p, n } = surface(u, v), k = h > 0 ? h : -0.002; H.push(h); P.push(p); V.push([p[0] + n[0] * k, p[1] + n[1] * k, p[2] + n[2] * k]); }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const a = j * w + i, q = [a, a + 1, a + w + 1, a + w]; if (q.every((k) => H[k] <= 0)) continue; for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...V[q[k]]); uv.push(Math.min(1, Math.max(0, H[q[k]]) / 0.011), 0); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); g.userData.edgeAngle = 180;
  // sens des faces : vers la normale de la surface
  const q = surface(0.5, 0.5).n, nn = g.attributes.normal; let s = 0; for (let i = 0; i < nn.count; i++) s += nn.getX(i) * q[0] + nn.getY(i) * q[1] + nn.getZ(i) * q[2];
  if (s < 0) { const t = g.attributes.position.array; for (let i = 0; i < t.length; i += 9) for (let k = 0; k < 3; k++) { const x = t[i + k]; t[i + k] = t[i + 6 + k]; t[i + 6 + k] = x; } for (let i = 0; i < uv.length; i += 6) { const e = g.attributes.uv.array, x = e[i]; e[i] = e[i + 4]; e[i + 4] = x; } g.computeVertexNormals(); }
  return new THREE.Mesh(g, M(m));
}
/** Bruit fractal en deux dimensions, de 0 à 1 (toujours le même). */
export function bruit(x, y) {
  const h = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
  let r = 0, a = 0.5; for (let o = 0; o < 3; o++) { const i = Math.floor(x), j = Math.floor(y), f = x - i, g = y - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); r += a * ((h(i, j) * (1 - u) + h(i + 1, j) * u) * (1 - v) + (h(i, j + 1) * (1 - u) + h(i + 1, j + 1) * u) * v); a /= 2; x = x * 2.1 + 5.3; y = y * 2.1 + 1.7; }
  return r / 0.875;
}
/** Tube cintré (main courante) par ses sommets, rayon de cintrage rc. */
export function cintre(pts, r, m, rc = 0.06, radial = 14) {
  const P = pts.map(V3), path = new THREE.CurvePath();
  let prev = P[0];
  for (let i = 1; i < P.length - 1; i++) {
    const u = P[i - 1].clone().sub(P[i]), v = P[i + 1].clone().sub(P[i]);
    const d = Math.min(rc, u.length() * 0.48, v.length() * 0.48);
    const a = P[i].clone().add(u.setLength(d)), b = P[i].clone().add(v.setLength(d));
    path.add(new THREE.LineCurve3(prev, a));
    path.add(new THREE.QuadraticBezierCurve3(a, P[i], b));
    prev = b;
  }
  path.add(new THREE.LineCurve3(prev, P[P.length - 1]));
  // anneaux serrés dans les coudes seulement
  const ts = [0];
  let acc = 0;
  const L = path.getLength();
  for (const c of path.curves) {
    const l = c.getLength(), n = c.isLineCurve3 ? 1 : 7;
    for (let k = 1; k <= n; k++) ts.push((acc + (l * k) / n) / L);
    acc += l;
  }
  return balaye((t) => path.getPointAt(Math.min(t, 1)), ts, () => r, m, radial, true);
}
/** Balayage d'un cercle le long d'une courbe, rayon rf(t, angle). */
function balaye(pt, ts, rf, m, radial, bouts = false) {
  const n = ts.length, C = ts.map(pt), T = C.map((c, i) => C[Math.min(i + 1, n - 1)].clone().sub(C[Math.max(i - 1, 0)]).normalize());
  let N = new THREE.Vector3(0, 1, 0);
  if (Math.abs(T[0].y) > 0.9) N.set(1, 0, 0);
  const pos = [], idx = [], uv = [];
  const B = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < n; i++) {
    N = N.clone().addScaledVector(T[i], -N.dot(T[i])).normalize();
    B.crossVectors(T[i], N);
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * Math.PI * 2, r = rf(ts[i], a);
      q.copy(C[i]).addScaledVector(N, Math.cos(a) * r).addScaledVector(B, Math.sin(a) * r);
      pos.push(q.x, q.y, q.z); uv.push(ts[i], j / radial);
    }
  }
  const w = radial + 1;
  for (let i = 0; i < n - 1; i++) for (let j = 0; j < radial; j++) { const a = i * w + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  if (bouts) for (const i of [0, n - 1]) for (let j = 1; j < radial - 1; j++) i ? idx.push(i * w, i * w + j, i * w + j + 1) : idx.push(0, j + 1, j);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  // couture : même normale au premier et au dernier rayon
  const nn = g.attributes.normal;
  for (let i = 0; i < n; i++) { const a = i * w, b = a + radial; q.set(nn.getX(a) + nn.getX(b), nn.getY(a) + nn.getY(b), nn.getZ(a) + nn.getZ(b)).normalize(); nn.setXYZ(a, q.x, q.y, q.z); nn.setXYZ(b, q.x, q.y, q.z); }
  g.userData.edgeAngle = 80;
  return new THREE.Mesh(g, M(m));
}

// ------------------------------------------------------------------ boyaux
const courbe = (pts) => new THREE.CatmullRomCurve3(pts.map(V3), false, 'centripetal');
/** Boyau sans embout (ses bouts entrent dans une gaine, un raccord ou une pièce). */
export function boyau(pts, r, m = 'hose', radial = 9) {
  const c = courbe(pts), n = Math.max(10, Math.min(110, Math.round(c.getLength() / Math.max(r * 2.4, 0.014))));
  c.arcLengthDivisions = n * 4;
  return balaye((t) => c.getPointAt(t), Array.from({ length: n + 1 }, (_, i) => i / n), () => r, m, radial);
}
/** Boyau à embouts sertis et écrous. */
export const boyauSerti = (pts, r) => S.hose(pts, r, { endMaterial: M('zinc') });
/**
 * Gaine spiralée : bande épaisse enroulée en hélice. Les rangées de points suivent l'hélice : les deux bords de la bande restent
 * francs et le joint descend à la vraie profondeur. Le pas varie d'un tour à l'autre, comme une bande posée à la main ; les bouts
 * sont coupés net et creux.
 */
export function gaine(pts, r, pas = 0.062, m = 'gaine') {
  const c = courbe(pts), L = c.getLength(), nb = Math.min(700, Math.ceil(L / 0.008)), R = 16;
  c.arcLengthDivisions = nb * 2;
  const C = c.getSpacedPoints(nb), T = C.map((q, i) => C[Math.min(i + 1, nb)].clone().sub(C[Math.max(i - 1, 0)]).normalize());
  const N = [], B = []; let v = new THREE.Vector3(0, 1, 0);
  if (Math.abs(T[0].y) > 0.9) v.set(1, 0, 0);
  for (let i = 0; i <= nb; i++) { v = v.clone().addScaledVector(T[i], -v.dot(T[i])).normalize(); N.push(v); B.push(T[i].clone().cross(v)); }
  const pos = [], nor = [], uv = [], idx = [], ph = (pts.length * 1.37 + r * 100) % 6.28, w = R + 1;
  const abs = (u) => Math.min(L, Math.max(0, pas * (u + 0.17 * Math.sin(u * 1.7 + ph) + 0.1 * Math.sin(u * 2.9 + 2 * ph))));
  const P = new THREE.Vector3(), n = new THREE.Vector3(), rad = new THREE.Vector3();
  const pose = (s, a, k) => { const x = (s / L) * nb, i = Math.min(nb - 1, Math.floor(x)), f = x - i; rad.copy(N[i]).lerp(N[i + 1], f).multiplyScalar(Math.cos(a)).addScaledVector(P.copy(B[i]).lerp(B[i + 1], f), Math.sin(a)); P.copy(C[i]).lerp(C[i + 1], f).addScaledVector(rad, k); return T[i]; };
  // rangée : f dans le tour, rayon relatif, normale (part radiale, part axiale)
  const rang = (tour, f, k, nr, na) => { for (let j = 0; j <= R; j++) { const u = tour + f - j / R, t = pose(abs(u), (j / R) * 2 * Math.PI, r * k); n.copy(rad).multiplyScalar(nr).addScaledVector(t, na).normalize(); pos.push(P.x, P.y, P.z); nor.push(n.x, n.y, n.z); uv.push(u, j / R); } };
  const bandes = [[[0, 0.85, 1, 0], [0.085, 0.85, 1, 0]], [[0.085, 0.85, 0, -1], [0.085, 1.0, 0, -1]], [[0.085, 1.0, 1, -0.7], [0.12, 1.045, 1, -0.1], [0.4, 1.02, 1, 0.06], [0.7, 1.005, 1, 0.04], [0.97, 1.0, 1, 0.1], [1, 0.975, 1, 0.8]], [[1, 0.975, 0, 1], [1, 0.85, 0, 1]]];
  for (let k = -1; k <= L / pas + 2; k++) for (const bd of bandes) bd.forEach((q, i) => {
    rang(k, ...q); if (!i) return;
    const e = pos.length / 3 - 2 * w; for (let j = 0; j < R; j++) { const a = e + j; idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w); }
  });
  // bouts coupés net : tranche de la bande, puis fond en retrait
  for (const s of [0, L]) {
    const d = s ? 1 : -1, e = pos.length / 3;
    for (const [q, k, nr, na] of [[s, 1.01, 0, d], [s, 0.84, 0, d], [s, 0.84, -1, 0], [s - d * 0.012, 0.84, -1, 0], [s - d * 0.012, 0.84, 0, d], [s - d * 0.012, 0.001, 0, d]]) for (let j = 0; j <= R; j++) { const t = pose(q, (j / R) * 2 * Math.PI, r * k); n.copy(rad).multiplyScalar(nr).addScaledVector(t, na).normalize(); pos.push(P.x, P.y, P.z); nor.push(n.x, n.y, n.z); uv.push((na && k > 0.5 ? 0.5 : 0) - j / R, j / R); }
    for (const l of [0, 2, 4]) for (let j = 0; j < R; j++) { const a = e + l * w + j; d > 0 ? idx.push(a, a + 1, a + w, a + 1, a + w + 1, a + w) : idx.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); }
  }
  // triangles aplatis aux bouts (rangées ramenées sur la coupe) : ôtés
  const ok = [], A = new THREE.Vector3(), D = new THREE.Vector3(), E = new THREE.Vector3(), pt = (o, i) => o.fromArray(pos, i * 3);
  for (let i = 0; i < idx.length; i += 3) { pt(A, idx[i]); pt(D, idx[i + 1]).sub(A); pt(E, idx[i + 2]).sub(A); if (D.cross(E).lengthSq() > 1e-15) ok.push(idx[i], idx[i + 1], idx[i + 2]); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(ok);
  g.userData.edgeAngle = 180;
  return new THREE.Mesh(g, M(m));
}
/** Points d'un boyau qui pend de a à b avec une flèche donnée. */
export function pend(a, b, fleche, n = 6) {
  const out = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - fleche * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]);
  }
  return out;
}

// ------------------------------------------------------------------ grilles
/**
 * Tôle perforée de trous ronds en quinconce (plan XY, centrée) derrière une découpe w × h. Aucun trou n'est coupé : ceux qui
 * toucheraient le bord de la découpe restent en métal plein (la tôle pleine déborde derrière le panneau).
 */
export function perforee(w, h, pas = 0.0125, rt = 0.0051, m = 'rouge') {
  const pos = [], nor = [];
  const dy = pas * Math.sqrt(3) / 2, nx = Math.ceil(w / pas / 2) + 1, ny = Math.ceil(h / dy / 2) + 1, e = 0.003, R = pas / Math.sqrt(3), marge = 0.003;
  const tri = (a, b, c, n) => { pos.push(...a, ...b, ...c); for (let i = 0; i < 3; i++) nor.push(...n); };
  for (let j = -ny; j <= ny; j++) for (let i = -nx; i <= nx; i++) {
    const cx = (i + (j & 1 ? 0.5 : 0)) * pas, cy = j * dy;
    if (Math.abs(cx) > w / 2 + pas * 0.7 || Math.abs(cy) > h / 2 + pas * 0.7) continue;
    const plein = Math.abs(cx) + rt + marge > w / 2 || Math.abs(cy) + rt + marge > h / 2;
    for (let k = 0; k < 6; k++) {
      const a0 = Math.PI / 6 + (k * Math.PI) / 3, a1 = a0 + Math.PI / 3;
      const c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      const A = [cx + c0 * R, cy + s0 * R, 0], B = [cx + c1 * R, cy + s1 * R, 0];
      if (plein) { if (k < 4) { const S0 = [cx + Math.cos(Math.PI / 6) * R, cy + R / 2, 0], a2 = a1 + Math.PI / 3; tri(S0, B, [cx + Math.cos(a2) * R, cy + Math.sin(a2) * R, 0], [0, 0, 1]); } continue; }
      const C = [cx + c0 * rt, cy + s0 * rt, 0], D = [cx + c1 * rt, cy + s1 * rt, 0];
      tri(C, A, B, [0, 0, 1]); tri(C, B, D, [0, 0, 1]);
      const am = (a0 + a1) / 2, n = [-Math.cos(am), -Math.sin(am), 0], C2 = [C[0], C[1], -e], D2 = [D[0], D[1], -e];
      tri(C, D, D2, n); tri(C, D2, C2, n);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.userData.edgeAngle = 180;
  // caisson sombre fermé derrière la grille : l'intérieur du capot reste dans le noir sous tous les angles, comme sur les photos
  const f = 0.034, x = w / 2 + 0.004, y = h / 2 + 0.004, F = M('noirFond');
  return grp(new THREE.Mesh(g, M(m)), S.box(2 * x, 2 * y, 0.001, F, { pos: [0, 0, -f] }), ...[-1, 1].flatMap((s) => [S.box(0.001, 2 * y, f - 0.004, F, { pos: [s * x, 0, -f / 2 - 0.002] }), S.box(2 * x, 0.001, f - 0.004, F, { pos: [0, s * y, -f / 2 - 0.002] })]));
}
/** Barreaux d'une découpe en fentes horizontales décalées (plan XY) : polys = contours de la découpe. */
export function fentes(polys, { pasY = 0.0135, plein = 0.0055, pasX = 0.036, ame = 0.007, m = 'rouge', e = 0.003 } = {}) {
  const pos = [], nor = [];
  const rectF = (x0, y0, x1, y1) => {
    const q = (a, b, c, d, n) => { for (const p of [a, b, c, a, c, d]) { pos.push(...p); nor.push(...n); } };
    q([x0, y0, 0], [x1, y0, 0], [x1, y1, 0], [x0, y1, 0], [0, 0, 1]);
    q([x0, y1, 0], [x1, y1, 0], [x1, y1, -e], [x0, y1, -e], [0, 1, 0]);
    q([x0, y0, -e], [x1, y0, -e], [x1, y0, 0], [x0, y0, 0], [0, -1, 0]);
  };
  for (const P of polys) {
    const ys = P.map((p) => p[1]), lo = Math.min(...ys), hi = Math.max(...ys), n = Math.round((hi - lo) / pasY);
    const pas = (hi - lo) / n;
    const coupe = (y) => { const xs = []; P.forEach((p, i) => { const b = P[(i + 1) % P.length]; if ((p[1] <= y) !== (b[1] <= y)) xs.push(p[0] + ((y - p[1]) / (b[1] - p[1])) * (b[0] - p[0])); }); return xs.sort((a, b) => a - b); };
    for (let j = 0; j < n; j++) {
      const y = lo + pas * (j + 0.5);
      if (j) { const xs = coupe(lo + pas * j); for (let k = 0; k + 1 < xs.length; k += 2) rectF(xs[k], lo + pas * j - plein / 2, xs[k + 1], lo + pas * j + plein / 2); }
      const xs = coupe(y);
      for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] / pasX) * pasX + (j % 2 ? pasX / 2 : 0); x < xs[k + 1]; x += pasX) if (x > xs[k]) rectF(x - ame / 2, y - (pas - plein) / 2, x + ame / 2, y + (pas - plein) / 2);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.userData.edgeAngle = 180;
  return new THREE.Mesh(g, M(m));
}
/** Caillebotis (plan XZ, dessus à y = 0) : barres porteuses dentelées selon X, barreaux ronds selon Z. */
export function caillebotis(lx, lz, { pas = 0.03, pasT = 0.1, h = 0.025, e = 0.005, m = 'noirChassis', selon = 'z' } = {}) {
  const L = selon === 'z' ? lz : lx, W = selon === 'z' ? lx : lz;
  const geos = [], n = Math.round(W / pas), nt = Math.round(L / pasT);
  const g = new THREE.Group();
  for (let i = 0; i <= n; i++) geos.push(new THREE.BoxGeometry(L, h, e).translate(0, -h / 2, -W / 2 + (W * i) / n));
  for (let i = 0; i <= nt; i++) geos.push(new THREE.BoxGeometry(0.007, 0.007, W).translate(-L / 2 + 0.004 + ((L - 0.008) * i) / nt, -0.004, 0));
  const me = new THREE.Mesh(mergeGeometries(geos.map((x) => x.toNonIndexed())), M(m));
  if (selon === 'z') me.rotation.y = Math.PI / 2;
  g.add(me);
  return g;
}

// ------------------------------------------------------------------ marquages
/** Panneau imprimé (plan XY, face +Z) : dessin dans un canevas ; sans navigateur (contrôle Node), panneau uni. */
export function deco(w, h, dessin, { fond = null, ppm = 1600, r = 0 } = {}) {
  const p = { metalness: 0, roughness: 0.55 };
  if (typeof document !== 'undefined') {
    const c = document.createElement('canvas');
    const k = Math.min(1, 1024 / (Math.max(w, h) * ppm));
    c.width = Math.max(8, Math.round(w * ppm * k)); c.height = Math.max(8, Math.round(h * ppm * k));
    const g = c.getContext('2d');
    if (fond) { g.fillStyle = fond; g.fillRect(0, 0, c.width, c.height); }
    g.save(); g.scale(c.width / w / 1000, c.height / h / 1000); // unités : millimètres, origine en haut à gauche
    dessin(g, w * 1000, h * 1000);
    g.restore();
    p.map = new THREE.CanvasTexture(c);
    p.map.colorSpace = THREE.SRGBColorSpace; p.map.anisotropy = 8;
    if (!fond) { p.transparent = true; p.depthWrite = false; }
  } else p.color = fond || 0xffffff;
  const m = new THREE.MeshStandardMaterial(p);
  m.polygonOffset = true; m.polygonOffsetFactor = -1; m.polygonOffsetUnits = -2;
  const geo = r ? new THREE.ShapeGeometry(new THREE.Shape(rect(-w / 2, -h / 2, w / 2, h / 2, r).map(([x, y]) => new THREE.Vector2(x, y)))) : new THREE.PlaneGeometry(w, h);
  if (r) { const a = geo.attributes.position, u = geo.attributes.uv; for (let i = 0; i < a.count; i++) u.setXY(i, a.getX(i) / w + 0.5, a.getY(i) / h + 0.5); }
  return new THREE.Mesh(geo, m);
}
/** Texte peint, usé par petites écailles comme sur la machine. */
export function texte(w, h, t, { couleur = '#e9e7e0', police = '900 {h}px "Arial Black", Arial, sans-serif', etire = 1 } = {}) {
  return deco(w, h, (g, W, H) => {
    g.fillStyle = couleur; g.textBaseline = 'middle'; g.textAlign = 'center';
    g.font = police.replace('{h}', String(H * 0.98 * etire));
    const l = g.measureText(t).width;
    g.save(); g.translate(W / 2, H * 0.53); g.scale(W / l, 1); g.fillText(t, 0, 0); g.restore();
    g.globalCompositeOperation = 'destination-out';
    let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 46; i++) { g.globalAlpha = 0.5 + rnd() * 0.5; g.beginPath(); g.ellipse(rnd() * W, rnd() * H, H * 0.03 * rnd(), H * 0.012 + H * 0.02 * rnd(), rnd() * 3, 0, 7); g.fill(); }
  });
}
/** Lettres en relief découpées dans la tôle (contours simples, plan XY, bas à gauche à l'origine, hauteur 1). */
export const LETTRES = {
  M: { l: 1.1, c: [[0, 0], [0.3, 0], [0.3, 0.52], [0.55, 0.12], [0.8, 0.52], [0.8, 0], [1.1, 0], [1.1, 1], [0.82, 1], [0.55, 0.56], [0.28, 1], [0, 1]] },
  R: { l: 0.92, c: [[0, 0], [0.3, 0], [0.3, 0.34], [0.42, 0.34], [0.6, 0], [0.92, 0], [0.7, 0.4], [0.86, 0.52], [0.88, 0.8], [0.72, 0.98], [0.6, 1], [0, 1]], t: [[0.3, 0.55], [0.52, 0.55], [0.58, 0.62], [0.58, 0.72], [0.52, 0.78], [0.3, 0.78]] },
  I: { l: 0.32, c: [[0, 0], [0.3, 0], [0.3, 1], [0, 1]] },
};
