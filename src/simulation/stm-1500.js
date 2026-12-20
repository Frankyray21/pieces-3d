// Simulation de la foreuse au diamant (DD) Usinage Marcotte STM-1500 : modèle P010 du catalogue (src/models/stm-1500),
// rendu mobile par son squelette (rig.js : avance, broche, tête, émerillon, mât), posée sur le plancher de forage de la
// Visite Plancher MRI (plancher.js), mât basculé de 30° vers le bas, plaque de pied au front de taille.
//
// Cycle de forage d'une tige de 10 pi (3,048 m) avec une avance de 1 808 mm (manuel : pages 1.01, 1.8, 2.2 à 2.5) :
//   1. mise en marche : rotation de la broche jusqu'à 900 tr/min, eau de forage ouverte ;
//   2. 1re course : la tête avance de 1 808 mm, le mandrin fermé entraîne la tige ;
//   3. reprise de course : rotation arrêtée, serre-tiges fermé, mandrin ouvert, la tête recule le long de la tige ;
//   4. 2e course : 1 240 mm, jusqu'au bout de la tige ;
//   5. carotte et ajout d'une tige : émerillon dévissé et posé au plancher ; le overshot descend au bout du câble du
//      treuil, accroche le tube intérieur plein et le remonte ; le tube sort à l'arrière du train de tiges et va à la
//      table à carottes, un tube vide est enfilé dans les tiges ; tête reculée, nouvelle tige enfilée par l'arrière de
//      la broche creuse et vissée sur le train, émerillon revissé ; l'eau pousse le tube vide au fond, où il se
//      verrouille ; puis le cycle reprend.
// Vitesses : rotation 900 tr/min (au plus 1 200), pénétration d'environ 10 cm/min dans le roc dur (valeur non validée),
// eau 30 L/min (guide Epiroc, taille B : 23 à 36 L/min). Le forage est accéléré (réglable) ; les manœuvres restent en temps réel.
// La tige de forage (taille B, Ø 55,6 mm) n'est pas une pièce du manuel : comme pour l'export animé
// (scripts/export-anim.mjs), elle est ajoutée ici seulement pour montrer le forage.
import * as THREE from 'three';
import { buildProcedural } from '../viewer/assembly.js';
import { usureCubex } from '../viewer/usure.js';
import builders from '../models/stm-1500/index.js';
import { resolve, pose, REST, ROD } from '../models/stm-1500/rig.js';
import { MECA, HEAD_PORTS, SWIVEL_PORT } from '../models/stm-1500/drill.js';
import { HEAD_PORT_N } from '../models/stm-1500/head.js';
import { jambe } from '../models/stm-1500/pose.js';
import * as shapes from '../viewer/shapes.js';
import { fondre, fondreAutour } from './fusion.js';
import { chargerPlancher, versSim, repereDeadMan } from './plancher.js';
import { repriseCycle } from './cycle.js';
import { consoleSTM } from './console-stm.js';
import { BoyauSouple, tubeFixe, retirerDans, obstacleBoite, obstacleCanal } from './boyau-souple.js';
import { PSI_EAU, PSI_PLEIN } from './coupe.js';
import { creerPersonnage, allure } from './personnage.js';
import { porteCloture } from './porte-cloture.js';
import { creerEnceinte } from './enceinte.js';
import { creerRetourEau } from './retour-eau.js';
import { creerVidage } from './vidage-carotte.js';

const S = MECA.feed.stroke; // 1,808 m
const ROD_L = 3.048; // tige de 10 pi
const ROD_I = 0.046; // alésage des tiges B : 46 mm (catalogue Epiroc, src/models/epiroc-ith/common.js, SIZES.B.rod)
const S2 = ROD_L - S; // 1,240 m
// Pose sur le plancher de la visite (dépôt Visite-Plancher-MRI, version validée : « foreuse fixe à −30 ») : traîneau
// en K.POS = (1,85 ; 0,23 ; −1,07) du repère de la visite, mât basculé sur le tube avant de 30° (trou descendant),
// poutre avancée par le vérin de relevage jusqu'au front de taille.
const POSE = versSim(1.85, 0.23, -1.07);
const BASCULE = (30 * Math.PI) / 180;
const RELEVAGE = 0.45; // plaque de pied au front (x = 2,14 m du traîneau)
// Jambes UM-064-400D : ancrage bas sur le traîneau [x, y, |z|] et ancrage haut sur la poutre, au repos (il suit le mât)
// (unité réelle 2885 : bas devant le treuil, haut sous la poutre près de son bout arrière).
const JAMBES = { bas: [-0.6, 0.15, 0.44], haut: [-1.5, 0.8, 0.31] };
const FRONT = 2.29 - POSE.x; // front de taille, repère de la foreuse
const TR_MIN = 900; // dans la plage du guide Epiroc pour la taille B (650 à 1 600 tr/min), sous le maximum du manuel (1 200)
const PENETRATION = 0.1; // m/min, valeur non validée (pas de référence)
const EAU_L_MIN = 30; // débit d'eau, guide Epiroc pour la taille B : 23 à 36 L/min
const VISU_MAX = 6; // tours/s affichés au plus (au-delà, l'œil ne suit plus : effet stroboscopique)

/** Tige : cylindre long (le train), texture répétée à chaque tige pour que le passage d'une tige à l'autre ne se voie pas. */
function materiauTige() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const x = c.getContext('2d');
  x.fillStyle = '#8b8e90';
  x.fillRect(0, 0, 256, 64);
  // traînées de boue et usure circonférentielles
  for (let i = 0; i < 160; i++) {
    x.fillStyle = `rgba(${70 + Math.random() * 30},${64 + Math.random() * 26},${56 + Math.random() * 20},${Math.random() * 0.35})`;
    x.fillRect(Math.random() * 256, Math.random() * 64, 2 + Math.random() * 30, 1 + Math.random() * 3);
  }
  // raccord de la tige (filet affleurant) : liseré plus clair
  x.fillStyle = 'rgba(200,200,195,0.55)';
  x.fillRect(250, 0, 6, 64);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, metalness: 0.75, roughness: 0.38, envMapIntensity: 1.2 });
}

/** Tube intérieur du carottier à câble : acier sali par la boue de roc du trou (traînées le long du tube). */
function materiauTube() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 32;
  const x = c.getContext('2d');
  x.fillStyle = '#9aa0a5';
  x.fillRect(0, 0, 256, 32);
  for (let i = 0; i < 120; i++) {
    x.fillStyle = `rgba(${84 + Math.random() * 30},${74 + Math.random() * 24},${62 + Math.random() * 18},${0.15 + Math.random() * 0.35})`;
    x.fillRect(Math.random() * 256, Math.random() * 32, 6 + Math.random() * 60, 1 + Math.random() * 3);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return new THREE.MeshStandardMaterial({ map: t, metalness: 0.7, roughness: 0.4, envMapIntensity: 1.1 });
}

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const mix = (a, b, k) => a + (b - a) * k;

export const INFO = {
  id: 'stm-1500',
  titre: 'Foreuse au diamant STM-1500',
  sous: 'Forage au diamant (DD) · Usinage Marcotte',
  accel: [1, 20, 60, 120],
  accelDefaut: 60,
};

export async function charger({ qualite, pause, progres, compiler, profondeur = 150 }) {
  const decor = await chargerPlancher({ qualite, foreuse: 'stm', progres });
  progres(0.1, 'Construction de la foreuse (manuel de pièces)');
  await pause();
  const modele = buildProcedural(builders, 'P010', { quality: qualite.facettes });
  const racine = modele.root;
  const bones = resolve(racine, builders);
  // Jambes de support UM-064-400D (P020, page 1.10) : sur le plancher, le mât basculé est tenu par ses deux jambes,
  // d'un ancrage du traîneau (devant le treuil) à un ancrage sous la poutre près de son bout arrière, comme sur les
  // photos des unités réelles (src/models/stm1500-2885 : jambes posées pour le trou descendant). Fixes pendant le
  // forage (bascule et relevage ne changent pas) : rangées avec le traîneau. Rouges comme la machine (neuve).
  {
    const J = pose(bones, { ...REST, basculeBas: BASCULE, relevage: RELEVAGE });
    const api = { S: shapes };
    for (const s of [1, -1]) {
      const A = new THREE.Vector3(JAMBES.bas[0], JAMBES.bas[1], s * JAMBES.bas[2]);
      const B = new THREE.Vector3(JAMBES.haut[0], JAMBES.haut[1], s * JAMBES.haut[2]).applyMatrix4(J.get('Mat'));
      const j = jambe(api, A, B, 'red');
      j.name = s > 0 ? 'Jambe_D' : 'Jambe_G';
      j.userData.body = 'Traineau';
      racine.add(j);
    }
  }
  progres(0.45, 'Usure, boue et graisse');
  await pause();
  usureCubex(racine, { solY: 0 });
  progres(0.7, 'Préparation des pièces mobiles');
  await pause();

  // Corps rigides : un groupe par corps du squelette, maillages fondus par matériau (repère de la foreuse).
  const up = (o, k) => { for (let p = o; p; p = p.parent) if (p.userData[k] !== undefined) return [p.userData[k], p]; return [undefined, null]; };
  const parCorps = new Map(), peaux = [];
  racine.updateMatrixWorld(true);
  racine.traverse((o) => {
    if (!o.isMesh || !o.visible) return;
    for (let p = o; p; p = p.parent) if (!p.visible) return;
    const [peau, porteur] = up(o, 'skin');
    if (peau) { peaux.push({ o, peau, porteur }); return; }
    const [corps] = up(o, 'body');
    const k = corps || 'Traineau';
    if (!parCorps.has(k)) parCorps.set(k, []);
    parCorps.get(k).push(o);
  });
  const machine = new THREE.Group();
  machine.name = 'STM-1500';
  machine.position.copy(POSE); // place de la foreuse sur le plancher (visite, K.POS)
  const groupes = new Map();
  for (const [k, liste] of parCorps) {
    const g = new THREE.Group();
    g.name = k;
    g.matrixAutoUpdate = false;
    for (const m of fondre(liste, racine)) g.add(m);
    machine.add(g);
    groupes.set(k, g);
  }

  // Boyaux et câble souples (deux corps) : maillage à squelette, chaque sommet pondéré entre ses deux corps.
  const nomsOs = bones.map((b) => b.name);
  const os = nomsOs.map((n) => Object.assign(new THREE.Bone(), { name: n, matrixAutoUpdate: false }));
  os.forEach((b) => machine.add(b));
  const idx = (n) => Math.max(0, nomsOs.indexOf(n));
  if (peaux.length) {
    const parMat = new Map();
    const v = new THREE.Vector3();
    for (const { o, peau, porteur } of peaux) {
      const a = idx(peau.a), b = idx(peau.b), [u0, u1] = peau.u;
      let g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
      g = g.applyMatrix4(o.matrixWorld);
      const n = g.attributes.position.count;
      const si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      if (o === porteur && g.attributes.uv) {
        const uv = g.attributes.uv;
        for (let i = 0; i < n; i++) { const w = lisse((uv.getX(i) - u0) / (u1 - u0)); si[i * 4] = a; si[i * 4 + 1] = b; sw[i * 4] = 1 - w; sw[i * 4 + 1] = w; }
      } else {
        // embouts : chacun suit le corps du bout le plus proche
        const pa = new THREE.Vector3(), pb = new THREE.Vector3();
        const pg = porteur.geometry, pu = pg.attributes.uv, pp = pg.attributes.position;
        let ca = 0, cb = 0;
        for (let i = 0; i < pp.count; i++) {
          if (!pu) break;
          v.fromBufferAttribute(pp, i).applyMatrix4(porteur.matrixWorld);
          if (pu.getX(i) < 1e-6) { pa.add(v); ca++; } else if (pu.getX(i) > 1 - 1e-6) { pb.add(v); cb++; }
        }
        pa.divideScalar(ca || 1); pb.divideScalar(cb || 1);
        for (let i = 0; i < n; i++) { v.fromBufferAttribute(g.attributes.position, i); si[i * 4] = v.distanceToSquared(pa) < v.distanceToSquared(pb) ? a : b; sw[i * 4] = 1; }
      }
      for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
      g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
      g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
      const mt = Array.isArray(o.material) ? o.material[0] : o.material;
      if (!parMat.has(mt)) parMat.set(mt, []);
      parMat.get(mt).push(g);
    }
    const { mergeGeometries } = await import('three/examples/jsm/utils/BufferGeometryUtils.js');
    const squelette = new THREE.Skeleton(os, os.map(() => new THREE.Matrix4()));
    for (const [mt, geos] of parMat) {
      const g = mergeGeometries(geos, false);
      const sm = new THREE.SkinnedMesh(g, mt);
      sm.frustumCulled = false;
      sm.castShadow = true;
      sm.bind(squelette, new THREE.Matrix4());
      machine.add(sm);
    }
  }
  // Libère le modèle d'origine (ses géométries sont recopiées).
  racine.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });

  // ---------------------------------------------------------------- tige, nouvelle tige, collet

  const matTige = materiauTige();
  const LT = 4 * ROD_L;
  const geoTige = new THREE.CylinderGeometry(ROD.r, ROD.r, LT, 28, 1, true).rotateZ(-Math.PI / 2).translate(LT / 2, 0, 0);
  // UV le long du cylindre : u autour, v le long ; texture répétée une fois par tige
  matTige.map.repeat.set(1, 1);
  const uvT = geoTige.attributes.uv;
  for (let i = 0; i < uvT.count; i++) uvT.setXY(i, uvT.getY(i) * 4, uvT.getX(i));
  const train = new THREE.Mesh(geoTige, matTige);
  train.castShadow = true;
  const geoNeuve = new THREE.CylinderGeometry(ROD.r, ROD.r, ROD_L, 28, 1, false).rotateZ(-Math.PI / 2).translate(ROD_L / 2, 0, 0);
  const uvN = geoNeuve.attributes.uv;
  for (let i = 0; i < uvN.count; i++) uvN.setXY(i, uvN.getY(i), uvN.getX(i));
  const neuve = new THREE.Mesh(geoNeuve, matTige);
  neuve.castShadow = true;
  neuve.visible = false;
  machine.add(train, neuve);

  // Collet : l'axe des tiges (mât basculé) rencontre le front de taille.
  const J0 = pose(bones, { ...REST, basculeBas: BASCULE, relevage: RELEVAGE });
  const a0 = new THREE.Vector3(ROD.x0, ROD.y, 0).applyMatrix4(J0.get('Mat'));
  const d0 = new THREE.Vector3(1, 0, 0).transformDirection(J0.get('Mat'));
  const COLLET = a0.clone().addScaledVector(d0, (FRONT - a0.x) / d0.x);

  // Flaque d'eau boueuse au pied du front : grandit pendant le forage.
  // bord irrégulier et fondu (texture d'opacité dessinée)
  const cf = document.createElement('canvas');
  cf.width = cf.height = 256;
  const xf = cf.getContext('2d');
  for (let k = 0; k < 14; k++) {
    const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 50, cx = 128 + Math.cos(a) * r * 0.6, cy = 128 + Math.sin(a) * r * 0.6;
    const gr = xf.createRadialGradient(cx, cy, 0, cx, cy, 40 + Math.random() * 40);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    xf.fillStyle = gr; xf.fillRect(0, 0, 256, 256);
  }
  const alphaFlaque = new THREE.CanvasTexture(cf);
  // eau boueuse : sombre (on y voit surtout le reflet des lampes du toit), comme les flaques de la galerie (plancher.js)
  const flaque = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshStandardMaterial({ color: 0x2a2724, roughness: 0.05, metalness: 0, transparent: true, alphaMap: alphaFlaque, depthWrite: false, envMapIntensity: 3 }));
  flaque.rotation.x = -Math.PI / 2;
  flaque.position.set(FRONT - 0.55, 0.004, 0);
  flaque.scale.set(0.01, 0.01, 1);
  flaque.receiveShadow = true;
  machine.add(flaque);
  // Retour d'eau boueuse au collet (retour-eau.js) : collerette autour des tiges, filets sur le front et le plancher
  // jusqu'à la flaque, boue projetée par les tiges, égouttage après l'arrêt de la pompe.
  const retourEau = creerRetourEau(machine, { front: FRONT, collet: COLLET, rTige: ROD.r, sol: 0, decor: decor.groupe, bords: 0.6 });
  // Trou au front de taille (collet).
  const collet = new THREE.Mesh(new THREE.CircleGeometry(0.045, 24), new THREE.MeshBasicMaterial({ color: 0x050505 }));
  collet.rotation.y = -Math.PI / 2;
  collet.position.set(FRONT - 0.003, COLLET.y, 0);
  collet.scale.set(1, 1 / Math.abs(d0.x), 1); // trou incliné : ellipse sur le front
  machine.add(collet);


  // ---------------------------------------------------------------- console vivante, boyaux qui suivent la tête

  // Repère commun : celui de « tout » (= monde) ; le décor de la visite y est déjà placé.
  const vivant = new THREE.Group();
  vivant.name = 'console-boyaux';
  const consoleV = consoleSTM(decor.groupe, { fin: qualite.texture >= 512 });
  if (consoleV) vivant.add(consoleV.objet);
  // Porte de la clôture (porte-cloture.js) : elle s'ouvre et se ferme ; son verrou entre dans le boîtier
  // d'interverrouillage (voyant vert). Porte ouverte, aucune fonction hydraulique ne marche (enceinte.js).
  const porte = porteCloture(decor.groupe);
  // Boyaux de rotation (console → coudes A et B du moteur de la tête) : dans la visite, la foreuse ne bougeait pas et
  // leur montée vers la tête était figée. Elle est retirée du décor (au-dessus du plancher, entre le pied de la montée
  // et la tête) et refaite en boyaux souples : pied fixe sur le plancher (tracé de la visite), bout serti sur le coude
  // du moteur, qui suit l'avance de la tête.
  let matBoyau = null, matRaccord = null;
  decor.groupe.traverse((o) => {
    if (o.name === 'mesh_0_2') matBoyau = o.material;
    else if (o.name === 'mesh_78') matRaccord = o.material;
  });
  const boiteMontee = new THREE.Box3(new THREE.Vector3(-1.05, 0.36, 0.95), new THREE.Vector3(0.8, 4, 2.3));
  decor.groupe.updateMatrixWorld(true);
  decor.groupe.traverse((o) => { if (o.name === 'mesh_0_2' || o.name === 'mesh_78') retirerDans(o, boiteMontee); });
  // Boyau d'eau de la visite (equipement-stm.glb) : de la vanne d'eau de la console, au sol, puis monté le long du
  // grillage de la paroi jusqu'à 3,5 m et recourbé vers l'émerillon de la foreuse figée de la visite. Il est refait
  // plus bas (EAU_SOL, eauAr, eauAv : au sol, puis dans le bracket de la tour jusqu'à l'émerillon), mais l'original
  // restait en double, son bout dans les airs (François, 2026-12-17 : « on voit encore la hose dans les airs ») :
  // retiré, avec l'embout serti de son bout haut. La vanne de la console et le boyau refait restent.
  const boiteEauVisite = new THREE.Box3(new THREE.Vector3(-3.9, 0.2, 0.95), new THREE.Vector3(-2.0, 3.7, 2.1));
  const boiteEmboutHaut = new THREE.Box3(new THREE.Vector3(-2.3, 3.3, 0.95), new THREE.Vector3(-2.0, 3.6, 1.2));
  decor.groupe.traverse((o) => {
    if (o.isMesh && o.name === 'mesh_1_2' && !o.material.name) { retirerDans(o, boiteEauVisite); o.visible = o.geometry.index.count > 0; }
    else if (o.name === 'mesh_78') retirerDans(o, boiteEmboutHaut);
  });
  matBoyau ||= new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.6 });
  matRaccord ||= new THREE.MeshStandardMaterial({ color: 0x8a8f94, metalness: 0.8, roughness: 0.35 });
  const SOL = versSim(0, 0.229, 0).y; // dessus du plancher de forage (visite : 9 po)
  const cote = new THREE.Vector3(0, 0, 1); // le mou s'écarte vers la console, loin de la poutre
  const pied = (x, y, z) => new THREE.Vector3(x, y, z);
  const boyaux = [
    // [pied (visite rotation-a / rotation-b), direction de départ, raccord de la tête]
    { A: pied(-0.86, 0.264, 2.044), tA: new THREE.Vector3(1, 0.55, -0.1), port: HEAD_PORTS[0], r: 0.022 },
    { A: pied(-0.861, 0.258, 2.097), tA: new THREE.Vector3(1, 0.5, -0.15), port: HEAD_PORTS[1], r: 0.022 },
  ].map((b) => ({ ...b, boyau: new BoyauSouple({ rayon: b.r, materiau: matBoyau, sol: SOL, cote, courbure: 0.25, raccord: { longueur: 0.06, materiau: matRaccord } }) }));
  // Boyau d'eau (visite, tracé « eau ») : de la vanne d'eau de la console, au sol le long de la paroi jusque derrière la
  // foreuse, puis souple. Il monte au guide de tiges du bout du mât, passe sur le diabolo entre les deux montants (il
  // reste dans le bracket de la tour, comme les tiges et le câble) et revient le long de l'axe jusqu'à l'entrée d'eau de
  // l'émerillon. Quand l'émerillon est derrière le guide (tige neuve qui dépasse du mât), ou quand on l'a enlevé pour
  // ajouter une tige, le boyau va droit à l'émerillon : on le soulève du diabolo pour passer la tige neuve.
  // Deux cordes : du sol au guide (eauAr) et du guide à l'émerillon (eauAv) ; la longueur glisse de l'une à l'autre sur
  // le diabolo (la somme reste celle du boyau).
  const EAU_SOL = [[-3.795, 0.769, 1.978], [-3.677, 0.767, 1.986], [-3.566, 0.759, 2], [-3.439, 0.748, 2.011], [-3.319, 0.737, 2.016],
    [-3.201, 0.723, 1.998], [-3.097, 0.709, 1.947], [-3.023, 0.67, 1.859], [-2.978, 0.624, 1.759], [-2.935, 0.566, 1.65], [-2.891, 0.495, 1.577],
    [-2.843, 0.381, 1.565], [-2.782, 0.303, 1.571], [-2.672, 0.323, 1.609], [-2.445, 0.323, 1.686], [-2.219, 0.323, 1.764], [-1.992, 0.323, 1.841]]
    .map((p) => new THREE.Vector3(...p));
  vivant.add(tubeFixe(EAU_SOL, 0.02, matBoyau));
  const finEau = EAU_SOL[EAU_SOL.length - 1];
  const eauAr = new BoyauSouple({ rayon: 0.02, materiau: matBoyau, sol: SOL, cote, courbure: 0.15, segments: 56 });
  const eauAv = new BoyauSouple({ rayon: 0.02, materiau: matBoyau, sol: SOL, cote: null, courbure: 0.15, segments: 16, raccord: { longueur: 0.07, materiau: matRaccord } });
  const eauBoyau = { A: finEau, tA: finEau.clone().sub(EAU_SOL[EAU_SOL.length - 2]).setY(0).normalize(), port: SWIVEL_PORT, ar: eauAr, av: eauAv, L: 0 };
  const GUIDE_EAU = new THREE.Vector3(MECA.roller[0], MECA.roller[1] + 0.033 + 0.02, 0); // boyau posé au col du diabolo (repère de la foreuse)
  // Obstacle : le bout du mât derrière le diabolo (coulisses et plaque arrière du connecteur, pivot et poulie double du
  // câble), du dessous du rouleau jusqu'au-dessus du réa haut : le boyau qui sort du diabolo vers l'arrière se couche
  // dessus, entre les montants, puis pend derrière la poulie, comme le câble du treuil.
  // Le boyau ne ressort de ce bloc que par le dessus ou par l'arrière (jamais par le côté), et un canal entre les
  // montants du guide et les flasques de la poulie, sur toute la hauteur du bout du mât, le garde dans le bracket.
  const [, rh] = MECA.sheaves;
  const xAv = MECA.roller[0] + 0.19, xAr = rh[0] - MECA.sheaveR - 0.03, yHaut = rh[1] + MECA.sheaveR + 0.015;
  const xP = MECA.roller[0] + 0.03, yBas = 0.45; // le canal part du diabolo
  const bracket = [
    { c: [(xAv + xAr) / 2, (yHaut + yBas) / 2, 0], d: [(xAv - xAr) / 2, (yHaut - yBas) / 2, 0.15], type: (m, d) => obstacleBoite(m, d, [['y', 1], ['x', -1]]) },
    { c: [(xP + xAr) / 2, (yBas + 1.6) / 2, 0], d: [(xP - xAr) / 2, (1.6 - yBas) / 2, 0.13], type: (m, d) => obstacleCanal(m, d, 0.4) },
  ].map((b) => { const m = new THREE.Matrix4(); return { ...b, m, f: b.type(m, new THREE.Vector3(...b.d)) }; });
  const obsBracket = bracket.map((b) => b.f);
  for (const b of boyaux) vivant.add(b.boyau.objet);
  vivant.add(eauAr.objet, eauAv.objet);
  // Raccord (repère de la foreuse) → monde, avec la pose du corps porteur ; direction de sortie du boyau.
  const _q = new THREE.Vector3(), _t = new THREE.Vector3();
  const NT = new THREE.Vector3(...HEAD_PORT_N), NE = new THREE.Vector3(-1, 0, 0);
  function bout(mCorps, port, n, out, dir) {
    out.set(...port).applyMatrix4(mCorps).applyMatrix4(machine.matrix);
    dir.copy(n).transformDirection(mCorps).transformDirection(machine.matrix);
    return out;
  }
  const _mE = new THREE.Matrix4();
  const _g = new THREE.Vector3(), _gi = new THREE.Vector3(), _ax = new THREE.Vector3(), _pe = new THREE.Vector3(), _dr = new THREE.Vector3(), _via = new THREE.Vector3(), _mT = new THREE.Matrix4();
  /** Boyau d'eau : point de passage (sur le diabolo, ou au raccord de l'émerillon) et partage de la longueur.
   *  enleve : 0 à 1, boyau soulevé du diabolo avec l'émerillon qu'on enlève (ajout de tige). */
  function eauPassage(mMat, mEm, enleve) {
    bout(mEm, eauBoyau.port, NE, _q, _t);
    _pe.copy(_q).addScaledVector(_t, 0.07); // bout de l'embout serti : départ du boyau
    _g.copy(GUIDE_EAU).applyMatrix4(mMat).applyMatrix4(machine.matrix);
    _ax.set(1, 0, 0).transformDirection(mMat).transformDirection(machine.matrix); // vers l'avant, le long du mât
    const derriere = _dr.subVectors(_pe, _g).dot(_ax) < 0 ? 1 : 0; // émerillon derrière le guide : boyau droit
    const w = Math.max(enleve, derriere);
    _gi.lerpVectors(_g, _pe, w);
    _dr.copy(_ax).negate().lerp(_t, w).normalize(); // le boyau arrive au passage par l'arrière du diabolo
    return _pe.distanceTo(_gi) * 1.03;
  }
  function majBoyaux(mTete, mEm, mMat, dt, enleve = 0) {
    for (const b of boyaux) {
      bout(mTete, b.port, NT, _q, _t);
      _t.addScaledVector(cote, 0.6).normalize(); // sortie du coude, puis le boyau tourne vers la console
      b.boyau.maj(b.A, b.tA, _q, _t, dt);
    }
    for (const b of bracket) { b.m.copy(machine.matrix).multiply(mMat).multiply(_mT.makeTranslation(...b.c)); b.f.changer(); }
    eauAr.obstacles = enleve > 0.01 ? [] : obsBracket; // boyau soulevé hors du bracket avec l'émerillon qu'on enlève
    const lav = eauPassage(mMat, mEm, enleve);
    eauAr.L = eauBoyau.L - lav;
    // forme de départ (reprise d'étape) : par-dessus le bracket, derrière le diabolo, avant de pendre
    eauAr.maj(eauBoyau.A, eauBoyau.tA, _gi, _dr, dt, _gi.distanceTo(_g) < 0.01 ? _via.copy(_g).addScaledVector(_ax, -0.5) : null);
    const voit = lav > 0.04;
    eauAv.mesh.visible = voit;
    if (voit) { eauAv.L = lav; eauAv.maj(_gi, _ax, _q, _t, dt); }
    else { eauAv.pret = false; eauAv._prep(_gi, _ax, _q, _t); } // seul l'embout serti reste, au raccord
  }
  // Longueurs : boyaux tendus dans la pose la plus éloignée (tête au bout arrière de sa course ; émerillon au bout
  // d'une tige neuve, tout en haut), plus un peu de mou.
  {
    const pTete = pose(bones, { ...REST, basculeBas: BASCULE, relevage: RELEVAGE, avance: S });
    for (const b of boyaux) {
      bout(pTete.get('Tete'), b.port, NT, _q, _t);
      _t.addScaledVector(cote, 0.6).normalize();
      b.boyau.L = b.boyau.tendu(b.A, b.tA, _q, _t) * 1.1;
    }
    // boyau d'eau : du sol au diabolo, puis du diabolo à l'émerillon au bout de la tige forée (le plus loin du guide)
    const J = pose(bones, { ...REST, basculeBas: BASCULE, relevage: RELEVAGE, avance: 0, tige: 0 });
    const lav = eauPassage(J.get('Mat'), J.get('Emerillon'), 0);
    eauBoyau.L = (eauAr.tendu(eauBoyau.A, eauBoyau.tA, _gi, _dr) + lav) * 1.1;
  }

  // ---------------------------------------------------------------- récupération de la carotte au câble (étape 5)
  // Carottier à câble de série BQ, comme dans la coupe du trou (coupe.js) : le tube intérieur et le overshot ne sont pas
  // des pièces du manuel de la foreuse (comme la tige, ils sont ajoutés pour montrer le forage). Après la dernière
  // course, l'émerillon posé au plancher, le overshot descend au bout du câble du treuil dans le train de tiges (trou
  // descendant : par son poids), accroche la lance de la tête du tube intérieur, et le treuil le remonte jusqu'à ce que
  // le overshot bute contre le diabolo du guide de tiges : la tête du tube sort alors à l'arrière du train (derrière la
  // tête de la foreuse) ; décroché, le tube est tiré à la main (il glisse sur le diabolo), puis porté par la porte de la
  // clôture jusqu'à la table à carottes, près de la console. Le tube vide qui attendait sur la table est rapporté et
  // enfilé dans les tiges ; une fois la tige ajoutée et l'émerillon vissé, l'eau de la pompe le pousse jusqu'au fond, où
  // il se verrouille. Le tambour du treuil et les réas tournent avec le câble.
  // Tête du tube intérieur (head assembly, le « backend ») et overshot : les pièces du Catalogue équipement 3D, comme
  // la vue « Tête » de la coupe du trou (tete-carottier.js : tête Excore B P010, overshot de sécurité Excore II P017),
  // entières et de leurs vraies couleurs. Construites après l'apparition de la scène (chargerCatalogue) ; d'ici là, des
  // formes simples de même longueur.
  const L_TETE = 0.5316; // tête Excore B du catalogue, du bas du bouchon au bout de la lance (piecesCoupe : longueur)
  const TUBE_L = 3.028 + L_TETE; // tube intérieur de 10 pi (3,028 m utiles, comme coupe.js) et sa tête
  const R_TUBE = 0.0429 / 2; // diamètre extérieur du tube intérieur BQ : 42,9 mm (coupe.js)
  const OV_L = 1.2606; // overshot Excore II B du catalogue, du bout de la lance qu'il tient à l'attache du câble (piecesCoupe : haut)
  const R_TAMBOUR = 0.2; // rayon d'enroulement du câble sur le tambour (rig.js, R_PACK)
  const matTI = materiauTube();
  // formes simples d'attente : acier foncé (darkSteel du catalogue) ; boîtier d'arrache-carotte en acier (coupe.js)
  const matTeteTI = new THREE.MeshStandardMaterial({ color: 0x4f545a, metalness: 0.85, roughness: 0.42 });
  const matArracheTI = new THREE.MeshStandardMaterial({ color: 0xaeb2b6, metalness: 0.7, roughness: 0.36 });
  const matOv = new THREE.MeshStandardMaterial({ color: 0x4f545a, metalness: 0.85, roughness: 0.42, transparent: true });
  const matCable = new THREE.MeshStandardMaterial({ color: 0x2c2e31, metalness: 0.6, roughness: 0.45 });
  const cylX = (r, x0, x1, m, seg = 20) => {
    const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, x1 - x0, seg).rotateZ(-Math.PI / 2), m);
    c.position.x = (x0 + x1) / 2;
    c.castShadow = true;
    return c;
  };
  /** Tube intérieur : bout avant (arrache-carotte) en x = 0, lance au bout arrière (x = −TUBE_L), comme la coupe. */
  function tubeInterieur() {
    const g = new THREE.Group();
    const x0 = -(TUBE_L - L_TETE); // bout arrière du tube, bas du bouchon de la tête
    g.add(cylX(R_TUBE, x0, -0.05, matTI), cylX(R_TUBE, -0.05, 0, matArracheTI)); // tube, boîtier d'arrache-carotte
    // tête : formes simples (roulements et corps, tige de la lance, lance), remplacées par celle du catalogue
    const tete = new THREE.Group();
    tete.add(cylX(R_TUBE * 0.98, x0 - 0.36, x0, matTeteTI), cylX(R_TUBE * 0.4, x0 - L_TETE + 0.05, x0 - 0.36, matTeteTI, 12));
    const lance = new THREE.Mesh(new THREE.ConeGeometry(R_TUBE * 0.45, 0.06, 16).rotateZ(Math.PI / 2), matTeteTI);
    lance.position.x = x0 - L_TETE + 0.03;
    tete.add(lance);
    g.add(tete);
    g.userData.tete = tete;
    g.userData.backend = tete; // tête montrée (forme simple, puis celle du catalogue) : dévissée au vidage (vidage-carotte.js)
    g.matrixAutoUpdate = false;
    g.visible = false;
    return g;
  }
  const overshot = new THREE.Group();
  overshot.add(cylX(0.0195, -OV_L + 0.03, -0.06, matOv, 16), cylX(0.016, -0.06, 0, matOv, 16), cylX(0.008, -OV_L, -OV_L + 0.03, matOv, 10)); // corps, crochets, attache du câble (formes d'attente)
  overshot.matrixAutoUpdate = false;
  overshot.visible = false;
  // câble du treuil entre le col du diabolo et le overshot, le long de l'axe des tiges (longueur 1, étirée)
  const cableRecup = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 6).rotateZ(-Math.PI / 2).translate(0.5, 0, 0), matCable);
  cableRecup.matrixAutoUpdate = false;
  cableRecup.visible = false;
  const tubePlein = tubeInterieur(), tubeVide = tubeInterieur();
  const recup = new THREE.Group();
  recup.name = 'recuperation-cable';
  recup.add(overshot, cableRecup, tubePlein, tubeVide);
  vivant.add(recup);

  // Pièces du catalogue (tête des deux tubes, overshot) : module chargé à part (import dynamique, comme coupe.js), pièces
  // construites quand le navigateur a le temps, après l'apparition de la scène (le démarrage n'attend pas), fondues par
  // matériau autour des pièces qui bougent (lance et douille de rétraction, verrous) : une quinzaine d'appels de dessin
  // par tête au lieu d'une cinquantaine. Leurs matériaux sont compilés d'avance (compiler : scene.js preparer), puis
  // elles prennent la place des formes simples. Vraies couleurs du catalogue, éclairées par la scène (pas de lumière
  // ajoutée). Cliquets du overshot rognés au diamètre de l'alésage des tiges (ils sont dessinés plus larges dans le
  // catalogue, comme le note tete-carottier.js) : ils ne traversent pas la tige quand il y descend.
  const catalogue = { tetes: null, ov: null, replie: [false, false] };
  const tache = (f) => new Promise((ok) => {
    const lancer = () => { try { ok(f()); } catch (err) { ok(null); console.warn('Pièces du catalogue (tube intérieur) :', err); } };
    if (typeof requestIdleCallback === 'function') requestIdleCallback(lancer, { timeout: 3000 }); else setTimeout(lancer, 200);
  });
  /** Retire les objets vides laissés par la fusion (maillages cachés sans géométrie, groupes sans enfant). */
  function elaguer(o, garder) {
    for (const c of [...o.children]) elaguer(c, garder);
    if (garder.has(o) || !o.parent) return;
    const vide = o.isMesh ? !o.visible && !o.geometry.attributes.position : !o.isMesh && !o.children.length;
    if (vide) o.parent.remove(o);
  }
  async function chargerCatalogue() {
    const mod = await import('./tete-carottier.js');
    const C = await tache(() => mod.piecesCoupe({ serie: 'BQ', qualite: qualite.niveau === 'basse' ? 0.45 : 0.6, seules: true }));
    if (!C) return;
    if (Math.abs(C.tetes[0].longueur - L_TETE) > 0.002 || Math.abs(C.overshot.haut - OV_L) > 0.002) {
      console.warn(`Tube intérieur : longueurs du catalogue (tête ${C.tetes[0].longueur.toFixed(4)} m, overshot ${C.overshot.haut.toFixed(4)} m) différentes de L_TETE / OV_L`);
    }
    const fait = await tache(() => {
      for (const T of C.tetes) {
        T.poser();
        fondreAutour(T.groupe, T.mobiles);
        elaguer(T.groupe, new Set([T.groupe, ...T.mobiles]));
        T.groupe.position.x = -(TUBE_L - L_TETE); // bas du bouchon sur le haut du tube intérieur
      }
      // overshot : cliquets fermés sur le cou de la lance, rognés au rayon de l'alésage des tiges (0,3 mm de jeu,
      // valeur non validée), puis fondu autour du manchon de libération et des cliquets (ils bougent quand
      // l'aide-foreur le décroche)
      const O = C.overshot;
      O.poser(0);
      O.groupe.updateMatrixWorld(true);
      const R_ALESAGE = ROD_I / 2 - 0.0003;
      const inv = new THREE.Matrix4().copy(O.groupe.matrixWorld).invert(), M = new THREE.Matrix4(), Mi = new THREE.Matrix4(), v = new THREE.Vector3();
      for (const piv of O.cliquets) piv.traverse((m) => {
        if (!m.isMesh) return;
        const g = m.geometry.clone(), p = g.attributes.position;
        M.multiplyMatrices(inv, m.matrixWorld);
        Mi.copy(M).invert();
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(M);
          const r = Math.hypot(v.y, v.z);
          if (r <= R_ALESAGE) continue;
          v.y *= R_ALESAGE / r; v.z *= R_ALESAGE / r;
          v.applyMatrix4(Mi);
          p.setXYZ(i, v.x, v.y, v.z);
        }
        m.geometry = g;
      });
      const mobilesOv = [...O.manchons, ...O.cliquets];
      fondreAutour(O.groupe, mobilesOv);
      elaguer(O.groupe, new Set([O.groupe, ...mobilesOv]));
      return true;
    });
    if (!fait) return;
    // programmes des matériaux compilés avant de montrer les pièces (pas d'à-coup à l'image suivante)
    const essai = new THREE.Group();
    essai.add(...C.tetes.map((T) => T.groupe), C.overshot.groupe);
    await compiler?.(essai);
    [tubePlein, tubeVide].forEach((tube, i) => {
      tube.userData.tete.visible = false;
      C.tetes[i].groupe.userData.x0 = -(TUBE_L - L_TETE); // sa place sur le tube (vidage-carotte.js)
      tube.add(C.tetes[i].groupe);
      tube.userData.backend = C.tetes[i].groupe;
    });
    for (const c of overshot.children) c.visible = false;
    overshot.add(C.overshot.groupe);
    catalogue.tetes = C.tetes;
    catalogue.ov = C.overshot;
    catalogue.replie = [false, false];
  }
  /** Tête du catalogue du tube i : lance tirée et verrous repliés (tenue par le overshot), ou verrous ouverts. */
  function poserTete(i, replie) {
    if (!catalogue.tetes || catalogue.replie[i] === replie) return;
    catalogue.replie[i] = replie;
    catalogue.tetes[i].poser(replie ? { replie: 1 } : {});
  }
  // Repères le long de l'axe des tiges (x du repère du mât) : collet, câble posé sur le col du diabolo, overshot pendu
  // au bout du câble devant le diabolo, lance du tube quand le overshot arrive au diabolo.
  const X_COLLET = ROD.x0 + COLLET.distanceTo(a0);
  const C_X = MECA.roller[0], C_Y = MECA.roller[1] + 0.0375;
  const OV_PARQUE = C_X + 0.04 + OV_L;
  // Transport (repère monde) : l'aide-foreur porte le tube à la hanche (consigne du formateur, 19 déc. : « transporte
  // tube à hauteur hanche »), du côté de la table (−z) : à sa droite à l'aller, à sa gauche au retour. Bien droit par
  // la porte de la clôture (le tube de 3,56 m ne doit toucher ni la clôture ni la porte ouverte), le long de la galerie
  // et devant le coffre rouge, jusque devant la table à carottes (ARRIVEE : devant le bord de la table et devant le
  // coffre, son bout avant avant le coffre). Le tube plein est posé dans la bracket du coffre (vidé pendant le forage
  // suivant) ; le tube vide attend couché au bord avant de la caisse (vidage-carotte.js, poseTable). Au mât, le bas
  // du tube est posé au plancher avant qu'il le prenne à la hanche (sortieMat) : le portage part de C_HANCHE.
  const EPAULE = 1.7; // hauteur d'un tube sur l'épaule (plancher à 0,227 m) : il n'y en a plus (surEpaule)
  const HANCHE = 1.15; // centre du tube porté à la hanche (valeur d'aspect, non validée)
  // Au mât (méthode du formateur, 20 déc. : « il sort le tube tout seul et le dépose une extrémité au sol avant de le
  // prendre hauteur hanche ») : bas du tube (boîtier d'arrache-carotte) posé au plancher en F_SOL, juste à côté de la
  // plateforme ; tube couché vers la porte, son bout toujours au plancher, son milieu à la hanche en C_HANCHE
  const F_SOL = new THREE.Vector3(-0.6, 0.227 + R_TUBE, -0.05);
  const Z_HANCHE = -0.2; // le tube pris à la hanche passe par la porte de la clôture (ouverte de z −0,87 à 0,13)
  const C_HANCHE = new THREE.Vector3(F_SOL.x - Math.sqrt((TUBE_L / 2) ** 2 - (HANCHE - F_SOL.y) ** 2 - (Z_HANCHE - F_SOL.z) ** 2), HANCHE, Z_HANCHE);
  const PASSAGE = [[-3.25, HANCHE, -0.38], [-5.0, HANCHE, -0.55], [-6.4, HANCHE, -0.85]]
    .map(([x, y, z]) => new THREE.Vector3(x, y, z));
  const ARRIVEE = new THREE.Vector3(-5.28 - TUBE_L / 2, HANCHE, -0.92);
  const courbe = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const ALLER = courbe([C_HANCHE, ...PASSAGE, ARRIVEE]);
  const RETOUR = courbe([ARRIVEE, ...[...PASSAGE].reverse(), C_HANCHE]);
  const _rm = new THREE.Matrix4(), _rc = new THREE.Vector3(), _rq = new THREE.Quaternion(), _rs = new THREE.Vector3(1, 1, 1),
    _r0 = new THREE.Vector3(), _rq0 = new THREE.Quaternion(), _rI = new THREE.Quaternion(), _rw = new THREE.Vector3(), _rt = new THREE.Vector3();
  const recupVu = { ov: false, tube: null };
  let libOv = 0; // manchon de libération du overshot du catalogue tel qu'il est posé (0 : cliquets fermés)
  let treuilPrec = 0, vTreuil = 0; // angle du tambour à l'image précédente, vitesse (rad/s) : son du treuil
  let etapeTreuil = -1, tTreuil = 0; // étape et temps d'étape à l'image précédente
  const X_SORTI = OV_PARQUE + 0.01; // lance du tube quand le overshot touche le diabolo
  // Décrochage : cliquets ouverts, l'aide-foreur repousse le tube de DEGAGE le long de l'axe (la lance sort de la
  // bouche du overshot), puis écarte le overshot du chemin du tube : il le soulève, le pousse par-dessus les tiges et
  // le laisse pendre au câble, côté foreuse (choix de François, 19 déc.), où il se balance un peu avant de s'arrêter.
  // Chemin vérifié contre le mât, le traîneau et le décor (essai collision.cjs). Valeurs d'aspect, non validées.
  const DEGAGE = 0.06;
  const OV_COTE = { haut: 0.03, main: 0.05, cote: 0.43, recul: 0.10, bas: 0.085, leve: (3 * Math.PI) / 180, duree: 1.1 };
  const _oc = { m: new THREE.Matrix4(), p0: new THREE.Vector3(), q0: new THREE.Quaternion(), s: new THREE.Vector3(),
    ax: new THREE.Vector3(), lat: new THREE.Vector3(), hx: new THREE.Vector3(), top0: new THREE.Vector3(),
    a: new THREE.Vector3(), b: new THREE.Vector3(), qr: new THREE.Quaternion(), q: new THREE.Quaternion(),
    dir: new THREE.Vector3(), o: new THREE.Vector3(), mm: new THREE.Matrix4(), t: new THREE.Vector3() };
  const HAUT_Y = new THREE.Vector3(0, 1, 0);
  /** Overshot écarté (c : avancement { kA : la main le soulève et le pousse, kS : il passe de l'autre côté et pend,
   *  tau : temps depuis qu'il pend }) : place le overshot (repère monde ; sauf placer = false) ; renvoie son haut
   *  (attache du câble) dans top et la prise de la main droite (manchon de libération) dans prise. mm : matrice de la
   *  foreuse fois celle du mât. */
  function poseOvCote(mm, c, top, prise, placer = true) {
    const o = _oc;
    o.m.copy(mm).multiply(_rm.makeTranslation(X_SORTI, ROD.y, 0)).decompose(o.p0, o.q0, o.s);
    o.ax.set(1, 0, 0).applyQuaternion(o.q0);
    o.lat.crossVectors(o.ax, HAUT_Y).normalize(); // côté foreuse
    o.hx.set(o.ax.x, 0, o.ax.z).normalize();
    o.top0.copy(o.p0).addScaledVector(o.ax, -OV_L);
    const C = OV_COTE, kA = lisse(c.kA), kS = c.kS;
    // haut : soulevé et poussé par la main par-dessus les tiges (kA) ; lâché, il glisse encore de côté (kS 0 → 0,6) et
    // descend un peu en arrière du diabolo pendant qu'il tombe et pend (kS 0,3 → 1)
    const b1 = lisse(Math.min(1, kS / 0.6)), b2 = lisse((kS - 0.3) / 0.7);
    top.copy(o.top0).addScaledVector(HAUT_Y, C.haut * kA * (1 - b2) - C.bas * b2)
      .addScaledVector(o.lat, C.main * kA + (C.cote - C.main) * b1).addScaledVector(o.hx, -C.recul * b2);
    // direction (haut → crochets) : tournée autour de l'axe latéral, bout des crochets levé (kA), puis il tombe et pend
    const aBas = -Math.acos(Math.max(-1, Math.min(1, -o.ax.y))); // de l'axe des tiges à la verticale
    let th = C.leve * kA + (aBas - C.leve) * lisse(kS);
    if (c.tau > 0) th += 0.07 * Math.exp(-c.tau / 0.9) * Math.sin((2 * Math.PI * c.tau) / 1.84); // il se balance
    o.qr.setFromAxisAngle(o.lat, th);
    o.q.multiplyQuaternions(o.qr, o.q0);
    o.dir.copy(o.ax).applyQuaternion(o.qr);
    o.o.copy(top).addScaledVector(o.dir, OV_L);
    if (placer) { overshot.matrix.compose(o.o, o.q, _rs); overshot.matrixWorldNeedsUpdate = true; }
    if (prise) prise.copy(o.o).addScaledVector(o.dir, -0.07);
    return top;
  }
  // Le tube est tiré à la main jusqu'à ce que son bout avant sorte de l'arrière de la tête (le bout des tiges est dans
  // la broche creuse) ; le tube vide repart de là et glisse dans les tiges par son poids (trou descendant).
  const X_TETE = 0.45; // m, le long de l'axe, derrière le bout des tiges (l'arrière de la tête est à 0,36 m)
  const N_TIR = 14; // coups de tirage, une main après l'autre (environ 0,25 m chacun)
  /** Avancement du tirage à la main (0 → 1) : le tube avance pendant chaque coup. */
  function tirage(T) {
    const tau = Math.max(0, Math.min(1, (T - RC.decr) / (RC.main - RC.decr))) * N_TIR;
    const j = Math.min(N_TIR - 1, Math.floor(tau));
    return (j + lisse(tau - j)) / N_TIR;
  }
  /** Avancement d'une marche de a à b (0 → 1) : la vitesse monte en r s, reste constante, puis redescend. */
  function marche(T, a, b, r = 0.9) {
    const d = b - a, t = Math.max(0, Math.min(d, T - a)), v = 1 / (d - r);
    if (t < r) return (0.5 * v * t * t) / r;
    if (t > d - r) return 1 - (0.5 * v * (d - t) * (d - t)) / r;
    return v * (t - r / 2);
  }
  /** Bout avant du tube vide qui glisse dans les tiges (repère du mât), de la sortie de la tête à la lance entrée. */
  const glisse = (T, bout) => mix(bout - X_TETE, bout + TUBE_L, Math.max(0, Math.min(1, (T - RC.axe) / (RC.enfile - RC.axe))) ** 2);
  /** État de la récupération à l'instant T de l'étape 5 : x des crochets du overshot (null : pas montré), son opacité,
   *  bout avant du tube plein le long de l'axe (null : dans le trou ou hors de l'axe), angle du tambour du treuil. */
  function etatRecup(T) {
    const r = { ov: null, a: 0, tube: null, treuil: 0, lib: 0, cote: null };
    // overshot décroché : le tambour reste où le treuil l'a laissé (il ne tourne pas porte ouverte) ; le overshot,
    // écarté, pend au câble côté foreuse jusqu'à la fin de l'étape
    if (e.etape === 4 && T >= RC.deg) {
      r.treuil = -(X_SORTI - OV_PARQUE) / R_TAMBOUR;
      const dA = OV_COTE.duree;
      r.cote = { kA: Math.min(1, (T - RC.deg) / dA), kS: Math.max(0, Math.min(1, (T - RC.deg - dA) / (RC.ecarte - RC.deg - dA))), tau: T - RC.ecarte };
      r.a = 1; r.lib = 1;
    }
    if (e.etape !== 4 || T <= RC.ov0 || T >= RC.main) return r;
    const bout = ROD.x0 + e.tige; // bout arrière du train de tiges, dans la broche de la tête
    const lanceBas = Math.max(bout + 0.5, X_COLLET + e.profondeur - 0.07 - TUBE_L); // lance du tube posé au fond
    const u = (a, b) => lisse((T - a) / (b - a));
    if (T < RC.ov1) r.ov = mix(OV_PARQUE, bout, u(RC.ov0, RC.ov1));
    else if (T < RC.desc) r.ov = mix(bout, lanceBas, u(RC.ov1, RC.desc));
    else if (T < RC.acc) r.ov = lanceBas;
    else if (T < RC.mont) r.ov = mix(lanceBas, bout, u(RC.acc, RC.mont));
    else if (T < RC.sort) r.ov = mix(bout, X_SORTI, u(RC.mont, RC.sort));
    else if (T < RC.deg) r.ov = X_SORTI;
    // manchon de libération poussé : les cliquets s'ouvrent (man0 → man)
    if (T >= RC.man0 && T < RC.deg) r.lib = lisse((T - RC.man0) / (RC.man - RC.man0));
    if (T >= RC.acc && T < RC.man) r.tube = r.ov + TUBE_L; // accroché : le tube suit le overshot
    else if (T < RC.decr) r.tube = X_SORTI + TUBE_L + DEGAGE * lisse((T - RC.man) / (RC.deg - RC.man)); // repoussé
    else r.tube = mix(X_SORTI + TUBE_L + DEGAGE, bout - X_TETE, tirage(T)); // décroché, tiré à la main
    if (T < RC.deg) {
      r.a = Math.max(0, Math.min(1, (T - RC.ov0) / 0.3));
      if (r.ov !== null) r.treuil = -Math.max(0, r.ov - OV_PARQUE) / R_TAMBOUR; // câble déroulé
    }
    return r;
  }
  /** Objet dans l'axe des tiges, son bout avant en x (repère du mât). */
  function surAxe(o, mMat, x) {
    o.matrix.copy(machine.matrix).multiply(mMat).multiply(_rm.makeTranslation(x, ROD.y, 0));
    o.matrixWorldNeedsUpdate = true;
  }
  /** Tube intérieur à son centre c (monde), orienté par q (axe du tube). */
  function tubeEn(o, c, q) {
    o.matrix.compose(c, q, _rs).multiply(_rm.makeTranslation(TUBE_L / 2, 0, 0));
    o.matrixWorldNeedsUpdate = true;
  }
  /** Centre du tube dans l'axe, son bout avant en x (repère du mât), et orientation du mât, repère monde. */
  function horsTiges(mMat, x) {
    _rm.copy(machine.matrix).multiply(mMat);
    _r0.set(x - TUBE_L / 2, ROD.y, 0).applyMatrix4(_rm);
    _rm.decompose(_rt, _rq0, _rw);
  }
  // Sortie du tube au mât (méthode du formateur, 20 déc.), avancement s de 0 à 4 (le tube vide : de 4 à 0) :
  //  S (0 → 1) : le tube tiré hors des tiges repose en son milieu sur le diabolo de la rallonge du mât ; l'aide-foreur
  //    tire le bas du tube (boîtier d'arrache-carotte) vers lui au-dessus du mât, se tourne vers la porte et le descend
  //    devant lui jusqu'au plancher (F_SOL) : le tube glisse sur le diabolo et s'y appuie comme une échelle ;
  //  D (1 → 2) : il le redresse sur son bout, le haut bascule de l'autre côté (vers la galerie) ;
  //  C (2 → 3) : il le couche vers la porte, le bout toujours au plancher, en marchant le long du tube vers son milieu ;
  //  H (3 → 4) : il le prend à la hanche (le bout quitte le plancher), le tube à sa droite.
  // Jamais au-dessus de la tête ; le plancher porte une partie du poids jusqu'à la hanche. Valeurs d'aspect, non
  // validées.
  const P_S = new THREE.Vector3(-0.22, 0, 0.17); // l'aide-foreur quand le bas du tube touche le plancher (plateforme)
  const P_D = new THREE.Vector3(-0.3, 0, 0.33); // côté foreuse du tube debout
  const W_DEBOUT = new THREE.Vector3(-0.1, 1, -0.06).normalize(); // tube redressé (du bas vers le haut)
  const W_COUCHE = C_HANCHE.clone().sub(F_SOL).normalize(); // tube couché vers la porte (du bas vers le haut)
  const _sW = new THREE.Vector3(), _sW2 = new THREE.Vector3(), _sAx = new THREE.Vector3(), _sC = new THREE.Vector3();
  const _sQ = new THREE.Quaternion(), _sQ2 = new THREE.Quaternion();
  const sortieBas = new THREE.Vector3(); // bas du tube à la dernière pose de sortieMat (il le regarde)
  /** Direction tournée de a vers b (k de 0 à 1), dans out. */
  const versDir = (a, b, k, out) => { _sQ2.setFromUnitVectors(a, b); return out.copy(a).applyQuaternion(_sQ.identity().slerp(_sQ2, k)); };
  // Bas du tube pendant S : tiré d'abord vers l'aide-foreur au-dessus du mât (B_1), descendu devant lui (B_2), posé au
  // plancher (F_SOL). Le côté du mât (z 0,82…0,90, jusqu'à 2,29 m de haut sous le diabolo, x −0,68) et le support à
  // droite (x 0,2…0,4, jusqu'à 1,44 m) sont évités : le tube glisse sur le diabolo (dessus à 2,61 m, de z 0,96 à 1,18)
  // vers son bout côté plancher (A_1), et le bas du tube ne descend qu'en s'éloignant du mât (y ≥ 2,64 − 2,54·(0,95 − z)).
  const B_1 = new THREE.Vector3(0.28, 1.95, 0.64), B_2 = new THREE.Vector3(-0.42, 1.22, 0.2);
  const X_DIABOLO = -0.74; // sommet du diabolo (repère sim)
  const A_1 = new THREE.Vector3(); // appui du tube sur le diabolo quand le bas touche le plancher
  const _sA = new THREE.Vector3(), _sA0 = new THREE.Vector3();
  const cheminBas = courbe([new THREE.Vector3(), B_1, B_2, F_SOL]);
  /** Bas du tube pendant S (k : 0 → 1, déjà adouci), du bout des tiges (cax) au plancher. */
  function basS(k, cax, out) {
    cheminBas.points[0].copy(cax);
    return cheminBas.getPoint(k, out);
  }
  /** Appui du tube sur le diabolo pendant S (k : 0 → 1) : du point de l'axe au-dessus du diabolo vers son flasque. */
  function appuiS(k, out) {
    _sA0.copy(_sAx).multiplyScalar((X_DIABOLO - _r0.x) / _sAx.x).add(_r0); // axe des tiges au-dessus du diabolo
    A_1.set(_sA0.x - 0.02, _sA0.y + 0.01, 0.95);
    return out.lerpVectors(_sA0, A_1, lisse(Math.min(1, k / 0.6)));
  }
  /** Tube au mât à l'avancement s (0 : dans l'axe, après horsTiges ; 4 : à la hanche, au départ du portage) : centre
   *  c et orientation q (comme tubeEn) ; bas du tube dans sortieBas. */
  function sortieMat(s, c, q) {
    _sAx.set(1, 0, 0).applyQuaternion(_rq0); // axe des tiges (vers le collet) ; _r0 : milieu du tube sur le diabolo
    if (s < 3) {
      if (s < 1) basS(lisse(s), _sC.copy(_r0).addScaledVector(_sAx, TUBE_L / 2), sortieBas);
      else sortieBas.copy(F_SOL);
      if (s < 1) _sW.subVectors(appuiS(s, _sA), sortieBas).normalize(); // appuyé sur le diabolo
      else if (s < 2) versDir(_sW2.subVectors(appuiS(1, _sA), F_SOL).normalize(), W_DEBOUT, lisse(s - 1), _sW);
      else versDir(W_DEBOUT, W_COUCHE, lisse(s - 2), _sW);
      c.copy(sortieBas).addScaledVector(_sW, TUBE_L / 2);
      return q.setFromUnitVectors(_sAx, _sW2.copy(_sW).negate()).multiply(_rq0);
    }
    // H : le tube tourne autour de son milieu jusqu'à l'orientation du portage (bout de la lance vers la porte)
    _sQ2.setFromUnitVectors(_sAx, _sW2.copy(W_COUCHE).negate()).multiply(_rq0);
    q.slerpQuaternions(_sQ2, _rI.identity(), lisse(s - 3));
    c.copy(C_HANCHE);
    sortieBas.copy(c).addScaledVector(_sW.set(1, 0, 0).applyQuaternion(q), TUBE_L / 2);
    return q;
  }
  /** Avancement de la sortie au mât à l'instant T de l'étape 5 : 0 → 4 (tube plein), puis 4 → 0 (tube vide). */
  function sMat(T) {
    const seg = (a, b) => Math.max(0, Math.min(1, (T - a) / (b - a)));
    if (T < RC.bas) return T < RC.sol ? seg(RC.main, RC.sol) : T < RC.dresse ? 1 + seg(RC.sol, RC.dresse) : T < RC.couche ? 2 + seg(RC.dresse, RC.couche) : 3 + seg(RC.couche, RC.bas);
    return T < RC.vCouche ? 4 - seg(RC.vide, RC.vCouche) : T < RC.vDresse ? 3 - seg(RC.vCouche, RC.vDresse) : T < RC.vSol ? 2 - seg(RC.vDresse, RC.vSol) : 1 - seg(RC.vSol, RC.axe);
  }
  // il plie les genoux, dos droit, quand le bout du tube quitte le plancher (ou s'y pose) ; valeurs non validées
  const PLIE = 0.12, PENCHE = 0.1;
  /** Bout avant du tube (repère local du tube) posé à sa place, son centre en c. */
  const boutPlace = (c, out) => out.set(c.x + TUBE_L / 2, c.y, c.z);
  const _vb = new THREE.Vector3(), _vb2 = new THREE.Vector3();
  let vidMains = null; // mains et regard de l'aide-foreur pendant le vidage de la carotte (vidage.poser)
  function poserRecup(mMat, T, r) {
    const bout = ROD.x0 + e.tige;
    const t0 = e.etape === 4 ? Math.round(e.profondeur / ROD_L) : e.tiges; // tiges du train avant l'ajout
    recupVu.ov = false; recupVu.tube = null;
    // overshot et câble
    // (overshot du catalogue : ses matériaux sont partagés, il ne s'estompe pas ; il paraît à mi-fondu)
    overshot.visible = r.cote !== null || (r.ov !== null && r.a > (catalogue.ov ? 0.5 : 0.01) && r.ov - OV_L < bout + 0.01);
    if (r.cote) poseOvCote(_oc.mm.copy(machine.matrix).multiply(mMat), r.cote, _vb2, null);
    else if (overshot.visible) surAxe(overshot, mMat, r.ov);
    if (overshot.visible) { matOv.opacity = r.a; recupVu.ov = true; }
    if (catalogue.ov && libOv !== r.lib) { catalogue.ov.poser(0, r.lib); libOv = r.lib; }
    const xc = r.cote || r.ov === null ? null : Math.min(r.ov - OV_L, bout + 0.05);
    cableRecup.visible = r.cote !== null || (xc !== null && xc - C_X > 0.01);
    if (r.cote) { // du col du diabolo au haut du overshot qui pend (repère du mât)
      _rm.copy(machine.matrix).multiply(mMat).invert();
      _vb.copy(_vb2).applyMatrix4(_rm).sub(_rc.set(C_X, C_Y, 0));
      const lg = _vb.length();
      _rq.setFromUnitVectors(_rt.set(1, 0, 0), _vb.divideScalar(lg));
      cableRecup.matrix.copy(machine.matrix).multiply(mMat).multiply(_rm.makeTranslation(C_X, C_Y, 0))
        .multiply(_rm.makeRotationFromQuaternion(_rq)).multiply(_rm.makeScale(lg, 1, 1));
      cableRecup.matrixWorldNeedsUpdate = true;
    } else if (cableRecup.visible) {
      const dx = xc - C_X, dy = ROD.y - 0.006 - C_Y;
      cableRecup.matrix.copy(machine.matrix).multiply(mMat).multiply(_rm.makeTranslation(C_X, C_Y, 0))
        .multiply(_rm.makeRotationZ(Math.atan2(dy, dx))).multiply(_rm.makeScale(Math.hypot(dx, dy), 1, 1));
      cableRecup.matrixWorldNeedsUpdate = true;
    }
    // tube plein : dans l'axe pendant qu'il sort, puis porté à la table ; hors de l'étape 5, c'est le tube vide qui
    // attend sur la table (celui qui a été vidé au cycle précédent)
    tubeVide.visible = false;
    // tête du tube plein tenue par le overshot : lance tirée, verrous repliés ; sinon (et tube vide) verrous ouverts
    poserTete(0, e.etape === 4 && T >= RC.acc && T < RC.man);
    poserTete(1, false);
    if (e.etape !== 4) {
      tubePlein.visible = true;
      recupVu.tube = tubePlein;
      // pendant le forage : vidé à la table à carottes (vidage-carotte.js), il finit à sa place, boîtier revissé
      if (e.vid) { vidMains = vidage.poser(e.tv, boutPlace(cVide(), _vb), e.vRun, tubePlein, tubePlein.userData.backend); return; }
      vidMains = null;
      vidage.ranger(tubePlein.userData.backend);
      tubeEn(tubePlein, vidage.poseTable(0, _rc, _rq), _rq); // (au départ : le tube vide couché au bord de la caisse)
      return;
    }
    // étape 5 : la carotte vidée reste dans la caisse (le tube vidé est le tube vide qui attend sur la table)
    vidMains = null;
    if (e.vid) vidage.poser(vidage.DUREE, null, e.vRun, null, tubePlein.userData.backend); else vidage.ranger(tubePlein.userData.backend);
    tubePlein.visible = false;
    if (r.tube !== null && r.tube - TUBE_L < bout + 0.02) {
      tubePlein.visible = true;
      surAxe(tubePlein, mMat, r.tube);
    } else if (T >= RC.main) {
      tubePlein.visible = true;
      if (T < RC.bas) { horsTiges(mMat, bout - X_TETE); sortieMat(sMat(T), _rc, _rq); } // bas au plancher, puis à la hanche
      else if (T < RC.arr) { ALLER.getPointAt(marche(T, RC.bas, RC.arr), _rc); _rq.identity(); }
      else if (T < RC.ligne) { // devant la table : descendu au bord avant de la caisse, à peine soulevé
        vidage.poseTable(vidage.K_PLAT, _vb2, _rq);
        _rc.lerpVectors(ARRIVEE, _vb2, lisse((T - RC.arr) / (RC.ligne - RC.arr)));
      } else vidage.poseTable(kBracket(T), _rc, _rq); // la tête sur la caisse, le haut couché dans la bracket
      tubeEn(tubePlein, _rc, _rq);
    }
    if (tubePlein.visible) recupVu.tube = tubePlein;
    // tube vide : sur la table, rapporté, remis dans l'axe, glisse dans les tiges
    if (T < RC.enfile) {
      tubeVide.visible = true;
      if (T < RC.prise) tubeEn(tubeVide, vidage.poseTable(0, _rc, _rq), _rq);
      else if (T < RC.dep) { // soulevé de sa place et amené à la hanche
        const k = (T - RC.prise) / (RC.dep - RC.prise);
        vidage.poseTable(0, _vb2, _rq);
        _rc.lerpVectors(_vb2, ARRIVEE, lisse((k - 0.2) / 0.8)).y = mix(_vb2.y, HANCHE, lisse(k / 0.4));
        tubeEn(tubeVide, _rc, _rI.identity());
      } else if (T < RC.vide) { RETOUR.getPointAt(marche(T, RC.dep, RC.vide), _rc); tubeEn(tubeVide, _rc, _rI.identity()); }
      else if (T < RC.axe) { horsTiges(mMat, bout - X_TETE); sortieMat(sMat(T), _rc, _rq); tubeEn(tubeVide, _rc, _rq); }
      else surAxe(tubeVide, mMat, glisse(T, bout));
      if (T >= RC.pose) recupVu.tube = tubeVide;
    }
  }

  // ---------------------------------------------------------------- aide-foreur (personnage.js)
  // L'aide-foreur (avatar détaillé T2 : barbe, casque orange), en équipement de protection. Consigne de la place de
  // forage : aucune fonction hydraulique ne marche quand la porte de la clôture est ouverte ; il est donc dehors, porte
  // fermée et verrouillée, chaque fois qu'une fonction hydraulique marche (rotation, avance, treuil, mandrin, tête), et
  // n'entre dans l'enceinte que tout arrêté (enceinte.js). Au départ (étape 1), il vient de vérifier la foreuse depuis
  // la plateforme de bois du côté de l'opérateur (décor de la visite, 0,23 m au-dessus du plancher) : le foreur lui
  // fait signe de sortir ; il sort, ferme la porte et pousse le verrou ; voyant vert, la rotation démarre. En forage,
  // il surveille la foreuse de l'extérieur, devant la porte. À l'étape 5, tout arrêté, il entre et dévisse l'émerillon ;
  // le foreur lui fait signe de sortir avant le treuil ; le treuil arrêté (tube intérieur sorti sur le diabolo), il
  // rentre, décroche le overshot, tire le tube intérieur plein à la main (une main après l'autre) jusqu'à ce qu'il
  // sorte de la tête, le soulève du mât, le descend à plat devant lui, se baisse dessous et le prend sur son épaule
  // droite (sans le lever au-dessus de sa tête), le porte par la porte jusqu'à la table à carottes et l'y pose ; il
  // rapporte le tube vide sur l'épaule gauche, se baisse dessous pour le reprendre devant lui, le remet dans l'axe
  // et le laisse glisser dans les tiges ; le foreur lui fait signe de sortir avant que la tête recule. L'émerillon posé
  // au plancher (de l'autre côté de la foreuse) et la tige neuve bougent encore seuls, porte fermée. Sa pose ne dépend
  // que de l'étape et du temps de l'étape.
  const aide = creerPersonnage({ nom: 'aide-foreur', t2: true, lampe: qualite.niveau === 'haute', mobile: qualite.niveau === 'basse', compiler });
  vivant.add(aide.objet);
  const PLATEFORME = { x0: -0.4, x1: 1.47, z0: -0.16, z1: 0.6, y: 0.459 };
  const SOL_PL = 0.227; // dessus du plancher de bois
  // hauteur du sol sous un pied : la marche de la plateforme est adoucie sur 0,18 m (le pied qui la franchit descend
  // ou monte peu à peu au lieu de sauter de 0,23 m d'une image à l'autre)
  const solAide = (x, z) => {
    const dx = Math.max(PLATEFORME.x0 - x, 0, x - PLATEFORME.x1), dz = Math.max(PLATEFORME.z0 - z, 0, z - PLATEFORME.z1);
    return mix(PLATEFORME.y, SOL_PL, lisse(Math.hypot(dx, dz) / 0.18));
  };
  const POSTE_E = new THREE.Vector3(0.62, 0, 0.45); // devant l'émerillon ; surveillance en forage
  const POSTE_T = new THREE.Vector3(0.32, 0, 0.45); // derrière la tête : overshot, tirage du tube
  const CAP_VEILLE = 0.35; // cap (rad) tourné vers la tête et le front ; 0 : face à l'axe des tiges (+z)
  // le tube passe du côté −z du corps : à 0,15 m de son milieu sur l'épaule, à 0,28 m à la hanche (la main le tient à
  // côté de la cuisse)
  const PORT = 0.15, PORT_H = 0.28;
  // à côté du tube, sans entrer dans la table (bord adouci sur environ 0,1 m : pas de coude dans son trajet)
  const porteur = (c, out) => {
    const z = c.z + mix(PORT_H, PORT, Math.max(0, Math.min(1, (c.y - HANCHE) / (EPAULE - HANCHE)))) + 1.3;
    return out.set(c.x, 0, -1.3 + (z + Math.sqrt(z * z + 0.01)) / 2);
  };
  const P_H = porteur(C_HANCHE, new THREE.Vector3()); // à côté du tube couché vers la porte : il le prend à la hanche
  const POSTE_A = porteur(ARRIVEE, new THREE.Vector3()); // devant la table, le tube à la hanche
  const Z_TABLE = -1.32, Z_BRACKET = -1.42; // devant la table ; devant la bracket (comme au vidage)
  const X_TV = ARRIVEE.x; // devant le milieu du tube vide couché au bord de la caisse
  /** Centre du tube vide couché au bord de la caisse (vidage-carotte.js). */
  const _cV = new THREE.Vector3(), _qV = new THREE.Quaternion();
  const cVide = () => vidage.poseTable(0, _cV, _qV);
  /** Avancement du tube plein sur le chemin bord de la caisse → bracket (vidage.poseTable) à l'instant T. */
  const kBracket = (T) => mix(vidage.K_PLAT, 1, Math.max(0, Math.min(1, (T - RC.ligne) / (RC.pose - RC.ligne))));
  // x de l'aide-foreur qui couche le tube dans la bracket : entre ses mains, sans aller dans l'escalier
  const _hB = [new THREE.Vector3(), new THREE.Vector3()], _cB = new THREE.Vector3(), _qB = new THREE.Quaternion();
  const xBracket = (k) => { vidage.poseTable(k, _cB, _qB, _hB); return Math.max(-7.28, Math.min(-5.45, (_hB[0].x + _hB[1].x) / 2)); };
  // pas faits pendant la pose dans la bracket (le corps suit ses mains) : calculés une fois
  let dBracket = null;
  const pasBracket = () => {
    if (dBracket === null) {
      dBracket = 0;
      let x0 = xBracket(vidage.K_PLAT);
      for (let i = 1; i <= 40; i++) { const x = xBracket(mix(vidage.K_PLAT, 1, i / 40)); dBracket += Math.abs(x - x0); x0 = x; }
      dBracket += Math.abs(Z_BRACKET - Z_TABLE);
    }
    return dBracket;
  };
  const L_ALLER = ALLER.getLength(), L_RETOUR = RETOUR.getLength(), L_TABLE = POSTE_A.z - Z_TABLE;
  const TOUR = 0.25; // pas sur place par radian tourné (m)
  const DEMI = Math.PI / 2;
  // au mât (sortieMat) : vers P_S en se tournant vers la porte, P_D (côté foreuse du tube debout), P_H (à la hanche)
  // de POSTE_T à P_S il recule d'abord (P_R) pour laisser passer le bas du tube devant sa poitrine
  const P_R = new THREE.Vector3(0.22, 0, 0.12);
  const CH_S = courbe([POSTE_T, P_R, P_S]);
  const L_S = CH_S.getLength(), L_D = P_S.distanceTo(P_D), L_C = P_D.distanceTo(P_H);
  // tube vide : il marche vers le bout posé au plancher en redressant le tube et s'arrête avant lui (P_V), le tube
  // debout devant lui ; puis il en fait le tour côté foreuse (P_W), face au tube, jusqu'à la plateforme (P_S)
  const P_V = new THREE.Vector3(-1.05, 0, 0.15), P_W = new THREE.Vector3(-0.42, 0, 0.44);
  const CH_W = courbe([P_V, P_W, P_S]);
  const L_V = P_H.distanceTo(P_V), L_W = CH_W.getLength();
  const CAP_REMIS = 0; // face à l'axe des tiges, le tube vide remis dans l'axe (il s'est retourné vers le tube debout)
  // tirage : la main gauche (côté tête) prend le tube à 0,5 m du bout des tiges, la droite à 0,64 m ; chaque coup
  // tire le tube d'un dixième de sa course (environ 0,25 m)
  // (gauche à 0,45 m : au bout de son coup, elle ne passe plus hors de portée, bras tendu en travers du corps)
  const TIR = [0.45, 0.64];
  const COURSE_MAN = 0.03; // course du manchon de libération (COURSE_MANCHON de tete-carottier.js, valeur non validée)

  // Sorties et entrées de l'enceinte par la porte de la clôture (enceinte.js) : avant chaque fonction hydraulique, s'il
  // est dans l'enceinte, le foreur lui fait signe de sortir ; il sort, ferme la porte, pousse le verrou (voyant vert).
  // (il marche moins vite pour descendre ou monter la marche de la plateforme, 0,23 m, qu'il passe côté porte : x0)
  const enc = creerEnceinte(porte, { lent: (x) => 0.45 + 0.55 * lisse((Math.abs(x - PLATEFORME.x0) - 0.2) / 0.3) });
  // Vidage du tube plein à la table à carottes pendant le forage de la passe suivante (vidage-carotte.js) : l'aide-foreur
  // part de devant la porte fermée et y revient ; la carotte de la course reste dans la caisse.
  const vidage = creerVidage(decor.groupe, { rTube: R_TUBE, longueur: TUBE_L, lTete: L_TETE, q0: enc.Q0, cap0: enc.CAP_DEHORS });
  vivant.add(vidage.objet);
  const vidEnCours = () => e.vid && e.etape >= 1 && e.etape <= 3;
  const S_MARCHE = enc.sortie(POSTE_E, CAP_VEILLE); // étape 1 : avant la mise en marche
  const E_EM = enc.entree(POSTE_E, 0); // étape 5 : tout arrêté, il entre dévisser l'émerillon…
  const S_EM = enc.sortie(POSTE_E, 0); // … et sort avant le treuil
  const E_TUBE = enc.entree(POSTE_T, 0); // treuil arrêté : il entre décrocher le overshot et sortir le tube plein…
  const S_AJOUT = enc.sortie(POSTE_T, CAP_REMIS); // … et sort avant que la tête recule (ajout de tige)
  /** Pas faits de l'aide-foreur avec les tubes, de la sortie du tube plein (RC.main) au tube vide remis dans l'axe. */
  const pasTubes = () => 2 * L_S + L_D + L_C + L_V + L_W + 6 * TOUR * DEMI + L_ALLER + L_RETOUR + 2 * L_TABLE + pasBracket() + Math.hypot(xBracket(1) - X_TV, Z_BRACKET - Z_TABLE);
  /**
   * Aide-foreur et porte à l'instant t de l'étape (b : enc.etat()) : bloc de sortie ou d'entrée en cours (b.bloc),
   * dehors devant la porte fermée, ou au travail dans l'enceinte, porte ouverte (b.dedans : son trajet est alors celui
   * de son travail, trajetAide). b.d : pas faits depuis le début de l'étape (au début du travail, si b.dedans) ;
   * b.signe : temps depuis le début du signe du foreur (null : pas de signe).
   */
  function enceinteA(etape, t, b) {
    b.signe = null; b.dedans = false; b.bloc = null;
    const bloc = (B, t0, d0) => {
      const u = t - t0;
      B.pose(Math.min(u, B.duree), b);
      b.d += d0;
      if (u < B.duree) b.bloc = B;
      if (B.signe && u < B.signe[1] + 0.9) b.signe = u;
      return b;
    };
    const dans = (d0) => {
      b.dedans = true; b.ouvre = 1; b.verrou = 1; b.d = d0; b.wG = b.wD = 0; b.salut = 0; b.regard = null; b.phase = 'dedans';
      return b;
    };
    if (etape === 0) return bloc(S_MARCHE, 0, 0);
    if (etape !== 4 || t < PO.e1) return etape === 4 ? enc.approche(t - PO.e1, enc.dehors(b)) : enc.dehors(b);
    let d = 0;
    if (t < PO.em) return bloc(E_EM, PO.e1, d);
    d += E_EM.dTotal;
    if (t < PO.s1) return dans(d);
    if (t < PO.e2) { bloc(S_EM, PO.s1, d); return b.bloc ? b : enc.approche(t - PO.e2, b); } // (dehors : treuil)
    d += S_EM.dTotal;
    if (t < PO.tube) return bloc(E_TUBE, PO.e2, d);
    d += E_TUBE.dTotal;
    if (t < PO.s2) return dans(d);
    return bloc(S_AJOUT, PO.s2, d + pasTubes());
  }
  /** Porte fermée et verrou engagé (voyant vert) : les fonctions hydrauliques sont permises. */
  const _bH = enc.etat();
  function hydrauliquePermise(etape, t) {
    const b = enceinteA(etape, t, _bH);
    return porte ? porte.verrouillee(b.ouvre, b.verrou) : b.ouvre < 0.005 && b.verrou < 0.35;
  }
  const _ta = { p: new THREE.Vector3(), cap: 0, d: 0, kv: 0, b: enc.etat() }, _tb = { p: new THREE.Vector3(), cap: 0, d: 0, kv: 0, b: enc.etat() };
  const _am = new THREE.Matrix4(), _aAxe = new THREE.Vector3(), _ad = new THREE.Vector3(), _ac = new THREE.Vector3(),
    _aq = new THREE.Vector3(), _aa = new THREE.Vector3(), _af = new THREE.Vector3(), _ag = new THREE.Vector3(), _ah = new THREE.Vector3(), _ap = new THREE.Vector3();
  const epA = [new THREE.Vector3(), new THREE.Vector3()]; // épaules (estimées, puis celles de la pose)
  const _ah2 = new THREE.Vector3(), _aq2 = new THREE.Vector3();
  const _aL = new THREE.Vector3();
  const D_PRISE = [TUBE_L / 2 - 0.23, TUBE_L / 2 + 0.22]; // prises sur le tube couché (distance au bout de la lance), comme au vidage
  const _aDir = new THREE.Vector3(), _aD = new THREE.Vector3(), _aR = new THREE.Vector3(), _aOv = new THREE.Vector3();
  const pasAide = { pieds: [new THREE.Vector3(), new THREE.Vector3()], centre: new THREE.Vector3(), bob: 0, phase: 0, ampleur: 0 };
  const mainsA = [new THREE.Vector3(), new THREE.Vector3()], mainsB = [new THREE.Vector3(), new THREE.Vector3()];
  const regardA = new THREE.Vector3();
  // ce que chaque main tient : point de l'axe et direction (la main s'y referme) ; serre : main fermée (0 → 1)
  const prisesA = [0, 1].map(() => ({ point: new THREE.Vector3(), axe: new THREE.Vector3() }));
  const poseAide = { pieds: pasAide.pieds, centre: pasAide.centre, cap: 0, bob: 0, mains: [null, null], poids: [1, 1], prises: [null, null], serre: [1, 1], regard: null, balance: pasAide, souffle: 0 };

  /** Trajet de l'aide-foreur à l'instant t de l'étape : position au sol (p), cap, distance parcourue (d, pour les pas) ;
   *  out.b : porte, mains sur la porte, regard (enceinteA). */
  function trajetAide(t, out) {
    const p = out.p, b = enceinteA(e.etape, t, out.b);
    out.kv = 0; // face à la table (0 → 1)
    if (!b.dedans && vidEnCours()) { // dehors pendant le forage : il vide le tube plein à la table à carottes
      const tv = Math.max(0, Math.min(vidage.DUREE, e.tv + (t - e.t) * e.kv));
      vidage.trajet(tv, out, boutPlace(cVide(), _vb2));
      out.d += b.d;
      return out;
    }
    if (!b.dedans) { p.copy(b.p); out.cap = b.cap; out.d = b.d; return out; } // dehors, ou qui sort ou entre
    const u = (a, b) => lisse((t - a) / (b - a));
    let d = b.d, k;
    if (t < PO.s1) { // devant l'émerillon : il le dévisse
      p.copy(POSTE_E); out.cap = E_EM.capFin; out.d = d;
      return out;
    }
    if (t < RC.main) { // derrière la tête : décroche le overshot, tire le tube à la main
      p.copy(POSTE_T); out.cap = E_TUBE.capFin; out.d = d;
      return out;
    }
    if (t < RC.bas) { // au mât (sortieMat) : descend le bas du tube au plancher en se tournant vers la porte, passe de
      // l'autre côté du tube redressé, marche le long du tube qu'il couche vers la porte, le prend à la hanche
      if (t < RC.sol) { k = u(RC.main, RC.sol); CH_S.getPointAt(k, p); out.cap = -DEMI * k; out.d = d + (L_S + TOUR * DEMI) * k; }
      else if (t < RC.dresse) { k = u(RC.sol, RC.dresse); p.lerpVectors(P_S, P_D, k); out.cap = -DEMI; out.d = d + L_S + TOUR * DEMI + L_D * k; }
      else { k = u(RC.dresse, RC.couche); p.lerpVectors(P_D, P_H, k); out.cap = -DEMI; out.d = d + L_S + TOUR * DEMI + L_D + L_C * k; }
      return out;
    }
    d += L_S + TOUR * DEMI + L_D + L_C;
    if (t < RC.arr) { // porte le tube plein à la hanche, à sa droite, jusque devant la table
      k = marche(t, RC.bas, RC.arr); porteur(ALLER.getPointAt(k, _ac), p);
      out.cap = -DEMI; out.d = d + L_ALLER * k;
      return out;
    }
    d += L_ALLER;
    if (t < RC.ligne) { // se tourne vers la table et avance au bord : le tube descend au bord de la caisse
      k = lisse((t - RC.arr) / (RC.ligne - RC.arr));
      p.set(X_TV, 0, mix(POSTE_A.z, Z_TABLE, k)); out.cap = -DEMI - DEMI * k; out.kv = k;
      out.d = d + (L_TABLE + TOUR * DEMI) * k;
      return out;
    }
    d += L_TABLE + TOUR * DEMI;
    if (t < RC.pose) { // couche le haut du tube dans la bracket : il suit ses mains, devant la table
      const kb = kBracket(t);
      p.set(xBracket(kb), 0, mix(Z_TABLE, Z_BRACKET, (kb - vidage.K_PLAT) / (1 - vidage.K_PLAT)));
      out.cap = -Math.PI; out.kv = 1; out.d = d + pasBracket() * (kb - vidage.K_PLAT) / (1 - vidage.K_PLAT);
      return out;
    }
    d += pasBracket();
    const xK = xBracket(1), dK = Math.hypot(xK - X_TV, Z_BRACKET - Z_TABLE);
    if (t < RC.prise) { // lâche le tube plein dans la bracket, va devant le tube vide couché au bord de la caisse
      k = marche(t, RC.pose, RC.prise, 0.5);
      p.set(mix(xK, X_TV, k), 0, mix(Z_BRACKET, Z_TABLE, k)); out.cap = -Math.PI; out.d = d + dK * k; out.kv = 1;
      return out;
    }
    d += dK;
    if (t < RC.dep) { // soulève le tube vide, recule et se tourne vers la porte : le tube à sa gauche, à la hanche
      k = lisse((t - RC.prise) / (RC.dep - RC.prise));
      p.set(X_TV, 0, mix(Z_TABLE, POSTE_A.z, k)); out.cap = -Math.PI - DEMI * k; out.kv = 1 - k;
      out.d = d + (L_TABLE + TOUR * DEMI) * k;
      return out;
    }
    d += L_TABLE + TOUR * DEMI;
    if (t < RC.vide) { // rapporte le tube vide à la hanche ; il monte sur l'épaule gauche en arrivant au mât
      k = marche(t, RC.dep, RC.vide); porteur(RETOUR.getPointAt(k, _ac), p);
      out.cap = -3 * DEMI; out.d = d + L_RETOUR * k;
      return out;
    }
    d += L_RETOUR;
    if (t < RC.axe) { // au mât, chemin inverse : pose le bas du tube vide au plancher, marche vers lui en le
      // redressant et s'arrête devant le tube debout (P_V), en fait le tour côté foreuse face au tube (P_W → P_S) en
      // l'appuyant sur le diabolo, et monte le bas du tube dans l'axe en remontant derrière la tête
      if (t < RC.vCouche) { p.copy(P_H); out.cap = -3 * DEMI; out.d = d; }
      else if (t < RC.vDresse) { k = u(RC.vCouche, RC.vDresse); p.lerpVectors(P_H, P_V, k); out.cap = -3 * DEMI; out.d = d + L_V * k; }
      else if (t < RC.vSol) { k = u(RC.vDresse, RC.vSol); CH_W.getPointAt(k, p); out.cap = -3 * DEMI + 2 * DEMI * k; out.d = d + L_V + (L_W + 2 * TOUR * DEMI) * k; }
      else { k = u(RC.vSol, RC.axe); CH_S.getPointAt(1 - k, p); out.cap = -DEMI * (1 - k); out.d = d + L_V + L_W + 2 * TOUR * DEMI + (L_S + TOUR * DEMI) * k; }
      return out;
    }
    d += L_V + L_W + 3 * TOUR * DEMI + L_S;
    p.copy(POSTE_T); out.cap = CAP_REMIS; out.d = d; // le laisse glisser dans les tiges, attend le signe du foreur
    return out;
  }

  /** Point de l'axe du tube le plus près de q (à plus de 0,1 m des bouts), repère monde. */
  const _pA = new THREE.Vector3(), _pF = new THREE.Vector3(), _pD = new THREE.Vector3();
  function pres(tube, q, out) {
    const el = tube.matrix.elements;
    _pA.set(el[12], el[13], el[14]); // bout avant
    _pF.set(el[0], el[1], el[2]).normalize(); // vers le bout avant
    const s = Math.max(0.1, Math.min(TUBE_L - 0.1, -_pD.subVectors(q, _pA).dot(_pF)));
    return out.copy(_pA).addScaledVector(_pF, -s);
  }
  const centreY = (tube) => tube.matrix.elements[13] - tube.matrix.elements[1] * (TUBE_L / 2);
  /** Tube porté sur l'épaule à l'instant t : lequel, quelle épaule (0 gauche, 1 droite), poids (0 → 1) ; ou null. */
  function surEpaule(t) {
    const pose = (tube) => Math.max(0, Math.min(1, (centreY(tube) - 1.45) / (EPAULE - 1.45)));
    if (t >= RC.bas && t < RC.arr) return { tube: tubePlein, i: 1, w: pose(tubePlein) };
    if (t >= RC.dep && t < RC.vide) return { tube: tubeVide, i: 0, w: pose(tubeVide) };
    return null;
  }

  /** Genoux pliés de l'aide-foreur (0 → 1) à l'instant t de l'étape (après trajetAide(t, _ta)) : le bout du tube quitte
   *  le plancher (tube plein) ou s'y pose (tube vide). */
  function baisseAide(t) {
    if (e.etape !== 4 || !_ta.b.dedans) return 0;
    if (t >= RC.couche && t < RC.bas) return Math.sin(Math.PI * lisse((t - RC.couche) / (RC.bas - RC.couche)));
    if (t >= RC.vide && t < RC.vCouche) return Math.sin(Math.PI * lisse((t - RC.vide) / (RC.vCouche - RC.vide)));
    return 0;
  }

  /** Pose de l'aide-foreur (après poserRecup : tubes, overshot et émerillon sont placés). */
  function poserAide(mMat, temps, r) {
    const t = e.t;
    // vitesse et sens du déplacement sur ±0,12 s : un coude du trajet ne fait pas sauter les pieds
    trajetAide(t + 0.12, _tb);
    const dPlus = _tb.d;
    _aDir.copy(_tb.p);
    trajetAide(Math.max(0, t - 0.12), _tb);
    const v = (dPlus - _tb.d) / (t + 0.12 - Math.max(0, t - 0.12));
    _aDir.sub(_tb.p).setY(0); // sens du déplacement (pas de côté, en arrière)
    trajetAide(t, _ta);
    // sens des pas : celui du déplacement, ramené peu à peu vers l'avant quand il devient petit (tour sur place, arrêt)
    const dep = _aDir.length(), kd = Math.min(1, dep / 0.06);
    // il tourne sur place : petits pas (ampleur du pas réglée sur la vitesse d'avance, 0,3 m/s de plus au plus), pas
    // de grandes enjambées sans avancer
    const vPas = Math.min(v, dep / (t + 0.12 - Math.max(0, t - 0.12)) + 0.3);
    // part des pas qui le fait avancer (le reste : il tourne sur place) : le pied posé reste fixe au sol (allure)
    const rho = dPlus - _tb.d > 1e-4 ? Math.min(1, dep / (dPlus - _tb.d)) : 0;
    _aDir.multiplyScalar(dep > 1e-9 ? kd / dep : 0).addScaledVector(_af.set(Math.sin(_ta.cap), 0, Math.cos(_ta.cap)), 1 - kd);
    allure(_ta.p, _ta.cap, _ta.d, vPas, solAide, pasAide, _aDir.lengthSq() > 1e-6 ? _aDir.normalize() : null, rho);
    _am.copy(machine.matrix).multiply(mMat); // repère du mât → monde
    _aAxe.set(1, 0, 0).transformDirection(_am); // axe des tiges (vers le collet)
    const sol = solAide(_ta.p.x, _ta.p.z);
    _af.set(Math.sin(_ta.cap), 0, Math.cos(_ta.cap)); // devant
    _ag.set(_af.z, 0, -_af.x); // gauche
    for (let i = 0; i < 2; i++) epA[i].copy(_ta.p).addScaledVector(_ag, (i ? -1 : 1) * aide.mesures.demiEpaules).setY(sol + aide.mesures.hauteurEpaule);
    // genoux pliés : ses épaules descendent (sinon les mains visent trop haut)
    const bs = baisseAide(t);
    for (let i = 0; bs > 0 && i < 2; i++) epA[i].addScaledVector(_af, 0.05 * bs).y -= PLIE * bs;
    const ep = e.etape === 4 ? surEpaule(t) : null;
    poseAide.souffle = temps;
    cibles(t, r, ep);
    aide.poser(poseAide);
    if (ep && ep.w > 0.001) { // le tube repose sur l'épaule (hauteur réelle de l'épaule, qui baisse en marchant)
      const J = aide.articulations;
      ep.tube.matrix.elements[13] += (J.epaule[ep.i].y + aide.mesures.dessusEpaule + R_TUBE - centreY(ep.tube)) * ep.w;
      ep.tube.matrixWorldNeedsUpdate = true;
      // cibles recalculées sur les épaules réelles, en douceur (passage de l'estimation aux vraies épaules quand le tube
      // arrive sur l'épaule ou la quitte : les mains sautaient de 6 à 9 cm d'une image à l'autre)
      for (let i = 0; i < 2; i++) epA[i].lerp(J.epaule[i], lisse(ep.w / 0.25));
      cibles(t, r, ep);
      aide.poser(poseAide);
    }
  }

  /** Cibles des mains (poignets) et du regard de l'aide-foreur ; ep : tube sur l'épaule (surEpaule). */
  function cibles(t, r, ep) {
    const bout = ROD.x0 + e.tige;
    const f = _af.set(Math.sin(_ta.cap), 0, Math.cos(_ta.cap)), haut = _ah.set(0, 1, 0);
    const poitrine = _ap.copy(epA[0]).add(epA[1]).multiplyScalar(0.5).addScaledVector(haut, -0.1);
    const axe = (xm, out) => out.set(xm, ROD.y, 0).applyMatrix4(_am);
    // poignet un peu avant le point tenu (le gant l'entoure) ; recul plus grand : main prête, sans toucher
    const prise = (pt, recul = 0.075) => pt.addScaledVector(_ad.subVectors(poitrine, pt).normalize(), recul);
    const mains = poseAide.mains, poids = poseAide.poids, prises = poseAide.prises, serre = poseAide.serre;
    mains[0] = mains[1] = null;
    poids[0] = poids[1] = 1; // < 1 : la main arrive ou lâche (mélange avec le bras au repos)
    prises[0] = prises[1] = null;
    serre[0] = serre[1] = 1;
    // main i refermée sur l'axe de direction dir au point pt (axe d'un tube, des tiges) : renvoie le poignet
    const serrer = (i, pt, dir, recul = 0.075) => {
      prisesA[i].point.copy(pt); prisesA[i].axe.copy(dir); prises[i] = prisesA[i];
      return prise(pt, recul);
    };
    const axeTube = (tube, out) => out.set(tube.matrix.elements[0], tube.matrix.elements[1], tube.matrix.elements[2]).normalize();
    // point de l'axe du tube à d du bout de la lance (le tube : origine au bout avant, x vers lui)
    const surLance = (tube, d, out) => { const el = tube.matrix.elements; axeTube(tube, out); return out.multiplyScalar(d - TUBE_L).add(_aL.set(el[12], el[13], el[14])); };
    // point de l'axe du tube le plus près d'un point devant l'épaule i (av : devant, h : haut, m : vers le milieu)
    const surTube = (tube, i, av, h, m, out) => pres(tube, _aq.copy(epA[i]).addScaledVector(f, av).addScaledVector(haut, h)
      .addScaledVector(_aa.subVectors(poitrine, epA[i]).setY(0).normalize(), m), out);
    const point = (tube, i, av, h, m, out) => prise(surTube(tube, i, av, h, m, out));
    const tenir = (tube, i, av, h, m = 0) => (mains[i] = serrer(i, surTube(tube, i, av, h, m, mainsA[i]), axeTube(tube, _ah2)));
    const fondu = (t, a, b, dp, dl = dp) => Math.min(lisse((t - a) / dp), 1 - lisse((t - b + dl) / dl)); // prend à a, lâche à b
    // au mât (sortieMat, avancement s) : mains devant la poitrine (le tube glisse dans les gants), puis à la hanche
    // pendant qu'il le couche (bas : main qui le tient à côté de la cuisse ; 1 : droite, tube plein ; 0 : gauche, vide)
    const mainsMat = (tube, s, bas) => {
      const kc = lisse(s - 2);
      for (let i = 0; i < 2; i++) {
        const b = i === bas;
        tenir(tube, i, mix(0.45, b ? 0.02 : 0.35, kc), mix(b ? -0.35 : -0.1, b ? -0.5 : -0.45, kc), mix(0.1, b ? 0 : 0.45, kc));
      }
    };
    const tete = (out) => bTete.getCenter(out).applyMatrix4(groupes.get('Tete').matrix).applyMatrix4(machine.matrix);
    const devant = (out) => out.set(_ta.p.x + 2 * f.x, poitrine.y - 0.1, _ta.p.z + 2 * f.z);
    let regard = regardA;
    // au mât : il regarde le bas du tube qui descend au plancher, puis le tube qu'il redresse, puis devant lui
    const regardMat = (tube, s) => {
      regard.copy(sortieBas).lerp(pres(tube, _aq.copy(poitrine).addScaledVector(haut, 0.5), _aR), lisse((s - 0.8) / 0.4));
      return regard.lerp(devant(_aR), lisse((s - 1.9) / 0.4));
    };
    const emerillon = (out) => out.copy(cEm).applyMatrix4(groupes.get('Emerillon').matrix).applyMatrix4(machine.matrix);
    const b = _ta.b;
    // mains sur l'émerillon (tE : temps de l'ajout de tige, tA) : elles y vont en 1,1 s, dès la fin de son demi-tour
    // devant lui ; elles le dévissent (petit va-et-vient qui commence et finit en douceur), l'accompagnent un peu quand
    // il part (0,3 s), puis le lâchent peu à peu sur place (1,3 s) pendant qu'il s'en va au plancher
    const mainsEm = (tE) => {
      if (tE < 2.6 || !jPose) emerillon(_aR);
      else _aR.copy(cEm).applyMatrix4(emerillonAjout(jPose, 2.6, _mEl)).applyMatrix4(machine.matrix); // (où il était à 2,6 s)
      const tw = 0.025 * Math.sin(t * 10) * Math.min(lisse((tE - 1.6) / 0.3), 1 - lisse((tE - 2.0) / 0.3));
      mains[0] = serrer(0, mainsA[0].copy(_aR).addScaledVector(_aAxe, 0.06 + tw), _aAxe);
      mains[1] = serrer(1, mainsA[1].copy(_aR).addScaledVector(_aAxe, -0.06 + tw), _aAxe);
      poids[0] = poids[1] = fondu(tE, 1.0, 3.6, 1.1, 1.3);
      if (tE >= 3.6) { mains[0] = mains[1] = null; prises[0] = prises[1] = null; }
    };
    if (!b.dedans && vidMains && vidEnCours()) { // vidage de la carotte à la table (vidage-carotte.js)
      for (let i = 0; i < 2; i++) {
        const m = vidMains.mains[i];
        if (m.poids <= 0.001) continue;
        mains[i] = serrer(i, mainsA[i].copy(m.p), m.axe, m.recul);
        poids[i] = m.poids; serre[i] = m.serre;
      }
      // il regarde son travail ; en marchant vers la porte (ou en partant d'elle), devant lui
      if (e.tv >= vidage.V.revisse || e.tv < vidage.V.table * 0.6) devant(regard); else regard.copy(vidMains.regard);
    } else if (!b.dedans) { // dehors, ou qui sort ou entre par la porte (enceinte.js) : mains sur la poignée et le verrou
      if (b.wG > 0) { mains[0] = serrer(0, mainsA[0].copy(b.gauche.point), b.gauche.axe); poids[0] = b.wG; }
      if (b.wD > 0) { mains[1] = serrer(1, mainsA[1].copy(b.droite.point), b.droite.axe); poids[1] = b.wD; }
      if (b.salut > 0) { // main droite levée, ouverte : il a compris le signe du foreur
        mains[1] = mainsA[1].copy(epA[1]).addScaledVector(f, 0.3).addScaledVector(haut, 0.36).addScaledVector(_ag, -0.2);
        poids[1] = b.salut; prises[1] = null;
      }
      if (b.regard === 'foreur') regard.copy(foreur.articulations.tete);
      else if (b.regard === 'poignee' && porte) porte.poignee(b.ouvre, b.verrou, regard);
      else if (b.regard === 'bouton' && porte) porte.bouton(b.ouvre, b.verrou, regard);
      else if (b.regard === 'voyant' && porte) regard.copy(porte.voyant);
      else if (b.bloc && (b.phase === 'sort' || b.phase === 'entre')) devant(regard); // il regarde où il marche
      else if (e.etape === 4 && t >= PO.s1 && t < PO.e2) axe(bout - 0.6, regard); // le treuil : bout des tiges, overshot
      else if (b.bloc === S_EM) emerillon(regard); // avant le signe : son travail
      else tete(regard); // la foreuse, de l'extérieur
      if (b.bloc === E_EM && t > PO.em - 0.5) mainsEm(t - PO.em + 1.5); // il arrive devant l'émerillon
    } else if (t < PO.s1) { // dévisse l'émerillon, le lâche quand il part (puis il est posé au plancher)
      emerillon(regard);
      mainsEm(t - PO.em + 1.5);
    } else if (t < RC.decr) { // décroche le overshot (il vient d'entrer derrière la tête)
      poids[0] = poids[1] = lisse((t - PO.tube) / 0.9); // les mains montent sans se presser
      const kf = lisse((t - RC.saisit + 0.55) / 0.55); // elles se referment pendant la dernière demi-seconde
      // gauche : tête du tube, sous la bouche du overshot ; elle repousse le tube de DEGAGE (la lance sort de la
      // bouche) et le garde en main jusqu'au tirage
      mains[0] = serrer(0, axe(bout - TIR[0] + DEGAGE * lisse((t - RC.man) / (RC.deg - RC.man)), mainsA[0]), _aAxe, 0.17 - 0.095 * kf);
      serre[0] = kf;
      if (t < RC.deg) { // droite : sur le manchon de libération, qu'elle pousse vers le tube (les cliquets s'ouvrent)
        mains[1] = serrer(1, axe(X_SORTI - 0.07 + COURSE_MAN * lisse((t - RC.man0) / (RC.man - RC.man0)), mainsA[1]), _aAxe, 0.17 - 0.095 * kf);
        serre[1] = kf;
        axe(X_SORTI, regard);
      } else { // droite : soulève le overshot, le pousse de l'autre côté des tiges, le lâche, revient au-dessus du tube
        // (après l'avoir lâché, elle repart de l'endroit où elle l'a lâché, à deg + 1,1 s)
        const tl = Math.min(t, RC.deg + 1.1), el = overshot.matrix.elements;
        poseOvCote(_am, { kA: Math.min(1, (tl - RC.deg) / OV_COTE.duree), kS: 0, tau: 0 }, _oc.t, _aR, false);
        _aOv.set(1, 0, 0).applyQuaternion(_oc.qr).applyMatrix4(_am).sub(_aq.set(0, 0, 0).applyMatrix4(_am)).normalize();
        const kl = lisse((t - RC.deg - 0.8) / 0.3), kr = lisse((t - RC.deg - 1.0) / (RC.decr - RC.deg - 1.0));
        axe(bout - TIR[1] + DEGAGE, _aq);
        _aR.lerp(_aq, kr);
        _aOv.lerp(_aAxe, kr).normalize();
        mains[1] = serrer(1, mainsA[1].copy(_aR), _aOv, 0.075 + 0.095 * kl);
        serre[1] = 1 - kl;
        if (kr < 0.5) regard.set(el[12], el[13], el[14]); else axe(bout - 0.6, regard);
      }
    } else if (t < RC.main) { // tire le tube à la main : une main tire pendant que l'autre revient
      const tau = Math.max(0, Math.min(1, (t - RC.decr) / (RC.main - RC.decr))) * N_TIR;
      const j = Math.min(N_TIR - 1, Math.floor(tau)), ph = lisse(tau - j);
      const coup = (X_SORTI + TUBE_L + DEGAGE - (bout - X_TETE)) / N_TIR;
      for (let i = 0; i < 2; i++) {
        let x = bout - TIR[i] + DEGAGE, recul = 0.075;
        // la main prête (ouverte, à 0,17 m) se referme sur le tube avant de tirer : la gauche juste avant le
        // décrochage, la droite pendant le premier coup
        if (j % 2 === i) x -= ph * coup; // tient le tube et le tire (la gauche s'est refermée avant le décrochage)
        else if (j === 0) recul = 0.17 - 0.095 * lisse((tau - 0.1) / 0.85); // attend son tour en se refermant
        else { x -= coup * (1 - ph); recul += 0.1 * Math.sin(Math.PI * ph); } // revient, à côté du tube
        mains[i] = serrer(i, axe(x, mainsA[i]), _aAxe, recul);
        serre[i] = 1 - Math.max(0, Math.min(1, (recul - 0.075) / 0.06)); // ouverte en revenant
      }
      axe(bout - 0.65, regard);
    } else if (t < RC.bas) { // au mât (sortieMat) : les mains glissent sur le tube devant sa poitrine pendant que le bas
      // descend au plancher et qu'il le redresse, puis vont à la hanche pendant qu'il le couche vers la porte
      const sm = sMat(t);
      mainsMat(tubePlein, sm, 1);
      if (sm < 0.25) { // reprend les mains du tirage
        const a = lisse(sm / 0.25), coup = (X_SORTI + TUBE_L + DEGAGE - (bout - X_TETE)) / N_TIR;
        for (let i = 0; i < 2; i++) mains[i].lerpVectors(prise(axe(bout - TIR[i] + DEGAGE - (i ? coup : 0), _ac)), mains[i], a);
      }
      regardMat(tubePlein, sm);
    } else if (t < RC.arr) { // tube plein : de l'épaule droite à la hanche droite ; la main droite le tient à côté de
      // la cuisse, la gauche plus loin devant, en travers du ventre (elle vient aider quand il quitte l'épaule)
      const w = ep?.w ?? 0;
      tenir(tubePlein, 1, mix(0.02, 0.22, w), mix(-0.5, 0.03, w), 0);
      tenir(tubePlein, 0, mix(0.35, 0.45, w), mix(-0.45, 0.03, w), mix(0.45, 0.25, w));
      poids[0] = lisse((1 - w) / 0.6);
      devant(regard).lerp(pres(tubePlein, poitrine, _aR), lisse((t - RC.arr + 1.2) / 1.2)); // la table, en arrivant
    } else if (t < RC.ligne) { // face à la table : les mains passent de la hanche au tube, de part et d'autre du milieu
      const k = lisse((t - RC.arr) / (RC.ligne - RC.arr));
      for (let i = 0; i < 2; i++) {
        surTube(tubePlein, i, i ? 0.02 : 0.35, i ? -0.5 : -0.45, i ? 0 : 0.45, _ac);
        mains[i] = serrer(i, mainsA[i].copy(_ac).lerp(surLance(tubePlein, D_PRISE[i], _aR), k), axeTube(tubePlein, _ah2));
      }
      pres(tubePlein, poitrine, regard);
    } else if (t < RC.pose) { // la tête sur la caisse, il couche le haut dans la bracket : ses mains glissent vers la
      // tête à mesure que le tube se dresse (jamais plus haut que l'épaule)
      const kb = kBracket(t);
      vidage.poseTable(kb, _ac, _qB, _hB);
      for (let i = 0; i < 2; i++) mains[i] = serrer(i, mainsA[i].copy(_hB[i]), axeTube(tubePlein, _ah2));
      if (kb < vidage.K_PLAT + 0.45) regard.copy(_hB[0]).addScaledVector(axeTube(tubePlein, _aR), -0.8); // la lance qui glisse
      else regard.set(-4.775, 2.04, -2.2); // le creux de la bracket
    } else if (t < RC.prise) { // lâche le tube plein dans la bracket, va prendre le tube vide couché au bord de la caisse
      const wl = 1 - lisse((t - RC.pose) / 0.5), wp = lisse((t - RC.prise + 0.8) / 0.8);
      if (wl > 0.001 || wp > 0.001) {
        const tb = wl > 0.001 ? tubePlein : tubeVide;
        vidage.poseTable(wl > 0.001 ? 1 : 0, _ac, _qB, _hB);
        for (let i = 0; i < 2; i++) { mains[i] = serrer(i, mainsA[i].copy(_hB[i]), axeTube(tb, _ah2)); poids[i] = Math.max(wl, wp); }
      }
      pres(tubeVide, poitrine, regard);
    } else if (t < RC.dep) { // soulève le tube vide et se tourne vers la porte : le tube passe à sa hanche gauche (la
      // main gauche à côté de la cuisse, la droite plus loin devant)
      const k = lisse((t - RC.prise) / (RC.dep - RC.prise));
      for (let i = 0; i < 2; i++) {
        surTube(tubeVide, i, i ? 0.35 : 0.02, i ? -0.45 : -0.5, i ? 0.45 : 0, _ac);
        mains[i] = serrer(i, mainsA[i].copy(surLance(tubeVide, D_PRISE[i], _aR)).lerp(_ac, lisse((k - 0.3) / 0.7)), axeTube(tubeVide, _ah2));
      }
      pres(tubeVide, poitrine, regard).lerp(devant(_aR), lisse((k - 0.5) / 0.5));
    } else if (t < RC.vide) { // tube vide à la hanche gauche ; il monte sur l'épaule gauche en arrivant au mât
      const w = ep?.w ?? 0;
      tenir(tubeVide, 0, mix(0.02, 0.22, w), mix(-0.5, 0.03, w), 0);
      tenir(tubeVide, 1, mix(0.35, 0.45, w), mix(-0.45, 0.03, w), mix(0.45, 0.25, w));
      poids[1] = Math.max(lisse((1 - w) / 0.6), lisse((t - RC.vide + 0.5) / 1.7));
      devant(regard);
    } else if (t < RC.axe) { // au mât, tube vide (sortieMat, à rebours) : les mains quittent la hanche, glissent sur le
      // tube qu'il redresse et appuie sur le diabolo, puis prennent son bas pour le monter dans l'axe
      const sm = sMat(t);
      mainsMat(tubeVide, sm, 0);
      if (sm < 0.3) { // mains du glissement dans les tiges (comme à RC.axe)
        const a = 1 - lisse(sm / 0.3);
        for (let i = 0; i < 2; i++) mains[i].lerp(prise(axe(bout - (i ? 0.8 : 0.5), _ac)), a);
      }
      regardMat(tubeVide, sm);
    } else if (t < RC.enfile + 0.2) { // le tube vide glisse dans les tiges : les mains le guident, puis le lâchent
      const xa = glisse(t, bout);
      for (let i = 0; i < 2; i++) {
        // la main suit le tube jusqu'à 0,42 m du bout des tiges (avant la tête), le laisse glisser dans le gant, puis
        // le lâche en 0,45 s ; tl : instant où elle arrive à cette limite (inverse de glisse)
        const dm = i ? 0.35 : 0.05, xm = xa - dm;
        const tl = RC.axe + (RC.enfile - RC.axe) * Math.sqrt((X_TETE - 0.42 + dm) / (X_TETE + TUBE_L));
        mains[i] = serrer(i, axe(Math.min(xm, bout - 0.42), mainsA[i]), _aAxe);
        poids[i] = 1 - lisse((t - tl - 0.2) / 1.0); // la main revient le long du corps sans se presser
        serre[i] = 0.6; // le tube glisse dans le gant
      }
      axe(bout - 0.6, regard);
    } else tete(regard); // surveille la tête qui recule, la tige neuve, l'émerillon
    // il plie les genoux, dos presque droit, quand le bout du tube quitte le plancher ou s'y pose
    const bs = baisseAide(t);
    poseAide.plie = PLIE * bs; poseAide.penchePlus = PENCHE * bs;
    poseAide.cap = _ta.cap;
    poseAide.bob = pasAide.bob;
    poseAide.regard = regard;
  }

  // ---------------------------------------------------------------- foreur à la console (personnage.js)
  // Le foreur (driller ; avatar détaillé T1), se tient devant la console, de l'autre côté de la clôture : main gauche
  // sur la manette du haut, main droite sur le panneau du bas, qui va au bouton de réglage qu'il tourne. Il regarde
  // les manomètres et, de temps en temps, la tête de la foreuse ; pendant la récupération au câble, le mât (overshot,
  // treuil), puis l'aide-foreur qui porte les tubes.
  // Avant une fonction hydraulique, si l'aide-foreur est encore dans l'enceinte (enceinte.js), le foreur lâche la
  // manette, lève la main gauche vers lui pour attirer son attention, puis lui montre la porte, deux fois, en disant :
  // « Sors de l'enceinte et ferme la porte. » Il garde le bras tendu vers la porte jusqu'à ce que l'aide-foreur parte,
  // le suit des yeux, regarde le voyant de la porte passer au vert ; alors seulement il actionne la fonction.
  const foreur = creerPersonnage({ nom: 'foreur', lampe: qualite.niveau === 'haute', mobile: qualite.niveau === 'basse', compiler });
  vivant.add(foreur.objet);
  const POSTE_F = new THREE.Vector3(-4.38, 0, 1.62), CAP_F = Math.PI / 2; // face à la console (vers +x)
  const MANETTE = new THREE.Vector3(-3.81, 1.66, 1.45); // poignet derrière la boule de la manette du haut de la console
  const MANOS = new THREE.Vector3(-3.78, 1.4, 1.7); // les cinq manomètres
  const DEVANT_BOUTON = new THREE.Vector3(-0.08, 0.03, 0); // poignet devant le bouton (le gant le prend)
  const pasF = { pieds: [new THREE.Vector3(), new THREE.Vector3()], bob: 0, phase: 0, ampleur: 0 };
  allure(POSTE_F, CAP_F, 0, 0, () => SOL_PL, pasF);
  const mainF = new THREE.Vector3(), cibleF = new THREE.Vector3(), regardF = new THREE.Vector3(), visF = new THREE.Vector3();
  let foreurPose = false;
  const BOULE = new THREE.Vector3(-3.70, 1.70, 1.45); // boule de la manette, que la main gauche entoure
  const prisesF = [{ point: BOULE.clone(), axe: new THREE.Vector3(0, 1, 0) }, { point: new THREE.Vector3(), axe: new THREE.Vector3(0, 1, 0) }];
  const mainG = MANETTE.clone(), serreF = [1, 1];
  const poseF = { pieds: pasF.pieds, cap: CAP_F, bob: 0, mains: [mainG, mainF], poids: [1, 1], prises: prisesF, serre: serreF, regard: regardF, balance: null, souffle: 0, penche: 0.16 };
  // Signe : épaule gauche du foreur (environ), milieu de l'ouverture de la porte, fin du signe (l'aide-foreur part)
  const EPAULE_F = new THREE.Vector3(-4.38, 1.6, 1.44);
  const OUVERTURE = new THREE.Vector3(-3.0, 1.3, -0.36);
  const FIN_SIGNE = S_MARCHE.signe[1];
  const _fA = new THREE.Vector3(), _fB = new THREE.Vector3(), _fd = new THREE.Vector3(), _fp = new THREE.Vector3(), _bF = enc.etat();
  /** Main gauche du foreur qui fait signe à l'aide-foreur, u s après le début du signe : renvoie la part du geste
   *  (0 : main sur la manette, 1 : geste) et écrit le poignet visé dans mainG. */
  function geste(u) {
    // (la main quitte la manette en 0,7 s et y revient en 0,9 s : un geste franc, sans saut d'une image à l'autre)
    const k = Math.min(lisse(u / 0.7), 1 - lisse((u - FIN_SIGNE) / 0.9)); // (fini à FIN_SIGNE + 0,9 s, fin du signe)
    // A : main levée vers l'aide-foreur, au-dessus de la console ; B : bras tendu vers la porte
    _fd.subVectors(aide.articulations.tete, EPAULE_F).setY(0).normalize();
    _fA.copy(EPAULE_F).addScaledVector(_fd, 0.3).setY(EPAULE_F.y + 0.42);
    _fA.addScaledVector(_fp.set(-_fd.z, 0, _fd.x), 0.05 * Math.sin(2 * Math.PI * 2.5 * u) * lisse((u - 0.4) / 0.15) * (1 - lisse((u - 0.85) / 0.15))); // petit signe de la main
    _fd.subVectors(OUVERTURE, EPAULE_F).setY(0).normalize();
    _fB.copy(EPAULE_F).addScaledVector(_fd, 0.56).setY(EPAULE_F.y + 0.02);
    // vers la porte, un peu en arrière, de nouveau vers la porte (deux fois)
    const w = lisse((u - 0.85) / 0.7) - 0.45 * lisse((u - 1.6) / 0.35) + 0.45 * lisse((u - 2.0) / 0.35);
    _fp.lerpVectors(_fA, _fB, w);
    mainG.lerpVectors(MANETTE, _fp, k);
    // main ouverte, à plat, dans le prolongement du bras (le doigt de la prise suit la main)
    _fd.subVectors(_fp, EPAULE_F).normalize();
    prisesF[0].point.lerpVectors(BOULE, _fp.addScaledVector(_fd, 0.09), k);
    serreF[0] = 1 - 0.85 * k;
    return k;
  }
  /** Pose du foreur ; dt : temps depuis l'image précédente (la main et le regard le suivent en douceur). */
  function poserForeur(temps, dt) {
    // main droite : sur le bouton qu'il tourne (jusqu'à 0,8 s après), sinon au repos près du bouton du couple
    const b = consoleV?.dernierBouton();
    const pos = b && b.age < 0.8 ? b.position : consoleV?.positionBouton('couple');
    if (pos) cibleF.copy(pos).add(DEVANT_BOUTON); else cibleF.set(-3.92, 1.25, 1.81);
    // regard : manomètres, tête de la foreuse un quart du temps ; mât pendant le câble ; aide-foreur ensuite
    const coup = Math.sin(temps * 0.7) > 0.75; // un coup d'œil d'environ 2 s toutes les 9 s
    const tete = (out) => bTete.getCenter(out).applyMatrix4(groupes.get('Tete').matrix).applyMatrix4(machine.matrix);
    // signe à l'aide-foreur, encore dans l'enceinte ; il le suit des yeux quand il sort, entre ou y travaille
    const bF = enceinteA(e.etape, e.t, _bF);
    const u = bF.signe;
    if (u !== null) geste(u);
    else { mainG.copy(MANETTE); prisesF[0].point.copy(BOULE); serreF[0] = 1; }
    if (u !== null && u < FIN_SIGNE + 0.3) { if (u > 1.05 && u < 2.0) visF.copy(OUVERTURE); else visF.copy(aide.articulations.tete); }
    else if (bF.bloc) {
      const v = bF.phase === 'verrou' || bF.phase === 'vert' || bF.phase === 'deverrouille' || bF.phase === 'rouge';
      if (v && porte) visF.copy(porte.voyant); else visF.copy(aide.articulations.tete);
    } else if (bF.dedans) { if (coup) visF.copy(MANOS); else visF.copy(aide.articulations.tete); }
    else if (e.etape === 4 && e.t > RC.ov0 && e.t < RC.decr) { if (coup) visF.copy(MANOS); else tete(visF); }
    else if (coup || (e.etape === 4 && tA(e.t) > 5 && tA(e.t) < 22.5)) tete(visF);
    else visF.copy(MANOS);
    // l'aide-foreur derrière lui (à la table à carottes) : il ne se retourne pas, il regarde ses manomètres (le point
    // regardé, lissé, ne passe pas à travers sa tête d'avant en arrière)
    if (visF.x < POSTE_F.x + 0.3) visF.copy(MANOS);
    const k = foreurPose && dt < 0.2 ? 1 - Math.exp(-dt * 5) : 1;
    mainF.lerp(cibleF, k);
    prisesF[1].point.subVectors(mainF, DEVANT_BOUTON); // le bouton sous la main
    regardF.lerp(visF, foreurPose && dt < 0.2 ? 1 - Math.exp(-dt * 3) : 1);
    foreurPose = true;
    poseF.souffle = temps;
    poseF.bob = -0.006 * (1 + Math.sin(temps * 0.45)); // le poids passe d'une jambe à l'autre
    foreur.poser(poseF);
  }

  // Pressions lues aux manomètres (psi) et réglages de la console, selon l'étape : valeurs non validées (ordres de
  // grandeur sans référence) ; les échelles sont celles des cadrans de la console.
  let tPrec = null, avPrec = S;
  function etatConsole(temps, dt) {
    const fore = e.etape === 1 || e.etape === 3, k = e.rpm / TR_MIN;
    const bruit = (f, ph) => Math.sin(temps * f + ph) * 0.6 + Math.sin(temps * f * 2.7 + ph * 3) * 0.4;
    const vAv = dt > 0 ? Math.abs(e.avance - avPrec) / dt : 0; // tête qui se déplace en manœuvre (m/s)
    avPrec = e.avance;
    const rapide = !fore && vAv > 0.02;
    const T = e.etape === 4 ? tA(e.t) : e.t, vissage = e.etape === 4 && T > 16.5 && T < 19;
    const rot = fore ? 1350 + 160 * k + 70 * bruit(3.1, 0) : e.etape === 0 ? 250 + 1300 * k * (1 - k) * 2 + 500 * k : vissage ? 950 : 120 + 300 * k;
    const avance = fore ? 190 + 12 * bruit(1.7, 1) : rapide ? 330 : 40;
    const retenue = fore ? Math.min(1800, 300 + 60 * e.tiges) + 40 * bruit(0.9, 2) : e.serre ? 60 : 150;
    // eau : monte quand le tube intérieur est plein (fin de passe), comme le cadran de la coupe du trou
    const passe = Math.max(0, Math.min(1, e.profondeur / ROD_L - (e.tiges - 1)));
    // le tube vide poussé par l'eau se pose sur la bague d'appui et se verrouille : la pression monte d'un coup
    const pose = e.etape === 4 ? Math.sin(Math.PI * Math.max(0, Math.min(1, (e.t - POMPE[1] + 0.3) / 1.6))) : 0;
    const eau = PSI_EAU * e.eau + (e.eau > 0.1 ? 30 * bruit(5.3, 3) : 0) + (fore ? PSI_PLEIN * lisse((passe - 0.96) / 0.04) : 0) + PSI_PLEIN * 0.6 * pose;
    // sélecteur du gros manomètre : rotation en forage, avance pendant les manœuvres de la tête
    const choix = rapide ? 1 : 0;
    const gros = 300 + (choix ? avance * 6 : rot);
    return {
      psi: [gros, retenue, eau, avance, rot],
      boutons: {
        manometre: choix ? Math.PI / 4 : 0,
        couple: e.etape === 0 && T < T_MARCHE ? 0 : 0.6, // tourné quand il démarre la rotation (voyant vert)
        avanceLente: fore ? 0.8 : 0,
        avanceRapide: rapide ? 0.7 : 0,
        vissage: e.etape === 4 && T > 15 && T < 20 ? 0.9 : 0,
      },
    };
  }

  progres(1, 'Prête');

  // ---------------------------------------------------------------- cycle

  const ETAPES = [
    { titre: 'Mise en marche', texte: 'Groupe hydraulique en marche : la broche monte à 900 tr/min, l\'eau de forage passe par l\'émerillon et la tige jusqu\'à la couronne diamantée.' },
    { titre: 'Forage : 1re course', texte: 'Le mandrin Boyles serre la tige ; la tête avance sur la poutre (course de 1 808 mm). L\'eau ressort au collet, chargée de boue de roc.' },
    { titre: 'Reprise de course', texte: 'Rotation arrêtée. Le serre-tiges se ferme sur la tige, le mandrin s\'ouvre et la tête recule le long de la tige.' },
    { titre: 'Forage : 2e course', texte: 'Mandrin refermé, serre-tiges ouvert : la tête avance de 1 240 mm, jusqu\'au bout de la tige.' },
    { titre: 'Carotte et ajout de tige', texte: 'Eau coupée, émerillon (water swivel) posé au plancher. Le overshot descend au bout du câble (wireline), accroche le tube intérieur (inner tube) plein et le treuil (winch) le remonte ; il part à la table à carottes et un tube vide est enfilé. La tête recule, la nouvelle tige est enfilée par l\'arrière de la broche (spindle) et vissée, puis l\'émerillon sur son bout : c\'est la « rod swivel », la tige qui fore les 3 m suivants. L\'eau pousse le tube vide au fond.' },
  ];

  const e = {
    etape: 0, t: 0, // étape et temps passé dans l'étape (s)
    avance: S, tige: -ROD_L, rotation: 0, angleTige: 0, rpm: 0,
    neuve: null, // { x, y, a } : nouvelle tige (repère du mât)
    eau: 0, mandrin: true, serre: false, tiges: 1, profondeur: 0, flaque: 0.01, humid: 0, brume: 0,
    vid: false, tv: 0, kv: 1, vRun: 0, // vidage de la carotte à la table : en cours, temps du vidage, vitesse, tige
  };
  // Trou déjà foré au départ (Réglages, « Profondeur du trou au départ », ou adresse +prof150) : une tige de 10 pi
  // de plus par 3,048 m forés ; la passe commence au fond, la tige du haut vient d'être vissée (150 m : 50 tiges,
  // fond à 149,35 m).
  e.tiges = Math.max(1, Math.round(Math.max(0, profondeur) / ROD_L) + 1);
  e.profondeur = (e.tiges - 1) * ROD_L;
  // Humidité de la galerie (plancher.js humidite) : un trou déjà foré veut dire du forage avant l'arrivée du visiteur,
  // la galerie est déjà un peu mouillée (1/3 à 150 m, la profondeur de départ par défaut, plafonnée à 0,35) ; elle se
  // mouille ensuite pendant le forage (valeurs d'aspect, non validées).
  e.humid = Math.min(0.35, e.profondeur / 450);
  // Durées des manœuvres (s, temps réel). Mise en marche : l'aide-foreur sort de l'enceinte (signe du foreur, porte
  // fermée et verrouillée), puis la rotation et l'eau démarrent (T_MARCHE : voyant vert + 0,6 s, valeur non validée).
  const T_MARCHE = S_MARCHE.duree + 0.6;
  const D = { marche: T_MARCHE + 3, arret: 2.5, reprise: 7, ajout: 65 };
  // Étape 5 (temps de l'étape, s). Fin de passe : rotation arrêtée, eau coupée ; l'aide-foreur attend que tout soit
  // arrêté (ARRET, valeur non validée), tire le verrou et entre dévisser l'émerillon (PO.e1 → PO.em) ; le foreur lui
  // fait signe de sortir avant le treuil (PO.s1 : signe, sortie, porte fermée et verrouillée, voyant vert).
  // Récupération de la carotte au câble : mandrin ouvert, overshot amené du diabolo au bout du train de tiges
  // (ov0 → ov1), descendu dans les tiges (→ desc), accroché à la lance (→ acc), remonté au treuil (→ mont) ; le tube
  // sort des tiges et glisse sur le diabolo (→ sort). Treuil arrêté, l'aide-foreur tire le verrou et entre (PO.e2 →
  // PO.tube) ; le overshot est décroché (→ decr), le tube est tiré à la main, une main après l'autre, jusqu'à ce qu'il
  // sorte de la tête (→ main), soulevé du mât et pris sur l'épaule de l'aide-foreur, qui se baisse dessous (→ bas), porté à la table à
  // carottes et posé (→ pose) ; le tube vide est pris (→ prise), rapporté (→ vide), remis dans l'axe (→ axe) et glisse
  // dans les tiges par son poids (→ enfile). Le foreur fait signe à l'aide-foreur de sortir avant de reculer la tête
  // (PO.s2), puis l'ajout de tige reprend, porte fermée et verrouillée (R2).
  const ARRET = 3;
  const PO = { e1: ARRET };
  PO.em = PO.e1 + E_EM.duree; // devant l'émerillon
  PO.s1 = PO.em + 3.2; // émerillon dévissé et posé au plancher : signe du foreur
  const ov0 = PO.s1 + S_EM.duree + 0.9;
  const RC = { mandrin: ov0 - 0.5, ov0, ov1: ov0 + 2, desc: ov0 + 6.5, acc: ov0 + 8, mont: ov0 + 13.5, sort: ov0 + 15.5 };
  PO.e2 = RC.sort + 0.5; // treuil arrêté
  PO.tube = PO.e2 + E_TUBE.duree; // derrière la tête
  // décrochage du overshot (valeurs non validées) : une main sur la tête du tube, l'autre sur le manchon de
  // libération (→ saisit) ; il pousse le manchon vers le tube, les cliquets s'ouvrent (man0 → man) ; il repousse le
  // tube de DEGAGE le long de l'axe, la lance sort de la bouche du overshot (→ deg) ; il écarte le overshot du chemin
  // du tube (→ ecarte) ; la main droite revient sur le tube et le tirage commence (→ decr)
  Object.assign(RC, { saisit: PO.tube + 0.9 });
  Object.assign(RC, { man0: RC.saisit + 0.25, man: RC.saisit + 0.95, deg: RC.saisit + 1.65 });
  Object.assign(RC, { ecarte: RC.deg + 2.0 });
  Object.assign(RC, { decr: RC.ecarte + 0.5 });
  // tube tiré à la main : 14 coups de 0,56 s (le overshot du catalogue, long de 1,26 m, s'arrête plus près du bout des
  // tiges : 3,47 m de tube à tirer)
  Object.assign(RC, { main: RC.decr + 7.8 });
  // sorti seul, comme François le décrit (valeurs non validées) : le bas du tube descend au plancher pendant que le haut
  // glisse sur le diabolo (→ sol), il le redresse sur son bout (→ dresse), bascule le tube et le couche vers la
  // porte, le bout toujours au plancher (→ couche), puis le prend à la hanche (→ bas)
  Object.assign(RC, { sol: RC.main + 3, dresse: RC.main + 4.8, couche: RC.main + 8, bas: RC.main + 9.4 });
  // porté à la hanche jusque devant la table (→ arr), descendu au bord de la caisse (→ ligne), couché dans la bracket
  // (→ pose) ; le tube vide est pris (→ prise), amené à la hanche (→ dep), rapporté (→ vide)
  Object.assign(RC, { arr: RC.bas + 5.6 });
  Object.assign(RC, { ligne: RC.arr + 1.6, pose: RC.arr + 7.1, prise: RC.arr + 8.9, dep: RC.arr + 10.5 });
  // au mât, même chemin à l'envers : bout au plancher (→ vCouche), redressé (→ vDresse), il se tourne vers le tube et
  // l'appuie sur le diabolo (→ vSol), monte le bas dans l'axe (→ axe), l'enfile dans les tiges (→ enfile)
  Object.assign(RC, { vide: RC.dep + 5.6 });
  Object.assign(RC, { vCouche: RC.vide + 1.4, vDresse: RC.vide + 4.6, vSol: RC.vide + 6.4, axe: RC.vide + 9.4 });
  Object.assign(RC, { enfile: RC.axe + 2.4 });
  PO.s2 = RC.enfile + 0.8; // tube vide dans les tiges : signe du foreur
  // Puis l'ajout de tige d'avant (de 5 s à 26 s de l'ancienne étape : tête reculée, tige neuve, émerillon vissé),
  // temps de cette chronologie : tA(T). Elle attend l'aide-foreur devant l'émerillon (de 1,5 s à PO.em), puis
  // l'aide-foreur dehors, porte fermée et verrouillée (de 5 s à R2). Après l'émerillon vissé, l'eau pousse le tube vide
  // jusqu'au fond (POMPE[0] → POMPE[1]), où il se pose et se verrouille (la pression d'eau monte d'un coup).
  const R2 = PO.s2 + S_AJOUT.duree + 0.6; // la tête recule
  const DR = R2 - 5;
  const tA = (T) => (T < 1.5 ? T : T < PO.em ? 1.5 : T < PO.em + 3.5 ? T - (PO.em - 1.5) : T < R2 ? 5 : T - DR);
  const POMPE = [22.5 + DR, 26.5 + DR];
  D.ajout = POMPE[1] + 2.5; // le tube vide est poussé au fond, puis la 1re course reprend

  function avancerCycle(dt, accel) {
    e.t += dt;
    const vitesseForage = (PENETRATION / 60) * accel; // m/s affichés
    let rpmCible = 0, eauCible = 0;
    // interverrouillage : porte ouverte (verrou tiré), aucune fonction hydraulique ne marche
    const hydro = hydrauliquePermise(e.etape, e.t);
    if (e.etape === 0) {
      const marche = hydro && e.t > T_MARCHE; // l'aide-foreur est sorti, porte verrouillée : le foreur démarre
      rpmCible = marche ? TR_MIN : 0; eauCible = marche ? 1 : 0; e.mandrin = true; e.serre = false;
      if (e.t > D.marche) { e.etape = 1; e.t = 0; e.vid = false; } // au départ, le tube sur la table est vide
    } else if (e.etape === 1 || e.etape === 3) {
      rpmCible = hydro ? TR_MIN : 0; eauCible = 1; e.mandrin = true; e.serre = false;
      const d = hydro ? vitesseForage * dt * (e.rpm / TR_MIN) : 0;
      const fin = e.etape === 1 ? 0 : 0;
      const pas = Math.min(d, e.avance - fin);
      e.avance -= pas; e.tige += pas; e.profondeur += pas;
      if (e.avance <= fin + 1e-6) { e.etape = e.etape === 1 ? 2 : 4; e.t = 0; e.depart = { avance: e.avance }; }
    } else if (e.etape === 2) {
      // arrêt, serre-tiges fermé, mandrin ouvert, tête reculée de S2, mandrin refermé
      eauCible = 1;
      const T = e.t;
      e.serre = T > 2;
      e.mandrin = !(T > 2.8 && T < D.reprise - 0.6);
      e.avance = mix(0, S2, lisse((T - 3) / (D.reprise - 4)));
      if (T > D.reprise) { e.etape = 3; e.t = 0; e.serre = false; }
    } else if (e.etape === 4) {
      // récupération au câble (voir RC et poserRecup), puis ajout de tige (chronologie tA)
      const T = tA(e.t);
      eauCible = e.t < 1.5 || e.t > POMPE[0] ? 1 : 0; // eau coupée ; rouverte pour pousser le tube vide au fond
      e.serre = true;
      e.mandrin = e.t < RC.mandrin; // ouvert à la pression d'huile : aide-foreur dehors, porte verrouillée
      // émerillon : dévissé, posé sur le plancher, puis vissé sur le bout de la nouvelle tige (voir emerillonAjout)
      // tête reculée jusqu'au bout de la course pendant que l'émerillon est posé
      e.avance = mix(0, S, lisse((T - 5) / 6));
      // nouvelle tige : descendue derrière la tête, enfilée dans la broche, vissée (4 tours)
      if (T > 10 && T < 22.5) {
        const desc = lisse((T - 10) / 3), enfile = lisse((T - 13) / 3.5), visse = lisse((T - 16.5) / 2.5);
        e.neuve = { x: ROD.x0 - ROD_L - 0.9 * (1 - enfile) - 0.03 * (1 - visse), y: 0.45 * (1 - desc), a: visse * 8 * Math.PI };
      } else e.neuve = null;
      if (T >= 22.5 && e.tiges === Math.round(e.profondeur / ROD_L)) {
        // la nouvelle tige fait partie du train : le train recule d'une tige (même aspect), l'émerillon y est fixé
        e.tiges++; e.tige -= ROD_L;
      }
      // D.ajout (comme POMPE) est en temps de l'étape (e.t), pas en temps de l'ancienne chronologie (T = tA(e.t)) : comparer
      // T ajoutait DR (environ 110 s) d'attente sans rien après le tube verrouillé
      if (e.t > D.ajout) { e.etape = 1; e.t = 0; e.serre = false; e.mandrin = true; e.vid = true; e.tv = 0; e.vRun = e.tiges; }
    }
    // Vidage de la carotte à la table pendant les étapes 1 à 3 : en temps réel, accéléré s'il ne reste pas assez de
    // forage pour le finir (forage accéléré ×120, par exemple)
    if (e.vid && e.etape >= 1 && e.etape <= 3 && e.tv < vidage.DUREE) {
      const v = Math.max(1e-6, vitesseForage);
      const reste = e.etape === 1 ? e.avance / v + D.reprise + S2 / v : e.etape === 2 ? Math.max(0, D.reprise - e.t) + S2 / v : e.avance / v;
      e.kv = Math.max(1, (vidage.DUREE - e.tv + 0.5) / Math.max(0.5, reste));
      e.tv = Math.min(vidage.DUREE, e.tv + dt * e.kv);
    }
    // Rotation : montée et descente amorties (inertie de la broche et du moteur).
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
  // (broche arrêtée, eau coupée).
  const DUREES = [D.marche, 0, D.reprise, 0, D.ajout];
  const copierEtat = (s) => ({ ...s, neuve: s.neuve && { ...s.neuve }, depart: s.depart && { ...s.depart } });
  const cycle = repriseCycle({
    e, avancer: avancerCycle, nombre: ETAPES.length, rapide: 600,
    copier: copierEtat,
    remettre: (x, s) => { Object.assign(x, s); },
    brute: () => (e.etape === 1 ? 1 - e.avance / S : e.etape === 3 ? 1 - e.avance / S2 : e.t / DUREES[e.etape]),
    synthese: { 0: { depuis: 1, faire: (s) => ({ ...s, etape: 0, t: 0, rpm: 0, eau: 0, mandrin: true, serre: false, neuve: null, vid: false, tv: 0 }) } },
  });
  const avancer = cycle.avancer;

  // ---------------------------------------------------------------- pose

  const vibre = new THREE.Matrix4();
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3();

  // Émerillon pendant l'ajout de tige (étape 5) : dévissé du bout de la tige forée, posé à plat sur le plancher à côté
  // de la tête (sa hose se couche au sol), puis remonté et vissé sur le bout arrière de la nouvelle tige, qui devient la
  // « rod swivel » : la tige qui fore les 3 m suivants, avec son bout pivotant où arrive l'eau.
  // Matrices dans le repère de la machine ; « axe(tau) » : émerillon dans l'axe des tiges, reculé de tau le long du mât.
  const bEm0 = new THREE.Box3();
  for (const c of groupes.get('Emerillon')?.children || []) { if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); bEm0.union(c.geometry.boundingBox); }
  const cEm = bEm0.getCenter(new THREE.Vector3()); // centre de l'émerillon au repos
  const rEm = Math.max(0.03, Math.min(bEm0.max.y - bEm0.min.y, bEm0.max.z - bEm0.min.z) / 2);
  const POSE_SOL = new THREE.Vector3(0.75, 0, 2.25); // place libre sur le plancher (monde), côté de la console, entre les boyaux et la paroi
  const _e = { jm: new THREE.Matrix4(), ji: new THREE.Matrix4(), t: new THREE.Matrix4(), m: new THREE.Matrix4(), a: new THREE.Matrix4(), b: new THREE.Matrix4(),
    p0: new THREE.Vector3(), p1: new THREE.Vector3(), w: new THREE.Vector3(), p: new THREE.Vector3(), q0: new THREE.Quaternion(), q1: new THREE.Quaternion(),
    q: new THREE.Quaternion(), s: new THREE.Vector3(), ax: new THREE.Vector3(), h: new THREE.Vector3() };
  function emerillonAxe(J, tau, out) {
    _e.jm.copy(J.get('Mat')); _e.ji.copy(_e.jm).invert();
    return out.copy(_e.jm).multiply(_e.t.makeTranslation(tau, 0, 0)).multiply(_e.ji).multiply(J.get('Emerillon'));
  }
  function emerillonSol(J, out) {
    // à plat : l'axe de l'émerillon (le long du mât basculé) ramené à l'horizontale, centre posé sur le plancher
    const B0 = J.get('Emerillon');
    B0.decompose(_e.p, _e.q, _e.s);
    _e.ax.set(1, 0, 0).applyQuaternion(_e.q);
    _e.h.set(_e.ax.x, 0, _e.ax.z).normalize();
    _e.q1.setFromUnitVectors(_e.ax, _e.h).multiply(_e.q);
    _e.p.copy(POSE_SOL).setY(SOL + rEm).applyMatrix4(_e.m.copy(machine.matrix).invert());
    return out.compose(_e.p, _e.q1, _e.s.set(1, 1, 1)).multiply(_e.t.makeTranslation(-cEm.x, -cEm.y, -cEm.z));
  }
  /** Mélange de deux poses de l'émerillon (centre sur une courbe passant près de w, rotation interpolée). */
  function emerillonEntre(A, B, u, w, out) {
    _e.p0.copy(cEm).applyMatrix4(A); _e.p1.copy(cEm).applyMatrix4(B);
    A.decompose(_e.p, _e.q0, _e.s); B.decompose(_e.p, _e.q1, _e.s);
    const v = 1 - u;
    _e.p.copy(_e.p0).multiplyScalar(v * v).addScaledVector(w, 2 * u * v).addScaledVector(_e.p1, u * u);
    _e.q.slerpQuaternions(_e.q0, _e.q1, u);
    out.compose(_e.p, _e.q, _e.s.set(1, 1, 1));
    return out.multiply(_e.t.makeTranslation(-cEm.x, -cEm.y, -cEm.z));
  }
  function emerillonAjout(J, T, out) {
    if (T < 2.3) return emerillonAxe(J, -0.04 * lisse((T - 1.5) / 0.8), out); // dévissé
    if (T < 18.5) {
      // descendu au plancher : d'abord écarté vers la console (hors de la poutre), puis posé
      emerillonAxe(J, -0.04, _e.a); emerillonSol(J, _e.b);
      _e.p0.copy(cEm).applyMatrix4(_e.a); _e.p1.copy(cEm).applyMatrix4(_e.b);
      _e.w.set(_e.p0.x, _e.p0.y + 0.1, _e.p1.z);
      return emerillonEntre(_e.a, _e.b, lisse((T - 2.3) / 2.2), _e.w, out);
    }
    if (T < 21.5) {
      // remonté du côté de la console, puis amené dans l'axe sur le bout de la nouvelle tige
      emerillonSol(J, _e.a); emerillonAxe(J, -ROD_L - 0.04, _e.b);
      _e.p0.copy(cEm).applyMatrix4(_e.a); _e.p1.copy(cEm).applyMatrix4(_e.b);
      _e.w.set(_e.p1.x + 0.3, _e.p1.y + 0.2, _e.p0.z);
      return emerillonEntre(_e.a, _e.b, lisse((T - 18.5) / 3), _e.w, out);
    }
    return emerillonAxe(J, -ROD_L - 0.04 * (1 - lisse((T - 21.5) / 0.8)), out); // vissé sur la nouvelle tige
  }
  const _mEm = new THREE.Matrix4(), _mEi = new THREE.Matrix4(), _mEl = new THREE.Matrix4();
  let jPose = null; // squelette de la foreuse posé à cette image (l'aide-foreur lâche l'émerillon où il était)

  function poser(temps) {
    const rc = etatRecup(e.t); // récupération au câble : overshot, tube plein, tambour du treuil
    if (tPrec !== null && temps > tPrec) vTreuil = (rc.treuil - treuilPrec) / Math.min(0.1, temps - tPrec);
    // tambour remis d'un coup (changement d'étape, étape reprise au début) : pas de vitesse de câble, pas de son de treuil
    if (e.etape !== etapeTreuil || e.t < tTreuil) vTreuil = 0;
    etapeTreuil = e.etape; tTreuil = e.t;
    treuilPrec = rc.treuil;
    const tE = e.etape === 4 ? tA(e.t) : e.t; // chronologie de l'ajout de tige (émerillon)
    const J = jPose = pose(bones, { ...REST, basculeBas: BASCULE, relevage: RELEVAGE, avance: e.avance, rotation: e.rotation, tige: e.tige, emerillon: 1, treuil: rc.treuil });
    // Petite vibration de la tête et de la table pendant le forage (broche à 900 tr/min, couronne sur le roc).
    const a = (e.etape === 1 || e.etape === 3) ? 0.00035 * (e.rpm / TR_MIN) : 0;
    vibre.makeTranslation(a * Math.sin(temps * 97), a * Math.sin(temps * 131 + 1), a * Math.sin(temps * 113 + 2));
    for (const [k, g] of groupes) {
      const m = J.get(k);
      if (!m) continue;
      g.matrix.copy(m);
      if (k === 'Tete' || k === 'Broche' || k === 'Table' || k === 'PignonMoteur' || k === 'Emerillon' || k === 'Emerillon_Rotor') g.matrix.premultiply(vibre);
      if ((k === 'Emerillon' || k === 'Emerillon_Rotor') && e.etape === 4 && tE > 1.5 && tE < 22.5) {
        // l'émerillon quitte l'axe : sa pose remplace celle du squelette (le rotor garde sa place dans l'émerillon)
        emerillonAjout(J, tE, _mEm);
        if (k === 'Emerillon_Rotor') _mEm.multiply(_mEi.copy(J.get('Emerillon')).invert()).multiply(m);
        g.matrix.copy(_mEm);
      }
      g.matrixWorldNeedsUpdate = true;
    }
    os.forEach((b) => { const m = J.get(b.name); if (m) b.matrix.copy(m); b.matrixWorldNeedsUpdate = true; });
    // Train de tiges : bout arrière à l'émerillon (repère du mât), le reste dans le roc.
    const mat = J.get('Mat');
    _p.set(ROD.x0 + e.tige, ROD.y, 0);
    train.matrix.copy(mat).multiply(_m.makeTranslation(_p.x, _p.y, _p.z)).multiply(new THREE.Matrix4().makeRotationX(e.angleTige));
    train.matrixAutoUpdate = false;
    train.matrixWorldNeedsUpdate = true;
    neuve.visible = !!e.neuve;
    if (e.neuve) {
      neuve.matrix.copy(mat).multiply(_m.makeTranslation(e.neuve.x, ROD.y + e.neuve.y, 0)).multiply(new THREE.Matrix4().makeRotationX(e.neuve.a));
      neuve.matrixAutoUpdate = false;
      neuve.matrixWorldNeedsUpdate = true;
    }
    const dt = tPrec === null ? 0 : Math.min(0.1, Math.max(0, temps - tPrec));
    tPrec = temps;
    const enleve = e.etape === 4 ? lisse((tE - 2.3) / 2.2) : 0; // ajout de tige : boyau soulevé du diabolo avec l'émerillon
    majBoyaux(groupes.get('Tete')?.matrix || J.get('Tete'), _mE.copy(groupes.get('Emerillon')?.matrix || J.get('Emerillon')), mat, dt, enleve);
    consoleV?.maj(dt, etatConsole(temps, dt));
    poserRecup(mat, e.t, rc);
    poserAide(mat, temps, rc);
    porte?.poser(_ta.b.ouvre, _ta.b.verrou); // battant et verrou (aide-foreur qui sort ou entre), voyant
    poserForeur(temps, dt);
    flaque.scale.set(0.15 + e.flaque * 0.75, 0.1 + e.flaque * 0.55, 1);
    decor.humidite(e.humid, e.brume);
    retourEau.poser(e.flaque);
  }

  // ---------------------------------------------------------------- repères des étiquettes (etiquettes.js)
  // Point au repos (repère de la foreuse) porté par le corps du squelette qui le déplace : il suit l'avance, la bascule
  // et l'émerillon mis de côté. Côté −Z : face tournée vers le plancher de l'opérateur. Noms et rôles : livre de pièces
  // FBRA-002 (data.json, procedures.json), squelette rig.js, texte des étapes.
  const boiteCorps = (k) => {
    const b = new THREE.Box3();
    for (const c of groupes.get(k)?.children || []) { if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); b.union(c.geometry.boundingBox); }
    return b;
  };
  const surCorps = (k, p) => groupes.has(k) && ((c) => c.copy(p).applyMatrix4(groupes.get(k).matrix).applyMatrix4(machine.matrixWorld));
  const { headX: HX0, footX: FX, axisY: AY } = MECA;
  const bTete = boiteCorps('Tete'), bEm = boiteCorps('Emerillon'), bTr = boiteCorps('Treuil');
  const REPERES = [
    { id: 'tete', nom: 'Tête de forage', point: surCorps('Tete', bTete.getCenter(new THREE.Vector3()).setZ(bTete.min.z + 0.02)), etapes: [0, 1, 3],
      texte: 'Fait tourner la tige : moteur hydraulique A6VM160, transmission Funk 4 vitesses et chaîne triple entraînent la broche creuse (1 200 tr/min au plus). Elle avance et recule sur la poutre avec sa table.',
      source: 'Tête de forage Boyles UM-012-100UG, livre de pièces p. 2.1 à 2.4' },
    { id: 'mandrin', nom: 'Mandrin', point: surCorps('Tete', new THREE.Vector3(HX0 - 0.31, AY + 0.02, -0.15)), etapes: [1, 2, 3],
      texte: 'À l\'arrière de la tête, il serre la tige et la fait tourner avec la broche. Fermé par ses ressorts, ouvert par la pression d\'huile.',
      source: 'Mandrin Boyles H, livre de pièces p. 2.5 à 2.7' },
    { id: 'serre-tiges', nom: 'Serre-tiges', point: surCorps('Mat', new THREE.Vector3(FX - 0.3985, AY + 0.03, -0.15)), etapes: [2, 3, 4],
      texte: 'Retient la tige pendant que le mandrin s\'ouvre et que la tête recule (reprise de course, ajout de tige). Fermé par ses ressorts, ouvert par la pression d\'huile.',
      source: 'Serre-tiges de pied Boyles 12HH UM-079-100A-12, livre de pièces p. 1.20 à 1.22, sur sa base p. 1.4' },
    { id: 'emerillon', nom: 'Émerillon d\'eau', point: surCorps('Emerillon', bEm.getCenter(new THREE.Vector3()).setZ(bEm.min.z + 0.01)), etapes: [0, 4],
      texte: 'Au bout arrière de la broche : l\'eau de forage y entre et passe par la tige jusqu\'à la couronne diamantée. On le dévisse pour ajouter une tige.',
      source: 'Émerillon d\'eau UM-106-10011-UG, livre de pièces p. 1.16' },
    { id: 'poutre', nom: 'Poutre d\'avance', point: surCorps('Mat', new THREE.Vector3(-0.6, 0.84, -0.277)), etapes: [1, 3],
      texte: 'La table et la tête coulissent dessus, poussées par le vérin d\'avance logé dans la poutre : course de 1 808 mm.',
      source: 'Poutre d\'avance FBRA-002-300BB, p. 1.3 ; vérin d\'avance UM-064-100Z, p. 1.11' },
    { id: 'pied', nom: 'Plaque de pied', point: surCorps('Mat', new THREE.Vector3(FX - 0.03, 1.4, -0.15)),
      texte: 'Au bout avant de la poutre : le vérin de relevage la pousse contre le rocher du front de taille.',
      source: 'Plaque de pied FBRA-002-305BB, p. 1.3 ; vérin de relevage UM-064-300Z, p. 1.9' },
    { id: 'treuil', nom: 'Treuil', point: surCorps('Treuil', bTr.getCenter(new THREE.Vector3()).setY(bTr.max.y - 0.02)),
      texte: 'Treuil de câble de 10 000 pi (3 048 m) sur l\'arrière du traîneau : moteur White, chaîne 80 vers le tambour ; le câble passe par la poulie de la rallonge du mât.',
      source: 'Treuil de câble UM-032-100A (FBRA-002-400HH), livre de pièces section 8 (p. 8.0 à 8.4)' },
    { id: 'tige', nom: 'Tige de forage', point: surCorps('Mat', new THREE.Vector3(HX0 + 0.42, ROD.y, -ROD.r)), etapes: [1, 4],
      texte: 'Tiges de 10 pi vissées en train : la tête les fait tourner et l\'eau passe dedans jusqu\'à la couronne diamantée. Ce n\'est pas une pièce du manuel de la foreuse : elle est ajoutée ici pour montrer le forage.',
      source: 'Taille B (Ø 55,6 mm), hors manuel (comme l\'export animé)' },
    { id: 'overshot', nom: 'Overshot', point: (c) => (recupVu.ov ? c.set(-OV_L / 2, 0, 0).applyMatrix4(overshot.matrixWorld) : false), etapes: [4],
      texte: 'Au bout du câble du treuil : il descend dans les tiges, ses cliquets de levage (lifting dogs) saisissent la lance de la tête du tube intérieur, et le treuil le remonte avec la carotte.',
      source: 'Overshot de sécurité Excore II, taille B (Catalogue équipement 3D, Epiroc, page 17) ; hors manuel de la foreuse, comme la tige' },
    { id: 'tube-interieur', nom: 'Tube intérieur', point: (c) => (recupVu.tube ? c.set(-TUBE_L / 2, 0, 0).applyMatrix4(recupVu.tube.matrixWorld) : false), etapes: [4],
      texte: 'Tube de 10 pi qui reçoit la carotte pendant la passe ; il ne tourne pas (roulements de sa tête). Plein, il est remonté au câble et vidé à la table à carottes ; un tube vide prend sa place au fond du trou.',
      source: 'Tube intérieur et tête Excore B (head assembly), taille B (Catalogue équipement 3D, Epiroc, pages 9 et 10) ; hors manuel de la foreuse, comme la tige' },
    { id: 'porte', nom: 'Porte de l\'enceinte', point: (c) => (porte ? c.copy(porte.voyant).setY(porte.voyant.y + 0.12) : false), etapes: [0, 4],
      texte: 'Porte de la clôture de la foreuse. Fermée, son verrou entre dans le boîtier d\'interverrouillage : voyant vert, les fonctions hydrauliques sont permises. Verrou tiré ou porte ouverte : voyant rouge, aucune ne marche. Quand une fonction hydraulique marche, personne dans l\'enceinte, sauf le travailleur qui actionne le dead man (sur la paroi, à plus de 1,5 m de la foreuse).',
      source: 'Porte 1801020 (Machines Roger International) ; barrure à verrou 2210300 (Fortress Interlocks) ; consigne de la place de forage' },
    // dead man : boîtier jaune suspendu au treillis de la paroi (décor), pas une pièce de la foreuse
    repereDeadMan(decor.groupe, [0, 4]),
    { id: 'console', nom: 'Manomètres de la console', point: (c) => c.set(-3.80, 1.47, 1.72),
      texte: 'Gros cadran : pression choisie au sélecteur PRESSURE GAUGE (rotation en forage, avance pendant les manœuvres). Petits cadrans : retenue (HOLD BACK), pompe à eau, pompe d\'avance, pompe de rotation. Les aiguilles suivent chaque étape ; les boutons de réglage tournent quand l\'opérateur change un réglage.',
      source: 'Console de la place de travail (Visite Plancher MRI) ; pressions : valeurs non validées (pas de référence, pas au manuel)' },
  ].filter((r) => r.point);

  // Coupe du trou : avancement k de la fin de passe et de la remontée (coupe.js), calé sur la scène.
  const K_COUPE = [[0, 0], [RC.ov0, 0.1], [RC.ov1, 0.12], [RC.desc, 0.34], [RC.acc, 0.42], [RC.mont, 0.66], [POMPE[0], 0.68], [POMPE[1], 0.86], [D.ajout, 1]];
  function kCoupe(T) {
    for (let i = 1; i < K_COUPE.length; i++) {
      const [t1, k1] = K_COUPE[i], [t0, k0] = K_COUPE[i - 1];
      if (T <= t1) return k0 + ((k1 - k0) * (T - t0)) / (t1 - t0);
    }
    return 1;
  }
  // Ligne « en ce moment » de l'étape 5 : [fin (s), texte] ; les sorties et entrées de l'aide-foreur ont leurs lignes
  // (TXT_PORTE, selon ce qu'il fait à la porte).
  const PHASES = [
    [1.5, 'Fin de passe (end of run) : rotation arrêtée, la carotte (core) casse au fond.'],
    [PO.e1, 'Eau coupée. L\'aide-foreur (helper) attend que tout soit arrêté avant d\'ouvrir la porte.'],
    [PO.em, null],
    [PO.s1, 'Il dévisse l\'émerillon (water swivel) ; on le pose au plancher.'],
    [RC.ov0, null],
    [RC.desc, 'Mandrin (chuck) ouvert. Le overshot descend dans les tiges (rods) au bout du câble (wireline) : le tambour du treuil (winch drum) déroule.'],
    [RC.acc, 'Le overshot accroche la lance (spearhead) de la tête du tube intérieur (inner tube).'],
    [RC.mont, 'Le treuil (winch) remonte le tube intérieur plein.'],
    [RC.sort, 'La tête du tube intérieur (head assembly) sort des tiges et glisse sur le diabolo (roller) ; le overshot bute au diabolo.'],
    [PO.e2, 'Treuil arrêté : le tube intérieur plein est sur le diabolo.'],
    [PO.tube, null],
    [RC.deg, 'Il pousse le manchon de libération (release sleeve) : les cliquets (lifting dogs) lâchent la lance (spearhead).'],
    [RC.decr + 0.4, 'Il écarte le overshot : il pend au câble (wireline), côté foreuse.'],
    [RC.main, 'L\'aide-foreur (helper) tire le tube à la main, une main après l\'autre, jusqu\'à ce qu\'il sorte de la tête.'],
    [RC.sol, 'Le bas du tube (arrache-carotte, core lifter) descend au plancher ; le haut glisse sur le diabolo (roller).'],
    [RC.dresse, 'Il redresse le tube sur son bout, sans le soulever.'],
    [RC.couche, 'Il bascule le tube vers la porte et le couche en avançant le long du tube, le bout toujours au plancher.'],
    [RC.bas, 'Il le prend à la hanche, genoux pliés, dos droit : jamais au-dessus de la tête.'],
    [RC.arr, 'Il porte le tube plein à la hanche jusqu\'à la table à carottes (core table), par la porte de la clôture.'],
    [RC.pose, 'Il pose la tête (backend) sur la caisse et couche le haut du tube dans la bracket du coffre.'],
    [RC.dep, 'Il prend le tube vide, couché au bord de la caisse.'],
    [RC.vide, 'Il rapporte le tube vide à la hanche.'],
    [RC.vDresse, 'Au mât, il pose le bout du tube vide au plancher et le redresse.'],
    [RC.axe, 'Il l\'appuie sur le diabolo (roller) et monte le bas dans l\'axe.'],
    [PO.s2, 'Il remet le tube vide dans l\'axe : le tube glisse dans les tiges par son poids (trou descendant).'],
    [R2, null],
    [11 + DR, 'Mandrin (chuck) ouvert, la tête recule au bout de sa course (stroke).'],
    [16.5 + DR, 'La nouvelle tige (rod) est enfilée par l\'arrière de la broche creuse (hollow spindle).'],
    [19 + DR, 'Elle est vissée sur le train de tiges (rod string).'],
    [POMPE[0], 'L\'émerillon (water swivel) est vissé sur son bout : c\'est la « rod swivel ».'],
    [POMPE[1], 'Eau ouverte : elle pousse le tube vide jusqu\'au fond (pumping in).'],
    [D.ajout + 1, 'Le tube se pose et se verrouille (latches) : la pression d\'eau monte d\'un coup.'],
  ];
  // Porte et enceinte (enceinte.js) : phase de l'aide-foreur → ligne « en ce moment »
  const TXT_PORTE = {
    signe: 'L\'aide-foreur est encore dans l\'enceinte : le foreur (driller) lui fait signe d\'en sortir et de fermer la porte.',
    sort: 'L\'aide-foreur sort de l\'enceinte par la porte de la clôture.',
    ferme: 'Il ferme la porte et pousse le verrou dans le boîtier d\'interverrouillage (interlock).',
    verrou: 'Il ferme la porte et pousse le verrou dans le boîtier d\'interverrouillage (interlock).',
    vert: 'Voyant vert : porte fermée et verrouillée, personne dans l\'enceinte.',
    dehors: 'Voyant vert : porte fermée et verrouillée, personne dans l\'enceinte.',
    deverrouille: 'Tout est arrêté : l\'aide-foreur tire le verrou de la porte (voyant rouge) et l\'ouvre.',
    rouge: 'Tout est arrêté : l\'aide-foreur tire le verrou de la porte (voyant rouge) et l\'ouvre.',
    ouvre: 'Tout est arrêté : l\'aide-foreur tire le verrou de la porte (voyant rouge) et l\'ouvre.',
  };
  const ENTRE = { e1: 'Il entre dans l\'enceinte pour dévisser l\'émerillon (water swivel).', e2: 'Il entre dans l\'enceinte pour décrocher le overshot et sortir le tube plein.' };
  const PHRASE = 'Sors de l\'enceinte et ferme la porte.';
  const _bP = enc.etat();
  const _bS = enc.etat(), sonPorte = { ouvre: 1, verrou: 1, point: porte?.voyant ?? null }; // son()
  /** Ligne « en ce moment » de l'étape 1 (mise en marche) et de l'étape 5. */
  function phaseEnCours() {
    const T = e.t;
    if (e.etape === 0) {
      if (T >= T_MARCHE) return 'Le foreur démarre : la broche (spindle) monte à 900 tr/min, l\'eau de forage passe.';
      return TXT_PORTE[enceinteA(0, T, _bP).phase] ?? null;
    }
    if (vidEnCours() && e.tv < vidage.DUREE) return vidage.phase(e.tv);
    if (e.etape !== 4) return null;
    const i = PHASES.findIndex(([t]) => T < t);
    if (i < 0) return null;
    if (PHASES[i][1]) return PHASES[i][1];
    const b = enceinteA(4, T, _bP);
    if (b.phase === 'entre') return T < PO.s1 ? ENTRE.e1 : ENTRE.e2;
    if (b.phase === 'dehors' || b.phase === 'vert') {
      if (T < PO.e2 && T >= PO.s1) return 'Voyant vert : porte fermée et verrouillée, personne dans l\'enceinte. Le treuil (winch) peut tourner.';
      if (T >= PO.s2) return 'Voyant vert : porte fermée et verrouillée, personne dans l\'enceinte. La tête peut reculer.';
    }
    return TXT_PORTE[b.phase] ?? null;
  }
  /** Porte de l'enceinte et interverrouillage (lignes des mesures). */
  function etatEnceinte() {
    const b = enceinteA(e.etape, e.t, _bP);
    const ok = porte ? porte.verrouillee(b.ouvre, b.verrou) : b.ouvre < 0.005 && b.verrou < 0.35;
    const p = ok ? 'verrouillée' : b.ouvre > 0.995 ? 'ouverte' : b.ouvre > 0.005 ? 'en mouvement' : 'fermée';
    const v = ok ? 'vert' : 'rouge'; // couleur du voyant de la barrure
    return [['Porte de l\'enceinte', p, false, v], ['Hydraulique', ok ? 'permise' : 'bloquée', false, v]];
  }
  /** Consigne de sécurité en cours (bandeau de l'écran), ou null. */
  const C_VERT = 'Voyant vert : porte fermée et verrouillée, tout le monde est dehors. Le foreur peut actionner la fonction.';
  const C_ROUGE = 'Porte ouverte, voyant rouge : aucune fonction hydraulique ne marche (rotation, avance, treuil, mandrin, tête).';
  const CONSIGNES = {
    signe: 'Personne dans l\'enceinte quand une fonction hydraulique marche, sauf le travailleur qui actionne le dead man. Le foreur fait sortir l\'aide-foreur et attend que la porte soit fermée et verrouillée (voyant vert).',
    sort: C_ROUGE, ferme: C_ROUGE, verrou: C_ROUGE, vert: C_VERT,
    deverrouille: 'Avant d\'entrer dans l\'enceinte, tout est arrêté. Verrou tiré, voyant rouge : plus aucune fonction hydraulique ne peut marcher.',
    rouge: C_ROUGE, ouvre: C_ROUGE, entre: C_ROUGE,
    dedans: 'L\'aide-foreur est dans l\'enceinte : porte ouverte, voyant rouge, aucune fonction hydraulique ne marche.',
  };
  // Consignes courtes de la manutention du tube intérieur (poids : « un tube plein pèse plus de 100 lb, surtout avec
  // l'overshot », formateur, 19 déc. 2026)
  const MANUT = {
    doigts: 'Mains sur le tube : jamais les doigts entre le tube et le diabolo (roller).',
    dos: 'Dos droit, plie les genoux, jamais au-dessus de la tête. Tube plein : plus de 45 kg (100 lb).',
    carotte: 'Mains sur le tube, jamais devant le bout ouvert : la carotte glisse.',
  };
  function consigneEnCours() {
    // vidage de la carotte à la table, pendant le forage (hors de l'enceinte) : tube porté entre la table et la
    // bracket, carotte qui glisse
    if (vidEnCours() && vidage.surChemin(e.tv)) return MANUT.dos;
    if (vidEnCours() && e.tv >= vidage.V.desc0 && e.tv < vidage.V.c3) return MANUT.carotte;
    if (e.etape !== 0 && e.etape !== 4) return null;
    const T = e.t, b = enceinteA(e.etape, T, _bP);
    // manutention du tube, porte ouverte (la porte et l'hydraulique restent affichées dans les mesures)
    if (e.etape === 4 && b.phase === 'dedans') {
      if ((T >= PO.tube && T < RC.main) || (T >= RC.axe - 1 && T < PO.s2)) return MANUT.doigts;
      if (T >= RC.main && T < RC.axe - 1) return MANUT.dos;
    }
    if (b.bloc || b.dedans) return CONSIGNES[b.phase] ?? null;
    // juste après le voyant vert, jusqu'au démarrage de la fonction
    const vert = (t0) => T >= t0 && T < t0 + 2.5;
    if (e.etape === 0 ? vert(S_MARCHE.duree) : vert(PO.s1 + S_EM.duree) || vert(PO.s2 + S_AJOUT.duree)) return C_VERT;
    if (e.etape === 4 && T >= 1.5 && T < PO.e1) return 'Avant d\'entrer dans l\'enceinte : attendre que tout soit arrêté (rotation, treuil).';
    return null;
  }

  const tete = new THREE.Vector3(), _parole = new THREE.Vector3();
  const sortie = new THREE.Vector3(FRONT - 0.02, COLLET.y, 0);
  const _pB = new THREE.Vector3(), _vB = new THREE.Vector3(), _mI = new THREE.Matrix4();
  const _pG = new THREE.Vector3(), _vG = new THREE.Vector3();
  const tout = new THREE.Group();
  tout.add(machine, vivant);
  // pièces du catalogue du tube intérieur et du overshot : après l'apparition de la scène (voir chargerCatalogue)
  chargerCatalogue().catch((err) => console.warn('Pièces du catalogue (tube intérieur) non chargées', err));
  return {
    decor,
    objet: tout,
    etapes: ETAPES,
    vues: {
      // repère de la simulation (front vers +X ; foreuse en z ≈ 1,07, plancher secondaire de l'opérateur en z < 0) ;
      // caméras entre le front et la cage (x > −2,4), dégagées de la clôture, du dead-man et des racks
      ensemble: { nom: 'Ensemble', pos: [-2.2, 2.7, -1.9], cible: [1.0, 1.0, 0.8] },
      tete: { nom: 'Tête', pos: [-0.6, 2.2, -0.9], cible: [0.7, 1.4, 1.07] },
      collet: { nom: 'Collet', pos: [1.3, 2.2, -0.1], cible: [2.2, 0.7, 1.07] },
      // téléphone : vue plongeante depuis la cage, dans l'axe (reculer mettrait la caméra derrière la clôture)
      arriere: { nom: 'Arrière', pos: [-2.3, 2.0, 1.7], cible: [1.2, 1.0, 1.0], etroit: { pos: [-2.3, 3.9, 1.07], cible: [1.2, 0.6, 1.07] } },
      // console de l'opérateur, derrière la clôture : face aux cadrans, par-dessus l'épaule droite du foreur (debout en
      // x −4,38, z 1,62 ; la caméra était dans son corps)
      console: { nom: 'Console', pos: [-4.62, 1.82, 2.12], cible: [-3.78, 1.33, 1.72], etroit: { pos: [-4.75, 1.95, 2.25], cible: [-3.78, 1.3, 1.72] } },
      // table à carottes, derrière la clôture, près de la console : tube vide qui attend, tube plein qu'on y pose
      table: { nom: 'Table à carottes', pos: [-4.9, 2.2, -0.2], cible: [-6.2, 1.05, -1.8], etroit: { pos: [-4.6, 2.6, -0.1], cible: [-6.2, 1.05, -1.8] } },
      // porte de l'enceinte, de l'extérieur : le foreur à la console, la porte, l'aide-foreur qui sort ou entre
      porte: { nom: 'Porte', pos: [-5.9, 2.4, -1.9], cible: [-3.4, 1.15, 0.35] },
    },
    vueDepart: 'ensemble',
    suivre() {
      const g = groupes.get('Tete');
      // point de la tête sur l'axe, au repos, porté par la pose du corps « Tete » (avance et bascule comprises)
      tete.set(MECA.headX, MECA.axisY, 0);
      if (g) tete.applyMatrix4(g.matrix);
      return machine.localToWorld(tete.clone());
    },
    avancer,
    // saut d'étape : les personnages ne se calent plus sur leur pose d'avant le saut (personnage.js oublier)
    allerEtape(i) { cycle.allerEtape(i); aide.oublier(); foreur.oublier(); },
    progression: cycle.progression,
    poser,
    effets(dt, fx) {
      // eau boueuse au collet : jet vers l'arrière et vers le bas, gouttes qui tombent le long du front
      const k = e.eau * (e.etape === 1 || e.etape === 3 ? 1 : 0.4);
      // l'eau sort autour des tiges (espace annulaire), coule sur le front et le plancher, s'égoutte à l'arrêt
      retourEau.effets(dt, fx, k, e.rpm / TR_MIN);
      if (k > 0.05) {
        const p = machine.localToWorld(sortie.clone());
        // brume : eau pulvérisée au collet et par les tiges qui tournent (entre la plaque de pied et la tête) ; taux
        // d'émission : valeurs d'aspect, non validées
        const fore = e.etape === 1 || e.etape === 3;
        if (fore && Math.random() < dt * 8 * k) fx.emettre('brume', 1, p, _vB.set(-0.12, 0.06, 0), 0.05);
        if (fore && Math.random() < dt * 4 * k * (e.rpm / TR_MIN)) {
          _pB.set(MECA.footX - 0.4 - Math.random() * 0.8, ROD.y, 0).applyMatrix4(groupes.get('Mat')?.matrix || _mI);
          fx.emettre('brume', 1, machine.localToWorld(_pB), _vB.set(0, 0.05, 0), 0.12);
        }
      }
      if (e.etape !== 4) return;
      // gouttes d'eau à l'étape 5 : l'émerillon dévissé lâche l'eau restée dans le joint ; le tube intérieur plein sort
      // mouillé des tiges et s'égoutte, surtout par le bas (arrache-carotte, core lifter), jusqu'à la table
      const T = e.t, mat = groupes.get('Mat')?.matrix || _mI, tE = tA(T);
      if (tE > 1.6 && tE < 2.7 && Math.random() < 14 * dt) {
        _pG.set(ROD.x0 + e.tige, ROD.y - 0.03, 0).applyMatrix4(mat);
        fx.emettre('goutte', 1, machine.localToWorld(_pG), _vG.set(0, -0.2, 0), 0.12);
      }
      // trou descendant plein d'eau : le tube intérieur qui remonte pousse l'eau des tiges, qui déborde par
      // l'arrière de la broche pendant la remontée au treuil
      if (T > RC.acc + 0.5 && T < RC.sort && Math.random() < 30 * dt * Math.min(1, (T - RC.acc - 0.5) / 1.5)) {
        _pG.set(ROD.x0 + e.tige - 0.36, ROD.y - 0.02, 0).applyMatrix4(mat);
        _vG.set(-0.5, 0.1, 0).transformDirection(mat).multiplyScalar(0.35); // vers l'arrière, le long du mât
        fx.emettre('goutte', 1, machine.localToWorld(_pG), machine.localToWorld(_vB.copy(_vG)).sub(machine.localToWorld(_pB.set(0, 0, 0))), 0.1);
      }
      if (tubePlein.visible && T > RC.decr && T < RC.pose + 6) {
        const el = tubePlein.matrix.elements; // bout avant (arrache-carotte) à l'origine, l'axe x va vers lui
        // partie sortie de la tête (le tube est encore dans la broche avant RC.main)
        const r = etatRecup(T), bout = ROD.x0 + e.tige;
        const s0 = T < RC.main && r.tube !== null ? Math.max(0, r.tube - (bout - 0.36)) : 0;
        const taux = T < RC.pose ? mix(9, 3, Math.max(0, Math.min(1, (T - RC.main) / (RC.pose - RC.main)))) : 1.5 * (1 - (T - RC.pose) / 6);
        if (s0 < TUBE_L && Math.random() < taux * dt) {
          const sg = s0 === 0 && Math.random() < 0.6 ? 0.03 : s0 + Math.random() * (TUBE_L - s0);
          _pG.set(el[12] - el[0] * sg, el[13] - el[1] * sg - 0.03, el[14] - el[2] * sg);
          fx.emettre('goutte', 1, _pG, _vG.set(0, -0.3, 0), 0.05);
        }
      }
    },
    // sons (sons.js) : la pompe hydraulique monte en charge avec la rotation (seulement après le voyant vert) ou le treuil
    // et redescend à l'arrêt (ralenti 0,35 : valeur non validée) ; porte, verrou, mandrin et serre-tiges donnent les sons
    // de manœuvre
    son() {
      const fore = e.etape === 1 || e.etape === 3, treuil = Math.min(1, Math.abs(vTreuil) / 10);
      const b = enceinteA(e.etape, e.t, _bS);
      if (porte) { sonPorte.ouvre = b.ouvre; sonPorte.verrou = b.verrou; }
      return { moteur: 1, hz: 60, rotation: e.rpm / TR_MIN, trMin: e.rpm, eau: e.eau * (fore ? 1 : 0.4), air: 0, frappe: 0, roc: fore ? e.rpm / TR_MIN : 0,
        pompe: 0.35 + 0.65 * Math.max(e.rpm / TR_MIN, treuil), treuil, ventilation: 1,
        etape: e.etape, t: e.t, mandrin: e.mandrin, serre: e.serre, porte: porte ? sonPorte : null };
    },
    tremblement() { return (e.etape === 1 || e.etape === 3) ? 0.0006 * (e.rpm / TR_MIN) : 0; },
    mesures(accel) {
      const fore = e.etape === 1 || e.etape === 3;
      return [
        ['Profondeur', `${e.profondeur.toFixed(2)} m`],
        ['Tiges', `${e.tiges}`],
        ['Rotation', `${Math.round(e.rpm)} tr/min`],
        ['Pénétration', fore ? `${Math.round(PENETRATION * 100)} cm/min` : '—', fore],
        ['Eau', `${Math.round(e.eau * EAU_L_MIN)} L/min`],
        ['Mandrin', e.mandrin ? 'fermé' : 'ouvert'],
        ['Serre-tiges', e.serre ? 'fermé' : 'ouvert'],
        ['Course', `${Math.round((S - e.avance) * 1000)} / ${Math.round(S * 1000)} mm`],
        ...etatEnceinte(),
      ];
    },
    get etape() { return e.etape; },
    estForage() { return e.etape === 1 || e.etape === 3; },
    // coupe du trou (coupe.js) : passe = longueur forée depuis la dernière tige / tube intérieur de 10 pi ; pendant
    // l'ajout de tige, retrait = avancement de la fin de passe et de la remontée du tube intérieur
    carottier: 'BQ', // série du carottier à câble montré en coupe (même taille que les tiges)
    fond() {
      return {
        fore: e.etape === 1 || e.etape === 3, rpm: e.rpm, eau: e.eau, profondeur: e.profondeur, tiges: e.tiges,
        passe: e.etape === 4 ? 1 : Math.max(0, Math.min(1, e.profondeur / ROD_L - (e.tiges - 1))),
        retrait: e.etape === 4 ? kCoupe(e.t) : null,
      };
    },
    // ce qui se passe en ce moment dans l'étape (ligne sous le texte de l'étape)
    phase: phaseEnCours,
    // consigne de sécurité en cours (porte de l'enceinte, interverrouillage) : texte du bandeau, ou null
    consigne: consigneEnCours,
    // ce que dit un personnage : { texte, point (monde, au-dessus de sa tête) }, ou null
    parole() {
      const b = enceinteA(e.etape, e.t, _bP);
      if (b.signe === null || b.signe < 0.35 || b.signe > FIN_SIGNE + 0.6) return null;
      return { qui: 'Le foreur', texte: PHRASE, point: _parole.copy(foreur.articulations.tete).setY(foreur.articulations.tete.y + 0.32) };
    },
    reperes() { return REPERES; },
    // instants de l'étape 1 et de l'étape 5 (sorties, entrées, treuil, tubes), pour les essais
    chrono: { marche: T_MARCHE, ...PO, ...RC, R2, ajout: D.ajout },
  };
}
