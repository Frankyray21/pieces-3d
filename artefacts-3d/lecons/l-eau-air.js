// Leçons : Pompe à eau et surcompresseur d'air. Champs expliqués en tête de lecons.js.
import { surcompresseur, triplex } from '../meca/eau-air.js';
import { S } from './sources.js';

export default [
  { id: 'triplex', nom: 'Pompe à eau à trois plongeurs', f: triplex,
    trajet: ["L'eau arrive par la conduite du bas.", "Quand un plongeur recule, le clapet du bas s'ouvre et la chambre se remplit.", "Quand il avance, le clapet du bas se ferme et celui du haut s'ouvre.", "L'eau sort sous pression par la conduite du haut.", "À côté, l'huile (rouge et bleu) fait tourner le moteur de la pompe."],
    fluide: "l'eau",
    role: "Elle envoie l'eau de forage sous pression jusqu'à la couronne, au fond du trou.",
    etapes: [
      ["Trois plongeurs, décalés d'un tiers de tour", "Le moteur fait tourner le vilebrequin. Ses trois manetons sont décalés d'un tiers de tour, et chacun pousse une bielle. La crosse glisse tout droit dans son guide et mène son plongeur, une tige lisse de céramique. Il y en a toujours au moins un qui avance.", [0, 7], [['Vilebrequin', 'Vilebrequin'], ['Bielles', 'Bielles'], ['Crosses', 'Crosses dans leurs guides'], ['Plongeurs', 'Plongeurs de céramique']], 1, { sur: ['Bielles', 'Crosses', 'Plongeurs'], dir: [-0.75, 0.9, 0.3], marge: 0 }],
      ["Le plongeur recule : l'eau entre", "Le plongeur sort de la chambre et laisse un vide derrière lui. L'eau de la conduite (bleu pâle) pousse la plaque du bas, comprime son petit ressort et remplit la chambre. En haut, la pression de la sortie tient l'autre clapet fermé.", [10.5, 16.5], [["Clapet d'aspiration", "Clapet d'aspiration, ouvert"], ['Clapet de refoulement', 'Clapet de refoulement, fermé'], ['Plongeurs', 'Le plongeur recule']], 1, { sur: ['Sièges', 'Eau dans la chambre'], dir: [-1, 0.16, 0.26], marge: -0.12 }],
      ["Il avance : l'eau sort sous pression", "Le plongeur revient et prend la place de l'eau. Le clapet du bas se referme. La pression monte (bleu vif), soulève le clapet du haut, et l'eau part dans la galerie de sortie. Les trois cylindres poussent dans la même galerie.", [21.75, 27.75], [['Clapet de refoulement', 'Clapet de refoulement, ouvert'], ["Clapet d'aspiration", "Clapet d'aspiration, fermé"], ['Plongeurs', 'Le plongeur avance']], 1, { sur: ['Sièges', 'Eau dans la chambre'], dir: [-1, 0.42, 0.5], marge: -0.12 }],
      ["L'eau d'un côté, l'huile de l'autre", "Le plongeur glisse dans des garnitures qui retiennent l'eau. Plus loin, un joint à lèvre essuie la tige et garde l'huile dans le carter. Entre les deux, l'espace est ouvert et percé au fond : ce qui fuit tombe dehors au lieu d'aller dans l'huile.", [29.5, 36.5], [['Garnitures', "Garnitures : elles retiennent l'eau"], ["Joints d'huile", "Joint : il retient l'huile"], ["Bain d'huile", 'Huile du carter']], 1, { sur: ['Garnitures'], dir: [-1, 0.3, -0.12], marge: 0.45 }],
      ['Si la sortie se ferme', "La pompe ne peut pas s'arrêter de pousser : chaque tour envoie le même volume d'eau. Ferme la valve de sortie, et la pression monte d'un coup. La soupape de sûreté s'ouvre, et l'eau retourne à l'aspiration. Sans elle, un boyau ou la pompe casserait.", [40, 54], [['Valve de sortie', 'Valve de sortie'], ['Soupape', 'Soupape de sûreté'], ['Manomètre', 'Manomètre']], 1, { sur: ['Sortie', 'Soupape', 'Manomètre', 'Valve'], dir: [0.3, 0.28, 1], marge: -0.05 }],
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
