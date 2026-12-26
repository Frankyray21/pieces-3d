// Le départ de la pompe (François, 2026-12-21 : « améliore animation de leau qui circule a aussi aspet éducatif ») : la cause
// d'abord, l'effet ensuite. L'eau vive n'apparaît pas partout d'un coup : un front clair part du bord de la vue (du côté de la
// foreuse), suit les tiges et arrive en VA secondes à la bille (tube vide pompé) ou à la bit, puis il remonte le long de la paroi.
//
// Tube vide pompé : la bille ferme le passage, la pression monte (coupe-pedago.js), puis une seconde poussée, claire, arrive sur
// la bille au moment où le tube part (COUPS.pousse, coupe-coups.js).
//
//   maj(e) → { x, y, force, eclat, xEclat } : l'eau vive qui descend est à gauche de x, celle qui remonte à droite de y (repère
//   du carottier) ; force, 0 à 1 : l'eau vive se voit ; eclat, 0 à 1, à xEclat : le trait clair en tête du front.
import * as THREE from 'three';

const VA = 0.8, REVIENT = 1.3; // s : jusqu'à la bille ou la bit, puis jusqu'au bord de la vue (valeurs non validées, réglées à l'œil)
const LOIN = 1e6;
const doux = (k) => (k <= 0 ? 0 : k >= 1 ? 1 : k * k * (3 - 2 * k));

/** Chapitre 4, « suis la goutte » (part du chapitre) : elle longe la tête jusqu'à l'épaulement, y bute (il ferme le passage) et s'efface ;
 *  elle reparaît aux ouvertures du corps supérieur et entre. Cinq arrêts de même durée (ARRETS_EAU, eau-tete.js). */
export const GOUTTE = { bute: 0.33, ferme: 0.38, entre: 0.42, arrets: 5 };

/** Chapitre 9 (part du chapitre) : la pompe s'arrête la première, avant que les tiges montent (elles partent à k 0,005 : u 0,076). Débit, 1 → 0.
 *  Valeurs non validées, réglées à l'œil. */
export const ARRET_POMPE = [0.008, 0.066];
export const pompeQuiArrete = (u) => 1 - doux((u - ARRET_POMPE[0]) / (ARRET_POMPE[1] - ARRET_POMPE[0]));

export function creerFront() {
  const q = { x: LOIN, y: -LOIN, force: 0, eclat: 0, xEclat: 0 };
  let t = 1e3, coulait = false;
  return {
    etat: q,
    /**
     * depuis : temps depuis que la pompe est ouverte (s ; la séquence le sait, même en pause), ou null : on le compte ici (en
     * direct). part : quand le tube vide part (même horloge), ou null. debit, opacite : débit de la pompe, eau vue (debitVu) ;
     * dt : temps réel de l'image (0 en pause) ; saut : on arrive d'un coup ; de, a : bord de la vue, bille ou bit ; ferme : la
     * bille arrête l'eau (rien ne remonte).
     */
    maj({ depuis, part = null, debit, opacite, dt, saut, de, a, ferme }) {
      const coule = debit > 0.02, court = part != null && part < 2.2 * VA; // (départ rapproché : un seul front, il arrive quand le tube part)
      if (depuis != null) t = court ? depuis - Math.max(0, part - VA) : depuis;
      else if (saut || !coule) t = 1e3;
      else if (!coulait) t = 0;
      else t += dt;
      coulait = coule;
      if (depuis != null) q.force = t >= 0 ? 1 : 0; else q.force = coule ? 1 : opacite;
      const p = doux(t / VA), g = Math.min(de, a - 0.4);
      q.x = t < 0 ? -LOIN : t < VA ? g + (a - g) * p : LOIN;
      q.y = ferme || t >= VA + REVIENT ? -LOIN : t < VA ? LOIN : a + (g - a) * ((t - VA) / REVIENT);
      q.eclat = t < 0 ? 0 : t < VA ? 1 : Math.max(0, 1 - (t - VA) / 0.5);
      q.xEclat = t < VA ? q.x : a;
      if (part != null && !court && t > part - VA) { // la seconde poussée : elle arrive quand le tube part
        const s = (t - part + VA) / VA;
        q.xEclat = g + (a - g) * doux(s); q.eclat = s < 1 ? Math.min(1, 5 * s) : Math.max(0, 1 - (s - 1) * 1.6);
      }
      return q;
    },
  };
}

/**
 * Flèches et traînées d'une nappe : même pas à l'écran de près comme de loin. Le pas idéal change (zoom, vue des tiges) : elles
 * s'effacent, le pas change, elles reviennent (elles ne glissent jamais). maj(u, P, dt, saut) : u, uniformes de la nappe (uT,
 * uPeriode) ; P, période voulue (s d'écoulement) ; rend leur opacité (0 à 1).
 */
export function creerPas() {
  let k = 1, neuf = true;
  return {
    maj(u, P, dt, saut) {
      const loin = Math.abs(Math.log(P / u.uPeriode.value)) > 0.45;
      if (neuf || saut) k = loin ? 0 : 1;
      k = THREE.MathUtils.clamp(k + (loin ? -dt : dt) * 5, 0, 1);
      if (loin && k < 0.02) { u.uT.value *= P / u.uPeriode.value; u.uPeriode.value = P; if (neuf || saut) k = 1; }
      neuf = false;
      return k;
    },
  };
}
