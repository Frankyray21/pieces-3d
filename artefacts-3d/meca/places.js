// Place de chaque mécanisme dans la foreuse, pour la vue des systèmes (fiche.systemes, ou la première vue).
// Un mécanisme est construit le long de X, haut en Y (outils.js) ; placer.js le tourne, le met à l'échelle et le centre
// sur la vraie pièce qui le contient.
//   p     pièces qui le contiennent (chemin de repères « 1>9 », ou liste) ; un exemplaire par pièce trouvée, ou un seul
//         pour toute la liste avec « ensemble »
//   axes  deux directions imposées, celles de X et de Y, en coordonnées de la foreuse : [[0, 1, 0], [1, 0, 0]]
//   x, y  directions de ses axes : 'x', '-y'… ; 'f' vers le trou ; 'dehors' vers le côté de la machine ; 'long' grand axe de
//         la pièce ; 'de>a' entre deux pièces : ['de', 'a'] ; y: 'corps' du nez de la broche (axe) vers le centre de la pièce
//   axe   pièce dont le centre donne l'axe de rotation (sinon le centre de p)
//   L     longueur du mécanisme en mètres, quand la pièce ne la donne pas ; k : facteur sur l'échelle trouvée
//   dec   décalage [x, y, z] en mètres, dans les axes du mécanisme
//   nom   nom français de la vraie pièce, quand la liste du manuel ne le donne pas ; libre : où il est, sans vraie pièce à cerner
//   morceaux  parties qui ont chacune leur vraie pièce : [{ pompe: rang ou de: noms, p, … }] ; arbre : la ligne d'arbre qui les relie est dessinée
//   ech   [axe de la broche, axe du moteur] : leur écart réel donne l'échelle et la direction ; centre, plan : plan réel des roues, de la chaîne
//   rond  tourné autour de son arbre, il prend la longueur et le diamètre de la pièce ; tranche : [de, à], bout d'une pièce d'un seul tenant
//   tout  tient dans la pièce selon ses trois dimensions ; reseau : le circuit entier, avec la vraie cuve et les vrais boyaux
//   haut  schéma sans pièce unique : il flotte à cette hauteur au-dessus de la pièce, un trait les relie
const circuit = (cuve, ...p) => ({ reseau: cuve || '-', p: [cuve, ...p].filter(Boolean) });
const MOTEUR = /^(Carcasse|Flasques|Capot)/, CORPS = /carter|corps/i, EAU = /^(Carter|Culasse|Bloc)/; // EAU : la pompe à eau sans son moteur ni son volant
/** Moteur électrique sur le vrai moteur, chaque pompe sur la sienne, le long du même arbre. */
const ligne = (moteur, pompes, nom) => ({ p: moteur, x: [moteur, pompes.at(-1)], axe: pompes[0], rond: true, cle: MOTEUR, arbre: true, nom, morceaux: pompes.map((p, i) => ({ pompe: i, p })) });
const diesel = (moteur, pompes, nom, x, plus) => ({ p: moteur, x, ...plus, cle: /^(Cylindres|Bloc|Culasse|Pistons)/, nom, morceaux: pompes.map((p, i) => ({ pompe: i, p })) });
/** Boucle fermée : la pompe et le moteur sur les vrais ; boitier : la transmission que le moteur entraîne. */
const boucle = (pompe, sens, moteur, boitier) => ({ p: pompe, x: [sens, pompe], rond: true, cle: CORPS, dedans: true, morceaux: moteur ? [{ de: /^Moteur/, p: moteur, x: [boitier, moteur] }] : [] });
/** Tête à chaîne : broche, moteur et transmission sur leurs vrais axes. */
const chaine = (tete, broche, moteur, boite, plan) => ({ p: tete, x: 'f', ech: [broche, moteur], centre: plan, morceaux: [{ de: /^Moteur/, p: moteur, x: 'vers' }, { de: /^Transmission/, p: boite, x: 'vers' }] });
/** Tête à engrenages et deux moteurs. */
const jumeaux = (tete, broche, moteurs, plan) => ({ p: tete, x: 'f', ech: [broche, moteurs], centre: plan, morceaux: [1, 2].map((i) => ({ de: new RegExp(`^Moteur orbital ${i}`), p: moteurs, proche: true, x: 'vers' })) });
const roue = (p) => ({ p, x: 'dehors', rond: true, etire: 2 });
const patte = (p) => ({ p, y: 'long', patte: true });

const STM = {
  'Moteur électrique et pompes': ligne('2>29>17', ['2>29>21', '2>29>22', '2>29>27'], 'Moteur Weg de 125 HP et ses trois pompes'),
  "Circuit d'huile et distributeur": circuit('2>1>10', '2>1>9', '2>27', '3>17>22'),
  'Tête de forage': chaine('1>9', '1>9>37', '1>9>17', '1>9>2', '1>9>6'),
  'Mandrin Boyles': { p: '1>9>47', x: 'f', axe: '1>9>37' }, 'Serre-tiges Boyles': { p: '1>16', x: 'f', axe: '1>9>37' },
  "Vérin d'avance à deux étages": { p: '1>17', x: 'f' },
  'Treuil à câble': { p: '1>4>9', x: ['1>4>9', '1>4>12'], ech: ['1>4>9', '1>4>11'], plan: '1>4>12', nom: 'Tambour du treuil', morceaux: [{ de: /^Moteur/, p: '1>4>18', x: 'vers' }] }, "Émerillon d'eau": { p: '1>20', x: 'f', k: 1.3 }, 'Moteur orbital': { p: '1>4>18', x: ['1>4>11', '1>4>18'], rond: true, dedans: true }, // déjà au bout du treuil
  "Vérin d'inclinaison et valve de retenue": { ...patte('1>18'), oeils: true },
};
const C5200 = {
  'Moteur électrique et pompes': ligne('4>F10>5', ['4>F10>16', '4>F10>23'], 'Moteur électrique et ses deux pompes'), "Circuit d'huile et distributeur": circuit('3>36', '3>34', '4>16', '4>20', 'F13>17'),
  'Entraînement de chenille': { ...roue('F05>6'), cle: /^Barbotin/ }, 'Moteur orbital': { p: 'F05>30>2', x: '-z', rond: true, un: true, dedans: true },
  'Tête de rotation': jumeaux('F14>1', 'F14>1>1', 'F14>1>4', 'F14>1>3'), "Vérin d'avance à deux étages": { p: 'F14>3', x: 'f', nom: "Vérin d'avance du mât" },
  'Marteau fond de trou': { libre: "dans l'axe du trou", p: 'F14>5', x: 'f', L: 1.1, axe: 'F14>1>1', dec: [0.75, 0, 0] }, "Joint tournant d'air": { p: 'F14>2', x: 'f', axe: 'F14>1>1', nom: 'Émerillon de la tête' },
  'Pivotement du mât': { p: '5>15', axes: [[0, 1, 0], [0, 0, -1]], nom: 'Actionneur rotatif' }, "Surcompresseur d'air": { p: '4>21', x: '-z', nom: 'Surcompresseur' }, 'Pompe à eau à pistons': { p: '3>35', x: '-z', cle: EAU },
  "Vérin d'appui et valve d'équilibrage": { ...patte('F14>6'), oeils: true, nom: "Vérin d'extension du mât" },
};

export const PLACES = {
  'stm-1500': STM,
  'dr1500-u': {
    'Moteur électrique et pompes': ligne('2>10', ['2>12', '2>13'], 'Moteur électrique et ses deux pompes'),
    'Transmission hydrostatique': boucle('2>12', '2>10', '1>2>p11>1', '1>2>p11>2'), "Circuit d'huile et distributeur": circuit('2>2', '2>5', '2>7', '2>8'),
    'Tête de rotation XBH': chaine('1>2', '1>2>9', '1>2>p11>1', '1>2>p11>2', '1>2>19'), 'Mandrin Boyles': { p: '1>2>p18', x: 'f' }, 'Serre-tiges Boyles': { p: '1>10', x: 'f' },
    "Vérin d'avance de 61 po": { p: '1>5>8', x: 'f' }, 'Treuil à câble': { p: '1>14>4', x: 'z', ech: ['1>14>4', '1>14>6'], plan: '1>14>7', morceaux: [{ de: /^Moteur/, p: '1>14>20', x: 'vers' }] }, 'Pompe à eau à pistons': { p: '3>3>2', x: 'x', cle: EAU, nom: 'Pompe à eau Pratissoli' },
    'Moteur orbital': { p: '3>3>7', x: 'x', dedans: true, nom: 'Moteur Rexroth de la pompe à eau' }, "Vérin d'inclinaison et valve de retenue": { ...patte('1>12'), oeils: true },
  },
  'lp12-4845': {
    'Moteur diesel et pompe': diesel('1>2>1>1', ['1>7>4>1', '1>7>3>1'], 'Moteur CAT C4.4 et ses deux pompes', 'x', { axe: '1>7>4>1' }), 'Moteur électrique et pompes': { ...ligne('6', ['6', '6']), x: 'z', axe: null, tranche: [0, 0.52], morceaux: [{ pompe: 0, p: '6', tranche: [0.6, 0.79] }, { pompe: 1, p: '6', tranche: [0.79, 0.97] }] },
    'Transmission hydrostatique': { ...boucle('1>7>4>1', '1>7>3>1'), x: 'x', hors: /^(Conduite|Moteur)/ }, 'Moteur de roue à pistons radiaux': roue(['1>13>13', '1>14>2']),
    'Direction articulée': { p: '1>17>1', ensemble: true, x: 'x' },
    "Couronne d'orientation": { p: ['2>3>6', '2>7>4'], x: 'z', nom: 'Couronne IMO du bras' }, "Circuit d'huile et distributeur": circuit('10', '8', '11'),
    'Tête de rotation XHS': { ...chaine('3>1', '3>1>17', '3>1>18', '3>1>18', '3>1>10'), morceaux: undefined }, 'Mandrin Boyles': { p: '3>1>p9', x: 'f', axe: '3>1>17' }, 'Serre-tiges Boyles': { p: '3>11', x: 'f', axe: '3>1>17' },
    "Vérin d'avance de 41 po": { p: '3>9', x: 'f' }, 'Pompe à eau à pistons': { p: '7', x: 'x' }, 'Vérin stabilisateur et valve de retenue': patte('12'),
  },
  'epiroc-diamec-u6': {
    'Moteur électrique et pompes': { p: '3>B', x: 'x' }, "Circuit d'huile et distributeur": circuit(null, '1>5'),
    'Rotation 80CC': { p: '1>2', x: 'f', dec: [0, 0.08, -0.114] }, 'Porte-tige': { p: '1>3', x: 'f', tout: true, dec: [0, 0.003, -0.109] }, Positionneur: { p: '1>12', x: 'f' }, "Vérin d'avance télescopique": { p: '1>1', x: 'f', nom: 'Châssis de glissière' },
    'Manipulateur de tiges RHS': { p: '2>B', x: 'f', L: 0.45 }, 'Palan au câble': { p: '1>8', x: 'z' }, "Émerillon d'eau": { p: '1>2', x: 'f', L: 0.3, dec: [-0.45, -0.004, -0.116] },
  },
  'cubex-mri-5200': C5200,
  'cubex-mri-6200': {
    ...C5200, 'Moteur électrique et pompes': ligne('F10>5', ['F10>16', 'F10>23'], 'Moteur électrique et ses deux pompes'), "Circuit d'huile et distributeur": circuit('4>3', 'F09.16', 'F09.20', 'F11.16'), 'Pompe à eau à pistons': { p: 'F11.35', x: '-z', cle: EAU },
    'Vérin stabilisateur et valve de retenue': patte('10'),
  },
  'dr600-mu': {
    'Moteur diesel': diesel('A>2', ['A>38'], 'Moteur diesel Hatz et sa pompe', '-z', { axe: 'A>38' }), 'Moteur électrique et pompes': ligne('A>3', ['A>36', 'A>37'], 'Moteur électrique et ses pompes'),
    'Transmission hydrostatique': boucle('A>36', 'A>3', 'F>4>20', 'F>4>22'), 'Réducteur de roue': roue('B>9'), 'Double vis sans fin du mât': { p: 'J>2', x: 'y', nom: 'Entraînement à double vis sans fin' },
    'Tête de rotation XHS': chaine('F>4', 'F>4>37', 'F>4>20', 'F>4>22', 'F>4>12'), 'Mandrin Boyles': { p: 'F>4>44', x: 'f', axe: 'F>4>37' }, 'Serre-tiges Boyles': { p: 'F>5', x: 'f', axe: 'F>4>37' },
    "Vérin d'avance de 40 po": { p: 'F>3', x: 'f', nom: "Vérin d'avance" }, 'Treuil à câble': { p: 'F>10>21', x: ['F>10>25', 'F>10>21'], ech: ['F>10>21', 'F>10>16'], plan: 'F>10>16', nom: 'Tambour du treuil', morceaux: [{ de: /^Moteur/, p: 'F>10>25', x: 'vers' }] }, 'Pompe à eau à pistons': { p: 'A>24', x: '-z' },
    'Patte stabilisatrice et valve de retenue': { ...patte('B>7'), nom: 'Pattes de coin' }, "Circuit d'huile et distributeur": circuit(null, 'A>6', 'F>4>36'),
  },
  du311: {
    'Moteur électrique et pompes': ligne('4>9>4', ['4>9>1', '4>9>2'], 'Moteur électrique et ses deux pompes'), "Circuit d'huile et distributeur": circuit('4>30>38>5>1', '4>30>27>2', '4>16>1', '4>7'), 'Entraînement de chenille': { ...roue('4>30>7>13'), cle: /^Barbotin/, nom: 'Réducteur de chenille' },
    "Vérin d'avance télescopique": { p: '2>32>2', x: 'f' }, 'Tête de rotation': jumeaux('2>33>10', '2>33>4', '2>33>6', '2>33>10'), "Joint tournant d'air": { p: '2>33>4', x: 'f' },
    'Marteau fond de trou': { libre: "dans l'axe du trou", p: '2>34', x: 'f', L: 1.1, axe: '2>33>4', dec: [0.05, 0, 0] }, "Surcompresseur d'air": { p: '4>25>10>6>11', x: '-x' },
    'Actionneur du bras de tiges': { p: '2>18>1', axes: [[0, -1, 0], [1, 0, 0]], un: true }, 'Actionneur à crémaillères': { p: '3>2>9', axes: [[0, 1, 0], [0, 0, -1]], nom: 'Actionneur du mât' }, 'Pompe à eau à pistons': { p: '4>29', x: 'x' }, "Stabilisateur et valve d'équilibrage": patte('4>30>2'),
  },
  'du311-std': {
    'Moteur diesel et pompes': diesel('11>7>5>2', ['11>7>5>3', '11>7>5>5'], 'Moteur diesel et ses deux pompes', '-z'), 'Moteur électrique et pompes': ligne('11>9>4', ['11>9>1', '11>9>2'], 'Moteur électrique et ses deux pompes'), "Circuit d'huile et distributeur": circuit('11>7>12>1', '11>7>5>28', '11>7>5>33>3', '11>30'),
    "Vérin d'avance télescopique": { p: '8>9', x: 'f' }, 'Tête de rotation': jumeaux('8>4>9', '8>4>4', '8>4>6', '8>4>9'), "Joint tournant d'air": { p: '8>4>4', x: 'f' },
    'Marteau fond de trou': { libre: "dans l'axe du trou", p: '8>3', x: 'f', L: 1.1, axe: '8>4>4', dec: [0.05, 0, 0] }, "Surcompresseur d'air": { p: '9>7>3>10>4>11', x: '-z' },
    'Carrousel de tiges': { p: '8>22', x: '-f' }, 'Actionneur à crémaillères': { p: '10>1>2>9', axes: [[0, 1, 0], [0, 0, -1]] }, 'Pompe à eau à pistons': { p: '11>11>6', x: '-x', cle: EAU },
    "Stabilisateur et valve d'équilibrage": patte(['10>5>5', '11>7>7>69']),
  },
};

// Composants hydrauliques tirés des leçons (lecons/lecons.js : quelle foreuse porte lequel), avec leur pièce sur la machine.
// dedans : contenu dans un mécanisme déjà posé ; caché quand tous sont montrés, pour ne pas se dessiner deux fois au même endroit.
const pompe = (p, x, plus) => ({ p, x, dedans: true, ...plus }), /* x : la ligne d'arbre, du moteur vers la dernière pompe */ debout = (p) => ({ p, y: 'long' }), frein = (p) => ({ p, x: 'dehors', dedans: true, rond: true, etire: 2, cle: /^Carter/ }), brise = (p, plus) => ({ p, x: 'grand', dedans: true, ...plus }), couple = (boitier, p) => brise(p, { x: [boitier, p], rond: true, cle: /^Carter/ });
const banc = (p, plus) => ({ p, x: 'grand', ...plus }); // commandes : le vrai type de banc de chaque foreuse, avec ses passages
export const COMPOSANTS = {
  'stm-1500': { pompe: pompe('2>29>21', ['2>29>17', '2>29>27']), 'banc-ouvert': banc('3>17>22', { x: '-x', k: 0.9, dec: [0, -0.02, -0.09] }), 'banc-ferme': banc('3>17>23', { x: '-x', k: 0.9, dec: [0, -0.02, -0.06] }), 'bloc-fore': banc('3>17>31'), decharge: { p: '3>17>21', x: 'grand', k: 1.15, un: true }, accumulateur: debout('3>17>16'), filtre: debout('2>1>9'), 'axe-brise': couple('1>9>2', '1>9>17') },
  'dr1500-u': { pompe: pompe('2>13', ['2>10', '2>13']), engrenages: { p: '1>2>44', x: ['1>2>41', '1>2>44'] }, 'banc-ls': banc('2>5'), decharge: { p: '2>5', x: 'grand', dedans: true }, filtre: debout('2>7'), 'axe-brise': couple('1>2>p11>2', '1>2>p11>1') },
  'lp12-4845': { pompe: pompe('1>7>3>1', ['1>7>4>1', '1>7>3>1']), engrenages: { p: '3>18', x: '-f' }, filtre: debout('1>7>3>3'), 'axe-brise': brise('3>1', { x: 'f', L: 0.3, dec: [-0.2, 0.15, 0] }), frein: { ...frein(['1>13>13>3', '1>14>2>3']), dedans: false } },
  'epiroc-diamec-u6': { pompe: pompe('3>B', 'x', { L: 0.26, dec: [0.27, 0, 0] }), 'axe-brise': brise('1>2', { x: 'f', L: 0.3, dec: [-0.15, 0.25, 0] }) },
  'cubex-mri-5200': { pompe: pompe('4>F10>16', ['4>F10>5', '4>F10>23']), distributeur: { p: '4>16', x: 'grand' }, decharge: { p: '4>13', x: 'grand', k: 1.3 }, frein: frein('F05>28') },
  'cubex-mri-6200': { pompe: pompe('F10>16', ['F10>5', 'F10>23']), distributeur: { p: 'F09.16', x: 'grand' }, filtre: { p: 'F11.29', x: 'x' }, frein: frein('F05>28') },
  'cubex5200-2500': { distributeur: { p: '13' } }, // banc de forage refait d'après les photos
  'cubex6200-2819': { pompe: { p: 'F10', x: 'z', tranche: [0.6, 0.8] }, distributeur: { x: 'x', L: 0.45, ensemble: true }, filtre: { p: '26', y: 'long', max: 0.7 } }, // écarts avec la 6200
  'dr600-mu': { pompe: pompe('A>37', ['A>3', 'A>37']), engrenages: { p: 'F>4>31', x: ['F>4>28', 'F>4>31'] }, 'axe-brise': couple('F>4>22', 'F>4>20'), frein: { ...frein('B>9'), etire: 1, tranche: [0, 0.75] } },
  du311: { pompe: pompe('4>9>1', ['4>9>4', '4>9>2']), 'banc-ls': banc('4>3', { axes: [[0, 1, 0], [1, 0, 0]] }), decharge: { p: '4>7>1', x: 'grand', k: 0.6 }, filtre: debout('4>25>10>6>35'), frein: frein('4>30>7>10>2') },
  'du311-std': { pompe: pompe('11>9>1', ['11>9>4', '11>9>2']), frein: { ...frein('11>7>7>43>1'), x: 'x' } },
};

// Machine réelle dont le mât a été refait d'après ses photos : ses pièces y portent un nom (« @tete »), pas de repère.
PLACES['cubex6200-2819'] = {
  ...PLACES['cubex-mri-6200'], 'Moteur électrique et pompes': { ...ligne('F10', ['F10', 'F10']), x: 'z', axe: null, tranche: [0, 0.58], morceaux: [{ pompe: 0, p: 'F10', tranche: [0.6, 0.8] }, { pompe: 1, p: 'F10', tranche: [0.8, 1] }] },
  'Tête de rotation': { p: 'F14>@tete', x: 'f' }, "Vérin d'avance à deux étages": { p: 'F14>@avance', x: 'f' },
  'Marteau fond de trou': { libre: "dans l'axe du trou", p: 'F14>@tables', x: 'f', L: 1.1, axe: 'F14>@tete', dec: [0.3, 0, 0] }, "Joint tournant d'air": { p: 'F14>@tete', x: 'f', L: 0.25, dec: [-0.4, 0, 0] },
};

/** Direction du forage : grand axe de l'avance, tourné de la tête vers le trou. */
export const FORAGE = {
  'stm-1500': ['1>17', '1>9>47', '1>16'], 'dr1500-u': ['1>5>8', '1>2>p18', '1>10'], 'lp12-4845': ['3>9', '3>1>p9', '3>11'], 'epiroc-diamec-u6': ['1>14', '1>2', '1>3'],
  'cubex-mri-5200': ['F14>3', 'F14>2', 'F14>5'], 'cubex-mri-6200': ['F14>3', 'F14>2', 'F14>5'], 'cubex6200-2819': ['F14>@avance', 'F14>@tete', 'F14>@tables'],
  'dr600-mu': ['F>3', 'F>4>44', 'F>5'], du311: ['2>32>2', '2>33>4', '2>34'], 'du311-std': ['8>9', '8>4>4', '8>3'],
};

// Mécanismes dont la vraie pièce n'est pas dessinée sur le modèle : montrés quand même sur la foreuse, près de ce qu'ils servent, et la page le dit.
const absent = (p, ou, L = 0.7, haut = 0.7) => ({ p, x: 'x', L, haut, libre: `${ou}. Sa vraie pièce n'est pas dessinée sur ce modèle` });
PLACES['stm-1500']['Pompe à eau à pistons'] = absent('1>9', "au-dessus de la tête, qu'elle alimente en eau");
PLACES['lp12-4845']['Treuil à câble'] = absent('3>1', 'posé sur le bout du mât', 0.7, 0.2);
const pivot = { ...absent('5', "posé sur le cadre avant, qui porte le mât", 1.1, 0.11), axes: [[0, 1, 0], [0, 0, -1]] };
PLACES['cubex-mri-6200']['Pivotement du mât'] = PLACES['cubex6200-2819']['Pivotement du mât'] = pivot;
PLACES['cubex6200-2819']['Pompe à eau à pistons'] = absent('2', 'au-dessus de la plaque principale', 0.6, 0.9);
for (const id of ['stm1500-2873', 'stm1500-2877', 'stm1500-2884']) {
  PLACES[id] = { ...PLACES['stm-1500'], "Émerillon d'eau": { p: '1>9>47', x: 'f', L: 0.25, dec: [-0.55, 0, 0], libre: "au bout de la broche. Sa vraie pièce n'est pas dessinée sur ce modèle" } };
  FORAGE[id] = FORAGE['stm-1500'];
}
PLACES['cubex5200-2500'] = { ...PLACES['cubex-mri-5200'] }; // son banc de forage a un autre repère : voir COMPOSANTS
FORAGE['cubex5200-2500'] = FORAGE['cubex-mri-5200'];
