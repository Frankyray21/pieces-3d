// Distributeurs AMP, électrovannes, blocs de déplacement (DU311 refaites à neuf). Builders de la version à chenilles (tvk) et de la version à roues (std).
// Origine, sens et prises de chaque feuille : RELEVE.md. Attention : P362 des deux manuels ne sont pas la même feuille.
import { leger } from './base.js';
import { P190, P192, P194, P196, P216, P262, P396, P400, P404 } from './distributeurs.js';
import { P214, P372, P394, P398, P402 } from './bancs.js';
import { P204, P252, P358, P362std, P362tvk, P364, P374, P386, P408 } from './blocs.js';
import { P226, P228, P230, P260, P352, P360, P464 } from './air.js';
export const tvk = leger({ P190, P192, P194, P196, P204, P214, P216, P226, P228, P230, P252, P358, P362: P362tvk, P364, P372, P374, P386 });
export const std = leger({ P260, P262, P352, P354: P228, P360, P362: P362std, P394, P396, P398, P400, P402, P404, P408, P464 });
