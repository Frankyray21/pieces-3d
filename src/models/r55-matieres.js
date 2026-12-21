// Matières des compresseurs R-55 du catalogue (GLB) : peinture, acier, fonte et caoutchouc du reste de la flotte, au
// lieu des textures en tuile du GLB (rouge brique mat et uniforme, toit rosé, mêmes taches répétées partout).
// Saleté de machine « neuve et un peu sale » : usure.js, d'après la hauteur au sol et les arêtes de chaque tôle.
// Les images imprimées du GLB (cadrans, plaques, logo, grille, tresse inox, tôle à larmes) sont gardées.
// Seul le catalogue passe par ici ; le jeu et les simulateurs lisent le GLB tel quel (src/simulation/compresseurs.js).
import * as THREE from 'three';
import { withFinish } from '../viewer/materials.js';
import { usureCubex } from '../viewer/usure.js';

const peint = (color, o = {}, r = {}) => () => withFinish(new THREE.MeshPhysicalMaterial({
  color, metalness: 0, roughness: 0.46, clearcoat: 0.5, clearcoatRoughness: 0.26, specularIntensity: 1, ...o,
}), 'paint', { tint: 0.14, rough: 0.3, wave: 0.008, ...r });
const metal = (color, metalness, roughness, fin, r = {}) => () => withFinish(new THREE.MeshStandardMaterial({ color, metalness, roughness }), fin, { tint: 0.12, rough: 0.24, ...r });

const DEFS = {
  rouge: peint(0x9e1417),
  blocRouge: peint(0x98140f, { roughness: 0.36, clearcoat: 0.7 }),
  jaune: peint(0xf4c110),
  gris: peint(0xa9adb0, { clearcoat: 0.25 }),
  moteur: peint(0x5d6b63, { clearcoat: 0.35 }),
  moteurBleu: peint(0x1f5d94, { clearcoat: 0.45 }),
  noirPeint: peint(0x35373a, { clearcoat: 0.35 }),
  cuve: metal(0xb9bdc0, 0.8, 0.4, 'cast', { fine: 0.05 }),
  acier: metal(0x6b6e72, 0.7, 0.46, 'machined'),
  fonte: metal(0x55575a, 0.55, 0.6, 'cast'),
  zinc: metal(0xb6babd, 0.85, 0.42, 'machined'),
  galva: metal(0xa9aeb1, 0.8, 0.48, 'cast', { fine: 0.04 }),
  inox: metal(0xbfc3c6, 0.88, 0.36, 'machined'),
  laiton: metal(0xb8924a, 0.9, 0.34, 'machined'),
  caoutchouc: metal(0x26272a, 0, 0.72, 'rubber'),
  boyau: metal(0x232427, 0, 0.7, 'rubber'),
  pneu: metal(0x2b2b2d, 0, 0.82, 'rubber'),
  Plastique_Noir: metal(0x26272a, 0, 0.5, 'plastic'),
  Courroie: metal(0x1d1d1f, 0, 0.75, 'rubber'),
};
const faites = new Map();
function matiere(nomGlb) {
  const nom = nomGlb.replace(/^M_/, '').replace(/_(bas|mi|haut|dessus)$/, '');
  if (!DEFS[nom] || nomGlb === 'M_tole_bas') return null;
  if (!faites.has(nom)) { const m = DEFS[nom](); m.name = `r55-${nom}`; faites.set(nom, m); }
  return faites.get(nom);
}

/** Géométrie en mètres, dans le repère de la machine (le GLB est quantifié : entiers 16 bits et échelle du nœud). */
function enMetres(o) {
  const g = new THREE.BufferGeometry();
  for (const [nom, a] of Object.entries(o.geometry.attributes)) {
    const t = new Float32Array(a.count * a.itemSize);
    for (let i = 0; i < a.count; i++) for (let k = 0; k < a.itemSize; k++) t[i * a.itemSize + k] = a.getComponent(i, k);
    g.setAttribute(nom, new THREE.BufferAttribute(t, a.itemSize));
  }
  if (o.geometry.index) g.setIndex(o.geometry.index.clone());
  return g.applyMatrix4(o.matrixWorld);
}

/** Sépare le dessus du plancher (faces vers le haut à la cote y) : on y marche, la peinture y est frottée. */
function separePlancher(m, y) {
  const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, P = g.attributes.position, haut = [], reste = [];
  for (let t = 0; t < P.count; t += 3) (Math.min(P.getY(t), P.getY(t + 1), P.getY(t + 2)) > y - 0.004 ? haut : reste).push(t, t + 1, t + 2);
  if (!haut.length) return null;
  const prend = (idx) => {
    const r = new THREE.BufferGeometry();
    for (const [nom, a] of Object.entries(g.attributes)) {
      const t = new Float32Array(idx.length * a.itemSize);
      idx.forEach((v, i) => { for (let k = 0; k < a.itemSize; k++) t[i * a.itemSize + k] = a.getComponent(v, k); });
      r.setAttribute(nom, new THREE.BufferAttribute(t, a.itemSize));
    }
    return r;
  };
  m.geometry = prend(reste);
  const dessus = m.clone();
  dessus.geometry = prend(haut);
  dessus.userData = { usureProfil: { neuve: false, graisse: 0.45 }, hautUsure: 1 };
  return dessus;
}

/** habille(pièce, nom) d'un R-55 ; plancher : { nœud: cote y du dessus, m }. */
export const habilleR55 = ({ plancher = {} } = {}) => (n, nom) => {
  n.updateMatrixWorld(true);
  const mailles = [];
  n.traverse((o) => { if (o.isMesh) mailles.push(o); });
  for (const o of mailles) o.userData.geoM = enMetres(o);
  // Tout est ramené au repère de la machine : nœuds à l'identité.
  n.clear();
  n.position.set(0, 0, 0); n.quaternion.identity(); n.scale.set(1, 1, 1); n.updateMatrix();
  for (const o of mailles) {
    const m = matiere(o.material.name);
    const p = new THREE.Mesh(o.userData.geoM, m || o.material);
    delete o.userData.geoM;
    p.name = o.name;
    if (o.material.name === 'M_pneu_bas') p.userData.usureProfil = { graisse: 0.05, frotte: 0.6, neuve: false, pneu: true };
    n.add(p);
    if (plancher[nom] && m?.name === 'r55-rouge') { const d = separePlancher(p, plancher[nom]); if (d) n.add(d); }
  }
  usureCubex(n, { solY: 0, neuve: true, poussiere: 0.25, graisse: 0.2 });
  return n;
};
