// Cotes d'ensemble de la DR1500-U (mètres), relevées par RELEVE.md. Repère de la foreuse : X vers l'avant (le trou),
// Y vers le haut, sol à y = 0, axe de forage à z = 0 ; X = 0 au dos de la plaque de pied du mât. Le côté −Z est celui
// que montre la couverture du manuel ; la goulotte de l'assise est du côté +Z.
import { PO } from './_outils.js';

export const AXE = 1.29;                 // axe de forage
export const MAT_ = { x0: -3.68, x1: 0, y0: 0.79, y1: 1.04, w: 0.456 };   // mât MA601
export const ASSISE = { x0: -2.11, x1: -0.385, y: 0.79, ep: 0.038, w: 0.76 };
export const PIVOT = { x: [-0.39, -2.03], y: 0.665, z: 0.515 };           // tourillons des split-blocs
export const TABLE = { x0: -1.315, x1: -0.545, y0: 1.064, y1: 1.088, w: 0.56 };
export const TETE = { x0: -0.835, x1: -0.635, bas: -0.19, haut: 0.17, z0: -0.215, z1: 0.52 };
export const ARBRE2 = { y: 0.085, z: 0.342 };   // pignon menant : entraxe 13,86 po (46 mailles, 12 et 24 dents, pas de 1 po)
export const MANDRIN_X = -0.872;               // face d'appui de l'adaptateur 55-0008
export const SERRE_X = -0.105;                 // dessous du couvercle 55-0044 (tourné vers le trou)
export const SELLE = { x: -0.29, y: 1.066 };   // base 55-4000 posée sur la plaque du mât
export const SKID = { x0: 0.09, x1: -2.74, zi: 0.365, zo: 0.62, h: 0.095 };
export const FEED = { y: 0.915 };              // axe du vérin d'avance dans le mât
export const TREUIL = { x: -1.13, y: 0.36 };   // axe du tambour
export const R12 = 12.1 * PO / 2;              // rayon des corps du mandrin et du serre-tiges (12,1 po mesurés)
export const POULIE = { x: -3.71, haut: [-3.93, 1.225], bas: [-3.62, 0.5] };
