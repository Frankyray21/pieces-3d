// Couches ajoutées par-dessus l'écran de simulation, sans toucher à son état : elles écoutent les événements
// « sim:… » émis par ecran.js sur la racine .sm-sim (voir emettre() dans ecran.js).
//   - jeu.js : points, badges, progression gardée sur l'appareil, bilan de fin de cycle ;
//   - defi.js : défi sécurité (formation santé-sécurité) ;
//   - tactile.js : interface adaptée à l'appareil (téléphone, tablette, ordinateur).
import { installerJeu } from './jeu.js';
import { installerDefi } from './defi.js';
import { installerTactile } from './tactile.js';

/** Installe les couches sur la racine de l'écran ; rend une fonction qui les retire. */
export function installerCouches(racine) {
  const fins = [installerTactile(racine), installerJeu(racine), installerDefi(racine)];
  return () => fins.forEach((f) => { try { f?.(); } catch { /* déjà retirée */ } });
}
