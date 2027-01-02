// Leçons : Actionneurs rotatifs. Champs expliqués en tête de lecons.js.
import { actionneur } from '../meca/actionneurs.js';
import { CHARGE, S } from './sources.js';

export default [
  { id: 'helice', nom: 'Actionneur hélicoïdal', f: actionneur, o: { type: 'helice', charge: 'Bras' }, dehors: true, plein: true,
    trajet: ["L'huile sous pression (rouge) arrive à la valve d'équilibrage et descend dans le corps, du côté de la bride.", "Elle pousse le collet du piston. Il glisse vers l'autre bout en tournant.", "L'huile de l'autre côté ressort par le deuxième trou de la valve (bleu).", "Pour revenir, les deux côtés échangent leur rôle."],
    role: "Il change la poussée de l'huile en un demi-tour puissant, dans un seul tube. Sur la DU311, il fait tourner le bras qui amène les tiges.",
    etapes: [
      ["L'huile pousse le piston", "L'huile sous pression entre du côté de la bride et pousse le collet du piston. Le piston glisse vers l'autre bout. L'huile qui s'y trouvait ressort par le deuxième trou. Aucune tige ne sort : tout se passe dans le tube.", [0.6, 5.6], [['Huile du côté de la bride', 'Huile sous pression'], ['Piston denté', 'Piston'], ['Huile du côté du couvercle', "Retour d'huile"], ['Bras', 'Bras']], 0.9, { sur: ['Corps à pattes', "Valve d'équilibrage"], dir: [0.42, 0.5, 1], marge: -0.13 }],
      ["La couronne le fait tourner", "Le piston porte des dents en hélice. Elles glissent dans une couronne dentée taillée dans le corps, qui ne bouge jamais. Suis la dent jaune : elle reste toujours dans le même creux. En avançant, le piston est donc forcé de tourner, comme une vis dans son écrou.", [0.6, 5.6], [['Couronne dentée fixe', 'Couronne fixe'], ['Piston denté', 'Dents du piston']], 0.5, { sur: ['Couronne dentée fixe', 'Piston denté'], dir: [0.3, 0.42, 1], marge: -0.13 }],
      ["Une deuxième hélice ajoute sa rotation", "Voici le piston ouvert d'un quart. Il est denté en dedans aussi, et ces dents-là prennent celles de l'arbre. Elles penchent de l'autre côté : l'arbre tourne donc dans le même sens que le piston, mais plus que lui. D'un bout à l'autre, le piston fait environ un tiers de tour, et l'arbre un demi-tour.", [1000, 1007], [['Piston denté', 'Piston ouvert'], ['Arbre à bride', "Dents de l'arbre"], ['Couronne dentée fixe', 'Couronne fixe']], 0.8, { sur: ['Couronne dentée fixe', 'Piston denté'], dir: [0.25, 0.42, 1], marge: -0.05 }],
      ["Le bras fait un demi-tour", "L'arbre finit par une bride, et le bras s'y boulonne avec huit vis. D'une butée à l'autre, la bride tourne de 180 degrés. Pour le retour, l'huile entre de l'autre côté du piston, et tout repart en sens contraire.", [0.4, 13.4], [['Bras', 'Bras et ses huit vis'], ['Arbre à bride', 'Bride'], ['Corps à pattes', 'Pattes boulonnées au support']], 1.3, { sur: ['Corps à pattes', 'Bras'], dir: [-1, 0.45, 0.8], marge: -0.2 }],
      ["Ce qui tient l'arbre", "L'arbre traverse tout le tube. Le couvercle se visse sur son bout fileté ; des goupilles et des vis le bloquent, et il tourne avec l'arbre. À chaque bout, une bague de guidage porte le poids du bras, une rondelle prend la poussée en long, un joint garde l'huile et un racleur arrête la boue.", [2000, 2007], [["Couvercle vissé sur l'arbre", 'Couvercle, bague et joints'], ['Arbre à bride', 'Bride, bague et joints'], ['Corps à pattes', 'Corps']], 0.5, { sur: ["Couvercle vissé sur l'arbre"], dir: [0.7, 0.35, 1], marge: -0.1 }],
      ["Tenir la charge", "La valve d'équilibrage est vissée sur le corps, sans boyau entre les deux. Quand tu lâches la manette, elle ferme les deux trous. L'huile reste enfermée de chaque côté du piston, et le bras ne peut plus tourner. D'après Parker, elle empêche aussi la rotation si une conduite d'huile lâche.", [4.4, 7.2], [["Valve d'équilibrage", "Valve d'équilibrage"], ['Huile du côté de la bride', 'Huile enfermée'], ['Huile du côté du couvercle', 'Huile enfermée']], 0.6, { sur: ['Corps à pattes', "Valve d'équilibrage"], dir: [0.16, 0.5, 1], marge: -0.22 }],
    ],
    signes: ["Un tube court et épais, posé sur deux pattes, avec une bride à huit trous qui tourne au bout.", "Aucune tige ne sort, même quand le bras tourne.", "Un bloc noir à deux cartouches vissé sur le tube : la valve d'équilibrage, repère 19 sur la DU311."],
    confondre: "Un vérin a une tige qui sort. L'actionneur à crémaillères a quatre tubes autour d'un boîtier carré. Un moteur hydraulique tourne sans fin ; celui-ci s'arrête au bout de sa course.",
    sur: [
      ['du311', 'Actionneur rotatif du bras de tiges', 'c', 'P080', "Le titre de la feuille donne 180 degrés. Il y en a deux, un en haut et un en bas du bras (feuille P070, repère 1). Le nombre de dents n'est pas dans le manuel : ici il est supposé."],
      ['epiroc-diamec-u6', 'Manipulateur de tiges RHS', 'p', 'P03'],
    ],
    securite: CHARGE, sources: [S.helac],
    q: ["Pourquoi l'arbre tourne-t-il plus que le piston ?", ["Il a plus de dents que le piston", "Ses dents penchent de l'autre côté", "L'huile pousse aussi sur ses dents", "Le poids du bras l'entraîne plus loin"], 1, "Le piston tourne déjà à cause de la couronne. Les dents de l'arbre penchent de l'autre côté : en glissant, le piston ajoute une deuxième rotation dans le même sens."] },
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
