// Dernière main sur chaque pièce livrée par un builder de la LP12 : zinc terni au lieu du zinc poli, et étiquette de circuit
// (outil « Circuits » du site) sur les boyaux que leur feuille n'a pas nommés. Un sous-ensemble inséré est déjà passé ici.
import * as THREE from 'three';
import { mat, withFinish } from '../../viewer/materials.js';

let Z = null;
/** Zinc terni des vis, écrous et brides : gris moyen satiné (photos), au lieu du zinc brillant commun. */
const zincTerne = () => (Z ||= (() => { const m = new THREE.MeshStandardMaterial({ color: 0x9da0a0, metalness: 0.85, roughness: 0.52, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 }); m.name = 'zincTerne4845'; return withFinish(m, 'machined', { fine: 0.06 }); })());

const PC = ['pompe-auxiliaire', 'Pression de la pompe auxiliaire'], RA = ['retour-auxiliaire', 'Retour du distributeur et des raccords rapides'], LS = ['pilotage-ls', 'Pilotage LS de la pompe auxiliaire'], DA = ['drain-auxiliaire', 'Drain de la pompe auxiliaire'];
const CARB = ['carburant', 'Carburant'], EAUM = ['eau-moteur', 'Eau de refroidissement du moteur'], AIR = ['air-moteur', "Admission d'air du moteur"], EL = ['faisceau', 'Faisceaux et câbles électriques'], DIR = ['direction', 'Direction'];
/** Boyaux sans étiquette dans leur feuille : 'assemblage/repère' → [[id, nom], départ, arrivée] (listes et dessins du manuel). */
const SANS = {
  'P033/2': [CARB, 'Réservoir de carburant', 'Filtres et pompe du moteur'], 'P033/5': [CARB, 'Moteur, retour', 'Réservoir de carburant'],
  'P045/1': [EAUM, "Vase d'expansion", 'Radiateur'], 'P045/2': [EAUM, "Vase d'expansion", 'Radiateur'],
  'P039/3': [EAUM, 'Radiateur', 'Moteur'], 'P039/6': [EAUM, 'Radiateur', 'Moteur'], 'P039/7': [AIR, "Refroidisseur d'air", 'Moteur'], 'P039/8': [AIR, "Refroidisseur d'air", 'Moteur'], 'P039/10': [AIR, 'Turbo', "Refroidisseur d'air"], 'P039/23': [AIR, 'Tuyau du turbo', "Refroidisseur d'air"],
  'P225/4': [AIR, 'Filtre à air', 'Turbo'], 'P225/16': [AIR, 'Filtre à air', 'Turbo'],
  'P049/3': [EL, 'Pédale', 'Faisceau 628-3099'], 'P079/5': [EL, 'Batteries', 'Coupe-batterie et démarreur'], 'P077/3': [EL, 'Boîtiers électriques', 'Moteur et cabine'], 'P077/4': [EL, 'Boîtiers électriques', 'Moteur et cabine'], 'P077/19': [EL, 'Boîtiers électriques', 'Moteur et cabine'], 'P223/1': [EL, 'Capteur de direction', 'Faisceau 628-3100'], 'P227/1': [EL, "Capteur d'articulation", 'Faisceau 628-3100'], 'P061/9': [EL, 'Interrupteur du siège', 'Faisceau du siège'], 'P061/24': [EL, 'Interrupteur du siège', 'Faisceau du siège'],
  'P165/3': [['graissage', 'Graissage'], 'Pompe à graisse', 'Répartiteur'], 'P163/1': [['graissage', 'Graissage'], 'Pompe à graisse', 'Répartiteur'],
  'P149/36': [['extinction', 'Extinction'], 'Bouteille d’extinction', 'Rampe des buses'], 'P163/11': [['graissage', 'Graissage'], 'Pompe à graisse', 'Répartiteur'], 'P001/9': [EL, 'Panneau électrique', 'Cassette de forage'], 'F001/9': [EL, 'Panneau électrique', 'Cassette de forage'],
  'P177/2': [['extincteur', 'Extincteur portatif'], 'Tête de l’extincteur', 'Buse'], 'P151/1': [EL, 'Pressostat d’extinction', 'Faisceau 628-3100'],
  'P083/21': [['aspiration-auxiliaire', 'Aspiration de la pompe auxiliaire'], 'Réservoir hydraulique', 'Pompe 1013338, aspiration'],
  'P083/12': [PC, 'Pompe 1013338, refoulement', 'Filtre de pression 1010750'], 'P083/23': [PC, 'Filtre de pression', 'Té de la valve logique 1012564'], 'P083/27': [PC, 'Té de la valve logique', 'Distributeur 1007088, P'], 'P083/24': [PC, 'Valve logique 1012564', 'Raccord rapide de pression'],
  'P083/28': [RA, 'Distributeur 1007088, T', 'Té du filtre de retour'], 'P083/25': [RA, 'Raccord rapide de retour', 'Té du filtre de retour'],
  'P083/22': [DA, 'Pompe 1013338, L1', 'Réservoir hydraulique'], 'P083/26': [DA, 'Raccord rapide de drain', 'Réservoir hydraulique'],
  'P083/30': [LS, 'Clapet navette 1009477', 'Pompe 1013338, X'], 'P083/36': [LS, 'Distributeur 1007088, LS', 'Clapet navette'], 'P083/38': [LS, 'Distributeur 1007088, LS', 'Valve logique, 3'], 'P083/32': [LS, 'Distributeur 1007088', 'Réservoir hydraulique'], 'P083/40': [LS, 'Clapet navette', 'Cloison 625-7708'], 'P083/59': [LS, 'Cloison 625-7708', 'Raccord rapide de pilotage'],
  'P083/39': [['mesure', 'Prise de pression'], 'Pompe 1013338, M2', 'Manomètre 5000 lb/po²'], 'P083/31': [DIR, 'Distributeur 1007088, A et B', 'Tés de la cloison 625-7708'], 'P083/41': [DIR, 'Tés de la cloison 625-7708', 'Vérins de direction'], 'P187/8': [DIR, 'Tés de la cloison 625-7708', 'Vérins de direction'],
};
/** Circuits réunis ou renommés : les numéros communs du site (aspiration, retour…) portent la légende d'une autre foreuse. */
const REUNIS = [[/^extinction/, 'extinction', 'Extinction d’incendie'], [/^graiss/, 'graissage', 'Graissage'], [/^direction/, 'direction', 'Direction'], [/^rot1|^bras-dip/, 'couronne-1', 'Rotation, première couronne'], [/^rot2|^bras-mast/, 'couronne-2', 'Rotation, seconde couronne'], [/^patte/, 'pattes', 'Stabilisateurs'], [/^(aspiration|retour|drain|avance|pilotage|lubrification|treuil|eau|pression)$/, null, null]];

const souple = (n) => /hose|boyau|rubber|durite|flex|annele|cable/i.test(n);
/** Passe une pièce posée (repère ref de l'assemblage id) : sous-ensembles sautés. */
export function habiller(id, ref, o) {
  const zinc = mat('zinc'), C = ref == null ? null : SANS[`${id}/${ref}`];
  const va = (m) => {
    if (m.userData.isAssembly) return;
    if (m.isMesh) {
      if (m.material === zinc) m.material = zincTerne();
      const u = m.userData;
      if (C && !u.circuit && souple([].concat(m.material)[0].name)) Object.assign(u, { circuit: C[0][0], circuitLabel: C[0][1], circuitFrom: C[1], circuitTo: C[2] });
      if (u.circuit) for (const [re, cle, nom] of REUNIS) if (re.test(u.circuit)) { if (cle) { u.circuit = cle; u.circuitLabel = nom; } else u.circuit = `lp-${u.circuit}${u.circuitLabel === 'Aspiration des pompes' ? '-forage' : ''}`; break; }
    }
    for (const c of m.children) va(c);
  };
  va(o); return o;
}
/** Builder dont toutes les pièces passent par habiller(). */
export const habille = (id, f) => (api, o) => f({ ...api, part: (ref, x, ...r) => habiller(id, ref, api.part(ref, x, ...r)), add: (x) => habiller(id, null, api.add(x)) }, o);
