// Refait boyaux.data.js : prises de toutes les feuilles posées dans l'avance et trajets des boyaux (cordes pesantes).
//   node src/refonte/_du311/avance-tvk/calculer.mjs [P058 …]     (sans nom : toutes les trousses, une minute environ)
import { writeFileSync } from 'node:fs';
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311/index.js';
import { prisesMat } from './montage.js';
import { DATA } from './boyaux.data.js';
import { coudeAir } from './pieces.js';
import * as R from './reseau.js';

const f = (v) => Math.round(v * 1e4) / 1e4, f6 = (v) => Math.round(v * 1e6) / 1e6, out = {}, choix = process.argv.slice(2);
buildProcedural({ ...B, X: (api) => { const P = prisesMat(api); for (const [n, o] of Object.entries(P)) for (const [k, q] of Object.entries(o)) out[`${n}.${k}`] = q; out.coude43 = coudeAir(P.P138.AIR, [0, 0, 1], true).q; return {}; } }, 'X');
const prises = Object.fromEntries(Object.entries(out).map(([k, q]) => [k, [...q.p.toArray(), ...q.d.toArray()].map(f6)]));
Object.keys(R.PRISES).forEach((k) => delete R.PRISES[k]); Object.assign(R.PRISES, out);
const points = { ...DATA.points }, ids = new Set(R.LIENS.map((l) => l.id)), t0 = Date.now();
for (const k of Object.keys(points)) if (!ids.has(k)) delete points[k];
for (const l of R.LIENS) {
  if (choix.length && !choix.includes(l.kit)) continue;
  const b = R.boyau(l, R.toutes(), { calculer: true }); points[l.id] = b.pts.flatMap((p) => p.toArray().map(f));
  const e = b.L / b.vise; if (e > 1.15 || e < 0.85) console.log(`${l.id} ${l.a} → ${l.b} : ${b.L.toFixed(2)} m, manuel ${b.vise.toFixed(2)}`);
}
writeFileSync(new URL('./boyaux.data.js', import.meta.url), `// Écrit par calculer.mjs : prises (p, d) et points des boyaux, repère du mât (m).\nexport const DATA = ${JSON.stringify({ prises, points }).replace(/"(P\d+\.\d+[^"]*)":/g, '\n"$1":')};\n`);
console.log(`${Object.keys(points).length} boyaux, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
