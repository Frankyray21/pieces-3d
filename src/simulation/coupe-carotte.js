// Coupe du trou (coupe.js) : le flanc de la carotte (surface forée), dans le tube plein et dans le tube vide.
//
// La carotte est le roc lui-même, sorti par la couronne : le même granite que le roc (coupe-roc.js), au même grain, avec
// l'aspect d'une surface forée : polie par la couronne et couverte d'une fine farine de roc claire (granite éclairci et un
// peu désaturé dans sa texture, contraste des minéraux gardé : elle se détache d'un coup d'œil de la tranche du roc),
// satinée (reflet le long du cylindre), avec de fines traces circulaires laissées par la couronne, en relief seulement.
//
// creerCarotte(ctx) rend { creer(), matiereFlanc(), dessiner(tex), maj(etat), liberer() } :
//  - creer() : une carotte (cylindre de longueur 1 le long de +X depuis son haut, étiré par coupe.js : scale.x = longueur),
//    avec sa matière propre (elle reçoit le trait orange quand la carotte bouge : tout est posé ici, à la création) ;
//  - matiereFlanc() : la même apparence « surface forée », à échelle fixe, la même matière à chaque appel (flanc de la
//    souche, coupe-cassure.js). Convention des coordonnées de texture de la géométrie qui la porte :
//      u = angle autour de l'axe du trou / 2π (0 à 1 pour un tour complet, sens et origine libres : motif sans couture),
//      v = distance le long du trou (m, dans n'importe quel sens) / ctx.pasCarotte ;
//    la matière règle elle-même repeat = (ctx.tuilesParTour, 1) et offset = (0, 0) sur ses deux textures : la géométrie
//    ne doit rien multiplier ;
//  - dessiner(tex) : textures du roc (coupe-roc.js : tex.carte, tex.relief), une seule fois, à la première ouverture ;
//    dessine aussi le relief propre de la surface forée (une texture : 512 px, 256 en qualité basse) et le granite
//    éclairci de la surface forée (une texture, de la taille de tex.carte) ;
//  - carteClaire() : ce granite éclairci (après dessiner ; null avant), repris par la cassure (coupe-cassure.js) ;
//  - maj(etat) : à chaque image, après que coupe-cassure.js a raccourci le flanc (accroche A11).
//
// Échelle : le tour de la carotte compte ctx.tuilesParTour tuiles de granite entières (sans couture) et une tuile fait
// ctx.pasCarotte le long du trou : le grain a la taille de celui du roc (TUILE, coupe-roc.js) au rapport
// ctx.pasCarotte / TUILE près. Aucune cote écrite en dur : tout suit TUILE, R.carotte (BQ ou NQ) et la qualité.
import * as THREE from 'three';
import { TUILE } from './coupe-roc.js';

// Surface forée (valeurs non validées, à l'œil) : rugosité satinée, teinte de la surface (multiplie le granite éclairci),
// relief du grain atténué (le diamant polit les cristaux) et fines traces circulaires de la couronne.
const RUGOSITE = 0.4; // satiné (valeur non validée)
const TEINTE_FOREE = 0xf2ede8; // presque blanc, à peine chaud : la clarté vient de la texture (valeur non validée)
// Farine de roc et poli de la couronne, dans la texture (sRGB, 0 à 255) : chaque teinte est rapprochée de sa clarté de
// DESATURE (part de couleur gardée : 1 − DESATURE), puis relevée : c → LEVE + PENTE × c. Biotite ≈ 40 → ≈ 100, feldspath
// rose ≈ 150 → ≈ 180, plagioclase ≈ 165 → ≈ 195 : plus claire et moins saturée que la tranche du roc, contraste des
// minéraux réduit d'un quart seulement (valeurs non validées, à l'œil sur les captures).
const DESATURE = 0.35, LEVE = 72, PENTE = 0.74;
const BOSSES = 1.4; // force du relief (bumpScale ; valeur non validée)
const GRAIN_RELIEF = 0.32; // part du relief du granite gardée sur la surface forée (valeur non validée)
const TRACES_MM = [3, 10]; // espacement des traces circulaires, mm (valeur non validée)

export function creerCarotte(ctx) {
  const { R } = ctx;
  const carottes = []; // carottes créées (tube plein, tube vide)
  let flanc = null; // matière du flanc de la souche (matiereFlanc)
  let carte = null, relief = null; // granite éclairci de la surface forée (ne défile pas) et relief de la surface forée
  const cotes = ctx.basse ? 32 : 48; // cylindre lisse (côtés)

  /** Relief de la surface forée : une tuile de granite (ctx.pasCarotte de côté), lignes = le long du trou (v), colonnes =
   *  autour (u). Grain du granite atténué, plus des traces circulaires (rainures en v constant) d'espacement irrégulier,
   *  périodiques sur la tuile (sans couture), un peu plus ou moins marquées autour du tour. */
  function dessinerRelief(src) {
    const n = ctx.basse ? 256 : 512, hasard = ctx.alea(21);
    const toile = document.createElement('canvas');
    toile.width = toile.height = n;
    const x2 = toile.getContext('2d');
    x2.imageSmoothingEnabled = true;
    x2.drawImage(src, 0, 0, n, n);
    const im = x2.getImageData(0, 0, n, n), d = im.data;
    let somme = 0;
    for (let o = 0; o < d.length; o += 4) somme += d[o];
    const moyenne = somme / (n * n);
    // traces peu creusées (22 niveaux sur 255 ; à 52, leurs bords faisaient des raies pâles sous le soleil) : rainures douces (profil en cloche, ≈ 1 mm de large), espacées de TRACES_MM, profondeur au hasard
    const mmParPx = (ctx.pasCarotte * 1000) / n;
    const ligne = new Float32Array(n);
    const largeur = Math.max(0.8, 1.3 / mmParPx); // demi-largeur de la rainure (px)
    for (let pos = hasard() * 10; pos < n;) {
      const prof = 0.35 + hasard() * 0.65;
      for (let k = -4; k <= 4; k++) {
        const y = Math.round(pos) + k, e = (y - pos) / largeur;
        ligne[((y % n) + n) % n] += prof * Math.exp(-e * e);
      }
      pos += (TRACES_MM[0] + hasard() * (TRACES_MM[1] - TRACES_MM[0])) / mmParPx;
    }
    // la dernière trace peut tomber trop près de la première (couture) : sans gravité, le motif reste irrégulier
    const tours = 1 + Math.floor(hasard() * 3), phase = hasard() * Math.PI * 2; // force qui varie autour (entier : sans couture)
    for (let py = 0; py < n; py++) {
      for (let px = 0; px < n; px++) {
        const o = (py * n + px) * 4;
        const mod = 0.7 + 0.3 * Math.sin((px / n) * Math.PI * 2 * tours + phase);
        const h = 150 + (d[o] - moyenne) * GRAIN_RELIEF - 22 * ligne[py] * mod;
        d[o] = d[o + 1] = d[o + 2] = Math.max(0, Math.min(255, h));
      }
    }
    x2.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(toile);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
    return t;
  }
  /** Granite de la surface forée : la tuile du roc (même image, même grain), éclaircie et un peu désaturée pixel par
   *  pixel (farine de roc, poli de la couronne) ; le contraste entre minéraux reste (PENTE). */
  function dessinerClaire(srcTex) {
    const src = srcTex.image, n = src.width;
    const toile = document.createElement('canvas');
    toile.width = toile.height = n;
    const x2 = toile.getContext('2d');
    x2.drawImage(src, 0, 0);
    const im = x2.getImageData(0, 0, n, n), d = im.data, k = 1 - DESATURE;
    for (let o = 0; o < d.length; o += 4) {
      const L = 0.3 * d[o] + 0.59 * d[o + 1] + 0.11 * d[o + 2];
      for (let c = 0; c < 3; c++) d[o + c] = LEVE + PENTE * (L + k * (d[o + c] - L));
    }
    x2.putImageData(im, 0, 0);
    const t = new THREE.CanvasTexture(toile);
    t.colorSpace = srcTex.colorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = srcTex.anisotropy;
    return t;
  }
  /** Pose le granite et le relief sur une matière (clones : chaque matière a son repeat ; l'image reste partagée). */
  const habiller = (m) => {
    m.map = carte.clone(); m.bumpMap = relief.clone();
    m.map.repeat.set(ctx.tuilesParTour, 1); m.bumpMap.repeat.copy(m.map.repeat);
    m.color.set(TEINTE_FOREE); m.roughness = RUGOSITE; m.bumpScale = BOSSES;
    m.needsUpdate = true;
  };
  // transparent : rien n'efface la carotte, mais les matières de la cassure (coupe-cassure.js) sont transparentes et
  // matCassure recopie ce drapeau de la carotte ; opaques, la carotte et le flanc coûteraient deux programmes de plus
  // (mesuré : 45 au lieu de 43). À rendre opaques ensemble, avec la cassure, au raccord.
  const nouvelle = () => new THREE.MeshStandardMaterial({ color: TEINTE_FOREE, roughness: RUGOSITE, metalness: 0, bumpScale: BOSSES, transparent: true });

  function creer() {
    // (granite posé par dessiner, à la première ouverture) ; couture du cylindre en u = 0 : invisible, tuiles entières
    const g = new THREE.CylinderGeometry(R.carotte, R.carotte, 1, cotes).rotateZ(-Math.PI / 2).translate(0.5, 0, 0);
    // indices rangés : flanc, disque du haut (collet), disque du bas (fond) ; coupe-cassure.js ne dessine que le flanc
    // (setDrawRange) quand les bouts cassés couvrent les disques : sinon leur bord perçait en trait clair au raccord
    const [gF, gB, gH] = g.groups, ix = Array.from(g.index.array);
    g.setIndex([...ix.slice(gF.start, gF.start + gF.count), ...ix.slice(gH.start, gH.start + gH.count), ...ix.slice(gB.start, gB.start + gB.count)]);
    g.clearGroups();
    g.userData.nFlanc = gF.count; g.userData.nHaut = gH.count;
    const carotte = new THREE.Mesh(g, nouvelle());
    carottes.push(carotte);
    if (carte) habiller(carotte.material);
    return carotte;
  }
  function matiereFlanc() {
    if (!flanc) {
      flanc = nouvelle();
      if (carte) habiller(flanc);
    }
    return flanc;
  }
  function dessiner(tex) {
    if (carte) return;
    // granite du roc éclairci dans sa texture (pas de voile uniforme : les teintes des minéraux restent)
    carte = dessinerClaire(tex.carte);
    relief = dessinerRelief(tex.relief.image);
    for (const m of [...carottes.map((c) => c.material), ...(flanc ? [flanc] : [])]) habiller(m);
  }
  // grain de la carotte : ctx.tuilesParTour tuiles autour, une tuile tous les ctx.pasCarotte le long, compté depuis son
  // haut (v = 0 côté collet) : un grain reste à la même distance du haut quand la carotte grandit
  function maj() {
    for (const c of carottes) {
      const mp = c.material;
      if (!mp.map) continue;
      mp.map.repeat.y = Math.max(0.0005, c.scale.x / ctx.pasCarotte);
      mp.bumpMap.repeat.y = mp.map.repeat.y;
    }
  }
  function liberer() {
    for (const m of [...carottes.map((c) => c.material), ...(flanc ? [flanc] : [])]) { m.map?.dispose(); m.bumpMap?.dispose(); m.dispose(); }
    for (const c of carottes) c.geometry.dispose();
    carte?.dispose(); relief?.dispose();
  }
  // rapport du grain de la carotte à celui du roc (1 : même taille), pour les contrôles (window.__sim au besoin)
  const rapportGrain = () => ctx.pasCarotte / TUILE;
  // cotes : côtés du cylindre (la bande du bout cassé, coupe-cassure.js, part de ses facettes : pas de couture)
  return { creer, matiereFlanc, dessiner, maj, liberer, rapportGrain, cotes, carteClaire: () => carte };
}
