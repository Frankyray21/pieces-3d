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
//   5. ajout d'une tige : tête reculée, nouvelle tige enfilée par l'arrière du mandrin et de la broche creuse,
//      vissée sur le train ; puis le cycle reprend.
// Vitesses typiques du forage au diamant : rotation 900 tr/min, pénétration d'environ 10 cm/min dans le roc dur (non validée),
// eau environ 40 L/min (forage accéléré, réglable ; manœuvres en temps réel). Tige NQ (Ø 69,9 mm, layout.js RODS) :
// ajoutée seulement pour montrer le forage, comme pour la STM-1500.
import * as THREE from 'three';
import { buildProcedural } from '../viewer/assembly.js';
import { usureCubex } from '../viewer/usure.js';
import builders from '../models/dr1500-u/index.js';
import { TILT, TABLE, AXIS_Y, RODS, CHUCK, HEAD } from '../models/dr1500-u/layout.js';
import { pattesExtension, plaqueAncrage } from '../models/dr1500-u/parts/ensemble-pieces.js';
import * as shapes from '../viewer/shapes.js';
import { fondre } from './fusion.js';
import { chargerPlancher, PONT } from './plancher.js';
import { repriseCycle } from './cycle.js';
import { MOTEUR_ORIFICES } from '../models/dr1500-u/parts/P011.js';
import { BoyauSouple, tubeFixe, retirerDans } from './boyau-souple.js';
import { telecommandeDR } from './console-commandes.js';

const IN = 0.0254;
const C = TABLE.travel; // course de 60 po
const ROD_L = 120 * IN; // tige de 10 pi = deux courses
const ROD_R = RODS.NQ / 2;
const BASCULE = (-30 * Math.PI) / 180; // assise basculée sur les tourillons avant : avant du mât vers le bas
// Pattes d'extension dans la bascule de la simulation (unité réelle 2912 : œil haut dans le repère de l'assise au
// repos, pied [x, y] dans le repère foreuse, axes ±z en haut et au pied).
const PATTES = { haut: [-0.32, 0.66], pied: [-1.2, 0.065], z: 0.46, zPied: 0.31 };
const Z_AXE = 1.07; // axe de forage en travers de la galerie (visite : z = −1,07)
const FACE = 2.29; // front de taille (repère de la simulation)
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

export async function charger({ qualite, pause, progres, profondeur = 150 }) {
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
  const fixe = [], bascule = [], table = [], mandrin = [];
  racine.updateMatrixWorld(true);
  for (const p of racine.children) {
    const ref = p.userData.partRef;
    if (ref === '8' || ref === '9') continue;
    p.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material)) return;
      for (let q = o; q; q = q.parent) if (!q.visible) return;
      if (ref === '13' || ref === '15' || ref === 'pattes-sim') fixe.push(o);
      else if (ref === '2' || ref === '3') (dans(o, 'P018') ? mandrin : table).push(o);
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
  const gT = new THREE.Group();
  for (const m of fondre(table, racine)) gT.add(m);
  const gM = new THREE.Group(); // mandrin : tourne autour de l'axe de forage
  gM.position.set(0, AXIS_Y, 0);
  const gMi = new THREE.Group();
  gMi.position.set(0, -AXIS_Y, 0);
  for (const m of fondre(mandrin, racine)) gMi.add(m);
  gM.add(gMi);
  gT.add(gM);
  gB.add(gT);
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
  const neuve = new THREE.Mesh(geoNeuve, matTige);
  neuve.castShadow = true;
  neuve.visible = false;
  neuve.matrixAutoUpdate = false;
  gB.add(train, neuve);

  // Place sur le plancher : frame skud sur le plancher, axe en z = 1,07, plaque de pied au front.
  machine.updateMatrixWorld(true);
  const bb = new THREE.Box3();
  gB.traverse((o) => { if (o.isMesh && o !== train && o !== neuve) bb.expandByObject(o); });
  machine.position.set(FACE - 0.03 - bb.max.x, PONT, Z_AXE);
  machine.updateMatrixWorld(true);

  // Collet : l'axe de forage (repère basculé) rencontre le front.
  const a0 = new THREE.Vector3(0, AXIS_Y, 0).applyMatrix4(gB.matrix);
  const d0 = new THREE.Vector3(1, 0, 0).transformDirection(gB.matrix);
  const fx0 = FACE - machine.position.x; // front dans le repère de la foreuse
  const COLLET = a0.clone().addScaledVector(d0, (fx0 - a0.x) / d0.x);

  const cf = document.createElement('canvas');
  cf.width = cf.height = 256;
  const xf = cf.getContext('2d');
  for (let k = 0; k < 14; k++) {
    const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 50, cx = 128 + Math.cos(a) * r * 0.6, cy = 128 + Math.sin(a) * r * 0.6;
    const gr = xf.createRadialGradient(cx, cy, 0, cx, cy, 40 + Math.random() * 40);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    xf.fillStyle = gr; xf.fillRect(0, 0, 256, 256);
  }
  const flaque = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshStandardMaterial({ color: 0x4b463f, roughness: 0.05, metalness: 0, transparent: true, alphaMap: new THREE.CanvasTexture(cf), depthWrite: false, envMapIntensity: 1.6 }));
  flaque.rotation.x = -Math.PI / 2;
  flaque.position.set(fx0 - 0.55, 0.004, 0);
  flaque.scale.set(0.01, 0.01, 1);
  machine.add(flaque);
  const cc = document.createElement('canvas');
  cc.width = 128; cc.height = 512;
  const xc = cc.getContext('2d');
  for (let k = 0; k < 9; k++) {
    const x0 = 64 + (Math.random() - 0.5) * 20, x1 = 64 + (Math.random() - 0.5) * 90, l = 2 + Math.random() * 7;
    const gr = xc.createLinearGradient(0, 0, 0, 512);
    gr.addColorStop(0, 'rgba(255,255,255,0.95)'); gr.addColorStop(0.7, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0.15)');
    xc.strokeStyle = gr; xc.lineWidth = l; xc.lineCap = 'round';
    xc.beginPath(); xc.moveTo(x0, 0);
    xc.bezierCurveTo(x0 + (Math.random() - 0.5) * 30, 170, x1 + (Math.random() - 0.5) * 30, 340, x1, 512);
    xc.stroke();
  }
  const hC = Math.max(0.1, COLLET.y);
  const coulee = new THREE.Mesh(new THREE.PlaneGeometry(0.5, hC), new THREE.MeshStandardMaterial({
    color: 0x6a645b, roughness: 0.12, metalness: 0, transparent: true, alphaMap: new THREE.CanvasTexture(cc), depthWrite: false, envMapIntensity: 1.8,
    polygonOffset: true, polygonOffsetFactor: -2,
  }));
  coulee.rotation.y = -Math.PI / 2;
  coulee.position.set(fx0 - 0.006, hC / 2, 0);
  coulee.material.opacity = 0;
  machine.add(coulee);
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
  matBoyau ||= new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.6 });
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
    _mT.copy(machine.matrix).multiply(gB.matrix).multiply(_mt.makeTranslation(-p, 0, 0));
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

  const tout = new THREE.Group();
  tout.add(machine, vivant);

  progres(1, 'Prête');

  const ETAPES = [
    { titre: 'Mise en marche', texte: 'Groupe hydraulique en marche : la tête XBH monte à 900 tr/min, l\'eau de forage passe par la tige jusqu\'à la couronne diamantée.' },
    { titre: 'Forage : 1re course', texte: 'Le mandrin Boyles 12HH serre la tige ; le vérin d\'avance pousse la table et la tête le long du mât (course de 60 po, 1 524 mm). L\'eau ressort au collet, chargée de boue de roc.' },
    { titre: 'Reprise de course', texte: 'Rotation arrêtée. Le serre-tiges se ferme sur la tige, le mandrin s\'ouvre et la tête recule le long de la tige.' },
    { titre: 'Forage : 2e course', texte: 'Mandrin refermé, serre-tiges ouvert : la tête avance encore de 1 524 mm, jusqu\'au bout de la tige de 10 pi.' },
    { titre: 'Ajout d\'une tige', texte: 'Eau coupée, serre-tiges fermé, mandrin ouvert, tête reculée ; la nouvelle tige est enfilée par l\'arrière du mandrin et de la broche creuse et vissée sur le train, puis le mandrin se referme.' },
  ];

  // p : recul de la table (0 = en avant, C = en arrière) ; tige : bout arrière du train (repère du mât)
  const TIGE0 = X_ARRIERE - C;
  const e = { etape: 0, t: 0, p: C, tige: TIGE0, rotation: 0, angleTige: 0, rpm: 0, neuve: null, eau: 0, mandrin: true, serre: false, tiges: 1, profondeur: 0, flaque: 0.01 };
  // Trou déjà foré au départ (Réglages, « Profondeur du trou au départ », ou adresse +prof150) : une tige de 10 pi
  // de plus par 3,048 m forés ; la passe commence au fond, la tige du haut vient d'être vissée (150 m : 50 tiges,
  // fond à 149,35 m).
  e.tiges = Math.max(1, Math.round(Math.max(0, profondeur) / ROD_L) + 1);
  e.profondeur = (e.tiges - 1) * ROD_L;
  const D = { marche: 3, reprise: 8, ajout: 24 };

  function avancerCycle(dt, accel) {
    e.t += dt;
    const v = (PENETRATION / 60) * accel;
    let rpmCible = 0, eauCible = 0;
    if (e.etape === 0) {
      rpmCible = TR_MIN; eauCible = 1; e.mandrin = true; e.serre = false;
      if (e.t > D.marche) { e.etape = 1; e.t = 0; }
    } else if (e.etape === 1 || e.etape === 3) {
      rpmCible = TR_MIN; eauCible = 1; e.mandrin = true; e.serre = false;
      const pas = Math.min(v * dt * (e.rpm / TR_MIN), e.p);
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
      const T = e.t;
      eauCible = T < 1.5 ? 1 : 0;
      e.serre = true;
      e.mandrin = !(T > 2.5 && T < D.ajout - 1);
      e.p = mix(0, C, lisse((T - 3) / 5));
      if (T > 8 && T < 20.5) {
        const desc = lisse((T - 8) / 3), enfile = lisse((T - 11) / 5), visse = lisse((T - 16) / 3);
        e.neuve = { x: e.tige - ROD_L - 1.2 * (1 - enfile) - 0.03 * (1 - visse), y: 0.45 * (1 - desc), a: visse * 8 * Math.PI };
      } else e.neuve = null;
      if (T >= 20.5 && e.tiges === Math.round(e.profondeur / ROD_L)) { e.tiges++; e.tige -= ROD_L; }
      if (T > D.ajout) { e.etape = 1; e.t = 0; e.serre = false; e.mandrin = true; }
    }
    e.rpm += (rpmCible - e.rpm) * (1 - Math.exp(-dt * (rpmCible > e.rpm ? 1.4 : 2.2)));
    if (e.rpm < 0.5 && rpmCible === 0) e.rpm = 0;
    const tours = Math.min(e.rpm / 60, VISU_MAX + (e.rpm / 60 - VISU_MAX) * 0.02);
    e.rotation += tours * 2 * Math.PI * dt;
    if (e.mandrin && !e.serre) e.angleTige = e.rotation;
    e.eau += (eauCible - e.eau) * (1 - Math.exp(-dt * 2));
    if (e.etape === 1 || e.etape === 3) e.flaque = Math.min(1, e.flaque + dt * 0.02 * Math.sqrt(accel));
  }

  // Reprise d'étape (écran de simulation) : allerEtape(i) remet le début de l'étape i de la tige en cours,
  // progression() donne l'avancement de l'étape (forage : course faite ; manœuvres : temps écoulé). La mise en
  // marche ne revient pas dans le cycle d'une tige : elle se reconstruit d'après le début de la 1re course
  // (tête arrêtée, eau coupée).
  const DUREES = [D.marche, 0, D.reprise, 0, D.ajout];
  const cycle = repriseCycle({
    e, avancer: avancerCycle, nombre: ETAPES.length, rapide: 600,
    copier: (s) => ({ ...s, neuve: s.neuve && { ...s.neuve } }),
    remettre: (x, s) => Object.assign(x, s),
    brute: () => (e.etape === 1 || e.etape === 3 ? 1 - e.p / C : e.t / DUREES[e.etape]),
    synthese: { 0: { depuis: 1, faire: (s) => ({ ...s, etape: 0, t: 0, rpm: 0, eau: 0, mandrin: true, serre: false, neuve: null }) } },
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
    neuve.visible = !!e.neuve;
    if (e.neuve) neuve.matrix.copy(_m.makeTranslation(e.neuve.x, AXIS_Y + e.neuve.y, 0)).multiply(_r.makeRotationX(e.neuve.a));
    flaque.scale.set(0.15 + e.flaque * 0.75, 0.1 + e.flaque * 0.55, 1);
    coulee.material.opacity = Math.min(1, e.flaque * 3);
  }

  // ---------------------------------------------------------------- repères des étiquettes (etiquettes.js)
  // Boîte de chaque organe au repos (repère de la foreuse, mât à 0°), relevée sur les pièces du modèle (P002), puis
  // portée par le groupe qui la déplace : gT (table, tête, mandrin), gB (mât basculé), machine (frame skud). Côté −Z :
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
    { id: 'serre-tiges', nom: 'Serre-tiges', b: B.serre, g: gB, pt: B.serre.getCenter(new THREE.Vector3()).setY(B.serre.max.y - 0.01), etapes: [2, 4],
      texte: 'Fixe au bout avant du mât : il retient la tige quand le mandrin s\'ouvre (reprise de course, ajout de tige).',
      source: 'Serre-tiges Boyles 12HH (055B, 12,5°), manuel p. 21 à 24, sur sa base 55-4000 (p. 25)' },
    { id: 'table', nom: 'Table', b: B.table, g: gT, pt: face(B.table, 0.3), etapes: [1, 3],
      texte: 'Porte la tête ; elle coulisse sur le mât, poussée par le vérin d\'avance.',
      source: 'Table de forage 1500M MA609, manuel p. 5' },
    { id: 'verin', nom: 'Vérin d\'avance', b: B.verin, g: gB, pt: face(B.verin), etapes: [1, 3],
      texte: 'Pousse la table et la tête le long du mât : course de 60 po (1 524 mm), deux courses par tige de 10 pi.',
      source: 'Cylindre de feed 61 po DR-FE3560H, manuel p. 4 (réf. 8)' },
    { id: 'mat', nom: 'Mât', b: B.mat, g: gB, pt: new THREE.Vector3(B.mat.min.x + (B.mat.max.x - B.mat.min.x) * 0.2, (B.mat.min.y + B.mat.max.y) / 2, B.mat.min.z + 0.01),
      texte: 'Guide la table et la tête. Ici, l\'assise et le mât sont basculés de 30° sur les tourillons avant : trou descendant.',
      source: 'Mât 1500M MA601, manuel p. 4 ; assise 1500 GA601, p. 3' },
    { id: 'treuil', nom: 'Treuil', b: B.treuil, g: gB, pt: B.treuil.getCenter(new THREE.Vector3()).setY(B.treuil.max.y - 0.02),
      texte: 'Treuil de câble : sa vis d\'enroulement (1 700/2 100 m) range le câble sur le tambour ; chaîne RS40.',
      source: 'Hoist XW-2100 206-400, manuel p. 14 à 17' },
  ].filter((r) => !r.b.isEmpty()).map(({ b, g, pt, ...r }) => ({ ...r, point: sur(g, pt) }));
  // tige : entre l'avant de la tête (table en avant) et le serre-tiges, sur l'axe de forage
  if (!B.tete.isEmpty() && !B.serre.isEmpty()) {
    REPERES.push({ id: 'tige', nom: 'Tige de forage', etapes: [1, 4], point: sur(gB, new THREE.Vector3((B.tete.max.x + B.serre.min.x) / 2, AXIS_Y, -ROD_R)),
      texte: 'Tige NQ de 10 pi : le mandrin l\'entraîne et l\'eau passe dedans jusqu\'à la couronne diamantée. Ce n\'est pas une pièce du manuel de la foreuse : elle est ajoutée ici pour montrer le forage.',
      source: 'Tige NQ (Ø 69,9 mm), hors manuel' });
  }

  const tete = new THREE.Vector3();
  const sortie = new THREE.Vector3(fx0 - 0.02, COLLET.y, 0);
  return {
    decor,
    objet: tout,
    etapes: ETAPES,
    vues: {
      // caméras entre le front et la cage (x > −2,4), dégagées de la clôture, du garde-corps du plancher secondaire et des racks
      ensemble: { nom: 'Ensemble', pos: [-2.2, 2.7, -1.9], cible: [0.7, 1.25, 0.9] },
      tete: { nom: 'Tête', pos: [-1.0, 2.5, -0.6], cible: [0.4, 1.6, Z_AXE] },
      collet: { nom: 'Collet', pos: [1.3, 2.2, -0.1], cible: [FACE - 0.1, machine.position.y + COLLET.y, Z_AXE] },
      // téléphone : vue plongeante depuis la cage, dans l'axe (reculer mettrait la caméra derrière la clôture)
      arriere: { nom: 'Arrière', pos: [-2.3, 2.0, 1.7], cible: [1.2, 1.0, 1.0], etroit: { pos: [-2.3, 3.9, Z_AXE], cible: [1.2, 0.6, Z_AXE] } },
    },
    vueDepart: 'ensemble',
    suivre() {
      tete.set(TABLE.x - e.p, AXIS_Y + HEAD.spindleY * 0, 0).applyMatrix4(gB.matrix);
      return machine.localToWorld(tete.clone());
    },
    avancer,
    allerEtape: cycle.allerEtape,
    progression: cycle.progression,
    poser,
    effets(dt, fx) {
      const k = e.eau * (e.etape === 1 || e.etape === 3 ? 1 : 0.4);
      if (k > 0.05) {
        const p = machine.localToWorld(sortie.clone());
        fx.emettre('boue', Math.round(k * 4 * Math.random() + k), p, new THREE.Vector3(-0.12, -0.35, 0), 0.12);
        if (Math.random() < k * 0.7) fx.emettre('eau', 3, p, new THREE.Vector3(-0.45, 0.05, 0), 0.35);
      }
    },
    son() {
      const fore = e.etape === 1 || e.etape === 3;
      return { moteur: 1, hz: 60, rotation: e.rpm / TR_MIN, trMin: e.rpm, eau: e.eau * (fore ? 1 : 0.4), air: 0, frappe: 0, roc: fore ? e.rpm / TR_MIN : 0, pompe: fore ? 1 : 0.4,
        ventilation: 1 };
    },
    tremblement() { return (e.etape === 1 || e.etape === 3) ? 0.0006 * (e.rpm / TR_MIN) : 0; },
    mesures() {
      const fore = e.etape === 1 || e.etape === 3;
      return [
        ['Profondeur', `${e.profondeur.toFixed(2)} m`],
        ['Tiges', `${e.tiges}`],
        ['Rotation', `${Math.round(e.rpm)} tr/min`],
        ['Pénétration', fore ? `${Math.round(PENETRATION * 100)} cm/min` : '—', fore],
        ['Eau', `${Math.round(e.eau * 40)} L/min`], // guide Epiroc pour la taille NQ : 36 à 50 L/min
        ['Mandrin', e.mandrin ? 'fermé' : 'ouvert'],
        ['Serre-tiges', e.serre ? 'fermé' : 'ouvert'],
        ['Course', `${Math.round((C - e.p) * 1000)} / ${Math.round(C * 1000)} mm`],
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
        retrait: e.etape === 4 ? Math.min(1, e.t / D.ajout) : null,
      };
    },
    reperes() { return REPERES; },
  };
}
