// Leçons : Vérins d'avance. Champs expliqués en tête de lecons.js.
import { avance } from '../meca/verins.js';
import { CHARGE, S } from './sources.js';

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
  { id: 'verin-tele', nom: 'Vérin télescopique', f: avance, o: { type: 'tele' }, vue: [0.12, 1, 0.75], zoom: 1.55,
    trajet: ["Pour sortir, l'huile entre au bout de la tige fixe et remplit le grand volume.", "Elle pousse les étages l'un après l'autre.", "Pour rentrer, elle passe du côté des tiges et chasse l'huile du grand volume. L'alimentation dessinée est un principe."],
    role: "Il donne une longue course tout en restant court une fois replié.",
    etapes: [
      ["Les étages sortent", "Les tubes coulissent l'un dans l'autre. Chacun ajoute sa course à celle du précédent.", [0.4, 6.5], [['Étage', 'Étage intermédiaire'], ['Fût extérieur', 'Fût extérieur']]],
      ["Il se replie", "L'huile change de côté et les étages rentrent. Le vérin replié tient dans un mât court, utile dans une petite galerie.", [7.3, 11.5], [['Tige fixe', 'Tige fixe'], ['Étage', 'Étage intermédiaire']]],
    ],
    signes: ["Deux ou trois diamètres de tubes visibles quand il est sorti.", "Replié, il paraît gros et court pour sa course."],
    confondre: "Le vérin ordinaire a un seul fût et une seule tige.",
    sur: [['du311', 'Vérin du mât HH de 10 pi', 'c', 'P132']],
    securite: CHARGE, sources: [],
    q: ["Quel est l'avantage du vérin télescopique dans une petite galerie ?", ["Il est plus léger", "Il est court replié, avec une longue course"], 1, "Les tubes emboîtés s'additionnent : le mât reste court et la tête voyage loin."] },
];
