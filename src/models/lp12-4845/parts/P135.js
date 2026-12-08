// P135 — Bloc-cylindres 1012933-A « Block Cylinder » du moteur 1012933 (manuel 2011076, pages 110 et 111).
// Repère du moteur (voir P127) : origine sur l'axe à la face de montage de la bride, axe = z, +z vers la roue.
// Même dessin que le bloc du 1012934 (P125) : bloc-cylindres MSE (3005) à dix pistons à galet (3010, trousse
// E50) et came (3505) ; cotes et estimations de P125, bossages des cylindres un peu plus forts (version MSE).
import { blocCylindres } from './P125.js';

export default function P135(api) {
  blocCylindres(api, { mse: true });
  return { view: { dir: [0.6, 0.5, -1] } };
}
