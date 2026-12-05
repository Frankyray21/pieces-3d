// forage.js — où retombent les cuttings que le forage sort du trou (aucune dépendance). Essais : scripts/check-lavage.mjs.
//
// Le marteau fond de trou fracasse la roche : elle remonte en petit gravier, soufflée par l'air, et ressort au collet.
// Toute la roche forée ressort, foisonnée : la plus grande part retombe en couronne au bord du trou, le reste est
// soufflé plus loin, du côté opposé à la machine. Ce qui frappe un obstacle retombe au pied du trou. Les parts et le
// foisonnement sont estimés (le manuel ne les donne pas).

export const FOISONNE = 1.5;      // volume foisonné / volume de roche en place
export const PART_COLLET = 0.7;   // part de la couronne ; le reste est soufflé jusqu'à 1,6 m
export const R_COURONNE = 0.62;   // m : étendue de la couronne autour du trou
export const JEU_COLLET = 0.035;  // m : la couronne commence à ce jeu du bord du trou
/** Étalement de la couronne selon l'angle (jamais symétrique sur le terrain) : 0,1 à 1. */
export const IRREG = (a) => 0.55 + 0.45 * Math.sin(a * 2 + 0.6) * Math.sin(a * 3 + 1.9);

/** Volume foisonné (m³) sorti par `metres` de forage au taillant de rayon `rayon` (m). */
export const volumeFore = (rayon, metres) => Math.PI * rayon * rayon * metres * FOISONNE;

/** Tirage au sort reproductible (mulberry32) : le même scénario donne la même couronne. */
export function tirage(graine = 0x2f6e2b1) {
  let g = graine | 0;
  return () => { let t = (g = (g + 0x6D2B79F5) | 0); t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/**
 * Dépose `volume` (m³) de cuttings sortis du trou (x, z) dans la simulation `sim` (lavage.js).
 * rayon : rayon du taillant ; dir : angle (rad) du côté dégagé, opposé à la machine ; hum 0..1 : ils sortent mouillés
 * (injection d'eau) ; alea : tirage au sort. Renvoie le volume qui n'a pas trouvé de place (m³, à redonner au pas
 * suivant : rien n'est perdu).
 */
export function deposeForage(sim, x, z, volume, { rayon, dir = 0, hum = 0, alea = Math.random } = {}) {
  const part = volume * (1 - PART_COLLET) / 3; let couronne = volume * PART_COLLET;
  for (let n = 0; n < 3; n++) {   // soufflé en cloche autour du côté dégagé, de plus en plus clairsemé en s'éloignant
    const a = dir + (alea() + alea() + alea() - 1.5) * 1.5, r = 0.4 + 1.2 * Math.pow(alea(), 2.2) * (0.75 + 0.25 * IRREG(a));
    if (!sim.seme(x + r * Math.cos(a), z + r * Math.sin(a), part, 0.04 + 0.07 * alea(), 0, hum * (0.35 + 0.5 * alea()))) couronne += part;
  }
  return sim.ajouteCuttings(x, z, couronne, rayon + JEU_COLLET, R_COURONNE, IRREG, hum) ? 0 : couronne;
}
