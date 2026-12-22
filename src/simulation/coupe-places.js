// Places des pièces dans le monde. three.js recalcule celles de toute la scène à chaque appel de updateMatrixWorld (trois à cinq fois par image
// dans la coupe : 7 % du temps de la page, critique « vitesse » du 2026-12-22), même quand rien n'a bougé. placer(racine) rend exactement les
// mêmes matrices que racine.updateMatrixWorld(true), pièces cachées comprises, mais ne recalcule que ce qui a changé de place, d'échelle, de
// parent, ou ce qu'un autre a touché depuis (mesure faite sur une pose d'essai).
import { Matrix4, Object3D } from 'three';

const commun = Object3D.prototype.updateMatrixWorld, _m = new Matrix4();
const N = 17; // place (3), tour (4), échelle (3), parent (1), six nombres de la matrice du monde
export const compte = { vus: 0, refaits: 0 }; // (essais)
/** Met à jour o et tout ce qu'il porte (comme o.updateMatrixWorld(true)). */
export function placer(o) {
  let change = o.matrixWorldNeedsUpdate;
  if (o.parent) { // (son parent a pu bouger depuis la dernière fois)
    if (o.matrixAutoUpdate) { o.updateMatrix(); o.matrixWorldNeedsUpdate = change; } // (updateMatrix lève ce drapeau : il ne dit pas que quelque chose a bougé)
    change = change || !_m.multiplyMatrices(o.parent.matrixWorld, o.matrix).equals(o.matrixWorld);
  }
  suivre(o, change);
}
function suivre(o, change) {
  if (o.updateMatrixWorld !== commun) { o.updateMatrixWorld(true); return; } // (caméra, objet à règles propres)
  const p = o.position, q = o.quaternion, s = o.scale, w = o.matrixWorld.elements, parent = o.parent ? o.parent.id : -1;
  let c = o._place;
  if (c === undefined) { c = new Float64Array(N).fill(NaN); Object.defineProperty(o, '_place', { value: c, writable: true, configurable: true }); }
  compte.vus++;
  if (!o.matrixAutoUpdate) change = true; // (matrice posée à la main : toujours relue)
  else if (c[0] !== p.x || c[1] !== p.y || c[2] !== p.z || c[3] !== q._x || c[4] !== q._y || c[5] !== q._z || c[6] !== q._w || c[7] !== s.x || c[8] !== s.y || c[9] !== s.z) {
    c[0] = p.x; c[1] = p.y; c[2] = p.z; c[3] = q._x; c[4] = q._y; c[5] = q._z; c[6] = q._w; c[7] = s.x; c[8] = s.y; c[9] = s.z;
    change = true;
  }
  if (change || o.matrixWorldNeedsUpdate || c[10] !== parent || c[11] !== w[0] || c[12] !== w[5] || c[13] !== w[9] || c[14] !== w[12] || c[15] !== w[13] || c[16] !== w[14]) {
    if (o.matrixAutoUpdate) o.updateMatrix();
    if (o.parent === null) o.matrixWorld.copy(o.matrix); else o.matrixWorld.multiplyMatrices(o.parent.matrixWorld, o.matrix);
    o.matrixWorldNeedsUpdate = false; change = true; compte.refaits++;
    c[10] = parent; c[11] = w[0]; c[12] = w[5]; c[13] = w[9]; c[14] = w[12]; c[15] = w[13]; c[16] = w[14];
  }
  const l = o.children;
  for (let i = 0; i < l.length; i++) suivre(l[i], change);
}
