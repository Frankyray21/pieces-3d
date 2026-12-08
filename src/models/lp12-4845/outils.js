// Outils de modélisation communs aux assemblages de la LP12 (tôles, vérins entre deux points, roues).
import * as THREE from 'three';
export { slab, bent, perforee, ventilateur, faisceau, rrect, arc } from '../dr1500-u/parts/_groupes.js';

/** Vérin hydraulique de l'œil A à l'œil B (points 3D), alésage bore. */
export function verinAB(api, A, B, bore, { rodR, ext = 0.45, mat = 'red' } = {}) {
  const a = new THREE.Vector3(...A), b = new THREE.Vector3(...B);
  const len = a.distanceTo(b);
  const c = api.S.hydCylinder(len, bore, { material: mat, rodR, ext });
  const g = new THREE.Group();
  g.add(c);
  g.position.copy(a);
  g.quaternion.setFromUnitVectors(new THREE.Vector3(1, 0, 0), b.clone().sub(a).normalize());
  return g;
}

/** Tôle de contour [[x, y]...] (plan XY) épaisseur t centrée en z, avec trous ronds [x, y, r] ou contours. */
export function tole(api, pts, t, mat = 'red', holes = []) {
  return api.S.extrude(pts, t, mat, { holes });
}

/** Pose un objet : position et rotation [rx, ry, rz]. */
export const pose = (api, o, p, r) => api.S.at(o, p, r);

/** Roue 12.00-20 : pneu à crampons, jante à disque, écrous de roue. Axe selon z, centre à l'origine. */
export function roue(api, { cote = 1, ecrous = true } = {}) {
  const { S } = api;
  const R = 0.55, W = 0.31, rj = 0.254; // jante 20 po
  const prof = [[rj, -W * 0.42], [R - 0.06, -W / 2], [R - 0.015, -W / 2 + 0.01], [R, -W * 0.3], [R, W * 0.3], [R - 0.015, W / 2 - 0.01], [R - 0.06, W / 2], [rj, W * 0.42]];
  const pneu = S.lathe(prof, 'pneu', { axis: 'z', seg: 48 });
  const crampons = [];
  for (let k = 0; k < 28; k++) {
    const a = (k / 28) * Math.PI * 2;
    const s = k % 2 ? 1 : -1;
    crampons.push(S.at(S.box(0.045, 0.022, W * 0.46, 'pneu'), [Math.cos(a) * (R + 0.006), Math.sin(a) * (R + 0.006), s * W * 0.2], [0, 0, a + s * 0.25]));
  }
  const g = S.group(pneu, S.merged(crampons, 'pneu'));
  // Jante : cerceau, voile embouti, moyeu.
  g.add(S.ring(rj + 0.012, rj - 0.01, W * 0.86, 'grey', { axis: 'z', seg: 40 }));
  g.add(S.at(S.ring(rj - 0.01, 0.09, 0.012, 'grey', { axis: 'z', seg: 40 }), [0, 0, cote * W * 0.12]));
  const trous = [];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2 + 0.3;
    trous.push(S.at(S.cyl(0.035, 0.016, 'darkSteel', { axis: 'z' }), [Math.cos(a) * 0.17, Math.sin(a) * 0.17, cote * W * 0.12]));
  }
  g.add(S.merged(trous, 'darkSteel'));
  if (ecrous) g.add(S.at(S.boltCircle(10, 0.14, 0.022, 0.03, 'zinc', { axis: 'z' }), [0, 0, cote * (W * 0.12 + 0.006)], cote < 0 ? [0, Math.PI, 0] : null));
  return g;
}
