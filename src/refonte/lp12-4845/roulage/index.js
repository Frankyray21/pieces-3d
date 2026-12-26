// Groupe « roulage » de la BTI LP12 refaite : moteurs de roue, réservoirs, filtres et tuyauterie 628-2443.
import moteurs from './moteurs.js';
import reservoirs from './reservoirs.js';
import accessoires from './accessoires.js';
import tuyauterie from './tuyauterie.js';

export default { ...moteurs, ...reservoirs, ...accessoires, ...tuyauterie };
