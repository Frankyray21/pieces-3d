// Coupe du trou (foreuses au diamant) : le fond du trou vu en coupe, comme dans les animations de formation sur le
// carottier à câble : roc coupé en deux, tube extérieur et couronne diamantée qui tournent, tube intérieur immobile
// sur ses roulements, carotte qui monte dans le tube intérieur pendant le forage, eau qui descend entre les deux tubes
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
import { esc } from './outils.js';
import { lisereBouge, LISERE_TRAIT, LARGEUR_TRAIT, TRAIT_PX } from './lisere.js';
import { creerRelief } from './relief-coupe.js';
import { studioCatalogue, INTENSITE_STUDIO } from './studio.js';
import { matiereEau, bandeEau, sectionsMilieu, debitVu } from './eau-forage.js';
import { prechauffer } from './prechauffe.js';
// coupe du trou, en modules (un par chantier) : roc, fond du trou, carotte, cassure, tranches, couronne, prise
import { TUILE, alea, uvMetres, uvParoi, creerRoc } from './coupe-roc.js';
import { creerFond } from './coupe-fond.js';
import { creerCarotte } from './coupe-carotte.js';
import { creerEauFond, milieuCouronne, sectionsEcart, salir } from './coupe-eau.js'; // (circuit de l'eau au bas du carottier, en volume)
import { XB_CASSURE, creerCassure } from './coupe-cassure.js';
import { FORCE_HACHURES } from '../viewer/materials.js';
import { creerVerre } from './coupe-verre.js';
import { PX_CSS, VERRE, faceCoupee, matCatalogue, creerContours, GABARIT_BAS } from './coupe-tranches.js';
import { creerCouronne } from './coupe-couronne.js';
import { affinerBas, creerReperes, boutonsCadrage } from './couronne-detail.js';
import { finDePasse, creerPrise } from './coupe-prise.js';
import { PSI_EAU, debitDe, pressionDe } from './pression-eau.js';
import { creerTrou, dureeTrajet, longer, longerPieces, boutDirect } from './coupe-trajet.js';
import { creerRegle } from './coupe-regle.js';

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
// longueur réelle de la tête du catalogue (m, de son bouchon au bout de la lance : 0,53 m en BQ, 0,69 m en NQ, mesurées
// sur les pièces chargées), pour cadrer la coupe avant qu'elles ne soient chargées
const L_TETE_VUE = { BQ: 0.54, NQ: 0.7 };
const ROD_10 = 3.048 * ALLONGE; // tige de forage de 10 pi (unités)
// vue « Transparence » : ombre dans le creux des tubes, plus légère (le fond éclaire les pièces du dedans ; à l'œil)
const RELIEF_VERRE = 0.55;
// et la roche, un simple voile (François, 2026-12-21 : « surtout la roche qui n'a pas besoin d'être vue et comprise, donc
// facilement être transparent ») : opacité du roc coupé, et de la paroi du trou derrière les tiges (à l'œil)
const OPAC_ROC = 0.13, OPAC_PAROI = 0.2;
const L_TETE = 0.42; // tête du tube intérieur (roulements, verrous, lance) : longueur réelle (dessinée × ALLONGE)
// (court : nom en vue étroite, téléphone debout, où huit noms longs ne tiennent pas autour du carottier assemblé)
const PIECES = [
  { id: 'overshot', nom: 'Overshot, au bout du câble (wireline)', court: 'Overshot' },
  { id: 'tete', nom: 'Tête du tube intérieur (head assembly)', court: 'Tête (head)' },
  { id: 'interieur', nom: 'Tube intérieur (inner tube)', court: 'Tube intérieur' },
  { id: 'exterieur', nom: 'Tube extérieur (outer tube)', court: 'Tube extérieur' },
  { id: 'raccords', nom: 'Raccords de verrouillage et d\'adaptation (locking, adapter couplings)', court: 'Raccords (couplings)' },
  { id: 'arrache', nom: 'Arrache-carotte (core lifter)', court: 'Arrache-carotte' },
  { id: 'couronne', nom: 'Couronne diamantée (diamond bit)', court: 'Couronne (bit)' },
  { id: 'carotte', nom: 'Carotte (core)', court: 'Carotte (core)' },
];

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
  { titre: 'Les trois ensembles du carottier', fordia: '0:06', vue: 'pieces', d: 18 },
  { titre: 'Forage : la carotte entre dans le tube intérieur', fordia: '0:23', vue: 'fond', bit: true, d: 13, fore: true, passe: [0.3, 0.55] },
  { titre: 'Les roulements : le tube intérieur ne tourne pas', fordia: '0:28', vue: 'tete', lecon: 0, d: 9 },
  { titre: 'Le chemin de l\'eau dans la tête', fordia: '0:35', vue: 'tete', lecon: 1, d: 11 },
  {
    titre: 'L\'écart du tube intérieur (inner tube gap)', fordia: '0:35 à 0:52', vue: 'tete', lecon: 2, d: 24, bas: 0.3,
    texte: 'Au bas du carottier : l\'eau (drilling fluid) descend entre le tube intérieur (inner tube) et le tube extérieur (outer tube), passe par l\'écart du tube intérieur (inner tube gap), entre le bas du boîtier d\'arrache-carotte (core lifter case) et l\'épaulement intérieur de la couronne (bit), longe la carotte (core) et sort à la face de la couronne. Roc tendre et friable : on règle un écart plus petit avec la broche (spindle), sinon l\'eau lave la carotte (vidéo Fordia 0:52).',
  },
  { titre: 'Les verrous tiennent le tube en place', fordia: '3:03', vue: 'tete', lecon: 3, d: 8 },
  { titre: 'L\'épaulement porte sur la bague d\'appui', fordia: '2:51', vue: 'tete', lecon: 4, d: 7 },
  { titre: 'Tube plein : la soupape ferme, la pression monte', fordia: '1:03', vue: 'tete', d: 9, fore: true, passe: [0.955, 1] },
  { titre: 'Fin de passe : on lève les tiges', fordia: '1:31', vue: 'tete', d: 9, k: [0, 0.066] },
  {
    titre: 'L\'arrache-carotte casse la carotte', fordia: '1:16 et 1:23', vue: 'pres', d: 11, k: [0.005, 0.1],
    // texte selon la taille de la carotte (B : STM-1500, N : DR1500-U) : le chiffre de la vidéo Fordia ne vaut que pour B
    texte: (taille) => `Les tiges et le tube extérieur (outer tube) montent jusqu'à ce que le tube intérieur s'appuie sur l'épaulement dans la couronne (bit) (1:31). L'arrache-carotte (core lifter, core spring), une bague fendue dans son boîtier (core lifter case), serre la carotte (core) et la casse au fond. Elle reste dans le tube intérieur. ${taille === 'B' ? 'Vidéo Fordia : il faut 2 à 3 tonnes pour casser une carotte B.' : `Vidéo Fordia : 2 à 3 tonnes pour casser une carotte B ; pas de chiffre pour une carotte ${taille}, plus grosse.`}`,
  },
  {
    titre: 'L\'overshot descend dans les tiges', fordia: '1:47', vue: 'suivi', objet: 'ov', d: 'T', k: [0.12, 0.22],
    texte: 'L\'overshot descend dans les tiges au bout du câble (wireline). Overshot de surface : il descend par son poids dans un trou descendant. Trou à plat ou montant : overshot souterrain, poussé par l\'eau de la pompe.',
  },
  { titre: 'L\'overshot accroche la lance', fordia: '2:09', vue: 'tete', d: 8, k: [0.22, 0.36] },
  { titre: 'Les verrous se replient : la tête est libérée', fordia: '2:09', vue: 'tete', d: 8, k: [0.36, 0.43] },
  {
    titre: 'Le tube plein remonte au bout du câble', fordia: '2:09', vue: 'suivi', objet: 'ti', d: 'T', k: [0.43, 0.66],
    texte: 'Le treuil du câble (wireline) remonte le tube intérieur plein (inner tube) et sa carotte (core) dans les tiges, jusqu\'à la foreuse.',
  },
  {
    titre: 'À la surface : vider le tube, en renvoyer un vide', fordia: '2:17 à 2:45', vue: 'collet', d: 19, k: [0.66, 0.68],
    texte: 'À la foreuse : le tube plein sort des tiges et on en retire la carotte (core), parfois au marteau de caoutchouc, qui peut abîmer une carotte tendre (2:17). Carottier triple (triple tube) : le tube fendu (split tube) s\'ouvre en deux moitiés (2:29). Un 2e tube intérieur, vide, repart dans les tiges pendant qu\'on vide le premier (2:45).',
  },
  {
    titre: 'Le tube vide est pompé jusqu\'au fond', fordia: '2:45', vue: 'suivi', objet: 'tv', d: 'T', k: [0.68, 0.8],
    texte: 'La pompe pousse le tube intérieur vide (pumping in) : l\'eau pousse sa tête comme un piston, jusqu\'au fond du trou.',
  },
  { titre: 'Le tube vide arrive à la bague d\'appui', fordia: '2:51', vue: 'tete', d: 11, k: [0.8, 0.86] },
  { titre: 'Posé : le coup de pression de l\'indicateur', fordia: '2:51 et 3:13', vue: 'tete', d: 9, k: [0.86, 0.9] },
  { titre: 'Les verrous s\'ouvrent : le tube est verrouillé', fordia: '2:51 et 3:03', vue: 'tete', d: 12, k: [0.9, 1] },
  { titre: 'Le forage reprend avec le tube vide', fordia: '0:23', vue: 'fond', d: 8, fore: true, passe: [0, 0.18] },
];
// Ralenti des moments clés : dans ces chapitres, le temps ralentit (×RALENTI) de u = a à u = b (u : avance du chapitre,
// de 0 à 1), avec la marque « Ralenti » à l'écran et la caméra un peu plus près. Le chapitre dure plus longtemps (la barre
// d'avancement en tient compte). Table à part, par titre (pour ne pas toucher aux lignes de CHAPITRES) ; intervalles
// choisis sur le cœur du mouvement dans l'animation (k ou passe entre parenthèses), valeurs non validées (à l'œil).
const RALENTI = 0.3; // vitesse pendant le ralenti (valeur non validée)
const ICONE_RALENTI = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><circle cx="8" cy="9" r="5.6" fill="none" stroke="currentColor" stroke-width="1.8"/><path d="M8 9V6.2M6.3 1.6h3.4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const RALENTIS = {
  'Tube plein : la soupape ferme, la pression monte': [0.3, 0.85], // passe 0,969 à 0,992 : les soupapes gonflent
  'L\'arrache-carotte casse la carotte': [0.55, 0.82], // k 0,057 à 0,083 : la carotte casse au fond
  'L\'overshot accroche la lance': [0.8, 1], // k 0,332 à 0,36 : les cliquets passent sur la lance et se referment
  'Les verrous se replient : la tête est libérée': [0, 0.45], // k 0,36 à 0,392 : la douille monte, les verrous se replient
  'Le tube vide arrive à la bague d\'appui': [0.7, 0.95], // k 0,842 à 0,857 : l'épaulement touche la bague d'appui (0,85), arrêt net
  'Posé : le coup de pression de l\'indicateur': [0.55, 1], // k 0,882 à 0,9 : la bille force la bague indicatrice
  'Les verrous s\'ouvrent : le tube est verrouillé': [0.02, 0.55], // k 0,902 à 0,955 : les verrous s'ouvrent, puis butent sous le raccord
};
for (const c of CHAPITRES) if (RALENTIS[c.titre]) c.ralenti = RALENTIS[c.titre];
// Chapitre de l'écart du tube intérieur (vidéo Fordia 0:35 à 0:52 ; demande de François, 2026-12-20 : on doit voir
// l'écart au fond, pas seulement la tête), en deux temps dans le même chapitre (u : son avance, champ bas : la coupure) :
// 1) vue « Tête » : la broche (spindle) et le contre-écrou (lock nut). On desserre l'écrou, on dévisse la broche de
//    quelques tours : elle descend avec le tube intérieur (l'écart au fond devient plus petit), on la revisse (il
//    redevient comme avant), on resserre l'écrou ;
// 2) le bas du carottier dans la coupe, l'eau en bleu avec ses flèches (comme les filets bleus de la vidéo) : d'abord
//    de loin (l'eau descend entre les tubes jusqu'à la couronne) ; puis de côté, à plat, sur le bas du carottier (on
//    reconnaît le tube extérieur, le tube intérieur, le boîtier d'arrache-carotte, la couronne, la carotte et le roc) ;
//    puis de tout près sur l'écart, entre le bas du boîtier d'arrache-carotte (core lifter case) et l'épaulement
//    intérieur de la couronne (bit), où l'eau passe ; enfin « roc tendre et friable » : l'écart se referme (0:52).
const REGLAGE_BROCHE = 0.004; // m : course de la broche montrée dans la tête (valeur non validée)
const PAS_BROCHE = 0.002; // m par tour : pas du filet de la broche (valeur non validée)
// distance de la caméra (soit la largeur vue) aux trois cadrages du bas du carottier : de loin, de côté sur tout le bas,
// de tout près sur l'écart (valeurs non validées, à l'œil ; BQ, × K_TROU en NQ)
const D_ECART = [0.34, 0.3, 0.075]; // (bas du carottier allongé ×7, vraies proportions : cadrages plus larges)
const ECART_FERME = 0.002; // m (vraie grandeur) : roc tendre, l'écart (3 mm, ECART_TUBE ; 21 mm à l'écran, bas allongé ×7) se referme à 1 mm (7 mm à l'écran) (valeur non validée)
/** Moment du chapitre de l'écart : tete (vue « Tête » ou bas du carottier), reglage (m : la broche dévissée descend),
 *  tours (rotation de la broche), ecrou (0 serré → 1 desserré), pres (0 : bas du carottier de loin → 1 : de côté, à
 *  plat), serre (0 → 1 : de tout près sur l'écart), ferme (m : l'écart qui se referme), w (avance dans le 2e temps,
 *  0 à 1). */
function ecartSequence(c, u) {
  const v = u / c.bas, w = Math.max(0, (u - c.bas) / (1 - c.bas));
  const reglage = REGLAGE_BROCHE * (entre(v, 0.28, 0.5) - entre(v, 0.6, 0.82));
  return {
    tete: u < c.bas, reglage, tours: reglage / PAS_BROCHE, ecrou: entre(v, 0.1, 0.24) - entre(v, 0.86, 0.98),
    pres: entre(w, 0.1, 0.26), serre: entre(w, 0.48, 0.62), ferme: ECART_FERME * entre(w, 0.68, 0.88), w,
  };
}
// Ligne de la séquence et texte court (demande de François, 2026-12-17 : « au lieu de marquer plusieurs phrases, met en
// évidence et concis les différentes étapes et situe dans une ligne qui montre la séquence complète ») : pour chaque
// chapitre, sa phase du cycle (les points de la ligne se regroupent par phase), un titre court (2 à 4 mots) et UNE ligne
// avec les mots clés en gras ; l'explication longue reste derrière « Détails ». Table à part, par titre (comme RALENTIS,
// sans toucher aux lignes de CHAPITRES) ; tirée des textes longs (coupe.js, tete-carottier.js), rien d'ajouté.
const COURTS = {
  'Les trois ensembles du carottier': ['Carottier', 'Pièces du carottier', 'L\'<b>overshot</b>, le <b>tube intérieur (inner tube)</b> et sa tête, le <b>tube extérieur (outer tube)</b> et la <b>couronne (bit)</b>.'],
  'Forage : la carotte entre dans le tube intérieur': ['Forage', 'Forage de la passe', 'La <b>couronne (bit)</b> coupe le roc ; la <b>carotte (core)</b> monte dans le <b>tube intérieur (inner tube)</b>.'],
  'Les roulements : le tube intérieur ne tourne pas': ['Forage', 'Les roulements', 'Grâce aux <b>roulements (thrust bearings)</b>, le <b>tube intérieur (inner tube)</b> ne tourne pas.'],
  'Le chemin de l\'eau dans la tête': ['Forage', 'Chemin de l\'eau', 'L\'<b>eau (drilling fluid)</b> traverse la tête, puis descend <b>entre les deux tubes</b> jusqu\'à la couronne.'],
  'L\'écart du tube intérieur (inner tube gap)': ['Forage', 'Écart du tube', 'La <b>broche (spindle)</b> règle l\'<b>écart du tube intérieur (inner tube gap)</b> ; l\'<b>eau</b> y passe vers la <b>couronne (bit)</b>. Roc tendre : <b>écart plus petit</b>.'],
  'Les verrous tiennent le tube en place': ['Forage', 'Verrous ouverts', 'Les <b>verrous (latches)</b> ouverts : le <b>tube intérieur (inner tube)</b> ne peut pas remonter.'],
  'L\'épaulement porte sur la bague d\'appui': ['Forage', 'Sur la bague d\'appui', 'L\'<b>épaulement (landing shoulder)</b> repose sur la <b>bague d\'appui (landing ring)</b> : il porte le tube.'],
  'Tube plein : la soupape ferme, la pression monte': ['Fin de passe', 'Tube plein', 'La <b>carotte (core)</b> pousse : les <b>soupapes (shut-off valves)</b> ferment, la <b>pression d\'eau monte</b>.'],
  'Fin de passe : on lève les tiges': ['Fin de passe', 'On lève les tiges', 'Rotation arrêtée, on <b>lève les tiges (rods)</b> ; le tube intérieur, retenu par la carotte, reste.'],
  'L\'arrache-carotte casse la carotte': ['Fin de passe', 'Carotte cassée', 'Le tube intérieur s\'appuie dans la <b>couronne (bit)</b> ; l\'<b>arrache-carotte (core lifter)</b> serre la <b>carotte (core)</b> et la casse.'],
  'L\'overshot descend dans les tiges': ['Remontée', 'L\'overshot descend', 'L\'<b>overshot</b> descend au bout du <b>câble (wireline)</b> : <b>de surface</b> (son poids) ou <b>souterrain</b> (pompé).'],
  'L\'overshot accroche la lance': ['Remontée', 'Overshot accroché', 'Les <b>cliquets (lifting dogs)</b>, rappelés par leur <b>ressort</b>, se referment sous la <b>lance (spearhead)</b>.'],
  'Les verrous se replient : la tête est libérée': ['Remontée', 'Verrous repliés', 'Le câble tire : les <b>verrous (latches)</b> se replient, la <b>tête (head assembly)</b> est libérée.'],
  'Le tube plein remonte au bout du câble': ['Remontée', 'Le tube plein remonte', 'Le <b>câble (wireline)</b> remonte le <b>tube intérieur (inner tube)</b> et ses <b>3 m de carotte (core)</b> jusqu\'à la foreuse.'],
  'À la surface : vider le tube, en renvoyer un vide': ['Surface', 'À la surface', 'On retire la <b>carotte (core)</b> du tube plein ; un <b>tube vide (inner tube)</b> repart dans les tiges.'],
  'Le tube vide est pompé jusqu\'au fond': ['Tube vide', 'Tube vide pompé', 'L\'eau de la <b>pompe (pump)</b> pousse le <b>tube vide</b> jusqu\'au fond (<b>pumping in</b>).'],
  'Le tube vide arrive à la bague d\'appui': ['Tube vide', 'Posé sur la bague', 'Le tube vide arrive et <b>s\'arrête net</b> : l\'<b>épaulement d\'appui (landing shoulder)</b> touche la <b>bague d\'appui (landing ring)</b>.'],
  'Posé : le coup de pression de l\'indicateur': ['Tube vide', 'Coup de pression', 'Tube posé : la <b>pression monte</b>, puis retombe quand la <b>bille (ball)</b> force et passe la <b>bague indicatrice (landing indicator bushing)</b>.'],
  'Les verrous s\'ouvrent : le tube est verrouillé': ['Tube vide', 'Tube verrouillé', 'Les <b>verrous (latches)</b> s\'ouvrent sous le <b>raccord de verrouillage (locking coupling)</b> : le tube ne peut plus remonter.'],
  'Le forage reprend avec le tube vide': ['Reprise', 'Le forage reprend', 'Nouvelle passe : la <b>carotte (core)</b> entre dans le <b>tube vide (inner tube)</b>.'],
};
// simulation en direct, moments hors des chapitres (la ligne montre alors où en est le cycle)
const COURTS_DIRECT = {
  descente: ['Descente dans le trou', 'Le long du <b>train de tiges (rod string)</b>, du <b>collet (collar)</b> jusqu\'à la <b>couronne (bit)</b>.'],
  remontee: ['Remontée au collet', 'Le long du <b>train de tiges (rod string)</b> jusqu\'au <b>collet (collar)</b> : la place de travail.'],
  eau: ['L\'eau circule', 'L\'<b>eau</b> descend entre les <b>deux tubes</b>, refroidit la <b>couronne (bit)</b> et remonte la <b>boue (sludge)</b>.'],
  arret: ['Rotation arrêtée', 'Le <b>carottier (core barrel)</b> reste au fond, la <b>carotte (core)</b> dans le <b>tube intérieur (inner tube)</b>.'],
};
// phase, titre court et ligne de chaque chapitre (titre absent de la table : son titre, phase du chapitre d'avant)
const ETAPES = CHAPITRES.map((c, i) => { const t = COURTS[c.titre]; return { phase: t?.[0], court: t?.[1] || c.titre, ligne: t?.[2] || '', i }; });
ETAPES.forEach((e, i) => { e.phase ||= ETAPES[i - 1]?.phase || ''; });
/** Phases de la ligne : chapitres qui se suivent avec la même phase. */
const PHASES = ETAPES.reduce((l, e) => { if (l.at(-1)?.nom === e.phase) l.at(-1).etapes.push(e); else l.push({ nom: e.phase, etapes: [e] }); return l; }, []);
// chapitres repères pour la simulation en direct (etapeDirecte)
const I_FORAGE = Math.max(0, CHAPITRES.findIndex((c) => c.fore && c.vue === 'fond'));
const I_PLEIN = CHAPITRES.findIndex((c) => c.passe && c.passe[0] > 0.9);
// chapitres où le cadran de pression est mis en avant : pompage du tube vide, coup de pression de la pose (la bille passe)
const I_POMPE = CHAPITRES.findIndex((c) => c.objet === 'tv');
const I_POSE = CHAPITRES.findIndex((c) => c.k && c.k[0] <= 0.885 && c.k[1] > 0.885);
const I_REPRISE = CHAPITRES.length - 1 - [...CHAPITRES].reverse().findIndex((c) => c.fore && c.passe?.[0] === 0);
const I_DERNIER_K = CHAPITRES.length - 1 - [...CHAPITRES].reverse().findIndex((c) => c.k);
const PASSE_PLEIN = 0.955, PASSE_REPRISE = 0.18; // comme les chapitres « Tube plein » (passe 0,955 → 1) et « reprend » (0 → 0,18)
/** Trapèze de vitesse (accélère, vitesse constante, ralentit ; a : part du temps pour accélérer) : u (0 → 1) → position. */
function trapeze(u, a = 0.2) {
  u = u <= 0 ? 0 : u >= 1 ? 1 : u;
  const v = 1 / (1 - a); // vitesse de croisière
  if (u < a) return (v * u * u) / (2 * a);
  if (u > 1 - a) return 1 - (v * (1 - u) * (1 - u)) / (2 * a);
  return v * (u - a / 2);
}
/** Flèche des pièces qui bougent (pointe à droite ; tournée selon le mouvement vu à l'écran) et rotation. */
const FLECHE = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M1.5 8h10M7.5 3.5L12.5 8l-5 4.5" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const TOURNE = '<svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true"><path d="M13 8a5 5 0 1 1-1.6-3.7M13 2.5v3.5H9.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';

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
  g.userData.demi = true; // (moitié z < 0 : coupe.js poserMiroirs)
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
 * qualite : réglages de l'appareil (scene.js appareil()) : ombres et finesse du roc.
 */
export function creerCoupe(racine, { serie = 'BQ', nomTige = 'B', auCollet = null, qualite = null } = {}) {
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
      <strong>Coupe du trou</strong><span>Carottier ${esc(serie)} · vraies proportions (tube de 10 pi, 3,05 m)</span>
      <div class="sm-coupe-modes">
        <button type="button" class="sm-btn sm-coupe-btn" data-sequence aria-pressed="false" title="Tout le cycle du carottier, chapitre par chapitre, dans l'ordre de la vidéo Fordia : forage, tube plein, overshot, remontée, tube vide pompé jusqu'au fond, pose et verrouillage">Séquence</button>
        <button type="button" class="sm-btn sm-coupe-btn" data-descente aria-pressed="false" title="Descendre la caméra du collet jusqu'au fond du trou, à la profondeur forée">Descendre</button>
        <button type="button" class="sm-btn sm-coupe-btn" data-tete aria-pressed="false" title="Voir de près la tête du tube intérieur (backend) : verrous, soupape, ressort, roulements, overshot">Tête</button>
        <button type="button" class="sm-btn sm-coupe-btn" data-couronne aria-pressed="false" title="Voir de près la couronne (bit) : face de coupe, diamants, passages d'eau, intérieur">Couronne</button>
        <button type="button" class="sm-btn sm-coupe-btn" data-eclatee aria-pressed="false" title="Nommer les pièces du carottier assemblé">Pièces</button>
        <button type="button" class="sm-btn sm-coupe-btn" data-verre aria-pressed="true" title="Voir à travers les tubes et le roc, pièces dans leurs vraies matières ; sinon, coupe comme un dessin technique">Transparent</button>
        <button type="button" class="sm-btn sm-coupe-btn" data-carotte aria-pressed="true" title="Montrer la carotte (core), ou l'enlever pour voir l'intérieur de la couronne et du tube">Carotte</button>
      </div>
      <button type="button" class="sm-btn sm-icone sm-coupe-btn" data-agrandir aria-pressed="false" aria-label="Agrandir la coupe du trou" title="Agrandir la fenêtre">${ICONE.agrandir}</button>
      <button type="button" class="sm-btn sm-icone sm-coupe-btn" data-fermer aria-label="Fermer la coupe du trou"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg></button>
    </div>
    <div class="sm-coupe-vue"><canvas></canvas><div class="sm-coupe-prof" aria-hidden="true"></div><div class="sm-coupe-noms" aria-hidden="true"></div><div class="sm-coupe-noms sm-tete-noms" aria-hidden="true"></div><div class="sm-coupe-noms sm-coupe-bouge visibles" aria-hidden="true"></div><svg class="sm-coupe-cote" aria-hidden="true" style="display:none"><path/><text></text></svg>
      <p class="sm-coupe-geste" aria-hidden="true"></p>
      <p class="sm-coupe-ralenti" aria-hidden="true">${ICONE_RALENTI}Ralenti <small>×${String(RALENTI).replace('.', ',')}</small></p>
      <button type="button" class="sm-btn sm-coupe-btn sm-coupe-entiere" data-entiere aria-pressed="false" hidden title="Voir la tête entière, sans la couper : seuls les tiges et le tube extérieur autour restent ouverts">Tête entière</button>
      <div class="sm-coupe-entiere sm-coupe-cadrages" data-cadrages role="group" aria-label="Cadrage de la couronne (bit)" hidden>${boutonsCadrage()}</div>
      <button type="button" class="sm-btn sm-icone sm-coupe-btn sm-coupe-depart" data-depart hidden aria-label="Revenir à la vue de départ" title="Vue de départ">${ICONE.depart}</button>
    </div>
    <div class="sm-seq" hidden>
      <button type="button" class="sm-btn sm-icone sm-coupe-btn" data-seq="prec" aria-label="Chapitre précédent" title="Chapitre précédent">${ICONE.prec}</button>
      <button type="button" class="sm-btn sm-icone sm-coupe-btn" data-seq="lecture" aria-label="Pause" title="Pause">${ICONE.pause}</button>
      <button type="button" class="sm-btn sm-icone sm-coupe-btn" data-seq="suiv" aria-label="Chapitre suivant" title="Chapitre suivant">${ICONE.suiv}</button>
      <div class="sm-seq-info"><strong><b></b> <span></span></strong><small></small></div>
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
    panneau.classList.toggle('deplie', on);
    bSuite.setAttribute('aria-expanded', String(on));
    return on;
  }
  bSuite.addEventListener('click', () => deplier());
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
  function cadranTrace(i, u) {
    const c = cadrans.pression;
    c.el.classList.toggle('focus', i != null);
    if (i == null) return;
    const ch = CHAPITRES[i];
    if (trace.cle !== i) {
      trace.cle = i; trace.n = -1;
      trace.pts = Array.from({ length: 49 }, (_, j) => {
        const uj = j / 48, kj = ch.k ? ch.k[0] + (ch.k[1] - ch.k[0]) * uj : null;
        const pj = ch.passe ? ch.passe[0] + (ch.passe[1] - ch.passe[0]) * uj : 1;
        const eau = kj == null && (ch.fore || ch.lecon != null) ? 1 : 0;
        return `${(2 + 92 * uj).toFixed(1)} ${TRACE_Y(pressionDe(kj, pj, debitDe(kj, eau)).psi / PSI_CADRAN)}`;
      });
      trace.tout.setAttribute('d', `M${trace.pts.join('L')}`);
    }
    const n = Math.max(0, Math.min(48, Math.round(u * 48)));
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
  const nomsTete = panneau.querySelector('.sm-tete-noms');
  const bDescente = panneau.querySelector('[data-descente]');
  const bAgrandir = panneau.querySelector('[data-agrandir]');
  const bDepart = panneau.querySelector('[data-depart]');
  const bSequence = panneau.querySelector('[data-sequence]');
  const bEntiere = panneau.querySelector('[data-entiere]');
  const bVerre = panneau.querySelector('[data-verre]');
  const bCouronne = panneau.querySelector('[data-couronne]'), bCadrages = panneau.querySelector('[data-cadrages]'), bCarotte = panneau.querySelector('[data-carotte]');
  const barreSeq = panneau.querySelector('.sm-seq');
  const bLecture = barreSeq.querySelector('[data-seq="lecture"]');
  const seqNum = barreSeq.querySelector('.sm-seq-info b'), seqTitre = barreSeq.querySelector('.sm-seq-info span');
  const seqRef = barreSeq.querySelector('.sm-seq-info small'), seqAvance = barreSeq.querySelector('.sm-seq-barre i');
  const calqueBouge = panneau.querySelector('.sm-coupe-bouge');
  const cote = panneau.querySelector('.sm-coupe-cote'); // cote orange de l'écart du tube intérieur (deux traits et un mot)
  const calqueProf = panneau.querySelector('.sm-coupe-prof');
  // fondu enchaîné entre la coupe et la vue « Tête » : calque où l'on copie l'image d'avant, posé sur le rendu
  const voile = document.createElement('canvas');
  voile.className = 'sm-coupe-voile';
  voile.hidden = true;
  voile.setAttribute('aria-hidden', 'true');
  toileRendu.after(voile);
  const marqueRalenti = panneau.querySelector('.sm-coupe-ralenti');
  const aideGeste = panneau.querySelector('.sm-coupe-geste');
  const tactile = typeof matchMedia === 'function' && matchMedia('(pointer: coarse)').matches;
  aideGeste.textContent = tactile
    ? 'Un doigt : tourner · Deux doigts : zoom et déplacer'
    : 'Glisser : tourner · Molette : zoom · Clic droit : déplacer · Double-clic : vue de départ (vue Tête : ouvrir une pièce)';

  // ---------------------------------------------------------------- scène
  let renderer = null;
  // Finesse du rendu (pixels du rendu par pixel CSS), coupe du trou et vue « Tête » : celle de la qualité choisie
  // (scene.js appareil() : 1,25 en basse, 1,5 en moyenne, 1,75 en haute), pas plus que l'écran. À 2 (téléphone), les
  // traits des arêtes du catalogue (1 pixel du rendu) devenaient deux fois plus minces à l'écran et les hachures des coupes
  // deux fois plus serrées : sur le petit écran, elles se fondaient en gris clair et les pièces paraissaient pâles,
  // délavées. Ordinateur (écran à 1 pixel par pixel CSS) : rien ne change. Et 2,5 fois moins de pixels à calculer en basse.
  // Le trait orange, les traits de contour et les hachures se règlent en pixels CSS (PX_CSS, LARGEUR_TRAIT).
  const PR_COUPE = Math.min(typeof devicePixelRatio === 'number' ? devicePixelRatio : 1, qualite?.dpr || 2);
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
  const prise = creerPrise(ctx);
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
  const matFront = new THREE.MeshStandardMaterial({ color: 0x4a4440, roughness: 1, transparent: true });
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
    const fondGalerie = new THREE.Mesh(geoGal, matGalerie);
    fondGalerie.position.set(-LG / 2 - 0.01, 0, -1.6);
    front.add(f1, f2, fondGalerie);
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
  const COUPE_INT = 0xc9cbcd, COUPE_JAUNE = 0xb9bcbe, COUPE_SOMBRE = 0x8a8e92;
  const matCouronne = faceCoupee(new THREE.MeshStandardMaterial({ map: toile(128, 32, (x, l, h) => {
    x.fillStyle = '#2d2b2a'; x.fillRect(0, 0, l, h);
    const hasard = alea(3);
    for (let i = 0; i < 500; i++) { x.fillStyle = `rgba(230,230,240,${0.3 + hasard() * 0.6})`; x.fillRect(hasard() * l, hasard() * h, 1, 1); }
    x.fillStyle = '#121110'; for (let k = 0; k < 8; k++) x.fillRect(k * 16, 0, 4, h * 0.45); // passages d'eau
  }), metalness: 0.4, roughness: 0.6, side: THREE.DoubleSide, transparent: true }), 0x7a7470, -1);
  // bague d'appui : acier usiné, comme au catalogue (landingRing 'steel') ; elle était jaune (couleur de présentation)
  const matJaune = faceCoupee(new THREE.MeshStandardMaterial({ color: 0xaeb2b6, metalness: 0.7, roughness: 0.36, side: THREE.DoubleSide, transparent: true }), COUPE_JAUNE, 1);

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
  let cableOv = null, ovCat = null;
  const plansOv = []; // plans qui rognent l'overshot du catalogue à l'alésage ({ local : repère de l'overshot, monde })
  let ovHaut = 0.42 * ALLONGE, ovBouche = 0.02 * ALLONGE; // étendue de l'overshot (m) vers le collet et vers la couronne depuis le bout de la lance tenue
  {
    const m = new THREE.MeshStandardMaterial({ color: 0xc69a3a, metalness: 0.65, roughness: 0.4, transparent: true });
    const corps = new THREE.Mesh(new THREE.CylinderGeometry(R.intD * 0.62, R.intD * 0.62, 0.36, 20).rotateZ(-Math.PI / 2), m);
    corps.position.x = -0.24;
    const pince = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.02, 0.025), m);
    const p1 = pince.clone(); p1.position.set(-0.03, R.intD * 0.34, 0);
    const p2 = pince.clone(); p2.position.set(-0.03, -R.intD * 0.34, 0);
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 6, 6).rotateZ(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x2b2b2b, roughness: 0.6, transparent: true }));
    for (const o of [corps, p1, p2]) { o.scale.x = ALLONGE; o.position.x *= ALLONGE; } // allongé comme l'overshot du catalogue
    cable.position.x = -0.42 * ALLONGE - 3;
    overshot.add(corps, p1, p2, cable);
    overshot.userData.piece = 'overshot';
    ovSimple.push(corps, p1, p2);
    cableOv = cable;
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
  let couronneOn = false, bitOuverte = false, bitFace = false, sansCarotte = false, bitPleine = 0, bitVue = 0, kBit = 0, kFace = 0;
  const verre = creerVerre();
  let transparence = true;
  /** Pièce du catalogue qui entoure les autres (sinon : pièce du dedans, entière en vue « Transparence »). */
  const entoure = (role, part, coque) => coque || role === 'couronne' || role === 'alesoir' || role === 'haut' || (role === 'fixe' && !(part > 0));
  // contour net de la section des pièces du bas du carottier (coupe-tranches.js : creerContours)
  // circuit de l'eau en volume : descente entre les tubes, sortie par les 8 passages de la couronne, remontée, débris
  const eauFond = creerEauFond({ R, ALLONGE, L_TUBE, basse: ctx.basse });
  carottier.add(eauFond.objet, eauFond.temoin);
  const contours = creerContours();
  scene.add(...contours.objets); // (repère du monde)
  /** Couleur du verre d'une pièce : la sienne, éclaircie (un acier noir donnerait un verre fumé qui cache le dedans). */
  const teinteVerre = (c) => c.clone().lerp(new THREE.Color(0xdfe7ee), 0.55);
  for (const o of [ext, tiges, train, alesoir, couronne, bague, ...joints]) verre.ajouter(o, { miroir: true, rang: 2 });
  for (const T of [TI, TV]) for (const o of [T.tube, T.arrache]) verre.ajouter(o, { miroir: true, rang: 1 });
  let chargementPieces = null, piecesPretes = false, detruit = false, basCat = null;
  function chargerPieces() {
    if (!chargementPieces) {
      chargementPieces = import('./tete-carottier.js').then(async (mod) => {
        if (detruit) return;
        const C = mod.piecesCoupe({ serie, qualite: qualite?.niveau === 'basse' ? 0.55 : 0.9 });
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
              couronneM.detail(mc, role, o.material, part); // [accroche A5] (avant le relief et le trait orange)
              if (creux && mc.isMeshStandardMaterial) relief.preparer(mc, creux);
              const m = lisereBouge(mc, 0, { trait: true }); // trait orange quand elle bouge
              // reflets du studio du catalogue (dôme sombre) : l'oxyde noir reste noir, comme dans le catalogue
              if (renderer) { m.envMap = studioCatalogue(renderer); m.envMapIntensity = INTENSITE_STUDIO; }
              faites.set(cle, m); mats.push(m);
            }
            o.material = faites.get(cle);
            o.castShadow = o.receiveShadow = ombres;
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
        cableOv.position.x = -ovHaut - 3; // câble accroché au haut de l'overshot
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
        if (basEch) for (const g of [basEch.couronne, basEch.alesoir, ...basEch.fixes]) g.traverse((o) => { if (o.isMesh && !o.userData.contour) contours.ajouter(o); });
        // moitiés avant en verre, teintées de la vraie couleur de la pièce (après monterHaut et monterBas : ce ne sont pas des
        // matières des pièces), avant la compilation d'essai
        const vitrer = (g, rang, face, plan = planCoupe, devant = planVerre, vu = null) => { const l = []; g.traverse((o) => { if (o.isMesh && !o.userData.verre && o.material.clippingPlanes?.includes(plan)) l.push(o); }); for (const o of l) verre.ajouter(o, { vu, plan: [devant, ...o.material.clippingPlanes.slice(1)], teinte: face ? o.material.color : teinteVerre(o.material.color), face, rang }); };
        for (const g of [...tetes, echOv]) vitrer(g, 1);
        if (hautEch) vitrer(hautEch, 2);
        if (basEch) { 
          const ouverte = () => bitPleine < 0.999;
          vitrer(basEch.couronne, 2, 0.17, planBit, planVerreBit, ouverte); vitrer(basEch.alesoir, 2, undefined, planBit, planVerreBit, ouverte);
          for (const g of basEch.fixes) { vitrer(g, 1, undefined, planBoitier); vitrer(g, 0, undefined, planPrise, planVerre, () => sansCarotte); }
        }
        fermeEau = 0;
        construireEau(C.tetes[0].chemin, B?.monte ?? null, B?.ecart); // l'eau suit le chemin de la vraie tête (et du vrai bas)
        cheminEau = C.tetes[0].chemin; monteEau = B?.monte ?? null; ecartEau = B?.ecart ?? 0.003;
        courseArrache = B?.prise?.course ?? 0;
        if (B) xEcart = -(0.012 + B.monte) * ALLONGE; // bas du boîtier d'arrache-carotte (comme construireEau, allongé)
        // programmes des pièces du catalogue (et de leurs plans de coupe) compilés avant de les montrer, toutes à la fois,
        // cachées comprises : pas d'à-coup à l'image suivante ni quand une pièce apparaît dans la séquence (prechauffe.js)
        if (renderer) prechauffer(renderer, scene, camera);
        poserMiroirs(tout); // (pièces ajoutées)
        piecesPretes = true;
      }).catch((err) => console.error(err));
    }
    return chargementPieces;
  }

  // pièces du catalogue qui tournent avec les tiges (couronne, alésoir, raccords) ; haut du tube extérieur simple (bas de
  // sa boîte, où se loge la bague d'appui, quand les raccords du catalogue sont là)
  const tourneCat = [];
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
    tourneCat.push(H.groupe);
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
    tourneCat.push(B.couronne.groupe, B.alesoir.groupe);
    const E = B.exterieur, I = B.interieur, A = ALLONGE; // (cotes depuis la face de la couronne, allongées)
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
  let TT = null, chargementTete = null, etTete = [];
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
  // tête (eauPiston). Rien au-dessus du collet. Pompe arrêtée : l'eau ralentit, s'arrête et s'efface.
  const Z_EAU = 0.012; // m : devant le plan de coupe (devant les tranches des tubes)
  // vitesse entre les tubes, débit plein : 1,1 m/s à l'écran (valeur non validée, réglée à l'œil ; ailleurs, d'après la
  // place, adoucie : voir bandeEau)
  const V_EAU = 1.1, A_EAU = (R.extI + R.intD) * (R.extI - R.intD);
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
  const eauBleue = new THREE.Mesh(eau.geometry, matiereEau({ periode: 0.3, nappe: 0.62, fleches: true }));
  const eauPistonBleue = new THREE.Mesh(eauPiston.geometry, matiereEau({ periode: 0.3, nappe: 0.5, fleches: true }));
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
  // chemin de l'eau du catalogue (gardé pour le refaire quand l'écart du tube intérieur se referme) ; xEcart : bas du
  // boîtier d'arrache-carotte, au-dessus de l'épaulement intérieur de la couronne (repère du trou)
  // (monteEau, ecartEau : m, en vraie grandeur ; xEcart : allongé, ALLONGE)
  let cheminEau = null, monteEau = null, ecartEau = 0.003, fermeEau = 0, xEcart = -0.03 * ALLONGE;
  let courseArrache = 0; // m (vraie grandeur) : course de l'arrache-carotte dans son boîtier (0 avant les pièces du catalogue)
  /** Distance de la caméra au cadrage i du bas du carottier (D_ECART). Vue étroite (téléphone debout) : la caméra de la
   *  séquence recule pour garder la même longueur de trou à l'écran ; au cadrage de côté, elle recule moins (sinon le
   *  bas du carottier devient trop petit pour qu'on reconnaisse les pièces). */
  const dEcart = (i) => (D_ECART[i] * K_TROU) / (i === 1 ? Math.sqrt(Math.max(1, Math.pow(Math.tan(0.52) / tanH, 0.8))) : 1);
  let etageEcart = -1, chevEcart = 0; // eau bleue du chapitre de l'écart : cadrage en cours (−1 : aucun), flèches montrées (0 à 1)
  let sautEau = true; // saut (chapitre, étape) : l'eau prend d'un coup son débit
  /** Chemin de l'eau (repère du carottier) ; chemin : celui de la tête posée (piecesCoupe : x au-dessus du bas du bouchon,
   *  rayons réels, × AGRANDI ici), sinon celui des formes simples de la tête. monte, ecart : remontée du boîtier
   *  d'arrache-carotte et écart du tube intérieur sous lui (m en vraie grandeur, bas du carottier du catalogue,
   *  piecesCoupe ; × ALLONGE ici). */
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
    const W_TETE = 0.02;
    ch.forEach(([x, r0, r1, dans], i) => {
      let a = i ? r0 * AGRANDI : 0, b = i ? r1 * AGRANDI : R_TIGE;
      if (dans > 0 && b - a < W_TETE) { const m = Math.max((a + b) / 2, W_TETE / 2); a = m - W_TETE / 2; b = m + W_TETE / 2; }
      S.push({ a: [x0 - x, a], b: [x0 - x, b], dans });
    });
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
  noms.innerHTML = PIECES.map((p) => `<span data-p="${p.id}" style="--c:#${NOMMEE.toString(16).padStart(6, '0')}"><b class="long">${esc(p.nom)}</b><b class="court">${esc(p.court)}</b></span>`).join('');
  const etiquettes = Object.fromEntries([...noms.children].map((s) => [s.dataset.p, s]));
  /** Charge la vue de la tête (une fois) : pièces du catalogue, noms, cadrage. */
  function chargerTete() {
    if (!chargementTete) {
      chargementTete = import('./tete-carottier.js').then(async (mod) => {
        if (detruit) return null;
        TT = mod.creerTete({ serie, basse: qualite?.niveau === 'basse' });
        groupeTete.add(TT.groupe);
        TT.scene.add(groupeTete);
        // nom, puis (pièce qui bouge) une flèche et un mot : « monte », « s'ouvrent »…
        nomsTete.innerHTML = TT.etiquettes.map((t) => `<span data-p="${t.id}"${t.bas ? ' class="bas"' : ''} style="--c:#${t.couleur.toString(16).padStart(6, '0')}"><b>${esc(t.nom)}</b><i class="fl">${FLECHE}</i><em></em></span>`).join('');
        etTete = TT.etiquettes.map((t, i) => {
          const el = nomsTete.children[i];
          return { ...t, el, elNom: el.querySelector('b'), elFl: el.querySelector('i'), elVerbe: el.querySelector('em'), nomVu: t.nom, verbeVu: '', angle: NaN };
        });
        TT.entiere(entiere);
        if (renderer) {
          TT.environnement(renderer);
          // tous ses programmes, pièces cachées comprises (prechauffe.js), et toutes les variantes de matières de ses pièces
          // (coque entière ou ouverte, soulignée d'un trait orange ou non : tete-carottier.js preparer)
          TT.preparer(() => prechauffer(renderer, TT.scene, camera));
        }
        taille();
        return TT;
      });
    }
    return chargementTete;
  }
  const _v = new THREE.Vector3(), _c = new THREE.Vector3(), cam0 = new THREE.Vector3(), vise0 = new THREE.Vector3();
  // Règle de lecture (coupe-regle.js) : tout le tube de 3 m à l'échelle, sa carotte et le cadre de la caméra ; glisser le
  // cadre déplace la vue le long du trou (déplacement ajouté au cadrage de base, comme un clic droit)
  let regleX = 0, regleSens = 1; // place du tube montré par la règle (unités) ; côté de la couronne à l'écran
  const regle = creerRegle(vue, { R, L_TUBE, ech: ALLONGE, aller(x) {
    if (teteOn) return;
    voulu.decal.copy(AXE_TROU).multiplyScalar(x + regleX - tout.worldToLocal(_x.copy(pivot).sub(montre.decal)).x);
    panneau.classList.add('explore');
  } });
  function majRegle(vueT, carotte, xIci, nTiges, cachee = false) {
    const T = TV.g.visible ? TV : TI.g.visible ? TI : null, d = _x.setFromMatrixColumn(camera.matrixWorld, 0).dot(AXE_TROU);
    if (Math.abs(d) > 0.15) regleSens = Math.sign(d);
    regleX = T && !vueT ? T.g.position.x : 0;
    const xc = vueT ? X_LANCE + (centreTete - TT.cadre.x0 - 0.02) * ALLONGE : tout.worldToLocal(_x.copy(pivot)).x - regleX;
    const demi = vueT ? (largeurTete / 2) * ALLONGE * (tanR / tanH) : (_sph.radius * tanR) / camera.zoom;
    const loin = xc + demi < X_LANCE - 0.35 ? trou.sous(X_LANCE + regleX) - trou.sous(xc + regleX) : 0; // (m)
    regle.maj(T && !cachee && { l: lVue(), g: echTexte, sens: regleSens, xLance: X_LANCE, xc, demi, carotte, sans: sansCarotte, vide: T === TV, loin: loin > 1 ? `la caméra est ${fmt(loin, 0)} m plus haut` : '' });
    regle.acceler(xIci != null && trou.abrege(xIci) ? `${fmt(Math.max(0, trou.sous(xIci)), 0)} m · tige ${Math.min(nTiges, trou.tige(xIci))}/${nTiges}` : null);
    // petite fenêtre, vue de près : le carottier passerait sous la règle, elle s'efface (tolérance : un tiers de sa hauteur)
    const b = regle.el.hidden ? null : rectDans(regle.el);
    if (!b) return;
    const o = vueT ? groupeTete : tout, xm = vueT ? centreTete : xc + regleX, dm = vueT ? largeurTete / 2 : demi, l = lVue(), h = hVue();
    o.localToWorld(_q.set(xm - dm, 0, 0)).project(camera); o.localToWorld(_p.set(xm + dm, 0, 0)).project(camera);
    const p = (((regleSens > 0 ? b.x1 : b.x0) / l) * 2 - 1 - _q.x) / (_p.x - _q.x || 1); // (axe du trou au bord de la règle)
    regle.effacer(((1 - _q.y - p * (_p.y - _q.y)) / 2) * h + (R.extD * l) / 2 / demi > b.y0 + (b.y1 - b.y0) / 3);
  }

  // ---------------------------------------------------------------- état
  let ouvert = false, eclatee = false, kEclat = 0, tEclat = 0, angle = 0;
  const Z_BASE = 2.5, T_PIECES = 17; // objectif de la vue de base (long : presque à plat) ; durée du passage de la vue « Pièces » (s) (valeurs non validées, à l'œil)
  const cadreP = { x: 0, demi: 15, passe: 0 }; // vue « Pièces » : ce que la caméra voit le long du carottier (unités)
  let descente = null; // { t, T } : caméra qui descend du collet au fond du trou
  let tReel = 0; // horloge de la descente (temps réel : elle marche aussi en pause)
  let passeRetrait = 1; // longueur de carotte remontée (passe au début du retrait)
  let teteOn = false, allumesTete = new Set(); // vue « Tête » ; pièces dont on parle (surbrillance, noms)
  let bougeTete = new Map(); // vue « Tête » : pièces qui bougent (orange, flèche et mot)
  let infoTete = null; // vue « Tête » : mots ajoutés aux noms (ce qui tourne, ce qui ne tourne pas)
  const INFO_ROULEMENTS = {
    exterieur: { nom: 'Tiges, tube extérieur et haut de la tête', verbe: 'tournent', rot: true },
    boitier: { verbe: 'ne tourne pas' },
    bouchon: { nom: 'Bouchon et tube intérieur (inner tube)', verbe: 'ne tournent pas' },
  };
  let centreTete = NaN, planTete = null, cibleTete = NaN; // vue « Tête » : centre visé (le long de la tête, m), plan et cible précédents
  let entiere = false; // bouton « Tête entière » : tête du tube intérieur sans coupe (seuls les tiges et le tube extérieur sont ouverts)
  let seq = null; // séquence : { i (chapitre), t (s dans le chapitre, temps réel), pause, fini, tr (fondu de caméra) }
  let psiEau = 0, debitEau = 0; // pression d'eau du cadran (psi) et débit, relus par la console de la STM pendant la Séquence (ecran.js)
  let profVue = 150; // profondeur du trou vue à la dernière image (durée des trajets de la séquence)
  const camPrec = { c: new THREE.Vector3(), v: new THREE.Vector3(), tete: false, ok: false }; // cadrage de l'image précédente

  // Noms et repères posés sur la vue : grossis avec elle (François, 2026-12-21 : « texte trop petit », fenêtre de 2480 px),
  // jusqu'à deux fois ; leurs calques sont mis à l'échelle en CSS (--ech) et tout le calcul de leur place se fait dans le
  // repère du calque (lVue, hVue : taille de la vue divisée par l'échelle). Valeurs non validées, à l'œil.
  let echTexte = 1;
  const lVue = () => vue.clientWidth / echTexte, hVue = () => vue.clientHeight / echTexte;
  /** Boîte d'un bouton ou d'une marque de la vue, dans le repère des calques (aucun nom dessus). */
  const rectDans = (el) => ({ x0: el.offsetLeft / echTexte - 4, x1: (el.offsetLeft + el.offsetWidth) / echTexte + 4, y0: el.offsetTop / echTexte - 4, y1: (el.offsetTop + el.offsetHeight) / echTexte + 4 });
  function taille() {
    const l = vue.clientWidth, h = vue.clientHeight;
    if (!renderer || !l || !h) return;
    echTexte = Math.round(Math.max(1, Math.min(2, l / 1050, h / 330)) * 50) / 50;
    panneau.style.setProperty('--ech', echTexte);
    panneau.style.setProperty('--geste', `${aideGeste.offsetHeight}px`); // la règle se pose au-dessus de l'aide des gestes (deux lignes sur un téléphone)
    renderer.setSize(l, h, false);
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
   *  2,2 à 6,6 unités selon la forme de la fenêtre (valeurs non validées, à l'œil : le trou fait 1/7 à 1/5 de la hauteur). */
  const base = { x: NaN, hv: 2.6, bout: 0 };
  function cadrerBase(bout, dtR) {
    base.bout = bout;
    const a = camera.aspect, demi = (Math.max(2.2, Math.min(6.4, 4 + 1.6 * a) / a) * a) / 2;
    base.hv = (2 * demi) / a;
    const cible = bout ? X_LANCE + 0.55 * demi - 0.6 : -0.76 * demi;
    base.x = Number.isNaN(base.x) || Math.abs(cible - base.x) > 60 ? cible : base.x + (cible - base.x) * (1 - Math.exp(-dtR * 1.6));
    const d = base.hv / 2 / Math.tan((camera.fov * Math.PI) / 360), yAxe = base.x * Math.tan(tout.rotation.z);
    vise0.set(base.x, yAxe, 0);
    cam0.set(base.x + 0.05 * d, yAxe + 0.2 * d, d);
  }
  /** Caméra de la vue « Tête » pour une largeur visible (m) : assez loin aussi pour laisser la place des noms. */
  function cadrerTete(largeur) {
    const { x0, x1, demi } = TT.cadre;
    groupeTete.updateMatrixWorld(true);
    groupeTete.localToWorld(viseTete.set((x0 + x1) / 2, 0, 0));
    const dT = Math.max((largeur / 2) / tanH, (demi * 1.75) / tanV) * 1.04;
    camTete.set(viseTete.x, viseTete.y + dT * 0.06, dT);
  }
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(taille) : null;

  // ---------------------------------------------------------------- exploration 3D (souris, doigts)
  // Glisser : tourner autour du point visé ; molette ou pincer : zoom vers le pointeur ; clic droit, Maj + glisser ou
  // deux doigts : déplacer ; double-clic ou bouton : vue de départ. Ces réglages s'ajoutent au cadrage de base (fond du
  // trou, pièces écartées, descente), qui continue de bouger dessous. Amortis pour que le geste reste doux.
  const voulu = { lacet: 0, tangage: 0, zoom: 1, decal: new THREE.Vector3() };
  const montre = { lacet: 0, tangage: 0, zoom: 1, decal: new THREE.Vector3() };
  // zoom : de très près (0,06) jusqu'à reculer assez pour voir tout le carottier (demande de François : « pas capable
  // reculer plus ») ; vue « Tête » : cadrage de base serré (quelques centimètres), on peut donc reculer davantage
  // recul : jusqu'à ×5 (avant ×1,8 : « jai pas capable reculer plus ») ; à ×8, la tête n'était plus qu'un trait
  const ZOOM_MIN = 0.06, ZOOM_MAX = 5;
  const borne = (v, a, b) => Math.max(a, Math.min(b, v));
  const pivot = new THREE.Vector3(); // point visé montré (centre de rotation et de zoom)
  const _sph = new THREE.Spherical(), _o = new THREE.Vector3(), _ndc = new THREE.Vector2(), _x = new THREE.Vector3(), _y = new THREE.Vector3();
  const rayon = new THREE.Raycaster(), planVise = new THREE.Plane();
  const tangageLibre = [-1.4, 1.4]; // selon le cadrage de base de l'image (poserCamera)
  const explore = () => Math.abs(voulu.lacet) > 0.005 || Math.abs(voulu.tangage) > 0.005 || Math.abs(voulu.zoom - 1) > 0.005 || voulu.decal.lengthSq() > 1e-6;
  /** Pose la caméra : cadrage de base (pos, vise) puis rotation, zoom et déplacement voulus par l'utilisateur. */
  function poserCamera(pos, vise, dtR) {
    const a = 1 - Math.exp(-dtR * 14);
    montre.lacet += (voulu.lacet - montre.lacet) * a;
    montre.tangage += (voulu.tangage - montre.tangage) * a;
    montre.zoom = Math.exp(Math.log(montre.zoom) + (Math.log(voulu.zoom) - Math.log(montre.zoom)) * a);
    montre.decal.lerp(voulu.decal, a);
    _sph.setFromVector3(_o.copy(pos).sub(vise));
    _sph.theta += montre.lacet;
    tangageLibre[0] = _sph.phi - (Math.PI - 0.05); tangageLibre[1] = _sph.phi - 0.05;
    _sph.phi = borne(_sph.phi - montre.tangage, 0.05, Math.PI - 0.05);
    _sph.radius *= montre.zoom;
    pivot.copy(vise).add(montre.decal);
    camera.position.copy(pivot).add(_o.setFromSpherical(_sph));
    camera.lookAt(pivot);
    const proche = borne(_sph.radius * 0.02, 0.005, 2); // de très près : plan de coupe avant rapproché (de loin, il s'éloigne : profondeur précise)
    const loin = Math.max(40, _sph.radius * 4); // de loin : tout reste dans le champ
    if (Math.abs(proche - camera.near) > 1e-4 || loin !== camera.far) { camera.near = proche; camera.far = loin; camera.updateProjectionMatrix(); }
    // passée de l'autre côté du trou : la moitié ouverte change de côté, on voit toujours l'intérieur (petite marge : la
    // coupe ne bascule pas deux fois quand on regarde droit dans l'axe)
    const zc = camera.position.z / _sph.radius;
    if (zc * coteOuvert < -0.02) tournerCoupe(-coteOuvert);
    camera.updateMatrixWorld(); // repères projetés avec la pose de cette image (lookAt garde l'ancienne inverse)
    const v = explore();
    if (bDepart.hidden === v) bDepart.hidden = !v;
  }
  /** Ombres : la carte d'ombre du soleil couvre ce que la caméra regarde (largeur vue, par paliers de taille). Hors vue
   *  éclatée, elle est couchée le long du trou, centrée sur son axe à la hauteur du point visé, et n'en couvre que la
   *  largeur (tout ce qui fait ou reçoit une ombre est dans le trou) : de loin, ses texels restent fins en travers du trou.
   *  Profondeur (near, far) au plus juste : le biais des ombres reste petit devant l'écart entre deux tubes. Calée sur
   *  ses texels le long du trou (sinon le bord des ombres frémit quand la caméra glisse). eclat : vue éclatée (0 à 1). */
  const _oR = new THREE.Vector3(), _oU = new THREE.Vector3(), _oC = new THREE.Vector3();
  function suivreOmbre(eclat = 0) {
    const vu = (_sph.radius * Math.tan((camera.fov * Math.PI) / 360) * Math.max(1, camera.aspect) * 1.15) / camera.zoom;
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
    if (long) _oR.copy(AXE_TROU).addScaledVector(DIR_SOLEIL, -AXE_TROU.dot(DIR_SOLEIL)).normalize();
    else _oR.set(0, 1, 0).cross(DIR_SOLEIL).normalize();
    _oU.copy(DIR_SOLEIL).cross(_oR);
    sc.up.copy(_oU);
    // centre : sur l'axe du trou, en face du point visé (vue éclatée : le point visé)
    if (long) { tout.worldToLocal(_oC.copy(pivot)); _oC.set(_oC.x, 0, 0); tout.localToWorld(_oC); } else _oC.copy(pivot);
    const tx = (2 * demi) / soleil.shadow.mapSize.x, ty = (2 * travers) / soleil.shadow.mapSize.y;
    const a = _oC.dot(_oR), b = _oC.dot(_oU);
    soleil.target.position.copy(_oC).addScaledVector(_oR, Math.round(a / tx) * tx - a).addScaledVector(_oU, Math.round(b / ty) * ty - b);
    soleil.position.copy(soleil.target.position).addScaledVector(DIR_SOLEIL, prof + 0.05);
    // décalage le long de la normale : un texel et demi en travers (les faces du trou regardent son axe), au moins un demi le long
    soleil.shadow.normalBias = borne(Math.max(1.5 * ty, 0.5 * tx), 0.0015, 0.012);
  }
  /** Revenir au cadrage de base (en douceur). */
  function vueDepart() {
    montre.lacet = Math.atan2(Math.sin(montre.lacet), Math.cos(montre.lacet)); // (par le plus court après plusieurs tours)
    voulu.lacet = 0; voulu.tangage = 0; voulu.zoom = 1; voulu.decal.set(0, 0, 0); }
  /** Côté ouvert de la coupe (1 : z > 0, comme au départ ; −1 : de l'autre côté du trou). Tout est rond autour de l'axe :
   *  les demi-formes (tubes simples, roc, eau : userData.demi) sont mises en miroir, les pièces du catalogue (userData.entier)
   *  ne bougent pas, seul leur plan de coupe se retourne ; les lumières suivent. */
  let coteOuvert = 1;
  function poserMiroirs(o, parent = 1) {
    const s = o.userData.demi || o.geometry?.userData.demi ? coteOuvert : o.userData.entier ? 1 : parent;
    if (o.userData.verre) return; // (moitié avant : elle suit sa pièce)
    const local = s * parent;
    if (local !== (o.userData.signe || 1)) { o.userData.signe = local; o.scale.z *= -1; o.updateMatrix(); }
    for (const c of o.children) poserMiroirs(c, s);
  }
  function tournerCoupe(c) {
    coteOuvert = c;
    poserMiroirs(tout);
    for (const p of [planCoupe, planBit, planPrise, planDedans]) p.normal.z = -c;
    planVerre.normal.z = planVerreBit.normal.z = c;
    for (const o of [DIR_SOLEIL, contre.position, lampeFace.position, soleil.position]) o.z = Math.abs(o.z) * (o === contre.position ? -c : c);
    relief.poser(tout, DIR_SOLEIL);
    TT?.cote(c);
  }
  /** Zoom de facteur s (< 1 : plus près) vers le point sous le pointeur (cx, cy en px de la fenêtre). */
  function zoomVers(cx, cy, s) {
    const avant = voulu.zoom;
    voulu.zoom = borne(avant * s, ZOOM_MIN, ZOOM_MAX);
    const k = voulu.zoom / avant;
    if (Math.abs(k - 1) < 1e-6) return;
    const b = vue.getBoundingClientRect();
    _ndc.set(((cx - b.left) / b.width) * 2 - 1, -((cy - b.top) / b.height) * 2 + 1);
    rayon.setFromCamera(_ndc, camera);
    planVise.setFromNormalAndCoplanarPoint(camera.getWorldDirection(_o), pivot);
    if (rayon.ray.intersectPlane(planVise, _x)) voulu.decal.addScaledVector(_x.sub(pivot), 1 - k);
  }
  /** Déplacer la vue de (dx, dy) px : la scène suit le pointeur. */
  function deplacer(dx, dy) {
    const parPx = (2 * camera.position.distanceTo(pivot) * Math.tan((camera.fov * Math.PI) / 360)) / camera.zoom / Math.max(1, vue.clientHeight);
    _x.setFromMatrixColumn(camera.matrixWorld, 0);
    _y.setFromMatrixColumn(camera.matrixWorld, 1);
    voulu.decal.addScaledVector(_x, -dx * parPx).addScaledVector(_y, dy * parPx);
  }
  function tourner(dx, dy) {
    const k = (1.2 * Math.PI) / Math.max(300, vue.clientWidth); // toute la largeur : un peu plus d'un demi-tour
    // libre : tour complet, et jusqu'à la verticale au-dessus et au-dessous (« je veux aussi vue libre 360 », 2026-12-21)
    voulu.lacet -= dx * k;
    voulu.tangage = borne(voulu.tangage + dy * k, tangageLibre[0], tangageLibre[1]);
  }
  const doigts = new Map(); // pointeurs posés : id → { x, y }
  let geste = null; // 'tourner' | 'deplacer' | 'deux'
  let ecart0 = 0; // deux doigts : écart précédent
  const milieu = () => { const p = [...doigts.values()]; return { x: (p[0].x + p[1].x) / 2, y: (p[0].y + p[1].y) / 2, d: Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) }; };
  function debutGeste(ev) {
    if (doigts.size >= 2) { geste = 'deux'; ecart0 = milieu().d; }
    else geste = ev.button === 1 || ev.button === 2 || ev.shiftKey || ev.ctrlKey || ev.metaKey ? 'deplacer' : 'tourner';
  }
  vue.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('button') || doigts.size >= 2) return;
    ev.preventDefault();
    vue.setPointerCapture?.(ev.pointerId);
    doigts.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
    debutGeste(ev);
    panneau.classList.add('explore'); // l'aide des gestes s'efface après le premier geste
  });
  vue.addEventListener('pointermove', (ev) => {
    const p = doigts.get(ev.pointerId);
    if (!p) return;
    ev.preventDefault();
    if (geste === 'deux') {
      const avant = milieu();
      p.x = ev.clientX; p.y = ev.clientY;
      const apres = milieu();
      if (avant.d > 8 && apres.d > 8) zoomVers(apres.x, apres.y, avant.d / apres.d);
      deplacer(apres.x - avant.x, apres.y - avant.y);
      return;
    }
    const dx = ev.clientX - p.x, dy = ev.clientY - p.y;
    p.x = ev.clientX; p.y = ev.clientY;
    if (geste === 'deplacer') deplacer(dx, dy); else tourner(dx, dy);
  });
  const finGeste = (ev) => {
    if (!doigts.delete(ev.pointerId)) return;
    if (doigts.size === 1) geste = 'tourner'; // un doigt levé sur deux : on continue à tourner avec l'autre
    else if (!doigts.size) geste = null;
  };
  vue.addEventListener('pointerup', finGeste);
  vue.addEventListener('pointercancel', finGeste);
  vue.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const pas = ev.deltaMode === 1 ? 33 : ev.deltaMode === 2 ? 400 : 1;
    zoomVers(ev.clientX, ev.clientY, Math.exp(borne(ev.deltaY * pas, -300, 300) * 0.0016));
    panneau.classList.add('explore');
  }, { passive: false });
  vue.addEventListener('contextmenu', (ev) => ev.preventDefault());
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
  vue.addEventListener('dblclick', (ev) => {
    if (ev.target.closest('button')) return;
    if (!ouvrirSous(ev.clientX, ev.clientY)) vueDepart();
  });
  bDepart.addEventListener('click', vueDepart);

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
    if (!on && seq) sequence(false);
    let premiere = false;
    if (on && !renderer) {
      // (stencil : les pièces du bas du carottier y marquent leur place, l'eau bleue y passe plus discrète)
      renderer = new THREE.WebGLRenderer({ canvas: toileRendu, antialias: true, alpha: true, preserveDrawingBuffer: true, stencil: true });
      renderer.setPixelRatio(PR_COUPE);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.localClippingEnabled = true;
      if (ombres) { renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; }
      // reflets de l'acier (pièce éclairée floue), et le granite : avant la première image (sinon tout se recompile)
      const pm = new THREE.PMREMGenerator(renderer), salle = new RoomEnvironment();
      scene.environment = pm.fromScene(salle, 0.04).texture;
      scene.environmentIntensity = 0.25;
      // reflets du studio du catalogue (pièces du catalogue, vue « Tête ») préparés tout de suite, avant que pm ne
      // libère ses programmes de flou : ils servent aux deux (rien à recompiler quand les pièces arrivent)
      studioCatalogue(renderer);
      pm.dispose(); salle.dispose();
      ctx.renderer = renderer; ctx.environnement = scene.environment; // (modules de la coupe)
      dessinerRoc();
      chargerPieces(); // tête du tube intérieur et overshot du catalogue
      ro?.observe(vue);
      premiere = true;
    }
    if (on) taille();
    // première ouverture : tous les programmes de la coupe (pièces cachées et moitiés avant comprises) compilés d'un
    // coup, avant la première image, plutôt qu'au fil de la séquence (prechauffe.js)
    if (premiere) prechauffer(renderer, scene, camera);
    return on;
  }
  panneau.querySelector('[data-fermer]').addEventListener('click', () => { ouvrir(false); panneau.dispatchEvent(new CustomEvent('fermee', { bubbles: true })); });
  /** Vue « Transparence » (on) ou coupe comme un dessin technique (off). */
  function poserTransparence(on = !transparence) { transparence = !!on; bVerre.setAttribute('aria-pressed', String(transparence)); return transparence; }
  bVerre.addEventListener('click', () => poserTransparence());
  /** Carotte (core) montrée (on) ou enlevée : on voit alors l'intérieur du tube, de l'arrache-carotte et de la couronne. */
  function poserCarotte(on = sansCarotte) { sansCarotte = !on; bCarotte.setAttribute('aria-pressed', String(!sansCarotte)); return !sansCarotte; }
  bCarotte.addEventListener('click', () => poserCarotte());
  /** Vue « Couronne » : cadrage 'entiere' (de trois quarts), 'ouverte' (coupée en deux, l'intérieur) ou 'face' (la face de
   *  coupe, droit dans l'axe) ; sans la carotte au départ (bouton Carotte). */
  function cadrerCouronne(mode = 'entiere') {
    bitOuverte = mode === 'ouverte'; bitFace = mode === 'face';
    for (const b of bCadrages.children) b.setAttribute('aria-pressed', String(b.dataset.bit === (bitOuverte ? 'ouverte' : bitFace ? 'face' : 'entiere')));
    vueDepart();
    return mode;
  }
  const ouvrirCouronne = (on = !bitOuverte) => { cadrerCouronne(on ? 'ouverte' : 'entiere'); return bitOuverte; };
  bCadrages.addEventListener('click', (ev) => { const b = ev.target.closest('[data-bit]'); if (b) cadrerCouronne(b.dataset.bit); });
  function voirCouronne(on = !couronneOn) {
    if (on === couronneOn) return on;
    if (on) { sequence(false); tete(false); descendre(false); if (eclatee) poserEclatee(false); }
    couronneOn = on;
    bCouronne.setAttribute('aria-pressed', String(on));
    bCadrages.hidden = !on;
    poserCarotte(!on); // sans la carotte dans cette vue ; elle revient en sortant
    cadrerCouronne('entiere');
    return on;
  }
  bCouronne.addEventListener('click', () => voirCouronne());
  /** Vue éclatée : les pièces se séparent et se nomment une à une. */
  function poserEclatee(on) { if (on) voirCouronne(false); eclatee = on; tEclat = 0; bEclatee.setAttribute('aria-pressed', String(on)); }
  bEclatee.addEventListener('click', () => { sequence(false); poserEclatee(!eclatee); vueDepart(); if (eclatee) { descendre(false); tete(false); } });
  /** Vue « Tête » : la tête du tube intérieur de près (on = false : retour au trou). */
  function tete(on = !teteOn) {
    if (on === teteOn) return on;
    if (on) voirCouronne(false);
    teteOn = on;
    bTete.setAttribute('aria-pressed', String(on));
    bEntiere.hidden = !on;
    TT?.oublier();
    if (on) {
      if (eclatee) { eclatee = false; bEclatee.setAttribute('aria-pressed', 'false'); }
      if (descente) descendre(false);
    }
    sousTitre.textContent = on ? (TT ? TT.sousTitre : 'Tête du tube intérieur (backend) : chargement des pièces du catalogue…') : SOUS_TITRE;
    panneau.classList.toggle('vue-tete', on);
    if (on && !TT) chargerTete().then(() => { TT?.cote(coteOuvert); if (teteOn && TT) sousTitre.textContent = TT.sousTitre; }).catch((err) => { console.error(err); sousTitre.textContent = 'Tête : chargement impossible'; });
    largeurTete = NaN; centreTete = NaN; planTete = null;
    vueDepart();
    return on;
  }
  bTete.addEventListener('click', () => { const on = !teteOn; sequence(false); tete(on); });
  // « Tête entière » : la tête sans coupe (seuls les tiges et le tube extérieur autour restent ouverts)
  bEntiere.addEventListener('click', () => { entiere = !entiere; TT?.entiere(entiere); bEntiere.setAttribute('aria-pressed', String(entiere)); });
  /** Trajet de la caméra le long des tiges : sens 1, du collet au fond du trou ; sens −1, du fond au collet, puis la
   *  place de travail (on = false : l'arrêter, la caméra revient au fond). Le bouton propose le trajet suivant :
   *  après une descente, remonter ; après une remontée, descendre. */
  let prochainSens = 1;
  function majTrajet() {
    const s = descente ? descente.sens : prochainSens;
    bDescente.textContent = s > 0 ? 'Descendre' : 'Remonter';
    bDescente.title = s > 0
      ? 'Descendre la caméra du collet jusqu\'au fond du trou, le long des tiges'
      : 'Remonter la caméra le long des tiges jusqu\'au collet, puis voir la place de travail';
  }
  function descendre(on = !descente, sens = prochainSens) {
    if (on) voirCouronne(false);
    if (on && seq) sequence(false);
    descente = on ? { t: 0, T: 0, sens } : null;
    if (on) vueDepart();
    bDescente.setAttribute('aria-pressed', String(!!descente));
    if (on && eclatee) { eclatee = false; bEclatee.setAttribute('aria-pressed', 'false'); }
    if (on) tete(false);
    if (!on) calqueProf.replaceChildren();
    majTrajet();
    if (on && sens > 0) auCollet?.('depart');
    panneau.dispatchEvent(new CustomEvent('descente', { bubbles: true, detail: { on: !!on, sens } }));
  }
  bDescente.addEventListener('click', () => descendre());
  majTrajet();

  // ---------------------------------------------------------------- séquence (bouton « Séquence »)
  // Tout le cycle, chapitre par chapitre (CHAPITRES), avec sa propre horloge (temps réel : elle marche aussi quand la
  // simulation est en pause) : chaque chapitre pose sa vue (fond, pièces, tête, la couronne de près, trajet dans les
  // tiges, collet) et l'état à montrer, à la place de l'état de la machine. Barre : chapitre précédent, pause, suivant.
  const trajetT = () => dureeTrajet(profVue); // durée d'un trajet dans les tiges (s) : 150 m → 17 s (coupe-trajet.js)
  // (tube plein et tube vide : plus long, la caméra longe aussi les 3 m du tube)
  const dureeContenu = (c) => (c.d === 'T' ? trajetT() * (c.objet === 'ti' ? 1.35 : c.objet === 'tv' ? 1.2 : 1) : c.d);
  /** Durée réelle d'un chapitre (s) : son ralenti (c.ralenti, de u = a à u = b) l'allonge. */
  const dureeChap = (c) => dureeContenu(c) * (1 + (c.ralenti ? (c.ralenti[1] - c.ralenti[0]) * (1 / RALENTI - 1) : 0));
  /** Ralenti : avance u du chapitre (0 à 1) au temps réel t (s) passé dans le chapitre, et l'inverse (tDe). */
  function uDe(c, t) {
    const D = dureeContenu(c);
    if (!c.ralenti) return Math.min(1, t / D);
    const [a, b] = c.ralenti, tA = a * D, tB = tA + ((b - a) * D) / RALENTI;
    return Math.min(1, t <= tA ? t / D : t <= tB ? a + ((t - tA) * RALENTI) / D : b + (t - tB) / D);
  }
  function tDe(c, u) {
    const D = dureeContenu(c);
    if (!c.ralenti) return u * D;
    const [a, b] = c.ralenti;
    return u <= a ? u * D : u <= b ? a * D + ((u - a) * D) / RALENTI : a * D + ((b - a) * D) / RALENTI + (u - b) * D;
  }
  /** Lance la séquence (on) au chapitre i, ou l'arrête (la vue reste où elle est). */
  function sequence(on = !seq, i = 0) {
    if (!on && !seq) return false;
    if (on) {
      voirCouronne(false);
      if (descente) descendre(false);
      seq = { i: -1, t: 0, pause: false, fini: false, tr: null, lu: null };
      chargerTete().catch((err) => console.error(err)); // la vue « Tête » sert dès le 3e chapitre
      allerChapitre(i);
    } else seq = null;
    bSequence.setAttribute('aria-pressed', String(!!seq));
    barreSeq.hidden = !seq;
    panneau.classList.toggle('en-sequence', !!seq);
    if (!seq) calqueProf.replaceChildren();
    majBarre();
    panneau.dispatchEvent(new CustomEvent('sequence', { bubbles: true, detail: { on: !!seq } }));
    return !!seq;
  }
  /** Va au chapitre i (u : où dans le chapitre, de 0 à 1) et pose sa vue, sans arrêter la séquence. saut : faux quand
   * la séquence passe d'elle-même au chapitre suivant (l'eau garde alors son élan : la pompe s'arrête en douceur). */
  function allerChapitre(i, u = 0, saut = true) {
    if (!seq) return;
    i = Math.max(0, Math.min(CHAPITRES.length - 1, i));
    const c = CHAPITRES[i];
    const autre = i !== seq.i;
    seq.i = i;
    seq.t = tDe(c, Math.max(0, Math.min(1, u)));
    seq.fini = false;
    if (autre) {
      if ((c.vue === 'pieces') !== eclatee) poserEclatee(c.vue === 'pieces');
      tete(c.bas != null ? ecartSequence(c, u).tete : c.vue === 'tete'); // en arrivant dans la vue « Tête », son cadrage est posé d'un coup
      // fondu de caméra depuis le cadrage précédent (même scène et pas trop loin, sinon coupe franche)
      seq.tr = { c: camPrec.c.clone(), v: camPrec.v.clone(), tete: camPrec.tete, zoom: camPrec.zoom || 1, t: 0 };
      vueDepart();
    }
    TT?.oublier(saut); // saut : pas un mouvement (l'eau de la tête ne saute qu'avec un vrai saut)
    if (saut) sautEau = true; // l'eau prend d'un coup le débit du chapitre
    majBarre();
  }
  /** Barre de la séquence : numéro et titre du chapitre, minutage de la vidéo Fordia, lecture ou pause. */
  function majBarre() {
    if (!seq) return;
    const c = CHAPITRES[seq.i];
    const n = `${seq.i + 1}/${CHAPITRES.length}`;
    if (seqNum.textContent !== n || seqTitre.textContent !== c.titre) {
      seqNum.textContent = n;
      seqTitre.textContent = c.titre;
      seqRef.textContent = `Vidéo Fordia ${c.fordia}`;
    }
    const etat = seq.fini ? 'rejouer' : seq.pause ? 'lecture' : 'pause';
    if (etat !== seq.lu) {
      seq.lu = etat;
      bLecture.innerHTML = etat === 'rejouer' ? ICONE.depart : ICONE[etat];
      const nom = etat === 'rejouer' ? 'Revoir la séquence depuis le début' : etat === 'lecture' ? 'Lecture' : 'Pause';
      bLecture.setAttribute('aria-label', nom);
      bLecture.title = nom;
    }
  }
  barreSeq.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-seq]');
    if (!b || !seq) return;
    const a = b.dataset.seq;
    if (a === 'lecture') {
      if (seq.fini) { allerChapitre(0); seq.pause = false; } else seq.pause = !seq.pause;
    } else if (a === 'prec') allerChapitre(seq.t > 2 || seq.i === 0 ? seq.i : seq.i - 1); // plus de 2 s : reprendre le chapitre
    else if (a === 'suiv') allerChapitre(seq.i + 1);
    majBarre();
  });
  bSequence.addEventListener('click', () => {
    if (seq) { sequence(false); poserEclatee(false); tete(false); vueDepart(); } else sequence(true);
  });

  // ---------------------------------------------------------------- ligne de la séquence complète et texte court
  // Les 20 étapes (CHAPITRES) en points regroupés par phases : l'étape en cours en orange, les étapes passées marquées.
  // Clic sur une étape : en séquence, aller à ce chapitre ; sinon, lancer la séquence à ce chapitre.
  ligne.addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-chap]');
    if (!b) return;
    const i = Number(b.dataset.chap);
    if (seq) { allerChapitre(i); majBarre(); } else sequence(true, i);
  });
  /** Simulation en direct : l'étape de la ligne d'après l'état du cycle (k : fin de passe et remontée, champ k des
   *  chapitres ; passe ; leçon de la vue « Tête » pendant le forage : son plan, lecon0 à lecon4). Rend { i, cle } (cle :
   *  moment hors des chapitres, texte court de COURTS_DIRECT). */
  let vuRetrait = false; // une fin de passe vue : la passe suivante commence par « Le forage reprend »
  function etapeDirecte(k, fore, passe, eau, plan) {
    if (k != null) {
      vuRetrait = true;
      const i = CHAPITRES.findIndex((c) => c.k && k < c.k[1]);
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
  const ligneVue = { i: -1, cle: undefined, etq: null };
  function majEtape(i, cle, etq) {
    if (i !== ligneVue.i) {
      ptsLigne.forEach((b, j) => {
        b.classList.toggle('passee', j < i);
        if (j === i) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      });
      phLigne.forEach((li, j) => {
        const pts = PHASES[j].etapes;
        li.classList.toggle('ici', pts.some((e) => e.i === i));
        li.classList.toggle('passee', pts.at(-1).i < i);
      });
      elPh.textContent = ETAPES[i].phase;
    }
    if (i !== ligneVue.i || cle !== ligneVue.cle) {
      const [court, cleLigne] = cle ? COURTS_DIRECT[cle] : [ETAPES[i].court, ETAPES[i].ligne];
      elNum.textContent = cle ? '' : `${i + 1}/${CHAPITRES.length}`;
      elCourt.textContent = court;
      elCle.innerHTML = cleLigne; // textes de COURTS (constantes du fichier, gras des mots clés)
      elCle.hidden = !cleLigne;
    }
    if (etq !== ligneVue.etq) { elEtq.textContent = etq; elEtq.hidden = !etq; }
    ligneVue.i = i; ligneVue.cle = cle; ligneVue.etq = etq;
  }
  /** Avance la séquence (temps réel) et rend ce qu'il faut montrer : l'état de la machine (k, passe, fore, rpm, eau),
   *  la caméra le long du trou (cam : { x, d } dans le repère du trou, d : distance relative), la place de l'overshot et
   *  des tubes pendant les trajets (pos), l'eau qui pousse le tube vide (eauTiges : bout de sa lance). */
  function etatSequence(dtR) {
    let c = CHAPITRES[seq.i];
    const pret = c.vue !== 'tete' || !!TT; // vue « Tête » pas encore chargée : on l'attend
    const dtT = seq.pause || seq.fini || !pret ? 0 : dtR; // temps réel qui passe dans le chapitre
    seq.t += dtT;
    if (seq.t >= dureeChap(c)) {
      if (seq.i < CHAPITRES.length - 1) { allerChapitre(seq.i + 1, 0, false); c = CHAPITRES[seq.i]; } else { seq.t = dureeChap(c); seq.fini = true; seq.pause = true; }
      majBarre();
    }
    const u = uDe(c, seq.t);
    // ralenti du moment clé : le cycle montré avance moins vite (dtS) ; la caméra s'approche un peu (gros, 0 à 1, en
    // douceur, en temps réel), dès 0,5 s avant le ralenti et jusqu'à 0,3 s après (valeurs non validées)
    const rl = c.ralenti, lent = !!rl && !seq.fini && u >= rl[0] && u < rl[1];
    const dtS = dtT * (lent ? RALENTI : 1);
    const gVoulu = rl && seq.t >= tDe(c, rl[0]) - 0.5 && seq.t <= tDe(c, rl[1]) + 0.3 ? 1 : 0;
    seq.gros = seq.gros == null ? gVoulu : seq.gros + (gVoulu - seq.gros) * (1 - Math.exp(-dtR * 2.5));
    // avance dans toute la séquence (barre orange sous le titre)
    let avant = 0, total = 0;
    CHAPITRES.forEach((ch, j) => { const d = dureeChap(ch); total += d; if (j < seq.i) avant += d; });
    const p = (avant + seq.t) / total;
    if (Math.abs(p - (seq.p ?? -1)) > 0.0005) { seq.p = p; seqAvance.style.transform = `scaleX(${p.toFixed(4)})`; }
    const s = { dt: dtS, u, c, lent, gros: seq.gros, k: null, passe: 0.5, fore: false, rpm: 0, eau: 0, lecon: c.lecon ?? null, cam: null, pos: null, objX: null, eauTiges: null };
    if (c.k) { s.k = mixage(c.k[0], c.k[1], u); s.passe = 1; } // (fin de passe : tube plein, 3 m de carotte, même en arrivant droit au chapitre)
    if (c.passe) s.passe = mixage(c.passe[0], c.passe[1], u);
    if (c.fore || c.lecon != null) { s.fore = true; s.rpm = 560; s.eau = 1; }
    // (distance selon le rayon du trou : réglée en BQ ; en NQ, trou 1,26 fois plus large, la caméra recule d'autant,
    // sinon la paroi du trou et la couronne sortaient du cadre en haut et en bas)
    // casse de la carotte, en deux temps : d'abord de tout près sur la paroi du haut (l'arrache-carotte descend dans son
    // cône et serre, l'écart se ferme), puis on recule, juste avant la casse, pour voir les deux parois et le bout cassé au
    // milieu du cadre. Objectif long (zoom, comme au chapitre de l'écart) : la carotte, ronde et devant le plan de coupe,
    // ne grossit plus par-dessus les pièces (cadrages à l'œil, valeurs non validées).
    if (c.vue === 'pres') {
      const w = entre(s.k, 0.048, 0.063), etroit = 1 - Math.min(1, tanH / Math.tan(0.52));
      s.cam = {
        x: mixage(xEcart - 0.12 + 0.1 * etroit, -0.45 + 0.1 * etroit, w), y: mixage((R.carotte + R.trou) / 2 + 0.012, 0.045, w),
        d: Math.exp(mixage(Math.log(0.25), Math.log(0.54), w)) * K_TROU, face: mixage(1, 0.6, w), zoom: 4, noms: true,
      };
    }
    // forage (chapitres 2 et 20) : tout le carottier d'abord, puis on s'approche du bas : la carotte passe dans la couronne
    // et l'arrache-carotte et monte dans le tube intérieur ; ses pièces sont nommées (demande de François, 2026-12-20 :
    // « on ne voit pas les pièces » ; large : part du cadrage de base ; valeurs non validées, à l'œil)
    if (c.vue === 'fond') {
      const w = entre(u, 0.2, 0.42), etroit = 1 - Math.min(1, tanH / Math.tan(0.52));
      // (chapitre 2 : d'abord la couronne entière qui coupe le roc, vue de trois quarts, puis elle s'ouvre)
      s.cam = { x: -0.85 + 0.3 * etroit, y: 0.045, d: 0.6 * K_TROU, face: 0.6, zoom: 3, large: c.bit ? 0 : 1 - w, bit: c.bit ? 1 - entre(u, 0.32, 0.48) : 0, noms: c.bit ? u > 0.5 : w > 0.9 };
    }
    // chapitre de l'écart (ecartSequence) : la vue « Tête », puis le bas du carottier, de loin (comme la vue de près de
    // l'arrache-carotte), puis de côté et à plat sur tout le bas du carottier, puis de tout près sur l'écart (y : hauteur
    // visée ; d : distance, soit la largeur vue). De près, la caméra recule et son objectif s'allonge d'autant (zoom) :
    // même largeur vue, mais presque sans perspective, comme un dessin en coupe (sinon la carotte, ronde et toute
    // proche, cache et déforme le plan de coupe). Cadrages à l'œil, valeurs non validées.
    if (c.bas != null) {
      const E = s.ecart = ecartSequence(c, u);
      if (E.tete !== teteOn) tete(E.tete);
      if (!E.tete) {
        const m3 = (a, b, c) => mixage(mixage(a, b, E.pres), c, E.serre);
        // vue étroite (téléphone debout) : visée glissée vers la couronne, sinon elle sortait du cadre (bas allongé)
        const etroit = 1 - Math.min(1, tanH / Math.tan(0.52));
        s.cam = {
          x: m3(-0.6 + 0.35 * etroit, xEcart - 0.2 + 0.4 * etroit, xEcart + 0.015), y: m3(0.15, (R.carotte + R.trou) / 2 - 0.004, (R.carotte + R.extI) / 2),
          d: Math.exp(m3(...D_ECART.map((v, i) => Math.log(dEcart(i))))),
          face: mixage(0.55, 1, E.pres), // (de loin : un peu plus de face qu'avant, la carotte cachait le bas allongé)
          zoom: mixage(1, 5, E.pres),
        };
      }
    }
    if (c.vue === 'suivi' || c.vue === 'collet') {
      const w = trapeze(u), P = -trou.collet; // (trou montré : coupe-trajet.js)
      // caméra le long du tube : rel sous le bout de la lance ; large : tout le tube dans le cadre, objectif long (à plat)
      const lgT = -X_LANCE, suit = (x, dn) => {
        const q = longer(c.objet, u, lgT, lgT - L_TUBE), dG = (Math.min(lgT + 4, 0.034 * vue.clientWidth) / 2) / tanR / 2.8;
        return { x: x + q.rel, d: Math.exp(mixage(Math.log(dn), Math.log(dG), q.large)), reel: q.large, face: 0.3 * q.large, zoom: 1 + 2 * q.large };
      };
      s.pos = {};
      if (c.objet === 'ov') { // du collet jusqu'au-dessus de la tête (la vue « Tête » prend la suite)
        // (arrivée : où le chapitre suivant le reprend, à mi-chemin de sa descente en direct ; caméra : sur le bas du
        // overshot, allongé comme la tête, valeurs à l'œil)
        const nez = mixage(-P - 0.5, X_LANCE - 1.5, w);
        s.pos.ov = nez - 0.02;
        s.cam = suit(nez, 1.15);
        s.objX = nez;
      } else if (c.objet === 'ti') { // de la bague d'appui jusqu'au collet
        const lance = mixage(X_LANCE - 0.09, -P + 0.5, w);
        s.pos.ti = lance - X_LANCE;
        s.pos.ov = lance;
        s.cam = suit(lance, 1.25); // la tête, puis les 3 m de carotte qui défilent, puis tout le tube (coupe-trajet.js)
        s.objX = lance;
      } else if (c.objet === 'tv') { // du collet jusqu'au-dessus de la bague d'appui
        const lance = mixage(-P + 0.3, X_LANCE - 0.67, w);
        s.pos.tv = lance - X_LANCE;
        s.pos.ti = null;
        s.pos.ov = null;
        s.cam = suit(lance, 1.25); // le bas du tube vide, puis l'eau qui pousse sa tête (coupe-trajet.js)
        s.objX = lance;
        s.eauTiges = lance;
        s.eau = 0.8;
      } else { // collet : le tube plein sort par le haut des tiges, puis le tube vide y entre
        const sort = entre(u, 0.02, 0.5), rentre = entre(u, 0.56, 0.98); // (3 m de tube à sortir : 6 unités par seconde au plus)
        const lgTube = -X_LANCE; // du bas du tube intérieur au bout de la lance (tête allongée)
        const lanceTI = mixage(-P + 0.5, -P - 1.5 - lgTube, sort); // sorti : son bas hors du cadre
        s.pos.ti = sort < 1 ? lanceTI - X_LANCE : null;
        s.pos.ov = sort < 1 ? lanceTI : null;
        s.pos.tv = rentre > 0 ? mixage(-P - 0.7 - lgTube, -P + 0.3, rentre) - X_LANCE : null;
        s.cam = { x: -P + mixage(0.6, -1, entre(u, 0, 0.12)), d: mixage(1.25, 1.7, entre(u, 0, 0.12)) }; // le bout des tiges et la carotte qui en sort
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
    overshot: ['Overshot (wireline)', false], ti: ['Tube intérieur plein (inner tube)', false], tv: ['Tube intérieur vide (inner tube)', false],
    tiges: ['Tiges et tube extérieur (rods, outer tube)', true], carotte: ['Carotte (core)', false],
  };
  const ENSEMBLES_MOB = {
    'overshot+ti': 'Overshot et tube intérieur plein', 'ti+tiges': 'Tiges et tubes (rods, tubes)', 'carotte+ti+tiges': 'Tiges, tubes et carotte cassée',
    'carotte+ti': 'Tube intérieur et carotte', 'tiges+tv': 'Tiges et tubes (rods, tubes)',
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
    horlogeMob += dt;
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
      const nom = ENSEMBLES_MOB[cle] || (seul ? MOB[cle][0] : ids.map((id) => MOB[id][0]).join(' et '));
      const pl = seul ? MOB[cle][1] : true, sens = Math.sign(bloc[0].v);
      const verbe = cle === 'carotte' ? (sens < 0 ? (cassee ? 'cassée, elle monte' : 'entre dans le tube') : 'descend')
        : sens < 0 ? (pl ? 'montent' : 'monte') : (pl ? 'descendent' : 'descend');
      for (const [c, b] of bougeMob) if (c !== cle && b.ids.some((id) => ids.includes(id))) bougeMob.delete(c); // une pièce : un seul nom
      bougeMob.set(cle, { ids, nom, verbe, sens, a: Math.min(...bloc.map((m) => m.a)), b: Math.max(...bloc.map((m) => m.b)), t: horlogeMob });
      i = j;
    }
    for (const [c, b] of bougeMob) if (horlogeMob - b.t > 0.4) bougeMob.delete(c);
  }
  const nomBouge = () => {
    const s = document.createElement('span');
    s.className = 'allume bouge';
    s.innerHTML = `<b></b><i class="fl">${FLECHE}</i><em></em>`;
    return s;
  };
  /** Noms des pièces qui bougent dans la coupe, au-dessus du trou (plus haut pendant un trajet : les numéros des tiges
   *  sont juste au-dessus du trou), avec un trait jusqu'à la pièce et une flèche dans le sens du mouvement vu à
   *  l'écran. items : [{ nom, verbe, x (ancre, repère du trou), y (hauteur de l'ancre, 0 : axe), sens (±1), rot (rotation :
   *  pas de flèche), info (pièce dont on parle, sans mouvement : bleu-vert), prio (nom facultatif : posé après les
   *  autres, par priorité croissante, seulement s'il a une place libre) }] ; enPlus : rectangles à laisser libres. */
  function nommerBouge(items, haut, enPlus = []) {
    const l = lVue(), h = hVue(), vus = [];
    rectsNoms.length = 0;
    for (const it of items) {
      // (nom facultatif : plusieurs ancres possibles le long de sa pièce, xs ; la première vue d'abord)
      const pts = [];
      for (const x of it.xs || [it.x]) {
        _f1.set(x, it.y || 0, it.z || 0).applyMatrix4(tout.matrixWorld).project(camera);
        if (_f1.z > 1 || Math.abs(_f1.x) > 1.02 || Math.abs(_f1.y) > 1.02) continue;
        _f3.set(x, R.trou, 0).applyMatrix4(tout.matrixWorld).project(camera); // paroi du trou au-dessus de l'ancre
        pts.push({ x: ((_f1.x + 1) / 2) * l, y: ((1 - _f1.y) / 2) * h, yBord: ((1 - _f3.y) / 2) * h });
      }
      if (!pts.length) continue;
      const x0 = it.xs ? it.xs[0] : it.x;
      _f1.set(x0, it.y || 0, 0).applyMatrix4(tout.matrixWorld).project(camera);
      _f2.set(x0 + (it.sens || 1) * 0.05, it.y || 0, 0).applyMatrix4(tout.matrixWorld).project(camera);
      _f3.set(x0, R.trou, 0).applyMatrix4(tout.matrixWorld).project(camera);
      vus.push({ it, pts, x: pts[0].x, y: pts[0].y, yBord: ((1 - _f3.y) / 2) * h, ang: (Math.atan2(-(_f2.y - _f1.y) * h, (_f2.x - _f1.x) * l) * 180) / Math.PI });
    }
    // (noms facultatifs, prio > 0 : posés après les autres, dans l'ordre de leur priorité, seulement s'il reste une place
    // libre ; les autres, de gauche à droite comme avant)
    vus.sort((a, b) => (a.it.prio || 0) - (b.it.prio || 0) || a.x - b.x);
    const rects = [...enPlus], traits = []; // (enPlus : places à laisser libres, la cote de l'écart par exemple)
    if (ralentiVu) rects.push(rectRalenti()); // pas de nom sur la marque « Ralenti »
    if (gesteVu()) rects.push(rectGeste()); // ni sur l'aide des gestes
    let n = 0;
    for (const v of vus) {
      const s = calqueBouge.children[n] || calqueBouge.appendChild(nomBouge());
      n++;
      if (s.dataset.nom !== v.it.nom) { s.dataset.nom = v.it.nom; s.firstChild.textContent = v.it.nom; }
      if (s.dataset.verbe !== v.it.verbe) { s.dataset.verbe = v.it.verbe; s.lastChild.textContent = v.it.verbe; }
      s.classList.toggle('bouge', !v.it.info);
      s.classList.toggle('info', !!v.it.info);
      const fl = s.children[1], icone = v.it.rot ? 'rot' : 'fl';
      if (fl.dataset.i !== icone) { fl.dataset.i = icone; fl.innerHTML = v.it.rot ? TOURNE : FLECHE; }
      const rot = v.it.rot ? '' : `rotate(${Math.round(v.ang)}deg)`;
      if (fl.style.transform !== rot) fl.style.transform = rot;
      const w = s.offsetWidth;
      let px = Math.max(10, Math.min(l - w + 2, v.x)), ay = null;
      // (ici : nom posé juste au-dessus de son repère, trait court, au lieu d'au-dessus de la paroi du trou ; nom
      // facultatif : sa boîte peut aussi glisser à gauche de son trait, pour trouver une place libre)
      // nom facultatif : d'abord sur le roc, au-dessus de la paroi du trou (il ne cache aucune pièce), sinon près de sa pièce
      chercher: for (const roc of v.it.prio ? [true, false] : [false]) for (const pt of v.it.prio ? v.pts : [v]) {
        v.x = pt.x; v.y = pt.y;
        if (roc && Math.min(pt.y, pt.yBord) - 10 < 28) continue;
        const y0 = roc ? Math.min(pt.y, pt.yBord) - 10 : Math.max(28, v.it.ici ? v.y - v.it.ici : Math.min(v.y, v.yBord) - haut);
        for (const glisse of v.it.prio ? [0, 0.35, 0.7, 0.95] : [0]) {
          px = Math.max(10, Math.min(l - w + 2, v.x - glisse * (w - 16)));
          ay = placerNom(rects, px, w, y0, false, h, v.it.prio ? { traits, ax: v.x, ay: v.y } : null);
          if (ay != null) break chercher;
        }
      }
      if (ay == null) { n--; continue; } // nom facultatif sans place libre : pas montré (son étiquette sert au suivant)
      traits.push({ x0: v.x - 4, x1: v.x, y0: ay - 6, y1: v.y }); // (son trait : les noms facultatifs ne le couvrent pas)
      s.style.setProperty('--l', `${Math.max(4, v.y - ay + 7)}px`);
      s.style.setProperty('--dx', `${Math.round(v.x - px)}px`);
      s.style.transform = `translate(${px}px, ${ay}px)`;
      rectsNoms.push({ x0: v.x - 5, x1: v.x - 1, y0: ay - 6, y1: v.y + 1 }); // son trait jusqu'à la pièce
    }
    while (calqueBouge.children.length > n) calqueBouge.lastChild.remove();
    rectsNoms.push(...rects);
  }
  // Noms des pièces du bas du carottier, de près au fond (chapitre de l'écart dans la coupe, cassure de la carotte) :
  // courts, en français avec le terme anglais ; version courte en vue étroite (téléphone debout). Priorité (si la place
  // manque, les premiers d'abord) : l'ordre de la table. [nom long, nom court]
  const NOMS_BAS = [
    ['boitier', 'Boîtier d\'arrache-carotte (core lifter case)', 'Boîtier (core lifter case)'],
    ['arrache', 'Arrache-carotte (core lifter)', 'Arrache-carotte (core lifter)'],
    ['couronne', 'Couronne (bit)', 'Couronne (bit)'],
    ['carotte', 'Carotte (core)', 'Carotte (core)'],
    ['interieur', 'Tube intérieur (inner tube)', 'Tube int. (inner tube)'],
    ['exterieur', 'Tube extérieur (outer tube)', 'Tube ext. (outer tube)'],
    ['alesoir', 'Alésoir (reaming shell)', 'Alésoir (reaming shell)'],
    ['arretoir', 'Arrêtoir (stop ring)', 'Arrêtoir (stop ring)'],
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
  const _rv = new THREE.Raycaster(), _pv = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0), _nv = new THREE.Vector2(), _xv = new THREE.Vector3();
  /** Vue « Couronne » : quatre noms au plus, selon le cadrage ; ancres dans le repère du trou (x, y, z), de droite à gauche
   *  (prio : le nom le plus à droite d'abord, son trait ne croise pas les suivants). */
  function nommerCouronne(items, tourne, fore) {
    const xB = carottier.position.x, A = ALLONGE, fx = basCat?.fixes[0].parts || [];
    const nom = (n, verbe, x, y, z = 0) => items.push({ nom: n, verbe, x, xs: [x], y, z, info: true, ici: 16, prio: items.length + 1 });
    const milieu = (o, repli) => { const e = o && etendueTrou(o); return e ? (e.x0 + e.x1) / 2 : repli; };
    if (kFace > 0.5) { // de face : z < 0 à droite de l'écran (z > 0 si le côté ouvert a changé)
      const d = -coteOuvert * R.trou;
      nom('Passages d\'eau (waterways)', fore ? 'l\'eau sort' : '', xB, R.trou * 0.1, d * 0.92);
      nom('Diamants dans la matrice (impregnated matrix)', '', xB, R.trou * 0.52, d * 0.62);
      if (!sansCarotte) nom('Carotte (core)', 'reste au centre', xB, R.carotte * 0.1, -d * 0.42);
      nom('Saignée (kerf)', 'le roc coupé', xB, R.trou * 0.86, -d * 0.36);
    } else if (couronneOn && bitPleine < 0.5) { // ouverte : l'intérieur
      nom('Épaulement intérieur (inner shoulder)', '', xB - 0.0355 * A, (R.carotte + R.extI) / 2 + 0.004);
      nom('Arrache-carotte (core lifter)', '', milieu(fx[1], xB - 0.075 * A), R.carotte * 1.06);
      nom('Arrêtoir (stop ring)', '', milieu(fx[2], xB - 0.092 * A), R.carotte * 1.08);
      nom('Boîtier d\'arrache-carotte (core lifter case)', '', milieu(fx[0], xB - 0.08 * A) - 0.028 * A, (R.carotte * 1.1 + R.intD) / 2);
    } else {
      nom('Passages d\'eau (waterways)', fore ? 'l\'eau sort' : '', xB - 0.004 * A, R.trou * 0.97);
      nom('Diamants dans la matrice (impregnated matrix)', '', xB - 0.016 * A, R.trou * 0.98);
      nom('Couronne (bit)', tourne ? 'tourne' : '', xB - 0.045 * A, R.trou * 0.96);
      nom('Alésoir (reaming shell)', '', xB - 0.125 * A, R.trou * 0.97);
    }
  }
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
   *  d'au moins 40 px à l'écran, 24 sur téléphone (valeurs non validées, à l'œil) et arrache-carotte dans la vue. */
  function basVuDePres() {
    const h = hVue();
    _f1.set(xEcart, R.carotte, 0).applyMatrix4(tout.matrixWorld).project(camera);
    _f2.set(xEcart, R.trou, 0).applyMatrix4(tout.matrixWorld).project(camera);
    return Math.abs(_f1.x) < 1 && Math.abs(_f1.y) < 1.2 && (Math.abs(_f2.y - _f1.y) * h) / 2 > (lVue() < 520 ? 24 : 40);
  }
  /** Ajoute à items les noms facultatifs des pièces du bas (catalogue chargé, tube plein), ancrés sur leur tranche dans
   *  la partie vue du trou ; une pièce déjà nommée (même début de nom) ne l'est pas deux fois. */
  function nommerBas(items) {
    const B = basCat;
    if (!B || !TI.g.visible) return;
    const vx = bornesVue();
    if (!vx) return;
    const court = lVue() < 520;
    const deja = (debut) => items.some((it) => it.nom.startsWith(debut));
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
      boitier: eB && !bougeMob.has('ti') && !deja('Boîtier') && dans(fx[0], ancre(eB, 0.45), entre(R.carotte, R.intD, [0.5, 0.3, 0.7, 0.15, 0.85])),
      arrache: eA && !deja('Arrache-carotte') && dans(fx[1], ancre(eA, 0.5), entre(R.carotte, eA.y1, [0.5, 0.3, 0.7, 0.15, 0.85])),
      alesoir: eAl && !deja('Alésoir') && dans(B.alesoir.parts[0], ancre(eAl, 0.35), entre(R.extI, R.trou, [0.25, 0.12, 0.4, 0.55, 0.7])),
      interieur: xTube1 != null && !deja('Tube intérieur') && [ancre({ x0: xTube1 - 1.5, x1: xTube1 }, 0.7), (R.intI + R.intD) / 2],
      exterieur: eAl && !deja('Tube extérieur') && [ancre({ x0: eAl.x0 - 1.5, x1: eAl.x0 }, 0.6), (R.extI + R.extD) / 2],
      arretoir: eR && !deja('Arrêtoir') && dans(fx[2], ancre(eR, 0.5), entre(R.carotte, eR.y1, [0.7, 0.5, 0.85, 0.3])),
      carotte: !deja('Carotte') && TI.carotte.visible && [ancre({ x0: TI.g.position.x + TI.carotte.position.x + 0.05, x1: eC ? eC.x0 : vx[1] }, 0.3), R.carotte * 0.55],
      couronne: eC && !deja('Couronne') && dans(B.couronne.groupe, ancre(eC, 0.6), entre(R.carotte, R.trou, [0.5, 0.3, 0.7, 0.15, 0.85])),
    };
    NOMS_BAS.forEach(([id, long, nomCourt], i) => {
      const a = ancres[id];
      if (!a || a[0] == null) return;
      items.push({ nom: court ? nomCourt : long, verbe: '', x: a[0][0], xs: a[0], y: a[1], info: true, ici: 16, prio: i + 1 });
    });
  }
  /** Place de la cote de l'écart à l'écran (rectangle à laisser libre aux noms), ou null si elle n'est pas montrée. */
  function rectCoteEcart(vu) {
    if (!vu) return null;
    const l = lVue(), h = hVue();
    const P = (x, y) => { _f1.set(x, y, 0).applyMatrix4(tout.matrixWorld).project(camera); return [((_f1.x + 1) / 2) * l, ((1 - _f1.y) / 2) * h]; };
    const r = 0.98 * R.intD, A = P(xEcart + TI.g.position.x, r), B = P(xEcart + ecartEau * ALLONGE + carottier.position.x, r);
    const C = P(xEcart + TI.g.position.x, r - 0.012), L = borne(Math.hypot(C[0] - A[0], C[1] - A[1]), 30, 110);
    // (traits, pointes et mot de la cote : jusqu'à L + 30 px vers l'axe du trou, 40 px de part et d'autre)
    return { x0: Math.min(A[0], B[0]) - 40, x1: Math.max(A[0], B[0]) + 40, y0: Math.min(A[1], B[1]) - 12, y1: Math.max(A[1], B[1]) + L + 30 };
  }
  /** Cote de l'écart du tube intérieur (chapitre de l'écart, vu de près) : deux traits orange, l'un sur le bas du boîtier
   *  d'arrache-carotte, l'autre sur l'épaulement intérieur de la couronne, deux pointes qui les serrent et un mot, sans
   *  chiffre (l'écart de la coupe n'est pas une valeur validée). xa, xb : les deux faces le long du trou, r : rayon du
   *  coin du boîtier (repère du trou) ; mot : son texte ; null : cachée. */
  function coterEcart(xa, xb, r, mot) {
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
    const t = cote.lastChild, M = [(A[0] + B[0]) / 2 + (L + 15) * u[0], (A[1] + B[1]) / 2 + (L + 15) * u[1]];
    if (t.textContent !== mot) t.textContent = mot;
    t.setAttribute('x', M[0].toFixed(1)); t.setAttribute('y', M[1].toFixed(1));
  }
  const rectsNoms = []; // boîtes des noms des pièces qui bougent et leurs traits (les repères de profondeur s'en écartent)

  /** Pose un nom (px : bord gauche du trait, w : largeur) sans chevaucher les noms déjà posés (rects) : d'abord à y, puis
   *  plus loin de la pièce (plus haut, ou plus bas pour un nom posé dessous) par pas de 25 px, puis de l'autre côté.
   *  Nom au-dessus : il va de y − 26 à y − 6 ; nom dessous (bas) : de y + 8 à y + 28. Rend le y retenu. facultatif
   *  ({ traits, ax, ay } : traits des noms déjà posés, ancre du nom) : sans chevaucher ces traits ni faire passer le sien
   *  sur une boîte ; null s'il n'y a pas de place libre (sinon il est posé à y, par-dessus). */
  function placerNom(rects, px, w, y, bas, h, facultatif = null) {
    const x0 = px - 10, x1 = px - 10 + w;
    const boite = (yy) => (bas ? [yy + 8, yy + 28] : [yy - 26, yy - 6]);
    const hors = (r, q, m = 4) => r.x1 + m <= q.x0 || r.x0 >= q.x1 + m || r.y0 >= q.y1 + m || r.y1 + m <= q.y0;
    // nom facultatif : sa boîte ne couvre pas le trait d'un nom déjà posé, et son propre trait ne passe sur aucune boîte
    const libre = (yy) => {
      const [a, b] = boite(yy);
      if (!rects.every((r) => x1 + 6 <= r.x0 || x0 >= r.x1 + 6 || a >= r.y1 + 4 || b + 4 <= r.y0)) return false;
      if (!facultatif) return true;
      const sa = { x0, x1, y0: a, y1: b }, trait = { x0: facultatif.ax - 4, x1: facultatif.ax, y0: b, y1: facultatif.ay };
      return facultatif.traits.every((t) => hors(sa, t, 2)) && rects.every((r) => hors(trait, r, 2));
    };
    const dans = (yy) => { const [a, b] = boite(yy); return a >= 2 && b <= h - 2; };
    const pas = bas ? 25 : -25;
    let pris = y, trouve = false;
    chercher: for (const sens of facultatif ? [1] : [1, -1]) { // (facultatif : seulement du côté de la pièce, le trait l'atteint)
      for (let i = sens > 0 ? 0 : 1; i < 9; i++) { const yy = y + sens * i * pas; if (dans(yy) && libre(yy)) { pris = yy; trouve = true; break chercher; } }
    }
    if (!trouve && facultatif) return null; // (nom facultatif : jamais par-dessus un autre)
    const [a, b] = boite(pris);
    rects.push({ x0, x1, y0: a, y1: b });
    return pris;
  }

  const fmt = (v, n = 2) => v.toFixed(n).replace('.', ',');
  const _p = new THREE.Vector3(), _q = new THREE.Vector3(), _n = new THREE.Vector3();
  const _f1 = new THREE.Vector3(), _f2 = new THREE.Vector3(), _f3 = new THREE.Vector3();

  // Opacité de toutes les pièces du roc (vue éclatée : le roc s'efface).
  const opacite = (o, a) => o.traverse((c) => { if (c.material) { c.material.opacity = a; c.visible = a > 0.01 || c.isGroup; } });

  function maj(dt, f) {
    if (!ouvert || !renderer) return;
    const now = performance.now() / 1000, dtReel = tReel ? Math.min(0.1, now - tReel) : 0;
    tReel = now;
    const prof = Math.max(0, f.profondeur || 0); // (m)
    profVue = prof;
    trou.poser(prof, L_EXT);
    // séquence : son horloge (temps réel) et ses chapitres remplacent l'état de la machine (profondeur et tiges gardées)
    const sq = seq ? etatSequence(dtReel) : null;
    if (sq) { dt = sq.dt; f = { ...f, fore: sq.fore, rpm: sq.rpm, eau: sq.eau, passe: sq.passe, retrait: sq.k }; }
    const fore = !!f.fore;
    // tiges de 10 pi dans le train (la dernière, vissée à l'émerillon, dépasse du collet dans la galerie)
    const nTiges = Math.max(1, f.tiges || Math.ceil((trou.P - L_EXT) / ROD_10) + 1);
    const k = f.retrait; // null pendant le forage
    // rotation du tube extérieur et de la couronne : défilement des rayures (limité, sinon l'œil ne suit plus)
    // (couronne de près : au ralenti, sinon on ne voit pas ses passages d'eau ; valeur non validée, à l'œil)
    // (bouton Couronne : la caméra y va et en revient en douceur, kBit ; séquence : d'après l'avance du chapitre)
    const douxBit = seq?.pause || !dtReel ? 1 : 1 - Math.exp(-dtReel * 5);
    kBit = sq || teteOn || eclatee || descente ? 0 : kBit + ((couronneOn ? 1 : 0) - kBit) * douxBit;
    if (kBit < 0.004) kBit = 0; else if (kBit > 0.996) kBit = 1;
    kFace += ((couronneOn && bitFace ? 1 : 0) - kFace) * douxBit;
    if (kFace < 0.004) kFace = 0; else if (kFace > 0.996) kFace = 1;
    bitVue = sq ? sq.cam?.bit || 0 : lisse(kBit);
    const tours = Math.min((f.rpm || 0) / 60, mixage(2.2, 0.22, bitVue));
    // couronne et alésoir entiers, ou ouverts : le plan de coupe glisse de l'avant jusqu'à l'axe
    bitPleine += ((couronneOn ? (bitOuverte ? 0 : 1) : sq ? bitVue : 0) - bitPleine) * (seq?.pause || !dtReel ? 1 : 1 - Math.exp(-dtReel * 4));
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
    tout.updateMatrixWorld(true);
    let uD = 1, xD = 0, decal = 0;
    cadrerBase(sq || eclatee || couronneOn || descente ? 0 : boutDirect(f.retrait), dtReel); // le bas, ou la tête (coupe-trajet.js)
    const xFin = tout.worldToLocal(_q.copy(vise0)).x;
    if (descente) {
      // durée : plus long pour un trou profond, pour qu'on puisse lire les numéros des tiges (coupe-trajet.js)
      if (!descente.T) descente.T = trajetT() + 2;
      descente.t += dtReel;
      uD = Math.min(1, descente.t / descente.T);
      xD = mixage(trou.collet - 0.7, xFin, descente.sens > 0 ? trapeze(uD) : 1 - trapeze(uD));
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
    const xCollet = trou.collet - 0.9, xTiges = X_FIN - 1.5;
    train.visible = xTiges - xCollet > 0.01 && kEclat < 0.5;
    if (train.visible) { train.position.x = xTiges; train.scale.x = xTiges - xCollet; }
    // joints : les 24 anneaux se placent autour de la caméra (un trou de 150 m en compte une cinquantaine)
    const nBase = trajet ? Math.max(0, Math.floor((-L_EXT - xD) / ROD_10) - 4) : 0;
    // (premier joint : le raccord de verrouillage du catalogue, quand il est là, montre déjà le raccord avec la tige)
    joints.forEach((j, i) => { const x = -L_EXT - (nBase + i) * ROD_10; j.visible = x > xCollet && i < 9 && kEclat < 0.5 && !(hautCat && nBase + i === 0); j.position.x = x; });

    // ----- fin de passe et remontée du tube intérieur (pendant l'ajout de tige)
    let xTI = 0, xTV = 0, xOv = null, tvVisible = false, tiVisible = true, recul = 0, casse = 0, txt = '', chiensDedans = 0;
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
      txt = k < 0.1 ? 'Fin de passe (end of run) : rotation arrêtée, les tiges (rods) sont levées un peu ; l\'arrache-carotte (core lifter) serre la carotte (core) et la casse au fond.'
        : k < 0.36 ? 'L\'overshot descend dans les tiges au bout du câble du treuil (wireline). Trou descendant (down hole) : il descend par son poids ; trou montant (up hole) : on le pousse avec l\'eau de la pompe.'
          : k < 0.42 ? 'L\'overshot accroche la lance (spearhead) de la tête et tire : les verrous (latches) se replient et lâchent le bout du raccord de verrouillage (locking coupling). Le tube intérieur (inner tube) est libéré.'
            : k < 0.66 ? 'Le câble (wireline) remonte le tube intérieur (inner tube) avec la carotte (core) jusqu\'à la foreuse.'
              : k < 0.68 ? 'Le tube plein est sorti des tiges et part à la table à carottes (core table) ; un tube vide est enfilé, puis la nouvelle tige (rod) est ajoutée.'
                : k < 0.86 ? 'L\'eau de la pompe (pump) pousse le tube intérieur vide jusqu\'au fond du trou (pumping in).'
                  : 'Il se pose sur la bague d\'appui (landing ring) ; ses verrous (latches) s\'ouvrent sous le raccord de verrouillage (locking coupling) et butent contre son bout : le tube ne peut plus remonter. La pression d\'eau monte d\'un coup, signe qu\'il est en place.';
    } else if (fore) {
      txt = passe > 0.96 ? 'Tube intérieur plein : la carotte pousse sur la soupape (shut-off valve), la pression d\'eau monte. Signal d\'arrêter la passe (run).'
        : `Forage : la couronne (diamond bit) coupe le roc, la carotte (core) monte dans le tube intérieur (inner tube) qui ne tourne pas, grâce aux roulements (bearings) de la tête. ${(passe * L_TUBE_M).toFixed(2).replace('.', ',')} m sur ${L_TUBE_M.toFixed(2).replace('.', ',')} m.`;
    } else if ((f.eau || 0) > 0.3) {
      txt = 'L\'eau descend entre le tube intérieur (inner tube) et le tube extérieur (outer tube), refroidit la couronne (bit) et remonte la boue de roc (sludge) le long de la paroi.';
    } else {
      txt = 'Rotation arrêtée : le carottier (core barrel) reste au fond du trou, la carotte (core) dans le tube intérieur (inner tube).';
    }
    if (sq?.pos) { // séquence : overshot et tubes placés pour le trajet dans les tiges (null : sorti, pas montré)
      const P = sq.pos;
      if (P.ov !== undefined) xOv = P.ov;
      if (P.ti !== undefined) { tiVisible = P.ti !== null; if (P.ti !== null) xTI = P.ti; }
      if (P.tv !== undefined) { tvVisible = P.tv !== null; if (P.tv !== null) xTV = P.tv; }
    }
    if (eclatee) txt = `Les pièces du carottier à câble (wireline core barrel) : l'overshot, le tube intérieur (inner tube) avec sa tête (head assembly), le tube extérieur (outer tube)${hautCat ? ', ses raccords (couplings), où se verrouille la tête,' : ''} et la couronne diamantée (diamond bit).`;
    if (sq?.c.texte && !eclatee) txt = typeof sq.c.texte === 'function' ? sq.c.texte(TAILLE) : sq.c.texte;
    // trajets : où on est dans le trou (profondeur, numéro de la tige)
    const ici = (x) => { const n = Math.min(nTiges, trou.tige(x)); return n >= 1 ? `tige n° ${n} sur ${nTiges} (rods)` : 'dans le carottier (core barrel)'; };
    const sous = (x) => fmt(Math.max(0, Math.min(prof, trou.sous(x))), 1);
    if (descente) {
      txt = descente.sens > 0
        ? `Descente dans le trou : ${sous(xD)} m sous le collet (collar), ${ici(xD)}. La couronne (bit) est au fond, à ${fmt(prof)} m.`
        : `Remontée le long du train de tiges (rod string) : ${sous(xD)} m sous le collet, ${ici(xD)}. Au collet : la place de travail.`;
    } else if (sq?.objX != null) txt = `${txt} Ici : ${sous(sq.objX)} m sous le collet (collar), ${ici(sq.objX)}.`;
    if (!(teteOn && TT) && texte.textContent !== txt) texte.textContent = txt;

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
    TI.carotte.scale.x = Math.max(0.0001, passe * (L_TUBE - 0.08));
    // la carotte reste prise dans le roc pendant que les tiges et le tube montent ; cassée, elle monte avec le tube
    TI.carotte.position.x = XB_CASSURE - passe * (L_TUBE - 0.08) + F.glisseCarotte; // [accroche A10]
    // chiens des verrous : sortis (dans le tube extérieur) sauf quand l'overshot les dégage ou pendant le transport
    const rentre = k != null && k >= 0.36 && k < 0.86 ? chiensDedans : 0;
    TI.chiens.forEach((c, i) => { c.scale.y = 1 - 0.7 * rentre; c.position.y = (i ? -1 : 1) * (R.intD * 0.7 + (R.extI - R.intD * 0.7) * (1 - 0.7 * rentre) / 2); });
    TI.cat?.poser({ replie: rentre }); // tête du catalogue : la douille de rétraction replie les verrous (latches)
    const glisse = (TI.cat?.course ?? 0) * ALLONGE * rentre; // lance (spearhead) tirée par l'overshot : elle monte avec lui
    TV.g.visible = tvVisible;
    TV.g.position.x = xTV - recul;
    TV.cat?.poser({ alesage: xTV < -0.001 }); // tube vide pompé : verrous qui frottent dans les tiges ; posé : ouverts
    TV.carotte.scale.x = 0.0001;
    overshot.visible = xOv != null && !eclatee;
    if (xOv != null) overshot.position.x = xOv - recul - glisse;

    // ----- vue « Pièces » : le carottier assemblé comme en réalité (demande de François, 2026-12-20 : « ne montre pas
    // un à côté de l'autre, mets comme c'est dans la réalité ») : tout sur le même axe, le tube intérieur dans le tube
    // extérieur, sa tête verrouillée dans les raccords, la carotte dans le tube au-dessus de l'arrache-carotte, la
    // couronne vissée au bout, l'overshot qui descend au bout du câble juste au-dessus de la lance. Coupé en deux
    // (moitié avant enlevée) pour voir dedans ; le roc et les tiges s'effacent ; les pièces se nomment l'une après
    // l'autre (temps réel : marche aussi en pause)
    kEclat += ((eclatee ? 1 : 0) - kEclat) * (1 - Math.exp(-dtReel * 3));
    tEclat += dtReel;
    const e = lisse(kEclat);
    opacite(roc, 1 - e);
    const voileRoc = transparence ? OPAC_ROC : 1;
    if (transparence) { matRoc.opacity *= OPAC_ROC; matParoi.opacity *= OPAC_PAROI; }
    matRoc.depthWrite = matParoi.depthWrite = !transparence; // (un voile ne cache rien)
    // moitiés avant : jamais (on garde la coupe pour voir dedans), sauf le tube extérieur derrière la couronne entière
    const bitEntiere = bitVue > 0.5 && bitPleine > 0.98 && !eclatee, bitNette = bitEntiere || (couronneOn && !sq); // (nette : sans moitié avant en verre)
    for (const [o, c] of avant) c.visible = bitEntiere && (o === ext || o === TI.tube);
    tiges.visible = e < 0.5;
    if (eclatee || e > 0.001) {
      overshot.visible = true;
      TI.g.position.x = mixage(TI.g.position.x, 0, e);
      TV.g.visible = TV.g.visible && e < 0.5;
      overshot.position.set(mixage(overshot.position.x, X_LANCE - OV_ECART, e), 0, 0);
      TI.g.position.y = 0;
      carottier.position.y = 0;
      couronne.position.x = 0; alesoir.position.x = 0;
    } else {
      overshot.position.y = 0; TI.g.position.y = 0; carottier.position.y = 0; couronne.position.x = 0; alesoir.position.x = 0;
    }
    // cliquets de levage (lifting dogs) de l'overshot du catalogue : ils s'écartent sur la tête de la lance du tube en place
    // (ou du tube plein qu'il remonte), puis la tiennent ; vue éclatée : fermés
    if (ovCat && overshot.visible) {
      ovCat.poser((e > 0.001 ? OV_ECART : TI.g.position.x + X_LANCE - glisse - overshot.position.x) / ALLONGE); // (écart en vraie grandeur)
      const ovA = ovCat.groupe.children[0]; // repère de l'overshot du catalogue (vraie grandeur, avant l'agrandissement)
      ovA.updateWorldMatrix(true, false);
      for (const q of plansOv) {
        q.monde.copy(q.local).applyMatrix4(ovA.matrixWorld);
      }
    }
    // couleur des pièces, l'une après l'autre (comme une présentation)
    // (pièces du catalogue : leur vraie couleur, pas de teinte ; leur nom dit ce qu'elles sont)
    const allume = (m, c, on) => { const v = on && !m.userData.catalogue; m.emissive?.set(v ? c : 0x000000); m.emissiveIntensity = v ? 0.3 : 0; };
    const ordre = ['overshot', 'tete', 'interieur', 'exterieur', ...(hautCat ? ['raccords'] : []), 'arrache', 'couronne', 'carotte'];
    // la caméra longe les pièces (longerPieces, coupe-trajet.js) : seules celles qu'elle voit sont nommées ; au début, de
    // loin, les ensembles seulement ; à la fin, toutes. Elles gardent leur vraie couleur (rien d'allumé)
    const tPieces = sq?.c.vue === 'pieces' ? sq.u * (T_PIECES + 1) : tEclat;
    const on = () => false;
    const bout = -L_TUBE, etendue = { // [de, à (unités), place du nom dans la vue : −1 gauche, 1 droite]
      overshot: [X_LANCE - OV_ECART - Math.min(ovHaut, OV_VU), X_LANCE - OV_ECART, 0], tete: [X_LANCE, bout, -0.1], raccords: [xRaccords - 0.6, xRaccords + 0.6, 0],
      exterieur: [bout + 0.5, -1.4, 0.35], interieur: [bout, -1.1, -0.45], carotte: [bout + 0.1, -0.75, -0.05], arrache: [-0.6, -0.3, 0], couronne: [-0.3, 0, 0.3],
    };
    const xNom = (id) => { // place du nom : la pièce, là où la caméra la voit (null : pas dans la vue)
      const [a, b, f] = etendue[id], lo = Math.max(a, cadreP.x - 0.92 * cadreP.demi), hi = Math.min(b, cadreP.x + 0.92 * cadreP.demi);
      return hi - lo > 0.05 ? borne(cadreP.x + f * cadreP.demi, lo + 0.1 * (hi - lo), hi - 0.1 * (hi - lo)) : null;
    };
    const nomme = (id) => eclatee && ordre.includes(id) && e > 0.6 && xNom(id) != null && (cadreP.passe > 0 || !['raccords', 'arrache', 'carotte'].includes(id));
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
    TI.carotte.visible = TV.carotte.visible = cassure.souche.visible = !sansCarotte;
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
      if (!T.g.visible) continue;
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
        e, eclatee, xCarottier: carottier.position.x, xTI: TI.g.position.x, tiVisible: TI.g.visible, lgCarotte: lg,
        xBasCarotte: xBas, pres: sq?.c.vue === 'pres', gros: sq?.gros ?? 0,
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
    mobiles(mob ? dt : 0, mob, [
      ['overshot', overshot.visible && enJeu(0.1, 0.66), overshot.position.x, overshot.position.x - ovHaut, overshot.position.x + ovBouche],
      ['ti', TI.g.visible && enJeu(0, 0.66), TI.g.position.x, TI.g.position.x + X_LANCE, TI.g.position.x],
      ['tv', TV.g.visible && enJeu(0.68, 2), TV.g.position.x, TV.g.position.x + X_LANCE, TV.g.position.x],
      ['tiges', true, carottier.position.x, xCollet, carottier.position.x],
      // haut de la carotte : pendant le forage et quand elle casse (ensuite, elle suit son tube)
      // (cassée : son nom peut se poser n'importe où sur elle, la vue de près ne montre pas son haut)
      ['carotte', TI.g.visible && !sansCarotte && (k == null ? passe > 0.01 : k < 0.12), TI.g.position.x + TI.carotte.position.x, null,
        k != null ? TI.g.position.x + TI.carotte.position.x + TI.carotte.scale.x : null],
    ], k != null);
    // chapitre de l'écart : le tube intérieur qui descend de 2 mm va trop lentement pour être vu « en mouvement » : il est
    // nommé et souligné en orange tant que l'écart se referme
    const basEcart = mob && sq?.ecart && !sq.ecart.tete ? sq.ecart : null;
    if (basEcart && basEcart.w > 0.66 && basEcart.w < 0.92) {
      bougeMob.set('ti', { ids: ['ti'], nom: 'Boîtier et tube intérieur', verbe: 'descendent : écart plus petit', sens: 1, a: xEcart - 0.06, b: xEcart - 0.06, t: horlogeMob });
    } else if (bougeMob.get('ti')?.verbe === 'descendent : écart plus petit') bougeMob.delete('ti'); // (saut en pause hors du chapitre)
    // chapitre de la casse, vu de près : le boîtier d'arrache-carotte s'appuie sur la couronne (k 0,058 à 0,09, à l'œil)
    const appuiVu = mob && sq?.c.vue === 'pres' && k != null && k < 0.1 ? k : null;
    if (appuiVu != null && appuiVu > 0.058 && appuiVu < 0.09) {
      for (const [c, b] of bougeMob) if (c !== 'appui' && b.ids.includes('ti')) bougeMob.delete(c);
      bougeMob.set('appui', { ids: ['ti'], nom: lVue() < 520 ? 'Boîtier (core lifter case)' : 'Boîtier d\'arrache-carotte (core lifter case)', verbe: 's\'appuie sur la couronne', sens: 1, a: TI.g.position.x + xEcart - 0.03, b: TI.g.position.x + xEcart - 0.03, t: horlogeMob }); // (téléphone : nom court)
    } else bougeMob.delete('appui');
    soulignesCoupe = mob ? choisirSoulignes() : [];
    for (const ms of Object.values(MATS_MOB)) for (const m of ms) if (m.userData.lisere) m.userData.lisere.value = 0;
    for (const id of soulignesCoupe) for (const m of MATS_MOB[id]) if (m.userData.lisere) m.userData.lisere.value = LISERE_TRAIT;

    // ----- eau : descend dans les tiges, traverse la tête, descend entre les tubes, passe sous la couronne et remonte le
    // long de la paroi, chargée de boue de roc ; tube vide pompé : elle remplit les tiges et pousse sa tête
    const debit = debitDe(k, f.eau);
    // (temps de l'écoulement : celui de l'image, au plus 1,5 fois le temps réel : simulation accélérée, eau lisible)
    const dv = fluxEau.maj(debit, dt, sautEau), saut0 = sautEau;
    sautEau = false;
    const piston = sq?.eauTiges != null || (k != null && k < 0.86 && TV.g.visible); // tube vide en route : la bille ferme la tête
    const visEau = fluxEau.opacite * (1 - e);
    // eau bleue à flèches : chapitres de la séquence qui expliquent l'eau seulement (voir eauBleue)
    const bleue = !!sq && (piston ? sq.eauTiges != null : (!!sq.ecart && !sq.ecart.tete) || (transparence && sq.c.vue === 'fond')) || (couronneOn && !piston);
    const mEau = piston ? (bleue ? eauPistonBleue : eauPiston) : bleue ? eauBleue : eau;
    for (const m of [eau, eauPiston, eauBleue, eauPistonBleue]) m.visible = m === mEau && visEau > 0.004;
    eauBleueSur.visible = eauBleue.visible && bitPleine < 0.5; // (couronne entière : l'eau reste derrière elle)
    if (visEau > 0.004) {
      const uE = mEau.material.uniforms;
      uE.uPx.value = renderer.getPixelRatio();
      const xP = piston ? TV.g.position.x + X_LANCE - carottier.position.x - 0.005 : 0; // bout de la lance du tube vide
      eauPiston.position.x = eauPistonBleue.position.x = xP;
      // eau bleue du chapitre de l'écart : les flèches gardent le même pas à l'écran (environ 120 px, valeur non validée)
      // aux trois cadrages, et passent au même rythme : de près, elles seraient sinon à 30 cm l'une de l'autre et
      // fileraient trop vite pour être vues. Le pas change pendant que la caméra bouge, flèches effacées.
      let rythme = 1, chev = 1;
      if (mEau === eauBleue) {
        const E = sq?.ecart || { pres: 0, serre: 0 }, etage = E.serre > 0.5 ? 2 : E.pres > 0.5 ? 1 : 0;
        const bouge = (E.pres > 0.02 && E.pres < 0.98) || (E.serre > 0.02 && E.serre < 0.98) || (etage !== etageEcart && etageEcart >= 0);
        chevEcart = etageEcart < 0 ? 1 : chevEcart + ((bouge ? 0 : 1) - chevEcart) * (1 - Math.exp(-dtReel * 8));
        if (etage !== etageEcart && (etageEcart < 0 || chevEcart < 0.1)) {
          const parPx = (2 * 2.8 * dEcart(etage) * Math.max(1, Math.pow(Math.tan(0.52) / tanH, 0.8)) * tanV) / Math.max(1, vue.clientHeight);
          const P = (120 * parPx) / V_EAU;
          uE.uT.value *= P / uE.uPeriode.value;
          uE.uPeriode.value = P;
          etageEcart = etage;
        }
        rythme = (uE.uPeriode.value / 0.3) * 0.7; // (0,7 : un peu plus de 2 flèches par seconde en un point, valeur non validée)
        chev = chevEcart;
      } else etageEcart = -1;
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
      uE.uLoin.value = collet - xP;
    }
    // le même circuit en volume (coupe-eau.js) ; rend : coupe vue de face ? sinon, ou couronne entière, la nappe du plan de
    // coupe passe derrière les pièces qui la cachent
    const deFace = eauFond.maj({
      visible: piston ? 0 : visEau, debit: dv, dt, dtReel, saut: saut0, angle, tours, fore, bleue, verre: transparence, entiere: bitPleine, camera, renderer,
      loin: 1 - (sq?.ecart?.serre ?? 0), xVue: xVueC - carottier.position.x, collet: mEau.material.uniforms.uCollet.value, bout: mEau.material.uniforms.uLoin.value,
    });
    for (const m of [eau, eauPiston, eauBleue, eauPistonBleue, eauBleueSur]) m.material.depthTest = !deFace;

    // [accroche A12] fond du trou, couronne, prise : leur mise à jour à cette image
    etat.debit = debit; etat.bit = bitVue; etat.fente = (sansCarotte && bitVue > 0) !== (coteOuvert < 0); fondTrou.maj(etat); couronneM.maj(etat); prise.maj(etat);

    // ----- vue « Tête » : la tête suit le même cycle (fin de passe, overshot, tube vide), son texte remplace celui du trou
    const vueT = teteOn && !!TT;
    if (vueT) {
      const r = TT.maj({ k, passe, debit, angle, fore, lecon: sq?.lecon ?? null, reglage: sq?.ecart ?? null }, dt, dtReel);
      allumesTete = r.allume;
      bougeTete = r.bouge || bougeTete;
      // leçon des roulements : ce qui tourne avec les tiges, et ce qui ne tourne pas (la vue ne montre pas la rotation)
      infoTete = r.plan === 'lecon0' && (f.rpm || 0) > 30 ? INFO_ROULEMENTS : null;
      const doux = 1 - Math.exp(-dtReel * 1.6);
      // même plan : la caméra suit exactement ce qui bouge (overshot qui descend, tube vide pompé) ; nouveau plan : elle glisse
      if (!Number.isNaN(centreTete) && r.plan === planTete && Number.isFinite(cibleTete)) centreTete += r.centre - cibleTete;
      planTete = r.plan; cibleTete = r.centre;
      centreTete = Number.isNaN(centreTete) ? r.centre : centreTete + (r.centre - centreTete) * doux;
      largeurTete = Number.isNaN(largeurTete) ? r.largeur : largeurTete + (r.largeur - largeurTete) * doux;
      if (r.texte && texte.textContent !== r.texte) texte.textContent = r.texte;
    }

    // ----- ligne de la séquence et texte court : l'étape en cours (séquence : son chapitre ; en direct : d'après l'état
    // du cycle ; vue « Pièces » : la 1re) et l'étiquette du moment (où l'on est dans les tiges, mètres forés, fond)
    const direct = sq ? null : eclatee ? { i: 0, cle: null } : etapeDirecte(k, fore, passe, f.eau, vueT ? planTete : null);
    const cleEtape = !sq && descente ? (descente.sens > 0 ? 'descente' : 'remontee') : direct?.cle ?? null;
    const xIci = descente ? xD : sq?.objX;
    const nIci = xIci != null ? Math.min(nTiges, trou.tige(xIci)) : 0;
    const etq = xIci != null ? `${sous(xIci)} m · ${nIci >= 1 ? `tige ${nIci}/${nTiges}` : 'carottier'}`
      : (sq ? sq.c.vue === 'pieces' : eclatee) ? ''
        : (sq ? !!sq.c.passe : fore) ? `${fmt(passe * L_TUBE_M)} / ${fmt(L_TUBE_M)} m forés`
          : sq?.c.vue === 'collet' ? 'Au collet' : `Fond : ${fmt(prof, 1)} m`;
    majEtape(sq ? seq.i : direct.i, cleEtape, etq);

    // ----- cadran de pression d'eau, sans chiffres : l'aiguille monte quand le tube intérieur est plein (la carotte
    // ferme la soupape) ; saut de pression quand le tube vide se pose, puis elle retombe quand la bille passe la bague
    // indicatrice. Pendant ces moments (et le pompage du tube vide), le cadran est mis en avant avec sa courbe.
    const P = pressionDe(k, passe, debit), psi = P.psi;
    psiEau = psi; debitEau = debit;
    const haute = psi > PSI_EAU * 1.25 || P.ferme > 0.02;
    const etatEau = psi < 1 ? 'Pompe arrêtée' : psi > PSI_CADRAN * 0.78 ? 'Haute : arrêter la passe'
      : P.ferme > 0.02 ? 'Monte ↑' : P.retombe ? 'Retombe ↓ : posé' : P.pic > 0.02 ? 'Coup de pression ↑'
        : piston ? 'Pompage : normale' : 'Normale';
    cadranA('pression', psi / PSI_CADRAN, 1, etatEau, haute);
    const iTrace = sq ? (seq.i === I_PLEIN || seq.i === I_POMPE || seq.i === I_POSE ? seq.i : null) : null;
    cadranTrace(iTrace, sq?.u ?? 0);
    if (!sq) cadrans.pression.el.classList.toggle('focus', P.ferme > 0.02 || P.pic > 0.02);

    // cadrage de base : le fond du trou ; vue éclatée : caméra reculée et remontée vers les pièces écartées ;
    // descente : de près le long du trou, puis on rejoint le cadrage du fond. L'exploration s'ajoute par-dessus.
    if (e > 0.001) { // vue « Pièces » : tout le carottier assemblé, du haut de l'overshot à la couronne, au milieu du cadre
      const x0 = X_LANCE - OV_ECART - Math.min(ovHaut, OV_VU) - 0.1, x1 = 0.12;
      const pres = 1.05 * base.hv * tanR / tanV / 2; // demi-largeur vue, de près
      const q = longerPieces(tPieces, T_PIECES, x0, x1, pres, vue.clientWidth < 760); // tout, puis de près le long des pièces, puis tout (coupe-trajet.js)
      const dP = Math.exp(mixage(Math.log(pres / tanR), Math.log((x1 - x0 + 1.5) / 2 / tanR), q.large));
      cadreP.x = q.x; cadreP.demi = dP * tanR; cadreP.passe = q.passe;
      _v.set(q.x, 0, 0).applyMatrix4(tout.matrixWorld); // (le trou penche : place prise le long de son axe)
      _c.set(0.035 * dP, 0.2 * dP, dP).add(_v);
      _c.lerpVectors(cam0, _c, e); _v.lerpVectors(vise0, _v, e);
    } else { _c.copy(cam0); _v.copy(vise0); }
    // objectif de la caméra : long pour la vue de base et la vue « Pièces » (presque à plat : les 30 unités du carottier ne
    // se déforment pas dans une fenêtre très large), 1 pour les trajets
    let zoomVoulu = Z_BASE;
    if (descente) {
      // (partie abrégée : la caméra recule, les tiges passent moins vite à l'écran)
      const dD = 1.25 + 1.6 * lisse((trou.xA + 6 - xD) / 12) * lisse((xD - trou.xC + 6) / 12) * (trou.sautees ? 1 : 0);
      _p.set(xD + 0.4 * dD, 0.25 * dD, 2.8 * dD).applyMatrix4(tout.matrixWorld);
      _q.set(xD, 0, 0).applyMatrix4(tout.matrixWorld);
      // descente : on rejoint le cadrage du fond à la fin ; remontée : on le quitte au début
      const w = descente.sens > 0 ? lisse((uD - 0.7) / 0.3) : 1 - lisse(uD / 0.3);
      _c.copy(_p).lerp(cam0, w);
      _v.copy(_q).lerp(vise0, w);
      zoomVoulu = mixage(1, Z_BASE, w);
    } else if (sq?.cam) { // séquence : caméra le long du trou (d : distance relative ; 1 : comme la descente)
      // vue étroite (téléphone debout) : un peu plus loin, pour garder presque la même longueur de trou à l'écran
      const d = sq.cam.d * mixage(Math.max(1, Math.pow(Math.tan(0.52) / tanH, 0.8)), 1, sq.cam.reel || 0); // (reel : largeur déjà comptée)
      const y = sq.cam.y || 0; // hauteur visée (0 : l'axe du trou)
      // face : 0 de biais (comme la descente) → 1 bien de face, coupe à plat : l'écart se lit comme sur un dessin (même
      // à peine de biais, le dessous du boîtier d'arrache-carotte, éclairé, se voyait dans l'écart et le cachait)
      const ob = 1 - (sq.cam.face || 0);
      zoomVoulu = sq.cam.zoom || 1; // objectif plus long : la caméra recule d'autant (même largeur vue, moins de perspective)
      _p.set(xD + 0.4 * d * ob, y + 0.25 * d * ob, 2.8 * d).applyMatrix4(tout.matrixWorld);
      _q.set(xD, y, 0).applyMatrix4(tout.matrixWorld);
      const lg = sq.cam.large || 0; // part du cadrage de base (tout le carottier)
      _c.lerpVectors(_p, cam0, lg); _v.lerpVectors(_q, vise0, lg);
      zoomVoulu = mixage(zoomVoulu, Z_BASE, lg);
    }
    _c.sub(_v).multiplyScalar(zoomVoulu).add(_v);
    if (bitVue > 0 && !vueT) { // couronne de près : de trois quarts devant la face de coupe ; ouverte : plus de côté ; de face : dans l'axe
      const etroit = Math.max(1, Math.pow(Math.tan(0.52) / tanH, 0.8)), o = couronneOn ? 1 - bitPleine : 0, a = lisse(kFace), xB = carottier.position.x;
      const v3 = (e, ou, fa) => mixage(mixage(e, ou, o), fa, a); // entière, ouverte, de face (cadrages à l'œil)
      _q.set(xB - v3(0.17, 0.42, 0), 0, 0).applyMatrix4(tout.matrixWorld);
      _p.copy(_q).add(_n.set(v3(0.7, 0.36, 1), v3(0.2, 0.16, 0), v3(0.68, 0.92, 0.001)).normalize().applyQuaternion(tout.quaternion).multiplyScalar(v3(2.75 * K_TROU * etroit, 2.4 * K_TROU * etroit, (R.trou * 1.5) / (0.8 * Math.min(tanH, tanV)))));
      _c.lerp(_p, bitVue); _v.lerp(_q, bitVue); zoomVoulu = mixage(zoomVoulu, 1.5, bitVue);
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
      if (tr.t === 0) { const l = _v.distanceTo(tr.v); tr.ok = !vueT && !tr.tete && l < 32; tr.T = l > 4 ? 1.8 : 0.9; }
      tr.t += dtReel;
      const w = lisse(tr.t / tr.T);
      if (tr.ok && w < 1) { _c.lerpVectors(tr.c, _c, w); _v.lerpVectors(tr.v, _v, w); zoomVoulu = Math.exp(mixage(Math.log(tr.zoom || 1), Math.log(zoomVoulu), w)); } else seq.tr = null;
    }
    camPrec.c.copy(_c); camPrec.v.copy(_v); camPrec.tete = vueT; camPrec.zoom = zoomVoulu;
    if (Math.abs(camera.zoom - zoomVoulu) > 1e-4) { camera.zoom = zoomVoulu; camera.updateProjectionMatrix(); }
    poserCamera(_c, _v, dtReel);
    if (ombres && !vueT) suivreOmbre(e);
    majRegle(vueT, (e > 0.5 ? 1 : passe) * L_TUBE, xIci, nTiges, sq?.c.vue === 'pres' || (!!sq?.ecart && !sq.ecart.tete)); // (de tout près sur le bas : pas de règle, elle couvrirait les pièces)
    if (descente && uD >= 1) {
      const sens = descente.sens;
      prochainSens = -sens;
      descendre(false);
      if (sens < 0) auCollet?.('arrivee'); // arrivé au collet : la vue principale montre la place de travail
    }
    montrerRalenti(!!sq?.lent);
    // fondu enchaîné : la coupe passe à la vue « Tête » (autre scène) ou l'inverse : l'image d'avant s'efface
    const sceneVue = vueT ? 'tete' : 'trou';
    if (fondu.de && fondu.de !== sceneVue) commencerFondu(); else avancerFondu(dtReel);
    fondu.de = sceneVue;
    // trait orange (coupe et vue « Tête »), traits de contour et hachures des coupes : même largeur et même pas à l'écran,
    // quelle que soit la finesse du rendu
    const pr = renderer.getPixelRatio();
    PX_CSS.value = pr;
    LARGEUR_TRAIT.value = TRAIT_PX * pr;
    VERRE.value = transparence ? 1 : 0;
    planDedans.constant = transparence ? 100 : 0;
    planPrise.constant = (transparence && !sansCarotte) || bitEntiere ? 100 : 0;
    planBoitier.constant = bitEntiere ? 100 : 0; planBoitier.normal.copy(planCoupe.normal);
    lampeFace.intensity = 2.4 * bitVue;
    reperesBit.maj({ pres: vueT ? 0 : bitVue, face: lisse(kFace), pleine: bitPleine, carotte: !sansCarotte && k == null, coupe: fore && (f.rpm || 0) > 30, x: carottier.position.x });
    FORCE_HACHURES.value = transparence ? 0 : 1;
    if (vueT) { TT.transparence(transparence); TT.sansCarotte(sansCarotte); } else verre.maj(transparence && !bitNette);
    if (!vueT) contours.maj(renderer); // contours des sections du bas (recalculés si la pièce a tourné)
    if (couronneOn && bitPleine < 0.01) contours.objets[0].visible = contours.objets[1].visible; // couronne ouverte : tranches bordées d'un trait fin
    if (vueT) TT.rendre(() => renderer.render(TT.scene, camera)); else renderer.render(scene, camera);

    // noms des pièces qui bougent (coupe du trou), et la rotation des tiges pendant le forage
    calqueBouge.hidden = !mob;
    if (!mob && calqueBouge.childElementCount) calqueBouge.replaceChildren();
    if (mob) {
      // trait jusqu'à la paroi du tube extérieur (tiges), du tube intérieur, ou jusqu'à l'axe (carotte, overshot)
      const yMob = (ids) => (ids.includes('tiges') ? (R.extI + R.extD) / 2 : ids.includes('carotte') || ids.includes('overshot') ? 0 : (R.intI + R.intD) / 2);
      const items = [...bougeMob.values()].map((b) => ({ nom: b.nom, verbe: b.verbe, x: borne(xVueC, b.a, b.b), y: yMob(b.ids), sens: b.sens }));
      if (bitVue > 0.6) {
        nommerCouronne(items, (f.rpm || 0) > 30 && k == null, fore);
      } else if ((f.rpm || 0) > 30 && k == null && !basEcart) items.push({ nom: 'Tiges et couronne (rods, bit)', verbe: 'tournent', x: borne(xVueC - (sq?.cam?.noms ? 0.35 : 0), xCollet, -0.1), y: (R.extI + R.extD) / 2, rot: true }); // (sur la paroi du tube extérieur : la carotte, elle, ne tourne pas)
      // séquence, vue de près du fond : la pièce dont on parle (sans mouvement propre)
      // chapitre de l'écart, bas du carottier : les pièces dont on parle et le chemin de l'eau (de loin, puis de près sur
      // l'écart ; ancres dans le repère du trou, à l'œil)
      if (basEcart) {
        // (quatre noms au plus à la fois, écartés le long du trou ; de près, posés juste au-dessus de leur pièce)
        const xB = xEcart + TI.g.position.x, yT = (R.intD + R.extI) / 2, yB = (R.carotte * 1.02 + R.intD * 0.98) / 2;
        if (basEcart.pres < 0.5) {
          items.push({ nom: 'Eau (drilling fluid)', verbe: 'descend entre les tubes', x: -1.05, y: yT, info: true });
          items.push({ nom: 'Boîtier d\'arrache-carotte (core lifter case)', verbe: '', x: xB - 0.3, y: yB, info: true });
          items.push({ nom: 'Couronne (bit)', verbe: 'au fond', x: -0.12, y: R.trou * 0.9, info: true });
        } else if (basEcart.serre < 0.5) {
          // (bas allongé : de côté, on voit l'alésoir (reaming shell) autour du boîtier ; le tube extérieur est plus haut)
          items.push({ nom: 'Alésoir (reaming shell)', verbe: '', x: xB - 0.5, y: (R.extI + R.trou) / 2, info: true, ici: 16 });
          items.push({ nom: 'Tube intérieur (inner tube)', verbe: '', x: xB - 0.68, y: (R.intI + R.intD) / 2, info: true, ici: 16 });
          items.push({ nom: 'Boîtier d\'arrache-carotte (core lifter case)', verbe: '', x: xB - 0.22, y: yB, info: true, ici: 16 });
          items.push({ nom: 'Couronne (bit)', verbe: '', x: -0.08, y: R.trou * 0.93, info: true, ici: 16 });
        } else {
          if (!bougeMob.has('ti')) items.push({ nom: 'Boîtier d\'arrache-carotte (core lifter case)', verbe: '', x: xB - 0.06, y: yB, info: true, ici: 16 });
          items.push({ nom: 'Couronne (bit)', verbe: 'épaulement intérieur', x: xEcart + (ecartEau + 0.008) * ALLONGE, y: yT, info: true, ici: 16 });
        }
      }
      // [accroche A13] (nom de main, posé sur l'arrache-carotte du bas allongé ; ancreNom de coupe-prise.js non utilisé)
      if (sq?.c.vue === 'pres' && !bougeMob.has('appui')) items.push({ nom: 'Arrache-carotte (core lifter)', verbe: casse > 0.5 ? 'a serré et cassé la carotte' : 'serre la carotte', x: TI.g.position.x + xEcart - 0.03 * ALLONGE, y: (R.carotte + R.intD) / 2, info: true }); // (sur l'arrache-carotte, bas allongé)
      // de près au fond (chapitre de l'écart, de côté et de tout près ; cassure de la carotte) : les autres pièces du bas
      // du carottier, nommées seulement s'il reste une place libre, sans cacher l'écart ni sa cote
      const libres = [];
      if ((basEcart && basEcart.pres >= 0.5) || sq?.cam?.noms || (!sq && !descente && !bitVue && basVuDePres())) {
        nommerBas(items);
        const rc = rectCoteEcart(basEcart && basEcart.pres > 0.6);
        if (rc) libres.push(rc);
      }
      if (couronneOn) libres.push(rectDans(bCadrages)); // (aucun nom sous les boutons)
      libres.push(...regle.visibles().map(rectDans)); // ni sur la règle
      nommerBouge(items, trajet ? 40 : 12, libres);
    }
    // cote orange de l'écart (de côté et de près) : entre le bas du boîtier et l'épaulement intérieur de la couronne
    if (mob && basEcart && basEcart.pres > 0.6) coterEcart(xEcart + TI.g.position.x, xEcart + ecartEau * ALLONGE + carottier.position.x, 0.98 * R.intD, basEcart.ferme > 0.0005 ? 'écart plus petit' : 'écart');
    else if (appuiVu != null && appuiVu < 0.06) coterEcart(xEcart + TI.g.position.x, xEcart + ecartEau * ALLONGE + carottier.position.x, 0.98 * R.intD, appuiVu < 0.025 ? 'écart' : 'écart qui se ferme'); // (casse : avant l'appui)
    else coterEcart(null);
    // repères de profondeur et numéros des tiges pendant les trajets (descente, remontée, séquence), posés après les noms
    // des pièces qui bougent pour s'en écarter
    // (et, sur la carotte qui remonte, ses mètres : 1, 2, 3 m)
    const monte = mob && TI.g.visible && !sansCarotte && (k >= 0.42 && k < 0.68) ? passe : 0;
    if (trajet || monte) reperesProf(prof, nTiges, trajet ? xD : xFin, mob ? rectsNoms : [], (_sph.radius * tanR) / camera.zoom, monte);
    else if (calqueProf.childElementCount) calqueProf.replaceChildren();

    // noms des pièces de la tête dont on parle ; s'ils se chevauchent, on les étage (trait jusqu'à la pièce)
    nomsTete.classList.toggle('visibles', vueT);
    if (vueT) nommerTete();

    // noms des pièces (vue éclatée)
    noms.classList.toggle('visibles', eclatee && e > 0.6);
    if (eclatee && e > 0.6) {
      // pièces assemblées sur un même axe : noms au-dessus (haut) ou au-dessous du carottier, avec un trait jusqu'à la
      // pièce (r : rayon de la pièce, où le trait la touche) ; un nom qui chevaucherait un autre du même côté monte (ou
      // descend) d'un rang. Vue étroite (téléphone) : noms plus petits.
      const l = lVue(), h = hVue(), petit = l < 760;
      const liste = [];
      const place = (id, r, haut) => {
        const s = etiquettes[id], sg = haut ? 1 : -1, obj = tout, x = nomme(id) ? xNom(id) : null;
        s.style.visibility = x == null ? 'hidden' : ''; // (pièce hors de la vue : pas de nom)
        if (x == null) return;
        obj.localToWorld(_q.set(x, sg * r, 0)).project(camera); // bord de la pièce
        obj.localToWorld(_p.set(x, sg * R.trou * 1.15, 0)).project(camera); // un peu plus loin que le bord du trou
        s.classList.toggle('serre', petit);
        s.classList.toggle('bas', !haut);
        s.classList.add('allume');
        // le nom part de son trait du côté où le carottier, qui penche, s'éloigne de lui (g : vers la gauche)
        const xa = ((_q.x + 1) / 2) * l, w = s.offsetWidth, g = haut ? regleSens < 0 : regleSens > 0;
        liste.push({ s, haut, g, xa, ya: ((1 - _q.y) / 2) * h, yb: ((1 - _p.y) / 2) * h, w, px: Math.max(14, Math.min(l - w - 2, g ? xa - w + 9 : xa - 6)) }); // (marge du nom : −10 px)
      };
      tout.updateMatrixWorld(true);
      place('overshot', R.intD * 0.6, false);
      place('tete', R.intD * 0.6, false);
      place('raccords', R.extD, true);
      place('exterieur', R.extD, true);
      place('interieur', R.intD, false);
      place('carotte', R.carotte * 0.6, true);
      place('arrache', R.intD, false);
      place('couronne', R.trou, true);
      // (boîtes comparées à leur vraie place : le trou penche, deux noms du même rang n'ont pas la même hauteur ; un nom ne
      // couvre pas non plus le trait d'un autre)
      const RANG = petit ? 20 : 26, H_NOM = petit ? 18 : 22, faits = regle.visibles().map((o) => ({ boite: rectDans(o), trait: rectDans(o) }));
      // de droite à gauche : un nom part de son trait vers la droite, le trait du suivant, plus à gauche, ne le traverse pas
      // (noms qui partent vers la gauche : l'inverse)
      for (const n of liste.sort((a, b) => a.g - b.g || (a.g ? a.xa - b.xa : b.xa - a.xa))) {
        const sg = n.haut ? -1 : 1;
        const touche = (p, q) => p.x0 < q.x1 + 4 && q.x0 < p.x1 + 4 && p.y0 < q.y1 + 2 && q.y0 < p.y1 + 2;
        let py = 0, boite = null, trait = null, repli = null; // repli : place libre, mais un trait croise un nom
        for (let rang = 0; rang < 7; rang++) {
          py = Math.max(28, Math.min(h - 30, n.yb + sg * (8 + rang * RANG)));
          boite = n.haut ? { x0: n.px, x1: n.px + n.w, y0: py - H_NOM, y1: py } : { x0: n.px, x1: n.px + n.w, y0: py + 8, y1: py + 8 + H_NOM };
          trait = n.haut ? { x0: n.xa - 1, x1: n.xa + 1, y0: py, y1: n.ya } : { x0: n.xa - 1, x1: n.xa + 1, y0: n.ya, y1: py + 8 };
          if (!faits.some((f) => touche(boite, f.boite))) {
            if (!faits.some((f) => touche(boite, f.trait) || touche(trait, f.boite))) { repli = null; break; }
            repli ||= { py, boite, trait };
          }
        }
        if (repli) ({ py, boite, trait } = repli);
        faits.push({ boite, trait });
        n.s.style.setProperty('--l', `${Math.max(4, Math.round(Math.abs(n.ya - py) - (n.haut ? 0 : 8)))}px`);
        n.s.style.setProperty('--dx', `${Math.round(n.xa - n.px - 6)}px`);
        n.s.style.transform = `translate(${Math.round(n.px)}px, ${Math.round(py)}px)`;
      }
    }
  }
  function mixage(a, b, k) { return a + (b - a) * k; }
  /** Marque « Ralenti » (séquence, moment clé), en haut à gauche de la vue ; on ne touche au document que si ça change. */
  let ralentiVu = false;
  const rectRalenti = () => rectDans(marqueRalenti);
  const gesteVu = () => !panneau.classList.contains('explore');
  const rectGeste = () => rectDans(aideGeste);
  function montrerRalenti(on) { if (on !== ralentiVu) { ralentiVu = on; marqueRalenti.classList.toggle('visible', on); } }
  /** Fondu enchaîné (T_FONDU) quand la scène rendue change (coupe ↔ vue « Tête », séquence ou bouton « Tête ») : le
   *  canevas garde sa dernière image (preserveDrawingBuffer) ; on la copie dans le voile posé dessus, en pixels CSS
   *  (léger sur téléphone), puis le voile s'efface. fondu.fige : avance figée (essais, captures). */
  const T_FONDU = 0.5; // s (valeur non validée)
  const fondu = { de: null, t: 0, fige: null };
  function commencerFondu() {
    const l = vue.clientWidth, h = vue.clientHeight;
    if (!l || !h || !toileRendu.width) return;
    if (voile.width !== l || voile.height !== h) { voile.width = l; voile.height = h; }
    const cx = voile.getContext('2d');
    cx.clearRect(0, 0, l, h);
    cx.drawImage(toileRendu, 0, 0, l, h);
    fondu.t = 0;
    voile.hidden = false;
    avancerFondu(0);
  }
  function avancerFondu(dtR) {
    if (voile.hidden) return;
    fondu.t += dtR;
    const p = fondu.fige ?? fondu.t / T_FONDU;
    if (p >= 1) { voile.hidden = true; return; }
    voile.style.opacity = (1 - lisse(p)).toFixed(3);
  }
  const visibleDans = (o) => { for (let p = o; p; p = p.parent) if (!p.visible) return false; return true; };
  let sensNomsTete = 1; // ordre de pose des noms de la vue « Tête » gardé d'une image à l'autre (1 : de gauche à droite)
  /** Vue « Tête » : place un nom comme placerNom (y : ancre voulue, bas : sous le dessin), sans chevaucher les noms
   *  posés (rects) ; de plus, si possible, sa boîte ne couvre aucun trait posé (traits : { x, y0, y1 }) et son trait
   *  (de x = xT jusqu'à la pièce, en yP) ne traverse aucun nom posé (sur téléphone, les noms longs prennent presque toute
   *  la largeur et s'étagent). On cherche d'abord en s'écartant du dessin (un nom posé sur le dessin cache les pièces).
   *  Coût d'une place : sur le dessin, 10 + 6 par cran de plus ; trait qui traverse un nom ou boîte sur un trait : 4 ;
   *  loin du dessin : 0,2 par cran. Rend { ay : ancre de la place la moins chère, cout } ; ajoute la boîte et le trait
   *  aux listes. */
  function placerNomTete(rects, traits, px, w, y, bas, h, xT, yP) {
    const x0 = px - 10, x1 = px - 10 + w;
    const boite = (yy) => (bas ? [yy + 8, yy + 28] : [yy - 26, yy - 6]);
    const trait = (yy) => (bas ? [yP, yy + 8] : [yy - 6, yP]);
    const dans = (yy) => { const [a, b] = boite(yy); return a >= 2 && b <= h - 2; };
    const libre = (yy) => { const [a, b] = boite(yy); return rects.every((r) => x1 + 6 <= r.x0 || x0 >= r.x1 + 6 || a >= r.y1 + 4 || b + 4 <= r.y0); };
    const net = (yy) => {
      const [a, b] = boite(yy), [t0, t1] = trait(yy);
      return traits.every((t) => t.x < x0 - 3 || t.x > x1 + 3 || t.y1 <= a || t.y0 >= b)
        && rects.every((r) => xT < r.x0 - 3 || xT > r.x1 + 3 || r.y1 <= t0 || r.y0 >= t1);
    };
    const pas = bas ? 25 : -25;
    // places : crans de 25 px de part et d'autre de l'ancre, et tout contre chaque nom posé (dessus, dessous : les noms
    // s'empilent serrés même si leurs ancres diffèrent de quelques pixels)
    const places = [...Array.from({ length: 9 }, (_, i) => y + i * pas), ...Array.from({ length: 8 }, (_, i) => y - (i + 1) * pas)];
    for (const r of rects) places.push(bas ? r.y1 - 4 : r.y0 + 2, bas ? r.y0 - 32 : r.y1 + 30);
    let pris = y, cout = 60;
    for (const yy of places) {
      const d = (yy - y) * Math.sign(pas); // > 0 : en s'écartant du dessin
      const c = d >= 0 ? 0.2 * (d / 25) : 4 + 6 * (-d / 25);
      if (c >= cout || !dans(yy) || !libre(yy)) continue;
      const t = c + (net(yy) ? 0 : 4);
      if (t < cout) { pris = yy; cout = t; }
    }
    const [a, b] = boite(pris), [t0, t1] = trait(pris);
    rects.push({ x0, x1, y0: a, y1: b });
    traits.push({ x: xT, y0: Math.min(t0, t1), y1: Math.max(t0, t1) });
    return { ay: pris, cout };
  }
  /** Noms des pièces dont on parle, posés au bord du dessin (au-dessus des tiges ou au-dessous), avec un trait jusqu'à
   *  la pièce ; s'ils se chevauchent, ils s'étagent. */
  function nommerTete() {
    const l = lVue(), h = hVue();
    groupeTete.updateMatrixWorld(true);
    const vus = [], groupes = new Map(); // ensemble qui bouge d'un bloc → la pièce qui en porte le nom
    for (const t of etTete) {
      const b = bougeTete.get(t.id);
      if (!(b || allumesTete.has(t.id) || infoTete?.[t.id]) || !visibleDans(t.obj)) continue;
      t.obj.localToWorld(_v.copy(t.p));
      if (b) TT.groupe.localToWorld(TT.groupe.worldToLocal(_f1.copy(_v)).add(_f2.set(b.dx, b.dy, 0).multiplyScalar(0.004))).project(camera);
      TT.groupe.worldToLocal(_q.copy(_v)); // même x, au bord du dessin
      _q.set(_q.x, (t.bas ? -1 : 1) * TT.cadre.demi * 1.08, 0);
      TT.groupe.localToWorld(_q).project(camera);
      _v.project(camera);
      if (_v.z > 1 || _v.x < -1.1 || _v.x > 1.1) continue;
      const v = {
        t, b, x: ((_v.x + 1) / 2) * l, y: ((1 - _v.y) / 2) * h, yBord: ((1 - _q.y) / 2) * h, w: 0,
        ang: b ? (Math.atan2(-(_f1.y - _v.y) * h, (_f1.x - _v.x) * l) * 180) / Math.PI : 0,
      };
      if (b?.groupe) { // ensemble : un seul nom, sur une de ses pièces (choisie plus bas)
        const d = Math.abs(_v.x) + 0.5 * Math.abs(_v.y);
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
      cands.sort((a, b) => priorite(a.v.t.id) - priorite(b.v.t.id) || a.d - b.d);
      vus.push((cands.find((c) => seuls.every((x) => Math.abs(x - c.v.x) > 80)) || cands[0]).v);
    }
    const montres = new Set(vus.map((v) => v.t));
    for (const t of etTete) if (!montres.has(t)) t.el.classList.remove('allume', 'bouge');
    for (const v of vus) {
      const { t, b } = v, info = b ? null : infoTete?.[t.id];
      t.el.classList.add('allume');
      t.el.classList.toggle('bouge', !!b || !!info?.rot);
      t.el.classList.toggle('info', !!info && !info.rot);
      const nom = b?.groupe || info?.nom || t.nom, verbe = b ? b.verbe : info ? info.verbe : '';
      if (nom !== t.nomVu) { t.nomVu = nom; t.elNom.textContent = nom; }
      if (verbe !== t.verbeVu) { t.verbeVu = verbe; t.elVerbe.textContent = verbe; }
      const icone = info?.rot ? 'rot' : 'fl';
      if (t.icone !== icone) { t.icone = icone; t.elFl.innerHTML = info?.rot ? TOURNE : FLECHE; t.angle = NaN; t.elFl.style.transform = ''; }
      if (b && !(Math.abs(v.ang - t.angle) <= 1)) { t.angle = v.ang; t.elFl.style.transform = `rotate(${Math.round(v.ang)}deg)`; }
      v.w = t.el.offsetWidth;
      // nom plus large que la vue (téléphone debout) : en plus petit, sinon il sort du cadre
      const serre = v.w > l - 14 || (t.el.classList.contains('serre') && v.w > l * 0.8);
      if (serre !== t.el.classList.contains('serre')) { t.el.classList.toggle('serre', serre); v.w = t.el.offsetWidth; }
    }
    // pièces soulignées d'un trait orange : une ou deux au plus, parmi celles qui bougent et dont le nom est montré ;
    // d'abord celles dont parle l'explication, puis celles qui bougent seules (pas d'un bloc), puis les plus près du
    // milieu. Un bloc qui bouge (tiges, tête et tube) : seulement la pièce qui porte son nom, si l'explication en parle.
    // Les autres gardent leur couleur.
    const rang = (v) => (allumesTete.has(v.t.id) ? 2 : 0) + (v.b.groupe ? 0 : 1);
    TT.souligner(vus.filter((v) => v.b && TT.soulignable(v.t.id) && (!v.b.groupe || allumesTete.has(v.t.id)))
      .sort((a, b) => rang(b) - rang(a) || priorite(a.t.id) - priorite(b.t.id) || Math.abs(a.x - l / 2) - Math.abs(b.x - l / 2))
      .slice(0, MAX_SOULIGNES).map((v) => v.t.id));
    const fixes = []; // le bouton « Tête entière » s'il est là, la marque « Ralenti » : aucun nom dessus
    if (!bEntiere.hidden) {
      fixes.push(rectDans(bEntiere));
    }
    if (ralentiVu) fixes.push(rectRalenti());
    fixes.push(...regle.visibles().map(rectDans));
    if (gesteVu()) fixes.push(rectGeste());
    // Noms posés un à un, dans deux ordres : de gauche à droite (comme avant), et de droite à gauche (le nom posé plus
    // loin du dessin a son trait à gauche des noms posés plus près, puisqu'un nom part de son trait vers la droite : son
    // trait ne les traverse pas). On garde l'ordre qui pose le moins de noms sur le dessin, puis le moins de traits qui
    // traversent un nom (coût de placerNomTete) ; l'ordre d'avant reste tant que l'autre n'est pas nettement meilleur
    // (les noms ne sautent pas d'une image à l'autre).
    const essais = [];
    for (const sens of [sensNomsTete, -sensNomsTete]) {
      const rects = [...fixes], traits = [], places = [];
      let cout = 0;
      for (const v of [...vus].sort((a, b) => sens * (a.x - b.x))) {
        const px = Math.max(10, Math.min(l - v.w + 2, v.x));
        // ancre du nom : au-dessus du bord haut (le nom finit 7 px au-dessus) ou au-dessous du bord bas (8 px dessous)
        const r = v.t.bas ? placerNomTete(rects, traits, px, v.w, Math.min(h - 30, Math.max(v.y, v.yBord)), true, h, v.x, v.y)
          : placerNomTete(rects, traits, px, v.w, Math.max(28, Math.min(v.y, v.yBord)), false, h, v.x, v.y);
        cout += r.cout;
        places.push({ v, px, ay: r.ay });
      }
      essais.push({ sens, cout, places });
    }
    const mieux = essais[1].cout < essais[0].cout - 1 ? essais[1] : essais[0];
    sensNomsTete = mieux.sens;
    for (const { v, px, ay } of mieux.places) {
      const long = Math.max(4, v.t.bas ? ay + 8 - v.y : v.y - ay + 7);
      v.t.el.style.setProperty('--l', `${long}px`);
      // s'il faut quand même croiser : le trait le plus long passe sous les noms plus près du dessin
      v.t.el.style.zIndex = String(Math.max(1, 999 - Math.round(long)));
      v.t.el.style.setProperty('--dx', `${Math.round(v.x - px)}px`);
      v.t.el.style.transform = `translate(${px}px, ${ay}px)`;
    }
  }
  /** Repères pendant la descente et la remontée, sur la paroi coupée : collet, profondeur (chaque mètre, ou tous les
   *  10 m dans un trou de plus de 30 m), fond du trou ; au-dessus du trou, numéro de chaque tige près de la caméra (1 : la
   *  première vissée sur le carottier). Ils restent dans la vue et ne touchent ni les noms des pièces qui bougent, ni
   *  leurs traits (noms : boîtes et traits de nommerBouge), ni un autre repère (placerRepere). */
  function reperesProf(prof, nTiges, xCam, noms = [], portee = 6, carotte = 0) {
    const l = lVue(), h = hVue(), vus = [];
    // (places dans le trou montré, coupe-trajet.js ; rien dans la partie abrégée ; portee : demi-largeur vue, unités)
    vus.push([trou.collet, 'Collet', '', -1]);
    for (let m = 1; m <= Math.round(carotte * L_TUBE_M); m++) vus.push([TI.g.position.x - m * ALLONGE, m > 1 ? `${m} m de carotte` : '1 m', 'tige carotte', 1]);
    for (const [x, m] of trou.metres(xCam, portee, prof)) vus.push([x, `${m} m`, '', -1]);
    vus.push([0, `Fond ${fmt(prof)} m`, 'fond', -1]);
    for (const [x, n] of trou.tiges(xCam, portee, nTiges)) vus.push([x, `Tige ${n}`, 'tige', 1]);
    const pris = [...noms];
    let k = 0;
    for (const [x, txt, cl, cote] of vus) {
      // un numéro de tige peut se poser ailleurs que le milieu de sa tige : il glisse le long d'elle pour laisser passer un
      // nom (ou pour entrer dans la vue) ; un repère de profondeur reste à sa place
      let s = null, place = null, ax = 0, ay = 0;
      for (const d of cl === 'tige' ? GLISSE_TIGE : [0]) {
        _p.set(x + d, cote * (R.trou + 0.02), 0).applyMatrix4(tout.matrixWorld).project(camera); // bord du trou, sur la tranche
        ax = ((_p.x + 1) / 2) * l; ay = ((1 - _p.y) / 2) * h;
        if (_p.z > 1 || ax < 2 || ax > l - 2 || ay < 2 || ay > h - 2) continue; // ancre hors de la vue
        s ||= calqueProf.children[k] || calqueProf.appendChild(document.createElement('span'));
        if (s.textContent !== txt || s.className !== cl) { // taille mesurée seulement quand le texte change
          s.textContent = txt;
          s.className = cl;
          s.dataset.w = s.offsetWidth; s.dataset.h = s.offsetHeight;
        }
        place = placerRepere(pris, ax, ay, +s.dataset.w, +s.dataset.h, cote > 0, l, h);
        if (place) break;
      }
      if (!place) continue; // pas de place libre : pas montré (le span sert au repère suivant)
      k++;
      s.style.setProperty('--l', `${place.lg}px`);
      s.style.setProperty('--dx', `${place.dx}px`);
      s.toggleAttribute('data-decale', place.dx > 3); // trait au milieu de la boîte : pas de bord de couleur à gauche
      s.style.transform = `translate(${ax}px, ${ay}px)`;
    }
    while (calqueProf.children.length > k) calqueProf.lastChild.remove();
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

  return { // [accroche A14]
    panneau,
    get ouvert() { return ouvert; },
    /** Mesures du rendu à la dernière image (essais, budgets des chantiers) : programmes, textures, géométries, appels de
     *  dessin, triangles ; null avant la première ouverture. */
    get mesures() {
      if (!renderer) return null;
      const i = renderer.info;
      return { programmes: i.programs?.length ?? 0, textures: i.memory.textures, geometries: i.memory.geometries, appels: i.render.calls, triangles: i.render.triangles };
    },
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
        noms: etTete.filter((t) => t.el.classList.contains('allume')).map((t) => ({ id: t.id, nom: t.elNom.textContent, bouge: t.el.classList.contains('bouge'), place: t.el.style.transform, trait: t.el.style.getPropertyValue('--l') })),
      };
    },
    /** Coupe du trou : ensembles soulignés d'un trait orange à cette image (essais). */
    get soulignesCoupe() { return [...soulignesCoupe]; },
    /** Tête du tube intérieur et overshot du catalogue chargés dans la coupe (essais : sinon, formes simples). */
    get piecesCatalogue() { return piecesPretes; },
    vueDepart,
    /** Exploration 3D réglée d'un coup (essais) : { lacet, tangage, zoom, decal: [x, y, z] }. */
    explorer(o = {}) {
      for (const c of ['lacet', 'tangage', 'zoom']) if (o[c] !== undefined) { voulu[c] = o[c]; montre[c] = o[c]; }
      if (o.decal) { voulu.decal.fromArray(o.decal); montre.decal.fromArray(o.decal); }
    },
    /** Vue « Tête » : cadrage posé d'un coup à la prochaine image, sans glisser (essais, saut d'étape). */
    recadrer() { centreTete = NaN; largeurTete = NaN; planTete = null; },
    /** Vue « Tête », pendant le forage : explication n tout de suite, cadrage posé d'un coup (essais, vidéo explicative). */
    teteLecon(n) { TT?.lecon(n); centreTete = NaN; largeurTete = NaN; planTete = null; },
    /** Séquence : la lancer (au chapitre i, compté de 0) ou l'arrêter. */
    sequence,
    get enSequence() { return !!seq; },
    /** Eau du cadran (dernière image) : { psi, debit (0 à 1) } ; la console de la STM la suit pendant la Séquence. */
    get eau() { return { psi: psiEau, debit: debitEau }; },
    /** Séquence : numéro du chapitre affiché (compté de 1), 0 hors séquence (lien à partager). */
    get chapitreEnCours() { return seq ? seq.i + 1 : 0; },
    /** Séquence : chapitre i (compté de 0), à u (0 à 1) dans le chapitre ; pause : figée là (essais, captures). Le
     *  cadrage est posé d'un coup (pas de fondu ni de glissé). */
    chapitre(i, u = 0, pause = false) {
      if (!seq) sequence(true, i);
      allerChapitre(i, u);
      seq.pause = pause;
      seq.tr = null;
      seq.gros = null; // caméra du ralenti posée d'un coup aussi
      centreTete = NaN; largeurTete = NaN; planTete = null;
      majBarre();
      return CHAPITRES[seq.i];
    },
    /** Fondu enchaîné coupe ↔ vue « Tête » figé à p (0 à 1 ; null : il reprend) : essais, captures. */
    figerFondu(p = null) { fondu.fige = p; },
    /** Séquence : pause (on) ou lecture (off), sans changer de chapitre. */
    pauserSequence(on = true) { if (seq) { seq.pause = !!on; majBarre(); } },
    get chapitres() { return CHAPITRES.map((c, i) => ({ n: i + 1, titre: c.titre, fordia: c.fordia, vue: c.vue, duree: dureeChap(c) })); },
    /** Vue « Transparence » (on) ou coupe comme un dessin technique (off). */
    transparent: poserTransparence,
    /** Vue « Couronne » (bit) de près, couronne ouverte ou entière, carotte montrée ou enlevée. */
    couronne: voirCouronne, ouvrirCouronne, cadrerCouronne, carotte: poserCarotte,
    get vueCouronne() { return couronneOn; },
    get couronneOuverte() { return bitOuverte; },
    get couronneDeFace() { return bitFace; },
    get avecCarotte() { return !sansCarotte; },
    get enTransparence() { return transparence; },
    /** Bouton « Tête entière » : la tête sans coupe (on) ou ouverte là où il faut (off). */
    entiere(on = !entiere) { entiere = !!on; TT?.entiere(entiere); bEntiere.setAttribute('aria-pressed', String(entiere)); return entiere; },
    /** Coques de la tête ouvertes à cette image (essais). */
    get coquesOuvertes() { return TT?.coquesOuvertes || []; },
    maj,
    nomTige,
    detruire() {
      detruit = true;
      eauFond.liberer();
      ro?.disconnect();
      TT?.detruire(renderer);
      for (const m of [roche, fondTrou, carotteM, cassure, couronneM, reperesBit, prise, regle]) m.liberer(); // [accroche A14]
      libererScene(scene, renderer);
      renderer?.dispose();
      renderer?.forceContextLoss?.();
      renderer = null; ctx.renderer = null;
      panneau.remove();
    },
  };
}
