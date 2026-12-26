// Bulle d'aide de l'étape en cours : « comment faire la manœuvre », montrée sur la console à l'écran.
//
// Pour l'étape en cours d'un scénario, la commande à utiliser est mise en surbrillance (anneau pulsant) : interrupteur
// marche, arrêt d'urgence, touche Mode, bouton de tête d'une manette (et son nom dans la liste de l'écran ERIS),
// manette avec un point orange là où appuyer, ou repère de la scène 3D (inspection). Une petite bulle ancrée sur la
// commande en montre le geste (schéma animé : flèche sur la manette, « Mode + manette gauche → », appui sur un bouton),
// en texte court adapté à la souris (la touche Mode se verrouille d'un clic) ou au doigt (la tenir). La commande en
// surbrillance reste la vraie : on clique ou on appuie dessus pour faire le geste. « Montre-moi » fait passer un doigt
// fantôme sur la console (rien n'est exécuté). La bulle se masque (préférence gardée sur l'appareil) ; masquée,
// l'anneau revient seul après 12 s sans progrès (comme le repère de la commande à utiliser du simulateur RodBot), et
// le « ? » de l'étape en cours la rouvre.
//
// La table GUIDES donne, pour chaque étape des scénarios (scenarios.js), la suite des buts qui la composent, déduite
// de ce que l'étape vérifie et des procédures du manuel. Un but est une commande (bouton, manette, mode, couche) ; ses
// prérequis (console allumée, arrêt d'urgence relâché, bon mode, bonne couche, Makeup/Breakout ou Drill Lock dans
// l'état voulu) sont résolus d'après l'état de la console ERIS, comme l'écran les affiche.
import { BOUTON, T, MODES } from '../ui/features/prise-en-main/eris.js';
import { TIGE, MARTEAU } from './train.js';
import { JEU_FIN, PIED_LEVE, STABS, stabHaut, trouDegage, REGLAGES, chargeBonne, rotationBonne, quartFait } from './scenarios.js';
import { FICHES_ZONE } from './inspection-zone.js';
import { BOUTONS } from './intervention.js';
import { t, en } from './i18n.js';
import './guide.css';

const e = (fr, en_) => ({ fr, en: en_ });
const esc = (v) => String(v ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const CLE = 'du-sim-bulles';
const BLOCAGE = 12; // s sans progrès : l'anneau revient seul quand les bulles sont masquées
// Manette à l'écran : chaque axe ne compte qu'au-delà de 35 % de la course (console.js, lire()), et seul le disque de
// la manette reçoit l'appui (coins arrondis). Le point orange est placé pour que tout le point, plus MARGE_PX autour,
// tombe au-delà de ce seuil sur chaque axe poussé (même en diagonale et pour un geste lent) et reste dans le disque.
// Son rayon suit la taille de la manette (petite manette du portable ou du téléphone : point plus petit).
const SEUIL = 0.35;
const R_POINT = 9;
const MARGE_PX = 3;
// Ce que la bulle ne couvre pas s'il reste une autre place à l'écran : le nom et le bouton de chaque fonction (toujours
// lisibles en entier), les manettes, l'arrêt d'urgence, la marche/arrêt, « Replier la console », « Agrandir » (au
// téléphone, toute la vignette de l'écran ERIS), l'étape en cours, les réponses à choisir, « Reprendre à cette étape »,
// « Arrêter le scénario » et les boutons de marche. Un bouton ou un axe sans fonction (texte vide) ne compte pas.
const DUR = '#console .ce-b, #console .ce-ax, #console .ce-pad, #ce-estop, #ce-feu, #ce-power, #ce-taille, #btn-console, #m-etapes li.cours, #m-cours, #m-extra .btn, .m-pied .btn, #marche button';
// Ce qu'elle évite (poids par pixel couvert) : textes à lire, puis panneaux. L'écran ERIS et le milieu de la vue 3D (le
// mât) sont pesés à part (zonesMolles).
const MOU = [['#ce-msg', 2.5], ['.toast', 4], ['.insp-m', 2], ['#m-extra .insp-l', 2], ['#m-extra .diag', 1.5], ['.m-pied', 1.5], ['#barre', 0.5], ['#mission', 0.35], ['#ce-cles', 0.1]];

// ------------------------------------------------------------------ buts

/** Bouton d'une manette (fonction de la manette droite, couche ou Tram Enable à gauche). on : état voulu. */
const B = (id, on, o = {}) => ({ k: 'btn', id, on, ...o });
/** Manette(s) : ids des fonctions (ou fonction du contexte), lent : petite course, bref : petit coup, piston : état
 *  voulu du piston cannelé pendant le geste (resoudre). */
const A = (ids, o = {}) => ({ k: 'axe', ids, ...o });
/** Manette droite tenue, puis bouton (Drill Lock). */
const TP = (ids, id, o = {}) => ({ k: 'tp', ids, id, ...o });
const M = (m) => ({ k: 'mode', m });
const C = (c) => ({ k: 'couche', c });
const R = (side) => ({ k: 'relacher', side });
const P = (on = true) => ({ k: 'power', on });
const ES = (on, o = {}) => ({ k: 'estop', on, ...o });
const UI = (sel, texte, o = {}) => ({ k: 'ui', sel, texte, ...o });
/** Actionneur du système extincteur (feu-actionneur.js) : le soulever de son couvercle, puis le tenir (tenir) 5 s. */
const EXT = (tenir, o = {}) => ({ k: 'ext', tenir, ...o });
/** Foreuse qui vient de brûler : l'arrêt d'urgence reste enfoncé (p. 51, étape 2 ; p. 76). */
const FEU_ARRET = ES(true, { direct: true, garde: true, note: e('La foreuse a brûlé : garder l’arrêt d’urgence enfoncé (p. 76).', 'The rig has burned: keep the emergency stop pressed (p. 76).') });
/** Zone à vérifier avant de rouler (p. 161, étape 4) : le côté à regarder, ou l'aide à attendre pendant qu'il s'écarte
 *  (inspection-zone.js). note : ce que l'étape ajoute (rien sur la DU311-T, sans câble de 600 V à surveiller). */
const ZONE = (note = null) => UI('#m-zone', (c) => {
  if (c.zone?.part) return e('L’aide s’écarte du trajet : attendre qu’il soit sorti, puis regarder de nouveau de ce côté.', 'The helper is moving out of the way: wait until the way is clear, then look again on this side.');
  const F = FICHES_ZONE[c.zone?.suivant() || 'devant'];
  return e(`Panneau de la mission, bouton « ${F.bouton.fr} » : bien regarder, puis répondre. Quelqu’un dans le passage : le faire écarter (p. 161, étape 4).${note ? ` ${note.fr}` : ''}`,
    `Mission panel, “${F.bouton.en}” button: look carefully, then answer. Someone in the way: have them move (p. 161, step 4).${note ? ` ${note.en}` : ''}`);
});
/** Bouton du panneau de la mission avant, pendant et après un travail sur la foreuse (intervention.js). */
const TRAVAIL = (id, fr, an, o = {}) => UI(`#m-${id}`, e(`${fr} Bouton « ${BOUTONS[id].fr} » du panneau de la mission.`, `${an} “${BOUTONS[id].en}” button in the mission panel.`), o);
/** Purge avant d'ouvrir un raccord (p. 48) : l'air, alimentation débranchée d'abord ; l'huile, ensembles abaissés ou tenus. */
const PURGER = {
  air: TRAVAIL('purger', 'Circuit d’air : faire débrancher l’alimentation en air de la foreuse et du compresseur, puis relâcher la pression, avant qu’on ouvre un raccord (p. 48).', 'Air circuit: have the air supply to the rig and the compressor disconnected, then the pressure released, before anyone opens a fitting (p. 48).'),
  huile: TRAVAIL('purger', 'Circuit d’huile : faire abaisser ou tenir les ensembles de la foreuse et relâcher la pression, avant qu’on ouvre un raccord (p. 48).', 'Oil circuit: have the rig assemblies lowered or held and the pressure released, before anyone opens a fitting (p. 48).'),
};
/** Avertisseur avant une reprise du déplacement : porteur arrêté depuis ARRET_DEPART s ou plus (pilote.js) sans
 *  klaxon depuis son dernier départ, hors du marquage (sur le marquage, l'étape se termine). But de garde : revérifié
 *  à chaque calcul, même après que la séquence l'a dépassé. */
const KLAXON_REPRISE = B('horn', undefined, {
  garde: true,
  note: e('Arrêt de plus de 3 s (limite du simulateur) : klaxonner de nouveau avant de repartir (p. 161, étape 7), puis revenir en mode TRAM.', 'Stopped for more than 3 s (simulator limit): sound the horn again before moving off (p. 161, step 7), then go back to TRAM mode.'),
  // pompe hydraulique arrêtée (après un arrêt d'urgence) : la redémarrer d'abord, l'avertissement vient juste avant de repartir
  fait: (c) => c.klaxonDepuisArret || !(c.etat.arretTram >= (c.pilote?.ARRET_DEPART ?? 3)) || c.surCible(0.3) || !c.s.pompe,
});

// Où se trouve chaque fonction : mode et couche de la manette gauche (eris.js, fonctions() et axes()).
const OU = {};
const ranger = (ids, ou) => ids.forEach((id) => { OU[id] = ou; });
ranger(['control', 'compressor', 'hydraulic-pump', 'horn', 'drill-light'], { m: 'system', c: 'start' });
ranger(['silence', 'reset', 'bottom-alarm', 'top-alarm', 'alarm-history', 'current-alarm'], { m: 'system', c: 'error' });
ranger(['diagnostic', 'start', 'configuration', 'error', 'hole'], { m: 'system' });
ranger(['increase', 'decrease', 'scroll-left', 'scroll-right', 'reset-hole-depth', 'reset-total-depth'], { m: 'system', c: 'hole' });
ranger(['tram-enable', 'laser', 'tram-reverse', 'tram-forward', 'steering-left', 'steering-right', 'cable-reel-in'], { m: 'tram' });
ranger(['outrigger', 'feed', 'stinger'], { m: 'setup' });
ranger(['dump-down', 'dump-up', 'swing-clockwise', 'swing-counterclockwise', 'feed-extend', 'feed-retract', 'mast-slide-left', 'mast-slide-right'], { m: 'setup', c: 'feed' });
ranger(['upper-stinger-out', 'upper-stinger-in', 'lower-stinger-in', 'lower-stinger-out'], { m: 'setup', c: 'stinger' });
ranger(['front-outrigger-down', 'front-outrigger-up', 'rear-outrigger-down', 'rear-outrigger-up'], { m: 'setup', c: 'outrigger' });
ranger(['slip-centralizer', 'carousel-wrench', 'carousel-water', 'arm-clamp', 'pulldown-holdback', 'pulldown', 'accrafeed'], { m: 'drill' });
ranger(['makeup-breakout', 'drill-air', 'spline-piston', 'collar-air', 'manual-drilling', 'water', 'drill-lock', 'reverse-drilling',
  'feed-forward', 'feed-reverse', 'rotation-forward', 'rotation-reverse', 'makeup', 'breakout', 'rotation-increase', 'rotation-decrease'], { m: 'drill' });
ranger(['slip-in', 'slip-out', 'centralizer-out', 'centralizer-in'], { m: 'drill', c: 'slip-centralizer' });
ranger(['breakout-wrench-in', 'breakout-wrench-out'], { m: 'drill', c: 'carousel-wrench' });
ranger(['carousel-rotate-out', 'carousel-rotate-in'], { m: 'drill', c: ['carousel-wrench', 'carousel-water'] });
ranger(['arm-in', 'arm-out', 'clamp-open', 'clamp-close'], { m: 'drill', c: 'arm-clamp' });
ranger(['pulldown-increase', 'pulldown-decrease', 'holdback-increase', 'holdback-decrease'], { m: 'drill', c: 'pulldown-holdback' });
ranger(['water-flow-increase', 'water-flow-decrease'], { m: 'drill', c: 'carousel-water' });

// Repères du train de tiges (train.js) pour les étapes de remontée.
const haut = (c, id) => { const a = c.e.axe.find((x) => x.id === id); return a ? a.y + (id === 0 ? MARTEAU.L : TIGE.L) : -9; };
// Alignement des méplats de la pièce id sur la plaque coulissante (train.js : fenêtre de 58 mm, FENETRE). Train relevé
// au-delà de la fenêtre, la plaque bute (refus « plaque-bute ») : redescendre, pas insister sur Slip In.
const ecartMeplats = (c, id) => { const { JOINT, FENETRE } = c.train.geometrie, y = haut(c, id); return y > JOINT + FENETRE ? 1 : y < JOINT ? -1 : 0; };
const versMeplats = (id, si0) => (c) => ({ 1: 'feed-forward', '-1': 'feed-reverse', 0: si0 }[ecartMeplats(c, id)]);
/** Plaque sur les méplats de la tige id : l'avance d'abord, si elle a bougé (la plaque buterait sur la tige, p. 200, étape 1). */
const SLIP_IN = (id) => A(versMeplats(id, 'slip-in'), { lent: (c) => ecartMeplats(c, id) !== 0, fait: (c) => c.e.plaqueSur === id, jusqua: (c) => (ecartMeplats(c, id) ? J.meplats : undefined) });
// Hauteur de la tige h, encore vissée à la tête, par rapport au niveau du carrousel (STAGE 1 : bande de 6 cm, train.js)
const versStage1 = (h, si0) => (c) => (c.e.stage === 1 ? si0 : (c.e.axe.find((x) => x.id === h)?.y ?? -9) > c.train.geometrie.RAMPE ? 'feed-forward' : 'feed-reverse');
const contact = (c) => !!c.train.E.refus?.has?.('contact');
const carrouselTourne = (c) => Math.abs(c.v('carousel') - c.train.E.carCible) > 1e-4;
/** Alvéole vide au transfert avant d'y ranger la tige : un carrousel arrêté entre deux alvéoles (pompe ou console coupée
 *  pendant qu'il tournait) refuserait le bras. */
const ALVEOLE_VIDE = (h) => A('carousel-rotate-out', { bref: true, enCours: carrouselTourne, fait: (c) => c.rangees.includes(h) || (c.e.carIndexe && !c.e.alveolePleine) });
const AVANT = ['rotation-forward', 'feed-forward'];
const DEG = Math.PI / 180;
const VISE_DUMP = 1 * DEG, VISE_SWING = 0.7 * DEG; // un peu dans les tolérances des étapes (1,5° et 1°)
const JEU_DUMP = 1.3 * DEG; // aplomb à reprendre au-delà
const swingCible = (c) => c.def?.swingCible ?? 0;

// Swing vers l'angle demandé et glissement du mât vers le marquage (« Mettre le mât en place »). Buts de garde : tolérances
// de la fin (scenarios.js, JEU_FIN)
const versSwing = (c) => (c.v('roll') > swingCible(c) ? 'swing-clockwise' : 'swing-counterclockwise');
const versMarquage = (c) => ((c.ecartLateral?.() ?? 0) > 0 ? 'mast-slide-left' : 'mast-slide-right');

// Élindes et stabilisateurs avant : mêmes libellés sur les deux manettes, mais chaque manette mène un côté de la machine
// (pilote.js, PAR_COTE : la manette gauche mène le côté droit de la machine, la droite le côté gauche). Un but par
// manette, fait quand le corps qu'elle mène y est (corps + L ou R : outR, stingDnL…).
const MENE = { L: 'R', R: 'L' };
const COTE_MACHINE = { L: e('côté gauche de la machine', 'left side of the rig'), R: e('côté droit de la machine', 'right side of the rig') };
const parCote = (id, corps, ok, o = {}) => ['L', 'R'].map((side) => A(id, { ...o, side, machine: COTE_MACHINE[MENE[side]], fait: (c) => ok(c, corps + MENE[side]) }));
const enBas = (c, b) => c.v(b) < 0.02;
const appuye = (c, b) => c.contact(b);

// Repli (scénario « Replier et finir le quart »). Buts de garde : ce qui serait remis de travers en cours de route
// (élinde ressortie, stabilisateur relevé trop tôt, mât relevé ou décentré) se règle avant la suite.
const pose = (c) => c.pilote.matPose();

const J = {
  sol: e('jusqu’au sol', 'down to the ground'),
  toit: e('jusqu’au toit', 'up to the back (roof)'),
  dump: e('jusqu’à Dump 90° à l’écran (mât dressé), puis relâcher', 'until Dump reads 90° on the screen (mast upright), then release'),
  swing: e('jusqu’à l’angle de Swing demandé à l’écran (± 1°, limite du simulateur)', 'until Swing reads the requested angle on the screen (± 1°, simulator limit)'),
  glisse: e('jusqu’à ce que l’axe soit aligné de côté sur le marquage (à 5 cm près, limite du simulateur)', 'until the axis is lined up sideways with the marking (within 5 cm, simulator limit)'),
  marquage: e('jusqu’au marquage orange du trou (à 30 cm près, limite du simulateur), puis relâcher', 'to the orange hole marking (within 30 cm, simulator limit), then release'),
  roc: e('jusqu’au roc : la percussion commence', 'to the rock: percussion starts'),
  collier: e('jusqu’au collier de roche (25 cm)', 'until the rock collar forms (25 cm)'),
  meplats: e('jusqu’à « méplats alignés » dans le bandeau', 'until “flats aligned” shows in the status bar'),
  preset: e('un petit coup par pied, jusqu’à la profondeur demandée', 'one short push per foot, up to the requested depth'),
  contact: e('jusqu’au contact (l’avance s’arrête)', 'until contact (the feed stops)'),
  visse: e('jusqu’au serrage du joint', 'until the joint is made up'),
  devisse: e('jusqu’à ce que le joint soit dévissé', 'until the joint is unscrewed'),
  stage2: e('jusqu’à STAGE 2 dans le bandeau', 'until STAGE 2 shows in the status bar'),
  stage1: e('jusqu’à STAGE 1 dans le bandeau', 'until STAGE 1 shows in the status bar'),
  quart: e('de 60 à 90° dans le bandeau : pas plus d’un quart de tour', 'until the status bar reads 60 to 90°: no more than a quarter turn'),
  declic: e('lentement, jusqu’au déclic', 'slowly, until the click'),
  soulager: e('à peine, juste pour soulager la plaque', 'only slightly, just to take the weight off the plate'),
  axe: e('jusqu’à ce que la tige soit sur l’axe de forage', 'until the rod is on the drill axis'),
  sorti: e('jusqu’en butée (bras sorti)', 'to the stop (arm out)'),
  rincer: e('taillant décollé du fond, air maintenu : le trou se rince', 'bit off bottom, air kept on: the hole is flushed'),
  debit: e('jusqu’à 40 % ou plus à l’écran', 'until the screen reads 40% or more'),
  faible: e('jusqu’à 5 % ou moins dans le bandeau', 'until the status bar reads 5% or less'),
  charge: e('jusqu’à 10 500 N environ dans le bandeau', 'until the status bar reads about 10,500 N'),
  tours: e('jusqu’à une rotation de 45 à 52 tr/min dans le bandeau', 'until the status bar reads 45 to 52 rpm'),
  decolle: e('taillant décollé du fond, sans arrêter la rotation', 'bit off bottom, without stopping the rotation'),
  nettoie: e('jusqu’à ce que les débris ressortent et que la pression de rotation retombe', 'until the cuttings come out again and the rotation pressure drops'),
  collet: e('jusqu’au contact, puis 5 cm de roche : le collet se forme', 'until contact, then 5 cm of rock: the collar forms'),
  retenue: e('un petit coup : la charge du bandeau reste près de 10 500 N', 'one short push: the load in the status bar stays near 10,500 N'),
  range: e('jusqu’à ce que le marteau soit rangé dans le centreur', 'until the hammer is stored in the centralizer'),
  rentree: e('jusqu’en butée (élinde rentrée)', 'to the stop (stinger retracted)'),
  pied: e('jusqu’à ce que le pied du mât soit bien décollé du sol', 'until the mast foot is well clear of the ground'),
  support: e('jusqu’à ce que le mât repose sur son support', 'until the mast rests on its support'),
  toitLibre: e('pour abaisser le haut du mât, trop près du toit', 'to lower the top of the mast, too close to the back (roof)'),
  centre: e('jusqu’à Swing −90.0 à l’écran : mât centré sur son support', 'until Swing reads −90.0 on the screen: mast centred over its support'),
  glissiere: e('jusqu’au milieu : mât centré sur son support', 'to the middle: mast centred over its support'),
  releve: e('jusqu’en butée haute', 'up to the stop'),
  degage: e('jusqu’à dégager le trou, puis relâcher', 'until the hole is clear, then release'),
};

const RENTREES = [...parCote('upper-stinger-in', 'stingUp', enBas, { garde: true, jusqua: J.rentree }), ...parCote('lower-stinger-in', 'stingDn', enBas, { garde: true, jusqua: J.rentree })];
// stabilisateurs au sol tant que le mât n'est pas couché (p. 101, 168)
const SOUTENUE = [
  ...parCote('front-outrigger-down', 'out', (c, b) => c.v('tilt') > 70 * DEG || enBas(c, b), { garde: true, jusqua: J.sol }),
  A('rear-outrigger-down', { garde: true, fait: (c) => c.v('tilt') > 70 * DEG || (enBas(c, 'jackL') && enBas(c, 'jackR')), jusqua: J.sol }),
];
// avance trop rentrée : le haut du mât toucherait le toit en se couchant ou en se dressant (9 cm de garde à 30 cm, mesuré)
const G_TOIT = A('feed-extend', { garde: true, fait: (c) => pose(c) || c.v('ext') <= 0.31, jusqua: J.toitLibre });
const COUCHER = [
  ...RENTREES, ...SOUTENUE,
  A('feed-retract', { garde: true, fait: (c) => c.v('ext') >= PIED_LEVE, jusqua: J.pied }),
  G_TOIT,
  A((c) => (c.v('roll') > 0 ? 'swing-clockwise' : 'swing-counterclockwise'), { garde: true, lent: true, bref: true, fait: (c) => pose(c) || Math.abs(c.v('roll')) < 0.3 * DEG, jusqua: J.centre }),
  A((c) => (c.v('shift') > 0 ? 'mast-slide-right' : 'mast-slide-left'), { garde: true, lent: true, bref: true, fait: (c) => pose(c) || Math.abs(c.v('shift')) < 0.005, jusqua: J.glissiere }),
  A('dump-down', { garde: true, fait: pose, jusqua: J.support }),
];
// position de déplacement (p. 161) : mât couché sur son support, stabilisateurs relevés à fond
const DEPLACEMENT = [
  ...COUCHER,
  ...parCote('front-outrigger-up', 'out', stabHaut, { garde: true, jusqua: J.releve }),
  A('rear-outrigger-up', { garde: true, fait: (c) => stabHaut(c, 'jackL') && stabHaut(c, 'jackR'), jusqua: J.releve }),
];

// Désaccouplement dérangé en route (piston cannelé relâché, console éteinte, rotation inverse trop longue) : buts de
// garde, bornés par l'état du train, tant que la tige h tient encore à celle du dessous.
const tient = (c, h) => !!c.e.axe.find((x) => x.id === h)?.bas;
const poseeSur = (c, h) => c.v('feed') <= haut(c, h) + c.train.geometrie.PIN - c.train.geometrie.SAVER + 0.003;
/** Joint de la tête détaché, ou trop dévissé pour que le piston cannelé s'engage (80 % des filets, train.js) : revisser la
 *  tête. Plaque sur h (quart de tour à refaire) : jusqu'au serrage. */
const G_TETE = (h) => A((c) => (c.e.td || poseeSur(c, h) ? 'makeup' : 'feed-forward'), {
  garde: true, lent: (c) => !c.e.td && !poseeSur(c, h),
  fait: (c) => !tient(c, h) || (c.e.td?.id === h && c.e.td.eng > 0.8 && !(c.e.plaqueSur === h && c.s.makeup && c.e.td.eng < 1)),
  jusqua: (c) => (c.e.td || poseeSur(c, h) ? J.visse : J.contact),
  note: e('Tête trop dévissée : la revisser d’abord sur la tige (Makeup), piston cannelé désengagé (p. 203).', 'Head unscrewed too far: first make it up on the rod again (Makeup), spline piston disengaged (p. 203).') });
/** Quart de tour perdu avec le joint resserré : le refaire avant le piston cannelé (p. 205, étapes 5 et 6). */
const G_QUART = (h) => A('rotation-reverse', { garde: true, lent: true, bref: true, piston: false, jusqua: J.quart,
  fait: (c) => quartFait(c) || c.e.spline || !tient(c, h) || c.e.plaqueSur !== h });
/** Quart de tour fait : le piston cannelé reste engagé jusqu'à ce que le joint du bas soit séparé (p. 205 à 207) ; sans lui,
 *  c'est la tête qui se dévisserait. */
const G_PISTON = (h) => B('spline-piston', true, { garde: true, fait: (c) => c.s.spline || !tient(c, h) || c.e.td?.id !== h || (c.e.plaqueSur === h && !quartFait(c)) });

/** Pinces refermées un peu trop longtemps (l'étape se valide au passage) : serrées, elles tiennent la tige et calent la
 *  rotation. Un petit coup pour les desserrer (p. 206). */
const G_PINCES = (h) => A('clamp-open', { garde: true, bref: true, fait: (c) => !tient(c, h) || c.e.pince !== 'serree' });

/** Désaccouplement d'une tige (manuel p. 204 à 207) : h, tige du haut (tenue par la plaque) ; b, celle du dessous. */
function cycle(h, b) {
  const TENIR = [G_TETE(h), G_PISTON(h)];
  return [
    [SLIP_IN(h)],
    // piston cannelé engagé trop tôt : il bloque le joint de la tête, le désengager pour finir la rotation
    [G_TETE(h), B('spline-piston', false, { fait: (c) => !c.s.spline || quartFait(c) }), A('rotation-reverse', { lent: true, bref: true, fait: quartFait, jusqua: J.quart })],
    [G_TETE(h), G_QUART(h), B('spline-piston', true), A('rotation-reverse', { lent: true, bref: true, fait: (c) => c.e.spline, jusqua: J.declic })],
    [...TENIR, A('feed-reverse', { lent: true, bref: true, fait: (c) => !c.e.chargee || c.e.plaqueSur !== h, jusqua: J.soulager }),
      A('slip-out', { fait: (c) => c.e.plaqueSur !== h }),
      A('feed-reverse', { fait: (c) => haut(c, b) > c.train.geometrie.JOINT + 0.02, jusqua: J.meplats }),
      SLIP_IN(b)],
    [...TENIR, A('clamp-open', { fait: (c) => c.e.o >= 1 && c.e.pinceSur === null }),
      A('carousel-rotate-out', { bref: true, enCours: carrouselTourne, fait: (c) => !c.e.alveolePleine })],
    // bras sur l'axe de forage, à 2 mrad près comme le train (train.js, brasAxe) : arrêté plus tôt, la fourche se fermerait à vide
    [...TENIR, A('arm-in', { fait: (c) => Math.abs(c.v('clamp')) < 2e-3 }),
      A('clamp-close', { fait: (c) => (c.e.pinceSur === h && c.e.pince === 'serree') || c.e.pince === 'guide' }),
      A('clamp-open', { bref: true, fait: (c) => c.e.pinceSur === h && c.e.pince === 'guide' })],
    [...TENIR, G_PINCES(h), B('makeup-breakout', true, { fait: (c) => c.s.makeup || !c.e.chaine.includes(b) }),
      A('breakout', { fait: (c) => !c.e.chaine.includes(b), jusqua: J.devisse })],
    [B('makeup-breakout', false, { fait: (c) => !c.s.makeup || c.e.stage === 1 }),
      A(versStage1(h, 'feed-reverse'), { lent: true, fait: (c) => c.e.stage === 1, jusqua: J.stage1 }),
      B('spline-piston', false),
      A(versStage1(h, 'clamp-close'), { lent: (c) => c.e.stage !== 1, fait: (c) => c.e.pince === 'serree', jusqua: (c) => (c.e.stage === 1 ? undefined : J.stage1) })],
    [B('makeup-breakout', true, { fait: (c) => c.s.makeup || !c.e.td }),
      A('breakout', { piston: false, fait: (c) => !c.e.td, jusqua: J.devisse }),
      B('makeup-breakout', false),
      A('feed-reverse', { fait: (c) => c.e.stage === 2, jusqua: J.stage2 })],
    [ALVEOLE_VIDE(h), A('arm-out', { fait: (c) => c.e.bras > 0.999, jusqua: J.sorti }), A('clamp-open', { fait: (c) => c.rangees.includes(h) })],
    [A('feed-forward', { fait: (c) => contact(c) || c.s.makeup, jusqua: J.contact }), B('makeup-breakout', true),
      A('makeup', { fait: (c) => c.e.td?.id === b && c.e.td.eng >= 1, jusqua: J.visse })],
  ];
}
const remontee = cycle(2, 1);

// Ce qui doit rester en marche pour forer (p. 145, étape 1 ; p. 217 : l'air avant l'eau). Buts de garde : un arrêt
// d'urgence, une alarme ou un appui de trop les coupe en cours d'étape, et sans eux l'avance ne fore pas ; la bulle les
// fait remettre (compresseur compris, voir resoudre) avant de continuer.
const G_MANUEL = B('manual-drilling', true, { garde: true });
const G_COLLIER = B('collar-air', true, { garde: true, fait: (c) => c.s.collar || c.s.air });
const G_AIR = B('drill-air', true, { garde: true });
const G_EAU = B('water', true, { garde: true });
/** Roche fracturée (p. 241) : pas d'air de forage à fond pendant que le foret recule et que le trou se nettoie. */
const G_AIR_REDUIT = B('collar-air', true, { garde: true, fait: (c) => !c.s.air,
  note: e('Réduire l’air : à fond, il creuse la roche fracturée et tasse le bouchon (p. 241).', 'Reduce the air: at full capacity, it hollows out the fractured rock and packs the blockage (p. 241).') });
/** Forage inversé enclenché par erreur (p. 148) : l'abaissement ne règle plus l'avance, mais le palan. */
const G_INVERSE = B('reverse-drilling', false, { garde: true });
/** Là où il ne reste qu'à attendre, aucun geste ne ramène à la pompe hydraulique arrêtée (resoudre). */
const G_POMPE = B('hydraulic-pump', true, { garde: true });
const fore = (c) => c.vu('fin-course');
/** Drill Lock tenu jusqu'en fin de course : coupé avant, il se remet. */
const G_LOCK = TP(AVANT, 'drill-lock', { garde: true, fait: (c) => c.s.lock || fore(c) });
/** Drill Lock tombé en fin de course sans que l'avance ait reculé (arrêt d'urgence, pompe arrêtée) : le remettre, pour
 *  le couper ensuite ; c'est sa coupure qui fait reculer l'avance (p. 233, étape 15). */
const G_RECUL = TP(AVANT, 'drill-lock', { garde: true, fait: (c) => c.s.lock || c.apres('recul', 'fin-course') });

/** Avertisseur avant une reprise du recul (« Replier et finir le quart »), comme KLAXON_REPRISE. */
const KLAXON_RECUL = { ...KLAXON_REPRISE, fait: (c) => c.klaxonDepuisArret || !(c.etat.arretTram >= (c.pilote?.ARRET_DEPART ?? 3)) || trouDegage(c) || !c.s.pompe };
/** Après un arrêt d'urgence : bouton relâché et alarme réinitialisée avant d'arrêter la foreuse par ses boutons. */
const SANS_ALARME = B('reset', undefined, { garde: true, fait: (c) => !c.s.estop && !c.s.alarmes.length });

// Charge sur le taillant et rotation sous Drill Lock (p. 233, étape 13 ; p. 183 et 184).
/** Vers la charge conseillée : rendre la retenue de trop, puis régler l'abaissement. */
const versCharge = (c) => (c.e.chargeReglee > REGLAGES.charge ? 'pulldown-decrease' : c.s.holdback > 1 ? 'holdback-decrease' : 'pulldown-increase');
const REGLER_CHARGE = A(versCharge, { lent: true, bref: true, fait: chargeBonne, jusqua: J.charge });
/** Un peu de retenue (p. 234) une fois la charge atteinte : ajoutée à une charge déjà basse, elle en ferait trop perdre. */
const versRetenue = (c) => (c.e.chargeReglee >= 0.97 * REGLAGES.charge && chargeBonne(c) ? 'holdback-increase' : versCharge(c));
/** Charge déréglée en route : sans elle, l'avance ne descend plus ou le taillant ne mord pas (p. 233, étape 13). */
const G_CHARGE = { ...REGLER_CHARGE, garde: true };
/** Retenue poussée trop loin : elle compense l'abaissement et l'avance ne descend plus (p. 253). En rendre. */
const G_RETENUE = A('holdback-decrease', { garde: true, lent: true, bref: true, jusqua: J.charge,
  fait: (c) => !(c.s.holdback > 0) || c.e.chargeReglee >= REGLAGES.charge * (1 - REGLAGES.pres) });
const REGLER_TOURS = A((c) => (c.e.rpmReglee > REGLAGES.rpm[1] ? 'rotation-decrease' : 'rotation-increase'), { lent: true, bref: true, fait: rotationBonne, jusqua: J.tours });

// Mât sorti de l'aplomb (Dump) pendant qu'on le centre ou qu'on pose son pied : 90° d'abord
const versAplomb = (c) => (c.v('tilt') > 0 ? 'dump-up' : 'dump-down');
const G_DUMP = A(versAplomb, { garde: true, fait: (c) => Math.abs(c.v('tilt')) < JEU_DUMP, jusqua: J.dump });
const G_SWING = A(versSwing, { garde: true, lent: true, fait: (c) => Math.abs(c.v('roll') - swingCible(c)) < JEU_FIN.swing, jusqua: J.swing });
const G_GLISSE = A(versMarquage, { garde: true, lent: true, fait: (c) => Math.abs(c.ecartLateral?.() ?? 1) <= JEU_FIN.axe, jusqua: J.glisse });

// stabilisateur relevé par erreur : le remettre au sol (à 3 cm près, comme pilote.js, pretAForer)
const assezBas = (c, b) => c.v(b) <= 0.03;
const STABS_SOL = [
  ...parCote('front-outrigger-down', 'out', assezBas, { garde: true, jusqua: J.sol }),
  A('rear-outrigger-down', { garde: true, fait: (c) => assezBas(c, 'jackL') && assezBas(c, 'jackR'), jusqua: J.sol }),
];
/** Mât qu'on dresse ou qu'on place : stabilisateurs au sol (p. 37), élindes rentrées (sorties, elles arrêtent sa descente). */
const DRESSER = [...STABS_SOL, ...RENTREES];
/** Machine calée pour forer (pilote.js, pretAForer) : un stabilisateur relevé, le mât penché ou son pied levé par erreur
 *  avant de passer en DRILL, l'avance refuserait de descendre. */
const CALEE = [
  ...STABS_SOL,
  A(versAplomb, { garde: true, fait: (c) => Math.abs(c.v('tilt')) <= 3 * DEG, jusqua: J.dump }),
  A('feed-extend', { garde: true, fait: (c) => c.sol() <= 0.08, jusqua: J.sol }),
];

/** Pour chaque scénario, chaque étape : la suite de ses buts (vide : rien à commander, on attend). */
export const GUIDES = {
  inspection: [
    [{ k: 'insp' }],
    [UI('#insp-rendre', e('Rendre la liste de contrôle : bouton « Rendre la liste » du panneau de la mission.', 'Hand in the checklist: “Hand in the checklist” button in the mission panel.'))],
  ],
  demarrer: [
    [P()], [B('control', true)],
    // test de l'arrêt d'urgence (p. 45, 156) : l'enfoncer, le relâcher, réinitialiser l'alarme 10
    [ES(true, { fait: (c) => c.s.visite.has('estop') }), ES(false, { fait: (c) => c.s.visite.has('estop') && !c.s.estop }), C('error'), B('reset', undefined, { fait: (c) => !c.s.alarmes.length })],
    [B('hydraulic-pump', true)],
    [UI('#m-vanne', e('Ouvrir la vanne d’entrée d’eau de la mine : bouton « Arrivée d’eau de la mine » du panneau de la mission (ou le repère sur la machine), puis « Ouvrir la vanne ».', 'Open the mine water inlet valve: “Mine water inlet” button in the mission panel (or the marker on the rig), then “Open the valve”.'))],
    [B('compressor', true)], [B('drill-light', true)],
  ],
  deplacer: [
    // marquage dépassé de plus de 30 cm : la bulle propose de reculer (Tram Reverse) au lieu d'avancer encore. Le
    // déplacement est un but de garde : passé sur le marquage sans s'y arrêter, la bulle le propose de nouveau.
    // Reprise après un arrêt (ARRET_DEPART s ou plus, pilote.js) : avertir de nouveau avant de bouger (p. 161,
    // étape 7 ; faute « sans-klaxon ») ; Horn est dans SYSTEM, couche Start, puis retour en mode TRAM (but de garde)
    // p. 161, étape 4 : vérifier que la zone est exempte de personnes et d'obstacles (boutons du panneau de la mission)
    [ZONE(e('Câble de 600 V : déroulé avant de partir (p. 228) ; ne jamais rouler dessus (p. 169).', '600 V cable: unwound before moving off (p. 228); never drive over it (p. 169).'))],
    [B('horn', undefined, { fait: (c) => c.klaxon && (c.quand?.get('klaxon') ?? 0) > (c.zoneLibre || 0) })],
    [M('tram')],
    [B('tram-enable', true)],
    // stabilisateurs abaissés (la foreuse refuse de rouler) ou mât dressé par erreur : la position de déplacement d'abord (p. 161)
    [...DEPLACEMENT, KLAXON_REPRISE, B('tram-enable', true), A((c) => ((c.ecartCible?.() ?? -1) > 0 ? 'tram-reverse' : 'tram-forward'), { garde: true, fait: (c) => c.surCible(0.3), jusqua: J.marquage }), R('R')],
    [R('R'), B('tram-enable', false)],
  ],
  'mise-en-place': [
    [M('setup')],
    parCote('front-outrigger-down', 'out', enBas, { jusqua: J.sol }),
    [A('rear-outrigger-down', { jusqua: J.sol })],
    // le mât arrêté dans la fenêtre de 1,5° (scenarios.js, matVertical), puis la manette relâchée ; dépassé, on revient
    [...DRESSER, G_TOIT, A(versAplomb, { fait: (c) => Math.abs(c.v('tilt')) < VISE_DUMP, jusqua: J.dump }), R('L'), R('R')],
    // sens qui mène roll vers l'angle demandé (def.swingCible ; pilote.js, AXE : Swing Clockwise fait baisser roll,
    // Counterclockwise le fait monter)
    [...DRESSER, A(versSwing, { lent: true, fait: (c) => Math.abs(c.v('roll') - swingCible(c)) < VISE_SWING, jusqua: J.swing }), R('L'), R('R')],
    // glissement du mât vers le marquage (pilote.js, AXE : Mast Slide Left fait monter shift, qui déplace l'axe vers
    // +z dans le repère de la machine) ; ecartLateral : marquage − axe, en z (main.js)
    // aplomb, Swing ou centrage dérangé avant que les élindes soient calées : la bulle le fait reprendre (but de garde)
    [...DRESSER, G_DUMP, G_SWING, A(versMarquage, { lent: true, fait: (c) => Math.abs(c.ecartLateral?.() ?? 1) <= 0.04, jusqua: J.glisse }), R('R')],
    [...DRESSER, G_DUMP, G_SWING, G_GLISSE, A('feed-extend', { jusqua: J.sol })],
    parCote('lower-stinger-out', 'stingDn', appuye, { jusqua: J.sol }),
    parCote('upper-stinger-out', 'stingUp', appuye, { jusqua: J.toit }),
  ],
  preparer: [
    [{ k: 'insp', texte: e('Ouvrir chaque point : repère orange « ? » ou ligne de la liste. Lire la fiche, puis choisir « En ordre » ou « À corriger d’abord ».', 'Open each point: orange “?” marker or line of the list. Read the card, then choose “In order” or “Fix first”.') }],
    [UI('#insp-rendre', e('Rendre la liste : bouton « Rendre la liste » du panneau de la mission.', 'Hand in the list: “Hand in the checklist” button in the mission panel.'))],
  ],
  forer: [
    // Hole Configuration (p. 137) : champ Preset Depth (n° 1), puis la valeur, un pied par poussée
    [C('hole'), A((c) => (c.s.champ < 1 ? 'scroll-right' : 'scroll-left'), { garde: true, bref: true, fait: (c) => c.s.champ === 1 }),
      A((c) => (c.s.preset > (c.def?.presetCible ?? 0) ? 'decrease' : 'increase'), { bref: true, fait: (c) => c.s.preset === c.def?.presetCible, jusqua: J.preset })],
    [...CALEE, M('drill')],
    [A('centralizer-in')],
    [B('manual-drilling', true)],
    [B('collar-air', true)],
    [G_MANUEL, G_COLLIER, B('water', true), A('water-flow-increase', { fait: (c) => c.s.debitEau >= REGLAGES.eau, jusqua: J.debit })],
    [G_MANUEL, A('pulldown-decrease', { fait: (c) => c.s.pulldown <= REGLAGES.faible, jusqua: J.faible }), R('L')],
    [...CALEE, G_MANUEL, G_COLLIER, G_EAU, G_RETENUE, A('feed-forward', { lent: true, jusqua: J.roc })],
    [B('reset-hole-depth', undefined, { fait: (c) => c.e.resetAuRoc })],
    [G_MANUEL, G_COLLIER, G_EAU, G_RETENUE, A(AVANT, { lent: true, jusqua: J.collier })],
    [B('drill-air', true)],
    [TP(AVANT, 'drill-lock'), R('R')],
    // réglages sous Drill Lock (p. 233, étape 13) : la manette droite relâchée d'abord, elle y règle la rotation
    [G_INVERSE, G_LOCK, R('R'), REGLER_CHARGE, R('L')],
    [G_INVERSE, G_LOCK, R('L'), REGLER_TOURS, R('R')],
    // Drill Lock relancé après un arrêt : la manette poussée pour l'activer a changé la rotation, elle est à régler de nouveau
    [G_INVERSE, G_LOCK, R('R'), REGLER_CHARGE, R('L'), REGLER_TOURS, R('R')],
    [G_RECUL, R('R'), B('drill-lock', false)],
    [A('feed-reverse', { lent: true, bref: true, jusqua: J.meplats })],
    // p. 200 : rotation arrêtée, air encore ouvert, taillant décollé du fond (le trou se rince) ; air coupé en route
    // (console éteinte, arrêt d'urgence) : la bulle le fait remettre
    [G_POMPE, { ...G_AIR, fait: (c) => c.s.air || c.s.collar }, R('R'), A('feed-reverse', { lent: true, bref: true, fait: (c) => !c.e.surFond, jusqua: J.rincer })],
    [B('water', false), B('drill-air', false), B('collar-air', false)],
  ],
  ajouter: [
    [SLIP_IN(0)],
    [B('manual-drilling', false), B('makeup-breakout', true)],
    [A('breakout', { piston: false, jusqua: J.devisse })],
    [B('makeup-breakout', false), A('feed-reverse', { jusqua: J.stage2 })],
    [A('clamp-close', { fait: (c) => c.e.pince === 'serree' }), A('arm-in', { jusqua: J.axe })],
    [B('makeup-breakout', false), A('feed-forward', { fait: (c) => contact(c) || c.s.makeup, jusqua: J.contact }),
      B('makeup-breakout', true), A('makeup', { jusqua: J.visse })],
    [A('clamp-open', { bref: true })],
    [B('makeup-breakout', false, { fait: (c) => contact(c) || !c.s.makeup }), A('feed-forward', { lent: true, fait: (c) => contact(c) || c.s.makeup, jusqua: J.contact }),
      B('makeup-breakout', true), A('makeup', { jusqua: J.visse })],
    // pinces refermées à vide au carrousel (alvéole vide) : les rouvrir avant de tourner le carrousel ; une tige déjà
    // prise (n'importe laquelle) termine l'étape
    [B('makeup-breakout', false), A('clamp-open', { fait: (c) => c.e.o >= 1 || (c.e.bras > 0.99 && (c.e.pinceSur > 1 || c.e.o >= 0.45)) }), A('arm-out', { fait: (c) => c.e.bras > 0.999, jusqua: J.sorti }),
      A('carousel-rotate-in', { bref: true, enCours: carrouselTourne, fait: (c) => c.e.pinceSur > 1 || (c.e.carIndexe && c.e.alveolePleine) }), A('clamp-close')],
    [B('manual-drilling', true), A('feed-reverse', { lent: true, bref: true, fait: (c) => !c.e.chargee, jusqua: J.soulager }), A('slip-out')],
    // charge sortie de celle conseillée (retenue poussée trop loin, abaissement touché) : on la reprend d'abord
    [G_MANUEL, A(versRetenue, { lent: true, bref: true, fait: (c) => c.s.holdback > 0 && chargeBonne(c), jusqua: (c) => (versRetenue(c) === 'holdback-increase' ? J.retenue : J.charge) }), R('L')],
    [G_MANUEL, G_AIR, G_EAU, G_CHARGE, A(AVANT, { lent: true, jusqua: J.contact })],
    [G_INVERSE, G_LOCK, G_CHARGE, R('R')],
    [G_RECUL, R('R'), B('drill-lock', false)],
    // angles relus après la première tige (p. 242, étape 5) : la touche Mode seulement, le mât ne bouge pas
    [{ ...M('setup'), garde: true, note: e('Première tige forée : relire les angles du mât, qui s’affichent en mode SETUP (p. 242).', 'First rod drilled: read the mast angles again; they show in SETUP mode (p. 242).') }],
    [{ ...M('drill'), garde: true, note: e('Lire Dump et Swing à l’écran. S’ils avaient changé : remonter le train et relever l’avance, puis réaligner (p. 238). Inchangés : continuer.', 'Read Dump and Swing on the screen. Had they changed: pull the string and lift the feed, then realign (p. 238). Unchanged: carry on.') }],
  ],
  remonter: [
    [M('drill'), B('water', false), B('drill-air', false), B('collar-air', false)],
    [M('drill'), B('manual-drilling', false), B('accrafeed', false)],
    ...remontee,
    [...cycle(1, 0).flat()],
    [A('feed-reverse', { lent: true, bref: true, fait: (c) => !c.e.chargee || c.e.plaque !== 'engagee', jusqua: J.soulager }),
      A('slip-out', { fait: (c) => c.e.plaque === 'ouverte' }), A('feed-reverse', { jusqua: J.range })],
    [...parCote('upper-stinger-in', 'stingUp', enBas), ...parCote('lower-stinger-in', 'stingDn', enBas)],
  ],
  replier: [
    [M('setup')],
    parCote('upper-stinger-in', 'stingUp', enBas, { jusqua: J.rentree }),
    parCote('lower-stinger-in', 'stingDn', enBas, { jusqua: J.rentree }),
    [...RENTREES, ...SOUTENUE, A('feed-retract', { jusqua: J.pied })],
    [...COUCHER, R('L'), R('R')],
    [...COUCHER, ...parCote('front-outrigger-up', 'out', stabHaut, { jusqua: J.releve })],
    [...DEPLACEMENT],
    [ZONE(e('La foreuse va reculer : bien regarder derrière elle.', 'The rig is going to back up: look carefully behind it.'))],
    [B('horn', undefined, { fait: (c) => c.klaxon && (c.quand?.get('klaxon') ?? 0) > (c.zoneLibre || 0) })],
    [...DEPLACEMENT, KLAXON_RECUL, B('tram-enable', true), A('tram-reverse', { garde: true, fait: trouDegage, jusqua: J.degage }), R('R')],
    [R('R'), B('tram-enable', false)],
    // frein de stationnement (p. 177, étape 3) : un bouton de la cabine, rappelé avant les stabilisateurs (étape 4)
    [...parCote('front-outrigger-down', 'out', enBas, { garde: true, jusqua: J.sol, note: e('Sur la machine, le frein de stationnement se serre d’abord (p. 177, étape 3).', 'On the rig, the parking brake is applied first (p. 177, step 3).') }), A('rear-outrigger-down', { fait: (c) => STABS.every((b) => enBas(c, b)), jusqua: J.sol })],
    [SANS_ALARME, B('compressor', false)],
    [SANS_ALARME, B('compressor', false), B('hydraulic-pump', false)],
    [P(false)],
  ],
  // trou qui se bloque (p. 241). La bulle laisse d'abord l'apprenant voir les signes : elle ne montre Drill Lock qu'au bout
  // de quelques secondes (bouchon à 30 %, train.js). Reculer et nettoyer à l'air de collier ; air déjà coupé : c'est permis.
  blocage: [
    [G_INVERSE, TP(AVANT, 'drill-lock', { garde: true, fait: (c) => c.s.lock || c.vu('blocage') }),
      B('drill-lock', false, { garde: true, fait: (c) => !c.s.lock || !(c.e.bouchon > 0.3),
        note: e('Les débris diminuent et la pression de rotation monte : le trou se bloque (p. 240, 241).', 'The cuttings decrease and the rotation pressure rises: the hole is blocking up (p. 240, 241).') }), G_CHARGE],
    [G_AIR_REDUIT],
    [G_AIR_REDUIT, A(['rotation-forward', 'feed-reverse'], { lent: true, jusqua: J.decolle })],
    [G_AIR_REDUIT, A('rotation-forward', { jusqua: J.nettoie })],
    [G_MANUEL, B('collar-air', true, { garde: true, note: e('Former d’abord un collet, à l’air de collier et à l’eau (p. 241).', 'Form a collar first, with collar air and water (p. 241).') }), G_EAU, G_CHARGE, A(AVANT, { lent: true, jusqua: J.collet })],
    [G_INVERSE, TP(AVANT, 'drill-lock', { garde: true }), G_CHARGE, R('R')],
  ],
  alarme: [
    [],
    [C('error')],
    [B('silence', undefined, { fait: (c) => c.s.silence || !c.s.alarmes.length })],
    [C('error'), UI('#m-extra .diag', e('Lire l’alarme à l’écran, puis choisir sa cause dans le panneau de la mission.', 'Read the alarm on the screen, then choose its cause in the mission panel.'))],
    // avant qu'on touche à la foreuse (p. 47 à 50) : l'eau avant l'air (p. 204, étape 3), puis les deux moteurs, le verrou, la purge
    [B('water', false), B('drill-air', false), B('collar-air', false), B('compressor', false), B('hydraulic-pump', false)],
    [TRAVAIL('cadenas', 'Tout est arrêté : faire verrouiller les panneaux haute tension et les batteries, pour que rien ne démarre pendant le travail (p. 48 à 50).', 'Everything is stopped: have the high-voltage panels and the batteries locked, so that nothing starts during the work (p. 48 to 50).', { fait: (c) => c.panne.cadenas }),
      UI('#m-purger', (c) => PURGER[c.panne.def?.circuit === 'air' ? 'air' : 'huile'].texte, { fait: (c) => c.panne.purge })],
    [TRAVAIL('corriger', 'La foreuse est isolée : le travail peut commencer.', 'The rig is isolated: the work can start.')],
    [TRAVAIL('retirer', 'Le verrou se retire quand le travail de tous est terminé (p. 49, étape 4).', 'The lock comes off when everyone’s work is done (p. 49, step 4).')],
    [B('reset', undefined, { fait: (c) => !c.s.alarmes.length })],
    [B('hydraulic-pump', true), B('compressor', true), B('manual-drilling', true), B('drill-air', true), B('water', true), TP(AVANT, 'drill-lock'), R('R')],
  ],
  urgence: [
    // C'est la réaction qui est évaluée (faute critique « lent » au-delà de 4 s, qui termine le scénario) : ni anneau
    // ni bulle d'elles-mêmes, pour ne pas désigner le bouton à la place de l'apprenant ; seulement sur demande (« ? »).
    // Machine arrêtée avant que personne ne vienne (arrêt d'urgence sans danger, console éteinte, pompe coupée) : la
    // personne ne vient que la machine en marche (main.js, surveillerScenario) ; la remettre en marche d'abord.
    [B('hydraulic-pump', true, { garde: true, fait: (c) => c.intrusion.declenchee || c.s.pompe }), ES(true, { note: e('Dès qu’une personne entre dans la zone de danger.', 'As soon as a person enters the danger zone.'), discret: true })],
    [ES(false, { attendre: (c) => !c.intrusion.degagee })],
    [C('error'), B('reset', undefined, { fait: (c) => !c.s.alarmes.length })],
    [B('hydraulic-pump', true), B('compressor', true)],
    [UI('#m-signaler', e('Signaler le quasi-accident au superviseur : bouton « Signaler le quasi-accident » du panneau de la mission (p. 32).', 'Report the near miss to the supervisor: “Report the near miss” button in the mission panel (p. 32).'))],
  ],
  // Incendie (feu.js). Le départ du feu et sa reprise sont à voir sur la foreuse : ces deux gestes ne sont montrés que sur
  // demande (« ? »). Aucun but n'y fait relâcher l'arrêt d'urgence ni rallumer la console, avant (direct) ou après ;
  // relâché, la bulle le fait enfoncer de nouveau (FEU_ARRET, but de garde).
  feu: [
    [B('hydraulic-pump', true, { garde: true, fait: (c) => c.feu.parti || c.s.pompe }),
      ES(true, { direct: true, discret: true, note: e('Dès qu’un feu se voit sur la foreuse (p. 51, étapes 1 et 2).', 'As soon as a fire can be seen on the rig (p. 51, steps 1 and 2).') })],
    [ES(true, { direct: true, note: e('La foreuse en marche peut alimenter le feu (p. 51, étape 2).', 'A running rig can feed the fire (p. 51, step 2).') })],
    [FEU_ARRET, UI('#m-feu-distance', e('L’extincteur est sur la foreuse, à côté des flammes : y monter est trop risqué (p. 51, étape 6). Panneau de la mission : « Rester à distance ».', 'The extinguisher is on the rig, next to the flames: climbing up there is too risky (p. 51, step 6). Mission panel: “Stay at a distance”.'))],
    [FEU_ARRET, EXT(false, { fait: (c) => !!c.s.ext?.ouvert }), EXT(true, { fait: (c) => c.feu.actif })],
    [FEU_ARRET, UI('#m-feu-galerie', e('La décharge vient dans 10 secondes : s’éloigner tout de suite, l’issue derrière soi (p. 54). Panneau de la mission : « Par la galerie libre ».', 'The discharge comes in 10 seconds: move away at once, with the way out behind you (p. 54). Mission panel: “Through the clear drift”.'))],
    [FEU_ARRET, UI('#m-feu-prendre', e('Les flammes sont éteintes : prendre l’extincteur portatif, le feu peut reprendre (p. 51, étape 5). Panneau de la mission : « Aller le prendre ».', 'The flames are out: take the portable extinguisher, the fire can start again (p. 51, step 5). Mission panel: “Go and get it”.'), { enCours: (c) => !c.feu.eteint })],
    [FEU_ARRET, UI('#m-feu-viser', e('Dès que le feu reprend : « Viser la base des flammes », dans le panneau de la mission. On vise à 4 m et on appuie sur le pistolet (p. 53).', 'As soon as the fire starts again: “Aim at the base of the flames”, in the mission panel. Aim from 4 m and squeeze the nozzle (p. 53).'), { discret: true, enCours: (c) => !!c.feu.jet })],
    [FEU_ARRET, UI('#m-feu-signaler', e('Arrêt d’urgence toujours enfoncé, signaler l’incendie : « Signaler l’incendie au superviseur », dans le panneau de la mission (p. 76).', 'With the emergency stop still pressed, report the fire: “Report the fire to the supervisor”, in the mission panel (p. 76).'))],
  ],
};

/** Constructeurs de buts et textes « jusqu'à… », pour la table d'un autre modèle (DU311-T : t/guides-t.js). */
export const BUTS = { B, A, TP, M, C, R, P, ES, UI, EXT, J, ZONE, KLAXON_REPRISE };

// ------------------------------------------------------------------ résolution du geste

/** Valeur d'un but, ou fonction du contexte qui la donne. */
const selon = (x, c) => (typeof x === 'function' ? x(c) : x);
const idsDe = (G, c) => [].concat(selon(G.ids, c));
const coucheDe = (ou, eris) => (Array.isArray(ou.c) ? (ou.c.find((x) => eris.couches().includes(x)) || ou.c[0]) : ou.c);
const R_AVANT = new Set(['feed-forward', 'feed-reverse', 'rotation-forward', 'rotation-reverse']);
// Fonctions de manette qui règlent une valeur de l'écran Hole Configuration : elles répondent pompe hydraulique arrêtée.
const SANS_POMPE = new Set(['increase', 'decrease', 'scroll-left', 'scroll-right']);

/** But atteint ? (état de la console ou prédicat du but) */
function fait(G, c) {
  const s = c.s, eris = c.eris;
  if (G.fait) return !!G.fait(c);
  switch (G.k) {
    case 'power': return s.power === (G.on !== false);
    case 'estop': return s.estop === G.on;
    case 'mode': return s.power && s.mode === G.m;
    case 'couche': return s.power && s.mode === OU[G.c]?.m && eris.couche() === G.c;
    case 'btn': return G.on === undefined ? false : !!eris.actif(G.id) === G.on;
    case 'tp': return !!eris.actif(G.id);
    case 'relacher': return !s[G.side].x && !s[G.side].y;
    default: return false;
  }
}

/** Geste à faire pour avancer vers le but G (prérequis compris), ou null s'il n'y a rien à commander. */
function resoudre(G, c, prof = 0) {
  const s = c.s, eris = c.eris;
  if (prof > 6) return null;
  if (G.k === 'insp' || G.k === 'ui') return { ...G, texte: selon(G.texte, c) };
  if (G.k === 'ext') return { k: 'ext', tenir: G.tenir };
  if (G.k === 'estop' && G.direct) return s.estop === G.on ? null : { k: 'estop', on: G.on, note: G.garde ? null : G.note, attendre: false, discret: !!G.discret }; // (but de garde : sa note passe devant)
  if (G.k === 'power' && G.on === false) return s.power ? { k: 'power', on: false } : null;
  if (G.k === 'power') return s.power ? null : { k: 'power' };
  if (!s.power) return { k: 'power' };
  if (G.k === 'estop') return s.estop === G.on ? null : { k: 'estop', on: G.on, note: G.note, attendre: !!G.attendre?.(c), discret: !!G.discret };
  if (s.estop) return { k: 'estop', on: false };
  if (G.k === 'relacher') return fait(G, c) ? null : { k: 'relacher', side: G.side };
  const ids = G.k === 'axe' || G.k === 'tp' ? idsDe(G, c) : [];
  // Fonction hydraulique (manette, Tram Enable) : rien ne répond pompe hydraulique arrêtée, comme après un arrêt
  // d'urgence ou une alarme (p. 45, 125). L'alarme de l'arrêt d'urgence se réinitialise d'abord (couche Error, Reset),
  // puis la pompe se redémarre (couche Start).
  if (!s.pompe && (ids.some((i) => !SANS_POMPE.has(i)) || (G.k === 'btn' && G.id === 'tram-enable' && G.on !== false))) {
    return resoudre(s.alarmes.some((a) => a.n === 10) ? B('reset') : B('hydraulic-pump', true), c, prof + 1);
  }
  // après un arrêt d'urgence, l'alarme 10 se réinitialise avant de redémarrer la pompe ou le compresseur (p. 45)
  if (G.k === 'btn' && G.on && (G.id === 'hydraulic-pump' || G.id === 'compressor') && !eris.actif(G.id) && s.alarmes.some((a) => a.n === 10)) return resoudre(B('reset'), c, prof + 1);
  // l'air demande le compresseur (p. 171) ; Drill Lock demande le forage manuel (ou l'Accrafeed), l'air, puis l'eau
  // (p. 145, étape 1 ; p. 217 : l'air avant l'eau). Réglé avant de changer de mode : le compresseur est dans SYSTEM.
  if (G.k === 'btn' && G.on && (G.id === 'drill-air' || G.id === 'collar-air') && !s.compresseur) return resoudre(B('compressor', true), c, prof + 1);
  if (G.k === 'tp' && G.id === 'drill-lock' && !s.lock) {
    const manque = !s.manual && !s.accrafeed ? 'manual-drilling' : !s.air ? 'drill-air' : !s.eau ? 'water' : null;
    if (manque) return resoudre(B(manque, true), c, prof + 1);
  }
  // piston cannelé : son bouton n'est plus à l'écran en forage manuel ni en Accrafeed (eris.js, fonctions) ; les couper pour
  // l'atteindre, et le désengager avant de passer en forage manuel (jamais de rotation vers l'avant avec lui, p. 203)
  if (G.k === 'btn' && G.on !== undefined && !!eris.actif(G.id) !== G.on) {
    if (G.id === 'spline-piston' && (s.manual || s.accrafeed)) return resoudre(B(s.accrafeed ? 'accrafeed' : 'manual-drilling', false), c, prof + 1);
    if (G.id === 'manual-drilling' && G.on && s.spline) return resoudre(B('spline-piston', false), c, prof + 1);
  }
  const cle = G.k === 'mode' ? G.m : G.k === 'couche' ? G.c : G.k === 'btn' ? G.id : ids[0];
  const ou = G.k === 'mode' ? { m: G.m } : OU[cle] || {};
  // mode : touche Mode + manette gauche (p. 124) ; hors SYSTEM, il faut avoir pris le contrôle (p. 123)
  if (ou.m && s.mode !== ou.m) {
    if (ou.m !== 'system' && !s.control) return resoudre(B('control', true), c, prof + 1);
    const n = MODES.indexOf(ou.m) - MODES.indexOf(s.mode);
    return { k: 'mode', m: ou.m, dir: Math.sign(n), n: Math.abs(n), tenue: s.modeKey };
  }
  if (s.modeKey) return { k: 'modeOff', m: s.mode };
  if (G.k === 'mode') return null;
  const couche = G.k === 'couche' ? G.c : ou.c ? coucheDe(ou, eris) : null;
  if (couche && eris.couche() !== couche) return { k: 'btn', side: 'L', id: couche, pos: BOUTON.L[couche], couche: true };
  if (G.k === 'couche') return null;
  if (G.k === 'btn') {
    const side = BOUTON.R[G.id] && G.id !== 'tram-enable' ? 'R' : 'L';
    if (G.on !== undefined && !!eris.actif(G.id) === G.on) return null;
    return { k: 'btn', side, id: G.id, pos: BOUTON[side][G.id], on: G.on };
  }
  // déplacement : sans Tram Enable, la manette droite est désactivée (p. 138)
  if (s.mode === 'tram' && !s.tramEnable && ids.some((i) => i.startsWith('tram-') || i.startsWith('steering-'))) return resoudre(B('tram-enable', true), c, prof + 1);
  // manette droite en DRILL : Drill Lock et Makeup/Breakout changent ses fonctions (p. 144, 145)
  if (s.mode === 'drill') {
    const mk = ids.some((i) => i === 'makeup' || i === 'breakout');
    const av = ids.some((i) => R_AVANT.has(i));
    if (av && s.lock && G.k === 'axe') return resoudre(B('drill-lock', false), c, prof + 1);
    // forage inversé enclenché par erreur : la tête peut ne plus monter, et l'avance n'est plus réglée (p. 148, 254) ; la
    // charge reste au maximum quoi qu'on fasse de l'abaissement : le couper aussi avant de la régler
    if ((av || ids.some((i) => /^(pulldown|holdback)-/.test(i))) && s.reverse && s.manual) return resoudre(B('reverse-drilling', false), c, prof + 1);
    // piston cannelé : désengagé pour tourner vers l'avant (p. 203), sinon l'état que demande le but
    const piston = ids.some((i) => i === 'makeup' || i === 'rotation-forward') ? false : G.piston;
    if (piston !== undefined && !!s.spline !== piston) return resoudre(B('spline-piston', piston), c, prof + 1);
    // Makeup et Breakout ne prennent la manette que Drill Lock, Accrafeed et Manual Drilling coupés (eris.js, axes)
    const tient = mk && (s.lock ? 'drill-lock' : s.accrafeed ? 'accrafeed' : s.manual ? 'manual-drilling' : null);
    if (tient) return resoudre(B(tient, false), c, prof + 1);
    if (mk && !s.makeup) return resoudre(B('makeup-breakout', true), c, prof + 1);
    if (av && s.makeup && !s.manual && !s.accrafeed) return resoudre(B('makeup-breakout', false), c, prof + 1);
  }
  const d = direction(eris, ids, G.side);
  if (!d) return null;
  if (G.k === 'tp') return { k: 'tp', ...d, ids, id: G.id, pos: BOUTON.R[G.id] };
  const tram = s.mode === 'tram' && ids.some((i) => i.startsWith('tram-') || i.startsWith('steering-'));
  return { k: 'axe', ...d, ids, lent: !!selon(G.lent, c), bref: !!G.bref, jusqua: selon(G.jusqua, c), machine: G.machine, tram, tramPos: tram ? BOUTON.L['tram-enable'] : undefined };
}

/** Manette et sens qui commandent ces fonctions dans l'écran affiché : { side, x, y } (y = 1 : poussée). seule :
 *  manette imposée (élindes, stabilisateurs avant : chaque manette mène un côté de la machine). */
function direction(eris, ids, seule = null) {
  const ax = eris.axes();
  for (const side of seule ? [seule] : ['L', 'R']) {
    let x = 0, y = 0, n = 0;
    for (const id of ids) {
      const a = ax[side];
      if (a.up === id) { y = 1; n++; } else if (a.down === id) { y = -1; n++; } else if (a.left === id) { x = -1; n++; } else if (a.right === id) { x = 1; n++; }
    }
    if (n === ids.length) return { side, x, y };
  }
  return null;
}

// ------------------------------------------------------------------ textes

const POS = { HG: 1, HD: 2, MG: 3, MD: 4, B: 5 };
const toucheBouton = (side, pos) => (side === 'L' ? (pos === 'C' ? 'Q' : String(POS[pos])) : pos === 'C' ? 'E' : String((POS[pos] + 5) % 10));
const touchesManette = (side, x, y) => (side === 'L'
  ? [y > 0 && 'W', y < 0 && 'S', x < 0 && 'A', x > 0 && 'D']
  : [y > 0 && '↑', y < 0 && '↓', x < 0 && '←', x > 0 && '→']).filter(Boolean).join(' + ');
const cote = (side) => (side === 'L' ? e('gauche', 'left') : e('droite', 'right'));
const nom = (id) => `<b>${esc(T[id]?.[0] || id)}</b>`;
function sens(x, y) {
  const v = y > 0 ? e('vers l’avant (haut)', 'forward (up)') : y < 0 ? e('vers soi (bas)', 'back towards you (down)') : null;
  const h = x < 0 ? e('à gauche', 'to the left') : x > 0 ? e('à droite', 'to the right') : null;
  if (v && h) return e(`${y > 0 ? 'en haut' : 'en bas'} ${x < 0 ? 'à gauche' : 'à droite'} (diagonale)`, `${y > 0 ? 'up' : 'down'} and ${x < 0 ? 'left' : 'right'} (diagonal)`);
  return v || h;
}

/** Texte de la bulle : { html, cle (touches du clavier), lire (la part qui dit le geste, sans la façon de poser le doigt) }.
 *  tactile : au doigt. */
function texte(g, tactile) {
  const F = !en();
  const clic = tactile ? e('toucher', 'tap') : e('cliquer', 'click');
  const L = (x) => t(x);
  switch (g.k) {
    case 'power':
      if (g.on === false) return { html: F ? `Éteindre la console : ${L(clic)} l’interrupteur <b>marche/arrêt</b>, sous l’arrêt d’urgence.` : `Turn the console off: ${L(clic)} the <b>on/off</b> switch, under the emergency stop.`, cle: 'P' };
      return { html: F ? `Allumer la console : ${L(clic)} l’interrupteur <b>marche/arrêt</b>, sous l’arrêt d’urgence.` : `Turn the console on: ${L(clic)} the <b>on/off</b> switch, under the emergency stop.`, cle: 'P' };
    case 'estop':
      if (g.on) return { html: `${g.note ? `${esc(L(g.note))} ` : ''}${F ? `Enfoncer l’<b>arrêt d’urgence</b> : ${L(clic)} le gros bouton rouge.` : `Press the <b>emergency stop</b>: ${L(clic)} the big red button.`}`, cle: F ? 'Espace' : 'Space' };
      if (g.attendre) return { html: F ? 'Garder l’<b>arrêt d’urgence</b> enfoncé tant que la personne est dans la zone. Zone dégagée : le relâcher.' : 'Keep the <b>emergency stop</b> pressed while the person is in the zone. Zone clear: release it.', cle: '' };
      // relâcher : geste tenu 1 s (console.js), comme on tourne ou tire le bouton sur la machine (p. 46)
      return { html: F ? `Relâcher l’<b>arrêt d’urgence</b> : ${tactile ? 'tenir' : 'tenir enfoncé'} le bouton rouge 1 s (sur la machine, on le tourne ou on le tire).` : `Release the <b>emergency stop</b>: ${tactile ? 'hold' : 'hold down'} the red button 1 s (on the rig, it is turned or pulled).`, cle: F ? 'Espace 1 s' : 'Space 1 s' };
    case 'ext':
      return g.tenir ? { html: F ? 'Couvercle ouvert : tenir l’<b>interrupteur du système extincteur</b> enfoncé <b>5 secondes</b>, jusqu’à ce que sa barre soit pleine.' : 'Cover open: hold the <b>fire suppression switch</b> down for <b>5 seconds</b>, until its bar is full.', cle: F ? 'F, tenue 5 s' : 'F, held 5 s' }
        : { html: F ? `Système extincteur : ${L(clic)} son <b>couvercle rouge</b>, sous l’arrêt d’urgence, pour le soulever.` : `Fire suppression system: ${L(clic)} its <b>red cover</b>, under the emergency stop, to lift it.`, cle: 'F' };
    case 'mode': {
      const vers = g.dir > 0 ? e('droite', 'right') : e('gauche', 'left');
      const fois = g.n > 1 ? (F ? ` ${g.n} fois (revenir au centre entre deux)` : ` ${g.n} times (back to the centre in between)`) : '';
      const cle = `Q + ${g.dir > 0 ? 'D' : 'A'}${g.n > 1 ? ` ×${g.n}` : ''}`;
      if (tactile) return { html: F ? `Mode ${nom(g.m)} : <b>tenir la touche Mode</b> d’un doigt et, de l’autre, pousser la manette gauche vers la ${L(vers)}${fois}.` : `${nom(g.m)} mode: <b>hold the Mode key</b> with one finger and, with another, push the left joystick to the ${L(vers)}${fois}.`, cle };
      if (g.tenue) return { html: F ? `Touche Mode verrouillée 🔒 : pousser la manette gauche vers la ${L(vers)}${fois} jusqu’au mode ${nom(g.m)}.` : `Mode key locked 🔒: push the left joystick to the ${L(vers)}${fois} until ${nom(g.m)} mode.`, cle };
      return { html: F ? `Mode ${nom(g.m)} : 1. un clic sur la <b>touche Mode</b> la verrouille enfoncée 🔒 ; 2. pousser la manette gauche vers la ${L(vers)}${fois} ; 3. un second clic la relâche.` : `${nom(g.m)} mode: 1. one click on the <b>Mode key</b> locks it down 🔒; 2. push the left joystick to the ${L(vers)}${fois}; 3. a second click releases it.`, cle };
    }
    case 'modeOff':
      return { html: tactile ? (F ? `Mode ${nom(g.m)} atteint : lâcher la <b>touche Mode</b>.` : `${nom(g.m)} mode reached: let go of the <b>Mode key</b>.`)
        : (F ? `Mode ${nom(g.m)} atteint : recliquer la <b>touche Mode</b> pour la relâcher (🔒 disparaît).` : `${nom(g.m)} mode reached: click the <b>Mode key</b> again to release it (🔒 goes away).`), cle: 'Q' };
    case 'btn': {
      const cle = toucheBouton(g.side, g.pos);
      // Tram Enable (console.js) : au doigt, actif seulement pendant l'appui ; à la souris, un clic le verrouille 🔒 et
      // un second le relâche ; au clavier, 5 tenue, ou un appui bref qui le verrouille.
      if (g.id === 'tram-enable') {
        if (tactile) return { html: g.on === false ? (F ? `Relâcher ${nom(g.id)} : lever le doigt de son bouton ; les pointeurs disparaissent.` : `Release ${nom(g.id)}: lift your finger off its button; the pointers go away.`)
          : (F ? `${nom(g.id)} (manette gauche, bouton du bas) : le <b>tenir d’un doigt pendant tout le déplacement</b> (orange, pointeurs à l’écran) ; il se relâche dès qu’on lève le doigt.` : `${nom(g.id)} (left joystick, bottom button): <b>hold it with one finger for the whole move</b> (orange, pointers on the screen); it releases as soon as you lift your finger.`), cle };
        return { html: g.on === false ? (F ? `Relâcher ${nom(g.id)} : un second clic sur son bouton (manette gauche ; 🔒 disparaît) ou relâcher la touche 5 ; les pointeurs disparaissent.` : `Release ${nom(g.id)}: a second click on its button (left joystick; 🔒 goes away) or let go of key 5; the pointers go away.`)
          : (F ? `${nom(g.id)} (manette gauche, bouton du bas) : un clic le verrouille enfoncé 🔒 (orange, pointeurs à l’écran) ; un second clic le relâche. Clavier : 5 tenue, ou un appui bref pour le verrouiller.` : `${nom(g.id)} (left joystick, bottom button): one click locks it down 🔒 (orange, pointers on the screen); a second click releases it. Keyboard: hold 5, or tap it to lock.`), cle };
      }
      if (g.couche) return { html: F ? `Couche ${nom(g.id)} : ${L(clic)} son bouton sur la manette gauche (ou son nom dans la liste de l’écran).` : `${nom(g.id)} layer: ${L(clic)} its button on the left joystick (or its name in the screen list).`, cle };
      const etat = g.on === true ? (F ? ' : il passe à l’orange' : ': it turns orange') : g.on === false ? (F ? ' pour le désactiver (l’orange s’éteint)' : ' to turn it off (the orange goes out)') : '';
      return { html: F ? `${L(clic).replace(/^./, (x) => x.toUpperCase())} ${nom(g.id)} sur la manette ${L(cote(g.side))} (ou dans la liste de l’écran)${etat}.` : `${L(clic).replace(/^./, (x) => x.toUpperCase())} ${nom(g.id)} on the ${L(cote(g.side))} joystick (or in the screen list)${etat}.`, cle };
    }
    case 'axe': {
      const noms = g.ids.map(nom).join(' + ');
      const course = g.lent ? (F ? ', à peine (près du centre, mouvement lent)' : ', only slightly (near the centre, slow motion)') : '';
      const bref = g.bref ? (F ? ', par petits coups brefs' : ', in short taps') : '';
      const jq = g.jusqua ? `, ${esc(L(g.jusqua))}` : '';
      const mach = g.machine ? ` (${esc(L(g.machine))})` : '';
      const ou = tactile ? (g.tram ? (F ? 'Garder un doigt sur Tram Enable et poser l’autre sur le point orange.' : 'Keep one finger on Tram Enable and put the other on the orange dot.')
        : (F ? 'Poser le doigt sur le point orange et le garder.' : 'Put your finger on the orange dot and keep it there.'))
        : (F ? 'Appuyer sur le point orange et tenir le bouton de la souris.' : 'Press on the orange dot and hold the mouse button.');
      const lire = F ? `Manette ${L(cote(g.side))}${mach} ${L(sens(g.x, g.y))}${course} : ${noms}${bref}${jq}.`
        : `${L(cote(g.side)).replace(/^./, (x) => x.toUpperCase())} joystick${mach} ${L(sens(g.x, g.y))}${course}: ${noms}${bref}${jq}.`;
      return { html: `${lire} ${ou}`, lire, cle: touchesManette(g.side, g.x, g.y) };
    }
    case 'tp':
      return { html: F ? `Tenir la manette droite ${L(sens(g.x, g.y))} pour ${g.ids.map(nom).join(' + ')} et, pendant ce temps, appuyer sur ${nom(g.id)}. ${tactile ? 'Un doigt sur la manette, un autre sur le bouton.' : 'À la souris : tenir les flèches du clavier et cliquer le bouton.'} Puis relâcher la manette : l’avance devient automatique.`
        : `Hold the right joystick ${L(sens(g.x, g.y))} for ${g.ids.map(nom).join(' + ')} and, meanwhile, press ${nom(g.id)}. ${tactile ? 'One finger on the joystick, another on the button.' : 'With a mouse: hold the keyboard arrows and click the button.'} Then release the joystick: the feed becomes automatic.`,
      cle: `${touchesManette('R', g.x, g.y)} + ${toucheBouton('R', g.pos)}` };
    case 'relacher':
      return { html: F ? `Relâcher la manette ${L(cote(g.side))} : elle revient au centre.` : `Release the ${L(cote(g.side))} joystick: it springs back to the centre.`, cle: '' };
    case 'insp':
      if (g.texte) return { html: esc(L(g.texte)), cle: '' };
      return { html: F ? `${L(clic).replace(/^./, (x) => x.toUpperCase())} le repère orange « ? » sur la machine (ou un point de la liste), lire la fiche et bien regarder la machine, puis choisir <b>Conforme</b> ou <b>Défaut</b>. Glisser pour tourner autour de la foreuse.`
        : `${L(clic).replace(/^./, (x) => x.toUpperCase())} the orange “?” marker on the rig (or a point of the list), read the card and look carefully at the rig, then choose <b>OK</b> or <b>Defect</b>. Drag to walk the camera around the rig.`, cle: '' };
    case 'ui':
      return { html: esc(L(g.texte)), cle: '' };
    case 'eris':
      return { html: F ? `L’écran ERIS agrandi cache la commande : ${L(clic)} <b>⤢</b> pour le réduire.` : `The enlarged ERIS screen hides the control: ${L(clic)} <b>⤢</b> to shrink it.`, cle: '' };
    case 'console':
      return { html: F ? `La console est repliée : ${L(clic)} <b>${esc(g.lib)}</b> pour l’afficher.` : `The console is folded away: ${L(clic)} <b>${esc(g.lib)}</b> to show it.`, cle: '' };
    default: return { html: '', cle: '' };
  }
}

/** Mots à lire d'un texte (balises et signes seuls ôtés). */
const compterMots = (html) => html.replace(/<[^>]*>/g, ' ').split(/\s+/).filter((x) => /[\p{L}\p{N}]/u.test(x)).length;

// ------------------------------------------------------------------ schémas (SVG de la bulle)

const ECHELLE = 22;
function schemaManette(x, y, { lent = false, cote: cs = '', bouton = null } = {}) {
  const k = (lent ? 0.55 : 1) * ECHELLE;
  const dx = (x * k).toFixed(1), dy = (-y * k).toFixed(1);
  const fl = x || y ? `<path class="gd-s-fl" d="M60 44 L${(60 + x * 34).toFixed(1)} ${(44 - y * 34).toFixed(1)}" marker-end="url(#gd-pointe)"/>` : '';
  const b = bouton ? `<rect class="gd-s-b gd-s-tape" x="${bouton.x}" y="6" width="34" height="14" rx="3"/><text x="${bouton.x + 17}" y="16.5" class="gd-s-t">${esc(bouton.t)}</text>` : '';
  return `<svg viewBox="0 0 120 84" aria-hidden="true"><defs><marker id="gd-pointe" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#ffb46b"/></marker></defs>
    <circle class="gd-s-socle" cx="60" cy="44" r="34"/>${fl}<circle class="gd-s-pouce" cx="60" cy="44" r="12" style="--dx:${dx}px;--dy:${dy}px"/>${b}
    ${cs ? `<text x="10" y="80" class="gd-s-t gd-s-g">${esc(cs)}</text>` : ''}</svg>`;
}
function schemaTete(side, pos, libelle) {
  const ordre = ['HG', 'HD', 'MG', 'MD', 'B', 'C'];
  const cases = ordre.map((p, i) => {
    const x = 6 + (i % 3) * 37, y = 22 + Math.floor(i / 3) * 24, on = p === pos;
    return `<rect class="gd-s-b${on ? ' on gd-s-tape' : ''}" x="${x}" y="${y}" width="34" height="19" rx="4"/>${on ? `<text x="${x + 17}" y="${y + 13}" class="gd-s-t">${esc(libelle)}</text>` : ''}`;
  }).join('');
  return `<svg viewBox="0 0 120 84" aria-hidden="true"><text x="6" y="14" class="gd-s-t gd-s-g" text-anchor="start">${esc(t(side === 'L' ? e('Manette gauche', 'Left joystick') : e('Manette droite', 'Right joystick')))}</text>${cases}<circle class="gd-s-doigt" cx="0" cy="0" r="7"/></svg>`;
}
function schema(g, tactile) {
  const court = (id) => { const s = T[id]?.[0] || id; return s.length > 9 ? `${s.slice(0, 8)}…` : s; };
  switch (g.k) {
    case 'power':
      return '<svg viewBox="0 0 120 84" aria-hidden="true"><rect class="gd-s-b on gd-s-tape" x="26" y="30" width="68" height="26" rx="6"/><circle cx="42" cy="43" r="6" class="gd-s-vert"/><text x="70" y="47" class="gd-s-t">ON/OFF</text></svg>';
    case 'estop':
      return `<svg viewBox="0 0 120 84" aria-hidden="true"><circle cx="60" cy="44" r="32" fill="#e6b800"/><circle cx="60" cy="44" r="24" class="gd-s-rouge${g.attendre ? '' : ' gd-s-tape'}"/>${g.on ? '<path class="gd-s-fl" d="M60 2 L60 14" marker-end="url(#gd-p2)"/>' : '<path class="gd-s-fl" d="M86 30 A30 30 0 0 1 86 58" marker-end="url(#gd-p2)"/>'}<defs><marker id="gd-p2" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#ffb46b"/></marker></defs></svg>`;
    case 'ext':
      return `<svg viewBox="0 0 120 84" aria-hidden="true"><rect x="22" y="${g.tenir ? 34 : 24}" width="76" height="40" rx="7" fill="#23282e" stroke="#e6b800" stroke-width="3"/>${g.tenir
        ? `<path d="M30 34 L36 12 L84 12 L90 34 z" fill="#a3160c" stroke="#7d0f07"/><rect class="gd-s-rouge gd-s-tape" x="46" y="42" width="28" height="24" rx="5"/><text x="110" y="58" class="gd-s-t">5 s</text>`
        : '<rect class="gd-s-rouge gd-s-tape" x="30" y="31" width="60" height="26" rx="5"/><path class="gd-s-fl" d="M60 40 L60 10" marker-end="url(#gd-p4)"/>'}<defs><marker id="gd-p4" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#ffb46b"/></marker></defs></svg>`;
    case 'mode': {
      // touche Mode (verrouillée à la souris) + manette gauche vers le côté du mode voulu
      const k = `<rect class="gd-s-b on${g.tenue ? '' : ' gd-s-tape'}" x="2" y="30" width="34" height="22" rx="4"/><text x="19" y="44.5" class="gd-s-t">MODE${tactile ? '' : ' 🔒'}</text>`;
      const dx = (g.dir * ECHELLE * 0.8).toFixed(1);
      return `<svg viewBox="0 0 120 84" aria-hidden="true"><defs><marker id="gd-p3" viewBox="0 0 10 10" refX="7" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0 0L10 5L0 10z" fill="#ffb46b"/></marker></defs>${k}
        <text x="44" y="45" class="gd-s-t gd-s-g">+</text><circle class="gd-s-socle" cx="82" cy="42" r="28"/><path class="gd-s-fl" d="M82 42 L${82 + g.dir * 27} 42" marker-end="url(#gd-p3)"/><circle class="gd-s-pouce gd-s-retard" cx="82" cy="42" r="10" style="--dx:${dx}px;--dy:0px"/>
        ${g.n > 1 ? `<text x="82" y="82" class="gd-s-t">×${g.n}</text>` : ''}</svg>`;
    }
    case 'modeOff':
      return `<svg viewBox="0 0 120 84" aria-hidden="true"><rect class="gd-s-b on gd-s-tape" x="34" y="28" width="52" height="28" rx="5"/><text x="60" y="46" class="gd-s-t">MODE${tactile ? '' : ' 🔓'}</text></svg>`;
    case 'btn': return schemaTete(g.side, g.pos, court(g.id));
    case 'axe': return schemaManette(g.x, g.y, { lent: g.lent, cote: t(cote(g.side)).toUpperCase() });
    case 'tp': return schemaManette(g.x, g.y, { cote: t(cote('R')).toUpperCase(), bouton: { x: 84, t: court(g.id) } });
    case 'relacher': return schemaManette(0, 0, { cote: t(cote(g.side)).toUpperCase() });
    default:
      return `<svg viewBox="0 0 120 84" aria-hidden="true"><circle class="gd-s-rond gd-s-tape" cx="60" cy="40" r="16"/><path class="gd-s-curseur" d="M62 44 l0 26 l7 -7 l6 12 l5 -2 l-6 -12 l10 0 z"/></svg>`;
  }
}

// ------------------------------------------------------------------ interface

/**
 * Crée la bulle d'aide. opts : eris, ctx (contexte des scénarios), partie(), def() (scénario en cours), toast(texte),
 * guides (table des buts par scénario et par étape ; par défaut GUIDES, celle de la DU311), surMontrer (appelé par
 * « Montre-moi » à la place du doigt fantôme : la démonstration qui prend les commandes, demonstration.js).
 * Retourne { maj, geste, etat } ; maj() est appelée par la boucle d'interface (10 fois par seconde).
 */
export function creerGuide({ eris, ctx, partie, def, toast = () => {}, guides = GUIDES, surMontrer = null }) {
  const s = eris.s;
  let actif = true;
  // la démonstration (demonstration.js) joue : bulle toujours affichée, sans « Montre-moi » ni « ✕ »
  let demoActif = false;
  let aJouer = false;   // geste calculé pour être exécuté (evaluer : démonstration, bancs), pas pour être montré
  try { actif = localStorage.getItem(CLE) !== 'off'; } catch (err) { /* stockage refusé : bulles affichées */ }
  let tactile = !!window.matchMedia?.('(pointer: coarse)').matches;
  // téléphone, debout ou couché : mêmes seuils que sim.css et mise-en-page.js
  const TELEPHONE = window.matchMedia?.('(max-width: 600px), (max-width: 900px) and (orientation: landscape)') || { matches: false };
  window.addEventListener('pointerdown', (ev) => {
    const tt = ev.pointerType === 'touch' || ev.pointerType === 'pen';
    if (ev.pointerType && tt !== tactile) { tactile = tt; dernierHtml = ''; }
  }, { capture: true, passive: true });

  const hote = document.body;
  const mk = (cls, tag = 'div') => { const d = document.createElement(tag); d.className = cls; d.hidden = true; hote.appendChild(d); return d; };
  const anneaux = [mk('gd-anneau'), mk('gd-anneau'), mk('gd-anneau')];
  const point = mk('gd-point');
  point.innerHTML = `<svg aria-hidden="true"><line/><circle r="${R_POINT}"/></svg>`; // rayon recalculé dans placerPoint
  const bulle = mk('gd-bulle');
  bulle.setAttribute('role', 'status');
  bulle.setAttribute('aria-live', 'polite');
  const doigts = [mk('gd-doigt'), mk('gd-doigt')];

  // état de la séquence de l'étape en cours
  let cleEtape = '', ptr = 0, cleGeste = '', depuis = 0, force = false, dernierHtml = '';
  let geste = null, affiche = null, cibles = [], pointVu = '';

  function sauver(on) {
    actif = on;
    try { localStorage.setItem(CLE, on ? 'on' : 'off'); } catch (err) { /* rien */ }
  }

  /** Geste courant (null : rien à commander). Première étape : l'avertissement du scénario passe devant (scenarios.js, avis). */
  function calculer() {
    const g = prochain(), avis = partie()?.etape === 0 && def()?.avis;
    return g && avis && !g.avant ? { ...g, avant: avis } : g;
  }
  /** But atteint ; un but { demo: true } n'existe que pour la démonstration, jamais dans la bulle de l'apprenant. */
  const atteint = (G) => (!!G.demo && !aJouer && !demoActif) || fait(G, ctx);
  function prochain() {
    const P = partie(), D = def();
    if (!P || !D || P.fini) return null;
    const etapes = guides[D.id];
    if (!etapes) return null;
    const cle = `${D.id}:${P.etape}`;
    if (cle !== cleEtape) { cleEtape = cle; ptr = 0; force = false; }
    const buts = etapes[P.etape] || [];
    // but de garde non atteint (klaxon avant une reprise) : il passe avant la suite de la séquence
    const garde = buts.find((G) => G.garde && !atteint(G));
    if (garde) { const g = resoudre(garde, ctx); return g && garde.note ? { ...g, avant: garde.note } : g; }
    for (let relu = false; ;) {
      while (ptr < buts.length && atteint(buts[ptr])) ptr++;
      if (ptr >= buts.length) {
        // suite épuisée sans que l'étape soit faite : un but atteint ne l'est plus (mât poussé trop loin, commande
        // coupée) ; on y revient une fois, sinon il n'y a qu'à attendre la machine
        ptr = relu ? -1 : buts.findIndex((G) => !atteint(G));
        relu = true;
        if (ptr < 0) { ptr = buts.length; return null; }
      }
      const G = buts[ptr];
      if (G.enCours?.(ctx)) return null;
      const g = resoudre(G, ctx);
      // bouton déjà dans l'état voulu : ce but est fait, on passe au suivant
      if (!g && G.k === 'btn' && G.on !== undefined) { ptr++; continue; }
      return g;
    }
  }

  /** Conteneurs qui défilent autour de el (overflow auto ou scroll), du plus proche au plus lointain. */
  const defilants = (el) => {
    const out = [];
    for (let p = el.parentElement; p && p !== document.body; el = p, p = p.parentElement) {
      if (getComputedStyle(el).position === 'fixed') break; // posé sur la page : rien ne le rogne
      const s = getComputedStyle(p);
      if (/auto|scroll/.test(s.overflowY + s.overflowX)) out.push(p);
    }
    return out;
  };
  /** Partie visible, pour el, d'un conteneur qui défile : entre l'en-tête et les boutons collants du panneau de la mission. */
  const fenetreDe = (p, el) => {
    const r = p.getBoundingClientRect();
    // (au téléphone, panneau replié : le titre est une colonne à gauche, il ne cache rien)
    const colle = (sel) => { const x = p.id === 'mission' && p.querySelector(sel); return x && !x.contains(el) && getComputedStyle(x).position === 'sticky' ? x.offsetHeight : 0; };
    return { l: r.left, t: r.top + colle('.m-tete'), r: r.right, b: r.bottom - colle('.m-pied') };
  };
  /** Élément rogné par un conteneur qui défile (moins de la moitié de sa hauteur ou de sa largeur y est visible). */
  const rogne = (el, r) => defilants(el).some((p) => {
    const f = fenetreDe(p, el);
    return Math.min(r.bottom, f.b) - Math.max(r.top, f.t) < r.height / 2 || Math.min(r.right, f.r) - Math.max(r.left, f.l) < r.width / 2;
  });
  const visible = (el) => {
    if (!el || el.hidden) return false;
    const r = el.getBoundingClientRect();
    return r.width > 2 && r.height > 2 && getComputedStyle(el).display !== 'none' && getComputedStyle(el).visibility !== 'hidden' && !rogne(el, r);
  };
  /** Fait défiler le conteneur le plus proche (lui seul, pas la page) pour montrer el en entier, s'il est rogné. */
  const amener = (el) => {
    const p = defilants(el)[0];
    if (!p) return;
    const f = fenetreDe(p, el), r = el.getBoundingClientRect(), m = 6;
    if (r.top < f.t + m) p.scrollTop -= f.t + m - r.top;
    else if (r.bottom > f.b - m) p.scrollTop += Math.min(r.bottom - (f.b - m), r.top - (f.t + m));
  };
  const q = (sel) => document.querySelector(sel);
  const bouton = (side, pos) => q(`#console .ce-b[data-side="${side}"][data-pos="${pos}"]`);
  const pad = (side) => q(`#console .ce-pad[data-side="${side}"]`);
  // nom de la fonction dans la liste de l'écran ERIS ; sur téléphone, seulement quand l'écran est agrandi (vignette sinon)
  const liste = (side, id) => (TELEPHONE.matches && !q('#ce-ecran-boite.grand') ? null : q(`#ce-ecran [data-er-side="${side}"][data-er-id="${id}"]`));
  /** Commande cachée sous l'écran ERIS agrandi (plus du quart de sa surface). */
  const sousEris = (el) => {
    const b = q('#ce-ecran-boite.grand');
    if (!b || b.contains(el)) return false;
    const r = el.getBoundingClientRect(), B = b.getBoundingClientRect();
    return Math.max(0, Math.min(r.right, B.right) - Math.max(r.left, B.left)) * Math.max(0, Math.min(r.bottom, B.bottom) - Math.max(r.top, B.top)) > r.width * r.height / 4;
  };

  /** Éléments à l'écran : [principal (ancre de la bulle), autres anneaux…] et point de la manette. */
  function cibler(g) {
    const out = { els: [], pad: null };
    switch (g.k) {
      case 'power': out.els = [q('#ce-power')]; break;
      case 'estop': out.els = [q('#ce-estop')]; break;
      case 'ext': out.els = [q('#ce-feu')]; break;
      case 'mode': out.els = g.tenue ? [pad('L'), bouton('L', 'C')] : [bouton('L', 'C'), pad('L')]; if (g.tenue) out.pad = { side: 'L', x: g.dir, y: 0 }; break;
      case 'modeOff': out.els = [bouton('L', 'C')]; break;
      case 'btn': out.els = [bouton(g.side, g.pos), liste(g.side, g.id)]; break;
      case 'axe': out.els = [pad(g.side), g.tram && tactile ? bouton('L', g.tramPos) : null]; out.pad = { side: g.side, x: g.x, y: g.y, lent: g.lent }; break;
      case 'tp': out.els = [bouton('R', g.pos), pad('R'), liste('R', g.id)]; out.pad = { side: 'R', x: g.x, y: g.y }; break;
      case 'relacher': out.els = [pad(g.side)]; break;
      case 'insp': {
        const m = [...document.querySelectorAll('.insp-m')].find((x) => !ctx.insp?.decisions?.[x.dataset.id] && x.style.display !== 'none' && visible(x));
        out.els = [m || q('#m-extra .insp-l:not(.ok):not(.ko)')];
        break;
      }
      case 'ui': out.els = [q(g.sel)]; break;
      default: break;
    }
    out.els = out.els.filter(Boolean);
    return out;
  }

  // ---------------------------------------------------------------- placement
  function placerAnneau(a, el, rond) {
    const r = el.getBoundingClientRect(), m = 4;
    Object.assign(a.style, { left: `${r.left - m}px`, top: `${r.top - m}px`, width: `${r.width + 2 * m}px`, height: `${r.height + 2 * m}px` });
    a.classList.toggle('rond', rond);
    a.hidden = false;
  }
  /**
   * Centre de la manette et point où appuyer pour le sens (x, y), avec le rayon du point (rp). Chaque axe poussé y
   * vaut, en fraction du rayon de la manette, au moins le seuil de la console plus le rayon du point et la marge (tout
   * le point est au-delà du seuil) ; le point entier reste dans le disque. Geste lent : au plus près de ce minimum ;
   * sinon plus loin (course plus grande).
   */
  const centrePad = (side, x, y, lent = false) => {
    const r = pad(side).getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2, rr = Math.min(r.width, r.height) / 2;
    const rp = Math.max(5, Math.min(R_POINT, rr * 0.12));
    const n = Math.sqrt((x ? 1 : 0) + (y ? 1 : 0)) || 1;
    const bas = SEUIL + (rp + MARGE_PX) / rr, haut = (1 - (rp + MARGE_PX) / rr) / n;
    const k = bas <= haut ? Math.min(haut, Math.max(bas, (lent ? 0.5 : 0.85) / n)) : (bas + haut) / 2;
    return { cx, cy, rp, px: cx + Math.sign(x) * k * rr, py: cy - Math.sign(y) * k * rr };
  };
  function placerPoint(p) {
    const c0 = centrePad(p.side, p.x, p.y, p.lent), { cx, cy, px, py, rp } = c0;
    const x0 = Math.min(cx, px) - 12, y0 = Math.min(cy, py) - 12, w = Math.abs(px - cx) + 24, h = Math.abs(py - cy) + 24;
    Object.assign(point.style, { left: `${x0}px`, top: `${y0}px`, width: `${w}px`, height: `${h}px` });
    const svg = point.firstChild;
    svg.setAttribute('width', w); svg.setAttribute('height', h);
    const l = svg.querySelector('line'), c = svg.querySelector('circle');
    l.setAttribute('x1', cx - x0); l.setAttribute('y1', cy - y0); l.setAttribute('x2', px - x0); l.setAttribute('y2', py - y0);
    c.setAttribute('cx', px - x0); c.setAttribute('cy', py - y0); c.setAttribute('r', rp.toFixed(1));
    point.hidden = false;
    rangerNoms(c0);
  }
  // Le nom de chaque sens est écrit sur la manette, là où le point se pose. Le point donne la course à faire : ramené vers
  // le centre, il ferait aller la machine moins vite. C'est donc le nom qui se range à côté de lui, au plus court, tant
  // que le point est affiché, sans toucher un autre nom, un bouton, le message ni le bord de l'écran.
  const decales = new Map(); // nom de fonction (.ce-ax) → [dx, dy, lignes d'origine s'il est passé sur deux lignes]
  let cleNoms = '';
  function decaler(n, dx, dy, L0) {
    if (dx || dy || L0) decales.set(n, [dx, dy, L0]); else decales.delete(n);
    if (!L0) n.style.whiteSpace = n.style.width = n.style.textAlign = '';
    // même centrage que la feuille de style (.ce-u et .ce-d en largeur, .ce-l et .ce-r en hauteur)
    n.style.transform = !dx && !dy ? '' : n.matches('.ce-u, .ce-d') ? `translate(calc(-50% + ${dx}px), ${dy}px)` : `translate(${dx}px, calc(-50% + ${dy}px))`;
  }
  function remettreNoms() { for (const n of [...decales.keys()]) decaler(n, 0, 0); cleNoms = ''; }
  function rangerNoms({ cx, cy, px, py, rp }) {
    const W = window.innerWidth, H = window.innerHeight, boite = (r, k, dx = 0, dy = 0) => ({ l: r.left - k - dx, t: r.top - k - dy, r: r.right + k - dx, b: r.bottom + k - dy });
    const autour = (x, y, k) => ({ l: x - k, t: y - k, r: x + k, b: y + k });
    const aire = (A, Z) => Math.max(0, Math.min(A.r, Z.r) - Math.max(A.l, Z.l)) * Math.max(0, Math.min(A.b, Z.b) - Math.max(A.t, Z.t));
    // lignes de texte de chaque nom, à sa place d'origine
    const lignes = (n) => { const g = document.createRange(), [dx = 0, dy = 0] = decales.get(n) || []; g.selectNodeContents(n); return [...g.getClientRects()].map((r) => boite(r, 0, dx, dy)); };
    const noms = [...document.querySelectorAll('#console .ce-ax')].filter((n) => n.textContent.trim() && n.getClientRects().length).map((n) => ({ n, L: decales.get(n)?.[2] || lignes(n) }));
    const fixes = [...document.querySelectorAll('#console .ce-b, #ce-msg, #ce-etat, #etat > span, #ce-estop, #ce-feu, #ce-power, #ce-ecran-boite')].filter((el) => el.getClientRects().length).map((el) => boite(el.getBoundingClientRect(), 1));
    const plat = (A) => `${Math.round(A.l)},${Math.round(A.t)},${Math.round(A.r)},${Math.round(A.b)}`;
    const cle = [W, H, cx, cy, px, py, ...noms.flatMap((x) => [x.n.textContent, ...x.L.map(plat)]), '|', ...fixes.map(plat)].join(';');
    if (cle === cleNoms) return;
    const replies = [...decales.values()].some((x) => x[2]);
    remettreNoms(); cleNoms = cle;
    if (replies) for (const x of noms) x.L = lignes(x.n);
    // le rond (trait compris) et 2 px d'air ; les tirets, du centre au rond ; les bords de l'écran
    const rond = autour(px, py, rp + 3), tirets = Array.from({ length: 9 }, (_, i) => autour(cx + (px - cx) * i / 9, cy + (py - cy) * i / 9, 3));
    fixes.push({ l: -1e4, t: -1e4, r: 2, b: 1e4 }, { l: W - 2, t: -1e4, r: 1e4, b: 1e4 }, { l: -1e4, t: H - 2, r: 1e4, b: 1e4 });
    for (const x of noms.filter(({ L }) => L.some((A) => aire(A, rond) > 0))) {
      const gene = [[rond, 1e3], ...tirets.map((A) => [A, 20]), ...fixes.map((A) => [A, 300]), ...noms.filter((y) => y !== x).flatMap((y) => { const [dx, dy] = decales.get(y.n) || [0, 0]; return y.L.map((A) => [{ l: A.l + dx - 2, t: A.t + dy, r: A.r + dx + 2, b: A.b + dy }, 300]); })];
      const chercher = (L) => {
        const DX = Math.ceil(Math.max(...L.map((A) => A.r - A.l)) + 2 * rp + 8), DY = Math.ceil(L.reduce((h, A) => h + A.b - A.t, 0) + 2 * rp + 8);
        let mieux = { c: Infinity, dx: 0, dy: 0 };
        for (let dy = -DY; dy <= DY; dy++) for (let dx = -DX; dx <= DX; dx += 2) {
          let c = Math.abs(dx) + 1.5 * Math.abs(dy);
          for (const A of L) for (const [Z, w] of gene) { if (c >= mieux.c) break; c += w * aire({ l: A.l + dx, t: A.t + dy, r: A.r + dx, b: A.b + dy }, Z); }
          if (c < mieux.c) mieux = { c, dx, dy };
        }
        return mieux;
      };
      const m = chercher(x.L);
      decaler(x.n, m.dx, m.dy);
      // nom long écrit d'un trait au-dessus ou au-dessous, sans place libre (français, téléphone couché) : sur deux lignes
      if (m.c > Math.abs(m.dx) + 1.5 * Math.abs(m.dy) + 1 && x.L.length === 1 && x.n.matches('.ce-u, .ce-d')) {
        const L0 = x.L;
        decaler(x.n, 0, 0);
        Object.assign(x.n.style, { whiteSpace: 'normal', width: `${Math.ceil((L0[0].r - L0[0].l) / 2 + 12)}px`, textAlign: 'center' });
        const L = lignes(x.n), m2 = chercher(L);
        if (m2.c < m.c) { x.L = L; decaler(x.n, m2.dx, m2.dy, L0); } else decaler(x.n, m.dx, m.dy);
      }
    }
  }
  /** Zones que la bulle évite pour le geste g : [boîte, poids par pixel]. Les valeurs à surveiller (bandeau d'état, mât) pèsent
   *  plus lourd pendant un geste de manette. */
  function zonesMolles(g, boite, W) {
    const tel = TELEPHONE.matches, tenir = g?.k === 'axe' || g?.k === 'tp';
    const Z = MOU.flatMap(([sel, w]) => [...document.querySelectorAll(sel)].filter((el) => visible(el) && el.textContent.trim()).map((el) => [boite(el), w]));
    for (const el of document.querySelectorAll('#etat > span')) if (visible(el)) Z.push([boite(el), tenir ? 3 : 1]);
    // mode et couche de l'écran, en toutes lettres : ce qu'on regarde en changeant de mode ou de couche
    const mc = q('#ce-etat');
    if (mc && visible(mc) && mc.textContent.trim()) Z.push([boite(mc), tenir ? 1.5 : 5]);
    const eris = q('#ce-ecran-boite');
    if (eris && visible(eris)) {
      const E = boite(eris), h = E.t + (E.b - E.t) * 0.6;
      // vignette du téléphone : presque rien à y lire ; sinon les cadrans et les valeurs (haut), puis la liste (bas)
      if (tel && !eris.classList.contains('grand')) Z.push([E, 0.15]);
      else Z.push([{ ...E, b: h }, 0.9], [{ ...E, t: h }, 0.35]);
    }
    const vue = q('#vue');
    if (vue) {
      const V = boite(vue);
      Z.push([V, 0.08]);
      if (!tel) Z.push([{ l: W * 0.42, r: W * 0.58, t: V.t, b: V.b }, tenir ? 1.2 : 0.4]);
    }
    return Z;
  }
  let placee = null; // dernière place : { cle, sig, W, H, forme, x, y, cote_, cx, cy, gene }
  /**
   * Place la bulle dans l'écran sans couvrir aucune des commandes cerclées (els : la principale puis les autres), ni, s'il
   * reste une autre place, aucune autre commande ni son nom (DUR) : on essaie des positions au-dessus, au-dessous et sur
   * les côtés de chaque commande cerclée, puis toute la page, et on garde celle qui gêne le moins (zones évitées, puis
   * distance à la commande visée). Au téléphone, si elle ne tient nulle part, elle essaie deux autres formes : sans son
   * dessin (moins haute), puis plus étroite. La pointe vise la commande choisie comme ancre. Pour un même geste, la bulle
   * reste où elle est tant que sa place reste bonne.
   */
  function placerBulle(els, g) {
    const W = window.innerWidth, H = window.innerHeight, m = 8, gap = 12, tel = TELEPHONE.matches;
    const boite = (el, k = 0) => { const r = el.getBoundingClientRect(); return { l: r.left - k, t: r.top - k, r: r.right + k, b: r.bottom + k }; };
    // démonstration : son bandeau passe devant la bulle (demonstration.css), elle commence donc sous lui
    const bandeau = demoActif && q('#demo-barre'), mh = bandeau && visible(bandeau) ? Math.max(m, boite(bandeau).b + 4) : m;
    const ancres = els.filter(visible).map((el) => boite(el, 4));
    // commande hors de vue (panneau défilé par l'apprenant) : pas de bulle posée au hasard
    if (!ancres.length) { bulle.hidden = true; return; }
    const molles = zonesMolles(g, boite, W);
    const dures = [...document.querySelectorAll(DUR)].filter((el) => visible(el) && !sousEris(el) && (!el.matches('.ce-b, .ce-ax') || el.textContent.trim())).flatMap((el) => {
      // l'arrêt d'urgence avant tout le reste ; deux points au bord d'un bouton ne cachent rien : évités, sans plus
      const b = boite(el, el.matches('.ce-ax') ? 1 : -2), w = el.id === 'ce-estop' ? 8 : 1;
      if (!el.matches('.ce-pad')) molles.push([boite(el, 2), 40]);
      if (!el.matches('.ce-pad')) return [[b, w]];
      // manette ronde : deux rectangles qui en prennent presque tout le disque (ses coins sont libres)
      const d = (b.r - b.l) * 0.15;
      return [[{ ...b, l: b.l + d, r: b.r - d }, w], [{ ...b, t: b.t + d, b: b.b - d }, w]];
    });
    const aire = (A, Z) => Math.max(0, Math.min(A.r, Z.r) - Math.max(A.l, Z.l)) * Math.max(0, Math.min(A.b, Z.b) - Math.max(A.t, Z.t));
    const somme = (B, L) => L.reduce((n, [Z, w]) => n + w * aire(B, Z), 0);
    const milieu = (r) => [(r.l + r.r) / 2, (r.t + r.b) / 2];
    const former = (forme) => { for (const c of ['sans-dessin', 'etroite']) bulle.classList.toggle(c, forme.includes(c)); return [bulle.offsetWidth, bulle.offsetHeight]; };
    /** Meilleure place d'une bulle de bw × bh : { score, dur, gene, cote_, x, y, cx, cy }. */
    const chercher = (bw, bh) => {
      let mieux = null;
      const essayer = (cote_, x, y, r, i, rang) => {
        const B = { l: x, t: y, r: x + bw, b: y + bh }, [cx, cy] = milieu(r);
        const couvre = ancres.reduce((n, A) => n + aire(B, A), 0), dur = somme(B, dures), gene = somme(B, molles);
        const score = couvre * 1e4 + dur * 1e3 + gene + 40 * Math.hypot(x + bw / 2 - cx, y + bh / 2 - cy) + 4000 * i + 800 * rang;
        if (!mieux || score < mieux.score) mieux = { score, dur: dur + couvre, gene, cote_, x, y, cx, cy };
      };
      const clampX = (x) => Math.max(m, Math.min(W - bw - m, x));
      const clampY = (y) => Math.max(mh, Math.min(H - bh - m, y));
      const pas = (a0, a1) => Array.from({ length: 9 }, (_, i) => a0 + ((a1 - a0) * i) / 8);
      const grille = (deb, fin, d) => { const L = []; for (let v = deb; v < fin; v += d) L.push(v); L.push(Math.max(deb, fin)); return L; };
      const X = grille(m, W - bw - m, tel ? 12 : 24), Y = grille(mh, H - bh - m, tel ? 4 : 16);
      ancres.forEach((r, i) => {
        const [cx, cy] = milieu(r);
        for (const [cote_, y, rang] of [['haut', r.t - gap - bh, 0], ['bas', r.b + gap, 1]]) {
          if (y < mh - 0.5 || y + bh > H - m + 0.5) continue;
          for (const x of pas(cx - bw + 28, cx - 28)) essayer(cote_, clampX(x), y, r, i, rang);
        }
        for (const [cote_, x, rang] of [['gauche', r.l - gap - bw, 2], ['droite', r.r + gap, 2]]) {
          if (x < m - 0.5 || x + bw > W - m + 0.5) continue;
          for (const y of pas(cy - bh + 28, cy - 28)) essayer(cote_, x, clampY(y), r, i, rang);
        }
        // le reste de la page : la pointe est sur le côté tourné vers la commande
        for (const y of Y) for (const x of X) essayer(y + bh <= cy ? 'haut' : y >= cy ? 'bas' : x + bw <= cx ? 'gauche' : 'droite', x, y, r, i, 4);
      });
      return mieux;
    };
    const plat = (A) => `${Math.round(A.l)},${Math.round(A.t)},${Math.round(A.r)},${Math.round(A.b)}`;
    const cle = JSON.stringify(g), sig = [W, H, mh, dernierHtml.length, ...ancres.map(plat), '|', ...[...dures, ...molles].map(([A, w]) => `${plat(A)}*${w}`)].join(';');
    let mieux = null;
    if (placee?.cle === cle && placee.W === W && placee.H === H) {
      if (placee.sig === sig) { mieux = placee; former(mieux.forme); } else {
        // même geste (un message paraît, une valeur change) : la bulle reste où elle est, si rien d'important n'est couvert
        const [bw, bh] = former(placee.forme), B = { l: placee.x, t: placee.y, r: placee.x + bw, b: placee.y + bh }, [cx, cy] = milieu(ancres[0]);
        if (!somme(B, dures) && !ancres.some((A) => aire(B, A)) && somme(B, molles) < placee.gene + 9000 && B.t >= mh - 1 && B.r <= W - m + 1 && B.b <= H - m + 1) mieux = { ...placee, sig, cx, cy };
      }
    }
    if (!mieux) {
      for (const forme of tel ? ['', 'sans-dessin', 'sans-dessin etroite'] : ['']) {
        const c = chercher(...former(forme));
        if (!mieux || c.score < mieux.score) mieux = { ...c, forme };
        if (!mieux.dur) break;
      }
      former(mieux.forme);
      mieux = { ...mieux, cle, sig, W, H };
    }
    placee = mieux;
    const bw = bulle.offsetWidth, bh = bulle.offsetHeight;
    const { cote_, x, y, cx, cy } = mieux;
    bulle.style.left = `${Math.round(x)}px`; bulle.style.top = `${Math.round(y)}px`;
    bulle.dataset.cote = cote_;
    // pointe vers la commande
    const pt = bulle.querySelector('.gd-pointe');
    if (pt) {
      if (cote_ === 'haut' || cote_ === 'bas') pt.style.left = `${Math.max(14, Math.min(bw - 14, cx - x))}px`, pt.style.top = '';
      else pt.style.top = `${Math.max(14, Math.min(bh - 14, cy - y))}px`, pt.style.left = '';
    }
  }

  function cacher() {
    anneaux.forEach((a) => { a.hidden = true; });
    point.hidden = true; bulle.hidden = true; remettreNoms();
  }

  // ---------------------------------------------------------------- contenu de la bulle
  function remplir(g, P, D) {
    const tx = texte(g, tactile);
    const sch = schema(g, tactile);
    const html = `<div class="gd-tete"><b>${esc(t(e('Comment faire', 'How to')))}</b><span>${esc(t(e('Étape', 'Step')))} ${P.etape + 1}/${D.etapes.length}</span>
      ${demoActif ? '' : `<button type="button" class="gd-x" title="${esc(t(e('Masquer les bulles d’aide', 'Hide the help bubbles')))}" aria-label="${esc(t(e('Masquer les bulles d’aide', 'Hide the help bubbles')))}">✕</button>`}</div>
      <div class="gd-corps"><div class="gd-schema">${sch}</div><p>${g.avant ? `${esc(t(g.avant))} ` : ''}${tx.html}</p></div>
      <div class="gd-pied">${tx.cle && !tactile ? `<span class="gd-cle">${esc(t(e('Clavier :', 'Keyboard:')))} <kbd>${esc(tx.cle)}</kbd></span>` : '<span></span>'}
      ${demoActif || g.k === 'ui' || g.k === 'insp' || g.k === 'console' || g.k === 'eris' || g.attendre ? '' : `<button type="button" class="gd-demo">▶ ${esc(t(e('Montre-moi', 'Show me')))}</button>`}</div><i class="gd-pointe" aria-hidden="true"></i>`;
    if (html === dernierHtml) return;
    dernierHtml = html;
    bulle.innerHTML = html;
    bulle.querySelector('.gd-x')?.addEventListener('click', () => {
      sauver(false); force = false; depuis = performance.now(); cacher();
      toast(t(e('Bulles d’aide masquées : le « ? » de l’étape en cours les rouvre.', 'Help bubbles hidden: the “?” of the current step brings them back.')));
    });
    bulle.querySelector('.gd-demo')?.addEventListener('click', () => (surMontrer ? surMontrer() : montrer()));
  }

  /** Le « ? » de l'étape en cours (panneau de la mission) rouvre la bulle. */
  function questionEtape(on) {
    const li = document.querySelector('#m-etapes li.cours');
    if (!li) return;
    let b = li.querySelector('.gd-q');
    if (!on) { b?.remove(); return; }
    if (!b) {
      b = document.createElement('button');
      b.type = 'button'; b.className = 'gd-q'; b.textContent = '?';
      b.addEventListener('click', (ev) => { ev.stopPropagation(); sauver(true); force = true; dernierHtml = ''; maj(); });
      li.appendChild(b);
    }
    const tt = t(e('Comment faire ? (bulle d’aide)', 'How to? (help bubble)'));
    if (b.title !== tt) { b.title = tt; b.setAttribute('aria-label', tt); }
  }

  // ---------------------------------------------------------------- démonstration (rien n'est exécuté)
  function montrer() {
    // seulement le geste affiché dans la bulle, sur des commandes visibles (console repliée : rien à montrer)
    if (!geste || !affiche || affiche.k === 'console' || affiche.k === 'eris' || bulle.hidden) return;
    const g = geste, cs = cibler(g);
    const el = cs.els[0];
    const padUtile = { axe: g.side, tp: 'R', mode: 'L', relacher: g.side }[g.k];
    if (!el || !visible(el) || (padUtile && !visible(pad(padUtile)))) return;
    const ctr = (x) => { const r = x.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const rb = bulle.getBoundingClientRect();
    const dep = [rb.left + rb.width / 2, rb.top + rb.height / 2];
    const tr = ([x, y], sc = 1) => ({ transform: `translate(${x - 17}px, ${y - 17}px) scale(${sc})` });
    const jouer = (d, kf, ms, delai = 0) => { d.hidden = false; const a = d.animate(kf, { duration: ms, delay: delai, easing: 'ease-in-out', fill: 'both' }); a.onfinish = () => { d.hidden = true; }; };
    const tape = (c, delai = 0) => jouer(doigts[0], [{ ...tr(dep), opacity: 0 }, { ...tr(c), opacity: 1, offset: 0.45 }, { ...tr(c, 0.7), opacity: 1, offset: 0.6 }, { ...tr(c), opacity: 1, offset: 0.8 }, { ...tr(c), opacity: 0 }], 1500, delai);
    const pousse = (d, side, x, y, lent, tenir, delai = 0) => {
      const { cx, cy, px, py } = centrePad(side, x, y, lent);
      jouer(d, [{ ...tr([cx, cy]), opacity: 0 }, { ...tr([cx, cy], 0.8), opacity: 1, offset: 0.15 }, { ...tr([px, py], 0.8), opacity: 1, offset: 0.4 },
        { ...tr([px, py], 0.8), opacity: 1, offset: tenir ? 0.85 : 0.5 }, { ...tr([cx, cy], 0.8), opacity: 1, offset: 0.95 }, { ...tr([cx, cy]), opacity: 0 }], 2200, delai);
    };
    const sch = bulle.querySelector('.gd-schema');
    if (sch) sch.innerHTML = sch.innerHTML; // le schéma rejoue son animation
    switch (g.k) {
      case 'axe': {
        const te = g.tram && tactile ? bouton('L', g.tramPos) : null;
        if (te && visible(te)) jouer(doigts[1], [{ ...tr(ctr(te), 0.8), opacity: 0 }, { ...tr(ctr(te), 0.7), opacity: 1, offset: 0.1 }, { ...tr(ctr(te), 0.7), opacity: 1, offset: 0.9 }, { ...tr(ctr(te)), opacity: 0 }], 2600);
        pousse(doigts[0], g.side, g.x, g.y, g.lent, !g.bref, te ? 300 : 0);
        break;
      }
      case 'tp': {
        const { px, py } = centrePad('R', g.x, g.y);
        jouer(doigts[1], [{ ...tr([px, py], 0.8), opacity: 0 }, { ...tr([px, py], 0.8), opacity: 1, offset: 0.1 }, { ...tr([px, py], 0.8), opacity: 1, offset: 0.9 }, { ...tr([px, py]), opacity: 0 }], 2600);
        tape(ctr(el), 700);
        break;
      }
      case 'mode': {
        const k = bouton('L', 'C');
        if (!g.tenue) {
          if (tactile) jouer(doigts[1], [{ ...tr(ctr(k), 0.8), opacity: 0 }, { ...tr(ctr(k), 0.7), opacity: 1, offset: 0.1 }, { ...tr(ctr(k), 0.7), opacity: 1, offset: 0.9 }, { ...tr(ctr(k)), opacity: 0 }], 2600);
          else tape(ctr(k));
        }
        pousse(doigts[tactile && !g.tenue ? 0 : 1], 'L', g.dir, 0, false, false, g.tenue || tactile ? 300 : 1300);
        break;
      }
      case 'relacher': {
        const P0 = s[g.side];
        pousse(doigts[0], g.side, P0.x, P0.y, false, false);
        break;
      }
      default: tape(ctr(el));
    }
  }

  // ---------------------------------------------------------------- mise à jour
  function maj() {
    const g = calculer();
    geste = g;
    const P = partie(), D = def();
    const fenetre = !!document.querySelector('.fenetre:not([hidden])') || !q('#chargement')?.hidden;
    questionEtape(!!g && !fenetre);
    affiche = null;
    if (!g || fenetre) { cacher(); cibles = []; cleGeste = ''; return; }
    const cle = JSON.stringify(g);
    const now = performance.now();
    let cs = cibler(g);
    if (cle !== cleGeste) {
      cleGeste = cle; depuis = now;
      // nouveau geste : l'anneau principal reprend ses quatre pulsations (guide.css)
      anneaux[0].style.animation = 'none'; void anneaux[0].offsetWidth; anneaux[0].style.animation = '';
      // nouveau but dans un panneau (bouton de la mission) : le panneau défile une fois pour le montrer, jamais
      // ensuite (l'apprenant reste libre de le faire défiler)
      if (g.k === 'ui' && cs.els[0] && !cs.els[0].closest('#console')) amener(cs.els[0]);
    }
    let gg = g;
    // écran ERIS agrandi : seules les commandes qu'il laisse voir sont cerclées (le nom dans sa liste, par exemple) ;
    // s'il les cache toutes (téléphone couché), la bulle demande de le réduire
    if (cs.els.length && q('#ce-ecran-boite.grand')) {
      const vues = cs.els.filter((el) => !sousEris(el));
      if (vues.length) cs = { els: vues, pad: cs.pad && !sousEris(pad(cs.pad.side)) ? cs.pad : null };
      else { gg = { k: 'eris' }; cs = { els: [q('#ce-taille')], pad: null }; }
    }
    // points à ouvrir, aucun repère à l'écran : chaque nouveau point est amené une fois dans la partie visible de la
    // liste ; liste repliée avec le panneau (téléphone), montrer d'abord comment la déplier
    const ligne = g.k === 'insp' && cs.els[0]?.matches('.insp-l') ? cs.els[0] : null;
    const depliee = !!ligne?.getClientRects().length;
    if (depliee && ligne.dataset.pt !== pointVu) amener(ligne);
    pointVu = depliee ? ligne.dataset.pt : '';
    if (ligne && !depliee) {
      gg = UI('#m-plier', e('Ouvrir la liste des points : flèche à gauche de l’étape.', 'Open the list of points: arrow to the left of the step.'));
      cs = cibler(gg);
    }
    // console repliée (ou commande cachée) : montrer d'abord le bouton « Console »
    const dansConsole = cs.els[0] && cs.els[0].closest('#console');
    if (!cs.els.length || (dansConsole && (document.body.classList.contains('console-pliee') || !visible(cs.els[0])))) {
      const bc = q('#btn-console');
      if (bc && visible(bc)) { gg = { k: 'console', lib: TELEPHONE.matches ? 'Console ▴' : bc.textContent.trim() || 'Console' }; cs = { els: [bc], pad: null }; } else { cacher(); return; }
    }
    cibles = cs.els;
    affiche = gg;
    // geste noté au temps de réaction : rien, ni même le rappel après 12 s, sauf si l'apprenant a demandé la bulle (« ? »)
    if (g.discret && !force && !demoActif) { cacher(); return; }
    const bloque = (now - depuis) / 1000 > BLOCAGE;
    const montrerBulle = actif || force || demoActif;
    if (!montrerBulle && !bloque) { cacher(); return; }
    // anneaux : la commande principale pulse, les autres sont cerclées
    anneaux.forEach((a, i) => {
      const el = cs.els[i];
      if (!el || !visible(el)) { a.hidden = true; return; }
      placerAnneau(a, el, el.matches('.ce-pad, .ce-estop, .insp-m'));
      a.classList.toggle('second', i > 0);
      a.classList.toggle('calme', !!gg.attendre);
    });
    if (cs.pad && visible(pad(cs.pad.side))) placerPoint(cs.pad); else { point.hidden = true; remettreNoms(); }
    if (!montrerBulle) { bulle.hidden = true; return; }
    remplir(gg, P, D);
    if (P) P.aide = true; // bilan et « Derniers essais » : essai fait avec l'aide
    // téléphone, manette tenue : le geste est trouvé, la bulle s'efface pour laisser voir la machine (l'anneau et le point
    // orange restent) ; elle revient quand on lâche la manette. De même devant une question à choix (cause de l'alarme) :
    // elle dit déjà quoi faire, et la bulle n'aurait de place que sur les commandes ou le message
    if (TELEPHONE.matches && !demoActif && (q('#console .ce-pad.on') || (gg.k === 'ui' && q('#mission.action')))) { bulle.hidden = true; return; }
    bulle.hidden = false;
    placerBulle(cs.els, gg);
  }
  window.addEventListener('resize', () => { if (geste) maj(); });

  return {
    maj,
    montrer,
    /** Geste en cours (pour les essais) et éléments ciblés. */
    geste: () => geste,
    cibles: () => cibles,
    actif: () => actif,
    regler: (on) => { sauver(on); dernierHtml = ''; maj(); },
    // Pour la démonstration (demonstration.js) :
    /** Elle prend (on) ou rend les commandes : pendant qu'elle joue, la bulle de chaque geste reste affichée. */
    demo: (on) => { demoActif = !!on; dernierHtml = ''; },
    /** Mots à lire dans la bulle du geste g (démonstration). L'avertissement du scénario n'y compte pas : il reste
     *  affiché pendant toute la première étape. */
    mots: (g) => { const x = texte(g, tactile); return compterMots(`${g.avant && g.avant !== def()?.avis ? t(g.avant) : ''} ${x.lire ?? x.html}`); },
    /** Recalcule le geste en cours sans rien redessiner (entre deux images). */
    evaluer: () => { aJouer = true; geste = calculer(); aJouer = false; return geste; },
    /** Geste que la bulle montre à l'apprenant (pour les bancs, sans page). */
    aMontrer: () => calculer(),
    /** Centre de la manette et point orange où appuyer pour le sens (x, y) : { cx, cy, px, py, rp }. */
    pointManette: centrePad,
  };
}
