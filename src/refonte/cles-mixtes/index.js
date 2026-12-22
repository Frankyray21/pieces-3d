// Clés mixtes 12 pans de 1/4 à 1 1/4 po, refaites à neuf par Opus 5.6 d'après le tableau de cotes de la page P001. Chaque
// grandeur a sa propre forme, calculée de ses cotes (forme.js) ; relevé et hypothèses : RELEVE.md.
import * as THREE from 'three';
import { mat, withFinish } from '../../viewer/materials.js';
import { relief } from '../_molette/marque.js';
import { COTES, GRANDEURS, cotes, forge, pans } from './forme.js';

export const refonte = {
  date: '2026-12-22',
  sources: 'Tableau de la page P001 (longueur, tête à fourche, œil, poids, œil à 15°) ; section du manche calculée sur le poids ; angle de la fourche, congés et place du marquage supposés',
};

let CHROME = null;
/** Chrome miroir ; la couleur des sommets assombrit les creux. */
function chrome() {
  if (CHROME) return CHROME;
  if (typeof document === 'undefined') return (CHROME = mat('steel'));
  CHROME = new THREE.MeshStandardMaterial({ color: 0xdcdedf, metalness: 1, roughness: 0.17, vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1 });
  CHROME.name = 'chrome_cles_mixtes';
  return withFinish(CHROME, 'chrome', { env: 2.3, fine: 0.006, wave: 0.003, rough: 0.14, tint: 0.09, fs: 60, cs: 12, tache: 0.8 });
}

const GEO = new Map();
/** Clé de grandeur g : X largeur, Y épaisseur (œil relevé), Z longueur (fourche à z = 0), posée sur y = 0. */
export function cle(g) {
  const c = cotes(g), nom = `cle_mixte_${g.replace(' po', '').replace(/[ /]/g, '_')}po`;
  if (!GEO.has(g)) GEO.set(g, [forge(c), pans(c), relief(g.replace(' po', ''), c.ms * 0.5, 0.02, { pied: 0, courbe: 2, gris: 0.2 })]);
  const [f, p, t] = GEO.get(g), o = new THREE.Group(), piece = (geo) => { const m = new THREE.Mesh(geo, chrome()); m.name = nom; o.add(m); return m; };
  piece(f); piece(p);
  // Grandeur frappée au milieu du manche, sur le dessus, lue l'œil à gauche.
  const m = piece(t); m.rotation.y = Math.PI / 2; m.position.set(0, c.ts / 2000, (c.zf + c.zp) / 2000);
  o.name = nom;
  o.position.y = -Math.min(f.boundingBox.min.y, p.boundingBox.min.y);
  return o;
}

/** Les seize grandeurs posées à plat, bouts des fourches alignés, de la plus petite à la plus grande. */
export function P001(api) {
  let x = 0;
  GRANDEURS.forEach((g, k) => {
    const W = cotes(g).W / 1000, o = api.S.group(cle(g));
    o.position.x = x + W / 2;
    x += W + 0.012;
    api.part(String(k + 1), o, [0, 0, 0], { caption: g.endsWith('po') ? g : `${g} po` });
  });
  return { view: { dir: [0.45, 1, -0.6] } };
}

export default { P001 };
