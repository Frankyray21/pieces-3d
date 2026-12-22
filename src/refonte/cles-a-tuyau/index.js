// Clés à tuyau droites de 6 à 60 po, refaites à neuf d'après la fiche des cotes. Relevé : RELEVE.md.
import * as THREE from 'three';
import { outil, preparer } from '../../models/patine-outils.js';   // matière et patine seulement, aucune géométrie
import { geometries, GRANDEURS } from './forme.js';

export { geometries, masse, cotes, FICHE, GRANDEURS, IN } from './forme.js';

const teinte = (m) => { m.vertexColors = true; return m; };
let M = null;
function matieres() {
  M ||= {
    // Émail rouge sur fonte : grain de sable visible, un peu de poussière, quelques éclats.
    rouge: teinte(outil('refonte-cle-rouge', 'red', { color: 0x9c1114, roughness: 0.46, clearcoat: 0.5, clearcoatRoughness: 0.24 }, 'cast', { env: 1.05, fine: 0.075, wave: 0.016, tint: 0.1, rough: 0.2, fs: 55 },
      { arete: 0.0003, eclats: 0.16, eraflures: 0.35, poussiere: 0.16, crasse: 0.2, f: 7 })),
    // Acier forgé et trempé des mâchoires : gris sombre satiné ; dents et écrou plus clairs.
    forge: teinte(outil('refonte-cle-forge', 'darkSteel', { color: 0x77756f, metalness: 0.92, roughness: 0.42 }, 'cast', { env: 1.9, fine: 0.05, wave: 0.01, tint: 0.12, rough: 0.16, fs: 45 },
      { arete: 0.0004, eclats: 0, eraflures: 0.4, poussiere: 0.14, crasse: 0.32, f: 9, fond: 0xc8c6c0, fondMetal: 1, fondRugosite: 0.3 })),
    ecrou: teinte(outil('refonte-cle-ecrou', 'steel', { color: 0xa9aaa8, roughness: 0.36 }, 'machined', { env: 2, stretch: 1, fs: 30 },
      { arete: 0.0002, eclats: 0, eraflures: 0.3, poussiere: 0.12, crasse: 0.35, f: 9, fond: 0xd0cec8, fondMetal: 1, fondRugosite: 0.28 })),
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
    const f = t < 14 ? 0.52 : t < 36 ? 0.58 : 0.67, o = cle(t, null, f), { W, T } = geometries(t, null, f).c, g = new THREE.Group();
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
