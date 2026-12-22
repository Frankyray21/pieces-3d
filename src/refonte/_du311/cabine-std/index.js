// Cabine FOPS, siège, collecteur 10 gal, compartiment de service (DU311 sur roues). Relevé et prises : RELEVE.md.
import { S } from './base.js';
import { P278 } from './cabine.js';
import { P286, P288 } from './toit.js';
import { P290 } from './siege.js';
import { P284 } from './collecteur.js';
import { P234, P238 } from './service.js';
/** Vue d'ensemble : facettes allégées pour toute la famille (rétablies après). */
const allege = (f) => (api, opts = {}) => { if (!opts.ensemble) return f(api, opts); const q = S.setQuality(0.48); try { return f(api, opts); } finally { S.setQuality(q); } };
export const tvk = {};
export const std = Object.fromEntries(Object.entries({ P234, P238, P278, P284, P286, P288, P290 }).map(([k, f]) => [k, allege(f)]));
