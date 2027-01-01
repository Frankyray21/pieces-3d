// Étage planétaire : solaire, satellites, couronne, porte-satellites.
import { M, TAU, bague, barre, couronne, en, engrenage, engrene, engreneInt, groupe, polaire } from './outils.js';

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
