// Contrôle : aucun tracé de boyau ne doit être calculé à l'ouverture du site (tous lus dans traces.js). Outil, non embarqué dans le site.
//   node src/refonte/stm-1500/verifie-traces.mjs            sort en échec si un tracé manque ou si un bout a bougé (alors : refaire-traces.mjs)
import { buildProcedural } from '../../viewer/assembly.js';
let ko = 0;
for (const eq of ['stm-1500', 'stm1500-2873', 'stm1500-2877', 'stm1500-2884', 'stm1500-2885']) {
  const B = (await import(`../${eq}/index.js`)).default; if (B.preload) await B.preload();
  for (const vue of eq === 'stm-1500' ? ['P068', 'P078', 'P010', 'P002'] : ['P010', 'P002']) {
    if (!B[vue]) continue;
    const l = globalThis.__couche = [], t = performance.now(); buildProcedural(B, vue);
    ko += l.length; console.log(l.length ? '✕' : '✓', eq, vue, `${(performance.now() - t) | 0} ms`, l.length ? `calculés : ${l.join(', ')}` : '');
  }
}
process.exit(ko ? 1 : 0);
