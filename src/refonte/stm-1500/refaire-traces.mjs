// Recalcule traces.js après un changement de bout, d'angle ou de chemin d'un boyau (outil, non embarqué dans le site) :
//   node src/refonte/stm-1500/refaire-traces.mjs P068                    (5 s ; garde les autres tracés)
//   node src/refonte/stm-1500/refaire-traces.mjs P002                    (environ une minute ; sans argument : toutes les vues)
//   node src/refonte/stm-1500/refaire-traces.mjs --eq stm1500-2873       (machine réelle : src/refonte/stm1500-2873/traces.js)
// Machine réelle : seuls les boyaux dont les réglages ont changé depuis le dernier passage sont recalculés ; --tout : tous.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import * as THREE from 'three';
import { buildProcedural } from '../../viewer/assembly.js';
const args = process.argv.slice(2), i0 = args.indexOf('--eq'), eq = i0 >= 0 ? args.splice(i0, 2)[1] : 'stm-1500', i1 = args.indexOf('--tout'), force = i1 >= 0 && !!args.splice(i1, 1);
const type = eq === 'stm-1500', f = new URL(`../${eq}/traces.js`, import.meta.url), M = globalThis.__traces = new Map(), vus = new Set();
const journal = `${tmpdir()}/traces-${eq}.json`, sig = !force && existsSync(journal) ? JSON.parse(readFileSync(journal, 'utf8')) : {};
if (!type) M.garde = (cle, o) => {
  if (!cle.startsWith(eq)) return true;
  vus.add(cle);
  const s = JSON.stringify(o, (k, v) => (typeof v === 'number' ? +v.toFixed(5) : v)), meme = sig[cle] === s; sig[cle] = s; return meme;
};
const B = (await import(`../${eq}/index.js`)).default; if (B.preload) await B.preload();
const vues = args[0]?.split(',') || (type ? ['P068', 'P078', 'P010', 'P002'] : ['P002']);
for (const v of vues) { const t = performance.now(); buildProcedural(B, v); console.log(v, (performance.now() - t) | 0, 'ms', M.size, 'tracés calculés'); }
const ancien = (await import(f)).default, vieux = args[0] || !type ? ancien : {};
const tout = { ...vieux, ...Object.fromEntries(M) };
if (!type) for (const c of Object.keys(tout)) if (!c.startsWith(eq) || (!vus.has(c) && !M.has(c))) delete tout[c];
/** Garde un point sur deux ou trois là où le boyau est presque droit (moins de données). */
const leger = (l) => { const p = []; for (let i = 0; i < l.length; i += 3) p.push(new THREE.Vector3(l[i], l[i + 1], l[i + 2])); const g = [0]; let i = 0;
  while (i < p.length - 1) { let j = i + 1; for (let k = i + 2; k <= Math.min(i + 6, p.length - 1); k++) { const u = p[k].clone().sub(p[i]), L = u.length(); if (L > 2400) break; u.normalize(); let e = 0; for (let m = i + 1; m < k; m++) { const w = p[m].clone().sub(p[i]); e = Math.max(e, w.addScaledVector(u, -w.dot(u)).length()); } if (e > 12) break; j = k; } g.push(j); i = j; }
  for (const k of [1, p.length - 2]) if (!g.includes(k)) g.push(k); return g.sort((a, b) => a - b).flatMap((k) => p[k].toArray()); };
writeFileSync(f, `// Tracés des boyaux, calculés par ${type ? '' : '../stm-1500/'}pose-boyau.js : points [x, y, z] à la suite, en dixièmes de millimètre.\nexport default {\n${Object.entries(tout).map(([k, v]) => `  '${k}': [${(M.has(k) ? leger(v) : v).join(',')}],`).join('\n')}\n};\n`);
if (!type) writeFileSync(journal, JSON.stringify(sig));
console.log(Object.keys(tout).length, 'tracés');
