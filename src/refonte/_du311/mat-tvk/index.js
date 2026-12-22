// Mât V30 de 10 pi, vérin d'avance, stingers, boucle de boyaux (DU311 refaites à neuf). Relevé, origines et prises : RELEVE.md.
import { S } from '../outils.js';
import { P130, P132, barre } from './mat.js';
import { P040, P042, P046, P048, P148, P150, P152, P154, P156, P164, support, rapides } from './petits.js';

/** Dans l'avance complète : facettes réduites le temps du builder. */
const leger = (l, q = 0.55) => Object.fromEntries(Object.entries(l).map(([id, f]) => [id, (api, o = {}) => { if (!o.ensemble) return f(api, o); const p = S.setQuality(q); try { return f(api, o); } finally { S.setQuality(p); } }]));

export const tvk = leger({
  P040, P042, P046, P048, P118: support('P118'), P120: support('P120'), P122: support('P122'), P124: barre(), P130, P132, P136: barre(),
  P148, P150, P152, P154, P156, P160: rapides(1, ['1', '2', '3', '4']), P162: rapides(1.16, ['2', '1', '3', '4']), P164,
});
export const std = { P096: rapides(1, ['1', '2', '3', '4']), P390: rapides(1.16, ['2', '1', '3', '4']) };
