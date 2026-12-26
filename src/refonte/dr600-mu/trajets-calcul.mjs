// Calcul hors ligne des trajets de boyaux de la vue d'ensemble : corde pesante de _commun/raccords.js.
//   node src/refonte/dr600-mu/trajets-calcul.mjs [motif]
import { writeFileSync } from 'node:fs';
import { corde } from '../_commun/raccords.js';
import { BOYAUX, BOITES, bouts } from './boyaux.js';
import { TRAJETS } from './trajets.js';

// Boyaux couchés sous le capot : la table seule.
const SOUS = [[1.13, 2.29, 0.9, 1.044, -0.48, 0.48], [1.58, 1.89, 1.04, 1.085, 0.11, 0.33], [1.7, 1.725, 1.04, 1.072, -0.12, 0], [1.68, 1.76, 1.04, 1.076, -0.2, -0.09]];
const motif = new RegExp(process.argv[2] || '.'), out = {};
for (const b of BOYAUX) {
  if (!motif.test(b.id) && TRAJETS[b.id]) { out[b.id] = TRAJETS[b.id]; continue; }
  const [u, v] = bouts(b), p = corde(u, v, b.r, { mou: 1.03, tours: 420, raide: 0.3, courbe: 13, boites: b.o.sous ? SOUS : BOITES, ...b.o });
  out[b.id] = p.map((q) => q.toArray().map((x) => +x.toFixed(4)));
  let l = 0; for (let i = 1; i < p.length; i++) l += p[i].distanceTo(p[i - 1]);
  console.log(b.id, `${l.toFixed(2)} m, bas ${Math.min(...p.map((q) => q.y)).toFixed(3)}`);
}
// Contact entre boyaux : on écarte ceux qui se rentrent dedans, l'écart se répand le long du boyau (bouts et colliers tenus).
const L = BOYAUX.map((b) => ({ b, p: out[b.id].map((q) => [...q]), d: out[b.id].map(() => [0, 0, 0]), n: out[b.id].length, bt: b.o.sous ? SOUS : BOITES, tenu: out[b.id].map((q, i, t) => i < 3 || i > t.length - 4 || (b.o.colliers || []).some((c) => Math.hypot(c[0] - q[0], c[1] - q[1], c[2] - q[2]) < 0.04)) }));
const sort = (q, r, bt) => { for (const [x0, x1, y0, y1, z0, z1] of bt) { const B = [x0 - r, x1 + r, y0 - r, y1 + r, z0 - r, z1 + r]; let m = 1e9, k = -1; for (let a = 0; a < 6; a++) { const e = a % 2 ? B[a] - q[a >> 1] : q[a >> 1] - B[a]; if (e <= 0) { k = -1; m = -1; break; } if (e < m) { m = e; k = a; } } if (k >= 0) q[k >> 1] = B[k]; } };
const pos = (h, i) => h.p[i].map((x, k) => x + h.d[i][k]);
for (let t = 0; t < 400; t++) {
  let pire = 0;
  for (const h of L) h.f = h.p.map((_, i) => pos(h, i));
  for (let a = 0; a < L.length; a++) for (let c = a + 1; c < L.length; c++) {
    const A = L[a], C = L[c], R = A.b.r + C.b.r + 0.0015;
    for (let i = 1; i < A.n - 1; i++) for (let j = 1; j < C.n - 1; j++) {
      const u = A.f[i], v = C.f[j]; if (Math.abs(u[0] - v[0]) > 0.05 || Math.abs(u[1] - v[1]) > 0.05 || Math.abs(u[2] - v[2]) > 0.05) continue;
      // au plus près sur les deux chaînons qui suivent
      let m = 1, w = null; for (const s1 of [0, 0.25, 0.5, 0.75]) for (const s2 of [0, 0.25, 0.5, 0.75]) { const e = [0, 1, 2].map((k) => u[k] + (A.f[i + 1][k] - u[k]) * s1 - v[k] - (C.f[j + 1][k] - v[k]) * s2), l = Math.hypot(...e); if (l < m) { m = l; w = e; } }
      if (m >= R) continue; pire = Math.max(pire, R - m);
      if (m < 1e-4) w = [0, 1, 0], m = 1;
      const g = ((R - m) / m) * 0.35;
      for (const [H, q, sg] of [[A, i, 1], [A, i + 1, 1], [C, j, -1], [C, j + 1, -1]]) if (!H.tenu[q]) for (let k = 0; k < 3; k++) H.d[q][k] += sg * g * w[k] * 0.5;
    }
  }
  for (const h of L) { const e = h.d.map((q) => [...q]); for (let i = 1; i < h.n - 1; i++) if (!h.tenu[i]) for (let k = 0; k < 3; k++) h.d[i][k] = e[i][k] * 0.5 + (e[i - 1][k] + e[i + 1][k]) * 0.25; else h.d[i] = [0, 0, 0]; for (let i = 3; i < h.n - 3; i++) if (!h.tenu[i]) { const q = pos(h, i); sort(q, h.b.r, h.bt); h.d[i] = q.map((x, k) => x - h.p[i][k]); } }
  if (pire < 0.0008 || t === 399) { console.log(`contacts : ${t} tours, reste ${(pire * 1000).toFixed(1)} mm`); break; }
}
for (const h of L) out[h.b.id] = h.p.map((_, i) => pos(h, i).map((x) => +x.toFixed(4)));
const s = Object.entries(out).map(([k, p]) => `  '${k}': ${JSON.stringify(p)},`).join('\n');
writeFileSync(new URL('./trajets.js', import.meta.url), `// Trajets des boyaux, calculés par trajets-calcul.mjs (ne pas modifier à la main).\nexport const TRAJETS = {\n${s}\n};\n`);
