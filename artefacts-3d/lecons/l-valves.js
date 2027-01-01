// Leçons : Circuit d'huile, distributeur, soupapes de décharge. Champs expliqués en tête de lecons.js.
import { circuit, decharge, distributeur } from '../meca/valves.js';
import { PRESSION, S } from './sources.js';

export default [
  { id: 'circuit', nom: "Circuit d'huile complet", f: circuit, o: { noms: {} },
    trajet: ["La pompe aspire l'huile dans le réservoir.", "Elle la pousse jusqu'au distributeur.", "Le tiroir l'envoie d'un côté du vérin, et le piston avance.", "L'huile de l'autre côté du piston ressort par le distributeur.", "Elle traverse le refroidisseur, puis le filtre, et retombe au réservoir.", "Levier au centre : elle passe par la soupape de décharge et retourne au réservoir."],
    role: "Le trajet complet : réservoir, pompe, distributeur, vérin, puis retour refroidi et filtré.",
    etapes: [
      ["L'huile pousse le vérin", "Le levier déplace le tiroir. L'huile sous pression (rouge) passe d'un côté du piston ; l'autre côté se vide vers le réservoir (bleu).", [0.9, 4.4], [['Levier', 'Levier'], ['Vérin', 'Vérin'], ['Conduite de pression', 'Pression']]],
      ['Au neutre', "Le tiroir revient au centre et ferme tout. La pompe pousse encore : la soupape de décharge renvoie l'huile au réservoir.", [4.8, 5.5], [['Soupape', 'Soupape de décharge'], ['Tiroir', 'Tiroir au centre']], 0.35],
      ["L'autre sens", "Le tiroir part de l'autre côté. Les deux conduites du vérin échangent leur rôle.", [5.9, 9.4], [['Conduites A', 'Conduites A et B'], ['Distributeur', 'Distributeur']]],
      ['Le retour', "Avant de rentrer au réservoir, l'huile passe par le refroidisseur et le filtre. Une huile chaude ou sale use tout le reste.", [0.9, 4.4], [['Refroidisseur', 'Refroidisseur'], ['Filtre', 'Filtre de retour'], ['Conduites de retour', 'Vers le réservoir']]],
    ],
    signes: ["Suis les boyaux depuis la pompe : le plus gros vient du réservoir, le petit à haute pression va au distributeur.", "Du distributeur partent des boyaux par paires, une paire par mouvement.", "Les retours se rejoignent vers le refroidisseur et le filtre."],
    confondre: null,
    sur: [['stm-1500', 'Schéma hydraulique complet, page 4.14 du manuel', 'c', null], ['dr600-mu', 'Branchements entre composants', 'v', null, 'Composants confirmés, parcours des boyaux supposé.'], ['dr1500-u', 'Branchements entre composants', 'v', null, 'Composants confirmés, parcours des boyaux supposé.'], ['cubex-mri-6200', 'Branchements entre composants', 'v', null, 'Pas de schéma au dossier.']],
    securite: PRESSION, sources: [S.cchst],
    q: ["Au neutre, où va l'huile de cette pompe à débit fixe ?", ["Elle reste dans la pompe", "Elle retourne au réservoir par la soupape de décharge", "Elle pousse le vérin"], 1, "La pompe pousse toujours. Sans la soupape, la pression monterait jusqu'à casser quelque chose."] },
  { id: 'distributeur', nom: 'Distributeur à tiroir', f: distributeur, dehors: true,
    trajet: ["L'huile de la pompe arrive au centre du bloc, par le passage P.", "Le tiroir déplacé lui ouvre le passage A ou le passage B.", "Elle monte au vérin et pousse le piston.", "L'huile chassée de l'autre côté redescend dans le bloc.", "Le tiroir l'envoie dans un passage T, vers le réservoir."],
    role: "C'est l'aiguillage de l'huile. Chaque levier de la console en commande un.",
    etapes: [
      ['Au centre : tout est fermé', "Les épaulements du tiroir bouchent les passages A et B. L'huile du vérin est enfermée : il ne bouge pas.", [0.2, 3.1], [['Tiroir', 'Tiroir'], ['Passage A', 'A'], ['Passage B', 'B'], ['Passage P', 'P : pression']]],
      ['Tiroir à gauche : la tige sort', "Le passage de pression P communique avec A. L'huile entre au fond du vérin. Celle de l'autre côté revient par B vers le réservoir T.", [3.9, 7.7], [['Passage A', 'A : pression'], ['Passage B', 'B : retour'], ['Vérin', 'La tige sort']]],
      ['Tiroir à droite : la tige rentre', "P communique maintenant avec B, et A se vide. Un simple déplacement du tiroir a tout inversé.", [11.3, 15], [['Passage A', 'A : retour'], ['Passage B', 'B : pression'], ['Vérin', 'La tige rentre']]],
      ['Le ressort ramène au centre', "Quand on lâche le levier, le ressort recentre le tiroir. Le mouvement s'arrête.", [7, 9.5], [['Ressort', 'Ressort de rappel'], ['Levier', 'Levier']], 0.7],
    ],
    signes: ["Tranches identiques empilées et serrées par de longs tirants.", "Un levier par tranche, ou une bobine électrique à chaque bout.", "Deux boyaux par tranche (A et B), plus une arrivée et un retour communs."],
    confondre: "Un bloc de soupapes a des cartouches vissées et des vis de réglage, mais pas de leviers.",
    sur: [['stm-1500', 'Bancs SD25 et SDS150', 'c', 'P079', null, '22'], ['dr1500-u', 'Rexroth M4-12, trois tranches', 'c', 'P007', null, '5'], ['cubex-mri-5200', 'Banc de distributeurs', 'c', null, null, 'F04:4>16'], ['cubex-mri-6200', 'Banc à leviers et à commandes électriques', 'c', null, 'Reconnu sur une photo de la machine ; la marque reste à lire.', 'P01:F09.16'], ['du311', "Valves du système d'avance", 'c', 'P204', null, '2'], ['dr600-mu', 'Banc de la console', 'p', null]],
    securite: "Moteur arrêté, bouge les leviers dans les deux sens pour faire tomber la pression. Soutiens d'abord la charge : elle peut descendre.", sources: [S.m4, S.cchst],
    q: ["Tu lâches le levier. Qu'est-ce qui arrête le vérin ?", ["Le tiroir revient au centre et enferme l'huile", "La pompe s'arrête", "Un frein serre la tige"], 0, "Le ressort recentre le tiroir, qui bouche A et B. L'huile, presque incompressible, bloque le piston."] },
  { id: 'decharge', nom: 'Soupape de décharge', f: decharge, dehors: true, oSur: { 'stm-1500': { pilotee: true } },
    trajet: ["L'huile sous pression pousse sur le clapet, mais ne passe pas.", "Quand elle pousse plus fort que le ressort, le clapet recule.", "Elle passe autour du cône et redescend au réservoir (bleu).", "La pression baisse et le clapet se referme."],
    trajetSur: { 'stm-1500': ["L'huile pousse devant le piston et, par son petit trou, derrière lui : rien ne bouge.", "À la pression réglée, le clapet pilote s'ouvre : un filet d'huile (orange) traverse le trou et retourne au réservoir.", "La pression tombe derrière le piston, qui recule.", "Le gros du débit passe par la grande sortie (bleu).", "Quand la pression baisse, le pilote se ferme et le ressort léger referme le piston."] },
    role: "Elle limite la pression : c'est la protection du circuit.",
    etapes: [
      ['Fermée', "Le ressort appuie le clapet sur son siège. L'huile pousse, mais pas assez : rien ne passe. Regarde le manomètre monter.", [0.3, 4.7], [['Clapet', 'Clapet'], ['Ressort', 'Ressort'], ['Manomètre', 'La pression monte']]],
      ['Ouverte', "À la pression réglée, l'huile pousse plus fort que le ressort. Le clapet se lève et le trop-plein retourne au réservoir. La pression ne monte plus.", [5.4, 10], [['Clapet', 'Clapet levé'], ['Sortie', 'Vers le réservoir'], ['Manomètre', 'Pression limitée']]],
      ['La vis fixe la limite', "Serrer la vis comprime le ressort : il faut plus de pression pour ouvrir. Ce réglage protège les boyaux et les composants, il ne se devine pas.", [0.3, 4.7], [['Vis', 'Vis et contre-écrou'], ['Ressort', 'Ressort comprimé']]],
    ],
    variantes: [
      { pas: 0, sur: ['stm-1500'], etape: ['Fermée', "La pression traverse le petit trou du piston et pousse des deux côtés à la fois. Le piston est en équilibre : un ressort léger suffit à le tenir fermé.", [0.3, 4.2], [['Piston', 'Piston équilibré'], ['Ressort léger', 'Ressort léger'], ['Manomètre', 'La pression monte']]] },
      { pas: 1, sur: ['stm-1500'], etape: ["Le petit clapet commande le gros piston", "À la pression réglée, le clapet pilote s'ouvre et laisse couler un filet d'huile. Le petit trou ne suit pas : la pression baisse derrière le piston. Il recule alors et ouvre le grand passage vers le réservoir.", [4.3, 11.5], [['Clapet pilote', 'Clapet pilote'], ['Huile derrière', 'La pression y baisse'], ['Sortie', 'Vers le réservoir']]] },
      { pas: 2, sur: ['stm-1500'], etape: ['La vis fixe la limite', "Elle comprime seulement le ressort du clapet pilote. Un petit ressort commande ainsi un gros débit, et la pression reste presque constante. Ce réglage ne se devine pas.", [0.3, 4.4], [['Vis', 'Vis et contre-écrou'], ['Ressort réglé', 'Ressort du pilote']]] },
    ],
    signes: ["Cartouche hexagonale vissée dans un bloc.", "Une vis de réglage au bout, tenue par un contre-écrou ou cachée sous un capuchon."],
    confondre: "La valve d'équilibrage a le même aspect, mais elle est montée sur un vérin ou tout près, et reçoit une ligne de pilotage.",
    sur: [['stm-1500', 'Cartouche RPGC', 'c', 'P079', 'Soupape pilotée à piston équilibré, selon la feuille.', '21'], ['cubex-mri-5200', "Valves de retenue et de poussée de l'avance", 'c', null, null, 'F04:4>13'], ['du311', "Soupapes du système d'avance", 'c', 'P204', null, '1'], ['dr600-mu', 'Soupape du banc', 'p', null], ['dr1500-u', 'Soupape du banc M4-12', 'p', 'P007']],
    securite: "Règle une soupape seulement avec la valeur du manuel et un manomètre branché. Ne la serre jamais « pour avoir plus de force ».", sources: [S.cchst],
    q: ["Que fait-on en serrant la vis d'une soupape de décharge ?", ["On augmente le débit", "On augmente la pression maximale du circuit", "On accélère le moteur"], 1, "Le ressort est plus comprimé, donc elle ouvre plus tard. La pression permise monte, et le risque aussi."] },
];
