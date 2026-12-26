// Coupe du trou (foreuses au diamant) : le fond du trou vu en coupe, comme dans les animations de formation sur le
// carottier à câble : roc coupé en deux, tube extérieur et couronne diamantée qui tournent, tube intérieur immobile
// sur ses roulements, carotte qui entre dans le tube intérieur pendant le forage, eau qui descend entre les deux tubes
// et remonte entre le tube extérieur et la paroi du trou, chargée de boue de roc.
// À la fin de la passe (tube intérieur plein, la pression d'eau monte) : la carotte est cassée et retenue par
// l'arrache-carotte, l'overshot descend au bout du câble, accroche la tête du tube intérieur et le remonte avec la
// carotte ; un tube intérieur vide est pompé jusqu'au fond, se pose sur la bague d'appui et se verrouille.
// Vue éclatée : les pièces du carottier se séparent, se colorent et se nomment une à une.
// Vue « Tête » : la tête du tube intérieur (head assembly, le « backend ») de près et en coupe (tete-carottier.js) :
// verrous, soupape, ressort, roulements, overshot ; elle suit le cycle.
//
// Petite vue 3D à part (son propre rendu, dessiné seulement quand le panneau est ouvert). Vraies proportions partout,
// en long comme en travers : 1 unité de scène = 1/7 m (AGRANDI, ALLONGE), tubes, carotte et tiges de 10 pi compris
// (demande de François, 2026-12-21 : « doit avoir 3 m de roche dans le tube pour être représentatif » ; avant, seuls
// les tubes et les tiges gardaient leur longueur en mètres, 7 fois trop courts à côté de la tête). Les 3 m du tube ne
// tiennent plus dans une vue de près : la caméra suit l'action le long du carottier (coupe-trajet.js) et un petit
// schéma à l'échelle montre où elle est (coupe-regle.js). Trajets dans les tiges : trou abrégé (coupe-trajet.js).
// Les machines donnent des mètres (profondeur) ; les textes aussi. Diamètres : série Q
// (BQ pour la STM-1500, NQ pour la DR1500-U), comme les tiges ajoutées aux deux foreuses.
//
// La machine fournit fond() : { fore, rpm, eau, passe (0 à 1 : longueur forée de la passe / tube intérieur),
// retrait (null, ou 0 à 1 pendant l'ajout de tige : fin de passe et remontée du tube intérieur), profondeur (m) }.
import { libererScene } from './liberer-scene.js';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { esc, ponctuer } from './outils.js';
import { lisereBouge, LISERE_TRAIT, LARGEUR_TRAIT, TRAIT_PX } from './lisere.js';
import { creerRelief } from './relief-coupe.js';
import { studioCatalogue, INTENSITE_STUDIO } from './studio.js';
import { matiereEau, bandeEau, sectionsMilieu, debitVu } from './eau-forage.js';
import { BLEUS_VIFS, creerEauDort, creerPetitesFleches, marquerPieces, GABARIT_PIECES } from './eau-dort.js'; // (pompe arrêtée : l'eau reste, immobile)
import { creerFront, creerPas, ARRET_POMPE, pompeQuiArrete } from './eau-front.js'; // (la pompe part : l'eau arrive, puis la pièce bouge)
import { creerGoutte } from './eau-etapes.js'; // (chapitre 4 : « suis la goutte »)
import { envoyerFormes, lancerProgrammes, prechauffer, prechaufferObjets, preparerArrivees, programmesPrets } from './prechauffe.js';
import { ATTENDRE, etaler } from './tete-etale.js'; // (gros travaux par petits morceaux, quand rien d'autre ne presse)
// coupe du trou, en modules (un par chantier) : roc, fond du trou, carotte, cassure, tranches, couronne, prise
import { ECART_U, avanceReglage, ecrouDesserre, DEPART_U } from './coupe-coups.js'; // (écart, roulements)
import { TUILE, alea, uvMetres, uvParoi, creerRoc } from './coupe-roc.js';
import { creerFond } from './coupe-fond.js';
import { creerCarotte } from './coupe-carotte.js';
import { creerEauFond, milieuCouronne, sectionsEcart, salir } from './coupe-eau.js'; // (circuit de l'eau au bas du carottier, en volume)
import { XB_CASSURE, creerCassure } from './coupe-cassure.js';
import { COUPS, VITESSES, arriveePhrase, avanceA, avantEclat, coupARevoir, coupsDe, morceauA, motTrajet, poserRythme, presDuCoup, reposeBit, tempsA } from './coupe-coups.js';
import { LEVEE, TUBE_ARRETE, eauSousBit } from './coupe-prise.js'; // (dernière étape : la bit levée, puis reposée)
import { FORCE_HACHURES } from '../viewer/materials.js';
import { creerVerre } from './coupe-verre.js';
import { PX_CSS, VERRE, faceCoupee, matCatalogue, creerContours, GABARIT_BAS } from './coupe-tranches.js';
import { creerCouronne } from './coupe-couronne.js';
import { affinerBas, creerReperes, boutonsCadrage } from './couronne-detail.js';
import { DUREE_FORAGE, LG_VUE, PASSE_FORAGE, PASSE_OUVERTE, avantFace, creerEntree, creerPivot, creerSorties, debutForage, ouvertePieces, versFace } from './coupe-bit.js'; // (mise en scène de la bit)
import { ROLES, PRIO_ARRETS, arretsPieces, bordsRond, boutonsArrets, creerVisite, zonesRond } from './coupe-pieces.js'; // (à quoi sert chaque pièce, arrêts du bouton « Pièces »)
import { creerAides } from './coupe-pedago.js';
import { creerSonsCoupe } from './coupe-sons.js';
import { finDePasse, creerPrise } from './coupe-prise.js';
import { creerCerne } from './coupe-cerne.js';
import { creerNoms, bordsCylindre, ancreDouble, dansPhrase, deuxLangues, ditAussi, lierNoms } from './coupe-noms.js';
import { citer, creerMarque, ROLES_TETE } from './noms-phrase.js';
import { creerVisee, pieceTrou, piecesDuNom } from './coupe-visee.js'; // (le point d'un nom : sur sa pièce, vue de la caméra)
import { rangerTout } from './coupe-rayon.js';
import { PSI_EAU, POSE, debitDe, pressionDe } from './pression-eau.js';
import { creerCable } from './coupe-cable.js';
import { COLLET, FREIN, PROF_SEQUENCE, T_ENSEMBLES, T_LONG, T_RANGS, T_SORTIE, avanceTrajet, boutDirect, cadreFuyant, cadreSortie, cadrerSuivi, creerTrou, dureeTrajet, fuiteBit, glisser, hauteurVue, parcours, passageCollet, presenterEnsembles, retardCamera, sortirInterieur } from './coupe-trajet.js';
import './coupe-trajet.css';
import { creerEchelle } from './coupe-echelle.js';
import { creerRegle } from './coupe-regle.js';
import { ligneAuDoigt } from './coupe-ligne.js';
import { direEtapeGardee, lienCatalogue, suivreVues } from './coupe-commandes.js';
import { creerAvance } from './coupe-avance.js';
import { creerLever } from './coupe-lever.js'; // (« Lever », vue « Bit » ouverte)
import { ATTENTE, FIN_SEQUENCE, RONDE_BIT, auSurvol, creerPatience, creerRonde } from './coupe-ronde.js'; // (moins de clics : ce qui avance tout seul)
import { creerPoudre } from './coupe-poudre.js'; // (« Bit » entière : la poudre de roc sort avec l'eau)
import { creerOrientation } from './coupe-orientation.js';
import { imageDeCoupe } from './coupe-image.js';
import { creerFinesse, creerNettete, creerRepos, refaireReflets, surContexte } from './coupe-fluide.js';
import { creerCadence, creerMarques } from './coupe-reperes.js';
import { placer, placerVus } from './coupe-places.js';
import { creerOmbre, menue } from './coupe-ombre.js';

// Dimensions en mm (série Q à câble) : trou, tube extérieur, tube intérieur, carotte.
const SERIES = {
  BQ: { trou: 60.0, extD: 55.6, extI: 46.0, intD: 42.9, intI: 38.1, carotte: 36.5 },
  NQ: { trou: 75.7, extD: 69.9, extI: 60.3, intD: 55.6, intI: 50.0, carotte: 47.6 },
};
const AGRANDI = 7; // agrandissement des diamètres
// Agrandissement des longueurs de la tête du tube intérieur, de l'overshot, des raccords (verrouillage, adaptation), de
// la bague d'appui et du bas du carottier (couronne, alésoir, boîtier d'arrache-carotte et arrache-carotte, écart du
// tube intérieur) : le même que celui des diamètres, pour qu'ils gardent leurs vraies proportions (longueur/diamètre).
// La tête est ancrée au haut du tube intérieur, le bas à la face de la couronne (au fond du trou). Les tubes et les
// tiges aussi : 1 unité de scène = 1/7 m partout (L_TUBE, ROD_10 : unités ; L_TUBE_M : mètres, pour les textes).
const ALLONGE = AGRANDI;
const L_TUBE_M = 3.048, L_TUBE = L_TUBE_M * ALLONGE; // tube intérieur de 10 pi
const OV_ECART = 0.9; // vue « Pièces » : overshot au-dessus du bout de la lance, en descente sur le câble (0,9 m dans la coupe, 13 cm en vrai ; valeur non validée)
const OV_VU = 3; // vue « Pièces » : longueur du bas de l'overshot gardée dans le cadre (m dans la coupe ; le reste, vers le câble, sort du cadre)
// longueur réelle de la tête du catalogue (m, de son bouchon au bout de la lance : 0,68 m en BQ, 0,81 m en NQ, mesurées
// sur les pièces chargées), pour cadrer la coupe avant qu'elles ne soient chargées
const L_TETE_VUE = { BQ: 0.69, NQ: 0.82 };
const ROD_10 = 3.048 * ALLONGE; // tige de forage de 10 pi (unités)
// vue « Transparence » : ombre dans le creux des tubes, plus légère (le fond éclaire les pièces du dedans ; à l'œil)
const RELIEF_VERRE = 0.55;
// et la roche, un simple voile (François, 2026-12-21 : « surtout la roche qui n'a pas besoin d'être vue et comprise, donc
// facilement être transparent ») : opacité du roc coupé, et de la paroi du trou derrière les tiges (à l'œil)
const OPAC_ROC = 0.13, OPAC_PAROI = 0.2;
const L_TETE = 0.42; // tête du tube intérieur (roulements, verrous, lance) : longueur réelle (dessinée × ALLONGE)
// Noms écrits « English (français) » partout dans la coupe : le terme anglais d'abord et en gros, le français dessous
// (François, 2026-12-21 : « met terme anglais en premier et ensuite francais » ; deuxLangues, coupe-noms.js).
const PIECES = [
  { id: 'overshot', nom: 'Overshot (au bout du câble)' },
  { id: 'tete', nom: 'Head assembly (tête du tube intérieur)' },
  { id: 'interieur', nom: 'Inner tube (tube intérieur)' },
  { id: 'exterieur', nom: 'Outer tube (tube extérieur)' },
  { id: 'raccords', nom: 'Locking and adapter couplings (raccords de verrouillage et adaptateur)' },
  { id: 'arrache', nom: 'Core lifter (arrache-carotte)' },
  { id: 'couronne', nom: 'Bit (couronne)' },
  { id: 'boitier', nom: 'Core lifter case (boîtier d\'arrache-carotte)' },
  { id: 'alesoir', nom: 'Reaming shell (alésoir)' },
  { id: 'carotte', nom: 'Core (carotte)' },
];

// vue « Pièces » : noms gardés quand il n'y a pas la place de tous, par ordre d'importance
const PRIO_PIECES = ['couronne', 'interieur', 'exterieur', 'tete', 'overshot', 'arrache', 'carotte', 'raccords'];
const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const entre = (k, a, b) => lisse((k - a) / (b - a));
// coupe du trou et vue « Tête » : pièces (ou ensembles) soulignées d'un trait orange à la fois, au plus (règle de
// François : seule la pièce qui bouge, ou dont on parle, est soulignée ; quand tout bouge, la vue devenait orange)
const MAX_SOULIGNES = 2;
// Pièce qu'on nomme (vue « Pièces ») : même orange, plus doux. Plus de couleurs de présentation (bleu, vert, rouge) :
// François (2026-12-17) : « retire les couleurs non réalistes comme le bleu » ; chaque pièce garde sa vraie couleur.
const NOMMEE = 0xff8a00;

// Séquence (bouton « Séquence ») : tout le cycle du carottier à câble, chapitre par chapitre, dans l'ordre de la vidéo
// Fordia « Core barrel » (youtube 6g5S1yaBsAY ; minutage de la vidéo dans fordia), pour la vidéo explicative. Vue de
// chaque chapitre : fond (le carottier au fond du trou), pieces (vue éclatée), tete (vue « Tête »), pres (la couronne de
// près), suivi (la caméra suit l'overshot ou un tube intérieur dans les tiges, du collet au fond : objet ov, ti ou tv),
// collet (le haut du trou). d : durée (s ; 'T' : trajet, plus long dans un trou profond). k : moment de la fin de passe
// et de la remontée (comme pendant l'ajout de tige), de k[0] à k[1] ; passe : remplissage du tube intérieur ; lecon :
// explication de la vue « Tête » pendant le forage. texte : remplace l'explication de la coupe. bas : à partir de ce u,
// la vue « Tête » laisse la place au bas du carottier dans la coupe (chapitre de l'écart du tube intérieur : la broche
// dans la tête, puis l'écart au fond, dans la couronne ; voir ecartSequence).
const CHAPITRES = [
  { id: 'ensembles', titre: 'Les trois ensembles du core barrel (carottier)', fordia: '0:06', vue: 'pieces', d: T_ENSEMBLES },
  { id: 'forage', titre: 'Forage : le core (carotte) entre dans l\'inner tube (tube intérieur)', fordia: '0:23', vue: 'fond', bit: true, d: DUREE_FORAGE, fore: true, passe: [0, PASSE_FORAGE] },
  { id: 'roulements', titre: 'Thrust bearings (roulements) : l\'inner tube (tube intérieur) ne tourne pas', fordia: '0:28', vue: 'tete', lecon: 0, d: 9 },
  { id: 'eau', titre: 'Le chemin de l\'eau dans la tête', fordia: '0:35', vue: 'tete', lecon: 1, d: 25 },
  {
    id: 'ecart', titre: 'L\'inner tube gap (écart du tube intérieur)', fordia: '0:35 à 0:52', vue: 'tete', lecon: 2, d: 26, bas: ECART_U[1],
    texte: 'Au bas du core barrel (carottier) : le drilling fluid (eau de forage) descend entre l\'inner tube (tube intérieur) et l\'outer tube (tube extérieur), passe par l\'inner tube gap (écart du tube intérieur), entre le bas du core lifter case (boîtier d\'arrache-carotte) et l\'épaulement intérieur de la bit (couronne), longe le core (carotte) et sort à la face de la bit. Roc tendre et friable : on règle, à la surface, un écart plus petit avec le spindle (broche), sinon l\'eau lave le core (vidéo Fordia 0:52).',
  },
  { id: 'verrous', titre: 'Les latches (verrous) tiennent le tube en place', fordia: '3:03', vue: 'tete', lecon: 3, d: 8 },
  { id: 'appui', titre: 'Le landing shoulder (épaulement) porte sur la landing ring (bague d\'appui)', fordia: '2:51', vue: 'tete', lecon: 4, d: 7 },
  { id: 'plein', titre: 'Tube plein : les shut-off valves (soupapes) ferment, la pression monte', fordia: '1:03', vue: 'tete', d: 9, fore: true, passe: [0.964, 1] }, // (les soupapes montent dès la 1re image)
  { id: 'leve', titre: 'Fin de la run (passe) : on lève les rods (tiges)', fordia: '1:31', vue: 'tete', d: 9, k: [0, 0.066] },
  {
    id: 'casse', titre: 'Le core lifter (arrache-carotte) casse le core (carotte)', fordia: '1:16 et 1:23', vue: 'pres', d: 11, k: [0.005, 0.1],
    // texte selon la taille de la carotte (B : STM-1500, N : DR1500-U) : le chiffre de la vidéo Fordia ne vaut que pour B
    texte: (taille) => `Les rods (tiges) et l'outer tube (tube extérieur) montent jusqu'à ce que l'inner tube (tube intérieur) s'appuie sur l'épaulement dans la bit (couronne) (1:31). Le core lifter ou core spring (arrache-carotte), une bague fendue dans son core lifter case (boîtier), serre le core (carotte) et le casse au fond. Il reste dans l'inner tube. ${taille === 'B' ? 'Vidéo Fordia : il faut 2 à 3 tonnes pour casser un core B.' : `Vidéo Fordia : 2 à 3 tonnes pour casser un core B ; pas de chiffre pour un core ${taille}, plus gros.`}`,
  },
  {
    id: 'descend', titre: 'L\'overshot descend dans les rods (tiges)', fordia: '1:47', vue: 'suivi', objet: 'ov', d: 'T', k: [0.12, 0.22],
    texte: 'L\'overshot descend dans les rods (tiges) au bout du wireline (câble). Overshot de surface : il descend par son poids dans un trou descendant. Trou à plat ou montant : overshot souterrain, poussé par l\'eau de la pompe.',
  },
  { id: 'accroche', titre: 'L\'overshot accroche la spearhead (lance)', fordia: '2:09', vue: 'tete', d: 8, k: [0.278, 0.36] }, // (k 0,278 : l'overshot est où l'étape 11 l'a laissé, 15 cm au-dessus de sa place)
  { id: 'replie', titre: 'Les latches (verrous) se replient : la tête est libérée', fordia: '2:09', vue: 'tete', d: 8, k: [0.36, 0.4195] },
  {
    id: 'remonte', titre: 'L\'inner tube (tube intérieur) plein remonte au bout du wireline (câble)', fordia: '2:09', vue: 'suivi', objet: 'ti', d: 'T', k: [0.43, 0.66],
    texte: 'Le treuil du wireline (câble) remonte l\'inner tube (tube intérieur) plein et son core (carotte) dans les rods (tiges), jusqu\'à la foreuse.',
  },
  {
    id: 'surface', titre: 'À la surface : vider l\'inner tube (tube intérieur), en renvoyer un vide', fordia: '2:17 à 2:45', vue: 'collet', d: 22, k: [0.66, 0.68],
    texte: 'À la foreuse : l\'inner tube (tube intérieur) plein sort des rods (tiges) et on en retire le core (carotte), parfois au marteau de caoutchouc, qui peut abîmer un core tendre (2:17). Triple tube (carottier triple) : le split tube (tube fendu) s\'ouvre en deux moitiés (2:29). Un 2e inner tube, vide, repart dans les rods pendant qu\'on vide le premier (2:45).',
  },
  {
    id: 'pompe', titre: 'Pumping in : le tube vide est pompé jusqu\'au fond', fordia: '2:45', vue: 'suivi', objet: 'tv', d: 'T', k: [0.68, 0.8],
    texte: 'Pumping in (pompage du tube vide) : l\'eau de la pompe pousse la tête de l\'inner tube (tube intérieur) comme un piston, jusqu\'au fond du trou.',
  },
  { id: 'arrive', titre: 'Le tube vide arrive à la landing ring (bague d\'appui)', fordia: '2:51', vue: 'tete', d: 11, k: [0.8, 0.86] },
  { id: 'pression', titre: 'Posé : le coup de pression de la landing indicator bushing (bague indicatrice)', fordia: '2:51 et 3:13', vue: 'tete', d: 9, k: [0.86, 0.9] },
  { id: 'verrouille', titre: 'Les latches (verrous) sortent : le tube est verrouillé', fordia: '2:51 et 3:03', vue: 'tete', d: 12, k: [0.9, 0.9549] }, // (juste avant que les tiges redescendent)
  { id: 'reprise', titre: 'Le forage reprend avec le tube vide', fordia: '0:23', vue: 'fond', d: 18, fore: true, passe: [0, 0.13] },
];
// Rythme des chapitres (coupe-coups.js) : le temps ralentit autour du coup de l'étape, avec la marque « Ralenti » à l'écran
// et la caméra un peu plus près ; le chapitre dure plus longtemps (la barre d'avancement en tient compte).
CHAPITRES.forEach(poserRythme);
const ICONE_RALENTI = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="9" r="5.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 9V6.2M6.3 1.6h3.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
// Chapitre de l'écart du tube intérieur (vidéo Fordia 0:35 à 0:52 ; demande de François, 2026-12-20 : on doit voir
// l'écart au fond, pas seulement la tête), en trois temps dans le même chapitre (u : son avance ; champ bas : fin de la vue « Tête ») :
// 1) le bas du carottier dans la coupe, l'eau en bleu avec ses flèches (comme les filets bleus de la vidéo) : d'abord
//    de loin (l'eau descend entre les tubes jusqu'à la couronne) ; puis de côté, à plat, sur le bas du carottier (on
//    reconnaît le tube extérieur, le tube intérieur, le boîtier d'arrache-carotte, la couronne, la carotte et le roc) ;
//    puis de tout près sur l'écart, entre le bas du boîtier d'arrache-carotte (core lifter case) et l'épaulement
//    intérieur de la couronne (bit), où l'eau passe ;
// 2) vue « Tête », à la surface (la tête sortie des tiges, ni eau ni rotation : le réglage ne se fait pas au fond, faits.md
//    ch. 5) : on desserre le contre-écrou (lock nut), on tourne la broche (spindle), qui descend avec le tube intérieur, et
//    on resserre l'écrou ;
// 3) retour au fond, de tout près : « roc tendre et friable » : l'écart est plus petit (0:52). Coupures : ECART_U.
const REGLAGE_BROCHE = 0.004; // m : course de la broche montrée dans la tête (valeur non validée)
const PAS_BROCHE = 0.00282; // m par tour : pas du filet de la broche, celui du contre-écrou (tete-carottier.js PAS_ECROU : 7/8-9 UNC en B ; valeur non validée)
// distance de la caméra (soit la largeur vue) aux trois cadrages du bas du carottier : de loin, de côté sur tout le bas,
// de tout près sur l'écart (valeurs non validées, à l'œil ; BQ, × K_TROU en NQ)
const D_ECART = [0.34, 0.3, 0.075]; // (bas du carottier allongé ×7, vraies proportions : cadrages plus larges)
const ECART_FERME = 0.0014; // m (vraie grandeur) : roc tendre, l'écart (3 mm, ECART_TUBE ; 21 mm à l'écran, bas allongé ×7) se referme à 1,6 mm (11 mm à l'écran), la plus petite valeur trouvée dans un manuel (1/16 po, CME p. 46)
/** Moment du chapitre de l'écart : tete (vue « Tête » ou bas du carottier), reglage (m : la broche dévissée descend),
 *  tours (rotation de la broche), ecrou (0 serré → 1 desserré), pres (0 : bas du carottier de loin → 1 : de côté, à
 *  plat), serre (0 → 1 : de tout près sur l'écart), ferme (m : l'écart qui se referme), w (avance dans le 2e temps,
 *  0 à 1). */
function ecartSequence(c, u) {
  // au fond d'abord (w 0 → 0,64 ; l'écart reste de tout près 2 à 3 s avant la coupure), puis le réglage à la surface (v 0 → 1), puis l'écart plus petit, au fond (w 0,64 → 1)
  const [A, B] = ECART_U, v = Math.max(0, Math.min(1, avanceReglage(u))), w = u < B ? 0.64 * Math.min(1, (1.3 * u) / A) : 0.64 + (0.36 * (u - B)) / (1 - B);
  const reglage = REGLAGE_BROCHE * entre(v, 0.38, 0.74); // roc tendre : la broche descend, l'écart sera plus petit
  return {
    tete: u >= A && u < B, reglage, tours: reglage / PAS_BROCHE, ecrou: ecrouDesserre(v),
    pres: entre(w, 0.1, 0.26), serre: entre(w, 0.48, 0.62), ferme: ECART_FERME * entre(w, 0.68, 0.88), w,
  };
}
// Ligne de la séquence et texte court (demande de François, 2026-12-17 : « au lieu de marquer plusieurs phrases, met en
// évidence et concis les différentes étapes et situe dans une ligne qui montre la séquence complète ») : pour chaque
// chapitre, sa phase du cycle (les points de la ligne se regroupent par phase), un titre court (2 à 4 mots) et UNE ligne
// avec les mots clés en gras ; l'explication longue reste derrière « Détails ». Table à part, par id (comme RYTHMES,
// sans toucher aux lignes de CHAPITRES) ; tirée des textes longs (coupe.js, tete-carottier.js), rien d'ajouté.
const COURTS = {
  ensembles: ['Carottier', 'Core barrel (carottier)', 'L\'<b>overshot</b>, l\'<b>inner tube (tube intérieur)</b> et sa tête, l\'<b>outer tube (tube extérieur)</b> et la <b>bit (couronne)</b>.'],
  forage: ['Forage', 'Forage de la run (passe)', 'La <b>bit (couronne)</b> coupe le roc ; le <b>core (carotte)</b> entre dans l\'<b>inner tube (tube intérieur)</b>.'],
  roulements: ['Forage', 'Thrust bearings (roulements)', 'Grâce aux <b>thrust bearings (roulements)</b>, l\'<b>inner tube (tube intérieur)</b> ne tourne pas.'],
  eau: ['Forage', 'Chemin de l\'eau', 'Le <b>drilling fluid (eau de forage)</b> traverse la tête, puis descend <b>entre les deux tubes</b> jusqu\'à la bit (couronne).'],
  ecart: ['Forage', 'Inner tube gap (écart)', 'Le <b>spindle (broche)</b> règle l\'<b>inner tube gap (écart du tube intérieur)</b> ; l\'<b>eau</b> y passe vers la <b>bit (couronne)</b>. Roc tendre : <b>écart plus petit</b>.'],
  verrous: ['Forage', 'Latches (verrous) sortis', 'Les <b>latches (verrous)</b> sont sortis : l\'<b>inner tube (tube intérieur)</b> ne peut pas remonter.'],
  appui: ['Forage', 'Landing ring (bague d\'appui)', 'Le <b>landing shoulder (épaulement)</b> repose sur la <b>landing ring (bague d\'appui)</b> : il porte le tube.'],
  plein: ['Fin de passe', 'Inner tube plein', 'Le <b>core (carotte)</b> pousse : les <b>shut-off valves (soupapes)</b> ferment, la <b>pression d\'eau monte</b>.'],
  leve: ['Fin de passe', 'On lève les rods (tiges)', 'Rotation arrêtée, on <b>lève les rods (tiges)</b> ; l\'inner tube (tube intérieur), retenu par le core (carotte), reste.'],
  casse: ['Fin de passe', 'Core (carotte) cassé', 'L\'inner tube s\'appuie dans la <b>bit (couronne)</b> ; le <b>core lifter (arrache-carotte)</b> serre le <b>core (carotte)</b> et le casse.'],
  descend: ['Remontée', 'L\'overshot descend', 'L\'<b>overshot</b> descend au bout du <b>wireline (câble)</b> : <b>de surface</b> (son poids) ou <b>souterrain</b> (pompé).'],
  accroche: ['Remontée', 'Overshot accroché', 'Les <b>lifting dogs (cliquets)</b>, rappelés par leur <b>spring (ressort)</b>, se referment sous la <b>spearhead (lance)</b>.'],
  replie: ['Remontée', 'Latches (verrous) repliés', 'Le câble tire : les <b>latches (verrous)</b> se replient, le <b>head assembly (tête)</b> est libéré.'],
  remonte: ['Remontée', 'L\'inner tube plein remonte', 'Le <b>wireline (câble)</b> remonte l\'<b>inner tube (tube intérieur)</b> et ses <b>3 m de core (carotte)</b> jusqu\'à la foreuse.'],
  surface: ['Surface', 'À la surface', 'On retire le <b>core (carotte)</b> du tube plein ; un <b>inner tube (tube intérieur) vide</b> repart dans les rods (tiges).'],
  pompe: ['Tube vide', 'Pumping in (tube vide pompé)', 'L\'eau de la pompe pousse l\'<b>inner tube (tube intérieur) vide</b> jusqu\'au fond : le <b>pumping in</b>.'],
  arrive: ['Tube vide', 'Posé sur la landing ring', 'Le tube vide arrive et <b>s\'arrête net</b> : le <b>landing shoulder (épaulement d\'appui)</b> touche la <b>landing ring (bague d\'appui)</b>.'],
  pression: ['Tube vide', 'Coup de pression', 'Tube posé : la <b>pression monte</b>, puis retombe quand la <b>ball (bille)</b> force et passe la <b>landing indicator bushing (bague indicatrice)</b>.'],
  verrouille: ['Tube vide', 'Inner tube verrouillé', 'Les <b>latches (verrous)</b> sortent sous le <b>locking coupling (raccord de verrouillage)</b> : le tube ne peut plus remonter.'],
  reprise: ['Reprise', 'Le forage reprend', 'Nouvelle run (passe) : le <b>core (carotte)</b> entre dans l\'<b>inner tube (tube intérieur) vide</b>.'],
};
// simulation en direct, moments hors des chapitres (la ligne montre alors où en est le cycle)
const COURTS_DIRECT = {
  descente: ['Descente dans le trou', 'Le long du <b>rod string (train de tiges)</b>, du <b>collar (collet)</b> jusqu\'à la <b>bit (couronne)</b>.'],
  remontee: ['Remontée au collar (collet)', 'Le long du <b>rod string (train de tiges)</b> jusqu\'au <b>collar (collet)</b> : la place de travail.'],
  eau: ['L\'eau circule', 'L\'<b>eau</b> descend entre les <b>deux tubes</b>, refroidit la <b>bit (couronne)</b> et remonte la <b>sludge (boue de roc)</b>.'],
  arret: ['Rotation arrêtée', 'Le <b>core barrel (carottier)</b> reste au fond, le <b>core (carotte)</b> dans l\'<b>inner tube (tube intérieur)</b>.'],
};
// phase, titre court et ligne de chaque chapitre (titre absent de la table : son titre, phase du chapitre d'avant)
const ETAPES = CHAPITRES.map((c, i) => { const t = COURTS[c.id]; return { phase: t?.[0], court: t?.[1] || c.titre, ligne: t?.[2] || '', i }; });
ETAPES.forEach((e, i) => { e.phase ||= ETAPES[i - 1]?.phase || ''; });
/** Phases de la ligne : chapitres qui se suivent avec la même phase. */
const PHASES = ETAPES.reduce((l, e) => { if (l.at(-1)?.nom === e.phase) l.at(-1).etapes.push(e); else l.push({ nom: e.phase, etapes: [e] }); return l; }, []);
// chapitres repères pour la simulation en direct (etapeDirecte)
const I_FORAGE = Math.max(0, CHAPITRES.findIndex((c) => c.fore && c.vue === 'fond'));
const I_PLEIN = CHAPITRES.findIndex((c) => c.passe && c.passe[0] > 0.9);
// chapitres où le cadran de pression est mis en avant : pompage du tube vide, coup de pression de la pose (la bille passe)
const I_POMPE = CHAPITRES.findIndex((c) => c.objet === 'tv');
const I_POSE = CHAPITRES.findIndex((c) => c.k && c.k[0] <= 0.885 && c.k[1] > 0.885);
const I_CASSE = CHAPITRES.findIndex((c) => c.id === 'casse');
const I_REPRISE = CHAPITRES.length - 1 - [...CHAPITRES].reverse().findIndex((c) => c.fore && c.passe?.[0] === 0);
const I_DERNIER_K = I_REPRISE; // (en direct, après les verrous : la bit redescend au fond, dernière étape)
const PASSE_PLEIN = 0.955, PASSE_REPRISE = 0.18; // comme le chapitre « Tube plein » (passe 0,955 → 1), et un peu plus que « reprend » (0 → 0,13)
// Pression d'eau (psi) : règle commune au cadran de la coupe et au manomètre WATER PUMP de la console de la STM
// (pression-eau.js : pompage, tube plein, coup de pression de la pose). Le cadran de la coupe n'a pas de chiffres, son
// aiguille montre seulement quand la pression monte (demande de François, 2026-12-16).
const PSI_CADRAN = 2200; // pleine échelle du cadran sans chiffres : pompage normal vers 40 %, tube plein dans le rouge

// Icônes des boutons Agrandir / Réduire et Vue de départ.
const ICONE = {
  agrandir: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>',
  reduire: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M19 11h-6V5M5 13h6v6M13 11l7-7M11 13l-7 7"/></svg>',
  depart: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4v4.5h4.5"/></svg>',
  prec: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
  suiv: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
  pause: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>',
  lecture: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="currentColor"><path d="M7.5 4.8v14.4L19.5 12z"/></svg>',
  revoir: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 12.5a8.5 8.5 0 1 0 2.6-6.1L3.5 9"/><path d="M3.5 4v5h5"/><path d="M10 9v7l5.6-3.5z" fill="currentColor" stroke-width="1.2"/></svg>',
  pas: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 5v14l9-7zM18.5 5v14"/></svg>',
  lien: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
};

// Petite courbe de pression (trace) à côté du cadran, pendant les moments où la pression change : la pression du
// chapitre, du début à la fin (en pâle : ce qui vient ; en orange : ce qui est passé), bande rouge comme le cadran.
// 96 × 56 (rapport 12 : 7, comme la taille à l'écran : pas de déformation) ; y = 52 − 48 × (psi / PSI_CADRAN).
const TRACE_Y = (v) => (52 - 48 * Math.max(0, Math.min(1, v))).toFixed(1);
const TRACE_SVG = `<svg class="sm-trace" viewBox="0 0 96 56" aria-hidden="true"><rect x="0" y="0" width="96" height="56" rx="5" fill="#101418" stroke="#3a4450"/><rect x="1" y="${TRACE_Y(1)}" width="94" height="${(TRACE_Y(0.78) - TRACE_Y(1)).toFixed(1)}" fill="#d8302a" opacity="0.3"/><path class="sm-trace-tout" d="" fill="none" stroke="#8b97a3" stroke-width="1.6" stroke-dasharray="3 3" opacity="0.55"/><path class="sm-trace-fait" d="" fill="none" stroke="#ff9a4d" stroke-width="2.6" stroke-linejoin="round" stroke-linecap="round"/><circle class="sm-trace-pt" r="3.4" cx="0" cy="0" fill="#ffb27a" stroke="#101418" stroke-width="1.2"/></svg>`;

/** Cadran rond en SVG (face claire comme les manomètres de la console) : graduations de 0 à max sur 270°, aiguille à
 *  tourner (élément .sm-aig, rotate(135° + 270° × valeur / max)). o = { id, max, n (grandes divisions), pas (chiffre
 *  toutes les pas divisions), chiffre(k), unite, zone: [de, à] en rouge }. Sans chiffre ni unite : face sans chiffres
 *  (valeurs pas encore validées). */
function cadranSVG(o) {
  const pol = (a, r) => [50 + Math.cos((a * Math.PI) / 180) * r, 50 + Math.sin((a * Math.PI) / 180) * r];
  const f = (v) => v.toFixed(2);
  const ang = (v) => 135 + (270 * v) / o.max;
  let traits = '', chiffres = '', zone = '';
  for (let k = 0; k <= o.n * 5; k++) {
    const a = 135 + (270 * k) / (o.n * 5), maj = k % 5 === 0;
    const [x0, y0] = pol(a, maj ? 32 : 36.5), [x1, y1] = pol(a, 41);
    traits += `<line x1="${f(x0)}" y1="${f(y0)}" x2="${f(x1)}" y2="${f(y1)}" stroke-width="${maj ? 2 : 0.9}"/>`;
  }
  if (o.chiffre) for (let k = 0; k <= o.n; k += o.pas) {
    const [x, y] = pol(135 + (270 * k) / o.n, 25.5);
    chiffres += `<text x="${f(x)}" y="${f(y)}">${o.chiffre(k)}</text>`;
  }
  if (o.zone) {
    const [xa, ya] = pol(ang(o.zone[0]), 38.5), [xb, yb] = pol(ang(o.zone[1]), 38.5);
    zone = `<path d="M${f(xa)} ${f(ya)}A38.5 38.5 0 0 1 ${f(xb)} ${f(yb)}" fill="none" stroke="#d8302a" stroke-width="5"/>`;
  }
  return `<svg viewBox="0 0 100 100" aria-hidden="true">
    <defs><radialGradient id="${o.id}-f" cx="0.4" cy="0.35" r="0.7"><stop offset="0" stop-color="#f6f5ef"/><stop offset="1" stop-color="#d3d2ca"/></radialGradient></defs>
    <circle cx="50" cy="50" r="49" fill="#1a1b1d"/><circle cx="50" cy="50" r="45.5" fill="url(#${o.id}-f)"/>
    ${zone}<g stroke="#16140d">${traits}</g>
    <g font-family="Arial, Helvetica, sans-serif" font-weight="700" font-size="13.5" fill="#16140d" text-anchor="middle" dominant-baseline="central">${chiffres}</g>
    <g font-family="Arial, Helvetica, sans-serif" font-weight="700" fill="#16140d" text-anchor="middle">${(o.unite || '').split('\n').filter(Boolean).map((u, i) => `<text x="50" y="${75 + i * 9.5}" font-size="${i ? 9 : 11}">${u}</text>`).join('')}</g>
    <g class="sm-aig" style="transform: rotate(135deg)"><path d="M-9 -2.6L37 -0.9L39.5 0L37 0.9L-9 2.6Z" fill="#141414" transform="translate(50 50)"/></g>
    <circle cx="50" cy="50" r="5" fill="#2b2c2e"/><circle cx="50" cy="50" r="2" fill="#8a8f94"/>
    <ellipse cx="38" cy="24" rx="15" ry="6" transform="rotate(-28 38 24)" fill="#fff" opacity="0.28"/>
    <circle cx="50" cy="50" r="45.5" fill="none" stroke="#0d0d0e" stroke-width="2.5"/>
  </svg>`;
}

function toile(l, h, f) {
  const c = document.createElement('canvas');
  c.width = l; c.height = h;
  f(c.getContext('2d'), l, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}
/** Acier avec rayures longitudinales : la rotation du tube se voit au défilement des rayures. */
const acier = (base, raies, graine = 11) => toile(512, 256, (x, l, h) => {
  const hasard = alea(graine);
  x.fillStyle = base; x.fillRect(0, 0, l, h);
  // étirage à froid (fines lignes), coups et frottements courts, taches de graisse et voile de rouille très légers
  for (let i = 0; i < 420; i++) { const v = hasard() < 0.55 ? 255 : 20; x.fillStyle = `rgba(${v},${v},${v},${hasard() * 0.07})`; x.fillRect(hasard() * l, 0, 0.6 + hasard() * 1.6, h); }
  for (let i = 0; i < 26; i++) {
    const cx = hasard() * l, cy = hasard() * h, rr = 10 + hasard() * 44, c = hasard() < 0.4 ? '96,66,40' : '34,34,36', g = x.createRadialGradient(cx, cy, 0, cx, cy, rr);
    g.addColorStop(0, `rgba(${c},${0.05 + hasard() * 0.1})`); g.addColorStop(1, `rgba(${c},0)`);
    x.fillStyle = g; x.fillRect(cx - rr, cy - rr, 2 * rr, 2 * rr);
  }
  for (let i = 0; i < 70; i++) { x.strokeStyle = `rgba(${hasard() < 0.6 ? '245,245,245' : '40,36,32'},${0.06 + hasard() * 0.2})`; x.lineWidth = 0.5 + hasard(); const a = hasard() * l, b = hasard() * h; x.beginPath(); x.moveTo(a, b); x.lineTo(a + (hasard() - 0.5) * 36, b + (hasard() - 0.5) * 10); x.stroke(); }
  x.fillStyle = raies; for (let k = 0; k < 4; k++) x.fillRect(k * 128 + 8, 0, 9, h);
});

/** Demi-cylindre (moitié arrière, côté −z) le long de X, de x0 à x1. */
function demiTube(r, x0, x1, mat, seg = 32) {
  const g = new THREE.CylinderGeometry(r, r, x1 - x0, seg, 1, true, Math.PI / 2, Math.PI).rotateZ(-Math.PI / 2).translate((x0 + x1) / 2, 0, 0);
  return new THREE.Mesh(g, mat);
}
/** Anneau plein (épaisseur de paroi) coupé en deux : la tranche se voit dans le plan z = 0. */
function demiAnneau(rI, rE, x0, x1, mat, seg = 32) {
  const f = new THREE.Shape();
  f.absarc(0, 0, rE, Math.PI / 2, (3 * Math.PI) / 2, false);
  f.absarc(0, 0, rI, (3 * Math.PI) / 2, Math.PI / 2, true);
  const g = new THREE.ExtrudeGeometry(f, { depth: x1 - x0, bevelEnabled: false, curveSegments: seg / 2 });
  // forme dans (x, y), extrusion le long de +z ; rotateY(−π/2) : (x, y, z) → (−z, y, x) : l'extrusion suit −X et la
  // moitié gardée (x < 0 de la forme) passe en z < 0 (sans miroir : les faces restent bien orientées)
  g.rotateY(-Math.PI / 2);
  g.translate(x1, 0, 0);
  // face coupée (plan z = 0) : place de chaque sommet entre les bords (0 à 1, en travers puis en long), pour le trait de
  // contour (faceCoupee) ; ailleurs, au milieu (pas de trait)
  const p = g.attributes.position, nz = g.attributes.normal, bord = new Float32Array(p.count * 2).fill(0.5);
  for (let i = 0; i < p.count; i++) {
    if (Math.abs(p.getZ(i)) > 1e-4 || nz.getZ(i) < 0.9) continue;
    bord[2 * i] = (Math.abs(p.getY(i)) - rI) / (rE - rI);
    bord[2 * i + 1] = (p.getX(i) - x0) / (x1 - x0);
  }
  g.setAttribute('aBord', new THREE.BufferAttribute(bord, 2));
  g.userData.demi = true; // (moitié z < 0 : coupe-orientation.js, monter)
  // parois courbes (alésage et dehors) : normales lisses, vers l'axe ou vers le dehors (l'extrusion les donne par facette).
  // Le trait orange de la pièce qui bouge (lisere.js) se pose là où la surface fuit le regard, au bord de la coupe : sur
  // des facettes de 11°, la dernière ne fuyait jamais assez et le tube n'avait pas de trait.
  for (let i = 0; i < p.count; i++) {
    const nx = nz.getX(i), ny = nz.getY(i), nzz = nz.getZ(i), y = p.getY(i), z = p.getZ(i), rr = Math.hypot(y, z);
    if (Math.abs(nx) > 0.5 || rr < 1e-6 || (Math.abs(z) <= 1e-4 && nzz >= 0.9)) continue; // bouts et face coupée : à plat
    if (Math.abs(rr - rI) > 1e-4 * rE && Math.abs(rr - rE) > 1e-4 * rE) continue;
    const sg = ny * y + nzz * z >= 0 ? 1 : -1;
    nz.setXYZ(i, 0, (sg * y) / rr, (sg * z) / rr);
  }
  nz.needsUpdate = true;
  return new THREE.Mesh(g, mat);
}
/**
 * auCollet(quand) : appelé quand la caméra part du collet pour descendre (quand = 'depart') et quand elle y arrive en
 * remontant (quand = 'arrivee') : l'écran montre alors la place de travail au collet (vue principale).
 * qualite : réglages de l'appareil (scene.js appareil()) : ombres et finesse du roc. sons : sons de la simulation (sons.js).
 */
export function creerCoupe(racine, { serie = 'BQ', nomTige = 'B', auCollet = null, qualite = null, sons = null } = {}) {
  const S = SERIES[serie];
  const TAILLE = serie[0]; // taille de la carotte et des tiges : B (BQ) ou N (NQ)
  const r = (mm) => (mm / 2000) * AGRANDI;
  const R = { trou: r(S.trou), extD: r(S.extD), extI: r(S.extI), intD: r(S.intD), intI: r(S.intI), carotte: r(S.carotte) };
  // rapport du trou à celui de la BQ (cadrages réglés sur la STM-1500 : 1 en BQ, 1,26 en NQ)
  const K_TROU = S.trou / SERIES.BQ.trou;

  // ---------------------------------------------------------------- panneau
  const panneau = document.createElement('section');
  panneau.className = 'sm-coupe';
  panneau.hidden = true;
  panneau.setAttribute('aria-label', 'Coupe du trou');
  panneau.innerHTML = `
    <div class="sm-coupe-tete">
      <strong>Coupe du trou</strong><span>Carottier ${esc(serie)} · tube de 10 pi (3,05 m)</span>
      <div class="sm-coupe-modes" role="group" aria-label="Vues">
        <button type="button" class="sm-btn sm-coupe-btn" data-trou aria-pressed="true" title="Vue d'ensemble : le fond du trou, en direct">Trou</button>
        <button type="button" class="sm-btn sm-coupe-btn" data-sequence aria-pressed="false" title="Tout le cycle du carottier, chapitre par chapitre, dans l'ordre de la vidéo Fordia : forage, tube plein, overshot, remontée, tube vide pompé jusqu'au fond, pose et verrouillage">Séquence</button>
        <button type="button" class="sm-btn sm-coupe-btn" data-descente aria-pressed="false" title="Descendre la caméra du collet jusqu'au fond du trou, à la profondeur forée">Descendre</button>
        <button type="button" class="sm-btn sm-coupe-btn" data-tete aria-pressed="false" title="Voir de près le head assembly ou backend (tête du tube intérieur) : latches (verrous), valves (soupapes), roulements, overshot">Head<span class="sm-fr"> (tête)</span></button>
        <button type="button" class="sm-btn sm-coupe-btn" data-couronne aria-pressed="false" title="Voir de près la bit (couronne) : face de coupe, diamants, waterways (passages d'eau), intérieur">Bit<span class="sm-fr"> (couronne)</span></button>
        <button type="button" class="sm-btn sm-coupe-btn" data-eclatee aria-pressed="false" title="Nommer les pièces du carottier assemblé">Pièces</button>
      </div>
      <div class="sm-coupe-montrer" role="group" aria-label="Montrer ou cacher">
        <button type="button" class="sm-btn sm-coupe-btn" data-verre aria-pressed="true" title="Voir à travers les tubes et le roc, pièces dans leurs vraies matières ; sinon, coupe comme un dessin technique">Transparent</button>
        <button type="button" class="sm-btn sm-coupe-btn" data-carotte aria-pressed="true" title="Montrer le core (carotte), ou l'enlever pour voir l'intérieur de la bit (couronne) et du tube">Core<span class="sm-fr"> (carotte)</span></button>
      </div>
      <button type="button" class="sm-btn sm-icone sm-coupe-btn sm-coupe-lien" data-lien aria-label="Copier le lien de cette vue" title="Copier le lien de cette vue">${ICONE.lien}</button>
      <button type="button" class="sm-btn sm-icone sm-coupe-btn" data-agrandir aria-pressed="false" aria-label="Agrandir la coupe du trou" title="Agrandir la fenêtre">${ICONE.agrandir}</button>
      <button type="button" class="sm-btn sm-icone sm-coupe-btn" data-fermer aria-label="Fermer la coupe du trou"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>
    <div class="sm-coupe-vue"><canvas></canvas><div class="sm-coupe-prof" aria-hidden="true"></div><div class="sm-coupe-noms" aria-hidden="true"></div><div class="sm-coupe-noms sm-tete-noms" aria-hidden="true"></div><div class="sm-coupe-noms sm-coupe-bouge visibles" aria-hidden="true"></div><svg class="sm-coupe-cote" aria-hidden="true" style="display:none"><path/><path class="avant"/><text class="avant"></text><text></text></svg>
      <p class="sm-coupe-geste" aria-hidden="true"></p>
      <p class="sm-coupe-ralenti" aria-hidden="true">${ICONE_RALENTI}<span>Ralenti</span> <small></small></p>
      <button type="button" class="sm-btn sm-coupe-btn sm-coupe-entiere" data-entiere aria-pressed="false" hidden title="Voir la tête entière, sans la couper : seuls les rods (tiges) et l'outer tube (tube extérieur) autour restent ouverts">Tête entière</button>
      <div class="sm-coupe-entiere sm-coupe-cadrages" data-cadrages role="group" aria-label="Cadrage de la bit (couronne)" hidden><button type="button" class="sm-btn sm-coupe-btn sm-coupe-lever" data-lever hidden></button>${boutonsCadrage()}</div>
      <div class="sm-coupe-entiere sm-coupe-cadrages" data-arrets role="group" aria-label="Pièce à regarder" hidden>${boutonsArrets()}</div>
      <button type="button" class="sm-btn sm-icone sm-coupe-btn sm-coupe-depart" data-depart hidden title="Remettre la vue de départ ; l'étape, elle, ne change pas (touche 0, ou double-clic)">${ICONE.depart}<span>Vue de départ</span></button>
      <p class="sm-coupe-avis" role="status" hidden></p>
    </div>
    <div class="sm-seq" hidden>
      <button type="button" class="sm-btn sm-icone sm-coupe-btn" data-seq="prec" aria-label="Étape précédente" title="Début de l'étape ; deux fois : étape précédente (touche ←)">${ICONE.prec}</button>
      <button type="button" class="sm-btn sm-icone sm-coupe-btn" data-seq="lecture" aria-label="Pause" title="Pause">${ICONE.pause}</button>
      <button type="button" class="sm-btn sm-icone sm-coupe-btn" data-seq="suiv" aria-label="Étape suivante" title="Étape suivante (touche →)">${ICONE.suiv}</button>
      <button type="button" class="sm-btn sm-coupe-btn sm-seq-revoir" data-seq="revoir" aria-label="Revoir le coup" title="Revoir le coup de cette étape, au ralenti (touche R)">${ICONE.revoir}<span>Revoir</span></button>
      <button type="button" class="sm-btn sm-coupe-btn sm-seq-pas" data-seq="pas" aria-pressed="false" aria-label="Pas à pas" title="Pas à pas : arrêt à la fin de chaque étape ; › ou Espace pour continuer (touche P)">${ICONE.pas}<span>Pas à pas</span></button>
      <div class="sm-seq-info"><strong><b></b> <span></span></strong><small></small></div>
      <button type="button" class="sm-btn sm-coupe-btn sm-coupe-lien" data-lien title="Copier le lien de cette étape">${ICONE.lien}<span>Copier le lien</span></button>
      <div class="sm-seq-barre" aria-hidden="true"><i></i></div>
    </div>
    <div class="sm-coupe-pied">
      <div class="sm-coupe-lire">
        <ol class="sm-ligne" aria-label="Séquence complète du carottier, ${CHAPITRES.length} étapes">${PHASES.map((ph) => `<li class="sm-ligne-ph" style="--n:${ph.etapes.length}"><span>${esc(ph.nom)}</span><div class="sm-ligne-pts">${ph.etapes.map((e) => `<button type="button" data-chap="${e.i}"${e.i < 2 ? ' data-bord="g"' : e.i > CHAPITRES.length - 3 ? ' data-bord="d"' : ''} data-nom="${e.i + 1}. ${esc(e.court)}" aria-label="Étape ${e.i + 1} : ${esc(e.court)}"></button>`).join('')}</div></li>`).join('')}</ol>
        <div class="sm-coupe-etape" aria-live="polite"><p class="sm-coupe-titre"><span class="sm-coupe-ph"></span><b class="sm-coupe-num"></b><strong></strong><span class="sm-coupe-etq" aria-hidden="true"></span><button type="button" class="sm-coupe-suite" aria-expanded="false" title="Explication complète (pour la vidéo explicative)">Détails<svg viewBox="0 0 16 16" width="12" height="12" aria-hidden="true"><path d="M4 6l4 4 4-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg></button></p><p class="sm-coupe-cle"></p></div>
        <p class="sm-coupe-texte"></p>
      </div>
      <div class="sm-coupe-cadrans">
        <figure class="sm-cadran" data-c="pression" title="Pression de l'eau de forage : l'aiguille monte quand la pression monte (pas de chiffres tant qu'ils ne sont pas validés)">${cadranSVG({ id: `cc-eau-${serie}`, max: 1, n: 5, zone: [0.78, 1] })}${TRACE_SVG}<figcaption>Pression d'eau<b>Pompe arrêtée</b></figcaption></figure>
      </div>
    </div>`;
  racine.appendChild(panneau);
  const toileRendu = panneau.querySelector('canvas');
  const vue = panneau.querySelector('.sm-coupe-vue');
  const noms = panneau.querySelector('.sm-coupe-noms');
  const texte = panneau.querySelector('.sm-coupe-texte');
  // texte court de l'étape (titre, ligne aux mots clés en gras, étiquette du moment) ; l'explication longue (texte) est
  // repliée derrière « Détails » ; dépliée, elle le reste d'une étape à l'autre (vidéo explicative)
  const ligne = panneau.querySelector('.sm-ligne');
  const ptsLigne = [...ligne.querySelectorAll('[data-chap]')], phLigne = [...ligne.querySelectorAll('.sm-ligne-ph')];
  const elPh = panneau.querySelector('.sm-coupe-ph'), elNum = panneau.querySelector('.sm-coupe-num');
  const elCourt = panneau.querySelector('.sm-coupe-titre strong'), elEtq = panneau.querySelector('.sm-coupe-etq');
  const elCle = panneau.querySelector('.sm-coupe-cle');
  const bSuite = panneau.querySelector('.sm-coupe-suite');
  function deplier(on = !panneau.classList.contains('deplie')) {
    if (on) panneau.style.setProperty('--sous', `${Math.round(texte.parentNode.getBoundingClientRect().top - barreSeq.getBoundingClientRect().top)}px`); // (agrandie : le texte s'ouvre par-dessus le dessin, au-dessus de la barre brune ; coupe-ronde.css)
    panneau.classList.toggle('deplie', on);
    bSuite.setAttribute('aria-expanded', String(on));
    return on;
  }
  // agrandie sur ordinateur, la souris posée sur « Détails » suffit (coupe-ronde.js) ; un clic le garde ouvert. Ailleurs, le texte pousse le dessin : un clic
  const surPlace = () => panneau.classList.contains('grande') && panneau.clientWidth >= 900;
  const survolSuite = auSurvol([bSuite, texte], { ouvert: () => panneau.classList.contains('deplie'), ouvrir: () => deplier(true), fermer: () => deplier(false), si: surPlace });
  bSuite.addEventListener('click', survolSuite.clic);
  texte.addEventListener('click', () => { if (surPlace() && !String(getSelection())) deplier(false); });
  const cadrans = Object.fromEntries([...panneau.querySelectorAll('.sm-cadran')].map((c) => [c.dataset.c, { el: c, aig: c.querySelector('.sm-aig'), val: c.querySelector('figcaption b'), txt: '', deg: NaN }]));
  /** Aiguille et valeur écrite d'un cadran (on ne touche au document que si ça change). */
  function cadranA(id, v, max, texte, haute = false) {
    const c = cadrans[id], deg = Math.round((135 + 270 * Math.max(0, Math.min(1, v / max))) * 10) / 10;
    if (deg !== c.deg) { c.deg = deg; c.aig.style.transform = `rotate(${deg}deg)`; }
    if (texte !== c.txt) { c.txt = texte; c.val.textContent = texte; }
    c.el.classList.toggle('haute', haute);
  }
  // cadran mis en avant (liseré orange, plus gros) et sa courbe de pression : la courbe du chapitre est calculée une
  // fois (48 points), puis on ne redessine que la partie passée
  const trace = { el: panneau.querySelector('.sm-trace'), cle: null, pts: [], n: -1 };
  trace.tout = trace.el.querySelector('.sm-trace-tout'); trace.fait = trace.el.querySelector('.sm-trace-fait'); trace.pt = trace.el.querySelector('.sm-trace-pt');
  function cadranTrace(i, u) { // (étape 9 : seulement l'arrêt de la pompe, un instant)
    const c = cadrans.pression;
    c.el.classList.toggle('focus', i != null);
    if (i == null) return;
    const ch = CHAPITRES[i], arret = ch.id === 'leve', part = arret ? ARRET_POMPE[1] * 1.3 : 1;
    if (trace.cle !== i) {
      trace.cle = i; trace.n = -1;
      trace.pts = Array.from({ length: 49 }, (_, j) => {
        const uj = (j / 48) * part, kj = ch.k ? ch.k[0] + (ch.k[1] - ch.k[0]) * uj : null;
        const pj = ch.passe ? ch.passe[0] + (ch.passe[1] - ch.passe[0]) * uj : 1;
        const eau = arret ? pompeQuiArrete(uj) : kj == null && (ch.fore || ch.lecon != null) ? 1 : 0;
        return `${(2 + (92 * j) / 48).toFixed(1)} ${TRACE_Y(pressionDe(kj, pj, debitDe(kj, eau)).psi / PSI_CADRAN)}`;
      });
      trace.tout.setAttribute('d', `M${trace.pts.join('L')}`);
    }
    const n = Math.max(0, Math.min(48, Math.round((u / part) * 48)));
    if (n === trace.n) return;
    trace.n = n;
    trace.fait.setAttribute('d', `M${trace.pts.slice(0, n + 1).join('L')}`);
    const [x, y] = trace.pts[n].split(' ');
    trace.pt.setAttribute('cx', x); trace.pt.setAttribute('cy', y);
  }
  const bEclatee = panneau.querySelector('[data-eclatee]');
  const bTete = panneau.querySelector('[data-tete]');
  const sousTitre = panneau.querySelector('.sm-coupe-tete span');
  const SOUS_TITRE = sousTitre.textContent;
  /** Sous-titre court dans l'en-tête ; le texte entier (pages du catalogue, gestes) reste dans l'infobulle. */
  const ecrireSousTitre = (t) => { sousTitre.textContent = t.replace(/ \([^)]*\)/, '').split(' · ').slice(0, 3).join(' · '); sousTitre.title = t; };
  const nomsTete = panneau.querySelector('.sm-tete-noms');
  const bDescente = panneau.querySelector('[data-descente]');
  const bAgrandir = panneau.querySelector('[data-agrandir]');
  const bDepart = panneau.querySelector('[data-depart]');
  const bSequence = panneau.querySelector('[data-sequence]');
  const bEntiere = panneau.querySelector('[data-entiere]');
  const bVerre = panneau.querySelector('[data-verre]');
  const bCouronne = panneau.querySelector('[data-couronne]'), bCadrages = panneau.querySelector('[data-cadrages]'), bArrets = panneau.querySelector('[data-arrets]'), bLever = panneau.querySelector('[data-lever]'), bCarotte = panneau.querySelector('[data-carotte]');
  const barreSeq = panneau.querySelector('.sm-seq');
  const bLecture = barreSeq.querySelector('[data-seq="lecture"]'), bPas = barreSeq.querySelector('[data-seq="pas"]'), bRevoir = barreSeq.querySelector('[data-seq="revoir"]'), bSuivant = barreSeq.querySelector('[data-seq="suiv"]');
  const seqNum = barreSeq.querySelector('.sm-seq-info b'), seqTitre = barreSeq.querySelector('.sm-seq-info span');
  const seqRef = barreSeq.querySelector('.sm-seq-info small'), seqAvance = barreSeq.querySelector('.sm-seq-barre i');
  const calqueBouge = panneau.querySelector('.sm-coupe-bouge');
  const cote = panneau.querySelector('.sm-coupe-cote'); // cote orange de l'écart du tube intérieur (deux traits et un mot)
  const calqueProf = panneau.querySelector('.sm-coupe-prof'), marques = creerMarques(calqueProf);
  // noms des pièces (coupe-noms.js) : un calque par vue, une seule façon de les écrire et de les poser
  const nomsCoupe = creerNoms(calqueBouge), nomsPieces = creerNoms(noms), nomsDeTete = creerNoms(nomsTete), goutte = creerGoutte(vue);
  // fondu enchaîné entre la coupe et la vue « Tête » : calque où l'on copie l'image d'avant, posé sur le rendu
  const voile = document.createElement('canvas');
  voile.className = 'sm-coupe-voile';
  voile.hidden = true;
  voile.setAttribute('aria-hidden', 'true');
  toileRendu.after(voile);
  const marqueRalenti = panneau.querySelector('.sm-coupe-ralenti');
  const aideGeste = panneau.querySelector('.sm-coupe-geste');
  const tactile = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  const GESTES = tactile ? 'Un doigt : tourner · Deux doigts : zoom' : 'Glisser : tourner · Molette : zoom · Clic droit : déplacer · ? : aide';
  const GESTES_TETE = tactile ? 'Deux touchers sur une pièce : l\'ouvrir · Un doigt : tourner' : 'Double-clic sur une pièce : l\'ouvrir · Glisser : tourner · Molette : zoom';
  aideGeste.textContent = ponctuer(GESTES);

  // ---------------------------------------------------------------- scène
  let renderer = null;
  // Finesse du rendu (pixels du rendu par pixel CSS), coupe du trou et vue « Tête » : celle de la qualité choisie
  // (scene.js appareil() : 1,25 en basse, 1,5 en moyenne, 1,75 en haute), pas plus que l'écran. À 2 (téléphone), les
  // traits des arêtes du catalogue (1 pixel du rendu) devenaient deux fois plus minces à l'écran et les hachures des coupes
  // deux fois plus serrées : sur le petit écran, elles se fondaient en gris clair et les pièces paraissaient pâles,
  // délavées. Ordinateur (écran à 1 pixel par pixel CSS) : rien ne change. Et 2,5 fois moins de pixels à calculer en basse.
  // Le trait orange, les traits de contour et les hachures se règlent en pixels CSS (PX_CSS, LARGEUR_TRAIT).
  const PR_COUPE = Math.min(typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, qualite?.dpr || 2);
  // fluidité (coupe-fluide.js) : plus rien n'est redessiné en pause ; coupe agrandie trop lente : un cran de finesse de moins
  const repos = creerRepos((on) => panneau.classList.toggle('au-repos', on)); // (au-repos : la boucle ralentit aussi, scene.js)
  const finesse = creerFinesse({ depart: PR_COUPE, auto: true, poser(pr) { renderer.setPixelRatio(pr); toileVide = true; repos.reveiller(); },
    dernier() { const o = soleil.shadow; if (!o.map) return; o.mapSize.multiplyScalar(0.5); o.map.dispose(); o.map = null; o.needsUpdate = true; repos.reveiller(); } }); // (quatre fois moins de points à calculer ; aucun programme refait)
  const nettete = creerNettete({ ecran: typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, leger: qualite?.niveau === 'basse' }); // image nette à l'arrêt
  let trouPause = null; // Séquence en pause : trou de la foreuse (profondeur, tiges) gardé tel quel
  /** Dessine S ; ses places viennent de placer (coupe-places.js) : seulement ce qui a bougé. */
  const rendreScene = (S) => { placerVus(S); S.matrixWorldAutoUpdate = false; renderer.render(S, camera); S.matrixWorldAutoUpdate = true; };
  let toileVide = false; // toile effacée par un changement de taille, pas encore redessinée : pas de fondu depuis elle
  let arreterContexte = null;
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(24, 2.3, 0.1, 40);
  // lumière : ciel doux, soleil en haut à gauche devant (il fait les ombres des tubes et de la carotte dans le trou),
  // contre-jour bleuté ; reflets de l'acier : pièce éclairée (RoomEnvironment), posée à l'ouverture
  scene.add(new THREE.HemisphereLight(0xe8e6e2, 0x3a3430, 0.7)); // lumière neutre (pas de ciel bleu sous terre)
  const DIR_SOLEIL = new THREE.Vector3(-2, 5, 3.5).normalize(); // assez haut : la carotte et les tubes ombrent l'intérieur des tubes
  const soleil = new THREE.DirectionalLight(0xffffff, 2.6);
  soleil.position.copy(DIR_SOLEIL).multiplyScalar(6);
  scene.add(soleil, soleil.target);
  const contre = new THREE.DirectionalLight(0xf2efe9, 0.8); // contre-jour blanc neutre (il était bleuté)
  contre.position.set(2, -1, -4);
  scene.add(contre);
  // lampe de la vue « Couronne » (posée dès le départ, éteinte ailleurs : le nombre de lumières ne change jamais) : la
  // face de coupe regarde le fond du trou, le soleil ne l'éclaire pas
  const lampeFace = new THREE.DirectionalLight(0xf2f6ff, 0);
  lampeFace.position.set(5, 2.2, 3);
  scene.add(lampeFace);
  // ombres (pas en qualité basse) : la carte suit ce que la caméra regarde (suivreOmbre) ; carte allongée (2 n × n/2, au
  // plus 2048 de long : pas plus de texels qu'une carte n × n) : couchée le long du trou, fine en travers (là où passent
  // les bords des ombres des tubes, qui suivent l'axe) ; avant, une carte carrée couvrait surtout le roc et, de loin, les
  // ombres s'y perdaient
  const ombres = qualite ? !!qualite.ombres : true;
  if (ombres) {
    soleil.castShadow = true;
    const n = Math.min(2048, qualite?.carte || 2048);
    soleil.shadow.mapSize.set(Math.min(2 * n, 2048), n / 2);
    soleil.shadow.bias = -0.0004;
    soleil.shadow.normalBias = 0.004;
    soleil.shadow.camera.near = 0.5;
    soleil.shadow.camera.far = 14;
    creerOmbre(scene, soleil); // (carte refaite seulement au besoin)
  }

  const tout = new THREE.Group();
  tout.rotation.z = -0.16; // trou descendant, comme la foreuse basculée
  scene.add(tout);
  tout.updateMatrixWorld(true);
  // relief du creux des tubes (relief-coupe.js) : occlusion du ciel dans toutes les qualités ; ombre du soleil calculée
  // dans les matières quand il n'y a pas de carte d'ombre (qualité basse). Une liste de pièces logées par creux.
  const relief = creerRelief({ soleilCalcule: !ombres });
  relief.poser(tout, DIR_SOLEIL);
  const AXE_TROU = new THREE.Vector3(1, 0, 0).transformDirection(tout.matrixWorld); // axe du trou (monde)
  const creuxParoi = relief.creux(), creuxExt = relief.creux(); // paroi du trou ; tube extérieur et tiges
  // [accroche A1] contexte commun des modules de la coupe (coupe-*.js) et modules : roc, fond du trou, carotte, couronne,
  // prise ; la cassure se crée plus bas (accroche A4), avec le tube plein. ctx.renderer et ctx.environnement sont posés à
  // la première ouverture.
  const TOUR_C = 2 * Math.PI * R.carotte; // tour de la carotte (m)
  const tuilesParTour = Math.max(1, Math.round(TOUR_C / TUILE)); // tuiles de granite par tour de carotte (entier : sans couture)
  const ctx = {
    serie, S, R, TOUR_C, AGRANDI, K_TROU, L_TUBE, L_TUBE_M, qualite, basse: qualite?.niveau === 'basse', ombres, tout, relief,
    creuxParoi, creuxExt, toile, alea, roche: null, carotteM: null, tuilesParTour, pasCarotte: TOUR_C / tuilesParTour,
    renderer: null, environnement: null,
  };
  const roche = ctx.roche = creerRoc(ctx);
  const fondTrou = creerFond(ctx);
  const carotteM = ctx.carotteM = creerCarotte(ctx);
  const couronneM = creerCouronne(ctx);
  const reperesBit = creerReperes({ ...ctx, tuile: TUILE }); // vue « Couronne » : bout de la carotte, saignée (kerf), roc de face
  tout.add(reperesBit.groupe);
  const prise = creerPrise(ctx), cerne = creerCerne({ etendueTrou: (o) => etendueTrou(o), ALLONGE, AGRANDI }); // (cerne : l'arrache-carotte cerné d'orange à la casse)
  // état de la coupe à cette image, lu par les modules (rempli par maj, accroches A11 et A12) ; levee : montée du bas de
  // la carotte au-dessus de sa place sur la souche (m ; 0 : attachée ; 1 : le tube n'est pas là)
  const etat = {
    dt: 0, dtReel: 0, k: null, passe: 0, fore: false, rpm: 0, debit: 0, prof: 0, decal: 0, recul: 0, casse: 0, levee: 0,
    e: 0, eclatee: false, xCarottier: 0, xTI: 0, tiVisible: true, lgCarotte: 0, xBasCarotte: 0, pres: false, gros: 0,
  };

  // Repère : axe du trou le long de X, fond du trou (face de la couronne) en x = 0, collet vers −X.
  const X_FIN = -(L_TUBE + (L_TETE_VUE[serie] || L_TETE) * ALLONGE + 0.4); // juste au-dessus de la lance
  const X_OV0 = X_FIN - 14; // où l'overshot attend dans les tiges avant sa descente (hors du cadre)
  const COURSE_TUBE = -X_FIN + 14; // remontée du tube plein (et départ du tube vide) : hors du cadre, dans les tiges
  // trou montré (coupe-trajet.js) : le collet est à trou.collet ; dans un trou profond, des tiges sont sautées au milieu
  const trou = creerTrou({ ech: ALLONGE, rod: ROD_10 });
  // granite (couleur et relief) : dessiné à la première ouverture (dessinerRoc), pas au chargement de la simulation
  const texRoc = roche.tex, matRoc = roche.matRoc, matParoi = fondTrou.matParoi, matGalerie = roche.matGalerie;
  let airGalerie = null; // fond de la galerie, au-delà du collet
  function dessinerRoc() {
    if (texRoc.carte) return;
    // [accroche A2] le granite, puis les textures de chaque module
    roche.dessiner();
    for (const m of [fondTrou, carotteM, cassure, couronneM, reperesBit]) m.dessiner(texRoc);
  }
  const roc = new THREE.Group();
  // Le roc s'arrête au collet (front de la galerie) : plan de coupe à x = −profondeur, refait à chaque image.
  const planCollet = new THREE.Plane(new THREE.Vector3(1, 0, 0), 0);
  matRoc.clippingPlanes = [planCollet];
  matParoi.clippingPlanes = [planCollet];
  const blocs = []; // [mesh, x de départ] : ils suivent la caméra pendant la descente
  const matFront = new THREE.MeshStandardMaterial({ color: 0x757b82, roughness: 1, transparent: true }); // (gris du roc : le brun se lisait comme une planche)
  const front = new THREE.Group(); // face du front de la galerie, au collet
  {
    // blocs hauts : ils remplissent aussi la fenêtre agrandie d'un téléphone en hauteur ; longs : le roc remplit le
    // cadre de chaque côté (avant, on voyait le fond gris au-delà de la couronne et du bout des tiges)
    // (longs et hauts : tout le carottier, 30 unités, tient dans le cadre ; ils suivent la caméra, voir decal dans maj)
    const P = 0.55, H = 26, XG = X_FIN - 50, XD = 45, L = XD - XG, xm = (XG + XD) / 2;
    // blocs au-dessus et au-dessous du trou, coupés au plan z = 0 ; bout du trou (roc pas encore foré) à droite
    const haut = new THREE.Mesh(uvMetres(new THREE.BoxGeometry(L, H, P), xm, R.trou + H / 2), matRoc);
    haut.position.set(xm, R.trou + H / 2, -P / 2);
    const bas = new THREE.Mesh(uvMetres(new THREE.BoxGeometry(L, H, P), xm, -R.trou - H / 2), matRoc);
    bas.position.set(xm, -R.trou - H / 2, -P / 2);
    const fond = new THREE.Mesh(uvMetres(new THREE.BoxGeometry(XD, 2 * R.trou, P), XD / 2, 0), matRoc);
    fond.position.set(XD / 2, 0, -P / 2);
    const paroi = demiTube(R.trou, XG, 0, matParoi, 40);
    uvParoi(paroi.geometry, R.trou);
    // ombres : les blocs en font (le haut du trou ombre la paroi), seule la paroi en reçoit
    for (const b of [haut, bas, fond]) b.castShadow = ombres;
    paroi.receiveShadow = ombres;
    roc.add(haut, bas, fond, paroi);
    for (const b of [haut, bas, paroi]) blocs.push([b, b.position.x]);
    const f1 = new THREE.Mesh(new THREE.BoxGeometry(0.03, H, P), matFront);
    f1.position.set(0.015, R.trou + H / 2, -P / 2 + 0.004);
    const f2 = f1.clone(); f2.position.y = -R.trou - H / 2;
    // au-delà du collet : le fond de la galerie (roc sombre, plus sombre loin du trou), pas le vide gris ; derrière
    // les tiges qui sortent du trou
    const LG = 45, HG = 2 * (H + R.trou), geoGal = uvMetres(new THREE.PlaneGeometry(LG, HG, 30, 1), -LG / 2, 0);
    const pg = geoGal.attributes.position, teinte = new Float32Array(pg.count * 3);
    for (let i = 0; i < pg.count; i++) teinte.fill(0.32 + 0.68 * Math.pow(Math.max(0, 1 - (-(pg.getX(i) - LG / 2) / 12)), 1.6), i * 3, i * 3 + 3);
    geoGal.setAttribute('color', new THREE.BufferAttribute(teinte, 3));
    const fondGalerie = new THREE.Mesh(geoGal, matGalerie); // (caché en transparence : l'air avait la texture du roc, et le roc n'en avait plus)
    fondGalerie.position.set(-LG / 2 - 0.01, 0, -1.6);
    front.add(f1, f2, fondGalerie);
    airGalerie = fondGalerie;
  }
  roc.userData.demi = front.userData.demi = true;
  tout.add(roc, front);

  // Carottier fixe dans le trou (tube extérieur, couronne, bague d'appui) : tourne avec les tiges.
  // une teinte d'acier par ensemble : tiges plus sombres, tube extérieur gris, tube intérieur clair ; faces coupées
  // plus claires et hachurées de près (faceCoupee)
  const texExt = acier('#8f9396', 'rgba(40,40,40,.35)', 12);
  texExt.repeat.set(1, 1);
  const matExt = relief.preparer(faceCoupee(new THREE.MeshStandardMaterial({ map: texExt, color: 0xa8a8a8, metalness: 0.6, roughness: 0.48, side: THREE.DoubleSide, transparent: true }), 0xaeb1b3, 1), creuxExt);
  const texTige = acier('#6a7076', 'rgba(18,20,24,.4)', 13);
  const matTige = relief.preparer(faceCoupee(new THREE.MeshStandardMaterial({ map: texTige, color: 0xb0b0b0, metalness: 0.62, roughness: 0.5, side: THREE.DoubleSide, transparent: true }), 0x9da2a6, -1), creuxExt);
  const texInt = acier('#b2b5b7', 'rgba(40,40,40,.35)', 14);
  const matInt = new THREE.MeshStandardMaterial({ map: texInt, color: 0xc4c4c4, metalness: 0.55, roughness: 0.45, side: THREE.DoubleSide, transparent: true });
  const COUPE_INT = 0xc9cbcd, COUPE_JAUNE = 0xeee3c8, COUPE_SOMBRE = 0x8a8e92;
  const matCouronne = faceCoupee(new THREE.MeshStandardMaterial({ map: toile(128, 32, (x, l, h) => {
    x.fillStyle = '#2d2b2a'; x.fillRect(0, 0, l, h);
    const hasard = alea(3);
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(230,230,240,${0.3 + hasard() * 0.6})`; x.fillRect(hasard() * l, hasard() * h, 1, 1); }
    x.fillStyle = '#121110'; for (let k = 0; k < 8; k++) x.fillRect(k * 16, 0, 4, h * 0.45); // passages d'eau
  }), metalness: 0.4, roughness: 0.6, side: THREE.DoubleSide, transparent: true }), 0x7a7470, -1);
  // bague d'appui : acier usiné, comme au catalogue (landingRing 'steel') ; elle était jaune (couleur de présentation)
  // aujourd'hui claire partout, comme dans la vue « Tête » : la même pièce, que le tube plein quitte et que le tube vide retrouve (étapes 7, 14 et 17)
  const matJaune = faceCoupee(new THREE.MeshStandardMaterial({ color: 0xe6dabd, metalness: 0.08, roughness: 0.5, side: THREE.DoubleSide, transparent: true }), COUPE_JAUNE, 1);

  const carottier = new THREE.Group(); // tube extérieur, couronne, alésoir, bague d'appui
  // haut du carottier (premier joint de tige) ; pièces du catalogue chargées : haut du raccord de verrouillage (monterHaut)
  let L_EXT = L_TUBE + L_TETE * ALLONGE + 0.15;
  const ext = demiAnneau(R.extI, R.extD, -L_EXT, -0.11 * ALLONGE, matExt);
  // tiges de forage vissées au tube extérieur (vers le collet)
  const tiges = demiAnneau(R.extI * 1.02, R.extD, X_FIN - 1.5, -L_EXT, matTige);
  // couronne et alésoir simples (avant le chargement du catalogue) : allongés comme ceux du catalogue (ALLONGE)
  const alesoir = demiAnneau(R.extI, R.trou * 0.99, -0.11 * ALLONGE, -0.05 * ALLONGE, matCouronne);
  const couronne = demiAnneau(R.carotte * 1.0, R.trou * 0.985, -0.05 * ALLONGE, 0, matCouronne);
  const bague = demiAnneau(R.intD * 0.92, R.extI, -L_TUBE + 0.02 - 0.115 * ALLONGE, -L_TUBE + 0.02 - 0.06 * ALLONGE, matJaune); // bague d'appui (sous l'épaulement de la tête simple)
  carottier.add(ext, tiges, alesoir, couronne, bague);
  tout.add(carottier);
  // Descente : train de tiges du carottier jusqu'au collet (longueur 1, étiré), joints des tiges de 10 pi.
  const train = demiAnneau(R.extI * 1.02, R.extD, -1, 0, matTige);
  train.visible = false;
  carottier.add(train);
  const matJoint = faceCoupee(new THREE.MeshStandardMaterial({ color: 0x34373a, metalness: 0.6, roughness: 0.5, transparent: true }), 0x767a7e, 1);
  const joints = Array.from({ length: 24 }, () => { const j = demiAnneau(R.extD * 0.99, R.extD * 1.06, -0.02, 0.02, matJoint); j.visible = false; carottier.add(j); return j; });

  // Tube intérieur et sa tête (ne tourne pas), arrache-carotte, carotte dedans.
  function tubeInterieur() {
    const g = new THREE.Group();
    // matières propres à chaque tube (le tube plein et le tube vide s'allument chacun quand il bouge)
    // boîtier d'arrache-carotte (core lifter case) : acier sombre, comme au catalogue (lifterCase 'darkSteel')
    const creux = relief.creux(); // creux du tube intérieur (la carotte y est logée)
    const mInt = relief.preparer(faceCoupee(matInt.clone(), COUPE_INT, -1), creux), mJaune = faceCoupee(matJaune.clone(), COUPE_SOMBRE, 1);
    mJaune.color.set(0x4f545a);
    const tube = demiAnneau(R.intI, R.intD, -L_TUBE + 0.02, -0.07 * ALLONGE, mInt);
    tube.userData.piece = 'interieur';
    const arrache = demiAnneau(R.carotte * 0.98, R.intD, -0.07 * ALLONGE, -0.02 * ALLONGE, mJaune); // (allongé, ALLONGE)
    arrache.userData.piece = 'arrache';
    // tête : corps des roulements, épaulement d'appui, corps des verrous (2 chiens), lance au bout
    const matTete = new THREE.MeshStandardMaterial({ color: 0x9da3a8, metalness: 0.75, roughness: 0.35, transparent: true });
    const tete = new THREE.Group();
    tete.userData.piece = 'tete';
    const cyl = (rr, x0, x1, m = matTete) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(rr, rr, x1 - x0, 24).rotateZ(-Math.PI / 2), m); c.position.x = (x0 + x1) / 2; return c; };
    const x0 = -L_TUBE + 0.02;
    tete.add(cyl(R.intD * 0.95, x0 - 0.12, x0)); // roulements
    tete.add(cyl(R.intD * 1.04, x0 - 0.16, x0 - 0.12, mJaune)); // épaulement d'appui
    tete.add(cyl(R.intD * 0.7, x0 - 0.34, x0 - 0.16)); // corps des verrous
    const chien = new THREE.Mesh(new THREE.BoxGeometry(0.07, R.extI - R.intD * 0.7, 0.03), matTete);
    const chiens = [chien, chien.clone()];
    chiens[0].position.set(x0 - 0.25, R.intD * 0.7 + (R.extI - R.intD * 0.7) / 2, 0);
    chiens[1].position.set(x0 - 0.25, -(R.intD * 0.7 + (R.extI - R.intD * 0.7) / 2), 0);
    tete.add(...chiens);
    const lance = new THREE.Mesh(new THREE.ConeGeometry(R.intD * 0.45, 0.08, 20).rotateZ(Math.PI / 2), matTete);
    lance.position.x = x0 - 0.38;
    tete.add(cyl(R.intD * 0.22, x0 - 0.42, x0 - 0.34), lance);
    // formes simples allongées comme la tête du catalogue (ALLONGE), autour du haut du tube intérieur (x0)
    tete.scale.x = ALLONGE;
    tete.position.x = x0 * (1 - ALLONGE);
    // (granite posé par dessinerRoc, à la première ouverture)
    const carotte = carotteM.creer(); // [accroche A3]
    carotte.userData.piece = 'carotte';
    carotte.scale.x = 0.0001;
    g.add(tube, arrache, tete, carotte);
    // tete : formes simples, remplacées par la tête du catalogue une fois chargée (cat : ses mouvements, matsTete : ses
    // matières, allumées avec celle des formes simples)
    return { g, carotte, chiens, matTete, mInt, mJaune, mats: [mInt, mJaune, matTete, carotte.material], tete, matsTete: [matTete], cat: null, tube, arrache, creux };
  }
  const TI = tubeInterieur(); // tube en place (forage)
  tout.add(TI.g);
  // Cassure de la carotte (core break, coupe-cassure.js) et souche restée dans le roc ; fond du trou autour (saignée de
  // la couronne, coupe-fond.js). Groupe souche : caché en vue « Pièces ».
  // [accroche A4]
  const souche = new THREE.Group();
  const cassure = creerCassure(ctx);
  TI.g.add(cassure.carotte);
  souche.add(cassure.souche, fondTrou.groupe);
  souche.userData.demi = true;
  tout.add(souche);
  // Vue éclatée : chaque pièce coupée reçoit sa moitié avant (copie en miroir), montrée seulement en vue éclatée.
  const avant = [];
  for (const o of [ext, tiges, alesoir, couronne, bague, ...TI.g.children.filter((c) => c.isMesh && c.geometry.type === 'ExtrudeGeometry')]) {
    const c = o.clone();
    c.scale.z = -1;
    c.visible = false;
    o.parent.add(c);
    avant.push([o, c]);
  }
  const TV = tubeInterieur(); // tube vide qui descend après la remontée
  TV.g.visible = false;
  tout.add(TV.g);

  // Overshot : corps, crochets (pinces) qui saisissent la lance, câble jusqu'au bord gauche.
  const overshot = new THREE.Group();
  const ovSimple = []; // formes simples : remplacées par l'overshot du catalogue une fois chargé (chargerPieces)
  const cable = creerCable(), cableOv = cable.objet; // wireline (câble), accroché à l'œil de l'overshot (coupe-cable.js)
  let ovCat = null;
  const plansOv = []; // plans qui rognent l'overshot du catalogue à l'alésage ({ local : repère de l'overshot, monde })
  let ovHaut = 0.42 * ALLONGE, ovBouche = 0.02 * ALLONGE; // étendue de l'overshot (m) vers le collet et vers la couronne depuis le bout de la lance tenue
  {
    const m = new THREE.MeshStandardMaterial({ color: 0xc69a3a, metalness: 0.65, roughness: 0.4, transparent: true });
    const corps = new THREE.Mesh(new THREE.CylinderGeometry(R.intD * 0.62, R.intD * 0.62, 0.36, 20).rotateZ(-Math.PI / 2), m);
    corps.position.x = -0.24;
    const pince = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.025), m);
    const p1 = pince.clone(); p1.position.set(-0.03, R.intD * 0.34, 0);
    const p2 = pince.clone(); p2.position.set(-0.03, -R.intD * 0.34, 0);
    for (const o of [corps, p1, p2]) { o.scale.x = ALLONGE; o.position.x *= ALLONGE; } // allongé comme l'overshot du catalogue
    cable.poser(ovHaut);
    overshot.add(corps, p1, p2, cableOv);
    overshot.userData.piece = 'overshot';
    ovSimple.push(corps, p1, p2);
  }
  const matsOvershot = [overshot.children[0].material]; // matières qui s'allument (pas le câble)
  overshot.visible = false;
  tout.add(overshot);
  // ombres : le carottier, les tubes, la carotte et l'overshot en font et en reçoivent (la carotte ombre le tube
  // intérieur, le tube intérieur ombre le tube extérieur)
  if (ombres) for (const o of [carottier, TI.g, TV.g, overshot, souche]) o.traverse((c) => { if (c.isMesh) c.castShadow = c.receiveShadow = true; });
  let X_LANCE = -L_TUBE + 0.02 - L_TETE * ALLONGE; // bout de la lance, tube en place (tête du catalogue chargée : sa longueur réelle)

  // Tête du tube intérieur (tube plein et tube vide) et overshot du catalogue : mêmes pièces que la vue « Tête »
  // (tete-carottier.js), chargées à la première ouverture de la coupe ; d'ici là, les formes simples. Agrandies en
  // entier (diamètres × AGRANDI, longueur × ALLONGE : vraies proportions), comme les raccords et la bague d'appui où la
  // tête se pose et se verrouille : toutes leurs cotes le long du trou, comptées depuis le haut du tube intérieur (bas
  // du bouchon), sont multipliées par ALLONGE. Le bas du carottier (couronne, alésoir, boîtier) aussi, ancré à la face
  // de la couronne (x = 0) : ses cotes comptées depuis le fond du trou sont multipliées par ALLONGE.
  // Coupées par planCoupe (moitié arrière). La bague d'appui prend la place et la longueur (× ALLONGE) de celle du
  // carottier du catalogue (l'épaulement de la tête s'y pose).
  const planCoupe = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);
  // Vue « Transparence » (coupe-verre.js) : les pièces du dedans ne sont pas coupées (planDedans, reculé à 100 m) ; celles
  // qui entourent gardent leur moitié arrière (planCoupe), leur moitié avant est en verre (planVerre).
  const planDedans = new THREE.Plane(new THREE.Vector3(0, 0, -1), 100), planVerre = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  // Vue « Couronne » (François, 2026-12-21 : « montre mieux la bit de forage ») : la couronne et l'alésoir sont entiers ;
  // leur plan de coupe (planBit) avance jusqu'à l'axe quand on les ouvre. Sans la carotte (« vue intérieure sans la
  // carotte ») : l'arrache-carotte et l'arrêtoir sont ouverts aussi (planPrise), on voit leur dedans.
  const planBit = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0), planVerreBit = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0);
  const planPrise = new THREE.Plane(new THREE.Vector3(0, 0, -1), 100), planBoitier = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0); // (boîtier : coupé, sauf dans la couronne entière)
  // Pièces simples (tubes, tiges, couronne, joints, carotte) : leur matière est « transparente » pour les fondus de la vue
  // « Pièces ». À opacité pleine, elles étaient quand même mélangées, dessinées de loin à près et en deux passes (dos, puis
  // face) : chaque tube calculé en entier, puis recouvert par le suivant. Une seule passe, toujours (même programme, prêt
  // d'avance) ; pleines, elles sont dessinées comme telles, du dedans vers le dehors (rang) : la carte graphique saute ce
  // qui est caché. Pas de needsUpdate : rien ne se recompile.
  const simples = []; // [matière]
  const RANG_AUTRE = 9;
  function releverSimples() {
    simples.length = 0;
    const rangs = new Map([...[matExt, matTige, matJoint, matCouronne, matJaune].map((m) => [m, 3]), ...[...TI.mats, ...TV.mats].map((m) => [m, 2]), ...[TI.carotte.material, TV.carotte.material, ...cassure.matsCarotte].map((m) => [m, 1])]);
    scene.traverse((o) => {
      for (const m of [].concat(o.material || [])) {
        if (!m.isMeshStandardMaterial || simples.includes(m)) continue;
        m.userData.rang = m.userData.catalogue ? 0 : rangs.get(m) ?? RANG_AUTRE; // (0 : pièces du catalogue, leur programme écrit la profondeur)
        if (!m.transparent || !m.depthWrite || m === matRoc || m === matParoi) continue;
        m.forceSinglePass = true;
        simples.push(m);
      }
    });
  }
  const trierPleines = (a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder
    || (a.material.userData.rang ?? RANG_AUTRE) - (b.material.userData.rang ?? RANG_AUTRE) || a.material.id - b.material.id || a.z - b.z || a.id - b.id;
  let couronneOn = false, bitOuverte = false, bitFace = false, sansCarotte = false, bitPleine = 0, bitVue = 0, kBit = 0, kFace = 0;
  const entree = creerEntree(), pivotBit = creerPivot(), sortiesBit = creerSorties(ctx), poudreBit = creerPoudre(ctx); // (coupe-bit.js, coupe-poudre.js)
  tout.add(sortiesBit.objet, poudreBit.objet);
  const verre = creerVerre();
  let transparence = true;
  /** Pièce du catalogue qui entoure les autres (sinon : pièce du dedans, entière en vue « Transparence »). */
  const entoure = (role, part, coque) => coque || role === 'couronne' || role === 'alesoir' || role === 'haut' || (role === 'fixe' && !(part > 0));
  // contour net de la section des pièces du bas du carottier (coupe-tranches.js : creerContours)
  // circuit de l'eau en volume : descente entre les tubes, sortie par les 8 passages de la couronne, remontée, débris
  const eauFond = creerEauFond({ R, ALLONGE, L_TUBE, basse: ctx.basse });
  carottier.add(eauFond.objet, eauFond.temoin);
  const contours = creerContours();
  let tContours = 0;
  scene.add(...contours.objets); // (repère du monde)
  /** Couleur du verre d'une pièce : la sienne, éclaircie (un acier noir donnerait un verre fumé qui cache le dedans). */
  const teinteVerre = (c) => c.clone().lerp(new THREE.Color(0xdfe7ee), 0.55);
  for (const o of [ext, tiges, train, alesoir, couronne, ...joints]) verre.ajouter(o, { miroir: true, rang: 2 }); // (pas la bague d'appui : pleine, on voit ce qui porte le tube)
  for (const T of [TI, TV]) for (const o of [T.tube, T.arrache]) verre.ajouter(o, { miroir: true, rang: 1 });
  let chargementPieces = null, travailPieces = null, piecesPretes = false, detruit = false, basCat = null;
  const partPieces = () => (dessinable ? 10 : 40); // (ms de travail à la fois : rien ne bouge encore dans la coupe, on va plus vite)
  function chargerPieces() {
    if (!chargementPieces) {
      chargementPieces = import('./tete-carottier.js').then(async (mod) => {
        if (detruit) return;
        travailPieces = etaler(mod.construirePieces({ serie, qualite: qualite?.niveau === 'basse' ? 0.55 : 0.79 }), { ms: partPieces, attente: 60 }); // (par petits morceaux : elle figeait l'image une seconde)
        const C = await travailPieces.promesse;
        await ouverture; // (leurs matières ont besoin de la carte graphique ; leurs formes se font pendant qu'elle se prépare)
        if (tetePremiere) { await chargementTete?.catch(() => {}); await montree; } // (la tête, puis sa première image)
        if (detruit || !C) return;
        // une pièce : agrandie (diamètres), matières propres (sens des hachures alterné d'une pièce à l'autre), coupée ;
        // creux : relief du creux (relief-coupe.js) des pièces creuses autour de l'axe du trou (raccords, couronne,
        // alésoir, boîtier d'arrache-carotte), comme les tubes simples qu'elles remplacent : occlusion du ciel, et ombre
        // du soleil calculée en qualité basse (sans carte d'ombre). Posé ici, avant la compilation d'essai (prechauffer) :
        // pas de recompilation en route.
        // role : rôle de la pièce dans la coupe ('tete', 'overshot', 'couronne', 'alesoir', 'fixe', 'haut') ;
        // kx : agrandissement le long du trou
        const enCoupe = (inst, mats, creux = null, role = null, kx = 1) => { // [accroche A5]
          const ech = new THREE.Group();
          ech.scale.set(kx, AGRANDI, AGRANDI);
          ech.userData.entier = true;
          ech.add(inst.groupe);
          const faites = new Map();
          const coupee = (o, sens, part = null, coque = false) => {
            const cle = `${o.material.uuid}:${sens}:${part}:${coque}`;
            if (!faites.has(cle)) {
              const mc = matCatalogue(o.material, role === 'couronne' || role === 'alesoir' ? planBit : role === 'fixe' && !(part > 0) ? planBoitier : entoure(role, part, coque) ? planCoupe : role === 'fixe' ? planPrise : planDedans, sens, tout.rotation.z, role, part); // (part : teinte, sens et pas des hachures de la tranche)
              if (role === 'overshot' && o.material.color?.getHex() === 0xcfd2d5) Object.assign(mc, { metalness: 0.45, roughness: 0.48, clearcoat: 0 }).color.setHex(0xb2b6ba); // cliquets : acier usiné comme dans la vue « Tête » (acierClair, tete-matieres.js), pas la peinture gris clair du catalogue
              couronneM.detail(mc, role, o.material, part); // [accroche A5] (avant le relief et le trait orange)
              if (creux && mc.isMeshStandardMaterial) relief.preparer(mc, creux);
              const m = lisereBouge(mc, 0, { trait: true, aretes: role === 'fixe' && part === 1 }); // trait orange quand elle bouge (arrache-carotte : ses arêtes aussi)
              m.userData.dedans = !entoure(role, part, coque); // (pièce de l'intérieur : quand tout l'ensemble bouge, sa coque le dit pour elle)
              // reflets du studio du catalogue (dôme sombre) : l'oxyde noir reste noir, comme dans le catalogue
              if (renderer) { m.envMap = studioCatalogue(renderer); m.envMapIntensity = INTENSITE_STUDIO; }
              faites.set(cle, m); mats.push(m);
            }
            o.material = faites.get(cle);
            o.receiveShadow = ombres;
            o.castShadow = ombres && !((role === 'tete' || role === 'overshot') && menue(o));
          };
          inst.parts.forEach((p, i) => p.traverse((o) => { if (o.isMesh) coupee(o, i % 2 ? 1 : -1, i, !!inst.coques?.has(p)); }));
          ech.traverse((o) => { if (o.isMesh && !mats.includes(o.material)) coupee(o, 1); });
          return ech;
        };
        const tetes = C.tetes.map((inst) => {
          const ech = enCoupe(inst, [], null, 'tete', ALLONGE);
          ech.position.x = -L_TUBE + 0.02; // bas du bouchon sur le haut du tube intérieur
          ech.userData.piece = 'tete';
          inst.poser();
          return ech;
        });
        const echOv = enCoupe(C.overshot, [], null, 'overshot', ALLONGE);
        // overshot rogné à l'alésage du raccord de verrouillage (comme la vue « Tête ») : ses cliquets (lifting dogs) et la
        // douille de dégagement sont dessinés plus larges dans le catalogue et traversaient la paroi des raccords et des tiges
        // (plans posés avant la compilation des matières)
        const rRogne = (C.haut?.cotes.rLc ?? (S.extI / 2000) * 0.98) - 0.0003;
        for (const sy of [1, -1]) plansOv.push({ local: new THREE.Plane(new THREE.Vector3(0, -sy, 0), rRogne), monde: new THREE.Plane() });
        echOv.traverse((o) => { if (o.isMesh && o.material.userData.catalogue) o.material.clippingPlanes = [o.material.clippingPlanes[0], ...plansOv.map((q) => q.monde)]; });
        echOv.userData.piece = 'overshot';
        C.overshot.poser(1);
        // bas du carottier du catalogue : couronne, alésoir (et stabilisateur), boîtier d'arrache-carotte avec
        // l'arrache-carotte et l'arrêtoir (un par tube intérieur)
        const B = C.bas;
        couronneM.cotes(affinerBas(B, { basse: ctx.basse })); // couronne, alésoir, arrache-carotte : formes affinées (couronne-detail.js)
        const basEch = B && { couronne: enCoupe(B.couronne, [], creuxExt, 'couronne', ALLONGE), alesoir: enCoupe(B.alesoir, [], creuxExt, 'alesoir', ALLONGE), fixes: B.fixes.map((inst, i) => enCoupe(inst, [], [TI, TV][i].creux, 'fixe', ALLONGE)) };
        // haut du carottier : raccord d'adaptation et raccord de verrouillage, où les verrous de la tête s'ouvrent
        const H = C.haut;
        const hautEch = H && enCoupe(H, [], creuxExt, 'haut', ALLONGE);
        if (detruit) return;
        // leurs programmes d'abord, sans arrêter l'image : la coupe continue avec les formes simples (comme pour la vue « Tête »)
        await preparerArrivees(renderer, scene, camera, [[TI.g, tetes[0]], [TV.g, tetes[1]], [overshot, echOv], [carottier, hautEch], [couronne, basEch?.couronne], [alesoir, basEch?.alesoir], [TI.arrache, basEch?.fixes[0]], [TV.arrache, basEch?.fixes[1]]], () => habillerAides(B), () => detruit);
        if (detruit) return;
        // leurs formes, envoyées à la carte graphique par petits paquets (17 Mo partaient d'un coup)
        travailPieces = etaler((function* () { for (const g of [...tetes, echOv, hautEch, ...(basEch ? [basEch.couronne, basEch.alesoir, ...basEch.fixes] : [])]) if (g) yield* envoyerFormes(renderer, g, camera); })(), { ms: partPieces, attente: 60 });
        await travailPieces.promesse;
        if (detruit) return;
        [TI, TV].forEach((T, i) => {
          const mats = [];
          tetes[i].traverse((o) => { if (o.isMesh && !mats.includes(o.material)) mats.push(o.material); });
          T.tete.visible = false;
          T.g.add(tetes[i]);
          T.teteCat = tetes[i];
          T.mats.push(...mats);
          T.matsTete.push(...mats);
          T.cat = C.tetes[i];
        });
        for (const o of ovSimple) o.visible = false;
        echOv.traverse((o) => { if (o.isMesh && !matsOvershot.includes(o.material)) matsOvershot.push(o.material); });
        overshot.add(echOv);
        ovCat = C.overshot; ovHaut = ovCat.haut * ALLONGE; ovBouche = ovCat.bouche * ALLONGE;
        cable.poser(ovHaut, ovCat.cable, ALLONGE); // câble accroché à l'œil de l'overshot, dans ses deux manchons
        X_LANCE = -L_TUBE + 0.02 - C.tetes[0].longueur * ALLONGE;
        // bague d'appui : au fond de la boîte du tube extérieur (rayons du catalogue), sinon dans le tube simple
        const [rB0, rB1] = H ? H.cotes.rBague.map((v) => v * AGRANDI) : [R.intD * 0.92, R.extI];
        const gb = demiAnneau(rB0, rB1, -L_TUBE + 0.02 - C.bague.haut * ALLONGE, -L_TUBE + 0.02 - C.bague.bas * ALLONGE, matJaune).geometry;
        for (const [o, c] of avant) if (o === bague) c.geometry = gb;
        bague.geometry.dispose();
        bague.geometry = gb;
        if (hautEch) monterHaut(H, hautEch, B);
        if (basEch) monterBas(B, basEch);
        basCat = B || null; // (noms des pièces du bas)
        // contour de leur section (couronne, alésoir, boîtier d'arrache-carotte, arrache-carotte, arrêtoir) : après
        // monterBas (ses traits ne sont pas des matières des pièces), avant la compilation d'essai
        const rainures = new Set(); // stabilisateur : l'eau passe dans ses 16 rainures, sa coupe ne la barre pas
        B?.alesoir.parts[1]?.traverse((o) => rainures.add(o));
        if (basEch) for (const g of [basEch.couronne, basEch.alesoir, ...basEch.fixes]) g.traverse((o) => { if (o.isMesh && !o.userData.contour) contours.ajouter(o, rainures.has(o)); });
        // moitiés avant en verre, teintées de la vraie couleur de la pièce (après monterHaut et monterBas : ce ne sont pas des
        // matières des pièces), avant la compilation d'essai
        const vitrer = (g, rang, face, plan = planCoupe, devant = planVerre, vu = null) => { const l = []; g.traverse((o) => { if (o.isMesh && !o.userData.verre && o.material.clippingPlanes?.includes(plan)) l.push(o); }); for (const o of l) verre.ajouter(o, { vu, plan: [devant, ...o.material.clippingPlanes.slice(1)], teinte: face ? (o.material.name === 'charcoal' ? o.material.color : o.material.color.clone().lerp(new THREE.Color(0xdfe7ee), 0.8)) : teinteVerre(o.material.color), face: face && o.material.name !== 'charcoal' ? undefined : face, rang }); };
        for (const g of [...tetes, echOv]) { vitrer(g, 1); marquerPieces(g); }
        if (hautEch) vitrer(hautEch, 2);
        if (basEch) { 
          const ouverte = () => bitPleine < 0.999 && !eclatee; // (« Pièces » et chapitre 1 : jamais en verre, sa vraie matière)
          vitrer(basEch.couronne, 2, 0.17, planBit, planVerreBit, ouverte); vitrer(basEch.alesoir, 2, undefined, planBit, planVerreBit, ouverte);
          for (const g of basEch.fixes) { vitrer(g, 1, undefined, planBoitier); vitrer(g, 0, undefined, planPrise, planVerre, () => sansCarotte); }
        }
        fermeEau = 0;
        construireEau(C.tetes[0].chemin, B?.monte ?? null, B?.ecart); // l'eau suit le chemin de la vraie tête (et du vrai bas)
        C.tetes[1].poser({ alesage: true, pose: 0.7 });
        eauJusquaBille(C.tetes[1].chemin, C.tetes[1].longueur, C.tetes[1].xBille);
        cheminEau = C.tetes[0].chemin; monteEau = B?.monte ?? null; ecartEau = B?.ecart ?? 0.003;
        courseArrache = B?.prise?.course ?? 0;
        if (B) xEcart = -(0.012 + B.monte) * ALLONGE; // bas du boîtier d'arrache-carotte (comme construireEau, allongé)
        // programmes des pièces du catalogue (et de leurs plans de coupe) compilés avant de les montrer, toutes à la fois,
        // cachées comprises : pas d'à-coup à l'image suivante ni quand une pièce apparaît dans la séquence (prechauffe.js)
        habillerAides(B);
        releverSimples();
        if (renderer) prechauffer(renderer, scene, camera);
        vueLibre.monter(tout, coteVu.a, coteVu.haut, true); // (pièces ajoutées)
        piecesPretes = true;
        travailPieces = etaler(rangerTout(tout)); // (rayons des noms, coupe-rayon.js)
        if (!ctx.basse) chargerTete().catch((err) => console.error(err)); // (au repos, par petits morceaux : prête avant le clic « Séquence » ; téléphone : au clic seulement)
      }).catch((err) => console.error(err));
    }
    return chargementPieces;
  }

  // pièces du catalogue qui tournent avec les tiges (couronne, alésoir, raccords) ; haut du tube extérieur simple (bas de
  // sa boîte, où se loge la bague d'appui, quand les raccords du catalogue sont là)
  const tourneCat = [];
  // parois des tubes simples, pour l'eau qui dort (dormir) : [bas du tube, bas de son filet (repère du trou), rayon du filet]
  const PAROIS = { ext: [-0.11 * ALLONGE, -0.11 * ALLONGE, R.extD], int: [-0.07 * ALLONGE, -0.07 * ALLONGE, R.intD] };
  let xHautExt = -L_EXT, hautCat = false, xRaccords = 0; // (xRaccords : milieu des raccords, nom de la vue éclatée)
  const ombre = (o) => { o.castShadow = o.receiveShadow = ombres; return o; };
  const matsDe = (o) => { const ms = []; o.traverse((c) => { if (c.isMesh && !ms.includes(c.material)) ms.push(c.material); }); return ms; };
  // une forme simple remplacée : nouvelle géométrie (et celle de sa moitié avant, vue éclatée) ; bout (filet mâle,
  // boîte) ajouté aux deux
  const refaire = (o, geo, filet) => {
    const mi = avant.find(([a]) => a === o)?.[1];
    o.geometry.dispose();
    o.geometry = geo;
    o.add(ombre(filet));
    if (mi) { mi.geometry = geo; mi.add(filet.clone()); }
  };

  /** Haut du carottier du catalogue (piecesCoupe : haut) au-dessus de la bague d'appui (landing ring) : raccord
   *  d'adaptation (adapter coupling) et raccord de verrouillage (locking coupling), à la place du haut du tube extérieur
   *  simple et du bas des tiges ; ils tournent avec les tiges (tourneCat). Les verrous (latches) de la tête posée
   *  s'ouvrent dans le logement sous le raccord de verrouillage et butent contre son bout. Le tube extérieur simple
   *  s'arrête au bas de sa boîte (filet femelle : le filet mâle du raccord d'adaptation y entre, sur la bague d'appui) ;
   *  les tiges simples, au haut du raccord de verrouillage (leur filet mâle entre dans sa boîte). */
  function monterHaut(H, hautEch, B) {
    const xc = (c) => -L_TUBE + 0.02 - c * ALLONGE; // cote (réelle) au-dessus du bas du bouchon → repère du trou (allongée)
    const K = H.cotes;
    hautEch.position.x = xc(0);
    hautEch.userData.piece = 'raccords';
    carottier.add(hautEch);
    MATS_MOB.tiges.push(...matsDe(hautEch));
    tourneCat.push(H.groupe); H.groupe.userData.ombre = 'ronde'; // (coupe-ombre.js)
    L_EXT = -xc(K.lc1); // premier joint de tige : haut du raccord de verrouillage
    hautCat = true;
    xRaccords = xc((K.lr1 + K.lc1) / 2);
    xHautExt = xc(K.lr0);
    // tube extérieur simple jusqu'au fond de sa boîte ; boîte : alésage au rayon du filet du raccord d'adaptation
    refaire(ext, demiAnneau(R.extI, R.extD, xHautExt, (B ? -B.exterieur.plein : -0.11) * ALLONGE, matExt).geometry,
      demiAnneau(K.rFiletTube * AGRANDI, R.extD, xc(K.ot1), xHautExt, matExt));
    // tiges simples jusqu'au haut du raccord de verrouillage ; leur filet mâle dans sa boîte
    refaire(tiges, demiAnneau(R.extI * 1.02, R.extD, X_FIN - 1.5, -L_EXT, matTige).geometry,
      demiAnneau(R.extI * 1.02, K.rFiletTige * AGRANDI, -L_EXT, xc(K.tige), matTige));
  }

  /** Bas du carottier du catalogue (piecesCoupe : bas) à la place des formes simples : la couronne et l'alésoir
   *  tournent avec les tiges (tourneCat) ; le boîtier d'arrache-carotte va au bas de chaque tube intérieur. Le tube
   *  extérieur et le tube intérieur simples s'arrêtent où commencent ces pièces, leur filet mâle (pin) entre dedans. */
  function monterBas(B, basEch) {
    couronne.add(basEch.couronne);
    alesoir.add(basEch.alesoir);
    matCouronne.visible = false; // formes simples de la couronne et de l'alésoir (et leurs moitiés avant)
    MATS_MOB.tiges.push(...matsDe(basEch.couronne), ...matsDe(basEch.alesoir));
    tourneCat.push(B.couronne.groupe, B.alesoir.groupe); B.couronne.groupe.userData.ombre = 'tourne'; B.alesoir.groupe.userData.ombre = 'ronde';
    const E = B.exterieur, I = B.interieur, A = ALLONGE; // (cotes depuis la face de la couronne, allongées)
    PAROIS.ext = [-E.plein * A, -E.bas * A, E.rFilet * AGRANDI]; PAROIS.int = [-I.plein * A, -I.bas * A, I.rFilet * AGRANDI];
    refaire(ext, demiAnneau(R.extI, R.extD, xHautExt, -E.plein * A, matExt).geometry,
      demiAnneau(R.extI, E.rFilet * AGRANDI, -E.plein * A, -E.bas * A, matExt));
    [TI, TV].forEach((T, i) => {
      const f = basEch.fixes[i];
      T.arrache.add(f);
      T.mJaune.visible = false; // boîtier simple (et sa moitié avant)
      const ms = matsDe(f);
      T.mats.push(...ms);
      T.matsArrache = ms;
      refaire(T.tube, demiAnneau(R.intI, R.intD, -L_TUBE + 0.02, -I.plein * A, T.mInt).geometry,
        demiAnneau(R.intI, I.rFilet * AGRANDI, -I.plein * A, -I.bas * A, T.mInt));
    });
    prise.monter(B, basEch, [TI, TV]); // [accroche A6]
  }

  // Vue « Tête » : la tête du tube intérieur de près, en coupe, montrée à la place du trou. Ses pièces viennent du
  // catalogue (tete-carottier.js, chargé seulement quand on ouvre la vue) ; elle a sa propre scène (reflets des métaux).
  let TT = null, chargementTete = null, etTete = [], teteRatee = false;
  const groupeTete = new THREE.Group();
  groupeTete.rotation.z = -0.06; // à peine penchée : trou descendant
  const camTete = new THREE.Vector3(), viseTete = new THREE.Vector3();
  let largeurTete = NaN, tanH = 0.5, tanV = 0.2, tanR = 0.5;

  // Eau de forage (eau-forage.js) : une nappe translucide dans chaque passage et des traînées qui avancent dans le sens
  // de l'écoulement (tête claire, traîne qui s'efface), dans le plan de coupe, un peu devant les tranches des tubes. Le
  // vrai trajet (vidéo Fordia 0:35, carottier à câble) : l'eau descend dans les tiges, entre dans la tête par la lance et
  // les fenêtres des verrous, traverse le corps de la tête (plus pâle : elle passe dans l'acier ; la vue « Tête » montre
  // le détail), sort sous la bague d'appui entre le tube intérieur et le tube extérieur, descend jusqu'au boîtier
  // d'arrache-carotte, passe par l'écart du tube intérieur (inner tube gap) et les passages d'eau de la couronne
  // (waterways), puis remonte entre le tube extérieur (et les tiges) et la paroi du trou, chargée de poudre de roc (boue
  // de forage, sludge). Eau propre : gris neutre translucide, traînées blanches ; boue : gris roc. Elle va plus vite là
  // où la place est petite (entre les tubes) que dans les tiges. Tube vide pompé : l'eau remplit les tiges et pousse sa
  // tête (eauPiston). Rien au-dessus du collet. Pompe arrêtée : l'eau ralentit et s'arrête ; il reste l'eau qui dort (eauDort).
  const Z_EAU = 0.012; // m : devant le plan de coupe (devant les tranches des tubes)
  // vitesse entre les tubes, débit plein : 1,1 m/s à l'écran (valeur non validée, réglée à l'œil ; ailleurs, d'après la
  // place, adoucie : voir bandeEau)
  const V_EAU = 1.1, A_EAU = (R.extI + R.intD) * (R.extI - R.intD);
  const V_TIGES = V_EAU * Math.sqrt(1 - (R.intD / R.extI) ** 2); // (bandeEau : la place des tiges, comparée à celle entre les tubes)
  const VERS_FOREUSE = 26; // « Descendre » : elles continuent jusqu'à la foreuse, hors de l'image (elles étaient coupées net dans la galerie)
  const DEPASSE = 0.9; // les tiges dépassent du collet d'autant (xCollet, plus bas) : l'eau de la foreuse y est déjà
  const V_PISTON = 0.35; // m/s : l'eau qui avance vers la tête du tube vide pompé (valeur non validée, réglée à l'œil)
  const R_TIGE = R.extI; // alésage des tiges (dessin : R.extI × 1,02)
  const eau = new THREE.Mesh(new THREE.BufferGeometry(), matiereEau());
  const eauPiston = new THREE.Mesh(bandeEau([
    { a: [-1, 0], b: [-1, R_TIGE], v: V_PISTON, loin: true }, { a: [0, 0], b: [0, R_TIGE], v: V_PISTON },
  ], { z: Z_EAU, origine: 1 }).geometrie, matiereEau());
  // les bouts « loin » de l'eau sont posés à chaque image (collet, bout des tiges) : pas de sphère englobante (elle les
  // ferait disparaître hors du champ de la caméra) ; dessinées après les pièces
  // l'eau est dans le plan de coupe, devant tout ce qui est coupé : elle passe aussi par-dessus les pièces de la tête
  // qui ne sont pas coupées (ressorts, pièces internes), plus pâle là où elle est dans l'acier (la caméra ne passe jamais
  // derrière le plan de coupe)
  // Eau BLEUE avec ses flèches (chevrons), comme dans la vue « Tête » et la vidéo Fordia (demande de François,
  // 2026-12-20) : seulement dans les chapitres de la séquence qui expliquent l'eau (l'écart du tube intérieur vu au bas
  // du carottier ; l'eau qui pousse le tube vide). Partout ailleurs (mode direct, autres chapitres), l'eau garde ses
  // vraies couleurs (demande du 2026-12-17). Mêmes chemins (mêmes géométries), autre matière.
  const eauBleue = new THREE.Mesh(eau.geometry, matiereEau({ periode: 0.3, nappe: 0.62, fleches: true, front: 0 }));
  const eauPistonBleue = new THREE.Mesh(eauPiston.geometry, matiereEau({ periode: 0.3, nappe: 0, fleches: true, front: 0 })); // (flèches et traînées : l'eau elle-même est la nappe de eau-dort.js, derrière les pièces)
  // la même eau bleue, sur la section des pièces du bas du carottier (tampon de gabarit marqué par leurs contours,
  // coupe-tranches.js GABARIT_BAS) : passages d'eau de la couronne, bords de l'écart. Elle y passe en nappe très
  // légère et en flèches pâles : la pièce et son contour restent lisibles dessous (avant, la nappe à 0,62 voilait la
  // matrice de la couronne). Même programme (mêmes sources) ; ses réglages suivent ceux de eauBleue (uniformes
  // partagés), sauf la nappe et l'opacité (EAU_SUR : part gardée ; valeurs non validées, à l'œil).
  const EAU_SUR = { nappe: 0.25, opacite: 0.5 };
  const eauBleueSur = new THREE.Mesh(eau.geometry, eauBleue.material.clone());
  eauBleueSur.material.uniforms = { ...eauBleue.material.uniforms, uNappe: { value: EAU_SUR.nappe }, uOpacite: { value: 1 } };
  eauBleue.material.stencilWrite = eauBleueSur.material.stencilWrite = true; // (test seulement : rien n'est écrit)
  eauBleue.material.stencilRef = eauBleueSur.material.stencilRef = GABARIT_BAS;
  eauBleue.material.stencilFuncMask = eauBleueSur.material.stencilFuncMask = GABARIT_BAS;
  eauBleue.material.stencilWriteMask = eauBleueSur.material.stencilWriteMask = 0;
  eauBleue.material.stencilFunc = THREE.NotEqualStencilFunc;
  eauBleueSur.material.stencilFunc = THREE.EqualStencilFunc;
  for (const m of [eauBleue.material, eauBleueSur.material]) { m.stencilFail = m.stencilZFail = m.stencilZPass = THREE.KeepStencilOp; }
  for (const m of [eau, eauPiston, eauBleue, eauPistonBleue, eauBleueSur]) { m.frustumCulled = false; m.renderOrder = 5; m.visible = false; m.material.depthTest = false; m.userData.demi = true; carottier.add(m); }
  // eau qui remonte : chargée de boue de roc, gris-brun (coupe-eau.js), pour qu'on voie d'un coup d'œil la propre et la sale
  for (const m of [eau, eauBleue, eauBleueSur]) salir(m.material);
  const fluxEau = debitVu();
  // l'eau qui dort (eau-dort.js), du collet à la couronne, derrière les pièces ; et les petites flèches de l'eau qu'un tube dérange
  const eauDort = creerEauDort([[-3000, R.trou], [0, R.trou]], { recul: 0.004, doux: 0.05, alesage: R.extI * 1.02 }), filEau = creerPetitesFleches(), frontEau = creerFront();
  carottier.add(eauDort, filEau.objet);
  // elle ne voile pas l'acier : ni la section des pièces du bas (gabarit de leurs contours, comme l'eau bleue), ni la paroi des tubes (uMetal)
  Object.assign(eauDort.material, { stencilWrite: true, stencilRef: 0, stencilFuncMask: GABARIT_BAS, stencilWriteMask: 0, stencilFunc: THREE.EqualStencilFunc }); // (test seulement : rien n'est écrit)
  // chemin de l'eau du catalogue (gardé pour le refaire quand l'écart du tube intérieur se referme) ; xEcart : bas du
  // boîtier d'arrache-carotte, au-dessus de l'épaulement intérieur de la couronne (repère du trou)
  // (monteEau, ecartEau : m, en vraie grandeur ; xEcart : allongé, ALLONGE)
  let cheminEau = null, monteEau = null, ecartEau = 0.003, fermeEau = 0, xEcart = -0.03 * ALLONGE;
  let courseArrache = 0; // m (vraie grandeur) : course de l'arrache-carotte dans son boîtier (0 avant les pièces du catalogue)
  /** Distance de la caméra au cadrage i du bas du carottier (D_ECART). Vue étroite (téléphone debout) : la caméra de la
   *  séquence recule pour garder la même longueur de trou à l'écran ; au cadrage de côté, elle recule moins (sinon le
   *  bas du carottier devient trop petit pour qu'on reconnaisse les pièces). */
  const dEcart = (i) => (D_ECART[i] * K_TROU) / (i === 1 ? Math.sqrt(Math.max(1, Math.pow(Math.tan(0.52) / tanH, 0.8))) : 1);
  const pasEau = creerPas(), pasPiston = creerPas(); // pas des flèches de la nappe (eau-front.js)
  let sautEau = true; // saut (chapitre, étape) : l'eau prend d'un coup son débit
  /** Chemin de l'eau (repère du carottier) ; chemin : celui de la tête posée (piecesCoupe : x au-dessus du bas du bouchon,
   *  rayons réels, × AGRANDI ici), sinon celui des formes simples de la tête. monte, ecart : remontée du boîtier
   *  d'arrache-carotte et écart du tube intérieur sous lui (m en vraie grandeur, bas du carottier du catalogue,
   *  piecesCoupe ; × ALLONGE ici). */
  const W_TETE = 0.02;
  /** Section du passage de l'eau dans la tête (ligne i de son chemin : cheminTete, x allongé) ; x0 : bas du bouchon. */
  function passageTete([x, r0, r1, dans], i, x0) {
    let a = i ? r0 * AGRANDI : 0, b = i ? r1 * AGRANDI : R_TIGE;
    if (dans > 0 && b - a < W_TETE) { const m = Math.max((a + b) / 2, W_TETE / 2); a = m - W_TETE / 2; b = m + W_TETE / 2; }
    return { a: [x0 - x, a], b: [x0 - x, b], dans };
  }
  /** Tube vide pompé : l'eau qui le pousse remplit aussi le haut de sa tête, jusqu'à la bille (ball) qui la bouche.
   *  chemin : celui de l'eau dans la tête ; lance, bille : leur hauteur au-dessus du bas du bouchon (m, cotes réelles). */
  function eauJusquaBille(chemin, lance, bille) {
    const x0 = lance * ALLONGE + 0.005, S = [{ a: [-1, 0], b: [-1, R_TIGE], v: V_PISTON, loin: true }, { a: [0, 0], b: [0, R_TIGE], v: V_PISTON }]; // (origine : 5 mm au-dessus du bout de la lance)
    chemin.forEach((q, i) => { if (q[0] < lance + 0.004 && q[0] > bille + 0.012) S.push({ ...passageTete([q[0] * ALLONGE, ...q.slice(1)], i, x0), v: V_PISTON }); });
    S.push({ ...passageTete([(bille + 0.007) * ALLONGE, 0.002, 0.0115, 1], 1, x0), v: V_PISTON }); // contre la bille
    eauPiston.geometry.dispose();
    const B = bandeEau(S, { z: Z_EAU, origine: 1 });
    eauPiston.geometry = eauPistonBleue.geometry = B.geometrie;
    eauPistonBleue.material.uniforms.uSans.value.set(B.tau[1] - 0.9 / V_PISTON, B.tau[2]); // (pas de flèche là où l'eau s'ouvre autour de la lance : elle s'y cassait ; ni là où pousse la grosse flèche)
  }
  function construireEau(chemin, monte = null, ecart = 0.003) {
    const x0 = -L_TUBE + 0.02; // bas du bouchon : haut du tube intérieur
    const ch = chemin?.map((q) => [...q]) || [ // (copie : cotes allongées plus bas) ; formes simples : autour de la lance et du corps des verrous, dans le corps, sous l'épaulement
      [L_TETE + 0.25, 0, R_TIGE, 0], [L_TETE + 0.005, 0.002 * AGRANDI, R_TIGE * 0.98, 0], [0.3, R.intD * 0.72, R_TIGE * 0.98, 0],
      [0.22, R.intD * 0.15, R.intD * 0.45, 1], [0.14, R.intD * 0.15, R.intD * 0.45, 1], [0.1, R.intD * 0.96, R.extI, 0.5],
      [0, R.intD, R.extI, 0],
    ].map(([x, r0, r1, d]) => [x, r0 / AGRANDI, r1 / AGRANDI, d]);
    for (const q of ch) q[0] *= ALLONGE; // la tête est allongée dans la coupe (vraies proportions) : son chemin d'eau aussi
    const S = [];
    // tiges : de loin (collet) jusqu'au-dessus de la lance, tout l'alésage
    S.push({ a: [x0 - ch[0][0] - 1, 0], b: [x0 - ch[0][0] - 1, R_TIGE], loin: true });
    // tête : son chemin (le premier point, dans les tiges, prend tout l'alésage) ; passages de la tête d'au moins 2 cm
    // de large dans la coupe (à peine 3 mm dans la vraie tête : autour de la bille, par exemple), pour qu'on suive l'eau
    // (valeur non validée ; la vue « Tête » montre les vrais passages)
    ch.forEach((q, i) => S.push(passageTete(q, i, x0)));
    // entre les tubes, puis le bas : écart du tube intérieur sous le boîtier d'arrache-carotte, passages d'eau de la
    // couronne (la face), remontée le long de la paroi (ligne milieu et demi-largeur ; place réelle du dessin)
    const rm = (R.intD + R.extI) / 2, h = (R.extI - R.intD) / 2;
    // bas du carottier du catalogue (monte : remontée du boîtier d'arrache-carotte, piecesCoupe) : sous le boîtier
    // (bas à 0,012 m + monte de la face), le long de l'alésage de la couronne, puis ses passages d'eau (0 à 9 mm de la face)
    const xB = monte != null ? -(0.012 + monte) : null;
    // (cotes à l'écran, bas allongé ; l'écart de 3 mm y devient 21 mm). Pièces du catalogue : les bords de l'eau suivent le
    // boîtier et l'épaulement intérieur de la couronne ; quand le boîtier descend (monte plus petit), l'eau s'amincit.
    const bas = xB != null ? sectionsEcart({ R, ALLONGE, xB: xB * ALLONGE })
      : sectionsMilieu([[-0.075, rm, h], [-0.045, rm, h], [-0.024, R.intD - 0.004, 0.0045], [-0.0225, R.carotte + 0.008, 0.0045]].map(([x, r, d]) => [x * ALLONGE, r, d]));
    // couronne : coudes doux dans le passage d'eau, l'eau se charge de boue, puis remonte (coupe-eau.js)
    const mc = milieuCouronne({ R, ALLONGE });
    S.push(...bas, ...sectionsMilieu(mc, (i) => ({ boue: mc[i][3], v: V_EAU * 0.8 })));
    if (xB != null && fermeEau === 0) eauFond.bas({ xB: xB * ALLONGE, ecart: ecart * ALLONGE });
    // remontée jusqu'au collet (le long du tube extérieur, puis des tiges) : dehors (a) et dedans (b) comme au-dessus
    S.push({ a: [-1.12, R.trou], b: [-1.12, R.extD], boue: 1, loin: true });
    const avant = eau.geometry;
    eau.geometry = eauBleue.geometry = eauBleueSur.geometry = bandeEau(S, { z: Z_EAU, vRef: V_EAU, aRef: A_EAU, origine: 2 }).geometrie;
    avant.dispose();
  }
  construireEau(null);

  // ---------------------------------------------------------------- noms des pièces (vue éclatée)
  const NOM_PIECE = Object.fromEntries(PIECES.map((p) => [p.id, p.nom]));
  const ENSEMBLE_DE = { exterieur: ['exterieur', 'raccords', 'bague'], interieur: ['interieur', 'tete'] }; // (chapitre 1 : « Outer tube » nomme l'ensemble, son point peut tomber sur les raccords)
  let travailTete = null; // sa construction et sa préparation en cours (etaler) ; finir() : tout de suite
  /** Vue de la tête, par petits morceaux (elle figeait l'image une seconde et demie) : ses pièces, ses programmes (lancés à côté, toutes les
   *  variantes de matières : tete-carottier.js preparer), ses formes envoyées à la carte graphique, puis un dessin de préparation. */
  function* monterTete(mod) {
    TT = yield* mod.construireTete({ serie, basse: qualite?.niveau === 'basse' });
    groupeTete.add(TT.groupe);
    TT.scene.add(groupeTete);
    etTete = TT.etiquettes;
    TT.entiere(entiere);
    taille();
    teteRatee = false;
    if (!renderer) return TT;
    yield;
    TT.environnement(renderer);
    yield;
    aides.tete(TT);
    yield* TT.preparerEtale((l) => { aides.envelopper(); lancerProgrammes(renderer, TT.scene, camera, l); });
    yield* envoyerFormes(renderer, TT.scene, camera);
    yield* attendreProgrammes(); // (pressé : la vue s'ouvre, on n'attend plus)
    yield* TT.preparerEtale((l) => { aides.envelopper(); prechaufferObjets(renderer, TT.scene, camera, l); });
    if (!(yield)) yield* rangerTout(TT.groupe); // (rayons des noms, coupe-rayon.js ; pressé : au premier nom)
    return TT;
  }
  /** Charge la vue de la tête (une fois) : pièces du catalogue, noms, cadrage. */
  function chargerTete() {
    if (!chargementTete) {
      chargementTete = import('./tete-carottier.js').then(async (mod) => {
        await ouverture; // (la carte graphique d'abord)
        if (!tetePremiere) await chargementPieces; // (puis les vraies pièces de la coupe)
        if (detruit) return null;
        travailTete = etaler(monterTete(mod));
        return travailTete.promesse;
      }).catch((err) => { // (réseau coupé, nouvelle version publiée) la séquence continue sans la tête ; la prochaine vue « Tête » réessaie
        chargementTete = null; teteRatee = true;
        majBarre();
        throw err;
      });
    }
    return chargementTete;
  }
  const _v = new THREE.Vector3(), _c = new THREE.Vector3(), cam0 = new THREE.Vector3(), vise0 = new THREE.Vector3();
  // Règle de lecture (coupe-regle.js) : tout le tube de 3 m à l'échelle, sa carotte et le cadre de la caméra ; glisser le
  // cadre déplace la vue le long du trou (déplacement ajouté au cadrage de base, comme un clic droit)
  const _r = new THREE.Vector3();
  let enFuite = 0; // part du cadrage en perspective, tout le tube (cadreFuyant, coupe-trajet.js)
  let regleX = 0, regleSens = 1; // place du tube montré par la règle (unités) ; côté de la couronne à l'écran
  const regle = creerRegle(vue, { R, L_TUBE, ech: ALLONGE, aller(x) {
    if (teteOn) return;
    vueLibre.glisser(x + regleX);
  } });
  const echelle = creerEchelle(vue); // barre « 5 cm » des vues de près, là où la règle n'est pas (coupe-echelle.js)
  // étapes sans la règle : elle n'y dit rien (le chemin de l'eau, à la surface, vu de près) ou le carottier la croise ; ailleurs, elle reste du début à la fin
  const SANS_REGLE = new Set(['eau', 'roulements', 'ecart', 'casse', 'arrive', 'pression', 'verrouille']);
  let regleEtape = -1, regleEfface = false; // étape dont on a décidé si la règle s'efface (petite fenêtre) ; la décision
  function majRegle(vueT, carotte, xIci, nTiges, cachee = false) {
    const etapeR = seq ? CHAPITRES[seq.i]?.id : null;
    cachee ||= SANS_REGLE.has(etapeR); // (décidé une fois par étape)
    cachee ||= etapeR === 'ensembles' && seq.t > T_LONG && seq.t < T_RANGS; // (les trois rangs : la place va aux noms)
    const T = TV.g.visible ? TV : TI.g.visible ? TI : null, d = _r.setFromMatrixColumn(camera.matrixWorld, 0).dot(AXE_TROU);
    if (Math.abs(d) > 0.15) regleSens = Math.sign(d);
    regleX = T && !vueT ? T.g.position.x : 0;
    let xc = vueT ? X_LANCE + (centreTete - TT.cadre.x0 - 0.02) * ALLONGE : tout.worldToLocal(_r.copy(pivot)).x - regleX;
    let demi = vueT ? (largeurTete / 2) * ALLONGE * (tanR / tanH) : (vueLibre.rayon * tanR) / camera.zoom;
    if (enFuite && !vueT && !vueLibre.prise) { xc = mixage(xc, X_LANCE / 2, enFuite); demi = mixage(demi, 1 - X_LANCE / 2, enFuite); } // (en perspective : tout le tube est dans le cadre)
    const loin = xc + demi < X_LANCE - 0.35 ? trou.sous(X_LANCE + regleX) - trou.sous(xc + regleX) : 0; // (m)
    regle.maj(T && !cachee && { l: lVue(), g: echTexte, sens: regleSens, xLance: X_LANCE, xc, demi, carotte, sans: sansCarotte, vide: T === TV, loin: loin > 1 ? `la caméra est ${fmt(loin, 0)} m plus haut` : '' });
    regle.acceler(xIci != null && trou.abrege(xIci) ? `à ${fmt(Math.max(0, trou.sous(xIci)), 0)} m du collar (collet)` : null);
    // petite fenêtre, vue de près : le carottier passerait sous la règle, elle s'efface (tolérance : un tiers de sa hauteur)
    const b = regle.el.hidden ? null : boiteRegle();
    if (!b) { placerLegende(); return; }
    const o = vueT ? groupeTete : tout, xm = vueT ? centreTete : xc + regleX, dm = vueT ? largeurTete / 2 : demi, l = lVue(), h = hVue();
    o.localToWorld(_q.set(xm - dm, 0, 0)).project(camera); o.localToWorld(_p.set(xm + dm, 0, 0)).project(camera);
    const p = (((regleSens > 0 ? b.x1 : b.x0) / l) * 2 - 1 - _q.x) / (_p.x - _q.x || 1); // (axe du trou au bord de la règle)
    const croise = ((1 - _q.y - p * (_p.y - _q.y)) / 2) * h + (R.extD * l) / 2 / demi > b.y0 + (l < 520 ? 0 : (b.y1 - b.y0) / 3); // (téléphone debout : pas du tout, elle couvrirait le bas de la pièce)
    if (!seq) { regleEtape = -1; regleEfface = croise; } else if (regleEtape !== seq.i) { regleEfface = croise; if (seq.t > 1.2) regleEtape = seq.i; } else regleEfface ||= croise; // (en séquence : partie, elle ne revient pas avant l'étape suivante ; 1,2 s : la caméra est arrivée)
    regle.effacer(regleEfface);
    placerLegende();
  }
  let regleVue = '';
  /** Légende des couleurs (coupe-pedago.js) : à côté de la règle si elle est à gauche (--regle : sa largeur, --regle-h : sa hauteur). En séquence, la
   *  règle qui s'efface garde sa place : la légende ne saute pas (sauf aux étapes qui n'en ont pas : SANS_REGLE). */
  function placerLegende() {
    const el = regle.el, sans = !!seq && SANS_REGLE.has(CHAPITRES[seq.i]?.id), k = `${el.hidden}|${el.className}|${echTexte}|${vueL}|${!!seq}|${sans}|${el.textContent.length}|${aideGeste.textContent.length}`;
    if (k === regleVue) return;
    regleVue = k;
    const [l, h] = !sans && (seq || !(el.hidden || /efface/.test(el.className))) ? regle.place(lVue(), echTexte) : [-10, -8]; // (étape sans règle : la légende prend le coin)
    panneau.classList.toggle('sans-regle', sans); // (la barre d'échelle, si elle est là, se pose au-dessus de la légende : coupe-legende.css)
    panneau.style.setProperty('--regle', `${/droite/.test(el.className) ? 0 : l + 10}px`);
    panneau.style.setProperty('--regle-h', `${h + 8}px`);
    panneau.style.setProperty('--geste', `${aideGeste.offsetHeight}px`); // la règle se pose au-dessus de l'aide des gestes (deux lignes sur un téléphone)
  }

  // ---------------------------------------------------------------- état
  let ouvert = false, eclatee = false, kEclat = 0, tEclat = 0, angle = 0;
  // Agrandie, la coupe cache la foreuse : « Head », « Bit » et « Pièces » y jouent toutes seules, comme un film (on fore ; la
  // foreuse attend derrière), et recommencent (coupe-ronde.js). En petite fenêtre, elles restent en direct, avec la foreuse à côté.
  const seule = () => ouvert && grande && !seq && !descente && (teteOn || couronneOn || eclatee);
  let seulePause = false, seuleVue = 0; // « Pause » dans ces vues ; ce que l'écran en sait (0 : pas de film, 1 : il joue, 2 : en pause)
  const PASSE_SEULE = [0.3, 0.9, 0.012]; // « Bit » : passe au départ, à la fin (elle reprend au départ), et par seconde (à l'œil)
  let passeSeule = PASSE_SEULE[0];
  function direSeule() {
    const v = seule() ? 1 + seulePause : 0;
    if (v === seuleVue) return;
    seuleVue = v;
    panneau.classList.toggle('en-ronde', v > 0);
    panneau.dispatchEvent(new CustomEvent('lecture', { bubbles: true }));
  }
  const Z_BASE = 2.5, T_PIECES = 17; // objectif de la vue de base (long : presque à plat) ; durée du passage de la vue « Pièces » (s) (valeurs non validées, à l'œil)
  const cadreP = { x: 0, xVu: 0, demi: 15, passe: 0, arret: 0 }; // vue « Pièces » : ce que la caméra voit le long du carottier (unités)
  let descente = null; // { t, sens } : caméra qui descend du collet au fond du trou (1), ou qui en remonte (-1)
  let tReel = 0; // horloge de la descente (temps réel : elle marche aussi en pause)
  let passeRetrait = 1; // longueur de carotte remontée (passe au début du retrait)
  let teteOn = false, allumesTete = new Set(); // vue « Tête » ; pièces dont on parle (surbrillance, noms)
  let bougeTete = new Map(); // vue « Tête » : pièces qui bougent (orange, flèche et mot)
  let infoTete = null; // vue « Tête » : mots ajoutés aux noms (ce qui tourne, ce qui ne tourne pas)
  const INFO_ROULEMENTS = {
    // (prio : si la place manque, au téléphone, on garde d'abord ce qui tourne et ce qui ne tourne pas)
    exterieur: { nom: 'Rods and outer tube (tiges et tube extérieur)', verbe: 'tournent', rot: true, prio: -0.5, pieces: ['tige', 'exterieur', 'raccordV', 'raccordA'] }, // (pieces : tout ce qui est vissé aux tiges ; même nom qu'à l'étape 9)
    broche: { verbe: 'tourne', rot: true, prio: 1 }, // (de près : elle tourne dans le boîtier, les billes entre les deux)
    boitier: { verbe: 'ne tourne pas', prio: 1.5 },
    bouchon: { nom: 'Inner tube and its cap (tube intérieur et son bouchon)', verbe: 'ne tournent pas', prio: -0.4 },
  };
  const INFO_PRETS = Object.fromEntries(['exterieur', 'bouchon'].map((id) => [id, { ...INFO_ROULEMENTS[id], verbe: '', rot: false }])); // (pas encore en rotation : les deux noms de la phrase, sans mot)
  // tiges levées : la carotte retient le tube (son point est sur le bouchon, vissé dessus : le nom le dit) ; les tiges de la phrase, avant qu'elles bougent
  const INFO_RETENU = { bouchon: { nom: 'Inner tube and its cap (tube intérieur et son bouchon)', verbe: 'ne bougent pas', prio: 0.4 }, exterieur: { nom: 'Rods and outer tube (tiges et tube extérieur)', verbe: '', prio: -0.5 } };
  // de près sur la tête, le tube dont parle la phrase est hors de la vue : le nom de l'ensemble, sur le corps de la tête (citee : seulement si la phrase le dit)
  const TETE_ET_TUBE = 'Head and inner tube (tête et tube intérieur)', INFO_TUBE = (id) => ({ [id]: { nom: TETE_ET_TUBE, verbe: '', prio: 0, citee: true } }), DE_PRES = { lecon3: INFO_TUBE('corpsHaut'), lecon4: INFO_TUBE('corpsBas'), verrous: INFO_TUBE('corpsHaut'), pose: INFO_TUBE('corpsHaut'), verrouille: { raccordV: { verbe: '', prio: 0 } } }; // (étape 19 : le raccord qui retient les verrous reste nommé jusqu'au bout)
  // téléphone debout : la phrase et les noms sont au-dessus et au-dessous, le coup va plus près du milieu ; toute la tête : la lance dans le cadre, le bas du bouchon peut en sortir (part de la largeur du plan, vers la bit ; à l'œil)
  const DEBOUT = { repos: -0.05, plein: 0.1, retrait: 0.13, cliquets: 0.12, pose: 0.03 };
  // ce que la pièce est devenue, une fois le mouvement fini : un mot, sans flèche (une flèche dit que ça bouge)
  const ETATS = /^(fermées|écrasé|libérés|sortis|bloqués|posé)$|^tiennent /;
  let centreTete = NaN, planTete = null, cibleTete = NaN; // vue « Tête » : centre visé (le long de la tête, m), plan et cible précédents
  let entiere = false; // bouton « Tête entière » : tête du tube intérieur sans coupe (seuls les tiges et le tube extérieur sont ouverts)
  let pasSeq = false; // « Pas à pas » : la séquence s'arrête à la fin de chaque étape (gardé d'une étape à l'autre, et coupe fermée)
  let seq = null; // séquence : { i (chapitre), t (s dans le chapitre, temps réel), pause, fini, tr (fondu de caméra) }
  let psiEau = 0, debitEau = 0; // pression d'eau du cadran (psi) et débit, relus par la console de la STM pendant la Séquence (ecran.js)
  let profVue = 150; // profondeur du trou vue à la dernière image (durée des trajets de la séquence)
  const camPrec = { c: new THREE.Vector3(), v: new THREE.Vector3(), tete: false, ok: false }; // cadrage de l'image précédente

  // Noms et repères posés sur la vue : grossis avec elle (François, 2026-12-21 : « texte trop petit », fenêtre de 2480 px),
  // jusqu'à deux fois ; leurs calques sont mis à l'échelle en CSS (--ech) et tout le calcul de leur place se fait dans le
  // repère du calque (lVue, hVue : taille de la vue divisée par l'échelle). Valeurs non validées, à l'œil.
  let echTexte = 1;
  let vueL = 0, vueH = 0; // taille de la vue (px), relue par taille() quand elle change : pas de lecture de mise en page à chaque nom
  const lVue = () => (vueL || vue.clientWidth) / echTexte, hVue = () => (vueH || vue.clientHeight) / echTexte;
  /** Boîte d'un bouton ou d'une marque de la vue, dans le repère des calques (aucun nom dessus). */
  const rectDans = (el) => ({ x0: el.offsetLeft / echTexte - 4, x1: (el.offsetLeft + el.offsetWidth) / echTexte + 4, y0: el.offsetTop / echTexte - 4, y1: (el.offsetTop + el.offsetHeight) / echTexte + 4 });
  /** Places de la vue où aucun nom ne va (boutons, marques, cartes posés dessus), dans le repère des calques ; relues quatre
   *  fois par seconde. Une carte rangée dans un calque plein cadre (.sm-aides) ou marquée data-evite compte aussi. */
  const zones = [];
  let zonesT = -1, legendeVue = 0;
  function zonesVue() {
    if (Math.abs(tReel - zonesT) < 0.25) return zones;
    zonesT = tReel; zones.length = 0;
    const V = vue.getBoundingClientRect();
    for (const el of vue.querySelectorAll(':scope > :not(canvas, .sm-coupe-noms, .sm-coupe-prof, .sm-coupe-cote), .sm-aides > *, [data-evite]')) {
      if (el.checkVisibility && !el.checkVisibility({ checkOpacity: true, opacityProperty: true })) continue; // (effacé)
      const b = el.getBoundingClientRect();
      if (!b.width || !b.height || b.width * b.height > 0.6 * V.width * V.height) continue;
      if ((el === aideGeste && panneau.classList.contains('explore')) || (seq && el === regle.el)) continue; // (séquence : la règle, plus bas, dès qu'elle est là, même encore transparente)
      zones.push({ x0: (b.left - V.left) / echTexte, x1: (b.right - V.left) / echTexte, y0: (b.top - V.top) / echTexte, y1: (b.bottom - V.top) / echTexte });
    }
    if (seq && !regle.el.hidden && (lVue() >= 760 || lVue() < hVue() || !regle.el.classList.contains('efface'))) zones.push(rectDans(regle.el)); // (petite fenêtre couchée : sa place sert aux noms quand elle est effacée)
    if ((seq || descente) && lVue() >= 760) { // séquence, « Descendre » : la marque du temps (« Accéléré », en entier sur un grand écran : coupe-trajet.css) et la règle gardent leur place même quand elles sont effacées (elles venaient couvrir un nom déjà lu)
      const m = marqueRalenti.offsetLeft / echTexte, y = marqueRalenti.offsetTop / echTexte;
      zones.push({ x0: m - 4, x1: m + (seq && CHAPITRES[seq.i].vue !== 'suivi' ? 176 : innerWidth > 1500 ? 425 : 236), y0: y - 4, y1: y + marqueRalenti.offsetHeight / echTexte + 4 });
    }
    for (const z of zones) z.dur = true; // (posés par-dessus le dessin : un nom n'y passe jamais dessous, il glisse le long)
    zones.push(...aides.rects()); // (légende, flèches et signes des aides visuelles)
    return zones;
  }
  // Boîte de la règle : relue comme ces places au début d'une image, avant toute écriture (la lire après oblige le navigateur
  // à refaire la mise en page au milieu de l'image) ; tout de suite seulement si la règle vient de changer de côté ou d'état.
  let boite = null, boiteCl = '';
  const boiteRegle = () => { if (!boite || boiteCl !== regle.el.className) { boite = rectDans(regle.el); boiteCl = regle.el.className; } return boite; };
  function relireTailles() { if (Math.abs(tReel - zonesT) < 0.25) return; zonesVue(); boite = null; if (!regle.el.hidden) boiteRegle(); echelle.relire((teteOn && TT ? nomsDeTete : nomsCoupe).rects, echTexte); }
  /** Bords à l'écran du cylindre de rayon r autour de l'axe x de obj, au droit du point visé : les noms se posent dehors. */
  const bordsDe = (obj, r) => bordsCylindre(camera, obj, obj.worldToLocal(_p.copy(pivot)).x, r, lVue(), hVue());
  /** Noms à la fois, au plus : 3 quand la séquence joue (plus le mot du coup) ; arrêtée, ou hors séquence, 5 sur ordinateur et
   *  au projecteur, 4 sur téléphone ou dans une petite fenêtre (moins si la vue est très basse). */
  const seqJoue = () => !!seq && !(seq.pause || seq.fini || seq.attend);
  const maxNoms = () => borne(Math.floor(hVue() / 62), 2, seqJoue() ? 3 : lVue() < 800 ? 4 : 5);
  // point d'un nom : la caméra voit-elle bien sa pièce là (coupe-visee.js) ; trou, et vue « Tête »
  const visee = creerVisee(camera), pieceTete = (o) => TT?.pieceDe(o) || null;
  const voirTrou = (it, p) => visee.voit(tout, it.piece, p, lVue(), hVue(), pieceTrou), voirTete = (it, p) => visee.voit(TT.groupe, it.piece, p, lVue(), hVue(), pieceTete);
  /** Ce que toutes les poses de noms ont en commun : la phrase de l'étape, ce qu'il en reste (s), et dans combien de temps vient son prochain éclat (aucun nom neuf ne détourne l'œil juste avant). */
  const deLEtape = () => ({ sujet: seq?.i, phrase: aides.phrase, reste: seqJoue() ? dureeChap(CHAPITRES[seq.i]) - seq.t : 1e9, coupDans: seqJoue() ? avantEclat(CHAPITRES[seq.i], seq.t, dureeContenu(CHAPITRES[seq.i])) : 1e9, cadence: seq ? undefined : 0.15, suivis: !seq, vise: vueLibre.nomPres }); // (cadence : hors séquence, on a cliqué pour voir les noms : l'un après l'autre, mais vite)
  // Taille relue au début de l'image suivante, juste avant son rendu : setSize efface le canevas, et entre deux images la vue
  // restait vide. Les textes grossissent avec la vue, et la hauteur de la vue change avec eux (barres du haut et du bas) :
  // seuil, sinon à certaines tailles de fenêtre l'un et l'autre changeaient sans fin.
  let aTailler = false, cadreVu = '', dessin = '';
  function taille() {
    const l = vue.clientWidth, h = vue.clientHeight;
    aTailler = false;
    if (!renderer || !l || !h) return;
    vueL = l; vueH = h;
    // (petite fenêtre sur un très grand écran : jamais plus petit que l'écran ne le demande)
    const ecran = typeof innerWidth === 'number' ? innerWidth : 0;
    const ech = Math.round(Math.max(1, ecran > 1900 ? Math.min(1.5, ecran / 1700) : 1, Math.min(2, l / (ecran > 1900 ? 900 : 1050), h / 330)) * 50) / 50; // (projecteur, 1920 px vus à 5 m : déjà deux fois)
    const cadre = `${ecran}x${typeof innerHeight === 'number' ? innerHeight : 0}:${grande}`;
    if (cadre !== cadreVu || (Math.abs(ech - echTexte) > 0.05 && !panneau.classList.contains('deplie'))) { cadreVu = cadre; echTexte = ech; } // (« Détails » ouvert prend de la hauteur : les textes gardent leur taille, rien ne glisse sous la souris)
    panneau.classList.toggle('gros', grande || ecran > 1900);
    panneau.style.setProperty('--ech', echTexte);
    if (dessin !== `${l}x${h}`) { dessin = `${l}x${h}`; renderer.setSize(l, h, false); toileVide = true; repos.reveiller(); }
    camera.aspect = l / h;
    // fenêtre très large (agrandie) : champ horizontal limité à ±30°, sinon la perspective déforme le carottier
    const tanHc = Math.min(Math.tan((camera.fov * Math.PI) / 360) * camera.aspect, Math.tan(0.52));
    tanR = Math.tan((camera.fov * Math.PI) / 360) * camera.aspect; // (vrai demi-champ en travers de l'écran)
    camera.updateProjectionMatrix();
    // vue « Tête » : de la lance au haut du tube intérieur, avec de la place au-dessus et au-dessous pour les noms
    // (point visé au centre du cadre ; maj() le déplace le long de la tête selon le moment du cycle)
    tanV = Math.tan((camera.fov * Math.PI) / 360);
    tanH = tanHc;
    base.x = NaN; cadrerBase(base.bout, 0);
    if (TT) cadrerTete(TT.cadre.x1 - TT.cadre.x0);
  }
  /** Cadrage de base en direct (cam0, vise0). Le carottier fait 25 à 30 unités pour 0,4 de large : tout entier, il ne
   *  serait qu'un fil. On voit donc un bout de carottier (bout, coupe-trajet.js) : 0, le bas, avec la carotte qui monte ;
   *  1, la tête, là où descend l'overshot et où passe le tube ; la caméra glisse de l'un à l'autre (dtR : s). Hauteur vue :
   *  hauteurVue, selon la forme de la fenêtre (valeurs non validées, à l'œil : le trou fait 1/7 à 1/5 de la hauteur). */
  const base = { x: NaN, hv: 2.6, bout: 0 };
  function cadrerBase(bout, dtR) {
    base.bout = bout;
    const a = camera.aspect, demi = (hauteurVue(a) * a) / 2;
    base.hv = (2 * demi) / a;
    const cible = bout ? X_LANCE + 0.55 * demi - 0.6 : -0.76 * demi;
    base.x = Number.isNaN(base.x) || Math.abs(cible - base.x) > 60 ? cible : base.x + (cible - base.x) * (1 - Math.exp(-dtR * 1.6));
    const d = base.hv / 2 / Math.tan((camera.fov * Math.PI) / 360), yAxe = base.x * Math.tan(tout.rotation.z);
    vise0.set(base.x, yAxe, 0);
    cam0.set(base.x + 0.05 * d, yAxe + 0.2 * d, d);
  }
  /** Caméra de la vue « Tête » pour une largeur visible (m) : assez loin aussi pour laisser la place des noms. */
  let presTete = NaN; // 0 → 1 : de plus près (le tube extérieur sort un peu du cadre), pour une petite pièce (bille)
  function cadrerTete(largeur) {
    const { x0, x1, demi } = TT.cadre;
    placer(groupeTete);
    groupeTete.localToWorld(viseTete.set((x0 + x1) / 2, 0, 0));
    const dT = Math.max((largeur / 2) / tanH, (demi * mixage(1.75, 0.95, presTete || 0)) / tanV) * 1.04;
    camTete.set(viseTete.x, viseTete.y + dT * 0.06, dT);
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { aTailler = true; repos.reveiller(); }) : null;

  // ---------------------------------------------------------------- exploration 3D (coupe-orientation.js)
  // Glisser : tourner autour de ce qu'on regarde, sans butée ; molette ou pincer : zoom vers le pointeur ; clic droit, bouton
  // du milieu, Maj + glisser ou deux doigts : déplacer ; flèches ; double-clic ou bouton : vue de départ. La coupe reste
  // ouverte vers la caméra (repère de la coupe : le plan z = 0 et les lumières ne bougent pas, voir coupe-orientation.js).
  const borne = (v, a, b) => Math.max(a, Math.min(b, v));
  const AXE_TETE = new THREE.Vector3(Math.cos(groupeTete.rotation.z), Math.sin(groupeTete.rotation.z), 0);
  // (x0, x1 : étendue montrée le long de l'axe, la vue ne la quitte pas ; vole : le cadrage est en route vers celui du chapitre)
  const repTrou = { scene: 'trou', angle: tout.rotation.z, axe: AXE_TROU, rayon: R.trou, bout: 0, recul: 20, x0: -1e3, x1: 0, vole: false };
  const repTete = { scene: 'tete', angle: groupeTete.rotation.z, axe: AXE_TETE, rayon: 0.03, bout: 1e3, recul: 2, x0: -1, x1: 1, vole: false };
  const vueLibre = creerOrientation({ vue, panneau, camera, bDepart, ouvrirSous, rectDans, surCote, enSequence: () => !!seq });
  const vueDepart = vueLibre.vueDepart, pivot = vueLibre.pivot;
  const vueSuite = () => (seq ? vueLibre.garderAngle() : vueDepart()); // (séquence : l'angle choisi tient d'une étape à l'autre)
  const suiviTete = { plan: null, x: 0, cible: NaN };
  /** Cadrage de l'image (c, v, zoom) tenu par l'utilisateur s'il a pris la caméra ; rend le zoom de l'objectif. La caméra
   *  suit quand même la pièce qui voyage (x : overshot ou tube dans les tiges, descente ; vue « Tête » : ce qui y bouge). */
  function tenirVue(c, v, zoom, dtR, vueT, xSuivi) {
    if (vueT) {
      if (planTete === suiviTete.plan && Number.isFinite(cibleTete - suiviTete.cible)) suiviTete.x += cibleTete - suiviTete.cible;
      suiviTete.plan = planTete; suiviTete.cible = cibleTete;
      repTete.rayon = TT.cadre.demi; repTete.recul = 2.2 * camTete.distanceTo(viseTete);
      repTete.x0 = TT.cadre.x0; repTete.x1 = TT.cadre.x1;
    } else { suiviTete.plan = null; repTrou.recul = 5.6 * cam0.distanceTo(vise0); repTrou.x0 = trou.collet; } // (recul : les 3 m du tube d'un seul coup d'œil)
    repTrou.vole = repTete.vole = !!seq?.tr || (!seq && !!kBit && kBit < 1);
    return vueLibre.tenir(c, v, zoom, vueT ? suiviTete.x : xSuivi, vueT ? repTete : repTrou, dtR);
  }
  const poserCamera = vueLibre.poser;
  /** Côté montré (coupe-orientation.js) : a, angle de la coupe autour du trou ; haut, sens de l'axe y de la coupe à
   *  l'écran ; sigma, le même en douceur. Pièces entières tenues dans le vrai repère du trou ; la lumière vient d'en haut. */
  const Y_SOLEIL = DIR_SOLEIL.y, Y_CONTRE = contre.position.y, Y_LAMPE = lampeFace.position.y;
  const ciel = scene.children.find((o) => o.isHemisphereLight);
  const coteVu = { a: 0, haut: 1, sigma: 1 };
  function surCote(a, haut, sigma) {
    if (teteOn && TT) { TT.cote(a, haut, sigma); return; }
    vueLibre.monter(tout, a, haut);
    if (haut !== coteVu.haut || sigma !== coteVu.sigma) {
      DIR_SOLEIL.set(DIR_SOLEIL.x, Y_SOLEIL * sigma, DIR_SOLEIL.z); // (longueur un peu plus petite en route : sans effet)
      contre.position.y = Y_CONTRE * sigma; lampeFace.position.y = Y_LAMPE * sigma; ciel.position.y = sigma;
      soleil.position.copy(DIR_SOLEIL).multiplyScalar(6);
      scene.environmentRotation.x = scene.environmentRotation.y = 0; scene.environmentRotation.z = ((1 - sigma) * Math.PI) / 2;
      tout.updateMatrixWorld(true);
      relief.poser(tout, _oC.copy(DIR_SOLEIL).normalize());
      coteVu.haut = haut; coteVu.sigma = sigma;
    }
    coteVu.a = a;
  }
  /** Ombres : la carte d'ombre du soleil couvre ce que la caméra regarde (largeur vue, par paliers de taille). Hors vue
   *  éclatée, elle est couchée le long du trou, centrée sur son axe à la hauteur du point visé, et n'en couvre que la
   *  largeur (tout ce qui fait ou reçoit une ombre est dans le trou) : de loin, ses texels restent fins en travers du trou.
   *  Profondeur (near, far) au plus juste : le biais des ombres reste petit devant l'écart entre deux tubes. Calée sur
   *  ses texels le long du trou (sinon le bord des ombres frémit quand la caméra glisse). eclat : vue éclatée (0 à 1). */
  const _oR = new THREE.Vector3(), _oU = new THREE.Vector3(), _oC = new THREE.Vector3(), _oS = new THREE.Vector3();
  function suivreOmbre(eclat = 0) {
    const S = _oS.copy(DIR_SOLEIL).normalize();
    const vu = (vueLibre.rayon * Math.tan((camera.fov * Math.PI) / 360) * Math.max(1, camera.aspect) * 1.15) / camera.zoom;
    const demi = Math.pow(1.25, Math.ceil(Math.log(borne(vu, 0.15, 18)) / Math.log(1.25))); // (18 : tout le carottier, 30 unités)
    const long = eclat < 0.001; // carte couchée le long du trou
    const travers = long ? Math.min(demi, R.trou * 1.3) : demi;
    const prof = demi * 0.45 + R.trou * 2 + 0.3; // demi-profondeur vue du soleil (le trou descend un peu vers lui)
    const sc = soleil.shadow.camera;
    if (sc.right !== demi || sc.top !== travers || sc.far !== 2 * prof) {
      sc.left = -demi; sc.right = demi; sc.bottom = -travers; sc.top = travers;
      sc.near = 0.05; sc.far = 2 * prof;
      sc.updateProjectionMatrix();
    }
    // axes de la carte (vue depuis le soleil) : le long du trou (x de la carte), en travers (y)
    if (long) _oR.copy(AXE_TROU).addScaledVector(S, -AXE_TROU.dot(S)).normalize();
    else _oR.set(0, 1, 0).cross(S).normalize();
    _oU.copy(S).cross(_oR);
    sc.up.copy(_oU);
    // centre : sur l'axe du trou, en face du point visé (vue éclatée : le point visé)
    if (long) { tout.worldToLocal(_oC.copy(pivot)); _oC.set(_oC.x, 0, 0); tout.localToWorld(_oC); } else _oC.copy(pivot);
    const tx = (2 * demi) / soleil.shadow.mapSize.x, ty = (2 * travers) / soleil.shadow.mapSize.y;
    const a = _oC.dot(_oR), b = _oC.dot(_oU);
    soleil.target.position.copy(_oC).addScaledVector(_oR, Math.round(a / tx) * tx - a).addScaledVector(_oU, Math.round(b / ty) * ty - b);
    soleil.position.copy(soleil.target.position).addScaledVector(S, prof + 0.05);
    // décalage le long de la normale : un texel et demi en travers (les faces du trou regardent son axe), au moins un demi le long
    soleil.shadow.normalBias = borne(Math.max(1.5 * ty, 0.5 * tx), 0.0015, 0.012);
  }
  // Vue « Tête » : double-clic sur une pièce de la tête = l'ouvrir pour voir dedans (ou la refermer) ; ailleurs (ou dans
  // les autres vues) : vue de départ.
  const rayonClic = new THREE.Raycaster(), _clic = new THREE.Vector2();
  function ouvrirSous(cx, cy) {
    if (!(teteOn && TT)) return null;
    const b = vue.getBoundingClientRect();
    _clic.set(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1);
    rayonClic.setFromCamera(_clic, camera);
    const vus = rayonClic.intersectObject(TT.groupe, true).filter((t) => {
      if (!t.object.isMesh) return false;
      for (let a = t.object; a; a = a.parent) if (!a.visible) return false;
      const m = [].concat(t.object.material)[0];
      return !(m?.clippingPlanes || []).some((pl) => pl.distanceToPoint(t.point) < 0); // moitié retirée par la coupe
    });
    return TT.basculer(vus.map((t) => t.object));
  }

  // ---------------------------------------------------------------- agrandir la fenêtre
  let grande = false;
  function agrandir(on = !grande) {
    grande = on;
    panneau.classList.toggle('grande', on);
    bAgrandir.setAttribute('aria-pressed', String(on));
    bAgrandir.setAttribute('aria-label', on ? 'Réduire la coupe du trou' : 'Agrandir la coupe du trou');
    bAgrandir.title = on ? 'Réduire la fenêtre' : 'Agrandir la fenêtre';
    bAgrandir.innerHTML = on ? ICONE.reduire : ICONE.agrandir;
    taille();
    panneau.dispatchEvent(new CustomEvent('agrandie', { bubbles: true, detail: { on } }));
    return on;
  }
  bAgrandir.addEventListener('click', () => agrandir());

  function ouvrir(on = !ouvert) {
    ouvert = on;
    panneau.hidden = !on;
    fondu.de = null; voile.hidden = true; // pas de fondu depuis une image d'avant la fermeture
    if (!on && descente) descendre(false);
    if (!on && seq) { seq.pause = true; majBarre(); } // rouverte, la coupe reprend au même chapitre
    if (on && !renderer && !travailOuverture) preparerOuverture();
    if (on) { taille(); panneau.classList.remove('explore'); } // (l'aide des gestes revient à chaque ouverture)
    return on;
  }
  // Première ouverture : le panneau se peint dès le clic, avec ses boutons ; la carte graphique, les reflets, le granite et les programmes viennent
  // après, par morceaux (avant : tout dans le clic, l'écran restait figé sans rien montrer). La coupe se dessine quand tout est prêt.
  let travailOuverture = null, ouverture = null, prete = null, tetePremiere = false, dessinable = false, voir = null; // ouverture : promesse, la carte graphique est prête (prete() la tient) ; tetePremiere : ouverte sur la vue « Tête », elle passe avant les pièces de la coupe
  const montree = new Promise((ok) => { voir = ok; }); // (la première image est à l'écran)
  const ATTENTE_VRAIES = ctx.basse ? 5000 : 8000; // ms, au plus, avant la première image (valeurs non validées)
  function preparerOuverture() {
    const avis = document.createElement('p');
    avis.className = 'sm-prepare'; // (la mini-carte, pas encore calculée, reste cachée dessous : coupe-orientation.css)
    avis.setAttribute('role', 'status');
    avis.innerHTML = 'Préparation de la coupe…<i></i>'; // (i : la barre qui avance)
    vue.append(avis);
    travailOuverture = { arreter() { this.fin = true; } };
    let parti = false;
    ouverture ||= new Promise((ok) => { prete = ok; }); // (la même si la première ouverture a raté : ce qui l'attend repart)
    const partir = () => {
      if (parti || travailOuverture.fin) return;
      parti = true;
      travailOuverture = etaler(demarrer(), { ms: 12, attente: 30 });
      chargerPieces(); // (tête du tube intérieur, overshot et bit du catalogue : reçus et construits pendant que la carte graphique se prépare)
      travailOuverture.promesse.then(prete, (err) => { console.error(err); if (!renderer) travailOuverture = null; }).finally(() => requestAnimationFrame(() => requestAnimationFrame(() => { avis.remove(); if (renderer) voir(); }))); // (raté : le prochain clic réessaie ; enlevé une fois la première image faite)
    };
    requestAnimationFrame(() => setTimeout(partir, 0)); setTimeout(partir, 250); // (onglet caché : pas d'image, on part quand même)
  }
  /** Attend les programmes lancés, sans figer la page ; au plus 8 s (comme preparerArrivees). */
  function* attendreProgrammes() { const t0 = performance.now(); while (!programmesPrets(renderer) && performance.now() - t0 < 8000) if (yield ATTENDRE) return; }
  function* demarrer() {
    {
      // (stencil : les pièces du bas du carottier y marquent leur place, l'eau bleue y passe plus discrète)
      renderer = new THREE.WebGLRenderer({ canvas: toileRendu, antialias: true, alpha: true, preserveDrawingBuffer: true, stencil: true });
      renderer.setPixelRatio(PR_COUPE);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.localClippingEnabled = true;
      renderer.setOpaqueSort(trierPleines);
      if (ombres) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
      yield;
      // reflets de l'acier (pièce éclairée floue), et le granite : avant la première image (sinon tout se recompile)
      const pm = new THREE.PMREMGenerator(renderer), salle = new RoomEnvironment();
      scene.environment = pm.fromScene(salle, 0.04).texture;
      arreterContexte = surContexte(toileRendu, vue, contexteRendu);
      scene.environmentIntensity = 0.25;
      yield;
      // reflets du studio du catalogue (pièces du catalogue, vue « Tête ») préparés tout de suite, avant que pm ne
      // libère ses programmes de flou : ils servent aux deux (rien à recompiler quand les pièces arrivent)
      studioCatalogue(renderer);
      pm.dispose(); salle.dispose();
      ctx.renderer = renderer; ctx.environnement = scene.environment; // (modules de la coupe)
    }
    yield;
    dessinerRoc();
    ro?.observe(vue);
    taille();
    yield;
    // tous les programmes de la coupe (pièces cachées et moitiés avant comprises) compilés avant la première image, plutôt qu'au fil de la
    // séquence (prechauffe.js) : lancés ensemble, attendus sans figer la page, puis un dessin de préparation
    habillerAides(); releverSimples();
    lancerProgrammes(renderer, scene, camera);
    yield* envoyerFormes(renderer, scene, camera);
    yield* attendreProgrammes();
    const objets = [];
    scene.traverse((o) => { if (o.isMesh || o.isLine || o.isPoints) objets.push(o); });
    for (let i = 0; i < objets.length; i += 8) { prechaufferObjets(renderer, scene, camera, objets.slice(i, i + 8)); yield; }
    prechauffer(renderer, scene, camera);
    tetePremiere = teteOn;
    prete();
    // les vraies pièces dès la première image : avant, une bit et un overshot simplifiés se montraient quelques secondes, puis changeaient
    // d'un coup. (Trop long, ou pas reçues : la coupe commence avec les formes simples. Vue « Tête » : la première image la finit, maj)
    let finies = false;
    chargementPieces.then(() => { finies = true; });
    for (const t0 = performance.now(); performance.now() - t0 < ATTENTE_VRAIES && !(teteOn ? teteRatee || travailTete : finies);) if (yield ATTENDRE) break;
    dessinable = true;
    repos.reveiller();
  }
  panneau.querySelector('[data-fermer]').addEventListener('click', () => { ouvrir(false); panneau.dispatchEvent(new CustomEvent('fermee', { bubbles: true })); });
  /** Carte graphique rendue après une veille : reflets refaits (sinon bille noire, aciers presque noirs), programmes aussi. */
  function contexteRendu() {
    const pm = new THREE.PMREMGenerator(renderer), salle = new RoomEnvironment();
    refaireReflets(renderer, [[scene.environment, () => pm.fromScene(salle, 0.04).texture], [studioCatalogue(renderer), () => studioCatalogue(renderer)], [TT?.scene.environment, () => TT.studio(renderer)]]);
    pm.dispose(); salle.dispose();
    nettete.interdire();
    prechauffer(renderer, scene, camera);
    TT?.preparer(() => { aides.envelopper(); prechauffer(renderer, TT.scene, camera); });
    repos.reveiller();
  }
  /** Vue « Transparence » (on) ou coupe comme un dessin technique (off). */
  function poserTransparence(on = !transparence) { transparence = !!on; bVerre.setAttribute('aria-pressed', String(transparence)); return transparence; }
  bVerre.addEventListener('click', () => poserTransparence());
  /** Carotte (core) montrée (on) ou enlevée : on voit alors l'intérieur du tube, de l'arrache-carotte et de la couronne. */
  function poserCarotte(on = sansCarotte) { if (!on && lever.on) basculerLever(false); if (on && sansCarotte && couronneOn) entree.lancer(); sansCarotte = !on; bCarotte.setAttribute('aria-pressed', String(!sansCarotte)); return !sansCarotte; }
  let carotteChoisie = false; // (vue « Bit » : Core coché ou décoché à la main, ou par un lien : changer de cadrage n'y touche plus)
  const choisirCarotte = (on) => { carotteChoisie = couronneOn; return poserCarotte(on); };
  bCarotte.addEventListener('click', () => choisirCarotte()); // (vue « Bit » : en sortant, la carotte redevient comme avant)
  /** Vue « Couronne » : cadrage 'entiere' (de trois quarts), 'ouverte' (coupée en deux, l'intérieur) ou 'face' (la face de
   *  coupe, droit dans l'axe). La carotte n'y est pas au départ (on voit l'intérieur), sauf de face : le centre qu'on garde. */
  function cadrerCouronne(mode = 'entiere') {
    bitOuverte = mode === 'ouverte'; bitFace = mode === 'face';
    if (lever.remettre()) sautEau = true;
    if (couronneOn && !carotteChoisie) poserCarotte(bitFace);
    for (const b of bCadrages.querySelectorAll('[data-bit]')) b.setAttribute('aria-pressed', String(b.dataset.bit === (bitOuverte ? 'ouverte' : bitFace ? 'face' : 'entiere')));
    vueDepart();
    return mode;
  }
  const ouvrirCouronne = (on = !bitOuverte) => { choisirCadrage(on ? 'ouverte' : 'entiere'); return bitOuverte; };
  // Agrandie, « Bit » montre ses arrêts l'un après l'autre (coupe-ronde.js : entière, ouverte, Lever, de face), sans un clic. Un
  // arrêt choisi : on y reste ; le même encore une fois : la ronde repart de là.
  const ronde = creerRonde(RONDE_BIT, (nom) => (nom === 'lever' ? basculerLever(true) : !!cadrerCouronne(nom)));
  const cadrage = () => (bitOuverte ? 'ouverte' : bitFace ? 'face' : 'entiere');
  let bVa = null, partVa = -1;
  /** Le temps qui passe avant l'arrêt suivant : un trait sous le bouton de celui qu'on voit (on : la ronde avance ; coupe-ronde.css). */
  function direRonde(on) {
    const b = !on || !ronde.on ? null : ronde.nom === 'lever' ? bLever : bCadrages.querySelector(`[data-bit="${ronde.nom}"]`);
    if (b !== bVa) { bVa?.classList.remove('va'); b?.classList.add('va'); bVa = b; partVa = -1; }
    const p = Math.round(ronde.part * 200) / 200;
    if (b && p !== partVa) { partVa = p; b.style.setProperty('--a', p); }
  }
  function choisirCadrage(mode) {
    ronde.arreter(); seulePause = false;
    return cadrerCouronne(mode);
  }
  bCadrages.addEventListener('click', (ev) => {
    const mode = ev.target.closest('[data-bit]')?.dataset.bit;
    if (!mode) return;
    if (!ronde.on && !lever.on && mode === cadrage()) { seulePause = false; ronde.lancer(mode); } else choisirCadrage(mode);
  });
  // « Lever » : le core lifter serre, le core casse, là où l'on regarde (coupe-lever.js)
  const direLever = () => {
    bLever.textContent = lever.on ? 'Remettre' : 'Lever';
    bLever.title = lever.on ? 'Remettre le core (carotte) en place' : 'Lever les rods (tiges) : le core lifter (arrache-carotte) serre, le core (carotte) casse';
  };
  const lever = creerLever(() => direLever());
  direLever();
  function basculerLever(on = !lever.on, a = null) {
    if (!on) { if (lever.remettre()) { commencerFondu(); sautEau = true; } return false; }
    if (!couronneOn || !bitOuverte || !tubeAuFond()) return false;
    const entre = sansCarotte;
    if (entre) poserCarotte(true);
    lever.lancer(entre ? 1.8 : 0.3, a);
    return true;
  }
  const choisirLever = (on, a) => { ronde.arreter(); seulePause = false; return basculerLever(on, a); };
  bLever.addEventListener('click', () => choisirLever());
  let carotteAvant = true;
  function voirCouronne(on = !couronneOn) {
    if (on === couronneOn) return on;
    if (on) { sequence(false); tete(false); descendre(false); if (eclatee) poserEclatee(false); }
    couronneOn = on; carotteChoisie = false;
    bCouronne.setAttribute('aria-pressed', String(on));
    bCadrages.hidden = !on; zonesT = -1; // (les noms s'écartent tout de suite de ses boutons)
    if (on) carotteAvant = !sansCarotte;
    poserCarotte(on ? false : carotteAvant); // sans la carotte dans cette vue ; en sortant, comme avant d'y entrer
    cadrerCouronne('entiere');
    if (on) { ronde.lancer(); passeSeule = PASSE_SEULE[0]; seulePause = false; } else ronde.arreter();
    return on;
  }
  bCouronne.addEventListener('click', () => voirCouronne(true)); // (vue déjà ouverte : rien ; un double-clic la refermait)
  /** Vue éclatée : les pièces se séparent et se nomment une à une. */
  function poserEclatee(on) { if (on) voirCouronne(false); eclatee = on; tEclat = 0; seulePause = false; visite.lacher(); introPieces = enPause; bEclatee.setAttribute('aria-pressed', String(on)); }
  // ses trois arrêts (coupe-pieces.js) : on y va et on y reste ; le même encore une fois : tout l'ensemble
  const visite = creerVisite();
  let enPause = false, introPieces = false, tubeSorti = false; // foreuse en pause ; vue ouverte en pause : le tube sort, puis plus rien ne passe tout seul ; l'overshot tient l'inner tube sorti d'un mètre
  function allerArret(n) {
    seulePause = false;
    if (tEclat < T_SORTIE || pivotBit.w > 0) commencerFondu(); // (le tube était dehors, ou la bit vue de face)
    tEclat = T_SORTIE + visite.aller(n); vueDepart();
  }
  // (le même arrêt encore une fois : la visite repart de là)
  bArrets.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-arret]'), n = Number(b?.dataset.arret);
    if (!b) return;
    if (!visite.tenu || visite.choisi !== n) { allerArret(n); return; }
    seulePause = false; vueDepart(); visite.lacher();
    if (!n) { commencerFondu(); tEclat = 0; }
  });
  let arretVu = -1;
  /** Boutons des arrêts : cachés hors de « Pièces » (n : −1) ; celui de la pièce montrée est allumé, pendant la visite aussi (null : aucun,
   *  l'overshot sort le tube). */
  function majArrets(n) {
    if (n === arretVu) return;
    if ((n < 0) !== (arretVu < 0)) { bArrets.hidden = n < 0; zonesT = -1; }
    arretVu = n;
    for (const b of bArrets.children) b.setAttribute('aria-pressed', String(Number(b.dataset.arret) === n));
  }
  bEclatee.addEventListener('click', () => { if (eclatee && !seq) return; sequence(false); poserEclatee(true); vueDepart(); // (en séquence : on garde la vue, en direct)
    descendre(false); tete(false); });
  /** Vue « Tête » : la tête du tube intérieur de près (on = false : retour au trou). */
  function tete(on = !teteOn) {
    if (on === teteOn) return on;
    if (on) voirCouronne(false);
    teteOn = on;
    bTete.setAttribute('aria-pressed', String(on));
    bEntiere.hidden = !on;
    TT?.oublier();
    if (on) {
      if (grande) TT?.lecon(0); // (agrandie : elles passent l'une après l'autre, depuis la première)
      seulePause = false;
      if (eclatee) { eclatee = false; bEclatee.setAttribute('aria-pressed', 'false'); }
      if (descente) descendre(false);
    }
    ecrireSousTitre(on ? (TT ? TT.sousTitre : 'Tête du tube intérieur : chargement des pièces du catalogue…') : SOUS_TITRE);
    panneau.classList.toggle('vue-tete', on);
    aideGeste.textContent = ponctuer(on ? GESTES_TETE : GESTES);
    if (on && !TT) chargerTete().then(() => { if (teteOn && TT) ecrireSousTitre(TT.sousTitre); }).catch((err) => { console.error(err); ecrireSousTitre('Tête : pièces pas reçues, recharge la page'); });
    largeurTete = NaN; presTete = NaN; centreTete = NaN; planTete = null;
    vueSuite();
    return on;
  }
  bTete.addEventListener('click', () => { if (teteOn && !seq) return; sequence(false); tete(true); });
  /** Vue « Tête », hors séquence : l'explication n (points 3 à 7 de la ligne des étapes) se rejoue et reste, foreuse arrêtée aussi ;
   *  la même encore une fois : elles passent de nouveau l'une après l'autre. Foreuse en pause : montrée à son moment le plus parlant. */
  let leconVue = null;
  const LECON_PAUSE = [0.62, 0.45, 0.5, 0.72, 0.6]; // (part de l'explication ; valeurs non validées, à l'œil)
  function tenirLecon(n) {
    leconVue = leconVue === n ? null : n;
    if (seule()) { seulePause = false; enPause = false; } // (l'explication choisie joue)
    TT.lecon(n, enPause ? LECON_PAUSE[n] : 0);
    TT.oublier(false); sautEau = true;
  }
  // « Tête entière » : la tête sans coupe (seuls les tiges et le tube extérieur autour restent ouverts)
  bEntiere.addEventListener('click', () => { entiere = !entiere; TT?.entiere(entiere); bEntiere.setAttribute('aria-pressed', String(entiere)); });
  /** Trajet de la caméra le long des tiges : sens 1, du collet au fond du trou ; sens −1, du fond au collet, puis la
   *  place de travail (on = false : l'arrêter, la caméra revient au fond). Le bouton propose le trajet suivant :
   *  après une descente, remonter ; après une remontée, descendre. */
  let prochainSens = 1;
  function majTrajet() {
    const s = descente && !descente.arrive ? descente.sens : prochainSens;
    bDescente.textContent = s > 0 ? 'Descendre' : 'Remonter';
    bDescente.title = s > 0
      ? 'Descendre la caméra du collet jusqu\'au fond du trou, le long des tiges'
      : 'Remonter la caméra le long des tiges, du fond jusqu\'au collet';
  }
  const reculEtroit = () => Math.max(1, Math.sqrt(Math.tan(0.52) / tanH)); // (téléphone debout : la caméra se tient plus loin, sinon les pièces de la tête filaient)
  function descendre(on = !descente, sens = prochainSens) {
    if (on) voirCouronne(false);
    if (on && seq) sequence(false);
    descente = on ? { t: 0, sens } : null;
    if (on) vueDepart();
    bDescente.setAttribute('aria-pressed', String(!!descente));
    if (on && eclatee) { eclatee = false; bEclatee.setAttribute('aria-pressed', 'false'); }
    if (on) tete(false);
    if (!on) calqueProf.replaceChildren();
    majTrajet();
    if (on && sens > 0) auCollet?.('depart');
    panneau.dispatchEvent(new CustomEvent('descente', { bubbles: true, detail: { on: !!on, sens } }));
  }
  bDescente.addEventListener('click', (ev) => { if (ev.detail > 1) return; const arret = !!descente && !descente.arrive; descendre(!arret); if (arret) vueDepart(); }); // (arrêtée en route : la caméra revient au fond)
  majTrajet();
  // « Trou » : la vue d'ensemble en direct, d'où qu'on vienne ; une autre vue ouverte, « Descendre » repart du collet
  const redescendre = () => { prochainSens = 1; majTrajet(); };
  function vueTrou() {
    sequence(false);
    if (descente) descendre(false);
    voirCouronne(false); if (eclatee) poserEclatee(false); tete(false);
    redescendre(); vueDepart();
  }
  panneau.querySelector('[data-trou]').addEventListener('click', vueTrou);
  suivreVues(panneau, redescendre);
  lienCatalogue(panneau, serie);

  // ---------------------------------------------------------------- séquence (bouton « Séquence »)
  // Tout le cycle, chapitre par chapitre (CHAPITRES), avec sa propre horloge (temps réel : elle marche aussi quand la
  // simulation est en pause) : chaque chapitre pose sa vue (fond, pièces, tête, la couronne de près, trajet dans les
  // tiges, collet) et l'état à montrer, à la place de l'état de la machine. Barre : chapitre précédent, pause, suivant.
  const trajetT = () => dureeTrajet(profVue); // durée d'un trajet dans les tiges (s) : 150 m → 17 s (coupe-trajet.js)
  // (tube plein et tube vide : plus long, la caméra longe aussi les 3 m du tube)
  const dureeContenu = (c) => (c.d === 'T' ? trajetT() * (c.objet === 'ti' ? 1.15 : c.objet === 'tv' ? 1 : 1.05) : c.d);
  /** Durée réelle d'un chapitre (s), son avance u (0 à 1) au temps t (s), et l'inverse (coupe-coups.js : ralentis compris). */
  const dureeChap = (c) => (c.rythme ? c.d : dureeContenu(c));
  const uDe = (c, t) => avanceA(c, t, dureeContenu(c)), tDe = (c, u) => tempsA(c, u, dureeContenu(c));
  /** La phrase du moment m est-elle arrivée dans l'étape en cours ? (coupe-pedago.js ideeA) */
  const phraseVenue = (m) => { const c = CHAPITRES[seq.i]; return seq.t >= arriveePhrase(c, m, dureeContenu(c)) - 1e-6; };
  // étape gardée : quitter la séquence (Trou, Bit, Head, Pièces, Descendre) ne la perd plus. « Séquence » y ramène, et le
  // bouton la dit ; null : rien de commencé, ou séquence finie (l'onglet la retient aussi : coupe-commandes.js)
  let gardee = null, reprise = null; // reprise : { i, t, pose }, l'instant où on l'a quittée, et l'angle choisi
  function garderEtape(i) {
    if (i === gardee) return;
    gardee = i;
    direEtapeGardee(bSequence, i, CHAPITRES);
    panneau.dispatchEvent(new CustomEvent('etapegardee', { bubbles: true }));
  }
  /** Lance la séquence (on) au chapitre i, ou l'arrête (la vue reste où elle est). */
  function sequence(on = !seq, i = 0) {
    if (!on && !seq) return false;
    if (on) {
      voirCouronne(false);
      if (descente) descendre(false);
      poserCarotte(true); // (enlevée avant : le core manquait dans toute la séquence, et l'étape 10 le nommait)
      seq = { i: -1, t: 0, pause: false, fini: false, attend: false, compte: null, tr: null, lu: null }; // (compte : s avant qu'elle continue d'elle-même, ou null)
      chargerTete().catch((err) => console.error(err)); // la vue « Tête » sert dès le 3e chapitre
      vueDepart();
      allerChapitre(i);
    } else { reprise = seq.fini ? null : { i: seq.i, t: seq.t, pose: { lacet: vueLibre.pose.voulu.lacet, tangage: vueLibre.pose.voulu.tangage } }; if (seq.fini) garderEtape(null); seq = null; sautEau = true; TT?.oublier(true); } // (l'eau reprend d'un coup le débit de la foreuse ; les mots de l'étape quittée s'effacent, foreuse en pause aussi)
    bSequence.setAttribute('aria-pressed', String(!!seq));
    barreSeq.hidden = !seq;
    panneau.classList.toggle('en-sequence', !!seq);
    if (!seq) { calqueProf.replaceChildren(); aTailler = true; } // (l'aide des gestes revient : la règle se repose au-dessus, petite fenêtre aussi)
    majBarre();
    panneau.dispatchEvent(new CustomEvent('sequence', { bubbles: true, detail: { on: !!seq } }));
    return !!seq;
  }
  /** « Séquence » ramène à l'instant où on l'a quittée, et elle joue. */
  function reprendre() {
    const r = reprise?.i === gardee ? reprise : null;
    sequence(true, gardee ?? 0);
    if (!r) return;
    allerInstant(r.i, r.t);
    if (Math.abs(r.pose.lacet) + Math.abs(r.pose.tangage) > 0.01) vueLibre.explorer(r.pose); // (l'angle choisi tient, comme d'une étape à l'autre)
    majBarre();
  }
  /** Va au temps t (s) de l'étape i (reprise, barre de la séquence : coupe-avance.js). */
  function allerInstant(i, t) { allerChapitre(i, uDe(CHAPITRES[i], t)); seq.t = t; }
  /** Va au chapitre i (u : où dans le chapitre, de 0 à 1) et pose sa vue, sans arrêter la séquence. saut : faux quand
   * la séquence passe d'elle-même au chapitre suivant (l'eau garde alors son élan : la pompe s'arrête en douceur). */
  function allerChapitre(i, u = 0, saut = true) {
    if (!seq) return;
    i = Math.max(0, Math.min(CHAPITRES.length - 1, i));
    const c = CHAPITRES[i];
    const autre = i !== seq.i;
    seq.i = i;
    seq.t = tDe(c, Math.max(0, Math.min(1, u)));
    if (seq.fini) seq.pause = false; // (étape choisie après la fin : elle joue)
    seq.fini = seq.attend = seq.retenue = false; seq.morceau = seq.lent = seq.compte = null;
    garderEtape(i);
    if (autre) {
      if ((c.vue === 'pieces') !== eclatee) poserEclatee(c.vue === 'pieces');
      if (sansCarotte) poserCarotte(true); // (enlevée pour regarder une étape : la suivante en parle)
      entiere = false; TT?.entiere(false); bEntiere.setAttribute('aria-pressed', 'false'); // (sinon la tête reste fermée sur ce que l'étape montre)
      tete(c.bas != null ? ecartSequence(c, u).tete : c.vue === 'tete'); // en arrivant dans la vue « Tête », son cadrage est posé d'un coup
      // fondu de caméra depuis le cadrage précédent (même scène et pas trop loin, sinon coupe franche)
      seq.tr = camPrec.ok ? { c: camPrec.c.clone(), v: camPrec.v.clone(), tete: camPrec.tete, zoom: camPrec.zoom || 1, t: 0 } : null; // (première image de la coupe : posée d'un coup ; la caméra partait du milieu du core)
      vueSuite();
      seq.plat = vueLibre.explore(); // (angle gardé : le tube entier se montre à plat, pas en perspective)
    }
    TT?.oublier(saut); // saut : pas un mouvement (l'eau de la tête ne saute qu'avec un vrai saut)
    if (saut) sautEau = true; // l'eau prend d'un coup le débit du chapitre
    majBarre();
  }
  /** Séquence arrêtée ? (en pause, finie, ou qui attend un clic ; celle qui va continuer d'elle-même joue encore) */
  const arretee = () => seq.pause || seq.fini || (seq.attend && seq.compte == null);
  /** Barre de la séquence : numéro et titre du chapitre, minutage de la vidéo Fordia, lecture ou pause. */
  function majBarre() {
    if (!seq) return;
    const c = CHAPITRES[seq.i];
    const n = `${seq.i + 1}/${CHAPITRES.length}`;
    if (seqNum.textContent !== n || seqTitre.textContent !== c.titre) {
      seqNum.textContent = n;
      seqTitre.textContent = c.titre;
      texte.dataset.titre = `${c.titre} · vidéo Fordia ${c.fordia}`; // (affiché par « Détails » : la barre montre l'idée clé)
    }
    bRevoir.classList.toggle('sans', !coupARevoir(c, dureeChap(c)));
    bSuivant.disabled = seq.fini;
    const suite = seq.attend && (pasSeq || !vueLibre.prise) && seq.t >= dureeChap(c) - 1e-3; // (pas à pas, ou vue rendue par « Vue de départ » : fin de l'étape)
    const ref = seq.compte != null ? `${seq.fini ? 'Fin. Elle recommence' : `${vueLibre.prise ? 'Ta vue est gardée : la' : 'La'} suite`} dans ${Math.max(1, seq.compte)} s`
      : suite ? `Fin de l'étape : › ${tactile ? '' : 'ou Espace '}pour continuer`
      : seq.attend ? `${vueLibre.prise ? 'Ta vue est gardée : la' : 'La'} séquence attend. ▶ pour continuer.`
        : c.vue === 'tete' && !TT ? ((seq.pret = teteRatee) ? 'Pièces de la tête pas reçues : recharge la page.' : 'Chargement des pièces de la tête…') : `Vidéo Fordia ${c.fordia}`;
    if (seqRef.textContent !== ref) { seqRef.textContent = ref; barreSeq.classList.toggle('attend', seq.attend || seq.compte != null); barreSeq.classList.toggle('suite', suite && seq.compte == null); }
    const etat = seq.fini ? 'rejouer' : arretee() ? 'lecture' : 'pause';
    if (etat !== seq.lu) {
      seq.lu = etat;
      bLecture.innerHTML = etat === 'rejouer' ? ICONE.depart : ICONE[etat];
      const nom = etat === 'rejouer' ? 'Revoir la séquence depuis le début' : etat === 'lecture' ? 'Lecture' : 'Pause';
      bLecture.setAttribute('aria-label', nom);
      bLecture.title = nom;
      panneau.dispatchEvent(new CustomEvent('lecture', { bubbles: true })); // (le gros bouton de l'écran suit : ecran.js)
    }
  }
  /** Lecture ou pause de la séquence (ou de la descente le long des tiges). Une vue tenue par l'utilisateur en fin de
   *  chapitre retenait la séquence : la relancer rend la caméra. */
  function basculer() {
    if (descente) { descente.pause = !descente.pause; panneau.dispatchEvent(new CustomEvent('lecture', { bubbles: true })); return; }
    if (seule()) { seulePause = !seulePause; direSeule(); return; }
    if (!seq) return;
    if (seq.fini) { allerChapitre(0); seq.pause = false; } else if (seq.attend && seq.compte == null) {
      seq.pause = seq.attend = false;
      if (seq.t >= dureeChap(CHAPITRES[seq.i]) - 1e-3) allerChapitre(seq.i + 1, 0, false); else vueSuite(); // (la suite tout de suite)
    } else seq.pause = !seq.pause;
    majBarre();
  }
  /** « Pas à pas » : la séquence s'arrête à la fin de chaque étape ; « › », Espace ou la télécommande : la suite. */
  function pasAPas(on = !pasSeq) { pasSeq = !!on; if (seq?.attend && !pasSeq && !vueLibre.prise) seq.attend = false; bPas.setAttribute('aria-pressed', String(pasSeq)); majBarre(); return pasSeq; }
  /** Chapitre d'avant (−1 ; plus de 2 s dans le chapitre : son début) ou d'après (1) ; il joue, même en pause. Hors
   *  séquence (Trou, Bit, Head, Pièces) : retour à l'étape gardée. À la dernière étape, « › » va à sa fin et y reste. */
  function voisin(n) {
    if (!seq) { reprendre(); return; }
    if (n > 0 && seq.i === CHAPITRES.length - 1) { if (!seq.fini) { commencerFondu(); allerInstant(seq.i, dureeChap(CHAPITRES[seq.i])); } return; }
    seq.pause = false;
    allerChapitre(n < 0 ? (seq.t > 2 || seq.i === 0 ? seq.i : seq.i - 1) : seq.i + 1, 0, !(n > 0 && seq.attend)); // (elle attendait : la suite sans saut)
    majBarre();
  }
  /** « Revoir le coup » : une demi-seconde avant le ralenti de l'étape, puis il rejoue. La vue tenue reste ; arrêté (pause,
   *  attente), l'étape attend ensuite à sa fin. Rend vrai s'il y a un coup à revoir. */
  function revoir() {
    const c = CHAPITRES[seq?.i], q = c && coupARevoir(c, dureeChap(c), seq.t);
    if (!q) return false;
    commencerFondu(); TT?.oublier(true); sautEau = true; // (retour en arrière : un fondu, pas un mouvement)
    seq.retenue ||= seq.pause || seq.attend;
    seq.t = q.t; seq.lent = q.lent; seq.pause = seq.fini = seq.attend = false; seq.morceau = null;
    majBarre();
    return true;
  }
  barreSeq.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-seq]');
    if (!b || !seq) return;
    const a = b.dataset.seq;
    if (a === 'lecture') basculer(); else if (a === 'pas') pasAPas(); else if (a === 'revoir') revoir(); else voisin(a === 'prec' ? -1 : 1);
  });
  // barre de la séquence : cliquer ou glisser y va (coupe-avance.js)
  const patience = creerPatience(vue);
  let pauseAvant = false;
  const avance = creerAvance(barreSeq.querySelector('.sm-seq-barre'), {
    etapes: () => CHAPITRES.map((c, i) => ({ nom: ETAPES[i].court, duree: dureeChap(c), coups: coupsDe(c, dureeChap(c)) })),
    aller(i, t, premier) { if (!seq) return; if (premier) commencerFondu(); allerInstant(i, t); seq.tr = null; },
    tenir(on) { if (!seq) return; if (on) { pauseAvant = seq.pause && !seq.fini; seq.fini = seq.attend = false; seq.pause = true; } else seq.pause = pauseAvant; majBarre(); },
  });
  bSequence.addEventListener('click', () => {
    if (!seq) reprendre();
  });

  // ---------------------------------------------------------------- ligne de la séquence complète et texte court
  // Les 20 étapes (CHAPITRES) en points regroupés par phases : l'étape en cours en orange, les étapes passées marquées.
  // Clic sur une étape : en séquence, aller à ce chapitre ; sinon, lancer la séquence à ce chapitre. Au doigt : coupe-ligne.js.
  ligneAuDoigt(ligne);
  ligne.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-chap]');
    if (!b) return;
    const i = Number(b.dataset.chap);
    if (!seq && teteOn && TT && CHAPITRES[i].lecon != null) { tenirLecon(CHAPITRES[i].lecon); return; } // (vue « Tête » : elle y reste)
    if (seq) { seq.pause = false; allerChapitre(i); majBarre(); } else sequence(true, i); // (l'étape choisie joue)
  });
  /** Simulation en direct : l'étape de la ligne d'après l'état du cycle (k : fin de passe et remontée, champ k des
   *  chapitres ; passe ; leçon de la vue « Tête » pendant le forage : son plan, lecon0 à lecon4). Rend { i, cle } (cle :
   *  moment hors des chapitres, texte court de COURTS_DIRECT). */
  const FIN_DIRECT = { descend: 0.34, accroche: 0.372 }; // (k : en direct, l'overshot descend jusque-là, puis on lit « accroché » avant que les verrous se replient)
  let vuRetrait = false; // une fin de passe vue : la passe suivante commence par « Le forage reprend »
  function etapeDirecte(k, fore, passe, eau, plan) {
    if (k != null) {
      vuRetrait = true;
      const i = CHAPITRES.findIndex((c) => c.k && k < (FIN_DIRECT[c.id] ?? c.k[1]));
      return { i: i >= 0 ? i : I_DERNIER_K, cle: null };
    }
    if (passe >= PASSE_REPRISE) vuRetrait = false;
    const lecon = /^lecon(\d+)$/.exec(plan || '');
    if (lecon) { const i = CHAPITRES.findIndex((c) => c.lecon === Number(lecon[1])); if (i >= 0) return { i, cle: null }; }
    if (plan === 'plein' || (fore && passe > PASSE_PLEIN)) return { i: I_PLEIN, cle: null };
    if (fore) return { i: vuRetrait ? I_REPRISE : I_FORAGE, cle: null };
    return { i: I_FORAGE, cle: (eau || 0) > 0.3 ? 'eau' : 'arret' };
  }
  /** Ligne et texte court : étape i (chapitre, compté de 0), cle (moment hors des chapitres) et étiquette du moment
   *  (profondeur, numéro de tige, mètres forés). On ne touche au document que si ça change. */
  const ligneVue = { i: -1, p: -1, cle: undefined, etq: null }, cadenceEtq = creerCadence(), cadenceTexte = creerCadence();
  function majEtape(i, cle, etq, p = i) { // (p : point allumé ; dans une vue qui ne suit pas le cycle, l'étape où « Séquence » ramène : un anneau vide)
    if (p !== ligneVue.p || (p !== i) !== ligneVue.garde) {
      ligneVue.p = p; ligneVue.garde = p !== i;
      ligne.classList.toggle('garde', ligneVue.garde);
      ptsLigne.forEach((b, j) => {
        b.classList.toggle('passee', j < p);
        if (j === p) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      phLigne.forEach((li, j) => {
        const pts = PHASES[j].etapes;
        li.classList.toggle('ici', !ligneVue.garde && pts.some((e) => e.i === p));
        li.classList.toggle('passee', pts.at(-1).i < p);
      });
    }
    if (i !== ligneVue.i || cle !== ligneVue.cle || !seq !== ligneVue.hors) {
      const [court, cleLigne] = cle ? COURTS_DIRECT[cle] : [ETAPES[i].court, ETAPES[i].ligne];
      ligneVue.hors = !seq;
      elPh.textContent = ETAPES[i].phase;
      elNum.textContent = cle || !seq ? '' : `${i + 1}/${CHAPITRES.length}`; // (hors séquence, un seul numéro : celui du bouton « Séquence »)
      elCourt.textContent = court;
      elCle.innerHTML = cleLigne; // textes de COURTS (constantes du fichier, gras des mots clés)
      elCle.hidden = !cleLigne;
    }
    if (etq !== ligneVue.etq && cadenceEtq(etq, tReel)) { elEtq.textContent = etq; elEtq.hidden = !etq; ligneVue.etq = etq; }
    ligneVue.i = i; ligneVue.cle = cle;
  }
  /** Avance la séquence (temps réel) et rend ce qu'il faut montrer : l'état de la machine (k, passe, fore, rpm, eau),
   *  la caméra le long du trou (cam : { x, d } dans le repère du trou, d : distance relative), la place de l'overshot et
   *  des tubes pendant les trajets (pos), l'eau qui pousse le tube vide (eauTiges : bout de sa lance). */
  function etatSequence(dtR) {
    let c = CHAPITRES[seq.i];
    const pret = c.vue !== 'tete' || !!TT || teteRatee; // vue « Tête » pas encore chargée : on l'attend (pas reçue : on continue sans elle)
    if (seq.pret !== pret) { seq.pret = pret; majBarre(); }
    const lent = !!seq.lent && seq.t >= seq.lent[0] && seq.t < seq.lent[1]; // (« Revoir » : le coup d'une étape sans ralenti repasse au ralenti)
    if (seq.lent && seq.t >= seq.lent[1]) seq.lent = null;
    const dtT = seq.pause || seq.fini || !pret ? 0 : dtR * (lent ? VITESSES.r : 1); // temps qui passe dans le chapitre
    seq.t += dtT;
    // la vue est tenue par l'utilisateur : la séquence ne la lui reprend pas, elle attend à la fin du chapitre (ou juste
    // avant que le chapitre change de vue), jusqu'à « Lecture », « › » ou « Vue de départ » (François, 2026-12-21 :
    // « lorsque je veux bouger la caméra je suis bloqué »)
    // (chapitre de l'écart : la vue change deux fois ; « Pas à pas » : même attente, mais seulement à la fin de l'étape ;
    // une fois en attente, elle y reste : « Vue de départ » rend la vue, et rien d'autre)
    const prise = vueLibre.prise, tient = prise || seq.attend;
    const bord = c.bas != null ? ECART_U.find((b) => seq.t - dtT < tDe(c, b) - 1e-6) : null;
    const change = tient && bord != null, tFin = change ? tDe(c, bord) - 1e-3 : dureeChap(c);
    const attend = (tient || pasSeq || seq.retenue) && !seq.fini && seq.t >= tFin && (change || seq.i < CHAPITRES.length - 1);
    if (attend) seq.t = tFin;
    if (attend !== seq.attend || (attend && prise !== seq.prise)) { seq.attend = attend; seq.prise = prise; majBarre(); }
    // elle n'attend pas un clic (François : « pas trop de clique ») : la souris immobile, elle continue, et la fin ramène au début.
    // Sauf en « Pas à pas », en pause, après « Revoir » en pause, sous un panneau ouvert, et à la fin, la vue tenue.
    const compte = pasSeq || seq.retenue || panneau.inert || (seq.fini ? prise : !attend || seq.pause) ? null : patience.reste(dtR, seq.fini ? FIN_SEQUENCE : ATTENTE);
    if (compte == null) patience.zero();
    if ((compte == null) !== (seq.compte == null) || (compte != null && Math.ceil(compte) !== seq.compte)) { seq.compte = compte == null ? null : Math.ceil(compte); majBarre(); }
    if (compte === 0) {
      const debut = seq.fini;
      if (debut) commencerFondu();
      seq.pause = seq.attend = false; seq.compte = null;
      if (debut || seq.t >= dureeChap(c) - 1e-3) allerChapitre(debut ? 0 : seq.i + 1, 0, debut); else vueSuite(); // (la suite)
      c = CHAPITRES[seq.i];
      majBarre();
    } else if (seq.t >= dureeChap(c) && !attend && !seq.fini) {
      if (seq.i < CHAPITRES.length - 1) { allerChapitre(seq.i + 1, 0, false); c = CHAPITRES[seq.i]; } else { seq.t = dureeChap(c); seq.fini = true; seq.pause = true; }
      majBarre();
    }
    const u = uDe(c, seq.t);
    // coup de l'étape : le cycle montré avance moins vite (dtS) ; la caméra s'approche un peu (gros, 0 à 1, en douceur, en
    // temps réel), dès 0,5 s avant le ralenti et jusqu'à 0,3 s après (valeurs non validées)
    const q = morceauA(c, seq.t), marque = (!seq.fini && (lent ? 'r' : q?.marque)) || '';
    const dtS = attend ? 0 : dtT * (lent ? 1 : VITESSES[marque] ?? 1); // (elle attend : image arrêtée comme en pause, noms gardés)
    if (q !== seq.morceau) { // morceau qui revient en arrière (le coup revu plus lentement) : fondu, et pas un mouvement
      if (seq.morceau && q && q.u0 < seq.morceau.u1 - 1e-6) { commencerFondu(); TT?.oublier(true); sautEau = true; }
      seq.morceau = q;
    }
    const gVoulu = lent || presDuCoup(c, seq.t) ? 1 : 0;
    seq.gros = seq.gros == null ? gVoulu : seq.gros + (gVoulu - seq.gros) * (1 - Math.exp(-dtR * 2.5));
    // avance dans toute la séquence (barre orange sous le titre)
    let avant = 0, total = 0;
    CHAPITRES.forEach((ch, j) => { const d = dureeChap(ch); total += d; if (j < seq.i) avant += d; });
    const p = (avant + seq.t) / total;
    if (Math.abs(p - (seq.p ?? -1)) > 0.0005) { seq.p = p; seqAvance.style.transform = `scaleX(${p.toFixed(4)})`; }
    const s = { dt: dtS, u, c, marque, gros: seq.gros, k: null, passe: 0.5, fore: false, rpm: 0, eau: 0, lecon: c.lecon ?? null, cam: null, pos: null, objX: null, eauTiges: null };
    if (c.vue === 'pieces') { // chapitre 1 : la bit de près, trois rangs, puis l'overshot sort l'inner tube
      s.E = presenterEnsembles(u * T_ENSEMBLES, X_LANCE, (1.05 * base.hv * tanR) / tanV / 2, -L_TUBE); if (seq.plat) s.E.loin = 0;
      s.bit = s.E.bit; s.rpm = 25 * s.E.tours;
      if (seq.bitVue && !s.bit) commencerFondu(); // (de la bit aux trois rangs, à l'autre bout du carottier : un fondu, pas un vol)
      seq.bitVue = s.bit;
    }
    if (c.k) { s.k = mixage(c.k[0], c.k[1], u); s.passe = 1; } // (fin de passe : tube plein, 3 m de carotte, même en arrivant droit au chapitre)
    if (c.passe) s.passe = mixage(c.passe[0], c.passe[1], u);
    if (c.fore || c.lecon != null) { s.fore = true; s.rpm = 560; s.eau = 1; }
    if (c.id === 'leve') s.eau = pompeQuiArrete(u); // la pompe s'arrête : l'aiguille retombe, l'eau fonce ; puis seulement, on lève
    if (c.id === 'roulements') s.rpm *= entre(u, DEPART_U, DEPART_U + 0.03); // les tiges partent, le tube reste immobile
    if (c.id === 'forage') { const D = debutForage(u * DUREE_FORAGE); s.passe = D.passe; s.fore = D.fore; s.eau = D.eau; s.arrive = D.arrive; s.bit = D.bit; } // la bit seule d'abord (coupe-bit.js)
    if (c.id === 'reprise') { // l'eau coule depuis l'étape 16 (même débit : debitDe) ; on tourne à quelques pouces du fond, la bit descend en tournant et touche le roc, puis on avance (manuels Boart Longyear, p. 4-2, et CME, p. 47)
      s.eau = 0.8; s.recul = LEVEE * (1 - reposeBit(u)); s.rpm *= entre(u, COUPS.tourne, COUPS.tourne + 0.07); s.fore = u >= COUPS.touche; // (l'eau de retour reste propre tant que la bit ne coupe pas)
      s.passe = c.passe[1] * Math.max(0, (u - COUPS.avance) / (1 - COUPS.avance));
    }
    // (distance selon le rayon du trou : réglée en BQ ; en NQ, trou 1,26 fois plus large, la caméra recule d'autant,
    // sinon la paroi du trou et la couronne sortaient du cadre en haut et en bas)
    // casse de la carotte, en deux temps : d'abord de tout près sur la paroi du haut (l'arrache-carotte descend dans son
    // cône et serre, l'écart se ferme), puis on recule, juste avant la casse, pour voir les deux parois et le bout cassé au
    // milieu du cadre. Objectif long (zoom, comme au chapitre de l'écart) : la carotte, ronde et devant le plan de coupe,
    // ne grossit plus par-dessus les pièces (cadrages à l'œil, valeurs non validées).
    if (c.vue === 'pres') {
      const w = entre(s.k, 0.048, 0.063), etroit = 1 - Math.min(1, tanH / Math.tan(0.52));
      s.cam = {
        x: mixage(xEcart - 0.12 + 0.1 * etroit, -0.46 + 0.1 * etroit, w), y: mixage((R.carotte + R.trou) / 2 + 0.012, 0, w),
        d: Math.exp(mixage(Math.log(0.25), Math.log(0.6), w)) * K_TROU, face: mixage(1, 0.6, w), zoom: 4, noms: true,
      };
    }
    // forage (chapitres 2 et 20) : tout le carottier d'abord, puis on s'approche du bas : la carotte passe dans la couronne
    // et l'arrache-carotte et monte dans le tube intérieur ; ses pièces sont nommées (demande de François, 2026-12-20 :
    // « on ne voit pas les pièces » ; large : part du cadrage de base ; valeurs non validées, à l'œil)
    if (c.vue === 'fond') {
      const w = c.bit ? 1 : entre(u, COUPS.touche + 0.03, COUPS.avance - 0.02), etroit = 1 - Math.min(1, tanH / Math.tan(0.52)); // (chapitre 20 : de tout près sur la bit qui touche le roc, puis un peu plus loin, avant que la rotation parte)
      // (chapitre 2 : d'abord la couronne entière qui coupe le roc, vue de trois quarts, puis elle s'ouvre)
      s.cam = { x: mixage(-0.42, -0.7, w) + 0.2 * etroit, y: 0.005, d: mixage(0.5, 0.66, w) * K_TROU, face: 0.6, zoom: 3, large: 0, bit: s.bit ?? 0, noms: c.bit ? s.bit < 0.02 : true };
    }
    // chapitre de l'écart (ecartSequence) : la vue « Tête », puis le bas du carottier, de loin (comme la vue de près de
    // l'arrache-carotte), puis de côté et à plat sur tout le bas du carottier, puis de tout près sur l'écart (y : hauteur
    // visée ; d : distance, soit la largeur vue). De près, la caméra recule et son objectif s'allonge d'autant (zoom) :
    // même largeur vue, mais presque sans perspective, comme un dessin en coupe (sinon la carotte, ronde et toute
    // proche, cache et déforme le plan de coupe). Cadrages à l'œil, valeurs non validées.
    if (c.bas != null) {
      const E = s.ecart = ecartSequence(c, u);
      if (E.tete !== teteOn) { tete(E.tete); sautEau = true; } // (l'eau du fond est déjà là quand on y revient)
      if (E.tete) s.rpm = s.eau = 0; // à la surface : ni rotation, ni eau
      if (!E.tete) {
        const m3 = (a, b, c) => mixage(mixage(a, b, E.pres), c, E.serre);
        // vue étroite (téléphone debout) : visée glissée vers la couronne, sinon elle sortait du cadre (bas allongé)
        const etroit = 1 - Math.min(1, tanH / Math.tan(0.52));
        s.cam = {
          x: m3(-0.6 + 0.35 * etroit, xEcart - 0.12 + 0.32 * etroit, xEcart + 0.015), y: m3(0.15, (R.carotte + R.trou) / 2 - 0.004, (R.carotte + R.extI) / 2),
          d: Math.exp(m3(...D_ECART.map((v, i) => Math.log(dEcart(i))))),
          face: mixage(0.55, 1, E.pres), // (de loin : un peu plus de face qu'avant, la carotte cachait le bas allongé)
          zoom: mixage(1, 5, E.pres),
        };
      }
    }
    if (c.vue === 'suivi' || c.vue === 'collet') {
      const P = -trou.collet, w = avanceTrajet(c.objet, u, P + X_LANCE); // (trou montré, départs et arrivées : coupe-trajet.js)
      // caméra le long du tube : rel sous le bout de la lance ; large : tout le tube dans le cadre, objectif long (à plat)
      const lgT = -X_LANCE, etroit = 1 - Math.min(1, tanH / Math.tan(0.52)), suit = (x) => {
        const q = cadrerSuivi(c.objet, u, { lg: lgT, lgTete: lgT - L_TUBE, ovHaut, ovBouche, cible: c.objet === 'ti' ? xBagueHaut() - X_LANCE : c.objet === 'tv' && TV.cat ? xBilleTV() - X_LANCE : null, tanR, tanV, tanH, etroit, l: vueL, plat: seq.plat });
        q.x = x + q.rel; return q;
      };
      s.pos = {};
      if (c.objet === 'ov') { // du collet jusqu'au-dessus de la tête (la vue « Tête » prend la suite)
        // (arrivée : où le chapitre suivant le reprend, à mi-chemin de sa descente en direct ; caméra : sur le bas du
        // overshot, allongé comme la tête, valeurs à l'œil)
        const nez = mixage(-P - 0.5, X_LANCE - 1, w);
        s.pos.ov = nez - 0.02;
        s.cam = suit(nez);
        s.objX = nez;
      } else if (c.objet === 'ti') { // de la bague d'appui jusqu'au collet
        const lance = mixage(X_LANCE - 0.09, -P + 0.5, w);
        s.pos.ti = lance - X_LANCE;
        s.pos.ov = lance;
        s.cam = suit(lance); // la tête, puis les 3 m de carotte qui défilent, puis tout le tube (coupe-trajet.js)
        s.cam.x += retardCamera(X_LANCE - 0.09 - lance);
        s.objX = lance;
      } else if (c.objet === 'tv') { // du collet jusqu'au-dessus de la bague d'appui
        const lance = mixage(-P + 0.3, X_LANCE - 0.67, w);
        s.pos.tv = lance - X_LANCE;
        s.pos.ti = null;
        s.pos.ov = null;
        s.cam = suit(lance); // la tête, la bille et l'eau qui pousse (coupe-trajet.js)
        s.cam.x -= retardCamera(lance + P - 0.3);
        s.objX = lance;
        s.eauTiges = lance;
        s.eau = 0.8;
      } else { // collet : le tube plein sort par le haut des tiges, puis le tube vide y entre
        const q = passageCollet(u, -P, -X_LANCE, 0.9, etroit); // (arrêt sur le bout cassé de la carotte, puis le tube vide : coupe-trajet.js)
        s.pos.ti = q.ti == null ? null : q.ti - X_LANCE;
        s.pos.ov = q.ti;
        s.pos.tv = q.tv == null ? null : q.tv - X_LANCE;
        s.pos.yTi = q.yTi; s.cam = q.cam;
      }
    }
    return s;
  }
  // ---------------------------------------------------------------- pièces qui bougent (coupe du trou)
  // Demande de François (2026-12-17) : « on doit voir quelle pièce bouge ». Chaque image, on compare la place des
  // ensembles qui glissent le long du trou (overshot, tube plein, tube vide, tiges avec le tube extérieur, haut de la
  // carotte pendant le forage) : celui qui bouge devient orange, avec son nom, une flèche et un mot ; ceux qui bougent
  // ensemble (même vitesse) n'ont qu'un nom. La rotation des tiges se dit aussi (sans orange : les rayures la montrent).
  // Chaque nom reste 0,4 s après l'arrêt (pas de clignotement) ; en pause, il reste.
  const MOB = {
    overshot: ['Overshot (au bout du câble)', false], ti: ['Full inner tube (tube intérieur plein)', false], tv: ['Empty inner tube (tube intérieur vide)', false],
    tiges: ['Rods and outer tube (tiges et tube extérieur)', true], carotte: ['Core (carotte)', false],
  };
  const ENSEMBLES_MOB = {
    'overshot+ti': 'Overshot and full inner tube (overshot et tube intérieur plein)', 'ti+tiges': 'Rods and tubes (tiges et tubes)',
    'carotte+ti+tiges': 'Rods, tubes, broken core (tiges, tubes et carotte cassée)', 'carotte+ti': 'Inner tube and core (tube intérieur et carotte)',
    'tiges+tv': 'Rods and tubes (tiges et tubes)',
  };
  const MATS_MOB = { overshot: matsOvershot, ti: TI.mats, tv: TV.mats, tiges: [matExt, matTige, matJoint, matCouronne, matJaune], carotte: [TI.carotte.material, ...cassure.matsCarotte] }; // [accroche A7]
  // Ensemble qui bouge : un trait orange fin au bord apparent de ses pièces (lisere.js, mode trait, comme la vue « Tête » ;
  // composé avec les faces coupées des aciers et le relief), de largeur constante à l'écran, sans remplissage : toutes les
  // pièces gardent leur vraie couleur. Avant : liseré au reflet rasant et remplissage orange faible ; quand tout bougeait,
  // tout l'écran tournait à l'orange. Programme compilé avec le trait dès la création (force 0 : rien), allumé par sa
  // force seule (pas de recompilation en route) ; les pièces du catalogue, chargées plus tard, le reçoivent à leur création
  // (chargerPieces).
  for (const m of new Set(Object.values(MATS_MOB).flat())) lisereBouge(m, 0, { trait: true });
  // Ensembles soulignés : MAX_SOULIGNES au plus. Chaque bloc qui bouge souligne d'abord la pièce où mène le trait de son
  // nom (yMob : les tiges, sinon l'overshot ou la carotte, sur l'axe, sinon le tube intérieur), puis, s'il reste de la
  // place, ses autres pièces : tiges, tube et carotte qui montent ensemble → tiges et carotte (le dehors et le dedans ;
  // le nom dit le reste). Ordre des blocs et des pièces : celles du cycle du câble (wireline) d'abord, celles dont on
  // parle ; les tiges (le décor qui tourne) en dernier.
  const ORDRE_SOULIGNE = ['overshot', 'carotte', 'tv', 'ti', 'tiges'];
  const porteNom = (ids) => ['tiges', 'overshot', 'carotte'].find((id) => ids.includes(id)) || ids[0];
  let soulignesCoupe = [];
  /** Ensembles à souligner parmi ceux qui bougent (bougeMob). */
  function choisirSoulignes() {
    const rang = (id) => ORDRE_SOULIGNE.indexOf(id);
    const blocs = [...bougeMob.values()].map((b) => [...b.ids].sort((p, q) => rang(p) - rang(q))).sort((p, q) => rang(p[0]) - rang(q[0]));
    const ids = [];
    const prendre = (id) => { if (ids.length < MAX_SOULIGNES && !ids.includes(id)) ids.push(id); };
    for (const bloc of blocs) prendre(porteNom(bloc));
    for (const bloc of blocs) bloc.forEach(prendre);
    return ids;
  }
  const precMob = new Map(), bougeMob = new Map(); // clé (ids joints par +) → { ids, nom, verbe, sens, a, b (étendue, repère du trou), t }
  let horlogeMob = 0;
  /** liste : [id, visible, x (place, repère du trou), a, b (étendue de la pièce)] ; actif : faux en vue éclatée ou « Tête » ;
   *  cassee : fin de passe (la carotte ne rentre plus dans le tube : cassée, elle monte avec lui). */
  function mobiles(dt, actif, liste, cassee = false) {
    if (!actif) { bougeMob.clear(); precMob.clear(); return; }
    if (!(dt > 0)) return; // pause : les noms restent
    horlogeMob += Math.min(dtNoms, 0.1); // (temps réel : au ralenti, un mot restait des secondes après l'arrêt)
    const vits = [];
    for (const [id, vu, x, a, b] of liste) {
      const p = precMob.get(id);
      precMob.set(id, vu ? x : null);
      if (!vu || p == null) continue;
      const v = (x - p) / dt;
      if (Math.abs(v) > 0.004 && Math.abs(x - p) < 10) vits.push({ id, v, a: a ?? x, b: b ?? x }); // plus de 10 unités : saut
    }
    // ensembles : même sens, même vitesse (à 10 % près)
    vits.sort((p, q) => p.v - q.v);
    for (let i = 0; i < vits.length;) {
      let j = i + 1;
      while (j < vits.length && Math.sign(vits[j].v) === Math.sign(vits[i].v)
        && Math.abs(vits[j].v - vits[i].v) <= 0.1 * Math.max(Math.abs(vits[i].v), Math.abs(vits[j].v))) j++;
      const bloc = vits.slice(i, j), ids = bloc.map((m) => m.id).sort(), cle = ids.join('+');
      const seul = ids.length === 1;
      const nom = ENSEMBLES_MOB[cle] || (seul ? MOB[cle][0] : lierNoms(ids.map((id) => MOB[id][0])));
      const pl = seul ? MOB[cle][1] : true, sens = Math.sign(bloc[0].v);
      const verbe = cle === 'carotte' ? (sens < 0 ? (cassee ? 'cassée, elle monte' : 'entre dans le tube') : 'descend')
        : sens < 0 ? (pl ? 'montent' : 'monte') : (pl ? 'descendent' : 'descend');
      for (const [c, b] of bougeMob) if (c !== cle && b.ids.some((id) => ids.includes(id))) bougeMob.delete(c); // une pièce : un seul nom
      bougeMob.set(cle, { ids, nom, verbe, sens, a: Math.min(...bloc.map((m) => m.a)), b: Math.max(...bloc.map((m) => m.b)), t: horlogeMob });
      i = j;
    }
    for (const [c, b] of bougeMob) if (horlogeMob - b.t > 0.4) bougeMob.delete(c);
  }
  const aLEcran = (x, y, z, l, h) => { // point du trou (repère de tout) → calque des noms, ou null s'il est hors de la vue
    _f1.set(x, y, z).applyMatrix4(tout.matrixWorld).project(camera);
    return _f1.z > 1 || Math.abs(_f1.x) > 0.985 || Math.abs(_f1.y) > 0.97 ? null : { x: ((_f1.x + 1) / 2) * l, y: ((1 - _f1.y) / 2) * h, m: x };
  };
  const deBout = () => (bitVue > 0.6 && kFace > 0.5) || pivotBit.w > 0.9; // (bit vue de face)
  const vueBasse = () => hVue() < 330, partFace = () => (vueBasse() ? 0.6 : 0.68); // (de face, part de la hauteur : les noms tiennent à côté)
  /** Noms des pièces de la coupe du trou : celles qui bougent (flèche dans le sens du mouvement vu à l'écran), celles dont on
   *  parle, puis les noms facultatifs s'il reste de la place. items : [{ nom, verbe, x (ancre, repère du trou), xs (autres
   *  ancres possibles), y et z (hauteur et profondeur de l'ancre, 0 : axe), sens (±1), rot (rotation), info (sans mouvement), prio (nom
   *  facultatif, par priorité croissante) }] ; haut : écart au trou (plus grand pendant un trajet : les numéros des tiges
   *  passent dessous) ; enPlus : rectangles à laisser libres. Pose : coupe-noms.js. */
  const suivie = (p, x, s, l, h) => { if (p && s?.length) p.pointe = aLEcran(x, s[0], s[1], l, h); return p; }; // (s : [y, z] du point qui tourne avec la bit, nommerCouronne)
  function nommerBouge(items, haut, enPlus = []) {
    const l = lVue(), h = hVue(), liste = [];
    for (const it of items) {
      if (it.libre && seqJoue() && dansPhrase(it.nom, aides.phrase) < 0) continue; // (en marche : la pièce du chapitre et celles de la phrase, pas les autres)
      const pts = [], n0 = (it.xs || [it.x]).length;
      for (const [i, x] of (it.xs || [it.x]).entries()) {
        const p = suivie(aLEcran(x, it.y || 0, it.z || 0, l, h), x, it.suit, l, h); // (et le bord d'en face de la pièce, pour un nom posé de l'autre côté)
        if (p && it.choc) p.x = borne(p.x, 24, l - 24); // (le tube sort de la vue : le mot du coup reste au bord, le temps d'être lu)
        const q = it.bas ? suivie(aLEcran(x, it.bas[0], it.bas[1] || 0, l, h), x, it.bas.slice(2), l, h) : it.y && !it.z ? aLEcran(x, -it.y, 0, l, h) : null;
        if (p || q) pts.push({ k: i, ...ancreDouble(p || q, p && q) }); // (vue approchée : un seul de ses deux bords y est)
      }
      for (const [i, q] of (it.points || []).entries()) { const p = suivie(aLEcran(q[0], q[1], q[2], l, h), q[0], q.slice(3), l, h); if (p) pts.push({ ...p, m: p.m + 10 * (i + 1), k: n0 + i }); }
      if (!pts.length) continue;
      const x0 = it.xs ? it.xs[0] : it.x, verbe = it.verbe || '';
      _f1.set(x0, it.y || 0, 0).applyMatrix4(tout.matrixWorld).project(camera);
      _f2.set(x0 + (it.sens || 1) * 0.05, it.y || 0, 0).applyMatrix4(tout.matrixWorld).project(camera);
      const rot = it.rot || /^tourne/.test(verbe), eauQui = /^eau\b|\beau\b.*(sort|descend|passe)/i.test(`${it.nom} ${verbe}`);
      liste.push({
        nom: it.nom, etat: verbe, pts, cote: it.cote, bouts: it.bouts, vif: it.vif, enPlus: it.enPlus, etape: it.etape, piece: it.creux ? null : it.piece || piecesDuNom(it.nom), prio: it.choc ? -1 : it.prio || (it.info ? 0.5 : 0), // (le mot du coup d'abord)
        genre: it.choc ? 'choc' : eauQui ? 'eau' : rot || !it.info ? 'bouge' : '', icone: it.choc ? 'choc' : rot ? 'rot' : /^ne tourne/.test(verbe) ? 'fixe' : it.info ? '' : 'fl',
        ang: (Math.atan2(-(_f2.y - _f1.y) * h, (_f2.x - _f1.x) * l) * 180) / Math.PI,
      });
    }
    const rond = deBout() ? [aLEcran(carottier.position.x, 0, 0, l, h), aLEcran(carottier.position.x, 0, -R.trou, l, h)] : null; // (de face : aucun nom sur la bit)
    nomsCoupe.poser(liste, { l, h, zones: [...zonesVue(), ...enPlus, ...(rond ? zonesRond(...rond) : [])], max: maxNoms(), bords: rond ? bordsRond(...rond) : bordsDe(tout, R.trou), ecart: haut > 20 ? 46 : 9, dt: dtNoms, vite: nomsVite, ...deLEtape(), voir: voirTrou });
    rectsNoms.length = 0;
    rectsNoms.push(...nomsCoupe.rects, ...zonesVue());
  }
  // Noms des pièces du bas du carottier, de près au fond (chapitre de l'écart dans la coupe, cassure de la carotte) :
  // le terme anglais, puis le français ; version courte en vue étroite (téléphone debout), s'il y en a une. Priorité (si la
  // place manque, les premiers d'abord) : l'ordre de la table. [pièce, nom long, nom court]
  const NOMS_BAS = [
    ['boitier', 'Core lifter case (boîtier d\'arrache-carotte)', 'Core lifter case (boîtier)'],
    ['arrache', 'Core lifter (arrache-carotte)'],
    ['couronne', 'Bit (couronne)'],
    ['carotte', 'Core (carotte)'],
    ['interieur', 'Inner tube (tube intérieur)'],
    ['exterieur', 'Outer tube (tube extérieur)'],
    ['alesoir', 'Reaming shell (alésoir)'],
    ['arretoir', 'Stop ring (arrêtoir)'],
  ];
  const _bE = new THREE.Box3(), _mE = new THREE.Matrix4(), _mT = new THREE.Matrix4();
  /** Étendue d'une pièce le long du trou et son rayon extérieur (repère du trou, boîtes de ses triangles) : { x0, x1, y1 }. */
  function etendueTrou(obj) {
    _mT.copy(tout.matrixWorld).invert();
    let x0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    obj.traverse((o) => {
      if (!o.isMesh || o.userData.contour) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      _bE.copy(o.geometry.boundingBox).applyMatrix4(_mE.multiplyMatrices(_mT, o.matrixWorld));
      x0 = Math.min(x0, _bE.min.x); x1 = Math.max(x1, _bE.max.x); y1 = Math.max(y1, _bE.max.y);
    });
    return x1 > x0 ? { x0, x1, y1 } : null;
  }
  /** Vue « Pièces », arrêt sur la bit : boîtier d'arrache-carotte et alésoir, [de, à, place du nom dans la vue] (mesurés une fois). */
  let etBit = null;
  const etendueBit = () => (!basCat ? {} : (etBit ||= (() => { const b = etendueTrou(basCat.fixes[0].parts[0]), a = etendueTrou(basCat.alesoir.parts[0]); return { ...(b && { boitier: [b.x0, b.x1, -0.3] }), ...(a && { alesoir: [a.x0, a.x1, -0.1] }) }; })()));
  const _rv = new THREE.Raycaster(), _pv = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), _nv = new THREE.Vector2(), _xv = new THREE.Vector3();
  /** Vue « Couronne » : les noms du cadrage montré et à quoi sert chaque pièce (ROLES, coupe-pieces.js ; pas au téléphone) ;
   *  ancres dans le repère du trou, le nom le plus important d'abord. */
  function nommerCouronne(items, tourne, fore, dt) {
    const xB = carottier.position.x, A = ALLONGE, T = tubeAuFond(), fx = (T && basCat?.fixes[T === TV ? 1 : 0].parts) || [], large = lVue() >= 520 && !(vueBasse() && (kFace > 0.5 || pivotBit.w > 0.5));
    // ancres : [y, z] ; bas : même pièce, bord du bas de l'écran (nom posé dessous) ; xs : autres places le long du trou ;
    // points : autres points de la pièce [x, y, z]
    // (creux : un passage d'eau est un vide, le rayon y passe ; son point est calculé, pas vérifié)
    const nom = (n, id, verbe, xs, [y, z = 0, ...suit], bas = null, points = null) => items.push({ nom: n, verbe: verbe || (large ? ROLES[id] || '' : ''), x: xs[0], xs, y, z, suit, bas, points, creux: id === 'passages', info: true, ici: 16, prio: items.length + 1 });
    const long = (o, repli, fs = [0.5]) => { const e = o && etendueTrou(o); return e ? fs.map((f) => mixage(e.x0, e.x1, f)) : [repli]; };
    const bit = tourne ? (large ? 'tourne, coupe le roc' : 'tourne') : '', eau = fore ? 'l\'eau sort' : '';
    // 8 passages d'eau, un tous les 45° : bit arrêtée (ou image en pause) à n'importe quel angle, l'ancre va sur le plus proche (demi 0) ou au
    // milieu entre deux (demi 0,5 : la matrice) ; bit qui tourne : le nom reste sur l'ancre fixe, son point suit ce passage (3e et 4e valeurs)
    const { a, haut } = vueLibre.tour, t0 = haut * (a - angle * 2 * Math.PI), pas = Math.PI / 4;
    const cale = ([y, z], demi) => { const r = Math.hypot(y, z), t = t0 + (Math.round((Math.atan2(z, y) - t0) / pas - demi) + demi) * pas, c = [r * Math.cos(t), r * Math.sin(t)]; return tourne && dt ? [y, z, ...c] : c; };
    if (kFace > 0.5 || pivotBit.w > 0.5) { // de face : z < 0 à droite de l'écran
      // ancres tout au bord, à gauche ou à droite : les noms se posent à côté de la bit, jamais dessus (bordsRond)
      const en = (t, q) => [q * Math.sin(t), -q * Math.cos(t)]; // (t : 0 à droite, π/2 en haut)
      const cote = (n, id, verbe, q, t, demi) => { const [a, b, ...l] = [t, -t, Math.PI - t, t - Math.PI].map((v) => (demi == null ? en(v, q) : cale(en(v, q), demi))); nom(n, id, verbe, [xB], a, b, l.map((p) => [xB, ...p])); items.at(-1).bouts = true; };
      cote('Waterways (passages d\'eau)', 'passages', eau, R.trou * 0.95, 0.2, 0);
      cote('Impregnated matrix (diamants dans la matrice)', 'matrice', '', R.trou * 0.95, 0.35, 0.5);
      if (tourne || kFace < 0.5) cote('Bit (couronne)', 'couronne', bit, R.trou * 0.95, Math.PI - 0.35, 0.5); // (quatre places autour d'elle : arrêtée, elles vont à ses parties ; son nom est déjà sur le bouton)
      if (kFace > 0.5) cote('Kerf (saignée)', '', 'le roc coupé', R.trou * 0.985, Math.PI - 0.3);
      if (!sansCarotte) { nom('Core (carotte)', '', 'reste au centre', [xB], en(Math.PI, R.carotte * 0.5)); Object.assign(items.at(-1), { creux: true, prio: 0.9 }); } // (rien devant lui : point calculé, pas vérifié)
      else if (T && kFace > 0.5) { // tube creux : le core lifter au bord, derrière la bit
        const x = long(fx[1], xB - 0.075 * A)[0], [a, b, ...l] = [Math.PI - 0.15, Math.PI + 0.15, 0.15, -0.15].map((v) => en(v, R.carotte * 1.01));
        nom('Core lifter (arrache-carotte)', 'arrache', '', [x], a, b, l.map((p) => [x, ...p])); Object.assign(items.at(-1), { creux: true, prio: tourne ? 9 : 0.9 });
      }
    } else if (couronneOn && bitPleine < 0.5) { // ouverte : l'intérieur
      if (T) { // (sa tranche est mince : de dos, un rayon passait à côté et elle n'avait pas de nom ; alors sur la bague, du côté de la caméra)
        const xs = long(fx[1], xB - 0.075 * A, [0.5, 0.75, 0.25]), fc = Math.atan2(tout.worldToLocal(_xv.copy(camera.position)).z, _xv.y);
        nom('Core lifter (arrache-carotte)', 'arrache', '', xs, [R.carotte * 1.06], null, [0.95, -0.95].map((d) => [xs[0], R.carotte * 1.06 * Math.cos(fc + d), R.carotte * 1.06 * Math.sin(fc + d)]));
      }
      nom('Bit (couronne)', 'couronne', bit, [xB - 0.012 * A, xB - 0.03 * A], [(R.carotte + R.trou) / 2 + 0.012]);
      if (T) nom('Core lifter case (boîtier d\'arrache-carotte)', 'boitier', '', [milieuDe(fx[0], xB - 0.08 * A) - 0.028 * A], [(R.carotte * 1.1 + R.intD) / 2]);
      if (T && TI.carotte.visible) nom('Core (carotte)', 'carotte', tourne ? 'ne tourne pas' : '', [xB - 0.12 * A, xB - 0.14 * A, xB - 0.04 * A], [R.carotte * 0.55]);
      else if (T && tourne) nom('Inner tube (tube intérieur)', 'interieur', 'ne tourne pas', [xB - 0.165 * A, xB - 0.15 * A, xB - 0.18 * A], [(R.intI + R.intD) / 2]);
      nom('Inner shoulder (épaulement intérieur)', 'epaulement', '', [xB - 0.0355 * A], [(R.carotte + R.extI) / 2 + 0.004]);
      if (T && large) nom('Stop ring (arrêtoir)', 'arretoir', '', [milieuDe(fx[2], xB - 0.092 * A)], [R.carotte * 1.08]);
      if (large) nom('Reaming shell (alésoir)', 'alesoir', '', long(basCat?.alesoir.parts[0], xB - 0.125 * A, [0.5, 0.65, 0.8]), [R.trou * 0.95]); // (téléphone : la place va au core lifter)
      for (const it of items) if (it.info && it.prio > 2) it.enPlus = true; // (le core lifter et la bit prennent leur place d'abord : posés après les autres, ils n'en trouvaient plus)
    } else { // entière : du côté de la caméra (57° de part et d'autre de son regard), au bord du haut ou du bas de l'écran
      tout.worldToLocal(_xv.copy(camera.position));
      const devant = _xv.x > xB, fc = Math.atan2(_xv.z, _xv.y), y2 = (t) => _xv.set(xB, R.trou * Math.cos(t), R.trou * Math.sin(t)).applyMatrix4(tout.matrixWorld).project(camera).y;
      const s = y2(fc + 1) > y2(fc - 1) ? 1 : -1, en = (r, c) => [r * Math.cos(fc + c * s), r * Math.sin(fc + c * s)];
      const sur = (n, id, verbe, x, r, demi, points) => { const [h, b] = [en(R.trou * r, 1), en(R.trou * r, -1)].map((p) => (demi == null ? p : cale(p, demi))); nom(n, id, verbe, x, h, b, points); };
      sur('Bit (couronne)', 'couronne', bit, [xB - 0.045 * A, xB - 0.055 * A, xB - 0.035 * A], 0.96);
      sur('Waterways (passages d\'eau)', 'passages', eau, [xB - 0.004 * A], 0.97, 0);
      sur('Impregnated matrix (diamants dans la matrice)', 'matrice', '', [xB - 0.016 * A], 0.98, 0.5, (devant ? [2.75, 3.5] : []).map((c) => [xB, ...cale(en(R.trou * 0.93, c), 0.5)])); // (et au bord de la face, du côté vide de l'écran)
      sur('Reaming shell (alésoir)', 'alesoir', '', [xB - 0.125 * A, xB - 0.115 * A, xB - 0.135 * A, xB - 0.1 * A], 0.97);
    }
  }
  /** Tube intérieur en place au fond (TI : plein, TV : vide), ou null : il est remonté avec son arrache-carotte et son boîtier. */
  const tubeAuFond = () => [TI, TV].find((T) => T.g.visible && T.g.position.x > -1.2) || null;
  /** En direct, haut du carottier : plus de tube intérieur dans la vue (remonté, ou à la surface). */
  const tubeParti = (k) => k != null && k > 0.3 && ![TI, TV].some((T) => T.g.visible && T.g.position.x > -L_TUBE - 3);
  /** Séquence, trajets : ce qu'on regarde sans que ça bouge (le câble qui se tend, le bout cassé de la carotte, le tube plein
   *  rangé au collet, l'eau que le tube vide chasse devant lui). */
  function nommerTrajet(items, sq, k, xVue) {
    const c = sq.c, xT = TI.g.position.x + xEcart, yT = TI.g.position.y, large = lVue() >= 520;
    const info = (nom, verbe, x, y, plus) => items.push({ nom, verbe: large ? verbe : '', x, y, info: true, ...plus });
    if (c.objet === 'ti' && k < COUPS.decolle) { // (le câble, puis la bouche de l'overshot, avec la caméra)
      const x = overshot.position.x - ovHaut, haut = xVue < overshot.position.x - 0.5 * ovHaut;
      if (haut) items.push({ nom: 'Wireline (câble)', verbe: 'tire', x: x - 0.75, xs: [x - 0.75, x - 0.45, x - 1.1], y: 0.02, sens: -1 });
      info('Overshot', 'tient la spearhead (lance)', haut ? x + 1.1 : overshot.position.x - 0.35, R.intD * 0.7);
    }
    if (c.objet === 'ti' && k >= COUPS.decolle) info('Landing ring (bague d\'appui)', 'reste', xBagueHaut() + 0.05, (R.intD + R.extI) / 2, { xs: [0.05, 0.1, 0.02].map((d) => xBagueHaut() + d), prio: 0.3 }); // (ce que le tube quitte)
    if (c.vue === 'collet' && k >= COUPS.dehors) {
      const u = sq.u;
      if (u < COLLET.pose) {
        info('Core lifter (arrache-carotte)', 'tient le core', xT - 0.03 * ALLONGE, (R.carotte + R.intD) / 2);
        if (!motTrajet(c.id, k)) info('Core (carotte)', 'cassé au fond', XB_CASSURE + TI.g.position.x - 0.03, R.carotte * 0.5);
      } else { // les deux tubes : le vide, sujet de la phrase, nommé jusqu'au bout ; le plein tant qu'il est là
        const y = R.carotte * 0.7, x = xT - 0.3, v = TV.g.position.x + xEcart;
        const i = items.findIndex((it) => it.nom === MOB.tv[0] && !it.choc), avant = u < COLLET.repart; // (avant son départ : son nom seul, il arrive puis il attend)
        if (avant && i >= 0) items.splice(i, 1);
        if (TV.g.visible && !motTrajet(c.id, k) && (avant || i < 0)) info(MOB.tv[0], '', v - 0.3, R.intD * 0.6, { xs: [v - 0.3, v - 0.7, v - 1.2, v - 2], cote: 1 });
        if (u > COLLET.vu + 0.02) info('Rods (tiges)', '', trou.collet - 0.5, (R.extI + R.extD) / 2, { xs: [trou.collet - 0.5, trou.collet + 0.4, trou.collet - 0.2], cote: -1 });
        if (u < COLLET.repart + 0.04) info(MOB.ti[0], 'on le vide', x, yT + y, { xs: [x, x - 0.35, x - 0.8], bas: [yT - y], cote: -1 });
      }
    }
    if (c.objet === 'tv' && k >= COUPS.pousse && sq.u < 0.82) { const i = items.findIndex((it) => it.nom.startsWith('Ball')); if (i >= 0) items.splice(i, 1); } // (nommée avant le départ, puis au retour de la caméra)
    if (c.objet === 'tv' && sq.cam.bas > 0.6) info('Standing water (eau déjà là)', 'chassée devant le tube', TV.g.position.x + 0.5, R.extI * 0.5);
  }
  // Au départ d'un trajet, on voit la tête, pas le tube : le nom dit les deux, et ses points sont sur le corps plein de la tête (jamais sur un verrou)
  const surTete = (g) => [0.28, 0.23, 0.33, 0.19, 0.4].map((f) => g.position.x + X_LANCE - f * (X_LANCE + L_TUBE));
  const surEpaule = () => [0, 0.05, -0.05, -0.12].map((d) => TI.g.position.x + xBagueHaut() - 0.1 + d); // (landing shoulder du tube plein : c'est là qu'il quitte la bague d'appui)
  /** Où sont, le long du trou, les pièces que la phrase peut dire (noms-phrase.js : citer). */
  function lieuxPhrase(k) {
    const T = tubeAuFond() || (k != null && k >= 0.68 ? TV : TI), x = T.g.position.x, vu = T.g.visible, cable = overshot.visible, xO = overshot.position.x, C = T.carotte, le = (o) => { const e = o && etendueTrou(o); return e && [e.x0, e.x1]; };
    const yT = T.g.position.y, avec = (e, y) => e && [...e, y], sur = (e, y) => e && [...e, yT + y, yT ? { bas: [yT - y] } : null]; // (yT : tube posé à côté du trou)
    return [
      ['Wireline (câble)', () => cable && [trou.collet - 2, xO - ovHaut - 0.15, 0.02]],
      ['Overshot (au bout du câble)', () => cable && [xO - ovHaut, xO - 0.1, 0]],
      ['Spearhead (lance)', () => vu && [x + X_LANCE, x + X_LANCE + 0.25, 0]],
      ['Rods (tiges)', () => [trou.collet - 0.3, carottier.position.x + xRaccords - 0.8, (R.extI + R.extD) / 2]],
      [k == null ? 'Inner tube (tube intérieur)' : MOB[T === TV ? 'tv' : 'ti'][0], () => vu && sur([x - L_TUBE + 0.3, x - 0.5], (R.intI + R.intD) / 2)],
      ['Core (carotte)', () => { const q = vu && C?.visible && sur([x + C.position.x, x + C.position.x + C.scale.x], R.carotte * 0.55); return q && [q[0], q[1], q[2], { ...q[3], duBout: k == null }]; }],
      ['Core lifter (arrache-carotte)', () => vu && sur(le(basCat?.fixes[T === TV ? 1 : 0].parts[1]), R.carotte * 1.03)],
      ['Bit (couronne)', () => avec(le(basCat?.couronne.groupe), mixage(R.carotte, R.trou, 0.5))],
    ];
  }
  /** Ce qui reste dans le trou quand le tube intérieur est remonté : bague d'appui, raccord de verrouillage, tube extérieur. */
  function nommerReste(items) {
    const b = etendueTrou(bague), nom = (n, verbe, x, y) => items.push({ nom: n, verbe: lVue() < 520 ? '' : verbe, x, y, info: true, prio: items.length + 1 });
    if (b) nom('Landing ring (bague d\'appui)', 'attend le tube vide', (b.x0 + b.x1) / 2, (R.intD + R.extI) / 2);
    if (hautCat) nom('Locking coupling (raccord de verrouillage)', 'retient les latches', xRaccords - 0.3, (R.extI + R.extD) / 2);
    nom('Outer tube (tube extérieur)', 'reste dans le trou', -L_TUBE + 1.6, (R.extI + R.extD) / 2);
  }
  /** « Descendre », « Remonter », quand la caméra passe la tête du tube intérieur : par où on la prend, ce qui la tient, ce qui la porte
   *  (les mots de la vue « Head »). */
  function nommerTeteVue(items) {
    const T = tubeAuFond(), b = etendueTrou(bague);
    if (!T?.cat || !T.teteCat) return;
    const xL = T.g.position.x + X_LANCE, xV = xL + 0.6 * (T.g.position.x + T.teteCat.position.x - T.cat.xBille * ALLONGE - xL); // (bout des verrous sortis, contre le raccord)
    const nom = (n, id, x, ds, y, plus) => items.push({ nom: n, verbe: lVue() >= 800 ? ROLES_TETE[id] : '', x: x + ds[0], xs: ds.map((d) => x + d), y, info: true, vif: true, prio: items.length + 1, ...plus });
    nom('Latches (verrous)', 'verrous', xV, [0, -0.05, 0.06], R.intD * 0.8, { creux: true });
    nom('Spearhead (lance)', 'lance', xL, [0.12, 0.05, 0.25], 0, { cote: 1 });
    if (b) nom('Landing ring (bague d\'appui)', 'bague', (b.x0 + b.x1) / 2, [0], (R.intD + R.extI) / 2);
  }
  const milieuDe = (o, repli) => { const e = o && etendueTrou(o); return e ? (e.x0 + e.x1) / 2 : repli; };
  /** Bout du trou vu à l'écran (repère du trou) : x du plan de coupe au bord gauche et au bord droit de la vue, à mi-hauteur. */
  function bornesVue() {
    const xs = [];
    for (const nx of [-0.9, 0.9]) {
      _rv.setFromCamera(_nv.set(nx, 0), camera);
      if (_rv.ray.intersectPlane(_pv, _xv)) xs.push(tout.worldToLocal(_xv).x);
    }
    return xs.length === 2 ? [Math.min(...xs), Math.max(...xs)] : null;
  }
  /** En direct, vrai si l'utilisateur s'est approché du bas du carottier : paroi (du bord de la carotte au bord du trou)
   *  d'au moins 40 px à l'écran, 24 sur téléphone, 12 hors de la remontée (calme : peu d'autres noms ; valeurs non validées,
   *  à l'œil) et arrache-carotte dans la vue. */
  function basVuDePres(calme = false) {
    const h = hVue();
    _f1.set(xEcart, R.carotte, 0).applyMatrix4(tout.matrixWorld).project(camera);
    _f2.set(xEcart, R.trou, 0).applyMatrix4(tout.matrixWorld).project(camera);
    return Math.abs(_f1.x) < 1 && Math.abs(_f1.y) < 1.2 && (Math.abs(_f2.y - _f1.y) * h) / 2 > (calme ? 12 : lVue() < 520 ? 24 : 40);
  }
  /** Ajoute à items les noms facultatifs des pièces du bas (catalogue chargé, tube plein), ancrés sur leur tranche dans
   *  la partie vue du trou ; une pièce déjà nommée (même début de nom) ne l'est pas deux fois. */
  function nommerBas(items) {
    const B = basCat;
    if (!B || !TI.g.visible) return;
    const vx = bornesVue();
    if (!vx) return;
    const court = lVue() < 520, pres = lever.k != null || (seqJoue() && CHAPITRES[seq.i]?.vue === 'pres'); // (pres : la couronne y a déjà son nom, « Rods and bit »)
    const deja = (debut) => items.some((it) => deuxLangues(it.nom)[1].startsWith(debut)); // (d'après le nom français)
    const fx = B.fixes[0].parts;
    const mTr = (e) => (e ? [Math.max(e.x0, vx[0]), Math.min(e.x1, vx[1])] : null); // partie vue de la pièce
    // ancres : à frac de la longueur de la partie vue, puis ailleurs le long de la pièce si la place manque là (valeurs à
    // l'œil, non validées)
    const FRACS = [0.15, 0.85, 0.5, 0.3, 0.7, 0.05, 0.95, 0.4, 0.6, 0.2, 0.8];
    const ancre = (e, frac) => { const m = mTr(e); return m && m[1] - m[0] > 0.01 ? [frac, ...FRACS].map((f) => m[0] + (m[1] - m[0]) * f) : null; };
    // pièce coupée (contour suivi) : ne garder que les ancres qui tombent dans sa section vue, au premier rayon ys qui en
    // a ; aucune : pas de nom (plutôt que de pointer la pièce voisine)
    const dans = (obj, xs, ys) => {
      if (!xs) return null;
      for (const y of ys) {
        const ok = xs.filter((x) => contours.dedans(obj, _f1.set(x, y, 0).applyMatrix4(tout.matrixWorld)));
        if (ok.length) return [ok, y];
      }
      return null;
    };
    const entre = (a, b, fs) => fs.map((f) => a + (b - a) * f); // rayons essayés entre a et b (fractions à l'œil, non validées)
    const eB = etendueTrou(fx[0]), eA = fx[1] && etendueTrou(fx[1]), eR = fx[2] && etendueTrou(fx[2]);
    const eAl = etendueTrou(B.alesoir.parts[0]), eC = etendueTrou(B.couronne.groupe); // (alésoir seul, sans le stabilisateur)
    const xTube1 = eB ? eB.x0 : null; // haut du boîtier : le tube intérieur simple commence là
    const ancres = {
      boitier: eB && (pres || !bougeMob.has('ti')) && !deja('boîtier') && dans(fx[0], ancre(eB, 0.45), entre(R.carotte, R.intD, [0.5, 0.3, 0.7, 0.15, 0.85])),
      arrache: eA && !deja('arrache-carotte') && dans(fx[1], ancre(eA, 0.5), entre(R.carotte, eA.y1, [0.5, 0.3, 0.7, 0.15, 0.85])),
      alesoir: eAl && !deja('alésoir') && dans(B.alesoir.parts[0], ancre(eAl, 0.35), entre(R.extI, R.trou, [0.25, 0.12, 0.4, 0.55, 0.7])),
      interieur: xTube1 != null && !deja('tube intérieur') && [ancre({ x0: xTube1 - 1.5, x1: xTube1 }, 0.7)?.concat(ancre({ x0: xTube1 - 8, x1: xTube1 - 1.5 }, 0.5) || []) ?? null, (R.intI + R.intD) / 2], // (les points plus haut : au bout de « Descendre », son nom reste où il est)
      exterieur: eAl && !deja('tube extérieur') && [ancre({ x0: eAl.x0 - 1.5, x1: eAl.x0 }, 0.6), (R.extI + R.extD) / 2],
      arretoir: eR && !deja('arrêtoir') && dans(fx[2], ancre(eR, 0.5), entre(R.carotte, eR.y1, [0.7, 0.5, 0.85, 0.3])),
      carotte: !deja('carotte') && TI.carotte.visible && [ancre({ x0: TI.g.position.x + TI.carotte.position.x + 0.05, x1: eC ? eC.x0 : vx[1] }, seqJoue() ? 0.85 : 0.3)?.filter((x) => ![eA, eR].some((q) => q && x > q.x0 - 0.14 && x < q.x1 + 0.14)), R.carotte * 0.55], // (jamais où le core lifter ou l'arrêtoir le cachent)
      couronne: eC && !pres && !deja('couronne') && dans(B.couronne.groupe, ancre(eC, 0.6), entre(R.carotte, R.trou, [0.5, 0.3, 0.7, 0.15, 0.85])),
    };
    NOMS_BAS.forEach(([id, long, nomCourt], i) => {
      const a = ancres[id];
      if (!a || a[0] == null) return;
      items.push({ nom: (court && nomCourt) || long, verbe: !seq && lVue() >= 800 ? ROLES[id] || '' : '', x: a[0][0], xs: a[0], y: a[1], info: true, ici: 16, prio: i + 1, enPlus: true, libre: i > 3 }); // (libre : en marche, seulement si la phrase en parle)
    });
  }
  /** Place de la cote de l'écart à l'écran (rectangle à laisser libre aux noms), ou null si elle n'est pas montrée. */
  function rectCoteEcart(vu) {
    if (!vu) return null;
    const l = lVue(), h = hVue();
    const P = (x, y) => { _f1.set(x, y, 0).applyMatrix4(tout.matrixWorld).project(camera); return [((_f1.x + 1) / 2) * l, ((1 - _f1.y) / 2) * h]; };
    const r = 0.98 * R.intD, A = P(xEcart + TI.g.position.x, r), B = P(xEcart + ecartEau * ALLONGE + carottier.position.x, r);
    const C = P(xEcart + TI.g.position.x, r - 0.012), L = borne(Math.hypot(C[0] - A[0], C[1] - A[1]), 30, 110);
    // (traits, pointes et mot de la cote : jusqu'à L + 30 px vers l'axe du trou, 40 px de part et d'autre ; 150 px du côté d'où vient l'eau)
    return { x0: Math.min(A[0], B[0]) - 150, x1: Math.max(A[0], B[0]) + 40, y0: Math.min(A[1], B[1]) - 12, y1: Math.max(A[1], B[1]) + L + 30, trait: 2 }; // (un trait peut la croiser s'il le faut : celui de l'épaulement, dont le point est au bord)
  }
  /** Cote de l'écart du tube intérieur (chapitre de l'écart, vu de près) : deux traits orange, l'un sur le bas du boîtier
   *  d'arrache-carotte, l'autre sur l'épaulement intérieur de la couronne, deux pointes qui les serrent et un mot, sans
   *  chiffre (l'écart de la coupe n'est pas une valeur validée). xa, xb : les deux faces le long du trou, r : rayon du
   *  coin du boîtier (repère du trou) ; mot : son texte ; avant : le bas du boîtier avant le réglage (trait pâle en tirets,
   *  pour comparer l'ancien écart au nouveau) ; null : cachée. */
  function coterEcart(xa, xb, r, mot, avant = null) {
    const vu = xa != null;
    if ((cote.style.display !== 'none') !== vu) cote.style.display = vu ? '' : 'none';
    if (!vu) return;
    const l = lVue(), h = hVue();
    const P = (x, y) => { _f1.set(x, y, 0).applyMatrix4(tout.matrixWorld).project(camera); return [((_f1.x + 1) / 2) * l, ((1 - _f1.y) / 2) * h]; };
    const A = P(xa, r), B = P(xb, r), C = P(xa, r - 0.012);
    // u : vers l'axe du trou (le long des traits) ; v : le long du trou (du boîtier vers la couronne) ; en pixels
    let L = Math.hypot(C[0] - A[0], C[1] - A[1]) || 1;
    const u = [(C[0] - A[0]) / L, (C[1] - A[1]) / L], v = [-u[1], u[0]];
    if ((B[0] - A[0]) * v[0] + (B[1] - A[1]) * v[1] < 0) { v[0] = -v[0]; v[1] = -v[1]; }
    L = borne(L, 30, 110);
    const pt = (Q, a, b) => `${(Q[0] + a * u[0] + b * v[0]).toFixed(1)} ${(Q[1] + a * u[1] + b * v[1]).toFixed(1)}`;
    const f = L - 9; // hauteur des pointes le long des traits
    cote.firstChild.setAttribute('d', `M${pt(A, -7, 0)}L${pt(A, L, 0)}M${pt(B, -7, 0)}L${pt(B, L, 0)}`
      + `M${pt(A, f, -20)}L${pt(A, f, -2)}M${pt(A, f - 5, -8)}L${pt(A, f, -2)}L${pt(A, f + 5, -8)}`
      + `M${pt(B, f, 20)}L${pt(B, f, 2)}M${pt(B, f - 5, 8)}L${pt(B, f, 2)}L${pt(B, f + 5, 8)}`);
    const V = avant == null ? null : P(avant, r), de = V ? (V[0] - A[0]) * v[0] + (V[1] - A[1]) * v[1] : 0; // (de : de combien le boîtier est descendu, à l'écran)
    cote.children[1].setAttribute('d', V && de < -3 ? `M${pt(A, -7, de)}L${pt(A, L + 6, de)}M${pt(A, L + 2, de)}L${pt(A, L + 2, -1)}` : '');
    const ta = cote.children[2], dit = V && de < -26 ? 'before (avant)' : '';
    if (ta.textContent !== dit) ta.textContent = dit;
    if (dit) { // (du côté d'où vient le boîtier, sur son acier : les noms s'en écartent, rectCoteEcart)
      const d = de - 9;
      ta.setAttribute('x', (A[0] + 0.5 * L * u[0] + d * v[0]).toFixed(1)); ta.setAttribute('y', (A[1] + 0.5 * L * u[1] + d * v[1]).toFixed(1));
      ta.style.textAnchor = v[0] > 0 ? 'end' : 'start';
    }
    const t = cote.lastChild, M = [(A[0] + B[0]) / 2 + (L + 15) * u[0], (A[1] + B[1]) / 2 + (L + 15) * u[1]];
    if (t.textContent !== mot) t.textContent = mot;
    const demi = Math.min(l / 2, 4 + 4 * mot.length); // (demi-largeur du mot, à peu près : de très près, au téléphone, le bord de la vue le coupait)
    t.setAttribute('x', borne(M[0], demi, l - demi).toFixed(1)); t.setAttribute('y', M[1].toFixed(1));
  }
  let dessinNu = false, dtNoms = 0.016, nomsVite = true; // temps réel de l'image (glissé des noms) ; image arrêtée : noms tout de suite
  const rectsNoms = []; // boîtes des noms des pièces qui bougent et leurs traits (les repères de profondeur s'en écartent)

  const fmt = (v, n = 2) => v.toFixed(n).replace('.', ',');
  const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _n = new THREE.Vector3();
  const _f1 = new THREE.Vector3(), _f2 = new THREE.Vector3();

  // Opacité de toutes les pièces du roc (vue éclatée : le roc s'efface).
  const opacite = (o, a) => o.traverse((c) => { if (c.material) { c.material.opacity = a; c.visible = a > 0.01 || c.isGroup; } });

  function maj(dt, f) {
    if (!ouvert || !dessinable) return;
    // en pause : rien n'a bougé, rien à calculer ni à dessiner (coupe-fluide.js ; la vue « Pièces » se présente aussi en pause)
    const jeu = seule(), vif = jeu ? !seulePause : dt > 0;
    direSeule();
    const enMarche = seq ? seq.compte != null || !(seq.pause || seq.attend) : vif || (!!descente && !descente.pause) || (eclatee && (visite.enRoute || (introPieces && tEclat < T_SORTIE))) || (lever.joue && !jeu);
    if (vif) introPieces = false;
    enPause = !vif;
    finesse.image(grande && (enMarche || repos.geste));
    nettete.mesurer(enMarche || repos.geste);
    // image nette à l'arrêt (coupe-fluide.js creerNettete) : une image entière, tout de suite, à sa nouvelle finesse ; au réveil, la finesse d'avant
    const fine = !nettete.on && !enMarche && repos.auRepos && voile.hidden ? nettete.voulue(vueL, vueH, finesse.etat.finesse) : 0;
    if (!fine && repos.dort(enMarche)) return;
    if (fine || (nettete.on && !repos.auRepos)) {
      voilePret = !fine && voile.hidden && copierToile(); // (changer de taille vide la toile : son image, gardée au cas où un fondu commence)
      if (!fine) nettete.lacher(repos.seul);
      nettete.on = !!fine; renderer.setPixelRatio(fine || finesse.etat.finesse); tContours = 0;
    }
    if (seq?.pause) f = { ...f, ...(trouPause ||= { profondeur: f.profondeur, tiges: f.tiges }) }; else trouPause = null; // (la foreuse cachée derrière tourne encore : son trou ne réveille pas la vue)
    if (aTailler) taille();
    if (teteOn && travailTete && !travailTete.fini) travailTete.finir(); // (la vue s'ouvre avant la fin de sa préparation : le reste d'un coup)
    const now = performance.now() / 1000, dtReel = tReel ? Math.min(repos.auRepos ? 0.3 : 0.1, now - tReel) : 0;
    tReel = now; dtNoms = dtReel;
    relireTailles();
    const prof = Math.max(seq ? PROF_SEQUENCE : 0, f.profondeur || 0); // (m)
    profVue = prof;
    trou.poser(prof, L_EXT);
    // séquence : son horloge (temps réel) et ses chapitres remplacent l'état de la machine (profondeur et tiges gardées)
    const sq = seq ? etatSequence(dtReel) : null;
    if (sq) { dt = sq.dt; f = { ...f, fore: sq.fore, rpm: sq.rpm, eau: sq.eau, passe: sq.passe, retrait: sq.k }; }
    if (jeu) { // (« Head » et « Bit » agrandies : on fore, au même régime que la séquence ; « Pièces » : le carottier est hors du trou)
      dt = vif ? dtReel : 0;
      if (couronneOn) {
        if (!vueLibre.prise) ronde.maj(dt); // (vue tenue : elle attend)
        if ((passeSeule += PASSE_SEULE[2] * dt) > PASSE_SEULE[1]) { passeSeule = PASSE_SEULE[0]; if (!sansCarotte) commencerFondu(); }
      }
      f = { ...f, fore: !eclatee, rpm: eclatee ? 0 : 560, eau: eclatee ? 0 : 1, passe: eclatee ? 1 : teteOn ? 0.5 : passeSeule, retrait: null };
    }
    direRonde(jeu && couronneOn);
    const machineK = f.retrait, kLever = sq || !couronneOn ? null : lever.maj(jeu ? dt : dtReel), leve = kLever != null; // (« Lever » : la fin de passe à la place de l'état de la foreuse)
    if (leve) { dt = lever.dt; f = { ...f, fore: false, rpm: 0, eau: 0, retrait: kLever }; }
    { const cache = !couronneOn || !bitOuverte || (machineK != null && !lever.on); if (bLever.hidden !== cache) { bLever.hidden = cache; zonesT = -1; } }
    if (sq || !teteOn) leconVue = null; else if (leconVue != null) f = { ...f, fore: true, rpm: f.rpm || 560, eau: 1, retrait: null, passe: Math.min(f.passe || 0, 0.9) }; // (explication choisie : comme pendant le forage)
    nomsVite = !(dt > 0);
    const fore = !!f.fore;
    // tiges de 10 pi dans le train (la dernière, vissée au swivel, dépasse du collet dans la galerie)
    const nTiges = Math.max(1, (prof > (f.profondeur || 0) ? 0 : f.tiges) || Math.ceil((trou.P - L_EXT) / ROD_10) + 1);
    const k = f.retrait; // null pendant le forage
    // rotation du tube extérieur et de la couronne : défilement des rayures (limité, sinon l'œil ne suit plus)
    // (couronne de près : au ralenti, sinon on ne voit pas ses passages d'eau ; valeur non validée, à l'œil)
    // (bouton Couronne : la caméra y va et en revient en douceur, kBit ; séquence : d'après l'avance du chapitre)
    const douxBit = seq?.pause || !dtReel ? 1 : 1 - Math.exp(-dtReel * 5);
    kBit = sq || teteOn || eclatee || descente ? 0 : kBit + ((couronneOn ? 1 : 0) - kBit) * douxBit;
    if (kBit < 0.004) kBit = 0; else if (kBit > 0.996) kBit = 1;
    kFace += ((couronneOn && bitFace ? 1 : 0) - kFace) * douxBit;
    if (kFace < 0.004) kFace = 0; else if (kFace > 0.996) kFace = 1;
    bitVue = sq ? sq.cam?.bit || sq.bit || 0 : lisse(kBit);
    // (coupe ouverte vue de près : 5 tours par minute, un passage d'eau toutes les 1,4 s : on voit l'eau le traverser)
    const tours = Math.min((f.rpm || 0) / 60, mixage(eauFond.toursMax, mixage(0.09, 0.22, bitPleine), bitVue));
    if (sautEau && sq?.c.vue === 'fond' && !f.rpm) angle = (vueLibre.tour.a / Math.PI) / 2 + Math.round(8 * (angle - (vueLibre.tour.a / Math.PI) / 2)) / 8; // (dernier chapitre, bit encore arrêtée : un passage d'eau dans le plan de coupe)
    // couronne et alésoir entiers, ou ouverts : le plan de coupe glisse de l'avant jusqu'à l'axe
    // (« Pièces », chapitre 1 : entière, ouverte en deux le temps de lire son dedans : coupe-bit.js)
    const dedans = eclatee && (sq ? cadreP.passe === 1 && cadreP.x > -6 : ouvertePieces(tEclat - T_SORTIE));
    bitPleine += ((couronneOn ? (bitOuverte ? 0 : 1) : eclatee ? (dedans ? 0 : 1) : sq ? bitVue : 0) - bitPleine) * (seq?.pause || !dtReel ? 1 : 1 - Math.exp(-dtReel * 4));
    if (bitPleine < 0.002) bitPleine = 0; else if (bitPleine > 0.998) bitPleine = 1;
    planBit.constant = bitPleine * R.trou * 1.05; planVerreBit.constant = -planBit.constant;
    // sens : les tiges tournent à droite (horaire vu du collet), comme leurs filets ; de face, on voit donc l'inverse
    // (la couronne tournait à gauche, à l'inverse des rayures du tube extérieur)
    angle -= tours * dt;
    texExt.offset.x = angle;
    texTige.offset.x = angle;
    matCouronne.map.offset.x = angle;
    for (const g of tourneCat) g.rotation.x = -angle * 2 * Math.PI; // couronne et alésoir du catalogue : ils tournent
    // ----- descente : la caméra suit l'axe du trou du collet (x = −profondeur) jusqu'au cadrage du fond
    placer(tout);
    let uD = 1, xD = 0, decal = 0, chemin = null; // (chemin : où en est « Descendre » ou « Remonter », coupe-trajet.js)
    cadrerBase(sq || eclatee || couronneOn || descente ? 0 : boutDirect(f.retrait), dtReel); // le bas, ou la tête (coupe-trajet.js)
    const xFin = tout.worldToLocal(_q.copy(vise0)).x;
    if (descente) {
      // les tiges, la tête presque à l'arrêt (si elle ne tient pas dans la vue, on la longe), puis le tube jusqu'à la bit ; « Remonter » : à l'envers
      const xT = (X_LANCE - L_TUBE) / 2, long = Math.max(0.2, (-L_TUBE - X_LANCE) / 2 - 2.1 * tanH * reculEtroit()), P = parcours(trou.collet - 0.7, xFin, [xT - long, xT + long]);
      if (!descente.pause) descente.t += dtReel;
      uD = Math.min(1, descente.t / (P.T + (descente.sens > 0 && boutDirect(f.retrait) ? 3 : 0))); // (fin de passe : la vue en direct remonte à la tête ; d'abord, le temps de lire le fond)
      chemin = P.a(descente.sens > 0 ? descente.t : P.T - descente.t);
      chemin.moment = descente.sens > 0 ? chemin.temps : 2 - chemin.temps; // (phrase : IDEES_VUES, coupe-pieces.js)
      xD = chemin.x;
    } else if (sq?.cam) xD = sq.cam.x; // séquence : caméra le long du trou (trajets, collet, couronne de près)
    const trajet = !!descente || !!sq?.cam;
    decal = Math.max(0, -(trajet ? xD : xFin) - 38); // les blocs de roc suivent la caméra (la texture reste fixe sur le roc) : 38 unités de roc à sa droite, autant à sa gauche
    for (const [b, x0] of blocs) b.position.x = x0 - decal;
    // le roc défile avec l'avance [accroche A8] ; séquence : avec la passe (la profondeur de la machine ne bouge pas)
    roche.defiler(trou.P + (sq?.c.passe ? sq.passe * (L_TUBE - 0.08) : 0), decal);
    // roc coupé au collet, face du front de la galerie
    _n.set(1, 0, 0).transformDirection(tout.matrixWorld);
    planCollet.setFromNormalAndCoplanarPoint(_n, _p.set(trou.collet, 0, 0).applyMatrix4(tout.matrixWorld));
    front.position.x = trou.collet;
    // tiges jusqu'au collet (un peu au-delà, dans la galerie) et joints des tiges de 10 pi
    const xCollet = trou.collet - (descente && f.retrait == null ? VERS_FOREUSE : DEPASSE), xTiges = X_FIN - 1.5;
    train.visible = xTiges - xCollet > 0.01 && kEclat < 0.5;
    if (train.visible) { train.position.x = xTiges; train.scale.x = xTiges - xCollet; }
    // joints : les 24 anneaux se placent autour de la caméra (un trou de 150 m en compte une cinquantaine)
    const nBase = trajet ? Math.max(0, Math.floor((-L_EXT - xD) / ROD_10) - 4) : 0;
    // (premier joint : le raccord de verrouillage du catalogue, quand il est là, montre déjà le raccord avec la tige)
    joints.forEach((j, i) => { const x = -L_EXT - (nBase + i) * ROD_10; j.visible = x > xCollet && i < 9 && kEclat < 0.5 && !(hautCat && nBase + i === 0); j.position.x = x; });

    // ----- fin de passe et remontée du tube intérieur (pendant l'ajout de tige)
    let xTI = 0, xTV = 0, xOv = null, tvVisible = false, tiVisible = true, recul = sq?.recul || 0, casse = 0, txt = '', chiensDedans = 0;
    let appui = 0; // m (à l'écran) : retard du tube intérieur sur la tête et le tube extérieur quand on lève les tiges
    let passe = Math.max(0, Math.min(1, f.passe || 0));
    if (k == null) passeRetrait = Math.max(passe, 0.02);
    const F = finDePasse(k, ecartEau * ALLONGE, courseArrache * ALLONGE); // [accroche A9] tiges levées, la carotte casse (coupe-prise.js)
    if (k != null) {
      passe = Math.max(passeRetrait, passe); // fin de passe : tube plein (aussi en arrivant directement à l'étape)
      // tiges levées (vidéo Fordia 1:31 ; même minutage que la vue « Tête », RECUL) : d'abord de l'écart du tube intérieur
      // (k 0,005 à 0,065) : la tête et le tube extérieur montent, le tube intérieur, retenu par la carotte serrée dans
      // l'arrache-carotte, reste (le ressort de compression de la tête s'écrase) ; le boîtier d'arrache-carotte s'appuie
      // alors sur l'épaulement intérieur de la couronne : la traction passe par la couronne, la carotte casse (k 0,066) et
      // tout monte ensemble. Le tube intérieur se décale par rapport à sa tête comme au chapitre de l'écart (ferme) ; il
      // pend de nouveau sous sa tête quand l'overshot la tire (k 0,42 à 0,46, comme dz dans la vue « Tête »).
      // (loi : coupe-prise.js finDePasse, où le tube monte d'abord de la course de l'arrache-carotte dans son cône)
      recul = F.recul; appui = F.retardTube; casse = F.casse; // [accroche A9]
      const descente = entre(k, 0.1, 0.34);
      chiensDedans = entre(k, 0.36, 0.4);
      const montee = entre(k, 0.42, 0.66);
      const pompe = entre(k, 0.68, 0.86);
      xOv = k < 0.42 ? mixage(X_OV0, X_LANCE, descente) : X_LANCE;
      xTI = -montee * COURSE_TUBE;
      if (k >= 0.42) xOv = X_LANCE + xTI;
      tvVisible = k >= 0.68;
      xTV = -(1 - pompe) * COURSE_TUBE;
      txt = k < 0.1 ? 'Fin de la run (passe) : rotation arrêtée, les rods (tiges) sont levées un peu ; le core lifter (arrache-carotte) serre le core (carotte) et le casse au fond.'
        : k < 0.36 ? 'L\'overshot descend dans les rods (tiges) au bout du wireline (câble du treuil). Down hole (trou descendant) : il descend par son poids ; up hole (trou montant) ou trou à plat : on le pousse avec l\'eau de la pompe.'
          : k < 0.42 ? 'L\'overshot accroche la spearhead (lance) de la tête et tire : les latches (verrous) se replient et lâchent le bout du locking coupling (raccord de verrouillage). L\'inner tube (tube intérieur) est libéré.'
            : k < 0.66 ? 'Le wireline (câble) remonte l\'inner tube (tube intérieur) avec le core (carotte) jusqu\'à la foreuse.'
              : k < 0.68 ? 'Le tube plein est sorti des rods (tiges) et part à la core table (table à carottes) ; un tube vide est enfilé, puis la nouvelle rod (tige) est ajoutée.'
                : k < 0.86 ? 'Pumping in (pompage du tube vide) : l\'eau de la pompe pousse l\'inner tube (tube intérieur) vide jusqu\'au fond du trou.'
                  : 'Il se pose sur la landing ring (bague d\'appui). La pression d\'eau monte d\'un coup, puis retombe : le tube est posé (si elle reste haute, on ne fore pas). Ses latches (verrous) sortent sous le locking coupling (raccord de verrouillage) et butent contre son bout : il ne peut plus remonter.';
    } else if (fore) {
      txt = passe > 0.96 ? 'Inner tube (tube intérieur) plein : le core (carotte) pousse le tube, qui écrase les shut-off valves (soupapes) : la pression d\'eau monte. Signal d\'arrêter la run (passe) ; même signal en cas de core block (carotte coincée).'
        : `Forage : la bit (couronne) coupe le roc, le core (carotte) entre dans l'inner tube (tube intérieur), qui ne tourne pas, grâce aux bearings (roulements) de la tête. ${(passe * L_TUBE_M).toFixed(2).replace('.', ',')} m sur ${L_TUBE_M.toFixed(2).replace('.', ',')} m.`;
    } else if ((f.eau || 0) > 0.3) {
      txt = 'L\'eau descend entre l\'inner tube (tube intérieur) et l\'outer tube (tube extérieur), refroidit la bit (couronne) et remonte la sludge (boue de roc) le long de la paroi.';
    } else {
      txt = 'Rotation arrêtée : le core barrel (carottier) reste au fond du trou, le core (carotte) dans l\'inner tube (tube intérieur).';
    }
    if (sq?.pos) { // séquence : overshot et tubes placés pour le trajet dans les tiges (null : sorti, pas montré)
      const P = sq.pos;
      if (P.ov !== undefined) xOv = P.ov;
      if (P.ti !== undefined) { tiVisible = P.ti !== null; if (P.ti !== null) xTI = P.ti; }
      if (P.tv !== undefined) { tvVisible = P.tv !== null; if (P.tv !== null) xTV = P.tv; }
    }
    if (eclatee) txt = `Les pièces du wireline core barrel (carottier à câble) : l'overshot, l'inner tube (tube intérieur) avec son head assembly (tête), l'outer tube (tube extérieur)${hautCat ? ', ses couplings (raccords), où se verrouille la tête,' : ''} et la diamond bit (couronne diamantée).`;
    if (sq?.c.texte && !eclatee) txt = typeof sq.c.texte === 'function' ? sq.c.texte(TAILLE) : sq.c.texte;
    // trajets : où on est dans le trou (profondeur, numéro de la tige)
    const ici = (x) => { const n = Math.min(nTiges, trou.tige(x)); return n >= 1 ? `rod (tige) n° ${n} sur ${nTiges}` : 'dans le core barrel (carottier)'; };
    const sous = (x) => fmt(Math.max(0, Math.min(prof, trou.sous(x))), 1);
    if (descente) {
      txt = descente.sens > 0
        ? `Descente dans le trou : ${sous(xD)} m sous le collar (collet), ${ici(xD)}. La bit (couronne) est au fond, à ${fmt(prof)} m.`
        : `Remontée le long du rod string (train de tiges) : ${sous(xD)} m sous le collar (collet), ${ici(xD)}. Au collar : la place de travail.`;
    } else if (sq?.objX != null) txt = `${txt} Ici : à ${sous(sq.objX)} m du collar (collet).`;
    if (!(teteOn && TT) && cadenceTexte(txt, tReel)) texte.textContent = ponctuer(txt);

    carottier.position.x = -recul;
    // chapitre de l'écart : roc tendre, le tube intérieur et son boîtier d'arrache-carotte descendent un peu (la broche
    // dévissée) : l'écart se referme ; le chemin de l'eau sous le boîtier est refait (par pas de 0,2 mm)
    const ferme = sq?.ecart && !sq.ecart.tete ? sq.ecart.ferme : 0;
    TI.g.position.x = xTI - recul + appui + ferme * ALLONGE; // [accroche A10] (appui = F.retardTube ; ferme : m en vraie grandeur ; le bas est allongé)
    // la tête reste sur la bague d'appui : seule la broche dévissée allonge le tube intérieur (sinon, avec le bas allongé,
    // l'épaulement de la tête entrait de 14 mm dans la bague d'appui)
    // (fin de passe : la tête monte avec le tube extérieur, le tube intérieur reste, appui)
    TI.tete.position.x = (-L_TUBE + 0.02) * (1 - ALLONGE) - ferme * ALLONGE - appui;
    if (TI.teteCat) TI.teteCat.position.x = -L_TUBE + 0.02 - ferme * ALLONGE - appui;
    if (monteEau != null && Math.abs(ferme - fermeEau) > 0.0002) { fermeEau = ferme; construireEau(cheminEau, monteEau - ferme, ecartEau - ferme); }
    TI.g.visible = tiVisible;
    const lgFin = Math.max(passe * (L_TUBE - 0.08), sq || eclatee ? 0 : LG_VUE * R.carotte * bitVue), lgVue = Math.min(lgFin, entree.maj(k == null ? dtReel : 1e9)), // (vue « Bit » en début de passe : assez de core pour le voir passer le core lifter)
      arrive = sq?.arrive ?? entree.arrive; // (elle entre par la face de la bit : coupe-bit.js)
    TI.carotte.scale.x = Math.max(0.0001, lgVue);
    // la carotte reste prise dans le roc pendant que les tiges et le tube montent ; cassée, elle monte avec le tube
    TI.carotte.position.x = XB_CASSURE - lgVue + F.glisseCarotte; // [accroche A10]
    // chiens des verrous : sortis (dans le tube extérieur) sauf quand l'overshot les dégage ou pendant le transport
    // vue « Pièces » : l'overshot vient chercher l'inner tube et le sort d'un mètre (coupe-trajet.js), puis la caméra longe tout
    const eP = lisse(kEclat), tP = sq?.E ? sq.u * T_ENSEMBLES - T_RANGS : tEclat, rang = sq?.E ? sq.E.rang * 0.3 * base.hv : 0; // (rang : trois rangs écartés, unités)
    const sortie = sortirInterieur(eclatee ? Math.max(0, tP) : 1e3), dxSortie = -sortie.sort * ALLONGE;
    if (eclatee && tubeSorti && tP >= T_SORTIE) commencerFondu(); // (l'inner tube est sorti : l'image se fond dans le carottier au complet)
    tubeSorti = sortie.sort > 0.5;
    const rentre = Math.max(k != null && k >= 0.36 && k < 0.86 ? chiensDedans : 0, eP * sortie.replie);
    TI.chiens.forEach((c, i) => { c.scale.y = 1 - 0.7 * rentre; c.position.y = (i ? -1 : 1) * (R.intD * 0.7 + (R.extI - R.intD * 0.7) * (1 - 0.7 * rentre) / 2); });
    TI.cat?.poser({ replie: rentre }); // tête du catalogue : la douille de rétraction replie les verrous (latches)
    const glisse = (TI.cat?.course ?? 0) * ALLONGE * rentre; // lance (spearhead) tirée par l'overshot : elle monte avec lui
    TV.g.visible = tvVisible;
    TV.g.position.x = xTV - recul;
    TV.cat?.poser({ alesage: xTV < -0.001, pose: k ?? (sq?.pos?.tv != null ? 0.7 : null) }); // tube vide pompé : verrous qui frottent dans les tiges, bille avant la bague indicatrice ; posé : verrous ouverts, bille passée
    TV.carotte.visible = false; // (tube vide)
    overshot.visible = xOv != null && !eclatee;
    if (xOv != null) overshot.position.x = xOv - recul - glisse;

    // ----- vue « Pièces » : le carottier assemblé comme en réalité (demande de François, 2026-12-20 : « ne montre pas
    // un à côté de l'autre, mets comme c'est dans la réalité ») : tout sur le même axe, le tube intérieur dans le tube
    // extérieur, sa tête verrouillée dans les raccords, la carotte dans le tube au-dessus de l'arrache-carotte, la
    // couronne vissée au bout, l'overshot qui descend au bout du câble juste au-dessus de la lance. Coupé en deux
    // (moitié avant enlevée) pour voir dedans ; le roc et les tiges s'effacent ; les pièces se nomment l'une après
    // l'autre (temps réel : marche aussi en pause)
    kEclat += ((eclatee ? 1 : 0) - kEclat) * (1 - Math.exp(-dtReel * 3));
    // (vue tenue, arrêt choisi ou Pause : on y reste)
    if (sq || (visite.choisi == null && (dt > 0 ? !(vueLibre.prise && tEclat >= T_SORTIE) : introPieces && tEclat < T_SORTIE))) tEclat += dtReel;
    // (agrandie : après la bit, tout l'ensemble, puis l'overshot revient chercher le tube)
    if (jeu && eclatee && dt > 0 && !vueLibre.prise) {
      const suite = visite.tourner(tEclat - T_SORTIE, dtReel);
      if (suite) { commencerFondu(); tEclat = suite === 'tout' ? T_SORTIE : 0; }
    }
    const e = lisse(kEclat);
    majArrets(eclatee && !sq ? visite.choisi ?? (cadreP.arret || null) : -1);
    opacite(roc, 1 - e);
    const kVoile = transparence ? 1 : lisse(bitVue); // (couronne de près, sans la transparence : le roc cacherait sa face)
    const voileRoc = mixage(1, sq?.c?.vue === 'collet' ? 0.45 : OPAC_ROC, kVoile); // au collet : le roc se voit, l'air est vide
    airGalerie.visible = kVoile < 0.5;
    if (kVoile > 0) { matRoc.opacity *= voileRoc; matParoi.opacity *= mixage(1, OPAC_PAROI, kVoile); }
    matFront.opacity = mixage(1, 0.4, kVoile); // (sa face, vue de biais, faisait une bande noire au collet)
    matRoc.depthWrite = matParoi.depthWrite = matFront.depthWrite = !(kVoile > 0); // (un voile ne cache rien)
    // moitiés avant : jamais (on garde la coupe pour voir dedans), sauf le tube extérieur derrière la couronne entière
    const bitEntiere = bitVue > 0.5 && bitPleine > 0.98 && (!eclatee || !!sq), bitNette = bitEntiere || (couronneOn && !sq); // (nette : sans moitié avant en verre)
    for (const [o, c] of avant) c.visible = bitEntiere && (o === ext || o === TI.tube);
    tiges.visible = e < 0.5;
    if (eclatee || e > 0.001) {
      overshot.visible = true;
      TI.g.position.x = mixage(TI.g.position.x, dxSortie, e);
      TV.g.visible = TV.g.visible && e < 0.5;
      overshot.position.set(mixage(overshot.position.x, X_LANCE - sortie.jour * OV_ECART + dxSortie - glisse, e) + (sq?.E?.dOv || 0) * (sq?.E?.rang || 0), -rang, 0);
      TI.g.position.y = 0;
      carottier.position.y = rang;
      couronne.position.x = 0; alesoir.position.x = 0;
    } else {
      overshot.position.y = TI.g.position.y = sq?.pos?.yTi || 0; carottier.position.y = 0; couronne.position.x = 0; alesoir.position.x = 0; // (yTi : tube plein rangé à côté, au collet)
    }
    // cliquets de levage (lifting dogs) de l'overshot du catalogue : ils s'écartent sur la tête de la lance du tube en place
    // (ou du tube plein qu'il remonte), puis la tiennent ; vue éclatée : fermés
    if (ovCat && overshot.visible) {
      ovCat.poser((e > 0.001 ? sortie.jour * OV_ECART : TI.g.position.x + X_LANCE - glisse - overshot.position.x) / ALLONGE); // (écart en vraie grandeur)
      const ovA = ovCat.groupe.children[0]; // repère de l'overshot du catalogue (vraie grandeur, avant l'agrandissement)
      ovA.updateWorldMatrix(true, false);
      for (const q of plansOv) {
        q.monde.copy(q.local).applyMatrix4(ovA.matrixWorld);
      }
    }
    // couleur des pièces, l'une après l'autre (comme une présentation)
    // (pièces du catalogue : leur vraie couleur, pas de teinte ; leur nom dit ce qu'elles sont)
    const allume = (m, c, on) => { const v = on && !m.userData.catalogue; m.emissive?.set(v ? c : 0x000000); m.emissiveIntensity = v ? 0.3 : 0; };
    const ordre = eclatee && ['overshot', 'tete', 'interieur', 'exterieur', ...(hautCat ? ['raccords'] : []), 'arrache', 'couronne', 'carotte', ...(cadreP.arret === 3 && basCat ? ['boitier', 'alesoir'] : [])];
    // la caméra passe d'une pièce à l'autre (arretsPieces, coupe-pieces.js) : seules celles qu'elle voit sont nommées ; au début, de
    // loin, les ensembles seulement ; à la fin, toutes. Elles gardent leur vraie couleur (rien d'allumé)
    const tPieces = Math.max(0, tP - T_SORTIE);
    const on = () => false;
    const bout = -L_TUBE, etendue = eclatee && { // [de, à (unités), place du nom dans la vue : −1 gauche, 1 droite]
      overshot: [X_LANCE - OV_ECART - Math.min(ovHaut, OV_VU) + dxSortie, X_LANCE - sortie.jour * OV_ECART + dxSortie, 0], tete: [X_LANCE + dxSortie, X_LANCE + 0.45 * (bout - X_LANCE) + dxSortie, -0.1], raccords: [xRaccords - 0.6, xRaccords + 0.6, 0],
      exterieur: [bout + 0.5, -1.4, 0.35], interieur: [bout + dxSortie, -1.1 + dxSortie, -0.45], carotte: [bout + 0.1, -0.75, -0.05], arrache: [-0.6, -0.3, 0], couronne: [-0.3, 0, 0.3],
      ...(cadreP.arret === 3 ? etendueBit() : null),
    };
    if ((sq?.E || (eclatee && !cadreP.passe && visite.choisi !== 0)) && sortie.jour < 1) { etendue.exterieur = [X_LANCE + 0.3, -1.4, 0.72]; etendue.interieur = [X_LANCE + 0.8, -1.1 + dxSortie, 0]; } // (« sort » sur le tube qui sort, « reste » sur l'autre ; points immobiles à l'écran : un nom qui file s'efface)
    const pasLus = sq?.E?.passe === 1 && seqJoue() ? nomsPieces.enLecture([]).map((it) => it.cle) : []; // (après le fondu de l'étape 1 : un nom qu'on n'a pas eu le temps de lire reste sur sa pièce ; son point flottait au-dessus)
    if (pasLus.includes('exterieur')) etendue.exterieur = [X_LANCE + 0.3, -1.4, 0.72]; // (à la même place à l'écran)
    if (sq?.E?.seuls) for (const id in etendue) if (rang || !(sq.E.seuls.includes(id) || pasLus.includes(id))) etendue[id] = null; // (chapitre 1 : la bit seule, puis les trois ensembles ; écartés, voir plus bas)
    const xNom = (id) => { // place du nom : la pièce, là où la caméra la voit (null : pas dans la vue)
      if (!etendue[id]) return null; // (pièces du catalogue pas encore reçues)
      const [a, b, f] = etendue[id], lo = Math.max(a, cadreP.x - 0.97 * cadreP.demi), hi = Math.min(b, cadreP.x + 0.97 * cadreP.demi);
      return hi - lo > 0.05 ? borne(cadreP.x + f * cadreP.demi, lo + 0.1 * (hi - lo), hi - 0.1 * (hi - lo)) : null;
    };
    const xFerme = etendue.alesoir?.[0] ?? -1.7; // (bit fermée : rien n'est nommé dans l'alésoir ni dans la bit)
    const nomme = (id) => eclatee && ordre.includes(id) && e > 0.6 && xNom(id) != null && (bitPleine < 0.5 || !['arrache', 'boitier', 'interieur', 'carotte'].includes(id) || xNom(id) < xFerme) && (cadreP.passe > 0 || (visite.choisi === 0 && id === 'couronne') || !['raccords', 'arrache', 'carotte', 'tete', 'couronne'].includes(id)) && !(id === 'carotte' && sansCarotte);
    for (const m of matsOvershot) allume(m, NOMMEE, on('overshot'));
    allume(cableOv.material, NOMMEE, on('overshot'));
    for (const m of TI.matsTete) allume(m, NOMMEE, on('tete'));
    allume(TI.mInt, NOMMEE, on('interieur'));
    allume(matExt, NOMMEE, on('exterieur'));
    allume(matTige, 0, false);
    allume(matJoint, 0, false);
    allume(matJaune, NOMMEE, on('exterieur')); // bague d'appui : au haut du tube extérieur
    allume(TI.mJaune, NOMMEE, on('arrache'));
    allume(matCouronne, NOMMEE, on('couronne'));
    allume(TI.carotte.material, NOMMEE, on('carotte'));
    for (const m of [TV.mInt, TV.mJaune, ...TV.matsTete]) allume(m, 0, false);
    // vue « Pièces » : tube plein, 3 m de carotte posée sur l'arrache-carotte (François : « doit avoir 3 m de roche »)
    if (e > 0.001) {
      const lgC = L_TUBE - 0.08;
      TI.carotte.scale.x = mixage(TI.carotte.scale.x, lgC, e);
      TI.carotte.position.x = mixage(TI.carotte.position.x, XB_CASSURE - lgC, e);
    }
    TI.carotte.position.y = 0;
    TI.carotte.visible = !sansCarotte && TI.carotte.scale.x > 0.02;
    cassure.souche.visible = !sansCarotte && arrive > 0.3; cassure.souche.position.x = avantFace(arrive);
    souche.visible = e < 0.01;
    // ----- relief du creux des tubes (relief-coupe.js) : ce qui est logé dans chaque creux, à cette image (repère du trou ;
    // rayons des têtes et de l'overshot : leur corps à peu près, valeurs non validées, à l'œil) ; vue éclatée : rien
    relief.commun.uRelief.value = (1 - e) * (transparence ? RELIEF_VERRE : 1);
    const xC = carottier.position.x;
    relief.vider(creuxParoi);
    relief.ajouter(creuxParoi, (train.visible ? xCollet : xTiges) + xC, xC - 0.11, R.extD); // tiges et tube extérieur dans le trou
    relief.ajouter(creuxParoi, xC - 0.11, xC, R.trou * 0.985); // alésoir et couronne
    relief.vider(creuxExt);
    for (const T of [TI, TV]) {
      relief.vider(T.creux);
      if (!T.g.visible || rang) continue;
      const x = T.g.position.x, xH = x - L_TUBE + 0.02;
      relief.ajouter(creuxExt, xH, x, R.intD); // tube intérieur dans le tube extérieur (ou dans les tiges)
      relief.ajouter(creuxExt, x + X_LANCE, xH, R.intD * 0.85); // sa tête
      const c = T.carotte;
      if (c.visible && c.scale.x > 0.01) relief.ajouter(T.creux, x + c.position.x, x + c.position.x + c.scale.x, R.carotte, true); // carotte (pleine)
    }
    if (overshot.visible) relief.ajouter(creuxExt, overshot.position.x - ovHaut, overshot.position.x + ovBouche, R.intD * 0.7);
    // [accroche A11] état de la coupe (lu par les modules), puis cassure au bas de la carotte (le flanc s'arrête
    // A_CASSURE avant : les bosses de la cassure dépassent ; coupe-cassure.js) et grain de la carotte (coupe-carotte.js)
    {
      const c = TI.carotte, lg = c.scale.x, xBas = TI.g.position.x + c.position.x + lg;
      const lev = XB_CASSURE - xBas;
      Object.assign(etat, {
        voileRoc, dt, dtReel, k, passe, fore, rpm: f.rpm || 0, prof, decal, recul, casse, levee: TI.g.visible ? (lev > 1e-7 ? lev : 0) : 1,
        e, eclatee, reste: entree.reste(lgFin), xCarottier: carottier.position.x, xTI: TI.g.position.x, tiVisible: TI.g.visible, lgCarotte: lg,
        xBasCarotte: xBas, pres: sq?.c.vue === 'pres', gros: sq?.gros ?? 0, vide: sansCarotte, bitFermee: bitVue * bitPleine,
      });
    }
    cassure.maj(etat, TI);
    carotteM.maj(etat);

    // ----- pièces qui bougent : orange, avec leur nom, une flèche et un mot (pas en vue éclatée)
    const xVueC = trajet ? xD : xFin; // milieu de la vue, le long du trou (ancre des noms)
    const mob = !(eclatee || e > 0.001) && !(teteOn && TT); // (en vue éclatée, les pièces s'écartent : pas un mouvement)
    // hors séquence, l'overshot attend dans les tiges avant sa descente et le tube plein y reste après sa remontée : ils
    // suivent alors les tiges (fin de passe, pose du tube vide) sans être en jeu, pas de nom pour eux
    const enJeu = (a, b) => k == null || !!sq?.pos || (k >= a && k < b);
    const tendu = sq?.c.id === 'remonte' && k < COUPS.decolle; // (avant « décolle ! » : rien ne monte encore)
    mobiles(mob ? dt : 0, mob, [
      ['overshot', overshot.visible && enJeu(0.1, 0.66) && !tendu, overshot.position.x, overshot.position.x - ovHaut, overshot.position.x + ovBouche],
      ['ti', TI.g.visible && enJeu(0, 0.66) && !tendu && !((sq?.c.vue === 'pres' || leve) && k > TUBE_ARRETE && k < COUPS.fond), TI.g.position.x, TI.g.position.x + X_LANCE, TI.g.position.x], // (étape 10 : arrêté, il ne « monte » plus)
      ['tv', TV.g.visible && enJeu(0.68, 2) && !(sq?.c.id === 'pompe' && k < COUPS.pousse), TV.g.position.x, TV.g.position.x + X_LANCE, TV.g.position.x],
      ['tiges', true, carottier.position.x, xCollet, carottier.position.x],
      // haut de la carotte : pendant le forage et quand elle casse (ensuite, elle suit son tube)
      // (cassée : son nom peut se poser n'importe où sur elle, la vue de près ne montre pas son haut)
      ['carotte', TI.g.visible && !sansCarotte && (k == null ? passe > 0.01 && (!!sq || !bitVue || passe * (L_TUBE - 0.08) > LG_VUE * R.carotte) : k < 0.12), TI.g.position.x + TI.carotte.position.x, null,
        k != null || sq ? TI.g.position.x + TI.carotte.position.x + TI.carotte.scale.x : null],
    ], k != null);
    if (sq?.pos) { // (trajets : pas de « monte » avant « décolle ! », ni pour le tube plein arrêté au collet ; l'overshot qui freine le dit)
      const fige = sq.c.objet === 'ti' ? k < COUPS.decolle : sq.c.vue === 'collet' && k >= COUPS.dehors, freine = sq.c.objet === 'ov' && sq.u > FREIN.u - 0.7 * FREIN.d;
      for (const [c, b] of bougeMob) if (b.ids.includes('tiges')) bougeMob.delete(c); /* (les rods ne montent pas) */ else if (b.ids.includes('overshot') || b.ids.includes('ti')) { if (fige) bougeMob.delete(c); else if (freine) b.verbe = 'ralentit'; }
    }
    // chapitre de l'écart : le tube intérieur qui descend de 2 mm va trop lentement pour être vu « en mouvement » : il est
    // nommé et souligné en orange tant que l'écart se referme (dès le retour au fond, w > 0,64 : sinon le nom du boîtier prenait parfois sa place)
    const basEcart = mob && sq?.ecart && !sq.ecart.tete ? sq.ecart : null;
    if (basEcart && basEcart.w > 0.64 && basEcart.w < 0.92) {
      for (const [c, b] of bougeMob) if (c !== 'ti' && b.ids.includes('ti')) bougeMob.delete(c);
      bougeMob.set('ti', { ids: ['ti'], appui: true, nom: 'Inner tube and case (tube intérieur et boîtier)', verbe: 'réglés plus bas : écart plus petit', sens: 1, a: xEcart - 0.06, b: xEcart - 0.06, t: horlogeMob });
    } else if (bougeMob.get('ti')?.verbe === 'réglés plus bas : écart plus petit') bougeMob.delete('ti'); // (saut en pause hors du chapitre)
    // chapitre de la casse, vu de près : le boîtier d'arrache-carotte s'appuie sur la couronne (k 0,058 à 0,09, à l'œil)
    const presVu = sq?.c.vue === 'pres' || leve; // (étape 10, ou « Lever »)
    const appuiVu = mob && presVu && k != null && k < 0.1 ? k : null;
    if (appuiVu != null && appuiVu > 0.036 && appuiVu < 0.09) { // (0,036 : la phrase « Le tube s'appuie » arrive)
      for (const [c, b] of bougeMob) if (c !== 'appui' && b.ids.includes('ti')) bougeMob.delete(c);
      bougeMob.set('appui', { ids: ['ti'], appui: true, nom: lVue() < 520 ? 'Inner tube and case (tube et boîtier)' : 'Inner tube and case (tube intérieur et boîtier)', verbe: appuiVu < COUPS.fond ? '' : appuiVu < 0.0602 ? 'toc ! appuyés' : 's\'appuient sur la bit', choc: appuiVu >= COUPS.fond && appuiVu < 0.0602, sens: 1, a: TI.g.position.x + xEcart - 0.03, b: TI.g.position.x + xEcart - 0.03, t: horlogeMob }); // (le tube de la phrase, nommé avec elle ; son mot quand il touche ; téléphone : nom court)
    } else bougeMob.delete('appui');
    soulignesCoupe = mob ? choisirSoulignes() : [];
    for (const ms of Object.values(MATS_MOB)) for (const m of ms) if (m.userData.lisere) m.userData.lisere.value = 0;
    // un ensemble qui bouge en bloc : le trait suit sa coque, pas chaque petite pièce dedans ; à la casse, sur l'arrache-carotte seul (c'est lui qui serre)
    if (appuiVu != null) soulignesCoupe = [];
    cerne.cerner(basCat, mob && k > 0.007 && k < 0.08 && (!sq || sq.c.vue === 'pres'), contours); // (en direct aussi)
    for (const id of soulignesCoupe) for (const m of MATS_MOB[id]) if (m.userData.lisere) m.userData.lisere.value = m.userData.dedans ? 0 : LISERE_TRAIT;

    // ----- eau : descend dans les tiges, traverse la tête, descend entre les tubes, passe sous la couronne et remonte le
    // long de la paroi, chargée de boue de roc ; tube vide pompé : elle remplit les tiges et pousse sa tête
    const debit = debitDe(k, f.eau);
    // (temps de l'écoulement : celui de l'image, au plus 1,5 fois le temps réel : simulation accélérée, eau lisible)
    const dv = fluxEau.maj(debit, dt, sautEau), saut0 = sautEau;
    sautEau = false;
    const piston = sq?.eauTiges != null || (k != null && k < 0.86 && TV.g.visible); // tube vide en route : la bille ferme la tête
    // la pompe part : l'eau vive arrive à la bille ou à la bit, puis remonte (eau-front.js) ; ensuite elle est partout
    const xTrou = xVueC - carottier.position.x, demiVue = _v.set(xVueC, 0, 0).applyMatrix4(tout.matrixWorld).distanceTo(camera.position) / camera.projectionMatrix.elements[0];
    const vient = frontEau.maj(Object.assign(departPompe(sq), { debit, opacite: fluxEau.opacite, dt: Math.min(dt, 1.5 * dtReel), saut: saut0, de: Math.max(xTrou - demiVue, trou.collet - DEPASSE - carottier.position.x), a: piston ? xBilleVide() : 0, ferme: piston }));
    const visEau = vient.force * (1 - e);
    const bleue = true; // bleue partout, en direct aussi (vague 4 : une couleur = un sens ; avant, grise en direct : François, 2026-12-17)
    const mEau = piston ? (bleue ? eauPistonBleue : eauPiston) : bleue ? eauBleue : eau;
    for (const m of [eau, eauPiston, eauBleue, eauPistonBleue]) m.visible = m === mEau && visEau > 0.004;
    eauBleueSur.visible = false; // (l'eau ne passe plus par-dessus l'acier ni la matrice : coupe-jets.js)
    if (visEau > 0.004) {
      const uE = mEau.material.uniforms;
      uE.uPx.value = renderer.getPixelRatio();
      const xP = piston ? TV.g.position.x + X_LANCE - carottier.position.x - 0.005 : 0; // bout de la lance du tube vide
      eauPiston.position.x = eauPistonBleue.position.x = xP;
      // les flèches gardent le même pas à l'écran, de près comme de loin (creerPas), et passent au même rythme ; dans les tiges, plus
      // grandes et plus lentes : la place y est plus grande (pas en pixels, passages par seconde : valeurs non validées, à l'œil)
      const tiges3 = piston || xTrou + 0.3 * demiVue < -L_TUBE, vitesse = piston ? V_PISTON : tiges3 ? V_TIGES : V_EAU;
      const chev = (piston ? pasPiston : pasEau).maj(uE, ((tiges3 ? 95 : 120) * 2 * demiVue) / Math.max(1, vueL) / vitesse, dtReel, saut0);
      const rythme = uE.uPeriode.value * (tiges3 ? 1.5 : 2.33);
      uE.uT.value = (uE.uT.value + Math.min(dt, 1.5 * Math.max(dtReel, 1 / 120)) * dv * rythme) % (2000 * uE.uPeriode.value);
      uE.uOpacite.value = visEau;
      if (mEau === eauBleue) eauBleueSur.material.uniforms.uOpacite.value = visEau * EAU_SUR.opacite; // (par-dessus les pièces du bas)
      uE.uTrainees.value = Math.min(1, dv / 0.1) * chev;
      // passages minces à l'écran (vue de loin, petit écran) : au moins 4,5 px de large (valeur non validée, à l'œil)
      renderer.getDrawingBufferSize(uE.uEcran.value);
      uE.uMinPx.value = eauFond.minPx * renderer.getPixelRatio(); // (de très loin : moins, l'eau propre et l'eau sale ne se recouvrent pas)
      // collet (rien au-dessus) et bout loin de l'eau : le collet pendant les trajets, sinon le bout des tiges dessinées
      const collet = trou.collet - carottier.position.x;
      uE.uCollet.value = collet - xP;
      uE.uLoin.value = collet - DEPASSE - xP; // (jusqu'au bout des tiges : l'eau de la foreuse arrive par là ; le retour, lui, déborde au collet)
      if (piston) uE.uVient.value.set(vient.x - xP, -1e6);
    }
    dormir({ piston, e, k, sq, dt, dtReel, saut: saut0, xTrou, demiVue, vient, visEau });
    // le même circuit en volume (coupe-eau.js) ; rend : coupe vue de face ? sinon, ou couronne entière, la nappe du plan de
    // coupe passe derrière les pièces qui la cachent
    const deFace = eauFond.maj({
      visible: piston ? 0 : visEau, debit: dv, dt, dtReel, saut: saut0, angle, tours, fore, bleue, verre: transparence, entiere: bitPleine, nette: bitNette, camera, renderer,
      loin: 1 - (sq?.ecart?.serre ?? 0), bas: basEcart ? xEcart + TI.g.position.x - carottier.position.x : null, xVue: xVueC - carottier.position.x, collet: mEau.material.uniforms.uCollet.value, bout: mEau.material.uniforms.uCollet.value, vient,
    });
    for (const m of [eau, eauPiston, eauBleue, eauPistonBleue, eauBleueSur]) m.material.depthTest = !deFace;
    eauSousBit(eauDort, recul > 1e-3 && !piston && !uDort.uVif.value.y ? visEau * (1 - e) * (1 - bitVue * bitPleine) : 0, carottier.position.x, R.trou, R.extI * 1.02);
    // la boucle de l'eau dans le petit repère : elle passe, elle pousse le tube vide, quelque chose la bouche (la bille, les soupapes), ou elle dort
    const pousse = piston && k >= (sq ? COUPS.pousse : 0.68) && k < COUPS.toc;
    vueLibre.eau(e > 0.5 ? '' : visEau < 0.3 ? (dortVu > 0.3 ? 'dort' : '') : pousse ? 'pousse' : piston || (k == null ? passe >= COUPS.ferme : k < 0.02) ? 'bute' : 'coule', Math.min(dt, 1.5 * dtReel) * Math.min(1, dv / 0.3));

    // [accroche A12] fond du trou, couronne, prise : leur mise à jour à cette image
    etat.debit = debit; etat.bit = bitVue; etat.basPres = sq && !teteOn && (sq.c.vue === 'fond' || sq.c.vue === 'pres' || sq.c.bas != null) ? 1 : 0; etat.fente = sansCarotte && (bitVue > 0 || eclatee); fondTrou.maj(etat); couronneM.maj(etat); prise.maj(etat);

    // ----- vue « Tête » : la tête suit le même cycle (fin de passe, overshot, tube vide), son texte remplace celui du trou
    const vueT = teteOn && !!TT;
    if (vueT) {
      const r = TT.maj({ k, passe, debit, angle, fore, lecon: sq?.lecon ?? leconVue, reglage: sq?.ecart ?? null, u: sq?.u ?? null, tenu: vueLibre.prise }, dt, dtReel);
      allumesTete = r.allume; rAides = r;
      bougeTete = r.bouge || bougeTete;
      // leçon des roulements : ce qui tourne avec les tiges, et ce qui ne tourne pas (la vue ne montre pas la rotation)
      infoTete = r.plan === 'lecon0' ? ((f.rpm || 0) > 30 ? INFO_ROULEMENTS : INFO_PRETS) : r.plan === 'retrait' && k < COUPS.fond ? INFO_RETENU : (seq && DE_PRES[r.plan]) || null;
      const doux = 1 - Math.exp(-dtReel * 1.6);
      const debout = camera.aspect < 1, rL = r.largeur * (debout ? (r.plan === 'repos' ? 0.93 : r.plan === 'cliquets' ? 0.8 : r.largeur > 0.45 ? 0.85 : 0.65) : 1); // (téléphone debout : plus près, la bille, les valves et les verrous sont grands ; valeurs à l'œil)
      if (debout) r.centre += ((DEBOUT[r.plan] || 0) + (r.plan === 'pose' ? 0.17 * entre(k, POSE.tombe, POSE.calme) : 0)) * r.largeur; // (la bille passée sortait à droite : la caméra la suit)
      // même plan : la caméra suit exactement ce qui bouge (overshot qui descend, tube vide pompé) ; nouveau plan : elle glisse
      if (!Number.isNaN(centreTete) && r.plan === planTete && Number.isFinite(cibleTete)) centreTete += r.centre - cibleTete;
      planTete = r.plan; cibleTete = r.centre;
      centreTete = Number.isNaN(centreTete) ? r.centre : centreTete + (r.centre - centreTete) * doux;
      largeurTete = Number.isNaN(largeurTete) ? rL : largeurTete + (rL - largeurTete) * doux;
      presTete = Number.isNaN(presTete) ? r.pres : presTete + (r.pres - presTete) * doux;
      if (r.texte && cadenceTexte(r.texte, tReel)) texte.textContent = ponctuer(r.texte);
    }

    // ----- ligne de la séquence et texte court : l'étape en cours (séquence : son chapitre ; en direct : d'après l'état
    // du cycle ; vue « Pièces » : la 1re) et l'étiquette du moment (où l'on est dans les tiges, mètres forés, fond)
    const direct = sq ? null : eclatee ? { i: 0, cle: null } : leve ? { i: I_CASSE, cle: null } : etapeDirecte(k, fore, passe, f.eau, vueT ? planTete : null);
    const cleEtape = !sq && descente ? (descente.sens > 0 ? 'descente' : 'remontee') : direct?.cle ?? null;
    const xIci = descente ? xD : sq?.objX;
    const etq = xIci != null ? `à ${sous(xIci)} m du collar (collet)`
      : (sq ? sq.c.vue === 'pieces' : eclatee) ? ''
        : (sq ? !!sq.c.passe : fore) ? `${fmt(passe * L_TUBE_M)} / ${fmt(L_TUBE_M)} m forés`
          : sq?.c.vue === 'collet' ? 'Au collar (collet)' : `Bottom (fond) : ${fmt(prof, 1)} m`;
    majEtape(sq ? seq.i : direct.i, cleEtape, etq, !sq && (eclatee || (couronneOn && lever.k == null) || (teteOn && leconVue == null) || cleEtape === 'arret') ? gardee ?? direct.i : undefined); // (« Head » : l'explication choisie sur la ligne y est allumée)

    // ----- cadran de pression d'eau, sans chiffres : l'aiguille monte quand le tube intérieur est plein (la carotte
    // ferme la soupape) ; saut de pression quand le tube vide se pose, puis elle retombe quand la bille passe la bague
    // indicatrice. Pendant ces moments (et le pompage du tube vide), le cadran est mis en avant avec sa courbe.
    const P = pressionDe(k, passe, debit), psi = P.psi;
    psiEau = psi; debitEau = debit;
    const haute = psi > PSI_EAU * 1.25 || P.monte;
    const etatEau = psi < 1 || (k != null && k < 0.1 && debit < 0.9) ? 'Pompe arrêtée' : psi > PSI_CADRAN * 0.78 ? 'Haute : arrêter la passe'
      : P.monte || (sq && sq.c.id === 'pompe' && k < COUPS.pousse) ? 'Monte ↑' : P.retombe ? 'Retombe ↓ : posé' : P.pic > 0.02 ? 'Coup de pression ↑'
        : 'Normale';
    cadranA('pression', psi / PSI_CADRAN, 1, etatEau, haute);
    const iTrace = sq ? (seq.i === I_PLEIN || seq.i === I_POMPE || seq.i === I_POSE || (sq.c.id === 'leve' && sq.u < ARRET_POMPE[1] * 1.3) ? seq.i : null) : null;
    cadranTrace(iTrace, sq?.u ?? 0);
    if (!sq) cadrans.pression.el.classList.toggle('focus', (P.ferme > 0.02 && psi > 1) || P.pic > 0.02);

    // cadrage de base : le fond du trou ; vue éclatée : caméra reculée et remontée vers les pièces écartées ;
    // descente : de près le long du trou, puis on rejoint le cadrage du fond. L'exploration s'ajoute par-dessus.
    let largeP = 0; // part du cadrage en perspective
    enFuite = sq?.cam?.fuite && sq.c.objet === 'ti' ? sq.cam.reel : sq?.E ? sq.E.bit * sq.E.loin : 0;
    if (e > 0.001) { // vue « Pièces » : tout le carottier assemblé, du haut de l'overshot à la couronne, au milieu du cadre
      const x0 = X_LANCE - OV_ECART - Math.min(ovHaut, OV_VU) - 0.1, x1 = 0.12;
      const pres = 1.05 * base.hv * tanR / tanV / 2; // demi-largeur vue, de près
      const lgT = -L_TUBE - X_LANCE, demiT = Math.max(pres, 0.6 * lgT * Math.min(1, 0.5 + 0.5 * (tanH / Math.tan(0.52)))), tout1 = (x1 - x0 + 1.5) / 2, toutVu = visite.choisi === 0, q = !sq // (demiT : écran étroit, le haut de la tête d'abord ; bouton : trois arrêts de près, coupe-pieces.js ; départ (la sortie du tube, ou tout l'ensemble), overshot, tête, bit : [x, demi-largeur vue])
        ? arretsPieces(tPieces, pres, tout1, ...(toutVu ? [(x0 + x1) / 2, tout1] : cadreSortie(X_LANCE, pres)), X_LANCE - OV_ECART / 2 - 0.3 * pres, pres, X_LANCE + Math.min(0.5 * lgT, 0.95 * demiT), demiT, -0.55, Math.min(pres, 1.25 * K_TROU))
        : sq.E || presenterEnsembles(T_ENSEMBLES, X_LANCE, pres, -L_TUBE); // la bit, trois rangs, la sortie du tube, puis le long de la carotte (coupe-trajet.js)
      if (!sq && sortie.pres > 0) { q.x = mixage(q.x, X_LANCE + 0.2 * pres, sortie.pres); q.large *= 1 - sortie.pres; } // de près sur la lance pendant que l'overshot l'accroche
      const fin0 = toutVu || tPieces > 0.6 * T_PIECES ? 1 : 0, fin = sq ? fin0 : visite.maj(q, fin0, dtReel, pres, tout1); // (tout l'ensemble : la bit devant, l'overshot au fond)
      const dP = q.demi ? q.demi / tanR : Math.exp(mixage(Math.log(pres / tanR), Math.log(tout1 / tanR), q.large));
      cadreP.x = q.bit > 0.02 ? 0 : q.x; cadreP.demi = dP * tanR; cadreP.passe = q.passe; cadreP.arret = q.arret || 0;
      // tout l'ensemble : en perspective (à plat, un fil au milieu du vide) ; vu du bout de l'overshot, puis, à la fin, de celui de la couronne
      // (pendant que l'overshot sort le tube d'un mètre : le cadre laisse cette place, le tube vient vers nous)
      const xg = x0 - ALLONGE * (1 - lisse((tP - T_SORTIE) / 1.5)), F = cadreFuyant(0, x1 - xg, tanR);
      const gP = sq ? 0 : Math.max(0, q.large || 0); // (dernier arrêt, plus près que « pres » : sinon la caméra passait derrière la bit)
      largeP = gP; enFuite = Math.max(enFuite, gP * e);
      _v.set(q.x + (mixage(xg + F.vise, x1 - F.vise, fin) - (x0 + x1) / 2) * gP, 0, 0).applyMatrix4(tout.matrixWorld); // (le trou penche : place prise le long de son axe)
      _c.set(0.035 * dP, 0.2 * dP, dP).lerp(_p.set(F.dx * (1 - 2 * fin), F.y, F.z).applyQuaternion(tout.quaternion), gP).add(_v);
      _c.lerpVectors(cam0, _c, e); _v.lerpVectors(vise0, _v, e);
      const wF = pivotBit.maj(!sq && cadreP.arret === 3 ? tPieces : null, enPause ? 0 : dtReel, vueLibre.prise); // (dernier arrêt : elle tourne vers la face de la bit)
      if (wF > 0) versFace(_c, _v, wF, _q.set(0, 0, 0).applyMatrix4(tout.matrixWorld), _n.set(1, 0, 0.001).normalize().applyQuaternion(tout.quaternion), R.trou / (partFace() * Math.min(tanH, tanV)));
    } else { _c.copy(cam0); _v.copy(vise0); pivotBit.maj(null); }
    // objectif de la caméra : long pour la vue de base et la vue « Pièces » (presque à plat : les 30 unités du carottier ne
    // se déforment pas dans une fenêtre très large), 1 pour les trajets
    let zoomVoulu = mixage(Z_BASE, 1, largeP * e);
    if (descente) {
      // (partie abrégée : la caméra recule, les tiges passent moins vite à l'écran)
      const dD = (1.25 + 1.6 * lisse((trou.xA + 6 - xD) / 12) * lisse((xD - trou.xC + 6) / 12) * (trou.sautees ? 1 : 0)) * reculEtroit();
      _p.set(xD + 0.4 * dD, 0.25 * dD, 2.8 * dD).applyMatrix4(tout.matrixWorld);
      _q.set(xD, 0, 0).applyMatrix4(tout.matrixWorld);
      // (passé la tête, on rejoint le cadrage du fond ; remontée : on le quitte au début)
      _c.copy(_p).lerp(cam0, chemin.w);
      _v.copy(_q).lerp(vise0, chemin.w);
      zoomVoulu = mixage(1, Z_BASE, chemin.w);
    } else if (sq?.cam) { // séquence : caméra le long du trou (d : distance relative ; 1 : comme la descente)
      // vue étroite (téléphone debout) : un peu plus loin, pour garder presque la même longueur de trou à l'écran
      const d = sq.cam.d * mixage(Math.max(1, Math.pow(Math.tan(0.52) / tanH, 0.8)), 1, sq.cam.juste ? 1 : sq.cam.reel || 0); // (reel : largeur déjà comptée)
      const y = sq.cam.y || 0; // hauteur visée (0 : l'axe du trou)
      // face : 0 de biais (comme la descente) → 1 bien de face, coupe à plat : l'écart se lit comme sur un dessin (même
      // à peine de biais, le dessous du boîtier d'arrache-carotte, éclairé, se voyait dans l'écart et le cachait)
      const ob = 1 - (sq.cam.face || 0);
      zoomVoulu = sq.cam.zoom || 1; // objectif plus long : la caméra recule d'autant (même largeur vue, moins de perspective)
      _p.set(xD + (0.4 * ob + (sq.cam.biais || 0)) * d, y + 0.25 * d * ob, 2.8 * d); // (biais : d'un peu devant, on voit la face cassée de la carotte)
      if (sq.cam.fuite) glisser(_p, _q.set(xD + sq.cam.fuite.dx, sq.cam.fuite.y, sq.cam.fuite.z), _n.set(xD, y, 0), sq.cam.reel); // (tube entier : en perspective)
      _p.applyMatrix4(tout.matrixWorld);
      _q.set(xD, y, 0).applyMatrix4(tout.matrixWorld);
      const lg = sq.cam.large || 0; // part du cadrage de base (tout le carottier)
      _c.lerpVectors(_p, cam0, lg); _v.lerpVectors(_q, vise0, lg);
      zoomVoulu = mixage(zoomVoulu, Z_BASE, lg);
    }
    _c.sub(_v).multiplyScalar(zoomVoulu).add(_v);
    if (bitVue > 0 && !vueT) { // couronne de près : de trois quarts devant la face de coupe ; ouverte : plus de côté ; de face : dans l'axe
      const etroit = Math.max(1, Math.pow(Math.tan(0.52) / tanH, 0.8)), o = couronneOn ? 1 - bitPleine : 0, a = lisse(kFace), xB = leve ? 0 : carottier.position.x; // (« Lever » : la caméra reste avec le roc)
      const v3 = (e, ou, fa) => mixage(mixage(e, ou, o), fa, a); // entière, ouverte, de face (cadrages à l'œil)
      const cote = couronneOn ? borne(1 - 3 * (1 - tanH / Math.tan(0.52)), 0, 1) : 0; // (vue large : la phrase clé est à gauche ; téléphone : au-dessus)
      _q.set(xB - v3(0.17 + 0.25 * cote, 0.42 + 0.1 * cote, 0), 0, 0).applyMatrix4(tout.matrixWorld); _q.y -= v3(0.06, 0.09, 0) * cote * K_TROU;
      _p.copy(_q).add(_n.set(v3(0.7, 0.36, 1), v3(0.2, 0.16, 0), v3(0.68, 0.92, 0.001)).normalize().applyQuaternion(tout.quaternion).multiplyScalar(v3(2.75 * K_TROU * etroit, 2.4 * K_TROU * etroit, (R.trou * 1.5) / (partFace() * Math.min(tanH, tanV)))));
      const loin = sq?.E?.loin || 0;
      if (loin) { // chapitre 1 : la bit reste devant, les 3 m du carottier derrière elle
        const B = fuiteBit(tanR, -X_LANCE);
        _q.lerp(_n.set(xB + B.x, 0, 0).applyMatrix4(tout.matrixWorld), loin); _p.lerp(_n.set(xB + B.x + B.dx, B.y, B.z).applyMatrix4(tout.matrixWorld), loin);
      }
      _c.lerp(_p, bitVue); _v.lerp(_q, bitVue); zoomVoulu = mixage(zoomVoulu, mixage(1.5, 1, loin), bitVue);
    }
    if (vueT) { // cadrage de la tête : largeur voulue, glissé le long de son axe vers le centre voulu
      cadrerTete(largeurTete);
      if (sq?.gros) camTete.sub(viseTete).multiplyScalar(1 - 0.25 * sq.gros).add(viseTete); // ralenti : 25 % plus près (valeur non validée)
      const d = (Number.isNaN(centreTete) ? 0 : centreTete) - (TT.cadre.x0 + TT.cadre.x1) / 2;
      _n.set(Math.cos(groupeTete.rotation.z) * d, Math.sin(groupeTete.rotation.z) * d, 0);
      _c.copy(camTete).add(_n); _v.copy(viseTete).add(_n); zoomVoulu = 1;
    }
    // séquence : fondu de caméra au changement de chapitre (même scène, pas trop loin) ; sinon coupe franche
    if (sq && seq.tr) {
      const tr = seq.tr;
      if (tr.t === 0) { // vol trop long (plus de 10 unités : 3 écrans par seconde) : fondu enchaîné court
        const l = _v.distanceTo(tr.v);
        tr.ok = !vueT && !tr.tete && l < 10; tr.T = l > 4 ? 1.8 : 0.9;
        if (!tr.ok && !vueT && !tr.tete) commencerFondu();
      }
      tr.t += dtReel;
      const w = lisse(tr.t / tr.T);
      if (tr.ok && w < 1) { _c.lerpVectors(tr.c, _c, w); _v.lerpVectors(tr.v, _v, w); zoomVoulu = Math.exp(mixage(Math.log(tr.zoom || 1), Math.log(zoomVoulu), w)); } else seq.tr = null;
    }
    zoomVoulu = tenirVue(_c, _v, zoomVoulu, dtReel, vueT, descente || sq?.c.vue === 'suivi' ? xD : null); // (point de vue pris par l'utilisateur)
    camPrec.c.copy(_c); camPrec.v.copy(_v); camPrec.tete = vueT; camPrec.zoom = zoomVoulu; camPrec.ok = true;
    zoomVoulu *= 1 + 0.3 * vueLibre.diagonale * (1 - bitVue); // (téléphone debout, trou en diagonale : la même longueur tient, en plus gros)
    if (Math.abs(camera.zoom - zoomVoulu) > 1e-4) { camera.zoom = zoomVoulu; camera.updateProjectionMatrix(); }
    poserCamera(_c, _v, dtReel);
    if (ombres && !vueT) suivreOmbre(e);
    vueLibre.ici(e > 0.5 ? null : sq?.ecart?.tete ? 0 : borne(trou.sous(vueT ? X_LANCE : xVueC) / prof, 0, 1)); // (repère : « ici » ; le réglage de l'écart se fait à la surface)
    majRegle(vueT, (e > 0.5 ? 1 : passe) * L_TUBE, xIci, nTiges, couronneOn || sq?.c.vue === 'pres' || (!!sq?.ecart && !sq.ecart.tete)); // (de tout près sur le bas : pas de règle, elle couvrirait les pièces)
    echelle.maj((regle.el.hidden || regle.el.classList.contains('efface')) && !descente && enFuite < 0.02 && sq?.c.vue !== 'suivi', camera, pivot, vueT ? groupeTete : tout, vueT ? TT.cadre.demi : R.trou + rang, couronneOn && !sq ? 0 : null, vueT ? 1 : ALLONGE, vueL, vueH, echTexte, nomsVite ? 0 : dtReel, couronneOn && !sq);
    if (descente && uD >= 1 && !descente.arrive) {
      const sens = descente.sens;
      prochainSens = -sens;
      if (sens < 0 && grande) { descente.arrive = descente.pause = true; majTrajet(); panneau.dispatchEvent(new CustomEvent('lecture', { bubbles: true })); } else descendre(false); // (agrandie : la caméra reste au collet, « Descendre » est prêt)
      if (sens < 0 && !grande && !vueLibre.prise) auCollet?.('arrivee'); // arrivé au collet : la vue principale montre la place de travail
    }
    montrerRalenti(sq?.marque || (leve && lever.marque) || (sq && fore && sq.c.vue === 'fond' && (sq.c.id !== 'reprise' || sq.u >= COUPS.avance) ? 'a' : '')); // (a : des décimètres forés en quelques secondes)
    // fondu enchaîné : la coupe passe à la vue « Tête » (autre scène) ou l'inverse : l'image d'avant s'efface
    const sceneVue = vueT ? 'tete' : 'trou';
    if (fondu.de && fondu.de !== sceneVue) commencerFondu(); else avancerFondu(dtReel);
    fondu.de = sceneVue; voilePret = false;
    // trait orange (coupe et vue « Tête »), traits de contour et hachures des coupes : même largeur et même pas à l'écran,
    // quelle que soit la finesse du rendu
    const pr = renderer.getPixelRatio();
    PX_CSS.value = pr;
    LARGEUR_TRAIT.value = TRAIT_PX * pr;
    VERRE.value = transparence ? 1 : 0;
    planDedans.constant = transparence ? 100 : 0;
    const fermee = bitEntiere || (eclatee && bitPleine > 0.98); // (bit fermée : ce qu'elle entoure est entier aussi)
    planPrise.constant = (transparence && !sansCarotte) || fermee ? 100 : 0;
    planBoitier.constant = fermee ? 100 : 0; planBoitier.normal.copy(planCoupe.normal);
    lampeFace.intensity = 2.4 * Math.max(bitVue, pivotBit.w);
    reperesBit.maj({ pres: vueT ? 0 : bitVue, face: lisse(kFace), pleine: bitPleine, carotte: !sansCarotte && k == null, arrive, avant: avantFace(arrive), coupe: fore && (f.rpm || 0) > 30, x: carottier.position.x, vide: sansCarotte && !!tubeAuFond() });
    if (TI.teteCat) TI.teteCat.visible = !(kFace > 0.9 && deBout()); // (de face, la tête est 3 m derrière la bit)
    sortiesBit.maj({ a: vueT || !aides.actif ? 0 : Math.max(lisse(2 * kFace - 1) * (debit > 0.02 ? 1 : 0.7), lisse(3 * pivotBit.w - 2)), coule: pivotBit.w > 0 ? 1 : Math.min(1, debit * 2), dt: pivotBit.w > 0 ? dtReel : Math.min(dt, 1.5 * dtReel), tourne: vueLibre.tour.haut * (vueLibre.tour.a - angle * 2 * Math.PI), x: carottier.position.x });
    poudreBit.maj({ a: couronneOn && fore && debit > 0.05 && vient.x > -0.02 ? bitVue * lisse(2 * bitPleine - 1) * (1 - lisse(2 * kFace)) : 0, aides: aides.actif, phi: vueLibre.tour.haut * (vueLibre.tour.a - angle * 2 * Math.PI), omega: vueLibre.tour.haut * 2 * Math.PI * tours, dt: Math.min(dt, 1.5 * dtReel) * Math.min(1, 1.5 * debit), dtReel, x: carottier.position.x });
    FORCE_HACHURES.value = transparence ? 0 : 1;
    if (vueT) { TT.transparence(transparence); TT.sansCarotte(sansCarotte); } else verre.maj(transparence && !bitNette);
    majAides(sq, f, { tP, uD: chemin ? chemin.moment : uD, enBas: !chemin || chemin.temps > 0, clac: eclatee ? sortie.clac : -1, k, passe, fore, debit, dt, dtReel, vueT, eclatee: e > 0.5, nomme: null, direct, cle: cleEtape, x: xVueC, prof, pr, bleue: bleue && visEau > 0.05, vu: visEau, dort: eauDort.visible && uDort.uOpacite.value > 0.3 && xVueC + demiVue > trou.collet + 1, dejaDit: !vueT && nomsCoupe.dit(/^ne tourne/) }); // aides visuelles (coupe-pedago.js ; après les tranches de la tête)
    // contours des sections du bas (recalculés si la pièce a tourné) : en Transparent, sans eau (bleue ou qui dort), rien ne les montre ; ils
    // ne servent plus qu'à placer des noms : quatre fois par seconde suffisent
    if (!vueT && (!transparence || eauBleue.visible || eauDort.visible || couronneOn || now - tContours > 0.25)) { contours.maj(renderer, !transparence || (couronneOn && bitPleine < 0.01)); tContours = transparence ? now : 0; } // (couronne ouverte : tranches bordées d'un trait fin)
    if (bitEntiere) contours.objets[0].visible = false; // (bit fermée : rien n'est coupé, pas de trait blanc au fond de ses waterways)
    for (const m of simples) m.transparent = m.opacity < 0.999 || !m.depthWrite;
    if (repos.aDessiner(renderer, vueT ? TT.scene : scene, camera, enMarche, fine ? 2 : nettete.on ? 1 : 0)) {
      if (vueT) TT.rendre(() => rendreScene(TT.scene)); else rendreScene(scene);
      toileVide = false;
    }
    aides.apres();
    trembler(dt > 0 ? aides.secousse : 0, now);
    bruits.maj(aides.coup, dt, seq ? seq.t : null, sq?.marque, grande, !!seq && (seq.pause || seq.fini || seq.attend)); // le bruit du coup (coupe-sons.js)

    // noms des pièces qui bougent (coupe du trou), et la rotation des tiges pendant le forage
    const nu = !aides.actif; // « Aides » décochées : dessin nu, le formateur interroge la classe (les noms gardent leur place : recochées, tout revient)
    if (nu !== dessinNu) { dessinNu = nu; for (const c of [calqueBouge, nomsTete, noms, calqueProf, cote]) c.style.visibility = nu ? 'hidden' : ''; }
    const face = eclatee && deBout(); // (« Pièces », tournée vers la face de la bit : les noms de la vue « De face »)
    const cache = !mob && !face;
    if (calqueBouge.hidden !== cache) calqueBouge.hidden = cache;
    if (cache && calqueBouge.childElementCount) nomsCoupe.vider();
    if (mob) {
      // trait jusqu'à la paroi du tube extérieur (tiges), du tube intérieur, ou jusqu'à l'axe (carotte, overshot)
      const yMob = (ids) => (ids.includes('tiges') ? (R.extI + R.extD) / 2 : ids.includes('carotte') || ids.includes('overshot') ? 0 : (R.intI + R.intD) / 2);
      const enForage = sq?.c.id === 'forage'; // (chapitre 2 : le nom du core dit la même chose que la phrase, il ne tourne pas)
      const tigesBit = (b) => { const xs = [-0.08, -0.15, -0.05, -0.22].map((d) => carottier.position.x + d); return { nom: 'Rods and bit (tiges et couronne)', verbe: b?.verbe || '', x: xs[0], xs, y: (R.carotte + R.trou) / 2, sens: b?.sens, info: !b, piece: ['couronne'], prio: b ? 0 : 0.4 }; };
      // (boîtier qui s'appuie sur la bit : plusieurs points sur sa tranche, de part et d'autre du core lifter qui le cache)
      const boitierAppuye = (b) => { const e = basCat && etendueTrou(basCat.fixes[0].parts[0]), xs = e ? [0.85, 0.95, 0.7, 0.1, 0.25].map((f) => mixage(e.x0, e.x1, f)) : [b.b], ys = [0.6, 0.35, 0.85].map((f) => mixage(R.carotte, R.intD, f)); return { nom: b.nom, verbe: b.verbe, choc: b.choc, x: xs[0], xs, y: ys[0], sens: b.sens, points: ys.slice(1).flatMap((y) => xs.slice(0, 3).map((x) => [x, y, 0])) }; };
      const items = [...bougeMob.values()].filter((b) => !enForage || b.nom !== MOB.carotte[0]).map((b) => {
        if (b.appui) return boitierAppuye(b); const tube = /^t[iv]$/.test(b.ids.join()), tous = [0, -0.3, 0.3, -0.8, 0.8].map((d) => borne(xVueC + d, b.a + (tube ? 0.2 : 0), b.ids.join() === 'overshot' ? b.b - 0.75 : b.b)), xs = tube ? tous.map((x) => Math.max(x, b.b - L_TUBE + 0.1)) : tous, y = yMob(b.ids); // (tube seul : sur le tube, sinon sur sa tête, plus mince)
        if (sq && k == null && b.nom === MOB.carotte[0]) xs.unshift(Math.max(b.a, b.b - 0.1)); // (core qui pousse : son bout du haut file, le nom se pose près de la bit)
        if (tube && sq?.pos && xVueC < b.b - L_TUBE + 0.4) { const xt = [0.28, 0.23, 0.33, 0.19, 0.4].map((f) => b.b + X_LANCE - f * (X_LANCE + L_TUBE)); return { nom: TETE_ET_TUBE, verbe: b.verbe.replace(/^(mont|descend)e?$/, '$1ent'), x: xt[0], xs: xt, y: R.intD * 0.5, sens: b.sens }; } // (la caméra est sur la tête : le tube est hors de la vue)
        if (presVu && b.ids.includes('tiges')) return tigesBit(b); // (de près au fond, des tiges on ne voit que la bit)
        return { nom: b.nom, verbe: b.verbe, x: xs[0], xs, y, sens: b.sens, points: (tube ? [R.intD * 0.5, 0] : b.ids.length > 1 ? [(R.intI + R.intD) / 2, R.carotte * 0.6, R.intD * 0.5] : []).filter((q) => q !== y).flatMap((q) => tous.slice(0, 3).map((x) => [x, q, 0])) }; });
      if (enForage && sq.bit < 0.02 && TI.carotte.visible) { const xs = [0.17, 0.22, -0.42, -0.55].map((d) => borne(xVueC + d, TI.g.position.x + TI.carotte.position.x + 0.06, -0.1)); items.push({ nom: MOB.carotte[0], verbe: 'ne tourne pas', x: xs[0], xs, y: R.carotte * 0.55, info: true }); }
      if (bitVue > 0.6 && !leve) {
        if (sq?.arrive !== 0 && !(sq?.bit < 0.98)) nommerCouronne(items, (f.rpm || 0) > 30 && k == null, fore, dt); // (chapitre 2 : sans noms tant que la bit est seule et pendant qu'elle s'ouvre)
      } else if ((f.rpm || 0) > 30 && k == null && !basEcart) { // ce qui tourne : la bit et la paroi du tube extérieur, ou les tiges plus haut (la carotte, elle, ne tourne pas) ; chacune si on la voit
        const eC = basCat && xVueC > -3 ? etendueTrou(basCat.couronne.groupe) : null, yC = [0.5, 0.3, 0.75].map((q) => mixage(R.carotte, R.trou, q));
        if (eC) items.push({ nom: 'Bit (couronne)', verbe: 'tourne', x: 0, xs: [0.55, 0.75, 0.35].map((q) => mixage(eC.x0, eC.x1, q)), y: yC[0], points: yC.slice(1).map((y) => [mixage(eC.x0, eC.x1, 0.55), y, 0]), rot: true, prio: 0.1, cote: enForage ? -1 : 1 });
        items.push({ nom: xVueC > X_LANCE ? 'Outer tube (tube extérieur)' : 'Rods (tiges)', verbe: xVueC > X_LANCE ? 'tourne' : 'tournent', x: 0, xs: [-0.35, -0.7, 0, -1.1, 0.4].map((d) => borne(xVueC + d, xCollet, -0.1)), y: (R.extI + R.extD) / 2, rot: true, prio: 0.2 });
      }
      // tube vide pompé : la bille, assise sur la bague indicatrice du côté de la lance, bouche le passage dans la tête
      if (TV.cat && TV.g.visible && k >= 0.68 && k < POSE.cede && !(sq?.cam?.reel > 0.2)) items.push({ nom: 'Ball (bille)', verbe: 'bouche le passage', x: TV.g.position.x + TV.teteCat.position.x - TV.cat.xBille * ALLONGE, info: true });
      // séquence, vue de près du fond : la pièce dont on parle (sans mouvement propre)
      // chapitre de l'écart, bas du carottier : les pièces dont on parle et le chemin de l'eau (de loin, puis de près sur
      // l'écart ; ancres dans le repère du trou, à l'œil)
      if (basEcart) {
        // (quatre noms au plus à la fois, écartés le long du trou ; de près, posés juste au-dessus de leur pièce)
        const xB = xEcart + TI.g.position.x, yT = (R.intD + R.extI) / 2, yB = (R.carotte * 1.02 + R.intD * 0.98) / 2;
        const eA = basCat && etendueTrou(basCat.fixes[0].parts[1]), eB = basCat && etendueTrou(basCat.fixes[0].parts[0]); // (le core lifter cache le boîtier là où il est : points de part et d'autre de lui)
        const xsB = eA && eB ? [mixage(eA.x1, eB.x1, 0.5), mixage(eB.x0, eA.x0, 0.5), mixage(eA.x1, eB.x1, 0.8), mixage(eB.x0, eA.x0, 0.2)] : [xB - 0.12];
        if (basEcart.pres < 0.5) {
          items.push({ nom: 'Drilling fluid (eau de forage)', verbe: 'descend entre les tubes', x: -1.05, y: yT, info: true });
          items.push({ nom: 'Core lifter case (boîtier d\'arrache-carotte)', verbe: '', x: xsB[0], xs: xsB, y: yB, info: true });
          items.push({ nom: 'Bit (couronne)', verbe: 'au fond', x: -0.12, y: R.trou * 0.9, info: true });
        } else if (basEcart.serre < 0.5) {
          // (bas allongé : de côté, on voit l'alésoir (reaming shell) autour du boîtier ; le tube extérieur est plus haut)
          items.push({ nom: 'Reaming shell (alésoir)', verbe: '', x: xB - 0.5, y: (R.extI + R.trou) / 2, info: true, ici: 16 });
          items.push({ nom: 'Inner tube (tube intérieur)', verbe: '', x: xB - 0.68, y: (R.intI + R.intD) / 2, info: true, ici: 16 });
          items.push({ nom: 'Core lifter case (boîtier d\'arrache-carotte)', verbe: '', x: xsB[0], xs: xsB, y: yB, info: true, ici: 16 });
          items.push({ nom: 'Bit (couronne)', verbe: '', x: -0.08, y: R.trou * 0.93, info: true, ici: 16 });
        } else {
          if (!bougeMob.has('ti')) items.push({ nom: 'Core lifter case (boîtier d\'arrache-carotte)', verbe: '', x: xsB[0], xs: xsB, y: yB, info: true, etape: true, ici: 16 }); // (etape : les deux bords de l'écart, nommés dès que la caméra s'arrête)
          items.push({ nom: 'Bit, inner shoulder (couronne, épaulement intérieur)', verbe: '', x: xEcart + (ecartEau + 0.0012) * ALLONGE, y: R.intD * 0.98, info: true, ici: 16 });
        }
      }
      // [accroche A13] (nom de main, posé sur l'arrache-carotte du bas allongé ; ancreNom de coupe-prise.js non utilisé)
      if (presVu && k >= COUPS.casse) items.unshift({ nom: 'Core (carotte)', verbe: k < 0.075 ? 'casse !' : '', x: XB_CASSURE, xs: [0, -0.05, -0.1, -0.15, -0.2].map((d) => XB_CASSURE + d), y: R.carotte * 0.96, choc: k < 0.075, info: true }); // (puis son nom reste, sans mot)
      // trajets dans les tiges : le mot du coup, sur le tube qui part, sort ou entre ; la lance où l'overshot arrive ; ce qui
      // retient la carotte
      const mt = sq && k != null && motTrajet(sq.c.id, k);
      if (mt) {
        const T = mt.objet === 'tv' ? TV.g : TI.g, xT = Math.min(T.position.x + xEcart - 0.5, trou.collet - 1.4);
        for (let i = items.length; i--;) if (/tube int/i.test(items[i].nom)) items.splice(i, 1);
        const epaule = sq.c.vue !== 'collet' && mt.objet === 'ti', xs = sq.c.vue === 'collet' ? [0, -0.4, 0.4, -0.8, 0.8].map((d) => xT + d) : epaule ? surEpaule() : surTete(T);
        items.unshift({ nom: sq.c.vue !== 'collet' ? TETE_ET_TUBE : mt.objet === 'tv' ? MOB.tv[0] : MOB.ti[0], verbe: mt.mot, x: xs[0], xs, y: R.intD * (epaule ? 0.9 : 0.5), choc: true }); // (à mi-rayon : sur la tête, plus mince que le tube, comme sur le tube)
      }
      // câble tendu, ou pompe ouverte, avant que le tube parte : ce qu'on regarde, sans verbe
      if (tendu) items.push({ nom: MOB.overshot[0], verbe: '', x: overshot.position.x - 0.4, xs: [-0.4, -0.8, -0.2].map((d) => overshot.position.x + d), y: 0, info: true }, { nom: TETE_ET_TUBE, verbe: '', x: surEpaule()[0], xs: surEpaule(), y: R.intD * 0.9, info: true });
      else if (sq?.c.id === 'pompe' && k < COUPS.pousse) items.push({ nom: TETE_ET_TUBE, verbe: '', x: surTete(TV.g)[0], xs: surTete(TV.g), y: R.intD * 0.5, info: true });
      if (!sq && !descente && k >= 0.36 && k < 0.42 && TI.cat && TI.teteCat) { // (en direct : ce qui se passe à la tête est nommé aussi)
        const xL = TI.g.position.x + X_LANCE, xV = xL + 0.65 * (TI.g.position.x + TI.teteCat.position.x - TI.cat.xBille * ALLONGE - xL);
        items.push({ nom: 'Latches (verrous)', verbe: k < COUPS.libre ? 'se replient' : 'repliés', x: xV, xs: [0, -0.15, 0.15, -0.3].map((d) => xV + d), y: R.intD * 0.8, info: k >= COUPS.libre, creux: true, prio: 0.1 });
      }
      if (sq ? sq.c.objet === 'ov' && k > COUPS.voit : !descente && k > 0.29 && k < 0.36) items.push({ nom: 'Spearhead (lance)', verbe: 'haut du tube plein', x: X_LANCE + 0.12, xs: [0.12, 0.05, 0.25].map((d) => X_LANCE + d), y: 0, info: true });
      if (sq?.c.objet === 'ti' && !seqJoue() && sq.cam.reel < 0.2 && Math.abs(TI.g.position.x + xEcart - xVueC) < 2.5) items.push({ nom: 'Core lifter (arrache-carotte)', verbe: 'retient le core', x: TI.g.position.x + xEcart - 0.03 * ALLONGE, y: (R.carotte + R.intD) / 2, info: true });
      if (presVu && (leve || seqJoue()) && !(k >= 0.0655 && k < 0.0695) && !items.some((it) => /^Rods and bit/.test(it.nom))) items.push(tigesBit()); // (même nom quand elles s'arrêtent ; au coup, l'éclat prend sa place : le nom revenait un instant dans « On revoit »)
      if (presVu) { // l'arrache-carotte, pièce du chapitre : toujours nommé (ancres le long de sa section, loin des flèches qui le serrent)
        const eA = basCat?.fixes[0].parts[1] && etendueTrou(basCat.fixes[0].parts[1]), xL = TI.g.position.x + xEcart - 0.03 * ALLONGE;
        items.push({ nom: 'Core lifter (arrache-carotte)', verbe: casse > 0.5 ? 'retient le core' : appuiVu > 0.058 ? '' : 'serre le core', x: xL, xs: eA ? [0.86, 0.94, 0.78, 0.7, 0.12, 0.2].map((f) => mixage(eA.x0, eA.x1, f)) : null, y: R.carotte * 1.03, info: true, prio: -0.5, etape: true }); // (etape : la pièce de l'étape passe avant celles de la phrase) // (rayon : dans l'épaisseur de la bague, B et N ; sa boîte, tournée, est trop haute)
      }
      // de près au fond (chapitre de l'écart, de côté et de tout près ; cassure de la carotte) : les autres pièces du bas
      // du carottier, nommées seulement s'il reste une place libre, sans cacher l'écart ni sa cote
      const libres = [];
      if ((basEcart && basEcart.pres >= 0.5) || sq?.cam?.noms || leve || (!sq && !bitVue && (chemin ? xFin - xD < 0.8 : basVuDePres(k == null)))) {
        if (chemin) citer(items, aides.phrase, bornesVue, lieuxPhrase(k)); // (« Inner tube » garde les points qu'il avait en route : il s'éteignait un instant à l'arrivée)
        nommerBas(items);
        const rc = rectCoteEcart(basEcart && basEcart.pres > 0.6);
        if (rc) libres.push(rc);
      }
      // dernière étape : un seul nom sur la bit, qui descend avec les tiges ; au coup, son mot prend cette place (jamais les deux)
      if (sq?.c.id === 'reprise' && sq.u < COUPS.touche + 0.08) {
        const b = [...bougeMob.values()].find((m) => m.ids.includes('tiges'));
        for (let i = items.length; i--;) if (items[i].nom === b?.nom || /^Bit \(/.test(items[i].nom)) items.splice(i, 1);
        items.unshift(sq.u >= COUPS.touche ? { ...tigesBit(), nom: 'Bit (couronne)', verbe: 'touche le roc', info: false, choc: true, prio: 0 } : b || sq.u < COUPS.tourne ? tigesBit(b) : { ...tigesBit(), verbe: 'tournent', rot: true, info: false, prio: 0 });
      }
      if (!sq && !bitVue && tubeParti(k) && (!chemin || chemin.lent)) nommerReste(items);
      else if (chemin?.lent) nommerTeteVue(items);
      if (sq?.pos) nommerTrajet(items, sq, k, xVueC);
      if ((sq || chemin || !items.length) && bitVue <= 0.6) citer(items, aides.phrase, bornesVue, lieuxPhrase(k)); // (ce que la phrase dit et que rien ne nomme)
      if (sq?.c.objet === 'tv' && sq.u > 0.67 && sq.u < 0.82) for (let i = items.length; i--;) if (items[i].nom === MOB.tv[0]) items.splice(i, 1); // (la caméra revient vers la bille : ce nom repassait moins d'une seconde)
      nommerBouge(items, trajet ? 40 : 12, libres);
    }
    // cote orange de l'écart (de côté et de près) : entre le bas du boîtier et l'épaulement intérieur de la couronne
    if (mob && basEcart && basEcart.pres > 0.6) coterEcart(xEcart + TI.g.position.x, xEcart + ecartEau * ALLONGE + carottier.position.x, 0.98 * R.intD, basEcart.ferme > 0.0005 ? 'smaller gap (écart plus petit)' : 'gap (écart)', basEcart.ferme > 0.0003 ? xEcart + TI.g.position.x - basEcart.ferme * ALLONGE : null);
    else if (appuiVu != null && appuiVu < COUPS.fond) coterEcart(xEcart + TI.g.position.x, xEcart + ecartEau * ALLONGE + carottier.position.x, 0.98 * R.intD, appuiVu < 0.025 ? 'gap (écart)' : 'gap closing (écart qui se ferme)'); // (casse : avant l'appui)
    else coterEcart(null);
    // repères de profondeur et numéros des tiges pendant les trajets (descente, remontée, séquence), posés après les noms
    // des pièces qui bougent pour s'en écarter
    // (et, sur la carotte qui remonte, ses mètres : 1, 2, 3 m)
    const monte = mob && TI.g.visible && !sansCarotte && (k >= 0.42 && k < 0.68) ? passe : 0;
    if ((trajet && bitVue < 0.5) || monte) reperesProf(prof, nTiges, trajet ? xD : xFin, mob ? rectsNoms : zonesVue(), (vueLibre.rayon * tanR) / camera.zoom, monte);
    else if (calqueProf.childElementCount) calqueProf.replaceChildren();

    // noms des pièces de la tête dont on parle ; s'ils se chevauchent, on les étage (trait jusqu'à la pièce)
    nomsTete.classList.toggle('visibles', vueT);
    if (vueT) nommerTete(); else { goutte.fond(aides.actif && sq?.ecart && !sq.ecart.tete ? { u: sq.u, eau: eauFond, camera, l: lVue(), h: hVue() } : null); if (nomsTete.childElementCount) nomsDeTete.vider(); } // (rien de la tête ne reste écrit sous la coupe)
    marquer(!seq || eclatee ? null : vueT ? nomsDeTete : mob ? nomsCoupe : null); // (le même trait sous le mot de la phrase et sous le nom)

    // noms des pièces (vue éclatée)
    noms.classList.toggle('visibles', eclatee && e > 0.6);
    if (eclatee && e > 0.6) {
      // pièces assemblées sur un même axe, nommées là où la caméra les voit (nomme, xNom), les plus importantes d'abord ;
      // nom plutôt au-dessus (haut) ou au-dessous du carottier (r : rayon où le trait touche la pièce)
      const l = lVue(), h = hVue(), liste = [];
      const mots = {}; // (pendant que l'overshot sort l'inner tube : ce que fait chaque ensemble)
      if (sortie.sort > 0.05 || (sq && tP > 0 && tP < T_SORTIE) || pasLus.includes('exterieur')) mots.exterieur = [sq && l < 520 ? 'reste' : 'reste dans le trou', '']; // (séquence : tant que la phrase le dit)
      if (sortie.tient) {
        mots.overshot = sortie.sens ? ['tire', 'bouge'] : sortie.sort > 0.5 ? ['tient le tube', ''] : ['clac ! accroché', 'choc'];
        if (sortie.sort > 0) mots.interieur = ['sort', sortie.sens ? 'bouge' : ''];
      } else if (sortie.jour > 0 && sortie.jour < 1) mots.overshot = sortie.jour < 0.3 ? ['', ''] : ['descend', 'bouge']; // (tout près : le mot du coup arrive)
      const place = (id, r, haut) => {
        if (!nomme(id)) return;
        const x = xNom(id), bord = (s) => aLEcran(x, s * r, 0, l, h), p = bord(haut ? 1 : -1); // les deux bords de la pièce : le trait part du plus proche du nom
        if (p) liste.push({ cle: id, nom: NOM_PIECE[id], cote: haut ? 1 : -1, etat: mots[id] ? mots[id][0] : l < 520 ? '' : ROLES[id], genre: mots[id]?.[1], icone: { choc: 'choc', bouge: 'fl' }[mots[id]?.[1]], ang: sortie.sens ? 180 : 0, piece: sq?.E && ENSEMBLE_DE[id] || piecesDuNom(NOM_PIECE[id]), prio: mots[id] ? 0 : 1 + (cadreP.arret ? PRIO_ARRETS[cadreP.arret] : PRIO_PIECES).indexOf(id), pts: [ancreDouble({ ...p, m: 0 }, bord(haut ? -1 : 1))] });
      };
      placer(tout);
      // trois rangs : un nom par ensemble, côté libre. Téléphone debout, trou en diagonale : les rangs d'à côté sortent par les coins, et deux noms
      // sur trois manquaient : au premier point vu (fs), et entre deux ensembles s'il le faut (bandes : les bords de chacun)
      const bandes = rang && l < 520 ? [[carottier, R.extD], [TI.g, R.intD], [overshot, R.intD * 0.7]].map(([o, r]) => bordsDe(o, r)) : null;
      if (rang) for (const [i, [id, y, r, fs, cote]] of [['exterieur', rang, R.extD, [0.3, 0.1, -0.1], 1], ['interieur', 0, R.intD, [0.84, 0.6], -1], ['overshot', -rang, R.intD * 0.7, [-0.7, 0, 0.2], 1]].entries()) {
        const f = fs.find((f) => { const q = aLEcran(cadreP.x + f * cadreP.demi, y + r, 0, l, h); return q && q.x > 0.06 * l && q.x < 0.94 * l && q.y > 0.06 * h && q.y < 0.94 * h; }) ?? fs[0], p = aLEcran(cadreP.x + f * cadreP.demi, y + r, 0, l, h);
        if (p) liste.push({ cle: id, nom: NOM_PIECE[id], cote, etat: l < 520 ? '' : ROLES[id], prio: 1, bandes: bandes?.every(Boolean) ? [bandes[i], ...bandes.filter((_, j) => j !== i)] : null, pts: [ancreDouble({ ...p, m: f }, aLEcran(cadreP.x + f * cadreP.demi, y - r, 0, l, h))] });
      }
      place('overshot', R.intD * 0.6, false);
      place('tete', R.intD * 0.6, false);
      place('raccords', R.extD, true);
      place('exterieur', R.extD, true);
      place('interieur', R.intD, false);
      place('carotte', R.carotte * 0.6, true);
      place('arrache', R.carotte * 1.06, false); // (dans l'épaisseur de la bague : R.intD, c'était son boîtier)
      place('couronne', R.trou, true);
      if (cadreP.arret === 3) { place('boitier', R.intD, false); place('alesoir', R.trou, true); }
      if (face || (pivotBit.w > 0 && !vueLibre.prise)) liste.length = 0; // (la caméra tourne vers la face : d'autres noms)
      const file = Math.abs(cadreP.x - cadreP.xVu) > 0.15 * cadreP.demi * dtReel;
      cadreP.xVu = cadreP.x;
      nomsPieces.poser(liste, { file, l, h, zones: zonesVue(), max: maxNoms(), bords: bordsDe(tout, R.trou), dt: dtReel, vite: nomsVite, ...deLEtape(), voir: voirTrou });
      if (face) { const items = []; nommerCouronne(items, false, false, dtReel); nommerBouge(items, 12); }
    }
  }
  /** L'eau derrière les pièces (eau-dort.js) : celle de la pompe remplit les tiges, jusqu'à la bille d'un tube vide ou jusqu'au haut du
   *  tube intérieur ; partout ailleurs, l'eau déjà là. Petites flèches : elle passe autour du tube plein qui remonte ; le tube vide
   *  qui descend la chasse devant lui, par la bit, et elle remonte dehors. */
  const uDort = eauDort.userData.eauDort, eFil = {};
  /** Où est la bille du tube vide (repère du carottier). */
  const xBilleVide = () => TV.g.position.x - carottier.position.x + (TV.cat && TV.teteCat ? TV.teteCat.position.x - TV.cat.xBille * ALLONGE : X_LANCE);
  /** Séquence : temps depuis que la pompe est ouverte, et moment où le tube vide part (s) ; rien ailleurs (eau-front.js compte). */
  const eFront = { depuis: null, part: null, debit: 0, opacite: 0, dt: 0, saut: false, de: 0, a: 0, ferme: false };
  function departPompe(sq) {
    const c = sq?.c, t0 = c?.id === 'pompe' ? 0.3 : null; // (0,3 s : la vue est posée)
    eFront.depuis = t0 == null ? null : seq.t - t0;
    eFront.part = c?.id === 'pompe' ? tDe(c, (COUPS.pousse - c.k[0]) / (c.k[1] - c.k[0])) - t0 : null;
    return eFront;
  }
  let dortVu = 1; // (la pompe part : l'eau qui dort reste, l'eau vive arrive dedans ; elle s'efface quand le front a fini son tour)
  function dormir({ piston, e, k, sq, dt, dtReel, saut, xTrou, demiVue, vient, visEau }) {
    const xC = carottier.position.x, sec = uDort.uSec.value, metal = uDort.uMetal.value, haut = -L_TUBE + 0.02;
    const court = vient.x < 1e5 || vient.y > -1e5, but = piston || court ? 1 : 1 - fluxEau.opacite;
    dortVu = saut || but >= dortVu ? but : Math.max(but, dortVu - dtReel / 0.4);
    const voile = transparence ? 1 : 0.6; // (Transparent éteint : plus pâle, les pièces coupées restent lisibles ; valeur non validée)
    const a = (1 - e) * (1 - bitVue * bitPleine) * (1 - 0.65 * bitVue) * dortVu * voile, vive = piston || xTrou - 1.4 * demiVue < haut ? visEau : 0; // (vue du bas du trou : pas de tiges à remplir)
    uDort.uOpacite.value = a; eauDort.visible = a > 0.004 || vive > 0.004;
    uDort.uVif.value.set(Math.min(vient.x, piston ? xBilleVide() : haut), vive * (transparence ? 1 : 0.85)); uDort.uEclat.value.set(vient.xEclat, vient.eclat);
    [uDort.uVifClair.value, uDort.uVifProfond.value] = BLEUS_VIFS[piston ? 'bute' : 'passe'];
    uDort.uBout.value = trou.collet - DEPASSE - xC;
    eauBleue.material.uniforms.uPlein.value = vive; eauPistonBleue.material.uniforms.uPlein.value = 2; eauPistonBleue.material.uniforms.uNappe.value = transparence ? 0 : 0.5;
    eauDort.material.stencilFuncMask = transparence ? GABARIT_BAS : GABARIT_BAS | GABARIT_PIECES; // (Transparent éteint : pas sur la coupe des pièces)
    // surface de l'eau : horizontale, au bas du collet (le trou descend : l'eau déborderait là)
    _v.set(trou.collet, 0, 0).applyMatrix4(tout.matrixWorld);
    uDort.uSurface.value = _v.y - R.trou * Math.sqrt(Math.max(0, 1 - _n.set(1, 0, 0).transformDirection(tout.matrixWorld).y ** 2));
    // un tube passe : il remonte dès que le câble l'a décollé ; il descend quand il est dans l'eau, puis quand la pompe le pousse
    const monte = TI.g.visible && k >= (sq ? COUPS.decolle : 0.42) && k < 0.66;
    const descend = !monte && piston && k < COUPS.toc && (k < 0.68 ? _v.set(TV.g.position.x, 0, 0).applyMatrix4(tout.matrixWorld).y < uDort.uSurface.value : !sq || k >= COUPS.pousse);
    const xQ = (monte ? TI : TV).g.position.x - xC;
    Object.assign(eFil, {
      a: a > 0.004 && !eclatee && (monte || descend) ? 1 : 0, aDehors: a > 0.004 && !eclatee && descend ? 1 : 0, dt, x0: xQ + (monte ? X_LANCE - 0.3 : 0.05), x1: monte ? xQ + 0.7 : -0.05, r: monte ? (R.intD + R.extI) / 2 : R.extI * 0.5,
      dehors0: trou.collet - xC, dehors1: -0.1 * ALLONGE, rDehors: (R.extD + R.trou) / 2, xVue: xTrou, demi: demiVue, surface: uDort.uSurface.value, rendu: renderer,
    });
    filEau.maj(eFil);
    if (!eauDort.visible) return;
    const pF = eauDort.geometry.attributes.position; // (tiges levées : jusqu'au fond du trou)
    if (Math.abs(pF.getX(2) + xC) > 1e-4) { pF.setX(2, -xC); pF.setX(3, -xC); pF.needsUpdate = true; }
    [TI, TV].forEach((T, i) => { // au sec : le dedans du tube intérieur et du boîtier des roulements
      const x = T.g.position.x - xC;
      sec[i].set(x - L_TUBE - 0.62, Math.min(x + xEcart, 0), T.g.visible ? R.intI + 0.3 * (R.intD - R.intI) : 0, 0); // (jusqu'au bas du boîtier : l'eau le touche ; jamais sous la bit)
      const [a1, b1, r1] = PAROIS.int, vu = T.g.visible ? 1 : -1; // (r1 < r0 : rien)
      metal[2 * i + 2].set(x - L_TUBE + 0.02, x + a1, R.intI, vu * R.intD); metal[2 * i + 3].set(x + a1, x + b1, R.intI, vu * r1);
    });
    metal[0].set(-1e6, PAROIS.ext[0], R.extI, R.extD); metal[1].set(PAROIS.ext[0], PAROIS.ext[1], R.extI, PAROIS.ext[2]); // tiges et tube extérieur
  }
  function mixage(a, b, k) { return a + (b - a) * k; }
  /** Marque du temps (séquence) : « Ralenti » au coup de l'étape, « On revoit », « Accéléré » pendant le forage, en haut de la vue ; on
   *  ne touche au document que si ça change. */
  const MARQUES = { r: 'Ralenti', v: 'On revoit', d: 'Au même moment', a: 'Accéléré' }; // (d : étape 10, le même moment que l'étape 9, vu au fond)
  let ralentiVu = '';
  function montrerRalenti(marque) {
    if (marque === ralentiVu) return;
    ralentiVu = marque;
    marqueRalenti.classList.toggle('visible', !!marque);
    if (!marque) return; // (le texte reste pendant qu'elle s'efface)
    const el = marqueRalenti.querySelector('small');
    marqueRalenti.querySelector('span').textContent = MARQUES[marque];
    el.hidden = !VITESSES[marque];
    if (!el.hidden) el.textContent = `×${String(marque === 'v' ? 0.1 : VITESSES.r).replace('.', ',')}`;
  }
  /** Coup : l'image tremble un peu (px à l'écran ; en pause et pour qui préfère moins de mouvement : non). */
  const calme = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  let secoueVu = '';
  function trembler(force, t) {
    const a = calme ? 0 : force * Math.min(6, 0.0032 * vueL), v = a > 0.3 ? `${(a * Math.sin(t * 83)).toFixed(1)}px ${(a * Math.cos(t * 67)).toFixed(1)}px` : '';
    if (v !== secoueVu) toileRendu.style.translate = secoueVu = v;
  }
  /** Fondu enchaîné (T_FONDU) quand la scène rendue change (coupe ↔ vue « Tête », séquence ou bouton « Tête ») : le
   *  canevas garde sa dernière image (preserveDrawingBuffer) ; on la copie dans le voile posé dessus, en pixels CSS
   *  (léger sur téléphone), puis le voile s'efface. fondu.fige : avance figée (essais, captures). */
  const T_FONDU = 0.5; // s (valeur non validée)
  const fondu = { de: null, t: 0, fige: null };
  let voilePret = false; // copie déjà faite : la toile vient de changer de taille (sortie de l'image nette)
  function commencerFondu() {
    if (!voilePret && !copierToile()) return;
    fondu.t = 0;
    voile.hidden = false;
    avancerFondu(0);
  }
  function copierToile() {
    const l = vueL, h = vueH;
    if (!l || !h || !toileRendu.width || toileVide) return false;
    if (voile.width !== l || voile.height !== h) { voile.width = l; voile.height = h; }
    const cx = voile.getContext('2d');
    cx.clearRect(0, 0, l, h);
    cx.drawImage(toileRendu, 0, 0, l, h);
    return true;
  }
  function avancerFondu(dtR) {
    if (voile.hidden) return;
    fondu.t += dtR;
    const p = fondu.fige ?? fondu.t / T_FONDU;
    if (p >= 1) { voile.hidden = true; return; }
    voile.style.opacity = (1 - lisse(p)).toFixed(3);
  }
  const visibleDans = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  const aLEcranTete = (o, p, l, h) => { o.localToWorld(_v.copy(p)).project(camera); return _v.z > 1 || Math.abs(_v.x) > 0.985 || Math.abs(_v.y) > 0.97 ? null : { x: ((_v.x + 1) / 2) * l, y: ((1 - _v.y) / 2) * h }; };
  const PORTEURS = [[/^Rods/, ['tige', 'exterieur', 'raccordV', 'raccordA']], [/^Overshot/, ['overshot', 'lance']], [/^Head/, ['verrous', 'corpsHaut', 'epaulement', 'corpsBas', 'lance']], [/^Inner/, ['interieur', 'boitier', 'bouchon']]];
  const porteurs = new Map(); // ensemble qui bouge d'un bloc → pièce qui porte son nom
  /** Vue « Tête » : points d'une pièce où son nom peut s'attacher (le sien, puis d'autres le long d'elle ; six au plus dans la vue). */
  function pointsTete(t, l, h) {
    const pts = [];
    for (let k = 0; k <= t.autres.length && pts.length < 6; k++) { const [p, q, m] = k ? t.autres[k - 1] : [t.p, t.q, t.m], a = aLEcranTete(t.obj, p, l, h), b = q && aLEcranTete(t.qObj, q, l, h); if (a || b) pts.push({ ...ancreDouble({ ...(a || b), m }, a && b), k, p: a ? p : q, o: a ? t.obj : t.qObj }); } // (vue approchée : un seul de ses deux bords y est)
    if (pts[0]?.k) pts.sort((a, b) => Math.abs(a.x - l / 2) - Math.abs(b.x - l / 2)); // (pièce longue dont le point habituel est hors de la vue : le plus près du milieu)
    return pts;
  }
  /** Vue « Tête » : noms des pièces dont on parle ou qui bougent (pose : coupe-noms.js). */
  function nommerTete() {
    const l = lVue(), h = hVue();
    placer(groupeTete);
    const vus = [], groupes = new Map(); // ensemble qui bouge d'un bloc → la pièce qui en porte le nom
    const dite = seq ? aides.phrase : ''; // (ce que la phrase cite se demande toujours, tant qu'elle est là)
    for (const t of etTete) {
      const b = bougeTete.get(t.id);
      if (seq && b && b.genre !== 'choc' && b.genre !== 'agent' && !allumesTete.has(t.id) && (planTete === 'verrous' || (planTete === 'verrouille' && (t.id === 'piston' || t.id === 'douille')) || (t.id === 'ressort' && planTete?.startsWith('plein')))) continue; // (étapes 13 et 19 : les pièces de la phrase, seules ; pas le piston, ni l'overshot, hors de la vue ; étape 8 : les soupapes, pas le ressort)
      const inf = infoTete?.[t.id], info = inf && !(inf.citee && dansPhrase(inf.nom, dite) < 0) ? inf : null;
      if (!(b || allumesTete.has(t.id) || info || (dite && dansPhrase(t.nom, dite) >= 0)) || !visibleDans(t.obj)) continue;
      const pts = pointsTete(t, l, h);
      if (!pts.length) continue;
      pts[0].o.localToWorld(_v.copy(pts[0].p));
      if (b) TT.groupe.localToWorld(TT.groupe.worldToLocal(_f1.copy(_v)).add(_f2.set(b.dx, b.dy, 0).multiplyScalar(0.004))).project(camera);
      _v.project(camera);
      const v = {
        t, b, info, pts, x: ((_v.x + 1) / 2) * l, y: ((1 - _v.y) / 2) * h,
        ang: b ? (Math.atan2(-(_f1.y - _v.y) * h, (_f1.x - _v.x) * l) * 180) / Math.PI : 0,
      };
      const dMilieu = Math.abs(_v.x) + 0.5 * Math.abs(_v.y);
      if (b?.groupe) { // ensemble : un seul nom, sur une de ses pièces (choisie plus bas)
        const d = dMilieu;
        if (!groupes.has(b.groupe)) groupes.set(b.groupe, []);
        groupes.get(b.groupe).push({ v, d });
      } else vus.push(v);
    }
    // nom d'un ensemble : sur la pièce dont parle d'abord l'explication s'il y en a (ex. les verrous, quand tiges, tête et
    // tube redescendent), sinon sur sa pièce la plus près du milieu de la vue ; pas à moins de 80 px d'une pièce nommée
    // seule (sinon on croirait qu'il parle de celle-là)
    const seuls = vus.map((v) => v.x), ordreAllume = [...allumesTete];
    const priorite = (id) => { const i = ordreAllume.indexOf(id); return i < 0 ? 99 : i; };
    for (const cands of groupes.values()) {
      const citees = PORTEURS.find(([r]) => r.test(cands[0].v.b.groupe))?.[1], cite = (c) => (!citees || citees.includes(c.v.t.id) ? 0 : 1); // (le point sur une pièce que ce nom cite : « Rods… », pas sur les valves)
      cands.sort((a, b) => cite(a) - cite(b) || priorite(a.v.t.id) - priorite(b.v.t.id) || a.d - b.d);
      const bons = cands.filter((c) => !cite(c)), choix = bons.length ? bons : cands;
      const libre = (c) => seuls.every((x) => Math.abs(x - c.v.x) > 80), avant = choix.find((c) => c.v.t.id === porteurs.get(c.v.b.groupe)); // (il reste sur la même pièce)
      const v = (avant && libre(avant) ? avant : choix.find(libre) || avant || choix[0]).v;
      porteurs.set(v.b.groupe, v.t.id);
      if (v.b.seul && !/^Rods/.test(v.b.groupe) && nomsDeTete.montre(v.t.nom)) v.b = { ...v.b, groupe: null, verbe: v.b.seul }; // (sa pièce est déjà nommée : elle garde son nom, avec son mot ; pas le raccord, vissé dans les tiges : il ne descend pas seul)
      vus.push(v);
      for (const c of cands) if (c.v !== v && allumesTete.has(c.v.t.id) && nomsDeTete.montre(c.v.t.nom)) vus.push({ ...c.v, b: null }); // (déjà nommée, et l'explication en parle : son nom reste)
    }
    const items = vus.map(({ t, b, ang, pts, info: inf }) => {
      const info = b ? null : inf, etat = b ? b.verbe : info?.verbe || (!seq && l >= 800 && ROLES_TETE[t.id]) || ''; // (hors séquence : à quoi sert la pièce)
      const p = priorite(t.id); // d'abord ce qui bouge seul et ce dont parle l'explication, dans son ordre
      return {
        t, enPlus: !b && !info, nom: b?.groupe || info?.nom || t.nom, etat, ang, cote: t.bas ? -1 : 1, piece: info?.pieces || (t.id === 'bouchon' ? ['bouchon', 'interieur'] : [t.id]), pts,
        genre: b?.genre === 'choc' || b?.genre === 'eau' ? b.genre : b || info?.rot ? 'bouge' : '', icone: b ? { choc: 'choc', rot: 'rot' }[b.genre] || (ETATS.test(etat) ? '' : 'fl') : info?.rot ? 'rot' : /^ne (tourne|bouge)/.test(etat) ? 'fixe' : '',
        prio: b?.genre === 'choc' ? -1 : b?.genre === 'agent' ? -0.5 : info?.prio ?? Math.min(p < 99 ? p : 9, b ? (b.groupe ? 2.5 : 0.5) : 9), // (le mot du coup d'abord)
      };
    });
    for (let i = items.length; i--;) if (items[i].enPlus && !items[i].etat && items.some((o) => o !== items[i] && ditAussi(o.nom, items[i].nom))) items.splice(i, 1); // (écran très large : « Inner tube » à côté de « Inner tube and its cap » ; une fois suffit, comme dans la coupe, noms-phrase.js)
    // pièces soulignées d'un trait orange : une ou deux au plus, parmi celles qui bougent et dont le nom est montré ;
    // d'abord celles dont parle l'explication, puis celles qui bougent seules (pas d'un bloc), puis les plus près du
    // milieu. Un bloc qui bouge (tiges, tête et tube) : seulement la pièce qui porte son nom, si l'explication en parle.
    // Les autres gardent leur couleur.
    const rang = (v) => (allumesTete.has(v.t.id) ? 2 : 0) + (v.b.groupe ? 0 : 1);
    TT.souligner(vus.filter((v) => v.b && v.b.genre !== 'eau' && TT.soulignable(v.t.id) && (!v.b.groupe || allumesTete.has(v.t.id)))
      .sort((a, b) => rang(b) - rang(a) || priorite(a.t.id) - priorite(b.t.id) || Math.abs(a.x - l / 2) - Math.abs(b.x - l / 2))
      .slice(0, MAX_SOULIGNES).map((v) => v.t.id));
    // la bille, dont on parle, reste dégagée : aucun nom ne se pose dessus (un trait peut la croiser)
    const zones = [...zonesVue()], tb = etTete.find((t) => t.id === 'bille');
    if (tb?.q && visibleDans(tb.obj)) {
      const P = (p) => { tb.obj.localToWorld(_v.copy(p)).project(camera); return [((_v.x + 1) / 2) * l, ((1 - _v.y) / 2) * h]; };
      const a = P(tb.p), b = P(tb.q), r = 0.55 * Math.hypot(a[0] - b[0], a[1] - b[1]), x = (a[0] + b[0]) / 2, y = (a[1] + b[1]) / 2;
      zones.push({ x0: x - r, x1: x + r, y0: y - r, y1: y + r, trait: false });
    }
    const zG = goutte.maj({ on: aides.actif && planTete === 'lecon1' && seq?.i === 3, eau: TT.eau, camera, l, h, bords: bordsDe(TT.groupe, TT.cadre.demi), zones, dt: dtNoms }); // étapes du chemin de l'eau
    if (zG) zones.push(zG);
    if (zG) for (let i = items.length; i--;) if (!items[i].etat && (/^Rods/.test(items[i].nom) || dansPhrase(items[i].nom, dite) < 0)) items.splice(i, 1); // (la goutte : sa carte bleue dit déjà où elle est ; restent la pièce de la phrase et les noms qui portent un mot)
    if (seqJoue()) for (const it of nomsDeTete.enLecture(items)) { const pts = visibleDans(it.t.obj) ? pointsTete(it.t, l, h) : []; if (pts.length) items.push({ ...it, pts, etat: '', genre: '', icone: '' }); } // (plus demandé, mais pas encore lu : il reste sur sa pièce, sans son mot)
    nomsDeTete.poser(items, { l, h, zones, max: maxNoms(), bords: bordsDe(TT.groupe, TT.cadre.demi * 1.04), dt: dtNoms, vite: nomsVite, ...deLEtape(), voir: voirTete });
  }
  /** Repères pendant la descente et la remontée, sur la paroi coupée : collet, profondeur (chaque mètre, ou tous les
   *  10 m dans un trou de plus de 30 m), fond du trou ; au-dessus du trou, numéro de chaque tige près de la caméra (1 : la
   *  première vissée sur le carottier). Ils restent dans la vue et ne touchent ni les noms des pièces qui bougent, ni
   *  leurs traits (noms : boîtes et traits de nommerBouge), ni un autre repère (placerRepere). */
  function reperesProf(prof, nTiges, xCam, noms = [], portee = 6, carotte = 0) {
    const l = lVue(), h = hVue(), vus = [];
    // (places dans le trou montré, coupe-trajet.js ; rien dans la partie abrégée ; portee : demi-largeur vue, unités)
    vus.push([trou.collet, 'Collar (collet)', '', -1]);
    vus.push([trou.collet - 2.2, 'Drift (galerie)', 'zone', -1], [trou.collet + 1.5, 'Rock (roc)', 'zone', -1]);
    if (descente && !seq) vus.push([trou.collet - 2, '← Drill (foreuse)', 'zone', 1]); // (de quel côté est la foreuse)
    for (let m = 1; m <= Math.round(carotte * L_TUBE_M); m++) vus.push([TI.g.position.x - m * ALLONGE, `${m} m de core`, 'tige carotte', 1]);
    if (!vue.querySelector('.sm-accelere.visible')) for (const [x, m] of trou.metres(xCam, portee, prof)) vus.push([x, `${m} m`, '', -1]); // (« Accéléré » dit déjà la profondeur : pas deux nombres à la fois)
    vus.push([0, `${l < 520 ? 'Bottom' : 'Bottom (fond)'} ${fmt(prof, 1)} m`, 'fond', -1]);
    if (!seq || CHAPITRES[seq.i].objet === 'tv') for (const [x, n] of trou.tiges(xCam, portee, nTiges)) vus.push([x, seq ? 'Rod (tige)' : l < 800 ? `Rod ${n}` : `Rod ${n} (tige)`, 'tige', 1]); // (séquence : sans numéro, « tige 47/50 » se lisait à l'envers ; et seulement où les rods n'ont pas leur nom)
    const pris = [...noms];
    marques.debut(l, h, echTexte, tReel);
    for (const [x, txt, cl, cote] of vus) {
      // un numéro de tige peut se poser ailleurs que le milieu de sa tige : il glisse le long d'elle pour laisser passer un
      // nom (ou pour entrer dans la vue) ; un repère de profondeur reste à sa place
      let t = null, place = null, ax = 0, ay = 0;
      for (const d of cl === 'tige' || cl === 'zone' ? GLISSE_TIGE : [0]) {
        _p.set(x + d, cote * (R.trou + 0.02), 0).applyMatrix4(tout.matrixWorld).project(camera); // bord du trou, sur la tranche
        ax = ((_p.x + 1) / 2) * l; ay = ((1 - _p.y) / 2) * h;
        if (_p.z > 1 || ax < 2 || ax > l - 2 || ay < 2 || ay > h - 2) continue; // ancre hors de la vue
        t ||= marques.taille(txt, cl); // (coupe-reperes.js : mesurée une seule fois par tournure)
        place = placerRepere(pris, ax, ay, t[0], t[1], cote > 0, l, h);
        if (place) break;
      }
      if (place) marques.poser(txt, cl, place, ax, ay); // (pas de place libre : pas montré)
    }
    marques.fin();
  }
  /** Place d'un repère d'ancre (ax, ay) : trait vertical de longueur lg (16 px, puis plus long par pas de 22 px), boîte
   *  w × hh au bout (au-dessus de l'ancre si haut, sinon dessous), trait au bord gauche de la boîte ou plus à droite (dx :
   *  la boîte glisse à gauche, au bord droit de la vue ou pour laisser passer un nom). Hors des rectangles pris (marge
   *  3 px), dans la vue. Ajoute la boîte et le trait à pris et rend { lg, dx }, ou null s'il n'y a pas de place.
   *  (Pas de 22 px, 4 longueurs, marge 3 px : valeurs non validées, réglées à l'œil.) */
  // décalages (m) essayés pour un numéro de tige, le long de sa tige de 3,05 m (valeurs non validées, réglées à l'œil)
  const GLISSE_TIGE = [0, -0.4, 0.4, -0.8, 0.8, -1.2, 1.2];
  function placerRepere(pris, ax, ay, w, hh, haut, l, h) {
    const libre = (r) => pris.every((q) => r.x1 + 3 <= q.x0 || r.x0 >= q.x1 + 3 || r.y1 + 3 <= q.y0 || r.y0 >= q.y1 + 3);
    const dxMin = Math.max(0, Math.ceil(ax - 1 + w - (l - 2))), dxMax = Math.min(w - 4, Math.floor(ax - 3));
    if (!(w > 0) || dxMin > dxMax) return null;
    for (let n = 0; n < 4; n++) {
      const lg = 16 + 22 * n;
      const y0 = haut ? ay - lg - hh : ay + lg, y1 = y0 + hh;
      if (y0 < 2 || y1 > h - 2) break;
      const trait = { x0: ax - 2, x1: ax, y0: haut ? y1 : ay, y1: haut ? ay : y0 };
      if (!libre(trait)) continue;
      for (let i = 0; i <= 6; i++) {
        const dx = Math.round(dxMin + ((dxMax - dxMin) * i) / 6);
        const boite = { x0: ax - 1 - dx, x1: ax - 1 - dx + w, y0, y1 };
        if (!libre(boite)) continue;
        pris.push(boite, trait);
        return { lg, dx };
      }
    }
    return null;
  }

  // aides visuelles (coupe-pedago.js) : idée clé dans la vue, pièce mise en lumière, flèches ; pièces de la coupe par nom
  const aides = creerAides({ panneau, vue, camera, tout, R, ALLONGE, rectDans, cadre: { get l() { return vueL || vue.clientWidth; }, get h() { return vueH || vue.clientHeight; } } });
  const marquer = creerMarque(panneau);
  const bruits = creerSonsCoupe(sons);
  const habillerAides = (B = null) => {
    TV.g.userData.prefixe = 'v:'; // (tube vide : ses pièces à part)
    aides.habiller([['exterieur', ext], ['tiges', tiges], ['tiges', train], ['alesoir', alesoir], ['couronne', couronne], ['bague', bague], ...joints.map((j) => ['raccords', j]),
      ...(B?.fixes || []).flatMap((inst) => [['boitier', inst.parts[0]], ['arrache', inst.parts[1]], ['arretoir', inst.parts[2]]])]);
  };
  const xBagueHaut = () => bague.geometry.boundingBox?.min.x ?? (bague.geometry.computeBoundingBox(), bague.geometry.boundingBox.min.x); // haut de la bague d'appui (unités, repère du trou)
  const xBilleTV = () => TV.teteCat.position.x - TV.cat.xBille * ALLONGE; // bille du tube vide posé (idem)
  const ecranAides = new THREE.Vector2();
  let rAides = null; // (résultat de TT.maj, à cette image)
  /** Aides visuelles à cette image : le chapitre (ou l'étape en direct), l'état du cycle, la place des ensembles (m, repère du trou). */
  function majAides(sq, f, { cle, direct, x, prof, pr, tP, uD, enBas, ...o }) { // (enBas : la caméra est sur le carottier, pas le long des tiges)
    const c = sq?.c, vue = o.eclatee || o.vueT ? null : c ? (c.vue === 'tete' ? 'ecart' : c.vue === 'suivi' ? c.objet : c.vue) : descente ? null : o.k == null || (couronneOn && lever.k == null) ? 'fond' : o.k < 0.1 ? 'pres' : o.k < 0.36 ? 'ov' : o.k < 0.66 ? 'ti' : o.k < 0.68 ? null : o.k < 0.86 ? 'tv' : 'fond'; // (en direct : les mêmes flèches et éclats qu'aux mêmes moments des chapitres)
    const i = sq ? seq.i : cle == null ? direct?.i : null, u = sq?.u ?? 0, C = i == null ? null : CHAPITRES[i];
    // moment dans l'unité du chapitre (COUPS, coupe-coups.js) ; en direct : la leçon de la tête, ou la reprise du forage (et la 2e phrase
    // du forage à 0,42 de la passe : au chapitre 2, elle vient bien plus tôt)
    const moment = !C ? null : C.k ? (!sq && C.id === 'descend' ? (o.k < 0.3 ? C.k[0] : COUPS.voit) : o.k) : C.id === 'ensembles' ? (sq ? u - T_RANGS / T_ENSEMBLES : tP / (T_SORTIE + T_PIECES + 1)) : C.id === 'reprise' ? (sq ? u : o.fore ? 1 : 0) : C.passe ? (sq || C.id !== 'forage' ? o.passe : o.passe * (PASSE_OUVERTE / 0.42)) : sq ? u : C.id === 'ecart' ? 0 : rAides?.u ?? 0;
    renderer.getDrawingBufferSize(ecranAides);
    aides.maj({
      ...o, vue, pr, lifter: vue === 'pres' ? cerne.repere(basCat, etat) : null, deFace: kFace, tour: vueLibre.tour, ech: echTexte, enSeq: !!sq, chap: couronneOn && lever.k == null ? `bit-${bitFace ? 'face' : !bitOuverte ? (f.rpm || 0) > 30 ? 'entiere' : 'arret' : tubeAuFond() ? 'ouverte' : 'vide'}` : !sq && eclatee && (cadreP.arret || (visite.choisi == null && tP > 5.5)) ? pivotBit.w > 0.5 ? 'bit-arret' : `pieces-${cadreP.arret || 1}` : !sq && enBas && tubeParti(o.k) ? 'direct-parti' : C ? C.id : cle === 'arret' && !o.vueT && !(o.passe > 0.01) ? 'direct-pret' : cle ? `${o.vueT ? 'tete' : 'direct'}-${cle}` : null, moment: cle ? uD : moment, xCassure: XB_CASSURE, rpm: f.rpm || 0, ecran: ecranAides,
      r: o.vueT ? rAides : null, reglage: sq?.ecart?.reglage ?? null, tours: sq?.ecart?.tours ?? 0, ecrou: sq?.ecart?.ecrou ?? 0,
      bit: bitVue, ouverte: couronneOn && bitPleine < 0.5, xVue: x, large: sq?.cam?.large || 0, xCar: carottier.position.x, xTI: TI.g.position.x, xTV: TV.g.position.x, xOv: overshot.visible ? overshot.position.x : null,
      xBague: xBagueHaut(), xBille: TV.cat ? TV.g.position.x + xBilleTV() : null,
      ovBouche, xLance: X_LANCE, xTube: -L_TUBE, xEcart, xCollet: trou.collet, xBasCar: TI.g.position.x + TI.carotte.position.x + TI.carotte.scale.x, lgCar: TI.carotte.scale.x,
      carotte: TI.carotte.visible, boue: o.fore && (f.eau || 0) > 0 && !o.vueT, sort: c?.vue === 'collet' ? entre(u, 0.05, COLLET.arret + 0.015) : 0, rentre: c?.vue === 'collet' ? entre(u, COLLET.repart - 0.005, 0.97) : 0,
      sonne: !!sons?.actif, venue: sq?.c.k || sq?.c.rythme ? phraseVenue : null, // (coupe-sons.js ; phrase de l'étape)
    });
    if (legendeVue !== aides.legende) { legendeVue = aides.legende; zonesT = -1; } // (légende plus large ou plus courte : les noms s'écartent tout de suite)
  }

  return repos.brancher({ // [accroche A14] (chaque commande réveille la coupe en pause)
    panneau,
    /** Aides visuelles montrées (on) ou masquées (coupe-pedago.js). */
    aides: aides.montrer,
    /** Bruits des coups (coupe-sons.js) et éclat de cette image (essais). */
    bruits, get coup() { return { ...aides.coup }; },
    get ouvert() { return ouvert; },
    /** Mesures du rendu à la dernière image (essais, budgets des chantiers) : programmes, textures, géométries, appels de
     *  dessin, triangles ; null avant la première ouverture. */
    get mesures() {
      if (!renderer) return null;
      const i = renderer.info;
      return { programmes: i.programs?.length ?? 0, textures: i.memory.textures, geometries: i.memory.geometries, appels: i.render.calls, triangles: i.render.triangles };
    },
    /** Fluidité (essais) : finesse du rendu et repos ; toujoursDessiner(true) : redessinée sans arrêt, même en pause (mesures). */
    get fluidite() { return { ...finesse.etat, repos: repos.auRepos, ...nettete.etat }; },
    nettete: nettete.forcer, // image nette à l'arrêt : true, toujours ; false, jamais ; null, selon la vitesse (essais)
    toujoursDessiner: repos.toujours,
    /** État de la coupe à la dernière image (copie ; essais). */
    get etatFond() { return { ...etat }; },
    /** Circuit de l'eau en cinq étapes : [{ id, x, r, sens, nom, verbe, fr, en }] (repère du carottier ; coupe-eau.js). */
    get etapesEau() { return eauFond.etapes; },
    ouvrir,
    eclater(on = !eclatee) { sequence(false); poserEclatee(on); if (on) { descendre(false); tete(false); } },
    descendre,
    get descente() { return !!descente; },
    agrandir,
    get grande() { return grande; },
    tete,
    get vueTete() { return teteOn; },
    /** Vue « Tête » chargée (essais) : creerTete(), ou null. */
    get teteVue() { return TT; },
    /** Vue « Tête » : pièces soulignées d'un trait orange et noms montrés, avec leur place (essais). */
    get teteNoms() {
      return {
        soulignes: TT ? TT.soulignes : [],
        noms: nomsDeTete.montres,
      };
    },
    /** Noms demandés et pas montrés, et pourquoi (essais). */
    get nomsManques() { return teteOn && TT ? nomsDeTete.manques : [...nomsCoupe.manques, ...nomsPieces.manques]; },
    /** Noms montrés, contrôlés : [{ nom, attendu (sa pièce), touche (la première pièce vue à son point), bon }] (essais : corr/noms/controle-noms). */
    controleNoms() {
      const l = lVue(), h = hVue();
      if (!renderer || !l) return [];
      if (teteOn && TT) return visee.controler(TT.groupe, nomsDeTete.ancres, l, h, pieceTete);
      return visee.controler(tout, [...(calqueBouge.hidden ? [] : nomsCoupe.ancres), ...(noms.classList.contains('visibles') ? nomsPieces.ancres : [])], l, h, pieceTrou);
    },
    /** Coupe du trou : ensembles soulignés d'un trait orange à cette image (essais). */
    get soulignesCoupe() { return [...soulignesCoupe]; },
    /** Tête du tube intérieur et overshot du catalogue chargés dans la coupe (essais : sinon, formes simples). */
    get piecesCatalogue() { return piecesPretes; },
    vueDepart,
    /** Image PNG (Blob) de la vue montrée, noms et phrase compris (« Capture d'écran »). */
    capturer: () => imageDeCoupe(panneau, toileRendu),
    /** Exploration 3D réglée d'un coup (essais) : { lacet, tangage, zoom, decal: [x, y, z] }. */
    explorer(o = {}) {
      vueLibre.explorer(o);
    },
    /** Pose de la caméra (essais) et vues rapides : 'face', 'dos', 'dessus', 'dessous', 'bout', 'depart'. */
    get pose() { return vueLibre.pose; },
    vueRapide: vueLibre.vueRapide,
    vuesRapides: vueLibre.deplier,
    get vuesOuvertes() { return vueLibre.vuesOuvertes; },
    /** Vue « Tête » : cadrage posé d'un coup à la prochaine image, sans glisser (essais, saut d'étape). */
    recadrer() { centreTete = NaN; largeurTete = NaN; presTete = NaN; planTete = null; },
    /** Vue « Tête », pendant le forage : explication n tout de suite, cadrage posé d'un coup (essais, vidéo explicative). */
    teteLecon(n) { TT?.lecon(n); centreTete = NaN; largeurTete = NaN; presTete = NaN; planTete = null; },
    /** Séquence : la lancer (au chapitre i, compté de 0) ou l'arrêter. */
    sequence,
    /** La foreuse saute d'une étape à l'autre (ecran.js) : l'eau y prend son débit d'un coup (pas de pompe qui démarre). */
    sauter() { sautEau = true; TT?.oublier(true); }, // (les mots de l'étape quittée s'effacent)
    get enSequence() { return !!seq; },
    /** Eau du cadran (dernière image) : { psi, debit (0 à 1) } ; la console de la STM la suit pendant la Séquence. */
    get eau() { return { psi: psiEau, debit: debitEau }; },
    /** Séquence : numéro du chapitre affiché (compté de 1), 0 hors séquence (lien à partager). */
    get chapitreEnCours() { return seq ? seq.i + 1 : 0; },
    /** Séquence : où on en est dans ce chapitre, de 0 à 1 (le u de chapitre()). */
    get avance() { return seq ? uDe(CHAPITRES[seq.i], seq.t) : 0; },
    /** Séquence : chapitre i (compté de 0), à u (0 à 1) dans le chapitre ; pause : figée là (essais, captures). Le
     *  cadrage est posé d'un coup (pas de fondu ni de glissé). */
    chapitre(i, u = 0, pause = false) {
      const autre = !seq || i !== seq.i;
      if (!seq) sequence(true, i);
      allerChapitre(i, u);
      if (autre) vueDepart();
      seq.pause = pause;
      seq.tr = null;
      seq.gros = null; // caméra du ralenti posée d'un coup aussi
      vueLibre.dUnCoup();
      centreTete = NaN; largeurTete = NaN; presTete = NaN; planTete = null;
      majBarre();
      return CHAPITRES[seq.i];
    },
    /** Fondu enchaîné coupe ↔ vue « Tête » figé à p (0 à 1 ; null : il reprend) : essais, captures. */
    figerFondu(p = null) { fondu.fige = p; },
    /** Ce que joue la coupe (séquence ou descente), pour les commandes de l'écran (ecran.js). */
    get joue() { return !!seq || (!!descente && !descente.arrive) || seule(); },
    get enPause() { return seq ? arretee() : descente ? !!descente.pause : seule() && seulePause; },
    /** « Head », « Bit » ou « Pièces » agrandie : elle joue toute seule, la foreuse attend derrière. */
    get enRonde() { return seule(); },
    basculer, voisin, reprendre, pasAPas, revoir, lacherBarre: avance.lacher,
    /** Vue d'ensemble du trou, en direct (bouton « Trou »). */
    trou: vueTrou,
    /** Aides montrées (faux : dessin nu). */
    get avecAides() { return aides.actif; },
    get enPasAPas() { return pasSeq; },
    /** Étape où « Séquence » ramène (comptée de 1 ; 0 : le début), et la poser (l'onglet la retient : coupe-commandes.js). */
    get etapeGardee() { return gardee == null ? 0 : gardee + 1; },
    garderEtape(n) { if (!seq) garderEtape(n > 0 && n <= CHAPITRES.length ? n - 1 : null); },
    get vuePieces() { return eclatee && !seq; },
    get teteEntiere() { return entiere; },
    /** Touche du clavier pour la vue (coupe-orientation.js) : rend vrai si elle est prise. */
    touche: vueLibre.touche,
    saisir: vueLibre.saisir,
    /** Séquence ou descente : pause (on) ou lecture (off), sans changer de chapitre (« ? » et Réglages : ecran.js). */
    pauserSequence(on = true) { if (seq) { if (!seq.fini) seq.pause = !!on; majBarre(); } else if (seule()) { seulePause = !!on; direSeule(); } else if (descente && !descente.arrive) { descente.pause = !!on; panneau.dispatchEvent(new CustomEvent('lecture', { bubbles: true })); } },
    get chapitres() { return CHAPITRES.map((c, i) => ({ n: i + 1, titre: c.titre, fordia: c.fordia, vue: c.vue, duree: dureeChap(c) })); },
    /** Vue « Transparence » (on) ou coupe comme un dessin technique (off). */
    transparent: poserTransparence,
    /** Vue « Couronne » (bit) de près, couronne ouverte ou entière, carotte montrée ou enlevée. */
    couronne: voirCouronne, ouvrirCouronne, cadrerCouronne: choisirCadrage, carotte: choisirCarotte,
    /** « Lever » (vue « Bit » ouverte) ; a : figé à ce temps (s, essais). « Pièces » : arrêt n (1 à 3 ; 0 : tout). */
    lever: choisirLever, arret: allerArret,
    /** Ce qui avance tout seul dans la vue ouverte : l'arrêt où l'on reste (« Bit » : son cadrage ; « Pièces » : 0 à 3 ; « Head » :
     *  l'explication, 0 à 4), ou null (elles passent l'une après l'autre) ; et celui qu'on voit (lien copié : coupe-commandes.js). */
    get arretTenu() { return seq ? null : couronneOn ? (ronde.on ? null : cadrage()) : eclatee ? (visite.tenu ? visite.choisi : null) : teteOn ? leconVue : null; },
    get arretVu() { return seq ? null : couronneOn ? cadrage() : eclatee ? visite.choisi ?? cadreP.arret : teteOn ? leconVue ?? (/^lecon\d$/.test(planTete) ? Number(planTete.at(-1)) : null) : null; },
    lecon(n) { if (teteOn && !seq && leconVue !== n) { if (TT) tenirLecon(n); else leconVue = n; } },
    get vueCouronne() { return couronneOn; },
    get couronneOuverte() { return bitOuverte; },
    get couronneDeFace() { return bitFace; },
    get avecCarotte() { return !sansCarotte; },
    /** La carotte est-elle là d'elle-même dans cette vue ? (lien copié : coupe-commandes.js) */
    get carotteDeDepart() { return !couronneOn || bitFace; },
    get enTransparence() { return transparence; },
    /** Bouton « Tête entière » : la tête sans coupe (on) ou ouverte là où il faut (off). */
    entiere(on = !entiere) { entiere = !!on; TT?.entiere(entiere); bEntiere.setAttribute('aria-pressed', String(entiere)); return entiere; },
    /** Coques de la tête ouvertes à cette image (essais). */
    get coquesOuvertes() { return TT?.coquesOuvertes || []; },
    maj,
    nomTige,
    detruire() {
      detruit = true;
      travailTete?.arreter(); travailPieces?.arreter(); travailOuverture?.arreter();
      arreterContexte?.(); repos.detruire(); finesse.detruire();
      eauFond.liberer(); eauDort.geometry.dispose(); eauDort.material.dispose(); filEau.liberer();
      ro?.disconnect();
      TT?.detruire(renderer);
      libererScene(scene, renderer); // (d'abord : après, les matières n'ont plus leurs textures partagées, qui gardaient tout l'ancien écran en mémoire)
      for (const m of [roche, fondTrou, carotteM, cassure, couronneM, reperesBit, sortiesBit, poudreBit, prise, regle, aides, echelle]) m.liberer(); // [accroche A14]
      renderer?.dispose();
      renderer?.forceContextLoss?.();
      renderer = null; ctx.renderer = null;
      panneau.remove();
    },
  });
}
