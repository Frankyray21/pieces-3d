// Schémas électriques des foreuses, relevés dans les manuels : composants, fils et appareils du chantier, en données. coffrets.js les dessine et les anime.
// Cotes en centimètres depuis le centre du coffret ; la porte est levée au-dessus. taille : [largeur, hauteur] ; porteH : [bas, hauteur].
// comp, porte : [repère, type, x, y, nom, rôle, condition d'allumage ou de mouvement, réglages de la forme].
// fils : [circuit, condition, 'a>b>c', ...] ; « a.h » ou « a.b » impose la rangée de bornes du haut ou du bas. voies : là où courent les fils ; goulottes : celles qu'on dessine.
// force : [condition, [x, y, z, ex, ey, ez], ...] : fil du milieu des trois phases, et l'écart de ses deux voisins. terres : tracés des conducteurs de terre.
// champ : [repère, type, pièces du modèle 3D (null : pas dessinée), nom, rôle, circuit, condition]. Conditions : voir etat() dans coffrets.js.
// vues : pour chaque étape de la leçon, les composants et les circuits dont elle parle ; le reste s'efface. cadre : ce que la caméra vise, s'il diffère.
// disposition : 'plan' (place des composants relevée sur le plan du panneau) ou 'schema' (rangés pour la lecture : le manuel ne donne pas leur place).

const BOUCLE = "Boucle surveillée par la mine : si elle s'ouvre, le poste de la mine coupe le câble.";
const ZENER = "Au bout de la boucle, elle laisse passer le petit courant de contrôle vers la terre sous une tension connue, 5,6 V. Le poste de la mine reconnaît cette signature : un fil coincé à la terre ne le trompe pas.";
const SSW = "Des thyristors laissent passer peu à peu le courant : le moteur prend son élan sans à-coup. Il porte aussi la protection de surcharge du moteur.";
const TORE = "Les trois phases le traversent ensemble. Tant que tout le courant revient par les phases, il ne sent rien. Une fuite à la terre brise l'équilibre et il l'annonce au relais.";
const BENDER = "Il lit le tore. En cas de fuite, son contact arrête le démarreur et allume le voyant rouge. Il reste déclenché jusqu'au réarmement.";
const MCB = 'Il protège son fil. En cas de défaut, il saute seul et le reste continue de marcher.';
const BORNES = "Chaque fil qui sort du coffret passe par une borne numérotée. Le numéro est le même sur le schéma : on suit un fil sans rien démonter.";
const DISJ = "La poignée de la porte le commande. Il coupe les trois phases d'un coup, à la main ou tout seul en court-circuit.";
const CHAMPIGNON = "Un seul bouton, deux contacts : l'un ouvre la boucle du contrôle de terre, donc la mine coupe le câble, et l'autre ouvre la chaîne de démarrage.";
const MAINTIEN = "On tient le bouton jusqu'à ce que le 120 V arrive. Ce 120 V colle le relais, et son propre contact remplace le doigt. On dit qu'il s'automaintient.";
const PHASES = ['phases', '600'], V = (c, f, cadre) => ({ c, f, cadre });

// ---------------------------------------------------------------- STM-1500
const STM = { nom: 'STM-1500', feuilles: 'P095, P024, P025, P084 à P094', disposition: 'schema', demarreur: 'progressif', tore: true, bouton: true, tension: '600 V', yc: 0.05,
  taille: [62, 82], porteH: [45, 23], entree: -22.5, sortie: -7, presse: [14, 0.9, 4], poignee: [25.6, 59.5],
  goulottes: [[-28.3, 37.2, 28.3, 37.2], [7.6, 23.6, 28.3, 23.6], [7.6, 10.2, 28.3, 10.2], [7.6, -5.2, 28.3, -5.2], [7.6, -19.8, 28.3, -19.8], [7.6, -33, 28.3, -33], [-28.3, -35, -28.3, 37.2], [7.6, -33, 7.6, 37.2], [28.3, -33, 28.3, 37.2]],
  voies: [[-28.3, 37.2, 28.3, 37.2], [7.6, 23.6, 28.3, 23.6], [7.6, 10.2, 28.3, 10.2], [7.6, -5.2, 28.3, -5.2], [7.6, -19.8, 28.3, -19.8], [7.6, -33, 28.3, -33], [-28.3, -35, -28.3, 56.4], [7.6, -33, 7.6, 37.2], [28.3, -33, 28.3, 37.2], [-28.3, 56.4, 28.3, 56.4]],
  rails: [[9.4, 26.6, 30.4], [9.4, 26.6, 16.9], [9.4, 26.6, -26.4]], terre: [[17.5, -37.4, 17, 9]],
  force: [['v0', [-22.5, -41, 4.2, -1.1, 0, 0], [-22.6, -36.5, 2.3, -2, 0, 0], [-22.6, 33.35, 2.3, -2, 1.25, 0], [-7, 33.35, 2.3, 3.5, 1.25, 0], [-7, 29, 2.3, 3.5, 0, 0]],
    ['v600', [-7, 13.9, 2.3, 3.5, 0, 0], [-7, 4, 4.4, 3.5, 0, 0], [-7, 2.2, 6.5, 3.5, 0, 0], [-7, 1.6, 9.2, 6.4, 0, 0], [-7, 0.2, 9.2, 6.4, 0, 0]],
    ['run', [-7, -26.6, 9.2, 6.4, 0, 0], [-7, -29.1, 9.2, 6.4, 0, 0], [-7, -36, 4.5, 1.2, 0, 0], [-7, -41, 4.2, 1.1, 0, 0]]],
  terres: [[[-21, -41, 3], [-20.4, -38.6, 1], [10.2, -38.6, 1], [10.2, -37.4, 2.4]], [[-5.8, -41, 3], [-4.4, -39.4, 1.6], [14, -39.4, 1.6], [14, -37.4, 2.4]]],
  poses: { GC: { voie: 6, avant: [[-24, -41, 3.4], [-25.4, -38.6, 2.4], [-26.4, -37, 1.6]] }, L1: { voie: 7, avant: [[-10.5, 12.3, 1.5], [-10.5, 11.5, 0.7], [3, 11.5, 0.7]] }, L3: { voie: 7, avant: [[-3.5, 12.3, 1.5], [-3.5, 10.9, 0.7], [3, 10.9, 0.7]] }, TERRE: { voie: 5, avant: [[22, -37.4, 2.6], [22, -35.4, 2.2]] }, 'SSW-07': { voie: 7, avant: [[4.3, -9, 9], [5.4, -9, 6]] }, CHANTIER: { voie: 5, avant: [[14, -41, 3], [14, -36, 2.6]] } },
  comp: [
    ['DISJ', 'disj', -7, 21.5, 'disjoncteur principal, 225 A', DISJ, 'disj'],
    ['TORE', 'tore', -7, 7, 'tore de détection, 200:5 A', TORE, 'faute'],
    ['SSW-07', 'ssw', -7, -13.4, 'démarreur progressif WEG SSW-07', `${SSW} Il met en marche le moteur de 125 HP.`, 'run'],
    ['R1', 'rel', 10.4, 30.4, 'relais de maintien du contrôle de terre', MAINTIEN, 'tient', { w: 2.5 }],
    ['R2', 'rel', 12.95, 30.4, "relais d'arrêt d'urgence, 12 V", "Le contrôleur de sécurité de la console l'alimente tant que la corde et l'arrêt de la console sont relâchés. Son contact est dans la chaîne de démarrage.", 'sur', { w: 2.5 }],
    ['R3', 'rel', 15.5, 30.4, 'relais de marche', "Le démarreur le colle quand le moteur tourne. Son contact coupe alors la valve de décharge.", 'run', { w: 2.5 }],
    ['R4', 'rel', 18.05, 30.4, "relais du niveau d'huile", "Tant que l'huile est au bon niveau, il reste collé et laisse passer la chaîne de démarrage.", 'dc', { w: 2.5 }],
    ['R5', 'rel', 20.6, 30.4, "relais du voyant d'huile basse", "Il est collé en même temps que R4. Si l'huile manque, il lâche, et son contact de repos allume le voyant.", 'dc', { w: 2.5 }],
    ['ZENER', 'zener', 24.4, 30.4, 'diode Zener 5,6 V', ZENER, 'gc'],
    ['F1', 'fus', 10.1, 16.9, 'fusible 8 A, phase A', 'Il protège le transformateur du côté 600 V.', 'v600'], ['F2', 'fus', 11.9, 16.9, 'fusible 8 A, phase C', 'Il protège le transformateur du côté 600 V.', 'v600'],
    ['D1', 'mcb', 14.2, 16.9, 'disjoncteur 15 A, première prise', MCB, 'v120'], ['D2', 'mcb', 16, 16.9, 'disjoncteur 15 A, deuxième prise', MCB, 'v120'], ['D3', 'mcb', 17.8, 16.9, 'disjoncteur 5 A, commande', MCB, 'v120'], ['D4', 'mcb', 19.6, 16.9, 'disjoncteur 0,5 A, électronique du démarreur', `${MCB} Il est branché après D3.`, 'v120'], ['F3', 'fus', 21.7, 16.9, 'fusible 6 A, relais Bender', 'Il protège le relais de fuite.', 'v120'],
    ['BENDER', 'bender', 24.7, 16.9, 'relais de fuite à la terre Bender', BENDER, 'v120'],
    ['TX', 'trans', 17.95, 2.5, 'transformateur, 3 kVA', "Il prend deux phases, tout de suite après le disjoncteur, et donne le 120 V de la commande et des prises.", 'v600', { w: 15, h: 12.2, d: 9 }],
    ['ALIM-12', 'ps', 17.5, -12.4, 'alimentation 12 V continu', "Elle nourrit la valve de décharge, le capteur de niveau et les relais R4 et R5.", 'dc', { w: 11, h: 11, d: 7 }],
    ['BORNES', 'born', 18, -26.4, 'bornes de raccordement', `${BORNES} Par exemple, 20C et 21 pour l'arrêt d'urgence.`, 'v120', { n: 22 }],
  ],
  porte: [
    ['AU', 'au', -21.5, 58, "arrêt d'urgence", CHAMPIGNON, 'au'],
    ['GC-START', 'pb', -12.4, 51.8, 'bouton du contrôle de terre', "On le tient quelques secondes : il ferme la boucle le temps que la mine donne le 600 V et que R1 prenne la relève.", 'gcb', { t: 'noir' }],
    ['START', 'pb', -4.6, 51.8, 'bouton de départ', 'Vert. Il ferme la chaîne de démarrage un instant.', 'dep', { t: 'vert' }], ['STOP', 'pb', 2.6, 51.8, "bouton d'arrêt normal", 'Rouge. Il arrête le moteur, mais tout reste sous tension.', 'jamais', { t: 'rouge' }], ['RESET', 'pb', 9.8, 51.8, 'bouton de réarmement', "Il efface un défaut du démarreur, une fois la cause trouvée.", 'reset', { t: 'sarcelle' }],
    ['POWER-ON', 'led', -12.4, 61.8, 'voyant sous tension', 'Vert : le 120 V de la commande est là.', 'v120', { t: 'ledVert' }], ['READY', 'led', -4.6, 61.8, 'voyant prêt', "Vert : le relais Bender n'a pas vu de fuite.", 'pret', { t: 'ledVert' }], ['FAULT', 'led', 2.6, 61.8, 'voyant défaut du démarreur', 'Rouge, allumé par un contact du démarreur.', 'jamais', { t: 'ledRouge' }],
    ['LOW-OIL', 'led', 9.8, 61.8, "voyant d'huile basse", "Rouge. Il s'allume quand R5 lâche.", 'jamais', { t: 'ledRouge' }], ['GND-FAULT', 'led', 17.6, 61.8, 'voyant fuite à la terre', 'Rouge. Le même bouton réarme le relais Bender.', 'fauteR', { t: 'ledRouge' }],
    ['PRISES', 'prise', 17.6, 52.2, 'prises 120 V protégées', "Le schéma en montre deux ; une seule est dessinée. Elles coupent toutes seules à la moindre fuite : elles protègent la personne, pas le moteur.", 'v120'],
  ],
  fils: [
    ['terre', 'gc', 'GC>AU>GC-START>ZENER>TERRE'], ['terre', 'tient', 'GC-START>R1.h', 'R1.h>ZENER'],
    ['600', 'v600', 'L1>F1.h', 'L3>F2.h', 'F1.b>TX.h', 'F2.b>TX.h'],
    ['120', 'v120', 'TX.b>D1.b', 'TX.b>D2.b', 'TX.b>D3.b', 'TX.b>F3.b', 'D3.h>D4.h', 'D1.h>PRISES', 'D2.h>PRISES', 'D3.h>POWER-ON', 'D3.h>R1.b', 'D3.h>ALIM-12', 'F3.h>BENDER.h', 'D4.h>SSW-07'],
    ['mesure', 'v600', 'TORE>BENDER.b'],
    ['depart', 'autor', 'D3.h>R2.b', 'R2.b>R4.b', 'R4.b>AU>START', 'AU>BENDER.h'], ['depart', 'pretA', 'BENDER.h>STOP>SSW-07'], ['depart', 'dep', 'START>SSW-07'], ['depart', 'pret', 'BENDER.h>READY'], ['depart', 'fauteR', 'BENDER.h>GND-FAULT'], ['depart', 'reset', 'RESET>SSW-07'], ['depart', 'run', 'SSW-07>R3.b'], ['depart', 'jamais', 'SSW-07>FAULT', 'R5.h>LOW-OIL'],
    ['24', 'dc', 'ALIM-12>R4.h', 'ALIM-12>R5.h', 'ALIM-12>R3.h', 'ALIM-12>BORNES.h', 'BORNES.b>CHANTIER'], ['24', 'sur', 'BORNES.h>R2.h'],
  ],
  vues: [null, V(['AU', 'GC-START', 'POWER-ON', 'R1', 'ZENER', 'DISJ', 'TX'], ['terre', '120', ...PHASES], ['AU', 'POWER-ON', 'ZENER', 'DISJ']), V(['DISJ', 'F1', 'F2', 'TX', 'D1', 'D2', 'D3', 'D4', 'F3', 'POWER-ON', 'PRISES'], ['120', ...PHASES], ['F1', 'F3', 'TX', 'DISJ']),
    V(['D3', 'R2', 'R4', 'AU', 'START', 'STOP', 'BENDER', 'SSW-07'], ['depart', 'phases'], ['AU', 'R4', 'BENDER', 'START', 'DISJ']), V(['ALIM-12', 'BORNES', 'R2', 'R3', 'R4', 'R5', 'CORDE', 'BJ-08', 'AU-CONS', 'REL-CONS', 'DECHARGE', 'NIVEAU'], ['24'], ['ALIM-12', 'BORNES', 'R4', 'CORDE', 'NIVEAU', 'AU-CONS']),
    V(['TORE', 'BENDER', 'READY', 'GND-FAULT', 'RESET', 'SSW-07', 'DISJ'], ['mesure', 'depart', 'phases', 'vert'], ['TORE', 'BENDER', 'SSW-07']), V(['AU', 'R1', 'R2', 'DISJ', 'CORDE', 'AU-CONS'], ['terre', 'depart', 'phases'], ['AU', 'R2', 'DISJ', 'START'])],
  champ: [
    ['M', 'moteur', '2>29>17', 'moteur 125 HP', 'Il entraîne les trois pompes du groupe.', 'force', 'run'],
    ['CORDE', 'corde', '1>19>14>1', "corde d'arrêt d'urgence Telemecanique XY2-CH", "On tire la corde n'importe où le long de la foreuse et le moteur s'arrête. Il faut ensuite la réarmer au bouton bleu.", '24', 'sur'],
    ['BJ-08', 'boite', null, 'boîte de jonction BJ-08', "Sur la glissière. Elle réunit la corde, le contact du carter et celui de la première vitesse, puis un seul câble va à la console.", '24', 'sur'],
    ['AU-CONS', 'auc', '3>16>1>12', "arrêt d'urgence de la console", "Comme la corde, il coupe l'alimentation de R2 : le moteur s'arrête tout de suite. Le coffret, lui, garde son 600 V.", '24', 'sur'],
    ['REL-CONS', 'boite', '3>17>26', 'contrôleur de sécurité de la console', "Il surveille la corde, l'arrêt de la console et le carter. Ouvrir le carter n'arrête pas le moteur : il coupe l'huile de la rotation par deux valves.", '24', 'sur'],
    ['DECHARGE', 'valve', '3>17>24', 'valve électrique 12 V', "Le schéma l'appelle « release valve ». Elle est sous tension moteur arrêté, et R3 la coupe en marche. La relier à cette valve de la console est une déduction, à vérifier.", '24', 'repos'],
    ['NIVEAU', 'capteur', null, "contact de niveau d'huile", "Dans le réservoir du groupe. Si l'huile manque, R4 et R5 lâchent : le moteur s'arrête et le voyant s'allume.", '24', 'dc'],
  ] };

// ---------------------------------------------------------------- panneaux Pro Automation : BTI 4845 (LP12) et DR600-MU. Même circuit, deux rangements relevés sur les plans P238 et P255.
const ranger = (P, liste) => liste.filter(([r]) => P[r]).map(([rep, type, nom, role, cond, opt]) => [rep, P[rep][2]?.type || type, P[rep][0], P[rep][1], nom, role, cond, { ...opt, ...P[rep][2] }]);
const proAuto = (dr, P, reste, B2 = dr ? 'BORNES' : 'BORNES-2') => ({ disposition: 'plan', demarreur: 'progressif', tore: true, bouton: true, tension: '600 V', battants: 2, ...reste,
  comp: ranger(P, [
    ['DISJ1', 'disj', 'disjoncteur principal, 250 A', DISJ, 'disj'],
    ['CT1', 'tore', 'tore de détection des fuites', `${TORE} Il est entre le disjoncteur et le démarreur, avant la prise du transformateur.`, 'faute'],
    ['SS1', 'ssw', `démarreur progressif WEG SSW-07, ${dr ? '171' : '200'} A`, `${SSW} Il met en marche le moteur de ${dr ? '125 HP au plan (142 A)' : '150 HP (144 A)'}.`, 'run'],
    ['CT2', 'tc1', 'transmetteur de courant, 4-20 mA', "Il entoure un seul des trois fils du moteur. Il mesure le courant et l'envoie à l'automate : 4 mA pour zéro, 20 mA pour le plein. L'écran affiche la charge du moteur.", 'run'],
    ['FP', 'fus', 'fusibles du transformateur, 25 A', 'Ils protègent le transformateur du côté 600 V.', 'v600', { n: 2 }],
    ['FVT', 'fus', `fusibles de la mesure de tension, ${dr ? '1/2' : '1/4'} A`, 'Ils protègent les deux fils de 600 V qui vont au transmetteur VT1.', 'v600', { n: 2 }],
    ['DB1', 'repart', 'répartiteur 120 V', 'Une arrivée, plusieurs départs : le 120 V se partage ici.', 'v120'],
    ['CB1', 'mcb', 'disjoncteur 16 A, prise PD1', MCB, 'v120'], ['CB2', 'mcb', 'disjoncteur 6 A, relais de fuite', MCB, 'v120'], ['CB3', 'mcb', 'disjoncteur 10 A, commande 120 V', MCB, 'v120'], ['CB4', 'mcb', 'disjoncteur 10 A, alimentation PS2', MCB, 'v120'], ['CB5', 'mcb', 'disjoncteur 0,5 A, électronique de SS1', `${MCB} Il est branché après CB3.`, 'v120'],
    ['R1', 'rel', 'relais de maintien du contrôle de terre', MAINTIEN, 'tient', { w: 2.5 }], ['R2', 'rel', "relais d'autorisation du moteur", 'Son contact est dans la chaîne de démarrage, juste après BP-90. Sans lui, le bouton vert ne fait rien.', 'sur', { w: 2.5 }],
    ['RDFT1', 'bender', 'relais de fuite à la terre Bender RCM420', BENDER, 'v120'], ['ZENER', 'zener', 'diode Zener 5,6 V', ZENER, 'gc'],
    ['VT1', 'trd', 'transmetteur de tension AVT-600E', "Il dit à l'automate que le 600 V est présent.", 'v600'],
    ['SCAN1', 'radio', 'récepteur radio Scanreco G3', "Il reçoit les ordres de la télécommande et les passe à l'automate. Son arrêt d'urgence a sa propre boucle, à fils : il ne dépend pas de l'automate.", 'dc'],
    ['MCR1', 'rel', 'relais maître de sécurité', "Il tient tant que l'arrêt d'urgence du mât est relâché. S'il lâche, la radio, R11 et R2 lâchent avec lui.", 'sur', { w: 4.6 }], ['R11', 'rel', "relais de l'arrêt radio", "Il est au bout de la boucle d'arrêt d'urgence de la télécommande. Son contact alimente R2.", 'sur', { w: 4.6 }],
    ['R3', 'rel', 'relais de démarrage à distance', "Il fait la même chose que le bouton vert, mais sur l'ordre de l'automate.", 'jamais', { w: 2.5 }], ['RBO', 'rel', "relais d'arrêt par l'automate", "L'automate peut aussi ouvrir la boucle d'arrêt. Son contact est fermé au repos.", 'jamais', { w: 2.5 }],
    ['R12', 'rel', 'relais du ventilateur 1', "L'automate le ferme quand l'huile chauffe.", 'ordre', { w: 3.6 }], ['R13', 'rel', 'relais du ventilateur 2', "L'automate le ferme quand l'huile chauffe.", 'ordre', { w: 3.6 }],
    ['FU24', 'fus', 'fusible 24 V, 20 A', "Entre l'alimentation PS1 et tout le 24 V de la commande.", 'dc'], ['FU2', 'fus', 'fusible 20 A, ventilateur 1', 'Il protège le ventilateur et son fil.', 'dc2'], ['FU3', 'fus', 'fusible 20 A, ventilateur 2', 'Il protège le ventilateur et son fil.', 'dc2'],
    ['FU+U', 'fb', `fusible ${dr ? '6' : '2'} A, boucle d'arrêt`, "Il alimente l'arrêt d'urgence du mât.", 'dc'], ['FU7', 'fb', 'fusible 1 A, boucle radio', "Il alimente la boucle d'arrêt de la télécommande.", 'sur'], ['FU12', 'fb', 'fusible 2 A, écran', "Il protège l'écran de l'opérateur.", 'dc'], ['FU15', 'fb', 'fusible 6 A, chargeurs', 'Il protège les chargeurs de batteries de la télécommande.', 'dc'],
    ['CTRL1', 'plc', 'automate de la foreuse', 'Il reçoit la télécommande et les capteurs, puis commande les électrovannes une par une. Chaque sortie a son numéro au schéma.', 'dc'],
    ['BORNES', 'col', 'bornes de raccordement', BORNES, 'dc'], ['BORNES-2', 'col', 'deuxième colonne de bornes', BORNES, 'dc'],
  ]),
  porte: ranger(P, [
    ['BP-90', 'au', "arrêt d'urgence du panneau", CHAMPIGNON, 'au'],
    ['BP-01', 'pb', 'bouton du contrôle de terre', "Vert. On le tient quelques secondes : il ferme la boucle le temps que la mine donne le 600 V et que R1 prenne la relève.", 'gcb', { t: 'vert' }],
    ['LT-01', 'led', 'voyant sous tension', "Vert : le 120 V est là. Il reste allumé même en cas de fuite : c'est le rouge BL-70 qui l'annonce.", 'v120', { t: 'ledVert' }],
    ['SE-01', 'sel', 'sélecteur de la lumière de travail', 'Il alimente la prise PD2, réservée à la lumière.', 'v120'],
    ['BL-04', 'led', 'voyant et réarmement du démarreur', 'Rouge : le démarreur SS1 est en défaut. Le même bouton le réarme.', 'jamais', { t: 'ledRouge' }], ['BL-70', 'led', 'voyant fuite à la terre', 'Rouge : le relais Bender a déclenché. Le même bouton le réarme.', 'fauteR', { t: 'ledRouge' }],
    ['BP-03', 'pb', "bouton d'arrêt normal", 'Rouge. Il arrête le moteur, mais tout reste sous tension.', 'jamais', { t: 'rouge' }], ['BP-02', 'pb', 'bouton de départ', 'Vert. Il ferme la chaîne de démarrage un instant.', 'dep', { t: 'vert' }],
    ['POT-01', 'pot', 'potentiomètre du mélangeur à boue', 'Il règle la vitesse du mélangeur, commandé par la sortie SV-34.', 'dc'], ['SE-02', 'sel', 'sélecteur batterie ou 600 V', 'Position 1 : la commande 24 V vient de la batterie, par le convertisseur. Position 2 : elle vient du 600 V.', 'dc'],
    ['CLAVIER', 'clav', 'clavier du démarreur', "Il affiche le courant et la tension du moteur, et le code du défaut quand SS1 s'arrête.", 'v120'],
    ['PS2', 'ps', 'alimentation 24 V, 31,5 A', 'Réservée aux deux ventilateurs du refroidisseur. Elle est fixée derrière la porte.', 'dc2', { dedans: true }], ['PS1', 'ps', 'alimentation 24 V, 20 A', "Elle change le 120 V alternatif en 24 V continu. Elle prend son courant après l'arrêt d'urgence BP-90. Elle est fixée derrière la porte.", 'dc', { dedans: true }],
    ['CONV-1', 'ps', 'convertisseur 12 à 24 V, 360 W', "Sans câble 600 V, il tire le 24 V de la commande de la batterie de 12 V. Il est fixé derrière la porte.", 'jamais', { dedans: true }],
  ]),
  fils: [
    ['terre', 'gc', 'GC>BP-90>BP-01>ZENER>TERRE'], ['terre', 'tient', 'BP-01>R1.h', 'R1.h>ZENER'],
    ['600', 'v600', 'L1>FP', 'L2>FP', 'L1>FVT', 'L2>FVT', 'FP>TX2S', 'FP>TX2S', 'FVT>VT1', 'FVT>VT1'],
    ['120', 'v120', 'TX2S>DB1', 'TX2S>DB1', 'DB1>CB1', 'DB1>CB2', 'DB1>CB3', 'DB1>CB4', 'CB3>CB5', 'CB2>RDFT1', 'CB3>LT-01', 'CB3>SE-01', 'CB3>R1.b', 'CB4>PS2', 'CB5>SS1', 'CB1>CHANTIER', 'BP-90>PS1'],
    ['mesure', 'v600', 'CT1>RDFT1', 'VT1>CTRL1'], ['mesure', 'run', 'CT2>CTRL1'],
    ['depart', 'autor', 'CB3>BP-90', 'BP-90>R2.b', 'R2.b>BP-02', 'R2.b>RDFT1', 'R2.b>R3'], ['depart', 'pretA', 'RDFT1>BP-03>SS1'], ['depart', 'dep', 'BP-02>SS1'], ['depart', 'fauteR', 'RDFT1>BL-70'], ['depart', 'reset', 'BL-04>SS1'], ['depart', 'jamais', 'SS1>BL-04', 'R3>SS1'],
    ['24', 'dc', ...(dr ? ['PS1>SE-02', 'SE-02>FU24'] : ['PS1>FU24']), 'FU24>FU+U', 'FU24>FU12', 'FU24>FU15', 'FU24>CTRL1', 'FU+U>CHANTIER', 'FU12>CHANTIER', 'FU15>CHANTIER', 'BORNES>CHANTIER'], ...(dr ? [['24', 'jamais', 'CHANTIER>CONV-1', 'CONV-1>SE-02']] : []),
    ['24', 'sur', 'CHANTIER>MCR1', 'MCR1>FU7', 'FU7>SCAN1', 'SCAN1>RBO', 'RBO>R11', 'R11>R2.h'], ['24', 'dc2', 'PS2>FU2', 'PS2>FU3', 'FU2>R12', 'FU3>R13'],
    ['sortie', 'ordre', 'CTRL1>BORNES', `CTRL1>${B2}`, 'CTRL1>R12', 'CTRL1>R13', 'R12>CHANTIER', 'R13>CHANTIER', 'BORNES>CHANTIER', `${B2}>CHANTIER`], ['can', 'dc', 'SCAN1>CTRL1', 'CTRL1>CHANTIER'],
  ],
  vues: [null, V(['BP-90', 'BP-01', 'LT-01', 'R1', 'ZENER', 'DISJ1', 'DB1', 'FP', 'TX2'], ['terre', '120', ...PHASES], ['BP-90', 'LT-01', 'R1', 'ZENER']), V(['DISJ1', 'FP', 'FVT', 'VT1', 'TX2', 'DB1', 'CB1', 'CB2', 'CB3', 'CB4', 'CB5', 'LT-01', 'RDFT1', 'PD1'], ['120', ...PHASES], ['FP', 'DB1', 'CB5', 'DISJ1']),
    V(['CB3', 'BP-90', 'R2', 'BP-02', 'BP-03', 'RDFT1', 'SS1'], ['depart', 'phases'], ['BP-90', 'BP-02', 'R2', 'RDFT1', 'SS1']), V(['PS1', 'FU24', 'SCAN1', 'CTRL1', 'BORNES', 'BORNES-2', 'R12', 'R13', 'SV', 'M01-02', 'HMI', ...(dr ? ['SE-02', 'BATT', 'CTRL2'] : [])], ['24', 'sortie', 'can'], ['SCAN1', 'CTRL1', 'PS1', 'BORNES', 'SV', 'HMI']),
    V(['CT1', 'RDFT1', 'BL-70', 'SS1', 'DISJ1', 'M'], ['mesure', 'depart', 'phases', 'vert'], ['CT1', 'RDFT1', 'SS1', 'DISJ1']), V(['BP-90', 'R1', 'R2', 'MCR1', 'R11', 'DISJ1', 'AU-MAT', 'DIESEL'], ['terre', 'depart', '24', 'phases'], ['BP-90', 'DISJ1', 'R2', ...(dr ? [] : ['MCR1'])])],
});
const LP12 = proAuto(false, {
  SS1: [-44.5, 5.9], DISJ1: [-22, 13.8, { w: 12.7, h: 22 }], CT1: [-9.1, 4.9], CT2: [-38.1, -10.2, { haut: 8.4 }], FP: [-48, -23.2], FVT: [-44.4, -23.2], CB1: [-41.7, -23.2], CB2: [-39.9, -23.2], CB3: [-38.1, -23.2], CB4: [-36.3, -23.2], CB5: [-34.5, -23.2], R1: [-31.9, -23.2], R2: [-29.3, -23.2], DB1: [-24.4, -23.2, { w: 6.6, h: 7 }], RDFT1: [-10.4, -23.2], ZENER: [-5.6, -23.2],
  SCAN1: [10.7, 26, { w: 12, h: 18 }], MCR1: [21, 23.9], R11: [25.9, 23.9], FU24: [29.5, 23.9], FU2: [31.4, 23.9], FU3: [33.3, 23.9], R3: [36.2, 23.9], RBO: [38.8, 23.9], R12: [43.4, 23.9], R13: [48.6, 23.9], 'FU+U': [24.5, 11.4], FU7: [24.5, 9.5], FU12: [24.5, 7.6], FU15: [24.5, 5.7], CTRL1: [5.6, -3, { w: 7.2, h: 29.7 }], BORNES: [24.5, -13.4, { h: 30 }], 'BORNES-2': [45.5, -7.5, { h: 36 }],
  CLAVIER: [-35, 68.6], 'LT-01': [-27.6, 68.6], 'BP-90': [-47.5, 57.3], 'BP-01': [-38, 57.3], 'SE-01': [-30, 57.3], 'POT-01': [-21.5, 57.3], 'BL-04': [-38, 47.4], 'BL-70': [-30, 47.4], 'BP-03': [-13.6, 47.4], 'BP-02': [-5.9, 47.4], VT1: [-8, 64.5, { w: 10, h: 9, dedans: true }], PS2: [30.8, 58.6, { w: 15, h: 27, d: 7.6 }], PS1: [49, 58.6, { w: 15, h: 27, d: 7.6 }],
}, { nom: 'BTI 4845 (LP12)', feuilles: 'P238 à P254', plan: 'plan PA-UNI', yc: 0.95, taille: [122, 76], porteH: [41, 36], entree: -56.6, sortie: -48.6, rg: 2.3, presse: [30, 1.1, 5], poignee: [-18.2, 67.4],
  goulottes: [[-54, -14.5, -2.9, -14.5, 3.8], [-52, -32, -52, -14.5, 3.9], [-54, -32, -2.9, -32, 3.8], [17.3, 32, 55.7, 32, 3.8], [17.3, 15.2, 55.7, 15.2, 4.4], [55.7, -31.2, 55.7, 34, 5], [14, -31.2, 14, 15.2, 5], [34.9, -31.2, 34.9, 15.2, 6.4], [2.6, -31.2, 58.2, -31.2, 5.2]],
  voies: [[-52, -14.5, 0, -14.5], [-52, -31.6, -52, -14.5], [-52, -31.6, 55.7, -31.6], [17.3, 32, 55.7, 32], [0, 15.2, 55.7, 15.2], [55.7, -31.6, 55.7, 43.2], [14, -31.6, 14, 15.2], [34.9, -31.6, 34.9, 15.2], [0, -31.6, 0, 62.6], [-50, 43.2, 55.7, 43.2], [-50, 52.6, 0, 52.6], [-50, 62.6, 0, 62.6]],
  rails: [[-50, -3, -23.2], [18, 52, 23.9]], terre: [[-56, -9.8, 5, 3], [-30.6, 0.7, 3.4, 2]], decor: [['born', -16.6, -23.2, { n: 11 }]],
  force: [['v0', [-56.6, -38, 4.2, 1.1, 0, 0], [-58.6, -33, 2.4, 1.4, 0, 0], [-58.6, 30, 2.4, 1.4, -1.5, 0], [-22, 30, 2.4, -4.23, -1.5, 0], [-22, 25.5, 2.3, -4.23, 0, 0]],
    ['v600', [-22, 2.4, 2.3, -4.23, 0, 0], [-22, -2.7, 2.6, -4.23, -1.5, 0], [-9.1, -2.7, 4.9, 2.2, -1.5, 0], [-9.1, 8, 4.9, 2.2, 0, 0], [-9.1, 34.6, 5.4, 2.2, 1.4, 0], [-44.5, 34.6, 5.6, -6.4, 1.4, 0], [-44.5, 23.4, 8.9, -6.4, 0, 0], [-44.5, 20.2, 9.2, -6.4, 0, 0]],
    ['run', [-44.5, -8.5, 9.2, 6.4, 0, 0], [-44.5, -11.8, 8.6, 6.4, -1.3, 0], [-58.4, -11.8, 7.6, 1.5, -1.3, 0], [-58.4, -33.8, 7.4, 1.5, 0, 0], [-48.6, -35, 7, 1.2, -0.9, 0], [-48.6, -38, 4.2, 1.1, 0, 0]]],
  terres: [[[-58.2, -38, 3], [-60.2, -35.4, 1], [-60.2, -9.8, 1], [-57.4, -9.8, 2.4]], [[-49.8, -38, 3], [-51, -36.6, 1], [-55.6, -36.6, 1], [-55.6, -11.4, 1], [-54.6, -9.8, 2.4]]],
  poses: { GC: { voie: 2, avant: [[-55, -38, 3.4], [-54.6, -35.6, 1.4], [-51.5, -34, 1]] }, L1: { voie: 0, avant: [[-11.3, 13, 4.6], [-11.3, 13, 0.8], [-15, 13, 0.8], [-15, -12.8, 0.8]] }, L2: { voie: 0, avant: [[-9.1, 12.2, 4.6], [-9.1, 12.2, 0.8], [-14.6, 12.2, 0.8], [-14.6, -12.8, 0.8]] }, TERRE: { voie: 0, avant: [[-30.6, 0.7, 2.6], [-30.6, -1.4, 1], [-30.6, -12.8, 1]] },
    SS1: { voie: 0, avant: [[-33.2, -2, 8], [-32, -2, 6], [-32, -12.6, 2.2]] }, TX2S: { voie: 2, avant: [[-12, -38, 3], [-12, -34, 2.4]] }, CHANTIER: { voie: 2, avant: [[30, -38, 3], [30, -34.4, 2.4]] } },
  champ: [
    ['M', 'moteur', '6', 'moteur 150 HP, 144 A', 'Il entraîne toutes les pompes de la foreuse.', 'force', 'run'],
    ['TX2', 'trans', null, 'transformateur 5 kVA, 600 à 120/240 V', "Il est hors du panneau : deux câbles l'y relient, W63 pour le 600 V et W64 pour le 120 V. Sa place exacte sur la foreuse est à vérifier.", '600', 'v600', { retour: ['120', 'v120'], de: -12 }],
    ['HMI', 'ecran', '1>3>1>6', "écran de l'opérateur ifm CR1201", "Il parle à l'automate par le réseau CAN. La pédale FS-01 y est branchée. Sa place sur la foreuse est à vérifier.", 'can', 'dc'],
    ['SV', 'valve', '11', 'électrovannes des distributeurs', "Rotation SV-18 et SV-19, poussée SV-14 et SV-15, couple SV-59, inclinaison SV-38 et SV-39, coulissement SV-46 et SV-47. Une bobine tire un petit tiroir, et l'huile fait le reste.", 'sortie', 'ordre'],
    ['AU-MAT', 'auc', '3', "arrêt d'urgence du mât", "Il ouvre la boucle 24 V : MCR1, R11 et R2 lâchent, et le moteur s'arrête. Sa place précise sur le mât est à vérifier.", '24', 'sur'],
    ['M01-02', 'ventil', '8', 'ventilateurs du refroidisseur, 24 V', 'Chacun a son fusible et son relais, R12 ou R13.', 'sortie', 'ordre'],
    ['SV-35', 'valve', '7', "électrovanne de décharge de l'eau", "Elle relâche l'eau de la pompe triplex.", 'sortie', 'jamais'],
    ['PD1', 'prise', null, 'prise 120 V protégée', 'Sur le côté gauche du panneau.', '120', 'v120'],
    ['SV-24', 'valve', null, 'électrovannes des vérins de calage', "SV-24 et SV-26, à l'arrière.", 'sortie', 'jamais'],
  ] });
const DR600 = proAuto(true, {
  DISJ1: [10.4, 14.6, { w: 12.1, h: 20.7 }], VT1: [23, 2.2, { w: 7, h: 14 }], CT1: [33, 12.75], SS1: [53.3, 11.2], CT2: [59.7, -4.4, { haut: 8.6 }], FP: [9.5, -17.3], FVT: [13.2, -17.3], DB1: [18.5, -17.3, { w: 6, h: 7 }], FU24: [22.7, -17.3], FU2: [24.6, -17.3], FU3: [26.5, -17.3], CB1: [30.2, -17.3], CB2: [32, -17.3], CB3: [33.8, -17.3], CB4: [35.6, -17.3], CB5: [37.4, -17.3], R1: [40.2, -17.3], R2: [42.8, -17.3], R3: [45.4, -17.3], RBO: [48, -17.3], RDFT1: [57.2, -17.3], ZENER: [61.6, -17.3],
  SCAN1: [-57.4, 23.3, { w: 12, h: 18 }], CTRL1: [-40.4, 14.1, { w: 17, h: 28 }], 'FU+U': [-64.4, -20.5, { type: 'fus' }], FU7: [-62.5, -20.5, { type: 'fus' }], FU12: [-60.6, -20.5, { type: 'fus' }], FU15: [-58.7, -20.5, { type: 'fus' }], MCR1: [-51, -20.5], R11: [-46, -20.5], R12: [-36.6, -20.5], R13: [-32.5, -20.5], BORNES: [-16.3, 8.6, { h: 39 }],
  'SE-02': [-34.5, 46.6], 'POT-01': [-34.5, 56.8], 'CONV-1': [-17.3, 58, { w: 14, h: 21, d: 7.6 }], 'BP-90': [11, 52], 'LT-01': [20.6, 67], 'SE-01': [20.6, 56.8], 'BL-70': [20.6, 46.6], 'BP-01': [28.6, 56.8], 'BL-04': [28.6, 46.6], CLAVIER: [36.5, 47], 'BP-03': [48.9, 44.6], 'BP-02': [56.6, 44.6], PS2: [40, 62.6, { w: 12, h: 20, d: 7.6 }], PS1: [55, 62.6, { w: 12, h: 20, d: 7.6 }],
}, { nom: 'DR600-MU', feuilles: 'P255 à P271 du manuel de la LP12', plan: 'plan PA6371A « DRILL DR600MU »', yc: 1.2, statut: 'p', taille: [138, 72], porteH: [39, 36], entree: 0, sortie: 62.6, rg: 2.4, presse: [-44, 1.2, 5], poignee: [10.9, 66.6],
  goulottes: [[2.8, -8.6, 66.4, -8.6, 4.4], [2.8, -26.6, 66.4, -26.6, 4.4], [5.1, -26.6, 5.1, -8.6, 4.4], [-68, -11.5, -26.7, -11.5, 4.6], [-68, -30, -3.4, -30, 4.4], [-26.7, -30, -26.7, 34.6, 5.4], [-5.9, -30, -5.9, 34.6, 5.4]],
  voies: [[-5.9, -8.6, 66.4, -8.6], [-5.9, -26.6, 66.4, -26.6], [5.1, -26.6, 5.1, -8.6], [-66, -11.5, -26.7, -11.5], [-66, -30, -5.9, -30], [-26.7, -30, -26.7, 34], [-5.9, -30, -5.9, 61.6], [-36, 41, 62, 41], [-5.9, 51.6, 30, 51.6], [-5.9, 61.6, 30, 61.6], [-26.7, -26.6, -5.9, -26.6]],
  rails: [[7.8, 64, -17.3], [-66, -30, -20.5]], terre: [[18.9, 18.4, 3.2, 2]], decor: [['born', 52.4, -17.3, { n: 8 }], ['plaqueG', -58.4, 0.9, {}]],
  force: [['v0', [0, -36, 4.2, -1.1, 0, 0], [0, -32, 5.6, -1.4, 0, 0], [0, 31, 5.6, -1.4, 1.4, 0], [10.4, 31, 4, 4.03, 1.4, 0], [10.4, 25.6, 2.3, 4.03, 0, 0]],
    ['v600', [10.4, 3.6, 2.3, 4.03, 0, 0], [10.4, -2.4, 5.6, 4.03, 1.3, 0], [33, -2.4, 5.6, -2.2, 1.3, 0], [33, 8, 4.9, -2.2, 0, 0], [33, 17.4, 4.9, -2.2, 0, 0], [33, 31.6, 5.6, -2.2, 1.4, 0], [53.3, 31.6, 5.6, 6.4, 1.4, 0], [53.3, 28.6, 8.9, 6.4, 0, 0], [53.3, 25.6, 9.2, 6.4, 0, 0]],
    ['run', [53.3, -3.2, 9.2, 6.4, 0, 0], [53.3, -6.4, 8.6, 6.4, 1.3, 0], [66.4, -6.4, 7.6, 1.3, 1.3, 0], [66.4, -31, 7.4, 1.3, 0, 0], [62.6, -36, 4.2, 1.1, 0, 0]]],
  terres: [[[2, -36, 3], [3, -33.6, 1], [3, 28, 1], [18, 28, 1], [18, 19, 2.4]], [[61, -36, 3], [59.6, -33.6, 1], [3.8, -33.6, 1], [3.8, 27.2, 1], [19.8, 27.2, 1], [19.8, 19, 2.4]]],
  poses: { GC: { voie: 6, avant: [[-1.9, -36, 3.4], [-3, -33.6, 1.4], [-5, -32, 1]] }, L1: { voie: 0, avant: [[35.2, 19, 4.6], [35.2, 19, 0.8], [40, 19, 0.8], [40, -6.8, 0.8]] }, L2: { voie: 0, avant: [[33, 18.2, 4.6], [33, 18.2, 0.8], [39.5, 18.2, 0.8], [39.5, -6.8, 0.8]] }, TERRE: { voie: 0, avant: [[18.9, 18.4, 2.6], [18.2, 16.4, 1], [18.2, -6.8, 1]] },
    SS1: { voie: 0, avant: [[41.9, 2, 8], [41.2, 2, 6], [41.2, -6.6, 2.2]] }, TX2S: { voie: 1, avant: [[12, -36, 3], [12, -29, 2.4]] }, CHANTIER: { voie: 4, avant: [[-44, -36, 3], [-44, -32.4, 2.4]] } },
  champ: [
    ['M', 'moteur', 'A>3', 'moteur électrique', 'Le plan écrit 125 HP et 142 A ; le manuel de la DR600-MU écrit 100 HP. La plaque du moteur tranche.', 'force', 'run'],
    ['TX2', 'trans', 'A>39', 'transformateur 5 kVA, 600 à 120 V', "Il est hors des deux panneaux : le câble W63 lui amène le 600 V, le câble W64 rapporte le 120 V.", '600', 'v600', { retour: ['120', 'v120'], de: 12 }],
    ['HMI', 'ecran', 'I>1', 'télécommande et écran', "La télécommande parle au récepteur SCAN1. L'écran ifm CR1201 passe par le réseau CAN.", 'can', 'dc'],
    ['SV', 'valve', null, 'électrovannes des distributeurs', "Avance SV-1, 2, 5 et 6, traction SV-20 à SV-23, vérins de calage SV-25 à SV-31, table SV-36 et SV-37, mandrin SV-7, serre-tiges SV-8, câble SV-12, eau SV-33.", 'sortie', 'ordre'],
    ['BATT', 'batterie', 'A>22', 'batterie 12 V', "Sans câble 600 V, elle nourrit la commande par le convertisseur CONV-1, derrière un fusible de 30 A. Le sélecteur SE-02 choisit la source.", '24', 'dc'],
    ['CTRL2', 'boite', 'A>7', 'coffret 24 V', "Le deuxième coffret du manuel. Au plan, le panneau secondaire porte l'automate CTRL2.", 'can', 'dc'],
    ['DIESEL', 'boite', null, 'arrêt du moteur diesel', "Les contacts de MCR1 et de R11 arrêtent aussi le diesel : un arrêt d'urgence coupe les deux sources d'énergie.", '24', 'sur'],
    ['CAPT', 'capteur', 'F>10>14', 'capteur de rotation', "Il compte les tours et les envoie à l'automate.", 'can', 'dc'],
    ['FEUX', 'lampe', 'A>18', 'lumières avant et arrière', 'Fusible FU16 de 8 A, interrupteur SE-03.', '24', 'dc'],
    ['STROBE', 'lampe', 'A>23', 'gyrophare', 'Il est branché directement sur le 12 V de la batterie.', '24', 'dc'],
  ] });

// ---------------------------------------------------------------- Cubex 5200 (MRI)
const CUBEX = { nom: 'Cubex 5200', feuilles: 'F24 à F28', disposition: 'schema', demarreur: 'contacteur', tore: false, bouton: true, corde: true, tension: '1000 V', yc: 0.8,
  taille: [62, 90], porteH: [48, 30], entree: -22.5, sortie: -7, presse: [13, 0.9, 5], poignee: [25.2, 70.5],
  goulottes: [[-28.3, 41.2, 28.3, 41.2], [7.6, 25.4, 28.3, 25.4], [7.6, 11.2, 28.3, 11.2], [7.6, -4, 28.3, -4], [7.6, -19, 28.3, -19], [7.6, -34.6, 28.3, -34.6], [-28.3, -38, -28.3, 41.2], [7.6, -34.6, 7.6, 41.2], [28.3, -34.6, 28.3, 41.2]],
  voies: [[-28.3, 41.2, 28.3, 41.2], [7.6, 25.4, 28.3, 25.4], [7.6, 11.2, 28.3, 11.2], [7.6, -4, 28.3, -4], [7.6, -19, 28.3, -19], [7.6, -34.6, 28.3, -34.6], [-28.3, -38, -28.3, 68.3], [7.6, -34.6, 7.6, 41.2], [28.3, -34.6, 28.3, 41.2], [-28.3, 68.3, 20, 68.3], [-28.3, 58.4, 24, 58.4]],
  rails: [[9.4, 26.6, 33.3], [9.4, 26.6, -26.8]], terre: [[17.5, -41.6, 17, 9]],
  force: [['v0', [-22.5, -45, 4.2, -1.1, 0, 0], [-22.6, -40.5, 2.3, -2, 0, 0], [-22.6, 37.3, 2.3, -2, 1.25, 0], [-7, 37.3, 2.3, 3.5, 1.25, 0], [-7, 33.4, 2.3, 3.5, 0, 0]],
    ['v600', [-7, 15.4, 2.3, 3.5, 0, 0], [-7, 12.6, 2.8, 4.67, 0, 0], [-7, 9, 3.4, 4.67, 0, 0]],
    ['run', [-7, -16.6, 3.4, 4.2, 0, 0], [-7, -20, 3.4, 4.2, 0, 0], [-7, -39, 4.5, 1.2, 0, 0], [-7, -45, 4.2, 1.1, 0, 0]]],
  terres: [[[-21, -45, 3], [-20.4, -42.7, 1], [10.2, -42.7, 1], [10.2, -41.6, 2.4]], [[-5.8, -45, 3], [-4.4, -43.4, 1.6], [14, -43.4, 1.6], [14, -41.6, 2.4]]],
  poses: { GC: { voie: 6, avant: [[-24, -45, 3.4], [-25.4, -42.4, 2.4], [-26.4, -40, 1.6]] }, L1: { voie: 7, avant: [[-11.67, 12.4, 2.4], [-11.67, 12.4, 0.7], [3, 12.4, 0.7]] }, L2: { voie: 7, avant: [[-7, 11.9, 2.4], [-7, 11.9, 0.7], [3, 11.9, 0.7]] }, L3: { voie: 7, avant: [[-2.33, 11.4, 2.4], [-2.33, 11.4, 0.7], [3, 11.4, 0.7]] },
    OLx: { voie: 7, avant: [[-0.9, -11, 6], [1.6, -11, 5], [3.6, -11, 2]] }, M1c: { voie: 7, avant: [[-0.2, 3.5, 5], [1.8, 3.5, 4], [3.6, 3.5, 2]] }, TERRE: { voie: 5, avant: [[22, -41.6, 2.6], [22, -37.4, 2.2]] }, TXS: { voie: 5, avant: [[10.2, -45, 3], [10.2, -37.6, 2.6]] }, CHANTIER: { voie: 5, avant: [[14, -45, 3], [14, -37.6, 2.6]] } },
  comp: [
    ['DISJ', 'disj', -7, 24.4, 'disjoncteur principal Eaton, 150 A', DISJ, 'disj'],
    ['M1', 'cont', -7, 0.8, 'contacteur Eaton XTCE185, 1000 V', "Une bobine de 120 V attire trois contacts d'un coup : le moteur part à pleine tension.", 'run', { w: 14, h: 18 }],
    ['OL', 'ol', -7, -12.4, 'relais de surcharge Eaton XT0B070', "Il chauffe avec le courant du moteur. Si le moteur force trop longtemps, son contact s'ouvre et le contacteur lâche.", 'fauteR', { w: 12.6, h: 9 }],
    ['DISJ2', 'mcb', 12.1, 33.3, 'disjoncteur à trois pôles, 10 A', 'Il est branché après le disjoncteur principal. Il protège le détecteur de phases et le transformateur.', 'v600', { n: 3 }],
    ['DPA01', 'det', 16.4, 33.3, 'détecteur de phases', "Il vérifie que les trois phases sont là, et dans le bon ordre. Sinon le moteur tournerait à l'envers.", 'v600'],
    ['RS', 'rel', 20, 33.3, 'relais de sécurité', "Sa bobine reçoit le 24 V par la corde du mât, puis par l'arrêt de la console. Son contact 11-14 double le bouton RESET : tant qu'il est collé, la boucle du contrôle de terre reste fermée. S'il lâche, la mine coupe.", 'sur', { w: 3.6 }],
    ['RM1', 'rel', 24.2, 33.3, 'relais de marche', "L'ordre de départ passe par son contact 11-14 avant d'atteindre la surcharge, puis la bobine de M1. La feuille ne dit pas ce qui nourrit sa bobine : on suppose que c'est l'automate.", 'run', { w: 3.2 }],
    ['ZENER', 'zener', 11.8, 18.3, 'diode Zener 5,6 V', ZENER, 'gc'],
    ['R120', 'res', 17, 18.3, 'résistance de 120 ohms', "Une à chaque bout du réseau CAN. Sans elle, le signal rebondit au bout du fil et brouille les messages.", 'dc'],
    ['TC', 'det', 21.2, 18.3, 'module de température', 'Il surveille la température. À 375 °F, son contact allume le voyant LT5.', 'dc'],
    ['ALIM-24', 'ps', 14.9, 3.6, 'alimentation 24 V, 10 A Allen-Bradley', 'Elle change le 120 V alternatif en 24 V continu. Tout le reste de la foreuse vit sur ce 24 V.', 'dc', { w: 11, h: 11, d: 7 }],
    ['CHAUFF', 'chauf', 23.9, 3.6, 'élément chauffant, 250 W', "En 24 V, par CB4-H. Il y en a quatre : dans le panneau, la console et les deux boîtes. Ils gardent l'électronique au sec.", 'dc', { w: 5.6, h: 9 }],
    ['CTRL', 'plc', 13.4, -11.5, 'automate maître', 'Il lit la console par le réseau CAN et parle aux boîtes de forage et de mise en place.', 'dc', { w: 8.4, h: 12 }], ['CTRL-2', 'plc', 22.4, -11.5, 'deuxième automate maître', 'Il partage le travail du premier, sur le même réseau.', 'dc', { w: 8.4, h: 12 }],
    ['BORNES', 'born', 18, -26.8, 'bornes de raccordement', BORNES, 'v120', { n: 24 }],
  ],
  porte: [
    ['AU', 'au', -24.4, 53.8, "arrêt d'urgence du panneau", "Il ouvre la boucle du contrôle de terre : la mine coupe le câble. Il porte une lumière rouge.", 'au'],
    ['RESET', 'pb', -14.6, 54, 'bouton du contrôle de terre', "Le schéma l'appelle « R-GC RESET ». On le tient quelques secondes : il ferme la boucle le temps que la mine donne la tension et que le relais de sécurité RS colle.", 'gcb', { t: 'sarcelle' }],
    ['START', 'pb', -6.8, 54, 'bouton de départ', "Il est dans la liste des pièces du panneau. La feuille ne montre pas ses fils : on suppose qu'il parle à l'automate.", 'dep', { t: 'vert' }], ['STOP', 'pb', 1, 54, "bouton d'arrêt normal", 'Il est dans la liste des pièces du panneau, comme le bouton de départ.', 'jamais', { t: 'rouge' }], ['LT20', 'sel', 8.8, 54, 'interrupteur des lumières de travail', 'Deux positions. Il allume les deux lumières de travail, en 24 V, par CB4-H.', 'dc'],
    ['LT1', 'led', -26, 73, 'voyant sous tension', "Ambre à la liste des pièces : le 120 V de la commande est là.", 'v120', { t: 'ledJaune', le: 5.4 }], ['LT13', 'led', -20.1, 73, 'voyant de la prise', 'La prise 120 V est sous tension.', 'v120', { t: 'ledVert', le: 5.4 }], ['LT16', 'led', -14.2, 73, 'voyant du 24 V', 'Le 24 V de la commande et de la sécurité est là.', 'dc', { t: 'ledVert', le: 5.4 }], ['LT14', 'led', -8.3, 73, 'voyant du chauffage', 'Les éléments chauffants et les lumières ont leur 24 V.', 'dc', { t: 'ledVert', le: 5.4 }],
    ['LT17', 'led', -2.4, 73, 'voyant de la boîte de forage', 'La boîte de forage a son 24 V.', 'dc', { t: 'ledVert', le: 5.4 }], ['LT18', 'led', 3.5, 73, 'voyant de la console', 'La console a son 24 V.', 'dc', { t: 'ledVert', le: 5.4 }], ['LT5', 'led', 9.4, 73, 'voyant de température', 'Rouge, allumé par le module réglé à 375 °F.', 'jamais', { t: 'ledRouge', le: 5.4 }], ['LT10', 'led', 15.3, 73, "voyant d'arrêt d'urgence", "Rouge. Il s'allume par le contact de repos du relais de sécurité : la corde ou l'arrêt de la console est ouvert.", 'chute', { t: 'ledRouge', le: 5.4 }],
    ['CB3', 'dpb', -26, 63.4, 'disjoncteur 10 A, commande et 24 V', `${MCB} Il nourrit la bobine de M1 et l'alimentation 24 V.`, 'v120', { le: 5.4 }], ['CB2', 'dpb', -20.1, 63.4, 'disjoncteur 15 A, prise', MCB, 'v120', { le: 5.4 }], ['CB4', 'dpb', -14.2, 63.4, 'disjoncteur 5 A, commande et sécurité', MCB, 'dc', { le: 5.4 }], ['CB4-H', 'dpb', -8.3, 63.4, 'disjoncteur 5 A, chauffage et lumières', `${MCB} La feuille l'appelle aussi CB4 ; son fil est le 24H.`, 'dc', { le: 5.4 }], ['CB6', 'dpb', -2.4, 63.4, 'disjoncteur 5 A, boîte de forage', MCB, 'dc', { le: 5.4 }], ['CB7', 'dpb', 3.5, 63.4, 'disjoncteur 5 A, console', MCB, 'dc', { le: 5.4 }],
    ['PRISE', 'prise', 19.4, 55.4, 'prise 120 V protégée', 'Elle coupe toute seule à la moindre fuite : elle protège la personne.', 'v120'],
  ],
  fils: [
    ['terre', 'gc', 'GC>AU>RESET>ZENER>TERRE'], ['terre', 'sur', 'RESET>RS.h', 'RS.h>ZENER'],
    ['600', 'v600', 'L1>DISJ2.h', 'L2>DISJ2.h', 'L3>DISJ2.h', 'DISJ2.b>DPA01.b', 'DISJ2.b>DPA01.b', 'DISJ2.b>DPA01.b', 'DISJ2.b>TXS', 'DISJ2.b>TXS'],
    ['120', 'v120', 'TXS>BORNES.b', 'BORNES.h>CB3', 'BORNES.h>CB2', 'CB2>PRISE', 'CB2>LT13', 'CB3>LT1', 'CB3>ALIM-24'],
    ['depart', 'autor', 'CB3>RM1.h'], ['depart', 'run', 'RM1.h>OLx', 'OLx>M1c'],
    ['24', 'dc', 'ALIM-24>CB4', 'ALIM-24>CB4-H', 'ALIM-24>CB6', 'ALIM-24>CB7', 'CB4>LT16', 'CB4-H>LT14', 'CB6>LT17', 'CB7>LT18', 'CB4>CTRL', 'CB4>CTRL-2', 'CB4>TC', 'CB4-H>CHAUFF', 'CB4-H>LT20', 'LT20>BORNES.h', 'CB4>BORNES.h', 'CB6>BORNES.h', 'CB7>BORNES.h', 'BORNES.b>CHANTIER'],
    ['24', 'sur', 'BORNES.h>RS.b'], ['24', 'chute', 'RS.b>LT10'], ['24', 'run', 'CTRL>RM1.b'], ['24', 'jamais', 'TC>LT5', 'START>CTRL', 'STOP>CTRL'], ['can', 'dc', 'CTRL>R120', 'CTRL>CTRL-2', 'CTRL>BORNES.h', 'BORNES.b>CHANTIER'],
  ],
  vues: [null, V(['AU', 'RESET', 'LT1', 'RS', 'ZENER', 'DISJ', 'TX', 'CORDE', 'CONSOLE'], ['terre', ...PHASES], ['AU', 'LT1', 'RS', 'ZENER', 'DISJ']), V(['DISJ', 'DISJ2', 'DPA01', 'TX', 'CB3', 'CB2', 'CB4', 'CB4-H', 'CB6', 'CB7', 'LT1', 'LT13', 'LT16', 'LT14', 'LT17', 'LT18', 'PRISE', 'ALIM-24', 'CHAUFF'], ['120', '24', ...PHASES], ['CB3', 'LT18', 'DISJ2', 'ALIM-24']),
    V(['CB3', 'RM1', 'OL', 'M1', 'START', 'CTRL', 'DISJ'], ['depart', 'phases'], ['RM1', 'M1', 'OL']), V(['CONSOLE', 'CTRL', 'CTRL-2', 'R120', 'FORAGE', 'SV-FOR', 'MISE', 'BORNES', 'CB6', 'CB7', 'EAU'], ['24', 'can', 'sortie'], ['CTRL', 'BORNES', 'CONSOLE', 'SV-FOR', 'MISE', 'FORAGE']),
    V(['OL', 'M1', 'LT1', 'M'], ['depart', 'phases'], ['M1', 'OL', 'M']), V(['AU', 'RS', 'CORDE', 'CONSOLE', 'LT10', 'DISJ'], ['terre', '24', 'phases'], ['LT10', 'RS', 'DISJ', 'CORDE'])],
  champ: [
    ['M', 'moteur', '4>F10>5', 'moteur 115 HP, 1000 V, 50 Hz', "C'est ce qu'écrit le manuel. À vérifier sur la plaque : une mine du Québec est à 60 Hz, souvent à 600 V.", 'force', 'run'],
    ['TX', 'trans', '3>19', 'transformateur 2 kVA, 1000 à 120 V', 'Il est posé hors du coffret. Il donne le 120 V de la commande.', '600', 'v600', { retour: ['120', 'v120'] }],
    ['CONSOLE', 'ecran', '7', 'console IP67', "Deux claviers, deux manettes, deux potentiomètres, un sélecteur déplacement ou forage, un écran couleur et un arrêt d'urgence. Cet arrêt est en série avec la corde du mât. Un seul câble à huit fils la relie.", 'can', 'dc'],
    ['CORDE', 'corde', 'F14>4>35', "corde d'arrêt d'urgence du mât", "On la tire n'importe où le long du mât. Le relais de sécurité lâche, la boucle s'ouvre et la mine coupe le câble.", '24', 'sur'],
    ['FORAGE', 'boite', '4>9', 'boîte de commande du forage', 'Automate Danfoss. Sorties : eau 25, centreur 26, charge et décharge 27, air 29, avance 30, avance rapide 31, rotation 32, poussée 33, retenue 34, coins 35.', 'can', 'dc'],
    ['SV-FOR', 'valve', '4>16', 'électrovannes de forage', "Chaque section a sa bobine. L'automate y envoie un courant variable : plus de courant, plus d'huile.", 'sortie', 'ordre'],
    ['MISE', 'boite', '4>10', 'boîte de commande de mise en place', 'Automate Danfoss. Sorties : table 11, bascule 13, piston cannelé 8, huile du marteau 10, pointeaux 15 et 17, coulisse 19, pivot 21, translation 20.', 'can', 'dc'],
    ['SV-MISE', 'valve', '4>20', 'électrovannes de mise en place', 'Elles placent le mât avant de forer.', 'sortie', 'jamais'],
    ['EAU', 'valve', '3>35>12', "électrovanne de l'eau", 'Sortie 25 de la boîte de forage.', 'sortie', 'ordre'],
    ['NIVEAU', 'capteur', '3>12', "capteur de niveau d'huile", "Il avertit quand l'huile manque.", '24', 'dc'],
    ['LUM', 'lampe', '3>15', 'lumières de travail à DEL', 'En 24 V, par CB4-H et leur interrupteur.', '24', 'dc'],
  ] };

// ---------------------------------------------------------------- DU311 : même panneau, repères décalés d'une version à l'autre. Places relevées sur P554 (roues) et P456 (chenilles).
const ETOILE = 'Au départ, il ferme le point étoile : un pont de cuivre relie ses trois bornes du haut. Chaque bobine du moteur reçoit alors environ 58 % de la tension, et le moteur part doucement.', TRIANGLE = "Après quelques secondes, il amène les trois phases au deuxième bout des bobines. Chacune reçoit alors la pleine tension : c'est le triangle.";
const FIL_MOTEUR = (x) => [[x, -21.7, 3.2, 1.67, 0, 0], [x, -33.6, 3.2, 1.4, 0, 0]];
const du311 = (v, reste) => { // v : repères de la version
  const { P, C } = v, c = (x) => ({ x, y: -17, z0: 0, q: { n: 2, e: 1.66, h: 6.4, z: 8.7 } });
  return { disposition: 'plan', demarreur: 'etoile', tore: false, bouton: false, deux: true, fil: 0.52, ...reste,
    taille: [62, 82], porteH: [45, 36], entree: 27.8, sortie: 6.2, sortieC: 21.4, rg: 1.9, presse: [-15, 0.9, 5], poignee: [25.4, 74.6],
    goulottes: [[-28.8, -27.6, -28.8, 23.2, 4], [-26.9, 21.8, -5.6, 21.8, 2.9], [-26.9, 5.8, -5.6, 5.8, 2.9], [-26.9, -7.9, 29.3, -7.9, 2.9], [-30.8, -26.1, -5.6, -26.1, 2.9]],
    voies: [[-28.8, -27.6, -28.8, 63.5], [-28.8, 21.8, -5.6, 21.8], [-28.8, 5.8, -5.6, 5.8], [-28.8, -7.9, 29.3, -7.9], [-28.8, -26.1, -5.6, -26.1], [-28.8, 46, 29, 46], [-28.8, 63.5, 9, 63.5], [-27, -36.4, -5, -36.4]],
    rails: [[-26.4, -6.4, 13.6], [-26.4, 29.8, -17], [-27.4, -5.6, -31.7]], terre: [[-1.6, -37.2, 6, 4], [28.2, -5, 3.4, 2]],
    force: [['v0', [27.8, -41, 3.6, 0.8, 0, 0.4], [30.1, -37, 3.6, 0, 0, 1.2], [30.1, 30.4, 3.6, 0, 0, 1.2], [21.7, 30.4, 3.6, 3.47, 0, 1.2], [21.7, 27.6, 2.3, 3.47, 0, 0]],
      ['v600', [21.7, 5.4, 2.3, 3.47, 0, 0], [21.7, -3.6, 3.2, 3.47, 0, 1.2], [14.95, -3.6, 3.2, 0, 0, 1.2], [14.95, 24.4, 3.2, 0, 0, 1.2], [9, 24.4, 3.2, 3.07, 0, 1.2], [9, 21, 2.3, 3.07, 0, 0]],
      ['v600', [9, 24.4, 3.2, 3.07, 0, 1.2], [-1.1, 24.4, 3.2, 3.07, 0, 1.2], [-1.1, 21, 2.3, 3.07, 0, 0]],
      ['v600', [-1.1, 6, 2.3, 3.07, 0, 0], [-1.1, -3.6, 4.2, 3.07, 0, 1.2], [9.5, -3.6, 4.2, 1.67, 0, 1.2], [9.5, -7.4, 6.4, 1.67, 0, 0], [9.5, -12.2, 3.2, 1.67, 0, 0]], ['v600', [3.6, -3.6, 4.2, 1.67, 0, 1.2], [3.6, -7.4, 6.4, 1.67, 0, 0], [3.6, -12.2, 3.2, 1.67, 0, 0]],
      ['v600', [9, 6, 2.3, 3.07, 0, 0], [9, -1.3, 7.6, 3.07, 0, 1.2], [27, -1.3, 7.6, 1.67, 0, 1.2], [27, -7.4, 6.4, 1.67, 0, 0], [27, -12.2, 3.2, 1.67, 0, 0]], ['v600', [21.1, -1.3, 7.6, 1.67, 0, 1.2], [21.1, -7.4, 6.4, 1.67, 0, 0], [21.1, -12.2, 3.2, 1.67, 0, 0]],
      ['run', [9.5, -29.2, 3.2, 1.8, 0, 0], [9.5, -33.6, 3.8, 1.5, 0, 0], [7.2, -41, 4.6, 0.55, 0, 0.3]], ['runC', [27, -29.2, 3.2, 1.8, 0, 0], [26, -33.6, 3.8, 1.5, 0, 0], [22.4, -41, 4.6, 0.55, 0, 0.3]],
      ['six', ...FIL_MOTEUR(3.6), [5.2, -41, 3.9, 0.55, 0, 0.3]], ['sixC', ...FIL_MOTEUR(21.1), [20.4, -41, 3.9, 0.55, 0, 0.3]],
      ['six', [-2.2, -21.7, 3.2, 1.67, 0, 0], [-2.2, -25.2, 5, 1.67, 1, 0], [3.6, -25.2, 5, 1.67, 1, 0], [3.6, -25.2, 3.5, 1.67, 1, 0]], ['sixC', [15.3, -21.7, 3.2, 1.67, 0, 0], [15.3, -25.2, 5, 1.67, 1, 0], [21.1, -25.2, 5, 1.67, 1, 0], [21.1, -25.2, 3.5, 1.67, 1, 0]]],
    terres: [[[26.2, -41, 2.6], [25.4, -39.2, 1], [1.8, -39.2, 1], [0.6, -37.2, 2.4]], [[4.6, -41, 2.6], [3.6, -38.4, 1.2], [-0.4, -37.2, 2.4]]],
    poses: { GC: { voie: 4, avant: [[26.8, -41, 2.4], [25.8, -39.9, 0.8], [-5.2, -39.9, 0.8], [-5.2, -27.2, 1]] }, TERRE: { voie: 4, avant: [[-3.6, -37.2, 2.6], [-4.7, -36.4, 1.4], [-4.7, -27.2, 1]] }, CHANTIER: { voie: 7, avant: [[-15, -41, 3], [-15, -37.6, 2.2]] },
      L1: { voie: 3, avant: [[14.95, -3.2, 1.5], [15.7, -3.8, 0.8], [15.7, -6.4, 0.8]] }, L3: { voie: 3, avant: [[15, -2.4, 3], [16.2, -2.8, 0.8], [16.2, -6.4, 0.8]] }, CB1Ax: { voie: 2, avant: [[-5.4, 11, 5], [-6, 11, 3], [-6, 7, 2]] }, CB7x: { voie: 3, avant: [[4.6, 10, 5], [3.95, 9.6, 1.2], [3.95, -6.6, 1.2]] },
      OL1x: { voie: 3, avant: [[12, -24, 6.4], [12.45, -24, 6.6], [12.45, -9, 6.6], [12.45, -7.9, 3.6]] }, OL7x: { voie: 3, avant: [[24.4, -24, 6.4], [24.1, -24, 6.6], [24.1, -9, 6.6], [24.1, -7.9, 3.6]] }, Yc: c(-2.2), Dc: c(3.6), Mc: c(9.5), YCc: c(15.3), DCc: c(21.1), MCc: c(27) },
    comp: [
      ['CB1', 'disj', 21.7, 16.6, `disjoncteur principal${v.cb1}`, DISJ, 'disj', { w: 10.4, h: 21.8 }],
      ['CT1-3', 'tc', 21.7, 1.4, 'trois transformateurs de courant, 200:5 A', "Un par phase. Ils donnent une petite image du courant, que CT4 traduit pour l'écran. Ils mesurent, ils ne déclenchent rien : ce schéma ne montre pas de relais de fuite à la terre.", 'run', { e: 3.47 }],
      ['CB1A', 'disj2', -1.1, 13.7, 'disjoncteur de la pompe, 100 A', "Son contact auxiliaire est dans la chaîne de démarrage : s'il saute, la commande le sait.", 'v600', { w: 9.2, h: 14.7 }], ['CB7', 'disj2', 9, 13.7, 'disjoncteur du compresseur, 100 A', 'Même rôle que CB1A, pour le moteur du compresseur.', 'v600', { w: 9.2, h: 14.7 }],
      [P.y, 'cont', -2.2, -17, 'contacteur étoile de la pompe', ETOILE, 'etoile', { w: 5, h: 10.2, pont: true }], [P.d, 'cont', 3.6, -17, 'contacteur triangle de la pompe', TRIANGLE, 'triangle', { w: 5, h: 10.2 }], [P.m, 'cont', 9.5, -17, 'contacteur principal de la pompe', 'Il amène les trois phases au premier bout des bobines, par la surcharge. Il se tient fermé lui-même tant que la chaîne est bonne.', 'run', { w: 5, h: 10.2 }],
      ['OL1', 'ol', 9.5, -25.9, 'relais de surcharge de la pompe, 36 A', "Il chauffe avec le courant du moteur. Si le moteur force trop longtemps, son contact s'ouvre et les contacteurs lâchent.", 'fauteR', { w: 5.4, h: 7.6 }],
      [C.y, 'cont', 15.3, -17, 'contacteur étoile du compresseur', ETOILE, 'etoileC', { w: 5, h: 10.2, pont: true }], [C.d, 'cont', 21.1, -17, 'contacteur triangle du compresseur', TRIANGLE, 'triangleC', { w: 5, h: 10.2 }], [C.m, 'cont', 27, -17, 'contacteur principal du compresseur', 'Il amène les trois phases au moteur du compresseur, par la surcharge.', 'runC', { w: 5, h: 10.2 }],
      ['OL7', 'ol', 27, -25.9, 'relais de surcharge du compresseur, 45 A', 'Même rôle que OL1, pour le compresseur.', 'jamais', { w: 5.4, h: 7.6 }],
      [v.ps, 'ps', -20.4, 31.4, 'alimentation 24 V, 40 A', 'Elle nourrit toute la commande 24 V et charge les batteries.', 'dc', { w: 11.5, h: 12.7 }],
      ['VT16', 'trd', -9.6, 31, 'transmetteur de tension', "Il mesure la tension entre les phases et l'envoie au module.", 'v600', { w: 9.4, h: 8.6 }],
      ['PSR19', 'det', -25.1, 13.6, "relais d'ordre des phases", "Si deux phases sont inversées, le moteur tournerait à l'envers et la pompe casserait. Il l'interdit.", 'v600'],
      [v.cr, 'rel', -22, 13.6, 'relais de présence du 120 V', v.sur ? "Il dit au module que la mine donne le courant et que le 120 V est là." : "Il dit que le 120 V de la commande est là.", 'v120', { w: 2.9 }], ['CR122', 'rel', -19, 13.6, 'relais marche pompe', "Le module le colle quand on pousse PB102. Son contact ouvre la voie à la chaîne de démarrage de la pompe.", 'run', { w: 2.9 }], ['CR123', 'rel', -16, 13.6, 'relais du surpresseur à distance, charge', "Le module le colle pour mettre en charge un surpresseur d'air branché à la foreuse.", 'jamais', { w: 2.9 }], ['CR124', 'rel', -13, 13.6, "relais du surpresseur à distance, air au collet", "Le module le colle pour envoyer au collet du trou l'air du surpresseur.", 'jamais', { w: 2.9 }], ['CR182', 'rel', -10, 13.6, 'relais marche compresseur', 'Même rôle que CR122, pour le compresseur. Il obéit à PB162.', 'runC', { w: 2.9 }],
      [v.d, 'zener', -23.4, -1, 'diode du contrôle de terre', ZENER, 'gc'], ...(v.cr75 ? [[v.cr75, 'rel', -18, -1, "relais d'alimentation principale", 'Il donne le 24 V au reste de la foreuse.', 'dc', { w: 3 }]] : []), ['CT4', 'trd', -9.9, -1, 'transmetteur de courant', 'Il traduit la mesure des trois transformateurs de courant pour le module.', 'run', { w: 9.4, h: 8 }],
      ['CB16', 'mcb', -24.6, -17, 'disjoncteur 2 A, mesures', 'Il protège VT16 et PSR19.', 'v600', { n: 2 }], [v.cbx, 'mcb', -20.9, -17, 'disjoncteur 10 A, transformateur', 'Il protège le transformateur du côté haute tension.', 'v600', { n: 2 }],
      [v.td1, 'min', -17.6, -17, 'minuterie de la pompe', 'Elle compte quelques secondes en étoile, puis passe en triangle.', 'run'], [v.td2, 'min', -15.2, -17, 'minuterie du compresseur', 'Même rôle, pour le compresseur.', 'runC'],
      [v.crs, 'rel', -11.2, -17, 'relais de sécurité', "Il surveille tous les arrêts d'urgence. Il vérifie aussi que les contacteurs sont bien retombés avant de permettre un nouveau départ : un contacteur collé se voit tout de suite.", 'sur', { w: 3.6 }],
      ['TS1', 'born', -16.5, -31.7, 'bornes de raccordement', BORNES, 'v120', { n: 32 }],
    ],
    porte: [
      [v.pb, 'au', 7.4, 62.2, "arrêt d'urgence du panneau", "Un seul bouton, deux contacts : l'un ouvre la boucle du contrôle de terre, donc la mine coupe le câble, et l'autre fait lâcher le relais de sécurité.", 'au'],
      ['PB102', 'pb', -26, 72.4, 'départ de la pompe', "Vert. L'ordre passe par le module VMM1, puis par le relais CR122.", 'dep', { t: 'vert', le: 5.8 }], ['LT129', 'led', -19.6, 72.4, 'voyant pompe en marche', 'Vert.', 'run', { t: 'ledVert', le: 5.8 }], ['PB104', 'pb', -13.2, 72.4, 'essai des voyants et réarmement', 'Il allume tous les voyants pour vérifier les ampoules, et il efface un défaut.', 'reset', { t: 'noir', le: 5.8 }], ['PB162', 'pb', -6.8, 72.4, 'départ du compresseur', 'Vert.', 'depC', { t: 'vert', le: 5.8 }], ['LT189', 'led', -0.4, 72.4, 'voyant compresseur en marche', 'Vert.', 'runC', { t: 'ledVert', le: 5.8 }],
      ['PB103', 'pb', -26, 61.4, 'arrêt de la pompe', 'Rouge. Arrêt normal.', 'jamais', { t: 'rouge', le: 5.8 }], ['LT130', 'led', -19.6, 61.4, 'voyant pompe arrêtée par une protection', "Rouge. Il s'allume quand la surcharge a déclenché.", 'fauteR', { t: 'ledRouge', le: 5.8 }], ['PB105', 'pb', -13.2, 61.4, 'lumières de la foreuse', 'Il allume et éteint les lumières.', 'jamais', { t: 'noir', le: 5.8 }], ['PB163', 'pb', -6.8, 61.4, 'arrêt du compresseur', 'Rouge. Arrêt normal.', 'jamais', { t: 'rouge', le: 5.8 }], ['LT190', 'led', -0.4, 61.4, 'voyant compresseur arrêté par une protection', 'Rouge.', 'jamais', { t: 'ledRouge', le: 5.8 }],
      ['VMM1', 'plc', -19.6, 52, 'module VMM, pompe et sécurité', "Un petit automate, derrière la porte. Il lit les boutons, les tensions et les courants, colle les relais et parle aux autres modules par le réseau CAN.", 'dc', { w: 16, h: 9, dedans: true }], ['VMM2', 'plc', -2.2, 52, 'deuxième module VMM, compresseur', 'Il fait le même travail pour le compresseur.', 'dc', { w: 16, h: 9, dedans: true }],
      [v.cba, 'mcb', 14.2, 63.2, 'disjoncteur 30 A, 120 V', 'Tout le 120 V passe par lui. Il se réarme sans ouvrir le coffret, par une fenêtre de la porte.', 'v120', { dedans: true }], [v.cbb, 'mcb', 16, 63.2, 'disjoncteur 15 A, prise', MCB, 'v120', { dedans: true }], [v.cbc, 'mcb', 17.8, 63.2, `disjoncteur ${v.sur ? '6' : '10'} A, commande 120 V`, MCB, 'v120', { dedans: true }], ...(v.cbp ? [[v.cbp, 'mcb', 19.6, 63.2, `disjoncteur 16 A, alimentation ${v.ps}`, MCB, 'v120', { dedans: true }]] : []),
      ['PRISE', 'prise', 24.6, 55.4, 'prise 120 V protégée', 'Elle coupe toute seule à la moindre fuite : elle protège la personne.', 'v120'],
    ],
    fils: [
      ['terre', 'gc', 'GC>TS1.h', `TS1.h>${v.pb}>${v.d}>TERRE`, ...(v.ls ? ['TS1.b>CHANTIER'] : [])],
      ['600', 'v600', 'L1>CB16.h', 'L3>CB16.h', 'CB16.b>VT16', 'CB16.b>PSR19', `L1>${v.cbx}.h`, `L3>${v.cbx}.h`, `${v.cbx}.b>TS1.h`, `${v.cbx}.b>TS1.h`, 'TS1.b>CHANTIER'], ['mesure', 'run', 'CT1-3>CT4', 'CT4>VMM1'], ['mesure', 'v600', 'VT16>VMM1', 'PSR19>VMM1'],
      ['120', 'v120', 'TS1.b>CHANTIER', `TS1.h>${v.cba}`, `${v.cba}>${v.cbb}`, `${v.cbb}>PRISE`, `${v.cba}>${v.cbc}`, `${v.cbc}>${v.cr}`, ...(v.cbp ? [`${v.cba}>${v.cbp}`, `${v.cbp}>${v.ps}`] : [`${v.cba}>${v.ps}`])],
      ['depart', 'sur', `${v.cbc}>${v.crs}.h`, `${v.crs}.h>CR122.b`, `${v.crs}.h>CR182.b`], ['depart', 'run', 'CR122.b>CB1Ax', 'CB1Ax>OL1x', `OL1x>${v.td1}.h`, `${v.td1}.h>Mc`], ['depart', 'etoile', `${v.td1}.h>Yc`], ['depart', 'triangle', `${v.td1}.h>Dc`], ['depart', 'runC', 'CR182.b>CB7x', 'CB7x>OL7x', `OL7x>${v.td2}.h`, `${v.td2}.h>MCc`], ['depart', 'etoileC', `${v.td2}.h>YCc`], ['depart', 'triangleC', `${v.td2}.h>DCc`],
      ['24', 'dc', `${v.ps}>VMM1`, `${v.ps}>VMM2`, 'VMM1>PB102', 'VMM1>PB103', 'VMM1>PB104', 'VMM2>PB162', 'VMM2>PB163', 'TS1.b>CHANTIER', ...(v.cr75 ? [`${v.ps}>${v.cr75}.h`, `${v.cr75}.b>TS1.h`] : [])], ['24', 'sur', `${v.pb}>${v.crs}.b`, `TS1.h>${v.crs}.b`], ['24', 'run', 'VMM1>CR122.h', 'VMM1>LT129'], ['24', 'runC', 'VMM2>CR182.h', 'VMM2>LT189'], ['24', 'fauteR', 'VMM1>LT130'],
      ['can', 'dc', 'VMM1>VMM2', 'VMM2>TS1.h', 'TS1.b>CHANTIER'],
    ],
    vues: [null, V([v.pb, v.d, 'TS1', 'CB1', ...(v.ls ? ['LS4'] : [])], ['terre', 'phases'], [v.pb, v.d, 'TS1']), V(['CB1', v.cbx, 'CB16', 'PSR19', 'VT16', v.cba, v.cbb, v.cbc, v.cbp, v.ps, v.cr, 'PRISE', v.ls ? 'XF43' : 'XF44', 'TS1'], ['120', ...PHASES], [v.cba, v.ps, 'PSR19', 'CB1']),
      V(['PB102', 'CR122', v.crs, 'CB1A', 'OL1', v.td1, P.y, P.d, P.m, C.y, C.d, C.m, 'CB7', 'OL7', v.td2, 'CR182'], ['depart', 'phases'], [v.crs, P.y, 'OL1', P.m, 'CB1A']), V(['VMM1', 'VMM2', v.ps, 'TS1', 'MODULES', 'SV-FOR', 'SV-MISE', 'SV-AV', 'SV-EAU', 'SV-AIR', 'SV-DEPL', 'GRAISSE', 'NIVEAU'], ['24', 'can', 'sortie'], ['VMM1', 'VMM2', 'MODULES', 'SV-FOR', 'SV-MISE']),
      V(['OL1', P.m, P.y, P.d, C.m, 'CR122', 'LT130', 'M-POMPE'], ['depart', 'phases'], [P.y, 'OL1', C.m, 'M-POMPE']), V([v.pb, v.crs, 'CORDE', 'CB1', v.d, 'TS1'], ['terre', '24', 'phases'], [v.pb, v.crs, 'CB1'])] };
};
const MODULES = ['MODULES', 'boite', null, 'panneau de commande principal', "Un deuxième coffret, avec ses propres modules VMM. Ce sont eux qui envoient le courant aux électrovannes. Le panneau de puissance leur parle par le réseau CAN.", 'can', 'dc'];
const STD = du311({ ls: true, sur: true, P: { y: 'M49', d: 'M50', m: 'M51' }, C: { y: 'M54', d: 'M55', m: 'M56' }, cb1: ', 150 A', ps: 'PS59', cr: 'CR47', d: 'D7', cbx: 'CB41', td1: 'TD48', td2: 'TD53', crs: 'CR69', pb: 'PB175', cba: 'CB44', cbb: 'CB45', cbc: 'CB47', cbp: 'CB59' }, { nom: 'DU311 sur roues', feuilles: 'P552 à P559, P584 à P637', yc: 0.95, tension: '600 V',
  champ: [
    ['M-POMPE', 'moteur', '11>9>4', 'moteur de la pompe, 60 HP, 54,6 A', 'Il entraîne les pompes hydrauliques. Six fils vont à sa boîte à bornes.', 'force', 'run'],
    ['M-COMP', 'moteur', '9>3', 'moteur du compresseur, 75 HP, 67,4 A', "Il a son disjoncteur, ses contacteurs et sa surcharge à lui : une panne de l'un n'arrête pas l'autre.", 'force', 'runC'],
    ['XF43', 'trans', null, 'transformateur 600 à 120 V', 'Il est fixé au châssis, hors du panneau.', '600', 'v600', { retour: ['120', 'v120'] }],
    ['LS4', 'capteur', '9>2', "contact du couvercle de l'enrouleur", 'Il est dans la boucle de contrôle de terre. Si on ouvre le couvercle, la mine coupe le câble.', 'terre', 'gc'],
    ['CORDE', 'corde', '8>19>2', "corde d'arrêt d'urgence du mât", 'Elle fait lâcher le relais de sécurité : les deux moteurs s\'arrêtent.', '24', 'sur'], MODULES,
    ['SV-FOR', 'valve', '11>32>2', 'distributeur de forage, 6 sections', "Chaque section a ses bobines. Le module y envoie un courant variable : plus de courant, plus d'huile.", 'sortie', 'ordre'],
    ['SV-MISE', 'valve', '11>31>1', 'distributeur de mise en place, 10 sections', 'Mêmes bobines, pour placer la foreuse et le mât.', 'sortie', 'jamais'],
    ['SV-AV', 'valve', '11>30>1', "distributeur d'avance", 'Une section, pour pousser et retenir.', 'sortie', 'ordre'],
    ['SV-EAU', 'valve', '11>11>9>1', "électrovanne de l'eau, 24 V", 'Ouverte ou fermée, sans dosage.', 'sortie', 'ordre'],
    ['GRAISSE', 'capteur', '11>5>1', 'capteur de niveau de graisse', 'Il avertit quand le réservoir est bas.', '24', 'dc'],
  ] });
const TVK = du311({ P: { y: 'M50', d: 'M51', m: 'M52' }, C: { y: 'M55', d: 'M56', m: 'M57' }, cb1: '', ps: 'PS61', cr: 'CR48', d: 'D6', cbx: 'CB42', td1: 'TD49', td2: 'TD54', crs: 'CR74', cr75: 'CR75', pb: 'PB5', cba: 'CB45', cbb: 'CB47', cbc: 'CB48' }, { nom: 'DU311 à chenilles', feuilles: 'P434, P456 à P507', yc: 1.0, tension: '575 V',
  champ: [
    ['M-POMPE', 'moteur', '4>9>4', 'moteur de la pompe, 60 HP', 'Il entraîne les pompes hydrauliques. Six fils vont à sa boîte à bornes.', 'force', 'run'],
    ['M-COMP', 'moteur', '4>31>5', 'moteur du compresseur, 75 HP', "Il a son disjoncteur, ses contacteurs et sa surcharge à lui : une panne de l'un n'arrête pas l'autre.", 'force', 'runC'],
    ['XF44', 'trans', '4>8', 'transformateur 3 kVA, 575 à 120 V', 'Il est posé hors du panneau.', '600', 'v600', { retour: ['120', 'v120'] }],
    ['CORDE', 'corde', '2>38', "corde d'arrêt d'urgence du mât", 'Elle fait lâcher le relais de sécurité : les deux moteurs s\'arrêtent.', '24', 'sur'], MODULES,
    ['SV-FOR', 'valve', '4>3', 'distributeur de forage, 6 sections', "Chaque section a ses bobines. Le module y envoie un courant variable : plus de courant, plus d'huile.", 'sortie', 'ordre'],
    ['SV-MISE', 'valve', '4>2', 'distributeur de mise en place, 8 sections', 'Mêmes bobines, pour placer le mât.', 'sortie', 'jamais'],
    ['SV-DEPL', 'valve', '4>11>1', 'distributeur de déplacement, 7 sections', 'Mêmes bobines, pour les chenilles.', 'sortie', 'jamais'],
    ['SV-AIR', 'valve', '4>17>3>1', "électrovanne de l'air", 'Ouverte ou fermée, sans dosage.', 'sortie', 'ordre'],
    ['BATT', 'batterie', '4>22>15', 'batterie de 24 V', "L'alimentation du panneau la garde chargée.", '24', 'dc'],
    ['GRAISSE', 'capteur', '4>30>12>1', 'capteur de niveau de graisse', 'Il avertit quand le réservoir est bas.', '24', 'dc'],
    ['NIVEAU', 'capteur', '4>30>38>1', "capteur de niveau et de température d'huile", "Il avertit quand l'huile manque ou chauffe.", '24', 'dc'],
  ] });

/** Pose la porte levée juste sur le coffret : tout ce qui est plus haut que lui descend d'autant. */
const poser = (s) => { const b = s.taille[1] / 2, e = s.porteH[0] - b - 0.5, y = (v) => (v > b ? v - e : v); return { ...s, porteH: [b + 0.5, s.porteH[1]], poignee: [s.poignee[0], y(s.poignee[1])], porte: s.porte.map(([r, t, X, Y, ...q]) => [r, t, X, y(Y), ...q]), voies: s.voies.map(([x0, y0, x1, y1]) => [x0, y(y0), x1, y(y1)]) }; };
export const SCHEMAS = { 'stm-1500': poser(STM), 'lp12-4845': poser(LP12), 'dr600-mu': poser(DR600), 'cubex-mri-5200': poser(CUBEX), du311: poser(TVK), 'du311-std': poser(STD) };
export const SANS_SCHEMA = ['dr1500-u', 'cubex-mri-6200', 'epiroc-diamec-u6'];
export const BOUCLE_TERRE = BOUCLE;
/** Tous les composants d'une foreuse : [{ rep, nom, role, ou }]. */
export const composants = (id) => { const s = SCHEMAS[id]; return s ? [...s.porte.map((c) => [c, 'porte']), ...s.comp.map((c) => [c, 'coffret'])].map(([c, ou]) => ({ rep: c[0], nom: c[4], role: c[5], ou })).concat(s.champ.map((c) => ({ rep: c[0], nom: c[3], role: c[4], ou: c[2] ? 'foreuse' : 'foreuse, place à trouver' }))) : []; };
/** Nom de pièce d'un composant, dans la 3D. */
export const piece = (rep, nom) => `${rep} : ${nom}`;
