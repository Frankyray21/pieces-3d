// Vidage du tube intérieur plein à la table à carottes (core table), pendant le forage de la passe suivante
// (STM-1500). Tout ce qui sert est dans le décor de la place de travail (place-travail.glb) : la caisse à carottes
// (core box) posée sur la table, la bracket en Y sur le coffre rouge, les deux clés à tube pendues au panneau et les
// blocs de profondeur (depth blocks). Rien n'est ajouté au décor : le marteau à carotte (core knocker) et les blocs,
// posés là où va la carotte, sont seulement rangés à côté (rangées C9 et C1) ; seuls la carotte de la course, le tube,
// sa tête (backend) et les gestes sont animés.
//
// Séquence, d'après le formateur (19 déc. 2026) : « on dévisse la backend et on met le tube sur la bracket prévue à cet
// effet sur le coffre ; pas besoin de remettre en ordre, la roche qui est après la backend est déjà dans le bon ordre » ;
// la carotte sort par gravité (pas au marteau) ; le boîtier d'arrache-carotte (core lifter case) reste en place ;
// l'arrache-carotte n'est changé que s'il est usé ; un bloc de profondeur à chaque course ; jamais de tube au-dessus de
// la tête (plus de 45 kg, 100 lb). La backend est dévissée sur la bracket (sur la table, elle serait au-dessus de
// l'escalier, hors de portée) :
//   1. le tube plein est déjà couché dans la bracket, posé là pendant la remontée (stm-1500.js) : en pente, la tête en
//      bas sur la caisse, le haut dans le creux du Y ;
//   2. l'aide-foreur quitte la porte de la clôture (il est dehors : l'enceinte reste fermée pendant le forage) et vient
//      devant les deux clés à tube du panneau ;
//   3. il prend les deux clés à tube au panneau : une retient le tube, l'autre décolle la tête (backend) ; il les
//      raccroche (outils rangés), finit de dévisser la tête à la main et la pose dans la rangée avant (C9) ;
//   4. il fait glisser le tube vers le bas dans la bracket, jusqu'à ce que le bout ouvert touche le bout droit de la
//      rangée C2 : la carotte glisse par gravité et se couche dans la rangée (la moins profonde va au bout gauche, la
//      caisse se lit de gauche à droite, rangée du haut d'abord) ; il passe le bout ouvert à la rangée C3 pour l'autre
//      moitié ;
//   5. il remonte le tube dans la bracket et pose le bloc de profondeur au bout droit de C3 (après le roc le plus
//      profond) ;
//   6. il revisse la tête à la main, puis la serre avec les deux clés (une retient la tête, l'autre tourne le tube) et
//      les raccroche ;
//   7. il ressort le haut du tube de la bracket, le passe devant le coffre et le couche au bord avant de la caisse (la
//      lance au-dessus du palier de l'escalier, devant sa rampe ; option affine, STM-1500 : en biais sur la caisse, voir
//      L_ATT) : c'est le tube vide du prochain cycle (stm-1500.js, poserRecup). Il retourne surveiller la foreuse.
// Durées, angles, chemins et prises des mains : valeurs d'aspect, non validées. Filets à droite : on dévisse la tête
// en la tournant dans le sens positif autour de l'axe qui sort du tube vers la tête (vu du bout de la lance, dans le
// sens inverse des aiguilles d'une montre).
import * as THREE from 'three';
import { Y_HANCHE, PORT, mainPortage, autourDuTube } from './portage-hanche.js';
import { complementPose, prendrePar, premierPas } from './personnage.js';
import { creerCles, tourManche, Y_MANCHE, DIR_SABOT } from './cles-tube.js';
import { R as R_CLE, APPROCHE, LEVE } from '../models/cle-a-tube/index.js';

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const mix = (a, b, k) => a + (b - a) * k;
const borne = (k) => Math.max(0, Math.min(1, k));

// Caisse posée sur la table (mesurée dans le décor, repère de la simulation) : fond des rangées à y 1,056, dessus des
// séparations à 1,104-1,108 ; rangées de 1,476 m de long (x −7,336 → −5,860), au pas de 0,06 m. Au départ, les
// rangées C1 (marteau et blocs), C2, C3 et C9 (devant) sont vides ; C4 à C7 sont pleines, C8 à moitié.
const FOND = 1.056, X_G = -7.336, X_D = -5.86;
const Z_C1 = -2.078, Z_C2 = -2.018, Z_C3 = -1.958, Z_C7 = -1.694, Z_C9 = -1.566;
const R_CAROTTE = 0.0365 / 2; // carotte BQ : 36,5 mm (coupe.js, DIAM.BQ.carotte)
const BLOC = 0.022; // place du bloc de profondeur au bout de la course (x)
const Z_A = -1.32; // l'aide-foreur devant la table (sol)
const X_MIN = -7.28; // bout gauche de la table : l'escalier commence juste après
// Bracket en Y sur le coffre rouge (partie du maillage Mesh_3 du décor) : axe d'un tube couché dans son creux
// (creux à y 2,019, z −2,20 ; plaque à x −4,79…−4,76 ; bras jusqu'à 2,148 m)
const CREUX = new THREE.Vector3(-4.775, 2.04, -2.2);
// Tube en pente sur la bracket (bout de la lance sur la caisse) et chemin de la bracket à la place du tube vide,
// couché au bord avant de la caisse (z −1,52) : sa lance dépasse au-dessus du palier de l'escalier, devant la main
// courante (z −1,57…−1,62) et devant le poteau de la rampe (z −1,60…−1,70), son bout avant s'arrête avant le coffre
// rouge (x −4,92). Entre les deux, la lance glisse sur la caisse et le haut du tube passe au-dessus du devant en pente
// du coffre (1,3-1,4 m de haut au bord avant), puis il se dresse au-dessus du coffre pour passer par-dessus le bras
// avant de la bracket. Chemin essayé contre le décor (essais collision2.cjs, collision-vidage.cjs).
const Y_LANCE = 1.16; // bout de la lance glissé sur la caisse
const X_BRACKET = -6.3; // bout de la lance quand le tube est sur la bracket (sur la caisse, pente ≈ 30°)
const X_AV = -8.84, Y_AV = 1.13, Z_AV = -1.52; // lance du tube vide couché au bord avant de la caisse
const A_DRESSE = 40 * Math.PI / 180; // pente du tube dressé au-dessus du coffre
// lance du tube couché sur la bracket : entre les rangées C2 et C3 ; le bas du tube passe devant les clés à tube
// pendues au panneau (z −2,08) et devant le panneau du bout de la table ; plus à pic, le bout avant toucherait le
// grillage de la paroi (z −2,5)
const L_BRACKET = new THREE.Vector3(X_BRACKET, Y_LANCE, -1.98);
const AU_DESSUS = new THREE.Vector3(-4.775, 2.26, -2.17); // au-dessus du creux : le tube passe par-dessus le bras avant
// bout ouvert du tube (tête enlevée) au bout droit des rangées C2 et C3, la carotte glisse dans la rangée
const Y_BOUCHE = 1.108 + 0.022;
// bouche au bout droit de C2 ; sur C3 (plus près de l'aide-foreur), le tube penche davantage vers la paroi : sa bouche
// reste 9 cm plus à gauche, sinon son haut frôle le grillage de la paroi de la galerie (z −2,49)
const E_C2 = new THREE.Vector3(X_D + 0.015, Y_BOUCHE, Z_C2), E_C3 = new THREE.Vector3(X_D - 0.09, Y_BOUCHE, Z_C3);
const X_FIN3 = E_C3.x - 0.015; // bout droit de la course dans C3 (le bloc de profondeur y finit)
const P_C9 = new THREE.Vector3(-6.02, FOND + 0.024, Z_C9); // tête posée dans la rangée avant (son joint, lance vers −x)
// (option recul, STM-1500) La carotte ne remonte pas seule une rangée plate : la bouche part du plus à gauche possible,
// la carotte sort par gravité et il recule le tube (qui glisse dans le Y) ; chaque morceau reste où il tombe. Plus à
// gauche que XS_C2 / XS_C3, le tube qui va au creux du Y touche les manches des clés pendues au panneau (et, en C2, le
// panneau du bout de la table) : il y pousse d'abord le train de la main, par courtes poussées, jusqu'au bout gauche
// (essais rangees.cjs, limite.cjs : marge 5 mm). Aucune rangée libre ne permet un recul sur toute sa longueur (C9 :
// le haut du tube touche la paroi dès x −6,7 ; C4 à C8 : carotte du décor). Valeurs non validées.
const XS_C2 = -6.06, XS_C3 = -6.645, POUSSE = 0.25; // bouche au départ ; longueur d'une poussée (m)
// tête posée sur le bout droit de la table, entre la caisse et le bord (bande libre x −5,86…−5,78, dessus à 1,049),
// pas dans une rangée de la caisse : la lance vers la paroi (pointe à 8 cm des clés pendues, à leur droite ; essai
// tete.cjs), le joint au bord avant de la table, rien qui dépasse vers son ventre (6e vague ; avant : lance vers lui)
const P_TABLE = new THREE.Vector3(-5.82, 1.049 + 0.024, -1.545);
const Z_C8 = Z_C9 - 0.06; // rangée C8 : sa moitié droite est vide (les blocs de profondeur y sont rangés)
// Clés à tube en prise (7e vague b ; valeurs d'aspect, non validées) : manches vers l'aide-foreur ; BETA[s][i] : manche de
// la clé i sous l'horizontale (rad) au début de l'effort, séquence s (0 : décoller, 1 : serrer). Le joint est à 1,2-1,3 m du
// plancher, juste sous l'épaule : la clé qui travaille part de la poitrine et descend de COURSE vers la ceinture, loin du
// visage ; l'autre retient, plus haut (0) ou plus bas (1) : mains à 0,28 m ou plus l'une de l'autre.
const RAD_ = Math.PI / 180;
const BETA = [[-5 * RAD_, 20 * RAD_], [5 * RAD_, 33 * RAD_]], COURSE = 25 * RAD_, D_CLE = 0.2;
// Prises de la main sur la clé (x dans le repère de l'outil, cles-tube.js) : au panneau, sur le manche au-dessus du
// tube (P_HAUT[i] ; option affine : la droite plus haut, son avant-bras passe à 15 cm au moins du tube posé ; sinon
// P_HAUT0) ; portée le long de la cuisse comme elle est prise, tête en bas, sans la retourner (P_COL) ; pour appuyer, au bout du manche
// (P_BOUT).
const P_HAUT = [-0.29, -0.335], P_HAUT0 = [-0.29, -0.29], P_COL = -0.27, P_BOUT = -0.42, P_POSE = -0.38;
// Le tube posé sur la bracket passe devant les clés pendues (4 cm) : chaque clé est soulevée de son clou, glissée le
// long du panneau à gauche de la lance (X_SORT), puis tirée au-dessus de la caisse (Z_SORT) ; à l'inverse pour la
// raccrocher. Clé 0 (gauche, main gauche) : sur la tête ; clé 1 (droite, main droite) : sur le tube.
// (option recul) manche moins relevé que dans le catalogue (LEVE) quand la clé coiffe le tube (LEVE_TETE : clé de la tête au
// serrage, son crochet passe alors à côté du tube) : la main reste sous l'épaule ;
// biais le plus grand de la main sur le manche (sinus) ; au joint : biais (rad) et sens de la paume (rad ; 0 : vers le
// bas, π/2 : vers l'intérieur) de chaque main. Valeurs d'aspect, non validées.
const LEVE_BAS = 4, LEVE_TETE = 15, BIAIS_CLE = 0.94, BI_CLE = [-1.05, -1.25], PAUME_CLE = [60 * RAD_, 90 * RAD_];
const X_SORT = -6.39, Z_SORT = -1.8;
// Clés : temps (s) depuis le début de la séquence. UNE CLÉ À LA FOIS (7e vague b). pr[i] : retrait du panneau de la clé i
// (main qui part, arrive, soulevée, glissée, tirée, descendue le long de la cuisse) ; recule : il va devant le joint ;
// monte → bas : clés posées sur le tube, mâchoires refermées, main glissée au bout du manche, tirée vers le bas, clés
// ouvertes, ôtées et redescendues ; avance : il revient devant le panneau ; rp[i] : remise au panneau (ordre inverse).
const K = { pr: [[0.8, 1.4, 1.65, 2.35, 2.85, 3.6], [3.4, 4.1, 4.35, 5.3, 5.8, 6.6]], recule: [6.4, 7.8], monte: 7.6,
  approche: 8.6, contact: 8.95, ferme: 9.2, bout: 9.6, force: 10.9, ouvre: 11.2, recul: 11.45, col: 11.75, bas: 12.4,
  avance: [12.2, 13.4], rp: [[16.1, 16.95, 17.35, 18.0, 18.2, 18.6], [13.3, 14.15, 14.6, 15.5, 15.75, 16.3]], fin: 18.6 };
// Chronologie (s, temps du vidage) ; voir l'en-tête. table : devant le panneau ; cles : décollage aux clés ;
// dev0 → devisse : tête dévissée à la main, par quarts de tour (option recul) ; tire : tête sortie du filet (la carotte vient au bout du
// tube) ; pose : tête dans C9 ; desc0 → desc : bouche descendue au bout de C2 ; c2, chg, c3 :
// carotte dans C2, bouche à C3, carotte dans C3 ; monte : tube remonté ; bloc ; reprend → vis : tête revissée ;
// cles2 : serrage ; retour0 → pose2 : tube sorti de la bracket et couché au bord de la caisse ; revisse → fin :
// retour à la porte.
const V = { table: 3.6, cles: 3.9 };
// départ de la porte (option affine) : il se tourne d'abord vers son chemin, presque sur place (T_TOUR), puis marche ;
// vitesse montée et descendue en douceur (part R_MARCHE du trajet à chaque bout). Valeurs non validées.
const T_TOUR = 2.0, R_MARCHE = 0.25, F_T = 0.35; // (7e vague b : demi-tour de 165° en 2 s au lieu de 0,7, à petits pas)
const ARRIVE = 1.3; // (affine) il finit d'arriver pendant que sa main gauche monte vers la clé (K.pr[0])
/** Avancement (0 → 1) d'une marche de durée 1 à vitesse en trapèze arrondi. */
function marche(x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const r = R_MARCHE, v = 1 / (1 - r), P = (u) => u * u * u - u * u * u * u / 2;
  if (x < r) return v * r * P(x / r);
  if (x > 1 - r) return 1 - v * r * P((1 - x) / r);
  return v * (r / 2 + x - r);
}
{
  const b = V.cles + K.fin + 1.0; // fin des clés, puis devant le joint
  Object.assign(V, { dev0: b, devisse: b + 5.75, tire: b + 6.15, pose: b + 7.6, desc0: b + 8.8, desc: b + 10.6,
    c2: b + 16.0, chg: b + 17.4, c3: b + 22.4, monte: b + 24.0, bloc0: b + 24.0, bloc: b + 26.7, reprend: b + 26.7,
    vis0: b + 29.0, vis: b + 35.5 });
  V.cles2 = V.vis + 1.2;
  // fin du vidage (tube ressorti de la bracket, retour à la porte) : mêmes écarts qu'avant, après le serrage
  const r0 = V.cles2 + K.fin + 1.1;
  Object.assign(V, { retour0: r0, retire: r0 + 2.4, glisse2: r0 + 7.8, pose2: r0 + 9.0, lache2: r0 + 9.6, revisse: r0 + 9.8, fin: r0 + 13.8 });
}
// parts du chemin place couchée → bracket (k) : soulevé, glissé vers le coffre, dressé, couché dans la bracket
const K_PLAT = 0.1, K_COULE = 0.6, K_DRESSE = 0.75;

// Pose par bascule (option bascule : STM-1500). Le creux du Y est à 1,81 m du plancher, au-dessus de l'épaule ; entre
// la table et le coffre, le plancher est pris (chaudières, poste de secours) et la paroi (z −2,49) arrête le haut d'un
// tube dressé : on ne peut pas y poser le bout au plancher. L'aide-foreur fait donc basculer le tube contre sa hanche,
// dans l'allée : le bout de la lance descend au plancher, le haut monte devant le creux ; il l'enfile dans l'encoche
// (le tube repose sur le plancher et sur le Y), puis, genoux pliés, monte le bout de la lance sur la caisse et le glisse
// à sa place. Avancement s : −1 couché à sa place d'attente, −0,5 à la hanche devant elle, 0 à la hanche devant le
// coffre (C_HANCHE_TABLE), 1 basculé (lance au plancher, haut devant l'encoche), 2 enfilé, 3 lance sur la caisse,
// 4 posé dans la bracket. Valeurs non validées (essais : dessin.cjs, contre le décor).
export const C_HANCHE_TABLE = new THREE.Vector3(-5.95, Y_HANCHE, -0.92); // centre du tube à la hanche, avant la bascule
const CAP_BASCULE = 40 * Math.PI / 180; // tube basculé, vu de dessus : de +x vers −z (le haut vers le creux)
const E_AV = 0.08, E_DANS = 0.3; // bout avant devant l'encoche, puis enfilé au-delà
const S_LEVE = 2.3; // de s = 2 à S_LEVE, le tube repose (plancher et Y) : l'aide-foreur va de son milieu à la lance
// lance soulevée du plancher : vers la gauche d'abord (le haut du tube reste devant la paroi), au-dessus du tube vide
// et du marteau (elle redescend avant de reculer : le tube passe devant le coin de la tablette des clés, puis dessous),
// puis posée sur la caisse (dernier point) et glissée jusqu'à sa place sur la bracket
const W_LANCE0 = [[-7.15, 0.55, -0.5], [-7.42, 0.95, -0.8], [-7.45, 1.32, -1.25], [-7.32, 1.39, -1.5], [-7.1, 1.31, -1.6], [-6.8, 1.18, -1.82], [-6.55, 1.165, -1.95]]
  .map(([x, y, z]) => new THREE.Vector3(x, y, z));
// (affine, STM-1500) lance levée à hauteur de hanche, près du corps : le tube vide n'est plus au bord de la caisse ;
// à gauche d'abord (le haut reste devant la paroi), au-dessus du marteau (C7), puis posée derrière le tube vide qui
// attend en biais (valeurs non validées ; chemin essayé contre le décor et le tube vide au pas 0,002 : verif.mjs)
const W_LANCE = [[-7.1, 0.5, -0.55], [-7.32, 0.85, -0.85], [-7.42, 1.17, -1.2], [-7.27, 1.29, -1.48], [-7.05, 1.3, -1.62], [-6.82, 1.24, -1.8], [-6.55, 1.17, -1.95]]
  .map(([x, y, z]) => new THREE.Vector3(x, y, z));
// Place d'attente du tube vide (affine, STM-1500) : couché en biais sur la caisse, la lance au bout gauche de la caisse
// (à droite de sa planche de bout), le bout avant devant le coffre rouge (z ≥ −1,37) ; rien au-dessus de l'escalier
// ni au bord avant de la caisse (passage de la lance du tube plein). Il repose sur les séparations et la planche de bout
// droite de la caisse ; son centre de gravité est du côté de la tête (backend), sur la caisse. Valeurs non validées
// (essais : place.cjs contre le décor).
const L_ATT = new THREE.Vector3(-7.36, 1.14, -1.97), U_ATT = new THREE.Vector3(3.46, 0, 0.85).normalize();
// (option attente, 6e vague) Place plus sûre : le tube vide attend couché sur la caisse, presque parallèle à son bord,
// la lance à 0,2 m au-delà du bout gauche de la table (au fond, devant la pile de caisses vides, pas au-dessus de
// l'escalier), le bout avant longeant le devant en pente du coffre rouge à 2 cm près. La place en biais faisait sortir
// le bout avant de 0,2 m de plus vers l'allée, devant le coffre (z −1,12) ; ici il reste contre le coffre (z −1,37 BQ,
// −1,34 NQ) : à 0,65 m au moins du chemin de l'aide-foreur. Milieu du tube au bout de la table, centre de gravité plus
// à gauche (tête plus lourde) : sur la caisse. Aucune place du décor ne garde tout le tube sur la table (table de
// 1,64 m ; à gauche, l'escalier et la rampe ; au fond, le panneau, les clés, la bracket ; à droite, le coffre). Valeurs non
// validées (essais cand.mjs, chaine.mjs : décor, tube plein pendant la bascule, prise, marteau).
const L_ATT2 = new THREE.Vector3(-7.56, 1.14, -2.0), U_ATT2 = new THREE.Vector3(2.71, 0, 0.485).normalize();
const Y_ATT_HAUT = 1.33; // tube vide soulevé au-dessus du marteau (C7, jusqu'à 1,27 m) quand il le pose ou le prend

/**
 * @param {THREE.Object3D} groupe  décor (place de travail)
 * @param {object} o  { rTube (rayon du tube intérieur), longueur (tube avec sa tête), lTete (tête), q0 (place dehors,
 *   devant la porte), cap0 (cap à cette place), rCarotte (rayon de la carotte : BQ par défaut, NQ pour la DR1500-U),
 *   zHaut (z minimal du haut du tube qui se couche dans la bracket, devant le grillage de la paroi : sans limite par
 *   défaut ; tube NQ plus long de la DR1500-U), xLance (x de la lance du tube couché au bord de la caisse : X_AV par
 *   défaut ; plus à gauche pour un tube plus long, dont le bout resterait devant la bracket), bascule (pose dans la
 *   bracket par bascule, voir C_HANCHE_TABLE et poseBascule ; sinon l'ancien chemin couché, glissé, dressé), pasTige
 *   (longueur d'une tige : profondeur écrite sur le bloc, (tige − 1) × pasTige, comme stm-1500.js la compte), affine
 *   (gestes affinés, STM-1500 : départ tourné puis marché, prises des clés hautes, mains ouvertes d'une prise à l'autre,
 *   morceaux de carotte qui ne basculent qu'une fois sortis ; sinon les gestes d'avant), wLance (points du chemin de
 *   la lance montée sur la caisse, par bascule : W_LANCE par défaut ; tube NQ de la DR1500-U), dDesc (sans
 *   recul : prise de la main droite qui descend le tube, au-dessus du joint, 0,25 m), recul (STM-1500 : tête posée sur le bout de la table, bouche partie du plus à gauche possible, train poussé puis tube
 *   reculé, main droite sur le tube sans tête jusqu'au revissage ; voir XS_C2 ; sinon les gestes d'avant), xsRangees
 *   (recul : x de départ de la bouche dans C2 et C3, XS_C2 et XS_C3 par défaut ; tube NQ plus gros de la DR1500-U), pTable
 *   (recul : joint de la tête posée sur le bout de la table, P_TABLE par défaut ; null : dans la rangée avant C9, comme
 *   sans recul), fb (parts de la fin du vidage
 *   par bascule, voir FB ; remplace celles données), dLance (bassin → prises quand il soulève la lance du plancher ;
 *   0,55 m affiné, 0,58 sinon, par défaut), attente (affine : true, tube vide couché le long du coffre, voir L_ATT2 ; sinon
 *   en biais sur la caisse, L_ATT), ecartSeaux (places WK et PK du vidage reculées des chaudières, m : 0 par défaut) }
 */
export function creerVidage(groupe, { rTube, longueur, lTete, q0, cap0, rCarotte = R_CAROTTE, zHaut = -Infinity, xLance = X_AV, bascule = false, pasTige = 3.048, affine = false, wLance = affine ? W_LANCE : W_LANCE0, recul = false, zMarteau = Z_C7, xsRangees = null, pTable = P_TABLE, fb = null, dLance = null, attente = null, ecartSeaux = 0, dDesc = 0.25 }) {
  // (DR1500-U, tube NQ : bouche posée sur les séparations, plus haut ; STM : 1,13 m comme avant)
  const YB = 1.108 + Math.max(0.022, rTube), EC2 = E_C2.clone().setY(YB), EC3 = E_C3.clone().setY(YB);
  const PH = affine ? P_HAUT : P_HAUT0, LEVE_CLOU = affine ? 0 : 0.01, LEVE_SORT = affine ? 0 : 0.02; // (voir auPanneau)
  const LB = longueur - lTete; // tube sans sa tête : du joint au bout du boîtier d'arrache-carotte
  groupe.updateMatrixWorld(true);
  // pièces du décor qui bougent : repère monde de départ et inverse du repère du parent
  const mobile = (o) => { o.updateWorldMatrix(true, false); o.matrixAutoUpdate = false; return { o, w0: o.matrixWorld.clone(), pi: o.parent.matrixWorld.clone().invert() }; };
  const marteau = [], blocs = [];
  groupe.traverse((o) => {
    if (!o.isMesh) return;
    if (/^Core_knocker/.test(o.name)) marteau.push(mobile(o));
    else if (/^bloc-bois-\d$/.test(o.name)) blocs.push(mobile(o));
  });
  // le marteau, posé en travers des séparations au-dessus de C1 et C2, gênerait la carotte qui glisse dans C2 : il est
  // rangé dans la rangée C7, à gauche (la carotte sort par gravité, il ne sert pas) ; la rangée avant (C9) reçoit la
  // tête et le bord avant de la caisse, le tube vide qui attend ; à droite de C7 et C8 passe la lance du tube qui va à
  // la bracket
  const boite = new THREE.Box3();
  for (const m of marteau) boite.union(new THREE.Box3().setFromObject(m.o));
  const _m = new THREE.Matrix4(), _m2 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _q2 = new THREE.Quaternion(), _v = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1);
  _m.makeTranslation(0, 0, zMarteau - boite.getCenter(_v).z); // (zMarteau : z de la rangée où il est rangé, C7 par défaut)
  for (const m of marteau) { m.w0.premultiply(_m); m.o.matrix.multiplyMatrices(m.pi, m.w0); m.o.matrixWorldNeedsUpdate = true; }
  // les blocs de profondeur étaient debout dans la rangée C2, où va la carotte : ils sont rangés au bout droit de la
  // rangée C8 (vide de ce côté), à portée de main de l'aide-foreur devant la bracket
  {
    const bx = new THREE.Box3();
    for (const b of blocs) bx.union(new THREE.Box3().setFromObject(b.o));
    const dx = X_D - 0.06 - bx.max.x, dz = Z_C8 - (bx.min.z + bx.max.z) / 2;
    for (const b of blocs) { b.w0.premultiply(_m.makeTranslation(dx, 0, dz)); b.o.matrix.multiplyMatrices(b.pi, b.w0); b.o.matrixWorldNeedsUpdate = true; }
  }
  const blocP = blocs.find((b) => b.o.name === 'bloc-bois-1') || blocs[0] || null; // celui qui marque la course
  const bb = new THREE.Box3();
  if (blocP) bb.setFromObject(blocP.o);
  const cBloc = bb.getCenter(new THREE.Vector3()), hBloc = bb.max.y - bb.min.y;
  // profondeur écrite au marqueur sur le bloc (faces avant et du dessus) ; bloc plus foncé que la caisse
  const ecrit = { canvas: null, tex: null, txt: '' };
  if (blocP && typeof document !== 'undefined') {
    blocP.o.material = blocP.o.material.clone();
    blocP.o.material.color = new THREE.Color(0xb0703a); // bois teinté (valeur d'aspect) : se détache de la caisse claire
    const cv = document.createElement('canvas'); cv.width = 64; cv.height = 160;
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const matE = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    const sx = bb.max.x - bb.min.x, sz = bb.max.z - bb.min.z;
    const inv = blocP.w0.clone().invert(), mw = new THREE.Matrix4();
    const face = (w, h, pos, q) => {
      const pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), matE);
      pl.matrixAutoUpdate = false; pl.name = 'bloc-ecrit';
      pl.matrix.multiplyMatrices(inv, mw.compose(pos, q, new THREE.Vector3(1, 1, 1)));
      blocP.o.add(pl);
    };
    // face avant (+z, vers l'aide-foreur) : chiffres écrits de bas en haut
    face(sx * 0.96, hBloc * 0.96, new THREE.Vector3(cBloc.x, cBloc.y, bb.max.z + 0.0006), new THREE.Quaternion());
    // dessus
    face(sx * 0.96, sz * 0.96, new THREE.Vector3(cBloc.x, bb.max.y + 0.0006, cBloc.z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -Math.PI / 2));
    Object.assign(ecrit, { canvas: cv, tex });
  }
  /** Profondeur (m) écrite sur le bloc de la course run : fin de la course vidée, comme la simulation la compte. */
  const profondeurRun = (run) => Math.max(0, (run - 1) * pasTige);
  const fmtProf = (run) => profondeurRun(run).toFixed(1).replace('.', ',');
  function ecrireBloc(run) {
    const txt = fmtProf(run);
    if (!ecrit.canvas || ecrit.txt === txt) return;
    ecrit.txt = txt;
    const g = ecrit.canvas.getContext('2d');
    if (!g) return;
    g.clearRect(0, 0, 64, 160);
    g.save(); g.translate(32, 80); g.rotate(-Math.PI / 2);
    g.fillStyle = '#111'; g.font = 'bold 40px sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(txt, 0, 2);
    g.restore();
    ecrit.tex.needsUpdate = true;
  }
  const poserMobile = (m, M) => { m.o.matrix.multiplyMatrices(m.pi, _m2.multiplyMatrices(M, m.w0)); m.o.matrixWorldNeedsUpdate = true; };

  // --- carotte de la course : morceaux (longueurs tirées au hasard, toujours les mêmes pour une tige donnée). Dans le
  // tube, ils se suivent sur son axe, le moins profond au bout ouvert ; ils sortent par gravité, le premier poussé vers
  // la gauche par les suivants : C2 (moitié haute, lue d'abord), puis C3 (moitié profonde, finie par le bloc).
  const geo = new THREE.CylinderGeometry(rCarotte, rCarotte, 1, 14).rotateZ(-Math.PI / 2);
  const mat = new THREE.MeshStandardMaterial({ color: 0x6f6c66, roughness: 0.55, metalness: 0 }); // roc frais et mouillé, plus foncé que la carotte sèche du décor (valeur d'aspect)
  const MAX = 48;
  const carotte = new THREE.InstancedMesh(geo, mat, MAX);
  carotte.name = 'carotte-course';
  carotte.castShadow = carotte.receiveShadow = true;
  carotte.count = 0;
  carotte.frustumCulled = false;
  const AXE_X = new THREE.Vector3(1, 0, 0), AXE_Z = new THREE.Vector3(0, 0, 1);
  const pieces = []; // { a, b, z, rot } : place finale dans la rangée (x de a à b, z)
  let nRun = null, n3 = 0;
  const lg = [0, 0], g0 = [0, 0]; // longueur du train de chaque rangée (C2, C3) et x de son bout gauche
  function morceaux(run) {
    if (run === nRun) return;
    nRun = run;
    pieces.length = 0;
    let graine = ((run * 9301 + 49297) % 233280 + 233280) % 233280;
    const hasard = () => { graine = (graine * 9301 + 49297) % 233280; return graine / 233280; };
    const rangee = (x0, x1, z) => { // de droite (x1, le plus profond) à gauche
      let x = x1;
      while (x - x0 > 0.03 && pieces.length < MAX) {
        const l = Math.min(x - x0, 0.06 + 0.34 * hasard());
        pieces.push({ a: x - l + 0.002, b: x - 0.002, z: z + (hasard() - 0.5) * 0.004, rot: hasard() * 6.28 });
        x -= l;
      }
    };
    rangee(X_G + 0.003, X_FIN3 - BLOC - 0.002, Z_C3); // moitié profonde : rangée C3, jusqu'au bloc
    n3 = pieces.length;
    rangee(X_G + 0.003, X_D - 0.003, Z_C2); // moitié haute : rangée C2 (lue avant C3)
    for (const [j, i0, i1] of [[0, n3, pieces.length], [1, 0, n3]]) {
      let a = Infinity, b = -Infinity;
      for (let i = i0; i < i1; i++) { a = Math.min(a, pieces[i].a); b = Math.max(b, pieces[i].b); }
      lg[j] = b - a + 0.004; g0[j] = a;
    }
  }
  const _pi = new THREE.Vector3(), _pr = new THREE.Vector3(), _qr = new THREE.Quaternion(), _pa = new THREE.Vector3(), _pb = new THREE.Vector3(), _dm = new THREE.Vector3();
  const S_BAS = 0.1; // longueur (m) sur laquelle un morceau sorti passe du prolongement de l'axe au fond de la rangée
  /**
   * Point du chemin d'un morceau à s de la bouche (s > 0 : dans le tube, sur son axe ; s < 0 : sorti, d'abord dans le
   * prolongement de l'axe, puis couché au fond de la rangée, à x = bouche finale + s) ; bascule : 0 tant que le milieu
   * du morceau est dans le tube (il reste dans l'axe), 1 quand il est sorti (il se couche).
   */
  function cheminMorceau(s, bouche, u, xE, z, bascule, out) {
    out.copy(bouche).addScaledVector(u, s);
    if (s >= 0 || bascule <= 0) return out;
    _pr.set(xE + s, FOND + rCarotte, z);
    return out.lerp(_pr, bascule * lisse(-s / S_BAS));
  }
  /**
   * Morceaux [i0, i1) d'une rangée : sortis de kr (0 : tous dans le tube, 1 : tous couchés à leur place). Le train
   * est poussé vers la gauche : un morceau est à c + décalage ; dans le tube, il suit l'axe ; il sort par la bouche dans
   * l'axe et ne bascule vers le fond de la rangée qu'une fois sorti en entier (jamais à travers la paroi).
   * dec : distance en plus le long du tube ; attend : la moitié C3, encore derrière la moitié C2.
   */
  // bouche dans la rangée j pour kr (0 → 1) sortis : de XS (départ) à XF (bout droit de la course) ; le train sorti
  // est poussé (decal > 0) tant que son bout gauche n'est pas au bout de la rangée, puis la bouche recule (sans
  // l'option recul, XS = XF : tout le train est poussé, bouche immobile, comme avant)
  const XF = [E_C2.x, E_C3.x], XS = recul ? (xsRangees || [XS_C2, XS_C3]) : XF, _ra = { decal: 0, xm: 0, pousse: 0 };
  const lgJ = (j) => lg[j] || 1.44; // (avant le premier calcul des morceaux)
  // (recul, vague 6c) après la dernière poussée, une pause de PAUSE_R (m de sortie) : la main gauche passe du train au
  // tube avant qu'il recule (valeur non validée)
  const PAUSE_R = 0.14;
  // (sansPause : pour la marche, qui ne s'arrête pas pendant la pause : le pas repartait d'un coup, saut du pied)
  function rangeeA(j, kr, out, sansPause = false) {
    const E = lgJ(j) + 0.03, R = XF[j] - XS[j], P = E - R;
    let e = kr * E;
    if (recul && !sansPause && P > 0 && R > PAUSE_R && e > P) { // (repart en douceur : départ du pas sans à-coup)
      const v = Math.max(0, (e - P - PAUSE_R) / (R - PAUSE_R)), a = 0.2;
      e = P + R * (v < a ? v * v / (2 * a * (1 - a / 2)) : (v - a / 2) / (1 - a / 2));
    }
    out.decal = Math.max(0, E - R - e); out.xm = XS[j] + Math.max(0, e - (E - R)); out.pousse = Math.max(0, E - R) / E;
    return out;
  }
  /** (option recul) Part sortie kr par poussées : le train n'avance que pendant la poussée de la main (70 % de chaque
   *  cycle), puis la main revient au bord de la bouche ; après les poussées, sortie continue (la bouche recule). */
  function parPoussees(j, kr) {
    if (!recul) return kr;
    const E = lgJ(j) + 0.03, P = Math.max(0, E - (XF[j] - XS[j])), e = kr * E;
    if (e >= P) return kr;
    const n = Math.floor(e / POUSSE), S = Math.min(POUSSE, P - n * POUSSE), r = e - n * POUSSE;
    return Math.min(P, n * POUSSE + S * lisse(r / (0.7 * S))) / E;
  }
  function poserMorceaux(i0, i1, j, kr, bouche, u, qu, dec, attend) {
    rangeeA(j, kr, _ra);
    const decal = _ra.decal, xE = _ra.xm;
    for (let i = i0; i < i1; i++) {
      const P = pieces[i], l = P.b - P.a, c = (P.a + P.b) / 2 + decal;
      const d = c - xE + dec; // distance du milieu à la bouche le long du tube (positive : dedans)
      const ba = attend ? 0 : affine ? lisse((0.008 - d - l / 2) / 0.04) : lisse(-d / 0.05); // (affine : il ne bascule qu'une fois sorti, pas à travers la bouche)
      cheminMorceau(d - l / 2, bouche, u, xE, P.z, ba, _pa);
      cheminMorceau(d + l / 2, bouche, u, xE, P.z, ba, _pb);
      _v.addVectors(_pa, _pb).multiplyScalar(0.5);
      _dm.subVectors(_pb, _pa).normalize(); // du bas (sorti) vers le haut du tube : comme u
      _q.setFromUnitVectors(AXE_X, _dm).multiply(_q2.setFromAxisAngle(AXE_X, P.rot));
      const wf = attend ? 0 : lisse((kr - 0.88) / 0.12) * (affine ? ba : 1); // à la fin, les derniers sortis se couchent à leur place
      if (wf > 0) {
        _v.lerp(_pr.set((P.a + P.b) / 2, FOND + rCarotte, P.z), wf);
        _q.slerp(_qr.setFromAxisAngle(AXE_X, P.rot), wf);
      }
      _m.compose(_v, _q, _s.set(l, 1, 1));
      carotte.setMatrixAt(i, _m);
    }
    _s.set(1, 1, 1);
  }

  // --- tube : bout de la lance L et direction u (du bas vers le haut du tube, vers le boîtier d'arrache-carotte)
  const dirVers = (a, b, out) => out.subVectors(b, a).normalize();
  const U_BRACKET = dirVers(L_BRACKET, CREUX, new THREE.Vector3());
  const J_BRACKET = L_BRACKET.clone().addScaledVector(U_BRACKET, lTete); // joint tube-tête, tube sur la bracket
  // pente pour que le haut du tube passe au-dessus du devant du coffre (1,47 m à x −4,92, marge comprise) quand la
  // lance est en x ; nulle tant que le bout avant n'arrive pas au coffre (lance à gauche de x −8,5)
  const penteCoffre = (x) => Math.atan(0.33 / Math.max(0.3, -4.92 - x)) * lisse((x - xLance) / 0.35);
  // le bout avant du tube (sa tête de carottier vers le coffre) reste à gauche de la clôture (Cloture_cage001, x −2,96) :
  // la lance qui approche du coffre relève le tube d'autant
  const X_CLOTURE = -3.1;
  const pente = (x) => Math.max(penteCoffre(x), Math.acos(Math.min(1, (X_CLOTURE - x) / longueur)));
  const U_DRESSE = new THREE.Vector3(Math.cos(A_DRESSE), Math.sin(A_DRESSE), 0);
  const L_AU_DESSUS = new THREE.Vector3(X_BRACKET, Y_LANCE, mix(Z_AV, L_BRACKET.z, 0.6));
  const U_AU_DESSUS = dirVers(L_AU_DESSUS, AU_DESSUS, new THREE.Vector3());
  /** Tube entre sa place couchée au bord de la caisse (k = 0) et la bracket (k = 1) : lance en L, direction u. */
  function chemin(k, L, u) {
    if (k <= K_PLAT) { // soulevé de sa place
      L.set(xLance, mix(Y_AV, Y_LANCE, lisse(k / K_PLAT)), Z_AV);
      return u.set(1, 0, 0);
    }
    if (k <= K_COULE) { // la lance glisse sur la caisse vers le coffre ; le haut passe au-dessus du devant du coffre
      const x = mix(xLance, X_BRACKET, lisse((k - K_PLAT) / (K_COULE - K_PLAT))), a = pente(x);
      L.set(x, Y_LANCE, Z_AV);
      return u.set(Math.cos(a), Math.sin(a), 0);
    }
    L.set(X_BRACKET, Y_LANCE, Z_AV);
    if (k <= K_DRESSE) { // dressé au-dessus du coffre
      const a = mix(pente(X_BRACKET), A_DRESSE, lisse((k - K_COULE) / (K_DRESSE - K_COULE)));
      return u.set(Math.cos(a), Math.sin(a), 0);
    }
    const kk = lisse((k - K_DRESSE) / (1 - K_DRESSE)); // le haut passe par-dessus le bras avant et se couche dans le creux
    L.z = mix(Z_AV, L_BRACKET.z, kk);
    if (kk < 0.6) u.lerpVectors(U_DRESSE, U_AU_DESSUS, kk / 0.6).normalize();
    else u.lerpVectors(U_AU_DESSUS, U_BRACKET, (kk - 0.6) / 0.4).normalize();
    return devantParoi(L, u);
  }
  /** Haut du tube gardé devant la paroi (z ≥ zHaut) : u tourné autour de la verticale, sa pente gardée. */
  function devantParoi(L, u) {
    if (L.z + u.z * longueur >= zHaut) return u;
    const h = Math.hypot(u.x, u.z);
    u.z = Math.max(-h, (zHaut - L.z) / longueur);
    u.x = Math.sqrt(Math.max(0, h * h - u.z * u.z));
    return u;
  }
  /** Avancement sur le chemin place couchée → bracket au temps tv (sur la bracket, puis le retour à la place). */
  function kChemin(tv) {
    const u = (a, b) => borne((tv - a) / (b - a));
    if (tv < V.retour0) return 1;
    if (tv < V.retire) return mix(1, K_DRESSE, u(V.retour0, V.retire));
    if (tv < V.glisse2) return mix(K_DRESSE, K_PLAT, u(V.retire, V.glisse2));
    if (tv < V.pose2) return K_PLAT * (1 - u(V.glisse2, V.pose2));
    return 0;
  }
  const surChemin = (tv) => tv >= V.retour0 && tv < V.pose2;

  // --- pose par bascule (option bascule ; voir C_HANCHE_TABLE) : lance en L, direction u, pour s de −1 à 4
  const Y_SOL = 0.227 + rTube; // axe du tube dont le bout repose sur le plancher
  /** Lance au plancher, à la distance D du creux, le tube tourné de CAP_BASCULE (vu de dessus). */
  const surSol = (D) => { const h = Math.sqrt(D * D - (CREUX.y - Y_SOL) ** 2); return new THREE.Vector3(CREUX.x - h * Math.cos(CAP_BASCULE), Y_SOL, CREUX.z + h * Math.sin(CAP_BASCULE)); };
  const F1 = surSol(longueur + E_AV), F2 = surSol(longueur - E_DANS); // lance basculée, puis tube enfilé
  const U1 = dirVers(F1, CREUX, new THREE.Vector3()), C_B1 = F1.clone().addScaledVector(U1, longueur / 2);
  const lanceC = new THREE.CatmullRomCurve3([F2.clone(), ...wLance.map((w) => w.clone())], false, 'centripetal');
  const _ux = new THREE.Vector3(1, 0, 0);
  // centre et direction du tube couché à sa place d'attente ; à la hanche devant elle (affine : place en biais sur la
  // caisse, prise ou posée depuis la hanche devant le coffre, C_HANCHE_TABLE)
  // (option attente : true, place contre le coffre, voir L_ATT2, la lance sur les séparations ; ou { L, U } pour les essais)
  const LA = attente === true ? L_ATT2.clone().setY(Math.max(L_ATT.y, 1.108 + rTube + 0.012)) : attente ? attente.L : L_ATT;
  const UA = attente === true ? U_ATT2 : attente ? attente.U.clone().normalize() : U_ATT;
  const C_PLACE = affine ? LA.clone().addScaledVector(UA, longueur / 2) : new THREE.Vector3(xLance + longueur / 2, Y_AV, Z_AV);
  const U_PLACE = affine ? UA : _ux;
  const C_DEVANT = affine ? C_HANCHE_TABLE.clone() : new THREE.Vector3(C_PLACE.x, C_HANCHE_TABLE.y, C_HANCHE_TABLE.z);
  const _qa1 = new THREE.Quaternion(), _qa2 = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(1, 0, 0), U1);
  const _cB = new THREE.Vector3();
  // (affine) bascule en deux temps : genoux pliés, il descend le tube contre la hanche et la cuisse jusqu'à ce que la
  // lance touche le plancher (pente A_TOU, sous 20° : le tube reste porté à la hanche), puis, la lance au plancher, il
  // remonte le haut devant l'encoche. Valeurs non validées.
  const S_TOU = 0.45, A_TOU = 19.3 * Math.PI / 180, CAP_TOU = 0.4 * CAP_BASCULE;
  const U_TOU = new THREE.Vector3(Math.cos(A_TOU) * Math.cos(CAP_TOU), Math.sin(A_TOU), -Math.cos(A_TOU) * Math.sin(CAP_TOU));
  const C_TOU = C_HANCHE_TABLE.clone().lerp(C_B1, 0.15); C_TOU.y = Y_SOL + 0.004 + Math.sin(A_TOU) * longueur / 2;
  const L_TOU = C_TOU.clone().addScaledVector(U_TOU, -longueur / 2);
  const _qa3 = new THREE.Quaternion().setFromUnitVectors(_ux, U_TOU), P_U1 = Math.asin(U1.y), Y_U1 = Math.atan2(-U1.z, U1.x);
  /** Tube à l'avancement s (voir C_HANCHE_TABLE) : lance en L, direction u (vers le haut du tube). */
  function cheminBascule(s, L, u) {
    if (s < 0) { // à la hanche ou posé à sa place d'attente : horizontal
      if (s < -0.5) {
        const k = lisse((s + 1) / 0.5); _cB.lerpVectors(C_PLACE, C_DEVANT, k); _cB.y = mix(C_PLACE.y, C_DEVANT.y, lisse(k / 0.6));
        if (affine) _cB.y = Math.max(_cB.y, mix(_cB.y, Y_ATT_HAUT, Math.min(lisse(k / 0.2), 1 - lisse((k - 0.75) / 0.25)))); // au-dessus du marteau
        u.copy(U_PLACE).lerp(_ux, k).normalize();
      } else { _cB.lerpVectors(C_DEVANT, C_HANCHE_TABLE, lisse((s + 0.5) / 0.5)); u.copy(_ux); }
      return L.copy(_cB).addScaledVector(u, -longueur / 2);
    }
    if (affine && s < 1) {
      if (s < S_TOU) { // descendu à la hanche, genoux pliés, jusqu'à ce que la lance touche le plancher
        const k = lisse(s / S_TOU);
        _cB.lerpVectors(C_HANCHE_TABLE, C_TOU, k);
        u.copy(_ux).applyQuaternion(_qa1.identity().slerp(_qa3, k));
        return L.copy(_cB).addScaledVector(u, -longueur / 2);
      }
      // la lance au plancher, le haut remonte devant l'encoche : vite au départ (le tube quitte la hauteur des cuisses),
      // puis il tourne vers le Y (le haut passe au-dessus du niveau posé sur le coffre)
      const v = (s - S_TOU) / (1 - S_TOU), k = lisse(v), kp = 1 - (1 - Math.min(1, v / 0.6)) ** 2;
      const p = mix(A_TOU, P_U1, kp), c = mix(CAP_TOU, Y_U1, k);
      L.lerpVectors(L_TOU, F1, k);
      return u.set(Math.cos(p) * Math.cos(c), Math.sin(p), -Math.cos(p) * Math.sin(c)), L;
    }
    if (s < 1) { // bascule autour de la hanche : la lance descend au plancher, le haut monte devant l'encoche
      const k = lisse(s);
      _cB.lerpVectors(C_HANCHE_TABLE, C_B1, k);
      u.copy(_ux).applyQuaternion(_qa1.identity().slerp(_qa2, k));
      return L.copy(_cB).addScaledVector(u, -longueur / 2);
    }
    if (s < 2) L.lerpVectors(F1, F2, lisse(s - 1)); // enfilé : la lance glisse sur le plancher, le haut passe dans l'encoche
    else if (s < S_LEVE) L.copy(F2); // posé sur le plancher et dans le Y : il va de son milieu à la lance
    else if (s < 3) lanceC.getPointAt(lisse((s - S_LEVE) / (3 - S_LEVE)), L); // lance montée du plancher sur la caisse
    else L.lerpVectors(wLance[wLance.length - 1], L_BRACKET, lisse(Math.min(1, s - 3))); // glissée sur la caisse
    return dirVers(L, CREUX, u);
  }
  // prises des mains (distance au bout de la lance) : près du centre de gravité pendant la bascule (gauche plus bas,
  // côté lance) ; près de la lance quand il la monte du plancher (elles glissent vers le bout à mesure qu'elle monte)
  // (affine : plus près du centre pendant la bascule ; plus haut sur le tube au plancher, dos droit ; elles glissent
  // plus vite vers le bout quand la lance monte)
  const PRISE_B = affine ? [longueur / 2 - 0.22, longueur / 2 + 0.14] : [longueur / 2 - 0.3, longueur / 2 + 0.16], PRISE_SOL = affine ? [0.95, 1.25] : [0.75, 1.1], PRISE_CAISSE = affine ? [0.22, 0.45] : [0.06, 0.24];
  /** Prises (0 : gauche, 1 : droite) sur le tube à l'avancement s : distances au bout de la lance. */
  const dPrise = (s, i) => (s <= 2.15 ? PRISE_B[i] : mix(PRISE_SOL[i], PRISE_CAISSE[i], lisse(Math.min(1, (s - S_LEVE) / (affine ? 0.4 : 0.6)))));
  const _Lb = new THREE.Vector3(), _ub = new THREE.Vector3();
  /** Tube à l'avancement s : centre c et rotation q (axe x vers le bout avant) ; prises des mains dans h si donné. */
  function poseBascule(s, c, q, h) {
    cheminBascule(s, _Lb, _ub);
    c.copy(_Lb).addScaledVector(_ub, longueur / 2);
    q.setFromUnitVectors(X, _ub);
    if (h) for (let i = 0; i < 2; i++) h[i].copy(_Lb).addScaledVector(_ub, dPrise(s, i));
    return c;
  }
  // places de l'aide-foreur (sol) le long du chemin par bascule : du côté de l'allée, face au tube, à 0,4 m de ses
  // prises ; jamais plus près que zMin de la paroi (bassin à 0,25 m au moins de l'axe d'un tube couché au bord de la
  // caisse). sens : +1, il repart vers la porte avec le tube à la hanche (tube vide) ; −1, il arrive de la porte.
  const N_B = new THREE.Vector3(Math.sin(CAP_BASCULE), 0, Math.cos(CAP_BASCULE)); // de l'axe du tube vers l'allée
  const CAP_B = Math.atan2(-N_B.x, -N_B.z); // face au tube basculé
  // tube à sa droite, à la hanche : axe à 0,28 m du bassin (sens > 0 : stm-1500.js raccorde cette place à celle du
  // portage, placeTable) ou à 0,235 m comme le portage (sens < 0 : fin du vidage, il le porte jusqu'à sa place)
  // (vague 6c : fin du vidage aussi à Z_H_FIN, comme le portage : à 0,28 m, debout, la main gauche n'atteignait le tube
  // qu'à bras tendu, 177,8° au coude ; valeur non validée)
  // (de 0,28 à Z_H_FIN pendant qu'il se relève, s de 0,38 à 0,1 : accroupi plus près, la cuisse gauche venait à 13 cm du
  // tube)
  const Z_H_FIN = 0.235;
  const zHanche = (sens, s = -1) => C_HANCHE_TABLE.z + (sens > 0 ? 0.28 : affine ? mix(0.28, Z_H_FIN, lisse((0.38 - s) / 0.28)) : 0.235); // (affine : il ne le porte plus jusqu'à sa place)
  const _hP = [new THREE.Vector3(), new THREE.Vector3()], _cP = new THREE.Vector3(), _qP = new THREE.Quaternion(), _nP = new THREE.Vector3();
  const angleB = (a, b, k) => { const d = ((b - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };
  /** Place (out.p, sol) et cap (out.cap) de l'aide-foreur à l'avancement s. */
  const D_LANCE = dLance ?? (affine ? 0.55 : 0.58); // bassin → prises quand il soulève la lance du plancher (genoux hors du tube ; affine : plus près, dos droit)
  const D_MIL = 0.36; // bassin → prises quand il tient le tube par le milieu (bascule, enfilé)
  function placeBascule(s, zMin, sens, out) {
    if (s < -0.5) { // devant la place d'attente : il pose le tube (ou le prend), puis se tourne vers son chemin
      const k = lisse((s + 1) / 0.5);
      out.p.set(mix(C_PLACE.x, C_DEVANT.x, k), 0, mix(Z_POSE, zHanche(sens), k));
      out.cap = angleB(CAP_PLACE, sens > 0 ? Math.PI / 2 : -Math.PI / 2, lisse((k - 0.2) / 0.8));
      return out;
    }
    if (s < 0) { out.p.set(mix(C_DEVANT.x, C_HANCHE_TABLE.x, lisse((s + 0.5) / 0.5)), 0, zHanche(sens, s)); out.cap = sens > 0 ? Math.PI / 2 : -Math.PI / 2; return out; }
    poseBascule(s, _cP, _qP, _hP);
    const m = _hP[0].add(_hP[1]).multiplyScalar(0.5); // milieu des prises
    if (affine && s < 1) { // (affine) il descend le tube à la hanche presque sans se tourner (genou hors du tube), puis
      // se tourne vers la table pendant que le haut monte
      const k0 = lisse(Math.min(1, s / S_TOU)), k = lisse(Math.max(0, (s - 0.68) / 0.32)); // (il ne bouge qu'une fois le tube haut)
      _nP.copy(N_B).multiplyScalar(mix(0.52, D_MIL, k)); // (genoux loin du tube encore bas)
      const x0 = mix(C_HANCHE_TABLE.x, C_TOU.x, k0);
      const ec = 0.03 * Math.min(lisse((s - 0.15) / 0.2), 1 - lisse((s - 0.6) / 0.25)); // (s'écarte un peu : cuisse hors du tube penché)
      out.p.set(mix(x0, m.x + _nP.x, k), 0, mix(zHanche(sens, s) + ec, m.z + _nP.z, k));
      out.cap = angleB(-Math.PI / 2, CAP_B, 0.65 * k0 + 0.35 * k);
    } else if (s < 1) { // il se tourne vers la table pendant la bascule
      const k = lisse(s);
      _nP.copy(N_B).multiplyScalar(D_MIL);
      out.p.set(mix(C_HANCHE_TABLE.x, m.x + _nP.x, k), 0, mix(zHanche(sens, s), m.z + _nP.z, k));
      out.cap = angleB(-Math.PI / 2, CAP_B, k);
    } else if (s <= 2) { out.p.set(m.x, 0, m.z).addScaledVector(N_B, D_MIL); out.cap = CAP_B; }
    else if (s < S_LEVE) { // il va du milieu du tube posé à sa lance (prises de l'une à l'autre)
      const k = lisse((s - 2) / (S_LEVE - 2));
      poseBascule(2, _cP, _qP, _hP); const ax = (_hP[0].x + _hP[1].x) / 2, az = (_hP[0].z + _hP[1].z) / 2;
      poseBascule(S_LEVE, _cP, _qP, _hP); const bx = (_hP[0].x + _hP[1].x) / 2, bz = (_hP[0].z + _hP[1].z) / 2;
      out.p.set(mix(ax + D_MIL * N_B.x, bx + D_LANCE * N_B.x, k), 0, mix(az + D_MIL * N_B.z, bz + D_LANCE * N_B.z, k)); out.cap = CAP_B;
    } else { // près de la lance : il se tourne peu à peu face à la caisse
      const k = lisse(Math.min(1, (s - S_LEVE) / (3 - S_LEVE)));
      _nP.copy(N_B).lerp(Z_P, k).normalize();
      out.p.set(m.x, 0, m.z).addScaledVector(_nP, mix(D_LANCE, 0.42, lisse((s - 2.9) / 0.5))); // genoux loin du tube quand il est bas
      out.cap = angleB(CAP_B, -Math.PI, k);
    }
    out.p.z = Math.max(out.p.z, zMin);
    return out;
  }
  // devant le tube couché à sa place (bassin à 0,3 m de son axe), face à lui (affine : en biais)
  const Z_P = new THREE.Vector3(0, 0, 1), Z_POSE = affine ? C_PLACE.z + 0.3 : -1.22, CAP_PLACE = affine ? Math.atan2(U_PLACE.z, -U_PLACE.x) : -Math.PI;
  // pas faits le long du chemin (avec les tours sur place, TOUR m par radian) : table cumulée, par zMin
  const N_PAS = 500, TOUR_B = 0.7, tablesPas = new Map();
  const _pl = { p: new THREE.Vector3(), cap: 0 };
  /** Pas faits de s0 à s1 (sens, zMin) le long du chemin par bascule. */
  function pasBascule(s0, s1, zMin, sens) {
    const cle = zMin + ':' + sens;
    let T = tablesPas.get(cle);
    if (!T) {
      T = new Float64Array(N_PAS + 1);
      placeBascule(-1, zMin, sens, _pl); let x = _pl.p.x, z = _pl.p.z, c = _pl.cap;
      for (let i = 1; i <= N_PAS; i++) {
        placeBascule(-1 + 5 * i / N_PAS, zMin, sens, _pl);
        T[i] = T[i - 1] + Math.hypot(_pl.p.x - x, _pl.p.z - z) + TOUR_B * Math.abs(angleB(c, _pl.cap, 1) - c);
        x = _pl.p.x; z = _pl.p.z; c = _pl.cap;
      }
      tablesPas.set(cle, T);
    }
    const f = (s) => { const v = (Math.max(-1, Math.min(4, s)) + 1) / 5 * N_PAS, i = Math.min(N_PAS - 1, Math.floor(v)); return mix(T[i], T[i + 1], v - i); };
    return Math.abs(f(s1) - f(s0));
  }
  /** Genoux pliés (m) et tronc penché en plus (rad) à l'avancement s : la lance au plancher (bascule, il la prend ou la
   *  pose), il pousse la lance sur la caisse (bras loin devant), il prend ou pose le tube à sa place. */
  function plieBascule(s, out) {
    const bosse = (a, b, c, d) => Math.min(lisse((s - a) / (b - a)), 1 - lisse((s - c) / (d - c)));
    const sol = bosse(1.9, S_LEVE, S_LEVE + 0.05, 2.75), bas = bosse(0.6, 1, 1.1, 1.6), loin = bosse(2.7, 3.05, 4.0, 4.3), loinK = bosse(3.0, 3.3, 4.0, 4.3), place = bosse(-1.05, -1, -0.95, -0.7);
    const bas2 = bosse(0.1, 0.5, 1.6, 2.05); // mains basses pendant la bascule
    const hanche = bosse(-0.7, -0.5, -0.15, 0); // tube vide à la hanche : un peu fléchi, la main gauche l'atteint
    out.plie = 0.44 * sol + 0.06 * bas + 0.12 * bas2 + 0.08 * loinK + 0.1 * place + 0.05 * hanche; // (genoux pliés pour pousser la lance une fois posée)
    out.penche = 0.15 * sol + 0.05 * bas + 0.1 * bas2 + 0.22 * loin + 0.12 * place;
    if (affine) { // genoux pliés pour descendre la lance au plancher ; il pousse la lance avec les jambes, dos droit
      const tou = bosse(0, S_TOU - 0.12, S_TOU + 0.1, 0.95);
      out.plie += 0.24 * tou - 0.05 * loinK + 0.05 * bosse(-0.15, 0, 0.05, 0.3); // (pas de genou tendu en s = 0 : la main gauche reste au tube)
      out.penche += 0.03 * tou - 0.1 * sol - 0.16 * loin - 0.04 * place;
    }
    return out;
  }
  /** Part des prises de la hanche (0 : prises de la bascule ou de la place d'attente, 1 : à la hanche) à l'avancement s. */
  const kHanche = (s) => (s >= 0 ? 1 - lisse(s / 0.6) : s >= -0.5 ? 1 : 1 - lisse((-0.55 - s) / 0.35));
  // fin du vidage par bascule (V.retour0 → V.pose2, même chemin à l'envers) : instants, en parts de cette durée
  // (affine : il prend la place d'attente depuis la hanche devant le coffre, sans marcher : r5 → r6 court)
  const FB = Object.assign({ r1: 0.7 / 9, r2: 3.6 / 9, r3: 4.9 / 9, r4: 5.7 / 9, r5: 6.9 / 9, r6: (affine ? 7.1 : 7.95) / 9 }, fb); // (fb : DR1500-U)
  const tFB = (k) => mix(V.retour0, V.pose2, FB[k]);
  /** Avancement s du tube vidé (4 → −1) au temps tv de la fin du vidage. */
  function sFin(tv) {
    const u = (a, b) => borne((tv - a) / (b - a));
    if (tv < V.retour0) return 4;
    if (tv < tFB('r1')) return 4 - u(V.retour0, tFB('r1'));
    if (tv < tFB('r2')) return 3 - (3 - S_LEVE) * u(tFB('r1'), tFB('r2'));
    if (tv < tFB('r3')) return S_LEVE - (S_LEVE - 2) * u(tFB('r2') + 0.2, tFB('r3') - 0.1); // il va de la lance au milieu
    if (tv < tFB('r4')) return 2 - u(tFB('r3'), tFB('r4'));
    if (tv < tFB('r5')) return 1 - u(tFB('r4'), tFB('r5'));
    if (tv < tFB('r6')) return -0.5 * u(tFB('r5'), tFB('r6'));
    return -0.5 - 0.5 * u(tFB('r6'), V.pose2);
  }
  const _L = new THREE.Vector3(), _b = new THREE.Vector3(), _u = new THREE.Vector3();
  /**
   * Tube au temps tv : joint (bas du tube sans sa tête) en b, direction u. Sur la bracket : en pente, posé dans le
   * creux ; descendu (tête enlevée), son bout ouvert va de son joint au bout droit de C2, passe à C3, puis remonte.
   */
  /** Parts sorties de la carotte au temps tv : [C2, C3] (0 → 1). */
  const _kr = [0, 0];
  function sorties(tv) {
    const k2 = borne((tv - V.desc - 0.2) / (V.c2 - V.desc - 0.6)), k3 = borne((tv - V.chg - 0.2) / (V.c3 - V.chg - 0.6));
    if (recul) { _kr[0] = parPoussees(0, lisse(k2)); _kr[1] = parPoussees(1, lisse(k3)); return _kr; } // (la paume retient la carotte : rien ne dépasse)
    const pre = 0.025 / (lg[0] + 0.03) * lisse((tv - V.devisse) / (V.tire - V.devisse)); // 2,5 cm sortis, dans la main
    _kr[0] = pre + (1 - pre) * lisse(k2); _kr[1] = lisse(k3);
    return _kr;
  }
  const _bs = new THREE.Vector3();
  /** (option recul) Bouche du tube dans la rangée j pour kr sortis. */
  const boucheRangee = (j, kr, out) => out.set(rangeeA(j, kr, _ra).xm, YB, j ? Z_C3 : Z_C2);
  function tubeA(tv, pl, b, u) {
    const uu = (a, c) => lisse((tv - a) / (c - a));
    if (tv < V.desc0 || tv >= V.retour0) {
      if (bascule) cheminBascule(sFin(tv), _L, u); else chemin(kChemin(tv), _L, u);
      return b.copy(_L).addScaledVector(u, lTete);
    }
    if (recul) { // bouche au départ de C2, train poussé puis tube reculé ; bouchée de la main, passée au départ de C3 ; remontée
      const kr = sorties(tv);
      if (tv < V.desc) b.lerpVectors(J_BRACKET, boucheRangee(0, 0, _bs), uu(V.desc0, V.desc));
      else if (tv < V.c2) boucheRangee(0, kr[0], b);
      else if (tv < V.chg) { // z d'abord (au-dessus de la séparation), puis vers la gauche : le tube reste devant les clés
        const k = borne((tv - V.c2) / (V.chg - V.c2));
        boucheRangee(0, 1, b); boucheRangee(1, 0, _bs);
        b.set(mix(b.x, _bs.x, lisse(k)), b.y + 0.015 * Math.sin(Math.PI * k), mix(b.z, _bs.z, lisse(Math.min(1, k / 0.6))));
      } else if (tv < V.c3) boucheRangee(1, kr[1], b);
      else if (tv < V.monte) b.lerpVectors(boucheRangee(1, 1, _bs), J_BRACKET, uu(V.c3, V.monte));
      else b.copy(J_BRACKET);
      return dirVers(b, CREUX, u);
    }
    if (tv < V.desc) b.lerpVectors(J_BRACKET, EC2, uu(V.desc0, V.desc));
    else if (tv < V.c2) b.copy(EC2);
    else if (tv < V.chg) { const k = uu(V.c2, V.chg); b.lerpVectors(EC2, EC3, k); b.y += 0.015 * Math.sin(Math.PI * k); }
    else if (tv < V.c3) b.copy(EC3);
    else if (tv < V.monte) b.lerpVectors(EC3, J_BRACKET, uu(V.c3, V.monte));
    else b.copy(J_BRACKET);
    return dirVers(b, CREUX, u);
  }

  // --- tête (backend) du tube : objet du tube qui la montre (forme simple ou tête du catalogue, userData.x0 : sa place
  // sur le tube), tournée autour de l'axe du tube (dévissée), décalée vers la lance, ou portée et posée dans C9
  const N_TOURS = recul ? 2 : 3, PAS = 0.004; // tours pour dévisser à la main, pas du filet (m, valeur d'aspect)
  const _qt = new THREE.Quaternion(), _Mt = new THREE.Matrix4(), _Mj = new THREE.Matrix4(), _Mj2 = new THREE.Matrix4(), _pj = new THREE.Vector3(), _pj2 = new THREE.Vector3();
  const _sj = new THREE.Vector3(), _qj = new THREE.Quaternion(), _qj2 = new THREE.Quaternion();
  /** Repère du joint de la tête vissée sur le tube de repère Mt (monde), tête tournée de rot et sortie de dx. */
  const jointSurTube = (Mt, rot, dx, out) => out.copy(Mt).multiply(_m.makeTranslation(-LB - dx, 0, 0)).multiply(_m2.makeRotationX(-rot));
  /** Repère du joint de la tête couchée dans C9 (sa lance vers −x). */
  const jointC9 = (out) => (recul && pTable ? out.makeRotationY(-Math.PI / 2).setPosition(pTable) : out.makeTranslation(P_C9.x, P_C9.y, P_C9.z)); // (recul : sur le bout de la table, lance vers la paroi ; pTable null : dans C9)
  /** Tête (objet o du tube de repère Mt) à son repère de joint Mj (monde). */
  function poserTeteA(o, Mt, Mj) {
    const h = o.userData.x0 ?? 0; // place de l'objet sur le tube : joint à x = −LB
    o.matrixAutoUpdate = false;
    o.matrix.copy(Mt).invert().multiply(Mj).multiply(_m.makeTranslation(LB + h, 0, 0));
    o.matrixWorldNeedsUpdate = true;
  }
  function teteEnPlace(o) {
    if (!o) return;
    o.matrixAutoUpdate = false;
    o.matrix.makeTranslation(o.userData.x0 ?? 0, 0, 0);
    o.matrixWorldNeedsUpdate = true;
  }
  /** Entre deux repères de joint (interpolés, levés en arc de haut). */
  const entre = (A, B, k, haut, out) => {
    A.decompose(_pj, _qj, _sj); B.decompose(_pj2, _qj2, _sj);
    _pj.lerp(_pj2, k); _pj.y += haut * Math.sin(Math.PI * k);
    return out.compose(_pj, _qj.slerp(_qj2, k), _s.set(1, 1, 1));
  };

  // places de l'aide-foreur (sol), face à la table : cap π (vers −z)
  // devant le milieu du tube couché au bord de la caisse (lance déplacée : entre ses mains, sans aller dans l'escalier)
  const S_T = affine && bascule ? new THREE.Vector3(C_PLACE.x, 0, Z_POSE) // (affine : devant le tube vide couché en biais)
    : new THREE.Vector3(xLance === X_AV ? -7.06 : Math.max(X_MIN, Math.min(-5.45, xLance + longueur / 2 - 0.005)), 0, bascule ? -1.22 : Z_A);
  const S_K = new THREE.Vector3(-5.58, 0, -1.42); // devant la bracket, entre la table et le coffre
  // Places du vidage (valeurs d'aspect, non validées). Entre la table et le coffre, des chaudières (seaux) occupent le
  // sol à droite de x −5,65 et au-delà de z −1,65 : il se tient au coin de la table, à ≈ 0,5 m du joint tube-tête.
  // SC : devant le panneau des clés, contre le bord de la table ; WK : en retrait devant le joint, les manches des clés
  // viennent vers lui ; PK : au coin de la table, devant le joint (tête dévissée à la main, carotte guidée, bloc).
  const SC = new THREE.Vector3(-6.15, 0, -1.38), CAP_SC = Math.PI;
  // (option ecartSeaux, 6e vague : WK et PK reculés de ecartSeaux (m) à l'opposé des chaudières, centre (−5,49 ; −1,80) :
  // il ne recule plus les talons contre les seaux ; valeur non validée)
  const _eS = new THREE.Vector3(-5.71 + 5.49, 0, -1.5 + 1.8).normalize().multiplyScalar(ecartSeaux);
  const WK = new THREE.Vector3(-5.72, 0, -1.3).add(_eS), CAP_WK = Math.atan2(J_BRACKET.x - WK.x, J_BRACKET.z - WK.z);
  const PK = new THREE.Vector3(-5.71, 0, -1.5).add(_eS), CAP_PK = Math.atan2(-5.9 - PK.x, -2.03 - PK.z);
  const capVers = (P, x, z) => Math.atan2(x - P.x, z - P.z);
  const PASSE = new THREE.Vector3(-4.45, 0, -0.78); // dans l'allée, devant le coffre rouge
  const allerC = new THREE.CatmullRomCurve3([q0.clone(), PASSE, new THREE.Vector3(recul ? -5.98 : SC.x, 0, recul ? -1.355 : SC.z)], false, 'centripetal');
  // (affine : il s'écarte d'abord du tube vide couché en biais, dont le bout avance devant le coffre)
  const retourC = new THREE.CatmullRomCurve3(affine && bascule ? [S_T.clone(), S_T.clone().add(new THREE.Vector3(0.2, 0, 0.35)), PASSE, q0.clone()] : [S_T.clone(), PASSE, q0.clone()], false, 'centripetal');
  const L_ALLER = allerC.getLength(), L_RETOUR = retourC.getLength();
  const CAP_T = Math.PI;
  // (7e vague b, option recul) Places du geste, x seul (cap face à la table, bassin contre son bord, Z_BORD) : devant la clé
  // gauche, puis un pas pour la passer à gauche de la lance (X_CLES) ; tête posée (X_TETE) ; bouche du tube entre ses mains
  // dans les rangées (à X_TUBE de la bouche ; X_GUIDE quand la gauche guide la carotte) ; joint (P_JOINT, entre la
  // table et les seaux) ; clés au joint (P_CLES). Dessus de table de 0,88 m de profond : les rangées du fond sont à 0,6 m
  // de son bassin, les clés pendues à 0,7 m. Valeurs non validées.
  const Z_BORD = -1.355, X_CLES = [-5.98, -6.17, -6.45], X_TETE = -5.8, X_GUIDE = -0.11, X_TUBE = 0.13;
  const enX = (x) => new THREE.Vector3(x, 0, Z_BORD);
  const C1_ = enX(X_CLES[0]), C2_ = enX(X_CLES[1]), C3_ = enX(X_CLES[2]), PT_ = enX(X_TETE);
  const P_JOINT = new THREE.Vector3(-5.735, 0, -1.385), CAP_J = capVers(P_JOINT, J_BRACKET.x, J_BRACKET.z);
  const P_CLES = [new THREE.Vector3(-5.74, 0, -1.195), new THREE.Vector3(-5.72, 0, -1.27)], CAP_C = P_CLES.map((P) => capVers(P, J_BRACKET.x + 0.09, J_BRACKET.z) + 0.12); // (décoller, serrer ; un peu tourné à gauche : l'épaule droite vers la clé du tube, plus loin)
  const R2a = enX(XS[0] + X_TUBE), R2g = enX(XS[0] + X_GUIDE), R2b = enX(XF[0] + X_TUBE), R3a = enX(XS[1] + X_TUBE), R3b = enX(XF[1] + X_TUBE);
  const angle = (a, b, k) => { const d = ((b - a) % (2 * Math.PI) + 3 * Math.PI) % (2 * Math.PI) - Math.PI; return a + d * k; };
  const capCourbe = (c, k) => { const t = c.getTangentAt(Math.min(0.999, Math.max(0.001, k))); return Math.atan2(t.x, t.z); };

  // prises des mains sur le tube porté (distance au bout de la lance, le long du tube) : de part et d'autre du milieu
  // quand il est presque à plat, puis plus bas à mesure qu'il monte, jamais plus haut que l'épaule (Y_EPAULE)
  const Y_EPAULE = 1.62;
  const _hp = [new THREE.Vector3(), new THREE.Vector3()], _Lh = new THREE.Vector3(), _uh = new THREE.Vector3();
  /** Prises des mains (0 : gauche, côté lance ; 1 : droite) sur le tube porté, au temps tv. */
  function prisesChemin(tv, pl) {
    const k = kChemin(tv);
    chemin(k, _Lh, _uh);
    const kg = borne((k - K_PLAT) / (K_DRESSE - K_PLAT));
    const dMax = _uh.y > 0.05 ? (Y_EPAULE - _Lh.y) / _uh.y : 9;
    const d1 = Math.min(mix(longueur / 2 + 0.22, 0.72, kg), dMax), d0 = Math.min(mix(longueur / 2 - 0.23, 0.3, kg), d1 - 0.42);
    _hp[0].copy(_Lh).addScaledVector(_uh, d0);
    _hp[1].copy(_Lh).addScaledVector(_uh, d1);
    return _hp;
  }
  /** x de l'aide-foreur qui porte le tube : entre ses mains, sans aller dans l'escalier. */
  const xPorte = (tv, pl) => { const h = prisesChemin(tv, pl); return Math.max(X_MIN, Math.min(-5.45, (h[0].x + h[1].x) / 2)); };

  // déplacements devant la table : [début, fin, x au début, x à la fin, avancement, z au début, z à la fin, cap au
  // début, cap à la fin]. Pour poser les clés, il recule devant le joint (WK), les manches tournés vers lui.
  // fin du vidage par bascule : il va du panneau des clés à la lance du tube posé, puis suit le chemin par bascule à
  // l'envers (placeBascule ; ce second segment ne compte que les pas faits). Personne n'attend couché au bord de la
  // caisse : il peut s'approcher à 0,8 m de la paroi.
  const Z_VIDAGE = -1.4;
  function finBascule(k) {
    placeBascule(4, Z_VIDAGE, -1, _pl);
    const x4 = _pl.p.x, z4 = _pl.p.z, c4 = _pl.cap;
    const lFin = pasBascule(4, -1, Z_VIDAGE, -1);
    const D = recul ? C1_ : SC;
    return [
      [V.cles2 + K.fin, V.retour0 - 0.2, D.x, x4, k(V.cles2 + K.fin, V.retour0 - 0.2), D.z, z4, CAP_SC, c4],
      [V.retour0, V.pose2, 0, lFin, (tv) => pasBascule(4, sFin(tv), Z_VIDAGE, -1) / lFin, 0, 0, c4, c4],
    ];
  }
  function segments(pl) {
    const k = (a, b) => (tv) => lisse((tv - a) / (b - a));
    const suit = (a, b, x0, x1) => (tv) => (Math.abs(x1 - x0) < 1e-6 ? 1 : borne((xPorte(tv, pl) - x0) / (x1 - x0)));
    const xT = xPorte(V.pose2, pl), xK = xPorte(V.retour0, pl);
    const va = (a, b, P, Q, c0, c1) => [a, b, P.x, Q.x, k(a, b), P.z, Q.z, c0, c1];
    const cles = (tA) => [
      va(tA + K.recule[0], tA + K.recule[1], SC, WK, CAP_SC, CAP_WK),
      va(tA + K.avance[0], tA + K.avance[1], WK, SC, CAP_WK, CAP_SC),
    ];
    if (recul) {
      const clesR = (tA, s) => [ // une clé à la fois, un pas pour chacune
        va(tA + K.pr[0][2] - 0.1, tA + K.pr[0][3] + 0.1, C1_, C2_, Math.PI, Math.PI),
        va(tA + K.pr[1][2] - 0.1, tA + K.pr[1][3] + 0.1, C2_, C3_, Math.PI, Math.PI),
        va(tA + K.recule[0], tA + K.recule[1], C3_, P_CLES[s], Math.PI, CAP_C[s]),
        va(tA + K.avance[0], tA + K.avance[1], P_CLES[s], C3_, CAP_C[s], Math.PI),
        va(tA + K.rp[1][2] - 0.1, tA + K.rp[1][3] + 0.1, C3_, C2_, Math.PI, Math.PI),
        va(tA + K.rp[0][2] - 0.1, tA + K.rp[0][3] + 0.1, C2_, C1_, Math.PI, Math.PI),
      ];
      // il suit la bouche qui recule, à partir de t0
      const suitB = (j, t0, b, P, Q) => { const xA = rangeeA(j, sorties(t0)[j], _ra, true).xm; return [t0, b, P.x, Q.x, (tv) => borne((rangeeA(j, sorties(tv)[j], _ra, true).xm - xA) / (XF[j] - xA)), P.z, Q.z, Math.PI, Math.PI]; };
      const tG = tSortie(0, E_GUIDE), tP = tSortie(0, pousseA(0)); // la main gauche guide la carotte de tG à tP
      return [
        ...clesR(V.cles, 0),
        va(V.cles + K.fin - 0.2, V.dev0, C1_, P_JOINT, Math.PI, CAP_J),
        va(V.devisse + 0.1, V.pose - 0.2, P_JOINT, PT_, CAP_J, Math.PI),
        va(V.desc0 - 0.4, V.desc - 0.2, PT_, R2a, Math.PI, Math.PI),
        va(tG - 0.6, tG + 0.1, R2a, R2g, Math.PI, Math.PI), va(tP - 0.05, tP + 0.55, R2g, R2a, Math.PI, Math.PI),
        suitB(0, tP + 0.55, V.c2, R2a, R2b),
        va(V.c2, V.chg, R2b, R3a, Math.PI, Math.PI),
        suitB(1, V.chg, V.c3, R3a, R3b),
        va(V.reprend + 0.7, V.vis0 - 0.1, R3b, P_JOINT, Math.PI, CAP_J),
        va(V.vis - 0.1, V.cles2 + 0.2, P_JOINT, C1_, CAP_J, Math.PI),
        ...clesR(V.cles2, 1),
        ...finBascule(k),
      ];
    }
    return [
      ...cles(V.cles),
      va(V.cles + K.fin, V.dev0 - 0.2, SC, PK, CAP_SC, CAP_PK),
      va(V.vis, V.cles2, PK, SC, CAP_PK, CAP_SC),
      ...cles(V.cles2),
      ...(bascule ? finBascule(k) : [
        [V.cles2 + K.fin, V.retour0 - 0.2, SC.x, xK, k(V.cles2 + K.fin, V.retour0 - 0.2), SC.z, S_K.z, CAP_SC, CAP_T],
        [V.retour0, V.pose2, xK, xT, suit(V.retour0, V.pose2, xK, xT), S_K.z, Z_A, CAP_T, CAP_T],
      ]),
    ];
  }

  /** Aide-foreur pendant le vidage : position au sol (out.p), cap (out.cap), pas faits (out.d) ; pl : place du tube. */
  function trajet(tv, out, pl) {
    const tA = V.table + (affine ? ARRIVE : 0);
    if (tv < tA) { // de la porte au panneau des clés : il se tourne, puis marche
      const t0 = F_T * T_TOUR, k = affine ? marche((tv - t0) / (tA - t0)) : lisse(tv / V.table);
      allerC.getPointAt(k, out.p);
      if (affine) out.cap = angle(angle(cap0, capCourbe(allerC, Math.max(0.02, k)), lisse(tv / T_TOUR)), CAP_SC, lisse((k - 0.65) / 0.35));
      else out.cap = angle(angle(cap0, capCourbe(allerC, 0.05), lisse(k / 0.15)), CAP_SC, lisse((k - 0.8) / 0.2));
      out.d = L_ALLER * k;
      return out;
    }
    const seg = segments(pl);
    let d = L_ALLER, x = recul ? C1_.x : SC.x, z = recul ? C1_.z : SC.z, cap = CAP_SC;
    for (const [a, b, x0, x1, f, z0, z1, c0, c1] of seg) {
      if (tv < a) break;
      const k = tv >= b ? 1 : f(tv);
      x = mix(x0, x1, k); z = mix(z0, z1, k); cap = angle(c0, c1, k);
      d += Math.hypot(x1 - x0, z1 - z0) * k;
    }
    if (tv >= V.revisse) { // retour à la porte
      const k = lisse((Math.min(tv, V.fin) - V.revisse) / (V.fin - V.revisse));
      retourC.getPointAt(k, out.p);
      out.cap = angle(angle(CAP_T, capCourbe(retourC, 0.05), lisse(k / (bascule ? 0.3 : 0.2))), cap0, lisse((k - 0.85) / 0.15)); // (par bascule : il se tourne sans se presser, le bras gauche hors du tube vidé)
      out.d = d + L_RETOUR * k;
      return out;
    }
    out.p.set(x, 0, z); out.cap = cap; out.d = d;
    if (bascule && tv >= V.retour0) placeBascule(sFin(tv), Z_VIDAGE, -1, out); // (pas : finBascule)
    return out;
  }

  const X = new THREE.Vector3(1, 0, 0), Z = new THREE.Vector3(0, 0, 1);
  const mains = [0, 1].map(() => ({ p: new THREE.Vector3(), axe: new THREE.Vector3(), poignet: new THREE.Vector3(), serre: 1, poids: 0, recul: 0.075 }));
  const regard = new THREE.Vector3();
  const _a = new THREE.Vector3(), _c = new THREE.Vector3(), _f = new THREE.Vector3();
  const fondu = (tv, a, b, dp, dl = dp) => Math.min(lisse((tv - a) / dp), 1 - lisse((tv - b + dl) / dl)); // prend à a, lâche à b

  // --- clés à tube du panneau (cles-tube.js) : 0 à gauche (main gauche, elle va sur la tête), 1 à droite (main
  // droite, sur le tube)
  const cles = creerCles(groupe);
  const JEU = R_CLE * 0.001 - rTube; // jeu des mâchoires (clé N sur un tube plus mince)
  const qRepos = cles.ok ? cles.repos.map((M) => new THREE.Quaternion().setFromRotationMatrix(M)) : [];
  const pRepos = cles.ok ? cles.repos.map((M) => new THREE.Vector3().setFromMatrixPosition(M)) : [];
  const Mc = [new THREE.Matrix4(), new THREE.Matrix4()];
  const leveM = (i, s) => (!recul ? LEVE : i === 0 && s === 1 ? LEVE_TETE : LEVE_BAS);
  const phiC = [0, 0], psiC = [0, 0], gxC = [PH[0], PH[1]]; // ouverture, relevé, prise de la main (x de l'outil)
  const _o = new THREE.Vector3(), _o2 = new THREE.Vector3(), _o3 = new THREE.Vector3(), _g = new THREE.Vector3();
  const _xt = new THREE.Vector3(), _yt = new THREE.Vector3(), _zt = new THREE.Vector3(), _ap = new THREE.Vector3();
  const _qa = new THREE.Quaternion(), _qb = new THREE.Quaternion(), _mb = new THREE.Matrix4(), _un = new THREE.Vector3(1, 1, 1);
  const _corps = { p: new THREE.Vector3(), cap: 0, d: 0 };
  // repère du joint du tube sur la bracket (clés, tête) : x sort du tube vers la tête (sens du dévissage), z à
  // l'horizontale vers l'aide-foreur, y perpendiculaire (vers le bas)
  const RJ = new THREE.Matrix4(), XJ = new THREE.Vector3(), YJ = new THREE.Vector3(), ZJ = new THREE.Vector3();
  {
    XJ.copy(U_BRACKET).negate(); ZJ.set(0, 1, 0).cross(XJ).normalize(); YJ.copy(ZJ).cross(XJ);
    RJ.makeBasis(XJ, YJ, ZJ);
  }
  /** Séquence de clés en cours au temps tv : 0 (décoller la tête), 1 (la serrer) ou −1. */
  const sequenceCles = (tv) => (!cles.ok ? -1 : tv >= V.cles && tv < V.cles + K.fin ? 0 : tv >= V.cles2 && tv < V.cles2 + K.fin ? 1 : -1);
  /** La clé i qu'on pousse vers le bas dans la séquence s : celle du tube pour décoller, celle de la tête pour serrer. */
  const bouge = (i, s) => (s === 0) === (i === 1);
  /**
   * Repère de la clé i en prise (out) pour la séquence s, manche descendu de psi (rad) ; rend dans _ap la direction
   * d'où elle vient coiffer le tube. Le z de l'outil donne le sens où la clé serre : pour décoller, la clé de la tête
   * retient (z vers la tête) pendant qu'on pousse celle du tube vers le bas ; pour serrer, l'inverse. Manches vers
   * l'aide-foreur ; le sabot de la mâchoire de liaison porte sur le tube. Calculé dans le repère du joint (RJ).
   */
  function enPrise(i, s, psi, out) {
    const sz = (s === 0) === (i === 0) ? 1 : -1;
    const beta = BETA[s][i] + psi;
    _xt.set(0, -Math.sin(beta), -Math.cos(beta)); // le manche part vers −x de l'outil
    _zt.set(sz, 0, 0);
    _yt.crossVectors(_zt, _xt);
    const ds = DIR_SABOT * RAD_, da = APPROCHE * RAD_;
    _o.set(i === 0 ? 0.035 : -D_CLE, 0, 0) // sur la tête, juste après le joint, ou sur le tube, D_CLE plus haut
      .addScaledVector(_xt, -JEU * Math.cos(ds)).addScaledVector(_yt, -JEU * Math.sin(ds));
    _ap.copy(_xt).multiplyScalar(Math.cos(da)).addScaledVector(_yt, Math.sin(da)).transformDirection(RJ);
    _o.applyMatrix4(RJ).add(J_BRACKET);
    _xt.transformDirection(RJ); _yt.transformDirection(RJ); _zt.transformDirection(RJ);
    return out.makeBasis(_xt, _yt, _zt).setPosition(_o);
  }
  /** Repère (out) de la clé d'orientation q dont la prise (x de l'outil gx, sur le manche) est en g. */
  const parPrise = (q, gx, g, out) => out.compose(_o3.set(gx, Y_MANCHE, 0).applyQuaternion(q).negate().add(g), q, _un);
  /** Clé au panneau : soulevée de son clou (kl, 2 cm ; 3 cm sans affine), glissée le long du panneau (kx), tirée au-dessus
   *  de la caisse (kz). */
  const auPanneau = (i, kl, kx, kz, out) => out.multiplyMatrices(_mb.makeTranslation((X_SORT - pRepos[i].x) * kx,
    (0.02 + LEVE_CLOU) * kl + LEVE_SORT * kz, 0.01 * kl + (Z_SORT - pRepos[i].z - 0.01) * kz), cles.repos[i]);
  /**
   * Clé i portée le long de la hanche, tête en arrière et en bas (7e vague b : plus de demi-tour, elle ne passe plus près du
   * visage) : prise de la main en g ; rend son orientation, tournée avec le corps, le haut du
   * manche penché de k × PENTE_P vers l'avant (hors de l'avant-bras).
   */
  const PENTE_P = 1.1;
  const _qc = new THREE.Quaternion(), _qd = new THREE.Quaternion(), _dr = new THREE.Vector3(), _fw = new THREE.Vector3(), _ey = new THREE.Vector3(0, 1, 0);
  function portee(i, tv, pl, g, k = 1) {
    trajet(tv, _corps, pl);
    _fw.set(Math.sin(_corps.cap), 0, Math.cos(_corps.cap)); _dr.set(-_fw.z, 0, _fw.x); // devant, à droite
    g.copy(_corps.p).addScaledVector(_dr, i ? 0.25 : -0.25).addScaledVector(_fw, 0.06).setY(1.12);
    _qc.setFromAxisAngle(_ey, _corps.cap - Math.PI).multiply(qRepos[i]);
    return _qc.premultiply(_qd.setFromAxisAngle(_dr, -PENTE_P * k)); // (−droite : le haut va vers l'avant)
  }
  /** Tour du manche poussé (rad, vers le bas), kf : 0 → 1 ; le premier tiers, le manche s'appuie et serre. */
  const tourForce = (kf) => COURSE * lisse((kf - 0.3) / 0.7);
  const _M1 = new THREE.Matrix4(), _M2 = new THREE.Matrix4(), _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _q1 = new THREE.Quaternion();
  /** Entre deux repères de clé A → B (k), la prise de la main passant de gA à gB ; arc par le devant du joint et du côté
   * d'où la clé vient coiffer le tube (av, _ap). */
  function entreCles(A, gA, B, gB, k, av, out, vite = 1) {
    A.decompose(_p1, _qa, _sj); B.decompose(_p2, _qb, _sj);
    _q1.copy(_qa).slerp(_qb, lisse(Math.min(1, k * vite)));
    // prises de la main en monde, interpolées ; la clé suit la main
    _o.set(gA, Y_MANCHE, 0).applyMatrix4(A); _o2.set(gB, Y_MANCHE, 0).applyMatrix4(B);
    const kk = lisse(k);
    _g.lerpVectors(_o, _o2, kk);
    if (av) _g.addScaledVector(ZJ, av * Math.sin(Math.PI * kk)).addScaledVector(_ap, 0.35 * av * Math.sin(Math.PI * Math.sqrt(kk)));
    return parPrise(_q1, mix(gA, gB, kk), _g, out);
  }
  /**
   * Repère de la clé i au temps tv, séquence s ; ouverture de sa mâchoire crochet (phiC[i]), relevé de son manche
   * (psiC[i], degrés) et prise de la main (gxC[i]). Pendue, soulevée, glissée le long du panneau et tirée au-dessus de la
   * caisse ; descendue le long de la cuisse ; posée sur le tube par le devant, mâchoire ouverte et manche
   * relevé (comme dans le catalogue), refermée, poussée ; ôtée, redescendue, raccrochée dans l'ordre inverse.
   */
  function poseCle(i, s, tv, pl, out) {
    const u = tv - (s ? V.cles2 : V.cles), pr = K.pr[i], rp = K.rp[i];
    // clé droite : prise haute au clou ; la main glisse au milieu du manche pendant qu'elle la passe à gauche de la lance
    // (poignet sous l'épaule)
    const gxP = i === 0 ? PH[0] : mix(PH[1], PH[0], Math.max(fondu(u, pr[2], pr[5] + 1, 0.5), fondu(u, rp[0] - 1, rp[3], 0.5)));
    phiC[i] = cles.OUVERT; psiC[i] = 0; gxC[i] = gxP;
    if (u < pr[1]) return out.copy(cles.repos[i]);
    if (u < pr[2]) return auPanneau(i, lisse((u - pr[1]) / (pr[2] - pr[1])), 0, 0, out);
    if (u < pr[3]) return auPanneau(i, 1, lisse((u - pr[2]) / (pr[3] - pr[2])), 0, out);
    if (u < pr[4]) return auPanneau(i, 1, 1, lisse((u - pr[3]) / (pr[4] - pr[3])), out);
    const tA = tv - u;
    const porte = (t, M) => parPrise(portee(i, t, pl, _g), P_COL, _g, M);
    /** Du dessus de la caisse (k = 0) à la cuisse (k = 1) : vers lui d'abord, puis en bas. */
    const versCuisse = (k) => {
      auPanneau(i, 1, 1, 1, _M1);
      _o.set(gxP, Y_MANCHE, 0).applyMatrix4(_M1); // prise au-dessus de la caisse
      // (elle bascule à plat au-dessus de la caisse, tirée vers lui et vers sa hanche, puis il la descend)
      const q = portee(i, tv, pl, _o2, lisse(k / 0.55)); // prise le long de la hanche (_o2)
      const kh = lisse((k - 0.05) / 0.7), kz = lisse((k - 0.1) / 0.9), kv = lisse((k - 0.12) / 0.85);
      _g.set(mix(_o.x, _o2.x, kh), mix(_o.y, _o2.y, kv), mix(_o.z, _o2.z, kz));
      gxC[i] = mix(gxP, P_COL, lisse((k - 0.15) / 0.6));
      return parPrise(q, gxC[i], _g, out);
    };
    if (u < pr[5]) return versCuisse((u - pr[4]) / (pr[5] - pr[4]));
    if (u >= rp[0]) { // remise au panneau
      if (u < rp[1]) return versCuisse(1 - (u - rp[0]) / (rp[1] - rp[0]));
      if (u < rp[2]) return auPanneau(i, 1, 1, 1 - lisse((u - rp[1]) / (rp[2] - rp[1])), out);
      if (u < rp[3]) return auPanneau(i, 1, 1 - lisse((u - rp[2]) / (rp[3] - rp[2])), 0, out);
      if (u < rp[4]) return auPanneau(i, 1 - lisse((u - rp[3]) / (rp[4] - rp[3])), 0, 0, out);
      return out.copy(cles.repos[i]);
    }
    gxC[i] = P_COL;
    if (u < K.monte || u >= K.bas) return porte(tv, out);
    // sur le tube
    const mv = bouge(i, s), kf = borne((u - K.bout) / (K.force - K.bout));
    const psi = mv ? tourForce(kf) : -0.03 * Math.sin(Math.PI * lisse((kf - 0.3) / 0.7)); // celle qu'on retient cède à peine
    enPrise(i, s, psi, _M2);
    phiC[i] = cles.OUVERT * (1 - lisse((u - K.contact) / (K.ferme - K.contact)) + lisse((u - K.force) / (K.ouvre - K.force)));
    psiC[i] = leveM(i, s) * (1 - lisse((u - K.contact) / (K.ferme - K.contact)) + lisse((u - K.force) / (K.ouvre - K.force)));
    gxC[i] = mix(P_POSE, P_BOUT, lisse((u - K.ferme) / (K.bout - K.ferme)) - lisse((u - K.recul) / (K.col - K.recul)));
    const kr = u < K.contact ? 1 - lisse((u - K.approche) / (K.contact - K.approche)) : lisse((u - K.ouvre) / (K.recul - K.ouvre));
    _o.setFromMatrixPosition(_M2).addScaledVector(_ap, 0.1 * kr);
    _M2.setPosition(_o);
    if (u >= K.approche && u < K.col) return out.copy(_M2);
    // de la cuisse au départ de l'approche (et retour) : la clé passe devant le joint, manche relevé en chemin
    const k = u < K.approche ? (u - K.monte) / (K.approche - K.monte) : 1 - (u - K.col) / (K.bas - K.col);
    psiC[i] = leveM(i, s) * lisse(k); gxC[i] = mix(P_COL, P_POSE, lisse(k));
    porte(tv, _M1);
    return i === 0 && recul ? entreCles(_M1, P_COL, _M2, P_POSE, k, 0.1, out, 1.4) : entreCles(_M1, P_COL, _M2, P_POSE, k, 0.06, out); // (clé de la tête : orientée avant d'arriver près du tube)
  }
  /** Prise de la main sur la clé i (out) et direction de son manche (dir), d'après son repère Mc[i]. */
  const _tmM = new THREE.Matrix4();
  const priseCle = (i, out, dir) => {
    _tmM.multiplyMatrices(Mc[i], tourManche(psiC[i], _mb));
    dir.set(-1, 0, 0).transformDirection(_tmM);
    return out.set(gxC[i], Y_MANCHE, 0).applyMatrix4(_tmM);
  };
  /**
   * (option recul) Prise de la main i sur sa clé au temps tv, séquence s : point et axe du manche, doigts dans le prolongement
   * de l'avant-bras ; au panneau et clé portée, paume vers l'intérieur ; au joint (wJ), main presque dans l'axe du
   * manche, qui vient vers lui (BI_CLE, PAUME_CLE), coude bas.
   */
  function priseMain(i, s, tv, pl, out) {
    const u = tv - (s ? V.cles2 : V.cles), wJ = fondu(u, K.monte + 0.1, K.bas, 0.8), al = PAUME_CLE[i];
    poseCle(i, s, tv, pl, Mc[i]); priseCle(i, out.point, out.axe);
    trajet(tv, _corps, pl);
    _fw.set(Math.sin(_corps.cap), 0, Math.cos(_corps.cap)); _dr.set(-_fw.z, 0, _fw.x).multiplyScalar(i ? -1 : 1); // (vers l'intérieur)
    _dg.copy(out.point).sub(_corps.p).addScaledVector(_dr, 0.24).setY(out.point.y - 1.32).normalize(); // avant-bras, coude près du flanc
    const biC = Math.asin(borne(_dg.dot(out.axe), -BIAIS_CLE, BIAIS_CLE)); // (poignet droit : main en biais sur le manche)
    _dg.addScaledVector(_ey, 0.5 * wJ * Math.sin(al)).addScaledVector(_dr, 0.5 * wJ * Math.cos(al));
    _pm.copy(_dr).multiplyScalar(1 - wJ + wJ * Math.sin(al)).addScaledVector(_ey, -wJ * Math.cos(al));
    out.serre = 1; out.part = 1; prendrePar(out, _dg, _pm, mix(biC, BI_CLE[i], wJ), out.W, 0.07);
    return out;
  }
  /** La même, lissée sur ± D_LISSE s entre la clé portée et le joint : la main tourne autour du manche sans à-coup. */
  const D_LISSE = 0.24, N_LISSE = 6, _ech = { point: new THREE.Vector3(), axe: new THREE.Vector3(), doigts: new THREE.Vector3(), W: new THREE.Vector3(), biais: 0, part: 1, serre: 1 };
  const _sW = new THREE.Vector3(), _sD = new THREE.Vector3();
  const COTE = [0, 0];
  /** Côté du manche (± 1) où est la paume de la main i, clé portée. */
  function coteMain(i, s, tA, pl) {
    if (!COTE[i]) { priseMain(i, s, tA + K.monte - 0.6, pl, _ech); _sD.copy(_ech.W).sub(_ech.point); COTE[i] = Math.sign(_sD.cross(_ech.doigts).dot(_ech.axe)) || 1; }
    return COTE[i];
  }
  function priseLisse(i, s, tv, pl, out) {
    const u = tv - (s ? V.cles2 : V.cles);
    if (u > K.monte - 0.4 && u < K.bas + 0.4) {
      _sW.set(0, 0, 0); _sD.set(0, 0, 0); let b = 0, P = 0;
      for (let n = -N_LISSE; n <= N_LISSE; n++) {
        const p = 1 - Math.abs(n) / (N_LISSE + 1); P += p;
        priseMain(i, s, tv + (n / N_LISSE) * D_LISSE, pl, _ech);
        _sW.addScaledVector(_ech.W, p).addScaledVector(_ech.point, -p); _sD.addScaledVector(_ech.doigts, p); b += p * _ech.biais;
      }
      priseMain(i, s, tv, pl, out);
      // (quand les prises d'avant et d'après se contredisent, le poignet passe du côté de l'avant-bras et du ventre)
      _dg.copy(out.point).sub(_corps.p).addScaledVector(_dr, 0.24).setY(out.point.y - 1.32).normalize();
      _sW.divideScalar(P * 0.07); const nW = 1 - Math.min(1, _sW.length()); _sW.addScaledVector(_dg, -0.6 * nW).addScaledVector(_dr, 1.6 * nW);
      out.W.copy(out.point).addScaledVector(_sW.normalize(), 0.07);
      out.doigts.copy(_sD).normalize(); out.biais = b / P;
      if (u < K.approche || u > K.col) { // de la prise portée à la prise au joint : la paume reste du même côté du manche
        _dg.copy(out.W).sub(out.point).normalize(); _pm.crossVectors(out.axe, _dg).normalize();
        const c = _pm.dot(out.doigts); if (c * coteMain(i, s, tv - u, pl) < 0) out.doigts.addScaledVector(_pm, -2 * c);
      }
      return out;
    }
    return priseMain(i, s, tv, pl, out);
  }
  /** Clés au temps tv : posées (ou pendues) ; rend la séquence en cours (−1 : aucune). */
  function poserCles(tv, pl) {
    const s = pl ? sequenceCles(tv) : -1;
    if (s < 0) { if (cles.ok) cles.ranger(); return s; }
    for (let i = 0; i < 2; i++) { poseCle(i, s, tv, pl, Mc[i]); cles.poser(i, Mc[i], phiC[i], psiC[i]); }
    return s;
  }

  // --- tête dévissée et revissée à la main, par reprises : la main gauche saisit la tête, la tourne d'un quart de tour, la
  // lâche et revient (valeurs d'aspect, non validées). Dévissée : N_TOURS ; revissée : jusqu'à COURSE du serrage, que
  // les clés finissent.
  const N_REP = 8, TOT = N_TOURS * 2 * Math.PI, R_MAIN = 0.062, AL_0 = 66 * RAD_, AL_1 = AL_0 - TOT / N_REP; // reprises ; tour complet ; poignet à l'axe
  const A_MAIN = 77 * RAD_; // la main va de +A_MAIN à −A_MAIN autour de la tête (0 : devant, + : dessous)
  /** Reprise en cours, k : 0 → 1 sur toutes : avancement de la tête (0 → 1), place de la main (0 → 1), écart, serrage. */
  const _rep = { a: 0, h: 0, ecart: 0, serre: 1 };
  function reprise(k) {
    const f = Math.min(N_REP - 1e-6, k * N_REP), n = Math.floor(f), r = f - n, der = n === N_REP - 1;
    const kt = lisse((r - 0.13) / 0.53);
    _rep.a = (n + kt) / N_REP;
    _rep.h = r < 0.66 || der ? kt : 1 - lisse((r - 0.73) / 0.27);
    _rep.ecart = !der && r > 0.66 ? 0.03 * Math.sin(Math.PI * borne((r - 0.66) / 0.34)) : 0;
    _rep.serre = !der && r > 0.66 ? 0.35 + 0.65 * lisse((r - 0.92) / 0.08) : n === 0 ? lisse(r / 0.13) : 1;
    return _rep;
  }
  const kDev = (tv) => borne((tv - V.dev0 - 0.5) / (V.devisse - V.dev0 - 0.5));
  const kVis = (tv) => borne((tv - V.vis0 - 0.3) / (V.vis - V.vis0 - 1.2));
  /** Rotation de la tête (rad, sens du dévissage) sur le tube au temps tv, et sa sortie le long de l'axe (m). */
  function rotTete(tv) {
    if (tv < V.dev0) return 0;
    if (tv < V.vis0) return TOT * reprise(kDev(tv)).a;
    if (tv < V.cles2) return COURSE + (TOT - COURSE) * (1 - reprise(kVis(tv)).a);
    return COURSE - tourForce(borne((tv - V.cles2 - K.bout) / (K.force - K.bout)));
  }

  /** Marteau, bloc et carotte rangés (vidage pas commencé) : la carotte n'est pas montrée. */
  function ranger(tete) {
    if (recul) complementPose.delete('aide-foreur');
    for (const m of marteau) poserMobile(m, _m.identity());
    if (blocP) poserMobile(blocP, _m.identity());
    if (cles.ok) cles.ranger();
    carotte.count = 0;
    teteEnPlace(tete);
  }

  // --- penché du tronc (rad) et genoux pliés (m) en plus de la pose de base (valeurs d'aspect, non validées) : il se
  // penche au-dessus de la table vers le panneau des clés, vers le joint, la caisse et la rangée avant
  function pencheA(tv, out) {
    let pe = 0, pl = 0;
    for (const tA of [V.cles, V.cles2]) {
      const u = tv - tA;
      const kp = fondu(u, K.pr[0][0], K.pr[1][5], 0.6), kr = fondu(u, K.rp[1][0], K.rp[0][5], 0.6); // prise, raccrochage
      const kw = fondu(u, K.monte, K.bas, 0.6);
      // clé droite glissée à gauche de la lance (X_SORT) : il se penche un peu plus pour l'atteindre
      const kx = Math.max(fondu(u, K.pr[1][2] + 0.3, K.pr[1][4], 0.4), fondu(u, K.rp[1][1], K.rp[1][2] + 0.6, 0.4));
      if (affine) { pe += 0.18 * kp + 0.15 * kr + 0.12 * kw + 0.12 * kx; pl += 0.02 * kw; } // au panneau : debout, genoux tendus (poignet sous l'épaule)
      else { pe += 0.22 * kp + 0.3 * kr + 0.12 * kw; pl += 0.05 * Math.max(kp, kr) + 0.02 * kw; }
    }
    const kt = fondu(tv, V.dev0 - 0.4, V.vis + 0.2, 0.6); // au coin de la table, devant le joint
    const kc = fondu(tv, V.desc, V.c3, 0.6); // carotte
    const kb = Math.max(fondu(tv, V.tire, V.desc0, 0.4), recul ? 0 : kc, fondu(tv, V.bloc0, V.vis0, 0.5)); // tête, carotte, bloc
    pe += 0.22 * kt + 0.2 * kb; pl += 0.04 * kt + 0.05 * kb;
    if (recul) { const kr = fondu(tv, V.desc - 0.8, V.c3, 0.7); pe -= 0.06 * kr; pl += 0.1 * kr; } // (recul : il suit la bouche, tout près : genoux pliés, dos moins penché)
    out.penche = pe; out.plie = pl;
    return out;
  }

  // --- (option recul, 7e vague b) tenue du corps, de l'arrivée au panneau aux clés raccrochées : [temps, tronc penché (rad),
  // genoux pliés (m), pied gauche avancé et droit reculé (0 → 1, un pied devant l'autre)]. Tronc à 20° au plus, du bassin au cou (≈ 0,55 rad ici : le haut du dos en prend une part) ;
  // il se redresse entre deux gestes. Donnée à personnage.js par complementPose (le tronc ne se penche plus de lui-même
  // vers les mains, coudes naturels). Valeurs d'aspect, non validées.
  const TENUE = [];
  if (recul) {
    const cles = (A) => { for (const [u, ...x] of [[0.6, 0.06, 0, 0], [1.4, 0.48, 0, 0], [2.7, 0.44, 0, 0], [3.4, 0.2, 0, 0], [4.1, 0.5, 0, 0], [5.6, 0.46, 0, 0],
      [6.6, 0.05, 0, 0], [7.8, 0.06, 0, 0], [8.5, 0.26, 0.02, 1], [K.bout, 0.22, 0.02, 1], [K.force, 0.3, 0.09, 1], [K.ouvre, 0.28, 0.07, 1], [K.col, 0.22, 0.02, 1], [12.3, 0.05, 0, 0],
      [13.4, 0.08, 0, 0], [14.1, 0.46, 0, 0], [15.7, 0.5, 0, 0], [16.35, 0.24, 0, 0], [16.95, 0.44, 0, 0], [18.2, 0.48, 0, 0], [K.fin, 0.14, 0, 0]]) TENUE.push([A + u, ...x]); };
    TENUE.push([0, 0.04, 0, 0]);
    cles(V.cles);
    for (const x of [[V.dev0, 0.12, 0, 0], [V.dev0 + 0.6, 0.38, 0.01, 1], [V.dev0 + 3, 0.34, 0.03, 1], [V.devisse, 0.4, 0.01, 1], [V.tire + 0.2, 0.4, 0, 0], [V.pose, 0.4, 0.03, 0], [V.desc0 - 0.1, 0.42, 0, 0],
      [V.desc, 0.48, 0.05, 1], [V.c2 - 0.5, 0.48, 0.05, 1], [(V.c2 + V.chg) / 2, 0.44, 0.02, 0.4], [V.chg + 0.4, 0.47, 0.04, 1], [V.c3, 0.47, 0.04, 1], [V.monte - 0.1, 0.42, 0, 1],
      [V.bloc0 + 1.0, 0.42, 0.02, 1], [V.bloc - 0.5, 0.49, 0.04, 1], [V.bloc + 0.4, 0.38, 0.02, 0], [V.vis0 - 0.2, 0.36, 0, 0], [V.vis0 + 0.4, 0.38, 0.01, 1], [V.vis0 + 3.2, 0.34, 0.03, 1],
      [V.vis - 0.6, 0.38, 0.01, 1], [V.vis + 0.1, 0.1, 0, 0]]) TENUE.push(x);
    cles(V.cles2);
    TENUE.push([V.cles2 + K.fin + 0.3, 0.05, 0, 0]);
  }
  const _ten = { penche: 0, plie: 0, fente: 0, leve: 0 };
  function tenueA(tv) {
    let i = 0; while (i < TENUE.length - 2 && tv > TENUE[i + 1][0]) i++;
    const A = TENUE[i], B = TENUE[i + 1], k = lisse((tv - A[0]) / (B[0] - A[0]));
    _ten.penche = mix(A[1], B[1], k); _ten.plie = mix(A[2], B[2], k); _ten.fente = mix(A[3], B[3], k);
    _ten.leve = Math.abs(B[3] - A[3]) * Math.sin(Math.PI * k);
    return _ten;
  }
  const PIED_FIN = longueur > 3.6 ? 0 : 1; // pied qui part vers le tube après les clés : le même qu'avant la 7e vague b (tube NQ plus long : autre parité)
  const FENTE = [0.09, -0.17], T_COR0 = V.table + ARRIVE + 0.1, T_COR1 = V.cles2 + K.fin + 0.3; // pieds avancé, reculé (m)
  const _pf = [new THREE.Vector3(), new THREE.Vector3()], _cf = new THREE.Vector3();
  let tvPose = -1, pasCales = false;
  /** Pose de l'aide-foreur complétée (complementPose) : tronc, genoux, pieds l'un devant l'autre, coudes naturels. */
  function completer(e) {
    const tv = tvPose;
    if (tv < 0.5 || tv >= V.retour0 - 0.7) pasCales = false;
    if (!(tv >= T_COR0 && tv < T_COR1)) return e;
    if (!pasCales && tv >= T_COR1 - 0.35 && e.balance) { premierPas(e.balance, PIED_FIN); pasCales = true; } // (même pied qu'avant pour la suite)
    const h = tenueA(tv), w = Math.min(lisse((tv - T_COR0) / 0.5), 1 - lisse((tv - T_COR1 + 0.5) / 0.5));
    const fx = Math.sin(e.cap), fz = Math.cos(e.cap);
    for (let i = 0; i < 2; i++) {
      _pf[i].copy(e.pieds[i]); _pf[i].x += fx * FENTE[i] * h.fente; _pf[i].z += fz * FENTE[i] * h.fente;
      _pf[i].y += 0.05 * h.leve * (i ? 1 : 0.8);
    }
    return Object.assign({}, e, { pieds: _pf, penche: h.penche, penchePlus: 0, plie: h.plie, tourneMax: 0.26, brasNaturel: w });
  }

  /**
   * Pose du vidage au temps tv (s ; V.fin et plus : fini). pl : bout avant du tube à sa place sur la table (monde) ;
   * run : numéro de la tige (morceaux) ; tube et tete (objet qui montre sa tête, enfant du tube ; userData.x0 : sa
   * place) : null pour ne montrer que la carotte rangée et le bloc (tube ailleurs). Renvoie les cibles des mains de
   * l'aide-foreur (monde : point tenu p, axe, poignet), son regard, le penché du tronc et les genoux pliés, ou null.
   */
  const _penche = { penche: 0, plie: 0 };
  function poser(tv, pl, run, tube, tete) {
    for (const m of mains) { m.poids = 0; m.serre = 1; m.part = 0; m.recul = 0.075; m.axe.copy(X); }
    tvPose = tv;
    if (recul && tube && tv < V.fin) complementPose.set('aide-foreur', completer); else if (recul) complementPose.delete('aide-foreur');
    for (const m of marteau) poserMobile(m, _m.identity());
    morceaux(run); nRunVu = run; ecrireBloc(run);
    const pl0 = pl || _f.set(-5.28, 1.125, -1.86);
    // --- tube (repère du tube : origine au bout avant, x vers le boîtier d'arrache-carotte)
    tubeA(Math.min(tv, V.fin), pl0, _b, _u);
    _c.copy(_b).addScaledVector(_u, LB); // bout avant
    _qt.setFromUnitVectors(X, _u);
    _Mt.compose(_c, _qt, _s.set(1, 1, 1));
    if (tube) { tube.matrix.copy(_Mt); tube.matrixWorldNeedsUpdate = true; }
    // --- tête : dévissée à la main par reprises, sortie du filet, posée dans C9 ; reprise, revissée, serrée aux clés
    let tenueTete = false; // la tête n'est pas sur le tube (portée ou posée)
    const SORT = PAS * N_TOURS; // sortie le long de l'axe une fois dévissée
    if (tete && tube && tv < V.fin) {
      const rot = rotTete(tv);
      if (tv < V.dev0) { teteEnPlace(tete); jointSurTube(_Mt, 0, 0, _Mj); }
      else if (tv < V.devisse) poserTeteA(tete, _Mt, jointSurTube(_Mt, rot, SORT * rot / TOT, _Mj));
      else if (tv < V.vis0) {
        tenueTete = true;
        const kt = lisse((tv - V.devisse) / (V.tire - V.devisse));
        jointSurTube(_Mt, TOT, SORT + 0.06 * kt, _Mj2); // sortie du filet, au bout du tube sur la bracket
        jointC9(_Mj);
        if (tv < V.tire) _Mj.copy(_Mj2);
        else if (tv < V.pose) entre(_Mj2, _Mj, lisse((tv - V.tire) / (V.pose - V.tire)), 0.1, _Mj);
        else if (tv >= V.reprend + 0.8) entre(_Mj, _Mj2, lisse((tv - V.reprend - 0.8) / (V.vis0 - V.reprend - 0.8)), 0.1, _Mj);
        poserTeteA(tete, _Mt, _Mj);
      } else if (tv < V.vis0 + 0.3) { // enfoncée dans le filet
        poserTeteA(tete, _Mt, jointSurTube(_Mt, TOT, SORT + 0.06 * (1 - lisse((tv - V.vis0) / 0.3)), _Mj));
      } else if (tv < V.cles2) poserTeteA(tete, _Mt, jointSurTube(_Mt, rot, SORT * (rot - COURSE) / (TOT - COURSE), _Mj));
      else poserTeteA(tete, _Mt, jointSurTube(_Mt, rot, 0, _Mj));
    } else teteEnPlace(tete);
    // --- carotte : visible dès que la tête quitte le filet ; elle vient au bout du tube, retenue par la main, puis
    // glisse dans C2 de V.desc à V.c2, dans C3 de V.chg à V.c3
    const vue = !tube || tv >= V.devisse;
    carotte.count = vue ? pieces.length : 0;
    let tete2 = 0; // place du morceau de tête de la carotte qui sort (distance de la bouche, négative : sorti)
    if (carotte.count) {
      const kr = sorties(tv), kr2 = !tube ? 1 : kr[0], k3s = !tube ? 1 : kr[1];
      poserMorceaux(n3, pieces.length, 0, kr2, _b, _u, _qt, 0, false);
      poserMorceaux(0, n3, 1, k3s, _b, _u, _qt, (1 - kr2) * (lg[0] + 0.03) + 0.04 * (1 - k3s), kr2 < 1);
      carotte.instanceMatrix.needsUpdate = true;
      tete2 = tv < V.chg ? -kr2 * (lg[0] + 0.03) : -k3s * (lg[1] + 0.03);
    }
    // --- bloc de profondeur : pris au bout de C8, debout au bout droit de la rangée C3 (après la carotte la plus profonde)
    const bA = V.bloc0 + 0.6, bF = V.bloc - 0.5;
    const finBloc = _a.set(X_FIN3 - BLOC / 2, FOND + hBloc / 2, Z_C3);
    if (blocP) {
      const k = !tube ? 1 : lisse((tv - bA) / (bF - bA));
      _v.copy(cBloc).lerp(finBloc, k); _v.y += 0.1 * Math.sin(Math.PI * k);
      poserMobile(blocP, _m.makeTranslation(_v.x - cBloc.x, _v.y - cBloc.y, _v.z - cBloc.z));
    }
    // --- clés à tube : pendues au panneau, sauf pendant leurs deux séquences
    const seqC = poserCles(tube ? tv : V.fin, pl);
    if (tv >= V.fin || !tube) return null;
    trajet(tv, _corps, pl);
    pencheA(tv, _penche);
    // poitrine (approchée) : le poignet se place entre la prise et elle
    _fw.set(Math.sin(_corps.cap), 0, Math.cos(_corps.cap));
    _ch.copy(_corps.p).setY(1.48 - 0.25 * (1 - Math.cos(_penche.penche)) - _penche.plie).addScaledVector(_fw, 0.06 + 0.5 * Math.sin(_penche.penche));
    // une prise posée par-dessus une autre (fondus qui se chevauchent) : la nouvelle passe devant selon son poids
    const tenir = (i, p, axe = X, recul = 0.075, poids = 1, poignet = null, serre = 1) => {
      if (poids <= 1e-4) return mains[i];
      const m = mains[i], wt = poids + m.poids * (1 - poids), a = wt > 1e-6 ? poids / wt : 1;
      if (!poignet) { // vers la poitrine, perpendiculaire à ce qui est tenu (la main ne se retourne pas d'un coup)
        _wq.subVectors(_ch, p); _wq.addScaledVector(axe, -_wq.dot(axe));
        if (_wq.lengthSq() < 1e-6) _wq.crossVectors(axe, _fw);
        poignet = _wq.normalize().multiplyScalar(recul).add(p);
      }
      m.p.lerp(p, a); m.axe.lerp(axe, a); m.poignet.lerp(poignet, a);
      if (m.axe.lengthSq() < 1e-6) m.axe.copy(axe); else m.axe.normalize();
      m.recul = mix(m.recul, recul, a); m.serre = mix(m.serre, serre, a); m.poids = wt; return m;
    };
    const surTube = (d, out) => out.copy(_b).addScaledVector(_u, d); // point du tube à d du joint (vers le haut)
    regard.set(-6.6, 1.06, -1.95);
    // --- tube porté de la bracket à sa place couchée : deux mains, jamais plus haut que l'épaule
    if (bascule && tv >= V.retour0 - 0.7 && tv < V.lache2 + 0.9) { // par bascule, à l'envers (voir sFin)
      const sb = sFin(Math.min(tv, V.pose2));
      // il lâche la lance posée au plancher (les mains s'ouvrent, puis partent), va près du milieu et le reprend
      const r2 = tFB('r2'), r3 = tFB('r3');
      const w = tv < r2 + 0.6 ? fondu(tv, V.retour0 - 0.7, r2 + 0.6, 0.7, 0.6) : fondu(tv, r3 - 0.5, V.lache2 + 0.9, 0.8, 0.9);
      const sP = tv < r2 + 0.6 ? Math.max(sb, S_LEVE) : Math.min(sb, 2);
      poseBascule(sP, _o3, _qt2, _hb);
      const ouvre = 0.075 + 0.05 * (tv < r2 + 0.6 ? lisse((tv - r2) / 0.3) : lisse((tv - V.pose2) / 0.4));
      // tube à la hanche droite (fin de la bascule, marche jusqu'à sa place) : prises du portage (mainPortage), la droite
      // près du centre de gravité, la gauche devant le ventre ; elles glissent le long du tube depuis celles de la bascule
      const kH = tv < r2 + 0.6 ? 0 : kHanche(sP);
      const leve = 0.1 * lisse((tv - V.lache2) / 0.6); // mains lâchées : elles remontent avant de partir (hors du tube)
      _fw.set(Math.sin(_corps.cap), 0, Math.cos(_corps.cap)); _dr.set(-_fw.z, 0, _fw.x); // devant, à droite (côté tube)
      let serreG = 1;
      for (let i = 0; i < 2; i++) {
        const av = (i === 1 ? PORT.cote : PORT.devant).av; // (prises du portage, portage-hanche.js)
        const dB = _wq2.subVectors(_hb[i], _Lb).dot(_ub);
        const dH = Math.max(0.1, Math.min(longueur - 0.1, _wq2.copy(_corps.p).addScaledVector(_fw, av).sub(_Lb).dot(_ub)));
        _A1.copy(_Lb).addScaledVector(_ub, dH); // prise à la hanche, poignet au-dessus, un peu vers le corps
        _pH.point.copy(_A1); _pH.axe.copy(_ub); mainPortage(i === 1, _pH, _dr, _fw, _A2, ouvre);
        _A4.copy(_A1); // (point tenu à la hanche)
        _A1.copy(_Lb).addScaledVector(_ub, mix(dB, dH, kH));
        _wq.subVectors(_ch, _A1); _wq.addScaledVector(_ub, -_wq.dot(_ub)).normalize(); // (poignet vers la poitrine)
        _wq2.copy(_A1).addScaledVector(_wq, ouvre); _A3.copy(_A2);
        if (kH > 0) { _A3.sub(_A4).add(_A1); autourDuTube(_wq2, _A1, _A3, _A1, _ub, _dr, kH); } else _A3.copy(_wq2);
        _A1.y += leve; _A3.y += leve;
        if (affine && i === 0 && tv >= r2 && tv < r3) { // (affine) la main gauche reste sur le tube posé et court le long
          // du tube, de la lance vers le milieu, pendant qu'il marche (paume dessus) ; valeur non validée
          poseBascule(S_LEVE, _o3, _qt2, _hb2); poseBascule(2, _o3, _qt2, _hb3);
          const pt = _hb2[0].lerp(_hb3[0], lisse((S_LEVE - Math.max(2, Math.min(S_LEVE, sb))) / (S_LEVE - 2)));
          _wq.subVectors(_ch, pt).setY(0).normalize().multiplyScalar(0.55).add(_ey).normalize();
          const lache = lisse((tv - r2) / 0.3) * (1 - lisse((tv - r3 + 0.4) / 0.4));
          _wq2.subVectors(_ch, pt); _wq2.addScaledVector(_ub, -_wq2.dot(_ub)).normalize();
          _A3.copy(pt).addScaledVector(_wq2, 0.075).lerp(_A4.copy(pt).addScaledVector(_wq, 0.075), lache);
          tenir(0, pt, _ub, 0.075, 1, _A3); serreG = 1 - 0.65 * lache;
          continue;
        }
        tenir(i, _A1, _ub, ouvre, affine && i === 0 && tv >= r3 && tv < r3 + 0.3 ? 1 : w, _A3);
        if (kH > 0) { const m = mains[i]; (m.doigts || (m.doigts = new THREE.Vector3())).copy(_pH.doigts); m.biais = _pH.biais; m.part = kH; }
      }
      mains[0].serre = mains[1].serre = 1 - (ouvre - 0.075) / 0.05;
      if (affine && tv >= r2 && tv < r3) mains[0].serre = serreG;
      if (sb > 2.5) regard.copy(_hb[0]).addScaledVector(_ub, -0.3); // la lance
      else if (sb > 1.9) regard.copy(F2);
      else if (sb > 0.3) regard.copy(CREUX); // le haut du tube qui sort du Y
      else regard.copy(C_PLACE); // sa place sur la caisse
    }
    if (!bascule && tv >= V.retour0 - 0.7 && tv < V.lache2 + 0.2) {
      const w = fondu(tv, V.retour0 - 0.7, V.lache2 + 0.2, 0.7, 0.6);
      const h = prisesChemin(Math.max(Math.min(tv, V.pose2), V.retour0), pl0);
      tenir(0, h[0], _uh, 0.075, w); tenir(1, h[1], _uh, 0.075, w);
      const versLance = tv >= V.retire; // le bout de la lance qui glisse sur la caisse, sinon la bracket
      regard.copy(versLance ? _o3.copy(h[0]).addScaledVector(_uh, -0.8) : CREUX);
    }
    // --- clés à tube : chaque main tient sa clé (gauche : celle de la tête ; droite : celle du tube)
    if (seqC >= 0) {
      const u = tv - (seqC ? V.cles2 : V.cles);
      for (let i = 0; i < 2; i++) {
        const w = fondu(u, K.pr[i][0], K.rp[i][5], K.pr[i][1] - K.pr[i][0], K.rp[i][5] - K.rp[i][4]);
        priseCle(i, _o3, _a2);
        // poignet : du côté de la poitrine, perpendiculaire au manche ; la normale de la clé (son z) le garde du même
        // côté quand le manche passe vers la poitrine en se retournant
        _wq.subVectors(_ch, _o3); _wq.addScaledVector(_a2, -_wq.dot(_a2)).normalize();
        _zc.set(0, 0, 1).transformDirection(Mc[i]);
        const dz = _zc.dot(_wq); if (Math.abs(dz) > 0.25) sgZ[i] = Math.sign(dz);
        _wq.addScaledVector(_zc, 0.6 * sgZ[i]).normalize();
        // clé droite pendue (prise, raccrochage) : poignet un peu au-dessus du manche, l'avant-bras passe haut sur le tube
        if (affine && i === 1) _wq.addScaledVector(_ey, Math.max(0.45 * fondu(u, K.pr[1][0], K.pr[1][2] + 0.2, 0.3), 0.8 * fondu(u, K.rp[1][3] - 0.3, K.rp[1][5], 0.3))).normalize();
        // main qui arrive au panneau ou qui en repart : par le devant de la poitrine, au-dessus du tube (pas à travers)
        if (affine && (u < K.pr[i][1] || u >= K.rp[i][4])) _o3.addScaledVector(_fw, -0.22 * (1 - w)).y += 0.04 * (1 - w);
        if (!recul) tenir(i, _o3, _a2, 0.035, w, _wq2.copy(_o3).addScaledVector(_wq, 0.035));
        else { // main donnée, poignet droit : au panneau, paume vers l'intérieur, doigts devant ; clé portée, doigts vers le
          // bas ; au joint, paume dessus, doigts vers l'intérieur et vers le tube (le manche vient vers lui)
          _g2.copy(_o3); priseCle(i, _o2, _a2); _g2.sub(_o2); // (écart de la main qui arrive au panneau ou en repart)
          priseLisse(i, seqC, tv, pl, _P);
          _P.point.add(_g2); _P.W.add(_g2);
          poserPrise(i, w);
        }
      }
      if (recul) { // l'autre main, libre, prend appui sur le bord de la caisse (pas dans la table)
        for (const [i, a, b] of [[1, K.pr[0][0] + 0.1, K.pr[1][0] + 0.1], [1, K.rp[1][5] - 0.1, K.fin]]) {
          const w = fondu(u, a, b, 0.5, 0.45);
          if (w <= 0) continue;
          appuiBord(i, _corps.p.x + (i ? 0.24 : -0.24)); poserPrise(i, w);
        }
      }
      const panneau = (j) => u < K.pr[j][5] || u >= K.rp[j][0];
      if (u < K.pr[0][5]) priseCle(0, regard, _a2);
      else if (u < K.pr[1][5]) priseCle(1, regard, _a2);
      else if (u >= K.rp[1][0] && u < K.rp[1][4]) priseCle(1, regard, _a2);
      else if (u >= K.rp[0][0] && u < K.rp[0][5]) priseCle(0, regard, _a2);
      else if (!panneau(0) && u >= K.monte - 0.4 && u < K.bas) regard.copy(J_BRACKET);
      else regard.copy(J_BRACKET).lerp(pRepos[0] || J_BRACKET, 0.5);
    }
    // --- main gauche sur la tête : tournée par reprises (poignet qui fait le tour de la tête), sortie du filet,
    // portée dans C9 ; reprise, enfoncée et revissée
    const pTete = (out) => out.set(-0.1, 0, 0).applyMatrix4(_Mj); // sur la tête, 10 cm sous le joint (repère du joint)
    const autour = (A, al, r, out) => out.copy(A).addScaledVector(ZJ, Math.cos(al) * r).addScaledVector(YJ, Math.sin(al) * r);
    const dessus = (A, out) => out.copy(A).addScaledVector(YJ, -R_MAIN); // poignet au-dessus (YJ : vers le bas)
    if (recul) gestesRecul(tv);
    if (!recul && tete && tv >= V.dev0 && tv < V.pose + 0.4) {
      pTete(_o3);
      if (tv < V.devisse) {
        const r = reprise(kDev(tv));
        autour(_o3, A_MAIN * (1 - 2 * r.h), R_MAIN + r.ecart, _o2);
        tenir(0, _o3, _u, 0.06, lisse((tv - V.dev0) / 0.5), _o2, r.serre);
        regard.copy(J_BRACKET);
      } else {
        autour(_o3, -A_MAIN, R_MAIN, _o2); // dernière reprise finie en haut de la tête
        if (tv >= V.tire) _o2.lerp(_g.copy(_o3).add(_dr.set(0, R_MAIN, 0)), lisse((tv - V.tire) / (V.pose - V.tire)));
        tenir(0, _o3, _a2.set(-1, 0, 0).transformDirection(_Mj), 0.06, 1 - lisse((tv - V.pose) / 0.4), _o2);
        regard.copy(_o3);
      }
    }
    // tête reprise dans C9, portée au bout du tube, enfoncée, revissée par reprises
    if (!recul && tete && tv >= V.reprend && tv < V.vis) {
      pTete(_o3);
      if (tv < V.vis0 + 0.3) {
        const k = lisse((tv - V.reprend - 0.8) / (V.vis0 - V.reprend - 0.8));
        _o2.copy(_o3).add(_dr.set(0, R_MAIN, 0)).lerp(autour(_o3, -A_MAIN, R_MAIN, _g), k);
        tenir(0, _o3, _a2.set(-1, 0, 0).transformDirection(_Mj), 0.06, lisse((tv - V.reprend) / 0.8), _o2);
        regard.copy(_o3);
      } else {
        const r = reprise(kVis(tv));
        autour(_o3, -A_MAIN * (1 - 2 * r.h), R_MAIN + r.ecart, _o2);
        tenir(0, _o3, _u, 0.06, 1 - lisse((tv - V.vis + 0.85) / 0.85), _o2, r.serre);
        regard.copy(J_BRACKET);
      }
    }
    // --- main droite sur le tube : au-dessus du joint pendant qu'on tourne la tête, puis au bout du tube (elle retient
    // la carotte) quand la tête sort, puis plus haut pour descendre le tube
    if (!recul && tv >= V.dev0 - 0.3 && tv < V.monte + 1.0) {
      const d = tv < V.devisse ? 0.08 : tv < V.desc0 - 0.5 ? mix(0.08, 0.02, lisse((tv - V.devisse) / (V.tire - V.devisse)))
        : mix(0.02, dDesc, lisse((tv - V.desc0 + 0.5) / 0.5));
      tenir(1, surTube(d, _o3), _u, 0.075, fondu(tv, V.dev0 - 0.3, V.monte + 1.0, 0.6, 0.9));
    }
    if (!recul && tv >= V.vis0 - 0.6 && tv < V.vis + 0.3) tenir(1, surTube(0.08, _o3), _u, 0.075, fondu(tv, V.vis0 - 0.6, V.vis + 0.3, 0.6, 0.9));
    // --- main gauche : de la tête posée au bout du tube (la carotte), descente, carotte guidée dans la rangée, tube remonté
    if (!recul && tv >= V.pose && tv < V.monte + 0.5) {
      const P = surTube(0.02, _A1); // bout du tube, les doigts devant la bouche
      const W = _A2.subVectors(_ch, P).normalize().multiplyScalar(0.075).add(P);
      const ax = _A3.copy(_u);
      const k0 = lisse((tv - V.pose) / (V.desc0 - 0.5 - V.pose));
      if (k0 < 1) { // elle part de la tête posée dans C9
        pTete(_g2); _g.copy(_g2).add(_dr.set(0, R_MAIN, 0));
        P.lerpVectors(_g2, P, k0); W.lerpVectors(_g, W, k0);
        ax.lerpVectors(_a2.set(-1, 0, 0).transformDirection(_Mj), _u, k0).normalize();
      }
      // guidée : la main se pose sur le train qui sort, glisse avec lui (≈ 0,22 m), revient au bord de la bouche
      const guide = (j, ka, kb) => {
        const kg = fondu(tv, ka, kb, 0.35);
        if (kg <= 0) return;
        const xE = j ? E_C3.x : E_C2.x, zr = j ? Z_C3 : Z_C2, dpl = Math.max(0, -tete2 - 0.06); // longueur sortie (au-delà de 6 cm)
        const cyc = 0.3, n = Math.floor(dpl / cyc), r = dpl - n * cyc;
        const off = r < 0.22 ? r : 0.22 * (1 - lisse((r - 0.22) / 0.08));
        const lev = r < 0.22 ? 0 : 0.035 * Math.sin(Math.PI * (r - 0.22) / 0.08);
        _g.set(xE - 0.09 - off, FOND + 2 * rCarotte + 0.005 + lev, zr);
        P.lerp(_g, kg); W.lerp(_g.add(_dr.set(0.02, 0.055, 0.03)), kg); ax.lerp(X, kg).normalize();
      };
      guide(0, V.desc + 0.1, V.c2 - 0.3);
      guide(1, V.chg + 0.2, V.c3 - 0.5);
      if (tv >= V.c3 - 0.4) { // sur le tube, plus haut, pour le remonter
        const k = lisse((tv - V.c3 + 0.4) / 0.4);
        surTube(0.12, _g); P.lerp(_g, k); W.lerp(_g.addScaledVector(_wq.subVectors(_ch, _g).normalize(), 0.075), k); ax.lerp(_u, k).normalize();
      }
      tenir(0, P, ax, 0.075, 1 - lisse((tv - V.monte - 0.1) / 0.4), W);
      regard.copy(_b);
      if (tv >= V.desc && tv < V.c3 - 0.3 && !(tv >= V.c2 - 0.3 && tv < V.chg + 0.2)) { // le morceau de tête qui sort
        const j = tv >= V.chg ? 1 : 0, xE = j ? E_C3.x : E_C2.x;
        regard.set(Math.max(X_G + 0.1, xE + tete2 - 0.05), FOND, j ? Z_C3 : Z_C2);
      }
    }
    // --- bloc de profondeur : main gauche, pris au bout de C8, posé debout au bout de C3
    if (!recul && blocP && tv >= V.bloc0 - 0.2 && tv < V.bloc + 0.3) {
      const k = lisse((tv - bA) / (bF - bA));
      _v.copy(cBloc).lerp(finBloc, k); _v.y += 0.1 * Math.sin(Math.PI * k);
      _o3.set(_v.x, _v.y + hBloc / 2 - 0.012, _v.z);
      const b0 = affine ? V.bloc0 + 0.05 : V.bloc0 - 0.2; // (affine : la main lâche le tube remonté, puis va au bloc)
      tenir(0, _o3, Z, 0.05, fondu(tv, b0, V.bloc + 0.3, affine ? 0.5 : 0.6, 0.5), _o2.copy(_o3).add(_dr.set(0, 0.05, 0.035)));
      regard.copy(_v);
    }
    // main en chemin d'une prise à l'autre : elle lâche, s'ouvre et va à la suivante (pas fermée dans le vide)
    const enChemin = (i, a, b) => {
      const k = fondu(tv, a, b, 0.15);
      if (k > 0) { mains[i].serre = Math.min(mains[i].serre, 1 - 0.8 * k); mains[i].poids = Math.min(mains[i].poids, 1 - 0.1 * k); }
    };
    if (affine && !recul) {
      enChemin(0, V.pose + 0.05, V.desc0 - (recul && pTable ? 0.4 : 0.55)); // de la tête posée dans C9 au bout du tube (sur la table : plus loin, main ouverte jusqu'au bout)
      enChemin(0, V.monte + 0.05, bA - 0.1); // du tube remonté au bloc
      enChemin(0, bF + 0.05, V.reprend + 0.7); // du bloc posé à la tête
    }
    if (recul && tv < V.retour0 - 0.7) _penche.penche = _penche.plie = 0; // (tronc et genoux : completer)
    return { mains, regard, penche: _penche.penche, plie: _penche.plie };
  }

  // --- (option recul, 7e vague b) mains, de la tête dévissée à la tête revissée : suites de prises. Une prise est écrite
  // dans _P (point tenu, axe, doigts, biais, part ; W : poignet ; serre) ; entre deux prises, la main s'ouvre, s'écarte et
  // va à la suivante. Règles : une main DESSOUS le tube, jamais plus près de la bouche que D_BOUCHE ; aucune main devant
  // la bouche ni entre la carotte et la caisse ; la main qui guide la carotte est à D_GUIDE au moins de la bouche.
  const nouvelle = () => ({ point: new THREE.Vector3(), axe: new THREE.Vector3(1, 0, 0), doigts: new THREE.Vector3(0, 0, -1), biais: 0, part: 1, W: new THREE.Vector3(), serre: 1 });
  const _P = nouvelle(), _P2 = nouvelle(), DEVANT = new THREE.Vector3(0, 0, -1), BAS = new THREE.Vector3(0, -1, 0), HAUT_ = new THREE.Vector3(0, 1, 0);
  const _dg = new THREE.Vector3(), _pm = new THREE.Vector3();
  const D_BOUCHE = 0.1, D_GUIDE = 0.27, E_GUIDE = 2 * POUSSE; // (E_GUIDE : carotte sortie avant que la main la touche)
  /** Prise sur le tube à d de la bouche (ou du joint) : dessous (paume vers le haut) ou dessus. */
  function surTubeP(d, dessous, biais, out) {
    out.point.copy(_b).addScaledVector(_u, d); out.axe.copy(_u); out.serre = 1;
    if (dessous) prendrePar(out, DEVANT, HAUT_, biais, out.W, 0.075); else prendrePar(out, _dg.set(0, -0.35, -1), _pm.set(0, -1, 0.2), biais, out.W, 0.075);
    return out;
  }
  /** Main posée à plat sur le bord avant de la caisse, en x. */
  function appuiBord(i, x, out = _P) {
    out.point.set(x, Y_BORD, Z_BORDC); out.axe.set(1, 0, 0); out.serre = 0.15;
    prendrePar(out, DEVANT, BAS, 0, out.W, 0.07);
    return out;
  }
  const Y_BORD = 1.118, Z_BORDC = -1.55;
  /** La main i prend la prise P (part w, par-dessus ce qu'elle tenait). */
  function poserPrise(i, w, P = _P) {
    const m = mains[i], wt = w + m.poids * (1 - w), a = wt > 1e-6 ? w / wt : 1;
    m.p.lerp(P.point, a); m.axe.lerp(P.axe, a).normalize(); m.poignet.lerp(P.W, a); m.serre = mix(m.serre, P.serre, a);
    m.poids = wt; m.part = P.part * a; m.biais = P.biais; (m.doigts || (m.doigts = new THREE.Vector3())).copy(P.doigts);
  }
  /** Temps où la rangée j a sorti e (m) de carotte. */
  function tSortie(j, e) {
    const E = lgJ(j) + 0.03, y = borne(e / E); let lo = 0, hi = 1;
    for (let n = 0; n < 24; n++) { const m = (lo + hi) / 2; if (lisse(m) < y) lo = m; else hi = m; }
    return j ? V.chg + 0.2 + lo * (V.c3 - V.chg - 0.6) : V.desc + 0.2 + lo * (V.c2 - V.desc - 0.6);
  }
  const pousseA = (j) => Math.max(0, lgJ(j) + 0.03 - (XF[j] - XS[j])); // sortie pendant laquelle la bouche ne bouge pas
  /** Main gauche qui guide la carotte sortie, par-dessus, à D_GUIDE de la bouche au moins ; elle suit le train, puis revient. */
  function guideCarotte(j, tv, out) {
    const kl = lisse(borne(j ? (tv - V.chg - 0.2) / (V.c3 - V.chg - 0.6) : (tv - V.desc - 0.2) / (V.c2 - V.desc - 0.6)));
    const Pp = pousseA(j), e = Math.min(Pp - 1e-4, kl * (lgJ(j) + 0.03)), n = Math.floor(e / POUSSE), S = Math.min(POUSSE, Pp - n * POUSSE), q = (e - n * POUSSE) / S;
    const off = q < 0.7 ? S * lisse(q / 0.7) : S * (1 - lisse((q - 0.7) / 0.3)), lev = q < 0.7 ? 0 : 0.03 * Math.sin(Math.PI * (q - 0.7) / 0.3);
    out.point.set(XS[j] - D_GUIDE - 0.6 * off, FOND + 2 * rCarotte + lev, j ? Z_C3 : Z_C2); out.axe.set(1, 0, 0); out.serre = 0.35;
    prendrePar(out, _dg.set(0, -0.3, -1), _pm.set(0, -1, 0.1), -0.3, out.W, 0.075);
    return out;
  }
  /** Main gauche sur la tête : quarts de tour (al : 0 devant, + dessous), ou portée (al fixe) ; a10 : 10 cm sous le joint. */
  const _r1 = new THREE.Vector3(), _r2 = new THREE.Vector3();
  function surTete(al, ecart, serre, out) {
    out.point.set(-0.1, 0, 0).applyMatrix4(_Mj); out.axe.set(1, 0, 0).transformDirection(_Mj); out.serre = serre;
    // repère autour de l'axe de la tête : devant (vers lui) et dessous
    _r2.copy(BAS).addScaledVector(out.axe, -BAS.dot(out.axe)).normalize(); _r1.crossVectors(out.axe, _r2); if (0.8 * _r1.z - 0.6 * _r1.x < 0) _r1.negate(); // (de son côté, à gauche si la tête pointe vers lui)
    const c = Math.cos(al), s = Math.sin(al);
    _dg.copy(_r1).multiplyScalar(-c).addScaledVector(_r2, -s); _pm.copy(_r2).multiplyScalar(c).addScaledVector(_r1, -s);
    prendrePar(out, _dg, _pm, 0, out.W, 0.075 + ecart);
    return out;
  }
  let STATIONS = null;
  function stations() {
    const dv = (tv) => borne((tv - V.dev0 - 0.5) / (V.devisse - V.dev0 - 0.5)), vi = (tv) => borne((tv - V.vis0 - 0.3) / (V.vis - V.vis0 - 1.2));
    const h = () => borne((_b.y - YB) / (J_BRACKET.y - YB)); // 0 : bouche dans la rangée, 1 : tube sur la bracket
    const dG = Math.min(0.24, 0.24 - 0.5 * (J_BRACKET.y - 1.42)); // prise dessous, sur la bracket : poignet sous l'épaule
    const haut = J_BRACKET.y > 1.46 ? 0.5 : 0; // (tube NQ : joint à hauteur d'épaule) la main de dessus le prend un peu plus bas
    const e0 = E_GUIDE;
    const tr = [0, 1].map((j) => { const P = pousseA(j); return P > 1 ? [tSortie(j, e0) , tSortie(j, P)] : null; });
    // écart de la main droite à la bouche : D2 (tube tenu à deux mains) ou D1 (la gauche est sur la carotte)
    const D1 = 0.2, D2 = 0.46, bA = V.bloc0 + 0.6, bF = V.bloc - 0.5;
    const seule = (tv) => tr.reduce((w, T) => (T ? Math.max(w, Math.min(lisse((tv - T[0] + 0.7) / 0.6), 1 - lisse((tv - T[1] - 0.25) / 0.6))) : w), 0);
    const dDroite = (tv) => {
      const kb = fondu(tv, V.monte, V.reprend + 0.9, 0.7, 0.7), kt = fondu(tv, V.devisse, V.desc0, 0.4);
      return mix(mix(mix(D2, D1, seule(tv)), dG, lisse(h() / 0.6)), 0.12, Math.max(kb, 0.6 * kt));
    };
    const gauche = [
      { a: V.dev0 + 0.45, b: V.pose, f: (tv, o) => {
        if (tv < V.devisse) { const q = reprise(dv(tv)); return surTete(mix(AL_0, AL_1, q.h), q.ecart, q.serre, o); }
        return surTete(mix(AL_1, -0.9, lisse((tv - V.tire) / (V.pose - V.tire))), 0, 1, o);
      } },
      { a: V.desc0 - 0.1 + haut, b: tr[0] ? tr[0][0] - 0.35 : V.c2, f: (tv, o) => surTubeP(D_BOUCHE, false, 0.35, o) },
      ...(tr[0] ? [{ a: tr[0][0], b: tr[0][1] - 0.02, f: (tv, o) => guideCarotte(0, tv, o) }] : []),
      { a: tr[0] ? tr[0][1] + 0.4 : V.c2, b: tr[1] ? tr[1][0] - 0.35 : V.c3, f: (tv, o) => surTubeP(D_BOUCHE, false, 0.35, o) },
      ...(tr[1] ? [{ a: tr[1][0], b: tr[1][1] - 0.02, f: (tv, o) => guideCarotte(1, tv, o) }] : []),
      { a: tr[1] ? tr[1][1] + 0.4 : V.c3, b: V.monte - 0.05 - haut, f: (tv, o) => surTubeP(D_BOUCHE, false, 0.35, o) },
      { a: bA - 0.05, b: bF + 0.05, f: (tv, o) => { // bloc de profondeur : pincé par le haut
        const k = lisse((tv - bA) / (bF - bA));
        o.point.copy(cBloc).lerp(_r1.set(X_FIN3 - BLOC / 2, FOND + hBloc / 2, Z_C3), k); o.point.y += 0.1 * Math.sin(Math.PI * k) + hBloc / 2 - 0.012;
        o.axe.set(1, 0, 0); o.serre = 0.8;
        prendrePar(o, _dg.set(0, -0.8, -1), _pm.set(0, -1, 0.8), 0, o.W, 0.075); return o;
      } },
      { a: V.reprend + 0.75, b: V.vis - 0.85, f: (tv, o) => {
        if (tv < V.vis0 + 0.3) return surTete(mix(-0.9, AL_1, lisse((tv - V.reprend - 0.8) / (V.vis0 - V.reprend - 0.8))), 0, 1, o);
        const q = reprise(vi(tv)); return surTete(mix(AL_1, AL_0, q.h), q.ecart, q.serre, o);
      } },
    ];
    const droite = [{ a: V.dev0 + 0.35, b: V.vis - 0.35, f: (tv, o) => surTubeP(dDroite(tv), true, 0.15, o) }];
    return [gauche, droite];
  }
  const T_LIBRE = 0.75; // main libre qui arrive à sa première prise, ou qui quitte la dernière (s)
  function gestesRecul(tv) {
    if (!STATIONS || STATIONS.run !== nRun) { STATIONS = stations(); STATIONS.run = nRun; }
    for (let i = 0; i < 2; i++) {
      const S = STATIONS[i], n = S.length;
      if (tv < S[0].a - T_LIBRE || tv > S[n - 1].b + T_LIBRE) continue;
      let j = 0; while (j < n - 1 && tv >= S[j + 1].a) j++;
      const A = S[j];
      if (tv < A.a) { A.f(A.a, _P); poserPrise(i, lisse((tv - A.a + T_LIBRE) / T_LIBRE)); continue; }
      if (tv <= A.b) { A.f(tv, _P); poserPrise(i, 1); continue; }
      if (j === n - 1) { A.f(A.b, _P); poserPrise(i, 1 - lisse((tv - A.b) / T_LIBRE)); continue; }
      const B = S[j + 1], k = (tv - A.b) / (B.a - A.b), kk = lisse(k), arc = Math.sin(Math.PI * kk); // d'une prise à l'autre
      A.f(Math.min(tv, A.b), _P); B.f(Math.max(tv, B.a), _P2);
      const long = _P.point.distanceTo(_P2.point);
      _P.point.lerp(_P2.point, kk); _P.W.lerp(_P2.W, kk); _P.axe.lerp(_P2.axe, kk).normalize(); _P.doigts.lerp(_P2.doigts, kk).normalize();
      _P.biais = mix(_P.biais, _P2.biais, kk); _P.serre = mix(_P.serre, _P2.serre, kk) * (1 - 0.7 * arc);
      const lev = Math.min(0.09, 0.03 + 0.15 * long) * arc; _P.W.y += lev; _P.point.y += 0.6 * lev; _P.W.z += 0.4 * lev;
      poserPrise(i, 1 - 0.1 * Math.min(1, 6 * Math.min(k, 1 - k)));
    }
    // regard : le joint, la tête posée, la bouche du tube (et le train qui sort), le bloc
    if (tv < V.dev0 - 0.3 || tv > V.vis + 0.3) return;
    if (tv < V.tire) regard.copy(J_BRACKET);
    else if (tv < V.desc0 - 0.3) regard.setFromMatrixPosition(_Mj);
    else if (tv < V.monte - 0.6) { regard.copy(_b); regard.x -= 0.15; regard.y = Math.max(FOND, regard.y - 0.1); }
    else if (tv < V.reprend) regard.lerpVectors(cBloc, _r1.set(X_FIN3, FOND, Z_C3), lisse((tv - V.bloc0 - 0.6) / (V.bloc - V.bloc0 - 1.1)));
    else if (tv < V.vis0) regard.setFromMatrixPosition(_Mj);
    else regard.copy(J_BRACKET);
  }
  const _pH = { point: new THREE.Vector3(), axe: new THREE.Vector3() };
  const _qt2 = new THREE.Quaternion(), _hb = [new THREE.Vector3(), new THREE.Vector3()], _hb2 = [new THREE.Vector3(), new THREE.Vector3()], _hb3 = [new THREE.Vector3(), new THREE.Vector3()], _A4 = new THREE.Vector3();
  const _A1 = new THREE.Vector3(), _A2 = new THREE.Vector3(), _A3 = new THREE.Vector3(), _c2 = new THREE.Vector3(), _a2 = new THREE.Vector3(), _ch = new THREE.Vector3(), _wq = new THREE.Vector3(), _wq2 = new THREE.Vector3(), _g2 = new THREE.Vector3();
  let nRunVu = null;
  const _zc = new THREE.Vector3(), sgZ = [1, 1];

  /** Ligne « en ce moment » pendant le vidage. */
  function phase(tv) {
    const k1 = (tA, a) => tv < tA + a;
    if (tv < V.table) return 'L\'aide-foreur (helper) va vider le tube plein, posé dans la bracket du coffre, hors de l\'enceinte.';
    if (k1(V.cles, K.pr[1][5])) return 'Il décroche les deux clés à tube (tube wrenches) du panneau, une à la fois, et les porte basses, près du corps.';
    if (k1(V.cles, K.bout)) return 'Il pose les clés au joint : la gauche sur la tête (backend), la droite sur le tube.';
    if (k1(V.cles, K.ouvre)) return 'La clé de la tête (backend) retient ; il tire celle du tube vers le bas, avec le poids du corps : la tête décolle.';
    if (k1(V.cles, K.fin)) return 'Il raccroche les clés au panneau.';
    if (tv < V.devisse) return 'À la main, il dévisse la tête (backend) par quarts de tour, l\'autre main sous le tube. Le boîtier d\'arrache-carotte (core lifter case) reste en place.';
    if (recul && tv < V.pose) return 'La tête (backend) sort du filet : la main droite reste sous le tube, la gauche pose la tête devant lui.';
    if (recul && tv < V.desc0) return 'Une main sous le tube, l\'autre dessus ; aucune devant la bouche.';
    if (recul && tv < V.desc) return 'Il fait un pas et descend la bouche dans la rangée, le plus à gauche possible.';
    if (recul && tv < V.c2) return 'La carotte (core) sort par gravité : une main sous le tube, l\'autre la guide loin de la bouche ; puis il recule le tube.';
    if (recul && tv < V.chg) return 'Rangée pleine : il passe la bouche, un pas à gauche, au début de la rangée suivante.';
    if (recul && tv < V.c3) return 'Même geste dans la rangée suivante. L\'ordre de la carotte ne change pas.';
    if (recul && tv < V.monte) return 'Il remonte le tube dans la bracket, à deux mains : sans tête, il basculerait.';
    if (tv < V.tire) return 'La tête quitte le filet : la carotte (core) vient au bout du tube, il la retient de la main.';
    if (tv < V.pose) return 'Il pose la tête dans la rangée avant de la caisse.';
    if (tv < V.desc) return 'Main au bout du tube, il descend la bouche au bout de la rangée.';
    if (tv < V.c3) return 'La carotte glisse par gravité dans la rangée, déjà dans le bon ordre ; il la guide de la main.';
    if (tv < V.monte) return 'Il remonte le tube dans la bracket.';
    if (recul && tv < V.bloc) return nRunVu ? `Main droite sous le tube, il pose le bloc de profondeur (depth block) au bout de la course : ${fmtProf(nRunVu)} m.` : 'Main droite sous le tube, il pose le bloc de profondeur (depth block) au bout de la course.';
    if (tv < V.bloc) return nRunVu ? `Il pose le bloc de profondeur (depth block) au bout de la course : ${fmtProf(nRunVu)} m, écrit au marqueur.` : 'Il pose le bloc de profondeur (depth block) au bout de la course.';
    if (tv < V.vis) return 'À la main, il revisse la tête (backend) par quarts de tour, l\'autre main sous le tube.';
    if (tv < V.cles2) return 'Il revient devant le panneau des clés.';
    if (k1(V.cles2, K.pr[1][5])) return 'Il reprend les deux clés à tube, une à la fois, portées basses.';
    if (k1(V.cles2, K.bout)) return 'Il pose les clés au joint.';
    if (k1(V.cles2, K.ouvre)) return 'Cette fois la clé du tube retient ; il tire celle de la tête vers le bas : la tête est serrée, le tube est prêt pour la course suivante.';
    if (k1(V.cles2, K.fin)) return 'Il raccroche les clés au panneau.';
    if (bascule && tv < tFB('r2')) return 'Il recule la lance sur la caisse et la descend au plancher, genoux pliés, dos droit.';
    if (bascule && tv < V.lache2 && attente) return 'Il sort le haut du tube du Y, le ramène à la hanche et le couche sur la caisse, le bout contre le coffre, hors du passage : c\'est le prochain tube vide.';
    if (bascule && tv < V.lache2) return affine ? 'Il sort le haut du tube du Y, le ramène à la hanche et le couche en biais sur la caisse : c\'est le prochain tube vide.' : 'Il sort le haut du tube du Y, le ramène à la hanche et le couche au bord de la caisse : c\'est le prochain tube vide.';
    if (tv < V.lache2) return 'Il sort le haut du tube de la bracket et le couche au bord de la caisse : c\'est le prochain tube vide.';
    if (tv < V.fin) return 'Il retourne devant la porte surveiller la foreuse.';
    return null;
  }

  /**
   * Tube (avec sa tête) sur le chemin place couchée (k = 0) → bracket (k = 1) : centre c et rotation q (axe x du tube vers
   * son bout avant), comme tubeEn de stm-1500.js ; mains (prises 0 et 1) dans h si donné.
   */
  function poseTable(k, c, q, h) {
    if (affine && bascule && k <= 0) cheminBascule(-1, _Lh, _uh); // (affine : place d'attente en biais)
    else chemin(k, _Lh, _uh);
    c.copy(_Lh).addScaledVector(_uh, longueur / 2);
    q.setFromUnitVectors(X, _uh);
    if (h) {
      const kg = borne((k - K_PLAT) / (K_DRESSE - K_PLAT));
      const dMax = _uh.y > 0.05 ? (Y_EPAULE - _Lh.y) / _uh.y : 9;
      const d1 = Math.min(mix(longueur / 2 + 0.22, 0.72, kg), dMax), d0 = Math.min(mix(longueur / 2 - 0.23, 0.3, kg), d1 - 0.42);
      h[0].copy(_Lh).addScaledVector(_uh, d0); h[1].copy(_Lh).addScaledVector(_uh, d1);
    }
    return c;
  }

  /** Tube au temps tv (essais) : joint ou bouche b, direction u (copies). */
  const tubeEn = (tv) => { const b = new THREE.Vector3(), u = new THREE.Vector3(); tubeA(tv, null, b, u); return { b, u }; };
  return { objet: carotte, DUREE: V.fin, V, trajet, tubeEn, poser, ranger, phase, surChemin, poseTable, K_PLAT, poseBascule, cheminBascule, placeBascule, pasBascule, plieBascule, sFin, S_LEVE, kHanche };
}
