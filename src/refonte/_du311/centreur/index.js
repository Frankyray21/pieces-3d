// Centreurs, déflecteur de roche, plaques à cales, blocs du centreur (DU311 refaites à neuf). Builders de la version à chenilles (tvk) et de la version à roues (std).
// Origine des centreurs et du déflecteur : axe du trou, dessous du corps du centreur (y = 0). Voir RELEVE.md.
import { S } from '../outils.js';
import { enSerie } from './base.js';
import { P094 as verin3, P038, P114 } from './verins.js';
import { P050, P052, P056, P074, P126, P128, P092std, P094std } from './blocs.js';
import { P104, P106, P108, P110, P112, jeuMors, plaqueCales } from './mors.js';
import { P098, P102, P116, P096, P092, P032std, P034std, CALE } from './cadre.js';
import { P036 } from './deflecteur.js';

const p146 = (api, o = {}) => jeuMors(api, o, 0.0645, 0, { mors: '2', joint: '1', membrane: '3' });
const p048 = (api, o = {}) => jeuMors(api, o, 0.0452, 0.0055 - CALE, { mors: '2', joint: '3', membrane: '1' }, { ym: -0.0675 - CALE, k: 0.925 });
/** Pièces communes, d'un manuel à l'autre : même fabrique, identifiants des sous-assemblages traduits. */
const VERS = { P104: 'P036', P106: 'P038', P108: 'P040', P110: 'P042', P112: 'P044' };
const std_ = (f) => (api, o) => f({ ...api, sub: (id, x) => api.sub(VERS[id] || id, x) }, o);

/** Dans la machine complète : facettes réduites, le temps du builder. */
const leger = (l) => Object.fromEntries(Object.entries(l).map(([id, f]) => [id, (api, o = {}) => { if (!o.ensemble) return f(api, o); const q = S.setQuality(0.3), l = enSerie.leger; enSerie.leger = true; try { return f(api, o); } finally { S.setQuality(q); enSerie.leger = l; } }]));

export const tvk = leger({
  P036, P038, P044: (api, o = {}) => plaqueCales(api, o, 0.0953), P050, P052, P056, P092, P094: verin3, P096, P098, P102,
  P104, P106, P108, P110, P112, P114, P116, P126, P128, P146: p146,
});
export const std = leger({
  P032: P032std, P034: P034std, P036: std_(P104), P038: std_(P106), P040: P108, P042: P110, P044: P112,
  P046: (api, o = {}) => plaqueCales(api, o, 0.0762), P048: p048, P074, P092: P092std, P094: P094std, P124: verin3,
});
