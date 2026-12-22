// Cassette de forage de la LP12 MRI 4845 — panneau électrique UNI-DRILL (repère 9 de P001) et distributeurs
// hydrauliques (repère 11 de P001), modélisés d'après les photos de la machine.
// Repère de la machine : origine au sol sous l'axe d'articulation, x vers l'avant (côté foreuse), y vers le haut,
// z vers la droite de l'opérateur, en mètres.
//
// Sources :
//   - photos ph23 (façade de l'armoire, prise, récepteur), ph33 / ph19 / ph18 (profil gauche, échelle des roues de
//     1,12 m), ph24 / ph25 (plaque des distributeurs derrière l'armoire, transformateur gris), ph06 (dos), ph13 / ph16
//     (banc de distributeurs sur la dalle du bras) ;
//   - plans électriques PA-UNI (feuilles P238 et suivantes) : feuille 1 « HPU PANEL » (disposition de la façade, des
//     bouts et du dessous, plaques N1 à N9 et L1 à L3), feuille 3 (liste du matériel : deux coffrets Hoffman
//     CSD242010SS 24 × 20 × 10 po, hublot APWK53NFSS 5 × 3 po, poignée rotative Susol EHX2, clavier WEG
//     HMI-SSW07, boutons Schneider ZB4, prises Hubbell GFCI sous couvercles, transformateur HPS 5 kVA) ;
//   - plan hydraulique DR600-MU-HYD-114 : distributeur de positionnement à sept tiroirs (repère 16 : longitudinal,
//     dip, bras, rotation de table, inclinaison du mât, stinger / extension, rotation du mât) et distributeur des
//     pattes à quatre tiroirs (repère 6).
// Cotes : coffrets, hublot, boutons (22 mm) et prises d'après la liste du matériel ; place des appareils sur la
// façade relevée sur la feuille 1 à l'échelle des coffrets ; le reste (prise de puissance, toit, châssis, boîtier du
// récepteur, distributeurs, boyaux) relevé sur les photos à l'échelle des coffrets et des roues — estimé à ±2 cm.
// Faces qu'aucune photo ne montre (dos des coffrets, arrière des distributeurs) : simplifiées.
import * as THREE from 'three';
import { withFinish } from '../../../viewer/materials.js';
import { inch, RAIL, CASSETTE } from '../dim.js';
import { M, gaine, toleZY } from '../outils.js';
import { prise, tuyau, cableSouple } from './souple.js';

const PI = Math.PI;
const YD = CASSETTE.y;            // dessus du plancher gris de la cassette
const ZF = -CASSETTE.z;           // face des portes de l'armoire, à l'aplomb du flanc gauche
const LARG = inch(20), HAUT = inch(24), PROF = inch(10);   // coffret Hoffman CSD242010SS
const XB = 2.52;                  // bout avant de l'armoire
const XM = XB - LARG;             // joint des deux coffrets
const XA = XM - LARG;             // bout arrière
const YA = 1.37, YB = YA + HAUT;  // dessous et dessus des coffrets (ph33)
const ZR = ZF + PROF;             // dos des coffrets
const ZC = -0.7;                  // axe du châssis-support, derrière les coffrets
// Feuille 1 du plan PA-UNI : abscisse et hauteur d'un appareil de la façade d'après sa position sur le dessin
// (porte avant de 540 px de large à partir du bord avant, 1062 px par mètre).
const fx = (px) => XB - (px - 500) / 1062;
const fy = (py) => YB - (py - 25) / 1062;

// Prise de puissance CN1 : capot inox incliné au bout avant, prise dirigée vers l'avant et vers le bas (35°).
const PRISE_A = (35 * PI) / 180;
const PRISE_D = [Math.cos(PRISE_A), -Math.sin(PRISE_A)];
const PRISE_F = [2.64, 1.86];     // centre de la face inclinée du capot
const PRISE_Z = -0.81;
// Passe-tôle du toron des câbles de l'armoire dans le plancher (P001 le perce).
export const TORON = { x: 1.8, z: -0.3 };

// Récepteur de la télécommande (Scanreco G3) : boîtier inox sur poteau, devant l'armoire.
// (x : 1 cm derrière les flasques de la tour du bras, P006, qui commencent en x = 2,98)
const REC = { x: 2.8, y: 1.82, z: -0.42, w: 0.31, h: 0.34, d: 0.18 };

// Transformateur HPS 5 kVA (boîte grise) derrière l'armoire, face vers l'arrière.
const TX = { x0: 1.4, x1: 1.64, z0: -0.6, z1: -0.32, y0: YD + 0.3, y1: YD + 0.78 };

// Banc de distributeurs à sept tiroirs sur la dalle du bras (côté droit) : bobines vers la droite.
const YS = RAIL + 0.385;          // dessus de la dalle du bras
const BANC = { x0: 3.2, xe: 3.26, pas: 0.05, n: 7, y0: YS + 0.014, h: 0.067, z0: 0.46, z1: 0.54 };
BANC.x1 = BANC.xe + BANC.n * BANC.pas;
BANC.y1 = BANC.y0 + BANC.h;
const xTiroir = (k) => BANC.xe + (k + 0.5) * BANC.pas;
// Boyaux A (dessus) et B (dos) de chaque tiroir : début commun, au ras de la dalle, chacun dans son couloir (z), sous
// la garde de lubrification du mât ; boyaux.js trace le boyau entier, de l'orifice du banc à l'organe.
// (tiroirs 1 = longitudinal et 4 = rotation de table : vers le support de boyaux de la glissière du mât ; 2 = dip,
// 6 = stinger / rallonge, 7 = rotation du mât : vers la tête ; 3 = bras et 5 = inclinaison du mât : vers les vérins)
const COULOIR = { 0: [0.25, 0.225], 1: [0.2, 0.175], 3: [0.15, 0.125], 5: [0.1, 0.075], 6: [0.05, 0.025] };
const cheminBanc = (k, c) => {
  const x = xTiroir(k), z = COULOIR[k][c === 'A' ? 0 : 1];
  const deb = c === 'A'
    ? [[x + 0.012, YS + 0.27, 0.485], [x + 0.13 + k * 0.03, YS + 0.31 - k * 0.012, 0.35], [3.84, YS + 0.13, z + 0.03]]
    : [[x + 0.02, YS + 0.09, BANC.z0 - 0.14], [x + 0.16 + k * 0.02, YS + 0.16, 0.24], [3.85, YS + 0.13, z + 0.02]];
  return [...deb, [3.98, YS + 0.11, z], [4.1, YS + 0.11, z]];
};

// Plaque des distributeurs au centre de la cassette (face équipée vers l'arrière, vers le moteur).
const PL = { x: 1.6, t: 0.01, z0: -0.3, z1: 0.28, y0: YD + 0.36, y1: YD + 0.8 };
// Distributeur des pattes : pile verticale de quatre électrodistributeurs à deux bobines.
const PAT = { z: -0.16, x0: 1.535, x1: 1.595, yb: YD + 0.4, ys: YD + 0.47, pas: 0.05, n: 4 };
const ySection = (k) => PAT.ys + (k + 0.5) * PAT.pas;
// Bloc noir à trois sections, à droite de la plaque.
const B3 = { z0: 0.0, z1: 0.2, x0: 1.51, x1: 1.6, y0: YD + 0.48, y1: YD + 0.64, n: 3 };
const zB3 = (k) => B3.z0 + (k + 0.5) * ((B3.z1 - B3.z0) / B3.n);
/** Points de raccordement, coordonnées machine. */
export const PORTS = (() => {
  const P = {};
  // Banc de positionnement (repère 16 du plan hydraulique) : A sur le dessus, B au dos, P et T sur la plaque d'entrée.
  const fonctions = ['longitudinal', 'dip', 'bras', 'rotationTable', 'inclinaisonMat', 'stinger', 'rotationMat'];
  fonctions.forEach((f, k) => {
    P[`banc.${k + 1}.A`] = [xTiroir(k), BANC.y1 + 0.04, 0.5];
    P[`banc.${k + 1}.B`] = [xTiroir(k), BANC.y0 + 0.034, BANC.z0 - 0.035];
    P[`banc.${k + 1}.fonction`] = f;
  });
  P['banc.P'] = [BANC.x0 - 0.035, BANC.y0 + 0.05, 0.5];
  P['banc.T'] = [BANC.x0 - 0.035, BANC.y0 + 0.02, 0.5];
  // Distributeur des pattes (repère 6) : A / B de face, P / T sous l'embase.
  for (let k = 0; k < PAT.n; k++) {
    P[`pattes.${k + 1}.A`] = [PAT.x0 - 0.035, ySection(k), PAT.z - 0.016];
    P[`pattes.${k + 1}.B`] = [PAT.x0 - 0.035, ySection(k), PAT.z + 0.016];
  }
  P['pattes.P'] = [1.565, PAT.yb - 0.035, PAT.z - 0.016];
  P['pattes.T'] = [1.565, PAT.yb - 0.035, PAT.z + 0.016];
  // Bloc noir à trois sections : A / B de face, P / T sur le flanc droit.
  for (let k = 0; k < B3.n; k++) {
    P[`bloc3.${k + 1}.A`] = [B3.x0 - 0.035, B3.y0 + 0.11, zB3(k)];
    P[`bloc3.${k + 1}.B`] = [B3.x0 - 0.01, B3.y0 + 0.05, zB3(k)];
  }
  P['bloc3.P'] = [1.555, B3.y0 + 0.12, B3.z1 + 0.035];
  P['bloc3.T'] = [1.555, B3.y0 + 0.04, B3.z1 + 0.035];
  // Armoire : prise de puissance, connecteurs multibroches et sorties de câbles sous les coffrets.
  P['armoire.CN1'] = [PRISE_F[0] + PRISE_D[0] * 0.17, PRISE_F[1] + PRISE_D[1] * 0.17, PRISE_Z];
  P['armoire.CMS1'] = [fx(1253), YA - 0.11, ZF + 0.06];
  P['armoire.CHMI1'] = [fx(1349), YA - 0.11, ZF + 0.06];
  P['armoire.CJACK'] = [fx(1437), YA - 0.11, ZF + 0.06];
  P['armoire.600V'] = [2.53, YA - 0.09, -0.88];
  P['transfo.600V'] = [TX.x0 + 0.02, TX.y0 - 0.06, -0.54];
  P['transfo.120V'] = [TX.x0 + 0.02, TX.y0 - 0.06, -0.39];
  P['recepteur'] = [REC.x + 0.08, REC.y + REC.h / 2 + 0.04, REC.z];
  return P;
})();

/** Prises des boyaux tracés d'un seul tenant par boyaux.js : centre de la face de l'orifice et direction de sortie. */
export const PRISES = (() => {
  const P = { 'banc.P': prise([BANC.x0, BANC.y0 + 0.053, 0.512], [-1, 0, 0]), 'banc.T': prise([BANC.x0, BANC.y0 + 0.017, 0.488], [-1, 0, 0]), 'banc.LS': prise([BANC.x0 + 0.03, BANC.y1 + 0.054, 0.5], [0, 1, 0]) };
  for (let k = 0; k < BANC.n; k++) {
    P[`banc.${k + 1}.A`] = prise([xTiroir(k), BANC.y1, 0.5], [0, 1, 0]);
    P[`banc.${k + 1}.B`] = prise([xTiroir(k), BANC.y0 + 0.034, BANC.z0], [0, 0, -1]);
  }
  for (let k = 0; k < B3.n; k++) P[`bloc3.${k + 1}.A`] = prise([B3.x0, B3.y0 + 0.11, zB3(k)], [-1, 0, 0]);
  // Distributeur des pattes (6) : A / B de face, P / T sous l'embase.
  const xp = (PAT.x0 + PAT.x1) / 2;
  P['pattes.P'] = prise([xp, PAT.yb, PAT.z - 0.018], [0, -1, 0]);
  P['pattes.T'] = prise([xp, PAT.yb, PAT.z + 0.018], [0, -1, 0]);
  // (bloc 32 : prise LS du dessus, vers la sélection de pilotage du banc 16, plan P002)
  P['bloc3.LS2'] = prise([(B3.x0 + B3.x1) / 2, B3.y1 + 0.07, B3.z0 + 0.05], [0, 1, 0]);
  P['bloc3.P'] = prise([1.555, B3.y0 + 0.12, B3.z1], [0, 0, 1]);
  P['bloc3.T'] = prise([1.555, B3.y0 + 0.04, B3.z1], [0, 0, 1]);
  P['bloc3.LS'] = prise([(B3.x0 + B3.x1) / 2 - 0.03, B3.y1 + 0.03, B3.z0 + 0.05], [-1, 0, 0]);
  return P;
})();
/**
 * Axes des deux gaines spiralées de la plaque des distributeurs vers le bras : pattes avant, banc de positionnement. Les boyaux des
 * pattes y entrent à x = 1,80 et en ressortent à x = 2,86 (parts/P004.js) : ces douze bouts n'ont pas de raccord, ils continuent dedans.
 */
export const GAINES = {
  pattes: [[1.74, YD + 0.045, -0.1], [1.95, YD + 0.045, -0.02], [2.4, YD + 0.06, 0.06], [2.95, YD + 0.28, 0.05]],
  banc: [[1.74, YD + 0.05, 0.12], [1.95, YD + 0.07, 0.18], [2.5, YD + 0.2, 0.2], [3.05, YD + 0.3, 0.22]],
};
/** Début du chemin des boyaux du banc (points de passage après la prise). */
export const CHEMIN_BANC = cheminBanc;

// ------------------------------------------------------------------ matériaux et étiquettes

let MAT = null;
function mats() {
  if (MAT) return MAT;
  const lentille = (c, e = 0x000000) => withFinish(new THREE.MeshPhysicalMaterial({ color: c, emissive: e, emissiveIntensity: 0.35, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.08 }), 'plastic');
  MAT = {
    vert: lentille(0x1d9a4a, 0x05300f),
    vertVoyant: lentille(0x23b08a, 0x0a4a38),
    rouge: lentille(0xd6201c, 0x3a0404),
    jaune: withFinish(new THREE.MeshPhysicalMaterial({ color: 0xf2c200, roughness: 0.4, clearcoat: 0.6 }), 'plastic'),
    toit: withFinish(new THREE.MeshPhysicalMaterial({ color: 0x2b2d31, metalness: 0, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.3 }), 'paintSatin'),
    gris: withFinish(new THREE.MeshPhysicalMaterial({ color: 0xa9adae, metalness: 0, roughness: 0.5, clearcoat: 0.4 }), 'paintSatin'),
    ilme: withFinish(new THREE.MeshStandardMaterial({ color: 0x9a9d9f, metalness: 0.6, roughness: 0.5 }), 'cast'),
    gaineNoire: withFinish(new THREE.MeshStandardMaterial({ color: 0x18191b, metalness: 0, roughness: 0.85 }), 'rubber'),
  };
  Object.entries(MAT).forEach(([k, m]) => { m.name = `panneau-${k}`; });
  return MAT;
}

const toiles = new Map();
/** Étiquette plane (face +Z) dessinée sur une toile ; hors navigateur, une plaque de la couleur de fond. */
function etiquette(api, cle, w, h, px, dessine, fond = 'black') {
  if (typeof document === 'undefined') return api.S.box(w, h, 0.0006, fond);
  let m = toiles.get(cle);
  if (!m) {
    const cv = document.createElement('canvas');
    cv.width = px[0]; cv.height = px[1];
    dessine(cv.getContext('2d'), px[0], px[1]);
    const t = new THREE.CanvasTexture(cv);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    m = new THREE.MeshStandardMaterial({ map: t, transparent: true, alphaTest: 0.3, roughness: 0.5, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    m.name = `panneau-${cle}`;
    toiles.set(cle, m);
  }
  const me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  me.userData.decal = true;
  return me;
}

const ARIAL = 'Arial, Helvetica, sans-serif';
function ecrit(c, t, x, y, px, maxW, couleur = '#fff', poids = 700) {
  c.font = `${poids} ${px}px ${ARIAL}`;
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.fillStyle = couleur;
  const w = c.measureText(t).width;
  c.save();
  c.translate(x, y);
  if (w > maxW) c.scale(maxW / w, 1);
  c.fillText(t, 0, 0);
  c.restore();
}

/** Porte-étiquette Schneider ZBY2101 (8 × 27 mm) : cadre noir et plaque gravée. */
function plaqueZB(api, texte, fond) {
  const { S } = api;
  const g = S.group(S.box(0.031, 0.013, 0.002, 'plastic', { pos: [0, 0, 0.001] }));
  const coul = fond === 'rouge' ? '#c3191b' : '#151515';
  const lignes = texte.split('\n');
  g.add(S.at(etiquette(api, `zb-${texte}`, 0.028, 0.0095, [280, 95], (c, W, H) => {
    c.fillStyle = coul; c.fillRect(0, 0, W, H);
    lignes.forEach((l, i) => ecrit(c, l, W / 2, H / 2 + (i - (lignes.length - 1) / 2) * 34, lignes.length > 1 ? 30 : 38, W - 20));
  }, fond === 'rouge' ? 'red' : 'black'), [0, 0, 0.0022]));
  return g;
}

/** Appareil de commande Schneider ZB4 (Ø 22 mm, collerette métal) le long de +Z, origine sur la porte. */
function zb4(api, type, mat) {
  const { S } = api;
  const g = S.group();
  g.add(S.at(S.lathe([[0.0112, 0], [0.0148, 0], [0.0152, 0.002], [0.0146, 0.007], [0.0112, 0.008]], 'chrome', { axis: 'z', seg: 28 }), [0, 0, 0]));
  if (type === 'pousser') {
    g.add(S.at(S.cyl(0.0109, 0.005, mat, { axis: 'z', seg: 24 }), [0, 0, 0.0045]));
  } else if (type === 'voyant') {
    g.add(S.at(S.lathe([[0, 0], [0.0109, 0], [0.0109, 0.007], [0.0094, 0.0115], [0.006, 0.0135], [0, 0.014]], mat, { axis: 'z', seg: 24 }), [0, 0, 0.002]));
  } else if (type === 'selecteur') {
    g.add(S.at(S.cyl(0.0109, 0.005, 'plastic', { axis: 'z', seg: 24 }), [0, 0, 0.0045]));
    g.add(S.box(0.0065, 0.023, 0.013, 'plastic', { r: 0.002, pos: [0, 0, 0.013], rot: [0, 0, -0.6] }));
  } else if (type === 'potar') {
    g.add(S.at(S.lathe([[0, 0], [0.0125, 0], [0.0125, 0.004], [0.011, 0.016], [0, 0.017]], 'plastic', { axis: 'z', seg: 24 }), [0, 0, 0.004]));
    g.add(S.box(0.0025, 0.01, 0.002, 'white', { pos: [0.004, 0.003, 0.021], rot: [0, 0, 0.5] }));
  } else if (type === 'urgence') {
    // Champignon rouge Ø 40 mm sur collerette jaune ZBY9320 (Ø 60 mm, « EMERGENCY STOP »).
    g.add(S.at(S.lathe([[0, 0], [0.011, 0], [0.011, 0.012], [0.019, 0.014], [0.0205, 0.019], [0.018, 0.026], [0.009, 0.0285], [0, 0.029]], mat, { axis: 'z', seg: 32 }), [0, 0, 0.002]));
  }
  return g;
}

/** Disque jaune de l'arrêt d'urgence, texte en couronne. */
function disqueUrgence(api) {
  return etiquette(api, 'urgence', 0.062, 0.062, [400, 400], (c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.fillStyle = '#f2c200';
    c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 4, 0, 2 * PI); c.fill();
    c.strokeStyle = '#222'; c.lineWidth = 4;
    c.beginPath(); c.arc(W / 2, H / 2, W / 2 - 6, 0, 2 * PI); c.stroke();
    c.fillStyle = '#111';
    c.font = `700 44px ${ARIAL}`; c.textAlign = 'center'; c.textBaseline = 'middle';
    const arcTexte = (t, debut, sens) => {
      const n = t.length, pas = 0.2;
      for (let i = 0; i < n; i++) {
        const a = debut + sens * (i - (n - 1) / 2) * pas;
        c.save();
        c.translate(W / 2 + Math.cos(a) * 162, H / 2 + Math.sin(a) * 162);
        c.rotate(a + (sens > 0 ? PI / 2 : -PI / 2));
        c.fillText(t[i], 0, 0);
        c.restore();
      }
    };
    arcTexte('EMERGENCY', -PI / 2, 1);
    arcTexte('STOP', PI / 2, -1);
  }, 'safety');
}

/** Clavier déporté WEG HMI-SSW07 du démarreur progressif SS1. */
function clavierSSW(api) {
  const { S } = api;
  const g = S.group(S.box(0.058, 0.105, 0.016, 'lightGrey', { r: 0.004, pos: [0, 0, 0.008] }));
  g.add(S.at(etiquette(api, 'ssw07', 0.054, 0.1, [270, 500], (c, W, H) => {
    c.fillStyle = '#dfe2e4'; c.fillRect(0, 0, W, H);
    c.fillStyle = '#1f5fa8'; c.fillRect(0, 34, W, 18);
    c.fillStyle = '#7a8a9a'; c.fillRect(W / 2 - 18, 6, 36, 22);
    ecrit(c, 'WEG', W / 2, 17, 16, 32, '#fff');
    c.fillStyle = '#5c7fb0'; c.fillRect(22, 64, W - 44, 76);
    c.fillStyle = '#2a0606'; c.fillRect(34, 76, W - 68, 52);
    ecrit(c, '8.8.8.8', W / 2, 103, 44, W - 84, '#ff2a1a');
    const touche = (x, y, coul) => { c.fillStyle = coul; c.beginPath(); c.arc(x, y, 19, 0, 2 * PI); c.fill(); c.strokeStyle = '#555'; c.lineWidth = 2; c.stroke(); };
    [[70, 190, '#4a4e52'], [135, 190, '#4a4e52'], [200, 190, '#1c9a3c'],
      [70, 255, '#4a4e52'], [135, 255, '#4a4e52'], [200, 255, '#d0201c'],
      [70, 320, '#4a4e52'], [135, 320, '#4a4e52'], [200, 320, '#4a4e52']].forEach(([x, y, k]) => touche(x, y, k));
    ecrit(c, 'SSW', 90, 420, 54, 120, '#e0a800', 900);
    ecrit(c, '07', 170, 412, 30, 50, '#e0a800', 900);
    ecrit(c, 'SOFT-STARTER', W / 2, 462, 22, W - 40, '#555');
  }, 'lightGrey'), [0, 0, 0.0163]));
  return g;
}

/** Plaque inox « UD / UNI-DRILL » gravée, quatre vis. */
function plaqueUD(api, w, h) {
  const { S } = api;
  const g = S.group(S.box(w, h, 0.003, M.inox, { r: 0.004, pos: [0, 0, 0.0015] }));
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) g.add(S.at(S.cyl(0.0035, 0.002, 'steel', { axis: 'z', seg: 12 }), [sx * (w / 2 - 0.012), sy * (h / 2 - 0.012), 0.0035]));
  g.add(S.at(etiquette(api, 'ud', w * 0.92, h * 0.92, [480, 400], (c, W, H) => {
    c.clearRect(0, 0, W, H);
    c.strokeStyle = '#3f4245'; c.lineWidth = 14; c.lineJoin = 'round';
    // U : jambage et boucle ; D : fût et panse, accolés comme sur la plaque.
    c.beginPath(); c.moveTo(110, 60); c.lineTo(110, 180); c.arc(170, 180, 60, PI, 0, true); c.lineTo(230, 60); c.stroke();
    c.beginPath(); c.moveTo(230, 60); c.lineTo(290, 60); c.arc(290, 150, 90, -PI / 2, PI / 2); c.lineTo(230, 240); c.stroke();
    c.lineWidth = 6;
    c.beginPath(); c.moveTo(140, 60); c.lineTo(140, 180); c.arc(170, 180, 30, PI, 0, true); c.lineTo(200, 60); c.stroke();
    c.beginPath(); c.moveTo(260, 90); c.lineTo(290, 90); c.arc(290, 150, 60, -PI / 2, PI / 2); c.lineTo(260, 210); c.closePath(); c.stroke();
    ecrit(c, 'UNI-DRILL', W / 2, 320, 62, W - 70, '#3f4245', 700);
  }, M.inox), [0, 0, 0.0032]));
  return g;
}

/** Étiquette noire à lettres blanches empilées (deux colonnes) des connecteurs du dessous. */
function etiquetteCable(api, mots) {
  return etiquette(api, `cab-${mots.join('-')}`, 0.062, 0.13, [190, 400], (c, W, H) => {
    c.fillStyle = '#111'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#ddd'; c.lineWidth = 3; c.strokeRect(5, 5, W - 10, H - 10);
    mots.forEach((m, j) => {
      const x = W * (j === 0 ? 0.3 : 0.7);
      const n = m.length, pas = Math.min(54, (H - 60) / n);
      for (let i = 0; i < n; i++) ecrit(c, m[i], x, 40 + i * pas, 34, 40, '#f2f2f2', 700);
    });
  });
}

/** Lamicoid blanc à texte noir. */
function lamicoid(api, lignes, w, h) {
  return etiquette(api, `lam-${lignes.join('-')}`, w, h, [Math.round(400 * w / h), 400], (c, W, H) => {
    c.fillStyle = '#efefeb'; c.fillRect(0, 0, W, H);
    c.strokeStyle = '#888'; c.lineWidth = 6; c.strokeRect(3, 3, W - 6, H - 6);
    lignes.forEach((l, i) => ecrit(c, l, W / 2, H / 2 + (i - (lignes.length - 1) / 2) * 150, 130, W - 40, '#111', 700));
  }, 'white');
}

/** Bague jaune « 600 VAC » sur un câble d'alimentation. */
function bague600(api, pos, rot) {
  const { S } = api;
  const g = S.group(S.box(0.022, 0.045, 0.022, 'safety', { r: 0.004 }));
  g.add(S.at(etiquette(api, '600vac', 0.018, 0.04, [90, 200], (c, W, H) => {
    c.fillStyle = '#f2c200'; c.fillRect(0, 0, W, H);
    c.save(); c.translate(W / 2, H / 2); c.rotate(-PI / 2); ecrit(c, '600 VAC', 0, 0, 34, H - 20, '#111'); c.restore();
  }, 'safety'), [0, 0, 0.0115]));
  return S.at(g, pos, rot);
}

// ------------------------------------------------------------------ 9 — panneau électrique

export function panneau(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, rod } = S;
  const K = mats();
  const g = group();
  const porte = (o, x, y, d = 0) => g.add(at(o, [x, y, ZF - d], [0, PI, 0]));      // +Z local → vers l'extérieur
  const bout = (o, y, z, d = 0) => g.add(at(o, [XB + d, y, z], [0, PI / 2, 0]));  // +Z local → vers l'avant
  // Toron des câbles qui sortent sous les coffrets (et du câble du récepteur) : sur le plancher, ils convergent vers un
  // passe-tôle du plancher (TORON) par lequel ils descendent sous la cassette ; une place par câble sur un cercle (sept câbles).
  // (W52 vers le coffret secondaire, W49B vers le pupitre HMI, W50 vers le banc L8 de la dalle : organes absents de la
  // cassette ; câble du récepteur de télécommande ; leur passage sous le plancher est estimé)
  // Bride de câble : collier zingué autour du câble (rayon r, axe du câble), patte vissée sur la pièce porteuse côté d.
  const bride = (p, axe, r, d) => {
    g.add(at(ring(r + 0.003, r, 0.012, 'zinc', { axis: axe, seg: 16 }), p));
    g.add(box(axe === 'x' ? 0.012 : 0.026, 0.003, axe === 'x' ? 0.026 : 0.012, 'zinc', { pos: [p[0] + d[0] * (r + 0.001), p[1] + d[1] * (r + 0.0015), p[2]] }));
  };
  let nToron = 0;
  // (plusieurs câbles passent dans le même passe-tôle, sans raccord au bout : ils continuent sous le plancher)
  const toron = (r, ang) => {   // ang : place sur le cercle (degrés, 0 = +x, 90 = +z), du côté d'où vient le câble
    nToron++;
    const [dx, dz] = [Math.cos((ang * PI) / 180) * 0.03, Math.sin((ang * PI) / 180) * 0.03];
    return [[TORON.x + dx * 2.4, YD + r + 0.003, TORON.z + dz * 2.4], [TORON.x + dx, YD + 0.034, TORON.z + dz], [TORON.x + dx, YD - 0.012, TORON.z + dz]];
  };
  g.add(at(S.lathe([[0.041, -0.012], [0.053, -0.012], [0.053, -0.004], [0.062, -0.004], [0.062, 0.004], [0.053, 0.004], [0.053, 0.012], [0.041, 0.012]], 'rubber', { seg: 28 }), [TORON.x, YD + 0.0045, TORON.z]));

  // Coffrets Hoffman inox brossé (caisson à bords arrondis, joint noir, porte à rebord), charnières aux bouts,
  // serrures quart de tour au joint des deux portes.
  for (const [x0, x1, cote] of [[XM, XB, 1], [XA, XM, -1]]) {
    const xc = (x0 + x1) / 2;
    g.add(box(LARG - 0.002, HAUT, PROF - 0.022, M.inox, { r: 0.008, pos: [xc, (YA + YB) / 2, ZF + 0.022 + (PROF - 0.022) / 2] }));
    g.add(box(LARG - 0.004, HAUT - 0.004, 0.012, 'rubber', { r: 0.004, pos: [xc, (YA + YB) / 2, ZF + 0.014] }));
    g.add(box(LARG - 0.012, HAUT - 0.012, 0.018, M.inox, { r: 0.006, pos: [xc, (YA + YB) / 2, ZF + 0.009] }));
    const xh = cote > 0 ? x1 + 0.003 : x0 - 0.003;
    for (const y of [YA + 0.08, (YA + YB) / 2, YB - 0.08]) {
      g.add(at(cyl(0.0065, 0.055, M.inox, { axis: 'y', seg: 14 }), [xh, y, ZF + 0.008]));
      g.add(box(0.012, 0.05, 0.003, M.inox, { pos: [xh - cote * 0.008, y, ZF + 0.002] }));
    }
    // Pattes de fixation au dos (vers le châssis).
    for (const y of [YA + 0.05, YB - 0.05]) for (const x of [x0 + 0.05, x1 - 0.05]) {
      g.add(box(0.05, 0.03, 0.03, M.inox, { pos: [x, y, ZR + 0.015] }));
    }
  }
  for (const px of [1000, 1080]) {
    porte(ring(0.0135, 0.009, 0.006, M.inox, { axis: 'z', seg: 24 }), fx(px), fy(325), 0.003);
    porte(cyl(0.009, 0.006, M.inox, { axis: 'z', seg: 20 }), fx(px), fy(325), 0.003);
    porte(box(0.013, 0.003, 0.002, 'blackOxide'), fx(px), fy(325), 0.006);
  }

  // Porte avant : clavier du démarreur progressif SS1, poignée du sectionneur DISJ1, voyants et boutons (feuille 1).
  porte(clavierSSW(api), fx(737), fy(140));
  {
    const p = group(box(0.075, 0.075, 0.014, 'plastic', { r: 0.006, pos: [0, 0, 0.007] }));
    p.add(at(ring(0.027, 0.02, 0.006, 'plastic', { axis: 'z', seg: 32 }), [0, 0, 0.016]));
    p.add(at(etiquette(api, 'disj', 0.05, 0.05, [256, 256], (c, W, H) => {
      c.clearRect(0, 0, W, H);
      c.fillStyle = '#d9d9d6'; c.beginPath(); c.arc(W / 2, H / 2, 120, 0, 2 * PI); c.arc(W / 2, H / 2, 82, 0, 2 * PI, true); c.fill();
      ecrit(c, 'ON', W / 2 + 74, H / 2 - 70, 30, 60, '#111'); ecrit(c, 'OFF', W / 2 - 70, H / 2 + 74, 30, 60, '#111');
    }, 'lightGrey'), [0, 0, 0.0145]));
    p.add(at(cyl(0.022, 0.016, 'plastic', { axis: 'z', seg: 28 }), [0, 0, 0.022]));
    // Manette noire horizontale, vers l'arrière (position ON sur la photo).
    p.add(at(S.extrude([[0, -0.011], [0.075, -0.007], [0.088, -0.004], [0.09, 0.004], [0.075, 0.008], [0, 0.012], [-0.012, 0]], 0.02, 'plastic', { bevel: 0.002 }), [0, 0, 0.038]));
    porte(p, fx(878), fy(255));
  }
  const appareils = [
    // [px, py, type, matériau, plaque, fond]
    [770, 403, 'voyant', K.vertVoyant, 'POWER ON', 'noir'],
    [838, 403, 'potar', null, 'SPEED', 'noir'],
    [633, 483, 'urgence', K.rouge, null, null],
    [705, 483, 'pousser', K.vert, 'GC START', 'noir'],
    [770, 483, 'selecteur', null, 'LIGHT\nOFF-ON', 'noir'],
    [705, 563, 'voyant', K.rouge, 'SOFTSTART\nFAULT', 'rouge'],
    [770, 563, 'voyant', K.rouge, 'GROUND\nFAULT', 'rouge'],
    [918, 563, 'pousser', K.rouge, 'STOP', 'rouge'],
    [985, 563, 'pousser', K.vert, 'START', 'noir'],
  ];
  for (const [px, py, type, mat, nom, fond] of appareils) {
    porte(zb4(api, type, mat), fx(px), fy(py));
    if (nom) porte(plaqueZB(api, nom, fond), fx(px), fy(py) + 0.024);
  }
  porte(disqueUrgence(api), fx(633), fy(483), 0.0012);
  porte(lamicoid(api, ['MUD MIXER'], 0.045, 0.012), fx(838), fy(363), 0.001);

  // Porte arrière : hublot 5 × 3 po (cadre inox vissé), plaque UD, étiquettes des connecteurs du dessous.
  {
    const h = group(box(0.141, 0.195, 0.008, M.inox, { r: 0.004, pos: [0, 0, 0.004] }));
    h.add(box(0.092, 0.144, 0.004, 'rubber', { pos: [0, 0, 0.007] }));
    h.add(box(0.08, 0.132, 0.003, 'glass', { pos: [0, 0, 0.0085] }));
    for (const [sx, sy] of [[0, 1], [0, -1], [1, 0.62], [-1, 0.62], [1, -0.62], [-1, -0.62]]) h.add(at(cyl(0.0045, 0.003, 'steel', { axis: 'z', seg: 10 }), [sx * 0.058, sy * 0.085, 0.009]));
    porte(h, fx(1143), fy(158));
    // Intérieur sombre derrière la vitre (plaque de fond, câble orange visible).
    g.add(box(0.1, 0.16, 0.01, 'blackCast', { pos: [fx(1143), fy(158), ZF + 0.06] }));
    g.add(S.tube([[fx(1143) + 0.02, fy(158) - 0.07, ZF + 0.05], [fx(1143) - 0.005, fy(158), ZF + 0.045], [fx(1143) + 0.01, fy(158) + 0.07, ZF + 0.05]], 0.003, 'orange'));
  }
  porte(plaqueUD(api, 0.185, 0.153), fx(1176), fy(551));
  [['SECOND', 'PANEL'], ['SCREEN', 'CABLE'], ['JACKS', 'CABLE']].forEach((mots, i) => {
    porte(box(0.064, 0.132, 0.0015, 'black'), 1.745 - i * 0.067, 1.485, 0.0008);
    porte(etiquetteCable(api, mots), 1.745 - i * 0.067, 1.485, 0.0017);
  });

  // Bout avant (feuille 1, vue de gauche) : capot incliné de la prise de puissance CN1 et prises de service PD1 / PD2
  // sous couvercles, plaques L1 / L2.
  {
    const t = [PRISE_D[1] * -1, PRISE_D[0]];        // direction de la face inclinée
    const e1 = [PRISE_F[0] + t[0] * 0.06, PRISE_F[1] + t[1] * 0.06], e2 = [PRISE_F[0] - t[0] * 0.06, PRISE_F[1] - t[1] * 0.06];
    const pts = [[XB - 0.002, YB - 0.005], [XB + 0.08, YB - 0.005], e1, e2, [XB - 0.002, 1.805]];
    g.add(at(S.extrude(pts, 0.15, M.inox, { bevel: 0.002 }), [0, 0, PRISE_Z]));
    g.add(box(0.006, YB - 1.8, 0.17, M.inox, { r: 0.002, pos: [XB + 0.003, (YB + 1.8) / 2, PRISE_Z] }));
    // Prise : platine carrée, corps noir, bague de verrouillage, couvercle à charnière pendant sous la prise.
    const p = group();
    p.add(box(0.115, 0.006, 0.115, 'blackCast', { r: 0.004, pos: [0, 0.003, 0] }));
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.add(at(S.bolt(0.006, 0.012, 'zinc', { washer: true }), [sx * 0.044, 0.006, sz * 0.044]));
    p.add(at(S.lathe([[0, 0], [0.047, 0], [0.05, 0.02], [0.05, 0.11], [0.057, 0.115], [0.057, 0.15], [0.05, 0.155], [0.036, 0.155], [0.036, 0.12], [0, 0.12]], 'blackCast', { seg: 32 }), [0, 0.006, 0]));
    p.add(at(ring(0.06, 0.05, 0.02, 'blackCast', { seg: 32 }), [0, 0.13, 0]));
    p.add(box(0.03, 0.02, 0.02, 'blackCast', { pos: [0.06, 0.135, 0] }));
    const cov = group(at(cyl(0.062, 0.016, 'rubber', { seg: 32 }), [0, 0, -0.062]));
    cov.add(at(rod([0, 0.01, -0.12], [0, 0.01, -0.05], 0.004, M.zincJaune)));
    p.add(at(cov, [0.06, 0.15, 0], [0, 0, 1.25]));
    // Étrier de verrouillage (rouillé sur la photo).
    p.add(rod([0.05, 0.1, 0.035], [0.11, 0.19, 0.035], 0.0035, M.cuivre));
    p.add(rod([0.05, 0.1, -0.035], [0.11, 0.19, -0.035], 0.0035, M.cuivre));
    p.add(rod([0.11, 0.19, 0.035], [0.11, 0.19, -0.035], 0.0035, M.cuivre));
    p.add(at(cyl(0.006, 0.08, 'steel', { axis: 'z', seg: 10 }), [0.05, 0.1, 0]));
    g.add(at(p, [PRISE_F[0], PRISE_F[1], PRISE_Z], [0, 0, -(PI / 2 + PRISE_A)]));
    // Prises PD1 / PD2 : boîtier inox et couvercle étanche à charnière en haut.
    for (const [z, lam] of [[ZF + 0.16, ['AUXILIARY', 'MAX. 16AMP.']], [ZF + 0.061, ['LIGHT', 'MAX. 10AMP.']]]) {
      const c = group(box(0.088, 0.122, 0.03, M.inox, { r: 0.004, pos: [0, 0, 0.015] }));
      c.add(box(0.082, 0.116, 0.024, 'lightGrey', { r: 0.006, pos: [0, -0.002, 0.042] }));
      c.add(at(cyl(0.005, 0.07, 'lightGrey', { axis: 'x', seg: 10 }), [0, 0.056, 0.03]));
      bout(c, 1.47, z);
      bout(box(0.03, 0.012, 0.003, M.inox), 1.548, z, 0);
      bout(lamicoid(api, lam, 0.03, 0.012), 1.548, z, 0.0018);
    }
  }

  // Dessous : connecteurs multibroches ILME (CMS1 24 broches, CHMI1 et CJACK 16 broches) à étrier, prises M12
  // « TETER » et « GATE », conduit d'alimentation 600 V en acier galvanisé, presse-étoupes et câbles sous gaine annelée.
  {
    /** Câble sous gaine annelée, tracé assoupli (souple.js) ; un point [x, y, z, 1] est tenu par une bride. */
    const cable = (cle, pts, r, o = {}) => cableSouple(S, pts.map((p) => p.slice(0, 3)), r, { material: K.gaineNoire, cle, garde: pts.map((p, i) => (p[3] ? i : -1)).filter((i) => i >= 0), ...o });
    const ilme = (x, large) => {
      const w = large ? 0.1 : 0.075;
      g.add(box(w, 0.03, 0.05, K.ilme, { r: 0.004, pos: [x, YA - 0.015, ZF + 0.06] }));
      g.add(box(w - 0.01, 0.06, 0.045, K.ilme, { r: 0.008, pos: [x, YA - 0.06, ZF + 0.06] }));
      g.add(rod([x - w / 2 - 0.004, YA - 0.02, ZF + 0.04], [x - w / 2 - 0.004, YA - 0.06, ZF + 0.04], 0.003, 'zinc'));
      g.add(rod([x - w / 2 - 0.004, YA - 0.02, ZF + 0.08], [x - w / 2 - 0.004, YA - 0.06, ZF + 0.08], 0.003, 'zinc'));
      g.add(rod([x - w / 2 - 0.004, YA - 0.06, ZF + 0.04], [x - w / 2 - 0.004, YA - 0.06, ZF + 0.08], 0.003, 'zinc'));
      g.add(at(cyl(0.014, 0.02, 'blackCast', { seg: 16 }), [x, YA - 0.1, ZF + 0.06]));
      g.add(cable(`câble ILME ${x.toFixed(2)}`, [[x, YA - 0.105, ZF + 0.06], [x, YA - 0.15, ZF + 0.06], [x - 0.01, YA - 0.2, ZF + 0.08], [x - 0.05, YD + 0.12, ZF + 0.25], [x - 0.08, YD + 0.03, ZF + 0.45], ...toron(0.011, x > 1.76 ? 270 : x > 1.68 ? 225 : 180)], 0.011));
    };
    ilme(fx(1253), true); ilme(fx(1349), false); ilme(fx(1437), false);
    for (const z of [ZF + 0.03, ZF + 0.07]) {
      g.add(at(S.nut(0.016, 0.006, 'zinc'), [1.833, YA - 0.003, z]));
      g.add(at(cyl(0.007, 0.02, 'blackCast', { seg: 12 }), [1.833, YA - 0.016, z]));
    }
    // Conduit 2 po : manchon, coude galvanisé, câbles d'alimentation à bagues « 600 VAC » (ils passent au-dessus de
    // la tablette du garde-boue gauche et de sa joue intérieure avant de descendre dans la cassette).
    g.add(at(S.nut(0.07, 0.012, 'zinc'), [2.4, YA - 0.006, -0.88]));
    g.add(S.tube([[2.4, YA - 0.01, -0.88], [2.4, YA - 0.055, -0.88], [2.43, YA - 0.088, -0.88], [2.5, YA - 0.09, -0.88]], 0.031, 'zinc', { seg: 24, radial: 20 }));
    g.add(at(ring(0.036, 0.026, 0.02, 'zinc', { axis: 'x', seg: 20 }), [2.51, YA - 0.09, -0.88]));
    // (les trois conducteurs, écartés pour ne pas se croiser, sortent du même conduit, passent dans les bagues et rejoignent le toron du passe-tôle du plancher : leur
    // organe n'est pas lisible sur la liste des câbles, page 17 de PA-UNI)
    // (décalage de chaque conducteur selon x, y et z : le faisceau garde ses écarts quelle que soit sa direction)
    [[0, 0.008, -0.018, 315], [0, 0.008, 0.018, 45], [0.02, -0.015, 0, 0]].forEach(([dx, dy, dz, ang]) => {
      const pts = [[2.5, YA - 0.09, -0.88], [2.535, YA - 0.09, -0.88], [2.58, YA - 0.12, -0.88], [2.6, YA - 0.18, -0.86], [2.5, YD + 0.19, -0.72], [2.38, YD + 0.17, -0.6], [2.25, YD + 0.06, -0.5], [2.05, YD + 0.034, -0.42]]
        .map(([x, y, z], i) => { const k = i > 1 ? 1 : 0.65; return [x + (i > 1 ? dx : 0), y + dy * k, z + dz * k]; });
      g.add(cable(`câble 600 V ${ang}`, [...pts, ...toron(0.0095, ang)], 0.0095, { material: 'rubber', bouts: 'none' }));
    });
    g.add(bague600(api, [2.585, YA - 0.13, -0.89], [0, 0, 0.2]));
    g.add(bague600(api, [2.592, YA - 0.165, -0.862], [0, 0, 0.1]));
    // (au-dessus du garde-boue gauche, x > 2,03, les câbles passent par-dessus sa tablette, y = 1,147, et sa joue
    // intérieure, z = −0,62, avant de descendre dans la cassette)
    for (const [x, z] of [[1.55, -0.8], [1.62, -0.78], [1.7, -0.8], [1.9, -0.8], [1.96, -0.78], [2.08, -0.8], [2.16, -0.78], [2.24, -0.8]]) {
      // (le premier, x = 1,55, descend jusqu'au passe-tôle du câble W71 du moteur, x = 1,45, z = −0,33)
      if (x === 1.55) { g.add(cable('câble W71', [[x, YA - 0.002, z], [x, YA - 0.045, z], [x, YA - 0.12, z + 0.01], [x - 0.04, YD + 0.14, z + 0.22], [x - 0.09, YD + 0.06, -0.37], [1.45, YD + 0.06, -0.33], [1.45, YD + 0.012, -0.33]], 0.0095)); continue; }
      const cab = (pts, r = 0.0095) => g.add(cable(`câble armoire ${x}`, [[x, YA - 0.002, z], [x, YA - 0.045, z], ...pts], r)); // (sort d'aplomb de son presse-étoupe)
      // W63 / W64 (plan PA-UNI p. 17) : vers les coudes des conduits sous le transformateur TX1, sous le longeron bas
      // du châssis et entre les pieds du transformateur.
      if (x === 1.62) { cab([[x, 1.32, z + 0.005], [1.58, 1.268, -0.72], [1.5, 1.21, -0.62], [1.42, 1.19, -0.56], [1.365, 1.198, -0.545], [1.358, 1.226, -0.54], [TX.x0 - 0.005, TX.y0 - 0.062, -0.54]], 0.012); continue; }
      if (x === 1.7) { cab([[x, 1.32, z + 0.005], [1.66, 1.275, -0.73], [1.555, 1.24, -0.58], [1.47, 1.195, -0.43], [1.415, 1.19, -0.405], [1.365, 1.198, -0.395], [1.358, 1.226, -0.39], [TX.x0 - 0.005, TX.y0 - 0.062, -0.39]], 0.012); continue; }
      // W3 + W4 (ventilateurs 1 et 2 du refroidisseur) : derrière le coffret, au-dessus des organes du milieu de la
      // cassette, jusqu'au bout de la gaine des deux câbles de moteur le long de la potence (refroidisseur.js).
      // (il passe au-dessus du transformateur et court sur le chant haut de la plaque noire des distributeurs, x = 1,605,
      // y = 1,80, tenu par trois brides, avant de rejoindre la potence)
      if (x === 1.96) {
        cab([[x, 1.3, z + 0.005], [1.965, 1.29, -0.69], [1.97, 1.32, -0.65], [1.97, 1.6, -0.645], [1.85, 1.83, -0.5], [1.66, 1.83, -0.34], [PL.x + 0.005, PL.y1 + 0.008, -0.27], ...[-0.2, 0, 0.2].map((zb) => [PL.x + 0.005, PL.y1 + 0.008, zb, 1]),
          [PL.x + 0.005, PL.y1 + 0.008, 0.25], [1.66, 1.81, 0.36], [1.75, 1.79, 0.5], [1.88, 1.72, 0.65], [1.95, 1.7, 0.69]], 0.008);
        for (const zb of [-0.2, 0.0, 0.2]) bride([PL.x + 0.005, PL.y1 + 0.008, zb], 'z', 0.008, [0, -1, 0]);
        continue;
      }
      // W9, W10, W11 (WATER PUMP, WATER RELEASE, MUD MIXER) : vers les bobines des trois cartouches du bloc 32, sur le
      // plancher, entre le passe-tôle du toron et le poteau de la plaque, puis sous le bloc.
      const bob = { 1.9: 0, 2.08: 1, 2.16: 2 }[x];
      if (bob !== undefined) {
        const dy = bob * 0.022, zb = B3.z0 + (bob + 0.5) * ((B3.z1 - B3.z0) / B3.n), xc = (B3.x0 + B3.x1) / 2;
        const debut = x > 2.0 ? [[x - 0.02, 1.175, -0.65], [x - 0.03, 1.167, -0.607], [x - 0.07, 1.14 + dy, -0.56], [1.88, 1.165 + dy, -0.45]]
          : [[x, YA - 0.12, z + 0.01], [1.86, 1.17, -0.6]];
        cab([...debut, [1.79, 1.168 + dy, -0.33], [1.72, 1.165 + dy, -0.2], [1.685, 1.165 + dy, -0.1 + bob * 0.03], [1.625, 1.2 + dy, bob * 0.05], [1.58, 1.255, zb], [xc - 0.01, 1.37, zb], [xc - 0.01, B3.y0 - 0.082, zb]], 0.0095);
        continue;
      }
      // W16 (chargeur Scanreco) : sous le coffret vers l'avant, entre le bout de l'armoire et le poteau du châssis,
      // à travers la cassette au-dessus des faisceaux, puis sur la tablette du garde-boue droit jusqu'au presse-étoupe
      // sous la boîte du chargeur (refroidisseur.js) ; repère jaune « W16 » sur la tablette.
      if (x === 2.24) {
        // (le long du bord extérieur de la tablette du garde-boue gauche, sur la traverse avant du châssis de la cassette,
        // x = 2,90, puis sur la tablette droite ; brides sur la tablette et sur la traverse)
        const yt = 1.147 + 0.009, yv = YD - 0.07 + 0.009;
        cab([[x, 1.3, -0.82], [2.3, 1.2, -0.9], [2.4, yt, -0.955], [2.55, yt, -0.955, 1], [2.75, yt, -0.955, 1], [2.88, yt, -0.955], [2.95, yt + 0.002, -0.85], [2.935, yt + 0.004, -0.66], [2.915, 1.08, -0.6], [2.9, 0.98, -0.55],
          [2.9, yv, -0.42], [2.9, yv, -0.3, 1], [2.9, yv, 0, 1], [2.9, yv, 0.3, 1], [2.9, yv, 0.42], [2.9, 0.98, 0.55], [2.915, 1.08, 0.6], [2.92, yt + 0.008, 0.66], [2.8, yt + 0.012, 0.78], [2.6, 1.172, 0.88],
          [2.5, 1.172, 0.91], [2.35, 1.172, 0.91], [2.35, 1.2, 0.95], [2.35, 1.238, 0.964]], 0.008);
        for (const xb of [2.55, 2.75]) bride([xb, yt, -0.955], 'x', 0.008, [0, -1, 0]);
        for (const zb of [-0.3, 0.0, 0.3]) bride([2.9, yv, zb], 'z', 0.008, [0, -1, 0]);
        continue;
      }
    }
  }

  // Châssis-support gris foncé (tube carré) : poteaux aux deux bouts derrière les coffrets, longerons haut et bas,
  // bras sous les coffrets, traverses du toit.
  {
    const T = 0.04, yT = YB + 0.055;
    // (le poteau avant, au-dessus de la roue avant gauche, repose sur la tablette du garde-boue, dessus y = 1,154)
    for (const x of [XA - 0.045, XB + 0.1]) {
      const y0 = x > 2.03 ? 1.154 : YD;
      g.add(box(T, yT - y0, T, M.gris, { pos: [x, (yT + y0) / 2, ZC] }));
      g.add(box(0.1, 0.008, 0.1, M.gris, { pos: [x, y0 + 0.004, ZC] }));
      g.add(box(T, T, ZC - ZF + 0.06, M.gris, { pos: [x, yT - 0.02, (ZC + ZF - 0.06) / 2] }));
    }
    g.add(box(XB + 0.1 - XA + 0.045 + T, T, T, M.gris, { pos: [(XA + XB + 0.055) / 2, yT - 0.02, ZC] }));
    g.add(box(XB + 0.1 - XA + 0.045 + T, T, T, M.gris, { pos: [(XA + XB + 0.055) / 2, YA - 0.02, ZC] }));
    for (const x of [XA + 0.03, XM, XB - 0.03]) {
      g.add(box(T * 0.8, T, ZC - ZF + 0.01, M.gris, { pos: [x, YA - 0.02, (ZC + ZF) / 2 - 0.005] }));
    }
    // Jambes de force sous les bras, jusqu'au plancher.
    for (const x of [XA + 0.2, XB - 0.2]) { const y0 = x > 2.03 ? 1.154 : YD; g.add(box(T, YA - 0.04 - y0, T, M.gris, { pos: [x, (YA - 0.04 + y0) / 2, ZC] })); }
  }

  // Toit gris foncé débordant, légèrement incliné vers l'extérieur, bord avant roulé.
  {
    const L = 1.36, W = 0.48;
    const t = group(box(L, 0.006, W, K.toit, { r: 0.002 }));
    t.add(at(cyl(0.011, L, K.toit, { axis: 'x', seg: 16 }), [0, -0.006, -W / 2]));
    t.add(box(L, 0.03, 0.005, K.toit, { pos: [0, -0.015, W / 2] }));
    for (const sx of [-1, 1]) t.add(box(0.005, 0.025, W, K.toit, { pos: [sx * L / 2, -0.012, 0] }));
    g.add(at(t, [(XA + XB) / 2 + 0.04, YB + 0.082, -0.83], [-0.05, 0, 0]));
  }

  // Récepteur de la télécommande : boîtier inox à porte (charnière piano, loquet), antenne, connecteur, poteau gris.
  {
    const { x, y, z, w, h, d } = REC;
    const zp = z - d / 2;
    g.add(box(w, h, d - 0.016, M.inox, { r: 0.006, pos: [x, y, z + 0.008] }));
    g.add(box(w - 0.006, h - 0.006, 0.014, M.inox, { r: 0.004, pos: [x, y, zp + 0.007] }));
    g.add(box(w - 0.004, h - 0.004, 0.004, 'rubber', { pos: [x, y, zp + 0.016] }));
    g.add(at(cyl(0.005, h - 0.02, M.inox, { axis: 'y', seg: 12 }), [x - w / 2 - 0.002, y, zp + 0.004]));
    // Loquet à étrier sur le dessus.
    g.add(box(0.035, 0.012, 0.02, 'zinc', { pos: [x + 0.06, y + h / 2 + 0.006, zp + 0.025] }));
    g.add(at(S.torus(0.012, 0.002, 'zinc', { axis: 'x' }), [x + 0.06, y + h / 2 - 0.004, zp - 0.002]));
    g.add(box(0.02, 0.01, 0.004, 'zinc', { pos: [x + 0.06, y + h / 2 - 0.02, zp - 0.001] }));
    // Antenne courte et connecteur multibroches gris sur le dessus.
    g.add(at(S.nut(0.016, 0.008, 'zinc'), [x - 0.09, y + h / 2 + 0.004, z]));
    g.add(at(cyl(0.007, 0.12, 'plastic', { seg: 12 }), [x - 0.09, y + h / 2 + 0.068, z]));
    g.add(at(S.ball(0.008, 'plastic'), [x - 0.09, y + h / 2 + 0.128, z]));
    g.add(box(0.05, 0.03, 0.045, K.ilme, { r: 0.004, pos: [x + 0.08, y + h / 2 + 0.015, z] }));
    g.add(box(0.045, 0.04, 0.04, K.ilme, { r: 0.008, pos: [x + 0.08, y + h / 2 + 0.05, z] }));
    // (le câble descend derrière le boîtier, devant les flasques de la tour du bras)
    g.add(cableSouple(S, [[x + 0.105, y + h / 2 + 0.05, z], [x + 0.125, y + h / 2 + 0.05, z], [x + 0.14, y + h / 2 + 0.035, z + 0.08], [x + 0.15, y + 0.08, z + 0.11], [x + 0.15, y - 0.1, z + 0.13], [x + 0.1, y - 0.4, z + 0.14], [x + 0.08, 1.2, z + 0.13], [2.6, 1.15, -0.25], [2.1, YD + 0.03, -0.2], ...toron(0.006, 90)], 0.006, { cle: 'câble récepteur' }));
    // Poteau gris et platine sous le boîtier.
    g.add(box(0.2, 0.008, 0.14, M.gris, { pos: [x, y - h / 2 - 0.004, z] }));
    g.add(box(0.05, y - h / 2 - 0.008 - (RAIL + 0.08), 0.05, M.gris, { pos: [x, (y - h / 2 - 0.008 + RAIL + 0.08) / 2, z + 0.02] }));
    for (const s of [-1, 1]) g.add(at(S.extrude([[0, 0], [0.06, 0], [0, -0.08]], 0.006, M.gris), [x + s * 0.025, y - h / 2 - 0.008, z + 0.02], [0, s > 0 ? 0 : PI, 0]));
  }

  // Transformateur HPS 5 kVA (TX2), boîte grise derrière l'armoire : oreilles de levage, étiquette, coudes de
  // conduit dessous, tablette et pieds.
  {
    const { x0, x1, z0, z1, y0, y1 } = TX;
    const xc = (x0 + x1) / 2, zc = (z0 + z1) / 2;
    g.add(box(x1 - x0, y1 - y0, z1 - z0, K.gris, { r: 0.006, pos: [xc, (y0 + y1) / 2, zc] }));
    g.add(box(0.004, y1 - y0 - 0.04, z1 - z0 - 0.03, K.gris, { r: 0.002, pos: [x0 - 0.002, (y0 + y1) / 2, zc] }));
    for (const [y, s] of [[y1, 1], [y0, -1]]) {
      g.add(at(S.extrude([[-0.04, 0], [0.04, 0], [0.03, 0.06], [-0.03, 0.06]], 0.004, K.gris, { holes: [[0, 0.033, 0.016]] }), [xc + 0.03, y, z0 + 0.07], [s > 0 ? 0 : PI, PI / 2, 0]));
    }
    g.add(at(etiquette(api, 'tx', 0.14, 0.05, [560, 200], (c, W, H) => {
      c.fillStyle = '#f4f4f2'; c.fillRect(0, 0, W, H);
      ecrit(c, 'Made in CAN', 70, 26, 22, 120, '#222', 400);
      for (let i = 0; i < 70; i++) { c.fillStyle = '#111'; const xx = 30 + i * 5.2; c.fillRect(xx, 50, (i * 7) % 3 + 1, 60); }
      ecrit(c, 'AB00725877', 140, 150, 40, 240, '#111', 400);
      ecrit(c, 'F19K', 470, 150, 40, 100, '#111', 400);
    }, 'white'), [x0 - 0.0045, y1 - 0.14, zc + 0.02], [0, -PI / 2, 0]));
    for (const z of [-0.54, -0.39]) {
      g.add(at(S.nut(0.045, 0.01, 'zinc'), [x0 + 0.05, y0 - 0.005, z]));
      g.add(S.tube([[x0 + 0.05, y0 - 0.01, z], [x0 + 0.05, y0 - 0.04, z], [x0 + 0.03, y0 - 0.06, z], [x0 - 0.005, y0 - 0.062, z]], 0.02, 'zinc', { seg: 16, radial: 16 }));
      // (au bout du coude : câbles W63 / W64 venus de l'armoire, tracés avec les câbles du dessous des coffrets)
      g.add(bague600(api, [x0 - 0.04, y0 - 0.14, z], [0, -PI / 2, 0]));
    }
    g.add(box(x1 - x0 + 0.02, 0.008, z1 - z0 + 0.02, M.gris, { pos: [xc, y0 - 0.004, zc] }));
    for (const z of [z0 + 0.03, z1 - 0.03]) g.add(box(0.04, y0 - 0.008 - YD, 0.04, M.gris, { pos: [x1 - 0.04, (y0 - 0.008 + YD) / 2, z] }));
  }

  return g;
}

// ------------------------------------------------------------------ 11 — distributeurs

export function distributeurs(api) {
  const { S } = api;
  const { at, group, box, cyl, rod } = S;
  const K = mats();
  const g = group();
  const raccord = (d, len, axe, pos) => {
    if (axe === '-z') return at(group(S.fitting(d, len, 'zinc', { axis: 'z' })), pos, [0, PI, 0]);
    return at(S.fitting(d, len, 'zinc', { axis: axe }), pos);
  };

  // Banc de positionnement à sept tiroirs à commande électrique (repère 16 du plan hydraulique) sur la dalle du bras :
  // pattes de fixation, plaque d'entrée P / T avec bloc de réglage, sept sections, plaque d'extrémité, tirants.
  {
    const { x0, xe, x1, y0, y1, h, z0, z1, pas, n } = BANC;
    const zm = (z0 + z1) / 2, ym = (y0 + y1) / 2;
    for (const x of [x0 + 0.012, x1 + 0.012]) {
      g.add(box(0.03, 0.004, z1 - z0 + 0.05, 'zinc', { pos: [x, YS + 0.002, zm] }));
      g.add(box(0.03, 0.03, 0.004, 'zinc', { pos: [x, YS + 0.017, z1 + 0.023] }));
      g.add(at(S.bolt(0.012, 0.03, M.zincJaune, { washer: true }), [x, YS + 0.004, z1 + 0.012]));
      g.add(at(S.bolt(0.012, 0.03, M.zincJaune, { washer: true }), [x, YS + 0.004, z0 - 0.012]));
    }
    // Plaque d'entrée (alu) et bloc de réglage en alu sur le dessus, vis de réglage vers la droite.
    g.add(box(xe - x0, h + 0.008, z1 - z0 + 0.006, M.alu, { r: 0.003, pos: [(x0 + xe) / 2, ym, zm] }));
    g.add(box(0.045, 0.05, 0.05, M.alu, { r: 0.003, pos: [x0 + 0.03, y1 + 0.029, zm] }));
    g.add(at(S.nut(0.02, 0.008, 'zinc', { axis: 'z' }), [x0 + 0.03, y1 + 0.03, zm + 0.029]));
    g.add(at(cyl(0.006, 0.02, 'zinc', { axis: 'z', seg: 12 }), [x0 + 0.03, y1 + 0.03, zm + 0.04]));
    g.add(at(cyl(0.004, 0.003, 'blackCast', { axis: 'z', seg: 10 }), [x0 + 0.018, y1 + 0.015, zm + 0.026]));
    // (pilotage LS, pression P et retour T du banc : vers la cassette dans la gaine spiralée qui arrive derrière la tour,
    // boyaux.js)
    // Sections : corps zingué, bobine noire à écrou laiton vers la droite, connecteur et câble tressé dessous,
    // orifice A sur le dessus, B au dos.
    const corps = [], bobines = [], ecrous = [], connecteurs = [];
    for (let k = 0; k < n; k++) {
      const x = xTiroir(k);
      corps.push(box(pas - 0.0015, h, z1 - z0, 'zinc', { r: 0.002, pos: [x, ym, zm] }));
      bobines.push(at(cyl(0.019, 0.034, 'plastic', { axis: 'z', seg: 24 }), [x, y0 + 0.042, z1 + 0.017]));
      bobines.push(at(S.torus(0.017, 0.0025, 'plastic', { axis: 'z' }), [x, y0 + 0.042, z1 + 0.034]));
      ecrous.push(at(cyl(0.0095, 0.004, 'brass', { axis: 'z', seg: 16 }), [x, y0 + 0.042, z1 + 0.036]));
      ecrous.push(at(S.nut(0.008, 0.004, 'brass', { axis: 'z' }), [x, y0 + 0.042, z1 + 0.04]));
      connecteurs.push(box(0.022, 0.022, 0.026, 'plastic', { r: 0.003, pos: [x, y0 + 0.006, z1 + 0.014] }));
      g.add(S.tube([[x, y0 - 0.006, z1 + 0.014], [x + 0.008, YS + 0.006, z1 + 0.006], [x + 0.03, YS + 0.006, zm], [x + 0.05, YS + 0.01, z0 - 0.01]], 0.0045, 'black', { seg: 16, radial: 8 }));
    }
    g.add(S.merged(corps, 'zinc'), S.merged(bobines, 'plastic'), S.merged(ecrous, 'brass'), S.merged(connecteurs, 'plastic'));
    // Plaque d'extrémité, écrous des tirants aux deux bouts.
    g.add(box(0.025, h + 0.008, z1 - z0 + 0.006, 'blackCast', { r: 0.003, pos: [x1 + 0.0125, ym, zm] }));
    const tir = [];
    for (const [y, z] of [[y0 + 0.012, z0 + 0.012], [y1 - 0.012, z0 + 0.012], [y0 + 0.012, z1 - 0.012], [y1 - 0.012, z1 - 0.012]]) {
      tir.push(at(S.nut(0.014, 0.008, 'zinc', { axis: 'x' }), [x1 + 0.029, y, z]));
      tir.push(at(S.nut(0.014, 0.008, 'zinc', { axis: 'x' }), [x0 - 0.004, y, z]));
    }
    g.add(S.merged(tir, 'zinc'));
    // Conduites bleues de pilotage (photos ph13 / ph16) : elles sortent de la gaine spiralée qui arrive de la cassette
    // derrière la tour du bras, se posent sur la dalle et longent le banc vers l'avant (juste derrière ses pattes),
    // passent l'arête avant de la dalle et redescendent dans le paquet des boyaux du banc qui pend vers la tête, où un
    // lien de serrage les tient (leur organe d'arrivée n'est lisible ni sur les photos ni sur le plan hydraulique).
    const yb = YS + 0.0055;
    for (let k = 0; k < 3; k++) {
      const dz = k * 0.012;
      // (à gauche de la semelle du support de transport du mât, P004 repère 8 : x 3,15 à 3,35, z 0,21 à 0,41)
      g.add(S.tube([[3.03, YD + 0.318, 0.21 + k * 0.009], [3.1, YD + 0.275, 0.19 + dz], [3.16, yb + 0.003, 0.176 + dz], [3.36, yb, 0.176 + dz],
        [3.5, yb, 0.33 + dz], [3.56, yb, 0.395 + dz], [3.85, yb, 0.395 + dz], [4.06, yb, 0.3 + dz], [4.15, yb, 0.22 + dz], [4.19, YS - 0.012, 0.205 + dz], [4.235, 1.18, 0.2 + dz],
        [4.272, 1.14, 0.19 + dz], [4.29, 1.1, 0.178 + dz], [4.31, 1.067, 0.162 + dz], [4.338, 1.025, 0.142 + dz], [4.37, 0.983, 0.112 + dz], [4.402, 0.943, 0.077 + dz]], 0.005, 'bleuRoi', { seg: 90, radial: 8, ends: 'none' }));
    }
    // Lien de serrage noir autour des deux boyaux du tiroir 2 (boyaux.js) et des trois conduites bleues.
    {
      const d = new THREE.Vector3(0.07, -0.078, -0.073).normalize();
      const e1 = new THREE.Vector3(0, 0, 1).addScaledVector(d, -d.z).normalize();
      const e2 = new THREE.Vector3().crossVectors(e1, d);
      const anneau = S.ring(1.04, 1, 0.009, 'plastic', { seg: 28 });
      anneau.scale.set(0.045, 1, 0.017);
      const lien = group(anneau, at(box(0.01, 0.009, 0.008, 'plastic'), [0.051, 0, 0]));
      lien.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(e1, d, e2));
      lien.position.set(4.402, 0.943, 0.062);
      g.add(lien);
    }
  }

  // Plaque noire au centre de la cassette (face équipée vers le moteur) sur deux poteaux gris.
  {
    g.add(toleZY(api, [[PL.z0, PL.y0], [-0.26, PL.y0], [-0.26, YD + 0.2], [-0.06, YD + 0.2], [-0.06, PL.y0], [PL.z1, PL.y0], [PL.z1, PL.y1], [PL.z0, PL.y1]], PL.t, PL.x + PL.t / 2, M.noirMat));
    for (const z of [-0.2, 0.18]) g.add(box(0.05, PL.y0 + 0.1 - YD, 0.05, M.gris, { pos: [PL.x + PL.t + 0.025, (PL.y0 + 0.1 + YD) / 2, z] }));
    const vis = [];
    for (const [z, y] of [[-0.04, PL.y1 - 0.12], [-0.04, PL.y0 + 0.07], [0.215, PL.y1 - 0.06], [-0.15, YD + 0.24], [-0.17, YD + 0.24]]) vis.push(at(S.bolt(0.01, 0.025, 'zinc', { axis: '-x', washer: true }), [PL.x - 0.001, y, z]));
    g.add(S.merged(vis, 'zinc'));
  }

  // Distributeur des pattes (repère 6, quatre tiroirs S24 à S31) : pile verticale d'électrodistributeurs D03,
  // deux bobines par tiroir, embase P / T en alu, chapeau et équerre de fixation.
  {
    const { z, x0, x1, yb, ys, pas, n } = PAT;
    const xc = (x0 + x1) / 2, w = 0.07;
    g.add(box(x1 - x0 + 0.01, ys - yb, w + 0.02, M.alu, { r: 0.004, pos: [xc, (yb + ys) / 2, z] }));
    g.add(box(x1 - x0, 0.04, w, 'blackCast', { r: 0.003, pos: [xc, ys + n * pas + 0.02, z] }));
    g.add(box(0.05, 0.004, 0.08, 'zinc', { pos: [xc + 0.01, ys + n * pas + 0.042, z] }));
    g.add(box(0.004, 0.05, 0.08, 'zinc', { pos: [PL.x - 0.002, ys + n * pas + 0.065, z] }));
    for (const dz of [-0.025, 0.025]) g.add(at(S.bolt(0.008, 0.02, M.zincJaune, { axis: '-x', washer: true }), [PL.x - 0.004, ys + n * pas + 0.075, z + dz]));
    const corps = [], bob = [], noir = [], bleu = [];
    for (let k = 0; k < n; k++) {
      const y = ySection(k);
      corps.push(box(x1 - x0, pas - 0.002, w, 'zinc', { r: 0.002, pos: [xc, y, z] }));
      bleu.push(box(0.001, 0.008, 0.03, 'bleuRoi', { pos: [x0 - 0.0005, y + 0.017, z] }));
      for (const s of [-1, 1]) {
        const zb = z + s * (w / 2 + 0.026);
        bob.push(at(cyl(0.019, 0.05, 'steel', { axis: 'z', seg: 24 }), [xc, y, zb]));
        noir.push(at(cyl(0.017, 0.014, 'plastic', { axis: 'z', seg: 16 }), [xc, y, z + s * (w / 2 + 0.058)]));
        noir.push(box(0.03, 0.026, 0.028, 'plastic', { r: 0.003, pos: [xc - 0.03, y, zb] }));
        // (fil surmoulé dans sa fiche ; les quatre fils d'un côté entrent dans le même manchon moulé)
        g.add(cableSouple(S, [[xc - 0.042, y, zb], [xc - 0.056, y, zb], [xc - 0.066, y - 0.012, zb + s * 0.02], [xc - 0.055, y - 0.05, z + s * 0.125], [xc - 0.02 + (k % 2 ? 0.006 : -0.006), YD + 0.45, z + s * 0.14 + (k > 1 ? 0.006 : -0.006)], [xc - 0.02 + (k % 2 ? 0.006 : -0.006), YD + 0.415, z + s * 0.14 + (k > 1 ? 0.006 : -0.006)]], 0.0045, { material: K.gaineNoire, bouts: 'none', cle: `bobine ${k + 1} ${s > 0 ? 'd' : 'g'}` }));
      }
      // Orifices A / B de face, flexibles sous gaine textile vers le bas.
      for (const [j, dz] of [[0, -0.016], [1, 0.016]]) {
        g.add(tuyau(prise([x0, y, z + dz * 1.05], [-1, 0, 0]), prise([1.8, YD + 0.047 + (k - 1.5) * 0.012, -0.076 + (j - 0.5) * 0.022], [-0.95, 0, -0.3]),
          [[x0 - 0.1 - k * 0.012, y - 0.05, z + dz * 1.2], [x0 - 0.115 - k * 0.012, YD + 0.25, z - 0.03 + j * 0.03 + k * 0.006], [x0 - 0.03, YD + 0.04 + k * 0.004, z - 0.02 + k * 0.01]], 0.0105, { nom: `pattes ${k + 1}${'AB'[j]}`, optB: null }));
      }
    }
    // Câbles des huit bobines : quatre par côté, réunis dans un manchon moulé, puis un seul câble jusqu'au passe-tôle du
    // toron de l'armoire (S24 à S31, plan P002).
    for (const s of [-1, 1]) {
      const m = [xc - 0.02, YD + 0.4, z + s * 0.14];
      g.add(at(cyl(0.015, 0.04, 'rubber', { seg: 16 }), m));
      g.add(cableSouple(S, [[m[0], m[1] - 0.015, m[2]], [m[0], m[1] - 0.06, m[2]], [m[0] + 0.02, YD + 0.2, m[2] - s * 0.01], [m[0] + 0.08, YD + 0.09, s > 0 ? -0.12 : -0.3], [TORON.x - 0.06, YD + 0.05, TORON.z + s * 0.025], [TORON.x - 0.01, YD + 0.034, TORON.z + s * 0.01], [TORON.x - 0.01, YD - 0.012, TORON.z + s * 0.01]], 0.0085, { material: K.gaineNoire, bouts: 'none', cle: `câble des bobines ${s > 0 ? 'd' : 'g'}` }));
    }
    g.add(S.merged(corps, 'zinc'), S.merged(bob, 'steel'), S.merged(noir, 'plastic'), S.merged(bleu, 'bleuRoi'));
    // (pression P et retour T sous l'embase : en parallèle avec le banc de positionnement, plan P002 ; boyaux.js)
  }

  // Bloc noir à trois sections à droite de la plaque : orifices de face, cartouches dessous, bloc de réglage en alu
  // et prise de pression sur le dessus, entrée P / T sur le flanc droit.
  {
    const { z0, z1, x0, x1, y0, y1, n } = B3;
    const xc = (x0 + x1) / 2, ym = (y0 + y1) / 2, ws = (z1 - z0) / n;
    const corps = [], acier = [];
    for (let k = 0; k < n; k++) {
      const z = zB3(k);
      corps.push(box(x1 - x0, y1 - y0, ws - 0.002, 'blackCast', { r: 0.003, pos: [xc, ym, z] }));
      acier.push(at(cyl(0.013, 0.06, 'steel', { seg: 16 }), [xc - 0.01, y0 - 0.03, z]));
      corps.push(box(0.024, 0.022, 0.024, 'plastic', { r: 0.003, pos: [xc - 0.01, y0 - 0.071, z] }));
      // (câble de bobine : W9 / W10 / W11 venus de l'armoire, tracés dans panneau())
      acier.push(at(S.nut(0.024, 0.008, 'steel', { axis: '-x' }), [x0, y0 + 0.05, z]));
      // Orifices A des sections 1 et 2 : moteur hydraulique de la triplex (plan, ph24 ; boyaux.js) ; section 3 :
      // vers l'entrée P du banc de positionnement, sur le bras, dans la gaine (boyaux.js).
    }
    // Section 3 (valves d'eau 19 et 35 du plan, qu'aucune photo ne montre) : son orifice A finit par un bouchon.
    acier.push(at(S.nut(0.024, 0.009, 'steel', { axis: '-x' }), [x0 - 0.0045, y0 + 0.11, zB3(2)]), at(S.nut(0.012, 0.012, 'steel', { axis: '-x' }), [x0 - 0.014, y0 + 0.11, zB3(2)]));
    g.add(S.merged(corps, 'blackCast'), S.merged(acier, 'steel'));
    g.add(box(0.06, 0.07, 0.06, M.alu, { r: 0.003, pos: [xc, y1 + 0.035, z0 + 0.05] }));
    // (prise LS sur le flanc de ce bloc : pilotage de la pompe 44, boyaux.js)
    for (const z of [z0 + 0.13, z0 + 0.17]) {
      g.add(at(S.nut(0.022, 0.01, 'blackCast'), [xc, y1 + 0.005, z]));
      g.add(at(cyl(0.009, 0.035, 'blackCast', { seg: 14 }), [xc, y1 + 0.027, z]));
    }
    // (entrée P, en haut, et retour T, en bas, sur le flanc droit : boyaux.js)
    for (const [y, z] of [[y1 - 0.02, z0 + 0.01], [y0 + 0.02, z1 - 0.01]]) g.add(at(S.bolt(0.01, 0.03, 'zinc', { axis: '-x', washer: true }), [x0 - 0.001, y, z]));
  }

  // Gaines spiralées qui emportent les flexibles de la plaque vers l'avant, au ras du plancher.
  // (posées sur le plancher, puis au-dessus de la dalle du bras : leur axe reste à un rayon au moins du dessus)
  g.add(gaine(api, GAINES.pattes, 0.04), gaine(api, GAINES.banc, 0.035));

  return g;
}
