// Coupe du trou (coupe.js) : « Lever », dans la vue « Bit » ouverte. La fin de passe jouée là où l'on regarde, à la recette
// de l'étape 10 : on lève les rods (tiges), le core lifter (arrache-carotte) descend dans son cône et serre, le temps
// ralentit, le core (carotte) casse au fond, « casse ! ». Puis tout reste levé : on tourne autour, on regarde. « Remettre » :
// le core reprend sa place.
// Moments k de la fin de passe : COUPS (coupe-coups.js) ; durées (s) : valeurs non validées, à l'œil.
import { COUPS, VITESSES } from './coupe-coups.js';

const A = COUPS.fond - 0.002, B = COUPS.casse - 0.0005, C = COUPS.casse + 0.0035, FIN = 0.0995; // (FIN : juste avant que l'overshot parte, k 0,1)
const TEMPS = [[0.005, 0.024, 2.8], [0.024, A, 2.2], [A, B, 3.2, 'r'], [B, C, 1.5, 'r'], [C, FIN, 2.4]]; // [de, à, durée, ralenti]
const DUREE = TEMPS.reduce((s, q) => s + q[2], 0);

/** surChange() : levé, remis ou fini (le bouton suit). */
export function creerLever(surChange = () => {}) {
  let t = null, fige = false; // t : s depuis le début ; négatif : le core finit d'entrer ; null : rien de levé ; fige : essais
  const E = {
    k: null, dt: 0, marque: '',
    get on() { return t != null; },
    /** Ça joue (la vue se redessine, foreuse en pause aussi). */
    get joue() { return t != null && t < DUREE + 1; },
    /** attend : temps laissé au core pour entrer dans le tube (s). a : figé là (essais, captures). */
    lancer(attend = 0, a = null) { t = a ?? -attend; fige = a != null; surChange(); },
    remettre() { if (t == null) return false; t = E.k = null; E.marque = ''; surChange(); return true; },
    /** Avance et rend k (null : rien de levé, ou le core entre encore). */
    maj(dt) {
      if (t == null) return null;
      const avant = t;
      if (!fige) t += dt;
      if (t < 0) { E.dt = dt; return null; }
      let s = 0, q = TEMPS[TEMPS.length - 1], k = FIN;
      for (const x of TEMPS) { if (t < s + x[2]) { q = x; k = x[0] + ((x[1] - x[0]) * (t - s)) / x[2]; break; } s += x[2]; }
      E.marque = t < DUREE ? q[3] || '' : '';
      E.dt = t < DUREE && !fige ? dt * (VITESSES[E.marque] ?? 1) : 0; // (levé : plus rien ne bouge)
      if (avant < DUREE && t >= DUREE) surChange();
      return (E.k = k);
    },
  };
  return E;
}
