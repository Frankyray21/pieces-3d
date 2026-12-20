// Coupe du trou (coupe.js) : la fin de passe au fond du trou, aux mêmes instants que la vue « Tête » (tete-carottier.js,
// creerTete : tiges levées de DV + TR = 12 mm de k 0,005 à 0,065, cassure à k 0,066, puis la suite de la levée de k 0,068
// à 0,095). D'après la vidéo Fordia « Core barrel » (1:16, 1:23, 1:31) :
//  1. de 0 à 9 mm de levée des tiges : tiges, tube extérieur, couronne, tube intérieur et boîtier d'arrache-carotte
//     (core lifter case) montent ; l'arrache-carotte (core lifter), bague fendue, reste sur la carotte (core) : il descend
//     dans le cône de son boîtier et se referme sur elle ;
//  2. de 9 à 12 mm : le tube intérieur, retenu par la carotte, ne monte plus ; le tube extérieur et la couronne
//     continuent : l'écart de 3 mm entre l'épaulement intérieur de la couronne et le bas du boîtier se ferme ;
//  3. k = 0,066 : la couronne tire sur le boîtier, la carotte casse au fond (casse passe de 0 à 1 d'un coup) ;
//  4. ensuite, tout monte ensemble, la carotte cassée tenue par l'arrache-carotte : elle ne glisse plus dans le tube.
// Hypothèse (question pour François) : le tube intérieur monte d'abord de la course de l'arrache-carotte, puis s'arrête
// (la vue « Tête » le montre en place dès le début). Valeurs non validées : course 9 mm et écart 3 mm (tete-carottier.js,
// basCarottier : prise), levée totale 40 mm (la vue « Tête » dit 30 mm), redescente de k 0,86 à 0,96.
//
// finDePasse(k) : moment k de la fin de passe (null pendant le forage) → { recul (m : levée des tiges), casse (0 ou 1),
//   retardTube (m : retard du tube intérieur sur les tiges, ajouté à sa place), glisseCarotte (m : la carotte reste au
//   fond pendant que le tube intérieur monte : ajouté à sa place dans le tube), serre (m : descente de l'arrache-carotte
//   dans son boîtier, depuis sa place levée) }.
// creerPrise(ctx) rend { monter(B, basEch, tubes), maj(etat), ancreNom(etat, TI), liberer() } :
//  - monter : à la fin de la pose du bas du carottier du catalogue (coupe.js monterBas, accroche A6) ; B : piecesCoupe().bas,
//    basEch : ses pièces dans la coupe, tubes : [TI, TV] ;
//  - maj(etat) : à chaque image (accroche A12) : l'arrache-carotte du tube plein descend et se resserre, la tête du tube
//    plein reste posée sur sa bague d'appui pendant que le tube prend son retard ; etat.prise : où en est la prise ;
//  - ancreNom(etat, TI) : { x, y, verbe } du nom « Arrache-carotte (core lifter) » (repère du trou ; accroche A13).

// (mêmes courbes que coupe.js)
const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const entre = (k, a, b) => lisse((k - a) / (b - a));

// mêmes valeurs que tete-carottier.js (basCarottier : prise.course, prise.ecart) ; valeurs non validées
const COURSE = 0.009; // course de l'arrache-carotte, de levé à mordu
const ECART = 0.003; // écart du tube intérieur (inner tube gap)
const LEVEE_CASSE = COURSE + ECART; // levée des tiges quand la carotte casse : DV + TR de la vue « Tête »
const RECUL = 0.04; // levée totale des tiges dans la coupe
const K_CASSE = 0.066; // instant de la cassure (vue « Tête »)

export function finDePasse(k) {
  if (k == null) return { recul: 0, casse: 0, retardTube: 0, glisseCarotte: 0, serre: 0 };
  const recul = LEVEE_CASSE * entre(k, 0.005, 0.065) + (RECUL - LEVEE_CASSE) * entre(k, 0.068, 0.095) - RECUL * entre(k, 0.86, 0.96);
  const casse = k >= K_CASSE ? 1 : 0;
  const tient = casse ? LEVEE_CASSE : recul; // levée pendant que la carotte tient au fond (figée à la cassure)
  const retardTube = Math.min(ECART, Math.max(0, tient - COURSE)); // le tube intérieur s'arrête, la couronne vient porter
  const serre = tient - retardTube; // = min(tient, COURSE) : l'arrache-carotte reste sur la carotte, le boîtier monte
  return { recul, casse, retardTube, glisseCarotte: serre, serre };
}

export function creerPrise(ctx) {
  const { R, AGRANDI } = ctx;
  let P = null, monte = 0, bague = null, tetes = [];
  function monter(B, basEch, tubes) {
    P = B?.prise || null;
    if (!P) return;
    monte = B.monte;
    // arrache-carotte du tube plein (le seul qui serre) : sa place levée, posée par tete-carottier.js
    const piece = B.fixes[0].parts[1];
    bague = { piece, x0: piece.position.x };
    // sans trait orange : il ne monte pas, ce sont les tubes qui montent autour de lui
    B.fixes.forEach((f, i) => {
      const ms = new Set();
      f.parts[1]?.traverse((o) => { if (o.isMesh) ms.add(o.material); });
      const T = tubes[i];
      for (let j = T.mats.length - 1; j >= 0; j--) if (ms.has(T.mats[j])) T.mats.splice(j, 1);
    });
    // tête du tube plein (formes simples et tête du catalogue) : reste posée sur la bague d'appui
    tetes = tubes[0].g.children.filter((o) => o.userData.piece === 'tete').map((o) => [o, o.position.x]);
  }
  let F = finDePasse(null), s = 1;
  function maj(etat) {
    F = finDePasse(etat.k);
    if (!P) return;
    const rel = F.serre * (1 - etat.e); // vue « Pièces » : bague levée
    s = P.echelle(rel);
    bague.piece.position.x = bague.x0 - rel; // repère du carottier : vers la couronne
    bague.piece.scale.set(1, s, s);
    for (const [o, x0] of tetes) o.position.x = x0 - F.retardTube * (1 - etat.e);
    etat.prise = { serre: rel, echelle: s, retardTube: F.retardTube };
  }
  // nom de l'arrache-carotte : sur la bague, au milieu de sa paroi ; mot selon le moment
  function ancreNom(etat, TI) {
    const verbe = etat.casse > 0.5 ? 'tient la carotte cassée' : F.serre >= COURSE - 1e-6 ? 'serre la carotte' : 'descend dans son cône';
    if (!P) return { x: TI.g.position.x - 0.045, y: (R.carotte + R.intD) / 2, verbe };
    const A = P.arrache, rel = F.serre * (1 - etat.e);
    return { x: TI.g.position.x - (A.bas - rel + A.long / 2) - monte, y: AGRANDI * s * (A.rIn + A.rOut[1]) / 2, verbe };
  }
  function liberer() {}
  return { monter, maj, ancreNom, liberer };
}
