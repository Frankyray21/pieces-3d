// Groupe « bras » de la BTI LP12 refaite : un builder par assemblage, réunis par ../index.js.
//
// Relevé (manuel DR Fab GA035, pages 1 à 8, vues axonométriques sans cote) :
// - articulations A, C, œillets du vérin 14, centres des couronnes et pose de la glissière : cotes.js (photos). L'œil de tige du
//   vérin de levée et l'axe au pied des joues sont placés d'après les proportions des pages 3 et 4 ;
// - couronnes : Ø 400 mm, d'après leurs 22 vis M16 et les axes de 3 po de la page 5 (l'ancien modèle avait 583 mm) ; deux vis
//   sans fin par couronne, un moteur HBJ au bout de chacune et un frein White d'un côté (pages 5 et 6) ;
// - structure en « L » : la tablette du haut porte le palier 27 sur l'axe de la première couronne, tenu par l'axe GA060 entre
//   les deux tablettes du support (page 1). La jambe reste à plus de 0,235 m de cet axe : rien ne se touche en transport ni
//   en forage (demi-tour) ;
// - glissière : le dessin la montre plus longue ; elle reste à ±0,40 m, entre la table et le bout du mât. Ses vis 8 sont à
//   l'intérieur des brides (elles sont à l'extérieur sur le dessin), pour laisser le bord aux rails du mât ;
// - supposés : ordre des voies du swivel, tracés des boyaux, épaisseurs, pied GA063.
import { P004 } from './ensemble.js';
import { P006 } from './base.js';
import { P007 } from './poutre.js';
import { P008 } from './support.js';
import { P009 } from './lcouronne.js';
import { P010 } from './glissiere.js';
import { P011 } from './patte.js';

export { pattePosee, pine, pied, longueur } from './patte.js';
export { CHAPE } from './glissiere.js';

export default { P004, P006, P007, P008, P009, P010, P011 };
