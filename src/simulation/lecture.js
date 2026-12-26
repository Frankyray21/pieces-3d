// Temps de lecture des lignes « En ce moment » (machine.phase(), sous le titre de l'étape). Les manœuvres se jouent en
// temps réel ; leurs lignes, écrites à mesure, passaient plus vite qu'on ne les lit (étape 5 : 15 mots en une
// demi-seconde). Chaque ligne reste donc à l'écran le temps de la lire, et les gestes gardent leur durée :
//   - quand la machine passe à la ligne suivante avant la fin de la lecture, la scène attend, entre ces deux lignes ;
//   - si quelque chose tourne ou tire (forage, treuil), rien ne s'arrête : la ligne suivante attend son tour, et si
//     plusieurs se sont accumulées on passe à la plus récente ;
//   - la dernière ligne d'une étape est lue avant que l'étape finisse ;
//   - voix en marche : la ligne se lit à l'oreille, son temps part quand la voix la commence et finit avec la phrase.
// Consignes de sécurité (machine.consigne()) : la scène ne les attend pas, mais elles se lisent jusqu'au bout (creerRappel).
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
  let voixAvant = 0; // où en était la voix à l'image d'avant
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
     *  yeux : la ligne est sous les yeux, son temps compte ; libre : rien ne tourne ni ne tire, la scène peut attendre ;
     *  voix : 0 elle ne lit pas cette ligne (ou l'a lue), 1 le tour de la ligne vient, 2 elle la dit, null elle ne répond
     *  plus : la ligne se lit des yeux (voix.js, ligneEn). */
    maj(dt, txt, { p = 0, yeux = true, libre = true, voix = 0 } = {}) {
      if (p < pAvant) allure = 0; else if (!arret && dt > 0) allure = (p - pAvant) / dt;
      pAvant = p;
      const fin = allure > 0 && p + allure * PAS >= 1;
      if (voix !== voixAvant) { vu = voixAvant === 2 && voix !== null ? tempsLecture(file[0]) : 0; voixAvant = voix; } else if (voix ? voix === 2 : yeux) vu += dt;
      if (txt !== file[file.length - 1]) file.push(txt);
      if (!libre && file.length > 2) file.splice(1, file.length - 2);
      if (file.length > 1 && !voix && vu >= tempsLecture(file[0])) { file.shift(); vu = 0; }
      const reste = tempsLecture(file[0]) - vu;
      // (voix : jusqu'au bout de la phrase, sauf si elle va finir : même saccade)
      const attendre = voix ? arret || file.length > 2 || Math.abs(reste) > RETARD : reste > (arret ? 0 : RETARD);
      arret = libre && (file.length > 1 || fin) && attendre;
      return arret;
    },
  };
}

const ETAT = /^(?:Voyant|Porte|Treuil|L'aide-foreur)/; // consigne qui dit l'état du moment (porte, voyant) : plus vraie dès qu'une autre la remplace
const COURT = 1; // s de lecture qui manquent : trop peu pour garder la consigne

/** Consignes de sécurité : la nouvelle paraît tout de suite ; la règle qu'elle remplace avant la fin de sa lecture reste
 *  dessous le temps qui lui manque, aussi après « Suivant » ou avec le temps de lecture coupé. */
export function creerRappel() {
  let consigne = null, vu = 0; // de la machine ; secondes passées sous les yeux
  let suite = []; // à finir de lire, une à la fois : { texte, reste }
  return {
    /** Une image de plus. c : consigne de la machine (ou null) ; saute : l'étape vient d'être choisie ; montree : la carte est à l'écran ;
     *  yeux : rien ne la couvre. Rend { haut, bas } : consigne à sa place, rappel dessous (ou null). */
    maj(dt, c, { saute = false, montree = true, yeux = true } = {}) {
      if (!montree) suite = [];
      else if (yeux) { if (suite.length) suite[0].reste -= dt; else vu += dt; }
      if (c !== consigne) {
        const reste = tempsLecture(consigne) - vu;
        if (montree && reste > COURT && (!ETAT.test(consigne) || (!c && !saute))) suite = [...suite.slice(0, 1), { texte: consigne, reste }]; // (celle qu'on lit, et la plus récente)
        consigne = c; vu = 0;
      }
      suite = suite.filter((x) => x.reste > 0 && x.texte !== c);
      const rappel = suite[0]?.texte || null;
      return { haut: c || rappel, bas: c ? rappel : null };
    },
  };
}
