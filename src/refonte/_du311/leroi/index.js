// Surpresseur Le Roi, de l'ensemble au vilebrequin (DU311 refaites à neuf). Même compresseur aux deux manuels : une seule fabrique,
// deux jeux d'identifiants (listes comparées ligne à ligne : identiques). Relevé, origines et prises : RELEVE.md.
import { P282, P288, P410 } from './ensemble.js';
import { P286 } from './remplissage.js';
import { P290 } from './culasse.js';
import { P294, P302 } from './pompe.js';
import { P296 } from './carter.js';
import { P298, P304 } from './embiellage.js';
import { P300 } from './cylindre.js';
import { P306 } from './filtre.js';

const STD = { P282: 'P434', P286: 'P438', P288: 'P440', P290: 'P442', P294: 'P446', P296: 'P448', P298: 'P450', P300: 'P452', P302: 'P454', P304: 'P456', P306: 'P458' };
const famille = (id) => ({ P282: P282(id), P286, P288: P288(id), P290, P294, P296, P298, P300, P302, P304, P306 });
export const tvk = { ...famille((k) => k), P410 };
export const std = Object.fromEntries(Object.entries(famille((k) => STD[k])).map(([k, b]) => [STD[k], b]));
