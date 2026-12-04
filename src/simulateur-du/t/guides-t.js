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

const JT = {
  avance35: e('jusqu’à 35 cm à « Avance » dans le bandeau d’état', 'until “Feed” reads 35 cm in the status bar'),
  marquage10: e('jusqu’à moins de 10 cm du marquage (« Axe ↔ marquage » dans le bandeau)', 'to within 10 cm of the marking (“Axis ↔ marking” in the status bar)'),
  milieu: e('jusqu’au milieu (glissière à 0 cm dans le bandeau)', 'to the middle (slide at 0 cm in the status bar)'),
  couche: e('jusqu’à Dump 0° à l’écran : mât couché sur ses appuis', 'until Dump reads 0° on the screen: mast laid on its rests'),
  fond: e('jusqu’en butée (avance à 0 cm)', 'to the stop (feed at 0 cm)'),
  releve: e('jusqu’en butée haute', 'up to the stop'),
  rentre: e('jusqu’en butée (élinde rentrée)', 'to the stop (stinger retracted)'),
};

/** Translation vers le marquage : manette droite tirée, avec la direction qui ramène l'axe sur le marquage. */
const conduire = (c) => {
  const k = c.conseil();
  return k > 0 ? ['tram-forward', 'steering-right'] : k < 0 ? ['tram-forward', 'steering-left'] : ['tram-forward'];
};
/** Dump Up tant que le mât monte ; si son pied touche le sol, rentrer un peu l'avance ; s'il touche le toit, la sortir. */
const dresser = (c) => (c.etat.contact.get('tilt') ? 'feed-retract' : c.etat.contact.has('toit') ? 'feed-extend' : 'dump-up');
const balancer = (c) => (c.v('roll') > 0 ? 'swing-clockwise' : 'swing-counterclockwise');

export const GUIDES_T = {
  't-demarrer': [
    [P()], [B('control', true)], [B('hydraulic-pump', true)], [B('compressor', true)], [B('drill-light', true)],
  ],
  't-deplacer': [
    [B('horn', undefined, { fait: (c) => c.klaxon })],
    [M('tram')],
    [B('tram-enable', true)],
    [B('tram-enable', true), A(conduire, { fait: (c) => c.surCible(0.3), jusqua: J.marquage }), R('R')],
    [R('R'), B('tram-enable', false)],
  ],
  't-mise-en-place': [
    [M('setup')],
    [A('front-outrigger-down', { fait: (c) => c.v('outF') <= AU_SOL, jusqua: J.sol })],
    [A('rear-outrigger-down', { fait: (c) => c.v('outR') <= AU_SOL, jusqua: J.sol })],
    [A('feed-extend', { fait: (c) => c.v('ext') <= -0.35, jusqua: JT.avance35 })],
    // le mât arrêté dans la fenêtre de 1,5° (scenarios-t.js), puis la manette relâchée
    [A(dresser, { fait: (c) => Math.abs(c.v('tilt')) < VISE_DUMP, jusqua: J.dump }), R('L'), R('R')],
    [A(balancer, { lent: true, fait: (c) => Math.abs(c.v('roll')) < VISE_SWING, jusqua: J.swing }),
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
