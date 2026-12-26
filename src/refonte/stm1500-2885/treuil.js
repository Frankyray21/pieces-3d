// Treuil retourné de l'unité 2885 : version « reversed mechanic » UM-032-100A_L de la page 8.0. Sur la photo prise de
// l'arrière, carter de chaîne et volant sont du côté −Z. Les pièces de la transmission (moteur, pignons, chaînes, carters,
// volant, vis-mère, tambour décentré) sont retournées par rapport au plan médian ; bâti, paliers, capots et sigle UM, bras
// et guide-câble ne changent pas. Repères et quantités : ceux de la liste.
import * as THREE from 'three';
import base from '../stm-1500/index.js';

const RETOURNEES = new WeakMap();
/** Géométrie symétrique par rapport à z = 0 : positions et normales retournées, triangles réorientés. */
function geometrie(g) {
  if (RETOURNEES.has(g)) return RETOURNEES.get(g);
  const n = g.clone();
  n.userData = { ...g.userData };
  for (const nom of ['position', 'normal', 'tangent']) { const a = n.attributes[nom]; if (a) { for (let i = 0; i < a.count; i++) a.setZ(i, -a.getZ(i)); a.needsUpdate = true; } }
  if (n.index) { const t = n.index; for (let i = 0; i + 2 < t.count; i += 3) { const b = t.getX(i + 1); t.setX(i + 1, t.getX(i + 2)); t.setX(i + 2, b); } }
  else for (const a of Object.values(n.attributes)) for (let i = 0; i + 2 < a.count; i += 3) for (let c = 0; c < a.itemSize; c++) { const u = a.getComponent(i + 1, c); a.setComponent(i + 1, c, a.getComponent(i + 2, c)); a.setComponent(i + 2, c, u); }
  n.boundingBox = n.boundingSphere = null;
  RETOURNEES.set(g, n);
  return n;
}
/**
 * Retourne un objet par rapport au plan z = 0 de son parent, sans échelle négative : chaque pose locale M devient S·M·S
 * (une vraie rotation), les géométries sont retournées, les orifices (userData.prise) suivent.
 */
export function retourner(objet) {
  objet.traverse((o) => {
    o.position.z *= -1;
    o.quaternion.set(-o.quaternion.x, -o.quaternion.y, o.quaternion.z, o.quaternion.w);
    o.updateMatrix();
    if (o.isMesh) o.geometry = geometrie(o.geometry);
    const q = o.userData.prise;
    if (q) o.userData = { ...o.userData, prise: { ...q, p: [q.p[0], q.p[1], -q.p[2]], d: [q.d[0], q.d[1], -q.d[2]] } };
  });
  return objet;
}

/** refs : repères à retourner (null : tous) ; deplacer : repères changés de côté sans être retournés (sens d'une hélice). */
const retourne = (builder, refs, deplacer = []) => (api, options) => builder({
  ...api, S: api.S,
  part: (ref, o, ex = [0, 0, 0], op) => {
    if (refs && !refs.includes(ref)) return api.part(ref, o, ex, op);
    if (deplacer.includes(ref)) {
      const c = new THREE.Box3().setFromObject(o).getCenter(new THREE.Vector3());
      const g = new THREE.Group(); g.add(o); g.position.z = -2 * c.z;
      return api.part(ref, g, [ex[0], ex[1], -ex[2]], op);
    }
    return api.part(ref, retourner(o), [ex[0], ex[1], -ex[2]], op);
  },
}, options);

const vueDe = (f, dir) => (api, o) => { const v = f(api, o); return { ...v, view: { ...v?.view, dir } }; };
export const TREUIL = {
  P042: vueDe(retourne(base.P042, ['9', '18', '1', '17', '3', '20', '5', '12', '11', '16', '14', '15', '21', '22', '10', '19', '2']), [-0.95, 0.7, -1.0]),
  P041: retourne(base.P041, ['5']),
  P040: vueDe(retourne(base.P040, null), [-0.55, 0.6, -1.1]),
  P039: vueDe(retourne(base.P039, null, ['5']), [-0.55, 0.6, -1.1]),
};
