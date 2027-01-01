// Leçons : Vérins d'avance. Champs expliqués en tête de lecons.js.
import { avance } from '../meca/verins.js';
import { CHARGE, S } from './sources.js';

const V = {
  bases: ['Power & Motion, les vérins : surfaces, force et vitesse', 'https://powermotiontech.com/technologies/cylinders-actuators/article/21887822/cylinders-the-basics-and-more'],
  tele: ['Power & Motion, les vérins télescopiques', 'https://www.powermotiontech.com/technologies/cylinders-actuators/article/21884652/telescoping-cylinders-go-the-extra-distance'],
  joints: ["Power & Motion, les joints d'un vérin", 'https://powermotiontech.com/technologies/seals/article/21118898/seals-for-hydraulic-cylinders'],
};

export default [
  { id: 'verin-corps', nom: "Vérin d'avance", f: avance, o: { type: 'corps' }, vue: [0.12, 1, 0.75], zoom: 1.55,
    trajet: ["L'huile entre d'un côté du piston (rouge).", "Elle pousse : le fût et la table avancent.", "L'huile de l'autre côté ressort (bleu).", "Pour revenir, les deux côtés échangent leur rôle."],
    role: "Il pousse la tête de rotation vers le trou et la ramène. C'est lui qui donne le poids sur l'outil.",
    etapes: [
      ["Avancer", "La tige est ancrée au mât. L'huile entre dans le fût, qui se déplace et tire la table avec la tête.", [0.4, 6.5], [["Vérin d'avance", 'Fût mobile'], ['Ancrage', 'Tige ancrée'], ['Table', 'Table et tête']]],
      ['Reculer', "L'huile passe de l'autre côté du piston. La tête revient chercher la tige suivante.", [7.3, 11.5], [["Vérin d'avance", 'Fût mobile'], ['Glissière', 'Glissière']]],
      ['La force dépend de la surface', "Du côté de la tige, il y a moins de surface pour l'huile. À pression égale, le vérin y a moins de force, mais il va plus vite.", [0.4, 11.5], [['Attache', 'Attache à la table'], ["Vérin d'avance", 'Vérin']]],
    ],
    signes: ["Un long cylindre couché dans la poutre du mât, sous la table.", "Deux boyaux, un à chaque bout du fût ou les deux par la tige."],
    confondre: "Le vérin télescopique montre deux ou trois diamètres emboîtés.",
    sur: [['stm-1500', "Vérin d'avance", 'c', 'P021'], ['dr1500-u', 'Vérin de 61 po', 'c', 'P005'], ['dr600-mu', 'Vérin HF-026 de 40 po', 'c', 'P016', null, '3'], ['lp12-4845', 'Vérin de 41 po', 'c', 'P014', null, '9'], ['du311-std', "Vérin d'avance de 6 pi", 'c', 'P070', 'Son montage exact reste à vérifier.']],
    securite: CHARGE, sources: [S.cchst],
    q: ["À la même pression, de quel côté un vérin à simple tige pousse-t-il le plus fort ?", ["Du côté sans tige", "Du côté de la tige", "Pareil des deux côtés"], 0, "La tige occupe une partie du piston. Il reste moins de surface de ce côté, donc moins de force."] },
  { id: 'verin-double', nom: 'Vérin à double tige', f: avance, o: { type: 'double' }, vue: [0.12, 1, 0.75], zoom: 1.55,
    trajet: ["L'huile entre d'un côté du piston fixe (rouge).", "Elle pousse sur le bout du fût, qui avance avec la table.", "La même quantité ressort de l'autre côté (bleu)."],
    role: "Il pousse et tire avec la même force et à la même vitesse.",
    etapes: [
      ['La tige traverse tout', "Elle est fixée aux deux bouts du mât et ne bouge pas. C'est le fût qui voyage avec la table.", [0.4, 6.5], [['Tige traversante', 'Tige fixe'], ['Fût', 'Fût mobile']]],
      ['Deux côtés pareils', "Il y a une tige de chaque côté du piston. Les surfaces sont égales, donc la force et la vitesse aussi.", [7.3, 11.5], [['Huile', 'Huile'], ['Table', 'Table et tête']]],
    ],
    signes: ["On voit la tige chromée des deux côtés du fût.", "La tige est ancrée aux deux bouts du mât."],
    confondre: "Le vérin ordinaire n'a de tige que d'un côté.",
    sur: [['cubex-mri-5200', "Vérins d'avance du mât", 'c', 'F14', null, '3'], ['cubex-mri-6200', "Vérins d'avance", 'v', null, 'Le mât Orion est différent : aucun dessin au dossier.', 'P01:F14'], ['epiroc-diamec-u6', "Vérin d'avance à action directe", 'p', 'P02', "Epiroc annonce la même force et la même vitesse dans les deux sens : une tige traversante le permet. Aucune coupe ne le montre.", 'P02:1']],
    securite: CHARGE, sources: [S.u6],
    q: ["Pourquoi un vérin à double tige a-t-il la même force dans les deux sens ?", ["Il a deux pompes", "Les deux faces du piston ont la même surface"], 1, "La tige enlève autant de surface d'un côté que de l'autre."] },
  { id: 'verin-tele', nom: "Vérin d'avance à deux étages", f: avance, o: { type: 'tele' }, oSur: { 'cubex-mri-5200': { fut: 'rouge' } }, vue: [-0.55, 0.42, 1], zoom: 1.1, dehors: true,
    trajet: ["Pour avancer, l'huile sous pression (rouge) va à deux endroits : au bout de la tige, du côté du trou, et à l'orifice du fût du même côté.", "Dans la tige creuse, elle file jusqu'au piston central et sort par des trous percés à son pied. Elle pousse sur le bout du tube.", "Dans le fût, elle entre entre le piston du tube et le presse-étoupe. Elle pousse sur le bout du fût.", "De l'autre côté de chaque piston, la même quantité d'huile ressort par l'autre tige et par l'autre orifice (bleu).", "Pour reculer, le rouge et le bleu échangent leur place dans les deux étages."],
    role: "Il pousse la tête vers le trou et la ramène. Ses deux étages lui donnent une course plus longue qu'un vérin ordinaire dans le même mât.",
    etapes: [
      ["Ce qui tient, ce qui bouge", "Les deux tiges sont boulonnées aux deux bouts du mât : elles ne bougent jamais. Un tube coulisse sur les tiges. Un fût plus gros coulisse sur le tube, et la table est accrochée au fût.", [0.5, 6.9], [['Tiges', 'Tige creuse, fixe'], ['Tube', 'Tube intermédiaire'], ['Fût', 'Fût'], ['Table', 'Table et tête']], 1.3, { sur: ['Tiges'], dir: [-0.45, 0.42, 1], marge: -0.12 }],
      ["L'huile passe dans la tige", "Les tiges sont percées d'un bout à l'autre. L'huile entre par le coude, au bout du mât, et sort au pied du piston central, qui ne bouge pas. Elle remplit la chambre entre ce piston et le bout du tube : c'est le tube qui s'en va.", [2.6, 3.7], [['Piston central', 'Piston central, fixe'], ['Tiges', 'Tige percée'], ['Presse-étoupe avant du tube', 'Bout du tube'], ['Huile du côté du trou', 'Huile sous pression']], 0.4, { sur: ['Piston central', 'Presse-étoupe avant du tube'], dir: [0.12, 0.42, 1], marge: 0.02 }],
      ["Premier étage : le fût part", "L'huile entre aussi dans le fût, entre le piston du tube et le presse-étoupe. Le fût glisse sur le tube et emmène la table. En principe il part le premier, parce que l'huile y trouve un peu plus de surface : 7,1 po² contre 6,5 po² pour le tube sur la STM-1500.", [0.5, 2.7], [['Fût', 'Fût'], ['Piston du tube', 'Piston du tube'], ['Huile des orifices', 'Orifices du fût'], ['Collier', 'Collier à tourillons']], 0.6, { sur: ['Tube intermédiaire'], dir: [-0.4, 0.42, 1], marge: 0.02 }],
      ["Deuxième étage : le tube suit", "Le fût arrive au bout du tube. Le tube glisse alors sur les tiges et emporte le fût et la table. Les deux courses s'additionnent : 1 808 mm en tout sur la STM-1500.", [2.6, 6.9], [['Tube', 'Tube'], ['Fût', 'Fût en butée sur le tube'], ['Tiges', 'Tige fixe']], 1, { sur: ['Tiges'], dir: [-0.45, 0.42, 1], marge: -0.12 }],
      ["Le retour", "L'huile change de côté dans les deux étages. Le fût revient le premier, puis le tube. Il y a une tige de chaque côté de chaque piston : la foreuse tire aussi fort qu'elle pousse.", [8.1, 14.6], [['Huile du côté arrière', 'Pression pour reculer'], ['Huile du côté du trou', "Retour d'huile"], ['Fût', 'Fût']], 1.4, { sur: ['Tiges'], dir: [-0.45, 0.42, 1], marge: -0.12 }],
      ["Ce qui retient l'huile", "Chaque tube finit par un presse-étoupe vissé. De dehors en dedans : un racleur qui essuie la boue, un joint en U qui arrête l'huile, une bague qui guide. Chaque piston porte un joint au milieu et un segment de chaque côté.", [1.2, 2.6], [['Presse-étoupes du fût', 'Presse-étoupe du fût'], ['Presse-étoupe avant du tube', 'Presse-étoupe du tube'], ['Piston central', 'Joint et segments du piston']], 0.5, { sur: ['Presse-étoupe avant du tube'], dir: [0.3, 0.42, 1], marge: 0.35 }],
    ],
    signes: ["Trois diamètres emboîtés : un fût gros et court, un tube plus mince qui dépasse des deux bouts, puis une tige encore plus mince.", "Un boyau au bout de chaque tige, aux deux bouts du mât, et deux autres sur le fût."],
    confondre: "S'il n'y a qu'un seul diamètre de tige entre le fût et le bout du mât, c'est un vérin à double tige ordinaire. Il ne s'allonge pas non plus comme le vérin télescopique d'un camion à benne : ses tiges restent en place.",
    sur: [
      ['stm-1500', "Vérin d'avance", 'c', 'P021', "Le manuel donne les diamètres : tiges de 2 po, piston central de 3 1/2 po, piston du tube de 5 po. Il ne dit pas quel étage part le premier.", '17'],
      ['du311', 'Vérin du mât HH de 10 pi', 'c', 'P132', "Coupe du manuel : tiges percées (12 et 13), petit piston (14), tube (7), gros piston en deux moitiés (8 et 9), fût (6)."],
      ['du311-std', "Vérin d'avance de 6 pi", 'c', 'P070', 'Coupe du manuel : petit piston de 3 1/8 po, tube central avec son piston, deux tiges percées.'],
      ['cubex-mri-5200', "Vérin d'avance du mât", 'c', 'F14', "Le dessin montre les trois diamètres, et le schéma hydraulique F19 les deux étages. L'intérieur n'est pas dessiné.", '3'],
      ['cubex-mri-6200', "Vérin d'avance", 'v', null, 'Le mât Orion est différent : aucun dessin au dossier.', 'P01:F14'],
    ],
    securite: CHARGE, sources: [V.tele, V.joints, S.cchst],
    q: ["Pourquoi donner deux étages à un vérin dont la tige est tenue aux deux bouts du mât ?", ["Pour pousser deux fois plus fort", "Pour que sa course dépasse la moitié du mât", "Pour raccourcir les tiges quand il se replie", "Pour garder un étage de secours"], 1, "Avec un seul étage, le fût et sa course doivent tenir bout à bout entre les deux ancrages : la course reste plus courte que la moitié. Ici, le tube avance, et le fût avance encore sur lui. La force ne double pas, car chaque étage pousse avec sa propre surface. Les tiges sont boulonnées et ne se replient pas. Et les deux étages travaillent à chaque course."] },
];
