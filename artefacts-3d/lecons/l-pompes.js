// Leçons : Pompes à huile. Champs expliqués en tête de lecons.js.
import { engrenages, hydrostatique, pompe } from '../meca/pompes.js';
import { PRESSION, S } from './sources.js';

export default [
  { id: 'pompe', nom: 'Pompe à pistons axiaux', f: pompe, dehors: true,
    trajet: ["Elle arrive du réservoir par le gros boyau (bleu).", "La fente bleue de la glace la distribue aux pistons qui reculent : chaque logement se remplit.", "Le barillet tourne et l'emmène devant la fente rouge.", "Le piston avance et la pousse dans la fente rouge.", "Elle sort par le petit boyau, vers le distributeur."],
    role: "Elle transforme la rotation du moteur en débit d'huile, et donne plus ou moins d'huile selon le besoin.",
    etapes: [
      ['Le plateau pousse les pistons', "Le moteur fait tourner le barillet et ses neuf pistons. Comme le plateau est incliné, chaque piston avance et recule une fois par tour.", [0.6, 6.8], [['Plateau', 'Plateau incliné'], ['Barillet', 'Barillet et pistons']]],
      ["Un côté aspire, l'autre refoule", "Quand le piston recule, il aspire l'huile du réservoir (bleu). Quand il avance, il la refoule dans le circuit (rouge). La glace, percée de deux fentes, sépare les deux côtés.", [0.6, 6.8], [['Glace', 'Glace de distribution'], ['Aspiration', 'Aspiration et refoulement']]],
      ['Le plateau se redresse : moins de débit', "Quand le circuit n'a plus besoin d'huile, le régulateur redresse le plateau. Le barillet tourne toujours, mais les pistons ne bougent presque plus : la pompe tient la pression sans chauffer l'huile pour rien.", [6.2, 14], [['Plateau', 'Plateau presque droit'], ['Barillet', 'Course presque nulle']]],
    ],
    signes: ["Carter de fonte rond ou trapu, fixé au moteur par une bride à deux ou quatre vis.", "Un gros orifice (aspiration) et un petit (pression), à bride carrée de quatre vis.", "Un petit bloc vissé dessus ou à l'arrière : le régulateur, avec ses vis de réglage et leurs contre-écrous.", "Un petit boyau de drain qui part du carter et retourne au réservoir."],
    confondre: "La pompe à engrenages est plus petite, plate, sans régulateur et souvent sans drain.",
    sur: [['stm-1500', 'Une A11VO130 et deux A10VO45', 'c', 'P069', null, '21'], ['dr1500-u', 'A11VLO130DRS, avec pompe de gavage intégrée', 'c', 'P007', null, '13'], ['dr600-mu', 'Pompes HB-044 et HA-020', 'p', 'P003', 'Le manuel donne des codes maison ; la marque se lit sur la plaque.', '37'], ['cubex-mri-5200', 'A10VO71 et A10VO28', 'c', 'F10', null, '16'], ['cubex-mri-6200', 'Pompe à pistons à cylindrée variable', 'c', null, "Type reconnu sur une photo de la machine : carter, bride, régulateur et gros boyau d'aspiration. La marque A10VO reste probable.", 'P01:F10'], ['lp12-4845', 'Pompe à cylindrée variable', 'c', 'P087'], ['epiroc-diamec-u6', 'Pompe principale, 200 L/min', 'p', 'P04'], ['du311', 'Pompes de 100 et 74 cc', 'p', 'P208', null, '1'], ['du311-std', 'Pompes de 100 et 74 cc', 'p', 'P334', null, '1']],
    securite: PRESSION, sources: [S.a11vo, S.cchst],
    q: ["Le barillet tourne à pleine vitesse, mais la pompe ne débite presque rien. Pourquoi ?", ["Le plateau est presque droit", "Les pistons sont usés", "L'arbre tourne à l'envers"], 0, "Le débit dépend de l'angle du plateau. Droit, il ne fait plus bouger les pistons."] },
  { id: 'engrenages', nom: 'Pompe à engrenages', f: engrenages, dehors: true,
    trajet: ["Elle entre par le gros orifice (bleu).", "Elle se loge dans les creux de dents.", "Elle fait le tour le long du carter, en haut et en bas.", "Les dents se referment et la chassent par l'autre orifice (rouge)."],
    role: "Petite pompe simple à débit fixe, pour les services : graissage, transfert, gavage, refroidissement.",
    etapes: [
      ["L'huile entre dans les creux", "À gauche, les dents se séparent. Elles laissent un vide que l'huile du réservoir vient remplir (bleu).", null, [['Aspiration', 'Aspiration'], ['Engrenage menant', 'Engrenage menant']], 0.6],
      ['Elle fait le tour, contre le carter', "L'huile ne passe pas entre les deux roues. Elle voyage dans les creux de dents, le long du carter, par le haut et par le bas.", null, [['Huile entre', 'Huile portée par les dents'], ['Carter', 'Carter ajusté aux dents']], 0.6],
      ['Les dents la chassent', "À droite, les dents se referment l'une dans l'autre et chassent l'huile (rouge). Chaque tour donne toujours la même quantité.", null, [['Refoulement', 'Refoulement'], ['Engrenage mené', 'Engrenage mené']], 0.6],
    ],
    signes: ["Petit corps ovale ou rectangulaire, souvent en aluminium, serré par de longues vis.", "Deux orifices face à face, le plus gros est l'aspiration.", "Aucun régulateur ni vis de réglage."],
    confondre: "Le moteur à engrenages a le même aspect. Suis les boyaux : une pompe est entraînée par un moteur, un moteur entraîne autre chose.",
    sur: [['stm-1500', 'Moteur MGG du malaxeur et de la lubrification', 'c', null, 'Même construction, utilisée en moteur.'], ['dr1500-u', 'Pompe de circulation MGG20016', 'c', 'P012', null, '44'], ['dr600-mu', 'Pompe de lubrification MGG2-0016', 'c', 'P018', null, '31']],
    securite: PRESSION, sources: [],
    q: ["Dans une pompe à engrenages, par où passe l'huile ?", ["Entre les deux roues, au centre", "Autour, dans les creux de dents, contre le carter", "Par le centre des arbres"], 1, "Au centre, les dents engrènent et ferment le passage. L'huile fait le tour par l'extérieur."] },
  { id: 'hydrostatique', nom: 'Transmission hydrostatique', f: hydrostatique,
    trajet: ["La pompe pousse l'huile dans une des deux conduites (rouge).", "Elle entre dans le moteur et pousse ses pistons.", "Elle revient directement à la pompe par l'autre conduite (bleu), sans passer par le réservoir.", "Quand le plateau change de côté, tout le trajet s'inverse.", "À part, la pompe de gavage aspire au réservoir, traverse le filtre et remplit la conduite basse pression.", "Du même côté, la valve de balayage renvoie un peu d'huile chaude au refroidisseur."],
    role: "Pompe et moteur en boucle fermée : une seule commande règle la vitesse et le sens.",
    etapes: [
      ['Marche avant', "L'huile sort de la pompe par une conduite, fait tourner le moteur et revient directement à la pompe. Elle ne passe pas par le réservoir.", [0.9, 5.8], [['Conduite A', 'Conduite A'], ['Conduite B', 'Conduite B'], ['Moteur : barillet', 'Moteur']]],
      ['Le plateau passe par zéro', "Quand le plateau devient droit, la pompe ne pousse plus d'huile. Le moteur ralentit et s'arrête en douceur.", [5.4, 8.6], [['Pompe hydrostatique : plateau', 'Plateau droit : arrêt']]],
      ["Marche arrière", "Le plateau penche de l'autre côté. Pression et retour échangent leur place, et le moteur change de sens, sans distributeur.", [8, 13], [['Pompe hydrostatique : plateau', 'Plateau inversé'], ['Conduite A', 'Conduite A'], ['Conduite B', 'Conduite B']]],
      ['La pompe de gavage remplit la boucle', "Pompe et moteur perdent toujours un peu d'huile. Une petite pompe à engrenages, sur le même arbre, en remet : elle passe par un filtre, puis par le clapet du côté basse pression. Le surplus retourne au réservoir ; sa soupape n'est pas dessinée.", [0.9, 5.8], [['Pompe de gavage : engrenages', 'Pompe de gavage'], ['Filtre', 'Filtre de gavage'], ['Clapets', 'Clapets de gavage']], 1, 'pres'],
      ['Si la charge coince', "Une boucle fermée n'a pas de sortie. Quand la pression monte trop, la soupape haute pression s'ouvre et laisse passer l'huile vers l'autre conduite. Il y en a une par sens de marche.", [2.6, 4.4], [['Soupapes', 'Soupape haute pression'], ['Bloc', 'Bloc entre les conduites']], 0.4, 'pres'],
      ['Sortir l\'huile chaude', "La même huile tourne sans arrêt et chauffe. La valve de balayage en laisse sortir un peu du côté basse pression, vers le refroidisseur ; la pompe de gavage la remplace par de l'huile propre.", [0.9, 5.8], [['Moteur : valve', 'Valve de balayage'], ['Conduites du balayage', "Sortie de l'huile chaude"]]],
    ],
    signes: ["Deux gros boyaux haute pression du même diamètre entre la pompe et le moteur.", "Pas de distributeur entre les deux.", "Une petite pompe de gavage au bout de la grosse, avec son filtre."],
    confondre: "En circuit ouvert, l'aspiration est bien plus grosse que la pression, et un distributeur choisit le sens.",
    sur: [['dr1500-u', 'Pompe AA4VG125EP4 vers la tête de rotation', 'c', 'P007', null, '12'], ['dr600-mu', 'Pompe hydrostatique HB-047', 'c', 'P003', 'Le manuel donne une pompe de gavage réglée à 350 psi. Le parcours des boyaux est supposé.', '36'], ['lp12-4845', 'Translation : pompe variable et moteurs de roue', 'p', 'P087', 'La valve de balayage (« Flushing Valve ») est à la page P117 ; les deux limiteurs de pression sont sur la pompe.']],
    securite: PRESSION, sources: [S.a4vg, S.a6vm],
    q: ["Comment inverse-t-on le sens d'une transmission hydrostatique ?", ["En inversant le moteur électrique", "En déplaçant un distributeur", "En penchant le plateau de la pompe de l'autre côté"], 2, "Le plateau passe par zéro, puis penche de l'autre côté. Le débit s'inverse sans à-coup."] },
];
