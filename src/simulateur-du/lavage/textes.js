// textes.js — textes du lavage à la buse, en français et en anglais (la langue est celle du simulateur, i18n.js).
import { en } from '../i18n.js';

const T = {
  titre: ['Buse de lavage', 'Wash nozzle'],
  arroser: ['Arroser', 'Spray'],
  touche: ['touche G', 'G key'],
  poser: ['Poser', 'Put down'],
  ranger: ['Ranger', 'Stow'],
  prendre: ['Prendre la buse de lavage (touche G)', 'Take the wash nozzle (G key)'],
  marcher: ['Pour prendre la buse de lavage, passez d’abord en mode « Se déplacer » (touche M).', 'To take the wash nozzle, first switch to “Walk” mode (M key).'],
  approche: ['Approchez-vous de la buse de lavage pour la prendre.', 'Move closer to the wash nozzle to take it.'],
  ou: ['La buse de lavage est accrochée à l’arrière droit de la foreuse, au bout de son boyau.', 'The wash nozzle hangs at the right rear of the drill rig, at the end of its hose.'],
  pourquoi: ['Entre chaque tige, le foreur arrose la foreuse et le collet. Jamais le jet sur un endroit marqué de l’autocollant « Ne pas nettoyer au jet sous pression » (p. 27).', 'Between rods, the driller hoses down the rig and the collar. Never aim the jet at a spot marked with the “Do not clean with a pressurized jet” sticker (p. 27).'],
  tendu: ['Le boyau de lavage est tendu : il ne va pas plus loin.', 'The wash hose is taut: it goes no further.'],
  loin: ['Pour ranger le boyau, rapportez la buse près de son crochet, à l’arrière droit de la foreuse.', 'To stow the hose, bring the nozzle back near its hook, at the right rear of the rig.'],
  range: ['Boyau de lavage lové sur son crochet.', 'Wash hose coiled back on its hook.'],
  pose: ['Buse posée : le boyau reste où il est.', 'Nozzle put down: the hose stays where it is.'],
  jetConcentre: ['Jet concentré', 'Straight jet'],
  jetDiffus: ['Jet diffus', 'Wide spray'],
  toucheB: ['touche B : tourner la buse', 'B key: twist the nozzle'],
  aide: ['Lavage à la buse', 'Wash nozzle'],
  aideTexte: ['Arrêter d’abord la rotation et la percussion : personne près de la foreuse en marche (manuel, p. 39 et 167). Ne pas diriger le jet sur les endroits de la foreuse marqués de l’autocollant « Ne pas nettoyer au jet sous pression » (p. 27). Bouton « 💧 Arroser » de la barre (ou touche G) : le foreur va à pied chercher la buse de lavage et la prend. En marche (« Se déplacer »), on peut aussi aller la prendre soi-même : la buse de lavage est accrochée à l’arrière droit de la foreuse, au bout de son boyau : le prendre par sa pastille bleue (ou touche G) quand on est assez près. Viser avec le rond au centre de la vue ; arroser avec le bouton « Arroser » ou la touche G (à la souris ou d’un appui bref, l’eau reste ouverte ; au doigt, on tient le bouton). Bouton « Jet » ou touche B : on tourne le manchon de la buse, le jet passe de concentré (il porte loin et pousse fort) à diffus (large, de près), et inversement. Le jet chasse les cuttings du collet, il ne les efface pas. « Poser » laisse la buse et son boyau sur place ; « Ranger », près du crochet, relove le boyau. Débit estimé : 1 L/s (le manuel ne le donne pas).',
    'Stop the rotation and the percussion first: nobody near the running rig (manual, p. 39 and 167). Do not aim the jet at the spots on the rig marked with the “Do not clean with a pressurized jet” sticker (p. 27). “💧 Hose down” button in the bar (or G key): the driller walks to the wash nozzle and takes it. While walking (“Walk”), you can also take it yourself: the wash nozzle hangs at the right rear of the rig, at the end of its hose: take it with its blue badge (or the G key) once close enough. Aim with the ring at the centre of the view; spray with the “Spray” button or the G key (with the mouse or a short press the water stays on; with a finger, hold the button). “Jet” button or B key: twist the nozzle sleeve, the jet goes from straight (long reach, strong push) to a wide spray (close range), and back. The jet pushes the cuttings away from the collar, it does not erase them. “Put down” leaves the nozzle and its hose where they are; “Stow”, near the hook, coils the hose back. Estimated flow: 1 L/s (not given in the manual).'],
};

/** Texte de la clé k dans la langue du simulateur. */
export const tx = (k) => T[k][en() ? 1 : 0];
