// Tôlerie de l'unité 2500 d'après les photos : toit fatigué à bord roulé (1, 3, 5, 11), grille ronde ouverte du
// garde-courroies (10), coffret électrique noir à façade claire (3). Repère du modèle de type (sans SOL).
import * as THREE from 'three';
import { PI, arc } from '../cubex-mri-5200/outils.js';

// ---------------------------------------------------------------- toit
const YT = 1.6536;
/** Affaissement de la tôle entre les tubes de la charpente (jusqu'à 11 mm) ; sur un tube, elle porte à plat. */
const APPUIS = [(x, z) => Math.abs(z - 0.453), (x, z) => (x < -0.92 || x > -0.31 ? Math.abs(z + 0.443) : 9), (x, z) => (x > -0.96 && x < -0.27 ? Math.abs(z + 0.21) : 9), (x) => Math.abs(x + 1.647), (x) => Math.abs(x + 0.33), (x) => Math.abs(x - 0.447), (x, z) => (z < -0.2 ? Math.abs(x + 0.94) : 9)];
const ondule = (x, z) => {
  const d = Math.min(...APPUIS.map((f) => f(x, z))), t = Math.min(1, Math.max(0, (d - 0.034) / 0.14)), k = t * t * (3 - 2 * t);
  return 0.0012 + 0.0012 * Math.sin(x * 9.7 + z * 5) + k * (-0.0058 + 0.0042 * Math.sin(x * 5.3 + 0.6) * Math.cos(z * 6.1 - 0.4) + 0.0026 * Math.sin(x * 13.1 + z * 7.7));
};
/** Un bord libre : la tôle s'enroule sur 14 mm puis tombe de 24 mm, un peu bosselée. [avancée, chute, le long de quoi] */
const PLI = [[0, 0], [0.0065, 0.0012], [0.0118, 0.0045], [0.0152, 0.0098], [0.0166, 0.0165], [0.0172, 0.027], [0.0166, 0.037], [0.0125, 0.0402]];
/**
 * Panneau [x0, x1] × [z0, z1] ; libres : bords roulés parmi 'x0', 'x1', 'z0', 'z1'. Dessus d'une matière, dessous d'une autre.
 */
function panneau([x0, x1], [z0, z1], libres, dessus, dessous, ep = 0.004) {
  const axe = (a, b, bas, haut) => {
    const n = Math.max(2, Math.round((b - a) / 0.036)), l = Array.from({ length: n + 1 }, (_, i) => [a + ((b - a) * i) / n, 0]);
    if (bas) l.unshift(...PLI.slice(1).map(([d, c]) => [a - d, c]).reverse());
    if (haut) l.push(...PLI.slice(1).map(([d, c]) => [b + d, c]));
    return l;
  };
  const X = axe(x0, x1, libres.includes('x0'), libres.includes('x1')), Z = axe(z0, z1, libres.includes('z0'), libres.includes('z1'));
  const nappe = (haut) => {
    const p = [], I = [], w = Z.length;
    for (const [x, cx] of X) for (const [z, cz] of Z) {
      const c = Math.max(cx, cz), bosse = c > 0.01 ? 0.0022 * Math.sin((x - z) * 17) : 0;
      // le dessous suit le dessus à une épaisseur, vers l'intérieur dans le pli
      const k = haut ? 0 : ep, u = Math.min(1, c / 0.012);
      p.push(x - (cx ? Math.sign(x - (x0 + x1) / 2) * k * u : 0), YT + ondule(x, z) - c - k * (1 - u) + bosse * 0.6, z - (cz ? Math.sign(z - (z0 + z1) / 2) * k * u : 0) + (cz ? bosse : 0));
    }
    for (let i = 0; i < X.length - 1; i++) for (let j = 0; j < w - 1; j++) { const a = i * w + j, b = a + w; if (haut) I.push(a, a + 1, b, b, a + 1, b + 1); else I.push(a, b, a + 1, b, b + 1, a + 1); }
    return [p, I];
  };
  const [ph, ih] = nappe(true), [pb, ib] = nappe(false), w = Z.length, h = X.length;
  // chant : la tôle a une épaisseur visible
  const tour = [...Array.from({ length: w }, (_, j) => j), ...Array.from({ length: h - 1 }, (_, i) => (i + 1) * w + w - 1), ...Array.from({ length: w - 1 }, (_, j) => (h - 1) * w + w - 2 - j), ...Array.from({ length: h - 1 }, (_, i) => (h - 2 - i) * w)];
  const pc = [], ic = [];
  tour.forEach((v, i) => { const q = tour[(i + 1) % tour.length], k = pc.length / 3; for (const [src, a] of [[ph, v], [ph, q], [pb, v], [pb, q]]) pc.push(src[a * 3], src[a * 3 + 1], src[a * 3 + 2]); ic.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); });
  const geo = (p, I) => { let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(I); g.computeVertexNormals(); return g; };
  const vif = (g) => { const o = g.toNonIndexed(); o.computeVertexNormals(); return o; };
  return [new THREE.Mesh(geo(ph, ih), dessus), new THREE.Mesh(vif(geo(pc, ic)), dessus), new THREE.Mesh(geo(pb, ib), dessous)];
}
/** Refait les tôles 2, 3 et 4 du toit (F13) : la visserie, le bouchon et les charnières restent. */
export function toitUse(f13, pieces, dessus, dessous) {
  const xa = -1.71, xm = -0.905, xb = -0.313, za = -0.466, zb = 0.48, zm = -0.197, xc = 0.492, j = 0.0015;
  const T = {
    2: [[[xa, xm], [za, zb], ['x0', 'z0', 'z1']], [[xm, xb], [zm, zb], ['z1']]],
    3: [[[xm + j, xb - j], [za, zm - j], ['z0']]],
    4: [[[xb + j, xc], [za, zb], ['x1', 'z0', 'z1']]],
  };
  for (const [ref, l] of Object.entries(T)) for (const o of pieces(f13, ref)) {
    for (const m of [...o.children]) if (['black', dessus.name].includes(m.material?.name)) o.remove(m);
    const q = o.position; // la pièce peut être décalée : les tôles sont dessinées dans le repère de F13
    for (const [x, z, libres] of l) for (const m of panneau(x, z, libres, dessus, dessous)) { m.position.copy(q).negate(); o.add(m); }
  }
}

// ---------------------------------------------------------------- grille ronde du garde-courroies
/** Mailles ouvertes en losange de métal déployé, assez grandes pour voir la poulie derrière (photo 10). */
export function grille([cx, cy], R, z, m) {
  const f = new THREE.Shape(arc(cx, cy, R, 0, 354, 59).map(([x, y]) => new THREE.Vector2(x, y))), px = 0.035, py = 0.0303, r = 0.0142;
  for (let j = -9; j <= 9; j++) for (let i = -8; i <= 8; i++) {
    const x = (i + (j % 2 ? 0.5 : 0)) * px, y = j * py; if (Math.hypot(x, y) > R - r - 0.008) continue;
    f.holes.push(new THREE.Path(Array.from({ length: 6 }, (_, k) => { const a = (-k * PI) / 3 + PI / 6; return new THREE.Vector2(cx + x + r * Math.cos(a), cy + y + r * Math.sin(a)); })));
  }
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.003, bevelEnabled: false }); g.translate(0, 0, z);
  return new THREE.Mesh(g, m);
}

// ---------------------------------------------------------------- coffret électrique
/** Sépare un maillage : les triangles dont le centre (et la normale) vérifient test() prennent la matière m2. */
export function partager(m, test, m2) {
  const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry, P = g.attributes.position, N = g.attributes.normal, oui = [[], []], non = [[], []], c = new THREE.Vector3(), n = new THREE.Vector3();
  for (let i = 0; i < P.count; i += 3) {
    c.set(0, 0, 0); for (let k = 0; k < 3; k++) c.add(new THREE.Vector3().fromBufferAttribute(P, i + k)); c.divideScalar(3);
    const l = test(c, n.fromBufferAttribute(N, i)) ? oui : non;
    for (let k = 0; k < 3; k++) { l[0].push(P.getX(i + k), P.getY(i + k), P.getZ(i + k)); l[1].push(N.getX(i + k), N.getY(i + k), N.getZ(i + k)); }
  }
  const geo = ([p, n]) => { const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); return o; };
  if (!oui[0].length) return m;
  m.geometry = geo(non); const o = new THREE.Mesh(geo(oui), m2); o.position.copy(m.position); o.quaternion.copy(m.quaternion); o.scale.copy(m.scale); m.parent.add(o);
  return o;
}
