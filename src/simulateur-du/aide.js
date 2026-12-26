// Lignes de l'aide « ? » communes à la DU311 et à la DU311-T (main.js, t/main-t.js) : [titre, texte] dans la langue de la
// page. Les durées viennent du code qui les applique ; check-simulateur-du.mjs relit ces lignes en français et en anglais.
import { TENIR, RETARD, LIMITES } from './feu.js';
import { en } from './i18n.js';

/** Actionneur du système extincteur sur la console (feu-actionneur.js) : sous le nom que porte son bouton. */
const extincteur = () => (en()
  ? ['Fire system', `“Fire system” button under the emergency stop, or key F: actuator of the rig’s fire suppression system (p. 121). Press once to lift the red cover, then hold for ${TENIR} s; the discharge comes ${RETARD} s later (p. 54). Only for a fire, with the rig stopped (p. 53).`]
  : ['Extincteur', `Bouton « Extincteur » sous l’arrêt d’urgence, ou touche F : actionneur du système extincteur de la foreuse (p. 121). Un appui lève le couvercle rouge ; tenir ensuite ${TENIR} s ; la décharge vient ${RETARD} s plus tard (p. 54). Seulement en cas de feu, foreuse arrêtée (p. 53).`]);

/** Chiffres que le manuel ne donne pas : la règle a sa page, le chiffre est celui du simulateur (4 s : main.js et t/intrus-t.js ;
 *  3 s : ARRET_DEPART des pilotes ; écarts et angles : scenarios.js, t/scenarios-t.js ; feu : feu.js, DU311 seulement). */
const limites = (chenilles) => (en()
  ? ['Simulator limits', `The manual gives these rules without a figure: the figures are the simulator’s. Emergency stop: within 4 s after someone enters the danger zone (p. 39, 44). Horn: again after a stop of more than 3 s (p. 161). Drill axis: within 30 cm of the marking when tramming, then within ${chenilles ? '10 cm' : '5 cm sideways'} with Mast Slide (p. 171). Mast: Dump within 1.5°, Swing within 1° (p. 139, 171).${chenilles ? '' : ` Fire: ${LIMITES.arret} s to stop the rig, ${LIMITES.systeme} s to activate the suppression system, ${LIMITES.reprise} s for a new fire (p. 51, 55).`}`]
  : ['Limites du simulateur', `Le manuel donne ces règles sans chiffre : les chiffres sont ceux du simulateur. Arrêt d’urgence : dans les 4 s après l’entrée d’une personne dans la zone de danger (p. 39, 44). Avertisseur : de nouveau après un arrêt de plus de 3 s (p. 161). Axe de forage : à 30 cm du marquage en se déplaçant, puis à ${chenilles ? '10 cm' : '5 cm, de côté,'} avec Mast Slide (p. 171). Mât : Dump à 1,5° près, Swing à 1° près (p. 139, 171).${chenilles ? '' : ` Incendie : ${LIMITES.arret} s pour arrêter la foreuse, ${LIMITES.systeme} s pour activer le système extincteur, ${LIMITES.reprise} s pour un nouveau foyer (p. 51, 55).`}`]);

/** chenilles : page de la DU311-T. */
export const lignesCommunes = (chenilles = false) => [extincteur(), limites(chenilles)];
