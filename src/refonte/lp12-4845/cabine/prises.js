// Orifices des pièces du groupe « cabine ». Aucune n'est hydraulique, à air ou à eau : le distributeur de direction à levier,
// posé derrière la platine de la console P057, est dans la liste hydraulique (P081) ; le manuel ne montre ni volant ni orbitrol.
// Restent les bornes électriques, dans le repère propre de l'assemblage (rayon du fil en commentaire).
import { prise } from '../commun.js';
export const PRISES = {
  P049: { accelerateur: prise([-3.125, 0.695, 0.086], [1, 0, -0.15]) },   // connecteur, gaine de 0,0085
  P061: { contactSiege: prise([-0.243, 0.04, 0.112], [-1, 0, 0]) },       // câble OPS de 0,004
  P223: { capteur: prise([-0.09, 0.864, 0.238], [-0.8, -0.4, -0.45]) },   // connecteur Deutsch, fil de 0,003
  P227: { capteur: prise([-0.087, 0.74, 0], [0, -1, 0]) },                // câble de 0,0034 sorti par la lumière du support
};
// Points de fixation offerts aux autres groupes (repère de P055, x = machine - 0,26) : voir CAB et FEUX de cabine.js.
