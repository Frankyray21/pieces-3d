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
//
// Personnes et sécurité (comme pour la STM-1500) : le foreur (avatar détaillé, personnage.js) est assis à la
// télécommande de la console (chaise de bureau haute), hors de la clôture ; l'aide-foreur (avatar détaillé T2) est dans l'enceinte au départ.
// Consigne de la place de forage : aucune fonction hydraulique (rotation, avance, mandrin, serre-tiges, tête) quand la
// porte de la clôture est ouverte ou que quelqu'un est dans l'enceinte. La porte et sa barrure à verrou sont dans le
// décor commun aux deux foreuses (porte-cloture.js) ; avant la mise en marche, le foreur fait signe à l'aide-foreur de
// sortir (« Sors de l'enceinte et ferme la porte. ») ; il sort, ferme la porte, pousse le verrou (voyant vert), puis
// seulement la rotation démarre (enceinte.js). Il surveille ensuite la foreuse de l'extérieur, devant la porte fermée.
import * as THREE from 'three';
import { buildProcedural } from '../viewer/assembly.js';
import { usureCubex } from '../viewer/usure.js';
import builders from '../models/dr1500-u/index.js';
import { TILT, TABLE, AXIS_Y, RODS, CHUCK, HEAD } from '../models/dr1500-u/layout.js';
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
import { creerPersonnage, allure } from './personnage.js';
import { creerChaise } from './chaise-foreur.js';
import { porteCloture } from './porte-cloture.js';
import { creerEnceinte } from './enceinte.js';
import { creerRetourEau } from './retour-eau.js';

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
  for (const p of racine.children) {
    const ref = p.userData.partRef;
    if (ref === '8' || ref === '9') continue;
    p.traverse((o) => {
      if (!o.isMesh || Array.isArray(o.material)) return;
      for (let q = o; q; q = q.parent) if (!q.visible) return;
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
  const neuve = new THREE.Mesh(geoNeuve, matTige);
  neuve.castShadow = true;
  neuve.visible = false;
  neuve.matrixAutoUpdate = false;
  gAv.add(train, neuve);

  // Place sur le plancher : frame skud sur le plancher, axe en z = 1,07, plaque de pied au front.
  machine.updateMatrixWorld(true);
  const bb = new THREE.Box3();
  gB.traverse((o) => { if (o.isMesh && o !== train && o !== neuve) bb.expandByObject(o); });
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
  const enc = creerEnceinte(porte, { chemin: CHEMIN_A });
  const S_MARCHE = enc.sortie(POSTE_A, CAP_A); // étape 1 : avant la mise en marche
  /**
   * Aide-foreur et porte à l'instant t de l'étape (b : enc.etat()) : à l'étape 1, signe du foreur, sortie, porte
   * fermée et verrouillée (b.bloc : bloc en cours ; b.signe : temps depuis le début du signe, ou null) ; ensuite
   * dehors, devant la porte fermée et verrouillée.
   */
  function enceinteA(etape, t, b) {
    b.signe = null; b.dedans = false; b.bloc = null;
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

  const aide = creerPersonnage({ nom: 'aide-foreur', t2: true, lampe: qualite.niveau === 'haute', mobile: qualite.niveau === 'basse', compiler });
  vivant.add(aide.objet);
  const solA = () => SOL_PL;
  const _ta = { p: new THREE.Vector3(), cap: 0, d: 0, b: enc.etat() }, _tb = { p: new THREE.Vector3(), cap: 0, d: 0, b: enc.etat() };
  const _aDir = new THREE.Vector3(), _af = new THREE.Vector3(), _ag = new THREE.Vector3(), _ad = new THREE.Vector3(), _ap = new THREE.Vector3();
  const HAUT = new THREE.Vector3(0, 1, 0);
  const epA = [new THREE.Vector3(), new THREE.Vector3()]; // épaules (estimées)
  const pasAide = { pieds: [new THREE.Vector3(), new THREE.Vector3()], centre: new THREE.Vector3(), bob: 0, phase: 0, ampleur: 0 };
  const mainsA = [new THREE.Vector3(), new THREE.Vector3()];
  const regardA = new THREE.Vector3();
  const prisesA = [0, 1].map(() => ({ point: new THREE.Vector3(), axe: new THREE.Vector3() }));
  const poseAide = { pieds: pasAide.pieds, centre: pasAide.centre, cap: 0, bob: 0, mains: [null, null], poids: [1, 1], prises: [null, null], serre: [1, 1], regard: regardA, balance: pasAide, souffle: 0 };
  /** Trajet de l'aide-foreur à l'instant t de l'étape : position au sol, cap, pas faits ; out.b : porte, mains, regard. */
  function trajetAide(t, out) {
    const b = enceinteA(e.etape, t, out.b);
    out.p.copy(b.p); out.cap = b.cap; out.d = b.d;
    return out;
  }
  // Regard au sol avant l'ouverture de la porte de la clôture (comme pour la STM-1500 ; le plancher est plat ici) : quand
  // son trajet y passe dans les 2,7 s qui viennent, il baisse la tête vers le sol, 1 à 1,5 m devant ses pieds, environ une
  // seconde (de 1,9 s à 0,6 s avant d'y arriver), puis la relève ; seulement en avançant ; la tête n'y va qu'aux 6/10
  // (les yeux font le reste). wSol : part du regard au sol ; rSol : point du sol regardé. (valeurs non validées)
  const rSol = new THREE.Vector3();
  const _tc = { p: new THREE.Vector3(), cap: 0, d: 0, b: enc.etat() };
  let wSol = 0;
  function regardSol(t, p, u, v, f) {
    wSol = 0;
    if (v < 0.15 || u.x * f.x + u.z * f.z < 0.5) return;
    const xP = porte ? porte.axe.x : -3.01;
    let px = p.x, tauE = -1, sR = 0;
    for (let tau = 0.3; tau <= 2.71; tau += 0.3) {
      const q = trajetAide(t + tau, _tc).p;
      const sq = Math.hypot(q.x - p.x, q.z - p.z);
      if (sq <= 1.5) { sR = sq; rSol.copy(q); } // point du trajet le plus loin à moins de 1,5 m
      if ((q.x - xP) * (px - xP) < 0 && q.z > -1.0 && q.z < 0.3) { tauE = tau; break; } // ouverture (z −0,85 à 0,13)
      px = q.x;
    }
    if (tauE < 0) return;
    wSol = 0.6 * Math.min(1, (v - 0.15) / 0.2) * lisse((2.1 - tauE) / 0.5) * lisse((tauE - 0.3) / 0.5);
    if (sR < 1.0) rSol.set(p.x + u.x, 0, p.z + u.z); // au moins 1 m devant lui
    rSol.y = SOL_PL;
  }
  /** Pose de l'aide-foreur : pas (vitesse et sens sur ±0,12 s), mains sur la poignée et le bouton du verrou, salut,
   *  regard (repris de la STM-1500, sans les tubes). */
  function poserAide(temps) {
    const t = e.t;
    trajetAide(t + 0.12, _tb);
    const dPlus = _tb.d;
    _aDir.copy(_tb.p);
    trajetAide(Math.max(0, t - 0.12), _tb);
    const v = (dPlus - _tb.d) / (t + 0.12 - Math.max(0, t - 0.12));
    _aDir.sub(_tb.p).setY(0);
    trajetAide(t, _ta);
    const dep = _aDir.length(), kd = Math.min(1, dep / 0.06);
    // part des pas qui le fait avancer (le reste : il tourne sur place) : le pied posé reste fixe au sol (allure) ;
    // petits pas quand il tourne sur place (ampleur réglée sur la vitesse d'avance, comme pour la STM-1500)
    const rho = dPlus - _tb.d > 1e-4 ? Math.min(1, dep / (dPlus - _tb.d)) : 0;
    const vPas = Math.min(v, dep / (t + 0.12 - Math.max(0, t - 0.12)) + 0.3);
    _aDir.multiplyScalar(dep > 1e-9 ? kd / dep : 0).addScaledVector(_af.set(Math.sin(_ta.cap), 0, Math.cos(_ta.cap)), 1 - kd);
    pasAide.t = t; // (pied posé qui garde sa place et son orientation d'une image à l'autre : allure)
    allure(_ta.p, _ta.cap, _ta.d, vPas, solA, pasAide, _aDir.lengthSq() > 1e-6 ? _aDir.normalize() : null, rho);
    const f = _af.set(Math.sin(_ta.cap), 0, Math.cos(_ta.cap)), g = _ag.set(f.z, 0, -f.x); // devant, gauche
    regardSol(t, _ta.p, _aDir, dep / (t + 0.12 - Math.max(0, t - 0.12)), f);
    for (let i = 0; i < 2; i++) epA[i].copy(_ta.p).addScaledVector(g, (i ? -1 : 1) * aide.mesures.demiEpaules).setY(SOL_PL + aide.mesures.hauteurEpaule);
    const poitrine = _ap.copy(epA[0]).add(epA[1]).multiplyScalar(0.5).addScaledVector(HAUT, -0.1);
    const { mains, poids, prises } = poseAide;
    mains[0] = mains[1] = null; poids[0] = poids[1] = 1; prises[0] = prises[1] = null;
    // main i refermée sur l'axe dir au point pt (poignée, bouton du verrou) : poignet un peu avant le point tenu
    const serrer = (i, pt, dir) => {
      prisesA[i].point.copy(pt); prisesA[i].axe.copy(dir); prises[i] = prisesA[i];
      return mainsA[i].copy(pt).addScaledVector(_ad.subVectors(poitrine, pt).normalize(), 0.075);
    };
    const b = _ta.b;
    if (b.wG > 0) { mains[0] = serrer(0, b.gauche.point, b.gauche.axe); poids[0] = b.wG; }
    if (b.wD > 0) { mains[1] = serrer(1, b.droite.point, b.droite.axe); poids[1] = b.wD; }
    if (b.salut > 0) { // main droite levée, ouverte : il a compris le signe du foreur
      mains[1] = mainsA[1].copy(epA[1]).addScaledVector(f, 0.3).addScaledVector(HAUT, 0.36).addScaledVector(g, -0.2);
      poids[1] = b.salut; prises[1] = null;
    }
    if (b.regard === 'foreur') regardA.copy(foreur.articulations.tete);
    else if (b.regard === 'poignee' && porte) porte.poignee(b.ouvre, b.verrou, regardA);
    else if (b.regard === 'bouton' && porte) porte.bouton(b.ouvre, b.verrou, regardA);
    else if (b.regard === 'voyant' && porte) regardA.copy(porte.voyant);
    else if (b.bloc && b.phase === 'sort') regardA.set(_ta.p.x + 3.5 * f.x, poitrine.y - 0.5, _ta.p.z + 3.5 * f.z); // où il marche (plus loin, un peu plus bas que l'horizontale ; valeur non validée)
    else teteMonde(regardA); // la foreuse (de l'intérieur avant le signe, puis de l'extérieur)
    if (wSol > 0 && !(b.wG > 0 || b.wD > 0) && b.regard !== 'foreur') regardA.lerp(rSol, wSol); // le sol avant la porte (regardSol)
    poseAide.cap = _ta.cap;
    poseAide.bob = pasAide.bob;
    poseAide.souffle = temps;
    aide.poser(poseAide);
  }

  // Foreur (driller ; avatar détaillé T1) assis à la télécommande à leviers de la console (décor de la visite, P026),
  // hors de la clôture, face à la console (+x) : mains sur deux leviers à palette du pont du haut (1er et 8e, dessus à 1,11 m).
  // Il regarde la tête de la foreuse et, de temps en temps, la télécommande. Avant la mise en marche, l'aide-foreur
  // étant encore dans l'enceinte, il lâche le levier de gauche, lève la main vers lui pour attirer son attention, puis
  // lui montre la porte, deux fois, en disant : « Sors de l'enceinte et ferme la porte. » Il le suit des yeux, regarde
  // le voyant de la porte passer au vert ; alors seulement il démarre la rotation.
  const foreur = creerPersonnage({ nom: 'foreur', lampe: qualite.niveau === 'haute', mobile: qualite.niveau === 'basse', compiler });
  vivant.add(foreur.objet);
  // derrière la télécommande, face à +x (POSTE_F : place debout d'origine ; assis, il est sur la chaise ci-dessous)
  const POSTE_F = new THREE.Vector3(-4.44, 0, 1.61), CAP_F = Math.PI / 2;
  const LEVIERS = [new THREE.Vector3(-4.071, 1.095, 1.47), new THREE.Vector3(-4.071, 1.095, 1.75)]; // palettes tenues (gauche, droite)
  const POIGNETS = LEVIERS.map((l) => l.clone().add(new THREE.Vector3(-0.1, 0.0, 0))); // poignets derrière les palettes
  const COMMANDES = new THREE.Vector3(-4.1, 1.05, 1.61); // pont de la télécommande (voyants, leviers)
  const pasF = { pieds: [new THREE.Vector3(), new THREE.Vector3()], bob: 0, phase: 0, ampleur: 0 };
  allure(POSTE_F, CAP_F, 0, 0, () => SOL_PL, pasF);
  // Chaise du foreur (demande de François, 2026-12-20 : « chaise pour le foreur style chaise ordi ») : chaise de bureau
  // haute à repose-pieds (chaise-foreur.js, comme pour la STM-1500), derrière lui, tournée vers la télécommande ; il y
  // est assis, les bottes sur l'anneau. Hauteur d'assise, place et penché : valeurs non validées, choisies pour que
  // les mains gardent les palettes sans que les genoux entrent dans la télécommande : l'anneau repose-pieds est fixe
  // (0,36 m), la télécommande basse (palettes à 0,87 m du plancher) ; chaise reculée pour que les genoux restent
  // derrière le pare-chocs de la télécommande (≈ 7 cm), dos penché de 0,75 rad pour que les poignets tiennent les
  // palettes (écart < 2 cm aux essais). Assise : 0,78 m ; centre : x −4,76, z 1,61 (dégagé de l'armoire rouge, x −5,34).
  const CH_X = -4.76, CH_Z = 1.61, CH_ASSISE = 0.78, CH_AVANT = 0.02; // chaise : centre (x, z), dessus de l'assise, bassin devant son centre
  const chaise = creerChaise({ hauteurAssise: CH_ASSISE });
  chaise.objet.position.set(CH_X, SOL_PL, CH_Z);
  chaise.objet.rotation.y = CAP_F; // devant de la chaise (+z) vers la télécommande (+x)
  vivant.add(chaise.objet);
  // bassin : au-dessus de l'assise (dessous des fesses ≈ 0,10 m sous l'articulation de la hanche), un peu devant
  // le centre du coussin ; bottes posées sur l'anneau, devant, écartées
  const ASSIS_F = new THREE.Vector3(CH_X + CH_AVANT, SOL_PL + CH_ASSISE + 0.10, CH_Z);
  const piedY = SOL_PL + chaise.repose.y + 0.115; // cheville : semelle posée sur le tube de l'anneau
  pasF.pieds[0].set(CH_X + chaise.repose.rayon - 0.07, piedY, CH_Z - 0.13); // gauche (cap +x : gauche vers −z)
  pasF.pieds[1].set(CH_X + chaise.repose.rayon - 0.07, piedY, CH_Z + 0.13);
  const mainG = POIGNETS[0].clone(), mainD = POIGNETS[1].clone(), regardF = new THREE.Vector3(), visF = new THREE.Vector3();
  const prisesF = LEVIERS.map((l) => ({ point: l.clone(), axe: new THREE.Vector3(0, 1, 0) }));
  const serreF = [1, 1];
  let foreurPose = false;
  const poseF = { pieds: pasF.pieds, cap: CAP_F, bob: 0, mains: [mainG, mainD], poids: [1, 1], prises: prisesF, serre: serreF, regard: regardF, balance: null, souffle: 0, penche: 0.75, assis: ASSIS_F }; // penché : valeur non validée
  // Signe : épaule gauche du foreur (environ), milieu de l'ouverture de la porte, fin du signe (l'aide-foreur part)
  const EPAULE_F = new THREE.Vector3(ASSIS_F.x + 0.18, ASSIS_F.y + 0.42, CH_Z - 0.21); // assis, le dos penché
  const OUVERTURE = new THREE.Vector3(-3.0, 1.3, -0.36);
  const FIN_SIGNE = S_MARCHE.signe[1];
  const _fA = new THREE.Vector3(), _fB = new THREE.Vector3(), _fd = new THREE.Vector3(), _fp = new THREE.Vector3(), _bF = enc.etat();
  /** Main gauche du foreur qui fait signe à l'aide-foreur, u s après le début du signe (geste de la STM-1500). */
  function geste(u) {
    // (montée en 0,9 s : les leviers de la télécommande sont plus bas que la manette de la STM, la main monte de 1 m)
    const k = Math.min(lisse(u / 0.9), 1 - lisse((u - FIN_SIGNE - 0.3) / 1.0));
    // A : main levée vers l'aide-foreur, au-dessus de la télécommande ; B : bras tendu vers la porte
    _fd.subVectors(aide.articulations.tete, EPAULE_F).setY(0).normalize();
    _fA.copy(EPAULE_F).addScaledVector(_fd, 0.3).setY(EPAULE_F.y + 0.42);
    _fA.addScaledVector(_fp.set(-_fd.z, 0, _fd.x), 0.05 * Math.sin(2 * Math.PI * 2.5 * u) * lisse((u - 0.4) / 0.15) * (1 - lisse((u - 0.85) / 0.15))); // petit signe de la main
    _fd.subVectors(OUVERTURE, EPAULE_F).setY(0).normalize();
    _fB.copy(EPAULE_F).addScaledVector(_fd, 0.51).setY(EPAULE_F.y + 0.02); // (assis : bras tendu, un peu moins loin que debout)
    // vers la porte, un peu en arrière, de nouveau vers la porte (deux fois)
    // (un peu plus posé que pour la STM-1500 : la main vient de plus bas)
    const w = lisse((u - 0.95) / 0.5) - 0.45 * lisse((u - 1.45) / 0.3) + 0.45 * lisse((u - 1.8) / 0.35);
    _fp.lerpVectors(_fA, _fB, w);
    mainG.lerpVectors(POIGNETS[0], _fp, k);
    // main ouverte, à plat, dans le prolongement du bras
    _fd.subVectors(_fp, EPAULE_F).normalize();
    prisesF[0].point.lerpVectors(LEVIERS[0], _fp.addScaledVector(_fd, 0.09), k);
    serreF[0] = 1 - 0.85 * k;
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
      L.serre = coupLevier(T, -0.1, 0.6) - coupLevier(T, D.ajout - 0.6, D.ajout + 0.1);
      L.mandrin = -coupLevier(T, 1.9, 2.6) + coupLevier(T, D.ajout - 1.6, D.ajout - 0.95);
      L.avance = recul(2.9, 8.2);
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
        course: `${Math.round((C - e.p) * 1000)} / ${Math.round(C * 1000)} mm`,
        porte: hydro,
        permise: hydro,
      },
    });
  }

  /** Pose du foreur ; dt : temps depuis l'image précédente (le regard le suit en douceur). */
  function poserForeur(temps, dt) {
    const coup = Math.sin(temps * 0.7) > 0.75; // un coup d'œil d'environ 2 s toutes les 9 s à la télécommande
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
      if (u === null) { mainD.copy(POIGNETS[1]); prisesF[1].point.copy(LEVIERS[1]); }
    }
    if (u !== null) geste(u);
    else { mainG.copy(POIGNETS[0]); prisesF[0].point.copy(LEVIERS[0]); serreF[0] = 1; }
    if (u !== null && u < FIN_SIGNE + 0.3) { if (u > 1.05 && u < 2.0) visF.copy(OUVERTURE); else visF.copy(aide.articulations.tete); }
    else if (bF.bloc) {
      const v = bF.phase === 'verrou' || bF.phase === 'vert';
      if (v && porte) visF.copy(porte.voyant); else visF.copy(aide.articulations.tete);
    } else if (coup) visF.copy(COMMANDES);
    else teteMonde(visF);
    regardF.lerp(visF, foreurPose && dt < 0.2 ? 1 - Math.exp(-dt * 3) : 1);
    foreurPose = true;
    poseF.souffle = temps;
    poseF.bob = 0; // assis : le bassin reste sur la chaise
    foreur.poser(poseF);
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
  const e = { etape: 0, t: 0, p: C, tige: TIGE0, rotation: 0, angleTige: 0, rpm: 0, neuve: null, eau: 0, mandrin: true, serre: false, tiges: 1, profondeur: 0, flaque: 0.01, humid: 0, brume: 0 };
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
  const D = { marche: T_MARCHE + 3, reprise: 8, ajout: 24 };

  function avancerCycle(dt, accel) {
    e.t += dt;
    const v = (PENETRATION / 60) * accel;
    let rpmCible = 0, eauCible = 0;
    // interverrouillage : porte ouverte (verrou tiré) ou quelqu'un dans l'enceinte, aucune fonction hydraulique ne marche
    const hydro = hydrauliquePermise(e.etape, e.t);
    if (e.etape === 0) {
      const marche = hydro && e.t > T_MARCHE; // l'aide-foreur est sorti, porte verrouillée : le foreur démarre
      rpmCible = marche ? TR_MIN : 0; eauCible = marche ? 1 : 0; e.mandrin = true; e.serre = false;
      if (e.t > D.marche) { e.etape = 1; e.t = 0; }
    } else if (e.etape === 1 || e.etape === 3) {
      rpmCible = hydro ? TR_MIN : 0; eauCible = 1; e.mandrin = true; e.serre = false;
      const pas = hydro ? Math.min(v * dt * (e.rpm / TR_MIN), e.p) : 0;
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
    decor.humidite(e.humid, e.brume);
    retourEau.poser(e.flaque);
    poserAide(temps);
    porte?.poser(_ta.b.ouvre, _ta.b.verrou); // battant et verrou (aide-foreur qui sort), voyant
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
    REPERES.push({ id: 'porte', nom: 'Porte de l\'enceinte', etapes: [0], point: (c) => c.copy(porte.voyant).setY(porte.voyant.y + 0.12),
      texte: 'Porte de la clôture de la foreuse. Fermée, son verrou entre dans le boîtier d\'interverrouillage : voyant vert, les fonctions hydrauliques sont permises. Verrou tiré ou porte ouverte : voyant rouge, aucune ne marche. Quand une fonction hydraulique marche, personne dans l\'enceinte, sauf le travailleur qui actionne le dead man (sur la paroi, à plus de 1,5 m de la foreuse).',
      source: 'Porte 1801020 (Machines Roger International) ; barrure à verrou 2210300 (Fortress Interlocks) ; consigne de la place de forage' });
  }
  // dead man : boîtier jaune suspendu au treillis de la paroi (décor), pas une pièce de la foreuse
  REPERES.push(repereDeadMan(decor.groupe, [0]));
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
  // Ligne « en ce moment » de l'ajout de tige (étape 5) : [fin (s, temps de l'étape), texte], calée sur avancerCycle
  const PHASES_AJOUT = [
    [1.5, 'Fin de la course : rotation arrêtée, puis l\'eau est coupée.'],
    [3, 'Le serre-tiges retient la tige ; le mandrin (chuck) s\'ouvre.'],
    [8, 'La tête recule au bout de sa course (stroke), le long de la tige. L\'aide-foreur reste dehors : porte fermée et verrouillée.'],
    [11, 'La nouvelle tige (rod) est amenée derrière la tête.'],
    [16, 'Elle est enfilée par l\'arrière du mandrin et de la broche creuse (hollow spindle).'],
    [20.5, 'Elle est vissée sur le train de tiges (rod string).'],
    [D.ajout, 'Le mandrin se referme sur la nouvelle tige : la course suivante peut commencer.'],
  ];
  function phaseEnCours() {
    if (e.etape === 4) return PHASES_AJOUT.find(([t]) => e.t < t)?.[1] ?? null;
    if (e.etape !== 0) return null;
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
  const CONSIGNES = {
    signe: 'Personne dans l\'enceinte quand une fonction hydraulique marche, sauf le travailleur qui actionne le dead man. Le foreur fait sortir l\'aide-foreur et attend que la porte soit fermée et verrouillée (voyant vert).',
    sort: C_ROUGE, ferme: C_ROUGE, verrou: C_ROUGE, vert: C_VERT,
  };
  function consigneEnCours() {
    if (e.etape !== 0) return null;
    const b = enceinteA(0, e.t, _bP);
    if (b.bloc) return CONSIGNES[b.phase] ?? null;
    return e.t < S_MARCHE.duree + 2.5 ? C_VERT : null; // juste après le voyant vert, jusqu'au démarrage
  }

  const tete = new THREE.Vector3(), _parole = new THREE.Vector3(), _vB = new THREE.Vector3();
  const sortie = new THREE.Vector3(fx0 - 0.02, COLLET.y, 0);
  return {
    decor,
    objet: tout,
    etapes: ETAPES,
    vues: {
      // caméras entre le front et la cage (x > −2,4), dégagées de la clôture, du garde-corps du plancher secondaire et des racks
      ensemble: { nom: 'Ensemble', pos: [-2.2, 2.7, -1.9], cible: [0.7, 1.25, 0.9] },
      tete: { nom: 'Tête', pos: [-1.0, 2.5, -0.6], cible: [0.4, 1.6, Z_AXE] },
      collet: { nom: 'Collet', pos: [1.3, 2.2, -0.1], cible: [FRONT_ROC.dr - 0.1, machine.position.y + COLLET.y, Z_AXE] },
      // téléphone : vue plongeante depuis la cage, dans l'axe (reculer mettrait la caméra derrière la clôture)
      arriere: { nom: 'Arrière', pos: [-2.3, 2.0, 1.7], cible: [1.2, 1.0, 1.0], etroit: { pos: [-2.3, 3.9, Z_AXE], cible: [1.2, 0.6, Z_AXE] } },
      // télécommande de la console, hors de la clôture : de la gauche du foreur (assis en x −4,74, z 1,61), en plongée,
      // pour voir les leviers, les voyants et l'écran du boîtier (de derrière son épaule, son dos cachait la télécommande)
      console: { nom: 'Console', pos: [-4.12, 1.8, 2.18], cible: [-3.93, 1.03, 1.6], etroit: { pos: [-4.18, 1.92, 2.28], cible: [-3.93, 1.0, 1.6] } },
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
    // de manœuvre (pas de treuil : la récupération au câble n'est pas animée sur la DR1500)
    son() {
      const fore = e.etape === 1 || e.etape === 3;
      const b = enceinteA(e.etape, e.t, _bS);
      if (porte) { sonPorte.ouvre = b.ouvre; sonPorte.verrou = b.verrou; }
      return { moteur: 1, hz: 60, rotation: e.rpm / TR_MIN, trMin: e.rpm, eau: e.eau * (fore ? 1 : 0.4), air: 0, frappe: 0, roc: fore ? e.rpm / TR_MIN : 0,
        pompe: 0.35 + 0.65 * e.rpm / TR_MIN, ventilation: 1,
        etape: e.etape, t: e.t, mandrin: e.mandrin, serre: e.serre, porte: porte ? sonPorte : null };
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
        retrait: e.etape === 4 ? Math.min(1, e.t / D.ajout) : null,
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
    chrono: { marche: T_MARCHE, vert: S_MARCHE.vert, sortie: S_MARCHE.duree },
  };
}
