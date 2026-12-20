// Coupe du trou (coupe.js) : détail de la couronne diamantée et de l'alésoir du catalogue (matrice frittée à diamants).
// Au socle : rien (accroches posées, aucun changement à l'écran).
//
// creerCouronne(ctx) rend { detail(mat, role, base), dessiner(tex), maj(etat), liberer() } :
//  - detail(mat, role, base) : appelé pour chaque matière d'une pièce du catalogue dans la coupe (coupe.js enCoupe,
//    accroche A5), juste après matCatalogue et avant relief.preparer et lisereBouge ; mat : la copie coupée (à compléter :
//    composer son onBeforeCompile et sa clé de programme), role : 'tete', 'overshot', 'couronne', 'alesoir', 'fixe' ou
//    'haut', base : la matière du catalogue d'origine ;
//  - dessiner(tex) : textures du roc (coupe-roc.js), une seule fois, à la première ouverture ;
//  - maj(etat) : à chaque image (accroche A12).
export function creerCouronne(ctx) {
  function detail(mat, role, base) {} // (rien au socle)
  function dessiner(tex) {}
  function maj(etat) {}
  function liberer() {}
  return { detail, dessiner, maj, liberer };
}
