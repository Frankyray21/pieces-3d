// Quiz de fin d'étape : une question à choix multiples quand une étape se termine (réglage « Quiz à la fin des
// étapes »). Les réponses reprennent le texte des étapes de chaque machine (stm-1500.js, dr1500.js, cubex-5200.js)
// et, pour les foreuses au diamant, ce que montre la coupe du trou (coupe.js, vue « Tête » : tete-carottier.js).
//   QUIZ[id][i] = question ou liste de questions pour la fin de l'étape i ; ecran.js en pose une à la fois, dans un
//   ordre mélangé, sans en répéter une avant d'avoir posé toutes celles de l'étape.
//   question = { q, choix: [3 réponses], bonne: indice, pourquoi, source?, danger?, aValider? }
//   source : d'où vient la réponse, écrite sous l'explication (seulement quand elle est connue ; pages des manuels : celles des
//   repères de chaque machine) ; danger : une mauvaise réponse mettrait quelqu'un en danger, la carte le dit (gravité 3 du
//   jeu Chantier Cubex : « pièce en mouvement »).
// Objectif de la Simulation : la formation axée santé-sécurité. Chaque question ajoutée donne sa source en commentaire
// (consigne écrite de François, texte déjà dans l'app, vidéo Fordia reprise dans la coupe). Une question dont la bonne
// réponse ne vient pas d'une de ces sources porte « aValider: true » (« à valider » par le formateur) : la carte le
// dit après la réponse. Aucun chiffre ajouté.
// Les trois choix ont des longueurs voisines (la plus longue ne doit pas trahir la bonne réponse) ; « pourquoi » tient
// en une phrase courte.

const FORDIA = (temps) => `vidéo Fordia « Core barrel », ${temps}`;

const DD_COMMUN = {
  reprise: {
    q: 'Pendant la reprise de course, qu\'est-ce qui retient le train de tiges\u00a0?',
    choix: ['Le mandrin', 'Le serre-tiges', 'La swivel'],
    bonne: 1,
    pourquoi: 'Le serre-tiges se ferme sur la tige avant que le mandrin s\'ouvre.',
  },
  course2: {
    q: 'Dans la coupe du trou, pourquoi le tube intérieur ne tourne-t-il pas avec les tiges\u00a0?',
    choix: ['Il est vissé au roc, au fond du trou', 'Les roulements de sa tête le laissent immobile', 'La rotation est arrêtée pendant le forage'],
    bonne: 1,
    pourquoi: 'Les tiges, le tube extérieur et la couronne tournent ; les thrust bearings (roulements) laissent le tube immobile.',
    source: FORDIA('0:28'),
  },
  ajout: {
    q: 'Une passe de 3,05 m donne 2,90 m de carotte. Quelle est la récupération\u00a0?',
    choix: ['Environ 95 %', 'Environ 105 %', 'Environ 85 %'],
    bonne: 0,
    pourquoi: 'Carotte récupérée ÷ longueur forée × 100 : 2,90 ÷ 3,05 × 100 ≈ 95 %.',
    source: 'simple calcul, pour une passe de 10 pi (3,05 m)',
  },
};

// ---------------------------------------------------------------- sécurité de l'enceinte (STM-1500 et DR1500-U)
// Consigne de François (2026-12-16) : « aucune fonction hydraulique n'est fonctionnelle lorsque la porte est ouverte.
// Il faut soit sortir de l'enceinte, soit actionner le dead man, qui est à plus de 1,5 m de la foreuse. » ;
// (2026-12-17) si le travailleur reste dans l'enceinte, le foreur doit lui indiquer de sortir ; (2026-12-18) le dead
// man est le boîtier jaune suspendu à la paroi (au treillis), pas une pièce de la foreuse. Textes de l'app : bandeau
// de consigne et repère « Porte de l'enceinte » (stm-1500.js, dr1500.js), parole du foreur, enceinte.js.
const SECU = {
  // source : consigne de François (2026-12-17) ; parole du foreur dans l'app (« Sors de l'enceinte et ferme la porte. »)
  quiSort: {
    q: 'Avant la mise en marche, l\'aide-foreur est encore dans l\'enceinte. Que fait le foreur\u00a0?',
    choix: ['Il lui dit : « Sors de l\'enceinte et ferme la porte. »', 'Il démarre lentement, pour l\'avertir de s\'écarter', 'Il démarre : l\'aide-foreur sortira en l\'entendant'],
    bonne: 0,
    pourquoi: 'Personne dans l\'enceinte quand une fonction hydraulique marche.',
    source: 'consigne du formateur : personne dans l\'enceinte',
    danger: true,
  },
  // source : bandeau de consigne et repère « Porte de l'enceinte » de l'app ; consigne de François (2026-12-16)
  voyant: {
    q: 'Que veut dire le voyant vert de la porte de l\'enceinte\u00a0?',
    choix: ['Porte verrouillée : l\'hydraulique est permise', 'Rotation en marche : on peut entrer sans danger', 'Hydraulique coupée : la porte peut rester ouverte'],
    bonne: 0,
    pourquoi: 'Le voyant passe au vert quand le verrou de la porte est poussé.',
    source: 'consigne de sécurité de la porte, étape 1',
    danger: true,
  },
  // source : app (le foreur suit l'aide-foreur des yeux, regarde le voyant passer au vert, alors seulement il démarre)
  quandDemarrer: {
    q: 'Le foreur a dit à l\'aide-foreur de sortir. Quand peut-il démarrer la rotation\u00a0?',
    choix: ['Quand la porte est verrouillée (voyant vert)', 'Dès que l\'aide-foreur marche vers la porte', 'Dès que l\'aide-foreur a passé la porte ouverte'],
    bonne: 0,
    pourquoi: 'Le foreur attend le voyant vert avant d\'actionner une fonction.',
    source: 'consigne de sécurité de la porte, étape 1',
    danger: true,
  },
  // source : correction de François (2026-12-18) : boîtier jaune suspendu à la paroi ; consigne du 2026-12-16 (1,5 m)
  deadMan: {
    q: 'Où est le dead man sur la place de forage\u00a0?',
    choix: ['Suspendu à la paroi, à plus de 1,5 m de la foreuse', 'Fixé sur la foreuse, tout à côté du mandrin', 'Posé sur la console du foreur, hors de l\'enceinte'],
    bonne: 0,
    pourquoi: 'C\'est le boîtier jaune suspendu au treillis, loin de la foreuse.',
    source: 'consigne du formateur : dead man à plus de 1,5 m',
  },
  // source : consigne de François (2026-12-16) ; bandeau « voyant rouge » de l'app (STM et DR)
  porteOuverte: {
    q: 'La porte de l\'enceinte est ouverte (voyant rouge). Qu\'est-ce qui peut marcher sur la foreuse\u00a0?',
    choix: ['Rien : aucune fonction hydraulique', 'Seulement le mandrin et le serre-tiges', 'Tout, si le foreur va lentement'],
    bonne: 0,
    pourquoi: 'Porte ouverte, voyant rouge : l\'hydraulique est bloquée.',
    source: 'consigne du formateur : porte de l\'enceinte',
  },
  // à valider : la distance (plus de 1,5 m) vient de la consigne de François, la raison donnée ici est déduite
  pourquoiLoin: {
    q: 'Pourquoi le dead man est-il à plus de 1,5 m de la foreuse\u00a0?',
    choix: ['Pour garder celui qui le tient loin de ce qui bouge', 'Pour que le foreur le voie mieux de sa console', 'Pour le garder au sec, loin du retour d\'eau'],
    bonne: 0,
    pourquoi: 'Celui qui tient le dead man ne peut pas être près de la tige ni de la tête.',
    source: 'consigne du formateur pour la distance (plus de 1,5 m) ; la raison est déduite',
    aValider: true,
  },
  // source : consigne de François (2026-12-16) : pendant la remontée au câble, l'aide-foreur sort et ferme la porte
  cable: {
    q: 'Le treuil remonte l\'inner tube (tube intérieur) au bout du wireline (câble). Où est l\'aide-foreur\u00a0?',
    choix: ['Dehors, porte fermée et verrouillée', 'Près de la tête, pour guider le câble', 'Dans l\'enceinte, porte ouverte'],
    bonne: 0,
    pourquoi: 'Pendant la remontée au câble, l\'aide-foreur sort et ferme la porte.',
    source: 'consigne du formateur : remontée au câble',
    danger: true,
  },
  // source : bandeaux de l'app (STM, étape 5) : « attendre que tout soit arrêté (rotation, treuil) » ; verrou tiré,
  // voyant rouge ; enceinte.js
  entrer: {
    q: 'Le treuil est arrêté : il reste à sortir le tube plein des tiges. Comment l\'aide-foreur entre-t-il dans l\'enceinte\u00a0?',
    choix: ['Tout est arrêté : il tire le verrou, puis ouvre la porte', 'Il ouvre la porte pendant que le treuil finit de tourner', 'Il ouvre la porte et laisse le foreur continuer'],
    bonne: 0,
    pourquoi: 'Verrou tiré, voyant rouge : plus rien d\'hydraulique ne peut marcher.',
    source: 'consigne de sécurité affichée à l\'étape 5',
    danger: true,
  },
};

// ---------------------------------------------------------------- carottier vu dans la coupe du trou
// Textes de la coupe (coupe.js : chapitres de la Séquence, d'après la vidéo Fordia « Core barrel ») et de la vue
// « Tête » (tete-carottier.js : leçons et moments de la remontée).
const CAROTTIER = {
  // source : vue « Tête », leçon des verrous ; Séquence, chapitre « Les verrous tiennent le tube en place » (Fordia 3:03)
  verrous: {
    q: 'Dans la coupe du trou, à quoi servent les latches (verrous) de la tête pendant le forage\u00a0?',
    choix: ['Ils empêchent le tube intérieur de remonter', 'Ils font tourner le tube intérieur', 'Ils cassent la carotte à la fin de la passe'],
    bonne: 0,
    pourquoi: 'Sortis sous le locking coupling (raccord de verrouillage), ils tiennent le tube au fond.',
    source: FORDIA('3:03'),
  },
  // source : vue « Tête », tube vide qui arrive puis se verrouille (Fordia 3:03)
  raccord: {
    q: 'Le tube vide arrive au fond. Sous quelle pièce ses latches (verrous) sortent-ils pour le tenir\u00a0?',
    choix: ['Le locking coupling (raccord de verrouillage)', 'La bit (couronne diamantée), au fond du trou', 'Le core lifter case (boîtier de l\'arrache-carotte)'],
    bonne: 0,
    pourquoi: 'Les verrous sortent sous le bout du raccord : le tube ne peut plus remonter.',
    source: FORDIA('3:03'),
  },
  // source : vue « Tête », leçon de la bague d'appui (Fordia 2:51) ; texte de la remontée (la bague reste en place)
  bague: {
    q: 'Dans la coupe du trou, qu\'est-ce qui porte l\'inner tube (tube intérieur) au fond\u00a0?',
    choix: ['La landing ring (bague d\'appui), sous la tête', 'Les latches (verrous), accrochés au roc', 'Le core (carotte), qui le soutient par-dessous'],
    bonne: 0,
    pourquoi: 'L\'épaulement de la tête se pose sur la bague d\'appui.',
    source: FORDIA('2:51'),
  },
  // source : vue « Tête », leçon du chemin de l'eau (Fordia 0:35) ; texte de la coupe (l'eau circule)
  eau: {
    q: 'Dans le carottier, par où passe l\'eau de forage pour aller à la bit (couronne)\u00a0?',
    choix: ['Entre le tube intérieur et le tube extérieur', 'Dans le tube intérieur, avec la carotte', 'Entre le tube extérieur et la paroi du trou'],
    bonne: 0,
    pourquoi: 'L\'eau traverse la tête, descend entre les deux tubes et refroidit la couronne.',
    source: FORDIA('0:35'),
  },
  // source : vue « Tête », leçon de l'écart (Fordia 0:45 et 0:52)
  ecart: {
    q: 'Qu\'est-ce qui règle l\'inner tube gap (écart du tube intérieur) dans la couronne\u00a0?',
    choix: ['Le vissage du spindle (broche) de la tête', 'La pression d\'eau donnée par la pompe', 'La vitesse de rotation des tiges'],
    bonne: 0,
    pourquoi: 'La broche porte le tube intérieur ; le lock nut (contre-écrou) la bloque.',
    source: FORDIA('0:45'),
  },
  // source : vue « Tête », leçon de l'écart (« roc tendre ou friable : écart plus petit, sinon l'eau lave la carotte »)
  ecartTendre: {
    q: 'Dans un roc tendre ou friable, comment règle-t-on l\'inner tube gap (écart du tube intérieur)\u00a0?',
    choix: ['Plus petit, sinon l\'eau lave la carotte', 'Plus grand, pour laisser passer plus d\'eau', 'Comme dans le roc dur : ça ne change rien'],
    bonne: 0,
    pourquoi: 'Avec un petit écart, l\'eau lave moins la carotte avant qu\'elle entre dans le tube.',
    source: FORDIA('0:52'),
  },
  // source : vue « Tête », tube plein ; Séquence, chapitre « Tube plein : les soupapes ferment, la pression monte » (Fordia 1:03)
  plein: {
    q: 'En fin de passe, la pression d\'eau monte au manomètre. Que veut dire ce signal\u00a0?',
    choix: ['Le tube est plein : on arrête la passe', 'L\'eau est coupée : on ouvre la vanne', 'La couronne glisse : on tourne plus vite'],
    bonne: 0,
    pourquoi: 'Tube plein, les shut-off valves (soupapes d\'arrêt) bouchent l\'eau. Même signal en cas de core block (carotte coincée) : on arrête aussi.',
    source: FORDIA('1:03'),
  },
  // l'alésoir garde le trou au bon diamètre quand la couronne s'use
  alesoir: {
    q: 'Dans la coupe du trou, à quoi sert le reaming shell (alésoir), entre la couronne et le tube extérieur\u00a0?',
    choix: ['Il garde le trou à son diamètre', 'Il casse la carotte en fin de passe', 'Il retient le tube intérieur au fond'],
    bonne: 0,
    pourquoi: 'Ses bandes diamantées frottent la paroi pendant que la couronne s\'use.',
    source: 'Boart Longyear, « Bits Catalog » (2009), p. 14 ; Epiroc, « Extending core bit life », p. 13',
  },
  // source : Séquence, chapitre « L'arrache-carotte casse la carotte » (Fordia 1:16 et 1:23)
  arrache: {
    q: 'Fin de passe : on lève les tiges. Quelle pièce serre et casse le core (carotte) au fond\u00a0?',
    choix: ['Le core lifter (arrache-carotte)', 'La landing ring (bague d\'appui)', 'Les latches (verrous) de la tête'],
    bonne: 0,
    pourquoi: 'Cette bague fendue serre la carotte quand les tiges montent.',
    source: FORDIA('1:16'),
  },
  // source : vue « Tête », overshot qui accroche la lance ; repère « Overshot » de la STM-1500 (Fordia 2:09)
  overshot: {
    q: 'Au fond des tiges, comment l\'overshot accroche-t-il la tête du tube intérieur\u00a0?',
    choix: ['Ses cliquets se referment sous la spearhead (lance)', 'Il se visse sur la tête du tube intérieur', 'Il pousse la tête jusqu\'à la bit (couronne)'],
    bonne: 0,
    pourquoi: 'Les lifting dogs (cliquets de levage) s\'écartent sur la lance, puis la saisissent.',
    source: FORDIA('2:09'),
  },
  // source : vue « Tête », le câble tire la lance ; Séquence, chapitre « Les verrous se replient » (Fordia 2:09)
  replient: {
    q: 'Le câble tire sur la spearhead (lance). Qu\'arrive-t-il aux latches (verrous)\u00a0?',
    choix: ['Ils se replient : la tête est libérée', 'Ils restent sortis : la tête reste au fond', 'Ils sortent plus et serrent la carotte'],
    bonne: 0,
    pourquoi: 'La latch retracting case (douille de rétraction) monte et les replie.',
    source: FORDIA('2:09'),
  },
  // source : texte de l'étape 5 de la STM-1500 (« L'eau pousse le tube vide au fond ») ; Séquence, chapitre « Le tube
  // vide est pompé jusqu'au fond » (Fordia 2:45)
  pompe: {
    q: 'Comment le tube intérieur vide descend-il jusqu\'au fond du trou\u00a0?',
    choix: ['Pumping in : l\'eau de la pompe le pousse', 'Il se visse dans les tiges en tournant', 'Le foreur le pousse avec la nouvelle tige'],
    bonne: 0,
    pourquoi: 'L\'eau ne traverse pas la tête : elle la pousse comme un piston.',
    source: FORDIA('2:45'),
  },
  // source : vue « Tête », tube posé ; Séquence, chapitre « Posé : le coup de pression de l'indicateur » (Fordia 2:51 et 3:13)
  pose: {
    q: 'Le tube vide arrive au fond. Comment le foreur sait-il qu\'il est posé\u00a0?',
    choix: ['La pression monte, puis retombe', 'Le bruit du tube sur la couronne', 'Le même temps d\'attente chaque fois'],
    bonne: 0,
    pourquoi: 'Ce coup de pression dit que la ball (bille) a passé la bague indicatrice.',
    source: FORDIA('3:13'),
  },
};

// ---------------------------------------------------------------- sécurité au mât de la Cubex (forage ITH)
// Procédures reprises par le jeu Chantier Cubex ITH (donnees/dangers_ith004.json, js/manoeuvre.js) et par equipe-ith.js.
const SECU_ITH = {
  // source : PRO-OP-ITH-004, point 15 : « quand une pièce est en mouvement, aucun travailleur ne peut se placer entre la
  // console et le mât, ni à moins de 1,5 mètre du mât de tous les côtés »
  mat: {
    q: 'Une pièce tourne au mât. L\'aide-foreur veut passer entre la console et le mât. Que fait-il\u00a0?',
    choix: ['Il attend que tout soit arrêté', 'Il passe vite, sans toucher au mât', 'Il passe si le foreur le regarde'],
    bonne: 0,
    pourquoi: 'Pièce en mouvement : personne entre la console et le mât, ni à moins de 1,5 m du mât.',
    source: 'PRO-OP-ITH-004, point 15',
    danger: true,
  },
  // source : PRO-OP-ITH-004, point 22 (rotation arrêtée, foreuse au neutre) ; PRO-OP-ITH-001, règles générales : « il est
  // interdit de faire des manœuvres avec les contrôles en même temps que l'opérateur manipule la bit ou les rods »
  neutre: {
    q: 'L\'aide-foreur va manipuler la tige au mât. Que fait le foreur avant\u00a0?',
    choix: ['Il arrête la rotation et met la foreuse au neutre', 'Il garde une rotation lente, pour aider le filet', 'Il laisse l\'air ouvert, pour nettoyer la tige'],
    bonne: 0,
    pourquoi: 'Personne n\'actionne les contrôles pendant qu\'on manipule une tige.',
    source: 'PRO-OP-ITH-004, point 22 ; PRO-OP-ITH-001',
    danger: true,
  },
  // source : PRO-OP-ITH-004, point 15 ; texte de l'étape « Visser » (« L'aide-foreur s'est éloigné. »)
  visser: {
    q: 'La tige est engagée à la main. Quand le foreur peut-il démarrer la rotation\u00a0?',
    choix: ['Quand l\'aide-foreur est à plus de 1,5 m du mât', 'Dès que l\'aide-foreur a lâché la tige', 'Pendant que l\'aide-foreur tient la tige droite'],
    bonne: 0,
    pourquoi: 'Pièce en mouvement : personne à moins de 1,5 m du mât, de tous les côtés.',
    source: 'PRO-OP-ITH-004, point 15',
    danger: true,
  },
};

export const QUIZ = {
  'stm-1500': [
    [{
      q: 'À la mise en marche, par où passe l\'eau de forage pour aller à la couronne\u00a0?',
      choix: ['Par la swivel et l\'intérieur des tiges', 'Par l\'extérieur des tiges, le long du roc', 'Par le serre-tiges, puis le collet du trou'],
      bonne: 0,
      pourquoi: 'L\'eau descend dans les tiges, puis remonte au collet chargée de boue.',
      source: 'texte des étapes 1 et 2 ; swivel d\'eau : livre de pièces, p. 1.16',
    }, SECU.quiSort, SECU.voyant, SECU.quandDemarrer, SECU.deadMan],
    [{
      q: 'Pendant la 1re course, quelle pièce serre la tige et la fait tourner\u00a0?',
      choix: ['Le serre-tiges', 'Le mandrin Boyles', 'La plaque de pied'],
      bonne: 1,
      pourquoi: 'Le mandrin serre la tige ; le serre-tiges reste ouvert pendant le forage.',
      source: 'texte de l\'étape 2 ; mandrin : livre de pièces, p. 2.5 à 2.7',
    }, CAROTTIER.verrous, CAROTTIER.bague, CAROTTIER.eau],
    [{ ...DD_COMMUN.reprise, source: 'texte de l\'étape 3 ; serre-tiges : livre de pièces, p. 1.20 à 1.22' }, SECU.porteOuverte, SECU.pourquoiLoin],
    [DD_COMMUN.course2, CAROTTIER.ecart, CAROTTIER.ecartTendre, CAROTTIER.plein, CAROTTIER.alesoir],
    [DD_COMMUN.ajout, SECU.cable, SECU.entrer, CAROTTIER.arrache, CAROTTIER.overshot, CAROTTIER.replient, CAROTTIER.raccord,
      CAROTTIER.pompe, CAROTTIER.pose],
  ],
  'dr1500-u': [
    [{
      q: 'À quelle vitesse tourne la tête XBH pendant le forage dans cette simulation\u00a0?',
      choix: ['40 tr/min', '900 tr/min', '3 000 tr/min'],
      bonne: 1,
      pourquoi: 'La tête monte à 900 tr/min à la mise en marche.',
      source: 'texte de l\'étape 1 ; guide Epiroc, taille NQ : 500 à 1 250 tr/min',
    }, SECU.quiSort, SECU.voyant, SECU.quandDemarrer, SECU.deadMan],
    [{
      q: 'Quelle est la course de l\'avance de la DR1500-U\u00a0?',
      choix: ['60 po (1 524 mm)', '10 pi (3 048 mm)', '30 po (762 mm)'],
      bonne: 0,
      pourquoi: 'Il faut deux courses de 60 po pour forer une tige de 10 pi.',
      source: 'texte de l\'étape 2 ; vérin d\'avance : manuel, p. 4 (réf. 8)',
    }, CAROTTIER.verrous, CAROTTIER.bague, CAROTTIER.eau],
    [{ ...DD_COMMUN.reprise, source: 'texte de l\'étape 3 ; serre-tiges : manuel, p. 21 à 24' }, SECU.porteOuverte, SECU.pourquoiLoin],
    [DD_COMMUN.course2, CAROTTIER.ecart, CAROTTIER.ecartTendre, CAROTTIER.plein, CAROTTIER.alesoir],
    // la coupe de la DR montre aussi la fin de passe et la remontée au câble pendant l'ajout de tige (fond().retrait)
    [DD_COMMUN.ajout, SECU.cable, SECU.entrer, CAROTTIER.arrache, CAROTTIER.overshot, CAROTTIER.replient, CAROTTIER.raccord, CAROTTIER.pose],
  ],
  'cubex-mri-5200': [
    [{
      q: 'Qu\'est-ce qui fait frapper le marteau fond-de-trou\u00a0?',
      choix: ['L\'eau de forage de la pompe', 'L\'air comprimé (350 psi)', 'Le moteur de rotation'],
      bonne: 1,
      pourquoi: 'L\'air du surcompresseur fait frapper le marteau au fond du trou.',
      source: 'manuel du surcompresseur P15125-MRI, F03',
    }, SECU_ITH.mat],
    [{
      q: 'Pendant le forage ITH, qu\'est-ce qui remonte les déblais jusqu\'au collet\u00a0?',
      choix: ['L\'air d\'échappement du marteau', 'La rotation du train de tiges', 'Rien : ils restent au fond'],
      bonne: 0,
      pourquoi: 'L\'air remonte la poussière et les éclats le long des tiges.',
      source: 'texte de l\'étape 2',
    }, {
      // source : manuel de la Cubex, F18 réf. 6 (water swivel) et F12 (pompe à eau) ; étiquette « Swivel d'eau » de l'app
      q: 'Sur la Cubex, par où l\'eau entre-t-elle dans le train de tiges qui tourne\u00a0?',
      choix: ['Par la swivel d\'eau de la tête', 'Par les vérins des tables', 'Par le collet du trou'],
      bonne: 0,
      pourquoi: 'La water swivel (swivel d\'eau) laisse tourner les tiges pendant que l\'eau entre.',
      source: 'manuel de la Cubex, F18 et F12',
    }, {
      // source : texte de l'étape « Forage » et de l'étiquette « Swivel d'eau » ; rôle de l'eau (abattre la
      // poussière) : non écrit au manuel, à valider
      q: 'Pourquoi mêle-t-on de l\'eau à l\'air pendant le forage ITH\u00a0?',
      choix: ['Pour refroidir le moteur électrique', 'Pour abattre la poussière au collet', 'Pour faire tourner le marteau'],
      bonne: 1,
      pourquoi: 'L\'eau mouille les déblais : moins de poussière de roc dans la galerie.',
      source: 'texte de l\'étape 2 ; la raison n\'est pas écrite au manuel',
      aValider: true,
    }],
    {
      q: 'Pourquoi souffle-t-on avant d\'ajouter une tige\u00a0?',
      choix: ['Pour refroidir le moteur de rotation', 'Pour nettoyer le fond du trou', 'Pour serrer les tables sur la tige'],
      bonne: 1,
      pourquoi: 'La frappe cesse et l\'air chasse les déblais avant l\'ajout de tige.',
      source: 'texte de l\'étape 3',
    },
    [{
      q: 'Quand on ferme les tables, que prennent les slip plates (plaques de retenue)\u00a0?',
      choix: ['Le saver sub (raccord de tête)', 'Les méplats de la tige sous le joint', 'Le corps du marteau fond-de-trou'],
      bonne: 1,
      pourquoi: 'Elles retiennent la tige pendant le dévissage.',
      source: 'texte de l\'étape 4 ; manuel de la Cubex, F15 (réf. 1 et 26)',
    }, {
      // source : étiquette « Vérins des tables » (manuel F15 réf. 20, CYL-0019)
      q: 'Qu\'est-ce qui ouvre et referme les tables de la Cubex\u00a0?',
      choix: ['La tête de rotation', 'Les vérins des tables', 'L\'air du marteau'],
      bonne: 1,
      pourquoi: 'Deux tab cylinders (vérins hydrauliques) font bouger les tables.',
      source: 'manuel de la Cubex, F15',
    }],
    {
      q: 'Dans quel sens tourne la tête pour dévisser le saver sub (raccord de tête)\u00a0?',
      choix: ['À droite', 'À gauche', 'Elle ne tourne pas'],
      bonne: 1,
      pourquoi: 'À gauche pour dévisser, à droite pour visser et pour forer.',
      source: 'texte des étapes 5 et 7',
    },
    [{
      q: 'Quelle est la longueur des tiges ajoutées sur la Cubex\u00a0?',
      choix: ['5 pi', '10 pi', '20 pi'],
      bonne: 0,
      pourquoi: 'La Cubex MRI 5200 fore ici avec des tiges de 5 pi.',
      source: 'texte de l\'étape 6 ; PRO-OP-ITH-004 et PRO-OP-ITH-016',
    }, SECU_ITH.neutre],
    [{
      q: 'Au vissage de la nouvelle tige, qu\'est-ce qui se visse en premier\u00a0?',
      choix: ['La nouvelle tige sur le train de tiges', 'Le raccord de tête dans la nouvelle tige', 'Le marteau au bout de la nouvelle tige'],
      bonne: 1,
      pourquoi: 'Le saver sub (raccord de tête) d\'abord, puis la tige sur le train.',
      source: 'texte de l\'étape 7',
    }, SECU_ITH.visser],
    {
      q: 'Avant de reprendre le forage, que faut-il faire\u00a0?',
      choix: ['Ouvrir les tables', 'Fermer l\'air du marteau', 'Retirer le raccord de tête'],
      bonne: 0,
      pourquoi: 'Les tables ouvertes libèrent le train de tiges.',
      source: 'texte de l\'étape 8',
    },
  ],
};
