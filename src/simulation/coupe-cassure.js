// Coupe du trou (coupe.js) : la cassure de la carotte (core break) au fond du trou et la souche restée dans le roc.
// L'arrache-carotte serre la carotte, les tiges tirent : elle casse en travers, près du fond, sur une surface rêche qui
// n'est jamais plane (un plan penché, une marche, un éclat au bord, les grains arrachés). Le bas de la carotte qui monte
// et le dessus de la souche restée au fond ont la même surface : ils s'emboîtent. Pendant le forage, rien ne se voit :
// la carotte est entière jusqu'au fond du trou.
//
// creerCassure(ctx) rend { carotte, souche, matsCarotte, dessiner(tex), maj(etat, TI), liberer() } :
//  - carotte : groupe posé par coupe.js sous le groupe du tube plein (TI.g), qui monte avec lui : bout cassé de la
//    carotte (bande forée du bord et surface de la cassure) et, en haut de la carotte, la cassure de la passe
//    précédente ;
//  - souche : groupe des pièces fixes dans le roc (dessus cassé, flanc foré, face coupée), posé par coupe.js dans le
//    groupe de la souche (caché en vue « Pièces ») ; il porte aussi la « racine » : la moitié avant de la colonne sous
//    la cassure, montrée tant que la carotte n'est pas cassée (la carotte est dessinée entière, pas la souche) ;
//  - matsCarotte : matières soulignées d'un trait orange avec la carotte (MATS_MOB.carotte de coupe.js) : seulement la
//    bande forée du bord (lisse) ; la surface rêche de la cassure n'y est pas (trait orange calculé sur la normale
//    géométrique : une maille rugueuse s'allumerait par plaques), elle copie seulement l'émissif de la carotte ;
//  - dessiner(tex) : textures du roc (coupe-roc.js), une seule fois, à la première ouverture (après carotte.dessiner) ;
//  - maj(etat, TI) : à chaque image (accroche A11) : raccourcit le flanc de la carotte de A_CASSURE (en bas) et pose la
//    cassure à son bout ; règle la racine. Ne lit que etat.casse, etat.levee, etat.e et etat.lgCarotte (la loi de la
//    prise peut changer : cassure brusque ou progressive).
//
// Repère : axe du trou le long de X, fond du trou en x = 0, collet vers −X ; y et z : rayons grossis (× AGRANDI), x en
// vraie longueur (le relief de la cassure est une longueur le long du trou : il n'est pas grossi).
import * as THREE from 'three';
import { TUILE } from './coupe-roc.js';

// Cassure de la carotte : place moyenne le long du trou (bas de la carotte pendant le forage, m ; 3 cm au-dessus du fond
// pour que la souche garde au moins 1 cm partout) et retrait du flanc au-dessus d'elle (m ; plus que le creux le plus
// haut de la surface). Valeurs non validées.
// Le bas du carottier est dessiné allongé 7 fois (ALLONGE de coupe.js : couronne d'environ 35 cm à l'écran) : en vraie
// longueur, la souche et le relief de la cassure n'en faisaient plus que de minces traits à côté. Leurs cotes le long du
// trou sont allongées de LONG (à l'œil, moins que ALLONGE pour garder le jour de 19 mm lisible : valeur non validée).
const LONG = 3;
export const XB_CASSURE = -0.03 * LONG, A_CASSURE = 0.018 * LONG;
// Relief de la cassure de crête à crête (m, le long du trou) : 20 à 30 mm en vrai ; une carotte B cassée à 20° de
// travers en a 13. Valeur non validée (choisie pour que le profil se lise de face), allongée de LONG.
const CRETE = 0.027 * LONG;
// Éclairage du bout cassé, qui tourne le dos au soleil : reflets de la salle (environnement) plus forts que la scène
// (0,25), sans lumière ajoutée. Valeur non validée.
const ENV_CASSURE = 1.1;
// Cassure fraîche : plus claire et plus mate que la surface forée (poudre de cristaux cassés ; granite éclairci de la
// surface forée, éclairci encore de CLAIR_CASSURE). Valeurs non validées.
const CLAIR_CASSURE = 1.12, RUGO_CASSURE = 0.96, BOSSES_CASSURE = 3.2;
// Racine (moitié avant de la colonne sous la cassure) : s'efface sur les 4 premiers millimètres de levée ; revient en
// fondu sur 12 mm de carotte à la reprise, dès que le bout de la carotte a sa bande. Valeurs non validées.
const LEVEE_FONDU = 0.004, REPRISE_FONDU = 0.012, BANDE_MIN = 0.004;

// Trait de contour de la souche sur la face coupée (encre) : largeur (m, vers l'intérieur de la face ; ≈ 3 à 4 px dans la
// vue de François), écart devant le plan de coupe (m) et teinte. Valeurs non validées, à l'œil.
const TRAIT_SOUCHE = 0.0032, JOUR_TRAIT = 0.0006, COUL_TRAIT = 0x1c1917;

export function creerCassure(ctx) {
  const Rc = ctx.R.carotte;
  const pas = () => ctx.pasCarotte; // longueur d'une tuile de granite le long de la carotte (lue à chaque usage)
  const matRoc = ctx.roche.matRoc;
  const basse = ctx.basse ?? ctx.qualite?.niveau === 'basse';

  // ----- surface de la cassure : décalage le long du trou (m, + vers le fond du trou) au point (y, z) ; la même pour le
  // bas de la carotte et le dessus de la souche. Les grandes formes dépendent surtout de y : vus de face, les deux bords
  // du jour sont la même ligne brisée. Formes et tailles à l'œil, non validées.
  const hasard = ctx.alea(29);
  const NB = 16, tab = new Float32Array(NB * NB);
  for (let i = 0; i < tab.length; i++) tab[i] = hasard() * 2 - 1;
  const lisse = (t) => t * t * (3 - 2 * t);
  const bruit = (a, b) => { // bruit de valeurs lissé (a, b en cases)
    const ia = Math.floor(a), ib = Math.floor(b), fa = lisse(a - ia), fb = lisse(b - ib);
    const v = (x, y) => tab[(((y % NB) + NB) % NB) * NB + (((x % NB) + NB) % NB)];
    return (v(ia, ib) * (1 - fa) + v(ia + 1, ib) * fa) * (1 - fb) + (v(ia, ib + 1) * (1 - fa) + v(ia + 1, ib + 1) * fa) * fb;
  };
  const sig = (t) => 1 / (1 + Math.exp(-t));
  const entre = (a, b, t) => { const x = Math.min(1, Math.max(0, (t - a) / (b - a))); return x * x * (3 - 2 * x); };
  function brut(y, z) {
    const u = y / Rc, v = z / Rc;
    const plan = 0.006 * u + 0.0012 * v; // plan penché : 12 mm d'un bord à l'autre
    const marche = 0.009 * sig((u - 0.12 - 0.08 * v) / 0.022); // marche de 9 mm, front presque le long de z, arête vive
    const ressaut = -0.0045 * sig((u + 0.5 + 0.05 * v) / 0.03); // ressaut en sens contraire : le profil va en dents
    // éclat au bord, côté avant : un morceau parti avec la souche (creux au bout de la carotte, bosse sur la souche)
    const de = Math.hypot((u + 0.74) / 0.3, (v - 0.55) / 0.42);
    const eclat = -0.0055 * (1 - entre(0.72, 1, de));
    const onde = 0.0018 * Math.sin(2.7 * u + 0.8) * Math.cos(2.2 * v - 0.5);
    const asp = 0.0016 * bruit((u + 1) * 4.5, (v + 1) * 4.5) + 0.0011 * bruit((u + 1) * 9 + 3.7, (v + 1) * 9 + 1.3); // aspérités
    return plan + marche + ressaut + eclat + onde + asp;
  }
  // centrage et mise à l'échelle : relief de CRETE de crête à crête, centré sur la place moyenne
  let lo = Infinity, hi = -Infinity;
  for (let a = 0; a <= 60; a++) for (let b = 0; b <= 60; b++) {
    const y = (a / 30 - 1) * Rc, z = (b / 30 - 1) * Rc;
    if (y * y + z * z > Rc * Rc) continue;
    const d = brut(y, z); lo = Math.min(lo, d); hi = Math.max(hi, d);
  }
  const ech = CRETE / (hi - lo), mil = (hi + lo) / 2;
  const decal = (y, z) => (brut(y, z) - mil) * ech;
  // creux (couleurs de sommet) : de combien le point est en retrait de ses voisins (m, + : creux vu depuis le bas)
  const retrait = (y, z, H) => (decal(y + H, z) + decal(y - H, z) + decal(y, z + H) + decal(y, z - H)) / 4 - decal(y, z);
  // ombre du relief cuite dans la couleur (le bout cassé tourne le dos au soleil : sans elle, sa forme ne se lit pas) :
  // soleil de la coupe projeté dans le plan de la cassure (DIR_SOLEIL de coupe.js : surtout vers +y et +z)
  const SOL_Y = 0.82, SOL_Z = 0.57;
  /** Teinte d'un point (0,5 à 1,1) : creux assombris, pentes tournées vers le soleil plus claires ; versPlus : surface
   *  tournée vers +X (bas de la carotte) ou −X (dessus de la souche). Valeurs à l'œil, non validées. */
  function teinte(y, z, versPlus) {
    const sg = versPlus ? 1 : -1, h = Rc * 0.012;
    const creux = sg * (retrait(y, z, Rc * 0.04) / 0.0035 + retrait(y, z, Rc * 0.12) / 0.007);
    const gy = (decal(y + h, z) - decal(y - h, z)) / (2 * h), gz = (decal(y, z + h) - decal(y, z - h)) / (2 * h);
    const pente = -sg * (gy * SOL_Y + gz * SOL_Z); // > 0 : pente tournée vers le soleil
    const bord = Math.hypot(y, z) / Rc; // l'arête vive du bord, un peu plus claire (cristaux écrasés)
    return Math.min(1.12, Math.max(0.48, 1 - 0.32 * Math.max(-0.3, Math.min(1, creux)) + 0.3 * Math.max(-1, Math.min(1, pente / 0.5)) + 0.06 * entre(0.9, 1, bord)));
  }

  // ----- maille : rangées à y constant (le profil vu de face est dessiné rangée par rangée), plus serrées au milieu
  // qu'aux bords mais aux points du bord à angles presque égaux ; NZ points par rangée, du bord arrière au bord avant
  const NY = basse ? 44 : 72, NZ = basse ? 18 : 30; // NZ pair (la moitié arrière s'arrête sur z = 0)
  const ys = [], ws = [];
  for (let j = 0; j <= NY; j++) {
    const s = j / NY, y = -Rc * (0.55 * Math.cos(Math.PI * s) + 0.45 * (1 - 2 * s));
    ys.push(y); ws.push(Math.sqrt(Math.max(0, Rc * Rc - y * y)));
  }
  const zDe = (j, i) => -ws[j] + (2 * ws[j] * i) / NZ;
  // coordonnées de texture : longueur parcourue sur la surface, pas la projection sur le plan (y, z) : sur les flancs
  // raides de la marche et du ressaut, le grain projeté s'étirait. u : longueur moyenne parcourue d'une rangée à la
  // suivante (la même pour toute la rangée) ; v : longueur parcourue le long de la rangée, comptée depuis son milieu
  // (z = 0). Intégrer u colonne par colonne (comme avant) cisaillait le motif : chaque colonne passait sur d'autres
  // bosses, l'écart s'accumulait d'un bord à l'autre et le grain s'étirait en traînées vu de trois quarts. Calculées une
  // fois sur toute la maille : les deux faces emboîtées (et la racine) ont le même grain au même point.
  const UA = [], VA = [];
  for (let j = 0; j <= NY; j++) {
    VA.push(new Float32Array(NZ + 1));
    if (j === 0) UA.push(ys[0]);
    else {
      let l = 0;
      for (let i = 0; i <= NZ; i++) l += Math.hypot(ys[j] - ys[j - 1], decal(ys[j], zDe(j, i)) - decal(ys[j - 1], zDe(j - 1, i)));
      UA.push(UA[j - 1] + l / (NZ + 1));
    }
    const m = NZ / 2; // colonne du milieu : z = 0
    for (let i = m + 1; i <= NZ; i++) { const z = zDe(j, i), z0 = zDe(j, i - 1); VA[j][i] = VA[j][i - 1] + Math.hypot(z - z0, decal(ys[j], z) - decal(ys[j], z0)); }
    for (let i = m - 1; i >= 0; i--) { const z = zDe(j, i), z0 = zDe(j, i + 1); VA[j][i] = VA[j][i + 1] - Math.hypot(z - z0, decal(ys[j], z) - decal(ys[j], z0)); }
  }
  /** Surface de la cassure, colonnes i0 à i1 ; x = x0 + decal ; face vers +X (versPlus) ou vers −X. */
  function surface(x0, i0, i1, versPlus) {
    const pos = [], uv = [], col = [], idx = [], nc = i1 - i0 + 1;
    for (let j = 0; j <= NY; j++) for (let i = i0; i <= i1; i++) {
      const y = ys[j], z = zDe(j, i);
      pos.push(x0 + decal(y, z), y, z);
      uv.push(UA[j] / TUILE, VA[j][i] / TUILE); // grain du roc en mètres, le long de la surface (UA, VA)
      const s = teinte(y, z, versPlus);
      col.push(s, s, s);
    }
    for (let j = 0; j < NY; j++) for (let i = 0; i < nc - 1; i++) {
      const a = j * nc + i, b = a + 1, c = a + nc, d = c + 1;
      if (versPlus) idx.push(a, c, b, b, c, d); else idx.push(a, b, c, b, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // sens des faces vérifié au centre (rangée du milieu)
    const n = g.attributes.normal, m = (NY >> 1) * nc + (nc >> 1);
    if ((n.getX(m) > 0) !== versPlus) {
      for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]];
      g.setIndex(idx); g.computeVertexNormals();
    }
    return g;
  }
  // tour du bord : points du bord de la surface, rangée par rangée, côté avant (z = +w, y croissant) puis arrière
  // (z = −w, y décroissant) ; t : angle du cylindre de la carotte (y = −R sin t, z = R cos t), déroulé sans saut
  function tourBord(avant, arriere) {
    const pts = [];
    if (avant) for (let j = 0; j <= NY; j++) pts.push([ys[j], ws[j]]);
    if (arriere) for (let j = avant ? NY - 1 : NY; j >= (avant ? 0 : 0); j--) pts.push([ys[j], -ws[j]]);
    let t0 = null;
    return pts.map(([y, z]) => {
      let t = Math.atan2(-y, z);
      if (t0 != null) { while (t - t0 > Math.PI) t -= 2 * Math.PI; while (t - t0 < -Math.PI) t += 2 * Math.PI; }
      t0 = t;
      return { y, z, t };
    });
  }
  /** Flanc foré entre deux lignes du tour (x de haut et de bas pour chaque point) : uv u = t / 2π, v = x / pas ;
   *  normales vers l'extérieur. jupe : rangée de plus, JUPE au-dessus du haut et un peu en retrait (dans le flanc de la
   *  carotte, cylindre à facettes : sans elle, un fil sombre s'ouvre entre les facettes et la bande ronde). */
  // Avec jupe, le haut de la bande suit aussi les facettes du cylindre de la carotte (ctx.carotteM.cotes côtés, sommets
  // en t = k·2π/cotes) et s'arrondit vers la cassure : sinon son bord rond dépassait des facettes (couture pointillée).
  const JUPE = 0.003, RETRAIT_JUPE = 0.993; // (m ; rayon relatif : moins que le milieu d'une facette)
  const NF = ctx.carotteM.cotes || 0;
  const facette = (t) => { if (!NF) return 1; const a = (2 * Math.PI) / NF, d = ((t % a) + a) % a - a / 2; return Math.cos(a / 2) / Math.cos(d); };
  function flancEntre(pts, xHaut, xBas, vDe, jupe = false) {
    const pos = [], uv = [], nor = [], idx = [], nr = jupe ? 3 : 2;
    for (const p of pts) {
      const xh = xHaut(p), xb = xBas(p), l = Math.hypot(p.y, p.z) || 1, u = p.t / (2 * Math.PI), f = facette(p.t);
      const rangs = jupe ? [[xh - JUPE, RETRAIT_JUPE * f], [xh, f], [xb, 1]] : [[xh, 1], [xb, 1]];
      for (const [x, k] of rangs) { pos.push(x, p.y * k, p.z * k); uv.push(u, vDe(x)); nor.push(0, p.y / l, p.z / l); }
    }
    for (let k = 0; k < pts.length - 1; k++) for (let r = 0; r < nr - 1; r++) {
      const a = nr * k + r;
      idx.push(a, a + 1, a + nr + 1, a, a + nr + 1, a + nr);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    // sens des faces : vers l'extérieur (vérifié sur le premier triangle non plat)
    const p = g.attributes.position, A = new THREE.Vector3(), B = new THREE.Vector3(), C = new THREE.Vector3();
    for (let k = 0; k < idx.length; k += 3) {
      A.fromBufferAttribute(p, idx[k]); B.fromBufferAttribute(p, idx[k + 1]); C.fromBufferAttribute(p, idx[k + 2]);
      const nn = B.sub(A).cross(C.sub(A));
      if (nn.lengthSq() < 1e-14) continue;
      if (nn.y * A.y + nn.z * A.z < 0) for (let q = 0; q < idx.length; q += 3) [idx[q + 1], idx[q + 2]] = [idx[q + 2], idx[q + 1]];
      break;
    }
    g.setIndex(idx);
    return g;
  }

  // ----- matières (toutes créées ici, avant le trait orange de coupe.js et la compilation d'essai ; textures posées par
  // dessiner)
  // surface de la cassure : granite du roc, plus clair, mat, creux assombris
  const optsCassure = { color: new THREE.Color(CLAIR_CASSURE, CLAIR_CASSURE * 0.985, CLAIR_CASSURE * 0.96), roughness: RUGO_CASSURE, bumpScale: BOSSES_CASSURE, vertexColors: true, envMapIntensity: ENV_CASSURE };
  const matCassure = new THREE.MeshStandardMaterial({ ...optsCassure, transparent: true }); // bas de la carotte (suit son opacité)
  const matCassureHaut = new THREE.MeshStandardMaterial({ ...optsCassure, transparent: true }); // haut de la carotte
  const matCassureRacine = new THREE.MeshStandardMaterial({ ...optsCassure, transparent: true }); // dessus de la racine (s'efface)
  const matCassureSouche = new THREE.MeshStandardMaterial({ ...optsCassure }); // dessus de la souche (ne s'efface pas)
  // bande forée du bord (bas et haut de la carotte) et flanc de la racine : la surface forée de la carotte (habillée par
  // dessiner comme ctx.carotteM.matiereFlanc()), motif calé sur celui du flanc de la carotte à chaque image
  const flancSouche = ctx.carotteM.matiereFlanc(); // flanc de la souche : surface forée, fixe
  const matBande = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, transparent: true });
  const matBandeHaut = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, transparent: true });
  const matRacine = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6, transparent: true });
  // fond de la racine (plan x = 0) : roc coupé (comme le roc, motif fixe), s'efface avec elle
  const matRacineFond = new THREE.MeshStandardMaterial({ color: matRoc.color.clone(), roughness: matRoc.roughness, bumpScale: matRoc.bumpScale, transparent: true });
  matRacineFond.clippingPlanes = matRoc.clippingPlanes; // (même tableau : même programme, même plan du collet)

  // trait de contour de la souche : encre sombre, mate ; mêmes options que la face du front de la galerie (coupe.js :
  // MeshStandardMaterial sans texture, transparente, rugosité 1) : même programme, aucun de plus
  const matTrait = new THREE.MeshStandardMaterial({ color: COUL_TRAIT, roughness: 1, metalness: 0, transparent: true });

  // ----- pièces qui montent avec la carotte
  const gBout = surface(A_CASSURE, 0, NZ, true); // bas de la carotte : x local 0 = bout du flanc raccourci
  const tour = tourBord(true, true);
  const gBande = flancEntre(tour, () => 0, (p) => A_CASSURE + decal(p.y, p.z), (x) => x / pas(), true);
  const bout = new THREE.Mesh(gBout, matCassure);
  const bande = new THREE.Mesh(gBande, matBande);
  const groupeBas = new THREE.Group();
  groupeBas.add(bande, bout);
  // haut de la carotte (cassure de la passe précédente : l'ancienne souche, montée dans le tube) : mêmes géométries,
  // retournées (x local vers le collet ; three retourne le sens des faces d'un objet à échelle négative)
  const boutHaut = new THREE.Mesh(gBout, matCassureHaut);
  const bandeHaut = new THREE.Mesh(gBande, matBandeHaut);
  const groupeHaut = new THREE.Group();
  groupeHaut.add(bandeHaut, boutHaut);
  groupeHaut.scale.x = -1;
  const carotte = new THREE.Group();
  carotte.add(groupeBas, groupeHaut);
  for (const o of [carotte, bout, bande, boutHaut, bandeHaut]) o.userData.piece = 'carotte';

  // ----- pièces fixes dans le roc (groupe souche)
  const iMil = NZ / 2;
  const gSouche = surface(XB_CASSURE, 0, iMil, false); // dessus de la souche, moitié arrière (z ≤ 0)
  const dessus = new THREE.Mesh(gSouche, matCassureSouche);
  const tourArr = tourBord(false, true);
  const flanc = new THREE.Mesh(flancEntre(tourArr, (p) => XB_CASSURE + decal(p.y, p.z), () => 0, (x) => x / pas()), flancSouche);
  // face coupée (plan z = 0) : le roc, comme la coupe du fond du trou à côté (mêmes coordonnées de texture)
  const coupe = (() => {
    const pos = [], uv = [], idx = [];
    for (let j = 0; j <= NY; j++) {
      const y = ys[j], x = XB_CASSURE + decal(y, 0);
      pos.push(x, y, 0, 0, y, 0);
      uv.push(x / TUILE, y / TUILE, 0, y / TUILE);
    }
    for (let k = 0; k < NY; k++) { const a = 2 * k; idx.push(a, a + 2, a + 3, a, a + 3, a + 1); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (g.attributes.normal.getZ(0) < 0) { for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
    return new THREE.Mesh(g, matRoc);
  })();
  // trait de contour de la souche sur la face coupée (encre de dessin technique, comme les tranches des pièces,
  // coupe-tranches.js) : le long de son flanc foré (y = ±R carotte, du fond du trou au dessus cassé) et de son dessus
  // cassé ; pas au pied (x = 0), où la souche tient au roc. Ruban de TRAIT_SOUCHE de large, tout entier dans la face
  // coupée (vers l'intérieur) : pendant le forage, la racine le couvre ; posé JOUR_TRAIT devant le plan z = 0.
  const contour = (() => {
    const pts = [[0, -Rc]];
    for (let j = 0; j <= NY; j++) pts.push([XB_CASSURE + decal(ys[j], 0), ys[j]]);
    pts.push([0, Rc]);
    // normale vers l'intérieur de la face (à droite du sens de parcours), en onglet aux coins (bornée)
    const nrm = (a, b) => { const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; return [dy / l, -dx / l]; };
    const pos = [], idx = [];
    for (let k = 0; k < pts.length; k++) {
      const n0 = k > 0 ? nrm(pts[k - 1], pts[k]) : null, n1 = k < pts.length - 1 ? nrm(pts[k], pts[k + 1]) : null;
      let nx, ny;
      if (n0 && n1) {
        const sx = n0[0] + n1[0], sy = n0[1] + n1[1], l = Math.hypot(sx, sy) || 1;
        const c = Math.max(0.35, (sx / l) * n1[0] + (sy / l) * n1[1]); // (onglet borné : ≤ 1 / 0,35 fois la largeur)
        nx = sx / l / c; ny = sy / l / c;
      } else [nx, ny] = n0 || n1;
      const [x, y] = pts[k];
      pos.push(x, y, JOUR_TRAIT, x + nx * TRAIT_SOUCHE, y + ny * TRAIT_SOUCHE, JOUR_TRAIT);
    }
    for (let k = 0; k < pts.length - 1; k++) { const a = 2 * k; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (g.attributes.normal.getZ(0) < 0) { for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
    return new THREE.Mesh(g, matTrait);
  })();
  // racine : moitié avant (z ≥ 0) de la colonne sous la cassure, jusqu'au fond du trou ; dessus cassé (montré seulement
  // pendant qu'elle s'efface), flanc foré, fond plat en x = 0 (roc coupé)
  const tourAv = tourBord(true, false);
  const racineFlanc = new THREE.Mesh(flancEntre(tourAv, (p) => XB_CASSURE + decal(p.y, p.z), () => 0, (x) => x / pas()), matRacine);
  const racineDessus = new THREE.Mesh(surface(XB_CASSURE, iMil, NZ, false), matCassureRacine);
  const racineFond = (() => {
    const pos = [0, 0, 0], uv = [0, 0], idx = [];
    for (const p of tourAv) { pos.push(0, p.y, p.z); uv.push(p.z / TUILE, p.y / TUILE); }
    for (let k = 1; k < tourAv.length; k++) idx.push(0, k, k + 1);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    if (g.attributes.normal.getX(0) < 0) { for (let k = 0; k < idx.length; k += 3) [idx[k + 1], idx[k + 2]] = [idx[k + 2], idx[k + 1]]; g.setIndex(idx); g.computeVertexNormals(); }
    return new THREE.Mesh(g, matRacineFond);
  })();
  const racine = new THREE.Group();
  racine.add(racineFlanc, racineDessus, racineFond);
  const souche = new THREE.Group();
  souche.add(dessus, flanc, coupe, contour, racine);

  // ----- motif foré calé sur le flanc de la carotte : la bande et la racine continuent le motif du flanc (même
  // transformation de texture le long du trou), lu juste avant de les dessiner (après coupe-carotte.js, quelle que soit
  // sa convention de calage)
  let cRef = null; // carotte du tube plein (TI.carotte)
  const xFinFlanc = { bas: 0, haut: 0 }; // bout du flanc raccourci, repère du trou (bas) et repère du tube (haut)
  /** Transformation de texture de mp (bande ou racine) : texture = rep × (x / pas) + dec le long du trou, à partir du
   *  point x0 (m, dans le repère de la pièce) où le flanc de la carotte finit ; sens : +1 vers le fond, −1 vers le collet. */
  function caler(mp, x0, versBas) {
    const c = cRef, mc = c?.material?.map;
    if (!mp.map || !c) return;
    const lg = Math.max(1e-4, c.scale.x);
    let rx = 1, ox = 0, ry, yBout;
    if (mc) {
      rx = mc.repeat.x; ox = mc.offset.x;
      ry = mc.repeat.y / lg; // texture par mètre de carotte
      yBout = versBas ? mc.repeat.y + mc.offset.y : mc.offset.y; // texture au bout (cylindre : v = 1 en bas, 0 en haut)
    } else { ry = 1 / pas(); yBout = versBas ? lg / pas() : 0; }
    const s = versBas ? 1 : -1;
    for (const t of [mp.map, mp.bumpMap, mp.normalMap, mp.roughnessMap]) {
      if (!t) continue;
      t.repeat.set(rx, s * ry * pas());
      t.offset.set(ox, yBout - s * ry * x0);
    }
  }
  bande.onBeforeRender = () => caler(matBande, 0, true);
  bandeHaut.onBeforeRender = () => caler(matBandeHaut, 0, false);
  racineFlanc.onBeforeRender = () => caler(matRacine, xFinFlanc.bas, true);

  /** Matière mp habillée comme la surface forée de la carotte (ctx.carotteM.matiereFlanc(), déjà habillée par
   *  carotte.dessiner) : textures clonées (images partagées), mêmes réglages ; garde son propre trait orange. */
  function commeFlanc(mp) {
    const f = flancSouche;
    for (const k of ['map', 'bumpMap', 'normalMap', 'roughnessMap']) { if (mp[k]) mp[k].dispose(); mp[k] = f[k] ? f[k].clone() : null; }
    mp.color.copy(f.color); mp.roughness = f.roughness; mp.metalness = f.metalness; mp.bumpScale = f.bumpScale;
    if (f.normalScale) mp.normalScale.copy(f.normalScale);
    mp.envMap = f.envMap; mp.envMapIntensity = f.envMapIntensity;
    mp.needsUpdate = true;
  }
  function dessiner(tex) {
    // cassure : le granite éclairci de la surface forée (coupe-carotte.js : même roche, même grain ; la carotte, plus
    // claire que le roc, ne doit pas avoir un bout plus sombre que son flanc), encore éclairci par la couleur de la
    // matière et mat ; motif fixe (clone : ne défile pas avec le roc), grain en mètres (uv = y / TUILE, z / TUILE)
    const carteCassure = ctx.carotteM.carteClaire?.() || tex.carte;
    for (const m of [matCassure, matCassureHaut, matCassureRacine, matCassureSouche]) {
      m.map = carteCassure.clone(); m.map.repeat.set(1, 1); m.map.offset.set(0, 0);
      m.bumpMap = tex.relief.clone(); m.bumpMap.repeat.set(1, 1); m.bumpMap.offset.set(0, 0);
      m.envMap = ctx.environnement || null;
      m.needsUpdate = true;
    }
    for (const m of [matBande, matBandeHaut, matRacine]) commeFlanc(m);
    // fond de la racine : roc coupé, motif fixe
    matRacineFond.map = tex.carte.clone(); matRacineFond.bumpMap = tex.relief.clone();
    for (const t of [matRacineFond.map, matRacineFond.bumpMap]) { t.repeat.set(1, 1); t.offset.set(0, 0); }
    matRacineFond.needsUpdate = true;
  }

  function maj(etat, TI) {
    const c = TI.carotte;
    cRef = c;
    const lg = c.scale.x; // longueur avant le raccourci (= etat.lgCarotte)
    const ouverte = etat.casse > 0 || etat.levee > 0 || etat.e > 0.01; // cassée (ou vue « Pièces ») : le bout se montre
    const montre = TI.g.visible && c.visible && lg > (ouverte ? 2 * A_CASSURE : A_CASSURE + BANDE_MIN);
    groupeBas.visible = montre;
    bout.visible = montre && ouverte; // avant la cassure, la surface est cachée dans la colonne (bande + racine)
    if (montre) {
      c.scale.x -= A_CASSURE;
      groupeBas.position.set(c.position.x + c.scale.x, c.position.y, 0);
    }
    xFinFlanc.bas = TI.g.position.x + c.position.x + c.scale.x;
    // haut de la carotte : cassure de la passe précédente, dès que la carotte est assez longue (volet 2)
    const haut = TI.g.visible && c.visible && c.scale.x > 3 * A_CASSURE;
    groupeHaut.visible = haut;
    if (haut) {
      c.position.x += A_CASSURE; c.scale.x -= A_CASSURE;
      groupeHaut.position.set(c.position.x, c.position.y, 0);
    }
    // disques du cylindre de la carotte cachés sous les bouts cassés (coupe-carotte.js : flanc, haut, bas)
    const gc = c.geometry, nF = gc.userData.nFlanc;
    if (nF) gc.setDrawRange(0, montre ? (haut ? nF : nF + gc.userData.nHaut) : Infinity);
    // la bande et la surface suivent la carotte : opacité, émissif (nom, mouvement) ; le trait orange : la bande seule
    const m = c.material;
    for (const mp of [matCassure, matCassureHaut, matBande, matBandeHaut]) {
      mp.opacity = m.opacity;
      mp.emissive.copy(m.emissive); mp.emissiveIntensity = m.emissiveIntensity;
    }
    // racine : là tant que la carotte n'est pas cassée ; s'efface quand la carotte monte, revient à la reprise
    const fondu = Math.min(1, Math.max(0, (lg - A_CASSURE - BANDE_MIN) / REPRISE_FONDU));
    const op = montre || !ouverte ? lisse(fondu) * (1 - Math.min(1, Math.max(0, etat.levee / LEVEE_FONDU))) * (1 - Math.min(1, etat.e * 100)) : 0;
    racine.visible = op > 0.005;
    racineDessus.visible = ouverte; // (avant la cassure, le dessus est caché dans la colonne)
    for (const mp of [matRacine, matCassureRacine, matRacineFond]) mp.opacity = op;
    matRacineFond.opacity = op * (etat.voileRoc ?? 1); // (roche en voile, vue « Transparence »)
    matRacineFond.depthWrite = !(etat.voileRoc < 1);
    for (const mp of [matRacine, matCassureRacine]) { mp.emissive.copy(m.emissive); mp.emissiveIntensity = m.emissiveIntensity; }
    // dessus de la souche : caché dans la colonne tant que la racine et la bande la ferment
    dessus.visible = !(op > 0.999 && montre && !ouverte);
  }
  function liberer() {
    for (const o of [bout, bande, dessus, flanc, coupe, contour, racineFlanc, racineDessus, racineFond]) o.geometry.dispose();
    for (const mp of [matCassure, matCassureHaut, matCassureRacine, matCassureSouche, matBande, matBandeHaut, matRacine, matRacineFond, matTrait]) {
      for (const k of ['map', 'bumpMap', 'normalMap', 'roughnessMap']) mp[k]?.dispose();
      mp.dispose();
    }
  }
  return { carotte, souche, matsCarotte: [matBande, matBandeHaut], dessiner, maj, liberer };
}
