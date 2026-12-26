// Outils de modélisation communs aux DU311 refaites à neuf (chenilles et roues). Voir CONTRAT.md.
// Mètres ; repère de la machine : X vers l'avant (le mât), Y vers le haut, Z vers la droite de la machine.
// Boyaux branchés : TOUJOURS src/refonte/_commun/raccords.js (prise, brancher), jamais boyau()/S.hose d'ici.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import * as formes from '../../viewer/shapes.js';
import { mat, matBoyau, withFinish } from '../../viewer/materials.js';

/**
 * Sens d'un profil de tour [[r, y], …] : la matière doit rester à gauche du parcours, sinon la pièce se voit par le dedans.
 * Un profil fermé (boucle, ou qui part de l'axe et y revient) écrit à l'endroit ou à l'envers (cote qui descend, symétrique
 * par « s * y ») est remis dans le bon sens ; une peau ouverte, dont le côté est un choix, reste telle quelle.
 */
export function sensTour(p) {
  const n = p.length, a = p[0], b = p[n - 1];
  if (n < 3 || !((a[0] < 1e-6 && b[0] < 1e-6) || Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6)) return p;
  let s = 0;
  for (let i = 0; i < n; i++) { const u = p[i], v = p[(i + 1) % n]; s += u[0] * v[1] - v[0] * u[1]; }
  return s < 0 ? [...p].reverse() : p;
}
/** Formes communes, avec un tour et une extrusion (épaisseur donnée négative) qui ne sortent jamais une pièce à l'envers. */
const S = { ...formes, extrude: (pts, ep, m, o) => formes.extrude(pts, Math.abs(ep), m, o), lathe: (profil, m, o) => formes.lathe(sensTour(profil), m, o),
  weldRing: (R, t, m, o) => formes.weldRing(R, t, m === 'rougeMRI' || !m ? M.cordon : m, o) };
export { S, THREE };
export const PI = Math.PI;
export const rad = (d) => (d * PI) / 180;
export const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
const plat = (l) => l.flat(Infinity).filter(Boolean);
const tous = plat;
export const G = (...o) => S.group(...plat(o));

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
/** Matières des DU311 (photos du manuel d'utilisation) : structure rouge orangé, coffrets inox, moyeux noirs. */
export const M = {
  rouge: 'rougeMRI', noir: 'black', acier: 'steel', sombre: 'darkSteel', zinc: 'zinc', laiton: 'brass', inox: 'inox',
  alu: 'castAlu', fonte: 'castIron', fonteN: 'blackCast', chrome: 'chrome', boyau: 'hose', jaune: 'safety', galva: 'galva',
  caoutchouc: 'rubber', plastique: 'plastic', moteurBleu: 'blue', grisElec: 'grey', blanc: 'white',
  /** Fonte peinte du même rouge, plus mate et grenue que la tôle. */
  get fonteR() { return matiere('fonteRougeDU', { color: 0xc23c1c, metalness: 0, roughness: 0.62, clearcoat: 0.22, clearcoatRoughness: 0.45 }, 'paint', { fine: 0.07, wave: 0.015 }); },
  /** Cordons de soudure repeints : la laque y est plus mince et plus mate. Matière à part : fondre() les garde en maillages à eux, que la vue d'ensemble n'allège pas. */
  get cordon() { return matiere('cordonRougeDU', { color: 0xb8381b, metalness: 0, roughness: 0.55, clearcoat: 0.35, clearcoatRoughness: 0.35 }, 'paint', { fine: 0.05, wave: 0.01 }); },
  /** Tôle perforée, grilles : la laque de la caisse. Matière à part, que la patine laisse nette : usées, ses mailles d'un pixel papillotaient de loin. */
  get ajoure() { return matiere('rougeAjoure', { color: 0xd0421f, metalness: 0, roughness: 0.5, clearcoat: 0.6, clearcoatRoughness: 0.2 }, 'paint'); },
  /** Graisse fraîche chassée d'un pivot : brune, luisante. */
  get graisse() { return matiere('graisseBrune', { color: 0x17110b, metalness: 0, roughness: 0.32, clearcoat: 0.6, clearcoatRoughness: 0.25 }, 'plastic', { fine: 0.2, fs: 12 }); },
  /** Fût de vérin : tube étiré, peinture tendue et brillante, un ton plus clair que la tôle poudreuse du châssis. */
  get fut() { return matiere('futRougeDU', { color: 0xdd4f22, metalness: 0, roughness: 0.3, clearcoat: 0.75, clearcoatRoughness: 0.18 }, 'paint', { fine: 0.02, wave: 0.03 }); },
  /** Patins et maillons de chenille : acier trempé bruni, poli aux arêtes. */
  get chenille() { return matiere('acierChenille', { color: 0x6b6056, metalness: 0.75, roughness: 0.52 }, 'cast', { fine: 0.06, tint: 0.16 }); },
  /** Barres de guidage rectifiées ; plaques d'usure en polymère. */
  get guide() { return matiere('acierGuide', { color: 0x9a9b9a, metalness: 0.85, roughness: 0.33 }, 'machined'); },
  get polymere() { return matiere('polymereNoir', { color: 0x2f3134, metalness: 0, roughness: 0.58 }, 'plastic'); },
  get polymereBlanc() { return matiere('polymereBlanc', { color: 0xdedbd0, metalness: 0, roughness: 0.6 }, 'plastic'); },
  /** Boyau d'air de forage bleu (photos U046, U099) ; boyau à tresse inox ; joints. */
  get boyauBleu() { return matiere('hoseBleu', { color: 0x2c5f96, metalness: 0, roughness: 0.6, clearcoat: 0.25, clearcoatRoughness: 0.5 }, 'rubber'); },
  get tresse() { return matiere('hoseTresseInox', { color: 0xaaa9a3, metalness: 0.75, roughness: 0.5 }, 'machined', { fine: 0.12, fs: 60, stretch: 3 }); },
  get joint() { return matiere('jointNitrile', { color: 0x1b1b1c, metalness: 0, roughness: 0.55 }, 'rubber'); },
  get jointVert() { return matiere('jointViton', { color: 0x2c5a3c, metalness: 0, roughness: 0.55 }, 'rubber'); },
  /** Bobines et connecteurs d'électrovanne, étiquettes jaunes. */
  get bobine() { return matiere('bobineNoire', { color: 0x1d1e20, metalness: 0, roughness: 0.5 }, 'plastic'); },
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
/** Tôle percée ou pièce dont chaque arête compte : la vue d'ensemble ne l'allège pas (chassis-tvk/simplifier.js). */
export const figer = (o) => { o.traverse((m) => { if (m.isMesh) m.geometry.userData.replie = true; }); return o; };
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
export const PO = 0.0254;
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
export const tz = (pts, ep, m = 'rougeMRI', { z = 0, trous = [], bevel = 0 } = {}) => T(S.extrude(pts, ep, m, { holes: trous, bevel }), [0, 0, z]);
/** Profil (z, y), épaisseur selon X. */
export const tx = (pts, ep, m = 'rougeMRI', { x = 0, trous = [], bevel = 0 } = {}) => T(S.extrude(pts, ep, m, { holes: trous, bevel }), [x, 0, 0], [0, -PI / 2, 0]);
/** Profil (x, z), épaisseur selon Y. */
export const ty = (pts, ep, m = 'rougeMRI', { y = 0, trous = [], bevel = 0 } = {}) => T(S.extrude(pts, ep, m, { holes: trous, bevel }), [0, y, 0], [PI / 2, 0, 0]);
/** Bloc donné par ses bornes. */
export const bloc = (x0, x1, y0, y1, z0, z1, m = 'rougeMRI', r) => T(S.box(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0), m, r != null ? { r } : {}), [(x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2]);
/** Tube carré ou rectangulaire à coins roulés de a à b ; w selon « cote », h selon l'autre axe ; creux : bouts ouverts. */
export function hss(a, b, w, h = w, m = 'rougeMRI', { t = 0.006, creux = false, haut = [0, 1, 0], r } = {}) {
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
export const soud = (pts, e = 0.009, m = 'rougeMRI', o) => S.weld(pts, e, m === 'rougeMRI' ? M.cordon : m, o);
/** Cordon tout autour d'un tube carré ou rectangulaire d'axe Z qui traverse une tôle : c milieu (x, y), w × h, z de la tôle, r rayon des coins. */
export const soudTube = ([x, y], w, h, z, e = 0.009, r = 0.014) => soud([[w / 2 - r, -h / 2], [w / 2, -h / 2 + r], [w / 2, h / 2 - r], [w / 2 - r, h / 2], [-w / 2 + r, h / 2], [-w / 2, h / 2 - r], [-w / 2, -h / 2 + r], [-w / 2 + r, -h / 2]].map(([a, b]) => [x + a, y + b, z]), e, 'rougeMRI', { closed: true });
/** Boulons d'un seul maillage, têtes vers l'axe donné. */
export const vis = (pts, d = 0.0127, { axis = 'y', m = 'zinc', len, tete = 'hex', rondelle = true } = {}) => S.boltSet(pts, d, len ?? d * 1.4, m, { axis, head: tete, washer: rondelle });
/** Vis le long d'une direction quelconque. */
export function visDir(pts, dir, d = 0.0127, m = 'zinc', len) {
  const g = geoDe(S.boltSet([[0, 0, 0]], d, len ?? d * 1.4, m));
  return G(pts.map((p) => { const o = new THREE.Mesh(g, mat(m)); versAxe(p, dir).decompose(o.position, o.quaternion, o.scale); return o; }));
}
export const tourne = (profil, m, axis = 'y', pos, seg = 32) => S.lathe(profil, m, { axis, seg, pos });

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
export function verin(a, b, Rb, Rt, Lf, { m = 'rougeMRI', oeil = true, ro = Rt * 1.5, eo = Rt * 2, axeOeil = [0, 0, 1], ports = true, chape = false } = {}) {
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

// ---------------------------------------------------------------- formes de fabrication
/** Symétrique par rapport au plan z = 0 (ou x = 0) ; géométrie retournée, normales justes. */
export const miroir = (o, axe = 'z') => { const g = G(o); g.scale[axe] = -1; return fondre(G(g)); };
/** Cylindre d'axe donné entre deux cotes, centre [a, b] dans les deux autres axes (ordre x, y, z). */
export function cylE(axe, c0, c1, r, a, b, m = 'steel', seg = 32, o = {}) {
  const c = (c0 + c1) / 2;
  return S.cyl(r, Math.abs(c1 - c0), m, { axis: axe, seg, pos: axe === 'x' ? [c, a, b] : axe === 'y' ? [a, c, b] : [a, b, c], ...o });
}
const tour = (prof, m = 'steel', axe = 'y', pos = [0, 0, 0], seg = 48) => S.lathe(prof, m, { axis: axe, pos, seg });
/** Contour aux coins arrondis : points [x, y, r?]. */
export function arrondi(pts, r0 = 0, n = 5) {
  const out = [];
  const N = pts.length;
  for (let i = 0; i < N; i++) {
    const [x, y, r = r0] = pts[i];
    if (!r) { out.push([x, y]); continue; }
    const a = pts[(i + N - 1) % N], b = pts[(i + 1) % N];
    const u = [a[0] - x, a[1] - y], v = [b[0] - x, b[1] - y];
    const lu = Math.hypot(...u), lv = Math.hypot(...v);
    u[0] /= lu; u[1] /= lu; v[0] /= lv; v[1] /= lv;
    const c = Math.acos(Math.max(-1, Math.min(1, u[0] * v[0] + u[1] * v[1])));
    if (c > 3.1) { out.push([x, y]); continue; }
    const d = Math.min(r / Math.tan(c / 2), lu * 0.49, lv * 0.49), rr = d * Math.tan(c / 2);
    const h = Math.hypot(d, rr), m = [u[0] + v[0], u[1] + v[1]], lm = Math.hypot(...m);
    const cx = x + (m[0] / lm) * h, cy = y + (m[1] / lm) * h;
    const a0 = Math.atan2(y + u[1] * d - cy, x + u[0] * d - cx);
    let da = Math.atan2(y + v[1] * d - cy, x + v[0] * d - cx) - a0;
    while (da > PI) da -= 2 * PI; while (da < -PI) da += 2 * PI;
    for (let k = 0; k <= n; k++) { const t = a0 + (da * k) / n; out.push([cx + Math.cos(t) * rr, cy + Math.sin(t) * rr]); }
  }
  return out;
}
export const rect = (x0, y0, x1, y1, r = 0) => arrondi([[x0, y0], [x1, y0], [x1, y1], [x0, y1]], r);
export const cercle = (cx, cy, r, n = 40, a0 = 0, a1 = 2 * PI) => Array.from({ length: n }, (_, i) => { const a = a0 + ((a1 - a0) * i) / (a1 - a0 > 6.28 ? n : n - 1); return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; });

const fus = (...o) => fondre(...o);
export { fus };
/** Tôle découpée : 'z' contour [x, y] ; 'x' contour [z, y] ; 'y' contour [x, z] ; épaisseur t centrée sur c. */
export const tole = (n, pts, c, t, m = 'rougeMRI', trous = []) => (n === 'z' ? tz(pts, t, m, { z: c, trous }) : n === 'x' ? tx(pts, t, m, { x: c, trous }) : ty(pts, t, m, { y: c, trous }));
/** Bague pleine : rayons, cotes. */
export const bague = (rExt, rInt, c0, c1, m = 'steel', axe = 'y', pos = [0, 0, 0], seg = 48) => {
  const c = Math.min((c1 - c0) * 0.2, (rExt - rInt) * 0.2, 0.0025);
  return tour([[rInt, c0], [rExt - c, c0], [rExt, c0 + c], [rExt, c1 - c], [rExt - c, c1], [rInt, c1], [rInt, c0]], m, axe, pos, seg);
};
export const disque = (r, c0, c1, m = 'steel', axe = 'y', pos = [0, 0, 0], seg = 48) => {
  const c = Math.min((c1 - c0) * 0.2, r * 0.15, 0.0025);
  return tour([[0, c0], [r - c, c0], [r, c0 + c], [r, c1 - c], [r - c, c1], [0, c1]], m, axe, pos, seg);
};
/** Rosace : n positions sur un cercle ; f(angle, i) fabrique l'objet dans le plan perpendiculaire à l'axe Y. */
export const rosace = (n, R, f, a0 = 0) => Array.from({ length: n }, (_, i) => { const a = a0 + (i / n) * 2 * PI; return f([Math.cos(a) * R, Math.sin(a) * R], a, i); });
export const trousC = (n, R, r, a0 = 0, cx = 0, cy = 0) => rosace(n, R, ([x, y]) => [cx + x, cy + y, r], a0);

/** Vis à tête creuse (six pans creux) : tête vers +axe, portée à l'origine. */
export function visCreuse(d, L, m = 'blackOxide', axe = 'y') {
  const r = d * 0.75, h = d;
  return tour([[0, -L], [d * 0.42, -L], [d / 2, -L + d * 0.1], [d / 2, 0], [r, 0], [r, h * 0.92], [r * 0.92, h], [d * 0.42, h], [d * 0.42, h * 0.45], [0, h * 0.45]], m, axe, [0, 0, 0], 18);
}
/** Tôle emboutie en saillie sur +Z : bride (contour), pans inclinés, face percée. ins[i] : retrait du côté i (0 : pli droit). */
export function embouti(pts, bride, ins, z0, dz, m, trous = [], ep = 0.004) {
  const N = pts.length;
  const aire = pts.reduce((s, p, i) => { const q = pts[(i + 1) % N]; return s + p[0] * q[1] - q[0] * p[1]; }, 0);
  if (aire < 0) throw new Error('embouti : contour à donner dans le sens direct');
  const dec = (d) => {
    const L = pts.map((p, i) => {
      const q = pts[(i + 1) % N], l = Math.hypot(q[0] - p[0], q[1] - p[1]);
      const n = [-(q[1] - p[1]) / l, (q[0] - p[0]) / l];
      return { p: [p[0] + n[0] * d[i], p[1] + n[1] * d[i]], u: [(q[0] - p[0]) / l, (q[1] - p[1]) / l] };
    });
    return L.map((b, i) => {
      const a = L[(i + N - 1) % N], det = a.u[0] * b.u[1] - a.u[1] * b.u[0];
      const t = ((b.p[0] - a.p[0]) * b.u[1] - (b.p[1] - a.p[1]) * b.u[0]) / det;
      return [a.p[0] + a.u[0] * t, a.p[1] + a.u[1] * t];
    });
  };
  const b1 = dec(bride), b2 = dec(bride.map((b, i) => b + ins[i]));
  const out = [];
  if (bride.some((b) => b > 0.002)) out.push(tole('z', pts, z0 + ep / 2, ep, m, [b1]));
  const pos = [];
  for (let i = 0; i < N; i++) {
    const j = (i + 1) % N, A = [...b1[i], z0], B = [...b1[j], z0], C = [...b2[j], z0 + dz], D = [...b2[i], z0 + dz];
    pos.push(...A, ...B, ...C, ...A, ...C, ...D);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.computeVertexNormals();
  const gi = g.clone();
  const t = gi.attributes.position.array;
  for (let i = 0; i < t.length; i += 9) for (let k = 0; k < 3; k++) { const x = t[i + 3 + k]; t[i + 3 + k] = t[i + 6 + k]; t[i + 6 + k] = x; }
  gi.translate(0, 0, -ep * 0.8);
  gi.computeVertexNormals();
  const mt = typeof m === 'string' ? S.box(1, 1, 1, m).material : m;
  out.push(new THREE.Mesh(g, mt), new THREE.Mesh(gi, mt));
  out.push(tole('z', b2, z0 + dz - ep / 2, ep, m, trous));
  return out;
}

/** Grillage soudé dans le plan XY, contour convexe, maille p, fil d. */
export function grillage(pts, z, p, d, m = 'darkSteel') {
  const L = [];
  const coupe = (k, c) => { // bornes du contour sur la droite (axe k) = c
    const o = 1 - k, v = [];
    pts.forEach((a, i) => { const b = pts[(i + 1) % pts.length]; if ((a[k] - c) * (b[k] - c) < 0) v.push(a[o] + ((b[o] - a[o]) * (c - a[k])) / (b[k] - a[k])); });
    return v.length > 1 ? [Math.min(...v), Math.max(...v)] : null;
  };
  for (const k of [0, 1]) {
    const vs = pts.map((q) => q[k]), lo = Math.min(...vs), hi = Math.max(...vs);
    for (let c = lo + p / 2; c < hi; c += p) {
      const b = coupe(k, c); if (!b) continue;
      const l = b[1] - b[0], g = new THREE.CylinderGeometry(d / 2, d / 2, l, 5, 1, true);
      if (k === 1) g.rotateZ(PI / 2);
      g.translate(k === 0 ? c : (b[0] + b[1]) / 2, k === 0 ? (b[0] + b[1]) / 2 : c, z + (k ? d * 0.4 : -d * 0.4));
      L.push(g);
    }
  }
  const o = new THREE.Mesh(mergeGeometries(L), m);
  o.userData.noEdges = true;
  return o;
}

/** Charnière à piano le long d'un segment d'axe donné. */
export function piano(axe, c0, c1, a, b, r = 0.006, m = 'darkSteel') {
  const n = Math.max(3, Math.round((c1 - c0) / 0.045)), l = (c1 - c0) / n;
  return Array.from({ length: n }, (_, i) => cylE(axe, c0 + i * l + 0.0012, c0 + (i + 1) * l - 0.0012, r * (i % 2 ? 1 : 0.96), a, b, m, 12));
}
/** Poignée en étrier : deux pattes et une barre, le long de l'axe X, saillie +Z. */
export function poignee(L, h = 0.035, r = 0.006, m = 'black') {
  return [S.tube([[-L / 2, 0, 0], [-L / 2, 0, h * 0.7], [-L / 2 + h * 0.3, 0, h], [L / 2 - h * 0.3, 0, h], [L / 2, 0, h * 0.7], [L / 2, 0, 0]], r, m, { seg: 40, ends: 'none', tension: 0.2 }),
    ...[-1, 1].map((s) => S.box(0.03, 0.022, 0.006, m, { r: 0.002, pos: [s * (L / 2 + 0.004), 0, 0.003] })),
    ...[-1, 1].map((s) => S.bolt(0.006, 0, 'zinc', { axis: 'z', pos: [s * (L / 2 + 0.013), 0, 0.006] }))];
}
/** Roulement à billes ou à rouleaux vu : bagues, cage et corps roulants. */
export function roulement(rExt, rInt, c0, c1, { rouleaux = false, axe = 'y', pos = [0, 0, 0], rangs = 1, etanche = false } = {}) {
  const e = (rExt - rInt), w = c1 - c0, out = [];
  out.push(bague(rExt, rExt - e * 0.24, c0, c1, 'steel', 'y'), bague(rInt + e * 0.24, rInt, c0, c1, 'steel', 'y'));
  const rm = (rExt + rInt) / 2, rb = Math.min(e * 0.25, (w / rangs) * 0.4);
  if (etanche) out.push(bague(rExt - e * 0.24, rInt + e * 0.24, c0 + w * 0.06, c1 - w * 0.06, 'rubber'));
  else {
    const n = Math.max(8, Math.floor((2 * PI * rm) / (rb * 2.5)));
    for (let k = 0; k < rangs; k++) {
      const y = c0 + (w * (k + 0.5)) / rangs;
      out.push(rosace(n, rm, ([x, z]) => (rouleaux ? S.cyl(rb, (w / rangs) * 0.78, 'chrome', { seg: 10, pos: [x, y, z] }) : S.at(new THREE.Mesh(new THREE.SphereGeometry(rb, 10, 7), S.box(1, 1, 1, 'chrome').material), [x, y, z]))));
      out.push(bague(rm + rb * 0.35, rm - rb * 0.35, y - (w / rangs) * 0.42, y - (w / rangs) * 0.34, 'brass'));
    }
  }
  return axeY(out, axe, pos);
}
/** Amène un ensemble bâti autour de Y sur l'axe voulu, puis le pose. */
export function axeY(o, axe, pos = [0, 0, 0]) {
  const i = new THREE.Group(); tous([o]).forEach((x) => i.add(x));
  if (axe === 'x') i.rotation.z = -PI / 2; else if (axe === '-x') i.rotation.z = PI / 2;
  else if (axe === 'z') i.rotation.x = PI / 2; else if (axe === '-z') i.rotation.x = -PI / 2; else if (axe === '-y') i.rotation.x = PI;
  const g = new THREE.Group(); g.add(i); g.position.set(...pos); return g;
}
export const torique = (R, r, y, m = 'rubber', axe = 'y') => S.torus(R, r, m, { axis: axe, pos: axe === 'y' ? [0, y, 0] : [0, 0, y] });
/** Circlip : anneau ouvert avec deux oreilles percées. */
export function circlip(R, e, y, h, { ext = false, m = 'darkSteel' } = {}) {
  const a0 = 0.16, n = 44, pts = [];
  for (let i = 0; i <= n; i++) { const a = a0 + ((2 * PI - 2 * a0) * i) / n; pts.push([Math.cos(a) * R, Math.sin(a) * R]); }
  const r2 = ext ? R + e : R - e;
  for (let i = n; i >= 0; i--) { const a = a0 + ((2 * PI - 2 * a0) * i) / n; pts.push([Math.cos(a) * r2, Math.sin(a) * r2]); }
  const s = ext ? 1 : -1;
  return [tole('y', pts, y, h, m), ...[-1, 1].map((k) => axeY(bague(e * 0.95, e * 0.4, -h / 2, h / 2, m, 'y', [0, 0, 0], 14), 'y', [Math.cos(k * a0) * (R + s * e * 1.0), y, Math.sin(k * a0) * (R + s * e * 1.0)]))];
}
/** Arbre cannelé (dents droites) le long de Y. */
export function cannele(r, y0, y1, n, m = 'steel', creux = 0.12) {
  const p = [];
  for (let i = 0; i < n; i++) { const s = (2 * PI) / n, a = i * s; for (const [k, q] of [[0, 1 - creux], [0.2, 1], [0.5, 1], [0.7, 1 - creux]]) p.push([Math.cos(a + k * s) * r * q, Math.sin(a + k * s) * r * q]); }
  return tole('y', p, (y0 + y1) / 2, y1 - y0, m);
}
/** Pignon extérieur (engrenage droit) d'axe Y, percé. */
export function pignon(r, y0, y1, n, alesage = 0, m = 'darkSteel', pos = [0, 0, 0]) {
  const o = S.gear(r * 0.88, r, n, y1 - y0, m, { axis: 'y', hole: alesage }); o.position.set(pos[0], (y0 + y1) / 2 + pos[1], pos[2]); return o;
}
/** Couronne à denture intérieure. */
export function couronneInt(rExt, r, y0, y1, n, m = 'darkSteel') {
  const p = [];
  for (let i = 0; i < n; i++) { const s = (2 * PI) / n, a = i * s; for (const [k, q] of [[0, 1], [0.25, 1], [0.4, 0.94], [0.75, 0.94]]) p.push([Math.cos(a + k * s) * r * q, Math.sin(a + k * s) * r * q]); }
  return tole('y', cercle(0, 0, rExt, 64), (y0 + y1) / 2, y1 - y0, m, [p]);
}
/** Moteur gérotor (Danfoss / HT C) d'axe Y : arbre vers +Y, bride à l'origine, tranches et distributeur derrière. */
export function gerotor(L = 0.2, r = 0.052, m = 'black', arbre = 0.045) {
  const o = [];
  const carre = (a, y0, y1, mm) => tole('y', arrondi([[-a, -a], [a, -a], [a, a], [-a, a]], a * 0.34), (y0 + y1) / 2, y1 - y0, mm);
  o.push(tole('y', arrondi([[-r * 1.5, -r * 0.42], [0, -r * 1.18], [r * 1.5, -r * 0.42], [r * 1.5, r * 0.42], [0, r * 1.18], [-r * 1.5, r * 0.42]], r * 0.36), -0.008, 0.016, m, [[-r * 1.22, 0, 0.0065], [r * 1.22, 0, 0.0065]]));
  o.push(disque(r * 0.8, 0, 0.007, 'steel'), cannele(0.0145, 0.007, arbre, 14, 'steel'));
  o.push(cylE('y', -L * 0.34, -0.016, r * 0.93, 0, 0, m, 40));
  o.push(carre(r, -L * 0.4, -L * 0.34, m), carre(r * 0.98, -L * 0.44, -L * 0.405, 'darkSteel'), carre(r, -L * 0.5, -L * 0.445, m), carre(r, -L * 0.62, -L * 0.505, m), carre(r * 1.02, -L, -L * 0.625, m));
  o.push(S.boltSet([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * r * 0.7, -L, b * r * 0.7]), 0.008, 0.004, 'zinc', { axis: '-y' }));
  for (const s of [-1, 1]) o.push(axeY([bague(0.014, 0.0085, 0, 0.006, 'steel', 'y', [0, 0, 0], 20), disque(0.009, -0.004, 0.001, 'black')], 'z', [s * r * 0.5, -L * 0.82, r * 1.02]));
  return fus(o);
}
/** Motif de trous fictifs (pastilles sombres) sur une face d'axe Y : perçages non débouchants. */
export const pastilles = (pts, r, axe = 'y', m = 'black') => pts.map((p) => S.cyl(r, 0.0016, m, { axis: axe, seg: 12, pos: p }));
/** Plaque percée d'une grille de trous. */
export const grilleTrous = (x0, y0, x1, y1, nx, ny, r) => { const o = []; for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) o.push([x0 + ((x1 - x0) * i) / (nx - 1), y0 + ((y1 - y0) * j) / (ny - 1), r]); return o; };
/** Chaîne à rouleaux le long d'un contour fermé [[a, b], …] (plan perpendiculaire à Y) ; rangs de largeur w, pas p. */
export function chaine(contour, p, w, rangs, y0 = 0, m = 'darkSteel') {
  const c = contour.map(([a, b]) => V(a, 0, b)); c.push(c[0].clone());
  const path = new THREE.CurvePath(); for (let i = 0; i < c.length - 1; i++) path.add(new THREE.LineCurve3(c[i], c[i + 1]));
  const n = Math.round(path.getLength() / p / 2) * 2, P = Array.from({ length: n }, (_, i) => path.getPointAt(i / n));
  const o = [], h = p * 0.42, e = p * 0.11;
  for (let i = 0; i < n; i++) {
    const a = P[i], b = P[(i + 1) % n], l = a.distanceTo(b), ang = Math.atan2(b.z - a.z, b.x - a.x);
    for (let k = 0; k < rangs; k++) o.push(S.cyl(p * 0.3, w * 0.62, 'steel', { seg: 10, pos: [a.x, y0 + (k - (rangs - 1) / 2) * w, a.z] }));
    const pl = [];
    for (let k = 0; k <= 8; k++) { const t = PI / 2 + (PI * k) / 8; pl.push([Math.cos(t) * h, Math.sin(t) * h]); }
    for (let k = 0; k <= 8; k++) { const t = -PI / 2 + (PI * k) / 8; pl.push([l + Math.cos(t) * h, Math.sin(t) * h]); }
    const g = S.at(S.group(...Array.from({ length: rangs }, (_, k) => [-1, 1].map((s) => tole('y', pl, y0 + (k - (rangs - 1) / 2) * w + s * w * (i % 2 ? 0.36 : 0.45), e, m)))), [a.x, 0, a.z], [0, -ang, 0]);
    o.push(g);
    o.push(S.cyl(p * 0.15, w * (rangs + 0.12), 'steel', { seg: 8, pos: [a.x, y0, a.z] }));
  }
  return fus(o);
}
/** Contour d'une courroie autour de deux cercles d'axes sur X. */
export function ovale(x1, r1, x2, r2, n = 18) {
  const d = x2 - x1, b = Math.acos((r1 - r2) / Math.abs(d)), s = Math.sign(d), p = [];
  for (let i = 0; i <= n; i++) { const a = b + ((2 * PI - 2 * b) * i) / n; p.push([x1 + s * Math.cos(a) * r1, Math.sin(a) * r1]); }
  for (let i = 0; i <= n; i++) { const a = -b + ((2 * b) * i) / n; p.push([x2 + s * Math.cos(a) * r2, Math.sin(a) * r2]); }
  return p;
}
/** Texte en barrettes : lettres H, N, B, D, R, chiffres simples (tracé de segments), hauteur h, dans le plan XY. */
const TRAITS = { H: [[0, 0, 0, 1], [1, 0, 1, 1], [0, 0.5, 1, 0.5]], N: [[0, 0, 0, 1], [0, 1, 1, 0], [1, 0, 1, 1]], B: [[0, 0, 0, 1], [0, 1, 0.8, 1], [0, 0.5, 0.9, 0.5], [0, 0, 0.9, 0], [0.9, 0.5, 0.9, 1], [1, 0, 1, 0.5]] };
export function lettres(txt, h, m, e = 0.001) {
  const o = [];
  [...txt].forEach((c, i) => (TRAITS[c] || []).forEach(([a, b, c2, d]) => {
    const w = h * 0.6, x0 = i * h * 0.95 + a * w, x1 = i * h * 0.95 + c2 * w, y0 = b * h, y1 = d * h, l = Math.hypot(x1 - x0, y1 - y0);
    o.push(S.at(S.box(l + h * 0.1, h * 0.1, e, m), [(x0 + x1) / 2, (y0 + y1) / 2, 0], [0, 0, Math.atan2(y1 - y0, x1 - x0)]));
  }));
  return o;
}

// ---------------------------------------------------------------- orifices et sous-assemblages
/** Orifices d'un sous-assemblage posé (view.prises du builder), dans le repère du parent : { nom: { p, d } }. */
export function prisesDe(o) {
  let racine = null;
  o.traverse((c) => { if (!racine && c.userData.isAssembly) racine = c; });
  if (!racine) return {};
  racine.updateWorldMatrix(true, false);
  const out = {};
  for (const [n, q] of Object.entries(racine.userData.view?.prises || {})) out[n] = { p: V(q.p).applyMatrix4(racine.matrixWorld), d: V(q.d).transformDirection(racine.matrixWorld) };
  return out;
}
/** Sous-assemblage posé : position (m), rotation (rad). Les options (ensemble…) passent à l'enfant. */
export function poser(api, id, pos = [0, 0, 0], rot = null, opts = {}) {
  const o = api.sub(id, opts);
  o.position.set(...pos); if (rot) o.rotation.set(...rot);
  return o;
}
