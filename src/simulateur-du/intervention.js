// « Réagir à une alarme » : ce qui se fait avant que quelqu'un touche un circuit de la foreuse (manuel p. 47 à 50).
// Tout arrêter par les boutons, faire cadenasser les panneaux haute tension et les batteries, faire purger l'air ou
// l'huile, et seulement ensuite faire corriger ; le verrou reste posé tant que le travail de tous n'est pas terminé
// (p. 49, étape 4). Logique seule, comme inspection-zone.js : la page (main.js) montre les boutons, la bulle
// (guide.js) les désigne, check-guide-du.mjs joue le tout sans navigateur.
const e = (fr, en) => ({ fr, en });

/** Boutons du panneau de la mission, une fois la cause trouvée (corriger, cadenas, purger), puis la cause corrigée (retirer). */
export const BOUTONS = {
  corriger: e('Faire corriger', 'Have it corrected'),
  cadenas: e('Faire cadenasser', 'Have it locked out'),
  purger: e('Faire purger la pression', 'Have the pressure bled off'),
  retirer: e('Faire retirer le verrou', 'Have the lock removed'),
};

/** Circuit où quelqu'un intervient (PANNES, scenarios.js : circuit) : l'air et l'huile se purgent avant d'ouvrir un raccord (p. 48). */
export const aPurger = (panne) => panne?.circuit === 'air' || panne?.circuit === 'huile';

/** État de la panne au début d'une partie. gestes : ordre des boutons à l'écran, tiré pour chaque partie (comme les causes). */
export const nouvellePanne = () => ({
  declenchee: false, def: null, trouvee: false, cadenas: false, purge: false, corrigee: false, erreurs: 0, faux: new Set(),
  gestes: ['corriger', 'cadenas', 'purger'].sort(() => Math.random() - 0.5),
});

/** Tout est arrêté : eau, air, compresseur et pompe hydraulique. */
export const toutArrete = (s) => !s.pompe && !s.compresseur && !s.eau && !s.air && !s.collar;
/** Foreuse prête pour le travail : cadenassée, et purgée si la cause est sur l'air ou l'huile. */
export const isolee = (P) => P.cadenas && (P.purge || !aPurger(P.def));

/**
 * Geste demandé par l'apprenant. Rend ce qui s'est passé (clé de MESSAGES) : 'marche' (le verrou ne se pose pas sur une
 * foreuse en marche), 'cadenas', 'avant-purge', 'purge' (huile) ou 'purge-air', 'sans-cadenas' et 'sans-purge' (fautes au bilan : personne ne
 * commence le travail), 'corrige' ou 'retire'.
 */
export function intervenir(ctx, partie, geste) {
  const P = ctx.panne, s = ctx.s;
  switch (geste) {
    case 'cadenas':
      if (s.pompe || s.compresseur) return 'marche';
      P.cadenas = true;
      tenirVerrou(ctx);
      return 'cadenas';
    case 'purger':
      if (!P.cadenas) return 'avant-purge';
      P.purge = true;
      return P.def?.circuit === 'air' ? 'purge-air' : 'purge';
    case 'corriger':
      if (!P.cadenas) { partie.evenement({ type: 'sans-cadenas' }); return 'sans-cadenas'; }
      if (!isolee(P)) { partie.evenement({ type: 'sans-purge' }); return 'sans-purge'; }
      P.corrigee = true;
      return 'corrige';
    default:
      P.cadenas = false;
      return 'retire';
  }
}

/** Verrou posé : ni moteur ni pompe ne démarre (p. 48 à 50). À chaque pas ; vrai si un démarrage vient d'être empêché. */
export function tenirVerrou(ctx) {
  const s = ctx.s;
  if (!ctx.panne.cadenas || toutArrete(s)) return false;
  const essai = s.pompe || s.compresseur;
  Object.assign(s, { pompe: false, compresseur: false, eau: false, air: false, collar: false, lock: false });
  return essai;
}

/** Ce que la page répond à l'apprenant (texte, ton du message). */
export const MESSAGES = {
  marche: [e('Arrêter d’abord le compresseur et la pompe hydraulique avec leur bouton : le verrou se pose interrupteur à l’arrêt (p. 50).', 'First stop the compressor and the hydraulic pump with their own buttons: the lock goes on with the switch off (p. 50).'), 'warn'],
  cadenas: [e('Verrou posé sur les panneaux haute tension et les batteries : rien ne peut démarrer (p. 48 à 50).', 'Lock on the high-voltage panels and the batteries: nothing can start (p. 48 to 50).'), 'ok'],
  'avant-purge': [e('Faire cadenasser d’abord : rien ne doit démarrer pendant le travail (p. 48).', 'Have the rig locked out first: nothing may start during the work (p. 48).'), 'warn'],
  purge: [e('Pression relâchée, ensembles de la foreuse abaissés ou tenus. Prudence : il peut en rester, même à 0 bar (p. 48).', 'Pressure released, rig assemblies lowered or held. Be careful: some may remain, even at 0 bar (p. 48).'), 'ok'],
  'purge-air': [e('Alimentation en air de la foreuse et du compresseur débranchée, puis pression relâchée dans le circuit d’air (p. 48).', 'Air supply to the rig and the compressor disconnected, then pressure released from the air circuit (p. 48).'), 'ok'],
  'sans-cadenas': [e('Personne ne touche à la foreuse : elle n’est pas cadenassée, elle peut démarrer pendant le travail (p. 48).', 'Nobody touches the rig: it is not locked out, it can start during the work (p. 48).'), 'danger'],
  'sans-purge': [e('Personne n’ouvre un raccord : la pression n’est pas purgée (p. 48).', 'Nobody opens a fitting: the pressure has not been bled off (p. 48).'), 'danger'],
  retire: [e('Travail de tous terminé, verrou retiré. Réinitialiser l’alarme, puis redémarrer.', 'Everyone’s work is done, lock removed. Reset the alarm, then restart.'), 'ok'],
  verrou: [e('Foreuse cadenassée : rien ne démarre. Le verrou se retire une fois le travail de tous terminé (p. 49, étape 4).', 'Rig locked out: nothing starts. The lock comes off once everyone’s work is done (p. 49, step 4).'), 'warn'],
};
