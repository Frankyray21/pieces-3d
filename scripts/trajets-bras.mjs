// Trajets des boyaux du bras de la Cubex 5200 (src/models/cubex5200-2500/boyaux-bras.js), sans dépendance :
//   node scripts/trajets-bras.mjs            → écrit src/models/cubex5200-2500/boyaux-bras-trajets.js
// Pour chaque boyau : plus court chemin dans une grille de distances aux pièces (pas de 1 cm), puis détente du tracé
// (raideur du caoutchouc, poids, répulsion des pièces et des boyaux déjà posés). Deux poses : modèle de type (mât
// debout, support centré) et unité 2500 (mât basculé, support poussé de 0,2 m).
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../src/viewer/assembly.js';
import { TRAJETS_BRAS } from '../src/models/cubex5200-2500/boyaux-bras-trajets.js';
import { orificesBras } from '../src/models/cubex5200-2500/boyaux-bras.js';

const H = 0.01, LO = [0.5, 0.5, -0.95], N = [150, 175, 175];
const id = (i, j, k) => i + N[0] * (j + N[1] * k);

/** Distance (m) de chaque case à la surface la plus proche. */
async function distances(eq) {
  const { default: B } = await import(`../src/models/${eq}/index.js`);
  const { root } = buildProcedural(B, 'F04');
  root.updateMatrixWorld(true);
  const D = new Float32Array(N[0] * N[1] * N[2]).fill(1e6);
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3();
  const boite = new THREE.Box3(new THREE.Vector3(...LO), new THREE.Vector3(...LO.map((v, i) => v + N[i] * H))), tb = new THREE.Box3();
  for (const piece of root.children) {
    if (['9', '14', '15'].includes(piece.userData.partRef)) continue;
    piece.traverse((o) => {
      if (!o.isMesh || !o.visible) return;
      const g = o.geometry, p = g.attributes.position, ix = g.index, n = (ix ? ix.count : p.count) / 3;
      const poses = o.isInstancedMesh ? Array.from({ length: o.count }, (_, i) => { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); return m.premultiply(o.matrixWorld); }) : [o.matrixWorld];
      for (const M of poses) {
        for (let t = 0; t < n; t++) {
          [a, b, c].forEach((v, k) => v.fromBufferAttribute(p, ix ? ix.getX(t * 3 + k) : t * 3 + k).applyMatrix4(M));
          if (!boite.intersectsBox(tb.setFromPoints([a, b, c]))) continue;
          const m = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), a.distanceTo(c)) / (H * 0.7)));
          for (let u = 0; u <= m; u++) {
            for (let v = 0; v <= m - u; v++) {
              q.copy(a).multiplyScalar(1 - (u + v) / m).addScaledVector(b, u / m).addScaledVector(c, v / m);
              const e = [q.x, q.y, q.z].map((w, k) => Math.floor((w - LO[k]) / H));
              if (e.every((w, k) => w >= 0 && w < N[k])) D[id(...e)] = 0;
            }
          }
        }
      }
    });
  }
  // Transformée de distance euclidienne exacte (Felzenszwalb), axe par axe.
  const pas = [1, N[0], N[0] * N[1]];
  for (let ax = 0; ax < 3; ax++) {
    const n = N[ax], s = pas[ax], [o1, o2] = [0, 1, 2].filter((x) => x !== ax);
    const f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
    for (let i = 0; i < N[o1]; i++) {
      for (let j = 0; j < N[o2]; j++) {
        const o = i * pas[o1] + j * pas[o2];
        for (let k = 0; k < n; k++) f[k] = D[o + k * s];
        let k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20;
        for (let w = 1; w < n; w++) {
          let x;
          while ((x = (f[w] + w * w - f[v[k]] - v[k] * v[k]) / (2 * w - 2 * v[k])) <= z[k]) k--;
          v[++k] = w; z[k] = x; z[k + 1] = 1e20;
        }
        k = 0;
        for (let w = 0; w < n; w++) { while (z[k + 1] < w) k++; D[o + w * s] = (w - v[k]) ** 2 + f[v[k]]; }
      }
    }
  }
  for (let i = 0; i < D.length; i++) D[i] = Math.sqrt(D[i]) * H;
  return D;
}

const lire = (D, p) => { // interpolation trilinéaire
  const g = p.map((w, k) => Math.min(N[k] - 1.001, Math.max(0, (w - LO[k]) / H - 0.5))), e = g.map(Math.floor), f = g.map((w, k) => w - e[k]);
  let s = 0;
  for (let c = 0; c < 8; c++) { const d = [c & 1, (c >> 1) & 1, c >> 2]; s += D[id(e[0] + d[0], e[1] + d[1], e[2] + d[2])] * d.reduce((w, x, k) => w * (x ? f[k] : 1 - f[k]), 1); }
  return s;
};

/** Plus court chemin (Dijkstra, 26 voisins) entre deux points, à l'écart des pièces. */
function chemin(D, A, B, r) {
  const c = (p) => p.map((w, k) => Math.floor((w - LO[k]) / H)), d = c(A), f = c(B);
  const cout = new Float64Array(D.length).fill(Infinity), par = new Int32Array(D.length).fill(-1);
  const tas = [[0, id(...d)]], reste = (i, j, k) => Math.hypot(i - f[0], j - f[1], k - f[2]);
  const monte = (e) => { let i = tas.push(e) - 1; while (i) { const q = (i - 1) >> 1; if (tas[q][0] <= e[0]) break; tas[i] = tas[q]; i = q; } tas[i] = e; };
  const tire = () => { const t = tas[0], e = tas.pop(); if (tas.length) { let i = 0; for (;;) { let q = 2 * i + 1; if (q >= tas.length) break; if (q + 1 < tas.length && tas[q + 1][0] < tas[q][0]) q++; if (tas[q][0] >= e[0]) break; tas[i] = tas[q]; i = q; } tas[i] = e; } return t; };
  const vu = new Uint8Array(D.length); cout[id(...d)] = 0; const but = id(...f);
  const loin = (i, j, k, e) => Math.hypot(i - e[0], j - e[1], k - e[2]) < 5;
  while (tas.length) {
    const [, n] = tire();
    if (n === but) break;
    const i = n % N[0], j = Math.floor(n / N[0]) % N[1], k = Math.floor(n / (N[0] * N[1]));
    if (vu[n]) continue;
    vu[n] = 1;
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) {
      const a = i + x, b = j + y, e = k + z;
      if ((!x && !y && !z) || a < 0 || b < 0 || e < 0 || a >= N[0] || b >= N[1] || e >= N[2]) continue;
      const m = id(a, b, e), L = Math.hypot(x, y, z), dd = D[m];
      if (dd < r + 0.004 && !loin(a, b, e, d) && !loin(a, b, e, f)) continue;
      const w = cout[n] + L * (1 + 6 * Math.max(0, 1 - dd / (r + 0.035)));
      if (w < cout[m]) { cout[m] = w; par[m] = n; monte([w + reste(a, b, e), m]); }
    }
  }
  if (par[but] < 0) return null;
  const P = []; for (let n = but; n >= 0; n = par[n]) P.unshift([n % N[0], Math.floor(n / N[0]) % N[1], Math.floor(n / (N[0] * N[1]))].map((w, k) => LO[k] + (w + 0.5) * H));
  return P;
}

const long = (P) => P.slice(1).reduce((s, p, i) => s + Math.hypot(...p.map((w, k) => w - P[i][k])), 0);
function repartir(P, n) {
  const L = long(P), out = [P[0]]; let i = 1, s = 0, q = P[0];
  for (let m = 1; m < n; m++) {
    let but = (L * m) / n - s;
    for (;;) { const d = Math.hypot(...P[i].map((w, k) => w - q[k])); if (d >= but || i === P.length - 1) { q = q.map((w, k) => w + ((P[i][k] - w) * but) / (d || 1)); s += but; break; } but -= d; s += d; q = P[i++]; }
    out.push(q);
  }
  return [...out, P[P.length - 1]];
}
const rayonMin = (P) => { let m = 9; for (let i = 1; i < P.length - 1; i++) { const [a, b, c] = [P[i - 1], P[i], P[i + 1]].map((p) => new THREE.Vector3(...p)); const s = b.clone().sub(a).cross(c.clone().sub(b)).length(); m = Math.min(m, (a.distanceTo(b) * b.distanceTo(c) * a.distanceTo(c)) / Math.max(1e-9, 2 * s)); } return m; };

/** Détente : bouts et sorties droites fixes ; raideur (différence quatrième), poids, répulsion. */
function detendre(D, P, r, voisins, { a, da, b, db }, sortie) {
  const bout = (p, d, s) => p.map((w, k) => w + d[k] * s);
  let Q = P;
  // Du grossier au fin : la forme d'ensemble se détend vite avec peu de points, puis le détail.
  for (let tour = 0; tour < 24; tour++) {
    const h = [0.034, 0.026, 0.018][tour >> 3], nf = 2;
    const A = Array.from({ length: nf }, (_, i) => bout(a, da, sortie + i * h)), B = Array.from({ length: nf }, (_, i) => bout(b, db, sortie + i * h)).reverse();
    const brut = [A[0], ...(tour ? Q.slice(1, -1) : Q), B[nf - 1]];
    Q = repartir(brut, Math.max(7, Math.round(long(brut) / h)));
    const n = Q.length;
    for (let it = 0; it < 120; it++) {
      A.forEach((p, i) => { Q[i] = p; }); B.forEach((p, i) => { Q[n - nf + i] = p; });
      const V = Q.map((p, i) => {
        if (i < nf || i >= n - nf) return p;
        const at = (j) => Q[Math.min(n - 1, Math.max(0, j))];
        // Tension (le boyau ne s'allonge pas sans raison) seulement là où la courbure est déjà douce (rayon > 9 cm).
        const plie = Math.hypot(...p.map((w, k) => at(i - 1)[k] - 2 * w + at(i + 1)[k])) / (h * h);
        const T = plie < 11 ? 0.02 : 0;
        const v = p.map((w, k) => -0.1 * (at(i - 2)[k] - 4 * at(i - 1)[k] + 6 * w - 4 * at(i + 1)[k] + at(i + 2)[k]) + T * (at(i - 1)[k] - 2 * w + at(i + 1)[k]));
        v[1] -= 0.04 * h * h;
        const q = p.map((w, k) => w + v[k]), d = lire(D, q), m = r + 0.011;
        if (d < m) { const e = 0.006, g = [0, 1, 2].map((k) => { const x = [...q], y = [...q]; x[k] += e; y[k] -= e; return lire(D, x) - lire(D, y); }), l = Math.hypot(...g) || 1; for (let k = 0; k < 3; k++) q[k] += (g[k] / l) * Math.min(0.004, m - d); }
        for (const o of voisins) { const u = q.map((w, k) => w - o[k]), l = Math.hypot(...u); if (l < 2 * r + 0.002 && l > 1e-6) for (let k = 0; k < 3; k++) q[k] += (u[k] / l) * Math.min(0.002, 2 * r + 0.002 - l) * 0.5; }
        return q;
      });
      Q = V;
    }
  }
  return Q;
}

const poses = process.argv.slice(2), sorties = {};
for (const [pose, eq, cote] of [['type', 'cubex-mri-5200', 0], ['unite', 'cubex5200-2500', 0.2]]) {
  if (poses.length && !poses.includes(pose)) { sorties[pose] = TRAJETS_BRAS[pose]; continue; }
  const D = await distances(eq), voisins = [];
  sorties[pose] = orificesBras(cote).map((o) => {
    const { r, k } = o, unit = (d) => { const l = Math.hypot(...d); return d.map((w) => w / l); };
    const da = unit(o.da), db = unit(o.db), s0 = o.ends[0] ? r * (4.5 + k) : r, s1 = o.ends[1] ? r * (4.5 + k) : r;
    const dep = o.a.map((w, i) => w + da[i] * (s0 + 0.05)), fin = o.b.map((w, i) => w + db[i] * (s1 + 0.05));
    const C = chemin(D, dep, fin, r);
    if (!C) { console.log(pose, o.nom, 'SANS CHEMIN'); return null; }
    const Q = detendre(D, C, r, voisins, { a: o.a.map((w, i) => w), da, b: o.b, db }, Math.min(s0, s1));
    voisins.push(...Q);
    const coeur = Q.slice(2, -2);
    console.log(pose, o.nom.padEnd(26), 'L', long(Q).toFixed(2), 'jeu', (Math.min(...coeur.map((p) => lire(D, p))) - r).toFixed(3), 'rayon', rayonMin(Q).toFixed(3));
    const utile = Q.slice(2, -2);
    return repartir(utile, Math.max(3, Math.round(long(utile) / 0.055))).map((p) => p.map((w) => +w.toFixed(4)));
  });
}
const ligne = (l) => `    [${l.map((p) => `[${p.join(', ')}]`).join(', ')}],`;
writeFileSync(new URL('../src/models/cubex5200-2500/boyaux-bras-trajets.js', import.meta.url), `// Généré par scripts/trajets-bras.mjs — ne pas modifier à la main.
// Points de passage des boyaux du bras, dans l'ordre d'orificesBras (boyaux-bras.js), sans interférence avec les pièces.
export const TRAJETS_BRAS = {
${Object.entries(sorties).map(([p, L]) => `  ${p}: [\n${L.map((l) => ligne(l || [])).join('\n')}\n  ],`).join('\n')}
};
`);
