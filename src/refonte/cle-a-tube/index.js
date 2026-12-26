// Clé à tube « pleine prise » au carbure, grosseur N, refaite à neuf d'après la photo du client (P01), la planche de
// cotes (P02) et la fiche. Relevé : RELEVE.md. Demandes de François gardées : la coche du manche qui prend l'ergot de
// la mâchoire crochet, et les dents de carbure à l'intérieur des mâchoires.
//
// Repère de l'outil, en mm, clé en prise : origine au centre du tube, x vers le boulon des mâchoires (le manche part
// vers −x), y du côté du dos de la mâchoire de liaison, z le long du tube (tête du boulon côté +z). Modèle en mètres.
import * as THREE from 'three';
import { MM, hyp, RAD, borne, doux, pol, unir, couper, epaissir, disque, fuseau, demiPlan, secteur, polygone, conges, bruit, mailler, piece, filet, martelee } from '../_tubes/champ.js';
import { carbure, brasure, matiere } from '../_tubes/matieres.js';
import { poser } from '../_tubes/acier.js';
import { forge, boulonnerie } from './matiere.js';

export const refonte = {
  date: '2026-12-26',
  sources: 'photo du client (P01), planche de cotes (P02) et fiche',
};

// ------------------------------------------------------------------ cotes
/** Tube intérieur N : Ø 55,6 mm, alésage de 50. Les cotes exportées servent aussi au contrôle (mesures.js). */
export const TUBE = { d: 55.6, di: 50 };
export const R = TUBE.d / 2;
const RT = TUBE.di / 2, D = 12.7;
export const AXE_A = { x: -57.5, y: -13.5 }, AXE_B = { x: 48.5, y: 15.8 }; // axe du manche, boulon des mâchoires (P02 : à 59,1 et 51,0 mm du centre)
const A = [AXE_A.x, AXE_A.y], B = [AXE_B.x, AXE_B.y];
const EP = { crochet: 11, manche: 9.5, fourche: 11.5, liaison: 19.5 }; // demi-épaisseurs
/** Arcs de prise (degrés autour du tube), épaisseurs, retrait des joues ; ergot du crochet. */
export const LIAISON = { a: 34, de: 158, ep: 16, retrait: 1 };
export const CROCHET = { a: -141, de: 16, ep: 19, ergot: { large: 13, haut: 8 } };
const DOS = R + CROCHET.ep;
export const R_ERGOT = DOS + CROCHET.ergot.haut, PAS_ERGOT = CROCHET.ergot.large / (DOS + CROCHET.ergot.haut / 2) / RAD;
export const COCHE = { nez: 2.5, garde: 2.5, apres: 3.5 }; // jeu du nez et du tube (mm), jeux de la coche de part et d'autre de l'ergot (degrés)
export const CARBURE = { liaison: [136, 96, 56], crochet: [-8, -52, -96, -130], large: 10, long: 4.5, saillie: 0.9 };
export const MANCHE = { long: 450, trou: { duBout: 30 } };
export const OUVERT = 100, RELACHE = 18, LEVE = 24, JEU_RETOUR = 3, COURSE = 35;
/** Direction d'où la clé vient coiffer le tube (degrés). */
export const APPROCHE = 105;
const VIS = { long: 57.15, rondelle: 2.5, ecrou: 11.1 };

// ------------------------------------------------------------------ champs (mm)
const percer = (d, x, y, c, r = D / 2 + 0.3) => couper(d, -disque(x, y, c, r), 0.8);
/** Forge : grandes ondes, peau un peu bosselée. Jamais sur les faces qui portent (prise, coche, ergot). */
const coups = (x, y, z) => 0.55 * (bruit(x, y, z, 26) - 0.5) + 0.3 * (bruit(x + 70, y, z, 11) - 0.5);

/** Repère 3 : mâchoire crochet fermée. */
export function fCrochet(x, y, z) {
  const r = hyp(x, y);
  let d = unir(secteur(x, y, R - 2, DOS, CROCHET.a, CROCHET.de), disque(x, y, B, 13), 6);
  d = unir(d, secteur(x, y, DOS - 5, R_ERGOT, CROCHET.a, CROCHET.a + PAS_ERGOT), 2.2);
  // Dos de forge ; l'ergot et la face de prise restent à la cote.
  const a = Math.atan2(y, x) / RAD;
  if (Math.abs(d) < 6) d += coups(x, y, z) * doux(R + 5, R + 13, r) * doux(CROCHET.a + PAS_ERGOT + 3, CROCHET.a + PAS_ERGOT + 12, a > 170 ? a - 360 : a);
  d = couper(d, R - r, 0);
  // Du côté du boulon, rien ne dépasse la droite boulon–centre : la mâchoire s'écarte du tube dès qu'elle s'ouvre.
  d = couper(d, Math.min(demiPlan(x, y, B, [0, 0]), R + 5 - r), 0.8);
  // Nez du bout cassé, côté tube.
  d = couper(d, -disque(x, y, pol(R - 1, CROCHET.a), 3), 1);
  return percer(epaissir(d, z, EP.crochet, 1.9), x, y, B);
}

/** Sabot de la mâchoire de liaison, dans son plan : il porte sur le tube. */
export const fSabot = (x, y) => Math.max(secteur(x, y, R - 2, R + LIAISON.ep, LIAISON.a, LIAISON.de), R - hyp(x, y));
/** Repère 2 : mâchoire de liaison ; deux joues, le sabot entre elles. */
const pJ = pol(R + 1, 160), pJ2 = [A[0] + 13 * Math.sin(33 * RAD), A[1] - 13 * Math.cos(33 * RAD)];
export function fLiaison(x, y, z) {
  const r = hyp(x, y), a = Math.atan2(y, x) / RAD;
  // Joue : enveloppe de l'œil de l'axe et du dos, au-dessus de la droite qui va du sabot à l'œil.
  let bras = Math.max(fuseau(x, y, A, 13, [0, 0], R + 16.4), demiPlan(x, y, pJ2, pJ));
  bras = Math.max(bras, demiPlan(x, y, [0, 0], pol(1, 44)));
  bras = unir(bras, disque(x, y, A, 13), 3);
  let joue = unir(bras, secteur(x, y, R - 2, R + 16.4, 40, 110));
  joue = unir(joue, fuseau(x, y, B, 13, pol(R + 9.5, 45), 7), 4);
  if (Math.abs(joue) < 6) joue += coups(x, y, z) * doux(R + 5, R + 13, r);
  joue = couper(joue, R + LIAISON.retrait - r, 0);
  const sabot = fSabot(x, y);
  let d = epaissir(joue, z, EP.liaison, 1.8);
  // Fourche : le jour entre les joues, partout où le sabot n'est pas.
  d = couper(d, Math.min(EP.fourche - Math.abs(z), sabot), 2.2);
  d = unir(d, epaissir(sabot, z, EP.fourche + 1, 1.2), 2.2);
  return a > 70 || a < -90 ? percer(d, x, y, A) : percer(d, x, y, B);
}

/** Repère 1 : manche. Contour de la tête relevé sur P02 ; la coche, concentrique au tube, coiffe l'ergot sans jeu. */
const COCHE0 = CROCHET.a - COCHE.garde, COCHE1 = CROCHET.a + PAS_ERGOT + COCHE.apres;
const fond = (n, a0, a1, r) => Array.from({ length: n + 1 }, (_, i) => pol(r, a0 + ((a1 - a0) * i) / n));
const X1 = A[0] - MANCHE.long, TETE = polygone([
  ...conges([[-190, -5.2], [-74, -4.8, 9], [-62, -0.4, 9], [-35.4, 1.5, 3], [-32.2, 1.5, 1.5], [-29.6, -1.3, 1.5], [-28, -9.4, 3], [-43.2, -31.4, 1.5]]),
  ...fond(8, COCHE0, COCHE1, R_ERGOT - 0.6),
  ...conges([[-27.4, -42.3, 1.8], [-23, -43.6, 2.5], [-20.6, -48.4, 2], [-23.6, -56.4, 2.5], [-28.4, -56.9, 4], [-44, -48.2, 12], [-62, -43.8, 24], [-86, -41.2, 30], [-190, -40.7]]),
]);
const AXE_Y = -22.9;
const demi = (x) => 15.5 + (2.4 * (x - X1)) / 390;
export const fManche = (x, y, z) => {
  const u = x - X1, w = Math.abs(y - AXE_Y), q = doux(-122, -88, x);
  // Corps à bout rond, fondu dans la tête : aucun ressaut à la naissance.
  let d = 0;
  if (q < 1) d = (1 - q) * (u < 15.5 ? hyp(u - 15.5, w) - demi(X1 + 15.5) : w - demi(x));
  if (q > 0) d += q * TETE(x, y);
  if (x < -66 && Math.abs(d) < 6) d += coups(x, y, z) * doux(-66, -80, x);
  if (x > -70) d = Math.max(d, R + COCHE.nez - hyp(x, y), y < -20 ? -secteur(x, y, R_ERGOT - 3, R_ERGOT, COCHE0, COCHE1) : -99);
  // Arêtes rabattues à la forge, polies par la main (photo du client).
  let v = epaissir(d, z, EP.manche, 2.1);
  // Creux des deux faces : âme de 8 mm, bout d'équerre vers le trou, bout oblique vers la tête (P02), flancs en dépouille.
  const c0 = X1 + 52, c1 = A[0] - 46 - 9 * borne((AXE_Y + 14 - y) / 28);
  if (x < A[0] - 38 && x > c0 - 8) {
    const g = 4, qx = Math.max(c0 - x, (x - c1) * 0.95) + g, qy = w - (demi(x) - 4.5) + g;
    const p = Math.min(Math.max(qx, qy), 0) + hyp(Math.max(qx, 0), Math.max(qy, 0)) - g;
    const pente = p + (EP.manche - Math.abs(z)) * 0.3;
    v = couper(v, -couper(pente * 0.95, 4 + 0.35 * (bruit(x, y, 1, 15) - 0.5) - Math.abs(z), 2.2), 1);
  }
  // Trois marques de service, toutes différentes : une entaille sur l'arête, un méplat de marteau, une éraflure en biais.
  if (x < -100) {
    v = couper(v, 1.9 - hyp((x + 171) * 1.5, y + 4.6, (z - 10.4) * 0.8), 0.6);
    v = couper(v, 15 - hyp(x + 322, y + 54.6, z - 2), 0.5);
    const t = borne((x + 131) * 0.86 + (z + 1) * 0.5, -5, 5); v = couper(v, 1.5 - hyp(x + 131 - 0.86 * t, y + 42.6, z + 1 - 0.5 * t), 0.4);
  }
  if (u < 70) { const t = borne(u, 21, 39); v = couper(v, -(hyp(u - t, y - AXE_Y) - 5), 0.9); }
  // Pion rond sur la face du côté de l'écrou, sous l'axe (photo du client).
  if (x > -100) v = unir(v, epaissir(disque(x, y, PION, 4), z + EP.manche + 1.2, 2.6, 1.2), 0.6);
  return x > -80 ? percer(v, x, y, A) : v;
};

// ------------------------------------------------------------------ surface : où l'on frotte, où le gras, la rouille et la terre restent (matiere.js)
const BLANC = [1, 1, 1];
/** Face de prise frottée par les tubes, sauf au pied des dents. */
const prise = (dents) => ({ p, n }) => {
  const r = hyp(p[0], p[1]), a = Math.atan2(p[1], p[0]) / RAD;
  let k = doux(R + 1.6, R + 0.3, r) * doux(0.7, 0.9, -(p[0] * n[0] + p[1] * n[1]) / r) * (0.4 + 0.4 * bruit(p[0], p[1], p[2] / 6, 2.5));
  for (const t of dents) k *= 1 - doux(9, 5, Math.abs(a - t) * RAD * R) * doux(R + 2, R + 0.5, r);
  return [...BLANC, k];
};
/** Coche polie par l'ergot ; bout du manche poli par la main ; pion rond, d'acier plus clair (photo du client). */
const PION = [A[0] - 25, A[1] - 5];
const corps = ({ p }) => [...BLANC, p[2] < -EP.manche - 0.3 && hyp(p[0] - PION[0], p[1] - PION[1]) < 4.3 ? 1 : Math.max(p[0] > -46 ? 0.8 * doux(1.4, 0.3, Math.abs(hyp(p[0], p[1]) - R_ERGOT)) : 0, 0.42 * doux(-330, -470, p[0]) * (Math.abs(p[2]) > 5 ? 1 : 0.4))];
const pres = (p, x, y, r) => doux(r, r * 0.35, hyp(p[0] - x, p[1] - y));
/** Gras, rouille, terre, peinture bleue (0 à 1) de chaque pièce. */
const lieuManche = (p) => {
  const [x, y, z] = p, w = Math.abs(y - AXE_Y), c1 = A[0] - 46 - 9 * borne((AXE_Y + 14 - y) / 28);
  const creux = doux(1.5, -2, Math.max(X1 + 52 - x, x - c1, w - demi(x) + 4.5)) * doux(9.2, 6.8, Math.abs(z));
  const u = x - X1, trou = u < 60 && Math.abs(z) < 9 ? doux(7, 5.6, hyp(u - borne(u, 21, 39), y - AXE_Y)) : 0;
  return [Math.max(creux, trou, Math.abs(z) > 8 ? 0.85 * doux(19, 13, hyp(x - A[0], y - A[1])) : 0),
    0.26 + 0.7 * Math.max(pres(p, -38, 0, 24), 0.7 * pres(p, -262, -39, 46), 0.75 * pres(p, X1 + 78, -20, 40), 0.6 * pres(p, -26, -54, 16)),
    0.22 + 0.5 * doux(-290, -110, x) + 0.35 * creux, 0];
};
const lieuLiaison = (p, n) => {
  const [x, y, z] = p, dedans = n[2] * z < -0.3 && Math.abs(z) < EP.fourche + 0.8 ? 1 : 0;
  return [dedans, 0.28 + 0.6 * Math.max(pres(p, B[0] + 6, B[1] + 8, 20), 0.8 * pres(p, -20, 40, 26)), dedans ? 0.2 : 0.55, z > EP.fourche && n[1] > 0.25 ? doux(-66, -56, x) * doux(-20, -34, x) : 0];
};
const lieuCrochet = (p) => [Math.abs(p[2]) > 9 ? 0.85 * doux(17, 12.5, hyp(p[0] - B[0], p[1] - B[1])) : 0, 0.28 + 0.6 * Math.max(pres(p, 34, -34, 30), 0.7 * pres(p, -38, -40, 20)), 0.5, 0];
const lieuAxe = () => [0.1, 0.36, 0.35, 0];

// ------------------------------------------------------------------ pièces
const crochet = () => piece('cle-crochet', () => poser(mailler(fCrochet, [-46, -56, -11], [63, 30, 11], 1.45, prise(CARBURE.crochet)), 'aLieu', 4, lieuCrochet), forge());
const liaison = () => piece('cle-liaison', () => poser(mailler(fLiaison, [-72, -28, -19.5], [63, 47, 19.5], [1.35, 1.35, 1.2], prise(CARBURE.liaison)), 'aLieu', 4, lieuLiaison), forge());
const manche = () => piece('cle-manche', () => poser(mailler(fManche, [X1, -58, -13.5], [-18, 4, 9.5], [1.7, 1.15, 1.15], corps), 'aLieu', 4, lieuManche), forge('manche'));

/** Repère 8 : plaquette de carbure, coins ébréchés, dans son bain de brasure débordant (angle a d'une face de prise, n° i). */
const dedansR = (x, z, l, h, r) => { const a = Math.abs(x) - l / 2 + r, b = Math.abs(z) - h / 2 + r; return Math.min(Math.max(a, b), 0) + hyp(Math.max(a, 0), Math.max(b, 0)) - r; };
const blanc = () => [1, 1, 1];
const plaquette = () => piece('cle-carbure', () => mailler((x, y, z) => {
  const l = CARBURE.long, h = CARBURE.large, t = 0.35 * Math.max(0, bruit(x + 5, y, z, 1.3) - 0.62) * 4;
  return epaissir(dedansR(x, z, l - 0.35 * doux(0.4, 1.6, -y), h - 0.35 * doux(0.4, 1.6, -y), 0.5) + t, y, 1.6, 0.25);
}, [-CARBURE.long / 2, -1.6, -CARBURE.large / 2], [CARBURE.long / 2, 1.6, CARBURE.large / 2], [0.5, 0.42, 0.7], blanc), carbure());
/** Brasure : bourrelet qui remonte contre la plaquette et s'étale sur la mâchoire, au bord irrégulier. */
const bain = (v) => piece(`cle-brasure-${v}`, () => mailler((x, y, z) => {
  const d = dedansR(x, z, CARBURE.long, CARBURE.large, 0.6), bord = 1.15 + 1.5 * bruit(x + 31 * v, 2, z, 2.6);
  return Math.max(-y - 0.62 * borne(1 - d / bord) ** 1.4 + 0.12 * (bruit(x, v * 9, z, 1.1) - 0.5) + 0.02, d - bord, y - 1) * 0.75;
}, [-5, -1.1, -7.8], [5, 1, 7.8], [0.62, 0.4, 0.75], blanc), brasure());
function dent(a, i) {
  const g = new THREE.Group(), c = new THREE.Group(), b = bain(i % 2), k = plaquette(), p = pol(R, a);
  k.position.y = (1.6 - CARBURE.saillie) * MM;
  k.rotation.y = i % 3 === 1 ? Math.PI : 0; c.rotation.y = (bruit(i * 3.1, 1, 1) - 0.5) * 0.12; b.rotation.y = i > 3 ? Math.PI : 0;
  c.add(b, k); g.add(c);
  g.position.set(p[0] * MM, p[1] * MM, 0);
  g.rotation.z = (a - 90) * RAD;
  return g;
}

/** Repère 4 : axe en bouton à épaulement (côté +z, photo du client) : collet contre la joue, gorge, tête plate usée ; bout maté de l'autre côté. */
function axe() {
  const h = EP.liaison, bosse = Array.from({ length: 9 }, (_, i) => { const t = 1 - i / 8; return [8.3 * t, h + 0.5 + 2.4 * (1 - t ** 2.6) ** 0.6, i ? 0.3 * Math.exp(-((t - 0.8) ** 2) * 14) : 0.1, i ? 0 : 0.7]; });
  const m = piece('cle-axe', () => poser(martelee([
    ...bosse.map(([r, z, ...q]) => [r, -z, ...q]).reverse(), [8.2, -h - 0.05, 0, 0.9], [D / 2, -h + 0.1, 0, 0.9], [D / 2, h - 0.1, 0, 0.9],
    [10.4, h + 0.02, 0, 1], [10.6, h + 0.3, 0.1, 0.7], [10.6, h + 2, 0.35, 0.05], [10.2, h + 2.55, 0.7, 0], [9.5, h + 2.8, 0.25, 0.2],
    [8.2, h + 2.85, 0, 1], [8.1, h + 3.2, 0, 1], [8.3, h + 3.7, 0.05, 0.6], [9, h + 3.95, 0.3, 0.1], [9.2, h + 4.4, 0.45, 0], [9.2, h + 6.3, 0.5, 0], [8.9, h + 7, 0.95, 0], [8.2, h + 7.45, 0.85, 0],
    [7, h + 7.7, 0.35, 0], [5, h + 7.85, 0.12, 0], [2.5, h + 7.92, 0.05, 0], [0, h + 7.94, 0, 0],
  ], 48, (a, r, z) => (Math.abs(z) > h ? r * (0.01 * Math.sin(2 * a + 1) + 0.007 * Math.sin(5 * a)) * (z < 0 ? 2.4 : 1) : 0)), 'aLieu', 4, lieuAxe), forge());
  m.position.set(A[0] * MM, A[1] * MM, 0);
  return new THREE.Group().add(m);
}
const enB = (z) => [B[0] * MM, B[1] * MM, z * MM];
/** Repères 5, 6, 7 : boulon de 1/2 po à 13 filets au pouce (tête côté +z), rondelle, écrou. */
function boulon(S) {
  const g = new THREE.Group(), z = EP.liaison + VIS.rondelle, l = 40;
  g.add(S.bolt(D * MM, l * MM, boulonnerie(), { axis: 'z', pos: enB(z) }));
  const f = piece('cle-filet', () => filet(D / 2, 25.4 / 13, z - VIS.long, z - l + 0.5), boulonnerie());
  f.position.set(B[0] * MM, B[1] * MM, 0);
  g.add(f);
  return g;
}

function tube(S) {
  const g = new THREE.Group(), l = 260 * MM, m = matiere('tubes-tube', 0xb9bbbb, 0.95, 0.33, 'machined', { env: 1.9 });
  g.add(S.shell(R * MM, RT * MM, l, m, { axis: 'z', seg: 72 }));
  // Trait jaune : repère pour voir tourner le tube.
  const t = new THREE.Group(), j = matiere('tubes-trait', 0xe2b413, 0, 0.6, 'paint');
  const a = new THREE.Mesh(new THREE.CylinderGeometry((R + 0.25) * MM, (R + 0.25) * MM, l - 0.03, 6, 1, true, Math.PI / 2 - 0.09, 0.18), j);
  a.rotation.x = Math.PI / 2;
  const b = S.box((R - RT + 0.3) * MM, 5 * MM, 0.5 * MM, j); b.position.set(((R + RT) / 2) * MM, 0, l / 2);
  t.add(a, b); t.traverse((o) => { o.userData.noEdges = true; });
  t.rotation.z = -150 * RAD;
  g.add(t);
  return g;
}

// ------------------------------------------------------------------ montage
const COUCHE = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(1, 0, 0), new THREE.Vector3(0, 0, -1), new THREE.Vector3(0, 1, 0)));
const tourner = ([x, y], a) => [x * Math.cos(a * RAD) - y * Math.sin(a * RAD), x * Math.sin(a * RAD) + y * Math.cos(a * RAD)];

/** Pose toutes les pièces, plan médian à `haut` mm du sol ; rend poser({ phi, psi, tour, recul }) (degrés, mm). */
function monter(api, haut, eclate) {
  const S = api.S, mob = [];
  const put = (ref, obj, ecl, suit = '', opts = {}) => {
    const pose = S.group(obj), cle = S.group(pose), g = S.group(cle);
    g.quaternion.copy(COUCHE); g.position.y = haut * MM;
    mob.push({ g, cle, pose, suit });
    api.part(ref, g, eclate ? ecl : [0, 0, 0], opts);
  };
  const EC = [0.075, 0, 0.03];
  put('1', manche(), [-0.09, 0, 0.012], 'manche');
  put('2', liaison(), [0, 0, 0]);
  put('3', crochet(), EC, 'crochet');
  put('4', axe(), [0, 0.085, 0]);
  put('5', boulon(S), [0, 0.12, 0]);
  put('6', S.washer(13.5 * MM, 6.9 * MM, VIS.rondelle * MM, boulonnerie(), { axis: 'z', pos: enB(EP.liaison + VIS.rondelle / 2) }), [0, 0.075, 0]);
  put('7', S.nut(19.05 * MM, VIS.ecrou * MM, boulonnerie(), { axis: 'z', pos: enB(-EP.liaison - VIS.ecrou / 2) }), [0, -0.035, 0.07]);
  // En vue éclatée, chaque dent sort de sa cuvette vers le centre de sa mâchoire.
  CARBURE.liaison.forEach((a, i) => { const d = pol(-24, a); put('8', dent(a, i), [d[0] * MM, 0, -d[1] * MM], '', { noLabel: i > 0 }); });
  CARBURE.crochet.forEach((a, i) => { const d = pol(-24, a + OUVERT); put('8', dent(a, i + 3), [EC[0] + d[0] * MM, 0, EC[2] - d[1] * MM], 'crochet', { noLabel: true }); });
  const autour = (o, c, a) => { const q = tourner(c, a); o.rotation.z = a * RAD; o.position.set((c[0] - q[0]) * MM, (c[1] - q[1]) * MM, 0); };
  return ({ phi = 0, psi = 0, tour = 0, recul = 0 }) => {
    const d = pol(recul, APPROCHE);
    for (const { g, cle, pose, suit } of mob) {
      // La bulle de repère que la visionneuse a posée sur la pièce suit désormais son mouvement.
      const bulles = g.children.filter((c) => c.isCSS2DObject);
      if (bulles.length) { g.updateWorldMatrix(true, true); bulles.forEach((c) => pose.attach(c)); }
      if (suit === 'manche') autour(pose, A, -psi);
      if (suit === 'crochet') autour(pose, B, phi);
      cle.rotation.z = tour * RAD;
      cle.position.set(d[0] * MM, d[1] * MM, 0);
    }
  };
}

/** P01 : la clé à plat, mâchoire crochet ouverte. */
function P01(api) {
  monter(api, VIS.long - EP.liaison - VIS.rondelle + 1, true)({ phi: OUVERT });
  return { view: { dir: [0.25, 1, 0.8], section: { axis: 'y', pos: 0.5 } } };
}

export const STEPS = [
  { label: 'Départ', title: 'Clé ouverte, à côté du tube', text: 'La mâchoire crochet est ouverte en grand (100° autour de son boulon) et le manche relevé de 24° : la coche de sa tête est hors du chemin du tube et de l\'ergot.' },
  { title: 'Coiffer le tube', text: 'La clé vient de côté sur le tube, jusqu\'à ce que le sabot de la mâchoire de liaison porte sur lui. Mâchoire ouverte et manche relevé, rien n\'accroche le tube.' },
  { title: 'Refermer la mâchoire crochet', text: 'La mâchoire crochet tourne sur son boulon et vient épouser le tube : avec la mâchoire de liaison, elle l\'enveloppe sur 281°. C\'est la « pleine prise » : l\'effort se répartit sur tout le tour, sans écraser le tube mince. L\'ergot de son bout se présente devant la coche du manche.' },
  { title: 'Appuyer sur le manche : la coche prend l\'ergot, la clé serre', text: 'Le manche pivote sur son axe et la coche de sa tête vient coiffer l\'ergot de la mâchoire crochet. Son fond presse l\'ergot droit sur le tube, à 33 mm de l\'axe pour un manche de 450 mm : l\'effort de la main est multiplié par 13 environ. Les deux mâchoires serrent le tube sur tout son tour, les dents de carbure mordent, et le tube tourne avec la clé (trait jaune).' },
  { title: 'Ramener le manche : la clé glisse', text: 'Dans l\'autre sens, le manche pivote d\'abord sur son axe : la coche quitte l\'ergot (18° suffisent), la mâchoire crochet prend du jeu et la clé glisse autour du tube, qui ne bouge pas. Pas besoin d\'enlever la clé pour reprendre sa course.' },
  { title: 'Reprendre : deuxième course', text: 'On appuie de nouveau : la coche reprend l\'ergot, les mâchoires se resserrent et le tube avance d\'une autre course. Pour visser au lieu de dévisser, on retourne la clé : elle ne serre que dans un sens.' },
];

/** Position des pièces quand l'étape i + 1 est avancée de k[i] (0 à 1) : angles en degrés, recul en mm. */
export function etat([k1, k2, k3, k4, k5]) {
  const phi = OUVERT * (1 - doux(0, 1, k2)) + JEU_RETOUR * (doux(0.18, 0.3, k4) - doux(0, 0.12, k5));
  const psi = LEVE * (1 - doux(0, 0.3, k3)) + RELACHE * (doux(0, 0.2, k4) - doux(0.12, 0.3, k5));
  const c3 = doux(0.3, 1, k3), c5 = doux(0.3, 1, k5);
  return { phi, psi, tour: COURSE * (c3 - doux(0.3, 1, k4) + c5), recul: 115 * (1 - doux(0, 1, k1)), tube: COURSE * (c3 + c5) };
}

/** P02 : la clé sur un tronçon de tube debout, animée en cinq temps. */
function P02(api) {
  const S = api.S, haut = 205, poser = monter(api, haut, false);
  const t = tube(S), pied = S.group(t);
  pied.quaternion.copy(COUCHE); pied.position.y = 0.13;
  api.part('9', pied, [0, 0, 0]);
  const k = [0, 0, 0, 0, 0], maj = () => { const e = etat(k); poser(e); t.rotation.z = e.tube * RAD; };
  k.forEach((_, i) => {
    const g = S.group();
    g.userData.stepAnim = { step: i + 1, delay: 300, dur: i < 2 ? 2200 : 3600, update: (v) => { k[i] = v; maj(); } };
    api.add(g);
  });
  maj();
  const tgt = [-0.07, haut * MM, 0.045], cam = { pos: [-0.1, haut * MM + 0.4, 0.245], tgt };
  return { view: { dir: [-0.1, 1, 0.7], steps: STEPS.map((s) => ({ ...s, cam })), stepsAuto: true } };
}

export default { P01, P02 };
