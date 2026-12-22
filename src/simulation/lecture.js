// Temps de lecture des lignes « En ce moment » (machine.phase(), sous le titre de l'étape). Les manœuvres se jouent en
// temps réel ; leurs lignes, écrites à mesure, passaient plus vite qu'on ne les lit (étape 5 : 15 mots en une
// demi-seconde). Chaque ligne reste donc à l'écran le temps de la lire, et les gestes gardent leur durée :
//   - quand la machine passe à la ligne suivante avant la fin de la lecture, la scène attend, entre ces deux lignes ;
//   - si quelque chose tourne ou tire (forage, treuil), rien ne s'arrête : la ligne suivante attend son tour, et si
//     plusieurs se sont accumulées on passe à la plus récente ;
//   - la dernière ligne d'une étape est lue avant que l'étape finisse.
// Logique seule, sans page ni scène (ecran.js l'affiche et arrête la scène).

const CARACTERES = 15, MOTS = 3; // lus par seconde (valeurs non validées) : la plus lente des deux compte
const PLANCHER = 2.5; // s, même pour deux mots
const RETARD = 0.7; // s de lecture qui débordent sur la ligne suivante sans arrêter la scène (un arrêt si court se verrait comme une saccade)
const PAS = 0.12; // s : plus long pas de la scène (0,1 s), pour voir venir la fin de l'étape

/** Secondes pour lire un texte. */
export const tempsLecture = (txt) => (txt ? Math.max(PLANCHER, txt.length / CARACTERES, txt.split(/\s+/).length / MOTS) : 0);

export function creerLecture() {
  let file = [null]; // lignes de la machine, la première est à l'écran, les autres attendent leur tour
  let vu = 0, arret = false; // secondes passées sous les yeux ; la scène attend
  let pAvant = 0, allure = 0; // avancement de l'étape à l'image d'avant ; sa vitesse (part de l'étape par seconde)
  return {
    /** Ligne à afficher (ou null). */
    get ligne() { return file[0]; },
    /** Part déjà lue de cette ligne, de 0 à 1. */
    get part() { const b = tempsLecture(file[0]); return b ? Math.min(1, vu / b) : 1; },
    get arret() { return arret; },
    /** Affiche tout de suite la ligne de la machine (saut d'étape, réglage coupé), ou passe à la suivante sans attendre. */
    sauter(txt = file[file.length - 1]) {
      if (txt !== file[0]) vu = 0; else if (file.length > 1 || arret) vu = tempsLecture(txt);
      file = [txt]; arret = false;
    },
    /** Une image de plus. dt : secondes ; txt : ligne de la machine ; p : avancement de l'étape, de 0 à 1 ;
     *  yeux : la ligne est sous les yeux, son temps compte ; libre : rien ne tourne ni ne tire, la scène peut attendre. */
    maj(dt, txt, { p = 0, yeux = true, libre = true } = {}) {
      if (p < pAvant) allure = 0; else if (!arret && dt > 0) allure = (p - pAvant) / dt;
      pAvant = p;
      const fin = allure > 0 && p + allure * PAS >= 1;
      if (yeux) vu += dt;
      if (txt !== file[file.length - 1]) file.push(txt);
      if (!libre && file.length > 2) file.splice(1, file.length - 2);
      if (file.length > 1 && vu >= tempsLecture(file[0])) { file.shift(); vu = 0; }
      const reste = tempsLecture(file[0]) - vu;
      arret = libre && (file.length > 1 || fin) && reste > (arret ? 0 : RETARD);
      return arret;
    },
  };
}
