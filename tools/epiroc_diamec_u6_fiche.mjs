// Écrit public/equipment/epiroc-diamec-u6/data.json : les cotes viennent du modèle
// (src/models/epiroc-diamec-u6/index.js), pour que la fiche et la 3D disent la même chose.
// Les manuels fournis sont des manuels d'opération (aucune liste de pièces) : les repères sont
// ceux des figures « Composants principaux » ; aucun numéro de pièce n'y est publié.
// Usage : node tools/epiroc_diamec_u6_fiche.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { COTE } from '../src/models/epiroc-diamec-u6/index.js';

const fr = (v, n = 0) => (v + 1e-9).toFixed(n).replace('.', ',');
const mm = (v) => `${fr(v * 1000).replace(/\B(?=(\d{3})+$)/g, ' ')} mm`;
const SANS = 'Sans repère sur la figure du manuel : repère ajouté.';
const EST = 'Relevé sur les figures.';
// Page P14 : « Poids 1150 kg 2315 lb ». 1 150 kg font 2 535 lb, 2 315 lb font 1 050 kg : le manuel se contredit.
const POIDS_PU6E = '1 150 kg (2 535 lb)';
const POIDS_DOUTEUX = 'Le manuel imprime aussi 2 315 lb (1 050 kg) : prendre la valeur la plus lourde pour le levage, vérifier la plaque.';
const SANS_COTE = 'Le manuel ne donne aucune cote : grandeur estimée.';
const L = (ref, qty, desc, note = '', extra = {}) => [String(ref), '', qty, desc, { ...(extra.pseudo ? {} : { pnText: 'non publié' }), ...(note ? { note } : {}), ...extra }];

const data = {
  id: 'epiroc-diamec-u6',
  name: 'Epiroc Diamec Smart 6 (U6) avec manipulateur de tiges RHS',
  manufacturer: 'Epiroc (auparavant Atlas Copco)',
  category: 'Foreuse au diamant souterraine',
  serial: '',
  document: {
    title: 'Diamec Smart 6 — Manipulation (4745771915.1.4745866123 fr), Sécurité (3756492299.1.3756506891 fr), Entretien (5379187979.1.5379259787 fr) ; RHS - Rod Handling System — Instructions de sécurité et d\'utilisation (TIS0001490.005 fr-FR ; édition anglaise 6991 5327 01c)',
    reference: 'Diamec Smart 6 / RHS',
    preparedBy: 'Atlas Copco Rock Drills AB, puis Epiroc',
    date: '2023-09-20',
    sheets: 16,
    pagePattern: 'pages/{sheet}.webp',
  },
  specs: [
    ['Sources', 'Quatre manuels d\'opération fournis par le client : Diamec Smart 6 (Manipulation, Sécurité, Entretien, 2018) et manipulateur de tiges RHS (2023, et son édition anglaise de 2016). Aucune liste de pièces, aucun plan coté de détail : les formes sont relevées sur les figures des manuels et sur les photos de la machine du client (couleurs, côté du capot et du manipulateur). Les photos ne sont pas publiées ici'],
    ['Réserves', 'Formes et proportions relevées sur les figures des manuels, à l\'échelle des cotes publiées ci-dessous : aucune cote de détail n\'est écrite. La cage grillagée de la foreuse n\'est pas modélisée, à la demande du client. Chaque flexible va d\'un raccord à l\'autre, mais les manuels ne montrent que les raccords et la chaîne : parcours, diamètres et rang des prises sont supposés'],
    ['Machine', 'Foreuse hydraulique au diamant pour le forage souterrain, en trois parties : unité de forage, groupe de puissance, tableau de bord. Avance par vérin direct, sans chaîne. Trous de 46 à 96 mm (calibres A à H), tiges conventionnelles et à câble'],
    ['Châssis de glissière (modélisé : 1800)', 'Longueur de glissière 1 800 mm ; force d\'avance et de traction 65 kN (14 613 lbf) ; vitesse 1,0 m/s. Aussi offerts : 850 mm, et 1800 « profondeur de trou » de 89 kN à 0,8 m/s'],
    ['Dimensions de transport (9.1, châssis 1800)', `A ${mm(COTE.transport.A)} (150 po) de long, B ${mm(COTE.transport.B)} (83 po) de haut, C ${mm(COTE.transport.C)} (106 po) de patin, D ${mm(COTE.transport.D)} (43 po) de large — avec la cage`],
    ['Dimensions de travail (9.4, châssis 1800)', `A ${mm(COTE.travail.A)}, B ${mm(COTE.travail.B)}, C ${mm(COTE.travail.C)}, D ${mm(COTE.travail.D)}, E ${mm(COTE.travail.E)}`],
    ['Hauteur de l\'axe de la tige', `${mm(COTE.axeBas)} (56 po) du plancher, glissière à plat au plus bas — mesuré par le client sur la machine ; c'est la pose de la vue d'ensemble`],
    ['Dispositif de rotation', '80CC A-N : 1 640 tr/min, 1 080 N·m, broche de 78 mm, 162 kg (modélisé). 110CC B-H : 1 380 tr/min, 1 590 N·m, broche de 101 mm, 254 kg. 160CC B-H : 1 190 tr/min, 2 300 N·m, 280 kg'],
    ['Porte-tige', 'Ouverture hydraulique, fermeture par pression de gaz. Tige de 89 mm au plus ; alésage de 102 mm sans mâchoires, 170 mm sans couvercles ; maintien axial 45 kN (90 kN avec inserts au carbure)'],
    ['Palan de travail au câble', '1 300 m de câble de 4,75 mm ; traction de 4 kN (tambour plein) à 10 kN (tambour vide) ; 102 à 256 m/min ; 120 kg sans câble'],
    ['Rallonge de mât', `Tubes télescopiques : glissière et rallonge de 3,5 à 4,5 m en tout (7,5 m avec les tubes de 5 m en option) ; étais en tubes de 3 m, Ø 49 à 50 mm. Modélisé : tubes de ${mm(COTE.tubeEtai)}`],
    ['Capacité de forage (à la verticale, vers le bas)', 'A : 1 300 m ; B : 1 000 m ; N : 750 m ; H : 450 m (indicatif)'],
    ['Poids (engin complet, flexibles compris)', '1800 Smart 6 : 1 950 kg (rotation A-N), 2 050 kg (rotation B-H). 850 Smart 6 : 1 850 et 1 950 kg'],
    ['Groupe de puissance PU6E', `Électrique, 90 kW (121 cv) à 1 450 tr/min ; pompe principale 200 L/min à 315 bar, pompe de service 65 L/min à 240 bar ; ${mm(COTE.pu6e.A)} × ${mm(COTE.pu6e.C)} × ${mm(COTE.pu6e.B)} ; ${POIDS_PU6E}, à vérifier sur la plaque`],
    ['Manipulateur de tiges RHS', 'Pour les tiges de la série O d\'Epiroc, calibres A, B, N et H ; charge de levage maximale du bras : 100 kg (220 lb) ; masse d\'environ 600 kg (1 323 lb) ; fixé à la glissière par 10 vis M16 ; plateau tournant : ± 15° à l\'horizontale par rapport au patin'],
    ['Zone de danger du RHS (5.1)', 'A = 2 m (6,6 pi), B = 5 m (16,4 pi), C = 1 m (3,3 pi) ; prévoir un dégagement de 6 m derrière la machine'],
    ['Arrêts d\'urgence', 'Bouton sur le tableau de bord, bouton sur la commande bimanuelle, câble d\'arrêt d\'urgence le long du bras du manipulateur (en plus de ceux de la machine et du groupe de puissance)'],
    ['Conditions d\'utilisation', 'Sol horizontal, écart de 3° au plus ; −20 à +50 °C ; niveau sonore de la machine : 106 dB ; machine ancrée au sol avant tout positionnement ou forage'],
    ['Couples de serrage de la console murale (4.2.6)', '197 N·m et 150 N·m'],
    ['Couleurs', 'Jaune Epiroc ; patin et capot des vannes gris anthracite ; coffrets du manipulateur en acier inoxydable — d\'après les photos de la machine du client ; vérins de relevage jaunes et commande à deux mains jaune à capots gris, d\'après les figures du manuel RHS'],
  ],
  weights: [
    ['Foreuse 1800 Smart 6, rotation A-N', '1 950 kg (4 299 lb)'],
    ['Manipulateur de tiges RHS', 'environ 600 kg (1 323 lb)'],
    ['Groupe de puissance PU6E', `${POIDS_PU6E}. ${POIDS_DOUTEUX}`],
    ['Dispositif de rotation 80CC A-N', '162 kg (357 lb)'],
    ['Palan de travail au câble, sans câble', '120 kg (265 lb)'],
  ],
  sheetTitles: {
    P01: 'Manuel RHS, 4.3 : composants principaux — la Diamec U6 avec son manipulateur de tiges (page 19)',
    P02: 'Manipulation, 2.4 : composants principaux de l\'unité de forage, repères 1 à 10 (page 9)',
    P03: 'Manuel RHS, 4.3 : système de gestion de tiges, repères A à H (page 20)',
    P04: 'Manipulation, 2.4.1 : unité d\'alimentation électrique PU6E (page 10)',
    P05: 'Manipulation, 3.1 : tableau de bord (page 11)',
    P06: 'Manuel RHS, 7 : panneau de commande à deux mains, tableau de commande RCS, pédale (pages 27 et 28)',
    P07: 'Manipulation, 9.1 : dimensions de transport (page 49)',
    P08: 'Manipulation, 9.4 : dimensions de travail (page 51)',
    P09: 'Manipulation, 4.1.1 : disposition des unités sur le site de forage (page 13)',
    P10: 'Manipulation, 4.2.1 : configuration avec la console murale et les jambes arrière (page 14)',
    P11: 'Manuel RHS, 3.2 : panneaux sur le RHS (page 18)',
    P12: 'Manuel RHS, 5.1 : zone de danger (page 21)',
    P13: 'Manuel RHS, 10.1 et 10.2 : levage du manipulateur et centre de gravité (page 52)',
    P14: 'Manipulation, 9.14 : unité moteur PU6E, dimensions et poids (page 55)',
    P15: 'Manipulation, 10.3 : tuyaux d\'extension de glissière, poulies et jambes arrière (page 59)',
    P16: 'Manipulation, 3.2 : tableau de démarreur (page 12)',
  },
  root: 'P01',
  assemblies: {
    P01: {
      title: 'Diamec U6 with RHS',
      titleFr: 'Foreuse Diamec Smart 6 (U6) avec manipulateur de tiges : la place de forage',
      pn: '',
      sheets: ['P01', 'P09', 'P12', 'P07', 'P08'],
      note: `Vue d'ensemble : la foreuse à plat, au plus bas (axe de la tige à ${mm(COTE.axeBas)}, soit 56 po du plancher, mesure du client), le manipulateur de tiges RHS monté à gauche de la glissière et tenant une tige de 3 m dans l'axe du forage, derrière le dispositif de rotation ; le support des poulies est rabattu sous l'axe pour laisser passer la tige. Le groupe de puissance PU6E est d'un côté, le tableau de bord et la commande bimanuelle de l'autre, hors de la zone de danger (disposition de la figure 4.1.1). Sans la cage grillagée (demande du client) ni les jambes arrière (glissière à plat). Flexibles et câbles compris : du groupe de puissance au capot des vannes, puis à chaque organe. Formes relevées sur les figures des manuels, à l\'échelle des cotes publiées (voir les caractéristiques).`,
      parts: [
        L(1, 1, 'UNITÉ DE FORAGE Diamec Smart 6 (drilling unit)', 'Patin, pont tournant, positionneur, châssis de glissière 1800, dispositif de rotation, porte-tige, palan, capot des vannes.', { link: 'P02', pseudo: true }),
        L(2, 1, 'MANIPULATEUR DE TIGES RHS (rod handling system)', 'Environ 600 kg ; 100 kg au plus au bras. Montré avec une tige de calibre N de 3 m.', { link: 'P03', pseudo: true }),
        L(3, 1, 'GROUPE DE PUISSANCE ÉLECTRIQUE PU6E (power unit)', `90 kW ; ${POIDS_PU6E}, à vérifier sur la plaque. Place et orientation indicatives (zone A de la figure 4.1.1).`, { link: 'P04', pseudo: true }),
        L(4, 1, 'TABLEAU DE BORD RCS sur pied (operator panel)', 'Place indicative (zone B de la figure 4.1.1).', { link: 'P05', pseudo: true }),
        L(5, 1, 'PANNEAU DE COMMANDE À DEUX MAINS et pédale (two-hand control, pedal)', 'À placer hors de la zone de danger, la pédale à portée du pied.', { link: 'P06', pseudo: true }),
        L(6, 1, 'FLEXIBLES ET CÂBLES DE LIAISON entre les unités', `${SANS} Faisceau sous gaine spiralée jaune de la foreuse à la cloison du groupe de puissance (pression P1, retour T, LS, eau, câble), câble du tableau de bord (lové au sol), câble de la commande bimanuelle jusqu'au support de raccordement du manipulateur, flexibles RHP1 et RHT1 et câble du manipulateur. Parcours et longueurs indicatifs. Toujours raccorder la tresse de mise à la terre avant les flexibles hydrauliques (Sécurité).`, { pseudo: true }),
      ],
    },
    P02: {
      title: 'Drilling unit',
      titleFr: 'Unité de forage : glissière inclinée, console murale au sol, jambes arrière posées',
      pn: '',
      sheets: ['P02', 'P10', 'P15', 'P07', 'P08'],
      note: `Repères 1 à 10 de la figure 2.4 du manuel de manipulation ; les pièces visibles sur les figures mais non repérées portent les repères 12 à 14 (le 11 était réservé à la cage grillagée, non modélisée à la demande du client). Pose de la figure 4.2.1 : glissière inclinée de 55° vers le bas, console murale au sol, jambes arrière entre le patin et le haut du mât. Patin de 2 700 mm (publié) sur 1 200 mm : celui de la machine avec manipulateur (manuel RHS, figures 4.3 et 10.2) ; le patin plus étroit de la figure 2.4 est celui de la machine sans manipulateur, dont la largeur publiée est de 1 100 mm. Glissière de 2 830 mm, bras du positionneur de 1 190 mm entre axes, axe du forage à 524 mm au-dessus de l'axe de bascule : relevés sur les figures 9.1 et 10.2, à l'échelle du patin. Le capot est à droite de la machine (en regardant vers le trou), comme sur les photos du client.`,
      parts: [
        L(1, 1, 'CHÂSSIS DE GLISSIÈRE 1800 (feed frame)', `Poutre, rails, vérin d'avance direct (sans chaîne), berceau et flasques de bout. Course de 1 800 mm, 65 kN. ${EST}`),
        L(2, 1, 'DISPOSITIF DE ROTATION 80CC A-N (rotation unit)', `Broche creuse de ${mm(COTE.broche)}, mandrin, moteur hydraulique. 1 640 tr/min, 1 080 N·m, 162 kg. ${EST}`),
        L(3, 1, 'PORTE-TIGE (rod holder)', `Alésage de ${mm(COTE.porteTige)} sans mâchoires. Ouverture hydraulique, fermeture au gaz : il se ferme dès que la pression hydraulique tombe. ${EST}`),
        L(4, 1, 'CONSOLE MURALE (wall bracket)', 'Au bout avant des tubes de rallonge ; à appuyer étroitement contre la roche, puis serrer ses vis (197 et 150 N·m, section 4.2.6).'),
        L(5, 1, 'VANNES DE RÉGLAGE sous capot (control valves)', 'Les vannes de commande du positionneur (et des crics de soutien, en option) s\'atteignent par la découpe du capot. Capot gris anthracite, à droite du patin.'),
        L(6, 1, 'PATIN (skid)', `${mm(COTE.patin.long)} de long (publié). À ancrer au sol ou à la plateforme par des boulons d'ancrage avant tout positionnement. Lisses percées, deux traverses en tube de 1 200 mm, tôle du pont tournant, platines d'ancrage : relevés sur les figures et les photos.`),
        L(7, 2, 'JAMBE ARRIÈRE (rear leg)', 'Étai télescopique du patin au haut du mât ; à poser une fois la glissière ancrée par la console murale. Tubes de 3 m, Ø 49 à 50 mm.'),
        L(8, 1, 'PALAN DE TRAVAIL AU CÂBLE (wireline hoist)', '1 300 m de câble de 4,75 mm, 4 à 10 kN. Réservé au forage : tout levage de charge ou de personne est interdit. Suspendu sous l\'arrière de la glissière ; place relevée sur la vue de côté.'),
        L(9, 1, 'POULIE SUPÉRIEURE (top sheave)', 'Sur le bout arrière des tubes de rallonge, avec sa traverse. Se rabat pour le transport et pour la manipulation des tiges.'),
        L(10, 1, 'POULIE DE TIGE (rod sheave)', 'Fixée aux tubes de rallonge.'),
        L(12, 1, 'POSITIONNEUR : bras, vérins de relevage et vérin de bascule', `${SANS} Bras de 1 190 mm entre axes, portant la bande bleue « DIAMEC SMART 6 » ; deux vérins de relevage, un vérin de bascule, un bloc de retenue sous chacun. ${EST}`),
        L(13, 1, 'PONT TOURNANT (turntable)', `${SANS} Section 4.2.7 : l'unité de forage pivote sur 360° à l'horizontale ; avec le manipulateur de tiges, ± 15°. Le centre de gravité se déplace avec la rotation. À bloquer parallèle au patin pour le levage et le transport.`),
        L(14, 2, 'TUBE DE RALLONGE DE GLISSIÈRE (mast extension tube)', `${SANS} Ø ${mm(COTE.tubeEtai)} ; portent la console murale à l'avant, les poulies à l'arrière.`),
        L(15, 1, 'CHAÎNE PORTE-CÂBLES ET FLEXIBLES HYDRAULIQUES de l\'unité de forage', `${SANS} Chaîne porte-câbles au flanc de la glissière (visible sur la figure 2.4) qui suit le dispositif de rotation ; faisceau sous gaine spiralée noire du capot des vannes au guide-flexibles gris de la chaîne ; flexibles du moteur de rotation, du mandrin, du vérin d'avance, du porte-tige, du palan et des vérins du positionneur. Le manuel ne montre pas les parcours, supposés ici. Ne jamais remplacer un flexible à haute pression par un flexible de moindre qualité que celui d'origine.`),
        L(16, 1, 'MANIPULATEUR DE TIGES RHS (rod handling system)', 'Monté à gauche de la glissière, par 10 vis M16 ; il s\'incline avec elle.', { link: 'P03', pseudo: true }),
        L(17, 1, 'FLEXIBLES RHP1 ET RHT1 ET CÂBLE du manipulateur', `${SANS} Pression et retour du manipulateur, du capot des vannes au support de raccordement sous le chariot (de là, deux flexibles vont au bloc de valves), et câble (manuel RHS, section 9 : à débrancher et obturer pour séparer le manipulateur de la foreuse).`),
      ],
    },
    P03: {
      title: 'RHS - Rod Handling System',
      titleFr: 'Manipulateur de tiges RHS',
      pn: '',
      sheets: ['P03', 'P11', 'P13', 'P12'],
      note: `Repères A à H de la figure 4.3 du manuel RHS (« Système de gestion de tiges »). Le bras est montré en position « centre du forage » (M1) : la tige dans l'axe du forage, tenue par les deux préhenseurs, son bout arrière sur le support de tige. Le bras coulisse sur la poutrelle de guidage, pivote autour d'elle et se replie pour prendre ou rendre la tige à un magasin horizontal ou à un râtelier debout. Charge maximale : 100 kg. Poutrelle de 2 860 mm, préhenseurs et support de tige : relevés sur la figure 10.2, à l'échelle du patin.`,
      parts: [
        L('A', 1, 'POUTRELLE DE GUIDAGE (guide beam)', 'Fixée aux deux bouts de la poutre de guidage de la machine par 10 vis M16, rondelles et écrous ; anneaux de levage aux bouts (repère B de la section 10.1).'),
        L('B', 1, 'BRAS PRINCIPAL (main arm)', 'Chariot sur la poutrelle, actionneur de pivotement à brides boulonnées, deux flasques ajourés et glissière de tige ; câble d\'arrêt d\'urgence le long du bras (section 6.1.3).'),
        L('C', 1, 'PINCE À CORDON (string gripper)', 'À l\'avant du bras, du côté du dispositif de rotation.'),
        L('D', 1, 'REVÊTEMENT EXTÉRIEUR (outer casing)', 'Fourreau entre les deux préhenseurs.'),
        L('E', 2, 'PRÉHENSEUR DE TIGE (rod gripper)', 'À régler au calibre de la tige (A, B, N ou H) : écart de 5 mm entre la tige et la griffe quand le préhenseur est ouvert (sections 11.2.2 et 11.3).'),
        L('F', 1, 'SUPPORT DE TIGE (rod support)', 'Berceau en demi-lune qui coiffe le bout de la tige, avec le capteur d\'extrémité de tige ; à régler au calibre (section 11.2.3).'),
        L('G', 1, 'BLOC DE VALVES (valve block)'),
        L('H', 1, 'COMMUTATEUR (switch box)', 'Coffret de raccordement en acier inoxydable (photos du client).'),
        L('J', 1, 'FLEXIBLES HYDRAULIQUES du manipulateur', `${SANS} Du bloc de valves à l'actionneur de pivotement, aux deux préhenseurs, à la pince à cordon et au vérin de la glissière de tige. Raccords relevés sur la figure 4.3 ; parcours supposés.`),
        L('T', 1, 'TIGE DE FORAGE, calibre N, 3 m', `Ne fait pas partie du manipulateur : montrée pour situer la prise. Ø ${mm(COTE.tige.d)}.`, { pseudo: true }),
      ],
    },
    P04: {
      title: 'Power unit PU6E',
      titleFr: 'Groupe de puissance électrique PU6E',
      pn: '',
      sheets: ['P04', 'P14', 'P16'],
      note: `Repères A et B de la figure 2.4.1 ; châssis et carrosserie sans repère. Encombrement publié : ${mm(COTE.pu6e.A)} × ${mm(COTE.pu6e.C)} × ${mm(COTE.pu6e.B)}, ${POIDS_PU6E}. ${POIDS_DOUTEUX} Par le bout ouvert, on voit le réservoir et les deux pompes en tandem de la figure 9.14 (principale, puis de service). Le refroidisseur, caché, n'est pas modélisé. Formes relevées sur les figures 2.4.1 et 9.14.`,
      parts: [
        L('A', 1, 'TABLEAU DE DÉMARREUR (starter panel)', 'Six voyants (alimentation, température du moteur, ordre des phases, niveau d\'huile bas, température d\'huile, réarmement de l\'arrêt d\'urgence) et quatre commandes (démarrage et arrêt du moteur, interrupteur principal, démarrage à distance, RCS) : section 3.2. Symboles non reproduits.'),
        L('B', 1, 'MOTEUR ÉLECTRIQUE (electric motor)', '90 kW (121 cv) à 1 450 tr/min. La figure dit « moteurs électriques » ; un seul est montré. Doit tourner en sens horaire vu du côté du ventilateur.'),
        L('C', 1, 'CARROSSERIE', SANS),
        L('D', 1, 'CHÂSSIS à passages de fourches', SANS),
        L('E', 1, 'RACCORDEMENT DE CLOISON (bulkhead)', `${SANS} Flexible de pression (P1, à joint torique frontal), de retour (T) et LS vers la foreuse ; WD ; entrée et sortie du refroidisseur (CI, CO) ; entrée et sortie d'eau. Repères relevés sur la photo du client, non gravés sur le modèle ; place sur le groupe estimée.`),
      ],
    },
    P05: {
      title: 'Operator panel',
      titleFr: 'Tableau de bord (système de commande RCS)',
      pn: '',
      sheets: ['P05'],
      note: `Repères A à E de la figure 3.1 ; pupitre et extincteur sans repère. ${SANS_COTE}`,
      parts: [
        L('A', 1, 'ÉCRAN TACTILE (touch screen)', 'Dans sa coque jaune ; dalle bleue unie, comme sur la figure 3.1 : aucun affichage reproduit.'),
        L('B', 1, 'BOUTON DE RÉGLAGE (adjusting knob)'),
        L('C', 1, 'LEVIER DE COMMANDE (joystick)'),
        L('D', 1, 'ARRÊT D\'URGENCE (emergency stop)', 'Réarmement : tourner le bouton en sens horaire et le tirer.'),
        L('E', 1, 'PIED RÉGLABLE EN HAUTEUR (stand)'),
        L('F', 1, 'EXTINCTEUR', `${SANS} Sur le support du tableau de commande (manuel RHS, section 6.2.1) ; un extincteur utilisé doit être remplacé immédiatement.`),
        L('G', 1, 'PUPITRE', SANS),
      ],
    },
    P06: {
      title: 'Two-hand control and pedal',
      titleFr: 'Panneau de commande à deux mains et pédale',
      pn: '',
      sheets: ['P06'],
      note: `Repères A et B de la figure 7.1 du manuel RHS ; boîtier et pédale sans repère. Les deux boutons, à actionner ensemble des deux mains, lancent les mouvements du manipulateur ; la pédale (section 7.3) arrête les fonctions automatiques du RHS. Boîtier jaune, capots et pied gris, comme sur la figure du manuel (sur la machine du client, le boîtier est noir) ; pédale d'après la photo du client. ${SANS_COTE}`,
      parts: [
        L('A', 1, 'BOUTON D\'ARRÊT D\'URGENCE (emergency stop)'),
        L('B', 2, 'BOUTON OPÉRATEUR (operator button)', 'Un pour chaque main, sous sa coupole de protection.'),
        L('C', 1, 'BOÎTIER SUR PIED', SANS),
        L('P', 1, 'PÉDALE (pedal)', `${SANS} À placer de façon à ce qu'elle soit facile d'accès.`),
      ],
    },
  },
  documents: [],
};

mkdirSync(new URL('../public/equipment/epiroc-diamec-u6/', import.meta.url), { recursive: true });
writeFileSync(new URL('../public/equipment/epiroc-diamec-u6/data.json', import.meta.url), `${JSON.stringify(data, null, 1)}\n`);
console.log('data.json écrit');
