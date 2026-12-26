// Reprise du cycle d'une machine, pour l'écran de simulation (frise des étapes, Précédent / Suivant, pas à pas,
// répétition d'une étape). Utilisé par stm-1500.js, dr1500.js et cubex-5200.js.
//
// Le début de chaque étape de la tige en cours est noté (copie de l'état du cycle) au moment où le cycle y entre.
// allerEtape(i) remet l'état noté : avance, tige, mandrin, serre-tiges, tables, rotation, eau, air, compteurs… tels
// qu'ils étaient au début de l'étape. Une étape pas encore atteinte est rejointe en faisant tourner le cycle (forage
// très accéléré, sans rendu) : les compteurs (profondeur, tiges) avancent comme si le forage avait eu lieu.
// Au rebouclage (nouvelle tige), les notes de la tige finie sont gardées un moment : « Répéter » sur la dernière
// étape revient ainsi à la tige finie au lieu de sauter une tige entière.
//
// Fin de la séquence (François, 25 déc. 2026 : « quand le rack est vide, la séquence se termine au lieu d'un rack qui
// se remplit d'un coup ») : à la fin de la dernière étape, si le rack de la machine est vide, elle met e.fini et reste
// sur cette étape au lieu de reboucler. e.fini fait partie de l'état noté : revenir à une étape passée le remet à faux.
// recommencer() remet le chantier comme au départ (l'écran le fait derrière un fondu, ecran.js).

/**
 * @param {object} o
 * @param {object} o.e          état du cycle (e.etape, e.t…), modifié sur place
 * @param {Function} o.avancer  avancer(dt, accel) d'origine de la machine
 * @param {Function} o.copier   copie indépendante de l'état
 * @param {Function} o.remettre remettre(e, copie) : recopie un état noté dans e
 * @param {Function} o.brute    avancement brut de l'étape en cours (0 à 1, peut dépasser)
 * @param {number} o.nombre     nombre d'étapes
 * @param {number} o.rapide     accélération du forage pour rejoindre une étape plus loin
 * @param {object} [o.synthese] { i: { depuis: j, faire(copie) → copie } } : début d'une étape qui ne revient pas
 *                              dans le cycle d'une tige (mise en marche), construit d'après le début de l'étape j
 */
export function repriseCycle({ e, avancer, copier, remettre, brute, nombre, rapide, synthese = {} }) {
  let debuts = new Map(), finie = null;
  let suivi = -1, plus = 0; // progression : étape suivie et plus grande valeur rendue (jamais décroissante)
  const depart = copier(e); // état de départ (recommencer)
  const noter = () => debuts.set(e.etape, copier(e));
  noter();

  function avancerNote(dt, accel) {
    const avant = e.etape;
    avancer(dt, accel);
    if (e.etape === avant) return;
    if (e.etape < avant) { finie = debuts; debuts = new Map(); } // rebouclage : nouvelle tige
    noter();
  }

  function remettreNote(i, s) {
    remettre(e, copier(s));
    e.etape = i; e.t = 0;
    suivi = -1;
  }

  function allerEtape(i) {
    i = Math.max(0, Math.min(nombre - 1, Math.round(i)));
    if (debuts.has(i)) return remettreNote(i, debuts.get(i));
    const S = synthese[i];
    if (S && debuts.has(S.depuis)) {
      remettreNote(i, S.faire(copier(debuts.get(S.depuis))));
      debuts.set(i, copier(e));
      return;
    }
    // tout début d'une nouvelle tige : l'étape demandée est celle de la tige qui vient de finir (sauf la suivante :
    // « Suivant » continue sur la nouvelle tige au lieu de refaire la même sans fin)
    if (finie?.has(i) && debuts.size <= 1 && i !== e.etape + 1) {
      debuts = finie; finie = null;
      return remettreNote(i, debuts.get(i));
    }
    // plus loin dans le cycle : on le fait tourner jusqu'au début de l'étape i (jamais au-delà de la fin de la séquence)
    for (let k = 0; k < 40000 && e.etape !== i && !e.fini; k++) avancerNote(1 / 30, rapide);
    if (debuts.has(i) && e.etape === i) remettreNote(i, debuts.get(i));
  }

  function progression() {
    if (e.etape !== suivi) { suivi = e.etape; plus = 0; }
    const k = brute();
    plus = Math.max(plus, Math.min(1, Math.max(0, Number.isFinite(k) ? k : 0)));
    return plus;
  }

  /** Remet le chantier comme au départ : tiges au rack, profondeur, compteurs, aucune étape notée. */
  function recommencer() {
    for (const c of Object.keys(e)) if (!(c in depart)) delete e[c]; // (réglages ajoutés en route)
    remettre(e, copier(depart));
    debuts = new Map(); finie = null; suivi = -1;
    noter();
  }

  // premiere : première étape de chaque tige (la mise en marche ne revient pas dans le cycle d'une foreuse au diamant)
  return { avancer: avancerNote, allerEtape, progression, recommencer, premiere: synthese[0] ? 1 : 0 };
}
