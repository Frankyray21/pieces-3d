// Petits outils éprouvés par les mécanismes déjà refaits : à reprendre ici au lieu de les redessiner.
// contreHachure(objet soudé) : ses tranches hachurées dans l'autre sens, pour distinguer deux pièces voisines.
export { contreHachure } from './moteurs.js';
// embout(a, b, r) : bout serti d'un boyau au point a, le boyau partant vers b ; boyau(points, rayon, facettes en long) : boyau clair et ses deux embouts. Bien plus légers que raccord() et tuyau().
export { embout, boyau } from './cartouches.js';
// filetMobile({ nom: points, … }, matière, rayon) : tronçons d'huile ; suivre(nom) change de trajet, avancer(n) les fait avancer de n écarts : le débit vient de ton calcul.
// cadran(rayon, rouge, deux) : manomètre léger, une ou deux aiguilles ; regler(0 à 1, 0 à 1).
export { filet as filetMobile, cadran } from './commandes.js';
// tailler([clé, option, …], () => solide) : cuire() qui retire les éclats de la taille ; chambre(r0, r1, ou, porte) : huile d'une chambre de vérin, regler(x0, x1, matière), l'huile neuve entre du côté de l'orifice ;
// trait(bord a, bord b, ou) : joint sombre d'un filetage vu en coupe.
export { tailler, chambre, trait } from './verins.js';
// roulementsCones([[x0, x1], [x0, x1]], r0, r1, ouverture) en mm : deux roulements coniques en O autour d'une fusée fixe, pour un moyeu qui tourne.
export { roulementsCones } from './reducteurs.js';
