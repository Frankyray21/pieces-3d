// Recalage du corps arrière du porteur (essieu arrière passé de −1,88 à −1,62 : ESSIEU_AR de dim.js).
// Le corps arrière (cadre, cabine, moteur et capots, garde-boue, caissons, réservoirs) a été modélisé et coté quand
// l'essieu était à −1,88 : ces cotes « du corps » restent valables entre elles, et le corps est décalé de DXR vers
// l'avant à la pose. Le nez d'articulation, les vérins de direction et le cadre avant ne bougent pas. Les ensembles
// qui vont du corps au nez ou au cadre avant (faisceau, boyaux) sont recalés point par point par glisse() : décalage
// entier derrière x = −0,37 (cotes du corps), nul devant x = 0,08, linéaire entre les deux ; corps() donne la cote du
// corps d'un point réel.
//
// Qui recale : le porteur (P028) recale ses lignes entières ; les sous-ensembles cotés dans le corps (P083, P117,
// P163, P201) se recalent eux-mêmes quand ils sont construits hors du porteur (leur page propre, ou dans P081 / P161
// affichés seuls), et pas quand le porteur les construit (il les recale déjà) : voir avecPorteur / dansPorteur.
import { ESSIEU_AR } from './dim.js';

export const DXR = ESSIEU_AR + 1.88;
export const glisse = (x) => (x <= -0.37 ? DXR : x >= 0.08 ? 0 : (DXR * (0.08 - x)) / 0.45);
export function corps(X) {
  if (X <= -0.37 + DXR) return X - DXR;
  if (X >= 0.08) return X;
  const k = DXR / 0.45;
  return (X - 0.08 * k) / (1 - k);
}
/** Essieu arrière en cotes du corps (arches des garde-boue, traversées de P117). */
export const ESSIEU_CORPS = ESSIEU_AR - DXR;

let porteur = 0;
/** Exécute fn pendant la construction du porteur (les sous-ensembles ne se recalent pas eux-mêmes). */
export function avecPorteur(fn) {
  porteur++;
  try { return fn(); } finally { porteur--; }
}
export const dansPorteur = () => porteur > 0;

/** Recalage point par point d'une pose (cotes du corps → cotes réelles) : voir glisse(). */
export function recaler(api, racine) {
  const { THREE } = api;
  racine.updateMatrixWorld(true);
  const bb = new THREE.Box3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  const meshes = [];
  racine.traverse((o) => { if (o.isMesh) meshes.push(o); });
  const bouges = new Set();
  for (const m of meshes) {
    // Un maillage dont un parent maillé a été déplacé en bloc a suivi son parent.
    let suivi = false;
    for (let q = m.parent; q && q !== racine.parent; q = q.parent) if (bouges.has(q)) suivi = true;
    if (suivi) continue;
    if (!m.geometry.boundingBox) m.geometry.computeBoundingBox();
    bb.copy(m.geometry.boundingBox).applyMatrix4(m.matrixWorld);
    if (bb.isEmpty()) continue;
    const traverse = bb.min.x < 0.08 && bb.max.x > -0.37;
    const long = m.geometry.type === 'TubeGeometry' || bb.max.x - bb.min.x > 0.25;
    if (traverse && long) {
      // Boyau, câble ou gaine : chaque sommet glisse selon sa cote.
      // (sommets ramenés dans le repère propre du maillage : sa pose, même en miroir, est conservée)
      const g = m.geometry.clone();
      const pos = g.attributes.position, inv = new THREE.Matrix4().copy(m.matrixWorld).invert();
      for (let i = 0; i < pos.count; i++) {
        a.fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld);
        a.x += glisse(a.x);
        a.applyMatrix4(inv);
        pos.setXYZ(i, a.x, a.y, a.z);
      }
      pos.needsUpdate = true;
      if (g.attributes.normal) g.computeVertexNormals();
      g.computeBoundingBox(); g.computeBoundingSphere();
      m.geometry = g;
    } else {
      const d = glisse(bb.min.x);
      if (!d) continue;
      const inv = new THREE.Matrix4().copy(m.parent.matrixWorld).invert();
      a.set(0, 0, 0).applyMatrix4(inv); b.set(d, 0, 0).applyMatrix4(inv);
      m.position.add(b.sub(a));
      // (pièce faite d'un seul maillage : sa place de repos suit, sinon le visualiseur, qui repart de basePos à chaque
      //  éclaté, la remet 26 cm trop en arrière, et le boyau quitte ses raccords)
      m.userData.basePos?.add(b);
      bouges.add(m);
    }
  }
}

/**
 * À appeler en fin de builder d'un sous-ensemble coté dans le corps : le recale s'il est construit hors du porteur.
 * objet : une pièce posée par le builder (sa racine est retrouvée par parent).
 */
export function recalerSiSeul(api, objet) {
  if (dansPorteur() || !objet || !objet.parent) return;
  recaler(api, objet.parent);
}
