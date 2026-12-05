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
  aide: ['Lavage au pistolet', 'Wash gun'],
  aideTexte: ['Bouton « 💧 Arroser » de la barre (ou touche G) : le foreur va à pied chercher le pistolet de lavage et le prend. En marche (« Se déplacer »), on peut aussi aller le prendre soi-même : le pistolet de lavage est accroché à l’arrière droit de la foreuse, au bout de son boyau : le prendre par sa pastille bleue (ou touche G) quand on est assez près. Viser avec le rond au centre de la vue ; arroser avec le bouton « Arroser » ou la touche G (à la souris ou d’un appui bref, l’eau reste ouverte ; au doigt, on tient le bouton). Le jet chasse les cuttings du collet, il ne les efface pas. « Poser » laisse le pistolet et son boyau sur place ; « Ranger », près du crochet, relove le boyau. Débit estimé : 1 L/s (le manuel ne le donne pas).',
    '“💧 Hose down” button in the bar (or G key): the driller walks to the wash gun and takes it. While walking (“Walk”), you can also take it yourself: the wash gun hangs at the right rear of the rig, at the end of its hose: take it with its blue badge (or the G key) once close enough. Aim with the ring at the centre of the view; spray with the “Spray” button or the G key (with the mouse or a short press the water stays on; with a finger, hold the button). The jet pushes the cuttings away from the collar, it does not erase them. “Put down” leaves the gun and its hose where they are; “Stow”, near the hook, coils the hose back. Estimated flow: 1 L/s (not given in the manual).'],
};

/** Texte de la clé k dans la langue du simulateur. */
export const tx = (k) => T[k][en() ? 1 : 0];
