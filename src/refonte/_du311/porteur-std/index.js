// Porteur sur roues, essieux, articulation, réservoir de carburant (DU311 refaites à neuf). Voir RELEVE.md.
import { S } from './base.js';
import { P306, P308, P310 } from './ligne.js';
import { P312, P314, P216 } from './tuyaux.js';
import { P224, P226 } from './reservoir.js';
import { P292 } from './p292.js';
import { P220, P214 } from './p220.js';
/** Vue d'ensemble : facettes allégées pour toute la famille (rétablies après). */
const allege = (f) => (api, opts = {}) => { if (!opts.ensemble) return f(api, opts); const q = S.setQuality(0.48); try { return f(api, opts); } finally { S.setQuality(q); } };
export const tvk = {};
export const std = Object.fromEntries(Object.entries({ P214, P216, P220, P224, P226, P292, P306, P308, P310, P312, P314 }).map(([k, f]) => [k, allege(f)]));
