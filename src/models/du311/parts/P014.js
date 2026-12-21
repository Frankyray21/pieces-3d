// P014 — Trousse d'étiquettes CM19200-LK16 « LABEL KIT, 5200D/ORION DRILL »
// (pages 14, 16 et 18 : « NO ILLUSTRATION AVAILABLE »), repère 3 de la
// finition P012. 71 lignes, 72 étiquettes : repérage des leviers des bancs de
// distributeurs, des manomètres du pupitre, des vidanges, des entrées d'air et
// d'eau et de quelques organes de l'avance et de la glissière.
// Repère : celui de la machine P010 (frame.js, machine.js) — X vers l'avant
// (côté avance), Y vers le haut, +Z à droite ; pont du porteur à
// y = 0.69, mât dressé de x = 2.62 à 3.04 (pied à y = 0.92). P012 insère la
// trousse à l'origine, P010 insère P012 à l'origine.
// Encombrement : de x = −1.97 (banc de translation) à 2.85 (flancs du mât),
// y = 0.65 à 3.49, z = −0.68 à 0.74 (x mini de la glissière : 1.98).
// Faute de dessin, les emplacements sont estimés d'après la fonction de chaque
// étiquette et posés à plat sur les formes simplifiées de frame.js et
// machine.js :
//  · étiquettes de levier (≈ 42 × 28 mm, alu, texte noir, flèches) sous les
//    chapeaux de tiroir des bancs : mise en place 2 (8 sections, x 1.38–1.86,
//    faces z 0.48 / 0.36), forage 3 (6 sections, face z −0.58), forage 1
//    (face z −0.62), translation 11 sur le réservoir (7 sections, faces z
//    0.44 / 0.32) ;
//  · étiquettes de manomètres (noires, 80 × 22 mm) sous les trois manomètres
//    du panneau 13 (face z 0.74) ; les autres en grille de 3 colonnes sur la
//    porte de l'armoire 18 (face z 0.663, x 0.70–1.40) — pupitre de forage ;
//  · vidanges (blanches, goutte noire) au bas du réservoir hydraulique, du
//    moteur, du surpresseur, du réservoir d'air et de la pompe à eau ;
//  · entrées d'air (flanc −Z) et d'eau (flanc +Z) sur les longerons, à l'avant ;
//  · V-30 sur le flanc −Z du mât ; graissage de la glissière sur la face
//    arrière (x = 1.98) de la colonne +Z de P168 (caisson z 0.57–0.67),
//    sous le bloc de graissage centralisé (y 1.075–1.325).
// Repères 2 à 5 (« LABEL » sans libellé) : sur le banc de translation.

import { etiquettes } from './_glissiere_options.js';
import { GLIS } from './P168.js';
import { AVANT } from '../frame.js';

const DECK = 0.69;
const MAST = { x: 2.77, zs: 0.23, y0: GLIS[1] - 0.6 }; // milieu libre des flancs du mât, flancs à z = ±0.23

export default function P014(api) {
  const L = etiquettes(api);
  // Pose d'une étiquette : spec, point de la surface, normale ; éclatement selon la normale.
  const put = (ref, spec, pos, n, d = 0.18, opts) => api.part(ref, L.stick(L.label(spec), pos, n, opts), n.map((v) => v * d));

  // Gabarits
  const lever = (seed) => ({ w: 0.042, h: 0.028, bg: 'zinc', ink: 'black', lines: 2, arrows: true, seed });
  const gauge = (seed, w = 0.08, h = 0.022) => ({ w, h, bg: 'black', ink: 'white', border: 'white', lines: 1, seed });
  const panelGauge = (seed) => ({ w: 0.13, h: 0.032, bg: 'black', ink: 'white', border: 'white', lines: 2, seed });
  const warnLamp = (seed) => ({ w: 0.08, h: 0.022, bg: 'red', ink: 'white', lines: 1, seed });
  const drain = (seed) => ({ w: 0.075, h: 0.035, bg: 'white', ink: 'black', border: 'black', pics: [['plain', 'drop']], lines: 2, seed });
  const inlet = (seed, bg = 'black') => ({ w: 0.09, h: 0.035, bg, ink: 'white', pics: [['plain', 'arrows']], lines: 2, seed });

  // ---------------------------------------------------------------- bancs de distributeurs
  // Milieu de la section i d'un banc valveBank(n, sw) centré en cx.
  const sec = (cx, n, sw, i) => cx - (n * sw + 0.08) / 2 + 0.04 + sw * (i + 0.5);

  // Les bancs 2 et 3 sont en travers (frame.js, AVANT) : sections le long de Z, chapeaux de tiroir
  // vers l'arrière (−X), leviers vers l'avant.
  // Banc de mise en place 2 (8 sections, h 0.16, d 0.12) : face des chapeaux — stingers, glissière,
  // bras ; face opposée — pince et bras de tige.
  const [x2, y2, z2] = AVANT.banc2;
  ['9', '10', '14', '15', '23', '40', '41', '53'].forEach((ref, i) => {
    put(ref, lever(10 + i), [x2 - 0.06, y2 - 0.038, sec(z2, 8, 0.05, i)], [-1, 0, 0], 0.14);
  });
  ['49', '50', '51'].forEach((ref, i) => {
    put(ref, lever(20 + i), [x2 + 0.06, y2 - 0.005, sec(z2, 8, 0.05, i)], [1, 0, 0], 0.14);
  });

  // Banc de forage 3 (6 sections) : face des leviers, deux rangées.
  const [x3, y3, z3] = AVANT.banc3;
  ['13', '12', '11', '37', '28', '29'].forEach((ref, i) => {
    put(ref, lever(30 + i), [x3 + 0.06, y3 - 0.005, sec(z3, 6, 0.05, i)], [1, 0, 0], 0.16);
  });
  ['66', '67', '7', '8', '6', '22'].forEach((ref, i) => {
    put(ref, lever(40 + i), [x3 + 0.06, y3 - 0.045, sec(z3, 6, 0.05, i)], [1, 0, 0], 0.16);
  });
  // Banc de forage 1 (1 section, sections le long de X) : inversion du forage, face −Z.
  put('63', { ...lever(50), w: 0.052 }, [AVANT.banc1[0], AVANT.banc1[1] - 0.005, AVANT.banc1[2] - 0.06], [0, 0, -1], 0.16);

  // Banc de translation 11 sous la garde des vannes du réservoir (7 sections en travers, centre −1.5 / 1.25 / 0) :
  // face avant puis face arrière.
  const b11 = { cz: 0, y: 1.25, xp: -1.44, xm: -1.56 };
  ['21', '35', '70', '1', '34', '2', '3'].forEach((ref, i) => {
    put(ref, lever(60 + i), [b11.xp, b11.y - 0.03, sec(b11.cz, 7, 0.045, i)], [1, 0, 0], 0.14);
  });
  ['4', '5'].forEach((ref, i) => {
    put(ref, lever(70 + i), [b11.xm, b11.y - 0.035, sec(b11.cz, 7, 0.045, i + 1)], [-1, 0, 0], 0.14);
  });

  // ---------------------------------------------------------------- manomètres
  // Panneau 13 (0.32 × 0.26, face +Z), manomètres à −0.09 / 0 / +0.09 : air du réservoir, air de
  // la mine, huile du compresseur ; rangée doublée (CX0198xx) puis voyants de basse pression.
  const [xp, yp, zp] = AVANT.panneau;
  const g13 = [xp - 0.09, xp, xp + 0.09];
  [['25', '24', '30'], ['59', '60', '61']].forEach((row, j) => {
    row.forEach((ref, i) => put(ref, gauge(80 + j * 3 + i), [g13[i], yp - 0.025 - j * 0.04, zp + 0.02], [0, 0, 1], 0.2));
  });
  ['42', '43', '44'].forEach((ref, i) => put(ref, warnLamp(90 + i), [g13[i], yp - 0.105, zp + 0.02], [0, 0, 1], 0.2));

  // Porte de l'armoire 18 (pupitre de forage, face −Z) : grille 3 × 6, colonnes à +0.18 / 0 /
  // −0.18 du milieu, rangées de +0.35 à +0.10.
  const [xa, ya, za] = AVANT.armoire;
  const porte = za + AVANT.porte;
  ['16', '57', '17', '55', '64', '18', '54', '19', '19', '58', '20', '65', '26', '62', '27', '68'].forEach((ref, k) => {
    const col = k % 3, row = Math.floor(k / 3);
    put(ref, panelGauge(100 + k), [xa + 0.18 - col * 0.18, ya + 0.35 - row * 0.05, porte], [0, 0, -1], 0.22);
  });
  // 52 — 110 V : sous la serrure de la porte.
  put('52', { w: 0.08, h: 0.03, bg: 'yellow', ink: 'black', border: 'black', pics: [['plain', 'bolt']], lines: 1, seed: 120 }, [xa + 0.2, ya - 0.16, porte], [0, 0, -1], 0.22);

  // ---------------------------------------------------------------- vidanges
  put('33', drain(130), [-1.32, 0.86, 0.375], [0, 0, 1], 0.2); // réservoir hydraulique, face +Z
  put('32', drain(131), [-0.8, 0.855, -0.29], [0, 0, -1], 0.2); // moteur diesel, face −Z
  put('56', drain(132), [0.133, 0.84, -0.39], [-1, 0, 0], 0.2); // surpresseur, carter de courroies, face arrière
  // Réservoir d'air (Ø 14 po, axe Z, dans le ventre de la poutre) : bas du flanc arrière.
  {
    const a = (-100 * Math.PI) / 180; // angle autour de Z, depuis +Y vers −X
    const n = [Math.sin(a), Math.cos(a), 0];
    put('31', drain(133), [AVANT.reservoir[0] + 0.1778 * n[0], AVANT.reservoir[1] + 0.1778 * n[1], 0.1], n, 0.2);
  }
  // Pompe à eau (Ø 0.16, axe X) : flanc +Z.
  put('48', { ...drain(134), w: 0.065, h: 0.03 }, [AVANT.pompe[0], AVANT.pompe[1], AVANT.pompe[2] + 0.08], [0, 0, 1], 0.2);

  // ---------------------------------------------------------------- organes divers
  // 45 — purge de la circulation inverse : face +Z de la purge manuelle 23.
  put('45', { w: 0.07, h: 0.035, bg: 'black', ink: 'white', lines: 2, seed: 140 }, [AVANT.purge[0], AVANT.purge[1], AVANT.purge[2] + 0.04], [0, 0, 1], 0.15);
  // 36 — lance de lavage : flanc +X du support de l'enrouleur 21, sous les flasques.
  put('36', { w: 0.08, h: 0.045, bg: 'black', ink: 'white', lines: 2, seed: 141 }, [AVANT.enrouleurLance[0] + 0.036, AVANT.enrouleurLance[1] + 0.12, AVANT.enrouleurLance[2] + 0.04], [1, 0, 0], 0.2);
  // Entrées d'air et d'eau : dos des supports de bancs à l'avant du plateau (supports 3 à droite, 4 à gauche) ;
  // air à droite (tuyauterie d'air 27), eau à gauche (vanne 28).
  put('39', inlet(151), [1.465, 0.725, 0.563], [0, 0, 1], 0.25);
  put('71', inlet(152, 'red'), [1.465, 0.77, 0.563], [0, 0, 1], 0.25);
  put('46', inlet(153), [1.465, 0.815, 0.563], [0, 0, 1], 0.25);
  put('38', inlet(150, 'blue'), [1.41, 0.8, -0.563], [0, 0, -1], 0.25);
  // 47 — V-30 : flanc −Z du mât, en haut.
  put('47', { w: 0.1, h: 0.04, bg: 'black', ink: 'white', lines: 1, seed: 160 }, [MAST.x, MAST.y0 + 2.87, -MAST.zs], [0, 0, -1], 0.25);
  // 69 — points de graissage de la glissière : face arrière (x 1.98) de la
  // colonne +Z de P168 (z 0.57–0.67), juste sous le bloc de graissage.
  put('69', { w: 0.085, h: 0.065, bg: 'white', ink: 'black', border: 'black', pics: [['plain', 'can']], lines: 3, seed: 161 }, [GLIS[0] - 0.3, GLIS[1] - 0.2, 0.62], [-1, 0, 0], 0.25);

  return { view: { dir: [0.9, 0.7, 1.2] } };
}
