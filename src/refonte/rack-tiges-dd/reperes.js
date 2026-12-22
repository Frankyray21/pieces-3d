// Repères de mesure et d'angle du montage par étapes, redessinés pour ce modèle : orange = mesure, vert = permis, rouge =
// limite ou interdit, bleu = geste. Mêmes fonctions et mêmes angles que l'interface attend ; le dessin est celui d'un plan
// coté : pointes de flèche aux deux bouts, traits de rappel fins, tirets à bouts ronds, secteurs bordés et gradués.
import * as THREE from 'three';

const rad = (deg) => (deg * Math.PI) / 180;
const vec = (p) => new THREE.Vector3(...p);

/** Pointe conique dont le bout est en p, tournée vers dir. */
function pointe(S, p, dir, l, r, material) {
  const o = S.lathe([[0, 0], [r, 0], [r * 0.94, l * 0.1], [r * 0.08, l], [0, l]], material, { seg: 18 });
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
  o.position.copy(p).addScaledVector(dir, -l);
  return o;
}
/** Trait à bouts ronds. */
const trait = (S, a, b, r, material) => {
  const A = vec(a), B = vec(b), d = B.clone().sub(A), l = d.length(), q = [0, 0.35, 0.7, 1].map((u) => [r * Math.sin((u * Math.PI) / 2), r * (1 - Math.cos((u * Math.PI) / 2))]);
  const o = S.lathe([...q, ...q.map(([x, y]) => [x, l - y]).reverse()], material, { seg: 10 });
  o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()); o.position.copy(A);
  return o;
};

/** Cote de a à b : ligne à deux pointes et trait de rappel fin à chaque bout (direction `side`, demi-longueur `tick`). */
export function cote(S, a, b, { material = 'fluoOrange', r = 0.005, tick = 0.06, side = [1, 0, 0] } = {}) {
  const A = vec(a), B = vec(b), d = B.clone().sub(A), L = d.length(), l = Math.min(0.065, L * 0.22), k = r * 3;
  d.normalize();
  const g = S.group(trait(S, A.clone().addScaledVector(d, l * 0.8).toArray(), B.clone().addScaledVector(d, -l * 0.8).toArray(), r * 0.8, material), pointe(S, A, d.clone().negate(), l, k, material), pointe(S, B, d, l, k, material));
  for (const p of [a, b]) g.add(trait(S, p.map((v, i) => v - side[i] * tick), p.map((v, i) => v + side[i] * tick), r * 0.6, material));
  return g;
}

/** Trait pointillé de a à b : tirets arrondis d'environ `dash` m espacés de `gap` m, calés pour finir par un tiret plein. */
export function pointille(S, a, b, { material = 'fluoRed', r = 0.005, dash = 0.12, gap = 0.08 } = {}) {
  const A = vec(a), B = vec(b), L = A.distanceTo(B), dir = B.clone().sub(A).normalize();
  const n = Math.max(1, Math.round((L + gap) / (dash + gap))), f = L / (n * dash + (n - 1) * gap);
  const sur = (d) => A.clone().addScaledVector(dir, d).toArray();
  return S.merged(Array.from({ length: n }, (_, i) => { const d = i * (dash + gap) * f; const o = trait(S, sur(d), sur(d + dash * f), r, material); o.updateMatrix(); return o; }), material);
}

/** Point du plan vertical X = x : à la distance R du centre c = [y, z], à l'angle a (degrés) au-dessus du sol, côté dir (−1 : vers la paroi). */
export const polar = (x, c, R, a, dir = -1) => [x, c[0] + R * Math.sin(rad(a)), c[1] + dir * R * Math.cos(rad(a))];

/** Arc d'angle dans le plan vertical X = x, centré en c = [y, z], de a0 à a1 degrés au-dessus du sol, pointe à chaque bout. */
export function arc(S, x, c, R, a0, a1, { material = 'fluoOrange', r = 0.006, dir = -1 } = {}) {
  const l = Math.min(0.075, R * rad(Math.abs(a1 - a0)) * 0.2), da = ((l * 0.8) / R) * (180 / Math.PI) * Math.sign(a1 - a0);
  const n = Math.max(10, Math.round(Math.abs(a1 - a0) / 3)), pts = Array.from({ length: n + 1 }, (_, i) => polar(x, c, R, a0 + da + ((a1 - a0 - 2 * da) * i) / n, dir));
  const bout = (a, s) => { const p = vec(polar(x, c, R, a, dir)), q = vec(polar(x, c, R, a - s * da, dir)); return pointe(S, p, p.clone().sub(q).normalize(), l, r * 2.6, material); };
  return S.group(S.tube(pts, r * 0.85, material, { seg: n * 2, radial: 8 }), bout(a0, -1), bout(a1, 1));
}

/** Rayon d'angle : trait du centre c jusqu'à la distance R, à l'angle a. */
export function rayon(S, x, c, R, a, { material = 'fluoOrange', r = 0.005, dir = -1, from = 0 } = {}) {
  return trait(S, polar(x, c, from, a, dir), polar(x, c, R, a, dir), r, material);
}

/** Zone pleine entre deux angles (secteur d'anneau de R0 à R1) dans le plan vertical X = x, bordée d'un filet sur son arc et graduée au degré. */
export function secteur(S, x, c, R0, R1, a0, a1, { material = 'zoneVerte', dir = -1 } = {}) {
  const au = (R, a) => [dir * R * Math.cos(rad(a)), R * Math.sin(rad(a))], n = Math.max(6, Math.round(Math.abs(a1 - a0)));
  const suite = (R, f = 0, g = 1) => Array.from({ length: n + 1 }, (_, i) => au(R, a0 + (a1 - a0) * (f + ((g - f) * i) / n)));
  const m = S.extrude([...suite(R1), ...suite(R0).reverse()], 0.003, material);
  const trace = material === 'zoneRouge' ? 'fluoRed' : 'repereVert', p = (R, a) => [au(R, a)[0], au(R, a)[1], 0];
  const g = S.group(m, S.tube(suite(R1).map(([u, v]) => [u, v, 0]), 0.0032, trace, { seg: n * 2, radial: 6 }));
  const grad = [];
  for (let a = Math.ceil(a0); a <= a1; a++) { const o = trait(S, p(R1 - (a % 5 ? 0.022 : 0.045), a), p(R1, a), 0.0018, trace); o.updateMatrix(); grad.push(o); }
  if (grad.length) g.add(S.merged(grad, trace));
  g.rotation.y = -Math.PI / 2; // X local → Z du chantier, épaisseur selon X
  g.position.set(x, c[0], c[1]);
  return g;
}

/** Flèche de geste de a vers b : lame plate à arêtes adoucies, qui s'élargit vers la pointe. */
export function fleche(S, a, b, { material = 'blue', r = 0.01, head = 0.11 } = {}) {
  const A = vec(a), d = vec(b).sub(A), L = d.length(), w = r * 1.5, W = r * 4.2;
  d.normalize();
  const o = S.extrude([[-w * 0.55, 0], [w * 0.55, 0], [w, L - head], [W, L - head * 1.12], [0, L], [-W, L - head * 1.12], [-w, L - head]], r * 1.3, material, { bevel: r * 0.25 });
  const g = S.group(o), z = new THREE.Vector3(0, 0.55, 1).addScaledVector(d, -0.55 * d.y - d.z).normalize(); // face tournée vers la galerie et vers le haut
  g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(d.clone().cross(z), d, z));
  g.position.copy(A);
  return g;
}

/** Plage de hauteur sur un poteau carré de côté a : manchon mince de hauteur h, bordé d'un filet à chaque bout. */
export function bande(S, a, h, material = 'repereVert') {
  const f = 0.006;
  return S.group(S.box(a + 0.004, h - 2 * f, a + 0.004, material), ...[-1, 1].map((s) => S.box(a + 0.011, f, a + 0.011, material, { pos: [0, (s * (h - f)) / 2, 0], r: 0.0015 })));
}
