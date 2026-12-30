// Vie du personnage entre les gestes : regard, attente debout, respiration, petits mouvements (personnage.js, stm-1500.js,
// dr1500.js). Tout est fonction du temps (même temps, même pose) : aucun hasard à l'exécution. Les ordres de grandeur sont
// relevés sur de vraies personnes captées (bibliothèque publique de l'université Carnegie Mellon) :
//   - virages de tête (197, sujets 13, 14, 15, 26, 62, 69, 82, 111, 113) : vitesse en cloche, pointe au milieu, durée presque
//     égale quelle que soit l'ampleur (0,5 à 0,7 s) ; pointe 47°/s pour 12 à 20°, 136°/s pour 35 à 60°, 303°/s pour 60 à
//     130° ; part du thorax : la moitié sous 20°, le tiers de 20 à 60°, le cinquième au-delà ;
//   - prendre, déposer, travailler (55 gestes : 13_23, 14_16, 26, 62, 69_70 à 72, 111_18) : la tête est rendue sur la prise
//     0,23 à 0,9 s avant la main (médiane 0,36 s), soit 0,5 s avant le contact ;
//   - prise basse (182 gestes) : tête à 41-49° sous l'horizontale quand la cible est de 45 à 90° plus bas (les yeux font le
//     reste), thorax à 24-30°, bassin à 10-15° ;
//   - en travaillant (62_01 à 62_06, 62_25) : la tête bouge sans cesse, lacet ± 5 à 14°, montée ± 3 à 12°, à 0,3-0,7 Hz, sans
//     lien avec la hauteur de la main ;
//   - debout immobile (82_08, 111_28, 113_21, 26_05) : bassin déporté de 7 à 21 cm d'un pied à l'autre en 1 à 2,4 s, par
//     moments, avec des calmes de 0 à 7 s ; bassin qui penche de 2 à 6° ; la tête se tourne de 15 à 60° toutes les 2 ou 3 s.

const M = Math.imul;
/** Valeur fixe de −1 à 1 pour la case n de la suite g. */
function tirage(n, g) {
  let x = M(n | 0, 374761393) ^ M(g | 0, 668265263);
  x = M(x ^ (x >>> 13), 1274126177); x ^= x >>> 16;
  return ((x >>> 0) / 4294967295) * 2 - 1;
}
const borne = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
/** Passage de 0 à 1 à la vitesse d'un vrai mouvement (cloche symétrique). */
export const cloche = (x) => { const q = borne(x); return q * q * q * (10 - 15 * q + 6 * q * q); };
/** Petit mouvement continu et irrégulier, de −1 à 1 (environ), u en temps propre (une case par unité). */
export function bruit(u, g = 0) {
  const n = Math.floor(u), a = cloche(u - n), v = 2 * u + 0.37, m = Math.floor(v), b = cloche(v - m);
  return 0.72 * (tirage(n, g) * (1 - a) + tirage(n + 1, g) * a) + 0.28 * (tirage(m, g + 91) * (1 - b) + tirage(m + 1, g + 91) * b);
}
// case n d'une suite de pauses de durée moyenne d : elle commence à (n + 0,55 × tirage / 2) d ; deux débuts sont donc à 0,45 à 1,55 d l'un de l'autre
const debut = (n, d, g) => (n + 0.275 * tirage(n, g + 7)) * d;
function caseDe(u, d, g) { let n = Math.floor(u / d); while (debut(n + 1, d, g) <= u) n++; while (debut(n, d, g) > u) n--; return n; }
/** Le point regardé, parmi plusieurs (poids : part du temps de chacun ; 0 : jamais) : il le garde un moment, puis passe à
 *  un autre ; d : durée moyenne (s) d'un regard. Rend l'indice du point. */
export function guette(u, poids, d, g = 0) {
  let s = 0; for (const p of poids) s += p;
  const q = 0.618034 * caseDe(u, d, g) + 0.137 * g; // (suite du nombre d'or : chacun a sa part du temps, aucun ne revient trop de fois de suite)
  let x = (q - Math.floor(q)) * s;
  for (let i = 0; i < poids.length; i++) { x -= poids[i]; if (x < 0 && poids[i] > 0) return i; }
  return poids.findIndex((p) => p > 0);
}
/** Pause en cours : sa valeur (−1 → 1), fixe pendant toute la pause (durée moyenne d). */
export const palier = (u, d, g = 0) => tirage(caseDe(u, d, g), g + 53);

const DUREE_APPUI = 4.2; // s, durée moyenne d'un appui
/** Attente debout : poids sur une jambe puis l'autre. Rend le déport (−1 : sur la droite → 1 : sur la gauche). */
export function appui(u, g = 0) {
  const d = DUREE_APPUI, n = caseDe(u, d, g), cote = (k) => (((k % 2) + 2) % 2 ? 1 : -1);
  // (il revient souvent près du milieu, et reste parfois sur la même jambe)
  const place = (k) => { const q = tirage(k, g + 3); return cote(k) * (q > 0.35 ? 1 - 0.4 * (q - 0.35) : q > -0.45 ? 0.45 + 0.4 * q : -0.3); };
  let x = place(n);
  for (const k of [n, n + 1]) { // (passage centré sur le début de la pause : 1,2 à 1,85 s, plus court que l'écart entre deux débuts)
    const T = 1.52 + 0.32 * tirage(k, g + 5), a = (u - debut(k, d, g)) / T + 0.5;
    if (k === n && a < 1) x = place(n - 1) + (place(n) - place(n - 1)) * cloche(a);
    if (k === n + 1 && a > 0) x = place(n) + (place(n + 1) - place(n)) * cloche(a);
  }
  return x;
}
/** Respiration (−1 → 1) : inspiration plus courte que l'expiration, jamais tout à fait la même (≈ 15 par minute). */
export function souffler(u, g = 0) {
  const p = 1.6 * u + 0.5 * Math.sin(0.23 * u + g), s = Math.sin(p + 0.35 * Math.cos(p));
  return s * (1 + 0.25 * bruit(0.17 * u, g + 17));
}
