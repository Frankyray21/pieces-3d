// L'aide sur le trajet de la foreuse (DU311-T) : où il se tient quand la zone n'est pas libre, et sa traversée devant la
// foreuse au scénario d'arrêt d'urgence. Logique seule : la page (main-t.js) le dessine et le fait marcher, le banc
// (scripts/check-guide-du-t.mjs) la joue sans navigateur.
import { PLACES_ZONE } from '../inspection-zone.js';

// Places et trajets en m, autour du marquage du trou (la foreuse part 12 m avant lui).
/** Place habituelle de l'aide : accroupi près d'un trou foré, derrière l'opérateur, hors du trajet. */
export const REPOS = [5.75, -2.35];
/** Arrêt d'urgence : il quitte sa place, longe la paroi, puis traverse la galerie entre la foreuse et le trou. */
export const TRAVERSEE = [[4.4, -2.3], [-3.4, -2.25], [-3.4, -1.1], [-3.4, 0.15]];
/** Zone à vérifier avant de rouler (inspection-zone.js) : devant, comme sur la DU311 ; derrière, plus près, la DU311-T
 *  étant plus courte. ou : place de l'aide sur le trajet ; chemin : par où il s'écarte. */
export const PLACES_T = {
  't-deplacer': { devant: PLACES_ZONE.deplacer.devant, derriere: { ou: [-21.3, 0.2], chemin: [[-22.9, -1], [-25.5, -1.9]] } },
};
/** Paroi : tant qu'il la longe, il n'est pas encore entré devant la foreuse. */
const LE_LONG = -1.9;

/**
 * Un pas de la traversée. aide : { ou() : { x, z } dans la galerie, marcher(chemin), arreter(), occupe() } ; pose : celle de
 * la foreuse ; cible : marquage. Rend ce qui vient d'arriver ('coupe', 'part', 'entre', 'arret', 'repart', 'degagee') ou null.
 *   part     la foreuse a fait 2 m : l'aide quitte sa place ;
 *   entre    il est dans la zone de danger : dans le couloir de la foreuse (1,5 m de part et d'autre de son axe), devant elle ;
 *   arret    arrêt d'urgence : il s'arrête, puis retourne à sa place au signe de l'opérateur ;
 *   degagee  il est sorti du couloir de la foreuse ;
 *   coupe    machine arrêtée avant que personne ne vienne (arrêt d'urgence sans danger, console éteinte, pompe coupée).
 */
export function pasIntrus(ctx, partie, { aide, pose, cible }) {
  const I = ctx.intrusion, s = ctx.s;
  const p = aide.ou(), c = Math.cos(pose.heading), sn = Math.sin(pose.heading), dx = p.x - pose.x, dz = p.z - pose.z;
  const av = dx * c - dz * sn, cote = Math.abs(dx * sn + dz * c); // l'aide vu de la foreuse
  const versGalerie = (ch) => ch.map(([x, z]) => [cible.x + x, cible.z + z]);
  if (!I.declenchee) {
    if (ctx.parcouru > 2 && ctx.etat.mouvement > 0.02) { I.declenchee = true; aide.marcher(versGalerie(TRAVERSEE)); return 'part'; }
    if (!I.coupe && (!s.pompe || s.estop || s.alarmes.length)) { I.coupe = true; return 'coupe'; }
    return null;
  }
  if (!I.arret && s.estop) { I.arret = true; I.fin = partie.temps + 4; aide.arreter(); return 'arret'; }
  // (arrivé au milieu de la galerie, il est devant la foreuse même si elle est de travers)
  if (!I.arret && !I.presente && ((p.z > cible.z + LE_LONG && av > 0 && cote < 1.5) || !aide.occupe())) { I.presente = true; I.t0 = partie.temps; return 'entre'; }
  if (I.presente && !I.arret && partie.temps - I.t0 > 4 && !I.lent) { I.lent = true; partie.evenement({ type: 'intrusion-lente' }); }
  if (I.arret && !I.degagee) {
    if (!s.estop && !I.relache) { I.relache = true; partie.evenement({ type: 'relache-tot' }); }
    if (!I.repart) {
      if (partie.temps < I.fin) return null;
      I.repart = true;
      aide.marcher([[p.x, cible.z - 2.25], ...versGalerie([TRAVERSEE[0], REPOS])]);
      return 'repart';
    }
    if ((p.z <= cible.z + LE_LONG && cote > 1.7) || !aide.occupe()) { I.degagee = true; I.presente = false; return 'degagee'; }
  }
  return null;
}
