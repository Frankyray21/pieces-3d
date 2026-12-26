// Textes du simulateur d'opérateur des foreuses Sandvik DU, en français et en anglais.
// La langue vient de ?lang=en ou du choix gardé sur l'appareil ; le français est la langue par défaut.

const CLE = 'du-sim-langue';
let langue = 'fr';
try {
  const q = new URLSearchParams(location.search).get('lang');
  langue = q === 'en' || q === 'fr' ? q : (localStorage.getItem(CLE) === 'en' ? 'en' : 'fr');
} catch (e) { /* stockage refusé : français */ }

export const lang = () => langue;
export const en = () => langue === 'en';
export function changerLangue(l) {
  langue = l === 'en' ? 'en' : 'fr';
  try { localStorage.setItem(CLE, langue); } catch (e) { /* rien */ }
  document.documentElement.lang = langue;
}

/** Texte bilingue : t({ fr, en }) ou t('cle'). */
export function t(x, ...args) {
  if (x && typeof x === 'object') return x[langue] ?? x.fr;
  const e = TEXTES[x];
  if (!e) return String(x);
  const s = e[langue === 'en' ? 1 : 0];
  return typeof s === 'function' ? s(...args) : s;
}

const TEXTES = {
  titre: ['Simulateur opérateur — foreuses Sandvik DU', 'Operator simulator — Sandvik DU drill rigs'],
  titre_court: ['Simulateur DU', 'DU simulator'],
  essai: ['formation', 'training'],
  chargement: ['Chargement de la foreuse…', 'Loading the drill rig…'],
  scenarios: ['Scénarios', 'Scenarios'],
  modeles: ['Modèle', 'Model'],
  aide: ['Aide', 'Help'],
  qr: ['Code QR', 'QR code'],
  son_on: ['🔊 Son', '🔊 Sound'],
  son_off: ['🔇 Son', '🔇 Sound'],
  vue: ['Vue', 'View'],
  vue_op: ['Opérateur', 'Operator'],
  vue_ens: ['Ensemble', 'Overview'],
  vue_mat: ['Mât', 'Mast'],
  vue_haut: ['Dessus', 'Top'],
  marcher: ['🚶 Se déplacer', '🚶 Walk'],
  marche_titre: ['Se déplacer dans la galerie à hauteur d’yeux (touche M)', 'Walk around the drift at eye level (M key)'],
  arroser: ['💧 Arroser', '💧 Hose down'],
  arroser_titre: ['Arroser à la buse de lavage : le foreur va la chercher à l’arrière droit de la foreuse (touche G)', 'Hose down with the wash nozzle: the driller goes to fetch it at the right rear of the rig (G key)'],
  arroser_va: ['Le foreur va chercher la buse de lavage à l’arrière droit de la foreuse…', 'The driller is going to fetch the wash nozzle at the right rear of the rig…'],
  arroser_deja: ['La buse est en main : viser avec le rond, puis « Arroser » (ou touche G).', 'The nozzle is in hand: aim with the ring, then “Spray” (or G key).'],
  marche_aide: ['Vous marchez : glisser pour tourner la tête ; avancer avec W A S D ou les flèches du clavier, les flèches à l’écran ou la molette. M ou Échap pour revenir.',
    'You are walking: drag to look around; move with W A S D or the arrow keys, the on-screen arrows or the wheel. M or Esc to go back.'],
  marche_sortir: ['Revenir à la télécommande', 'Back to remote'],
  marche_sure: ['Hors de la zone de danger', 'Outside the danger zone'],
  marche_zone: ['Zone de danger : machine arrêtée seulement', 'Danger zone: rig stopped only'],
  marche_danger: ['DANGER : machine en marche, sortez de la zone', 'DANGER: rig running, get out of the zone'],
  marche_alerte: ['Personne ne doit se tenir dans la zone de danger de la foreuse en marche (p. 39) : reculez (limite du simulateur : 1,5 m de la machine).',
    'Nobody may stand in the danger zone of the running rig (p. 39): step back (simulator limit: 1.5 m from the machine).'],
  console: ['Console ERIS', 'ERIS console'],
  plier: ['Replier la console', 'Hide console'],
  deplier: ['Afficher la console', 'Show console'],
  // écran ERIS (console.js) : bouton ⤢ et ligne d'état lisible (mode, couche, alarmes actives)
  ecran_agrandir: ['Agrandir l’écran ERIS', 'Enlarge the ERIS screen'],
  ecran_reduire: ['Réduire l’écran ERIS', 'Shrink the ERIS screen'],
  ecran_etat: ['Écran ERIS : mode, couche et alarmes actives', 'ERIS screen: mode, layer and active alarms'],
  ecran_eteint: ['Écran ERIS éteint', 'ERIS screen off'],
  // déplacement : vérification de la zone (p. 161, étape 4 ; p. 39)
  zone_libre: ['Zone vérifiée : ni personne ni obstacle sur le trajet, câble de 600 V dégagé', 'Area checked: no people or obstacles on the way, 600 V cable clear'],
  zone_libre_ok: ['Zone vérifiée. Avertir ensuite avec l’avertisseur (Horn) avant de bouger (p. 161, étape 7).', 'Area checked. Then warn with the horn before moving (p. 161, step 7).'],
  // témoin orange des signaux de déplacement du panneau ERIS (p. 30)
  temoin_dep_on: ['Témoin de déplacement : déplacement en cours', 'Travel light: travelling'],
  temoin_dep_off: ['Témoin de déplacement : éteint (machine à l’arrêt)', 'Travel light: off (rig stopped)'],
  // tablette et téléphone (mise-en-page.js) : tiroir des réglages, étape en cours du panneau replié
  reglages: ['Réglages', 'Settings'],
  etape_n: [(i, n) => `Étape ${i} sur ${n}`, (i, n) => `Step ${i} of ${n}`],
  fermer: ['Fermer', 'Close'],
  vitesse: ['Pénétration', 'Penetration'],
  vitesse_titre: ['Vitesse de pénétration dans le roc (les manœuvres restent en temps réel)', 'Rock penetration speed (handling stays in real time)'],
  libre: ['Conduite libre', 'Free operation'],
  libre_desc: ['La machine est à vous : aucune note, aucune consigne.', 'The rig is yours: no score, no instructions.'],
  commencer: ['Commencer', 'Start'],
  recommencer: ['Recommencer', 'Restart'],
  abandonner: ['Arrêter le scénario', 'Stop the scenario'],
  revoir_bilan: ['Revoir le bilan', 'See the results again'],
  suivant: ['Scénario suivant', 'Next scenario'],
  menu: ['Menu', 'Menu'],
  reussi: ['Réussi', 'Passed'],
  echoue: ['À reprendre', 'Try again'],
  note: ['Note', 'Score'],
  temps: ['Temps', 'Time'],
  fautes: ['Fautes', 'Faults'],
  aucune_faute: ['Aucune faute.', 'No faults.'],
  progression: [(n, k) => `${n} scénario${n > 1 ? 's' : ''} réussi${n > 1 ? 's' : ''} sur ${k}`, (n, k) => `${n} of ${k} scenario${k > 1 ? 's' : ''} passed`],
  effacer: ['Effacer mes résultats', 'Clear my results'],
  effacer_ok: ['Résultats effacés.', 'Results cleared.'],
  meilleur: ['Meilleure note', 'Best score'],
  essais: [(n) => `${n} essai${n > 1 ? 's' : ''}`, (n) => `${n} ${n > 1 ? 'tries' : 'try'}`],
  // deux touchers pour effacer les résultats ou arrêter un scénario (le second dans les 5 s)
  confirmer: ['Toucher encore pour confirmer', 'Tap again to confirm'],
  historique: ['Derniers essais', 'Recent tries'],
  retour_pieces: ['Retour aux pièces 3D', 'Back to 3D parts'],
  alarme: ['Alarme', 'Alarm'],
  insp_conforme: ['conforme', 'OK'],
  insp_defaut: ['défaut', 'defect'],
  debut: ['Pour commencer', 'Getting started'],
  // numéro et étapes du scénario de démarrage : tirés de la liste des scénarios (bilan.js, texteDebut)
  debut_texte: [(n, titre, suite) => `Lancer le scénario ${n}, « ${titre} » (menu Scénarios), et suivre la bulle d’aide : ${suite}.`,
    (n, titre, suite) => `Start scenario ${n}, “${titre}” (Scenarios menu), and follow the help bubble: ${suite}.`],
  a_faire: ['À faire ensuite', 'Do next'],
  // bilan d'une partie (bilan.js)
  etape_no: [(n) => `étape ${n}`, (n) => `step ${n}`],
  bon_geste: ['À faire :', 'Do this:'],
  demo_partie: ['La démonstration a joué une partie de ce scénario : ce résultat n’est pas enregistré dans votre progression.', 'The demonstration played part of this scenario: this result is not saved in your progress.'],
  pages_du311: ['Pages : manuel de l’utilisateur de la DU311 (même télécommande ERIS).', 'Pages: DU311 operator’s manual (same ERIS remote).'],
  etapes: ['étapes', 'steps'],
  raison_etapes: ['Étapes non terminées.', 'Steps not completed.'],
  raison_critique: ['Faute critique :', 'Critical fault:'],
  raison_note: ['Note sous 70 : il faut au moins 70 pour réussir.', 'Score under 70: 70 is needed to pass.'],
  arret_critique: ['Partie arrêtée :', 'Scenario stopped:'],
  a_refaire: ['À refaire', 'To redo'],
  avec_aide: ['avec la bulle d’aide', 'with the help bubble'],
  sans_aide: ['sans la bulle d’aide', 'without the help bubble'],
  refaire_seul: ['Réussi avec la bulle d’aide. Refaire sans elle : ✕ dans la bulle « Comment faire » la masque, « ? » la remontre.', 'Passed with the help bubble. Do it again without it: ✕ in the “How to” bubble hides it, “?” shows it again.'],
  regle_reussite: ['Pour réussir : toutes les étapes, 70 ou plus, aucune faute critique.', 'To pass: all steps, 70 or more, no critical fault.'],
  // choix de l'alarme par le formateur (menu, scénario des alarmes)
  alarme_choix: ['Alarme :', 'Alarm:'],
  alarme_hasard: ['au hasard', 'random'],
  alarme_no: [(n) => `n° ${n}`, (n) => `no. ${n}`],
  // vanne d'entrée d'eau de la mine (scénario de démarrage ; p. 169, AVIS p. 152)
  vanne_texte: ['Robinet à bille de l’arrivée d’eau de l’unité. Ouvrir l’alimentation en eau de la mine, puis cette vanne, avant de démarrer le compresseur : l’eau de la mine alimente le refroidisseur final (p. 169, étapes 4-5 ; AVIS p. 152).', 'Ball valve of the unit water inlet. Open the mine water supply, then this valve, before starting the compressor: mine water feeds the aftercooler (p. 169, steps 4-5; NOTICE p. 152).'],
  vanne_ouverte: ['vanne ouverte', 'valve open'],
  vanne_fermee: ['vanne fermée', 'valve closed'],
  vanne_ouvrir: ['Ouvrir la vanne', 'Open the valve'],
  vanne_fermer: ['Fermer la vanne', 'Close the valve'],
  // inspection : réponse attendue, montrée une fois la liste rendue
  insp_attendu: ['attendu', 'expected'],
  // arrêt d'urgence (scénario « urgence ») : ligne neutre après l'arrêt, signalement du quasi-accident (p. 32)
  arret_attente: ['Arrêt d’urgence enclenché : attendre que la zone soit dégagée (p. 46).', 'Emergency stop pressed: wait until the zone is clear (p. 46).'],
  reprise_attente: ['Arrêt d’urgence enfoncé sans danger : le relâcher, réinitialiser l’alarme (SYSTEM, couche Error, Reset) et redémarrer la pompe hydraulique pour reprendre le travail (p. 45, 46).', 'Emergency stop pressed with no danger: release it, reset the alarm (SYSTEM, Error layer, Reset) and restart the hydraulic pump to resume work (p. 45, 46).'],
  reprise_arret: ['Machine arrêtée : console allumée, redémarrer la pompe hydraulique (SYSTEM, couche Start ; p. 125) pour reprendre le travail.', 'Rig stopped: with the console on, restart the hydraulic pump (SYSTEM, Start layer; p. 125) to resume work.'],
  signaler: ['Signaler le quasi-accident', 'Report the near miss'],
  signale_ok: ['Quasi-accident signalé au superviseur.', 'Near miss reported to the supervisor.'],
  conforme: ['✔ Conforme', '✔ OK'],
  defaut: ['✖ Défaut', '✖ Defect'],
  inspecte: ['inspecté', 'inspected'],
  qr_titre: ['Ouvrir le simulateur sur une autre tablette', 'Open the simulator on another tablet'],
  qr_aide: ['Balayez le code avec l’appareil photo de la tablette ou du téléphone.', 'Scan the code with the tablet or phone camera.'],
  qr_reseau: ['Ouvrez-le une fois avec du réseau avant de descendre, puis attendez « Prêt hors ligne » : il s’ouvrira ensuite sans réseau.', 'Open it once with a network before going underground and wait for “Ready offline”: after that it opens without a network.'],
  qr_ios: ['Sur iPad et iPhone, ajoutez-le à l’écran d’accueil : sinon Safari peut l’effacer après 7 jours sans visite.', 'On iPad and iPhone, add it to the Home Screen: otherwise Safari may erase it after 7 days without a visit.'],
  hors_ligne: ['Hors ligne', 'Offline'],
  // usage hors ligne (hors-ligne.js) : état de l'appareil dans la fenêtre du code QR, messages
  hl_pret: ['Cet appareil : prêt hors ligne.', 'This device: ready offline.'],
  hl_attente: ['Cet appareil : préparation de l’usage hors ligne…', 'This device: preparing offline use…'],
  hl_echec: ['Cet appareil : pas encore prêt hors ligne. Rouvrez le simulateur avec du réseau.', 'This device: not ready offline yet. Reopen the simulator with a network.'],
  hl_impossible: ['Ce navigateur ne peut pas garder le simulateur pour l’usage hors ligne.', 'This browser cannot keep the simulator for offline use.'],
  hl_dev: ['Version de développement : pas d’usage hors ligne.', 'Development build: no offline use.'],
  hl_pret_toast: ['Prêt hors ligne : le simulateur s’ouvrira aussi sans réseau.', 'Ready offline: the simulator will also open without a network.'],
  hl_nouvelle: [(v) => `Version v${v} prête hors ligne : elle s’ouvrira au prochain chargement.`, (v) => `Version v${v} ready offline: it will open on the next load.`],
  aide_reseau: ['Ces liens ouvrent le site Catalogue équipement 3D : ils demandent le réseau.', 'These links open the Catalogue équipement 3D site: they need a network.'],
  estop: ['ARRÊT\nD’URGENCE', 'EMERGENCY\nSTOP'],
  estop_rel: ['Relâcher :\ntenir 1 s', 'Release:\nhold 1 s'],
  marche: ['Marche/arrêt', 'On/off'],
  touche_mode: ['Mode', 'Mode'],
  tram_maintenir: ['tenir le bouton ou la touche 5 ; un clic de souris ou un appui bref le verrouille', 'hold the button or key 5; a mouse click or a quick tap locks it'],
  manette_g: ['Manette gauche', 'Left joystick'],
  manette_d: ['Manette droite', 'Right joystick'],
  profondeur: ['Profondeur', 'Depth'],
  tiges: ['Tiges', 'Rods'],
  train: ['Train', 'String'],
  percussion: ['percussion', 'percussion'],
  plaque_engagee: ['plaque engagée', 'slip plate in'],
  pinces_serrees: ['pinces serrées', 'clamp closed'],
  pinces_guide: ['pinces en guide', 'clamp guiding'],
  pinces_ouvertes: ['pinces ouvertes', 'clamp open'],
  tete_libre: ['tête libre', 'head free'],
  meplats: ['méplats alignés', 'flats aligned'],
  joint_casse: ['joint cassé', 'joint broken'],
  cannelure: ['piston cannelé', 'spline piston'],
  abandon: ['Scénario arrêté : résultat non enregistré.', 'Scenario stopped: result not saved.'],
  bientot: ['en préparation', 'in preparation'],
  modele_du311: ['DU311 · sur roues', 'DU311 · wheeled'],
  modele_du311t: ['DU311-T · sur chenilles', 'DU311-T · tracked'],
  modele_du411: ['DU411', 'DU411'],
  modele_du412i: ['DU412i', 'DU412i'],
  modele_dispo: ['Simulateur complet', 'Full simulator'],
  modele_t: ['Déplacement sur chenilles, mise en place et repli du mât.', 'Tramming on tracks, mast set-up and fold-down.'],
  modele_manuel: ['Manuel d’opération à obtenir.', 'Operator’s manual needed.'],
  page: ['p.', 'p.'],
  version: ['version', 'version'],
  // qualité de l'image (qualite.js, menu) : niveau choisi gardé sur l'appareil
  qualite: ['Qualité de l’image', 'Image quality'],
  qualite_auto: ['Auto', 'Auto'],
  qualite_haute: ['Haute', 'High'],
  qualite_moyenne: ['Moyenne', 'Medium'],
  qualite_basse: ['Basse', 'Low'],
  qualite_detectee: [(n) => `En automatique : ${n} pour cet appareil.`, (n) => `Automatic: ${n} for this device.`],
  qualite_note: ['La netteté change tout de suite ; l’éclairage et le détail au prochain chargement.', 'Sharpness changes at once; lighting and detail at the next load.'],
  qualite_recharger: ['Recharger pour appliquer', 'Reload to apply'],
  qualite_baissee: ['Images lentes : netteté réduite pour garder la fluidité.', 'Slow frames: sharpness lowered to stay smooth.'],
  // affichage interrompu (contexte WebGL perdu), erreur dans la boucle
  contexte_perdu: ['Affichage interrompu : il revient seul ; sinon, rechargez la page.', 'Display interrupted: it comes back by itself; otherwise reload the page.'],
  contexte_recharger: ['Affichage interrompu : rechargez la page pour retrouver la foreuse.', 'Display interrupted: reload the page to bring the drill rig back.'],
  recharger: ['Recharger', 'Reload'],
  maj_dispo: [(v) => `Nouvelle version v${v} prête : recharger pour l’ouvrir (le scénario en cours sera perdu).`, (v) => `New version v${v} ready: reload to open it (the scenario in progress will be lost).`],
  erreur_boucle: ['Erreur du simulateur : recharger la page.', 'Simulator error: reload the page.'],
};

// ------------------------------------------------------------------ console ERIS : messages en anglais

// Le modèle de la console (prise-en-main/eris.js) écrit ses messages en français. En anglais, on les traduit ici ;
// un message inconnu garde le libellé anglais de l'écran de la machine.
const ERIS_EN = new Map(Object.entries({
  'Alarme « Arrêt d’urgence ERIS 1 activé » : la réinitialiser d’abord (mode SYSTEM, couche Error, Reset). Elle permet seulement de redémarrer.': 'Alarm “ERIS emergency stop 1 activated”: reset it first (SYSTEM mode, Error layer, Reset). It only allows a restart.',
  'Alarme « Bas niveau d’eau de la mine » active : la pompe à eau est arrêtée.': 'Alarm “Low mine water” active: the water pump is stopped.',
  'Alarmes actives.': 'Active alarms.',
  'Appliquer et maintenir la rotation vers l’avant ET l’avance vers l’avant avec la manette droite, puis appuyer sur Drill Lock.': 'Apply and hold rotation forward AND feed forward with the right joystick, then press Drill Lock.',
  'Arrêt d’urgence actionné : aucune fonction.': 'Emergency stop pressed: no function.',
  'Arrêt d’urgence actionné : relâcher le bouton, réinitialiser l’alarme dans la couche Error, puis redémarrer.': 'Emergency stop pressed: release the button, reset the alarm in the Error layer, then restart.',
  'Arrêt d’urgence actionné : toutes les fonctions en cours sont arrêtées. Il reste actionné jusqu’à sa réinitialisation manuelle.': 'Emergency stop pressed: all running functions are stopped. It stays pressed until it is manually reset.',
  'Aucune alarme active à réinitialiser.': 'No active alarm to reset.',
  'Aucune alarme active.': 'No active alarm.',
  'Aucune fonction sur cet axe dans cette couche.': 'No function on this axis in this layer.',
  'Bouton d’arrêt d’urgence relâché. Réinitialiser l’alarme dans la couche Error, puis redémarrer ce qui doit l’être : la réinitialisation ne redémarre pas la machine.': 'Emergency stop released. Reset the alarm in the Error layer, then restart what is needed: the reset does not restart the rig.',
  'Commande inactive (voyant CONTROL gris) : les modes Déplacement, Mise en place et Forage ne peuvent pas être sélectionnés. Mode SYSTEM, couche Start : appuyer sur Control.': 'Control inactive (CONTROL light grey): Tram, Setup and Drill modes cannot be selected. SYSTEM mode, Start layer: press Control.',
  'Compresseur arrêté : le démarrer en mode SYSTEM, couche Start, avant l’air de forage.': 'Compressor stopped: start it in SYSTEM mode, Start layer, before drill air.',
  'Configuration quittée.': 'Configuration closed.',
  'Console allumée : mode SYSTEM, couche Start (démarrage).': 'Console on: SYSTEM mode, Start layer.',
  'Console allumée, arrêt d’urgence ERIS actionné : relâcher le bouton, puis réinitialiser l’alarme (couche Error).': 'Console on, ERIS emergency stop pressed: release the button, then reset the alarm (Error layer).',
  'Console prête : contrôle pris, pompe hydraulique et compresseur en marche.': 'Console ready: control taken, hydraulic pump and compressor running.',
  'Console éteinte.': 'Console off.',
  'Dernière alarme de la liste.': 'Last alarm in the list.',
  'Diagnostic : l’état des contrôleurs VMM et des manettes est indiqué par la couleur (orange : communication correcte).': 'Diagnostic: the colour shows the state of the VMM controllers and joysticks (orange: communication OK).',
  'Historique des alarmes.': 'Alarm history.',
  'Horn : l’avertisseur sonore retentit.': 'Horn: the horn sounds.',
  'La console est éteinte : interrupteur marche/arrêt.': 'The console is off: on/off switch.',
  'Maintenir Tram Enable : sans lui, les pointeurs disparaissent et le déplacement est désactivé.': 'Hold Tram Enable: without it the pointers disappear and tramming is disabled.',
  'Manette droite relâchée : la vitesse d’avance devient automatique, la rotation revient à la vitesse du dernier verrouillage.': 'Right joystick released: feed speed becomes automatic, rotation returns to the last locked speed.',
  'Mast Slide : la manette droite (gauche/droite) fait glisser le mât.': 'Mast Slide: the right joystick (left/right) slides the mast.',
  'Pompe hydraulique arrêtée : la démarrer en mode SYSTEM, couche Start (Hydraulic Pump).': 'Hydraulic pump stopped: start it in SYSTEM mode, Start layer (Hydraulic Pump).',
  'Pompe hydraulique arrêtée.': 'Hydraulic pump stopped.',
  'Première alarme de la liste.': 'First alarm in the list.',
  'Profondeur de trou prédéfinie atteinte : le forage s’arrête automatiquement et l’avance est ramenée en arrière pendant deux secondes.': 'Preset hole depth reached: drilling stops automatically and the feed backs off for two seconds.',
  'Profondeur du trou remise à zéro.': 'Hole depth reset.',
  'Profondeur totale remise à zéro.': 'Total depth reset.',
  'Relâcher d’abord le bouton d’arrêt d’urgence (le tourner ou le tirer).': 'Release the emergency stop button first (turn or pull it).',
  'Silence : silence de l’alarme. L’alarme reste active jusqu’à sa réinitialisation.': 'Silence: alarm silenced. The alarm stays active until it is reset.',
  'Touche Mode maintenue : déplacer la manette gauche vers la gauche ou la droite pour changer de mode.': 'Mode key held: move the left joystick left or right to change mode.',
  'Tram Enable maintenu : l’axe de la manette est activé pour le déplacement. Pousser : l’unité s’éloigne ; tirer : elle vient vers vous.': 'Tram Enable held: the joystick axis is enabled for tramming. Push: the unit moves away; pull: it comes towards you.',
  'Tram Enable relâché : les pointeurs disparaissent, le déplacement est désactivé.': 'Tram Enable released: the pointers disappear, tramming is disabled.',
  'Tram Enable se tient : garder enfoncé le bouton du bas de la manette gauche (ou la touche 5) pendant tout le déplacement.': 'Tram Enable must be held: keep the bottom button of the left joystick (or key 5) pressed during the whole move.',
  'Verrouillage de la foreuse activé : relâcher la manette droite. La vitesse d’avance devient automatique (temps accéléré dans le simulateur).': 'Drill Lock on: release the right joystick. Feed speed becomes automatic (accelerated time in the simulator).',
  'Verrouillage de la foreuse désactivé.': 'Drill Lock off.',
  'Étape 1 : activer d’abord l’alimentation en air (Drill Air) et en eau (Water) de la foreuse.': 'Step 1: first turn on drill air (Drill Air) and water (Water).',
  'Accrafeed activé : la manette gauche augmente ou diminue l’abaissement ; la retenue dépend de la pression de rotation.': 'Accrafeed on: the left joystick raises or lowers pulldown; holdback depends on rotation pressure.',
  'Accrafeed désactivé.': 'Accrafeed off.',
  'Commande active (CONTROL orange) : les modes Déplacement, Mise en place et Forage peuvent être sélectionnés.': 'Control active (CONTROL orange): Tram, Setup and Drill modes can be selected.',
  'Commande inactive (CONTROL gris).': 'Control inactive (CONTROL grey).',
  'Pompe hydraulique en marche : circuit hydraulique activé.': 'Hydraulic pump running: hydraulic circuit on.',
  'Compresseur en marche (à vide jusqu’à la sélection de l’air de forage).': 'Compressor running (unloaded until drill air is selected).',
  'Compresseur arrêté.': 'Compressor stopped.',
  'Feux de la foreuse allumés.': 'Drill lights on.',
  'Feux de la foreuse éteints.': 'Drill lights off.',
  'Laser activé.': 'Laser on.',
  'Dévidoir de câble inactif : le mode Déplacement ne commence que lorsque le dévidoir est actif. Son moteur hydraulique tourne avec le circuit hydraulique : démarrer la pompe hydraulique (mode SYSTEM, couche Start).': 'Cable reel inactive: Tram mode only starts when the cable reel is active. Its hydraulic motor runs on the hydraulic circuit: start the hydraulic pump (SYSTEM mode, Start layer).',
  'Alarme réinitialisée.': 'Alarm reset.',
  'Deck Slide : fonction affichée à l’écran, non décrite dans les pages 121 à 147 du manuel.': 'Deck Slide: function shown on the screen, not described on pages 121 to 147 of the manual.',
  'Alarme réinitialisée. La machine ne redémarre pas seule : redémarrer la pompe hydraulique et le compresseur au besoin.': 'Alarm reset. The rig does not restart by itself: restart the hydraulic pump and the compressor if needed.',
  'Laser désactivé.': 'Laser off.',
  'Mise en place/Désaccouplement : pousser la manette droite visse les joints (rotation horaire rapide, avance lente) ; la tirer les dévisse (rotation antihoraire rapide, levage lent).': 'Makeup/Breakout: push the right joystick to make up joints (fast clockwise rotation, slow feed); pull it to break them out (fast counter-clockwise rotation, slow lift).',
  'Mise en place/Désaccouplement désactivé.': 'Makeup/Breakout off.',
  'Forage manuel : la couche Abaissement/Retenue (Pulldown/Holdback) est la couche par défaut de la manette gauche ; la fonction Drill Lock apparaît.': 'Manual drilling: Pulldown/Holdback is the default left joystick layer; the Drill Lock function appears.',
  'Forage manuel désactivé : sous-mode par défaut (pression d’avance maximale, vitesse d’avance réglable avec la manette droite).': 'Manual drilling off: default sub-mode (maximum feed pressure, feed speed set with the right joystick).',
  'Forage inversé sélectionné : l’abaissement règle la pression du palan (levage) au lieu de la pression d’avance.': 'Reverse drilling selected: pulldown sets the hoist (lift) pressure instead of the feed pressure.',
  'Forage inversé désactivé.': 'Reverse drilling off.',
  'Air de forage activé.': 'Drill air on.',
  'Air de forage coupé.': 'Drill air off.',
  'Piston cannelé engagé : faire tourner lentement la tête et écouter le déclic. Seulement pour désaccoupler en rotation inverse ; jamais de rotation vers l’avant.': 'Spline piston engaged: turn the head slowly and listen for the click. Only for breaking out in reverse rotation; never rotate forward.',
  'Piston cannelé désengagé.': 'Spline piston disengaged.',
  'Compresseur arrêté : le démarrer en mode SYSTEM, couche Start, avant l’air de collier.': 'Compressor stopped: start it in SYSTEM mode, Start layer, before collar air.',
  'Air de collier activé : amorcer le trou à faible pression d’abaissement ; passer à l’air de forage une fois le collier de roche formé.': 'Collar air on: collar the hole with low pulldown pressure; switch to drill air once a solid rock collar has formed.',
  'Air de collier coupé.': 'Collar air off.',
  'Eau ouverte avant l’air : ouvrir l’air d’abord (p. 217).': 'Water turned on before the air: turn the air on first (p. 217).',
  'Pour relâcher : tenir le bouton 1 s (on le tourne ou on le tire, p. 46).': 'To release: hold the button 1 s (it is turned or pulled, p. 46).',
  'Alarme 3 : le compresseur s’arrête (délai de 30 s, p. 132).': 'Alarm 3: the compressor stops (30 s delay, p. 132).',
}));

// Fonctions des manettes dont le texte français explique plus que le libellé anglais de l'écran (eris.js, T) :
// leur explication en anglais. Les autres se lisent sur le libellé seul (Dump Up, Slip In…).
const EXPL_EN = {
  control: 'take control of the rig', compressor: 'on/off', 'hydraulic-pump': 'on/off',
  'can-bus': 'state of the CAN bus (VMM and joysticks)', 'log-off': 'leave the configuration',
  'tram-enable': 'enables tramming (hold)', 'cable-reel-in': 'cable reel',
  'tram-reverse': 'Push: the unit moves away from the operator', 'tram-forward': 'Pull: the unit comes towards the operator',
  'field-left': 'previous field', 'field-right': 'next field', 'scroll-left': 'previous field', 'scroll-right': 'next field',
  'value-up': 'increase the digit', 'value-down': 'decrease the digit', increase: 'increase the value', decrease: 'decrease the value',
  'arm-in': 'carousel arm in', 'arm-out': 'carousel arm out',
  'centralizer-out': 'centralizer jaws out', 'centralizer-in': 'centralizer jaws in',
  makeup: 'fast clockwise rotation and slow feed', breakout: 'fast counter-clockwise rotation and slow lift',
};
// Compléments que dire() (eris.js) ajoute au texte d'une fonction
const EXTRA_EN = [
  [' (manette gauche, gauche/droite)', ' (left joystick, left/right).'],
  [' (manette droite, haut/bas). Le mot de passe s’obtient auprès d’un concessionnaire local.', ' (right joystick, up/down). The password is available from a local dealer.'],
  [' — amener le foret au contact de la surface, puis Reset Hole Depth.', ' — bring the bit into contact with the rock surface, then Reset Hole Depth.'],
  [' — angle affiché en temps réel.', ' — angle shown in real time.'],
  [' — le débit s’affiche au-dessus du graphique de la manette gauche.', ' — the flow is shown above the left joystick graph.'],
  ['.', '.'],
  ['', '.'],
];

/** Texte « Libellé : explication + complément » d'une fonction de manette (dire() et bouton par défaut d'eris.js). */
function fonctionEn(texte, T) {
  let id = null, tete = '';
  for (const [k, [lab, fr]] of Object.entries(T)) {
    const x = `${lab} : ${fr}`;
    if (texte.startsWith(x) && x.length > tete.length) { id = k; tete = x; }
  }
  if (!id) return null;
  const lab = T[id][0], reste = texte.slice(tete.length);
  const expl = EXPL_EN[id] ? `: ${EXPL_EN[id]}` : '';
  const ex = EXTRA_EN.find(([fr]) => fr === reste);
  if (ex) return `${lab}${expl}${ex[1]}`;
  // champs de la configuration des trous : « (Hole Number) » ou « : Hole Number », noms anglais de l'écran
  const m = reste.match(/^ \(([A-Za-z ]+)\)$/) || reste.match(/^ : ([A-Za-z ]+)$/);
  if (m) return `${lab}${expl} (${m[1]}).`;
  return `${lab}${expl}.`;
}

/** Message de la console dans la langue courante (action, id de la dernière fonction, n'est plus utilisé : le texte
 * suffit, et un s.action périmé donnait le libellé d'une autre fonction). */
export function messageEris(texte, T, action) { // eslint-disable-line no-unused-vars
  if (langue !== 'en' || !texte) return texte;
  if (ERIS_EN.has(texte)) return ERIS_EN.get(texte);
  let m = texte.match(/^Mode (\w+) \(/);
  if (m) return `${m[1]} mode.`;
  m = texte.match(/^Couche (.+?) \(/);
  if (m) return `${m[1]} layer.`;
  m = texte.match(/^Ce bouton \((.+)\)/);
  if (m) return 'This button has no function on this screen.';
  if (texte.startsWith('Eau activée')) return 'Water on: flow returns to the last setting.';
  if (texte === 'Eau coupée.') return 'Water off.';
  const f = fonctionEn(texte, T);
  if (f) return f;
  const lab = texte.match(/^([A-Z][A-Za-z /]+) :/);
  return lab ? `${lab[1]}.` : texte;
}
