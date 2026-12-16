// Simulation du forage fond-de-trou (ITH) avec la Cubex MRI 5200 : machine complète du catalogue (vue générale F04,
// src/models/cubex-mri-5200), mât debout, pied au sol, forage vers le bas. Le mât est rendu mobile par
// src/anim/cubex-mat.js (tables F15, chariot F16, tête F18 et saver sub, vérin d'avance, tiges de 3 1/2 po de 5 pi
// du train de forage ITH).
//
// Cycle d'une tige (PRO-OP-ITH-004, vidéos de chantier, manuel de la Cubex) :
//   1. forage : tables ouvertes, rotation à droite (40 tr/min), air à 350 psi du surcompresseur, le marteau frappe
//      au fond du trou (environ 28 coups/s) ; l'air d'échappement remonte les déblais : poussière et éclats au collet ;
//   2. soufflage : la tête remonte de quelques centimètres, la frappe cesse, l'air nettoie le trou ;
//   3. tables fermées : les slip plates prennent les méplats de la tige sous le joint ;
//   4. saver sub dévissé (rotation inverse), tête remontée en haut de sa course ;
//   5. nouvelle tige posée dans l'axe, vissée au saver sub puis sur la tige retenue par les tables ;
//   6. tables ouvertes, forage repris.
// Vitesses : rotation 40 tr/min (temps réel), pénétration d'environ 0,45 m/min (accélérée, réglable).
import * as THREE from 'three';
import { buildProcedural } from '../viewer/assembly.js';
import { usureCubex } from '../viewer/usure.js';
import builders from '../models/cubex-mri-5200/index.js';
import { MAST } from '../models/cubex-mri-5200/mast.js';
import { TIGE } from '../models/train-forage-ith/forme.js';
import { animerMat } from '../anim/cubex-mat.js';
import { fondreAutour } from './fusion.js';
import { repriseCycle } from './cycle.js';

const L = TIGE.longueurs[5] / 1000; // tige de 5 pi
const OPEN = 0.7; // ouverture des tables (rad)
const SAVER_BAS = 0.304; // bout du saver sub sous l'axe de la tête (m)
const X_JOINT = -0.205; // épaulement de la tige retenue par les tables (repère du mât)
const PAS = 25.4 / 5 / 1000; // filet 2 3/8 API REG, 5 filets au pouce
// valeurs non validées (pas de référence) : rotation, pénétration et frappe ; l'air à 350 psi vient du manuel du surcompresseur
const TR_MIN = 40;
const PENETRATION = 0.45; // m/min
const FRAPPE = 28; // coups/s
const GAP = 0.04; // jeu au-dessus de la tige retenue quand la nouvelle tige est posée

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const mix = (a, b, k) => a + (b - a) * k;

export const INFO = {
  id: 'cubex-mri-5200',
  titre: 'Cubex MRI 5200 : forage ITH',
  sous: 'Forage fond-de-trou (ITH) · tiges de 3 1/2 po',
  accel: [1, 5, 10, 20],
  accelDefaut: 10,
};

export async function charger({ qualite, pause, progres }) {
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
  progres(0.55, 'Usure, boue et graisse');
  await pause();
  usureCubex(racine, {});
  progres(0.75, 'Préparation des pièces mobiles');
  await pause();
  const rodHaut = C.haut, rodHautG = C.haut.parent, rodBasG = C.bas;
  const rodBas = rodBasG.children[0];
  const mobiles = [
    ...C.bascule.map((x) => x.p), ...C.verins.map((x) => x.p), ...C.chariot.map((x) => x.p),
    C.saver, C.fut, rodHautG, rodHaut, rodBasG, rodBas,
  ].filter(Boolean);
  fondreAutour(racine, mobiles);
  racine.traverse((o) => { if (o.isMesh) { o.castShadow = o.userData.fusion; o.receiveShadow = true; } });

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
  // relief du cône : plus haut près du trou, bord irrégulier (fonction continue de l'angle : pas de couture)
  const cp = coneGeo.attributes.position;
  const teintes = [];
  for (let i = 0; i < cp.count; i++) {
    const x = cp.getX(i), y = cp.getY(i), r = Math.hypot(x, y), th = Math.atan2(y, x);
    const bord = 0.82 + 0.1 * Math.sin(3 * th + 1) + 0.08 * Math.sin(7 * th);
    const k = Math.max(0, 1 - r / bord);
    cp.setXYZ(i, x * bord, y * bord, k * k * 0.09);
    const l = 0.75 + 0.25 * k;
    teintes.push(0.2 * l, 0.195 * l, 0.185 * l);
  }
  coneGeo.setAttribute('color', new THREE.Float32BufferAttribute(teintes, 3));
  coneGeo.computeVertexNormals();
  const deblais = new THREE.Mesh(coneGeo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, transparent: true, opacity: 0.92 }));
  deblais.rotation.x = -Math.PI / 2;
  deblais.position.set(pCollet.x, 0.002, pCollet.z);
  deblais.scale.set(0.2, 0.2, 0.2);
  deblais.receiveShadow = true;
  machine.add(trou, deblais);
  progres(1, 'Prête');

  // ---------------------------------------------------------------- cycle

  const ETAPES = [
    { titre: 'Mise en marche', texte: 'Air ouvert (350 psi du surcompresseur), rotation à droite : le marteau se pose au fond du trou et commence à frapper.' },
    { titre: 'Forage', texte: 'Tables ouvertes, rotation à 40 tr/min, le marteau fond-de-trou frappe environ 28 coups par seconde (valeurs non validées). L\'air d\'échappement remonte les déblais : poussière et éclats sortent au collet.' },
    { titre: 'Soufflage', texte: 'La tête remonte de quelques centimètres : la frappe cesse et l\'air nettoie le fond du trou avant l\'ajout de tige.' },
    { titre: 'Fermer les tables', texte: 'Rotation arrêtée ; les vérins referment les tables, les slip plates prennent les méplats de la tige sous le joint.' },
    { titre: 'Dévisser le saver sub', texte: 'La tête tourne à gauche : le saver sub se dévisse de la tige retenue, puis la tête remonte en haut de sa course.' },
    { titre: 'Ajouter une tige', texte: 'La nouvelle tige de 5 pi est posée dans l\'axe, au-dessus de la tige retenue par les tables.' },
    { titre: 'Visser', texte: 'Rotation à droite : le saver sub se visse dans la nouvelle tige, puis la nouvelle tige se visse sur le train.' },
    { titre: 'Ouvrir les tables', texte: 'Les tables s\'ouvrent : le train est libre, le forage reprend.' },
  ];
  const D = { marche: 3, souffle: 5, tables: 3.5, devisse: 9, pose: 4.5, visse: 7, ouvre: 3 };
  const tigeHaut = { g: rodHautG, t: rodHaut }, tigeBas = { g: rodBasG, t: rodBas };
  const e = {
    etape: 0, t: 0, rpm: 0, sens: 1, frappe: 0, air: 0,
    xA: X_JOINT + L, angA: 0, xB: X_JOINT, angB: 0, // tiges : épaulement du haut (repère du mât), angle
    saver: X_JOINT + L, angSaver: 0, ouverture: 1, lat: 0,
    A: tigeHaut, B: tigeBas, // A : tige sous la tête ; B : tige du dessous (retenue par les tables à l'ajout)
    profondeur: 0, tiges: 1, deblais: 0.2, decal: 0, visse: false,
  };

  function avancerCycle(dt, accel) {
    e.t += dt;
    const T = e.t;
    let rpmCible = 0, frappe = 0, air = 0;
    const lie = () => { e.xA = e.saver; e.angA = e.angSaver - e.decal; e.xB = e.xA - L; e.angB = e.angA; };
    if (e.etape === 0) {
      rpmCible = TR_MIN; air = 1; frappe = T > 1.5 ? 1 : 0; e.ouverture = 1;
      lie();
      if (T > D.marche) { e.etape = 1; e.t = 0; }
    } else if (e.etape === 1) {
      rpmCible = TR_MIN; air = 1; frappe = 1; e.ouverture = 1;
      const pas = Math.min((PENETRATION / 60) * accel * dt * (e.rpm / TR_MIN), e.saver - X_JOINT);
      e.saver -= pas; e.profondeur += pas;
      lie();
      e.deblais = Math.min(1, e.deblais + pas * 0.12);
      if (e.saver <= X_JOINT + 1e-6) { e.etape = 2; e.t = 0; }
    } else if (e.etape === 2) {
      // soufflage : remontée de 5 cm, plus de frappe, l'air souffle le trou ; puis le train redescend sur le joint
      rpmCible = TR_MIN; air = 1;
      e.saver = X_JOINT + 0.05 * (lisse(T / 0.8) - lisse((T - D.souffle + 1) / 0.8));
      lie();
      if (T > D.souffle) { e.etape = 3; e.t = 0; e.saver = X_JOINT; lie(); }
    } else if (e.etape === 3) {
      air = T < 1 ? 0.6 : 0;
      e.ouverture = 1 - lisse((T - 1) / (D.tables - 1));
      if (T > D.tables) { e.etape = 4; e.t = 0; e.angDepart = e.angSaver; }
    } else if (e.etape === 4) {
      // dévissage : rotation inverse (5 tours), la tête suit le pas du filet ; puis montée en haut de la course
      e.ouverture = 0;
      const k = Math.min(1, T / 4);
      rpmCible = T < 4 ? -TR_MIN * 1.5 : 0;
      const monte = lisse((T - 4.6) / (D.devisse - 5));
      e.saver = X_JOINT + 5 * PAS * k + monte * (L + 2 * GAP - 5 * PAS);
      if (T > D.devisse) {
        e.etape = 5; e.t = 0;
        // la tige forée devient la tige du dessous ; la nouvelle tige est l'autre objet (couleur alternée)
        const ancienne = e.A; e.A = e.B; e.B = ancienne;
        e.xB = X_JOINT; e.angB = e.angA; e.angA = 0; e.xA = X_JOINT + L + GAP; e.lat = 1;
      }
    } else if (e.etape === 5) {
      e.lat = 1 - lisse(T / (D.pose - 0.5));
      if (T > D.pose) { e.etape = 6; e.t = 0; e.lat = 0; e.angDepart = e.angSaver; }
    } else if (e.etape === 6) {
      // saver sub sur la nouvelle tige (le jeu GAP en 5 tours), puis la nouvelle tige sur le train (GAP)
      rpmCible = T < D.visse - 0.8 ? TR_MIN : 0;
      const k1 = lisse(T / 3), k2 = lisse((T - 3.2) / 3);
      e.saver = X_JOINT + L + 2 * GAP - GAP * k1 - GAP * k2;
      if (T < 3.2) e.xA = X_JOINT + L + GAP;
      else {
        if (!e.visse) { e.visse = true; e.decal = e.angSaver - e.angA; }
        e.xA = e.saver; e.angA = e.angSaver - e.decal;
      }
      if (T > D.visse) { e.etape = 7; e.t = 0; e.visse = false; e.tiges++; }
    } else if (e.etape === 7) {
      air = T > 1.5 ? 0.5 : 0;
      e.ouverture = lisse((T - 0.3) / (D.ouvre - 0.6));
      lie();
      if (T > D.ouvre) { e.etape = 0; e.t = 0; }
    }
    e.rpm += (rpmCible - e.rpm) * (1 - Math.exp(-dt * 3));
    if (Math.abs(e.rpm) < 0.3 && rpmCible === 0) e.rpm = 0;
    e.angSaver -= (e.rpm / 60) * 2 * Math.PI * dt; // à droite vu du haut
    e.frappe += (frappe - e.frappe) * (1 - Math.exp(-dt * 8));
    e.air += (air - e.air) * (1 - Math.exp(-dt * 3));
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
  function poser(temps) {
    const vib = e.frappe * 0.0012;
    const j = () => (Math.random() - 0.5) * vib;
    const a = OPEN * e.ouverture;
    for (const { p, s } of C.bascule) p.rotation.x = s * a;
    for (const v of C.verins) {
      const d = v.bout(a).sub(v.A);
      v.p.rotation.x = Math.atan2(d.z, d.y);
      v.p.scale.set(1, d.length() / v.l0, 1);
    }
    const dx = e.saver + SAVER_BAS - cx + j();
    for (const { p, base } of C.chariot) { p.position.copy(base).addScaledVector(AXE_X, dx); p.position.z += j() * 0.5; }
    C.fut.position.set(cx + dx, 0, 0);
    if (C.saver) C.saver.rotation.x = -e.angSaver;
    // tiges (origine au bout du bas)
    e.A.g.position.set(e.xA - L + j(), rodY, e.lat * 1.1);
    e.A.t.rotation.y = -e.angA;
    e.B.g.position.set(e.xB - L, rodY, 0);
    e.B.t.rotation.y = -e.angB;
    deblais.scale.set(0.22 + e.deblais * 0.5, 0.22 + e.deblais * 0.5, 0.4 + e.deblais);
  }

  // ---------------------------------------------------------------- repères des étiquettes (etiquettes.js)
  // Point d'ancrage dans le repère de la pièce qui le porte : il suit la pièce (chariot, tables, saver sub). Noms et
  // rôles : manuel P15125-MRI (F04, F14, F15, F18), texte des étapes, train de forage ITH (PRO-OP-ITH-004).
  const local = (o, monde) => { o.updateWorldMatrix(true, false); return o.worldToLocal(monde.clone()); };
  const centreDe = (o) => new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
  const porte = (o, p) => (c) => c.copy(p).applyMatrix4(o.matrixWorld);
  const surPiece = (o) => (o ? porte(o, local(o, centreDe(o))) : null);
  const tete1 = C.chariot.find((x) => x.p.userData.partRef === '1')?.p;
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
    { id: 'tete', nom: 'Tête de rotation', point: surPiece(tete1), etapes: [0, 1, 4, 6],
      texte: 'Fait tourner le train de tiges : deux moteurs de rotation, à droite pour forer (40 tr/min, valeur non validée), à gauche pour dévisser. Elle monte et descend avec le chariot le long du mât.',
      source: 'Top drive 2210001-REB, manuel F18 (réf. 3, moteurs de rotation réf. 4) et F14 (réf. 1)' },
    { id: 'saver', nom: 'Saver sub', etapes: [4, 6],
      // bas du saver sub, sur le flanc côté +Z du monde (la rotation autour de l'axe ne le déplace pas)
      point: (c) => c.copy(pSaver.set(e.saver + 0.02, rodY, -0.05)).applyMatrix4(mat.matrixWorld),
      texte: 'Raccord vissé sous la tête : c\'est lui qu\'on dévisse de la tige retenue par les tables, puis qu\'on revisse dans la nouvelle tige.',
      source: 'Saver sub 2216208, manuel F18 (réf. 1)' },
    { id: 'tables', nom: 'Tables (slip plates)', point: surPiece(tableD), etapes: [3, 7],
      texte: 'Les deux tables se referment sur la tige sous le joint : leurs slip plates prennent les méplats et la retiennent pendant le dévissage et le vissage.',
      source: 'Tables et slip plates 2807501 « for 3 1/2" rod », manuel F15 (réf. 26, 1)' },
    { id: 'verins-tables', nom: 'Vérins des tables', point: verinT && porte(verinT.p, new THREE.Vector3(0, verinT.l0 * 0.3, 0)), etapes: [3, 7],
      texte: 'Ouvrent et referment les tables.',
      source: 'Tab cylinder CYL-0019, manuel F15 (réf. 20)' },
    { id: 'verin-avance', nom: 'Vérin d\'avance', point: surPiece(C.fut), etapes: [1, 2, 4],
      texte: 'Vérin à double tige : son fût, solidaire du chariot, monte et descend la tête le long du mât.',
      source: 'Feed cylinder CYL-0027, manuel F14 (réf. 3)' },
    { id: 'mat', nom: 'Mât', point: porte(mat, pMat),
      texte: 'Guide le chariot et la tête ; il porte les tables à son pied. Ici debout, pied au sol, pour forer vers le bas.',
      source: 'Mast frame 5000210, manuel F14 (réf. 4) et F15' },
    { id: 'tige', nom: 'Tige de 5 pi', etapes: [5, 6],
      point(c) {
        // milieu de la partie visible de la tige sous la tête (entre les tables et son bout du haut)
        const haut = e.xA, bas = Math.min(haut, Math.max(xTables, haut - L));
        return c.copy(pTige.set((haut + bas) / 2, rodY, e.A.g.position.z)).applyMatrix4(mat.matrixWorld);
      },
      texte: 'Tige de 3 1/2 po, 5 pi d\'épaulement à épaulement, filets 2 3/8 API REG ; l\'air passe dedans jusqu\'au marteau. Ce n\'est pas une pièce du manuel de la foreuse : elle fait partie du train de forage ITH.',
      source: 'Train de forage ITH (PRO-OP-ITH-004, PRO-OP-ITH-016) ; slip plate « for 3 1/2" rod » du manuel F15' },
    { id: 'console', nom: 'Console électrique', point: consoleIP67 && porte(consoleIP67, new THREE.Vector3(0, 0.12, 0)),
      texte: 'Console de commande IP67 posée sur son support, à côté de la foreuse.',
      source: 'Electrical console IP67 0300316, manuel F04 (réf. 7)' },
  ].filter((r) => r.point);

  const vise = new THREE.Vector3();
  return {
    objet: machine,
    galerie: { largeur: 6.2, hauteur: 4.4, longueur: 16, x0: -8, front: null },
    etapes: ETAPES,
    vues: {
      ensemble: { nom: 'Ensemble', pos: [pCollet.x + 4.2, 3.1, 5.2], cible: [pCollet.x - 0.9, 1.3, 0] },
      tables: { nom: 'Tables', pos: [pCollet.x + 1.3, 0.9, 1.2], cible: [pCollet.x, 0.35, pCollet.z] },
      tete: { nom: 'Tête', pos: [pCollet.x + 1.6, 2.3, 1.7], cible: [pCollet.x, 1.6, pCollet.z] },
      cote: { nom: 'Côté', pos: [pCollet.x - 1.5, 2.2, 5.8], cible: [pCollet.x - 1.2, 1.4, 0] },
    },
    vueDepart: 'ensemble',
    suivre() {
      return mat.localToWorld(vise.set(e.saver + SAVER_BAS * 0.5, rodY, 0)).clone();
    },
    avancer,
    allerEtape: cycle.allerEtape,
    progression: cycle.progression,
    poser,
    effets(dt, fx) {
      // air d'échappement du marteau : jet de poussière et d'éclats au collet
      const k = e.air * (0.35 + 0.65 * e.frappe) * (e.etape === 2 ? 1.6 : 1);
      if (k > 0.05) {
        const p = new THREE.Vector3(pCollet.x, 0.03, pCollet.z);
        const n = Math.random() < k ? Math.ceil(k * 2) : 0;
        fx.emettre('poussiere', n, p, new THREE.Vector3(0, 1.1 * k, 0), 0.7);
        if (e.frappe > 0.3 && Math.random() < 0.7) fx.emettre('eclat', 2, p, new THREE.Vector3(0, 2.2, 0), 1.1);
      }
    },
    son() {
      return { moteur: 0.8, hz: 50, rotation: Math.abs(e.rpm) / TR_MIN * 0.6, trMin: Math.abs(e.rpm) * 8, eau: 0, air: e.air, frappe: e.frappe > 0.5 ? FRAPPE : 0,
        ventilation: 1 };
    },
    tremblement() { return e.frappe * 0.0016; },
    mesures() {
      return [
        ['Profondeur', `${(e.profondeur).toFixed(2)} m`],
        ['Tiges', `${e.tiges}`],
        ['Rotation', `${Math.round(Math.abs(e.rpm))} tr/min${e.rpm < -1 ? ' (gauche)' : ''}`, Math.abs(e.rpm) > 0.5],
        ['Frappe', e.frappe > 0.5 ? `${FRAPPE} coups/s` : 'arrêt', e.frappe > 0.5],
        ['Pénétration', e.etape === 1 ? `${PENETRATION.toFixed(2)} m/min` : '—', e.etape === 1],
        ['Air', e.air > 0.1 ? `${Math.round(350 * Math.min(1, e.air))} psi` : 'fermé'], // manuel du surcompresseur P15125-MRI (F03 : 350 psi)
        ['Tables', e.ouverture > 0.95 ? 'ouvertes' : e.ouverture < 0.05 ? 'fermées' : 'en mouvement'],
      ];
    },
    get etape() { return e.etape; },
    estForage() { return e.etape <= 2; }, // air du marteau ouvert (mise en marche, forage, soufflage)
    reperes() { return REPERES; },
    sol: yColletMat,
  };
}
