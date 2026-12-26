// Pression d'eau de forage (psi) : une seule règle pour le cadran de la coupe du trou (coupe.js, sans chiffres) et
// le manomètre WATER PUMP de la console de la STM-1500 (stm-1500.js). Les deux affichent donc la même pression au
// même moment du cycle :
//   - forage : pression de pompage (normale), proportionnelle au débit de la pompe ;
//   - tube plein (fin de passe) : la carotte pousse le tube, les soupapes d'arrêt (shut-off valves) s'élargissent, à peine
//     plus de pression ; elles touchent la paroi (FERME), l'eau ne passe plus : ALORS la pression monte franchement
//     (vidéo Fordia « Core barrel », 1:03 ; avant, l'aiguille était au rouge avant la fermeture : l'effet avant la cause) ;
//   - tube vide pompé (k 0,68 → 0,86) : pression de pompage ;
//   - tube vide posé : la pression monte de 600 psi au-dessus du pompage (bague indicatrice de pose) tant que la bille
//     tient ; la bague cède, la bille passe d'un coup sec et la pression retombe (moments : POSE) (Fordia 2:51, 3:13) ;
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

/** Débit de la pompe (0 à 1) : forage (eau : débit de la scène, 0 à 1) ; fin de passe et remontée (k : la pompe s'arrête, et le
 *  débit de la scène retombe avec elle, puis elle rouvre à k 0,68 pour pousser le tube vide, débit 0,8 : valeur non validée). */
export const debitDe = (k, eau) => (k == null ? eau || 0 : k < 0.68 ? (eau || 0) * (1 - entre(k, 0.02, 0.05)) : entre(k, 0.68, 0.72) * 0.8);

/** Coup de pression de la pose (landing indicator), en k : la pression commence à monter, la bague indicatrice cède, la bille
 *  en sort, elle touche son siège, elle ne rebondit plus, l'eau coule jusqu'en bas (bille : tete-bille.js ; eau : eau-tete.js).
 *  Au ralenti du chapitre (1 s = 0,00133), la bille passe en 0,4 s. Valeurs non validées, réglées à l'œil. */
export const POSE = { monte: 0.8615, cede: 0.8855, sort: 0.88595, tombe: 0.8861, calme: 0.88705, coule: 0.8885 };

/** Tube plein (passe) : les soupapes touchent la paroi, l'eau ne passe plus (COUPS.ferme, coupe-coups.js) ; et la part de la
 *  montée déjà faite à ce moment (l'eau se serre en passant ; valeur non validée, à l'œil). */
export const FERME = 0.9895, SERREE = 0.12;

/** Pression d'eau (psi) et ce qui la fait monter : ferme (soupapes du tube plein, 0 → 1 ; monte : fermées, l'aiguille part) et pic (coup de pression de
 *  la pose, 0 → 1 → 0) ; retombe : la bille a passé la bague indicatrice. La pression monte vite, puis plafonne tant que la
 *  bague résiste ; elle retombe d'un coup quand elle cède. */
export function pressionDe(k, passe, debit) {
  // (en direct, la pompe s'arrête tube plein : les soupapes restent écrasées, l'aiguille retombe avec le débit, pas d'un coup)
  const ferme = k == null ? SERREE * entre(passe, 0.98, FERME) + (1 - SERREE) * entre(passe, FERME, FERME + 0.005) : 1 - entre(k, 0.005, 0.03);
  const pic = k == null || k <= POSE.monte ? 0 : k < POSE.cede ? 1 - (1 - (k - POSE.monte) / (POSE.cede - POSE.monte)) ** 2.2 : 1 - entre(k, POSE.cede, POSE.coule);
  const psi = debit < 0.02 ? 0 : (PSI_EAU + PSI_FERME * ferme) * debit + PSI_INDIC * pic;
  return { psi, ferme, monte: k == null && ferme > SERREE + 0.005, pic, retombe: k != null && k >= POSE.cede && k < 0.9 };
}
