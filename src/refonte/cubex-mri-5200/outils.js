// Outils de modélisation propres à la Cubex/MRI 5200 refaite à neuf.
// Repère de la machine (mètres) : X vers l'avant (mât), Y vers le haut, Z positif du côté des distributeurs.
// Origine et cotes : voir RELEVE.md.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as S from '../../viewer/shapes.js';
import { mat, matBoyau, withFinish } from '../../viewer/materials.js';

export { S, THREE };
export const PI = Math.PI;
export const rad = (d) => (d * PI) / 180;
export const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
export const G = (...o) => S.group(...o);

// ---------------------------------------------------------------- matières
const matieres = new Map();
/** Matière propre à cette machine, créée une seule fois. */
function matiere(nom, params, fin, reglages) {
  if (!matieres.has(nom)) {
    const M = params.clearcoat !== undefined ? THREE.MeshPhysicalMaterial : THREE.MeshStandardMaterial;
    const m = new M({ polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...params });
    m.name = nom;
    matieres.set(nom, withFinish(m, fin, reglages));
  }
  return matieres.get(nom);
}
/** Matière qui en suit une autre quand une machine change ses teintes (repeindre de _machines/peinture.js). */
const comme = (m, nom) => { m.userData.comme = nom; return m; };
export const M = {
  rouge: 'red',
  noir: 'black',
  acier: 'steel',
  sombre: 'darkSteel',
  zinc: 'zinc',
  laiton: 'brass',
  bleu: 'blue',
  gris: 'lightGrey',
  boyau: 'hose',
  chrome: 'chrome',
  fonteN: 'blackCast',
  alu: 'castAlu',
  // Patins et maillons : acier trempé bruni, poli aux arêtes par le roc (photos de la vraie machine).
  get chenille() { return matiere('acierChenille', { color: 0x6b6056, metalness: 0.75, roughness: 0.52 }, 'cast', { fine: 0.06, tint: 0.16 }); },
  // Compresseur d'appoint : fonte peinte en rouge (photos), plus mate que la tôle.
  get fonteR() { return matiere('fonteRouge', { color: 0xa3151a, metalness: 0, roughness: 0.62, clearcoat: 0.22, clearcoatRoughness: 0.45 }, 'paint', { fine: 0.07, wave: 0.015 }); },
  get fonteB() { return matiere('fonteBleue', { color: 0x1b6a8e, metalness: 0, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.35 }, 'paint', { fine: 0.05, wave: 0.012 }); },
  // Boyaux à tresse inox (photos : 2 po et 1 1/2 po du circuit d'air).
  get tresse() { return matiere('tresseInox', { color: 0xaaa9a3, metalness: 0.75, roughness: 0.5 }, 'machined', { fine: 0.12, fs: 60, stretch: 3 }); },
  get teflon() { return matiere('teflon', { color: 0xd9a13f, metalness: 0, roughness: 0.6 }, 'plastic'); },
  get vert() { return matiere('vertAsco', { color: 0x1f8a3a, metalness: 0, roughness: 0.5 }, 'plastic'); },
  // Barres de guidage rectifiées, coulisses de polymère gris (dessin F16).
  get guide() { return matiere('acierGuide', { color: 0x9a9b9a, metalness: 0.85, roughness: 0.33 }, 'machined'); },
  get teflonB() { return matiere('teflonGris', { color: 0x8d8f8e, metalness: 0, roughness: 0.55 }, 'plastic'); },
  // Teintes du dessin (F03, F04, F06, F08, F09), propres au modèle de type : posées par index.js, les fonctions communes gardent les leurs.
  get jaune() { return matiere('jauneChenille', { color: 0xd3a50c, metalness: 0, roughness: 0.52, clearcoat: 0.35, clearcoatRoughness: 0.4 }, 'paint'); },
  get noirBras() { return matiere('noirBras', { color: 0x3a3d42, metalness: 0, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.22 }, 'paintDark'); },
  get noirCarter() { return matiere('noirCarter', { color: 0x2a2928, metalness: 0, roughness: 0.88, clearcoat: 0.02, clearcoatRoughness: 0.8 }, 'cast', { fine: 0.09, fs: 60, env: 0.8 }); },
  get noirLaque() { return matiere('noirLaque', { color: 0x14161a, metalness: 0, roughness: 0.24, clearcoat: 1, clearcoatRoughness: 0.07 }, 'paintDark'); },
  get fonteNoire() { return matiere('fonteNoire', { color: 0x37332f, metalness: 0.25, roughness: 0.74 }, 'cast'); },
  get noirSupport() { return matiere('noirSupport', { color: 0x2d2f32, metalness: 0, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.35 }, 'paintDark'); },
  get tolePercee() { return matiere('tolePercee', { color: 0xa4a8ab, metalness: 0.55, roughness: 0.52 }, 'galva'); },
  // Panneaux du panier de la machine de type : gris clair peint (dessins F03 et F04).
  get grisPanier() { return matiere('grisPanier', { color: 0xc3c6c8, metalness: 0, roughness: 0.5, clearcoat: 0.3, clearcoatRoughness: 0.4 }, 'paint'); },
  // Intérieur des tubes ouverts : sombre ; l'émission très faible le garde hors de la patine.
  get fondTube() { return matiere('fond-tube', { color: 0x1d1311, metalness: 0, roughness: 1, emissive: new THREE.Color(0x040202), emissiveIntensity: 1 }, 'cast', { env: 0.3 }); },
  // Boulonnerie de la tôlerie : zinc terne ; la patine en repeint une partie avec la tôle. comme : suit les échanges de matière du zinc.
  get boulon() { return comme(matiere('boulonZinc', { color: 0xa9acae, metalness: 1, roughness: 0.46 }, 'machined'), 'zinc'); },
  // Cordons sur tôle rouge : même laque, un peu plus sombre et moins lisse, sinon la soudure ne se lit pas.
  get soudure() { return comme(matiere('soudureRouge', { color: 0x86131a, metalness: 0, roughness: 0.55, clearcoat: 0.45, clearcoatRoughness: 0.35 }, 'paint', { fine: 0.05 }), 'red'); },
  get nylon() { return matiere('nylonGris', { color: 0x4a4d50, metalness: 0, roughness: 0.55 }, 'plastic'); },
};

// ---------------------------------------------------------------- pose et fusion
export function T(o, pos, rot, ech) {
  if (pos) o.position.set(...(pos.isVector3 ? pos.toArray() : pos));
  if (rot) o.rotation.set(...rot);
  if (ech) typeof ech === 'number' ? o.scale.setScalar(ech) : o.scale.set(...ech);
  return o;
}
/** Enveloppe : pose par-dessus une pose existante. */
export const P = (o, pos, rot, ech) => T(G(o), pos, rot, ech);

/** Géométrie d'un maillage, posée dans un repère, sommets propres, position + normale. */
function geoPosee(m, matrice) {
  let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (!g.attributes.normal) g.computeVertexNormals();
  g.applyMatrix4(matrice);
  if (matrice.determinant() < 0) {
    for (const k of ['position', 'normal']) {
      const a = g.attributes[k].array;
      for (let i = 0; i < a.length; i += 9) for (let j = 0; j < 3; j++) { const t = a[i + 3 + j]; a[i + 3 + j] = a[i + 6 + j]; a[i + 6 + j] = t; }
    }
  }
  return g;
}
/** Une pièce : tous les maillages d'une même matière réunis (moins d'appels de dessin). Les étiquettes restent à part. */
export function fondre(...objets) {
  const src = G(...objets);
  src.updateMatrixWorld(true);
  const par = new Map(), garde = [];
  src.traverse((o) => {
    if (!o.isMesh) return;
    if (o.isInstancedMesh || o.material.map) { garde.push(o); return; }
    if (!par.has(o.material)) par.set(o.material, []);
    par.get(o.material).push(geoPosee(o, o.matrixWorld));
  });
  const out = new THREE.Group();
  for (const [m, gs] of par) {
    const g = gs.length > 1 ? mergeGeometries(gs, false) : gs[0];
    out.add(new THREE.Mesh(g, m));
  }
  for (const o of garde) { const c = o.clone(); o.matrixWorld.decompose(c.position, c.quaternion, c.scale); out.add(c); }
  return out;
}
/** Géométrie unique d'un objet (une seule matière), pour les pièces répétées. */
export function geoDe(...objets) {
  const src = G(...objets);
  src.updateMatrixWorld(true);
  const gs = [];
  src.traverse((o) => { if (o.isMesh) gs.push(geoPosee(o, o.matrixWorld)); });
  return gs.length > 1 ? mergeGeometries(gs, false) : gs[0];
}
export const m4 = (pos, rot = [0, 0, 0], ech = [1, 1, 1]) => new THREE.Matrix4().compose(V(pos), new THREE.Quaternion().setFromEuler(new THREE.Euler(...rot)), V(ech));
/** Repère dont Y suit la direction donnée (boulons, raccords). */
export function versAxe(pos, dir) {
  return new THREE.Matrix4().compose(V(pos), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), V(dir).normalize()), new THREE.Vector3(1, 1, 1));
}
/**
 * Pièce répétée : un objet par exemplaire (quantité du manuel), ou un seul maillage instancié dans les vues d'ensemble
 * (leger). ecl : déplacement en vue éclatée, commun ou fonction du rang.
 */
export function repete(api, ref, geo, matName, matrices, ecl, { leger = false, etiq = 1 } = {}) {
  const e = typeof ecl === 'function' ? ecl : () => ecl;
  if (leger) {
    const o = new THREE.InstancedMesh(geo, mat(matName), matrices.length);
    matrices.forEach((m, i) => o.setMatrixAt(i, m));
    o.instanceMatrix.needsUpdate = true;
    o.computeBoundingBox(); o.computeBoundingSphere();
    o.userData.hautUsure = matrices.reduce((s, m) => s + m.elements[13], 0) / matrices.length + 0.02;
    api.part(ref, G(o), e(0));
    return;
  }
  matrices.forEach((m, i) => {
    const o = new THREE.Mesh(geo, mat(matName));
    m.decompose(o.position, o.quaternion, o.scale);
    api.part(ref, o, e(i), { noLabel: i >= etiq });
  });
}

// ---------------------------------------------------------------- profils et tôles
export const rr = (w, h, r = 0.01, n = 4, cx = 0, cy = 0) => {
  const out = [];
  for (const [sx, sy, a0] of [[1, 1, 0], [-1, 1, 90], [-1, -1, 180], [1, -1, 270]]) {
    for (let i = 0; i <= n; i++) { const a = rad(a0 + (90 * i) / n); out.push([cx + sx * (w / 2 - r) + r * Math.cos(a), cy + sy * (h / 2 - r) + r * Math.sin(a)]); }
  }
  return out;
};
export const arc = (cx, cy, r, a0, a1, n = 10) => Array.from({ length: n + 1 }, (_, i) => { const a = rad(a0 + ((a1 - a0) * i) / n); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });
/** Contour dont les coins sont arrondis : [x, y, r?]. */
export function conge(pts, r0 = 0, n = 5) {
  const out = [], L = pts.length;
  pts.forEach((p, i) => {
    const r = p[2] ?? r0;
    if (!r) { out.push([p[0], p[1]]); return; }
    const a = pts[(i + L - 1) % L], b = pts[(i + 1) % L];
    const u = [a[0] - p[0], a[1] - p[1]], v = [b[0] - p[0], b[1] - p[1]];
    const lu = Math.hypot(...u), lv = Math.hypot(...v), d = Math.min(r, lu * 0.48, lv * 0.48);
    const A = [p[0] + (u[0] / lu) * d, p[1] + (u[1] / lu) * d], B = [p[0] + (v[0] / lv) * d, p[1] + (v[1] / lv) * d];
    for (let k = 0; k <= n; k++) { const t = k / n, s = 1 - t; out.push([s * s * A[0] + 2 * s * t * p[0] + t * t * B[0], s * s * A[1] + 2 * s * t * p[1] + t * t * B[1]]); }
  });
  return out;
}
/** Tôle découpée : profil (x, y), épaisseur selon Z, centrée sur z. */
export const tz = (pts, ep, m = 'red', { z = 0, trous = [], bevel = 0 } = {}) => T(S.extrude(pts, ep, m, { holes: trous, bevel }), [0, 0, z]);
/** Profil (z, y), épaisseur selon X. */
export const tx = (pts, ep, m = 'red', { x = 0, trous = [], bevel = 0 } = {}) => T(S.extrude(pts, ep, m, { holes: trous, bevel }), [x, 0, 0], [0, -PI / 2, 0]);
/** Profil (x, z), épaisseur selon Y. */
export const ty = (pts, ep, m = 'red', { y = 0, trous = [], bevel = 0 } = {}) => T(S.extrude(pts, ep, m, { holes: trous, bevel }), [0, y, 0], [PI / 2, 0, 0]);
/** Bloc donné par ses bornes. */
export const bloc = (x0, x1, y0, y1, z0, z1, m = 'red', r) => T(S.box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), m, r != null ? { r } : {}), [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
/** Tube carré ou rectangulaire à coins roulés de a à b ; w selon « cote », h selon l'autre axe ; creux : bouts ouverts. */
export function hss(a, b, w, h = w, m = 'red', { t = 0.006, creux = false, haut = [0, 1, 0], r } = {}) {
  const A = V(a), B = V(b), L = A.distanceTo(B), rc = r ?? Math.min(w, h) * 0.16;
  const o = S.extrude(rr(w, h, rc, 3), L, m, creux ? { holes: [rr(w - 2 * t, h - 2 * t, Math.max(rc - t, 0.002), 3)] } : {});
  const z = B.clone().sub(A).normalize(); let y = V(haut);
  if (Math.abs(z.dot(y)) > 0.98) y = new THREE.Vector3(1, 0, 0);
  const x = new THREE.Vector3().crossVectors(y, z).normalize(); y = new THREE.Vector3().crossVectors(z, x);
  o.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
  o.position.copy(A).add(B).multiplyScalar(0.5);
  return o;
}
/** Tôle pliée : ligne moyenne du profil (points), épaisseur t, coins pliés (rayon rp), extrudée sur ep. */
export function pliage(pts, t, rp = 0.008) {
  const ligne = [pts[0], ...conge(pts.slice(1, -1).length ? [pts[0], ...pts.slice(1, -1).map((p) => [p[0], p[1], rp]), pts[pts.length - 1]] : pts, 0, 4).slice(1, -1), pts[pts.length - 1]];
  const g = [], d = [];
  ligne.forEach((p, i) => {
    const a = ligne[Math.max(0, i - 1)], b = ligne[Math.min(ligne.length - 1, i + 1)];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = (-(b[1] - a[1]) / l) * (t / 2), ny = ((b[0] - a[0]) / l) * (t / 2);
    g.push([p[0] + nx, p[1] + ny]); d.push([p[0] - nx, p[1] - ny]);
  });
  return [...g, ...d.reverse()];
}
export const barre = (a, b, r, m = 'steel', seg = 14) => S.rod(a, b, r, m, seg);
export const cylAB = (a, b, r, m = 'steel', seg = 24) => S.rod(a, b, r, m, seg);
/** Cordon sur tôle rouge : matière propre, qui se lit de loin. */
export const mSoud = (m) => (m === 'red' ? M.soudure : m);
export const soud = (pts, e = 0.009, m = 'red') => S.weld(pts, e, mSoud(m));
/** Cordon circulaire (rayon R, largeur e). */
export const cordonRond = (R, e, m = 'red', o) => S.weldRing(R, e, mSoud(m), o);
/** Boulons d'un seul maillage, têtes vers l'axe donné. */
export const vis = (pts, d = 0.0127, { axis = 'y', m = M.boulon, len, tete = 'hex', rondelle = true } = {}) => S.boltSet(pts, d, len ?? d * 1.4, m, { axis, head: tete, washer: rondelle });
/** Vis le long d'une direction quelconque. */
export function visDir(pts, dir, d = 0.0127, m = M.boulon, len) {
  const g = geoDe(S.boltSet([[0, 0, 0]], d, len ?? d * 1.4, m));
  return G(pts.map((p) => { const o = new THREE.Mesh(g, mat(m)); versAxe(p, dir).decompose(o.position, o.quaternion, o.scale); return o; }));
}
/** Profil fermé (ou fermé par l'axe) parcouru dans le sens qui met la peau dehors ; un profil ouvert garde le sien. */
const versDehors = (p) => {
  const [a, z] = [p[0], p.at(-1)], ferme = Math.hypot(a[0] - z[0], a[1] - z[1]) < 1e-6 || (a[0] < 1e-6 && z[0] < 1e-6);
  return ferme && p.reduce((s, [r, y], i) => { const [r2, y2] = p[(i + 1) % p.length]; return s + r * y2 - r2 * y; }, 0) < 0 ? [...p].reverse() : p;
};
export const tourne = (profil, m, axis = 'y', pos, seg = 32) => S.lathe(versDehors(profil), m, { axis, seg, pos });

// ---------------------------------------------------------------- boyaux
/** Embout serti (écrou six-pans, collet, douille) le long de +Y, vers le boyau. */
function emboutGeo(r) {
  return geoDe(
    T(S.nut(r * 2.7, r * 1.15, 'zinc'), [0, r * 0.58, 0]),
    S.lathe([[0, r * 1.1], [r * 1.05, r * 1.1], [r * 1.05, r * 1.6]], 'zinc', { seg: 14 }),
    new THREE.Mesh(S.douilleSertie(r, { y0: r * 1.5, long: r * 3.3, R: r * 1.38 })),
  );
}
const embouts = new Map();
export function boyauPts(points, r, { m = 'hose', bouts = true, radial = 10, mBout = 'zinc', pas = 2.2 } = {}) {
  const c = new THREE.CatmullRomCurve3(points.map(V), false, 'centripetal');
  const n = Math.max(10, Math.min(110, Math.round(c.getLength() / (r * pas))));
  const o = new THREE.Mesh(new THREE.TubeGeometry(c, n, r, radial, false), typeof m === 'string' ? matBoyau(points, m) : m);
  const g = G(o);
  if (bouts) {
    if (!embouts.has(r)) embouts.set(r, emboutGeo(r));
    for (const [u, s] of [[0, 1], [1, -1]]) {
      const e = new THREE.Mesh(embouts.get(r), mat(mBout));
      versAxe(c.getPointAt(u), c.getTangentAt(u).multiplyScalar(s)).decompose(e.position, e.quaternion, e.scale);
      g.add(e);
    }
  }
  return g;
}
/**
 * Boyau pesant : corde à raideur de flexion, tenue par ses deux raccords (points a, b ; directions de sortie da, db),
 * longueur L (ou mou × distance), déposée par relaxation sur des appuis (blocs [x0,x1,y0,y1,z0,z1]).
 * via : colliers de passage [[point, u]] (u : place le long du boyau, 0 à 1).
 */
export function corde(a, da, b, db, { L, mou = 1.12, r = 0.012, blocs = [], sol = -10, via = [], N = 26, raideur = 0.35, iter = 420 } = {}) {
  const A = V(a), B = V(b), dA = V(da).normalize(), dB = V(db).normalize();
  const chemin = [A, ...via.map((v) => V(v[0])), B];
  let D = 0; for (let i = 1; i < chemin.length; i++) D += chemin[i].distanceTo(chemin[i - 1]);
  const long = Math.max(L ?? D * mou, D * 1.01), ds = long / (N - 1);
  const tete = Math.min(Math.max(r * 5.5, ds), long * 0.2);
  const p = [];
  const us = [0, ...via.map((v) => v[1]), 1];
  for (let i = 0; i < N; i++) {
    const u = i / (N - 1); let k = 1; while (k < us.length - 1 && u > us[k]) k++;
    p.push(chemin[k - 1].clone().lerp(chemin[k], (u - us[k - 1]) / (us[k] - us[k - 1])));
  }
  const fixe = new Map([[0, A], [N - 1, B], [1, A.clone().addScaledVector(dA, Math.max(ds, tete))], [N - 2, B.clone().addScaledVector(dB, Math.max(ds, tete))]]);
  for (const [q, u] of via) fixe.set(Math.round(u * (N - 1)), V(q));
  const d = new THREE.Vector3(), prev = p.map((q) => q.clone());
  const tirer = (i, j, l, k) => {
    d.subVectors(p[j], p[i]); const e = d.length() || 1e-6, c = ((e - l) / e) * k;
    const fi = fixe.has(i), fj = fixe.has(j);
    if (!fi) p[i].addScaledVector(d, fj ? c : c / 2);
    if (!fj) p[j].addScaledVector(d, fi ? -c : -c / 2);
  };
  for (let it = 0; it < iter; it++) {
    const g = 0.0009;
    for (let i = 0; i < N; i++) {
      if (fixe.has(i)) { p[i].copy(fixe.get(i)); prev[i].copy(p[i]); continue; }
      const vx = (p[i].x - prev[i].x) * 0.9, vy = (p[i].y - prev[i].y) * 0.9, vz = (p[i].z - prev[i].z) * 0.9;
      prev[i].copy(p[i]); p[i].x += vx; p[i].y += vy - g; p[i].z += vz;
    }
    for (let q = 0; q < 6; q++) {
      for (let i = 0; i < N - 1; i++) tirer(i, i + 1, ds, 1);
      for (let i = 0; i < N - 2; i++) { const e = p[i].distanceTo(p[i + 2]); if (e < ds * 1.9) tirer(i, i + 2, ds * 1.9, raideur); }
      for (let i = 0; i < N; i++) {
        if (fixe.has(i)) continue;
        const o = p[i];
        if (o.y < sol + r) o.y = sol + r;
        for (const [x0, x1, y0, y1, z0, z1] of blocs) {
          const ex = [o.x - (x0 - r), x1 + r - o.x, o.y - (y0 - r), y1 + r - o.y, o.z - (z0 - r), z1 + r - o.z];
          if (ex.some((e) => e <= 0)) continue;
          const k = ex.indexOf(Math.min(...ex));
          if (k === 0) o.x = x0 - r; else if (k === 1) o.x = x1 + r; else if (k === 2) o.y = y0 - r; else if (k === 3) o.y = y1 + r; else if (k === 4) o.z = z0 - r; else o.z = z1 + r;
        }
      }
    }
  }
  return p;
}
export const boyau = (a, da, b, db, r, o = {}) => boyauPts(corde(a, da, b, db, { r, ...o }), r, o);
/** Tuyau rigide coudé (coudes de rayon rc). */
export function tuyau(pts, r, m = 'black', { rc = r * 3, radial = 14 } = {}) {
  const v = pts.map(V), c = new THREE.CurvePath();
  let p = v[0];
  for (let i = 1; i < v.length - 1; i++) {
    const u = v[i - 1].clone().sub(v[i]), w = v[i + 1].clone().sub(v[i]);
    const e = Math.min(rc, u.length() * 0.49, w.length() * 0.49);
    const a = v[i].clone().addScaledVector(u.normalize(), e), b = v[i].clone().addScaledVector(w.normalize(), e);
    c.add(new THREE.LineCurve3(p, a)); c.add(new THREE.QuadraticBezierCurve3(a, v[i], b)); p = b;
  }
  c.add(new THREE.LineCurve3(p, v[v.length - 1]));
  // Anneaux aux seuls endroits utiles : bouts des droites, douze par coude.
  const pos = [], tan = [];
  c.curves.forEach((k, i) => { const n = k.isLineCurve3 ? 1 : 8; for (let j = i ? 1 : 0; j <= n; j++) { pos.push(k.getPoint(j / n)); tan.push(k.getTangent(j / n)); } });
  const P3 = [], N3 = [], I = [];
  let nx = Math.abs(tan[0].y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
  pos.forEach((q, i) => {
    nx = nx.clone().addScaledVector(tan[i], -nx.dot(tan[i])).normalize(); const ny = new THREE.Vector3().crossVectors(tan[i], nx);
    for (let j = 0; j <= radial; j++) { const a = (j / radial) * 2 * PI, k = nx.clone().multiplyScalar(Math.cos(a)).addScaledVector(ny, Math.sin(a)); P3.push(q.x + k.x * r, q.y + k.y * r, q.z + k.z * r); N3.push(k.x, k.y, k.z); }
    if (i) for (let j = 0; j < radial; j++) { const a = (i - 1) * (radial + 1) + j, b = a + radial + 1; I.push(a, a + 1, b, b, a + 1, b + 1); }
  });
  // bouts fermés
  for (const [i, s] of [[0, -1], [pos.length - 1, 1]]) {
    const k = P3.length / 3, q = pos[i], t = tan[i]; P3.push(q.x, q.y, q.z); N3.push(t.x * s, t.y * s, t.z * s);
    for (let j = 0; j <= radial; j++) { const o = (i * (radial + 1) + j) * 3; P3.push(P3[o], P3[o + 1], P3[o + 2]); N3.push(t.x * s, t.y * s, t.z * s); }
    for (let j = 1; j <= radial; j++) s > 0 ? I.push(k, k + j, k + j + 1) : I.push(k, k + j + 1, k + j);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N3, 3)); g.setIndex(I);
  return new THREE.Mesh(g, mat(m));
}

// ---------------------------------------------------------------- petites pièces communes
/** Vérin de a (œil du fût) à b (œil de tige). Rb : rayon du fût ; Lf : longueur du fût depuis a. */
export function verin(a, b, Rb, Rt, Lf, { m = 'red', oeil = true, ro = Rt * 1.5, eo = Rt * 2, axeOeil = [0, 0, 1], ports = true, chape = false } = {}) {
  const A = V(a), B = V(b), L = A.distanceTo(B), d0 = oeil ? ro * 0.9 : 0;
  const g = G(
    S.lathe([[0, d0], [Rb * 0.95, d0], [Rb, d0 + 0.004], [Rb, Lf - Rb * 0.55], [Rb * 1.1, Lf - Rb * 0.5], [Rb * 1.1, Lf - 0.003], [Rb * 1.06, Lf], [Rt * 1.3, Lf], [Rt * 1.3, Lf + 0.006], [Rt, Lf + 0.006]], m, { seg: 28 }),
    T(S.cyl(Rt, L - Lf - (oeil ? ro * 0.7 : 0) + 0.004, 'chrome', { seg: 22 }), [0, (L + Lf - (oeil ? ro * 0.7 : 0)) / 2 + 0.002, 0]),
  );
  if (ports) for (const y of [d0 + Rb * 0.9, Lf - Rb * 1.3]) g.add(T(S.cyl(Rb * 0.3, Rb * 0.5, m, { axis: 'x', seg: 14 }), [Rb * 1.05, y, 0]), T(S.nut(Rb * 0.62, Rb * 0.28, 'zinc', { axis: 'x' }), [Rb * 1.38, y, 0]));
  if (oeil) {
    g.add(S.ring(ro, ro * 0.52, eo, m, { axis: 'z', seg: 24 }));
    if (chape) for (const s of [-1, 1]) g.add(T(S.box(ro * 2, ro * 2.2, eo * 0.32, 'steel', { r: 0.004 }), [0, L - ro * 0.3, s * eo * 0.62]));
    else g.add(T(S.ring(ro, ro * 0.52, eo, 'steel', { axis: 'z', seg: 24 }), [0, L, 0]), T(S.box(Rt * 2, ro * 0.8, eo * 0.9, 'steel'), [0, L - ro * 0.95, 0]));
  }
  const y = B.sub(A).normalize(); let z = V(axeOeil); const x = new THREE.Vector3().crossVectors(y, z).normalize(); z = new THREE.Vector3().crossVectors(x, y);
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); g.position.copy(A);
  return G(g);
}
/** Vanne à bille en laiton le long de X, levier vers +Y ; d : diamètre de passage. */
export function vanne(d, { corps = 'brass', levier = 'zinc', angle = 0, L = d * 2.3 } = {}) {
  const r = d * 0.72;
  return G(
    T(S.nut(r * 2.05, L * 0.24, corps, { axis: 'x' }), [-L * 0.38, 0, 0]), T(S.nut(r * 2.05, L * 0.24, corps, { axis: 'x' }), [L * 0.38, 0, 0]),
    S.lathe([[0, -L * 0.3], [r * 0.85, -L * 0.3], [r * 1.12, -L * 0.16], [r * 1.18, 0], [r * 1.12, L * 0.16], [r * 0.85, L * 0.3], [0, L * 0.3]], corps, { axis: 'x', seg: 24 }),
    T(S.cyl(r * 0.36, r * 0.9, corps, { seg: 14 }), [0, r * 1.35, 0]), T(S.nut(r * 0.6, r * 0.25, 'zinc'), [0, r * 1.95, 0]),
    P(G(T(S.box(L * 1.45, 0.004, r * 0.55, levier, { r: 0.0015 }), [L * 0.62, r * 1.72, 0]), T(S.box(L * 0.75, 0.0065, r * 0.68, 'safety', { r: 0.003 }), [L * 1.0, r * 1.72, 0])), null, [0, angle, 0]),
  );
}
/** Raccord droit hexagonal le long de +Y. */
export const raccord = (r, L = r * 4, m = 'zinc') => G(T(S.cyl(r, L * 0.32, m, { seg: 14 }), [0, L * 0.16, 0]), T(S.nut(r * 2.6, L * 0.34, m), [0, L * 0.48, 0]), T(S.cyl(r * 0.92, L * 0.38, m, { seg: 14 }), [0, L * 0.8, 0]));
/** Coude 90° : de l'origine vers +Y, sortie vers dir (unitaire horizontal). */
export const coude = (r, h, dir, m = 'zinc') => G(T(S.nut(r * 2.5, r * 1.2, m), [0, r * 0.6, 0]), tuyau([[0, r, 0], [0, h, 0], [dir[0] * h, h, dir[2] * h]], r, m, { rc: r * 1.4, radial: 12 }), G((() => { const n = S.nut(r * 2.5, r * 1.2, m); const g = G(n); versAxe([dir[0] * (h + r * 0.2), h, dir[2] * (h + r * 0.2)], dir).decompose(g.position, g.quaternion, g.scale); return g; })()));

// ---------------------------------------------------------------- étiquettes imprimées
const imprimes = new Map();
/** Plaque imprimée (dessin 2D sur canevas), face +Z ; sans navigateur : plaque unie. dessin(ctx, W, H). */
export function imprime(cle, w, h, dessin, { fond = '#efefe9', px = 1800 } = {}) {
  let m = imprimes.get(cle);
  if (!m) {
    if (typeof document === 'undefined') m = mat('white');
    else {
      const c = document.createElement('canvas'); const k = Math.min(px, 2600 / Math.max(w, h));
      c.width = Math.max(32, Math.round(w * k)); c.height = Math.max(32, Math.round(h * k));
      const g = c.getContext('2d'); g.fillStyle = fond; g.fillRect(0, 0, c.width, c.height); dessin(g, c.width, c.height);
      const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
      m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.55, polygonOffset: true, polygonOffsetFactor: 0, polygonOffsetUnits: 0 });
      m.name = `imprime-${cle}`;
    }
    imprimes.set(cle, m);
  }
  const o = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  o.userData.imprime = true;
  return o;
}
export function texte(mot, w, h, { fond = '#f1f1ec', encre = '#16171a', cadre = true, gras = 700 } = {}) {
  return imprime(`t:${mot}:${w}:${h}:${fond}`, w, h, (g, W, H) => {
    if (cadre) { g.strokeStyle = encre; g.lineWidth = Math.max(2, H * 0.05); g.strokeRect(H * 0.07, H * 0.07, W - H * 0.14, H - H * 0.14); }
    g.fillStyle = encre; g.textAlign = 'center'; g.textBaseline = 'middle';
    let k = H * 0.62; g.font = `${gras} ${k}px Arial, sans-serif`; const l = g.measureText(mot).width; if (l > W * 0.86) { k *= (W * 0.86) / l; g.font = `${gras} ${k}px Arial, sans-serif`; }
    g.fillText(mot, W / 2, H * 0.53);
  }, { fond });
}
/** Autocollant « MACHINES ROGER INTERNATIONAL » du cartouche du manuel (toutes ses pages), posé sur les coffrets (photos). */
export const autocollant = (w) => imprime('roger', w, w * 0.62, (g, W, H) => {
  g.strokeStyle = '#1b1b1d'; g.lineWidth = H * 0.03; g.strokeRect(H * 0.06, H * 0.06, W - H * 0.12, H - H * 0.12);
  g.textAlign = 'center'; g.fillStyle = '#1b1b1d';
  g.font = `900 ${H * 0.34}px Arial Black, Arial, sans-serif`; g.save(); g.translate(W / 2, H * 0.66); g.scale(Math.min(1, (W * 0.84) / g.measureText('ROGER').width), 1); g.fillText('ROGER', 0, 0); g.restore();
  g.font = `800 ${H * 0.13}px Arial, sans-serif`; g.fillText('MACHINES', W / 2, H * 0.3); g.fillText('INTERNATIONAL', W / 2, H * 0.84);
  g.fillStyle = '#b5141a'; g.fillRect(W * 0.2, H * 0.34, W * 0.6, H * 0.025); g.fillRect(W * 0.2, H * 0.7, W * 0.6, H * 0.025);
}, { fond: '#f3f3ee' });

/** Inclinaison du mât sur la figure cotée F03 (mesurée au modèle SolidWorks : 5,88°) et pied de son repère. */
export const INCL = 0.10258;
export const PIED = [1.9, 0, 0];
/** Point du repère du mât (x', y', z) vers la machine. */
export const duMat = ([x, y, z]) => [PIED[0] + x * Math.cos(INCL) - y * Math.sin(INCL), x * Math.sin(INCL) + y * Math.cos(INCL), z];
