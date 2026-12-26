// Boîtier de la visseuse : demi-coques moulées (surface implicite, voir ../_scies/coque.js), profil relevé sur la vue de
// côté cotée P03. Millimètres : X depuis l'avant du manchon, Y depuis l'axe de l'enclume, Z vers le flanc gauche (P03).
import {
  affiner, arrondir, boite, borne, courbe, croise, dans, decouper, extraire, fendre, fond, galbe, mailler, paroi, raffiner,
} from '../_scies/coque.js';

// Page P03 : 5,5 po (139,7 mm) entre 293 et 786 px ; axe à 361 px.
const K = 139.7 / 493;
export const px = (x, y, r) => [(x - 293) * K, (361 - y) * K, ...(r === undefined ? [] : [r])];
const X = (x) => (x - 293) * K, Y = (y) => (361 - y) * K;
export const poly = (pts, r = 0.8) => arrondir(pts.map((p) => px(...p)), r);
const parX = (pts, l = 1.5) => courbe(pts.map(([x, y]) => px(x, y)), l);
const parY = (pts, l = 0) => courbe(pts.map(([y, x]) => [Y(y), X(x)]).reverse(), l);

// ------------------------------------------------------------------ volumes
const HAUT = parX([[410, 262], [516, 259], [586, 258.5], [592, 256.5], [632, 256.5], [640, 258.5], [726, 259], [748, 262], [764, 270], [775, 281], [782, 300], [790, 330]]);
const BAS = parX([[410, 440], [500, 455], [600, 462], [700, 470], [751, 471], [766, 463], [777, 446], [784, 416], [790, 390]]);
const LARG = courbe([[30, 29.5], [70, 30.3], [110, 30], [125, 28.4], [133, 25.5], [138, 21], [141, 16]], 2.5);
const ENTREE = parY([[250, 517], [262, 516], [290, 489], [316, 466], [340, 464], [410, 463], [418, 461], [424, 440], [428, 380], [520, 380]]);
/** Rayon du nez (carter 54) le long de X. */
export const NEZ = [[X(338), 13.4], [X(339.5), 14.8], [X(343), 15.6], [X(360), 17.7], [X(436), 26.4], [X(446), 27.4], [X(462), 28.1], [X(516.5), 28.7]];

const RNEZ = courbe(NEZ);

const pAv = parY([[440, 500], [518, 512], [545, 515], [580, 508], [597, 501], [606, 520], [624, 538], [656, 553.6], [707, 570], [756, 586], [790, 592], [806, 592], [818, 586], [834, 566], [850, 556]], 2);
const pAr = parY([[440, 740], [470, 728], [482, 716], [502, 699], [526, 689], [551, 690], [599, 702], [659, 715.5], [707, 726], [756, 730.5], [804, 731], [820, 736], [840, 746]], 2.5);
const pLa = parY([[440, 24], [480, 19.5], [520, 17.5], [620, 17], [700, 17.4], [780, 18], [815, 20], [840, 24]].map(([y, l]) => [y, 293 + l / K]), 4);

function corps(x, y, z) {
  const h = HAUT(x), b = BAS(x);
  let c = galbe(y - (h + b) / 2, z, (h - b) / 2, LARG(x), 3.1);
  c = croise(croise(c, x - X(788.5), 4), X(462) - x, 0.5);
  return c;
}
function poignee(x, y, z) {
  const a = pAv(y), b = pAr(y);
  const c = galbe(x - (a + b) / 2, z, (b - a) / 2, pLa(y), 2.5);
  return croise(c, Math.max(y - Y(452), Y(842) - y), 4);
}
/** Menton rouge : porte la gâchette et la lampe. */
const lMen = courbe([[34, 9.5], [38, 13], [48, 18], [62, 22], [90, 23]], 2);
function menton(x, y, z) {
  const c = galbe(y - (Y(430) + Y(494)) / 2, z, (Y(430) - Y(494)) / 2, lMen(x), 3.4);
  return croise(c, Math.max(X(416) - x, x - X(640)), 1.4);
}
const PIED = { x0: X(470), x1: X(765), y0: Y(931), y1: Y(829), l: 30.5 };
function pied(x, y, z) {
  const av = PIED.x0 + (y < Y(848) ? (Y(848) - y) * 0.24 : 0);
  let c = boite(x - (av + PIED.x1) / 2, y - (PIED.y0 + PIED.y1) / 2, z, (PIED.x1 - av) / 2, (PIED.y1 - PIED.y0) / 2, PIED.l, 3.2);
  c = croise(c, (x - X(765) + (y - Y(845)) * 0.9) * 0.74, 9); // dos arrondi
  // Logement de la batterie M18 : ouvert vers l'avant et vers le bas.
  return croise(c, -boite(x - 60, y + 157, z, 62, 15, 25.5, 1.5), 1);
}
/** Volume plein, avec l'ouverture du nez. */
function plein(x, y, z) {
  const c = masse(x, y, z);
  // Le menton épouse le cône du carter d'engrenages, à 0,3 mm : raccord franc, sans jour (P03 et P04).
  return x > X(461) || y > -8 ? c : croise(c, RNEZ(borne(x, X(338), 63.4)) + 0.3 - Math.hypot(y, z), 0.4);
}
function masse(x, y, z) {
  let c = 1e3;
  if (y > -45) c = fond(corps(x, y, z), menton(x, y, z), 5);
  if (y < 0 && y > -145) c = fond(c, poignee(x, y, z), 7);
  if (y < -118) c = fond(c, pied(x, y, z), 9);
  return c;
}
export const coque = plein;
const PAS_STRIE = 4.25;
/** Phase des stries obliques de la poignée (tours), et distance au creux le plus proche (0 à 0,5 tour). */
const phase = (x, y) => (y + 0.3 * x) / PAS_STRIE;
const auCreux = (x, y) => { const u = phase(x, y); return Math.abs(u - Math.round(u)); };
/** Nervures larges, creux étroits ; elles s'effilent vers le cadre de la prise (P03). */
const stries = (x, y) => { const k = borne((PRISE(x, y) - 1) / 7); return -1.15 * k * k * (3 - 2 * k) * Math.exp(-((auCreux(x, y) / 0.15) ** 2)); };

// ------------------------------------------------------------------ régions (vue de côté)
const g2 = (p, r) => dans(poly(p, r));
const flanc = (f, m = 11) => (x, y, z) => Math.min(f(x, y), (Math.abs(z) - m) * 0.7);
const ROUGE = g2([[380, 530], [380, 400], [461, 400], [463, 416], [483, 437, 3], [732, 437, 3], [753, 474], [750, 500], [728, 482], [713, 457, 2], [624, 458, 3], [608, 489, 4], [629, 556, 3], [661, 586, 4], [687, 731, 2], [673, 748, 1], [665, 739], [632, 634, 4], [589, 599, 2], [559, 553, 2], [537, 560, 2], [522, 606, 2], [519, 620], [480, 620], [480, 505]]);
const PANNEAU = g2([[521, 297, 2], [648, 297, 2], [659, 309, 2], [626, 394, 3], [616, 401, 2], [505, 408, 2], [493, 396, 2], [493, 324, 2]]);
const GRILLE = g2([[691, 303, 2], [747, 303, 2], [756, 313, 2], [756, 383, 2], [737, 401, 2], [652, 406, 1.5], [647, 402, 1], [683, 313, 2]]);
const FENTES = [
  [[694, 327], [699, 315], [723, 315], [735, 327]], [[684, 350], [689, 338], [747, 337], [748, 349]], [[671, 374], [676, 362], [749, 361], [749, 373]], [[660, 398], [665, 386], [744, 383], [736, 395]],
  [[533, 300], [603, 300], [599, 308], [537, 308]], [[533, 403], [538, 396], [596, 392], [604, 397]],
].map((p) => dans(poly(p, 0.4)));
const dFentes = (x, y) => { let v = -50; for (const f of FENTES) v = Math.max(v, f(x, y)); return v; };
const PRISE = g2([[538, 632, 2], [570, 615, 3], [614, 643, 4], [647, 747, 3], [638, 792, 3], [596, 822, 2], [560, 822], [520, 640]]);
const PIED_ROUGE = g2([[450, 820], [491, 820], [492, 848, 1], [507, 909, 2], [621, 907, 2], [652, 875, 3], [719, 875, 2], [727, 889, 2], [790, 889], [790, 950], [450, 950]]);
const COMMANDE = g2([[541, 470, 1], [550, 455, 1], [603, 452, 1], [609, 459, 1], [601, 477, 1], [548, 479, 1]]);
// Contour découpé autour des deux fentes, d'après le repère 48 de P01.
const PLAQUE = g2([[524, 303, 1], [531, 303, 1], [536, 312, 1.5], [600, 312, 1.5], [606, 303, 1], [645, 303, 1], [652, 311, 1], [622, 389, 2], [614, 395, 1], [607, 395.5, 1], [600, 388, 1.5], [537, 392, 1.5], [531, 401, 1], [508, 402, 1], [499, 393, 1], [499, 327, 1]]);
/** Fenêtre de la DEL dans le nez rouge : demi-largeur et demi-hauteur, mm (P03, P04). */
export const DEL = { l: 6.2, h: 2.2 };
const rect = (x0, x1, l) => (x, y, z) => Math.min(x - X(x0), X(x1) - x, l - Math.abs(z), y - 18);
const DESSUS1 = rect(512, 580, 13), DESSUS2 = rect(674, 718, 10);
const POUCE = (x, y, z) => Math.min(x - X(780), Y(322) - y, y - Y(386), 13 - Math.abs(z));
const LOGE = (x, y, z) => Math.min(120 - x, -143.2 - y, 26.4 - Math.abs(z), y + 160.5);
/** Ce qui est devant le bord du nez : retiré, le boîtier est ouvert sur le carter d'engrenages. */
const BOUCHE = (x, y) => (ENTREE(y) - x) * 0.8;

/** Vis des demi-coques et vis 62 (px de la page P03 ; places supposées). */
export const VIS = [[680, 287], [736, 288], [742, 420], [470, 472], [562, 585], [684, 642], [700, 800], [530, 847]];
export const VIS62 = [628, 446];
/** Puits ronds des vis, rayon en mm. */
export const RPUITS = 3.4;
const trous = (L) => { const c = L.map((p) => px(...p)); return (x, y, z) => (Math.abs(z) < 5 ? -20 : Math.max(...c.map(([a, b]) => RPUITS - Math.hypot(x - a, y - b)))); };
export const dansRouge = (p) => ROUGE(...px(...p)) > 0;

let C = null;
/** Morceaux de la demi-coque (flanc z ≥ 0), paroi intérieure et plaque de service. */
export function coques() {
  if (C) return C;
  const sansBouche = (m) => extraire(fendre(m, BOUCHE), -1);
  let M = mailler(coque, [32, -164, 0], [143, 33, 34], 3.9, { miroir: true, vif: true });
  M = raffiner(M, (x, y, z) => Math.min(Math.abs(BOUCHE(x, y)), x < X(470) ? Math.abs(plein(x, y, z) - masse(x, y, z)) + 0.4 : 9), 1.2, 2);
  M = sansBouche(affiner(M, 0.36, 0.9, 1, (x, y) => x < 56 && y < -14 && y > -46));
  const D = decouper(M, [
    ...[true, false].map((r) => ({ nom: r ? 'trousR' : 'trousN', d: trous([...VIS, VIS62].filter((p) => dansRouge(p) === r)), off: r ? 0 : 0.7, r: 0, flanc: 0.1, uni: true, fin: 1.6, passes: 1 })),
    { nom: 'del', d: (x, y, z) => Math.min(-boite(0, y - Y(472), z, 9, DEL.h, DEL.l, 1.3), X(440) - x), off: -1.3, r: 0, flanc: -1.5, fin: 0.8, passes: 3 },
    { nom: 'loge', d: LOGE, off: 0, r: 0, flanc: 0.2 },
    { nom: 'commande', d: flanc(COMMANDE), off: -1.4, r: 0, flanc: 0.2, fin: 1.6, passes: 1 },
    { nom: 'fentes', d: flanc(dFentes), off: -2.2, r: 0, flanc: -2.2, fin: 1.5, passes: 1, uni: true },
    { nom: 'panneau', d: flanc(PANNEAU), off: 0.1, r: 0.8, fin: 1.8, passes: 1 },
    { nom: 'grille', d: flanc(GRILLE), off: 0.1, r: 0.8, fin: 1.8, passes: 1 },
    { nom: 'dessus', d: (x, y, z) => Math.max(DESSUS1(x, y, z), DESSUS2(x, y, z)), off: 0.2, r: 0.7 },
    { nom: 'pouce', d: POUCE, off: 0.4, r: 0.7 },
    { nom: 'rouge', d: ROUGE, off: 0, r: 0.8, fin: 1.8, passes: 1 },
    { nom: 'piedRouge', d: (x, y) => (y < -125 ? PIED_ROUGE(x, y) : -20), off: 0.1, r: 0.8 },
    { nom: 'prise', d: (x, y) => (y < -60 && y > -140 ? PRISE(x, y) : -20), off: 0.75, r: 0.7, flanc: 1.6, fin: 1.6, grille: 3, bosse: stries, sale: (x, y) => -0.35 * stries(x, y),
      coupes: [(x, y) => Math.sin(2 * Math.PI * phase(x, y)), ...[0.07, 0.15, 0.27].map((u) => (x, y) => Math.cos(2 * Math.PI * phase(x, y)) - Math.cos(2 * Math.PI * u))] },
  ], { off: 0.7, r: 0.9, flanc: 1.9 });
  C = {
    D,
    dedans: paroi(extraire(fendre(sansBouche(mailler(masse, [32, -164, 0], [143, 33, 34], 6.5, { miroir: true })), (x) => x - X(470)), 1), 3),
    plaque: decouper(M, [{ nom: 'plaque', d: flanc(PLAQUE), off: 0.4, r: 0.25, flanc: 0.6, fin: 1.2, passes: 1 }]).plaque,
  };
  return C;
}
/** Tranche avant du boîtier : du bord de la coque jusqu'à la fonte du nez, de haut en bas du flanc (P04). */
export function tranche() {
  const p = [], n = [], t = [], N = 56;
  for (let i = 0; i <= N; i++) {
    const a = Math.PI / 2 - ((Math.PI / 2 + 0.72) * i) / N, c = Math.cos(a), q = Math.sin(a);
    let x = X(480), R = 29;
    for (let k = 0; k < 4; k++) {
      let lo = 26, hi = 44;
      for (let j = 0; j < 14; j++) { const m = (lo + hi) / 2; if (masse(x + 1, m * q, m * c) < 0) lo = m; else hi = m; }
      R = lo; x = ENTREE(Math.max(R * q, -16)) + 0.35;
    }
    const xi = ENTREE(Math.max(28 * q, -16)) + 0.35;
    for (const [u, v] of [[x, R + 0.35], [xi, 27.6]]) { p.push(u, v * q, i === 0 ? 0 : v * c); n.push(-1, 0, 0); }
    if (i < N) { const k = i * 2; t.push(k, k + 1, k + 2, k + 2, k + 1, k + 3); }
  }
  return { p, n, t };
}
/** Demi-largeur du boîtier au point (x, y) du plan de joint. */
export function epaisseur(x, y) {
  let a = 0, b = 40;
  if (masse(x, y, 0) > 0) return 0;
  for (let i = 0; i < 16; i++) { const m = (a + b) / 2; if (masse(x, y, m) < 0) a = m; else b = m; }
  return a;
}
export { X, Y };
