// Recalcule traces.js après un changement de bout, d'angle ou de chemin d'un boyau (outil, non embarqué dans le site) :
//   node src/refonte/stm-1500/refaire-traces.mjs P068                    (5 s ; garde les autres tracés)
//   node src/refonte/stm-1500/refaire-traces.mjs P002                    (environ une minute ; sans argument : toutes les vues)
//   node src/refonte/stm-1500/refaire-traces.mjs --eq stm1500-2873       (machine réelle : src/refonte/stm1500-2873/traces.js)
//   … --cles 'TETE|AVANCE'                                            (seulement les tracés dont la clé répond à l'expression)
// Machine réelle : seuls les boyaux dont les réglages ont changé depuis le dernier passage sont recalculés ; --tout : tous.
import { writeFileSync, readFileSync, existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { serre } from './pose-boyau.js';
import { buildProcedural } from '../../viewer/assembly.js';
const args = process.argv.slice(2), i0 = args.indexOf('--eq'), eq = i0 >= 0 ? args.splice(i0, 2)[1] : 'stm-1500', i1 = args.indexOf('--tout'), force = i1 >= 0 && !!args.splice(i1, 1);
const i2 = args.indexOf('--cles'), cles = i2 >= 0 ? new RegExp(args.splice(i2, 2)[1]) : null;
const type = eq === 'stm-1500', f = new URL(`../${eq}/traces.js`, import.meta.url), M = globalThis.__traces = new Map(), vus = new Set();
const journal = `${tmpdir()}/traces-${eq}.json`, sig = !force && existsSync(journal) ? JSON.parse(readFileSync(journal, 'utf8')) : {};
M.bilan = (cle, p, r) => { const [e, q] = serre(p, r); console.log(`  ${cle} : ${p.length} points, rayon mini ${e.toFixed(1)} r vers ${q?.toArray().map((x) => x.toFixed(2))}`); };
if (type) M.garde = (cle) => (cles ? !cles.test(cle) : !vues.includes(cle.slice(0, 4)));
else M.garde = (cle, o) => {
  if (!cle.startsWith(eq)) return true;
  vus.add(cle);
  if (cles) return !cles.test(cle);
  const s = JSON.stringify(o, (k, v) => (typeof v === 'number' ? +v.toFixed(5) : v)), meme = sig[cle] === s; sig[cle] = s; return meme;
};
const vues = args[0]?.split(',') || (type ? ['P010', 'P002'] : ['P002']);
const B = (await import(`../${eq}/index.js`)).default; if (B.preload) await B.preload();
for (const v of vues) { const t = performance.now(); buildProcedural(B, v); console.log(v, (performance.now() - t) | 0, 'ms', M.size, 'tracés calculés'); }
const ancien = (await import(f)).default, vieux = ancien;
const tout = { ...vieux, ...Object.fromEntries(M) };
if (!type) for (const c of Object.keys(tout)) if (!c.startsWith(eq) || (!vus.has(c) && !M.has(c))) delete tout[c];
writeFileSync(f, `// Tracés des boyaux, calculés par ${type ? '' : '../stm-1500/'}pose-boyau.js : points [x, y, z] à la suite, en dixièmes de millimètre.\nexport default {\n${Object.entries(tout).map(([k, v]) => `  '${k}': [${v.join(',')}],`).join('\n')}\n};\n`);
if (!type && !cles) writeFileSync(journal, JSON.stringify(sig));
console.log(Object.keys(tout).length, 'tracés');
