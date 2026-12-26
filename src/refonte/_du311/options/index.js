// Outillage, extinction d'incendie, finition et autocollants des deux DU311 refaites à neuf. Voir RELEVE.md.
import { P012, P014, P020T, P020R, P022R } from './finitions.js';
import { P412, P016, P014 as P014R, P012R } from './incendie.js';
import { P400, P402, P404, P406 } from './outillage.js';
export { PLACES_TVK, PLACES_STD } from './incendie.js';
export { etiquette, CATALOGUE } from './etiquettes.js';
export const tvk = { P012, P014, P020: P020T, P400, P402, P404, P406, P412 };
export const std = { P012: P012R, P014: P014R, P016, P020: P020R, P022: P022R };
