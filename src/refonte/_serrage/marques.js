// Marquages peints ou moulés, tracés en lignes (aucune image) : lettres bâton en ruban plat, face vers +Z.
import * as THREE from 'three';

// Case de 1 de haut ; chaque lettre : [lignes brisées, largeur].
const L = {
  V: [[[[0, 1], [0.35, 0], [0.7, 1]]], 0.7],
  E: [[[[0.55, 1], [0, 1], [0, 0], [0.55, 0]], [[0, 0.5], [0.46, 0.5]]], 0.55],
  O: [[[[0.34, 1], [0.14, 0.93], [0, 0.7], [0, 0.3], [0.14, 0.07], [0.34, 0], [0.54, 0.07], [0.68, 0.3], [0.68, 0.7], [0.54, 0.93], [0.34, 1]]], 0.68],
  R: [[[[0, 0], [0, 1], [0.38, 1], [0.57, 0.88], [0.57, 0.62], [0.38, 0.5], [0, 0.5]], [[0.3, 0.5], [0.6, 0]]], 0.6],
};
/** Mot centré à l'origine, hauteur h, trait de largeur e (mêmes unités), en ruban plat dans le plan XY. */
export function mot(texte, h, e, matiere, { ecart = 0.28, ech = 0.001 } = {}) {
  const larg = [...texte].reduce((t, c) => t + L[c][1] + ecart, -ecart), pos = [];
  let x0 = -larg / 2;
  const quad = (a, b) => {
    const d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u = [((b[0] - a[0]) / d) * (e / 2), ((b[1] - a[1]) / d) * (e / 2)], n = [-u[1], u[0]];
    const A = [a[0] - u[0], a[1] - u[1]], B = [b[0] + u[0], b[1] + u[1]];
    const q = [[A[0] - n[0], A[1] - n[1]], [B[0] - n[0], B[1] - n[1]], [B[0] + n[0], B[1] + n[1]], [A[0] + n[0], A[1] + n[1]]];
    for (const i of [0, 1, 2, 0, 2, 3]) pos.push(q[i][0] * ech, q[i][1] * ech, 0);
  };
  for (const c of texte) {
    for (const ligne of L[c][0]) for (let i = 1; i < ligne.length; i++) quad([(x0 + ligne[i - 1][0]) * h, (ligne[i - 1][1] - 0.5) * h], [(x0 + ligne[i][0]) * h, (ligne[i][1] - 0.5) * h]);
    x0 += L[c][1] + ecart;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((pos.length / 3) * 2), 2));
  g.computeVertexNormals();
  g.userData.edgeAngle = 180;
  const m = new THREE.Mesh(g, matiere);
  m.userData.noEdges = true;
  return m;
}
