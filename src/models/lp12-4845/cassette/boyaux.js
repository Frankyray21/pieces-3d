// Boyaux hydrauliques de la LP12 MRI 4845 : liaisons entre les organes de la cassette de forage (boyauxCassette)
// et faisceaux vers le bras, la tête de forage et le mât (boyauxTete).
//
// Repère : celui de la machine (origine au sol sous l'axe d'articulation, x vers l'avant côté foreuse, y vers le
// haut, z vers la droite de l'opérateur, mètres).
//
// Sources :
//   - plan hydraulique DR600-MU-HYD-114 (feuilles P001 et P002) : circuits, repères et tailles des lignes en
//     seizièmes de pouce (« 16 » = 1 po, « 12 » = 3/4 po, « 8 » = 1/2 po, « 6 » = 3/8 po) ; aspirations 2-1/2 po
//     (pompe 44) et 1-1/2 po (pompe 47) ; plaque de raccords rapides de la foreuse (CLAMP M8, CHUCK F8, FEED F16 /
//     M16, HEADSPEED F6 / M6, ROTATION F16 / M16, DRAIN T3 F16, WIRE-LINE F12 / M12) ;
//   - photos ph06, ph07, ph09, ph10, ph24, ph25 (cassette : gaines textiles noires PROTEC NHS-207, aspiration
//     Continental à liseré rouge, gaine spiralée de l'aspiration, colliers à vis, liens) ; ph13, ph14, ph16 à ph21
//     (tête : gros faisceau sous gaine spiralée qui boucle sous la tête du côté droit, nappe de boyaux nus et
//     PROTEC du côté gauche sous le bras, chaînes de retenue, boyaux du boîtier de rotation) ;
//   - orifices : exports PRISES de moteur-pompes.js, refroidisseur.js et panneau.js, et orifices relevés sur les
//     modèles du bras et du mât (P004, P008, P009, P010, P014, P022, P023, P024 : moteurs orbitaux, blocs de
//     contre-pilotage, swivel, sélecteur, vérins, moteur de rotation, serre-tiges, mandrin) ; chaque boyau est
//     d'un seul tenant, d'un orifice à l'autre, et son tracé définitif est dans trajets.js (voir souple.js).
// Cotes : diamètres extérieurs des boyaux d'après la taille du plan (boyau 2 tresses : 1 po ≈ Ø 44 mm sous gaine,
// 3/4 po ≈ Ø 34, 1/2 po ≈ Ø 26, 3/8 po ≈ Ø 20) ; cheminements relevés sur les photos à l'échelle des organes,
// estimés là où aucune photo ne montre le passage (dessous du plancher, intérieur du cadre).
import * as THREE from 'three';
import { CASSETTE, MAT, RAIL, inch } from '../dim.js';
import { M } from '../outils.js';
import { PRISES as PM } from './moteur-pompes.js';
import { PRISES as PR } from './refroidisseur.js';
import { PRISES as PP, CHEMIN_BANC, GAINES } from './panneau.js';
import { assouplir, branche, tubeSouple, prise as priseDe } from './souple.js';
import { SEL } from '../parts/P004.js';

const YD = CASSETTE.y;               // dessus du plancher gris de la cassette
const XM = 0.75, YM = 1.38;          // axe du moteur électrique et des pompes (moteur-pompes.js)
const YS = RAIL + 0.385;             // dessus de la dalle du bras
// Mât couché (P014 posé par P001) : point du repère du mât → repère de la machine.
const MAST = { L: inch(110), zc: 0.2, cw: 0.09, ch: 0.16, broche: 0.34 };
const TABLE_X = -0.94;
const cp = Math.cos(MAT.pente), sp = Math.sin(MAT.pente);
const mat3 = (x, y, z) => [MAT.x + x * cp - z * sp, MAT.y - x * sp - z * cp, MAT.z + y];
const matDir = (x, y, z) => [x * cp - z * sp, -x * sp - z * cp, y];
// Les orifices du mât et de la tête ci-dessous ont été relevés quand le mât était posé en (4,97 ; 1,50 ; 0,36),
// pente 7,5°, et la tête du bras 0,5 m plus en arrière : surMat ramène un point (ou une direction) de cette pose
// dans le repère du mât puis le replace avec la pose actuelle ; tete décale un point de la tête ; w étire les
// points de passage entre la dalle (x ≤ 4,3, fixe) et la tête (x ≥ 4,55, décalée).
const MAT0 = { x: 4.97, y: 1.5, z: 0.36, pente: (7.5 * Math.PI) / 180 };
const c0 = Math.cos(MAT0.pente), s0 = Math.sin(MAT0.pente);
const surMat = (p) => {
  const dX = p[0] - MAT0.x, dY = p[1] - MAT0.y;
  return mat3(dX * c0 - dY * s0, p[2] - MAT0.z, -dX * s0 - dY * c0);
};
const surDir = (d) => matDir(d[0] * c0 - d[1] * s0, d[2], -d[0] * s0 - d[1] * c0);
const DXT = 0.5;
const tete = (p) => [p[0] + DXT, p[1], p[2]];
const w = (p) => [p[0] + DXT * Math.min(1, Math.max(0, (p[0] - 4.3) / 0.25)), p[1], p[2]];

// ------------------------------------------------------------------------------------------ petits calculs
const add = (a, b) => a.map((v, i) => v + b[i]);
const sub = (a, b) => a.map((v, i) => v - b[i]);
const mul = (a, k) => a.map((v) => v * k);
const unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); };
const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
const Yv = new THREE.Vector3(0, 1, 0);

/** Pose un objet construit selon +Y au point p, orienté selon dir. */
function oriente(obj, p, dir) {
  const g = new THREE.Group();
  g.add(obj);
  g.position.set(...p);
  g.quaternion.setFromUnitVectors(Yv, new THREE.Vector3(...dir).normalize());
  return g;
}

// ------------------------------------------------------------------------------------------ matériaux
const toiles = new Map();
function toile(nom, W, H, dessine) {
  if (toiles.has(nom)) return toiles.get(nom);
  const cv = document.createElement('canvas');
  cv.width = W; cv.height = H;
  dessine(cv.getContext('2d'), W, H);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  toiles.set(nom, t);
  return t;
}

/** Gaine textile noire tissée marquée « PROTEC NHS-207 » (ph06, ph09, ph10, ph24). */
const protecs = new Map();
function matProtec(len) {
  if (typeof document === 'undefined') return 'hose';
  const k = Math.max(1, Math.round(len / 0.42));
  if (protecs.has(k)) return protecs.get(k);
  const base = toile('protec', 512, 96, (c, W, H) => {
    c.fillStyle = '#1c1d1f'; c.fillRect(0, 0, W, H);
    c.fillStyle = 'rgba(255,255,255,0.045)';
    for (let x = 0; x < W; x += 6) c.fillRect(x, 0, 2, H);
    for (let y = 0; y < H; y += 6) c.fillRect(0, y, W, 1);
    c.fillStyle = '#8d8e90'; c.font = '700 34px Arial, Helvetica, sans-serif'; c.textBaseline = 'middle';
    for (const y of [H * 0.25, H * 0.75]) { c.fillText('PROTEC', 24, y); c.fillText('NHS-207', 290, y); }
  });
  const t = base.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(k, 1);
  t.needsUpdate = true;
  const m = new THREE.MeshStandardMaterial({ map: t, roughness: 0.82, metalness: 0 });
  m.name = 'lp12-protec';
  protecs.set(k, m);
  return m;
}

/** Boyau nu marqué (ligne blanche « MSHA … » des boyaux 2 tresses, ph16, ph17). */
const MOTIF_NU = 0.48;
let MNU = null;
function matNu() {
  if (typeof document === 'undefined') return 'hose';
  if (MNU) return MNU;
  // (lettres d'un centimètre, un marquage tous les MOTIF_NU mètres : tubeSouple répète le motif selon la longueur)
  const base = toile('nu', 1024, 128, (c, W, H) => {
    c.fillStyle = '#1d1e20'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#9a9b9d'; c.font = '600 21px Arial, Helvetica, sans-serif'; c.textBaseline = 'middle';
    c.fillText('MSHA IC-293/1   SAE 100R2AT', 12, H * 0.5);
  });
  const t = base.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.needsUpdate = true;
  MNU = new THREE.MeshStandardMaterial({ map: t, roughness: 0.6, metalness: 0 });
  MNU.name = 'lp12-boyau-nu';
  return MNU;
}

/** Boyau de caoutchouc rouge (refoulement de la pompe Fill-Rite, ph18). */
let MROUGE = null;
function matRouge() {
  if (MROUGE) return MROUGE;
  MROUGE = new THREE.MeshStandardMaterial({ color: 0x9b1c1c, roughness: 0.55, metalness: 0 });
  MROUGE.name = 'lp12-boyau-rouge';
  return MROUGE;
}

// ------------------------------------------------------------------------------------------ éléments de boyau

const longueur = (pts) => new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal').getLength();

/** Vue F001 : ses tracés sont rangés à part dans trajets.js. */
let POSE = '';
const cleDe = (nom) => nom + POSE;

/**
 * Raccord serti (jupe moletée et écrou tournant six-pans) au bout d'un boyau, de rayon r, posé en p, la jupe
 * vers dir (direction du boyau en partant du raccord).
 */
function sertis(api, p, dir, r, mat = 'steel') {
  const { S } = api;
  const g = S.group(
    S.at(S.nut(r * 2.9, r * 1.1, 'zinc'), [0, r * 0.55, 0]),
    S.at(S.cyl(r * 1.05, r * 0.6, 'zinc', { seg: 12 }), [0, r * 1.35, 0]),
    S.at(S.cyl(r * 1.28, r * 2.6, mat, { seg: 14 }), [0, r * 2.95, 0]),
  );
  return oriente(g, p, dir);
}

/**
 * Boyau complet : tube (nu, sous gaine PROTEC ou sous gaine spiralée), raccords aux deux bouts orientés selon la
 * courbe. fourreau : gaine seule (les boyaux qu'elle porte sont dessinés à part). pts : points de passage du centre, du premier orifice au dernier. Garde la trace (points et rayon) pour
 * le contrôle des interférences.
 */
function boyau(api, nom, pts0, r, { gaine = 'nu', raccords = [true, true], radial, courbure, brut = false, fourreau = false } = {}) {
  const { S } = api;
  // (tracé assoupli : au moins huit rayons de courbure, droit dans l'axe du raccord aux deux bouts, voir souple.js)
  const pts = brut ? pts0 : assouplir(pts0, r, { tete: Math.max(4.6, 5 * (gaine === 'protec' ? 0.85 : 1)) * r, courbure: courbure ?? (gaine === 'spirale' ? 4.9 : 8.5), cle: fourreau ? '' : cleDe(nom) });
  const g = S.group();
  const L = longueur(pts);
  const rad = radial ?? (r < 0.011 ? 8 : r < 0.02 ? 10 : 12);
  const mat = gaine === 'protec' ? matProtec(L) : fourreau ? 'plastic' : gaine === 'spirale' ? 'hose' : r >= 0.01 ? matNu() : 'hose';
  const t = tubeSouple(pts, r, { radial: rad, motif: mat === MNU ? MOTIF_NU : 0 });
  const m = S.tube([pts[0], pts.at(-1)], r, typeof mat === 'string' ? mat : 'hose', { seg: 1, radial: 3, ends: 'none' });
  m.geometry.dispose();
  m.geometry = t.geo;
  if (typeof mat !== 'string') m.material = mat;
  m.userData.trace = { nom, cle: pts.infos?.cle || '', pts, r: gaine === 'spirale' ? r * 1.2 : r, infos: pts.infos, fourreau };
  g.add(m);
  if (gaine === 'spirale') g.add(spirale(api, t.courbe, r));
  const c = t.courbe;
  const rr = gaine === 'protec' ? r * 0.85 : r;
  if (raccords[0]) g.add(sertis(api, c.getPointAt(0).toArray(), c.getTangentAt(0).toArray(), rr));
  if (raccords[1]) g.add(sertis(api, c.getPointAt(1).toArray(), c.getTangentAt(1).multiplyScalar(-1).toArray(), rr));
  return g;
}

/**
 * Boyau d'un seul tenant entre deux prises (centre de la face de l'orifice, direction de sortie) : adaptateur, écrou, coude
 * au besoin (versA, versB : direction voulue à la sortie) et douille sertie à chaque bout, boyau dans l'axe.
 */
function relier(api, nom, A, B, via, r, { gaine = 'nu', radial, ...o } = {}) {
  const { pts, objets } = branche(A, B, via, r, { rr: gaine === 'nu' ? r : r * 0.85, cle: cleDe(nom), ...o });
  const g = boyau(api, nom, pts, r, { gaine, raccords: [false, false], radial, brut: true });
  g.add(...objets);
  return g;
}

/** Gaine spiralée en polyéthylène noir (bande hélicoïdale) autour d'une courbe, rayon intérieur r. */
function spirale(api, curve, r) {
  const L = curve.getLength();
  const pasH = r * 0.95;                       // pas de l'hélice
  const tours = L / pasH;
  const n = Math.max(24, Math.round(tours * 14));
  const fr = curve.computeFrenetFrames(Math.max(8, Math.round(L / 0.02)), false);
  const pts = [];
  const R = r * 1.08;
  const ns = fr.tangents.length - 1;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const j = Math.min(ns, Math.round(u * ns));
    const p = curve.getPointAt(u);
    const a = u * tours * Math.PI * 2;
    pts.push(p.clone().addScaledVector(fr.normals[j], Math.cos(a) * R).addScaledVector(fr.binormals[j], Math.sin(a) * R));
  }
  const hel = new THREE.CatmullRomCurve3(pts, false, 'catmullrom', 0.5);
  const geo = new THREE.TubeGeometry(hel, n, r * 0.2, 5, false);
  // Bande aplatie : on écrase la section dans le sens radial (pas de l'hélice large, bord mince).
  return api.S.merged([new THREE.Mesh(geo)], 'plastic');
}

/** Collier à vis sans fin (zingué) autour d'un boyau de rayon r, en p, axe du boyau dir. */
function collier(api, p, dir, r) {
  const { S } = api;
  const g = S.group(S.ring(r + 0.004, r - 0.0005, 0.012, 'zinc', { seg: 24 }));
  g.add(S.at(S.box(0.016, 0.012, 0.014, 'zinc', { r: 0.002 }), [r + 0.008, 0, 0]));
  g.add(S.at(S.cyl(0.0035, 0.024, 'zinc', { axis: 'z', seg: 8 }), [r + 0.015, 0, 0]));
  return oriente(g, p, dir);
}

/**
 * Lien de serrage noir serré sur les boyaux de g qui passent à moins de R de p dans le plan de normale dir : ruban de 8 mm tendu
 * sur l'enveloppe de leurs coupes (il suit donc les tracés calculés). À poser après les boyaux.
 */
function lien(api, g, p, dir, R) {
  const { S } = api, n = new THREE.Vector3(...dir).normalize(), o = new THREE.Vector3(...p);
  const a = new THREE.Vector3(0, 1, 0).cross(n); if (a.lengthSq() < 0.01) a.set(1, 0, 0); a.normalize();
  const b = n.clone().cross(a), C = [], q = new THREE.Vector3(), v = new THREE.Vector3();
  g.traverse((m) => {
    const t = m.userData.trace; if (!t || !m.isMesh) return;
    const c = new THREE.CatmullRomCurve3(t.pts.map((w) => new THREE.Vector3(...w)), false, 'centripetal'), N = 16 * (t.pts.length - 1);
    for (let i = 0, s0 = 0; i <= N; i++) {
      c.getPoint(i / N, q); const s1 = v.copy(q).sub(o).dot(n);
      if (i && s0 * s1 <= 0 && v.length() < R) C.push([v.dot(a), v.dot(b), t.r]);
      s0 = s1;
    }
  });
  if (C.length < 2) return S.group();
  // Enveloppe convexe des cercles (ruban : bord intérieur sur les boyaux, 2 mm d'épaisseur).
  const P = C.flatMap(([x, y, r]) => Array.from({ length: 18 }, (_, k) => [x + r * Math.cos(k * Math.PI / 9), y + r * Math.sin(k * Math.PI / 9)])).sort((u, w) => u[0] - w[0] || u[1] - w[1]);
  const tour = (l) => { const h = []; for (const w of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (w[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (w[0] - h.at(-2)[0]) <= 1e-9) h.pop(); h.push(w); } return h.slice(0, -1); };
  const H = [...tour(P), ...tour([...P].reverse())], cx = H.reduce((e, w) => e + w[0], 0) / H.length, cy = H.reduce((e, w) => e + w[1], 0) / H.length;
  const pos = [], idx = [], K = H.length;
  H.forEach(([x, y], i) => {
    const [x0, y0] = H[(i + K - 1) % K], [x1, y1] = H[(i + 1) % K], l = Math.hypot(x1 - x0, y1 - y0) || 1, nx = (y1 - y0) / l, ny = (x0 - x1) / l;
    for (const [e, w] of [[-0.0005, -0.004], [0.002, -0.004], [0.002, 0.004], [-0.0005, 0.004]]) { v.copy(o).addScaledVector(a, x + nx * e).addScaledVector(b, y + ny * e).addScaledVector(n, w); pos.push(v.x, v.y, v.z); }
    for (let k = 0; k < 4; k++) { const e = 4 * i + k, f = 4 * i + (k + 1) % 4, e1 = 4 * ((i + 1) % K) + k, f1 = 4 * ((i + 1) % K) + (k + 1) % 4; idx.push(e, e1, f, f, e1, f1); }
  });
  let geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo = geo.toNonIndexed(); geo.computeVertexNormals();
  const m = S.box(0.01, 0.01, 0.01, 'plastic'); m.geometry.dispose(); m.geometry = geo;
  // Tête du lien, au point le plus haut.
  const s = H.reduce((e, w) => (a.y * w[0] + b.y * w[1] > a.y * e[0] + b.y * e[1] ? w : e)), k = Math.hypot(s[0] - cx, s[1] - cy) || 1;
  const tete = S.at(S.box(0.012, 0.006, 0.01, 'plastic'), [0, 0, 0]);
  tete.position.copy(o).addScaledVector(a, s[0] + 0.004 * (s[0] - cx) / k).addScaledVector(b, s[1] + 0.004 * (s[1] - cy) / k);
  tete.quaternion.setFromUnitVectors(Yv, v.set(0, 0, 0).addScaledVector(a, (s[0] - cx) / k).addScaledVector(b, (s[1] - cy) / k).normalize());
  return S.group(m, tete);
}

/** Point du boyau à une fraction de sa longueur et sa tangente (pour poser colliers et liens). */
function surCourbe(pts, u) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  return [c.getPointAt(u).toArray(), c.getTangentAt(u).toArray()];
}

/** Adaptateur droit (six-pans et mamelon) vissé dans un orifice p, sortant selon dir ; renvoie [objet, bout]. */
function adaptateur(api, p, dir, r, L = 0.035, m = 'zinc') {
  const { S } = api;
  const o = S.group(
    S.at(S.nut(r * 2.6, L * 0.4, m), [0, L * 0.2, 0]),
    S.at(S.cyl(r * 0.95, L * 0.45, m, { seg: 12 }), [0, L * 0.62, 0]),
    S.at(S.nut(r * 2.3, L * 0.2, m), [0, L * 0.92, 0]),
  );
  return [oriente(o, p, dir), add(p, mul(unit(dir), L))];
}

/** Coude à 90° en acier (raccord orientable) de p selon d1 puis d2 ; renvoie [objet, bout]. */
function coude(api, p, d1, d2, R, r, m = 'zinc') {
  const { S } = api;
  d1 = unit(d1); d2 = unit(d2);
  const c = add(p, mul(d1, R));
  const pts = [];
  for (let i = 0; i <= 8; i++) {
    const t = (i / 8) * (Math.PI / 2);
    pts.push(add(c, add(mul(d1, -R * Math.cos(t)), mul(d2, R * Math.sin(t)))));
  }
  const fin = add(c, mul(d2, R));
  const g = S.group(S.tube(pts, r, m, { seg: 10, radial: 12, ends: 'none' }));
  g.add(oriente(S.nut(r * 2.5, r * 1.3, m), add(p, mul(d1, r * 0.65)), d1));
  g.add(oriente(S.nut(r * 2.5, r * 1.3, m), add(fin, mul(d2, -r * 0.65)), d2));
  return [g, fin];
}

/** Passe-tôle en caoutchouc (traversée d'une tôle horizontale) pour un boyau de rayon r, en p. */
function passeTole(api, p, r) {
  const { S } = api;
  return S.group(S.at(S.lathe([[r, -0.012], [r + 0.012, -0.012], [r + 0.012, -0.004], [r + 0.02, -0.004], [r + 0.02, 0.004], [r + 0.012, 0.004], [r + 0.012, 0.012], [r, 0.012]], 'rubber', { seg: 20 }), p));
}

// ------------------------------------------------------------------------------------------ chemins communs
// Allées du faisceau des pompes dans le couloir entre le flanc droit du cadre et le caisson [y, z] (voir la section 6).
const C = { pilP1: [0.44, 0.515], refP1: [0.5, 0.515], retP1: [0.545, 0.515], refP2: [0.59, 0.515], drainP1: [0.535, 0.585], drainP2: [0.575, 0.585], pilP2: [0.615, 0.585] };
const cl = (k, x) => [x, C[k][0], C[k][1]];
// Descente derrière le bord arrière du plancher (x = 0,50) : x et z de la chute de chaque boyau.
const CHUTE = { refP1: [0.44, 0.565], retP1: [0.4, 0.58], refP2: [0.46, 0.69], drainP2: [0.4, 0.655], drainP1: [0.4, 0.5], pilP1: [0.36, 0.605], pilP2: [0.43, 0.735] };
/** Du bord du plancher au couloir : chute, puis allée vers l'avant. */
const descente = (k) => {
  const [x, z] = CHUTE[k], [y, zc] = C[k];
  return [[x, YD + 0.05, z], [x, YD - 0.16, z], [x, y + 0.13, (z + zc) / 2], [x + 0.13, y, zc]];
};
/** Départ des deux boyaux de la foreuse qui vont de la cassette à la plaque de raccords rapides (section 6). */
const DEPART_REFP1 = [[XM - 0.16, YM + 0.24, 0.585], ...descente('refP1'), cl('refP1', 0.8), cl('refP1', 1.9), [2.05, 0.46, 0.518], [2.25, 0.4, 0.54]];
/** Eau de la triplex : du té inox au flanc droit de la dalle du bras. */
const CHEMIN_EAU = [[1.66, 1.3, 0.93], [1.74, 1.13, 0.85], [1.76, YD + 0.03, 0.68], [1.85, YD + 0.075, 0.55], [1.96, YD + 0.06, 0.52], [2.1, 1.05, 0.505], [2.3, 1.06, 0.505], [2.88, 1.065, 0.505], [2.95, 1.17, 0.6], [3.08, 1.215, 0.7], [3.24, 1.13, 0.705]];
const DEPART_RETP1 = [...descente('retP1'), cl('retP1', 0.8), cl('retP1', 1.9), [2.05, 0.5, 0.56], [2.25, 0.43, 0.585]];
const DEPART_PILP1 = [[XM - 0.1, YM + 0.24, 0.47], [XM - 0.28, YM + 0.12, 0.56], ...descente('pilP1'), cl('pilP1', 0.8), cl('pilP1', 1.92), [2.06, 0.38, 0.59], [2.25, 0.36, 0.606]];

// =========================================================================================== cassette
export function boyauxCassette(api) {
  const { S } = api;
  const g = S.group();
  g.name = 'boyaux-cassette';
  g.userData.l24 = true;
  const B = (...a) => { const o = boyau(api, ...a); g.add(o); return o; };

  const R = (...a) => { const o = relier(api, ...a); g.add(o); return o; };

  // Pompes en tandem : le plan hydraulique (feuille P001) donne l'aspiration de 2-1/2 po NPT à la pompe 44 (50 gal/min,
  // détection de charge) et celle de 1-1/2 po à la pompe 47 (rotation) ; ph06, ph07 et ph08 montrent le gros coude
  // en caoutchouc et le boyau Continental sous la pompe du bout. La pompe du bout (p2_* de moteur-pompes.js) est
  // donc la 44 et celle contre la cloche (p1_*) la 47.
  // ---- 1. Aspiration de la pompe de rotation 47 (1-1/2 po) : du coude sous la pompe au manchon bas de la face arrière du
  // réservoir le plus près du flanc (aspiration2), sous gaine spiralée ; elle reste à droite de l'aspiration de la 44.
  R('aspiration P47', PM.p1_aspiration, PR.aspiration2, [[1.08, 1.175, 0.49], [1.35, 1.17, 0.47], [1.6, 1.18, 0.53], [1.8, 1.205, 0.65]], 0.031, { gaine: 'spirale', optA: { adapt: false }, optB: { adapt: false } });

  // ---- 2. Aspiration de la pompe de forage 44 (2-1/2 po) : boyau Continental à liseré rouge, du coude en caoutchouc sous
  // la pompe au manchon de la face arrière du réservoir le plus près de l'axe (aspiration1) ; deux colliers à chaque bout.
  {
    const a = PM.p2_aspiration.p.toArray(), b = PR.aspiration1.p.toArray();
    const pts = assouplir([add(a, [0, 0, 0.012]), add(a, [0, 0, -0.1]), [a[0] + 0.1, a[1] - 0.008, 0.36], [1.1, 1.066, 0.265], [1.45, 1.064, 0.3], [1.68, 1.12, 0.46], [b[0] - 0.12, b[1], b[2]], [b[0] + 0.026, b[1], b[2]]], 0.041, { tete: 0.07, cle: 'aspiration P44' });
    g.add(boyau(api, 'aspiration P44', pts, 0.041, { raccords: [false, false], radial: 16, brut: true }));
    // Liseré rouge du boyau Continental sur le dessus.
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    const lis = [];
    for (let i = 0; i <= 60; i++) lis.push(c.getPointAt(0.015 + (0.97 * i) / 60).add(new THREE.Vector3(0, 0.0375, 0)).toArray());
    g.add(S.tube(lis, 0.006, 'red', { seg: 90, radial: 6, ends: 'none' }));
    for (const u of [0.018, 0.036, 0.968, 0.986]) g.add(collier(api, ...surCourbe(pts, u), 0.0415));
  }

  // ---- 3. Pression P1 filtrée : sortie du filtre 48 (filtre noir à cartouche) vers l'entrée P du bloc à trois
  // sections (32), boyau 3/4 po sous PROTEC.
  R('P1 filtre 48 → bloc 32 P', PR.filtreSortie, PP['bloc3.P'], [[1.965, 1.36, 0.66], [1.86, 1.3, 0.56], [1.7, 1.4, 0.45], [1.585, 1.56, 0.38]], 0.017, { gaine: 'protec', versA: [0, -1, 0] });

  // ---- 4. Retour du bloc 32 (T) vers l'entrée du refroidisseur 39 : ligne de retour T7 du plan, 3/4 po sous PROTEC.
  R('bloc 32 T → refroidisseur 39', PP['bloc3.T'], PR.refroidisseurEntree, [[1.56, 1.45, 0.42], [1.66, 1.4, 0.55], [1.86, 1.46, 0.63], [1.945, 1.62, 0.7]], 0.017, { gaine: 'protec', versB: [0, -1, 0] });

  // ---- 5. Moteur hydraulique de la pompe triplex (moteur « Water » 28) : orifices A et B vers les orifices A
  // (raccords de face, côté moteur) des sections 1 et 2 du bloc 32 (plan, ph24) ; les boyaux passent sous la plaque
  // des distributeurs puis remontent devant le bloc. Drain du moteur vers le piquage de retour du réservoir.
  R('moteur 28 B → bloc 32 section 1 A', PM.mh_B, PP['bloc3.1.A'], [[1.7, 1.55, 0.6], [1.69, 1.42, 0.36], [1.69, 1.34, 0.1], [1.56, 1.31, -0.03], [1.4, 1.36, 0.0], [1.37, 1.5, 0.03]], 0.0135, { gaine: 'protec' });
  R('moteur 28 A → bloc 32 section 2 A', PM.mh_A, PP['bloc3.2.A'], [[1.83, 1.1, 0.62], [1.78, 1.14, 0.42], [1.73, 1.25, 0.22], [1.6, 1.28, 0.1], [1.42, 1.32, 0.09], [1.37, 1.48, 0.1]], 0.013, { versA: [0.1, 0, -1] });
  R('moteur 28 drain → retour réservoir', PM.mh_drain, PR.retour, [[1.6, 1.55, 0.64], [1.7, 1.68, 0.6], [2.0, 1.71, 0.6], [2.25, 1.73, 0.58]], 0.007, { versB: [-1, 0, 0.1] });

  // ---- 5b. Banc de positionnement (16) : pression P et retour T en parallèle avec le distributeur des pattes (6), pilotage LS
  // avec le bloc 32 (plan P002) ; les trois lignes passent dans la gaine spiralée de la plaque vers le bras et en
  // ressortent derrière la tour.
  {
    const dans = (dy, dz) => GAINES.banc.map((p) => add(p, [0, dy, dz]));
    R('pattes P → banc P (P2)', PP['pattes.P'], PP['banc.P'], [[1.565, YD + 0.12, -0.2], [1.6, YD + 0.03, -0.08], ...dans(0.012, 0.01), [3.11, YD + 0.29, 0.34], [3.09, YS + 0.075, 0.47]], 0.011);
    R('pattes T → banc T (T4, T5)', PP['pattes.T'], PP['banc.T'], [[1.565, YD + 0.12, -0.12], [1.62, YD + 0.03, -0.04], ...dans(-0.012, 0.01), [3.12, YD + 0.262, 0.32], [3.08, YS + 0.035, 0.44]], 0.011);
    R('bloc 32 LS → banc LS', PP['bloc3.LS2'], PP['banc.LS'], [[1.48, 1.77, 0.02], [1.46, 1.5, -0.02], [1.5, 1.12, 0.02], ...dans(0.004, -0.015), [3.12, YD + 0.35, 0.36], [3.2, YS + 0.24, 0.46]], 0.007, { versA: [-1, 0, -0.5] });
  }

  // ---- 6. Faisceau des pompes. Les boyaux passent par-dessus les pompes et la cloche, descendent derrière le bord
  // arrière du plancher et le caisson, à l'extérieur du flanc droit du cadre (ph06), et filent vers l'avant dans le
  // couloir entre le flanc et le caisson, sous la bande des boyaux du porteur qui sortent du flanc :
  //   - refoulement de la pompe 44 (pompe du bout) → entrée du filtre 48 : remonte à travers le plancher
  //     (passe-tôle) derrière le moteur de la triplex ;
  //   - drains des deux pompes → té du bloc drain (51) devant le réservoir → orifice latéral de la tête de filtre
  //     avant (40B) : remontent devant le plancher, dans le vide entre le flanc du cadre et le câble du porteur ;
  //   - pilotage LS de la pompe 44 → prise LS du bloc 32 : traversée du plancher (passe-tôle) ;
  //   - refoulement et pilotage de la pompe 47 (contre la cloche) : au ras du bas du cadre jusqu'à la plaque de raccords
  //     rapides de la foreuse (boyauxTete).
  // Allées fixes dans le couloir (ordre constant de bout en bout) : deux colonnes, intérieure z = 0,515 (refoulements
  // et pilotage de la 47, de bas en haut) et extérieure z = 0,585 (drains et pilotage LS, de bas en haut). Les boyaux qui
  // sortent les premiers vers le haut (LS, puis refoulement 44, puis drains) sont en haut de leur colonne.
  R('refoulement P44 → filtre 48', PM.p2_refoulement, PR.filtreEntree, [[XM - 0.12, YM + 0.36, 0.67], [XM - 0.26, YM + 0.2, 0.68], ...descente('refP2'), cl('refP2', 0.75), cl('refP2', 1.5), [1.67, 0.7, 0.515], [1.7, 0.88, 0.52], [1.7, 1.0, 0.52],
    [1.74, 1.09, 0.56], [1.85, 1.2, 0.68], [1.85, 1.36, 0.79]], 0.022, { gaine: 'protec', versB: [0, -1, 0], garde: [10] });
  g.add(passeTole(api, [1.7, YD + 0.0045, 0.52], 0.022));   // (collerette sur le plancher, corps dans le trou)
  {
    // 6b — drains P44 et P47 → té du bloc drain → tête de filtre avant (côté).
    const te = [2.53, 1.32, 0.57];
    // (le drain de l'allée la plus haute remonte le premier : drainP2 en x = 2,085, drainP1 en x = 2,135)
    [['drainP1', PM.p1_drain, 2.135, [[XM - 0.28, YM + 0.02, 0.47], [0.44, YM - 0.15, 0.5]]], ['drainP2', PM.p2_drain, 2.085, [[XM - 0.26, YM + 0.02, 0.73], [0.43, YM - 0.14, 0.67]]]].forEach(([nom, A, xr, debut], k) => {
      const via = [...debut, ...descente(nom), cl(nom, 0.8), cl(nom, 1.9), [xr, 0.72, 0.51], [xr, 0.9, 0.512], [xr + 0.09, 0.99, 0.55 + k * 0.035],
        [2.42, 1.0, 0.55 + k * 0.035]];
      R(`drain P${k ? 44 : 47} → bloc drain`, A, priseDe(add(te, [0, -0.025, k ? 0.02 : -0.02]), [0, -1, 0]), via, 0.0135, { gaine: 'protec' });
    });
    g.add(S.at(S.box(0.04, 0.05, 0.08, 'zinc', { r: 0.004 }), te));
    R('bloc drain → tête de filtre 40B', priseDe(add(te, [0, 0.025, 0]), [0, 1, 0]), PR.teteAvantCote, [[2.55, 1.5, 0.6], [2.6, 1.62, 0.72]], 0.0135, { gaine: 'protec' });
  }
  {
    // 6c — pilotage LS de la pompe 44 → prise LS du bloc 32 (traversée du plancher, le long du plancher).
    R('LS P44 → bloc 32', PM.p2_pilotage, PP['bloc3.LS'], [[XM - 0.15, YM + 0.3, 0.72], [XM - 0.29, YM + 0.12, 0.73], ...descente('pilP2'), cl('pilP2', 0.75), cl('pilP2', 1.3), [1.41, 0.75, 0.56], [1.42, 0.92, 0.55], [1.42, 1.008, 0.55],
      [1.44, 1.06, 0.46], [1.46, 1.012, 0.28], [1.46, 1.1, 0.03], [1.44, 1.4, 0.0], [1.43, 1.62, 0.03]], 0.007, { garde: [10], versA: [-1, 0, 0] });
    g.add(passeTole(api, [1.42, YD + 0.0045, 0.55], 0.007));
  }
  // Liens du faisceau dans le couloir.
  // (nappe aplatie entre le flanc du cadre, z ≈ 0,47, et le caisson rouge, z = 0,62)
  for (const x of [0.9, 1.3]) g.add(lien(api, g, [x, 0.528, 0.549], [1, 0, 0], 0.17));

  // ---- 7. Eau (plan P002). Le refoulement de la triplex (« TO HOLE ») va d'un seul tenant du té inox à la broche
  // (boyauxTete). Alimentation : boyau à collier de la douille cannelée au plancher ; il attend la conduite d'eau du
  // chantier, son bout, bouché, repose sur le plancher.
  {
    const A = PM.triplex_aspiration.p.toArray(), F = [1.71, YD + 0.0235, 0.56];
    const pts = [add(A, [-0.03, 0, 0]), add(A, [0.05, 0, 0]), [1.62, 1.15, 0.93], [1.715, 1.06, 0.86], [1.71, F[1], 0.72], F];
    B("eau : alimentation de la triplex", pts, 0.021, { raccords: [false, false] });
    // Douille, demi-raccord et bouchon.
    g.add(oriente(S.group(S.at(S.cyl(0.0235, 0.05, 'zinc', { seg: 18 }), [0, 0.0, 0]), S.at(S.nut(0.04, 0.016, 'zinc'), [0, 0.033, 0]), S.at(S.cyl(0.0225, 0.022, 'zinc', { seg: 18 }), [0, 0.05, 0])), F, [0, 0, -1]));
  }
  // ---- 8. Refoulement de la pompe à main Fill-Rite (P001 repère 5, montant avant de l'armoire) : ph18 montre son
  // boyau rouge qui monte le long du montant ; il traverse la cassette entre le bout de l'armoire et le poteau du
  // châssis, au-dessus des faisceaux, et entre par l'orifice latéral libre de la tête de filtre de retour arrière du
  // réservoir (remplissage filtré ; tracé estimé, le plan hydraulique ne montre pas la pompe de remplissage).
  {
    const o = relier(api, 'refoulement Fill-Rite → tête de filtre arrière', priseDe([2.66, YD + 0.553, -0.9], [-0.1, 0.94, 0.33]), PR.teteArriereCote, [[2.6, 1.7, -0.78], [2.56, 1.715, -0.5], [2.56, 1.715, 0.15], [2.48, 1.7, 0.36],
      [2.2, 1.69, 0.5], [1.985, 1.67, 0.62]], 0.012);
    o.traverse((c) => { if (c.isMesh && c.userData.trace) c.material = matRouge(); });
    g.add(o);
  }
  return g;
}

// =========================================================================================== tête et bras

// Orifices relevés sur les modèles du bras et du mât (coordonnées machine, direction de sortie du boyau).
const T20 = (20 * Math.PI) / 180;
const DIR_TETE_Y = [Math.sin(T20), Math.cos(T20), 0];              // +y local de la tête (support IMO, structure en L)
/** Orifices d'un vérin posé par verinAB (hydCylinder : orifices sur le +y local du fût). */
function orificesVerin(A, B, bore, ext) {
  const r = bore / 2, d = unit(sub(B, A)), len = Math.hypot(...sub(B, A));
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...d));
  const n = new THREE.Vector3(0, 1, 0).applyQuaternion(q).toArray();
  const fut = len * (1 - ext);
  return [r * 1.05, fut - r * 1.1].map((x) => ({ p: add(add(A, mul(d, x)), mul(n, r * 1.48)), d: n }));
}
// Vérin de levée du bras (P004, repère 13) et vérin d'inclinaison du mât (14) : plan médian du bras z = −0,31.
const ZB = -0.31;
const V13 = orificesVerin([3.12, 1.3, ZB], [3.62, 1.47, ZB], inch(5), 0.3);
const V14 = orificesVerin([3.28, 1.98, ZB], [4.71, 1.81, ZB], inch(4.5), 0.24);
// Vérin d'avance 3 × 41 po (P014, repère 9) dans le mât : fond vers l'arrière en TABLE_X − 1,15, tige ancrée à
// l'avant ; ses deux orifices sont groupés près du fond (orifice du fond et bloc du tube rigide), tournés vers la
// table (+y du mât = +z machine).
// Boyau de la section 1, orifice B, du banc de positionnement : il monte entre le dos du banc et le montant du bras, puis file vers l'avant.
const HAUT_1B = [[3.29, 1.44, 0.38], [3.38, 1.5, 0.365], [3.6, 1.46, 0.33], [3.9, 1.34, 0.3]];
const VFEED = (() => {
  const xf = TABLE_X - 1.15, r = inch(1.5), y = -0.015; // (FEED_Y de P014)
  return [xf + r * 1.05, xf + 0.1].map((x, i) => ({ p: mat3(x, y + (i ? 0.075 : r * 1.48 - 0.006), 0), d: matDir(0, 1, 0) })); // (6 mm : le raccord s'assoit sur le bossage du fût)
})();
// Moteur de rotation Rexroth AA6VM80 (P014, repère 22) sous le boîtier : orifices de travail A / B et drain
// sous le corps, régulation de cylindrée (headspeed) sur le flasque arrière.
// (chaque point est recalé sur la surface de la pièce : e = retrait le long de l'axe de l'orifice)
const surPiece = (p, d, e) => ({ p: add(surMat(p), mul(d, -e)), d });
const versAvant = matDir(1, 0, 0), versBas = matDir(0, 0, 1);   // axes du mât couché : vers l'avant, vers le bas
const MOT22 = {
  A: surPiece([4.36, 1.155, 0.665], versBas, 0.022),
  B: surPiece([4.36, 1.155, 0.735], versBas, 0.022),
  T3: surPiece([4.46, 1.155, 0.7], versBas, 0.009),
  HA: surPiece([4.585, 1.2, 0.675], versAvant, 0.002),
  HB: surPiece([4.591, 1.25, 0.725], versAvant, 0.002),
};
// Mandrin Boyles 12HH (P022, carter 8) et serre-tiges Boyles 12HH (P023) : orifices de manœuvre côté droit.
const CHUCK = surPiece([4.38, 1.6, 0.862], [0, 0, 1], 0.0105);
const CLAMP = (() => { const p = surMat([4.75, 1.47, 0.905]); return { p: [p[0], MAT.y + (MAT.x - p[0]) * Math.tan(MAT.pente), 0.8545], d: [0, 0, 1] }; })();
// Broche principale (P024, repère 17) : bout arrière, injection d'eau.
const BROCHE = surPiece([3.68, 1.615, 0.7], mul(versAvant, -1), 0.023);
// Bloc de contre-pilotage YGI du support IMO horizontal (P008, repère 7) : orifices V1 / V2 sur la face +z,
// C1 / C2 ajoutés sur la face avant ; moteur White (repère 10) : deux orifices.
// (orifices sur la face du bloc tournée vers l'arrière de la tête, P008)
const YGI8 = { V: [[4.787, 1.229, -0.447], [4.799, 1.261, -0.447]].map((p) => add(tete(p), [-0.0202, 0.0074, -0.026])), dV: [-Math.cos(T20), Math.sin(T20), 0] };
const WHITE8 = [{ p: tete([4.89, 1.226, -0.58]), d: [0.93, -0.36, 0] }, { p: tete([4.876, 1.187, -0.58]), d: [0.93, -0.36, 0] }];
// Swivel hydraulique SAE 06 à quatre voies (P004, repère 6) au centre de la première couronne.
const SWIVEL = [[4.751, 1.715, ZB], [4.783, 1.703, ZB], [4.815, 1.692, ZB], [4.847, 1.68, ZB]].map((p) => add(tete(p), mul(DIR_TETE_Y, 0.018)));
// Sélecteur 6/2 (P004, repère 15) : trois orifices sur le dessus.
const SELECT = SEL.dessus;
// Bloc YGI de la structure en L (P009, repère 25) : orifices sous le bloc.
const DIR_YGI9 = [-DIR_TETE_Y[0], -DIR_TETE_Y[1], 0];
const YGI9 = [[4.53, 1.862, 0.07], [4.562, 1.851, 0.07]].map((p) => add(tete(p), mul(DIR_YGI9, -0.017)));
// Passage des boyaux au centre de la plaque avant de la structure en L (couronne de 24 boulons).
const PASSAGE = tete([5.16, 1.5, ZB]);
// Boyaux des stingers (P014, repère 8) : bout avant de chacun, sur le mât.
// (supports des stingers de P014 : YS = 0,165 sur la face côté table, ZS = flanc des membrures + 0,02)
const STINGERS = [1, -1].map((s) => mat3(-MAST.L + 0.66, 0.165 + 0.045, s * (MAST.zc + MAST.cw / 2 + 0.02)));

// Plaque de raccords rapides de la foreuse (plan P001) : verticale, face avant vers la tête, contre le flanc droit
// de la dalle du bras. Repère [x0, y, z] du centre ; prises (nom, taille en seizièmes, mâle ou femelle).
const QPL = { x: 4.12, y: 1.055, z: 0.745, w: 0.25, h: 0.17 };
const PRISES = {
  clampM: [0.07, 0.045, 8], drainF: [-0.07, 0.045, 16], chuckF: [0.08, -0.01, 8],
  wlF: [0.0, -0.005, 12], wlM: [-0.08, -0.01, 12], hsF: [0.095, -0.06, 6], hsM: [0.05, -0.06, 6],
  feedF: [-0.035, -0.055, 16], feedM: [-0.095, -0.055, 16], rotF: [0.03, 0.04, 16], rotM: [-0.01, 0.045, 16],
};
/** Prise de la plaque de raccords rapides : face avant (vers la tête) ou arrière (vers la cassette). */
const prisePlaque = (k, face = 1) => { const [dz, dy] = PRISES[k]; return priseDe([QPL.x + (face > 0 ? 0.056 : -0.019), QPL.y + dy, QPL.z + dz], [face, 0, 0]); };
const prise = (k, face = 1) => { const [dz, dy] = PRISES[k]; return [QPL.x + face * 0.03, QPL.y + dy, QPL.z + dz]; };

export function boyauxTete(api, opts = {}) {
  // opts.suite (vue F001, position de forage) : la plaque et les lignes de la cassette jusqu'à la plaque sont
  // dessinées comme en transport, puis opts.suite(g, B) trace le reste pour la pose ; sans option : transport.
  const { S } = api;
  POSE = opts.suite ? ' (forage)' : '';
  const g = S.group();
  g.name = 'boyaux-tete';
  g.userData.l24 = true;
  const B = (...a) => { const o = boyau(api, ...a); g.add(o); return o; };
  const R = (...a) => { const o = relier(api, ...a); g.add(o); return o; };

  // ---- Plaque de raccords rapides : tôle, équerre boulonnée sur la dalle, prises traversantes à bouchon.
  {
    const { x, y, z, w, h } = QPL;
    g.add(S.box(0.01, h, w, M.gris, { r: 0.003, pos: [x, y, z] }));
    g.add(S.box(0.12, 0.01, 0.07, M.gris, { pos: [x - 0.06, y - h / 2 + 0.005, 0.645] }));
    for (const [k, [dz, dy, t]] of Object.entries(PRISES)) {
      const r = 0.006 + t * 0.0011;
      const p = [x, y + dy, z + dz];
      g.add(S.at(S.cyl(r * 1.25, 0.05, 'zinc', { axis: 'x', seg: 14 }), add(p, [0.015, 0, 0])));
      g.add(S.at(S.nut(r * 2.4, 0.014, 'zinc', { axis: 'x' }), add(p, [-0.012, 0, 0])));
      g.add(S.at(S.cyl(r * 1.45, 0.022, k.endsWith('M') ? 'steel' : 'zinc', { axis: 'x', seg: 14 }), add(p, [0.045, 0, 0])));
      // (le distributeur de forage, repère 54 du plan, n'est montré par aucune photo : ses lignes ne sont pas tracées, leurs
      // prises portent un bouchon à l'arrière de la plaque)
      if (!['rotF', 'rotM', 'hsF', 'drainF'].includes(k)) g.add(S.at(S.cyl(r * 1.05, 0.012, 'plastic', { axis: 'x', seg: 14 }), add(p, [-0.025, 0, 0])));
      if (k.startsWith('wl')) g.add(S.at(S.cyl(r * 1.5, 0.012, 'red', { axis: 'x', seg: 14 }), add(p, [0.06, 0, 0])));
    }
  }

  // ---- Lignes de la cassette jusqu'à l'arrière de la plaque : refoulement de la pompe 47 → ROTATION F, pilotage →
  // HEADSPEED F, eau de la triplex → bout arrière de la broche. Au ras du bas du cadre sous les moteurs de roue,
  // sous la chape du stabilisateur droit, remontée entre le bras du stabilisateur et son vérin, contre le flanc
  // droit de la dalle. Le retour ROTATION M revient vers le collecteur du bloc drain (té de boyauxCassette) le long
  // du flanc de la dalle et par-dessus la tablette du garde-boue.
  // (opts.remontee, vue F001 : [yx, xr] de la ligne de rotation, points du pilotage sous le cadre (pilBas), pour
  // passer entre le bras du stabilisateur droit abaissé et son vérin)
  const RM = opts.remontee || { rot: [0.71, 3.58], pil: [0.765, 3.69] };
  const bas = (z, yx, xr, yp) => [[2.35, 0.37, z], [2.94, 0.37, z], [3.0, 0.325, z], [3.48, 0.325, z], [3.52, 0.36, z], [xr - 0.02, 0.45, z + (0.535 - z) * 0.7],
    [xr, yx - 0.05, 0.535], [xr + 0.1, yx, 0.62], [xr + 0.2, yx + 0.01, yp], [xr + 0.26, 0.86, yp]];
  // Rotation : boucle fermée entre la pompe 47 et le moteur (plan P001, deux lignes de 1 po), d'un seul tenant de la pompe à
  // la plaque.
  R('rotation P47 → prise ROTATION F', PM.p1_refoulement, prisePlaque('rotF', -1), [...DEPART_REFP1, ...bas(0.53, ...RM.rot, 0.73).slice(1), [3.88, 0.98, QPL.z + PRISES.rotF[0]]], 0.022, { gaine: 'protec', versA: [-1, 0, -0.1] });
  R('prise ROTATION M → pompe 47 (retour)', PM.p1_retour, prisePlaque('rotM', -1), [...DEPART_RETP1, ...bas(0.575, RM.rot[0] + 0.045, RM.rot[1] - 0.045, 0.69).slice(1), [3.86, 1.0, QPL.z + PRISES.rotM[0]]], 0.022, { gaine: 'protec', versA: [-1, -1, 0] });
  R('pilotage P47 → prise HEADSPEED F', PM.p1_pilotage, prisePlaque('hsF', -1), [...DEPART_PILP1, [2.94, 0.36, 0.606], ...(RM.pilBas || bas(0.592, ...RM.pil, 0.78).slice(2)), [3.98, 0.98, QPL.z + PRISES.hsF[0]]], 0.008, { versA: [-1, 0, 0] });
  // Eau de la triplex (« TO HOLE », plan P002) : du té inox au plancher de la cassette, sous le réservoir, le long du flanc
  // droit de la dalle, jusqu'au bout arrière de la broche.
  if (!opts.suite) {
    R('eau triplex → broche (injection)', PM.triplex_refoulement, BROCHE, [...CHEMIN_EAU, [3.45, 1.1, 0.71], [3.56, 1.2, 0.72], [3.6, 1.45, 0.72]], 0.015);
  }
  // Drain du moteur de rotation (prise DRAIN T3 de la plaque) → bloc drain : il monte d'abord au-dessus des boyaux d'avance
  // et de la plaque, file vers l'arrière au-dessus de la tablette du garde-boue droit, en dehors de la remontée des
  // boyaux d'avance et de l'eau, puis redescend vers le bloc.
  R('prise DRAIN T3 → bloc drain', prisePlaque('drainF', -1), priseDe([2.55, 1.32, 0.57], [1, 0, 0]), [[3.9, 1.16, 0.74], [3.5, 1.19, 0.785], [3.1, 1.19, 0.78], [2.95, 1.22, 0.7], [2.8, 1.29, 0.6]], 0.017, { gaine: 'protec' });
  for (const x of [2.6, 3.2]) g.add(lien(api, g, [x, x < 3 ? 0.37 : 0.325, 0.56], [1, 0, 0], 0.13));
  if (opts.suite) { opts.suite(g, B); POSE = ''; return g; }

  // ---- Gros faisceau sous gaine spiralée (ph16, ph17) : de la face avant de la plaque, sous le boîtier et le
  // moteur de rotation, il boucle devant la tête près du sol et remonte sur le flanc droit, où les boyaux se
  // séparent vers le moteur de rotation, le mandrin et le serre-tiges.
  const E = w([4.66, 1.07, 1.0]);
  const faisceau = [[QPL.x + 0.09, QPL.y, QPL.z + 0.01], ...[[4.45, 1.06, 0.82], [4.9, 1.02, 0.85], [5.25, 0.9, 0.82], [5.4, 0.7, 0.75], [5.32, 0.56, 0.86], [5.1, 0.66, 0.98], [4.92, 0.92, 1.02]].map(w), E];
  // (la gaine commence là où les boyaux se rejoignent, à 25 cm de la plaque : leurs raccords restent visibles)
  g.add(boyau(api, 'gros faisceau (gaine spiralée)', faisceau.slice(1), 0.066, { gaine: 'spirale', raccords: [false, false], fourreau: true }));
  g.add(collier(api, faisceau[1], unit(sub(faisceau[2], faisceau[1])), 0.078));
  g.add(collier(api, E, unit(sub(E, faisceau[faisceau.length - 2])), 0.078));
  {
    const dE = unit(sub(E, faisceau[faisceau.length - 2]));
    const lignes = [
      ['ROTATION A', 'rotM', MOT22.A, 0.02, [[4.42, 1.06, 0.95], [4.24, 1.06, 0.8]], [-1, 0, 0.9]],
      ['ROTATION B', 'rotF', MOT22.B, 0.02, [[4.42, 1.05, 0.98]], [0.1, 0, 1]],
      ['DRAIN T3', 'drainF', MOT22.T3, 0.016, [[4.5, 1.08, 0.96]], [0.5, 0, 1]],
      ['HEADSPEED 1', 'hsF', MOT22.HA, 0.009, [[4.58, 1.19, 0.93], [4.66, 1.18, 0.8], [4.66, 1.2, 0.68]]],
      ['HEADSPEED 2', 'hsM', MOT22.HB, 0.009, [[4.6, 1.21, 0.95], [4.68, 1.19, 0.84], [4.66, 1.25, 0.74]]],
      ['CHUCK', 'chuckF', CHUCK, 0.012, [[4.5, 1.16, 1.0], [4.4, 1.35, 0.95]], [0, -1, 0.3]],
      ['CLAMP', 'clampM', CLAMP, 0.012, [[4.6, 1.12, 1.03], [4.74, 1.22, 1.0]], [0, -1, 0.3]],
    ].map(([n, pr, port, r, mid, vers]) => [n, pr, port, r, mid.map(surMat), vers]);
    lignes.forEach(([nom, pr, port, r, mid, vers], i) => {
      // Places à la sortie de la gaine (y, z), rangées comme les organes visés : les gros boyaux de rotation et le drain
      // d'un côté, les petits du headspeed et ceux du mandrin / serre-tiges, qui montent, de l'autre ; dans la gaine,
      // le même ordre resserré.
      const [du, dv] = [[0.0, -0.05], [0.0, -0.008], [0.01, 0.034], [0.035, -0.03], [0.04, 0.005], [0.04, 0.04], [0.01, 0.07]][i];
      // (décalages dans le plan perpendiculaire à l'axe de la gaine à sa sortie : u vers le haut, v vers la droite)
      const ua = unit([dE[1], -dE[0], 0]), ub0 = [ua[1] * dE[2] - ua[2] * dE[1], ua[2] * dE[0] - ua[0] * dE[2], ua[0] * dE[1] - ua[1] * dE[0]];
      const ub = ub0[2] < 0 ? mul(unit(ub0), -1) : unit(ub0), uu = ua[1] < 0 ? mul(ua, -1) : ua;
      const off = add(mul(uu, du - 0.018), mul(ub, dv - 0.01));
      const dans = faisceau.slice(1).map((p) => add(p, off));
      const sortie = add(E, add(mul(dE, 0.012), off));   // (au ras du collier : la plupart des boyaux repartent vers l'arrière)
      // Dans la gaine, le boyau suit l'axe du faisceau ; dessiné entier pour garder un seul objet par ligne.
      R(`tête : ${nom}`, prisePlaque(pr, 1), port, [...dans.slice(0, -1), sortie, ...mid], r, { versB: vers });
    });
  }
  { const dE = unit(sub(E, faisceau[faisceau.length - 2])); g.add(lien(api, g, add(E, mul(dE, 0.03)), dE, 0.08)); }

  // ---- Avance : deux boyaux 1 po sous PROTEC de la plaque (FEED F / M) vers les orifices du vérin d'avance, sous le
  // boîtier puis le long de la face de la table du mât (au-dessus du treillis), vers l'arrière.
  {
    const ports = [['FEED A (fond)', 'feedM', VFEED[0]], ['FEED B (tige)', 'feedF', VFEED[1]]];
    ports.forEach(([nom, pr, port], i) => {
      const a = prise(pr, 1);
      const zr = 0.665 + i * 0.045;
      // (coude à la prise, puis demi-tour sous la plaque : le boyau repart vers l'arrière le long de la dalle)
      const via = [[a[0] + 0.06, a[1] - 0.2, a[2] - 0.02], [4.0, 0.9 + i * 0.02, zr], [3.78, 1.02, zr],
        [3.68, 1.3, zr - 0.02], [3.65 + i * 0.05, 1.58, 0.57 + i * 0.03]];
      R(`tête : ${nom}`, prisePlaque(pr, 1), port, via, 0.02, { gaine: 'protec', versA: [0, -1, 0], versB: [0, -1, 0] });
    });
  }

  // Coudes à 90° sur les orifices du swivel (sous la tôle du dessus du support IMO), boyaux arrivant de l'arrière.
  const versArriere = [-Math.cos(T20), Math.sin(T20), 0];
  // Raccords droits à travers la fenêtre de la tôle de dessus du support IMO (P008), coudes vers l'arrière en
  // éventail (un boyau par plan), sous le dessus de la structure en L.
  const dirSw = (k) => unit(add(versArriere, [0, 0, (k - 1) * 0.35]));
  const boutsSwivel = SWIVEL.slice(0, 3).map((p, k) => {
    const [ad, b1] = adaptateur(api, p, DIR_TETE_Y, 0.008, 0.13);
    const [c, fin] = coude(api, b1, DIR_TETE_Y, dirSw(k), 0.016, 0.008);
    g.add(ad, c);
    return fin;
  });
  const priseSwivel = (k) => priseDe(boutsSwivel[k], dirSw(k));

  // ---- Banc de positionnement (panneau.js arrête ses boyaux devant le banc, sous la garde de lubrification du mât)
  // → fonctions de la tête : dip (section 2) → bloc YGI du support IMO horizontal (par la fente entre le bloc et la
  // joue) ; stinger / rallonge (6) → sélecteur 6/2 sur le bras ; rotation du mât (7) → swivel. Les boyaux
  // descendent sur la dalle, passent sous la glissière du mât, puis sous la tête vers la gauche, et remontent par
  // l'espace libre entre le bras et le mât.
  {
    const vers = [
      [1, 'A', [YGI8.V[0], YGI8.dV], 'YGI dip'], [1, 'B', [YGI8.V[1], YGI8.dV], 'YGI dip'],
      [5, 'A', [SELECT[0], [0, 1, 0]], 'sélecteur'], [5, 'B', [SELECT[1], [0, 1, 0]], 'sélecteur'],
      [6, 'A', [SWIVEL[0], DIR_TETE_Y], 'swivel'], [6, 'B', [SWIVEL[1], DIR_TETE_Y], 'swivel'],
    ];
    vers.forEach(([k, c, [port, d], nom], i) => {
      const [port1, ...r0] = [PP[`banc.${k + 1}.${c}`], ...CHEMIN_BANC(k, c)], zi = r0.at(-1)[2];
      const debut = [...r0, [4.2, r0.at(-1)[1] - 0.04, zi], [4.27, 1.21, zi - 0.02], [4.3, 1.08, zi - 0.05]];
      let suite;
      if (nom === 'YGI dip') {
        const zf = -0.433;
        // Nappe du côté gauche : les boyaux pendent sous la tête (ph18) avant de remonter.
        suite = [...[[4.42, 0.7, -0.15 - i * 0.03], [4.58, 0.42 + i * 0.03, -0.3 - i * 0.03], [4.72 + i * 0.012, 0.62, zf + 0.02 - i * 0.024], [4.76 + i * 0.035, 0.98, zf + i * 0.028], [4.77 + i * 0.035, 1.1, zf + i * 0.028]].map(w), add(port, add(mul(d, 0.14), [0, -0.03, i * 0.025]))];
      } else {
        // Remontée entre le bras et le mât (z ≈ 0), passage devant la garde du vérin d'inclinaison.
        const zc = 0.02 - (i - 2) * 0.022;
        const haut = [[4.33, 1.2, zc], [4.35, 1.6, zc], [4.36, 1.95 + (i - 2) * 0.015, zc - 0.05]].map(w);
        const zs = -0.475 - (i - 2) * 0.024;
        suite = nom === 'sélecteur'
          ? [...[[4.4, 0.72, -0.22 - (i - 2) * 0.03], [4.55, 0.51 - (i - 2) * 0.03, -0.34 - (i - 2) * 0.03], [4.5, 0.75, zs + 0.02], [4.32, 1.12, zs], [4.24, 1.45, zs]].map(w), [port[0] - 0.12, 1.64, zs + 0.03], [port[0] + 0.01, port[1] + 0.14, port[2] - 0.02]]
          : [...haut, [4.8, 1.95 + (i - 4) * 0.03, -0.15 + (i - 4) * 0.004], [4.9, 1.97 + (i - 4) * 0.03, -0.26 + (i - 4) * 0.03]];
      }
      R(`banc ${k + 1}${c} → ${nom}`, port1, nom === 'swivel' ? priseSwivel(i - 4) : priseDe(port, d), [...debut, ...suite], 0.011, nom === 'swivel' ? { optB: { adapt: false } } : {});
    });
    // Sélecteur, troisième orifice → swivel, troisième voie (sortie stinger / rallonge vers le mât).
    R('sélecteur → swivel', priseDe(SELECT[2], [0, 1, 0]), priseSwivel(2), [add(SELECT[2], [0.01, 0.16, -0.035]), [4.75, 1.99, -0.45], [4.88, 1.99, -0.3]], 0.011, { optB: { adapt: false } });
    g.add(S.at(S.cyl(0.011, 0.012, 'red', { seg: 10 }), add(SWIVEL[3], mul(DIR_TETE_Y, 0.006))));
  }

  // ---- Tiroirs 1 (longitudinal, vérins 4A / 4B du plan P002) et 4 (rotation de table : IMO SPH 18, réducteur 22,
  // moteur 24) : ces organes ne sont pas dessinés dans le modèle (ni dans le manuel GA035 ni sur les photos de la
  // position de transport) ; leurs boyaux suivent la dalle sous le mât et entrent, côté glissière, dans les trous de
  // la plaque perforée du support de boyaux de la glissière (P010 repère 4), vers l'avant où sont ces organes.
  {
    // Trous de la plaque perforée (relevés sur P010 posé par P004) : x, y sur l'axe du trou, z de la colonne ; normale.
    const nP = [0.989, -0.148, 0];
    const trou = (i, j) => [4.8138 + j * 0.00737, 1.6206 + j * 0.04945, i ? 0.177 : 0.217];
    const EP010 = 0.004;   // demi-épaisseur de la plaque
    [[0, 'A', trou(0, 3), 'longitudinal 4A / 4B'], [0, 'B', trou(0, 2), 'longitudinal 4A / 4B'],
      [3, 'A', trou(1, 1), 'rotation de table'], [3, 'B', trou(1, 0), 'rotation de table']].forEach(([k, c, h, nom]) => {
      // (raccord de cloison dans le trou de la plaque, écrou de l'autre côté)
      const r0 = CHEMIN_BANC(k, c), a = r0.at(-1);
      // (section 1, orifice B du dos : le montant du bras est à 5 cm ; coude vers le haut, le boyau passe entre les deux)
      const r1 = k === 0 && c === 'B' ? HAUT_1B : r0;
      R(`banc ${k + 1}${c} → ${nom} (support de boyaux P010)`, PP[`banc.${k + 1}.${c}`], priseDe(add(h, mul(nP, -EP010)), mul(nP, -1)), [...r1, [4.3, a[1] + 0.012, a[2]], [4.55, (a[1] + h[1]) / 2 + 0.02, (a[2] + h[2]) / 2]], 0.011, r1 === r0 ? {} : { versA: [0, 1, 0] });
      g.add(oriente(S.nut(0.026, 0.009, 'zinc'), add(h, mul(nP, EP010 + 0.0045)), nP));
    });
  }

  // ---- Tiroirs 3 (bras, vérin de levée 78 du plan P002 = P004 repère 13) et 5 (inclinaison du mât, vérin 79 = P004
  // repère 14) : boyaux entiers depuis les orifices A (dessus) et B (dos) du banc. Ils passent sous le mât au ras de la
  // dalle, remontent le long du flanc droit de la tour (ph18 : boyaux bridés en haut de la tour), entrent dans la tour
  // par-dessus le flasque pour le vérin de levée (orifices sous le bras) ; ceux du vérin d'inclinaison arrivent de
  // côté, sous sa garde, sur des coudes à 90° vissés dans les orifices du dessus du fût.
  {
    const ZV = ZB;
    // Départs : A coudé vers la gauche au-dessus des raccords B, B droit vers la gauche ; sous le mât.
    const xb = (k) => PP[`banc.${k + 1}.A`].p.x;
    const departA = (k) => { const x = xb(k); return [[x + 0.02, 1.36, 0.3], [x + 0.022, 1.3, 0.12]]; };
    const departB = (k) => { const x = xb(k); return [[x, 1.284, 0.12]]; };
    const Rc = 0.014;
    // Vérin de levée : coudes vers l'arrière (−x) sur les deux orifices.
    const [o13a, o13b] = V13;
    const [c13a, f13a] = coude(api, o13a.p, o13a.d, [-1, 0, 0], Rc, 0.011);
    const [c13b, f13b] = coude(api, o13b.p, o13b.d, [-1, 0, 0], Rc, 0.011);
    g.add(c13a, c13b);
    const arm = 2;
    R('banc 3B → vérin de levée (fond)', PP['banc.3.B'], priseDe(f13a, [-1, 0, 0]), [...departB(arm), [3.355, 1.32, -0.02], [3.27, 1.55, -0.065], [3.245, 1.85, -0.065], [3.14, 2.04, -0.07],
      [3.075, 2.08, -0.17], [3.07, 2.06, -0.275], [3.066, 1.9, -0.29], [3.068, 1.55, -0.296], [3.075, 1.46, -0.303]], 0.011, { optB: { adapt: false } });
    R('banc 3A → vérin de levée (tige)', PP['banc.3.A'], priseDe(f13b, [-1, 0, 0]), [...departA(arm), [3.4, 1.31, -0.03], [3.32, 1.55, -0.07], [3.30, 1.85, -0.075], [3.19, 2.05, -0.085],
      [3.1, 2.085, -0.2], [3.095, 2.06, -0.33], [3.093, 1.9, -0.335], [3.096, 1.62, -0.332], [3.14, 1.515, -0.318], [3.25, 1.505, -0.31]], 0.011, { versA: [0, 0, -1], optB: { adapt: false } });
    // Vérin d'inclinaison : coudes vers la droite (+z) sous la garde.
    const [o14a, o14b] = V14;
    const [c14a, f14a] = coude(api, o14a.p, o14a.d, [0, 0, 1], Rc, 0.011);
    const [c14b, f14b] = coude(api, o14b.p, o14b.d, [0, 0, 1], Rc, 0.011);
    g.add(c14a, c14b);
    const tilt = 4;
    R('banc 5B → vérin d\'inclinaison (fond)', PP['banc.5.B'], priseDe(f14a, [0, 0, 1]), [...departB(tilt), [3.47, 1.33, -0.03], [3.4, 1.6, -0.075], [3.37, 1.9, -0.08], [3.355, 2.05, -0.1],
      [f14a[0] + 0.001, f14a[1] + 0.01, -0.15]], 0.011, { optB: { adapt: false } });
    // (côté tige : il monte le long de la tour avec celui du fond, fait une boucle de débattement au-dessus de
    // l'articulation du vérin puis file sous le bord droit de la garde, tenu par deux colliers, jusqu'au coude ; ph18)
    const ax14 = (x) => 1.98 + ((x - 3.28) * (1.81 - 1.98)) / (4.71 - 3.28);
    const lg = (x) => [x, ax14(x) + 0.1, -0.18];
    const via5A = [...departA(tilt), [3.55, 1.31, -0.02], [3.47, 1.6, -0.07], [3.43, 1.9, -0.09], [3.45, 2.075, -0.13], [3.56, 2.1, -0.165],
      lg(3.75), lg(4.0), lg(4.2), [f14b[0] - 0.1, f14b[1] + 0.02, -0.17]];
    R('banc 5A → vérin d\'inclinaison (tige)', PP['banc.5.A'], priseDe(f14b, [0, 0, 1]), via5A, 0.011, { versA: [0, 0, -1], optB: { adapt: false } });
    for (const x of [3.85, 4.15]) g.add(collier(api, lg(x), unit(sub(lg(x + 0.01), lg(x - 0.01))), 0.011));
  }

  // ---- Swivel → structure en L : gaine spiralée sortant du passage central de la plaque avant (ph17), qui retombe
  // devant la tête et remonte vers le bloc YGI de la couronne de rotation du mât (P009) ; deux boyaux de 3/8 po.
  {
    const d0 = [Math.cos(T20), -Math.sin(T20), 0];
    const pts = [PASSAGE, add(PASSAGE, mul(d0, 0.12)), ...[[5.42, 1.2, -0.3], [5.42, 0.8, -0.22], [5.3, 0.62, -0.05], [5.0, 0.66, 0.06], [4.6, 0.85, 0.085], [4.46, 1.1, 0.085], [4.45, 1.45, 0.085], [4.45, 1.68, 0.085]].map(tete)];
    g.add(boyau(api, 'gaine du swivel (spiralée)', pts, 0.03, { gaine: 'spirale', raccords: [false, false], fourreau: true }));
    // (les deux boyaux sont dessinés entiers : ils partent de la face avant du swivel, derrière la plaque, et suivent la gaine)
    YGI9.forEach((p, i) => {
      const dz = i * 0.022 - 0.011, dans = pts.map((q) => add(q, [0, 0, dz]));
      R(`swivel → YGI rotation du mât ${i + 1}`, priseDe(add(PASSAGE, add(mul(d0, -0.328), [0, 0, dz * 2])), d0), priseDe(p, DIR_YGI9), dans, 0.009);
    });
  }

  // ---- Chaînes de retenue des boucles (ph16, ph17, ph18).
  g.add(chaine(api, w([4.93, 1.16, 0.97]), w([5.1, 0.68, 0.98]), 0.012));
  g.add(chaine(api, w([5.2, 1.22, -0.15]), w([5.32, 0.66, -0.06]), 0.012));
  return g;
}

/** Chaîne à maillons ronds entre deux points (flèche légère), maillon de fil d. */
function chaine(api, a, b, d) {
  const L = Math.hypot(...sub(b, a));
  const n = Math.max(4, Math.round(L / (d * 3.2)));
  const geos = [];
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n;
    const p = lerp(a, b, t);
    p[1] -= Math.sin(t * Math.PI) * L * 0.08;
    const dir = unit(sub(b, a));
    const geo = new THREE.TorusGeometry(d * 1.1, d * 0.28, 4, 10);
    geo.scale(1.4, 1, 1);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), new THREE.Vector3(...dir));
    const q2 = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), (i % 2) * Math.PI / 2);
    geo.applyQuaternion(q2).applyQuaternion(q).translate(...p);
    geos.push(new THREE.Mesh(geo));
  }
  return api.S.merged(geos, 'darkSteel');
}

// Orifices, bouts et outils de tracé, pour les boyaux de la position de forage (boyaux-forage.js, vue F001).
export const ORIFICES = { MOT22, CHUCK, CLAMP, BROCHE, VFEED, QPL, T20, EAU: PM.triplex_refoulement, CHEMIN_EAU };
export const OUTILS = { boyau, relier, priseDe, prisePlaque, collier, lien, oriente, adaptateur, coude, chaine, sertis, prise, surCourbe };
// Orifices du bras en transport (boyaux internes du bras, retracés pour la position de forage dans boyaux-forage.js).
export const ORIFICES_BRAS = { HAUT_1B, YGI8, SWIVEL, SELECT, YGI9, DIR_YGI9, PASSAGE, DIR_TETE_Y, ZB, orificesVerin, cheminBanc: CHEMIN_BANC, banc: (k, c) => PP[`banc.${k + 1}.${c}`], tete, w };
