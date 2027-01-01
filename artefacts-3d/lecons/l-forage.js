// Leçons : Mandrin, porte-tige, treuil, marteau. Champs expliqués en tête de lecons.js.
import { mandrin, porteTige } from '../meca/serrage.js';
import { marteau, treuil } from '../meca/treuils.js';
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
  { id: 'treuil', nom: 'Treuil à câble', f: treuil, o: { z1: 14, z2: 28 },
    trajet: ["L'huile entre dans le moteur par un orifice (rouge) et ressort par l'autre (bleu).", "Pour dérouler le câble, les deux boyaux échangent leur rôle."],
    allure: 0.35, plein: true,
    role: "Il remonte la carotte : le câble descend l'outil dans les tiges et ramène le tube intérieur.",
    etapes: [
      ['La chaîne ralentit le tambour', "Le moteur hydraulique tourne un pignon de 14 dents, et la chaîne une roue de 28 dents : le tambour tourne deux fois moins vite, avec deux fois plus de force.", null, [['Pignon', 'Pignon de 14 dents'], ['Roue', 'Roue de 28 dents'], ['Moteur orbital : corps', 'Moteur']]],
      ['Le guide range le câble', "Une vis à filets croisés fait aller le guide d'un bout à l'autre, puis le ramène, sans changer de sens de rotation. Le câble se range spire contre spire.", null, [['Vis', 'Vis à filets croisés'], ['Guide', 'Guide-câble'], ['Tambour', 'Tambour']]],
    ],
    // Treuils de la famille Wireline : le moteur tourne le tambour, la chaîne ne sert qu'au guide-câble (étape 1 sur ces foreuses).
    variante: { sur: ['dr1500-u', 'dr600-mu', 'lp12-4845'], etape: ['Le moteur tourne le tambour directement', "Le moteur hydraulique est monté au bout du tambour. À l'autre bout, une chaîne relie une petite roue de 14 dents à une grande roue : elle ne sert qu'à tourner lentement la vis du guide-câble.", null, [['Moteur orbital : corps', 'Moteur'], ['Roue de 14 dents', 'Roue de 14 dents'], ['Roue de ', 'Grande roue, sur la vis']]] },
    signes: ["Un tambour à joues, avec un câble fin et long.", "Une chaîne sous carter à un bout.", "Une vis brillante à losanges devant le tambour."],
    confondre: null,
    sur: [['stm-1500', 'Chaîne 80, 14 et 28 dents ; moteur White RE12', 'c', 'P042', 'Le guide a sa propre chaîne 35, de 11 à 70 dents (P040).'], ['dr1500-u', 'XW-2100, 14 et 52 dents', 'c', 'P014'], ['dr600-mu', 'Wireline 900M, 14 et 60 dents', 'c', 'P024'], ['lp12-4845', 'XW-900, 14 et 50 dents', 'c', 'P012', null, '!'], ['epiroc-diamec-u6', 'Palan au câble', 'c', 'P02', "L'entraînement par chaîne est supposé.", 'P02:8']],
    securite: "Ne guide jamais le câble avec la main et reste hors de sa ligne quand il est tendu.", sources: [S.croix],
    q: ["Comment le guide-câble repart-il dans l'autre sens au bout du tambour ?", ["Le moteur s'inverse", "La vis a deux filets croisés qui se rejoignent aux bouts"], 1, "Le doigt du guide passe d'un filet à l'autre. La vis tourne toujours dans le même sens."] },
  { id: 'marteau', nom: 'Marteau fond de trou', f: marteau, dehors: true, zoom: 1.35,
    trajet: ["L'air descend au centre des tiges.", "Il remplit la chambre sous le piston et le soulève.", "Il passe au-dessus et lance le piston sur le taillant.", "Il sort par le taillant et remonte les déblais autour des tiges."],
    fluide: "l'air", allure: 0.5,
    role: "Il frappe la roche directement au fond du trou, avec de l'air comprimé.",
    etapes: [
      ["L'air soulève le piston", "L'air descend par les tiges et passe sous le piston, qui recule. Le mouvement est ralenti ici.", null, [['Piston', 'Piston frappeur'], ["Air au-dessus", 'Air']], 0.12],
      ['Il le lance sur le taillant', "L'air passe ensuite au-dessus et projette le piston contre le taillant. Les boutons de carbure écrasent la roche.", null, [['Taillant', 'Taillant à boutons'], ['Roche', 'Roche']], 0.2],
      ["L'air remonte les déblais", "L'air usé sort par le taillant, nettoie le fond et remonte les éclats autour des tiges. La rotation place les boutons sur de la roche neuve à chaque coup.", null, [['Remontée', 'Déblais'], ['Fourreau', 'Fourreau']], 0.5],
    ],
    signes: ["Un long tube d'acier lisse, vissé au bout des tiges.", "Un taillant plus large que le tube, à boutons ronds et trous d'air."],
    confondre: "La couronne diamantée est creuse et coupe une carotte : elle n'a pas de marteau.",
    sur: [['cubex-mri-5200', 'Forage au marteau', 'c', null, "Le marteau monté se lit sur l'outil."], ['cubex-mri-6200', 'Forage au marteau', 'c', null], ['du311', 'Forage au marteau', 'c', null], ['du311-std', 'Forage au marteau', 'c', null]],
    securite: "Reste loin du trou quand l'air est ouvert : les déblais sortent vite. Porte lunettes et protection contre le bruit.", sources: [S.dth],
    q: ["Où se trouve le piston qui frappe ?", ["Dans la tête, en haut du mât", "Au fond du trou, juste derrière le taillant"], 1, "Il frappe directement le taillant : le choc ne se perd pas dans la longueur des tiges."] },
];
