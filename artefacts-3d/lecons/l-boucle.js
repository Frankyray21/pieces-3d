// Leçons : Transmission hydrostatique et moteur à pistons radiaux. Champs expliqués en tête de lecons.js.
import { hydrostatique } from '../meca/hydrostatique.js';
import { radial } from '../meca/radial.js';
import { PRESSION, S } from './sources.js';

export default [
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
  { id: 'radial', nom: 'Moteur de roue à pistons radiaux', f: radial, o: { n: 10, lobes: 9 },
    trajet: ["L'huile sous pression arrive au centre, par le distributeur.", "Elle entre derrière les pistons qui descendent une pente (rouge).", "Quand le piston remonte la pente, il la repousse vers le centre (bleu)."],
    role: "Il fait tourner la roue directement, sans réducteur, avec beaucoup de couple.",
    etapes: [
      ['Les galets descendent la pente', "L'huile pousse un piston vers l'extérieur. Son galet descend la pente d'une came en vagues et la force à tourner.", null, [['Galets', 'Galets'], ['Came', 'Came en vagues']], 0.7],
      ['Les pistons se relaient', "Pendant que les uns poussent (rouge), les autres remontent la pente et se vident (bleu). Il y en a toujours plusieurs qui travaillent.", null, [['Pistons', 'Pistons'], ['Huile', 'Huile dans les cylindres']], 0.7],
      ["Le distributeur tourne avec la came", "Il envoie la pression juste aux pistons qui sont sur une pente descendante.", null, [['Distributeur', 'Distributeur'], ['Bloc', 'Bloc-cylindres fixe']], 0.7],
    ],
    signes: ["Un gros moyeu court, logé dans la jante, sans réducteur à côté.", "Des couvercles ronds et plats, assemblés par une couronne de vis.", "Deux gros boyaux, un petit pour le frein et un drain."],
    confondre: "Un moteur avec réducteur est plus long : petit moteur, frein, puis gros carter d'engrenages.",
    sur: [['lp12-4845', 'Moteurs 1012934 et 1012933', 'c', 'P123', 'Bloc-cylindres, came et disques de frein dessinés au manuel. Le nombre de pistons et de lobes du schéma est supposé.']],
    securite: "Cale les roues avant d'ouvrir le frein ou les boyaux d'un moteur de roue.", sources: [S.poc],
    q: ["Quel signe extérieur distingue un moteur à pistons radiaux d'un moteur avec réducteur ?", ["Il est court, logé dans la roue, sans carter d'engrenages", "Il a un ventilateur", "Il a une chaîne"], 0, "Il a assez de couple pour entraîner la roue directement."] },
];
