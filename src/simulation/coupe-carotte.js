// Coupe du trou (coupe.js) : la carotte (core), dans le tube plein et dans le tube vide.
//
// La carotte est le roc lui-même, sorti par la couronne : 3 m de granite taillé au diamant, lisse, mouillé, avec ses bandes,
// ses veines et ses cassures (matière et forme : coupe-lithologie.js, communes avec la vue « Tête »).
//
// creerCarotte(ctx) rend { creer(), matiere(), poser(), dessiner(tex), maj(etat), base(etat), liberer(), cotes } :
//  - creer() : une carotte. coupe.js l'étire (scale.x = longueur, position.x = son haut) ; ses sommets sont en vraie
//    longueur et s'arrêtent à scale.x dans le nuanceur : ni le motif ni les cassures ne s'étirent, ils entrent dans le tube
//    par le bas, à mesure que la couronne avance ;
//  - matiere() : la même roche pour une autre pièce (bout cassé, souche : coupe-cassure.js), réglée par poser(m, cale) :
//    cale = place dans le roc du x = 0 de la pièce (m, compté comme base) ;
//  - base(etat) : place dans le roc du haut de la carotte (m). Une nouvelle passe commence où la précédente a fini : la
//    souche restée au fond devient le haut de la carotte suivante, son motif ne saute pas ;
//  - maj(etat) : à chaque image, après que coupe-cassure.js a raccourci la carotte (accroche A11).
import * as THREE from 'three';
import { PERIODE, MOUILLE, matiereCarotte, matiereOmbre, geometrieCarotte, poserGranite } from './coupe-lithologie.js';

const TUBE_VRAI = 3.048; // m : tube intérieur de 10 pi (rapport de l'échelle de la coupe le long du trou : L_TUBE / TUBE_VRAI)
const SEC = 0.55; // eau arrêtée : la carotte reste humide (valeur non validée, à l'œil)

export function creerCarotte(ctx) {
  const Rc = ctx.R.carotte, LT = ctx.L_TUBE, PER = PERIODE * Rc;
  const cotes = ctx.basse ? 40 : 64; // cylindre lisse (côtés) ; la bande du bout cassé (coupe-cassure.js) part de ses facettes
  const carottes = [], matieres = [];
  let geo = null, s0 = 0, lgPrec = 0;

  const matiere = (opts) => { const m = matiereCarotte({ R: Rc, ...opts }); matieres.push(m); return m; };
  const poser = (m, cale) => { m.userData.roc.uCale.value = cale; };
  function creer() {
    geo ||= geometrieCarotte({ R: Rc, L: LT, parM: LT / TUBE_VRAI, cotes });
    const c = new THREE.Mesh(geo, matiere());
    c.frustumCulled = false; // (étirée dans le nuanceur : sa boîte n'est pas celle de la géométrie)
    if (ctx.ombres) c.customDepthMaterial = matiereOmbre(c.material);
    carottes.push(c);
    return c;
  }
  function dessiner() { poserGranite(ctx.basse); }
  function base(etat) {
    const lg = etat.lgCarotte;
    if (etat.e > 0) return s0; // (vue « Pièces » : un bout de carotte, pas une passe)
    if (lg < 0.25 * LT && lgPrec > 0.5 * LT) s0 = (s0 + lgPrec) % PER; // tube vide : une nouvelle passe commence
    lgPrec = lg;
    return s0 + (etat.reste || 0); // (reste : la carotte entre dans la vue « Bit », coupe-bit.js)
  }
  function maj(etat) {
    const s = base(etat);
    for (const c of carottes) { c.material.userData.roc.uFin.value = c.scale.x; poser(c.material, s); }
    // l'eau coule : la carotte luit (fondu d'environ 1 s)
    const cible = etat.fore || etat.debit > 0.02 ? 1 : SEC;
    MOUILLE.value += (cible - MOUILLE.value) * (1 - Math.exp(-1.5 * Math.max(0, etat.dtReel || 0)));
  }
  function liberer() {
    for (const m of matieres) m.dispose();
    for (const c of carottes) c.customDepthMaterial?.dispose();
    geo?.dispose();
  }
  return { creer, matiere, poser, dessiner, base, maj, liberer, cotes };
}
