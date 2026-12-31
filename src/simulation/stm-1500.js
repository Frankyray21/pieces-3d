// Simulation de la foreuse au diamant (DD) Usinage Marcotte STM-1500 : modèle P010 du catalogue (src/models/stm-1500),
// rendu mobile par son squelette (rig.js : avance, broche, tête, émerillon, mât), posée sur le plancher de forage de la
// Visite Plancher MRI (plancher.js), mât basculé de 30° vers le bas, plaque de pied au front de taille.
//
// Cycle de forage d'une tige de 10 pi (3,048 m) avec une avance de 1 808 mm (manuel : pages 1.01, 1.8, 2.2 à 2.5) :
//   1. mise en marche : rotation de la broche jusqu'à 900 tr/min, eau de forage ouverte ;
//   2. 1re course : la tête avance de 1 808 mm, le mandrin fermé entraîne la tige ;
//   3. reprise de course : rotation arrêtée, serre-tiges fermé, mandrin ouvert, la tête recule le long de la tige ;
//   4. 2e course : 1 240 mm, jusqu'au bout de la tige ;
//   5. carotte et ajout d'une tige : émerillon dévissé et posé au plancher ; l'overshot descend au bout du câble du
//      treuil, accroche le tube intérieur plein et le remonte ; le tube sort à l'arrière du train de tiges et va à la
//      table à carottes, un tube vide est enfilé dans les tiges ; tête restée avancée, la rod swivel (nouvelle tige,
//      swivel déjà vissée sur son bout arrière) est apportée à la main, posée côté swivel sur le diabolo, enfilée par
//      l'arrière de la broche creuse et vissée à la main sur le train ; tout encore arrêté, l'aide-foreur va chercher la
//      rod du prochain ajout au rack à rod et la couche sur le support à rod ; porte verrouillée, le joint est serré à la
//      rotation et la tête recule le long de la rod swivel ; l'eau pousse le tube vide au fond, où il se verrouille ;
//      puis le cycle reprend.
// Vitesses : rotation 900 tr/min (au plus 1 200), pénétration d'environ 10 cm/min dans le roc dur (valeur non validée),
// eau 30 L/min (guide Epiroc, taille B : 23 à 36 L/min). Le forage est accéléré (réglable) ; les manœuvres restent en temps réel.
// La tige de forage (taille B, Ø 55,6 mm) n'est pas une pièce du manuel : comme pour l'export animé
// (scripts/export-anim.mjs), elle est ajoutée ici seulement pour montrer le forage.
import * as THREE from 'three';
import { buildProcedural } from '../viewer/assembly.js';
import { usureCubex } from '../viewer/usure.js';
import builders from '../models/stm-1500/index.js';
import { resolve, pose, REST, ROD } from '../models/stm-1500/rig.js';
import { MECA, HEAD_PORTS, SWIVEL_PORT, toleDuPied } from '../models/stm-1500/drill.js';
import REFS from '../models/stm-1500/refs.js';
import { FENTE_2873 } from '../models/stm1500-2873/pine.js';
import { HEAD_PORT_N } from '../models/stm-1500/head.js';
import { jambe } from '../models/stm-1500/pose.js';
import * as shapes from '../viewer/shapes.js';
import { fondre, fondreAutour } from './fusion.js';
import { chargerPlancher, versSim, repereDeadMan, FRONT_ROC } from './plancher.js';
import { repriseCycle } from './cycle.js';
import { consoleSTM } from './console-stm.js';
import { BoyauSouple, tubeFixe, retirerDans, obstacleBoite, obstacleCanal, obstacleRelief, obstacleBoyau, obstacleCapsules } from './boyau-souple.js';
import { gainer, gainerModele } from './gaine.js';
import { debitDe, pressionDe } from './pression-eau.js';
import { creerPersonnage, CHEVILLE, equipeAttendue, prendrePar, allure, angleRamene, premierPas } from './personnage.js';
import { porteCloture } from './porte-cloture.js';
import { creerEnceinte } from './enceinte.js';
import { creerRetourEau } from './retour-eau.js';
import { creerVidage, C_HANCHE_TABLE } from './vidage-carotte.js';
import { TEMPS_TABLE } from './pose-table.js';
import { Y_HANCHE, BAS_PLEIN, PORT, BIAIS, TORSION, DOS, MARCHE_PLEIN, mainPortage, autourDuTube, chargePortage, corpsPortage, creerBalancement, MARCHE_VIDE, cheminPortage } from './portage-hanche.js';
import { creerChaise } from './chaise-foreur.js';
import { bruit, guette, palier } from './regard-vivant.js';

const S = MECA.feed.stroke; // 1,808 m
const ROD_L = 3.048; // tige de 10 pi
const ROD_I = 0.046; // alésage des tiges B : 46 mm (catalogue Epiroc, src/models/epiroc-ith/common.js, SIZES.B.rod)
const S2 = ROD_L - S; // 1,240 m
// Pose sur le plancher de la visite (dépôt Visite-Plancher-MRI, version validée : « foreuse fixe à −30 ») : traîneau
// en K.POS = (1,85 ; 0,23 ; −1,07) du repère de la visite, mât basculé sur le tube avant de 30° (trou descendant),
// poutre avancée par le vérin de relevage jusqu'au front de taille.
const POSE = versSim(1.85, 0.23, -1.07);
const BASCULE = (30 * Math.PI) / 180;
// Relevage : la poutre avance jusqu'à ce que la plaque de pied touche le roc. Mât basculé, la plaque (perpendiculaire à
// la poutre) penche vers l'avant : c'est son bord haut, 0,3 m au-dessus de l'axe, qui porte sur le roc, le bas reste
// décollé. À 0,45 m, ce bord entrait de 16 cm dans le roc ; à 0,266 m il est à 3 mm du roc sans y entrer (relevé par
// rayons, tous les 3 mm sur la plaque). Les postes de l'aide-foreur (POSTE_E, POSTE_T) et la sortie du tube au mât
// (sortieMat) sont réglés pour cette place du mât.
const RELEVAGE = 0.266;
// Jambes UM-064-400D : ancrage bas sur le traîneau [x, y, |z|] et ancrage haut sur la poutre, au repos (il suit le mât)
// (unité réelle 2885 : bas devant le treuil, haut sous la poutre près de son bout arrière).
const JAMBES = { bas: [-0.6, 0.15, 0.44], haut: [-1.5, 0.8, 0.31] };
const FRONT = FRONT_ROC.stm - POSE.x; // front de taille (surface du roc), repère de la foreuse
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
  // Plaque de pied : la pine d'ancrage du décor (boulon TIME, portée Ø 35 mm) passe dans la fente du haut. Les fentes
  // du manuel (30 mm de large) étaient trop étroites, la portée mordait dans la tôle : elles sont agrandies à
  // 46 × 136 mm, comme sur l'unité 2873 (demande de François, 20 décembre).
  const refPied = REFS.P010['FBRA-002-305BB'];
  const P010 = (api) => builders.P010({
    ...api,
    part(r, obj, ...reste) {
      if (String(r) === refPied && obj.children?.length) {
        obj.remove(obj.children[0]);
        obj.add(toleDuPied(api, { fente: FENTE_2873 }));
      }
      return api.part(r, obj, ...reste);
    },
  });
  const modele = buildProcedural({ ...builders, P010 }, 'P010', { quality: qualite.facettes });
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
  // Rouge de la peinture : celui du catalogue (studio) sortait rose et plat sous les projecteurs de la galerie (le rendu
  // éclaircit et délave les couleurs vives très éclairées) ; plus sombre ici, vernis terni (valeurs d'aspect).
  const ternis = new Map();
  racine.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material) || !/^red(Dark)?$/.test(o.material.name)) return;
    if (!ternis.has(o.material)) {
      const m = Object.assign(o.material.clone(), { name: o.material.name, clearcoat: 0.4, clearcoatRoughness: 0.32, roughness: 0.5 });
      m.color.multiplyScalar(0.55);
      ternis.set(o.material, m);
    }
    o.material = ternis.get(o.material);
  });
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
  neuve.name = 'rod-neuve';
  neuve.castShadow = true;
  neuve.visible = false;
  // rods du rack (étape 5) : N_RACK rods libres, debout devant le premier rang du rack à rod, comme à la DR1500-U
  // (recup-dr.js). À chaque ajout, l'aide-foreur en couche une sur le support à rod (etatRack) : le rack se vide pour
  // vrai, et la séquence finit quand la dernière est prise (e.fini)
  const N_RACK = 12;
  const rodsRack = new THREE.InstancedMesh(geoNeuve, matTige, N_RACK);
  rodsRack.name = 'rods-rack';
  rodsRack.castShadow = true;
  rodsRack.frustumCulled = false;
  machine.add(train, neuve, rodsRack);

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
  xf.fillStyle = '#000'; xf.fillRect(0, 0, 256, 256); // alphaMap lit le vert : fond noir, sinon le bord fondu est perdu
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
  // Retour d'eau boueuse au collet (retour-eau.js) : bouche du trou, collerette, jet jusqu'au plancher, filet sur le front
  // jusqu'à la flaque, boue projetée par les tiges, égouttage après l'arrêt de la pompe.
  const retourEau = creerRetourEau(machine, { front: FRONT, collet: COLLET, rTige: ROD.r, rTrou: 0.045, axe: d0, sol: 0, decor: decor.groupe });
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
  // Tige NQ couchée du décor avec sa swivel et sa hose (rod swivel déjà prête) : remplacée par la rod neuve de la
  // simulation (F_SUPPORT), que l'aide-foreur prépare et enfile lui-même à l'étape 5 ; la swivel du décor
  // (Swivel_Epiroc_Pro25_NO) part entière, raccord rapide compris (il restait seul en l'air derrière le support)
  const DOUBLE_ROD = new Set(['Tige_NQ_swivel', 'Swivel_Epiroc_Pro25_NO', 'mesh_272', 'mesh_272_1', 'Tige_NQ_boyau', 'Tige_sol_bout_male']);
  decor.groupe.traverse((o) => { if (DOUBLE_ROD.has(o.name) && (!o.name.startsWith('mesh_') || /swivel/.test(o.material?.name || ''))) o.visible = false; });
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
  const matEau = matBoyau.clone(); // la hose d'eau reste en caoutchouc nu
  // gaine tissée sur toutes les hoses hydrauliques : boyaux du décor et boyaux souples (même matériau), groupe
  // hydraulique, hoses du modèle de la foreuse
  gainer(matBoyau);
  gainerModele(decor.groupe, { materiau: matBoyau });
  gainerModele(decor.groupe, { filtre: (o) => /^Groupe_hydraulique/.test(o.name) });
  gainerModele(machine);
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
  vivant.add(tubeFixe(EAU_SOL, 0.02, matEau));
  const finEau = EAU_SOL[EAU_SOL.length - 1];
  const eauAr = new BoyauSouple({ rayon: 0.02, materiau: matEau, sol: SOL, cote, courbure: 0.28, segments: 96, contact: true });
  const eauAv = new BoyauSouple({ rayon: 0.02, materiau: matEau, sol: SOL, cote: null, courbure: 0.28, segments: 32, raccord: { longueur: 0.07, materiau: matRaccord } });
  const RAIDE_SWIVEL = { courbure: 0.22 }; // col de cygne au raccord de la swivel : la hose ne casse pas net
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
    { c: [(xAv + xAr) / 2, (yHaut + yBas) / 2, 0], d: [(xAv - xAr) / 2, (yHaut - yBas) / 2, 0.15], type: (m, d) => obstacleBoite(m, d, [['y', 1], ['x', -1]], MECA.sheaveR + 0.02) }, // arête arrière arrondie comme la poulie
    { c: [(xP + xAr) / 2, (yBas + 1.6) / 2, 0], d: [(xP - xAr) / 2, (1.6 - yBas) / 2, 0.13], type: (m, d) => obstacleCanal(m, d, 0.4) },
  ].map((b) => { const m = new THREE.Matrix4(); return { ...b, m, f: b.type(m, new THREE.Vector3(...b.d)) }; });
  const obsBracket = bracket.map((b) => b.f);
  // Au plancher, la hose passe par-dessus les autres boyaux au lieu de passer au travers : boyaux fixes du décor
  // (relief relevé une fois) et boyaux de rotation (souples).
  const boyauxDecor = [];
  decor.groupe.traverse((o) => { if (o.isMesh && o.name === 'mesh_0_2') boyauxDecor.push(o); });
  // Pièces fixes que la hose couchée au plancher contourne ou chevauche (ajout de tige : la hose soulevée du bracket
  // tombe au plancher à côté de la foreuse) : plateforme de bois, treuil, longerons du traîneau (boîtes du monde
  // relevées dans la scène, valeurs d'aspect). Sorties par le dessus et par les côtés, jamais par le dessous (le
  // plancher la renverrait dedans).
  const SORTIES = [['y', 1], ['x', -1], ['x', 1], ['z', -1], ['z', 1]];
  const obsFixes = [
    // plateforme de bois et sa bordure peinte (x −0,40…1,43, z −0,19…0,63, dessus et tire-fonds y 0,468) ; arête du
    // côté de la clôture arrondie (5 cm) : la hose qui en descend s'y couche en courbe
    [[0.5155, 0.349, 0.2185], [0.9175, 0.119, 0.4095], 0.05],
    [[-0.954, 0.3615, 1.05], [0.407, 0.0785, 0.45]], // treuil, bas (bâti et tambour : x −1,36…−0,55, y 0,28…0,44)
    [[-1.029, 0.685, 1.015], [0.482, 0.245, 0.495]], // treuil, haut (capot, vis-mère, bras : x −1,51…−0,55, y 0,44…0,93)
    // longerons du traîneau (dessus y 0,43), depuis x −1,30 : leur bout arrière, sous le capot du treuil et au pied de
    // la hose (vanne de la console), est laissé libre (la hose y passe sur les boyaux du décor, sans coin où s'accrocher)
    [[0.255, 0.33, 0.635], [1.555, 0.10, 0.105]], // côté plateforme (z 0,53…0,74)
    [[0.255, 0.33, 1.525], [1.555, 0.10, 0.125]], // côté console (z 1,40…1,65)
  ].map(([c, d, a = 0]) => obstacleBoite(new THREE.Matrix4().makeTranslation(...c), new THREE.Vector3(...d), SORTIES, a));
  // Corps de l'aide-foreur (capsules tronc, cuisses, jambes, pieds, bras, avant-bras ; recopiées de ses articulations à chaque image,
  // corpsBoyau) : la hose qu'il porte avec la swivel, ou qui traîne à ses pieds, le contourne au lieu de le traverser.
  const capsCorps = Array.from({ length: 11 }, () => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), r: 0 }));
  const centreCorps = new THREE.Vector3();
  const obsCorps = obstacleCapsules(capsCorps, centreCorps, 1.1); // (portée : du bassin aux pieds et à la tête)
  obsCorps.actif = false;
  const obsSol = [obstacleRelief(boyauxDecor, [-3.4, 0.7, -0.2, 3], 0.025, SOL + 0.2), ...boyaux.map((b) => obstacleBoyau(b.boyau)), ...obsFixes, obsCorps];
  const obsEau = [...obsBracket, ...obsSol];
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
    // émerillon derrière le guide : boyau droit (en 25 cm de course : d'un coup, toute la hose sautait de 24 cm)
    const derriere = 1 - lisse(_dr.subVectors(_pe, _g).dot(_ax) / 0.25);
    const w = Math.max(enleve, derriere);
    eauBoyau.droit = w;
    _gi.lerpVectors(_g, _pe, w);
    _dr.copy(_ax).negate().lerp(_t, w).normalize(); // le boyau arrive au passage par l'arrière du diabolo
    return _pe.distanceTo(_gi) * 1.03;
  }
  /** tenu : swivel dans les mains de l'aide-foreur (ajout de tige) : pas de col de cygne rigide au raccord ; la hose,
   *  libre dès l'embout (sa raideur de flexion la garde courbe), se plie contre son corps (obsCorps) au lieu de le
   *  traverser, et aucun bout rigide ne balaie l'air quand il tourne la swivel. */
  function majBoyaux(mTete, mEm, mMat, dt, enleve = 0, tenu = false) {
    for (const b of boyaux) {
      bout(mTete, b.port, NT, _q, _t);
      _t.addScaledVector(cote, 0.6).normalize(); // sortie du coude, puis le boyau tourne vers la console
      b.boyau.maj(b.A, b.tA, _q, _t, dt);
    }
    for (const b of bracket) { b.m.copy(machine.matrix).multiply(mMat).multiply(_mT.makeTranslation(...b.c)); b.f.changer(); }
    eauAr.obstacles = enleve > 0.01 ? obsSol : obsEau; // boyau soulevé hors du bracket avec l'émerillon qu'on enlève
    const lav = eauPassage(mMat, mEm, enleve);
    eauAr.L = eauBoyau.L - lav;
    eauAr.boutRaide = eauBoyau.droit > 0.5 && !tenu ? RAIDE_SWIVEL : null; // la hose arrive droit à la swivel : grand arc au raccord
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
      b.boyau.L = b.boyau.tendu(b.A, b.tA, _q, _t) * 1.062; // (1,1 avant le recul du mât : même longueur de boyau, 3,10 et 3,19 m)
    }
    // boyau d'eau : du sol au diabolo, puis du diabolo à l'émerillon au bout de la tige forée (le plus loin du guide)
    const J = pose(bones, { ...REST, basculeBas: BASCULE, relevage: RELEVAGE, avance: 0, tige: 0 });
    const lav = eauPassage(J.get('Mat'), J.get('Emerillon'), 0);
    eauBoyau.L = (eauAr.tendu(eauBoyau.A, eauBoyau.tA, _gi, _dr) + lav) * 1.1;
  }

  // ---------------------------------------------------------------- récupération de la carotte au câble (étape 5)
  // Carottier à câble de série BQ, comme dans la coupe du trou (coupe.js) : le tube intérieur et l'overshot ne sont pas
  // des pièces du manuel de la foreuse (comme la tige, ils sont ajoutés pour montrer le forage). Après la dernière
  // course, l'émerillon posé au plancher, l'overshot descend au bout du câble du treuil dans le train de tiges (trou
  // descendant : par son poids), accroche la lance de la tête du tube intérieur, et le treuil le remonte jusqu'à ce que
  // l'overshot bute contre le diabolo du guide de tiges : la tête du tube sort alors à l'arrière du train (derrière la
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
  // câble du treuil entre le col du diabolo et l'overshot, le long de l'axe des tiges (longueur 1, étirée)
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
  // ajoutée). Cliquets de l'overshot rognés au diamètre de l'alésage des tiges (ils sont dessinés plus larges dans le
  // catalogue, comme le note tete-carottier.js) : ils ne traversent pas la tige quand il y descend.
  const catalogue = { tetes: null, ov: null, replie: [0, 0] };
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
    catalogue.replie = [0, 0];
  }
  /** Tête du catalogue du tube i : lance tirée et verrous repliés (tenue par l'overshot), ou verrous ouverts. */
  function poserTete(i, replie) {
    if (!catalogue.tetes || catalogue.replie[i] === replie) return;
    catalogue.replie[i] = replie;
    catalogue.tetes[i].poser({ replie });
  }
  /** Part des verrous repliés (0 → 1) : ils se replient et se rouvrent en un quart de seconde, pas d'un coup (valeur d'aspect). */
  const verrousReplies = (T) => (e.etape === 4 ? Math.max(0, Math.min(1, (T - RC.acc) / 0.25, (RC.man - T) / 0.25)) : 0);
  // Repères le long de l'axe des tiges (x du repère du mât) : collet, câble posé sur le col du diabolo, overshot pendu
  // au bout du câble devant le diabolo, lance du tube quand l'overshot arrive au diabolo.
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
  // centre du tube porté à la hanche (portage-hanche.js) ; HANCHE0 : hauteur d'avant la 7e vague, gardée pour la place de
  // C_HANCHE au sol (mêmes longueurs de chemin, mêmes durées)
  const HANCHE = Y_HANCHE, HANCHE0 = 1.15;
  // Au mât (méthode du formateur, 20 déc. : « il sort le tube tout seul et le dépose une extrémité au sol avant de le
  // prendre hauteur hanche ») : le portage part de C_HANCHE, défini (v3) par un tube couché de F_SOL (sur la
  // plateforme, dessus à 0,459 m) vers la porte, son milieu à la hanche ; le chemin du tube au mât est dans sortieMat
  // (pied au plancher, F_POSE, F_LOIN, F_C). Couché, le bout de la lance passe la porte sous le linteau (2,44 m)
  const F_SOL = new THREE.Vector3(0.15, 0.459 + R_TUBE, -0.06);
  // le tube pris à la hanche passe par la porte de la clôture (ouverte de z −0,87 à 0,13, milieu −0,37) : tube et corps
  // (côté +z du tube) à 10 cm au moins du cadre (essai corps-decor.cjs) ; valeur non validée
  const Z_HANCHE = -0.35;
  const C_HANCHE = new THREE.Vector3(F_SOL.x - Math.sqrt((TUBE_L / 2) ** 2 - (HANCHE0 - F_SOL.y) ** 2 - (Z_HANCHE - F_SOL.z) ** 2), HANCHE, Z_HANCHE);
  // à la table : il s'arrête devant le coffre, le tube à la hanche, pour le faire basculer dans la bracket (pose-table.js)
  const ARRIVEE = C_HANCHE_TABLE.clone();
  const courbe = (pts) => new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  const C_HANCHE_P = C_HANCHE.clone().setY(HANCHE - BAS_PLEIN); // (tube plein : porté plus bas, bras presque allongé)
  const ALLER = cheminPortage(C_HANCHE_P, ARRIVEE, 0.12), RETOUR = cheminPortage(C_HANCHE, ARRIVEE, 0.12, true); // (portage-hanche.js)
  const _rm = new THREE.Matrix4(), _rc = new THREE.Vector3(), _rq = new THREE.Quaternion(), _rs = new THREE.Vector3(1, 1, 1),
    _r0 = new THREE.Vector3(), _rq0 = new THREE.Quaternion(), _rI = new THREE.Quaternion(), _rw = new THREE.Vector3(), _rt = new THREE.Vector3();
  const recupVu = { ov: false, tube: null };
  let libOv = 0; // manchon de libération de l'overshot du catalogue tel qu'il est posé (0 : cliquets fermés)
  let treuilPrec = 0, vTreuil = 0; // angle du tambour à l'image précédente, vitesse (rad/s) : son du treuil
  let etapeTreuil = -1, tTreuil = 0; // étape et temps d'étape à l'image précédente
  const X_SORTI = OV_PARQUE + 0.01; // lance du tube quand l'overshot touche le diabolo
  // Décrochage : cliquets ouverts, l'aide-foreur repousse le tube de DEGAGE le long de l'axe (la lance sort de la
  // bouche de l'overshot), puis écarte l'overshot du chemin du tube : il le soulève, le pousse par-dessus les tiges et
  // le laisse pendre au câble, côté foreuse (choix de François, 19 déc.), où il se balance un peu avant de s'arrêter.
  // Chemin vérifié contre le mât, le traîneau et le décor (essai collision.cjs). Valeurs d'aspect, non validées.
  const DEGAGE = 0.06;
  const OV_COTE = { haut: 0.05, main: 0.12, cote: 0.43, recul: 0.10, bas: 0.085, leve: 0, duree: 1.1 };
  const _oc = { m: new THREE.Matrix4(), p0: new THREE.Vector3(), q0: new THREE.Quaternion(), s: new THREE.Vector3(),
    ax: new THREE.Vector3(), lat: new THREE.Vector3(), hx: new THREE.Vector3(), top0: new THREE.Vector3(),
    a: new THREE.Vector3(), b: new THREE.Vector3(), qr: new THREE.Quaternion(), q: new THREE.Quaternion(),
    dir: new THREE.Vector3(), o: new THREE.Vector3(), mm: new THREE.Matrix4(), t: new THREE.Vector3() };
  const HAUT_Y = new THREE.Vector3(0, 1, 0);
  /** Overshot écarté (c : avancement { kA : la main le soulève et le pousse, kS : il passe de l'autre côté et pend,
   *  tau : temps depuis qu'il pend }) : place l'overshot (repère monde ; sauf placer = false) ; renvoie son haut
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
    // direction (haut → crochets) : tournée autour de l'axe latéral, bout des crochets levé de C.leve (kA ; 0 : soulevé
    // de C.haut sans basculer, la main reste plus bas), puis il tombe et pend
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
  // Fin de passe : la tête et les tiges restent levées de LEVEE pendant toute la récupération (voir LEV). X_TETE en tient
  // compte : le bas du tube est au même endroit au-dessus de la plateforme qu'avec les tiges au fond (sinon tube et mains
  // 2 cm plus haut ; règle de François : jamais au-dessus de la tête). Valeurs d'aspect, non validées.
  const LEVEE = 0.04;
  const X_TETE = 0.45 - LEVEE; // m, le long de l'axe, derrière le bout des tiges (l'arrière de la tête est à 0,36 m)
  // Tirage à la main : N_TIR grandes tirées lentes, une main après l'autre, dans la même zone juste derrière la tête, là où le tube
  // est le plus bas (règle de François : jamais au-dessus de la tête). La gauche mène les tirées paires, la droite les autres.
  // 6e vague : c'est le corps qui tire, dans l'axe du tube. Il se penche vers la tête, genou gauche fléchi, et prend loin ; les jambes
  // poussent, le bassin recule de 20 à 25 cm vers le diabolo sur la jambe droite et le tube sort de 35 cm ; le tube s'arrête, tenu,
  // pendant qu'il revient et que l'autre main va reprendre (F_TUBE, F_CORPS). Un vrai pas toutes les deux tirées (PAS_TIR) ; aux
  // tirées dures (DEUX_MAINS), l'autre main aide ; arrêt après la tirée K_ARRET : il se redresse et souffle, les deux mains
  // sur le tube (7e vague : la gauche, puis la droite, glissent fermées vers le bas du tube, sous ses épaules ; aucune ne le quitte).
  // Au départ, le tube colle : à deux mains, il force (COLLE), le tube cède d'un coup. (Avant : 13 tractions d'une seconde ; on ne
  // voyait que les avant-bras.) Suite choisie à la main, valeurs non validées :
  // [durée (s), longueur (par rapport à la moyenne), bassin au départ et à la fin (m du poste, + : vers la tête), genoux pliés au
  //  départ et à la fin (m), effort (tronc, talon)]
  const TIR = [[2.30, 0.96, 0.085, -0.150, 0.045, 0.010, 1.1], [1.95, 0.82, 0.105, -0.150, 0.060, 0.015, 1.1], [1.85, 1.00, 0.095, -0.150, 0.045, 0.008, 1.0],
    [2.05, 1.02, 0.150, -0.140, 0.070, 0.010, 1.15], [1.80, 0.99, 0.090, -0.145, 0.045, 0.008, 0.95],
    [2.15, 0.88, 0.110, -0.155, 0.065, 0.015, 1.25], [1.80, 1.00, 0.095, -0.150, 0.045, 0.008, 1.0], [2.05, 1.02, 0.145, -0.140, 0.070, 0.010, 1.15],
    [1.85, 1.00, 0.095, -0.150, 0.045, 0.008, 1.0], [1.60, 0.85, 0.070, -0.090, 0.030, 0.008, 0.8]];
  const N_TIR = TIR.length, K_ARRET = 5, D_ARRET = 2.4, DEUX_MAINS = [5, 7]; // (arrêt après la tirée K_ARRET, s ; les deux mains gardent le tube)
  const F_TUBE = [0.05, 0.68], F_CORPS = [0.05, 0.55, 0.56, 1.04]; // parts d'une tirée : le tube avance ; le bassin recule, puis revient vers la tête
  // La gauche prend 0,12 s avant la tirée et la droite lâche juste après ; à la fin des tirées de la gauche, la droite prend plus tôt, à
  // F_RELAIS de la tirée, et la gauche lâche aussitôt : au bout de sa portée, elle retiendrait le corps qui repart vers la tête.
  const E_TIR = [0.12, 0.05], F_RELAIS = [0.69, 0.71], relais = (k, n) => TIR_T[k] + (F_RELAIS[n] + (k ? 0 : 0.05)) * TIR[k][0];
  const COLLE = 0.36; // part de la 1re tirée où le tube résiste encore (il ne bouge que de GLISSE_0 de cette tirée)
  const GLISSE_0 = 0.05, ECART_0 = 0.12, LACHE_0 = 0.46; // 1re tirée : la droite aide, à ECART_0 (m) de la gauche, lâche à LACHE_0
  const TIR_T = [0], TIR_S = [0]; // début de chaque tirée (s depuis RC.decr), part du tube sortie à ce moment
  { const som = TIR.reduce((a, c) => a + c[1], 0);
    TIR.forEach(([d, l], k) => { TIR_T.push(TIR_T[k] + d + (k === K_ARRET ? D_ARRET : 0)); TIR_S.push(TIR_S[k] + l / som); }); }
  const D_TIR = TIR_T[N_TIR]; // durée du tirage (s)
  /** Part du tube sortie (0 → 1) à u s du début du tirage : arrêté entre deux tirées, vitesse en cloche. */
  function partTir(u) {
    let k = 0;
    while (k < N_TIR - 1 && u >= TIR_T[k + 1]) k++;
    const f = Math.max(0, Math.min(1, (u - TIR_T[k]) / TIR[k][0]));
    const q = k === 0 ? GLISSE_0 * lisse(f / COLLE) + (1 - GLISSE_0) * lisse(Math.max(0, (f - COLLE) / (0.78 - COLLE)) ** 0.9)
      : lisse(Math.max(0, (f - F_TUBE[0]) / (F_TUBE[1] - F_TUBE[0])) ** 0.9);
    return TIR_S[k] + (TIR_S[k + 1] - TIR_S[k]) * q;
  }
  /** Course du tube tiré à la main (m), bout : arrière du train de tiges. */
  const courseTir = (bout) => X_SORTI + TUBE_L + DEGAGE - (bout - X_TETE);
  /** Avancement du tirage à la main (0 → 1). */
  const tirage = (T) => partTir(T - RC.decr);
  // Tenues de chaque main (0 gauche, 1 droite) pendant le tirage, dans l'ordre : [prise, lâcher (s depuis RC.decr), place à la prise
  // sur l'axe (m, + : vers le diabolo depuis le début de la zone) ou null (finit à sa place près du bas du tube, D_FIN), bras détendu
  // avant cette prise (0 → 1), 1 si elle y arrive en glissant sur le tube, à peine desserrée (arrêt)]. La main qui aide : la droite au-dessus de la gauche ; la gauche prend derrière la droite dès qu'il y a
  // la place : les bras ne se croisent pas. Valeurs non validées
  const TENUES = [[], []], ECART_A = 0.15; // (ECART_A : droite au-dessus de la gauche pendant l'arrêt, m)
  for (let k = 0; k < N_TIR; k++) {
    const i = k % 2, d = TIR[k][0], fin = TIR_T[k] + d;
    if (k === K_ARRET) { // il souffle : la gauche, qui aidait, glisse jusqu'au début de la zone et y reste pour la tirée suivante ; puis la droite la rejoint
      TENUES[1].push([relais(k - 1, 0), fin + 0.12, 0, 0.45], [fin + 0.62, TIR_T[k + 1] + 0.30 * TIR[k + 1][0], ECART_A, 0, 1]);
      TENUES[0].push([TIR_T[k] + 0.40 * d, TIR_T[k] + 0.72 * d, 0.01, 0], [fin + 0.10, relais(k + 1, 1), 0, 0, 1]);
      continue;
    }
    if (k === K_ARRET + 1) continue; // (tenues faites à l'arrêt)
    const libre = k < 2 ? 0 : DEUX_MAINS.includes(k - 1) ? 0.15 : 0.45;
    TENUES[i].push([!k ? -9 : i ? relais(k - 1, 0) : TIR_T[k] - E_TIR[0], k === N_TIR - 1 ? 99 : i ? TIR_T[k + 1] + E_TIR[1] : relais(k, 1), k === N_TIR - 1 ? null : 0, libre]);
    if (k === 0) TENUES[1].push([0.3, LACHE_0 * d, ECART_0, 0]);
    else if (k === N_TIR - 1) TENUES[1 - i].push([TIR_T[k] + 0.5 * d, 99, null, 0]);
    else if (DEUX_MAINS.includes(k)) TENUES[1 - i].push(i ? [TIR_T[k] + 0.40 * d, fin - 0.30 * d, 0.01, 0] : [TIR_T[k] + 0.34, TIR_T[k] + 0.60 * d, ECART_0 + 0.01, 0]);
  }
  for (const L of TENUES) L.sort((a, b) => a[0] - b[0]);
  const _mt2 = { x: 0, off: 0, serre: 1, repos: 0 };
  /** Main i (0 gauche, 1 droite) pendant le tirage : place x sur l'axe (repère du mât), écart off sous le tube (m, main
   *  libre), main fermée serre, bras relâché repos (0 → 1). */
  function mainTir(T, i, bout) {
    const u = T - RC.decr, L = courseTir(bout), x0 = bout - X_PRISE + DEGAGE, o = _mt2, H = TENUES[i];
    const en = (h, v) => (h[2] === null ? bout - X_TETE - D_FIN[i] + L * (1 - partTir(v)) : x0 - h[2] - L * (partTir(v) - partTir(h[0]))); // (elle suit le tube)
    let n = 0;
    while (n < H.length - 1 && u >= H[n + 1][0]) n++;
    const h = H[n];
    o.off = 0; o.serre = 1; o.repos = 0;
    if (u >= h[0] && u <= h[1]) { o.x = en(h, u); return o; }
    // main libre : ouverte, elle s'écarte du tube vers le bas et le corps, le bras se détend, puis elle va prendre loin
    const j = u < h[0] ? h : H[n + 1], a = u < h[0] ? -0.15 : h[1], xa = u < h[0] ? x0 : en(h, h[1]), xb = en(j, j[0]);
    const D = j[0] - a, x = Math.max(0, Math.min(1, (u - a) / D)), w = lisse(i ? x : x ** 0.75);
    o.x = mix(xa, xb, w);
    if (j[4]) { o.x = mix(xa, xb, lisse(x)); o.serre = 1 - 0.35 * Math.sin(Math.PI * x) ** 2; return o; } // (elle glisse sur le tube arrêté)
    const court = Math.min(1, D / 0.8), e1 = Math.min(0.35, 0.4 * D), g = Math.min(lisse((u - a) / (i ? e1 : 0.18)), lisse((j[0] - u) / e1)); // (la gauche s'ouvre vite : le corps revient déjà vers la tête, elle passerait devant le visage)
    o.off = OFF_TIR * court * g; o.serre = 1 - lisse(o.off / (OFF_TIR * court) / 0.6);
    o.repos = j[3] * Math.min(lisse((u - a - 0.05) / 0.6), lisse((j[0] - u - 0.05) / 0.6));
    return o;
  }
  // Pieds pendant le tirage (6e vague) : posés et levés ici (piedsTir), l'allure reprend à RC.main. Pied gauche vers la tête, tourné vers
  // elle, droit en arrière, ouvert (le genou passe à côté du support du mât). Un vrai pas toutes les deux tirées, d'une vingtaine de
  // centimètres : le droit recule au début de la tirée, le poids encore sur le gauche, puis revient quand il se repenche vers la tête ; ou le gauche
  // part vers la tête, il prend plus loin, et ce pied revient avec le tube. À l'arrêt, le droit se rapproche du gauche : il se redresse.
  // [début (s depuis RC.decr), durée (s), pied, place x et z (m, repère sim), cap (rad)] ; à la fin, pieds côte à côte, comme les
  // attend la suite. DECAL_TIR : place du corps à la fin (m : il a un peu suivi le tube). Valeurs non validées.
  const DECAL_TIR = -0.05, CAP_TIR = 0.2, RECUL_T = 0.045; // (CAP_TIR : bassin tourné vers la tête, rad ; RECUL_T : bassin moins avancé, m)
  const instTir = (k, f) => TIR_T[k] + f * TIR[k][0];
  const PAS_TIR = [[-1.55, 0.5, 0, 0.38, 0.43, 0.30], [-0.95, 0.5, 1, -0.09, 0.41, -0.25],
    [instTir(1, -0.02), 0.55, 1, -0.30, 0.43, -0.35], [instTir(1, 0.60), 0.6, 1, -0.09, 0.41, -0.25],
    [instTir(2, 0.62), 0.55, 0, 0.58, 0.36, 0.45], [instTir(3, 0.34), 0.6, 0, 0.37, 0.43, 0.28],
    [TIR_T[5] - 0.05, 0.58, 1, -0.30, 0.43, -0.35], [instTir(K_ARRET, 0.72), 0.65, 1, -0.02, 0.41, -0.20], [TIR_T[K_ARRET + 1] - 0.62, 0.5, 1, -0.09, 0.41, -0.25],
    [instTir(6, 0.62), 0.55, 0, 0.58, 0.36, 0.45], [instTir(7, 0.36), 0.6, 0, 0.36, 0.43, 0.28],
    [instTir(9, 0.10), 0.5, 1, -0.081, 0.42, 0], [instTir(9, 0.56), 0.5, 0, 0.303, 0.42, 0]];
  const _pdT = [{ t: NaN, r: 0, w: 1 }, { t: NaN, r: 0, w: 1 }]; // (r : talon levé par le pas, rad ; w : part du talon levé par la poussée, corpsTir)
  /** Pieds de l'aide-foreur pendant le tirage (après allure, dont l'état est tenu à jour : la marche repart de là). */
  let PAS_PLEIN = PAS_TIR; // (tirage, puis S : complété avec PAS_S)
  function piedsTir(t) {
    for (const D of _pdT) { D.r = 0; D.w = 1; }
    if (e.etape !== 4 || t < RC.decr + PAS_TIR[0][0] || t >= RC.sol) return;
    const S = pasAide._pas, u = t - RC.decr;
    for (let i = 0; i < 2; i++) {
      const D = _pdT[i], Q = S.pieds[i];
      if (!(t >= D.t && t - D.t < 0.25)) { D.x = i ? POSTE_T.x - 0.192 : POSTE_T.x + 0.192; D.z = POSTE_T.z; D.yaw = 0; D.dx = Q.x - D.x; D.dz = Q.z - D.z; if (Math.hypot(D.dx, D.dz) > 0.05 || u > 0) D.dx = D.dz = 0; } // (il part de là où l'allure l'a posé)
      D.t = t;
      let x = D.x + D.dx, z = D.z + D.dz, yaw = D.yaw, h = 0;
      for (const P of PAS_PLEIN) {
        if (P[2] !== i || u < P[0]) continue;
        const k = Math.min(1, (u - P[0]) / P[1]), w = lisse(k), l = Math.hypot(P[3] - x, P[4] - z);
        x = mix(x, P[3], w); z = mix(z, P[4], w); yaw = mix(yaw, P[5], w);
        h = Math.min(0.06, 0.03 + 0.14 * l) * Math.sin(Math.PI * k) ** 2; D.r = 0.30 * Math.sin(Math.PI * k) ** 2 * (1 - k); D.w = k < 1 ? 1 - lisse(k / 0.4) : lisse((u - P[0] - P[1]) / 0.35);
      }
      const y = PLATEFORME.y + CHEVILLE + h, dt = pasAide.t - (D.tp ?? pasAide.t); D.tp = pasAide.t;
      pasAide.pieds[i].set(x, y, z); pasAide.roule[i] = pasAide.orteils[i] = 0; pasAide.capPieds[i] = yaw;
      if (pasAide.atterrit) { pasAide.atterrit[i].q = pasAide.atterrit[i].s = -1; pasAide.atterrit[i].qa = 0; }
      Object.assign(Q, { x, z, yaw, mode: 0, fini: false, plan: null, ox: 0, oz: 0, oyaw: 0, cx: 0, cz: 0, hs: PLATEFORME.y, hy: y, by0: y, bx: undefined, jx: undefined, pA: undefined, niv: undefined, gele: false, th: 0, thp: 0 });
      for (const [q, a, b, c] of [[Q.s, x, 0, z], [Q.h, 0, y, 0], [Q.r, 0, 0, 0]]) { // (suivi sans à-coup d'allure : à la place et à la vitesse du pied)
        q.v.set(0, 0, 0); if (dt > 0 && dt < 0.25 && q.ok) q.v.set(a, b, c).sub(q.x).divideScalar(dt);
        q.x.set(a, b, c); q.c.copy(q.x); q.ok = true;
      }
    }
    S.rejoint = -1;
  }
  // Pieds réglés d'avance pour la rod swivel et la rod suivante (vague capte7) : posés ici, après allure, qui reprend ensuite de là
  const _pdM = [0, 1].map(() => ({ t: NaN, x: 0, z: 0, yaw: 0, tp: 0 }));
  /** Pied i au départ d'une suite de pas : là où l'allure l'a posé s'il est à moins de 15 cm de sa place prévue (x, z, cap). */
  function departPied(i, t, x, z, yaw) {
    const D = _pdM[i], Q = pasAide._pas.pieds[i];
    if (!(t >= D.t && t - D.t < 0.25)) { D.x = x; D.z = z; D.yaw = yaw; if (Math.hypot(Q.x - x, Q.z - z) < 0.15) { D.x = Q.x; D.z = Q.z; } }
    D.t = t;
    return D;
  }
  /** Cheville i en x, y, z, pointe vers yaw, au-dessus d'un sol à hs : pose et état de l'allure. */
  function poserPied(i, x, y, z, yaw, hs) {
    const D = _pdM[i], Q = pasAide._pas.pieds[i], dt = pasAide.t - D.tp; D.tp = pasAide.t;
    pasAide.pieds[i].set(x, y, z); pasAide.capPieds[i] = yaw; pasAide.roule[i] = pasAide.orteils[i] = 0;
    if (pasAide.atterrit) { pasAide.atterrit[i].q = pasAide.atterrit[i].s = -1; pasAide.atterrit[i].qa = 0; }
    Object.assign(Q, { x, z, yaw, mode: 0, fini: false, plan: null, ox: 0, oz: 0, oyaw: 0, cx: 0, cz: 0, hs, hy: y, by0: y, bx: undefined, jx: undefined, pA: undefined, niv: undefined, gele: false, th: 0, thp: 0 });
    for (const [q, b0, b1, b2] of [[Q.s, x, 0, z], [Q.h, 0, y, 0], [Q.r, 0, 0, 0]]) { // (suivi sans à-coup d'allure : à la place et à la vitesse du pied)
      q.v.set(0, 0, 0); if (dt > 0 && dt < 0.25 && q.ok) q.v.set(b0, b1, b2).sub(q.x).divideScalar(dt);
      q.x.set(b0, b1, b2); q.c.copy(q.x); q.ok = true;
    }
    pasAide._pas.rejoint = -1;
  }
  /** Montée sur la plateforme, la rod swivel à la hanche (MONTE_R) : le pied droit, puis le gauche. */
  function piedsMonte(t) {
    const u = t - RS.bord;
    if (e.etape !== 4 || u < MONTE_R.pieds[1][0] || t >= RS.porte - 0.1) return;
    for (let i = 0; i < 2; i++) {
      const D = departPied(i, t, P_BORD.x + (i ? -E_PIEDS : E_PIEDS), P_BORD.z, CAP_PRISE), [a, d, x1, z1] = MONTE_R.pieds[i];
      // (le pied se lève d'abord, le genou devant, puis passe au-dessus du bord et se pose à plat)
      const k = Math.max(0, Math.min(1, (u - a) / d)), w = lisse((k - 0.22) / 0.78);
      const y = mix(SOL_PL, PLATEFORME.y, lisse(k / 0.62)) + CHEVILLE + 0.075 * Math.sin(Math.PI * k) ** 1.5;
      poserPied(i, mix(D.x, x1, w), y, mix(D.z, z1, w), CAP_PRISE + MONTE_R.cap * w, k > 0.5 ? PLATEFORME.y : SOL_PL);
      if (i === 0) leverTalon(0, 0.5 * lisse((u - MONTE_R.talon) / (a - MONTE_R.talon + 0.1)) * (1 - lisse(k / 0.55)));
    }
  }
  // Pas du demi-tour vers le foreur, la rod suivante couchée (S_AJOUT) : [début (s depuis PO.s2), durée, pied, vers sa gauche, vers l'avant (m, depuis
  // son bassin, face au chemin de la porte), part du tour] ; il finit son dernier pas, sur ses deux pieds, avant de lever le bras.
  // Valeurs non validées
  const PAS_SIGNE = [[0.40, 0.50, 0, 0.11, 0.15, 0.6], [0.85, 0.55, 1, -0.14, -0.03, 1], [1.35, 0.42, 0, 0.15, 0.06, 1]];
  function piedsSigne(t) {
    const u = t - PO.s2;
    if (e.etape !== 4 || u < PAS_SIGNE[0][0] || u >= S_AJOUT.part - 0.15) return;
    const c1 = S_AJOUT.capPart, c = Math.cos(c1), sn = Math.sin(c1);
    for (let i = 0; i < 2; i++) {
      const D = departPied(i, t, P_FIN.x + (i ? 0.23 : -0.23), P_FIN.z, CAP_RK);
      let { x, z, yaw } = D, h = 0;
      for (const [a, d, j, l, v, tour] of PAS_SIGNE) {
        if (j !== i || u < a) continue;
        const k = Math.min(1, (u - a) / d), w = lisse(k);
        x = mix(x, P_FIN.x + l * c + v * sn, w); z = mix(z, P_FIN.z + v * c - l * sn, w); yaw = mix(yaw, mix(CAP_RK, c1, tour), w);
        h = 0.055 * Math.sin(Math.PI * k) ** 2;
      }
      poserPied(i, x, SOL_PL + CHEVILLE + h, z, yaw, SOL_PL);
    }
  }
  // Pieds de la prise du tube plein à la hanche (vague capte6) : le gauche fait un pas en avant, ≈ 54 cm entre les chevilles, avant
  // de soulever ; debout, le tube à la hanche, le droit le rejoint et il part. Places : [vers sa gauche, vers l'avant] (m). Non validé
  const TOURNE_ARR = 0.7;
  const PIEDS_H = [0.18, 0.33, -0.15, -0.10], T_PIEDS_H = [-0.45, 0.85]; // (s : de RC.couche ; avant RC.bas)
  const _apH = { ecart: 0, biais: 0, dx: 0, dz: 0, pieds: 0 }; // (pieds : pointes ramenées vers l'avant, rad ; allure, tournePieds)
  function appuisHanche(t) {
    if (e.etape !== 4 || t < RC.couche + T_PIEDS_H[0] || t >= RC.bas) return null;
    const k = Math.min(lisse((t - RC.couche - T_PIEDS_H[0]) / 0.35), 1 - lisse((t - RC.bas + T_PIEDS_H[1]) / 0.35)), P = PIEDS_H;
    const g0 = mix(0.12, P[0], k), g1 = P[1] * k, d0 = mix(-0.12, P[2], k), d1 = P[3] * k, c = Math.cos(_ta.cap), sn = Math.sin(_ta.cap);
    _apH.ecart = Math.hypot(g0 - d0, g1 - d1) / 0.24 - 1; _apH.biais = Math.atan2(d1 - g1, g0 - d0); _apH.pieds = -0.75 * _apH.biais;
    const ml = (g0 + d0) / 2, mv = (g1 + d1) / 2;
    _apH.dx = ml * c + mv * sn; _apH.dz = mv * c - ml * sn;
    return _apH;
  }
  // tube vide lâché : il s'approche un peu (m) pour le guider, puis recule ; le pied droit, resté plus en arrière, est alors le
  // plus loin de sa place et part le premier vers la rod swivel (allure, rejoint), comme avant : mêmes pas ensuite jusqu'au
  // rack. (0 : c'est le gauche, et toute la suite se fait de l'autre pied.) Valeur non validée
  const guideVide = (T) => 0.014 * lisse((T - RC.axe) / 0.6) * (1 - lisse((T - RS.dep) / 0.6));
  const _cTir = { g: 0, av: 0, bas: 0, talon: [0, 0], lat: 0, tourne: 0, penche: 0 };
  // Poses du corps au départ (A) et à la fin (B) de chaque tirée : [bassin vers la tête (m), vers l'avant (m), descente (m), tronc
  // incliné vers la gauche, tourné vers la gauche, penché (rad), talon gauche, talon droit levés (rad)]. Au départ : poids sur le pied
  // gauche, genou fléchi, tronc vers la tête, penché ; à la fin : assis sur la jambe droite, la gauche tendue, tronc à l'opposé,
  // l'épaule qui tire en arrière. Valeurs non validées
  // PART_BAS : part gardée des descentes de TIR. Plus bas ou jambes plus écartées, ses épaules descendaient de 20 cm et ses mains se
  // retrouvaient au niveau du casque (« jamais au-dessus de la tête ») ; ici, pas plus haut qu'avant (36 cm au-dessus des épaules au plus).
  const PART_BAS = 0.2;
  const POSES_TIR = TIR.map(([, , gA, gB, bA, bB, ef], k) => {
    const D = k % 2;
    return [[gA, 0.06, PART_BAS * bA, 0.23 * ef, (D ? 0.16 : 0.04) * ef, 0.05 + 0.05 * ef, 0, 0.30 * ef],
      [gB, (D ? -0.03 : -0.05) * ef, PART_BAS * bB, (D ? -0.17 : -0.23) * ef, (D ? -0.18 : -0.08) * ef, (D ? -0.02 : -0.05) * ef, 0.30 * ef, 0]];
  });
  // Arrêt (7e vague) : il ramène le bassin sous ses mains et se redresse en inspirant (POSE_ARRET), puis souffle (POSE_SOUFFLE) :
  // genoux qui se relâchent, épaules et tête qui descendent vers ses mains, tube toujours tenu à deux mains. Valeurs non validées
  const POSE_ARRET = [0.075, -0.01, 0.004, 0, 0, -0.05, 0, 0], POSE_SOUFFLE = [0.06, 0.01, 0.045, 0.03, 0.03, 0.13, 0, 0], T_SOUFFLE = [1.1, 1.0, 0.75];
  const POSE_0 = [0, 0, 0, 0, 0, 0, 0, 0];
  const _pT0 = [0, 0, 0, 0, 0, 0, 0, 0];
  /** Pose du corps à u s du début du tirage. */
  function poseTir(u, out) {
    let k = 0;
    while (k < N_TIR - 1 && u >= TIR_T[k + 1] + F_CORPS[0] * TIR[k + 1][0]) k++;
    const d = TIR[k][0], x = (u - TIR_T[k]) / d, [A, B] = POSES_TIR[k], [f0, f1, f2, f3] = F_CORPS;
    let P = A, Q = B, w;
    if (u < TIR_T[0]) { P = POSE_0; Q = A; w = lisse((u + 0.95) / 0.9); } // il se place : genoux, poids vers la tête
    else if (k === 0 && x < 0.70) w = 0.40 * lisse(x / 0.24) - 0.14 * Math.sin(Math.PI * Math.max(0, Math.min(1, (x - 0.22) / 0.16))) ** 2 + 0.60 * lisse((x - COLLE + 0.02) / 0.32); // le tube colle : les jambes tirent, les bras se tendent ; il cède et le corps part avec lui
    else if (k === 0) { P = B; Q = POSES_TIR[1][0]; w = lisse((x - 0.70) / 0.34); }
    else if (x < f2) w = lisse((x - f0) / (f1 - f0));
    else if (k === N_TIR - 1) { P = B; Q = POSE_0; w = lisse((x - f2) / (0.97 - f2)); }
    else if (k === K_ARRET) { // il se redresse et souffle, puis se remet en place
      const v = u - TIR_T[k] - f2 * d, fin = TIR_T[k + 1] - TIR_T[k] - f2 * d + f0 * TIR[k + 1][0];
      const [a, b, c] = T_SOUFFLE; // (s : il se redresse, une fois le pied droit parti ; il souffle ; il se remet en place)
      if (v < a) { P = B; Q = POSE_ARRET; w = lisse((v - 0.25) / (a - 0.25)); } else if (v < fin - c) { P = POSE_ARRET; Q = POSE_SOUFFLE; w = lisse((v - a - 0.1) / b); } else { P = POSE_SOUFFLE; Q = POSES_TIR[k + 1][0]; w = lisse((v - fin + c) / c); }
    } else { P = B; Q = POSES_TIR[k + 1][0]; w = lisse((x - f2) / (f3 - f2)); }
    for (let i = 0; i < 8; i++) out[i] = P[i] + (Q[i] - P[i]) * w;
    return out;
  }
  /** Cap du bassin pendant le tirage : tourné vers la tête de la foreuse, d'où sort le tube. */
  const capTir = (T) => CAP_TIR * lisse((T - RC.decr + 1.1) / 1.0) * (1 - 0.6 * lisse((T - RC.decr - TIR_T[K_ARRET] - TIR[K_ARRET][0]) / 0.7) * (1 - lisse((T - RC.decr - TIR_T[K_ARRET + 1] + 0.75) / 0.7))) * (1 - lisse((T - RC.main + 1.0) / 0.95));
  /** Corps pendant le décrochage de l'overshot et le tirage : bassin vers la gauche (g, côté tête) et vers l'avant (av),
   *  descente (bas, m), talon levé du pied déchargé (rad), tronc incliné vers la gauche (lat, rad), tourné vers elle (tourne)
   *  et penché (penche). À chaque traction (poseTir), les jambes poussent et le poids passe du pied gauche au pied droit. */
  function corpsTir(T) {
    const c = _cTir, u = (a, b) => lisse((T - a) / (b - a));
    // décrochage : le poids va vers la tête avec les mains qui poussent le manchon, puis le tube ; il revient et s'avance en
    // soulevant l'overshot par-dessus les tiges, puis se replace au-dessus du tube
    c.g = 0.02 * u(RC.man0 - 0.1, RC.man) + 0.025 * u(RC.man - 0.1, RC.deg) - 0.075 * u(RC.deg + 0.05, RC.deg + 1.05) + 0.065 * u(RC.deg + 0.95, RC.deg + 1.6) - 0.035 * u(RC.decr - 0.85, RC.decr - 0.2); // (sur le pied gauche quand le droit recule, PAS_TIR)
    c.av = 0.012 * u(RC.deg, RC.deg + 0.8) - 0.012 * u(RC.deg + 1.05, RC.deg + 1.9);
    c.bas = 0.012 * u(RC.saisit - 0.6, RC.saisit) - 0.012 * u(RC.deg, RC.deg + 0.7);
    // tirage : le bassin part AVANT_TIR avant la main ; les épaules suivent 0,1 s plus tard
    const v = T - RC.decr + AVANT_TIR, B = poseTir(v, _pT0);
    c.g += B[0]; c.av += B[1]; c.av -= RECUL_T * u(RC.decr - 0.8, RC.decr) * (1 - u(RC.main - 0.8, RC.main)); c.bas += B[2]; c.talon[0] = B[6]; c.talon[1] = B[7];
    poseTir(v - 0.1, _pT0);
    c.lat = _pT0[3]; c.tourne = _pT0[4]; c.penche = _pT0[5];
    return c;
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
  /** État de la récupération à l'instant T de l'étape 5 : x des crochets de l'overshot (null : pas montré), son opacité,
   *  bout avant du tube plein le long de l'axe (null : dans le trou ou hors de l'axe), angle du tambour du treuil. */
  function etatRecup(T) {
    const r = { ov: null, a: 0, tube: null, treuil: 0, lib: 0, cote: null };
    // overshot décroché : le tambour reste où le treuil l'a laissé (il ne tourne pas porte ouverte) ; l'overshot,
    // écarté, pend au câble côté foreuse jusqu'à la fin de l'étape
    const pend = e.etape !== 4 || T < RC.rap0; // pendant le forage, il pend toujours là
    if (e.etape === 4 && T >= RC.rap0 && T < RC.ov0) { // le treuil tend le câble : l'overshot revient sur le diabolo
      const k = (T - RC.rap0) / (RC.ov0 - RC.rap0);
      r.treuil = -(X_SORTI - OV_PARQUE) / R_TAMBOUR; r.a = 1; r.lib = 1 - lisse(k);
      r.cote = { kA: Math.min(1, (1 - k) / 0.4), kS: Math.max(0, 1 - k / 0.6), tau: 0 };
      return r;
    }
    if (pend || T >= RC.deg) {
      r.treuil = -(X_SORTI - OV_PARQUE) / R_TAMBOUR;
      const dA = OV_COTE.duree;
      r.cote = pend ? { kA: 1, kS: 1, tau: 60 }
        : { kA: Math.min(1, (T - RC.deg) / dA), kS: Math.max(0, Math.min(1, (T - RC.deg - dA) / (RC.ecarte - RC.deg - dA))), tau: T - RC.ecarte };
      r.a = 1; r.lib = 1;
    }
    if (e.etape !== 4 || T < RC.ov0 || T >= RC.main) return r;
    const bout = ROD.x0 + e.tige; // bout arrière du train de tiges, dans la broche de la tête
    const lanceBas = Math.max(bout + 0.5, X_COLLET + e.profondeur - 0.07 - TUBE_L); // lance du tube posé au fond
    const u = (a, b) => lisse((T - a) / (b - a));
    if (T < RC.ov1) r.ov = mix(X_SORTI, bout, u(RC.ov0, RC.ov1));
    else if (T < RC.desc) r.ov = mix(bout, lanceBas, u(RC.ov1, RC.desc));
    else if (T < RC.acc) r.ov = lanceBas;
    else if (T < RC.mont) r.ov = mix(lanceBas, bout, u(RC.acc, RC.mont));
    else if (T < RC.sort) r.ov = mix(bout, X_SORTI, u(RC.mont, RC.sort));
    else if (T < RC.deg) r.ov = X_SORTI;
    // manchon de libération poussé : les cliquets s'ouvrent (man0 → man)
    if (T >= RC.man0 && T < RC.deg) r.lib = lisse((T - RC.man0) / (RC.man - RC.man0));
    if (T >= RC.acc && T < RC.man) r.tube = r.ov + TUBE_L; // accroché : le tube suit l'overshot
    else if (T < RC.decr) r.tube = X_SORTI + TUBE_L + DEGAGE * lisse((T - RC.man) / (RC.deg - RC.man)); // repoussé
    else r.tube = mix(X_SORTI + TUBE_L + DEGAGE, bout - X_TETE, tirage(T)); // décroché, tiré à la main
    if (T < RC.deg) {
      r.a = 1;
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
  //  S (0 → 1) : le tube tiré hors des tiges repose sur le diabolo de la rallonge du mât ; l'aide-foreur, de côté, les
  //    deux mains sur le tube, descend le bas (boîtier d'arrache-carotte) devant lui, à hauteur de taille, et le pose
  //    au plancher à l'ouest de la plateforme (F_POSE) : le tube s'appuie sur le diabolo comme une échelle ; il le
  //    descend en trois fois et l'arrête chaque fois qu'une main remonte, l'autre serrée (S_PLEIN) ;
  //  G (1 → 2) : tube appuyé (plancher et diabolo), immobile : il le lâche et descend de la plateforme (6e vague : on ne
  //    change pas de niveau le tube plein en main) ;
  //  C (2 → 3) : du plancher, il le prend vers le milieu, le soulève du diabolo et le tourne vers la porte, le bas qui
  //    glisse au plancher (F_C) ;
  //  H (3 → 4) : genoux pliés, il le prend à la hanche et se relève (le bas quitte le plancher), le tube à sa droite.
  // Jamais debout ni au-dessus de la tête (E3) : un bout repose toujours sur un appui (plancher, diabolo) jusqu'à la
  // hanche ; les mains ne portent le tube qu'en son milieu, sous les épaules. Valeurs d'aspect, non validées.
  const P_S = new THREE.Vector3(0.141, 0, 0.37); // (recalé sur le mât reculé de 16 cm, comme POSTE_T)
  // l'aide-foreur, le pied du tube posé, puis tiré (du côté de la foreuse)
  // (6e vague : bas posé au sud-ouest, tube appuyé à l'ouest de la plateforme, hors du chemin pour descendre ; à 0,2 m de
  // la rod neuve couchée au plancher, z −1,15)
  // (7e vague b : pied plus à l'est, le tube appuyé passe à 0,35 m devant l'aide-foreur au coin de la plateforme : bras
  // fléchis, il n'a plus à se pencher au-dessus du bord ; valeurs d'aspect, non validées)
  const DIR_PIED = new THREE.Vector3(0.70, 0, -1.9).normalize(); // du diabolo vers le pied du tube (horizontale)
  const R_POSE = 2.025, R_LOIN = R_POSE; // pied posé (G : il ne bouge plus) : m du diabolo, à l'horizontale
  const Y_PIED = 0.227; // pied du tube sur le plancher (dessus, SOL_PL)
  // tube descendu contre sa hanche, pied encore au plancher (F_C), milieu à l'aplomb de C_HANCHE (M_C) : penché de PENTE_C,
  // son milieu est presque à hauteur de hanche ; il n'a plus à s'accroupir pour le prendre, la hanche sert de pivot : la
  // lance descend, le pied quitte le plancher (H ; 7e vague b). Valeurs d'aspect, non validées
  const PENTE_C = 28 * Math.PI / 180, F_CZ = -0.62;
  const F_C = new THREE.Vector3(C_HANCHE.x + Math.sqrt((TUBE_L / 2 * Math.cos(PENTE_C)) ** 2 - (C_HANCHE.z - F_CZ) ** 2), Y_PIED + R_TUBE, F_CZ);
  const W_COUCHE = new THREE.Vector3(C_HANCHE.x - F_C.x, 0, C_HANCHE.z - F_C.z).normalize().multiplyScalar(Math.cos(PENTE_C)).setY(Math.sin(PENTE_C));
  const M_C = F_C.clone().addScaledVector(W_COUCHE, TUBE_L / 2);
  // tube plein (vague capte6) : couché davantage, son milieu à hauteur de cuisse ; il plie pour le prendre et le lève avec les
  // jambes de 20 cm environ, jusqu'à la hanche (28° : 5 cm seulement, le tube basculait sans lui). Valeur non validée
  const PENTE_CP = 23.5 * Math.PI / 180;
  const F_CP = new THREE.Vector3(C_HANCHE.x + Math.sqrt((TUBE_L / 2 * Math.cos(PENTE_CP)) ** 2 - (C_HANCHE.z - F_CZ) ** 2), Y_PIED + R_TUBE, F_CZ);
  const W_CP = new THREE.Vector3(C_HANCHE.x - F_CP.x, 0, C_HANCHE.z - F_CP.z).normalize().multiplyScalar(Math.cos(PENTE_CP)).setY(Math.sin(PENTE_CP));
  const M_CP = F_CP.clone().addScaledVector(W_CP, TUBE_L / 2);
  const _sW = new THREE.Vector3(), _sW2 = new THREE.Vector3(), _sAx = new THREE.Vector3(), _sC = new THREE.Vector3();
  const _sQ = new THREE.Quaternion(), _sQ2 = new THREE.Quaternion();
  const sortieBas = new THREE.Vector3(); // bas du tube à la dernière pose de sortieMat (il le regarde)
  // Bas du tube pendant S (6e vague) : sorti de la tête, il passe au-dessus du bord du mât vers la plateforme (B_1), puis
  // devant l'aide-foreur, reculé de côté, à hauteur de taille (B_2 : jamais sous son menton), et descend au sud-ouest
  // (B_3) jusqu'au plancher (F_POSE). Le tube glisse sur le diabolo vers son bout côté plateforme (A_1). Points vérifiés
  // hors navigateur contre le décor (essais v6-stm-mat/decor-tube.mjs : bord du mât, support rouge, haut du tube sous
  // 4,12 m) ; valeurs d'aspect, non validées
  const B_1 = new THREE.Vector3(0.15, 1.80, 0.62), B_2 = new THREE.Vector3(-0.04, 1.36, 0.22), B_3 = new THREE.Vector3(-0.08, 0.80, -0.45);
  // (tube vide, 5e vague : son bas monte plus loin de son visage ; il passait à 25 cm de ses yeux, l'avant-bras gauche devant)
  const B_1V = new THREE.Vector3(0.12, 1.84, 0.76);
  const X_DIABOLO = -0.899; // sommet du diabolo (repère sim)
  // appui du tube appuyé sur le diabolo : sur l'arête du flasque côté plateforme (z 0,92–0,93, dessus y 2,716), axe A1_DY
  // au-dessus de l'axe des tiges (6e vague b : le tube entrait de 2 cm dans le flasque ; contact ≤ 0,5 cm, mesuré hors
  // navigateur contre le maillage « Rallonge », essais v6b-stm-mat/diabolo.mjs ; valeurs d'aspect, non validées)
  const A1_DX = -0.02, A1_DY = 0.024, A1_Z = 0.93;
  // Diabolo vu par le tube (relevé sur le maillage « Rallonge », essais v6b-stm-mat/profil.mjs) : axe horizontal (z) en
  // (DIAB.x, DIAB.y) ; flasques de rayon 0,041 (z 0,935–0,985 et 1,14–1,20), corps de 0,030 entre les deux. Pendant S,
  // quand le tube penché passe sur le flasque, l'appui monte juste assez pour que le tube y repose sans y entrer (contact
  // ≤ TOL_D) : sans cela, il y entrait de 2 cm (6e vague b ; valeurs non validées)
  const DIAB = { x: -0.925, y: 2.675, segs: [[0.935, 0.985, 0.041], [0.985, 1.14, 0.030], [1.14, 1.20, 0.041]] }, TOL_D = 0.004;
  const _gW = new THREE.Vector3(), _gP = new THREE.Vector3(), _gA = new THREE.Vector3();
  /** Garde (m) de l'axe du tube qui passe par b et a contre le diabolo (près de a). */
  function gardeDiabolo(b, a) {
    _gW.subVectors(a, b).normalize();
    let g = 1;
    for (let j = -15; j <= 15; j++) {
      _gP.copy(a).addScaledVector(_gW, 0.012 * j);
      const r = Math.hypot(_gP.x - DIAB.x, _gP.y - DIAB.y);
      for (const [z0, z1, rho] of DIAB.segs) g = Math.min(g, Math.hypot(Math.max(0, r - rho), Math.max(0, z0 - _gP.z, _gP.z - z1)));
    }
    return g;
  }
  /** Appui a relevé (verticale) du moins possible pour que le tube, de b à a, repose sur le diabolo sans y entrer. */
  function surDiabolo(b, a) {
    if (gardeDiabolo(b, a) >= R_TUBE - TOL_D) return a;
    let lo = 0, hi = 0.08;
    for (let it = 0; it < 10; it++) { const m = (lo + hi) / 2; if (gardeDiabolo(b, _gA.copy(a).setY(a.y + m)) < R_TUBE - TOL_D) lo = m; else hi = m; }
    return a.setY(a.y + hi);
  }
  const A_1 = new THREE.Vector3(); // appui du tube sur le diabolo quand le bas touche le plancher
  const F_POSE = new THREE.Vector3(), F_LOIN = new THREE.Vector3(), W_LOIN = new THREE.Vector3();
  const _sA = new THREE.Vector3(), _sA0 = new THREE.Vector3();
  const cheminBas = courbe([new THREE.Vector3(), B_1, B_2, B_3, F_POSE]);
  /** Bas du tube pendant S (k : 0 → 1, déjà adouci), du bout des tiges (cax) au plancher ; vide : tube vide (B_1V). */
  function basS(k, cax, out, vide = false) {
    cheminBas.points[0].copy(cax); cheminBas.points[1] = vide ? B_1V : B_1;
    return cheminBas.getPoint(k, out);
  }
  // C (7e vague b) : le pied du tube reste d'abord où il est posé (le tube pivote dessus, la lance va vers la porte), puis
  // glisse un peu (K_PIED) jusqu'à F_C ; le tube se couche un peu après avoir commencé à tourner (K_EL)
  const K_EL = 0.3, K_PIED = 0.3;
  /** Direction (azimut, pente) du tube et avancement de son pied pendant C (k : 0 → 1), de (a2, e2) à W_COUCHE. */
  const tourneC = (k, a2, e2, out, W = W_COUCHE, pente = PENTE_C) => { // (W_CP, PENTE_CP : tube plein)
    let a3 = Math.atan2(W.z, W.x); a3 += Math.round((a2 - a3) / (2 * Math.PI)) * 2 * Math.PI;
    out.az = a2 + (a3 - a2) * lisse(k); out.el = e2 + (pente - e2) * lisse((k - K_EL) / (1 - K_EL)); out.pied = lisse((k - K_PIED) / (1 - K_PIED));
    return out;
  };
  const _tC = { az: 0, el: 0, pied: 0 };
  /** Appui du tube sur le diabolo pendant S (k : 0 → 1) : du point de l'axe au-dessus du diabolo vers son flasque. */
  function appuiS(k, out) {
    _sA0.copy(_sAx).multiplyScalar((X_DIABOLO - _r0.x) / _sAx.x).add(_r0); // axe des tiges au-dessus du diabolo
    A_1.set(_sA0.x + A1_DX, _sA0.y + A1_DY, A1_Z);
    // pied du tube au plancher : posé (F_POSE), puis tiré (F_LOIN), sur la droite qui part du diabolo
    F_POSE.copy(A_1).addScaledVector(DIR_PIED, R_POSE).setY(Y_PIED + R_TUBE);
    F_LOIN.copy(A_1).addScaledVector(DIR_PIED, R_LOIN).setY(Y_PIED + R_TUBE);
    surDiabolo(F_POSE, A_1); // (posé sur le flasque, pas dedans, quelle que soit la direction du pied)
    W_LOIN.subVectors(A_1, F_LOIN).normalize();
    return out.lerpVectors(_sA0, A_1, lisse(Math.min(1, k / 0.6)));
  }
  /** Avancement de la prise à la hanche (H, s de 3 à 4) : le tube, arrêté contre sa hanche, le temps que la gauche change de
   *  prise (S_REPRISE), puis il se relève, puis il s'arrête. */
  const kH = (s) => lisse((s - 3.3) / 0.67), kHV = (s) => lisse((s - 3) / 0.76); // (kHV : tube vide, la gauche a déjà changé de prise)
  // Tube plein pris à la hanche (vague capte6 ; s de RC.couche, H_P.D s en tout) : le pied du tube encore au plancher, la gauche
  // change de prise (gauche), puis la droite glisse vers l'avant jusqu'au point d'équilibre (droite) ; il soulève un peu
  // (essai, ESSAI_H du chemin : le pied quitte le plancher), s'arrête, laisse le tube osciller (BASCULE_H) et trouve
  // l'équilibre, puis se relève avec les jambes (leve). Bouts sous 0,8 m/s, jamais plus bas que l'horizontale. Durées et ampleurs :
  // valeurs non validées
  const H_P = { gauche: [0.05, 0.65], droite: [0.65, 1.1], essai: [1.3, 1.8], leve: [2.3, 4.5], D: 5.1 }, ESSAI_H = 0.28, BASCULE_H = 0.035;
  const kHP = (s) => { const u = (s - 3) * H_P.D, [a, b] = H_P.essai, [c, d] = H_P.leve; return ESSAI_H * lisse((u - a) / (b - a)) + (1 - ESSAI_H) * lisse((u - c) / (d - c)); };
  const basculeH = (s) => { const u = (s - 3) * H_P.D - H_P.essai[0] - 0.15; return u <= 0 ? 0 : BASCULE_H * Math.sin(2 * Math.PI * u / 1.1) * lisse(u / 0.3) * (1 - lisse((u - 0.7) / 1.0)); }; // (rad, + : lance plus haute)
  /** Tube au mât à l'avancement s (0 : dans l'axe, après horsTiges ; 4 : à la hanche, au départ du portage) : centre
   *  c et orientation q (comme tubeEn) ; bas du tube dans sortieBas ; F : découpage de S (S_PLEIN ou S_VIDE). */
  function sortieMat(s, c, q, F = S_PLEIN) {
    _sAx.set(1, 0, 0).applyQuaternion(_rq0); // axe des tiges (vers le collet) ; _r0 : milieu du tube sur le diabolo
    if (s < 3) {
      const kb = basK(s, F);
      appuiS(kb, _sA);
      let kPose = 1; // (le bord du boîtier touche le plancher : centre du bout à R·cos(pente) du plancher)
      if (s < 1) { basS(kb, _sC.copy(_r0).addScaledVector(_sAx, TUBE_L / 2), sortieBas, F === S_VIDE); kPose = lisse((kb - K_BAS[3]) / (1 - K_BAS[3])); }
      else if (s < 2) sortieBas.lerpVectors(F_POSE, F_LOIN, lisse(s - 1)); // appuyé, immobile (F_LOIN = F_POSE)
      if (s < 1) surDiabolo(sortieBas, _sA); // (sur le flasque, pas dedans : 6e vague b)
      if (s < 2) _sW.subVectors(_sA, sortieBas).normalize(); // appuyé sur le diabolo
      else { // soulevé du diabolo (au-dessus du flasque), tourné vers la porte autour de son pied, puis descendu
        const k = s - 2;
        tourneC(k, Math.atan2(W_LOIN.z, W_LOIN.x), Math.asin(W_LOIN.y), _tC, ...(F === S_VIDE ? [] : [W_CP, PENTE_CP]));
        const az = _tC.az, el = _tC.el + LEVE * Math.sin(Math.PI * Math.min(1, k / 0.3));
        _sW.set(Math.cos(el) * Math.cos(az), Math.sin(el), Math.cos(el) * Math.sin(az));
        sortieBas.lerpVectors(F_LOIN, F === S_VIDE ? F_C : F_CP, _tC.pied);
      }
      sortieBas.y -= R_TUBE * (1 - Math.sqrt(1 - _sW.y * _sW.y)) * kPose;
      c.copy(sortieBas).addScaledVector(_sW, TUBE_L / 2);
      return q.setFromUnitVectors(_sAx, _sW2.copy(_sW).negate()).multiply(_rq0);
    }
    // H : le tube tourne autour de son milieu jusqu'à l'orientation du portage (bout de la lance vers la porte)
    if (F !== S_VIDE) { // (tube plein : kHP ; il oscille autour de son milieu quand le pied quitte le plancher, basculeH)
      const k = kHP(s);
      _sQ2.setFromUnitVectors(_sAx, _sW2.copy(W_CP).negate()).multiply(_rq0);
      q.slerpQuaternions(_sQ2, _rI.identity(), k).premultiply(_sQ2.setFromAxisAngle(_sW2.set(0, 0, 1), -basculeH(s)));
      c.lerpVectors(M_CP, C_HANCHE_P, k);
      sortieBas.copy(c).addScaledVector(_sW.set(1, 0, 0).applyQuaternion(q), TUBE_L / 2);
      return q;
    }
    _sQ2.setFromUnitVectors(_sAx, _sW2.copy(W_COUCHE).negate()).multiply(_rq0);
    const kh = F === S_VIDE ? kHV(s) : kH(s);
    q.slerpQuaternions(_sQ2, _rI.identity(), kh);
    c.lerpVectors(M_C, C_HANCHE, kh); // (il se relève)
    sortieBas.copy(c).addScaledVector(_sW.set(1, 0, 0).applyQuaternion(q), TUBE_L / 2);
    return q;
  }
  // S main après main (tube plein : 45 kg ; il n'est jamais tenu d'une seule main pendant qu'il bouge) : le tube descend en
  // trois fois (K_PLEIN ; tube vide : quatre, K_BAS : bas aux avancements du chemin) ; entre deux, il est arrêté, une main serrée
  // pendant que l'autre remonte le long du tube, puis l'inverse. Le tube vide, chemin inverse : monté en quatre fois, reprises avant la dernière
  // montée dans l'axe, plus lente. Durées (s) : descente, reprise gauche, reprise droite, descente… (S_VIDE : à rebours).
  // Places des mains le long du tube (m du bas) après chaque reprise : X_PG et X_VG (gauche), X_PD et X_VD (droite, toujours plus bas) : à
  // portée du corps, entre la taille et l'épaule (relevé geoS.mjs). Valeurs non validées
  const K_BAS = [0, 0.5, 0.68, 0.85, 1];
  const decoupeS = (d) => { const D = d.reduce((a, x) => a + x, 0), t = [0]; for (const x of d) t.push(t[t.length - 1] + x / D); return { D, t }; };
  // Tube plein (6e vague) : trois descentes lentes, le corps en contrepoids, et trois gestes différents entre elles : la gauche passe
  // par-dessus la droite ; les deux mains glissent, fermées, l'une après l'autre, pendant qu'il fait un pas de côté ; le bas au plancher,
  // accroupi, il se relève, les deux mains qui remontent ensemble le long du tube. (Avant : le bas descendait de 0,6 m en 1,3 s, puis
  // quatre fois le même geste.) La 4e descente est vide (K_PLEIN).
  const K_PLEIN = [0, 0.5, 0.75, 1, 1];
  // (7e vague : 1re descente en 5,6 s au lieu de 3,6 : le tube sort au-dessus du bord du mât, à hauteur d'épaule, puis il le freine
  // jusqu'à la hanche en plus de 2,5 s, à vitesse presque égale, F_SORT ; valeurs non validées)
  const S_PLEIN = decoupeS([5.6, 0.65, 0.42, 1.82, 0.5, 0.45, 1.9, 0.5, 0.45, 0.02]), F_SORT = [0.30, 0.36, 0.30];
  // Pas pendant S (tube plein, suite de PAS_TIR, mêmes colonnes) : un vrai pas en arrière du pied droit, le gauche se tourne vers la porte et
  // se pose devant : pieds décalés de 40 cm avant que le tube descende ; il le freine sur la jambe avant, genou plié. Puis il suit le tube
  // et finit pieds côte à côte, là où l'allure les attend (RC.sol). Valeurs non validées
  const PAS_S = [[0.35, 0.6, 1, 0.13, 0.08, -0.75], [1.2, 0.62, 0, 0.0, 0.29, -1.15], [2.05, 0.5, 1, 0.29, 0.0, -1.0],
    [6.75, 0.75, 1, 0.02, -0.07, -1.45], [8.55, 0.6, 0, -0.198, 0.16, -1.55], [9.3, 0.6, 1, -0.24, -0.099, -1.57]];
  PAS_PLEIN = [...PAS_TIR, ...PAS_S.map(([a, ...P]) => [D_TIR + a, ...P])];
  // (tube vide, vague capte6 : trois poussées de tout le corps au lieu de quatre petites levées, une vraie reprise des mains
  // entre deux ; K_VIDE : bas du tube sur son chemin ; X_VG, X_VD : places des mains, de la dernière poussée à la première)
  const S_VIDE = decoupeS([2.6, 0.62, 0.4, 1.9, 0.55, 0.45, 1.7]);
  const K_VIDE = [0, 0.5, 0.76, 1], X_VG = [0.13, 0.68, 1.42], X_VD = [0.23, 0.48, 1.10];
  /** Avancement du bas du tube sur son chemin (0 → 1) à l'avancement s de S : en quatre fois, arrêté pendant les reprises. */
  function basK(s, F) {
    if (F === S_VIDE) {
      for (let j = 0; j < 3; j++) { const a = F.t[3 * j], b = F.t[3 * j + 1]; if (s < b) return K_VIDE[j] + (K_VIDE[j + 1] - K_VIDE[j]) * trapeze((s - a) / (b - a), 0.3); }
      return 1;
    }
    const K = K_PLEIN;
    for (let j = 0; j < 4; j++) {
      const a = F.t[3 * j], b = F.t[3 * j + 1], x = (s - a) / (b - a);
      // (tube plein sorti du mât : en deux temps, il passe le bord du mât et cherche l'équilibre, puis il le descend devant lui)
      if (s < b) return K[j] + (K[j + 1] - K[j]) * (F === S_PLEIN && j === 0 ? F_SORT[0] * lisse(x / F_SORT[1]) + (1 - F_SORT[0]) * trapeze((x - F_SORT[2]) / (1 - F_SORT[2]), 0.25) : trapeze(x, F === S_PLEIN ? 0.35 : 0.24));
    }
    return 1;
  }
  // genoux pliés (×PLIE) au bas de chaque descente (tube plein) ; tube vide : pliés avant chaque montée, les jambes poussent
  // avant les bras. Valeurs non validées
  const PLIE_S = [[0.75, 1.0, 2.0, 0.8], [1.15, 1.25, 1.45]]; // (tube plein : accroupi pour poser le bas, 24 cm ; il se relève à demi, et finit en lâchant le tube ; tube vide : une par poussée, de la dernière à la première)
  function plieS(s, plein) {
    const t = (plein ? S_PLEIN : S_VIDE).t, A = PLIE_S[plein ? 0 : 1];
    if (!plein) { // les jambes poussent d'abord : pliées au départ, tendues aux trois quarts de la poussée ; il se rabaisse en reprenant le tube
      for (let j = 2; j >= 0; j--) {
        const a = t[3 * j], b = t[3 * j + 1];
        if (s > b) return A[j] * (j < 2 ? lisse((t[3 * j + 3] - s) / (t[3 * j + 3] - b)) : 1);
        if (s >= a) return A[j] * (1 - lisse((b - s) / (b - a) / 0.75));
      }
      return 0;
    }
    for (let j = 0; j < 4; j++) {
      const a = t[3 * j], b = t[3 * j + 1], x = (s - a) / (b - a);
      // (2e tronçon : le bas du tube passe devant ses cuisses ; genoux pliés seulement une fois le tube passé, tendus avant qu'il repasse)
      if (plein && j === 3) break;
      if (s < b) return A[j] * lisse(j === 1 ? (x - 0.45) / 0.55 : plein ? (j ? x / 0.92 : (x - 0.25) / 0.7) : j === 3 ? x : j ? (x - 0.35) / 0.65 : (x - 0.5) / 0.5);
      if (j < 3 && s < t[3 * j + 3]) { const c = plein && j === 1 ? (b + t[5]) / 2 : b; return mix(A[j], plein && j === 2 ? A[3] : 0, lisse((s - c) / (t[3 * j + 3] - c))); } // (tube plein, 2e : il se relève une fois la gauche remontée)
    }
    return A[3];
  }
  const LEVE = 0.025; // rad : il soulève un peu le tube en le sortant du diabolo (valeur d'aspect)
  /** Avancement de la sortie au mât à l'instant T de l'étape 5 : 0 → 4 (tube plein), puis 4 → 0 (tube vide). */
  function sMat(T) {
    const seg = (a, b) => Math.max(0, Math.min(1, (T - a) / (b - a)));
    if (T < RC.bas) return T < RC.sol ? seg(RC.main, RC.sol) : T < RC.dresse ? 1 + seg(RC.sol, RC.dresse) : T < RC.couche ? 2 + seg(RC.dresse, RC.couche) : 3 + seg(RC.couche, RC.bas);
    if (T < RC.vCouche) return T < RC.vPrise ? 4 - 0.24 * seg(RC.vide, RC.vPrise) : 3.76 - 0.76 * seg(RC.vPrise, RC.vCouche); // (la gauche change de prise, tube à la hanche, puis il pose le bas d'un trait)
    return T < RC.vDresse ? 3 - seg(RC.vCouche, RC.vDresse) : T < RC.vSol ? 2 - seg(RC.vDresse, RC.vSol) : 1 - seg(RC.vSol, RC.axe);
  }
  // il plie les genoux, dos droit, quand le bout du tube quitte le plancher (ou s'y pose) ; valeurs non validées
  const PLIE = 0.12, PENCHE = 0.1;
  const K_HANCHE = 1.15, K_BAS_H = 0.25; // genoux pliés (×PLIE : 14 cm en arrivant, la gauche change de prise ; puis 17 cm, pour soulever) pour prendre à la hanche le tube penché, pied au plancher (valeurs non validées)
  const K_HANCHE_V = 1.4; // (tube vide ; valeur non validée)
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
    if (r.cote) { // du col du diabolo au haut de l'overshot qui pend (repère du mât)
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
    // tête du tube plein tenue par l'overshot : lance tirée, verrous repliés ; sinon (et tube vide) verrous ouverts
    poserTete(0, verrousReplies(T));
    poserTete(1, 0);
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
      if (T < RC.bas) { horsTiges(mMat, bout - X_TETE); sortieMat(sMat(T), _rc, _rq); } // bas au plancher, tiré, puis à la hanche
      else if (T < RC.arr) { const P = portage(T); _rc.copy(P.c); _rq.setFromAxisAngle(HAUT_Y, P.th); } // contre la hanche
      else vidage.table.pose(vidage.table.sPlein(T - RC.arr), _rc, _rq); // basculé, enfilé dans le Y, lance montée sur la caisse
      tubeEn(tubePlein, _rc, _rq);
    }
    if (tubePlein.visible) recupVu.tube = tubePlein;
    // tube vide : sur la table, rapporté, remis dans l'axe, glisse dans les tiges
    if (T < RC.enfile) {
      tubeVide.visible = true;
      if (T < RC.dep) tubeEn(tubeVide, vidage.table.pose(T < RC.arr ? -1 : vidage.table.sVide(T - RC.arr), _rc, _rq), _rq); // sur la caisse, puis soulevé (pose-table.js)
      else if (T < RC.vide) { const P = portage(T); tubeEn(tubeVide, P.c, _rq.setFromAxisAngle(HAUT_Y, P.th)); }
      else if (T < RC.axe) { horsTiges(mMat, bout - X_TETE); sortieMat(sMat(T), _rc, _rq, S_VIDE); tubeEn(tubeVide, _rc, _rq); }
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
  // il surveille la foreuse de l'extérieur, devant la porte. À l'étape 5, tout arrêté, il entre, dévisse la swivel, la
  // porte au support rouge et la visse sur la rod neuve (SW) ; le foreur lui fait signe de sortir avant le treuil ; le treuil arrêté (tube intérieur sorti sur le diabolo), il
  // rentre, décroche l'overshot, tire le tube intérieur plein à la main (une main après l'autre) jusqu'à ce qu'il
  // sorte de la tête, le soulève du mât, le descend à plat devant lui, se baisse dessous et le prend sur son épaule
  // droite (sans le lever au-dessus de sa tête), le porte par la porte jusqu'à la table à carottes et l'y pose ; il
  // rapporte le tube vide sur l'épaule gauche, se baisse dessous pour le reprendre devant lui, le remet dans l'axe
  // et le laisse glisser dans les tiges. La tête restée avancée (mandrin ouvert, serre-tiges fermé), il va prendre la
  // rod swivel sur le support rouge, la porte jusqu'au mât, pose d'abord le bout swivel sur le diabolo du guide, entre
  // le bout mâle dans la tête et la tige forée et la visse à la main ; le foreur lui fait signe de sortir ; porte
  // fermée et verrouillée, le foreur serre le joint à la rotation et la tête recule le long de la rod swivel. Sa pose
  // ne dépend que de l'étape et du temps de l'étape.
  const attente = equipeAttendue(compiler); // (foreur et aide-foreur : là dès la première image)
  const aide = creerPersonnage({ nom: 'aide-foreur', t2: true, lampe: qualite.niveau === 'haute', mobile: qualite.niveau === 'basse', compiler: attente.compiler });
  vivant.add(aide.objet);
  const PLATEFORME = { x0: -0.4, x1: 1.47, z0: -0.16, z1: 0.6, y: 0.459 };
  const SOL_PL = 0.227; // dessus du plancher de bois
  // hauteur du sol sous un pied : la marche de la plateforme est adoucie sur 0,18 m (le pied qui la franchit descend
  // ou monte peu à peu au lieu de sauter de 0,23 m d'une image à l'autre)
  const solAide = (x, z) => {
    const dx = Math.max(PLATEFORME.x0 - x, 0, x - PLATEFORME.x1), dz = Math.max(PLATEFORME.z0 - z, 0, z - PLATEFORME.z1);
    return mix(PLATEFORME.y, SOL_PL, lisse(Math.hypot(dx, dz) / 0.18));
  };
  // (marche nette, pour les pieds : allure les pose sur ce qui est le plus haut sous la semelle et garde le pied levé
  // au-dessus du bord ; personnage.js solPied)
  solAide.dur = (x, z) => (x >= PLATEFORME.x0 && x <= PLATEFORME.x1 && z >= PLATEFORME.z0 && z <= PLATEFORME.z1 ? PLATEFORME.y : SOL_PL);
  const POSTE_E = new THREE.Vector3(0.52, 0, 0.40); // devant l'émerillon ; surveillance en forage
  // (z 0,42 et non 0,47 : à 0,47, la place prévue du dernier pas passait le bord avant de la plateforme ; le pied visait le
  // plancher, puis repartait en arrière, et il s'arrêtait en grand écart ; c'est le bassin qui s'avance, AVANCE_T)
  const POSTE_T = new THREE.Vector3(0.161, 0, 0.42); // derrière la tête : overshot, tirage du tube
  const CAP_VEILLE = 0.35; // cap (rad) tourné vers la tête et le front ; 0 : face à l'axe des tiges (+z)
  // portage : le tube passe contre la hanche, du côté −z du corps (axe du tube à PORT_H du milieu du bassin : le tube
  // touche le couvre-tout sans y entrer, mesuré sur le maillage ; valeur d'aspect, non validée)
  const PORT_H = 0.225;
  // à côté du tube (th : angle du tube autour de la verticale, 0 : axe x), sans entrer dans la table (bord adouci sur
  // environ 0,1 m : pas de coude dans son trajet)
  const porteur = (c, out, th = 0) => {
    const z = c.z + PORT_H * Math.cos(th) + 1.3;
    return out.set(c.x + PORT_H * Math.sin(th), 0, -1.3 + (z + Math.sqrt(z * z + 0.01)) / 2);
  };
  const P_H = porteur(C_HANCHE, new THREE.Vector3()); // à côté du tube couché vers la porte : il le prend à la hanche
  // tube couché, encore penché (plus de 20°) : il s'en tient un peu plus loin (bassin à 15 cm de l'axe au moins) et ne
  // s'en approche qu'en le prenant à la hanche ; valeur non validée (6e vague : 14 cm, sa cuisse loin du tube penché)
  const P_C = P_H.clone().add(new THREE.Vector3(0, 0, 0.14)), L_PC = 0.14;
  const POSTE_A = porteur(ARRIVEE, new THREE.Vector3()); // devant la table, le tube à la hanche
  /** Centre du tube vide couché au bord de la caisse (vidage-carotte.js). */
  const _cV = new THREE.Vector3(), _qV = new THREE.Quaternion();
  const cVide = () => vidage.poseTable(0, _cV, _qV);
  // pose dans la bracket par bascule, puis prise du tube vide (RC.arr → RC.dep) : pose-table.js. Pas comptés à la table
  // ramenés au total d'avant la vague 4 (8,33 m) : la parité des pieds au mât, ensuite, ne change pas
  const D_TABLE = 8.3317;
  // (pas comptés pendant le portage : longueurs du chemin d'avant, pour que la parité des pieds, ensuite, ne change pas)
  const L_ALLER = 4.5619, L_RETOUR = 4.5619;
  // Portage à la hanche (RC.bas → RC.arr : tube plein, à sa droite ; RC.dep → RC.vide : tube vide, à sa gauche). Le
  // tube suit son chemin (ALLER, RETOUR) dans l'axe de la marche : il tourne avec le corps (pas de marche en crabe),
  // sauf aux deux bouts, où il revient dans l'axe x comme le laissent le mât et la table. Vitesse de croisière : MARCHE_PLEIN
  // avec le tube plein, MARCHE_VIDE avec le tube vide (portage-hanche.js) ; durées tirées des longueurs, quel que soit le
  // départ ou l'arrivée. Valeurs d'aspect, non validées.
  const D_ALLER = L_ALLER / MARCHE_PLEIN.v + MARCHE_PLEIN.r, D_RETOUR = L_RETOUR / MARCHE_VIDE.v + MARCHE_VIDE.r;
  const PORTAGE = { c: new THREE.Vector3(), th: 0, k: 0, aller: true }, _pT = new THREE.Vector3();
  /** Portage à l'instant T : centre du tube c, angle th (autour de la verticale, 0 : axe x), avancement k (0 → 1). */
  function portage(T) {
    const aller = T < RC.dep, ch = aller ? ALLER : RETOUR;
    const k = aller ? marche(T, RC.bas, RC.arr, MARCHE_PLEIN.r) : marche(T, RC.dep, RC.vide, MARCHE_VIDE.r);
    ch.getPointAt(k, PORTAGE.c);
    ch.getTangentAt(Math.min(0.999, Math.max(0.001, k)), _pT);
    PORTAGE.th = aller ? Math.atan2(_pT.z, -_pT.x) : Math.atan2(-_pT.z, _pT.x); PORTAGE.k = k; PORTAGE.aller = aller;
    return PORTAGE;
  }
  // milieu de la porte ouverte de la clôture (décor : x ≈ −2,99, ouverte de z −0,87 à 0,13) : il la regarde en y passant
  const PORTE_M = new THREE.Vector3(-2.99, 1.3, -0.37);
  const TOUR = 0.7; // pas sur place par radian tourné (m) : un pas pour 45° environ (valeur non validée)
  const DEMI = Math.PI / 2;
  // au mât (sortieMat) : vers P_S en se tournant vers la porte (S), s'y tourne vers le tube qu'il tire (G), marche vers
  // P_C en le tournant vers la porte (C), P_H (à la hanche) ; de POSTE_T à P_S il recule un peu (P_R) en se tournant :
  // le bas du tube descend devant lui ; il recule d'un pas en biais (P_R, vers la tête et la paroi) pendant que le bas
  // passe devant lui, et l'a fini à Q_S de S (valeurs d'aspect)
  const P_R = new THREE.Vector3(0.26, 0, 0.28), Q_S = 0.56;
  // (tube vide : il est revenu derrière la tête avant que le tube soit dans l'axe, à O_S de la fin de la dernière montée ;
  // sinon son dernier pas, lancé, passe le bord de la plateforme et le bassin descend pendant qu'il monte le tube dans
  // l'axe ; valeur d'aspect, posteMat)
  const O_S = 0.42;
  const CH_S = courbe([POSTE_T, P_R, P_S]);
  // tube tiré (G) : il se tourne un peu vers lui (TOURNE_D, rad), les deux mains à sa portée ; valeur non validée
  const TOURNE_D = 0.35;
  // pas comptés (G + C du tube plein ; tube vide, de la hanche à P_S) : mêmes totaux qu'au commit 8f1a0c1 (2,422 m et
  // 4,247 m), pour que la marche en aval (rod swivel) parte du même pied ; répartis au prorata des gestes
  const PAS_GC = 2.4224, PAS_VID = 4.2466;
  const L_S = CH_S.getLength(), L_GC = TOUR * TOURNE_D + P_S.distanceTo(P_C) + TOUR * TOURNE_D + L_PC;
  const L_D = TOUR * TOURNE_D * PAS_GC / L_GC, L_C = PAS_GC - L_D;
  // tube vide (chemin inverse) : il le porte à la hanche gauche vers le mât, le pied du tube qui glisse au plancher
  // devant lui, se tourne vers le tube en montant sur la plateforme (P_S) pendant que la lance monte sur le diabolo
  // (TOURNE_VC), puis pousse le pied du tube vers le mât (G à rebours)
  const TOURNE_VC = Math.PI - TOURNE_D;
  const L_VR = L_PC + P_C.distanceTo(P_S) + TOUR * TOURNE_VC + TOUR * TOURNE_D;
  const L_V = (L_PC + P_C.distanceTo(P_S) + TOUR * TOURNE_VC) * PAS_VID / L_VR, L_W = PAS_VID - L_V;
  /** Avancement (0 → 1) à vitesse constante entre deux rampes (R : part de chaque rampe) : marche moins pressée au
   *  milieu qu'avec lisse, départ et arrêt sans à-coup. */
  const trapeze = (x, R = 0.3) => { x = Math.max(0, Math.min(1, x)); const v = 1 / (1 - R); return x < R ? v * x * x / (2 * R) : x > 1 - R ? 1 - v * (1 - x) ** 2 / (2 * R) : v * (x - R / 2); };
  // Au mât, 6e vague (posteMat, avancement s de sortieMat ; P_R, P_S, CH_S ne donnent plus que les totaux de pas) :
  //  S : il recule de côté (PM_R) en se tournant vers la porte : le bas du tube passe devant lui à hauteur de taille,
  //    jamais sous son menton ; puis il suit le tube jusqu'au coin de la plateforme (PM_S), les deux mains dessus ;
  //  G : le tube appuyé, il le lâche et descend au plancher à côté de lui (PM_0), face au tube (CAP_M0) ;
  //  C : il le reprend et le tourne vers la porte en marchant à côté de son milieu (écart E_C), jusqu'à P_C ;
  //  H : il s'approche en le prenant à la hanche (P_H).
  // Il tourne avec les pieds, lentement (cap réparti sur S, puis sur G et C) ; valeurs d'aspect, non validées
  const PM_R = new THREE.Vector3(0.14, 0, 0.09), PM_S = new THREE.Vector3(-0.2, 0, 0.02); // (PM_R : la gauche atteint le tube plus haut que la droite)
  const CAP_R = 0.76, K_PMS = 0.4; // part du quart de tour faite en PM_R ; part du chemin vers PM_S faite à la fin de la 2e descente, une fois le bas du tube passé devant ses cuisses (le reste à la 3e)
  // C dans le repère du pied du tube (7e vague b) : il marche à côté du tube, à E_C de son axe, du tiers bas (A_C0) à son
  // milieu, pendant que le tube tourne et descend ; face à la porte (tube plein : le tube finit à sa droite, contre la
  // hanche, sans qu'il ait à tourner) ; le tube ne passe jamais sur lui. Loin du coin de la plateforme (essai geoD.mjs)
  const _pmA = new THREE.Vector3(X_DIABOLO - 0.02, 2.72, 0.93), _pmF = _pmA.clone().addScaledVector(DIR_PIED, R_POSE).setY(Y_PIED + R_TUBE);
  const _pmW = _pmA.clone().sub(_pmF).normalize(), _pmV = new THREE.Vector3(), _pmT = { az: 0, el: 0, pied: 0 };
  const AZ_2 = Math.atan2(_pmW.z, _pmW.x), EL_2 = Math.asin(_pmW.y);
  const A_C0 = 0.44, E_C = [0.33, 0.29, -0.02], K_AC = [0.1, 0.2]; // (E_C : écart au début, à la fin, en plus au milieu, tube plein ; K_AC : tube vide, plein ; tube vide, il en reste plus près et y arrive plus tard : bras fléchis ; valeurs non validées)
  // (tube vide, vague capte6 : à mesure que le tube se dresse, il avance dessous, là où l'axe du tube passe H_CV m au-dessus du bout posé,
  // à DEV_CV m près (tube appuyé, tube couché) ; et plus près de lui ; valeurs non validées)
  const H_CV = 0.9, DEV_CV = [-0.18, -0.12], E_CV = [0.27, 0.29];
  const CAP_C0 = -1.75, CAP_HV = 0.9; // cap (rad) quand il reprend le tube, un peu vers lui ; part du demi-tour faite en H (tube vide)
  /** Place (out) et cap de l'aide-foreur pendant C (k : 0 → 1). */
  function placeC(k, plein, out) {
    if (plein) { // (tube plein : fin de C plus couchée, PENTE_CP)
      tourneC(k, AZ_2, EL_2, _pmT, W_CP, PENTE_CP);
      const ux = Math.cos(_pmT.az), uz = Math.sin(_pmT.az), a = mix(A_C0, TUBE_L / 2 * Math.cos(PENTE_CP), lisse((k - K_AC[1]) / (1 - K_AC[1]))), e = mix(E_C[0], E_C[1], lisse(k)) + E_C[2] * Math.sin(Math.PI * k);
      out.set(mix(_pmF.x, F_CP.x, _pmT.pied) + a * ux + e * uz, 0, mix(_pmF.z, F_CP.z, _pmT.pied) + a * uz - e * ux);
      return mix(CAP_C0, -DEMI, lisse(k));
    }
    tourneC(k, AZ_2, EL_2, _pmT);
    const ux = Math.cos(_pmT.az), uz = Math.sin(_pmT.az), km = lisse(k), kA = K_AC[plein ? 1 : 0];
    const E = plein ? E_C : E_CV, a = plein ? mix(A_C0, TUBE_L / 2 * Math.cos(PENTE_C), lisse((k - kA) / (1 - kA))) : H_CV / Math.tan(_pmT.el) + mix(DEV_CV[0], DEV_CV[1], km), e = mix(E[0], E[1], km) + (plein ? E_C[2] : -0.05) * Math.sin(Math.PI * k);
    out.set(mix(_pmF.x, F_C.x, _pmT.pied) + a * ux + e * uz, 0, mix(_pmF.z, F_C.z, _pmT.pied) + a * uz - e * ux);
    return plein ? mix(CAP_C0, -DEMI, km) : mix(CAP_C0, -3 * DEMI + CAP_HV, trapeze(k, 0.25));
  }
  const PM_0 = new THREE.Vector3(), P_CF = new THREE.Vector3(); // place au pied de la plateforme, à côté du tube appuyé ; fin de C
  placeC(0, true, PM_0); placeC(1, true, P_CF);
  const PM_0V = new THREE.Vector3(); placeC(0, false, PM_0V);
  const PM_0T = [PM_0V, PM_0], CAP_M0 = [CAP_C0, CAP_C0], CAP_C1 = [-3 * DEMI + CAP_HV, -DEMI], L_PH = P_CF.distanceTo(P_H);
  const capFin = (plein) => (plein ? -DEMI : -3 * DEMI), tourH = (plein) => TOUR * Math.abs(CAP_C1[plein ? 1 : 0] - capFin(plein));
  const L_R1 = POSTE_T.distanceTo(PM_R), L_R2 = PM_R.distanceTo(PM_S), L_G0 = PM_0T.map((P) => PM_S.distanceTo(P));
  // pas naturels pendant C (chemin + tour sur place), 40 pas de k, tube vide [0] et plein [1]
  const PAS_C = [false, true].map((plein) => {
    const t = [0], a = new THREE.Vector3(), b = new THREE.Vector3();
    let ca = placeC(0, plein, a);
    for (let i = 1; i <= 40; i++) { const cb = placeC(i / 40, plein, b); t.push(t[i - 1] + a.distanceTo(b) + TOUR * Math.abs(cb - ca)); a.copy(b); ca = cb; }
    return t;
  });
  const pasC = (k, plein) => { const T = PAS_C[plein ? 1 : 0], x = Math.max(0, Math.min(1, k)) * 40, i = Math.min(39, Math.floor(x)); return mix(T[i], T[i + 1], x - i); };
  const D_S6 = L_R1 + TOUR * DEMI + L_R2, D_G6 = [0, 1].map((i) => D_S6 + L_G0[i] + TOUR * Math.abs(CAP_M0[i] + DEMI));
  const D_H6 = (plein) => D_G6[plein ? 1 : 0] + PAS_C[plein ? 1 : 0][40] + L_PH + tourH(plein);
  // mêmes totaux de pas qu'avant (PAS_GC, PAS_VID) : pas répartis au prorata des gestes
  const K_PM = [(L_V + L_W + TOUR * DEMI + L_S) / D_H6(false), (L_S + TOUR * DEMI + PAS_GC) / D_H6(true)];
  // (6e vague b : pas de S comptés comme à 7b52c3f, K_S, pour que les pieds y gardent leur cadence quand G, C ou H
  // changent ; le reste des pas répartis sur G, C et H, mêmes totaux ; tube vide 0,92 et non 0,77 : il finit les pieds côte
  // à côte derrière la tête ; valeur non validée)
  const K_S = [0.92, 0.56196], TOT_M = [K_PM[0] * D_H6(false), K_PM[1] * D_H6(true)], H_M = [D_H6(false), D_H6(true)];
  /** Pas comptés au mât pour n pas naturels (posteMat) ; i : 1 tube plein, 0 tube vide. */
  const pasMat = (n, i) => (n <= D_S6 ? K_S[i] * n : K_S[i] * D_S6 + (TOT_M[i] - K_S[i] * D_S6) * (n - D_S6) / (H_M[i] - D_S6));
  /** Place, cap et pas naturels (depuis s = 0) de l'aide-foreur au mât, à l'avancement s (plein : tube plein, cap de
   *  la hanche droite ; sinon tube vide, hanche gauche) ; renvoie les pas. */
  function posteMat(s, plein, out) {
    const p = out.p;
    if (s < 1) {
      // (cap : il se tourne à mesure que le bas du tube, dans ses mains, passe devant lui, puis finit de se tourner en
      // allant au coin de la plateforme, pendant la descente suivante)
      // (tube vide : il est revenu derrière la tête à mi-chemin de la dernière montée, pieds posés, et finit en poussant)
      const T = (plein ? S_PLEIN : S_VIDE).t, o = plein ? 0 : O_S * T[1], x1 = (s - o) / (T[1] - o);
      const k1 = lisse(plein ? x1 / 0.94 : x1), tb = mix(T[3], T[4], 0.6), k2 = K_PMS * lisse((s - tb) / (T[5] - tb)) + (1 - K_PMS) * lisse(plein ? (s - T[4]) / (mix(T[6], T[7], 0.3) - T[4]) : (s - T[6]) / (T[7] - T[6])), kc = CAP_R * lisse(x1) + (1 - CAP_R) * lisse((s - T[3]) / (T[5] - T[3]));
      p.lerpVectors(POSTE_T, PM_R, k1).addScaledVector(_pmV.subVectors(PM_S, PM_R), k2);
      out.cap = -DEMI * kc;
      return L_R1 * k1 + TOUR * DEMI * kc + L_R2 * k2;
    }
    if (s < 2) {
      // (tube plein, 6e vague b : il descend plus posément, démarrage et arrêt en douceur ; 4e vague : après avoir vérifié
      // l'appui du tube, S_VERIF, la main gauche toujours dessus)
      const k = plein ? trapeze((s - S_VERIF) / 0.625, 0.18) : lisse((s - 1.06) / 0.8), kc = plein ? lisse((s - S_VERIF - 0.03) / 0.7) : lisse((s - 1.06) / 0.9);
      const i = plein ? 1 : 0;
      p.lerpVectors(PM_S, PM_0T[i], k); out.cap = -DEMI + (CAP_M0[i] + DEMI) * kc;
      return D_S6 + L_G0[i] * k + TOUR * Math.abs(CAP_M0[i] + DEMI) * kc;
    }
    if (s < 3) {
      out.cap = placeC(s - 2, plein, p);
      return D_G6[plein ? 1 : 0] + pasC(s - 2, plein);
    }
    const k = plein ? lisse((s - 3) / 0.36) : lisse((s - 3.1) / 0.75); // (sa hanche vient au tube pendant que la gauche change de prise)
    const kc = plein ? lisse((s - 3.05) / 0.72) : lisse((s - 3.08) / 0.8); // (tourné et arrêté avant de partir : le pied gauche part le premier, premierPas à RC.bas)
    p.lerpVectors(P_CF, P_H, plein ? lisse((s - 3) * H_P.D / 0.6) : k); out.cap = mix(CAP_C1[plein ? 1 : 0], capFin(plein), kc);
    return D_G6[plein ? 1 : 0] + PAS_C[plein ? 1 : 0][40] + L_PH * k + tourH(plein) * kc;
  }
  const CAP_REMIS = 0; // face à l'axe des tiges, le tube vide remis dans l'axe
  // tirage : juste derrière la tête (X_PRISE, 0,39 m du bout des tiges, le tube repoussé de DEGAGE), là où le tube est le plus
  // bas : il sort de la tête au-dessus des épaules (machine). Paume dessous, coudes bas ; la main qui revient est ouverte,
  // dessous, côté corps (OFF_TIR). Main après main, dans la même zone (mainTir). Valeurs d'aspect, non validées.
  const X_PRISE = 0.45;
  // mains près du bas du tube, sorti de la tête ou présenté devant elle (m du bas : gauche, droite) : jamais au bord ouvert,
  // la droite côté diabolo, bras non croisés ; D_BAS : place de la droite quand elle passe sous la gauche, le tube devant lui
  const D_FIN = [0.13, 0.23], D_BAS = 0.14; // (mains presque l'une contre l'autre : la droite, plus haut sur le tube, reste 4 cm plus bas qu'à 0,29)
  const TOURNE_FIN = 0; // (rad ; plus besoin de se tourner : les mains ne se croisent plus)
  const AVANCE_T = 0.13; // m, bassin avancé vers le tube au-dessus de l'avant des pieds (overshot, tirage)
  const AVANCE_G = 0.015; // m, et vers sa gauche (côté tête) : à peu près au milieu de la zone des mains (coudes pliés à droite comme à gauche)
  // tirage : avance du bassin sur la main (s), pieds écartés avant le tirage (part de plus ; ≈ 0,38 m entre les chevilles), part du
  // corps appris pendant le tirage (le reste : poseTir). Valeurs non validées
  const AVANT_TIR = 0.12, ECART_TIR = 0.6, APPRIS_TIR = 0.1;
  const ECART_AXE = 0.25; // tube vide présenté derrière la tête : pieds un peu écartés, il ramène celui qui est resté derrière (valeur non validée)
  const OFF_TIR = 0.08; // m, main qui revient : écartée du tube vers le corps
  const PRISE_DESSOUS = 0.35; // vissage : part « vers le corps » de la direction poignet ← tube
  const COURSE_MAN = 0.03; // course du manchon de libération (COURSE_MANCHON de tete-carottier.js, valeur non validée)

  /** Chemin de marche de l'aide-foreur (points [x, z] monde) : longueur L, durée W (la vitesse monte et redescend, plus
   *  lente près du bord de la plateforme, comme dans enceinte.js), avancement k(u) à u s du départ, point(k, out) et
   *  cap(k) (le long du chemin, sans saut d'un tour ; le cap de départ est ramené près de ref) ; duree : durée imposée
   *  (s, facultative). Valeurs non validées. */
  function cheminMarche(pts, ref, vMax = 0.85, duree = 0) {
    const c = courbe(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)));
    const L = c.getLength(), N = 240, ds = L / N, T = new Float64Array(N + 1), caps = new Float64Array(N + 1);
    const P = new THREE.Vector3(), tg = new THREE.Vector3();
    const vit = (i) => {
      c.getPointAt(i / N, P);
      const bord = Math.abs(Math.max(PLATEFORME.x0 - P.x, P.x - PLATEFORME.x1, PLATEFORME.z0 - P.z, P.z - PLATEFORME.z1));
      const s = i * ds;
      return Math.max(0.08, Math.min(vMax * (0.45 + 0.55 * lisse((bord - 0.2) / 0.3)), Math.sqrt(3.6 * s + 0.0064), Math.sqrt(3.6 * (L - s) + 0.0064)));
    };
    let va = vit(0);
    for (let i = 0; i <= N; i++) {
      if (i) { const vb = vit(i); T[i] = T[i - 1] + (2 * ds) / (va + vb); va = vb; }
      c.getTangentAt(Math.min(0.999, Math.max(0.001, i / N)), tg);
      const a = Math.atan2(tg.x, tg.z), r = i ? caps[i - 1] : ref;
      caps[i] = r + Math.atan2(Math.sin(a - r), Math.cos(a - r));
    }
    if (duree > 0) { const kt = duree / T[N]; for (let i = 0; i <= N; i++) T[i] *= kt; } // (durée imposée : la suite ne se décale pas)
    const W = T[N];
    return {
      L, W,
      k(u) {
        if (u <= 0) return 0;
        if (u >= W) return 1;
        let a = 0, b = N;
        while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= u) a = m; else b = m; }
        return (a + (u - T[a]) / (T[b] - T[a])) / N;
      },
      point: (k, out) => c.getPointAt(Math.max(0, Math.min(1, k)), out).setY(0),
      cap(k) { const x = Math.max(0, Math.min(1, k)) * N, i = Math.min(N - 1, Math.floor(x)); return caps[i] + (caps[i + 1] - caps[i]) * (x - i); },
    };
  }
  const proche = (c, ref) => ref + Math.atan2(Math.sin(c - ref), Math.cos(c - ref)); // c ramené au plus près de ref
  // Rod swivel (fin de l'étape 5, réponses du formateur, 20 déc.) : tout reste arrêté ; l'aide-foreur va chercher la rod
  // swivel appuyée sur le support rouge (la swivel vissée sur son bout arrière, la hose qui suit), la porte devant lui
  // jusqu'à la plateforme, pose d'abord le bout swivel sur le diabolo du guide de tiges, la remonte sur le diabolo jusqu'à
  // l'aligner derrière la tête avancée, entre le bout mâle dans la tête et la visse à la main. La rod couchée sur le
  // support est entre lui et le rack, et l'axe des tiges est du côté +z de la plateforme : pour l'avoir devant lui au mât,
  // sans la passer au-dessus de sa tête ni devant son corps, il contourne le support par le côté de la clôture et la prend
  // de l'autre côté (entre la rod et la paroi), face à la foreuse. Valeurs d'aspect, non validées.
  const CAP_T = CAP_REMIS; // face à l'axe des tiges, au poste derrière la tête (fin du tube vide)
  // prises sur la rod pour la porter (distance au bout arrière, m) : main gauche côté bout mâle, main droite côté swivel,
  // de part et d'autre du centre de gravité (rod de 3,05 m et swivel au bout arrière : environ 1,06 m du bout arrière,
  // valeur non validée), à 80 cm l'une de l'autre : aucun long bout ne pend d'un seul côté
  const PRISE_R = [1.75, 0.95];
  const S_PIV = (PRISE_R[0] + PRISE_R[1]) / 2; // milieu des deux mains sur la rod
  // prises pour la soulever du support (la rod y est inclinée, bout mâle au sol) : de part et d'autre du centre de
  // gravité, plus haut sur la rod ; en marchant, la gauche glisse d'abord vers le bout mâle, puis la droite la suit : jamais
  // à moins de 55 cm l'une de l'autre (valeurs non validées)
  const PRISE_P = [1.38, 0.80];
  const S_PIV_P = (PRISE_P[0] + PRISE_P[1]) / 2;
  const P_PRISE = new THREE.Vector3(-2.14 + 0.968 * S_PIV_P, 0, -1.62); // derrière la rod, face à la foreuse (+z), entre ses deux prises
  const P_PLAT = new THREE.Vector3(-0.1, 0, 0.18); // sur la plateforme, la rod devant lui, avant d'en caler le bout mâle
  // un pas de plus, de côté, vers l'arrière du mât : rod alignée derrière la tête, enfilée, vissée à la main ; à côté du
  // support du mât (x > 0,15 à hauteur des hanches), assez près pour que ses mains aillent à la rod sans bras tendu
  // (valeur d'aspect)
  // (5e vague : 3 cm plus près de l'axe et 2,5 cm vers la droite, la cuisse gauche hors du support du mât : coudes plus pliés ; valeur d'aspect)
  const POSTE_M2 = new THREE.Vector3(0.17, 0, 0.43);
  const AVANCE_M = 0.01; // m, bassin avancé vers la rod au second poste (pieds posés ; vague capte7 : 7 cm de moins, le casque plus loin de la rod ; valeur non validée)
  const P_RECUL = new THREE.Vector3(0.26, 0, 0.27); // il recule d'un pas en se retournant (place pour ses pieds devant le traîneau ; valeur d'aspect)
  const P_RECUL_T = new THREE.Vector3(0.141, 0, 0.32); // un pas en arrière du poste derrière la tête avant de se retourner (bras et jambes loin du mât ; valeur d'aspect)
  // (points du contour : à plus de 0,3 m de la clôture, x −2,96, sans entrer dans le support rouge ni frôler la rod ;
  // valeurs d'aspect)
  const ALLER_R = cheminMarche([[P_RECUL_T.x, P_RECUL_T.z], [-0.55, 0.3], [-1.7, -0.12], [-2.55, -0.8], [-2.62, -1.5], [-2.42, -1.95], [-1.5, -1.95], [P_PRISE.x, P_PRISE.z]], CAP_T - DEMI);
  const CAP_PRISE = proche(0, ALLER_R.cap(1)); // face à la rod et à la foreuse
  // (vague capte7 : il s'arrête au bord de la plateforme, les deux pieds au plancher, regarde la marche, monte le pied droit, passe son
  // poids dessus, pousse et monte le gauche, se stabilise ; la rod reste à la hanche tout ce temps : elle monte avec son bassin)
  const P_BORD = new THREE.Vector3(-0.14, 0, -0.43);
  const PORT_R = cheminMarche([[P_PRISE.x, P_PRISE.z], [-0.62, -1.02], [P_BORD.x, P_BORD.z]], CAP_PRISE, 0.6, 2.9); // (s ; valeur non validée)
  // montée, s depuis l'arrêt au bord (RS.bord) : pied droit, pied gauche [début, durée, place x, z], talon gauche qui se lève avant (début) ;
  // bassin vers l'avant [début, au bord ; au-dessus du pied droit ; fin] ; rod et bassin qui montent [début, fin] ; fin. Valeurs non validées
  const MONTE_R = { pieds: [[1.40, 0.95, 0.11, 0.17], [0.30, 0.75, -0.30, 0.05]], talon: 0.95, avance: [0.25, 0.95, 2.35], hausse: [1.15, 2.10], fin: 2.7, cap: -0.285 }; // (cap : pointes tournées comme les attend la suite, appuisRod, rad)
  /** Place de l'aide-foreur qui porte la rod swivel, t − RS.leve = u (out : x, z), et part de la marche montée (0 → 1). */
  const _porte = { p: new THREE.Vector3(), haut: 0 };
  function placePort(u, out = _porte.p) {
    const v = u - PORT_R.W, [a, b, c] = MONTE_R.avance, [h0, h1] = MONTE_R.hausse;
    PORT_R.point(PORT_R.k(u), out);
    if (v > 0) out.lerp(P_PLAT, 0.1 * lisse((v - a) / (b - a)) + 0.9 * lisse((v - b + 0.1) / (c - b + 0.1)));
    _porte.haut = lisse((v - h0) / (h1 - h0));
    return out;
  }
  const CAP_M = CAP_PRISE - 0.2; // un peu tourné vers l'arrière du mât, où monte le bout swivel
  const CAP_M2 = CAP_M + 0.35; // au second poste : tourné vers ses mains, derrière la tête (valeur d'aspect)
  /** Pas faits de l'aide-foreur avec la rod swivel, du poste derrière la tête (fin du tube vide) au poste du mât. */
  const pasRod = () => TOUR * Math.abs(ALLER_R.cap(0) - CAP_T) + POSTE_T.distanceTo(P_RECUL_T) + ALLER_R.L + TOUR * Math.abs(CAP_PRISE - ALLER_R.cap(1)) + PORT_R.L + placeMonte(Infinity, _pMo).d;
  // prises pour lever le bout swivel jusqu'au diabolo : le bout mâle calé sur la plateforme, la gauche, puis la droite
  // glissent vers lui ; la droite reste ainsi sous les yeux quand le bout swivel monte à 2,7 m (valeurs d'aspect)
  const PRISE_L = [1.88, 1.6];
  // Glissements des mains le long de la rod swivel : [main, instant de RS, retard (s), durée (s), prise d'arrivée (m du bout
  // arrière)]. Une seule à la fois ; pendant le relevage, la rod est arrêtée, calée au plancher et tenue par l'autre.
  const GLISSE_R = [[0, 'leve', 0.35, 0.6, PRISE_R[0]], [1, 'leve', 1.05, 0.6, PRISE_R[1]],
    [1, 'cale', 0.05, 0.55, 1.28], [0, 'cale', 0.65, 0.42, PRISE_L[0]], [1, 'cale', 1.12, 0.55, PRISE_L[1]]]; // (la rod monte toujours : une main pousse, l'autre reprend plus bas)
  // Rod dressée comme une échelle (6e vague) : de l'à-plat à PENTE_DRESSE, sa pente monte sans arrêt, à vitesse presque constante
  // (≈ 13°/s, rampes de R_DRESSE s) ; le bout mâle touche le plancher à PENTE_CALE (→ cale), puis elle tourne autour de lui pendant que ses
  // mains la remontent l'une après l'autre et qu'il avance dessous de deux pas (PAS_M). Degrés, s ; valeurs non validées.
  const PENTE_CALE = 34, PENTE_DRESSE = 52, LACET_DRESSE = 10, R_DRESSE = 0.9, D_DRESSE = 5.0;
  const D_CALE = R_DRESSE / 2 + (PENTE_CALE / PENTE_DRESSE) * (D_DRESSE - R_DRESSE); // s, bout mâle au plancher
  /** Prise de la main i sur la rod (distance au bout arrière) à l'instant t. */
  const priseR = (i, t) => {
    let q = PRISE_P[i];
    for (const g of GLISSE_R) if (g[0] === i) q = mix(q, g[4], lisse((t - RS[g[1]] - g[2]) / g[3]));
    return q;
  };
  /** Main desserrée pendant qu'elle glisse le long de la rod swivel. */
  const desserreR = (i, t) => {
    for (const g of GLISSE_R) { const k = (t - RS[g[1]] - g[2]) / g[3]; if (g[0] === i && k > 0 && k < 1) return 1 - 0.5 * Math.sin(Math.PI * k); }
    return 1;
  };
  // Rod suivante (fin de l'étape 5, RK) : la rod swivel vissée à la main, tout est encore arrêté et la porte ouverte ;
  // avant le signe du foreur, l'aide-foreur va chercher au rack à rod la rod du prochain ajout et la couche sur le
  // support à rod (pose F_SUPPORT), à la place de celle qu'il vient d'enfiler. Le rack et le support sont dans
  // l'enceinte : pendant le forage (fonctions hydrauliques en marche, porte verrouillée), il ne peut pas y entrer. La
  // rod est debout devant le premier rang du rack, bout mâle au plancher, appuyée comme les tiges ; face au rack, il la
  // prend à deux mains (P_RK), la tire vers lui jusqu'à la verticale en reculant d'un pas, la bascule vers le
  // support (bout mâle au plancher) en marchant de côté (P_BASC), la lève à plat à hauteur des hanches, la porte d'un
  // pas de côté jusqu'au-dessus du support (P_PORTE), y pose le bout femelle, fait glisser ses mains vers lui (P_FIN) et
  // descend le bout mâle au plancher. Places : valeurs d'aspect, non validées.
  const P_RK = new THREE.Vector3(0.74, 0, -0.98); // la rod passe à droite de sa tête quand il la redresse
  const P_BASC = new THREE.Vector3(-0.26, 0, -0.75); // (assez loin de la rod qui passe devant son visage en basculant, RECUL_RK ; valeur d'aspect)
  const P_PORTE = new THREE.Vector3(-0.6, 0, -0.92);
  const P_FIN = new THREE.Vector3(-1.3, 0, -0.93);
  // du poste du mât au rack : descend de la plateforme par son bord côté rack (z −0,16), loin du support
  const ALLER_K = cheminMarche([[P_RECUL.x, P_RECUL.z], [0.38, 0.1], [0.6, -0.45], [P_RK.x, P_RK.z]], CAP_M2, 0.85, 3.049115608749389); // (durée d'avant la 7e vague)
  const CAP_RK = proche(Math.PI, ALLER_K.cap(1)); // face au rack (−z)
  // Rods du rack : une dans chaque creux du premier rang (pas des tiges NQ, le rack est un peu de biais), du support vers
  // le front. Il va devant celle qu'il prend, dans le même temps (il marche un peu plus vite vers les plus loin) ;
  // pendant la bascule, il la ramène devant la première place, d'où le port ne change pas.
  const PAS_RK = new THREE.Vector3(0.07, 0, -0.0018);
  /** Rang de la rod que l'aide-foreur va chercher à l'étape 5 (ensuite : de la prochaine à prendre). */
  const rangRack = () => Math.max(0, Math.min(N_RACK - 1, e.tiges - TIGES0 - (auTrain() ? 1 : 0)));
  const allersK = [ALLER_K];
  const allerK = (n) => (allersK[n] ??= cheminMarche([[P_RECUL.x, P_RECUL.z], [0.38 + 0.25 * PAS_RK.x * n, 0.1], [0.6 + 0.7 * PAS_RK.x * n, -0.45], [P_RK.x + PAS_RK.x * n, P_RK.z]], CAP_M2));
  /** Place de l'aide-foreur qui suit la rod suivante, de RK.prise à la fin (out : x, z) : il recule en la tirant du
   *  rack, puis marche de côté pendant la bascule (le recul et le pas de côté se fondent : les pieds ne repartent pas
   *  d'un arrêt en arrière), d'un pas de côté pendant le port, puis pendant que ses mains glissent vers le support. */
  function placeRk(t, out, n) {
    const u = (a, b) => lisse((t - a) / (b - a));
    const x = mix(mix(mix(P_RK.x + PAS_RK.x * n, P_BASC.x, u(RK.prise + 0.6, RK.bascule + 0.3)), P_PORTE.x, u(RK.leve, RK.porte)), P_FIN.x, u(RK.posef - 0.2, RK.glisse - 0.2));
    const z = mix(mix(mix(P_RK.z, P_BASC.z, u(RK.prise + 0.1, RK.prise + 1.7)), P_PORTE.z, u(RK.leve, RK.porte)), P_FIN.z, u(RK.posef - 0.2, RK.glisse - 0.2));
    return out.set(x, 0, z);
  }
  // pas faits depuis RK.prise (table relevée au premier usage : RK n'existe pas encore ici)
  const tabsRk = []; // (une par rang)
  const _pk0 = new THREE.Vector3(), _pk1 = new THREE.Vector3();
  function pasPlaceRk(t, n) {
    const N = 600;
    let tabRk = tabsRk[n];
    if (!tabRk) {
      tabRk = tabsRk[n] = new Float64Array(N + 1);
      placeRk(RK.prise, _pk0, n);
      for (let i = 1; i <= N; i++) { placeRk(RK.prise + (RK.glisse - RK.prise) * i / N, _pk1, n); tabRk[i] = tabRk[i - 1] + _pk0.distanceTo(_pk1); _pk0.copy(_pk1); }
    }
    const x = Math.max(0, Math.min(1, (t - RK.prise) / (RK.glisse - RK.prise))) * N, i = Math.min(N - 1, Math.floor(x));
    return tabRk[i] + (tabRk[i + 1] - tabRk[i]) * (x - i);
  }
  // pas comptés jusqu'au rack : même total (depuis RS.dep) qu'avant la 7e vague, pour que les pieds y arrivent et en
  // repartent comme avant
  const D_LK = 0.01465; // (ajouté à la longueur du chemin, quel que soit le rang de la rod)
  // demi-tour vers le rack (R2) : il commence dès que ses mains ont lâché la rod et finit en descendant de la plateforme,
  // ≈ 75°/s au plus (valeur non validée)
  const aTour = (n = rangRack()) => allerK(n).cap(0) - CAP_M2, kTour = (t) => trapeze((t - RS.visse - 0.4) / 2.5, 0.25);
  const kRecul = (t) => lisse((t - RS.visse - 0.45) / 1.2); // (et il recule d'un pas en même temps)
  /** Pas faits de l'aide-foreur pour la rod suivante, du poste du mât (rod swivel vissée) à P_FIN. */
  const pasRack = (n = rangRack(), C = allerK(n)) => TOUR * Math.abs(C.cap(0) - CAP_M2) + POSTE_M2.distanceTo(P_RECUL) + C.L + D_LK + TOUR * Math.abs(CAP_RK - C.cap(1))
    + pasPlaceRk(Infinity, n);

  // Sorties et entrées de l'enceinte par la porte de la clôture (enceinte.js) : avant chaque fonction hydraulique, s'il
  // est dans l'enceinte, le foreur lui fait signe de sortir ; il sort, ferme la porte, pousse le verrou (voyant vert).
  // (il marche moins vite pour descendre ou monter la marche de la plateforme, 0,23 m, qu'il passe côté porte : x0)
  const enc = creerEnceinte(porte, { lent: (x) => 0.45 + 0.55 * lisse((Math.abs(x - PLATEFORME.x0) - 0.2) / 0.3) });
  // Vidage du tube plein à la table à carottes pendant le forage de la passe suivante (vidage-carotte.js) : l'aide-foreur
  // part de devant la porte fermée et y revient ; la carotte de la course reste dans la caisse.
  const vidage = creerVidage(decor.groupe, { rTube: R_TUBE, longueur: TUBE_L, lTete: L_TETE, q0: enc.Q0, cap0: enc.CAP_DEHORS, bascule: true, affine: true, recul: true,
    // tube vide qui attend : couché sur la caisse le long du coffre, hors du passage (vidage-carotte.js, L_ATT2)
    attente: true,
    // places du vidage (WK, PK) reculées de 12 cm des chaudières : talons hors des seaux ; plus loin du joint, la main
    // droite prend le tube 5 cm plus bas (dDesc 0,20 au lieu de 0,25), poignet sous l'épaule (valeurs non validées)
    ecartSeaux: 0.12, dDesc: 0.20,
    // tête posée sur le bout de la table, à droite de la caisse et des clés pendues : la pointe à 2 cm devant le panneau
    // (à z −1,595, elle le traversait de 3 cm ; essai choc.sh ; valeur non validée)
    pTable: new THREE.Vector3(-5.82, 1.073, -1.55), dFin: 6.8155 });
  vidage.table.depart(POSTE_A);
  vivant.add(vidage.objet);
  const vidEnCours = () => e.vid && e.etape >= 1 && e.etape <= 3;
  const S_MARCHE = enc.sortie(POSTE_E, CAP_VEILLE); // étape 1 : avant la mise en marche
  const E_EM = enc.entree(POSTE_E, 0); // étape 5 : tout arrêté, il entre dévisser la swivel…
  // place du dévissage : POSTE_E décalé de DEC_EM (un petit pas fait pendant le quart de tour de la fin de l'entrée,
  // repris au début de la marche vers le support ; aucune durée ne change) : la cuisse droite reste hors du support
  // du mât et l'avant-bras au-dessus de la poutre (valeurs d'aspect)
  const DEC_EM = new THREE.Vector3(0.02, 0, -0.09);
  const decEm = () => DEC_EM;
  const D_DEC = 0.8;
  const DZ_EM = -0.22; // (en marchant sur la plateforme : la main droite qui se balance passe loin du support du mât)
  // Rod swivel (étape 5 ; François, 20 déc. : « il vient visser la swivel sur la rod à l'aide du rack à rod ») : tout
  // arrêté, l'aide-foreur dévisse la swivel du bout de la tige forée, la descend à sa main droite (la hose suit, posée
  // au plancher derrière lui), descend de la plateforme et la porte jusqu'au support rouge où la rod neuve est appuyée
  // (F_SUPPORT) ; là, il la reprend à deux mains, la présente au bout femelle de la rod, la visse et la lâche. Il est
  // alors près de la porte : le foreur lui fait signe de sortir avant le treuil (S_EM, par un chemin court).
  // Poste : devant le bout de la rod, côté porte, face à la paroi (−z), en retrait du support (il se penche) : la rod
  // part devant lui vers sa droite, la hose de la swivel vissée pend à sa gauche et file au plancher vers la console
  // sans passer sous lui (elle va presque droit de la swivel au bout du boyau fixe : x ≈ −2,5 devant lui). Ni derrière le support (une fois la swivel vissée, sa hose et la clôture ne laissent plus de
  // passage), ni contre la rod couchée.
  // Swivel portée à la main droite, le long de la cuisse, bout vissé devant lui, la hose vers l'arrière : elle tourne
  // d'un quart de tour dans ses mains en descendant du mât (bout vissé à sa gauche) et d'un autre au support (bout
  // vissé à sa droite). Vitesse de marche et durées : valeurs non validées.
  // (en face de la swivel, à une longueur d'avant-bras : coudes pliés, dos presque droit ; la hanche droite reste à côté
  // du manche de la clé posée sur le support, x −2,05 ; valeur d'aspect)
  const POSTE_S = new THREE.Vector3(-2.36, 0, -0.88);
  const CAP_S = -Math.PI; // face à la paroi (−z)
  // chemin (x, z) du poste devant la swivel au poste du support : celui de l'entrée (enceinte.js) à rebours jusqu'à
  // côté de la plateforme, puis vers le support en restant entre la clôture et le support (sans toucher la rod)
  // (premier point : il s'écarte d'abord du vérin de bascule, au bord de la plateforme ; valeurs d'aspect)
  const CHEMIN_SW = [[0.45, 0.25], [-0.75, 0.33], [-1.55, -0.08]];
  // sortie : du support à la porte, puis le chemin de l'entrée jusqu'à la place devant le battant ouvert
  const CHEMIN_S = [[-4.28, 0.62], [-4.5, 0.28], [-4.35, -0.12], [-3.7, -0.32], [-3.0, -0.4], [-2.7, -0.62]];
  const encS = creerEnceinte(porte, { lent: (x) => 0.45 + 0.55 * lisse((Math.abs(x - PLATEFORME.x0) - 0.2) / 0.3), chemin: CHEMIN_S });
  // sortie d'à côté du support à rod (fin de l'étape 5) : il passe devant le manche de la clé posée sur le support
  // (x ≈ −2,05, jusqu'à z −0,73), sans la frôler, puis au milieu de l'ouverture de la porte, loin de son montant
  // (z −0,85) (points de passage : valeurs d'aspect)
  const encK = creerEnceinte(porte, { lent: (x) => 0.45 + 0.55 * lisse((Math.abs(x - PLATEFORME.x0) - 0.2) / 0.3),
    chemin: [...CHEMIN_S.slice(0, -1), [-2.6, -0.45], [-2.05, -0.5]] });
  // Visser et dévisser à la main, relevé sur de vraies personnes (mouvements captés 62_04 à 62_06, visser et dévisser) : la
  // main tourne d'environ un quart de tour (médiane 90°), s'ouvre et revient. Ici chaque coup a sa durée et sa course : [tourne
  // (s), revient (s), quarts de tour, part du corps]. Le premier coup débloque la swivel de la tige forée, le dernier la serre
  // sur la rod neuve : il s'y met avec tout le corps. (suite choisie à la main, valeurs non validées)
  const QUART = Math.PI / 2;
  const COUPS_DEV = [[0.66, 0.36, 1.1, 1.2], [0.44, 0.32, 0.85, 0.75], [0.52, 0, 1.05, 1]];
  const COUPS_VIS = [[0.46, 0.34, 0.95, 0.85], [0.40, 0.30, 0.8, 0.65], [0.50, 0.40, 1.0, 0.95], [0.78, 0, 1.1, 1.2]];
  // Rod swivel vissée à la main (RS.entre → RS.visse, environ 2 tours ; 6e vague : moins de coups, plus grands) : les deux mains, sous la rod, la
  // roulent tour à tour à partir de T0_ROULE s ; la rod ne tourne que quand une main la roule (rouleRod). Par coup, inégal : [durée (s), part des
  // tours, part du corps, arrêt avant (s)]. Vague capte7 : quatre coups longs et deux vrais arrêts. Au premier, il recule d'un pas, la gauche seule tient
  // la rod, la droite redescend le long du corps ; au second, la rod prise dans le filet et posée sur le diabolo, il la lâche, recule et souffle
  // debout, bras baissés, puis reprend sa prise, la droite d'abord, pour le dernier coup, le plus dur.
  const ROULES = [[1.40, 0.25, 0.9, 0], [1.25, 0.23, 0.8, 0], [1.50, 0.25, 0.62, 0.95], [1.70, 0.27, 1.05, 1.60]];
  const T0_ROULE = 0.35, T_ROULE = ROULES.reduce((s, q) => s + q[0] + q[3], 0);
  const _rl = { j: 0, k: 0, fait: 0, pause: 0, bas: [0, 0] };
  /** Vissage à la main, x s après le premier coup : coup j, son avancement k, tours faits (0 → 1), arrêt en cours (0 → 1 → 0), mains redescendues (gauche, droite ; 0 → 1 → 0). */
  function coupRoule(x) {
    let j = 0, f = 0;
    while (j < ROULES.length - 1 && x >= ROULES[j][0] + ROULES[j][3]) { x -= ROULES[j][0] + ROULES[j][3]; f += ROULES[j][1]; j++; }
    const q = ROULES[j];
    _rl.j = j; _rl.k = lisse((x - q[3]) / q[0]); _rl.fait = f + q[1] * _rl.k; _rl.pause = q[3] ? Math.sin(Math.PI * Math.max(0, Math.min(1, x / q[3]))) : 0;
    const b = (a, f) => Math.max(0, Math.min(1, 1.35 * (x - a), 1.35 * (f - x))); // (chacune revient avant de tirer)
    _rl.bas[0] = j === 3 ? b(0.1, q[3] + 0.6 * q[0]) : 0; _rl.bas[1] = j === 2 ? b(0, q[3] + 0.6 * q[0]) : j === 3 ? b(0, q[3]) : 0;
    return _rl;
  }
  // Remontée sur le diabolo (RS.pose → RS.axe ; 6e vague) : il marche avec la rod. Par poussée : il la pousse vers le haut des deux mains en faisant un
  // pas vers sa droite (s), puis revient d'un pas pendant que la gauche, puis la droite redescendent le long de la rod (s) ; souffle, debout
  // (s) ; chemin de la rod (m ; le dernier coup fait le reste, D_POUSSE) ; part du corps. Le deuxième est le plus dur. Valeurs non validées.
  const POUSSES = [[1.65, 1.10, 0, 0.50, 1], [1.95, 0.40, 0.55, 0.52, 1.2], [1.55, 0, 0, 0, 0.8]];
  // Bout mâle entré dans la tête (RS.axe → RS.entre) : [poussée de la droite (s), retour (s), part du corps] (valeurs non validées)
  const ENTRES = [[0.52, 0.22, 1], [0.38, 0.20, 0.75], [0.50, 0, 1.1]], T_ENTRE = ENTRES.reduce((s, q) => s + q[0] + q[1], 0);
  const T_POUSSE = POUSSES.reduce((s, q) => s + q[0] + q[1] + q[2], 0);
  // Pas au mât avec la rod : [instant de RS, retard (s), durée (s), x, z (m), cap] ; il va sous la rod qui monte, puis marche avec elle, et finit
  // au poste derrière la tête. Toujours devant lui, à 25 cm ou plus du tronc ; valeurs d'aspect, non validées.
  const PAS_M = [['cale', -0.05, 1.05, 0.17, 0.21, CAP_PRISE - 0.1], ['cale', 1.10, 1.0, 0.42, 0.26, CAP_M], ['dresse', 0.35, 1.2, 0.57, 0.25, CAP_M],
    ['pose', 0.2, POUSSES[0][0], 0.27, 0.31, CAP_M], ['pose', 0.25 + POUSSES[0][0], POUSSES[0][1], 0.55, 0.25, CAP_M],
    ['pose', 0.3 + POUSSES[0][0] + POUSSES[0][1], POUSSES[1][0] - 0.1, 0.24, 0.32, CAP_M], ['axe', -1.65, 1.4, POSTE_M2.x, POSTE_M2.z, CAP_M2]];
  const _pMo = { p: new THREE.Vector3(), cap: 0, d: 0 }, _qMo = new THREE.Vector3();
  /** Place, cap et pas faits au mât avec la rod, à l'instant t (PAS_M). */
  function placeMonte(t, out) {
    out.p.copy(P_PLAT); out.cap = CAP_PRISE; out.d = 0;
    for (const [n, a, d, x, z, cap] of PAS_M) {
      const k = t === Infinity ? 1 : lisse((t - RS[n] - a) / d);
      if (k <= 0) continue;
      _qMo.set(x, 0, z); out.d += (out.p.distanceTo(_qMo) + TOUR * Math.abs(cap - out.cap)) * k; out.p.lerp(_qMo, k); out.cap = mix(out.cap, cap, k);
    }
    return out;
  }
  const dureeQuarts = (L) => L.reduce((s, q) => s + q[0] + q[1], 0), nbQuarts = (L) => L.reduce((s, q) => s + q[2], 0);
  const _qt = { fait: 0, th: -0.5, ouvre: 0, s: -1, w: 1 };
  /** Main qui visse seule, x s après le premier coup de la suite L : fait (quarts de tour), angle de la main (d'un demi-coup d'un
   *  côté de sa prise à un demi-coup de l'autre : elle tourne ; puis elle revient, ouverte : ouvre 0 → 1 → 0) ; s : effort du
   *  coup (−1 armé → 1 fini) et w : part du corps, pour le corps (gesteRod). */
  function quarts(x, L) {
    let j = 0, f = 0; x = Math.max(0, x);
    while (j < L.length - 1 && x >= L[j][0] + L[j][1]) { x -= L[j][0] + L[j][1]; f += L[j][2]; j++; }
    const q = L[j], n = L[j + 1] || q, k = lisse(x / q[0]), y = q[1] ? Math.max(0, Math.min(1, (x - q[0]) / q[1])) : 0, kr = lisse(y);
    _qt.fait = f + q[2] * k; _qt.th = q[2] * (k - 0.5) - kr * (q[2] + n[2]) / 2; _qt.ouvre = Math.sin(Math.PI * y);
    _qt.s = 2 * k - 1 - 2 * kr; _qt.w = mix(q[3], n[3], kr);
    return _qt;
  }
  const SW = (() => {
    const pts = [POSTE_E.clone(), ...CHEMIN_SW.map(([x, z]) => new THREE.Vector3(x, 0, z)), POSTE_S.clone()];
    const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'), L = c.getLength();
    // cap le long du chemin (table relevée d'avance, sans saut d'un tour), en partant du cap du dévissage (0) ; au départ, il
    // vise déjà le chemin VISE_SW m plus loin : le petit écart qui contourne le vérin se fait en pas de côté, sans qu'il
    // tourne le dos à la sortie (valeur non validée)
    const N = 120, caps = new Float64Array(N + 1), _t = new THREE.Vector3(), VISE_SW = 0.35;
    for (let i = 0; i <= N; i++) {
      c.getTangentAt(Math.min(0.999, Math.max(VISE_SW / L, i / N)), _t);
      const v = Math.atan2(_t.x, _t.z), ref = i ? caps[i - 1] : E_EM.capFin;
      caps[i] = ref + Math.atan2(Math.sin(v - ref), Math.cos(v - ref));
    }
    const capK = (k) => { const x = Math.max(0, Math.min(1, k)) * N, i = Math.min(N - 1, Math.floor(x)); return caps[i] + (caps[i + 1] - caps[i]) * (x - i); };
    // marche : 0,75 m/s chargé (valeur non validée), plus lent pour descendre la marche de la plateforme ; la vitesse
    // monte et redescend (1,5 m/s²)
    const V = 0.75, AC = 1.5, M = 240, ds = L / M, T = new Float64Array(M + 1), P = new THREE.Vector3();
    const vit = (i) => {
      c.getPointAt(i / M, P);
      const s = i * ds, lent = 0.45 + 0.55 * lisse((Math.abs(P.x - PLATEFORME.x0) - 0.2) / 0.3);
      return Math.max(0.08, Math.min(V * lent, Math.sqrt(2 * AC * s + 0.0064), Math.sqrt(2 * AC * (L - s) + 0.0064)));
    };
    let va = vit(0);
    for (let i = 1; i <= M; i++) { const vb = vit(i); T[i] = T[i - 1] + (2 * ds) / (va + vb); va = vb; }
    const k = (u) => {
      if (u <= 0) return 0;
      if (u >= T[M]) return 1;
      let a = 0, b = M;
      while (b - a > 1) { const m = (a + b) >> 1; if (T[m] <= u) a = m; else b = m; }
      return (a + (u - T[a]) / (T[b] - T[a])) / M;
    };
    // instants (s après PO.em) : dévissée (→ devisse) ; descendue à la main droite, la gauche lâche (→ descend) ;
    // il se tourne vers son chemin (→ part) ; marche (→ arrive) ; se tourne face au support (→ face) ; la reprend à
    // deux mains et la présente au bout de la rod (→ presente) ; la visse (→ visse) ; la lâche, se redresse (→ fin)
    // (dévissage : de dev à devisse, vissage : de vis à visse, par quarts de tour)
    const t = { dev: 0.35 }; t.devisse = t.dev + dureeQuarts(COUPS_DEV); t.descend = t.devisse + 1.35;
    t.part = t.descend + 0.2; t.marche = t.part + 0.9; t.arrive = t.marche + T[M]; t.face = t.arrive + 0.8;
    t.presente = t.face + 1.1; t.vis = t.presente + 0.1; t.visse = t.vis + dureeQuarts(COUPS_VIS); t.fin = t.visse + 0.7;
    const cap0 = capK(0), cap1 = capK(1), capS = cap1 + Math.atan2(Math.sin(CAP_S - cap1), Math.cos(CAP_S - cap1));
    const d1 = TOUR * Math.abs(cap0 - E_EM.capFin), d2 = d1 + L, d3 = d2 + TOUR * Math.abs(capS - cap1);
    return { c, L, capK, k, t, cap0, cap1, capS, d1, d2, d3 };
  })();
  const _tk = new THREE.Vector3();
  // il se tourne vers son chemin : les pieds tournent dès que la swivel arrive à sa main et finissent dans le premier pas
  // (T_TOUR_SW : début avant T.part, durée, s ; 100°/s au plus ; valeurs non validées)
  const T_TOUR_SW = [0.15, 1.35], kTourSw = (v) => trapeze((v - SW.t.part + T_TOUR_SW[0]) / T_TOUR_SW[1], 0.35);
  // (phase de ses pas au départ, m, rendue avant le support : le pied qui descend de la plateforme se pose franchement au-delà
  // du bord, talon compris ; valeur d'aspect)
  const D_BORD = -0.1;
  const LEVE_EM = [0.5, 0.3]; // (mains qui montent à la swivel : de plus vers le haut et vers lui, m ; valeurs d'aspect)
  const K_DEC = 0.12; // (part du chemin où le décalage du dévissage est repris)
  const OUVRE_ROULE = 0.17, PLI_ROULE = 0.10, DEC_ROULE = 0.0; // main qui reprend : ouverte, elle descend à 17 cm de la rod (m) ; DEC_ROULE : les deux mains décalées autour de la rod (rad ; vague capte7 : 0, poignets plus près de lui, il se tient plus loin) ; PLI_ROULE : la main qui reprend revient d'autant vers lui, coude plié (m ; valeurs non validées)
  const ROULE = 1.7; // rad : la main roule la rod d'un peu plus d'un quart de tour (valeur d'aspect)
  const TH_CORPS = -0.6; // rad : la droite, sur le corps de la swivel, un peu par-dessous (poignet droit ; valeur d'aspect)
  const TH_QUART = 0.22; // (la main tourne de 0,72 quart de tour d'un côté de sa prise à 0,28 de l'autre : le poignet ne casse pas ; valeur d'aspect)
  const S_EM = encS.sortie(POSTE_S, SW.capS); // … et sort avant le treuil (il est déjà près de la porte)
  const E_TUBE = enc.entree(POSTE_T, 0); // treuil arrêté : il entre décrocher l'overshot et sortir le tube plein…
  // … et sort d'à côté du support à rod (la rod swivel vissée à la main, la rod suivante couchée), avant le serrage
  // (vague capte6 : il se tourne vers le foreur, lève la main, la garde levée SIGNE_PLUS s de plus, puis part ; à la porte, les deux mains
  // poussent le battant, la gauche sur la poignée, la droite sur le bouton du verrou, et n'en partent qu'une fois le verrou poussé
  // (TENU_PLUS s de plus). Porte, verrou et voyant : ceux d'enceinte.js, aux mêmes instants du bloc. Durées non validées)
  const SIGNE_PLUS = 0.5, TENU_PLUS = 0.5, T_SIGNE = [1.45, 0.6, 2.95, 0.75]; // (T_SIGNE : main qui monte, durée, qui redescend, durée ; s)
  // (vague capte7 : il finit de se tourner, sur ses deux pieds (PAS_SIGNE), puis lève franchement le bras, la main ouverte à hauteur de tête, à côté de
  // lui, paume vers le foreur ; un aller-retour de l'avant-bras, et il part. BRAS_SIGNE : place de la main depuis l'épaule [dehors, haut, devant], demi-course
  // de l'aller-retour (m), sa durée (s). Valeurs non validées)
  const BRAS_SIGNE = [0.44, 0.17, 0.20, 0.08, 0.8]; // (bras franchement écarté : devant le casque, on ne lisait pas le signe)
  const S_AJOUT = (() => {
    const B = encK.sortie(P_FIN, CAP_RK), tT = 1.8, tV = B.duree - 1.3, tP = tV - 2.4, _o = encK.etat(); // (tT : tourné vers le foreur ; tP → tV : battant poussé ; D_BATTANT, D_VERROU + D_MAINS d'enceinte.js)
    const part = B.signe[1] + SIGNE_PLUS; // (il part vers la porte)
    return { ...B, part, capPart: B.pose(tT, _o).cap, duree: B.duree + SIGNE_PLUS + TENU_PLUS, vert: B.vert + SIGNE_PLUS, signe: [0, B.signe[1] + SIGNE_PLUS],
      pose(u, out) {
        const v = u < tT ? u : Math.max(tT, u - SIGNE_PLUS);
        B.pose(Math.min(v, B.duree), out);
        out.salut = Math.min(lisse((u - T_SIGNE[0]) / T_SIGNE[1]), 1 - lisse((u - T_SIGNE[2]) / T_SIGNE[3]));
        if (porte && v > tP - 0.35) {
          const w = 1 - lisse((v - tV - 0.95) / 0.85); out.wD = Math.min(lisse((v - tP + 0.35) / 0.9), w); if (v > tV) out.wG = 1 - lisse((v - tV - 0.05) / 0.7); // (battant fermé : la gauche lâche la poignée et retombe le long du corps, la droite seule tient le bouton)
          porte.poignee(out.ouvre, out.verrou, out.gauche.point); out.gauche.axe.set(0, 1, 0);
          porte.bouton(out.ouvre, out.verrou, out.droite.point); porte.direction(out.ouvre, out.droite.axe);
        }
        return out;
      } };
  })();
  /** Pas faits de l'aide-foreur avec les tubes, de la sortie du tube plein (RC.main) au tube vide remis dans l'axe. */
  const pasTubes = () => 2 * L_S + L_D + L_C + L_V + L_W + 2 * TOUR * DEMI + L_ALLER + L_RETOUR + D_TABLE;
  // Attente dehors après sa dernière sortie, porte verrouillée : il recule d'un pas (il était collé au montant de la porte), sur le
  // chemin de la table, et se tourne un peu vers le foreur (CAP_ATT, rad) ; il change d'appui et de jambe (appuis, LAT_ATT) ;
  // il se retourne vers le mât avant de partir. (temps : s après la sortie ; valeurs non validées)
  const RECUL_ATT = new THREE.Vector3(-0.42, 0, -0.10), CAP_ATT = -0.5;
  const T_ATT = { recule: [0.3, 1.5], tourne: [0.7, 1.5], foreur: 0.45, mat: 3.1, guette: 6.2, revient: [3.4, 1.5] };
  const tAttente = () => PO.s2 + S_AJOUT.duree;
  function attendreDehors(t, b) {
    const u = t - tAttente(), de = (a, d) => lisse((u - a) / d), k = de(...T_ATT.recule), k1 = de(...T_ATT.tourne), k2 = lisse((t - D.ajout + T_ATT.revient[0]) / T_ATT.revient[1]);
    b.p.addScaledVector(RECUL_ATT, k); b.cap += CAP_ATT * (k1 - k2);
    b.d += RECUL_ATT.length() * k + TOUR * Math.abs(CAP_ATT) * (k1 + k2);
    b.attend = u;
    return b;
  }
  /** Son poids passe d'une jambe à l'autre pendant cette attente (m, + vers sa gauche), en plus de l'attente debout (personnage.js). */
  const latAttente = (t) => { const a = tAttente(); return cles(t, [[a + 2.0, 0], [a + 3.3, -0.06], [a + 7.6, -0.05], [a + 9.2, 0.065], [a + 13.2, 0.05], [a + 14.4, 0.03], [D.ajout - 3.0, 0.03], [D.ajout - 1.6, 0]]); };
  /**
   * Aide-foreur et porte à l'instant t de l'étape (b : enc.etat()) : bloc de sortie ou d'entrée en cours (b.bloc),
   * dehors devant la porte fermée, ou au travail dans l'enceinte, porte ouverte (b.dedans : son trajet est alors celui
   * de son travail, trajetAide). b.d : pas faits depuis le début de l'étape (au début du travail, si b.dedans) ;
   * b.signe : temps depuis le début du signe du foreur (null : pas de signe) ; b.attend : temps d'attente dehors après sa
   * dernière sortie (attendreDehors ; null : ailleurs).
   */
  function enceinteA(etape, t, b) {
    b.signe = b.attend = null; b.dedans = false; b.bloc = null;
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
    if (t < PO.em) { // (sur la plateforme, il passe plus loin du support du mât : décalage en z en marchant, en x
      // par un petit pas pendant le dernier quart de tour)
      bloc(E_EM, PO.e1, d);
      const dv = decEm(), kx = lisse((t - PO.em + D_DEC) / D_DEC);
      b.p.x += dv.x * kx; b.p.z += mix(DZ_EM, dv.z, kx) * lisse((b.p.x + 0.7) / 0.7); b.d += Math.abs(dv.x) * kx;
      return b;
    }
    d += E_EM.dTotal + Math.abs(decEm().x);
    if (t < PO.s1) return dans(d);
    d += SW.d3 - Math.abs(decEm().x); // (pas faits avec la swivel, jusqu'au support : trajetAide)
    if (t < PO.e2) { bloc(S_EM, PO.s1, d); return b.bloc ? b : enc.approche(t - PO.e2, b); } // (dehors : treuil)
    d += S_EM.dTotal;
    if (t < PO.tube) return bloc(E_TUBE, PO.e2, d);
    d += E_TUBE.dTotal;
    if (t < PO.s2) return dans(d);
    bloc(S_AJOUT, PO.s2, d + pasTubes() + pasRod() + pasRack());
    return b.bloc ? b : attendreDehors(t, b);
  }
  /** Porte fermée et verrou engagé (voyant vert) : les fonctions hydrauliques sont permises. */
  const _bH = enc.etat();
  function hydrauliquePermise(etape, t) {
    const b = enceinteA(etape, t, _bH);
    return porte ? porte.verrouillee(b.ouvre, b.verrou) : b.ouvre < 0.005 && b.verrou < 0.35;
  }
  const PIED_MAT = [1, 0]; // pied qui part le premier au mât : à côté du tube plein, en remontant le tube vide
  const PIED_RK = 0; // pied qui part le premier quand il recule du rack avec la rod (voir premierPas, plus bas)
  const PIED_VID = 1; // pied qui part le premier quand il quitte la porte pour la table (essai depart.cjs : avec l'autre, le pied posé reste 0,77 m derrière)
  const _tDep = { p: new THREE.Vector3(), cap: 0, d: 0, kv: 0, b: enc.etat() }; // (départ du vidage)
  const _ta = { p: new THREE.Vector3(), cap: 0, d: 0, kv: 0, b: enc.etat() }, _tb = { p: new THREE.Vector3(), cap: 0, d: 0, kv: 0, b: enc.etat() };
  const _am = new THREE.Matrix4(), _aAxe = new THREE.Vector3(), _ad = new THREE.Vector3(), _ac = new THREE.Vector3(),
    _aq = new THREE.Vector3(), _ol = new THREE.Vector3(), _aa = new THREE.Vector3(), _af = new THREE.Vector3(), _ag = new THREE.Vector3(), _ah = new THREE.Vector3(), _ap = new THREE.Vector3();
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
  const COTES_MAT = [-1, -1];
  const prisesT = [0, 1].map(() => ({ point: new THREE.Vector3(), axe: new THREE.Vector3(), doigts: new THREE.Vector3(), biais: 0, part: 0 })); // (à la table : pose-table.js)
  const poseAide = { pieds: pasAide.pieds, centre: pasAide.centre, cap: 0, bob: 0, mains: [null, null], poids: [1, 1], prises: [null, null], serre: [1, 1], regard: null, balance: pasAide, souffle: 0 };

  /** Trajet de l'aide-foreur à l'instant t de l'étape : position au sol (p), cap, distance parcourue (d, pour les pas) ;
   *  out.b : porte, mains sur la porte, regard (enceinteA). */
  function trajetAide(t, out) {
    const p = out.p, b = enceinteA(e.etape, t, out.b);
    out.kv = 0; // face à la table (0 → 1)
    if (!b.dedans && vidEnCours()) { // dehors pendant le forage : il vide le tube plein à la table à carottes
      const tv = Math.max(0, Math.min(vidage.DUREE, e.tv + (t - e.t) * e.kv));
      vidage.trajet(tv, out, boutPlace(cVide(), _vb2));
      out.p.addScaledVector(RECUL_ATT, 1 - lisse(out.d / 1.6)); // (il part d'où il attendait, un pas en arrière de la porte : attendreDehors)
      out.d += b.d + e.dVid;
      return out;
    }
    if (!b.dedans) { p.copy(b.p); out.cap = b.cap; out.d = b.d; return out; } // dehors, ou qui sort ou entre
    const u = (a, b) => lisse((t - a) / (b - a));
    let d = b.d, k, x;
    if (t < PO.s1) { // dévisse la swivel, la porte au support rouge et la visse sur la rod neuve (SW)
      const v = t - PO.em, T = SW.t;
      const dv = decEm(), lv = Math.abs(dv.x);
      const kt = kTourSw(v);
      if (v < T.marche) { // devant la swivel, puis se tourne vers son chemin (petits pas)
        p.copy(POSTE_E).add(dv); out.cap = E_EM.capFin + (SW.cap0 - E_EM.capFin) * kt; out.d = d + (SW.d1 + D_BORD) * kt;
        return out;
      }
      if (v < T.arrive) { // marche jusqu'au support, la swivel à la main (le décalage du dévissage repris en marchant ;
        // pas comptés : mêmes totaux qu'avant le décalage, la suite n'en change pas)
        const k = SW.k(v - T.marche), w = 1 - lisse(k / K_DEC);
        SW.c.getPointAt(k, p); p.y = 0; p.addScaledVector(dv, w); out.cap = E_EM.capFin + (SW.capK(k) - E_EM.capFin) * kt; out.d = d + (SW.d1 + D_BORD * (1 - lisse((k - 0.4) / 0.5))) * kt + SW.L * k - lv * (1 - w);
        return out;
      }
      const k = lisse((v - T.arrive) / (T.face - T.arrive)); // se tourne face au support
      p.copy(POSTE_S); out.cap = SW.cap1 + (SW.capS - SW.cap1) * k; out.d = d - lv + SW.d2 + (SW.d3 - SW.d2) * k;
      return out;
    }
    if (t < RC.main) { // derrière la tête : décroche l'overshot, tire le tube à la main
      p.copy(POSTE_T).x += DECAL_TIR * lisse((t - RC.main + 0.9) / 0.9); out.cap = E_TUBE.capFin + capTir(t); out.d = d; // (pieds : piedsTir)
      return out;
    }
    if (t < RC.bas) { // au mât (sortieMat, posteMat) : recule de côté, le bas du tube au plancher ; le lâche appuyé et
      // descend de la plateforme ; le reprend et le tourne vers la porte à côté de lui ; le prend à la hanche
      out.d = d + pasMat(posteMat(sMat(t), true, out), 1); // (6e vague : posteMat)
      p.x += DECAL_TIR * (1 - lisse(sMat(t) / S_PLEIN.t[1])); // (parti de là où le tirage l'a laissé)
      return out;
    }
    d += L_S + TOUR * DEMI + L_D + L_C;
    if (t < RC.arr) { // porte le tube plein contre la hanche droite jusque devant la table, face à son chemin
      const P = portage(t); porteur(P.c, p, P.th);
      out.cap = -DEMI + P.th; out.d = d + L_ALLER * P.k;
      return out;
    }
    d += L_ALLER;
    const tab = vidage.table, uT = t - RC.arr;
    if (t < RC.dep) { // à la table : pose par bascule, puis le tube vide, pris et tourné vers la porte (pose-table.js)
      tab.placePlein(uT, POSTE_A, out); out.d = d + tab.pas('plein', uT, D_TABLE);
      out.cap = -Math.PI + angleRamene(out.cap + Math.PI); // (de −π/2 à −3π/2, sans saut d'un tour)
      return out;
    }
    d += D_TABLE;
    if (t < RC.vide) { // rapporte le tube vide contre la hanche gauche jusqu'au mât, face à son chemin
      const P = portage(t); porteur(P.c, p, P.th);
      out.cap = -3 * DEMI + P.th; out.d = d + L_RETOUR * P.k;
      return out;
    }
    d += L_RETOUR;
    if (t < RC.axe) { // au mât, chemin inverse (posteMat) : pose le bas du tube vide au plancher, monte la lance sur le
      // diabolo à deux mains, le lâche appuyé et remonte sur la plateforme, puis monte le bas du tube dans l'axe
      out.d = d + TOT_M[0] - pasMat(posteMat(sMat(t), false, out), 0); // (6e vague : posteMat, à rebours)
      return out;
    }
    d += L_V + L_W + TOUR * DEMI + L_S;
    if (t < RS.dep) { p.copy(POSTE_T).z += guideVide(t); out.cap = CAP_T; out.d = d; return out; } // le laisse glisser dans les tiges
    if (t < RK.dep) { trajetRod(t, d, out).p.z += guideVide(t); return out; }
    return trajetRack(t, d + pasRod(), out);
  }
  /** Corps de l'aide-foreur dans ses gestes avec la swivel et les rods (étape 5), pieds posés : bassin avancé (av) et
   *  déporté vers sa gauche (lat, m), genoux pliés (plie, m), dos penché (penche), tronc tourné (tourne) et incliné (incl) vers sa
   *  gauche (rad), en plus de ce que donne le corps appris (appris : sa part). À chaque coup, le bassin part AVANT_MAIN s avant la
   *  main : il s'arme (genoux pliés, tronc vers la pièce), puis passe de l'autre côté pendant que les jambes poussent ou que le
   *  poids tire ; l'épaule qui tire recule. Ampleurs : valeurs non validées. */
  const _gr = { av: 0, lat: 0, plie: 0, penche: 0, tourne: 0, incl: 0, appris: 1, talons: [0, 0] }; // (talons : du pied déchargé, rad)
  const AVANT_MAIN = 0.09;
  // corps d'un coup, de l'armé au fini : [bassin vers l'avant, vers la gauche (demi-course, m), genoux (m, + : il pousse, de
  // pliés à tendus ; − : il se laisse descendre en tirant), tronc penché, tourné, incliné (demi-course, rad)]
  const CORPS_DEV = [-0.034, 0.012, 0.04, -0.035, 0.11, 0.022]; // la gauche tire le bout vissé vers lui : les jambes l'éloignent du mât
  const CORPS_VIS = [-0.034, -0.016, 0.036, -0.04, -0.10, -0.028]; // la droite le tire vers lui
  const CORPS_POUSSE = [0.02, -0.06, 0.035, 0.015, -0.12, -0.07]; // il pousse la rod vers sa droite et vers le haut, d'un pas, jambes presque tendues
  const CORPS_ENTRE = [-0.007, 0.034, 0.016, 0.0, 0.06, 0.016]; // il pousse le bout mâle vers sa gauche, dans la tête (genoux peu pliés : plus bas, ses bras trop courts l'amèneraient la tête contre la rod)
  const TALON_ROULE = 0.34, TOURNE_M = 0.21; // rad : talon levé à chaque coup ; tronc tourné vers sa gauche derrière la tête (l'épaule droite avancée : sa main est la plus loin). Valeurs non validées
  const CORPS_ROULE = [-0.01, 0.085, 0.004, -0.01, 0.31, 0.09]; // la gauche tire : son poids va sur le pied gauche, l'épaule gauche recule ; la droite tire : l'inverse. (vague capte7 : jambes presque tendues ; plus bas, il devrait s'avancer, la tête contre la rod)
  const LACHE_RK = [0.85, 0.45, 0.95]; // s depuis RK.posem : la main gauche s'ouvre et part, la droite (avant elle), il commence à se relever (valeurs non validées)
  /** Suite de poses clés [temps, valeur], de l'une à l'autre en cloche. */
  const cles = (t, K) => { let v = K[0][1]; for (let i = 1; i < K.length && t > K[i - 1][0]; i++) v = mix(v, K[i][1], lisse((t - K[i - 1][0]) / (K[i][0] - K[i - 1][0]))); return v; };
  function gesteRod(t) {
    const g = _gr; g.av = g.lat = g.plie = g.penche = g.tourne = g.incl = g.talons[0] = g.talons[1] = 0; g.appris = 1;
    if (e.etape !== 4) return g;
    const de = (a, da, b, db) => Math.min(lisse((t - a) / da), 1 - lisse((t - b) / db)); // monte de a à a + da, redescend de b à b + db
    const effort = (x, w, C) => { // x : −1 armé → 1 fini
      g.av += C[0] * x * w; g.lat += C[1] * x * w; g.plie += Math.abs(C[2]) * (1 - Math.sign(C[2]) * x) / 2 * w;
      g.penche += C[3] * x * w; g.tourne += C[4] * x * w; g.incl += C[5] * x * w;
    };
    if (t < PO.s1) { // swivel dévissée de la tige forée, puis vissée sur la rod neuve, au support
      const u = t - PO.em + AVANT_MAIN, S = SW.t;
      const w1 = de(PO.em, 0.75, PO.em + S.devisse, 0.7), w2 = de(PO.em + S.face + 0.25, 0.85, PO.em + S.visse + 0.05, 0.6);
      g.av += 0.10 * de(PO.em, 0.85, PO.em + S.devisse + 0.1, 1.1);
      { const q = quarts(u - S.dev, COUPS_DEV); effort(q.s, q.w * w1, CORPS_DEV); }
      // (la swivel passe de deux mains à une : il la descend en pliant un peu les genoux, le poids vers elle, à sa droite)
      g.plie += 0.06 * de(PO.em + S.devisse + 0.1, 0.7, PO.em + S.descend - 0.3, 0.6); g.lat -= 0.035 * de(PO.em + S.devisse + 0.1, 0.8, PO.em + S.descend, 0.6); g.incl -= 0.05 * de(PO.em + S.devisse + 0.2, 0.7, PO.em + S.descend, 0.6);
      g.appris -= 0.85 * de(PO.em + S.devisse, 0.8, PO.em + S.marche + 0.4, 0.8);
      g.plie += 0.05 * de(PO.em + S.face, 1.0, PO.em + S.visse + 0.1, 0.7); g.av += 0.035 * w2; g.appris -= 0.4 * (w1 + w2);
      { const q = quarts(u - S.vis, COUPS_VIS); effort(q.s, q.w * w2, CORPS_VIS); }
    } else if (t > RS.arrive && t < RK.dep) { // rod swivel
      { // il la prend, les genoux pliés, se relève avec les jambes, bassin d'abord ; puis il la porte, buste un peu en arrière et
        // vers sa gauche : la swivel et sa hose tirent vers sa droite
        const w = de(RS.arrive + 0.5, 0.95, RS.l0 + 0.15, 1.35); g.plie += 0.30 * w; g.appris -= 0.5 * w; g.av -= 0.02 * w; g.incl += 0.05 * w; // (l'épaule gauche plus basse : le bout mâle est au sol)
        const p = de(RS.l0 + 0.5, 0.9, RS.porte - 0.1, 0.8); g.penche -= 0.075 * p; g.incl += 0.06 * p; g.lat += 0.025 * p;
      }
      g.appris -= 0.9 * de(RS.bord - 0.5, 0.5, RS.porte - 0.1, 0.8); // (montée : pas de geste des mains, le tronc reste droit au-dessus des jambes)
      if (t < RS.pose + 0.6) { // relevage : il se baisse avec le bout mâle, le cale, puis se redresse en marchant dessous ; lève enfin ce bout avec les jambes
        const a = RS.porte - AVANT_MAIN, c = RS.cale - AVANT_MAIN, r = RS.dresse - AVANT_MAIN, z = RS.pose;
        g.plie += cles(t, [[a, 0], [c - 0.2, 0.13], [c + 0.3, 0.11], [r - 0.3, 0], [r + 0.1, 0.03], [r + 0.65, 0.12], [z - 0.3, 0]]);
        g.lat += cles(t, [[a, 0], [c - 0.3, 0.03], [c + 0.45, 0.055], [c + 1.0, -0.02], [c + 1.6, 0.05], [r, -0.02], [r + 0.7, 0.05], [z - 0.2, -0.03], [z + 0.15, 0]]);
        g.penche += cles(t, [[a, 0], [c - 0.1, 0.13], [c + 0.4, 0.11], [r - 0.3, -0.05], [r + 0.55, 0.08], [z - 0.3, -0.05], [z + 0.3, 0]]);
        g.av += cles(t, [[c, 0], [r, -0.03], [r + 0.6, -0.03], [z, 0]]);
        g.incl += cles(t, [[a, 0], [c, 0.09], [c + 0.9, 0.08], [r, 0], [r + 0.55, 0.08], [z - 0.3, -0.05], [z + 0.3, 0]]); // (l'épaule gauche plus basse : sa main est la plus basse sur la rod)
      }
      { // la remonte sur le diabolo : armé vers sa gauche, genoux un peu pliés ; puis il pousse avec les jambes, d'un pas, épaule droite qui recule ;
        // il se redresse à chaque fin de poussée, et souffle debout avant de l'aligner
        const c = coupPoussee(t + AVANT_MAIN), P = POUSSES[c.j], n = POUSSES[c.j + 1] || P, r = c.arme;
        const w = de(RS.pose - 0.35, 0.6, RS.axe - 0.5, 0.5) * mix(P[4], n[4], r);
        effort(2 * c.kp - 1 - 2 * r, w, CORPS_POUSSE);
        g.plie -= 0.03 * c.souffle; g.penche -= 0.06 * c.souffle;
      }
      { const w = de(RS.axe - 0.8, 0.7, RS.visse - 0.1, 0.6); g.tourne += TOURNE_M * w; g.lat += 0.03 * w; }
      g.av += AVANCE_M * de(RS.axe - 1.4, 1.1, RS.visse + 0.1, 1.2); // rod entrée et vissée : le bassin s'avance vers le mât
      { // il pousse le bout mâle dans la tête, vers sa gauche, le corps avec la main droite
        const c = coupEntre(t + AVANT_MAIN), w = de(RS.axe - 0.35, 0.4, RS.entre - 0.05, 0.4);
        effort(2 * c.kp - 1 - 2 * c.kr, w * c.w, CORPS_ENTRE);
      }
      { // il visse : à chaque coup, son poids passe d'un pied à l'autre, l'épaule de la main qui tire recule, les genoux plient et
        // poussent ; une main tourne la rod pendant que l'autre, ouverte, va reprendre plus loin
        const w = de(RS.entre - 0.05, 0.4, RS.visse - 0.05, 0.5), x = t + AVANT_MAIN - RS.entre - T0_ROULE;
        if (w > 0) {
          const c = coupRoule(Math.max(0, x)), q = ROULES[c.j], q0 = ROULES[c.j - 1], sg = c.j % 2 ? -1 : 1;
          const p = mix(q0 ? -sg * q0[2] : -0.6, sg * q[2], c.k);
          effort(Math.max(-1, Math.min(1.25, p)), w, CORPS_ROULE);
          g.talons[0] = TALON_ROULE * w * lisse(-1.2 * p); g.talons[1] = TALON_ROULE * w * lisse(1.2 * p); // (le poids sur une jambe : l'autre talon se lève)
          g.incl += 0.05 * c.pause * w; // (arrêt : debout, il s'incline un peu vers le filet, à sa gauche)
          // (il change d'appui à chaque arrêt : le poids sur le pied gauche, il recule d'un pas du droit et se redresse, puis revient dessous ; au
          // premier, l'épaule gauche s'avance : cette main tient seule la rod)
          const a = RS.entre, [p1, p2] = T_APPUI, r1 = w * de(a + p1 + 0.05, 0.45, a + p1 + ROULES[2][3] - 0.2, 0.5), r2 = w * de(a + p2 - 0.12, 0.9, a + p2 + ROULES[3][3] - 0.65, 0.7), r3 = w * de(a + p2 + ROULES[3][3] - 0.5, 0.4, a + p2 + ROULES[3][3] + 0.35, 0.5);
          g.lat += 0.05 * r1 + 0.02 * r2; g.av -= 0.12 * r1 + 0.09 * r2; g.tourne -= 0.28 * r1 + 0.12 * r2 + 0.24 * r3; // (r3 : la droite a repris la rod, la gauche pas encore)
          const plat = 1 - Math.max(de(a + p1 - 0.3, 0.3, a + p1 + ROULES[2][3] + 0.15, 0.3), de(a + p2 - 0.3, 0.3, a + p2 + ROULES[3][3] + 0.15, 0.3)); // (talon reposé avant chaque pas)
          g.talons[0] *= plat; g.talons[1] *= plat;
        }
      }
      // (pieds replacés : le bassin passe d'un appui à l'autre sans à-coup)
      g.appris -= 0.5 * de(RS.porte + 0.6, 0.8, RS.visse - 0.3, 0.6) + 0.3 * de(RS.porte + 0.6, 0.8, RS.pose - 0.2, 0.6);
    } else if (t >= RK.face - 0.6 && t < PO.s2) { // rod suivante
      const p = RK.prise, d = RK.tire, b = RK.bascule, l = RK.leve, o = RK.porte, f = RK.posef, c = RK.glisse, m = RK.posem;
      // il se cale, genoux pliés, la décolle du rack en reculant tout le corps ; pendant la bascule, le poids à l'opposé du haut qui
      // descend vers sa gauche ; il se baisse avec elle, puis la lève à plat avec les jambes ; il accompagne le bout femelle sur le
      // support, puis s'accroupit pour poser le bout mâle
      // (la rod au plancher, il reste accroupi : il pèse dessus, regarde si elle tient, lâche une main, puis l'autre ; il se relève ensuite avec les
      // jambes, r → fin, le tronc encore un peu penché au début)
      const n = RK.fin, r = m + LACHE_RK[2];
      g.plie += cles(t, [[RK.face - 0.5, 0], [p - 0.2, 0.10], [p + 0.15, 0.11], [d - 0.1, 0], [b - 0.8, 0], [b, 0.05], [b + 0.5, 0.06], [l - 0.4, 0], [o + 0.1, 0.01], [f - 0.1, 0.10], [f + 0.6, 0.02], [c + 0.1, 0.03], [m - 0.25, 0.27], [r, 0.27], [n + 0.05, 0]]);
      g.av += cles(t, [[RK.face - 0.5, 0], [p - 0.1, 0.055], [p + 0.75, -0.065], [d + 0.3, -0.01], [b, 0.02], [l, -0.03], [f - 0.2, 0.01], [m - 0.3, -0.04], [m + 0.1, -0.04], [m + 0.4, -0.01], [r, -0.04], [n, 0]]);
      g.lat += cles(t, [[d - 0.4, 0], [d + 0.9, -0.06], [b, -0.04], [l - 0.3, 0.02], [o, 0], [f - 0.2, 0.055], [f + 0.7, 0], [c + 0.2, 0], [m - 0.4, -0.06], [m + 0.3, -0.06], [r, 0.03], [n, 0]]);
      g.penche += cles(t, [[RK.face - 0.5, 0], [p, 0.09], [p + 0.8, -0.09], [d + 0.5, -0.08], [d + 1.5, -0.08], [b, 0], [l - 0.4, -0.07], [o, -0.05], [f - 0.1, 0.04], [f + 0.8, 0], [m, 0.02], [m + 0.35, 0.08], [r, 0.06], [r + 0.5, 0.12], [n, 0]]);
      g.incl += cles(t, [[d - 0.4, 0], [d + 0.9, -0.09], [b, -0.05], [l, 0], [o + 0.2, 0], [f - 0.1, 0.06], [f + 0.8, 0], [c + 0.2, 0], [m - 0.3, -0.07], [m + 0.3, -0.07], [r, 0], [n, 0]]);
      g.appris -= 0.4 * de(c + 0.15, 1.2, r, 0.9) + 0.4 * de(p - 0.6, 0.6, l - 0.4, 0.8);
    }
    return g;
  }
  /** Corps de l'aide-foreur dans la manutention des tubes au mât (4e vague), pieds posés, en plus de ce que donne le corps
   *  appris : mêmes grandeurs que gesteRod, plus incl (tronc incliné vers sa gauche, rad). Le tube descendu, il pèse dessus
   *  pour vérifier l'appui ; il se place, prend la charge avec les jambes et se penche à l'opposé du tube, puis bouge ; tube vide :
   *  à chaque montée, le bassin part du pied droit, bas, et pousse vers la gauche et le haut, les bras finissent.
   *  Ampleurs : valeurs non validées. */
  const _gm = { av: 0, lat: 0, plie: 0, penche: 0, tourne: 0, incl: 0 };
  const POUSSE_V = [-0.13, 0.09]; // m : bassin vers le mât, au départ et à la fin de chaque poussée du tube vide
  function gesteMat(t) {
    const g = _gm; g.av = g.lat = g.plie = g.penche = g.tourne = g.incl = 0;
    if (e.etape !== 4 || t < RC.main || t > RS.dep || (t > RC.bas + 1 && t < RC.vCouche - 0.5)) return g;
    const de = (a, da, b, db) => Math.min(lisse((t - a) / da), 1 - lisse((t - b) / db));
    if (t < RC.arr) {
      if (t < RC.sol + 0.6) { // S (6e vague) : à chaque descente, il se met en contrepoids du tube : le bassin recule, le tronc se redresse (7e vague : à la 1re, il freine le tube
      // sur la jambe avant, genou plié, le bassin entre ses pieds décalés, PAS_S)
        const T = S_PLEIN.t, I = (n) => RC.main + S_PLEIN.D * T[n];
        const a = de(RC.main + 0.5, 0.9, I(1) - 0.35, 0.6), b = de(I(3) - 0.2, 0.6, I(4) - 0.3, 0.6), c = de(I(6) - 0.1, 0.9, I(7) + 0.1, 0.9);
        g.av += -0.01 * a - 0.05 * b - 0.05 * c; g.lat += 0.06 * a; g.penche += -0.06 * a - 0.10 * b + 0.05 * c; g.incl += -0.03 * a + 0.05 * b; g.tourne += 0.06 * a;
      }
      const w = de(RC.sol + 0.12, 0.25, RC.sol + 0.42, 0.3); // il pèse sur le tube posé
      g.av += 0.04 * w; g.penche += 0.10 * w; g.plie += 0.02 * w;
      // il se place, plie, puis décolle la lance du diabolo en se redressant, le tronc en arrière et à l'opposé du tube
      const p = de(RC.dresse - 0.75, 0.6, RC.dresse + 0.05, 0.75), l = de(RC.dresse, 0.6, RC.dresse + 1.1, 1.2);
      g.plie += 0.075 * p; g.av += 0.04 * p - 0.06 * l; g.lat += -0.05 * p + 0.04 * l; g.penche += 0.10 * p - 0.13 * l; g.tourne += -0.10 * p + 0.10 * l;
      g.incl += -0.06 * p + 0.19 * de(RC.dresse + 0.1, 0.8, RC.couche - 1.1, 0.9);
      g.plie += 0.03 * de(RC.dresse + 1.0, 0.8, RC.couche - 0.8, 0.8); // (genoux fléchis en marchant avec la charge)
      // prise à la hanche (H_P) : il se penche sur le tube, le bassin vers lui ; l'essai : il tire vers le haut, le tronc à l'opposé, et
      // porte le poids d'un pied à l'autre en cherchant l'équilibre ; puis le bassin passe sous la charge, de l'autre côté
      const u = t - RC.couche, d2 = (a, da, b, db) => de(RC.couche + a, da, RC.couche + b, db), [e0, e1] = H_P.essai, [l0, l1] = H_P.leve;
      if (u > -1) {
        const vers = d2(-0.9, 0.8, l0, 1.0), bas = d2(H_P.droite[0] - 0.1, 0.7, l0, 1.2), es = d2(e0, 0.45, e1 + 0.05, 0.4), le = d2(l0, 1.1, l1 - 0.2, 0.8);
        g.penche += 0.05 * vers + 0.09 * bas - 0.05 * es - 0.05 * le; g.av += -0.04 * bas + 0.03 * le; g.lat += -0.04 * bas + 0.05 * es + 0.03 * le;
        g.incl += -0.015 * vers + 0.05 * es - 0.03 * le;
      }
    } else if (t < RC.vSol) { // tube vide (vague capte6) : il se baisse vers le bas du tube qui se pose, puis se redresse, le bassin d'abord,
      // en marchant sous le tube : le poids part du pied droit, passe sur le gauche ; le tronc, penché, finit droit, un peu en arrière
      const p = de(RC.vCouche - 1.8, 1.6, RC.vCouche + 0.1, 0.9), l = de(RC.vCouche + 0.4, 1.0, RC.vDresse - 1.2, 1.2);
      g.av += -0.05 * p + 0.03 * l; g.lat += -0.07 * p + 0.06 * l; g.penche += 0.13 * p - 0.06 * l; g.incl += -0.10 * p + 0.09 * l;
    } else { // tube vide monté dans l'axe : à chaque poussée, tout le corps va du pied de derrière vers le mât (+z) et vers le haut, les
      // bras finissent ; entre deux, il se rabaisse en reculant, le poids sur le pied de derrière
      const T = S_VIDE.t, at = (u) => { // part de la poussée (0 → 1) à u s
        const s = u < RC.axe ? 1 - Math.max(0, u - RC.vSol) / S_VIDE.D : 0;
        for (let j = 2; j >= 0; j--) {
          const a = T[3 * j], b = T[3 * j + 1];
          if (s > b) return j < 2 ? 1 - lisse((T[3 * j + 3] - s) / (T[3 * j + 3] - b)) : 0; // (il se replace)
          if (s >= a) return lisse((b - s) / (b - a) / 0.85);
        }
        return 1;
      };
      const w = Math.min(lisse((t - RC.vSol + 0.7) / 0.7), 1 - lisse((t - RC.axe + 0.9) / 1.4)), k = at(t + 0.12), q = at(t);
      const z = w * mix(POUSSE_V[0], POUSSE_V[1], k), c = Math.cos(_ta.cap), sn = Math.sin(_ta.cap); // (m, vers le mât)
      g.av += z * c; g.lat -= z * sn;
      g.incl += w * (0.25 * q - 0.13) * -sn; g.penche += w * (0.15 - 0.22 * q); g.tourne += w * (0.24 * q - 0.12);
    }
    return g;
  }
  // Appuis à l'effort (rods) : place voulue de chaque pied [vers sa gauche, vers l'avant] (m, depuis le point sous son
  // bassin), à partir de l'instant donné : 45 à 55 cm entre les chevilles, un pied devant l'autre. Entre deux coups, il replace un
  // pied (même orientation : l'autre ne bouge pas) pendant que le poids est sur l'autre (gesteRod). L'allure pose les pieds par petits pas levés ; ±0,12 et 0 : pieds de la marche. Valeurs non validées.
  const E_PIEDS = 0.12; // demi-écart debout (personnage.js, ECART_PIEDS)
  const T_APPUI = [2, 3].map((j) => T0_ROULE + ROULES.slice(0, j).reduce((s, q) => s + q[0] + q[3], 0)); // pieds replacés pendant le vissage (s après RS.entre)
  let appuisRod = null;
  const _app = { ecart: 0, biais: 0, dx: 0, dz: 0 }, _pApp = new THREE.Vector3(), _pas4 = [0, 0, 0, 0];
  function appuis(t) {
    appuisRod ||= [
      [PO.em - 0.55, 0.19, 0.055, -0.235, -0.14], [PO.em + SW.t.devisse + 0.25, 0.12, 0, -0.12, 0], // dévisse la swivel : le pied droit en arrière
      [PO.em + SW.t.face - 0.35, 0.23, 0.05, -0.21, -0.10], [PO.em + SW.t.visse + 0.2, 0.12, 0, -0.12, 0], // la visse sur la rod neuve
      [RC.vide + 1.0, 0.22, 0.04, -0.22, -0.10], [RC.vCouche + 0.15, 0.12, 0, -0.12, 0], // pose le bas du tube vide : les pieds écartés, puis il avance sous le tube
      [RC.vSol - 1.35, 0.20, 0, -0.14, 0], [RC.vSol + S_VIDE.D * (1 - S_VIDE.t[5]), 0.25, 0.05, -0.17, -0.09], [RC.axe - 1.9, 0.12, 0, -0.12, 0], // le monte dans l'axe : un pas entre deux poussées
      [RS.arrive - 0.3, 0.23, 0.07, -0.23, -0.07], [RS.leve, 0.12, 0, -0.12, 0], // se baisse et prend la rod swivel
      [RS.porte - 0.2, 0.21, -0.01, -0.20, -0.13], // (le pied droit, monté le premier, reste un peu derrière) au mât : cale le bout mâle, dresse la rod, la remonte sur le diabolo
      [RS.axe - 1.5, 0.21, -0.05, -0.21, 0.05], // l'entre
      [RS.entre + T_APPUI[0] + 0.05, 0.21, 0.01, -0.18, -0.23], [RS.entre + T_APPUI[0] + ROULES[2][3] - 0.2, 0.21, 0.01, -0.25, 0.02], // la visse : au premier arrêt, un pas en arrière du pied droit, puis il revient…
      [RS.entre + T_APPUI[1] + 0.05, 0.21, 0.01, -0.14, -0.27], [RS.entre + T_APPUI[1] + ROULES[3][3] - 0.60, 0.21, 0.01, -0.23, 0.02], // … au second, pareil : il souffle debout, puis revient sous la rod
      [RS.visse + 0.1, 0.12, 0, -0.12, 0],
      [RK.face - 0.3, 0.20, 0.08, -0.20, -0.08], [RK.prise + 0.05, 0.12, 0, -0.12, 0], // la rod suivante, au rack
      [RK.bascule - 0.45, 0.21, 0.05, -0.21, -0.05], [RK.leve - 0.2, 0.12, 0, -0.12, 0], // la lève à plat
      [RK.glisse - 1.4, 0.23, 0.05, -0.23, -0.06], [PO.s2 + 0.35, 0.12, 0, -0.12, 0], // pose le bout mâle au plancher
      [tAttente() + 2.5, 0.21, 0.11, -0.13, -0.07], [tAttente() + 8.4, 0.13, -0.08, -0.21, 0.12], [D.ajout - 3.2, 0.12, 0, -0.12, 0], // attend dehors : un pied devant l'autre, puis l'autre
    ];
    if (e.etape !== 4 || t < appuisRod[0][0]) return null;
    const q = _pas4; q[0] = 0.12; q[1] = 0; q[2] = -0.12; q[3] = 0;
    for (const a of appuisRod) {
      if (t <= a[0]) break;
      const k = lisse((t - a[0]) / 0.35);
      for (let i = 0; i < 4; i++) q[i] = mix(q[i], a[i + 1], k);
    }
    const l = q[0] - q[2], v = q[1] - q[3], c = Math.cos(_ta.cap), s = Math.sin(_ta.cap), ml = (q[0] + q[2]) / 2, mv = (q[1] + q[3]) / 2;
    _app.ecart = Math.hypot(l, v) / (2 * E_PIEDS) - 1;
    if (_app.ecart < 1e-3) return null;
    _app.biais = Math.atan2(-v, l); _app.dx = ml * c + mv * s; _app.dz = mv * c - ml * s;
    return _app;
  }
  /** Trajet de l'aide-foreur pour la rod suivante (de RK.dep au signe du foreur) ; d : pas faits à RK.dep. */
  function trajetRack(t, d, out) {
    const n = rangRack(), C = allerK(n), p = out.p, c1 = C.cap(1), A_TOUR = aTour(n);
    if (t < RK.marche) { // recule d'un pas (ses pieds s'écartent du traîneau), puis se retourne vers le bord de la plateforme
      const kr = kRecul(t), kc = kTour(t);
      p.lerpVectors(POSTE_M2, P_RECUL, kr); out.cap = CAP_M2 + A_TOUR * kc;
      out.d = d + POSTE_M2.distanceTo(P_RECUL) * kr + TOUR * Math.abs(A_TOUR) * kc;
      return out;
    }
    d += TOUR * Math.abs(A_TOUR) * kTour(t) + POSTE_M2.distanceTo(P_RECUL);
    if (t < RK.arrive) { // descend de la plateforme et va devant la rod à prendre (le demi-tour finit dans les premiers pas)
      const k = C.k((t - RK.marche) * C.W / ALLER_K.W);
      C.point(k, p); out.cap = C.cap(k) - A_TOUR * (1 - kTour(t)); out.d = d + (C.L + D_LK) * k;
      return out;
    }
    d += C.L + D_LK;
    if (t < RK.face) { // se tourne face au rack
      const k = lisse((t - RK.arrive) / (RK.face - RK.arrive));
      p.copy(P_RK).x += PAS_RK.x * n; out.cap = mix(c1, CAP_RK, k); out.d = d + TOUR * Math.abs(CAP_RK - c1) * k;
      return out;
    }
    d += TOUR * Math.abs(CAP_RK - c1);
    out.cap = CAP_RK; // toujours face au rack : pas en arrière, puis de côté, la rod devant lui
    placeRk(t, p, n); out.d = d + pasPlaceRk(t, n);
    return out;
  }
  /** Trajet de l'aide-foreur avec la rod swivel (de RS.dep au signe du foreur) ; d : pas faits à RS.dep. */
  function trajetRod(t, d, out) {
    const p = out.p;
    const c0 = ALLER_R.cap(0), c1 = ALLER_R.cap(1);
    if (t < RS.marche) { // recule d'un pas (loin du support et de la poutre du mât), puis se tourne vers l'arrière de la plateforme
      const u = (t - RS.dep) / (RS.marche - RS.dep), kr = lisse(u / 0.8), kc = lisse((u - 0.3) / 0.7); // (pas lents : courts)
      p.lerpVectors(POSTE_T, P_RECUL_T, kr); out.cap = mix(CAP_T, c0, kc);
      out.d = d + POSTE_T.distanceTo(P_RECUL_T) * kr + TOUR * Math.abs(c0 - CAP_T) * kc;
      return out;
    }
    d += TOUR * Math.abs(c0 - CAP_T) + POSTE_T.distanceTo(P_RECUL_T);
    if (t < RS.arrive) { // descend de la plateforme, contourne le support par le côté de la clôture, passe derrière la rod
      const k = ALLER_R.k(t - RS.marche);
      ALLER_R.point(k, p); out.cap = ALLER_R.cap(k); out.d = d + ALLER_R.L * k;
      return out;
    }
    d += ALLER_R.L;
    if (t < RS.leve) { // se tourne face à la rod (et à la foreuse), se baisse, la prend et la soulève
      const k = lisse((t - RS.arrive) / 0.7);
      p.copy(P_PRISE); out.cap = mix(c1, CAP_PRISE, k); out.d = d + TOUR * Math.abs(CAP_PRISE - c1) * k;
      return out;
    }
    d += TOUR * Math.abs(CAP_PRISE - c1);
    if (t < RS.porte) { // la porte devant lui, à hauteur des hanches, et monte sur la plateforme
      const k = PORT_R.k(t - RS.leve);
      placePort(t - RS.leve, p); out.cap = CAP_PRISE + 0.5 * (PORT_R.cap(k) - CAP_PRISE) * Math.min(1, 4 * k, 4 * (1 - k)); out.d = d + PORT_R.L * k;
      return out;
    }
    d += PORT_R.L;
    // dresse la rod en avançant dessous, la remonte sur le diabolo en marchant avec elle, finit derrière la tête (PAS_M)
    const m = placeMonte(t, _pMo), A_TOUR = aTour(); // (A_TOUR : vers la rod qu'il ira prendre au rack)
    p.copy(m.p).lerp(P_RECUL, kRecul(t)); out.cap = m.cap + A_TOUR * kTour(t); out.d = d + m.d + TOUR * Math.abs(A_TOUR) * kTour(t) + POSTE_M2.distanceTo(P_RECUL) * kRecul(t);
    return out;
  }

  // prises du portage à la hanche : portage-hanche.js (PORT ; mainsHanche)
  // corps pendant le portage : portage-hanche.js (corpsPortage) ; tube qui balance : balanceTube
  const balanceTube = creerBalancement(TUBE_L);
  // prises au mât (7e vague b) : la main droite toujours du côté du bas du tube, la gauche du côté de la lance, ECART_M (4e vague : 0,55, avant 0,42) l'une
  // de l'autre (m, le long du tube) ; places visées devant lui (m du bassin : devant, à droite ou à gauche, hauteur au-dessus
  // de ses pieds) quand le tube est incliné devant lui ; valeurs d'aspect, non validées
  const ECART_M = 0.55, VISE_D = [0.30, 0.20, 1.10], VISE_G = [0.30, 0.14, 1.27];
  // G : jusqu'à S_VERIF, les deux mains sur le tube posé, il appuie dessus et vérifie qu'il tient ; puis la droite s'ouvre et va,
  // tout près du tube, vers sa prochaine prise pendant qu'il descend de la plateforme ; la gauche reste dessus, desserrée, et
  // glisse avec lui. OUVRE_G : de s, début et fin de l'ouverture, début et fin de la reprise [tube vide, plein] ; LOIN_G : écart de la main ouverte
  // (vers lui, vers le bas, m). Valeurs non validées
  const S_VERIF = 1.21, OUVRE_G = [[1.1, 1.3, 1.72, 1.9], [1.2, 1.32, 1.80, 1.95]], LOIN_G = [0.10, 0.07];
  // tube plein repris au plancher (5e vague) : droite plus basse le long du tube (m), écart entre les mains (m). Valeurs non validées
  const PRISE_BAS = -0.05, PRISE_ECART = 0.48;
  const PART_G = 0.15; // (tube vide : part de la prise « paume dessous » de la main gauche au début de la dernière montée ; valeur non validée)
  const GLISSE_D = 0.2; // m : la droite prend le tube d'abord un peu en arrière du point d'équilibre, puis glisse jusqu'à lui (valeur non validée)
  const MV_D = [0.90, 0.74], MV_G = [1.13, 0.94]; // (tube vide : hauteur des mains sur le tube, m au-dessus de son bout posé : tube appuyé sur le diabolo, tube couché ; valeurs non validées)
  const S_REPRISE = [3.77, 3.02], FIN_REPRISE = [3.99, 3.3]; // (de s : début et fin, tube vide et plein) la main gauche change de prise : tube arrêté contre la hanche (tube plein : son pied encore au plancher)
  const X_PG = [D_FIN[0], 0.64, 1.28, 1.68], X_PD = [D_FIN[1], 0.40, 0.93, 1.30]; // S : places des mains le long du tube plein (m du bas) avant et après chaque reprise (S_PLEIN ; tube vide : X_VG, X_VD)
  // écart de la main qui change de prise (vers sa gauche, vers le haut, part du bras relâchée, vers lui) : la gauche passe
  // par-dessus la droite, puis chacune remonte ouverte, tout près du tube ; valeurs d'aspect
  const EC_PASSE = [0.09, 0.07, 0.3, 0.05], EC_GLISSE = [0.01, 0, 0.12, 0.035];
  const EC_FERME = [0, 0, 0, 0.004, 0.4]; // (tube plein : la main ne quitte pas le tube, elle glisse à peine desserrée ; 5e nombre : part de l'ouverture)
  const _mV = new THREE.Vector3(), _mA = new THREE.Vector3(), _mH = new THREE.Vector3(), _mW = new THREE.Vector3(), _mX = new THREE.Vector3(), _mR = new THREE.Vector3(), _uTir = new THREE.Vector3(), _aTir = new THREE.Vector3(), _dsW = new THREE.Vector3();
  const _dsB = new THREE.Vector3(), _dsC = new THREE.Vector3(), _dsP = new THREE.Vector3();
  const _mo = new THREE.Vector3(), _mp = new THREE.Vector3(), _mq = new THREE.Vector3(), _mt = new THREE.Vector3();
  const _hW = [new THREE.Vector3(), new THREE.Vector3()], _hG = new THREE.Vector3();
  /** Point de l'axe du tube le plus près de q (à plus de 0,1 m des bouts), repère monde. */
  const _pA = new THREE.Vector3(), _pF = new THREE.Vector3(), _pD = new THREE.Vector3();
  function pres(tube, q, out) {
    const el = tube.matrix.elements;
    _pA.set(el[12], el[13], el[14]); // bout avant
    _pF.set(el[0], el[1], el[2]).normalize(); // vers le bout avant
    const s = Math.max(0.1, Math.min(TUBE_L - 0.1, -_pD.subVectors(q, _pA).dot(_pF)));
    return out.copy(_pA).addScaledVector(_pF, -s);
  }

  /** Genoux pliés de l'aide-foreur (0 → 1) à l'instant t de l'étape (après trajetAide(t, _ta)) : le bout du tube quitte
   *  le plancher (tube plein) ou s'y pose (tube vide). */
  function baisseAide(t) {
    if (e.etape !== 4 || !_ta.b.dedans) return 0;
    // (bas du tube plein posé au plancher vers RC.sol, repris vers RC.couche ; tube vide posé vers RC.vCouche, repris
    // vers RC.vSol : genoux pliés au plus bas à ce moment, valeurs non validées)
    const creux = (a, m0, m1, b) => (t >= a && t < b ? Math.min(lisse((t - a) / (m0 - a)), 1 - lisse((t - m1) / (b - m1))) : 0);
    // (au sol, genoux à peine pliés : le tube passe devant sa cuisse droite ; il les plie dès qu'il tire le pied du tube
    // vers lui, avant que la lance quitte le diabolo)
    // (décrochage et tirage à la main : genoux qui fléchissent un peu à chaque traction, corpsTir ; pas plus bas : les poignets
    // montent d'autant au-dessus des épaules)
    if (t >= PO.tube && t < RC.main) return corpsTir(t).bas / PLIE;
    // (prise à la hanche : milieu du tube à 0,62 m du plancher, pied encore au plancher : genoux bien pliés, K_HANCHE)
    // (et quand la lance quitte le diabolo, ou s'y pose : tube vide)
    // (à la hanche : ses genoux se tendent en même temps que le tube monte, kH)
    // (S : plieS ; il se redresse en lâchant le tube posé, se baisse pour prendre le tube vide appuyé)
    if (t >= RC.main && t < RC.sol) return plieS(sMat(t), true);
    if (t >= RC.vSol && t < RC.axe) return plieS(sMat(t), false);
    if (t >= RC.sol && t < RC.bas) return Math.max(PLIE_S[0][3] * (1 - lisse((t - RC.sol - 0.4) / 0.75)), 0.4 * creux(RC.dresse - 0.7, RC.dresse - 0.1, RC.dresse + 0.8, RC.dresse + 1.6), (K_HANCHE + K_BAS_H * lisse((t - RC.couche - H_P.droite[0] + 0.1) / 0.75)) * lisse((t - RC.couche + 1.5) / 1.4) * (1 - kHP(sMat(t + 0.12)))); // (les jambes poussent 0,12 s avant que le tube monte)
    // (tube vide : au plus bas quand le bas touche le plancher, debout une seconde et demie plus tard)
    if (t >= RC.vide && t < RC.vSol) return Math.max(K_HANCHE_V * lisse((t - RC.vCouche + 1.9) / 1.8) * (1 - lisse((t - RC.vCouche - 0.15) / 1.4)), PLIE_S[1][2] * lisse((t - RC.vSol + 0.6) / 0.6));
    return 0;
  }

  // Regard au sol avant un obstacle : quand son trajet franchit, dans les 2,7 s qui viennent, la marche de la plateforme
  // (en montant ou en descendant) ou l'ouverture de la porte de la clôture, il baisse la tête vers le sol, 1 à 1,5 m
  // devant ses pieds, pendant environ une seconde (de 1,9 s à 0,6 s avant que son bassin y passe ; trajet suivi pas à pas,
  // avec ses ralentissements et ses courbes), puis relève la tête en la franchissant ; seulement en avançant (pas en
  // reculant ni de côté). La tête n'y va qu'aux 6/10 (les yeux font le reste). wSol : part du regard au sol (0 → 0,6) ;
  // rSol : point du sol regardé. (valeurs non validées)
  const rSol = new THREE.Vector3();
  const _tc = { p: new THREE.Vector3(), cap: 0, d: 0, kv: 0, b: enc.etat() };
  let wSol = 0, vAide = 0; // (vAide : vitesse de l'aide-foreur, m/s)
  function regardSol(t, p, u, v, f) {
    wSol = 0;
    if (v < 0.15 || u.x * f.x + u.z * f.z < 0.5) return;
    const y0 = solAide.dur(p.x, p.z), xP = porte ? porte.axe.x : -3.01;
    let px = p.x, tauE = -1, sR = 0;
    for (let tau = 0.3; tau <= 2.71; tau += 0.3) {
      const q = trajetAide(t + tau, _tc).p;
      const sq = Math.hypot(q.x - p.x, q.z - p.z);
      if (sq <= 1.5) { sR = sq; rSol.copy(q); } // point du trajet le plus loin à moins de 1,5 m
      // bord de la plateforme ; ouverture de la porte (z −0,85 à 0,13)
      if (Math.abs(solAide.dur(q.x, q.z) - y0) > 0.05 || ((q.x - xP) * (px - xP) < 0 && q.z > -1.0 && q.z < 0.3)) { tauE = tau; break; }
      px = q.x;
    }
    if (tauE < 0) return;
    wSol = 0.6 * Math.min(1, (v - 0.15) / 0.2) * lisse((2.1 - tauE) / 0.5) * lisse((tauE - 0.3) / 0.5);
    // au moins 1 m devant lui, le long de son chemin s'il est plus court
    if (sR < 1.0) rSol.set(p.x + u.x, 0, p.z + u.z);
    rSol.y = solAide.dur(rSol.x, rSol.z);
  }

  /** Charge portée à l'instant t (personnage.js, allure et poser) : tubes à la hanche (portage-hanche.js, chargePortage),
   *  rods portées devant lui (charges : valeurs non validées). */
  // (rod portée devant à deux mains, charge centrée : ≈ 0,6 du tube plein ; valeur non validée)
  const CH_ROD = 0.6;
  function chargeAide(t, out) {
    out.charge = 0; out.coteCharge = 0; out.chargeEpaule = 0;
    if (e.etape !== 4 || chargePortage(t, RC, out)) return;
    if (t > RS.l0 && t < RS.pose) { // rod swivel portée devant lui à deux mains, à hauteur des hanches : charge
      // centrée (côté 0), du lever (→ leve) jusqu'à ce qu'il lève le bout swivel vers le diabolo
      out.charge = CH_ROD * Math.min(lisse((t - RS.l0) / (RS.leve - RS.l0)), 1 - lisse((t - RS.porte - 0.5) / (RS.cale - RS.porte - 0.5)));
    } else if (t > RK.bascule && t < RK.glisse) { // rod suivante levée à plat devant lui, portée au-dessus du support
      out.charge = CH_ROD * Math.min(lisse((t - RK.bascule) / (RK.leve - RK.bascule)), 1 - lisse((t - RK.posef) / (RK.glisse - RK.posef)));
    }
  }

  // Talon du pied déchargé qui se lève de a (rad), le pied roulant sur sa plante (après allure, pied posé) : mêmes cotes que
  // personnage.js (de la cheville à la plante, hauteur de la plante)
  const PLANTE = 0.1377, H_PLANTE = 0.0377;
  function leverTalon(i, a) {
    if (a < 1e-3 || pasAide.roule[i]) return;
    const y0 = CHEVILLE - H_PLANTE, df = PLANTE * (1 - Math.cos(a)) + y0 * Math.sin(a), yaw = pasAide.capPieds[i];
    pasAide.pieds[i].x += Math.sin(yaw) * df; pasAide.pieds[i].z += Math.cos(yaw) * df;
    pasAide.pieds[i].y += H_PLANTE + PLANTE * Math.sin(a) + y0 * Math.cos(a) - CHEVILLE;
    pasAide.roule[i] = -a; pasAide.orteils[i] = a;
  }

  const basA = { t: Infinity, y: 0 }; // hauteur de son bassin à la dernière image de l'étape 5 (swivelPortee)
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
    pasAide.t = e.hPas; // (pied posé qui garde sa place et son orientation d'une image à l'autre, même quand l'étape change : allure)
    chargeAide(t, pasAide); // (tube porté d'un côté : il marche autrement ; allure, poser)
    // entrée derrière la tête (PO.e2 → PO.tube) : le pied qui monte sur la plateforme monte moins vite (sinon la cheville
    // bondit de 8,6 cm en une image ; valeur non validée)
    pasAide.vMontee = e.etape === 4 && t >= PO.e2 && t < PO.tube ? 1.7 : 0;
    // il quitte la plateforme à côté du tube plein (RC.sol → RC.dresse) : le pied descend moins vite (sinon la cheville
    // tombe de 13 cm en une image ; valeur non validée)
    pasAide.vDescente = e.etape === 4 && t >= RC.sol && t < RC.dresse ? 1.5 : 0;
    // arrêté à la fin de la sortie au mât (tube plein à la hanche) : le pied gauche repart le premier vers la table,
    // comme au commit 8f1a0c1, quel que soit le chemin fait avant
    if (e.etape === 4 && t > RC.bas - 0.2 && t < RC.bas) premierPas(pasAide, 1);
    // de même au mât, arrêté avant de marcher à côté du tube plein (RC.dresse) et avant de remonter le tube vide dans l'axe
    // (RC.vSol) : le bon pied part le premier, sa jambe loin du tube, et il s'arrête pieds côte à côte (7e vague b)
    // (et quand il recule de côté pour descendre de la plateforme, RC.sol : sinon le pied droit part déjà levé et saute)
    if (e.etape === 4 && t > RC.sol - 0.1 && t < RC.sol + 0.1) premierPas(pasAide, 1);
    if (e.etape === 4 && t > RC.dresse - 0.1 && t < RC.dresse) premierPas(pasAide, PIED_MAT[0]);
    if (e.etape === 4 && t > RC.vSol - 0.1 && t < RC.vSol) premierPas(pasAide, PIED_MAT[1]);
    // de même au départ vers la rod swivel (RS.dep) : il recule d'un pas, le pied gauche part le premier (en reculant :
    // premierPas(…, 1)), comme au commit 8f1a0c1 ; sinon c'est le droit qui partait, d'abord du mauvais côté
    if (e.etape === 4 && t > RS.dep - 0.2 && t < RS.dep) premierPas(pasAide, 1);
    // de même au départ du retour avec le tube vide (RC.dep, il recule : premierPas(…, 0)) : le pied droit part le
    // premier, comme avant la 6e vague, quelle que soit la place du tube vide sur la caisse (vidage-carotte.js, L_ATT2)
    if (e.etape === 4 && t > RC.dep - 0.2 && t < RC.dep) premierPas(pasAide, 0);
    // de même quand il tire la rod du rack (RK.prise, accroupi, pieds posés : il recule) : sinon le pied qui part dépend
    // des pas faits depuis RS.dep (quelques centimètres de plus au mât suffisent à l'inverser), il sort de l'enceinte
    // sur l'autre pied, s'arrête les pieds de travers, et le départ vers la table du vidage (réglé pour des pieds côte
    // à côte, PIED_VID) se fait du mauvais pied : pied posé resté 0,67 m derrière, bassin descendu de 35 cm (essai
    // depart.cjs)
    if (e.etape === 4 && t > RK.prise - 0.2 && t < RK.prise) premierPas(pasAide, PIED_RK);
    if (e.etape === 4 && t > RS.cale - 0.35 && t < RS.cale - 0.1) premierPas(pasAide, 1); // (il avance sous la rod qui se dresse : le pied droit, resté derrière, d'abord)
    if (e.etape === 4 && t > PO.s2 + S_AJOUT.part - 0.15 && t < PO.s2 + S_AJOUT.part) premierPas(pasAide, 1); // (signe fait, il part vers la porte)
    if (e.etape === 4 && t > RS.axe - 1.7 && t < RS.axe - 1.3) premierPas(pasAide, 1); // (dernier pas vers l'arrière de la tête : le pied droit d'abord, sinon il finit au-delà du bord de la plateforme)
    // tube vide à la hanche, prises du portage : sens de fermeture des mains (personnage.js, cotes) remis à celui qu'attend
    // la suite au mât (il se garde tant qu'elles ne lâchent pas ; masqué pendant le portage)
    poseAide.cotes = e.etape === 4 && _ta.b.dedans && t >= RC.dep - 0.3 && t < RC.dep + 0.7 ? COTES_MAT : null;
    let pasTable = false;
    { // à la table : vrais pas réglés d'avance (pose-table.js, pieds) ; hors d'eux, pieds écartés, pied du côté où il va le premier
      const nom = e.etape === 4 && _ta.b.dedans && t >= RC.arr && t < RC.dep ? 'plein' : !_ta.b.dedans && vidEnCours() && e.tv >= vidage.V.retour0 && e.tv < vidage.V.lache2 ? 'fin' : null;
      const u = nom === 'plein' ? t - RC.arr : e.tv - vidage.V.retour0, i = nom ? vidage.table.premier(nom, u) : -1;
      pasAide.ecartPlus = nom ? vidage.table.ecart(nom, u) : 0;
      if (i >= 0) premierPas(pasAide, i);
      pasTable = vidage.table.pieds(nom, u, pasAide, _ta.p, _ta.cap, _ta.d, solAide);
      if (e.etape === 4 && t >= PO.tube && t < RC.main) pasAide.ecartPlus = ECART_TIR; // (derrière la tête : il écarte les pieds avant de prendre le tube)
      if (e.etape === 4 && t >= RC.axe - 1.2 && t < RS.dep - 0.1) pasAide.ecartPlus = ECART_AXE;
    }
    const ap = appuis(t) || appuisHanche(t); // (rods, prise du tube plein à la hanche : pieds écartés, un peu décalés, à l'effort)
    if (ap) pasAide.ecartPlus = ap.ecart;
    // (vague capte6 : en arrivant à la table, ses deux derniers pas se posent déjà tournés vers le tube, comme son bassin : il ne pivote
    // pas ensuite sur des pieds plantés ; part TOURNE_ARR du biais du bassin, valeur non validée)
    pasAide.tournePieds = ap?.pieds || (e.etape === 4 && t > RC.arr - 1.2 && t < RC.dep ? TOURNE_ARR * portNaturel(t).biais * lisse((t - RC.arr + 1.2) / 0.5) * (1 - lisse((t - RC.bascule) / 0.8)) : 0);
    if (!pasTable) allure(ap ? _pApp.set(_ta.p.x + ap.dx, 0, _ta.p.z + ap.dz) : _ta.p, _ta.cap + (ap ? ap.biais : 0), _ta.d, vPas, solAide, pasAide, _aDir.lengthSq() > 1e-6 ? _aDir.normalize() : null, rho);
    if (ap) { pasAide.centre.x -= ap.dx; pasAide.centre.z -= ap.dz; }
    piedsTir(t); // (tirage du tube : pas réglés)
    piedsMonte(t); piedsSigne(t); // (rod swivel : il monte sur la plateforme ; rod suivante couchée : il se tourne vers le foreur)
    // overshot et tirage (POSTE_T, au bord de la plateforme) : le bassin s'avance au-dessus de l'avant des pieds, vers
    // le tube (pieds posés, ils ne bougent pas), pour que les mains l'atteignent coudes fléchis ; revient à RC.main
    // ; de même quand il guide le tube vide dans les tiges (RC.axe → RS.dep)
    const tirT = t > PO.tube && t < RC.main + 1.5, vidT = t > RC.axe - 1.7 && t < RS.dep; // (et tant que le bas du tube est au-dessus des rails)
    if (e.etape === 4 && _ta.b.dedans && (tirT || vidT)) {
      const kv = tirT ? Math.min(lisse((t - PO.tube) / 0.9), lisse((RC.main + 1.5 - t) / 1.4)) : Math.min(lisse((t - RC.axe + 1.7) / 1.3), lisse((RS.dep - t) / 0.6));
      // (et un peu vers sa gauche, côté tête : la main droite atteint le tube juste derrière la tête, coude fléchi)
      // (à chaque traction, le poids passe du pied gauche au pied droit : corpsTir)
      const cT = tirT ? corpsTir(Math.min(t, RC.main)) : null;
      const aG = (tirT ? AVANCE_G + cT.g : 0.03 - 0.065 * lisse((t - RC.axe - 0.25) / 1.3)) * kv, aT = (AVANCE_T + (tirT ? cT.av : 0)) * kv;
      for (let i = 0; tirT && i < 2; i++) leverTalon(i, _pdT[i].r + _pdT[i].w * cT.talon[i]);
      pasAide.centre.x += aT * Math.sin(_ta.cap) + aG * Math.cos(_ta.cap);
      pasAide.centre.z += aT * Math.cos(_ta.cap) - aG * Math.sin(_ta.cap);
    }
    if (_ta.b.dedans) { // swivel et rods : le bassin suit le geste, pieds posés (gesteRod)
      const g = gesteRod(t), c = Math.cos(_ta.cap), s = Math.sin(_ta.cap);
      pasAide.centre.x += g.av * s + g.lat * c; pasAide.centre.z += g.av * c - g.lat * s;
      for (let i = 0; i < 2; i++) leverTalon(i, g.talons[i]);
      const m = gesteMat(t); // (tubes au mât)
      pasAide.centre.x += m.av * s + m.lat * c; pasAide.centre.z += m.av * c - m.lat * s;
    }
    if (_ta.b.attend !== null) { const l = latAttente(t); pasAide.centre.x += l * Math.cos(_ta.cap); pasAide.centre.z -= l * Math.sin(_ta.cap); }
    vAide = dep / (t + 0.12 - Math.max(0, t - 0.12));
    regardSol(t, _ta.p, _aDir, dep / (t + 0.12 - Math.max(0, t - 0.12)), _af.set(Math.sin(_ta.cap), 0, Math.cos(_ta.cap))); // (cibles)
    _am.copy(machine.matrix).multiply(mMat); // repère du mât → monde
    _aAxe.set(1, 0, 0).transformDirection(_am); // axe des tiges (vers le collet)
    const sol = solAide(_ta.p.x, _ta.p.z);
    _af.set(Math.sin(_ta.cap), 0, Math.cos(_ta.cap)); // devant
    _ag.set(_af.z, 0, -_af.x); // gauche
    for (let i = 0; i < 2; i++) epA[i].copy(_ta.p).addScaledVector(_ag, (i ? -1 : 1) * aide.mesures.demiEpaules).setY(sol + aide.mesures.hauteurEpaule);
    if (e.etape === 4 && t > RC.decr - 0.5 && t < RC.main) { const g = corpsTir(t).g; epA[0].x += g; epA[1].x += g; } // (tirage : elles vont avec le bassin)
    // genoux pliés : ses épaules descendent (sinon les mains visent trop haut)
    const bs = baisseAide(t);
    for (let i = 0; bs > 0 && i < 2; i++) epA[i].addScaledVector(_af, 0.05 * bs).y -= PLIE * bs;
    poseAide.souffle = temps;
    viserAvance(t, r);
    aide.poser(poseAide);
    basA.t = e.etape === 4 ? t : Infinity; basA.y = aide.articulations.bassin.y;
    // portage à la hanche : le tube suit le bassin avec un petit retard et balance un peu à chaque pas (portage-hanche.js) ;
    // mains et regard recalculés sur le tube ainsi placé
    const tP = e.etape !== 4 ? null : t >= RC.bas && t < RC.arr ? tubePlein : t >= RC.dep && t < RC.vide ? tubeVide : null;
    if (tP) {
      const a = tP === tubePlein ? RC.bas : RC.dep, b = tP === tubePlein ? RC.arr : RC.vide;
      balanceTube(tP, temps, Math.min(lisse((t - a) / 0.7), lisse((b - t) / 0.7)), aide.articulations.descente - poseAide.plie, pasAide.lateral, _af);
      cibles(t, r);
      poseAide.regard = regardP;
      aide.poser(poseAide);
    }
  }

  // Il regarde avant d'agir : une vraie personne a la tête sur ce qu'elle va prendre 0,2 à 0,9 s avant la main, et elle la
  // tourne vers son nouveau chemin avant le corps (regard-vivant.js). Le point regardé est donc celui du geste
  // AVANCE_REGARD s plus tard, et la prise qui vient (main dont la part monte d'ici là) est donnée d'avance (poser,
  // e.prochain). Seul le regard change : mains et corps restent ceux de l'instant t. (0,4 s : dans la fourchette captée)
  const AVANCE_REGARD = 0.4;
  const regardP = new THREE.Vector3(), prochain = [0, 1].map(() => ({ P: new THREE.Vector3(), k: 0 }));
  poseAide.avance = true; poseAide.prochain = prochain;
  function viserAvance(t, r) {
    const T = poseAide, w = [0, 0];
    tRegard = T.souffle + AVANCE_REGARD;
    trajetAide(t + AVANCE_REGARD, _ta); cibles(t + AVANCE_REGARD, r);
    regardP.copy(T.regard);
    for (let i = 0; i < 2; i++) if (T.mains[i] && T.prises[i]) { w[i] = T.poids[i]; prochain[i].P.copy(T.prises[i].point); }
    trajetAide(t, _ta);
    if (e.etape === 4 && t >= RC.arr && t < RC.dep) cibles(t, r); // (pose-table.js : ses mains suivent les genoux de l'appel précédent)
    cibles(t, r);
    T.regard = regardP; T.guet = guetteDehors;
    for (let i = 0; i < 2; i++) prochain[i].k = lisse((w[i] - (T.mains[i] && T.prises[i] ? T.poids[i] : 0)) / 0.25);
  }
  // En attendant dehors, il ne fixe pas la foreuse : il suit surtout l'arrière de la tête (les tiges, la rod ; au treuil, l'overshot
  // et le câble) et la tête de la foreuse, jette un coup d'œil au foreur et au voyant de la porte, chacun de 1 à 4 s (guette ;
  // parts du temps : valeurs non validées).
  let tRegard = 0, guetteDehors = false;
  const _guet = [0, 0, 0, 0];
  function guetDehors(tete, axe, bout, out, treuil) {
    guetteDehors = true;
    const de = (p) => Math.abs(angleRamene(Math.atan2(p.x - _ta.p.x, p.z - _ta.p.z) - _ta.cap)) < 1.2; // (ce qu'il voit sans se retourner)
    _guet[0] = treuil ? 2 : 4; _guet[1] = treuil ? 4 : 3; _guet[2] = de(foreur.articulations.tete) ? 1.6 : 0; _guet[3] = porte && _ta.b.attend === null && de(porte.voyant) ? 0.9 : 0; // (pas pendant la dernière attente : le voyant à portée, il levait les mains vers lui)
    const i = guette(tRegard, _guet, 2.6, 4);
    if (i === 1) axe(bout - (treuil ? 0.6 : 0.4), out); else if (i === 2) out.copy(foreur.articulations.tete); else if (i === 3) out.copy(porte.voyant); else tete(out);
    return out;
  }

  // part du portage sous le bras (w : 0 → 1 ; il commence pendant H au mât et finit dans la bascule à la table) et biais du
  // bassin vers le tube (rad ; + : vers la gauche)
  const _kN = { w: 0, biais: 0 };
  const REGARD_Y = [0.5, 0.3, 0.8]; // regard : pente la plus grande vers le bas, vers le haut ; angle de côté (rad) (valeurs d'aspect)
  const coudesMat = [new THREE.Vector3(), new THREE.Vector3()]; // côté du pli des coudes au-dessus de la poutre du mât (poser, coudes)
  function portNaturel(t) {
    let w = 0, cote = -1;
    if (e.etape === 4 && _ta.b.dedans) {
      // au mât (7e vague b) : bras naturels du décrochage de l'overshot à la hanche, et de la hanche au tube vide lâché ;
      // bassin tourné vers le tube seulement à la hanche
      if ((t > PO.tube && t < RC.bas) || (t >= RC.vide && t < RS.dep)) {
        const s = t < RC.main || t >= RC.axe ? 0 : sMat(t), vide = t >= RC.vide;
        _kN.w = Math.min(lisse((t - PO.tube) / 0.6), 1 - lisse((t - RC.axe - 0.4) / 0.8));
        const kf = t < RC.main ? lisse((t - RC.main + 0.55) / 0.55) : t >= RC.axe ? 1 - lisse((t - RC.axe - 0.2) / 0.8) : 1 - lisse(s / 0.45);
        _kN.biais = vide && s > 2 ? BIAIS * lisse((s - 2.15) / 0.6) : s >= 3 ? -BIAIS * lisse((s - 3) / 0.85) : TOURNE_FIN * kf;
        return _kN;
      }
      if (t >= RC.bas && t < RC.arr) w = 1;
      else if (t >= RC.arr && t < RC.dep) { w = 1; cote = -vidage.table.partHanche(t - RC.arr); } // (coude naturel ; biais du portage aux deux bouts)
      else if (t >= RC.dep && t < RC.vide) { w = 1; cote = 1; }
    } else if (!_ta.b.dedans && vidEnCours() && e.tv >= vidage.V.retour0 - 0.7) { cote = 0; w = Math.min(lisse((e.tv - vidage.V.retour0 + 0.7) / 0.7), 1 - lisse((e.tv - vidage.V.lache2 + 0.4) / 0.6)); }
    _kN.w = w; _kN.biais = cote * BIAIS * w;
    return _kN;
  }

  /** Cibles des mains (poignets) et du regard de l'aide-foreur. */
  function cibles(t, r) {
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
    prisesA[0].part = prisesA[1].part = 0; // (prise choisie par personnage.js ; > 0 : prise du portage, portage-hanche.js)
    // main i refermée sur l'axe de direction dir au point pt (axe d'un tube, des tiges) : renvoie le poignet
    const serrer = (i, pt, dir, recul = 0.075) => {
      prisesA[i].point.copy(pt); prisesA[i].axe.copy(dir); prises[i] = prisesA[i];
      return prise(pt, recul);
    };
    // main refermée sur un tube au point pt (axe) : u, direction de la lance ; a, direction des doigts (à peu près) ; chir :
    // paume du côté u × a (1) ou de l'autre (−1) ; doigts inclinés le long du tube pour garder le poignet droit (coude estimé
    // sous l'épaule), ou de biais (rad, vers la lance) pour la part wB ; part : voir prendrePar. Renvoie le poignet.
    const prendreEn = (i, pt, u, a, chir, out, recul = 0.075, biais = 0, wB = 0, part = 1) => {
      const pr = prisesA[i];
      pr.point.copy(pt); pr.axe.copy(u); prises[i] = pr;
      _dsB.copy(a).addScaledVector(u, -a.dot(u)).normalize();
      _dsP.crossVectors(u, _dsB).multiplyScalar(chir);
      _dsC.copy(epA[i]).addScaledVector(haut, -0.24).addScaledVector(_ag, i ? -0.04 : 0.04).sub(pt).negate(); // (avant-bras)
      const b = Math.max(-0.9, Math.min(0.9, Math.atan2(_dsC.dot(u), Math.max(0.05, _dsC.dot(_dsB)))));
      prendrePar(pr, _dsB, _dsP, mix(b, biais, wB), out, recul, part);
      pr.axe.negate(); pr.biais = -pr.biais; // (vers le bas du tube, comme les autres prises : la main garde son côté jusqu'à la table)
      return out;
    };
    // vissage de la rod : poignet sous l'axe, un peu vers le corps (k : part de cette prise, 0 : poignet vers la poitrine)
    const visserDessous = (i, pt, dir, recul, k) => {
      prisesA[i].point.copy(pt); prisesA[i].axe.copy(dir); prises[i] = prisesA[i];
      const vc = _dsC.subVectors(poitrine, pt).setY(0);
      vc.addScaledVector(dir, -vc.dot(dir)).normalize(); // vers le corps, perpendiculaire à l'axe
      const vb = _dsB.set(0, -1, 0);
      vb.addScaledVector(dir, -vb.dot(dir)).normalize().addScaledVector(vc, PRISE_DESSOUS).normalize();
      return pt.addScaledVector(_dsP.subVectors(poitrine, pt).normalize().lerp(vb, k).normalize(), recul);
    };
    // tirage : paume dessous, doigts vers le haut de l'autre côté du tube ; off : main ouverte, écartée vers le bas et le corps
    const _u0 = _uTir.copy(_aAxe).negate();
    const dessous = (i, pt, recul = 0.075, off = 0) => {
      const w = prendreEn(i, pt, _u0, _aTir.copy(f).multiplyScalar(0.64).addScaledVector(haut, 0.77), 1, _dsW, recul);
      return mains[i] = pt.copy(w).addScaledVector(f, -0.75 * off).addScaledVector(haut, -0.65 * off);
    };
    // main i sous la rod swivel (paume vers le haut, doigts vers la foreuse et vers le haut, dans la ligne de l'avant-bras :
    // poignet sous l'axe) ; part : 0 prise de serrer → 1 ; th : la main roule la rod (rad) ; ouvre : main desserrée (m)
    const sousRod = (i, pt, dir, part, th = 0, ouvre = 0) => {
      const pr = prisesA[i]; pr.point.copy(pt); pr.axe.copy(dir); prises[i] = pr;
      const c = Math.cos(INC_ROD + th), s = Math.sin(INC_ROD + th);
      _dsB.copy(haut).addScaledVector(dir, -dir.y).normalize(); _dsC.crossVectors(dir, _dsB); if (_dsC.z < 0) _dsC.negate();
      _dsP.copy(_dsC).multiplyScalar(c).addScaledVector(_dsB, s); _dsB.multiplyScalar(c).addScaledVector(_dsC, -s);
      prise(pt, 0.075 + ouvre);
      return pt.lerp(prendrePar(pr, _dsP, _dsB, 0, _dsC, 0.075 + ouvre, part), part);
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
    // Au mât : la droite du côté du bas, la gauche du côté de la lance, sans jamais se croiser sur le tube (7e vague b).
    // S : à RC.main, les mains tiennent le bas du tube comme au tirage (D_FIN) ; elles descendent avec lui, serrées, et
    // remontent l'une après l'autre quand il est arrêté (S_PLEIN, X_PG, X_PD). G : il le lâche, appuyé aux deux
    // bouts, pour changer de niveau. C : il le reprend et marche à côté, le tube descend vers sa hanche. Tube arrêté, avant
    // que le pied quitte le plancher, la gauche change de prise (S_REPRISE). H : prises du portage (mainsHanche), exactement.
    const mainsMat = (tube, s, bas) => {
      const el = tube.matrix.elements, B = _mq.set(el[12], el[13], el[14]), u = _mo.set(-el[0], -el[1], -el[2]).normalize();
      const sol = epA[0].y - aide.mesures.hauteurEpaule + PLIE * baisseAide(t), vers = _mV.copy(_ag).multiplyScalar(bas ? -1 : 1); // (du corps vers le tube, à la hanche)
      const lh = Math.hypot(u.x, u.z);
      // d : place le long du tube (m du bas) d'un point visé : le plus près (tube incliné devant lui), ou à l'aplomb (hanche)
      const devantLui = (V, cG) => _mp.copy(_ta.p).addScaledVector(f, V[0]).addScaledVector(_ag, cG * V[1]).setY(sol + V[2]).sub(B).dot(u);
      const aHanche = (av) => { _mp.copy(_ta.p).addScaledVector(f, av).sub(B); return (_mp.x * u.x + _mp.z * u.z) / (lh * lh); };
      const F = bas ? S_PLEIN : S_VIDE, kC = s < 2 ? 0 : lisse((s - 2.25) / 0.55);
      let dD = Math.max(D_BAS, devantLui(VISE_D, -1)), dG = Math.max(dD + ECART_M, Math.min(dD + ECART_M + 0.13, devantLui(VISE_G, 1)));
      // (au plancher, à côté du tube appuyé : prises un peu plus haut sur le tube, coudes fléchis)
      const kB = lisse((s - 1.15) / 0.5);
      if (bas) { dD += PRISE_BAS * kB; dG = mix(dG, dD + PRISE_ECART, kB); } // (tube plein, 5e vague : prises plus basses, la gauche à hauteur de poitrine, coude plié)
      else { dD += 0.17 * kB; dG += 0.12 * kB * (1 - lisse((s - 2.2) / 0.4)); }
      // (tube vide : la main de devant est du côté du bas ; plus près de lui tant que le tube est penché)
      const iH = bas ? 1 : 0, avD = bas ? PORT.devant.av : mix(0.32, PORT.devant.av, kH(s));
      let hD = aHanche(iH === 1 ? PORT.cote.av - GLISSE_D * (1 - lisse(((s - 3) * H_P.D - H_P.droite[0]) / (H_P.droite[1] - H_P.droite[0]))) : avD), hG = aHanche(iH === 0 ? PORT.cote.av : avD);
      if (!bas) { const w = 1 - lisse((s - 3.04) / 0.72); hD = mix(hD, MV_D[1] / W_COUCHE.y, w); hG = mix(hG, MV_G[1] / W_COUCHE.y, w); } // (il se tourne vers le tube : une main de chaque côté de lui)
      // (G : la droite, ouverte, remonte devant lui et descend avec lui jusqu'à sa prochaine prise ; la gauche, desserrée, y glisse)
      if (!bas) { // (tube vide, vague capte6 : mains devant sa poitrine, de part et d'autre de lui le long du tube, coudes pliés)
        const z = lisse(s - 2), q = Math.max(0.4, u.y); dD = mix(MV_D[0], MV_D[1], z) / q; dG = mix(MV_G[0], MV_G[1], z) / q;
      }
      { const O = OUVRE_G[bas], wS = 1 - lisse((s - O[0] - 0.05) / (O[3] - O[0] - 0.1)); dD = mix(dD, bas ? X_PD[3] : X_VD[2], 1 - lisse((s - O[0] - 0.02) / 0.18)); dG = mix(dG, bas ? X_PG[3] : X_VG[2], wS); }
      if (bas) dG = mix(dG, Math.max(aHanche(0.26), dD + 0.38), lisse((s - 2.2) / 0.5)); // (elle glisse vers sa prise du portage avant la droite : elle ne reste pas loin devant)
      const dAv = dG; // (gauche, avant de changer de prise)
      dD = mix(dD, hD, kC);
      // G : part de l'ouverture de la main droite (tube appuyé aux deux bouts) ; tube vide, à rebours
      const hG_ = s < 1 || s >= 2 ? 0 : Math.min(lisse((s - OUVRE_G[bas][0]) / (OUVRE_G[bas][1] - OUVRE_G[bas][0])), 1 - lisse((s - OUVRE_G[bas][2]) / (OUVRE_G[bas][3] - OUVRE_G[bas][2])));
      const kP = lisse((s - 2.6) / 0.9), kA = lisse((s - 2.3) / 0.6); // part du biais du portage ; doigts du portage
      const kF = lisse((s - 1.1) / 0.3) * (1 - kA); // (coudes bas, avant-bras vers l'avant et le bas : doigts dans leur prolongement)
      const pose = (i, d, chir, wA, wB, part, out) => {
        const hanche = i === iH;
        _mt.copy(B).addScaledVector(u, d);
        // doigts : vers l'avant au-dessus du tube incliné ; à la hanche, de ce côté : par-dessus, vers le bas, sous le tube
        _mA.copy(f).addScaledVector(_ag, i ? 0.25 : -0.25).addScaledVector(haut, (i === 0 && chir > 0 ? 1.2 : 0.6) * (s < 1 ? 1 - lisse(basK(s, F) / 0.48) : 0) - (i ? 0.7 : 0) * kF);
        if (wA > 0) _mA.normalize().lerp(hanche ? _mH.copy(vers).multiplyScalar(-Math.cos(PORT.cote.tourne)).addScaledVector(haut, -Math.sin(PORT.cote.tourne)) : vers, wA);
        const sg = u.dot(f) >= 0 ? 1 : -1;
        return prendreEn(i, _mt, u, _mA, chir, out, 0.075, sg * (hanche ? PORT.cote : PORT.devant).biais, wB, part);
      };
      // main gauche qui s'ouvre, passe au-dessus du tube et se referme de l'autre sens (x : 0 → 1 ; a, b : prises)
      const change = (x, a, b, ec, i = 0) => { // (ec : écart au milieu du geste, à gauche et vers le haut, m ; part du bras relâchée)
        const k = lisse(x), h = Math.sin(Math.PI * x) ** 2, W = pose(i, ...a, _mW);
        _mR.subVectors(prisesA[i].point, W);
        const m = _mX.copy(W).lerp(pose(i, ...b, mainsA[i]), k).addScaledVector(haut, ec[1] * h).addScaledVector(_ag, ec[0] * h).addScaledVector(f, -(ec[3] || 0.02) * h);
        if (x < 0.5) pose(i, ...a, _mW); else _mR.subVectors(prisesA[i].point, mainsA[i]);
        mains[i] = mainsA[i].copy(m);
        prisesA[i].point.addVectors(m, _mR);
        serre[i] = 1 - (ec[4] ?? 1) * h; poids[i] = 1 - ec[2] * h;
      };
      // S : main après main, tube arrêté (S_PLEIN, X_PG, X_PD) : la gauche, plus bas que la droite à la sortie de la tête,
      // passe la première au-dessus d'elle ; ensuite la gauche remonte, puis la droite sous elle
      if (s < 1) {
        for (let i = 0; i < 2; i++) {
          // (tube vide, dernière montée, 5e vague : la main gauche se tourne paume dessous peu à peu, PART_G ; d'un coup, le coude montait
          // de 13 à 18 cm au-dessus de l'épaule et l'avant-bras passait devant le visage)
          const X = bas ? (i ? X_PD : X_PG) : i ? X_VD : X_VG, nR = bas ? 3 : 2, part = bas || i ? 1 : PART_G + (1 - PART_G) * lisse((0.3 - basK(s, F)) / 0.28);
          const prS = (j) => [X[j], i === 0 && j ? -1 : 1, 0, 0, j ? 1 : part];
          let j = 0;
          const ens = (n) => (bas && n === 2 ? [F.t[7], F.t[9]] : [F.t[3 * n + 1 + i], F.t[3 * n + 2 + i]]); // (tube plein posé : les deux mains remontent ensemble, il se relève)
          while (j < nR && s >= ens(j)[1]) j++;
          const y = j < nR ? (s - ens(j)[0]) / (ens(j)[1] - ens(j)[0]) : 0;
          if (y > 0) change(y, prS(j), prS(j + 1), i === 0 && j === 0 ? EC_PASSE : bas ? EC_FERME : EC_GLISSE, i); else mains[i] = pose(i, ...prS(j), mainsA[i]);
        }
        return;
      }
      mains[1] = pose(1, dD, 1, kA, kP, 1, mainsA[1]);
      const x = bas ? ((s - 3) * H_P.D - H_P.gauche[0]) / (H_P.gauche[1] - H_P.gauche[0]) : (s - S_REPRISE[bas]) / (FIN_REPRISE[bas] - S_REPRISE[bas]);
      const P1 = [dAv, -1, 0, 0, 1], P2 = [hG, 1, 1, iH === 0 ? mix(0.45, 1, kH(s)) : 1, 1];
      if (x <= 0) mains[0] = pose(0, ...P1, mainsA[0]);
      else if (x >= 1) mains[0] = pose(0, ...P2, mainsA[0]);
      else change(x, P1, P2, bas ? [0, 0.02, 0.1] : [0.05, 0.04, 0.1]);
      if (bas && s > 3) { const y = ((s - 3) * H_P.D - H_P.droite[0]) / (H_P.droite[1] - H_P.droite[0]); if (y > 0 && y < 1) serre[1] = 1 - 0.5 * Math.sin(Math.PI * y) ** 2; } // (la droite, desserrée, glisse sous le tube vers le point d'équilibre)
      if (hG_ > 0) {
        serre[0] = 1 - 0.55 * hG_; serre[1] = 1 - hG_; poids[1] = 1 - 0.1 * hG_;
        for (const q of [mains[1], prisesA[1].point]) q.addScaledVector(f, -LOIN_G[0] * hG_).addScaledVector(haut, -LOIN_G[1] * hG_);
      }
    };
    const tete = (out) => bTete.getCenter(out).applyMatrix4(groupes.get('Tete').matrix).applyMatrix4(machine.matrix);
    // son chemin : plus loin, un peu plus bas que l'horizontale (3,5 m devant, 0,5 m sous la poitrine ; valeur non validée)
    const devant = (out) => out.set(_ta.p.x + 3.5 * f.x, poitrine.y - 0.5, _ta.p.z + 3.5 * f.z);
    let regard = regardA, wMarche = 0; // (wMarche : il baisse la tête vers la marche de la plateforme, regardMat)
    guetteDehors = false;
    // au mât (6e vague) : il regarde le bas du tube qui descend au plancher, le plancher où il descend (G), le tube qu'il
    // reprend, la lance quand elle quitte le diabolo (ou s'y pose : tube vide), puis son chemin
    const regardMat = (tube, s) => {
      const P0 = PM_0T[tube === tubePlein ? 1 : 0];
      regard.copy(sortieBas).lerp(_aR.set(P0.x, SOL_PL, P0.z), lisse((s - 0.97) / 0.15));
      regard.lerp(pres(tube, _aq.copy(poitrine), _aR), lisse((s - 1.6) / 0.25));
      _aR.copy(sortieBas).addScaledVector(_sW, TUBE_L * 0.95);
      regard.lerp(_aR, Math.min(0.45 * lisse((s - 1.9) / 0.2), 0.45 * (1 - lisse((s - 2.45) / 0.3)))); // (les yeux font le reste : la tête se renverse peu)
      // (la marche de la plateforme, avant chaque pas : le plancher où il descend, le dessus où il monte)
      if (tube === tubePlein) wMarche = lisse((s - 0.97) / 0.15) * (1 - lisse((s - 1.6) / 0.25));
      else { wMarche = lisse((2.02 - s) / 0.12) * lisse((s - 1.1) / 0.14); regard.lerp(_aR.set(PM_S.x - 0.08, PLATEFORME.y, PM_S.z - 0.02), wMarche); }
      regard.lerp(devant(_aR), lisse((s - 2.55) / 0.4));
      if (tube !== tubePlein || s < 2.85) return regard;
      // (prise à la hanche : ses mains sur le tube, puis la lance qui descend et oscille devant lui, puis son chemin)
      const u = (s - 3) * H_P.D;
      regard.lerp(surLance(tube, TUBE_L / 2 - 0.35, _aR), Math.min(lisse((u + 0.5) / 0.4), 1 - lisse((u - H_P.essai[0] + 0.3) / 0.4)));
      return regard.lerp(surLance(tube, 0.15, _aR), Math.min(lisse((u - H_P.essai[0] + 0.3) / 0.4), 1 - lisse((u - H_P.leve[1] + 1.0) / 0.6)));
    };
    // Portage sous le bras, contre la hanche (iH : côté du tube, 1 droite pour le tube plein, 0 gauche pour le tube vide ;
    // portage-hanche.js) : la main de ce côté le tient par-dessous, à côté de la hanche ; l'autre passe devant le ventre
    // et le tient 0,4 m plus loin devant, paume dessus. Les gestes voisins (sortie au mât : mainsMat ; table : pose par
    // bascule) arrivent sur ces prises et en partent.
    const mainsHanche = (tube, iH) => {
      const gH = _hG.set(f.z, 0, -f.x).multiplyScalar(iH ? -1 : 1); // vers le tube
      axeTube(tube, _ah2);
      for (let i = 0; i < 2; i++) {
        pres(tube, _aq.copy(_ta.p).addScaledVector(f, (i === iH ? PORT.cote : PORT.devant).av), prisesA[i].point);
        prisesA[i].axe.copy(_ah2); prises[i] = prisesA[i];
        mains[i] = mainPortage(i === iH, prisesA[i], gH, f, mainsA[i]);
      }
    };
    // Regard pendant le portage : la porte de la clôture tant qu'il en est près et qu'il va vers elle, sinon son chemin
    // (2,4 m devant, au sol) ; en arrivant (1,6 s), la table à carottes (aller) ou le plancher où il posera le bout du
    // tube vide (retour).
    const regardPortage = (t, a, b) => {
      const P = portage(t), ch = P.aller ? ALLER : RETOUR, L = P.aller ? L_ALLER : L_RETOUR;
      porteur(ch.getPointAt(Math.min(1, P.k + 3.2 / L), _aR), regard, P.th).setY(SOL_PL + 0.9);
      const dP = (PORTE_M.x - _ta.p.x) * f.x + (PORTE_M.z - _ta.p.z) * f.z; // distance à la porte, devant lui
      regard.lerp(PORTE_M, Math.min(lisse((dP + 0.2) / 0.4), 1 - lisse((dP - 2.6) / 0.6)));
      if (P.aller) _aR.set(-4.775, 2.04, -2.2); else _aR.copy(F_SOL); // (le creux du Y de la bracket)
      regard.lerp(_aR, lisse((t - b + 1.6) / 1.0));
    };
    const emerillon = (out) => out.copy(cEm).applyMatrix4(groupes.get('Emerillon').matrix).applyMatrix4(machine.matrix);
    const b = _ta.b;
    // axe de la swivel (monde, vers son bout vissé), où qu'elle soit
    const axeSw = (out) => out.set(1, 0, 0).transformDirection(groupes.get('Emerillon').matrix).transformDirection(machine.matrix);
    // main i sur la swivel, à s m de son centre le long de son axe ; th : main tournée autour de cet axe (rad), ouvre : ouverte (m)
    const surSw = (i, s, th = 0, ouvre = 0) => {
      emerillon(_aR); axeSw(_aOv); mains[i] = serrer(i, mainsA[i].copy(_aR).addScaledVector(_aOv, s), _aOv, 0.075 + ouvre);
      if (th) mains[i].sub(prisesA[i].point).applyAxisAngle(_aOv, th).add(prisesA[i].point);
    };
    // main i, du côté du bout vissé, qui tourne par quarts de tour (quarts) ; sens : 1 visse, −1 dévisse ; l'autre main
    // tient le corps de la swivel (celui de la hose), qui ne tourne pas
    const tourneSw = (i, s, x, L, sens) => {
      const q = quarts(x, L); surSw(i, s, sens * (q.th - TH_QUART) * QUART, 0.02 * q.ouvre); serre[i] = 1 - 0.5 * q.ouvre;
    };
    // mains sur la swivel au dévissage (tE : temps de l'ajout de tige, tA) : elles y vont dès la fin de son demi-tour devant
    // elle ; la gauche, du côté du bout vissé, la dévisse par quarts de tour, la droite tient le corps de la swivel
    const mainsEm = (tE) => {
      tourneSw(0, 0.06, tE - 1.5 - SW.t.dev, COUPS_DEV, -1); surSw(1, -0.06, TH_CORPS);
      // les mains partent d'à côté des cuisses (mainsCuisse) et montent vers la swivel par le dessus de la poutre du
      // mât, près du corps, sans la frôler ni balayer le support du mât
      const k = lisse((tE - 1.0) / 0.9);
      if (k >= 1) return;
      for (let i = 0; i < 2; i++) {
        mains[i].y += (1 - k) * LEVE_EM[0]; mains[i].addScaledVector(f, -(1 - k) * LEVE_EM[1]);
        mains[i] = mainsCuisse(i, _tk).lerp(mains[i], k); mainsA[i].copy(mains[i]); mains[i] = mainsA[i];
        serre[i] = lisse((k - 0.7) / 0.3);
        if (k < 0.8) prises[i] = null; // (pas encore sur la swivel)
      }
    };
    /** Main i libre, gardée le long de la cuisse (un peu en dedans et devant), dans out. */
    function mainsCuisse(i, out) { return out.copy(epA[i]).addScaledVector(_ag, i ? 0.07 : -0.07).addScaledVector(haut, -0.52).addScaledVector(f, 0.05); }
    /** Main gauche libre pendant qu'il se tourne, la swivel à la droite : devant la cuisse, sans toucher le ventre (le bassin
     *  reculerait) ni balayer le support du mât (valeurs d'aspect). */
    const gaucheLibre = (out) => out.copy(epA[0]).addScaledVector(haut, -0.52).addScaledVector(f, 0.13);
    // mains au repos à côté des cuisses, coudes à peine pliés, sans balancement (7e vague ; valeurs d'aspect)
    const aCote = (i, out) => out.copy(epA[i]).addScaledVector(_ag, i ? -0.09 : 0.09).addScaledVector(haut, -0.485).addScaledVector(f, 0.07);
    // rod swivel (SW, u : temps depuis PO.em) : la swivel dévissée descend à sa main droite (qui glisse vers le milieu
    // de la swivel) pendant que la gauche lâche ; il la porte à la main droite ; au support, la gauche la reprend du côté
    // de la hose et tient son corps, la droite glisse vers le bout vissé et le visse par quarts de tour ; il la lâche
    const mainsSw = (u) => {
      const T = SW.t;
      if (u < T.devisse) { mainsEm(u + 1.5); return; }
      if (u < T.descend) {
        const k = lisse((u - T.devisse) / (T.descend - T.devisse));
        // (la gauche lâche et descend le long de la cuisse, d'un seul geste : le bassin, qui suit les mains, ne saute pas)
        const kg = lisse((u - T.devisse - 0.2) / 1.2);
        tourneSw(0, 0.06, 99, COUPS_DEV, -1); mains[0].lerp(gaucheLibre(_tk), kg).addScaledVector(_ag, 0.08 * Math.sin(Math.PI * kg)); serre[0] = 1 - lisse(kg / 0.25);
        if (kg > 0.25) prises[0] = null;
        surSw(1, -0.06 * (1 - k), TH_CORPS * (1 - lisse(2 * k - 1)));
        return;
      }
      if (u < T.face) {
        surSw(1, 0);
        // (main gauche libre gardée le long de la cuisse pendant qu'il se tourne : elle ne balaie pas le support du mât)
        const wg = 1 - lisse((u - T.marche - 0.2) / 1.0);
        if (wg > 0) { mains[0] = gaucheLibre(mainsA[0]); poids[0] = wg; prises[0] = null; }
        const w = lisse((u - T.face + 0.35) / 1.1); // (la gauche va déjà à la swivel pendant qu'il finit de se tourner)
        if (w > 0) { surSw(0, -0.06); poids[0] = w; }
        return;
      }
      if (u < T.presente) {
        const k = lisse((u - T.face) / (T.presente - T.face));
        surSw(1, 0.06 * k, -(0.5 * COUPS_VIS[0][2] + TH_QUART) * QUART * k); // (la droite glisse vers le bout vissé, prête à tourner)
        const w = lisse((u - T.face + 0.35) / 1.1); // (sans se presser : les doigts ne sautent pas)
        if (w > 0) { surSw(0, -0.06); poids[0] = w; }
        return;
      }
      surSw(0, -0.06); tourneSw(1, 0.06, u - T.vis, COUPS_VIS, 1);
      if (u >= T.visse) poids[0] = poids[1] = 1 - lisse((u - T.visse) / (T.fin - T.visse)); // il la lâche
    };
    if (!b.dedans && vidMains && vidEnCours()) { // vidage de la carotte à la table (vidage-carotte.js)
      for (let i = 0; i < 2; i++) {
        const m = vidMains.mains[i];
        if (m.poids <= 0.001) continue;
        if (m.poignet) { mains[i] = mainsA[i].copy(m.poignet); prisesA[i].point.copy(m.p); prisesA[i].axe.copy(m.axe); prises[i] = prisesA[i]; if (m.part > 0) { (prisesA[i].doigts || (prisesA[i].doigts = new THREE.Vector3())).copy(m.doigts); prisesA[i].biais = m.biais; prisesA[i].part = m.part; } } // poignet donné par le vidage
        else mains[i] = serrer(i, mainsA[i].copy(m.p), m.axe, m.recul);
        poids[i] = m.poids; serre[i] = m.serre;
      }
      // il regarde son travail ; en marchant vers la porte (ou en partant d'elle), devant lui
      if (e.tv >= vidage.V.revisse || e.tv < vidage.V.table * 0.6) devant(regard); else regard.copy(vidMains.regard);
    } else if (!b.dedans) { // dehors, ou qui sort ou entre par la porte (enceinte.js) : mains sur la poignée et le verrou
      if (b.wG > 0) { mains[0] = serrer(0, mainsA[0].copy(b.gauche.point), b.gauche.axe); poids[0] = b.wG; }
      if (b.wD > 0) { mains[1] = serrer(1, mainsA[1].copy(b.droite.point), b.droite.axe); poids[1] = b.wD; }
      if (b.salut > 0) { // main droite levée, ouverte : il a compris le signe du foreur
        mains[1] = mainsA[1].copy(epA[1]).addScaledVector(f, 0.3).addScaledVector(haut, 0.36).addScaledVector(_ag, -0.2);
        // (dernière sortie, vague capte6 : avant-bras droit, main ouverte à hauteur de visage, à côté de lui, tournée vers le foreur)
        if (b.bloc === S_AJOUT) {
          const u = t - PO.s2 - T_SIGNE[0] - T_SIGNE[1], x = Math.max(0, Math.min(1, u / BRAS_SIGNE[4])), [de, ha, dv, amp] = BRAS_SIGNE, o = amp * Math.sin(2 * Math.PI * x) * Math.sin(Math.PI * x);
          _dsC.subVectors(foreur.articulations.tete, epA[1]).setY(0).normalize(); // vers le foreur : la paume
          prisesA[1].point.copy(epA[1]).addScaledVector(f, dv).addScaledVector(haut, ha).addScaledVector(_ag, -de - o); prisesA[1].axe.crossVectors(haut, _dsC); prises[1] = prisesA[1];
          _dsB.copy(haut).addScaledVector(_ag, -1.5 * o - 0.1);
          prendrePar(prisesA[1], _dsB, _dsC, 0, mains[1]); serre[1] = 0;
        } else prises[1] = null;
        poids[1] = b.salut;
      }
      const vu = b.bloc ? b.regard : null; // (porte fermée et verrouillée : il ne fixe plus le voyant pendant toute l'attente)
      if (vu === 'foreur') regard.copy(foreur.articulations.tete);
      else if (vu === 'poignee' && porte) porte.poignee(b.ouvre, b.verrou, regard);
      else if (vu === 'bouton' && porte) porte.bouton(b.ouvre, b.verrou, regard);
      else if (vu === 'voyant' && porte) regard.copy(porte.voyant);
      else if (b.bloc && (b.phase === 'sort' || b.phase === 'entre')) {
        devant(regard); // il regarde où il marche
        // (en arrivant derrière la tête, ses yeux vont à l'overshot avant que ses pieds et ses mains n'y soient)
        if (b.bloc === E_TUBE) regard.lerp(axe(X_SORTI, _aR), lisse((t - PO.tube + 1.1) / 0.6));
      }
      else if (b.bloc === S_EM && !(e.etape === 4 && t >= PO.s1 && t < PO.e2)) emerillon(regard); // avant le signe : son travail
      else if (b.attend !== null && b.attend > T_ATT.foreur && b.attend < T_ATT.mat) { guetteDehors = true; regard.copy(foreur.articulations.tete); } // verrou poussé : il regarde le foreur…
      else if (b.attend !== null && b.attend >= T_ATT.mat && (b.attend < T_ATT.guette || t > D.ajout - T_ATT.revient[0])) { guetteDehors = true; tete(regard); } // … puis le mât
      else guetDehors(tete, axe, bout, regard, e.etape === 4 && t >= PO.s1 && t < PO.e2); // la foreuse, de l'extérieur
      if (b.bloc === E_EM && t > PO.em - 0.5) mainsEm(t - PO.em + 1.5); // il arrive devant la swivel
      else if (b.bloc === E_EM && t > PO.em - 1.3) { // (en se tournant vers la swivel, mains gardées près des cuisses : elles
        // ne balaient pas le support du mât)
        const wg = lisse((t - PO.em + 1.3) / 0.5);
        for (let i = 0; i < 2; i++) { mains[i] = mainsCuisse(i, mainsA[i]); poids[i] = wg; }
      }
    } else if (t < PO.s1) { // dévisse la swivel, la porte au support rouge, la visse sur la rod neuve (SW)
      const u = t - PO.em;
      mainsSw(u);
      // il regarde la swivel, puis devant lui en marchant, puis le bout de la rod où il la visse
      if (u < SW.t.descend) emerillon(regard);
      else if (u < SW.t.arrive - 0.6) emerillon(regard).lerp(devant(_aR), lisse((u - SW.t.descend) / 0.6));
      else if (u < SW.t.presente) regard.copy(R_SUPPORT).lerp(devant(_aR), 1 - lisse((u - SW.t.arrive + 0.6) / 0.8));
      else emerillon(regard);
    } else if (t < RC.decr) { // décroche l'overshot (il vient d'entrer derrière la tête)
      for (let i = 0; i < 2; i++) poids[i] = lisse((t - PO.tube - 0.2 * i) / 0.9); // les mains montent sans se presser, la gauche d'abord
      const ferme = (i) => lisse((t - RC.saisit + 0.55 - 0.2 * i) / 0.55); // elles se referment pendant la dernière demi-seconde
      // gauche : tête du tube, sous la bouche de l'overshot ; elle repousse le tube de DEGAGE (la lance sort de la
      // bouche) et le garde en main jusqu'au tirage
      mains[0] = dessous(0, axe(bout - X_PRISE + DEGAGE * lisse((t - RC.man) / (RC.deg - RC.man)), mainsA[0]), 0.17 - 0.095 * ferme(0));
      serre[0] = ferme(0);
      if (t < RC.deg) { // droite : sur le manchon de libération, qu'elle pousse vers le tube (les cliquets s'ouvrent)
        mains[1] = dessous(1, axe(X_SORTI - 0.07 + COURSE_MAN * lisse((t - RC.man0) / (RC.man - RC.man0)), mainsA[1]), 0.17 - 0.095 * ferme(1));
        serre[1] = ferme(1);
        axe(X_SORTI, regard);
      } else { // droite : soulève l'overshot, le pousse de l'autre côté des tiges, le lâche, revient au-dessus du tube
        // (après l'avoir lâché, elle repart de l'endroit où elle l'a lâché, à deg + 1,1 s)
        const tl = Math.min(t, RC.deg + 1.1), el = overshot.matrix.elements;
        poseOvCote(_am, { kA: Math.min(1, (tl - RC.deg) / OV_COTE.duree), kS: 0, tau: 0 }, _oc.t, _aR, false);
        const kl = lisse((t - RC.deg - 0.8) / 0.3), kr = lisse((t - RC.deg - 1.0) / (RC.decr - RC.deg - 1.0));
        axe(bout - X_PRISE + DEGAGE, _aq);
        _aR.lerp(_aq, kr);
        // (lâché, il ne tient plus rien : main ouverte, écartée vers le corps, qui va attendre son tour au début de la
        // zone du tirage)
        mains[1] = dessous(1, mainsA[1].copy(_aR), 0.075, OFF_TIR * kl);
        poids[1] = 1 - 0.08 * Math.min(1, 2 * kl); // (elle lâche : les doigts s'ouvrent, elle ne le tient plus)
        serre[1] = 1 - kl;
        regard.set(el[12], Math.max(el[13], solAide(_ta.p.x, _ta.p.z) + 1.4), el[14]).lerp(axe(bout - 0.5, _aR).setY(_aR.y - 0.2), lisse((t - RC.deg - 0.9) / 0.7)); // (l'overshot, puis ses mains, sans plonger la tête)
      }
    } else if (t < RC.main) { // tire le tube à la main, une main après l'autre, au même endroit juste derrière la tête :
      // la main qui tire le tient par-dessous ; l'autre, ouverte, revient à côté du tube (côté corps) et le reprend
      // (main après main dans la même zone, la plus basse ; mainTir)
      for (let i = 0; i < 2; i++) {
        const m = mainTir(t, i, bout);
        mains[i] = dessous(i, axe(m.x, mainsA[i]), 0.075, m.off);
        poids[i] = (1 - 0.08 * lisse(m.off / 0.04)) * (1 - 0.8 * m.repos); // (main lâchée : le bras se détend un peu ; beaucoup à l'arrêt)
        serre[i] = m.serre; // (les doigts s’ouvrent et se referment sans à-coup)
      }
      axe(bout - 0.5, regard).y -= 0.2; // (ses mains, sans renverser la tête)
      { // (pendant l'arrêt, il garde les yeux sur ses mains et le tube, la tête qui baisse en soufflant ; à la dernière traction, il
        // regarde le bas du tube sortir de la tête)
        const u = t - RC.decr - TIR_T[K_ARRET + 1];
        regard.y -= 0.28 * lisse((u + D_ARRET - 0.75) / 0.6) * (1 - lisse((u + 0.45) / 0.4));
        // (et deux coups d'œil vers le haut du tube qui avance, en tirant)
        for (const k of [2, 6]) regard.lerp(axe(bout - 1.3, _aR), 0.55 * Math.sin(Math.PI * Math.max(0, Math.min(1, (t - RC.decr - TIR_T[k]) / 1.3))) ** 2);
        // (et un coup d'œil là où il va poser le pied, avant chaque grand pas ; vu AVANCE_REGARD plus tôt ; valeurs non validées)
        for (const k of [2, 4, 6, 9]) { const P = PAS_TIR[k]; regard.lerp(_aR.set(P[3], PLATEFORME.y + 0.5, P[4] + 0.25), 0.5 * Math.sin(Math.PI * Math.max(0, Math.min(1, (t - RC.decr - P[0] + 0.2) / 0.7))) ** 2); }
        regard.lerp(axe(bout - X_TETE, _aR), lisse((t - RC.main + 0.9) / 0.5));
      }
    } else if (t < RC.bas) { // au mât (sortieMat) : les mains glissent sur le tube devant sa poitrine pendant que le bas
      // descend au plancher et qu'il le redresse, puis vont à la hanche pendant qu'il le couche vers la porte
      const sm = sMat(t);
      mainsMat(tubePlein, sm, 1);
      regardMat(tubePlein, sm);
    } else if (t < RC.arr) { // tube plein contre la hanche droite : les deux mains du même côté (mainsHanche)
      mainsHanche(tubePlein, 1);
      regardPortage(t, RC.bas, RC.arr);
    } else if (t < RC.dep) { // à la table : pose par bascule, puis le tube vide (mains, regard : pose-table.js)
      const T = vidage.table.plein(t - RC.arr, devant(_aR));
      for (let i = 0; i < 2; i++) {
        const m = T.mains[i];
        const pr = prises[i] = prisesT[i];
        pr.point.copy(m.prise.point); pr.axe.copy(m.prise.axe); pr.doigts.copy(m.prise.doigts); pr.biais = m.prise.biais; pr.part = m.prise.part;
        mains[i] = mainsA[i].copy(m.poignet); poids[i] = m.poids; serre[i] = m.serre;
      }
      regard.copy(T.regard);
    } else if (t < RC.vide) { // tube vide contre la hanche gauche : miroir de l'aller
      mainsHanche(tubeVide, 0);
      regardPortage(t, RC.dep, RC.vide);
    } else if (t < RC.axe) { // au mât, tube vide (sortieMat, à rebours) : les mains quittent la hanche, glissent sur le
      // tube qu'il redresse et appuie sur le diabolo, puis prennent son bas pour le monter dans l'axe
      const sm = sMat(t);
      mainsMat(tubeVide, sm, 0);
      regardMat(tubeVide, sm);
      // (le bas du tube près de lui : il regarde l'arrière de la tête, où il l'entre, sans pencher la tête dessus)
      // (6e vague b : un peu plus haut dans l'axe, 0,3 m au-delà de la tête : il ne penche pas le visage vers le bas du tube
      // qui monte devant lui)
      regard.lerp(axe(bout - X_TETE - 0.3, _aR), 1 - lisse((sm - 0.3) / 0.12));
    } else if (t < RC.enfile + 0.2) { // le tube vide est dans l'axe, son bas dans la tête : il le lâche (la droite, puis la
      // gauche) et le laisse glisser seul dans les tiges par son poids ; mains ouvertes qui redescendent, hors du chemin
      // du tube et de l'arrière de la tête (poignets restés où ils étaient à RC.axe, vers la poitrine)
      for (let i = 0; i < 2; i++) {
        const tr = RC.axe + (i ? 0.05 : 0.2); // il ouvre la main
        mains[i] = dessous(i, axe(bout - X_TETE - D_FIN[i], mainsA[i])); // (comme à RC.axe, mainsMat)
        serre[i] = 1 - lisse((t - tr) / 0.3);
        poids[i] = 1 - lisse((t - tr) / 1.0); // le bras revient le long du corps sans se presser
        if (poids[i] < 0.02) prises[i] = null; // (la main tourne avec le bras, sans saut)
      }
      // (il lève les yeux vers le tube qui descend, puis en suit le haut jusque dans la tête)
      axe(bout - 0.6, regard).lerp(axe(Math.min(bout - 0.45, Math.max(bout - 1.4, glisse(t, bout) - TUBE_L)), _aR), lisse((t - RC.axe - 0.25) / 0.6));
    } else if (t < RS.dep + 0.3) tete(regard); // le tube vide est dans les tiges
    else if (t < RS.l0) { // va derrière la rod ; en arrivant, il se baisse, ses mains y vont et se referment
      if (t < RS.arrive - 1.6) devant(regard); else rodPt(1.4, regard);
      const w = lisse((t - RS.arrive - 0.8) / (RS.prise - RS.arrive - 0.6)), kf = lisse((t - RS.l0 + 0.5) / 0.5);
      for (let i = 0; w > 0 && i < 2; i++) {
        mains[i] = sousRod(i, rodPt(priseR(i, t), mainsA[i]), rodE.d, 1, TH_BAS, 0.095 * (1 - kf)); // (mains dessous dès la prise : il n'a pas à les retourner rod en main)
        poids[i] = w; serre[i] = kf;
      }
    } else if (t < RS.pose) { // la soulève, la porte devant lui jusqu'à la plateforme, lève le bout swivel vers le diabolo
      for (let i = 0; i < 2; i++) {
        const dG = i ? 0 : (U_G[0] + S_POSE - PRISE_L[0]) * lisse((t - RS.dresse - 0.35) / 0.75); // (rod dressée : la gauche glisse vers le bout mâle, qu'elle va lever)
        mains[i] = sousRod(i, rodPt(priseR(i, t) + dG, mainsA[i]), rodE.d, 1, TH_BAS * (1 - lisse((t - RS.l0 - 0.1) / 1.2)));
        serre[i] = desserreR(i, t); // (la main desserrée glisse le long de la rod)
      }
      if (t < RS.leve) rodPt(1.4, regard);
      else if (t < RS.porte) devant(regard).lerp(_aR.set(-0.18, PLATEFORME.y, 0.12), lisse((t - RS.bord + 1.1) / 0.6)).lerp(R_AX, lisse((t - RS.porte + 0.25) / 0.7)); // son chemin, la marche où il monte, puis le diabolo
      else { // le bout mâle qu'il cale au plancher, le bout swivel qui monte, le diabolo où il le pose
        regard.copy(R_AX).lerp(rodPt(ROD_L - 0.3, _aR), lisse((t - RS.porte) / 0.5));
        regard.lerp(rodPt(0.3, _aR), lisse((t - RS.cale - 0.35) / 0.5)).lerp(R_AX, lisse((t - RS.dresse) / 0.5));
      }
    } else if (t < RS.axe) { // la remonte sur le diabolo : la gauche pousse, la rod glisse dans la droite, qui la tient et
      // la pousse un peu pendant que la gauche revient (ouverte, le long de la rod) ; au dernier coup, il l'aligne derrière la tête
      const c = coupPoussee(t), phG = Math.sin(Math.PI * c.kg), phD = Math.sin(Math.PI * c.kd);
      const ug = uMainG(c);
      mains[0] = sousRod(0, mainsA[0].copy(R_AX).addScaledVector(rodE.d, ug), rodE.d, 1, 0, 0.04 * phG);
      serre[0] = 1 - 0.7 * phG;
      mains[1] = sousRod(1, mainsA[1].copy(R_AX).addScaledVector(rodE.d, uMainD(c)), rodE.d, 1, 0, 0.03 * phD);
      serre[1] = 1 - 0.6 * phD - 0.35 * (c.fini ? 0 : Math.sin(Math.PI * c.kp)); // la rod glisse un peu dans le gant
      // (le diabolo où la rod glisse ; à chaque reprise, sa main gauche et le bout mâle, plus bas ; à la fin, l'arrière de la tête)
      regard.copy(R_AX).lerp(rodPt(ROD_L - 0.5, _aR), c.fini ? 0 : 0.85 * lisse(3 * c.kr) * (1 - c.souffle));
      regard.lerp(axeK(-0.4, _ac), lisse((c.j + c.kp - 1.9) / 0.6));
    } else if (t < RS.entre) { // entre le bout mâle dans la tête en N_ENTRE coups : la droite pousse, puis revient ; la rod glisse dans la gauche
      const c = coupEntre(t);
      mains[1] = sousRod(1, axeK(c.k, mainsA[1]), AXD, 1, 0, 0.02 * Math.sin(Math.PI * c.kr));
      serre[1] = 1 - 0.5 * Math.sin(Math.PI * c.kr);
      const kg = rodE.k + PRISE_AXE[0];
      mains[0] = sousRod(0, axeK(Math.min(kg, K_GANT), mainsA[0]), AXD, 1);
      serre[0] = kg > K_GANT ? 0.6 : 1;
      axeK(-0.3, regard);
    } else if (t < RK.dep) { // la visse à la main de quelques tours (les mains roulent la rod), puis la lâche
      const kp = lisse((t - RS.entre) / 0.5), cr = coupRoule(Math.max(0, t - RS.entre - T0_ROULE));
      const kv = Math.min(lisse((t - RS.entre) / T0_ROULE), 1 - lisse((t - RS.visse) / 0.4));
      for (let i = 0; i < 2; i++) {
        // (mains sous la rod, l'une contre l'autre au point le plus bas qui dépasse de la tête : poignets sous l'axe ; elles
        // la roulent tour à tour : l'une tire et la fait tourner, l'autre, desserrée, revient reprendre ; ROULES)
        const tire = cr.j % 2 === i, th = (tire ? 0.5 - cr.k : cr.j || i ? cr.k - 0.5 : 0.5) * ROULE * kv + DEC_ROULE * kp, ouv = tire || cr.k <= 0 || cr.k >= 1 ? 0 : Math.sin(Math.PI * cr.k);
        mains[i] = sousRod(i, axeK(mix(K_VIS0[i], K_VIS[i], kp), mainsA[i]), AXD, 1, th, OUVRE_ROULE * ouv).addScaledVector(f, -PLI_ROULE * ouv);
        // il la lâche : les mains ouvertes reviennent vers lui au-dessus de la poutre du mât, puis redescendent le long du
        // corps (elles ne la frôlent pas)
        const bas = t < RS.visse ? cr.bas[i] : 0, tl = bas ? 0.9 * bas : t - RS.visse, kl = lisse(tl / 0.75); // (bas : aux arrêts, la main redescend à côté de sa hanche, puis y retourne par le même chemin)
        if (kl > 0) {
          // (la prise suit la main, doigts qui s'ouvrent : la main ne se retourne pas d'un coup en lâchant)
          _ol.subVectors(prisesA[i].point, mains[i]);
          mains[i].lerp(_aq.copy(poitrine).addScaledVector(f, bas && !i ? 0.08 : 0.16).addScaledVector(_ag, bas ? (i ? -0.30 : 0.22) : i ? -0.12 : 0.12).setY(mix(mains[i].y + 0.03, poitrine.y - (bas ? 0.34 : 0), lisse((tl - 0.15) / 0.6))), kl);
          prisesA[i].point.addVectors(mains[i], _ol);
        }
        poids[i] = 1 - lisse((t - RS.visse - 0.3) / 0.9);
        serre[i] = (1 - 0.95 * ouv) * (1 - 0.7 * kl);
      }
      // (il regarde ses mains sur la rod ; aux arrêts, le filet, à l'arrière de la tête)
      axeK(-0.62, regard).lerp(axeK(-0.3, _aR), lisse(1.6 * cr.pause));
    } else if (t < PO.s2) { // rod suivante : la prend au rack à rod, la bascule, la porte à plat, la couche sur le support
      // les mains y vont en 1,2 s en finissant de se tourner face au rack et se referment ; elles la lâchent à la fin
      // (la rod posée, une main après l'autre s'ouvre, puis part : LACHE_RK)
      const w = lisse((t - RK.face + 0.4) / 1.2), lache = (i) => t - RK.posem - LACHE_RK[i];
      const kf = lisse((t - RK.prise + 0.5) / 0.5);
      // (en reculant et en se retournant, mains gardées le long des cuisses : elles ne balaient pas le support du mât)
      const wt = Math.min(lisse((t - RK.dep) / 0.3), 1 - lisse((t - RK.marche - 0.2) / 0.5));
      for (let i = 0; wt > 0 && i < 2; i++) { mains[i] = aCote(i, mainsA[i]); poids[i] = wt; }
      for (let i = 0; w > 0 && i < 2; i++) {
        // (gauche : pouce vers le bout femelle, en haut au rack, doigts vers la rod qui passe à sa droite ; à la fin de la bascule,
        // bout mâle appuyé au plancher, elle s'ouvre et reprend la rod par-dessus, pour la porter à plat)
        const xR = i ? 1 : Math.max(0, Math.min(1, (t - RK.bascule + 0.15) / 0.7)), hR = Math.sin(Math.PI * xR) ** 2, kR = lisse(xR), rec = 0.17 - 0.095 * kf;
        const A = xR < 1 ? prendreEn(0, rkPt(priseRk(0, t), _mt), _mV.copy(rkE.d).negate(), _mA.copy(f).multiplyScalar(0.6).addScaledVector(_ag, -0.8), -1, _mW, rec) : null;
        if (xR < 0.5) { mains[0] = mainsA[0].copy(A); if (xR > 0) mains[0].lerp(prise(rkPt(priseRk(0, t), _mt), rec), kR); }
        else { mains[i] = serrer(i, rkPt(priseRk(i, t), mainsA[i]), rkE.d, rec); if (A) mains[i].lerp(A, 1 - kR); }
        const kL = lisse(lache(i) / 0.3);
        mains[i].addScaledVector(haut, 0.05 * hR + 0.06 * kL).addScaledVector(f, -0.05 * hR - 0.05 * kL);
        poids[i] = Math.min(w, 1 - lisse((lache(i) - 0.15) / 0.8)); serre[i] = kf * (1 - hR) * desserreRk(i, t) * (1 - lisse((lache(i) + 0.12) / 0.25));
      }
      // son chemin ; la rod qu'il va prendre ; le bout femelle qui descend (rien ne le heurte) ; le support à rod ; le
      // bout mâle qu'il pose au plancher ; puis la foreuse (le signe du foreur)
      devant(regard);
      regard.lerp(rkPt(2.0, _aR), lisse((t - RK.arrive + 1.0) / 1.0));
      regard.lerp(rkPt(1.9, _aR), lisse((t - RK.tire + 0.4) / 0.8));
      regard.lerp(R_SUPPORT, lisse((t - RK.leve) / 0.8));
      regard.lerp(rkPt(ROD_L - 0.2, _aR), lisse((t - RK.glisse + 0.3) / 0.8));
      // (elle tient ? un coup d'œil le long de la rod, jusqu'au support, puis ses mains qui lâchent ; debout, la foreuse)
      regard.lerp(rkPt(0.9, _aR), lisse((t - RK.posem - 0.05) / 0.5) * (1 - lisse((t - RK.posem - LACHE_RK[0]) / 0.4)));
      regard.lerp(tete(_aR), lisse((t - RK.posem - LACHE_RK[2] - 0.45) / 0.8));
    } else tete(regard);
    // il plie les genoux, dos presque droit, quand le bout du tube quitte la plateforme ou s'y pose
    const bs = baisseAide(t);
    poseAide.plie = PLIE * bs; poseAide.penchePlus = PENCHE * bs;
    if (vidMains && vidEnCours() && !b.dedans) { poseAide.plie += vidMains.plie || 0; poseAide.penchePlus += vidMains.penche || 0; } // vidage : il se penche
    // swivel et rods : le corps dans chaque geste (gesteRod)
    const gr = b.dedans ? gesteRod(t) : null;
    if (gr) { poseAide.plie += gr.plie; poseAide.penchePlus += gr.penche; }
    poseAide.appris = b.dedans && e.etape === 4 && (t < PO.s1 || t > RS.dep) ? gr.appris * (1 - 0.9 * lisse((vAide - 0.12) / 0.3)) : 1; // (en marchant avec elles, le corps appris, gestes sur place, laisse la place à l'allure)
    poseAide.tournePlus = gr ? gr.tourne : 0;
    // portage à la hanche : dos droit, contrepoids, genoux un peu fléchis (portage-hanche.js, corpsPortage), dès que le tube
    // arrive à la hanche au mât ; à la table, tenue de pose-table.js
    const wH = e.etape !== 4 ? 0 : (t >= RC.bas && t < RC.arr) || (t >= RC.dep && t < RC.vide) ? 1
      : (t >= RC.dresse && t < RC.bas) || (t >= RC.vide && t < RC.vDresse) ? lisse((sMat(t) - 2.75) / 0.3) : 0;
    corpsPortage(poseAide, wH, t < RC.dep ? 1 : -0.5, 1 - lisse((Math.abs(_ta.p.x - PORTE_M.x) - 0.4) / 0.6));
    // (au mât, 7e vague b : il tourne avec les pieds, le tronc suit à peine les mains ; dos droit)
    if (e.etape === 4 && b.dedans && ((t > PO.tube && t < RC.bas) || (t >= RC.vide && t < RS.dep))) {
      const k = Math.min(lisse((t - PO.tube) / 0.8), 1 - lisse((t - RS.dep + 0.8) / 0.8));
      const kT = lisse((t - RC.deg) / 0.6) * (1 - lisse((t - RC.main) / 0.8)); // (tirage : les épaules suivent la traction, 14° au plus ; le tronc se penche vers la prise, 18° au plus, plutôt que d'avancer le bassin)
      poseAide.tourneMax = mix(0.45, mix(mix(0.12, 0.24, kT), TORSION, wH), k); poseAide.pencheMax = mix(0.6, mix(t < RC.vide ? 0.2 + 0.12 * kT : 0.3, DOS, t < RC.vide ? wH : wH * kH(sMat(t))), k);
    }
    if (gr) poseAide.inclineLat = (poseAide.inclineLat || 0) + gr.incl;
    if (e.etape === 4 && b.dedans && t >= RC.decr - 0.6 && t < RC.main) { const c = corpsTir(t); poseAide.inclineLat = c.lat; poseAide.tournePlus += c.tourne; poseAide.penchePlus += c.penche; poseAide.appris = 1 - (1 - APPRIS_TIR) * Math.min(lisse((t - RC.decr + 0.6) / 0.6), lisse((RC.main - t) / 0.6)); }
    if (b.dedans) { const m = gesteMat(t); poseAide.plie += m.plie; poseAide.penchePlus += m.penche; poseAide.tournePlus += m.tourne; poseAide.inclineLat = (poseAide.inclineLat || 0) + m.incl; }
    // à la table et à la fin du vidage : tenue de pose-table.js (dos droit, ce sont les genoux qui plient)
    if (e.etape === 4 && b.dedans && t >= RC.arr && t < RC.dep) vidage.table.tenue(poseAide, 1);
    else if (!b.dedans && vidEnCours() && e.tv >= vidage.V.retour0 - 0.7) vidage.table.tenue(poseAide, portNaturel(t).w);
    // avant la marche de la plateforme ou la porte de la clôture : le sol devant ses pieds (regardSol), sauf s'il tient
    // la porte ou regarde le foreur ; avec un tube porté à la hanche, un coup d'œil au bout avant du tube à la place
    if (wSol > 0 && !(b.wG > 0 || b.wD > 0) && b.regard !== 'foreur') {
      const tb = e.etape === 4 && b.dedans ? (t >= RC.bas && t < RC.arr ? tubePlein : t >= RC.dep && t < RC.vide ? tubeVide : null) : null;
      if (tb) { // un coup d'œil au montant de la porte du côté du tube (là où passe le tube de 3,5 m), pas à ses pieds
        const el = tb.matrix.elements, ax = axeTube(tb, _aOv);
        const zc = el[14] - ax.z * TUBE_L / 2; // (milieu du tube)
        _aR.set(porte ? porte.axe.x : PORTE_M.x, 1.35, zc < PORTE_M.z ? -0.84 : 0.1);
        regard.lerp(_aR, wSol);
      } else regard.lerp(rSol, wSol);
    }
    poseAide.cap = _ta.cap;
    // portage sous le bras (7e vague) : coude naturel, bassin un peu tourné vers le tube (pieds dans le sens du chemin)
    const kN = portNaturel(t);
    poseAide.brasNaturel = kN.w; poseAide.cap += kN.biais;
    if (e.etape === 4 && b.dedans && t > RS.prise - 0.7 && t < RS.visse + 1.6) poseAide.brasNaturel = Math.min(lisse((t - RS.prise + 0.7) / 0.7), 1 - lisse((t - RS.visse - 0.9) / 0.7)); // rod swivel tenue à deux mains : coudes près du corps
    else if (e.etape === 4 && b.dedans && t > RK.face - 0.4 && t < PO.s2) poseAide.brasNaturel = Math.min(lisse((t - RK.face + 0.4) / 0.8), 1 - lisse((t - RK.posem - LACHE_RK[0]) / 0.8)); // rod du rack : pareil
    // rod entrée et vissée : coudes de côté, stables ; l'avant-bras droit passe au-dessus de la poutre du mât
    poseAide.coudes = null;
    if (e.etape === 4 && b.dedans && t > RS.axe - 1.0 && t < RS.visse + 0.6) {
      const kc = Math.min(lisse((t - RS.axe + 1.0) / 0.5), lisse((RS.visse + 0.6 - t) / 0.5));
      poseAide.coudes = coudesMat;
      coudesMat[0].set(0.45, -0.88, -0.1).multiplyScalar(kc); coudesMat[1].set(-0.85, -0.35, -0.1).multiplyScalar(kc); // (vague capte7 : sous les mains, devant lui ; le droit reste juste au-dessus de la poutre)
    }
    if (e.etape === 4 && b.dedans && t > RS.axe - 1.0 && t < RS.visse + 0.6) poseAide.pencheMax = mix(0.6, 0.24, Math.min(lisse((t - RS.axe + 1.0) / 0.6), lisse((RS.visse + 0.6 - t) / 0.5))); // (tronc droit : la tête reste loin de la rod)
    // tirage : coudes sous les mains, un peu en dehors (ils ne se lèvent pas de côté)
    if (e.etape === 4 && b.dedans && t > RC.deg + 0.9 && t < RC.main + 1.2) {
      const kc = 0.8 * Math.min(lisse((t - RC.deg - 0.9) / 0.6), lisse((RC.main + 1.2 - t) / 0.8));
      poseAide.coudes = coudesMat;
      coudesMat[0].set(0.4, -0.9, -0.1).multiplyScalar(kc); coudesMat[1].set(-0.75, -0.65, -0.1).multiplyScalar(kc);
    }
    // tube vide monté dans l'axe (5e vague) : coudes bas, à côté du corps (le gauche passait devant le visage, plus haut que l'épaule)
    if (e.etape === 4 && b.dedans && t > RC.vSol && t < RC.axe + 0.6) {
      const kc = 0.85 * Math.min(lisse((t - RC.axe + S_VIDE.t[2] * S_VIDE.D + 0.3) / 0.5), lisse((RC.axe + 0.6 - t) / 0.5));
      poseAide.coudes = coudesMat;
      coudesMat[0].set(0.45, -0.88, -0.1).multiplyScalar(kc); coudesMat[1].set(-0.6, -0.78, -0.1).multiplyScalar(kc);
    }
    // cou droit (7e vague c) : hors de la table, le regard ne descend ni ne monte trop ; les yeux font le reste
    if (e.etape === 4 && b.dedans && t > PO.tube && t < PO.s2 && !(t >= RC.arr && t < RC.dep)) {
      const w = Math.min(lisse((t - PO.tube) / 0.8), t < RC.arr ? lisse((RC.arr - t) / 0.8) : lisse((t - RC.dep) / 0.8), lisse((PO.s2 - t) / 0.8));
      const y = solAide(_ta.p.x, _ta.p.z) + 1.62 - poseAide.plie - 0.2 * poseAide.penchePlus, d = Math.hypot(regard.x - _ta.p.x, regard.z - _ta.p.z);
      const av = (regard.x - _ta.p.x) * f.x + (regard.z - _ta.p.z) * f.z, co = (regard.x - _ta.p.x) * _ag.x + (regard.z - _ta.p.z) * _ag.z;
      const an = Math.atan2(co, av), a2 = an + (REGARD_Y[2] * Math.tanh(an / REGARD_Y[2]) - an) * w; // (il tourne surtout les yeux et le corps)
      regard.x = _ta.p.x + d * (Math.cos(a2) * f.x + Math.sin(a2) * _ag.x); regard.z = _ta.p.z + d * (Math.cos(a2) * f.z + Math.sin(a2) * _ag.z);
      regard.y = mix(regard.y, Math.max(y - mix(REGARD_Y[0], 1.8, wMarche) * d, Math.min(y + REGARD_Y[1] * d, regard.y)), w);
    }
    poseAide.bob = pasAide.bob;
    poseAide.regard = regard;
  }

  // ---------------------------------------------------------------- foreur à la console (personnage.js)
  // Le foreur (driller ; avatar détaillé T1), se tient devant la console, de l'autre côté de la clôture : chaque main
  // va à la commande de la fonction qui commence ou qui s'arrête (commandeF), puis revient au repos. Il regarde
  // les manomètres et, de temps en temps, la tête de la foreuse ; pendant la récupération au câble, le mât (overshot,
  // treuil), puis l'aide-foreur qui porte les tubes.
  // Avant une fonction hydraulique, si l'aide-foreur est encore dans l'enceinte (enceinte.js), le foreur lâche les
  // commandes, lève la main gauche vers lui pour attirer son attention, puis lui montre la porte, deux fois, en disant :
  // « Sors de l'enceinte et ferme la porte. » Il garde le bras tendu vers la porte jusqu'à ce que l'aide-foreur parte,
  // le suit des yeux, regarde le voyant de la porte passer au vert ; alors seulement il actionne la fonction.
  // Porte non verrouillée ou aide-foreur dans l'enceinte : aucune main sur les commandes (règle de la place de forage ;
  // à valider par François) : il les lâche juste avant que l'aide-foreur tire le verrou, pose les mains sur les cuisses,
  // et ne les reprend qu'au voyant vert (reposA).
  const foreur = creerPersonnage({ nom: 'foreur', lampe: qualite.niveau === 'haute', mobile: qualite.niveau === 'basse', compiler: attente.compiler });
  vivant.add(foreur.objet);
  const POSTE_F = new THREE.Vector3(-4.38, 0, 1.62), CAP_F = Math.PI / 2; // face à la console (vers +x)
  // chaise : centre (x, z), dessus de l'assise, bassin devant son centre. Assise basse, bottes à plat sur le plancher
  // (François, 22 déc. : « pied au sol et chaise moins haute ») : les genoux passent sous les leviers du pupitre du bas
  // (pommeaux vers y 0,97 à 1,01), entre les deux poignées de verrouillage du devant (z 1,40 à 1,50 et 1,70 à 1,80,
  // y ≈ 0,6). Valeurs non validées.
  const CH_X = -4.51, CH_Z = 1.735, CH_ASSISE = 0.50, CH_AVANT = 0.02;
  const MANOS = new THREE.Vector3(-3.78, 1.4, 1.7); // les cinq manomètres
  const DEVANT_BOUTON = new THREE.Vector3(-0.08, 0.03, 0); // poignet devant le bouton (le gant le prend)
  const pasF = { pieds: [new THREE.Vector3(), new THREE.Vector3()], bob: 0, phase: 0, ampleur: 0 };
  allure(POSTE_F, CAP_F, 0, 0, () => SOL_PL, pasF);
  // Chaise du foreur (demande de François, 2026-12-20 : « chaise pour le foreur style chaise ordi ») : chaise de bureau
  // basse, sans repose-pieds (chaise-foreur.js), derrière lui, face à la console ; il y est assis, les pieds au sol.
  const chaise = creerChaise({ hauteurAssise: CH_ASSISE, reposePieds: false });
  chaise.objet.position.set(CH_X, SOL_PL, CH_Z);
  chaise.objet.rotation.y = CAP_F; // devant de la chaise (+z) vers la console (+x)
  vivant.add(chaise.objet);
  // bassin : au-dessus de l'assise (dessous des fesses ≈ 0,10 m sous l'articulation de la hanche), un peu devant
  // le centre du coussin ; bottes à plat sur le plancher, chevilles un peu en arrière des genoux
  const ASSIS_F = new THREE.Vector3(CH_X + CH_AVANT, SOL_PL + CH_ASSISE + 0.10, CH_Z);
  const piedY = SOL_PL + 0.107; // cheville : semelle posée sur le bois
  pasF.pieds[0].set(CH_X + 0.32, piedY, CH_Z - 0.11); // gauche (cap +x : gauche vers −z)
  pasF.pieds[1].set(CH_X + 0.32, piedY, CH_Z + 0.11);
  const regardF = new THREE.Vector3(), visF = new THREE.Vector3();
  let foreurPose = false;
  const prisesF = [0, 1].map(() => ({ point: new THREE.Vector3(), axe: new THREE.Vector3(0, 1, 0) })); // ce que chaque main tient
  const mainG = new THREE.Vector3(), serreF = [1, 1];
  const poseF = { pieds: pasF.pieds, cap: CAP_F, bob: 0, mains: [mainG, new THREE.Vector3()], poids: [1, 1], prises: prisesF, serre: serreF, cotes: [1, -1], regard: regardF, balance: null, souffle: 0, penche: 0.2, tournePlus: 0, assis: ASSIS_F };
  // Signe : épaule gauche du foreur assis (environ), milieu de l'ouverture de la porte, fin du signe (l'aide-foreur
  // part)
  const EPAULE_F = new THREE.Vector3(CH_X + 0.04, SOL_PL + CH_ASSISE + 0.56, CH_Z - 0.18);
  const OUVERTURE = new THREE.Vector3(-3.0, 1.3, -0.36);
  const FIN_SIGNE = S_MARCHE.signe[1];
  const _fA = new THREE.Vector3(), _fB = new THREE.Vector3(), _fd = new THREE.Vector3(), _fp = new THREE.Vector3(), _bF = enc.etat();
  // Mains au repos sur les cuisses (poignets un peu au-dessus du milieu de la cuisse, sous les leviers) ; doigts vers le
  // genou, détendus. Avance (s) : il lâche les commandes D_LACHE s avant le verrou tiré. Valeurs non validées.
  const REPOS_F = [new THREE.Vector3(CH_X + 0.20, SOL_PL + CH_ASSISE + 0.17, CH_Z - 0.11), new THREE.Vector3(CH_X + 0.20, SOL_PL + CH_ASSISE + 0.17, CH_Z + 0.11)];
  const DOIGTS_F = new THREE.Vector3(0.07, -0.06, 0), D_LACHE = 1.2;
  const risqueF = (et, t) => !hydrauliquePermise(et, Math.max(0, t));
  /** Mains hors des commandes à l'instant t de l'étape : tant que la porte n'est pas verrouillée (aide-foreur dedans,
   *  qui entre ou qui sort), et dès D_LACHE s avant le verrou tiré (le temps de les lâcher). */
  const reposA = (et, t) => [0, 0.3, 0.6, 0.9, D_LACHE].some((d) => risqueF(et, t + d));
  /** Main gauche du foreur qui fait signe à l'aide-foreur, u s après le début du signe : porte le poignet (mainG) et la
   *  prise de la cuisse au geste. */
  function geste(u) {
    // (la main quitte la cuisse en 1,15 s et y revient en 1,2 s : un geste franc, sans saut d'une image à l'autre)
    const k = Math.min(lisse(u / 1.15), 1 - lisse((u - FIN_SIGNE + 0.3) / 1.2)); // (fini à FIN_SIGNE + 0,9 s, fin du signe)
    // A : main levée vers l'aide-foreur, au-dessus de la console ; B : bras tendu vers la porte
    _fd.subVectors(aide.articulations.tete, EPAULE_F).setY(0).normalize();
    _fA.copy(EPAULE_F).addScaledVector(_fd, 0.28).setY(EPAULE_F.y + 0.40); // (à portée du bras : 0,49 m de l'épaule)
    _fA.addScaledVector(_fp.set(-_fd.z, 0, _fd.x), 0.05 * Math.sin(2 * Math.PI * 2.5 * u) * lisse((u - 0.4) / 0.15) * (1 - lisse((u - 0.85) / 0.15))); // petit signe de la main
    _fd.subVectors(OUVERTURE, EPAULE_F).setY(0).normalize();
    _fB.copy(EPAULE_F).addScaledVector(_fd, 0.48).setY(EPAULE_F.y + 0.02);
    // vers la porte, un peu en arrière, de nouveau vers la porte (deux fois)
    const w = lisse((u - 0.85) / 0.7) - 0.45 * lisse((u - 1.6) / 0.35) + 0.45 * lisse((u - 2.0) / 0.35);
    _fp.lerpVectors(_fA, _fB, w);
    mainG.lerp(_fp, k);
    // main ouverte, à plat, dans le prolongement du bras (le doigt de la prise suit la main)
    _fd.subVectors(_fp, EPAULE_F).normalize();
    prisesF[0].point.lerp(_fp.addScaledVector(_fd, 0.09), k);
    serreF[0] *= 1 - 0.85 * k;
  }
  // ---- Commandes de la console (plaques gravées ; manuel UM-051). Pommeaux au repos relevés sur le maillage de la
  // console (monde) ; console-stm.js donne leur place vivante quand les leviers bougent (positionLevier).
  // À CONFIRMER PAR FRANÇOIS : la banque de gauche a 2 leviers visibles pour 3 fonctions gravées (LOW FEED, CHUCK, WIRE
  // LINE) ; hypothèse : LOW FEED à gauche, CHUCK à sa droite, et la manette du dessus de la console pour le treuil du
  // câble (WIRE LINE). Le serre-tiges n'a pas de levier à son nom : supposé couplé au mandrin (SYNCHRO, levier CHUCK).
  const POMMEAU = {
    avanceLente: new THREE.Vector3(-4.057, 0.967, 1.365), // LOW FEED : DRILL (poussé), RETRACT (tiré)
    mandrin: new THREE.Vector3(-4.057, 0.967, 1.455), // CHUCK : OPEN (poussé), CLAMP (tiré)
    rotation: new THREE.Vector3(-4.142, 1.000, 1.662), // ROTATION : DRILL (manette à soufflet)
    vissage: new THREE.Vector3(-4.141, 1.007, 1.728), // SCREW ROD (poussé), UNSCREW ROD (tiré)
    avanceRapide: new THREE.Vector3(-4.141, 1.007, 1.794), // FAST FEED : la tête recule (tiré)
    haut: new THREE.Vector3(-3.685, 1.655, 1.455), // manette du dessus, WIRE LINE (C) : WIND (poussé), UNWIND (tiré)
  };
  // poignet par rapport au pommeau, et axe de la prise : leviers du bas pris par-dessus, paume vers le bas ; manette du
  // dessus à pleine main
  const PRISE_G = { p: new THREE.Vector3(-0.085, 0.045, 0), axe: new THREE.Vector3(0, 0, 1) };
  const PRISE_D = { p: new THREE.Vector3(-0.08, 0.05, 0), axe: new THREE.Vector3(0, 0, -1) }; // (pouce vers le milieu)
  const PRISE_CMD = { avanceLente: PRISE_G, mandrin: PRISE_G, rotation: PRISE_D, vissage: PRISE_D, avanceRapide: PRISE_D,
    haut: { p: new THREE.Vector3(-0.10, -0.055, 0), axe: new THREE.Vector3(0, 1, 0) } };
  const POIGNET_R = DOIGTS_F.clone().negate();
  const MG = 0, MD = 1; // main gauche, main droite
  /** Table des commandes : [étape, main, commande, de, à, sens du levier (−1 tiré, +1 poussé), levier de, à] ; temps de
   *  l'étape (s). La main part à « de » (0,5 s de trajet environ) et lâche à « à » ; le levier bouge juste avant l'effet.
   *  « fin » (étapes 1 et 3, durée variable) : ces lignes comptent le temps qui reste, en négatif. Entre deux lignes, la
   *  main est au repos, ou au bouton moleté qui tourne (main droite). Durées et avances : valeurs non validées. */
  let tableF = null;
  const tableCommandes = () => (tableF ??= [
    // 0 : l'aide-foreur dehors, voyant vert : la rotation démarre à T_MARCHE ; prêt pour l'avance
    [0, MD, 'rotation', T_MARCHE - 1.5, T_MARCHE + 0.7, 1, T_MARCHE - 0.1, Infinity],
    [0, MG, 'avanceLente', D.marche - 0.8, Infinity, 0, 0, 0],
    // 1 et 3 : début de passe (rotation, avance lente), puis fin de passe
    ...[1, 3].flatMap((k) => [
      [k, MD, 'rotation', 0, 0.8, 1, 0, Infinity],
      [k, MG, 'avanceLente', 0, 1.0, 1, 0, Infinity],
      [k, MD, 'rotation', -1.2, 0, 1, 0, 0, 'fin'],
      [k, MG, 'avanceLente', -1.2, 0, 1, 0, 0, 'fin'],
    ]),
    // 2 : rotation et avance arrêtées ; serre-tiges fermé et mandrin ouvert ; tête reculée ; mandrin refermé ; rotation
    [2, MD, 'rotation', 0, 0.4, 0, 0, 0],
    [2, MG, 'avanceLente', 0, 0.4, 0, 0, 0],
    [2, MG, 'mandrin', 0.4, 3.1, 1, T_SERRE - 0.1, 3.0],
    [2, MD, 'avanceRapide', 2.3, 6.1, -1, 2.95, 6.0],
    [2, MG, 'mandrin', D.reprise - 1.4, D.reprise - 0.45, -1, D.reprise - 0.7, D.reprise - 0.5],
    [2, MD, 'rotation', 6.1, Infinity, 1, D.reprise - 0.1, Infinity],
    [2, MG, 'avanceLente', D.reprise - 0.45, Infinity, 1, D.reprise - 0.05, Infinity],
    // 4 : rotation et avance arrêtées, tiges levées (tête reculée un peu), serre-tiges fermé
    [4, MD, 'rotation', 0, 0.5, 0, 0, 0],
    [4, MG, 'avanceLente', 0, 0.4, 0, 0, 0],
    [4, MD, 'avanceRapide', LEV[0] - 0.8, LEV[1] + 0.1, -1, LEV[0] - 0.05, LEV[1]],
    [4, MG, 'mandrin', LEV[1] - 0.8, T_SERRE5 + 0.15, 1, T_SERRE5 - 0.1, T_SERRE5 + 0.1],
    // … l'aide-foreur dehors : mandrin ouvert, treuil du câble (overshot descendu, puis remonté avec le tube)
    [4, MG, 'mandrin', RC.mandrin - 1, RC.mandrin + 0.12, 1, RC.mandrin - 0.1, RC.mandrin + 0.1],
    [4, MG, 'haut', RC.mandrin + 0.12, RC.sort + 0.3, -1, RC.ov0 - 0.05, RC.desc],
    [4, MG, 'haut', RC.mandrin + 0.12, RC.sort + 0.3, 1, RC.acc - 0.05, RC.sort],
    // … l'aide-foreur dehors (temps de la chronologie AJ, + DR) : mandrin fermé sur la rod swivel, rod vissée, mandrin
    // ouvert, tête reculée, mandrin refermé ; puis la passe suivante démarre
    [4, MG, 'mandrin', 3.3 + DR, AJ.ferme + 0.2 + DR, -1, AJ.ferme - 0.1 + DR, AJ.ferme + 0.1 + DR],
    [4, MD, 'vissage', AJ.v0 - 0.65 + DR, AJ.v1 + 0.1 + DR, 1, AJ.v0 - 0.1 + DR, AJ.v1 + DR],
    [4, MG, 'mandrin', AJ.ouvre - 0.9 + DR, AJ.ouvre + 0.2 + DR, 1, AJ.ouvre - 0.1 + DR, AJ.ouvre + 0.1 + DR],
    [4, MD, 'avanceRapide', AJ.v1 + 0.1 + DR, AJ.r1 + 0.15 + DR, -1, AJ.r0 - 0.05 + DR, AJ.r1 + DR],
    [4, MG, 'mandrin', AJ.referme - 0.8 + DR, AJ.referme + 0.2 + DR, -1, AJ.referme - 0.1 + DR, AJ.referme + 0.1 + DR],
    // … tube vide verrouillé : serre-tiges ouvert, tiges redescendues au fond
    [4, MG, 'mandrin', LEV2[0] - 1.2, LEV2[0] - 0.05, -1, LEV2[0] - 0.3, LEV2[0] - 0.1],
    [4, MD, 'avanceRapide', LEV2[0] - 0.8, LEV2[1] + 0.1, 1, LEV2[0] - 0.05, LEV2[1]],
    [4, MD, 'rotation', D.ajout - 0.8, Infinity, 1, D.ajout - 0.1, Infinity],
    [4, MG, 'avanceLente', D.ajout - 0.8, Infinity, 1, D.ajout - 0.05, Infinity],
  ]);
  const cmdF = { mains: [null, null], leviers: {} }, _avant = [null, null], _gF = [0, 0, 0, 0];
  /** Commande de chaque main (id ou null) et position des leviers à l'instant t de l'étape et ; reste : temps qui reste à
   *  la passe de forage (s). Fonction de (et, t, reste) seulement : un saut dans le cycle ne la dérègle pas. */
  function commandeF(et, t, reste) {
    const repos = reposA(et, t);
    cmdF.mains[MG] = cmdF.mains[MD] = null;
    for (const k in POMMEAU) cmdF.leviers[k] = 0;
    for (const [k, m, c, a, b, sens, la, lb, fin] of tableCommandes()) {
      if (k !== et) continue;
      const T = fin ? -reste : t;
      if (!repos && T >= a && T < b) cmdF.mains[m] = c;
      if (!fin && t >= la && t < lb && !risqueF(et, t)) cmdF.leviers[c] = sens;
    }
    return cmdF;
  }
  // Suivi des mains : la cible (pommeau vivant, bouton, cuisse) est suivie sans retard ; au changement de commande,
  // l'écart qui reste s'amortit (critique : part sans à-coup, arrive sans dépasser), à V_MAIN m/s au plus, le poignet
  // passant un peu au-dessus de la ligne droite (il contourne les leviers). Valeurs non validées.
  const W_MAIN = 10, V_MAIN = 1.0, ARC_MAIN = 0.18;
  const suiviF = [0, 1].map(() => ({ id: null, x: new THREE.Vector3(), v: new THREE.Vector3(), d0: 0, p: new THREE.Vector3(), poignet: new THREE.Vector3(), t: 9, serre: 0 }));
  foreur.objet.userData.commandes = { suivi: suiviF, leviers: cmdF.leviers }; // (sondes d'essai)
  const _fr = new THREE.Vector3(), _fo = new THREE.Vector3(), cibleF = new THREE.Vector3();
  /** Main i menée à la commande id (levier, « bouton:… » ou null : cuisse) ; suite : lecture continue. */
  function menerMain(i, id, dt, suite) {
    const B = suiviF[i], bouton = id?.startsWith('bouton:') ? consoleV?.positionBouton(id.slice(7)) : null, levier = POMMEAU[id];
    cibleF.copy(bouton ?? (levier ? consoleV?.positionLevier?.(id) ?? levier : _fr.copy(REPOS_F[i]).add(DOIGTS_F)));
    _fo.copy(bouton ? DEVANT_BOUTON : PRISE_CMD[id]?.p ?? POIGNET_R);
    _fr.copy(cibleF).add(_fo); // poignet visé
    if (!suite) { B.id = id; B.x.set(0, 0, 0); B.v.set(0, 0, 0); B.d0 = 0; B.t = 9; B.poignet.copy(_fo); B.serre = id ? 1 : 0.15; }
    else if (B.id !== id) { B.id = id; B.x.subVectors(B.p, _fr); B.d0 = B.x.length(); B.t = 0; }
    B.t += dt;
    const ex = Math.exp(-W_MAIN * dt);
    if (dt > 0) {
      _fd.copy(B.v).addScaledVector(B.x, W_MAIN).multiplyScalar(dt); // (v + W·x)·dt
      _fp.copy(B.x).add(_fd).multiplyScalar(ex).sub(B.x); // déplacement
      B.v.addScaledVector(_fd, -W_MAIN).multiplyScalar(ex);
      const d = _fp.length();
      if (d > V_MAIN * dt) { _fp.multiplyScalar((V_MAIN * dt) / d); B.v.copy(_fp).divideScalar(dt); }
      B.x.add(_fp);
    }
    B.p.copy(_fr).add(B.x);
    const q = B.d0 > 0.12 ? Math.min(1, B.x.length() / B.d0) : 0; // part du chemin qui reste
    B.p.y += ARC_MAIN * Math.min(B.d0, 0.3) * 16 * q * q * (1 - q) * (1 - q);
    B.poignet.lerp(_fo, 1 - Math.exp(-9 * dt)); // la main s'oriente en chemin
    B.serre += ((id ? 1 : 0.15) - B.serre) * (1 - Math.exp(-7 * dt));
    // petites corrections : la main reste sur sa commande, qui ne bouge pas ; elle glisse de quelques millimètres dessus et
    // tourne un peu (bouton : va-et-vient des doigts), et desserre un peu ses doigts par moments (valeurs d'aspect)
    const u = poseF.souffle, kc = B.t > 0.8 ? Math.min(1, (B.t - 0.8) / 0.5) : 0, g = 25 + 5 * i;
    _fo.set(0.003 * bruit(0.7 * u, g), 0.003 * bruit(0.5 * u, g + 1), 0.005 * bruit(0.6 * u, g + 2)).multiplyScalar(kc);
    poseF.mains[i].copy(B.p).add(_fo);
    prisesF[i].point.copy(B.p).sub(B.poignet).addScaledVector(_fo, id ? 0.3 : 1);
    if (levier) _fd.copy(PRISE_CMD[id].axe); else _fd.set(0, 1, 0);
    if (kc > 0) { const q = Math.max(0, palier(u, 1.4, g + 3) - 0.25) * (bouton ? 0.3 : 0.1) * kc * bruit(1.6 * u, g + 4); _fd.z += _fd.y * q; _fd.y -= _fd.z * q * 0.5; }
    prisesF[i].axe.lerp(_fd, suite ? 1 - Math.exp(-9 * dt) : 1).normalize();
    serreF[i] = B.serre * (1 - 0.22 * kc * Math.max(0, bruit(0.45 * u, g + 5)));
  }
  /** Pose du foreur ; dt : temps depuis l'image précédente (les mains et le regard le suivent en douceur). */
  function poserForeur(temps, dt) {
    // chaque main sur la commande de l'action en cours ou qui commence ; main droite : aussi le bouton qui tourne ; sinon
    // au repos sur la cuisse (pendant le forage établi, la droite reste au bouton LOW FEED PRESSURE)
    poseF.souffle = temps;
    const suite = foreurPose && dt < 0.2, b = consoleV?.dernierBouton();
    { const c = commandeF(e.etape, e.t + 0.4, resteF - 0.4); _avant[MG] = c.mains[MG]; _avant[MD] = c.mains[MD]; } // (dans 0,4 s)
    const cmd = commandeF(e.etape, e.t, resteF);
    const libreD = !reposA(e.etape, e.t) && cmd.mains[MD] === null;
    const cD = !libreD ? cmd.mains[MD] : b && b.age < 0.15 ? `bouton:${b.id}` : e.etape === 1 || e.etape === 3 ? 'bouton:avanceLente' : null;
    menerMain(MG, cmd.mains[MG], dt, suite);
    menerMain(MD, cD, dt, suite);
    // regard : ses cadrans, la foreuse, l'aide-foreur quand il le voit, la main posée sur une commande, chacun de 1 à 4 s,
    // sans rythme régulier (guette, regard-vivant.js ; parts du temps : valeurs non validées)
    const tete = (out) => bTete.getCenter(out).applyMatrix4(groupes.get('Tete').matrix).applyMatrix4(machine.matrix);
    // (derrière lui, à la table à carottes, il ne se retourne pas ; il ne voit que ce qui est devant ou de côté)
    const voitAide = aide.articulations.tete.x > POSTE_F.x + 0.3;
    const chacun = (manos, foreuse, aideF, main, d = 2.4) => {
      _gF[0] = manos; _gF[1] = foreuse; _gF[2] = voitAide ? aideF : 0; _gF[3] = cmd.mains[MG] || cD ? main : 0;
      const k = guette(temps, _gF, d, 21);
      if (k === 1) tete(visF); else if (k === 2) visF.copy(aide.articulations.tete);
      else if (k === 3) { const B = suiviF[cD && (!cmd.mains[MG] || palier(temps, d, 22) > 0) ? MD : MG]; visF.copy(B.p).sub(B.poignet); } else visF.copy(MANOS);
    };
    // signe à l'aide-foreur, encore dans l'enceinte ; il le suit des yeux quand il sort, entre ou y travaille
    const bF = enceinteA(e.etape, e.t, _bF);
    const u = bF.signe;
    if (u !== null) geste(u);
    if (u !== null && u < FIN_SIGNE + 0.3) { if (u > 0.7 && u < 1.7) visF.copy(OUVERTURE); else visF.copy(aide.articulations.tete); } // (il regarde la porte avant de la montrer)
    else if (bF.bloc) {
      const v = bF.phase === 'verrou' || bF.phase === 'vert' || bF.phase === 'deverrouille' || bF.phase === 'rouge';
      if (v && porte) visF.copy(porte.voyant); else if (voitAide) visF.copy(aide.articulations.tete); else visF.copy(MANOS);
    } else if (bF.dedans) chacun(1.6, 1.2, 5, 0); // l'aide-foreur travaille au mât
    else if (e.etape === 4 && e.t > RC.ov0 && e.t < RC.decr) chacun(1.6, 5, 0.8, 1); // le treuil : bout des tiges, overshot
    else if (e.etape === 4 && tA(e.t) > 5 && e.t < POMPE[0]) chacun(1.2, 5, 0.6, 1.2); // serrage, tête qui recule
    else chacun(4.5, 3, 1, 1.2); // il fore
    // la commande que sa main va prendre : il la regarde un peu avant qu'elle parte, jusqu'à ce qu'elle y soit (pas pendant le
    // signe ni quand il suit l'aide-foreur)
    if (u === null && !bF.bloc) {
      for (const B of suiviF) if (B.id && B.t < 0.6) visF.copy(B.p).sub(B.poignet);
      for (const i of [MG, MD]) if (_avant[i] && _avant[i] !== suiviF[i].id) visF.copy(consoleV?.positionLevier?.(_avant[i]) ?? POMMEAU[_avant[i]]);
    }
    // tronc : penché vers la manette du dessus, un peu vers les leviers et les boutons, presque droit au repos
    // (assis, il change un peu de position de temps en temps ; valeurs d'aspect)
    const pencheF = (cmd.mains[MG] === 'haut' ? 0.82 : cD?.startsWith('bouton:') ? 0.38 : cmd.mains[MG] || cD ? 0.28 : 0.16) + 0.035 * palier(temps, 6.5, 23), kP = suite ? 1 - Math.exp(-dt * (cmd.mains[MG] === 'haut' ? 4 : 2)) : 1;
    poseF.penche += (pencheF - poseF.penche) * kP;
    ASSIS_F.x += (CH_X + CH_AVANT + (cmd.mains[MG] === 'haut' ? 0.055 : 0) - ASSIS_F.x) * kP; // (il s'avance un peu sur l'assise)
    poseF.tournePlus += ((cmd.mains[MG] === 'haut' ? -0.45 : 0) - poseF.tournePlus) * kP; // (épaule gauche vers la manette)
    regardF.copy(visF); // (la tête y va en douceur : personnage.js, viserRegard)
    foreurPose = true;
    poseF.bob = 0; // assis : le bassin reste sur la chaise
    foreur.poser(poseF);
  }

  // Pressions lues aux manomètres (psi) et réglages de la console, selon l'étape : valeurs non validées (ordres de
  // grandeur sans référence) ; les échelles sont celles des cadrans de la console.
  let tPrec = null, avPrec = S, resteF = Infinity; // (resteF : temps qui reste à la passe de forage, s)
  const boutonsF = { manometre: 0, couple: 0, avanceLente: 0.8, avanceRapide: 0, vissage: 0 }; // réglages en place
  function etatConsole(temps, dt) {
    const fore = e.etape === 1 || e.etape === 3, k = e.rpm / TR_MIN;
    const bruit = (f, ph) => Math.sin(temps * f + ph) * 0.6 + Math.sin(temps * f * 2.7 + ph * 3) * 0.4;
    const vAv = dt > 0 ? Math.abs(e.avance - avPrec) / dt : 0; // tête qui se déplace en manœuvre (m/s)
    avPrec = e.avance;
    if (!fore) resteF = Infinity; else if (vAv > 1e-6 && vAv < 2) resteF = e.avance / vAv; // (en pause : inchangé ; saut : ignoré)
    const rapide = !fore && vAv > 0.02;
    const T = e.etape === 4 ? tA(e.t) : e.t, vissage = e.etape === 4 && T > AJ.v0 && T < AJ.v1; // serrage de la rod swivel
    const rot = fore ? 1350 + 160 * k + 70 * bruit(3.1, 0) : e.etape === 0 ? 250 + 1300 * k * (1 - k) * 2 + 500 * k : vissage ? 950 : 120 + 300 * k;
    const avance = fore ? 190 + 12 * bruit(1.7, 1) : rapide ? 330 : 40;
    const retenue = fore ? Math.min(1800, 300 + 60 * e.tiges) + 40 * bruit(0.9, 2) : e.serre ? 60 : 150;
    // eau (WATER PUMP) : même règle que le cadran de la coupe du trou (pression-eau.js), avec les mêmes entrées que la
    // coupe en direct (fond()) : tube plein, monte dans le haut ; tube vide posé, coup de pression puis retombée ; pompe
    // arrêtée, zéro. Pendant la Séquence de la coupe, le manomètre suit le cadran de la coupe (eauImposee).
    const f = fondTrou();
    const psiEau = psiImpose ?? pressionDe(f.retrait, f.passe, debitDe(f.retrait, f.eau)).psi;
    const eau = psiEau + (psiEau > 1 ? 30 * bruit(5.3, 3) : 0); // l'aiguille frémit avec la pompe (valeur non validée)
    // Boutons moletés : tournés par la main droite, seulement quand elle est libre (aucun levier, porte verrouillée) ;
    // sinon le réglage attend. Sélecteur du gros manomètre : rotation en forage, avance pendant les manœuvres de la tête.
    const { mains, leviers } = commandeF(e.etape, e.t, resteF), t2 = e.etape === 2, Ta = e.t - DR;
    if (!reposA(e.etape, e.t) && mains[MD] === null) {
      const recule = t2 || (e.etape === 4 && Ta < AJ.r1);
      boutonsF.manometre = recule ? Math.PI / 4 : 0;
      boutonsF.avanceRapide = recule ? 0.7 : 0; // FAST FEED PRESS. : avant que la tête recule
      boutonsF.couple = e.etape === 0 && T < T_MARCHE ? 0 : 0.6; // TORQUE ROTATION : la rotation partie
      if (fore) boutonsF.avanceLente = e.etape === 1 ? 0.8 : 0.5; // LOW FEED PRESSURE : réglée au début de chaque passe
      boutonsF.vissage = e.etape === 4 && Ta > 0 && Ta < AJ.r1 ? 0.9 : 0; // SCREW ROD : avant de visser
    }
    const choix = boutonsF.manometre ? 1 : 0;
    const gros = 300 + (choix ? avance * 6 : rot);
    return {
      psi: [gros, retenue, eau, avance, rot],
      boutons: boutonsF,
      leviers, // −1 tiré vers le foreur, +1 poussé, 0 neutre
    };
  }

  progres(1, 'Prête');

  // ---------------------------------------------------------------- cycle

  const ETAPES = [
    { titre: 'Mise en marche', texte: 'L\'aide-foreur (helper) sort de l\'enceinte, ferme la porte et pousse le verrou. Voyant vert : le foreur démarre. La broche (spindle) monte à 900 tr/min ; l\'eau de forage passe par la swivel et les tiges jusqu\'à la couronne diamantée.' },
    { titre: 'Forage : 1re course', texte: 'Le mandrin Boyles serre la tige ; la tête avance sur la poutre (course de 1 808 mm). L\'eau ressort au collet, chargée de boue de roc.' },
    { titre: 'Reprise de course', texte: 'Rotation arrêtée. Le serre-tiges se ferme sur la tige, le mandrin s\'ouvre et la tête recule le long de la tige.' },
    { titre: 'Forage : 2e course', texte: 'Mandrin refermé, serre-tiges ouvert : la tête avance de 1 240 mm, jusqu\'au bout de la tige.' },
    { titre: 'Carotte et ajout de tige', texte: 'Rotation arrêtée, eau coupée : la tête lève un peu les tiges (rods) et la carotte (core) casse au fond. L\'overshot remonte au câble (wireline) le tube intérieur (inner tube) plein ; l\'aide-foreur (helper) le porte à la table à carottes (core table) et enfile un tube vide. Il pose ensuite la rod swivel (la rod qui fore les 3 m suivants) et la visse à la main. Porte fermée, la rotation la serre, la tête recule et l\'eau pousse le tube vide au fond (pumping in).' },
  ];

  const e = {
    etape: 0, t: 0, // étape et temps passé dans l'étape (s)
    avance: S, tige: -ROD_L, rotation: 0, angleTige: 0, rpm: 0,
    eau: 0, mandrin: true, serre: false, tiges: 1, profondeur: 0, flaque: 0.01, humid: 0, brume: 0,
    leve: 0, // tiges levées du fond à la fin de passe (m)
    vid: false, tv: 0, kv: 1, vRun: 0, // vidage de la carotte à la table : en cours, temps du vidage, vitesse, tige
    hPas: 0, dVid: 0, // horloge des pas de l'aide-foreur (continue d'une étape à l'autre) ; pas faits avant le vidage
    fini: false, // rack vide : fin de la séquence (cycle.js)
  };
  // Trou déjà foré au départ (Réglages, « Profondeur du trou au départ », ou adresse +prof150) : une tige de 10 pi
  // de plus par 3,048 m forés ; la passe commence au fond, la tige du haut vient d'être vissée (150 m : 50 tiges,
  // fond à 149,35 m).
  e.tiges = Math.max(1, Math.round(Math.max(0, profondeur) / ROD_L) + 1);
  e.profondeur = (e.tiges - 1) * ROD_L;
  const TIGES0 = e.tiges;
  /** Vrai quand la rod ajoutée est comptée dans le train (fin de l'étape 5). */
  const auTrain = () => e.etape === 4 && e.tiges !== Math.round(e.profondeur / ROD_L);
  // Humidité de la galerie (plancher.js humidite) : un trou déjà foré veut dire du forage avant l'arrivée du visiteur,
  // la galerie est déjà un peu mouillée (1/3 à 150 m, la profondeur de départ par défaut, plafonnée à 0,35) ; elle se
  // mouille ensuite pendant le forage (valeurs d'aspect, non validées).
  e.humid = Math.min(0.35, e.profondeur / 450);
  // Durées des manœuvres (s, temps réel). Mise en marche : l'aide-foreur sort de l'enceinte (signe du foreur, porte
  // fermée et verrouillée), puis la rotation et l'eau démarrent (T_MARCHE : voyant vert + 0,6 s, valeur non validée).
  const T_MARCHE = S_MARCHE.duree + 0.6;
  const D = { marche: T_MARCHE + 3, arret: 2.5, reprise: 7, ajout: 65 };
  // Fin de passe : broche arrêtée, la tête recule un peu, mandrin fermé : elle lève les tiges et la carotte casse au fond
  // (LEV ; coupe du trou au même moment, K_COUPE). Le serre-tiges se ferme ensuite (T_SERRE5) et les retient levées
  // pendant la remontée du tube ; le tube vide verrouillé au fond, la tête les redescend (LEV2) avant de forer. Levée
  // (LEVEE, 4 cm) et durées : valeurs d'aspect, non validées.
  const LEV = [2, 3.5], T_SERRE5 = 3.7;
  // Étape 5 (temps de l'étape, s). Fin de passe : rotation arrêtée, eau coupée ; l'aide-foreur attend que tout soit
  // arrêté (ARRET, valeur non validée), tire le verrou et entre dévisser la swivel (PO.e1 → PO.em) ; il la porte au
  // support rouge et la visse sur la rod neuve (SW) ; le foreur lui fait signe de sortir avant le treuil (PO.s1 :
  // signe, sortie, porte fermée et verrouillée, voyant vert).
  // Récupération de la carotte au câble : mandrin ouvert, overshot amené du diabolo au bout du train de tiges
  // (ov0 → ov1), descendu dans les tiges (→ desc), accroché à la lance (→ acc), remonté au treuil (→ mont) ; le tube
  // sort des tiges et glisse sur le diabolo (→ sort). Treuil arrêté, l'aide-foreur tire le verrou et entre (PO.e2 →
  // PO.tube) ; l'overshot est décroché (→ decr), le tube est tiré à la main, une main après l'autre, jusqu'à ce qu'il
  // sorte de la tête (→ main), soulevé du mât et pris sur l'épaule de l'aide-foreur, qui se baisse dessous (→ bas), porté à la table à
  // carottes et posé (→ pose) ; le tube vide est pris (→ prise), rapporté (→ vide), remis dans l'axe (→ axe) et glisse
  // dans les tiges par son poids (→ enfile). Le foreur fait signe à l'aide-foreur de sortir avant de reculer la tête
  // (PO.s2), puis l'ajout de tige reprend, porte fermée et verrouillée (R2).
  const ARRET = 5.6;
  const PO = { e1: ARRET };
  PO.em = PO.e1 + E_EM.duree; // devant l'émerillon
  PO.s1 = PO.em + SW.t.fin; // swivel vissée sur la rod neuve, au support : signe du foreur
  const ov0 = PO.s1 + S_EM.duree + 0.9;
  const RC = { mandrin: ov0 - 1.1, rap0: ov0 - 1.4, ov0, ov1: ov0 + 2, desc: ov0 + 6.5, acc: ov0 + 8, mont: ov0 + 13.5, sort: ov0 + 15.5 };
  PO.e2 = RC.sort + 0.5; // treuil arrêté
  PO.tube = PO.e2 + E_TUBE.duree; // derrière la tête
  // décrochage de l'overshot (valeurs non validées) : une main sur la tête du tube, l'autre sur le manchon de
  // libération (→ saisit) ; il pousse le manchon vers le tube, les cliquets s'ouvrent (man0 → man) ; il repousse le
  // tube de DEGAGE le long de l'axe, la lance sort de la bouche de l'overshot (→ deg) ; il écarte l'overshot du chemin
  // du tube (→ ecarte) ; la main droite revient sur le tube et le tirage commence (→ decr)
  Object.assign(RC, { saisit: PO.tube + 0.9 });
  Object.assign(RC, { man0: RC.saisit + 0.25, man: RC.saisit + 0.95, deg: RC.saisit + 1.65 });
  Object.assign(RC, { ecarte: RC.deg + 2.0 });
  Object.assign(RC, { decr: RC.ecarte + 0.5 });
  // tube tiré à la main : N_TIR tirées et un arrêt (TIR ; l'overshot du catalogue, long de 1,26 m, s'arrête
  // plus près du bout des tiges : 3,47 m de tube à tirer)
  Object.assign(RC, { main: RC.decr + D_TIR });
  // sorti seul, comme François le décrit (valeurs non validées) : le bas du tube descend sur la plateforme pendant que
  // le haut glisse sur le diabolo (→ sol), il le redresse sur son bout (→ dresse), bascule le tube et le couche vers la
  // porte, le bout toujours sur la plateforme (→ couche), puis le prend à la hanche (→ bas)
  Object.assign(RC, { sol: RC.main + S_PLEIN.D });
  // (4e vague : 0,5 s de plus, il vérifie l'appui du tube avant de lâcher une main ; 5e vague : un tube de plus de 100 lb ne
  // change pas de position en une seconde : tourné vers la porte en 5,2 s, ses bouts vers 0,8 m/s au plus)
  Object.assign(RC, { dresse: RC.sol + 2.8, couche: RC.sol + 8.0, bas: RC.sol + 8.0 + H_P.D }); // (vague capte6 : H_P.D au lieu de 3,1 s)
  // porté à la hanche jusque devant le coffre (→ arr). Pose dans la bracket par bascule (vidage-carotte.js,
  // pose-table.js ; valeurs non validées) : lance au plancher, haut dans le creux du Y, lance levée sur le bord de la
  // caisse puis poussée à sa place ; il va au tube vide, le prend et part vers la porte (→ dep) ; il le rapporte (→ vide).
  // Instants du geste : pose-table.js (TEMPS_TABLE, depuis RC.arr)
  Object.assign(RC, { arr: RC.bas + D_ALLER });
  Object.assign(RC, { bascule: RC.arr + TEMPS_TABLE.touche[1], pose: RC.arr + TEMPS_TABLE.lache, prise: RC.arr + TEMPS_TABLE.prend[1], dep: RC.arr + TEMPS_TABLE.fin });
  // au mât, même chemin à l'envers : bout sur la plateforme (→ vCouche), redressé (→ vDresse), il se tourne vers le tube et
  // l'appuie sur le diabolo (→ vSol), monte le bas dans l'axe (→ axe), l'enfile dans les tiges (→ enfile)
  Object.assign(RC, { vide: RC.dep + D_RETOUR });
  // (5e vague : le bas du tube vide descend au plancher en 2,4 s, sa hanche servant de pivot, au lieu de basculer en 1,5 s)
  // (vague capte6 : deux temps francs ; la gauche change de prise (→ vPrise), il se tourne vers le tube et se baisse, le bas se pose
  // (→ vCouche), puis il se redresse avec les jambes en marchant sous le tube, qui monte jusqu'au diabolo (→ vDresse))
  Object.assign(RC, { vPrise: RC.vide + 0.55, vCouche: RC.vide + 2.9, vDresse: RC.vide + 7.0, vSol: RC.vide + 8.8 });
  Object.assign(RC, { axe: RC.vSol + S_VIDE.D });
  Object.assign(RC, { enfile: RC.axe + 2.4 });
  // Rod swivel (tube vide dans les tiges, tout arrêté, porte ouverte ; tête avancée, mandrin ouvert, serre-tiges fermé) :
  // l'aide-foreur se tourne (→ marche), contourne le support (→ arrive), se tourne face à la rod et se baisse, ses mains y
  // vont (→ prise) et se referment (→ l0) ; il la soulève (→ leve), la porte jusqu'à la plateforme (→ porte), en cale le
  // bout mâle sur la plateforme (→ cale), la dresse sur ce bout en avançant dessous (→ dresse), pose le bout swivel sur le diabolo
  // du guide de tiges (→ pose), la remonte sur le diabolo une main après l'autre
  // jusqu'à l'aligner derrière la tête (→ axe), entre le bout mâle dans la tête jusqu'à la rod forée (→ entre), la visse
  // à la main de quelques tours (→ visse) et la lâche. Valeurs non validées.
  const RS = { dep: RC.axe + 1.3 }; // (le tube glisse encore : il le suit des yeux en reculant ; avant : 1,6 s d'attente de plus)
  RS.marche = RS.dep + 1.5; // (un pas en arrière, puis il se tourne ; valeur non validée)
  RS.arrive = RS.marche + ALLER_R.W;
  RS.prise = RS.arrive + 1.45; // (il pose ses pieds, puis se baisse)
  RS.l0 = RS.prise + 0.45;
  RS.leve = RS.l0 + 1.8;
  RS.bord = RS.leve + PORT_R.W; // arrêté au bord de la plateforme, la rod à la hanche
  RS.porte = RS.bord + MONTE_R.fin; // monté, un pied puis l'autre (MONTE_R), et stable
  RS.cale = RS.porte + D_CALE; // le bout mâle touche la plateforme (PENTE_CALE) : la rod, déjà en train de se dresser, continue autour de lui
  RS.dresse = RS.porte + D_DRESSE; // rod dressée (PENTE_DRESSE), bouts à moins de 0,8 m/s (valeur non validée)
  RS.pose = RS.dresse + 1.8; // le bout mâle quitte la plateforme, le bout swivel se pose sur le diabolo
  RS.axe = RS.pose + T_POUSSE + 0.3;
  RS.entre = RS.axe + T_ENTRE;
  RS.visse = RS.entre + T0_ROULE + T_ROULE + 0.05;
  // Rod suivante (tout encore arrêté, porte ouverte ; voir P_RK, trajetRack, etatRack) : la rod swivel lâchée (→ dep),
  // il se retourne (→ marche), va devant le rack à rod (→ arrive), se tourne face au rack (→ face), prend la rod à deux
  // mains (→ prise), la tire vers lui jusqu'à la verticale (→ tire), la bascule vers le support, bout mâle au plancher
  // (→ bascule), la lève à plat à hauteur des hanches (→ leve), la porte au-dessus du support (→ porte), pose le bout
  // femelle sur le support (→ posef), fait glisser ses mains vers lui (→ glisse), pose le bout mâle au plancher
  // (→ posem) et la lâche (→ fin). Valeurs non validées.
  const RK = { dep: RS.visse + 0.9 };
  RK.marche = RK.dep + 1.3; // (un pas en arrière, puis il se retourne ; valeur non validée)
  RK.arrive = RK.marche + ALLER_K.W;
  RK.face = RK.arrive + 0.7;
  RK.prise = RK.face + 0.9;
  RK.tire = RK.prise + 1.5;
  RK.bascule = RK.tire + 4.3; // (le haut à 0,8 m/s au plus)
  RK.leve = RK.bascule + 2.6; // (il se cale, trouve l'équilibre EQUILIBRE s, puis lève avec les jambes)
  RK.porte = RK.leve + 1.2;
  RK.posef = RK.porte + 1.05;
  RK.glisse = RK.posef + 1.65;
  RK.posem = RK.glisse + 1.9;
  RK.fin = RK.posem + 2.25; // (vague capte7 : il vérifie qu'elle tient, lâche une main, puis l'autre, et se relève en 1,3 s ; LACHE_RK)
  PO.s2 = RK.fin; // rod suivante couchée sur le support : signe du foreur
  // Puis les fonctions hydrauliques, l'aide-foreur dehors, porte fermée et verrouillée (de R2 à la fin), temps de la
  // chronologie de l'ajout tA(T) (5 s à R2) : mandrin fermé sur la rod swivel (AJ.ferme), la rotation serre le raccord
  // (AJ.v0 → AJ.v1, un tour ; valeurs non validées), la rod fait partie du train (AJ.train), mandrin ouvert (AJ.ouvre),
  // la tête recule de S le long de la rod, serre-tiges fermé (AJ.r0 → AJ.r1), mandrin refermé (AJ.referme) ; l'eau pousse
  // le tube vide jusqu'au fond (POMPE[0] → POMPE[1]), où il se pose et se verrouille (la pression d'eau monte d'un coup).
  const R2 = PO.s2 + S_AJOUT.duree + 0.6; // le foreur ferme le mandrin
  const DR = R2 - 5;
  const tA = (T) => (T < 1.5 ? T : T < PO.em ? 1.5 : T < PO.em + 3.5 ? T - (PO.em - 1.5) : T < R2 ? 5 : T - DR);
  const AJ = { ferme: 5.3, v0: 5.8, v1: 8.3, train: 8.5, ouvre: 8.8, r0: 9.2, r1: 15.2, referme: 15.6, eau: 16 };
  const POMPE = [AJ.eau + DR, AJ.eau + 4 + DR];
  const LEV2 = [POMPE[1] + 2.2, POMPE[1] + 3.7]; // serre-tiges rouvert, la tête redescend les tiges au fond
  D.ajout = LEV2[1] + 1; // le tube vide est poussé au fond, les tiges redescendent, puis la 1re course reprend
  /** Levée des tiges (m) à l'instant T de l'étape 5. */
  const leveTiges = (T) => LEVEE * lisse((T - LEV[0]) / (LEV[1] - LEV[0])) * (1 - lisse((T - LEV2[0]) / (LEV2[1] - LEV2[0])));

  const T_SERRE = 2; // le serre-tiges se ferme une fois la broche arrêtée (s après la fin de la course)

  function avancerCycle(dt, accel) {
    e.t += dt; e.hPas += dt;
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
      // vidage à la table en cours : avance ralentie juste assez pour que la course finisse avec le vidage (pas
      // d'attente au fond de la course ; vidage en temps réel)
      let vF = vitesseForage;
      if (e.vid && e.tv < vidage.DUREE) {
        const marge = vidage.DUREE - e.tv + 0.2 - (e.etape === 1 ? D.reprise : 0); // temps de forage à remplir (fin de course 0,2 s après le vidage)
        if (marge > 0.05) vF = Math.min(vF, (e.etape === 1 ? e.avance + S2 : e.avance) / marge);
      }
      const d = hydro ? vF * dt * (e.rpm / TR_MIN) : 0;
      const fin = e.etape === 1 ? 0 : 0;
      const pas = Math.min(d, e.avance - fin);
      e.avance -= pas; e.tige += pas; e.profondeur += pas;
      if (e.avance <= fin + 1e-6) { e.etape = e.etape === 1 ? 2 : 4; e.t = 0; e.depart = { avance: e.avance }; }
    } else if (e.etape === 2) {
      // arrêt, serre-tiges fermé, mandrin ouvert, tête reculée de S2, mandrin refermé
      eauCible = 1;
      const T = e.t;
      e.serre = T > T_SERRE;
      e.mandrin = !(T > 2.8 && T < D.reprise - 0.6);
      e.avance = mix(0, S2, lisse((T - 3) / (D.reprise - 4)));
      if (T > D.reprise) { e.etape = 3; e.t = 0; e.serre = false; }
    } else if (e.etape === 4) {
      // récupération au câble (voir RC et poserRecup), rod swivel portée et vissée à la main (RS), puis serrage et tête
      // reculée (chronologie tA, AJ)
      const T = tA(e.t);
      eauCible = !e.fini && (e.t < 1.5 || e.t > POMPE[0]) ? 1 : 0; // eau coupée ; rouverte pour pousser le tube vide au fond
      e.serre = e.t > T_SERRE5 && e.t < LEV2[0] - 0.2; // (broche arrêtée et tiges levées d'abord ; rouvert pour les redescendre)
      // mandrin ouvert à la pression d'huile (aide-foreur dehors, porte verrouillée) ; fermé sur la rod swivel pour le
      // serrage, rouvert pour que la tête recule, refermé à la fin
      e.mandrin = e.t < RC.mandrin || (T >= AJ.ferme && T < AJ.ouvre) || T >= AJ.referme;
      // serrage du raccord : la rotation tourne la broche et, par le mandrin fermé, la rod swivel (le serre-tiges retient
      // le train)
      if (hydro) e.rotation += rotSerrage(T) - rotSerrage(tA(e.t - dt));
      // tiges levées à la fin de passe, redescendues avant de forer : mandrin fermé, elles suivent la tête
      const lv = leveTiges(e.t);
      e.tige -= lv - e.leve; e.leve = lv;
      // tête reculée jusqu'au bout de sa course, le long de la rod swivel (mandrin ouvert, serre-tiges fermé)
      e.avance = lv + mix(0, S, lisse((T - AJ.r0) / (AJ.r1 - AJ.r0)));
      if (T >= AJ.train && e.tiges === Math.round(e.profondeur / ROD_L)) {
        // la rod swivel fait partie du train : le train recule d'une tige (même aspect), la swivel y est fixée ; la rod
        // garde l'angle que le mandrin lui a donné
        e.tiges++; e.tige -= ROD_L; e.angleTige = e.rotation;
      }
      // D.ajout (comme POMPE) est en temps de l'étape (e.t), pas en temps de l'ancienne chronologie (T = tA(e.t)) : comparer
      // T ajoutait DR (environ 110 s) d'attente sans rien après le tube verrouillé
      if (e.t > D.ajout && e.tiges - TIGES0 >= N_RACK) { // la dernière rod du rack est sur le support : fin de la séquence
        e.t = D.ajout; e.fini = true;
      } else if (e.t > D.ajout) {
        const d0 = trajetAide(e.t, _tDep).d; // pas faits jusque-là : le vidage les continue (les pieds ne sautent pas)
        e.etape = 1; e.t = 0; e.serre = false; e.mandrin = true; e.vid = true; e.tv = 0; e.vRun = e.tiges;
        e.dVid = 0; e.dVid = d0 - trajetAide(0, _tDep).d;
        premierPas(pasAide, PIED_VID); // (départ vers la table réglé pour ce pied : vidage-carotte.js, T_TOUR)
      }
    }
    // Vidage de la carotte à la table pendant les étapes 1 à 3, en temps réel (e.kv = 1) : forage accéléré, l'avance
    // est ralentie plus haut pour finir la course avec lui ; forage plus long que le vidage : rien ne change.
    if (e.vid && e.etape >= 1 && e.etape <= 3 && e.tv < vidage.DUREE) {
      e.kv = 1;
      e.tv = Math.min(vidage.DUREE, e.tv + dt);
    }
    // Rotation : montée et descente amorties (inertie de la broche et du moteur).
    // À l'arrêt, le frottement finit de l'immobiliser en 1,6 s environ, avant que le serre-tiges se ferme (T_SERRE).
    e.rpm += (rpmCible - e.rpm) * (1 - Math.exp(-dt * (rpmCible > e.rpm ? 1.4 : 2.2)));
    if (rpmCible === 0) e.rpm = Math.max(0, e.rpm - 60 * dt);
    const tours = Math.min(e.rpm / 60, VISU_MAX + (e.rpm / 60 - VISU_MAX) * 0.02);
    e.rotation += tours * 2 * Math.PI * dt;
    // (la tige prend les tours de la broche, pas son angle : le mandrin la reprend où elle est, sans la faire sauter)
    if (e.mandrin && !e.serre) e.angleTige += tours * 2 * Math.PI * dt;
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
  const copierEtat = (s) => ({ ...s, depart: s.depart && { ...s.depart } });
  const cycle = repriseCycle({
    e, avancer: avancerCycle, nombre: ETAPES.length, rapide: 600,
    copier: copierEtat,
    remettre: (x, s) => { Object.assign(x, s); },
    brute: () => (e.etape === 1 ? 1 - e.avance / S : e.etape === 3 ? 1 - e.avance / S2 : e.t / DUREES[e.etape]),
    synthese: { 0: { depuis: 1, faire: (s) => ({ ...s, etape: 0, t: 0, rpm: 0, eau: 0, mandrin: true, serre: false, vid: false, tv: 0 }) } },
  });
  const avancer = cycle.avancer;

  // ---------------------------------------------------------------- pose

  const vibre = new THREE.Matrix4();
  const _m = new THREE.Matrix4(), _p = new THREE.Vector3();

  // Swivel pendant l'ajout de tige (étape 5) : dévissée du bout de la tige forée, portée par l'aide-foreur jusqu'au
  // support rouge et vissée sur le bout arrière de la rod neuve qui y est appuyée (rod swivel : la tige qui fore les
  // 3 m suivants, avec son bout pivotant où arrive l'eau ; SW, trajetAide). Matrices dans le repère de la machine ;
  // « axe(tau) » : swivel dans l'axe des tiges, reculée de tau le long du mât.
  const bEm0 = new THREE.Box3();
  for (const c of groupes.get('Emerillon')?.children || []) { if (!c.geometry.boundingBox) c.geometry.computeBoundingBox(); bEm0.union(c.geometry.boundingBox); }
  const cEm = bEm0.getCenter(new THREE.Vector3()); // centre de l'émerillon au repos
  const rEm = Math.max(0.03, Math.min(bEm0.max.y - bEm0.min.y, bEm0.max.z - bEm0.min.z) / 2);
  // Rod neuve appuyée sur le support rouge du décor (Support_pipewrench_1, x −2,16…−1,94, z −1,62…−0,98, dessus
  // 0,96) : bout femelle (où se visse la swivel) sur le support, bout mâle au plancher devant le rack à tiges, à la
  // place de la tige NQ couchée du décor (François, 20 déc. : « il vient visser la swivel sur la rod à l'aide du rack
  // à rod »). Repère monde → repère de la foreuse (comme la rod du train : origine au bout arrière, x vers le bout mâle).
  const R_SUPPORT = new THREE.Vector3(-2.14, 1.02, -1.25); // bout femelle (centre de la face), sur le support
  const M_SUPPORT = new THREE.Vector3(0.76, 0.27, -1.175); // bout mâle, au plancher devant le rack
  const F_SUPPORT = new THREE.Matrix4();
  {
    const d = M_SUPPORT.clone().sub(R_SUPPORT).normalize();
    F_SUPPORT.compose(R_SUPPORT, new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), d), new THREE.Vector3(1, 1, 1));
    F_SUPPORT.premultiply(machine.matrix.clone().invert());
  }
  // Swivel vissée sur une rod : sa pose par rapport au bout arrière de la rod (repère : origine au bout arrière, x vers
  // le bout mâle), prise sur le train au repos (tige 0 : le bout arrière du train est en ROD.x0).
  const REL_SWIVEL = new THREE.Matrix4();
  {
    const J = pose(bones, { ...REST, basculeBas: BASCULE, relevage: RELEVAGE, avance: 0, tige: 0, emerillon: 1 });
    REL_SWIVEL.copy(J.get('Mat')).multiply(new THREE.Matrix4().makeTranslation(ROD.x0, ROD.y, 0)).invert().multiply(J.get('Emerillon'));
  }
  /** Swivel sur la rod dont le bout arrière a la pose mRod (repère de la foreuse), reculée de recul (dévissée). */
  function swivelSurRod(mRod, recul, out) {
    return out.copy(mRod).multiply(_e.t.makeTranslation(-recul, 0, 0)).multiply(REL_SWIVEL);
  }
  const _e = { jm: new THREE.Matrix4(), ji: new THREE.Matrix4(), t: new THREE.Matrix4(), m: new THREE.Matrix4(), a: new THREE.Matrix4(), b: new THREE.Matrix4(),
    p0: new THREE.Vector3(), p1: new THREE.Vector3(), w: new THREE.Vector3(), p: new THREE.Vector3(), q0: new THREE.Quaternion(), q1: new THREE.Quaternion(),
    q: new THREE.Quaternion(), s: new THREE.Vector3(), ax: new THREE.Vector3(), h: new THREE.Vector3() };
  function emerillonAxe(J, tau, out) {
    _e.jm.copy(J.get('Mat')); _e.ji.copy(_e.jm).invert();
    return out.copy(_e.jm).multiply(_e.t.makeTranslation(tau, 0, 0)).multiply(_e.ji).multiply(J.get('Emerillon'));
  }
  /** Mélange de deux poses de l'émerillon (centre sur une courbe passant près de w, rotation interpolée). Avec qm
   *  (orientation intermédiaire) : rotation en deux temps, de A à qm jusqu'à u = um, puis de qm à B. */
  function emerillonEntre(A, B, u, w, out, qm = null, um = 0.5) {
    _e.p0.copy(cEm).applyMatrix4(A); _e.p1.copy(cEm).applyMatrix4(B);
    A.decompose(_e.p, _e.q0, _e.s); B.decompose(_e.p, _e.q1, _e.s);
    const v = 1 - u;
    _e.p.copy(_e.p0).multiplyScalar(v * v).addScaledVector(w, 2 * u * v).addScaledVector(_e.p1, u * u);
    if (!qm) _e.q.slerpQuaternions(_e.q0, _e.q1, u);
    else if (u < um) _e.q.slerpQuaternions(_e.q0, qm, lisse(u / um));
    else _e.q.slerpQuaternions(qm, _e.q1, lisse((u - um) / (1 - um)));
    out.compose(_e.p, _e.q, _e.s.set(1, 1, 1));
    return out.multiply(_e.t.makeTranslation(-cEm.x, -cEm.y, -cEm.z));
  }
  // Swivel portée à la main droite (SW) : centre à H_PORT au-dessus du sol, à COTE_PORT à droite et AV_PORT devant le
  // milieu des pieds (valeurs d'aspect : main au bout du bras pendant, à côté de la cuisse), bout vissé devant lui.
  // Orientation : celle du dévissage couchée à l'horizontale (bout vissé à sa gauche), tournée vers son cap.
  const H_SWP = 0.92, DH_SWP = 0.02, COTE_SWP = 0.26, AV_SWP = 0.08; // (DH_SWP : au-dessus de son bassin)
  const _tSw = { p: new THREE.Vector3(), cap: 0, d: 0, kv: 0, b: null }, _sw = { mi: new THREE.Matrix4(), q: new THREE.Quaternion(), w: new THREE.Vector3(), c: new THREE.Vector3(), f: new THREE.Vector3(), y: new THREE.Vector3(0, 1, 0) };
  function swivelPortee(J, t, out) {
    _tSw.b ||= enc.etat();
    trajetAide(t, _tSw);
    const cap = _tSw.cap, f = _sw.f.set(Math.sin(cap), 0, Math.cos(cap));
    _sw.c.copy(_tSw.p).addScaledVector(f, AV_SWP).add(_e.w.set(-f.z, 0, f.x).multiplyScalar(COTE_SWP));
    // (hauteur : celle de son bassin à l'image d'avant ; quand il descend de la plateforme, la swivel descend avec lui, le bras
    // garde son pli ; image isolée, reprise d'étape : sol des pas qui viennent)
    if (t >= basA.t && t - basA.t < 0.15) _sw.c.y = basA.y + DH_SWP;
    else {
      let sol = 0;
      for (let k = 0; k < 4; k++) { const q = trajetAide(t + 0.5 + 0.25 * k, _tSw).p; sol += solAide(q.x, q.z) / 4; }
      _sw.c.y = sol + H_SWP;
    }
    // orientation de référence : celle du dévissage (monde), couchée à l'horizontale, puis tournée autour de la
    // verticale pour que le bout vissé soit devant lui
    _e.m.copy(machine.matrix).multiply(emerillonAxe(J, -0.04, _e.a)).decompose(_e.p, _e.q, _e.s);
    _e.ax.set(1, 0, 0).applyQuaternion(_e.q);
    _e.h.set(_e.ax.x, 0, _e.ax.z).normalize();
    _e.q1.setFromUnitVectors(_e.ax, _e.h).multiply(_e.q);
    _e.q0.setFromAxisAngle(_sw.y, cap - Math.atan2(_e.h.x, _e.h.z)).multiply(_e.q1);
    out.compose(_sw.c, _e.q0, _e.s.set(1, 1, 1)).multiply(_e.t.makeTranslation(-cEm.x, -cEm.y, -cEm.z)); // (centre en _sw.c)
    return out.premultiply(_sw.mi.copy(machine.matrix).invert()); // monde → repère de la machine
  }
  const _mSa = new THREE.Matrix4(), _mSb = new THREE.Matrix4();
  /** Pose de la swivel à l'instant t de l'étape 5 (tE : temps de l'ajout de tige, tA), repère de la machine : dévissée,
   *  portée au support, vissée sur la rod neuve (SW) ; ensuite vissée sur la rod neuve, où qu'elle soit (poseNeuve),
   *  puis (rod dans le train) celle du squelette. */
  function swivelEtape(J, t, tE, out) {
    const u = t - PO.em, T = SW.t;
    if (t < PO.s1) {
      if (u < T.devisse) return emerillonAxe(J, -0.04 * quarts(u - T.dev, COUPS_DEV).fait / nbQuarts(COUPS_DEV), out); // dévissée
      if (u < T.descend) { // sortie du filet (vers l'arrière de l'axe), puis descendue à sa main droite
        emerillonAxe(J, -0.04, _mSa); swivelPortee(J, t, _mSb);
        _sw.w.copy(cEm).applyMatrix4(_mSa).addScaledVector(_e.ax.set(-1, 0, 0).transformDirection(J.get('Mat')), 0.15);
        // la courbe passe du côté de l'aide-foreur et un peu plus haut : la swivel s'écarte du mât (montants, hoses
        // de la tête) avant de descendre à sa main (repère de la machine ; valeurs d'aspect)
        _sw.w.z -= 0.40; _sw.w.y += 0.15; _sw.w.x -= 0.10; // (x : vers sa droite, loin de son coude)
        return emerillonEntre(_mSa, _mSb, lisse((u - T.devisse) / (T.descend - T.devisse)), _sw.w, out);
      }
      if (u < T.face) return swivelPortee(J, t, out); // à la main droite
      if (u < T.presente) { // reprise à deux mains et présentée au bout femelle de la rod neuve
        swivelPortee(J, t, _mSa); swivelSurRod(F_SUPPORT, 0.04, _mSb);
        _sw.w.copy(cEm).applyMatrix4(_mSa).add(_e.p.copy(cEm).applyMatrix4(_mSb)).multiplyScalar(0.5);
        _sw.w.y += 0.04; // (repère de la machine : y vers le haut)
        // elle passe devant lui (vers le support, −z) et tourne en deux temps : d'abord debout, l'entrée de la hose
        // vers le bas (la hose pend le long de sa jambe droite), puis, une fois devant lui, couchée vers le bout de la
        // rod ; la hose ne passe plus derrière sa hanche ni dans son ventre (valeurs d'aspect)
        _sw.w.z -= 0.15;
        _mSa.decompose(_e.p, _e.q0, _e.s);
        _e.ax.copy(NE).applyQuaternion(_e.q0); // entrée de la hose (repère de la machine)
        // entrée tournée vers le bas, un peu vers sa droite et vers l'avant : la hose pend hors de sa cuisse droite
        // (face au support, cap CAP_S ; valeurs d'aspect)
        _e.h.set(0, -1, 0).addScaledVector(_e.w.set(-Math.cos(CAP_S), 0, Math.sin(CAP_S)), 0.2).addScaledVector(_e.p.set(Math.sin(CAP_S), 0, Math.cos(CAP_S)), 0.3).normalize();
        _sw.q.setFromUnitVectors(_e.ax, _e.h).multiply(_e.q0);
        return emerillonEntre(_mSa, _mSb, lisse((u - T.face) / (T.presente - T.face)), _sw.w, out, _sw.q, 0.4);
      }
      return swivelSurRod(F_SUPPORT, 0.04 * (1 - quarts(u - T.vis, COUPS_VIS).fait / nbQuarts(COUPS_VIS)), out); // vissée
    }
    const mN = poseNeuve(J.get('Mat'));
    return mN ? swivelSurRod(mN, 0, out) : out.copy(J.get('Emerillon'));
  }

  // ---- Rod swivel portée, posée sur le diabolo et enfilée (fin de l'étape 5 : voir RS, trajetRod, cibles)
  // Repère monde (la foreuse n'est que déplacée de POSE). Axe des tiges : AX0 = bout arrière du train (tige 0, tête
  // avancée), AXD vers le collet ; axeK(k) : point de l'axe à k m (négatif vers l'arrière). Diabolo du guide de tiges
  // (MECA.roller) : point de l'axe R_AX, au-dessus du rouleau.
  const MACH_I = new THREE.Matrix4().makeTranslation(-POSE.x, -POSE.y, -POSE.z);
  const MAT0 = J0.get('Mat');
  const AX0 = new THREE.Vector3(ROD.x0, ROD.y, 0).applyMatrix4(MAT0).add(POSE);
  const AXD = new THREE.Vector3(1, 0, 0).transformDirection(MAT0);
  const axeK = (k, out) => out.copy(AX0).addScaledVector(AXD, k);
  const K_ROULEAU = MECA.roller[0] - ROD.x0;
  const R_AX = axeK(K_ROULEAU, new THREE.Vector3());
  const HAUT_M = new THREE.Vector3(0, 1, 0).transformDirection(MAT0), COTE_Z = new THREE.Vector3(0, 0, 1);
  const K_ALIGNE = -0.42; // bout mâle aligné derrière la tête (son arrière est à 0,36 m), avant d'entrer
  const SC_ALIGNE = ROD_L + K_ROULEAU - K_ALIGNE; // longueur de rod derrière le diabolo, alignée
  const JEU_MAIN = 0.035, JEU_SERRE = 0.009; // filets à visser à la main (environ 2 tours), puis au serrage (valeurs non validées)
  const S_POSE = 0.15; // rod posée sur le diabolo : longueur derrière le diabolo (bout swivel)
  const P_POSE = (35 * Math.PI) / 180, L_POSE = (20 * Math.PI) / 180; // pente et lacet de la rod posée sur le diabolo
  // Remontée sur le diabolo : la main gauche (la plus basse) pousse la rod vers le haut, la rod glisse dans le gant de la
  // droite (la plus haute) ; puis la droite serre et la pousse un peu à son tour pendant que la gauche redescend (POUSSES).
  // Mains repérées par leur distance au diabolo le long de la rod (U_D : droite ; U_G : gauche).
  // Au dernier coup, la rod tourne autour du diabolo et s'aligne derrière la tête.
  const N_POUSSE = POUSSES.length, U_G = [2.25, 2.2, 2.2], U_D = [[PRISE_L[1] - S_POSE, 1.38], [1.62, 1.38], [1.38, 1.16]]; // par poussée : gauche au départ ; droite au départ, à la fin (valeurs d'aspect)
  const U_D_AXE = U_D[N_POUSSE - 1][1]; // (au dernier coup, la droite remonte vers le bout swivel : rod alignée, entrée et vissée les mains près de la tête)
  const uMainD = (c) => mix(mix(U_D[c.j][0], U_D[c.j][1], c.kp), U_D[Math.min(c.j + 1, N_POUSSE - 1)][0], c.kd);
  const D_POUSSE = POUSSES.map((q, j) => (j < N_POUSSE - 1 ? q[3] : SC_ALIGNE - S_POSE - POUSSES.reduce((s, a) => s + a[3], 0))); // chemin de la rod
  const SC_POUSSE = POUSSES.map((_, j) => S_POSE + POUSSES.slice(0, j).reduce((s, q) => s + q[3], 0)); // longueur derrière le diabolo au début de chaque coup
  const U_G_FIN = ROD_L - SC_ALIGNE - 0.13; // gauche à la fin : à 0,13 m du bout mâle
  const PRISE_AXE = [SC_ALIGNE + U_G_FIN, SC_ALIGNE + U_D_AXE]; // prises sur la rod alignée (gauche, droite)
  const K_GANT = -0.45; // la main gauche ne va pas plus près de la tête : la rod glisse dans le gant
  const K_VIS = [-0.45, -0.56], K_VIS0 = [K_GANT, K_VIS[1]]; // mains (axe) pour visser à la main (près de la tête : poignets sous ses yeux ; valeurs d'aspect)
  // Bout mâle entré dans la tête en N_ENTRE petits coups : la droite pousse la rod jusque derrière la gauche (K_VIS),
  // revient de L_ENTRE le long de la rod et recommence (elle ne traverse pas la gauche). rod : chemin fait par la rod (m) ;
  // k : main droite le long de l'axe ; kp : sa poussée, kr : son retour (valeurs non validées). Le train attend levé de LEVEE
  // (fin de passe) : la rod entre d'autant moins loin.
  const N_ENTRE = ENTRES.length, D_ENTRE = -K_ALIGNE - LEVEE - JEU_MAIN, K_D0 = K_ALIGNE - ROD_L + PRISE_AXE[1];
  const L_ENTRE1 = K_VIS[1] - K_D0, L_ENTRE = (D_ENTRE - L_ENTRE1) / (N_ENTRE - 1);
  const _ce = { rod: 0, k: 0, kp: 0, kr: 0, w: 1 };
  function coupEntre(t) {
    let x = Math.max(0, t - RS.axe), j = 0;
    while (j < N_ENTRE - 1 && x >= ENTRES[j][0] + ENTRES[j][1]) { x -= ENTRES[j][0] + ENTRES[j][1]; j++; }
    const kp = lisse(x / ENTRES[j][0]);
    _ce.kp = kp; _ce.kr = j < N_ENTRE - 1 ? lisse((x - ENTRES[j][0]) / ENTRES[j][1]) : 0; _ce.w = ENTRES[j][2];
    _ce.rod = j ? L_ENTRE1 + L_ENTRE * (j - 1 + kp) : L_ENTRE1 * kp;
    _ce.k = K_VIS[1] - (j ? L_ENTRE : L_ENTRE1) * (1 - kp) - L_ENTRE * _ce.kr;
    return _ce;
  }
  const TOURS_SERRE = 1; // tours de serrage par la rotation (valeur non validée)
  /** Rotation de la broche (rad) depuis le début du serrage, à l'instant T de la chronologie de l'ajout (tA). */
  const rotSerrage = (T) => 2 * Math.PI * TOURS_SERRE * lisse((T - AJ.v0) / (AJ.v1 - AJ.v0));
  const dirRod = (p, y, out) => out.set(Math.cos(p) * Math.cos(y), -Math.sin(p), -Math.cos(p) * Math.sin(y)); // pente p, lacet y
  const _qx = new THREE.Vector3(), _qy = new THREE.Vector3(), _qz = new THREE.Vector3(), _qm = new THREE.Matrix4();
  /** Orientation d'une rod d'axe d (du bout arrière vers le bout mâle), sans roulis (comme le mât). */
  function qRod(d, q) {
    _qx.copy(d).normalize();
    _qy.set(0, 1, 0).addScaledVector(_qx, -_qx.y).normalize();
    _qz.crossVectors(_qx, _qy);
    return q.setFromRotationMatrix(_qm.makeBasis(_qx, _qy, _qz));
  }
  // rod sur le support : bout arrière, axe, orientation (F_SUPPORT, monde)
  const A_SUP = new THREE.Vector3(), Q_SUP = new THREE.Quaternion();
  F_SUPPORT.clone().premultiply(new THREE.Matrix4().makeTranslation(POSE.x, POSE.y, POSE.z)).decompose(A_SUP, Q_SUP, new THREE.Vector3());
  const D_SUP = new THREE.Vector3(1, 0, 0).applyQuaternion(Q_SUP);
  const H_PORT = 0.97; // hauteur des mains au-dessus du sol pendant le port (valeur d'aspect)
  // rod swivel portée (R3, 7e vague) : mains dessous, contre la ceinture, avant-bras presque à plat (valeurs non validées)
  const H_PORT_R = 1.09, AV_PORT_R = 0.28, INC_ROD = 0.4;
  const TH_BAS = -1.5; // mains tournées en prenant la rod au support, doigts devant (rad, valeur d'aspect) : dos pas plus penché
  // Relevage (RS.porte → RS.pose), par étapes, comme une échelle qu'on dresse : le bout mâle descend et se cale sur la
  // plateforme (M_CALE ; → cale) ; elle continue de se dresser autour de ce bout, sans arrêt, une main glissant pendant que l'autre pousse
  // (D_DRESSE ; → dresse), devant la jambe du mât et le flanc de la
  // poutre ; il lève ensuite le bout mâle, et le bout swivel passe au-dessus du guide de tiges et se pose sur le diabolo par le
  // dessus (→ pose). Bouts de la rod à moins de 0,8 m/s. Chemin vérifié contre la foreuse et le décor (lancers de rayons, essai
  // choc de la rod). Valeurs non validées.
  const D_POSE = dirRod(P_POSE, L_POSE, new THREE.Vector3());
  const M_CALE = new THREE.Vector3(1.22, solAide(1.22, 0.3) + 0.025, 0.47);
  const H_PLAT = new THREE.Vector3(P_PLAT.x, solAide(P_PLAT.x, P_PLAT.z) + H_PORT_R, P_PLAT.z + AV_PORT_R); // milieu des mains à la fin du port
  const RAD = Math.PI / 180, S_CALE = (PRISE_R[0] + PRISE_R[1]) / 2;
  const H_CALE = M_CALE.clone().addScaledVector(dirRod(PENTE_CALE * RAD, 0, new THREE.Vector3()), S_CALE - ROD_L); // … bout mâle calé
  const A_DRESSE = M_CALE.clone().addScaledVector(dirRod(PENTE_DRESSE * RAD, LACET_DRESSE * RAD, new THREE.Vector3()), -ROD_L); // bout swivel, rod dressée
  const A_POSE = R_AX.clone().addScaledVector(D_POSE, -S_POSE), M_POSE = A_POSE.clone().addScaledVector(D_POSE, ROD_L);
  const A_PASSE = A_POSE.clone().add(new THREE.Vector3(0.07, 0.2, -0.03)); // … il passe au-dessus du guide
  const M_PASSE = M_CALE.clone().lerp(M_POSE, 0.5).add(new THREE.Vector3(0.05, 0.06, 0.02));
  const bezier = (a, b, c, u, out) => out.copy(a).multiplyScalar((1 - u) ** 2).addScaledVector(b, 2 * u * (1 - u)).addScaledVector(c, u * u);
  /** Rod swivel pendant le relevage : bout arrière (A) et axe (d). */
  function releveRod(T, A, d) {
    if (T < RS.dresse) { // dressée d'un seul mouvement ; le bout mâle descend en même temps et se cale en douceur
      const p = PENTE_DRESSE * marche(T, RS.porte, RS.dresse, R_DRESSE);
      dirRod(p * RAD, LACET_DRESSE * RAD * lisse((p - PENTE_CALE) / (PENTE_DRESSE - PENTE_CALE)), d);
      A.lerpVectors(H_PLAT, H_CALE, lisse((T - RS.porte) / (RS.cale - RS.porte))).addScaledVector(d, ROD_L - S_CALE); // (bout mâle, d'après ses mains)
      return A.lerp(M_CALE, lisse((T - RS.cale + 0.9) / 0.9)).addScaledVector(d, -ROD_L);
    }
    const u = marche(T, RS.dresse, RS.pose, 0.8); // bout mâle levé, bout swivel posé
    bezier(A_DRESSE, A_PASSE, A_POSE, u, A); d.copy(bezier(M_CALE, M_PASSE, M_POSE, u, _rd)).sub(A).normalize();
    return A;
  }
  /** Remontée sur le diabolo à l'instant t : coup j (0 → N_POUSSE), avancement de la poussée kp, puis du retour kr (kg, kd : de la main
   *  gauche, puis de la droite) ; souffle ; arme : le corps se met en place pour la poussée suivante ; sc : longueur de rod derrière le diabolo. */
  const _cp = { j: 0, kp: 0, kr: 0, kg: 0, kd: 0, arme: 0, souffle: 0, sc: 0, fini: false };
  function coupPoussee(t) {
    let x = Math.max(0, t - RS.pose - 0.2), j = 0;
    const q = POUSSES, dur = (a) => a[0] + a[1] + a[2], c = _cp; c.fini = x >= T_POUSSE;
    while (j < N_POUSSE - 1 && x >= dur(q[j])) { x -= dur(q[j]); j++; }
    const [a, b, s] = q[j], y = x - a, der = j === N_POUSSE - 1;
    c.j = j; c.kp = lisse(x / a); c.kr = der ? 0 : lisse(y / b); // (la gauche redescend la première, puis la droite)
    c.kg = der ? 0 : lisse(y / (0.62 * b)); c.kd = der ? 0 : lisse((y - 0.42 * b) / (0.58 * b));
    c.arme = der ? 0 : lisse((y - s) / b); c.souffle = !der && s ? Math.min(lisse(y / 0.3), 1 - lisse((y - b - s + 0.25) / 0.3)) : 0;
    c.sc = SC_POUSSE[j] + D_POUSSE[j] * c.kp;
    return c;
  }
  /** Distance au diabolo (le long de la rod) de la main gauche, pendant la remontée : elle garde la rod pendant sa poussée. */
  function uMainG(c) {
    const bas = (j) => Math.min(U_G[j], ROD_L - SC_POUSSE[j] - 0.13); // au départ du coup j : pas trop près du bout mâle
    return mix(bas(c.j) - D_POUSSE[c.j] * c.kp, bas(Math.min(c.j + 1, N_POUSSE - 1)), c.kg);
  }
  const rodE = { vu: true, support: true, k: null, A: new THREE.Vector3(), d: new THREE.Vector3(), q: new THREE.Quaternion() };
  const _rp = new THREE.Vector3(), _ra = new THREE.Vector3(), _rd = new THREE.Vector3(), _rq2 = new THREE.Quaternion();
  /** Rod swivel à l'instant T de l'étape 5 (st : vu, support, k = bout arrière le long de l'axe quand elle est dans l'axe,
   *  A = bout arrière et d = axe, monde ; q = orientation). */
  function etatRod(T, st) {
    st.vu = true; st.support = false; st.k = null;
    const fin = (k) => { st.k = k; axeK(k, st.A); st.d.copy(AXD); qRod(AXD, st.q); return st; };
    if (e.etape !== 4 || T < RS.l0) { st.support = true; st.A.copy(A_SUP); st.d.copy(D_SUP); st.q.copy(Q_SUP); return st; }
    if (T < RS.leve) { // soulevée du support : remise à plat devant lui, à hauteur des hanches (d'abord vers le haut)
      const u = (T - RS.l0) / (RS.leve - RS.l0), kl = marche(T, RS.l0, RS.leve, 0.5); // (le bout mâle monte de 0,9 m : vitesse presque constante, environ 0,8 m/s)
      st.q.slerpQuaternions(Q_SUP, _rq2.identity(), kl);
      st.d.set(1, 0, 0).applyQuaternion(st.q);
      _rp.copy(A_SUP).addScaledVector(D_SUP, S_PIV_P); // milieu des mains sur le support
      _ra.set(P_PRISE.x, SOL_PL + H_PORT_R, P_PRISE.z + AV_PORT_R);
      _rp.set(mix(_rp.x, _ra.x, lisse((u - 0.3) / 0.7)), mix(_rp.y, _ra.y, kl), mix(_rp.z, _ra.z, lisse((u - 0.3) / 0.7)));
      st.A.copy(_rp).addScaledVector(st.d, -S_PIV_P);
      return st;
    }
    if (T < RS.porte) { // portée devant lui, à plat, parallèle au mât
      placePort(T - RS.leve, _rp); // (à la hanche : elle ne monte que quand son bassin monte, MONTE_R)
      _rp.set(_rp.x, mix(SOL_PL, PLATEFORME.y, _porte.haut) + H_PORT_R, _rp.z + AV_PORT_R);
      st.d.set(1, 0, 0); st.q.identity();
      st.A.copy(_rp).addScaledVector(st.d, -(priseR(0, T) + priseR(1, T)) / 2); // la rod glisse dans ses mains quand il les déplace
      return st;
    }
    if (T < RS.pose) { releveRod(T, st.A, st.d); qRod(st.d, st.q); return st; } // relevage : bout mâle calé, rod dressée, bout swivel posé sur le diabolo
    if (T < RS.axe) { // remontée sur le diabolo (la rod glisse dans le guide), puis alignée derrière la tête
      const c = coupPoussee(T);
      if (c.fini) return fin(K_ROULEAU - SC_ALIGNE);
      const u = c.j === N_POUSSE - 1 ? c.kp : 0; // elle tourne autour du diabolo pendant le dernier coup
      dirRod(mix(P_POSE, Math.PI / 6, u), mix(L_POSE, 0, u), st.d);
      qRod(st.d, st.q);
      st.A.copy(R_AX).addScaledVector(st.d, -c.sc);
      return st;
    }
    const kA = K_ROULEAU - SC_ALIGNE; // bout arrière, alignée
    const kF = -ROD_L - e.leve; // bout arrière, vissée sur le train (levé à la fin de passe)
    if (T < RS.entre) return fin(kA + (kF - JEU_MAIN - kA) * (coupEntre(T).rod / D_ENTRE)); // le bout mâle entre
    const kM = rouleRod(T), Ta = tA(T); // vissée à la main, puis serrée
    if (Ta >= AJ.train) { st.vu = false; return fin(kF); }
    return fin(kF - JEU_MAIN + (JEU_MAIN - JEU_SERRE) * kM + JEU_SERRE * lisse((Ta - AJ.v0) / (AJ.v1 - AJ.v0)));
  }
  /** Angle de la rod swivel autour de son axe : vissée à la main (quelques tours), puis par la broche ; au bout, le même
   *  que la broche (le train garde cet angle, puis tourne avec elle à l'étape suivante). */
  function angleRod(T) {
    if (e.etape !== 4 || T < RS.entre) return 0;
    const rS = rotSerrage(tA(T));
    return tourMain(e.rotation - rS) * rouleRod(T) + rS;
  }
  /** Tour complet le plus près de a. */
  const tourPres = (a) => 2 * Math.PI * Math.round(a / (2 * Math.PI));
  /** Angle vissé à la main : environ 2 tours, calé sur la broche (r0 : son angle avant le serrage). */
  const tourMain = (r0) => r0 + tourPres(3.6 * Math.PI - r0);
  /** Avancement du vissage à la main (0 → 1), coup après coup, une main puis l'autre (ROULES). */
  const rouleRod = (T) => (T < RS.entre + T0_ROULE ? 0 : coupRoule(T - RS.entre - T0_ROULE).fait);
  /** Bout vissé de la swivel : angle de plus autour de son axe (rad), hors de l'axe des tiges. Il tourne avec la main qui le
   *  dévisse de la tige forée, qui le visse sur la rod neuve, puis avec la rod qu'il visse à la main (le corps de la
   *  swivel, d'où part la hose, ne tourne pas) ; ramené à un nombre entier de tours à la fin. */
  function angleSwivel(T) {
    const u = T - PO.em, a = QUART * (quarts(u - SW.t.vis, COUPS_VIS).fait - quarts(u - SW.t.dev, COUPS_DEV).fait);
    if (T < RS.entre) return a;
    return mix(a, tourPres(a + tourMain(e.rotation - rotSerrage(tA(T)))), rouleRod(T));
  }
  const rodPt = (s, out) => out.copy(rodE.A).addScaledVector(rodE.d, s); // point de la rod à s du bout arrière (monde)

  // ---- Rod suivante (fin de l'étape 5 : voir P_RK, RK, trajetRack, cibles) : debout devant le premier rang du rack à
  // rod (tiges NQ de la visite, inclinées de 12° vers la paroi, bout mâle en bas), dans le creux entre deux tiges, bout
  // mâle au plancher ; prise, tirée à la verticale, basculée vers le support, levée à plat, portée et couchée sur le
  // support (pose F_SUPPORT). Elle y reste jusqu'à la fin de l'étape, où la rod neuve de l'étape suivante (la même, à la
  // même place) prend le relais ; le rack en a une de moins (poserRack). Repère monde.
  // axe de la rod (vers le haut) : un peu moins penchée que les tiges du rack (0,978 ; −0,208), elle s'appuie sur le
  // haut de la barre bleue qui passe devant le premier rang (y 1,79 à 2,04, devant en z −1,62)
  const U_RK = new THREE.Vector3(-0.006, 1, -0.152).normalize();
  const B_RK = new THREE.Vector3(0.885, 0.237, -1.311); // bout mâle au rack (entre les tiges du premier rang en x 0,85 et 0,92)
  const D_RK = U_RK.clone().negate(); // du bout femelle (en haut) vers le bout mâle
  /** Bout mâle (_rkM) et bout femelle (_rkF) de la rod de rang n au rack. */
  const _rkM = new THREE.Vector3(), _rkF = new THREE.Vector3();
  const auRack = (n) => { _rkM.copy(B_RK).addScaledVector(PAS_RK, n); return _rkF.copy(_rkM).addScaledVector(U_RK, ROD_L); };
  const B_V = new THREE.Vector3(B_RK.x, B_RK.y, -1.1); // bout mâle tiré vers lui (devant la patte du rack), rod verticale
  const EQUILIBRE = 0.4; // s, genoux pliés, les deux mains serrées, avant de lever (valeur non validée)
  const RECUL_RK = 0.13; // tirée puis basculée, la rod garde le haut penché de 7° vers la paroi, à l'opposé de son visage (valeur non validée)
  const D_V = new THREE.Vector3(0, -1, RECUL_RK).normalize(); // presque debout, bout mâle au plancher
  const P_BASC_RK = (40 * Math.PI) / 180; // pente de la rod à la fin de la bascule (bout mâle au plancher)
  const PRISE_RK = [[ROD_L - 1.38, ROD_L - 1.03], [1.2, 1.85], [0.65, 1.15]]; // prises (gauche, droite ; s du bout femelle) : au rack, portée, à la pose
  const S_MRK = (PRISE_RK[1][0] + PRISE_RK[1][1]) / 2; // milieu des mains pendant le port (près du centre de gravité)
  const Y_SUP = Math.atan2(-D_SUP.z, D_SUP.x); // lacet de la rod couchée sur le support
  const D_H = dirRod(0, Y_SUP, new THREE.Vector3()); // rod portée à plat, dans le sens du support
  const H_BASC = B_V.clone().addScaledVector(dirRod(P_BASC_RK, 0, new THREE.Vector3()), -(ROD_L - S_MRK)); // milieu des mains, fin de bascule
  const H_LEVE = new THREE.Vector3(H_BASC.x, SOL_PL + H_PORT, H_BASC.z); // … levée à plat, à hauteur des hanches
  const A_LEVE = H_LEVE.clone().addScaledVector(D_H, -S_MRK);
  const A_PORTE = new THREE.Vector3(A_SUP.x, A_LEVE.y, A_SUP.z); // bout femelle au-dessus du support
  const M_PORTE = A_PORTE.clone().addScaledVector(D_H, ROD_L);
  const D_F = M_PORTE.clone().sub(A_SUP).normalize(); // bout femelle posé, bout mâle encore levé
  const X1 = new THREE.Vector3(1, 0, 0);
  const rkE = { lieu: 'rack', A: new THREE.Vector3(), d: new THREE.Vector3(), q: new THREE.Quaternion() };
  const _rkA = new THREE.Vector3(), _rkB = new THREE.Vector3(), _rkD = new THREE.Vector3();
  /** Rod suivante à l'instant T de l'étape (st.lieu : rack, main ou support ; A bout femelle, d axe, q orientation). */
  function etatRack(T, st, n = rangRack()) {
    const poseR = (A, d) => { st.A.copy(A); st.d.copy(d).normalize(); st.q.setFromUnitVectors(X1, st.d); return st; };
    if (e.etape !== 4 || T < RK.prise) { st.lieu = 'rack'; return poseR(auRack(n), D_RK); }
    if (T >= RK.posem) { st.lieu = 'support'; st.A.copy(A_SUP); st.d.copy(D_SUP); st.q.copy(Q_SUP); return st; }
    st.lieu = 'main';
    if (T < RK.tire) { // tirée vers lui, presque debout : le bout mâle glisse sur le plancher
      const u = (T - RK.prise) / (RK.tire - RK.prise);
      _rkD.copy(D_RK).lerp(D_V, lisse(u / 0.9)).normalize();
      auRack(n);
      _rkB.lerpVectors(_rkM, _rkF.set(_rkM.x, B_V.y, B_V.z), lisse((u - 0.2) / 0.8));
      return poseR(_rkA.copy(_rkB).addScaledVector(_rkD, -ROD_L), _rkD);
    }
    if (T < RK.bascule) { // basculée vers le support, le bout mâle au plancher : il y glisse jusque devant la première place
      const k = marche(T, RK.tire, RK.bascule, 0.8); // (retenue des deux mains : vitesse presque constante)
      dirRod(mix(Math.PI / 2, P_BASC_RK, k), 0, _rkD);
      _rkD.z += RECUL_RK * (1 - lisse((k - 0.5) / 0.5)); _rkD.normalize(); // (le haut reste un peu vers la paroi)
      _rkA.copy(B_V).x += PAS_RK.x * n * (1 - k);
      return poseR(_rkA.addScaledVector(_rkD, -ROD_L), _rkD);
    }
    if (T < RK.leve) { // levée à plat autour de ses mains : l'équilibre trouvé, le bout mâle quitte le plancher
      const k = marche(T, RK.bascule + EQUILIBRE, RK.leve, 0.5);
      dirRod(mix(P_BASC_RK, 0, k), mix(0, Y_SUP, k), _rkD);
      _rkB.lerpVectors(H_BASC, H_LEVE, k);
      return poseR(_rkA.copy(_rkB).addScaledVector(_rkD, -S_MRK), _rkD);
    }
    if (T < RK.porte) return poseR(_rkA.lerpVectors(A_LEVE, A_PORTE, marche(T, RK.leve, RK.porte, 0.6)), D_H); // portée à plat
    if (T < RK.posef) { // bout femelle posé sur le support
      _rkA.lerpVectors(A_PORTE, A_SUP, lisse((T - RK.porte) / (RK.posef - RK.porte)));
      return poseR(_rkA, _rkD.subVectors(M_PORTE, _rkA));
    }
    if (T < RK.glisse) return poseR(A_SUP, D_F);
    // bout mâle descendu au plancher (la rod tourne autour du bout femelle, sur le support)
    return poseR(A_SUP, _rkD.copy(D_F).lerp(D_SUP, marche(T, RK.glisse + 0.2, RK.posem, 0.45)));
  }
  /** Rods du rack (repère de la foreuse) : celles qui restent, chacune à sa place. À l'étape 5, la suivante passe du rack
   *  aux mains de l'aide-foreur, puis au support, où la rod neuve de l'étape d'après prend le relais. */
  const _mRk = new THREE.Matrix4(), _qR = new THREE.Quaternion().setFromUnitVectors(X1, D_RK);
  let rackPose = -1;
  function poserRack(T) {
    const mobile = e.etape === 4, n = mobile ? rangRack() : Math.min(N_RACK, e.tiges - TIGES0);
    if (mobile) etatRack(T, rkE, n);
    if (!mobile && n === rackPose) return;
    rackPose = mobile ? -1 : n;
    rodsRack.count = N_RACK - n; // (rangées à l'envers : les rods parties sont les dernières de la liste)
    for (let i = n; i < N_RACK; i++) {
      if (mobile && i === n && rkE.lieu === 'support') _mRk.copy(F_SUPPORT);
      else if (mobile && i === n) _mRk.compose(rkE.A, rkE.q, _un).premultiply(MACH_I);
      else _mRk.compose(auRack(i), _qR, _un).premultiply(MACH_I);
      rodsRack.setMatrixAt(N_RACK - 1 - i, _mRk);
    }
    rodsRack.instanceMatrix.needsUpdate = true;
  }
  const rkPt = (s, out) => out.copy(rkE.A).addScaledVector(rkE.d, s); // point de la rod suivante à s du bout femelle
  // Glissements des mains le long de la rod suivante : [main, début, fin (part de la phase), phase, prise d'arrivée (s du
  // bout femelle)]. Prise à hauteur de poitrine et de coude, elle ne glisse pas pendant qu'il la tire ; pendant la
  // bascule, elles remontent la rod main après main (la gauche, la droite, la gauche) jusqu'aux prises de port, de
  // part et d'autre du centre de gravité, à 45 cm ou plus l'une de l'autre : aucune ne reste loin en bas, il ne se penche pas ; bout femelle
  // posé, il marche de côté et ses deux mains, desserrées, glissent sous la rod vers le support sans la quitter (la droite
  // reste devant lui, au rythme de ses pas), avant de poser le bout mâle.
  const GLISSE_RK = [[0, 0.30, 0.46, 'bascule', ROD_L - 1.58], [1, 0.51, 0.67, 'bascule', PRISE_RK[1][1]], [0, 0.71, 0.88, 'bascule', PRISE_RK[1][0]],
    [0, 0.18, 0.8, 'glisse', PRISE_RK[2][0]], [1, -0.06, 0.9, 'glisse', PRISE_RK[2][1]]];
  const PHASE_RK = { bascule: ['tire', 'bascule'], glisse: ['posef', 'glisse'] };
  const gRk = (t, [, a, b, ph]) => { const t0 = RK[PHASE_RK[ph][0]], d = RK[PHASE_RK[ph][1]] - t0; return (t - t0 - a * d) / ((b - a) * d); };
  /** Prise de la main i sur la rod suivante (s du bout femelle). */
  const priseRk = (i, t) => {
    let s = PRISE_RK[0][i];
    for (const g of GLISSE_RK) if (g[0] === i) s = mix(s, g[4], lisse(gRk(t, g)));
    return s;
  };
  /** Main desserrée pendant qu'elle glisse le long de la rod. */
  const desserreRk = (i, t) => {
    for (const g of GLISSE_RK) { if (g[0] !== i) continue; const k = gRk(t, g); if (k > 0 && k < 1) return 1 - 0.5 * Math.sin(Math.PI * k); }
    return 1;
  };
  const mNeuve = new THREE.Matrix4(); // pose de la rod neuve (repère de la foreuse, bout arrière, sans rotation)
  /** Pose de la rod neuve à cette image dans mNeuve (et rodE) ; renvoie mNeuve, ou null si elle n'est pas montrée
   *  (déjà vissée dans le train). mat : matrice du mât. */
  function poseNeuve(mat) {
    etatRod(e.t, rodE);
    if (!rodE.vu) return null;
    if (rodE.support) return mNeuve.copy(F_SUPPORT); // sur le support rouge
    if (rodE.k !== null) return mNeuve.copy(mat).multiply(_m.makeTranslation(ROD.x0 + rodE.k, ROD.y, 0));
    return mNeuve.compose(rodE.A, rodE.q, _un).premultiply(MACH_I);
  }
  const _un = new THREE.Vector3(1, 1, 1);
  const _mSw = new THREE.Matrix4(), _mEi = new THREE.Matrix4();

  /** Capsules du corps de l'aide-foreur pour la hose d'eau (obsCorps), d'après ses articulations (repère du parent,
   *  celui des boyaux). Rayons un peu plus gros que les membres (valeurs d'aspect) ; pied : du talon au bout de la botte,
   *  selon l'orientation de ce pied (allure), pointe levée ou talon levé compris. Rien tant que l'avatar n'est pas chargé. */
  function corpsBoyau() {
    const A = aide.articulations;
    obsCorps.actif = A.cou.y - A.bassin.y > 0.2;
    if (!obsCorps.actif) return;
    const c = capsCorps;
    c[0].a.copy(A.bassin); c[0].b.copy(A.cou); c[0].r = 0.14; // tronc (valeur d'aspect)
    for (let i = 0; i < 2; i++) {
      const k = 1 + 3 * i;
      c[k].a.copy(A.hanche[i]); c[k].b.copy(A.genou[i]); c[k].r = 0.09; // cuisse (valeur d'aspect)
      c[k + 1].a.copy(A.genou[i]); c[k + 1].b.copy(A.cheville[i]); c[k + 1].r = 0.07; // jambe (valeur d'aspect)
      const cap = pasAide.capPieds ? pasAide.capPieds[i] : _ta.cap, rl = pasAide.roule ? pasAide.roule[i] : 0, cr = Math.cos(rl), sr = Math.sin(rl), P = A.cheville[i];
      const pied = (av, out) => out.set(P.x + Math.sin(cap) * (av * cr + 0.05 * sr), P.y - 0.05 * cr + av * sr, P.z + Math.cos(cap) * (av * cr + 0.05 * sr)); // (av m devant la cheville, 5 cm sous elle)
      pied(-0.02, c[k + 2].a); pied(0.16, c[k + 2].b); c[k + 2].r = 0.05; // pied, bout de la botte à 0,21 m (valeurs d'aspect ; plus gros, il coince la hose contre le sol et la fait sauter)
      c[7 + 2 * i].a.copy(A.epaule[i]); c[7 + 2 * i].b.copy(A.coude[i]); c[7 + 2 * i].r = 0.06; // bras (valeur d'aspect)
      // avant-bras, sans le poignet : la main qui tient la swivel du côté de la hose ne la plie pas au raccord
      c[8 + 2 * i].a.copy(A.coude[i]); c[8 + 2 * i].b.lerpVectors(A.coude[i], A.poignet[i], 0.7); c[8 + 2 * i].r = 0.05; // (valeurs d'aspect)
    }
    centreCorps.copy(A.bassin);
  }

  function poser(temps) {
    const rc = etatRecup(e.t); // récupération au câble : overshot, tube plein, tambour du treuil
    if (tPrec !== null && temps > tPrec) vTreuil = (rc.treuil - treuilPrec) / Math.min(0.1, temps - tPrec);
    // tambour remis d'un coup (changement d'étape, étape reprise au début) : pas de vitesse de câble, pas de son de treuil
    if (e.etape !== etapeTreuil || e.t < tTreuil) vTreuil = 0;
    etapeTreuil = e.etape; tTreuil = e.t;
    treuilPrec = rc.treuil;
    const tE = e.etape === 4 ? tA(e.t) : e.t; // chronologie de l'ajout de tige (émerillon)
    const J = pose(bones, { ...REST, basculeBas: BASCULE, relevage: RELEVAGE, avance: e.avance, rotation: e.rotation, tige: e.tige, emerillon: 1, treuil: rc.treuil });
    // Petite vibration de la tête et de la table pendant le forage (broche à 900 tr/min, couronne sur le roc).
    const a = (e.etape === 1 || e.etape === 3) ? 0.00035 * (e.rpm / TR_MIN) : 0;
    vibre.makeTranslation(a * Math.sin(temps * 97), a * Math.sin(temps * 131 + 1), a * Math.sin(temps * 113 + 2));
    // rod neuve : posée sur le support rouge, puis portée, posée sur le diabolo et enfilée (poseNeuve) ; mNeuve sans la
    // rotation du vissage (la swivel vissée suit mNeuve)
    const mat = J.get('Mat');
    const vuNeuve = poseNeuve(mat) !== null;
    const swHors = e.etape === 4 && tE > 1.5 && vuNeuve; // swivel hors de l'axe (swivelEtape)
    if (swHors) swivelEtape(J, e.t, tE, _mSw);
    for (const [k, g] of groupes) {
      const m = J.get(k);
      if (!m) continue;
      g.matrix.copy(m);
      if (k === 'Tete' || k === 'Broche' || k === 'Table' || k === 'PignonMoteur' || k === 'Emerillon' || k === 'Emerillon_Rotor') g.matrix.premultiply(vibre);
      if ((k === 'Emerillon' || k === 'Emerillon_Rotor') && swHors) {
        // la swivel quitte l'axe : sa pose remplace celle du squelette (le rotor garde sa place dans la swivel)
        g.matrix.copy(_mSw);
        if (k === 'Emerillon_Rotor') {
          g.matrix.multiply(_mEi.copy(J.get('Emerillon')).invert()).multiply(m);
          g.matrix.multiply(_mEi.makeTranslation(0, ROD.y, 0)).multiply(_mEi.makeRotationX(angleSwivel(e.t))).multiply(_mEi.makeTranslation(0, -ROD.y, 0));
        }
      }
      g.matrixWorldNeedsUpdate = true;
    }
    os.forEach((b) => { const m = J.get(b.name); if (m) b.matrix.copy(m); b.matrixWorldNeedsUpdate = true; });
    // Train de tiges : bout arrière à l'émerillon (repère du mât), le reste dans le roc.
    _p.set(ROD.x0 + e.tige, ROD.y, 0);
    train.matrix.copy(mat).multiply(_m.makeTranslation(_p.x, _p.y, _p.z)).multiply(new THREE.Matrix4().makeRotationX(e.angleTige));
    train.matrixAutoUpdate = false;
    train.matrixWorldNeedsUpdate = true;
    neuve.visible = vuNeuve;
    if (neuve.visible) {
      neuve.matrix.copy(mNeuve).multiply(_m.makeRotationX(angleRod(e.t)));
      neuve.matrixAutoUpdate = false;
      neuve.matrixWorldNeedsUpdate = true;
    }
    poserRack(e.t); // rods du rack, dont celle que l'aide-foreur couche sur le support à rod
    const dt = tPrec === null ? 0 : Math.min(0.1, Math.max(0, temps - tPrec));
    tPrec = temps;
    // ajout de tige : hose soulevée du diabolo avec la swivel qu'on enlève (il la sort du filet, puis la descend) ; elle
    // repasse dans le bracket une fois la rod swivel alignée derrière la tête (la swivel est alors derrière le guide)
    const enleve = e.etape !== 4 ? 0 : (e.t < PO.s1 ? lisse((e.t - PO.em - SW.t.devisse) / 1.0) : 1) * (1 - lisse((e.t - RS.axe) / 0.8));
    consoleV?.maj(dt, etatConsole(temps, dt));
    consoleV?.voyant('permissive', hydrauliquePermise(e.etape, e.t)); // PERMISSIVE TO OPERATE : comme le voyant de la porte
    poserRecup(mat, e.t, rc);
    poserAide(mat, temps, rc);
    corpsBoyau(); // (après l'aide-foreur : la hose contourne son corps de cette image)
    // swivel tenue à la main, puis posée sur la rod au support, où il repasse tout près : du dévissage jusqu'à ce
    // qu'il prenne la rod swivel (le col se reforme pendant qu'il se baisse, swivel immobile). La rod swivel portée
    // ensuite (RS) garde son col : la hose y pend loin de lui.
    const tenu = e.etape === 4 && e.t > PO.em + SW.t.devisse && e.t < RS.l0;
    majBoyaux(groupes.get('Tete')?.matrix || J.get('Tete'), _mE.copy(groupes.get('Emerillon')?.matrix || J.get('Emerillon')), mat, dt, enleve, tenu);
    porte?.poser(_ta.b.ouvre, _ta.b.verrou); // battant et verrou (aide-foreur qui sort ou entre), voyant
    poserForeur(temps, dt);
    if (window.__essaiSim) window.__stmDbg = { e, ROD, ROD_L, S, mat: mat.clone(), machine: machine.matrix.clone(), tete: bTete.clone().applyMatrix4(groupes.get('Tete').matrix).applyMatrix4(machine.matrix), em: new THREE.Vector3().copy(cEm).applyMatrix4(groupes.get('Emerillon').matrix).applyMatrix4(machine.matrix), aide: _ta.p.clone(), L: eauBoyau.L };
    flaque.scale.set(0.15 + e.flaque * 0.75, 0.1 + e.flaque * 0.55, 1);
    // elle s'étale sur le plancher, vers l'arrière : son bord reste au bord du plancher, sans flotter sur la rigole
    flaque.position.x = FRONT - 0.36 - flaque.scale.x * 0.8;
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
    { id: 'emerillon', nom: 'Swivel d\'eau', point: surCorps('Emerillon', bEm.getCenter(new THREE.Vector3()).setZ(bEm.min.z + 0.01)), etapes: [0, 4],
      texte: 'Au bout arrière de la broche : l\'eau de forage y entre et passe par la tige jusqu\'à la couronne diamantée. On la dévisse pour ajouter une tige.',
      source: 'Swivel d\'eau UM-106-10011-UG, livre de pièces p. 1.16' },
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
  // instants où le bout arrière du tube plein sort de la porte de la clôture (aller) et où le bout avant du tube vide y
  // arrive (retour) : centre du tube à une demi-longueur de la porte (lignes « en ce moment » du portage)
  const T_PORTE = [[RC.bas, RC.arr, ALLER], [RC.dep, RC.vide, RETOUR]].map(([T0, T1, ch]) => {
    const xc = PORTE_M.x - TUBE_L / 2, s0 = Math.sign(ch.getPointAt(0, _rc).x - xc);
    let a = T0, b = T1;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (Math.sign(ch.getPointAt(marche(m, T0, T1), _rc).x - xc) === s0) a = m; else b = m; }
    return Math.max(T0 + 1, Math.min(T1 - 1, a));
  });
  /** État du fond du trou pour la coupe (coupe.js) et le manomètre d'eau : passe = longueur forée depuis la dernière
   *  tige / tube intérieur de 10 pi ; pendant l'ajout de tige, retrait = avancement de la fin de passe et de la remontée. */
  function fondTrou() {
    return {
      fore: e.etape === 1 || e.etape === 3, rpm: e.rpm, eau: e.eau, profondeur: e.profondeur, tiges: e.tiges,
      passe: e.etape === 4 ? 1 : Math.max(0, Math.min(1, e.profondeur / ROD_L - (e.tiges - 1))),
      retrait: e.etape === 4 ? kCoupe(e.t) : null,
    };
  }
  let psiImpose = null, debitImpose = null; // pression d'eau (psi) et débit (0 à 1) imposés (Séquence de la coupe), voir eauImposee
  // Ligne « en ce moment » de l'étape 5 : [fin (s), texte] ; les sorties et entrées de l'aide-foreur ont leurs lignes
  // (TXT_PORTE, selon ce qu'il fait à la porte).
  const TB = vidage.table.P; // instants des gestes à la table, depuis RC.arr
  const PHASES = [
    [LEV[1] + 0.1, 'Fin de passe (end of run) : rotation arrêtée, la tête lève un peu les tiges (rods) : la carotte (core) casse au fond.'],
    [PO.e1, 'Eau coupée, serre-tiges fermé sur les tiges levées. L\'aide-foreur (helper) attend que tout soit arrêté avant d\'ouvrir la porte.'],
    [PO.em, null],
    [PO.em + SW.t.descend, 'Il dévisse la swivel du bout de la tige forée et la descend à la main ; la hose suit.'],
    [PO.em + SW.t.arrive, 'Il porte la swivel au rack à rod (support rouge), où la rod neuve est appuyée.'],
    [PO.em + SW.t.presente, 'Il présente la swivel au bout femelle de la rod neuve.'],
    [PO.s1, 'Il visse la swivel sur la rod neuve : c\'est la rod swivel.'],
    [RC.ov0, null],
    [RC.desc, 'Mandrin (chuck) ouvert. L\'overshot descend dans les tiges (rods) au bout du câble (wireline) : le tambour du treuil (winch drum) déroule.'],
    [RC.acc, 'L\'overshot accroche la lance (spearhead) de la tête du tube intérieur (inner tube).'],
    [RC.mont, 'Le treuil (winch) remonte le tube intérieur plein.'],
    [RC.sort, 'L\'overshot remonte sur le diabolo (roller) ; la lance du tube intérieur sort de l\'arrière de la tête.'],
    [PO.e2, 'Treuil arrêté : l\'overshot est sur le diabolo (roller), le tube plein encore dans les tiges.'],
    [PO.tube, null],
    [RC.saisit, 'Il met les mains sur la tête du tube intérieur et sur l\'overshot.'],
    [RC.deg, 'Il pousse le manchon de libération (release sleeve) : les cliquets (lifting dogs) lâchent la lance (spearhead).'],
    [RC.decr + 0.4, 'De la main droite, il écarte l\'overshot et le lâche : il pend au câble (wireline), côté foreuse.'],
    [RC.main, 'Paumes sous le tube, coudes bas, il le tire une main après l\'autre, jusqu\'à ce qu\'il sorte de la tête.'],
    [RC.sol, 'Les deux mains sur le tube, il recule de côté : le bas du tube (arrache-carotte, core lifter) passe devant lui et descend au plancher ; le haut glisse sur le diabolo (roller).'],
    [RC.dresse, 'Le tube appuyé au plancher et sur le diabolo, il vérifie qu\'il tient, puis descend de la plateforme à côté, une main toujours dessus.'],
    [RC.couche, 'Il le reprend à deux mains, le sort du diabolo et le tourne vers la porte en marchant à côté, le bas du tube toujours au plancher.'],
    [RC.bas, 'Le tube contre la hanche, dos droit, il se relève : la lance descend, le bas du tube quitte le plancher. Il s\'arrête, puis il part.'],
    [T_PORTE[0], 'Il porte le tube plein sous le bras droit, contre la hanche, et passe la porte de la clôture.'],
    [RC.arr, 'Il continue jusqu\'à la table à carottes (core table), le tube toujours à la hanche.'],
    [RC.arr + TB.touche[1], 'Il plie les genoux avec le tube : la lance (spearhead) descend au plancher, tout doucement.'],
    [RC.arr + TB.f1, 'Il se relève en avançant sous le haut du tube, main droite dessous, et l\'amène devant la bracket.'],
    [RC.arr + TB.va[1], 'Il enfile le haut du tube dans le creux du Y : le tube repose sur le plancher et sur la bracket.'],
    [RC.arr + TB.bord[1], 'Pieds écartés, genoux pliés, dos droit, mains sous le tube : il lève la lance avec les jambes, puis avance et la pose sur le bord de la caisse.'],
    [RC.arr + TB.lache + 0.6, 'Cuisses contre la table, il pousse la lance en appui sur la caisse et vérifie l\'appui à deux mains avant de lâcher : le tube plein est dans la bracket, tête (backend) sur la caisse.'],
    [RC.dep, 'Il prend le tube vide, couché sur la caisse le long du coffre, et le ramène à la hanche.'],
    [T_PORTE[1], 'Il rapporte le tube vide sous le bras gauche, contre la hanche.'],
    [RC.vide, 'Il repasse la porte de la clôture et revient au mât.'],
    [RC.vDresse, 'Au mât, il pose le bas du tube vide au plancher et, à deux mains, monte la lance sur le diabolo (roller).'],
    [RC.axe, 'Le tube appuyé, il le lâche et remonte sur la plateforme, puis monte le bas du tube dans l\'axe.'],
    [RS.dep, 'Le tube vide dans l\'axe, il le lâche : le tube glisse seul dans les tiges (trou descendant).'],
    [RS.arrive, 'Tout reste arrêté : l\'aide-foreur va chercher la rod swivel (la rod neuve, la swivel vissée sur son bout), appuyée sur le support du rack à rod.'],
    [RS.leve, 'Il soulève la rod swivel, genoux pliés, dos droit ; la hose suit la swivel.'],
    [RS.porte, 'Il porte la rod swivel contre la ceinture, mains dessous, coudes pliés, jusqu\'à la plateforme du mât.'],
    [RS.pose, 'Bout mâle calé sur la plateforme, il dresse la rod avec les jambes, une main après l\'autre, et pose d\'abord le bout swivel sur le diabolo (roller) du guide de tiges, au bout arrière du mât.'],
    [RS.axe, 'Il remonte la rod sur le diabolo, une main après l\'autre, et l\'aligne derrière la tête, restée avancée (mandrin ouvert, serre-tiges fermé).'],
    [RS.entre, 'Mains sous la rod, il entre le bout mâle dans l\'arrière de la tête (broche creuse, hollow spindle) jusqu\'à la rod forée.'],
    [RK.dep, 'Mains toujours sous la rod, il visse la rod swivel à la main de quelques tours sur la rod forée, puis la lâche.'],
    [RK.face, 'Tout reste arrêté : il va au rack à rod chercher la rod du prochain ajout.'],
    [RK.tire, 'Il prend la rod à deux mains et la tire du rack, debout, bout mâle au plancher.'],
    [RK.bascule, 'Il la bascule vers le support à rod ; le bout mâle reste au plancher.'],
    [RK.porte, 'Il la lève à plat, à hauteur des hanches, et la porte au-dessus du support à rod.'],
    [PO.s2, 'Il pose le bout femelle sur le support à rod, puis le bout mâle au plancher : la rod attend le prochain ajout.'],
    [R2, null],
    [AJ.v0 + DR, 'Le foreur ferme le mandrin (chuck) sur la rod swivel.'],
    [AJ.train + DR, 'La rotation serre le raccord : la rod swivel est vissée sur le train de tiges (rod string).'],
    [AJ.r1 + DR, 'Mandrin ouvert, serre-tiges fermé : la tête recule de 1 808 mm le long de la rod swivel.'],
    [POMPE[0], 'Mandrin refermé sur la rod swivel : c\'est la tige qui fore les 3 m suivants.'],
    [POMPE[1], 'Eau ouverte : elle pousse le tube vide jusqu\'au fond (pumping in).'],
    [LEV2[0] - 0.2, 'Le tube se pose : coup de pression d\'eau, puis elle retombe quand la bille passe la bague indicatrice ; les verrous (latches) sortent et tiennent le tube.'],
    [D.ajout + 1, 'Tube verrouillé : serre-tiges ouvert, la tête redescend les tiges (rods) et la couronne (bit) revient au fond.'],
  ];
  // Porte et enceinte (enceinte.js) : phase de l'aide-foreur → ligne « en ce moment »
  const TXT_PORTE = {
    signe: 'L\'aide-foreur est encore dans l\'enceinte : le foreur (driller) lui fait signe d\'en sortir et de fermer la porte.',
    sort: 'L\'aide-foreur sort de l\'enceinte par la porte de la clôture.',
    ferme: 'Il ferme la porte et pousse le verrou dans le boîtier d\'interverrouillage (interlock).',
    verrou: 'Il ferme la porte et pousse le verrou dans le boîtier d\'interverrouillage (interlock).',
    vert: 'Voyant vert : porte fermée et verrouillée, personne dans l\'enceinte.',
    dehors: 'Voyant vert : porte fermée et verrouillée, personne dans l\'enceinte.',
    deverrouille: 'Tout est arrêté : l\'aide-foreur tire le verrou, puis ouvre la porte.',
    rouge: 'Tout est arrêté : l\'aide-foreur tire le verrou, puis ouvre la porte.',
    ouvre: 'Tout est arrêté : l\'aide-foreur tire le verrou, puis ouvre la porte.',
  };
  const ENTRE = { e1: 'Il entre dans l\'enceinte pour dévisser la swivel.', e2: 'Il entre dans l\'enceinte pour décrocher l\'overshot et sortir le tube plein.' };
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
      if (T >= PO.s2) return 'Voyant vert : porte fermée et verrouillée, personne dans l\'enceinte. Le foreur peut serrer la rod swivel.';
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
  // (porte qui se ferme ou s'ouvre, ou fermée sans son verrou : le bandeau disait encore « Porte ouverte » alors que le
  // panneau disait « fermée » ; scripts/check-gestes.mjs compare la porte, le panneau et les textes à chaque instant)
  const C_NON_VERROUILLEE = 'Porte pas verrouillée, voyant rouge : aucune fonction hydraulique ne marche (rotation, avance, treuil, mandrin, tête).';
  const CONSIGNES = {
    signe: 'Personne dans l\'enceinte quand une fonction hydraulique marche, sauf le travailleur qui actionne le dead man. Le foreur fait sortir l\'aide-foreur et attend que la porte soit fermée et verrouillée (voyant vert).',
    sort: C_ROUGE, ferme: C_NON_VERROUILLEE, verrou: C_NON_VERROUILLEE, vert: C_VERT,
    deverrouille: 'Avant d\'entrer dans l\'enceinte, tout est arrêté. Dès que le verrou est tiré, le voyant passe au rouge : plus aucune fonction hydraulique ne peut marcher.',
    rouge: C_NON_VERROUILLEE, ouvre: C_NON_VERROUILLEE, entre: C_ROUGE,
    dedans: 'L\'aide-foreur est dans l\'enceinte : porte ouverte, voyant rouge, aucune fonction hydraulique ne marche.',
  };
  // Consignes courtes de la manutention du tube intérieur (poids : « un tube plein pèse plus de 100 lb, surtout avec
  // l'overshot », formateur, 19 déc. 2026)
  const MANUT = {
    doigts: 'Mains sur le tube : jamais les doigts entre le tube et l\'arrière de la tête, ni contre le diabolo (roller).',
    dos: 'Dos droit, plie les genoux, jamais au-dessus de la tête. Tube plein : plus de 45 kg (100 lb).',
    dosVide: 'Tube vide : dos droit, plie les genoux, jamais au-dessus de la tête.',
    carotte: 'Doigts jamais devant la bouche du tube, ni entre la carotte (core) et la caisse.',
    rodPort: 'Rod swivel : genoux pliés pour la soulever, portée devant soi, jamais au-dessus de la tête.',
    rodRack: 'Rod du rack : tirée vers soi, basculée bout mâle au plancher, portée à plat à hauteur des hanches, jamais au-dessus de la tête.',
    rod: 'Mains sur la rod : jamais les doigts entre la rod et le diabolo (roller), ni dans l\'arrière de la tête (mandrin, chuck).',
    port: 'Tube plein : plus de 45 kg (100 lb). Sous le bras, contre la hanche : une main dessous, l\'autre devant ; dos droit, coudes près du corps.',
    portVide: 'Tube vide sous le bras, une main dessous, l\'autre devant : regarde ton chemin et le cadre de la porte.',
    bascule: 'Pieds placés d\'abord : la lance descend au plancher sans choc, puis le haut va au Y ; mains sous les épaules.',
    leve: 'Tube plein : plus de 45 kg (100 lb). Pieds écartés et fixes, genoux pliés, dos droit, mains dessous : ce sont les jambes qui lèvent.',
    pousse: 'La lance sur le bord de la caisse, puis poussée en appui : cuisses contre la table, doigts hors du bord.',
  };
  function consigneEnCours() {
    // vidage de la carotte à la table, pendant le forage (hors de l'enceinte) : tube vidé porté de la bracket au bord
    // de la caisse, carotte qui glisse
    if (vidEnCours() && vidage.surChemin(e.tv)) return MANUT.dosVide;
    if (vidEnCours() && e.tv >= vidage.V.desc0 && e.tv < vidage.V.c3) return MANUT.carotte;
    if (e.etape !== 0 && e.etape !== 4) return null;
    const T = e.t, b = enceinteA(e.etape, T, _bP);
    // manutention du tube, porte ouverte (la porte et l'hydraulique restent affichées dans les mesures)
    if (e.etape === 4 && b.phase === 'dedans') {
      if ((T >= RC.saisit && T < RC.main) || (T >= RC.axe - 1 && T < RS.dep)) return MANUT.doigts; // (mains sur le tube)
      if (T >= RC.bas && T < RC.arr) return MANUT.port; // portage à la hanche
      if (T >= RC.dep && T < RC.vide) return MANUT.portVide;
      // (« Tube vide » en même temps que le texte « Il prend le tube vide » : avant, elle paraissait pendant qu'il
      // glissait encore la lance du tube plein sur la caisse)
      // (bascule devant le coffre : le haut du tube monte au creux du Y, à 2 m ; poignets 8 cm au moins sous les épaules,
      // centre du tube à 0,1–0,3 m au-dessus des hanches : mesure de la 6e vague, valeurs non validées)
      if (T >= RC.arr && T < RC.arr + TB.va[1]) return MANUT.bascule;
      if (T >= RC.arr && T < RC.arr + TB.bord[0]) return MANUT.leve;
      if (T >= RC.arr && T < RC.arr + TB.lache + 0.6) return MANUT.pousse;
      if (T >= RC.main && T < RC.arr) return MANUT.dos; // tube plein : au mât, puis à la table
      if (T >= RC.arr && T < RC.axe - 1) return MANUT.dosVide; // tube vide : pris à la table, remis au mât
      // (rod swivel : « jamais au-dessus de la tête » seulement pendant le port ; dès qu'il lève le bout swivel vers le
      // diabolo, à 2,7 m, c'est la consigne des mains sur la rod : l'image ne contredit plus la consigne)
      if (T >= RS.arrive && T < RS.porte) return MANUT.rodPort;
      if (T >= RS.porte && T < RK.dep) return MANUT.rod;
      if (T >= RK.face && T < PO.s2) return MANUT.rodRack;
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
  progres(1, 'Arrivée du foreur et de l\'aide-foreur');
  await attente.attendre(aide, foreur);
  // pièces du catalogue du tube intérieur et de l'overshot : après l'apparition de la scène (voir chargerCatalogue)
  chargerCatalogue().catch((err) => console.warn('Pièces du catalogue (tube intérieur) non chargées', err));
  return {
    decor,
    objet: tout,
    etapes: ETAPES,
    vues: {
      // repère de la simulation (front vers +X ; foreuse en z ≈ 1,07, plancher secondaire de l'opérateur en z < 0) ;
      // caméras entre le front et la cage (x > −2,4), dégagées de la clôture, du dead-man et des racks
      // (visée un peu vers l'arrière : le bout du mât et la swivel ne passent plus sous le panneau des mesures)
      ensemble: { nom: 'Ensemble', pos: [-2.3, 2.9, -2.0], cible: [0.55, 1.15, 0.9] },
      tete: { nom: 'Tête', pos: [-0.6, 2.2, -0.9], cible: [0.7, 1.4, 1.07] },
      collet: { nom: 'Collet', pos: [1.3, 2.2, -0.1], cible: [2.2, 0.7, 1.07] },
      // téléphone : vue plongeante depuis la cage, dans l'axe (reculer mettrait la caméra derrière la clôture)
      arriere: { nom: 'Arrière', pos: [-2.3, 2.0, 1.7], cible: [1.2, 1.0, 1.0], etroit: { pos: [-2.3, 3.9, 1.07], cible: [1.2, 0.6, 1.07] } },
      // console de l'opérateur, derrière la clôture : de la droite du foreur, entre son épaule et la paroi : les cinq
      // manomètres, les voyants, les boutons et ses mains (par-dessus son épaule, sa tête cachait la moitié de la console)
      console: { nom: 'Console', pos: [-4.32, 1.58, 2.2], cible: [-3.8, 1.4, 1.63], etroit: { pos: [-4.45, 1.66, 2.2], cible: [-3.8, 1.3, 1.7] } },
      // table à carottes, derrière la clôture, près de la console : tube vide qui attend, tube plein qu'on y pose
      table: { nom: 'Table à carottes', pos: [-5.0, 2.3, -0.35], cible: [-6.35, 0.95, -1.55], etroit: { pos: [-4.6, 2.6, -0.1], cible: [-6.2, 1.05, -1.8] } },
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
    // rack vide : la séquence est finie (cycle.js) ; recommencer() remet le chantier comme au départ
    get fini() { return e.fini; },
    finTexte: `Les ${N_RACK} rods prêtes au rack sont toutes prises : la dernière attend sur le support à rod.`,
    recommencer() { cycle.recommencer(); aide.oublier(); foreur.oublier(); },
    oublier() { aide.oublier(); foreur.oublier(); },
    premiere: cycle.premiere,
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
        ['Profondeur', `${e.profondeur.toFixed(2).replace('.', ',')} m`],
        ['Tiges', `${e.tiges}`],
        ['Rotation', `${Math.round(e.rpm)} tr/min`],
        ['Pénétration', fore ? `${Math.round(PENETRATION * 100)} cm/min` : '—', fore],
        // (Séquence de la coupe : débit de la coupe, comme le manomètre d'eau, pour ne pas montrer 0 L/min sous pression)
        ['Eau', `${Math.round((debitImpose ?? e.eau) * EAU_L_MIN)} L/min`],
        ['Mandrin', e.mandrin ? 'fermé' : 'ouvert'],
        ['Serre-tiges', e.serre ? 'fermé' : 'ouvert'],
        ['Course', `${Math.round(Math.max(0, S - e.avance) * 1000)} / ${Math.round(S * 1000)} mm`],
        ...etatEnceinte(),
      ];
    },
    get etape() { return e.etape; },
    estForage() { return e.etape === 1 || e.etape === 3; },
    // coupe du trou (coupe.js) : passe = longueur forée depuis la dernière tige / tube intérieur de 10 pi ; pendant
    // l'ajout de tige, retrait = avancement de la fin de passe et de la remontée du tube intérieur
    carottier: 'BQ', // série du carottier à câble montré en coupe (même taille que les tiges)
    fond: fondTrou,
    /** Eau imposée au manomètre WATER PUMP et aux Mesures (cadran de la coupe pendant sa Séquence : { psi, debit }) ou
     *  null (la scène reprend sa propre pression). */
    eauImposee(v) { psiImpose = v?.psi ?? null; debitImpose = v?.debit ?? null; },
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
    chrono: { marche: T_MARCHE, ...PO, ...RC, R2, ajout: D.ajout, ...Object.fromEntries(Object.entries(RS).map(([k, v]) => ['rs_' + k, v])),
      ...Object.fromEntries(Object.entries(RK).map(([k, v]) => ['rk_' + k, v])),
      ...Object.fromEntries(Object.entries(AJ).map(([k, v]) => ['aj_' + k, v + DR])), pompe0: POMPE[0], pompe1: POMPE[1] },
  };
}
