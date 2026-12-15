// La vitrine de l'accueil : seulement les foreuses et leurs power packs ou compresseurs, rangés par
// secteur. Les outils à main, les formulaires et le matériel de la place de
// travail restent modélisés et joignables par leur adresse (#id.page) —
// d'autres applications y renvoient —, mais ne sont plus affichés ici.
export const SECTEURS = [
  {
    titre: 'Forage au diamant (DD)',
    ids: ['lp12-4845', 'dr1500-u', 'dr600-mu', 'stm-1500'],
  },
  {
    titre: 'Forage ITH',
    ids: [
      'cubex-mri-5200',
      'cubex-5200-cao',
      'cubex-mri-6200',
      'du311-std',
      'du311',
      'da201',
      'compresseur-r55',
      'surcompresseur-r55',
    ],
  },
];
