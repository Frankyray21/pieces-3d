// Cadrage d'une étape : les pièces à voir de près, et d'où les regarder.
import * as THREE from 'three';

const _b = new THREE.Box3(), _v = new THREE.Vector3();
/** Boîte d'une pièce, sans ses boyaux ni ses tronçons de fluide. */
function ajouter(box, o) {
  if (o.userData.horsTaille || o.userData.flux || !o.visible) return;
  if (o.isMesh && !o.userData.isEdges) { o.updateWorldMatrix(true, false); if (o.isInstancedMesh) { o.computeBoundingBox(); _b.copy(o.boundingBox); } else { o.geometry.boundingBox || o.geometry.computeBoundingBox(); _b.copy(o.geometry.boundingBox); } box.union(_b.applyMatrix4(o.matrixWorld)); }
  o.children.forEach((c) => ajouter(box, c));
}
/**
 * Sixième élément d'une étape : 'pres' (on s'approche des pièces de ses repères), ou { sur: [noms], dir: [x, y, z], marge }.
 * sur : pièces à cadrer (début de leur nom ; par défaut, celles des repères) ; dir : direction de l'œil dans les axes du mécanisme (par défaut, celle de la leçon) ;
 * marge : place laissée autour, en part de la taille (0,2 par défaut). parts : pièces nommées du mécanisme ; axes : sa rotation sur la foreuse. Rend { box, dir } ou null.
 */
export function cadreDe(etape, parts, axes = null) {
  const c = etape?.[5]; if (!c || (typeof c === 'string' && c !== 'pres')) return null;
  const noms = c.sur ? [].concat(c.sur) : etape[3].map(([d]) => d), box = new THREE.Box3();
  for (const n of noms) { const l = parts.filter((p) => p.userData.partRef?.startsWith(n)); for (const p of l.length ? l : parts.filter((q) => q.userData.partRef?.includes(n))) ajouter(box, p); }
  if (box.isEmpty()) return null;
  const dir = c.dir ? new THREE.Vector3(...c.dir).normalize() : null; if (dir && axes) dir.applyQuaternion(axes);
  return { box: box.expandByVector(box.getSize(_v).multiplyScalar(c.marge ?? 0.2)), dir: dir?.toArray() };
}
