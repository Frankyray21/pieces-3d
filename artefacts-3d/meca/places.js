// Place de chaque mécanisme dans la foreuse, pour la vue des systèmes (fiche.systemes, ou la première vue).
// Un mécanisme est construit le long de X, haut en Y (outils.js) ; placer.js le tourne, le met à l'échelle et le centre
// sur la vraie pièce qui le contient.
//   p     pièces qui le contiennent (chemin de repères « 1>9 », ou liste) ; un exemplaire par pièce trouvée, ou un seul
//         pour toute la liste avec « ensemble »
//   x, y  directions de ses axes : 'x', '-y'… ; 'f' vers le trou ; 'dehors' vers le côté de la machine ; 'long' grand axe de
//         la pièce ; 'de>a' entre deux pièces : ['de', 'a'] ; y: 'corps' du nez de la broche (axe) vers le centre de la pièce
//   axe   pièce dont le centre donne l'axe de rotation (sinon le centre de p)
//   L     longueur du mécanisme en mètres, quand la pièce ne la donne pas ; k : facteur sur l'échelle trouvée
//   dec   décalage [x, y, z] en mètres, dans les axes du mécanisme
//   nom   nom français de la vraie pièce, quand la liste du manuel ne le donne pas ; libre : où il est, sans vraie pièce à cerner
//   haut  schéma sans pièce unique : il flotte à cette hauteur au-dessus de la pièce, un trait les relie
const circuit = (p, haut = 0.9, L = 1.5) => ({ p, x: 'x', L, haut });
const roue = (p, k = 1) => ({ p, x: 'dehors', k });
const tete = (p, axe) => ({ p, x: 'f', y: 'corps', axe });
const patte = (p) => ({ p, y: 'long', max: 1.3 });

const STM = {
  'Moteur électrique et pompes': { p: ['2>29>17', '2>29>21', '2>29>22', '2>29>27'], ensemble: true, x: ['2>29>17', '2>29>22'], nom: 'Moteur Weg de 125 HP et ses trois pompes' },
  "Circuit d'huile et distributeur": circuit('3'),
  'Tête de forage': tete('1>9', '1>9>47'),
  'Mandrin Boyles': { p: '1>9>47', x: 'f' }, 'Serre-tiges Boyles': { p: '1>16', x: 'f' },
  "Vérin d'avance": { p: '1>17', x: 'f' },
  'Treuil à câble': { p: '1>4>9', x: 'z', nom: 'Tambour du treuil' }, "Émerillon d'eau": { p: '1>20', x: 'f', k: 1.3 }, 'Moteur orbital': { p: '1>4>18', x: 'z' },
  "Vérin d'inclinaison et valve de retenue": patte('1>18'),
};
const C5200 = {
  'Moteur électrique et pompes': { p: '4>F10', x: 'z' }, "Circuit d'huile et distributeur": circuit(['4>16', '4>20']),
  'Entraînement de chenille': roue('F05>30'), 'Moteur orbital': { ...roue('F05>30'), un: true },
  'Tête de rotation': { p: 'F14>1', x: 'f', axe: 'F14>2' }, "Vérin d'avance à double tige": { p: 'F14>3', x: 'f', nom: "Vérin d'avance du mât" },
  'Marteau fond de trou': { libre: "dans l'axe du trou", p: 'F14>5', x: 'f', L: 1.1, dec: [0.75, 0, 0] }, "Joint tournant d'air": { p: 'F14>2', x: 'f', nom: 'Émerillon de la tête' },
  'Pivotement du mât': { p: '5>15', x: 'x', nom: 'Actionneur rotatif' }, "Surcompresseur d'air": { p: '4>21', x: 'x', nom: 'Surcompresseur' }, 'Pompe à eau à pistons': { p: '3>35', x: 'x' },
  "Vérin d'appui et valve d'équilibrage": { ...patte('F14>6'), nom: "Vérin d'extension du mât" },
};

export const PLACES = {
  'stm-1500': STM,
  'dr1500-u': {
    'Moteur électrique et pompes': { p: ['2>10', '2>12', '2>13'], ensemble: true, x: ['2>10', '2>12'] },
    'Transmission hydrostatique': circuit('2>12', 0.75, 1.1), "Circuit d'huile et distributeur": circuit('2>5'),
    'Tête de rotation XBH': tete('1>2', '1>2>p18'), 'Mandrin Boyles': { p: '1>2>p18', x: 'f' }, 'Serre-tiges Boyles': { p: '1>10', x: 'f' },
    "Vérin d'avance de 61 po": { p: '1>5>8', x: 'f' }, 'Treuil à câble': { p: '1>14', x: 'z' }, 'Pompe à eau à pistons': { p: '3>3>2', x: '-z', nom: 'Pompe à eau Pratissoli' },
    'Moteur orbital': { p: '3>3>7', x: '-x', nom: 'Moteur Rexroth de la pompe à eau' }, "Vérin d'inclinaison et valve de retenue": patte('1>12'),
  },
  'lp12-4845': {
    'Moteur diesel et pompe': { p: '1>2>1>1', x: 'x', nom: 'Moteur CAT C4.4' }, 'Moteur électrique et pompes': { p: '6', x: 'x' },
    'Transmission hydrostatique': circuit('1>7>3>1', 0.9, 1.1), 'Moteur de roue à pistons radiaux': roue(['1>13>13', '1>14>2']),
    'Frein et réducteur': roue(['1>13>13>3', '1>14>2>3'], 1.2), 'Direction articulée': { p: '1>17>1', ensemble: true, x: 'x' },
    "Couronne d'orientation": { p: ['2>3>6', '2>7>4'], x: 'z', nom: 'Couronne IMO du bras' }, "Circuit d'huile et distributeur": circuit('11'),
    'Tête de rotation XHS': tete('3>1', '3>1>p9'), 'Mandrin Boyles': { p: '3>1>p9', x: 'f' }, 'Serre-tiges Boyles': { p: '3>11', x: 'f' },
    "Vérin d'avance de 41 po": { p: '3>9', x: 'f' }, 'Pompe à eau à pistons': { p: '7', x: 'x' }, 'Vérin stabilisateur et valve de retenue': patte('12'),
  },
  'epiroc-diamec-u6': {
    'Moteur électrique et pompes': { p: '3>B', x: 'x' }, "Circuit d'huile et distributeur": circuit('1>5'),
    'Rotation 80CC': { p: '1>2', x: 'f' }, 'Porte-tige': { p: '1>3', x: 'f' }, Positionneur: { p: '1>12', x: 'f' }, "Vérin d'avance télescopique": { p: '1>1', x: 'f', nom: 'Châssis de glissière' },
    'Manipulateur de tiges RHS': { p: '2>B', x: 'f', L: 0.45 }, 'Palan au câble': { p: '1>8', x: 'z' }, "Émerillon d'eau": { p: '1>2', x: 'f', L: 0.3, dec: [-0.45, 0, 0] },
  },
  'cubex-mri-5200': C5200,
  'cubex-mri-6200': {
    ...C5200, 'Moteur électrique et pompes': { p: 'F10', x: 'z' }, "Circuit d'huile et distributeur": circuit('F09.16'), 'Pompe à eau à pistons': { p: 'F11.35', x: 'x' },
    'Vérin stabilisateur et valve de retenue': patte('10'),
  },
  'dr600-mu': {
    'Moteur diesel': { p: ['A>2', 'A>38'], ensemble: true, x: ['A>2', 'A>38'], nom: 'Moteur diesel Hatz et sa pompe' }, 'Moteur électrique et pompes': { p: ['A>3', 'A>36', 'A>37'], ensemble: true, x: ['A>3', 'A>36'], nom: 'Moteur électrique et ses pompes' },
    'Transmission hydrostatique': circuit('A>36', 0.95, 1.1), 'Réducteur de roue': roue('B>9'), 'Double vis sans fin de la table': { p: 'J>2', x: 'z', nom: 'Entraînement à double vis sans fin' },
    'Tête de rotation XHS': tete('F>4', 'F>4>44'), 'Mandrin Boyles': { p: 'F>4>44', x: 'f' }, 'Serre-tiges Boyles': { p: 'F>5', x: 'f' },
    "Vérin d'avance de 40 po": { p: 'F>3', x: 'f', nom: "Vérin d'avance" }, 'Treuil à câble': { p: 'F>10>21', x: 'y', nom: 'Tambour du treuil' }, 'Pompe à eau à pistons': { p: 'A>24', x: 'z' },
    'Patte stabilisatrice et valve de retenue': { ...patte('B>7'), nom: 'Pattes de coin' }, "Circuit d'huile et distributeur": circuit('F>4>36'),
  },
  du311: {
    'Moteur électrique et pompes': { p: '4>9', x: '-y' }, "Circuit d'huile et distributeur": circuit('4>7'), 'Entraînement de chenille': { ...roue('4>30>7>10>2', 1.8), nom: 'Réducteur de chenille' },
    "Vérin d'avance télescopique": { p: '2>32>2', x: 'f' }, 'Tête de rotation': { p: '2>33>10', x: 'f', axe: '2>33>4' }, "Joint tournant d'air": { p: '2>33>4', x: 'f' },
    'Marteau fond de trou': { libre: "dans l'axe du trou", p: '2>34', x: 'f', L: 1.1, axe: '2>33>4', dec: [0.05, 0, 0] }, "Surcompresseur d'air": { p: '4>25>10>6>11', x: 'x' },
    'Actionneur du bras de tiges': { p: '2>18>1', x: 'y' }, 'Pompe à eau à pistons': { p: '4>29', x: 'x' }, "Stabilisateur et valve d'équilibrage": patte('4>30>2'),
  },
  'du311-std': {
    'Moteur diesel et pompes': { p: '11>7>5>2', x: 'z' }, 'Moteur électrique et pompes': { p: '11>9', x: 'x' }, "Circuit d'huile et distributeur": circuit('11>30'),
    "Vérin d'avance télescopique": { p: '8>9', x: 'f' }, 'Tête de rotation': { p: '8>4>9', x: 'f', axe: '8>4>4' }, "Joint tournant d'air": { p: '8>4>4', x: 'f' },
    'Marteau fond de trou': { libre: "dans l'axe du trou", p: '8>3', x: 'f', L: 1.1, axe: '8>4>4', dec: [0.05, 0, 0] }, "Surcompresseur d'air": { p: '9>7>3>10>4>11', x: 'x' },
    'Carrousel de tiges': { p: '8>22', x: '-f' }, 'Actionneur à crémaillères': { p: '10>1>2>9', x: 'y' }, 'Pompe à eau à pistons': { p: '11>11>6', x: 'z' },
    "Stabilisateur et valve d'équilibrage": patte(['10>5>5', '11>7>7>69']),
  },
};

// Machine réelle dont le mât a été refait d'après ses photos : ses pièces y portent un nom (« @tete »), pas de repère.
PLACES['cubex6200-2819'] = {
  ...PLACES['cubex-mri-6200'], 'Tête de rotation': { p: 'F14>@tete', x: 'f' }, "Vérin d'avance à double tige": { p: 'F14>@avance', x: 'f' },
  'Marteau fond de trou': { libre: "dans l'axe du trou", p: 'F14>@tables', x: 'f', L: 1.1, axe: 'F14>@tete', dec: [0.3, 0, 0] }, "Joint tournant d'air": { p: 'F14>@tete', x: 'f', L: 0.25, dec: [-0.4, 0, 0] },
};

/** Direction du forage : grand axe de l'avance, tourné de la tête vers le trou. */
export const FORAGE = {
  'stm-1500': ['1>17', '1>9>47', '1>16'], 'dr1500-u': ['1>5>8', '1>2>p18', '1>10'], 'lp12-4845': ['3>9', '3>1>p9', '3>11'], 'epiroc-diamec-u6': ['1>14', '1>2', '1>3'],
  'cubex-mri-5200': ['F14>3', 'F14>2', 'F14>5'], 'cubex-mri-6200': ['F14>3', 'F14>2', 'F14>5'], 'cubex6200-2819': ['F14>@avance', 'F14>@tete', 'F14>@tables'],
  'dr600-mu': ['F>3', 'F>4>44', 'F>5'], du311: ['2>32>2', '2>33>4', '2>34'], 'du311-std': ['8>9', '8>4>4', '8>3'],
};
