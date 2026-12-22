// Carrousel de tiges de 6 pi, son bras et son banc de soupapes (DU311 à roues, refaits à neuf). Origine de P108 : axe du barillet, dessous de la plaque du bas. Voir RELEVE.md.
import { S } from '../outils.js';
import { P090, P112, P114, P122 } from './axe.js';
import { P136 } from './cadre.js';
import { P088, P116, P126, P128, P130, P132 } from './bras.js';
import { P108 } from './barillet.js';
import { P150 } from './boite.js';
import { banc } from './banc.js';

/** Dans la machine : facettes réduites, le temps du builder. */
const leger = (l, q = 0.3) => Object.fromEntries(Object.entries(l).map(([id, f]) => [id, (api, o = {}) => { if (!o.ensemble) return f(api, o); const p = S.setQuality(q); try { return f(api, o); } finally { S.setQuality(p); } }]));

export const tvk = {};
export const std = { ...leger({ P088, P090, P108, P112, P114, P116, P122, P126, P128, P130, P132, P136, P150 }), ...banc };
