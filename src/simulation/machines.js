// Registre de la page Simulation : les simulations 3D animées (un module par machine, chargé à la demande) et les
// simulateurs et jeux déjà publiés ailleurs. Lu par l'accueil (accueil.js) et par l'écran de simulation (ecran.js).
//   id → { charger, titre, image, resume, options? } ; options : { clé: libellé } (ex. compresseurs de la Cubex).
export const MACHINES = {
  'stm-1500': {
    charger: () => import('./stm-1500.js'),
    titre: 'Foreuse au diamant STM-1500',
    image: '../equipment/stm-1500/vitrine.webp',
    resume: 'Forage au diamant (DD) sur le plancher de forage : mât basculé à −30°, broche à 900 tr/min, deux courses de l\'avance par tige de 10 pi, reprise de course, ajout de tige par l\'arrière de la broche, eau boueuse au collet.',
  },
  'dr1500-u': {
    charger: () => import('./dr1500.js'),
    titre: 'Foreuse au diamant DR1500-U',
    image: '../equipment/dr1500-u/vitrine.webp',
    resume: 'Forage au diamant (DD) sur le plancher de forage : DR Fabrication DR1500-U, mât basculé à −30°, tête XBH à 900 tr/min, deux courses de 60 po par tige de 10 pi, reprise de course, ajout de tige par l\'arrière, eau boueuse au collet.',
  },
  'cubex-mri-5200': {
    charger: () => import('./cubex-5200.js'),
    titre: 'Cubex MRI 5200 : forage ITH',
    image: '../equipment/cubex-mri-5200/vitrine.webp',
    resume: 'Forage fond-de-trou vers le bas : rotation à 40 tr/min, frappe du marteau, poussière et éclats au collet, soufflage, tables, dévissage du saver sub et ajout des tiges de 5 pi.',
    // option : compresseur R-55 et surcompresseur derrière la foreuse, la demande d'air suivant le forage
    options: { compresseurs: 'Avec les compresseurs (R-55 et surcompresseur)' },
  },
};

export const AUTRES = [
  {
    titre: 'Simulateur d\'opérateur DU', image: '../equipment/du311-std/vitrine.webp', lien: '../simulateur-du/', bouton: 'Ouvrir le simulateur',
    resume: 'Sandvik DU311 sur roues : console ERIS, déplacement, mise en place du mât et forage, avec scénarios guidés et démonstration. Utilisable sans réseau sous terre.',
  },
  {
    titre: 'Jeu Chantier Cubex ITH', image: '../equipment/cubex-mri-5200/vitrine.webp', lien: 'https://frankyray21.github.io/Chantier-Cubex-ITH/', bouton: 'Ouvrir le jeu', externe: true,
    resume: 'Jeu de formation SST : forage long-trou ITH avec la Cubex MRI 5200 (PRO-OP-ITH-004). Piloter la Cubex par ses commandes, ajouter et remonter les tiges.',
  },
];
