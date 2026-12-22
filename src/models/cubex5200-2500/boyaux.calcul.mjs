// Tracé des boyaux de l'unité 2500 (boyaux-liste.js) par le moteur de corde.mjs.
//   node src/models/cubex5200-2500/boyaux.calcul.mjs [expression des noms à refaire]
// Écrit boyaux-cordes.js, lu au chargement (aucun calcul sur le site). À relancer si une prise ou la pose change.
import { existsSync, writeFileSync } from 'node:fs';
import { buildProcedural } from '../../viewer/assembly.js';
import { bout } from './boyaux-pose.js';
import { nuage, poserTout, module } from './corde.mjs';

const SORTIE = new URL('./boyaux-cordes.js', import.meta.url), motif = process.argv[2] ? new RegExp(process.argv[2]) : /./;
if (!existsSync(SORTIE)) writeFileSync(SORTIE, 'export const CORDES = {};\n');
const { CORDES: anciens } = await import('./boyaux-cordes.js');
const { LISTE, PONT } = await import('./boyaux-liste.js');
const { default: M } = await import('./index.js');

nuage(() => buildProcedural(M, 'F04', { sansBoyaux: true }).root);
/** Plancher F09 (tôle mince, y 0,95 à 0,975) : un boyau couché dessus n'y rentre pas, un boyau qui passe dessous non plus. */
const appui = (q, r, h) => {
  if (q.x < -1.45 || q.x > 0.942 || Math.abs(q.z) > 0.752 || q.y < 0.9 || q.y > PONT + r) return;
  if (h.a.p.y < PONT) q.y = Math.min(q.y, 0.946 - r); else if (q.y > 0.962) q.y = PONT + r;
};
writeFileSync(SORTIE, module(poserTout(LISTE, { anciens, refaire: (n) => motif.test(n), bout, appui }), 'F04'));
