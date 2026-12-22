// Mât V30 de 10 pi, vérin d'avance, stingers, boucle de boyaux (DU311 refaites à neuf). Relevé, origines et prises : RELEVE.md.
import { P130, P132, barre } from './mat.js';
import { P040, P042, P046, P048, P148, P150, P152, P154, P156, P164, support, rapides } from './petits.js';

export const tvk = {
  P040, P042, P046, P048, P118: support('P118'), P120: support('P120'), P122: support('P122'), P124: barre(), P130, P132, P136: barre(),
  P148, P150, P152, P154, P156, P160: rapides(1, ['1', '2', '3', '4']), P162: rapides(1.16, ['2', '1', '3', '4']), P164,
};
export const std = { P096: rapides(1, ['1', '2', '3', '4']), P390: rapides(1.16, ['2', '1', '3', '4']) };
