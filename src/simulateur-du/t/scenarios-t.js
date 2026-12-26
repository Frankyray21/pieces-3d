// Scénarios de formation de l'opérateur de la DU311-T (foreuse sur chenilles, s/n 10680) : démarrage de la console,
// déplacement sur chenilles, mise en place du mât, repli pour le transport, arrêt d'urgence pendant le déplacement.
// Même moteur de partie que la DU311 sur roues (creerPartie, scenarios.js) : étapes vérifiées en continu, fautes
// relevées sur les événements du pilote (pilote-t.js) ou par une veille continue, note sur 100.
//
// Il n'y a pas de manuel de l'utilisateur de la DU311-T dans le projet : les pages citées sont celles du manuel de
// l'utilisateur de la DU311 (même télécommande ERIS) ; l'ordre des gestes propres aux chenilles et au mât couché
// vers l'arrière vient de la machine elle-même (ce qui touche le toit, le sol ou le porteur).
//
// Mêmes règles de sécurité que la DU311 (choix de François) : essai de l'arrêt d'urgence, eau avant le compresseur, zone
// vérifiée, avertisseur à chaque départ, avertissement avant de bouger le mât, mât couché pour rouler, arrêt d'urgence
// seulement en cas de danger, quasi-accident signalé. Les fautes sont celles de la DU311 (COMMUNES_T).
import { GARDE_STAB } from '../../sim/du311-t.js';
import { COMMUNES_T, JEU_FIN, PERSONNE, SCENARIOS } from '../scenarios.js';

const { AVIS, pente, SANS_KLAXON, SANS_ZONE, ZONE_MANQUE, ZONE_FAUX, MAT_DRESSE, ESTOP_MANETTES } = COMMUNES_T;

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

// Avant tout déplacement (p. 161, étapes 4 et 7) : la zone, puis l'avertisseur. Mêmes étapes que « Déplacer » sur la DU311,
// sans le câble de 600 V : la DU311-T se déplace au moteur diesel, son enrouleur de câble est une option.
const ZONE_LIBRE = { zone: true, t: e('Vérifier que la zone est exempte de personnes et d’obstacles, devant et derrière la foreuse (p. 161, étape 4 ; p. 39)', 'Check that the area is clear of people and obstacles, in front of and behind the rig (p. 161, step 4; p. 39)'), ok: (c) => !!c.zoneLibre, page: 161 };
const AVERTIR = { t: e('Avertir avant de bouger : SYSTEM, couche Start, Horn (p. 125 ; p. 161, étape 7)', 'Warn before moving: SYSTEM, Start layer, Horn (p. 125; p. 161, step 7)'), ok: (c) => c.klaxon && (c.quand.get('klaxon') ?? 0) > (c.zoneLibre || 0), page: 161 };

export const SCENARIOS_T = [
  // même console, mêmes étapes et mêmes fautes que la DU311 ; arrivée d'eau de l'unité : P366 (main-t.js)
  { ...SCENARIOS.find((x) => x.id === 'demarrer'), id: 't-demarrer' },
  {
    id: 't-deplacer', page: 137, icone: '🚜',
    titre: e('Déplacer la foreuse sur ses chenilles', 'Tram the rig on its tracks'),
    desc: e('Vérifier que la zone est libre, avertir, passer en mode TRAM et amener la foreuse jusqu’au marquage orange du trou sans toucher les parois. Klaxonner de nouveau avant chaque reprise après un arrêt (p. 161, étape 7). Tirer la manette droite : l’unité vient vers vous. La pousser de côté fait tourner les deux chenilles à des vitesses différentes : la foreuse tourne, ou pivote sur place si elle n’avance pas.',
      'Check that the area is clear, warn people, select TRAM mode and bring the rig to the orange hole marking without touching the walls. Sound the horn again before moving off after each stop (p. 161, step 7). Pull the right joystick: the unit comes towards you. Pushing it sideways runs the two tracks at different speeds: the rig turns, or pivots on the spot if it is not moving.'),
    regle: pente(true),
    depart: 'transport', console: 'pret',
    etapes: [
      ZONE_LIBRE,
      AVERTIR,
      { t: e('Passer en mode TRAM (touche Mode + manette gauche)', 'Select TRAM mode (Mode key + left joystick)'), ok: (c) => c.s.mode === 'tram', page: 124 },
      { t: e('Maintenir Tram Enable', 'Hold Tram Enable'), ok: (c) => c.s.tramEnable, page: 138 },
      { t: e('Amener l’axe de forage au-dessus du marquage (à 30 cm près, limite du simulateur) et s’arrêter ; klaxonner avant chaque reprise après un arrêt (p. 161, étape 7)', 'Bring the drill axis over the marking (within 30 cm, simulator limit) and stop; sound the horn before moving off after each stop (p. 161, step 7)'), ok: (c) => c.surCible(0.3) && c.etat.chenilles < 0.02, page: 138 },
      { t: e('Relâcher Tram Enable', 'Release Tram Enable'), ok: (c) => !c.s.tramEnable && c.surCible(0.3), page: 138 },
    ],
    fautes: [
      ZONE_MANQUE, ZONE_FAUX, SANS_ZONE, SANS_KLAXON, PAROI, TOIT, PERSONNE, MAT_DRESSE, VERROU,
      // justifié avec quelqu'un sur le trajet, comme sur la DU311 : l'aide pas encore écarté, ou marquage dépassé vers l'opérateur
      { ...ESTOP_MANETTES, si: (c) => !c.zone?.qui && c.ecartMachine().av > -1 },
    ],
  },
  {
    id: 't-mise-en-place', page: 139, icone: '📐',
    titre: e('Mettre le mât en place', 'Set up the mast'),
    desc: e('La foreuse est près du trou, mât couché sur le porteur. Abaisser les quatre stabilisateurs, sortir l’avance pour que le haut du mât passe sous le toit, dresser le mât, le centrer sur le marquage avec la glissière, amener son pied au sol, puis caler les élindes au sol et au toit.',
      'The rig is near the hole with the mast laid on the carrier. Lower the four outriggers, extend the feed so the top of the mast clears the back (roof), stand the mast up, centre it over the marking with the mast slide, bring its foot to the ground, then set the stingers on the floor and the back.'),
    depart: 'sur-cible', console: 'pret', avis: AVIS.mat,
    etapes: [
      { t: e('Passer en mode SETUP', 'Select SETUP mode'), ok: (c) => c.s.mode === 'setup', page: 139 },
      { t: e('Couche Outrigger : abaisser les stabilisateurs avant', 'Outrigger layer: lower the front outriggers'), ok: (c) => c.v('outF') <= AU_SOL, page: 140 },
      { t: e('Abaisser les stabilisateurs arrière', 'Lower the rear outriggers'), ok: (c) => c.v('outR') <= AU_SOL, page: 140 },
      { t: e('Couche Feed : Feed Extend, sortir l’avance d’au moins 10 cm (limite du simulateur)', 'Feed layer: Feed Extend, extend the feed by at least 10 cm (simulator limit)'), ok: (c) => c.v('ext') <= -AVANCE || Math.abs(c.v('tilt')) < 1.5 * DEG, page: 139 },
      { t: e('Dump Up jusqu’à 90° à l’écran (mât dressé) ; si le pied touche le sol, rentrer un peu l’avance', 'Dump Up to 90° on the screen (mast upright); if the foot touches the ground, retract the feed a little'), ok: (c) => Math.abs(c.v('tilt')) < 1.5 * DEG, page: 139 },
      { t: e('Glissière (Mast Slide) : axe de forage à moins de 10 cm du marquage, mât d’aplomb : Dump à 90° ± 1,5°, Swing à −90° ± 1° (limites du simulateur)', 'Mast Slide: drill axis within 10 cm of the marking, mast plumb: Dump at 90° ± 1.5°, Swing at −90° ± 1° (simulator limits)'),
        ok: (c) => Math.abs(c.v('tilt')) < 1.5 * DEG && Math.abs(c.v('roll')) < 1 * DEG && c.surCible(0.1), page: 139 },
      { t: e('Feed Extend jusqu’au contact du sol', 'Feed Extend until it touches the ground'), ok: (c) => c.sol() < 0.005 || c.etat.contact.get('ext') === -1, page: 171 },
      { t: e('Couche Stinger : élindes inférieures au sol', 'Stinger layer: lower stingers on the floor'), ok: (c) => c.contact('stingDn'), page: 140 },
      { t: e('Élindes supérieures au toit', 'Upper stingers against the back (roof)'), ok: (c) => c.contact('stingUp'), page: 140 },
    ],
    fautes: [
      { id: 'mat-avant-stab', pts: 20, page: 37, geste: e('Stabilisateurs avant et arrière au sol d’abord (couche Outrigger), puis Dump Up ; ils y restent tant que le mât est dressé.', 'Front and rear outriggers on the ground first (Outrigger layer), then Dump Up; they stay there while the mast is up.'), t: e('Mât relevé sans que tous les stabilisateurs soient au sol (p. 37)', 'Mast raised while not all outriggers were on the ground (p. 37)'), veille: (c) => c.v('tilt') < 70 * DEG && (c.v('outF') > AU_SOL + 0.01 || c.v('outR') > AU_SOL + 0.01) },
      TOIT, PAROI, PERSONNE, ESTOP_MANETTES,
      // mât dérangé après l'étape 6 : l'écart mesuré, et le geste qui le corrige (mêmes fautes que la DU311, scenarios.js) ;
      // hors d'aplomb, c'est l'angle qui écarte l'axe du marquage, pas la glissière
      { id: 'swing-fin', pts: 20, page: 171, fin: (c, p) => p.etape >= 6 && !swingDroit(c), t: e('Mât laissé à plus de 1° de l’angle Swing demandé, −90° (limite du simulateur ; p. 171, étape 3)', 'Mast left more than 1° from the requested Swing angle, −90° (simulator limit; p. 171, step 3)'),
        valeur: (c) => { const x = (Math.abs(c.v('roll')) / DEG).toFixed(1); return e(`${x.replace('.', ',')}° d’écart`, `${x}° off`); },
        geste: e('Avant de caler les élindes, relire Swing à l’écran et ramener le mât à −90° (Swing).', 'Before setting the stingers, read Swing on the screen again and bring the mast back to −90° (Swing).') },
      { id: 'hors-verticale', pts: 15, page: 139, fin: (c, p) => p.etape >= 6 && !dumpDroit(c), t: e('Mât hors de la verticale à la fin (Dump pas à 90° à 1,5° près, limite du simulateur)', 'Mast off vertical at the end (Dump not within 1.5° of 90°, simulator limit)'),
        valeur: (c) => { const x = (90 - c.v('tilt') / DEG).toFixed(1); return e(`Dump à ${x.replace('.', ',')}°`, `Dump at ${x}°`); },
        geste: e('Couche Feed : Dump Up ou Dump Down jusqu’à 90° à l’écran, puis relâcher.', 'Feed layer: Dump Up or Dump Down to 90° on the screen, then release.') },
      { id: 'axe', pts: 15, page: 171, geste: e('Ramener Dump à 90° à l’écran, puis l’axe sur le marquage avec Mast Slide, avant de poser le pied du mât.', 'Bring Dump back to 90° on the screen, then the axis over the marking with Mast Slide, before setting the mast foot down.'), t: e('Axe de forage à plus de 10 cm du marquage (limite du simulateur)', 'Drill axis more than 10 cm from the marking (simulator limit)'), fin: (c) => swingDroit(c) && dumpDroit(c) && !c.surCible(0.1) },
      VERROU,
    ],
  },
  {
    id: 't-replier', page: 139, icone: '📦',
    titre: e('Replier le mât pour le transport', 'Fold the mast for tramming'),
    desc: e('Le mât est en place sur le trou, élindes calées. Rentrer les élindes, recentrer le mât (balancement et glissière au milieu), le coucher sur ses appuis du porteur, rentrer l’avance à fond, puis relever les stabilisateurs. Ne pas rentrer l’avance avant de coucher le mât : son sommet toucherait le toit.',
      'The mast is set over the hole with the stingers bearing. Retract the stingers, centre the mast (swing and slide in the middle), lay it on its carrier rests, retract the feed fully, then raise the outriggers. Do not retract the feed before laying the mast down: its top would hit the back (roof).'),
    depart: 'en-place', console: 'pret', avis: AVIS.mat,
    etapes: [
      { t: e('Passer en mode SETUP', 'Select SETUP mode'), ok: (c) => c.s.mode === 'setup', page: 139 },
      { t: e('Couche Stinger : rentrer les élindes supérieures', 'Stinger layer: retract the upper stingers'), ok: (c) => c.v('stingUp') < 0.01, page: 140 },
      { t: e('Rentrer les élindes inférieures', 'Retract the lower stingers'), ok: (c) => c.v('stingDn') < 0.01, page: 140 },
      { t: e('Couche Feed : recentrer le mât (Swing à −90° ± 1°, glissière au milieu à 1 cm près, limites du simulateur)', 'Feed layer: centre the mast (Swing at −90° ± 1°, slide in the middle within 1 cm, simulator limits)'), ok: (c) => c.pilote.centre(), page: 139 },
      { t: e('Dump Down jusqu’à 0° à l’écran : mât couché sur ses appuis', 'Dump Down to 0° on the screen: mast laid on its rests'), ok: (c) => c.v('tilt') > 89.5 * DEG, page: 139 },
      { t: e('Feed Retract à fond', 'Feed Retract fully'), ok: (c) => c.v('ext') > -0.01 && c.v('tilt') > 89.5 * DEG, page: 139 },
      { t: e('Couche Outrigger : relever les stabilisateurs arrière', 'Outrigger layer: raise the rear outriggers'), ok: (c) => c.v('outR') >= -0.005 && c.v('tilt') > 89.5 * DEG, page: 140 },
      { t: e('Relever les stabilisateurs avant', 'Raise the front outriggers'), ok: (c) => c.pilote.releves() && c.v('tilt') > 89.5 * DEG, page: 140 },
    ],
    fautes: [
      TOIT, PAROI, PERSONNE, ESTOP_MANETTES,
      { id: 'stab-avant-mat', pts: 20, geste: e('Coucher le mât sur ses appuis et rentrer l’avance, puis relever les stabilisateurs.', 'Lay the mast on its rests and retract the feed, then raise the outriggers.'), t: e('Stabilisateurs relevés avant de coucher le mât', 'Outriggers raised before laying the mast down'), veille: (c) => c.v('tilt') < 70 * DEG && (c.v('outF') > AU_SOL + 0.01 || c.v('outR') > AU_SOL + 0.01) },
      VERROU,
    ],
  },
  {
    id: 't-urgence', page: 44, icone: '🛑',
    titre: e('Arrêt d’urgence pendant le déplacement', 'Emergency stop while tramming'),
    desc: e('Vérifier la zone, avertir, puis amener la foreuse vers le trou. Si une personne entre dans la zone de danger, arrêter tout de suite avec le bouton d’arrêt d’urgence de la console. Puis remettre en marche correctement et signaler le quasi-accident.',
      'Check the area, warn people, then tram the rig towards the hole. If a person enters the danger zone, stop at once with the console emergency stop. Then restart correctly and report the near miss.'),
    depart: 'transport', console: 'pret', intrusion: true,
    etapes: [
      ZONE_LIBRE,
      AVERTIR,
      { t: e('Mode TRAM, Tram Enable, puis avancer vers le trou', 'TRAM mode, Tram Enable, then tram towards the hole'), ok: (c) => c.parcouru >= 1, page: 138 },
      // rien n'annonce le travailleur : l'étape n'est validée que par l'arrêt d'urgence pendant son approche (intrus-t.js),
      // comme sur la DU311
      { t: e('Continuer vers le trou en surveillant la zone de danger : arrêt d’urgence dès qu’une personne y entre', 'Keep tramming towards the hole and watch the danger zone: emergency stop as soon as someone enters it'), ok: (c) => c.intrusion.arret, page: 39 },
      { t: e('Attendre que la zone soit dégagée, puis relâcher le bouton', 'Wait for the zone to clear, then release the button'), ok: (c) => c.intrusion.degagee && !c.s.estop, page: 46 },
      { t: e('Réinitialiser l’alarme (SYSTEM, couche Error, Reset ; p. 45)', 'Reset the alarm (SYSTEM, Error layer, Reset; p. 45)'), ok: (c) => c.intrusion.arret && !c.s.alarmes.length && !c.s.estop, page: 130 },
      { t: e('Redémarrer la pompe hydraulique et le compresseur', 'Restart the hydraulic pump and the compressor'), ok: (c) => c.intrusion.arret && c.s.pompe && c.s.compresseur && !c.s.estop, page: 45 },
      { t: e('Signaler le quasi-accident au superviseur (p. 32)', 'Report the near miss to the supervisor (p. 32)'), ok: (c) => c.intrusion.arret && c.signale, page: 32 },
    ],
    // réaction trop lente, bouton relâché trop tôt : les fautes du même scénario de la DU311
    fautes: [
      ...SCENARIOS.find((x) => x.id === 'urgence').fautes.filter((f) => ['lent', 'relache-tot'].includes(f.id)),
      ZONE_FAUX, SANS_ZONE, SANS_KLAXON, PAROI, TOIT, PERSONNE, MAT_DRESSE,
      { ...ESTOP_MANETTES, si: (c) => !c.intrusion.declenchee },
    ],
  },
];

export const IDS_T = SCENARIOS_T.map((x) => x.id);
