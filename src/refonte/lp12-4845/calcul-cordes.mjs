// Relève les cordes pesantes simulées de toutes les vues et les écrit dans cordes.js (à relancer si un orifice ou un passage bouge) :
//   node src/refonte/lp12-4845/calcul-cordes.mjs
import { writeFileSync } from 'node:fs';
import { buildProcedural } from '../../viewer/assembly.js';
import builders from './index.js';
import { releveCordes } from './raccords.js';
releveCordes.liste = {};
for (const id of Object.keys(builders)) for (const quality of [1, 0.6]) buildProcedural(builders, id, { quality });
const l = Object.entries(releveCordes.liste).sort(([a], [b]) => (a < b ? -1 : 1));
writeFileSync(new URL('./cordes.js', import.meta.url), `// Écrit par calcul-cordes.mjs : axes des boyaux pesants, en dixièmes de millimètre. Ne pas corriger à la main.\nexport const CORDES = {\n${l.map(([k, p]) => `  '${k}': ${JSON.stringify(p)},`).join('\n')}\n};\n`);
console.log(l.length, 'cordes');
