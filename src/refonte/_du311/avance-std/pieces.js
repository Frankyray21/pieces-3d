// Pièce de P028 sans feuille à elle : arrêt d'émerillon (repère 20), relevé sur P028 (tôle pliée vissée au bras de la boucle, fourche sur le carré de l'émerillon).
import { G, P, fondre, tz, pliage, bloc, soud } from '../outils.js';
import { boulon, ecrou } from '../mat-tvk/commun.js';
import { YT } from './montage.js';

const R = 'rougeMRI';
export function arretEmerillon(e) {
  const yh = YT + 0.36, x0 = -0.205, t = 0.0095, y0 = yh - 0.085, o = [];
  o.push(P(tz(pliage([[x0 + t / 2, y0], [x0 + t / 2, yh], [-0.1, yh]], t, 0.012), 0.15, R), [0, 0, 0.0]));
  for (const s of [-1, 1]) o.push(bloc(-0.104, 0.034, yh - t / 2, yh + t / 2, ...[s * 0.0465, s * 0.07].sort((a, b) => a - b), R, e ? 0 : 0.002));
  o.push(bloc(-0.104, -0.045, yh - t / 2, yh + t / 2, -0.07, 0.07, R, 0));
  for (const z of [-0.05, 0.05]) o.push(boulon([x0 + t, y0 + 0.028, z], [-1, 0, 0], 0.0127, 0.03, { e, rond: 0.0025 }).vis);
  return fondre(o);
}
void G; void soud; void ecrou;
