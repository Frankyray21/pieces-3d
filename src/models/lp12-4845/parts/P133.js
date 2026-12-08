// P133 — Moteur hydraulique 1012933 « Hydraulic Motor » (manuel 2011076, pages 108 et 109) : moteurs de roue
// avant (installation P183, ligne 2).
// Composant. Repère du moteur (voir P127) : origine sur l'axe du moteur, à la face de montage de la bride
// (face intérieure) ; axe = z, +z vers la roue ; y vers le haut. Le parent pose le moteur droit avec +z vers
// la droite et le moteur gauche tourné d'un demi-tour autour de y.
// Même moteur que le 1012934 (P123), vue de la page 108 identique, sauf le bloc-cylindres MSE (P135) ; il
// partage le support de roulement (P127), le frein (P129) et le couvercle de distribution (P131).
// Cotes hors tout : Ø 0,41 m × 0,61 m ; face d'appui de la roue à z = 0,28 m.
import { moteurRoue } from './P123.js';

export default function P133(api) {
  moteurRoue(api, 'P135');
  return { view: { dir: [1, 0.55, 0.9] } };
}
