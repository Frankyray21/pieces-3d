// Commun des petits assemblages en acier (porte, rack à outils, poubelle, grillage) : balayage d'un profil le long d'un
// tracé (tube vraiment creux, plat plié, fil), cordons de soudure à écailles, matières peintes ou galvanisées avec
// saleté dans les angles rentrants et au bas de la pièce. Tout est en pouces à l'entrée, en mètres à la sortie.
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { outil, preparer } from '../../models/patine-outils.js';

export const IN = 0.0254;
export const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
const NAV = typeof document !== 'undefined';

/** Bruit reproductible (0 à 1) d'un numéro. */
export const alea = (n) => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };

// ------------------------------------------------------------------ matières

/** Terre collée au bas de la pièce (attribut aHaut : hauteur au-dessus du sol, m), par-dessus la patine d'outil. */
function boueBas(m, { haut = 0.12, force = 0.7 } = {}) {
  let programme = m.onBeforeCompile, cle = m.customProgramCacheKey;
  const cloner = m.clone;
  const actif = () => m.userData.fin;
  const suite = function (sh, r) {
    programme.call(m, sh, r);
    if (!actif()) return;
    sh.uniforms.uBas = { value: new THREE.Vector2(haut, force) };
    sh.vertexShader = sh.vertexShader.replace('varying vec3 vSurfP;', 'varying vec3 vSurfP;\nattribute float aHaut;\nvarying float vHaut;')
      .replace('vSurfP = position;', 'vSurfP = position;\nvHaut = aHaut;');
    sh.fragmentShader = sh.fragmentShader.replace('// Pente 3D (repère pièce)', 'varying float vHaut;\nuniform vec2 uBas;\n// Pente 3D (repère pièce)')
      .replace('#include <metalnessmap_fragment>', `#include <metalnessmap_fragment>
{
  vec2 bQ = sW.x >= sW.y && sW.x >= sW.z ? sP.zy : ( sW.y >= sW.z ? sP.xz : sP.xy );
  float b1 = texture2D( uSurfTex, bQ * 3.1 + 0.27 ).b, b2 = texture2D( uSurfTex, bQ * vec2( 1.9, 2.3 ) + 0.61 ).b * 0.6 + 0.4 * texture2D( uSurfTex, bQ.yx * vec2( 7.3, 5.9 ) + 0.17 ).b, b3 = texture2D( uSurfTex, bQ * 71.0 + 0.4 ).a;
  float bH = vHaut / ( uBas.x * ( 0.45 + 1.1 * b1 ) );
  float bT = uBas.y * exp( - bH * 1.6 ) * clamp( 0.5 + 0.8 * ( b2 - 0.4 ) + 0.9 * ( b3 - 0.45 ), 0.0, 1.0 );
  // Éclaboussures séchées, rares, jusqu'à quatre fois plus haut.
  bT = max( bT, uBas.y * 0.75 * smoothstep( 0.7, 0.78, b2 * 0.6 + b3 * 0.4 ) * exp( - bH * 0.45 ) );
  diffuseColor.rgb = mix( diffuseColor.rgb, vec3( 0.215, 0.185, 0.15 ) * ( 0.75 + 0.5 * b3 ), bT );
  roughnessFactor = mix( roughnessFactor, 0.95, bT );
  metalnessFactor *= 1.0 - bT;
}`);
  };
  Object.defineProperty(m, 'onBeforeCompile', { configurable: true, get: () => suite, set: (f) => { programme = f; } });
  const cleSuite = () => `${cle.call(m)}${actif() ? '-bas' : ''}`;
  Object.defineProperty(m, 'customProgramCacheKey', { configurable: true, get: () => cleSuite, set: (f) => { cle = f; } });
  m.userData.bas = true;
  m.clone = () => boueBas(cloner.call(m), { haut, force });
  return m;
}

const faites = new Map();
/** Matière d'outil avec patine ; `bas` : { haut, force } pour la terre au pied. */
export function matiere(nom, base, params, fini, reglages, patine, bas = null) {
  let m = faites.get(nom);
  if (!m) { m = outil(nom, base, params, fini, reglages, patine); if (bas) boueBas(m, bas); faites.set(nom, m); }
  return m;
}

/** Prépare une pièce posée : distances aux arêtes (patine) et hauteur au-dessus du sol (terre au pied). */
export function appreter(obj, solY = 0) {
  preparer(obj);
  obj.updateMatrixWorld(true);
  const inv = new THREE.Matrix4(), M = new THREE.Matrix4(), v = new THREE.Vector3();
  inv.copy(obj.parent ? obj.parent.matrixWorld : new THREE.Matrix4()).invert();
  obj.traverse((o) => {
    if (!o.isMesh || !o.material.userData?.bas) return;
    let g = o.geometry;
    if (g.attributes.aHaut) { if (g.userData.appretee === o.uuid) return; g = o.geometry = g.clone(); }
    const p = g.attributes.position, h = new Float32Array(p.count);
    M.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < p.count; i++) h[i] = Math.max(0, v.fromBufferAttribute(p, i).applyMatrix4(M).y - solY);
    g.setAttribute('aHaut', new THREE.BufferAttribute(h, 1));
    g.userData.appretee = o.uuid;
  });
  return obj;
}

// ------------------------------------------------------------------ maillages

export const maille = (geo, mat, { angle = 0.6, sansContour = false } = {}) => {
  const g = S.creaseNormals(geo, angle);
  g.userData = { ...geo.userData };
  if (sansContour) g.userData.edgeAngle = 180;
  const m = new THREE.Mesh(g, mat);
  if (sansContour) m.userData.noEdges = true;
  return m;
};

/** Géométrie d'une liste de triangles (points Vector3). */
function depuis(tri) {
  const g = new THREE.BufferGeometry(), a = new Float32Array(tri.length * 3);
  tri.forEach((p, i) => p.toArray(a, i * 3));
  g.setAttribute('position', new THREE.BufferAttribute(a, 3));
  return g;
}

/** Rectangle a × b à coins ronds (rayon r, n pas par coin), sens direct, centré. */
export function rectRond(a, b, r, n = 4) {
  const out = [];
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]]) {
    if (r <= 0) { out.push([sx * a / 2, sy * b / 2]); continue; }
    for (let i = 0; i <= n; i++) { const t = (a0 + i / n) * Math.PI / 2; out.push([sx * (a / 2 - r) + r * Math.cos(t), sy * (b / 2 - r) + r * Math.sin(t)]); }
  }
  return out;
}
/** Cercle de rayon r en n pans, de même aire que le vrai cercle (les masses calculées restent justes). */
export function rondN(r, n = 10) {
  const k = Math.sqrt((2 * Math.PI) / (n * Math.sin((2 * Math.PI) / n)));
  return Array.from({ length: n }, (_, i) => [r * k * Math.cos((i / n) * 2 * Math.PI), r * k * Math.sin((i / n) * 2 * Math.PI)]);
}

/**
 * Balaye un profil fermé [a, b] (a selon n = B × direction, b selon B) le long d'un tracé plan de normale B, onglets
 * aux angles. creux : profil intérieur (tube). Points en pouces ; retourne une géométrie fermée.
 */
export function balayage(trace, profil, B, { ferme = false, creux = null } = {}) {
  const pts = trace.map(V), n = pts.length, b = V(B).normalize(), tri = [];
  const dir = (i) => pts[(i + 1) % n].clone().sub(pts[i]).normalize();
  const reperes = pts.map((p, i) => {
    const d1 = i < n - 1 || ferme ? dir(i) : dir(i - 1), d0 = i > 0 ? dir(i - 1) : ferme ? dir(n - 1) : d1;
    const n0 = b.clone().cross(d0), n1 = b.clone().cross(d1);
    return n0.clone().add(n1).multiplyScalar(1 / (1 + n0.dot(n1)));
  });
  const anneau = (prof) => pts.map((p, i) => prof.map(([u, v]) => p.clone().addScaledVector(reperes[i], u).addScaledVector(b, v).multiplyScalar(IN)));
  const cotes = (A, sens) => {
    const m = A[0].length;
    for (let i = 0; i < (ferme ? n : n - 1); i++) for (let j = 0; j < m; j++) {
      const p = A[i][j], q = A[i][(j + 1) % m], r = A[(i + 1) % n][(j + 1) % m], s = A[(i + 1) % n][j];
      if (sens > 0) tri.push(p, q, r, p, r, s); else tri.push(p, r, q, p, s, r);
    }
  };
  const ext = anneau(profil), int = creux && anneau(creux);
  cotes(ext, 1);
  if (int) cotes(int, -1);
  if (!ferme) {
    const f = THREE.ShapeUtils.triangulateShape(profil.map((p) => new THREE.Vector2(...p)), creux ? [creux.map((p) => new THREE.Vector2(...p))] : []);
    for (const [i, s] of [[0, 1], [n - 1, -1]]) {
      const l = int ? [...ext[i], ...int[i]] : ext[i];
      for (const [x, y, z] of f) { if (s > 0) tri.push(l[x], l[z], l[y]); else tri.push(l[x], l[y], l[z]); }
    }
  }
  return orienter(depuis(tri));
}

/** Volume signé (m³) d'une géométrie fermée non indexée. */
export function volume(g) {
  const p = g.attributes.position, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  let v = 0;
  for (let i = 0; i < p.count; i += 3) { a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2); v += a.dot(b.cross(c)) / 6; }
  return v;
}
function orienter(g) {
  if (volume(g) < 0) { const a = g.attributes.position.array; for (let i = 0; i < a.length; i += 9) for (let k = 0; k < 3; k++) [a[i + 3 + k], a[i + 6 + k]] = [a[i + 6 + k], a[i + 3 + k]]; }
  return g;
}

/** Arrondit les angles intérieurs d'une ligne brisée 2D ou 3D (rayon r, n pas). */
export function conger(pts, r, n = 6, ferme = false) {
  const P = pts.map((p) => V(p.length === 2 ? [...p, 0] : p)), out = [], m = P.length;
  P.forEach((p, i) => {
    if (!ferme && (i === 0 || i === m - 1)) { out.push(p); return; }
    const a = P[(i - 1 + m) % m].clone().sub(p), b = P[(i + 1) % m].clone().sub(p), la = a.length(), lb = b.length();
    a.normalize(); b.normalize();
    const dem = Math.acos(THREE.MathUtils.clamp(a.dot(b), -1, 1)) / 2, ri = Array.isArray(r) ? r[i] : r;
    if (!ri || dem > 1.57) { out.push(p); return; }
    const t = Math.min(ri / Math.tan(dem), la * 0.499, lb * 0.499), R = t * Math.tan(dem);
    const c = p.clone().add(a.clone().add(b).normalize().multiplyScalar(R / Math.sin(dem)));
    const u = p.clone().addScaledVector(a, t).sub(c), w = p.clone().addScaledVector(b, t).sub(c), ang = Math.PI - 2 * dem;
    for (let k = 0; k <= n; k++) { const f = (k / n) * ang; out.push(c.clone().addScaledVector(u, Math.sin(ang - f) / Math.sin(ang)).addScaledVector(w, Math.sin(f) / Math.sin(ang))); }
  });
  return pts[0].length === 2 ? out.map((p) => [p.x, p.y]) : out;
}

/** Tôle découpée dans le plan XY (pouces), de z0 à z1, arêtes cassées ; trous ronds ou polygones. arete : chanfrein imposé (po). */
export function tole(points, z0, z1, mat, trous = [], arete = 0) {
  const k = ([x, y]) => [x * IN, y * IN], e = Math.abs(z1 - z0) * IN, b = arete * IN;
  const holes = trous.map((h) => (Array.isArray(h[0]) ? h.map(k) : h.map((v) => v * IN)));
  if (!b) { const p = S.extrude(points.map(k), e, mat, { center: false, holes }); p.geometry.translate(0, 0, Math.min(z0, z1) * IN); return p; }
  const f = new THREE.Shape(points.map((p) => new THREE.Vector2(...k(p))));
  for (const h of holes) { const t = new THREE.Path(); if (Array.isArray(h[0])) t.setFromPoints(h.map((p) => new THREE.Vector2(...p))); else t.absarc(h[0], h[1], h[2], 0, 2 * Math.PI, true); f.holes.push(t); }
  const g = S.facesPlanes(new THREE.ExtrudeGeometry(f, { depth: e - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 1, curveSegments: 20 }));
  g.translate(0, 0, Math.min(z0, z1) * IN + b);
  return maille(g, mat, { angle: 0.5 });
}
export const rect = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** Bloc à arêtes adoucies entre deux coins (pouces). */
export function bloc(x0, x1, y0, y1, z0, z1, mat, r = 0.03) {
  const o = S.box((x1 - x0) * IN, (y1 - y0) * IN, (z1 - z0) * IN, mat, { r: r * IN });
  o.position.set((x0 + x1) / 2 * IN, (y0 + y1) / 2 * IN, (z0 + z1) / 2 * IN);
  return o;
}

let graine = 1;
/**
 * Cordon de soudure à la main. pts : tracé (po) ; u, v : directions (vecteur, ou fonction du point) des deux faces à
 * souder ; creux : hauteur du sillon entre deux vaguelettes (1 = lisse) ; jambe : côté du cordon (po). plat : soudure bout à bout, u = travers, v = dessus de la tôle. Vaguelettes peu
 * profondes, de pas et de largeur inégaux (pas : longueur moyenne d'une vaguelette, en jambes), départ épais, fin en cratère.
 */
export function cordon(pts, u, v, jambe, mat, { ferme = false, plat = false, bombe = plat ? 0.22 : 0.2, pas = 0.85, creux = 0.82, grain = null } = {}) {
  const P = pts.map(V), g0 = grain ?? graine++;
  if (ferme) P.push(P[0].clone());
  const L = [0];
  for (let i = 1; i < P.length; i++) L.push(L[i - 1] + P[i].distanceTo(P[i - 1]));
  const tot = L.at(-1), nE = Math.max(3, Math.round(tot / (jambe * pas))), st = 3, N = nE * st, m = 5, T = [], tri = [];
  // Bornes des vaguelettes : pas inégal (± 30 %), ramené à la longueur du tracé.
  const bornes = [0];
  for (let e = 0; e < nE; e++) bornes.push(bornes[e] + 0.7 + 0.6 * alea(g0 * 7.3 + e * 1.9));
  const kB = tot / bornes[nE];
  let k = 0;
  const lieu = (s) => {
    s = ferme ? ((s % tot) + tot) % tot : THREE.MathUtils.clamp(s, 0, tot);
    k = 0; while (k < P.length - 2 && L[k + 1] < s) k++;
    return P[k].clone().lerp(P[k + 1], (s - L[k]) / (L[k + 1] - L[k] || 1));
  };
  const dirDe = (f, p) => (typeof f === 'function' ? V(f(p)) : V(f)).normalize();
  const onde = (e) => 0.09 * Math.sin((e / nE) * 2 * Math.PI * (1 + Math.floor(alea(g0) * 3)) + g0) + 0.06 * Math.sin((e / nE) * 2 * Math.PI * (4 + Math.floor(alea(g0 + 5) * 4)) + 2 * g0);
  for (let i = 0; i <= N; i++) {
    const e = Math.floor(i / st), ph = (i % st) / st, s = i === N ? tot : (bornes[e] + ph * (bornes[e + 1] - bornes[e])) * kB, ec = e % nE;
    let j = jambe * (1 + onde(e + ph) + 0.07 * (alea(g0 * 17 + ec) - 0.5)) * (ph === 0 ? 0.975 : 1);
    let h = bombe * (ph === 0 ? creux : ph < 0.5 ? 1.08 : 1) * (0.9 + 0.2 * alea(g0 * 3 + ec * 5));
    if (!ferme) { const b = Math.min(i, N - i) / st; j *= Math.min(1, 0.55 + 0.45 * b); if (i > N - 2 * st) h *= 0.7; }
    const ligne = [];
    for (let q = 0; q < m; q++) {
      const t = q / (m - 1), arc = 4 * t * (1 - t), p = lieu(s + (arc - 0.6) * jambe * pas * 0.5), U = dirDe(u, p), W = dirDe(v, p);
      if (plat) p.addScaledVector(U, j * (t - 0.5)).addScaledVector(W, j * h * arc - 0.006);
      else p.addScaledVector(U, j * (1 - t) + (q === m - 1 ? -0.01 : 0)).addScaledVector(W, j * t + (q === 0 ? -0.01 : 0)).addScaledVector(U.clone().add(W), j * h * arc * 0.7);
      ligne.push(p.multiplyScalar(IN));
    }
    T.push(ligne);
  }
  const p0 = lieu(tot / 3), dehors = plat ? dirDe(v, p0) : dirDe(u, p0).add(dirDe(v, p0));
  const iT = Math.round(N / 3), e1 = T[iT + 1][2].clone().sub(T[iT][2]), e2 = T[iT][3].clone().sub(T[iT][2]);
  const inv = e1.cross(e2).dot(dehors) < 0;
  for (let i = 0; i < N; i++) for (let q = 0; q < m - 1; q++) {
    const a = T[i][q], b = T[i + 1][q], c = T[i + 1][q + 1], d = T[i][q + 1];
    if (inv) tri.push(a, c, b, a, d, c); else tri.push(a, b, c, a, c, d);
  }
  const o = maille(depuis(tri), mat, { angle: 1.0, sansContour: true });
  o.name = 'cordon';
  o.userData.soudure = true; o.userData.kVolume = 0;
  return o;
}

/** Fusionne des maillages de même matière en un seul (pas de contours tracés si sansContour). */
export function fondre(objets, mat, { sansContour = false, nom = '' } = {}) {
  const m = S.merged(objets, mat);
  if (sansContour) { m.geometry.userData.edgeAngle = 180; m.userData.noEdges = true; }
  m.name = nom;
  return m;
}
/** Cordons fondus en un seul maillage, marqué « soudure » (exclu des cotes et des masses). */
export function cordons(liste, mat) {
  const m = fondre(liste, mat, { sansContour: true, nom: 'cordon' });
  m.userData.soudure = true; m.userData.kVolume = 0;
  return m;
}

/** Marquage plat (texte dessiné) de w × h pouces, face vers +Z, décollé de 0,1 mm ; rien hors du navigateur. */
export function marquage(cle, w, h, dessin, { res = 100, metal = 0, rugosite = 0.55 } = {}) {
  let m = faites.get(cle);
  if (!m) {
    if (NAV) {
      const c = document.createElement('canvas'); c.width = Math.round(w * res); c.height = Math.round(h * res);
      dessin(c.getContext('2d'), c.width, c.height);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      m = new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: rugosite, metalness: metal, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    } else m = new THREE.MeshStandardMaterial();
    m.name = cle; faites.set(cle, m);
  }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w * IN, h * IN), m);
  o.userData.noEdges = true; o.userData.soudure = true; o.userData.kVolume = 0; o.name = 'marquage';
  return o;
}

/** Tuyau court à arêtes cassées, axe Y (de y0 à y1) ou +Z : rayon extérieur, rayon intérieur (po). */
export function tuyau(ro, ri, y0, y1, mat, { axe = 'y', pos = [0, 0, 0], seg = 56, c = 0.022 } = {}) {
  const pr = [[ri, y0 + c], [ri + c, y0], [ro - c, y0], [ro, y0 + c], [ro, y1 - c], [ro - c, y1], [ri + c, y1], [ri, y1 - c], [ri, y0 + c]];
  const g = new THREE.LatheGeometry(pr.map(([a, b]) => new THREE.Vector2(a * IN, b * IN)), seg);
  if (axe === 'z') g.rotateX(Math.PI / 2);
  g.translate(pos[0] * IN, pos[1] * IN, pos[2] * IN);
  const m = maille(orienter(g.toNonIndexed()), mat);
  m.userData.hasInterior = true;
  return m;
}
export { depuis, orienter };
