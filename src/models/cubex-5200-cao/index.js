// Cubex 5200 — modèle CAO ForceTech (Pack and Go AssemblageGeneral.SLDASM, G:\DOCUMENTATION
// TECHNIQUE\10 FOREUSES ITH(CUBEX)\4 - pack et go Cubex). Modèle 3D numérisé de la Cubex
// fait par ForceTech pour Machines Roger (projet P015125, 2015-2016), emballé en 2021.
// Fiche distincte de cubex-mri-5200 (manuel de pièces, animée) : géométrie brute du modèle
// CAO complète (à l'échelle, sans allègement sauf le compresseur scanné), une page par
// sous-assemblage de premier niveau, une ligne par sous-assemblage ou pièce de deuxième niveau.
import * as THREE from 'three';
import { grilleRonde } from '../cubex-mri-5200/floor.js';
import { merge } from '../cubex-mri-5200/track.js';
import { KIT } from '../cubex-mri-5200/tank.js';
import { GROUPES, prechargerCao, libererCao, groupeCao, objetLigne } from './cao.js';
import { BOYAUX, boyau as boyauFlex } from './boyaux.js';
import { peau, salir, encombrer } from './peau.js';
import { cordons, prechargerSoudures } from './soudures.js';
import * as K from './marquages.js';

// Couleurs d'après les photos de terrain de la Cubex (août et septembre 2026) et de la 5200 : rouges Machines Roger (cuve et
// tête franches, châssis et mât plus sourds, panier brun), toit en tôle grise et bras du support de mât gris pâle, moteur électrique vert-gris, compresseur rouge à ailettes,
// garde-courroie jaune, boîtes électriques gris pâle, bancs de valves noirs, boyaux noirs imprimés, flexibles d'air tressés,
// chaînes d'acier usé. Matières : peau.js. Les règles s'appliquent au nom CAO de la ligne, la première gagne ; plusieurs
// matières séparées par « | » : une par pièce source, tour à tour (raccords achetés de plusieurs fabricants).
const COULEURS = [
  // Mât : barres de guidage, patins, axes et visserie en acier nu, câble à tirer et son bouton (feuilles F04 et F15).
  [/^63240-01-26$|^63240-BM$/i, 'glissiere'],
  [/^pine#|^PINE#|^RODFILET/i, 'boulon'],
  [/^Plaque#1$|^PorteAvecPenture|^COUVERCLE|^POIGNER/i, 'toleToit'], // couvertures en tôle grise (F13 ; photos du toit)
  [/^Stauff/i, 'collier'], // colliers fendus bleus (F08, 6)
  [/^U-Bolt|^LigneDeVie$|CROSBY/i, 'zinc'],
  [/^BOULON|^DIN |^ANSI|^stod/i, 'boulon'],
  [/^BoutonPanic/i, 'jaune'],
  [/^Tefflon/i, 'blanc'],
  [/KunkleSafety|en laiton|ValveAsco/i, 'laiton'],
  [/LailleEtMaille/i, 'maillon'],
  [/Rouleau|ROUE|Sproket|IdlerShaft|Hub|SpringStopper|CentreSpring|PIlote|^Pine_/i, 'roulement'],
  [/^Traction|^SupportAChenille|Garde#/i, 'longeron'],
  [/BreakPlanetaire|MoteurRotation|Spline/i, 'noir'],
  [/ressort|spring/i, 'noir'],
  [/^MoteurAssembly/i, 'vertMoteur'],
  [/^Compresseur$|IntakeBooster/i, 'rougeFonte'],
  [/GardeMoteurCompresseur/i, 'jaune'],
  [/tuyau|tutaux/i, null], // voir boyau()
  [/^2501|^5404-24|^2404/i, 'zinc'],
  [/^1404|^2403|^6505/i, 'zincJaune'],
  [/Extrémités|^\d{4}[-_]\d\d[-_]\d\d$|^\d{4}-\d\d-\d\d/i, 'phosphate'],
  [/PanneauElectrique/i, 'gris'],
  [/BoiteElectrique|BoiteJonction|Boite/i, 'coffret'],
  [/^ToitDeProtection/i, 'rougeCuve'], // toit de protection des valves, rouge (F11, 17)
  [/ControlValve|ValveRexroth|BodyValve|COIL/i, 'noirFonte'],
  [/PilotHoldBack|Unloader|Shuttle|selenoid/i, 'fonteClaire'],
  [/BlockHydraulic|PressureRegulator|BlockExhaust/i, 'alu'],
  [/CARTOUCHE|ReliefValve/i, 'zincJaune'],
  [/ballvalve|Vanne|centreballvalve|BlockBallValve/i, 'zinc'],
  [/84933 Pump/i, 'fonteClaire'], // graisseur de marteau, sur la cuve d'huile : corps nu (photo de l'arrière droit)
  [/pump|pompe|R9109/i, 'bleuPompe'],
  [/^Filtre#4/i, 'silencieux'],
  [/Filtre|Filtreur|filtru|FB575/i, 'noir'],
  [/Cadran|Gauge/i, 'inox'],
  [/Optilux|Light/i, 'noir'],
  [/Rod Clamp|Rod Holder|55-1500|55-4000|base pour rod/i, 'fonte'],
  [/Pulley|Pintle|WaterOilcooler|AirCooler/i, 'noir'],
  [/^Assemblage Tete|^30290|Systeme a Feu/i, 'rougeTete'],
];
/** Rouge par défaut de chaque assemblage. */
const ROUGES = { toit: 'rougeChassis', plaque: 'rougeCuve', support: 'rougeChassis', mat: 'rougeMat', chenille: 'longeron', reservoir: 'rougeCuve', panier: 'rougePanier', panierC: 'rougePanier' };
/**
 * Maillages d'une ligne dont la matière n'est pas celle de la ligne (rang du maillage dans la ligne) : tiges de vérin
 * chromées, moteurs hydrauliques et pompes, cadrans… d'après les couleurs des feuilles F04, F09 et F14 et les photos.
 */
const PARTIES = {
  'Cyl-0027': { 1: 'chrome', 2: 'chrome' }, // vérin d'avance : le fût seul est peint
  CylindreTiltMatAssemblage: { 1: 'chrome' }, // vérin de glissière à double tige
  'Assemblage Tete': { 2: 'noir', 3: 'zinc', 4: 'zincJaune', 5: 'phosphate' }, // moteurs, embout tournant, saver sub
  '68895-05G-00': { 3: 'boulon', 4: 'boulon' }, // boulonnerie du chariot
  // Lanterne et sa trappe orange, deux pompes (l'une noire, l'autre nue), poulie, raccords d'aspiration et de refoulement.
  MoteurAssembly: { 1: 'alu', 2: 'fonteClaire', 3: 'noirFonte', 4: 'phosphate', 5: 'phosphate', 6: 'phosphate', 8: 'fonte', 9: 'fonte', 10: 'orange', 11: 'phosphate', 12: 'zinc', 13: 'zincJaune', 14: 'zinc', 15: 'phosphate', 16: 'zinc', 17: 'zincJaune', 19: 'zinc', 20: 'zincJaune', 21: 'zinc', 22: 'zinc', 23: 'phosphate' },
  AssemblagePompeEau: { 1: 'noirFonte', 2: 'phosphate', 3: 'phosphate', 4: 'zinc', 5: 'laiton', 6: 'zinc', 7: 'laiton', 8: 'laiton', 9: 'phosphate' }, // pompe bleue, moteur noir, vannes et bouchon en laiton (F12)
  PlaqueAvecCadrans: { 0: 'inox' },
  SlideOverAssembly: { 0: 'grisSupport', 1: 'grisSupport', 2: 'grisSupport', 3: 'grisSupport', 8: 'grisSupport', 18: 'grisSupport' }, // bras du support de mât, gris pâle (F08, 25 ; photo de l'avant)
};
/** Boyau : flexible tressé inox pour l'air (plaque du dessus, compresseur), caoutchouc noir ailleurs. */
const boyau = (gid) => (gid === 'plaque' || gid === 'support' ? 'tresse' : 'caoutchouc');
function couleur(gid, cle) {
  for (const [rx, m] of COULEURS) if (rx.test(cle)) return m ?? boyau(gid);
  return ROUGES[gid];
}
/** Ton d'une tôle (0 à 3), tiré de son nom : deux pièces voisines n'ont jamais tout à fait le même rouge. */
const ton = (cle, k) => { let h = 7 + 31 * k; for (const c of cle) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h % 4; };

/** Filtres : tête d'une matière, cuve d'une autre, séparées à la hauteur du joint (photos des filtres). y en mètres, machine. */
const TETES = { 'FiltreHydraulic#2': [1.488, 'fonteClaire', 'noir'], 'FiltreurAir#1': [1.452, 'fonteClaire', 'gris'], 'FiltreurAir#2': [1.437, 'fonteClaire', 'noir'] };

/** Usure par page pour ce que main.js use encore après nous (rien aujourd'hui) ; voir salir() dans peau.js. */
export const USURE_CAO = { P05: { graisse: 0.8 }, P06: { graisse: 0.25, frotte: 1 }, P03: { graisse: 0.35 }, P07: { graisse: 0.3 } };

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
  const n = new THREE.Mesh(g, peau('zinc'));
  n.position.copy(c).add(new THREE.Vector3(0, 0, 0.004));
  o.add(n);
}

/** Marquages et petites pièces relevés sur les photos, par ligne du modèle CAO (marquages.js). */
const MARQUES = {
  PlaqueAvecCadrans: () => K.cadrans(),
  PlaqueEnCpourRotation: () => [K.leviers(true)],
  PlaqueEnCpourControlMat: () => [K.leviers(false)],
  'BoiteElectrique#2': (api) => [K.porte(api, [-0.356, 0.6835], false)],
  'BoiteElectrique#3': (api) => [K.porte(api, [-0.871, 0.6705], true)],
  TankRodDrill: (api) => [K.cuveHuile(api)],
  'PanneauElectrique#1': (api) => [K.facade(api)],
};

/** Page d'un groupe : chaque ligne du modèle CAO est une pièce cliquable. */
function page(gid) {
  return (api) => {
    encombrer();
    const { geos, lignes } = groupeCao(gid);
    lignes.forEach((l, i) => {
      const m = couleur(gid, l.cle), t = TETES[l.cle];
      const de = (k) => PARTIES[l.cle]?.[k] ?? m;
      const o = objetLigne(l, geos, (k) => peau(de(k), ton(l.cle, k)), t && [t[0], peau(t[1]), peau(t[2])]);
      if (l.cle === 'GardeMoteurCompresseur') grillager(o);
      const s = cordons(gid, i + 1, de);
      if (s.length) o.add(...s);
      const q = MARQUES[l.cle]?.(api);
      if (q) o.add(...q);
      salir(o, gid);
      api.part(String(i + 1), o);
    });
    return { view: { dir: [1, 0.6, 1.1] } };
  };
}

const pages = Object.fromEntries(GROUPES.map((g, i) => [`P0${i + 2}`, page(g)]));

/** P10 — boyaux et raccords (F19, F21) : un boyau par ligne, voir boyaux.js. */
export function P10(api) {
  encombrer();
  BOYAUX.forEach((t, i) => { const o = boyauFlex(t, i); salir(o, 'boyaux'); api.part(String(i + 1), o); });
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
export const preload = () => Promise.all([prechargerCao(), prechargerSoudures()]);

export default { P01, ...pages, P10, preload, liberer: libererCao };
