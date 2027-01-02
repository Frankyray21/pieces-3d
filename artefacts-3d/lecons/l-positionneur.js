// Leçon du positionneur du mât.
import { positionneur } from '../meca/positionneurs.js';
import { CHARGE, S } from './sources.js';

export default [
  { id: 'positionneur', nom: 'Positionneur du mât', f: positionneur, zoom: 0.72, oSur: { 'stm-1500': { type: 'stm' }, 'dr600-mu': { type: 'dr600' }, 'lp12-4845': { type: 'lp12' } },
    trajet: ["L'huile entre sous le piston des vérins de levage : le bras monte.", "Le vérin de bascule reçoit la sienne à part.", "Pour redescendre, elle entre du côté de la tige."],
    role: "Il place la glissière à la bonne hauteur et au bon angle avant de forer.",
    etapes: [
      ['Lever le bras', "Les deux vérins de levage s'allongent ensemble et lèvent le bras.", [0.3, 4.9], [['Vérins de levage', 'Vérins de levage'], ['Bras', 'Bras']]],
      ["Choisir l'angle", "Le vérin de bascule fait pivoter la glissière au bout du bras, vers le haut, à plat ou vers le bas.", [2, 7.2], [['Vérin de bascule', 'Vérin de bascule'], ['Glissière', 'Glissière']]],
      ['Revenir', "Les vérins rentrent sous le contrôle de leurs valves : la charge descend sans tomber.", [7.7, 13.4], [['Vérins de levage', 'Vérins de levage'], ['Socle', 'Socle']]],
    ],
    variantes: [
      { pas: 0, sur: ['stm-1500'], etape: ["Basculer la poutre", "Deux vérins, un de chaque côté du traîneau, tournent le support autour de son pivot avant. La poutre penche avec lui et donne l'angle du trou.", [0.4, 5.6], [['Vérins de bascule', 'Vérins de bascule'], ['Support', 'Support'], ['Pivot', 'Pivot avant']]] },
      { pas: 1, sur: ['stm-1500'], etape: ["Avancer la poutre", "Un long vérin fait glisser toute la poutre dans son support, sur 36 po, pour amener son bout contre la roche. Ce n'est pas lui qui fore : le vérin d'avance, lui, déplace la tête.", [5.9, 11.2], [['Vérin de la poutre', 'Vérin de la poutre'], ['Poutre', 'Poutre']]] },
      { pas: 2, sur: ['stm-1500'], etape: ["Revenir sans tomber", "Chaque vérin porte un bloc de deux valves d'équilibrage. Elles gardent l'huile enfermée si un boyau lâche et freinent la descente.", [11.3, 15.7], [['Vérins de bascule', "Valves d'équilibrage"], ['Socle', 'Traîneau']]] },
      { pas: 0, sur: ['dr600-mu'], etape: ["Relever la plaque", "Deux vérins poussent la plaque de tilt autour de ses deux axes. Le mât passe de la position couchée, pour rouler, à la position de forage.", [0.3, 6], [['Vérins', 'Vérins de tilt'], ['Plaque', 'Plaque de tilt'], ['Axes', 'Axes']]] },
      { pas: 1, sur: ['dr600-mu'], etape: ["Choisir l'angle du trou", "Deux moteurs tournent chacun une vis sans fin contre la couronne. Le mât pivote sur la plaque. Les vis ne reculent pas sous la charge : l'angle tient tout seul.", [6.2, 11.3], [['Double vis', 'Double vis sans fin'], ['Mât', 'Mât']]] },
      { pas: 2, sur: ['dr600-mu'], etape: ["Coucher le mât pour rouler", "Le mât revient dans l'axe, puis les vérins rentrent et recouchent la plaque.", [11.3, 15.8], [['Vérins', 'Vérins de tilt'], ['Socle', 'Table']]] },
      { pas: 0, sur: ['lp12-4845'], etape: ["Lever le bras", "Le vérin du dessous lève le bras coudé. Le long vérin du dessus s'ajuste en même temps pour garder la glissière d'aplomb.", [0.3, 4.4], [['Vérin de levage', 'Vérin de levage'], ["Vérin d'aplomb", "Vérin d'aplomb"], ['Bras', 'Bras coudé']]] },
      { pas: 1, sur: ['lp12-4845'], etape: ["Pencher, tourner, rouler", "Le vérin du dessus penche le bout du bras. Ensuite, deux couronnes à vis sans fin prennent le relais : la première tourne la glissière vers la gauche ou la droite, la seconde la fait rouler sur elle-même. Elles tiennent leur place sans pression.", [4.6, 15.9], [['Support', 'Première couronne'], ['Structure', 'Structure en L'], ['Glissière', 'Glissière']]] },
      { pas: 2, sur: ['lp12-4845'], etape: ["Revenir", "Tout revient dans l'axe, puis le bras descend sous le contrôle de ses valves. Une seule glissière est montée au bout du bras.", [15.9, 19.7], [['Vérin de levage', 'Vérin de levage'], ['Socle', 'Base du pivot']]] },
    ],
    signes: ["Un bras court entre le socle et la glissière, avec plusieurs vérins à axes démontables.", "Une valve vissée sur chaque vérin."],
    confondre: null,
    sur: [['epiroc-diamec-u6', 'Positionneur de la glissière', 'c', 'P02', 'Nombre et place des vérins simplifiés.', 'P02:12'], ['lp12-4845', 'Bras de positionnement GA035', 'c', 'P004', 'Dessin fait d\'après GA035 ; épaisseurs et courses simplifiées. Montré seul : sur le modèle, le bras reste replié.', '!'], ['stm-1500', 'Vérins de bascule et de relevage', 'c', 'P019', 'Deux vérins de bascule et un long vérin de poutre, avec leurs valves. Montré seul : le modèle ne bascule pas.', '!'], ['dr600-mu', "Vérins d'inclinaison HJ-078 et HJ-079", 'c', 'P026', 'Plaque GA010 et double vis sans fin HJ-031. Course des vérins supposée. Montré seul : le modèle ne bascule pas.', '!']],
    securite: CHARGE, sources: [S.sun],
    q: ["Quel vérin change l'angle du trou sans changer beaucoup la hauteur du bras ?", ["Le vérin de bascule", "Les vérins de levage"], 0, "La bascule fait pivoter la glissière au bout du bras."] },
];
