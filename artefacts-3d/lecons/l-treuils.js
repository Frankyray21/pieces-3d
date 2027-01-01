// Leçons : Treuil, marteau fond de trou, émerillon. Champs expliqués en tête de lecons.js.
import { marteau, treuil } from '../meca/treuils.js';
import { emerillon } from '../meca/emerillon.js';
import { S } from './sources.js';

export default [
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
  { id: 'emerillon', nom: 'Émerillon et joint tournant', f: emerillon, o: { fluide: 'eau' }, dehors: true,
    trajet: ["L'eau arrive par le boyau, qui ne tourne pas.", "Elle passe du corps fixe à la broche tournante ; la garniture l'empêche de fuir.", "Elle descend au centre des tiges jusqu'à la couronne."],
    fluide: "l'eau",
    role: "Il fait passer l'eau ou l'air d'un boyau immobile à des tiges qui tournent.",
    etapes: [
      ['Une moitié fixe, une moitié tournante', "Le corps et le boyau restent immobiles. La broche tourne dedans, sur ses roulements.", null, [['Corps', 'Corps fixe'], ['Broche', 'Broche tournante'], ['Roulements', 'Roulements']]],
      ["La garniture retient l'eau", "Des anneaux frottent sur la broche et ferment le passage entre les deux moitiés. C'est la pièce qui s'use : une fuite ici est le premier signe.", null, [['Garniture', 'Garniture'], ['Eau', 'Eau']]],
    ],
    signes: ["Tout en haut de la tête, au bout du gros boyau d'eau ou d'air.", "Un graisseur sur le corps et souvent un trou témoin de fuite.", "Une chaîne ou un câble empêche le corps de tourner."],
    confondre: null,
    sur: [['stm-1500', "Émerillon d'eau", 'c', 'P029'], ['du311', "Joint tournant d'air", 'c', 'P140'], ['du311-std', "Joint tournant d'air", 'c', 'P052'], ['cubex-mri-5200', 'Émerillon de la tête', 'c', 'F18', null, '6'], ['cubex-mri-6200', "Joint tournant d'air", 'v', null], ['epiroc-diamec-u6', "Émerillon d'eau", 'p', null]],
    securite: "Ferme l'alimentation et purge avant de dévisser. Le boyau doit avoir son câble de retenue.", sources: [],
    q: ["De l'eau coule entre le corps et la broche de l'émerillon. Quelle pièce regarder d'abord ?", ["La garniture", "Les roulements du moteur", "La pompe à eau"], 0, "C'est la garniture qui ferme le passage entre la partie fixe et la partie tournante."] },
];
