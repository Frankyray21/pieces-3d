// Porteur sur chenilles, chenilles, réservoir hydraulique, collecteurs (DU311 refaites à neuf). Voir RELEVE.md.
import { S } from './base.js';
import { P338 } from './moteur.js';
import { P336, P344 } from './chenille.js';
import { P346, P376, P350, P352, P354, P356 } from './hydraulique.js';
import { P342, P348, P360, P368, P370, P388 } from './graisse.js';
import { P378, P380 } from './reservoir.js';

import { P328 } from './chassis.js';

/** Vue d'ensemble : facettes allégées pour toute la famille (rétablies après). */
const allege = (f) => (api, opts = {}) => { if (!opts.ensemble) return f(api, opts); const q = S.setQuality(0.48); try { return f(api, opts); } finally { S.setQuality(q); } };
const tous = (o) => Object.fromEntries(Object.entries(o).map(([k, f]) => [k, allege(f)]));

export const tvk = tous({ P328, P336, P338, P342, P344, P346, P348, P350, P352, P354, P356, P360, P368, P370, P376, P378, P380, P388 });
// Pièces communes de la version à roues, sous leur numéro de feuille.
export const std = tous({ P218: P342, P232: P356, P264: P352, P358: P370, P370: P352, P378: P388 });
