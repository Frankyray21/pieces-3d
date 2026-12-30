// Marche captée sur de vraies personnes (bibliothèque publique de mouvements de l'université Carnegie Mellon) : ce que
// font le bassin, le thorax, les jambes et les bras pendant un cycle (deux pas), en part du cycle depuis l'attaque du
// talon de la jambe en cause (0 → 1). Avant, ces courbes étaient écrites à la main : le genou arrière pliait à 40° avant
// que l'autre talon ne touche (4° chez une vraie personne), le talon ne se levait que de 30° (60°), le bassin tournait et
// se portait deux fois moins d'un côté à l'autre ; il marchait accroupi, le tronc raide.
//   vide   : 20 cycles à 1,0 m/s (07_03 à 05, 08_04, 16_15, 16, 31, 32 et 34, 69_01 à 05) ;
//   cote   : 17 cycles à 0,83 m/s, valise de 12,5 à 19,5 lb à bout de bras (70_01 à 13) ;
//   devant : 6 cycles à 0,88 m/s, charge portée devant (111_36, 113_26 ; deux personnes seulement, roulis du thorax
//            propre à elles : réduit de moitié, valeur non validée).
// Cycles calés sur les deux attaques et les deux décollages, puis moyennés avec leur miroir (gauche = droite).
// Relevé : essais capte/marche (cycles.py, tables.py, pied.py). Angles des genoux : 10° de moins que mesuré (les mêmes
// personnes, debout, ont 10 à 25° au genou dans ces fichiers : le zéro des marqueurs n'est pas la jambe tendue).

/** Part du cycle où le pied touche le sol (relevée : 0,60 à 0,64). */
export const APPUI = 0.6;
/** Longueur d'un cycle (deux pas, m) à partir de 0,8 m/s : 1,53 longueur de jambe (relevé à 1 m/s, 23 cycles : 1,57, de 1,52 à
 *  1,74 ; 1,45 avec la valise). Avant, 1,42 : pas courts et pressés, bassin qui ne montait que de 1,5 cm (3,4 relevé). */
export const CYCLE = 1.24;
/** Part de ce pas à la vitesse v (m/s) : en marchant lentement, on allonge le temps plus qu'on ne raccourcit le pas (exposant :
 *  valeur d'aspect, non validée). */
export const partPas = (v) => Math.min(1, Math.abs(v) / 0.8) ** 0.75;

const DEG = Math.PI / 180;
// Pied levé qui change de hauteur (marche de 13 à 37 cm montée, de 15 à 40 cm descendue : 83_06 à 83_35, 14_21 à 14_23 ; 46 pas
// montés, 16 descendus, pied vers l'avant ; essais capte2/perso, moc-profil.py), 17 points du décollage de la pointe à la pose :
// av, avance de la cheville (0 → 1) ; G et H, sa hauteur au-dessus de celle qu'elle avait à plat, G × dénivelé + H (m) ; pied,
// inclinaison (degrés, + : pointe levée). Descente : G lissé à la main, H relevé pour une marche de 16 cm.
const MONTE = {
  av: [0.04, 0.07, 0.1, 0.15, 0.19, 0.23, 0.28, 0.36, 0.44, 0.54, 0.62, 0.69, 0.77, 0.85, 0.92, 0.97, 1],
  G: [0, 0, 0, 0.05, 0.2, 0.39, 0.56, 0.62, 0.64, 0.68, 0.77, 0.88, 0.95, 0.97, 0.98, 0.99, 1],
  H: [0.055, 0.08, 0.1, 0.12, 0.13, 0.13, 0.13, 0.14, 0.155, 0.155, 0.14, 0.11, 0.08, 0.055, 0.035, 0.015, 0],
  pied: [-20, -28, -35, -40, -44, -44, -43, -40, -33, -26, -20, -14, -8, -4, -1, 0, 0],
};
const DESCEND = {
  av: [0.06, 0.11, 0.16, 0.23, 0.29, 0.36, 0.43, 0.49, 0.55, 0.62, 0.7, 0.78, 0.85, 0.92, 0.97, 0.99, 1],
  H: [0.05, 0.065, 0.075, 0.08, 0.085, 0.085, 0.085, 0.082, 0.08, 0.075, 0.068, 0.06, 0.05, 0.038, 0.025, 0.01, 0],
  // premier pied qui descend (l'autre reste en haut) : il cherche le sol de la pointe ; second pied, tiré derrière : talon
  // haut, pointe basse (83_08 à 83_10 : 18 à 52° au départ, 35 à 67 au plus, 5 à 9 à la pose). Pose sur la pointe : marche de
  // plus de 20 cm descendue lentement, valeur non validée.
  pied: [-14, -18, -19, -17, -14, -12, -12, -13, -14, -16, -18, -20, -21, -21, -21, -20, -19],
  suit: [-30, -36, -41, -45, -47, -48, -48, -46, -42, -37, -32, -26, -21, -16, -11, -7, -4],
  Hs: [0.066, 0.075, 0.082, 0.088, 0.092, 0.092, 0.092, 0.09, 0.085, 0.078, 0.07, 0.06, 0.05, 0.038, 0.025, 0.01, 0],
};
// jambe, 16 points par cycle (degrés) : flexion du genou (appui), pied par rapport au sol (+ : pointe levée) ; talon levé de
// 2 à 4° de plus que relevé juste avant que l'autre touche (0,5 et 0,56 du cycle ; valeur non validée)
const GENOU = [
  [9, 15, 18, 14, 13, 15, 12, 4, 4, 4, 27, 48, 57, 53, 38, 18], // vide
  [10, 12, 12, 11, 11, 14, 12, 4, 4, 4, 29, 49, 57, 53, 38, 19], // charge
];
const PIED = [27, 10, 2, 1, 0, -1, -2, -4, -9, -26, -53, -59, -48, -26, -4, 16];
// pied levé, 17 points du décollage à la pose : avance de sa place au sol (0 → 1), levée en plus de son inclinaison (m)
const AVANCE = [0, -0.03, -0.03, 0, 0.04, 0.1, 0.18, 0.26, 0.36, 0.45, 0.55, 0.65, 0.75, 0.84, 0.92, 0.97, 1];
const LEVEE = [0, 0.018, 0.04, 0.058, 0.069, 0.067, 0.058, 0.047, 0.038, 0.032, 0.028, 0.026, 0.02, 0.008, 0, 0, 0];
// bras libres [gauche, droit], 16 points (degrés) : bras par rapport à la verticale (+ : devant), pli du coude. Une seule sorte de
// marcheur (07_03 à 05, 08_04 : 8 cycles à 1,0 m/s), chaque bras à sa façon : 38° de balancement à gauche, 25° à droite, coude
// droit plus plié. Avant, la moyenne de 20 cycles et des deux côtés : 19°, les deux bras jumeaux (les personnes ne balancent pas en
// phase : leur moyenne balance moins que chacune d'elles).
const BRAS = [[-23, -22, -15, -8, 1, 8, 13, 15, 14, 8, 1, -4, -10, -16, -20, -23], [-22, -21, -17, -13, -8, -3, 1, 3, 2, -2, -7, -10, -14, -17, -19, -21]];
const COUDE = [[24, 21, 20, 21, 22, 24, 29, 34, 38, 36, 30, 26, 26, 26, 24, 23], [29, 26, 25, 28, 33, 37, 41, 43, 45, 43, 38, 35, 35, 34, 32, 31]];

// Bassin et thorax : harmoniques [rang, cosinus, sinus] de la phase de la jambe gauche. deport (+ gauche) et avance (+
// devant la marche régulière) en longueurs de jambe ; lacet (+ vers la gauche), penche (+ avant), roulis (+ : côté gauche
// plus haut) en rad ; lacet et roulis du thorax : par rapport à la marche, pas au bassin.
const CORPS = {
  deport: [[[1, -0.0286, 0.0331], [3, -0.0048, -0.0005]], [[1, -0.0268, 0.0321], [3, -0.0054, -0.0012]], [[1, -0.0104, 0.0265], [3, -0.0025, -0.0002]]],
  avance: [[[2, -0.0118, 0.0109], [4, -0.003, -0.0013]], [[2, -0.0188, 0.0054], [4, -0.0032, -0.0023]], [[2, -0.0112, 0.0138], [4, -0.0038, 0.0002]]],
  lacet: [[[1, -0.1225, -0.1048], [3, -0.0009, -0.0061]], [[1, -0.1537, -0.1143], [3, 0.0011, -0.0164]], [[1, -0.0912, -0.0873], [3, -0.0102, 0.0075]]],
  roulis: [[[1, -0.0814, 0.0462], [3, -0.0181, -0.0063]], [[1, -0.0772, 0.0648], [3, -0.0182, -0.0121]], [[1, -0.0564, 0.028], [3, -0.0208, -0.0147]]],
  penche: [[[2, 0.0143, 0.0108]], [[2, 0.0241, 0.0347]], [[2, 0.0232, -0.0043]]],
  lacetT: [[[1, 0.008, -0.0745], [3, -0.0055, -0.0006]], [[1, -0.058, -0.0689], [3, -0.0069, -0.002]], [[1, -0.0688, -0.0134], [3, -0.0109, 0.0059]]],
  roulisT: [[[1, -0.0205, -0.0118], [3, 0.0046, -0.0014]], [[1, 0.0015, -0.0274], [3, 0.006, 0.0025]], [[1, 0.0114, -0.0452]]],
  pencheT: [[[2, 0.0115, -0.0038]], [[2, 0.0159, 0.0142]], [[2, 0.0081, -0.0202]]],
};
// (à vide, relevé avec des pas de 1,61 longueur de jambe : mouvements ramenés en proportion des pas de 1,53 faits ici)
const PART_PAS = [0.9, 1, 1];

const cubique = (a, b, c, d, t) => b + 0.5 * t * (c - a + t * (2 * a - 5 * b + 4 * c - d + t * (3 * (b - c) + d - a)));
/** Table périodique à la phase c (tours). */
function tour(T, c) {
  const n = T.length, x = (c - Math.floor(c)) * n, i = Math.floor(x) % n;
  return cubique(T[(i + n - 1) % n], T[i], T[(i + 1) % n], T[(i + 2) % n], x - Math.floor(x));
}
/** Table du pas (0 → 1). */
function pas(T, q) {
  const n = T.length - 1, x = Math.max(0, Math.min(1, q)) * n, i = Math.min(n - 1, Math.floor(x));
  return cubique(T[Math.max(0, i - 1)], T[i], T[i + 1], T[Math.min(n, i + 2)], x - i);
}
/** Pied levé qui change de hauteur (dh, m ; + : il monte), k : avancement du pas (0 → 1) ; descente : horizontal fini à la part
 *  cx du pas, vertical à partir de ka (le talon passe le bord avant de descendre). Écrit dans out av (0 → 1), y (m au-dessus de
 *  sa hauteur à plat au départ) et pied (rad). */
export function pasMarche(k, dh, cx, ka, out, suit = false) {
  const T = dh > 0 ? MONTE : DESCEND, d = Math.max(0, Math.min(1, (k - ka) / (1 - ka)));
  out.av = Math.max(0, Math.min(1, (pas(T.av, k / cx) - T.av[0]) / (1 - T.av[0])));
  out.y = dh > 0 ? dh * pas(T.G, k) + pas(T.H, k) : dh * d * d * (3 - 2 * d) + pas(suit ? T.Hs : T.H, k);
  out.pied = DEG * pas(suit && dh < 0 ? DESCEND.suit : T.pied, k);
  return out;
}
/** Bassin pendant une marche descendue : part du chemin faite à l'avancement k du pas (relevé, 83_08 et 83_09 : 0,08 à 0,25 ; 0,24
 *  à 0,5 ; 0,56 à 0,75 ; il tombe surtout à la fin, sur la jambe qui se pose). Avant : la moitié à 0,3, les deux genoux pliés à 90°. */
export const descenteBassin = (k) => Math.max(0, Math.min(1, k)) ** 1.9;
/** Durée d'un pas qui change de hauteur (s), pied qui avance de dx m (relevée : 0,36 + 0,30 dx + 0,07 dh en montant, 0,38 +
 *  0,29 dx en descendant ; de 0,39 à 0,87 s). */
export const dureeMarche = (dx, dh) => 0.38 + 0.3 * dx + 0.07 * Math.abs(dh);
/** Parts [à vide, charge d'un côté, charge devant] pour une charge (0 → 1) et son côté (−1 → 1). */
export function partsMarche(charge, cote, out) {
  const s = Math.min(1, Math.abs(cote));
  out[0] = 1 - charge; out[1] = charge * s; out[2] = charge * (1 - s);
  return out;
}
/** Grandeur du bassin ou du thorax (clé de CORPS) à la phase c de la jambe gauche, mêlée selon les parts. */
export function corpsMarche(cle, c, parts) {
  let y = 0;
  for (let k = 0; k < 3; k++) {
    if (parts[k] <= 0) continue;
    for (const [h, a, b] of CORPS[cle][k]) { const x = 2 * Math.PI * h * c; y += parts[k] * PART_PAS[k] * (a * Math.cos(x) + b * Math.sin(x)); }
  }
  return y;
}
/** Jambe à la phase c depuis l'attaque de son talon (rad). */
export const genouMarche = (c, charge) => DEG * (tour(GENOU[0], c) * (1 - charge) + tour(GENOU[1], c) * charge);
export const piedMarche = (c) => DEG * tour(PIED, c);
/** Pied levé (q : 0 au décollage → 1 à la pose) : avance (0 → 1) et levée en plus de l'inclinaison (m). */
export const avancePied = (q) => pas(AVANCE, q);
export const leveePied = (q) => Math.max(0, pas(LEVEE, q));
/** Bras libre i (0 gauche, 1 droit) à la phase c de la jambe du même côté (rad). */
export const brasMarche = (c, i = 0) => DEG * tour(BRAS[i], c);
export const coudeMarche = (c, i = 0) => DEG * tour(COUDE[i], c);
