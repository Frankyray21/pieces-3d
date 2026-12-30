// Simulation de la foreuse au diamant DR Fabrication DR1500-U : foreuse du catalogue (src/models/dr1500-u, P002)
// posée sur le plancher de forage de la Visite Plancher MRI (plancher.js), comme la STM-1500 : frame skud sur le
// plancher, assise et mât basculés de 30° sur les tourillons avant (trou descendant, pose validée de la visite),
// plaque de pied au front de taille.
//
// Pièces mobiles : la table 1500M (P005) et la tête XBH 91-100 (P012, avec le mandrin Boyles 12HH P018) avancent sur
// le mât, poussées par le vérin d'avance DR-FE3560H (course de 60 po, 1 524 mm) ; le mandrin tourne avec la broche ;
// le serre-tiges Boyles 12HH (P021) est fixe au bout avant du mât.
//
// Cycle d'une tige de 10 pi (3,048 m), deux courses de 60 po :
//   1. mise en marche : rotation de la broche, eau de forage ouverte ;
//   2. 1re course : la tête avance de 1 524 mm, le mandrin fermé entraîne la tige ;
//   3. reprise de course : rotation arrêtée, serre-tiges fermé, mandrin ouvert, la tête recule le long de la tige ;
//   4. 2e course : 1 524 mm, jusqu'au bout de la tige ;
//   5. carotte et ajout d'une tige : porte ouverte, hydraulique bloquée, l'aide-foreur sort le tube intérieur plein, remet
//      un tube vide, prend une tige au rack et la visse à la main derrière le mandrin (recup-dr.js) ; porte verrouillée, la
//      tête recule le long de la tige, le mandrin la serre par une rotation lente ; puis le cycle reprend.
// Vitesses typiques du forage au diamant : rotation 900 tr/min, pénétration d'environ 10 cm/min dans le roc dur (non validée),
// eau environ 40 L/min (forage accéléré, réglable ; manœuvres en temps réel). Tige NQ (Ø 69,9 mm, layout.js RODS) :
// ajoutée seulement pour montrer le forage, comme pour la STM-1500.
//
// Personnes et sécurité (comme pour la STM-1500) : le foreur (avatar détaillé, personnage.js) est assis à la
// télécommande de la console (chaise de bureau basse, pieds au sol), hors de la clôture ; l'aide-foreur (avatar détaillé T2) est dans l'enceinte au départ.
// Consigne de la place de forage : aucune fonction hydraulique (rotation, avance, mandrin, serre-tiges, tête) quand la
// porte de la clôture est ouverte ou que quelqu'un est dans l'enceinte. La porte et sa barrure à verrou sont dans le
// décor commun aux deux foreuses (porte-cloture.js) ; avant la mise en marche, le foreur fait signe à l'aide-foreur de
// sortir (« Sors de l'enceinte et ferme la porte. ») ; il sort, ferme la porte, pousse le verrou (voyant vert), puis
// seulement la rotation démarre (enceinte.js). Il surveille ensuite la foreuse de l'extérieur, devant la porte fermée.
import * as THREE from 'three';
import { buildProcedural } from '../viewer/assembly.js';
import { usureCubex } from '../viewer/usure.js';
import builders from '../models/dr1500-u/index.js';
import { TILT, TABLE, AXIS_Y, RODS, CHUCK, HEAD, POULIE } from '../models/dr1500-u/layout.js';
import { PF } from '../models/dr1500-u/parts/_structure.js';
import { pattesExtension, plaqueAncrage } from '../models/dr1500-u/parts/ensemble-pieces.js';
import * as shapes from '../viewer/shapes.js';
import { fondre } from './fusion.js';
import { chargerPlancher, PONT, repereDeadMan, FRONT_ROC } from './plancher.js';
import { repriseCycle } from './cycle.js';
import { MOTEUR_ORIFICES } from '../models/dr1500-u/parts/P011.js';
import { BoyauSouple, tubeFixe, retirerDans } from './boyau-souple.js';
import { gainer, gainerModele } from './gaine.js';
import { telecommandeDR } from './console-commandes.js';
import { telecommandeVivante, LEVIERS_DR } from './telecommande-dr.js';
import { creerPersonnage, equipeAttendue, allure } from './personnage.js';
import { bruit, guette, palier } from './regard-vivant.js';
import { creerChaise } from './chaise-foreur.js';
import { porteCloture } from './porte-cloture.js';
import { creerEnceinte } from './enceinte.js';
import { creerRetourEau } from './retour-eau.js';
import { creerRecupDR } from './recup-dr.js';
import { CABLE_R } from '../models/dr1500-u/pose.js';

const IN = 0.0254;
const C = TABLE.travel; // course de 60 po
const ROD_L = 120 * IN; // tige de 10 pi = deux courses
const ROD_R = RODS.NQ / 2;
const BASCULE = (-30 * Math.PI) / 180; // assise basculée sur les tourillons avant : avant du mât vers le bas
// Pattes d'extension dans la bascule de la simulation (unité réelle 2912 : œil haut dans le repère de l'assise au
// repos, pied [x, y] dans le repère foreuse, axes ±z en haut et au pied).
const PATTES = { haut: [-0.32, 0.66], pied: [-1.2, 0.065], z: 0.46, zPied: 0.31 };
const Z_AXE = 1.07; // axe de forage en travers de la galerie (visite : z = −1,07)
const FACE = 2.29; // front annoncé de la visite : sert seulement à poser le frame skud sur le plancher (inchangé)
// Avance du mât sur l'assise (vérin d'avance du mât HCL-2548, rep. 8 de l'assise, layout.js ASSISE) : le mât glisse le
// long de son axe avec la table, la tête, le serre-tiges et la poulie jusqu'à ce que la plaque de pied touche le roc
// (FRONT_ROC). Sans elle, la plaque restait à environ 19 cm du roc ; 0,2245 m la met à 3 mm du roc (relevé par rayons), bien
// en deçà de la course du vérin (36 ou 48 po selon le manuel).
// La tige de ce vérin, cachée dans l'assise, n'est pas dessinée sortie.
const AVANCE_MAT = 0.2245;
const TR_MIN = 900; // dans la plage du guide Epiroc pour la taille NQ (500 à 1 250 tr/min)
const PENETRATION = 0.1; // m/min, valeur non validée (pas de référence)
const VISU_MAX = 6;
// bout arrière du train : derrière le mandrin (le mandrin, derrière la tête, s'étend de x0 à x0 − len)
const X_ARRIERE = TABLE.x + CHUCK.x0 - CHUCK.len - 0.12;

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const mix = (a, b, k) => a + (b - a) * k;

function materiauTige() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#85898b';
  x.fillRect(0, 0, 256, 64);
  for (let i = 0; i < 160; i++) {
    x.fillStyle = `rgba(${70 + Math.random() * 30},${64 + Math.random() * 26},${56 + Math.random() * 20},${Math.random() * 0.35})`;
    x.fillRect(Math.random() * 256, Math.random() * 64, 2 + Math.random() * 30, 1 + Math.random() * 3);
  }
  x.fillStyle = 'rgba(200,200,195,0.55)';
  x.fillRect(250, 0, 6, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, metalness: 0.75, roughness: 0.38, envMapIntensity: 1.2 });
}

export const INFO = {
  id: 'dr1500-u',
  titre: 'Foreuse au diamant DR1500-U',
  sous: 'Forage au diamant (DD) sur plancher · DR Fabrication',
  accel: [1, 20, 60, 120],
  accelDefaut: 60,
};

const dans = (o, id) => { for (let p = o; p; p = p.parent) if (p.userData.assemblyId === id) return true; return false; };

export async function charger({ qualite, pause, progres, profondeur = 150, compiler = null }) {
  const decor = await chargerPlancher({ qualite, foreuse: 'dr', progres });
  progres(0.3, 'Construction de la DR1500-U (manuel de pièces)');
  await pause();
  const modele = buildProcedural(builders, 'P002', { quality: qualite.facettes });
  const racine = modele.root;
  // Pattes d'extension (rep. 8) et plaque d'ancrage MA617 (rep. 9) : le mât basculé est tenu par ses deux pattes,
  // de l'assise (chapes libres à x = −0,32, z = ±0,46) vers l'arrière jusqu'à la plaque d'ancrage posée sur le
  // plancher, comme sur la photo de l'unité réelle 2912 (src/models/dr1500-2912/vue.js, POSE.pattes). Celles du
  // modèle (posées pour le forage horizontal, du pied du mât au sol) sont remplacées par celles-ci, refaites dans la
  // bascule de la simulation ; fixes pendant le forage.
  {
    const MB = new THREE.Matrix4().makeTranslation(TILT.x[0], TILT.y, 0).multiply(new THREE.Matrix4().makeRotationZ(BASCULE)).multiply(new THREE.Matrix4().makeTranslation(-TILT.x[0], -TILT.y, 0));
    const haut = new THREE.Vector3(PATTES.haut[0], PATTES.haut[1], 0).applyMatrix4(MB);
    const api = { S: shapes };
    const g = new THREE.Group();
    g.userData.partRef = 'pattes-sim';
    for (const o of pattesExtension(api, { top: [haut.x, haut.y], foot: PATTES.pied, z: PATTES.z, zPied: PATTES.zPied })) g.add(o);
    for (const o of plaqueAncrage(api, { foot: PATTES.pied, z: PATTES.zPied })) g.add(o);
    racine.add(g);
  }
  progres(0.55, 'Usure, boue et graisse');
  await pause();
  usureCubex(racine, { solY: 0 });
  progres(0.7, 'Préparation des pièces mobiles');
  await pause();

  // Tri : frame skud fixe ; pattes d'extension et plaque d'ancrage du modèle (posées pour le forage horizontal)
  // retirées, remplacées par celles de la bascule (pattes-sim, fixes) ;
  // le reste bascule ; table et tête suivent l'avance ; le mandrin tourne.
  const fixe = [], bascule = [], mat = [], table = [], mandrin = [];
  racine.updateMatrixWorld(true);
  // Câble du treuil (pose.js cableTreuil) : retiré de la fusion, refait vivant (recup-dr.js) : il suit l'overshot et
  // s'écarte quand une tige ou le tube intérieur passe derrière le mât. On garde ses points (repère du mât au repos).
  let cableTreuil = null;
  const estCable = (o) => o.geometry?.type === 'TubeGeometry' && Math.abs(o.geometry.parameters.radius - CABLE_R) < 1e-6 && o.geometry.parameters.path?.curves?.length > 10;
  for (const p of racine.children) {
    const ref = p.userData.partRef;
    if (ref === '8' || ref === '9') continue;
    p.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material)) return;
      for (let q = o; q; q = q.parent) if (!q.visible) return;
      if (!cableTreuil && estCable(o)) { cableTreuil = o; return; }
      if (ref === '13' || ref === '15' || ref === 'pattes-sim') fixe.push(o);
      else if (ref === '2' || ref === '3') (dans(o, 'P018') ? mandrin : table).push(o);
      else if (ref === '5' || ref === '6' || ref === '10' || ref === '16') mat.push(o); // mât, poulie, serre-tiges et sa base
      else bascule.push(o);
    });
  }
  const machine = new THREE.Group();
  machine.name = 'DR1500-U';
  for (const m of fondre(fixe, racine)) machine.add(m);
  const gB = new THREE.Group(); // assise et mât basculés autour des tourillons avant
  gB.matrixAutoUpdate = false;
  gB.matrix.makeTranslation(TILT.x[0], TILT.y, 0).multiply(new THREE.Matrix4().makeRotationZ(BASCULE)).multiply(new THREE.Matrix4().makeTranslation(-TILT.x[0], -TILT.y, 0));
  for (const m of fondre(bascule, racine)) gB.add(m);
  const gAv = new THREE.Group(); // mât et ce qu'il porte, avancés sur l'assise (AVANCE_MAT, posé après la mise en place)
  for (const m of fondre(mat, racine)) gAv.add(m);
  gB.add(gAv);
  // points du câble jusqu'à la sortie de la poulie arrière #2 (début de la tangente commune vers la poulie avant)
  const cableFixe = [];
  let cableMat = null;
  if (cableTreuil) {
    cableMat = cableTreuil.material;
    const Mc = new THREE.Matrix4().copy(racine.matrixWorld).invert().multiply(cableTreuil.matrixWorld);
    const cs = cableTreuil.geometry.parameters.path.curves, pts = [cs[0].v1, ...cs.map((c) => c.v2)].map((v) => v.clone().applyMatrix4(Mc));
    const cAr = [POULIE.pos[0] + PF.lower[0], POULIE.pos[1] + PF.lower[1]], rP = POULIE.r + CABLE_R;
    let fin = 0;
    pts.forEach((v, i) => { if (Math.abs(Math.hypot(v.x - cAr[0], v.y - cAr[1]) - rP) < 0.004) fin = i; });
    cableFixe.push(...pts.slice(0, fin + 1));
  }
  const gT = new THREE.Group();
  for (const m of fondre(table, racine)) gT.add(m);
  const gM = new THREE.Group(); // mandrin : tourne autour de l'axe de forage
  gM.position.set(0, AXIS_Y, 0);
  const gMi = new THREE.Group();
  gMi.position.set(0, -AXIS_Y, 0);
  for (const m of fondre(mandrin, racine)) gMi.add(m);
  gM.add(gMi);
  gT.add(gM);
  gAv.add(gT);
  machine.add(gB);
  racine.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });

  // Tiges (repère du mât basculé)
  const matTige = materiauTige();
  const LT = 4 * ROD_L;
  const geoTige = new THREE.CylinderGeometry(ROD_R, ROD_R, LT, 28, 1, true).rotateZ(-Math.PI / 2).translate(LT / 2, 0, 0);
  const uvT = geoTige.attributes.uv;
  for (let i = 0; i < uvT.count; i++) uvT.setXY(i, uvT.getY(i) * 4, uvT.getX(i));
  const train = new THREE.Mesh(geoTige, matTige);
  train.castShadow = true;
  train.matrixAutoUpdate = false;
  const geoNeuve = new THREE.CylinderGeometry(ROD_R, ROD_R, ROD_L, 28, 1, false).rotateZ(-Math.PI / 2).translate(ROD_L / 2, 0, 0);
  const uvN = geoNeuve.attributes.uv;
  for (let i = 0; i < uvN.count; i++) uvN.setXY(i, uvN.getY(i), uvN.getX(i));
  gAv.add(train); // (geoNeuve : une tige, bout femelle en x = 0 ; tiges du rack et de l'aide-foreur, recup-dr.js)

  // Place sur le plancher : frame skud sur le plancher, axe en z = 1,07, plaque de pied au front.
  machine.updateMatrixWorld(true);
  const bb = new THREE.Box3();
  gB.traverse((o) => { if (o.isMesh && o !== train) bb.expandByObject(o); });
  machine.position.set(FACE - 0.03 - bb.max.x, PONT, Z_AXE);
  gAv.position.x = AVANCE_MAT;
  machine.updateMatrixWorld(true);
  // repère du mât avancé (dans celui de la foreuse) : gB · avance
  const mAv = gB.matrix.clone().multiply(new THREE.Matrix4().makeTranslation(AVANCE_MAT, 0, 0));

  // Collet : l'axe de forage (repère basculé) rencontre le front.
  const a0 = new THREE.Vector3(0, AXIS_Y, 0).applyMatrix4(gB.matrix);
  const d0 = new THREE.Vector3(1, 0, 0).transformDirection(gB.matrix);
  const fx0 = FRONT_ROC.dr - machine.position.x; // front (surface du roc) dans le repère de la foreuse
  const COLLET = a0.clone().addScaledVector(d0, (fx0 - a0.x) / d0.x);

  const cf = document.createElement('canvas');
  cf.width = cf.height = 256;
  const xf = cf.getContext('2d');
  xf.fillStyle = '#000'; xf.fillRect(0, 0, 256, 256); // alphaMap lit le vert : fond noir, sinon le bord fondu est perdu
  for (let k = 0; k < 14; k++) {
    const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 50, cx = 128 + Math.cos(a) * r * 0.6, cy = 128 + Math.sin(a) * r * 0.6;
    const gr = xf.createRadialGradient(cx, cy, 0, cx, cy, 40 + Math.random() * 40);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    xf.fillStyle = gr; xf.fillRect(0, 0, 256, 256);
  }
  // eau boueuse : sombre (on y voit surtout le reflet des lampes du toit), comme la flaque du collet de la STM-1500 et
  // les flaques de la galerie (plancher.js) ; valeurs d'aspect non validées
  const flaque = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: 0.05, metalness: 0, transparent: true, alphaMap: new THREE.CanvasTexture(cf), depthWrite: false, envMapIntensity: 3 }));
  flaque.rotation.x = -Math.PI / 2;
  flaque.position.set(fx0 - 0.55, 0.004, 0);
  flaque.scale.set(0.01, 0.01, 1);
  machine.add(flaque);
  // Retour d'eau boueuse au collet (retour-eau.js), comme pour la STM-1500
  const retourEau = creerRetourEau(machine, { front: fx0, collet: COLLET, rTige: ROD_R, rTrou: 0.05, axe: d0, sol: 0, decor: decor.groupe });
  const collet = new THREE.Mesh(new THREE.CircleGeometry(0.05, 24), new THREE.MeshBasicMaterial({ color: 0x050505 }));
  collet.rotation.y = -Math.PI / 2;
  collet.scale.set(1, 1 / Math.abs(d0.x), 1);
  collet.position.set(fx0 - 0.003, COLLET.y, 0);
  machine.add(collet);

  machine.updateMatrix();

  // ---------------------------------------------------------------- boyaux de rotation qui suivent la tête
  // Dans la visite, les boyaux de rotation montaient de la place de travail à la tête, foreuse immobile ; le décor
  // exporté s'arrête au pied de la montée (plancher, côté console). Ils sont refaits jusqu'aux orifices A et B du moteur
  // AA6VM160 de la tête (P011, MOTEUR_ORIFICES) : B sort côté −Z et passe par-dessus le moteur vers le côté console
  // (arc fixé à la tête, tracé du modèle du catalogue, P001, retourné vers +Z), A sort côté +Z ; de là, boyaux souples
  // de longueur fixe jusqu'au pied de la montée, recalculés à chaque image avec l'avance de la table.
  const vivant = new THREE.Group();
  vivant.name = 'boyaux-tete';
  let matBoyau = null, matRaccord = null;
  decor.groupe.traverse((o) => {
    if (o.name === 'mesh_0_2') matBoyau = o.material;
    else if (o.name === 'mesh_95') matRaccord = o.material;
  });
  // Boyau d'eau de la visite (equipement-dr.glb) : de la vanne d'eau de la console, au sol, puis monté le long du
  // grillage jusqu'à 3,5 m et recourbé vers l'émerillon d'une foreuse figée qui n'est pas dans la scène : son bout
  // restait dans les airs (François, 2026-12-17 : « on voit encore la hose dans les airs »). Retiré, avec l'embout serti
  // de son bout haut, comme pour la STM-1500. (Le boyau d'eau jusqu'à la tête de la DR n'est pas refait : la DR n'a pas
  // d'émerillon dans la scène.)
  decor.groupe.updateMatrixWorld(true);
  const boiteEauVisite = new THREE.Box3(new THREE.Vector3(-3.9, 0.2, 0.95), new THREE.Vector3(-2.0, 3.7, 2.1));
  const boiteEmboutHaut = new THREE.Box3(new THREE.Vector3(-2.3, 3.3, 0.95), new THREE.Vector3(-2.0, 3.6, 1.2));
  decor.groupe.traverse((o) => {
    if (o.isMesh && o.name === 'mesh_1_2' && !o.material.name) { retirerDans(o, boiteEauVisite); o.visible = o.geometry.index.count > 0; }
    else if (o.isMesh && o.name === 'mesh_95') retirerDans(o, boiteEmboutHaut);
  });
  // télécommande de la console : coup-de-poing, boutons et manettes ronds à la place des pièces à facettes du décor
  const tele = telecommandeDR(decor.groupe);
  if (tele) vivant.add(tele);
  // … et vivante : leviers servis qui basculent, voyants ambre et du bandeau, écran du boîtier (telecommande-dr.js)
  const teleV = telecommandeVivante(decor.groupe);
  if (teleV) vivant.add(teleV.objet);
  matBoyau ||= new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.6 });
  // gaine tissée sur toutes les hoses hydrauliques : boyaux du décor et boyaux souples (même matériau), groupe
  // hydraulique, hoses du modèle de la foreuse
  gainer(matBoyau);
  gainerModele(decor.groupe, { materiau: matBoyau });
  gainerModele(decor.groupe, { filtre: (o) => /^Groupe_hydraulique/.test(o.name) });
  gainerModele(machine);
  matRaccord ||= new THREE.MeshStandardMaterial({ color: 0x8a8f94, metalness: 0.8, roughness: 0.35 });
  const TP = new THREE.Vector3(...TABLE.pos);
  const orif = (o) => new THREE.Vector3(...o.p).addScaledVector(new THREE.Vector3(...o.n), 0.003).add(TP); // repère de la foreuse, table en avant
  const pA = orif(MOTEUR_ORIFICES.A), pB = orif(MOTEUR_ORIFICES.B);
  // arc de B : de l'orifice (vers −Z), par-dessus le moteur, jusqu'au côté +Z (décalages du tracé du catalogue)
  const ARC_B = [[0, 0, 0], [0, 0.003, -0.05], [-0.005, 0.06, -0.15], [-0.015, 0.22, -0.2], [-0.025, 0.4, -0.14], [-0.035, 0.52, 0.03],
    [-0.05, 0.55, 0.22], [-0.065, 0.5, 0.42], [-0.08, 0.38, 0.55]].map(([x, y, z]) => pB.clone().add(new THREE.Vector3(x, y, z)));
  const arcB = tubeFixe(ARC_B, 0.022, matBoyau);
  gT.add(arcB);
  const finB = ARC_B[ARC_B.length - 1], dirB = finB.clone().sub(ARC_B[ARC_B.length - 2]).normalize();
  const SOL = PONT;
  const cote = new THREE.Vector3(0, 0, 1);
  const boyauxT = [
    // pied de la montée (bout du décor) et sa direction ; bout sur la tête (repère de la foreuse) et sa direction
    { A: new THREE.Vector3(-0.70, 0.395, 2.03), tA: new THREE.Vector3(0.7, 0.7, -0.15), p: pA, n: new THREE.Vector3(0, 0, 1), raccord: true },
    { A: new THREE.Vector3(-0.705, 0.38, 2.096), tA: new THREE.Vector3(0.7, 0.7, -0.1), p: finB, n: dirB, raccord: false },
  ].map((b) => ({ ...b, boyau: new BoyauSouple({ rayon: 0.022, materiau: matBoyau, sol: SOL, cote, courbure: 0.25, raccord: b.raccord ? { longueur: 0.06, materiau: matRaccord } : null }) }));
  {
    // embout serti de B sur son orifice (avec l'arc, sur la tête)
    const e = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.06, 14).rotateX(-Math.PI / 2).translate(0, 0, -0.03), matRaccord);
    e.position.copy(pB);
    gT.add(e);
  }
  for (const b of boyauxT) vivant.add(b.boyau.objet);
  const _mT = new THREE.Matrix4(), _w = new THREE.Vector3(), _d = new THREE.Vector3();
  function majBoyauxT(p, maj = true, dt = 0) {
    _mT.copy(machine.matrix).multiply(mAv).multiply(_mt.makeTranslation(-p, 0, 0));
    const L = [];
    for (const b of boyauxT) {
      _w.copy(b.p).applyMatrix4(_mT);
      _d.copy(b.n).transformDirection(_mT);
      if (maj) b.boyau.maj(b.A, b.tA, _w, _d, dt); else L.push(b.boyau.tendu(b.A, b.tA, _w, _d));
    }
    return L;
  }
  const _mt = new THREE.Matrix4();
  {
    // longueur : boyaux tendus quand la table est au bout de sa course (avant ou arrière), plus un peu de mou
    const a = majBoyauxT(0, false), b = majBoyauxT(C, false);
    boyauxT.forEach((x, k) => { x.boyau.L = Math.max(a[k], b[k]) * 1.1; });
  }

  // ---------------------------------------------------------------- porte de l'enceinte, aide-foreur, foreur
  // La clôture de la foreuse et sa porte (porte 1801020, barrure à verrou 2210300, voyant) sont dans le décor commun aux
  // deux foreuses (place-travail.glb) : même porte, même règle que pour la STM-1500. Porte ouverte ou verrou tiré
  // (voyant rouge), aucune fonction hydraulique ne marche.
  const porte = porteCloture(decor.groupe);
  const SOL_PL = PONT; // dessus du plancher de bois
  // Aide-foreur : au départ, il vient de vérifier la foreuse, debout sur le plancher dans l'enceinte, du côté de
  // l'opérateur, derrière le plancher secondaire de 18 po de la DR (il ne monte pas dessus) ; tourné vers la tête, en
  // haut du mât basculé. Chemin de la place devant le battant ouvert jusqu'à ce poste (monde, x et z) : autour du bout
  // du battant ouvert, par le milieu de l'ouverture de la porte (comme pour la STM-1500), puis sur le plancher.
  const CHEMIN_A = [[-4.28, 0.62], [-4.5, 0.28], [-4.35, -0.12], [-3.7, -0.32], [-3.0, -0.31], [-2.1, -0.12]];
  const POSTE_A = new THREE.Vector3(-1.25, 0, 0.25);
  const CAP_A = 0.95; // vers la tête (cap 0 : +z)
  // Plancher secondaire de 18 po (décor) : dessus haut (0,69 m) et marche (0,46 m), relevés sur le décor ; bords
  // adoucis sur 8 cm (les pieds ne sautent pas d'une hauteur à l'autre). L'aide-foreur y monte pour l'overshot et le
  // tube intérieur ; il ralentit sur la marche.
  const PLANCHERS = [
    { x0: -0.72, x1: 0.9, z0: -0.3, z1: 0.5, y: 0.69 },
    { x0: -1.1, x1: -0.72, z0: -0.3, z1: 0.5, y: 0.46 },
    { x0: -1.1, x1: 1.0, z0: -0.7, z1: -0.3, y: 0.46 }, // (jusqu'au bord du dessus haut : relevé au rayon vertical)
  ];
  const solPl = (x, z) => {
    let y = SOL_PL;
    for (const P of PLANCHERS) {
      const dx = Math.max(P.x0 - x, 0, x - P.x1), dz = Math.max(P.z0 - z, 0, z - P.z1);
      y = Math.max(y, mix(P.y, SOL_PL, lisse(Math.hypot(dx, dz) / 0.08)));
    }
    return y;
  };
  const enc = creerEnceinte(porte, { chemin: CHEMIN_A, lent: (x) => 1 - 0.45 * (1 - lisse((Math.abs(x + 0.9) - 0.2) / 0.15)) });
  const S_MARCHE = enc.sortie(POSTE_A, CAP_A); // étape 1 : avant la mise en marche
  /**
   * Aide-foreur et porte à l'instant t de l'étape (b : enc.etat()) : à l'étape 1, signe du foreur, sortie, porte
   * fermée et verrouillée (b.bloc : bloc en cours ; b.signe : temps depuis le début du signe, ou null) ; ensuite
   * dehors, devant la porte fermée et verrouillée.
   */
  function enceinteA(etape, t, b) {
    b.signe = null; b.dedans = false; b.bloc = null;
    if (etape === 4) return recup.enceinte4(t, b);
    if (etape !== 0) return enc.dehors(b);
    S_MARCHE.pose(Math.min(t, S_MARCHE.duree), b);
    if (t < S_MARCHE.duree) b.bloc = S_MARCHE;
    if (t < S_MARCHE.signe[1] + 1.3) b.signe = t; // (le foreur repose la main sur le levier en 1 s)
    return b;
  }
  /** Porte fermée et verrou engagé (voyant vert) : les fonctions hydrauliques sont permises. */
  const _bH = enc.etat();
  const verrouillee = (b) => (porte ? porte.verrouillee(b.ouvre, b.verrou) : b.ouvre < 0.005 && b.verrou < 0.35);
  const hydrauliquePermise = (etape, t) => verrouillee(enceinteA(etape, t, _bH));

  // tête de la foreuse (monde), table à la course p : l'aide-foreur et le foreur la regardent
  const _tm = new THREE.Vector3();
  const teteMonde = (out) => machine.localToWorld(out.copy(_tm.set(TABLE.x - e.p, AXIS_Y, 0).applyMatrix4(mAv)));

  const attente = equipeAttendue(compiler); // (foreur et aide-foreur : là dès la première image)
  const aide = creerPersonnage({ nom: 'aide-foreur', t2: true, lampe: qualite.niveau === 'haute', mobile: qualite.niveau === 'basse', compiler: attente.compiler });
  vivant.add(aide.objet);
  // Aide-foreur : pas, mains (porte, overshot, tubes, vidage) et regard dans recup-dr.js (poserAide), d'après la STM-1500 ;
  // pieds sur le plancher de bois ou le plancher secondaire (solPl).
  let recup = null; // creerRecupDR, une fois l'état du cycle (e) en place
  const _bPorte = enc.etat();
  // Foreur (driller ; avatar détaillé T1) assis à la télécommande à leviers de la console (décor de la visite, P026),
  // hors de la clôture, face à la console (+x) : mains sur deux leviers à palette du pont du haut (1er et 8e, dessus à 1,11 m).
  // Il regarde la tête de la foreuse et, de temps en temps, la télécommande. Avant la mise en marche, l'aide-foreur
  // étant encore dans l'enceinte, il lâche le levier de gauche, lève la main vers lui pour attirer son attention, puis
  // lui montre la porte, deux fois, en disant : « Sors de l'enceinte et ferme la porte. » Il le suit des yeux, regarde
  // le voyant de la porte passer au vert ; alors seulement il démarre la rotation.
  // Porte non verrouillée ou aide-foreur dans l'enceinte : aucune main sur les leviers (règle de la place de forage ;
  // à valider par François) : il les lâche juste avant que l'aide-foreur tire le verrou, pose les mains sur les cuisses,
  // se redresse, et ne les reprend qu'au voyant vert (reposA).
  const foreur = creerPersonnage({ nom: 'foreur', lampe: qualite.niveau === 'haute', mobile: qualite.niveau === 'basse', compiler: attente.compiler });
  vivant.add(foreur.objet);
  // derrière la télécommande, face à +x (POSTE_F : place debout d'origine ; assis, il est sur la chaise ci-dessous)
  const POSTE_F = new THREE.Vector3(-4.44, 0, 1.61), CAP_F = Math.PI / 2;
  // Étape 5 : serre-tiges fermé une fois la rotation arrêtée (il se fermait sur la tige à 830 tr/min) et les tiges levées ; serrage de la
  // nouvelle tige, vissée à la main par l'aide-foreur (temps T = tA(t)) : tête reculée le long d'elle, le mandrin se
  // ferme (T_MANDRIN) et la rotation, lente, serre le joint (un tour, VISSE) sur le train que le serre-tiges retient ;
  // elle est comptée dans le train à T_TRAIN. Durées non validées.
  const T_SERRE = 3.7, T_MANDRIN = 8.4, VISSE = [8.8, 10.8], T_TRAIN = 11.2;
  const LEVIERS = [new THREE.Vector3(-4.071, 1.095, 1.47), new THREE.Vector3(-4.071, 1.095, 1.75)]; // palettes tenues (gauche, droite)
  const POIGNETS = LEVIERS.map((l) => l.clone().add(new THREE.Vector3(-0.1, 0.0, 0))); // poignets derrière les palettes
  const COMMANDES = new THREE.Vector3(-4.1, 1.05, 1.61); // pont de la télécommande (voyants, leviers)
  const pasF = { pieds: [new THREE.Vector3(), new THREE.Vector3()], bob: 0, phase: 0, ampleur: 0 };
  allure(POSTE_F, CAP_F, 0, 0, () => SOL_PL, pasF);
  // Chaise du foreur (demandes de François, 2026-12-20 : « chaise pour le foreur style chaise ordi », puis « pied au sol
  // et chaise moins haute ») : chaise de bureau ordinaire, basse, sans anneau repose-pieds (chaise-foreur.js), tournée
  // vers la télécommande ; il y est assis, les bottes à plat sur le plancher. La télécommande est basse (palettes à
  // 0,87 m du plancher, dessous à 0,69 m) : les genoux, à l'équerre, passent dessous et les mains tiennent les palettes
  // le dos presque droit. Hauteur d'assise, place et penché : valeurs non validées, choisies aux essais (dégagé de
  // l'armoire rouge, x −5,29, et des boyaux au sol, z > 1,95).
  const CH_X = -4.67, CH_Z = 1.61, CH_ASSISE = 0.48, CH_AVANT = -0.03; // chaise : centre (x, z), dessus de l'assise, bassin par rapport à son centre
  const chaise = creerChaise({ hauteurAssise: CH_ASSISE, reposePieds: false });
  chaise.objet.position.set(CH_X, SOL_PL, CH_Z);
  chaise.objet.rotation.y = CAP_F; // devant de la chaise (+z) vers la télécommande (+x)
  vivant.add(chaise.objet);
  // bassin : au-dessus de l'assise (hanche 0,12 m au-dessus : fesses et cuisses enfoncées de quelques cm dans le coussin), un peu en arrière
  // du centre du coussin, le dos près du dossier ; bottes à plat sur le bois, sous les genoux, un peu écartées (valeurs non validées)
  const ASSIS_F = new THREE.Vector3(CH_X + CH_AVANT, SOL_PL + CH_ASSISE + 0.12, CH_Z);
  const CHEVILLE = 0.107, PIED_X = ASSIS_F.x + 0.44; // cheville au-dessus de la semelle ; place des chevilles
  pasF.pieds[0].set(PIED_X, SOL_PL + CHEVILLE, CH_Z - 0.13); // gauche (cap +x : gauche vers −z)
  pasF.pieds[1].set(PIED_X, SOL_PL + CHEVILLE, CH_Z + 0.13);
  const mainG = POIGNETS[0].clone(), mainD = POIGNETS[1].clone(), regardF = new THREE.Vector3(), visF = new THREE.Vector3();
  const prisesF = LEVIERS.map((l) => ({ point: l.clone(), axe: new THREE.Vector3(0, 1, 0) }));
  const serreF = [1, 1];
  let foreurPose = false;
  const PENCHE_F = 0.18, PENCHE_REPOS = 0.06; // dos presque droit, mains sur les palettes ou au repos (rad ; valeurs non validées)
  const poseF = { pieds: pasF.pieds, cap: CAP_F, bob: 0, mains: [mainG, mainD], poids: [1, 1], prises: prisesF, serre: serreF, regard: regardF, balance: null, souffle: 0, penche: PENCHE_F, assis: ASSIS_F };
  // Signe : épaule gauche du foreur (environ), milieu de l'ouverture de la porte, fin du signe (l'aide-foreur part)
  const EPAULE_F = new THREE.Vector3(ASSIS_F.x - 0.045, ASSIS_F.y + 0.473, CH_Z - 0.165); // assis bas, tronc tourné vers la porte (relevée aux essais)
  const OUVERTURE = new THREE.Vector3(-3.0, 1.3, -0.36);
  const FIN_SIGNE = S_MARCHE.signe[1];
  const _fA = new THREE.Vector3(), _fB = new THREE.Vector3(), _fd = new THREE.Vector3(), _fp = new THREE.Vector3(), _bF = enc.etat();
  // Mains au repos sur les cuisses (poignets un peu au-dessus du milieu de la cuisse, loin des palettes), doigts vers
  // le genou, détendus. Avance (s) : il lâche les leviers AV_L s avant le verrou tiré ; durées du geste (s) ; dos
  // moins penché au repos (rad). Valeurs non validées (comme pour la STM-1500).
  const REPOS_F = [-1, 1].map((s) => new THREE.Vector3(ASSIS_F.x + 0.20, ASSIS_F.y + 0.065, CH_Z + s * 0.12));
  const DOIGTS_F = new THREE.Vector3(0.07, -0.06, 0), AV_L = 0.4, D_LACHE = 0.8, D_REPREND = 0.6;
  const BASE_G = new THREE.Vector3(), PALETTE_G = new THREE.Vector3(), _fr = new THREE.Vector3();
  const risqueF = (et, t) => !hydrauliquePermise(et, Math.max(0, t));
  /** Premier instant (s après t, sens +1 ou −1, jusqu'à dmax) où la porte n'est pas verrouillée, ou null. */
  function prochainRisque(et, t, sens, dmax) {
    let a = 0;
    for (let s = 0.1; ; s += 0.1) {
      const b = Math.min(s, dmax);
      if (risqueF(et, t + sens * b)) { // affinage entre a et b
        let lo = a, hi = b;
        for (let n = 0; n < 7; n++) { const m = (lo + hi) / 2; if (risqueF(et, t + sens * m)) hi = m; else lo = m; }
        return hi;
      }
      if (b >= dmax) return null;
      a = b;
    }
  }
  /** Part du repos des mains (0 : mains sur les palettes, 1 : sur les cuisses) à l'instant t de l'étape : 1 tant que
   *  la porte n'est pas verrouillée ; les mains partent AV_L + D_LACHE s avant le verrou tiré et reviennent en
   *  D_REPREND s après le voyant vert (fonction de t seul : pas de saut quand on saute dans le cycle). */
  function reposA(et, t) {
    if (risqueF(et, t)) return 1;
    const av = prochainRisque(et, t, 1, AV_L + D_LACHE), ar = prochainRisque(et, t, -1, D_REPREND);
    return Math.max(av === null ? 0 : 1 - lisse((av - AV_L) / D_LACHE), ar === null ? 0 : 1 - lisse(ar / D_REPREND));
  }
  /** Main gauche du foreur qui fait signe à l'aide-foreur, u s après le début du signe (geste de la STM-1500) ; elle
   *  part de sa place (palette ou cuisse : BASE_G) et y revient. */
  function geste(u, r = 0) {
    // (montée en 0,9 s : les leviers de la télécommande sont plus bas que la manette de la STM, la main part de plus bas ;
    // depuis la cuisse : 0,2 s de plus, le retour commence plus tôt et finit au même instant)
    const k = Math.min(lisse(u / (0.9 + 0.2 * r)), 1 - lisse((u - FIN_SIGNE - 0.3 + 0.2 * r) / (1.0 + 0.2 * r)));
    // A : main levée vers l'aide-foreur, au-dessus de la télécommande ; B : bras tendu vers la porte
    _fd.subVectors(aide.articulations.tete, EPAULE_F).setY(0).normalize();
    _fA.copy(EPAULE_F).addScaledVector(_fd, 0.3).setY(EPAULE_F.y + 0.36);
    _fA.addScaledVector(_fp.set(-_fd.z, 0, _fd.x), 0.05 * Math.sin(2 * Math.PI * 2.5 * u) * lisse((u - 0.4) / 0.15) * (1 - lisse((u - 0.78) / 0.15))); // petit signe de la main
    _fd.subVectors(OUVERTURE, EPAULE_F).setY(0).normalize();
    _fB.copy(EPAULE_F).addScaledVector(_fd, 0.51).setY(EPAULE_F.y + 0.02); // (assis : bras tendu, un peu moins loin que debout)
    // vers la porte, un peu en arrière, de nouveau vers la porte (deux fois)
    // (un peu plus posé que pour la STM-1500 : la main vient de plus bas)
    const w = lisse((u - 0.83) / 0.62) - 0.45 * lisse((u - 1.45) / 0.3) + 0.45 * lisse((u - 1.8) / 0.35);
    _fp.lerpVectors(_fA, _fB, w);
    mainG.lerpVectors(BASE_G, _fp, k);
    // main ouverte, à plat, dans le prolongement du bras
    _fd.subVectors(_fp, EPAULE_F).normalize();
    prisesF[0].point.lerpVectors(PALETTE_G, _fp.addScaledVector(_fd, 0.09), k);
    serreF[0] *= 1 - 0.85 * k;
    return k;
  }
  // Leviers de la télécommande à l'instant T de l'étape (−1 tiré … +1 poussé), d'après le cycle (avancerCycle) : rien ne
  // bouge tant que la porte n'est pas fermée et verrouillée. Coups de levier d'environ 0,6 s juste avant que le mandrin
  // ou le serre-tiges change d'état (durées non validées).
  const coupLevier = (T, a, b) => lisse((T - a) / 0.15) * (1 - lisse((T - b + 0.15) / 0.15));
  const _lev = { rotation: 0, serre: 0, mandrin: 0, avance: 0 };
  function leviersA(et, T, hydro) {
    const L = _lev;
    L.rotation = L.serre = L.mandrin = L.avance = 0;
    if (!hydro) return L;
    const recul = (a, b) => -lisse((T - a) / 0.3) * (1 - lisse((T - b + 0.3) / 0.3));
    if (et === 0) L.rotation = lisse((T - T_MARCHE + 0.3) / 0.3);
    else if (et === 1 || et === 3) { L.rotation = 1; L.avance = 1; }
    else if (et === 2) {
      L.rotation = 1 - lisse(T / 0.4);
      L.serre = coupLevier(T, 1.4, 2.1) - coupLevier(T, D.reprise - 0.5, D.reprise + 0.1);
      L.mandrin = -coupLevier(T, 2.2, 2.9) + coupLevier(T, D.reprise - 1.2, D.reprise - 0.55);
      L.avance = recul(2.9, D.reprise - 0.8);
    } else if (et === 4) {
      const Ta = tA(T); // temps de l'ajout de tige d'avant
      L.serre = coupLevier(T, T_SERRE - 0.75, T_SERRE - 0.05) - coupLevier(T, LEV2[0] - 0.9, LEV2[0] - 0.2);
      L.mandrin = -coupLevier(T, RC.mandrin - 0.6, RC.mandrin + 0.1) + (Ta > 7 ? coupLevier(Ta, T_MANDRIN - 0.6, T_MANDRIN + 0.1) : 0);
      L.rotation = Ta > 7 ? 0.6 * lisse((Ta - VISSE[0]) / 0.3) * (1 - lisse((Ta - VISSE[1] + 0.3) / 0.3)) : 1 - lisse(T / 0.4); // (vissage : rotation lente)
      L.avance = recul(LEV[0] - 0.1, LEV[1]) - recul(LEV2[0] - 0.1, LEV2[1]) + (T > R2_AJOUT - 0.5 ? recul(2.9 + T - Ta, 8.2 + T - Ta) : 0); // (tiges levées, redescendues)
    }
    return L;
  }
  /** Levier tenu par la main gauche : serre-tiges ou mandrin pendant leur coup de levier (et un peu avant), sinon
   *  rotation. */
  function choixGauche(et, T, hydro) {
    if (!hydro || et === 0 || et === 1 || et === 3) return LEVIERS_DR.rotation;
    const L = leviersA(et, T + 0.3, hydro);
    if (Math.abs(L.serre) > 0.05) return LEVIERS_DR.serre;
    if (Math.abs(L.mandrin) > 0.05) return LEVIERS_DR.mandrin;
    return LEVIERS_DR.rotation;
  }
  let zG = LEVIERS_DR.rotation;
  const _gF = [0, 0, 0, 0];
  let assiseF = 0;
  /** Changement de position sur la chaise (−1 → 1), suivi en une seconde environ. */
  const lissePause = (t, dt) => (assiseF += (palier(t, 6.5, 23) - assiseF) * (foreurPose && dt < 0.2 ? 1 - Math.exp(-dt * 1.5) : 1));
  const _pA = new THREE.Vector3(), _pB = new THREE.Vector3();
  /** Télécommande à l'instant de l'étape : leviers, voyants, écran. */
  function poserTelecommande(dt) {
    if (!teleV) return;
    const hydro = hydrauliquePermise(e.etape, e.t);
    teleV.maj(dt, {
      leviers: leviersA(e.etape, e.t, hydro),
      permise: hydro,
      ecran: {
        etape: `${e.etape + 1} / ${ETAPES.length} · ${ETAPES[e.etape].titre}`,
        profondeur: `${e.profondeur.toFixed(2).replace('.', ',')} m`,
        rpm: `${Math.round(e.rpm)} tr/min`,
        course: `${Math.round(Math.max(0, C - e.p) * 1000)} / ${Math.round(C * 1000)} mm`,
        porte: hydro,
        permise: hydro,
      },
    });
  }

  /** Pose du foreur ; dt : temps depuis l'image précédente (le regard le suit en douceur). */
  function poserForeur(temps, dt) {
    const bF = enceinteA(e.etape, e.t, _bF);
    const u = bF.signe;
    // mains sur les palettes des leviers actionnés (telecommande-dr.js) : la gauche passe du levier de rotation à
    // ceux du serre-tiges et du mandrin le temps de les actionner ; la droite reste sur l'avance (affectation non validée)
    if (teleV) {
      const iG = choixGauche(e.etape, e.t, hydrauliquePermise(e.etape, e.t));
      zG = dt > 0 && dt < 0.1 ? zG + (iG - zG) * (1 - Math.exp(-dt * 5)) : iG;
      const a = Math.floor(zG), k = zG - a;
      teleV.prise(a, _pA); teleV.prise(Math.min(7, a + 1), _pB);
      LEVIERS[0].lerpVectors(_pA, _pB, Object.values(LEVIERS_DR).includes(a + 1) ? k : 0).y += 0.015 * Math.sin(Math.PI * k); // la main se lève un peu en passant
      teleV.prise(LEVIERS_DR.avance, LEVIERS[1]);
      POIGNETS[0].copy(LEVIERS[0]).x -= 0.1; POIGNETS[1].copy(LEVIERS[1]).x -= 0.1;
    }
    // mains sur les palettes, ou sur les cuisses (r) ; la main gauche part de là pour le signe
    const r = reposA(e.etape, e.t);
    mainD.lerpVectors(POIGNETS[1], REPOS_F[1], r);
    prisesF[1].point.lerpVectors(LEVIERS[1], _fr.copy(REPOS_F[1]).add(DOIGTS_F), r);
    serreF[1] = 1 - 0.85 * r;
    const arc = 0.13 * Math.sin(Math.PI * r ** 1.5); // (les mains se lèvent pour passer le bord de la télécommande)
    mainD.y += arc; prisesF[1].point.y += arc;
    BASE_G.lerpVectors(POIGNETS[0], REPOS_F[0], r);
    PALETTE_G.lerpVectors(LEVIERS[0], _fr.copy(REPOS_F[0]).add(DOIGTS_F), r);
    serreF[0] = 1 - 0.85 * r;
    BASE_G.y += arc; PALETTE_G.y += arc;
    poseF.penche = PENCHE_F - (PENCHE_F - PENCHE_REPOS) * r;
    if (u !== null) geste(u, r);
    else { mainG.copy(BASE_G); prisesF[0].point.copy(PALETTE_G); }
    // petites corrections : la main reste sur sa palette (ou sur la cuisse) ; elle y glisse de quelques millimètres et desserre un
    // peu ses doigts par moments, sans bouger la commande (valeurs d'aspect)
    for (let i = 0; i < 2; i++) {
      const g = 25 + 5 * i, k = u !== null && i === 0 ? 0 : 1;
      _fr.set(0.003 * bruit(0.7 * temps, g), 0.003 * bruit(0.5 * temps, g + 1), 0.005 * bruit(0.6 * temps, g + 2)).multiplyScalar(k);
      poseF.mains[i].add(_fr); prisesF[i].point.addScaledVector(_fr, 0.3 + 0.7 * r);
      serreF[i] *= 1 - 0.22 * k * Math.max(0, bruit(0.45 * temps, g + 5));
    }
    poseF.penche += 0.03 * lissePause(temps, dt); // (assis, il change un peu de position de temps en temps)
    // regard : la tête de la foreuse, la télécommande (écran, voyants, la main sur sa palette), l'aide-foreur quand il le voit,
    // chacun de 1 à 4 s, sans rythme régulier (guette, regard-vivant.js ; parts du temps : valeurs non validées)
    const voitAide = aide.articulations.tete.x > POSTE_F.x + 0.3;
    if (u !== null && u < FIN_SIGNE + 0.3) { if (u > 0.7 && u < 1.7) visF.copy(OUVERTURE); else visF.copy(aide.articulations.tete); } // (il regarde la porte avant de la montrer)
    else if (bF.bloc) {
      const v = bF.phase === 'verrou' || bF.phase === 'vert';
      if (v && porte) visF.copy(porte.voyant); else if (voitAide) visF.copy(aide.articulations.tete); else teteMonde(visF);
    } else {
      const mat = bF.dedans; // (l'aide-foreur travaille dans l'enceinte, ou est dehors)
      _gF[0] = mat ? 1.4 : 4; _gF[1] = mat ? 1.4 : 2.2; _gF[2] = !voitAide ? 0 : mat ? 5 : 1; _gF[3] = r < 0.5 ? 1.2 : 0;
      const k = guette(temps, _gF, 2.4, 21);
      if (k === 1) visF.copy(COMMANDES); else if (k === 2) visF.copy(aide.articulations.tete); else if (k === 3) visF.copy(LEVIERS[palier(temps, 2.4, 22) > 0 ? 1 : 0]); else teteMonde(visF);
      // le levier qu'il va prendre : il le regarde un peu avant que sa main y aille
      if (teleV && hydrauliquePermise(e.etape, e.t)) { const n = choixGauche(e.etape, e.t + 0.4, true); if (Math.abs(n - zG) > 0.3) visF.copy(teleV.prise(n, _pA) ?? _pA); }
    }
    regardF.copy(visF); // (la tête y va en douceur : personnage.js, viserRegard)
    foreurPose = true;
    poseF.souffle = temps;
    poseF.bob = 0; // assis : le bassin reste sur la chaise
    foreur.poser(poseF);
  }

  const tout = new THREE.Group();
  tout.add(machine, vivant);

  progres(1, 'Prête');

  const ETAPES = [
    { titre: 'Mise en marche', texte: 'L\'aide-foreur (helper) sort de l\'enceinte, ferme la porte et pousse le verrou. Voyant vert : le foreur démarre à la télécommande. La tête XBH monte à 900 tr/min ; l\'eau de forage passe par les tiges jusqu\'à la couronne diamantée.' },
    { titre: 'Forage : 1re course', texte: 'Le mandrin Boyles 12HH serre la tige ; le vérin d\'avance pousse la table et la tête le long du mât (course de 60 po, 1 524 mm). L\'eau ressort au collet, chargée de boue de roc.' },
    { titre: 'Reprise de course', texte: 'Rotation arrêtée. Le serre-tiges se ferme sur la tige, le mandrin s\'ouvre et la tête recule le long de la tige.' },
    { titre: 'Forage : 2e course', texte: 'Mandrin refermé, serre-tiges ouvert : la tête avance encore de 1 524 mm, jusqu\'au bout de la tige de 10 pi.' },
    { titre: 'Carotte et ajout de tige', texte: 'Rotation arrêtée, eau coupée : la tête lève un peu les tiges (rods) et la carotte (core) casse au fond. Serre-tiges fermé, mandrin ouvert : le treuil (winch) remonte au câble (wireline) le tube intérieur (inner tube) plein. L\'aide-foreur (helper) entre : il le porte à la table à carottes, enfile un tube vide, puis prend une tige (rod) au rack et la visse à la main. Porte fermée, la tête recule et le mandrin serre la tige.' },
  ];

  // p : recul de la table (0 = en avant, C = en arrière) ; tige : bout arrière du train (repère du mât). Deux courses
  // par tige : au début de la 1re course, la tige vissée dépasse d'une course derrière le mandrin (table en arrière) ;
  // à la fin de la 2e, son bout est juste derrière le mandrin (table en avant) : le tube intérieur en sort.
  // (avant : X_ARRIERE − C ; le bout du train finissait devant la tête, le mandrin et le serre-tiges ne tenaient rien)
  const TIGE0 = X_ARRIERE - ROD_L;
  const e = { etape: 0, t: 0, p: C, tige: TIGE0, rotation: 0, angleTige: 0, rpm: 0, visse: 0, leve: 0, eau: 0, mandrin: true, serre: false, tiges: 1, profondeur: 0, flaque: 0.01, humid: 0, brume: 0,
    vid: false, tv: 0, kv: 1, vRun: 0, // vidage de la carotte à la table (recup-dr.js) : en cours, temps, vitesse, tige
    hPas: 0, // horloge des pas de l'aide-foreur, continue d'une étape à l'autre (comme à la STM-1500)
    fini: false }; // rack vide : fin de la séquence (cycle.js)
  // Trou déjà foré au départ (Réglages, « Profondeur du trou au départ », ou adresse +prof150) : une tige de 10 pi
  // de plus par 3,048 m forés ; la passe commence au fond, la tige du haut vient d'être vissée (150 m : 50 tiges,
  // fond à 149,35 m).
  e.tiges = Math.max(1, Math.round(Math.max(0, profondeur) / ROD_L) + 1);
  e.profondeur = (e.tiges - 1) * ROD_L;
  // Humidité de la galerie (plancher.js humidite) : un trou déjà foré veut dire du forage avant l'arrivée du visiteur,
  // la galerie est déjà un peu mouillée (1/3 à 150 m, la profondeur de départ par défaut, plafonnée à 0,35) ; elle se
  // mouille ensuite pendant le forage (valeurs d'aspect, non validées).
  e.humid = Math.min(0.35, e.profondeur / 450);
  // Mise en marche : l'aide-foreur sort de l'enceinte (signe du foreur, porte fermée et verrouillée), puis la rotation et
  // l'eau démarrent (T_MARCHE : voyant vert + 0,6 s, valeur non validée).
  const T_MARCHE = S_MARCHE.duree + 0.6;
  // Étape 5 : récupération au câble et manutention du tube intérieur (recup-dr.js), puis ajout de tige (temps tA)
  recup = creerRecupDR({
    machine, gB, gAv, avance: AVANCE_MAT, vivant, decor, qualite, compiler, porte, enc, aide, foreur, e, AXIS_Y, X_ARRIERE, ROD_L, ROD_R,
    X_COLLET: (fx0 - a0.x) / d0.x - AVANCE_MAT, // (x du collet le long de l'axe, repère du mât avancé)
    cableFixe, cableMat: cableMat || new THREE.MeshStandardMaterial({ color: 0x2c2e31, metalness: 0.6, roughness: 0.45 }),
    teteMonde, enceinteA, solA: solPl, geoTige: geoNeuve, matTige, VISSE, T_TRAIN,
  });
  const { RC, PO, R2: R2_AJOUT, POMPE, LEV, LEV2, leveTiges, tA } = recup;
  const D = { marche: T_MARCHE + 3, reprise: 8, ajout: recup.D_AJOUT };

  function avancerCycle(dt, accel) {
    e.t += dt; e.hPas += dt;
    const v = (PENETRATION / 60) * accel;
    let rpmCible = 0, eauCible = 0, vissage = 0; // (vissage : rad/s)
    // interverrouillage : porte ouverte (verrou tiré) ou quelqu'un dans l'enceinte, aucune fonction hydraulique ne marche
    const hydro = hydrauliquePermise(e.etape, e.t);
    if (e.etape === 0) {
      const marche = hydro && e.t > T_MARCHE; // l'aide-foreur est sorti, porte verrouillée : le foreur démarre
      rpmCible = marche ? TR_MIN : 0; eauCible = marche ? 1 : 0; e.mandrin = true; e.serre = false;
      if (e.t > D.marche) { e.etape = 1; e.t = 0; e.vid = false; } // au départ, le tube sur la table est vide
    } else if (e.etape === 1 || e.etape === 3) {
      rpmCible = hydro ? TR_MIN : 0; eauCible = 1; e.mandrin = true; e.serre = false;
      // vidage en temps réel : l'avance est ralentie juste assez pour que la course finisse avec le vidage (+ 0,5 s) ;
      // forage plus lent que le vidage : rien ne change
      let va = v;
      const vid = recup.vidage;
      if (e.vid && e.tv < vid.DUREE) {
        const rv = vid.DUREE - e.tv + 0.5 - (e.etape === 1 ? D.reprise : 0);
        if (rv > 0) va = Math.min(v, (e.etape === 1 ? e.p + C : e.p) / rv);
      }
      const pas = hydro ? Math.min(va * dt * (e.rpm / TR_MIN), e.p) : 0;
      e.p -= pas; e.tige += pas; e.profondeur += pas;
      if (e.p <= 1e-6) { e.etape = e.etape === 1 ? 2 : 4; e.t = 0; }
    } else if (e.etape === 2) {
      eauCible = 1;
      const T = e.t;
      e.serre = T > 2;
      e.mandrin = !(T > 2.8 && T < D.reprise - 0.6);
      e.p = mix(0, C, lisse((T - 3) / (D.reprise - 4)));
      if (T > D.reprise) { e.etape = 3; e.t = 0; e.serre = false; }
    } else if (e.etape === 4) {
      // récupération au câble, tubes et tige vissée à la main (recup-dr.js), puis la tête la serre, en temps T = tA(e.t)
      const T = tA(e.t);
      eauCible = !e.fini && (e.t < 1.5 || e.t > POMPE[0]) ? 1 : 0; // eau coupée ; rouverte pour pousser le tube vide au fond
      e.serre = e.t > T_SERRE && e.t < LEV2[0] - 0.2; // (rouvert pour redescendre les tiges)
      e.mandrin = !(e.t > RC.mandrin && T < T_MANDRIN);
      // tiges levées à la fin de passe, redescendues avant de forer : mandrin fermé, elles suivent la tête
      const lv = leveTiges(e.t);
      e.tige -= lv - e.leve; e.leve = lv;
      e.p = lv + mix(0, C, lisse((T - 3) / 5));
      if (T > VISSE[0] && T < T_TRAIN) { // le mandrin serre la nouvelle tige : un tour lent (recup-dr.js, etatTige)
        const visse = lisse((T - VISSE[0]) / (VISSE[1] - VISSE[0]));
        if (visse > e.visse && dt > 0) vissage = ((visse - e.visse) * 2 * Math.PI) / dt;
        e.visse = visse;
      } else e.visse = 0;
      if (T >= T_TRAIN && e.tiges === Math.round(e.profondeur / ROD_L)) { e.tiges++; e.tige -= ROD_L; }
      if (e.t > D.ajout && recup.rackVide()) { e.t = D.ajout; e.fini = true; } // dernière tige du rack vissée : fin de la séquence
      else if (e.t > D.ajout) { e.etape = 1; e.t = 0; e.serre = false; e.mandrin = true; e.vid = true; e.tv = 0; e.vRun = e.tiges; }
    }
    // vidage de la carotte à la table pendant les étapes 1 à 3, toujours en temps réel (kv = 1 : jamais comprimé)
    if (e.vid && e.etape >= 1 && e.etape <= 3 && e.tv < recup.vidage.DUREE) {
      e.kv = 1;
      e.tv = Math.min(recup.vidage.DUREE, e.tv + dt);
    }
    e.rpm += (rpmCible - e.rpm) * (1 - Math.exp(-dt * (rpmCible > e.rpm ? 1.4 : 2.2)));
    if (rpmCible === 0) e.rpm = Math.max(0, e.rpm - 25 * dt); // (arrêt complet en 2 s, avant que le serre-tiges se ferme)
    if (vissage) e.rpm = (vissage * 60) / (2 * Math.PI);
    const tours = Math.min(e.rpm / 60, VISU_MAX + (e.rpm / 60 - VISU_MAX) * 0.02), dRot = tours * 2 * Math.PI * dt;
    e.rotation += dRot;
    if (e.mandrin && !e.serre) e.angleTige += dRot; // (la tige garde son angle quand le mandrin la reprend)
    e.eau += (eauCible - e.eau) * (1 - Math.exp(-dt * 2));
    if (e.etape === 1 || e.etape === 3) e.flaque = Math.min(1, e.flaque + dt * 0.02 * Math.sqrt(accel));
    // La galerie se mouille avec le temps de forage (pleine après 10 min de forage en temps réel) ; la brume d'eau de
    // forage monte quand l'eau coule et retombe lentement, eau coupée (environ 10 s). Valeurs d'aspect, non validées.
    if (e.etape === 1 || e.etape === 3) e.humid = Math.min(1, e.humid + dt * Math.sqrt(accel) / 600);
    e.brume += (e.eau - e.brume) * (1 - Math.exp(-dt * 0.1 * Math.sqrt(accel)));
  }

  // Reprise d'étape (écran de simulation) : allerEtape(i) remet le début de l'étape i de la tige en cours,
  // progression() donne l'avancement de l'étape (forage : course faite ; manœuvres : temps écoulé). La mise en
  // marche ne revient pas dans le cycle d'une tige : elle se reconstruit d'après le début de la 1re course
  // (tête arrêtée, eau coupée).
  const DUREES = [D.marche, 0, D.reprise, 0, D.ajout];
  // (D.ajout : fin de l'étape 5, tube vide au fond)
  const cycle = repriseCycle({
    e, avancer: avancerCycle, nombre: ETAPES.length, rapide: 600,
    copier: (s) => ({ ...s }),
    remettre: (x, s) => Object.assign(x, s),
    brute: () => (e.etape === 1 || e.etape === 3 ? 1 - e.p / C : e.t / DUREES[e.etape]),
    synthese: { 0: { depuis: 1, faire: (s) => ({ ...s, etape: 0, t: 0, rpm: 0, eau: 0, mandrin: true, serre: false, vid: false, tv: 0 }) } },
  });
  const avancer = cycle.avancer;

  const _m = new THREE.Matrix4(), _r = new THREE.Matrix4();
  let tPrec = null;
  function poser(temps) {
    const a = (e.etape === 1 || e.etape === 3) ? 0.00035 * (e.rpm / TR_MIN) : 0;
    gT.position.set(-e.p + a * Math.sin(temps * 97), a * Math.sin(temps * 131 + 1), a * Math.sin(temps * 113 + 2));
    gM.rotation.x = e.rotation;
    const dt = tPrec === null ? 0 : Math.min(0.1, Math.max(0, temps - tPrec));
    tPrec = temps;
    majBoyauxT(e.p, true, dt);
    train.matrix.copy(_m.makeTranslation(e.tige, AXIS_Y, 0)).multiply(_r.makeRotationX(e.angleTige));
    flaque.scale.set(0.15 + e.flaque * 0.75, 0.1 + e.flaque * 0.55, 1);
    // elle s'étale sur le plancher, vers l'arrière : son bord reste au bord du plancher, sans flotter sur la rigole
    flaque.position.x = fx0 - 0.36 - flaque.scale.x * 0.8;
    decor.humidite(e.humid, e.brume);
    retourEau.poser(e.flaque);
    recup.poserRecup(e.t); // overshot, câble, tubes intérieurs, tiges du rack (et vidage pendant la course suivante)
    recup.poserAide(temps);
    const bP = enceinteA(e.etape, e.t, _bPorte);
    porte?.poser(bP.ouvre, bP.verrou); // battant et verrou (aide-foreur qui entre ou sort), voyant
    poserTelecommande(dt);
    poserForeur(temps, dt);
  }

  // ---------------------------------------------------------------- repères des étiquettes (etiquettes.js)
  // Boîte de chaque organe au repos (repère de la foreuse, mât à 0°), relevée sur les pièces du modèle (P002), puis
  // portée par le groupe qui la déplace : gT (table, tête, mandrin), gAv (mât avancé), gB (assise basculée), machine (frame skud). Côté −Z :
  // face tournée vers le plancher de l'opérateur. Noms : manuel de pièces DR1500-U (data.json), en-tête de ce module.
  const B = { tete: new THREE.Box3(), mandrin: new THREE.Box3(), table: new THREE.Box3(), mat: new THREE.Box3(), verin: new THREE.Box3(), serre: new THREE.Box3(), treuil: new THREE.Box3() };
  for (const p of racine.children) {
    const ref = p.userData.partRef;
    p.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material)) return;
      for (let q = o; q; q = q.parent) if (!q.visible) return;
      let k = null;
      if (ref === '2') k = dans(o, 'P018') ? 'mandrin' : 'tete';
      else if (ref === '3') k = 'table';
      else if (ref === '5') { k = 'mat'; for (let q = o; q && q !== p; q = q.parent) if (q.userData.partRef === '8') k = 'verin'; }
      else if (ref === '10') k = 'serre';
      else if (ref === '14') k = 'treuil';
      if (k) B[k].expandByObject(o);
    });
  }
  const sur = (g, pt) => (c) => c.copy(pt).applyMatrix4(g.matrixWorld);
  const face = (b, k = 0.5) => new THREE.Vector3((b.min.x + b.max.x) / 2, b.min.y + (b.max.y - b.min.y) * k, b.min.z + 0.01);
  const REPERES = [
    { id: 'tete', nom: 'Tête XBH', b: B.tete, g: gT, pt: face(B.tete, 0.65), etapes: [0, 1, 3],
      texte: 'Fait tourner la tige : le moteur de rotation Rexroth et la chaîne triple entraînent la broche creuse à manchon NQ. Elle avance et recule le long du mât avec la table.',
      source: 'Tête XBH 91-100 (Usinage X-Spec), manuel p. 12 et 13' },
    { id: 'mandrin', nom: 'Mandrin', b: B.mandrin, g: gT, pt: face(B.mandrin), etapes: [1, 2, 3, 4],
      texte: 'Derrière la tête, il serre la tige et l\'entraîne avec la broche ; il s\'ouvre pour la reprise de course et l\'ajout de tige.',
      source: 'Mandrin Boyles 12HH (055A, 12,5°), manuel p. 18 à 20' },
    { id: 'serre-tiges', nom: 'Serre-tiges', b: B.serre, g: gAv, pt: B.serre.getCenter(new THREE.Vector3()).setY(B.serre.max.y - 0.01), etapes: [2, 4],
      texte: 'Fixe au bout avant du mât : il retient la tige quand le mandrin s\'ouvre (reprise de course, ajout de tige).',
      source: 'Serre-tiges Boyles 12HH (055B, 12,5°), manuel p. 21 à 24, sur sa base 55-4000 (p. 25)' },
    { id: 'table', nom: 'Table', b: B.table, g: gT, pt: face(B.table, 0.3), etapes: [1, 3],
      texte: 'Porte la tête ; elle coulisse sur le mât, poussée par le vérin d\'avance.',
      source: 'Table de forage 1500M MA609, manuel p. 5' },
    { id: 'verin', nom: 'Vérin d\'avance', b: B.verin, g: gAv, pt: face(B.verin), etapes: [1, 3],
      texte: 'Pousse la table et la tête le long du mât : course de 60 po (1 524 mm), deux courses par tige de 10 pi.',
      source: 'Cylindre de feed 61 po DR-FE3560H, manuel p. 4 (réf. 8)' },
    { id: 'mat', nom: 'Mât', b: B.mat, g: gAv, pt: new THREE.Vector3(B.mat.min.x + (B.mat.max.x - B.mat.min.x) * 0.2, (B.mat.min.y + B.mat.max.y) / 2, B.mat.min.z + 0.01),
      texte: 'Guide la table et la tête. Ici, l\'assise et le mât sont basculés de 30° sur les tourillons avant : trou descendant.',
      source: 'Mât 1500M MA601, manuel p. 4 ; assise 1500 GA601, p. 3' },
    { id: 'treuil', nom: 'Treuil', b: B.treuil, g: gB, pt: B.treuil.getCenter(new THREE.Vector3()).setY(B.treuil.max.y - 0.02),
      texte: 'Treuil de câble : sa vis d\'enroulement (1 700/2 100 m) range le câble sur le tambour ; chaîne RS40.',
      source: 'Hoist XW-2100 206-400, manuel p. 14 à 17' },
  ].filter((r) => !r.b.isEmpty()).map(({ b, g, pt, ...r }) => ({ ...r, point: sur(g, pt) }));
  // tige : entre l'avant de la tête (table en avant) et le serre-tiges, sur l'axe de forage
  if (!B.tete.isEmpty() && !B.serre.isEmpty()) {
    REPERES.push({ id: 'tige', nom: 'Tige de forage', etapes: [1, 4], point: sur(gAv, new THREE.Vector3((B.tete.max.x + B.serre.min.x) / 2, AXIS_Y, -ROD_R)),
      texte: 'Tige NQ de 10 pi : le mandrin l\'entraîne et l\'eau passe dedans jusqu\'à la couronne diamantée. Ce n\'est pas une pièce du manuel de la foreuse : elle est ajoutée ici pour montrer le forage.',
      source: 'Tige NQ (Ø 69,9 mm), hors manuel' });
  }
  if (porte) {
    REPERES.push({ id: 'porte', nom: 'Porte de l\'enceinte', etapes: [0, 4], point: (c) => c.copy(porte.voyant).setY(porte.voyant.y + 0.12),
      texte: 'Porte de la clôture de la foreuse. Fermée, son verrou entre dans le boîtier d\'interverrouillage : voyant vert, les fonctions hydrauliques sont permises. Verrou tiré ou porte ouverte : voyant rouge, aucune ne marche. Quand une fonction hydraulique marche, personne dans l\'enceinte, sauf le travailleur qui actionne le dead man (sur la paroi, à plus de 1,5 m de la foreuse).',
      source: 'Porte 1801020 (Machines Roger International) ; barrure à verrou 2210300 (Fortress Interlocks) ; consigne de la place de forage' });
  }
  // overshot et tube intérieur NQ de la récupération au câble (recup-dr.js)
  REPERES.push({ id: 'overshot', nom: 'Overshot', etapes: [4], point: (c) => (recup.recupVu.ov ? c.set(-recup.OV_L / 2, 0, 0).applyMatrix4(recup.overshot.matrixWorld) : false),
    texte: 'Au bout du câble du treuil : il descend dans les tiges, ses cliquets de levage (lifting dogs) saisissent la lance de la tête du tube intérieur, et le treuil le remonte avec la carotte. Décroché, il reste pendu au câble, côté foreuse.',
    source: 'Overshot NQ (Catalogue équipement 3D, Epiroc, page 32) ; hors manuel de la foreuse, comme la tige' });
  REPERES.push({ id: 'tube-interieur', nom: 'Tube intérieur', etapes: [4], point: (c) => (recup.recupVu.tube ? c.set(-recup.TUBE_L / 2, 0, 0).applyMatrix4(recup.recupVu.tube.matrixWorld) : false),
    texte: 'Tube de 10 pi qui reçoit la carotte NQ (47,6 mm) pendant la passe. Plein, il pèse plus de 45 kg (100 lb) : un bout au plancher avant de le prendre à la hanche, jamais au-dessus de la tête. Il est vidé sur la bracket du coffre ; un tube vide prend sa place au fond du trou.',
    source: 'Tube intérieur et tête NQ (head assembly) (Catalogue équipement 3D, Epiroc, pages 21 et 22) ; poids : consigne du formateur ; hors manuel de la foreuse' });
  // dead man : boîtier jaune suspendu au treillis de la paroi (décor), pas une pièce de la foreuse
  REPERES.push(repereDeadMan(decor.groupe, [0, 4]));
  if (tele) {
    REPERES.push({ id: 'telecommande', nom: 'Télécommande', etapes: [0], point: (c) => c.copy(COMMANDES).setY(COMMANDES.y + 0.08),
      texte: 'Télécommande à leviers de la console, hors de la clôture : arrêt d\'urgence coup-de-poing, leviers des fonctions de la foreuse. Le foreur s\'en sert seulement quand la porte est fermée et verrouillée et que personne n\'est dans l\'enceinte, sauf le travailleur qui actionne le dead man.',
      source: 'Console de commande P026 : ajout hors manuel, d\'après une photo du client ; consigne de la place de forage' });
  }

  // Ligne « en ce moment » de la mise en marche (porte et enceinte : enceinte.js), consigne de sécurité, parole du foreur
  const TXT_PORTE = {
    signe: 'L\'aide-foreur (helper) est encore dans l\'enceinte : le foreur (driller) lui fait signe d\'en sortir et de fermer la porte.',
    sort: 'L\'aide-foreur sort de l\'enceinte par la porte de la clôture.',
    ferme: 'Il ferme la porte et pousse le verrou dans le boîtier d\'interverrouillage (interlock).',
    verrou: 'Il ferme la porte et pousse le verrou dans le boîtier d\'interverrouillage (interlock).',
    vert: 'Voyant vert : porte fermée et verrouillée, personne dans l\'enceinte.',
    dehors: 'Voyant vert : porte fermée et verrouillée, personne dans l\'enceinte.',
  };
  const PHRASE = 'Sors de l\'enceinte et ferme la porte.';
  const _bP = enc.etat();
  const _bS = enc.etat(), sonPorte = { ouvre: 1, verrou: 1, point: porte?.voyant ?? null }; // son()
  // Ligne « en ce moment » : étape 5 (recup-dr.js), vidage de la carotte pendant la course suivante, mise en marche
  function phaseEnCours() {
    if (e.etape === 4) return recup.phase(e.t);
    if (e.etape !== 0) return recup.phaseVidage();
    if (e.t >= T_MARCHE) return 'Le foreur démarre à la télécommande : la tête monte à 900 tr/min, l\'eau de forage passe.';
    return TXT_PORTE[enceinteA(0, e.t, _bP).phase] ?? null;
  }
  function etatEnceinte() {
    const b = enceinteA(e.etape, e.t, _bP);
    const ok = verrouillee(b);
    const p = ok ? 'verrouillée' : b.ouvre > 0.995 ? 'ouverte' : b.ouvre > 0.005 ? 'en mouvement' : 'fermée';
    const v = ok ? 'vert' : 'rouge'; // couleur du voyant de la barrure
    return [['Porte de l\'enceinte', p, false, v], ['Hydraulique', ok ? 'permise' : 'bloquée', false, v]];
  }
  const C_VERT = 'Voyant vert : porte fermée et verrouillée, tout le monde est dehors. Le foreur peut actionner la fonction.';
  const C_ROUGE = 'Porte ouverte, voyant rouge : aucune fonction hydraulique ne marche (rotation, avance, mandrin, serre-tiges, tête).';
  // (porte qui se ferme, ou fermée sans son verrou : comme à la STM-1500, le bandeau dit la même chose que le panneau)
  const C_NON_VERROUILLEE = 'Porte pas verrouillée, voyant rouge : aucune fonction hydraulique ne marche (rotation, avance, mandrin, serre-tiges, tête).';
  const CONSIGNES = {
    signe: 'Personne dans l\'enceinte quand une fonction hydraulique marche, sauf le travailleur qui actionne le dead man. Le foreur fait sortir l\'aide-foreur et attend que la porte soit fermée et verrouillée (voyant vert).',
    sort: C_ROUGE, ferme: C_NON_VERROUILLEE, verrou: C_NON_VERROUILLEE, vert: C_VERT,
  };
  function consigneEnCours() {
    if (e.etape === 4) {
      const b = enceinteA(4, e.t, _bP);
      if (b.bloc && e.t >= PO.s2) return CONSIGNES[b.phase] ?? null; // il sort avant que la tête recule
      if (e.t >= PO.s2 && e.t < R2_AJOUT + 2.5) return C_VERT;
      return recup.consigne(e.t) ?? (e.t >= RC.ov0 && e.t < PO.e2 ? C_VERT : null);
    }
    if (e.etape !== 0) return recup.consigneVidage();
    const b = enceinteA(0, e.t, _bP);
    if (b.bloc) return CONSIGNES[b.phase] ?? null;
    return e.t < S_MARCHE.duree + 2.5 ? C_VERT : null; // juste après le voyant vert, jusqu'au démarrage
  }

  // Coupe du trou : avancement de la fin de passe et de la remontée du tube intérieur (coupe.js), calé sur la scène
  // (tiges levées de k 0,005 à 0,095, coup de pression de la pose avant 0,8885 (pression-eau.js), tiges redescendues
  // jusqu'à 0,96 : coupe-prise.js ; mêmes instants que la tête)
  const K_COUPE = [[0, 0], [LEV[0], 0.005], [LEV[1], 0.095], [RC.ov0, 0.1], [RC.ov1, 0.12], [RC.desc, 0.34], [RC.acc, 0.42], [RC.mont, 0.66], [POMPE[0], 0.68], [POMPE[1], 0.86], [POMPE[1] + 1, 0.8885], [LEV2[0], 0.89], [LEV2[1], 0.96], [D.ajout, 1]];
  function kCoupe(T) {
    for (let i = 1; i < K_COUPE.length; i++) {
      const [t1, k1] = K_COUPE[i], [t0, k0] = K_COUPE[i - 1];
      if (T <= t1) return k0 + ((k1 - k0) * (T - t0)) / (t1 - t0);
    }
    return 1;
  }
  let tSon = null;
  const sonDt = () => { const n = performance.now() / 1000, d = tSon === null ? 0 : n - tSon; tSon = n; return d; };

  const tete = new THREE.Vector3(), _parole = new THREE.Vector3(), _vB = new THREE.Vector3();
  const sortie = new THREE.Vector3(fx0 - 0.02, COLLET.y, 0);
  progres(1, 'Arrivée du foreur et de l\'aide-foreur');
  await attente.attendre(aide, foreur);
  return {
    decor,
    objet: tout,
    etapes: ETAPES,
    vues: {
      // caméras entre le front et la cage (x > −2,4), dégagées de la clôture, du garde-corps du plancher secondaire et des racks
      // (vue d'en haut : le garde-corps de bois du plancher secondaire cachait le serre-tiges ; au téléphone, vue d'avant : machine entière)
      ensemble: { nom: 'Ensemble', pos: [-2.0, 3.6, -1.4], cible: [0.08, 1.65, 0.94],
        etroit: { pos: [-4.52, 3.86, -4.14], cible: [0.7, 1.25, 0.9] } },
      // (toute la course de la tête dans l'image : la vue d'avant visait le serre-tiges)
      tete: { nom: 'Tête', pos: [-1.5, 3.0, -0.9], cible: [-0.15, 1.9, Z_AXE] },
      collet: { nom: 'Collet', pos: [1.3, 2.2, -0.1], cible: [FRONT_ROC.dr - 0.1, machine.position.y + COLLET.y, Z_AXE] },
      // de derrière, au-dessus du bout du mât et à côté du kit de poulie (plus bas, le mât et la poulie cachaient tout) ;
      // même vue au téléphone, sans recul (la caméra passerait derrière la clôture)
      arriere: { nom: 'Arrière', pos: [-2.35, 3.8, 0.35], cible: [0.8, 1.2, Z_AXE], etroit: { pos: [-2.35, 3.8, 0.35], cible: [0.8, 1.2, Z_AXE] } },
      // télécommande de la console, hors de la clôture : de la gauche du foreur (assis en x −4,74, z 1,61), un peu
      // derrière la télécommande, pour lire l'écran presque droit et voir les mains sur les leviers
      console: { nom: 'Console', pos: [-4.55, 2.05, 0.88], cible: [-3.75, 0.95, 1.5], etroit: { pos: [-4.45, 1.95, 0.92], cible: [-3.82, 0.97, 1.6] } },
      // table à carottes, comme pour la STM-1500 (même décor) : l'aide-foreur y pose le tube plein et le vide
      // (nom court : la barre des vues reste sur une ligne)
      table: { nom: 'Table', pos: [-4.9, 2.2, -0.2], cible: [-6.2, 1.05, -1.8], etroit: { pos: [-4.6, 2.6, -0.1], cible: [-6.2, 1.05, -1.8] } },
      // porte de l'enceinte, de l'extérieur : le foreur à la télécommande, la porte, l'aide-foreur qui sort
      porte: { nom: 'Porte', pos: [-5.9, 2.4, -1.9], cible: [-3.4, 1.15, 0.35] },
    },
    vueDepart: 'ensemble',
    suivre() {
      tete.set(TABLE.x - e.p, AXIS_Y + HEAD.spindleY * 0, 0).applyMatrix4(mAv);
      return machine.localToWorld(tete.clone());
    },
    avancer,
    // saut d'étape : les personnages ne se calent plus sur leur pose d'avant le saut (personnage.js oublier)
    allerEtape(i) { cycle.allerEtape(i); aide.oublier(); foreur.oublier(); },
    progression: cycle.progression,
    // rack vide : la séquence est finie (cycle.js) ; recommencer() remet le chantier comme au départ
    get fini() { return e.fini; },
    finTexte: `Les ${recup.N_RACK} tiges prêtes au rack sont toutes vissées au train.`,
    recommencer() { cycle.recommencer(); aide.oublier(); foreur.oublier(); },
    oublier() { aide.oublier(); foreur.oublier(); },
    premiere: cycle.premiere,
    poser,
    effets(dt, fx) {
      const k = e.eau * (e.etape === 1 || e.etape === 3 ? 1 : 0.4);
      // l'eau sort autour des tiges (espace annulaire), coule sur le front et le plancher, s'égoutte à l'arrêt
      retourEau.effets(dt, fx, k, e.rpm / TR_MIN);
      if (k > 0.05) {
        const p = machine.localToWorld(sortie.clone());
        // brume : eau pulvérisée au collet pendant le forage (comme pour la STM-1500)
        if ((e.etape === 1 || e.etape === 3) && Math.random() < dt * 5 * k) fx.emettre('brume', 1, p, _vB.set(-0.12, 0.06, 0), 0.05);
      }
    },
    // sons (sons.js) : la pompe hydraulique monte en charge avec la rotation (seulement après le voyant vert) et
    // redescend à l'arrêt (ralenti 0,35 : valeur non validée) ; porte, verrou, mandrin et serre-tiges donnent les sons
    // de manœuvre ; treuil (récupération au câble, recup-dr.js)
    son() {
      const fore = e.etape === 1 || e.etape === 3, treuil = recup.treuil(sonDt());
      const b = enceinteA(e.etape, e.t, _bS);
      if (porte) { sonPorte.ouvre = b.ouvre; sonPorte.verrou = b.verrou; }
      return { moteur: 1, hz: 60, rotation: e.rpm / TR_MIN, trMin: e.rpm, eau: e.eau * (fore ? 1 : 0.4), air: 0, frappe: 0, roc: fore ? e.rpm / TR_MIN : 0,
        pompe: 0.35 + 0.65 * Math.max(e.rpm / TR_MIN, treuil), treuil, ventilation: 1,
        etape: e.etape, t: e.t, mandrin: e.mandrin, serre: e.serre, porte: porte ? sonPorte : null };
    },
    tremblement() { return (e.etape === 1 || e.etape === 3) ? 0.0006 * (e.rpm / TR_MIN) : 0; },
    mesures() {
      const fore = e.etape === 1 || e.etape === 3;
      return [
        ['Profondeur', `${e.profondeur.toFixed(2).replace('.', ',')} m`],
        ['Tiges', `${e.tiges}`],
        ['Rotation', `${Math.round(e.rpm)} tr/min`, e.visse > 0 && e.rpm > 0],
        ['Pénétration', fore ? `${Math.round(PENETRATION * 100)} cm/min` : '—', fore],
        ['Eau', `${Math.round(e.eau * 40)} L/min`], // guide Epiroc pour la taille NQ : 36 à 50 L/min
        ['Mandrin', e.mandrin ? 'fermé' : 'ouvert'],
        ['Serre-tiges', e.serre ? 'fermé' : 'ouvert'],
        ['Course', `${Math.round(Math.max(0, C - e.p) * 1000)} / ${Math.round(C * 1000)} mm`],
        ...etatEnceinte(),
      ];
    },
    get etape() { return e.etape; },
    estForage() { return e.etape === 1 || e.etape === 3; },
    // coupe du trou (coupe.js) : passe = longueur forée depuis la dernière tige / tube intérieur de 10 pi ; pendant
    // l'ajout de tige, retrait = avancement de la fin de passe et de la remontée du tube intérieur
    carottier: 'NQ', // série du carottier à câble montré en coupe (même taille que les tiges)
    fond() {
      return {
        fore: e.etape === 1 || e.etape === 3, rpm: e.rpm, eau: e.eau, profondeur: e.profondeur, tiges: e.tiges,
        passe: e.etape === 4 ? 1 : Math.max(0, Math.min(1, e.profondeur / ROD_L - (e.tiges - 1))),
        retrait: e.etape === 4 ? kCoupe(e.t) : null,
      };
    },
    reperes() { return REPERES; },
    // ce qui se passe en ce moment dans l'étape (ligne sous le texte de l'étape)
    phase: phaseEnCours,
    // consigne de sécurité en cours (porte de l'enceinte, interverrouillage) : texte du bandeau, ou null
    consigne: consigneEnCours,
    // ce que dit un personnage : { qui, texte, point (monde, au-dessus de sa tête) }, ou null
    parole() {
      const b = enceinteA(e.etape, e.t, _bP);
      if (b.signe === null || b.signe < 0.35 || b.signe > FIN_SIGNE + 0.6) return null;
      return { qui: 'Le foreur', texte: PHRASE, point: _parole.copy(foreur.articulations.tete).setY(foreur.articulations.tete.y + 0.32) };
    },
    // instants de l'étape 1 (sortie de l'aide-foreur), pour les essais
    chrono: { marche: T_MARCHE, vert: S_MARCHE.vert, sortie: S_MARCHE.duree, RC, PO, RT: recup.RT, R2: R2_AJOUT, POMPE, ajout: D.ajout },
    recup, etat: e, essais: { train }, // essais (recup-dr.js ; état du cycle, tiges)
  };
}
