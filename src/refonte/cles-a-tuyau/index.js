// Clés à tuyau droites de 6 à 60 po, refaites à neuf d'après la fiche des cotes. Relevé : RELEVE.md.
import * as THREE from 'three';
import { preparer } from '../../models/patine-outils.js';   // distances aux arêtes seulement, aucune géométrie
import { peinture, metal } from '../_cles/matiere.js';
import { geometries, GRANDEURS } from './forme.js';

export { geometries, masse, cotes, FICHE, GRANDEURS, IN } from './forme.js';

let M = null;
function matieres() {
  M ||= {
    // Émail rouge sur fonte : grain de coulée, arêtes écaillées par endroits, crasse dans la gorge du manche et aux joints.
    rouge: peinture('refonte-cle-rouge', { color: 0x90100f, roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.22 }, { usure: -0.03, bord: 0.0007, grain: 0.1, gros: 1.1, crasse: 0.9, poussiere: 0.18, rayures: 0.5 }),
    // Acier forgé et trempé des mâchoires : peau de forge sombre, arêtes et sommets du filet polis.
    forge: metal('refonte-cle-forge', { color: 0x6b6862, metalness: 0.86, roughness: 0.56 }, { usure: 0.34, bord: 0.0008, grain: 0.1, gros: 1, crasse: 0.85, poussiere: 0.14, rayures: 0.5, fond: 0xa6a39c }, 1.2),
    ecrou: metal('refonte-cle-ecrou', { color: 0x8f8d88, metalness: 0.95, roughness: 0.42 }, { usure: 0.45, bord: 0.0006, grain: 0.05, gros: 0.7, crasse: 0.8, poussiere: 0.1, rayures: 0.35, fond: 0xc3c0b8 }, 1.3),
  };
  return M;
}

/** Clé complète d'une grandeur (repère de forme.js). ouverture : mètres entre les dents. */
export function cle(taille, ouverture = null, fin = 1) {
  const g = geometries(taille, ouverture, fin), m = matieres(), o = new THREE.Group();
  for (const [q, x] of [['corps', m.rouge], ['joues', m.rouge], ['mobile', m.forge], ['fixe', m.forge], ['ecrou', m.ecrou], ['goupille', m.ecrou]]) {
    const k = new THREE.Mesh(g[q], x); k.name = `cle_${taille}po_${q}`; k.userData.noEdges = true; o.add(k);
  }
  o.name = `cle_a_tuyau_${taille}po`;
  return preparer(o);
}

/** Les neuf grandeurs couchées à plat, bouts de manche alignés, de la plus petite à la plus grande. */
function P001(api) {
  let x = 0;
  GRANDEURS.forEach((t, i) => {
    const f = t < 14 ? 0.52 : t < 36 ? 0.56 : 0.65, o = cle(t, null, f), { W, T } = geometries(t, null, f).c, g = new THREE.Group();
    g.add(o);
    g.rotation.x = Math.PI / 2;            // manche le long de Z, épaisseur à la verticale
    g.position.set(x, T / 2, 0);           // posée sur l'écrou, la pièce la plus épaisse
    x += W + 0.04;
    api.part(String(i + 1), g, [0, 0, 0], { caption: `${t} po` });
  });
  return { view: { dir: [0.35, 1, -0.75] } };
}

export default { P001 };
export const refonte = { date: '2026-12-22', sources: 'Fiche des cotes retenues par grandeur (longueur, largeur de tête, épaisseur à l’écrou, poids, capacité) ; textures de référence de la clé de 18 po' };
