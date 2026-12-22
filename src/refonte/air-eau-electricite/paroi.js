// Appui des objets accrochés, en décor hors liste : pan de paroi projetée de béton, treillis soudé plaqué dessus et plaques
// de boulons d'ancrage, comme sur les photos P01 et P02. Plan des fixations z = 0. Vu de derrière, tout l'appui s'efface :
// les objets restent lisibles et rien ne flotte.
import { S, THREE, V, M, grp, cyl, tour, des } from './outils.js';
import { devantSeulement, ecailles, pan } from '../_racks/securite.js';

const hache = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
const bruit = (x, y) => { const i = Math.floor(x), j = Math.floor(y), u = x - i, w = y - j, a = u * u * (3 - 2 * u), b = w * w * (3 - 2 * w); return (hache(i, j) * (1 - a) + hache(i + 1, j) * a) * (1 - b) + (hache(i, j + 1) * (1 - a) + hache(i + 1, j + 1) * a) * b; };
const doux = (t) => { const u = Math.min(1, Math.max(0, t)); return u * u * (3 - 2 * u); };

/** Plaque d'ancrage de 150 mm emboutie, bout de boulon fileté et écrou ; face d'appui z = 0. */
export function plaque(rot = 0, tole = 'galva', sortie = 0.085) {
  const g = new THREE.Group(), a = 0.075, t = 0.006, n = 12, P = [], I = [], z = (x, y) => t + 0.013 * doux(1 - (Math.hypot(x, y) - 0.02) / 0.032);
  // Dessus embouti d'un seul tenant, chants droits.
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) { const x = -a + (2 * a * i) / n, y = -a + (2 * a * j) / n; P.push(x, y, z(x, y)); }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = j * (n + 1) + i, q = p + n + 1; I.push(p, p + 1, q, p + 1, q + 1, q); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals(); geo.userData.edgeAngle = 80;
  const dessus = new THREE.Mesh(geo, M(tole)); dessus.userData.noEdges = true;
  const corps = grp(dessus, S.box(2 * a, 2 * a, t, M(tole), { pos: [0, 0, t / 2 - 0.0002] })); corps.rotation.z = rot; g.add(corps);
  g.add(cyl(0.0105, sortie, 'boulonNoir', [0, 0, sortie / 2], 'z', { seg: 16 }), tour([[0, 0.018], [0.026, 0.018], [0.026, 0.0205], [0, 0.0205]], 'boulonNoir', null, 'z', 28), S.nut(0.033, 0.021, M('boulonNoir'), { axis: 'z', pos: [0, 0, 0.031] }));
  const f = []; for (let k = 0; k < Math.floor((sortie - 0.044) / 0.004); k++) f.push(S.torus(0.0104, 0.0009, M('boulonNoir'), { axis: 'z', pos: [0, 0, 0.044 + k * 0.004] })); if (f.length) g.add(S.merged(f, M('boulonNoir')));
  return g;
}

/** Pan de paroi x0..x1, haut H. appuis : [x, y, rayon] où le béton affleure le plan des fixations ; plaques : [x, y, angle]. */
export function paroi({ x: [x0, x1], H, appuis = [], plaques = [] }) {
  const g = new THREE.Group(), al = des(21);
  // Creux large du roc, nul aux appuis.
  const large = (x, y) => { let k = 1; for (const [a, b, r] of appuis) k = Math.min(k, doux((Math.hypot(x - a, y - b) - r) / 0.4)); return -k * (0.025 + 0.075 * bruit(x * 1.15 + 3, y * 1.3 + 7) + 0.035 * bruit(x * 3.1, y * 2.9 + 4)); };
  // Béton projeté : écailles rugueuses en creux derrière le plan des fixations ; creux sombres, bas mouillé.
  g.add(pan({ x: [x0, x1], y: [0, H], relief: (x, y) => -0.0065 + large(x, y) - ecailles(x, y), graine: 3, teinte: (x, y) => {
    const e = ecailles(x, y) / 0.05, eau = 0.4 * (1 - doux((y - 0.1 - 0.3 * bruit(x * 2.3, 8) - 0.12 * bruit(x * 11, 3)) / 0.14)), t = (1 - eau) * (1.02 - 0.42 * e + 0.06 * bruit(x * 1.3 + 9, y * 1.3));
    return [t, t * 0.99, t * 0.965];
  } }));
  // Treillis : fils de 5 mm soudés à la maille de 100 mm, bouts coupés inégaux ; il suit les grands creux sans entrer dans le grain.
  const r = 0.0026, m = 0.1, k = 6, Q = [], N = [], J = [];
  const fil = (a, b, v, dz) => {
    const L = b[v] - a[v], n = Math.max(1, Math.round(L / 0.2)), base = Q.length / 3;
    for (let i = 0; i <= n; i++) { const c = [a[0], a[1]]; c[v] += (L * i) / n; const z = large(c[0], c[1]) * 0.86 + dz; for (let j = 0; j < k; j++) { const t = (j / k) * 2 * Math.PI, e = r * Math.cos(t), s = Math.sin(t); Q.push(v ? c[0] + e : c[0], v ? c[1] : c[1] + e, z + r * s); N.push(v ? Math.cos(t) : 0, v ? 0 : Math.cos(t), s); } }
    for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { const p = base + i * k + j, q = base + i * k + ((j + 1) % k); if (v) J.push(p, p + k, q, q, p + k, q + k); else J.push(p, q, p + k, q, q + k, p + k); }
  };
  for (let x = Math.ceil((x0 + 0.21) / m) * m; x < x1 - 0.2; x += m) fil([x, 0.05 + 0.05 * al()], [x, H - 0.23 - 0.03 * al()], 1, -0.0022);
  for (let y = 0.15; y < H - 0.24; y += m) fil([x0 + 0.17 + 0.03 * al(), y], [x1 - 0.17 - 0.03 * al(), y], 0, -0.0068);
  const tr = new THREE.BufferGeometry(); tr.setAttribute('position', new THREE.Float32BufferAttribute(Q, 3)); tr.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); tr.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((Q.length / 3) * 2), 2)); tr.setIndex(J); tr.userData.edgeAngle = 180;
  const t = new THREE.Mesh(tr, M('treillis')); t.userData.noEdges = true; g.add(t);
  plaques.forEach(([x, y, a], i) => { const p = plaque(a, i % 2 ? 'plaqueRouille' : 'galva', 0.05 + 0.03 * al()); p.position.copy(V([x, y, large(x, y) * 0.86])); g.add(p); });
  return devantSeulement(g);
}
