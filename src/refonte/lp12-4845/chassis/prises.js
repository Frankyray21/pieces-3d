// Orifices des pièces du groupe « chassis », dans le repère de chaque assemblage. À brancher avec les autres groupes.
import { ORIFICES, prisesTes } from './direction.js';
import { POINTS } from './articulation.js';

const [teB, teA] = prisesTes();
export const PRISES = {
  // Bloc d'orifices du vérin de direction (1/2 po, boyau r 0,011) : côté fond, côté tige. Déjà raccordés dans P187.
  P189: ORIFICES,
  // Bouts mâles vers le haut des deux tés passe-tôle : lignes venant de l'unité de direction (boyau r 0,011 ; le mâle est
  // dessiné : brancher(…, { raccordB: { adapt: false } })). A : fond du vérin droit et tige du gauche ; B : l'inverse.
  P187: { directionA: teA, directionB: teB },
  // Têtes d'axes à graisser (boyau 1/4 po, r 0,0068) : déjà raccordées dans P201 ; pour le graissage automatique P161.
  P201: POINTS,
};
