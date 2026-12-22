// Bras à tiges V30 (SAPA) et ses pinces (DU311 refaites à neuf). Builders de la version à chenilles (tvk) et de la version à roues (std). Voir RELEVE.md.
import { S } from '../outils.js';
import { P070 } from './bras.js';
import { P074, P082 } from './pince.js';
import { P078 } from './verin.js';
import { P080 } from './actionneur.js';
/** Dans l'avance complète : facettes réduites le temps du builder. */
const leger = (l, q = 0.42) => Object.fromEntries(Object.entries(l).map(([id, f]) => [id, (api, o = {}) => { if (!o.ensemble) return f(api, o); const p = S.setQuality(q); try { return f(api, o); } finally { S.setQuality(p); } }]));

export const tvk = leger({ P070, P074, P078, P080, P082 });
export const std = { P134: P078 };
