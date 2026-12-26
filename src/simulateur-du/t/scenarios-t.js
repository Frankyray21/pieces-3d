// Scénarios de formation de l'opérateur de la DU311-T (foreuse sur chenilles, s/n 10680) : démarrage de la console,
// déplacement sur chenilles, mise en place du mât, repli pour le transport, arrêt d'urgence pendant le déplacement.
// Même moteur de partie que la DU311 sur roues (creerPartie, scenarios.js) : étapes vérifiées en continu, fautes
// relevées sur les événements du pilote (pilote-t.js) ou par une veille continue, note sur 100.
//
// Il n'y a pas de manuel de l'utilisateur de la DU311-T dans le projet : les pages citées sont celles du manuel de
// l'utilisateur de la DU311 (même télécommande ERIS) ; l'ordre des gestes propres aux chenilles et au mât couché
// vers l'arrière vient de la machine elle-même (ce qui touche le toit, le sol ou le porteur).
import { GARDE_STAB } from '../../sim/du311-t.js';
import { JEU_FIN, PERSONNE } from '../scenarios.js';

const DEG = Math.PI / 180;
const e = (fr, en) => ({ fr, en });
/** Stabilisateur posé au sol (à 5 mm près). */
const AU_SOL = -GARDE_STAB + 0.005;
/** Toit au-dessus des élindes supérieures (m) dans la galerie nominale ; il monte avec la voûte quand le mât qui se
 *  dresse demande plus de place (poste-t.js). */
export const TOIT_POSTE = 4.32;
/** Sortie de l'avance (m) demandée avant de dresser le mât. La voûte est à la mesure de cette avance (poste-t.js) : avance
 *  rentrée, le haut du mât touche le toit en se dressant ; au-delà de 16 cm, son pied touche le sol à plus de 1,5° de la
 *  verticale. */
export const AVANCE = 0.10;

// page : celle que la même faute cite sur la DU311 (scenarios.js) ; geste : ce qu'il fallait faire (bilan.js). Relever les
// stabilisateurs avant de coucher le mât n'a pas de page : cet ordre vient de la machine, pas d'un manuel.
const VERROU = { id: 'verrou', pts: 5, t: e('Commande refusée par un verrouillage', 'Command refused by an interlock'), evt: 'verrou', repete: true, max: 3 };
const PAROI = { id: 'paroi', pts: 20, page: 161, geste: e('S’arrêter avant, s’éloigner de la paroi ou de l’obstacle, tourner, puis repartir.', 'Stop before it, move away from the wall or obstacle, turn, then go on.'), t: e('Contact avec la paroi de la galerie ou un obstacle', 'Contact with the gallery wall or an obstacle'), evt: 'collision', si: (c, ev) => ev.quoi === 'paroi' || ev.quoi === 'obstacle', repete: true, max: 3 };
const TOIT = { id: 'toit', pts: 20, page: 155, geste: e('Arrêter, puis sortir l’avance (Feed Extend) pour abaisser le haut du mât. Pour le déplacement, le mât est couché sur ses appuis.', 'Stop, then extend the feed (Feed Extend) to lower the top of the mast. For tramming, the mast lies on its rests.'), t: e('Le mât a touché le toit ou la gaine de ventilation', 'The mast hit the back (roof) or the ventilation duct'), evt: 'collision', si: (c, ev) => ev.quoi === 'toit' || ev.quoi === 'gaine', repete: true, max: 3 };

/** Mât d'aplomb à la fin de la mise en place : Dump à 90° à 1,5° près, Swing à −90° à 1° près (JEU_FIN). */
const dumpDroit = (c) => Math.abs(c.v('tilt')) < 1.5 * DEG;
const swingDroit = (c) => Math.abs(c.v('roll')) < JEU_FIN.swing;

const AVERTIR = e('Avant de bouger : SYSTEM, couche Start, Horn.', 'Before moving: SYSTEM, Start layer, Horn.');

export const SCENARIOS_T = [
  {
    id: 't-demarrer', page: 125, icone: '⏻',
    titre: e('Démarrer la console ERIS', 'Start the ERIS console'),
    desc: e('Allumer la console, prendre le contrôle, démarrer la pompe hydraulique et le compresseur, allumer l’éclairage de la foreuse.',
      'Turn the console on, take control, start the hydraulic pump and the compressor, turn on the drill lights.'),
    depart: 'transport', console: 'eteint',
    etapes: [
      { t: e('Allumer la console (interrupteur marche/arrêt)', 'Turn the console on (on/off switch)'), ok: (c) => c.s.power, page: 121 },
      { t: e('SYSTEM, couche Start : appuyer sur Control (voyant CONTROL orange)', 'SYSTEM, Start layer: press Control (CONTROL light orange)'), ok: (c) => c.s.control, page: 125 },
      { t: e('Démarrer la pompe hydraulique (Hydraulic Pump)', 'Start the hydraulic pump (Hydraulic Pump)'), ok: (c) => c.s.pompe, page: 125 },
      { t: e('Démarrer le compresseur (Compressor)', 'Start the compressor (Compressor)'), ok: (c) => c.s.compresseur, page: 171 },
      { t: e('Allumer l’éclairage de la foreuse (Drill Light)', 'Turn on the drill lights (Drill Light)'), ok: (c) => c.s.eclairage, page: 125 },
    ],
    fautes: [
      { id: 'estop', pts: 10, evt: 'estop', si: (c, ev) => ev.compresseur, page: 171,
        geste: e('Arrêter le compresseur avec son bouton : SYSTEM, couche Start, Compressor.', 'Stop the compressor with its own button: SYSTEM, Start layer, Compressor.'),
        t: e('Arrêt d’urgence utilisé pour arrêter le compresseur sans danger (il l’abîme)', 'Emergency stop used to stop the running compressor with no danger (it damages it)') },
    ],
  },
  {
    id: 't-deplacer', page: 137, icone: '🚜',
    titre: e('Déplacer la foreuse sur ses chenilles', 'Tram the rig on its tracks'),
    desc: e('Avertir, passer en mode TRAM et amener la foreuse jusqu’au marquage orange du trou sans toucher les parois. Tirer la manette droite : l’unité vient vers vous. La pousser de côté fait tourner les deux chenilles à des vitesses différentes : la foreuse tourne, ou pivote sur place si elle n’avance pas.',
      'Warn people, select TRAM mode and bring the rig to the orange hole marking without touching the walls. Pull the right joystick: the unit comes towards you. Pushing it sideways runs the two tracks at different speeds: the rig turns, or pivots on the spot if it is not moving.'),
    depart: 'transport', console: 'pret',
    etapes: [
      { t: e('Avertir avant de bouger : SYSTEM, couche Start, Horn', 'Warn before moving: SYSTEM, Start layer, Horn'), ok: (c) => c.klaxon, page: 161 },
      { t: e('Passer en mode TRAM (touche Mode + manette gauche)', 'Select TRAM mode (Mode key + left joystick)'), ok: (c) => c.s.mode === 'tram', page: 124 },
      { t: e('Maintenir Tram Enable', 'Hold Tram Enable'), ok: (c) => c.s.tramEnable, page: 138 },
      { t: e('Amener l’axe de forage au-dessus du marquage (à 30 cm près) et s’arrêter', 'Bring the drill axis over the marking (within 30 cm) and stop'), ok: (c) => c.surCible(0.3) && c.etat.chenilles < 0.02, page: 138 },
      { t: e('Relâcher Tram Enable', 'Release Tram Enable'), ok: (c) => !c.s.tramEnable && c.surCible(0.3), page: 138 },
    ],
    fautes: [
      { id: 'sans-klaxon', pts: 25, page: 161, geste: AVERTIR, t: e('Déplacement sans avertir (Horn)', 'Tramming without warning (Horn)'), evt: 'deplace', si: (c) => !c.klaxon },
      PAROI, TOIT, PERSONNE, VERROU,
    ],
  },
  {
    id: 't-mise-en-place', page: 139, icone: '📐',
    titre: e('Mettre le mât en place', 'Set up the mast'),
    desc: e('La foreuse est près du trou, mât couché sur le porteur. Abaisser les quatre stabilisateurs, sortir l’avance pour que le haut du mât passe sous le toit, dresser le mât, le centrer sur le marquage avec la glissière, amener son pied au sol, puis caler les élindes au sol et au toit.',
      'The rig is near the hole with the mast laid on the carrier. Lower the four outriggers, extend the feed so the top of the mast clears the back (roof), stand the mast up, centre it over the marking with the mast slide, bring its foot to the ground, then set the stingers on the floor and the back.'),
    depart: 'sur-cible', console: 'pret',
    etapes: [
      { t: e('Passer en mode SETUP', 'Select SETUP mode'), ok: (c) => c.s.mode === 'setup', page: 139 },
      { t: e('Couche Outrigger : abaisser les stabilisateurs avant', 'Outrigger layer: lower the front outriggers'), ok: (c) => c.v('outF') <= AU_SOL, page: 140 },
      { t: e('Abaisser les stabilisateurs arrière', 'Lower the rear outriggers'), ok: (c) => c.v('outR') <= AU_SOL, page: 140 },
      { t: e('Couche Feed : Feed Extend, sortir l’avance d’au moins 10 cm', 'Feed layer: Feed Extend, extend the feed by at least 10 cm'), ok: (c) => c.v('ext') <= -AVANCE || Math.abs(c.v('tilt')) < 1.5 * DEG, page: 139 },
      { t: e('Dump Up jusqu’à 90° à l’écran (mât dressé) ; si le pied touche le sol, rentrer un peu l’avance', 'Dump Up to 90° on the screen (mast upright); if the foot touches the ground, retract the feed a little'), ok: (c) => Math.abs(c.v('tilt')) < 1.5 * DEG, page: 139 },
      { t: e('Glissière (Mast Slide) : axe de forage à moins de 10 cm du marquage, mât d’aplomb (Dump à 90° ± 1,5°, Swing à −90° ± 1°)', 'Mast Slide: drill axis within 10 cm of the marking, mast plumb (Dump at 90° ± 1.5°, Swing at −90° ± 1°)'),
        ok: (c) => Math.abs(c.v('tilt')) < 1.5 * DEG && Math.abs(c.v('roll')) < 1 * DEG && c.surCible(0.1), page: 139 },
      { t: e('Feed Extend jusqu’au contact du sol', 'Feed Extend until it touches the ground'), ok: (c) => c.sol() < 0.005 || c.etat.contact.get('ext') === -1, page: 171 },
      { t: e('Couche Stinger : élindes inférieures au sol', 'Stinger layer: lower stingers on the floor'), ok: (c) => c.contact('stingDn'), page: 140 },
      { t: e('Élindes supérieures au toit', 'Upper stingers against the back (roof)'), ok: (c) => c.contact('stingUp'), page: 140 },
    ],
    fautes: [
      { id: 'mat-avant-stab', pts: 20, page: 37, geste: e('Stabilisateurs avant et arrière au sol d’abord (couche Outrigger), puis Dump Up ; ils y restent tant que le mât est dressé.', 'Front and rear outriggers on the ground first (Outrigger layer), then Dump Up; they stay there while the mast is up.'), t: e('Mât relevé sans que tous les stabilisateurs soient au sol (p. 37)', 'Mast raised while not all outriggers were on the ground (p. 37)'), veille: (c) => c.v('tilt') < 70 * DEG && (c.v('outF') > AU_SOL + 0.01 || c.v('outR') > AU_SOL + 0.01) },
      TOIT, PAROI,
      // mât dérangé après l'étape 6 : l'écart mesuré, et le geste qui le corrige (mêmes fautes que la DU311, scenarios.js) ;
      // hors d'aplomb, c'est l'angle qui écarte l'axe du marquage, pas la glissière
      { id: 'swing-fin', pts: 20, page: 171, fin: (c, p) => p.etape >= 6 && !swingDroit(c), t: e('Mât laissé à plus de 1° de l’angle Swing demandé, −90° (p. 171, étape 3)', 'Mast left more than 1° from the requested Swing angle, −90° (p. 171, step 3)'),
        valeur: (c) => { const x = (Math.abs(c.v('roll')) / DEG).toFixed(1); return e(`${x.replace('.', ',')}° d’écart`, `${x}° off`); },
        geste: e('Avant de caler les élindes, relire Swing à l’écran et ramener le mât à −90° (Swing).', 'Before setting the stingers, read Swing on the screen again and bring the mast back to −90° (Swing).') },
      { id: 'hors-verticale', pts: 15, page: 139, fin: (c, p) => p.etape >= 6 && !dumpDroit(c), t: e('Mât hors de la verticale à la fin (Dump pas à 90° à 1,5° près)', 'Mast off vertical at the end (Dump not within 1.5° of 90°)'),
        valeur: (c) => { const x = (90 - c.v('tilt') / DEG).toFixed(1); return e(`Dump à ${x.replace('.', ',')}°`, `Dump at ${x}°`); },
        geste: e('Couche Feed : Dump Up ou Dump Down jusqu’à 90° à l’écran, puis relâcher.', 'Feed layer: Dump Up or Dump Down to 90° on the screen, then release.') },
      { id: 'axe', pts: 15, page: 171, geste: e('Ramener l’axe sur le marquage avec Mast Slide avant de poser le pied du mât.', 'Bring the axis back over the marking with Mast Slide before setting the mast foot down.'), t: e('Axe de forage à plus de 10 cm du marquage', 'Drill axis more than 10 cm from the marking'), fin: (c) => swingDroit(c) && dumpDroit(c) && !c.surCible(0.1) },
      VERROU,
    ],
  },
  {
    id: 't-replier', page: 139, icone: '📦',
    titre: e('Replier le mât pour le transport', 'Fold the mast for tramming'),
    desc: e('Le mât est en place sur le trou, élindes calées. Rentrer les élindes, recentrer le mât (balancement et glissière au milieu), le coucher sur ses appuis du porteur, rentrer l’avance à fond, puis relever les stabilisateurs. Ne pas rentrer l’avance avant de coucher le mât : son sommet toucherait le toit.',
      'The mast is set over the hole with the stingers bearing. Retract the stingers, centre the mast (swing and slide in the middle), lay it on its carrier rests, retract the feed fully, then raise the outriggers. Do not retract the feed before laying the mast down: its top would hit the back (roof).'),
    depart: 'en-place', console: 'pret',
    etapes: [
      { t: e('Passer en mode SETUP', 'Select SETUP mode'), ok: (c) => c.s.mode === 'setup', page: 139 },
      { t: e('Couche Stinger : rentrer les élindes supérieures', 'Stinger layer: retract the upper stingers'), ok: (c) => c.v('stingUp') < 0.01, page: 140 },
      { t: e('Rentrer les élindes inférieures', 'Retract the lower stingers'), ok: (c) => c.v('stingDn') < 0.01, page: 140 },
      { t: e('Couche Feed : recentrer le mât (Swing à −90° ± 1°, glissière au milieu à 1 cm près)', 'Feed layer: centre the mast (Swing at −90° ± 1°, slide in the middle within 1 cm)'), ok: (c) => c.pilote.centre(), page: 139 },
      { t: e('Dump Down jusqu’à 0° à l’écran : mât couché sur ses appuis', 'Dump Down to 0° on the screen: mast laid on its rests'), ok: (c) => c.v('tilt') > 89.5 * DEG, page: 139 },
      { t: e('Feed Retract à fond', 'Feed Retract fully'), ok: (c) => c.v('ext') > -0.01 && c.v('tilt') > 89.5 * DEG, page: 139 },
      { t: e('Couche Outrigger : relever les stabilisateurs arrière', 'Outrigger layer: raise the rear outriggers'), ok: (c) => c.v('outR') >= -0.005 && c.v('tilt') > 89.5 * DEG, page: 140 },
      { t: e('Relever les stabilisateurs avant', 'Raise the front outriggers'), ok: (c) => c.pilote.releves() && c.v('tilt') > 89.5 * DEG, page: 140 },
    ],
    fautes: [
      TOIT, PAROI,
      { id: 'stab-avant-mat', pts: 20, geste: e('Coucher le mât sur ses appuis et rentrer l’avance, puis relever les stabilisateurs.', 'Lay the mast on its rests and retract the feed, then raise the outriggers.'), t: e('Stabilisateurs relevés avant de coucher le mât', 'Outriggers raised before laying the mast down'), veille: (c) => c.v('tilt') < 70 * DEG && (c.v('outF') > AU_SOL + 0.01 || c.v('outR') > AU_SOL + 0.01) },
      VERROU,
    ],
  },
  {
    id: 't-urgence', page: 44, icone: '🛑',
    titre: e('Arrêt d’urgence pendant le déplacement', 'Emergency stop while tramming'),
    desc: e('Avertir, puis amener la foreuse vers le trou. Si une personne entre dans la zone de danger devant la machine, arrêter tout de suite avec le bouton d’arrêt d’urgence de la console. Quand la zone est dégagée, remettre en marche correctement.',
      'Warn people, then tram the rig towards the hole. If a person enters the danger zone in front of the machine, stop at once with the console emergency stop. When the zone is clear, restart correctly.'),
    depart: 'transport', console: 'pret', intrusion: true,
    etapes: [
      { t: e('Avertir (Horn), mode TRAM, Tram Enable, puis avancer vers le trou', 'Warn (Horn), TRAM mode, Tram Enable, then tram towards the hole'), ok: (c) => c.intrusion.declenchee, page: 138 },
      { t: e('Arrêt d’urgence (bouton rouge ou barre d’espace)', 'Emergency stop (red button or space bar)'), ok: (c) => c.s.estop, page: 44 },
      { t: e('Attendre que la zone soit dégagée, puis relâcher le bouton', 'Wait for the zone to clear, then release the button'), ok: (c) => c.intrusion.degagee && !c.s.estop, page: 46 },
      { t: e('Réinitialiser l’alarme (SYSTEM, couche Error, Reset)', 'Reset the alarm (SYSTEM, Error layer, Reset)'), ok: (c) => c.intrusion.arret && !c.s.alarmes.length && !c.s.estop, page: 45 },
      { t: e('Redémarrer la pompe hydraulique', 'Restart the hydraulic pump'), ok: (c) => c.intrusion.arret && c.s.pompe && !c.s.estop, page: 45 },
    ],
    fautes: [
      { id: 'lent', pts: 40, critique: true, page: 44, geste: e('Bouton rouge (ou barre d’espace) dès qu’une personne entre dans la zone.', 'Red button (or space bar) as soon as a person enters the zone.'), t: e('Arrêt d’urgence trop tard (plus de 4 s)', 'Emergency stop too late (more than 4 s)'), evt: 'intrusion-lente' },
      { id: 'relache-tot', pts: 25, page: 46, geste: e('Attendre que la personne soit sortie de la zone, puis relâcher le bouton.', 'Wait until the person has left the zone, then release the button.'), t: e('Bouton relâché avant que la zone soit dégagée', 'Button released before the zone was clear'), evt: 'relache-tot' },
      { id: 'sans-klaxon', pts: 25, page: 161, geste: AVERTIR, t: e('Déplacement sans avertir (Horn)', 'Tramming without warning (Horn)'), evt: 'deplace', si: (c) => !c.klaxon },
      PAROI, TOIT, PERSONNE,
    ],
  },
];

export const IDS_T = SCENARIOS_T.map((x) => x.id);
