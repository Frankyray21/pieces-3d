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
  console: ['Console ERIS', 'ERIS console'],
  plier: ['Replier', 'Collapse'],
  deplier: ['Console', 'Console'],
  fermer: ['Fermer', 'Close'],
  vitesse: ['Temps', 'Time'],
  libre: ['Conduite libre', 'Free operation'],
  libre_desc: ['La machine est à vous : aucune note, aucune consigne.', 'The rig is yours: no score, no instructions.'],
  commencer: ['Commencer', 'Start'],
  recommencer: ['Recommencer', 'Restart'],
  abandonner: ['Arrêter le scénario', 'Stop the scenario'],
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
  essais: ['essais', 'tries'],
  a_faire: ['À faire ensuite', 'Do next'],
  conforme: ['✔ Conforme', '✔ OK'],
  defaut: ['✖ Défaut', '✖ Defect'],
  inspecte: ['inspecté', 'inspected'],
  qr_titre: ['Ouvrir le simulateur sur une autre tablette', 'Open the simulator on another tablet'],
  qr_aide: ['Balayez le code avec l’appareil photo de la tablette ou du téléphone.', 'Scan the code with the tablet or phone camera.'],
  qr_reseau: ['Le premier chargement demande le réseau.', 'The first load needs a network.'],
  hors_ligne: ['Hors ligne', 'Offline'],
  estop: ['ARRÊT\nD’URGENCE', 'EMERGENCY\nSTOP'],
  estop_rel: ['Relâcher', 'Release'],
  marche: ['Marche/arrêt', 'On/off'],
  touche_mode: ['Mode', 'Mode'],
  manette_g: ['Manette gauche', 'Left joystick'],
  manette_d: ['Manette droite', 'Right joystick'],
  profondeur: ['Profondeur', 'Depth'],
  tiges: ['Tiges', 'Rods'],
  cycle: ['Cycle', 'Cycle'],
  bientot: ['en préparation', 'in preparation'],
  modele_du311: ['DU311 · sur roues', 'DU311 · wheeled'],
  modele_du311t: ['DU311-T · sur chenilles', 'DU311-T · tracked'],
  modele_du411: ['DU411', 'DU411'],
  modele_du412i: ['DU412i', 'DU412i'],
  modele_dispo: ['Simulateur complet', 'Full simulator'],
  modele_t: ['Modèle 3D prêt (s/n 10680) ; commandes à brancher.', '3D model ready (s/n 10680); controls to be connected.'],
  modele_manuel: ['Manuel d’opération à obtenir.', 'Operator’s manual needed.'],
  page: ['p.', 'p.'],
  version: ['version', 'version'],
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
  'Verrouillage de la foreuse activé : relâcher la manette droite. La vitesse d’avance devient automatique (temps accéléré dans le simulateur).': 'Drill Lock on: release the right joystick. Feed speed becomes automatic.',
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
  'Laser désactivé.': 'Laser off.',
  'Mise en place/Désaccouplement : pousser la manette droite visse les joints (rotation horaire rapide, avance lente) ; la tirer les dévisse (rotation antihoraire rapide, levage lent).': 'Makeup/Breakout: push the right joystick to make up joints (fast clockwise rotation, slow feed); pull it to break them out (fast counter-clockwise rotation, slow lift).',
  'Mise en place/Désaccouplement désactivé.': 'Makeup/Breakout off.',
  'Forage manuel : la couche Abaissement/Retenue (Pulldown/Holdback) est la couche par défaut de la manette gauche ; la fonction Drill Lock apparaît.': 'Manual drilling: Pulldown/Holdback is the default left joystick layer; the Drill Lock function appears.',
  'Forage manuel désactivé : sous-mode par défaut (pression d’avance maximale, vitesse d’avance réglable avec la manette droite).': 'Manual drilling off: default sub-mode (maximum feed pressure, feed speed set with the right joystick).',
  'Forage inversé sélectionné.': 'Reverse drilling selected.',
  'Forage inversé désactivé.': 'Reverse drilling off.',
  'Air de forage activé.': 'Drill air on.',
  'Air de forage coupé.': 'Drill air off.',
}));

/** Message de la console dans la langue courante. action : id du libellé ERIS de la dernière fonction. */
export function messageEris(texte, T, action) {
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
  if (action && T[action]) return `${T[action][0]}.`;
  const lab = texte.match(/^([A-Z][A-Za-z /]+) :/);
  return lab ? `${lab[1]}.` : texte;
}

// Étapes du cycle de forage (src/sim/drilling.js), en anglais.
const ETAPES_EN = [
  [/^Air de forage : surpresseur en marche/, 'Drill air: booster running'],
  [/^Air de forage coupé/, 'Drill air off'],
  [/^Ouverture de la plaque à coins/, 'Opening the slip plate'],
  [/^Fermeture de la plaque à coins sur le marteau/, 'Closing the slip plate on the hammer'],
  [/^Fermeture de la plaque à coins/, 'Closing the slip plate'],
  [/^Bras de serrage écartés de l'axe/, 'Clamp arms clear of the drill axis'],
  [/^Bras de serrage ramenés sur l'axe/, 'Clamp arms back on the axis'],
  [/^Bras de serrage dégagés de l'axe/, 'Clamp arms clear of the axis'],
  [/^Bras de serrage vers le carrousel/, 'Clamp arms to the carousel'],
  [/^Bras de serrage sur l'axe/, 'Clamp arms on the axis'],
  [/^Descente de la tête sur le marteau/, 'Lowering the rotation head onto the hammer'],
  [/^Descente de la tête sur la tige/, 'Lowering the rotation head onto the rod'],
  [/^Descente de la tête sur le train/, 'Lowering the rotation head onto the string'],
  [/^Descente de la tige sur le train/, 'Lowering the rod onto the string'],
  [/^Descente du taillant au sol/, 'Lowering the bit to the ground'],
  [/^Vissage de la tête sur le marteau/, 'Making up the head on the hammer'],
  [/^Vissage de la tête sur la tige/, 'Making up the head on the rod'],
  [/^Vissage de la tête sur le train/, 'Making up the head on the string'],
  [/^Vissage de la tige sur le train/, 'Making up the rod on the string'],
  [/^Dévissage de la tête/, 'Breaking out the head'],
  [/^Dévissage de la tige (\d+) du train/, 'Breaking out rod $1 from the string'],
  [/^Marteau lié à la broche/, 'Hammer on the spindle'],
  [/^Taillant au sol : début du trou/, 'Bit on the ground: collaring'],
  [/^Forage : enfoncement du marteau/, 'Drilling: collaring the hammer'],
  [/^Marteau tenu par la plaque à coins/, 'Hammer held by the slip plate'],
  [/^Remontée de la tête/, 'Raising the rotation head'],
  [/^Indexage du carrousel : alvéole vide (\d+) au transfert/, 'Indexing the carousel: empty pocket $1 to transfer'],
  [/^Indexage du carrousel : alvéole (\d+) au transfert/, 'Indexing the carousel: pocket $1 to transfer'],
  [/^Mâchoires fermées sur la tige (\d+)/, 'Jaws closed on rod $1'],
  [/^Tige présentée sur l'axe de forage/, 'Rod presented on the drill axis'],
  [/^Mâchoires ouvertes, tige vissée à la broche/, 'Jaws open, rod on the spindle'],
  [/^Train lié à la broche/, 'String on the spindle'],
  [/^Forage de la tige (\d+)/, 'Drilling rod $1'],
  [/^Train tenu par la plaque à coins/, 'String held by the slip plate'],
  [/^Remontée du train d'une tige/, 'Raising the string one rod'],
  [/^Tige ramenée au carrousel/, 'Rod back to the carousel'],
  [/^Tige (\d+) déposée dans l'alvéole (\d+)/, 'Rod $1 placed in pocket $2'],
  [/^Remontée du marteau dans le centreur/, 'Raising the hammer into the centralizer'],
  [/^Marteau rangé dans le centreur, trou terminé/, 'Hammer stored in the centralizer, hole finished'],
];
export function etapeCycle(texte) {
  if (langue !== 'en' || !texte) return texte;
  for (const [re, r] of ETAPES_EN) if (re.test(texte)) return texte.replace(re, r);
  return texte;
}
