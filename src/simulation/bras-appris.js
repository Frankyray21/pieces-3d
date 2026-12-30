// Bras appris de vraies personnes (bibliothèque publique de mouvements captés de l'université Carnegie Mellon, mocap.cs.cmu.edu,
// NSF EIA-0196217). Deux choses que l'aide-foreur faisait mal : le coude, placé par des coûts réglés à l'œil, et la main, qui
// rejoignait sa prise en ligne droite.
//
// 1. COUDE. Le poignet étant donné, le coude peut encore tourner autour de la ligne épaule → poignet. Où une vraie personne le
// met-elle ? Appris sur 208 000 bras de 20 sujets : un polynôme du 2e degré de la place de la main. Écart moyen sur des sujets
// jamais vus, main au travail : 19° ; pôle fixe d'avant : 24° ; coûts réglés à l'œil (brasNaturel, tronc compris) : 51° ;
// une même personne varie elle-même d'environ 20°. Main basse, le long du corps : 16° contre 62° et 63°.
const COUDE = [
  [0.772, -0.379, 0.454, -0.274, -0.475, 0.685, 0.308, -0.37, -0.475, -0.026], // vers l'extérieur
  [-0.323, -0.212, -0.096, -0.776, -0.367, -0.291, 0.294, 0.284, 0.31, 0.329], // vers le haut
  [-0.156, -0.871, 0.851, -0.145, 0.848, -0.379, 0.14, 0.082, 0.03, 0.344], // vers l'avant
];
const T = new Float64Array(10);
/** Côté du coude pour une main à (x : vers l'extérieur, y : vers le haut, z : vers l'avant) de l'épaule, dans le repère du
 *  thorax, en longueurs de bras (épaule → coude → poignet). Écrit [extérieur, haut, avant] dans out (longueur voisine de 1 ; à
 *  rendre perpendiculaire à la ligne épaule → poignet). */
export function coudeAppris(x, y, z, out) {
  T[0] = 1; T[1] = x; T[2] = y; T[3] = z; T[4] = x * x; T[5] = x * y; T[6] = x * z; T[7] = y * y; T[8] = y * z; T[9] = z * z;
  for (let i = 0; i < 3; i++) { let s = 0; for (let j = 0; j < 10; j++) s += COUDE[i][j] * T[j]; out[i] = s; }
  return out;
}

// 2. GESTE D'APPROCHE, relevé sur 786 gestes de la main, pieds posés (visser, ramasser, verser, poser une caisse…) :
//  - vitesse en cloche, pointe à 46 % du temps en allant prendre et à 43 % en revenant (un « lisse » est à 50 %) ;
//  - la main ne va pas en ligne droite : écart médian de 14 à 19 % de la distance, au milieu du trajet ; la part qui se
//    répète d'un geste à l'autre (≈ 9 %) va vers l'extérieur et vers l'avant ;
//  - l'épaule part 0 à 50 ms avant la main (médiane), le coude avec elle ou 10 à 20 ms avant ;
//  - deux mains ensemble : 30 ms d'écart au départ, 40 ms à l'arrivée (médianes), sans main préférée.
/** Part du chemin faite par la main pour le poids k (0 → 1, « lisse » du temps) donné par le geste ; lache : elle revient. */
export const avanceMain = (k, lache) => {
  if (!lache) return k + 0.5 * k * (1 - k) * (k - 0.3);
  const p = 1 - k;
  return 1 - (p + 0.8 * p * (1 - p) * (p - 0.15));
};
/** Le corps (bassin, tronc) part un peu avant la main et arrive avant elle : ≈ 20 à 50 ms pour un geste d'une demi-seconde. */
export const avanceCorps = (k) => 1 - (1 - k) ** 1.4;
/** Deux mains qui partent ensemble : la première (la droite : choix, la captation n'en préfère aucune) mène d'environ 35 ms (geste d'une seconde). */
export const premiereMain = (k) => 1 - (1 - k) ** 1.15;
/** Écart du trajet à la ligne droite (part de la distance) quand la part p du chemin est faite ; nul aux deux bouts. */
export const COURBE = 0.12, DEHORS = 0.6, DEVANT = 0.8; // direction moyenne relevée : vers l'extérieur et vers l'avant
export const courbeMain = (p) => COURBE * Math.sin(Math.PI * p) ** 2;
/** Fermeture des doigts pour le poids k : la main reste ouverte pendant le trajet et ne se referme qu'à l'arrivée (ouverture
 *  la plus grande à 60 ou 70 % du geste, Jeannerod 1984 ; les captations n'ont pas les doigts : valeur non validée ici). */
export const fermeture = (k) => { const q = Math.max(0, Math.min(1, (k - 0.6) / 0.4)); return q * q * (3 - 2 * q); };
