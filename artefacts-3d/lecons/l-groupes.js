// Leçons : Groupes moteurs. Champs expliqués en tête de lecons.js.
import { groupeDiesel, groupeElectrique } from '../meca/groupes.js';
import { S } from './sources.js';

export default [
  { id: 'groupe-electrique', nom: 'Groupe électrique et pompes', f: groupeElectrique, o: { pompes: ['Pompe principale', 'Pompe de service'] },
    trajet: ["Chaque pompe aspire par son boyau bleu.", "Ses pistons la prennent d'un côté et la refoulent de l'autre.", "Chaque pompe envoie son huile dans son propre circuit (rouge)."],
    role: "Un seul moteur électrique fait tourner toutes les pompes de la foreuse.",
    etapes: [
      ['Le champ entraîne le rotor', "Le courant fait tourner un champ magnétique dans le bobinage. Le rotor le suit, sans contact.", null, [['Stator', 'Stator et bobinage'], ['Rotor', 'Rotor']]],
      ["Un arbre pour toutes les pompes", "L'accouplement transmet la rotation aux pompes, montées l'une derrière l'autre sur la même ligne d'arbre.", null, [['Arbre et', 'Arbre et accouplement'], ['Pompe principale : carter', 'Pompe principale'], ['Pompe de service : carter', 'Pompe de service']]],
      ['Chaque pompe a son réglage', "Regarde les plateaux : ils n'ont pas le même angle. Chaque pompe donne son propre débit, même si elles tournent à la même vitesse.", null, [['Pompe principale : plateau', 'Débit 1'], ['Pompe de service : plateau', 'Débit 2']]],
    ],
    signes: ["Moteur cylindrique à ailettes, avec boîte de raccordement et capot de ventilateur.", "Une cloche d'accouplement, puis une ou plusieurs pompes en file."],
    confondre: "Sur un groupe diesel, on voit un échappement, un radiateur et des filtres.",
    sur: [['dr600-mu', 'Moteur de 100 HP', 'c', 'P003', null, '3'], ['dr1500-u', 'Moteur de 125 HP, bâti 444TC', 'c', 'P007'], ['stm-1500', 'Moteur et trois pompes', 'c', 'P069'], ['cubex-mri-5200', 'Moteur de 115 HP et deux pompes', 'c', 'F10'], ['cubex-mri-6200', 'Groupe comme celui de la 5200', 'v', null, 'Repris de la 5200, sans schéma au dossier.', 'P01:F10'], ['epiroc-diamec-u6', 'Groupe PU6E de 90 kW', 'c', 'P04'], ['du311', 'Groupe de 60 HP', 'c', 'P208'], ['du311-std', 'Groupe de 60 HP', 'c', 'P334']],
    securite: "Cadenasse l'alimentation électrique avant de toucher à l'accouplement ou aux pompes, puis fais tomber la pression du circuit.", sources: [S.a11vo],
    q: ["Deux pompes sont sur le même arbre. Peuvent-elles donner des débits différents ?", ["Non, elles tournent à la même vitesse", "Oui, chaque plateau a son propre angle"], 1, "La vitesse est la même, mais la course des pistons dépend du plateau de chaque pompe."] },
  { id: 'groupe-diesel', nom: 'Moteur diesel et pompe', f: groupeDiesel, o: { n: 4, pompes: ['Pompe hydraulique'] }, oSur: { 'dr600-mu': { n: 3 }, 'du311-std': { pompes: ['Pompe de translation', 'Pompe de service'] } },
    trajet: ["La pompe aspire l'huile par le boyau bleu.", "Ses pistons la refoulent sous pression.", "Elle part vers les moteurs de roue par le boyau rouge."],
    role: "Il déplace la foreuse sans prise électrique : le diesel entraîne la pompe, et la pompe entraîne les roues.",
    etapes: [
      ['Comprimer, enflammer, pousser', "Le piston comprime l'air. Le carburant injecté s'enflamme tout seul et pousse le piston vers le bas.", null, [['Pistons', 'Pistons'], ['Gaz', 'Gaz dans les cylindres'], ['Soupapes', 'Soupapes']]],
      ['Le vilebrequin fait tourner', "Les bielles changent le va-et-vient en rotation. Le volant lisse les à-coups.", null, [['Vilebrequin', 'Vilebrequin'], ['Volant', 'Volant']]],
      ["La rotation devient débit d'huile", "La pompe est au bout du vilebrequin. À partir de là, toute la puissance voyage dans les boyaux.", null, [['Pompe hydraulique : plateau', 'Plateau incliné'], ['Pompe hydraulique : barillet', 'Pistons de la pompe']]],
    ],
    signes: ["Échappement, filtre à air, filtres à carburant et à huile.", "La pompe est boulonnée du côté du volant."],
    confondre: null,
    sur: [['dr600-mu', 'Hatz 3H50TIC, trois cylindres', 'c', 'P003', 'Le dessin prend trois cylindres sur cette foreuse.', '2'], ['lp12-4845', 'CAT C4.4, quatre cylindres', 'c', 'P087'], ['du311-std', 'Diesel et pompes de translation', 'c', 'P246']],
    securite: "Ne fais tourner un diesel sous terre qu'avec la ventilation prévue.", sources: [S.hatz],
    q: ["Comment la puissance du diesel arrive-t-elle aux roues ?", ["Par un arbre de transmission", "Par l'huile, de la pompe aux moteurs de roue"], 1, "La pompe est au bout du vilebrequin. Le reste passe par les boyaux."] },
];
