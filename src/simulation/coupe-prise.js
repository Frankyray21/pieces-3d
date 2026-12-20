// Coupe du trou (coupe.js) : la fin de passe au fond du trou. Les tiges sont levées, l'arrache-carotte (core lifter) serre
// la carotte et la casse au fond. Au socle : la loi d'aujourd'hui (tiges levées de 4 cm, cassure progressive), sans
// mouvement de l'arrache-carotte.
//
// finDePasse(k) : moment k de la fin de passe (null pendant le forage) → { recul (m : levée des tiges), casse (0 à 1),
//   retardTube (m : retard du tube intérieur sur les tiges, ajouté à sa place), glisseCarotte (m : glissement de la
//   carotte dans le tube, ajouté à sa place) }.
// creerPrise(ctx) rend { monter(B, basEch, tubes), maj(etat), ancreNom(etat, TI), liberer() } :
//  - monter : à la fin de la pose du bas du carottier du catalogue (coupe.js monterBas, accroche A6) ; B : piecesCoupe().bas,
//    basEch : ses pièces dans la coupe, tubes : [TI, TV] ;
//  - maj(etat) : à chaque image (accroche A12) ;
//  - ancreNom(etat, TI) : { x, y } où pointe le nom « Arrache-carotte (core lifter) » (repère du trou ; accroche A13).

// (mêmes courbes que coupe.js)
const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const entre = (k, a, b) => lisse((k - a) / (b - a));

export function finDePasse(k) {
  if (k == null) return { recul: 0, casse: 0, retardTube: 0, glisseCarotte: 0 };
  const recul = 0.04 * (entre(k, 0.02, 0.08) - entre(k, 0.86, 0.96)); // tiges levées : la carotte casse
  const casse = entre(k, 0.04, 0.09);
  // la carotte reste prise dans le roc pendant que les tiges et le tube montent ; cassée, elle monte avec le tube
  return { recul, casse, retardTube: 0, glisseCarotte: recul * (1 - casse) };
}

export function creerPrise(ctx) {
  const { R } = ctx;
  function monter(B, basEch, tubes) {} // (rien au socle)
  function maj(etat) {}
  // nom de l'arrache-carotte : au milieu de la paroi entre la carotte et le tube intérieur, près du bas du tube plein
  function ancreNom(etat, TI) { return { x: TI.g.position.x - 0.045, y: (R.carotte + R.intD) / 2 }; }
  function liberer() {}
  return { monter, maj, ancreNom, liberer };
}
