// Cubex 5200 — modèle CAO ForceTech (Pack and Go AssemblageGeneral.SLDASM, G:\DOCUMENTATION
// TECHNIQUE\10 FOREUSES ITH(CUBEX)\4 - pack et go Cubex). Modèle 3D numérisé de la Cubex
// fait par ForceTech pour Machines Roger (projet P015125, 2015-2016), emballé en 2021.
// Fiche distincte de cubex-mri-5200 (manuel de pièces, animée) : géométrie brute du modèle
// CAO complète (à l'échelle, sans allègement sauf le compresseur scanné), une page par
// sous-assemblage de premier niveau, une ligne par sous-assemblage ou pièce de deuxième niveau.
import * as THREE from 'three';
import { grilleRonde } from '../cubex-mri-5200/floor.js';
import { mat } from '../../viewer/materials.js';
import { usureCubex } from '../../viewer/usure.js';
import { merge } from '../cubex-mri-5200/track.js';
import { KIT } from '../cubex-mri-5200/tank.js';
import { decal } from '../lp12-4845/decals.js';
import { GROUPES, prechargerCao, groupeCao, objetLigne } from './cao.js';
import { BOYAUX, boyau as boyauFlex } from './boyaux.js';

// Couleurs d'après les photos de terrain de la Cubex (août et septembre 2026) : rouge
// Machines Roger sombre et terni, moteur électrique vert-gris, compresseur rouge à ailettes,
// garde-courroie jaune, boîtes électriques gris pâle, boyaux noirs et tressés inox,
// chaînes d'acier usé. Les règles s'appliquent au nom CAO de la ligne, la première gagne.
const COULEURS = [
  // Mât : barres de guidage, patins, axes et visserie en acier nu, câble à tirer et son bouton (feuilles F04 et F15).
  [/^63240-01-26$|^63240-BM$|^pine#|^PINE#|^U-Bolt|^LigneDeVie$|CROSBY|^BOULON|^DIN |^ANSI/i, 'steel'],
  [/^BoutonPanic/i, 'yellow'],
  [/^Tefflon/i, 'white'],
  [/KunkleSafety|en laiton/i, 'brass'],
  [/LailleEtMaille|Rouleau|ROUE|Sproket|IdlerShaft|Hub|SpringStopper|CentreSpring|PIlote/i, 'darkSteel'],
  [/BreakPlanetaire|MoteurRotation|Spline/i, 'black'],
  [/ressort|spring/i, 'darkSteel'],
  [/^MoteurAssembly/i, 'vertMoteur'],
  [/^Compresseur$|IntakeBooster/i, 'rougeMine'],
  [/GardeMoteurCompresseur/i, 'yellow'],
  [/tuyau|tutaux/i, null], // voir boyau()
  [/Extrémités|^\d{4}[-_]\d\d[-_]\d\d$|^\d{4}-\d\d-\d\d|Stauff/i, 'zinc'],
  [/BoiteElectrique|BoiteJonction|PanneauElectrique|Boite/i, 'lightGrey'],
  [/ControlValve|ValveRexroth|PilotHoldBack|BlockBallValve|selenoid|COIL|CARTOUCHE|Shuttle|Relief|Unloader|BlockHydraulic|PressureRegulator|ValveAsco|BodyValve/i, 'grey'],
  [/ballvalve|Vanne|centreballvalve/i, 'steel'],
  [/pump|pompe|R9109/i, 'bleuRoi'],
  [/Filtre|Filtreur|filtru|FB575/i, 'grey'],
  [/Cadran|Gauge|Optilux|Light/i, 'black'],
  [/Rod Clamp|Rod Holder|55-1500|55-4000/i, 'castIron'],
  [/Pulley/i, 'black'],
  [/Pintle/i, 'black'],
  [/WaterOilcooler|AirCooler/i, 'black'],
  [/ReservoirAIr/i, 'rougeMine'],
];
/**
 * Maillages d'une ligne dont la matière n'est pas celle de la ligne (rang du maillage dans la ligne) : tiges de vérin
 * chromées, moteurs hydrauliques et pompes noirs, cadrans… d'après les couleurs des feuilles F04, F09 et F14.
 */
const PARTIES = {
  'Cyl-0027': { 1: 'chrome', 2: 'chrome' }, // vérin d'avance : le fût seul est peint
  CylindreTiltMatAssemblage: { 1: 'chrome' }, // vérin de glissière à double tige
  'Assemblage Tete': { 2: 'black', 3: 'steel', 4: 'steel', 5: 'black' }, // moteurs, embout tournant, saver sub
  '68895-05G-00': { 3: 'steel', 4: 'steel' }, // boulonnerie du chariot
  MoteurAssembly: { 1: 'castAlu', 2: 'castIron', 3: 'castIron', 8: 'castIron', 9: 'castIron', 11: 'castIron', 12: 'castIron', 13: 'castIron' }, // lanterne, pompes, poulie
  PlaqueAvecCadrans: { 0: 'grey' },
};
/** Boyau : tressé inox pour l'air (plaque du dessus, compresseur), caoutchouc noir ailleurs. */
const boyau = (gid) => (gid === 'plaque' || gid === 'support' ? 'steel' : 'hose');
function couleur(gid, cle) {
  for (const [rx, m] of COULEURS) if (rx.test(cle)) return m ?? boyau(gid);
  return 'rougeMine';
}

/** Usure par page (graisse du mât, frottement des chenilles), voir src/viewer/usure.js. */
export const USURE_CAO = { P05: { graisse: 0.8 }, P06: { graisse: 0.25, frotte: 1 }, P03: { graisse: 0.35 }, P07: { graisse: 0.3 } };

// Machine neuve et un peu sale (François) : peinture entière sous un voile de poussière de roc ; la chenille garde ses
// marques de service. Posée ici (main.js ne reprend pas ce qui est déjà usé) : la poussière se règle par page.
const SOL = new THREE.Object3D();
const POUDRE = { toit: 0.75, plaque: 0.5, support: 0.5, mat: 0.25, reservoir: 0.5, panier: 0.5, panierC: 0.5 };
const GRAISSE = { mat: 0.4, plaque: 0.3, reservoir: 0.25 };
function user(o, gid) {
  const commun = { solY: -0.01, reference: SOL };
  if (gid === 'chenille') { o.traverse((m) => { if (m.isMesh) m.userData.usureProfil = { graisse: 0.25, frotte: 1 }; }); usureCubex(o, commun); }
  else usureCubex(o, { ...commun, neuve: true, poussiere: POUDRE[gid], graisse: GRAISSE[gid] ?? 0.12 });
}

/**
 * Garde de courroie : le disque du modèle CAO (surface sans épaisseur, recto et verso confondus, qui scintillent) est la
 * grille de l'ouverture (photos de la machine) : remplacé par du métal déployé au même endroit.
 */
function grillager(o) {
  const disque = o.children[1];
  o.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(disque), c = b.getCenter(new THREE.Vector3());
  // Ouverture de la tôle : Ø 0,502 m ; la grille la couvre de 6 mm, posée 2,5 mm à l'intérieur de la face.
  const g = merge(grilleRonde(KIT, 0.257));
  o.remove(disque);
  const n = new THREE.Mesh(g, mat('zinc'));
  n.position.copy(c).add(new THREE.Vector3(0, 0, 0.004));
  o.add(n);
}

/** Écussons « Machines Roger International » aux places vues sur les photos de la 5200 : portes des boîtes de jonction. */
const PORTE = Math.atan2(0.0415, 0.077); // les boîtes sont posées de biais, porte tournée vers l'avant
const ECUSSONS = {
  'BoiteElectrique#2': { w: 0.2, p: [-0.356, 1.2, 0.7755] },
  'BoiteElectrique#3': { w: 0.2, p: [-0.871, 1.2, 0.7627] },
};

/** Page d'un groupe : chaque ligne du modèle CAO est une pièce cliquable. */
function page(gid) {
  return (api) => {
    const { geos, lignes } = groupeCao(gid);
    lignes.forEach((l, i) => {
      const m = couleur(gid, l.cle);
      const o = objetLigne(l, geos, (k) => mat(PARTIES[l.cle]?.[k] ?? m));
      if (l.cle === 'GardeMoteurCompresseur') grillager(o);
      const ec = ECUSSONS[l.cle];
      if (ec) { const d = decal(api, 'roger', ec.w); d.position.set(...ec.p); d.rotation.y = PORTE; o.add(d); }
      user(o, gid);
      api.part(String(i + 1), o);
    });
    return { view: { dir: [1, 0.6, 1.1] } };
  };
}

const pages = Object.fromEntries(GROUPES.map((g, i) => [`P0${i + 2}`, page(g)]));

/** P10 — boyaux et raccords (F19, F21) : un boyau par ligne, voir boyaux.js. */
export function P10(api) {
  BOYAUX.forEach((t, i) => api.part(String(i + 1), boyauFlex(t)));
  return { view: { dir: [1, 0.6, 1.1] } };
}

/** P01 — la foreuse entière : les huit sous-assemblages en place et les boyaux. */
export function P01(api) {
  const ecl = {
    toit: [0, 1.2, 0], plaque: [0, 0.6, 0], support: [0.6, 0.3, 0], mat: [1.5, 0.4, 0],
    chenille: [0, -0.4, 0.9], reservoir: [-0.9, 0.4, 0], panier: [-1.4, 0, 0.5], panierC: [-1.4, 0, -0.5],
  };
  GROUPES.forEach((g, i) => api.part(String(i + 1), api.sub(`P0${i + 2}`), ecl[g]));
  api.part('9', api.sub('P10'));
  return { view: { dir: [1, 0.55, 1.15] } };
}

// Chargement préalable de la géométrie (navigateur, contrôles Node, export .glb).
export const preload = prechargerCao;

export default { P01, ...pages, P10, preload };
