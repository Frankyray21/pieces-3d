// Leçons : Mandrin, serre-tiges et porte-tige. Champs expliqués en tête de lecons.js.
import { mandrin, porteTige } from '../meca/serrage.js';
import { S } from './sources.js';

export default [
  { id: 'mandrin', nom: 'Mandrin et serre-tiges', f: mandrin, dehors: true, zoom: 1.7,
    trajet: ["L'huile entre dans la chambre annulaire.", "Elle pousse le piston et le bol contre les ressorts : les mors s'ouvrent.", "Quand la pression tombe, les ressorts chassent l'huile et le mandrin serre."],
    role: "Ils serrent la tige. Le mandrin tourne avec elle ; le serre-tiges, fixe, la retient au pied du mât.",
    etapes: [
      ['Les ressorts serrent', "Dix-huit ressorts poussent un bol conique. En glissant sur la pente, il ferme neuf mors sur la tige. Aucune huile n'est nécessaire.", [0.2, 3.7], [['18 ressorts', 'Ressorts'], ['Bol', 'Bol conique'], ['9 mors', 'Mors']]],
      ["L'huile desserre", "La pression pousse le piston, recule le bol et comprime les ressorts. Les mors s'écartent et la tige glisse.", [3.7, 7.6], [['Chambre', "Chambre d'huile"], ['Piston', 'Piston'], ['Tige', 'Tige libre']]],
      ['Sans pression, il resserre', "Dès que l'huile s'en va, les ressorts referment les mors. Si un boyau lâche, le train de tiges reste tenu.", [7.2, 8.9], [['18 ressorts', 'Ressorts'], ['9 mors', 'Mors fermés']], 0.6],
    ],
    signes: ["Un gros cylindre court, percé au centre, traversé par la tige.", "Un seul boyau : l'huile ne sert qu'à ouvrir.", "Le mandrin est sur la tête, le serre-tiges au pied du mât."],
    confondre: "Le porte-tige à gaz a des vérins visibles et des coins, pas de ressorts.",
    sur: [['stm-1500', 'Mandrin Boyles H et serre-tiges 12HH', 'c', 'P052'], ['dr1500-u', 'Boyles 12HH, 12,5 degrés', 'c', 'P018'], ['dr600-mu', 'Boyles 12HH, 1500 psi au plus', 'c', 'P019'], ['lp12-4845', 'Boyles 12HH, 18 ressorts', 'c', 'P022']],
    securite: "Ne desserre jamais le mandrin et le serre-tiges en même temps : le train tomberait dans le trou, ou en sortirait dans un trou montant.", sources: [],
    q: ["Qu'est-ce qui serre la tige dans un mandrin Boyles ?", ["La pression d'huile", "Les ressorts"], 1, "Les ressorts serrent, l'huile libère. C'est ce qui rend le mandrin sûr si la pression tombe."] },
  { id: 'porte-tige', nom: 'Porte-tige à gaz', f: porteTige,
    trajet: ["L'huile entre du côté de la tige des deux petits vérins.", "Elle recule les coins et comprime l'azote : les mors s'ouvrent.", "Quand la pression tombe, l'azote chasse l'huile et les mors serrent."],
    role: "Il retient le train de tiges de la Diamec U6 avec un ressort à gaz.",
    etapes: [
      ['Le gaz serre', "Le gaz comprimé pousse les coins. Ils glissent sur leur pente et ferment les mors sur la tige.", [0.1, 2.3], [['Vérins', 'Gaz sous pression'], ['Coins', 'Coins'], ['Mors', 'Mors']], 0.7],
      ["L'huile ouvre", "La pression d'huile repousse les coins et comprime le gaz. Les mors s'écartent et la tige passe.", [2.4, 5.8], [['Coins', 'Coins reculés'], ['Tige', 'Tige libre']]],
      ['Il se referme tout de suite', "Si la pression tombe, le gaz se détend et les mors se referment aussitôt.", [5.7, 6.9], [['Vérins', 'Le gaz se détend'], ['Mors', 'Mors fermés']], 0.4],
    ],
    signes: ["Un cadre rigide au pied de la glissière, avec deux vérins courts.", "Une valve de gonflage et une étiquette de pression de gaz."],
    confondre: "Le serre-tiges Boyles est un cylindre fermé à ressorts d'acier.",
    sur: [['epiroc-diamec-u6', 'Porte-tige à ressort à gaz', 'c', 'P02', "La forme intérieure, avec ses coins, est une supposition.", 'P02:3']],
    securite: "Le gaz reste sous pression même quand la foreuse est arrêtée. Suis le manuel pour le vider.", sources: [S.u6],
    q: ["Que devient le porte-tige de la U6 si la pression d'huile tombe ?", ["Il s'ouvre", "Il se referme aussitôt"], 1, "C'est le gaz qui serre. L'huile ne sert qu'à ouvrir."] },
];
