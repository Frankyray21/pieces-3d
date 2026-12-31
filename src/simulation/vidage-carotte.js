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
//   5. il remonte le tube dans la bracket, repose le bas du tube au bord de la caisse (le haut dans le creux du Y) et pose
//      le bloc de profondeur au bout droit de C3 (après le roc le plus profond) ;
//   6. il revisse la tête à la main, puis la serre avec les deux clés (une retient la tête, l'autre tourne le tube) et
//      les raccroche ;
//   7. il ressort le haut du tube de la bracket, le passe devant le coffre et le couche au bord avant de la caisse (la
//      lance au-dessus du palier de l'escalier, devant sa rampe ; option affine, STM-1500 : en biais sur la caisse, voir
//      L_ATT) : c'est le tube vide du prochain cycle (stm-1500.js, poserRecup). Il retourne surveiller la foreuse.
// Durées, angles, chemins et prises des mains : valeurs d'aspect, non validées. Filets à droite : on dévisse la tête
// en la tournant dans le sens positif autour de l'axe qui sort du tube vers la tête (vu du bout de la lance, dans le
// sens inverse des aiguilles d'une montre).
import * as THREE from 'three';
import { Y_HANCHE } from './portage-hanche.js';
import { creerPoseTable, LANCE_BQ, TEMPS_FIN } from './pose-table.js';
import { angleRamene, complementPose, prendrePar, premierPas } from './personnage.js';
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
// panneau du bout de la table) : là, la carotte qui sort pousse le train vers le bout gauche, la main l'accompagne
// (essais rangees.cjs, limite.cjs : marge 5 mm). Aucune rangée libre ne permet un recul sur toute sa longueur (C9 :
// le haut du tube touche la paroi dès x −6,7 ; C4 à C8 : carotte du décor). Valeurs non validées.
const XS_C2 = -6.06, XS_C3 = -6.645; // bouche au départ
// tête posée sur le bout droit de la table, entre la caisse et le bord (bande libre x −5,86…−5,78, dessus à 1,049),
// pas dans une rangée de la caisse : la lance vers la paroi (pointe à 8 cm des clés pendues, à leur droite ; essai
// tete.cjs), le joint au bord avant de la table, rien qui dépasse vers son ventre (6e vague ; avant : lance vers lui)
const P_TABLE = new THREE.Vector3(-5.82, 1.049 + 0.024, -1.545);
const Z_C8 = Z_C9 - 0.06; // rangée C8 : sa moitié droite est vide (les blocs de profondeur y sont rangés)
// Clés à tube en prise (7e vague b ; valeurs d'aspect, non validées) : manches vers l'aide-foreur ; BETA[s][i] : manche de
// la clé i sous l'horizontale (rad) au début de l'effort, séquence s (0 : décoller, 1 : serrer). Le joint est à 1,2-1,3 m du
// plancher, juste sous l'épaule : la clé qui travaille part de la poitrine et descend (COUPS) vers la ceinture, loin du
// visage ; l'autre retient, plus haut (0) ou plus bas (1) : mains à 0,23 m ou plus l'une de l'autre.
const RAD_ = Math.PI / 180;
const BETA = [[10 * RAD_, 24 * RAD_], [8 * RAD_, 28 * RAD_]], D_CLE = 0.25;
// Coups de clé (4e vague), séquence s : [début, fin de l'effort (s de la séquence), chemin du manche (rad), poids mis dessus
// (0 → 1)], jamais deux pareils. Décoller (5e vague) : un premier essai, rien ne bouge (la clé prend 2°, puis revient) ; il recule un
// pied, pèse sur la clé de tout son poids et le joint cède d'un coup, une seule fois ; il se rattrape. Serrer (6e vague) : un long coup
// franc où tout le corps descend ; il se redresse et replace la clé ; puis il s'y met avec tout son poids et ça bloque. SERRE : tour que les clés font faire à la tête
// pour serrer (la somme des coups). Valeurs d'aspect, non validées.
const COUPS = [
  [[11.3, 12.4, 2.2 * RAD_, 0.7], [13.5, 15.1, 30 * RAD_, 1]],
  [[11.9, 13.6, 32 * RAD_, 0.8], [15.0, 17.0, 20 * RAD_, 1]],
];
const SERRE = COUPS[1].reduce((x, c) => x + c[2], 0);
// Prises de la main sur la clé (x dans le repère de l'outil, cles-tube.js) : au panneau, sur le manche au-dessus du
// tube (P_HAUT[i] ; option affine : la droite plus haut, son avant-bras passe à 15 cm au moins du tube posé ; sinon
// P_HAUT0) ; portée comme elle est prise, tête en bas, tenue près du bout du manche : elle pend le long de la cuisse (P_COL) ; pour appuyer, au bout du manche
// (P_BOUT).
const P_HAUT = [-0.29, -0.335], P_HAUT0 = [-0.29, -0.29], P_COL = -0.36, P_BOUT = -0.42, P_POSE = -0.38;
// Le tube posé sur la bracket passe devant les clés pendues (4 cm) : chaque clé est soulevée de son clou, glissée le
// long du panneau à gauche de la lance (X_SORT), puis tirée au-dessus de la caisse (Z_SORT) ; à l'inverse pour la
// raccrocher. Clé 0 (gauche, main gauche) : sur la tête ; clé 1 (droite, main droite) : sur le tube.
// (option recul) manche relevé de LEVE_V quand la clé coiffe le tube : le moins qui laisse la mâchoire crochet se fermer sans
// heurter le manche (catalogue : LEVE, 24° ; essai pass.mjs), la main reste sous l'épaule ;
// biais le plus grand de la main sur le manche (sinus) ; au joint : biais (rad) et sens de la paume (rad ; 0 : vers le
// bas, π/2 : vers l'intérieur) de chaque main. Valeurs d'aspect, non validées.
const LEVE_V = 15, BIAIS_CLE = 0.94, BI_CLE = [-1.05, -1.25], PAUME_CLE = [60 * RAD_, 90 * RAD_];
// (le joint est à 8 cm du panneau : la clé de la tête s'ouvre moins, son crochet y touchait)
const OUV_TETE = 0.62;
const X_SORT = -6.39, Z_SORT = -1.8;
// Clés : temps (s) depuis le début de la séquence, une table par séquence (K[0] : décoller, K[1] : serrer), jamais deux fois
// le même rythme. UNE CLÉ À LA FOIS (7e vague b), au panneau comme au joint. pr[i] : retrait du panneau de la clé i
// (main qui part, arrive, soulevée, glissée, tirée, descendue le long de la cuisse) ; recule : il va devant le joint ;
// j[i], la clé i au joint : monte → approche (levée de la hanche, retournée à moins de 200°/s : elle pèse plusieurs kilos),
// contact, ferme (mâchoire refermée), bout (main glissée au bout du manche) ; lache (l'effort fini, elle s'ouvre),
// ouvre, recul, col (ôtée du tube), bas (redescendue). La seconde clé part 0,8 à 1 s après la première ; pour décoller, la
// clé de la tête d'abord, pour serrer, celle du tube d'abord, et la clé de la tête mord mal une fois : il la recule et
// la repose (rate). effort : premier coup (COUPS) ; avance : il revient devant le
// panneau ; rp[i] : remise au panneau (ordre inverse ; la main quitte le manche de rp[4] à rp[5], 0,85 s).
// Rythme relevé sur de vrais coups de clé (62_01 et 62_25, desserrer) : effort de 1,0 à 1,1 s, reprise de 0,25 à 0,7 s.
// Valeurs non validées.
const auJoint = (monte, approche, contact, ferme, bout, lache, ouvre, recul, col, bas) => ({ monte, approche, contact, ferme, bout, lache, ouvre, recul, col, bas });
const K = [
  { pr: [[0.65, 1.4, 1.65, 2.35, 2.85, 3.85], [3.4, 4.1, 4.35, 5.3, 5.8, 6.75]], recule: [6.5, 7.9], rate: null,
    j: [auJoint(7.6, 9.3, 9.65, 9.95, 10.35, 16.55, 16.85, 17.1, 17.4, 19.3), auJoint(8.5, 10.2, 10.5, 10.8, 11.2, 15.8, 16.1, 16.35, 16.65, 18.6)],
    effort: COUPS[0][0][0],
    avance: [18.6, 19.85], rp: [[22.35, 23.35, 23.7, 24.28, 24.45, 25.3], [19.7, 20.65, 21.1, 22.0, 22.25, 23.1]], fin: 25.3 },
  { pr: [[0.1, 1.15, 1.45, 2.3, 2.75, 3.75], [3.6, 4.35, 4.55, 5.35, 5.75, 6.7]], recule: [6.5, 7.75], rate: [10.35, 10.6, 10.9],
    // (6e vague : la clé du tube descend en 2,3 s au lieu de 1,45, sans tomber à la verticale ; il ne repart qu'ensuite)
    j: [auJoint(8.3, 10.05, 11.15, 11.4, 11.85, 17.6, 17.85, 18.1, 18.35, 20.15), auJoint(7.4, 9.1, 9.45, 9.75, 10.2, 18.35, 18.7, 18.95, 19.3, 21.6)],
    effort: COUPS[1][0][0],
    avance: [20.8, 21.9], rp: [[23.85, 24.9, 25.35, 26.0, 26.2, 27.05], [21.6, 22.5, 22.85, 23.65, 23.85, 24.7]], fin: 27.05 },
];
/** Première et dernière des deux clés, au joint. */
const debutJ = (k, q) => Math.min(k.j[0][q], k.j[1][q]), finJ = (k, q) => Math.max(k.j[0][q], k.j[1][q]);
// Courbes relevées (moyennes, chemin de la main de 0 à 1 par dixièmes du temps) : coup qui desserre (62_01 : 3,9 et 5,4 s ;
// 62_25 : 4,7 et 6,3 s) : l'effort monte presque sur place, puis ça cède d'un coup ; retour du manche (62_01, 62_25).
// (5e vague) CEDE : l'effort dure plus longtemps sur place (le manche prend 1 à 2°), puis le joint cède en 0,4 s. Valeurs non validées.
const CEDE = [0, 0.01, 0.025, 0.04, 0.05, 0.06, 0.1, 0.36, 0.76, 0.95, 1], T_CEDE = 0.6, REVIENT = [0, 0.01, 0.05, 0.15, 0.29, 0.48, 0.69, 0.86, 0.95, 0.99, 1];
const U_CEDE = COUPS[0][1][0] + (T_CEDE + 0.02) * (COUPS[0][1][1] - COUPS[0][1][0]); // instant (s de la séquence) où il cède
/** Courbe relevée lue en x (0 → 1), sans cassure (cubique par quatre points). */
function courbe(T, x) {
  const n = T.length - 1, f = borne(x) * n, i = Math.min(n - 1, Math.floor(f)), r = f - i;
  const p0 = T[Math.max(0, i - 1)], p1 = T[i], p2 = T[i + 1], p3 = T[Math.min(n, i + 2)];
  return p1 + 0.5 * r * (p2 - p0 + r * (2 * p0 - 5 * p1 + 4 * p2 - p3 + r * (3 * (p1 - p2) + p3 - p0)));
}
// Chronologie (s, temps du vidage) ; voir l'en-tête. table : devant le panneau ; cles : décollage aux clés ;
// dev0 → devisse : tête dévissée à la main, par quarts de tour (option recul) ; tire : tête sortie du filet (la carotte vient au bout du
// tube) ; pose : tête dans C9 ; desc0 → desc : bouche descendue au bout de C2 ; c2, chg, c3 :
// carotte dans C2, bouche à C3, carotte dans C3 ; monte : tube remonté ; bloc ; reprend → vis : tête revissée ;
// cles2 : serrage ; retour0 → pose2 : tube sorti de la bracket et couché au bord de la caisse ; revisse → fin :
// retour à la porte.
const V = { table: 3.6, cles: 3.9 };
const D_TETE = 2.6, D_TETE2 = 2.6; // tête portée du tube à la table, puis de la table au tube (s) ; valeurs non validées
// tête dévissée puis revissée à la main (7e vague c : 1 s de plus chacune, la main avait 0,18 s pour revenir à chaque quart de tour)
// (4e vague : 1,5 s de plus chacune, le corps entier fait chaque reprise ; pris en partie sur les temps morts d'avant et d'après)
// (5e vague : 0,7 s de plus pour revisser, il cherche le filet, puis change d'appui et de prise)
const D_DEV = 8.5, D_VIS = 9.9; // (6e vague : cinq grands quarts de tour au lieu de sept ou huit petits)
// départ de la porte (option affine) : il se tourne d'abord vers son chemin, presque sur place (T_TOUR), puis marche ;
// vitesse montée et descendue en douceur (part R_MARCHE du trajet à chaque bout). Valeurs non validées.
const T_TOUR = 2.0, R_MARCHE = 0.25, F_T = 0.35; // (7e vague b : demi-tour de 165° en 2 s au lieu de 0,7, à petits pas)
const ARRIVE = 1.3; // (affine) il finit d'arriver pendant que sa main gauche monte vers la clé (K.pr[0])
/** Avancement (0 → 1) d'une marche de durée 1 à vitesse en trapèze arrondi (montée et descendue sur une part r à chaque bout). */
function marche(x, r = R_MARCHE) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const v = 1 / (1 - r), P = (u) => u * u * u - u * u * u * u / 2;
  if (x < r) return v * r * P(x / r);
  if (x > 1 - r) return 1 - v * r * P((1 - x) / r);
  return v * (r / 2 + x - r);
}
{
  const b = V.cles + K[0].fin + 0.45; // fin des clés, puis devant le joint (les mains y vont déjà)
  Object.assign(V, { dev0: b, devisse: b + D_DEV });
  const t = V.devisse + 0.5; // tête sortie du filet
  Object.assign(V, { tire: t, pose: t + D_TETE });
  const c = V.pose + 1.15, R = 1.3; // main à la bouche du tube ; R (5e vague) : il ramène le pied et se relève sans hâte après la carotte de C2 (s)
  Object.assign(V, { desc0: c, desc: c + 1.6, c2: c + 7.4 + R, chg: c + 8.8 + R, c3: c + 14.8 + R, monte: c + 16.1 + R, bloc0: c + 16.1 + R, bloc: c + 18.8 + R, reprend: c + 18.8 + R }); // (et 0,3 s de plus dans C3 : le tube recule moins vite)
  V.vis0 = V.reprend + 0.8 + D_TETE2; V.vis = V.vis0 + D_VIS;
  V.cles2 = V.vis - 0.5; // (dernier quart de tour fini 0,4 s avant ; sa main droite reste sur le tube, la gauche va droit à la clé)
  // fin du vidage (tube ressorti de la bracket, retour à la porte) : mêmes écarts qu'avant, après le serrage
  const r0 = V.cles2 + K[1].fin + 1.1;
  // (7e vague c : 1 s de plus ; instants de la fin : pose-table.js, TEMPS_FIN)
  const rl = r0 + TEMPS_FIN.lache[1];
  Object.assign(V, { retour0: r0, retire: r0 + 2.4, glisse2: r0 + 8.4, pose2: rl - 0.8, lache2: rl - 0.2, revisse: rl, fin: rl + 4.4 });
}
// parts du chemin place couchée → bracket (k) : soulevé, glissé vers le coffre, dressé, couché dans la bracket
const K_PLAT = 0.1, K_COULE = 0.6, K_DRESSE = 0.75;

// Pose par bascule (option bascule). Le creux du Y est à 1,81 m du plancher, au-dessus de l'épaule ; entre la table et le
// coffre, le plancher est pris (chaudières, poste de secours) et la paroi (z −2,49) arrête le haut d'un tube dressé : on
// ne peut pas y poser le bout au plancher. L'aide-foreur descend donc la lance au plancher dans l'allée, enfile le haut
// dans l'encoche du Y, puis lève la lance sur la caisse et la pousse à sa place : chemin du tube, places, mains et
// posture dans pose-table.js (7e vague). Valeurs non validées.
export const C_HANCHE_TABLE = new THREE.Vector3(-5.95, Y_HANCHE, -0.92); // centre du tube à la hanche, avant la bascule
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

/**
 * @param {THREE.Object3D} groupe  décor (place de travail)
 * @param {object} o  { rTube (rayon du tube intérieur), longueur (tube avec sa tête), lTete (tête), q0 (place dehors,
 *   devant la porte), cap0 (cap à cette place), rCarotte (rayon de la carotte : BQ par défaut, NQ pour la DR1500-U),
 *   zHaut (z minimal du haut du tube qui se couche dans la bracket, devant le grillage de la paroi : sans limite par
 *   défaut ; tube NQ plus long de la DR1500-U), xLance (x de la lance du tube couché au bord de la caisse : X_AV par
 *   défaut ; plus à gauche pour un tube plus long, dont le bout resterait devant la bracket), bascule (pose dans la
 *   bracket par bascule, voir C_HANCHE_TABLE et pose-table.js ; sinon l'ancien chemin couché, glissé, dressé), pasTige
 *   (longueur d'une tige : profondeur écrite sur le bloc, (tige − 1) × pasTige, comme stm-1500.js la compte), affine
 *   (gestes affinés, STM-1500 : départ tourné puis marché, prises des clés hautes, mains ouvertes d'une prise à l'autre,
 *   morceaux de carotte qui ne basculent qu'une fois sortis ; sinon les gestes d'avant), wLance (chemin de
 *   la lance levée puis poussée sur la caisse, par bascule : LANCE_BQ par défaut, pose-table.js ; tube NQ de la DR1500-U), dDesc (sans
 *   recul : prise de la main droite qui descend le tube, au-dessus du joint, 0,25 m), recul (STM-1500 : tête posée sur le bout de la table, bouche partie du plus à gauche possible, train poussé puis tube
 *   reculé, main droite sur le tube sans tête jusqu'au revissage ; voir XS_C2 ; sinon les gestes d'avant), xsRangees
 *   (recul : x de départ de la bouche dans C2 et C3, XS_C2 et XS_C3 par défaut ; tube NQ plus gros de la DR1500-U), pTable
 *   (recul : joint de la tête posée sur le bout de la table, P_TABLE par défaut ; null : dans la rangée avant C9, comme
 *   sans recul), attente (affine : true, tube vide couché le long du coffre, voir L_ATT2 ; sinon
 *   en biais sur la caisse, L_ATT), ecartSeaux (places WK et PK du vidage reculées des chaudières, m : 0 par défaut),
 *   dFin (bascule : pas comptés à la fin du vidage, m) }
 */
export function creerVidage(groupe, { rTube, longueur, lTete, q0, cap0, rCarotte = R_CAROTTE, zHaut = -Infinity, xLance = X_AV, bascule = false, pasTige = 3.048, affine = false, wLance = LANCE_BQ, recul = false, zMarteau = Z_C7, xsRangees = null, pTable = P_TABLE, attente = null, ecartSeaux = 0, dDesc = 0.25, dFin = 6.8 }) {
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
  // (recul, 5e vague de captation) la rangée j en trois temps (partRangee) : la carotte sort, la bouche immobile ; une pause de PAUSE_T[j] s (6e vague : il se redresse et souffle),
  // la main gauche passe du train au tube et il ramène le pied (avant : 0,5 s, il se relevait en un tiers de seconde) ; puis il
  // recule le tube pendant RECULE_T[j] s, à moins de 0,5 m/s. Valeurs non validées.
  const PAUSE_T = [1.5, 1.05], RECULE_T = [1.05, 2.45], FIN_T = 0.4;
  function rangeeA(j, kr, out) {
    const E = lgJ(j) + 0.03, R = XF[j] - XS[j];
    const e = kr * E;
    out.decal = Math.max(0, E - R - e); out.xm = XS[j] + Math.max(0, e - (E - R)); out.pousse = Math.max(0, E - R) / E;
    return out;
  }
  /** (option recul, 30 déc.) Part sortie de la rangée à la part k de son temps : la carotte sort par gravité, d'elle-même, sans
   *  s'arrêter, un peu plus vite puis un peu moins (ONDES fois) ; aucune main ne la pousse. Valeurs non validées. */
  const ONDES = [3, 4];
  const parGravite = (j, k) => { const n = 2 * Math.PI * ONDES[j]; return marche(k - 0.3 * Math.sin(n * k) / n, 0.2); };
  /** (option recul) Part sortie de la rangée j au temps tv. */
  function partRangee(j, tv) {
    const t0 = (j ? V.chg : V.desc) + 0.2, t3 = (j ? V.c3 : V.c2) - FIN_T, t2 = t3 - RECULE_T[j], t1 = t2 - PAUSE_T[j];
    const P = borne(1 - (XF[j] - XS[j]) / (lgJ(j) + 0.03)); // part sortie avant que la bouche recule
    return tv < t1 ? P * parGravite(j, borne((tv - t0) / (t1 - t0))) : mix(P, 1, marche((tv - t2) / (t3 - t2), 0.3));
  }
  /** Recul du tube dans ses mains (m, le long du tube) quand un morceau quitte la bouche, e (m) de carotte sortis. */
  const RECUL_T = 0.007;
  function secousse(j, e) {
    let v = 0;
    for (let i = j ? 0 : n3, n = j ? n3 : pieces.length; i < n; i++) { const d = e - (pieces[i].b - g0[j]); if (d > 0 && d < 0.16) v = Math.max(v, lisse(d / 0.035) * (1 - lisse((d - 0.035) / 0.125))); }
    return RECUL_T * v;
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

  // --- pose par bascule (option bascule) : pose-table.js
  // (option attente : true, place contre le coffre, voir L_ATT2, la lance sur les séparations ; ou { L, U } pour les essais)
  const LA = attente === true ? L_ATT2.clone().setY(Math.max(L_ATT.y, 1.108 + rTube + 0.012)) : attente ? attente.L : L_ATT;
  const UA = attente === true ? U_ATT2 : attente ? attente.U.clone().normalize() : U_ATT;
  const table = bascule ? creerPoseTable({ longueur, rTube, creux: CREUX, lance: L_BRACKET, L: LA, U: UA, hanche: C_HANCHE_TABLE, chemin: wLance }) : null;
  const _L = new THREE.Vector3(), _b = new THREE.Vector3(), _u = new THREE.Vector3();
  /**
   * Tube au temps tv : joint (bas du tube sans sa tête) en b, direction u. Sur la bracket : en pente, posé dans le
   * creux ; descendu (tête enlevée), son bout ouvert va de son joint au bout droit de C2, passe à C3, puis remonte.
   */
  /** Parts sorties de la carotte au temps tv : [C2, C3] (0 → 1). */
  const _kr = [0, 0];
  function sorties(tv) {
    const k2 = borne((tv - V.desc - 0.2) / (V.c2 - V.desc - 0.6)), k3 = borne((tv - V.chg - 0.2) / (V.c3 - V.chg - 0.6));
    if (recul) { _kr[0] = partRangee(0, tv); _kr[1] = partRangee(1, tv); return _kr; } // (la paume retient la carotte : rien ne dépasse)
    const pre = 0.025 / (lg[0] + 0.03) * lisse((tv - V.devisse) / (V.tire - V.devisse)); // 2,5 cm sortis, dans la main
    _kr[0] = pre + (1 - pre) * lisse(k2); _kr[1] = lisse(k3);
    return _kr;
  }
  const _bs = new THREE.Vector3();
  // (option recul, 6e vague) Tube sans sa tête, au REPOS sur deux appuis, comme quand il est plein : le haut dans le Y de la bracket,
  // le bas du tube sur la planche de bout droite de la caisse (x −5,863…−5,850, dessus à 1,108 ; rayons de choc.sh), dans l'axe de
  // C2. Il l'y pose dès que la tête (backend) est sortie, et l'y remet, vide, le temps du bloc et de la tête : jamais tenu en
  // l'air d'une seule main pendant que l'autre travaille. Avant : en l'air, au bout de la main droite. Valeurs non validées.
  const B_REPOS = new THREE.Vector3(-5.856, 1.108, Z_C2);
  { const d = dirVers(B_REPOS, CREUX, new THREE.Vector3()); B_REPOS.y += rTube / Math.hypot(d.x, d.z); B_REPOS.addScaledVector(d, -0.02); }
  const T_REPOS = V.tire + 0.45, D_REPOS = 1.25, T_LEVE = V.vis0 - 1.6, D_LEVE = 1.35; // posé (début, durée), relevé pour la tête (s)
  /** Part de repos du tube sans sa tête (0 : au joint J_BRACKET, 1 : posé sur la caisse). */
  const auRepos = (tv) => (recul ? (tv < V.monte ? lisse((tv - T_REPOS) / D_REPOS) : 1 - lisse((tv - T_LEVE) / D_LEVE)) : 0);
  /** Tube au joint, sans le repos (place où la tête se visse) : sa respiration comprise. */
  function tubeHaut(tv, b, u) {
    b.copy(J_BRACKET); b.y += souffleTube(tv) * (1 + (tv < V.desc0 ? lisse((V.desc0 - tv) / 0.6) : 0)); /* (sa main est près du creux de la bracket : bout du tube plus ample) */
    return dirVers(b, CREUX, u);
  }
  /** (option recul) Bouche du tube dans la rangée j pour kr sortis. */
  const boucheRangee = (j, kr, out) => out.set(rangeeA(j, kr, _ra).xm, YB, j ? Z_C3 : Z_C2);
  const souffleTube = (tv) => fondu(tv, V.devisse + 0.1, V.vis0, 0.6) * (0.0022 * Math.sin(1.75 * tv) + 0.001 * Math.sin(4.1 * tv + 1)); // (m)
  function tubeA(tv, pl, b, u) {
    const uu = (a, c) => lisse((tv - a) / (c - a));
    if (tv < V.desc0 || tv >= V.retour0) {
      if (bascule) table.tube(tv < V.desc0 ? 4 : table.sFin(tv - V.retour0), _L, u); else chemin(kChemin(tv), _L, u);
      b.copy(_L).addScaledVector(u, lTete);
      if (recul && tv < V.desc0 && tv > V.devisse) { tubeHaut(tv, b, u); b.lerp(B_REPOS, auRepos(tv)); dirVers(b, CREUX, u); }
      return b;
    }
    if (recul) { // bouche au départ de C2, train poussé puis tube reculé ; bouchée de la main, passée au départ de C3 ; remontée
      const kr = sorties(tv);
      if (tv < V.desc) { b.lerpVectors(B_REPOS, boucheRangee(0, 0, _bs), uu(V.desc0, V.desc)); b.y += 0.02 * Math.sin(Math.PI * uu(V.desc0, V.desc)); }
      else if (tv < V.c2) boucheRangee(0, kr[0], b);
      else if (tv < V.chg) { // z d'abord (au-dessus de la séparation), puis vers la gauche : le tube reste devant les clés
        const k = borne((tv - V.c2) / (V.chg - V.c2));
        boucheRangee(0, 1, b); boucheRangee(1, 0, _bs);
        b.set(mix(b.x, _bs.x, lisse(k)), b.y + 0.015 * Math.sin(Math.PI * k), mix(b.z, _bs.z, lisse(Math.min(1, k / 0.6))));
      } else if (tv < V.c3) boucheRangee(1, kr[1], b);
      else if (tv < V.monte) { b.lerpVectors(boucheRangee(1, 1, _bs), B_REPOS, uu(V.c3, V.monte)); b.y += 0.025 * Math.sin(Math.PI * uu(V.c3, V.monte)); }
      else b.lerpVectors(J_BRACKET, B_REPOS, auRepos(tv));
      // le tube sans tête vit dans ses mains : il recule un peu quand un morceau sort, et suit sa respiration
      b.y += souffleTube(tv) * (tv < V.c3 ? lisse((tv - V.desc0) / 0.6) : tv < V.monte ? 1 - uu(V.c3, V.monte) : 1 - auRepos(tv));
      dirVers(b, CREUX, u);
      if (tv > V.desc && tv < V.c3) { const j = tv < V.chg ? 0 : 1; b.addScaledVector(u, secousse(j, kr[j] * (lgJ(j) + 0.03))); }
      return u;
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
  const N_TOURS = recul ? 1.25 : 3, PAS = 0.004; // tours pour dévisser à la main, pas du filet (m, valeur d'aspect)
  const _qt = new THREE.Quaternion(), _Mt = new THREE.Matrix4(), _Mj = new THREE.Matrix4(), _Mj2 = new THREE.Matrix4(), _pj = new THREE.Vector3(), _pj2 = new THREE.Vector3();
  const _sj = new THREE.Vector3(), _qj = new THREE.Quaternion(), _qj2 = new THREE.Quaternion();
  /** Repère du joint de la tête vissée sur le tube de repère Mt (monde), tête tournée de rot et sortie de dx. */
  const jointSurTube = (Mt, rot, dx, out) => out.copy(Mt).multiply(_m.makeTranslation(-LB - dx, 0, 0)).multiply(_m2.makeRotationX(-rot));
  /** Repère du joint de la tête couchée dans C9 (sa lance vers −x). */
  // (tête NQ de la DR1500-U, plus grosse que la rangée : posée sur ses deux bords, y 1,104, à 51 mm l'un de l'autre)
  const R_T = 1.15 * rTube, Y_C9 = R_T > 0.0255 ? 1.104 + Math.sqrt(R_T * R_T - 0.0255 ** 2) : P_C9.y;
  const jointC9 = (out) => (recul && pTable ? out.makeRotationY(-Math.PI / 2).setPosition(pTable) : out.makeTranslation(P_C9.x, Y_C9, P_C9.z)); // (recul : sur le bout de la table, lance vers la paroi ; pTable null : dans C9)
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

  /**
   * (option recul, 30 déc.) Tête portée du bout du tube (repère A, k = 0) à sa place sur la table (B, k = 1), d'une main à G_TETE du
   * joint : il la tire d'abord vers lui en relevant la lance, la pivote à plat à 15-20 cm au-dessus de la caisse, devant les
   * clés pendues et devant lui, puis l'avance et la pose. (Avant, elle tournait en descendant : la lance traversait le panneau,
   * une clé pendue et le bout de la caisse.) Écrit en lacet et en pente de sa lance ; valeurs non validées (essai choc.sh).
   */
  const G_TETE = 0.2, Y_PIVOT = 1.31, Y_GLISSE = 1.092, Z_PIVOT = pTable ? -1.6 : -1.68, P_PIVOT = 6 * RAD_;
  const _tA = { h: new THREE.Vector3(), d: new THREE.Vector3(), yaw: 0, pente: 0, roulis: 0 }, _tB = { h: new THREE.Vector3(), d: new THREE.Vector3(), yaw: 0, pente: 0, roulis: 0 };
  const _tx = new THREE.Vector3(), _ty = new THREE.Vector3(), _tz = new THREE.Vector3(), _tv = new THREE.Vector3();
  /** Repère (_tx, _ty, _tz) d'une tête sans roulis dont la lance va vers d (son axe x : l'opposé). */
  const cadreTete = (d) => { _tx.copy(d).negate(); _tz.crossVectors(_tx, _tv.set(0, 1, 0)).normalize(); _ty.crossVectors(_tz, _tx); };
  function lireTete(M, o) {
    o.d.setFromMatrixColumn(M, 0).negate(); o.h.setFromMatrixPosition(M).addScaledVector(o.d, G_TETE);
    o.pente = Math.asin(borne2(o.d.y, 1)); o.yaw = Math.atan2(-o.d.z, -o.d.x);
    cadreTete(o.d); _tv.setFromMatrixColumn(M, 1); o.roulis = Math.atan2(_tv.dot(_tz), _tv.dot(_ty));
  }
  function porterTete(A, B, k, out) {
    lireTete(A, _tA); lireTete(B, _tB);
    const sg = (a, b) => lisse((k - a) / (b - a)), haut = sg(0, 0.4), bas = pTable ? sg(0.56, 0.8) : sg(0.62, 1);
    const yaw = mix(_tA.yaw, _tB.yaw, pTable ? sg(0.1, 0.62) : sg(0.12, 0.74)), pente = mix(mix(_tA.pente, P_PIVOT, sg(0, 0.45)), _tB.pente, pTable ? sg(0.45, 0.78) : sg(0.5, 0.92));
    const ro = _tA.roulis + (((_tB.roulis - _tA.roulis) % (2 * Math.PI)) + 3 * Math.PI) % (2 * Math.PI) - Math.PI;
    // (6e vague, sur le bout de la table : le tube au repos passe au-dessus de sa place ; il la couche devant, au ras de la table, puis
    // la glisse dessous, la lance vers la paroi)
    _g.set(mix(_tA.h.x, _tB.h.x, pTable ? sg(0.08, 0.56) : sg(0.08, 0.8)), mix(mix(_tA.h.y, Math.max(Y_PIVOT, _tA.h.y), haut), mix(pTable ? Math.max(Y_GLISSE, _tB.h.y) : _tB.h.y, _tB.h.y, sg(0.9, 1)), bas), mix(mix(_tA.h.z, Z_PIVOT, sg(0, pTable ? 0.45 : 0.55)), _tB.h.z, pTable ? sg(0.72, 1) : sg(0.6, 0.95)));
    _tA.d.set(-Math.cos(pente) * Math.cos(yaw), Math.sin(pente), -Math.cos(pente) * Math.sin(yaw));
    cadreTete(_tA.d); const r = mix(_tA.roulis, ro, sg(0.1, 0.8)), c = Math.cos(r), n = Math.sin(r);
    _tv.copy(_ty).multiplyScalar(c).addScaledVector(_tz, n); _tz.multiplyScalar(c).addScaledVector(_ty, -n);
    return out.makeBasis(_tx, _tv, _tz).setPosition(_g.addScaledVector(_tA.d, -G_TETE));
  }

  // places de l'aide-foreur (sol), face à la table : cap π (vers −z)
  // devant le milieu du tube couché au bord de la caisse (lance déplacée : entre ses mains, sans aller dans l'escalier)
  const S_T = bascule ? table.Q_PLACE.clone() // (devant le tube vide couché en biais)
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
  const Z_BORD = -1.355, X_CLES = [-5.98, -6.17, -6.45], X_TETE = pTable ? -5.62 : -5.76, Z_TETE = pTable ? -1.31 : -1.335, X_GUIDE = -0.17, X_TUBE = 0.13; // (tête : en retrait et à droite de sa place, elle pivote devant lui ; 6e vague)
  const enX = (x) => new THREE.Vector3(x, 0, Z_BORD);
  const C1_ = enX(X_CLES[0]), C2_ = enX(X_CLES[1]), C3_ = enX(X_CLES[2]), PT_ = enX(X_TETE); PT_.z = Z_TETE;
  const P_JOINT = new THREE.Vector3(-5.735, 0, -1.385), CAP_J = capVers(P_JOINT, J_BRACKET.x, J_BRACKET.z);
  const dxJ = 0.6 * Math.max(0, J_BRACKET.x + 5.843); // (tête NQ plus longue : joint 13 cm plus à droite)
  // (6e vague) seconde place au joint, un pas à gauche : le tube monte à sa droite au lieu de passer devant son cou. Il y va au milieu
  // du dévissage, et en revient au milieu du revissage. PB_ : place du bloc, un peu en retrait ; CAP_PIECE : bassin tourné vers la
  // pièce qu'il prend ou pose (rad, vers la gauche). Valeurs non validées.
  const P_JG = new THREE.Vector3(P_JOINT.x - 0.21 + dxJ, 0, -1.365), CAP_JG = capVers(P_JG, J_BRACKET.x, J_BRACKET.z);
  const PB_ = new THREE.Vector3(-5.73, 0, -1.335), CAP_PIECE = Math.PI + 0.3;
  const P_CLES = [new THREE.Vector3(-5.74 + dxJ, 0, -1.21), new THREE.Vector3(-5.69 + dxJ, 0, -1.27 + 0.5 * dxJ)], CAP_C = P_CLES.map((P) => capVers(P, J_BRACKET.x + 0.09, J_BRACKET.z) + 0.12); // (décoller, serrer ; un peu tourné à gauche : l'épaule droite vers la clé du tube, plus loin)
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
  // l'envers (pose-table.js, placeFin ; ce second segment ne compte que les pas faits).
  function finBascule(k) {
    const q = table.Q_FIN, c4 = table.CAP_FIN;
    const D = recul ? C1_ : SC;
    return [
      [V.cles2 + K[1].fin, V.retour0 - 0.2, D.x, q.x, k(V.cles2 + K[1].fin, V.retour0 - 0.2), D.z, q.z, CAP_SC, c4],
      [V.retour0, V.lache2 + 0.2, 0, dFin, (tv) => table.pas('fin', tv - V.retour0, 1), 0, 0, c4, c4],
    ];
  }
  function segments(pl) {
    const k = (a, b) => (tv) => lisse((tv - a) / (b - a));
    const suit = (a, b, x0, x1) => (tv) => (Math.abs(x1 - x0) < 1e-6 ? 1 : borne((xPorte(tv, pl) - x0) / (x1 - x0)));
    const xT = xPorte(V.pose2, pl), xK = xPorte(V.retour0, pl);
    const va = (a, b, P, Q, c0, c1) => [a, b, P.x, Q.x, k(a, b), P.z, Q.z, c0, c1];
    const cles = (tA, s) => [
      va(tA + K[s].recule[0], tA + K[s].recule[1], SC, WK, CAP_SC, CAP_WK),
      va(tA + K[s].avance[0], tA + K[s].avance[1], WK, SC, CAP_WK, CAP_SC),
    ];
    if (recul) {
      const clesR = (tA, s) => { const { pr, rp, recule, avance } = K[s]; return [ // une clé à la fois, un pas pour chacune
        va(tA + pr[0][2] - 0.1, tA + pr[0][3] + 0.1, C1_, C2_, Math.PI, Math.PI),
        va(tA + pr[1][2] - 0.1, tA + pr[1][3] + 0.1, C2_, C3_, Math.PI, Math.PI),
        va(tA + recule[0], tA + recule[1], C3_, P_CLES[s], Math.PI, CAP_C[s]),
        va(tA + avance[0], tA + avance[1], P_CLES[s], C3_, CAP_C[s], Math.PI),
        va(tA + rp[1][2] - 0.1, tA + rp[1][3] + 0.1, C3_, C2_, Math.PI, Math.PI),
        va(tA + rp[0][2] - 0.1, tA + rp[0][3] + 0.1, C2_, C1_, Math.PI, Math.PI),
      ]; };
      // il suit la bouche qui recule, à partir de t0
      const suitB = (j, t0, b, P, Q) => { const xA = rangeeA(j, sorties(t0)[j], _ra).xm; return [t0, b, P.x, Q.x, (tv) => borne((rangeeA(j, sorties(tv)[j], _ra).xm - xA) / (XF[j] - xA)), P.z, Q.z, Math.PI, Math.PI]; };
      const [tG, tP] = finAcc(0); // la main gauche accompagne la carotte de tG à tP
      return [
        ...clesR(V.cles, 0),
        va(V.cles + K[0].rp[0][4] + 0.15, V.dev0 + 0.05, C1_, P_JOINT, Math.PI, CAP_J),
        va(tPause(0), tPause(0) + 1.25, P_JOINT, P_JG, CAP_J, CAP_JG), // (6e vague : il change d'appui d'un vrai pas)
        va(V.devisse + 0.1, V.tire + 0.5 * D_TETE, P_JG, PT_, CAP_JG, CAP_PIECE), // (recule d'abord : la tête passe entre lui et le tube)
        va(V.desc0 - 0.4, V.desc - 0.2, PT_, R2a, CAP_PIECE, Math.PI),
        va(tG - 1.1, tG + 0.15, R2a, R2g, Math.PI, Math.PI),
        va(tP + 0.75, V.c2 - 0.1, R2g, R2b, Math.PI, Math.PI), // (5e vague : d'un trait, sans presse ; il ramène le pied, bas sur ses jambes, se relève (piste), puis recule avec la bouche)
        va(V.c2 - 0.2, V.chg + 0.1, R2b, R3a, Math.PI, Math.PI),
        suitB(1, V.chg + 0.1, V.c3, R3a, R3b),
        va(V.monte - 0.3, V.bloc0 + 0.8, R3b, PB_, Math.PI, CAP_PIECE), // (6e vague : tourné vers le bloc, puis un pas vers la tête)
        va(V.bloc - 0.35, V.reprend + 0.85, PB_, PT_, CAP_PIECE, CAP_PIECE),
        va(T_LEVE - 0.35, V.vis0 - 0.1, PT_, P_JG, CAP_PIECE, CAP_JG),
        va(tPause(1), tPause(1) + 1.25, P_JG, P_JOINT, CAP_JG, CAP_J),
        va(V.vis - 0.55, V.cles2 + 0.85, P_JOINT, C1_, CAP_J, Math.PI),
        ...clesR(V.cles2, 1),
        ...finBascule(k),
      ];
    }
    return [
      ...cles(V.cles, 0),
      va(V.cles + K[0].fin, V.dev0 - 0.2, SC, PK, CAP_SC, CAP_PK),
      va(V.vis, V.cles2, PK, SC, CAP_PK, CAP_SC),
      ...cles(V.cles2, 1),
      ...(bascule ? finBascule(k) : [
        [V.cles2 + K[1].fin, V.retour0 - 0.2, SC.x, xK, k(V.cles2 + K[1].fin, V.retour0 - 0.2), SC.z, S_K.z, CAP_SC, CAP_T],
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
      out.cap = angle(angle(bascule ? table.CAP_PLACE : CAP_T, capCourbe(retourC, 0.05), bascule ? lisse((tv - V.revisse) / 2.1) : lisse(k / 0.2)), cap0, lisse((k - 0.85) / 0.15)); // (par bascule : il se tourne sans se presser, le bras gauche hors du tube vidé)
      out.d = d + L_RETOUR * k;
      return out;
    }
    out.p.set(x, 0, z); out.cap = cap; out.d = d;
    if (bascule && tv >= V.retour0) table.placeFin(tv - V.retour0, out); // (pas : finBascule)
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
  const leveM = () => (recul ? LEVE_V : LEVE);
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
  const sequenceCles = (tv) => (!cles.ok ? -1 : tv >= V.cles && tv < V.cles + K[0].fin ? 0 : tv >= V.cles2 && tv < V.cles2 + K[1].fin ? 1 : -1);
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
    const beta = BETA[s][i] + psi + (recul && J_BRACKET.y > 1.46 && !(s && i) ? (i ? 3 : 5) * RAD_ : 0); // (tube NQ, joint plus haut : manches un peu plus bas)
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
   * Clé i portée le long de la cuisse, tête en arrière et en bas (7e vague b : plus de demi-tour, elle ne passe plus près du
   * visage ; 5e vague de captation : bras presque tendu, tenue près du bout du manche, elle pend) : prise de la main en g ;
   * rend son orientation, tournée avec le corps, le haut du manche penché de k × PENTE_P vers l'avant (rad ; poignet peu cassé).
   */
  const PENTE_P = 0.8, Y_PORTE = 1.1, PASSE_P = 1.5; // (PASSE_P : k au passage du bord de la table, elle est presque à plat ; Y_PORTE : hauteur de la main, m ; valeurs non validées)
  const _qc = new THREE.Quaternion(), _qd = new THREE.Quaternion(), _dr = new THREE.Vector3(), _fw = new THREE.Vector3(), _ey = new THREE.Vector3(0, 1, 0);
  function portee(i, tv, pl, g, k = 1) {
    trajet(tv, _corps, pl);
    _fw.set(Math.sin(_corps.cap), 0, Math.cos(_corps.cap)); _dr.set(-_fw.z, 0, _fw.x); // devant, à droite
    g.copy(_corps.p).addScaledVector(_dr, i ? 0.25 : -0.25).addScaledVector(_fw, 0.02).setY(Y_PORTE);
    _qc.setFromAxisAngle(_ey, _corps.cap - Math.PI).multiply(qRepos[i]);
    return _qc.premultiply(_qd.setFromAxisAngle(_dr, -PENTE_P * k)); // (−droite : le haut va vers l'avant)
  }
  /**
   * Les coups de clé (COUPS), séquence s, au temps u : _cp.psi, manche poussé vers le bas (rad) ; _cp.tete, tour fait par la
   * tête (0 → 1 : SERRE) ; _cp.charge, poids du corps sur le manche (0 → 1) ; _cp.lache, mâchoire qui glisse pendant que le
   * manche remonte ; _cp.bloque, manche arrêté au bout du serrage, tout le poids dessus (0 → 1). Le corps : corpsVoulu.
   */
  const _cp = { psi: 0, tete: 0, charge: 0, lache: 0, bloque: 0 };
  function coups(u, s) {
    const L = COUPS[s], lache = debutJ(K[s], 'lache'), d = L.length - 1;
    _cp.psi = _cp.charge = _cp.lache = _cp.bloque = 0; let fait = 0;
    for (let n = 0; n <= d; n++) {
      const [a, b, p, w] = L[n], x = borne((u - a) / (b - a)), dernier = n === d;
      // (décoller, dernier coup : l'effort monte sur place, puis ça cède (CEDE) ; dernier coup du serrage : le manche ralentit,
      // les derniers degrés viennent au poids du corps, puis il bloque)
      const essai = !s && !dernier; // (décoller, premier essai : rien ne bouge)
      const f = !s && dernier ? courbe(CEDE, x) : s && dernier ? 0.85 * lisse(x / 0.6) + 0.15 * lisse((x - 0.4) / 0.6) : lisse(x);
      fait += p * f;
      if (u >= a) {
        if (dernier || u < b) _cp.psi = p * f;
        else if (essai) _cp.psi = p * (1 - lisse((u - b) / 0.35)); // (le manche revient de lui-même, la mâchoire ne lâche pas)
        else { const r = borne((u - b) / (L[n + 1][0] - b)); _cp.psi = p * (1 - courbe(REVIENT, r)); _cp.lache = r < 1 ? Math.sin(Math.PI * r) : 0; }
      }
      // le poids monte avant que la main bouge, tombe quand le joint cède ; au bout du serrage, il reste sur le manche bloqué
      // jusqu'à ce que la mâchoire se rouvre
      const fin = s && dernier ? lisse((u - lache + 0.12) / 0.45) : lisse((u - (s || essai ? b - 0.05 : a + T_CEDE * (b - a))) / (s || essai ? 0.42 : 0.3));
      if (!s) _cp.bloque = Math.max(_cp.bloque, 0.8 * lisse((u - a - 0.3) / 0.3) * (1 - fin)); // (il force, le manche ne bouge pas : il tremble un peu)
      _cp.charge = Math.max(_cp.charge, w * lisse((u - a + 0.2) / (0.55 * (b - a) + 0.2)) * (1 - fin));
    }
    _cp.tete = fait / L.reduce((x, c) => x + c[2], 0);
    if (s) _cp.bloque = lisse((u - L[d][1] + 0.35) / 0.3) * (1 - lisse((u - lache + 0.1) / 0.2));
    return _cp;
  }
  const _jA = new THREE.Vector3(), _jB = new THREE.Vector3(), _qJ = new THREE.Quaternion();
  const _cote = new THREE.Vector3(), _M1 = new THREE.Matrix4(), _M2 = new THREE.Matrix4(), _p1 = new THREE.Vector3(), _p2 = new THREE.Vector3(), _q1 = new THREE.Quaternion();
  const N_TR = 16, _xA = new THREE.Vector3(), _xB = new THREE.Vector3(), _ex = new THREE.Vector3(1, 0, 0), _qT = new THREE.Quaternion();
  const _QT = Array.from({ length: N_TR + 1 }, () => new THREE.Quaternion()), _sT = new Float32Array(N_TR + 1);
  /** Axe du manche (out) à la fraction x du chemin entre les clés A et B (_xA, _xB) : par le bas et du côté `cote`. */
  const axeManche = (x, cote, out) => out.copy(_xA).multiplyScalar((1 - x) * (1 - x)).addScaledVector(_ey, -3 * x * (1 - x))
    .addScaledVector(_xB, x * x).addScaledVector(cote, 4 * x * (1 - x)).normalize();
  /**
   * Orientation (out) de la clé à la fraction f (0 → 1) de son tour entre A (_qa) et B (_qb). L'axe du manche suit son
   * chemin par le bas ; la clé le suit sans vriller (transport le long du chemin), le reste du tour autour du manche est
   * réparti sur tout le trajet, et f compte l'angle parcouru : elle tourne à vitesse régulière. (Avant : rattrapage d'un
   * slerp, la clé faisait presque un tour sur elle-même en un quart de seconde.)
   */
  function tourCle(f, cote, out) {
    _xA.set(1, 0, 0).applyQuaternion(_qa); _xB.set(1, 0, 0).applyQuaternion(_qb);
    _QT[0].copy(_qa); _jB.copy(_xA);
    for (let m = 1; m <= N_TR; m++) { axeManche(m / N_TR, cote, _jA); _QT[m].copy(_QT[m - 1]).premultiply(_qJ.setFromUnitVectors(_jB, _jA)); _jB.copy(_jA); }
    _qT.copy(_QT[N_TR]).invert().multiply(_qb);
    let tour = 2 * Math.atan2(_qT.x, _qT.w);
    if (tour > Math.PI) tour -= 2 * Math.PI; else if (tour < -Math.PI) tour += 2 * Math.PI;
    _sT[0] = 0;
    for (let m = 1; m <= N_TR; m++) { _QT[m].multiply(_qJ.setFromAxisAngle(_ex, tour * m / N_TR)).normalize(); _sT[m] = _sT[m - 1] + _QT[m - 1].angleTo(_QT[m]); }
    const a = f * _sT[N_TR]; let m = 1;
    while (m < N_TR && _sT[m] < a) m++;
    const d = _sT[m] - _sT[m - 1];
    return out.copy(_QT[m - 1]).slerp(_QT[m], d > 1e-9 ? (a - _sT[m - 1]) / d : 0);
  }
  /** Entre deux repères de clé A → B (k), la prise de la main passant de gA à gB ; arc par le devant du joint et du côté
   * d'où la clé vient coiffer le tube (av, _ap) ; haut : main levée en chemin (m), la mâchoire passe au-dessus de la table. */
  /** Main qui glisse le long du manche, la clé levée (k : 0 à la cuisse, 1 au tube). */
  const glisseCle = (k) => lisse((k - 0.45) / 0.4);
  function entreCles(A, gA, B, gB, k, av, out, cote = null, haut = 0) {
    A.decompose(_p1, _qa, _sj); B.decompose(_p2, _qb, _sj);
    // (7e vague c) la mâchoire passe par le bas, d'arrière en avant : jamais à travers lui ni devant son visage. (30 déc., 3e
    // vague : tour à vitesse presque constante, fini un peu avant d'arriver au tube ; il lève d'abord la clé, la mâchoire
    // pend derrière, puis elle bascule au-dessus de la table)
    if (cote) tourCle(marche((k - 0.04) / 0.8, 0.2), cote, _q1); else _q1.copy(_qa).slerp(_qb, lisse(k));
    // prises de la main en monde, interpolées ; la clé suit la main
    _o.set(gA, Y_MANCHE, 0).applyMatrix4(A); _o2.set(gB, Y_MANCHE, 0).applyMatrix4(B);
    const kk = lisse(k);
    _g.lerpVectors(_o, _o2, kk);
    if (cote) { const kh = lisse((k - 0.42) / 0.58); _g.set(mix(_o.x, _o2.x, haut ? lisse((k - 0.5) / 0.5) : kh), mix(_o.y, _o2.y, lisse(k / (haut ? 0.5 : 0.85))) + haut * lisse(k / 0.45) * (1 - lisse((k - 0.68) / 0.32)), mix(_o.z, _o2.z, kh)); }
    // (7e vague c, cote : la main s'écarte du ventre en chemin et ne vient vers lui que près du joint : coude au flanc)
    if (av) _g.addScaledVector(ZJ, av * Math.sin(Math.PI * (cote ? kk * kk * kk : kk))).addScaledVector(_ap, 0.35 * av * Math.sin(Math.PI * Math.sqrt(kk)));
    // (et la clé passe 6 à 9 cm à l'écart du tube avant de le coiffer : le crochet ne le traverse pas ; valeur non validée)
    if (cote) _g.addScaledVector(cote, Math.sin(Math.PI * kk)).addScaledVector(_ap, haut ? (haut > 0.13 ? (rTube > 0.025 ? 0.16 : 0.13) * Math.sin(Math.PI * kk ** 9) : 0.07 * Math.sin(Math.PI * kk ** 5)) : 0.085 * Math.sin(Math.PI * kk * kk * kk));
    return parPrise(_q1, mix(gA, gB, cote ? glisseCle(k) : kk), _g, out);
  }
  /**
   * Repère de la clé i au temps tv, séquence s ; ouverture de sa mâchoire crochet (phiC[i]), relevé de son manche
   * (psiC[i], degrés) et prise de la main (gxC[i]). Pendue, soulevée, glissée le long du panneau et tirée au-dessus de la
   * caisse ; descendue le long de la cuisse ; posée sur le tube par le devant, mâchoire ouverte et manche
   * relevé (comme dans le catalogue), refermée, poussée ; ôtée, redescendue, raccrochée dans l'ordre inverse.
   */
  function poseCle(i, s, tv, pl, out) {
    const T = K[s], c = T.j[i], u = tv - (s ? V.cles2 : V.cles), pr = T.pr[i], rp = T.rp[i];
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
      const q = portee(i, tv, pl, _o2, lisse((k - 0.04) / 0.42) * mix(PASSE_P, 1, lisse((k - 0.55) / 0.45))); // prise le long de la cuisse (_o2)
      // (de côté d'abord, un peu au-delà de sa place : la mâchoire qui passe en arrière longe le flanc, pas à travers ; valeurs non validées)
      const kh = lisse(k / (recul ? 0.42 : 0.7)), kz = lisse((k - 0.1) / 0.8), kv = lisse((k - 0.26) / 0.74);
      _g.set(mix(_o.x, _o2.x, kh), mix(_o.y, _o2.y, kv), mix(_o.z, _o2.z, kz)).addScaledVector(_dr, (i ? 0.05 : -0.05) * Math.sin(Math.PI * borne(k / 0.8)) ** 2);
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
    if (u < c.monte || u >= c.bas) return porte(tv, out);
    // sur le tube
    const mv = bouge(i, s), cp = coups(u, s);
    // (6e vague, serrer : le dernier coup finit plus bas ; la clé ôtée, il relève le manche en la ramenant, sinon elle frôle la caisse ; valeur non validée)
    const psi = (mv ? cp.psi - (s ? (J_BRACKET.y > 1.46 ? 8 : 13) * RAD_ * lisse((u - c.col - 0.35) / 0.6) : 0) : -0.045 * cp.charge) + 0.004 * fondu(u, c.ferme, c.lache, 0.6) * Math.sin(2.1 * u + i); // (elle vit un peu dans sa main)
    // celle qu'on retient cède un peu sous l'effort (62_25 : 4 à 6 cm pour 30)
    enPrise(i, s, psi, _M2);
    // (7e vague c) le crochet se ferme, puis le manche s'appuie ; le manche se relève, puis le crochet s'ouvre : sinon ils se heurtent
    const dO = c.ouvre - c.lache;
    const ouv = recul && i === 0 ? OUV_TETE : 1;
    phiC[i] = ouv * cles.OUVERT * (1 - lisse((u - c.contact) / (c.ferme - c.contact)) + lisse((u - c.lache - (recul ? 0.45 * dO : 0)) / (recul ? 0.55 * dO : dO)));
    psiC[i] = leveM() * (1 - (recul ? lisse((u - c.ferme) / 0.25) : lisse((u - c.contact) / (c.ferme - c.contact))) + lisse((u - c.lache) / (recul ? 0.45 * dO : dO)));
    if (mv && cp.lache) { phiC[i] += 0.12 * cles.OUVERT * cp.lache; psiC[i] += 0.25 * leveM() * cp.lache; } // (la mâchoire glisse pendant que le manche remonte)
    gxC[i] = mix(P_POSE, P_BOUT, lisse((u - c.ferme) / (c.bout - c.ferme)) - lisse((u - c.recul) / (c.col - c.recul)));
    if (mv && s && cp.lache) gxC[i] += 0.035 * cp.lache; // (serrer : il reprend sa prise pendant que le manche remonte)
    let kr = u < c.contact ? 1 - lisse((u - c.approche) / (c.contact - c.approche)) : lisse((u - c.ouvre) / (c.recul - c.ouvre));
    if (T.rate && i === 0 && u < c.contact) { // la mâchoire touche, ne mord pas : il recule la clé de 3 cm et la repose
      const [a, b, d] = T.rate;
      kr = u < a ? 1 - lisse((u - c.approche) / (a - c.approche)) : u < b ? 0 : u < d ? 0.35 * lisse((u - b) / (d - b)) : 0.35 * (1 - lisse((u - d) / (c.contact - d)));
      phiC[i] -= 0.3 * cles.OUVERT * lisse((u - a) / (b - a)) * (1 - lisse((u - b) / (d - b)));
    }
    _o.setFromMatrixPosition(_M2).addScaledVector(_ap, 0.1 * kr);
    _M2.setPosition(_o);
    if (u >= c.approche && u < c.col) return out.copy(_M2);
    // de la cuisse au départ de l'approche (et retour) : la clé passe devant le joint, manche relevé en chemin
    const k = u < c.approche ? (u - c.monte) / (c.approche - c.monte) : 1 - (u - c.col) / (c.bas - c.col);
    psiC[i] = leveM() * lisse(k); gxC[i] = mix(P_COL, P_POSE, recul ? glisseCle(k) : lisse(k)); phiC[i] = cles.OUVERT * mix(1, ouv, lisse(k));
    porte(tv, _M1);
    if (recul) { trajet(tv, _corps, pl); _cote.set(-Math.cos(_corps.cap), 0, Math.sin(_corps.cap)).multiplyScalar(!i ? (s ? -0.14 : -0.23) : s ? 0.04 : 0.16); if (!i) _cote.addScaledVector(_fw, 0.13); } // (vers l'extérieur, de son côté)
    return entreCles(_M1, P_COL, _M2, P_POSE, k, i === 0 && recul ? (s ? 0.03 : 0.1) : 0.06, out, recul ? _cote : null, i === 0 && recul ? (s ? (u < c.approche ? 0.1 : 0.13) : u < c.approche ? 0.17 : 0.2) : 0); // (décoller : elle coiffe la tête par-dessous)
  }
  /** Prise de la main sur la clé i (out) et direction de son manche (dir), d'après son repère Mc[i]. */
  const _tmM = new THREE.Matrix4();
  const priseCle = (i, out, dir) => {
    _tmM.multiplyMatrices(Mc[i], tourManche(psiC[i], _mb));
    dir.set(-1, 0, 0).transformDirection(_tmM);
    return out.set(gxC[i], Y_MANCHE, 0).applyMatrix4(_tmM);
  };
  /** Angle des doigts de la prise P autour du manche (rad, repère de la clé : _tmM) ; COTE_P : côté de sa paume (± 1). */
  let COTE_P = 1; const _zm = new THREE.Vector3(), _pp = new THREE.Vector3();
  function roulis(P) {
    _zm.setFromMatrixColumn(_tmM, 2); _pp.crossVectors(P.axe, P.doigts);
    COTE_P = _pp.dot(_dg.subVectors(P.point, P.W)) >= 0 ? 1 : -1;
    return Math.atan2(P.doigts.dot(_pp.crossVectors(P.axe, _zm)), P.doigts.dot(_zm));
  }
  /**
   * (option recul) Prise de la main i sur sa clé au temps tv, séquence s : point et axe du manche, doigts dans le prolongement
   * de l'avant-bras ; au panneau et clé portée, paume vers l'intérieur ; au joint (wJ), main presque dans l'axe du
   * manche, qui vient vers lui (BI_CLE, PAUME_CLE), coude bas.
   */
  function priseMain(i, s, tv, pl, out) {
    const c = K[s].j[i], u = tv - (s ? V.cles2 : V.cles), wJ = fondu(u, c.monte + 0.1, c.bas, 0.9), al = PAUME_CLE[i];
    // du panneau à la cuisse (et retour), la clé bascule : la main garde sa prise et tourne peu à peu autour du manche, de sa
    // place au panneau à sa place à la cuisse (le manche passe dans l'axe de l'avant-bras : doigts visés de là, elle sautait de 8 cm)
    const pr = K[s].pr[i], rp = K[s].rp[i], a = u < pr[5] ? pr[4] : rp[0], b = u < pr[5] ? pr[5] : rp[1];
    if (u > a && u < b) {
      const ra = roulis(priseMain(i, s, tv - u + a - 1e-4, pl, out)), ba = out.biais, rb = roulis(priseMain(i, s, tv - u + b + 1e-4, pl, out)), bb = out.biais;
      const x = lisse((u - a) / (b - a)), an = ra + angleRamene(rb - ra) * x, sg = COTE_P;
      poseCle(i, s, tv, pl, Mc[i]); priseCle(i, out.point, out.axe);
      _zm.setFromMatrixColumn(_tmM, 2); _pm.crossVectors(out.axe, _zm);
      _dg.copy(_zm).multiplyScalar(Math.cos(an)).addScaledVector(_pm, Math.sin(an)); _pm.crossVectors(out.axe, _dg).multiplyScalar(sg);
      out.serre = 1; out.part = 1; prendrePar(out, _dg, _pm, mix(ba, bb, x), out.W, 0.07);
      return out;
    }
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
    if (!COTE[i]) { priseMain(i, s, tA + K[s].j[i].monte - 0.6, pl, _ech); _sD.copy(_ech.W).sub(_ech.point); COTE[i] = Math.sign(_sD.cross(_ech.doigts).dot(_ech.axe)) || 1; }
    return COTE[i];
  }
  function priseLisse(i, s, tv, pl, out) {
    const c = K[s].j[i], u = tv - (s ? V.cles2 : V.cles);
    if (u > c.monte - 0.4 && u < c.bas + 0.4) {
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
      if (u < c.approche || u > c.col) { // de la prise portée à la prise au joint : la paume reste du même côté du manche
        _dg.copy(out.W).sub(out.point).normalize(); _pm.crossVectors(out.axe, _dg).normalize();
        const dc = _pm.dot(out.doigts); if (dc * coteMain(i, s, tv - u, pl) < 0) out.doigts.addScaledVector(_pm, -2 * dc);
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
  // lâche et revient (valeurs d'aspect, non validées). Dévissée : N_TOURS ; revissée : jusqu'à SERRE, que
  // les clés finissent.
  const N_REP = 7, TOT = N_TOURS * 2 * Math.PI, R_MAIN = 0.062, AL_0 = 46 * RAD_, AL_1 = recul ? -25 * RAD_ : AL_0 - TOT / N_REP, AL_P = -0.9; // reprises ; tour complet ; poignet à l'axe
  const A_MAIN = 77 * RAD_; // la main va de +A_MAIN à −A_MAIN autour de la tête (0 : devant, + : dessous)
  // Reprises inégales, comme en vrai (62_04 à 62_06 : 50 à 100° par reprise, tourner puis revenir de 0,2 à 0,65 s, jamais deux
  // fois pareil), toujours les mêmes d'un cycle à l'autre : [durée, part du tour, part de la durée passée à tourner, écart de la main qui
  // revient (m)]. La plus longue de chaque suite : il s'arrête un instant (_rep.pause).
  // (6e vague : cinq grands quarts de tour, 70 à 110°, au lieu de sept ou huit petits.) Dévisser : dur au début, puis libre. Revisser : il
  // cherche le filet (un petit retour, CHERCHE, jusqu'à ce que la tête tombe dedans), l'engage lentement, s'arrête, fait un pas et
  // vérifie le filet (la longue pause), puis deux longs tours, de plus en plus durs.
  const REP = [
    [[1.9, 0.8, 0.62, 0.05], [1.45, 1.05, 0.58, 0.075], [2.5, 0.95, 0.33, 0.03], [0.95, 1.2, 0.55, 0.045], [1.3, 1.0, 0.62, 0.06]],
    [[2.0, 0.75, 0.82, 0.03], [1.45, 1.1, 0.6, 0.06], [2.4, 0.9, 0.35, 0.03], [1.2, 1.2, 0.6, 0.075], [1.8, 1.05, 0.72, 0.05]],
  ].map((L) => { const D = L.reduce((x, l) => x + l[0], 0), P = L.reduce((x, l) => x + l[1], 0); let t = 0, a = 0; return L.map(([d, p, q, e]) => { const o = { t, d: d / D, a, p: p / P, q, e }; t += o.d; a += o.p; return o; }); });
  const CHERCHE = 0.5; // (retour de la tête avant d'engager le filet, part de la première reprise : 30° ; valeur non validée)
  const PAUSE_REP = 0.09; // (part de la suite, main partie de la tête : au-delà, c'est une pause)
  const REP_L = REP, REP_T = REP.map((L) => L.map((o) => o.t)); // (débuts des reprises : pas et corps)
  /** Reprise en cours, k : 0 → 1 sur toutes : avancement de la tête (0 → 1), place de la main (0 → 1), angle qu'elle fait,
   *  écart, serrage ; sens 0 : dévisser, 1 : revisser. */
  const _rep = { a: 0, h: 0, ang: 0, ecart: 0, serre: 1, pause: 0 };
  function reprise(k, sens = 0) {
    const L = recul ? REP[sens] : null, N_ = L ? L.length : N_REP, f = Math.min(N_REP - 1e-6, k * N_REP);
    let n = Math.floor(f), r = f - n, a0 = n / N_REP, p = 1 / N_REP, q = 0.6;
    if (L) { n = 0; while (n < N_ - 1 && k >= L[n + 1].t) n++; r = borne((k - L[n].t) / L[n].d); a0 = L[n].a; p = L[n].p; q = L[n].q; }
    const der = n === N_ - 1, t0 = L ? 0.06 : 0.1, m = q + 0.04;
    const kt = L && sens && !n ? -CHERCHE * lisse((r - 0.05) / 0.26) + (1 + CHERCHE) * lisse((r - 0.4) / (q - 0.4)) : lisse((r - t0) / (q - t0));
    _rep.a = a0 + p * kt;
    _rep.h = r < q || der ? kt : 1 - lisse((r - m) / (0.98 - m));
    // (dévisser : la main revient plus ou moins bas, selon la reprise suivante)
    _rep.ang = TOT * (L && !sens && !der && r >= q ? L[n + 1].p : p);
    _rep.pause = L && L[n].d * (1 - q) > PAUSE_REP ? lisse((r - q - 0.02) / 0.24) * (1 - lisse((r - 0.7) / 0.27)) : 0;
    _rep.ecart = !der && r > q ? (L ? L[n].e : 0.03) * Math.sin(Math.PI * borne((r - q) / (1 - q))) : 0;
    _rep.serre = !der && r > q ? 1 - 0.65 * Math.min(lisse((r - q) / 0.08), 1 - lisse((r - 0.92) / 0.08)) : n === 0 ? lisse(r / 0.1) : 1;
    return _rep;
  }
  /** Début de la longue pause (s), où il change d'appui et de prise ; sens 0 : dévisser, 1 : revisser. */
  const N_CHANGE = 2, tPause = (s) => { const o = REP[s][N_CHANGE], x = o.t + o.d * o.q; return s ? V.vis0 + 0.3 + (V.vis - V.vis0 - 1.2) * x : V.dev0 + 0.5 + (V.devisse - V.dev0 - 0.5) * x; }, tChange = () => tPause(1);
  const kDev = (tv) => borne((tv - V.dev0 - 0.5) / (V.devisse - V.dev0 - 0.5));
  const kVis = (tv) => borne((tv - V.vis0 - 0.3) / (V.vis - V.vis0 - 1.2));
  /** Rotation de la tête (rad, sens du dévissage) sur le tube au temps tv, et sa sortie le long de l'axe (m). */
  function rotTete(tv) {
    if (tv < V.dev0) return 0;
    if (tv < V.vis0) return TOT * reprise(kDev(tv)).a;
    if (tv < V.cles2) return SERRE + (TOT - SERRE) * (1 - reprise(kVis(tv), 1).a);
    return SERRE * (1 - coups(tv - V.cles2, 1).tete);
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
    for (const s of [0, 1]) {
      const T = K[s], u = tv - (s ? V.cles2 : V.cles);
      const kp = fondu(u, T.pr[0][0], T.pr[1][5], 0.6), kr = fondu(u, T.rp[1][0], T.rp[0][5], 0.6); // prise, raccrochage
      const kw = fondu(u, debutJ(T, 'monte'), finJ(T, 'bas'), 0.6);
      // clé droite glissée à gauche de la lance (X_SORT) : il se penche un peu plus pour l'atteindre
      const kx = Math.max(fondu(u, T.pr[1][2] + 0.3, T.pr[1][4], 0.4), fondu(u, T.rp[1][1], T.rp[1][2] + 0.6, 0.4));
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

  // --- (option recul, 30 déc.) corps, de l'arrivée au panneau aux clés raccrochées. Sa base est le corps appris de vrais
  // mouvements (corps-appris.js, dans personnage.js) : bassin, tronc, torsion. S'y ajoute (complementPose) seulement ce qu'il
  // ne sait pas : 1) ce que le bras n'atteint pas, le tronc va le chercher ; 2) le poids passe du côté de la main qui va
  // loin ; 3) le poids du corps sur la clé ; 4) le mouvement de fond d'une vraie personne qui visse, pris tel quel ;
  // 5) un pied devant l'autre au joint et aux rangées. 1 et 2 se lisent sur les mains de AVANCE s plus tard : le corps
  // part avant la main, les yeux aussi. Valeurs d'aspect, non validées, sauf mention.
  const AVANCE = 0.32;
  // Pas choisis (4e vague), en plus de la marche : [début, fin (s), pied (0 : gauche, 1 : droit), vers l'avant, vers l'extérieur
  // (m)] ; un pied à la fois, déchargé (corpsVoulu porte le bassin sur l'autre). Valeurs d'aspect, non validées.
  const PAS_C = [];
  if (recul) {
    const p = (t, d, i, av, ext) => PAS_C.push([t, t + d, i, av, ext]);
    const c = V.cles, k = V.cles2, [A, B] = K;
    // (6e vague : de vrais pas, 0,45 à 0,8 s chacun ; les changements de place sont dans segments)
    // décoller : pied droit loin derrière ; les clés raccrochées, un pas vers le panneau, pied gauche devant
    p(c + A.recule[1] - 0.1, 0.4, 1, -0.25, 0.05); p(c + A.recule[1] + 0.35, 0.35, 0, 0.07, -0.02);
    // (5e vague) il se campe avant d'essayer ; rien ne bouge : il recule encore le pied droit ; ça cède : ce pied le rattrape
    p(c + COUPS[0][0][0] - 0.5, 0.35, 0, 0.1, 0); p(c + COUPS[0][0][1] + 0.25, 0.6, 1, -0.32, 0.05); p(c + U_CEDE + 0.2, 0.36, 1, -0.38, 0.06);
    p(c + A.j[1].lache + 0.1, 0.6, 1, -0.2, 0.06); p(c + A.j[1].col + 0.6, 0.6, 1, 0, 0); p(c + A.avance[0] - 0.35, 0.4, 0, 0, 0);
    p(c + A.rp[0][0] + 0.15, 0.4, 0, 0.09, 0.07); p(c + A.rp[0][0] + 0.7, 0.4, 1, -0.13, 0.03);
    p(c + A.rp[0][4] - 0.1, 0.35, 1, 0, 0); p(c + A.rp[0][4] + 0.3, 0.35, 0, 0, 0);
    // tête dévissée : pied droit derrière ; à la pause il passe un pas à gauche (segments), puis se campe de nouveau
    const q0 = tPause(0), q1 = tPause(1), rv = (n) => V.vis0 + 0.3 + (V.vis - V.vis0 - 1.2) * REP_T[1][n];
    p(V.dev0 + 0.05, 0.45, 1, -0.25, 0.06); p(V.dev0 + 0.55, 0.4, 0, 0.06, 0.06);
    p(q0 - 0.4, 0.45, 1, 0, 0.02); p(q0 + 0.08, 0.35, 0, 0, 0);
    p(q0 + 1.2, 0.45, 0, 0.05, 0.1); p(q0 + 1.7, 0.5, 1, -0.24, 0.08);
    p(V.devisse - 0.1, 0.45, 1, 0, 0); p(V.devisse + 0.4, 0.35, 0, 0, 0);
    // rangées : bien campé, le droit derrière
    p(V.desc0 + 0.4, 0.4, 0, 0.08, 0.05); p(V.desc - 0.4, 0.45, 1, -0.22, 0.05);
    { const tP = V.c2 - FIN_T - RECULE_T[0] - PAUSE_T[0]; p(tP, 0.6, 1, -0.02, 0.0); p(V.c2 - 0.75, 0.45, 1, -0.16, 0.04); } p((V.c2 + V.chg) / 2 + 0.05, 0.4, 1, -0.08, 0.02); p(V.chg + 0.3, 0.45, 1, -0.22, 0.06); p(V.c3 - FIN_T - RECULE_T[1] - 1.0, 0.5, 1, -0.08, 0.02);
    p(V.c3 + 0.1, 0.45, 1, 0, 0); p(V.c3 + 0.6, 0.4, 0, 0, 0);
    p(V.bloc0 + 0.85, 0.45, 0, 0.12, 0.05); p(V.bloc - 0.7, 0.4, 0, 0, 0);
    // tête revissée : le pied gauche devant, tout près, pendant qu'il cherche le filet ; à la pause, un pas à droite (segments), puis le
    // pied GAUCHE recule ; il recule encore avant le dernier tour, le plus dur (valeurs non validées)
    p(V.vis0 - 0.05, 0.45, 1, -0.16, 0.1); p(V.vis0 + 0.45, 0.4, 0, 0.07, 0.08);
    p(q1 - 0.3, 0.4, 0, 0, 0); p(q1 + 0.12, 0.4, 1, 0, 0);
    p(q1 + 1.2, 0.45, 1, 0.05, 0.08); p(q1 + 1.7, 0.55, 0, -0.27, 0.1); p(rv(4) - 0.45, 0.45, 0, -0.35, 0.1);
    p(V.vis - 0.78, 0.42, 0, 0, 0.03);
    // reprise de la première clé : cette fois, pied droit devant, genoux pliés
    p(k + 0.3, 0.35, 0, -0.1, 0.08); p(k + B.pr[0][5], 0.35, 0, 0, 0); p(k + B.pr[0][5] + 0.45, 0.3, 1, 0, 0);
    // serrer : pied droit derrière ; entre les deux coups, il se redresse, avance le gauche et recule loin le droit ; les clés
    // ôtées, il ramène un pied, puis l'autre, sans hâte, avant de repartir (avant : les deux en 0,45 s)
    p(k + B.recule[1] - 0.1, 0.4, 1, -0.2, 0.03); p(k + B.recule[1] + 0.4, 0.35, 0, 0.05, -0.05);
    p(k + COUPS[1][0][1] + 0.12, 0.45, 0, 0.12, -0.02); p(k + COUPS[1][0][1] + 0.62, 0.6, 1, -0.32, 0.05);
    p(k + B.j[0].ouvre + 0.25, 0.8, 1, -0.12, 0.05); p(k + B.j[1].col + 0.3, 0.7, 0, 0, 0.02); p(k + B.avance[0] - 0.3, 0.45, 1, 0, 0);
    PAS_C.sort((x, y) => x[0] - y[0]);
  }
  const _pas = [{ av: 0, ext: 0, leve: 0 }, { av: 0, ext: 0, leve: 0 }];
  /** Écart de chaque pied à la place que la marche lui donne, au temps tv (vers l'avant, vers l'extérieur, levé, m). */
  function pasChoisis(tv) {
    for (const q of _pas) q.av = q.ext = q.leve = 0;
    for (const [a, b, i, av, ext] of PAS_C) {
      if (tv <= a) break;
      const q = _pas[i], x = borne((tv - a) / (b - a)), l = Math.hypot(av - q.av, ext - q.ext);
      if (x < 1) q.leve = Math.min(0.055, 0.02 + 0.2 * l) * Math.sin(Math.PI * x) ** 1.3;
      q.av = mix(q.av, av, lisse(x)); q.ext = mix(q.ext, ext, lisse(x));
    }
    return _pas;
  }
  const PIED_FIN = longueur > 3.6 ? 0 : 1; // pied qui part vers le tube après les clés : le même qu'avant la 7e vague b (tube NQ plus long : autre parité)
  const T_COR0 = V.table + ARRIVE + 0.1, T_COR1 = V.cles2 + K[1].fin + 0.3;
  /**
   * (4e vague) Le corps entier dans l'effort : poses choisies à la main, une par temps fort, passées sans arrêt ni rebond de
   * l'une à l'autre. [temps, bassin vers l'avant, vers la gauche, plus bas (m), tronc penché en plus, tourné vers la gauche,
   * incliné à gauche (rad)]. Le bassin part 0,1 s environ avant la main et finit avant elle ; les épaules suivent
   * (RETARD_EP). Aucun coup pareil à un autre. Valeurs d'aspect, non validées.
   */
  const RETARD_EP = 0.09;
  // part gardée des petites poses de la piste, notées p (bassin, tronc ; les poses franches, notées G, sont en vraie grandeur) : à 1, le bassin allait à 30 cm/s, trois fois plus vite que chez les
  // vraies personnes captées (5 à 12 cm/s) : agité
  const MESURE = 0.55, MESURE_T = 0.72;
  // quarts de tour (6e vague) : pour chaque reprise, la pose au début du tour et la pose à la fin [bassin vers l'avant, vers la gauche, plus
  // bas (m), tronc penché en plus, tourné et incliné à gauche (rad)]. Dévisser : main dessous, il pousse vers le haut avec les jambes ;
  // revisser : main devant, il tire vers le bas et s'assoit dessus ; du bout des doigts : penché tout près du joint, presque sans
  // bouger. Aucune reprise ne ressemble à une autre. Valeurs d'aspect, non validées.
  // (capte7 : revisser, il part debout, épaule en arrière, et pousse de l'épaule et du bassin jusqu'au bout du tour ; le filet cherché
  // genoux souples, dos droit : la tête reste devant l'auvent du panneau, pas dessous ; valeurs non validées)
  const POSE_REP = [
    [[[-0.03, -0.05, 0.115, 0.08, 0.12, 0.06], [0.03, 0.05, 0, -0.03, -0.1, -0.05]],
      [[0, -0.03, 0.07, 0.06, 0.1, 0.04], [0.02, 0.05, 0.005, 0, -0.08, -0.03]],
      [[-0.02, 0.03, 0.05, 0.11, 0.08, 0], [0, -0.02, 0, 0.03, -0.05, 0]],
      [[-0.02, 0.01, 0.08, 0.07, 0.06, 0.04], [-0.01, 0.03, 0.02, 0.05, -0.05, 0]],
      [[-0.02, 0.05, 0.12, 0.08, 0.12, 0.06], [-0.05, -0.05, 0, -0.06, -0.1, -0.05]]],
    [[[-0.01, 0.03, 0.05, 0.0, -0.05, 0.04], [-0.02, -0.02, 0.1, 0.02, 0.08, 0.04]],
      [[0.01, 0.06, 0, -0.12, -0.13, -0.04], [-0.05, -0.06, 0.13, 0.03, 0.15, 0.07]],
      [[0, 0.03, 0, -0.08, -0.08, -0.02], [-0.03, -0.03, 0.07, 0.03, 0.1, 0.04]],
      [[0.01, -0.05, 0, -0.12, -0.12, -0.04], [-0.05, 0.06, 0.12, 0.03, 0.15, 0.06]],
      [[0.01, 0.06, 0, -0.13, -0.14, -0.05], [-0.08, -0.04, 0.14, 0.07, 0.16, 0.08]]],
  ];
  let PISTE = null;
  function piste() {
    const L = [], p = (t, av, g, bas, dos = 0, tord = 0, incl = 0) => L.push([t, MESURE * av, MESURE * g, MESURE * bas, MESURE_T * dos, MESURE_T * tord, MESURE_T * incl]);
    // (6e vague) pose franche, en vraie grandeur : peu de poses, lentes, tout le corps ; entre deux efforts il se redresse
    const G = (t, av, g, bas, dos = 0, tord = 0, incl = 0) => L.push([t, av, g, bas, dos, tord, incl]);
    const quarts = (T, s) => { // (début, fin de l'effort) de chaque reprise
      POSE_REP[s].forEach(([A, B], n) => {
        const r = REP_L[s][n], D = s ? V.vis - V.vis0 - 1.2 : V.devisse - V.dev0 - 0.5, t = T + r.t * D, d = r.d * D;
        G(t - 0.03, ...A); G(t + r.q * d - 0.08, ...B);
        // la reprise longue : il se redresse, souffle et change d'appui ; revisser, il se penche ensuite pour vérifier le filet
        if (d * (1 - r.q) > 0.9) {
          if (s) { G(t + r.q * d + 0.5, -0.045, 0, 0, -0.24, 0, 0); G(t + r.q * d + 0.95, -0.045, 0, 0, -0.22, 0, 0); G(t + d - 0.15, 0.02, -0.01, 0.06, 0.1, -0.04, 0.09); }
          else { G(t + r.q * d + 0.5, -0.045, 0, 0, -0.24, 0.05, 0); G(t + d - 0.45, -0.045, 0.02, 0, -0.24, 0.08, 0.02); }
        }
      });
    };
    { // décoller
      const c = V.cles, T = K[0], [a, b] = COUPS[0], [g, d] = T.j;
      p(c + 0.2, 0, 0, 0); p(c + 1.2, 0, 0.03, 0.01, 0, -0.06, 0.03); p(c + 3.0, -0.04, -0.03, 0.03, -0.03, 0.05, 0);
      p(c + 4.2, 0, -0.03, 0.01, 0, 0.07, -0.03); p(c + 5.5, 0, 0.045, 0.03, 0, 0.02, 0.02); p(c + 6.4, -0.04, 0, 0.025, -0.03, 0, 0); p(c + 7.7, -0.01, -0.02, 0.01);
      p(c + 8.4, -0.02, -0.055, 0.045, -0.02, -0.06, -0.03); p(c + g.contact, 0.05, 0.035, 0.03, 0.03, -0.06, 0.03);
      p(c + d.contact - 0.1, 0.05, -0.03, 0.03, 0.03, 0.06, -0.03); G(c + a[0] - 0.12, 0.08, 0.05, -0.02, -0.12, 0.26, 0.06);
      G(c + a[0] + 0.65, -0.08, -0.06, 0.14, 0.2, -0.2, -0.1); G(c + a[1] - 0.1, -0.09, -0.065, 0.15, 0.21, -0.21, -0.1); // (un essai : il s'assoit dessus, rien ne bouge)
      G(c + a[1] + 0.6, 0.02, 0.04, -0.02, -0.16, 0.15, 0.04); // (il se redresse, recule un pied)
      G(c + b[0] - 0.05, 0.08, 0.05, -0.02, -0.1, 0.26, 0.06); G(c + U_CEDE - 0.1, -0.08, -0.07, 0.17, 0.24, -0.21, -0.1); // (tout son poids dessus, le genou avant plie)
      G(c + U_CEDE + 0.45, -0.13, -0.09, 0.18, 0.12, -0.27, -0.1); G(c + d.lache - 0.02, -0.08, -0.04, 0.07, -0.02, -0.08, -0.02); // (ça cède : il part avec, le pied le rattrape)
      G(c + d.lache + 0.7, 0.0, 0.01, 0, -0.05, 0, 0.01); p(c + d.col + 0.2, 0.02, -0.03, 0.035, 0.02, 0.05, -0.02);
      p(c + g.col + 0.1, -0.02, 0.045, 0.04, 0, -0.06, 0.03); p(c + T.avance[0], -0.03, 0.02, 0.02, -0.02, 0, 0); p(c + T.avance[1], 0, 0, 0.01);
      p(c + T.rp[1][1], 0.0, -0.045, 0.02, 0, 0.1, -0.03); p(c + T.rp[1][3], 0.01, 0.03, 0.035, 0.0, 0.05, 0.0); p(c + T.rp[0][0] + 0.35, -0.03, -0.05, 0.02, -0.02, 0, -0.02);
      p(c + T.rp[0][1] + 0.1, 0.03, 0.055, 0.0, 0.0, -0.15, 0.0); p(c + T.rp[0][3], 0.025, 0.015, 0.005, 0.01, -0.13, -0.03); // (épaule gauche en avant, debout sur la jambe de devant)
      p(V.dev0 - 0.3, -0.03, -0.03, 0.04, -0.02, 0, 0);
    }
    quarts(V.dev0 + 0.5, 0);
    { // tête sortie, posée sur la table ; rangées ; bloc
      const [tG, tP] = finAcc(0), R3 = V.chg + 0.2 + 0.36 * (V.c3 - V.chg);
      G(V.devisse + 0.25, -0.02, 0.03, 0.03, 0.02, 0.03, 0); G(T_REPOS + 0.1, -0.03, 0.02, 0.01, -0.03, 0.05, 0);
      G(T_REPOS + D_REPOS - 0.1, 0.02, -0.05, 0.12, 0.08, 0.04, -0.03); // (il descend sur ses jambes avec le bas du tube, qu'il pose sur la caisse)
      G(V.pose - 0.2, 0.03, 0.06, 0.12, 0.03, 0.14, 0.08); G(V.pose + 0.65, -0.03, 0, 0, -0.12, 0, 0); // (tourné vers la tête, il la couche ; il se redresse)
      G(V.desc0 + 0.5, -0.04, 0.0, 0, -0.12, 0.02, 0); G(V.desc + 0.1, 0.0, 0.05, 0.12, 0.05, 0.14, 0.1); G(V.desc + 0.8, 0.01, 0.055, 0.125, 0.06, 0.15, 0.1); // (genoux pliés, il regarde la bouche du tube et la rangée)
      // la carotte sort : il descend avec elle, le poids à gauche ; la rangée pleine, il se redresse et souffle, puis recule
      G(tG - 0.55, -0.05, -0.02, 0, -0.14, 0.0, 0); // (il se relève un instant : la carotte file seule)
      for (const [n, [a, b]] of accompagne(0).entries()) { // (une seule longue descente avec elle, d'une prise à l'autre)
        if (n) G(a + 0.08, -0.02, 0.05, 0.06 + 0.02 * n, 0.05, 0.08, 0.04);
        G(b - 0.05, 0.0, 0.08 + 0.05 * n, 0.08 + 0.055 * n, 0.03 + 0.03 * n, 0.16 + 0.05 * n, 0.08 + 0.05 * n);
      }
      const t2 = V.c2 - FIN_T - RECULE_T[0]; // (il recule le tube)
      G(tP + 0.85, -0.05, 0.02, 0, -0.2, 0.02, 0); G(t2 - 0.1, -0.05, -0.01, 0, -0.2, -0.02, 0);
      G(t2 + 0.75, -0.03, -0.03, 0.08, -0.02, -0.05, -0.03); G(V.c2 + 0.05, -0.02, -0.04, 0.0, -0.05, -0.06, -0.03);
      p(V.c2 + 0.85, -0.02, 0.02, 0.045, -0.02, 0, 0); G(V.chg + 0.2, -0.02, -0.02, 0.0, -0.06, -0.03, -0.03);
      G(V.chg + 1.2, 0.0, 0.07, 0.115, 0.06, 0.2, 0.12); G(V.chg + 1.8, 0.0, 0.075, 0.12, 0.07, 0.2, 0.12); // (il la regarde filer au fond de la rangée)
      const t3 = V.c3 - FIN_T - RECULE_T[1]; // (il se redresse, puis recule avec le tube, un temps bas, un temps haut)
      G(t3 - 0.85, -0.05, -0.02, 0, -0.2, 0, 0); G(t3 - 0.1, -0.05, -0.03, 0, -0.2, -0.03, -0.03); G(t3 + 0.75, -0.03, 0.0, 0.09, -0.03, 0.05, 0.03);
      G(t3 + 1.7, -0.05, -0.03, 0, -0.12, -0.05, -0.02); G(V.c3 - 0.1, -0.02, -0.02, 0.09, -0.02, 0.03, 0.02);
      G(V.monte - 0.1, -0.03, -0.03, 0, -0.18, -0.03, -0.02); // (le bas du tube reposé sur la caisse)
      G(V.bloc0 + 0.55, 0.0, 0.05, 0.11, 0.0, 0.1, 0.08); G(V.bloc0 + 1.15, -0.03, 0.0, 0, -0.18, 0.03, 0);
      G(V.bloc - 0.65, 0.03, 0.02, 0.12, 0.02, -0.02, 0.05); G(V.bloc, -0.04, -0.02, 0, -0.2, 0, 0); G(V.bloc + 0.45, -0.05, -0.02, 0, -0.2, 0.02, 0); // (le bloc posé, il se redresse)
      G(V.reprend + 0.85, 0.02, 0.06, 0.12, 0.02, 0.12, 0.08); G(V.reprend + 1.4, -0.04, 0.02, 0, -0.18, 0.06, 0);
      G(T_LEVE + 0.05, -0.01, -0.05, 0.13, -0.02, -0.05, -0.04); G(V.vis0 - 0.25, 0.0, 0.0, 0.0, -0.1, 0.0, 0); // (il soulève le bas du tube avec les jambes)
    }
    quarts(V.vis0 + 0.3, 1);
    { // serrer
      const c = V.cles2, T = K[1], [a, b] = COUPS[1], [g, d] = T.j;
      p(c - 0.35, 0.0, -0.035, 0.03, -0.02, -0.02, -0.02); p(c + 0.75, -0.01, 0.06, 0.06, 0, 0.05, 0.1); p(c + 1.5, -0.01, 0.045, 0.07, 0, 0.03, 0.09); // (genoux pliés, main droite sur le tube)
      p(c + 2.5, -0.03, -0.05, 0.03, -0.02, -0.03, -0.03); p(c + 3.4, -0.04, 0.02, 0.03, -0.03, 0.03, 0);
      p(c + 4.5, 0.0, -0.04, 0.0, 0.02, 0.12, -0.04); p(c + 5.4, 0, 0.055, 0.025, 0, 0.04, 0); p(c + 6.3, -0.045, 0, 0.035, -0.03, 0, 0); p(c + T.recule[1], -0.01, 0.01, 0.01);
      p(c + 8.45, 0.0, 0.055, 0.05, -0.02, 0.07, 0.03); p(c + d.contact, 0.05, -0.035, 0.03, 0.03, 0.07, -0.03);
      p(c + T.rate[0], 0.055, 0.045, 0.035, 0.04, -0.06, 0.03); p(c + T.rate[2], -0.01, 0.02, 0.015, 0.0, -0.01, 0.0); p(c + g.contact + 0.05, 0.06, 0.05, 0.04, 0.04, -0.07, 0.04);
      G(c + a[0] - 0.12, 0.08, -0.05, -0.02, -0.12, -0.26, -0.06); G(c + a[1] - 0.2, -0.08, 0.07, 0.18, 0.22, 0.26, 0.11); // un long coup franc, de l'épaule et du bassin : il descend de 20 cm, le genou avant plie
      G(c + a[1] + 0.65, 0.01, -0.04, -0.02, -0.15, -0.14, -0.03); // (il se redresse, la clé remonte et se replace)
      G(c + b[0] - 0.1, 0.08, -0.05, -0.02, -0.1, -0.26, -0.06); G(c + b[0] + 0.95, -0.03, 0.03, 0.11, 0.17, 0.08, 0.04);
      G(c + b[1] - 0.2, -0.1, 0.065, 0.185, 0.28, 0.27, 0.11); G(c + g.lache - 0.05, -0.1, 0.065, 0.19, 0.29, 0.27, 0.11); // tout son poids, jusqu'au blocage
      G(c + g.lache + 0.75, -0.05, 0.0, 0, -0.14, 0, 0); G(c + g.col + 0.5, -0.05, -0.02, 0, -0.06, 0.03, -0.01); p(c + d.col - 0.1, 0, -0.03, 0.0, 0, 0.05, -0.03); G(c + d.col + 1.1, -0.02, 0.02, 0.03, 0, 0, 0.02);
      p(c + T.avance[0], -0.03, 0.01, 0.02, -0.02, 0, 0); p(c + T.avance[1], 0, 0, 0.01);
      p(c + T.rp[1][1], 0.0, -0.045, 0.045, 0, 0.09, -0.04); p(c + T.rp[1][3], 0.0, 0.04, 0.02, 0, 0.03, 0.02); p(c + T.rp[0][0] + 0.4, -0.03, -0.03, 0.02, -0.02, 0, 0);
      p(c + T.rp[0][1] + 0.1, 0, 0.055, 0.055, 0, -0.02, 0.09); p(c + T.rp[0][3], 0, 0.03, 0.03, 0, -0.04, 0.03); p(c + T.fin + 0.2, 0, 0, 0);
    }
    L.sort((x, y) => x[0] - y[0]);
    // pentes : nulles aux extrêmes, sinon moyenne harmonique des deux côtés (cubique sans dépassement)
    const P = L.map((k) => k.slice()), M = L.map(() => new Float32Array(7));
    for (let n = 1; n < P.length - 1; n++) for (let c = 1; c < 7; c++) {
      const d0 = (P[n][c] - P[n - 1][c]) / Math.max(0.02, P[n][0] - P[n - 1][0]), d1 = (P[n + 1][c] - P[n][c]) / Math.max(0.02, P[n + 1][0] - P[n][0]);
      M[n][c] = d0 * d1 > 0 ? (2 * d0 * d1) / (d0 + d1) : 0;
    }
    return { P, M, run: nRun };
  }
  /** Canal c de la piste au temps t. */
  function lirePiste(t, c) {
    const { P, M } = PISTE, N = P.length;
    if (t <= P[0][0] || t >= P[N - 1][0]) return 0;
    let a = 0, b = N - 1; while (b - a > 1) { const m = (a + b) >> 1; if (P[m][0] <= t) a = m; else b = m; }
    const h = Math.max(0.02, P[b][0] - P[a][0]), x = borne((t - P[a][0]) / h), x2 = x * x, x3 = x2 * x;
    return (2 * x3 - 3 * x2 + 1) * P[a][c] + (x3 - 2 * x2 + x) * h * M[a][c] + (3 * x2 - 2 * x3) * P[b][c] + (x3 - x2) * h * M[b][c];
  }
  const _cv = { av: 0, g: 0, bas: 0, dos: 0, tord: 0, incl: 0 };
  /** Corps voulu au temps tv (poses choisies : piste). */
  function corpsVoulu(tv) {
    if (!PISTE || PISTE.run !== nRun) PISTE = piste();
    _cv.av = lirePiste(tv, 1); _cv.g = lirePiste(tv, 2); _cv.bas = lirePiste(tv, 3);
    _cv.dos = lirePiste(tv - RETARD_EP, 4); _cv.tord = lirePiste(tv - RETARD_EP, 5); _cv.incl = lirePiste(tv - RETARD_EP, 6);
    return _cv;
  }
  // Mouvement de fond (4 valeurs par seconde, 15 s, bouclé) d'une vraie personne debout qui dévisse à l'établi (62_06, de 4 à
  // 19 s) : bassin vers la gauche et vers l'avant (mm), épaules tournées vers la gauche et inclinées à gauche (millirad).
  const FOND_G = [-12, -13, -17, -18, -14, -14, -17, -15, -14, -15, -12, -11, -12, -11, -16, -17, -15, -15, -15, -6, -5, -3, 4, 9, 21, 26, 28, 37, 33, 29, 24, 21, 17, 11, 11, 11, 9, 5, 4, 4, 2, 0, 0, -4, -2, -2, -5, 2, 3, 9, 9, 4, 4, 3, 0, -4, -6, -8, -9, -11];
  const FOND_A = [-2, 0, -2, -7, -10, -11, -10, -8, -6, -11, -9, -2, -4, -6, -9, -11, -8, -2, 4, 6, -1, -3, 2, 7, 8, -2, -1, 9, 5, 3, 3, 6, 6, -1, 0, 1, 2, 3, 2, 5, 4, 5, 9, 6, 9, 11, 7, 10, 3, 6, 4, -2, -3, 0, 4, 0, -1, -5, -6, -4];
  const FOND_T = [-109, -40, -13, -32, -16, 53, 93, 94, 80, 43, 31, 24, -23, -22, -35, -35, -7, 25, 95, 117, 61, 71, 129, 157, 151, 81, 74, 56, 21, 17, -15, -1, 8, -4, 2, -20, -25, -18, -19, -27, -36, -20, -21, -46, -28, -49, -70, -47, -70, -18, -9, -15, -20, -34, -49, -61, -83, -109, -122, -121];
  const FOND_I = [-80, -50, -28, -26, -17, 20, 44, 42, 47, 33, 22, 9, -23, -21, -17, -17, -6, 21, 54, 86, 63, 56, 85, 99, 121, 90, 69, 65, 34, 33, 11, 1, 11, 1, 2, -3, -8, 3, -6, -10, -16, -15, 3, -5, -29, -35, -73, -73, -82, -53, -23, -11, -2, -26, -24, -49, -54, -76, -82, -86];
  const fondA = (T, t) => { const n = T.length, f = t * 4, i = Math.floor(f), r = f - i, v = (j) => T[(((i + j) % n) + n) % n], p0 = v(-1), p1 = v(0), p2 = v(1), p3 = v(2);
    return (p1 + 0.5 * r * (p2 - p0 + r * (2 * p0 - 5 * p1 + 4 * p2 - p3 + r * (3 * (p1 - p2) + p3 - p0)))) / 1000; };
  const _pf = [new THREE.Vector3(), new THREE.Vector3()], _cd = [new THREE.Vector3(), new THREE.Vector3()], _ce = new THREE.Vector3(), _cw = { p: new THREE.Vector3(), cap: 0, d: 0 };
  const futur = { ok: false, W: [new THREE.Vector3(), new THREE.Vector3()], poids: [0, 0], regard: new THREE.Vector3(), c: { p: new THREE.Vector3(), cap: 0, d: 0 } }; // (mains, regard et place, AVANCE s plus tard)
  const Y_EP = 1.56, R_CONF = 0.495, DOS_MAX = 0.4; // épaule debout (y, m) ; portée où le bras travaille à l'aise (m) ; tronc le plus penché (rad demandés : ≈ 20° mesurés)
  /** Ce que demandent les mains W (part p) à un corps en c : tronc penché, genoux pliés, poids à gauche (+) ou à droite. */
  function demande(W, p, c, out) {
    const fx = Math.sin(c.cap), fz = Math.cos(c.cap);
    out.dos = out.bas = 0; let sg = 0, sw = 0;
    for (let i = 0; i < 2; i++) {
      if (p[i] <= 0) continue;
      const dx = W[i].x - c.p.x, dz = W[i].z - c.p.z, av = dx * fx + dz * fz, g = dx * fz - dz * fx;
      const r = Math.hypot(av - 0.05, g - (i ? -0.19 : 0.19), W[i].y - Y_EP) - R_CONF; // au-delà de la portée à l'aise
      out.dos = Math.max(out.dos, p[i] * Math.min(DOS_MAX, 1.9 * Math.max(0, r) + 0.6 * Math.max(0, r - 0.05)) * lisse(av / 0.35));
      out.bas = Math.max(out.bas, p[i] * lisse((1.4 - W[i].y) / 0.28) * lisse((av - 0.3) / 0.25));
      const w = p[i] * (0.04 + Math.max(0, av)); sg += w * g; sw += w; // (la main qui va loin commande)
    }
    out.cote = sw > 1e-6 ? (sg / sw) * Math.min(1, sw / 0.3) : 0;
    return out;
  }
  const _dn = { dos: 0, bas: 0, cote: 0 }, _df = { dos: 0, bas: 0, cote: 0 };
  let tvPose = -1, pasCales = false;
  /** Pose de l'aide-foreur complétée (complementPose) : voir ci-dessus. */
  function completer(e) {
    const tv = tvPose;
    if (tv < 0.5 || tv >= V.retour0 - 0.7) pasCales = false;
    if (!(tv >= T_COR0 && tv < T_COR1)) return tv >= V.table && tv < T_COR0 ? Object.assign({}, e, { mainDirecte: true }) : e;
    if (!pasCales && tv >= T_COR1 - 0.35 && e.balance) { premierPas(e.balance, PIED_FIN); pasCales = true; } // (même pied qu'avant pour la suite)
    const h = pasChoisis(tv), cv = corpsVoulu(tv), w = Math.min(lisse((tv - T_COR0) / 0.5), 1 - lisse((tv - T_COR1 + 0.5) / 0.5));
    const fx = Math.sin(e.cap), fz = Math.cos(e.cap), pose = w * (1 - lisse(e.balance?.marche || 0));
    for (let i = 0; i < 2; i++) {
      const q = h[i], ext = i ? -q.ext : q.ext; // (à gauche de fx, fz : fz, −fx)
      _pf[i].copy(e.pieds[i]); _pf[i].x += fx * q.av + fz * ext; _pf[i].z += fz * q.av - fx * ext; _pf[i].y += q.leve;
    }
    // 1, 2 : mains de maintenant et d'un peu plus tard (il part avant la main, il reste tant qu'elle y est)
    _cw.p.set(e.centre.x, 0, e.centre.z); _cw.cap = e.cap;
    demande(e.mains.map((m) => m || _cw.p), e.mains.map((m, i) => (m ? borne(e.poids[i]) : 0)), _cw, _dn);
    if (futur.ok) demande(futur.W, futur.poids, futur.c, _df); else Object.assign(_df, _dn);
    const dos = Math.max(_dn.dos, _df.dos), bas = Math.max(_dn.bas, _df.bas);
    // 3 : le corps entier dans l'effort (corpsVoulu) ; clé bloquée : il tremble un peu
    const s = sequenceCles(tv), u = tv - (s === 1 ? V.cles2 : V.cles), cp = s >= 0 ? coups(u, s) : null;
    const vers = cp ? Math.max(fondu(u, debutJ(K[s], 'monte') + 0.2, K[s].effort, 0.8, 0.5), fondu(u, debutJ(K[s], 'lache') + 0.1, finJ(K[s], 'bas') - 0.3, 0.4, 0.7)) : 0; // (il s'avance pour poser et ôter ces clés lourdes, puis se recule)
    // 4 : mouvement de fond
    const auxCles = Math.max(fondu(tv, V.cles, V.cles + K[0].fin, 0.6), fondu(tv, V.cles2, V.cles2 + K[1].fin, 0.6)); // (là, les bras tournent déjà les épaules)
    const fd = 0.8 * pose, fdT = 0.5 * fd * (1 - 0.8 * auxCles);
    const trem = cp ? 0.0025 * cp.bloque * Math.sin(38 * u) : 0;
    // carotte accompagnée (5e critique) : le bassin suit la main sur la caisse ; genoux plus pliés, tête plus loin de l'auvent
    const kc = recul ? Math.max(fondu(tv, V.desc - 0.5, V.c3 - 0.2, 0.8), 0.85 * fondu(tv, V.devisse - 0.7, V.pose, 0.7, 1.4), 0.5 * fondu(tv, V.reprend + 1.2, V.vis0 + 0.6, 0.8)) : 0, // (et, moins, quand il sort ou remet le backend ; valeurs non validées)
      acc = tv > V.desc && tv < V.c2 ? chemAcc(0, Math.max(finAcc(0)[0], Math.min(tv, finAcc(0)[1]))).off * (1 - lisse((tv - finAcc(0)[1]) / 1.4)) : 0;
    // (après avoir serré, il se recule pour descendre la clé de sa main gauche : sinon la main vient contre l'épaule et le
    // coude monte ; valeur non validée)
    const ote = s === 1 ? fondu(u, K[1].j[0].ouvre, K[1].j[0].bas, 0.6, 0.6) : 0;
    const g = borne2(0.24 * _df.cote, 0.045) * pose + fd * fondA(FOND_G, tv) + cv.g + 0.1 * acc;
    const a = fd * fondA(FOND_A, tv) + 0.035 * vers + cv.av - 0.045 * kc - 0.04 * ote + trem;
    // (coude gardé en bas : main qui retient sa clé, à hauteur d'épaule ; main gauche qui visse ou dévisse)
    const aVis = Math.max(fondu(tv, V.dev0, V.tire + 0.3, 0.5), fondu(tv, V.vis0 - 0.4, V.vis - 0.4, 0.5));
    // (et, dès qu'une clé monte vers le joint, le coude de sa main : il montait 9 cm au-dessus de l'épaule)
    const r = s === 1 ? 1 : 0; let wR = 0;
    for (let i = 0; i < 2; i++) {
      const j = cp ? K[s].j[i] : null, cote = i ? -1 : 1, q = j ? (i === r ? 0.85 : 0.8) * fondu(u, j.monte - 0.1, j.bas + 0.2, 0.45, 0.5) : i === 0 ? 0.6 * aVis : 0;
      _cd[i].set(cote * 0.4 * fz - 0.25 * fx, -0.85, -cote * 0.4 * fx - 0.25 * fz).normalize().multiplyScalar(q); wR = Math.max(wR, q);
    }
    _ce.copy(e.centre); _ce.x += fx * a + fz * g; _ce.z += fz * a - fx * g;
    const penchePlus = Math.max(-0.16, dos * w * (1 - 0.45 * kc) + cv.dos) + (e.penchePlus || 0); // (sous 0 : il se couche en arrière, pendu à la clé)
    // (pas de côté, genoux pliés : personnage.js efface plie en marchant, il se relevait de 10 cm à chaque pas ; sur la carotte
    // il est déjà bas (demande) : flexions moindres, sinon le genou passe 90°)
    // (le tronc suit la pose voulue : il ne se penche de lui-même que de JEU_DOS de plus)
    return Object.assign({}, e, { pieds: _pf, centre: _ce, penchePlus, plie: Math.max(0, 0.04 * bas * w * (1 - 0.8 * kc) + 0.01 * kc + cv.bas) / Math.max(0.3, 1 - lisse(1.4 * (e.balance?.marche || 0))), pencheMax: 0.04 + penchePlus + JEU_DOS, tourneMax: 0.12 - 0.03 * auxCles,
      tournePlus: fdT * fondA(FOND_T, tv) + cv.tord, inclineLat: 0.4 * fd * fondA(FOND_I, tv) + cv.incl, brasNaturel: w, coudes: wR > 0 ? _cd : e.coudes, mainDirecte: true });
  }
  const borne2 = (x, m) => Math.max(-m, Math.min(m, x)), JEU_DOS = 0.06; // (rad ; valeur non validée)

  /**
   * Pose du vidage au temps tv (s ; V.fin et plus : fini). pl : bout avant du tube à sa place sur la table (monde) ;
   * run : numéro de la tige (morceaux) ; tube et tete (objet qui montre sa tête, enfant du tube ; userData.x0 : sa
   * place) : null pour ne montrer que la carotte rangée et le bloc (tube ailleurs). Renvoie les cibles des mains de
   * l'aide-foreur (monde : point tenu p, axe, poignet), son regard, le penché du tronc et les genoux pliés, ou null.
   */
  const _penche = { penche: 0, plie: 0 }, CONTRE = 0.06;
  function poser(tv, pl, run, tube, tete) {
    // (recul) d'abord les mains, le regard et la place de AVANCE s plus tard : le corps et les yeux partent avant la main
    const tF = tv + AVANCE * (1 - lisse((tv - V.retour0 + 1.9) / 1.0));
    futur.ok = false;
    if (recul && tube && tF < V.retour0 - 0.7) {
      const r = poserA(tF, pl, run, tube, tete);
      if (r) {
        for (let i = 0; i < 2; i++) { futur.W[i].copy(r.mains[i].poignet); futur.poids[i] = borne(r.mains[i].poids); }
        futur.regard.copy(r.regard); trajet(tF, futur.c, pl || _f.set(-5.28, 1.125, -1.86)); futur.ok = true;
      }
    }
    const r = poserA(tv, pl, run, tube, tete);
    if (r && futur.ok) r.regard.copy(futur.regard);
    return r;
  }
  function poserA(tv, pl, run, tube, tete) {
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
        if (recul && auRepos(tv) > 0) { tubeHaut(tv, _bH, _uH); _MtH.compose(_c2.copy(_bH).addScaledVector(_uH, LB), _qtH.setFromUnitVectors(X, _uH), _s.set(1, 1, 1)); } else _MtH.copy(_Mt); // (tube au repos : la tête va et vient du joint, pas du bas du tube posé)
        jointSurTube(_MtH, TOT, SORT + 0.06 * kt, _Mj2); // sortie du filet, au bout du tube sur la bracket
        jointC9(_Mj);
        if (tv < V.tire) _Mj.copy(_Mj2);
        else if (tv < V.pose) { const k = (tv - V.tire) / (V.pose - V.tire); if (recul) porterTete(_M1.copy(_Mj2), _M2.copy(_Mj), k, _Mj); else entre(_Mj2, _Mj, lisse(k), 0.1, _Mj); }
        else if (tv >= V.reprend + 0.8) { const k = (tv - V.reprend - 0.8) / (V.vis0 - V.reprend - 0.8); if (recul) porterTete(_M1.copy(_Mj2), _M2.copy(_Mj), 1 - k, _Mj); else entre(_Mj, _Mj2, lisse(k), 0.1, _Mj); }
        poserTeteA(tete, _Mt, _Mj);
      } else if (tv < V.vis0 + 0.3) { // enfoncée dans le filet
        poserTeteA(tete, _Mt, jointSurTube(_Mt, TOT, SORT + 0.06 * (1 - lisse((tv - V.vis0) / 0.3)), _Mj));
      } else if (tv < V.cles2) poserTeteA(tete, _Mt, jointSurTube(_Mt, rot, SORT * (rot - SERRE) / (TOT - SERRE), _Mj));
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
    let tab = null;
    if (bascule && tv >= V.retour0 - 0.7) { // par bascule, à l'envers (pose-table.js, fin)
      tab = table.fin(tv - V.retour0);
      for (let i = 0; i < 2; i++) {
        const m = mains[i], h = tab.mains[i];
        if (h.poids <= 1e-4) continue;
        m.p.copy(h.prise.point); m.axe.copy(h.prise.axe); m.poignet.copy(h.poignet); m.poids = h.poids; m.serre = h.serre;
        (m.doigts || (m.doigts = new THREE.Vector3())).copy(h.prise.doigts); m.biais = h.prise.biais; m.part = h.prise.part;
      }
      regard.copy(tab.regard);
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
      const T = K[seqC], u = tv - (seqC ? V.cles2 : V.cles);
      for (let i = 0; i < 2; i++) {
        const w = fondu(u, T.pr[i][0], T.rp[i][5], T.pr[i][1] - T.pr[i][0], T.rp[i][5] - T.rp[i][4]);
        priseCle(i, _o3, _a2);
        // poignet : du côté de la poitrine, perpendiculaire au manche ; la normale de la clé (son z) le garde du même
        // côté quand le manche passe vers la poitrine en se retournant
        _wq.subVectors(_ch, _o3); _wq.addScaledVector(_a2, -_wq.dot(_a2)).normalize();
        _zc.set(0, 0, 1).transformDirection(Mc[i]);
        const dz = _zc.dot(_wq); if (Math.abs(dz) > 0.25) sgZ[i] = Math.sign(dz);
        _wq.addScaledVector(_zc, 0.6 * sgZ[i]).normalize();
        // clé droite pendue (prise, raccrochage) : poignet un peu au-dessus du manche, l'avant-bras passe haut sur le tube
        if (affine && i === 1) _wq.addScaledVector(_ey, Math.max(0.45 * fondu(u, T.pr[1][0], T.pr[1][2] + 0.2, 0.3), 0.8 * fondu(u, T.rp[1][3] - 0.3, T.rp[1][5], 0.3))).normalize();
        // main qui arrive au panneau ou qui en repart : par le devant de la poitrine, au-dessus du tube (pas à travers)
        if (affine && (u < T.pr[i][1] || u >= T.rp[i][4])) _o3.addScaledVector(_fw, -0.22 * (1 - w)).y += 0.04 * (1 - w);
        if (!recul) tenir(i, _o3, _a2, 0.035, w, _wq2.copy(_o3).addScaledVector(_wq, 0.035));
        else { // main donnée, poignet droit : au panneau, paume vers l'intérieur, doigts devant ; clé portée, doigts vers le
          // bas ; au joint, paume dessus, doigts vers l'intérieur et vers le tube (le manche vient vers lui)
          _g2.copy(_o3); priseCle(i, _o2, _a2); _g2.sub(_o2); // (écart de la main qui arrive au panneau ou en repart)
          priseLisse(i, seqC, tv, pl, _P);
          _P.point.add(_g2); _P.W.add(_g2);
          // (main qui vient de la tête ou du tube, ou qui y va : d'une prise à l'autre sans retomber, gestesRecul)
          poserPrise(i, seqC ? (u < T.pr[i][1] ? (i && u < T.pr[1][0] ? 0 : 1) : w) : i === 0 && u >= T.rp[0][4] ? 1 : w);
        }
      }
      if (recul) { // l'autre main, libre, prend appui sur le bord de la caisse (pas dans la table)
        for (const [i, a, b] of [[1, seqC ? 99 : T.pr[0][0] + 0.1, T.pr[1][0] + 0.1], [1, T.rp[1][5] - 0.1, seqC ? T.fin : T.fin + 9]]) { // (serrer, au début : elle est encore sur le tube ; décoller, à la fin : elle va droit au tube, gestesRecul)
          const w = fondu(u, a, b, 0.5, 0.45);
          if (w <= 0) continue;
          appuiBord(i, _corps.p.x + (i ? 0.24 : -0.24)); poserPrise(i, w);
        }
      }
      // (les yeux vont à la clé, au joint ou au clou avant la main : ces instants, moins AVANCE)
      if (u < T.pr[1][0]) priseCle(0, regard, _a2);
      else if (u < T.recule[0]) priseCle(1, regard, _a2);
      else if (u < finJ(T, 'col') + 0.4) regard.copy(J_BRACKET);
      else if (u < T.rp[0][0]) { priseCle(1, regard, _a2); if (u < T.rp[1][1]) regard.lerp(pRepos[1], 1 - lisse((u - T.rp[1][0]) / (T.rp[1][1] - T.rp[1][0]))); }
      else priseCle(0, regard, _a2);
      // (7e vague c) clé le long de la cuisse : il ne la suit pas des yeux derrière lui, il regarde le panneau
      if (recul && (u < T.pr[1][5] || u >= T.rp[1][0])) {
        const f = _zc.subVectors(regard, _corps.p).dot(_fw);
        regard.lerp(_o2.copy(pRepos[u < T.pr[0][5] + 0.1 || u >= T.rp[0][0] ? 0 : 1]).setY(1.35), 1 - lisse((f - 0.2) / 0.3));
      }
    } else if (recul && tv >= V.cles + K[0].fin && tv < V.dev0) regard.copy(J_BRACKET);
    else if (recul && tv >= V.vis && tv < V.cles2) regard.copy(pRepos[0] || J_BRACKET);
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
    // (5e vague) tube vide porté devant lui, plus aucun appui : le tronc recule un peu, contrepoids du tube (CONTRE, rad, non validé)
    const porte = tab ? fondu(tv, V.retour0 + table.F.leve + 0.2, V.retour0 + table.F.droite[1] - 0.1, 0.9, 1.0) : 0;
    return { mains, regard, penche: _penche.penche + (tab ? tab.penche - CONTRE * porte : 0), plie: _penche.plie + (tab ? tab.plie + 0.015 * porte : 0) };
  }

  // --- (option recul, 7e vague b) mains, de la tête dévissée à la tête revissée : suites de prises. Une prise est écrite
  // dans _P (point tenu, axe, doigts, biais, part ; W : poignet ; serre) ; entre deux prises, la main s'ouvre, s'écarte et
  // va à la suivante. Règles : une main DESSOUS le tube, jamais plus près de la bouche que D_BOUCHE ; aucune main devant
  // la bouche ni entre la carotte et la caisse ; la main qui guide la carotte est à D_GUIDE au moins de la bouche.
  const nouvelle = () => ({ point: new THREE.Vector3(), axe: new THREE.Vector3(1, 0, 0), doigts: new THREE.Vector3(0, 0, -1), biais: 0, part: 1, W: new THREE.Vector3(), serre: 1 });
  const _P = nouvelle(), _P2 = nouvelle(), _P3 = nouvelle(), DEVANT = new THREE.Vector3(0, 0, -1), BAS = new THREE.Vector3(0, -1, 0), HAUT_ = new THREE.Vector3(0, 1, 0);
  const _dg = new THREE.Vector3(), _pm = new THREE.Vector3();
  const D_BOUCHE = 0.1, D_GUIDE = 0.24, E_GUIDE = 0.42, L_ACC = 0.27, T_REVIENT = 0.55; // (E_GUIDE : carotte sortie avant que la main la touche ; L_ACC : longueur accompagnée d'une prise ; T_REVIENT : retour, s)
  /** Prise sur le tube à d de la bouche (ou du joint) : dessous (paume vers le haut) ou dessus. */
  function surTubeP(d, dessous, biais, out, roule = 0) { // (roule : main tournée autour du tube, rad)
    out.point.copy(_b).addScaledVector(_u, d); out.axe.copy(_u); out.serre = 1;
    if (dessous) prendrePar(out, _dg.copy(DEVANT).applyAxisAngle(_u, roule), _pm.copy(HAUT_).applyAxisAngle(_u, roule), biais, out.W, 0.075); else prendrePar(out, _dg.set(0, -0.35, -1), _pm.set(0, -1, 0.2), biais, out.W, 0.075);
    return out;
  }
  /** Main posée à plat sur le bord avant de la caisse, en x. */
  function appuiBord(i, x, out = _P) {
    out.point.set(x, Y_BORD, Z_BORDC); out.axe.set(1, 0, 0); out.serre = 0.15;
    prendrePar(out, _dg.set(0, -0.35, -1), _pm.set(0, -1, 0.35), 0, out.W, 0.07); // (doigts un peu tombants : poignet moins cassé)
    return out;
  }
  const Y_BORD = 1.118, Z_BORDC = -1.55;
  /** La main i prend la prise P (part w, par-dessus ce qu'elle tenait). */
  function poserPrise(i, w, P = _P) {
    const m = mains[i], wt = w + m.poids * (1 - w), a = wt > 1e-6 ? w / wt : 1;
    m.p.lerp(P.point, a); m.axe.lerp(P.axe, a).normalize(); m.poignet.lerp(P.W, a); m.serre = mix(m.serre, P.serre, a);
    m.poids = wt;
    // (d'une prise à l'autre, la main passe aussi peu à peu d'une orientation à l'autre)
    const k = P.part * a, k0 = m.doigts ? m.part * (1 - a) : 0, x = k + k0 > 1e-6 ? k / (k + k0) : 1;
    m.part = k + k0; m.biais = mix(m.biais || 0, P.biais, x); (m.doigts || (m.doigts = new THREE.Vector3().copy(P.doigts))).lerp(P.doigts, x);
    if (m.doigts.lengthSq() < 1e-4) m.doigts.copy(P.doigts); else m.doigts.normalize();
  }
  /** Temps où la rangée j a sorti e (m) de carotte. */
  function tSortie(j, e) {
    const E = lgJ(j) + 0.03, y = borne(e / E), a = (j ? V.chg : V.desc) + 0.2, d = (j ? V.c3 - V.chg : V.c2 - V.desc) - 0.6; let lo = 0, hi = 1;
    for (let n = 0; n < 24; n++) { const m = (lo + hi) / 2; if ((recul ? partRangee(j, a + m * d) : lisse(m)) < y) lo = m; else hi = m; }
    return a + lo * d;
  }
  /** Début et fin de l'accompagnement de la rangée j (s). */
  const finAcc = (j) => { const L = accompagne(j); return L.length ? [L[0][0], L[L.length - 1][1]] : [tSortie(j, E_GUIDE), tSortie(j, pousseA(j))]; };
  const pousseA = (j) => Math.max(0, lgJ(j) + 0.03 - (XF[j] - XS[j])); // sortie pendant laquelle la bouche ne bouge pas
  /** Prises de la main gauche sur la carotte de la rangée j : [début, fin (s), carotte sortie au début (m)]. */
  const ACC = [null, null];
  function accompagne(j) {
    if (ACC[j] && ACC[j].run === nRun) return ACC[j];
    const L = [], P = pousseA(j) - 0.02; let e = E_GUIDE;
    while (P - e > 0.1 && L.length < 6) {
      const f = P - e < 1.5 * L_ACC ? Math.min(P, e + 1.15 * L_ACC) : e + L_ACC * (L.length ? 1.1 : 0.9), a = tSortie(j, e), b = tSortie(j, f);
      L.push([a, b, e]); e = sorties(b + T_REVIENT)[j] * (lgJ(j) + 0.03);
    }
    L.run = nRun; return (ACC[j] = L);
  }
  const sortieA = (j, tv) => sorties(tv)[j] * (lgJ(j) + 0.03);
  /** Chemin (m, vers la gauche) de la main qui accompagne la carotte : à la vitesse de la carotte, puis de retour. lev : main levée. */
  const _acc = { off: 0, lev: 0 };
  function chemAcc(j, tv) {
    const L = accompagne(j); _acc.off = _acc.lev = 0;
    for (let n = 0; n < L.length; n++) {
      const [a, b, e] = L[n]; if (tv < a) break;
      if (tv <= b || n === L.length - 1) { _acc.off = sortieA(j, Math.min(tv, b)) - e; _acc.lev = 0; continue; }
      const k = borne((tv - b) / T_REVIENT); _acc.off = (sortieA(j, b) - e) * (1 - lisse(k)); _acc.lev = Math.sin(Math.PI * k);
    }
    return _acc;
  }
  /** Main gauche posée sur la carotte qui sort, à D_GUIDE de la bouche au moins : elle l'accompagne à sa vitesse (elle ne la
   *  pousse pas), puis se lève et revient. */
  function guideCarotte(j, tv, out) {
    const c = chemAcc(j, tv);
    out.point.set(XS[j] - D_GUIDE - c.off, FOND + 2 * rCarotte + 0.035 * c.lev, j ? Z_C3 : Z_C2); out.axe.set(1, 0, 0); out.serre = 0.35 - 0.2 * c.lev;
    prendrePar(out, _dg.set(0, -0.3, -1), _pm.set(0, -1, 0.1), -0.3, out.W, 0.075);
    return out;
  }
  /** Main gauche sur la tête : quarts de tour (al : 0 devant, + dessous), ou portée (al fixe) ; g : place de la main, m sous le joint. */
  const _r1 = new THREE.Vector3(), _r2 = new THREE.Vector3();
  function surTete(al, ecart, serre, out, g = 0.1) {
    out.point.set(-g, 0, 0).applyMatrix4(_Mj); out.axe.set(1, 0, 0).transformDirection(_Mj); out.serre = serre;
    // repère autour de l'axe de la tête : devant (vers lui) et dessous
    _r2.copy(BAS).addScaledVector(out.axe, -BAS.dot(out.axe)).normalize(); _r1.crossVectors(out.axe, _r2); if (0.8 * _r1.z - 0.6 * _r1.x < 0) _r1.negate(); // (de son côté, à gauche si la tête pointe vers lui)
    const c = Math.cos(al), s = Math.sin(al);
    _dg.copy(_r1).multiplyScalar(-c).addScaledVector(_r2, -s); _pm.copy(_r2).multiplyScalar(c).addScaledVector(_r1, -s);
    prendrePar(out, _dg, _pm, 0, out.W, 0.075 + ecart);
    return out;
  }
  /** Prise o portée vers la prise B (part k), main levée en chemin. */
  function versPrise(o, B, k) {
    o.point.lerp(B.point, k); o.W.lerp(B.W, k); o.axe.lerp(B.axe, k).normalize(); o.doigts.lerp(B.doigts, k).normalize();
    o.biais = mix(o.biais, B.biais, k); o.serre = mix(o.serre, B.serre, k); const h = 0.05 * Math.sin(Math.PI * k); o.point.y += h; o.W.y += h;
    return o;
  }
  let STATIONS = null;
  function stations() {
    const dv = (tv) => borne((tv - V.dev0 - 0.5) / (V.devisse - V.dev0 - 0.5)), vi = (tv) => borne((tv - V.vis0 - 0.3) / (V.vis - V.vis0 - 1.2));
    const Y_PRISE = 1.53; // tube le plus haut où la main dessous garde le poignet sous l'épaule, genoux pliés (valeur non validée)
    const dG = Math.max(0.12, 0.18 - 0.9 * (J_BRACKET.y - 1.42)); // prise dessous, sur la bracket : poignet sous l'épaule
        const tr = [0, 1].map((j) => (pousseA(j) > 1 ? finAcc(j) : null));
    // écart de la main droite à la bouche : D2 (tube tenu à deux mains) ou D1 (la gauche est sur la carotte)
    const D1 = 0.15, D2 = 0.46, D_REPOSE = 0.42, // (D_REPOSE : tube au repos, l'avant-bras dessous ; m)
      bA = V.bloc0 + 0.6, bF = V.bloc - 0.5;
    const seule = (tv) => tr.reduce((w, T) => (T ? Math.max(w, Math.min(lisse((tv - T[0] + 0.5) / 0.6), 1 - lisse((tv - T[1] + 0.1) / 0.8))) : w), 0); // (il souffle, la gauche au bord de la caisse : la droite remonte sur le tube)
    const X_BRAS = 0.35; // (le long du tube, depuis le milieu du corps : bras droit pas tendu)
    const reprend = (tv) => lisse((tv - tChange() - 0.55) / 0.4) * (1 - lisse((tv - V.vis - 0.2) / 0.8)); // (revisser : après la gauche, la main droite s'ouvre et reprend le tube plus près du joint)
    const dDroite = (tv) => {
      const kb = fondu(tv, V.monte - 0.6, T_LEVE + 0.4, 0.9, 1.0), kt = fondu(tv, V.devisse, V.desc0 + 0.6, 0.6, 0.9);
      // (7e vague c) aussi loin de l'autre main que son poignet reste sous l'épaule, et non plus dG dès que le tube monte
      const haute = Math.max(dG, Math.min(D2, (Y_PRISE - _b.y) / _u.y, X_BRAS + (_corps.p.x - _b.x) / _u.x));
      return mix(Math.min(mix(D2, D1, seule(tv)), haute), Math.min(D_REPOSE, haute), Math.max(kb, kt)) - 0.055 * reprend(tv);
    };
    const gauche = [
      { a: V.cles + K[0].fin - 0.02, b: V.pose, vient: 0.95, f: (tv, o) => {
        if (tv < V.devisse) { // (à la pause : la main se pose au bord de la table, il se redresse)
          const q = reprise(dv(tv)), k = q.pause; surTete(AL_1 + q.ang * (1 - q.h), q.ecart, q.serre, o);
          return k > 0 ? versPrise(o, appuiBord(0, _corps.p.x - 0.3, _P3), k) : o;
        }
        // (la lance encore appuyée sur la caisse, la main glisse vers le milieu de la tête, puis la porte)
        const kg = lisse((tv - V.devisse - 0.08) / (V.tire - V.devisse));
        return surTete(mix(AL_1, AL_P, lisse((tv - V.tire) / (V.pose - V.tire))), 0, 1 - 0.55 * Math.sin(Math.PI * kg), o, mix(0.1, G_TETE, kg));
      } },
      { a: V.desc0 - 0.1, b: tr[0] ? tr[0][0] - 0.5 : V.c2, f: (tv, o) => surTubeP(D_BOUCHE, false, 0.35, o) },
      ...(tr[0] ? [{ a: tr[0][0], b: tr[0][1], f: (tv, o) => guideCarotte(0, tv, o) }] : []),
      // (6e vague : rangée pleine, la main gauche s'appuie au bord de la caisse ; il se redresse, souffle, puis reprend le tube pour le reculer)
      ...(tr[0] ? [{ a: tr[0][1] + 0.65, b: V.c2 - FIN_T - RECULE_T[0] - 0.5, f: (tv, o) => appuiBord(0, _corps.p.x - 0.27, o) }] : []),
      { a: tr[0] ? V.c2 - FIN_T - RECULE_T[0] + 0.1 : V.c2, b: tr[1] ? tr[1][0] - 0.5 : V.chg + 0.55, f: (tv, o) => surTubeP(D_BOUCHE, false, 0.35, o) },
      // (6e vague, C3 : penché sur la rangée, la gauche au bord de la caisse ; il se redresse, puis reprend le tube, plus haut, pour le reculer)
      ...(tr[1] ? [] : [{ a: V.chg + 1.15, b: V.c3 - FIN_T - RECULE_T[1] - 0.55, f: (tv, o) => appuiBord(0, _corps.p.x - 0.27, o) }]),
      ...(tr[1] ? [{ a: tr[1][0], b: tr[1][1], f: (tv, o) => guideCarotte(1, tv, o) }] : []),
      { a: tr[1] ? tr[1][1] + 0.8 : V.c3 - FIN_T - RECULE_T[1] + 0.1, b: V.monte - 0.05, f: (tv, o) => surTubeP(tr[1] ? D_BOUCHE : D_BOUCHE + 0.08, false, 0.35, o) },
      { a: bA - 0.05, b: bF + 0.05, f: (tv, o) => { // bloc de profondeur : pincé par le haut
        const k = lisse((tv - bA) / (bF - bA));
        o.point.copy(cBloc).lerp(_r1.set(X_FIN3 - BLOC / 2, FOND + hBloc / 2, Z_C3), k); o.point.y += 0.1 * Math.sin(Math.PI * k) + hBloc / 2 - 0.012;
        o.axe.set(1, 0, 0); o.serre = 0.8;
        prendrePar(o, _dg.set(0, -0.8, -1), _pm.set(0, -1, 0.8), 0, o.W, 0.075); return o;
      } },
      { a: V.reprend + 0.75, b: V.cles2, part: 1.1, f: (tv, o) => {
        if (tv < V.vis0 + 0.3) { const kg = lisse((tv - V.vis0 + 0.4) / 0.5); return surTete(mix(AL_P, AL_1, lisse((tv - V.reprend - 0.8) / (V.vis0 - V.reprend - 0.8))), 0, 1 - 0.5 * Math.sin(Math.PI * kg), o, mix(G_TETE, 0.1, kg)); }
        // (6e vague ; à la pause : la main lâche la tête, engagée dans le filet, et s'appuie au bord de la caisse ; il se redresse, fait un pas,
        // se penche pour vérifier le filet, puis reprend la tête plus bas)
        const q = reprise(vi(tv), 1), k = q.pause, c = lisse((tv - tChange() - 0.1) / 0.6); surTete(AL_1 + 0.12 * c + q.ang * q.h, q.ecart, q.serre * (1 - 0.45 * k), o, 0.1 + 0.06 * c);
        return k > 0 ? versPrise(o, appuiBord(0, _corps.p.x - 0.3, _P3), k) : o;
      } },
    ];
    // main droite : elle retient le tube pendant que l'autre tourne la tête ; elle roule un peu dessous (à l'opposé de la
    // reprise), et se replace de quelques millimètres (62_04 à 62_06 : la main qui tient bouge de 0,5 à 1 cm par reprise)
    const retient = (tv) => {
      const w = Math.max(fondu(tv, V.dev0 + 0.4, V.devisse + 0.2, 0.4), fondu(tv, V.vis0 + 0.2, V.vis - 0.7, 0.4));
      if (w <= 0) return 0;
      const q = tv < V.devisse + 0.3 ? reprise(dv(tv - 0.05)) : reprise(vi(tv - 0.05), 1);
      return w * (tv < V.devisse + 0.3 ? 1 : -1) * (q.h - 0.5);
    };
    const droite = [{ a: V.cles + K[0].fin - 0.05, b: V.cles2 + K[1].pr[1][0], vient: 1.1, part: 0.8, f: (tv, o) => { const q = retient(tv); surTubeP(dDroite(tv) + 0.012 * q, true, 0.15, o, -0.2 * q); o.serre = 1 - 0.6 * fondu(tv, tChange() + 0.5, tChange() + 1.0, 0.15); return o; } }];
    return [gauche, droite];
  }
  const T_LIBRE = 0.85; // main libre qui arrive à sa première prise, ou qui quitte la dernière (s)
  function gestesRecul(tv) {
    if (!STATIONS || STATIONS.run !== nRun) { STATIONS = stations(); STATIONS.run = nRun; }
    for (let i = 0; i < 2; i++) {
      const S = STATIONS[i], n = S.length;
      const vient = S[0].vient || T_LIBRE;
      if (tv < S[0].a - vient || tv > S[n - 1].b + (S[n - 1].part || T_LIBRE)) continue;
      let j = 0; while (j < n - 1 && tv >= S[j + 1].a) j++;
      const A = S[j];
      if (tv < A.a) { A.f(A.a, _P); poserPrise(i, lisse((tv - A.a + vient) / vient)); continue; }
      if (tv <= A.b) { A.f(tv, _P); poserPrise(i, 1); continue; }
      if (j === n - 1) { A.f(A.b, _P); poserPrise(i, 1 - lisse((tv - A.b) / (A.part || T_LIBRE))); continue; }
      const B = S[j + 1], k = (tv - A.b) / (B.a - A.b), kk = lisse(k), arc = Math.sin(Math.PI * kk); // d'une prise à l'autre
      A.f(Math.min(tv, A.b), _P); B.f(Math.max(tv, B.a), _P2);
      const long = _P.point.distanceTo(_P2.point);
      _P.point.lerp(_P2.point, kk); _P.W.lerp(_P2.W, kk); _P.axe.lerp(_P2.axe, kk).normalize(); _P.doigts.lerp(_P2.doigts, kk).normalize();
      _P.biais = mix(_P.biais, _P2.biais, kk); _P.serre = mix(_P.serre, _P2.serre, kk) * (1 - 0.7 * arc);
      const lev = Math.min(0.09, 0.03 + 0.15 * long) * arc; _P.W.y += lev; _P.point.y += 0.6 * lev; _P.W.z += 0.4 * lev;
      poserPrise(i, 1 - 0.1 * Math.min(1, 6 * Math.min(k, 1 - k)));
    }
    // regard : le joint, la tête posée, la bouche du tube (et le train qui sort), le bloc
    if (tv < V.dev0 - 0.3 || tv > V.cles2) return;
    // (il suit la pièce des yeux ; une reprise plus longue : il vérifie ailleurs, le haut du tube dans la bracket, ou les clés)
    const ailleurs = (P, k, sens) => { for (const l of REP[sens]) if (l.d * (1 - l.q) > PAUSE_REP) { const q = (k - l.t) / l.d; regard.lerp(P, 0.8 * Math.min(lisse((q - l.q) / 0.12), 1 - lisse((q - 0.84) / 0.12))); } };
    if (tv < V.tire) { regard.copy(J_BRACKET); if (tv < V.devisse) ailleurs(CREUX, kDev(tv), 0); }
    else if (tv < V.desc0 - 0.3) regard.setFromMatrixPosition(_Mj);
    else if (tv < V.monte - 0.6) {
      regard.copy(_b); regard.x -= 0.15; regard.y = Math.max(FOND, regard.y - 0.1);
      if (tv > V.desc && tv < V.c3 && !(tv > V.c2 && tv < V.chg)) { // le bout de la carotte qui avance dans la rangée, un coup d'œil au haut du tube avant de reculer, la bouche
        const j = tv < V.chg ? 0 : 1, kr = sorties(tv)[j]; rangeeA(j, kr, _ra);
        const kc = lisse((kr - 0.1) / 0.12) * (1 - lisse((kr - 0.52) / 0.1)) + 0.6 * lisse((kr - 0.72) / 0.06) * (1 - lisse((kr - 0.86) / 0.06)), kh = lisse((kr - 0.6) / 0.05) * (1 - lisse((kr - 0.67) / 0.05));
        regard.lerp(_r1.set(Math.max(X_G + 0.1, Math.min(regard.x, g0[j] + _ra.decal + 0.05)), FOND, j ? Z_C3 : Z_C2), kc).lerp(CREUX, 0.7 * kh);
      }
    }
    else if (tv < V.reprend) regard.lerpVectors(cBloc, _r1.set(X_FIN3, FOND, Z_C3), lisse((tv - V.bloc0 - 0.6) / (V.bloc - V.bloc0 - 1.1)));
    else if (tv < V.vis0) regard.setFromMatrixPosition(_Mj);
    else { regard.copy(J_BRACKET); }
  }
  const _pH = { point: new THREE.Vector3(), axe: new THREE.Vector3() }, _bH = new THREE.Vector3(), _uH = new THREE.Vector3(), _MtH = new THREE.Matrix4(), _qtH = new THREE.Quaternion();
  const _qt2 = new THREE.Quaternion(), _hb = [new THREE.Vector3(), new THREE.Vector3()], _hb2 = [new THREE.Vector3(), new THREE.Vector3()], _hb3 = [new THREE.Vector3(), new THREE.Vector3()], _A4 = new THREE.Vector3();
  const _A1 = new THREE.Vector3(), _A2 = new THREE.Vector3(), _A3 = new THREE.Vector3(), _c2 = new THREE.Vector3(), _a2 = new THREE.Vector3(), _ch = new THREE.Vector3(), _wq = new THREE.Vector3(), _wq2 = new THREE.Vector3(), _g2 = new THREE.Vector3();
  let nRunVu = null;
  const _zc = new THREE.Vector3(), sgZ = [1, 1];

  /** Ligne « en ce moment » pendant le vidage. */
  function phase(tv) {
    const k1 = (tA, a) => tv < tA + a;
    if (tv < V.table) return 'L\'aide-foreur (helper) va vider le tube plein, posé dans la bracket du coffre, hors de l\'enceinte.';
    if (k1(V.cles, K[0].pr[1][5])) return 'Il décroche les deux clés à tube (tube wrenches) du panneau, une à la fois, et les porte basses, près du corps.';
    if (k1(V.cles, K[0].effort)) return 'Il pose les clés au joint, une à la fois : la gauche sur la tête (backend), puis la droite sur le tube.';
    if (k1(V.cles, debutJ(K[0], 'ouvre'))) return 'La clé de la tête (backend) retient ; il tire celle du tube vers le bas, avec le poids du corps : la tête décolle.';
    if (k1(V.cles, K[0].fin)) return 'Il raccroche les clés au panneau.';
    if (tv < V.devisse) return 'À la main, il dévisse la tête (backend) par quarts de tour, l\'autre main sous le tube. Le boîtier d\'arrache-carotte (core lifter case) reste en place.';
    if (recul && tv < V.pose) return 'La tête (backend) sort du filet : le bas du tube est posé au bord de la caisse, le haut dans la bracket ; il se tourne et pose la tête devant lui.';
    if (recul && tv < V.desc0) return 'Il soulève le bas du tube : une main dessous, l\'autre dessus ; aucune devant la bouche.';
    if (recul && tv < V.desc) return 'Il fait un pas et descend la bouche dans la rangée, le plus à gauche possible.';
    if (recul && tv < V.c2) return 'La carotte (core) sort par gravité : une main sous le tube, l\'autre la guide loin de la bouche ; puis il recule le tube.';
    if (recul && tv < V.chg) return 'Rangée pleine : il passe la bouche, un pas à gauche, au début de la rangée suivante.';
    if (recul && tv < V.c3) return 'Même geste dans la rangée suivante. L\'ordre de la carotte ne change pas.';
    if (recul && tv < V.monte) return 'Il remonte le tube dans la bracket, à deux mains, et repose le bas au bord de la caisse.';
    if (tv < V.tire) return 'La tête quitte le filet : la carotte (core) vient au bout du tube, il la retient de la main.';
    if (tv < V.pose) return 'Il pose la tête dans la rangée avant de la caisse.';
    if (tv < V.desc) return 'Main au bout du tube, il descend la bouche au bout de la rangée.';
    if (tv < V.c3) return 'La carotte glisse par gravité dans la rangée, déjà dans le bon ordre ; il la guide de la main.';
    if (tv < V.monte) return 'Il remonte le tube dans la bracket.';
    if (recul && tv < V.bloc) return nRunVu ? `Le tube posé sur la caisse et la bracket, il pose le bloc de profondeur (depth block) au bout de la course : ${fmtProf(nRunVu)} m.` : 'Le tube posé sur la caisse et la bracket, il pose le bloc de profondeur (depth block) au bout de la course.';
    if (tv < V.bloc) return nRunVu ? `Il pose le bloc de profondeur (depth block) au bout de la course : ${fmtProf(nRunVu)} m, écrit au marqueur.` : 'Il pose le bloc de profondeur (depth block) au bout de la course.';
    if (tv < V.vis) return 'À la main, il revisse la tête (backend) par quarts de tour, l\'autre main sous le tube.';
    if (tv < V.cles2) return 'Il revient devant le panneau des clés.';
    if (k1(V.cles2, K[1].pr[1][5])) return 'Il reprend les deux clés à tube, une à la fois, portées basses.';
    if (k1(V.cles2, K[1].effort)) return 'Il pose les clés au joint : celle du tube d\'abord, puis celle de la tête.';
    if (k1(V.cles2, debutJ(K[1], 'ouvre'))) return 'Cette fois la clé du tube retient ; il tire celle de la tête vers le bas : la tête est serrée, le tube est prêt pour la course suivante.';
    if (k1(V.cles2, K[1].fin)) return 'Il raccroche les clés au panneau.';
    if (bascule && tv < V.retour0 + table.F.baisse[1]) return 'Il tire la lance (spearhead) sur la caisse jusqu\'au bord, puis la descend au plancher, genoux pliés, dos droit.';
    if (bascule && tv < V.lache2) return 'Il sort le haut du tube du Y et couche le tube sur la caisse, le bout contre le coffre, hors du passage : c\'est le prochain tube vide.';
    if (tv < V.lache2) return 'Il sort le haut du tube de la bracket et le couche au bord de la caisse : c\'est le prochain tube vide.';
    if (tv < V.fin) return 'Il retourne devant la porte surveiller la foreuse.';
    return null;
  }

  /**
   * Tube (avec sa tête) sur le chemin place couchée (k = 0) → bracket (k = 1) : centre c et rotation q (axe x du tube vers
   * son bout avant), comme tubeEn de stm-1500.js ; mains (prises 0 et 1) dans h si donné.
   */
  function poseTable(k, c, q, h) {
    if (bascule && k <= 0) table.tube(-1, _Lh, _uh); // (affine : place d'attente en biais)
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
  return { objet: carotte, DUREE: V.fin, V, trajet, tubeEn, poser, ranger, phase, surChemin, poseTable, table };
}
