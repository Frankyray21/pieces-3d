// Clés à tuyau droites de 6 à 60 po, refaites à neuf d'après la fiche des cotes. Relevé : RELEVE.md.
import * as THREE from 'three';
import { matieres } from './matiere.js';
import { geometries, GRANDEURS, FICHE, FIN, IN } from './forme.js';

export { geometries, masse, cotes, FICHE, GRANDEURS, IN } from './forme.js';

/** Clé complète d'une grandeur (repère de forme.js). ouverture : mètres entre les dents. */
export function cle(taille, ouverture = null, fin = 1) {
  const g = geometries(taille, ouverture, fin), m = matieres(), o = new THREE.Group();
  for (const [q, x] of [['corps', m.email], ['joues', m.email], ['forge', m.forge], ['dents', m.dents], ['ecrou', m.ecrou], ['goupille', m.ecrou]]) {
    const k = new THREE.Mesh(g[q], x); k.name = `cle_${taille}po_${q}`; k.userData.noEdges = true; o.add(k);
  }
  o.name = `cle_a_tuyau_${taille}po`;
  return o;
}

// Ouverture de chaque clé dans la vue d'ensemble, en largeurs de tête (0,07 : la longueur « fermée » de la fiche). Posées
// comme on les range après usage, chacune à son ouverture, toujours bien en deçà de sa capacité.
const OUVERTE = { 6: 0.14, 8: 0.07, 10: 0.2, 14: 0.07, 18: 0.28, 24: 0.12, 36: 0.34, 48: 0.07, 60: 0.22 };

/** Les neuf grandeurs couchées à plat, bouts de manche alignés, de la plus petite à la plus grande. */
function P001(api) {
  let x = 0;
  GRANDEURS.forEach((t, i) => {
    const f = FIN(t), jeu = OUVERTE[t] > 0.07 ? OUVERTE[t] * FICHE[t].W * IN : null, o = cle(t, jeu, f), { W, T } = geometries(t, jeu, f).c, g = new THREE.Group();
    g.add(o);
    g.rotation.x = Math.PI / 2;            // manche le long de Z, épaisseur à la verticale
    g.position.set(x, T / 2, 0);           // posée sur l'écrou, la pièce la plus épaisse
    x += W + 0.04;
    api.part(String(i + 1), g, [0, 0, 0], { caption: `${t} po` });
  });
  return { view: { dir: [0.35, 1, -0.75] } };
}

export default { P001 };
export const refonte = { date: '2026-12-26', sources: 'Fiche des cotes retenues par grandeur (longueur, largeur de tête, épaisseur à l’écrou, poids, capacité) ; textures de référence de la clé de 18 po' };
