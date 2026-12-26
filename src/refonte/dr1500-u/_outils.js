// Outils de tracé propres au modèle DR1500-U : tôles découpées dans les trois plans, coins arrondis, fusion par
// matière, tubes carrés, boyaux posés. Unités : mètres ; PO convertit les pouces des dessins.
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import * as S0 from '../../viewer/shapes.js';
import { mat, withFinish } from '../../viewer/materials.js';

export const PO = 0.0254;
/** Bibliothèque du site ; lathe() remet d'abord le profil dans le bon sens (matière vers l'axe, faces vers l'extérieur). */
export const S = {
  ...S0,
  lathe(profil, material, opts) {
    let a = 0;
    profil.forEach(([r, y], i) => { const [r2, y2] = profil[(i + 1) % profil.length]; a += r * y2 - r2 * y; });
    return S0.lathe(a < 0 ? [...profil].reverse() : profil, material, opts);
  },
};
export { THREE };
const { at, group } = S;

// ------------------------------------------------------------------ matières
const faire = (nom, d, fin) => {
  const M = d.clearcoat != null ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
  const m = withFinish(new M(d), fin);
  m.name = nom;
  return m;
};
/** Matières propres à la machine (les autres viennent de la palette du site). */
export const MAT = {
  // Visserie zinguée jaune (« Grade 8 Yellow Zinc » des listes).
  zincJaune: faire('dr-zinc-jaune', { color: 0xb99a55, metalness: 1, roughness: 0.42 }, 'machined'),
  // Ressorts verts des coupes 055A et 055B.
  ressort: faire('dr-ressort', { color: 0x2f9a58, metalness: 0, roughness: 0.45, clearcoat: 0.4, clearcoatRoughness: 0.3 }, 'paintSatin'),
  bronze: faire('dr-bronze', { color: 0xb07a3a, metalness: 1, roughness: 0.42 }, 'machined'),
  teflon: faire('dr-teflon', { color: 0xe4e2da, metalness: 0, roughness: 0.6 }, 'plastic'),
  // Carter usiné peu brillant (mandrin, serre-tiges).
  acierDoux: faire('dr-acier-doux', { color: 0x9b9da0, metalness: 1, roughness: 0.46 }, 'machined'),
  fonteGrise: faire('dr-fonte-grise', { color: 0x6f7377, metalness: 0.35, roughness: 0.66 }, 'cast'),
  caillebotis: faire('dr-perfore', { color: 0x1c1d1f, metalness: 0.4, roughness: 0.7 }, 'cast'),
  noirMat: faire('dr-noir-mat', { color: 0x17181a, metalness: 0, roughness: 0.75 }, 'plastic'),
  consoleGris: faire('dr-console-gris', { color: 0x9da1a2, metalness: 0, roughness: 0.62, clearcoat: 0.15, clearcoatRoughness: 0.5 }, 'paintSatin'),
  ecran: faire('dr-ecran', { color: 0x2a3140, metalness: 0, roughness: 0.18, clearcoat: 0.8, clearcoatRoughness: 0.08 }, 'plastic'),
  orange: faire('dr-orange', { color: 0xd9601c, metalness: 0, roughness: 0.5 }, 'plastic'),
  vertLed: faire('dr-led', { color: 0x3fbf62, emissive: 0x1a8a38, emissiveIntensity: 0.4, metalness: 0, roughness: 0.35 }, 'plastic'),
  // Caoutchouc des boyaux : noir gras, noir plus sec, gris de poussière. Trois teintes voisines, comme une nappe réelle.
  boyauGras: faire('dr-boyau-gras', { color: 0x1d1d1e, metalness: 0, roughness: 0.5, clearcoat: 0.12, clearcoatRoughness: 0.6 }, 'rubber'),
  boyauSec: faire('dr-boyau-sec', { color: 0x2b2a29, metalness: 0, roughness: 0.78, clearcoat: 0.12, clearcoatRoughness: 0.6 }, 'rubber'),
  boyauGris: faire('dr-boyau-gris', { color: 0x383532, metalness: 0, roughness: 0.86, clearcoat: 0.12, clearcoatRoughness: 0.6 }, 'rubber'),
  // Cordons de soudure peints : même rouge, matière à part pour que les écailles se lisent (finition : matieres.js).
  cordon: Object.assign(mat('red').clone(), { name: 'red' }),
  // Plaque des passe-cloisons du groupe : rapportée, peinte avec les panneaux et non avec le châssis.
  plaqueGroupe: Object.assign(mat('red').clone(), { name: 'red' }),
  // Vue d'ensemble seulement (option fin) : tôle perforée des grilles, porte grise du coffret électrique, sangles de la botte.
  grille: faire('dr-grille', { color: 0x6a6d6f, metalness: 0, roughness: 0.55, clearcoat: 0.2, clearcoatRoughness: 0.4 }, 'paintSatin'),
  coffret: faire('dr-coffret', { color: 0x7d8387, metalness: 0, roughness: 0.52, clearcoat: 0.3, clearcoatRoughness: 0.35 }, 'paintSatin'),
  sangle: faire('dr-sangle', { color: 0x9b968a, metalness: 0, roughness: 0.8 }, 'plastic'),
  encre: faire('dr-encre', { color: 0x202124, metalness: 0, roughness: 0.6 }, 'plastic'),
};

withFinish(MAT.cordon, 'paint', { fine: 0.05 }); MAT.cordon.userData.cordon = true;
withFinish(MAT.plaqueGroupe, 'paint'); MAT.plaqueGroupe.userData.zone = 'groupe';

// ------------------------------------------------------------------ profils plans
/** Polygone aux coins arrondis : points [x, y] ou [x, y, r] (rayon propre au coin). */
export function arrondi(points, r = 0, n = 5) {
  const out = [];
  const N = points.length;
  for (let i = 0; i < N; i++) {
    const p = points[i], a = points[(i + N - 1) % N], b = points[(i + 1) % N];
    const rr = p[2] ?? r;
    if (!rr) { out.push([p[0], p[1]]); continue; }
    const ua = [a[0] - p[0], a[1] - p[1]], ub = [b[0] - p[0], b[1] - p[1]];
    const la = Math.hypot(...ua), lb = Math.hypot(...ub);
    ua[0] /= la; ua[1] /= la; ub[0] /= lb; ub[1] /= lb;
    const ang = Math.acos(Math.max(-1, Math.min(1, ua[0] * ub[0] + ua[1] * ub[1])));
    if (ang > 3.1) { out.push([p[0], p[1]]); continue; }
    const t = Math.min(rr / Math.tan(ang / 2), la * 0.49, lb * 0.49);
    const re = t * Math.tan(ang / 2);
    const bis = [ua[0] + ub[0], ua[1] + ub[1]], lbis = Math.hypot(...bis);
    const d = re / Math.sin(ang / 2);
    const c = [p[0] + (bis[0] / lbis) * d, p[1] + (bis[1] / lbis) * d];
    let a0 = Math.atan2(p[1] + ua[1] * t - c[1], p[0] + ua[0] * t - c[0]);
    let a1 = Math.atan2(p[1] + ub[1] * t - c[1], p[0] + ub[0] * t - c[0]);
    let da = a1 - a0;
    while (da > Math.PI) da -= 2 * Math.PI;
    while (da < -Math.PI) da += 2 * Math.PI;
    for (let k = 0; k <= n; k++) { const q = a0 + (da * k) / n; out.push([c[0] + Math.cos(q) * re, c[1] + Math.sin(q) * re]); }
  }
  return out;
}
/** Contour rentré de d (négatif : élargi) : bord voisin parallèle, pour un jeu, un ourlet ou un joint de largeur égale. */
export function retrait(pts, d) {
  const p = pts.filter((q, i) => { const a = pts[(i + pts.length - 1) % pts.length]; return Math.hypot(q[0] - a[0], q[1] - a[1]) > 1e-5; }), n = p.length;
  let aire = 0; p.forEach((q, i) => { const b = p[(i + 1) % n]; aire += q[0] * b[1] - b[0] * q[1]; });
  const s = Math.sign(aire) * d;
  return p.map((q, i) => {
    const a = p[(i + n - 1) % n], b = p[(i + 1) % n], la = Math.hypot(q[0] - a[0], q[1] - a[1]), lb = Math.hypot(b[0] - q[0], b[1] - q[1]);
    const u = [-(q[1] - a[1]) / la, (q[0] - a[0]) / la], v = [-(b[1] - q[1]) / lb, (b[0] - q[0]) / lb], k = s / Math.max(0.3, 1 + u[0] * v[0] + u[1] * v[1]);
    return [q[0] + (u[0] + v[0]) * k, q[1] + (u[1] + v[1]) * k];
  });
}
export const rect = (x0, y0, x1, y1, r = 0, n = 4) => arrondi([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r, n);
export const cercle = (x, y, r, n = 24, a0 = 0) => Array.from({ length: n }, (_, i) => [x + Math.cos(a0 + (i / n) * 2 * Math.PI) * r, y + Math.sin(a0 + (i / n) * 2 * Math.PI) * r]);
/** Trou oblong de p à q, demi-largeur r. */
export function oblong(p, q, r, n = 8) {
  const a = Math.atan2(q[1] - p[1], q[0] - p[0]);
  const out = [];
  for (let k = 0; k <= n; k++) { const t = a - Math.PI / 2 + (k / n) * Math.PI; out.push([q[0] + Math.cos(t) * r, q[1] + Math.sin(t) * r]); }
  for (let k = 0; k <= n; k++) { const t = a + Math.PI / 2 + (k / n) * Math.PI; out.push([p[0] + Math.cos(t) * r, p[1] + Math.sin(t) * r]); }
  return out;
}

/**
 * Tôle découpée d'épaisseur t. plan 'xy' (normale Z), 'zy' (normale X, points [z, y]) ou 'xz' (normale Y, points
 * [x, z]) ; c = position du milieu de l'épaisseur le long de la normale. Trous [u, v, r] ou polygones.
 */
export function tole(points, t, material, { plan = 'xy', c = 0, holes = [], bevel = 0 } = {}) {
  const m = S.extrude(points, t, material, { holes, bevel });
  if (plan === 'xy') m.position.z = c;
  else if (plan === 'zy') { m.rotation.y = -Math.PI / 2; m.position.x = c; }
  else { m.rotation.x = Math.PI / 2; m.position.y = c; }
  return m;
}
/** Pavé donné par ses bornes. */
export function pave(x0, x1, y0, y1, z0, z1, material, r = 0) {
  return S.box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), material, { r, pos: [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2] });
}

/** Tube carré ou rectangulaire (coins arrondis du profilé, creux aux bouts) d'un point à l'autre, selon un axe. */
export function tubeCarre(a, b, w, h, material, { e = 0.0048 } = {}) {
  const A = new THREE.Vector3(...a), B = new THREE.Vector3(...b), L = A.distanceTo(B);
  const m = S.extrude(rect(-w / 2, -h / 2, w / 2, h / 2, Math.min(w, h) * 0.16, 3), L, material, { holes: [rect(-w / 2 + e, -h / 2 + e, w / 2 - e, h / 2 - e, Math.min(w, h) * 0.08, 2)] });
  const d = B.clone().sub(A).normalize();
  const haut = Math.abs(d.y) > 0.98 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0);
  const x = new THREE.Vector3().crossVectors(haut, d).normalize();
  const y = new THREE.Vector3().crossVectors(d, x);
  m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, d));
  m.position.copy(A).add(B).multiplyScalar(0.5);
  return m;
}

/** Tôle pliée : ligne moyenne [[x, y], …] dans le plan XY, épaisseur t, longueur L selon Z ; plis arrondis. */
export function pliage(ligne, t, L, material, { r = 0.008, axis = 'z', c = 0 } = {}) {
  const p = arrondiOuvert(ligne, r);
  const g = [], d = [];
  for (let i = 0; i < p.length; i++) {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l];
    g.push([p[i][0] + n[0] * t / 2, p[i][1] + n[1] * t / 2]);
    d.push([p[i][0] - n[0] * t / 2, p[i][1] - n[1] * t / 2]);
  }
  return tole([...g, ...d.reverse()], L, material, { plan: axis === 'z' ? 'xy' : axis === 'x' ? 'zy' : 'xz', c });
}
function arrondiOuvert(pts, r) {
  if (pts.length < 3) return pts;
  const boucle = arrondi([...pts], r, 6);
  // Premier et dernier points gardés vifs : on refait les bouts à la main.
  const out = [pts[0]];
  const milieu = arrondi(pts.map((p, i) => (i === 0 || i === pts.length - 1 ? [p[0], p[1], 0] : p)), r, 6);
  void boucle;
  out.push(...milieu.slice(1));
  return out;
}

// ------------------------------------------------------------------ assemblage de maillages
/** Fusionne tout ce qui a la même matière : un seul maillage par matière (moins d'appels de dessin). */
export function fusion(...objets) {
  const g = group(...objets);
  g.updateMatrixWorld(true);
  const par = new Map();
  let creux = false;
  g.traverse((o) => {
    if (o.userData.hasInterior) creux = true;
    if (!o.isMesh || o.isInstancedMesh) return;
    let q = o.geometry.clone().applyMatrix4(o.matrixWorld);
    if (o.matrixWorld.determinant() < 0) retourner(q);
    if (q.index) q = q.toNonIndexed();
    for (const k of Object.keys(q.attributes)) if (!['position', 'normal', 'uv'].includes(k)) q.deleteAttribute(k);
    if (!q.attributes.uv) q.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(q.attributes.position.count * 2), 2));
    if (!par.has(o.material)) par.set(o.material, []);
    par.get(o.material).push(q);
  });
  const out = new THREE.Group();
  for (const [m, list] of par) out.add(new THREE.Mesh(list.length > 1 ? mergeGeometries(list, false) : list[0], m));
  if (creux) out.userData.hasInterior = true;
  return out;
}
function retourner(g) {
  const swap = (a, i, j, n) => { for (let k = 0; k < n; k++) { const t = a[i * n + k]; a[i * n + k] = a[j * n + k]; a[j * n + k] = t; } };
  if (g.index) { const a = g.index.array; for (let i = 0; i < a.length; i += 3) swap(a, i, i + 2, 1); return; }
  for (const [k, n] of [['position', 3], ['normal', 3], ['uv', 2]]) {
    const at0 = g.attributes[k];
    if (at0) for (let i = 0; i < at0.count; i += 3) swap(at0.array, i, i + 2, n);
  }
}
/**
 * Jonc souple plein (joint de rive, bout de câble) : tube aux deux bouts fermés en calotte. Un joint n'est pas un boyau :
 * il n'a ni raccord ni bout ouvert.
 */
export function jonc(points, r, material, { radial = 12, pas = 1.5 } = {}) {
  const c = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const n = Math.max(6, Math.min(160, Math.round(c.getLength() / (r * pas)))), f = c.computeFrenetFrames(n, false), P = [], N = [], I = [], v = new THREE.Vector3();
  let k = 0;
  const anneau = (C, i, q, s) => {
    const T = f.tangents[i];
    for (let j = 0; j <= radial; j++) {
      const a = (j / radial) * 2 * Math.PI;
      v.copy(f.normals[i]).multiplyScalar(-Math.cos(a) * Math.cos(q)).addScaledVector(f.binormals[i], Math.sin(a) * Math.cos(q)).addScaledVector(T, s * Math.sin(q));
      N.push(v.x, v.y, v.z); P.push(C.x + v.x * r, C.y + v.y * r, C.z + v.z * r);
    }
    k++;
  };
  for (const q of [90, 60, 30]) anneau(c.getPointAt(0), 0, (q * Math.PI) / 180, -1);
  for (let i = 0; i <= n; i++) anneau(c.getPointAt(i / n), i, 0, 1);
  for (const q of [30, 60, 90]) anneau(c.getPointAt(1), n, (q * Math.PI) / 180, 1);
  const m = radial + 1;
  for (let j = 1; j < k; j++) for (let i = 1; i <= radial; i++) { const a = m * (j - 1) + i - 1, b = m * j + i - 1; I.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2)); g.setIndex(I);
  g.userData.edgeAngle = 70;
  const o = new THREE.Mesh(g, typeof material === 'string' ? mat(material) : material);
  o.userData.noEdges = true;
  return o;
}
/**
 * Arrière d'une traversée de cloison : contre-écrou serré sur la face intérieure et bout mâle fileté. Origine au centre
 * de la face EXTÉRIEURE de la plaque, dont la normale est `d` ; le raccord du boyau (bibliothèque commune) se pose devant.
 */
export function traversee(r, ep, d) {
  const g = fusion(
    S.cyl(0.84 * r, ep + 0.1 * r, 'zinc', { seg: 16, pos: [0, -ep / 2, 0] }),
    S.cyl(1.32 * r, 0.62 * r, 'zinc', { seg: 6, pos: [0, -ep - 0.31 * r, 0] }),
    S.lathe([[0, 0], [0.84 * r, 0], ...S.thread(0.84 * r, 0.06 * r, 1.1 * r, { maxTurns: 4 }), [0.72 * r, 1.12 * r], [0.55 * r, 1.42 * r], [0.42 * r, 1.42 * r], [0.42 * r, 0.7 * r], [0, 0.7 * r]].map(([a, y]) => [a, -ep - 0.55 * r - y]), 'zinc', { seg: 16 }),
  );
  g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...d).normalize());
  return group(g);
}
/** Copie symétrique par rapport au plan z = 0 (géométrie retournée proprement). */
export function miroirZ(obj) {
  const g = new THREE.Group();
  g.add(obj);
  g.scale.z = -1;
  return fusion(g);
}
/** Copie d'un objet : mêmes géométries et matières. */
export const copie = (o, pos, rot) => at(o.clone(), pos, rot);

export const cylE = (a, b, r, material, seg = 24) => S.rod(a, b, r, material, seg);

/** Vis à tête creuse (six pans creux) : tête cylindrique moletée suggérée, creux sombre. Tête vers +Y, portée à 0. */
export function visCreuse(d, L, material = 'blackOxide') {
  const h = d, r = d * 0.75, c = d * 0.08;
  return fusion(
    S.lathe([[0, -L], [d * 0.42, -L], [d / 2, -L + d * 0.1], [d / 2, 0], [r, 0], [r, h - c], [r - c, h], [d * 0.45, h], [d * 0.45, h * 0.45], [0, h * 0.45]], material, { seg: 18 }),
  );
}
/** Vis sans tête (cuvette). */
export function visPression(d, L, material = 'blackOxide', carre = false) {
  const g = [S.lathe([[0, -L], [d * 0.3, -L], ...S.thread(d / 2, -L + d * 0.12, 0, { pitch: d * 0.15, maxTurns: 6 }), [d * 0.28, 0], [d * 0.28, -d * 0.4], [0, -d * 0.4]], material, { seg: 12 })];
  if (carre) g.push(S.box(d * 0.8, d * 0.7, d * 0.8, material, { pos: [0, d * 0.35, 0] }));
  return fusion(...g);
}
/** Écrou à embase ou à frein nylon. Portée à y = 0, vers +Y. */
export function ecrou(d, { material = 'zinc', nylon = false, embase = false } = {}) {
  const h = d * 0.87, g = [at(S.nut(d * 1.5, h, material), [0, h / 2 + (embase ? d * 0.12 : 0), 0])];
  if (embase) g.push(S.ring(d * 1.05, d * 0.5, d * 0.16, material, { pos: [0, d * 0.08, 0], seg: 20 }));
  if (nylon) g.push(S.ring(d * 0.66, d * 0.45, d * 0.2, material, { pos: [0, h + d * 0.08, 0], seg: 18 }));
  return fusion(...g);
}
/** Boulon à tête six pans d'après le dessin : portée à 0, tige vers −Y. */
export const boulon = (d, L, material = MAT.zincJaune) => fusion(S.bolt(d, L, material));

/** Raccord JIC coudé à 90° : queue NPT vers −Y, sortie vers +X. */
export function coude(d, material = 'zinc') {
  const r = d / 2;
  return fusion(
    S.lathe([[0, -d * 1.5], ...S.thread(r * 0.82, -d * 1.5, -d * 0.55, { r1: r * 0.95, maxTurns: 6 }), [r * 0.8, -d * 0.55], [0, -d * 0.55]], material, { seg: 14 }),
    at(S.cyl(r * 1.15, d * 0.4, material, { seg: 6 }), [0, -d * 0.35, 0]),
    S.box(d * 1.12, d * 1.12, d * 1.12, material, { r: d * 0.2, pos: [0, d * 0.25, 0] }),
    at(S.lathe([[0, d * 0.5], [r * 0.85, d * 0.5], ...S.thread(r, d * 0.7, d * 1.35, { maxTurns: 5, chamferBottom: false }), [r * 0.65, d * 1.6], [0, d * 1.6]], material, { axis: 'x', seg: 14 }), [0, d * 0.25, 0]),
  );
}

/** Courbe de boyau posé : points de passage, distances serrées ; renvoie le maillage avec ses embouts. */
export function boyau(points, r, opts) { return S.hose(points, r, opts); }

/** Maille de chaîne à rouleaux le long d'un trajet fermé [[x, y], …] (plan XY), n mailles, rangs selon Z. */
export function chaine(trajet, pas, { rangs = 1, ecart = pas * 1.15, material = 'darkSteel', rouleau = 'steel', seg = 10 } = {}) {
  // Trajet rééchantillonné au pas.
  const P = [...trajet, trajet[0]];
  const cum = [0];
  for (let i = 1; i < P.length; i++) cum.push(cum[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
  const L = cum.at(-1), n = Math.round(L / pas);
  const pt = (s) => { s = ((s % L) + L) % L; let i = 1; while (cum[i] < s) i++; const k = (s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1); return [P[i - 1][0] + (P[i][0] - P[i - 1][0]) * k, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * k]; };
  const Q = Array.from({ length: n }, (_, i) => pt((i * L) / n));
  const lw = pas * 0.42, tp = pas * 0.1, wi = pas * 0.6;
  const larg = (rangs - 1) * ecart;
  const plaq = S.extrude(oblong([0, 0], [L / n, 0], lw, 5), tp, material).geometry;
  const roul = new THREE.CylinderGeometry(pas * 0.31, pas * 0.31, wi, seg).rotateX(Math.PI / 2);
  const axe = new THREE.CylinderGeometry(pas * 0.155, pas * 0.155, larg + wi + tp * 5, 8).rotateX(Math.PI / 2);
  const mP = [], mR = [], mA = [];
  const m4 = new THREE.Matrix4();
  for (let i = 0; i < n; i++) {
    const a = Q[i], b = Q[(i + 1) % n], ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
    const R = new THREE.Matrix4().makeRotationZ(ang);
    mA.push(m4.clone().makeTranslation(a[0], a[1], 0));
    for (let k = 0; k < rangs; k++) {
      const z = -larg / 2 + k * ecart, o = wi / 2 + (i % 2 ? tp * 1.7 : tp * 0.6);
      for (const s of [-1, 1]) mP.push(new THREE.Matrix4().makeTranslation(a[0], a[1], z + s * o).multiply(R));
      mR.push(m4.clone().makeTranslation(a[0], a[1], z));
    }
  }
  return group(instances(plaq, material, mP), instances(roul, rouleau, mR), instances(axe, rouleau, mA));
}
/** Pièces répétées en un seul maillage instancié. */
export function instances(geometry, material, matrices) {
  const m = new THREE.InstancedMesh(geometry, mat(material), matrices.length);
  matrices.forEach((x, i) => m.setMatrixAt(i, x));
  m.instanceMatrix.needsUpdate = true;
  return m;
}
export const pose = (x, y, z, rx = 0, ry = 0, rz = 0, s = 1) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), new THREE.Vector3(s, s, s));

/** Trajet d'une chaîne autour de deux pignons (cercles primitifs) : liste fermée de points [x, y]. */
export function autour(c1, r1, c2, r2, n = 40) {
  const dx = c2[0] - c1[0], dy = c2[1] - c1[1], d = Math.hypot(dx, dy), th = Math.atan2(dy, dx), b = Math.acos((r1 - r2) / d);
  const out = [];
  for (let i = 0; i <= n; i++) { const a = th + b + (i / n) * (2 * Math.PI - 2 * b); out.push([c1[0] + Math.cos(a) * r1, c1[1] + Math.sin(a) * r1]); }
  for (let i = 0; i <= n; i++) { const a = th - b + (i / n) * 2 * b; out.push([c2[0] + Math.cos(a) * r2, c2[1] + Math.sin(a) * r2]); }
  return out;
}

/** Pignon à chaîne : dents arrondies entre les rouleaux, plan XY, épaisseur selon Z. */
export function pignon(n, pas, t, material, { trou = 0, holes = [] } = {}) {
  const R = pas / 2 / Math.sin(Math.PI / n), rr = pas * 0.33, pts = [];
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI, h = Math.PI / n;
    for (const [da, r] of [[-0.42, R - rr * 0.35], [-0.2, R - rr * 0.92], [0, R - rr], [0.2, R - rr * 0.92], [0.42, R - rr * 0.35], [0.8, R + pas * 0.24], [1.2, R + pas * 0.24]]) pts.push([Math.cos(a + da * h * 1.0) * r, Math.sin(a + da * h) * r]);
  }
  return S.extrude(pts, t, material, { holes: [...(trou ? [[0, 0, trou]] : []), ...holes] });
}

/** Lettres découpées ou en relief : traits de largeur e dans une case w × h, plan XY, origine en bas à gauche. */
const TRAITS = {
  D: [[[0, 0], [0, 1]], [[0, 1], [0.7, 1], [1, 0.75], [1, 0.25], [0.7, 0], [0, 0]]],
  R: [[[0, 0], [0, 1]], [[0, 1], [0.85, 1], [1, 0.85], [1, 0.62], [0.85, 0.48], [0, 0.48]], [[0.5, 0.48], [1, 0]]],
  F: [[[0, 0], [0, 1], [1, 1]], [[0, 0.52], [0.8, 0.52]]],
  A: [[[0, 0], [0, 0.75], [0.3, 1], [0.7, 1], [1, 0.75], [1, 0]], [[0, 0.42], [1, 0.42]]],
  B: [[[0, 0], [0, 1]], [[0, 1], [0.8, 1], [0.95, 0.85], [0.95, 0.65], [0.8, 0.52], [0, 0.52]], [[0.8, 0.52], [1, 0.38], [1, 0.15], [0.85, 0], [0, 0]]],
  X: [[[0, 0], [1, 1]], [[0, 1], [1, 0]]],
  H: [[[0, 0], [0, 1]], [[1, 0], [1, 1]], [[0, 0.5], [1, 0.5]]],
  M: [[[0, 0], [0, 1], [0.5, 0.4], [1, 1], [1, 0]]],
  I: [[[0.5, 0], [0.5, 1]]],
  1: [[[0.2, 0.8], [0.55, 1], [0.55, 0]]],
  5: [[[1, 1], [0.05, 1], [0, 0.55], [0.75, 0.58], [1, 0.42], [1, 0.15], [0.75, 0], [0, 0]]],
  0: [[[0.25, 0], [0.75, 0], [1, 0.25], [1, 0.75], [0.75, 1], [0.25, 1], [0, 0.75], [0, 0.25], [0.25, 0]]],
  U: [[[0, 1], [0, 0.25], [0.25, 0], [0.75, 0], [1, 0.25], [1, 1]]],
  '-': [[[0.1, 0.5], [0.9, 0.5]]],
};
export function lettres(texte, h, { w = h * 0.62, e = h * 0.17, t = 0.002, material = 'black', jeu = h * 0.3 } = {}) {
  const g = [];
  let x = 0;
  for (const c of texte) {
    for (const tr of TRAITS[c] || []) for (let i = 1; i < tr.length; i++) {
      const a = [x + tr[i - 1][0] * w, tr[i - 1][1] * h], b = [x + tr[i][0] * w, tr[i][1] * h];
      g.push(S.extrude(oblong(a, b, e / 2, 3), t * (1 + i * 0.01), material));
    }
    x += w + jeu;
  }
  const o = fusion(...g);
  o.children.forEach((m) => m.geometry.translate(-(x - jeu) / 2, -h / 2, 0));
  return o;
}

/** Volume tendu entre des sections de même nombre de points [x, y, z] (faces planes, bouts fermés). */
export function loft(sections, material, { lisse = 0.35 } = {}) {
  const pos = [], n = sections[0].length;
  const tri = (a, b, c) => pos.push(...a, ...b, ...c);
  for (let s = 0; s < sections.length - 1; s++) for (let i = 0; i < n; i++) {
    const j = (i + 1) % n, A = sections[s], B = sections[s + 1];
    tri(A[i], A[j], B[j]); tri(A[i], B[j], B[i]);
  }
  for (const [S0, inv] of [[sections[0], true], [sections.at(-1), false]]) {
    // Bout : triangulé dans son plan dominant (sections non convexes admises).
    const v = S0.map((p) => new THREE.Vector3(...p));
    const nor = new THREE.Vector3();
    for (let i = 0; i < n; i++) nor.add(new THREE.Vector3().crossVectors(v[i], v[(i + 1) % n]));
    const ax = [Math.abs(nor.x), Math.abs(nor.y), Math.abs(nor.z)], k = ax.indexOf(Math.max(...ax));
    const uv = v.map((p) => (k === 0 ? new THREE.Vector2(p.y, p.z) : k === 1 ? new THREE.Vector2(p.z, p.x) : new THREE.Vector2(p.x, p.y)));
    const direct = THREE.ShapeUtils.area(uv) > 0;
    for (const f of THREE.ShapeUtils.triangulateShape(uv, [])) {
      const [a, b, c] = f.map((q) => uv[q]);
      const w = ((b.x - a.x) * (c.y - a.y) - (c.x - a.x) * (b.y - a.y) > 0) === direct ? f : [f[0], f[2], f[1]];
      tri(...(inv ? [w[0], w[2], w[1]] : w).map((q) => S0[q]));
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  // Sens des faces : volume signé positif.
  let vol = 0;
  for (let i = 0; i < pos.length; i += 9) vol += pos[i] * (pos[i + 4] * pos[i + 8] - pos[i + 5] * pos[i + 7]) - pos[i + 1] * (pos[i + 3] * pos[i + 8] - pos[i + 5] * pos[i + 6]) + pos[i + 2] * (pos[i + 3] * pos[i + 7] - pos[i + 4] * pos[i + 6]);
  if (vol < 0) { const p = g.attributes.position.array; for (let i = 0; i < p.length; i += 9) for (let k = 0; k < 3; k++) { const t = p[i + 3 + k]; p[i + 3 + k] = p[i + 6 + k]; p[i + 6 + k] = t; } }
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  S.creaseNormals(g, lisse);
  return new THREE.Mesh(g, mat(material));
}
