// Clés mixtes 12 pans de 1/4 à 1 1/4 po, refaites à neuf par Opus 5.6 d'après le tableau de cotes de la page P001. Chaque
// grandeur a sa propre forme, calculée de ses cotes (forme.js) ; relevé et hypothèses : RELEVE.md.
import * as THREE from 'three';
import { withFinish } from '../../viewer/materials.js';
import { acier, atelier, projeter } from '../_molette/matiere.js';
import { GRANDEURS, cotes, forge, nominale, pans } from './forme.js';

export const refonte = {
  date: '2026-12-22',
  sources: 'Tableau de la page P001 (longueur, tête à fourche, œil, poids, œil à 15°) ; section du manche calculée sur le poids ; angle de la fourche et congés supposés',
};

let CHROME = null;
/** Chrome miroir, micro-rayé, avec un léger voile gras et quelques traces de doigts ; la couleur des sommets assombrit les creux. */
function chrome() {
  if (CHROME) return CHROME;
  CHROME = new THREE.MeshStandardMaterial({ color: 0xe6e8ea, metalness: 1, roughness: 0.155, envMap: atelier(true), vertexColors: true, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 1, ...acier({ graine: 3, rayures: 420, voile: 0.3, relief: 0.4, doigts: 7 }) });
  CHROME.name = 'chrome_cles_mixtes';
  return withFinish(CHROME, 'chrome', { env: 1, fine: 0, wave: 0.0008, rough: 0, tint: 0.01, fs: 60, cs: 9, tache: 0.3 });
}

const GEO = new Map();
/** Clé de grandeur g : X largeur, Y épaisseur (œil relevé), Z longueur (fourche à z = 0), posée sur y = 0. */
export function cle(g) {
  const c = cotes(g), nom = `cle_mixte_${g.replace(' po', '').replace(/[ /]/g, '_')}po`;
  if (!GEO.has(g)) { const k = GRANDEURS.indexOf(g), d = [k * 0.377, k * 0.619]; GEO.set(g, [forge(c), pans(c)].map((geo) => projeter(geo, 40 + 2.2 * nominale(g) * 25.4, d))); }
  const [f, p] = GEO.get(g), o = new THREE.Group(), piece = (geo) => { const m = new THREE.Mesh(geo, chrome()); m.name = nom; o.add(m); return m; };
  piece(f); piece(p);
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
