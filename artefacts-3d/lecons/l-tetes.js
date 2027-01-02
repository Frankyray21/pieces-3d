// Leçons : Têtes de rotation. Champs expliqués en tête de lecons.js.
import { tete } from '../meca/tetes.js';
import { S } from './sources.js';

export default [
  { id: 'tete-chaine', nom: 'Tête de rotation à chaîne', f: tete, o: { z1: 12, z2: 24, rangs: 3, maillons: 46, boite: 'funk', tige: 34.9 }, oSur: { 'stm-1500': { tige: 27.8 }, 'dr600-mu': { z1: 10, z2: 28, rangs: 2, maillons: 44, boite: 'planetaire', cote: -1, dessous: true, tige: 27.8, m: 'gris' }, 'lp12-4845': { z1: 10, z2: 28, rangs: 2, maillons: 44, boite: 'planetaire', tige: 27.8, m: 'gris', mb: 'rouge', mc: 'jaune', dunBloc: true } }, vue: [-0.1, 0.72, 1],
    trajet: ["L'huile sous pression entre au dos du moteur (rouge).", "Elle pousse les pistons, puis ressort par l'autre orifice (bleu).", "Au centre, l'eau de forage traverse la broche creuse. Les deux ne se mêlent jamais."],
    allure: 0.35, plein: true,
    role: "Elle fait tourner les tiges et laisse passer l'eau et les outils par le centre.",
    etapes: [
      ['Moteur, boîte de vitesses, chaîne, broche', "A.", [0, 30], [['Moteur : carter', 'Moteur hydraulique'], ['Transmission : carter', 'Boîte de vitesses'], ['Pignon', 'Pignon de 12 dents'], ['Chaîne', 'Chaîne triple'], ['Broche creuse', 'Broche creuse']]],
      ['Quatre vitesses au levier', "B.", [40, 67.2], [['Transmission : levier', 'Levier'], ['Transmission : baladeurs', 'Engrenages qui glissent'], ['Transmission : arbre intermédiaire', 'Arbre intermédiaire'], ["Transmission : arbre d'entrée", 'Entrée, côté moteur'], ['Pignon', 'Sortie, vers la chaîne']], 1, { sur: ['Transmission : carter', 'Transmission : levier', 'Pignon'], dir: [-0.14, 0.24, 1], marge: -0.05 }],
      ['Deux fois moins vite, deux fois plus fort', "C.", [84, 107], [['Pignon', 'Pignon de 12 dents'], ['Roue de la broche', 'Roue de 24 dents'], ['Chaîne', 'Chaîne']], 1, { sur: ['Boîte à chaîne', 'Chaîne'], dir: [-1, 0.3, 0.34], marge: -0.05 }],
      ['La broche est creuse', "D.", [120, 132], [['Broche creuse', 'Broche'], ['Roulements de la broche', 'Roulements'], ['Joints à lèvre', 'Joints'], ["Passage de l'eau", "Eau, dans la tige"]], 1, { sur: ['Porte-roulement avant', 'Porte-roulement arrière', 'Broche creuse'], dir: [0.1, 1, 0.8], marge: -0.05 }],
      ['Une pompe graisse la tête', "E.", [140, 160], [["Bain d'huile", "Bain d'huile"], ['Pompe de graissage', 'Pompe'], ['Valve à trois voies', 'Valve à trois voies'], ['Filtre', 'Filtre']], 1, { sur: ['Boîte à chaîne', 'Filtre', 'Boyaux de graissage'], dir: [0, 0.22, 1], marge: 0.12 }],
    ],
    signes: ["Un carter haut et plat, en forme de goutte : c'est la chaîne.", "Le moteur et sa transmission sont en haut, la broche en bas."],
    confondre: "La tête à engrenages est plus ramassée, avec un ou deux moteurs collés à la broche.",
    sur: [['dr1500-u', 'XBH, chaîne triple 12 et 24 dents', 'c', 'P012'], ['stm-1500', 'Boyles, transmission Funk HMD-2355 à quatre vitesses', 'c', 'P048', 'Pages P053 à P062. Dents supposées, sauf le pignon de 14 dents de l\'arbre intermédiaire.'], ['dr600-mu', 'XHS, transmission à deux vitesses, chaîne double', 'c', 'P018'], ['lp12-4845', 'XHS, transmission et chaîne double', 'c', 'P024']],
    securite: "Garde mains, gants et vêtements loin des tiges en rotation.", sources: [S.a6vm],
    q: ["La broche a 24 dents et le pignon 12. Que gagne-t-on ?", ["Deux fois plus de vitesse", "Deux fois plus de couple"], 1, "La broche tourne deux fois moins vite et deux fois plus fort, aux pertes près."] },
  { id: 'tete-engrenage', nom: 'Tête de rotation à engrenages', f: tete, o: { entr: 'engrenage', z1: 15, z2: 78, moteurs: 2, moteur: 'orbital', boite: false, fluide: 'air' }, oSur: { 'epiroc-diamec-u6': { entr: 'engrenage', z1: 17, z2: 44, moteurs: 1, moteur: 'brise', fluide: 'eau' } },
    trajet: ["L'huile alimente les deux moteurs à la fois (rouge), puis ressort (bleu).", "Au centre, l'air du marteau traverse la broche creuse. Les deux ne se mêlent jamais."],
    allure: 0.35, plein: true,
    role: "Deux moteurs partagent l'effort sur une même grande roue. L'air du marteau passe au centre.",
    etapes: [
      ['Deux moteurs, une seule roue', "Voici la tête ouverte dans le plan de ses trois axes. Chaque moteur entraîne un petit pignon porté par deux roulements à billes. Les deux pignons poussent la même grande roue, montée sur l'arbre creux qui tient la tige.", [0, 30], [['Moteur orbital 1 : corps', 'Moteur hydraulique'], ['Pignon 1', 'Pignon'], ['Grande roue', 'Grande roue'], ['Arbre creux', 'Arbre creux'], ['Moteur orbital 2 : corps', 'Deuxième moteur']]],
      ['Cinq fois moins vite, cinq fois plus fort', "Le carter du haut est ôté et tu regardes de l'arrière.", [40, 64], [['Pignon 1', 'Pignon de 15 dents'], ['Grande roue', 'Grande roue'], ['Pignon 2', 'Pignon de 15 dents']], 0.6, { sur: ['Carter du bas', 'Grande roue'], dir: [-1, 0.3, 0.42], marge: -0.1 }],
      ['Des cales règlent les roulements', "Cales.", [70, 84], [['Chapeau du roulement', 'Chapeau'], ['Cales de réglage', 'Cales'], ['Roulements coniques', 'Roulements coniques']], 1, { sur: ['Chapeau du roulement', 'Cales de réglage', 'Roulements coniques'], dir: [0.5, 0.34, 1], marge: -0.1 }],
      ["L'air fait le tour, puis rejoint le centre", "Air.", [90, 102], [["Émerillon d'air", "Émerillon d'air"], ['Arbre creux', 'Arbre creux'], ["Raccord d'usure", "Raccord d'usure"], ["Passage de l'air", "Air du marteau"]], 1, { sur: ["Émerillon d'air", "Raccord d'usure"], dir: [0.12, 0.3, 1], marge: -0.05 }],
    ],
    variantes: [
      { pas: 0, sur: ['epiroc-diamec-u6'], etape: ['Un moteur, un pignon, une roue', "U6.", [0, 30], [['Moteur hydraulique : carter', 'Moteur hydraulique'], ['Pignon', 'Pignon'], ['Grande roue', 'Grande roue'], ['Broche creuse', 'Broche creuse'], ['Mandrin', 'Mandrin, fermé ici']]] },
      { pas: 1, sur: ['epiroc-diamec-u6'], etape: ['Deux fois et demie moins vite', "U6.", [40, 64], [['Pignon', 'Pignon'], ['Grande roue', 'Grande roue']], 0.6, { sur: ['Carter scellé'], dir: [-1, 0.3, 0.42], marge: -0.1 }] },
      { pas: 2, sur: ['epiroc-diamec-u6'], etape: ['Scellée, elle fore dans tous les sens', "U6.", [70, 86], [["Bain d'huile", "Bain d'huile"], ['Joints à lèvre', 'Joint à lèvre']], 1, { sur: ['Carter scellé'], dir: [0.2, 0.25, 1], marge: 0.15 }] },
      { pas: 3, sur: ['epiroc-diamec-u6'], etape: ["L'eau passe dans la tige", "U6.", [90, 102], [["Passage de l'eau", 'Eau'], ['Tige de forage', 'Tige'], ['Broche creuse', 'Broche creuse']], 1, { sur: ['Broche creuse', 'Carter scellé'], dir: [0.12, 0.3, 1], marge: 0 }] },
    ],
    signes: ["Un carter rond et court, un ou deux moteurs dressés dessus.", "Un joint tournant d'air sur l'arrière de la broche."],
    confondre: "La tête à chaîne a un carter allongé et le moteur loin de la broche.",
    sur: [['du311', 'RH6230-A, deux pignons de 15 dents, roue de 74', 'c', 'P142'], ['du311-std', 'RH6230-A', 'c', 'P054'], ['cubex-mri-5200', 'Tête à deux moteurs', 'c', 'F18', 'Nombre de dents supposé.'], ['cubex-mri-6200', 'Tête de rotation', 'v', null, null, 'P01:F14'], ['epiroc-diamec-u6', 'Rotation 80CC à un moteur', 'c', 'P02', 'Carter scellé : les engrenages sont supposés.', 'P02:2']],
    securite: "Garde mains, gants et vêtements loin des tiges en rotation.", sources: [],
    q: ["Pourquoi mettre deux moteurs sur la même roue ?", ["Pour partager l'effort entre deux pignons", "Pour tourner dans deux sens à la fois"], 0, "Le couple s'additionne et chaque dent porte moins."] },
];
