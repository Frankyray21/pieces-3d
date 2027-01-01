// Leçons : Frein et couronne à vis. Champs expliqués en tête de lecons.js.
import { frein } from '../meca/frein.js';
import { visCouronne } from '../meca/vis.js';
import { S } from './sources.js';

export default [
  { id: 'frein', nom: 'Frein à disques noyés', f: frein, dehors: true,
    trajet: ["L'huile entre par le petit boyau et remplit l'anneau devant le piston.", "Elle recule le piston contre les ressorts : les disques se libèrent.", "Quand la pression tombe, les ressorts la chassent par le même boyau et le frein serre."],
    role: "Il serre tout seul quand la pression tombe. C'est un frein de sécurité.",
    etapes: [
      ['Sans huile, les ressorts serrent', "Les ressorts poussent le piston contre les disques. Les disques fixes et tournants sont collés : l'arbre est bloqué.", [0.2, 2.6], [['12 ressorts', 'Ressorts'], ['Piston', 'Piston'], ['Arbre', 'Arbre bloqué']], 0.7],
      ["L'huile desserre", "La pression repousse le piston et comprime les ressorts. Les disques se séparent d'un cheveu et l'arbre tourne.", [2.6, 8.2], [['Huile', 'Huile de desserrage'], ['6 disques', 'Disques tournants'], ['7 disques', 'Disques fixes']]],
      ['Une fuite, et il serre', "Dès que la pression tombe, à l'arrêt ou parce qu'un boyau a lâché, les ressorts reprennent le dessus.", [7.8, 11.8], [['12 ressorts', 'Ressorts'], ['Boyau', 'La pression tombe']]],
    ],
    signes: ["Un boîtier rond entre le moteur et le réducteur.", "Un seul petit boyau : la ligne de desserrage.", "Parfois des trous filetés pour desserrer le frein à la main."],
    confondre: "Le frein d'une auto fait le contraire : c'est la pression qui le serre.",
    sur: [['dr600-mu', 'Frein intégré Brevini : 12 ressorts, 7 disques d\'acier, 6 de bronze', 'c', 'P006'], ['cubex-mri-5200', 'Frein Ausco', 'c', 'F07'], ['lp12-4845', 'Frein du moteur de roue', 'c', 'P129'], ['du311', 'Frein intégré au moteur de chenille', 'c', 'P338'], ['cubex-mri-6200', 'Frein de chenille', 'v', null, null, 'P01:F05']],
    securite: "Ses ressorts restent comprimés une fois le frein démonté. Suis la méthode du manuel pour les relâcher.", sources: [S.gft, S.poc],
    q: ["Le boyau de desserrage du frein crève en pente. Que se passe-t-il ?", ["Le frein lâche", "Le frein serre"], 1, "L'huile sert à desserrer. Sans pression, les ressorts bloquent l'arbre."] },
  { id: 'vis', nom: 'Couronne à vis sans fin', f: visCouronne, o: { vis: 2 },
    trajet: ["Chaque moteur reçoit son huile par un orifice (rouge) et la rend par l'autre (bleu).", "Quand on inverse, les deux boyaux échangent leur rôle et la couronne repart dans l'autre sens."],
    allure: 0.45, plein: true,
    role: "Elle fait pivoter la table ou le bras, et aide à tenir la position.",
    etapes: [
      ['La vis pousse les dents', "Un tour de vis fait avancer la couronne d'une seule dent. C'est lent et très fort.", [0.1, 6], [['Vis sans fin', 'Vis et moteur'], ['Couronne', 'Couronne dentée']]],
      ['Les billes portent la charge', "La couronne tourne sur une rangée de billes, entre une bague fixe et une bague mobile. Elle porte le poids et empêche de basculer.", [0.1, 6], [['Billes', 'Billes'], ['Bague', 'Bague fixe']]],
      ['Elle retient en grande partie', "La charge a beaucoup de mal à faire tourner la vis à l'envers. Avec deux vis, le jeu et l'effort sont partagés.", [6.4, 18.7], [['Vis sans fin', 'Vis'], ['Couronne', 'Couronne']]],
    ],
    signes: ["Un anneau plat, avec un ou deux carters cylindriques couchés sur le bord.", "Un petit moteur hydraulique au bout de chaque carter de vis.", "Deux cercles de vis, un sur chaque bague."],
    confondre: "L'actionneur rotatif est un tube : il ne fait pas le tour complet. La couronne, oui.",
    sur: [['dr600-mu', "Entraînements d'orientation HB-018 et HJ-031 (double)", 'c', 'P026', null, '2'], ['lp12-4845', 'Couronnes IMO WDH300', 'c', 'P008', null, '6']],
    securite: "Ne compte pas seulement sur la vis pour retenir une charge : soutiens le bras avant de travailler dessous.", sources: [S.vis],
    q: ["Pourquoi la vis sans fin aide-t-elle à tenir le bras en place ?", ["La couronne peut difficilement faire tourner la vis", "Elle a un cliquet"], 0, "La démultiplication et le frottement sont trop grands pour que la charge remonte facilement jusqu'au moteur."] },
];
