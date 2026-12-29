// Schémas électriques des foreuses, relevés dans les manuels : composants, fils et appareils du chantier, en données. coffrets.js les dessine et les anime.
// comp : [repère, type, x, y (cm, centre du coffret), nom, rôle, condition d'allumage] ; porte : les mêmes, sur la porte levée au-dessus du coffret.
// fils : [circuit, condition, 'a>b>c', ...]. force : [condition, [[x, y], ...], écart] = trois phases. champ : [repère, type, pièces du modèle 3D
// (null : pas dessinée), nom, rôle, circuit, condition]. Conditions : voir etat() dans coffrets.js.
// disposition : 'plan' (plan du panneau au manuel) ou 'schema' (rangé pour la lecture : le manuel ne donne pas la place des composants).

const BOUCLE = "Boucle surveillée par la mine : si elle s'ouvre, le poste de mine coupe le câble.";
const ZENER = "Au bout de la boucle, elle laisse passer le petit courant de contrôle vers la terre sous une tension connue, 5,6 V. Le poste de mine reconnaît cette signature : un fil simplement coincé à la terre ne le trompe pas.";
const SSW = "Des thyristors ouvrent peu à peu le passage du courant : le moteur prend son élan sans à-coup. Il porte aussi la protection de surcharge du moteur.";
const TORE = "Les trois phases le traversent ensemble. Tant que tout le courant revient par les phases, il ne sent rien. Une fuite à la terre brise l'équilibre et il l'annonce au relais.";
const BENDER = "Il lit le tore. En cas de fuite, son contact arrête le démarreur et allume le voyant rouge. Il reste déclenché jusqu'au réarmement.";
const MCB = 'Il protège son fil. En défaut, il saute seul et le reste continue de marcher.';

// ---------------------------------------------------------------- panneau Pro Automation : LP12 et DR600-MU
const proAuto = (dr) => ({
  disposition: 'plan', demarreur: 'progressif', tore: true, bouton: true, tension: '600 V',
  entree: -10.2, sortie: -20,
  force: [['v0', [[-10.2, -41], [-10.2, 29], [-4, 29], [-4, 24]], 0.9], ['v600', [[-4, 8], [-4, 4.5], [-11.8, 4.5], [-11.8, 31.5], [-20, 31.5], [-20, 26]], 0.9], ['run', [[-20, 2], [-20, -41]], 2.4]],
  comp: [
    ['DISJ1', 'disj', -4, 16, 'disjoncteur principal, 250 A', "La poignée de la porte le commande. Il coupe les trois phases d'un coup, en court-circuit ou à la main.", 'disj'],
    ['SS1', 'ssw', -20, 14, `démarreur progressif WEG ${dr ? 'SSW-07' : 'SSW-07, 200 A'}`, `${SSW} Il met en marche le moteur de ${dr ? '125 HP au plan (142 A)' : '150 HP (144 A)'}.`, 'run'],
    ['CT1', 'tore', -20, -3.5, 'tore de détection des fuites', TORE, 'v600'],
    ['CT2', 'trd', -28.4, -3.5, 'transmetteur de courant, 4-20 mA', "Il mesure le courant du moteur et l'envoie à l'automate : 4 mA pour zéro, 20 mA pour le plein. L'écran affiche la charge du moteur.", 'run'],
    ['FP', 'fus', -28, -15, 'fusibles du transformateur, 25 A', "Ils protègent le petit transformateur du côté 600 V.", 'v600'],
    ['FVT', 'fus', -25, -15, `fusibles de la mesure de tension, ${dr ? '1/2' : '1/4'} A`, 'Ils protègent les deux fils de 600 V qui vont au transmetteur VT1.', 'v600'],
    ['CB1', 'mcb', -21, -15, 'disjoncteur 16 A, prise PD1', MCB, 'v120'], ['CB2', 'mcb', -18.2, -15, 'disjoncteur 6 A, relais de fuite', MCB, 'v120'], ['CB3', 'mcb', -15.4, -15, 'disjoncteur 10 A, commande 120 V', MCB, 'v120'], ['CB4', 'mcb', -12.6, -15, 'disjoncteur 10 A, alimentation PS2', MCB, 'v120'], ['CB5', 'mcb', -9.8, -15, 'disjoncteur 0,5 A, électronique de SS1', MCB, 'v120'],
    ['DB1', 'born', -4, -15, 'répartiteur 120 V', 'Une arrivée, plusieurs départs : le 120 V se partage ici.', 'v120'],
    ['RDFT1', 'bender', -26, -27, 'relais de fuite à la terre Bender RCM420', BENDER, 'v120'],
    ['ZENER', 'zener', -19.5, -27, 'diode Zener 5,6 V', ZENER, 'gc'],
    ['BORNES', 'born', -8, -27, 'borniers de raccordement', 'Chaque fil qui sort du coffret passe par une borne numérotée. Le numéro est le même sur le schéma : on suit un fil sans démonter.', 'v120'],
    ['SCAN1', 'radio', 8, 16, 'récepteur radio Scanreco G3', "Il reçoit les ordres de la télécommande et les passe à l'automate. Son arrêt d'urgence a sa propre boucle, à fils : il ne dépend pas de l'automate.", 'dc'],
    ['MCR1', 'rel', 16.5, 20, 'relais maître de sécurité', "Il tient tant que l'arrêt d'urgence du mât est relâché. S'il tombe, la radio, R11 et R2 tombent avec lui.", 'sur'], ['R11', 'rel', 20.5, 20, "relais de l'arrêt radio", "Il est dans la boucle d'arrêt d'urgence de la télécommande. Son contact alimente R2.", 'sur'], ['R2', 'rel', 24.5, 20, "relais d'autorisation du moteur", "Son contact est dans la chaîne de démarrage. Sans lui, le bouton vert ne fait rien.", 'sur'], ['RBO', 'rel', 28.5, 20, "relais d'arrêt par l'automate", "L'automate peut aussi ouvrir la boucle d'arrêt. Son contact est fermé au repos.", 'jamais'],
    ['R1', 'rel', 16.5, 9, 'relais de maintien du contrôle de terre', "On appuie une fois sur BP-01 : R1 colle, et son propre contact remplace le doigt. On dit qu'il s'automaintient.", 'gc'], ['R3', 'rel', 20.5, 9, 'relais de démarrage à distance', "Il fait la même chose que le bouton vert, mais sur l'ordre de l'automate.", 'dep'], ['R12', 'rel', 24.5, 9, 'relais du ventilateur 1', "L'automate le ferme quand l'huile chauffe.", 'ordre'], ['R13', 'rel', 28.5, 9, 'relais du ventilateur 2', "L'automate le ferme quand l'huile chauffe.", 'ordre'],
    ['FU24', 'fus', 7, -2, 'fusible 24 V, 20 A', "Entre l'alimentation PS1 et tout le 24 V de commande.", 'dc'], ['FU2', 'fus', 10, -2, 'fusible 20 A, ventilateur 1', 'Il protège le ventilateur et son fil.', 'dc2'], ['FU3', 'fus', 13, -2, 'fusible 20 A, ventilateur 2', 'Il protège le ventilateur et son fil.', 'dc2'], ['FU+U', 'fus', 16, -2, `fusible ${dr ? '6' : '2'} A, boucle d'arrêt`, "Il alimente l'arrêt d'urgence du mât.", 'dc'], ['FU7', 'fus', 19, -2, 'fusible 1 A, boucle radio', "Il alimente la boucle d'arrêt de la télécommande.", 'sur'], ['FU12', 'fus', 22, -2, 'fusible 2 A, écran', "Il protège l'écran de l'opérateur.", 'dc'], ['FU15', 'fus', 25, -2, 'fusible 6 A, chargeurs', 'Il protège les chargeurs de batteries de la télécommande.', 'dc'],
    ['CTRL1', 'plc', 21, -18, "automate de la foreuse", "Il reçoit la télécommande et les capteurs, puis ouvre les électrovannes une par une. Chaque sortie a son numéro au schéma.", 'dc'],
    ...(dr ? [] : [['TX2', 'trans', 6.5, -18, 'transformateur 5 kVA, 600 à 120/240 V', "Il donne le 120 V de la commande et des prises. Sa place exacte sur la foreuse est à vérifier.", 'v600']]),
  ],
  porte: [
    ['BP-90', 'au', -26, 55, "arrêt d'urgence du panneau", "Un seul bouton, deux contacts : il ouvre la boucle de contrôle de terre, donc la mine coupe le câble, et il ouvre aussi la chaîne de démarrage.", 'arret'],
    ['BP-01', 'pb', -19, 58, 'bouton du contrôle de terre', "Il ferme la boucle une première fois. R1 prend ensuite la relève.", 'gcb', 0x2b2f35], ['SE-01', 'pb', -19, 51, 'lumière de travail et prise PD2', "Sélecteur de la porte.", 'v120', 0x2b2f35],
    ['L22', 'led', -13, 58, 'voyant sous tension', "Vert : le 120 V est là et le relais Bender n'a pas vu de fuite.", 'pret', 'vert'], ['BL-70', 'led', -13, 51, 'voyant fuite à la terre', 'Rouge : le relais Bender a déclenché.', 'fauteR', 'rouge'], ['BL-04', 'led', -8, 58, 'voyant et réarmement du démarreur', 'Rouge : le démarreur SS1 est en défaut. Le même bouton le réarme.', 'fauteR', 'rouge'],
    ['BP-02', 'pb', -3, 58, 'bouton de départ', "Vert. Il ferme la chaîne de démarrage un instant.", 'dep', 0x2c9a4b], ['BP-03', 'pb', -3, 51, "bouton d'arrêt normal", 'Rouge. Il arrête le moteur, mais tout reste sous tension.', 'jamais', 0xb51f1f],
    ...(dr ? [['SE-02', 'pb', -8, 51, 'sélecteur batterie ou 600 V', 'Position 1 : la commande 24 V vient de la batterie, par le convertisseur. Position 2 : elle vient du 600 V.', 'dc', 0x2b2f35]] : [['POT-01', 'pb', -8, 51, 'potentiomètre du mélangeur à boue', 'Il règle la vitesse du mélangeur, commandé par la sortie SV-34.', 'dc', 0x2b2f35]]),
    ['VT1', 'trd', 5, 55, 'transmetteur de tension AVT-600E', "Il dit à l'automate que le 600 V est présent.", 'v600'],
    ['PS1', 'ps', 14, 55, 'alimentation 24 V, 20 A', "Elle change le 120 V alternatif en 24 V continu. Elle prend son courant après l'arrêt d'urgence.", 'dc'], ['PS2', 'ps', 24, 55, 'alimentation 24 V, 31,5 A', 'Réservée aux deux ventilateurs du refroidisseur.', 'dc2'],
  ],
  fils: [
    ['terre', 'gc', 'ENTREE>BP-90>BP-01>ZENER', 'BP-01>R1'],
    ['600', 'v600', dr ? 'DISJ1>FP>BORNES' : 'DISJ1>FP>TX2', 'DISJ1>FVT>VT1'],
    ['120', 'v120', dr ? 'BORNES>DB1>CB1' : 'TX2>DB1>CB1', 'DB1>CB2>RDFT1', 'DB1>CB3>L22', 'DB1>CB4>PS2', 'DB1>CB5>SS1', 'CB3>PS1'],
    ['mesure', 'v600', 'CT1>RDFT1', 'CT2>CTRL1', 'VT1>CTRL1'],
    ['depart', 'chaine', 'CB3>BP-90>R2>BP-02>SS1', 'R3>BP-02', 'RDFT1>BP-03>SS1', 'BL-04>SS1', 'RDFT1>BL-70'],
    ['24', 'dc', 'PS1>FU24>FU+U>MCR1', 'FU24>CTRL1', 'FU24>FU12', 'FU24>FU15', 'MCR1>FU7>SCAN1>RBO>R11>R2'],
    ['24', 'dc2', 'PS2>FU2>R12', 'PS2>FU3>R13'],
    ['sortie', 'ordre', 'CTRL1>R12', 'CTRL1>R13', 'CTRL1>BORNES'],
    ['can', 'dc', 'SCAN1>CTRL1'],
  ],
});

const LP12 = { ...proAuto(false), nom: 'BTI 4845 (LP12)', feuilles: 'P238 à P254', plan: 'plan PA-UNI', yc: 0.95,
  champ: [
    ['M', 'moteur', '6', 'moteur 150 HP, 144 A', 'Il entraîne toutes les pompes de la foreuse.', 'force', 'run'],
    ['M01-02', 'ventil', '8', 'ventilateurs du refroidisseur, 24 V', "Chacun a son fusible et son relais, R12 ou R13.", 'sortie', 'ordre'],
    ['SV', 'valve', '11', 'électrovannes des distributeurs', "Rotation SV-18 et SV-19, poussée SV-14 et SV-15, couple SV-59, inclinaison SV-38 et SV-39, coulissement SV-46 et SV-47. Une bobine tire un petit tiroir, et l'huile fait le reste.", 'sortie', 'ordre'],
    ['SV-35', 'valve', '7', "électrovanne de décharge de l'eau", "Elle relâche l'eau de la pompe triplex.", 'sortie', 'jamais'],
    ['HMI', 'ecran', '1>3>1>6', "écran de l'opérateur ifm CR1201", "Il parle à l'automate par le réseau CAN. La pédale FS-01 y est branchée. Sa place sur la foreuse est à vérifier.", 'can', 'dc'],
    ['AU-MAT', 'au', '3', "arrêt d'urgence du mât", "Il ouvre la boucle 24 V : MCR1, R11 et R2 tombent, et le moteur s'arrête. Sa place précise sur le mât est à vérifier.", '24', 'arret'],
    ['PD1', 'prise', null, 'prise 120 V protégée', "Sur le côté gauche du panneau.", '120', 'v120'],
    ['SV-24', 'valve', null, 'électrovannes des vérins de calage', 'SV-24 et SV-26, à l\'arrière.', 'sortie', 'jamais'],
  ] };
const DR600 = { ...proAuto(true), nom: 'DR600-MU', feuilles: 'P255 à P271 du manuel de la LP12', plan: 'plan PA6371A « DRILL DR600MU »', yc: 1.2, statut: 'p',
  champ: [
    ['M', 'moteur', 'A>3', 'moteur électrique', "Le plan écrit 125 HP et 142 A ; le manuel de la DR600-MU écrit 100 HP. La plaque du moteur tranche.", 'force', 'run'],
    ['TX2', 'boite', 'A>39', 'transformateur 600 à 120 V', 'Au manuel de la DR600-MU, il est posé à part des deux coffrets.', '600', 'v600'],
    ['CTRL2', 'boite', 'A>7', 'coffret 24 V', "Le deuxième coffret du manuel. Au plan, le panneau secondaire porte l'automate CTRL2.", 'can', 'dc'],
    ['BATT', 'batterie', 'A>22', 'batterie 12 V et convertisseur 12 à 24 V', "Sans câble 600 V, la batterie nourrit la commande par un convertisseur de 360 W, fusible 30 A. Le sélecteur SE-02 choisit la source.", '24', 'dc'],
    ['CAPT', 'capteur', 'F>10>14', 'capteur de rotation', "Il compte les tours et les envoie à l'automate.", 'can', 'dc'],
    ['FEUX', 'lampe', 'A>18', 'lumières avant et arrière', 'Fusible FU16 de 8 A, interrupteur SE-03.', '24', 'dc'],
    ['STROBE', 'lampe', 'A>23', 'gyrophare', 'Il est branché directement sur le 12 V de la batterie.', '24', 'dc'],
    ['HMI', 'ecran', 'I>1', 'télécommande et écran', "La télécommande parle au récepteur SCAN1. L'écran ifm CR1201 passe par le réseau CAN.", 'can', 'dc'],
    ['DIESEL', 'boite', null, 'arrêt du moteur diesel', "Les contacts de MCR1 et de R11 arrêtent aussi le diesel : un arrêt d'urgence coupe les deux sources d'énergie.", '24', 'sur'],
    ['SV', 'valve', null, 'électrovannes des distributeurs', "Avance SV-1, 2, 5 et 6, traction SV-20 à SV-23, vérins de calage SV-25 à SV-31, table SV-36 et SV-37, mandrin SV-7, serre-tiges SV-8, câble SV-12, eau SV-33.", 'sortie', 'ordre'],
  ] };

// ---------------------------------------------------------------- STM-1500
const STM = { nom: 'STM-1500', feuilles: 'P095, P024, P025, P078 à P085', disposition: 'schema', demarreur: 'progressif', tore: true, bouton: true, tension: '600 V', yc: 0.05,
  entree: -28, sortie: -17,
  force: [['v0', [[-28, -41], [-28, 38], [-17, 38], [-17, 34]], 1], ['v600', [[-17, 18], [-17, 10]], 2.4], ['run', [[-17, -14], [-17, -41]], 2.4]],
  comp: [
    ['DISJ', 'disj', -17, 26, 'disjoncteur principal, 225 A', "Il coupe les trois phases d'un coup, en court-circuit ou à la main.", 'disj'],
    ['TORE', 'tore', -17, 13.5, 'tore de détection, 200:5 A', TORE, 'v600'],
    ['SSW-07', 'ssw', -17, -2, 'démarreur progressif WEG SSW-07', `${SSW} Il met en marche le moteur de 125 HP.`, 'run'],
    ['F1', 'fus', -4, 31, 'fusible 8 A, phase A', 'Il protège le transformateur du côté 600 V.', 'v600'], ['F2', 'fus', -1, 31, 'fusible 8 A, phase C', 'Il protège le transformateur du côté 600 V.', 'v600'],
    ['TX', 'trans', 6, 31, 'transformateur, 3 kVA', "Il prend deux phases et donne le 120 V de la commande et des prises.", 'v600'],
    ['D1', 'mcb', 15, 31, 'disjoncteur 15 A, première prise', MCB, 'v120'], ['D2', 'mcb', 18, 31, 'disjoncteur 15 A, deuxième prise', MCB, 'v120'], ['D3', 'mcb', 21, 31, 'disjoncteur 5 A, commande', MCB, 'v120'], ['D4', 'mcb', 24, 31, 'disjoncteur 0,5 A, électronique du démarreur', MCB, 'v120'], ['F3', 'fus', 27.5, 31, 'fusible 6 A, relais Bender', 'Il protège le relais de fuite.', 'v120'],
    ['BENDER', 'bender', 1, 16, 'relais de fuite à la terre Bender', BENDER, 'v120'],
    ['ALIM-12', 'ps', 11, 16, 'alimentation 12 V continu', "Elle nourrit la valve de décharge, le capteur de niveau et les relais R2, R4 et R5.", 'dc'],
    ['PRISES', 'prise', 22, 16, 'deux prises 120 V protégées', "Elles coupent toutes seules à la moindre fuite : elles protègent la personne, pas le moteur.", 'v120'],
    ['R1', 'rel', -3, 1, 'relais de maintien du contrôle de terre', "On appuie une fois sur GC START : R1 colle, et son propre contact remplace le doigt. On dit qu'il s'automaintient.", 'gc'],
    ['R2', 'rel', 3, 1, 'relais du panneau de sécurité, 12 V', "Il vient de la console : corde d'arrêt et contact du carter. Son contact est dans la chaîne de démarrage.", 'sur'],
    ['R3', 'rel', 9, 1, 'relais de marche', "Le démarreur le colle quand le moteur tourne. Son contact commande la valve de décharge.", 'run'],
    ['R4', 'rel', 15, 1, "relais du niveau d'huile", "Tant que l'huile est au bon niveau, il laisse passer la chaîne de démarrage.", 'dc'],
    ['R5', 'rel', 21, 1, "relais du voyant d'huile basse", "Il allume le voyant quand l'huile manque.", 'jamais'],
    ['ZENER', 'zener', -3, -14, 'diode Zener 5,6 V', ZENER, 'gc'],
    ['BORNES', 'born', 14, -14, 'borniers de raccordement', "Chaque fil qui sort du coffret passe par une borne numérotée. Le numéro est le même sur le schéma, par exemple 20C et 21 pour l'arrêt d'urgence.", 'v120'],
  ],
  porte: [
    ['AU', 'au', -25, 55, "arrêt d'urgence", "Un seul bouton, deux contacts : il ouvre la boucle de contrôle de terre, donc la mine coupe le câble, et il ouvre aussi la chaîne de démarrage.", 'arret'],
    ['GC-START', 'pb', -16, 55, 'bouton du contrôle de terre', "Il ferme la boucle une première fois. R1 prend ensuite la relève.", 'gcb', 0x2b2f35],
    ['START', 'pb', -9, 58, 'bouton de départ', 'Vert. Il ferme la chaîne de démarrage un instant.', 'dep', 0x2c9a4b], ['STOP', 'pb', -9, 51, "bouton d'arrêt normal", 'Rouge. Il arrête le moteur, mais tout reste sous tension.', 'jamais', 0xb51f1f], ['RESET', 'pb', -3, 55, 'bouton de réarmement', "Il efface un défaut du démarreur, une fois la cause trouvée.", 'reset', 0x2b5fa8],
    ['POWER-ON', 'led', 4, 58, 'voyant sous tension', 'Vert : le 120 V de commande est là.', 'v120', 'vert'], ['READY', 'led', 9.5, 58, 'voyant prêt', "Vert : le relais Bender n'a pas vu de fuite.", 'pret', 'vert'], ['FAULT', 'led', 15, 58, 'voyant défaut du démarreur', 'Rouge, allumé par un contact du démarreur.', 'jamais', 'rouge'],
    ['LOW-OIL', 'led', 20.5, 58, "voyant d'huile basse", 'Rouge, allumé par R5.', 'jamais', 'rouge'], ['GND-FAULT', 'led', 26, 58, 'voyant fuite à la terre', 'Rouge, avec son bouton de réarmement.', 'fauteR', 'rouge'],
  ],
  fils: [
    ['terre', 'gc', 'ENTREE>AU>GC-START>ZENER', 'GC-START>R1'],
    ['600', 'v600', 'DISJ>F1>TX', 'DISJ>F2>TX'],
    ['120', 'v120', 'TX>D1>PRISES', 'TX>D2>PRISES', 'TX>D3>POWER-ON', 'TX>D4>SSW-07', 'TX>F3>BENDER', 'D3>ALIM-12'],
    ['mesure', 'v600', 'TORE>BENDER'],
    ['depart', 'chaine', 'D3>R2>R4>BORNES>AU>START>SSW-07', 'BENDER>STOP>SSW-07', 'RESET>SSW-07', 'BENDER>READY', 'SSW-07>R3'],
    ['depart', 'fauteR', 'BENDER>GND-FAULT'],
    ['24', 'dc', 'ALIM-12>BORNES>R2', 'ALIM-12>R4', 'ALIM-12>R5', 'ALIM-12>R3'],
  ],
  champ: [
    ['M', 'moteur', '2>29>17', 'moteur 125 HP', 'Il entraîne les trois pompes du groupe.', 'force', 'run'],
    ['CORDE', 'au', '1>19>14>1', "corde d'arrêt d'urgence Telemecanique XY2-CH", "On tire la corde n'importe où le long de la foreuse et tout s'arrête. Il faut ensuite la réarmer au bouton bleu.", '24', 'arret'],
    ['BJ-08', 'boite', null, 'boîte de jonction BJ-08', "Sur la glissière. Elle réunit la corde, le contact du carter et la vitesse 1, puis un seul câble va à la console.", '24', 'sur'],
    ['AU-CONS', 'au', '3>16>1>12', "arrêt d'urgence de la console", "Il est dans le circuit de sécurité 12 V, avec la corde et le carter.", '24', 'arret'],
    ['REL-CONS', 'boite', '3>17>26', 'boîte de jonction de la console', "Les fils de la foreuse et du groupe s'y rejoignent.", '24', 'sur'],
    ['DECHARGE', 'valve', '3>17>24', 'valve électrique 12 V', "Le schéma l'appelle « release valve » : elle est sous tension au repos et R3 la coupe en marche. La relier à cette valve de la console est une déduction, à vérifier.", '24', 'repos'],
    ['NIVEAU', 'capteur', null, "contact de niveau d'huile", "Dans le réservoir du groupe. Si l'huile manque, R4 tombe et le moteur s'arrête.", '24', 'dc'],
  ] };

// ---------------------------------------------------------------- Cubex 5200 (MRI)
const CUBEX = { nom: 'Cubex 5200', feuilles: 'F24 à F28', disposition: 'schema', demarreur: 'contacteur', tore: false, bouton: true, tension: '1000 V', yc: 0.8,
  entree: -28, sortie: -17,
  force: [['v0', [[-28, -41], [-28, 38], [-17, 38], [-17, 34]], 1], ['v600', [[-17, 18], [-17, 10]], 2.4], ['run', [[-17, -2], [-17, -41]], 1.4]],
  comp: [
    ['DISJ', 'disj', -17, 26, 'disjoncteur principal Eaton, 150 A', "Il coupe les trois phases d'un coup, en court-circuit ou à la main.", 'disj'],
    ['M1', 'cont', -17, 6, 'contacteur Eaton XTCE185, 1000 V', "Une bobine de 120 V attire trois contacts d'un coup : le moteur part à pleine tension.", 'run'],
    ['OL', 'ol', -17, -6, 'relais de surcharge', "Il chauffe avec le courant du moteur. Si le moteur force trop longtemps, son contact s'ouvre et le contacteur lâche.", 'fauteR'],
    ['DISJ2', 'mcb', -4, 31, 'disjoncteur ABB, 10 A', 'Il protège le détecteur de phases et le transformateur.', 'v600'],
    ['DPA01', 'det', 1, 31, 'détecteur de phases', "Il vérifie que les trois phases sont là, et dans le bon ordre. Sinon le moteur tournerait à l'envers.", 'v600'],
    ['CB2', 'mcb', 9, 31, 'disjoncteur 15 A, prise', MCB, 'v120'], ['CB3', 'mcb', 12, 31, 'disjoncteur 10 A, commande du contacteur', MCB, 'v120'], ['CB4', 'mcb', 15, 31, 'disjoncteur 5 A, commande 24 V', MCB, 'dc'], ['CB6', 'mcb', 18, 31, 'disjoncteur, alimentation 24 V', MCB, 'v120'], ['CB7', 'mcb', 21, 31, 'disjoncteur, lumières de travail', MCB, 'dc'],
    ['PRISE', 'prise', 27, 31, 'prise 120 V protégée', "Elle coupe toute seule à la moindre fuite : elle protège la personne.", 'v120'],
    ['R-GC', 'rel', -4, 15, 'relais du contrôle de terre', "On appuie sur RESET : il colle, et son contact 11-14 remplace le doigt. On dit qu'il s'automaintient.", 'gc'],
    ['ZENER', 'zener', 2, 15, 'diode Zener 5,6 V', ZENER, 'gc'],
    ['ALIM-24', 'ps', 11, 15, 'alimentation 24 V, 10 A Allen-Bradley', "Elle change le 120 V alternatif en 24 V continu pour les automates et les électrovannes.", 'dc'],
    ['RS', 'rel', 20, 15, 'relais de sécurité', "Il surveille l'arrêt de la console et la corde du mât. S'il tombe, les électrovannes n'ont plus de courant.", 'sur'],
    ['RM1', 'rel', 25, 15, 'relais de marche', "L'ordre de départ passe par lui avant d'atteindre la bobine de M1.", 'run'],
    ['CTRL', 'plc', 6, -4, 'automate maître', "Il lit la console par le réseau CAN et parle aux boîtes de forage et de mise en place.", 'dc'],
    ['CHAUFF', 'boite', 22, -4, 'éléments chauffants', "Dans le panneau, la console et les deux boîtes. Ils gardent l'électronique au sec.", 'v120'],
    ['R120', 'zener', 14, -4, 'résistance de 120 ohms', "Une à chaque bout du réseau CAN. Sans elle, le signal rebondit au bout du fil et brouille les messages.", 'dc'],
    ['BORNES', 'born', 8, -20, 'borniers de raccordement', 'Chaque fil qui sort du coffret passe par une borne numérotée, la même que sur le schéma.', 'v120'],
  ],
  porte: [
    ['AU', 'au', -25, 55, "arrêt d'urgence du panneau", "Il ouvre la boucle de contrôle de terre : la mine coupe le câble.", 'arret'],
    ['RESET', 'pb', -15, 55, 'bouton de réarmement du contrôle de terre', "Il ferme la boucle une première fois. Le relais R-GC prend ensuite la relève.", 'gcb', 0x2b5fa8],
    ['LT1', 'led', -5, 58, 'voyant sous tension', 'Vert : le 120 V est là.', 'v120', 'vert'], ['LT5', 'led', 2, 58, 'voyant de température', "Allumé par le contact de température réglé à 375 °F.", 'jamais', 'rouge'], ['LT10', 'led', 9, 58, "voyant d'arrêt d'urgence", 'Il dit que le relais de sécurité est tombé.', 'jamais', 'rouge'],
    ['LT20', 'pb', 18, 55, 'interrupteur des lumières de travail', 'Il allume les lumières sur 24 V.', 'dc', 0x2b2f35],
  ],
  fils: [
    ['terre', 'gc', 'ENTREE>AU>RESET>ZENER', 'RESET>R-GC'],
    ['600', 'v600', 'DISJ>DISJ2>DPA01'],
    ['120', 'v120', 'BORNES>CB2>PRISE', 'BORNES>CB3>LT1', 'BORNES>CB6>ALIM-24', 'BORNES>CHAUFF'],
    ['depart', 'chaine', 'CB3>RM1>OL>M1'],
    ['24', 'dc', 'ALIM-24>CB4>CTRL', 'CB4>RS', 'ALIM-24>CB7>LT20'],
    ['can', 'dc', 'CTRL>R120>BORNES'],
  ],
  champ: [
    ['M', 'moteur', '4>F10>5', 'moteur 115 HP, 1000 V, 50 Hz', "C'est ce qu'écrit le manuel. À vérifier sur la plaque : une mine du Québec est à 60 Hz, souvent à 600 V.", 'force', 'run'],
    ['TX', 'boite', '3>19', 'transformateur 2 kVA, 1000 à 120 V', "Il est posé hors du coffret. Il donne le 120 V de la commande.", '600', 'v600'],
    ['FORAGE', 'boite', '4>9', 'boîte de commande du forage', "Automate Danfoss. Sorties : eau 25, centreur 26, charge et décharge 27, air 29, avance 30, avance rapide 31, rotation 32, poussée 33, retenue 34, coins 35.", 'can', 'dc'],
    ['SV-FOR', 'valve', '4>16', 'électrovannes de forage', "Chaque section a sa bobine. L'automate y envoie un courant variable : plus de courant, plus d'huile.", 'sortie', 'ordre'],
    ['MISE', 'boite', '4>10', 'boîte de commande de mise en place', "Automate Danfoss. Sorties : table 11, bascule 13, piston cannelé 8, huile du marteau 10, pointeaux 15 et 17, coulisse 19, pivot 21, translation 20.", 'can', 'dc'],
    ['SV-MISE', 'valve', '4>20', 'électrovannes de mise en place', "Elles placent le mât avant de forer.", 'sortie', 'jamais'],
    ['CONSOLE', 'ecran', '7', 'console IP67', "Deux claviers, deux manettes, deux potentiomètres, un sélecteur déplacement ou forage, un écran couleur et un arrêt d'urgence. Un seul câble à huit fils la relie.", 'can', 'dc'],
    ['CORDE', 'au', 'F14>4>35', "corde d'arrêt d'urgence du mât", "On la tire n'importe où le long du mât. Le relais de sécurité tombe.", '24', 'arret'],
    ['NIVEAU', 'capteur', '3>12', "capteur de niveau d'huile", "Il avertit quand l'huile manque.", '24', 'dc'],
    ['LUM', 'lampe', '3>15', 'lumières de travail à DEL', 'En 24 V, par CB7 et son interrupteur.', '24', 'dc'],
    ['EAU', 'valve', '3>35>12', "électrovanne de l'eau", 'Sortie 25 de la boîte de forage.', 'sortie', 'ordre'],
  ] };

// ---------------------------------------------------------------- DU311 : même panneau, repères décalés d'une version à l'autre
const du311 = (v) => { // v : repères de la version
  const { P, C } = v, CO = 'cont';
  return { disposition: 'plan', demarreur: 'etoile', tore: false, bouton: false, deux: true, tension: v.tension, entree: 29.2, sortie: 8.9, sortieC: 25.5,
    force: [['v0', [[29.2, -41], [29.2, 29], [20, 29], [20, 26]], 0.7],
      ['v600', [[20, 4], [20, 1.5], [13.6, 1.5], [13.6, 24.5], [-1, 24.5], [-1, 19]], 0.8], ['v600', [[13.6, 24.5], [8, 24.5], [8, 19]], 0.8],
      ['v600', [[-1, 5], [-1, -6], [8.9, -6], [8.9, -11]], 0.8], ['v600', [[8, 5], [8, -3.5], [25.5, -3.5], [25.5, -11]], 0.8],
      ['run', [[8.9, -30], [8.9, -41]], 1.4], ['runC', [[25.5, -30], [25.5, -41]], 1.4],
      ['etoile', [[-2.1, -23], [-2.1, -34], [8.9, -34]], 1], ['triangle', [[3.4, -23], [3.4, -32], [8.9, -32]], 1], ['etoileC', [[14.4, -23], [14.4, -34], [25.5, -34]], 1], ['triangleC', [[20, -23], [20, -32], [25.5, -32]], 1]],
    comp: [
      ['CB1', 'disj', 20, 15, `disjoncteur principal${v.cb1}`, "La grande poignée de la porte le commande. Il coupe les trois phases d'un coup.", 'disj'],
      ['CT1-3', 'tc', 20, -0.5, 'trois transformateurs de courant, 200:5 A', "Un par phase. Ils donnent une petite image du courant, que CT4 traduit pour l'écran. Ils mesurent, ils ne déclenchent rien : ce schéma ne montre pas de relais de fuite à la terre.", 'run'],
      ['CB1A', 'disj2', -1, 12, 'disjoncteur de la pompe, 100 A', "Son contact auxiliaire est dans la chaîne de démarrage : s'il saute, la commande le sait.", 'v600'], ['CB7', 'disj2', 8, 12, 'disjoncteur du compresseur, 100 A', "Même rôle que CB1A, pour le moteur du compresseur.", 'v600'],
      [P.y, CO, -2.1, -17, 'contacteur étoile de la pompe', "Au départ, il relie les bobines en étoile : chacune reçoit moins de tension et le moteur part doucement.", 'etoile'], [P.d, CO, 3.4, -17, 'contacteur triangle de la pompe', "Après quelques secondes, il relie les bobines en triangle : pleine tension, pleine force.", 'triangle'], [P.m, CO, 8.9, -17, 'contacteur principal de la pompe', "Il amène les trois phases au moteur. Il se tient fermé lui-même tant que la chaîne est bonne.", 'run'],
      ['OL1', 'ol', 8.9, -26.5, `relais de surcharge de la pompe${v.ol1}`, "Il chauffe avec le courant du moteur. Si le moteur force trop longtemps, son contact s'ouvre et les contacteurs lâchent.", 'fauteR'],
      [C.y, CO, 14.4, -17, 'contacteur étoile du compresseur', 'Départ doux du compresseur.', 'etoileC'], [C.d, CO, 20, -17, 'contacteur triangle du compresseur', 'Pleine tension, après la minuterie.', 'triangleC'], [C.m, CO, 25.5, -17, 'contacteur principal du compresseur', 'Il amène les trois phases au moteur du compresseur.', 'runC'],
      ['OL7', 'ol', 25.5, -26.5, `relais de surcharge du compresseur${v.ol7}`, 'Même rôle que OL1, pour le compresseur.', 'jamais'],
      [v.ps, 'ps', -20, 31, 'alimentation 24 V, 40 A', "Elle nourrit toute la commande 24 V et charge les batteries.", 'dc'],
      ['VT16', 'trd', -8.9, 31, 'transmetteur de tension', "Il mesure la tension entre les phases et l'envoie au module.", 'v600'],
      ['PSR19', 'det', -25, 12, "relais d'ordre des phases", "Si deux phases sont inversées, le moteur tournerait à l'envers et la pompe casserait. Il l'interdit.", 'v600'],
      [v.cr, 'rel', -21.4, 12, 'relais de présence du 120 V', "Il dit au module que le 120 V est là.", 'v120'], ['CR122', 'rel', -18, 12, 'relais marche pompe', "Le module le colle quand on pousse START. C'est lui qui ouvre la chaîne de démarrage de la pompe.", 'run'], ['CR123', 'rel', -14.6, 12, 'relais auxiliaire', "Un relais de la rangée, commandé par le module. Sa fonction n'a pas été relevée.", 'jamais'], ['CR124', 'rel', -11.2, 12, 'relais auxiliaire', "Un relais de la rangée, commandé par le module. Sa fonction n'a pas été relevée.", 'jamais'], ['CR182', 'rel', -7.8, 12, 'relais marche compresseur', 'Même rôle que CR122, pour le compresseur.', 'runC'],
      [v.d, 'zener', -24, -3, 'diode du contrôle de terre', ZENER, 'gc'], ['CT4', 'trd', -9, -3, 'transmetteur de courant', "Il traduit la mesure des trois transformateurs de courant pour le module.", 'run'],
      ['CB16', 'mcb', -25, -17, 'disjoncteur 2 A, mesures', 'Il protège VT16 et PSR19.', 'v600'], [v.cbx, 'mcb', -21.6, -17, 'disjoncteur 10 A, transformateur', 'Il protège le transformateur du côté 600 V.', 'v600'],
      [v.td1, 'min', -17.8, -17, 'minuterie de la pompe', "Elle compte quelques secondes en étoile, puis passe en triangle.", 'run'], [v.td2, 'min', -14, -17, 'minuterie du compresseur', 'Même rôle, pour le compresseur.', 'runC'],
      [v.crs, 'rel', -10, -17, 'relais de sécurité', "Il surveille tous les arrêts d'urgence. Il vérifie aussi que les contacteurs sont bien retombés avant de permettre un nouveau départ : un contacteur collé se voit tout de suite.", 'sur'],
      ['BORNES', 'born', -17, -32, 'borniers de raccordement', 'Chaque fil qui sort du coffret passe par une borne numérotée, la même que sur le schéma.', 'v120'],
    ],
    porte: [
      [v.pb, 'au', -26, 55, "arrêt d'urgence du panneau", "Il ouvre la boucle de contrôle de terre : la mine coupe le câble. Il fait aussi tomber le relais de sécurité.", 'arret'],
      ['START-P', 'pb', -19, 58, 'départ de la pompe', "Vert. L'ordre passe par le module, puis par le relais CR122.", 'dep', 0x2c9a4b], ['STOP-P', 'pb', -19, 51, 'arrêt de la pompe', 'Rouge. Arrêt normal.', 'jamais', 0xb51f1f],
      ['RUN-P', 'led', -13.5, 58, 'voyant pompe en marche', 'Vert.', 'run', 'vert'], ['SHUT-P', 'led', -13.5, 51, 'voyant pompe arrêtée par une protection', 'Rouge.', 'fauteR', 'rouge'],
      ['START-C', 'pb', -8, 58, 'départ du compresseur', 'Vert.', 'depC', 0x2c9a4b], ['STOP-C', 'pb', -8, 51, 'arrêt du compresseur', 'Rouge. Arrêt normal.', 'jamais', 0xb51f1f],
      ['RUN-C', 'led', -2.5, 58, 'voyant compresseur en marche', 'Vert.', 'runC', 'vert'], ['SHUT-C', 'led', -2.5, 51, 'voyant compresseur arrêté par une protection', 'Rouge.', 'jamais', 'rouge'],
      [v.cba, 'mcb', 4, 55, 'disjoncteur 30 A, 120 V', "Tout le 120 V passe par lui. Il se réarme sans ouvrir le coffret, par une fenêtre de la porte.", 'v120'], [v.cbb, 'mcb', 7.2, 55, 'disjoncteur 15 A, prise', MCB, 'v120'], [v.cbc, 'mcb', 10.4, 55, 'disjoncteur de la commande 120 V', MCB, 'v120'],
      ['PRISE', 'prise', 15.5, 55, 'prise 120 V protégée', "Elle coupe toute seule à la moindre fuite : elle protège la personne.", 'v120'],
      ['VMM1', 'plc', 21, 55, 'module VMM, pompe et sécurité', "Un petit automate. Il lit les boutons, les tensions et les courants, colle les relais et parle aux autres modules par le réseau CAN.", 'dc'], ['VMM2', 'plc', 28, 55, 'deuxième module VMM', "Il partage les entrées et les sorties du panneau avec le premier.", 'dc'],
    ],
    fils: [
      ['terre', 'gc', `ENTREE>${v.pb}>${v.d}`],
      ['600', 'v600', 'CB1>CB16>VT16', 'CB16>PSR19', `CB1>${v.cbx}>BORNES`],
      ['mesure', 'v600', 'CT1-3>CT4>VMM1', 'VT16>VMM1', 'PSR19>VMM1'],
      ['120', 'v120', `BORNES>${v.cba}>${v.cbb}>PRISE`, `${v.cba}>${v.cbc}>${v.cr}`, `${v.cba}>${v.ps}`, `${v.cbc}>${v.crs}`],
      ['depart', 'chaine', `${v.crs}>CR122>CB1A>OL1>${v.td1}`, `${v.td1}>${P.y}>${P.m}`, `${v.td1}>${P.d}`],
      ['depart', 'chaineC', `${v.crs}>CR182>CB7>OL7>${v.td2}`, `${v.td2}>${C.y}>${C.m}`, `${v.td2}>${C.d}`],
      ['24', 'dc', `${v.ps}>VMM1`, `${v.ps}>VMM2`, `VMM1>${v.crs}`, 'VMM1>CR122', 'VMM2>CR182', 'VMM1>START-P', 'VMM1>START-C'],
      ['can', 'dc', 'VMM1>VMM2', 'VMM2>BORNES'],
    ] };
};
const STD = { ...du311({ tension: '600 V', P: { y: 'M49', d: 'M50', m: 'M51' }, C: { y: 'M54', d: 'M55', m: 'M56' }, cb1: ', 150 A', ol1: ', 36 A', ol7: ', 45 A', ps: 'PS59', cr: 'CR47', d: 'D7', cbx: 'CB41', td1: 'TD48', td2: 'TD53', crs: 'CR69', pb: 'PB175', cba: 'CB44', cbb: 'CB45', cbc: 'CB47' }),
  nom: 'DU311 sur roues', feuilles: 'P552 à P559, P584 à P637', yc: 0.95,
  champ: [
    ['M-POMPE', 'moteur', '11>9>4', 'moteur de la pompe, 60 HP, 54,6 A', 'Il entraîne les pompes hydrauliques.', 'force', 'run'],
    ['M-COMP', 'moteur', '9>3', 'moteur du compresseur, 75 HP, 67,4 A', "Il a son disjoncteur, ses contacteurs et sa surcharge à lui : une panne de l'un n'arrête pas l'autre.", 'force', 'runC'],
    ['XF43', 'boite', null, 'transformateur 600 à 120 V', "Il est fixé au châssis, hors du panneau.", '600', 'v600'],
    ['LS4', 'capteur', '9>2', "contact du couvercle de l'enrouleur", "Il est dans la boucle de contrôle de terre. Si on ouvre le couvercle, la mine coupe le câble.", 'terre', 'gc'],
    ['CORDE', 'au', '8>19>2', "corde d'arrêt d'urgence du mât", 'Elle fait tomber le relais de sécurité.', '24', 'arret'],
    ['SV-MISE', 'valve', '11>31>1', 'distributeur de mise en place, 10 sections', "Chaque section a ses bobines. Le module y envoie un courant variable : plus de courant, plus d'huile.", 'sortie', 'jamais'],
    ['SV-FOR', 'valve', '11>32>2', 'distributeur de forage, 6 sections', 'Mêmes bobines, pour la rotation et les fonctions de forage.', 'sortie', 'ordre'],
    ['SV-AV', 'valve', '11>30>1', "distributeur d'avance", 'Une section, pour pousser et retenir.', 'sortie', 'ordre'],
    ['SV-EAU', 'valve', '11>11>9>1', "électrovanne de l'eau, 24 V", 'Ouverte ou fermée, sans dosage.', 'sortie', 'ordre'],
    ['GRAISSE', 'capteur', '11>5>1', 'capteur de niveau de graisse', 'Il avertit quand le réservoir est bas.', '24', 'dc'],
  ] };
const TVK = { ...du311({ tension: '575 V', P: { y: 'M50', d: 'M51', m: 'M52' }, C: { y: 'M55', d: 'M56', m: 'M57' }, cb1: '', ol1: '', ol7: '', ps: 'PS61', cr: 'CR48', d: 'D6', cbx: 'CB42', td1: 'TD49', td2: 'TD54', crs: 'CR74', pb: 'PB5', cba: 'CB45', cbb: 'CB47', cbc: 'CB48' }),
  nom: 'DU311 à chenilles', feuilles: 'P434, P456 à P507', yc: 1.0,
  champ: [
    ['M-POMPE', 'moteur', '4>9>4', 'moteur de la pompe, 60 HP', 'Il entraîne les pompes hydrauliques.', 'force', 'run'],
    ['M-COMP', 'moteur', '4>31>5', 'moteur du compresseur, 75 HP', "Il a son disjoncteur, ses contacteurs et sa surcharge à lui : une panne de l'un n'arrête pas l'autre.", 'force', 'runC'],
    ['XF44', 'boite', '4>8', 'transformateur 3 kVA, 575 à 120 V', "Il est posé hors du panneau.", '600', 'v600'],
    ['CORDE', 'au', '2>38', "corde d'arrêt d'urgence du mât", 'Elle fait tomber le relais de sécurité.', '24', 'arret'],
    ['BATT', 'batterie', '4>22>15', 'batterie de 24 V', "L'alimentation du panneau la garde chargée.", '24', 'dc'],
    ['SV-FOR', 'valve', '4>3', 'distributeur de forage, 6 sections', "Chaque section a ses bobines. Le module y envoie un courant variable : plus de courant, plus d'huile.", 'sortie', 'ordre'],
    ['SV-MISE', 'valve', '4>2', 'distributeur de mise en place, 8 sections', 'Mêmes bobines, pour placer le mât.', 'sortie', 'jamais'],
    ['SV-DEPL', 'valve', '4>11>1', 'distributeur de déplacement, 7 sections', "Mêmes bobines, pour les chenilles.", 'sortie', 'jamais'],
    ['SV-AIR', 'valve', '4>17>3>1', "électrovanne de l'air", "Ouverte ou fermée, sans dosage.", 'sortie', 'ordre'],
    ['GRAISSE', 'capteur', '4>30>12>1', 'capteur de niveau de graisse', 'Il avertit quand le réservoir est bas.', '24', 'dc'],
    ['NIVEAU', 'capteur', '4>30>38>1', "capteur de niveau et de température d'huile", "Il avertit quand l'huile manque ou chauffe.", '24', 'dc'],
  ] };

export const SCHEMAS = { 'stm-1500': STM, 'lp12-4845': LP12, 'dr600-mu': DR600, 'cubex-mri-5200': CUBEX, du311: TVK, 'du311-std': STD };
export const SANS_SCHEMA = ['dr1500-u', 'cubex-mri-6200', 'epiroc-diamec-u6'];
export const BOUCLE_TERRE = BOUCLE;
/** Tous les composants d'une foreuse : [{ rep, nom, role, ou }]. */
export const composants = (id) => { const s = SCHEMAS[id]; return s ? [...s.porte.map((c) => [c, 'porte']), ...s.comp.map((c) => [c, 'coffret'])].map(([c, ou]) => ({ rep: c[0], nom: c[4], role: c[5], ou })).concat(s.champ.map((c) => ({ rep: c[0], nom: c[3], role: c[4], ou: c[2] ? 'foreuse' : 'foreuse, place à trouver' }))) : []; };
/** Nom de pièce d'un composant, dans la 3D. */
export const piece = (rep, nom) => `${rep} : ${nom}`;
