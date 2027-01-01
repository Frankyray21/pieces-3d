// Leçons : Têtes de rotation et émerillon. Champs expliqués en tête de lecons.js.
import { emerillon, tete } from '../meca/tetes.js';
import { S } from './sources.js';

export default [
  { id: 'tete-chaine', nom: 'Tête de rotation à chaîne', f: tete, o: { z1: 12, z2: 24, rangs: 3 }, oSur: { 'stm-1500': { vitesses: 4 }, 'dr600-mu': { z1: 11, z2: 23, rangs: 2 }, 'lp12-4845': { z1: 10, z2: 28, rangs: 2 } },
    trajet: ["L'huile sous pression entre au dos du moteur (rouge).", "Elle pousse les pistons, puis ressort par l'autre orifice (bleu).", "Au centre, l'eau de forage traverse la broche creuse. Les deux ne se mêlent jamais."],
    allure: 0.35, plein: true,
    role: "Elle fait tourner les tiges et laisse passer l'eau et les outils par le centre.",
    etapes: [
      ['Moteur, puis transmission', "Le moteur à pistons tourne vite. La transmission choisit entre force et vitesse, comme une boîte de camion.", null, [['Moteur : carter', 'Moteur'], ['Transmission : couronne', 'Transmission']]],
      ['La chaîne ralentit encore', "Le petit pignon entraîne la grande roue de la broche. Avec 12 et 24 dents, la broche tourne deux fois moins vite et deux fois plus fort.", null, [['Pignon', 'Pignon de 12 dents'], ['Broche', 'Roue de 24 dents'], ['Chaîne', 'Chaîne triple']]],
      ['La broche est creuse', "Les tiges et l'eau passent au milieu. Les roulements portent la charge, les joints gardent l'huile.", null, [['Broche', 'Broche creuse'], ['Roulements', 'Roulements'], ["Passage de l'eau", "Passage de l'eau"]]],
    ],
    variantes: [
      { pas: 0, sur: ['stm-1500'], etape: ['Quatre vitesses au levier', "Les deux arbres tournent ensemble. Le levier fait glisser un engrenage de l'arbre principal contre un autre de l'arbre intermédiaire : chaque paire donne une vitesse. En quatrième, l'arbre d'entrée entraîne directement la sortie. Regarde les engrenages glisser, puis la broche accélérer. Sur la machine, on change de vitesse tête arrêtée.", [0.2, 23.8], [['Transmission : levier', 'Levier de vitesses'], ['Transmission : arbre principal', 'Engrenages coulissants'], ['Transmission : arbre intermédiaire', 'Arbre intermédiaire']], 1.6] },
      { pas: 1, sur: ['lp12-4845'], etape: ['La chaîne ralentit encore', "Le petit pignon de 10 dents entraîne la roue de 28 dents de la broche. Elle tourne près de trois fois moins vite et près de trois fois plus fort.", null, [['Pignon', 'Pignon de 10 dents'], ['Broche', 'Roue de 28 dents'], ['Chaîne', 'Chaîne double']]] },
      { pas: 1, sur: ['dr600-mu'], etape: ['La chaîne ralentit encore', "Le petit pignon de 11 dents entraîne la roue de 23 dents de la broche. Elle tourne environ deux fois moins vite et deux fois plus fort.", null, [['Pignon', 'Pignon de 11 dents'], ['Broche', 'Roue de 23 dents'], ['Chaîne', 'Chaîne double']]] },
    ],
    signes: ["Un carter haut et plat, en forme de goutte : c'est la chaîne.", "Le moteur et sa transmission sont en haut, la broche en bas."],
    confondre: "La tête à engrenages est plus ramassée, avec un ou deux moteurs collés à la broche.",
    sur: [['dr1500-u', 'XBH, chaîne triple 12 et 24 dents', 'c', 'P012'], ['stm-1500', 'Boyles, transmission Funk HMD-2355 à quatre vitesses', 'c', 'P048', 'Pages P053 à P062. Dents supposées, sauf le pignon de 14 dents de l\'arbre intermédiaire.'], ['dr600-mu', 'XHS, transmission à deux vitesses, chaîne double', 'c', 'P018'], ['lp12-4845', 'XHS, transmission et chaîne double', 'c', 'P024']],
    securite: "Garde mains, gants et vêtements loin des tiges en rotation.", sources: [S.a6vm],
    q: ["La broche a 24 dents et le pignon 12. Que gagne-t-on ?", ["Deux fois plus de vitesse", "Deux fois plus de couple"], 1, "La broche tourne deux fois moins vite et deux fois plus fort, aux pertes près."] },
  { id: 'tete-engrenage', nom: 'Tête de rotation à engrenages', f: tete, o: { entr: 'engrenage', z1: 15, z2: 74, moteurs: 2, moteur: 'orbital', boite: false, fluide: 'air' },
    trajet: ["L'huile alimente les deux moteurs à la fois (rouge), puis ressort (bleu).", "Au centre, l'air du marteau traverse la broche creuse. Les deux ne se mêlent jamais."],
    allure: 0.35, plein: true,
    role: "Deux moteurs partagent l'effort sur une même grande roue. L'air du marteau passe au centre.",
    etapes: [
      ['Deux moteurs, une roue', "Chaque moteur a son pignon de 15 dents. Les deux poussent la même roue de 74 dents.", null, [['Pignon 1', 'Pignon 1'], ['Pignon 2', 'Pignon 2'], ['Broche', 'Grande roue']]],
      ['Presque cinq fois plus fort', "74 divisé par 15 donne 4,9 : la broche tourne près de cinq fois moins vite que les moteurs, avec cinq fois plus de couple.", null, [['Moteur orbital 2 : corps', 'Un des deux moteurs'], ['Broche', 'Broche']]],
      ["L'air traverse", "L'air comprimé descend par la broche creuse jusqu'au marteau.", null, [["Passage de l'air", "Passage de l'air"], ['Joints', 'Joints']]],
    ],
    signes: ["Un carter rond et court, un ou deux moteurs dressés dessus.", "Un joint tournant d'air sur l'arrière de la broche."],
    confondre: "La tête à chaîne a un carter allongé et le moteur loin de la broche.",
    sur: [['du311', 'RH6230-A, deux pignons de 15 dents, roue de 74', 'c', 'P142'], ['du311-std', 'RH6230-A', 'c', 'P054'], ['cubex-mri-5200', 'Tête à deux moteurs', 'c', 'F18', 'Nombre de dents supposé.'], ['cubex-mri-6200', 'Tête de rotation', 'v', null, null, 'P01:F14'], ['epiroc-diamec-u6', 'Rotation 80CC à un moteur', 'c', 'P02', 'Carter scellé : les engrenages sont supposés.', 'P02:2']],
    securite: "Garde mains, gants et vêtements loin des tiges en rotation.", sources: [],
    q: ["Pourquoi mettre deux moteurs sur la même roue ?", ["Pour partager l'effort entre deux pignons", "Pour tourner dans deux sens à la fois"], 0, "Le couple s'additionne et chaque dent porte moins."] },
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
