// Clé à tube « pleine prise » au carbure, grosseur N, refaite à neuf d'après la photo du client (P01), la planche de
// cotes (P02) et la fiche. Relevé : RELEVE.md. Demandes de François gardées : la coche du manche qui prend l'ergot de
// la mâchoire crochet, et les dents de carbure à l'intérieur des mâchoires.
//
// Repère de l'outil, en mm, clé en prise : origine au centre du tube, x vers le boulon des mâchoires (le manche part
// vers −x), y du côté du dos de la mâchoire de liaison, z le long du tube (tête du boulon côté +z). Modèle en mètres.
import * as THREE from 'three';
import { MM, RAD, borne, doux, pol, unir, couper, epaissir, disque, fuseau, demiPlan, secteur, polygone, conges, bruit, mailler, piece, filet } from '../_tubes/champ.js';
import { forge, visserie, carbure, brasure, matiere } from '../_tubes/matieres.js';

export const refonte = {
  date: '2026-12-22',
  sources: 'photo du client (P01), planche de cotes (P02) et fiche',
};

// ------------------------------------------------------------------ cotes
const R = 27.8, RT = 25; // tube intérieur N : Ø 55,6 mm, alésage de 50
const A = [-57.5, -13.5], B = [48.5, 15.8]; // axe du manche, boulon des mâchoires (P02 : à 59,1 et 51,0 mm du centre)
const EP = { crochet: 11, manche: 9.5, fourche: 11.5, liaison: 19.5 }; // demi-épaisseurs
const DOS = R + 19, ERGOT = DOS + 8, D = 12.7;
const DENTS = { liaison: [136, 96, 56], crochet: [-8, -52, -96, -130] };
const OUVERT = 100, RELACHE = 18, LEVE = 24, JEU_RETOUR = 3, COURSE = 35;
const VIS = { long: 57.15, rondelle: 2.5, ecrou: 11.1 };

// ------------------------------------------------------------------ champs (mm)
const percer = (d, x, y, c, r = D / 2 + 0.3) => couper(d, -disque(x, y, c, r), 0.8);

/** Repère 3 : mâchoire crochet fermée. */
export function fCrochet(x, y, z) {
  const r = Math.hypot(x, y);
  let d = unir(secteur(x, y, R - 2, DOS, -141, 14), disque(x, y, B, 13), 7);
  d = unir(d, secteur(x, y, DOS - 5, ERGOT, -141, -127.4), 2.5);
  d = couper(d, R - r, 0);
  // Nez du bout cassé, côté tube.
  d = couper(d, -disque(x, y, pol(R - 1, -141), 3), 1.5);
  return percer(epaissir(d, z, EP.crochet, 2.4), x, y, B);
}

/** Repère 2 : mâchoire de liaison ; deux joues, un sabot entre elles. */
const pJ = pol(R + 1, 160), pJ2 = [A[0] + 13 * Math.sin(33 * RAD), A[1] - 13 * Math.cos(33 * RAD)];
export function fLiaison(x, y, z) {
  const r = Math.hypot(x, y), a = Math.atan2(y, x) / RAD;
  // Joue : enveloppe de l'œil de l'axe et du dos, au-dessus de la droite qui va du sabot à l'œil.
  let bras = Math.max(fuseau(x, y, A, 13, [0, 0], R + 16.4), demiPlan(x, y, pJ2, pJ));
  bras = Math.max(bras, demiPlan(x, y, [0, 0], pol(1, 44)));
  bras = unir(bras, disque(x, y, A, 13), 3);
  let joue = unir(bras, secteur(x, y, R - 2, R + 16.4, 40, 110));
  joue = unir(joue, fuseau(x, y, B, 13, pol(R + 9.5, 45), 7), 4);
  joue = couper(joue, R + 1 - r, 0);
  const sabot = Math.max(secteur(x, y, R - 2, R + 16, 34, 158), R - r);
  let d = epaissir(joue, z, EP.liaison, 2.2);
  // Fourche : le jour entre les joues, partout où le sabot n'est pas.
  d = couper(d, Math.min(EP.fourche - Math.abs(z), sabot), 2.6);
  d = unir(d, epaissir(sabot, z, EP.fourche + 1, 1.2), 2.6);
  return a > 70 || a < -90 ? percer(d, x, y, A) : percer(d, x, y, B);
}

/** Repère 1 : manche. Contour de la tête relevé sur P02, coche concentrique au tube (elle coiffe l'ergot). */
const fond = (n, a0, a1, r) => Array.from({ length: n + 1 }, (_, i) => pol(r, a0 + ((a1 - a0) * i) / n));
const X1 = A[0] - 450, TETE = polygone([
  ...conges([[-130, -5], [-71, -5, 6], [-62, -0.4, 5], [-35.6, 1.4, 3], [-31.4, 0.4, 2.5], [-30.5, -9.5, 5], [-43.2, -31.4, 1.5]]),
  ...fond(8, -143, -123.8, ERGOT + 0.15),
  ...conges([[-28, -42.6, 1.8], [-23, -43.6, 2.5], [-20.6, -48.4, 2], [-23.6, -56.4, 2.5], [-28.4, -56.9, 4], [-44, -47.5, 8], [-70, -42.6, 20], [-130, -40.8]]),
]);
const AXE_Y = -22.9;
const demi = (x) => 15.5 + (2.4 * (x - X1)) / 390;
export const fManche = (x, y, z) => {
  const u = x - X1, w = Math.abs(y - AXE_Y);
  let d;
  if (x < -100) { // corps, bout rond
    const r = demi(X1 + 15.5);
    d = u < 15.5 ? Math.hypot(u - 15.5, w) - r : w - demi(x);
  } else d = TETE(x, y);
  // Arêtes rondes du corps (forge), plus vives à la tête, dressée à la fraise.
  let v = epaissir(d, z, EP.manche, 3.2 - 1.2 * doux(-110, -75, x));
  // Creux des deux faces : âme de 8 mm, bouts ronds, flancs en dépouille, congés au fond.
  const c0 = X1 + 52, c1 = A[0] - 44, m = (c0 + c1) / 2, l = (c1 - c0) / 2;
  if (x < c1 + 8) {
    const g = 11, qx = Math.abs(x - m) - l + g, qy = w - (demi(x) - 5) + g;
    const p = Math.min(Math.max(qx, qy), 0) + Math.hypot(Math.max(qx, 0), Math.max(qy, 0)) - g;
    const pente = p + (EP.manche - Math.abs(z)) * 0.32;
    v = couper(v, -couper(pente * 0.95, 4 - Math.abs(z), 3), 1.6);
  }
  if (u < 70) { const t = borne(u, 21, 39); v = couper(v, -(Math.hypot(u - t, y - AXE_Y) - 5), 1.4); }
  // Pion rond sur la face du côté de l'écrou, sous l'axe (photo du client).
  if (x > -100) v = unir(v, epaissir(disque(x, y, [A[0] - 25, A[1] - 5], 4), z + EP.manche + 1.2, 2.6, 1.2), 0.6);
  return x > -80 ? percer(v, x, y, A) : v;
};

// ------------------------------------------------------------------ teintes : bruni gras, arêtes et prises claires
const brun = (p, vif, creux) => {
  const g = bruit(p[0], p[1], p[2], 17), h = bruit(p[0] + 90, p[1], p[2], 5), q = bruit(p[0], p[1] + 50, p[2], 60);
  const l = 0.62 + 0.42 * g * h + 0.2 * (q - 0.5), arete = doux(0.18, 0.75, vif * (0.5 + 0.9 * h)) * 0.95;
  const sale = borne(creux * 0.75), roux = doux(0.5, 0.8, g * 0.6 + q * 0.4) * (1 - arete);
  const v = (l + arete) * (1 - 0.55 * sale);
  return [v * (1 + 0.1 * roux), v * (1 - 0.06 * roux), v * (1 - 0.22 * roux)];
};
const prise = ({ p, n, vif, creux }) => {
  const c = brun(p, vif, creux), r = Math.hypot(p[0], p[1]);
  const k = doux(R + 1.6, R + 0.3, r) * doux(0.7, 0.9, -(p[0] * n[0] + p[1] * n[1]) / r) * (0.75 + 0.5 * bruit(p[0], p[1], p[2] / 6, 2));
  return c.map((v, i) => v + ([1.45, 1.43, 1.4][i] - v) * borne(k));
};
const corps = ({ p, vif, creux }) => {
  const c = brun(p, vif, creux);
  // Coche polie par l'ergot ; prise du manche frottée par les mains.
  const k = Math.max(doux(1.2, 0.2, Math.abs(Math.hypot(p[0], p[1]) - ERGOT)) * (p[0] > -46 ? 0.8 : 0), 0.28 * doux(-300, -460, p[0]) * (Math.abs(p[2]) > 5 ? 1 : 0));
  return c.map((v) => v + (1.35 - v) * k);
};

// ------------------------------------------------------------------ pièces
const crochet = () => piece('cle-crochet', () => mailler(fCrochet, [-46, -56, -11], [63, 30, 11], 1.45, prise), forge());
const liaison = () => piece('cle-liaison', () => mailler(fLiaison, [-72, -28, -19.5], [63, 47, 19.5], [1.35, 1.35, 1.2], prise), forge());
function manche() {
  const g = new THREE.Group();
  g.add(piece('cle-manche', () => mailler(fManche, [X1, -58, -13.5], [-18, 3, 9.5], [1.95, 1.4, 1.3], corps), forge()));
  return g;
}

/** Repère 8 : plaquette de carbure et son bain de brasure, à l'angle a d'une face de prise. */
const arrondie = (cle, l, h, e, r, m) => piece(cle, () => mailler((x, y, z) => epaissir(Math.max(Math.abs(x) - l / 2, Math.abs(z) - h / 2), y, e, r), [-l / 2, -e, -h / 2], [l / 2, e, h / 2], [0.55, 0.45, 0.8]), m);
function dent(a) {
  const g = new THREE.Group(), b = arrondie('cle-brasure', 6.3, 12.2, 0.75, 0.5, brasure()), c = arrondie('cle-carbure', 4.5, 10, 1.6, 0.4, carbure());
  b.position.y = 0.42 * MM; c.position.y = 0.7 * MM;
  g.add(b, c);
  const p = pol(R, a);
  g.position.set(p[0] * MM, p[1] * MM, 0);
  g.rotation.z = (a - 90) * RAD;
  return g;
}

/** Repère 4 : axe à tête ronde (côté +z), bout maté sur une collerette. */
function axe(S) {
  const h = EP.liaison, m = visserie();
  const pr = [[0, -h - 4.2], [4.5, -h - 4], [7.2, -h - 2.6], [8.4, -h - 0.9], [8.4, -h - 0.05], [D / 2, -h - 0.05], [D / 2, h + 0.05], [12, h + 0.05], [12, h + 1.6], [11, h + 2.2], [11, h + 5.6], [10.3, h + 7], [8.6, h + 7.9], [5, h + 8.3], [0, h + 8.4]];
  return S.lathe(pr.map((p) => p.map((v) => v * MM)), m, { axis: 'z', seg: 56, pos: [A[0] * MM, A[1] * MM, 0] });
}
const enB = (z) => [B[0] * MM, B[1] * MM, z * MM];
/** Repères 5, 6, 7 : boulon de 1/2 po à 13 filets au pouce (tête côté +z), rondelle, écrou. */
function boulon(S) {
  const g = new THREE.Group(), z = EP.liaison + VIS.rondelle, l = 40;
  g.add(S.bolt(D * MM, l * MM, visserie(), { axis: 'z', pos: enB(z) }));
  const f = piece('cle-filet', () => filet(D / 2, 25.4 / 13, z - VIS.long, z - l + 0.5), visserie());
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
  put('4', axe(S), [0, 0.085, 0]);
  put('5', boulon(S), [0, 0.12, 0]);
  put('6', S.washer(13.5 * MM, 6.9 * MM, VIS.rondelle * MM, visserie(), { axis: 'z', pos: enB(EP.liaison + VIS.rondelle / 2) }), [0, 0.075, 0]);
  put('7', S.nut(19.05 * MM, VIS.ecrou * MM, visserie(), { axis: 'z', pos: enB(-EP.liaison - VIS.ecrou / 2) }), [0, -0.035, 0.07]);
  // En vue éclatée, chaque dent sort de sa cuvette vers le centre de sa mâchoire.
  DENTS.liaison.forEach((a, i) => { const d = pol(-24, a); put('8', dent(a), [d[0] * MM, 0, -d[1] * MM], '', { noLabel: i > 0 }); });
  DENTS.crochet.forEach((a) => { const d = pol(-24, a + OUVERT); put('8', dent(a), [EC[0] + d[0] * MM, 0, EC[2] - d[1] * MM], 'crochet', { noLabel: true }); });
  const autour = (o, c, a) => { const q = tourner(c, a); o.rotation.z = a * RAD; o.position.set((c[0] - q[0]) * MM, (c[1] - q[1]) * MM, 0); };
  return ({ phi = 0, psi = 0, tour = 0, recul = 0 }) => {
    const d = pol(recul, 105);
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
