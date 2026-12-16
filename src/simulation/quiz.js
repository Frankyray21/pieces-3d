// Quiz de fin d'étape : une question à choix multiples quand une étape se termine (réglage « Quiz à la fin des
// étapes »). Les réponses reprennent le texte des étapes de chaque machine (stm-1500.js, dr1500.js, cubex-5200.js)
// et, pour les foreuses au diamant, ce que montre la coupe du trou (coupe.js).
//   QUIZ[id][i] = { q, choix: [3 réponses], bonne: indice, pourquoi } pour la fin de l'étape i.

const DD_COMMUN = {
  reprise: {
    q: 'Pendant la reprise de course, qu\'est-ce qui retient le train de tiges ?',
    choix: ['Le mandrin', 'Le serre-tiges', 'L\'émerillon'],
    bonne: 1,
    pourquoi: 'Le serre-tiges se ferme sur la tige ; le mandrin s\'ouvre pour que la tête puisse reculer le long de la tige.',
  },
  course2: {
    q: 'Dans la coupe du trou, pourquoi le tube intérieur ne tourne-t-il pas avec les tiges ?',
    choix: ['Il est vissé au roc', 'Les roulements de sa tête le laissent immobile', 'La rotation est arrêtée pendant le forage'],
    bonne: 1,
    pourquoi: 'Le tube extérieur et la couronne tournent ; les roulements de la tête laissent le tube intérieur immobile pour ne pas briser ni user la carotte.',
  },
  ajout: {
    q: 'Une passe de 3,05 m donne 2,90 m de carotte. Quelle est la récupération ?',
    choix: ['Environ 95 %', 'Environ 105 %', 'Environ 85 %'],
    bonne: 0,
    pourquoi: 'Récupération = carotte récupérée ÷ longueur forée × 100 : 2,90 ÷ 3,05 × 100 ≈ 95 %.',
  },
};

export const QUIZ = {
  'stm-1500': [
    {
      q: 'À la mise en marche, par où passe l\'eau de forage pour aller à la couronne ?',
      choix: ['Par l\'émerillon et l\'intérieur des tiges', 'Par l\'extérieur des tiges, le long de la paroi', 'Par le serre-tiges'],
      bonne: 0,
      pourquoi: 'L\'eau entre par l\'émerillon, descend dans les tiges jusqu\'à la couronne diamantée, puis remonte au collet le long de la paroi, chargée de boue.',
    },
    {
      q: 'Pendant la 1re course, quelle pièce serre la tige et la fait tourner ?',
      choix: ['Le serre-tiges', 'Le mandrin Boyles', 'La plaque de pied'],
      bonne: 1,
      pourquoi: 'Le mandrin, à l\'arrière de la tête, serre la tige et l\'entraîne avec la broche. Le serre-tiges reste ouvert pendant le forage.',
    },
    DD_COMMUN.reprise,
    DD_COMMUN.course2,
    DD_COMMUN.ajout,
  ],
  'dr1500-u': [
    {
      q: 'À quelle vitesse tourne la tête XBH pendant le forage dans cette simulation ?',
      choix: ['40 tr/min', '900 tr/min', '3 000 tr/min'],
      bonne: 1,
      pourquoi: 'La tête monte à 900 tr/min. 40 tr/min, c\'est la rotation de la Cubex en forage fond-de-trou (valeur non validée).',
    },
    {
      q: 'Quelle est la course de l\'avance de la DR1500-U ?',
      choix: ['60 po (1 524 mm)', '10 pi (3 048 mm)', '30 po (762 mm)'],
      bonne: 0,
      pourquoi: 'La table avance de 60 po ; il faut donc deux courses pour forer une tige de 10 pi.',
    },
    DD_COMMUN.reprise,
    DD_COMMUN.course2,
    DD_COMMUN.ajout,
  ],
  'cubex-mri-5200': [
    {
      q: 'Qu\'est-ce qui fait frapper le marteau fond-de-trou ?',
      choix: ['L\'eau de forage', 'L\'air comprimé du surcompresseur', 'Le moteur de rotation'],
      bonne: 1,
      pourquoi: 'L\'air comprimé (350 psi du surcompresseur) fait frapper le marteau au fond du trou.',
    },
    {
      q: 'Pendant le forage ITH, qu\'est-ce qui remonte les déblais jusqu\'au collet ?',
      choix: ['L\'air d\'échappement du marteau', 'La rotation des tiges', 'Rien : ils restent au fond'],
      bonne: 0,
      pourquoi: 'L\'air d\'échappement du marteau remonte la poussière et les éclats le long des tiges jusqu\'au collet.',
    },
    {
      q: 'Pourquoi souffle-t-on avant d\'ajouter une tige ?',
      choix: ['Pour refroidir le moteur', 'Pour nettoyer le fond du trou', 'Pour serrer les tables'],
      bonne: 1,
      pourquoi: 'La tête remonte un peu, la frappe cesse et l\'air nettoie le fond du trou avant l\'ajout de tige.',
    },
    {
      q: 'Quand on ferme les tables, que prennent les slip plates ?',
      choix: ['Le saver sub', 'Les méplats de la tige sous le joint', 'Le marteau'],
      bonne: 1,
      pourquoi: 'Les slip plates prennent les méplats de la tige sous le joint, pour la retenir pendant le dévissage.',
    },
    {
      q: 'Dans quel sens tourne la tête pour dévisser le saver sub ?',
      choix: ['À droite', 'À gauche', 'Elle ne tourne pas'],
      bonne: 1,
      pourquoi: 'La tête tourne à gauche pour dévisser ; elle tourne à droite pour visser et pour forer.',
    },
    {
      q: 'Quelle est la longueur des tiges ajoutées sur la Cubex ?',
      choix: ['5 pi', '10 pi', '20 pi'],
      bonne: 0,
      pourquoi: 'La Cubex MRI 5200 utilise ici des tiges de 5 pi.',
    },
    {
      q: 'Quand la nouvelle tige est vissée, qu\'est-ce qui se visse en premier ?',
      choix: ['La tige sur le train', 'Le saver sub dans la nouvelle tige', 'Le marteau sur la tige'],
      bonne: 1,
      pourquoi: 'Le saver sub se visse d\'abord dans la nouvelle tige, puis la nouvelle tige se visse sur le train.',
    },
    {
      q: 'Avant de reprendre le forage, que faut-il faire ?',
      choix: ['Ouvrir les tables', 'Fermer l\'air', 'Retirer le saver sub'],
      bonne: 0,
      pourquoi: 'Les tables s\'ouvrent pour libérer le train ; le forage peut alors reprendre.',
    },
  ],
};
