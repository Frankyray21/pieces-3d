// Bulle d'aide de la DU311-T : pour chaque étape des scénarios (scenarios-t.js), la suite des commandes à faire sur
// la console ERIS, dans le même format que la table de la DU311 (guide.js, GUIDES). Les prérequis (console allumée,
// mode, couche de la manette gauche, Tram Enable) sont résolus par guide.js d'après l'état de la console.
//
// Sur la DU311-T, les deux manettes mènent les mêmes corps (une paire de stabilisateurs, les deux élindes d'un même
// niveau) : un seul but par mouvement, la bulle montre la première manette qui porte la fonction.
import { BUTS, GUIDES } from '../guide.js';
import { GARDE_STAB } from '../../sim/du311-t.js';
import { AVANCE } from './scenarios-t.js';
import { REPLI } from './pilote-t.js';

const { B, A, M, R, ES, J, ZONE, KLAXON_REPRISE } = BUTS;
const e = (fr, en) => ({ fr, en });
const DEG = Math.PI / 180;
const AU_SOL = -GARDE_STAB + 0.005;
const VISE_DUMP = 1 * DEG, VISE_SWING = 0.7 * DEG; // un peu dans les tolérances des étapes (1,5° et 1°)
/** Sortie de l'avance (m) gardée tant que le mât se dresse ou se couche (étape 4 : AVANCE, à 5 mm près). */
const AVANCE_MIN = AVANCE - 0.005;
/** Pied du mât au sol avant la verticale : la consigne ramène l'avance à 12 cm (pied libre jusqu'à la verticale). */
const AVANCE_MAX = AVANCE + 0.02;

const JT = {
  avance: e('jusqu’à 10 cm à « Avance » dans le bandeau d’état', 'until “Feed” reads 10 cm in the status bar'),
  piedLibre: e('jusqu’à 11 cm à « Avance » dans le bandeau d’état : l’avance est trop sortie, le pied du mât touche le sol avant la verticale', 'until “Feed” reads 11 cm in the status bar: the feed is out too far, the mast foot reaches the ground before the mast is upright'),
  avanceSortie: e('jusqu’à 10 cm à « Avance » dans le bandeau d’état : avance rentrée, le haut du mât toucherait le toit en se couchant', 'until “Feed” reads 10 cm in the status bar: with the feed retracted, the top of the mast would hit the back (roof) as it lies down'),
  toitLibre: e('pour abaisser le haut du mât, qui touche le toit', 'to lower the top of the mast, which is touching the back (roof)'),
  marquage10: e('jusqu’à moins de 10 cm du marquage (limite du simulateur ; « Axe ↔ marquage » dans le bandeau)', 'to within 10 cm of the marking (simulator limit; “Axis ↔ marking” in the status bar)'),
  milieu: e('jusqu’au milieu (glissière à 0 cm dans le bandeau)', 'to the middle (slide at 0 cm in the status bar)'),
  couche: e('jusqu’à Dump 0° à l’écran : mât couché sur ses appuis', 'until Dump reads 0° on the screen: mast laid on its rests'),
  fond: e('jusqu’en butée (avance à 0 cm)', 'to the stop (feed at 0 cm)'),
  releve: e('jusqu’en butée haute', 'up to the stop'),
  rentre: e('jusqu’en butée (élinde rentrée)', 'to the stop (stinger retracted)'),
};

/** Translation vers le marquage : manette droite tirée, avec la direction qui ramène l'axe sur le marquage. La
 *  direction conseillée vaut dans les deux sens : c'est le pivotement qui ramène l'axe de forage, à 3,4 m devant les
 *  chenilles. Deux cas font reculer (manette poussée) :
 *   - marquage dépassé de plus de 15 cm : retour jusqu'à lui (10 cm d'hystérésis : la bulle n'alterne pas) ;
 *   - arrivée de travers, l'axe à plus de 27 cm à côté du marquage et trop près de lui pour rattraper l'écart (le cap
 *     conseillé est limité à 12°, conseil() ; la glissière ne rattrape ensuite que 25 cm) : reculer tout droit, la
 *     foreuse remise dans l'axe de la galerie, de quoi reprendre l'approche (1 m, plus 4,7 m par mètre d'écart), puis
 *     revenir. La distance à reprendre est fixée au moment où le recul commence : la consigne ne change pas en route. */
const PLACE = (cote) => (Math.abs(cote) > 0.27 ? Math.min(8, 1 + 4.7 * Math.abs(cote)) : 0);
let recul = null;   // recul en cours : { jusqua } (m de marquage devant l'axe où il s'arrête)
const conduire = (c) => {
  const { av, cote } = c.ecartMachine();
  const place = PLACE(cote);
  if (recul && av >= recul.jusqua) recul = null;
  if (!recul && (av < -0.15 || (place && av < 0.6 * place))) recul = { jusqua: place || -0.05 };
  // en reculant pour reprendre l'approche, la foreuse revient dans l'axe de la galerie (cap nul, à 1° près) ; sinon,
  // la direction conseillée, en avançant comme en revenant sur un marquage dépassé
  const cap = c.etat.pose.heading;
  const k = recul && recul.jusqua > 0 ? (cap < -1 * DEG ? 1 : cap > 1 * DEG ? -1 : 0) : c.conseil();
  const sens = recul ? 'tram-reverse' : 'tram-forward';
  return k > 0 ? [sens, 'steering-right'] : k < 0 ? [sens, 'steering-left'] : [sens];
};
const droit = (c) => Math.abs(c.v('tilt')) < VISE_DUMP;
/** Pied du mât au sol avant la verticale (avance trop sortie) : dès le contact, la consigne est de rentrer l'avance
 *  à 12 cm, d'une traite ; ne dégager que le contact le ferait retoucher le sol un demi-degré plus loin. */
let piedAuSol = false;
const piedDegage = (c) => {
  if (droit(c) || c.v('tilt') < 0 || c.v('ext') >= -AVANCE_MAX) piedAuSol = false;
  else if (c.etat.contact.get('tilt')) piedAuSol = true;
  return !piedAuSol;
};
/** Dresser le mât, ou le ramener d'aplomb s'il a dépassé la verticale (Dump Up tenu trop longtemps). Trois buts de
 *  garde, revérifiés à chaque calcul même une fois la bulle passée à Dump Up (guide.js, calculer), chacun avec sa
 *  consigne, dans l'ordre où la machine les impose :
 *   - pied du mât au sol avant la verticale : rentrer l'avance jusqu'à 12 cm ;
 *   - avance sortie de moins de 10 cm : la sortir d'abord, sinon le haut du mât ne passe pas sous le toit ;
 *   - toit touché malgré tout : la sortir encore ;
 *  puis Dump Up (ou Dump Down au-delà de la verticale) jusqu'à 90° à l'écran ; o.garde : revérifié lui aussi, une fois
 *  le mât dressé (Dump touché par erreur en le centrant ou en posant son pied). */
const dresser = (o = {}) => [
  A('feed-retract', { garde: true, fait: piedDegage, jusqua: JT.piedLibre }),
  A('feed-extend', { garde: true, fait: (c) => droit(c) || c.v('tilt') < 0 || c.v('ext') <= -AVANCE_MIN, jusqua: JT.avance }),
  A('feed-extend', { garde: true, fait: (c) => droit(c) || c.v('tilt') < 0 || !c.etat.contact.has('toit'), jusqua: JT.toitLibre }),
  A((c) => (c.v('tilt') < 0 ? 'dump-down' : 'dump-up'), { ...o, fait: droit, jusqua: J.dump }),
];
/** Glissière : axe de forage vers le marquage, de côté. */
const CENTRER = (o) => A((c) => (c.ecartMachine().cote > 0 ? 'mast-slide-left' : 'mast-slide-right'), { lent: true, jusqua: JT.marquage10, ...o });
const balancer = (c) => (c.v('roll') > 0 ? 'swing-clockwise' : 'swing-counterclockwise');
const recentrer = (c) => (c.v('shift') > 0 ? 'mast-slide-right' : 'mast-slide-left');

// Fausses manœuvres : la machine refuse le geste de l'étape tant que ceci n'est pas remis en ordre (pilote-t.js,
// bloque) ou il serait fait dans une pose dangereuse. Buts de garde : sans eux, la bulle et la démonstration
// demanderaient sans fin un geste que la machine refuse.
const estCouche = (c) => c.v('tilt') > 89.5 * DEG;
/** Élinde sortie trop tôt : en appui, elle bloque le mât ; sortie, elle empêche de le coucher et de rouler. */
const ELINDES = [
  A('upper-stinger-in', { garde: true, fait: (c) => c.v('stingUp') < 0.01, jusqua: JT.rentre }),
  A('lower-stinger-in', { garde: true, fait: (c) => c.v('stingDn') < 0.01, jusqua: JT.rentre }),
];
/** Stabilisateurs relevés trop tôt : les reposer. sauf(c) : pose où ils peuvent rester relevés. */
const stabilisateurs = (sauf = () => false) => [
  A('front-outrigger-down', { garde: true, fait: (c) => sauf(c) || c.v('outF') <= AU_SOL, jusqua: J.sol }),
  A('rear-outrigger-down', { garde: true, fait: (c) => sauf(c) || c.v('outR') <= AU_SOL, jusqua: J.sol }),
];
/** Mât balancé : son pied, de travers, touche le sol et bloque la suite. Couché à plus de 45°, il ne se balance pas. */
const APLOMB = A(balancer, { garde: true, lent: true, fait: (c) => c.v('tilt') > REPLI || Math.abs(c.v('roll')) < VISE_SWING, jusqua: J.swing });
/** Mât en train de se dresser, ou dressé : élindes rentrées, stabilisateurs au sol, balancement à zéro. */
const MISE_EN_PLACE = [...ELINDES, ...stabilisateurs(), APLOMB];
/** Coucher le mât : au-dessus de 45°, il est déjà sur le porteur (ni balancement ni glissière) ; en dessous, centré,
 *  élindes rentrées et avance gardée sortie, sinon son sommet touche le toit en passant. */
const COUCHER = [
  ...ELINDES, APLOMB,
  A(recentrer, { garde: true, lent: true, fait: (c) => c.v('tilt') > REPLI || Math.abs(c.v('shift')) < 0.007, jusqua: JT.milieu }),
  A('feed-extend', { garde: true, fait: (c) => c.v('tilt') > REPLI || c.v('ext') <= -AVANCE_MIN, jusqua: JT.avanceSortie }),
  A('dump-down', { garde: true, fait: estCouche, jusqua: JT.couche }),
];
/** Pose de transport : mât couché, avance rentrée, stabilisateurs relevés. */
const TRANSPORT = [
  ...COUCHER,
  A('feed-retract', { garde: true, fait: (c) => c.v('ext') > -0.01, jusqua: JT.fond }),
  A('rear-outrigger-up', { garde: true, fait: (c) => c.v('outR') >= -0.005, jusqua: JT.releve }),
  A('front-outrigger-up', { garde: true, fait: (c) => c.v('outF') >= -0.005, jusqua: JT.releve }),
];

/** Avertisseur après la vérification de la zone (p. 161, étapes 4 puis 7). */
const AVERTIR = B('horn', undefined, { fait: (c) => c.klaxon && (c.quand.get('klaxon') ?? 0) > (c.zoneLibre || 0) });
/** Arrêt d'urgence : but de garde levé dès que l'aide se met en marche. Rien dans la bulle ne doit alors changer : c'est la
 *  réaction de l'apprenant qui est évaluée. */
const avantLui = (G) => ({ ...G, fait: (c) => c.intrusion.declenchee || G.fait(c) });

export const GUIDES_T = {
  't-demarrer': GUIDES.demarrer,   // mêmes étapes que la DU311 (scenarios-t.js)
  't-deplacer': [
    [ZONE()],
    [AVERTIR],
    [M('tram')],
    [B('tram-enable', true)],
    // l'étape est faite dès 30 cm ; la bulle (et la démonstration) mène l'axe à la hauteur du marquage (5 cm) : la
    // glissière ne rattrapera ensuite que l'écart de côté
    [...TRANSPORT, KLAXON_REPRISE, B('tram-enable', true), A(conduire, { fait: (c) => c.surCible(0.3) && Math.abs(c.ecartMachine().av) < 0.05, jusqua: J.marquage }), R('R')],
    // axe reparti à plus de 30 cm du marquage avant de relâcher : y revenir d'abord
    [...TRANSPORT, KLAXON_REPRISE, A(conduire, { garde: true, fait: (c) => c.surCible(0.3), jusqua: J.marquage }), R('R'), B('tram-enable', false)],
  ],
  't-mise-en-place': [
    [M('setup')],
    [A('front-outrigger-down', { fait: (c) => c.v('outF') <= AU_SOL, jusqua: J.sol })],
    [A('rear-outrigger-down', { fait: (c) => c.v('outR') <= AU_SOL, jusqua: J.sol })],
    [...MISE_EN_PLACE, A('feed-extend', { fait: (c) => c.v('ext') <= -AVANCE, jusqua: JT.avance })],
    // le mât arrêté dans la fenêtre de 1,5° (scenarios-t.js), puis la manette relâchée
    [...MISE_EN_PLACE, ...dresser(), R('L'), R('R')],
    // l'étape demande aussi le mât d'aplomb : s'il a dépassé la verticale à l'étape d'avant, on l'y ramène d'abord
    [...MISE_EN_PLACE, ...dresser({ lent: true, garde: true }), CENTRER({ fait: (c) => c.surCible(0.08) }), R('R')],
    [...MISE_EN_PLACE, ...dresser({ lent: true, garde: true }), CENTRER({ garde: true, fait: (c) => c.surCible(0.1) }), A('feed-extend', { jusqua: J.sol })],
    [A('lower-stinger-out', { fait: (c) => c.contact('stingDn'), jusqua: J.sol })],
    [A('upper-stinger-out', { fait: (c) => c.contact('stingUp'), jusqua: J.toit })],
  ],
  't-replier': [
    [M('setup')],
    [A('upper-stinger-in', { fait: (c) => c.v('stingUp') < 0.01, jusqua: JT.rentre })],
    [A('lower-stinger-in', { fait: (c) => c.v('stingDn') < 0.01, jusqua: JT.rentre })],
    [...MISE_EN_PLACE,
      A(recentrer, { lent: true, fait: (c) => Math.abs(c.v('shift')) < 0.007, jusqua: JT.milieu }), R('R')],
    [...stabilisateurs((c) => c.v('tilt') > 70 * DEG), ...COUCHER],
    [...COUCHER, A('feed-retract', { jusqua: JT.fond })],
    [...COUCHER, A('rear-outrigger-up', { jusqua: JT.releve })],
    [...TRANSPORT],
  ],
  't-urgence': [
    [ZONE()],
    [AVERTIR],
    [...TRANSPORT, KLAXON_REPRISE, B('tram-enable', true), A(conduire, { fait: (c) => c.parcouru >= 1 })],
    // C'est la réaction qui est évaluée (faute critique au-delà de 4 s) : ni anneau ni bulle d'eux-mêmes, seulement sur
    // demande (« ? »), comme pour la DU311. La consigne reste la même du début à la fin de l'étape : si elle passait de la
    // manette au bouton rouge, c'est elle qui annoncerait la personne. Machine arrêtée ou dérangée avant que l'aide ne
    // vienne : la remettre en route d'abord. Conduire n'est montré que par la démonstration.
    [B('hydraulic-pump', true, { garde: true, fait: (c) => c.intrusion.declenchee || c.s.pompe }), ...[...TRANSPORT, KLAXON_REPRISE].map(avantLui),
      A(conduire, { demo: true, fait: (c) => c.intrusion.presente }),
      ES(true, { discret: true, note: e('Continuer d’avancer vers le trou, sans quitter la zone des yeux. Dès qu’une personne entre dans la zone de danger :', 'Keep tramming towards the hole without taking your eyes off the area. As soon as a person enters the danger zone:') })],
    // la suite est celle de la DU311 : zone dégagée, alarme réinitialisée, machine redémarrée, quasi-accident signalé
    ...GUIDES.urgence.slice(1),
  ],
};
