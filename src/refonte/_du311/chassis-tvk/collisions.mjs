// Contrôle : quelles lignes de P186 (ou P010) se touchent ou se traversent (cellules de 1 cm occupées par deux lignes).
//   node src/refonte/_du311/chassis-tvk/collisions.mjs [P186|P010]
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311/index.js';
import { Grille, surfaces } from './voxels.mjs';
const m = buildProcedural(B, process.argv[2] || 'P186', { ensemble: true, sansBoyaux: true }); m.root.updateMatrixWorld(true);
const g = new Grille([-3.6, 2.8, 0, 3.8, -1.2, 1.2], 0.01), P = [], paires = new Map();
const plat = (o) => o.userData.parts.flatMap((p) => (['P328', 'P186', 'P242', 'P274', 'P378', 'P350'].includes(p.userData.assemblyId) ? plat(p).map((x) => ({ ...x, nom: `${p.userData.assemblyId}/${x.nom}` })) : [{ o: p, nom: `${p.userData.partRef}${p.userData.assemblyId ? `=${p.userData.assemblyId}` : ''}` }]));
const L = plat(m.root); if (L.length > 250) console.log('trop de pièces', L.length);
L.forEach((l, i) => { const seau = new Set(); surfaces(l.o, 0.009, (x, y, z) => { const k = g.idx(x, y, z); if (k >= 0) seau.add(k); }); for (const k of seau) { const t = g.t[k]; if (t && t !== i + 1) { const c = `${L[t - 1].nom} × ${l.nom}`; if (l.nom.split('/')[0] === L[t - 1].nom.split('/')[0] && l.nom.includes('/')) continue; const e = paires.get(c) || { n: 0, s: [0, 0, 0] }, nn = g.n; e.n++; e.s[0] += Math.floor(k / nn[1] / nn[2]); e.s[1] += Math.floor(k / nn[2]) % nn[1]; e.s[2] += k % nn[2]; paires.set(c, e); } else g.t[k] = i + 1; } });
[...paires].sort((a, b) => b[1].n - a[1].n).slice(0, 60).forEach(([c, e]) => console.log(String(e.n).padStart(5), c, e.s.map((v, i) => (g.b[2 * i] + (v / e.n) * 0.01).toFixed(2)).join(' ')));
