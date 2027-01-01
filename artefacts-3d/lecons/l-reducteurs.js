// Leçons : Réducteur de roue et entraînement de chenille. Champs expliqués en tête de lecons.js.
import { reducteur } from '../meca/reducteurs.js';

export default [
  { id: 'reducteur', nom: 'Réducteur planétaire de roue', f: reducteur, o: { etages: 2, sortie: 'roue', satellites: [3, 4] }, dehors: true,
    trajet: ["L'huile sous pression entre dans le moteur par un orifice (rouge).", "Elle gonfle les chambres et fait tourner le rotor.", "Elle ressort par l'autre orifice (bleu).", "Ensuite, plus d'huile sous pression : ce sont les engrenages qui transmettent la force."],
    allure: 0.3, plein: true,
    role: "Il change une rotation rapide et faible en rotation lente et forte, dans l'axe de la roue.",
    etapes: [
      ['Le solaire entraîne les satellites', "Le moteur tourne le petit pignon du centre. Les satellites roulent entre lui et la couronne, qui est fixe.", null, [['Étage 1 : satellites', 'Satellites'], ['Étage 1 : couronne', 'Couronne fixe']], 0.6],
      ['Deux étages, deux ralentissements', "Le porte-satellites du premier étage entraîne le pignon central du second. Les rapports se multiplient.", null, [['Étage 1 : satellites', 'Étage 1'], ['Étage 2 : satellites', 'Étage 2']], 0.6],
      ['La roue reçoit le couple', "Chaque étage tourne moins vite et plus fort. Le frein est à l'entrée, là où il a le moins d'effort à retenir.", null, [['Roue', 'Roue'], ['Frein', 'Frein'], ['Carter', 'Carter']]],
    ],
    signes: ["Un carter rond et large dans la jante, avec bouchons de remplissage et de vidange.", "Un petit moteur hydraulique vissé au centre.", "Un petit boyau à part : il desserre le frein."],
    confondre: "Le moteur à pistons radiaux n'a ni gros carter ni bouchons d'huile d'engrenage.",
    sur: [['dr600-mu', 'Brevini CTD2100.1, deux étages', 'c', 'P006', "Trois satellites au premier étage, quatre au second."]],
    securite: "Cale la machine avant de débrayer un réducteur ou d'ouvrir son frein : la roue devient libre.", sources: [],
    q: ["Dans ce réducteur, quelle pièce ne tourne pas ?", ["Le solaire", "La couronne", "Le porte-satellites"], 1, "La couronne est fixée au carter. C'est contre elle que les satellites roulent."] },
  { id: 'chenille', nom: 'Entraînement de chenille', f: reducteur, o: { etages: 3, sortie: 'barbotin' },
    trajet: ["L'huile sous pression entre dans le moteur (rouge).", "Elle fait tourner le rotor, puis ressort (bleu).", "Les trains d'engrenages ralentissent la rotation et tirent la chaîne."],
    allure: 0.3, plein: true,
    role: "Le même réducteur, avec un barbotin qui tire la chaîne et ses tuiles.",
    etapes: [
      ['Du moteur au barbotin', "Le moteur hydraulique tourne vite. Les étages planétaires le ralentissent et multiplient sa force.", null, [['Étage 1 : satellites', 'Étage 1'], ['Étage 3 : satellites', 'Étage 3'], ['Barbotin', 'Barbotin']]],
      ['Le barbotin tire la chaîne', "Ses dents entrent dans les maillons. La machine avance sur la partie de chaîne posée au sol. La roue folle, au bout, garde la tension.", null, [['Tuiles', 'Tuiles'], ['Chaîne', 'Chaîne'], ['Roue folle', 'Roue folle']]],
      ['Tourner sur place', "Chaque chenille a son moteur. L'une avance, l'autre recule : la foreuse pivote.", null, [['Barbotin', 'Barbotin'], ['Moteur orbital : corps', 'Moteur']]],
    ],
    signes: ["Le réducteur est au centre du barbotin, à un bout de la chenille.", "La roue de l'autre bout n'a pas de boyaux : c'est la roue folle, avec son tendeur."],
    confondre: null,
    sur: [['du311', 'Réducteur à trois trains, frein intégré', 'c', 'P338'], ['cubex-mri-5200', 'Moteur OMS 100, frein Ausco et réducteur', 'c', 'F07', "Le nombre d'étages est supposé.", 'F04:F05'], ['cubex-mri-6200', "Entraînement comme celui de la 5200", 'v', null, null, 'P01:F05']],
    securite: "Reste loin des chenilles pendant un déplacement et prévois toujours le côté où la machine peut pivoter.", sources: [],
    q: ["Comment une machine à chenilles tourne-t-elle sur place ?", ["Une chenille avance, l'autre recule", "Les roues avant braquent"], 0, "Chaque chenille a son propre moteur hydraulique."] },
];
