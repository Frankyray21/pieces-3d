// Leçons : Actionneurs rotatifs. Champs expliqués en tête de lecons.js.
import { actionneur } from '../meca/actionneurs.js';
import { CHARGE, S } from './sources.js';

export default [
  { id: 'helice', nom: 'Actionneur hélicoïdal', f: actionneur, o: { type: 'helice', charge: 'Bras' }, dehors: true,
    trajet: ["L'huile entre par l'orifice d'un bout du tube.", "Elle pousse le piston, qui glisse et tourne.", "L'huile de l'autre bout ressort par le deuxième orifice."],
    role: "Il change la poussée d'un piston en rotation puissante, dans un seul tube.",
    etapes: [
      ["L'huile pousse le piston", "Le piston glisse dans le corps. Ses dents extérieures suivent une hélice fixe : il est forcé de tourner en avançant.", [7.9, 13], [['Piston', 'Piston hélicoïdal'], ['Couronne', 'Hélice fixe']]],
      ["L'arbre tourne deux fois plus", "À l'intérieur, une deuxième hélice en sens contraire ajoute sa rotation à la première. L'arbre et le bras tournent d'autant.", [7.9, 13], [['Arbre', 'Arbre et bras'], ['Piston', 'Double hélice']]],
      ['Retour, puis maintien', "L'huile de l'autre côté ramène le piston. Les deux côtés fermés, le bras reste en place.", [2.7, 7.8], [['Huile', 'Huile des deux côtés'], ['Corps', 'Corps']]],
    ],
    signes: ["Un tube épais et lisse, avec un arbre ou des brides qui tournent aux deux bouts.", "Deux orifices sur le tube. Aucune tige ne sort.", "Souvent une valve d'équilibrage vissée dessus."],
    confondre: "Un vérin a une tige qui sort. Ici rien ne sort : ça tourne sur place.",
    sur: [['cubex-mri-5200', 'Actionneur rotatif du support de mât', 'c', 'F08', 'Le type hélicoïdal est probable.', '15'], ['du311', 'Actionneur rotatif, 180 degrés', 'c', 'P080', 'Le type hélicoïdal est probable.'], ['epiroc-diamec-u6', 'Manipulateur de tiges RHS', 'p', 'P03'], ['cubex-mri-6200', 'Pivotement du mât', 'v', null]],
    securite: CHARGE, sources: [S.helac],
    q: ["Tu vois un gros tube lisse à deux orifices, sans tige qui sort, et un bras qui tourne au bout. C'est quoi ?", ["Un vérin", "Un actionneur rotatif", "Un accumulateur"], 1, "Rien ne sort et le bout tourne : c'est un actionneur rotatif."] },
  { id: 'cremaillere', nom: 'Actionneur à crémaillères', f: actionneur, o: { type: 'cremaillere' },
    trajet: ["L'huile entre dans deux cylindres opposés (rouge).", "Elle pousse une crémaillère de chaque côté du pignon.", "Les deux autres cylindres se vident (bleu)."],
    role: "Il fait pivoter le mât avec deux barres dentées qui poussent un même pignon.",
    etapes: [
      ['Deux poussées contraires', "L'huile pousse une crémaillère dans un sens et l'autre dans le sens opposé. Les deux tournent le pignon du même côté.", [9.5, 15.6], [['Crémaillères', 'Crémaillères'], ['Pignon', 'Pignon et support']]],
      ['Inverser', "L'huile change de côté dans les deux cylindres, et le mât repart dans l'autre sens. Comme les efforts s'équilibrent, l'arbre n'est pas poussé de travers.", [3.2, 9.3], [['Cylindres', 'Cylindres'], ['Huile', 'Huile']]],
    ],
    signes: ["Deux cylindres parallèles de chaque côté d'un boîtier carré.", "Un arbre à clavette ou à cannelures au centre."],
    confondre: "L'actionneur hélicoïdal est un seul tube rond, dans l'axe de rotation.",
    sur: [['du311-std', 'Actionneur rotatif', 'c', 'P174']],
    securite: CHARGE, sources: [],
    q: ["Pourquoi deux crémaillères plutôt qu'une ?", ["Pour doubler le couple sans pousser l'arbre de côté", "Pour en avoir une de secours"], 0, "Elles poussent de part et d'autre du pignon : les efforts de côté s'annulent."] },
];
