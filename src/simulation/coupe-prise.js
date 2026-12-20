// Coupe du trou (coupe.js) : la fin de passe au fond du trou, aux mêmes instants que la vue « Tête » (tete-carottier.js,
// creerTete : ressort écrasé de k 0,005 à 0,065, cassure à k 0,066, puis la suite de la levée de k 0,068 à 0,095).
// D'après la vidéo Fordia « Core barrel » (1:16, 1:23, 1:31) :
//  1. de k 0,005 à 0,065 : on lève les tiges ; la tête et le tube extérieur montent, le tube intérieur, retenu par la
//     carotte (core) serrée dans l'arrache-carotte (core lifter), reste en place dès le début (le ressort de la tête
//     s'écrase) : l'écart du tube intérieur (3 mm, 21 mm à l'écran, bas allongé × 7) se ferme, le boîtier
//     d'arrache-carotte (core lifter case) s'appuie sur l'épaulement intérieur de la couronne (bit) ;
//  2. de k 0,066 à 0,075 : la couronne tire sur le boîtier, la carotte casse au fond ;
//  3. ensuite, tout monte ensemble, la carotte cassée tenue par l'arrache-carotte : elle ne glisse plus dans le tube ;
//     le tube intérieur pend de nouveau sous sa tête quand le overshot la tire (k 0,42 à 0,46).
// La bague fendue est posée serrée sur le cône de son boîtier (tete-carottier.js, basCarottier) : elle ne descend pas
// dans le boîtier (le tube intérieur ne bouge pas) ; elle se referme seulement sur la carotte au début de la levée.
// Valeurs non validées : levée totale de 4 cm à l'écran (à l'œil), redescente de k 0,86 à 0,96, resserrement de la bague
// de k 0,005 à 0,03 jusqu'à l'échelle radiale 0,985.
//
// finDePasse(k, gap) : moment k de la fin de passe (null pendant le forage), gap : écart du tube intérieur à l'écran (m)
//   → { recul (m : levée des tiges), casse (0 → 1), retardTube (m : le tube intérieur reste en place pendant que les
//   tiges montent, ajouté à sa place ; la tête monte, elle, avec le tube extérieur), glisseCarotte (m : la carotte reste au
//   fond jusqu'à la cassure, ajouté à sa place dans le tube), serre (0 → 1 : la bague se referme sur la carotte) }.
//   C'est la loi de main (coupe.js, commit 59e2183), ici seulement portée.
// creerPrise(ctx) rend { monter(B, basEch, tubes), maj(etat), liberer() } :
//  - monter : à la fin de la pose du bas du carottier du catalogue (coupe.js monterBas, accroche A6) ; B : piecesCoupe().bas,
//    basEch : ses pièces dans la coupe, tubes : [TI, TV] ;
//  - maj(etat) : à chaque image (accroche A12) : l'arrache-carotte du tube plein se referme ; etat.prise : où en est la
//    prise. (La tête du tube plein est placée par coupe.js : elle monte avec le tube extérieur.)

// (mêmes courbes que coupe.js)
const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const entre = (k, a, b) => lisse((k - a) / (b - a));

const RECUL = 0.04; // levée totale des tiges dans la coupe (m à l'écran ; valeur non validée, à l'œil)

export function finDePasse(k, gap = 0) {
  if (k == null) return { recul: 0, casse: 0, retardTube: 0, glisseCarotte: 0, serre: 0 };
  const ferme = entre(k, 0.005, 0.065); // l'écart se ferme
  const recul = gap * ferme + (RECUL - gap) * entre(k, 0.068, 0.095) - RECUL * entre(k, 0.86, 0.96);
  const appui = gap * ferme * (1 - entre(k, 0.42, 0.46));
  const casse = entre(k, 0.066, 0.075);
  return { recul, casse, retardTube: appui, glisseCarotte: (recul - appui) * (1 - casse), serre: entre(k, 0.005, 0.03) };
}

export function creerPrise() {
  let P = null, bague = null;
  function monter(B, basEch, tubes) {
    P = B?.prise || null;
    if (!P) return;
    // arrache-carotte du tube plein (le seul qui serre), posé serré par tete-carottier.js
    bague = B.fixes[0].parts[1];
    // sans trait orange : il ne bouge pas, ce sont les tiges et le tube extérieur qui montent autour de lui
    B.fixes.forEach((f, i) => {
      const ms = new Set();
      f.parts[1]?.traverse((o) => { if (o.isMesh) ms.add(o.material); });
      const T = tubes[i];
      for (let j = T.mats.length - 1; j >= 0; j--) if (ms.has(T.mats[j])) T.mats.splice(j, 1);
    });
  }
  function maj(etat) {
    if (!P || !bague) return;
    const serre = finDePasse(etat.k).serre * (1 - etat.e); // vue « Pièces » : bague posée
    const s = P.serree + (P.mordue - P.serree) * serre;
    bague.scale.set(1, s, s);
    etat.prise = { serre, echelle: s };
  }
  function liberer() {}
  return { monter, maj, liberer };
}
