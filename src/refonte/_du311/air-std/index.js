// Pont arrière : installation du surpresseur, refroidisseur final, commandes d'air (DU311 refaites à neuf). Version à roues seulement.
// Origines, prises et cotes : RELEVE.md.
import * as S from '../../../viewer/shapes.js';
import { ETAT } from '../air-tvk/fer.js';
import { P466, P468 } from './refroid.js';
import { P476 } from './collecteur.js';
import { P470, P472, P478, P480 } from './commandes.js';
import { P430, P420, P416 } from './pont.js';
/** Vue de la machine entière : mêmes formes, moins de facettes ; la qualité d'avant est rétablie. */
const leger = (b) => (api, o = {}) => {
  if (!o.ensemble) return b(api, o);
  const q = S.setQuality(0.3), e = ETAT.leger; ETAT.leger = true;
  try { return b(api, o); } finally { S.setQuality(q); ETAT.leger = e; }
};
export const tvk = {};
export const std = Object.fromEntries(Object.entries({ P416, P420, P430, P466, P468, P470, P472, P476, P478, P480 }).map(([k, b]) => [k, leger(b)]));
