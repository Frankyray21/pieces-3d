// Prises du groupe « electrique », dans le repère de chaque assemblage : [point, direction de sortie], unités en mètres.
// À relier par l'ensemble (P028) ou par les groupes voisins. Rayon du boyau attendu en commentaire.
import { prise } from '../commun.js';

export const PRISES = {
  // Répartiteur de graisse posé dans P163 (repère de la machine) : quatre sorties libres, boyau 1/4 po r = 0,007.
  // Les quatre autres (rangs 3 et 4) sont déjà reliées dans P163. Faisceau de l'avant-train : manuel 626-0536.
  P163: {
    avant1: prise([-1.9625, 0.9625, -0.511], [0, 0, 1]), avant2: prise([-1.9275, 0.9625, -0.511], [0, 0, 1]),
    avant3: prise([-1.9625, 0.9625, -0.589], [0, 0, -1]), avant4: prise([-1.9275, 0.9625, -0.589], [0, 0, -1]),
  },
  // Pressostat d'extinction : raccord 1/4 po sous le passe-cloison, r = 0,007.
  P151: { pression: prise([0, 0.01, 0.065], [0, -1, 0]) },
  // Pompe à graisse : bas du filtre, 1/4 po, r = 0,007 ; cordon 24 V, r = 0,0055.
  P165: { refoulement: prise([0.19, -0.102, 0.147], [0, -1, 0]), cordon: prise([-0.144, -0.15, 0.117], [0, -1, 0]) },
};
