// Rack de transport du bois 156072000 (Machines Roger International) :
// assemblage soudé, d'après le plan du 2026-08-06 (2 pages, échelle 1:12,
// coupe A-A à 1:8). Page 1 : vue de dessus, vue de face, coupe A-A et liste
// de 7 lignes ; page 2 : vue isométrique avec la charge et liste détaillée
// (crochets, tendeurs à cliquet, manilles).
//
// Sens réel (vue isométrique de la page 2) : le cadre est EN HAUT, posé sur
// la charge. Pochettes de fourche et manilles de levage sur le dessus, quatre
// pattes de 24 po qui descendent de part et d'autre du bois, plaque perforée
// appuyée sur le dessus de la pile, parois en croix à 70° le long du bois.
// Côté tendeurs : 2 tendeurs à cliquet avec chaîne et crochet ; côté opposé :
// 2 crochets sur chaîne courte (ils se rejoignent sous la charge).
//
// Cotes du plan (po) : 56 1/2 hors tout en largeur (pattes de 3/4 à 55 3/4),
// pochettes de 2 13/16 à 53 3/4, 54 1/2 de long hors plaques de bout, tubes de
// travers de 3 à 51 1/2, 24 po de patte sous les tubes de travers, croisillons
// à 70° arrêtés à 4 po du bout des pattes, plaque perforée à 7/8 po au-dessus
// du dessous des tubes de travers. Ce que le plan ne cote pas est relevé à
// l'échelle (1:12 et 1:8) : tubes de 8 × 4 po, pattes et croisillons de
// 2 × 2 po, plaque de 34 5/8 × 32 1/2 po à fentes de 7/8 × 2 1/4 po.
//
// Charge : 15 pièces de bois 156072012 dessinées en rondins (3 rangs de 5),
// 10 po de diamètre relevé ; longueur de 16 pi (rack à bois de 16 pi).
//
// Repère : cotes du plan en pouces (x de 0 à 56 1/2 en largeur, z de 0 à
// 54 1/2 en long, Y depuis le bout des pattes), converties en mètres avec le
// rack centré et le sol sous la pile de bois.

import { setQuality } from '../../viewer/shapes.js';
import { fut, boutBille, LONG_FUT, salir } from '../plancher-dd/matieres.js';

const IN = 0.0254;

// ------------------------------------------------------------------ cotes (po)
export const RACK = {
  large: 56.5, // hors tout, collets des tubes de travers compris (plan)
  long: 54.5, // hors plaques de bout (plan)
  patte: { x0: 0.75, cote: 2, z0: 1, h: 24 }, // face extérieure à 3/4 po (plan), 24 po sous les tubes de travers (plan)
  pochette: { x0: 2.8125, l: 8, h: 4, ep: 0.25 }, // de 2 13/16 po (plan) ; tube de 8 × 4 relevé
  travers: { z0: 3, z1: 51.5, l: 8, h: 4, ep: 0.25 }, // de 3 à 51 1/2 po (plan)
  croisillon: { cote: 2, angle: 70, arret: 4 }, // 70° et 4 po (plan)
  plaque: { x0: 10.9, x1: 45.6, ep: 0.375, jeu: 0.875 }, // 7/8 po (plan)
  bout: { ep: 0.75 }, // plaques de bout et collets (relevés)
};
const CX = RACK.large / 2, CZ = RACK.long / 2;
const Y_TRAV = RACK.patte.h; // dessous des tubes de travers
const Y_POCH = Y_TRAV + RACK.travers.h; // dessous des pochettes (28 po)
const Y_HAUT = Y_POCH + RACK.pochette.h; // dessus des pochettes (32 po)
const Y_PLAQUE = Y_TRAV + RACK.plaque.jeu; // dessous de la plaque perforée

/** Pièce de bois de la charge : rondin de 10 po (relevé), 16 pi, 3 rangs de 5. */
export const BOIS = { d: 10, long: 16 * 12, rangs: 3, parRang: 5 };
// Sol : sous la pile, qui dépasse sous le bout des pattes. Sans la charge
// (rack seul, pour la visite) : sol au bout des pattes.
const SOL_CHARGE = Y_PLAQUE - BOIS.rangs * BOIS.d;
let SOL = SOL_CHARGE;
/** Hauteur du dessus des pochettes au-dessus du sol (m). */
export const HAUT = (Y_HAUT - SOL_CHARGE) * IN;
/** Dessous de la plaque perforée, au-dessus du sol (m) : dessus de la pile. */
export const PLATEAU = (Y_PLAQUE - SOL_CHARGE) * IN;

/** Cotes du plan (po) → position (m), rack centré, sol à 0. */
const P = (x, y, z) => [(x - CX) * IN, (y - SOL) * IN, (z - CZ) * IN];
const TOLE = 'red';

/** Tube rectangulaire creux entre deux coins (po), long selon l'axe donné. */
function tube(S, [x0, y0, z0], [x1, y1, z1], axis, ep, material = TOLE) {
  const dims = { x: [z1 - z0, y1 - y0, x1 - x0], y: [x1 - x0, z1 - z0, y1 - y0], z: [x1 - x0, y1 - y0, z1 - z0] }[axis];
  const [w, h, len] = dims;
  const o = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]].map(([a, b]) => [a * IN, b * IN]);
  const i = [[-w / 2 + ep, -h / 2 + ep], [-w / 2 + ep, h / 2 - ep], [w / 2 - ep, h / 2 - ep], [w / 2 - ep, -h / 2 + ep]].map(([a, b]) => [a * IN, b * IN]);
  const m = S.extrude(o, len * IN, material, { holes: [i] });
  if (axis === 'x') m.rotation.y = Math.PI / 2;
  else if (axis === 'y') m.rotation.x = Math.PI / 2;
  m.position.set(...P((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2));
  return m;
}

/** Rectangle à coins arrondis (po), pour les plaques découpées. */
function rectArr(a0, b0, a1, b1, r, n = 4) {
  const pts = [];
  const coins = [[a1 - r, b0 + r, -Math.PI / 2], [a1 - r, b1 - r, 0], [a0 + r, b1 - r, Math.PI / 2], [a0 + r, b0 + r, Math.PI]];
  for (const [ca, cb, t0] of coins) for (let k = 0; k <= n; k++) {
    const t = t0 + (k / n) * (Math.PI / 2);
    pts.push([ca + r * Math.cos(t), cb + r * Math.sin(t)]);
  }
  return pts;
}

/** Plaque dans le plan YZ (épaisseur selon X), profil en (z, y) po. */
function plaqueYZ(S, prof, x0, x1, holes = [], material = TOLE) {
  const conv = (l) => l.map(([z, y]) => [-(z - CZ) * IN, (y - SOL) * IN]);
  const m = S.extrude(conv(prof), (x1 - x0) * IN, material, { holes: holes.map(conv) });
  m.rotation.y = Math.PI / 2; // (a, b, c) → (c, b, -a) : a = -z
  m.position.x = ((x0 + x1) / 2 - CX) * IN;
  return m;
}

/** Plaque dans le plan XY (épaisseur selon Z), profil en (x, y) po ; trous ronds [x, y, r]. */
function plaqueXY(S, prof, z0, z1, holes = [], material = TOLE) {
  const conv = ([x, y]) => [(x - CX) * IN, (y - SOL) * IN];
  const h = holes.map((t) => (Array.isArray(t[0]) ? t.map(conv) : [...conv(t), t[2] * IN]));
  const m = S.extrude(prof.map(conv), (z1 - z0) * IN, material, { holes: h });
  m.position.z = ((z0 + z1) / 2 - CZ) * IN;
  return m;
}

/** Cordon d'angle de 1/4 po le long d'une ligne de points (po) : assemblage soudé (plan). */
function cordon(S, pts, ferme = false) {
  const q = setQuality(0.32); // écailles plus longues : une cinquantaine de cordons, vus de loin
  const m = S.weld(pts.map((p) => P(...p)), 0.27 * IN, TOLE, { closed: ferme });
  setQuality(q);
  return m;
}

/** Miroir en X (côté droit du rack). */
const mx = (x) => RACK.large - x;

// ------------------------------------------------------------- 1 : TUBE ASS
/** Pochette de fourche en long (tube de 8 × 4) et sa tôle d'appui de la plaque perforée (coupe A-A). */
function tubeAss(S, cote) {
  const { pochette: Po, bout: B } = RACK;
  const xa = cote < 0 ? Po.x0 : mx(Po.x0 + Po.l), xb = xa + Po.l;
  const g = S.group(tube(S, [xa, Y_POCH, B.ep], [xb, Y_HAUT, RACK.long - B.ep], 'z', Po.ep));
  // Tôle de 1/4 po le long de la face intérieure de la pochette, coins arrondis,
  // de z 8 à 46 1/2 po, qui descend 1 po sous les tubes de travers (coupe A-A).
  const xi = cote < 0 ? xb : xa - 0.25;
  g.add(plaqueYZ(S, rectArr(8, Y_TRAV - 1, RACK.long - 8, Y_POCH + 1.5, 1), xi, xi + 0.25));
  // Pochette soudée sur le dessus des tubes de travers, des deux côtés ; tôle d'appui soudée en haut contre la pochette.
  const { travers: T } = RACK;
  for (const za of [T.z0, T.z1 - T.l]) for (const x of [xa, xb]) if (x !== (cote < 0 ? xb : xa)) g.add(cordon(S, [[x, Y_POCH, za + 0.3], [x, Y_POCH, za + T.l - 0.3]]));
  const xt = cote < 0 ? xi + 0.25 : xi;
  for (const za of [11.5, 25, 38.5]) g.add(cordon(S, [[xt + (cote < 0 ? -0.12 : 0.12), Y_POCH + 1.5, za], [xt + (cote < 0 ? -0.12 : 0.12), Y_POCH + 1.5, za + 4]]));
  return g;
}

// ----------------------------------------------------------- 2 : PATTE ASS
/** Plaque de bout percée de la pochette avec son oreille de levage, et patte de 2 × 2 po. */
function patteAss(S, cx, cz) {
  const { patte: Pa, pochette: Po, bout: B } = RACK;
  const g = S.group();
  // Plaque de bout (vue de face) : de l'oreille (x -0,8) à 11 5/8 po, Y 27 1/8 à 33 7/8 po,
  // bord intérieur arrondi autour de la patte, oreille de levage au coin du haut.
  const yb = Y_POCH - 0.9, yh = Y_HAUT + 1.9, xd = Po.x0 + Po.l + 0.8, r = 0.9;
  const ox = OREILLE.x, oy = OREILLE.y, oR = yh - oy;
  const arc = (cx0, cy0, R, t0, t1, n = 6) => Array.from({ length: n + 1 }, (_, k) => {
    const t = t0 + (k / n) * (t1 - t0);
    return [cx0 + R * Math.cos(t), cy0 + R * Math.sin(t)];
  });
  const contour = [
    [2.0, yb],
    ...arc(xd - r, yb + r, r, -Math.PI / 2, 0, 4),
    ...arc(xd - r, yh - r, r, 0, Math.PI / 2, 4),
    ...arc(ox, oy, oR, Math.PI / 2, (3 * Math.PI) / 2, 8),
    [0.3, oy - 1.6], [0.6, yb + 2.2], [1.1, yb + 0.7],
  ];
  const ouv = [[Po.x0 + Po.ep, Y_POCH + Po.ep], [Po.x0 + Po.l - Po.ep, Y_POCH + Po.ep], [Po.x0 + Po.l - Po.ep, Y_HAUT - Po.ep], [Po.x0 + Po.ep, Y_HAUT - Po.ep]];
  const flip = (l) => (cx < 0 ? l : l.map(([x, y]) => [mx(x), y]).reverse());
  const za = cz < 0 ? 0 : RACK.long - B.ep;
  const plaque = plaqueXY(S, flip(contour), za, za + B.ep, [flip(ouv).reverse(), [cx < 0 ? ox : mx(ox), oy, 0.33]]);
  g.add(plaque);
  // Patte : tube carré de 2 po, de la semelle (1/4 po) jusque sous la plaque de bout.
  const xp = cx < 0 ? Pa.x0 : mx(Pa.x0 + Pa.cote), zp = cz < 0 ? Pa.z0 : RACK.long - Pa.z0 - Pa.cote;
  g.add(tube(S, [xp, 0.25, zp], [xp + Pa.cote, Y_POCH + 1, zp + Pa.cote], 'y', 0.1875));
  // Cordons : tour de la pochette sur la plaque de bout (face extérieure, dans l'ouverture), patte contre la plaque, semelle.
  const zf = cz < 0 ? 0.12 : RACK.long - 0.12, zi = cz < 0 ? B.ep : RACK.long - B.ep;
  const [pa, pb] = cx < 0 ? [Po.x0, Po.x0 + Po.l] : [mx(Po.x0 + Po.l), mx(Po.x0)];
  g.add(cordon(S, [[pa, Y_POCH, zi], [pb, Y_POCH, zi], [pb, Y_HAUT, zi], [pa, Y_HAUT, zi]], true));
  g.add(cordon(S, [[pa + Po.ep, Y_POCH + Po.ep, zf], [pb - Po.ep, Y_POCH + Po.ep, zf], [pb - Po.ep, Y_HAUT - Po.ep, zf], [pa + Po.ep, Y_HAUT - Po.ep, zf]], true));
  g.add(cordon(S, [[xp + 0.1, Y_POCH - 0.9, zi], [xp + Pa.cote - 0.1, Y_POCH - 0.9, zi]]));
  g.add(cordon(S, [[xp, 0.25, zp], [xp + Pa.cote, 0.25, zp], [xp + Pa.cote, 0.25, zp + Pa.cote], [xp, 0.25, zp + Pa.cote]], true));
  g.add(S.box((Pa.cote + 0.3) * IN, 0.25 * IN, (Pa.cote + 0.3) * IN, TOLE, { pos: P(xp + Pa.cote / 2, 0.125, zp + Pa.cote / 2) }));
  return g;
}

// ---------------------------------------------------- 3 : TUBE TRAVERS ASS
/** Tube de travers de 8 × 4 po sur toute la largeur, collets percés aux deux bouts. */
function traversAss(S, cz) {
  const { travers: T, patte: Pa, bout: B } = RACK;
  const za = cz < 0 ? T.z0 : T.z1 - T.l, zb = za + T.l;
  const g = S.group(tube(S, [Pa.x0, Y_TRAV, za], [RACK.large - Pa.x0, Y_POCH, zb], 'x', T.ep));
  // Collet : plaque à coins arrondis autour de l'ouverture (vue de face : Y 23 à 29 po).
  const col = rectArr(za - 1, Y_TRAV - 1, zb + 1, Y_POCH + 1, 0.9);
  const trou = [[za + T.ep, Y_TRAV + T.ep], [za + T.ep, Y_POCH - T.ep], [zb - T.ep, Y_POCH - T.ep], [zb - T.ep, Y_TRAV + T.ep]];
  g.add(plaqueYZ(S, col, 0, B.ep, [trou]));
  g.add(plaqueYZ(S, col, RACK.large - B.ep, RACK.large, [trou]));
  // Tube soudé dans ses collets, par l'intérieur du rack.
  for (const x of [B.ep, RACK.large - B.ep]) g.add(cordon(S, [[x, Y_TRAV, za], [x, Y_POCH, za], [x, Y_POCH, zb], [x, Y_TRAV, zb]], true));
  return g;
}

// ------------------------------------------------- 4 et 5 : croisillons
// Paroi en croix entre les deux pattes d'un côté (coupe A-A) : bouts coupés
// d'aplomb contre les pattes, du dessous des tubes de travers (Y 24) jusqu'à
// 4 po du bout des pattes, à 70° des pattes. Le croisillon 4 est d'un seul
// tenant ; l'autre diagonale est faite de deux moitiés (5) soudées contre lui.
const ZA = RACK.patte.z0 + RACK.patte.cote, ZB = RACK.long - ZA; // faces intérieures des pattes
const W70 = RACK.croisillon.cote / Math.sin((RACK.croisillon.angle * Math.PI) / 180); // largeur coupée d'aplomb
const Y_BAS = RACK.croisillon.arret, Y_DESSUS = Y_TRAV;
const DIAG_4 = [[ZA, Y_BAS], [ZA, Y_BAS + W70], [ZB, Y_DESSUS], [ZB, Y_DESSUS - W70]];
const DIAG_5 = [[ZA, Y_DESSUS - W70], [ZA, Y_DESSUS], [ZB, Y_BAS + W70], [ZB, Y_BAS]];

/** Coupe un polygone convexe par le demi-plan a·z + b·y + c ≥ 0 (Sutherland-Hodgman). */
function coupe(poly, a, b, c) {
  const f = ([z, y]) => a * z + b * y + c;
  const out = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length];
    const fp = f(p), fq = f(q);
    if (fp >= 0) out.push(p);
    if (fp * fq < 0) {
      const t = fp / (fp - fq);
      out.push([p[0] + t * (q[0] - p[0]), p[1] + t * (q[1] - p[1])]);
    }
  }
  return out;
}

/** Droite (a, b, c) passant par deux points, orientée vers le point témoin. */
function droite(p, q, temoin) {
  const a = q[1] - p[1], b = p[0] - q[0], c = -(a * p[0] + b * p[1]);
  return a * temoin[0] + b * temoin[1] + c >= 0 ? [a, b, c] : [-a, -b, -c];
}

function croisillon(S, cx, prof) {
  const { patte: Pa } = RACK;
  const xa = cx < 0 ? Pa.x0 : mx(Pa.x0 + Pa.cote);
  // Profil plein (z, y) extrudé sur 2 po, sens anti-horaire.
  const g = S.group(plaqueYZ(S, prof, xa, xa + Pa.cote));
  // Cordons sur les deux faces, à chaque bout : contre les pattes (coupes d'aplomb) et, pour les moitiés, contre le croisillon 4.
  const n = prof.length;
  prof.forEach((a, i) => {
    const b = prof[(i + 1) % n], contre4 = Math.abs(b[0] - a[0]) < 4.5 && Math.abs(b[0] - a[0]) > 0.01;
    if (Math.abs(a[0] - b[0]) < 0.01 || contre4) for (const x of [xa, xa + Pa.cote]) g.add(cordon(S, [[x, a[1], a[0]], [x, b[1], b[0]]]));
  });
  return g;
}

function moitiesDiag5() {
  // Bords du croisillon 4 : le bas (ZA, Y_BAS)→(ZB, Y_DESSUS - W70) et le haut (ZA, Y_BAS + W70)→(ZB, Y_DESSUS).
  const bas = [[ZA, Y_BAS], [ZB, Y_DESSUS - W70]], haut = [[ZA, Y_BAS + W70], [ZB, Y_DESSUS]];
  const dessus = coupe(DIAG_5, ...droite(haut[0], haut[1], [ZA, Y_DESSUS]));
  const dessous = coupe(DIAG_5, ...droite(bas[0], bas[1], [ZB, Y_BAS]));
  return [dessus, dessous];
}

// ------------------------------------------------------ 6 : PLAQUE PL.
/** Plaque perforée de fentes oblongues en quinconce (vue de dessus : 17 colonnes, 7 et 8 rangs). */
function plaquePerforee(S) {
  const { plaque: Pl, travers: T } = RACK;
  const x0 = Pl.x0, x1 = Pl.x1, z0 = T.z0 + T.l, z1 = T.z1 - T.l;
  const conv = ([x, z]) => [(x - CX) * IN, -(z - CZ) * IN];
  const contour = [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(conv);
  const fentes = [];
  const fw = 0.875, fl = 2.25, pasX = 1.94, pasZ = 3.9; // relevés sur la vue de dessus
  for (let i = 0; i < 17; i++) {
    const x = CX + (i - 8) * pasX;
    const n = i % 2 ? 8 : 7;
    for (let j = 0; j < n; j++) {
      const z = CZ + (j - (n - 1) / 2) * pasZ;
      const pts = [];
      for (const [cz, t0] of [[z - fl / 2 + fw / 2, Math.PI], [z + fl / 2 - fw / 2, 0]]) {
        for (let k = 0; k <= 6; k++) {
          const t = t0 + (k / 6) * Math.PI;
          pts.push([x + (fw / 2) * Math.cos(t), cz + (fw / 2) * Math.sin(t)]);
        }
      }
      fentes.push(pts.map(conv).reverse());
    }
  }
  const m = S.extrude(contour, Pl.ep * IN, TOLE, { holes: fentes });
  m.rotation.x = -Math.PI / 2; // (x, y) → (x, 0, -y) : y = -z
  m.position.y = (Y_PLAQUE + Pl.ep / 2 - SOL) * IN;
  return S.group(m);
}

// ------------------------------------------- 7 : bois (charge dessinée)
/** Suite pseudo-aléatoire reproductible (0 à 1) pour la bille i, tirage k. */
const alea = (i, k) => { const v = Math.sin(i * 127.1 + k * 311.7 + 7.3) * 43758.5453; return v - Math.floor(v); };

/**
 * Bille écorcée : fût en léger fuseau (jamais plus gros que le diamètre du plan), renflé aux nœuds, traits de scie pas
 * tout à fait d'équerre, arête du bout cassée ; fentes de séchage, cernes et boue dans les matières.
 */
function bille(S, THREE, i) {
  const { d, long } = BOIS;
  const R = d / 2, SEG = 28, h = long / 2, ch = 0.3, N = 9;
  const ph = [0, 1, 2, 3].map((k) => alea(i, k) * Math.PI * 2);
  const gros = 1 - 0.09 * alea(i, 11), fuseau = (alea(i, 12) < 0.5 ? -1 : 1) * (0.03 + 0.05 * alea(i, 13)); // gros bout d'un côté ou de l'autre
  const bz = [-h + 0.6 + 2.2 * alea(i, 14), h - 0.6 - 2.2 * alea(i, 15)];
  const zs = [bz[0], bz[0] + ch];
  for (let k = 1; k < N; k++) zs.push(-h + (long * k) / N);
  zs.push(bz[1] - ch, bz[1]);
  const rayon = (a, z, bout) => {
    const w = 0.5 * Math.sin(2 * a + ph[0] + z * 0.012) + 0.3 * Math.sin(3 * a + ph[1] - z * 0.02) + 0.2 * Math.sin(5 * a + ph[2] + z * 0.045);
    return R * Math.min(1, gros * (1 - Math.abs(fuseau) / 2 + (fuseau * z) / long)) * (0.975 + 0.025 * w) - (bout ? ch : 0);
  };
  const n = zs.length - 1, biais = [(alea(i, 16) - 0.5) * 0.12, (alea(i, 17) - 0.5) * 0.12];
  const pt = (k, j) => {
    const a = (j / SEG) * Math.PI * 2, r = rayon(a, zs[k], k === 0 || k === n);
    const e = k <= 1 || k >= n - 1 ? r * (Math.cos(a) * biais[0] + Math.sin(a) * biais[1]) : 0;
    return [r * Math.cos(a) * IN, r * Math.sin(a) * IN, (zs[k] + e) * IN];
  };
  // Chaque bille lit un autre endroit de la matière : tour et long décalés.
  const du = alea(i, 5), dv = alea(i, 6);
  const uvF = (k, j) => [j / SEG + du, (zs[k] * IN) / LONG_FUT + dv];
  const q = alea(i, 7) * 6.28, uvB = ([x, y]) => { const f = 1 / (2 * R * IN * 1.02); return [0.5 + (x * Math.cos(q) - y * Math.sin(q)) * f, 0.5 + (x * Math.sin(q) + y * Math.cos(q)) * f]; };
  const F = { p: [], u: [] }, B = { p: [], u: [] };
  for (let j = 0; j < SEG; j++) {
    for (let k = 0; k < n; k++) for (const [kk, jj] of [[k, j], [k, j + 1], [k + 1, j + 1], [k, j], [k + 1, j + 1], [k + 1, j]]) { F.p.push(...pt(kk, jj)); F.u.push(...uvF(kk, jj)); }
    for (const [k, ordre] of [[0, [j + 1, j]], [n, [j, j + 1]]]) for (const c of [[0, 0, zs[k] * IN], ...ordre.map((jj) => pt(k, jj))]) { B.p.push(...c); B.u.push(...uvB(c)); }
  }
  const t = Math.floor(alea(i, 9) * 4);
  const g = S.group();
  for (const [d2, matiere, angle] of [[F, fut(t), 0.5], [B, boutBille(t), 0.5]]) {
    let geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(d2.p, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(d2.u, 2));
    geo = S.creaseNormals(geo, angle);
    g.add(new THREE.Mesh(geo, matiere));
  }
  return g;
}

function bois(S, THREE, i) {
  const { d, parRang } = BOIS;
  const r = Math.floor(i / parRang), k = i % parRang;
  const x = CX + (k - (parRang - 1) / 2) * d;
  const y = Y_PLAQUE - d / 2 - r * d;
  return S.at(bille(S, THREE, i), P(x, y, CZ));
}

// --------------------------------- 12, 13, 14 : arrimage (page 2)
const JAUNE = 'yellow';
const OREILLE = { x: -0.8, y: Y_HAUT + 0.9 }; // trou de manille (vue de face)

/** Maillon de chaîne de 3/8 po : tore étiré, plan selon l'axe donné. */
function maillon(S, x, y, z, axis) {
  const m = S.torus(0.42 * IN, 0.19 * IN, JAUNE, { axis });
  m.scale.set(1, 1.55, 1);
  m.position.set(...P(x, y, z));
  return m;
}

/** Crochet à griffe : corps en courbe et œil. */
function crochet(S, x, y, z, s = 1) {
  const pts = [[0, 0], [0, -1.2], [-0.3 * s, -2.3], [0.5 * s, -2.9], [1.1 * s, -2.3], [1.1 * s, -1.6]];
  const g = S.group(S.tube(pts.map(([a, b]) => P(x + a, y + b, z)), 0.24 * IN, JAUNE, { seg: 24, ends: 'none' }));
  g.add(S.at(S.torus(0.38 * IN, 0.16 * IN, JAUNE, { axis: 'z' }), P(x, y + 0.2, z)));
  return g;
}

/** Manille de 1/2 po dans l'oreille : axe selon Z, étrier vers le bas. */
function manille(S, x, z) {
  const y = OREILLE.y;
  const g = S.group(S.cyl(0.25 * IN, 1.6 * IN, 'zinc', { axis: 'z', pos: P(x, y, z) }));
  for (const s of [-1, 1]) g.add(S.rod(P(x, y, z + s * 0.55), P(x, y - 1.1, z + s * 0.55), 0.25 * IN, JAUNE));
  const b = S.torus(0.55 * IN, 0.25 * IN, JAUNE, { axis: 'x' });
  b.position.set(...P(x, y - 1.1, z));
  g.add(b);
  return g;
}

/** Tendeur à cliquet (WLL 6600 lb) suspendu à la manille, levier rabattu (chaîne tendue). */
function tendeur(S, x, z) {
  const g = S.group();
  const y0 = OREILLE.y - 1.9;
  g.add(maillon(S, x, y0 - 0.4, z, 'z'));
  g.add(S.rod(P(x, y0 - 0.9, z), P(x, 26.1, z), 0.28 * IN, JAUNE)); // vis du haut
  g.add(S.cyl(0.65 * IN, 9.8 * IN, JAUNE, { axis: 'y', pos: P(x, 21.2, z) })); // corps
  g.add(S.cyl(0.85 * IN, 1.4 * IN, JAUNE, { axis: 'y', pos: P(x, 21.3, z) })); // roue à cliquet
  // Levier rabattu le long du tendeur, vers le bas (arrimage serré).
  g.add(S.box(0.45 * IN, 14 * IN, 1.2 * IN, JAUNE, { pos: P(x - 1.1, 14.6, z) }));
  g.add(S.rod(P(x, 16.3, z), P(x, 12.6, z), 0.28 * IN, JAUNE)); // vis du bas
  g.add(crochet(S, x, 12.4, z));
  return g;
}

/** Crochet sur chaîne courte, côté opposé aux tendeurs : il prend la chaîne qui remonte. */
function crochetChaine(S, x, z) {
  const g = S.group();
  const y0 = OREILLE.y - 1.9;
  g.add(maillon(S, x, y0 - 0.4, z, 'z'));
  g.add(maillon(S, x, y0 - 1.9, z, 'x'));
  g.add(crochet(S, x, y0 - 3.1, z, -1));
  return g;
}

/**
 * Chaîne d'arrimage attachée : du crochet du tendeur, elle descend le long de la
 * patte, passe sous la charge et remonte jusqu'au crochet de l'autre côté.
 * Maillons de 3/8 po fusionnés en un seul maillage, à plat et de chant en alternance.
 */
function chaine(S, THREE, z, yBas) {
  const xa = OREILLE.x, xb = mx(OREILLE.x);
  const r = 1.5; // rayon des coins sous la charge (po)
  const pts = [[xa, 9.6], [xa, yBas + r]];
  for (let k = 1; k <= 3; k++) { const t = Math.PI + (k / 4) * (Math.PI / 2); pts.push([xa + r + r * Math.cos(t), yBas + r + r * Math.sin(t)]); }
  pts.push([xa + r, yBas], [xb - r, yBas]);
  for (let k = 1; k <= 3; k++) { const t = -Math.PI / 2 + (k / 4) * (Math.PI / 2); pts.push([xb - r + r * Math.cos(t), yBas + r + r * Math.sin(t)]); }
  pts.push([xb, yBas + r], [xb - 0.5, OREILLE.y - 6.5]);
  const pas = 0.96; // longueur intérieure d'un maillon (po)
  const geos = [];
  const base = new THREE.TorusGeometry(0.42 * IN, 0.17 * IN, 5, 10);
  base.scale(1, 1.55, 1);
  const Y = new THREE.Vector3(0, 1, 0);
  let reste = 0, n = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = new THREE.Vector3(...P(pts[i][0], pts[i][1], z)), b = new THREE.Vector3(...P(pts[i + 1][0], pts[i + 1][1], z));
    const d = b.clone().sub(a), L = d.length() / IN;
    d.normalize();
    for (let s = reste; s < L; s += pas) {
      const g = base.clone();
      if (n % 2) g.rotateY(Math.PI / 2);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d));
      const c = a.clone().addScaledVector(d, s * IN);
      g.translate(c.x, c.y, c.z);
      geos.push(g);
      n++;
      reste = s + pas - L;
    }
  }
  const tmp = geos.map((g) => new THREE.Mesh(g));
  return S.group(S.merged(tmp, JAUNE));
}

export function P01(api, opts = {}) {
  const S = api.S;
  // opts.sansCharge : rack seul (visite), pattes au sol, chaîne posée au sol sous la pile.
  SOL = opts.sansCharge ? 0 : SOL_CHARGE;
  const seen = new Set();
  const put = (ref, obj, explode) => {
    if (ref !== '7') salir(obj, { poussiere: 1, solY: opts.sansCharge ? 0 : -0.15, teintes: { red: 0x8e2523, yellow: 0xc79a1c } });
    api.part(ref, obj, explode, { noLabel: seen.has(ref) });
    seen.add(ref);
  };
  for (const c of [-1, 1]) put('1', tubeAss(S, c), [c * 0.2, 0.35, 0]);
  for (const cx of [-1, 1]) for (const cz of [-1, 1]) put('2', patteAss(S, cx, cz), [cx * 0.35, 0.2, cz * 0.35]);
  for (const cz of [-1, 1]) put('3', traversAss(S, cz), [0, 0.2, cz * 0.45]);
  for (const cx of [-1, 1]) put('4', croisillon(S, cx, DIAG_4), [cx * 0.5, 0, 0]);
  const [m1, m2] = moitiesDiag5();
  for (const cx of [-1, 1]) for (const m of [m1, m2]) put('5', croisillon(S, cx, m), [cx * 0.65, 0, 0]);
  put('6', plaquePerforee(S), [0, 0.5, 0]);
  if (!opts.sansCharge) for (let i = 0; i < 15; i++) put('7', bois(S, api.THREE, i), [0, -0.3 - Math.floor(i / 5) * 0.15, 0]);
  // Arrimage de la page 2 : manilles aux 4 oreilles, tendeurs d'un côté, crochets de l'autre.
  const zs = [RACK.bout.ep / 2, RACK.long - RACK.bout.ep / 2];
  for (const z of zs) put('12', crochetChaine(S, mx(OREILLE.x), z), [0.4, 0, 0]);
  // Chaîne de chaque tendeur, attachée au crochet d'en face sous la charge (fait partie du tendeur 13).
  const yBas = opts.sansCharge ? 0.2 : SOL_CHARGE - 0.4;
  for (const z of zs) {
    const t = tendeur(S, OREILLE.x, z);
    t.add(chaine(S, api.THREE, z, yBas));
    put('13', t, [-0.4, -0.2, 0]);
  }
  for (const x of [OREILLE.x, mx(OREILLE.x)]) for (const z of zs) put('14', manille(S, x, z), [Math.sign(x - CX) * 0.25, 0.25, 0]);
  return { view: { dir: [-0.9, 0.55, 1] } };
}

export default { P01 };
