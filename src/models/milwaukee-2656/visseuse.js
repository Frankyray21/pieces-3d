// Visseuse à chocs sans fil Milwaukee M18 2656-20 (1/4 po hexagonal, une
// vitesse, outil seul) : vue éclatée de la liste de pièces de service
// 54-26-2503 (à partir du numéro de série F26D).
//
// Sources :
//   P01 : liste de pièces de service, page 1 (vue éclatée et liste) ;
//   P02 : page 2 (câblage) ;
//   P03 : vue de côté du fabricant, cotée (5,5 po de long) : c'est elle qui
//         donne le profil du boîtier ;
//   P04 : photo de trois quarts avant ;
//   P05 : manuel de l'utilisateur 58-14-2613d5, description fonctionnelle.
//
// Données publiées par Milwaukee, reprises telles quelles : longueur de 5,5 po
// (139,7 mm), hauteur de 7,6 po sans batterie, largeur de 2,4 po, 2,3 lb sans
// batterie, 0 à 2 750 tr/min, 0 à 3 450 coups/min, 1 500 lb-po. Le profil est
// relevé sur la vue P03 mise à l'échelle des 5,5 po ; les largeurs viennent de
// la photo P04 et de la largeur publiée (estimées à environ 10 % près). Les
// pièces internes sont dessinées d'après la vue éclatée, proportions relevées
// sur le dessin : leurs cotes sont estimées.
//
// Repère de l'outil, en millimètres : X de l'avant du manchon (x = 0) vers
// l'arrière, le long de l'axe de l'enclume ; Y vers le haut depuis cet axe ;
// Z vers le flanc gauche de l'outil (celui de la vue P03, demi-coque 35) ;
// z = 0 est le plan de joint des deux demi-coques. Modèle : outil debout, nez
// vers −X, bas de l'agrafe de ceinture (point le plus bas) à Y = 0, en mètres.
import * as THREE from 'three';
import { mat, withFinish } from '../../viewer/materials.js';
import { creaseNormals } from '../../viewer/shapes.js';
import { geometrie, oriente, pointSection, corps, nappe, facette, angleDe } from '../makita-djr183/scie.js';

const MM = 0.001;
const RAD = Math.PI / 180;
const P = (x, y, z = 0) => [x * MM, y * MM, z * MM];

// ------------------------------------------------------------------ données publiées

export const PUBLIE = { longueur: 139.7, hauteur: 7.6 * 25.4, largeur: 2.4 * 25.4, masse: 2.3, tours: 2750, coups: 3450, couple: 1500, tension: 18 };

// ------------------------------------------------------------------ relevé de la vue P03

// Vue de côté de 1 080 px : la cote « 5.5" IN LENGTH » va de x = 292 à 786 px
// (avant du manchon à l'arrière du carter). Axe de l'enclume à y = 361 px.
const ECH = PUBLIE.longueur / 494;
const U0 = 290, V0 = 361;
/** Point (mm) d'un pixel (u, v) de la vue P03. */
const ip = (u, v) => [(u - U0) * ECH, (V0 - v) * ECH];
/** Section relevée en pixels [u haut, v haut, u bas, v bas, largeur (mm), exposant] → millimètres. */
const sec = ([uh, vh, ub, vb, w, e]) => [...ip(uh, vh), ...ip(ub, vb), w, e];

// Carter du moteur (cordes verticales) : de l'arrière du carter d'engrenages au capot arrière.
const CARTER = [
  [462, 262, 462, 476, 54, 2.5],
  [490, 260, 490, 482, 56, 2.6],
  [560, 257, 560, 482, 57, 2.6],
  [650, 256, 650, 482, 57, 2.6],
  [720, 258, 720, 478, 57, 2.6],
  [752, 261, 752, 464, 56, 2.6],
  [772, 270, 772, 448, 54, 2.6],
  [783, 288, 783, 425, 50, 2.6],
  [788, 310, 788, 400, 44, 2.4],
].map(sec);
// Menton rouge sous le carter d'engrenages (porte la DEL), cordes verticales.
const MENTON = [
  [410, 426, 410, 484, 30, 5],
  [413, 418, 413, 491, 36, 5],
  [424, 414, 424, 494, 41, 5],
  [440, 412, 440, 496, 45, 4.6],
  [456, 412, 456, 506, 48, 4],
  [470, 416, 470, 520, 50, 3.4],
  [488, 420, 488, 532, 50, 3],
  [522, 424, 522, 552, 48, 2.8],
].map(sec);
// Poignée (cordes horizontales, « haut » = dos de la poignée, « bas » = avant).
const POIGNEE = [
  [716, 440, 486, 440, 50, 2.8],
  [712, 470, 490, 470, 50, 2.6],
  [700, 500, 520, 500, 48, 2.6],
  [692, 540, 528, 540, 45, 2.5],
  [695, 578, 530, 578, 43, 2.4],
  [700, 602, 506, 602, 42, 2.3], // lèvre sous la gâchette
  [708, 622, 536, 622, 41, 2.3],
  [716, 650, 551, 650, 40, 2.3],
  [724, 700, 565, 700, 40, 2.3],
  [730, 750, 582, 750, 41, 2.3],
  [731, 790, 592, 790, 42, 2.4],
  [733, 812, 590, 812, 45, 2.5],
  [740, 826, 580, 826, 51, 2.8],
  [750, 836, 566, 836, 57, 3.2],
].map(sec);
// Pied (embase de la batterie), cordes verticales ; largeur publiée de 2,4 po.
const PIED = [
  [470, 842, 470, 866, 56, 5],
  [474, 833, 474, 866, 60, 6],
  [486, 829, 486, 866, 61, 6],
  [600, 828, 600, 866, 61, 6],
  [740, 828, 740, 866, 61, 6],
  [757, 834, 757, 866, 59, 6],
  [765, 850, 765, 866, 52, 5],
].map(sec);
const PIED_BAS = ip(0, 931)[1]; // dessous des glissières
/** Hauteur de l'axe de l'enclume au-dessus du point le plus bas de l'outil : le bas de l'agrafe, qui dépasse sous le pied. */
export const AXE = -ip(0, 1014)[1];

/** Point relevé sur le gros plan de la vue P03 (agrandi deux fois, origine en 280, 240 px) → pixels de la vue. */
const gp = ([x, y]) => [280 + x / 2, 240 + y / 2];
const gmm = (q) => ip(...gp(q));
// Reliefs du flanc (contours sur ce gros plan).
const PLAQUE = [[428, 190], [474, 116], [732, 116], [758, 142], [698, 302], [670, 324], [458, 337], [429, 312]]; // plaque rouge de la marque (sans inscription)
const PLAQUE_FENTES = [[[508, 119], [648, 119], [636, 135], [522, 135]], [[526, 309], [636, 304], [650, 321], [508, 330]]];
const GRILLE = [[802, 126], [944, 140], [948, 288], [914, 325], [752, 337], [735, 320]]; // grille d'aération rouge
const GRILLE_BARREAUX = [ // montants et barreaux ; les quatre fentes restent en creux
  [[802, 126], [832, 129], [770, 334], [752, 337], [735, 320]],
  [[908, 136], [944, 140], [948, 288], [914, 325], [896, 326], [928, 284], [926, 190]],
  [[802, 126], [944, 140], [944, 152], [796, 146]],
  [[798, 171], [940, 169], [940, 194], [790, 195]],
  [[782, 217], [944, 217], [944, 242], [774, 243]],
  [[766, 267], [946, 268], [946, 291], [758, 292]],
  [[744, 315], [926, 313], [914, 325], [752, 337], [738, 324]],
];
// Rouge de la poignée : bord arrière, bord avant de la pointe, bord de la lèvre sous la gâchette ([hauteur, abscisse]).
const ROUGE_ARRIERE = [[402, 690], [430, 690], [505, 660], [650, 690], [690, 775], [995, 812], [1010, 800]];
const ROUGE_AVANT = [[630, 560], [725, 605], [780, 705], [1010, 782]];
const ROUGE_LEVRE = [[630, 560], [650, 515], [712, 490], [724, 478]];
// Nervures du surmoulage avant : hauteur de la première, pas, nombre, et bord arrière de la zone nervurée.
const NERVURES = { y0: 782, pas: 33, n: 11, larg: 27, montee: 30, bord: [[740, 605], [790, 695], [1010, 760], [1130, 742]] };

// Gâchette, vue de côté ; épaisseur supposée.
const GACHETTE = [[320, 512], [345, 540], [366, 572], [378, 606], [376, 640], [371, 672], [374, 694], [390, 704], [450, 704], [500, 690], [500, 512]].map(gp);
const DEL = ip(412, 468);
const INVERSEUR = ip(577, 462);
const AGRAFE = {
  contour: [[790, 1240], [812, 1220], [888, 1216], [914, 1228], [925, 1262], [925, 1525], [917, 1548], [697, 1548], [690, 1505], [706, 1420], [748, 1312]].map(gp),
  jours: [[[812, 1290], [828, 1280], [876, 1278], [883, 1288], [883, 1362], [872, 1374], [774, 1392], [765, 1384]], [[756, 1432], [876, 1416], [885, 1428], [880, 1456], [860, 1474], [748, 1478], [740, 1466]]].map((c) => c.map(gp)),
  vis: gmm([805, 1345]),
  ecart: 10, // passage de la ceinture (supposé)
};
const Z_PIED = 30.5; // flanc du pied : la moitié de la largeur publiée

// ------------------------------------------------------------------ outils

// Matériaux hors palette, créés une fois.
const perso = new Map();
// Plastique moulé et gomme surmoulée des photos : grain fin et régulier, sans les ondulations des finis communs.
const PLASTIQUE = ['paintSatin', { fine: 0.03, wave: 0.003, rough: 0.14, tint: 0.03, fs: 45, cs: 1.4, env: 1.3 }];
const GOMME = ['paintSatin', { fine: 0.075, wave: 0.004, rough: 0.16, tint: 0.05, fs: 55, cs: 1.3, env: 1.2 }];
function teinte(nom, params, finition = null) {
  let m = perso.get(nom);
  if (!m) {
    m = new THREE.MeshStandardMaterial({ metalness: 0, roughness: 0.55, ...params });
    m.polygonOffset = true;
    m.polygonOffsetFactor = 1;
    m.polygonOffsetUnits = 1;
    m.name = nom;
    if (finition) withFinish(m, ...[].concat(finition));
    perso.set(nom, m);
  }
  return m;
}
const ROUGE = 0xb5141b; // rouge du boîtier, relevé sur les photos
const rouge = () => teinte('m2656-rouge', { color: ROUGE, roughness: 0.42 }, PLASTIQUE);
// Surmoulage gris anthracite mat des photos (le noir commun, plus sombre, en efface les formes).
const gomme = () => teinte('m2656-gomme', { color: 0x44474c, roughness: 0.7 }, GOMME);
const fente = () => teinte('m2656-fente', { color: 0x0d0d0f, roughness: 0.85 });
const carterGris = () => teinte('m2656-carter', { color: 0xa9acb0, metalness: 0.7, roughness: 0.4 }, 'paintSatin');
const acierAgrafe = () => teinte('m2656-agrafe', { color: 0xa6a8a8, metalness: 0.85, roughness: 0.42 }, 'machined');
const circuit = () => teinte('m2656-circuit', { color: 0x1f5a35, roughness: 0.6 });
const fil = (c) => teinte(`m2656-fil-${c}`, { color: c, roughness: 0.5 }, 'rubber');

// Coques, calculées une fois (les reliefs s'appuient dessus).
let COQUES = null;
function coques() {
  if (!COQUES) {
    COQUES = {
      carter: corps(CARTER, { k: 3, n: 48 }),
      menton: corps(MENTON, { k: 3, n: 40 }),
      poignee: corps(POIGNEE, { k: 3, n: 44 }),
      pied: corps(PIED, { k: 3, n: 44 }),
    };
  }
  return COQUES;
}
/** Demi-largeur du boîtier (mm) au point (x, y) : la plus grande des coques qui le contiennent. */
function demiLargeur(x, y) {
  let z = 0;
  for (const c of Object.values(coques())) {
    try { z = Math.max(z, c.z(x, y)); } catch { /* point hors de cette coque */ }
  }
  return z;
}

/**
 * Demi-coque fermée d'un côté du plan de joint (cote = +1 : flanc +Z) : la
 * coque passe par les sections de 0 (haut) à 180° (bas) ; la face de joint
 * (z = 0) et les deux bouts sont fermés.
 */
function demiVolume(c, cote, { s0 = 0, s1 = null } = {}) {
  const m = c.n / 2;
  const fin = s1 ?? c.secs.length - 1;
  const idx = [];
  for (let s = s0; s < fin - 1e-6; s = Math.min(fin, Math.floor(s) + 1)) idx.push(s);
  idx.push(fin);
  const rings = idx.map((s) => Array.from({ length: m + 1 }, (_, j) => {
    const p = pointSection(c.en(s), (j / m) * Math.PI);
    return [p[0], p[1], cote * p[2]];
  }));
  const t = [];
  const tri = (a, b, d) => t.push(...a, ...b, ...d);
  for (let i = 0; i < rings.length - 1; i++) {
    const A = rings[i], B = rings[i + 1];
    for (let j = 0; j < m; j++) { tri(A[j], A[j + 1], B[j + 1]); tri(A[j], B[j + 1], B[j]); }
    tri(A[0], B[m], B[0]); tri(A[0], A[m], B[m]); // face de joint
  }
  for (const [ring, debut] of [[rings[0], true], [rings[rings.length - 1], false]]) {
    const o = [(ring[0][0] + ring[m][0]) / 2, (ring[0][1] + ring[m][1]) / 2, 0];
    for (let j = 0; j < m; j++) if (debut) tri(o, ring[j + 1], ring[j]); else tri(o, ring[j], ring[j + 1]);
  }
  return geometrie(oriente(t));
}

/** Indice de section d'une coque au pixel (u, v) de la vue P03. */
const indice = (c, u, v) => c.indice(...ip(u, v));
/** Valeur d'une ligne brisée [[t, valeur], ...] à t. */
function ligne(pts, t) {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (t <= pts[i][0]) return pts[i - 1][1] + ((pts[i][1] - pts[i - 1][1]) * (t - pts[i - 1][0])) / (pts[i][0] - pts[i - 1][0]);
  return pts[pts.length - 1][1];
}
const FIN = 179.999;

// ------------------------------------------------------------------ boîtier (demi-coques 35 et 49)

/** Paroi verticale du pied, d'un côté du plan de joint : dos arrondi et flanc, ouverte à l'avant (la batterie y entre). */
function jupe(cote, v0, v1, u0, u1, ep, matiere, deborde = 0) {
  const [xa] = ip(u0, 0), [xb] = ip(u1, 0), z = Z_PIED + deborde, r = 7;
  const y0 = ip(0, v1)[1], y1 = ip(0, v0)[1];
  const contour = (d) => {
    const pts = [[xb - d, 0]], rr = r - Math.min(d, r - 2);
    for (let i = 0; i <= 6; i++) { const a = (i / 6) * 90 * RAD; pts.push([xb - d - rr + rr * Math.cos(a), z - d - rr + rr * Math.sin(a)]); }
    return [...pts, [xa, z - d]];
  };
  const tour = [...contour(0), ...contour(ep).reverse()];
  const forme = new THREE.Shape(tour.map(([x, zz]) => new THREE.Vector2(x * MM, -cote * zz * MM)));
  const geo = new THREE.ExtrudeGeometry(forme, { depth: (y1 - y0) * MM, bevelEnabled: false }).rotateX(-Math.PI / 2).translate(0, y0 * MM, 0);
  return new THREE.Mesh(creaseNormals(geo, 0.5), matiere);
}

/** Repères 35 et 49 : demi-coque gauche (cote = +1) ou droite (−1) du boîtier. */
function demiCoque(cote) {
  const { carter, menton, poignee, pied } = coques();
  const g = new THREE.Group();
  const pose = (geo, m) => { const o = new THREE.Mesh(geo, m); g.add(o); return o; };
  /** Zone d'une coque entre deux lignes : sections de t0 à t1, angles a0(t) à a1(t) en degrés. */
  const zone = (c, s, a0, a1, ep, m, ni = 14, nj = 10) => pose(nappe(c, ni, nj, (t, w) => [s(t), cote * (a0(t) + (a1(t) - a0(t)) * w)], () => ep), m);

  // Carter du moteur : gomme anthracite ; bande du bas, insertions du dessus et plaque rouges.
  pose(demiVolume(carter, cote), gomme());
  const suivant = (c, u0, u1, v = 360) => { const s0 = indice(c, u0, v), s1 = indice(c, u1, v); return (t) => s0 + (s1 - s0) * t; };
  /** Angle du point du flanc à la hauteur v (px), dans la section d'indice s. */
  const aV = (c, s, v) => angleDe(c, s, c.en(s)[0], ip(0, v)[1]);
  let s = suivant(carter, 463, 750);
  const basRouge = [[462, 416], [480, 438], [733, 438], [750, 476]];
  zone(carter, s, (t) => aV(carter, s(t), ligne(basRouge, 463 + 287 * t)), () => FIN, 0.5, rouge(), 30, 8);
  const sr = suivant(carter, 515, 585), sp = suivant(carter, 678, 717), sg = suivant(carter, 463, 515);
  zone(carter, sr, () => 0, (t) => aV(carter, sr(t), 268), 0.6, rouge(), 6, 10);
  zone(carter, sp, () => 0, (t) => aV(carter, sp(t), 264), 1.1, rouge(), 4, 8);
  // Le carter d'engrenages gris mord sur le dessus, en biais.
  zone(carter, sg, () => 0, (t) => aV(carter, sg(t), ligne([[463, 316], [515, 258.5]], 463 + 52 * t)), 0.55, carterGris(), 10, 12);
  // Plaque de la marque et ses deux fentes, grille d'aération (fentes en creux).
  pose(facette(carter, PLAQUE.map(gmm), 1.2, cote, { b: 0.6 }), rouge());
  for (const f of PLAQUE_FENTES) pose(facette(carter, f.map(gmm), 1.25, cote, { b: 0.05 }), fente());
  pose(facette(carter, GRILLE.map(gmm), 0.15, cote, { b: 0.05 }), fente()).userData.noEdges = true;
  for (const b of GRILLE_BARREAUX) pose(facette(carter, b.map(gmm), 1.5, cote, { b: 0.35 }), rouge()).userData.noEdges = true;

  // Menton rouge, sous le carter d'engrenages.
  pose(demiVolume(menton, cote), rouge());

  // Poignée : gomme anthracite ; rouge du haut, de la lèvre et de la pointe, nervures à l'avant.
  pose(demiVolume(poignee, cote), gomme());
  const enV = (y) => Math.max(0, indice(poignee, 640, gp([0, Math.max(y, 401)])[1]));
  const aU = (y, x) => angleDe(poignee, enV(y), ...gmm([x, y]));
  const rouges = (y0, y1, avant, arriere, ni) => {
    const y = (t) => y0 + (y1 - y0) * t;
    zone(poignee, (t) => enV(y(t)), (t) => arriere(y(t)), (t) => avant(y(t)), 0.6, rouge(), ni, 9);
  };
  const dos = (y) => aU(y, ligne(ROUGE_ARRIERE, y));
  rouges(402, 630, () => FIN, dos, 14);
  rouges(630, 1008, (y) => aU(y, ligne(ROUGE_AVANT, y)), dos, 26);
  rouges(630, 722, () => FIN, (y) => aU(y, ligne(ROUGE_LEVRE, y)), 16);
  const { y0, pas, n, larg, montee, bord } = NERVURES;
  const nerv = [];
  for (let i = 0; i < n; i++) {
    const yi = y0 + i * pas, aB = aU(yi - montee, ligne(bord, yi - montee));
    nerv.push(nappe(poignee, 4, 8, (t, w) => [enV(yi - montee * w * w + (t - 0.5) * larg), cote * (FIN + (aB - FIN) * w)], (t, w) => 0.15 + 1.1 * Math.sin(Math.PI * t) * Math.min(1, (1 - w) * 5)));
  }
  for (const geo of nerv) { geo.userData.edgeAngle = 180; pose(geo, gomme()).userData.noEdges = true; }

  // Pied : dessus plein, jupe ouverte à l'avant où la batterie s'engage ; encadrement rouge du devant et du bas.
  pose(demiVolume(pied, cote), gomme());
  const sf = suivant(pied, 470, 489, 850);
  zone(pied, sf, () => 0, () => 176, 0.4, rouge(), 5, 14);
  g.add(jupe(cote, 846, 908, 472, 765, 5, gomme(), 0.2));
  g.add(jupe(cote, 906, 929, 470, 765, 5, rouge(), 0.7));
  const [xm0] = ip(470, 0), [xm1] = ip(490, 0), ym0 = ip(0, 929)[1], ym1 = ip(0, 846)[1];
  pose(new THREE.BoxGeometry((xm1 - xm0) * MM, (ym1 - ym0) * MM, 5.2 * MM).translate(((xm0 + xm1) / 2) * MM, ((ym0 + ym1) / 2) * MM, cote * (Z_PIED - 1.9) * MM), rouge());
  // Chant avant du dessus, lisse, entre les montants rouges.
  const [xf0] = ip(467.5, 0), [xf1] = ip(474, 0), yf0 = ip(0, 866)[1], yf1 = ip(0, 840)[1];
  pose(new THREE.BoxGeometry((xf1 - xf0) * MM, (yf1 - yf0) * MM, 26 * MM).translate(((xf0 + xf1) / 2) * MM, ((yf0 + yf1) / 2) * MM, cote * 13 * MM), gomme()).userData.noEdges = true;
  // Pointe rouge derrière l'agrafe, et glissières de la batterie sous le pied.
  const pointe = new THREE.Shape([[712, 1338], [734, 1290], [757, 1268], [850, 1268], [888, 1302], [888, 1338]].map(gmm).map(([x, y]) => new THREE.Vector2(x * MM, y * MM)));
  pose(new THREE.ExtrudeGeometry(pointe, { depth: 1.2 * MM, bevelEnabled: false }).translate(0, 0, cote > 0 ? (Z_PIED - 0.5) * MM : -(Z_PIED + 0.7) * MM), rouge());
  const [xg0] = ip(478, 0), [xg1] = ip(745, 0), yR = ip(0, 926)[1];
  pose(new THREE.BoxGeometry((xg1 - xg0) * MM, (yR - PIED_BAS) * MM, 5 * MM).translate(((xg0 + xg1) / 2) * MM, ((yR + PIED_BAS) / 2) * MM, cote * 23.5 * MM), rouge());
  return g;
}

/** Repère 48 : plaque signalétique de service, sur le flanc droit du carter (place supposée). */
function plaqueService(S) {
  const [x, y] = ip(575, 351);
  const p = S.nameplate(29 * MM, 17 * MM, { material: 'lightGrey', ink: 'black' });
  p.rotation.y = Math.PI; // face vers −Z
  p.position.set(...P(x, y, -(demiLargeur(x, y) + 1.4)));
  return p;
}

/** Vis traversant les demi-coques, tête du côté droit (−Z) ; d : diamètre, long : longueur (mm). */
function visCoque(S, u, v, d, long) {
  const [x, y] = ip(u, v);
  const z = demiLargeur(x, y);
  const g = S.group();
  g.add(S.cyl(d * 0.95 * MM, 2.2 * MM, 'blackOxide', { axis: 'z', pos: P(x, y, -z + 0.5), seg: 16 }));
  g.add(S.cyl(d * 0.42 * MM, long * MM, 'blackOxide', { axis: 'z', pos: P(x, y, -z + long / 2), seg: 10 }));
  g.add(S.box(d * 0.9 * MM, 0.5 * MM, 0.4 * MM, fente(), { pos: P(x, y, -z - 0.6) })); // empreinte Torx suggérée
  return g;
}

// Vis 50 (M3 × 16, ×8) et 62 (4-20 × 3/4 po) : places supposées le long du plan de joint.
const VIS50 = [[482, 302], [742, 306], [752, 420], [446, 462], [622, 570], [664, 770], [506, 850], [742, 850]];
const VIS62 = [612, 470];
// Patins en caoutchouc 25 : 4 par demi-coque (places supposées, cf. encadré de la page P01).
const PATINS = [[56, 21], [56, -23], [124, 20], [124, -24]];

// ------------------------------------------------------------------ nez (manchon, enclume, carter d'engrenages)

/** Repère 1 : jonc d'arrêt du manchon, au bout de l'enclume. */
const jonc = (S) => S.ring(6.1 * MM, 4.9 * MM, 0.9 * MM, 'blackOxide', { axis: 'x', pos: P(1.2, 0), seg: 28 });
/** Repère 2 : rondelle, derrière le jonc. */
const rondelle = (S) => S.ring(7.6 * MM, 5.6 * MM, 0.8 * MM, 'steel', { axis: 'x', pos: P(2.3, 0), seg: 28 });
/** Repère 3 : ressort du manchon, autour de l'enclume. */
const ressortManchon = (S) => S.spring(6.6 * MM, 0.55 * MM, 7 * MM, 5, 'steel', { axis: 'x', pos: P(6.5, 0) });

/** Repère 4 : manchon (bague que l'on tire pour libérer l'embout), moleté. */
function manchon(S) {
  const prof = [[6.3, 0.6], [8, 0.6], [10.5, 3], [10.5, 9.5], [9.6, 10.4], [10.4, 11.4], [10.4, 13.6], [6.3, 13.6]];
  const g = S.group(S.lathe(prof.map(([r, x]) => [r * MM, x * MM]), 'plastic', { axis: 'x', seg: 40 }));
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * 2 * Math.PI;
    g.add(S.box(5.5 * MM, 0.7 * MM, 0.9 * MM, 'plastic', { pos: P(6.2, 10.5 * Math.cos(a), 10.5 * Math.sin(a)), rot: [a, 0, 0] }));
  }
  return g;
}

/** Repère 54 : carter d'engrenages avec sa bague (gris, logo M18 sans inscription), creux. */
function carterEngrenages(S) {
  // Profil extérieur relevé sur la vue P03 : nez arrondi, flanc légèrement bombé.
  const ext = [[7.2, 13.6], [12.6, 13.6], [14.4, 13.95], [15.6, 14.8], [16.3, 16.2], [18.6, 21.5], [21.2, 28], [23.6, 35], [25.6, 41.5], [26.9, 46], [27.3, 48], [26.9, 49], [26, 49], [26, 54]];
  const int = [[23.5, 54], [23.5, 46], [21, 40], [17, 30], [13.5, 22], [7.2, 19]];
  const prof = [...ext, ...int, [7.2, 13.6]];
  const geo = new THREE.LatheGeometry(prof.map(([rr, x]) => new THREE.Vector2(rr * MM, x * MM)), 56).rotateZ(-Math.PI / 2);
  const g = S.group(new THREE.Mesh(creaseNormals(geo, 0.42), carterGris()));
  // Bague de l'enclume, dans le nez.
  g.add(S.ring(7.4 * MM, 6.15 * MM, 6 * MM, 'brass', { axis: 'x', pos: P(17, 0), seg: 28 }));
  // Écusson « M18 » du dessus (inscription non reproduite).
  g.add(S.box(10 * MM, 0.8 * MM, 9 * MM, 'plastic', { r: 0.3 * MM, pos: P(32, 22.5), rot: [0, 0, 18 * RAD] })); // à plat sur le cône
  return g;
}

/** Repère 8 : rondelle en nylon, entre la bague du carter et le plateau de l'enclume. */
const rondelleNylon = (S) => S.ring(15.5 * MM, 6.4 * MM, 1.2 * MM, 'white', { axis: 'x', pos: P(23, 0), seg: 36 });

/** Repère 10 : enclume hexagonale de 1/4 po (douille à six pans, plateau à deux becs). */
function enclume(S) {
  const g = S.group();
  g.add(S.cyl(6 * MM, 23.5 * MM, 'darkSteel', { axis: 'x', pos: P(12.25, 0), seg: 28 }));
  g.add(S.cyl(3.7 * MM, 0.3 * MM, fente(), { axis: 'x', pos: P(0.4, 0), seg: 6 })); // empreinte de 1/4 po (6,35 mm sur plats)
  g.add(S.cyl(15 * MM, 5 * MM, 'darkSteel', { axis: 'x', pos: P(26.5, 0), seg: 36 }));
  for (const s of [1, -1]) g.add(S.box(5 * MM, 9 * MM, 6 * MM, 'darkSteel', { pos: P(31, s * 10) }));
  g.add(S.cyl(3 * MM, 4 * MM, 'darkSteel', { axis: 'x', pos: P(31, 0), seg: 16 }));
  return g;
}
/** Repère 9 : bille de 4 mm de l'enclume (retient l'embout) ; s = ±1. */
const billeEnclume = (S, s) => S.ball(2 * MM, 'chrome', { pos: P(8.5, s * 5.4) });
/** Repère 11 : bille de 5 mm, entre l'enclume et l'arbre du mécanisme. */
const billeCentre = (S) => S.ball(2.5 * MM, 'chrome', { pos: P(34.5, 0) });

// ------------------------------------------------------------------ mécanisme de frappe et réducteur

/** Repère 58 : mécanisme de frappe (marteau à deux becs, ressort, arbre et porte-satellites). */
function mecanisme(S) {
  const g = S.group();
  g.add(S.cyl(14 * MM, 9 * MM, 'darkSteel', { axis: 'x', pos: P(40.5, 0), seg: 36 }));
  for (const s of [1, -1]) g.add(S.box(4 * MM, 8 * MM, 6 * MM, 'darkSteel', { pos: P(34.5, 0, s * 10) }));
  g.add(S.spring(9 * MM, 1.1 * MM, 6 * MM, 3, 'blackOxide', { axis: 'x', pos: P(47, 0) }));
  g.add(S.cyl(5.5 * MM, 18 * MM, 'steel', { axis: 'x', pos: P(41, 0), seg: 24 })); // arbre à rainures en V
  g.add(S.cyl(15.5 * MM, 2.5 * MM, 'steel', { axis: 'x', pos: P(50.5, 0), seg: 36 })); // flasque du porte-satellites
  for (const s of [1, -1]) {
    g.add(S.gear(5.2 * MM, 6.2 * MM, 13, 6 * MM, 'steel', { axis: 'x', hole: 1.2 * MM, pos: P(54.8, s * 9.4) }));
  }
  return g;
}
/** Repère 16 : bille de came de 4,7 mm, entre l'arbre et le marteau ; s = ±1. */
const billeCame = (S, s) => S.ball(2.35 * MM, 'chrome', { pos: P(42, 0, s * 7.2) });

/** Repère 22 : couronne dentée (denture intérieure). */
function couronne(S) {
  const ext = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * 2 * Math.PI; return [21.5 * MM * Math.cos(a), 21.5 * MM * Math.sin(a)]; });
  const dents = [];
  const n = 33;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * 2 * Math.PI, d = (2 * Math.PI) / n;
    for (const [r, f] of [[17, 0], [15.6, 0.25], [15.6, 0.5], [17, 0.72]]) dents.push([r * MM * Math.cos(a + f * d), r * MM * Math.sin(a + f * d)]);
  }
  const m = S.extrude(ext, 6 * MM, 'darkSteel', { holes: [dents.reverse()] });
  m.rotation.y = Math.PI / 2;
  m.position.set(...P(54.8, 0));
  return S.group(m);
}

/** Repère 24 : couvercle arrière du carter d'engrenages, avec roulement à billes. */
function couvercle(S) {
  const g = S.group();
  g.add(S.ring(25.5 * MM, 5 * MM, 4 * MM, carterGris(), { axis: 'x', pos: P(60, 0), seg: 48 }));
  g.add(S.ring(21 * MM, 9 * MM, 2.5 * MM, carterGris(), { axis: 'x', pos: P(63, 0), seg: 40 }));
  g.add(S.bearing(9 * MM, 4 * MM, 4 * MM, 'steel', { axis: 'x', pos: P(61, 0) }));
  return g;
}
/** Repère 80 : joint torique du couvercle (le carter d'engrenages s'emboîte dessus). */
const torique = (S) => S.torus(24.6 * MM, 0.9 * MM, 'rubber', { axis: 'x', pos: P(57.8, 0) });

// ------------------------------------------------------------------ moteur

/** Repère 26 : inducteur (carcasse et aimants permanents). */
function inducteur(S) {
  const g = S.group(S.shell(23.5 * MM, 21.5 * MM, 32 * MM, 'blackOxide', { axis: 'x', pos: P(86, 0), seg: 48 }));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 2 * Math.PI + Math.PI / 4;
    const m = S.box(30 * MM, 3.2 * MM, 15 * MM, 'gunmetal', { pos: P(86, 19.6 * Math.cos(a), 19.6 * Math.sin(a)) });
    m.rotation.x = a;
    g.add(m);
  }
  return g;
}

/** Repère 59 : induit (pignon, ventilateur, paquet de tôles bobiné, collecteur). */
function induit(S) {
  const g = S.group();
  g.add(S.cyl(2.5 * MM, 70 * MM, 'steel', { axis: 'x', pos: P(88, 0), seg: 16 }));
  g.add(S.gear(3 * MM, 3.9 * MM, 9, 6 * MM, 'steel', { axis: 'x', pos: P(55, 0) })); // pignon (planétaire)
  // Ventilateur.
  g.add(S.cyl(8 * MM, 3 * MM, 'plastic', { axis: 'x', pos: P(67, 0), seg: 24 }));
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * Math.PI;
    const p = S.box(4.5 * MM, 9 * MM, 0.9 * MM, 'plastic', { pos: P(68, 13 * Math.cos(a), 13 * Math.sin(a)) });
    p.rotation.x = a + Math.PI / 2;
    g.add(p);
  }
  // Paquet de tôles et bobinage.
  g.add(S.cyl(16.5 * MM, 26 * MM, 'darkSteel', { axis: 'x', pos: P(86, 0), seg: 40 }));
  for (const x of [71.5, 100.5]) g.add(S.cyl(14 * MM, 3 * MM, 'copper', { axis: 'x', pos: P(x, 0), seg: 32 }));
  // Collecteur.
  g.add(S.cyl(6 * MM, 8 * MM, 'copper', { axis: 'x', pos: P(108, 0), seg: 24 }));
  return g;
}

/** Repère 31 : porte-balais (plaque, quatre cages et leurs balais). */
function porteBalais(S) {
  const g = S.group(S.ring(21 * MM, 7.5 * MM, 2.5 * MM, 'plastic', { axis: 'x', pos: P(114, 0), seg: 40 }));
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * 2 * Math.PI + Math.PI / 4;
    const c = S.box(5 * MM, 9 * MM, 7 * MM, 'brass', { pos: P(111.5, 11 * Math.cos(a), 11 * Math.sin(a)) });
    c.rotation.x = a;
    g.add(c);
  }
  g.add(S.bearing(6 * MM, 2.5 * MM, 4 * MM, 'steel', { axis: 'x', pos: P(119, 0) }));
  return g;
}
/** Repères 73 et 74 : ressort de balai (torsion), à un des quatre coins du porte-balais. */
function ressortBalai(S, i) {
  const a = (i / 4) * 2 * Math.PI + Math.PI / 4 + 0.5;
  return S.spring(2.2 * MM, 0.4 * MM, 3 * MM, 3, 'steel', { axis: 'x', pos: P(111.8, 16.5 * Math.cos(a), 16.5 * Math.sin(a)) });
}
// Bornes des fils sur le porte-balais (côté gauche, rouge, +Z ; côté droit, noir, −Z).
const BORNE = (cote) => [116.2, -15.5, cote * 5.5];
/** Repère 32 : rondelle élastique d'une borne. */
const rondelleBorne = (S, cote) => S.ring(2.9 * MM, 1.6 * MM, 0.6 * MM, 'zinc', { axis: 'x', pos: P(...BORNE(cote)) });
/** Repère 33 : vis M3 × 5 mm à tête cylindrique T-10 d'une borne. */
function visBorne(S, cote) {
  const [x, y, z] = BORNE(cote);
  return S.group(S.cyl(2.7 * MM, 2 * MM, 'zinc', { axis: 'x', pos: P(x + 1.4, y, z), seg: 16 }), S.cyl(1.5 * MM, 5 * MM, 'zinc', { axis: 'x', pos: P(x - 2, y, z), seg: 10 }));
}
/** Repères 71 (noir, droite) et 72 (rouge, gauche) : fil du porte-balais à l'interrupteur. */
function filBalai(S, cote) {
  const [x, y, z] = BORNE(cote);
  const pts = [[x, y, z], [x - 4, y - 8, z], [x - 14, y - 18, z * 1.3], [x - 26, y - 30, z * 1.4], [ip(600, 0)[0], -38, z * 1.2]];
  const t = S.tube(pts.map((p) => P(...p)), 0.9 * MM, fil(cote > 0 ? 0xb01c1c : 0x161616), { seg: 24, radial: 8 });
  // Cosse à œillet sous la vis.
  return S.group(t, S.ring(2.8 * MM, 1.6 * MM, 0.5 * MM, 'copper', { axis: 'x', pos: P(x - 0.6, y, z) }));
}

// ------------------------------------------------------------------ commande et électronique

/** Repère 40 : inverseur (marche avant, arrière, verrouillage), traversant au-dessus de la gâchette. */
function inverseur(S) {
  const [x, y] = INVERSEUR;
  const long = 2 * (demiLargeur(x, y) + 3.2);
  const g = S.group(S.box(15 * MM, 4.5 * MM, long * MM, 'plastic', { r: 1.4 * MM, pos: P(x, y) }));
  g.add(S.box(9 * MM, 6 * MM, 6 * MM, 'plastic', { pos: P(x, y - 4) })); // doigt vers l'interrupteur
  return g;
}

/**
 * Repère 57 : ensemble électronique (une vitesse) — interrupteur et gâchette,
 * carte électronique, DEL et bornier de la batterie, avec leurs fils.
 */
function electronique(S) {
  const g = S.group();
  // Gâchette (profil relevé sur la vue P03 ; épaisseur supposée).
  const forme = new THREE.Shape(GACHETTE.map(([u, v]) => new THREE.Vector2(...ip(u, v).map((c) => c * MM))));
  const b = 2.6 * MM, geoG = new THREE.ExtrudeGeometry(forme, { depth: 17 * MM - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelOffset: -b, bevelSegments: 4 });
  const trig = new THREE.Mesh(creaseNormals(geoG.translate(0, 0, b - 8.5 * MM), 0.7), gomme());
  g.add(trig);
  // Interrupteur, dans le haut de la poignée.
  const [xi0, yi0] = ip(530, 492), [xi1, yi1] = ip(625, 575);
  g.add(S.box((xi1 - xi0) * MM, (yi0 - yi1) * MM, 22 * MM, 'plastic', { r: 1.5 * MM, pos: P((xi0 + xi1) / 2, (yi0 + yi1) / 2) }));
  g.add(S.box(8 * MM, 10 * MM, 23 * MM, 'white', { pos: P(xi1 - 6, yi0 - 6) }));
  // Carte électronique, dans le pied.
  const [xc0] = ip(500, 0), [xc1] = ip(735, 0);
  const yc = ip(0, 853)[1];
  g.add(S.box((xc1 - xc0) * MM, 1.6 * MM, 44 * MM, circuit(), { pos: P((xc0 + xc1) / 2, yc) }));
  for (const [dx, dz] of [[-20, -10], [-6, 8], [10, -12], [24, 6]]) g.add(S.box(7 * MM, 3 * MM, 5 * MM, 'plastic', { pos: P((xc0 + xc1) / 2 + dx, yc + 2.3, dz) }));
  // Bornier de la batterie, sous la carte, entre les glissières.
  const [xb0] = ip(560, 0), [xb1] = ip(700, 0);
  const yb = ip(0, 905)[1];
  g.add(S.box((xb1 - xb0) * MM, 12 * MM, 26 * MM, 'plastic', { r: 1 * MM, pos: P((xb0 + xb1) / 2, yb) }));
  for (const z of [-8, -3, 3, 8]) g.add(S.box(18 * MM, 2 * MM, 1 * MM, 'brass', { pos: P(xb0 + 14, yb - 4, z) }));
  // DEL, sur le devant du menton, tournée vers l'embout.
  const [xl, yl] = DEL;
  const del = S.group(S.cyl(2.6 * MM, 2.2 * MM, 'lamp', { axis: 'x', seg: 20 }), S.ring(3.6 * MM, 2.6 * MM, 2.4 * MM, 'plastic', { axis: 'x', seg: 20 }));
  del.position.set(...P(xl - 1, yl + 3.2));
  del.rotation.z = 6 * RAD;
  g.add(del);
  // Fils : DEL et bornier vers l'interrupteur, interrupteur vers la carte.
  const lumineux = [[xl + 2, yl, 0], [xl + 14, yl - 4, 2], [xi0 + 2, yi0 - 6, 4]];
  g.add(S.tube(lumineux.map((p) => P(...p)), 0.5 * MM, fil(0xe0e0e0), { seg: 16, radial: 6 }));
  for (const [z, c] of [[-6, 0x161616], [6, 0xb01c1c]]) {
    const pts = [[xi1 - 10, yi1 + 2, z], [xi1 - 6, yi1 - 30, z], [xi1 - 2, yc + 6, z], [xc1 - 20, yc + 1.5, z]];
    g.add(S.tube(pts.map((p) => P(...p)), 0.9 * MM, fil(c), { seg: 20, radial: 8 }));
  }
  return g;
}

/** Repère 34 : ressort du bornier (pousse le bornier vers la batterie). */
function ressortBornier(S) {
  const [x] = ip(640, 0);
  return S.spring(2.8 * MM, 0.45 * MM, 7 * MM, 5, 'steel', { axis: 'y', pos: P(x, ip(0, 878)[1]) });
}

/** Repère 25 : patin en caoutchouc entre le boîtier et le carter d'engrenages ou le moteur. */
const patin = (S, x, y, cote) => S.cyl(2.6 * MM, 4 * MM, 'rubber', { axis: 'z', pos: P(x, y, cote * 16.5), seg: 14 });

// ------------------------------------------------------------------ agrafe de ceinture

/** Repère 37 : agrafe de ceinture (acier plié, deux ajours), sur le flanc gauche du pied. */
function agrafe(S) {
  const enM = (c) => c.map(([u, v]) => ip(u, v).map((q) => q * MM));
  const z = Z_PIED + 0.6, ep = 1.8;
  const g = S.group();
  const plat = S.extrude(enM(AGRAFE.contour), ep * MM, acierAgrafe(), { holes: AGRAFE.jours.map(enM) });
  plat.position.z = (z + AGRAFE.ecart) * MM;
  g.add(plat);
  // Patte vissée contre le pied, puis tablette pliée d'équerre jusqu'à la plaque.
  const [xa, ya] = gmm([735, 1312]), [xb, yb] = gmm([920, 1384]);
  g.add(S.box((xb - xa) * MM, (ya - yb) * MM, ep * MM, acierAgrafe(), { r: 0.5 * MM, pos: P((xa + xb) / 2, (ya + yb) / 2, z + ep / 2) }));
  g.add(S.box((xb - xa) * MM, ep * MM, (AGRAFE.ecart + ep / 2) * MM, acierAgrafe(), { r: 0.5 * MM, pos: P((xa + xb) / 2, yb + ep / 2, z + AGRAFE.ecart / 2 + ep / 4) }));
  // Bas de la plaque, replié vers l'outil.
  const [xc, yc] = gmm([697, 1546]), [xd] = gmm([917, 0]);
  for (const [dy, dz, a] of [[0.6, -1.2, 60], [2.2, -3, 25]]) {
    const pli = S.box((xd - xc) * MM, ep * MM, 3.4 * MM, acierAgrafe(), { r: 0.5 * MM, pos: P((xc + xd) / 2, yc + dy, z + AGRAFE.ecart + dz) });
    pli.rotation.x = a * RAD;
    g.add(pli);
  }
  return g;
}
/** Repère 38 : vis 6-32 × 5/16 po à tête cylindrique T-15 de l'agrafe. */
function visAgrafe(S) {
  const [x, y] = AGRAFE.vis;
  const z = Z_PIED + 0.6 + 1.8;
  return S.group(
    S.cyl(2.9 * MM, 2.2 * MM, 'blackOxide', { axis: 'z', pos: P(x, y, z + 1.1), seg: 16 }),
    S.cyl(1.7 * MM, 7.9 * MM, 'blackOxide', { axis: 'z', pos: P(x, y, z - 3.9), seg: 10 }),
  );
}

// ------------------------------------------------------------------ assemblage

export function P01(api) {
  const S = api.S;
  const vus = new Set();
  // Pose : repère de l'outil relevé pour que le bas de l'agrafe touche le sol.
  const put = (ref, obj, explode) => {
    const g = S.group(obj);
    g.position.y = AXE * MM;
    api.part(ref, g, explode, { noLabel: vus.has(ref) });
    vus.add(ref);
  };

  // Nez : de l'avant vers l'arrière, dans l'ordre de la vue éclatée.
  put('1', jonc(S), [-0.2, 0, 0]);
  put('2', rondelle(S), [-0.185, 0, 0]);
  put('3', ressortManchon(S), [-0.168, 0, 0]);
  put('4', manchon(S), [-0.148, 0, 0]);
  put('54', carterEngrenages(S), [-0.105, 0, 0]);
  put('8', rondelleNylon(S), [-0.078, 0, 0]);
  put('10', enclume(S), [-0.064, 0, 0]);
  for (const s of [1, -1]) put('9', billeEnclume(S, s), [-0.064, s * 0.018, 0]);
  put('11', billeCentre(S), [-0.05, 0, 0]);
  for (const s of [1, -1]) put('16', billeCame(S, s), [-0.04, 0.028, s * 0.012]);
  put('58', mecanisme(S), [-0.03, 0, 0]);
  put('22', couronne(S), [-0.016, 0, 0]);
  put('80', torique(S), [-0.006, 0, 0]);
  put('24', couvercle(S), [0, 0, 0]);
  // Moteur.
  put('59', induit(S), [0.012, 0, 0]);
  put('26', inducteur(S), [0.012, 0.075, 0]);
  put('31', porteBalais(S), [0.04, 0, 0]);
  for (let i = 0; i < 4; i++) put(i % 2 ? '74' : '73', ressortBalai(S, [0, 2, 1, 3][i]), [0.055, 0, 0]);
  for (const cote of [1, -1]) {
    put('32', rondelleBorne(S, cote), [0.068, -0.01, cote * 0.012]);
    put('33', visBorne(S, cote), [0.078, -0.01, cote * 0.012]);
  }
  put('72', filBalai(S, 1), [0.04, 0, 0.02]);
  put('71', filBalai(S, -1), [0.04, 0, -0.02]);
  // Commande et électronique.
  put('40', inverseur(S), [0, 0.03, 0]);
  put('57', electronique(S), [0, -0.05, 0]);
  put('34', ressortBornier(S), [0, -0.075, 0]);
  // Boîtier.
  put('35', demiCoque(1), [0, 0, 0.09]);
  put('49', demiCoque(-1), [0, 0, -0.09]);
  for (const cote of [1, -1]) for (const [x, y] of PATINS) put('25', patin(S, x, y, cote), [0, 0, cote * 0.055]);
  put('48', plaqueService(S), [0, 0, -0.13]);
  for (const [u, v] of VIS50) put('50', visCoque(S, u, v, 3, 16), [0, 0, -0.15]);
  put('62', visCoque(S, ...VIS62, 2.9, 19), [0, 0, -0.15]);
  put('37', agrafe(S), [0, 0, 0.14]);
  put('38', visAgrafe(S), [0, 0, 0.17]);

  // Vue de la photo P04 : de trois quarts avant, du côté du flanc gauche (+Z) ; coupe dans le plan de joint.
  return { view: { dir: [-0.75, 0.35, 1], section: { axis: 'z', pos: 0.5 } } };
}
