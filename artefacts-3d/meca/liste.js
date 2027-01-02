// Mécanismes montrés par foreuse : [nom, fonction, options, texte, feuille du manuel, ce que donne la feuille].
// Les manuels montrent rarement l'intérieur des pompes, moteurs et réducteurs : ces vues sont des schémas de principe, la page le dit.
import * as E from './entrainement.js';
import * as F from './forage.js';

const pompes = (noms, feuille, plus = '') => ['Moteur électrique et pompes', E.groupeElectrique, { pompes: noms }, `Le moteur électrique fait tourner toutes les pompes sur la même ligne d'arbre. Dans chaque pompe, le barillet entraîne neuf pistons contre un plateau incliné : ils aspirent d'un côté et refoulent de l'autre. Plus le plateau est incliné, plus le débit est grand.${plus}`, feuille];
const circuit = (noms) => ["Circuit d'huile et distributeur", F.circuit, { noms }, "Le levier déplace le tiroir du distributeur. L'huile sous pression passe d'un côté du vérin, l'huile de l'autre côté retourne au réservoir par le refroidisseur et le filtre. Au centre, le tiroir ferme tout et la soupape de décharge protège la pompe."];
const mandrin = (feuille) => ['Mandrin Boyles', F.mandrin, {}, "Dix-huit ressorts poussent le bol conique sur neuf mors : le mandrin serre sans huile. L'huile pousse le bol en sens contre, comprime les ressorts et libère la tige.", feuille];
const serre = (feuille) => ['Serre-tiges Boyles', F.mandrin, { tourne: false }, "Même principe que le mandrin, mais le corps reste fixe : il retient le train de tiges pendant que la tête recule ou qu'on visse une tige. Les ressorts serrent, l'huile desserre.", feuille];
const treuil = (z1, z2, feuille, nom) => ['Treuil à câble', F.treuil, { z1, z2, vis: { z1: 11, z2: 70, pas: 0.0061, x: 0.4, au: [-0.219, 0.126] } }, `Un moteur hydraulique${nom ? ` ${nom}` : ''} entraîne le tambour par une chaîne, de ${z1} à ${z2} dents. Une petite chaîne, de 11 à 70 dents, tourne la vis à filets croisés : elle fait aller et venir le guide, qui range le câble spire contre spire.`, feuille];
/** Treuils de la famille Wireline : moteur au bout du tambour, chaîne vers la vis du guide-câble seulement. */
const treuilDirect = (z2, pas, feuille) => ['Treuil à câble', F.treuil, { direct: true, vis: { z1: 14, z2, pas, x: 0.27, au: [0.076, 0.228] } }, `Le moteur hydraulique est monté au bout du tambour et le tourne directement. À l'autre bout, une chaîne de 14 à ${z2} dents tourne lentement la vis à filets croisés : elle fait aller et venir le guide, qui range le câble spire contre spire.`, feuille];
const chenille = (etages, feuille, mot = 'Moteur orbital') => ['Entraînement de chenille', E.reducteur, { etages, sortie: 'barbotin' }, `${mot}, frein à disques et ${etages === 3 ? 'trois trains' : 'trains'} épicycloïdaux : chaque étage tourne moins vite et plus fort. Le barbotin tire la chaîne et ses tuiles.`, feuille];
const eau = (feuille, texte = '') => ['Pompe à eau à pistons', E.triplex, {}, `Le vilebrequin pousse trois plongeurs décalés d'un tiers de tour. À chaque course, un clapet laisse entrer l'eau, puis l'autre la laisse sortir sous pression.${texte}`, feuille];
const eauTirants = (feuille) => ['Pompe à eau à pistons', E.triplex, {}, "Le vilebrequin pousse trois pistons décalés d'un tiers de tour, chacun dans son cylindre tenu par quatre tirants. L'eau entre par un bout, traverse le piston par son clapet, puis sort sous pression par l'autre bout.", feuille];
const marteau = ['Marteau fond de trou', F.marteau, {}, "L'air descend par les tiges, soulève le piston, puis le lance sur le taillant. L'air d'échappement sort par le taillant et remonte les déblais autour des tiges."];
const booster = (feuille) => ["Surcompresseur d'air", E.surcompresseur, {}, "Trois cylindres en éventail sur le même maneton. Chaque piston aspire l'air de la mine par un clapet, puis le refoule à plus haute pression par l'autre."  , feuille];
const orbital = (texte, feuille) => ['Moteur orbital', E.orbital, {}, texte, feuille];
const patte = (nom, feuille) => [nom, F.stabilisateur, { nom }, "L'huile entre par la valve et la patte descend. Dès que le levier revient au centre, le clapet se ferme : la patte tient même si un boyau lâche. Pour rentrer, la pression de l'autre côté pilote l'ouverture du clapet.", feuille];
const emerillon = (fluide, feuille) => [fluide === 'eau' ? "Émerillon d'eau" : "Joint tournant d'air", F.emerillon, { fluide }, `Le corps et le boyau restent immobiles pendant que la broche tourne. La garniture empêche ${fluide === 'eau' ? "l'eau" : "l'air"} de fuir entre les deux.`, feuille];
const hydro = (texte) => ['Transmission hydrostatique', E.hydrostatique, {}, texte];

const DEUX_ETAGES = "Deux étages coulissent l'un sur l'autre autour de tiges fixes : la course dépasse la moitié du mât.";

const STM = [
  pompes(['Pompe A11VO130', 'Pompe A10VO45, repère 22', 'Pompe A10VO45, repère 27'], 'P069', ' La STM-1500 en a trois.'),
  circuit({ pompe: 'Pompe', distributeur: 'Distributeur de la console', refroidisseur: 'Refroidisseurs AB-1202', filtre: 'Filtre RTF-47' }),
  ['Tête de forage', F.tete, { z1: 12, z2: 24, rangs: 3, vitesses: 4 }, "Le moteur à pistons entraîne la transmission Funk à quatre vitesses, puis une chaîne triple fait tourner la broche creuse. Le levier fait glisser les engrenages de l'arbre principal : chaque paire donne une vitesse, et la quatrième est directe. L'eau et les tiges passent au centre. Les nombres de dents sont supposés, sauf le pignon de 14 dents.", 'P048'],
  mandrin('P052'), serre('P032'),
  ["Vérin d'avance à deux étages", F.avance, { type: 'tele', tete: 'Table et tête de forage' }, `${DEUX_ETAGES} La tête avance pendant qu'elle fait tourner les tiges.`, 'P021'],
  treuil(14, 28, 'P042', 'White RE12'),
  eau('P036', ' Le schéma ne montre pas les cotes de la pompe Bean 435.'), emerillon('eau', 'P029'),
  orbital("L'huile gonfle les chambres d'un côté du rotor et se vide de l'autre. Le rotor roule dans son anneau : six petits mouvements d'orbite pour un tour d'arbre, donc un moteur lent et fort. C'est le genre de moteur du treuil et de la pompe à eau."),
  patte("Vérin d'inclinaison et valve de retenue"),
];
const DR1500 = [
  pompes(['Pompe hydrostatique', 'Pompe de service'], 'P007'),
  hydro("La pompe et le moteur de la tête forment une boucle fermée. Quand le plateau de la pompe penche de l'autre côté, l'huile change de sens et la tête aussi, sans distributeur."),
  circuit({ distributeur: 'Distributeur M4-12-3' }),
  ['Tête de rotation XBH', F.tete, { z1: 12, z2: 24, rangs: 3 }, "Moteur Rexroth à pistons, transmission Funk à quatre vitesses, puis chaîne triple de 12 à 24 dents jusqu'à la broche creuse. L'eau passe au centre, dans la tige.", 'P012'],
  mandrin('P018'), serre('P021'),
  ["Vérin d'avance de 61 po", F.avance, { type: 'corps', tete: 'Table et tête XBH' }, "La tige du vérin tient au pied du mât, du côté du trou, et le fût tire la table avec la tête.", 'P004'],
  treuilDirect(52, 0.0093, 'P014'), eau('P010'), patte("Vérin d'inclinaison et valve de retenue"),
  orbital("L'huile gonfle les chambres d'un côté du rotor et se vide de l'autre. Le rotor roule dans son anneau : un moteur lent et fort, comme celui du treuil."),
];
const LP12 = [
  ['Moteur diesel et pompe', E.groupeDiesel, { n: 4, pompes: ['Pompe hydrostatique', 'Pompe à cylindrée variable'] }, "Le diesel à quatre cylindres CAT C4.4 déplace le porteur. En bout de vilebrequin, il entraîne la pompe hydrostatique, qui nourrit les moteurs de roue, puis la pompe à cylindrée variable, sur le même arbre.", 'P031'],
  pompes(['Pompe principale', 'Pompe de service'], null, " Ce groupe alimente le forage, moteur diesel arrêté."),
  hydro("La pompe et les moteurs de roue forment une boucle fermée. Quand le plateau de la pompe penche de l'autre côté, l'huile change de sens et le porteur recule. Le schéma montre un moteur à axe brisé ; les roues de la LP12 ont des moteurs à pistons radiaux."),
  ['Moteur de roue à pistons radiaux', E.radial, {}, "Dix pistons poussent leurs galets contre une came fixe à huit creux. La came ne bouge pas : c'est le bloc qui est poussé de côté, et la roue tourne avec lui.", 'P123'],
  ['Direction articulée', F.direction, {}, "Une soupape proportionnelle envoie l'huile à deux vérins, un de chaque côté de l'articulation : l'un pousse pendant que l'autre tire, et le porteur se plie en son milieu.", 'P189'],
  ["Couronne d'orientation", E.visCouronne, {}, "Deux moteurs hydrauliques tournent chacun une vis sans fin à deux filets, qui font pivoter la couronne et le mât. Cette couronne n'est pas autobloquante : ce sont le frein monté sur un des moteurs et les valves d'équilibrage qui tiennent la position.", 'P008'],
  circuit({ verin: 'Vérin du bras ou de la glissière' }),
  ['Tête de rotation XHS', F.tete, { z1: 10, z2: 28, rangs: 2 }, "Moteur à pistons, transmission à deux vitesses, puis chaîne double de 10 à 28 dents (à confirmer) jusqu'à la broche creuse. L'eau passe au centre, dans la tige.", 'P024'],
  mandrin('P022'), serre('P023'),
  ["Vérin d'avance de 41 po", F.avance, { type: 'corps', tete: 'Table et tête XHS' }, "La tige du vérin tient au pied de la glissière, du côté du trou, et le fût tire la table avec la tête.", 'P015'],
  treuilDirect(50, 0.0125, 'P012'), eau(null), patte('Vérin stabilisateur et valve de retenue'),
];
const C5200 = [
  pompes(['Pompe A10VO71', 'Pompe A10VO28'], 'F10'), circuit({ distributeur: 'Banc de distributeurs' }), chenille(2, 'F05', 'Moteur orbital OMS'),
  ['Tête de rotation', F.tete, { entr: 'engrenage', z1: 15, z2: 78, moteurs: 2, moteur: 'orbital', boite: false, fluide: 'air' }, "Deux moteurs orbitaux font tourner chacun un pignon contre la même grande roue. L'air du marteau passe dans la broche creuse. Les nombres de dents sont supposés.", 'F18'],
  ["Vérin d'avance à deux étages", F.avance, { type: 'tele', fut: 'rouge', bouts: 'brides', attache: 'tenons', tete: 'Table et tête de rotation' }, DEUX_ETAGES, 'F14'],
  marteau, emerillon('air'),
  ['Pivotement du mât', F.actionneur, { type: 'cremaillere', modele: 'cubex', charge: 'Support du mât' }, "L'huile pousse deux crémaillères en sens contraires contre le même pignon. Leurs forces s'ajoutent, le mât pivote, et l'arbre n'est pas poussé de côté."],
  orbital("L'huile gonfle les chambres d'un côté du rotor et se vide de l'autre. Le rotor roule dans son anneau : un moteur lent et fort, monté sur la tête et sur les chenilles."),
];
const C5200P = [...C5200.slice(0, 6), booster(null), eauTirants('F12'), ...C5200.slice(6).map((m) => (m[0] === 'Pivotement du mât' ? [...m, 'F08'] : m)), patte("Vérin d'appui et valve d'équilibrage")];
const C6200 = [...C5200, eauTirants(null), patte('Vérin stabilisateur et valve de retenue')];
const TOPDRIVE = (feuille) => ['Tête de rotation', F.tete, { entr: 'engrenage', z1: 15, z2: 78, moteurs: 2, moteur: 'orbital', boite: false, fluide: 'air' }, "Deux moteurs hydrauliques font tourner chacun un pignon de 15 dents contre la même grande roue, d'environ 78 dents (à confirmer). L'air du marteau passe dans la broche creuse.", feuille];
const TELE = (feuille) => ["Vérin d'avance télescopique", F.avance, { type: 'tele', tete: 'Table et tête de rotation' }, DEUX_ETAGES, feuille];

export const MECANISMES = {
  'stm-1500': STM, 'dr1500-u': DR1500, 'lp12-4845': LP12, 'cubex-mri-5200': C5200P, 'cubex-mri-6200': C6200,
  'dr600-mu': [
    ['Moteur diesel', E.groupeDiesel, { n: 3, pompes: ['Pompe hydraulique'] }, "Le petit diesel Hatz sert à déplacer la foreuse, sans prise électrique.", 'P003'],
    pompes(['Pompe hydrostatique', 'Pompe hydraulique'], 'P003', ' Moteur de 100 HP.'),
    hydro("La pompe et le moteur de la tête forment une boucle fermée. Quand le plateau de la pompe penche de l'autre côté, l'huile change de sens et la tête aussi."),
    circuit({}), ['Réducteur de roue', E.reducteur, { etages: 2, sortie: 'roue', satellites: [3, 4] }, "Réducteur Brevini à deux étages : trois satellites au premier, quatre au second. Chaque étage tourne moins vite et plus fort. Douze ressorts serrent les disques du frein, l'huile les relâche.", 'P006'],
    ['Double vis sans fin du mât', E.visCouronne, { type: 'dr600' }, "Deux moteurs, dont un à frein, tournent chacun une vis sans fin. Ensemble, elles donnent l'angle du mât. Ne compte pas sur les vis pour le tenir : c'est le frein qui le fait.", 'P026'],
    ['Tête de rotation XHS', F.tete, { z1: 10, z2: 28, rangs: 2 }, "Moteur à pistons, transmission Fairfield à deux vitesses, puis chaîne double de 10 à 28 dents (à confirmer) jusqu'à la broche creuse. L'eau passe au centre, dans la tige.", 'P018'],
    mandrin('P019'), serre('P020'), ["Vérin d'avance de 40 po", F.avance, { type: 'corps', tete: 'Table et tête XHS' }, "La tige du vérin tient au pied du mât, du côté du trou, et le fût tire la table avec la tête.", 'P016'],
    treuilDirect(60, 0.0125, 'P024'), eau('P004', ' Un moteur hydraulique entraîne la pompe Pratissoli.'), patte("Patte stabilisatrice et valve de retenue"),
  ],
  'epiroc-diamec-u6': [
    pompes(['Pompe principale', 'Pompe de service'], 'P04', ' Groupe PU6E.'), circuit({ distributeur: 'Bloc de vannes', verin: 'Vérin' }),
    ['Rotation 80CC', F.tete, { entr: 'engrenage', z1: 17, z2: 44, moteurs: 1, moteur: 'brise', boite: false }, "Un moteur hydraulique fait tourner la broche creuse par un pignon et une grande roue, dans un bain d'huile. Les nombres de dents sont supposés.", 'P02'],
    ['Porte-tige', F.porteTige, {}, "Un ressort à gaz pousse les coins et serre la tige, même sans huile. L'huile repousse les coins et ouvre les mors. La forme des coins est supposée."],
    ['Positionneur', F.positionneur, {}, "Deux vérins lèvent le bras, un troisième bascule la glissière pour choisir l'angle du trou."],
    ["Vérin d'avance à action directe", F.avance, { type: 'double', tete: 'Chariot et rotation' }, "Un vérin à action directe déplace le chariot de rotation le long de la glissière. Epiroc annonce la même force et la même vitesse dans les deux sens : c'est ce que donne une tige qui traverse le piston. Construction probable, à vérifier sur la machine."],
    ['Manipulateur de tiges RHS', F.actionneur, { type: 'helice', charge: 'Bras et tige' }, "L'huile pousse un piston à dents en hélice : en glissant, il tourne, et le bras amène la tige sur l'axe du trou.", 'P03'],
    ['Palan au câble', F.treuil, { z1: 14, z2: 50, guide: false }, "Un moteur hydraulique enroule le câble qui remonte le tube intérieur. Entraînement par chaîne supposé."], emerillon('eau'),
  ],
  du311: [
    pompes(['Pompe de 100 cc', 'Pompe de 74 cc (avance)'], 'P208'), circuit({}), chenille(3, 'P336', 'Moteur hydraulique'), TELE('P132'), TOPDRIVE('P142'), marteau,
    booster('P282'), ['Actionneur du bras de tiges', F.actionneur, { type: 'helice', charge: 'Bras de tiges' }, "L'huile pousse un piston à dents en hélice : en glissant, il tourne, et le bras amène la tige sur l'axe du trou.", 'P080'], ['Actionneur à crémaillères', F.actionneur, { type: 'cremaillere' }, "Deux crémaillères poussées en sens contraires tournent le même pignon, donc le mât, sans pousser l'arbre de côté.", 'P172'],
    emerillon('air', 'P140'), eauTirants('P326'), patte("Stabilisateur et valve d'équilibrage"),
  ],
  'du311-std': [
    ['Moteur diesel et pompes', E.groupeDiesel, { n: 4, pompes: ['Pompe de 90 cc (translation)', 'Pompe de 60 cc'], couleur: 'gris', ventilateur: false }, "Le diesel à quatre cylindres déplace la foreuse. En bout de vilebrequin, il entraîne les pompes de translation et de service.", 'P246'],
    pompes(['Pompe de 100 cc', 'Pompe de 74 cc (avance)'], 'P334', ' Ce groupe alimente le forage.'), circuit({}), TELE('P070'), TOPDRIVE('P054'), marteau, booster('P440'),
    ['Carrousel de tiges', F.carrousel, {}, "Le doigt du meneur entre dans une fente de la croix de Malte et fait avancer le carrousel d'un douzième de tour, puis le bloque. Les dix-sept tiges suivent une piste en spirale : à chaque cran, la première arrive devant le bras de tige.", 'P108'],
    ['Actionneur à crémaillères', F.actionneur, { type: 'cremaillere' }, "Deux crémaillères poussées en sens contraires tournent le même pignon, donc le mât, sans pousser l'arbre de côté.", 'P174'],
    emerillon('air', 'P052'), eauTirants('P340'), patte("Stabilisateur et valve d'équilibrage", 'P316'),
  ],
};
