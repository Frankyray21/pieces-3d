// Simulation du forage fond-de-trou (ITH) avec la Cubex MRI 5200 : machine complète du catalogue (vue générale F04,
// src/models/cubex-mri-5200), mât debout, pied au sol, forage vers le bas. Le mât est rendu mobile par
// src/anim/cubex-mat.js (tables F15, chariot F16, tête F18 et saver sub, vérin d'avance, tiges de 3 1/2 po de 5 pi
// du train de forage ITH).
//
// Cycle d'une tige (PRO-OP-ITH-004, vidéos de chantier, manuel de la Cubex) :
//   1. forage : tables ouvertes, rotation à droite (40 tr/min), air à 350 psi du surcompresseur, le marteau frappe
//      au fond du trou (environ 28 coups/s) ; l'air d'échappement remonte les déblais au collet. De l'eau est mêlée à
//      l'air : le manuel a une pompe à eau (F12), une swivel d'eau sur la tête (F18 réf. 6) et un déflecteur de
//      poussière (F18 réf. 2) ; les déblais sortent donc mouillés, avec un peu de poussière et de brume (le débit d'eau
//      et le moment où on la coupe ne sont pas dans le manuel : aspect et moments non validés) ;
//   2. soufflage : la tête remonte de quelques centimètres, la frappe cesse, l'air nettoie le trou ;
//   3. rotation arrêtée, méplats de la tige face aux plaques ; tables fermées : les slip plates les prennent ;
//   4. saver sub dévissé (rotation inverse, 7 tours : filet conique), tête remontée en haut de sa course ;
//   5. foreuse au neutre : l'aide-foreur prend la tige au rack, la porte au mât, la descend sur le filet mâle de la tige
//      retenue et l'engage à la main (equipe-ith.js) ;
//   6. l'aide loin du mât, la tête redescend, le saver sub se visse sur la nouvelle tige, qui se visse sur le train ;
//   7. tables ouvertes, forage repris.
// Joint et course de la tête : comme dans le jeu Chantier Cubex ITH (cycle.js, d'après la vidéo de chantier V1) : la tige
// est tenue juste sous son épaulement, au-dessus des tables ; ni la tête ni le chariot ne descendent dans les tables.
// Vitesses : rotation 40 tr/min (temps réel), pénétration d'environ 0,45 m/min (accélérée, réglable).
import * as THREE from 'three';
import { buildProcedural } from '../viewer/assembly.js';
import { usureCubex } from '../viewer/usure.js';
import builders from '../models/cubex-mri-5200/index.js';
import { MAST } from '../models/cubex-mri-5200/mast.js';
import { TIGE, MARTEAUX } from '../models/train-forage-ith/forme.js';
import { animerMat } from '../anim/cubex-mat.js';
import { fondreAutour } from './fusion.js';
import { repriseCycle } from './cycle.js';
import { chargerMatieres, galerieIth } from './galerie-ith.js';
import * as S from '../viewer/shapes.js';
import { KIT } from '../models/cubex-mri-5200/tank.js';
import { flex, prise } from '../models/cubex-mri-5200/raccords.js';
import { TRAJETS } from '../models/cubex-mri-5200/raccords-trajets.js';
import { BoyauSouple } from './boyau-souple.js';
import { equipeAttendue } from './personnage.js';
import { creerEquipe, angleTige, QUARTS } from './equipe-ith.js';

const L = TIGE.longueurs[5] / 1000; // tige de 5 pi
const OPEN = 0.7; // ouverture des tables (rad)
const SAVER_BAS = 0.304; // bout du saver sub sous l'axe de la tête (m)
const X_JOINT = 0.085; // épaulement de la tige retenue par les tables (repère du mât) : 5,5 cm au-dessus d'elles
const PAS = 25.4 / 5 / 1000; // filet 2 3/8 API REG, 5 filets au pouce
// valeurs non validées (pas de référence) : rotation, pénétration et frappe ; l'air à 350 psi vient du manuel du surcompresseur
const TR_MIN = 40;
const PENETRATION = 0.45; // m/min
const FRAPPE = 28; // coups/s
const TOURS = 7; // tours pour visser ou dévisser un joint (filet conique 2 3/8 API REG : jeu Chantier Cubex ITH, cycle.js)
const VISSE = TOURS * PAS; // avance du premier contact des filets au joint serré (m)
const LIBRE = 0.116; // jeu entre épaulements pour passer au-dessus du filet mâle (76 mm) avec 4 cm de garde (m)
const TR_VISSE = 70; // vissage et dévissage (tr/min, jeu Chantier Cubex ITH)
const S_HAUT = X_JOINT + L + 2 * LIBRE; // bout du saver sub, tête en haut de sa course

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const mix = (a, b, k) => a + (b - a) * k;

// ------------------------------------------------------------------ retouches du modèle pour la simulation

/**
 * Mât : plaques de retenue et centreurs, glissières, tiges du vérin d'avance (d'après le jeu Chantier Cubex ITH, validé
 * sur vidéo de chantier) : les plaques de retenue sont en haut des tables, sur les méplats de la tige, les centreurs en
 * bas ; leur alésage est ramené à la tige de 3 1/2 po. Le modèle du catalogue n'est pas changé.
 */
function ajusterMat(mat, C, extra) {
  const { rodY } = MAST;
  const BAS = 0.245, HAUT = -0.23, dx = { 1: BAS, 2: BAS, 5: BAS, 6: BAS, 9: BAS, 10: BAS, 3: HAUT, 4: HAUT, 7: HAUT, 8: HAUT, 11: HAUT };
  const alesage = { 1: 0.052, 2: 0.075, 3: 0.05, 4: 0.072 }, v = new THREE.Vector3(), inv = new THREE.Matrix4();
  for (const { p } of C.bascule) {
    const ref = p.userData.partRef;
    if (dx[ref]) p.position.x += dx[ref];
    const rs = alesage[ref];
    if (!rs) continue;
    // table refermée (angle nul) : l'axe de la tige est en y = rodY, z = 0 dans le repère du mât
    const a = p.rotation.x, dr = rs - 0.046;
    p.rotation.x = 0;
    p.updateWorldMatrix(true, true);
    const versMat = new THREE.Matrix4().copy(p.parent.matrixWorld).invert();
    p.traverse((o) => {
      if (!o.isMesh) return;
      const M = new THREE.Matrix4().multiplyMatrices(versMat, o.matrixWorld), P = (o.geometry = o.geometry.clone()).attributes.position;
      inv.copy(M).invert();
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(M);
        const r = Math.hypot(v.y - rodY, v.z);
        if (r > rs + 0.006 || r < 1e-4) continue;
        v.y = rodY + ((v.y - rodY) * (r - dr)) / r; v.z = (v.z * (r - dr)) / r;
        v.applyMatrix4(inv);
        P.setXYZ(i, v.x, v.y, v.z);
      }
      P.needsUpdate = true;
    });
    p.rotation.x = a;
  }
  // tiges du vérin d'avance jusqu'au bloc de pied, glissières jusqu'au-dessus des tables
  for (const o of extra.children.slice(0, 2)) o.visible = false;
  extra.add(S.at(S.cyl(0.03, 3.21, 'chrome', { axis: 'x' }), [1.255, 0, 0]));
  extra.add(S.at(S.cyl(0.04, 0.028, 'steel', { axis: 'x', seg: 6 }), [-0.34, 0, 0]));
  for (const s of [1, -1]) extra.add(S.at(S.box(0.07, 0.05, 0.05, 'steel'), [0.17, 0.115, s * 0.2]));
}

// Console et son support, tournés d'un demi-tour sur place : le foreur, derrière, fait face au mât (sur la vue générale
// F04, dessinée pour montrer la façade, il lui tournerait le dos).
const CONSOLE = { x: 0.45, z: 1.95, h: 0.85 };
function tournerConsole(racine) {
  for (const p of racine.children) {
    if (p.userData.partRef !== '6' && p.userData.partRef !== '7') continue;
    p.position.x = 2 * CONSOLE.x - p.position.x; p.position.z = 2 * CONSOLE.z - p.position.z;
    p.rotation.y += Math.PI;
  }
}
// manipulateurs de la console (consoleIP67, general.js : pommeau en T à gauche, levier à droite), tournée
const POSTE = {
  x: CONSOLE.x - 0.5, z: CONSOLE.z,
  mains: [new THREE.Vector3(CONSOLE.x - 0.105, CONSOLE.h + 0.155, CONSOLE.z - 0.138), new THREE.Vector3(CONSOLE.x - 0.105, CONSOLE.h + 0.155, CONSOLE.z + 0.174)],
};

/** Boyaux de raccordement (F04, repère 9) sans les quatre qui vont à la tête (souples, plus bas) ; câble de la console. */
function boyauxFixes() {
  const B = KIT.bag();
  for (const t of TRAJETS) {
    if (t.nom.startsWith('tête')) {
      // embouts sertis sur la platine de jonction du mât
      const n = KIT.V3(t.db);
      B.add('steel', KIT.aim(KIT.hex(t.r * 2.6, t.r * 1.3), KIT.V3(t.b).addScaledVector(n, t.r * 0.65), n));
      B.add('steel', KIT.aim(KIT.cyl(t.r * 1.32, 0.036, { seg: 14 }), KIT.V3(t.b).addScaledVector(n, t.r * 1.3 + 0.018), n));
    } else if (t.cable) {
      const a = [2 * CONSOLE.x - t.a[0], t.a[1], 2 * CONSOLE.z - t.a[2]];
      flex(B, a, t.da, t.b, t.db, [[a[0], 0.02, a[2] - 0.12], [0.1, 0.012, 1.36], [-1.1, 0.012, 1.3], [-1.45, 0.3, 1.0], [-1.4, 0.95, 0.72]], t.r, { cover: 'rubber', fit: 'darkSteel', ends: t.ends, k: t.k });
      prise(B, t.b, t.db);
    } else flex(B, t.a, t.da, t.b, t.db, t.mid, t.r, { ends: t.ends || [true, true], k: t.k });
  }
  const g = B.group();
  g.userData.partRef = '9';
  return g;
}

const TUILE_GRAINS = 0.3; // côté de l'image des grains (m)
/** Pied du tas de déblais dans la direction th (1 : bord de la géométrie). */
const piedTas = (th) => 0.82 + 0.1 * Math.sin(3 * th + 1) + 0.08 * Math.sin(7 * th);
/**
 * Déblais du marteau (cuttings) : petit gravier de moins de 5 mm (2 à 4,8 mm), roc broyé mouillé, et un peu de boue. map :
 * les grains, image répétée tous les 30 cm (alpha : hauteur du grain) ; alphaMap : le tas entier (vert : couverture ;
 * rouge : boue). Au bord, les grains se raréfient : il n'en reste que quelques-uns sur la boue de la galerie, sans contour
 * net. Teintes, tailles et quantité de boue : valeurs d'aspect, non validées.
 */
function matiereDeblais() {
  let g = 20260912;
  const alea = () => { g = (Math.imul(g, 1664525) + 1013904223) >>> 0; return g / 4294967296; };
  const srgb = (x) => 255 * Math.min(1, x <= 0.0031308 ? 12.92 * x : 1.055 * x ** (1 / 2.4) - 0.055);
  const texture = (d, n) => { const t = new THREE.DataTexture(d, n, n); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
  // grains : bosses éclairées d'un côté, la plus haute l'emporte ; entre eux, le fond de boue
  const n = 512, d = new Uint8Array(n * n * 4), haut = new Float32Array(n * n);
  for (let o = 0; o < d.length; o += 4) { const l = 0.55 + 0.3 * alea(); d[o] = srgb(0.046 * l); d[o + 1] = srgb(0.042 * l); d[o + 2] = srgb(0.036 * l); d[o + 3] = 30; }
  for (let k = 0; k < 11000; k++) {
    const cx = alea() * n, cy = alea() * n, r = 1.7 + 2.4 * alea() ** 1.3, ap = 0.65 + 0.35 * alea(), a = alea() * Math.PI, ca = Math.cos(a), sa = Math.sin(a);
    const clair = 0.045 + 0.08 * alea() + (alea() < 0.05 ? 0.09 : 0), roux = 0.95 - 0.12 * alea(), H = 0.4 + 0.6 * (r / 4.1);
    for (let y = Math.floor(cy - r); y <= cy + r; y++) for (let x = Math.floor(cx - r); x <= cx + r; x++) {
      const u = ((x - cx) * ca + (y - cy) * sa) / r, v = (-(x - cx) * sa + (y - cy) * ca) / (r * ap), q = u * u + v * v;
      if (q > 1) continue;
      const h = H * (0.35 + 0.65 * Math.sqrt(1 - q)), i = (((y % n) + n) % n) * n + (((x % n) + n) % n), o = i * 4;
      if (h <= haut[i]) continue;
      haut[i] = h;
      const l = clair * (0.55 + 0.6 * Math.sqrt(1 - q) - 0.35 * (((x - cx) + (y - cy)) / (1.42 * r)));
      d[o] = srgb(l); d[o + 1] = srgb(l * (0.5 + 0.5 * roux)); d[o + 2] = srgb(l * roux); d[o + 3] = 255 * Math.min(1, 0.15 + h);
    }
  }
  const map = texture(d, n);
  map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.RepeatWrapping; map.anisotropy = 4;
  const m = 256, e = new Uint8Array(m * m * 4);
  const onde = (x, y, f, p) => Math.sin(f * (0.86 * x + 0.5 * y) + p) * Math.sin(f * (0.94 * y - 0.34 * x) + 1.7 * p); // bosses douces, −1 à 1
  for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) {
    const x = ((i + 0.5) / m) * 2 - 1, y = ((j + 0.5) / m) * 2 - 1, r = Math.hypot(x, y), o = (j * m + i) * 4;
    const q = r / piedTas(Math.atan2(y, x)) + 0.045 * onde(x, y, 9, 1) + 0.04 * onde(x, y, 23, 2) + 0.04 * onde(x, y, 51, 4);
    e[o] = 255 * lisse((0.5 * onde(x, y, 6, 5) + 0.35 * onde(x, y, 15, 0.7) + 0.15 * onde(x, y, 37, 3) - 0.02) / 0.35);
    e[o + 1] = 255 * (1 - lisse((q - 0.35) / 0.55)) * (1 - lisse((r - 0.85) / 0.12));
    e[o + 3] = 255;
  }
  const alphaMap = texture(e, m);
  alphaMap.repeat.set(0.5, 0.5); alphaMap.offset.set(0.5, 0.5);
  const mat = new THREE.MeshStandardMaterial({ name: 'Deblais_ITH', map, alphaMap, roughness: 0.72, transparent: true, depthWrite: false });
  mat.onBeforeCompile = (sh) => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <alphamap_fragment>', `{ vec4 tas = texture2D(alphaMap, vAlphaMapUv);
      float grain = diffuseColor.a * (1.0 - 0.5 * tas.r); // la boue couvre une partie des grains
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.046, 0.041, 0.034) * (0.6 + 0.7 * diffuseColor.a), 0.7 * tas.r);
      diffuseColor.a = smoothstep(0.0, 0.3, 1.3 * tas.g - (1.0 - grain)); }`);
  };
  mat.customProgramCacheKey = () => 'ith-deblais';
  return mat;
}

export const INFO = {
  id: 'cubex-mri-5200',
  titre: 'Cubex MRI 5200 : forage ITH',
  sous: 'Forage fond-de-trou (ITH) · tiges de 3 1/2 po',
  accel: [1, 5, 10, 20],
  accelDefaut: 10,
};

const CONSIGNE_MAT = 'Pièce en mouvement : personne entre la console et le mât, ni à moins de 1,5 m du mât, de tous les côtés (PRO-OP-ITH-004, point 15).';
const CONSIGNE_TIGE = 'Avant de manipuler une tige : rotation arrêtée, foreuse au neutre (PRO-OP-ITH-004, point 22). Personne n\'actionne les contrôles pendant ce temps (PRO-OP-ITH-001).';

export async function charger({ qualite, pause, progres, compiler = null }) {
  const matieres = chargerMatieres(qualite); // images de la galerie, pendant la construction de la foreuse
  matieres.catch(() => {}); // (l'échec est rendu plus bas, à l'attente)
  progres(0.1, 'Construction de la Cubex (manuel P15125-MRI)');
  await pause();
  const modele = buildProcedural(builders, 'F04', { quality: qualite.facettes });
  const racine = modele.root;
  let mat = null;
  racine.traverse((o) => { if (!mat && o.userData.partRef === 'F14' && o.userData.isAssembly) mat = o; });
  if (!mat) for (const p of racine.children) if (p.userData.partRef === 'F14') mat = p;
  progres(0.4, 'Mât, tables, tête et tiges');
  await pause();
  const anim = animerMat(mat);
  const C = anim.corps;
  ajusterMat(mat, C, anim.extra);
  tournerConsole(racine);
  const partie9 = racine.children.find((p) => p.userData.partRef === '9');
  if (partie9) { racine.add(boyauxFixes()); racine.remove(partie9); }
  progres(0.55, 'Usure, boue et graisse');
  await pause();
  usureCubex(racine, {});
  progres(0.75, 'Préparation des pièces mobiles');
  await pause();
  const rodHaut = C.haut, rodHautG = C.haut.parent;
  C.bas.parent.remove(C.bas); // (une seule sorte de tige, la jaune : copiée plus bas, une fois ses maillages fondus)
  // Pièces de la tête de rotation (F18) et câble à tirer du mât (F15 réf. 35) : centre relevé avant la fusion des
  // maillages (fondreAutour), dans le repère de la pièce mobile qui les porte (tête) ou du mât.
  const tete1 = C.chariot.find((x) => x.p.userData.partRef === '1')?.p;
  const dansTete = (ref) => {
    let o = null;
    tete1?.traverse((x) => { if (!o && x !== tete1 && x.userData.partRef === ref) o = x; });
    if (!o) return null;
    racine.updateMatrixWorld(true);
    const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
    return tete1.worldToLocal(c);
  };
  const pEmerillon = dansTete('6'), pDeflecteur = dansTete('2');
  // câble : dans le mât F15 (réf. 4 de F14) ; l'interrupteur à tirette (boîtier jaune) est à son bout du haut (grand x)
  const f15 = mat.children.find((x) => x.userData.partRef === '4');
  let cable = null;
  f15?.traverse((x) => { if (!cable && x !== f15 && x.userData.partRef === '35') cable = x; });
  let pCable = null;
  if (cable) {
    racine.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(cable), bl = new THREE.Box3();
    for (let i = 0; i < 8; i++) {
      bl.expandByPoint(mat.worldToLocal(new THREE.Vector3(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z)));
    }
    // point sur le câble, aux deux tiers de la hauteur du mât (l'étiquette reste sous le bandeau du haut de l'écran)
    pCable = new THREE.Vector3(bl.min.x + 0.65 * (bl.max.x - bl.min.x), bl.min.y + 0.02, (bl.min.z + bl.max.z) / 2);
  }
  const mobiles = [
    ...C.bascule.map((x) => x.p), ...C.verins.map((x) => x.p), ...C.chariot.map((x) => x.p),
    C.saver, C.fut, rodHautG, rodHaut,
  ].filter(Boolean);
  fondreAutour(racine, mobiles);
  racine.traverse((o) => { if (o.isMesh) { o.castShadow = o.userData.fusion; o.receiveShadow = true; } });

  // trois tiges qui partagent les mêmes maillages : sous la tête, dans le trou, et celle de l'aide-foreur
  const TIGES = [rodHautG, rodHautG.clone(true), rodHautG.clone(true)].map((g) => ({ g, t: g.children[0] }));
  for (const { g } of TIGES.slice(1)) rodHautG.parent.add(g);

  // Collet (repère monde : la Cubex est posée au sol, y = 0).
  racine.updateMatrixWorld(true);
  const pCollet = mat.localToWorld(new THREE.Vector3(0, MAST.rodY, 0));
  const yColletMat = mat.worldToLocal(new THREE.Vector3(pCollet.x, 0, pCollet.z)).x; // le sol dans le repère du mât
  pCollet.y = 0;

  const machine = new THREE.Group();
  machine.name = 'Cubex MRI 5200';
  machine.add(racine);
  // Trou et cône de déblais autour du collet (grossit pendant le forage).
  const trou = new THREE.Mesh(new THREE.CircleGeometry(0.065, 28), new THREE.MeshBasicMaterial({ color: 0x040404 }));
  trou.rotation.x = -Math.PI / 2;
  trou.position.set(pCollet.x, 0.006, pCollet.z);
  const coneGeo = new THREE.RingGeometry(0.06, 1, 48, 6);
  // relief du cône : plus haut près du trou, pied irrégulier (fonction continue de l'angle : pas de couture) ; le contour
  // vient de la couverture (matiereDeblais)
  const cp = coneGeo.attributes.position, uvD = coneGeo.attributes.uv;
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), y = cp.getY(i), r = Math.hypot(x, y), th = Math.atan2(y, x);
    const k = Math.max(0, 1 - r / piedTas(th));
    cp.setXYZ(i, x, y, k * k * 0.09);
    uvD.setXY(i, x, y); // (−1 à 1 ; l'image des grains garde sa taille quand le tas grossit : poser)
  }
  coneGeo.computeVertexNormals();
  // déblais mouillés par l'eau d'injection : petit gravier et boue, un peu luisants (aspect non validé)
  const deblais = new THREE.Mesh(coneGeo, matiereDeblais());
  deblais.rotation.x = -Math.PI / 2;
  deblais.position.set(pCollet.x, 0.002, pCollet.z);
  deblais.scale.set(0.2, 0.2, 0.2);
  deblais.receiveShadow = true;
  machine.add(trou, deblais);
  progres(1, 'Prête');

  // ---------------------------------------------------------------- cycle

  // court : phrase montrée quand le texte est replié (téléphone)
  const ETAPES = [
    { titre: 'Mise en marche', texte: 'Air (350 psi) et eau ouverts, rotation à droite : le marteau fond-de-trou (ITH) se pose au fond et commence à frapper.',
      court: 'Air et eau ouverts : le marteau se pose au fond et frappe.' },
    { titre: 'Forage', texte: 'Tables ouvertes : 40 tr/min, environ 28 coups par seconde (valeurs non validées). L\'air remonte les déblais au collet ; l\'eau de la swivel les mouille.',
      court: 'Le marteau fore ; l\'air remonte les déblais au collet.' },
    { titre: 'Soufflage', texte: 'La tête remonte de quelques centimètres : la frappe cesse et l\'air nettoie le fond du trou.',
      court: 'La tête remonte un peu : l\'air nettoie le fond du trou.' },
    { titre: 'Fermer les tables', texte: 'Rotation, air et eau arrêtés. Les plaques de retenue (slip plates) des tables prennent les méplats de la tige, sous le joint.',
      court: 'Tout s\'arrête ; les tables retiennent la tige.' },
    { titre: 'Dévisser le raccord de tête', texte: 'La tête tourne à gauche : le raccord de tête (saver sub) se dévisse de la tige retenue par les tables. La tête remonte.',
      court: 'Rotation à gauche : le raccord de tête se dévisse de la tige.' },
    { titre: 'Ajouter une tige', texte: 'Foreuse au neutre. L\'aide-foreur pose la tige de 5 pi sur la tige retenue par les tables et l\'engage à la main.',
      court: 'Foreuse au neutre : l\'aide-foreur pose la tige et l\'engage à la main.' },
    { titre: 'Visser', texte: 'L\'aide-foreur s\'est éloigné. Rotation à droite : le raccord de tête (saver sub) se visse sur la nouvelle tige, puis la tige sur le train.',
      court: 'L\'aide-foreur s\'est éloigné : rotation à droite, la tige se visse.' },
    { titre: 'Ouvrir les tables', texte: 'Les tables s\'ouvrent : le train de tiges est libre. L\'air et l\'eau reviennent : la foreuse est prête à forer.',
      court: 'Les tables s\'ouvrent : le train de tiges est libre.' },
  ];

  // Équipe (equipe-ith.js) : hauteurs de la nouvelle tige au-dessus de la tige retenue, dans le repère du monde.
  const yMat = (x) => x - yColletMat;
  const ENGAGE = VISSE - (QUARTS / 4) * PAS; // ce qui reste à visser après les quarts de tour à la main (m)
  const attente = equipeAttendue(compiler); // (foreur et aide-foreur : là dès la première image)
  const equipe = creerEquipe({
    qualite, compiler: attente.compiler, collet: pCollet, tige: rodHaut,
    filet: { pose: yMat(X_JOINT + LIBRE), contact: yMat(X_JOINT + VISSE), engage: yMat(X_JOINT + ENGAGE) },
    foreur: POSTE,
  });
  machine.add(equipe.objet);

  const D = { marche: 3, souffle: 5, tables: 4.6, devisse: 11, pose: equipe.fin, visse: 14.5, ouvre: 3 };
  // Rotation de n tours entre t0 et t0 + d : elle part et s'arrête en douceur (tours faits à l'instant t)
  const rampe = 0.12;
  const toursA = (t, t0, d, n) => {
    const u = Math.min(1, Math.max(0, (t - t0) / d)), v = 1 / (1 - rampe);
    return n * (u < rampe ? (v * u * u) / (2 * rampe) : u > 1 - rampe ? 1 - (v * (1 - u) * (1 - u)) / (2 * rampe) : v * (u - rampe / 2));
  };
  const duree = (n) => (n / TR_VISSE) * 60 / (1 - rampe);
  const D_JOINT = duree(TOURS), D_BAS = duree(TOURS - QUARTS / 4);
  // Train au départ : deux tiges (l'une sous la tête, l'autre dans le trou) et le marteau de 4 po, son taillant au fond
  // (filet 2 3/8 des tiges de 3 1/2 po ; longueur du marteau : train de forage ITH)
  const FOND0 = 2 * L - yMat(X_JOINT + L) + MARTEAUX[4].long / 1000;
  const e = {
    etape: 0, t: 0, rpm: 0, frappe: 0, air: 0, eau: 0, phase: 0,
    saver: X_JOINT + L, angSaver: 0, ouverture: 1,
    xA: X_JOINT + L, angA: 0, xB: X_JOINT, angB: 0, // tiges sous la tête (A) et du dessous (B) : épaulement, angle
    dA: 0, dB: 0, // écart d'angle entre le saver sub et les tiges, une fois vissés
    ang0: 0, arret: 1, // début d'étape : angle du saver sub ; durée de l'arrêt de la rotation (s)
    k: 0, // rang de la tige apportée (equipe-ith.js) ; les trois objets « tige » tournent avec lui
    profondeur: FOND0, tiges: 2, deblais: 0.2,
    fini: false, // rack vide : fin de la séquence (cycle.js)
  };

  function avancerCycle(dt, accel) {
    e.t += dt;
    const T = e.t, angAvant = e.angSaver;
    let frappe = 0, air = 0, eau = 0, libre = null; // libre : vitesse visée quand la rotation n'est pas réglée par le filet
    const suivante = () => { e.etape = (e.etape + 1) % 8; e.t = 0; e.ang0 = e.angSaver; };
    const tourner = () => {
      e.rpm += (libre - e.rpm) * (1 - Math.exp(-dt * 3));
      e.angSaver -= (e.rpm / 60) * 2 * Math.PI * dt; // à droite vu du haut
    };
    const lie = () => { e.xA = e.saver; e.angA = e.angSaver + e.dA; e.xB = e.xA - L; e.angB = e.angSaver + e.dB; };
    if (e.etape === 0) {
      libre = TR_MIN; air = 1; eau = 1; frappe = T > 1.5 ? 1 : 0; e.ouverture = 1;
      tourner(); lie();
      if (T > D.marche) suivante();
    } else if (e.etape === 1) {
      libre = TR_MIN; air = 1; eau = 1; frappe = 1; e.ouverture = 1;
      const pas = Math.min((PENETRATION / 60) * accel * dt * (e.rpm / TR_MIN), e.saver - X_JOINT);
      e.saver -= pas; e.profondeur += pas;
      tourner(); lie();
      e.deblais += (1 - e.deblais) * (1 - Math.exp(-pas * 0.35)); // le tas grossit de moins en moins vite
      if (e.saver <= X_JOINT + 1e-6) suivante();
    } else if (e.etape === 2) {
      // soufflage : remontée de 5 cm, plus de frappe, l'air souffle le trou ; puis le train redescend sur le joint
      libre = TR_MIN; air = 1; eau = 1;
      e.saver = X_JOINT + 0.05 * (lisse(T / 0.8) - lisse((T - D.souffle + 1) / 0.8));
      tourner(); lie();
      if (T > D.souffle) {
        e.saver = X_JOINT; lie();
        suivante();
        // arrêt de la rotation, méplats de la tige face aux plaques de retenue (un demi-tour entre deux positions)
        const w = (TR_MIN / 60) * 2 * Math.PI; // rad/s
        let reste = (((e.angA % Math.PI) + Math.PI) % Math.PI);
        while (reste < 0.8 * w / 2) reste += Math.PI;
        e.arret = (2 * reste) / w;
        e.tourArret = reste;
      }
    } else if (e.etape === 3) {
      air = T < 1 ? 0.6 : 0;
      const u = Math.min(1, T / e.arret);
      e.angSaver = e.ang0 - e.tourArret * (2 * u - u * u);
      lie();
      e.ouverture = 1 - lisse((T - 2.2) / (D.tables - 2.5));
      if (T > D.tables) suivante();
    } else if (e.etape === 4) {
      // dévissage : rotation inverse, la tête suit le pas du filet ; puis montée en haut de la course
      e.ouverture = 0;
      const n = toursA(T, 0.4, D_JOINT, TOURS);
      e.angSaver = e.ang0 + n * 2 * Math.PI;
      e.saver = X_JOINT + n * PAS + (S_HAUT - X_JOINT - VISSE) * lisse((T - D_JOINT - 0.8) / (D.devisse - D_JOINT - 1.2));
      if (T > D.devisse) {
        suivante();
        // la tige forée devient la tige du dessous ; la nouvelle est celle que l'aide-foreur tient
        e.k++; e.xB = X_JOINT; e.angB = e.angA;
        // (sa place une fois engagée à la main ; d'ici là, elle suit les mains de l'aide-foreur : equipe-ith.js)
        e.xA = X_JOINT + ENGAGE + L; e.angA = angleTige(e.k - 1) - (QUARTS * Math.PI) / 2;
      }
    } else if (e.etape === 5) {
      e.saver = S_HAUT;
      if (T > D.pose) suivante();
    } else if (e.etape === 6) {
      // la tête descend au contact du filet, le saver sub se visse sur la nouvelle tige, puis la nouvelle tige sur le train
      const T1 = 2.2, T2 = T1 + D_JOINT + 0.3;
      const n1 = toursA(T, T1, D_JOINT, TOURS), n2 = toursA(T, T2, D_BAS, TOURS - QUARTS / 4);
      const a2 = n2 * 2 * Math.PI, a0 = angleTige(e.k - 1) - (QUARTS * Math.PI) / 2;
      e.xA = X_JOINT + L + ENGAGE - n2 * PAS;
      e.angA = a0 - a2;
      e.saver = mix(S_HAUT, X_JOINT + L + ENGAGE + VISSE, lisse(T / T1)) - (n1 + n2) * PAS;
      e.angSaver = e.ang0 - (n1 + n2) * 2 * Math.PI;
      if (T > D.visse) {
        e.saver = e.xA = X_JOINT + L;
        e.dA = e.angA - e.angSaver; e.dB = e.angB - e.angSaver;
        e.tiges++;
        suivante();
      }
    } else if (e.etape === 7) {
      air = eau = T > 1.5 && !e.fini ? 0.5 : 0;
      e.ouverture = lisse((T - 0.3) / (D.ouvre - 0.6));
      lie();
      if (T > D.ouvre && e.k >= equipe.NB) { e.t = D.ouvre; e.fini = true; } // dernière tige du rack vissée : fin de la séquence
      else if (T > D.ouvre) suivante();
    }
    if (libre === null && dt > 0) e.rpm = ((angAvant - e.angSaver) / (2 * Math.PI * dt)) * 60;
    e.phase += dt;
    e.frappe += (frappe - e.frappe) * (1 - Math.exp(-dt * 8));
    e.air += (air - e.air) * (1 - Math.exp(-dt * 3));
    // eau d'injection : ouverte avec l'air pendant la mise en marche, le forage et le soufflage, fermée avec l'air quand
    // on ferme les tables (moments non validés : le manuel ne dit pas quand on coupe l'eau)
    e.eau += (eau - e.eau) * (1 - Math.exp(-dt * 3));
  }

  // Reprise d'étape (écran de simulation) : allerEtape(i) remet le début de l'étape i de la tige en cours,
  // progression() donne l'avancement de l'étape (forage : longueur forée ; manœuvres : temps écoulé).
  const DUREES = [D.marche, 0, D.souffle, D.tables, D.devisse, D.pose, D.visse, D.ouvre];
  const cycle = repriseCycle({
    e, avancer: avancerCycle, nombre: ETAPES.length, rapide: 200,
    copier: (s) => ({ ...s }),
    remettre: (x, s) => Object.assign(x, s),
    brute: () => (e.etape === 1 ? 1 - (e.saver - X_JOINT) / L : e.t / DUREES[e.etape]),
  });
  const avancer = cycle.avancer;

  // ---------------------------------------------------------------- pose

  const { rodY, carriageX: cx } = MAST;
  const AXE_X = new THREE.Vector3(1, 0, 0);
  // repère du mât (fixe) : la tige verticale (+Y du monde) y est couchée le long de X
  mat.updateWorldMatrix(true, false);
  const matInv = new THREE.Matrix4().copy(mat.matrixWorld).invert(), qMatInv = mat.getWorldQuaternion(new THREE.Quaternion()).invert();
  const vTete = new THREE.Vector3();
  let tPose = null;
  // Quatre boyaux entre la tête et la platine de jonction du mât : boyaux souples (longueur fixe, ils pendent quand la
  // tête descend). Bouts et diamètre : raccords-trajets.js (« tête → platine »), tracés pour la tête au milieu du mât.
  const matBoyau = new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.82, metalness: 0 });
  const boyauxTete = TRAJETS.filter((t) => t.nom.startsWith('tête')).map((t, i) => {
    const zMax = -0.335 - 0.026 * i, vb = new THREE.Vector3(), b = new THREE.Vector3(...t.a);
    // le boyau reste à côté du mât et du chariot (côté −z), jamais au travers
    const flanc = (p) => { if (p.z > zMax && p.x < 2.62 && p.y < vb.y + 0.03) p.z = Math.max(zMax, p.z - 0.05); };
    const a = new THREE.Vector3(...t.b), da = new THREE.Vector3(...t.db);
    a.addScaledVector(da, 0.045); // (bout de l'embout serti, dessiné avec les boyaux fixes)
    const corde = new BoyauSouple({ rayon: t.r, materiau: matBoyau, longueur: 2.0 + 0.03 * i, cote: new THREE.Vector3(0, 0, -1), segments: 26, cotes: 8, lissage: 2, courbure: 0.1, obstacles: [flanc] });
    corde.mesh.castShadow = false;
    machine.add(corde.objet);
    return { corde, a, da, b, db: new THREE.Vector3(...t.da), vb };
  });
  function poser(temps) {
    // vibration de la frappe : la tête, le saver sub et la tige bougent ensemble (deux battements non accordés à l'image ;
    // immobile en pause)
    const vib = e.frappe * 0.0006 * (Math.sin(e.phase * 97) + 0.5 * Math.sin(e.phase * 61.7)), vibZ = e.frappe * 0.0003 * Math.sin(e.phase * 83);
    const a = OPEN * e.ouverture;
    for (const { p, s } of C.bascule) p.rotation.x = s * a;
    for (const v of C.verins) {
      const d = v.bout(a).sub(v.A);
      v.p.rotation.x = Math.atan2(d.z, d.y);
      v.p.scale.set(1, d.length() / v.l0, 1);
    }
    const dx = e.saver + SAVER_BAS - cx + vib;
    for (const { p, base } of C.chariot) { p.position.copy(base).addScaledVector(AXE_X, dx); p.position.z += vibZ; }
    C.fut.position.set(cx + dx, 0, 0);
    if (C.saver) C.saver.rotation.x = e.angSaver; // (axe X du mât vers le haut : l'angle diminue quand la tête tourne à droite, vu du haut)
    // tiges (origine au bout du bas) : sous la tête (A), dessous (B), apportée par l'aide-foreur (C)
    const n = e.k % 3, A = TIGES[n], B = TIGES[(n + 2) % 3], Cc = TIGES[(n + 1) % 3];
    const surMat = (T, x, ang) => { T.g.position.set(x - L + vib, rodY, 0); T.g.quaternion.copy(qMatInv); T.t.rotation.y = ang; T.g.visible = true; };
    surMat(A, e.xA, e.angA);
    surMat(B, e.xB, e.angB);
    Cc.g.visible = false;
    const tau = e.etape < 5 ? null : e.t + (e.etape > 5 ? D.pose : 0) + (e.etape > 6 ? D.visse : 0);
    const tenue = tau === null || tau > D.pose ? Cc : A; // la tige à poser, ou la suivante
    vTete.set(e.saver + SAVER_BAS, rodY, 0).applyMatrix4(mat.matrixWorld);
    equipe.poser({ temps, tau, nb: tau === null ? e.k : e.k - 1, tete: vTete }, (base, q, ang) => {
      if (!base) return;
      tenue.g.position.copy(base).applyMatrix4(matInv);
      tenue.g.quaternion.copy(qMatInv).multiply(q);
      tenue.t.rotation.y = ang;
      tenue.g.visible = tenue === A || equipe.arrive; // (tige en attente : pas debout toute seule avant l'arrivée de l'aide-foreur)
    });
    // boyaux de la tête : ils suivent les tuyauteries des moteurs de rotation, au-dessus du chariot
    const dt = tPose === null ? 0 : temps - tPose;
    tPose = temps;
    for (const h of boyauxTete) h.corde.maj(h.a, h.da, h.vb.set(h.b.x, h.b.y + dx, h.b.z), h.db, dt > 0 && dt < 0.25 ? dt : 0);
    const rD = 0.3 + e.deblais * 0.68; // (rayon : le tas visible en couvre les deux tiers, le reste est le bord clairsemé)
    deblais.scale.set(rD, rD, 0.4 + e.deblais);
    deblais.material.map.repeat.setScalar(rD / TUILE_GRAINS); // grains de la même taille, fixes au sol
  }

  // ---------------------------------------------------------------- repères des étiquettes (etiquettes.js)
  // Point d'ancrage dans le repère de la pièce qui le porte : il suit la pièce (chariot, tables, saver sub). Noms et
  // rôles : manuel P15125-MRI (F04, F14, F15, F18), texte des étapes, train de forage ITH (PRO-OP-ITH-004).
  const local = (o, monde) => { o.updateWorldMatrix(true, false); return o.worldToLocal(monde.clone()); };
  const centreDe = (o) => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
  const porte = (o, p) => (c) => c.copy(p).applyMatrix4(o.matrixWorld);
  const surPiece = (o) => (o ? porte(o, local(o, centreDe(o))) : null);
  const tableD = (C.bascule.find((x) => x.p.userData.partRef === '26') || C.bascule[0])?.p;
  const verinT = C.verins.find((x) => x.s < 0) || C.verins[0];
  const consoleIP67 = racine.children.find((p) => p.userData.partRef === '7');
  // dessus des tables dans le repère du mât : la partie visible de la tige va de là au saver sub
  const bt = new THREE.Box3();
  for (const { p } of C.bascule) { const b = new THREE.Box3().setFromObject(p); for (const k of [b.min, b.max]) bt.expandByPoint(local(mat, k)); }
  const xTables = bt.max.x;
  const pMat = new THREE.Vector3(MAST.length * 0.72, -0.01, -0.18); // flanc du mât côté +Z du monde (F15), haut du mât
  const pTige = new THREE.Vector3(), pSaver = new THREE.Vector3();
  const REPERES = [
    { id: 'tete', nom: 'Tête de rotation (top drive)', point: surPiece(tete1), etapes: [0, 1, 4, 6],
      texte: 'Fait tourner le train de tiges : deux moteurs de rotation, à droite pour forer (40 tr/min, valeur non validée), à gauche pour dévisser. Elle monte et descend avec le chariot le long du mât.',
      source: 'Top drive 2210001-REB, manuel F18 (réf. 3, moteurs de rotation réf. 4) et F14 (réf. 1)' },
    { id: 'saver', nom: 'Raccord de tête (saver sub)', etapes: [4, 6],
      // bas du saver sub, sur le flanc côté +Z du monde (la rotation autour de l'axe ne le déplace pas)
      point: (c) => c.copy(pSaver.set(e.saver + 0.02, rodY, -0.05)).applyMatrix4(mat.matrixWorld),
      texte: 'Raccord vissé sous la tête : c\'est lui qu\'on dévisse de la tige retenue par les tables, puis qu\'on revisse dans la nouvelle tige. Il s\'use à la place du filet de la tête.',
      source: 'Saver sub 2216208, manuel F18 (réf. 1)' },
    { id: 'tables', nom: 'Tables et plaques de retenue', point: surPiece(tableD), etapes: [3, 7],
      texte: 'Les deux tables se referment sur la tige sous le joint : leurs plaques de retenue (slip plates) prennent les méplats et la retiennent pendant le dévissage et le vissage.',
      source: 'Tables et slip plates 2807501 « for 3 1/2" rod », manuel F15 (réf. 26, 1)' },
    { id: 'verins-tables', nom: 'Vérins des tables', point: verinT && porte(verinT.p, new THREE.Vector3(0, verinT.l0 * 0.3, 0)), etapes: [3, 7],
      texte: 'Ouvrent et referment les tables.',
      source: 'Tab cylinder CYL-0019, manuel F15 (réf. 20)' },
    { id: 'verin-avance', nom: 'Vérin d\'avance', point: surPiece(C.fut), etapes: [1, 2, 4],
      texte: 'Vérin à double tige : son fût (corps du vérin), solidaire du chariot, monte et descend la tête le long du mât.',
      source: 'Feed cylinder CYL-0027, manuel F14 (réf. 3)' },
    { id: 'mat', nom: 'Mât', point: porte(mat, pMat),
      texte: 'Guide le chariot et la tête ; il porte les tables à son pied. Ici debout, pied au sol, pour forer vers le bas.',
      source: 'Mast frame 5000210, manuel F14 (réf. 4) et F15' },
    { id: 'tige', nom: 'Tige de 5 pi', etapes: [5, 6],
      point(c) {
        // milieu de la partie visible de la tige sous la tête (entre les tables et son bout du haut)
        const haut = e.xA, bas = Math.min(haut, Math.max(xTables, haut - L));
        return c.copy(pTige.set((haut + bas) / 2, rodY, 0)).applyMatrix4(mat.matrixWorld);
      },
      texte: 'Tige de 3 1/2 po, 5 pi d\'épaulement à épaulement, filets 2 3/8 API REG ; l\'air et l\'eau passent dedans jusqu\'au marteau. Ce n\'est pas une pièce du manuel de la foreuse : elle fait partie du train de forage ITH.',
      source: 'Train de forage ITH (PRO-OP-ITH-004, PRO-OP-ITH-016) ; slip plate « for 3 1/2" rod » du manuel F15' },
    { id: 'emerillon', nom: 'Swivel d\'eau', point: pEmerillon && porte(tete1, pEmerillon), etapes: [0, 1],
      texte: 'Joint tournant (water swivel) sur la tête : elle fait entrer l\'eau de la pompe dans le train de tiges qui tourne. L\'eau se mêle à l\'air du marteau et mouille les déblais (moins de poussière au collet).',
      source: 'Water swivel 2216403, manuel F18 (réf. 6) ; support 5000217, F14 (réf. 2) ; pompe à eau F12' },
    { id: 'deflecteur', nom: 'Déflecteur de poussière', point: pDeflecteur && porte(tete1, pDeflecteur), etapes: [1, 2],
      texte: 'Pièce sous la tête de rotation (dust deflector) : elle protège la tête des déblais et de la poussière qui remontent le long de la tige.',
      source: 'Dust deflector 2204560, manuel F18 (réf. 2)' },
    { id: 'cable', nom: 'Câble à tirer (pull cord)', point: pCable && porte(mat, pCable),
      texte: 'Câble tendu le long du mât jusqu\'à un interrupteur à tirette (boîtier jaune à bouton rouge, en haut du mât), avec son garde et son ressort. Son rôle exact (arrêt de la foreuse ?) n\'est pas écrit au manuel : à valider par le formateur.',
      source: 'Pull cord 2773250, manuel F15 (réf. 35) ; garde 5000236 (réf. 33), supports réf. 30 et 34, ressort réf. 32' },
    { id: 'console', nom: 'Console électrique', point: consoleIP67 && porte(consoleIP67, new THREE.Vector3(0, 0.12, 0)),
      texte: 'Console de commande IP67 posée sur son support, à côté de la foreuse.',
      source: 'Electrical console IP67 0300316, manuel F04 (réf. 7)' },
  ].filter((r) => r.point);

  const reste = {}; // fractions de particules reportées d'une image à l'autre
  const vise = new THREE.Vector3(), vCollet = new THREE.Vector3(), vJet = new THREE.Vector3();
  progres(1, 'Arrivée du foreur et de l\'aide-foreur');
  await attente.attendre(equipe);
  return {
    objet: machine,
    galerie: { largeur: 6.2, hauteur: 4.4, longueur: 16, x0: -8, front: null, construire: galerieIth, collet: [pCollet.x, pCollet.z], matieres: await matieres },
    etapes: ETAPES,
    vues: {
      // cadrées dans la partie de l'écran que les panneaux laissent libre (mât entier dans la vue d'ensemble)
      ensemble: { nom: 'Ensemble', pos: [pCollet.x + 4.96, 1.9, 2.4], cible: [pCollet.x - 0.04, 1.35, -0.15] },
      tables: { nom: 'Tables', pos: [pCollet.x + 1.4, 1.25, 1.2], cible: [pCollet.x + 0.12, 0.27, -0.1] },
      tete: { nom: 'Tête', pos: [pCollet.x + 2.76, 1.9, 1.7], cible: [pCollet.x + 0.11, 1.55, -0.1] },
      cote: { nom: 'Côté', pos: [pCollet.x - 1.74, 1.9, 2.45], cible: [pCollet.x + 0.41, 1.05, -0.3] },
    },
    vueDepart: 'ensemble',
    suivre() {
      return mat.localToWorld(vise.set(e.saver + SAVER_BAS * 0.5, rodY, 0)).clone();
    },
    avancer,
    allerEtape: cycle.allerEtape,
    progression: cycle.progression,
    // rack vide : la séquence est finie (cycle.js) ; recommencer() remet le chantier comme au départ
    get fini() { return e.fini; },
    finTexte: `Le rack est vide : ses ${equipe.NB} tiges sont vissées au train.`,
    recommencer: cycle.recommencer,
    premiere: cycle.premiere,
    poser,
    effets(dt, fx) {
      // air d'échappement du marteau au collet : éclats, et selon l'eau d'injection, boue et brume ou poussière sèche
      // (l'eau abat la poussière : il en reste peu tant qu'elle coule ; quantités non validées)
      // Débits par seconde (et non par image : même aspect à 30 ou à 60 images par seconde).
      const k = e.air * (0.35 + 0.65 * e.frappe) * (e.etape === 2 ? 1.6 : 1);
      if (k <= 0.05) return;
      const p = vCollet.set(pCollet.x, 0.03, pCollet.z);
      const jet = (sorte, parS, vy, d) => {
        const x = (reste[sorte] || 0) + parS * dt, n = Math.floor(x);
        reste[sorte] = x - n;
        if (n) fx.emettre(sorte, n, p, vJet.set(0, vy, 0), d);
      };
      jet('poussiere', 40 * k * (1 - 0.7 * e.eau), 1.1 * k, 0.7);
      jet('eclat', 60 * (e.frappe > 0.3 ? 1 : 0.25 * k), 2.2, 1.1);
      if (e.eau > 0.3) {
        jet('boueRoc', 80 * e.eau, 1.6 * k, 0.9);
        jet('brume', 10 * e.eau * k, 0.5, 0.4);
      }
    },
    son() {
      return { moteur: 0.8, hz: 50, rotation: Math.abs(e.rpm) / TR_MIN * 0.6, trMin: Math.abs(e.rpm) * 8, eau: e.eau * 0.6, air: e.air, frappe: e.frappe > 0.5 ? FRAPPE : 0,
        ventilation: 1 };
    },
    tremblement() { return e.frappe * 0.0016; },
    mesures() {
      return [
        ['Profondeur', `${e.profondeur.toFixed(2).replace('.', ',')} m`],
        ['Tiges', `${e.tiges}`],
        ['Rotation', `${Math.round(Math.abs(e.rpm))} tr/min${e.rpm < -1 ? ' (gauche)' : ''}`, Math.abs(e.rpm) > 0.5],
        ['Frappe', e.frappe > 0.5 ? `${FRAPPE} coups/s` : 'arrêt', e.frappe > 0.5],
        ['Pénétration', e.etape === 1 ? `${PENETRATION.toFixed(2).replace('.', ',')} m/min` : '—', e.etape === 1],
        ['Air', e.air > 0.1 ? `${Math.round(350 * Math.min(1, e.air))} psi` : 'fermé'], // manuel du surcompresseur P15125-MRI (F03 : 350 psi)
        // eau d'injection (pompe à eau F12, swivel d'eau F18) : pas de débit au manuel, seulement ouverte ou fermée
        ['Eau', e.eau > 0.5 ? 'ouverte' : 'fermée'],
        ['Tables', e.ouverture > 0.95 ? 'ouvertes' : e.ouverture < 0.05 ? 'fermées' : 'en mouvement'],
      ];
    },
    // Consignes de sécurité (bandeau de l'écran), d'après PRO-OP-ITH-004, points 15 et 22, et PRO-OP-ITH-001, règles
    // générales (mêmes sources que equipe-ith.js et le jeu Chantier Cubex ITH)
    consigne() { return e.etape === 5 ? CONSIGNE_TIGE : CONSIGNE_MAT; },
    get etape() { return e.etape; },
    estForage() { return e.etape <= 2; }, // air du marteau ouvert (mise en marche, forage, soufflage)
    reperes() { return REPERES; },
    sol: yColletMat,
  };
}
