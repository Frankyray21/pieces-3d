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

const YD = CASSETTE.y;               // dessus du plancher gris de la cassette
const YS = RAIL + 0.385;             // dessus de la dalle du bras
// Mât couché (P014 posé par P001) : point du repère du mât → repère de la machine.
const MAST = { L: inch(110), zc: 0.2, cw: 0.09, ch: 0.16, broche: 0.34 };
const TABLE_X = -0.94;
const cp = Math.cos(MAT.pente), sp = Math.sin(MAT.pente);
const mat3 = (x, y, z) => [MAT.x + x * cp - z * sp, MAT.y - x * sp - z * cp, MAT.z + y];
const matDir = (x, y, z) => [x * cp - z * sp, -x * sp - z * cp, y];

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
const BOUT_BLOC3_PT = [1.5, YD + 0.2, 0.36];                      // P et T du bloc à trois sections
const BOUT_BLOC3_PRISE = [B3xc - 0.05, YD + 0.05, B3.z0];         // prise de pression (LS) du bloc à trois sections
const zB3 = (k) => B3.z0 + (k + 0.5) * ((B3.z1 - B3.z0) / B3.n);
const BANC = { x0: 3.2, xe: 3.26, pas: 0.05, y0: YS + 0.014, h: 0.067, z0: 0.46, z1: 0.54 };
const xTiroir = (k) => BANC.xe + (k + 0.5) * BANC.pas;
const boutBancA = (k) => [3.95 + k * 0.02, YS + 0.22, 0.22];
const avantBancA = (k) => [xTiroir(k) + 0.15 + k * 0.03, YS + 0.33 - k * 0.015, 0.32];
const boutBancB = (k) => [3.97 + k * 0.02, YS + 0.17, 0.2];
const avantBancB = (k) => [xTiroir(k) + 0.2 + k * 0.03, YS + 0.27, 0.28];

// Bouts des boyaux du groupe moteur-pompes descendant au bord arrière du plancher (bout_faisceau) : un par boyau.
const XM = 0.75;
const FX = {
  refP1: { p: [XM - 0.31, YD - 0.16, 0.44], r: 0.029 },
  refP2: { p: [XM - 0.27, YD - 0.16, 0.5], r: 0.027 },
  drainP2: { p: [XM - 0.34, YD - 0.16, 0.54], r: 0.016 },
  drainP1: { p: [XM - 0.34, YD - 0.16, 0.38], r: 0.016 },
  pilP1: { p: [XM - 0.28, YD - 0.16, 0.36], r: 0.008 },
  pilP2: { p: [XM - 0.32, YD - 0.16, 0.57], r: 0.008 },
};

/** Points de raccordement propres à ce fichier (coordonnées machine). */
export const PORTS = {};

// =========================================================================================== cassette
export function boyauxCassette(api) {
  const { S } = api;
  const g = S.group();
  g.name = 'boyaux-cassette';
  g.userData.l24 = true;
  const B = (...a) => { const o = boyau(api, ...a); g.add(o); return o; };

  // ---- 1. Aspiration de la pompe de forage 44 (2-1/2 po, plan) : boyau sous gaine spiralée du bout laissé par le
  // groupe moteur-pompes jusqu'au manchon bas de la face arrière du réservoir (aspiration1), deux colliers.
  {
    const a = PM.bout_aspiration_p1, b = PR.aspiration1;
    const pts = [a, [a[0] + 0.1, a[1], a[2] + 0.01], [1.74, 1.215, 0.45], [1.86, 1.228, 0.57], [b[0] - 0.07, b[1], b[2]], b];
    g.add(boyau(api, 'aspiration P44', pts, 0.03, { gaine: 'spirale', raccords: [false, false] }));
    g.add(collier(api, [b[0] - 0.012, b[1], b[2]], [1, 0, 0], 0.033));
    g.add(collier(api, [b[0] - 0.03, b[1], b[2]], [1, 0, 0], 0.033));
  }

  // ---- 2. Aspiration de la pompe de rotation 47 (1-1/2 po) : boyau Continental à liseré rouge, du bout du
  // groupe moteur-pompes (douille en x = 1,615) au manchon haut de la face arrière du réservoir (aspiration2).
  {
    const a = [PM.bout_aspiration_p2[0] + 0.045, PM.bout_aspiration_p2[1], PM.bout_aspiration_p2[2]], b = PR.aspiration2;
    const pts = [a, [a[0] + 0.1, a[1] - 0.012, a[2] + 0.02], [1.8, 1.045, 0.4], [1.9, 1.05, 0.58], [1.925, 1.13, 0.69], [b[0] - 0.06, b[1], b[2]], b];
    const o = boyau(api, 'aspiration P47', pts, 0.041, { raccords: [false, false], radial: 16 });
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
    const a = PR.filtreLateralSortie, b = BOUT_BLOC3_PT;
    const pts = [a, [a[0] - 0.005, a[1] - 0.03, a[2] - 0.005], [1.94, 1.26, 0.64], [1.78, 1.27, 0.5], [1.6, 1.24, 0.4], [b[0] + 0.03, b[1] + 0.01, b[2] + 0.005], b];
    B('P1 filtre 48 → bloc 32 P', pts, 0.014, { gaine: 'protec', raccords: [false, false] });
  }

  // ---- 4. Retour du bloc 32 (T) vers le piquage de retour du réservoir (dessus), 3/4 po sous PROTEC : il passe
  // devant le montant de la potence, sous le bout arrière du mât couché, et descend sur le piquage.
  {
    const a = BOUT_BLOC3_PT, b = PR.retour;
    const pts = [a, [a[0] + 0.03, a[1] + 0.02, a[2] + 0.02], [1.66, 1.29, 0.47], [1.86, 1.36, 0.6], [2.02, 1.5, 0.605], [2.25, 1.66, 0.6], [2.37, 1.72, 0.575], [b[0], b[1] + 0.05, b[2]], b];
    B('bloc 32 T → retour réservoir', pts, 0.016, { gaine: 'protec', raccords: [false, true] });
  }

  // ---- 5. Moteur hydraulique de la pompe triplex (moteur « Water » 28) : orifices A et B vers les orifices B des
  // sections 1 et 2 du bloc 32 (les orifices A sont emmenés vers le bras par le panneau), drain vers l'orifice
  // latéral de la tête de filtre arrière (bloc drain → filtre de retour).
  {
    const ports = [[0, PM.bout_mh_B, 0.02, 'protec'], [1, PM.bout_mh_A, 0.011, 'nu']];
    for (const [k, a, r, gaine] of ports) {
      const pB = [B3.x0 - 0.01, B3.y0 + 0.05, zB3(k)];
      const [ad, b1] = adaptateur(api, pB, [-1, 0, 0], 0.01, 0.03);
      const [cd, b2] = coude(api, b1, [-1, 0, 0], [0, -1, 0], 0.02, 0.01);
      g.add(ad, cd);
      const pts = k === 0
        ? [a, [a[0] - 0.015, a[1] + 0.04, a[2] - 0.05], [1.64, 1.6, 0.46], [1.645, 1.4, 0.3], [1.62, 1.31, zB3(k) + 0.06], [1.5, 1.3, zB3(k)], [b2[0], 1.36, b2[2]], b2]
        : [a, [a[0], a[1] - 0.05, a[2] - 0.03], [1.72, YD + 0.06, 0.66], [1.7, YD + 0.06, 0.4], [1.66, 1.3, zB3(k) + 0.06], [1.5, 1.29, zB3(k)], [b2[0], 1.36, b2[2]], b2];
      B(`moteur 28 ${k ? 'A' : 'B'} → bloc 32 section ${k + 1} B`, pts, r, { gaine, raccords: [false, true] });
    }
    const a = PM.bout_mh_drain, b = PR.teteFiltreArriereCote;
    const pts = [a, [a[0] + 0.01, a[1] + 0.035, a[2] - 0.01], [1.66, 1.6, 0.62], [1.85, 1.585, 0.66], [1.95, 1.65, 0.74], [b[0] - 0.05, b[1], b[2]], b];
    B('moteur 28 drain → tête de filtre 40A', pts, 0.007, { raccords: [false, true] });
  }

  // ---- 6. Faisceau des pompes (bout_faisceau, au bord arrière du plancher). Les boyaux descendent derrière le
  // caisson, à l'extérieur du flanc droit du cadre (couloir entre le flanc et le caisson, ph06), filent vers
  // l'avant sous la cassette et remontent devant le plancher, sous le réservoir :
  //   - refoulement de la pompe 44 → entrée du filtre 48 ;
  //   - drains des deux pompes → té du bloc drain (51) → orifice latéral de la tête de filtre avant (40B) ;
  //   - pilotage LS de la pompe 44 : par l'intérieur du cadre (entre les barres de garde, trous des cloisons) →
  //     prise LS du bloc 32, à travers le plancher (passe-tôle) ;
  //   - refoulement et pilotage de la pompe 47 : jusqu'au devant de la cassette, suite dans boyauxTete.
  const yc = 0.62;                           // hauteur du couloir, sous les verrous de cassette
  const rang = { refP1: [0.0, 0.52], refP2: [0.0, 0.585], drainP1: [0.075, 0.515], drainP2: [0.075, 0.553], pilP2: [0.07, 0.592] };
  const desc = (f, dz) => [f.p, [f.p[0] + 0.01, f.p[1] - 0.08, f.p[2] + dz * 0.4], [f.p[0] + 0.05, 0.7, f.p[2] + dz * 0.8]];
  const couloir = (k, x) => [x, yc + rang[k][0], rang[k][1]];
  {
    // 6a — refoulement P44 → filtre 48 (1 po).
    const f = FX.refP1, b = PR.filtreLateralEntree;
    const pts = [...desc(f, 0.08), couloir('refP1', 0.75), couloir('refP1', 1.95), [2.1, 0.75, 0.53], [2.13, 0.95, 0.53],
      [2.08, 1.06, 0.55], [1.96, 1.065, 0.62], [1.88, 1.08, 0.74], [b[0], 1.12, b[2]], b];
    B('refoulement P44 → filtre 48', pts, f.r, { gaine: 'protec', raccords: [false, false] });
  }
  {
    // 6b — drains P44 et P47 → té du bloc drain → tête de filtre avant (côté).
    const te = [2.53, 1.32, 0.59];
    for (const [k, f] of [[0, FX.drainP1], [1, FX.drainP2]]) {
      const nom = k ? 'drainP2' : 'drainP1';
      const pts = [...desc(f, k ? 0.0 : 0.12), couloir(nom, 0.8), couloir(nom, 2.0), [2.2, 0.75, rang[nom][1]], [2.47, 0.96, 0.57 + k * 0.03], [2.52, 1.2, 0.575 + k * 0.03], add(te, [0, -0.045, k ? 0.018 : -0.018])];
      B(`drain P${k ? 47 : 44} → bloc drain`, pts, f.r, { gaine: 'protec', raccords: [false, true] });
    }
    g.add(S.at(S.box(0.036, 0.05, 0.07, 'zinc', { r: 0.004 }), te));
    const b = PR.teteFiltreAvantCote;
    const pts = [add(te, [0, 0.03, 0]), [2.53, 1.5, 0.595], [2.52, 1.66, 0.65], [2.5, 1.665, 0.75], [b[0] + 0.05, b[1], b[2]], b];
    B('bloc drain → tête de filtre 40B', pts, 0.016, { gaine: 'protec' });
  }
  {
    // 6c — pilotage LS de la pompe 44 → prise LS du bloc 32.
    const f = FX.pilP1, b = BOUT_BLOC3_PRISE;
    const pts = [f.p, [f.p[0] + 0.015, 0.78, 0.33], [0.6, 0.72, 0.27], [1.016, 0.64, 0.203], [1.3, 0.68, 0.2], [1.575, 0.697, 0.102], [1.53, 0.8, 0.03],
      [b[0], 0.93, b[2]], b];
    B('LS P44 → bloc 32', pts, f.r, { raccords: [false, false] });
    g.add(passeTole(api, [b[0], YD - 0.035, b[2]], f.r));
  }
  {
    // 6d — refoulement P47 (1 po) et pilotage P47 : jusqu'au devant de la cassette (suite dans boyauxTete).
    for (const [nom, f] of [['refP2', FX.refP2], ['pilP2', FX.pilP2]]) {
      const fin = [2.22, 0.95 + rang[nom][0] * 0.5, rang[nom][1]];
      const pts = [...desc(f, 0.0), couloir(nom, 0.8), couloir(nom, 1.95), [2.12, 0.78, rang[nom][1]], fin];
      B(`${nom} → tête`, pts, f.r, { gaine: 'protec', raccords: [false, false] });
      PORTS[`bout_${nom}`] = fin;
    }
  }
  // Liens du faisceau dans le couloir.
  for (const x of [0.9, 1.4, 1.85]) g.add(lien(api, [x, yc + 0.035, 0.552], [1, 0, 0], 0.075));

  // ---- 7. Refoulement de la pompe triplex (eau) : du bout du groupe moteur-pompes, sur le plancher vers l'avant,
  // descente devant le plancher (suite dans boyauxTete).
  {
    const a = PM.bout_eau_refoulement;
    const fin = [2.22, 0.95, 0.47];
    const pts = [a, [a[0], a[1] - 0.012, a[2] - 0.06], [1.9, YD + 0.03, 0.5], [2.04, YD + 0.03, 0.48], [2.1, 0.99, 0.47], fin];
    B('eau triplex → tête', pts, 0.015, { raccords: [false, false] });
    PORTS.bout_eau = fin;
  }
  return g;
}

// =========================================================================================== tête et bras
export function boyauxTete(api) {
  const { S } = api;
  const g = S.group();
  g.name = 'boyaux-tete';
  g.userData.l24 = true;
  const B = (...a) => { const o = boyau(api, ...a); g.add(o); return o; };
  return g;
}
