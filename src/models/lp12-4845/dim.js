// Cotes communes de la LP12 MRI 4845 (mètres). Repère du porteur : x vers l'avant (côté foreuse), y vers le haut,
// z vers la droite de l'opérateur ; origine au sol, sous l'axe d'articulation.
// Sources : dessin 628-2450 du cadre avant (cotes en pouces, origine à l'axe d'articulation), manuel 2011076,
// manuels DR Fab GA035 et DR-0119, dessin X-Spec 96-200 ; le reste relevé sur les photos de la MRI 4845.
export const IN = 0.0254;
export const inch = (v) => v * IN;

// Roues 12.00-20 : diamètre hors tout ≈ 1,10 m, largeur ≈ 0,31 m (photos : Solideal / Magnum).
export const ROUE = { r: 0.55, w: 0.31, voie: inch(33) };
// Dessus des longerons du cadre avant : axe des moteurs de roue 11,4 po sous le dessus (dessin 628-2450).
export const RAIL = ROUE.r + inch(11.4);
// Essieu avant : 102-1/16 po devant l'axe d'articulation (dessin 628-2450). Essieu oscillant arrière : photos.
export const ESSIEU_AV = inch(102.0625);
export const ESSIEU_AR = -1.88;
// Pions de centrage de la cassette (626-9422) : x = 52-1/4 et 142-1/4 po, z = ±16-3/4 po.
export const PIONS = { x: [inch(52.25), inch(142.25)], z: inch(16.75) };

// Cassette de forage posée sur les pions (photos) : dessus du plancher.
export const CASSETTE = { x0: inch(46), x1: inch(150), y: RAIL + 0.1, z: 0.62 };

// Mât en position de transport (couché sur la machine, avant vers l'avant) : axe du tube du mât.
// Le serre-tiges arrive à ≈ 5,1 m devant l'articulation (photos sur la remorque).
export const MAT = { y: 1.85, z: 0, xAv: 5.05, xGlis: 3.95 };
