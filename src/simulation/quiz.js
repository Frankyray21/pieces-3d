// Quiz de fin d'étape : une question à choix multiples quand une étape se termine (réglage « Quiz à la fin des
// étapes »). Les réponses reprennent le texte des étapes de chaque machine (stm-1500.js, dr1500.js, cubex-5200.js)
// et, pour les foreuses au diamant, ce que montre la coupe du trou (coupe.js, vue « Tête » : tete-carottier.js).
//   QUIZ[id][i] = question ou liste de questions pour la fin de l'étape i ; ecran.js en pose une à la fois, dans un
//   ordre mélangé, sans en répéter une avant d'avoir posé toutes celles de l'étape.
//   question = { q, choix: [3 réponses], bonne: indice, pourquoi, aValider? }
// Objectif de la Simulation : la formation axée santé-sécurité. Chaque question ajoutée donne sa source en commentaire
// (consigne écrite de François, texte déjà dans l'app, vidéo Fordia reprise dans la coupe). Une question dont la bonne
// réponse ne vient pas d'une de ces sources porte « aValider: true » (« à valider » par le formateur) : la carte le
// dit après la réponse. Aucun chiffre ajouté.

const DD_COMMUN = {
  reprise: {
    q: 'Pendant la reprise de course, qu\'est-ce qui retient le train de tiges\u00a0?',
    choix: ['Le mandrin', 'Le serre-tiges', 'L\'émerillon'],
    bonne: 1,
    pourquoi: 'Le serre-tiges se ferme sur la tige ; le mandrin s\'ouvre pour que la tête puisse reculer le long de la tige.',
  },
  course2: {
    q: 'Dans la coupe du trou, pourquoi le tube intérieur ne tourne-t-il pas avec les tiges\u00a0?',
    choix: ['Il est vissé au roc', 'Les roulements de sa tête le laissent immobile', 'La rotation est arrêtée pendant le forage'],
    bonne: 1,
    pourquoi: 'Le tube extérieur et la couronne tournent ; les roulements de la tête laissent le tube intérieur immobile pour ne pas briser ni user la carotte.',
  },
  ajout: {
    q: 'Une passe de 3,05 m donne 2,90 m de carotte. Quelle est la récupération\u00a0?',
    choix: ['Environ 95 %', 'Environ 105 %', 'Environ 85 %'],
    bonne: 0,
    pourquoi: 'Récupération = carotte récupérée ÷ longueur forée × 100 : 2,90 ÷ 3,05 × 100 ≈ 95 %.',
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
    choix: ['Il lui dit : « Sors de l\'enceinte et ferme la porte. »', 'Il démarre lentement pour l\'avertir', 'Il démarre : l\'aide-foreur sortira en entendant la rotation'],
    bonne: 0,
    pourquoi: 'Personne dans l\'enceinte quand une fonction hydraulique marche. Le foreur fait signe à l\'aide-foreur et lui dit de sortir et de fermer la porte ; il ne démarre rien avant.',
  },
  // source : bandeau de consigne et repère « Porte de l'enceinte » de l'app ; consigne de François (2026-12-16)
  voyant: {
    q: 'Que veut dire le voyant vert de la porte de l\'enceinte\u00a0?',
    choix: ['Porte fermée et verrouillée : les fonctions hydrauliques sont permises', 'La rotation tourne : on peut entrer sans danger', 'La porte peut rester ouverte'],
    bonne: 0,
    pourquoi: 'Porte fermée, son verrou entre dans le boîtier d\'interverrouillage : voyant vert, tout le monde est dehors, le foreur peut actionner la fonction. Verrou tiré ou porte ouverte : voyant rouge, rien ne marche.',
  },
  // source : app (le foreur suit l'aide-foreur des yeux, regarde le voyant passer au vert, alors seulement il démarre)
  quandDemarrer: {
    q: 'Le foreur a dit à l\'aide-foreur de sortir. Quand peut-il démarrer la rotation\u00a0?',
    choix: ['Quand la porte est fermée et verrouillée (voyant vert)', 'Dès que l\'aide-foreur marche vers la porte', 'Dès qu\'il a fini de parler'],
    bonne: 0,
    pourquoi: 'Le foreur suit l\'aide-foreur des yeux : il sort, ferme la porte et pousse le verrou. Le voyant passe au vert ; alors seulement le foreur actionne la fonction.',
  },
  // source : correction de François (2026-12-18) : boîtier jaune suspendu à la paroi ; consigne du 2026-12-16 (1,5 m)
  deadMan: {
    q: 'Où est le dead man sur la place de forage\u00a0?',
    choix: ['Le boîtier jaune suspendu à la paroi, à plus de 1,5 m de la foreuse', 'Sur la foreuse, à côté du mandrin', 'Sur la console du foreur, hors de l\'enceinte'],
    bonne: 0,
    pourquoi: 'Le dead man est le boîtier jaune suspendu au treillis de la paroi, avec son câble enroulé, à plus de 1,5 m de la foreuse. Ce n\'est pas une pièce de la foreuse.',
  },
  // source : consigne de François (2026-12-16) ; bandeau « voyant rouge » de l'app (STM et DR)
  porteOuverte: {
    q: 'La porte de l\'enceinte est ouverte (voyant rouge). Qu\'est-ce qui peut marcher sur la foreuse\u00a0?',
    choix: ['Rien : aucune fonction hydraulique (rotation, avance, mandrin, serre-tiges, tête…)', 'Seulement le mandrin et le serre-tiges', 'Tout, si le foreur va lentement'],
    bonne: 0,
    pourquoi: 'Porte ouverte ou verrou tiré : voyant rouge, aucune fonction hydraulique ne marche. Pour qu\'une fonction marche : tout le monde dehors et porte fermée, ou l\'aide-foreur tient le dead man.',
  },
  // à valider : la distance (plus de 1,5 m) vient de la consigne de François, la raison donnée ici est déduite
  pourquoiLoin: {
    q: 'Pourquoi le dead man est-il à plus de 1,5 m de la foreuse\u00a0?',
    choix: ['Pour que celui qui le tient reste loin des pièces qui tournent et qui bougent', 'Pour que le foreur le voie mieux de la console', 'Pour le garder au sec'],
    bonne: 0,
    pourquoi: 'Le dead man permet de rester dans l\'enceinte pendant qu\'une fonction marche, mais loin de la foreuse : celui qui le tient ne peut pas être près de la tige, du mandrin ou de la tête.',
    aValider: true,
  },
  // source : consigne de François (2026-12-16) : pendant la remontée au câble, l'aide-foreur sort et ferme la porte
  cable: {
    q: 'Le treuil remonte le tube intérieur (inner tube) au bout du câble (wireline). Où est l\'aide-foreur\u00a0?',
    choix: ['Dehors, porte fermée et verrouillée', 'Près de la tête, pour guider le câble', 'Dans l\'enceinte, porte ouverte, pour sortir vite'],
    bonne: 0,
    pourquoi: 'Le treuil est une fonction hydraulique : pendant la remontée au câble, l\'aide-foreur sort de l\'enceinte et ferme la porte. Il entre seulement quand le treuil est arrêté.',
  },
  // source : bandeaux de l'app (STM, étape 5) : « attendre que tout soit arrêté (rotation, treuil) » ; verrou tiré,
  // voyant rouge ; enceinte.js
  entrer: {
    q: 'Le treuil est arrêté, le tube plein est sorti. Comment l\'aide-foreur entre-t-il dans l\'enceinte\u00a0?',
    choix: ['Tout arrêté, il tire le verrou (voyant rouge), puis ouvre la porte', 'Il ouvre la porte pendant que le treuil finit de tourner', 'Il laisse le verrou engagé pour que le foreur puisse continuer'],
    bonne: 0,
    pourquoi: 'On entre seulement quand tout est arrêté (rotation, treuil). Verrou tiré, voyant rouge : plus aucune fonction hydraulique ne peut marcher pendant qu\'il est dans l\'enceinte.',
  },
};

// ---------------------------------------------------------------- carottier vu dans la coupe du trou
// Textes de la coupe (coupe.js : chapitres de la Séquence, d'après la vidéo Fordia « Core barrel ») et de la vue
// « Tête » (tete-carottier.js : leçons et moments de la remontée).
const CAROTTIER = {
  // source : vue « Tête », leçon des verrous ; Séquence, chapitre « Les verrous tiennent le tube en place » (Fordia 3:03)
  verrous: {
    q: 'Dans la coupe du trou, à quoi servent les verrous (latches) de la tête pendant le forage\u00a0?',
    choix: ['Ils empêchent le tube intérieur de remonter dans les tiges', 'Ils font tourner le tube intérieur avec les tiges', 'Ils cassent la carotte à la fin de la passe'],
    bonne: 0,
    pourquoi: 'Poussés par le piston (latch piston) et son ressort, les verrous (latches) sont ouverts sous le bout du raccord de verrouillage (locking coupling) : le tube intérieur (inner tube) ne peut pas remonter dans les tiges en forant.',
  },
  // source : vue « Tête », tube vide qui arrive puis se verrouille (Fordia 3:03)
  raccord: {
    q: 'Le tube vide arrive au fond. Sous quelle pièce ses verrous (latches) s\'ouvrent-ils pour le tenir\u00a0?',
    choix: ['Le raccord de verrouillage (locking coupling)', 'La couronne (bit)', 'L\'arrache-carotte (core lifter)'],
    bonne: 0,
    pourquoi: 'Les verrous frottent d\'abord contre l\'intérieur des tiges et du raccord de verrouillage ; ils s\'ouvrent sous son bout, poussés par le piston : le tube est verrouillé. Mal verrouillé, il remonterait dans les tiges en forant.',
  },
  // source : vue « Tête », leçon de la bague d'appui (Fordia 2:51) ; texte de la remontée (la bague reste en place)
  bague: {
    q: 'Dans la coupe du trou, qu\'est-ce qui porte le tube intérieur (inner tube) au fond\u00a0?',
    choix: ['L\'épaulement de la tête, posé sur la bague d\'appui (landing ring)', 'Les verrous (latches), accrochés à la paroi du trou', 'La carotte (core), sous le tube'],
    bonne: 0,
    pourquoi: 'L\'épaulement d\'appui (landing shoulder) de la tête repose sur la bague d\'appui (landing ring), au haut du tube extérieur (outer tube). La bague reste en place quand le tube plein remonte, prête pour le tube vide.',
  },
  // source : vue « Tête », leçon du chemin de l'eau (Fordia 0:35) ; texte de la coupe (l'eau circule)
  eau: {
    q: 'Dans le carottier, par où passe l\'eau de forage pour aller à la couronne (bit)\u00a0?',
    choix: ['Elle traverse la tête, puis descend entre le tube intérieur et le tube extérieur', 'Elle descend dans le tube intérieur, avec la carotte', 'Elle descend entre le tube extérieur et la paroi du trou'],
    bonne: 0,
    pourquoi: 'L\'eau (drilling fluid) entre dans la tête par les fenêtres des verrous, sort sous la bague d\'appui (landing ring), puis descend entre les deux tubes jusqu\'à la couronne. Elle la refroidit et remonte la boue (sludge) le long de la paroi.',
  },
  // source : vue « Tête », leçon de l'écart (Fordia 0:45 et 0:52)
  ecart: {
    q: 'Qu\'est-ce qui règle l\'écart du tube intérieur (inner tube gap) dans la couronne\u00a0?',
    choix: ['Le vissage de la broche (spindle), bloquée par le contre-écrou (lock nut)', 'La pression d\'eau de la pompe', 'La vitesse de rotation'],
    bonne: 0,
    pourquoi: 'La broche (spindle), vissée dans le corps inférieur de la tête et bloquée par le contre-écrou (lock nut), porte le tube intérieur : son vissage règle l\'écart au fond, dans la couronne.',
  },
  // source : vue « Tête », leçon de l'écart (« roc tendre ou friable : écart plus petit, sinon l'eau lave la carotte »)
  ecartTendre: {
    q: 'Dans un roc tendre ou friable, comment règle-t-on l\'écart du tube intérieur (inner tube gap)\u00a0?',
    choix: ['Plus petit, sinon l\'eau lave la carotte', 'Plus grand, pour laisser passer plus d\'eau', 'Comme dans le roc dur : ça ne change rien'],
    bonne: 0,
    pourquoi: 'Roc tendre ou friable : écart plus petit. Sinon l\'eau lave la carotte (core) avant qu\'elle entre dans le tube intérieur.',
  },
  // source : vue « Tête », tube plein ; Séquence, chapitre « Tube plein : la soupape ferme, la pression monte » (Fordia 1:03)
  plein: {
    q: 'En fin de passe, la pression d\'eau monte au manomètre. Que veut dire ce signal\u00a0?',
    choix: ['Le tube intérieur est plein : les soupapes ferment, il faut arrêter la passe', 'L\'eau est coupée', 'Il faut tourner plus vite'],
    bonne: 0,
    pourquoi: 'Tube plein : la carotte pousse le tube intérieur vers le haut, les soupapes d\'arrêt (shut-off valves) gonflent et bouchent le passage de l\'eau. La pression monte : signal d\'arrêter la passe (run) et de changer le tube.',
  },
  // à valider : le rôle de l'alésoir n'est écrit ni dans l'app ni dans une consigne de François (le catalogue ne
  // décrit que sa forme : bandes diamantées, entre la couronne et le tube extérieur)
  alesoir: {
    q: 'Dans la coupe du trou, à quoi sert l\'alésoir (reaming shell), entre la couronne et le tube extérieur\u00a0?',
    choix: ['Il garde le trou à son diamètre et guide le carottier', 'Il casse la carotte en fin de passe', 'Il retient le tube intérieur au fond'],
    bonne: 0,
    pourquoi: 'Ses bandes diamantées frottent la paroi : il garde le trou au bon diamètre pendant que la couronne s\'use et il guide le carottier.',
    aValider: true,
  },
  // source : Séquence, chapitre « L'arrache-carotte casse la carotte » (Fordia 1:16 et 1:23)
  arrache: {
    q: 'Fin de passe : on lève les tiges. Quelle pièce serre la carotte (core) et la casse au fond\u00a0?',
    choix: ['L\'arrache-carotte (core lifter)', 'Le overshot', 'Les verrous (latches)'],
    bonne: 0,
    pourquoi: 'L\'arrache-carotte (core lifter), une bague fendue dans son boîtier (core lifter case) au bas du tube intérieur, serre la carotte quand les tiges montent et la casse au fond. La carotte reste dans le tube intérieur.',
  },
  // source : vue « Tête », overshot qui accroche la lance ; repère « Overshot » de la STM-1500 (Fordia 2:09)
  overshot: {
    q: 'Au fond des tiges, comment le overshot accroche-t-il la tête du tube intérieur\u00a0?',
    choix: ['Ses cliquets (lifting dogs) se referment sous la lance (spearhead)', 'Il se visse sur le tube intérieur', 'Il pousse la tête jusqu\'à la couronne'],
    bonne: 0,
    pourquoi: 'Au bout du câble (wireline), les cliquets de levage (lifting dogs) du overshot glissent sur le cône de la lance (spearhead), s\'écartent, puis se referment sous sa tête. Le treuil peut alors remonter le tube.',
  },
  // source : vue « Tête », le câble tire la lance ; Séquence, chapitre « Les verrous se replient » (Fordia 2:09)
  replient: {
    q: 'Le câble tire sur la lance (spearhead). Qu\'arrive-t-il aux verrous (latches)\u00a0?',
    choix: ['Ils se replient : la tête est libérée du raccord de verrouillage', 'Ils restent ouverts : la tête reste au fond', 'Ils s\'ouvrent plus pour serrer la carotte'],
    bonne: 0,
    pourquoi: 'La base de lance et la douille de rétraction (latch retracting case) montent et replient les verrous, qui repoussent le piston. Libérée du raccord de verrouillage (locking coupling), la tête quitte la bague d\'appui (landing ring).',
  },
  // source : texte de l'étape 5 de la STM-1500 (« L'eau pousse le tube vide au fond ») ; Séquence, chapitre « Le tube
  // vide est pompé jusqu'au fond » (Fordia 2:45)
  pompe: {
    q: 'Comment le tube intérieur vide descend-il jusqu\'au fond du trou\u00a0?',
    choix: ['L\'eau de la pompe le pousse comme un piston (pumping in)', 'Le overshot le descend au bout du câble', 'Le foreur le pousse avec la nouvelle tige'],
    bonne: 0,
    pourquoi: 'La pompe pousse le tube vide dans les tiges : la bille (ball) est posée sur la bague indicatrice, l\'eau ne traverse pas la tête, elle la pousse comme un piston jusqu\'au fond.',
  },
  // source : vue « Tête », tube posé ; Séquence, chapitre « Posé : le coup de pression de l'indicateur » (Fordia 2:51 et 3:13)
  pose: {
    q: 'Le tube vide arrive au fond. Comment le foreur sait-il qu\'il est posé\u00a0?',
    choix: ['Coup de pression : elle monte, puis retombe quand la bille passe la bague indicatrice', 'Il l\'entend frapper la couronne', 'Il attend toujours le même temps'],
    bonne: 0,
    pourquoi: 'Posé, l\'épaulement touche la bague d\'appui (landing ring) et ferme le passage autour de la tête : la pression monte jusqu\'à ce que la bille (ball) force la bague indicatrice (landing indicator bushing) et passe dessous ; elle retombe. Ce coup de pression dit au foreur que le tube est posé.',
  },
};

export const QUIZ = {
  'stm-1500': [
    [{
      q: 'À la mise en marche, par où passe l\'eau de forage pour aller à la couronne\u00a0?',
      choix: ['Par l\'émerillon et l\'intérieur des tiges', 'Par l\'extérieur des tiges, le long de la paroi', 'Par le serre-tiges'],
      bonne: 0,
      pourquoi: 'L\'eau entre par l\'émerillon, descend dans les tiges jusqu\'à la couronne diamantée, puis remonte au collet le long de la paroi, chargée de boue.',
    }, SECU.quiSort, SECU.voyant, SECU.quandDemarrer, SECU.deadMan],
    [{
      q: 'Pendant la 1re course, quelle pièce serre la tige et la fait tourner\u00a0?',
      choix: ['Le serre-tiges', 'Le mandrin Boyles', 'La plaque de pied'],
      bonne: 1,
      pourquoi: 'Le mandrin, à l\'arrière de la tête, serre la tige et l\'entraîne avec la broche. Le serre-tiges reste ouvert pendant le forage.',
    }, CAROTTIER.verrous, CAROTTIER.bague, CAROTTIER.eau],
    [DD_COMMUN.reprise, SECU.porteOuverte, SECU.pourquoiLoin],
    [DD_COMMUN.course2, CAROTTIER.ecart, CAROTTIER.ecartTendre, CAROTTIER.plein, CAROTTIER.alesoir],
    [DD_COMMUN.ajout, SECU.cable, SECU.entrer, CAROTTIER.arrache, CAROTTIER.overshot, CAROTTIER.replient, CAROTTIER.raccord,
      CAROTTIER.pompe, CAROTTIER.pose],
  ],
  'dr1500-u': [
    [{
      q: 'À quelle vitesse tourne la tête XBH pendant le forage dans cette simulation\u00a0?',
      choix: ['40 tr/min', '900 tr/min', '3 000 tr/min'],
      bonne: 1,
      pourquoi: 'La tête monte à 900 tr/min. 40 tr/min, c\'est la rotation de la Cubex en forage fond-de-trou (valeur non validée).',
    }, SECU.quiSort, SECU.voyant, SECU.quandDemarrer, SECU.deadMan],
    [{
      q: 'Quelle est la course de l\'avance de la DR1500-U\u00a0?',
      choix: ['60 po (1 524 mm)', '10 pi (3 048 mm)', '30 po (762 mm)'],
      bonne: 0,
      pourquoi: 'La table avance de 60 po ; il faut donc deux courses pour forer une tige de 10 pi.',
    }, CAROTTIER.verrous, CAROTTIER.bague, CAROTTIER.eau],
    [DD_COMMUN.reprise, SECU.porteOuverte, SECU.pourquoiLoin],
    [DD_COMMUN.course2, CAROTTIER.ecart, CAROTTIER.ecartTendre, CAROTTIER.plein, CAROTTIER.alesoir],
    // la coupe de la DR montre aussi la fin de passe et la remontée au câble pendant l'ajout de tige (fond().retrait)
    [DD_COMMUN.ajout, CAROTTIER.arrache, CAROTTIER.overshot, CAROTTIER.replient, CAROTTIER.raccord, CAROTTIER.pose],
  ],
  'cubex-mri-5200': [
    {
      q: 'Qu\'est-ce qui fait frapper le marteau fond-de-trou\u00a0?',
      choix: ['L\'eau de forage', 'L\'air comprimé du surcompresseur', 'Le moteur de rotation'],
      bonne: 1,
      pourquoi: 'L\'air comprimé (350 psi du surcompresseur) fait frapper le marteau au fond du trou.',
    },
    [{
      q: 'Pendant le forage ITH, qu\'est-ce qui remonte les déblais jusqu\'au collet\u00a0?',
      choix: ['L\'air d\'échappement du marteau', 'La rotation des tiges', 'Rien : ils restent au fond'],
      bonne: 0,
      pourquoi: 'L\'air d\'échappement du marteau remonte la poussière et les éclats le long des tiges jusqu\'au collet.',
    }, {
      // source : manuel de la Cubex, F18 réf. 6 (water swivel) et F12 (pompe à eau) ; étiquette « Émerillon à eau » de l'app
      q: 'Sur la Cubex, par où l\'eau entre-t-elle dans le train de tiges qui tourne\u00a0?',
      choix: ['Par l\'émerillon à eau (water swivel) de la tête', 'Par les tables', 'Par le collet du trou'],
      bonne: 0,
      pourquoi: 'L\'émerillon à eau (water swivel), monté sur la tête de rotation, fait entrer l\'eau de la pompe dans les tiges qui tournent ; elle se mêle à l\'air du marteau.',
    }, {
      // source : texte de l'étape « Forage » et de l'étiquette « Émerillon à eau » ; rôle de l'eau (abattre la
      // poussière) : non écrit au manuel, à valider
      q: 'Pourquoi mêle-t-on de l\'eau à l\'air pendant le forage ITH\u00a0?',
      choix: ['Pour refroidir le moteur électrique', 'Pour mouiller les déblais et abattre la poussière au collet', 'Pour faire tourner le marteau'],
      bonne: 1,
      pourquoi: 'L\'eau mouille les déblais qui sortent au collet : il y a beaucoup moins de poussière de roc dans l\'air de la galerie.',
      aValider: true,
    }],
    {
      q: 'Pourquoi souffle-t-on avant d\'ajouter une tige\u00a0?',
      choix: ['Pour refroidir le moteur', 'Pour nettoyer le fond du trou', 'Pour serrer les tables'],
      bonne: 1,
      pourquoi: 'La tête remonte un peu, la frappe cesse et l\'air nettoie le fond du trou avant l\'ajout de tige.',
    },
    [{
      q: 'Quand on ferme les tables, que prennent les plaques de retenue (slip plates)\u00a0?',
      choix: ['Le raccord de tête (saver sub)', 'Les méplats de la tige sous le joint', 'Le marteau'],
      bonne: 1,
      pourquoi: 'Les plaques de retenue (slip plates) prennent les méplats de la tige sous le joint, pour la retenir pendant le dévissage.',
    }, {
      // source : étiquette « Vérins des tables » (manuel F15 réf. 20, CYL-0019)
      q: 'Qu\'est-ce qui ouvre et referme les tables de la Cubex\u00a0?',
      choix: ['La tête de rotation', 'Les vérins des tables', 'L\'air du marteau'],
      bonne: 1,
      pourquoi: 'Deux vérins hydrauliques (tab cylinders, manuel F15) ouvrent et referment les tables.',
    }],
    {
      q: 'Dans quel sens tourne la tête pour dévisser le raccord de tête (saver sub)\u00a0?',
      choix: ['À droite', 'À gauche', 'Elle ne tourne pas'],
      bonne: 1,
      pourquoi: 'La tête tourne à gauche pour dévisser ; elle tourne à droite pour visser et pour forer.',
    },
    {
      q: 'Quelle est la longueur des tiges ajoutées sur la Cubex\u00a0?',
      choix: ['5 pi', '10 pi', '20 pi'],
      bonne: 0,
      pourquoi: 'La Cubex MRI 5200 utilise ici des tiges de 5 pi.',
    },
    {
      q: 'Quand la nouvelle tige est vissée, qu\'est-ce qui se visse en premier\u00a0?',
      choix: ['La tige sur le train', 'Le raccord de tête (saver sub) dans la nouvelle tige', 'Le marteau sur la tige'],
      bonne: 1,
      pourquoi: 'Le raccord de tête (saver sub) se visse d\'abord dans la nouvelle tige, puis la nouvelle tige se visse sur le train.',
    },
    {
      q: 'Avant de reprendre le forage, que faut-il faire\u00a0?',
      choix: ['Ouvrir les tables', 'Fermer l\'air', 'Retirer le raccord de tête (saver sub)'],
      bonne: 0,
      pourquoi: 'Les tables s\'ouvrent pour libérer le train ; le forage peut alors reprendre.',
    },
  ],
};
