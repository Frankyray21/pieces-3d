// Recalcule traces.js après un changement de bout, d'angle ou de chemin d'un boyau (outil, non embarqué dans le site) :
//   node src/refonte/stm-1500/refaire-traces.mjs P068        (5 s ; garde les autres tracés)
//   node src/refonte/stm-1500/refaire-traces.mjs P002        (environ une minute ; sans argument : toutes les vues)
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../viewer/assembly.js';
const f = new URL('./traces.js', import.meta.url), M = globalThis.__traces = new Map();
const B = (await import('./index.js')).default; if (B.preload) await B.preload();
const vues = process.argv[2]?.split(',') || ['P068', 'P078', 'P010', 'P002'];
for (const v of vues) { const t = performance.now(); buildProcedural(B, v); console.log(v, (performance.now() - t) | 0, 'ms', M.size); }
const vieux = process.argv[2] ? (await import(f)).default : {};
const tout = { ...vieux, ...Object.fromEntries(M) };
/** Garde un point sur deux ou trois là où le boyau est presque droit (moins de données). */
const leger = (l) => { const p = []; for (let i = 0; i < l.length; i += 3) p.push(new THREE.Vector3(l[i], l[i + 1], l[i + 2])); const g = [0]; let i = 0;
  while (i < p.length - 1) { let j = i + 1; for (let k = i + 2; k <= Math.min(i + 6, p.length - 1); k++) { const u = p[k].clone().sub(p[i]), L = u.length(); if (L > 2400) break; u.normalize(); let e = 0; for (let m = i + 1; m < k; m++) { const w = p[m].clone().sub(p[i]); e = Math.max(e, w.addScaledVector(u, -w.dot(u)).length()); } if (e > 12) break; j = k; } g.push(j); i = j; }
  for (const k of [1, p.length - 2]) if (!g.includes(k)) g.push(k); return g.sort((a, b) => a - b).flatMap((k) => p[k].toArray()); };
writeFileSync(f, `// Tracés des boyaux, calculés par pose-boyau.js : points [x, y, z] à la suite, en dixièmes de millimètre.\nexport default {\n${Object.entries(tout).map(([k, v]) => `  '${k}': [${(M.has(k) ? leger(v) : v).join(',')}],`).join('\n')}\n};\n`);
console.log(Object.keys(tout).length, 'tracés');
