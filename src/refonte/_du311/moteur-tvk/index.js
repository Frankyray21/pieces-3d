// Moteur diesel Deutz D914L04 et ses circuits, refroidisseurs (DU311 refaites à neuf). Builders de la version à chenilles (tvk) et de la version à roues (std).
import { P260 } from './moteur.js';
import { P262, P264, P266, P268 } from './circuits.js';
import { P246, P248, P250, P254 } from './caisses.js';
import { P222, P224 } from './refroid.js';
import { P242, P256 } from './habille.js';
// Machine complète (opts.ensemble) : facettes allégées pour toute la famille, budget de FAMILLES.md.
import { setQuality } from '../../../viewer/shapes.js';
import { allege } from './commun.js';
const leger = (f, q = 0.42) => (api, opts = {}) => { if (!opts.ensemble) return f(api, opts); const p = setQuality(q), a = allege(true); try { return f(api, opts); } finally { setQuality(p); allege(a); } };
const toutes = { P222, P224, P242, P246, P248, P250, P254, P256, P260, P262, P264, P266, P268 };
export const tvk = Object.fromEntries(Object.entries(toutes).map(([k, f]) => [k, leger(f)]));
export const std = {};
