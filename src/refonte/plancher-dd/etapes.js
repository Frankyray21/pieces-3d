// Montage par étapes de la vue d'ensemble : titres, textes, pages et caméras de la procédure, notes posées dans la 3D.
// Textes repris mot pour mot de la version précédente du catalogue (contrat du panneau « Montage »).
import { L, W, SEC, B66, DECK, P8, MADRIERS, APPUIS, SOUTIENS, CREUX, HAUTE, MARCHE, SERREE, planche, pose1 } from './plan.js';

/** Niveau au laser : place de la lentille, section 1 (étapes 2 et 3) puis section 2 (étapes 9 et 10). */
export const LASERS = [[0.42, 0.3, -1.85], [L + 0.55, 0.003, -1.5]];

export const ETAPES = [
  { n: 0, cam: { pos: [3.4, 1.65, 0.9], tgt: [-0.95, 1.5, 0.1] }, page: 'P02', title: 'Inspection des lieux par le superviseur', text: 'Plancher exempt de débris, plat, fonds de trous trouvés et marqués.' },
  { n: 1, cam: { pos: [-2.6, 2.0, 0.9], tgt: [3.2, -0.15, -2.35] }, page: 'P02', title: 'Marquer la position du plancher', text: "Avec le plan de forage, tracer à la peinture la ligne de référence du plancher (16 × 32 pi)." },
  { n: 2, cam: { pos: [-1.9, 1.45, 1.4], tgt: [0.9, -0.05, -1.7] }, page: 'P03', title: 'Trouver le point le plus haut', text: 'Niveau au laser Bosch : le premier madrier repose directement sur le sol au point le plus haut.' },
  { n: 3, cam: { pos: [SEC / 2 + 4.0, 3.1, 5.8], tgt: [SEC / 2, -0.05, -0.2] }, page: 'P03', title: 'Placer la structure de base', text: 'Madriers 6 × 6 le long de la galerie, les planches 3 × 8 en travers, dans le sens contraire du forage.' },
  { n: 4, cam: { pos: [SEC / 2 + 2.6, 4.2, 4.6], tgt: [SEC / 2, -0.05, 0] }, page: 'P04', title: 'Cadrage 16 × 16 pi', text: 'Premier madrier sur la ligne de peinture, un 6 × 6 à 16 pi, les autres à environ 32 po centre.' },
  { n: 5, cam: { pos: [SEC * 0.78, 0.75, 4.1], tgt: [SEC * 0.42, -0.02, 0.6] }, page: 'P05', title: 'Mettre de niveau', text: 'Niveau de 48 po sur un 3 × 8 de 8 pi ; blocages 3 × 8 ou 6 × 6 et coins de bois, au moins 6 par madrier, et blocage de jonction pour la section suivante.' },
  { n: 6, cam: { pos: [-1.9, 3.5, 4.6], tgt: [SEC * 0.62, 0, 0] }, page: 'P07', title: 'Couvrir en 3 × 8', text: 'Planches 3 × 8 dans le sens contraire des 6 × 6, la première vissée avec des tire-fonds à chaque extrémité ; avancer sur la surface déjà couverte, sans enjamber les 6 × 6.' },
  { n: 7, cam: { pos: [SEC + 1.15, 1.35, 0.95], tgt: [SEC - 1.4, 0.15, -1.0] }, page: 'P08', title: 'Resserrer les planches', text: 'À environ 50 % : coins de bois enfoncés pour mettre les planches en tension, puis visser la planche devant les coins.' },
  { n: 8, cam: { pos: [SEC + 1.8, 1.6, 3.4], tgt: [SEC - 0.3, 0.1, 0.3] }, page: 'P09', title: 'Laisser deux planches libres', text: 'À la jonction, au centre du plancher : espace pour commencer la structure de la section 2 ; à la fin, visser pour joindre les sections.' },
  { n: 9, cam: { pos: [L + 1.7, 0.6, 4.1], tgt: [L - 1.6, -0.25, 1.0] }, page: 'P09', title: 'Section 2 : hauteur au laser', text: 'Le faisceau du laser donne la hauteur à soutenir sous les 6 × 6.' },
  { n: 10, cam: { pos: [SEC * 1.5 + 4.6, 2.2, 5.6], tgt: [SEC * 1.5, -0.25, 0] }, page: 'P10', title: 'Section 2 : madrier guide et soutiens', text: 'Madrier guide à 16 pi de la section 1 ; soutiens 6 × 6 de 16 pi dans le sens contraire quand la hauteur le permet.' },
  { n: 11, cam: { pos: [SEC * 1.5 + 4.6, 2.7, 5.6], tgt: [SEC * 1.5, -0.2, 0] }, page: 'P12', title: 'Section 2 : madriers et blocages', text: 'Madriers dans le prolongement de ceux de la section 1, à environ 32 po centre ; soutiens alignés sous les croisements, cages de bois dans les cas spéciaux.' },
  { n: 12, cam: { pos: [L + 3.0, 3.4, 4.8], tgt: [SEC * 1.45, 0, 0] }, page: 'P13', title: 'Couvrir la section 2', text: 'Répéter les étapes 6 et 7.' },
  { n: 13, cam: { pos: [4.6, 0.8, 3.9], tgt: [6.4, 0.16, 2.44] }, page: 'P13', title: 'Couper au ras', text: "Aucun 6 × 6 ni 3 × 8 ne dépasse : bouts coupés carrés au ras du plancher." },
  { n: 14, cam: { pos: [L + 3.4, 1.45, 2.15], tgt: [L + 0.3, 0.02, 0.96] }, page: 'P14', title: 'Marches', text: 'Plancher plus haut que 12 po : marches de 16 po de profondeur, 36 à 60 po de large, 12 po de haut au plus.' },
  { n: 15, cam: { pos: [L + 4.6, 2.7, 5.2], tgt: [L - 2.2, 0.6, 0.4] }, page: 'P16', title: 'Garde-corps et lisse inférieure', text: 'RSST art. 12 : lisse supérieure entre 1 et 1,2 m, lisse intermédiaire à mi-hauteur, plinthe : 2 × 4 brut sur chant (4 po).' },
  { n: 16, cam: { pos: [L + 3.0, 1.7, 2.2], tgt: [L + 0.3, 0.3, 0.96] }, page: 'P16', title: 'Mains courantes', text: "Plus d'une marche : mains courantes." },
  { n: 17, cam: { pos: [6.3, 1.9, -1.2], tgt: [6.6, 0.0, -2.75] }, page: 'P16', title: 'Grillage au bas du mur', text: 'Écart plancher-mur de 12 po ou moins : grillage de 24 po fixé au bas du mur.' },
  { n: 18, cam: { pos: [3.3, 1.9, 2.5], tgt: [0.9, 0.35, 0.3] }, page: 'P17', label: 'À la foreuse', title: 'Plancher secondaire', text: '32 × 72 po au moins, 12 po de haut au plus, dernière planche à 3 po de la tour, deux dernières planches vissées. Côté sans marche : garde-corps obligatoire, fixé solidement (la 3D ne le montre pas).' },
];

export const NOTES = [
  { steps: [1], pos: [0, 0.05, -1.2], text: 'Ligne de référence en peinture' },
  { steps: [2], pos: [HAUTE.x, HAUTE.y + 0.45, HAUTE.z], text: 'Point le plus haut : le 1er madrier repose sur le sol' },
  { steps: [2], pos: [LASERS[0][0], LASERS[0][1] + 0.12, LASERS[0][2]], text: 'Niveau au laser Bosch' },
  { steps: [9], pos: [LASERS[1][0], LASERS[1][1] + 0.12, LASERS[1][2]], text: 'Niveau au laser Bosch' },
  { steps: [3], pos: [1.2, B66 + 0.05, MADRIERS[0]], text: '1er madrier 6 × 6 sur la ligne de peinture' },
  { steps: [4], pos: [1.2, B66 + 0.05, MADRIERS[6]], text: 'Madrier à 16 pi du premier' },
  { steps: [5], pos: [APPUIS[2], -0.02, MADRIERS[1] + 0.25], text: 'Blocage + coin, en sens contraire' },
  { steps: [5], pos: [SEC, -0.02, MADRIERS[3]], text: 'Blocage de jonction' },
  { steps: [6], pos: [planche(pose1(3)), DECK + 0.05, 1.2], text: 'Avancer sur la surface couverte' },
  { steps: [6], pos: [planche(pose1(0)), DECK + 0.05, MADRIERS[0]], text: '1re planche : tire-fonds aux 2 bouts' },
  { steps: [7], pos: [planche(pose1(SERREE)) - P8 / 2, DECK + 0.3, 0.5], text: 'Coins enfoncés : planches en tension' },
  { steps: [8], pos: [planche(22) + P8 / 2, B66 + 0.1, 0], text: '2 planches laissées libres, à la jonction' },
  { steps: [9], pos: [SEC * 1.5, 0.05, 0], text: 'Le sol descend : hauteur à soutenir' },
  { steps: [10], pos: [SOUTIENS[1], -B66 + 0.05, MADRIERS[1]], text: 'Soutiens 6 × 6 de 16 pi en sens contraire' },
  { steps: [10], pos: [SOUTIENS[5], 0.02, -0.6], text: 'Madrier guide' },
  { steps: [11], pos: [SEC + 0.3, B66 + 0.05, MADRIERS[2]], text: 'Madriers dans le prolongement de la section 1' },
  { steps: [11], pos: [SOUTIENS[2], -B66 + 0.05, MADRIERS[4]], text: 'Soutiens enlignés aux croisements' },
  { steps: [10, 11], pos: [CREUX.x, -0.3, CREUX.z], text: 'Cage : pièces de 24 à 36 po' },
  { steps: [12], pos: [planche(22) + P8 / 2, DECK + 0.05, 0], text: 'Planches de jonction vissées' },
  { steps: [13], pos: [L - 0.6, DECK + 0.05, W / 2], text: 'Bouts coupés carrés, au ras' },
  { steps: [15], pos: [L + 0.05, DECK + 0.12, -0.1], text: 'Plinthe : 2 × 4 brut sur chant (4 po)' },
  { steps: [16], pos: [L + 0.5, DECK + 0.95, MARCHE.z0 - 0.05], text: 'Main courante de chaque côté' },
];
