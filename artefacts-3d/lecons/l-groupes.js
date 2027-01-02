// Leçons : Groupes moteurs. Champs expliqués en tête de lecons.js.
import { groupeDiesel, groupeElectrique } from '../meca/groupes.js';
import { PRESSION, S } from './sources.js';

// Pompes de chaque groupe électrique, de la plus proche du moteur à la plus lointaine, sous les noms des feuilles.
// fermees : celles qui servent une boucle fermée ; sens -1 : pompes commandées « à gauche » dans les listes de pièces (L ou LH) ; couleur, lanterne : le moteur et la cloche tels que la feuille ou la photo les montre.
const LIGNES = {
  'cubex-mri-5200': { pompes: ['Pompe A10VO71', 'Pompe A10VO28'], couleur: 'bleu', lanterne: 'alu' }, 'cubex-mri-6200': { pompes: ['Pompe A10VO71', 'Pompe A10VO28'], couleur: 'bleu', lanterne: 'alu' },
  'stm-1500': { pompes: ['Pompe A11VO130', 'Pompe A10VO45, repère 22', 'Pompe A10VO45, repère 27'], sens: -1 },
  'dr1500-u': { pompes: ['Pompe hydrostatique', 'Pompe de service'], fermees: [true], sens: -1 }, 'dr600-mu': { pompes: ['Pompe hydrostatique', 'Pompe hydraulique'], fermees: [true] },
  'lp12-4845': { pompes: ['Pompe principale', 'Pompe de service'], fermees: [false, true], couleur: 'bleu', lanterne: 'alu' }, 'epiroc-diamec-u6': { pompes: ['Pompe principale', 'Pompe de service'] },
  du311: { pompes: ['Pompe de 100 cc', 'Pompe de 74 cc (avance)'], sens: -1 }, 'du311-std': { pompes: ['Pompe de 100 cc', 'Pompe de 74 cc (avance)'], sens: -1 },
};
const TOUR = [0, 23.562]; // neuf tours d'arbre, dix tours du champ : tout revient à son départ
/** Les deux étapes qui nomment les pompes, pour une ligne donnée. */
function etapesPompes({ pompes: [a, b, c], fermees = [] }) {
  const f = [a, b][fermees.indexOf(true)], autre = f === a ? 'La seconde' : 'La première';
  return [
    ["Un arbre au bout de l'autre", `L'arbre de la première pompe la traverse et ressort derrière. Un manchon cannelé le prend, et prend aussi l'arbre de la suivante : ${c ? 'les trois' : 'les deux'} pompes tournent à la vitesse du moteur. La bride entre elles porte la seconde pompe, et un joint de caoutchouc y garde l'huile.`, TOUR,
      [[`${b} : manchon`, 'Manchon cannelé'], [`${b} : bride`, 'Bride et joint'], [`${a} : carter`, 'Première pompe'], [`${b} : carter`, 'Deuxième pompe']], 0.5, { sur: [`${b} : manchon`], dir: [-0.3, 0.55, 1], marge: 0.75 }],
    ['Chaque pompe a son réglage', f
      ? `Même arbre, même vitesse, mais pas le même travail. ${f === a ? 'La première' : 'La pompe du bout'} sert une boucle fermée : son plateau penche d'un côté, puis de l'autre, et l'huile change de sens. À son dos, une petite pompe de gavage remplace l'huile perdue. ${autre} penche toujours du même côté : plus ou moins d'huile, mais toujours dans le même sens.`
      : "Même arbre, même vitesse, mais pas le même débit. Regarde les plateaux : plus un plateau penche, plus les pistons ont de course, et plus la pompe donne d'huile. Presque droit, elle n'en donne presque plus. Sur chaque pompe, le régulateur règle cet angle selon ce que demande le circuit.", TOUR,
      [[`${a} : plateau`, 'Plateau de la première'], [`${b} : plateau`, 'Plateau de la deuxième'], ...(c ? [[`${c} : plateau`, 'Plateau de la troisième']] : []), f ? [`${f} : pompe de gavage`, 'Pompe de gavage'] : [`${a} : régulateur`, 'Régulateur']], 1, { sur: [`${a} : carter`, `${c || b} : carter`], dir: [-0.05, 0.3, 1], marge: c ? -0.1 : -0.17 }],
  ];
}

export default [
  { id: 'groupe-electrique', nom: 'Groupe électrique et pompes', f: groupeElectrique, o: { pompes: ['Pompe principale', 'Pompe de service'] }, dehors: true, zoom: 1.15,
    oSur: LIGNES, variantes: Object.entries(LIGNES).flatMap(([id, l]) => etapesPompes(l).map((etape, i) => ({ pas: 3 + i, sur: [id], etape }))),
    trajet: ["Chaque pompe aspire au réservoir par son gros boyau (bleu).", "Ses pistons reculent et se remplissent d'un côté, puis avancent et la poussent de l'autre.", "Elle sort par le petit boyau (rouge), vers le circuit de cette pompe seulement : les pompes partagent l'arbre, pas l'huile."],
    trajetSur: Object.fromEntries(['dr1500-u', 'dr600-mu', 'lp12-4845'].map((id) => [id, ["La pompe de service, ou principale, aspire au réservoir et pousse l'huile vers les distributeurs.", "La pompe en boucle fermée reçoit l'huile qui revient de son moteur et la renvoie aussitôt (rouge). Quand son plateau passe de l'autre côté, le rouge et le bleu changent de place.", "La pompe de gavage ajoute l'huile que la boucle perd."]])),
    role: "Un seul moteur électrique fait tourner toutes les pompes de la foreuse, montées l'une derrière l'autre sur la même ligne d'arbre.",
    etapes: [
      ['Trois câbles et un fil de terre', "Le courant arrive par trois câbles, un par phase. Ils ne poussent pas ensemble : chacun a son tour, 60 fois par seconde. Ici, c'est au ralenti : regarde-les s'allumer l'un après l'autre. Le fil vert relie la carcasse à la terre, pour que le métal reste sans danger si un câble s'abîme. Ce branchement est un schéma de principe : le vrai se lit sur la plaque du moteur.", TOUR,
        [['Bornes et câbles', 'Trois phases'], ['Fil de terre', 'Fil de terre'], ['Boîte à bornes', 'Boîte à bornes']], 0.5, { sur: ['Boîte à bornes', 'Bornes et câbles'], dir: [-0.06, 0.4, 1], marge: -0.14 }],
      ['Le champ tourne, le rotor le suit', "Les bobines s'allument elles aussi chacune à leur tour. Ensemble, elles font un champ magnétique, nord (N) et sud (S), qui tourne alors que rien ne bouge dans le stator. Il entraîne les barres d'aluminium du rotor sans les toucher. Suis une barre jaune : elle prend du retard sur le champ. Il le faut, sinon il ne tirerait plus. Ce retard, le glissement, est grossi neuf fois : sur la STM-1500, le champ fait 1 800 tours par minute, et le moteur 1 780.", [30, 35.8905],
        [['Champ tournant', 'Champ magnétique'], ['Rotor', 'Rotor à cage'], ['Bobinage', 'Bobinage'], ['Tôles', 'Stator (il ne bouge pas)']], 0.45, { sur: ['Rotor'], dir: [-0.75, 0.55, 0.9], marge: 0 }],
      ['La cloche et l\'accouplement', "Deux moyeux d'acier portent des griffes qui s'emboîtent. Entre elles, un insert souple en étoile, dessiné en jaune, pousse sans que l'acier touche l'acier : il avale les à-coups et un petit défaut d'alignement. Quand il est usé, les griffes se cognent : la ligne tourne encore, mais à grand bruit. La cloche est vissée au moteur et à la première pompe : elle tient les deux arbres bout à bout, sur le même axe.", TOUR,
        [['Accouplement', 'Accouplement élastique'], ['Cloche', 'Cloche'], ['Arbre du moteur', 'Arbre du moteur']], 0.5, { sur: ['Accouplement'], dir: [-0.25, 0.45, 1], marge: 0.2 }],
      ...etapesPompes({ pompes: ['Pompe principale', 'Pompe de service'] }),
    ],
    signes: ["Un gros moteur rond à ailettes, un capot grillagé au bout pour son ventilateur, une boîte à bornes sur le côté ou sur le dessus.", "Une cloche avec une fenêtre de visite, fermée par une tôle ou un couvercle de plastique, puis les pompes en file, de la plus grosse à la plus petite.", "Une plaque avec la puissance, la tension et la vitesse : 125 HP, 575 V et 1 780 tours par minute sur la STM-1500."],
    confondre: "Le groupe diesel a aussi sa cloche et ses pompes, mais le moteur porte un radiateur, un échappement et des filtres, et il n'a pas de gros câble.",
    sur: [['cubex-mri-5200', 'Moteur de 115 HP, pompes A10VO71 et A10VO28', 'c', 'F10', "La feuille montre aussi une poulie au bout du ventilateur : elle n'est pas dessinée."], ['cubex-mri-6200', 'Groupe comme celui de la 5200', 'v', null, 'Repris de la 5200, sans schéma au dossier.', 'P01:F10'], ['stm-1500', 'Moteur Weg de 125 HP et trois pompes', 'c', 'P069', 'Plaque lue sur la feuille : bâti 444/5TC, 575 V, 184 A, 1 780 tours par minute.'], ['dr1500-u', 'Moteur de 125 HP, bâti 444TC', 'c', 'P007', "La première pompe est une AA4VG125 en boucle fermée, la seconde une A11VLO130."], ['dr600-mu', 'Moteur de 100 HP', 'c', 'P003', null, '3'], ['lp12-4845', 'Moteur de 125 HP et deux pompes', 'c', 'P001', "Puissance et boucle fermée de la rotation lues sur le plan hydraulique ; l'ordre des deux pompes est à vérifier sur la machine.", '6'], ['epiroc-diamec-u6', 'Groupe PU6E de 90 kW', 'c', 'P04', "Le manuel donne 1 450 tours par minute : la vitesse d'un moteur à quatre pôles sur un réseau à 50 Hz."], ['du311', 'Groupe de 60 HP', 'c', 'P208'], ['du311-std', 'Groupe de 60 HP', 'c', 'P334']],
    securite: `Cadenasse l'alimentation et essaie de démarrer avant d'ouvrir la boîte à bornes ou la fenêtre de la cloche : l'accouplement et le ventilateur tournent à près de 1 800 tours par minute. ${PRESSION}`,
    sources: [["Pumps & Systems, construction d'un moteur à cage", 'https://pumpsandsystems.com/induction-motor-construction'], ['All About Circuits, champ tournant et glissement', 'https://www.allaboutcircuits.com/textbook/alternating-current/chpt-13/tesla-polyphase-induction-motors/'], ['Lovejoy, accouplements à griffes', 'https://www.lovejoy-inc.com/resources/technical-articles/the-basics-of-jaw-couplings/'], ['Lovejoy, cloches entre pompe et moteur', 'https://www.lovejoy-inc.com/products/hydraulic-components/hydraulic-pump-motor-mounts-bellhousings'], S.a11vo, S.cadenas],
    q: ["Deux pompes pareilles tournent sur le même arbre. Pourquoi la première donne-t-elle plus d'huile que la seconde ?", ["Elle est plus près du moteur", "Son plateau penche davantage", "Son arbre tourne plus vite", "Son accouplement glisse moins"], 1, "L'arbre est le même pour toutes : même vitesse, et ni les griffes ni les cannelures ne peuvent glisser. La place dans la file n'y change rien. C'est l'angle du plateau qui donne la course des pistons, donc le débit."] },
  { id: 'groupe-diesel', nom: 'Moteur diesel et pompe', f: groupeDiesel, o: { n: 4, pompes: ['Pompe hydraulique'] }, oSur: { 'dr600-mu': { n: 3 }, 'du311-std': { pompes: ['Pompe de translation', 'Pompe de service'] } },
    trajet: ["La pompe aspire l'huile par le boyau bleu.", "Ses pistons la refoulent sous pression.", "Elle part vers les moteurs de roue par le boyau rouge."],
    role: "Il déplace la foreuse sans prise électrique : le diesel entraîne la pompe, et la pompe entraîne les roues.",
    etapes: [
      ['Comprimer, enflammer, pousser', "Le piston comprime l'air. Le carburant injecté s'enflamme tout seul et pousse le piston vers le bas.", null, [['Pistons', 'Pistons'], ['Gaz', 'Gaz dans les cylindres'], ['Soupapes', 'Soupapes']]],
      ['Le vilebrequin fait tourner', "Les bielles changent le va-et-vient en rotation. Le volant lisse les à-coups.", null, [['Vilebrequin', 'Vilebrequin'], ['Volant', 'Volant']]],
      ["La rotation devient débit d'huile", "La pompe est au bout du vilebrequin. À partir de là, toute la puissance voyage dans les boyaux.", null, [['Pompe hydraulique : plateau', 'Plateau incliné'], ['Pompe hydraulique : barillet', 'Pistons de la pompe']]],
    ],
    signes: ["Échappement, filtre à air, filtres à carburant et à huile.", "La pompe est boulonnée du côté du volant."],
    confondre: null,
    sur: [['dr600-mu', 'Hatz 3H50TIC, trois cylindres', 'c', 'P003', 'Le dessin prend trois cylindres sur cette foreuse.', '2'], ['lp12-4845', 'CAT C4.4, quatre cylindres', 'c', 'P087'], ['du311-std', 'Diesel et pompes de translation', 'c', 'P246']],
    securite: "Ne fais tourner un diesel sous terre qu'avec la ventilation prévue.", sources: [S.hatz],
    q: ["Comment la puissance du diesel arrive-t-elle aux roues ?", ["Par un arbre de transmission", "Par l'huile, de la pompe aux moteurs de roue"], 1, "La pompe est au bout du vilebrequin. Le reste passe par les boyaux."] },
];
