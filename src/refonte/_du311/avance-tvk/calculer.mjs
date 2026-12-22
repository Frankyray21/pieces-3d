// Refait boyaux.data.js : prises de toutes les feuilles posées dans l'avance et trajets des boyaux (cordes pesantes).
//   node src/refonte/_du311/avance-tvk/calculer.mjs [longueurs]     (longueurs : liste les écarts avec le manuel)
import { writeFileSync } from 'node:fs';
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311/index.js';
import { prisesMat } from './montage.js';
import { DATA } from './boyaux.data.js';
import { coudeAir } from './pieces.js';
import * as R from './reseau.js';

const f = (v) => Math.round(v * 1e4) / 1e4, f6 = (v) => Math.round(v * 1e6) / 1e6, out = {}, choix = process.argv.slice(2);
buildProcedural({ ...B, X: (api) => { const P = prisesMat(api); for (const [n, o] of Object.entries(P)) for (const [k, q] of Object.entries(o)) out[`${n}.${k}`] = q; out.coude43 = coudeAir(P.P138.AIR, [0, -0.371, 0.9285], true).q; return {}; } }, 'X');
const prises = Object.fromEntries(Object.entries(out).map(([k, q]) => [k, [...q.p.toArray(), ...q.d.toArray()].map(f6)]));
Object.keys(R.PRISES).forEach((k) => delete R.PRISES[k]); Object.assign(R.PRISES, out);
const points = { ...DATA.points }, ids = new Set(R.LIENS.map((l) => l.id)), t0 = Date.now();
for (const k of Object.keys(points)) if (!ids.has(k)) delete points[k];
const lot = R.LIENS.map((l) => R.boyau(l, R.toutes(), { calculer: true }));
const tous = [...lot, ...lot.flatMap((b) => b.embouts)];
for (let it = 0; it < 620; it++) { for (const b of lot) b.pas(it); if (it > 40) for (let k = it > 560 ? 3 : 1; k--;) R.ecarter(tous); }
R.LIENS.forEach((l, i) => {
  points[l.id] = lot[i].p.flatMap((p) => p.toArray().map(f));
  const L = lot[i].p.reduce((s, p, k, t) => (k ? s + p.distanceTo(t[k - 1]) : 0), 0), vise = l.po * 0.0254 - 7 * lot[i].r;
  if (choix.includes('longueurs') && Math.abs(L / vise - 1) > 0.15) console.log(`${l.id} ${l.a} → ${l.b} : ${L.toFixed(2)} m, manuel ${vise.toFixed(2)}`);
});
writeFileSync(new URL('./boyaux.data.js', import.meta.url), `// Écrit par calculer.mjs : prises (p, d) et points des boyaux, repère du mât (m).\nexport const DATA = ${JSON.stringify({ prises, points }).replace(/"(P\d+\.\d+[^"]*)":/g, '\n"$1":')};\n`);
console.log(`${Object.keys(points).length} boyaux, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
