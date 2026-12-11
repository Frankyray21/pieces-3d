// Simulation de la foreuse au diamant BTI LP12 MRI 4845 : machine complète du catalogue (src/models/lp12-4845, P001)
// sortie de sa position de transport : la glissière DR-0119 (P014), tournée sur la seconde couronne d'orientation
// du bras GA035, est mise à l'horizontale, pointée sur le front de taille, plaque d'ancrage contre le roc. La table
// (P016) et l'unité de rotation XHS (P024, mandrin Boyles 12HH) avancent sur le mât, poussées par le vérin
// d'avance de 3 × 41 po ; le serre-tiges Boyles 12HH (P023) est fixe au bout avant du mât.
//
// Cycle de forage d'une tige de 5 pi (1,524 m) avec une course de 41 po (1 041 mm) :
//   1. mise en marche : rotation de la broche, eau de forage ouverte (pompe triplex de la cassette) ;
//   2. 1re course : la table avance de 1 041 mm, le mandrin fermé entraîne la tige ;
//   3. reprise de course : rotation arrêtée, serre-tiges fermé, mandrin ouvert, la table recule le long de la tige ;
//   4. 2e course : 483 mm, jusqu'au bout de la tige ;
//   5. ajout d'une tige : table reculée, nouvelle tige enfilée par l'arrière de la broche creuse et vissée sur le
//      train ; puis le cycle reprend.
// Vitesses typiques du forage au diamant sous terre : rotation 900 tr/min, pénétration d'environ 10 cm/min dans le
// roc dur, eau environ 40 L/min. Le forage est accéléré (réglable) ; les manœuvres restent en temps réel.
// La tige de forage (taille N, Ø 69,9 mm) n'est pas une pièce du manuel : elle est ajoutée ici seulement pour
// montrer le forage, comme pour la STM-1500.
import * as THREE from 'three';
import { buildProcedural } from '../viewer/assembly.js';
import { usureCubex } from '../viewer/usure.js';
import builders from '../models/lp12-4845/index.js';
import { MAT } from '../models/lp12-4845/dim.js';
import { GA } from '../models/lp12-4845/parts/P004.js';
import { MAST, TABLE_X } from '../models/lp12-4845/parts/P014.js';
import { fondre } from './fusion.js';

const IN = 0.0254;
const C = 41 * IN; // course du vérin d'avance
const ROD_L = 60 * IN; // tige de 5 pi
const C2 = ROD_L - C; // 2e course
const ROD_R = 0.0699 / 2;
const HS = MAST.broche; // axe des tiges au-dessus de l'axe du mât (repère du mât)
const TX_AV = TABLE_X; // table avancée : mandrin contre le serre-tiges
const TX_B = TX_AV - 1; // seconde construction du mât, pour reconnaître les pièces qui suivent la table
const X_PLAQUE = 0.245; // face avant de la plaque d'ancrage (repère du mât)
const TR_MIN = 900;
const PENETRATION = 0.1; // m/min
const VISU_MAX = 6;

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
  id: 'lp12-4845',
  titre: 'Foreuse au diamant BTI LP12',
  sous: 'Forage au diamant (DD) · porteur BTI LP12 MRI 4845, glissière DR Fab',
  accel: [1, 20, 60, 120],
  accelDefaut: 60,
};

/** Maillages visibles d'un arbre, dans l'ordre de parcours. */
function maillages(racine) {
  const l = [];
  racine.updateMatrixWorld(true);
  racine.traverse((o) => {
    if (!o.isMesh || Array.isArray(o.material)) return;
    for (let p = o; p; p = p.parent) if (!p.visible) return;
    l.push(o);
  });
  return l;
}
const dansAssemblage = (o, id, ref) => {
  for (let p = o; p; p = p.parent) {
    if (ref === undefined && p.userData.assemblyId === id) return true;
    if (ref !== undefined && p.userData.partRef === ref) {
      for (let q = p.parent; q; q = q.parent) if (q.userData.assemblyId) return q.userData.assemblyId === id;
    }
  }
  return false;
};

export async function charger({ qualite, pause, progres }) {
  progres(0.08, 'Construction du porteur LP12 (manuel 2011076)');
  await pause();
  const modele = buildProcedural(builders, 'P001', { quality: qualite.facettes });
  const racine = modele.root;
  // Le mât de transport est retiré (reconstruit plus bas, mobile) ; la glissière du bras le suivra.
  for (const p of [...racine.children]) if (p.userData.partRef === '3') racine.remove(p);
  racine.updateMatrixWorld(true);
  let gliss = null;
  racine.traverse((o) => { if (!gliss && o.userData.partRef === '9' && dansAssemblage(o, 'P004', '9')) gliss = o; });

  progres(0.3, 'Glissière DR-0119, table et unité de rotation XHS');
  await pause();
  const mA = buildProcedural(builders, 'P014', { quality: qualite.facettes, tableX: TX_AV });
  const mB = buildProcedural(builders, 'P014', { quality: qualite.facettes, tableX: TX_B });
  progres(0.5, 'Usure, boue et graisse');
  await pause();
  usureCubex(racine, { neuve: true, solY: 0 });
  usureCubex(mA.root, { neuve: true });

  // Pose de forage : glissière et mât tournés sur la seconde couronne (axe transversal) jusqu'à l'horizontale.
  const xg = GA.P[0] - 0.3 * Math.cos(GA.T);
  const pivot = new THREE.Vector3(xg, MAT.y + (MAT.x - xg) * Math.tan(MAT.pente), 0);
  const D = new THREE.Matrix4().makeTranslation(pivot.x, pivot.y, 0)
    .multiply(new THREE.Matrix4().makeRotationZ(MAT.pente))
    .multiply(new THREE.Matrix4().makeTranslation(-pivot.x, -pivot.y, 0));
  const Mt = new THREE.Matrix4().makeTranslation(MAT.x, MAT.y, MAT.z)
    .multiply(new THREE.Matrix4().makeRotationZ(-MAT.pente))
    .multiply(new THREE.Matrix4().makeRotationX(Math.PI / 2));
  const Mmat = D.clone().multiply(Mt);

  progres(0.7, 'Préparation des pièces mobiles');
  await pause();
  const machine = new THREE.Group();
  machine.name = 'LP12';
  // Porteur (fixe), la glissière déplacée avec le mât.
  const fixes = [], glis = [];
  for (const o of maillages(racine)) {
    let g = false;
    for (let p = o; p; p = p.parent) if (p === gliss) g = true;
    (g ? glis : fixes).push(o);
  }
  const porteur = new THREE.Group();
  for (const m of fondre(fixes, racine)) porteur.add(m);
  const gG = new THREE.Group();
  gG.matrixAutoUpdate = false;
  gG.matrix.copy(D);
  for (const m of fondre(glis, racine)) gG.add(m);
  machine.add(porteur, gG);

  // Mât : pièces fixes, pièces qui suivent la table (même place moins le recul de la table), broche et mandrin.
  const la = maillages(mA.root), lb = maillages(mB.root);
  const fixesM = [], table = [], broche = [];
  const ba = new THREE.Box3(), bb = new THREE.Box3(), ca = new THREE.Vector3(), cb = new THREE.Vector3(), sa = new THREE.Vector3(), sb = new THREE.Vector3();
  const dX = TX_B - TX_AV;
  for (let i = 0; i < la.length; i++) {
    const o = la[i], q = lb[i];
    if (!q) { fixesM.push(o); continue; }
    ba.setFromObject(o).getCenter(ca); ba.getSize(sa);
    bb.setFromObject(q).getCenter(cb); bb.getSize(sb);
    const dx = cb.x - ca.x;
    const suit = Math.abs(dx - dX) < Math.abs(dx);
    if (suit && (dansAssemblage(o, 'P022') || dansAssemblage(o, 'P024', '17') || dansAssemblage(o, 'P024', 'p9'))) broche.push(o);
    else if (suit) table.push(o);
    else fixesM.push(o);
  }
  const gMat = new THREE.Group();
  gMat.matrixAutoUpdate = false;
  gMat.matrix.copy(Mmat);
  for (const m of fondre(fixesM, mA.root)) gMat.add(m);
  const gTable = new THREE.Group();
  for (const m of fondre(table, mA.root)) gTable.add(m);
  const gBroche = new THREE.Group();
  const gBrocheIn = new THREE.Group();
  gBrocheIn.position.set(0, -HS, 0);
  for (const m of fondre(broche, mA.root)) gBrocheIn.add(m);
  gBroche.position.set(0, HS, 0);
  gBroche.add(gBrocheIn);
  gTable.add(gBroche);
  gMat.add(gTable);
  machine.add(gMat);
  racine.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  mA.root.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });
  mB.root.traverse((o) => { if (o.isMesh) o.geometry.dispose(); });

  // ---------------------------------------------------------------- tige, nouvelle tige, collet (repère du mât)
  const matTige = materiauTige();
  const LT = 6 * ROD_L;
  const geoTige = new THREE.CylinderGeometry(ROD_R, ROD_R, LT, 28, 1, true).rotateZ(-Math.PI / 2).translate(LT / 2, 0, 0);
  const uvT = geoTige.attributes.uv;
  for (let i = 0; i < uvT.count; i++) uvT.setXY(i, uvT.getY(i) * 6, uvT.getX(i));
  const train = new THREE.Mesh(geoTige, matTige);
  train.castShadow = true;
  const geoNeuve = new THREE.CylinderGeometry(ROD_R, ROD_R, ROD_L, 28, 1, false).rotateZ(-Math.PI / 2).translate(ROD_L / 2, 0, 0);
  const uvN = geoNeuve.attributes.uv;
  for (let i = 0; i < uvN.count; i++) uvN.setXY(i, uvN.getY(i), uvN.getX(i));
  const neuve = new THREE.Mesh(geoNeuve, matTige);
  neuve.castShadow = true;
  neuve.visible = false;
  gMat.add(train, neuve);

  // Front de taille et collet, en coordonnées de la machine.
  const collet3 = new THREE.Vector3(X_PLAQUE, HS, 0).applyMatrix4(Mmat);
  const FRONT = collet3.x + 0.004;
  const YC = collet3.y, ZC = collet3.z;

  const cf = document.createElement('canvas');
  cf.width = cf.height = 256;
  const xf = cf.getContext('2d');
  for (let k = 0; k < 14; k++) {
    const a = Math.random() * Math.PI * 2, r = 30 + Math.random() * 50, cx = 128 + Math.cos(a) * r * 0.6, cy = 128 + Math.sin(a) * r * 0.6;
    const gr = xf.createRadialGradient(cx, cy, 0, cx, cy, 40 + Math.random() * 40);
    gr.addColorStop(0, 'rgba(255,255,255,0.9)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    xf.fillStyle = gr; xf.fillRect(0, 0, 256, 256);
  }
  const flaque = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.MeshStandardMaterial({ color: 0x24211d, roughness: 0.04, metalness: 0, transparent: true, alphaMap: new THREE.CanvasTexture(cf), depthWrite: false, envMapIntensity: 1.6 }));
  flaque.rotation.x = -Math.PI / 2;
  flaque.position.set(FRONT - 0.5, 0.004, ZC);
  flaque.scale.set(0.01, 0.01, 1);
  flaque.receiveShadow = true;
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
  const coulee = new THREE.Mesh(new THREE.PlaneGeometry(0.5, YC), new THREE.MeshStandardMaterial({
    color: 0x1e1b18, roughness: 0.06, metalness: 0, transparent: true, alphaMap: new THREE.CanvasTexture(cc), depthWrite: false, envMapIntensity: 1.8,
    polygonOffset: true, polygonOffsetFactor: -2,
  }));
  coulee.rotation.y = -Math.PI / 2;
  coulee.position.set(FRONT - 0.006, YC / 2 - 0.15, ZC);
  coulee.material.opacity = 0;
  machine.add(coulee);
  const collet = new THREE.Mesh(new THREE.CircleGeometry(0.05, 24), new THREE.MeshBasicMaterial({ color: 0x050505 }));
  collet.rotation.y = -Math.PI / 2;
  collet.position.set(FRONT - 0.003, YC, ZC);
  machine.add(collet);

  progres(1, 'Prête');

  // ---------------------------------------------------------------- cycle

  const ETAPES = [
    { titre: 'Mise en marche', texte: 'Groupe de forage en marche : l\'unité de rotation XHS monte à 900 tr/min, la pompe triplex envoie l\'eau par la tige jusqu\'à la couronne diamantée.' },
    { titre: 'Forage : 1re course', texte: 'Le mandrin Boyles 12HH serre la tige ; le vérin d\'avance pousse la table sur le mât (course de 41 po, 1 041 mm). L\'eau ressort au collet, chargée de boue de roc.' },
    { titre: 'Reprise de course', texte: 'Rotation arrêtée. Le serre-tiges se ferme sur la tige, le mandrin s\'ouvre et la table recule le long de la tige.' },
    { titre: 'Forage : 2e course', texte: 'Mandrin refermé, serre-tiges ouvert : la table avance de 483 mm, jusqu\'au bout de la tige de 5 pi.' },
    { titre: 'Ajout d\'une tige', texte: 'Eau coupée, serre-tiges fermé, mandrin ouvert, table reculée ; la nouvelle tige est enfilée par l\'arrière de la broche creuse et vissée sur le train, puis le mandrin se referme.' },
  ];

  // p : recul de la table depuis sa position avancée (0 à C) ; tige : bout arrière du train (repère du mât).
  // bout arrière du train : 0,2 m derrière le centre de la table reculée (il dépasse de l'arrière de la broche)
  const TIGE0 = TX_AV - C - 0.2;
  const e = {
    etape: 0, t: 0, p: C, tige: TIGE0, rotation: 0, angleTige: 0, rpm: 0,
    neuve: null, eau: 0, mandrin: true, serre: false, tiges: 1, profondeur: 0, flaque: 0.01, course: C,
  };
  const D2 = { marche: 3, reprise: 7, ajout: 22 };

  function avancer(dt, accel) {
    e.t += dt;
    const vitesseForage = (PENETRATION / 60) * accel;
    let rpmCible = 0, eauCible = 0;
    if (e.etape === 0) {
      rpmCible = TR_MIN; eauCible = 1; e.mandrin = true; e.serre = false;
      if (e.t > D2.marche) { e.etape = 1; e.t = 0; }
    } else if (e.etape === 1 || e.etape === 3) {
      rpmCible = TR_MIN; eauCible = 1; e.mandrin = true; e.serre = false;
      const fin = 0;
      const pas = Math.min(vitesseForage * dt * (e.rpm / TR_MIN), e.p - fin);
      e.p -= pas; e.tige += pas; e.profondeur += pas;
      if (e.p <= fin + 1e-6) { e.etape = e.etape === 1 ? 2 : 4; e.t = 0; }
    } else if (e.etape === 2) {
      eauCible = 1;
      const T = e.t;
      e.serre = T > 2;
      e.mandrin = !(T > 2.8 && T < D2.reprise - 0.6);
      e.p = mix(0, C2, lisse((T - 3) / (D2.reprise - 4)));
      if (T > D2.reprise) { e.etape = 3; e.t = 0; e.serre = false; }
    } else if (e.etape === 4) {
      const T = e.t;
      eauCible = T < 1.5 ? 1 : 0;
      e.serre = true;
      e.mandrin = !(T > 2.5 && T < D2.ajout - 1);
      // table reculée en bout de course, nouvelle tige descendue derrière la broche, enfilée, vissée (4 tours)
      e.p = mix(0, C, lisse((T - 3) / 4));
      if (T > 7 && T < 18.5) {
        const desc = lisse((T - 7) / 3), enfile = lisse((T - 10) / 4), visse = lisse((T - 14) / 3);
        e.neuve = { x: e.tige - ROD_L - 0.9 * (1 - enfile) - 0.03 * (1 - visse), y: 0.45 * (1 - desc), a: visse * 8 * Math.PI };
      } else e.neuve = null;
      if (T >= 18.5 && e.neuve === null && e.tiges === Math.round(e.profondeur / ROD_L)) { e.tiges++; e.tige -= ROD_L; }
      if (T > D2.ajout) { e.etape = 1; e.t = 0; e.serre = false; e.mandrin = true; }
    }
    e.rpm += (rpmCible - e.rpm) * (1 - Math.exp(-dt * (rpmCible > e.rpm ? 1.4 : 2.2)));
    if (e.rpm < 0.5 && rpmCible === 0) e.rpm = 0;
    const tours = Math.min(e.rpm / 60, VISU_MAX + (e.rpm / 60 - VISU_MAX) * 0.02);
    e.rotation += tours * 2 * Math.PI * dt;
    if (e.mandrin && !e.serre) e.angleTige = e.rotation;
    e.eau += (eauCible - e.eau) * (1 - Math.exp(-dt * 2));
    if (e.etape === 1 || e.etape === 3) e.flaque = Math.min(1, e.flaque + dt * 0.02 * Math.sqrt(accel));
  }

  // ---------------------------------------------------------------- pose
  const _m = new THREE.Matrix4(), _r = new THREE.Matrix4();
  function poser(temps) {
    const a = (e.etape === 1 || e.etape === 3) ? 0.00035 * (e.rpm / TR_MIN) : 0;
    gTable.position.set(-e.p + a * Math.sin(temps * 97), a * Math.sin(temps * 131 + 1), a * Math.sin(temps * 113 + 2));
    gBroche.rotation.x = e.rotation;
    train.matrix.copy(_m.makeTranslation(e.tige, HS, 0)).multiply(_r.makeRotationX(e.angleTige));
    train.matrixAutoUpdate = false;
    neuve.visible = !!e.neuve;
    if (e.neuve) {
      neuve.matrix.copy(_m.makeTranslation(e.neuve.x, HS + e.neuve.y, 0)).multiply(_r.makeRotationX(e.neuve.a));
      neuve.matrixAutoUpdate = false;
    }
    flaque.scale.set(0.15 + e.flaque * 0.75, 0.1 + e.flaque * 0.55, 1);
    coulee.material.opacity = Math.min(1, e.flaque * 3);
  }

  const tete = new THREE.Vector3();
  const sortie = new THREE.Vector3(FRONT - 0.02, YC, ZC);
  return {
    objet: machine,
    galerie: { largeur: 6.4, hauteur: 4.4, longueur: 17, x0: FRONT - 17 + 0.3, front: FRONT, collet: [YC, ZC] },
    etapes: ETAPES,
    vues: {
      ensemble: { nom: 'Ensemble', pos: [FRONT - 7.6, 2.8, 2.7], cible: [FRONT - 2.4, 1.2, 0.2] },
      tete: { nom: 'Rotation', pos: [FRONT - 1.0, 2.3, 2.1], cible: [FRONT - 1.9, YC, ZC] },
      collet: { nom: 'Collet', pos: [FRONT - 0.9, YC + 0.4, ZC + 1.2], cible: [FRONT, YC - 0.2, ZC] },
      arriere: { nom: 'Arrière', pos: [FRONT - 10.5, 2.6, -2.0], cible: [FRONT - 5, 1.2, 0] },
    },
    vueDepart: 'ensemble',
    suivre() {
      tete.set(TX_AV - e.p, HS, 0).applyMatrix4(Mmat);
      return machine.localToWorld(tete.clone());
    },
    avancer,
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
      return { moteur: 1, hz: 60, rotation: e.rpm / TR_MIN, trMin: e.rpm, eau: e.eau * (fore ? 1 : 0.4), air: 0, frappe: 0 };
    },
    tremblement() { return (e.etape === 1 || e.etape === 3) ? 0.0006 * (e.rpm / TR_MIN) : 0; },
    mesures() {
      const fore = e.etape === 1 || e.etape === 3;
      return [
        ['Profondeur', `${e.profondeur.toFixed(2)} m`],
        ['Tiges', `${e.tiges}`],
        ['Rotation', `${Math.round(e.rpm)} tr/min`],
        ['Pénétration', fore ? `${Math.round(PENETRATION * 100)} cm/min` : '—'],
        ['Eau', `${Math.round(e.eau * 40)} L/min`],
        ['Mandrin', e.mandrin ? 'fermé' : 'ouvert'],
        ['Serre-tiges', e.serre ? 'fermé' : 'ouvert'],
        ['Table', `${Math.round((C - e.p) * 1000)} / ${Math.round(C * 1000)} mm`],
      ];
    },
    get etape() { return e.etape; },
    estForage() { return e.etape === 1 || e.etape === 3; },
  };
}
