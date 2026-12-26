// Tête du tube intérieur du carottier à câble (head assembly : le « backend » des foreurs), vue de près et en coupe
// dans le panneau « Coupe du trou » : comment elle travaille pendant le cycle.
//
// Les pièces sont celles du Catalogue équipement 3D (Epiroc, Core Drilling Tools — In-The-Hole) : tête Excore B
// (page 10) ou N (page 22), refaite aux cotes relevées sur ces planches (tete-vraie.js), carottier Excore (pages 9 et 21 :
// bague d'appui, tube extérieur, raccords, tige, tube intérieur) et overshot de sécurité Excore II (pages 17 et 32). Les noms
// affichés sont en français, avec le nom anglais de la liste du catalogue entre parenthèses.
//
// Mouvements (d'après la vidéo Fordia « Core barrel », youtube 6g5S1yaBsAY) :
//   - tube plein : la carotte pousse le bouchon et le tube intérieur vers le haut ; le boîtier des roulements écrase les
//     soupapes d'arrêt (shut-off valves) contre la collerette de la broche, elles gonflent et ferment le passage de l'eau ;
//   - fin de passe : les tiges montent, le tube retenu par la carotte reste ; les soupapes se rouvrent, le ressort de
//     compression s'écrase jusqu'à ce que le tube s'appuie dans la couronne, puis la carotte casse ;
//   - l'overshot descend, ses cliquets de levage (lifting dogs) passent sur la tête de la lance et se referment
//     dessous ; il tire : la lance, la douille de rétraction et le piston des verrous (liés par la goupille du milieu,
//     qui glisse dans la lumière du col) montent ensemble, et les fenêtres de la douille replient les verrous ; la tête
//     quitte la bague d'appui et remonte ;
//   - tube vide pompé : la bille est sur la bague indicatrice (la tête pousse comme un piston), les verrous frottent
//     dans les tiges ; posé, la pression pousse la bille à travers la bague (coup de pression), les verrous s'ouvrent
//     sous le raccord de verrouillage.
// Adaptations pour l'animation, valeurs non validées (pas de plan du fabricant) : course des soupapes 6 mm, course du
// ressort 6 mm, tiges levées de 30 mm en fin de passe, course de la douille et du piston (tete-vraie.js) ; le
// raccord de verrouillage du catalogue est placé juste au-dessus du bec des verrous et le raccord adaptateur a un
// logement (recess) sous lui, pour que les verrous aient où s'ouvrir ; ressorts étirés jusqu'aux pièces qui les
// touchent.
//
// Repère du groupe rendu (groupe) : axe du trou le long de X, collet vers −X, couronne vers +X ; x = 0 au haut de la
// bague d'appui (appui de l'épaulement). On garde la moitié arrière (z ≤ 0, plan de coupe du catalogue) ; les tranches
// coupées sont hachurées comme dans le catalogue.
import { libererScene } from './liberer-scene.js';
import * as THREE from 'three';
import { buildProcedural } from '../viewer/assembly.js';
import { creerVerre } from './coupe-verre.js';
import { creerReel, modelesFins } from './tete-reel.js';
import { asseoirBille, placeAssise, cheminBille, cotesIndicateur, creerBagueSouple } from './tete-bille.js';
import { COUPS, avanceReglage, eclatVerrous, ecraseRessort, ecraseSoupapes, jourCasse, pousseVerrous, redescente, SERRE, tireDouille } from './coupe-coups.js';
import { sectionPlane, PAS_HACHURES } from '../viewer/materials.js';
import * as S from '../viewer/shapes.js';
import { lisereBouge, geometrieAretes, REMPLI_BOUGE_TETE, LISERE_TRAIT, LARGEUR_TRAIT, TRAIT_PX } from './lisere.js';
import { construireEauTete } from './eau-tete.js';
import { GOUTTE } from './eau-front.js'; // (chapitre 4)
import { matiereCarotte, geometrieCarotte, poserGranite } from './coupe-lithologie.js';
import { POSE } from './pression-eau.js';
import { SIZES } from '../models/epiroc-ith/common.js';
import { P009, P021 } from '../models/epiroc-ith/barrels.js';
import { P010, P022, profilLance, DESSOUS_LANCE } from '../models/epiroc-ith/heads.js';
import { P017, P032, CLIQUET } from '../models/epiroc-ith/overshots.js';
import { teteVraie, profilLanceVraie } from './tete-vraie.js';
import { overshotVrai } from './overshot-vrai.js';
import { page, forcer } from './tete-etale.js'; // (construction étalée : un « yield » rend la main au navigateur)
import { placer } from './coupe-places.js';

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const entre = (k, a, b) => lisse((k - a) / (b - a));
const mix = (a, b, k) => a + (b - a) * k;
const PIN = 0.025; // longueur des filets mâles des raccords (barrels.js)

// Pages du catalogue et repères de leurs listes (rôle → repère).
const PAGES = {
  BQ: {
    taille: 'B', carottier: 'P009', tete: 'P010', overshot: 'P017', d: 0.04, // d : diamètre de la barre de charge de l'overshot (overshots.js)
    T: { lance: '1', goupilleLance: '2', ressortCran: '3', cran: '4', baseLance: '5', douille: '6', goupilleDouille: '7', goupillesDouille: '8', vis: '9', guide: '10', ressortPiston: '11', piston: '12', corpsHaut: '13', verrous: '14', axesVerrous: '15', indicatrice: '16', epaulement: '17', bille: '18', corpsBas: '19', ecrou: '20', broche: '21', soupapes: '22', rondelles: '23', butees: ['24', '26'], boitier: '25', ressort: '27', ecrouBas: '28', bouchon: '29', graisseur: '30' },
    // coques : pièces de l'overshot qui en entourent d'autres (tête, manchons, tube du coulisseau)
    O: { cliquets: '19', axe: '16', ressort: '12', manchon: '9', coques: ['15', '13', '9', '8', '18'] },
    // bas du carottier (page 9) : couronne, alésoir, stabilisateur, arrêtoir, arrache-carotte et son boîtier
    bas: { couronne: 'Bit', alesoir: 'Rshell', stabilisateur: '13', arretoir: '14', arrache: '15', boitier: '16' },
    pages: 'tête page 10, carottier page 9, overshot page 17',
  },
  NQ: {
    taille: 'N', carottier: 'P021', tete: 'P022', overshot: 'P032', d: 0.05,
    T: { lance: '1', goupilleLance: '2', ressortCran: '3', cran: '4', baseLance: '5', douille: '6', goupilleDouille: '7', goupillesDouille: '8', goupilleBase: '9', vis: '10', guide: '11', ressortPiston: '12', piston: '13', corpsHaut: '14', verrous: '15', axesVerrous: '16', indicatrice: '17', epaulement: '18', bille: '19', corpsBas: '20', ecrou: '21', broche: '22', soupapes: '23', rondelles: '24', butees: ['25', '27'], boitier: '26', ressort: '28', ecrouBas: '29', bouchon: '30', graisseur: '31' },
    // fines : pièces de l'overshot trop fines pour le trait orange (goupille de sûreté et son anneau, safety pin, repère 18)
    O: { cliquets: '17', axe: '16', ressort: '11', manchon: '9', coques: ['13', '9', '8', '14', '15'], fines: ['18'] },
    bas: { couronne: 'Bit', alesoir: 'Rshell', stabilisateur: '20', arretoir: '17', arrache: '18', boitier: '19' },
    pages: 'tête page 22, carottier page 21, overshot page 32',
  },
};
// Carottier : repères communs aux pages 9 et 21.
const TRAIN = { tete: '1', overshot: '2', tige: '7', raccordV: '8', raccordA: '9', bague: '10', exterieur: '11', interieur: '12' };

// noms « English (français) » : le terme anglais d'abord (coupe-noms.js)
const NOMS = {
  lance: 'Spearhead (lance)',
  baseLance: 'Spearhead base (base de lance)',
  douille: 'Latch retracting case (douille de rétraction)',
  verrous: 'Latches (verrous)',
  piston: 'Latch piston (piston des verrous)',
  ressortPiston: 'Latch piston spring (ressort du piston)',
  corpsHaut: 'Upper latch body (corps supérieur des verrous)',
  epaulement: 'Landing shoulder (épaulement d\'appui)',
  indicatrice: 'Landing indicator bushing (bague indicatrice, 600 psi)',
  bille: 'Ball (bille)',
  corpsBas: 'Lower latch body (corps inférieur, 4 trous d\'eau)',
  ecrou: 'Lock nut 7/8 (contre-écrou)', // (deux lock nuts : le filet du catalogue les distingue, P010 ; P022 : plus bas)
  broche: 'Spindle (broche)',
  soupapes: 'Shut-off valves (soupapes d\'arrêt)',
  rondelles: 'Valve adjusting washers (rondelles de réglage)',
  butees: 'Thrust bearings (roulements de butée)',
  boitier: 'Spindle bearing housing (boîtier des roulements)',
  ressort: 'Compression spring (ressort de compression)',
  ecrouBas: 'Lock nut 5/8 (écrou du bas)',
  bouchon: 'Inner tube cap (bouchon du tube intérieur)',
  raccordV: 'Locking coupling (raccord de verrouillage)',
  raccordA: 'Adapter coupling (raccord adaptateur)',
  bague: 'Landing ring (bague d\'appui)',
  exterieur: 'Outer tube (tube extérieur)',
  interieur: 'Inner tube (tube intérieur)',
  tige: 'Rods (tiges)', // (le mot de la phrase)
  carotte: 'Core (carotte)',
  overshot: 'Overshot (au bout du câble)', // (le même nom que dans la coupe)
  cliquets: 'Lifting dogs (cliquets de l\'overshot)',
  axeCliquets: 'Pivot pin (axe des cliquets)',
  ressortCliquets: 'Dog spring (ressort des cliquets)',
};
// noms et traits : blanc cassé. La surbrillance « mark » du catalogue (bleu-vert) n'est plus posée sur les pièces dont on
// parle : elles gardent leur vraie couleur, leur nom suffit (François, 2026-12-17 : « retire les couleurs non réalistes »).
const COULEUR = 0xe9e6df;
const FINES = new Set(['ressort', 'ressortPiston', 'butees']); // pièces trop fines pour un trait au bord (souligner)
// pièces à faces planes (profils extrudés) : sans bord courbe, le trait se pose sur leurs arêtes vives (geometrieAretes)
const ARETES = new Set(['verrous', 'cliquets']);
const BOUGE = 0xff8a00; // pièce qui bouge : orange (même teinte que la sélection du catalogue)

/**
 * Construit la vue. serie : 'BQ' ou 'NQ'. Renvoie { scene, groupe, cadre, etiquettes, sousTitre, environnement(renderer),
 * maj(e, dt, dtReel) → { texte, allume, bouge, centre, largeur, plan }, oublier(eauAussi), entiere(on), lecon(n), detruire() }.
 */
export function creerTete(options) { const g = construireTete(options); let r; do r = g.next(); while (!r.done); return r.value; } // (d'un coup)
/** La même, par petits morceaux (générateur) : la coupe la construit au repos, sans figer l'image (etaler, tete-etale.js). */
export function* construireTete({ serie = 'BQ', basse = false } = {}) {
  const P = PAGES[serie] || PAGES.BQ;
  const Z = SIZES[P.taille];
  const D = Z.D;
  // rapport de taille à la tête B (cadrages réglés sur la STM-1500, carottier BQ) : 1 en B, 1,31 en N. Les largeurs
  // vues et les écarts du point visé (m) en sont multipliés : la tête N, plus grosse, garde le même cadrage relatif
  const K_D = D / SIZES.B.D;
  const [rodO, rodI] = Z.rod.map((v) => v / 2);
  const [otO, otI] = Z.outer.map((v) => v / 2);
  const [itO, itI] = Z.inner.map((v) => v / 2);
  const rCarotte = Z.bit[1] / 2 - 0.0004;
  const pinR = rodO * 0.9, pinO = otO * 0.93; // filets mâles des raccords et des tubes (barrels.js)
  const rLc = rodI * 0.98; // alésage du raccord de verrouillage

  // ------------------------------------------------------------------ pièces du catalogue
  const reel = creerReel({ basse }), S = reel.S; // formes fines, vraies matières, tranches et ombres de contact (tete-reel.js)
  yield;
  const V = teteVraie(P.taille); // tête aux cotes des planches P010, P022 et son mécanisme (tete-vraie.js)
  const Ov = overshotVrai(P.taille); // overshot aux cotes des planches P017, P032 (overshot-vrai.js)
  // la tête et l'overshot, pièce par pièce ; du carottier, on ne garde que des cotes : formes légères du catalogue
  const modeles = reel.modeles({ P010, P022, P017, P032, [P.tete]: V.construire, [P.overshot]: Ov.construire });
  const pTete = yield* page(modeles, P.tete), pOvershot = yield* page(modeles, P.overshot);
  const modele = buildProcedural({ P009, P021, [P.tete]: pTete, [P.overshot]: pOvershot }, P.carottier, { quality: 0.2 });
  yield;
  const train = modele.root; // repère du carottier : axe X, collet vers +X (comme le catalogue)
  train.updateMatrixWorld(true);
  const parRef = (map, ref) => [].concat(ref).flatMap((r) => map.get(String(r)) || []);
  const tete = parRef(modele.refs, TRAIN.tete)[0];
  const ov = parRef(modele.refs, TRAIN.overshot)[0];
  const refsDe = (assemblage) => {
    const m = new Map();
    for (const p of assemblage.userData.parts) {
      const r = p.userData.partRef;
      if (!m.has(r)) m.set(r, []);
      m.get(r).push(p);
    }
    return m;
  };
  const refT = refsDe(tete), refO = refsDe(ov);
  const T = (role) => parRef(refT, P.T[role]); // pièces de la tête
  tete.updateMatrixWorld(true);
  enfoncerGraisseur(T('graisseur'), T('bouchon')[0]);
  asseoirBille(T('bille')[0], T('broche')[0]);
  const boite = (o) => new THREE.Box3().setFromObject(o); // repère du carottier (tant que train est à l'origine)
  const unir = (objs) => objs.reduce((b, o) => b.union(boite(o)), new THREE.Box3());
  const h0 = tete.position.x; // bas du bouchon (haut du tube intérieur)

  // Pièces du carottier gardées : la tête, l'overshot, la bague d'appui, le haut du tube extérieur, le raccord de
  // verrouillage et le tube intérieur ; les autres (couronne, alésoir, émerillon, bouchon de levage, extracteur, triple
  // tube…) sont retirées. Tiges, tubes et raccord adaptateur sont refaits d'un seul tenant (le catalogue les dessine
  // rompus).
  const garder = new Set([TRAIN.tete, TRAIN.overshot, TRAIN.raccordV, TRAIN.bague, TRAIN.exterieur, TRAIN.interieur]);
  for (const p of [...modele.parts]) {
    if (garder.has(p.userData.partRef)) continue;
    train.remove(p);
    p.traverse((o) => o.geometry?.dispose());
  }
  const bague = parRef(modele.refs, TRAIN.bague)[0]; // (refaits plus bas, fermés)
  const raccordV = parRef(modele.refs, TRAIN.raccordV)[0];
  const exterieurCat = parRef(modele.refs, TRAIN.exterieur)[0];
  const interieurCat = parRef(modele.refs, TRAIN.interieur)[0];
  const bB = boite(bague);
  const lr1 = bB.max.x, lr0 = bB.min.x; // haut de la bague d'appui = appui de l'épaulement
  const X0 = lr1;

  // ------------------------------------------------------------------ cotes de la tête (repère du carottier)
  const bLance = boite(T('lance')[0]);
  const tLance = bLance.max.x, b1 = tLance - 0.95 * D; // bout de la lance ; haut de la base de lance (heads.js)
  const bCorpsBas = boite(T('corpsBas')[0]);
  const bIndic = boite(T('indicatrice')[0]);
  const bBille = boite(T('bille')[0]);
  const bEcrouBas = boite(T('ecrouBas')[0]);
  const bRessort = boite(T('ressort')[0]);
  const boiteBouchon = boite(T('bouchon')[0]).max.z; // rayon du bouchon (aides visuelles, coupe-pedago.js)
  const bRessortP = boite(T('ressortPiston')[0]);
  const lb0 = bCorpsBas.min.x;
  const rBille = (bBille.max.y - bBille.min.y) / 2;
  const xBille0 = (bBille.min.x + bBille.max.x) / 2; // passée : sur son siège, sous la bague indicatrice
  const xBilleHaut = placeAssise(bIndic.max.x); // tube vide pompé : assise sur la bague, du côté de la lance
  const INDICATEUR = { assise: xBilleHaut, siege: xBille0, bas: bIndic.min.x }, cotesInd = cotesIndicateur(D); // (tete-bille.js)

  // Verrous : même profil que heads.js (unités D, autour de l'axe du verrou), pour leurs angles.
  const axes = T('axesVerrous');
  const bAxe = boite(axes[0]);
  const xPivot = (bAxe.min.x + bAxe.max.x) / 2;
  const yo = Math.abs((bAxe.min.y + bAxe.max.y) / 2) / D;
  const rayonVerrou = (th, quel = 'max') => { // rayon extrême (m) du verrou tourné de th vers l'axe
    let r = quel === 'max' ? -Infinity : Infinity;
    for (const [u, v] of V.profilVerrou) {
      const y = (yo + v * Math.cos(th) - u * Math.sin(th)) * D;
      r = quel === 'max' ? Math.max(r, y) : Math.min(r, y);
    }
    return r;
  };
  const angleQuand = (rVoulu) => { // angle (rad) pour lequel le bec est au rayon voulu
    let a = 0, b = 0.6;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (rayonVerrou(m) > rVoulu) a = m; else b = m; }
    return (a + b) / 2;
  };
  // Logement des verrous : sous le raccord de verrouillage, au rayon du filet femelle du raccord adaptateur.
  const rLogement = pinR;
  // forage : bec ouvert dans le logement, sous le raccord (jeu de 0,1 mm, valeur non validée ; comme la coupe du trou :
  // le coin du bec dépasse l'alésage du raccord de verrouillage, la face du haut du bec porte sous son bout)
  const A_OUVERT = angleQuand(rLogement - 0.0001);
  const A_ALESAGE = angleQuand(rLc - 0.0003); // tube qui descend : bec qui frotte dans l'alésage
  // replié par la douille : bec à 0,8 mm de l'alésage du raccord de verrouillage (valeur non validée), au moins à 0,5 D
  // de l'axe ; moins si les deux verrous ne se touchent plus, mais toujours plus repliés qu'en frottant dans l'alésage
  // (avant, la recherche allait jusqu'aux verrous ouverts : ils ne se repliaient presque plus et traversaient le raccord
  // de verrouillage en remontant)
  let A_REPLIE = angleQuand(Math.max(0.5 * D, rLc - 0.0008));
  for (let a = A_REPLIE; a > A_ALESAGE; a -= 0.002) if (rayonVerrou(a, 'min') > 0.0004) { A_REPLIE = a; break; } // les deux verrous ne se touchent pas
  // haut du bec (face qui porte sous le raccord de verrouillage), verrou ouvert
  const hautBec = xPivot + Math.max(...V.profilVerrou.map(([u, v]) => (u * Math.cos(A_OUVERT) + v * Math.sin(A_OUVERT)) * D));

  // ------------------------------------------------------------------ train extérieur refait (tiges, raccords, tubes)
  // Mêmes profils que barrels.js, mais d'un seul tenant (le catalogue dessine tubes et tiges rompus) et fermés (alésage
  // compris : la coupe montre l'intérieur). Le raccord de verrouillage est placé juste au-dessus du bec des verrous
  // ouverts (son bout mâle porte sur les becs) et le raccord adaptateur a un logement sous lui (valeur non validée).
  const gTrain = new THREE.Group(); // monte avec les tiges (fin de passe)
  train.add(gTrain);
  const fermer = (pts) => (pts[0][0] > 0 && (pts[0][0] !== pts[pts.length - 1][0] || pts[0][1] !== pts[pts.length - 1][1]) ? [...pts, pts[0]] : pts);
  const lat = (pts, mat) => S.lathe(fermer(pts), mat, { axis: 'x', seg: 64 });
  const th = (r, a, b, o = {}) => S.thread(r, a, b, { pitch: 0.004, maxTurns: 10, ...o });
  const boxTh = (r, a, b) => th(r, a, b, { chamferBottom: false }).map(([rr, y]) => [2 * r - rr, y]).reverse();
  const bRv = boite(raccordV);
  const lgLc = bRv.max.x - (bRv.min.x + PIN); // longueur du raccord de verrouillage hors filet mâle (catalogue)
  const lcBas = hautBec + 0.0005; // bout du filet mâle du raccord de verrouillage
  const lc0 = lcBas + PIN, lc1 = lc0 + lgLc;
  for (const o of [raccordV, bague, exterieurCat, interieurCat]) { train.remove(o); o.traverse((m) => m.geometry?.dispose()); }
  const sh = Z.shoulder / 2, pinI = itO * 0.95;
  const bagueN = lat([[V.rBague, lr0], [pinO * 0.98, lr0], [pinO * 0.98, lr1], [V.rBague, lr1]], 'steel');
  const ot1 = lr1 + PIN;
  const exterieur = S.group(
    lat([[otI, lr0 - 3.05], [otO, lr0 - 3.05], [otO, ot1 - 0.003], [otO * 0.97, ot1], ...boxTh(pinO, lr1, ot1), [pinO, lr0], [otI, lr0]], 'gunmetal'),
  );
  const recess0 = xPivot + V.recess; // bas du logement des verrous (valeur non validée)
  const raccordA = lat([[rodI, lr1], ...th(pinO, lr1, ot1), [otO, ot1], [otO, lc0 - 0.003], [otO * 0.97, lc0], ...boxTh(pinR, lcBas, lc0), [pinR, lcBas], [pinR, recess0], [rodI, recess0 - 0.003]], 'gunmetal');
  const raccordVN = S.group(lat([[rLc, lcBas], ...th(pinR, lcBas, lc0), [rodO * 1.02, lc0], [rodO * 1.02, lc1 - 0.003], [rodO, lc1], ...boxTh(pinR, lc1 - PIN, lc1), [rLc, lc1 - PIN]], 'blackOxide'));
  raccordVN.add(S.slotted(rodO * 1.03, rodO * 1.0, lc0 + 0.03, lc1 - 0.06, [0, 1, 2, 3].map((k) => ({ a: (k * Math.PI) / 2 + Math.PI / 4, w: 0.35, y0: lc0 + 0.06, y1: lc1 - 0.09 })), 'steel', { axis: 'x', seg: 48 }));
  raccordVN.userData.haut = lc1 - PIN; // (eau-tete.js : l'alésage des tiges commence ici)
  const tige = lat([[rodI, lc1 - PIN], ...th(pinR, lc1 - PIN, lc1), [rodO, lc1], [rodO, lc1 + 3.05], [rodI, lc1 + 3.05]], 'blackOxide');
  gTrain.add(bagueN, exterieur, raccordA, raccordVN, tige);
  yield* forcer(gTrain);

  // ------------------------------------------------------------------ tête : groupes qui bougent
  // Tube intérieur : haut fileté du catalogue + 3 m de tube ; il suit le bas de la tête (bouchon, boîtier).
  const interieur = lat([[itI, h0 - 3.05], [itO, h0 - 3.05], [itO, h0], [pinI, h0], ...th(pinI, h0, h0 + 0.58 * D, { chamferBottom: false, pitch: (0.6 * D) / 9 }), [itI, h0 + 0.58 * D]], 'lightGrey');
  // Carotte : roc dans le tube intérieur ; son haut bute sous le bouchon quand le tube est plein.
  const xHautCarotte = h0 + 0.58 * D; // haut du filet du tube intérieur, sous l'épaulement intérieur du bouchon
  // Carotte entière (pièce interne : on ne la coupe pas) : la même roche que dans la coupe du trou (coupe-lithologie.js),
  // 3 m en morceaux ; sa géométrie part du haut vers le fond (x), à l'inverse du repère d'ici : retournée.
  const L_CAROTTE = 3.0;
  poserGranite();
  // carotte qui bouge : sa couleur de roc et un trait orange fin au bord (lisere.js)
  const matRoc = (etat) => {
    const m = matiereCarotte({ R: rCarotte, emissive: etat === 'mark' ? COULEUR : etat === 'select' ? BOUGE : 0x000000, emissiveIntensity: etat === 'base' ? 0 : etat === 'select' ? REMPLI_BOUGE_TETE : 0.3 });
    return etat === 'select' ? lisereBouge(m, LISERE_TRAIT, { trait: true }) : m;
  };
  let carotteOtee = false;
  const carotte = new THREE.Group();
  {
    const m = new THREE.Mesh(geometrieCarotte({ R: rCarotte, L: L_CAROTTE, cotes: 64 }), matRoc('base'));
    m.rotation.y = Math.PI;
    m.scale.x = 1 / L_CAROTTE; // (carotte.scale.x = 3 : vraie longueur)
    m.userData.mats = { base: m.material, mark: matRoc('mark'), select: matRoc('select') };
    carotte.add(m);
  }
  carotte.position.x = xHautCarotte;
  carotte.scale.x = 3.0;
  yield; yield* forcer(interieur);
  const gCarotte = new THREE.Group();
  gCarotte.add(carotte);
  train.add(interieur, gCarotte);

  // Bas de la tête qui suit le tube intérieur (bouchon, graisseur, boîtier, roulements) : repère de la tête.
  const gBas = new THREE.Group();
  tete.add(gBas);
  for (const role of ['bouchon', 'graisseur', 'boitier', 'butees']) for (const o of T(role)) gBas.attach(o);
  gBas.attach(interieur);
  gBas.attach(gCarotte);
  // Lance, base, douille de rétraction et leurs goupilles : glissent ensemble quand l'overshot tire. La lance et sa base montent
  // d'abord seules, jusqu'à ce que le bas de leur lumière prenne la goupille haute, qui tire la douille (gTire, V.jeuLance).
  const gLance = new THREE.Group(), gTire = new THREE.Group();
  tete.add(gLance, gTire);
  for (const role of ['lance', 'goupilleLance', 'ressortCran', 'cran', 'baseLance']) for (const o of T(role)) gTire.attach(o);
  for (const role of ['douille', 'goupilleDouille', 'goupillesDouille', 'goupilleBase', 'piston']) { // (piston : lié à la douille par la goupille du milieu)
    if (P.T[role]) for (const o of T(role)) gLance.attach(o);
  }
  // Verrous : chacun tourne autour de sa goupille.
  const verrous = T('verrous').map((v) => {
    const s = Math.sign((boite(v).min.y + boite(v).max.y) / 2) || 1;
    const piv = new THREE.Group();
    tete.add(piv);
    piv.position.set(xPivot - h0, s * yo * D, 0);
    piv.updateMatrixWorld(true);
    piv.attach(v);
    piv.userData.s = s;
    return piv;
  });
  // Vue tournée : le verrou passé derrière le plan de coupe s'y noyait dans la nappe d'eau. Une copie en transparence, après
  // l'eau, le laisse voir au travers (montrée seulement quand la vue a tourné : de face, rien ne change).
  const fantomes = verrous.flatMap((piv) => {
    const l = [];
    piv.traverse((m) => { if (m.isMesh) l.push(m); });
    return l.map((m) => {
      const b = m.material, x = b.clone(), g = new THREE.Mesh(m.geometry, x);
      Object.assign(x, { onBeforeCompile: b.onBeforeCompile, customProgramCacheKey: b.customProgramCacheKey, clippingPlanes: [sectionPlane], transparent: true, opacity: 0.62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -2 });
      g.matrixAutoUpdate = false; g.matrix.copy(piv.matrixWorld).invert().multiply(m.matrixWorld); g.renderOrder = 3.5; g.raycast = () => {};
      g.userData.verre = g.userData.tranche = true; // (jamais touchée ni soulignée)
      piv.add(g);
      return g;
    });
  });
  const piston = T('piston')[0];
  const ressortP = T('ressortPiston')[0];
  const ressort = T('ressort')[0];
  const bille = T('bille')[0];
  const indic = T('indicatrice')[0];
  // Pile des soupapes : rondelle, soupape, rondelle, soupape (de bas en haut).
  const pile = [...T('rondelles'), ...T('soupapes')].map((o) => ({ o, b: boite(o), soupape: T('soupapes').includes(o) })).sort((a, b) => a.b.min.x - b.b.min.x);
  for (const p of pile) { p.a0 = p.b.min.x; p.a1 = p.b.max.x; p.p0 = p.o.position.clone(); p.s0 = p.o.scale.clone(); }
  const jeuPile = 0; // la pile touche la collerette de la broche, qui l'arrête (heads.js, axe des têtes Excore)
  const R_SOUPAPE = Math.max(...pile.filter((p) => p.soupape).map((p) => p.b.max.y));
  const GONFLE_MAX = (otI - 0.00015) / R_SOUPAPE; // soupape gonflée jusqu'à l'alésage du tube extérieur
  const DV = 0.006, TR = 0.006, RECUL = 0.03; // valeurs non validées (voir l'en-tête)
  const ECRASE_MAX = Math.max(0.001, DV - jeuPile);
  // Ressort de compression : de l'écrou du bas au roulement qui le coiffe (premier roulement au-dessus).
  const hautRessort = Math.min(...T('butees').map((o) => boite(o).min.x).filter((x) => x > (bRessort.min.x + bRessort.max.x) / 2));
  // Pose d'un objet sur un nouvel intervalle de l'axe (repère du parent) : base [a0, a1] → [b0, b1].
  const etirer = (o, a0, a1, b0, b1, p0) => {
    const s = (b1 - b0) / (a1 - a0);
    o.scale.x = s;
    o.position.x = b0 + (p0 - a0) * s;
  };
  const pRessort = ressort.position.x, pRessortP = ressortP.position.x, pBille = bille.position.x;
  const loc = (x) => x - h0; // repère du carottier → repère de la tête (le long de l'axe)
  // réglage de l'écart (séquence de la coupe, chapitre de l'écart) : la broche tourne autour de l'axe de la tête et glisse
  // le long de lui ; le contre-écrou tourne sur place. Place et orientation de départ gardées (repère de la tête : axe x).
  const broche = T('broche')[0], ecrouBas = T('ecrouBas')[0], ecrou = T('ecrou')[0];
  const departs = new Map([broche, ecrouBas, ecrou].map((o) => [o, { p: o.position.clone(), q: o.quaternion.clone() }]));
  const _qAxe = new THREE.Quaternion(), X_AXE = new THREE.Vector3(1, 0, 0);
  /** Pose o tourné de a (rad) autour de l'axe de la tête et glissé de dx le long de lui (repère de la tête). */
  const PAS_ECROU = P.taille === 'N' ? 0.00363 : 0.00282; // contre-écrou : m par tour (7/8-9 UNC en B ; 1 1/8-7 UNC supposé en N, valeur non validée)
  const tournerAxe = (o, a, dx = 0) => {
    const d = departs.get(o);
    _qAxe.setFromAxisAngle(X_AXE, a);
    o.position.copy(d.p).applyQuaternion(_qAxe);
    o.position.x += dx;
    o.quaternion.copy(d.q).premultiply(_qAxe);
  };

  // ------------------------------------------------------------------ overshot sur l'axe, cliquets
  ov.position.set(0, 0, 0); // posé à côté du train dans le catalogue ; replacé sur l'axe dans maj()
  ov.updateMatrixWorld(true);
  const dO = Ov.d;
  const cliquets = parRef(refO, P.O.cliquets).map((c) => {
    const bc = boite(c);
    const s = Math.sign((bc.min.y + bc.max.y) / 2) || 1;
    const piv = new THREE.Group();
    ov.add(piv);
    piv.position.set(CLIQUET.axe * dO, 0, 0); // un seul axe pour les deux cliquets (overshots.js)
    piv.updateMatrixWorld(true);
    piv.attach(c);
    piv.userData.s = s;
    piv.userData.cliquet = c;
    return piv;
  });
  const PROFIL_LANCE = profilLanceVraie(D), { X_POINTE, X_BEC, L_BEC, angle: angleCliquet, serre } = becCliquet(dO);
  // Rayon de la lance (heads.js, profil [rayon, x] en D au-dessus de b1) au droit de x (repère du carottier).
  const rLance = (x) => {
    const u = (x - b1) / D;
    if (u >= 0.95 || u < 0.02) return 0;
    for (let i = 1; i < PROFIL_LANCE.length; i++) {
      const [r0, u0] = PROFIL_LANCE[i - 1], [r1, u1] = PROFIL_LANCE[i];
      if (u <= u1) return (r0 + ((r1 - r0) * (u - u0)) / (u1 - u0 || 1)) * D;
    }
    return 0;
  };
  // Bouche de l'overshot quand les cliquets tiennent la lance : pointe juste sous la tête de la lance, dans le cou.
  const xBoucheTient = tLance - DESSOUS_LANCE - Ov.jeu - X_BEC;
  const A_TIENT = angleCliquet(R_COU + 0.0004);
  const A_FERME = Ov.butee; // (cornes des cliquets contre la goupille)
  // Cliquets : matériaux propres, coupés aussi à l'alésage (ils sont plus larges que la place dans le catalogue).
  // Une variante par état (base, mark : on en parle, select : il bouge) et par coupe (entier : seulement l'alésage).
  const planesCliquet = new Map();
  for (const piv of cliquets) {
    const local = new THREE.Plane(new THREE.Vector3(0, -piv.userData.s, 0), rLc - 0.0003);
    const monde = new THREE.Plane();
    planesCliquet.set(piv, { local, monde });
    piv.userData.cliquet.traverse((m) => {
      if (!m.isMesh) return;
      const base = m.material;
      m.userData.fait = (etat, coupe) => {
        const c = base.clone();
        c.onBeforeCompile = base.onBeforeCompile;
        c.customProgramCacheKey = base.customProgramCacheKey;
        c.clippingPlanes = coupe ? [sectionPlane, monde] : [monde];
        c.side = THREE.DoubleSide; // (rogné à l'alésage : on ne voit pas au travers)
        if (etat === 'mark') {
          c.color = c.color.clone().lerp(new THREE.Color(0x12a39a), 0.65);
          c.emissive = new THREE.Color(0x12a39a);
          c.emissiveIntensity = 0.45;
        } else if (etat === 'select') {
          c.emissive = new THREE.Color(BOUGE);
          c.emissiveIntensity = REMPLI_BOUGE_TETE;
          lisereBouge(c, LISERE_TRAIT, { trait: true, aretes: true }); // trait orange au bord et aux arêtes vives (composé avec le relief et le capuchon de coupe)
        }
        return c;
      };
      m.userData.mats = {};
      m.material = m.userData.mats['base:0'] = m.userData.fait('base', false);
    });
  }

  // ------------------------------------------------------------------ coupe et matières (catalogue)
  const coupes = [gTrain, tete, ov].flatMap((g) => g.children.filter((c) => !cliquets.includes(c)));
  for (const o of coupes) reel.etat(o, 'base', true);
  carotte.traverse((m) => { if (m.userData.mats) m.material = m.userData.mats.base; }); // la carotte garde sa face en roc
  // (gBas, gLance et les verrous sont dans la tête : déjà coupés)

  // ------------------------------------------------------------------ eau : par la tête, puis entre les tubes
  const vBas = pile[0].a0, vHaut = pile[pile.length - 1].a1;
  // l'eau remplit le vide entre les pièces (eau-tete.js) ; cotes du vide, repère de la tête (loc)
  const bout = (o, r) => { const b = boite(o); return [loc(b.min.x), loc(b.max.x), r ?? b.max.y]; };
  yield;
  const eauT = yield* construireEauTete({
    basse,
    cotes: {
      D, rodI, otI, itO, lance: loc(tLance), corpsBas: loc(lb0), rRaccord: rLc, rLogement: pinR, epaule: Z.shoulder / 2,
      vuides: V.vuides, bague0: loc(lr0), bague1: loc(lr1), logement0: loc(recess0), logement1: loc(hautBec + 0.0005), raccord1: loc(raccordVN.userData.haut),
      rBille, bille: loc(xBille0), billeHaut: loc(xBilleHaut), rTrou: cotesInd.trou, rAlesage: cotesInd.alesage, pileBas: loc(vBas), pileHaut: loc(vHaut),
      pile: [...pile.map((q) => bout(q.o)), ...T('butees').map((o) => bout(o)), bout(T('ecrou')[0], 0.44 * D), [loc(vHaut), loc(vHaut) + V.collet[0], V.collet[1]], [loc(vBas) - 0.02 * D, loc(lb0), 0.22 * D]],
      boitier: loc(boite(T('boitier')[0]).max.x), bouchon: loc(boite(T('bouchon')[0]).max.x), rBouchon: Math.max(...T('bouchon').map((o) => boite(o).max.y)),
    },
  });
  yield;
  tete.add(eauT.groupe);
  train.add(eauT.dort); // l'eau qui dort reste dans les tiges quand la tête s'en va
  let rendu = null; // moteur de rendu (posé par environnement) : taille du dessin à l'écran

  // ------------------------------------------------------------------ noms des pièces
  const PIECES = {
    lance: T('lance'), baseLance: T('baseLance'), douille: T('douille'), verrous: T('verrous'), piston: T('piston'), ressortPiston: T('ressortPiston'),
    corpsHaut: T('corpsHaut'), epaulement: T('epaulement'), indicatrice: T('indicatrice'), bille: T('bille'), corpsBas: T('corpsBas'),
    ecrou: T('ecrou'), broche: T('broche'), soupapes: T('soupapes'), rondelles: T('rondelles'), butees: T('butees'), boitier: T('boitier'),
    ressort: T('ressort'), ecrouBas: T('ecrouBas'), bouchon: T('bouchon'), raccordV: [raccordVN], raccordA: [raccordA], bague: [bagueN],
    exterieur: [exterieur], interieur: [interieur], tige: [tige], carotte: [carotte], overshot: ov.userData.parts.filter((p) => !parRef(refO, P.O.cliquets).includes(p)),
    cliquets: parRef(refO, P.O.cliquets), axeCliquets: parRef(refO, P.O.axe), ressortCliquets: parRef(refO, P.O.ressort),
  };
  if (P.taille === 'N') Object.assign(NOMS, { butees: 'Thrust and hanger bearings (roulements)', ecrou: 'Lock nut 1 1/8 (contre-écrou)', ecrouBas: 'Lock nut 3/4 (écrou du bas)' });
  const idDe = new Map(); // objet → pièce (rempli à la première demande)
  // point d'attache du nom : [objet, x (repère du carottier), y (repère du carottier : négatif = en haut à l'écran), en bas]
  const cx = (o, f = 0.5) => { const b = unir(o); return b.min.x + f * (b.max.x - b.min.x); };
  const verrouHaut = T('verrous').find((v) => boite(v).max.y < 0.0001) || T('verrous')[0];
  const cliquetHaut = PIECES.cliquets.find((c) => { const b = boite(c); return b.min.y + b.max.y < 0; }) || PIECES.cliquets[0]; // (son bec dépasse l'axe de 1,6 mm)
  const ATTACHES = {
    lance: [T('lance')[0], b1 + 0.25 * D, -0.7 * rLance(b1 + 0.25 * D), false], // (sous sa tête, à l'écart des cliquets et de leur nom)
    baseLance: [T('baseLance')[0], b1 - 0.2 * D, 0.3 * D, true],
    // douille : en N, aux 3/4 de sa longueur, son point tombait à moins de 80 px de celui des verrous (chapitre 13) : le
    // nom du bloc « Overshot, lance et douille » allait sur la base de lance, et la douille n'était pas soulignée (comme
    // elle l'est en B) ; au milieu de sa longueur en N (0,5, à l'œil, valeur non validée)
    douille: [T('douille')[0], cx(T('douille'), P.taille === 'N' ? 0.5 : 0.75), -0.5 * D, false],
    verrous: [verrouHaut, xPivot + 1.2 * D, -(yo + 0.45) * D, false],
    piston: [piston, cx([piston], 0.4), 0.2 * D, true],
    ressortPiston: [ressortP, cx([ressortP]), 0.18 * D, true],
    corpsHaut: [T('corpsHaut')[0], cx(T('corpsHaut'), 0.25), 0.46 * D, true],
    epaulement: [T('epaulement')[0], cx(T('epaulement')), -0.5 * D, false],
    indicatrice: [indic, cx([indic], 0.15), 0.25 * D, true], // (sur la bague, pas dans son trou, où est la bille)
    bille: [bille, xBille0, -0.9 * rBille, false],
    corpsBas: [T('corpsBas')[0], lb0 + 0.55 * D, 0.44 * D, true],
    ecrou: [T('ecrou')[0], cx(T('ecrou')), -0.4 * D, false],
    broche: [T('broche')[0], vHaut + 0.3 * D, 0.44 * D, true], // (sa collerette, la partie qu'on voit)
    soupapes: [pile.find((p) => p.soupape).o, cx(T('soupapes'), 0.3), -0.42 * D, false],
    rondelles: [pile[0].o, cx(T('rondelles'), 0.2), 0.32 * D, true],
    butees: [T('butees')[0], cx([T('butees')[0]]), 0.26 * D, true],
    boitier: [T('boitier')[0], cx(T('boitier'), 0.6), -0.47 * D, false],
    ressort: [ressort, cx([ressort]), 0.2 * D, true],
    ecrouBas: [T('ecrouBas')[0], cx(T('ecrouBas')), 0.15 * D, true],
    bouchon: [T('bouchon')[0], cx(T('bouchon'), 0.5), -0.5 * D, false],
    // raccord de verrouillage : près de son bas (là où portent les verrous) ; à 7 cm, son nom sortait du gros plan des
    // verrous sur téléphone debout (3 cm, à l'œil, valeur non validée)
    raccordV: [raccordVN, lcBas + 0.03, rodO * 0.99, true],
    raccordA: [raccordA, (lr1 + lcBas) / 2, rodO * 0.99, true],
    bague: [bagueN, (lr0 + lr1) / 2, otI * 0.99, true],
    exterieur: [exterieur, lr0 - 0.12, otO * 0.98, true],
    interieur: [interieur, h0 - 0.12, -itO * 0.98, false],
    tige: [tige, lc1 + 0.08, rodO * 0.98, true],
    carotte: [carotte, h0 - 0.06, 0.4 * rCarotte, true],
    overshot: [PIECES.overshot.find((p) => p.userData.partRef === (P.taille === 'N' ? '13' : '15')) || PIECES.overshot[0], ...Ov.attaches.overshot, false],
    cliquets: [cliquetHaut, 0.95 * dO, -0.34 * dO, false], // (près de leur crochet, là où ils se referment)
    axeCliquets: [PIECES.axeCliquets[0], CLIQUET.axe * dO, 0.06 * dO, true],
    ressortCliquets: [PIECES.ressortCliquets[0], CLIQUET.ressort * dO, 0.12 * dO, true],
  };
  for (const [id, [x, y]] of Object.entries(V.attaches)) Object.assign(ATTACHES[id], { 1: h0 + x, 2: y, 3: y > 0 }); // (tete-vraie.js)
  // ------------------------------------------------------------------ explications pendant le forage (en boucle)
  const X_RESSORT = cx(T('boitier'), 0.4); // cadrage de la fin de passe (ressort, écrou du bas, soupapes)
  // ouvre : pièces qui entourent celles dont on parle, ouvertes (coupées) pour qu'on les voie ; le reste est entier
  const LECONS = [
    { allume: ['butees', 'boitier', 'interieur'], ouvre: ['boitier', 'bouchon'], centre: cx(T('boitier')) + 0.008 * K_D, largeur: 0.29, texte: 'Le haut de la tête tourne avec les rods (tiges) ; les thrust bearings (roulements de butée) du spindle bearing housing (boîtier des roulements) laissent l\'inner tube (tube intérieur) immobile : le core (carotte) y entre sans être tordu.' },
    { allume: ['corpsBas', 'indicatrice', 'soupapes'], ouvre: ['douille', 'corpsHaut', 'epaulement', 'corpsBas', 'indicatrice'], centre: tLance - 0.26 * K_D, largeur: 0.6, eau: true, texte: 'Le drilling fluid (eau de forage) entre dans la tête au-dessus de l\'épaulement, par les water ports (ouvertures du corps supérieur), descend dans le corps, passe la landing indicator bushing (bague indicatrice) et la ball (bille), sort par les 4 trous du corps inférieur sous la landing ring (bague d\'appui), longe les shut-off valves (soupapes) ouvertes, puis descend entre les deux tubes jusqu\'à la bit (couronne). Il passe ainsi dans le locking coupling (raccord de verrouillage) et l\'adapter coupling (raccord adaptateur), et sort au bas par l\'inner tube gap (écart du tube intérieur).' },
    { allume: ['broche', 'ecrou'], ouvre: ['corpsBas', 'boitier', 'bouchon'], centre: (vBas + lb0) / 2, largeur: 0.24, texte: 'Le spindle (broche), vissé dans le corps inférieur et bloqué par le lock nut (contre-écrou), porte l\'inner tube (tube intérieur). À la surface, on desserre l\'écrou et on tourne le spindle : il descend ou monte avec l\'inner tube, ce qui règle l\'inner tube gap (écart du tube intérieur) au fond, dans la bit (couronne) ; puis on resserre l\'écrou. Roc tendre ou friable : écart plus petit, sinon l\'eau lave le core (carotte).' },
    { allume: ['verrous', 'raccordV'], ouvre: ['douille', 'corpsHaut'], centre: (xPivot + lcBas) / 2 + 0.022 * K_D, largeur: 0.24, texte: 'Les latches (verrous), poussés par le latch piston (piston des verrous) et son ressort, sont sortis sous le bout du locking coupling (raccord de verrouillage) : l\'inner tube (tube intérieur) ne peut pas remonter dans les rods (tiges) pendant le forage.' },
    { allume: ['epaulement', 'bague'], ouvre: [], centre: lr1 + 0.02 * K_D, largeur: 0.24, texte: 'Le landing shoulder (épaulement d\'appui) de la tête repose sur la landing ring (bague d\'appui), au haut de l\'outer tube (tube extérieur) : c\'est lui qui porte l\'inner tube (tube intérieur).' },
  ];

  const X_BUTEES = cx(T('butees')); // (mesuré ici, pièces à leur place : la caméra s'en approche dans la première explication)
  const X_ECROU = cx(T('ecrou')) - 0.004 * K_D; // (le contre-écrou et le jour qui s'ouvre au-dessus)

  // chemin de l'eau, en trois temps, sur la pièce où passe son front (étapes : ETAPES_EAU, eau-tete.js)
  const [ENTRE_EAU, TRAVERSE, RESSORT] = [['corpsHaut', 'l\'eau entre'], ['indicatrice', 'l\'eau traverse'], ['corpsBas', 'l\'eau ressort']];
  const ETAPE_EAU = { douille: ENTRE_EAU, fenetres: ENTRE_EAU, corps: ENTRE_EAU, indicatrice: TRAVERSE, bille: TRAVERSE, trous: RESSORT, soupapes: RESSORT, tubes: RESSORT };

  // chapitre 4 : les pièces nommées suivent la goutte, d'arrêt en arrêt (ARRETS_EAU, eau-tete.js)
  const PIECES_GOUTTE = [['epaulement'], ['epaulement'], ['corpsHaut'], ['indicatrice', 'bille'], ['corpsBas', 'soupapes']];

  // ------------------------------------------------------------------ groupe rendu, scène, lumière
  const groupe = new THREE.Group();
  train.rotation.z = Math.PI; // collet à gauche, couronne à droite (comme la coupe du trou)
  train.position.x = X0;
  groupe.add(train);
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight(0xe8e6e2, 0x403a36, 0.7));
  const cle = new THREE.DirectionalLight(0xffffff, 1.7);
  cle.position.set(-0.6, 1.2, 1.6);
  scene.add(cle);
  const contre = new THREE.DirectionalLight(0xf2efe9, 0.5); // neutre (il était bleuté)
  contre.position.set(0.8, -0.6, -1);
  scene.add(contre);
  const xVu = (x) => X0 - x; // repère du carottier → repère du groupe rendu (le long de l'axe)

  groupe.updateMatrixWorld(true);
  const _w = new THREE.Vector3();
  const SEULES = new Set(['verrous', 'cliquets', 'axeCliquets', 'ressortCliquets']); // (pièces d'un seul côté)
  const etiquettes = Object.entries(ATTACHES).map(([id, [obj, x, y, bas]]) => {
    // point donné dans le repère du carottier (overshot : dans le sien) → repère de l'objet
    const repere = PIECES.overshot.includes(obj) || PIECES.cliquets.includes(obj) ? ov : train;
    _w.set(x, y, 0).applyMatrix4(repere.matrixWorld);
    const t = { id, nom: NOMS[id], couleur: COULEUR, obj, p: obj.worldToLocal(_w.clone()), bas };
    // pièce tournée : le même point sur son bord d'en face, pour un nom posé de l'autre côté (coupe-noms.js)
    // (verrous, cliquets : le même point sur la pièce d'en face, qui bouge de son côté)
    const face = id === 'verrous' ? T('verrous').find((v) => v !== verrouHaut) : id === 'cliquets' ? PIECES.cliquets.find((c) => c !== cliquetHaut) : null;
    if (face || !SEULES.has(id)) { t.qObj = face || obj; t.q = t.qObj.worldToLocal(_w.set(x, -y, 0).applyMatrix4(repere.matrixWorld).clone()); }
    // autres points le long de la pièce [point, point d'en face] : pour quand le premier est caché (coupe-visee.js)
    // (pièce plus longue que la vue, comme le tube extérieur : tous les quelques centimètres, pour en avoir un à l'écran)
    // (boîte dans le repère du point : train retourné, les places d'à côté des pièces courtes tombaient toutes hors d'elles)
    const b = boite(obj).applyMatrix4(repere.matrixWorld.clone().invert()), lg = b.max.x - b.min.x, pt = (o, xa, ya) => o.worldToLocal(_w.set(xa, ya, 0).applyMatrix4(repere.matrixWorld).clone());
    const ds = lg > 0.4 ? [0.05, 0.1, 0.16, 0.23, 0.31, 0.4, 0.5, 0.6].flatMap((d) => [d, -d]) : [0.5, 0.3, 0.7, 0.14, 0.86].map((f) => b.min.x + f * lg - x);
    // (overshot : le long de ses coques, au ras de leur dehors : sa paroi, jamais un cliquet)
    const coque = id === 'overshot' ? PIECES.overshot.filter((p) => (P.O.coques || []).includes(String(p.userData.partRef))).map((p) => [p, boite(p).applyMatrix4(ov.matrixWorld.clone().invert())]) : null;
    t.m = x;
    t.autres = coque ? coque.flatMap(([p, c]) => [0.15, 0.5, 0.85].map((f) => { const xa = c.min.x + f * (c.max.x - c.min.x), ya = -0.95 * c.max.y; return [pt(obj, xa, ya), pt(t.qObj, xa, -ya), xa]; }))
      : ds.map((d) => x + d).filter((xa) => xa > b.min.x + 0.002 && xa < b.max.x - 0.002).map((xa) => [pt(obj, xa, y), t.q ? pt(t.qObj, xa, -y) : null, xa]);
    // (raccord de verrouillage, de tout près : son dehors est hors de la vue ; alors sur sa tranche, au bout qui retient les verrous)
    if (id === 'raccordV') t.autres.unshift(...[0.008, 0.016, 0.026].map((d) => [pt(obj, lcBas + d, (rLc + pinR) / 2), pt(t.qObj, lcBas + d, -(rLc + pinR) / 2), lcBas + d]));
    return t;
  });


  // ------------------------------------------------------------------ ce qui est coupé, ce qui est entier
  // Demande de François (2026-12-17) : « ne coupe pas les pièces internes, retire seulement ce qui l'entoure pour qu'on
  // voie bien ». Le train (tiges, raccords, tube extérieur, bague d'appui) entoure tout : il est toujours coupé. Les
  // coques de la tête et de l'overshot (douille, corps des verrous, épaulement, boîtier, bouchon, tube intérieur, tête du
  // overshot…) restent entières, sauf quand on parle d'une pièce qu'elles cachent : elles sont alors ouvertes (coupées en
  // deux). Les pièces internes (verrous, piston, ressorts, bille, broche, soupapes, roulements, cliquets, carotte) ne sont
  // jamais coupées. Bouton « Tête entière » (entiere(true)) : aucune coque ouverte.
  const COQUES = {
    douille: ['douille', 'goupilleDouille'], // (goupilles du milieu et du bas : jamais coupées, elles lient la douille au piston)
    baseLance: ['baseLance'],
    corpsHaut: ['corpsHaut'],
    epaulement: ['epaulement'],
    corpsBas: ['corpsBas'],
    indicatrice: ['indicatrice'], // (elle entoure la bille)
    boitier: ['boitier'],
    bouchon: ['bouchon', 'graisseur'],
  };
  const roleDe = new Map();
  for (const [role, ref] of Object.entries(P.T)) for (const r of [].concat(ref)) roleDe.set(String(r), role);
  const coqueDe = (role) => Object.keys(COQUES).find((c) => COQUES[c].includes(role)) || null;
  // unité : pièces qui prennent le même état ; id : nom de pièce (surbrillance, noms) ; coque : quand l'ouvrir ;
  // train : toujours coupé ; special : matériaux propres (cliquets, carotte)
  const unites = [];
  const unite = (objs, id, coque, train = false, special = null) => unites.push({ objs, id, coque, train, special, cle: '' });
  unite([bagueN], 'bague', null, true);
  unite([exterieur], 'exterieur', null, true);
  unite([raccordA], 'raccordA', null, true);
  unite([raccordVN], 'raccordV', null, true);
  unite([tige], 'tige', null, true);
  const parRole = new Map();
  for (const p of tete.userData.parts) {
    const role = roleDe.get(String(p.userData.partRef)) || `repere${p.userData.partRef}`;
    if (!parRole.has(role)) parRole.set(role, []);
    parRole.get(role).push(p);
  }
  for (const [role, objs] of parRole) unite(objs, PIECES[role] ? role : null, coqueDe(role));
  unite([interieur], 'interieur', 'interieur');
  unite([carotte], 'carotte', null, false, 'carotte');
  // pièces fines de l'overshot (P.O.fines : l'anneau de la goupille de sûreté de l'overshot N) : pas de nom de pièce, donc
  // jamais soulignées ; leur trait orange en faisait un cercle orange bien visible quand l'overshot bouge (lot 5, NQ)
  for (const p of PIECES.overshot) {
    const r = String(p.userData.partRef);
    unite([p], (P.O.fines || []).includes(r) ? null : 'overshot', (P.O.coques || []).includes(r) ? 'overshot' : null);
  }
  for (const piv of cliquets) unite([piv.userData.cliquet], 'cliquets', null, false, 'cliquet');
  // Arêtes vives (verrous, cliquets) : au premier soulignement, la pièce prend la copie de sa géométrie avec les arêtes
  // (geometrieAretes, faite une seule fois) et la garde ; la géométrie d'origine est libérée (carte graphique) dès
  // qu'aucune pièce de la vue ne s'en sert plus. Les soulignements suivants ne refont rien.
  function versAretes(m) {
    const g = m.geometry, a = geometrieAretes(g);
    if (a === g) return;
    m.geometry = a;
    let servie = false;
    scene.traverse((o) => { if (o.geometry === g) servie = true; });
    if (!servie) g.dispose();
  }
  let entier = false; // bouton « Tête entière »
  const ouverts = new Set(); // coques ouvertes à cette image
  // Demande de François (2026-12-20) : « voir à l'intérieur de la backend en double cliquant ». Coques dont le
  // double-clic a inversé l'état : ouverte si l'explication la laissait entière, refermée si elle l'ouvrait.
  const inverses = new Map(); // coque → ouverte (double-clic) : elle le reste d'une explication à l'autre
  const estOuverte = (c) => inverses.get(c) ?? (!entier && ouverts.has(c));
  /** État d'une unité : surbrillance (base, mark : on en parle, select : elle bouge) et coupe. */
  // matières posées une fois (variantes gardées par le catalogue) : à libérer à la fermeture, même si une autre est en place
  const posees = new Set();
  function poser(u, etatV, coupe, essai = false) {
    const cle = `${etatV}:${coupe ? 1 : 0}`;
    if (u.cle === cle) return;
    u.cle = cle;
    for (const o of u.objs) {
      if (u.special === 'carotte') o.traverse((m) => { if (m.userData.mats) m.material = m.userData.mats[etatV]; });
      else if (u.special === 'cliquet') o.traverse((m) => {
        if (!m.userData.mats) return;
        if (etatV === 'select' && !essai) versAretes(m);
        m.material = m.userData.mats[cle] ||= m.userData.fait(etatV, coupe);
      });
      else if (etatV === 'select') { // soulignée : matière de base (coupée ou non), avec un trait orange au bord
        reel.etat(o, 'base', coupe);
        const aretes = ARETES.has(u.id);
        o.traverse((m) => {
          if (!m.isMesh) return;
          if (aretes && !essai) versAretes(m); // (gardée ensuite : les autres matières l'ignorent)
          m.material = enBouge(m.material, aretes);
        });
      } else reel.etat(o, etatV, coupe);
      o.traverse((m) => { for (const x of [].concat(m.material || [])) posees.add(x); });
    }
  }
  // Pièce soulignée : un trait orange fin au bord apparent (lisere.js), sans remplissage : elle garde sa vraie couleur. La
  // variante « select » du catalogue (orange plein, émissif 0,7) noyait les matières : quand tout bougeait, la vue était
  // orange ; le reflet rasant de la coupe du trou allumait encore les cônes, les chanfreins et les alésages des tubes.
  const variantesBouge = [new Map(), new Map()]; // matière (de base ou coupée) → sa variante « bouge » (trait ; trait et arêtes)
  function enBouge(m, aretes = false) {
    const parMat = variantesBouge[aretes ? 1 : 0];
    let v = parMat.get(m);
    if (!v) {
      v = m.clone();
      v.clippingPlanes = m.clippingPlanes; // mêmes plans de coupe (le clone en ferait des copies figées)
      v.onBeforeCompile = m.onBeforeCompile; // relief et capuchon de coupe du catalogue (le clone ne les garde pas)
      v.customProgramCacheKey = m.customProgramCacheKey;
      if (v.emissive) { v.emissive.set(BOUGE); v.emissiveIntensity = REMPLI_BOUGE_TETE; }
      lisereBouge(v, LISERE_TRAIT, { trait: true, aretes });
      parMat.set(m, v);
    }
    return v;
  }
  // Pièces soulignées : une ou deux au plus, choisies par la coupe parmi celles qui bougent et dont le nom est montré
  // (souligner()) ; quand tout bouge d'un bloc (tiges, tête et tube), seule la pièce qui porte le nom du bloc. Règle de
  // François : seule la pièce qui bouge (ou dont on parle) est soulignée, les autres gardent leur vraie couleur.
  let soulignes = new Set();
  /** Rendu de préparation de toutes les variantes de matières (prechauffe.js, appelé par la coupe au chargement de la
   *  vue) : chaque unité passe par chacun des états qu'elle peut prendre (coque entière ou ouverte, soulignée ou non :
   *  leurs variantes de matières sont faites à la demande), rendre() dessine chaque passe, puis tout revient comme
   *  avant. Sans cela, ces variantes compilaient leurs programmes pendant la première image où elles paraissaient
   *  (premier affichage de la vue, premier trait orange : à-coup). (Essai : la géométrie des arêtes vives n'est pas
   *  faite ici, le programme n'en dépend pas ; elle l'est au premier soulignement, comme avant.) */
  function preparer(rendre, seule = null) { // (seule : cette passe-là seulement ; rend leur nombre)
    const etats = (u) => {
      const coupes = u.train ? [true] : u.coque ? [false, true] : [false];
      const vus = u.id && !FINES.has(u.id) ? ['base', 'select'] : ['base'];
      return vus.flatMap((e) => coupes.map((c) => [e, c]));
    };
    const avant = new Map(); // maillage ou arêtes → [matière, géométrie]
    for (const u of unites) for (const o of u.objs) o.traverse((m) => { if (m.isMesh || m.isLine) avant.set(m, [m.material, m.geometry]); });
    const cles = unites.map((u) => u.cle), listes = unites.map(etats);
    for (const g of fantomes) g.visible = true; // (cote() les cache ensuite)
    const n = Math.max(...listes.map((l) => l.length));
    try {
      for (let k = 0; k < n; k++) {
        if (seule != null && k !== seule) continue;
        unites.forEach((u, i) => { const [e, c] = listes[i][k % listes[i].length]; u.cle = ''; poser(u, e, c, true); });
        rendre();
      }
    } finally {
      for (const [m, [mat, g]] of avant) { m.material = mat; m.geometry = g; }
      unites.forEach((u, i) => { u.cle = cles[i]; });
    }
    return n;
  }
  /** La même préparation, par petits morceaux : faire(objets) reçoit huit maillages à la fois dans une de leurs variantes, puis tout revient
   *  comme avant et la main est rendue (yield) : l'image peut se dessiner entre deux. Une variante déjà vue n'est pas refaite. */
  function* preparerEtale(faire, paquet = 8) {
    const vus = new Set(), dedans = new Set(), autres = [];
    for (const u of unites) for (const o of u.objs) o.traverse((m) => dedans.add(m));
    scene.traverse((m) => { if ((m.isMesh || m.isLine || m.isPoints) && !dedans.has(m)) autres.push(m); });
    for (let i = 0; i < autres.length; i += paquet) { faire(autres.slice(i, i + paquet)); yield; }
    for (let k = 0, n = 1; k < n; k++) {
      let l = null;
      for (let i = 0; !l || i < l.length; i += paquet) {
        n = preparer(() => {
          if (!l) { l = []; for (const m of dedans) { const cle = `${m.id}:${[].concat(m.material || []).map((x) => x.uuid)}`; if ((m.isMesh || m.isLine) && !vus.has(cle)) { vus.add(cle); l.push(m); } } }
          if (l.length) faire(l.slice(i, i + paquet));
        }, k);
        yield;
      }
    }
  }
  // Vue « Transparence » (coupe-verre.js) : la moitié avant de ce qui est ouvert (train, coques) n'est pas enlevée, elle
  // est en verre ; la moitié arrière garde son vrai acier.
  let enVerre = true; // (vue « Transparence » à la dernière image)
  const verre = creerVerre(), planVerre = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  for (const u of unites) {
    if (!u.train && !u.coque) continue;
    for (const o of u.objs) o.traverse((m) => {
      if (!m.isMesh || !m.material?.color) return;
      verre.ajouter(m, { plan: planVerre, teinte: m.material.color.clone().lerp(new THREE.Color(0xdfe7ee), 0.55), rang: u.train ? 2 : 1, racine: scene, vu: () => u.train || estOuverte(u.coque) });
    });
  }
  yield;
  yield* reel.pieces(unites, { scene, train, tete, repere: groupe, cle, contre, ouverte: (u) => estOuverte(u.coque) }); // (règle aussi les lampes)
  // bague indicatrice qui se déforme autour de la bille (la maille et sa tranche)
  const maillesIndic = [];
  indic.traverse((m) => { if (m.isMesh) maillesIndic.push(m); });
  const bagueSouple = creerBagueSouple({ meshes: [...maillesIndic, ...reel.tranches.filter((q) => maillesIndic.includes(q.mesh)).map((q) => q.t)], repere: tete, bas: loc(bIndic.min.x), haut: loc(bIndic.max.x), D });
  function surbrillance() {
    for (const u of unites) {
      const etatV = u.id && soulignes.has(u.id) ? 'select' : 'base'; // (on en parle sans qu'elle bouge : son nom, pas de trait)
      poser(u, etatV, u.train || (!!u.coque && estOuverte(u.coque)));
    }
  }

  // ------------------------------------------------------------------ pièces qui bougent
  // Demande de François (2026-12-17) : « on doit voir quelle pièce bouge ». Chaque image, le point d'attache du nom de
  // chaque pièce est suivi (repère du groupe rendu : x vers la couronne) ; une pièce qui se déplace de plus de 1,5 mm/s
  // est « en mouvement » (orange), et le reste 0,4 s après s'être arrêtée (pas de clignotement). Le sens donne la flèche et
  // le mot : monte (vers le collet), descend (vers la couronne), ou un mot propre à la pièce quand elle s'écarte de l'axe
  // ou s'en rapproche (verrous qui s'ouvrent, soupapes qui gonflent…). Ressorts : d'après leur longueur. Les pièces qui
  // glissent ensemble à la même vitesse (la tête entière, les tiges…) forment un ensemble : un seul nom pour tout le bloc.
  const PLURIEL = new Set(['verrous', 'soupapes', 'cliquets', 'butees', 'rondelles']);
  const RAYON = { verrous: ['sortent', 'se replient'], cliquets: ['s\'écartent', 'se referment'], soupapes: ['s\'élargissent', 'se resserrent'], indicatrice: ['cède', 'se referme'] };
  const RESSORTS = { ressort, ressortPiston: ressortP };
  // ensembles : [pièces qui doivent y être, nom, pluriel] (le premier qui convient)
  const ENSEMBLES = [
    [['tige', 'carotte'], 'Rods, head, inner tube, core (tiges, tête, tube intérieur et carotte)', true],
    [['tige', 'interieur'], 'Rods, head and inner tube (tiges, tête et tube intérieur)', true],
    [['overshot', 'carotte'], 'Overshot, head, inner tube, core (overshot, tête, tube intérieur et carotte)', true],
    [['overshot', 'interieur'], 'Overshot, head and inner tube (overshot, tête et tube intérieur)', true],
    [['tige', 'lance'], 'Rods and outer tube (tiges et tube extérieur)', true], // (étape 9, de près : c'est l'outer tube qu'on voit)
    [['tige'], 'Rods and outer tube (tiges et tube extérieur)', true],
    [['overshot', 'lance'], 'Overshot and spearhead (overshot et lance)', true], // (la douille a son nom à elle)
    [['interieur', 'lance'], 'Head and inner tube (tête et tube intérieur)', true],
    [['interieur'], 'Inner tube and bearing housing (tube intérieur et boîtier des roulements)', true],
    [['overshot'], 'Overshot (au bout du câble)', false],
    [['piston', 'douille'], 'Latch piston and case (piston et douille)', true],
  ];
  const precPos = new Map(), precRessort = new Map();
  const bouge = new Map(); // id → { dx, dy (sens, repère du groupe rendu), verbe, t, groupe (nom de l'ensemble ou null) }
  let planVu = ''; // plan de l'image d'avant
  let horloge = 0, vecu = 0; // (vecu : temps réel, même au ralenti ; durée des mots)
  const _m1 = new THREE.Vector3();
  const visibleDans = (o) => { for (let q = o; q; q = q.parent) if (!q.visible) return false; return true; };
  function mouvements(dt) {
    if (!(dt > 0)) return; // en pause : on garde les pièces qui bougeaient
    horloge += dt;
    placer(groupe);
    const axiaux = []; // pièces qui glissent le long de l'axe (regroupées ensuite par vitesse)
    for (const t of etiquettes) {
      if (!visibleDans(t.obj)) { precPos.delete(t.id); continue; }
      const w = groupe.worldToLocal(t.obj.localToWorld(_m1.copy(t.p)));
      const prec = precPos.get(t.id);
      precPos.set(t.id, w.clone());
      if (!prec) continue;
      const dx = w.x - prec.x, dr = Math.hypot(w.y, w.z) - Math.hypot(prec.y, prec.z), dy = w.y - prec.y; // (dr : vrai rayon ; une soupape qui tourne sur place ne « se resserre » pas)
      const d = Math.hypot(dx, dy);
      if (d > 0.08) continue; // saut (pièce qui réapparaît ailleurs) : pas un mouvement
      let verbe = null, axial = false;
      const ressortL = RESSORTS[t.id];
      if (ressortL) {
        const s = ressortL.scale.x, s0 = precRessort.get(t.id) ?? s;
        precRessort.set(t.id, s);
        if (Math.abs(s - s0) / dt > 0.01) verbe = s < s0 ? 's\'écrase' : 'se détend';
      }
      if (!verbe && d / dt > (planVu === 'retrait' ? 0.0006 : 0.0015)) { // (étape 9 : les tiges partent tout doucement, leur mot vient avec leurs flèches, avant celui du ressort)
        const pl = PLURIEL.has(t.id);
        // s'écarter de l'axe ou s'en rapprocher compte plus que glisser : les soupapes montent un peu et gonflent
        if (RAYON[t.id] && Math.abs(dr) > 0.3 * Math.abs(dx) && Math.abs(dr) / dt > 0.0008) verbe = RAYON[t.id][dr > 0 ? 0 : 1];
        else if (Math.abs(dx) > 0.3 * d) { verbe = dx > 0 ? (pl ? 'descendent' : 'descend') : (pl ? 'montent' : 'monte'); axial = true; } // (une pièce qui tourne sur place ne « monte » pas)
      }
      if (verbe) {
        const b = { dx: d ? dx / d : 1, dy: d ? dy / d : 0, verbe, t: vecu, groupe: null, vx: dx / dt };
        bouge.set(t.id, b);
        if (axial) axiaux.push([t.id, b]);
      }
    }
    // ensembles : pièces qui glissent dans le même sens à la même vitesse (à 12 % près)
    axiaux.sort((a, b) => a[1].vx - b[1].vx);
    for (let i = 0; i < axiaux.length;) {
      const v0 = axiaux[i][1].vx;
      let j = i + 1;
      while (j < axiaux.length && Math.sign(axiaux[j][1].vx) === Math.sign(v0)
        && Math.abs(axiaux[j][1].vx - v0) <= 0.12 * Math.max(Math.abs(v0), Math.abs(axiaux[j][1].vx)) + 0.0003) j++;
      const bloc = axiaux.slice(i, j), ids = bloc.map(([id]) => id);
      const E = ids.length >= 2 ? ENSEMBLES.find(([req]) => req.every((r) => ids.includes(r))) : null;
      if (E) {
        const verbe = v0 > 0 ? (E[2] ? 'descendent' : 'descend') : (E[2] ? 'montent' : 'monte');
        for (const [, b] of bloc) { b.seul = b.verbe; b.groupe = E[1]; b.verbe = verbe; } // (seul : le mot de la pièce nommée à part)
      }
      i = j;
    }
    for (const [id, b] of bouge) if (vecu - b.t > 0.4) bouge.delete(id);
  }
  /** Oublie les positions précédentes (saut d'un chapitre à l'autre : ce n'est pas un mouvement). */
  function oublier(eauAussi = true) { precPos.clear(); precRessort.clear(); bouge.clear(); precReglage.saut = true; if (eauAussi) eauT.sauter(); }

  // ------------------------------------------------------------------ mise à jour
  let tLecon = 0;
  const precReglage = { rg: 0, ec: 0, saut: true }; // réglage de l'écart à l'image précédente (saut : pas de précédente)
  const allumes = new Set();
  const contacts = []; // [id, verbe, dx, dy, genre] : pièces qui poussent, butent ou cèdent à cette image ; genre : 'choc' (le mot du coup : « clac ! »), 'eau', 'rot' (tourne), 'agent' (ce qui pousse ou tire : toujours nommé)

  /**
   * e = { k (retrait : null pendant le forage, 0 → 1 pendant l'ajout de tige), passe (0 → 1), debit (0 → 1), fore, u (avance
   * dans l'explication, séquence de la coupe ; sinon, celle de la boucle des explications) }.
   * dt : temps de l'image (0 en pause) ; dtReel : temps réel. Renvoie { texte, allume, centre, largeur, plan } (centre et
   * largeur : cadrage voulu, en m, dans le repère du groupe rendu ; plan : nom du plan, la caméra suit exactement le centre
   * tant que le plan ne change pas — overshot qui descend, tube vide pompé — et glisse en douceur d'un plan à l'autre).
   */
  function maj(e, dt, dtReel) {
    const k = e.k;
    const passe = Math.max(0, Math.min(1, e.passe ?? 0));
    allumes.clear();
    ouverts.clear();
    const allume = (...ids) => ids.forEach((i) => allumes.add(i));
    const ouvrir = (...ids) => ids.forEach((i) => ouverts.add(i)); // coques ouvertes pour voir ce qu'elles cachent
    let texte = '', centre = (tLance + h0) / 2, largeur = (1.05 * (tLance - h0)) / K_D, plan = 'repos', u = e.u ?? null; // (toute la tête)
    // h : tiges levées ; dz : tube intérieur poussé (+) ou tiré (−) par rapport à la tête ; monte : tête remontée par le
    // câble ; glisse : lance et douille tirées (seule : la lance, avant sa goupille) ; aV : angle des verrous ; xBouche : bouche de l'overshot (null : caché)
    let h = 0, dz = 0, monte = 0, glisse = 0, seule = 0, aV = A_OUVERT, xBouche = null, aC = A_FERME, plein = true, bl = null, pres = 0, pousse = 0;
    let visibleTete = true, cale = false; // cale : la tête est arrêtée par un contact (« bloqués ! », « toc ! », « clac ! »)
    contacts.length = 0;
    if (k == null) {
      const ferme = ecraseSoupapes(passe);
      dz = DV * ferme;
      if (ferme > 0.02) {
        allume('soupapes', 'boitier', 'carotte', 'bouchon');
        if (passe > 0.972) contacts.push(['carotte', 'pousse', -1, 0]);
        if (passe >= COUPS.ferme) contacts.push(['soupapes', passe < 0.9932 ? 'ferment !' : 'fermées', 0, 1, passe < 0.9932 ? 'choc' : '']); else if (ferme > 0.08) contacts.push(['soupapes', 's\'élargissent', 0, 1]); // (le mot de la phrase ; la pile monte aussi, de quelques millimètres)
        texte = 'Tube plein : le core (carotte) pousse l\'inner tube cap (bouchon) et l\'inner tube (tube intérieur) vers le haut. Le spindle bearing housing (boîtier des roulements) remonte et écrase les shut-off valves (soupapes d\'arrêt) contre la collerette du spindle (broche) : elles s\'élargissent et ferment presque tout le passage de l\'eau. La pression monte : signal d\'arrêter la run (passe) et de changer le tube. Même signal en cas de core block (carotte coincée).';
        centre = (vBas + vHaut) / 2 - 0.02 * K_D; largeur = 0.22; plan = 'plein';
        // vue « Transparence » : on voit la carotte pousser le bouchon à travers le tube intérieur (vidéo Fordia, 1:03)
        if (enVerre) { ouvrir('interieur', 'bouchon'); centre = (vHaut + h0) / 2 + 0.008 * K_D; largeur = vHaut - h0 + 0.18 * K_D; plan = 'plein-verre'; }
        const w = entre(passe, 0.98, 0.988) * (1 - entre(passe, 0.9945, 0.999)); // au moment où elles ferment, la caméra s'approche des soupapes (à droite du milieu : la phrase est en haut à gauche)
        centre = mix(centre, (vBas + vHaut) / 2 + 0.028 * K_D, w); largeur = mix(largeur, 0.17, w);
      } else if (e.fore) {
        if (e.u != null || e.lecon != null || e.tenu) tLecon = Math.floor(tLecon / 7) * 7 + (dt > 0 ? (tLecon % 7) + dtReel : tLecon % 7) % 7; else if (dt > 0) tLecon += dtReel; // (choisie, ou vue tenue : la même se rejoue ; Pause : elle attend)
        // e.lecon : explication imposée (séquence de la coupe) ; sinon elles passent l'une après l'autre (7 s chacune)
        const n = e.lecon != null ? e.lecon % LECONS.length : Math.floor(tLecon / 7) % LECONS.length;
        const L = LECONS[n];
        allume(...(n === 1 && e.u != null ? PIECES_GOUTTE[Math.min(4, Math.floor(e.u * 5))] : L.allume)); ouvrir(...L.ouvre); texte = L.texte; centre = L.centre; largeur = L.largeur; plan = `lecon${n}`;
        u ??= (tLecon % 7) / 7;
        if (n === 1 && e.u != null) { // l'eau pousse sur l'épaulement, qui ferme le tour de la tête : elle n'a qu'un chemin, par le dedans
          const w = 1 - entre(u, 0.85, 0.92); // la caméra suit la goutte de près, puis recule : tout le trajet
          centre = mix(centre, h0 + eauT.regard(u), w); largeur = mix(largeur, 0.29, w);
          if (u >= GOUTTE.bute && u < GOUTTE.entre) contacts.push(['epaulement', u < GOUTTE.ferme ? 'l\'eau bute !' : 'ferme le passage', 1, 0, u < GOUTTE.ferme ? 'choc' : '']);
        }
        if (n === 2 && e.reglage?.tete) { // à la surface : le contre-écrou resserré bloque la broche, l'écart est réglé
          const v = avanceReglage(u), w = Math.max(1 - entre(v, 0.27, 0.36), entre(v, 0.7, 0.78)); // (de près quand on desserre l'écrou, et quand on le resserre)
          centre = mix(centre, X_ECROU, w); largeur = mix(largeur, 0.15, w); pres = 0.4 * w;
          if (v >= SERRE) contacts.push(['ecrou', 'clac ! réglé', 0, 1, 'choc']);
        }
        if (n === 0) { // d'abord ce qui tourne et ce qui ne tourne pas, puis de près sur les roulements, entre les deux
          const w = entre(u, 0.4, 0.55);
          centre = mix(centre, X_BUTEES, w); largeur = mix(largeur, 0.135, w);
          if (w > 0.5) contacts.push(['butees', 'roulent', 0, 1, 'rot']);
        } else if (n === 1 && e.u == null) { // le front de l'eau (eau-tete.js) : où elle en est de son trajet dans la tête (séquence : eau-etapes.js)
          const q = ETAPE_EAU[eauT.front().id];
          if (q) contacts.push([q[0], q[1], 1, 0, 'eau']);
        } else if (n === 3) { // la carotte pousse le tube vers le haut : les verrous butent, 0,5 mm plus haut (jeu de lcBas)
          pousse = pousseVerrous(u);
          monte = (lcBas - hautBec) * Math.min(1, pousse / 0.6); cale = pousse > 0;
          if (pousse > 0.04 && e.u != null) contacts.push(['corpsHaut', 'poussés par le core', -1, 0, '', 'Head and inner tube (tête et tube intérieur)']); // (ce qui pousse est hors de la vue : le nom le dit)
          if (pousse > 0.6) { const coup = eclatVerrous(u) >= 0; contacts.push(['verrous', coup ? 'bloqués !' : 'bloqués', -1, 0, coup ? 'choc' : ''], ['raccordV', '', 1, 0]); } // (raccord : son bout en orange, sans mot, il n'avait que 0,3 s pour être lu)
        } else if (n === 4 && u > 0.3) contacts.push(['epaulement', 'appuie', 1, 0], ['bague', e.u != null ? '' : 'porte le tube', -1, 0]); // (séquence : la phrase le dit déjà ; sans ce mot, les deux noms tiennent)
      } else if ((e.debit ?? 0) > 0.3) {
        const L = LECONS[1];
        allume(...L.allume); ouvrir(...L.ouvre); texte = L.texte; centre = L.centre; largeur = L.largeur; plan = 'lecon1';
      } else {
        allume('verrous', 'epaulement', 'bague', 'lance', 'bille', 'soupapes', 'boitier'); // (à l'arrêt : les grandes pièces de la tête, par leur nom)
        ouvrir('douille', 'corpsHaut', 'corpsBas', 'epaulement', 'indicatrice', 'boitier', 'bouchon'); // à l'arrêt aussi, on voit dedans
        texte = 'Rotation arrêtée : le head assembly (tête) reste verrouillé au fond, posé sur la landing ring (bague d\'appui).';
      }
    } else if (k < 0.1) {
      // les tiges montent : d'abord de la course des soupapes et du ressort (le tube reste), puis la carotte casse
      h = (DV + TR) * ecraseRessort(k) + (RECUL - DV - TR) * jourCasse(k);
      dz = Math.max(-TR, DV - h);
      const casse = k >= 0.066;
      allume('ressort', 'exterieur', 'bouchon', casse ? 'interieur' : 'ecrouBas'); // bouchon : pièce de la tête nommée dans la vidéo Fordia
      if (enVerre) ouvrir('interieur');
      ouvrir('boitier', 'bouchon'); // le ressort et l'écrou du bas sont dans le boîtier et le bouchon
      texte = casse
        ? `L'inner tube (tube intérieur) s'appuie sur l'épaulement dans la bit (couronne) : la force des rods (tiges) passe par la bit et casse le core (carotte). ${P.taille === 'B' ? 'Il faut 2 à 3 tonnes pour casser un core B (vidéo Fordia).' : `La vidéo Fordia donne 2 à 3 tonnes pour un core B ; pas de chiffre pour un core ${P.taille}, plus gros.`}`
        : 'Fin de la run (passe) : on lève les rods (tiges) et l\'outer tube (tube extérieur). L\'inner tube (tube intérieur), retenu par le core (carotte), reste en place : les shut-off valves (soupapes) se rouvrent, puis le compression spring (ressort de compression) s\'écrase entre l\'écrou du bas et le roulement, jusqu\'à ce que l\'inner tube s\'appuie sur l\'épaulement dans la bit (couronne).';
      // le bas du tube touche l'épaulement de la couronne : le ressort est écrasé, la couronne porte le tube
      if (k >= COUPS.fond && k < 0.0675) contacts.push(['ressort', k < 0.0605 ? 'écrasé !' : 'écrasé', -1, 0, k < 0.0605 ? 'choc' : ''], ['bouchon', 'appuyés dans la bit', 1, 0, '', 'Inner tube and its cap (tube intérieur et son bouchon)']);
      centre = X_RESSORT - Math.min(h, DV + TR); largeur = 0.3; plan = 'retrait'; // (la caméra reste avec le tube : ce sont les tiges qui montent)
    } else if (k < 0.66) {
      h = RECUL;
      dz = -TR * (1 - entre(k, 0.42, 0.46));
      const xArrive = tLance + 0.012 - X_POINTE + 0.004; // bouche de l'overshot quand ses crochets touchent la lance
      if (k < 0.34) {
        allume('overshot');
        if (enVerre) { ouvrir('overshot'); allume('lance', 'cliquets', 'ressortCliquets', 'axeCliquets'); } // (ses cliquets se voient dès la descente)
        texte = 'L\'overshot de surface (Excore II) descend dans les rods (tiges) au bout du wireline (câble), par son poids, dans un trou descendant. Trou à plat ou montant : on prend un overshot souterrain, poussé par l\'eau de la pompe.';
        // vite dans les tiges, puis plus lentement à l'approche de la tête ; la caméra l'attend, puis le suit
        xBouche = xArrive + 2.6 * (1 - entre(k, 0.12, 0.34)) ** 2;
        // (séquence : la caméra reste sur la lance, qui ne bouge pas ; c'est l'overshot qui arrive)
        centre = e.u != null ? tLance + 0.06 * K_D : Math.min(xArrive + 2.2, Math.max(tLance + 0.06 * K_D, xBouche + 0.02 * K_D)); largeur = 0.34; plan = 'overshot';
      } else if (k < 0.36) {
        allume('cliquets', 'lance', 'overshot');
        if (k >= 0.3565) allume('ressortCliquets', 'axeCliquets'); // (l'axe et le ressort : une fois accroché, plus rien ne bouge)
        ouvrir('overshot'); // les cliquets sont dans la tête de l'overshot
        texte = 'Les lifting dogs (cliquets de levage) de l\'overshot, des crochets qui pivotent sur leur pivot pin (axe), glissent sur le cône de la spearhead (lance), s\'écartent, puis leur dog spring (ressort) les referme sous sa tête : l\'overshot tient la tête de l\'inner tube (tube intérieur).';
        xBouche = mix(xArrive, xBoucheTient, entre(k, 0.34, COUPS.passeLance));
        // (« s'écartent » s'arrête avant que les flèches changent de sens ; ils se referment sans mot : le « clac ! accroché » suit en 0,35 s)
        if (k > 0.346 && k < COUPS.passeLance - 0.0006) contacts.push(['cliquets', 's\'écartent', 0, 1]); else if (k >= COUPS.passeLance - 0.0006 && k < COUPS.accroche) contacts.push(['cliquets', '', 0, -1]);
        cale = k >= COUPS.passeLance;
        if (k >= COUPS.accroche) contacts.push(['cliquets', k < 0.3585 ? 'clac ! accroché' : 'tiennent la lance', 0, -1, k < 0.3585 ? 'choc' : '']);
        centre = tLance + 0.018 * K_D; largeur = 0.26; plan = 'cliquets'; // (le contact un peu à droite du milieu : l'éclat entier dans la vue, le ressort des cliquets aussi)
      } else {
        seule = V.jeuLance * entre(k, 0.36, 0.3645); glisse = V.course * tireDouille(k);
        // la tête et le tube plein remontent ; ils passent devant la bague d'appui et sortent du cadre (séquence : libérée, la
        // tête attend sur sa bague ; c'est l'étape suivante qui la fait décoller)
        monte = (e.u != null ? 0 : 0.06) * entre(k, 0.395, 0.42) + 3.6 * entre(k, 0.42, 0.6);
        xBouche = xBoucheTient + glisse + seule;
        aV = V.angle(glisse); // le bas des fenêtres de la douille referme les verrous
        if (k < 0.42) {
          allume('douille', 'verrous', ...(e.u != null && k < COUPS.libre ? [] : ['raccordV', k < 0.395 ? 'corpsHaut' : 'bague'])); // (séquence : la douille et les verrous, seuls) // (raccord : la phrase « Libéré » en parle) corps des verrous : nommé dans la vidéo Fordia
          ouvrir('douille', 'corpsHaut', 'overshot');
          texte = 'Le câble tire la spearhead (lance) : la base de lance et la latch retracting case (douille de rétraction) montent et replient les latches (verrous). Libérée du locking coupling (raccord de verrouillage), la tête quitte la landing ring (bague d\'appui).';
          if (k > 0.36006 && k < 0.369) contacts.push(['cliquets', 'tire', -1, 0, 'agent', 'Overshot (au bout du câble)']); // (d'abord ce qui tire, tant qu'on le voit ; la caméra arrivée)
          if (k > 0.362 && k < COUPS.libre) contacts.push(['douille', 'rentre les verrous', -1, 0]); // (la pièce de la phrase : nommée seule tant qu'elle les pousse)
          if (k >= COUPS.libre) contacts.push(['verrous', k < 0.401 ? 'libérés !' : 'libérés', 0, -1, k < 0.401 ? 'choc' : '']);
          else if (Math.abs(aV - A_OUVERT) > 0.02) contacts.push(['verrous', 'se replient', 0, -1]); // (jusqu'au coup, même quand ils ralentissent)
          // (la lance qu'on tire et les verrous dans la même image ; au coup, de plus près, les verrous ; puis la bague d'appui que la tête quitte)
          const w = entre(k, 0.361, 0.374);
          centre = mix(tLance - 0.13 * K_D, xPivot + 0.045 * K_D, w); largeur = mix(0.34, 0.3, w); plan = 'verrous';
        } else {
          allume('bague', 'epaulement');
          texte = 'Le wireline (câble) remonte la tête et l\'inner tube (tube intérieur) plein jusqu\'à la foreuse. La landing ring (bague d\'appui) reste au haut de l\'outer tube (tube extérieur), prête pour le tube vide.';
          centre = lr1 + 0.07 * K_D; largeur = 0.3; plan = 'remontee';
          visibleTete = monte < 3.5;
        }
      }
    } else {
      // tube vide : pompé dans les tiges, posé (chapitre 17), coup de pression (18), verrous ouverts (19). Vidéo Fordia
      // 2:45 à 3:13 : le tube arrive et s'arrête net quand l'épaulement d'appui (landing shoulder) touche la bague d'appui
      // (landing ring) ; coup de pression de l'indicateur ; puis les verrous (latches) s'ouvrent sous le bas du raccord de
      // verrouillage (locking coupling) et le tube ne peut plus remonter (3:03).
      plein = false;
      // tiges redescendues à la fin, une fois le tube verrouillé (k 0,955 à 0,995)
      h = RECUL * (1 - redescente(k));
      // pompé à vitesse régulière, vite dans les tiges (chapitre 16, k 0,68 → 0,8), plus lentement les derniers 30 cm
      // pour qu'on le voie arriver (chapitre 17) ; il s'arrête net quand l'épaulement touche la bague d'appui (K_POSE).
      // Vitesses à l'œil, valeurs non validées.
      const K_POSE = 0.85, APPROCHE = 0.3;
      monte = k < 0.8 ? APPROCHE + (2.6 - APPROCHE) * (0.8 - k) / 0.12 : APPROCHE * Math.max(0, K_POSE - k) / (K_POSE - 0.8);
      cale = k >= K_POSE && k < 0.955; // (posé, puis verrouillé)
      visibleTete = k >= 0.68;
      bl = cheminBille(k, INDICATEUR); // bille et bague indicatrice (tete-bille.js) : avant la bague jusqu'au coup de pression
      // verrous : pressés contre l'alésage tant que le tube descend et pendant le coup de pression, puis ils s'ouvrent
      // sous le raccord de verrouillage, poussés par le piston et son ressort (k 0,903 à 0,925)
      const ouvre = ouvreVerrous(k);
      aV = mix(A_ALESAGE, A_OUVERT, ouvre);
      glisse = V.leve(aV); // piston tenu levé par les verrous, puis poussé entre eux par son ressort
      if (k < 0.68) {
        allume('bague');
        texte = 'Pendant ce temps, à la surface : le tube plein sort des rods (tiges) et part à la core table (table à carottes) ; un empty inner tube (tube intérieur vide) est enfilé, puis la nouvelle rod (tige) est ajoutée. Au fond, la landing ring (bague d\'appui) attend le tube vide.';
        centre = lr1 + 0.07 * K_D; largeur = 0.3; plan = 'surface';
      } else if (k < 0.76) {
        allume('bille', 'indicatrice');
        ouvrir('corpsBas', 'epaulement', 'corpsHaut', 'douille', 'indicatrice'); // (l'eau qui pousse sur la bille se voit)
        texte = 'Pumping in (tube vide en route) : la pompe le pousse dans les rods (tiges). La ball (bille) est posée sur la landing indicator bushing (bague indicatrice) : l\'eau ne traverse pas la tête, elle la pousse comme un piston.';
        centre = xBilleHaut + monte; largeur = 0.3; plan = 'pompage';
      } else if (k < 0.86) {
        // gros plan sur la bague d'appui : la caméra suit l'épaulement, puis s'arrête à 6 cm de la bague (le tube entre
        // dans le cadre fixe et s'arrête net) ; le cadre se resserre à l'approche (valeurs à l'œil, non validées)
        const pose = k >= K_POSE;
        allume('epaulement', 'bague', 'bille');
        ouvrir('corpsBas', 'epaulement', 'corpsHaut', 'douille', 'indicatrice'); // (la bille se voit, assise sur la bague indicatrice pendant toute la descente)
        texte = pose
          ? 'Arrêt net : le landing shoulder (épaulement d\'appui) de la tête touche la landing ring (bague d\'appui), au haut de l\'outer tube (tube extérieur). Le tube vide est posé au fond.'
          : 'Le tube vide arrive, poussé par l\'eau de la pompe : la ball (bille), assise sur la landing indicator bushing (bague indicatrice), empêche l\'eau de traverser la tête. Ses latches (verrous) frottent contre l\'intérieur des rods (tiges) et du locking coupling (raccord de verrouillage) ; le landing shoulder (épaulement d\'appui) approche de la landing ring (bague d\'appui).';
        // (séquence : la bague d'appui, vissée au tube extérieur, reste à sa place à l'écran ; c'est le tube qui arrive)
        centre = lr1 + 0.015 * K_D + (e.u != null ? 0 : Math.max(0, monte - 0.06 * K_D));
        largeur = 0.17 + Math.min(0.13, Math.max(0, monte - 0.06 * K_D));
        plan = 'arrive';
        if (pose) contacts.push(['bague', k < 0.8528 ? 'toc ! arrêté' : e.u != null ? '' : 'l\'arrête net', -1, 0, k < 0.8528 ? 'choc' : ''], ['epaulement', 'posé', 1, 0]); // (le coup se lit sur la bague : c'est elle que dit la phrase)
      } else if (k < 0.9) {
        allume('bille', 'indicatrice', ...(bl.force > 0.25 || bl.passe > 0 ? [] : ['epaulement', 'bague']));
        ouvrir('corpsBas', 'epaulement', 'corpsHaut', 'douille', 'indicatrice'); // (l'eau qui pousse sur la bille se voit)
        texte = 'Posé : le landing shoulder (épaulement d\'appui) sur la landing ring (bague d\'appui) ferme le passage autour de la tête. La pression monte : la ball (bille) s\'enfonce dans la landing indicator bushing (bague indicatrice) de 600 psi, qui s\'écarte et résiste. Puis la bague cède : la bille passe d\'un coup sec, l\'eau la suit et la pression retombe. Ce coup de pression dit au foreur que le tube est posé. Si elle reste haute, on ne fore pas.';
        // la caméra s'approche de la bille pendant que la pression monte, puis recule un peu : on suit l'eau repartie
        pres = entre(k, 0.862, 0.87) * (1 - 0.6 * entre(k, POSE.calme, 0.893));
        const xInd = (bIndic.min.x + bIndic.max.x) / 2 - 0.006 * K_D;
        centre = mix(lr1 + 0.03 * K_D, xInd, pres); largeur = mix(0.2, 0.13, pres); plan = 'pose';
        if (bl.passe > 0) { if (bl.eclat >= 0) contacts.push(['bille', 'passe !', 1, 0, 'choc'], ['indicatrice', 'cède', 0, -1]); } else if (bl.force > 0.12) contacts.push(['bille', 'poussée par l\'eau', 1, 0], ['indicatrice', 'résiste', -1, 0]);
      } else {
        allume('verrous', 'raccordV', ...(k < 0.93 ? (e.u != null ? ['ressortPiston'] : ['piston', 'ressortPiston']) : [])); // (le ressort pousse le piston entre les verrous)
        ouvrir('douille', 'corpsHaut');
        if (k < 0.93) {
          texte = 'Les latches (verrous) sortent sous le bas du locking coupling (raccord de verrouillage) : le latch piston (piston des verrous) et son ressort les poussent vers l\'extérieur. Le tube est verrouillé.';
          if (k >= COUPS.clac) contacts.push(['verrous', k < 0.914 ? 'clac ! sortis' : 'sortis', 0, 1, k < 0.914 ? 'choc' : '']);
          else if (ouvre > 0.02) contacts.push(['verrous', 'sortent', 0, 1]);
        } else if (k < 0.955) {
          texte = 'Le tube ne peut plus remonter : si le core (carotte) le pousse vers le haut, le bec des latches (verrous) bute contre le bas du locking coupling (raccord de verrouillage). Mal verrouillé, il remonterait dans les rods (tiges) en forant (vidéo Fordia 3:03).';
        } else texte = 'Tube verrouillé : les tiges redescendent, la couronne revient au fond du trou ; le forage peut reprendre.';
        centre = (xPivot + lcBas) / 2 + 0.014 * K_D; largeur = k < 0.955 ? 0.17 : 0.24; plan = 'verrouille';
      }
    }

    // ---------------- positions
    const aSec = !!e.reglage?.tete; // écart réglé à la surface : la tête est sortie des tiges, sans eau
    gTrain.position.x = h; gTrain.visible = !aSec;
    tete.visible = visibleTete;
    tete.position.x = h0 + h + monte;
    // tube intérieur (dz, par rapport à la tête) : avant la casse, il reste où la carotte le tient pendant que la tête monte
    // réglage de l'écart (e.reglage, séquence de la coupe) : la broche dévissée descend (vers la couronne, −x ici) avec
    // tout ce qu'elle porte (pile des soupapes, roulements, ressort, écrou du bas, tube intérieur) ; le contre-écrou tourne
    // sur place (desserré, puis resserré)
    const R_ = e.reglage, rg = R_?.tete ? R_.reglage : 0;
    gBas.position.x = dz - rg;
    tournerAxe(broche, (-rg / PAS_ECROU) * 2 * Math.PI, -rg); // (même filet que le contre-écrou)
    tournerAxe(ecrouBas, 0, -rg);
    tournerAxe(ecrou, R_?.tete ? -R_.ecrou * 2.5 * Math.PI : 0, R_?.tete ? -R_.ecrou * 1.25 * PAS_ECROU : 0); // 1 tour 1/4 (valeur non validée) : il s'éloigne du corps, vers la couronne
    gLance.position.x = glisse; gTire.position.x = glisse + seule;
    for (const v of verrous) v.rotation.z = -v.userData.s * aV;
    // le piston monte avec la douille (gLance) ; son ressort s'écrase contre le guide, vissé au bout du col
    etirer(ressortP, loc(bRessortP.min.x), loc(bRessortP.max.x), loc(bRessortP.min.x) + glisse, loc(bRessortP.max.x), pRessortP);
    // ressort de compression : de l'écrou du bas (fixe) au roulement qui le coiffe (suit le tube intérieur)
    etirer(ressort, loc(bRessort.min.x), loc(bRessort.max.x), loc(bEcrouBas.max.x) - rg, loc(hautRessort) + dz - rg, pRessort);
    // soupapes : la pile monte avec le boîtier (dz > 0) ; contre la collerette de la broche, les soupapes s'écrasent et gonflent
    const leve = Math.max(0, dz), ecrase = Math.max(0, leve - jeuPile);
    const nS = pile.filter((q) => q.soupape).length;
    let curseur = pile[0].a0 + leve - rg;
    const gonfle = 1 + (GONFLE_MAX - 1) * Math.min(1, ecrase / ECRASE_MAX);
    for (const q of pile) {
      const ep0 = q.a1 - q.a0;
      const ep = q.soupape ? Math.max(ep0 * 0.4, ep0 - ecrase / nS) : ep0;
      etirer(q.o, loc(q.a0), loc(q.a1), loc(curseur), loc(curseur + ep), q.p0.x);
      if (q.soupape) { q.o.scale.y = q.s0.y * gonfle; q.o.scale.z = q.s0.z * gonfle; }
      curseur += ep;
    }
    // bille : assise sur la bague indicatrice pendant tout le pompage, à travers à la pose, sur son siège ensuite ; juste
    // avant que la bague cède, elle tremble (0,1 mm) ; la bague se déforme autour d'elle
    const xB = bl ? bl.x + (dt > 0 && bl.force > 0.6 ? 0.0001 * bl.force ** 4 * Math.sin(horloge * 95) : 0) : xBille0;
    bille.position.x = pBille + (xB - xBille0) - rg; // (posée au bout de la broche, elle la suit pendant le réglage)
    bagueSouple.maj(xB, bl ? bl.retour : -1);
    // carotte : son haut arrive sous le bouchon quand le tube est plein (passe 0,96) ; tube vide : pas de carotte
    const xHaut = xHautCarotte - (1 - Math.min(1, passe / 0.96)) * 3.0;
    carotte.visible = plein && !carotteOtee && (k != null || xHaut > h0 - 0.75);
    carotte.position.x = k != null ? xHautCarotte : xHaut;
    carotte.scale.x = 3.0;

    // overshot : sur l'axe ; ses cliquets s'écartent sur la tête de la lance
    ov.visible = xBouche != null && visibleTete;
    if (ov.visible) {
      ov.position.x = xBouche + h + monte;
      if (k < 0.36) {
        // pointe du crochet au droit de la lance (la lance est fixe dans ce repère)
        const xP = xBouche + X_POINTE, r = plusGros(rLance, xP, xP + L_BEC + 0.0015, tLance);
        aC = r > 0 ? Math.max(A_FERME, angleCliquet(r + 0.0004)) : A_FERME;
        aC = mix(aC, A_TIENT, entre(k, COUPS.passeLance, COUPS.accroche)); // la tête de la lance passée, le ressort les referme d'un coup
      } else aC = A_TIENT;
      for (const c of cliquets) c.rotation.z = -c.userData.s * aC;
      for (const o of PIECES.ressortCliquets) o.scale.y = serre(aC); // écrasé entre les queues quand les becs s'ouvrent
    }

    // ---------------- eau (eau-tete.js) : par la tête quand le tube est en place et que la pompe tourne
    // - tube plein : les soupapes ferment ; l'eau ralentit, s'arrête et se tasse en amont, plus rien en aval ;
    // - tube vide pompé, puis posé : la bille ferme la tête ; l'eau pousse derrière elle comme un piston et se tasse sur
    //   la bille ; quand la bille passe la bague indicatrice, l'eau repart et traverse la tête.
    const vide = !plein && k <= 0.9;
    eauT.maj({
      debit: e.debit ?? 0, dt, dtReel, visible: visibleTete && !aSec, soupape: Math.min(1, Math.max(0, dz) / DV), vide, passe: bl ? bl.passe : 1, monte,
      xBille: loc(xB), elan: bl ? entre(k, POSE.cede, POSE.tombe) * (1 - entre(k, POSE.coule, 0.892)) : 0,
      place: vide || k == null || k > 0.9 || k < 0.36, // tube en place (jusqu'à ce que les verrous se replient), ou qui arrive
      posee: vide && monte <= 0.004, train: h0 + h, bas: monte + dz - rg, parcours: plan === 'lecon1' && e.u != null ? e.u : null, entiere: entier, voile: enVerre && !entier && plan === 'lecon1', corpsFerme: !estOuverte('corpsBas'), hautFerme: !estOuverte('corpsBas') && !estOuverte('corpsHaut'), rendu,
    });

    if (eauT.dort) eauT.dort.visible = !aSec; // (à la surface, tête sèche ; remise ensuite : elle restait cachée jusqu'à la fin de la séquence)

    // ---------------- cliquets coupés à l'alésage (plans dans le repère du monde)
    placer(groupe);
    for (const [, { local, monde }] of planesCliquet) monde.copy(local).applyMatrix4(ov.matrixWorld);

    if (dt > 0) vecu += Math.min(0.1, dtReel ?? dt); else if (plan !== planVu) bouge.clear(); // (en pause, une autre explication : les mots de celle d'avant s'en vont)
    planVu = plan;
    mouvements(dt);
    if (cale) for (const [id, b] of bouge) if ((id !== 'bille' || b.groupe) && /^(monte|descend|se referment)/.test(b.verbe)) bouge.delete(id); // (arrêtée par un contact : jamais deux verbes contraires ; la bille, elle, peut encore bouger seule)
    // pièces qui se touchent ou qu'on pousse sans qu'elles se déplacent assez pour compter « en mouvement » (bague
    // d'appui qui arrête le tube, verrous qui butent, piston qui pousse) : orange, flèche et mot quand même
    for (const [id, verbe, dx, dy, genre, bloc = null] of contacts) bouge.set(id, { dx, dy, verbe, t: vecu, groupe: bloc, vx: 0, genre }); // (bloc : nom montré à la place de celui de la pièce)
    // réglage de l'écart : la broche et le contre-écrou tournent ; leur nom dit ce qu'ils font (la rotation autour de l'axe
    // ne se lit pas comme un glissement), flèche le long de l'axe (x vers la couronne)
    if (dt > 0) {
      const ec = R_?.tete ? R_.ecrou : 0, vB = (rg - precReglage.rg) / dt, vE = (ec - precReglage.ec) / dt;
      const saut = precReglage.saut || Math.abs(rg - precReglage.rg) > 0.001 || Math.abs(ec - precReglage.ec) > 0.2; // saut : pas un mouvement
      precReglage.rg = rg; precReglage.ec = ec; precReglage.saut = false;
      if (saut) { bouge.delete('ecrou'); bouge.delete('broche'); } else {
        if (Math.abs(vE) > 0.05) bouge.set('ecrou', { dx: vE > 0 ? 1 : -1, dy: 0, verbe: vE > 0 ? 'se desserre' : 'se resserre', t: vecu, groupe: null, vx: 0 });
        if (Math.abs(vB) > 0.0003) bouge.set('broche', { dx: vB > 0 ? 1 : -1, dy: 0, verbe: vB > 0 ? 'tourne et descend' : 'tourne et monte', t: vecu, groupe: null, vx: 0 });
      }
    }
    for (const id of soulignes) if (!bouge.has(id)) soulignes.delete(id); // arrêtée : plus soulignée
    surbrillance();
    // trait orange et hachures des coupes : même largeur et même pas à l'écran, quelle que soit la finesse du rendu
    if (rendu) { const pr = rendu.getPixelRatio(); LARGEUR_TRAIT.value = TRAIT_PX * pr; PAS_HACHURES.value = pr; }
    return { texte, allume: allumes, bouge, centre: xVu(centre + h), largeur: largeur * K_D, plan, pres, bille: bl, u, pousse, tire: glisse / V.course, replie: Math.max(0, (aV - A_OUVERT) / (A_REPLIE - A_OUVERT)), dort: !aSec && eauT.dormante, sec: aSec }; // (tire, replie : étape 13 ; sec : la tête est à la surface ; coupe-pedago.js)
  }

  // reflets : le studio sombre du catalogue (pas une pièce claire) : les pièces de la tête gardent leurs vraies couleurs,
  // celles du catalogue (oxyde noir, acier foncé, ressorts verts, joints jaunes)
  function environnement(renderer) {
    if (renderer) rendu = renderer; // (aussi pour la largeur minimale de l'eau à l'écran)
    if (scene.environment || !renderer) return;
    scene.environment = reel.studio(renderer);
    scene.environmentIntensity = 0.62; // (valeur non validée, à l'œil)
  }

  // tour de la vue (voir cote plus bas) : pivot autour de l'axe, entre le groupe (repère de la coupe) et les pièces
  const Y_CLE = cle.position.y, Y_CONTRE = contre.position.y, ciel = scene.children.find((o) => o.isHemisphereLight);
  const pivotVue = new THREE.Group();
  groupe.add(pivotVue);
  pivotVue.add(train);
  const Y_APPOINT = reel.appoint.position.y;
  const demis = [];
  let nCote = 0, angleVue = 0;
  function cote(a, haut = 1, sigma = haut) {
    if (nCote++ % 180 === 0) { demis.length = 0; train.traverse((o) => { if (o.userData.demi) demis.push(o); }); } // (pas à chaque image)
    angleVue = a;
    groupe.scale.y = pivotVue.scale.y = haut;
    pivotVue.rotation.x = haut * a;
    for (const o of demis) { o.rotation.x = a; o.scale.y = haut; }
    for (const g of fantomes) g.visible = Math.abs(a) > 0.1; // (verrou passé derrière le plan de coupe)
    cle.position.y = Y_CLE * sigma; contre.position.y = Y_CONTRE * sigma; ciel.position.y = sigma; reel.appoint.position.y = Y_APPOINT * sigma;
    scene.environmentRotation.z = ((1 - sigma) * Math.PI) / 2;
  }

  return {
    scene,
    groupe,
    /** Étendue de la tête (m, repère du groupe : de la lance au bas du bouchon) et rayon du dessin (tube extérieur). */
    cadre: { x0: xVu(tLance) - 0.02, x1: xVu(h0) + 0.02, demi: Math.max(otO, rodO * 1.02) },
    /** Aides visuelles (coupe-pedago.js) : pièces par nom (avec : goupilles et vis qui vont avec elles), rayons utiles (m), et
     *  rotation montrée le temps du rendu (a, rad, horaire vu du collet) : tiges, tube extérieur et haut de la tête ; les
     *  billes des roulements à mi-vitesse ; boîtier, bouchon et tube intérieur ne tournent pas. */
    pedago: {
      tranches: reel.tranches,
      pieces: PIECES, D, K_D, otO, otI, sh, rBouchon: boiteBouchon, rCorps: bCorpsBas.max.z,
      avec: { douille: T('goupilleDouille').concat(T('goupillesDouille'), P.T.goupilleBase ? T('goupilleBase') : []), lance: T('goupilleLance').concat(T('ressortCran'), T('cran')), verrous: T('axesVerrous').concat(fantomes), piston: T('vis').concat(T('guide')), bouchon: T('graisseur') },
      /** Le bord du verrou s (1, −1 : de part et d'autre) dont il s'écarte en bougeant, à sa place sous le raccord : [[x, r], …] (m, repère du groupe).
       *  sorti : son dos et le bout de son bec, quand il est sorti ; sinon le bout et le creux du bec, quand il est rentré. */
      verrou(s, sorti) {
        const a = sorti ? A_OUVERT : A_ALESAGE, x0 = xPivot + gTrain.position.x;
        return (sorti ? DOS : CREUX).map((i) => V.profilVerrou[i]).map(([u, v]) => [xVu(x0 + (u * Math.cos(a) + v * Math.sin(a)) * D), s * (yo + v * Math.cos(a) - u * Math.sin(a)) * D]);
      },
      tourner(a) {
        gTrain.rotation.x = tete.rotation.x = -a; // (repère du catalogue : axe vers le collet)
        gBas.rotation.x = eauT.groupe.rotation.x = a;
        for (const o of T('butees')) { if (!departs.has(o)) departs.set(o, { p: o.position.clone(), q: o.quaternion.clone() }); tournerAxe(o, -a / 2, 0); }
      },
    },
    etiquettes,
    /** Pièce (son nom dans PIECES) d'un maillage de la tête (coupe-visee.js). */
    pieceDe(o) {
      if (!idDe.size) for (const [id, l] of Object.entries(PIECES)) for (const q of l) idDe.set(q, id);
      for (let a = o; a; a = a.parent) if (idDe.has(a)) return idDe.get(a);
      return null;
    },
    sousTitre: `Tête Excore ${P.taille} du catalogue (Epiroc, ${P.pages}) · coupe · double-clic sur une pièce : voir dedans`,
    environnement, studio: reel.studio, // (studio : reflets refaits si la carte graphique est rendue, coupe.js)
    preparer, preparerEtale,
    maj(e, dt, dtReel) { cote(0, 1, cle.position.y / Y_CLE); return maj(e, dt, dtReel); }, // (mouvements mesurés sans le tour de la vue)
    /** Trajet de l'eau (eau-tete.js) : etapes [{ id, nom, en, x, r, tau }] (x, r : repère de la tête, objet eau.repere),
     *  front() → { tau, part (0 → 1), id (étape où passe le front lumineux) }. */
    eau: { etapes: eauT.etapes, arrets: eauT.arrets, front: () => eauT.front(), lieu: eauT.lieu, repere: tete },
    essaiEau: eauT, // (essais)
    /** Saut (nouveau chapitre, retour dans la vue) : les pièces déplacées d'un coup ne comptent pas comme « en mouvement ». */
    oublier,
    /** Pièces soulignées d'un trait orange (ids des noms ; une ou deux au plus), posées à la prochaine image. */
    souligner(ids) { soulignes = new Set(ids); },
    /** Pièces soulignées à cette image (essais). */
    get soulignes() { return [...soulignes]; },
    /** La pièce id peut-elle être soulignée ? Pas les ressorts ni les roulements (spires et billes fines : le trait les
     *  remplirait tout entières, ils paraîtraient orange) ; leur nom orange, la flèche et le mot suffisent. */
    soulignable: (id) => !FINES.has(id),
    /** Vue « Transparence » : verre des moitiés avant, à cette image (après maj, avant le rendu). */
    /** Côté montré (coupe-orientation.js) : a, angle de la coupe autour de l'axe ; haut, sens de l'axe y de la coupe à
     *  l'écran (±1) ; sigma, le même en douceur (la lumière vient toujours d'en haut). Le plan de coupe ne bouge pas : les
     *  pièces tournent autour de l'axe ; l'eau (userData.demi) reste dans le plan de coupe. */
    cote,
    /** Rendu (le plan de coupe partagé du catalogue reste z = 0). */
    rendre(f) { f(); },
    /** Carotte (core) enlevée (on) : on voit l'intérieur du tube. */
    sansCarotte(on) { carotteOtee = !!on; },
    transparence(on) { enVerre = on; verre.maj(on); reel.maj(angleVue); },
    /** Bouton « Tête entière » : on = aucune coque ouverte (seul le train autour est coupé). */
    entiere(on = !entier) { entier = !!on; inverses.clear(); return entier; },
    get estEntiere() { return entier; },
    /** Double-clic : touches = objets sous le pointeur, du plus proche au plus loin (parties coupées déjà retirées).
     *  La première coque touchée s'ouvre (on voit dedans) ou se referme. Rend { coque, ouverte } ou null. */
    basculer(touches) {
      for (const o of touches) {
        const u = unites.find((x) => x.objs.some((r) => { for (let a = o; a; a = a.parent) if (a === r) return true; return false; }));
        if (!u || u.train) continue; // tiges et tube extérieur : toujours coupés
        if (!u.coque) continue; // pièce interne : on regarde la coque derrière elle
        inverses.set(u.coque, !estOuverte(u.coque));
        return { coque: u.coque, ouverte: estOuverte(u.coque) };
      }
      return null;
    },
    get coquesOuvertes() { return [...new Set(unites.map((u) => u.coque).filter(Boolean))].filter(estOuverte); },
    /** Pendant le forage : passe tout de suite à l'explication n (essais, vidéo explicative). */
    lecon(n, u = 0) { tLecon = (((n % LECONS.length) + LECONS.length) % LECONS.length) * 7 + 0.01 + 6.9 * u; }, // (u : 0 à 1, où dans l'explication)
    detruire(renderer) {
      eauT.liberer();
      libererScene(scene, renderer, posees);
      reel.liberer();
    },
  };
}

// ==================================================================== pièces de la coupe du trou
// Profils de heads.js (unités D) : verrou Excore autour de son axe ([u, v]), lance ([rayon, x] au-dessus du haut de la
// base de lance). Servent à la vue « Tête » (creerTete) et à la coupe du trou (piecesCoupe).
const CREUX = [21, 19, 17, 16], DOS = [19, 21, 22, 23]; // points du contour des verrous (tete-vraie.js, profilVerrou), depuis le bec
const PROFIL_VERROU = [[-0.12, -0.1], [0.1, -0.14], [1.2, 0.04], [1.36, 0.26], [1.36, 0.6], [1.18, 0.62], [1.04, 0.36], [0.25, 0.16], [-0.12, 0.12]];
// course du manchon de libération de l'overshot, poussé à la main pour le décrocher (m, valeur non validée)
const COURSE_MANCHON = 0.03;
const R_COU = 0.007; // cou de la lance (m), sous sa tête (tete-vraie.js profilLanceVraie)
/** Bec des cliquets de l'overshot Excore II (overshots.js CLIQUET ; dO : unité d de l'overshot, m) : X_POINTE, X_BEC : bas et
 *  haut du bec depuis la bouche, L_BEC sa longueur ; angle(r) : angle (rad) qui met le bas du bec au rayon r ; serre(a) :
 *  longueur du ressort entre les queues, par rapport au repos. */
function becCliquet(dO) {
  const [[x0, y0], [x1]] = CLIQUET.bec, u = (CLIQUET.axe - x0) * dO, v = y0 * dO, h = CLIQUET.ressort - CLIQUET.axe;
  return {
    X_POINTE: x0 * dO, X_BEC: x1 * dO, L_BEC: (x1 - x0) * dO,
    angle: (r) => Math.asin(Math.min(0.5, r / Math.hypot(u, v))) - Math.atan2(v, u),
    serre: (a) => Math.cos(a) - (h * Math.sin(a)) / CLIQUET.queue,
  };
}
/** Plus grand rayon de la lance entre xa et xb (rLance : rayon à x ; tLance : x de sa pointe). */
const plusGros = (rLance, xa, xb, tLance) => { const xt = tLance - 0.0203; return xa < xt && xb > xt ? rLance(xt) : Math.max(rLance(xa), rLance(xb)); };
// Pièces de la tête qui glissent avec la lance quand l'overshot tire (lance, base, douille de rétraction, goupilles).
const ROLES_LANCE = ['lance', 'goupilleLance', 'ressortCran', 'cran', 'baseLance', 'douille', 'goupilleDouille', 'goupillesDouille', 'goupilleBase'];

/** Verrous du tube vide à k (0 : pressés contre l'alésage, 1 : ouverts sous le raccord de verrouillage) : après le coup de
 *  pression, poussés par le piston et son ressort (vue « Tête » et coupe du trou ; ordre à valider par François). */
const ouvreVerrous = (k) => entre(k, COUPS.sort, COUPS.clac);

/**
 * Chemin de l'eau dans la tête posée (vue « Tête », leçon « Le chemin de l'eau dans la tête », et eau de la coupe du
 * trou) : [x, r0, r1, dans] le long de l'axe (lance vers +x, repère des boîtes), r0 → r1 : bande où l'eau passe (rayons
 * réels) ; dans : 1 dans le corps de la tête (l'eau y passe dans l'acier), 0 dans l'alésage des tiges ou du tube
 * extérieur. De l'alésage des tiges au-dessus de la lance jusqu'au haut du tube intérieur (h0, bas du bouchon) : entre
 * la lance et l'alésage, par les fenêtres des verrous, dans le corps, la bague indicatrice et la bille, les 4 trous du
 * corps inférieur sous la bague d'appui, le long des soupapes, entre le boîtier et le tube extérieur. T : pièces de la
 * tête par rôle ; Z : dimensions de la série (SIZES) ; boite : boîte d'une pièce dans le repère voulu.
 */
function cheminTete(T, Z, boite, h0) {
  const D = Z.D, rodI = Z.rod[1] / 2, otI = Z.outer[1] / 2, itO = Z.inner[0] / 2, I = cotesIndicateur(D);
  const rLc = rodI * 0.98; // alésage du raccord de verrouillage
  const tLance = boite(T('lance')[0]).max.x, b1 = tLance - 0.95 * D; // bout de la lance ; haut de la base de lance
  const bDouille = boite(T('douille')[0]), rc0 = bDouille.min.x, rc1 = bDouille.max.x;
  const lw1 = boite(T('piston')[0]).max.x + 0.1 * D; // fenêtres des verrous
  const bEpaul = boite(T('epaulement')[0]), lb1 = bEpaul.min.x + 0.02 * D, lb0 = boite(T('corpsBas')[0]).min.x;
  const bIndic = boite(T('indicatrice')[0]), bBille = boite(T('bille')[0]);
  const rBille = (bBille.max.y - bBille.min.y) / 2;
  const pile = [...T('rondelles'), ...T('soupapes')].map((o) => boite(o)).sort((a, b) => a.min.x - b.min.x);
  const vBas = pile[0].min.x, vHaut = pile[pile.length - 1].max.x; // pile des soupapes
  const bBoitier = boite(T('boitier')[0]), bBouchon = boite(T('bouchon')[0]);
  return [
    [tLance + 0.25, 0.002, rodI - 0.0015, 0], [tLance + 0.005, 0.002, rLc - 0.0015, 0], [b1 + 0.5 * D, 0.4 * D, rLc - 0.001, 0],
    [rc1 + 0.05 * D, 0.525 * D, rLc - 0.0005, 0], [rc0 + 0.8 * D, 0.525 * D, rLc - 0.0005, 0], [rc0 + 0.45 * D, 0.3 * D, 0.46 * D, 0.5],
    [lw1 - 0.35 * D, 0.29 * D, 0.35 * D, 1], [bEpaul.max.x + 0.5 * D, 0.22 * D, 0.34 * D, 1], [lb1 + 0.25 * D, 0.05 * D, 0.3 * D, 1],
    [bIndic.max.x, 0.01 * D, 0.92 * I.trou, 1], [bIndic.min.x, 0.01 * D, 0.92 * I.trou, 1], [bBille.max.x - 0.2 * D, rBille, 0.99 * I.alesage, 1],
    [lb0 + 0.65 * D, 0.2 * D, 0.275 * D, 1], [lb0 + 0.55 * D, 0.3 * D, 0.44 * D, 1], [lb0 + 0.42 * D, 0.47 * D, otI - 0.0008, 0.5],
    [vHaut, 0.475 * D, otI - 0.0008, 0], [vBas, 0.475 * D, otI - 0.0008, 0], [bBoitier.max.x, 0.505 * D, otI - 0.0006, 0],
    [bBouchon.max.x, 0.53 * D, otI - 0.0004, 0], [h0, itO + 0.0003, otI - 0.0003, 0],
  ];
}

/** Pièces de premier niveau d'un assemblage du catalogue, par repère de la liste. */
/**
 * Graisseur (grease fitting) du bouchon : le catalogue le dessine en saillie (pièce seule). Monté dans le carottier, il
 * ne doit pas dépasser du bouchon (il frotterait dans le tube extérieur ; demande de François : « cette pièce ne doit
 * pas dépasser ») : on l'enfonce vers l'axe, tête au ras du bouchon, comme un graisseur logé dans un lamage.
 * graisseurs, bouchon : pièces (axe du carottier = X, repère monde à jour).
 */
function enfoncerGraisseur(graisseurs, bouchon) {
  if (!bouchon) return;
  const bB = new THREE.Box3().setFromObject(bouchon);
  const rB = Math.max(Math.abs(bB.min.y), Math.abs(bB.max.y), Math.abs(bB.min.z), Math.abs(bB.max.z));
  const rayon = new THREE.Raycaster();
  for (const g of graisseurs) {
    let b = new THREE.Box3().setFromObject(g);
    const cy = (b.min.y + b.max.y) / 2, cz = (b.min.z + b.max.z) / 2, l = Math.hypot(cy, cz);
    if (l < 1e-6) continue;
    const u = new THREE.Vector3(0, cy / l, cz / l);
    const etendue = (bx) => { // rayons mini et maxi atteints (coins de la boîte, le long de u)
      let a = Infinity, z = -Infinity;
      for (const y of [bx.min.y, bx.max.y]) for (const w of [bx.min.z, bx.max.z]) { const r = y * u.y + w * u.z; a = Math.min(a, r); z = Math.max(z, r); }
      return [a, z];
    };
    // épaisseur de la paroi du bouchon à cet endroit : rayon partant de l'axe vers l'extérieur, jusqu'à l'alésage
    rayon.set(new THREE.Vector3((b.min.x + b.max.x) / 2, 0, 0), u);
    rayon.far = rB;
    const touche = rayon.intersectObject(bouchon, true)[0];
    const rIn = touche ? touche.distance : rB * 0.75;
    // graisseur affleurant (flush) : plus court que la paroi, tête au ras du bouchon, rien dans l'alésage
    const [r0, r1] = etendue(b);
    const k = Math.min(1, (0.85 * (rB - rIn)) / Math.max(1e-6, r1 - r0));
    if (k < 1) { g.scale.multiplyScalar(k); g.updateMatrixWorld(true); b = new THREE.Box3().setFromObject(g); }
    const trop = etendue(b)[1] - rB * 0.995;
    const p = g.getWorldPosition(new THREE.Vector3()).addScaledVector(u, -trop);
    g.parent.worldToLocal(p);
    g.position.copy(p);
    g.updateMatrixWorld(true);
  }
}

function piecesParRepere(assemblage) {
  const m = new Map();
  for (const p of assemblage.userData.parts) {
    const r = String(p.userData.partRef);
    if (!m.has(r)) m.set(r, []);
    m.get(r).push(p);
  }
  return m;
}

/** Angles des verrous (rad, tournés vers l'axe) : ouverts (bec au rayon rOuvert : dans le logement sous le raccord de
 *  verrouillage, ou contre l'alésage des tiges pour la tête seule de la foreuse), frottant dans les tiges (tube vide
 *  pompé), repliés par la douille de rétraction. yo : écart de l'axe du verrou (en D). Même calcul que creerTete. */
function anglesVerrous(yo, D, rAlesage, rOuvert = rAlesage - 0.0003, profil = PROFIL_VERROU) {
  const rayon = (th, quel = 'max') => {
    let r = quel === 'max' ? -Infinity : Infinity;
    for (const [u, v] of profil) {
      const y = (yo + v * Math.cos(th) - u * Math.sin(th)) * D;
      r = quel === 'max' ? Math.max(r, y) : Math.min(r, y);
    }
    return r;
  };
  const quand = (rVoulu) => {
    let a = 0, b = 0.6;
    for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (rayon(m) > rVoulu) a = m; else b = m; }
    return (a + b) / 2;
  };
  // jeux de 0,3 mm et alésage frotté à 98 % (comme creerTete) : valeurs non validées
  const ouvert = quand(rOuvert), alesage = quand(rAlesage * 0.98 - 0.0003);
  // repliés : bec à 0,8 mm de l'alésage frotté (valeur non validée), au moins à 0,5 D de l'axe ; moins si les deux verrous
  // ne se touchent plus, mais toujours plus repliés qu'en frottant dans l'alésage (sinon, avec les verrous ouverts dans le
  // logement, ils ne se repliaient presque plus et ne passaient pas dans le raccord de verrouillage)
  let replie = quand(Math.max(0.5 * D, rAlesage * 0.98 - 0.0008));
  for (let a = replie; a > alesage; a -= 0.002) if (rayon(a, 'min') > 0.0004) { replie = a; break; } // les deux verrous ne se touchent pas
  // haut du bec (face qui porte sous le raccord de verrouillage), verrou ouvert : au-dessus de l'axe du verrou (en m)
  const hautBec = Math.max(...profil.map(([u, v]) => (u * Math.cos(ouvert) + v * Math.sin(ouvert)) * D));
  return { ouvert, alesage, replie, hautBec };
}

/** Profil fermé (alésage compris) : le catalogue dessine les pièces tournées par leur contour, ouvert le long de
 *  l'alésage ; la coupe du trou a besoin de solides fermés (sa tranche est peinte d'après les faces intérieures vues par
 *  la coupe : sans l'alésage, on voyait l'intérieur de la paroi extérieure comme une tranche pleine, mal dessinée).
 *  Seulement quand le profil part et finit au même rayon (un alésage), pas sur l'axe. */
const fermerProfil = (pts) => {
  const [r0, y0] = pts[0], [r1, y1] = pts[pts.length - 1];
  return r0 > 1e-6 && Math.abs(r0 - r1) < 1e-9 && Math.abs(y0 - y1) > 1e-9 ? [...pts, pts[0]] : pts;
};
/** Carottier du catalogue (P009, P021) construit avec des profils fermés (fermerProfil), pour la coupe du trou. Le
 *  catalogue lui-même n'est pas changé : seule la fonction lathe de ce carottier est enveloppée. */
const carottierFerme = (builder) => (api, o) => builder({ ...api, S: { ...api.S, lathe: (pts, mat, opt) => api.S.lathe(fermerProfil(pts), mat, opt) } }, o);

/**
 * Haut du carottier pour la coupe du trou, au-dessus de la bague d'appui (landing ring) : raccord d'adaptation (adapter
 * coupling) et raccord de verrouillage (locking coupling) du carottier P009 ou P021, mêmes profils que barrels.js et que
 * la vue « Tête » (creerTete), fermés et d'un seul tenant. Le raccord de verrouillage est placé juste au-dessus du bec
 * des verrous ouverts (le bout de son filet mâle est l'épaulement contre lequel les becs butent : le tube intérieur ne
 * peut pas remonter pendant le forage) ; le raccord d'adaptation a un logement (recess) sous lui, où les verrous
 * s'ouvrent (valeurs non validées : pas de plan du fabricant ; le catalogue dessine les verrous ouverts à travers le
 * raccord). Repère des têtes de piecesCoupe : x = 0 au bas du bouchon de la tête posée, collet vers +X avant le
 * demi-tour. Z : dimensions de la série ; bague : { haut, bas } de la bague d'appui ; xPivot : axe des verrous ;
 * hautBec : haut du bec au-dessus de cet axe (verrous ouverts) ; lgLc : longueur du raccord de verrouillage du
 * catalogue hors filet mâle.
 * Renvoie { groupe, parts, cotes } ; cotes (m au-dessus du bas du bouchon, rayons réels) : où coupe.js raccorde ses
 * formes simples (boîte du tube extérieur et bague d'appui, filet mâle de la tige dans la boîte du raccord de
 * verrouillage).
 */
function hautCarottier(Z, bague, xPivot, hautBec, lgLc, V) {
  const [rodO, rodI] = Z.rod.map((v) => v / 2);
  const [otO] = Z.outer.map((v) => v / 2);
  const pinR = rodO * 0.9, pinO = otO * 0.93, rLc = rodI * 0.98; // filets mâles des raccords et des tubes, alésage du raccord de verrouillage (barrels.js)
  const lat = (pts, mat) => S.lathe(fermerProfil(pts), mat, { axis: 'x', seg: 64 });
  const th = (r, a, b, o = {}) => S.thread(r, a, b, { pitch: 0.004, maxTurns: 10, ...o });
  const boxTh = (r, a, b) => th(r, a, b, { chamferBottom: false }).map(([rr, y]) => [2 * r - rr, y]).reverse();
  const lr1 = bague.haut, lr0 = bague.bas, ot1 = lr1 + PIN; // bague d'appui au fond de la boîte du tube extérieur
  const lcBas = xPivot + hautBec + 0.0005; // bout du filet mâle du raccord de verrouillage : 0,5 mm au-dessus des becs
  const lc0 = lcBas + PIN, lc1 = lc0 + lgLc;
  const logement = xPivot + V.recess; // bas du logement des verrous (comme creerTete ; valeur non validée)
  // Raccord d'adaptation : filet mâle dans le tube extérieur (sur la bague d'appui), boîte en haut (raccord de
  // verrouillage), logement des verrous au rayon du fond de la boîte, sous le bout du raccord de verrouillage.
  const raccordA = lat([[rodI, lr1], ...th(pinO, lr1, ot1), [otO, ot1], [otO, lc0 - 0.003], [otO * 0.97, lc0], ...boxTh(pinR, lcBas, lc0), [pinR, lcBas], [pinR, logement], [rodI, logement - 0.003]], 'gunmetal');
  // Raccord de verrouillage : filet mâle en bas (son bout : l'appui des verrous), boîte en haut (tige). Fenêtres de
  // lavage (surface) : bague percée posée sur le raccord (dans barrels.js, elle entre dans sa paroi : les deux tranches se
  // chevauchaient dans la coupe).
  const raccordV = S.group(lat([[rLc, lcBas], ...th(pinR, lcBas, lc0), [rodO * 1.02, lc0], [rodO * 1.02, lc1 - 0.003], [rodO, lc1], ...boxTh(pinR, lc1 - PIN, lc1), [rLc, lc1 - PIN]], 'blackOxide'));
  raccordV.add(S.slotted(rodO * 1.03, rodO * 1.02, lc0 + 0.03, lc1 - 0.06, [0, 1, 2, 3].map((k) => ({ a: (k * Math.PI) / 2 + Math.PI / 4, w: 0.35, y0: lc0 + 0.06, y1: lc1 - 0.09 })), 'steel', { axis: 'x', seg: 48 }));
  const assemblage = new THREE.Group();
  assemblage.add(raccordA, raccordV);
  assemblage.rotation.z = Math.PI; // collet vers −X, comme la coupe
  const groupe = new THREE.Group();
  groupe.add(assemblage);
  return {
    groupe, parts: [raccordA, raccordV], raccordA, raccordV,
    cotes: { lr0, lr1, ot1, logement, lcBas, lc0, lc1, tige: lc1 - PIN, rFiletTube: pinO, rFiletTige: pinR, rBague: [V.rBague, pinO * 0.98], rLogement: pinR, rLc },
  };
}

// Écart du tube intérieur (inner tube gap) dans la coupe : dans le dessin du catalogue, le boîtier d'arrache-carotte
// entre dans l'alésage de la couronne (les deux pièces se chevauchent, ce qui ne se voit pas de l'extérieur) ; dans la
// coupe, il est remonté juste au-dessus de l'épaulement intérieur de la couronne, avec cet écart (valeur non validée).
const ECART_TUBE = 0.003;

// Prise de la carotte en fin de passe (coupe du trou, coupe-prise.js). Pendant le forage, la carotte pousse l'arrache-
// carotte (core lifter) vers le haut de son boîtier, dans une chambre cylindrique, contre l'arrêtoir (stop ring). Quand on
// lève les tiges, la bague fendue reste sur la carotte : le boîtier monte autour d'elle, elle descend dans son cône et se
// referme sur la carotte. Course de la bague (de levée à mordue), échelles radiales de la bague (ouverte quand elle est
// levée, serrée, mordue) et jeux : valeurs non validées (pas de plan du fabricant).
const COURSE_ARRACHE = 0.009;
const ECHELLES_ARRACHE = [1.02, 1, 0.985];
const JEU_ARRACHE = 0.0001; // jeu radial entre la bague et l'alésage du boîtier
const JEU_ARRETOIR = 0.0005; // entre le haut de la bague levée et l'arrêtoir
const E_ARRETOIR = 0.003; // épaisseur de l'arrêtoir

/**
 * Cotes du bas du tube intérieur pour la prise (repère du carottier : face de la couronne en x = 0, collet vers +X ;
 * rayons réels). Alésage du boîtier comme barrels.js jusqu'au haut du cône (1,02 × alésage de la couronne à tipX + 0,012,
 * 1,12 × à tipX + 0,03), puis une chambre cylindrique au rayon du haut du cône jusqu'à l'arrêtoir (barrels.js : l'alésage
 * se resserrait au-dessus du cône, la bague ne pouvait monter que de 2,6 mm). Bague : trois gradins à la place du
 * catalogue relevée de 2 mm quand elle est serrée (échelle 1), chacun sous le cône avec JEU_ARRACHE ; assez étroits pour tenir dans la
 * chambre quand elle est ouverte ; son alésage, refermé (mordue), est à peine plus large que la carotte (BQ 36,5 mm,
 * NQ 47,6 mm ; alésage des couronnes 36,4 et 47,6 mm). Z : dimensions de la série.
 */
function cotesPrise(Z) {
  const bitI = Z.bit[1] / 2, itI = Z.inner[1] / 2, itO = Z.inner[0] / 2;
  const tipX = 0.012, case1 = tipX + 0.085, pinIL = 0.02; // barrels.js
  const xa = tipX + 0.012, xb = tipX + 0.03, ra = bitI * 1.02, rCh = bitI * 1.12; // cône du boîtier
  const pente = (rCh - ra) / (xb - xa);
  const rAlesage = (x) => (x <= xa ? ra : x >= xb ? rCh : ra + pente * (x - xa));
  const [sL, , sM] = ECHELLES_ARRACHE;
  const l0 = tipX + 0.018, lh = 0.5 * Z.D; // place serrée : 2 mm au-dessus du catalogue (tipX + 0,016), où le cône laisse une paroi à la bague
  const rIn = (bitI * 1.008) / sM; // (facettes comprises : 40 côtés)
  // l'alésage croît vers le haut : chaque gradin est limité par le bas de son étage
  const gradins = [0, 1, 2].map((j) => {
    const y0 = l0 + (j * lh) / 3, y1 = l0 + ((j + 1) * lh) / 3;
    return { y0, y1, rO: Math.min(rAlesage(y0) - JEU_ARRACHE, (rCh - JEU_ARRACHE) / sL) };
  });
  // place mordue : le gradin du bas, refermé (sM), porte sur le cône ; dMord : de la place serrée à la place mordue
  const dMord = l0 - (xa + (sM * gradins[0].rO + JEU_ARRACHE - ra) / pente);
  const relSerre = COURSE_ARRACHE - dMord; // descente de la place levée à la place serrée
  // échelle la plus grande que permet le boîtier, la bague décalée de d vers le collet depuis sa place serrée
  const permise = (d) => Math.min(...gradins.map((g) => (rAlesage(g.y0 + d) - JEU_ARRACHE) / g.rO));
  const xArret0 = l0 + lh + relSerre + JEU_ARRETOIR, xArret1 = xArret0 + E_ARRETOIR;
  return {
    bitI, itI, itO, tipX, case1, pinIL, xa, xb, ra, rCh, l0, lh, rIn, gradins, dMord, relSerre, xArret0, xArret1,
    // arrêtoir : logé au haut de la chambre ; son alésage arrête la bague levée et laisse passer la carotte
    rArret: [bitI * 1.04, rCh - JEU_ARRACHE],
    /** échelle radiale de la bague descendue de rel (m) depuis sa place levée (0 à COURSE_ARRACHE) */
    echelle: (rel) => Math.max(sM, Math.min(sL, permise(relSerre - Math.min(COURSE_ARRACHE, Math.max(0, rel))))),
  };
}

// nouvelle forme d'une pièce tournée du catalogue (même matière ; neuf : maille d'une forme de shapes.js, axe X)
const reformer = (piece, neuf) => {
  let m = null;
  piece?.traverse((o) => { if (!m && o.isMesh) m = o; });
  if (!m) return;
  m.geometry.dispose();
  m.geometry = neuf.geometry;
  m.position.copy(neuf.position); m.quaternion.copy(neuf.quaternion); m.scale.copy(neuf.scale);
};

/**
 * Boîtier d'arrache-carotte (core lifter case) pour la coupe : profil de barrels.js (filet femelle du tube intérieur en
 * haut, bas au-dessus de l'épaulement de la couronne), alésage refait (cotesPrise) : cône de serrage, chambre
 * cylindrique au-dessus, où loge la bague levée, fermée en haut par l'arrêtoir, puis l'alésage du tube intérieur.
 */
function redresserBoitier(boitier, Z, K) {
  const pinI = K.itO * 0.95; // filet mâle du tube intérieur (barrels.js)
  const th = (r, a, b, o = {}) => S.thread(r, a, b, { pitch: 0.004, maxTurns: 10, ...o });
  const boxTh = (r, a, b) => th(r, a, b, { chamferBottom: false }).map(([rr, y]) => [2 * r - rr, y]).reverse();
  const { tipX, case1, pinIL, itO, itI, ra, rCh, xa, xb, xArret1 } = K;
  const pts = [[ra, tipX], [itO * 0.98, tipX], [itO, tipX + 0.006], [itO, case1], ...boxTh(pinI, case1 - pinIL, case1),
    [itI, case1 - pinIL], [itI, xArret1], [rCh, xArret1], [rCh, xb], [ra, xa]];
  reformer(boitier, S.lathe(fermerProfil(pts), 'darkSteel', { axis: 'x', seg: 48 }).children[0]);
}

/** Arrêtoir (stop ring) : une vraie bague d'acier au haut de la chambre (barrels.js : rayons extérieur et intérieur
 *  presque égaux, sans épaisseur). */
function redresserArretoir(arretoir, K) {
  if (!arretoir) return;
  const [r0, r1] = K.rArret;
  reformer(arretoir, S.lathe(fermerProfil([[r0, K.xArret0], [r1, K.xArret0], [r1, K.xArret1], [r0, K.xArret1]]), 'steel', { axis: 'x', seg: 48 }).children[0]);
  arretoir.position.set(0, 0, 0);
}

/**
 * Arrache-carotte (core lifter) du bas du carottier, pour la coupe du trou : barrels.js dessine ses trois gradins du plus
 * large (en bas, côté couronne) au plus étroit, à l'envers du cône de son boîtier, qui rétrécit vers le bas : le gradin
 * du bas entrait de 1,4 mm dans la paroi du boîtier (les deux tranches se chevauchaient dans la coupe). Refaits du plus
 * étroit en bas au plus large en haut (cône de serrage : la bague descend dans le boîtier et serre la carotte), aux
 * cotes de cotesPrise (place serrée, échelle 1). Mêmes longueurs que barrels.js (repère du carottier : face de la
 * couronne en x = 0, collet vers +X) ; arrache : la pièce (trois gradins), K : cotesPrise.
 */
function redresserArrache(arrache, K) {
  const gradins = arrache?.children || [];
  if (gradins.length !== 3) return;
  K.gradins.forEach((g, j) => {
    const neuf = S.slotted(g.rO, K.rIn, g.y0, g.y1, [{ a: 0, w: 0.28, y0: 0, y1: 1 }], 'black', { axis: 'x', seg: 40 }).children[0];
    const m = gradins[j].children.find((c) => c.isMesh);
    if (!m) return;
    m.geometry.dispose();
    m.geometry = neuf.geometry;
  });
}

/**
 * Bas du carottier du catalogue pour la coupe du trou : couronne (bit), alésoir (reaming shell) et stabilisateur, qui
 * tournent avec les tiges ; boîtier d'arrache-carotte (core lifter case), arrache-carotte (core lifter) et arrêtoir
 * (stop ring), au bas du tube intérieur (ne tournent pas), en deux exemplaires (tube plein, tube vide). Repère de la
 * coupe : face de la couronne en x = 0, collet vers −X. Donne aussi où commencent les tubes (leur filet mâle, pin) pour
 * que coupe.js y raccorde ses tubes simples. null si la page n'a pas ces pièces.
 */
function basCarottier(modele, parRef, boite, P, Z) {
  if (!P.bas) return null;
  const un = (role) => parRef(modele.refs, P.bas[role]);
  const [couronne] = un('couronne'), [alesoir] = un('alesoir'), [boitier] = un('boitier');
  const ext = parRef(modele.refs, TRAIN.exterieur)[0], int = parRef(modele.refs, TRAIN.interieur)[0];
  if (!couronne || !alesoir || !boitier || !ext || !int) return null;
  const xFace = boite(couronne).min.x;
  // prise de la carotte (coupe-prise.js) : boîtier avec sa chambre, arrêtoir, bague à sa place serrée
  const K = cotesPrise(Z);
  const [arrache] = un('arrache'), [arretoir] = un('arretoir');
  redresserBoitier(boitier, Z, K);
  redresserArretoir(arretoir, K);
  redresserArrache(arrache, K);
  const fixe = [boitier, ...un('arrache'), ...un('arretoir')];
  const tourne = [couronne, alesoir, ...un('stabilisateur')];
  // remontée du boîtier : son bas (rayon 0,98 × tube intérieur, barrels.js) passe au-dessus de l'épaulement intérieur
  // de la couronne (alésage 1,02 × carotte jusqu'à 0,03 m de la face, puis cône jusqu'au tube extérieur à 0,045 m)
  const bI = (Z.bit[1] / 2) * 1.02, oI = Z.outer[1] / 2, iO = Z.inner[0] / 2;
  const xEpaule = (r) => 0.03 + 0.015 * Math.min(1, Math.max(0, (r - bI) / (oI - bI)));
  const xBoitier = boite(boitier).min.x - xFace;
  const monte = Math.max(0, xEpaule(iO * 0.98) - xBoitier, xEpaule(iO) - xBoitier - 0.006) + ECART_TUBE;
  const bExt = boite(ext), bInt = boite(int), bAles = boite(alesoir), bBoit = boite(boitier);
  const ensemble = (parts, decalage = 0) => {
    const assemblage = new THREE.Group();
    for (const p of parts) assemblage.attach(p); // garde sa place dans le carottier
    assemblage.rotation.z = Math.PI; // collet vers −X, comme la coupe
    assemblage.position.x = xFace - decalage; // face de la couronne en x = −decalage
    const groupe = new THREE.Group();
    groupe.add(assemblage);
    return { groupe, parts, assemblage };
  };
  // deuxième exemplaire (tube vide) : mêmes formes et matières, coupe.js lui donne les siennes
  const copie = (o) => {
    const c = o.isMesh ? new THREE.Mesh(o.geometry, o.material) : new THREE.Group();
    c.name = o.name;
    c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale);
    for (const k of o.children) c.add(copie(k));
    return c;
  };
  const f1 = ensemble(fixe, monte);
  // bague posée à sa place serrée, sur le cône, à l'échelle radiale la plus grande que permet le cône à cette place (≈ 1 :
  // à 1,02, le gradin du bas entrerait de 0,4 mm dans le cône) ; coupe-prise.js la lève contre l'arrêtoir pendant le
  // forage, puis la fait descendre dans le cône et se refermer (échelle 0,985)
  const sSerre = K.echelle(K.relSerre);
  if (arrache) arrache.scale.set(1, sSerre, sSerre);
  const a2 = copie(f1.assemblage), g2 = new THREE.Group();
  g2.add(a2);
  return {
    gardees: [...tourne, ...fixe],
    couronne: ensemble([couronne]),
    alesoir: ensemble(tourne.slice(1)),
    fixes: [f1, { groupe: g2, parts: [...a2.children], assemblage: a2 }],
    // tubes simples de coupe.js : bas du filet mâle et début du tube plein (m au-dessus de la face de la couronne),
    // rayon du filet (m, réel)
    exterieur: { bas: bExt.min.x - xFace, plein: bAles.max.x - xFace, rFilet: (Z.outer[0] / 2) * 0.93 },
    interieur: { bas: bInt.min.x - xFace + monte, plein: bBoit.max.x - xFace + monte, rFilet: (Z.inner[0] / 2) * 0.95 },
    monte,
    ecart: ECART_TUBE, // écart du tube intérieur dans la coupe (m)
    // prise de la carotte (coupe-prise.js ; repère du carottier, rayons réels) : écart du tube intérieur, échelles
    // radiales de la bague (posée serrée, puis refermée sur la carotte), longueur et rayons de la bague, place levée
    // (relSerre : course de la place levée à la place serrée, pour le contrôle de la chambre et de l'arrêtoir)
    prise: {
      ecart: ECART_TUBE, serree: sSerre, mordue: ECHELLES_ARRACHE[2], relSerre: K.relSerre, course: COURSE_ARRACHE, echelle: K.echelle,
      arrache: { bas: K.l0, long: K.lh, rIn: K.rIn, rOut: K.gradins.map((g) => g.rO) },
      arretoir: { bas: K.xArret0, haut: K.xArret1, r: K.rArret },
      cone: { xa: K.xa, xb: K.xb, ra: K.ra, rCh: K.rCh },
    },
  };
}

/**
 * Pièces du catalogue pour la coupe du trou (coupe.js) : les deux têtes de tube intérieur (tube plein, tube vide) et le
 * overshot, mêmes modèles que la vue « Tête » (tête Excore B ou N, overshot Excore II, place de la tête sur la bague
 * d'appui du carottier P009 ou P021), avec leurs mouvements : verrous (latches), lance (spearhead) et douille de
 * rétraction, piston des verrous ; cliquets de levage (lifting dogs) de l'overshot. Proportions réelles : coupe.js agrandit
 * les diamètres et coupe les pièces (moitié arrière).
 * Repère de la coupe : axe X, collet vers −X. Tête : x = 0 au bas du bouchon (haut du tube intérieur). Overshot : x = 0
 * au bout de la lance qu'il tient. qualite : finesse des facettes (buildProcedural).
 * seules : la tête et l'overshot sont construits seuls, sans le carottier (scène de la foreuse : stm-1500.js) ; bague
 * vaut alors null.
 * Renvoie { tetes: [tête, tête], overshot, bague: { haut, bas } (m au-dessus du bas du bouchon : épaulement posé),
 * bas (basCarottier : couronne, alésoir, arrache-carotte ; null si seules), haut (hautCarottier : raccord d'adaptation et
 * raccord de verrouillage, où les verrous s'ouvrent ; null si seules) } ;
 * chaque tête donne aussi chemin : le chemin de l'eau dans la tête posée (cheminTete, x au-dessus du bas du bouchon).
 */
export function piecesCoupe(options) { const g = construirePieces(options); let r; do r = g.next(); while (!r.done); return r.value; }
/** Les mêmes, par petits morceaux (générateur) : la coupe les construit sans figer l'image (etaler, tete-etale.js). */
export function* construirePieces({ serie = 'BQ', qualite = 0.6, seules = false } = {}) {
  const P = PAGES[serie] || PAGES.BQ;
  const Z = SIZES[P.taille];
  const Ov = seules ? null : overshotVrai(P.taille); // overshot aux cotes des planches (overshot-vrai.js) ; la foreuse garde celui du catalogue
  const D = Z.D, dO = Ov?.d ?? P.d, rodI = Z.rod[1] / 2;
  const boite = (o) => new THREE.Box3().setFromObject(o);
  const parRef = (map, ref) => [].concat(ref).flatMap((r) => map.get(String(r)) || []);
  const builders = { P009, P021, P010, P022, P017, P032 };
  // tête et overshot en formes fines (tete-formes.js) ; la foreuse et le bas du carottier gardent celles du catalogue
  const V = seules ? null : teteVraie(P.taille); // tête aux cotes des planches (tete-vraie.js) ; la foreuse garde celle du catalogue
  if (V) Object.assign(builders, modelesFins({ [P.tete]: V.construire, [P.overshot]: Ov.construire }, qualite));
  const pageTete = builders[P.tete];
  if (!seules) for (const id of [P.tete, P.overshot]) builders[id] = yield* page({ ...builders }, id, qualite); // (pièce par pièce, d'avance)
  let tete1, ov, bague = null, bas = null, lgLc = 0.2;
  if (seules) {
    tete1 = buildProcedural(builders, P.tete, { quality: qualite }).root;
    const mOv = buildProcedural(builders, P.overshot, { quality: qualite });
    ov = mOv.root;
    ov.userData.view = mOv.view; // repères (haut de l'overshot), comme api.sub dans le carottier
  } else {
    // carottier complet (profils fermés : carottierFerme) : la tête posée sur la bague d'appui, l'overshot et le bas du
    // carottier ; le reste n'est pas gardé (les raccords sont refaits plus bas : hautCarottier)
    const modele = buildProcedural({ ...builders, [P.carottier]: carottierFerme(builders[P.carottier]) }, P.carottier, { quality: qualite });
    modele.root.updateMatrixWorld(true);
    tete1 = parRef(modele.refs, TRAIN.tete)[0];
    ov = parRef(modele.refs, TRAIN.overshot)[0];
    const bB = boite(parRef(modele.refs, TRAIN.bague)[0]);
    const h0 = tete1.position.x;
    bague = { haut: bB.max.x - h0, bas: bB.min.x - h0 };
    const bRv = boite(parRef(modele.refs, TRAIN.raccordV)[0]);
    lgLc = bRv.max.x - (bRv.min.x + PIN); // longueur du raccord de verrouillage hors filet mâle (catalogue)
    bas = basCarottier(modele, parRef, boite, P, Z);
    const gardees = new Set([tete1, ov, ...(bas?.gardees || [])]);
    for (const p of [...modele.parts]) {
      modele.root.remove(p);
      if (!gardees.has(p)) p.traverse((o) => o.geometry?.dispose());
    }
  }
  // tube vide : une deuxième tête, seule
  yield;
  const tete2 = buildProcedural(seules ? builders : { [P.tete]: yield* page({ [P.tete]: pageTete }, P.tete, qualite) }, tete1.name, { quality: qualite }).root;
  yield;

  let A = null, xPivotV = 0; // angles et axe des verrous (les mêmes pour les deux têtes)
  // verrous ouverts : dans le logement sous le raccord de verrouillage (bec au rayon du fond de la boîte du raccord
  // d'adaptation, jeu de 0,1 mm : valeur non validée ; creerTete : 0,6 mm). Avec ce petit jeu, le coin du bec (BQ) dépasse
  // l'alésage du raccord de verrouillage : la face du haut du bec porte sous son bout. Tête seule (foreuse) : contre
  // l'alésage des tiges.
  const rOuvert = seules ? rodI - 0.0003 : (Z.rod[0] / 2) * 0.9 - 0.0001;
  function tete(assemblage) {
    assemblage.position.set(0, 0, 0);
    assemblage.rotation.set(0, 0, 0);
    assemblage.updateMatrixWorld(true);
    const refT = piecesParRepere(assemblage);
    const T = (role) => (P.T[role] ? parRef(refT, P.T[role]) : []);
    enfoncerGraisseur(T('graisseur'), T('bouchon')[0]);
    const bille = T('bille')[0];
    if (!seules) asseoirBille(bille, T('broche')[0]);
    const bInd = boite(T('indicatrice')[0]), bBi = boite(bille), pBille = bille.position.x, siege = (bBi.min.x + bBi.max.x) / 2;
    const INDICATEUR = { assise: placeAssise(bInd.max.x), siege, bas: bInd.min.x }; // (tete-bille.js)
    const chemin = V ? V.chemin(0, Z.outer[1] / 2) : cheminTete(T, Z, boite, 0); // eau dans la tête posée (repère de la tête, avant le demi-tour)
    const tLance = boite(T('lance')[0]).max.x;
    const bAxe = boite(T('axesVerrous')[0]);
    const xPivot = (bAxe.min.x + bAxe.max.x) / 2, yo = Math.abs((bAxe.min.y + bAxe.max.y) / 2) / D;
    A ||= anglesVerrous(yo, D, rodI, rOuvert, V?.profilVerrou);
    xPivotV = xPivot;
    const gLance = new THREE.Group();
    assemblage.add(gLance);
    for (const role of V ? [...ROLES_LANCE, 'piston'] : ROLES_LANCE) for (const o of T(role)) gLance.attach(o);
    // verrous : chacun tourne autour de sa goupille
    const verrous = T('verrous').map((v) => {
      const b = boite(v);
      const piv = new THREE.Group();
      assemblage.add(piv);
      piv.userData.s = Math.sign((b.min.y + b.max.y) / 2) || 1;
      piv.position.set(xPivot, piv.userData.s * yo * D, 0);
      piv.updateMatrixWorld(true);
      piv.attach(v);
      return piv;
    });
    const piston = T('piston')[0], ressortP = T('ressortPiston')[0];
    const bRP = boite(ressortP), pPiston = piston.position.x, pRP = ressortP.position.x;
    assemblage.rotation.z = Math.PI; // lance vers le collet (−X), comme la coupe
    const groupe = new THREE.Group();
    groupe.add(assemblage);
    const course = V ? V.course : 0.45 * D; // course de la douille de rétraction (valeur non validée, voir l'en-tête)
    return {
      groupe, longueur: tLance, course, parts: assemblage.userData.parts, chemin,
      // pièces qui en cachent d'autres (vue « Transparence » : moitié avant en verre) ; l'épaulement et la bague indicatrice
      // cacheraient la bille pendant la descente
      coques: new Set(['douille', 'corpsHaut', 'epaulement', 'indicatrice', 'corpsBas', 'boitier', 'bouchon'].flatMap(T)),
      /** Milieu de la bille le long de la tête (m, au-dessus du bas du bouchon). */
      get xBille() { return siege + bille.position.x - pBille; },
      mobiles: [gLance, ...verrous], // groupes qui bougent (lance et douille, verrous) : la scène fond le reste
      /** replie (0 → 1) : l'overshot tire la lance, la douille replie les verrous ; alesage : tube pompé dans les tiges,
       *  les verrous frottent dans l'alésage ; sinon ils sont ouverts (posé, verrouillé). pose : k du tube vide (null : tube
       *  en place) : la bille est assise sur la bague indicatrice jusqu'au coup de pression, puis sur son siège. */
      poser({ replie = 0, alesage = false, pose = null } = {}) {
        bille.position.x = pBille + (pose == null ? 0 : cheminBille(pose, INDICATEUR).x - siege);
        const a0 = alesage ? A.alesage : mix(A.alesage, A.ouvert, pose == null ? 1 : ouvreVerrous(pose));
        const leve = V ? Math.max(course * replie, V.leve(a0)) : course * replie; // (V : piston lié à la douille, tenu levé par les verrous)
        const aV = V ? Math.max(a0, V.angle(leve)) : mix(a0, A.replie, entre(replie, 0.2, 1));
        for (const v of verrous) v.rotation.z = -v.userData.s * aV;
        gLance.position.x = leve;
        if (V) { // ressort écrasé contre son guide par le piston qui monte
          ressortP.scale.x = 1 - leve / (bRP.max.x - bRP.min.x);
          ressortP.position.x = bRP.max.x + (pRP - bRP.max.x) * ressortP.scale.x;
          return;
        }
        // piston repoussé par les verrous qui se replient (course 0,35 D, valeur non validée) ; son ressort s'écrase
        const p = 0.35 * D * Math.max(0, Math.min(1, (aV - a0) / (A.replie - a0)));
        piston.position.x = pPiston - p;
        const s = (bRP.max.x - bRP.min.x - p) / (bRP.max.x - bRP.min.x);
        ressortP.scale.x = s;
        ressortP.position.x = bRP.min.x + (pRP - bRP.min.x) * s;
      },
    };
  }

  // Overshot : cliquets de levage autour de leur axe commun (overshots.js CLIQUET), comme creerTete.
  function overshot(assemblage) {
    assemblage.position.set(0, 0, 0);
    assemblage.rotation.set(0, 0, 0);
    assemblage.updateMatrixWorld(true);
    const refO = piecesParRepere(assemblage);
    const cliquets = parRef(refO, P.O.cliquets).map((c) => {
      const b = boite(c);
      const piv = new THREE.Group();
      assemblage.add(piv);
      piv.userData.s = Math.sign((b.min.y + b.max.y) / 2) || 1;
      piv.position.set(CLIQUET.axe * dO, 0, 0);
      piv.updateMatrixWorld(true);
      piv.attach(c);
      return piv;
    });
    const PROFIL_LANCE = seules ? profilLance(D) : profilLanceVraie(D), { X_POINTE: xPointe, X_BEC, L_BEC, angle, serre } = becCliquet(dO);
    const A_FERME = Ov?.butee ?? CLIQUET.butee, ressortsC = parRef(refO, P.O.ressort);
    // rayon de la lance à xR du bout de la lance (vers le collet : +)
    const rLance = (xR) => {
      const u = xR / D + 0.95;
      if (u >= 0.95 || u < 0.02) return 0;
      for (let i = 1; i < PROFIL_LANCE.length; i++) {
        const [r0, u0] = PROFIL_LANCE[i - 1], [r1, u1] = PROFIL_LANCE[i];
        if (u <= u1) return (r0 + ((r1 - r0) * (u - u0)) / (u1 - u0 || 1)) * D;
      }
      return 0;
    };
    // la lance tenue : pointe des crochets juste sous la tête de la lance, dans le cou, à 1 mm (comme creerTete ; valeur
    // non validée) ; la bouche dépasse alors le bout de la lance de « bouche » vers la couronne
    const bouche = DESSOUS_LANCE + (Ov?.jeu ?? 0.001) + X_BEC;
    const haut = (assemblage.userData.view?.anchors?.top ?? boite(assemblage).max.x) - bouche;
    assemblage.rotation.z = Math.PI; // câble vers le collet (−X)
    assemblage.position.x = bouche;
    const groupe = new THREE.Group();
    groupe.add(assemblage);
    // manchon de libération (release sleeve) : il coulisse vers la bouche pour ouvrir les cliquets (à la main, en
    // surface) ; cliquets ouverts : pointes des crochets dégagées de la tête de la lance (2 mm, valeur non validée)
    // (seules : scène de la foreuse ; chaque manchon dans un groupe qui coulisse le long de l'axe de l'overshot)
    const manchons = !seules ? [] : parRef(refO, P.O.manchon).map((m) => {
      const g = new THREE.Group();
      m.parent.add(g);
      g.updateMatrixWorld(true);
      g.attach(m);
      return g;
    });
    const A_OUVERT = angle(Math.max(...PROFIL_LANCE.map(([r]) => r)) * D + 0.002);
    return {
      groupe, bouche, haut, parts: assemblage.userData.parts, cliquets, manchons, cable: Ov?.cable,
      coques: new Set([...(P.O.coques || []).flatMap((r) => parRef(refO, r)), ...assemblage.userData.parts.filter((p) => p.userData.coque)]), // (comme les têtes ; coque : bout creux de la barre, overshot-vrai.js)
      /** ecart : hauteur (m) de l'overshot au-dessus de la place où il tient la lance ; ses cliquets s'écartent sur la tête
       *  de la lance, puis se referment dessous. libere (0 → 1) : le manchon de libération poussé vers la bouche
       *  (course : COURSE_MANCHON) ouvre les cliquets. */
      poser(ecart = 0, libere = 0) {
        const xP = Math.max(0, ecart) - bouche + xPointe;
        const r = plusGros(rLance, xP, xP + L_BEC, 0);
        let a = r > 0 ? Math.max(A_FERME, angle(r + 0.0004)) : A_FERME;
        a += (A_OUVERT - a) * Math.max(0, Math.min(1, libere));
        for (const c of cliquets) c.rotation.z = -c.userData.s * a;
        for (const o of ressortsC) o.scale.y = serre(a);
        for (const m of manchons) m.position.x = -COURSE_MANCHON * Math.max(0, Math.min(1, libere));
      },
    };
  }

  const tetes = [tete(tete1), tete(tete2)];
  // raccords d'adaptation et de verrouillage au-dessus de la bague d'appui (null si seules)
  const haut = bague ? hautCarottier(Z, bague, xPivotV, A.hautBec, lgLc, V) : null;
  return { tetes, overshot: overshot(ov), bague, bas, haut };
}
