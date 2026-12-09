// Cotes communes de la LP12 MRI 4845 (mètres). Repère du porteur : x vers l'avant (côté foreuse), y vers le haut,
// z vers la droite de l'opérateur ; origine au sol, sous l'axe d'articulation.
// Sources : dessin 628-2450 du cadre avant (cotes en pouces, origine à l'axe d'articulation), manuel 2011076,
// manuels DR Fab GA035 et DR-0119, dessin X-Spec 96-200 ; le reste relevé sur les photos de la MRI 4845.
export const IN = 0.0254;
export const inch = (v) => v * IN;

// Roues 12.00-20 : diamètre hors tout ≈ 1,12 m, largeur ≈ 0,31 m (photos : Solideal / Magnum).
export const ROUE = { r: 0.56, w: 0.31, voie: inch(33) };
// Dessus des longerons du cadre avant : axe des moteurs de roue 11,4 po sous le dessus (dessin 628-2450).
export const RAIL = ROUE.r + inch(11.4);
// Essieu avant : 102-1/16 po devant l'axe d'articulation (dessin 628-2450). Essieu oscillant arrière : profil gauche
// ph33, caméra reconstituée sur les deux roues (12.00-20, Ø 1,12 m ; centres, hauts, bas, bords avant et arrière à
// ±1 px ; focale 1450 à 1550 px) : l'écart moyen est minimal pour un essieu à −1,60 / −1,62 (1,2 px) et monte à
// 3,9 px pour −1,88 ; les diamètres apparents des roues (199 et 219 px) donnent un empattement de 4,2 à 4,35 m ;
// la vue de côté de la feuille P047 (à l'échelle du capot) donne 1,58 m de l'articulation à l'essieu.
export const ESSIEU_AV = inch(102.0625);
export const ESSIEU_AR = -1.62;
// Pions de centrage de la cassette (626-9422) : x = 52-1/4 et 142-1/4 po, z = ±16-3/4 po.
export const PIONS = { x: [inch(52.25), inch(142.25)], z: inch(16.75) };

// Plancher gris foncé de la cassette de forage (photos) : dessus à 1,00 m, caissons rouges dessous, de chaque côté.
export const CASSETTE = { x0: 0.5, x1: 2.03, y: 1.0, z: 0.98 };

// Bras GA035 : origine de son repère sur le dessus du cadre avant, au milieu du socle (profil gauche des photos).
export const BRAS = { x: 3.6, y: RAIL };

// Mât en position de transport (photos) : couché le long du côté droit, face de la table tournée vers la droite,
// avant penché vers le bas. Position de l'axe du mât à son bout avant ; pente en radians. Recalé en tenant compte
// de la perspective sur ph16 (caméra reconstituée sur la roue avant, le garde-boue, la chape du stabilisateur et la
// dalle du bras), ph07 et ph06 (caméra sur le plancher gris et la roue) : bout arrière du mât à x ≈ 2,8 au-dessus
// de l'arrière de la dalle, stingers au-dessus du réservoir et de ses têtes de filtre, boîtier de rotation au-dessus
// des pieds des stabilisateurs ; axe aligné sur le centre de la seconde couronne de la tête (P009).
export const MAT = { x: 5.66, y: 1.57, z: 0.36, pente: (8.5 * Math.PI) / 180 };
