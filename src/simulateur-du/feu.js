// Incendie sur la foreuse, scénario « La foreuse prend feu » : état du feu et du système extincteur, étapes et fautes,
// questions du panneau de la mission et ce que font leurs réponses, FR et EN. Même code pour la page (main.js), la bulle
// (guide.js) et le contrôle sans navigateur (scripts/check-guide-du.mjs) : ni page ni scène ici.
//
// Manuel de l'utilisateur de la DU311 :
//   - p. 51 (2.7.1), « Combattez les incendies tel que suit » : 1 arrêter la machine ; 2 arrêt d'urgence le plus proche ;
//     3 extincteur portatif si possible ; 4 système d'extinction ; 5 se préparer aux nouveaux foyers ; 6 garder un moyen
//     de s'échapper, ne combattre le feu que sans risque excessif. L'eau n'éteint pas tous les feux ;
//   - p. 53 : machine bien à l'arrêt avant d'activer le système à la main ; extincteur portatif, étapes 2 à 5 : tirer la goupille,
//     sortir le pistolet et appuyer sur le levier, viser la base du feu à 4 m, appuyer sur le pistolet ;
//   - p. 54 : console ERIS (repère 5, p. 121) : soulever le couvercle, tenir l'interrupteur 5 s ; l'évacuation est
//     retardée de 10 s pour quitter la zone, la visibilité est réduite ensuite ;
//   - p. 55 : un retard peut intensifier l'incendie ; p. 73 : toujours activer le système à la main ;
//   - p. 76 : ne pas redémarrer avant d'avoir trouvé et réparé la cause ; signaler tous les incendies au superviseur ;
//   - p. 131 : l'alarme 2 (système activé) arrête la foreuse.
// Le manuel ne chiffre ni le délai pour réagir, ni la vitesse du feu, ni la durée de la décharge : LIMITES, CROIT, DECHARGE
// et JET sont des valeurs du simulateur.

const e = (fr, en) => ({ fr, en });

/** Interrupteur à tenir, puis retard de l'évacuation (s ; p. 54). */
export const TENIR = 5, RETARD = 10;
/** Secondes, valeurs du simulateur : arrêt d'urgence et activation après le départ du feu ; feu qui reprend sans être éteint. */
export const LIMITES = { arret: 12, systeme: 90, reprise: 15 };
const DECHARGE = 7, JET = 2.5, SANS_EXTINCTEUR = 25;
// Croissance du feu par seconde (1 : pleine force) : foreuse en marche, plus vite (« peut ajouter du carburant », p. 51)
const CROIT = { marche: 1 / 22, arret: 1 / 80, foyer: 1 / 30 };
const FOYER_MAX = 0.4;

/** t : secondes de marche avant le feu ; tFoyer : secondes, extincteur en main, avant qu'il reprenne. */
export const nouveauFeu = (t = 5, tFoyer = 5) => ({
  t, tFoyer,
  parti: false, age: 0, force: 0,          // force : 0 (rien) à 1 (plein feu), lue par l'image et le son
  forait: false, arret: false, bouton: false, // foreuse arrêtée ; arrêt d'urgence enfoncé
  choix: null, issue: false,               // extincteur laissé à sa place ; sortie prise
  actif: false, retard: 0, decharge: 0, eteint: false, depuis: 0,
  extincteur: false, enMain: 0, foyer: false, ageFoyer: 0, jet: 0, maitrise: false,
  loin: false,                             // opérateur trop loin du foyer pour l'extincteur portatif (feu-page.js)
});

/** Actionneur de la console (repère 5) : couvercle soulevé, système activé. Gardé avec l'état de la console. */
export const actionneur = (s) => (s.ext ??= { ouvert: false, actif: false });

const enMarche = (s) => s.pompe && !s.estop && !s.alarmes.length;
/** Une flamme brûle (feu de départ ou reprise). */
export const brule = (c) => !!c.feu?.parti && c.feu.force > 0;
/** S'approcher de la foreuse est un risque excessif (p. 51, étape 6) : premier feu pas encore éteint. */
export const interdit = (c) => !!c.feu?.parti && !c.feu.eteint;

/** Avance du feu, à chaque pas de la simulation. */
export function pasFeu(c, partie, dt) {
  const F = c.feu, s = c.s;
  const dire = (type) => partie.evenement({ type });   // redit à chaque pas : la partie ne compte une faute qu'une fois
  if (!F.parti) {
    // il part foreuse en marche ; arrêtée sans raison, il attend qu'elle reparte (comme la personne du scénario « Arrêt d'urgence »)
    if (enMarche(s) && (F.t -= dt) <= 0) Object.assign(F, { parti: true, forait: s.lock });
    return;
  }
  F.age += dt;
  if (s.estop) F.arret = F.bouton = true;
  else {
    // Drill Lock coupé par l'apprenant ; fini tout seul au bout de la course, ce n'est pas une réaction
    if (F.forait && !s.lock && c.vu('fin-course')) F.forait = false;
    if (!s.pompe || (F.forait && !s.lock)) F.arret = true;
    if (F.bouton) dire('feu-relache');
    else if (F.age > LIMITES.arret) dire('feu-arret-tard');
  }
  if (!F.eteint) {
    if (F.decharge) {
      F.decharge += dt;
      F.force = Math.max(0, F.force - dt / (DECHARGE * 0.7));
      if (F.decharge > DECHARGE && !F.force) F.eteint = true;
      return;
    }
    F.force = Math.min(1, F.force + dt * (enMarche(s) ? CROIT.marche : CROIT.arret));
    if (!F.actif) { if (F.age > LIMITES.systeme) dire('feu-perdu'); return; }
    if ((F.retard -= dt) > 0) return;
    F.decharge = dt;
    if (!F.issue) dire('feu-reste-pres');
    return;
  }
  if (F.maitrise) return;
  F.depuis += dt;
  if (F.extincteur && !F.loin) F.enMain += dt;
  // sans extincteur, le feu reprend quand même
  if (!F.foyer && (F.enMain > F.tFoyer || F.depuis > SANS_EXTINCTEUR)) { F.foyer = true; F.force = 0.02; }
  if (!F.foyer) return;
  if (F.jet) {
    F.jet += dt;
    F.force = Math.max(0, F.force - (dt * FOYER_MAX) / (JET * 0.8));
    if (F.jet > JET && !F.force) { F.jet = 0; F.foyer = false; F.maitrise = true; }
    return;
  }
  F.force = Math.min(FOYER_MAX, F.force + dt * CROIT.foyer);
  F.ageFoyer += dt;
  if (F.ageFoyer > LIMITES.reprise) dire('feu-reprise-tard');
}

/**
 * Geste sur l'actionneur de la console : 'couvercle' (le soulever), 'bref' (interrupteur lâché avant 5 s), 'actionner'
 * (tenu 5 s). Renvoie le nom du message (MESSAGES), ou null.
 */
export function gesteActionneur(c, partie, geste) {
  const X = actionneur(c.s), F = c.feu;
  if (geste === 'couvercle') { if (X.ouvert) return null; X.ouvert = true; return 'couvercle'; }
  if (!X.ouvert || X.actif) return X.actif ? 'deja' : null;
  if (geste === 'bref') return 'bref';
  if (!F?.parti) return 'sans-feu';
  if (enMarche(c.s)) partie.evenement({ type: 'feu-en-marche' });
  X.actif = F.actif = true;
  F.retard = RETARD;
  c.eris.alarme(2);
  return 'active';
}

/** Réponse à une question du panneau (QUESTIONS) ou bouton (BOUTONS_FEU). Renvoie le nom du message, ou null. */
export function repondreFeu(c, partie, id) {
  const F = c.feu;
  if (!F?.parti) return null;
  const ev = (type) => partie.evenement({ type });
  switch (id) {
    case 'distance':
      if (F.eteint) return 'a-prendre';
      F.choix = id; return id;
    case 'prendre':
      if (!F.eteint) { ev('feu-risque'); return 'risque'; }
      F.extincteur = true; return 'pris';
    case 'galerie': F.issue = true; return 'issue';
    case 'foreuse': ev('feu-sans-issue'); return 'sans-issue';
    case 'viser':
      if (!F.extincteur || F.jet) return null;
      if (F.loin) return 'loin';
      if (!F.foyer) return 'rien';
      F.jet = 1e-3; return 'jet';
    case 'signaler': c.signale = true; return 'signale';
    default: return null;
  }
}

/** Questions et boutons du panneau. Ordre des réponses fixe : la bonne n'est pas toujours la première. */
const QUESTIONS = {
  extincteur: { t: e('L’extincteur portatif est sur le palier de la foreuse. Que faire ?', 'The portable extinguisher is on the rig’s access platform. What do you do?'),
    choix: { prendre: e('Aller le prendre', 'Go and get it'), distance: e('Rester à distance', 'Stay at a distance') } },
  issue: { t: e('Par où s’éloigner ?', 'Which way do you move away?'),
    choix: { foreuse: e('Le long de la foreuse', 'Along the rig'), galerie: e('Par la galerie libre', 'Through the clear drift') } },
};
const BOUTONS_FEU = {
  viser: e('🧯 Viser la base des flammes', '🧯 Aim at the base of the flames'),
  signaler: e('Signaler l’incendie au superviseur', 'Report the fire to the supervisor'),
};

/** Question ou bouton à montrer maintenant (nom), ou null. Rien avant l'arrêt d'urgence : le panneau n'annonce pas le feu. */
export function demandeFeu(c) {
  const F = c.feu;
  if (!F?.bouton) return null;
  if (F.maitrise) return c.signale ? null : 'signaler';
  if (F.extincteur) return 'viser';
  if (F.actif && !F.issue) return 'issue';
  if (F.eteint || (!F.actif && !F.choix)) return 'extincteur';
  return null;
}
/** Contenu du panneau de la mission (HTML), ou ''. */
export function panneauFeu(c, t, esc) {
  const id = demandeFeu(c), Q = QUESTIONS[id], b = (k, x, cls = '') => `<button class="btn${cls}" id="m-feu-${k}" data-feu="${k}">${esc(t(x))}</button>`;
  if (Q) return `<div class="diag"><b>${esc(t(Q.t))}</b>${Object.entries(Q.choix).map(([k, x]) => b(k, x, ' petit')).join('')}</div>`;
  return id ? b(id, BOUTONS_FEU[id]) : '';
}

/** Ce que dit la page après un geste : [texte, ton]. */
export const MESSAGES = {
  couvercle: [e('Couvercle soulevé : tenir l’interrupteur enfoncé 5 secondes (p. 54).', 'Cover lifted: hold the switch down for 5 seconds (p. 54).'), 'info'],
  bref: [e('Lâché trop tôt : l’interrupteur se tient 5 secondes (p. 54).', 'Released too soon: the switch is held for 5 seconds (p. 54).'), 'warn'],
  'sans-feu': [e('Pas d’incendie : l’actionneur ne sert qu’en cas de feu. Rien n’est déclenché dans le simulateur.', 'No fire: the actuator is only for a fire. Nothing is discharged in the simulator.'), 'info'],
  deja: [e('Système extincteur déjà activé (alarme 2).', 'Fire suppression system already activated (alarm 2).'), 'info'],
  active: [e('Système activé : décharge dans 10 secondes (p. 54).', 'System activated: discharge in 10 seconds (p. 54).'), 'danger'],
  distance: [e('Juste : l’extincteur est à côté des flammes. On combat un feu seulement sans risque excessif (p. 51, étape 6).', 'Right: the extinguisher is next to the flames. Only fight a fire when there is no excessive risk (p. 51, step 6).'), 'ok'],
  risque: [e('Trop risqué : l’extincteur est à côté des flammes. Rester à distance (p. 51, étape 6).', 'Too risky: the extinguisher is next to the flames. Stay at a distance (p. 51, step 6).'), 'danger'],
  approche: [e('Trop près d’une foreuse en feu : s’éloigner (p. 51, étape 6).', 'Too close to a burning rig: move away (p. 51, step 6).'), 'danger'],
  eau: [e('Pas d’eau sur ce feu : elle n’éteint pas tous les feux. Le plus souvent, il faut un agent spécial ou de la poudre sèche (p. 51).', 'No water on this fire: water does not put out every fire. Most fires need a special agent or dry powder (p. 51).'), 'danger'],
  'a-prendre': [e('Flammes éteintes : prendre l’extincteur, le feu peut reprendre (p. 51, étape 5).', 'Flames out: take the extinguisher, the fire can start again (p. 51, step 5).'), 'warn'],
  pris: [e('Extincteur en main : tirer la goupille, sortir le pistolet, appuyer sur le levier. Si le feu reprend : viser la base des flammes à 4 m et appuyer sur le pistolet (p. 53, étapes 2 à 5).', 'Extinguisher in hand: pull the pin, take out the nozzle, press the lever. If the fire starts again: aim at the base of the flames from 4 m and squeeze the nozzle (p. 53, steps 2 to 5).'), 'ok'],
  issue: [e('Issue libre derrière soi, à distance de la foreuse (p. 51, étape 6 ; p. 54).', 'Clear way out behind you, at a distance from the rig (p. 51, step 6; p. 54).'), 'ok'],
  'sans-issue': [e('Non : la foreuse en feu couperait le passage. Garder une issue (p. 51, étape 6).', 'No: the burning rig would cut off the way. Keep a way out (p. 51, step 6).'), 'danger'],
  rien: [e('Pas de flammes : garder l’extincteur prêt et surveiller.', 'No flames: keep the extinguisher ready and watch.'), 'info'],
  loin: [e('Encore trop loin : viser la base des flammes à 4 m (p. 53).', 'Still too far: aim at the base of the flames from 4 m (p. 53).'), 'warn'],
  jet: null,
  signale: [e('Incendie signalé au superviseur. La foreuse reste arrêtée jusqu’à ce que la cause soit trouvée et réparée (p. 76).', 'Fire reported to the supervisor. The rig stays stopped until the cause has been found and repaired (p. 76).'), 'ok'],
};

/** Scénario noté. F : fautes communes des scénarios (scenarios.js). */
export const scenarioFeu = (F) => ({
  id: 'feu', page: 51, icone: '🔥',
  titre: e('La foreuse prend feu', 'The rig catches fire'),
  desc: e('Forage en cours. Garder l’œil sur toute la foreuse. Si un feu part : arrêter la foreuse, activer le système extincteur, garder une issue, surveiller la reprise. Suivre aussi le plan anti-incendie du lieu de travail (p. 51).',
    'Drilling in progress. Keep an eye on the whole rig. If a fire starts: stop the rig, activate the fire suppression system, keep a way out, watch for the fire starting again. Also follow the workplace fire plan (p. 51).'),
  depart: 'forage-en-cours', console: 'pret', feu: true,
  etapes: [
    // rien n'annonce le feu : l'étape n'est faite que si l'apprenant arrête la foreuse après son départ
    { t: e('Forer en surveillant toute la foreuse ; au moindre danger, l’arrêter', 'Drill while watching the whole rig; at the first sign of danger, stop it'), ok: (c) => c.feu.parti && c.feu.arret, page: 51 },
    { t: e('Enfoncer le bouton d’arrêt d’urgence le plus proche', 'Press the nearest emergency stop button'), ok: (c) => c.feu.parti && c.feu.bouton, page: 51 },
    { t: e('Extincteur portatif : regarder où sont les flammes et décider', 'Portable extinguisher: look where the flames are and decide'), ok: (c) => !!c.feu.choix || c.feu.actif, page: 51 },
    { t: e('Activer le système extincteur à la main : lever le couvercle, tenir l’interrupteur 5 secondes', 'Activate the fire suppression system by hand: lift the cover, hold the switch for 5 seconds'), ok: (c) => c.feu.actif, page: 54 },
    { t: e('S’éloigner avant la décharge (10 secondes), en gardant une issue', 'Move away before the discharge (10 seconds), keeping a way out'), ok: (c) => c.feu.issue, page: 54 },
    // étape courte : sur un petit téléphone (360 px), une troisième ligne sort du panneau replié ; les gestes de la p. 53 sont dits
    // dès que l'extincteur est en main (MESSAGES.pris)
    { t: e('Flammes éteintes : prendre l’extincteur portatif', 'Flames out: take the portable extinguisher'), ok: (c) => c.feu.extincteur, page: 54 },
    { t: e('Surveiller la foreuse, prêt à éteindre un nouveau foyer', 'Watch the rig, ready to put out a new fire'), ok: (c) => c.feu.maitrise, page: 51 },
    { t: e('Laisser la foreuse arrêtée et signaler l’incendie au superviseur', 'Leave the rig stopped and report the fire to the supervisor'), ok: (c) => c.feu.maitrise && c.signale && c.s.estop, page: 76 },
  ],
  fautes: [
    { id: 'arret-tard', pts: 20, page: 51, evt: 'feu-arret-tard', t: e(`Foreuse en feu laissée en marche plus de ${LIMITES.arret} s (délai du simulateur) : elle peut alimenter le feu`, `Burning rig left running for more than ${LIMITES.arret} s (simulator time limit): it can feed the fire`),
      geste: e('Bouton rouge (ou barre d’espace) dès que de la fumée ou des flammes se voient.', 'Red button (or space bar) as soon as smoke or flames can be seen.') },
    { id: 'systeme-en-marche', pts: 20, page: 53, evt: 'feu-en-marche', t: e('Système extincteur activé avant d’arrêter la foreuse', 'Fire suppression system activated before stopping the rig'),
      geste: e('Arrêt d’urgence d’abord, puis l’actionneur du système extincteur.', 'Emergency stop first, then the fire suppression system actuator.') },
    // 35 points : la vie de l'opérateur est en jeu, le scénario est à reprendre
    { id: 'risque', pts: 35, page: 51, evt: 'feu-risque', t: e('Approche d’une foreuse en feu : risque excessif', 'Approaching a burning rig: excessive risk'),
      geste: e('Rester à distance et activer le système extincteur depuis la console.', 'Stay at a distance and activate the fire suppression system from the console.') },
    { id: 'eau', pts: 15, page: 51, evt: 'feu-eau', t: e('Eau choisie pour combattre le feu', 'Water chosen to fight the fire'),
      geste: e('Système extincteur d’abord, puis extincteur portatif pour les nouveaux foyers.', 'Fire suppression system first, then the portable extinguisher for new fires.') },
    { id: 'feu-perdu', pts: 40, critique: true, page: 55, evt: 'feu-perdu', t: e(`Système extincteur pas activé après ${LIMITES.systeme} s (délai du simulateur) : le feu devient plus difficile à éteindre`, `Fire suppression system not activated after ${LIMITES.systeme} s (simulator time limit): the fire becomes harder to put out`),
      geste: e('Foreuse arrêtée : lever le couvercle rouge de la console et tenir l’interrupteur 5 secondes.', 'Rig stopped: lift the red cover on the console and hold the switch for 5 seconds.') },
    { id: 'reste-pres', pts: 15, page: 54, evt: 'feu-reste-pres', t: e('Encore près de la foreuse à la décharge : la poudre réduit la visibilité', 'Still near the rig at the discharge: the powder reduces visibility'),
      geste: e('Système activé : partir tout de suite, la décharge vient 10 secondes plus tard.', 'System activated: leave at once, the discharge comes 10 seconds later.') },
    { id: 'sans-issue', pts: 35, page: 51, evt: 'feu-sans-issue', t: e('Sortie choisie le long de la foreuse en feu : pas d’issue sûre', 'Way out chosen along the burning rig: no safe escape'),
      geste: e('S’éloigner par la galerie libre, la foreuse devant soi et l’issue derrière.', 'Move away through the clear drift, with the rig in front and the way out behind.') },
    { id: 'reprise-tard', pts: 15, page: 51, evt: 'feu-reprise-tard', t: e(`Nouveau foyer laissé plus de ${LIMITES.reprise} s (délai du simulateur)`, `New fire left for more than ${LIMITES.reprise} s (simulator time limit)`),
      geste: e('Extincteur en main, goupille tirée : dès que les flammes reviennent, viser leur base, à 4 m, et appuyer sur le pistolet (p. 53).', 'Extinguisher in hand, pin pulled: as soon as the flames come back, aim at their base, from 4 m, and squeeze the nozzle (p. 53).') },
    { id: 'relache', pts: 25, page: 76, evt: 'feu-relache', t: e('Arrêt d’urgence relâché sur une foreuse qui vient de brûler', 'Emergency stop released on a rig that has just burned'),
      geste: e('Garder le bouton enfoncé : ne rien redémarrer avant que la cause soit trouvée et réparée.', 'Keep the button pressed: restart nothing until the cause has been found and repaired.') },
    // arrêt d'urgence sans danger, avant le feu
    { ...F.estop, si: (c) => !c.feu.parti },
    F.matTrain,
  ],
});
