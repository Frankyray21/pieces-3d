// Groupe surpresseur de la TVK : compresseur, admission d'air de mine, filtres, moteur 75 HP (DU311 refaites à neuf).
// Origines, prises et cotes : RELEVE.md. Builders de la version à chenilles (tvk) et de la version à roues (std).
import * as S from '../../../viewer/shapes.js';
import { ETAT } from './fer.js';
import { P278, P390, P418 } from './entrainement.js';
import { P280, P432, P460 } from './compresseur.js';
import { P314, P308, P310, P312 } from './admission.js';
import { P482, P486, P462 } from './roues.js';
import { P274 } from './ensemble.js';

/** Vue de la machine entière : mêmes formes, moins de facettes ; la qualité d'avant est rétablie. */
const leger = (b) => (api, o = {}) => {
  if (!o.ensemble) return b(api, o);
  const q = S.setQuality(0.4), e = ETAT.leger; ETAT.leger = true;
  try { return b(api, o); } finally { S.setQuality(q); ETAT.leger = e; }
};
const tous = (l) => Object.fromEntries(Object.entries(l).map(([k, b]) => [k, leger(b)]));
export const tvk = tous({ P274, P278, P280, P308, P310, P312, P314, P390 });
export const std = tous({ P418, P432, P460, P462, P482, P486 });
