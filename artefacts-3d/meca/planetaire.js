// Trains épicycloïdaux : solaire, satellites, couronne, porte-satellites.
import { M, TAU, bague, barre, cercle, couronne, denture, en, engrenage, engrene, engreneInt, exemplaires, groupe, plaque, polaire } from './outils.js';

/** Étage planétaire : solaire menant, couronne fixe, porte-satellites mené. tourner(angle du solaire) rend l'angle du porte-satellites. */
export function planetaire({ zs = 18, zp = 18, mo = 0.006, x = 0, e = 0.03, n = 3, arbre = 0.02, re = null }) {
  const zc = zs + 2 * zp, r = ((zs + zp) * mo) / 2, ext = re ?? (zc * mo) / 2 + 0.025;
  const solaire = engrenage(zs, mo, x, x + e, arbre * 0.4, M.bronze), porte = groupe(), sats = [];
  porte.add(bague(x + e * 1.12, x + e * 1.45, arbre * 0.5, r + zp * mo * 0.32, M.gris));
  for (let k = 0; k < n; k++) {
    const b = (k * TAU) / n, [y, z] = polaire(r, b), s = engrenage(zp, mo, x, x + e, zp * mo * 0.2);
    s.position.set(0, y, z); porte.add(s, en(barre(x - e * 0.15, x + e * 1.5, zp * mo * 0.19, M.chrome), 0, y, z)); sats.push([s, b]);
  }
  const cour = couronne(zc, mo, x, x + e, ext);
  cour.rotation.x = engreneInt(engrene(0, zs, zp, 0), zp, zc, 0);
  return { solaire, porte, couronne: cour, rapport: 1 + zc / zs, tourner(t) {
    const c = (t * zs) / (zs + zc);
    solaire.rotation.x = t; porte.rotation.x = c;
    for (const [s, b] of sats) s.rotation.x = engrene(t - c, zs, zp, b);
    return c;
  } };
}

/** Équation de Willis, (solaire − porte) / (couronne − porte) = −zc / zs : vitesse ou angle du solaire quand on connaît ceux du porte-satellites et de la couronne. */
export const willis = (porte, couronne, zs, zc) => porte + ((porte - couronne) * zc) / zs;
/** Angles d'une suite de trains dont toutes les couronnes sont taillées dans le moyeu et dont le dernier porte-satellites est fixe (réducteur de roue ou de chenille).
 *  trains : [{ zs, zc }, …] du moteur à la sortie. Rend { rapport, solaires: [...], portes: [...] } pour un tour de moyeu : tout est multiplié par l'angle du moyeu. */
export function moyeuTournant(trains) {
  const solaires = [], portes = []; let porte = 0;
  for (let i = trains.length - 1; i >= 0; i--) { portes[i] = porte; porte = solaires[i] = willis(porte, 1, trains[i].zs, trains[i].zc); }
  return { rapport: porte, solaires, portes };
}
/** Satellites d'un train dont chaque organe peut tourner : un seul objet pour les n pignons. tourner(angle du solaire, angle du porte-satellites) les place, dents emboîtées.
 *  calage : angle à donner à la couronne de zs + 2 zp dents quand tous les angles sont à zéro. b0 : direction du premier axe ; ra : alésage. */
export function satellites({ zs, zp, mo, n, x0, x1, ra, b0 = 0, m = M.acier, flancs = 3 }) {
  const r = ((zs + zp) * mo) / 2, o = exemplaires(plaque(denture(zp, mo, { flancs }), x0, x1, m, [cercle(ra, 24)]).geometry, m, n);
  o.r = r; o.calage = engreneInt(engrene(0, zs, zp, b0), zp, zs + 2 * zp, b0);
  o.axes = Array.from({ length: n }, (_, i) => b0 + (i * TAU) / n);
  o.tourner = (s, p) => { for (let i = 0; i < n; i++) { const b = o.axes[i], [y, z] = polaire(r, b + p); o.placer(i, 0, y, z, p + engrene(s - p, zs, zp, b)); } o.fini(); };
  o.tourner(0, 0); return o;
}
