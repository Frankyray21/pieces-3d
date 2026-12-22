// Tracé des 38 boyaux ajoutés au modèle CAO (boyaux-liste.js) par le moteur de corde de l'unité 2500 (corde.mjs).
//   node src/models/cubex-5200-cao/boyaux.calcul.mjs [expression des noms à refaire]
// Écrit boyaux-cordes.js, lu au chargement. Obstacles : toute la géométrie CAO (P01 sans la page P10).
import { existsSync, writeFileSync } from 'node:fs';
import { buildProcedural } from '../../viewer/assembly.js';
import { nuage, poserTout, module } from '../cubex5200-2500/corde.mjs';

const SORTIE = new URL('./boyaux-cordes.js', import.meta.url), motif = process.argv[2] ? new RegExp(process.argv[2]) : /./;
if (!existsSync(SORTIE)) writeFileSync(SORTIE, 'export const CORDES = {};\n');
const { CORDES: anciens } = await import('./boyaux-cordes.js');
const { LISTE, bout } = await import('./boyaux-liste.js');
const { default: M } = await import('./index.js');
await M.preload();

nuage(() => {
  const { root } = buildProcedural(M, 'P01');
  root.traverse((o) => { if (o.userData?.partRef === '9' && o.parent === root) o.visible = false; });
  return root;
});
writeFileSync(SORTIE, module(poserTout(LISTE, { anciens, refaire: (n) => motif.test(n), bout }), 'P01'));
