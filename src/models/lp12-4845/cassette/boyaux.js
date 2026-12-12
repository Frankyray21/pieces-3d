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
//   - orifices : exports PORTS de moteur-pompes.js, refroidisseur.js et panneau.js, bouts des boyaux que ces
//     organes arrêtent, et orifices relevés sur les modèles du bras et du mât (P004, P008, P009, P010, P014,
//     P022, P023, P024 : moteurs orbitaux, blocs de contre-pilotage, swivel, sélecteur, vérins, moteur de
//     rotation, serre-tiges, mandrin).
// Cotes : diamètres extérieurs des boyaux d'après la taille du plan (boyau 2 tresses : 1 po ≈ Ø 44 mm sous gaine,
// 3/4 po ≈ Ø 34, 1/2 po ≈ Ø 26, 3/8 po ≈ Ø 20) ; cheminements relevés sur les photos à l'échelle des organes,
// estimés là où aucune photo ne montre le passage (dessous du plancher, intérieur du cadre).
import * as THREE from 'three';
import { CASSETTE, MAT, RAIL, inch } from '../dim.js';
import { M } from '../outils.js';
import { PORTS as PM } from './moteur-pompes.js';
import { PORTS as PR } from './refroidisseur.js';
import { PORTS as PP } from './panneau.js';
import { SEL } from '../parts/P004.js';

const YD = CASSETTE.y;               // dessus du plancher gris de la cassette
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
let MNU = null;
function matNu() {
  if (typeof document === 'undefined') return 'hose';
  if (MNU) return MNU;
  const base = toile('nu', 512, 64, (c, W, H) => {
    c.fillStyle = '#1d1e20'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#9a9b9d'; c.font = '600 22px Arial, Helvetica, sans-serif'; c.textBaseline = 'middle';
    c.fillText('MSHA IC-293/1   SAE 100R2AT', 12, H * 0.5);
  });
  const t = base.clone();
  t.wrapS = THREE.RepeatWrapping;
  t.repeat.set(4, 1);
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

/** Tube sur une courbe centripète (raccords sertis aux deux bouts si ends). */
function tubeCourbe(pts, r, material, { radial = 10, ends = true, pas = 1.8, endMaterial = 'steel' } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
  const L = curve.getLength();
  const n = Math.max(10, Math.min(160, Math.round(L / Math.max(r * pas, 0.012))));
  const geo = new THREE.TubeGeometry(curve, n, r, radial, false);
  const m = new THREE.Mesh(geo, typeof material === 'string' ? undefined : material);
  m.userData.materialName = typeof material === 'string' ? material : undefined;
  return { curve, mesh: m, L, ends, endMaterial };
}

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
 * courbe. pts : points de passage du centre, du premier orifice au dernier. Garde la trace (points et rayon) pour
 * le contrôle des interférences.
 */
function boyau(api, nom, pts, r, { gaine = 'nu', raccords = [true, true], radial } = {}) {
  const { S } = api;
  const g = S.group();
  const L = longueur(pts);
  const rad = radial ?? (r < 0.011 ? 8 : r < 0.02 ? 10 : 12);
  const mat = gaine === 'protec' ? matProtec(L) : gaine === 'spirale' ? 'hose' : r >= 0.01 ? matNu() : 'hose';
  const t = tubeCourbe(pts, r, mat, { radial: rad });
  const m = S.tube(pts, r, typeof mat === 'string' ? mat : 'hose', { seg: t.mesh.geometry.parameters.tubularSegments, radial: rad, ends: 'none' });
  // S.tube suit une Catmull-Rom « catmullrom » : on lui donne la géométrie centripète calculée ci-dessus.
  m.geometry.dispose();
  m.geometry = t.mesh.geometry;
  if (typeof mat !== 'string') m.material = mat;
  m.userData.trace = { nom, pts, r: gaine === 'spirale' ? r * 1.2 : r };
  g.add(m);
  if (gaine === 'spirale') g.add(spirale(api, t.curve, r));
  const c = t.curve;
  const rr = gaine === 'protec' ? r * 0.85 : r;
  if (raccords[0]) g.add(sertis(api, c.getPointAt(0).toArray(), c.getTangentAt(0).toArray(), rr));
  if (raccords[1]) g.add(sertis(api, c.getPointAt(1).toArray(), c.getTangentAt(1).multiplyScalar(-1).toArray(), rr));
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

/** Lien de serrage noir autour d'un groupe de boyaux (rayon englobant r), en p, axe dir. */
function lien(api, p, dir, r) {
  const { S } = api;
  const g = S.group(S.ring(r + 0.003, r, 0.008, 'plastic', { seg: 20 }));
  g.add(S.at(S.box(0.01, 0.008, 0.008, 'plastic'), [r + 0.006, 0, 0]));
  return oriente(g, p, dir);
}

/**
 * Lien de serrage serré autour d'une nappe aplatie de boyaux (ellipse de demi-axes ry selon y et rz selon z), en p,
 * le long de x : dans les couloirs étroits (entre le flanc du cadre et le caisson), le lien épouse la nappe.
 */
function lienNappe(api, p, ry, rz) {
  const { S } = api;
  const anneau = S.ring(1.03, 1, 0.008, 'plastic', { seg: 28 });
  anneau.scale.set(ry, 1, rz);
  const g = S.group(anneau, S.at(S.box(0.01, 0.008, 0.008, 'plastic'), [ry + 0.006, 0, 0]));
  g.rotation.z = Math.PI / 2;
  g.position.set(...p);
  return g;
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

// ------------------------------------------------------------------------------------------ bouts arrêtés par les organes
// Bouts des boyaux que panneau.js arrête (mêmes formules que dans ce fichier-là).
const B3 = { z0: 0.0, z1: 0.2, x0: 1.51, x1: 1.6, y0: YD + 0.48, y1: YD + 0.64, n: 3 };
const B3xc = (B3.x0 + B3.x1) / 2;
const BOUT_BLOC3_PRISE = [B3xc - 0.05, YD + 0.05, B3.z0];         // prise de pression (LS) du bloc à trois sections
const zB3 = (k) => B3.z0 + (k + 0.5) * ((B3.z1 - B3.z0) / B3.n);
// Banc de positionnement : bout et point précédent de chaque boyau arrêté par panneau.js (PORTS banc.k.boutA…).
const boutBanc = (k, c) => PP[`banc.${k + 1}.bout${c}`];
const avantBanc = (k, c) => PP[`banc.${k + 1}.avant${c}`];

// Bouts des boyaux du groupe moteur-pompes descendant au bord arrière du plancher (bout_faisceau) : un par boyau.
const XM = 0.75;
const FX = {
  refP1: { p: [XM - 0.31, YD - 0.16, 0.565], r: 0.029 },
  refP2: { p: [XM - 0.29, YD - 0.16, 0.69], r: 0.027 },
  drainP2: { p: [XM - 0.34, YD - 0.16, 0.64], r: 0.016 },
  drainP1: { p: [XM - 0.34, YD - 0.16, 0.52], r: 0.016 },
  pilP1: { p: [XM - 0.39, YD - 0.16, 0.605], r: 0.008 },
  pilP2: { p: [XM - 0.32, YD - 0.16, 0.735], r: 0.008 },
};

/** Bouts des lignes de la cassette que boyauxTete reprend (devant la cassette). */
const BOUT_REFP2 = [2.25, 0.41, 0.545], BOUT_PILP2 = [2.25, 0.36, 0.606], BOUT_EAU = [2.2, 1.055, 0.505];
/** Points de raccordement propres à ce fichier (coordonnées machine). */
export const PORTS = { bout_refP2: BOUT_REFP2, bout_pilP2: BOUT_PILP2, bout_eau: BOUT_EAU };

// =========================================================================================== cassette
export function boyauxCassette(api) {
  const { S } = api;
  const g = S.group();
  g.name = 'boyaux-cassette';
  g.userData.l24 = true;
  const B = (...a) => { const o = boyau(api, ...a); g.add(o); return o; };

  // Pompes en tandem : le plan hydraulique (feuille P001) donne l'aspiration de 2-1/2 po NPT à la pompe 44 (50 gal/min,
  // détection de charge) et celle de 1-1/2 po à la pompe 47 (rotation) ; ph06, ph07 et ph08 montrent le gros coude
  // en caoutchouc et le boyau Continental sous la pompe du bout. La pompe du bout (p2_* de moteur-pompes.js) est
  // donc la 44 et celle contre la cloche (p1_*) la 47.
  // ---- 1. Aspiration de la pompe de rotation 47 (1-1/2 po) : boyau sous gaine spiralée du bout laissé par le
  // groupe moteur-pompes jusqu'au manchon bas de la face arrière du réservoir (aspiration1), deux colliers.
  {
    const a = PM.bout_aspiration_p1, b = PR.aspiration1;
    const pts = [a, [a[0] + 0.1, a[1], a[2] + 0.01], [1.74, 1.215, 0.45], [1.86, 1.228, 0.57], [b[0] - 0.07, b[1], b[2]], b];
    g.add(boyau(api, 'aspiration P47', pts, 0.03, { gaine: 'spirale', raccords: [false, false] }));
    g.add(collier(api, [b[0] - 0.012, b[1], b[2]], [1, 0, 0], 0.033));
    g.add(collier(api, [b[0] - 0.03, b[1], b[2]], [1, 0, 0], 0.033));
  }

  // ---- 2. Aspiration de la pompe de forage 44 (2-1/2 po) : boyau Continental à liseré rouge, du bout du
  // groupe moteur-pompes (douille en x = 1,615) au manchon haut de la face arrière du réservoir (aspiration2).
  {
    const a = [PM.bout_aspiration_p2[0] + 0.045, PM.bout_aspiration_p2[1], PM.bout_aspiration_p2[2]], b = PR.aspiration2;
    const pts = [a, [a[0] + 0.1, a[1] - 0.012, a[2] + 0.02], [1.8, 1.045, 0.4], [1.9, 1.05, 0.58], [1.95, 1.1, 0.645], [b[0] - 0.05, b[1], b[2]], b];
    const o = boyau(api, 'aspiration P44', pts, 0.041, { raccords: [false, false], radial: 16 });
    g.add(o);
    // Liseré rouge du boyau Continental sur le dessus.
    const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal');
    const lis = [];
    for (let i = 0; i <= 40; i++) lis.push(c.getPointAt(i / 40).add(new THREE.Vector3(0, 0.036, 0)).toArray());
    g.add(S.tube(lis, 0.007, 'red', { seg: 60, radial: 6, ends: 'none' }));
    for (const [p, d] of [[a, [1, 0, 0]], [add(b, [-0.02, 0, 0]), [1, 0, 0]]]) g.add(collier(api, add(p, mul(d, 0.012)), d, 0.042));
  }

  // ---- 3. Pression P1 filtrée : sortie du filtre 48 (filtre noir à cartouche) vers l'entrée P du bloc à trois
  // sections (32), boyau 3/4 po sous PROTEC.
  {
    const a = PR.filtreLateralSortie, b = PP['bloc3.boutP'];
    // (panneau.js arrête son boyau dirigé vers l'avant : celui-ci le prolonge sans rebrousser)
    const pts = [a, [a[0] - 0.005, a[1] - 0.03, a[2] - 0.005], [1.94, 1.26, 0.64], [1.78, 1.27, 0.5], [1.6, 1.24, 0.4], [b[0] + 0.035, b[1] + 0.004, b[2] + 0.003], b];
    B('P1 filtre 48 → bloc 32 P', pts, 0.014, { gaine: 'protec', raccords: [false, false] });
  }

  // ---- 4. Retour du bloc 32 (T) vers l'entrée du refroidisseur 39 (bout du boyau qui descend de son orifice
  // bas) : ligne de retour T7 du plan, 3/4 po sous PROTEC.
  {
    const a = PP['bloc3.boutT'], b = PR.refroidisseurEntreeBoyau;
    const pts = [a, [a[0] + 0.035, a[1] + 0.004, a[2] + 0.008], [1.68, 1.31, 0.45], [1.86, 1.33, 0.54], [b[0] - 0.012, b[1] - 0.06, b[2] - 0.012], b];
    B('bloc 32 T → refroidisseur 39', pts, 0.014, { gaine: 'protec', raccords: [false, false] });
    g.add(lien(api, ...surCourbe(pts, 0.9), 0.017));
  }

  // ---- 5. Moteur hydraulique de la pompe triplex (moteur « Water » 28) : orifices A et B vers les orifices A
  // (raccords de face, côté moteur) des sections 1 et 2 du bloc 32 (plan, ph24) ; les boyaux passent sous la plaque
  // des distributeurs puis remontent devant le bloc. Drain du moteur vers le piquage de retour du réservoir.
  {
    // (orifice A : le boyau part du bout de l'embout du raccord coudé posé par moteur-pompes.js, 1 cm sous bout_mh_A)
    const ports = [[0, PM.bout_mh_B, 'protec'], [1, add(PM.bout_mh_A, [0, -0.01, 0]), 'nu']];
    for (const [k, a, gaine] of ports) {
      const z = zB3(k), zm = z + 0.033;
      const pA = [B3.x0 - 0.035, B3.y0 + 0.11, z];
      const pts = k === 0
        ? [a, [a[0] - 0.012, a[1] + 0.035, a[2] - 0.045], [1.655, 1.6, 0.53], [1.68, 1.45, 0.4], [1.705, 1.38, 0.25], [1.69, 1.36, 0.1], [1.6, 1.345, -0.02], [1.44, 1.35, -0.02], [1.41, 1.45, z], [pA[0] - 0.07, pA[1], z], pA]
        : [a, [a[0], a[1] - 0.018, a[2]], [1.85, 1.05, 0.795], [1.845, 1.09, 0.69], [1.82, 1.135, 0.6], [1.8, 1.14, 0.52], [1.74, 1.16, 0.36], [1.715, 1.28, 0.2], [1.7, 1.31, 0.13], [1.58, 1.3, z - 0.033], [1.4, 1.31, z - 0.033], [1.38, 1.45, z], [pA[0] - 0.07, pA[1], z], pA];
      B(`moteur 28 ${k ? 'A' : 'B'} → bloc 32 section ${k + 1} A`, pts, 0.013, { gaine, raccords: [false, true] });
    }
    const a = PM.bout_mh_drain, b = add(PR.retour, [0, 0.003, 0]);
    const pts = [a, [a[0] + 0.006, a[1] + 0.017, a[2] - 0.04], [1.62, 1.665, 0.6], [1.75, 1.69, 0.59], [1.9, 1.685, 0.595], [2.05, 1.7, 0.6], [2.2, 1.7, 0.6], [2.36, 1.7, 0.58], [b[0], b[1] + 0.04, b[2]], b];
    B('moteur 28 drain → retour réservoir', pts, 0.007, { raccords: [false, true] });
  }

  // ---- 6. Faisceau des pompes (bout_faisceau, au bord arrière du plancher). Les boyaux descendent derrière le
  // caisson, à l'extérieur du flanc droit du cadre (ph06), et filent vers l'avant dans le couloir entre le flanc et
  // le caisson, sous la bande des boyaux du porteur qui sortent du flanc :
  //   - refoulement de la pompe 44 (pompe du bout) → entrée du filtre 48 : remonte à travers le plancher
  //     (passe-tôle) derrière le moteur de la triplex ;
  //   - drains des deux pompes → té du bloc drain (51) devant le réservoir → orifice latéral de la tête de filtre
  //     avant (40B) : remontent devant le plancher, dans le vide entre le flanc du cadre et le câble du porteur ;
  //   - pilotage LS de la pompe 44 → prise LS du bloc 32 : traversée du plancher (passe-tôle) ;
  //   - refoulement et pilotage de la pompe 47 (contre la cloche) : jusqu'au devant de la cassette, au ras du bas du
  //     cadre ; la suite
  //     (vers la plaque de raccords rapides de la foreuse) est dans boyauxTete.
  // Allées fixes dans le couloir (ordre constant de bout en bout) : deux colonnes, intérieure z = 0,515 (refoulements
  // et pilotage de la 47, de bas en haut) et extérieure z = 0,585 (drains et pilotage LS, de bas en haut) ; chaque
  // boyau quitte son bout, se décale en z à sa hauteur h (décalages étagés), descend dans sa colonne en x jusqu'à son
  // allée puis file vers l'avant. Les boyaux qui sortent les premiers vers le haut (LS, puis refoulement 44, puis
  // drains) sont en haut de leur colonne.
  const C = { pilP1: [0.44, 0.515], refP1: [0.5, 0.515], refP2: [0.58, 0.515], drainP1: [0.535, 0.585], drainP2: [0.575, 0.585], pilP2: [0.615, 0.585] };
  const XC = { pilP1: [0.36, 0.8], refP1: [0.44, 0.8], refP2: [0.52, 0.78], drainP1: [0.39, 0.76], drainP2: [0.435, 0.74], pilP2: [0.47, 0.72] };
  const NOM = new Map(Object.entries(FX).map(([k, f]) => [f, k]));
  const desc = (f) => {
    const k = NOM.get(f), [y, z] = C[k], [x, h] = XC[k], p = f.p;
    return [p, [p[0], p[1] - 0.05, p[2]], [p[0], h + 0.015, p[2]], [(p[0] + x) / 2, h, (p[2] + z) / 2], [x, h - 0.015, z], [x, y + 0.04, z], [x + 0.04, y, z]];
  };
  const cl = (k, x) => [x, C[k][0], C[k][1]];
  {
    // 6a — refoulement P44 → filtre 48 (1 po).
    const f = FX.refP2, b = PR.filtreLateralEntree;
    const pts = [...desc(f), cl('refP2', 0.75), cl('refP2', 1.55), [1.67, 0.6, 0.515], [1.7, 0.85, 0.52], [1.7, 1.0, 0.52],
      [1.74, 1.07, 0.56], [1.83, 1.07, 0.6], [1.87, 1.1, 0.66], b];
    B('refoulement P44 → filtre 48', pts, f.r, { gaine: 'protec', raccords: [false, false] });
    g.add(passeTole(api, [1.7, YD + 0.0045, 0.52], f.r));   // (collerette sur le plancher, corps dans le trou)
  }
  {
    // 6b — drains P44 et P47 → té du bloc drain → tête de filtre avant (côté).
    const te = [2.53, 1.32, 0.57];
    // (le drain de l'allée la plus haute remonte le premier : drainP2 en x = 2,085, drainP1 en x = 2,135)
    [[0, FX.drainP1, 'drainP1', 2.135], [1, FX.drainP2, 'drainP2', 2.085]].forEach(([k, f, nom, xr]) => {
      const pts = [...desc(f), cl(nom, 0.8), cl(nom, 1.9), [xr - 0.035, C[nom][0] + 0.008, 0.585], [xr - 0.012, C[nom][0] + 0.018, 0.53], [xr, 0.62, 0.51], [xr, 0.72, 0.51], [xr, 0.92, 0.512], [xr + 0.08, 0.975, 0.55 + k * 0.035],
        [2.45, 0.985, 0.55 + k * 0.035], [2.52, 1.12, 0.556 + k * 0.03], add(te, [0, -0.045, k ? 0.018 : -0.018])];
      B(`drain P${k ? 44 : 47} → bloc drain`, pts, f.r, { gaine: 'protec', raccords: [false, true] });
    });
    g.add(S.at(S.box(0.036, 0.05, 0.07, 'zinc', { r: 0.004 }), te));
    // (le raccord serti se visse au bout de l'écrou de l'adaptateur de la tête de filtre, 1 cm plus loin que l'orifice)
    const b = add(PR.teteFiltreAvantCote, [0.01, 0, 0]);
    const pts = [add(te, [0, 0.03, 0]), [2.53, 1.5, 0.595], [2.52, 1.66, 0.65], [2.5, 1.665, 0.75], [b[0] + 0.05, b[1], b[2]], b];
    B('bloc drain → tête de filtre 40B', pts, 0.018, { gaine: 'protec' });
  }
  {
    // 6c — pilotage LS de la pompe 44 → prise LS du bloc 32 (traversée du plancher, le long du plancher).
    const f = FX.pilP2, b = BOUT_BLOC3_PRISE;
    const pts = [...desc(f), cl('pilP2', 0.75), cl('pilP2', 1.36), [1.41, 0.75, 0.56], [1.42, 0.95, 0.55], [1.42, 1.008, 0.55], [1.425, 1.02, 0.52], [1.44, 1.012, 0.45], [1.46, 1.01, 0.25],
      [1.49, 1.01, 0.06], [b[0], 1.02, b[2] + 0.01], b];
    B('LS P44 → bloc 32', pts, f.r, { raccords: [false, false] });
    g.add(passeTole(api, [1.42, YD + 0.0045, 0.55], f.r));
  }
  {
    // 6d — refoulement P47 (1 po) et pilotage P47 : jusqu'au devant de la cassette (suite dans boyauxTete).
    for (const [nom, f, fin] of [['refP1', FX.refP1, BOUT_REFP2], ['pilP1', FX.pilP1, BOUT_PILP2]]) {
      const pts = nom === 'pilP1'
        ? [...desc(f), cl(nom, 0.8), cl(nom, 1.92), [1.98, 0.42, 0.56], [2.06, 0.36, 0.606], fin]
        : [...desc(f), cl(nom, 0.8), cl(nom, 1.9), [2.02, 0.49, 0.515], [2.12, 0.44, 0.525], fin];
      B(`${nom === 'refP1' ? 'refoulement' : 'pilotage'} P47 → tête`, pts, f.r, { gaine: nom === 'refP1' ? 'protec' : 'nu', raccords: [false, false] });
    }
  }
  // Liens du faisceau dans le couloir.
  // (nappe aplatie entre le flanc du cadre, z ≈ 0,47, et le caisson rouge, z = 0,62)
  for (const x of [0.9, 1.3]) g.add(lienNappe(api, [x, 0.528, 0.549], 0.11, 0.062));

  // ---- 7. Refoulement de la pompe triplex (eau, plan P002 : « TO HOLE ») : du bout du groupe moteur-pompes, sur le
  // plancher vers l'avant jusqu'au bord avant du plancher (suite dans boyauxTete, sous le réservoir).
  {
    const a = PM.bout_eau_refoulement;
    const fin = BOUT_EAU;
    const pts = [a, [a[0], a[1] - 0.012, a[2] - 0.06], [1.79, YD + 0.016, 0.575], [1.85, YD + 0.075, 0.55], [1.88, YD + 0.115, 0.54], [1.96, YD + 0.06, 0.52], [2.03, YD + 0.04, 0.51], [2.1, 1.05, 0.505], fin];
    B('eau triplex → tête', pts, 0.015, { raccords: [false, false] });
  }
  // ---- 8. Refoulement de la pompe à main Fill-Rite (P001 repère 5, montant avant de l'armoire) : ph18 montre son
  // boyau rouge qui monte le long du montant ; il traverse la cassette entre le bout de l'armoire et le poteau du
  // châssis, au-dessus des faisceaux, et entre par l'orifice latéral libre de la tête de filtre de retour arrière du
  // réservoir (remplissage filtré ; tracé estimé, le plan hydraulique ne montre pas la pompe de remplissage).
  {
    const b = add(PR.teteFiltreArriereCote, [-0.01, 0, 0]);   // (au bout de l'écrou de l'adaptateur)
    const pts = [[2.66, YD + 0.56, -0.9], [2.64, YD + 0.66, -0.86], [2.565, 1.71, -0.76], [2.56, 1.715, -0.5], [2.56, 1.715, 0.15], [2.48, 1.69, 0.38],
      [2.3, 1.655, 0.5], [2.1, 1.645, 0.66], [b[0] - 0.08, b[1], b[2] - 0.01], [b[0] - 0.035, b[1], b[2]], b];
    const o = boyau(api, 'refoulement Fill-Rite → tête de filtre arrière', pts, 0.012, { raccords: [true, true] });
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
const VFEED = (() => {
  const xf = TABLE_X - 1.15, r = inch(1.5), y = -0.015; // (FEED_Y de P014)
  return [xf + r * 1.05, xf + 0.1].map((x, i) => ({ p: mat3(x, y + (i ? 0.075 : r * 1.48), 0), d: matDir(0, 1, 0) }));
})();
// Moteur de rotation Rexroth AA6VM80 (P014, repère 22) sous le boîtier : orifices de travail A / B et drain
// sous le corps, régulation de cylindrée (headspeed) sur le flasque arrière.
const MOT22 = Object.fromEntries(Object.entries({
  A: { p: [4.36, 1.155, 0.665], d: [0, -1, 0] },
  B: { p: [4.36, 1.155, 0.735], d: [0, -1, 0] },
  T3: { p: [4.46, 1.155, 0.7], d: [0, -1, 0] },
  HA: { p: [4.585, 1.2, 0.675], d: [1, 0, 0] },
  HB: { p: [4.591, 1.25, 0.725], d: [1, 0, 0] },
}).map(([k, o]) => [k, { p: surMat(o.p), d: surDir(o.d) }]));
// Mandrin Boyles 12HH (P022, carter 8) et serre-tiges Boyles 12HH (P023) : orifices de manœuvre côté droit.
const CHUCK = { p: surMat([4.38, 1.6, 0.862]), d: [0, 0, 1] };
const CLAMP = { p: surMat([4.75, 1.47, 0.905]), d: [0, 0, 1] };
// Broche principale (P024, repère 17) : bout arrière, injection d'eau.
const BROCHE = { p: surMat([3.68, 1.615, 0.7]), d: surDir([-1, 0, 0]) };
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
const YGI9 = [[4.53, 1.862, 0.07], [4.562, 1.851, 0.07]].map(tete);
const DIR_YGI9 = [-DIR_TETE_Y[0], -DIR_TETE_Y[1], 0];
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
const prise = (k, face = 1) => { const [dz, dy] = PRISES[k]; return [QPL.x + face * 0.03, QPL.y + dy, QPL.z + dz]; };

export function boyauxTete(api, opts = {}) {
  // opts.suite (vue F001, position de forage) : la plaque et les lignes de la cassette jusqu'à la plaque sont
  // dessinées comme en transport, puis opts.suite(g, B) trace le reste pour la pose ; sans option : transport.
  const { S } = api;
  const g = S.group();
  g.name = 'boyaux-tete';
  g.userData.l24 = true;
  const B = (...a) => { const o = boyau(api, ...a); g.add(o); return o; };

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
  {
    const a = BOUT_REFP2;
    const b = prise('rotF', -1);
    const pts = [a, ...bas(0.53, ...RM.rot, 0.73), [3.9, 1.0, b[2]], [b[0] - 0.1, b[1], b[2]], [b[0] - 0.03, b[1], b[2]], b];
    B('rotation P47 → prise ROTATION F', pts, 0.027, { gaine: 'protec', raccords: [false, true] });
  }
  {
    const a = BOUT_PILP2;
    const b = prise('hsF', -1);
    const pts = [a, [2.32, 0.36, 0.606], [2.94, 0.36, 0.606], ...(RM.pilBas || bas(0.592, ...RM.pil, 0.78).slice(2)), [3.98, 0.99, b[2]], [b[0] - 0.08, b[1], b[2]], b];
    B('pilotage P47 → prise HEADSPEED F', pts, 0.008, { raccords: [false, true] });
  }
  if (!opts.suite) {
    const a = BOUT_EAU;
    const b = BROCHE.p;
    const pts = [a, [2.3, 1.06, 0.505], [2.88, 1.065, 0.505], [2.95, 1.17, 0.6], [3.08, 1.215, 0.7], [3.24, 1.13, 0.705], [3.45, 1.1, 0.71], [3.56, 1.2, 0.72], [3.58, 1.45, 0.73], [3.6, 1.58, 0.71], [b[0] - 0.08, b[1], b[2]], b];
    B('eau triplex → broche (injection)', pts, 0.015, { raccords: [false, true] });
  }
  {
    const te = [2.53, 1.32, 0.57];
    const a = prise('rotM', -1);
    // (il monte d'abord au-dessus des boyaux d'avance et de la plaque, file vers l'arrière au-dessus de la tablette du
    // garde-boue droit, en dehors de la remontée des boyaux d'avance et de l'eau, puis redescend vers le té)
    const pts = [a, [a[0] - 0.05, a[1] + 0.02, a[2] + 0.01], [3.92, 1.18, 0.78], [3.5, 1.19, 0.785], [3.1, 1.19, 0.78], [2.95, 1.22, 0.7], [2.82, 1.26, 0.6], [2.7, 1.28, 0.58], add(te, [0.03, 0, 0])];
    B('retour ROTATION M → bloc drain', pts, 0.02, { gaine: 'protec' });
  }
  for (const x of [2.6, 3.2]) g.add(lienNappe(api, [x, x < 3 ? 0.37 : 0.325, 0.56], 0.038, 0.062));
  if (opts.suite) { opts.suite(g, B); return g; }

  // ---- Gros faisceau sous gaine spiralée (ph16, ph17) : de la face avant de la plaque, sous le boîtier et le
  // moteur de rotation, il boucle devant la tête près du sol et remonte sur le flanc droit, où les boyaux se
  // séparent vers le moteur de rotation, le mandrin et le serre-tiges.
  const E = w([4.66, 1.07, 1.0]);
  const faisceau = [[QPL.x + 0.09, QPL.y, QPL.z + 0.01], ...[[4.45, 1.06, 0.82], [4.9, 1.02, 0.85], [5.25, 0.9, 0.82], [5.4, 0.7, 0.75], [5.32, 0.56, 0.86], [5.1, 0.66, 0.98], [4.92, 0.92, 1.02]].map(w), E];
  g.add(boyau(api, 'gros faisceau (gaine spiralée)', faisceau, 0.066, { gaine: 'spirale', raccords: [false, false] }));
  g.add(collier(api, faisceau[0], [1, 0, 0], 0.078));
  g.add(collier(api, E, unit(sub(E, faisceau[faisceau.length - 2])), 0.078));
  {
    const dE = unit(sub(E, faisceau[faisceau.length - 2]));
    const lignes = [
      ['ROTATION A', 'rotM', MOT22.A, 0.02, [[4.6, 1.04, 0.86], [4.4, 1.07, 0.7]]],
      ['ROTATION B', 'rotF', MOT22.B, 0.02, [[4.5, 1.035, 0.92], [4.38, 1.075, 0.76]]],
      ['DRAIN T3', 'drainF', MOT22.T3, 0.016, [[4.62, 1.09, 0.96], [4.48, 1.09, 0.74]]],
      ['HEADSPEED 1', 'hsF', MOT22.HA, 0.009, [[4.58, 1.19, 0.93], [4.66, 1.18, 0.8], [4.66, 1.2, 0.68]]],
      ['HEADSPEED 2', 'hsM', MOT22.HB, 0.009, [[4.6, 1.21, 0.95], [4.68, 1.19, 0.84], [4.66, 1.25, 0.74]]],
      ['CHUCK', 'chuckF', CHUCK, 0.012, [[4.62, 1.2, 1.02], [4.45, 1.45, 0.98], [4.38, 1.58, 0.93]]],
      ['CLAMP', 'clampM', CLAMP, 0.012, [[4.72, 1.2, 1.0], [4.75, 1.4, 0.97]]],
    ].map(([n, pr, port, r, mid]) => [n, pr, port, r, mid.map(surMat)]);
    lignes.forEach(([nom, pr, port, r, mid], i) => {
      const a = prise(pr, 1);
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
      const pts = [a, [a[0] + 0.05, a[1], a[2]], ...dans.slice(0, -1), sortie, ...mid, add(port.p, mul(port.d, 0.06)), port.p];
      // Dans la gaine, le boyau suit l'axe du faisceau ; dessiné entier pour garder un seul objet par ligne.
      B(`tête : ${nom}`, pts, r, { raccords: [true, true] });
      // Adaptateur droit vissé dans l'orifice (six-pans en appui sur la face), dans l'axe de l'orifice.
      g.add(oriente(S.cyl(r * 1.6, 0.02, 'zinc', { seg: 12 }), add(port.p, mul(port.d, 0.0095)), port.d));
    });
  }
  g.add(lien(api, add(E, [0.03, 0.04, 0]), [0, 1, 0], 0.05));

  // ---- Avance : deux boyaux 1 po sous PROTEC de la plaque (FEED F / M) vers les orifices du vérin d'avance, sous le
  // boîtier puis le long de la face de la table du mât (au-dessus du treillis), vers l'arrière.
  {
    const ports = [['FEED A (fond)', 'feedM', VFEED[0]], ['FEED B (tige)', 'feedF', VFEED[1]]];
    ports.forEach(([nom, pr, port], i) => {
      const a = prise(pr, 1);
      const zz = 0.49 + i * 0.045;
      const zr = 0.665 + i * 0.045;
      const pts = [a, [a[0] + 0.06, a[1], a[2]], [a[0] + 0.07, a[1] - 0.05, a[2] - 0.04], [4.0, 1.075, zr], [3.7, 1.08, zr],
        [3.665, 1.3, zr - 0.02], [3.66, 1.6, 0.5975 + i * 0.045], [3.63, 1.8, zz], i ? [3.75, 1.86, zz - 0.005] : [3.6, 1.86, zz], add(port.p, mul(port.d, 0.07)), port.p];
      B(`tête : ${nom}`, pts, 0.02, { gaine: 'protec' });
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
  const dansSwivel = (k) => [add(boutsSwivel[k], mul(dirSw(k), 0.22)), add(boutsSwivel[k], mul(dirSw(k), 0.1)), add(boutsSwivel[k], mul(dirSw(k), 0.03)), boutsSwivel[k]];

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
      const a = boutBanc(k, c);
      const prev = avantBanc(k, c);
      const t = unit(sub(a, prev));
      const zi = a[2];
      const debut = [a, add(a, mul(t, 0.035)), [4.2, a[1] - 0.04, zi], [4.27, 1.21, zi - 0.02], [4.3, 1.08, zi - 0.05]];
      let suite;
      if (nom === 'YGI dip') {
        const zf = -0.433;
        // Nappe du côté gauche : les boyaux pendent sous la tête (ph18) avant de remonter.
        suite = [...[[4.42, 0.7, -0.15 - i * 0.03], [4.58, 0.42 + i * 0.03, -0.3 - i * 0.03], [4.72 + i * 0.012, 0.62, zf + 0.02 - i * 0.024], [4.76 + i * 0.035, 0.98, zf + i * 0.028], [4.77 + i * 0.035, 1.1, zf + i * 0.028]].map(w), add(port, add(mul(d, 0.09), [0, -0.03, i * 0.025])), add(port, mul(d, 0.035)), port];
      } else {
        // Remontée entre le bras et le mât (z ≈ 0), passage devant la garde du vérin d'inclinaison.
        const zc = 0.02 - (i - 2) * 0.022;
        const haut = [[4.33, 1.2, zc], [4.35, 1.6, zc], [4.36, 1.95 + (i - 2) * 0.015, zc - 0.05]].map(w);
        const zs = -0.475 - (i - 2) * 0.024;
        suite = nom === 'sélecteur'
          ? [...[[4.4, 0.72, -0.22 - (i - 2) * 0.03], [4.55, 0.51 - (i - 2) * 0.03, -0.34 - (i - 2) * 0.03], [4.5, 0.75, zs + 0.02], [4.32, 1.12, zs], [4.24, 1.45, zs]].map(w), [port[0] - 0.12, 1.64, zs + 0.03], [port[0] + 0.01, port[1] + 0.07, port[2] - 0.02], add(port, mul(d, 0.03)), port]
          : [...haut, [4.8, 1.95 + (i - 4) * 0.03, -0.15 + (i - 4) * 0.004], [4.9, 1.97 + (i - 4) * 0.03, -0.26 + (i - 4) * 0.03], ...dansSwivel(i - 4)];
      }
      B(`banc ${k + 1}${c} → ${nom}`, [...debut, ...suite], 0.011, { raccords: [false, true] });
    });
    // Sélecteur, troisième orifice → swivel, troisième voie (sortie stinger / rallonge vers le mât).
    const pts = [SELECT[2], add(SELECT[2], [0, 0.05, 0]), add(SELECT[2], [0.01, 0.12, -0.035]), [4.75, 1.99, -0.45], [4.88, 1.99, -0.3], ...dansSwivel(2)];
    B('sélecteur → swivel', pts, 0.011);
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
    [[0, 'A', trou(0, 3), 'longitudinal 4A / 4B'], [0, 'B', trou(0, 2), 'longitudinal 4A / 4B'],
      [3, 'A', trou(1, 1), 'rotation de table'], [3, 'B', trou(1, 0), 'rotation de table']].forEach(([k, c, h, nom]) => {
      const a = boutBanc(k, c);
      const t = unit(sub(a, avantBanc(k, c)));
      const pts = [a, add(a, mul(t, 0.035)), [4.3, a[1] + 0.012, a[2]], [4.55, (a[1] + h[1]) / 2 + 0.02, (a[2] + h[2]) / 2],
        add(h, mul(nP, -0.12)), add(h, mul(nP, -0.04)), h];
      B(`banc ${k + 1}${c} → ${nom} (support de boyaux P010)`, pts, 0.011, { raccords: [false, false] });
    });
  }

  // ---- Tiroirs 3 (bras, vérin de levée 78 du plan P002 = P004 repère 13) et 5 (inclinaison du mât, vérin 79 = P004
  // repère 14) : boyaux entiers depuis les orifices A (dessus) et B (dos) du banc. Ils passent sous le mât au ras de la
  // dalle, remontent le long du flanc droit de la tour (ph18 : boyaux bridés en haut de la tour), entrent dans la tour
  // par-dessus le flasque pour le vérin de levée (orifices sous le bras) ; ceux du vérin d'inclinaison arrivent de
  // côté, sous sa garde, sur des coudes à 90° vissés dans les orifices du dessus du fût.
  {
    const ZV = ZB;
    const PA = (k) => PP[`banc.${k + 1}.A`], PBk = (k) => PP[`banc.${k + 1}.B`];
    // Départs : A descend entre les raccords B de deux tiroirs voisins, B part droit vers la gauche ; sous le mât.
    const departA = (k) => { const a = PA(k), x = a[0]; return [a, [x, 1.39, 0.497], [x + 0.022, 1.385, 0.458], [x + 0.025, 1.33, 0.445], [x + 0.025, 1.293, 0.38], [x + 0.025, 1.29, 0.3], [x + 0.022, 1.29, 0.12]]; };
    const departB = (k) => { const b = PBk(k), x = b[0]; return [b, [x, 1.283, 0.36], [x, 1.284, 0.12]]; };
    const R = 0.014;
    // Vérin de levée : coudes vers l'arrière (−x) sur les deux orifices.
    const [o13a, o13b] = V13;
    const [c13a, f13a] = coude(api, o13a.p, o13a.d, [-1, 0, 0], R, 0.011);
    const [c13b, f13b] = coude(api, o13b.p, o13b.d, [-1, 0, 0], R, 0.011);
    g.add(c13a, c13b);
    const arm = 2;
    B('banc 3B → vérin de levée (fond)', [...departB(arm), [3.355, 1.32, -0.02], [3.27, 1.55, -0.065], [3.245, 1.85, -0.065], [3.14, 2.04, -0.07],
      [3.075, 2.08, -0.17], [3.07, 2.06, -0.275], [3.066, 1.9, -0.29], [3.068, 1.55, -0.296], [3.08, 1.45, -0.305], [f13a[0] - 0.03, f13a[1] + 0.005, ZV], f13a], 0.011, { raccords: [false, true] });
    B('banc 3A → vérin de levée (tige)', [...departA(arm), [3.4, 1.31, -0.03], [3.32, 1.55, -0.07], [3.30, 1.85, -0.075], [3.19, 2.05, -0.085],
      [3.1, 2.085, -0.2], [3.095, 2.06, -0.33], [3.093, 1.9, -0.335], [3.096, 1.62, -0.332], [3.14, 1.515, -0.318], [3.25, 1.505, -0.31], [f13b[0] - 0.04, f13b[1], ZV], f13b], 0.011, { raccords: [false, true] });
    // Vérin d'inclinaison : coudes vers la droite (+z) sous la garde.
    const [o14a, o14b] = V14;
    const [c14a, f14a] = coude(api, o14a.p, o14a.d, [0, 0, 1], R, 0.011);
    const [c14b, f14b] = coude(api, o14b.p, o14b.d, [0, 0, 1], R, 0.011);
    g.add(c14a, c14b);
    const tilt = 4;
    B('banc 5B → vérin d\'inclinaison (fond)', [...departB(tilt), [3.47, 1.33, -0.03], [3.4, 1.6, -0.075], [3.37, 1.9, -0.08], [3.355, 2.05, -0.1],
      [f14a[0] + 0.001, f14a[1], -0.17], [f14a[0], f14a[1], f14a[2] + 0.04], f14a], 0.011, { raccords: [false, true] });
    // (côté tige : il monte le long de la tour avec celui du fond, fait une boucle de débattement au-dessus de
    // l'articulation du vérin puis file sous le bord droit de la garde, tenu par deux colliers, jusqu'au coude ; ph18)
    const ax14 = (x) => 1.98 + ((x - 3.28) * (1.81 - 1.98)) / (4.71 - 3.28);
    const lg = (x) => [x, ax14(x) + 0.1, -0.18];
    const p5A = [...departA(tilt), [3.55, 1.31, -0.02], [3.47, 1.6, -0.07], [3.43, 1.9, -0.09], [3.45, 2.075, -0.13], [3.56, 2.1, -0.165],
      lg(3.75), lg(4.0), lg(4.2), [f14b[0] - 0.012, f14b[1], -0.178], [f14b[0], f14b[1], f14b[2] + 0.04], f14b];
    B('banc 5A → vérin d\'inclinaison (tige)', p5A, 0.011, { raccords: [false, true] });
    for (const x of [3.85, 4.15]) g.add(collier(api, lg(x), unit(sub(lg(x + 0.01), lg(x - 0.01))), 0.011));
  }

  // ---- Swivel → structure en L : gaine spiralée sortant du passage central de la plaque avant (ph17), qui retombe
  // devant la tête et remonte vers le bloc YGI de la couronne de rotation du mât (P009) ; deux boyaux de 3/8 po.
  {
    const d0 = [Math.cos(T20), -Math.sin(T20), 0];
    const pts = [PASSAGE, add(PASSAGE, mul(d0, 0.12)), ...[[5.42, 1.2, -0.3], [5.42, 0.8, -0.22], [5.3, 0.62, -0.05], [5.0, 0.66, 0.06], [4.6, 0.85, 0.085], [4.46, 1.1, 0.085], [4.45, 1.45, 0.085], [4.45, 1.68, 0.085]].map(tete)];
    g.add(boyau(api, 'gaine du swivel (spiralée)', pts, 0.03, { gaine: 'spirale', raccords: [false, false] }));
    const fin = pts[pts.length - 1];
    YGI9.forEach((p, i) => {
      const q = [fin, add(fin, [0.0, 0.04, i * 0.02 - 0.01]), add(p, mul(DIR_YGI9, 0.09)), add(p, mul(DIR_YGI9, 0.035)), p];
      B(`swivel → YGI rotation du mât ${i + 1}`, q, 0.009, { raccords: [false, true] });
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
export const ORIFICES = { MOT22, CHUCK, CLAMP, BROCHE, VFEED, QPL, BOUT_EAU, T20 };
export const OUTILS = { boyau, collier, lien, lienNappe, oriente, adaptateur, coude, chaine, sertis, prise, surCourbe };
// Orifices du bras en transport (boyaux internes du bras, retracés pour la position de forage dans boyaux-forage.js).
export const ORIFICES_BRAS = { YGI8, SWIVEL, SELECT, YGI9, DIR_YGI9, PASSAGE, DIR_TETE_Y, ZB, orificesVerin, boutBanc, avantBanc, banc: (k, c) => PP[`banc.${k + 1}.${c}`], tete, w };
