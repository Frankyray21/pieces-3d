// Registre de la page Simulation : les simulations 3D animées (un module par machine, chargé à la demande) et les
// simulateurs et jeux déjà publiés ailleurs. Lu par l'accueil (accueil.js) et par l'écran de simulation (ecran.js).
//   id → { charger, titre, image, resume, options? } ; options : { clé: libellé } (ex. compresseurs de la Cubex).
//   image : vignette tirée de la simulation elle-même (vignettes/<id>.webp, chemin relatif à la page ; refaite par
//   scripts/vignettes-simulation.mjs), aussi montrée par l'écran de chargement.
//   Champs de l'accueil : famille et modele (titre en deux lignes), lieu (décor de la simulation), accroche (une phrase),
//   reperes ([libellé, valeur], tirés du module de la machine : ETAPES, constantes, commentaires d'en-tête),
//   optionsAide ({ clé: précision sous l'interrupteur }), cat (catégorie choisie en tête de l'accueil : 'dd' ou 'ith').
//   accroche et reperes ne sont plus montrés par l'accueil (allégé à la demande de François, 2026-12-12).
//   coupe : la machine a une coupe du trou, l'accueil y mène d'un clic (« Coupe du trou » : le film, en grand).
//   objectif : [ce qu'on apprend, comment on le vérifie], écrit au chargement et dans l'aide (ecran.js).
import { fichier } from './outils.js';

export const MACHINES = {
  'stm-1500': {
    charger: () => import('./stm-1500.js'),
    titre: 'Foreuse au diamant STM-1500',
    objectif: ['l\'ordre des étapes pour forer une tige, et quand l\'aide-foreur peut entrer dans l\'enceinte', 'le quiz et le défi sécurité'],
    image: fichier('vignettes/stm-1500.webp'),
    cat: 'dd', famille: 'Foreuse au diamant', modele: 'STM-1500', lieu: 'Plancher de forage', coupe: true,
    accroche: 'Mât basculé à −30° : deux courses de l\'avance par tige, puis ajout de tige par l\'arrière de la broche.',
    // stm-1500.js : ETAPES (5), ROD_L (tige de 10 pi), TR_MIN (900)
    reperes: [['Cycle', '5 étapes'], ['Tige', '10 pi'], ['Broche', '900 tr/min']],
    resume: 'Forage au diamant (DD) sur le plancher de forage : mât basculé à −30°, broche à 900 tr/min, deux courses de l\'avance par tige de 10 pi, reprise de course, ajout de tige par l\'arrière de la broche, eau boueuse au collet.',
  },
  'dr1500-u': {
    charger: () => import('./dr1500.js'),
    titre: 'Foreuse au diamant DR1500-U',
    objectif: ['l\'ordre des étapes pour forer une tige, et quand l\'aide-foreur peut entrer dans l\'enceinte', 'le quiz et le défi sécurité'],
    image: fichier('vignettes/dr1500-u.webp'),
    cat: 'dd', famille: 'Foreuse au diamant', modele: 'DR1500-U', lieu: 'Plancher de forage', coupe: true,
    accroche: 'Tête XBH à 900 tr/min sur un mât basculé à −30° : deux courses de 60 po par tige, ajout par l\'arrière.',
    // dr1500.js : ETAPES (5), TABLE.travel (course de 60 po), ROD_L (tige de 10 pi)
    reperes: [['Cycle', '5 étapes'], ['Course', '60 po'], ['Tige', '10 pi']],
    resume: 'Forage au diamant (DD) sur le plancher de forage : DR Fabrication DR1500-U, mât basculé à −30°, tête XBH à 900 tr/min, deux courses de 60 po par tige de 10 pi, reprise de course, ajout de tige par l\'arrière, eau boueuse au collet.',
  },
  'cubex-mri-5200': {
    charger: () => import('./cubex-5200.js'),
    titre: 'Cubex MRI 5200 : forage ITH',
    objectif: ['l\'ordre des étapes pour forer et ajouter une tige, et quand s\'approcher du mât', 'le quiz'],
    image: fichier('vignettes/cubex-mri-5200.webp'),
    cat: 'ith', famille: 'Foreuse fond-de-trou (ITH)', modele: 'Cubex MRI 5200', lieu: 'Galerie de mine',
    accroche: 'Forage vers le bas : le marteau frappe au fond du trou, l\'air et l\'eau remontent les déblais au collet, puis une tige s\'ajoute.',
    // cubex-5200.js : ETAPES (8), L (tige de 5 pi), TR_MIN (40)
    reperes: [['Cycle', '8 étapes'], ['Tige', '5 pi'], ['Rotation', '40 tr/min*']],
    resume: 'Forage fond-de-trou vers le bas : rotation à 40 tr/min (* valeur non validée), frappe du marteau, déblais mouillés par l\'eau d\'injection au collet, soufflage, tables, dévissage du raccord de tête (saver sub) et ajout des tiges de 5 pi.',
    // option : compresseur R-55 et surcompresseur derrière la foreuse, la demande d'air suivant le forage
    options: { compresseurs: 'Avec les compresseurs (R-55 et surcompresseur)' },
    optionsAide: { compresseurs: 'Compresseur R-55 et surcompresseur derrière la foreuse' },
  },
};

export const AUTRES = [
  {
    // APK (Capacitor) : une adresse de dossier y ouvrirait l'accueil du catalogue, d'où le fichier explicite
    // carte : montré en grande carte comme les simulations 3D (François, 2026-12-12) ; vignette tirée du simulateur
    // (scénario « forer », vue Ensemble, interface masquée)
    titre: 'Simulateur d\'opérateur DU', image: fichier('vignettes/simulateur-du.webp'), lien: window.Capacitor ? '../simulateur-du/index.html' : '../simulateur-du/', bouton: 'Ouvrir le simulateur',
    carte: true, cat: 'ith', famille: 'Simulateur d\'opérateur', modele: 'Sandvik DU311', lieu: 'Galerie de mine',
    sorte: 'Simulateur', vignette: '../simulateur-du/icone-512.png',
    resume: 'Sandvik DU311 sur roues : console ERIS, déplacement, mise en place du mât et forage, avec scénarios guidés et démonstration. Utilisable sans réseau sous terre.',
  },
  {
    titre: 'Jeu Chantier Cubex ITH', image: '../equipment/cubex-mri-5200/vitrine.webp', lien: 'https://frankyray21.github.io/Chantier-Cubex-ITH/', bouton: 'Ouvrir le jeu', externe: true,
    cat: 'ith', sorte: 'Jeu', vignette: '../equipment/cubex-mri-5200/vitrine.webp',
    accroche: 'Jeu de formation SST : forage long-trou ITH avec la Cubex MRI 5200, d\'après la procédure PRO-OP-ITH-004.',
    resume: 'Jeu de formation SST : forage long-trou ITH avec la Cubex MRI 5200 (PRO-OP-ITH-004). Piloter la Cubex par ses commandes, ajouter et remonter les tiges.',
  },
];

// Catégories choisies en tête de l'accueil (forage au diamant ou fond-de-trou).
export const CATEGORIES = {
  dd: { sigle: 'DD', nom: 'Forage au diamant' },
  ith: { sigle: 'ITH', nom: 'Forage fond\u2011de\u2011trou' },
};
