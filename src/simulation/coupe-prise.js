// Coupe du trou (coupe.js) : la fin de passe au fond du trou, aux mêmes instants que la vue « Tête » (tete-carottier.js,
// creerTete : ressort écrasé de k 0,005 à 0,065, cassure à k 0,066, puis la suite de la levée : jourCasse, coupe-coups.js).
// D'après la vidéo Fordia « Core barrel » (1:16, 1:23, 1:31). Pendant le forage, la carotte (core) pousse l'arrache-carotte
// (core lifter) au haut de sa chambre, ouvert, contre l'arrêtoir (stop ring). Puis :
//  1. de k 0,005 à 0,025 : on lève les tiges, tout monte de la course de la bague (COURSE_ARRACHE, tete-carottier.js), sauf
//     la carotte, qui tient au roc, et la bague fendue, qui tient à la carotte : le boîtier (core lifter case) monte autour
//     d'elle, elle entre dans son cône et se referme sur la carotte ;
//  2. de k 0,025 à 0,065 : le tube intérieur, retenu par la carotte serrée, reste en place (le ressort de la tête
//     s'écrase) ; l'écart du tube intérieur (3 mm, 21 mm à l'écran, bas allongé × 7) se ferme, le boîtier s'appuie sur
//     l'épaulement intérieur de la couronne (bit) ;
//  3. à k 0,066 : la couronne tire sur le boîtier, la carotte casse au fond, d'un coup (la fissure s'ouvre sous l'éclat) ;
//  4. ensuite, tout monte ensemble, la carotte cassée tenue par la bague : elle ne glisse plus dans le tube ; le tube
//     intérieur pend de nouveau sous sa tête quand l'overshot la tire (k 0,42 à 0,46).
//  5. le tube vide posé et verrouillé, les tiges redescendent (k 0,955 à 0,995, redescente dans coupe-coups.js : après les
//     verrous, jamais avant) et la couronne touche le roc. Dans la séquence, c'est le début de la dernière étape (LEVEE).
// Valeurs non validées : course de la bague, jour de 1,9 cm à l'écran entre la carotte cassée et la souche (à l'œil), LEVEE.
//
// finDePasse(k, gap, course) : moment k de la fin de passe (null pendant le forage), gap : écart du tube intérieur, course :
//   celle de la bague dans son boîtier (m à l'écran)
//   → { recul (m : levée des tiges), casse (0 → 1), retardTube (m : le tube intérieur reste en place pendant que les
//   tiges montent, ajouté à sa place ; la tête monte, elle, avec le tube extérieur), glisseCarotte (m : la carotte est
//   plus bas dans le tube, qui est monté autour d'elle ; ajouté à sa place dans le tube), serre (0 → 1 : descente de la
//   bague dans son boîtier) }.
// creerPrise(ctx) rend { monter(B, basEch, tubes), maj(etat), liberer() } :
//  - monter : à la fin de la pose du bas du carottier du catalogue (coupe.js monterBas, accroche A6) ; B : piecesCoupe().bas,
//    basEch : ses pièces dans la coupe, tubes : [TI, TV] ;
//  - maj(etat) : à chaque image (accroche A12) : l'arrache-carotte du tube plein descend dans son cône et se referme ; etat.prise : où en est la
//    prise. (La tête du tube plein est placée par coupe.js : elle monte avec le tube extérieur.)

import { COUPS, jourCasse, redescente } from './coupe-coups.js';
import { COULEURS_EAU } from './eau-forage.js';

// (mêmes courbes que coupe.js)
const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const entre = (k, a, b) => lisse((k - a) / (b - a));

const JOUR = 0.019; // m à l'écran : levée après la casse (valeur non validée, à l'œil)
/** Dernière étape : hauteur de la bit au-dessus du roc quand elle s'ouvre (unités : 3 cm en vrai, la levée des tiges montrée dans la
 *  tête, RECUL ; valeur non validée). */
export const LEVEE = 0.21;
/** Fin de passe (k) : le tube, monté avec les tiges le temps que son cône se referme sur la bague, s'arrête là ; seules les tiges montent
 *  encore, et l'écart se referme (finDePasse : serre finit, ferme commence). */
export const TUBE_ARRETE = 0.0215;

export function finDePasse(k, gap = 0, course = 0) {
  if (k == null) return { recul: 0, casse: 0, retardTube: 0, glisseCarotte: 0, serre: 0 };
  const serre = entre(k, 0.005, 0.025), ferme = entre(k, 0.018, COUPS.fond), total = course + gap + JOUR;
  const recul = course * serre + gap * ferme + JOUR * jourCasse(k) - total * redescente(k);
  const appui = gap * ferme * (1 - entre(k, 0.42, 0.46));
  return { recul, casse: k >= COUPS.casse ? 1 : 0, retardTube: appui, glisseCarotte: course * serre, serre };
}

/** La bit est levée et la pompe coule (dernière étape ; vue en direct, après les verrous) : l'eau propre remplit aussi le trou sous
 *  elle, jusqu'au roc. nappe : celle de l'eau qui dort (eau-dort.js), dont on prend le bleu vif ; force : 0 à 1 (0 : rien) ; xC : place
 *  du carottier dans le trou (négatif : levé) ; rTrou, rTiges : rayon du trou, et dedans des tiges. À appeler après dormir (coupe.js). */
export function eauSousBit(nappe, force, xC, rTrou, rTiges) {
  const u = nappe.userData.eauDort, p = nappe.geometry.attributes.position;
  u.uAlesage.value = force > 0 ? rTrou : rTiges;
  if (!(force > 0)) return;
  u.uVif.value.set(1e6, 0.6 * force); u.uVifProfond.value = COULEURS_EAU.bleu; u.uBout.value = 0; nappe.visible = true; // (0,6 : on voit encore le roc derrière ; valeur non validée)
  if (Math.abs(p.getX(2) + xC) > 1e-4) { p.setX(2, -xC); p.setX(3, -xC); p.needsUpdate = true; } // (jusqu'au fond du trou)
}

export function creerPrise() {
  let P = null, bagues = [], x0 = 0; // (bagues : tube plein, tube vide ; x0 : leur place serrée)
  function monter(B, basEch, tubes) {
    P = B?.prise || null;
    if (!P) return;
    // arrache-carotte de chaque tube, posé à sa place serrée par tete-carottier.js (axe x de la pièce : + vers le collet) ;
    // seul celui du tube plein serre, l'autre reste levé
    bagues = B.fixes.map((f) => f.parts[1]).filter(Boolean);
    x0 = bagues[0]?.position.x ?? 0;
    poser(bagues[1], 0);
    // sans trait orange : il ne bouge pas, ce sont les tubes qui montent autour de lui
    B.fixes.forEach((f, i) => {
      const ms = new Set();
      f.parts[1]?.traverse((o) => { if (o.isMesh) ms.add(o.material); });
      const T = tubes[i];
      for (let j = T.mats.length - 1; j >= 0; j--) if (ms.has(T.mats[j])) T.mats.splice(j, 1);
    });
  }
  /** Bague descendue de rel (m, vraie grandeur) depuis le haut de sa chambre : place et échelle que permet le cône. */
  function poser(b, rel) {
    if (!b) return;
    const s = P.echelle(rel);
    b.position.x = x0 + P.relSerre - rel;
    b.scale.set(1, s, s);
  }
  function maj(etat) {
    if (!P || !bagues[0]) return;
    const serre = finDePasse(etat.k).serre * (1 - etat.e); // vue « Pièces » : bague levée, comme pendant le forage
    if (etat.prise?.serre === serre) return;
    poser(bagues[0], P.course * serre);
    etat.prise = { serre, echelle: bagues[0].scale.y };
  }
  function liberer() {}
  return { monter, maj, liberer };
}
