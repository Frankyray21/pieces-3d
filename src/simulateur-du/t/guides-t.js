// Bulle d'aide de la DU311-T : pour chaque étape des scénarios (scenarios-t.js), la suite des commandes à faire sur
// la console ERIS, dans le même format que la table de la DU311 (guide.js, GUIDES). Les prérequis (console allumée,
// mode, couche de la manette gauche, Tram Enable) sont résolus par guide.js d'après l'état de la console.
//
// Sur la DU311-T, les deux manettes mènent les mêmes corps (une paire de stabilisateurs, les deux élindes d'un même
// niveau) : un seul but par mouvement, la bulle montre la première manette qui porte la fonction.
import { BUTS } from '../guide.js';
import { GARDE_STAB } from '../../sim/du311-t.js';

const { B, A, M, C, R, P, ES, J } = BUTS;
const e = (fr, en) => ({ fr, en });
const DEG = Math.PI / 180;
const AU_SOL = -GARDE_STAB + 0.005;
const VISE_DUMP = 1 * DEG, VISE_SWING = 0.7 * DEG; // un peu dans les tolérances des étapes (1,5° et 1°)
/** Sortie de l'avance (m) qui laisse passer le haut du mât sous le toit pendant qu'on le dresse (étape 4). */
const AVANCE_MIN = 0.345;

const JT = {
  avance35: e('jusqu’à 35 cm à « Avance » dans le bandeau d’état', 'until “Feed” reads 35 cm in the status bar'),
  piedLibre: e('un peu, pour dégager du sol le pied du mât', 'a little, to lift the mast foot off the ground'),
  toitLibre: e('pour abaisser le haut du mât, qui touche le toit', 'to lower the top of the mast, which is touching the back (roof)'),
  marquage10: e('jusqu’à moins de 10 cm du marquage (« Axe ↔ marquage » dans le bandeau)', 'to within 10 cm of the marking (“Axis ↔ marking” in the status bar)'),
  milieu: e('jusqu’au milieu (glissière à 0 cm dans le bandeau)', 'to the middle (slide at 0 cm in the status bar)'),
  couche: e('jusqu’à Dump 0° à l’écran : mât couché sur ses appuis', 'until Dump reads 0° on the screen: mast laid on its rests'),
  fond: e('jusqu’en butée (avance à 0 cm)', 'to the stop (feed at 0 cm)'),
  releve: e('jusqu’en butée haute', 'up to the stop'),
  rentre: e('jusqu’en butée (élinde rentrée)', 'to the stop (stinger retracted)'),
};

/** Translation vers le marquage : manette droite tirée, avec la direction qui ramène l'axe sur le marquage ; s'il est
 *  dépassé, manette poussée pour reculer jusqu'à lui (10 cm d'hystérésis : la bulle n'alterne pas). La direction
 *  conseillée vaut dans les deux sens : c'est le pivotement qui ramène l'axe de forage, à 3,4 m devant les chenilles. */
let recul = false;
const conduire = (c) => {
  const { av } = c.ecartMachine();
  recul = av < (recul ? -0.05 : -0.15);
  const sens = recul ? 'tram-reverse' : 'tram-forward', k = c.conseil();
  return k > 0 ? [sens, 'steering-right'] : k < 0 ? [sens, 'steering-left'] : [sens];
};
const droit = (c) => Math.abs(c.v('tilt')) < VISE_DUMP;
/** Dresser le mât, ou le ramener d'aplomb s'il a dépassé la verticale (Dump Up tenu trop longtemps). Des buts dans
 *  l'ordre où la machine les impose, chacun avec sa consigne :
 *   - pied du mât au sol avant la verticale : rentrer un peu l'avance le dégage ;
 *   - avance sortie de moins de 35 cm : la sortir d'abord, sinon le haut du mât ne passe pas sous le toit (reprendre
 *     Dump Up dès le contact levé le ferait toucher de nouveau) ; toit touché malgré tout : la sortir encore ;
 *   - Dump Up (ou Dump Down au-delà de la verticale) jusqu'à 90° à l'écran. */
const dresser = (o = {}) => [
  A('feed-retract', { bref: true, fait: (c) => droit(c) || !c.etat.contact.get('tilt'), jusqua: JT.piedLibre }),
  A('feed-extend', { fait: (c) => droit(c) || c.v('tilt') < 0 || c.v('ext') <= -AVANCE_MIN, jusqua: JT.avance35 }),
  A('feed-extend', { fait: (c) => droit(c) || c.v('tilt') < 0 || !c.etat.contact.has('toit'), jusqua: JT.toitLibre }),
  A((c) => (c.v('tilt') < 0 ? 'dump-down' : 'dump-up'), { ...o, fait: droit, jusqua: J.dump }),
];
const balancer = (c) => (c.v('roll') > 0 ? 'swing-clockwise' : 'swing-counterclockwise');

export const GUIDES_T = {
  't-demarrer': [
    [P()], [B('control', true)], [B('hydraulic-pump', true)], [B('compressor', true)], [B('drill-light', true)],
  ],
  't-deplacer': [
    [B('horn', undefined, { fait: (c) => c.klaxon })],
    [M('tram')],
    [B('tram-enable', true)],
    // l'étape est faite dès 30 cm ; la bulle (et la démonstration) mène l'axe à la hauteur du marquage (5 cm) : la
    // glissière ne rattrapera ensuite que l'écart de côté
    [B('tram-enable', true), A(conduire, { fait: (c) => c.surCible(0.3) && Math.abs(c.ecartMachine().av) < 0.05, jusqua: J.marquage }), R('R')],
    [R('R'), B('tram-enable', false)],
  ],
  't-mise-en-place': [
    [M('setup')],
    [A('front-outrigger-down', { fait: (c) => c.v('outF') <= AU_SOL, jusqua: J.sol })],
    [A('rear-outrigger-down', { fait: (c) => c.v('outR') <= AU_SOL, jusqua: J.sol })],
    [A('feed-extend', { fait: (c) => c.v('ext') <= -0.35, jusqua: JT.avance35 })],
    // le mât arrêté dans la fenêtre de 1,5° (scenarios-t.js), puis la manette relâchée
    [...dresser(), R('L'), R('R')],
    // l'étape demande aussi le mât d'aplomb : s'il a dépassé la verticale à l'étape d'avant, on l'y ramène d'abord
    [...dresser({ lent: true }),
      A(balancer, { lent: true, fait: (c) => Math.abs(c.v('roll')) < VISE_SWING, jusqua: J.swing }),
      A((c) => (c.ecartMachine().cote > 0 ? 'mast-slide-left' : 'mast-slide-right'), { lent: true, fait: (c) => c.surCible(0.08), jusqua: JT.marquage10 }), R('R')],
    [A('feed-extend', { jusqua: J.sol })],
    [A('lower-stinger-out', { fait: (c) => c.contact('stingDn'), jusqua: J.sol })],
    [A('upper-stinger-out', { fait: (c) => c.contact('stingUp'), jusqua: J.toit })],
  ],
  't-replier': [
    [M('setup')],
    [A('upper-stinger-in', { fait: (c) => c.v('stingUp') < 0.01, jusqua: JT.rentre })],
    [A('lower-stinger-in', { fait: (c) => c.v('stingDn') < 0.01, jusqua: JT.rentre })],
    [A(balancer, { lent: true, fait: (c) => Math.abs(c.v('roll')) < VISE_SWING, jusqua: J.swing }),
      A((c) => (c.v('shift') > 0 ? 'mast-slide-right' : 'mast-slide-left'), { lent: true, fait: (c) => Math.abs(c.v('shift')) < 0.007, jusqua: JT.milieu }), R('R')],
    [A('dump-down', { jusqua: JT.couche })],
    [A('feed-retract', { jusqua: JT.fond })],
    [A('rear-outrigger-up', { jusqua: JT.releve })],
    [A('front-outrigger-up', { jusqua: JT.releve })],
  ],
  't-urgence': [
    [B('horn', undefined, { fait: (c) => c.klaxon }), M('tram'), B('tram-enable', true), A(conduire, { fait: (c) => c.intrusion.declenchee })],
    // C'est la réaction qui est évaluée (faute critique au-delà de 4 s) : ni anneau ni bulle d'eux-mêmes, seulement
    // sur demande (« ? »), comme pour la DU311.
    [ES(true, { note: e('Dès qu’une personne entre dans la zone de danger.', 'As soon as a person enters the danger zone.'), discret: true })],
    [ES(false, { attendre: (c) => !c.intrusion.degagee })],
    [C('error'), B('reset', undefined, { fait: (c) => !c.s.alarmes.length })],
    [B('hydraulic-pump', true)],
  ],
};
