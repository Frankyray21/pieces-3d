// Leçons : Moteurs hydrauliques orbital et à axe brisé. Champs expliqués en tête de lecons.js.
import { brise, orbital } from '../meca/moteurs.js';
import { PRESSION, S } from './sources.js';

export default [
  { id: 'orbital', nom: 'Moteur orbital', f: orbital, dehors: true,
    trajet: ["L'huile sous pression entre par un orifice et fait le tour de la galerie (rouge).", "Le distributeur la dirige vers les chambres qui grandissent.", "Elles gonflent et poussent le rotor.", "Les chambres qui rapetissent renvoient l'huile (bleu) vers l'autre orifice."],
    role: "Petit moteur hydraulique lent et fort. On le trouve sur les treuils, les chenilles et les pompes à eau.",
    etapes: [
      ["L'huile gonfle les chambres", "Le rotor a une dent de moins que son anneau. L'huile remplit les chambres d'un côté (rouge) et se vide de l'autre (bleu).", null, [["chambres d'huile", "Chambres d'huile"], ['rotor', 'Rotor']], 0.6],
      ['Le rotor roule dans son anneau', "Poussé de côté, il roule d'un rouleau à l'autre. Il fait six petites orbites pour un seul tour sur lui-même.", null, [['stator', 'Anneau et rouleaux'], ['rotor', 'Rotor']], 0.6],
      ["L'arbre sort lent et fort", "Un cardan transmet seulement la rotation du rotor à l'arbre. C'est un réducteur intégré : beaucoup de couple à basse vitesse.", null, [['arbre', 'Arbre de sortie'], ['corps', 'Corps et distributeur']]],
    ],
    signes: ["Corps cylindrique court, fait de plusieurs rondelles empilées.", "Cinq à sept vis au dos, sur le couvercle.", "Deux orifices côte à côte sur le côté, et parfois un petit drain."],
    confondre: "Le moteur à pistons à axe brisé est plus gros et coudé.",
    sur: [['cubex-mri-5200', 'Danfoss OMS 100 (chenilles)', 'c', 'F07', null, '2'], ['dr600-mu', 'Rexroth HA-028 (pompe à eau)', 'c', 'P004', null, 'P002:A>24'], ['dr1500-u', 'HA-028 (pompe à eau)', 'c', 'P010'], ['stm-1500', 'White RE12 (treuil) et moteur de la pompe', 'c', 'P042'], ['cubex-mri-6200', 'Moteurs de chenille', 'v', null, 'Repris de la 5200.', 'P01:F05'], ['epiroc-diamec-u6', 'Moteur du palan au câble', 'v', null, null, 'P02:8']],
    securite: PRESSION, sources: [S.orb],
    q: ["Pourquoi le moteur orbital tourne-t-il lentement avec beaucoup de couple ?", ["Il a une boîte de vitesses séparée", "Le rotor fait six orbites pour un seul tour", "Son huile est plus épaisse"], 1, "Avec six dents dans sept rouleaux, chaque orbite avance le rotor d'une dent seulement."] },
  { id: 'axe-brise', nom: 'Moteur à pistons à axe brisé', f: brise, dehors: true,
    trajet: ["L'huile sous pression entre par l'orifice A, au dos du barillet.", "Elle remplit les logements et pousse les pistons.", "Après un demi-tour, les pistons reviennent et la chassent.", "Elle ressort par l'orifice B."],
    role: "Moteur puissant et rapide qui fait tourner la tête de forage. Il échange du couple contre de la vitesse.",
    etapes: [
      ["L'huile pousse les pistons", "Les pistons reçoivent la pression par l'arrière. Comme le barillet est de travers, leur poussée fait tourner le plateau de l'arbre.", null, [['Pistons', 'Pistons'], ['Barillet', 'Barillet incliné'], ['Orifice A', 'Pression']]],
      ["L'angle fait le couple", "Grand angle : longue course, beaucoup de couple, vitesse basse. Petit angle : moins de couple, plus de vitesse. Sur un moteur variable, l'angle change en marche. Ici, il est fixe.", null, [['Arbre', 'Arbre'], ['Barillet', 'Angle du barillet']]],
      ["Il tourne dans les deux sens", "Il suffit d'inverser la pression et le retour. Les fuites internes qui graissent le moteur sortent par le drain.", null, [['Orifice A', 'Orifice A'], ['Orifice B', 'Orifice B']]],
    ],
    signes: ["Corps coudé : l'arrière n'est pas dans l'axe de l'arbre.", "Bride d'arbre à quatre vis.", "Deux gros orifices à bride à l'arrière, et un petit drain."],
    confondre: "La pompe à plateau est droite. Le corps coudé est le signe le plus sûr.",
    sur: [['dr1500-u', 'AA6VM160HD1', 'c', 'P011'], ['stm-1500', 'AA6VM160', 'c', 'P048', null, '17'], ['lp12-4845', 'AA6VM80', 'c', 'P024'], ['dr600-mu', 'Rexroth variable de 80 cc', 'c', 'P018', "Le type à axe brisé est probable, d'après la cylindrée et la famille.", '20'], ['epiroc-diamec-u6', 'Moteur de la rotation 80CC', 'p', 'P02', null, 'P02:2']],
    securite: PRESSION, sources: [S.a6vm],
    q: ["Sur un moteur variable, on réduit l'angle du barillet. Que devient la rotation ?", ["Plus lente et plus forte", "Plus rapide, avec moins de couple"], 1, "Chaque tour consomme moins d'huile : il tourne plus vite avec le même débit, mais pousse moins fort."] },
];
