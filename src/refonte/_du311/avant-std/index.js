// Pont avant : appui de mât, réservoir 34 gal, coffrets, collecteurs, filtres (DU311 sur roues refaite à neuf). Voir RELEVE.md.
import { S, mode } from './base.js';
import { P228 } from './appui.js';
import { P326, P328 } from './reservoir.js';
import { P330, P332, P348, P372 } from './pont.js';
import { P350, P364, P366, P368, P380, P392 } from './hydro.js';
import { P356 } from './graisse.js';
export { PLACES } from './places.js';
/** Vue d'ensemble : facettes allégées pour toute la famille (rétablies après). */
const allege = (f) => (api, opts = {}) => { if (!opts.ensemble) return f(api, opts); const q = S.setQuality(0.4), m = mode.leger; mode.leger = true; try { return f(api, opts); } finally { S.setQuality(q); mode.leger = m; } };
export const tvk = {};
export const std = Object.fromEntries(Object.entries({ P228, P326, P328, P330, P332, P348, P350, P356, P364, P366, P368, P372, P380, P392 }).map(([k, f]) => [k, allege(f)]));
