// textes.js — textes du lavage au pistolet, en français et en anglais (la langue est celle du simulateur, i18n.js).
import { en } from '../i18n.js';

const T = {
  titre: ['Pistolet de lavage', 'Wash gun'],
  arroser: ['Arroser', 'Spray'],
  touche: ['touche G', 'G key'],
  poser: ['Poser', 'Put down'],
  ranger: ['Ranger', 'Stow'],
  prendre: ['Prendre le pistolet de lavage (touche G)', 'Take the wash gun (G key)'],
  marcher: ['Pour prendre le pistolet de lavage, passez d’abord en mode « Se déplacer » (touche M).', 'To take the wash gun, first switch to “Walk” mode (M key).'],
  approche: ['Approchez-vous du pistolet de lavage pour le prendre.', 'Move closer to the wash gun to take it.'],
  ou: ['Le pistolet de lavage est accroché à l’arrière droit de la foreuse, au bout de son boyau.', 'The wash gun hangs at the right rear of the drill rig, at the end of its hose.'],
  pourquoi: ['Entre chaque tige, le foreur arrose : il nettoie la foreuse et chasse les cuttings du collet.', 'Between rods, the driller hoses down: cleaning the rig and flushing the cuttings away from the collar.'],
  tendu: ['Le boyau de lavage est tendu : il ne va pas plus loin.', 'The wash hose is taut: it goes no further.'],
  loin: ['Pour ranger le boyau, rapportez le pistolet près de son crochet, à l’arrière droit de la foreuse.', 'To stow the hose, bring the gun back near its hook, at the right rear of the rig.'],
  range: ['Boyau de lavage lové sur son crochet.', 'Wash hose coiled back on its hook.'],
  pose: ['Pistolet posé : le boyau reste où il est.', 'Gun put down: the hose stays where it is.'],
};

/** Texte de la clé k dans la langue du simulateur. */
export const tx = (k) => T[k][en() ? 1 : 0];
