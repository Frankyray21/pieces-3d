// Leçons : Pompe à eau et surcompresseur d'air. Champs expliqués en tête de lecons.js.
import { surcompresseur, triplex } from '../meca/eau-air.js';
import { S } from './sources.js';

export default [
  { id: 'triplex', nom: 'Pompe à eau à trois plongeurs', f: triplex,
    trajet: ["L'eau arrive par la conduite du bas.", "Quand un plongeur recule, le clapet du bas s'ouvre et la chambre se remplit.", "Quand il avance, le clapet du bas se ferme et celui du haut s'ouvre.", "L'eau sort sous pression par la conduite du haut.", "À côté, l'huile (rouge et bleu) fait tourner le moteur de la pompe."],
    fluide: "l'eau",
    role: "Elle envoie l'eau de forage sous pression jusqu'à la couronne, au fond du trou.",
    etapes: [
      ['Trois plongeurs décalés', "Le vilebrequin pousse trois plongeurs, chacun décalé d'un tiers de tour. Il y en a toujours un qui pousse : le débit reste presque régulier.", null, [['Vilebrequin', 'Vilebrequin'], ['Plongeurs', 'Plongeurs']]],
      ['Aspirer', "Quand le plongeur recule, le clapet du bas se lève et l'eau remplit la chambre. Le clapet du haut reste fermé.", null, [['Arrivée', "Arrivée d'eau"], ['Clapets', 'Clapets à bille']], 0.6],
      ['Refouler', "Quand le plongeur avance, le clapet du bas se ferme et celui du haut s'ouvre. L'eau part sous pression.", null, [['Eau sous', 'Eau sous pression'], ['Bloc', 'Sièges de clapets']], 0.6],
    ],
    signes: ["Un carter de vilebrequin d'un côté, un bloc de laiton ou d'acier de l'autre.", "Trois bouchons de clapet alignés sur le dessus du bloc, souvent trois autres devant.", "Un manomètre et une soupape de sûreté sur la sortie."],
    confondre: "Une pompe centrifuge a un corps en escargot et pas de bouchons de clapet.",
    sur: [['dr600-mu', 'Pratissoli KF40, moteur orbital HA-028', 'c', 'P004'], ['dr1500-u', 'Pratissoli KF40, moteur HA-028', 'c', 'P010'], ['stm-1500', 'Bean 435, moteur White, sur la tub à eau', 'c', 'P036', "La pompe vient du manuel. La tub et le trajet des boyaux n'y sont pas : leur forme est supposée.", '!'], ['cubex-mri-5200', 'Pompe à eau et moteur', 'c', 'F12', 'Le nombre de plongeurs reste à vérifier.'], ['lp12-4845', 'Pompe triplex de la cassette de forage', 'p', null, 'Placée d\'après les plans et les photos.', 'P001:7'], ['cubex-mri-6200', 'Pompe à eau et moteur', 'v', null, 'Repris de la 5200.', 'P01:F11.35'], ['du311', 'Pompe à eau', 'p', 'P326'], ['du311-std', 'Pompe à eau', 'p', 'P340']],
    securite: "Ne ferme jamais la sortie d'une pompe à pistons en marche : elle continue de pousser et la pression monte jusqu'à la soupape de sûreté ou la rupture.", sources: [S.kf],
    q: ["Pourquoi trois plongeurs plutôt qu'un ?", ["Pour garder un débit presque régulier", "Pour en avoir deux de rechange", "Pour chauffer l'eau"], 0, "Décalés d'un tiers de tour, ils se relaient : l'un pousse toujours pendant que les autres se remplissent."] },
  { id: 'surcompresseur', nom: "Surcompresseur d'air", f: surcompresseur,
    trajet: ["L'air entre par le clapet d'aspiration quand le piston descend (bleu pâle).", "Le piston remonte et le comprime : il chauffe (orange).", "Le clapet de refoulement s'ouvre et l'air part vers le marteau."],
    fluide: "l'air",
    role: "Il reprend l'air du réseau de la mine et le comprime encore, pour donner assez de force au marteau.",
    etapes: [
      ["L'air entre", "Le piston descend. Le clapet d'aspiration s'ouvre et l'air du réseau remplit le cylindre (bleu).", null, [['Clapets', 'Clapets'], ['Air dans', 'Air dans les cylindres']], 0.6],
      ["L'air est comprimé", "Le piston remonte et réduit le volume. L'air chauffe (orange), puis sort par le clapet de refoulement.", null, [['Pistons', 'Pistons'], ['Passage', "Passage de l'air"]], 0.6],
      ['Plusieurs cylindres, un maneton', "Les cylindres en éventail partagent le même vilebrequin. Le volant et la courroie gardent la rotation régulière.", null, [['Vilebrequin', 'Vilebrequin'], ['Volant', 'Volant et courroie']]],
    ],
    signes: ["Cylindres à ailettes de refroidissement, en V ou en éventail.", "Gros volant à courroies.", "Gros boyaux d'air à l'entrée et à la sortie."],
    confondre: "Un moteur diesel a des injecteurs et un échappement ; le compresseur n'en a pas.",
    sur: [['cubex-mri-5200', 'Surcompresseur dans la foreuse', 'c', 'F09', null, '21'], ['du311', 'Le Roi', 'c', 'P282'], ['du311-std', 'Compresseur seul', 'c', 'P440']],
    securite: "L'air comprimé garde beaucoup d'énergie. Purge les réservoirs et les boyaux, et attache les raccords avant de remettre en pression.", sources: [],
    q: ["Quelle Cubex du catalogue a un surcompresseur dans la foreuse ?", ["La 5200", "La 6200"], 0, "Dans cette flotte, les 5200 en ont un, les 6200 n'en ont pas."] },
];
