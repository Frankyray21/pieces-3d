// Lignes de l'aide « ? » communes à la DU311 et à la DU311-T (main.js, t/main-t.js) : [titre, texte] dans la langue de la
// page. Les durées viennent du code qui les applique ; check-simulateur-du.mjs relit ces lignes en français et en anglais.
import { TENIR, RETARD } from './feu.js';
import { en } from './i18n.js';

/** Actionneur du système extincteur sur la console (feu-actionneur.js) : sous le nom que porte son bouton. */
const extincteur = () => (en()
  ? ['Fire system', `“Fire system” button under the emergency stop, or key F: actuator of the rig’s fire suppression system (p. 121). Press once to lift the red cover, then hold for ${TENIR} s; the discharge comes ${RETARD} s later (p. 54). Only for a fire, with the rig stopped (p. 53).`]
  : ['Extincteur', `Bouton « Extincteur » sous l’arrêt d’urgence, ou touche F : actionneur du système extincteur de la foreuse (p. 121). Un appui lève le couvercle rouge ; tenir ensuite ${TENIR} s ; la décharge vient ${RETARD} s plus tard (p. 54). Seulement en cas de feu, foreuse arrêtée (p. 53).`]);

export const lignesCommunes = () => [extincteur()];
