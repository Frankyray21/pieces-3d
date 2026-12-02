// Cubex 5200 — modèle CAO ForceTech (Pack and Go AssemblageGeneral.SLDASM, G:\DOCUMENTATION
// TECHNIQUE\10 FOREUSES ITH(CUBEX)\4 - pack et go Cubex). Modèle 3D numérisé de la Cubex
// fait par ForceTech pour Machines Roger (projet P015125, 2015-2016), emballé en 2021.
// Fiche distincte de cubex-mri-5200 (manuel de pièces, animée) : géométrie brute du modèle
// CAO complète (à l'échelle, sans allègement sauf le compresseur scanné), une page par
// sous-assemblage de premier niveau, une ligne par sous-assemblage ou pièce de deuxième niveau.
import { mat } from '../../viewer/materials.js';
import { GROUPES, prechargerCao, groupeCao, objetLigne } from './cao.js';
import { BOYAUX, boyau as boyauFlex } from './boyaux.js';

// Couleurs d'après les photos de terrain de la Cubex (août et septembre 2026) : rouge
// Machines Roger sombre et terni, moteur électrique vert-gris, compresseur rouge à ailettes,
// garde-courroie jaune, boîtes électriques gris pâle, boyaux noirs et tressés inox,
// chaînes d'acier usé. Les règles s'appliquent au nom CAO de la ligne, la première gagne.
const COULEURS = [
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
/** Boyau : tressé inox pour l'air (plaque du dessus, compresseur), caoutchouc noir ailleurs. */
const boyau = (gid) => (gid === 'plaque' || gid === 'support' ? 'steel' : 'hose');
function couleur(gid, cle) {
  for (const [rx, m] of COULEURS) if (rx.test(cle)) return m ?? boyau(gid);
  return 'rougeMine';
}

/** Usure par page (graisse du mât, frottement des chenilles), voir src/viewer/usure.js. */
export const USURE_CAO = { P05: { graisse: 0.8 }, P06: { graisse: 0.25, frotte: 1 }, P03: { graisse: 0.35 }, P07: { graisse: 0.3 } };

/** Page d'un groupe : chaque ligne du modèle CAO est une pièce cliquable. */
function page(gid) {
  return (api) => {
    const { geos, lignes } = groupeCao(gid);
    lignes.forEach((l, i) => api.part(String(i + 1), objetLigne(l, geos, mat(couleur(gid, l.cle)))));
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
