// Pression d'eau de forage (psi) : une seule règle pour le cadran de la coupe du trou (coupe.js, sans chiffres) et
// le manomètre WATER PUMP de la console de la STM-1500 (stm-1500.js). Les deux affichent donc la même pression au
// même moment du cycle :
//   - forage : pression de pompage (normale), proportionnelle au débit de la pompe ;
//   - tube plein (fin de passe, passe 0,96 → 1) : la carotte pousse le tube, les soupapes d'arrêt (shut-off valves)
//     gonflent et bouchent l'eau : la pression monte franchement (vidéo Fordia « Core barrel », 1:03) ;
//   - tube vide pompé (k 0,68 → 0,86) : pression de pompage ;
//   - tube vide posé (k 0,86 → 0,868) : saut de 600 psi au-dessus du pompage (bague indicatrice de pose), palier tant
//     que la bille tient, puis la pression retombe quand la bille passe la bague (k 0,885 → 0,9) (Fordia 2:51, 3:13) ;
//   - pompe arrêtée : zéro.
// k : avancement de la fin de passe et de la remontée (0 → 1, coupe.js ; null pendant le forage), passe : longueur
// forée / tube intérieur de 10 pi (0 → 1), debit : débit de la pompe (0 → 1).

const lisse = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));
const entre = (k, a, b) => lisse((k - a) / (b - a));

// Valeurs non validées (pas de référence) : pompage normal et montée du tube plein (à l'œil, d'après la vidéo Fordia :
// cadran de ~15 à ~70 bars). Le cadran de la coupe n'a pas de chiffres (demande de François, 2026-12-16).
export const PSI_EAU = 950; // pompage normal, débit plein : valeur non validée
export const PSI_FERME = 1100; // montée du tube plein (soupapes fermées) : valeur non validée
export const PSI_INDIC = 600; // bague indicatrice de pose 600 psi (catalogue, nom de la pièce)

/** Débit de la pompe (0 à 1) : fin de passe et remontée (k : pompe arrêtée, puis rouverte à k 0,68 pour pousser le
 *  tube vide, débit 0,8 : valeur non validée) ou forage (eau : débit de la scène, 0 à 1). */
export const debitDe = (k, eau) => (k != null ? (k < 0.68 ? 0 : entre(k, 0.68, 0.72) * 0.8) : (eau || 0));

/** Pression d'eau (psi) et ce qui la fait monter : ferme (soupapes du tube plein, 0 → 1) et pic (coup de pression de
 *  la pose, 0 → 1 → 0) ; retombe : la bille passe la bague indicatrice. Le saut de la pose se fait vite (k 0,86 →
 *  0,868 : valeur non validée), la pression reste haute tant que la bille tient, puis retombe avec elle. */
export function pressionDe(k, passe, debit) {
  const ferme = k == null ? entre(passe, 0.96, 1) : 0;
  const pic = k != null ? entre(k, 0.86, 0.868) * (1 - entre(k, 0.885, 0.9)) : 0;
  const psi = debit < 0.02 ? 0 : PSI_EAU * debit + PSI_FERME * ferme + PSI_INDIC * pic;
  return { psi, ferme, pic, retombe: k != null && k >= 0.885 && k < 0.9 };
}
