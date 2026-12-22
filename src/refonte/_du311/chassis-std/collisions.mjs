// Contrôle : quelles lignes se touchent ou se traversent (cellules de 1 cm occupées par deux lignes), sur P208, P164 ou P010.
//   node src/refonte/_du311/chassis-std/collisions.mjs [P208|P164|P010] [nombre de lignes]
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311-std/index.js';
import { Grille, surfaces } from '../chassis-tvk/voxels.mjs';
const m = buildProcedural(B, process.argv[2] || 'P208', { ensemble: true, sansBoyaux: true, brut: true }); m.root.updateMatrixWorld(true);
const g = new Grille([-4.5, 5.6, -0.2, 4.0, -1.4, 1.4], 0.01), paires = new Map(), OUVRIR = ['P220', 'P208', 'P164', 'P416', 'P420', 'P430', 'P326', 'P246', 'P278', 'P292'];
const plat = (o, pre = '') => o.userData.parts.flatMap((p) => { const id = p.userData.assemblyId, nom = `${pre}${p.userData.partRef}${id ? `=${id}` : ''}`; return OUVRIR.includes(id) ? plat(p, `${id}/`) : [{ o: p, nom, pere: pre }]; });
const L = plat(m.root), T = new Uint16Array(g.t.length);
L.forEach((l, i) => { const seau = new Set(); surfaces(l.o, 0.009, (x, y, z) => { const k = g.idx(x, y, z); if (k >= 0) seau.add(k); }); for (const k of seau) { const t = T[k]; if (t && t !== i + 1) { if (l.pere && l.pere === L[t - 1].pere) continue; const c = `${L[t - 1].nom} × ${l.nom}`, e = paires.get(c) || { n: 0, s: [0, 0, 0] }, nn = g.n; e.n++; e.s[0] += Math.floor(k / nn[1] / nn[2]); e.s[1] += Math.floor(k / nn[2]) % nn[1]; e.s[2] += k % nn[2]; paires.set(c, e); } else T[k] = i + 1; } });
[...paires].sort((a, b) => b[1].n - a[1].n).slice(0, +process.argv[3] || 50).forEach(([c, e]) => console.log(String(e.n).padStart(5), c, e.s.map((v, i) => (g.b[2 * i] + (v / e.n) * 0.01).toFixed(2)).join(' ')));
