// Nappes du faisceau châssis-mât : boyaux des deux bancs vers les deux plaques de passe-cloisons de P168. Chaque boyau garde son rang
// (hauteur) et sa colonne (écart de l'axe) d'un bout à l'autre : aucun n'en croise un autre. Écrit dans boyaux.data.js ; reprendre.mjs n'y touche plus.
//   node src/refonte/_du311/chassis-std/nappes.mjs
import { writeFileSync } from 'node:fs';
import { tracer, ecarter } from './tracer.js';
import { DATA } from './boyaux.data.js';
import { NAPPES } from './nappes.js';

const f4 = (a) => a.map((w) => Math.round(w * 1e4) / 1e4);
/** Bouts remis sur les prises du modèle ; noms des boyaux suivis si le passe-cloison a changé (liens.js). */
{ const { buildProcedural } = await import('../../../viewer/assembly.js'), { default: MOD } = await import('../../du311-std/index.js'), { toutesPrises } = await import('./montage.js'), { LIENS } = await import('./liens.js');
  const P = toutesPrises(buildProcedural(MOD, 'P010', { ensemble: true, sansBoyaux: true }).root), ids = new Set(LIENS.map((l) => l.id)), neuf = {}, perdus = Object.keys(DATA.boyaux).filter((k) => /P168\.pc/.test(k) && !ids.has(k));
  for (const [id, x] of Object.entries(DATA.boyaux)) { let k = id; if (perdus.includes(id)) { const [a, b] = id.split('>'), l = LIENS.find((o) => (/^P168\.pc/.test(a) ? o.b === b : o.a === a)); if (!l) { console.log('sans suite', id); continue; } k = l.id; }
    const q = k.split('>').map((n) => P[n]); if (/P168\.pc/.test(k)) ['a', 'b'].forEach((c, i) => { if (q[i]) x[c] = f4([...q[i].p.toArray(), ...q[i].d.clone().normalize().toArray()]); }); if (k !== id && !NAPPES.some((o) => o.id === k)) delete x.nappe; neuf[k] = x; }
  DATA.boyaux = neuf; if (perdus.length) console.log(perdus.length, 'boyaux renommés'); }
const L = [];
for (const N of NAPPES) { const x = DATA.boyaux[N.id]; if (!x) { console.log('absent', N.id); continue; } L.push({ x, r: DATA.rayons[x.t], q: tracer(N, x), gaine: N.gaine, serre: !!(N.yz || N.gaine || /rotation_/.test(N.id)) }); }
ecarter(L.filter((h) => h.serre));
for (const { x, q } of L) { x.p = f4(q.flatMap((v) => v.toArray())); x.nappe = 1; }
writeFileSync(new URL('./boyaux.data.js', import.meta.url), `// Écrit par calculer.mjs, repris par reprendre.mjs et nappes.mjs : bouts et points des boyaux, repère de la machine (m).\nexport const DATA = {\nrayons: ${JSON.stringify(DATA.rayons)},\ncircuits: ${JSON.stringify(DATA.circuits)},\nnoeuds: ${JSON.stringify(DATA.noeuds)},\ntes: ${JSON.stringify(DATA.tes)},\nboyaux: {\n${Object.entries(DATA.boyaux).map(([k, x]) => `${JSON.stringify(k)}: ${JSON.stringify(x)}`).join(',\n')}\n} };\n`);
console.log(L.length, 'boyaux en nappe');
