// Compresseur simple R-55 (Machines Roger International), refait à neuf par Opus 5.6 d'après les cotes des plans du
// dossier « 35 COMPRESSEUR SIMPLE R-55 » (assemblage 35290000) et la description de la photo de terrain. Relevé :
// RELEVE.md. Un repère de la liste P01 = une pièce. Cotes en pouces ; +X = timon ; côté −Z = garde et cadrans.
import * as THREE from 'three';
import { Lot, PO, usurePas, imprime, prise, rentre, v3 } from '../_r55/lot.js';
import { manometre, plaqueSignal, roue, verin, moteur, volant, courroies, cylindre, cuve, berceau, soupape, vanne, manchon, coude, filtre, poteau, oreille, oeil, deploye, larmes, rect, arrondi } from '../_r55/organes.js';

export const refonte = {
  date: '2026-12-22',
  sources: 'Cotes des plans 35290000, 351233100, 35283110, 35283130, 35283132, 35060501, 3110010, 352100300, 3110110-ASS et description de la photo de terrain ; bloc, moteur, garde et ligne d\'air sans plan',
  usure: { vue: 'P01', options: { neuve: true, poussiere: 0 } },
};

const SOL = -28.5;                       // sol sous le plancher (vérins descendus ; roue de 27 po, estimée)
const XR = -47.5, XF = 47.4, XC = 30.9;  // bout arrière, bout avant (94 7/8 po), début du chanfrein (78 3/8 po)
const ZS = 28.375, ZF = 19;              // demi-largeurs : cage 56 3/4 po, bout avant
const H = 54.125;                        // cage de 54 1/8 po
const VENTRE = -13.125;                  // hors tout 67 1/4 po = cage + ventre
const RIVE = 9;                          // hauteur des rives du frame
const CX = -20, CY = 13, CZ = -3;        // axe du vilebrequin (centre de la grille du garde)
const MX = 9.5, MY = 10, MZ = -1.5;      // axe du moteur
const ZB = -19;                          // plan des courroies, dans le garde
// Collecteurs du bloc (arc de rayon RC autour du vilebrequin) : le refoulement part à droite, bouchon à gauche, au-dessus du
// réservoir ; l'admission arrive par une tubulure entre le cylindre du milieu et celui de droite, tournée vers le moteur.
const RC = 14.1, FIN = 1.17, DX = Math.cos(FIN), DY = -Math.sin(FIN);
const COLL = (z) => [CX + Math.sin(FIN) * RC, CY + Math.cos(FIN) * RC, z];
// Tubulure d'admission : pied sur l'arc, direction, bout où s'emmanche le boyau annelé.
const TA = 0.52, TD = [Math.cos(0.3), Math.sin(0.3), 0], TP = [CX + Math.sin(TA) * RC, CY + Math.cos(TA) * RC, CZ - 5.4], TB = TP.map((v, i) => v + TD[i] * 5.2);
// Prises des deux instruments du bloc : pression d'huile à l'arrière du carter, température sur le refoulement.
const PH = [CX - 5.4, CY - 5.9, CZ - 5.9], TT = 0.5, TR = [CX - Math.sin(TT) * (RC + 0.8), CY + Math.cos(TT) * (RC + 0.8), CZ + 5.2];
const PLAN = [[XR, -27.5], [XC + 1, -27.5], [XF, -18.5], [XF, 18.5], [XC + 1, 27.5], [XR, 27.5]];

/** Tôle debout entre deux points du plan [x, z], de y0 à y1, épaisseur ep. */
function rive(L, a, b, y0, y1, ep, mt = 'rouge') {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  L.b(mt, l, y1 - y0, ep, (a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2, 0.09, [0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0]);
}

function frame() {
  const L = new Lot();
  const int = PLAN.map(([x, z]) => [x + (x === XR ? 0.25 : x === XF ? -0.25 : 0), z - Math.sign(z) * 0.25]);
  int.forEach((p, i) => rive(L, p, int[(i + 1) % 6], -RIVE, 0.02, 0.5));
  // Aile pliée du bas de rive, coupée au droit des roues (elles logent sous le plancher).
  for (const z of [-26.4, 26.4]) for (const [a, b] of [[XR + 0.6, -14.5], [14.5, XC]]) L.b('rouge', b - a, 0.4, 2.2, (a + b) / 2, -RIVE + 0.2, z, 0.08);
  // Ventre : flancs en V, fond en trois tôles, cordons aux plis.
  const v = [[XR + 1, -RIVE], [-9, VENTRE], [9, VENTRE], [XF - 1, -RIVE]];
  L.tole('rouge', [...v, [XF - 1, -1], [XR + 1, -1]], 38, 0, 0, 0, null, [], 0.12);
  for (const s of [-1, 1]) L.soude(v.map(([x, y]) => [x, y + 0.1, s * 19.1]), 0.3);
  for (const x of [-9, 9]) L.soude([[x, VENTRE, -19], [x, VENTRE, 19]], 0.28);
  // Pontage en tôle larmée, trous de vidange, cordon de rive.
  const pont = rentre(PLAN, -0.52);
  const vid = [];
  for (const x of [-40, -5, 22]) for (const z of [-24, 24]) vid.push([x, z, 0.75]);
  const c = pont.map(([x, z]) => [x * 0.99, z * 0.981]);
  // Deux tôles bout à bout (une feuille de 4 pi ne couvre pas la longueur), joint soudé et meulé entre le bloc et le moteur.
  const XJ = -0.9, coupe = (s) => { const g = [], d = (p) => s * (p[0] - XJ); c.forEach((p, i) => { const q = c[(i + 1) % c.length]; if (d(p) >= 0) g.push(p); if (d(p) * d(q) < 0) { const t = d(p) / (d(p) - d(q)); g.push([XJ + s * 0.06, p[1] + (q[1] - p[1]) * t]); } }); return g; };
  for (const s of [-1, 1]) { const t = coupe(s); L.dalle('larmee', t, 0.25, 0, vid.filter((q) => s * (q[0] - XJ) > 0)); larmes(L, 'larme', t, 0, 1.55, s > 0 ? 1 : 0); }
  L.soude([[XJ, -0.05, -26.6], [XJ, -0.05, 26.6]], 0.36, 'acier');
  for (const z of [-27.02, 27.02]) L.soude([[XR + 0.5, 0.03, z], [XC, 0.03, z]], 0.26);
  // Coins des rives soudés bout à bout sur toute la hauteur ; rives cousues au ventre.
  for (const [x, z] of PLAN) L.soude([[x, -RIVE + 0.3, z], [x, -0.2, z]], 0.36);
  // Traverses sous le pontage, de part et d'autre du ventre.
  for (const x of [-38, -24, 20, 33]) for (const s of [-1, 1]) L.b('rouge', 0.4, 6.5, x === 33 ? 6 : 8, x, -3.6, s * (x === 33 ? 21.5 : 23), 0.08);
  // Oreilles percées aux bouts.
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const x = sx < 0 ? XR : XF, z = sz * (sx < 0 ? 23.5 : 17.2);
    L.dans([x, -4.6, z], [0, sx < 0 ? Math.PI : 0, 0], () => {
      L.tole('rouge', arrondi([[0, -1.6], [5.2, -1.6, 1], [5.2, 1.6, 1], [0, 1.6]]), 1, 0, 0, 0, null, [rect(2.2, -0.75, 4, 0.75, 0.74)]);
      for (const s of [-1, 1]) L.soude([[0.05, -1.5, s * 0.55], [0.05, 1.5, s * 0.55]], 0.32);
    });
  }
  // Boue séchée : tassée dans l'angle des rives, plus épaisse aux coins, et au pied de ce qui est posé sur la tôle.
  const bz = rentre(PLAN, 0.02);
  L.depot([...bz, bz[0]], 0.02, 2.1, 1, { plein: 0.55 });
  for (const [p, l] of [[[CX - 8.7, CX + 8.7, CZ - 5.6, CZ + 5.6], 1.3], [[-32.6, 17.6, -22.1, -15.9], 1.5], [[-0.6, 19.6, 2.5, 6.3], 0.9], [[-0.6, 19.6, -9.3, -5.5], 0.9], [[-42.6, -39, -6.4, 6.4], 1], [[-36.8, -33.2, -6.4, 6.4], 1]]) L.pied(p, 0.02, l);
  // Flaque au pied du bloc, où finit la coulée du regard d'huile (support, bloc) : elle part de dessous le support.
  L.plaque(CX + 5, 0.05, CZ + 6.1, 2.7, 'huileSale', 0.78);
  // Coulures sous les trous et les coins, au dehors des rives.
  for (const s of [-1, 1]) L.coulures([-44, -30, -17, 12, 21, 29].map((x) => [x, -0.1, s * 27.5]), [0, 0, s], 4, 0.8, 'crasse', 0.32);
  // Passage : de l'avant du compartiment vers le bloc, le long du moteur, côté ligne d'air.
  const pas = (x, z) => 1.5 - Math.hypot(Math.max(-30 - x, 0, x - 27), z - (15.5 + 1.6 * Math.sin(x * 0.12))) / 5.5;
  return L.fin(SOL, { chassis: { bas: -RIVE, fond: VENTRE, z: 19, x: XF - 0.9 }, lustre: usurePas(pas), maille: { larmee: 5, rouge: 4 } });
}

function structure() {
  const L = new Lot();
  const pt = [[XR + 1.5, ZS - 1.5], [XC, ZS - 1.5], [XF - 1.5, ZF - 1.5]];
  for (const [x, z] of pt) for (const s of [-1, 1]) poteau(L, x, s * z, 0, H - 0.25, 3, [0.12]);
  // Ceinture du haut : plat de 4 po replié en cornière sous le toit ; ceinture du bas de 3 po.
  const tour = [[XR, -ZS], [XC, -ZS], [XF, -ZF], [XF, ZF], [XC, ZS], [XR, ZS]];
  const k = tour.map(([x, z]) => [x + (x === XR ? 0.19 : x === XF ? -0.19 : 0), z - Math.sign(z) * 0.19]);
  k.forEach((p, i) => {
    const q = k[(i + 1) % 6];
    rive(L, p, q, H - 4, H, 0.375);
    if (i !== 5) rive(L, p, q, 0.05, 3, 0.375);
    const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], l = Math.hypot(q[0] - p[0], q[1] - p[1]), a = Math.atan2(q[1] - p[1], q[0] - p[0]);
    L.b('rouge', l - 0.6, 0.25, 2, m[0] - Math.sin(a), H - 0.14, m[1] + Math.cos(a), 0.05, [0, -a, 0]);
  });
  L.b('rouge', 0.375, 4, 2 * ZS - 3, XC, H - 2, 0, 0.09);
  // Cordons : coins des deux ceintures, pied de la ceinture sur le pontage, ceintures cousues aux montants.
  tour.forEach(([x, z], i) => {
    L.soude([[x, H - 3.9, z], [x, H - 0.1, z]], 0.34);
    L.soude([[x, 0.15, z], [x, 2.95, z]], 0.34);
    const q = tour[(i + 1) % 6]; if (i !== 5) L.soude([[x, 0.02, z], [q[0], 0.02, q[1]]], 0.28);
  });
  for (const [x, z] of pt) for (const s of [-1, 1]) for (const y of [H - 4.02, 3.02]) L.soude([[x - 1.5, y, s * (z + 1.53)], [x + 1.5, y, s * (z + 1.53)]], 0.3);
  // Bout arrière : tôle à deux grandes fenêtres aux coins ronds.
  const w = ZS - 3, h = H - 4;
  L.dans([XR + 0.45, 0, 0], [0, Math.PI / 2, 0], () => {
    L.tole('rouge', [[-w, 0.1], [w, 0.1], [w, h], [-w, h]], 0.375, 0, 0, 0, null, [rect(-w + 3.6, 5, w - 3.6, 25.4, 5.5), rect(-w + 3.6, 31.6, w - 3.6, h - 3.4, 5.5)]);
  });
  // Tablettes pliées du compartiment avant : passage de câble, rebord rabattu sur trois côtés.
  for (const y of [24.5, 34.75]) {
    const bz = (x) => ZS - 0.5 - ((x - XC) * (ZS - ZF)) / (XF - XC);
    const xa = XC + 1.6, xb = XF - 3.1, xf = XF - 0.5;
    const d = [[XC + 0.25, ZS - 3.1], [xa, ZS - 3.1], [xa + 0.4, bz(xa + 0.4) - 0.2], [xb, bz(xb) - 0.2], [xb, ZF - 3.1], [xf, ZF - 3.1]];
    L.dalle('rouge', [...d, ...d.map(([x, z]) => [x, -z]).reverse()], 0.19, y, [rect(41.2, -12, 44.6, -7.2, 0.8)]);
    for (const s of [-1, 1]) rive(L, [xa + 0.4, s * (bz(xa + 0.4) - 0.1)], [xb, s * (bz(xb) - 0.1)], y - 1.35, y, 0.19);
    rive(L, [xf, -ZF + 3.1], [xf, ZF - 3.1], y - 1.35, y, 0.19);
    // Cordons autour des quatre montants, dessus et dessous, et aux deux coins du rebord.
    for (const s of [-1, 1]) for (const e of [y + 0.05, y - 0.24]) {
      L.soude([[XC + 0.3, e, s * (ZS - 3.05)], [XC + 1.55, e, s * (ZS - 3.05)], [XC + 1.55, e, s * (bz(xa + 0.4) - 0.3)]], 0.32);
      L.soude([[xb + 0.05, e, s * (bz(xb) - 0.3)], [xb + 0.05, e, s * (ZF - 3.05)], [xf, e, s * (ZF - 3.05)]], 0.32);
    }
  }
  // Goussets ajourés au pied des montants.
  const gus = [[0, 0], [9.5, 0], [9.5, 0.6], [0.8, 18], [0, 18]], jour = arrondi([[1.6, 2.4, 0.5], [6.1, 2.4, 0.5], [1.6, 11.6, 0.5]]);
  for (const s of [-1, 1]) {
    L.tole('rouge', gus, 0.375, XR + 3, 0.05, s * (ZS - 1.5), null, [jour]);
    L.tole('rouge', gus, 0.375, XC - 1.5, 0.05, s * (ZS - 1.5), [0, Math.PI, 0], [jour]);
    for (const f of [-1.27, -1.73]) for (const [x, d] of [[XR + 3.1, 1], [XC - 1.6, -1]]) L.soude([[x, 0.1, s * (ZS + f)], [x + d * 9.3, 0.1, s * (ZS + f)]], 0.32);   // pied, des deux côtés
    L.soude([[XR + 3.05, 0.2, s * (ZS - 1.27)], [XR + 3.05, 18, s * (ZS - 1.27)]], 0.34);
    L.soude([[XC - 1.55, 0.2, s * (ZS - 1.27)], [XC - 1.55, 18, s * (ZS - 1.27)]], 0.34);
  }
  // Plaque signalétique sur le montant avant, côté moteur.
  L.dans([XR + 1.5, 40, ZS + 0.02], null, () => plaqueSignal(L, 2.7, 3.6, ['MRI R-55', 'COMPRESSEUR', '35290000', '7 301,7 lb']));
  return L.fin(SOL);
}

function poutres() {
  const L = new Lot();
  const profil = (z, y, s, x0, l) => {
    const x = x0 + l / 2;                                              // tôle pliée en U, âme vers l'extérieur
    L.b('rouge', l, 6.5, 0.25, x, y, z, 0.1);
    for (const d of [-1, 1]) L.b('rouge', l, 0.25, 2, x, y + d * 3.12, z - s * 0.95, 0.08);
    for (const e of [x - l / 2, x + l / 2]) { L.soude([[e, y - 3.2, z + s * 0.13], [e, y + 3.2, z + s * 0.13]], 0.6); for (const d of [-1, 1]) L.soude([[e, y + d * 3.25, z + s * 0.1], [e, y + d * 3.25, z - s * 1.9]], 0.5); }
  };
  for (const s of [-1, 1]) profil(s * (ZS - 0.35), 24.5 + 3.25, s, XR + 3.05, 77.375 - 3.2);   // coupées entre les montants
  profil(0.95, H - 4 - 3.3, 1, XR + 0.66, 77.375);                             // 35283131, du bout arrière au compartiment
  for (const px of [XR + 8, -12, 24]) L.b('rouge', 4, 0.25, 6, px, H - 3.92, 0, 0.06);
  return L.fin(SOL);
}

function toit() {
  const L = new Lot(), pw = 39.6875, pd = 28.25, y = H + 0.07, vis = [];
  for (const i of [0, 1]) for (const s of [-1, 1]) {
    const x0 = XR - 0.1 + i * (pw + 0.06), z0 = s * (pd / 2 + 0.04);
    L.dalle('rougeDessus', rect(x0, z0 - pd / 2, x0 + pw, z0 + pd / 2, 0.3), 0.125, y + 0.0625);
    for (const u of [2, pw - 2]) for (const v of [1.2, pd - 1.2]) vis.push([x0 + u, y + 0.07, s * v]);
  }
  const xs = XR + 2 * pw + 0.05, zx = ZS - ((xs - XC) / (XF - XC)) * (ZS - ZF);
  L.dalle('rougeDessus', [[xs, -zx], [XF, -ZF], [XF, ZF], [xs, zx]], 0.125, y + 0.0625);
  L.vis(vis, 0.5, 'y');
  // Couvre-joint soudé au droit de la poutre du milieu.
  L.soude([[xs - 0.02, y + 0.07, -zx + 0.4], [xs - 0.02, y + 0.07, zx - 0.4]], 0.22);
  return L.fin(SOL);
}

function anneaux() {
  const L = new Lot();
  for (const [x, z, r] of [[XR, -ZS + 3.4, Math.PI], [XR, ZS - 3.4, Math.PI], [XF, -ZF + 3.4, 0], [XF, ZF - 3.4, 0]]) L.dans([x, H - 2.4, z], [0, r, 0], () => oreille(L, 'jaune'));
  return L.fin(SOL);
}

function jacks() {
  const L = new Lot();
  const tours = [0.35, -0.5, 1.1, 2.6];
  let i = 0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.dans([sx < 0 ? XR - 2.85 : XF + 2.85, 0, sz * (sx < 0 ? 18 : 13)], [0, sx < 0 ? Math.PI : 0, 0], () => {
    verin(L, { sol: SOL, bas: -7, haut: 14.5, mt: 'charbon', portee: 6.6, manivelle: 'charbon', tour: tours[i++] });
    // Plaque 3112650 et cornière 35060502, boulonnées sur la ceinture et la rive.
    L.b('rouge', 0.5, 12.5, 6.4, -1.78, -2.4, 0, 0.12);
    L.b('rouge', 0.85, 2.8, 5, -2.4, 1.6, 0, 0.12);
    for (const s of [-1, 1]) L.soude([[-1.5, -8.4, s * 1.55], [-1.5, 3.6, s * 1.55]], 0.28);
    L.vis([[-1.53, -7, -2.5], [-1.53, -7, 2.5], [-1.53, 2.6, -2.5], [-1.53, 2.6, 2.5]], 0.5, 'x');
  });
  return L.fin(SOL);
}

function cadrans() {
  const L = new Lot();
  // Boîte de 19 × 18 1/2 × 8 po posée sur la poutre, façade vers −Z, quatre manomètres en ligne.
  L.dans([-35.4, 31.1 + 9.25, -ZS + 5.2], [0, Math.PI, 0], () => {
    L.b('rouge', 19, 18.5, 7.8, 0, 0, -0.2, 0.28);
    L.b('rouge', 18.2, 17.7, 0.25, 0, 0, 3.82, 0.1);
    L.vis([-1, 0, 1].flatMap((a) => [-1, 1].map((b) => [a * 8.4, b * 8.2, 3.95])).concat([[-8.4, 0, 3.95], [8.4, 0, 3.95]]), 0.3, 'z');
    [0.55, 0.5, 0.31, 0.62].forEach((v, i) => L.dans([-6.75 + i * 4.5, 4.4, 3.95], null, () => manometre(L, 1.9, v, i === 3 ? '°C' : 'psi', i === 3 ? 160 : 200)));
    L.b('rouge', 19.4, 0.19, 2.6, 0, 9.4, 4.9, 0.05, [0.12, 0, 0]);             // casquette au-dessus des cadrans
    for (const s of [-1, 1]) L.b('rouge', 0.25, 1.4, 7, s * 8.6, -9.4, -0.2, 0.05);
  });
  // Un tube de mesure en cuivre par cadran, du dessous de la boîte à sa prise : deux au réservoir, un à la pression d'huile
  // du carter, un à la sonde de température du refoulement (affectation supposée).
  const zb = -20.6, tube = (x, pts, p, d) => {
    L.compression([x, 31.15, zb], [0, -1, 0], 0.15); L.compression(p, d, 0.15);
    L.tuyau('laiton', [[x, 31.2, zb], ...pts, p.map((v, i) => v + d[i] * 0.1)], 0.13, 1.1, 8);
  };
  for (const k of [0, 1]) { const x = -41.4 + k * 1.9, z = -5.4 - k * 0.3; tube(x, [[x, 21.5 - k, zb], [x, 20 - k, z]], [x, 15.6, z], [0, 1, 0]); }
  tube(-35.4, [[-35.4, 27.4, zb], [-35.4, 26.6, -13.2], [PH[0], 26.6, -13.2], [PH[0], PH[1], -13.2]], PH, [0, 0, -1]);
  tube(-32.6, [[-32.6, 29.4, zb], [-32.6, 29.4, TR[2]], [TR[0] - Math.sin(TT) * 3.4, 29.4, TR[2]]], TR, [-Math.sin(TT), Math.cos(TT), 0]);
  return L.fin(SOL);
}

function support() {
  const L = new Lot();
  // Base de 17 1/8 × 10 3/4 po, soudée au frame ; barres rondes 352100301 en bout.
  L.b('rouge', 17.125, 0.5, 10.75, CX, 2.45, CZ, 0.1);
  for (const s of [-1, 1]) {
    L.b('rouge', 17.125, 2.15, 0.375, CX, 1.12, CZ + s * 5.18, 0.08);
    L.soude([[CX - 8.5, 0.12, CZ + s * 5.5], [CX + 8.5, 0.12, CZ + s * 5.5]], 0.3);
    L.c('acier', 0.5, 10.75, 'z', CX + s * 8.3, 1.7, CZ, { seg: 18 });
    L.b('rouge', 0.375, 2.15, 10, CX + s * 6.2, 1.12, CZ, 0.08);
  }
  L.filet([[CX + 5, 2.72, CZ + 4.6], [CX + 5, 2.72, CZ + 5.4], [CX + 5, 0.06, CZ + 5.41]], 1.9, 0.82);
  return L.fin(SOL);
}

/** Bloc à trois cylindres en W ; collecteur d'admission à l'arrière (−Z), refoulement devant (+Z). */
function bloc() {
  const L = new Lot(), A = 1.0, m = 'rougeBloc';
  L.dans([CX, CY, CZ], null, () => {
    // Carter coulé : facettes d'appui des cylindres, portées de paliers, nervures, pattes.
    const c = [[-7.4, -9.6, 0.8], [7.4, -9.6, 0.8], [7.6, -2.2, 1], [6.9, 0.55, 0.4], [3.35, 6, 0.3], [-3.35, 6, 0.3], [-6.9, 0.55, 0.4], [-7.6, -2.2, 1]];
    L.tole(m, arrondi(c), 10.4, 0, 0, 0, null, [], 0.45);
    L.b(m, 16.6, 1, 11.4, 0, -9.8, 0, 0.3);
    L.vis([-1, 1].flatMap((a) => [-1, 1].map((b) => [a * 7.4, -9.3, b * 4.6])), 0.6, 'y');
    for (const s of [-1, 1]) {
      L.t(m, [[0, 0], [5.4, 0], [5.4, 0.45], [4.9, 0.7], [3.1, 0.9], [2.7, 1.6], [0, 1.6]], s > 0 ? 'z' : '-z', 0, -1.6, s * 5.6, 44);
      L.vis(Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * 6.283; return [Math.cos(a) * 4.85, -1.6 + Math.sin(a) * 4.85, s * 6.12]; }), 0.4, s > 0 ? 'z' : '-z');
      for (const x of [-6.2, 6.2]) L.b(m, 0.45, 5.4, 0.6, x, -6.2, s * 5.75, 0.12);
    }
    // Regard et bouchons d'huile, jauge, reniflard, plaque.
    L.t('chrome', [[0, 0], [1.05, 0], [1.05, 0.3], [0.8, 0.42], [0.75, 0.2], [0, 0.2]], 'z', 4.9, -7.2, 5.6, 28);
    L.c('jaune', 0.72, 0.05, 'z', 4.9, -7.2, 5.85);
    L.six('acier', 1.1, 0.6, 'z', -4.9, -8.2, 5.9);
    L.t('plastique', [[0, 0], [0.55, 0], [0.55, 1.1], [1.0, 1.2], [1.0, 2.3], [0.75, 2.5], [0, 2.5]], 'x', 7.4, -3.4, 2.6, 20);
    L.dans([0, -7.1, 5.72], null, () => plaqueSignal(L, 3.4, 1.7, ['R-55', 'HUILE : VÉRIFIER', 'AVANT DÉMARRAGE']));
    // Cylindres : ailettes carrées serrées (photo).
    for (const a of [-A, 0, A]) L.dans([0, 0, 0], [0, 0, -a], () => {
      cylindre(L, m, { r0: 7, n: 10, p: 0.5, d: 3.85, alesage: 2.75, fut: 'rougeCreux' });
      const y = RC;
      for (const s of [-1, 1]) {                                              // brides des deux collecteurs
        L.b(m, 2.8, 1.7, 0.7, 0, y, s * 3.8, 0.15);
        L.c('galva', 0.8, 1.7, 'z', 0, y, s * 4.4, { seg: 20 });
        L.vis([[-1.05, y, s * 4.12], [1.05, y, s * 4.12]], 0.32, s > 0 ? 'z' : '-z');
      }
    });
    const arc = (r0, z, rayon) => {
      const pts = [];
      for (let i = 0; i <= 26; i++) { const a = -A - 0.17 + ((2 * A + 0.34) * i) / 26; pts.push([Math.sin(a) * r0, Math.cos(a) * r0, z]); }
      return [pts, rayon];
    };
    const [pr, rr] = arc(RC, 5.2, 0.85), [pa, ra] = arc(RC, -5.4, 1.15);
    L.tuyau('galva', pr, rr, 0.1); L.tuyau(m, pa, ra, 0.1);
    for (const a of [-A, 0, A]) for (const [z, r] of [[5.2, 1.05], [-5.4, 1.35]]) L.dans([Math.sin(a) * RC, Math.cos(a) * RC, z], [0, 0, -a], () => L.c(z > 0 ? 'galva' : m, r, 2.3, 'x', 0, 0, 0, { seg: 24 }));
    L.dans([pr[0][0], pr[0][1], 5.2], [0, 0, A + 0.17], () => L.six('galva', 2.1, 1.0, 'x', -0.35, 0, 0));       // bouchon
    L.dans([pa[0][0], pa[0][1], -5.4], [0, 0, A + 0.17], () => L.t(m, [[0, 0], [1.5, 0], [1.5, 0.35], [1.1, 0.5], [0, 0.5]], '-x', 0, 0, 0, 24));
    {
      const n = pa.length - 1;                                                // bout droit de l'admission : tampon boulonné
      L.dans([pa[n][0], pa[n][1], -5.4], [0, 0, -A - 0.17], () => L.t(m, [[0, 0], [1.5, 0], [1.5, 0.35], [1.1, 0.5], [0, 0.5]], 'x', 0, 0, 0, 24));
      // Bossages des sondes : température sur le refoulement, pression d'huile derrière le carter.
      L._oriente(v3(-Math.sin(TT) * RC, Math.cos(TT) * RC, 5.2), v3(-Math.sin(TT) * 20, Math.cos(TT) * 20, 5.2), () => L.t('galva', [[0, 0.6], [0.55, 0.6], [0.5, 0.82], [0, 0.82]], 'y', 0, 0, 0, 18));
      L.t(m, [[0, 0], [0.75, 0], [0.62, 0.75], [0, 0.75]], '-z', PH[0] - CX, PH[1] - CY, -5.15, 20);
    }
    // Vilebrequin et volant dans le garde.
    L.c('acier', 1.15, 9, 'z', 0, 0, -11.5, { seg: 24 });
  });
  // Huile : suintement sous la bride de palier, les brides de cylindre et la jauge, jusqu'au pied.
  L.coulures([[CX - 3.6, CY - 6.0, CZ + 5.25], [CX - 1.2, CY - 6.9, CZ + 5.25], [CX + 2.7, CY - 6.5, CZ + 5.25], [CX + 5.2, CY - 8.2, CZ + 5.25], [CX + 4.6, CY + 1.6, CZ + 5.25], [CX - 5.0, CY + 1.2, CZ + 5.25], [CX - 1.8, CY + 4.6, CZ + 5.25], [CX + 1.4, CY + 5.0, CZ + 5.25]], [0, 0, 1], 4.4, 0.8, 'huileSale', 0.75);
  L.coulures([[CX + 7.62, CY - 3.6, CZ + 2.6], [CX + 7.62, CY - 3.0, CZ - 1.4]], [1, 0, 0], 5, 0.7, 'huileSale', 0.7);
  // Coulée principale : du regard d'huile à la semelle du bloc ; elle continue sur le support jusqu'à la flaque du plancher.
  L.filet([[CX + 4.9, CY - 8.2, CZ + 5.24], [CX + 4.9, CY - 9.28, CZ + 5.26], [CX + 5, CY - 9.27, CZ + 5.72], [CX + 5, CY - 10.3, CZ + 5.73]], 1.6, 0.82);
  // Tubulure d'admission venue de fonderie, bourrelet au bout pour le boyau annelé.
  L._oriente(v3(...TP), v3(...TB), () => L.t('rougeBloc', [[1.15, 0], [1.32, 0.9], [1.28, 2.2], [1.46, 2.9], [1.46, 5.0], [1.4, 5.2], [1.28, 5.2], [1.28, 3]], 'y', 0, 0, 0, 32));
  L.dans([CX, CY, 0], null, () => volant(L, 'fonte', 8.6, 3, ZB));
  return L.fin(SOL, { graisse: 1.6 });
}

function moteurElectrique() {
  const L = new Lot();
  // Châssis de tension : deux rails percés de lumières.
  for (const s of [-1, 1]) {
    const z = MZ + s * 5.9;
    L.b('acier', 20, 0.35, 3.6, MX, 0.28, z, 0.06);
    for (const e of [-1, 1]) L.b('acier', 20, 0.8, 0.35, MX, 0.8, z + e * 1.6, 0.06);
    L.c('boulon', 0.3, 5, 'x', MX + 9.6, 0.95, z, { seg: 12 });
    L.six('boulon', 0.85, 0.5, 'x', MX + 11.8, 0.95, z);
  }
  L.dans([MX, MY, MZ], null, () => {
    moteur(L, 'vertMoteur', { R: 6.9, lg: 17, hp: 8.8, ail: 1.75, sortie: 8, rp: 3.6, gorges: 3, zp: ZB - MZ });
    L.dans([0, 0, 0], [0, 0, 0.62], () => { L.b('vertMoteur', 1.9, 3.4, 4.8, 7.9, 0, 2, 0.12); L.dans([8.86, 0, 2], [0, Math.PI / 2, 0], () => plaqueSignal(L, 4.4, 2.9, ['MOTEUR ÉLECTRIQUE', 'TYPE TEFC', '3 PHASES'])); });
  });
  courroies(L, [CX, CY], 8.45, [MX, MY], 3.45, 3, ZB);
  // Câble : boîte à bornes, passage des deux tablettes, côté du boîtier électrique ; il pend entre les deux.
  L.cordon(prise([MX + 3.2, 20.4, 0.8], [1, 0, 0]), prise([35.6, 43.2, -7.05], [0, 0, -1]), 0.46, {
    via: [[21, 15.5, -4], [30, 12.5, -9], [38, 14.5, -10.4], [42.9, 24.5, -9.6], [42.9, 34.8, -9.6], [41, 39.6, -11.6], [37.2, 42.8, -12.4]], colliers: [[42.9, 24.5, -9.6], [42.9, 34.8, -9.6]], mou: 1.02,
  });
  return L.fin(SOL);
}

function garde() {
  const L = new Lot(), zAv = -22, zAr = -16;
  // Contour de la vue générale : 50 × 24 po, haut arrondi côté moteur, grille devant le volant.
  const ext = arrondi([[-32.5, 0.5, 0.8], [17.5, 0.5, 0.8], [17.5, 24, 10], [-32.5, 24, 2.6]], 12);
  const int = rentre(ext, 0.16), levre = rentre(ext, 1.1);
  const trou = [CX, CY, 8.8];
  L.tole('jaune', ext, 0.14, 0, 0, zAv, null, [trou]);
  L.tole('jaune', ext, zAr - zAv, 0, 0, (zAv + zAr) / 2, null, [int]);
  L.tole('jaune', ext, 0.14, 0, 0, zAr, null, [levre]);
  // Cadre de la grille : anneau rapporté boulonné, métal déployé derrière.
  const an = Array.from({ length: 56 }, (_, i) => [CX + Math.cos((i / 56) * 6.2832) * 10, CY + Math.sin((i / 56) * 6.2832) * 10]);
  L.tole('jaune', an, 0.16, 0, 0, zAv - 0.15, null, [trou]);
  deploye(L, 'jaune', 8.95, CX, CY, zAv + 0.02);
  L.vis(Array.from({ length: 8 }, (_, i) => [CX + Math.cos((i + 0.5) * 0.7854) * 9.4, CY + Math.sin((i + 0.5) * 0.7854) * 9.4, zAv - 0.23]), 0.34, '-z');
  L.vis([[-31.2, 1.8], [-31.2, 22.6], [-9, 1.6], [4, 1.6], [16.2, 1.8], [16.2, 13], [-6, 23], [6, 22.9]].map(([x, y]) => [x, y, zAv - 0.07]), 0.36, '-z');
  // Pattes au plancher.
  for (const x of [-29, -8, 14]) { L.b('jaune', 3, 0.25, 2.4, x, 0.2, zAr + 1.1, 0.05); L.b('jaune', 3, 2.6, 0.25, x, 1.5, zAr + 0.12, 0.05); L.vis([[x, 0.32, zAr + 1.3]], 0.4, 'y'); }
  L.libre(imprime(17, 7.4, (x, w, h) => {
    x.clearRect(0, 0, w, h); x.fillStyle = '#f1ede2'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = `900 ${h * 0.98}px "Arial Black", Arial, sans-serif`; x.fillText('MRI', w / 2, h * 0.54, w * 0.96);
  }, { transparent: true }), [2.6, 11.2, zAv - 0.085], [0, Math.PI, 0]);
  return L.fin(SOL, { graisse: 0.5 });
}

function reservoir() {
  const L = new Lot(), xa = XR + 5.2, xb = XR + 14, y = 9.5, r = 8;
  cuve(L, 'galvaPeint', xa, xb, y, 0, r);
  for (const x of [xa + 1.5, xb - 1.5]) berceau(L, 'rouge', x, y, 0, r, 11);                // support MR000020-90
  L.dans([xa + 2.2, y + r - 0.1, 0], null, () => soupape(L));
  // Bossages soudés : entrée de côté, purge dessous, manomètres.
  L.t('galvaPeint', [[0, 0], [1.5, 0], [1.35, 1.2], [0, 1.2]], 'z', -38, y + 0.4, r - 0.35, 24);
  L.c('galva', 0.45, 1.5, 'y', xa + 5, y - r - 0.4, 2.2, { seg: 16 });
  vanne(L, 0.75, 'z', [xa + 5, y - r + 0.05, 3.6]);
  for (const k of [0, 1]) L.c('galvaPeint', 0.5, 0.8, 'y', -41.4 + k * 1.9, y + r * 0.72, -5.4 - k * 0.3);
  // Sortie d'air 2 po par la fenêtre arrière, vanne à bille.
  L.c('galva', 1.19, 8, 'x', XR + 0.5, y + 1.5, 0, { seg: 24 });
  manchon(L, 1.19, 'x', XR - 2.6, y + 1.5, 0, 1.9);
  vanne(L, 2.1, 'x', [XR - 6.0, y + 1.5, 0], [0, Math.PI, 0]);
  return L.fin(SOL);
}

function ligne() {
  const L = new Lot(), Y = 17.2, Z = 20.6, fx = -38;
  // Filtre Parker (tête jaune, cuve grise) pendu à la poutre par une équerre boulonnée.
  L.dans([fx, Y, Z], null, () => filtre(L, { tete: 'jaune', cuve: 'alu', r: 1.95, h: 10, marque: 'Parker' }));
  L.b('rouge', 4.4, 9, 0.25, fx, 23.4, Z + 3.9, 0.06);
  L.b('rouge', 4.4, 0.25, 5.4, fx, 19.0, Z + 1.3, 0.06);
  L.vis([[fx - 1.4, 26.6, Z + 3.77], [fx + 1.4, 26.6, Z + 3.77]], 0.42, '-z');
  L.vis([[fx - 1.4, 19.12, Z], [fx + 1.4, 19.12, Z]], 0.36, 'y');
  // Tuyauterie filetée galvanisée : bouchon, filtre, té, vanne à actionneur, coude.
  L.c('galva', 0.95, 2.2, 'x', fx - 4.2, Y, Z, { seg: 22 });
  L.t('galva', [[0, 0], [1.3, 0], [1.3, 1.1], [0, 1.1]], '-x', fx - 4.9, Y, Z, 24); L.six('galva', 1.1, 0.7, 'x', fx - 6.3, Y, Z);
  L.c('galva', 0.95, 7, 'x', -31.8, Y, Z, { seg: 22 });
  manchon(L, 0.95, 'x', -33, Y, Z, 1.6);
  L.t('galva', [[0, -2.1], [1.4, -2.1], [1.45, -1.5], [1.25, -1.3], [1.25, 1.3], [1.45, 1.5], [1.4, 2.1], [0, 2.1]], 'x', -27, Y, Z, 28);
  L.t('galva', [[0, 0], [1.25, 0], [1.25, 1.3], [1.45, 1.5], [1.4, 2.1], [0, 2.1]], '-y', -27, Y, Z, 28);
  L.c('galva', 0.95, 4, 'x', -25, Y, Z, { seg: 22 });
  // Vanne à bille en laiton, arcade et actionneur pneumatique bleu.
  L.t('laiton', [[0, -2.1], [1.45, -2.1], [1.5, -1.3], [1.75, -1.0], [1.8, 0], [1.75, 1.0], [1.5, 1.3], [1.45, 2.1], [0, 2.1]], 'x', -21, Y, Z, 32);
  for (const s of [-1, 1]) L.six('laiton', 3.0, 0.9, 'x', -21 + s * 1.75, Y, Z);
  for (const s of [-1, 1]) L.b('acier', 0.25, 2.2, 1.7, -21 + s * 0.95, Y + 2.5, Z, 0.05);
  L.b('acier', 2.3, 0.25, 2, -21, Y + 3.55, Z, 0.05);
  L.c('acier', 0.35, 2, 'y', -21, Y + 2.4, Z);
  L.dans([-21, Y + 5.0, Z], null, () => {
    L.b('bleuVif', 4.6, 2.7, 2.9, 0, 0, 0, 0.5);
    for (const s of [-1, 1]) { L.b('bleuVif', 0.5, 2.9, 3.1, s * 2.5, 0, 0, 0.18); L.vis([-1, 1].flatMap((a) => [-1, 1].map((b) => [s * 2.75, a * 1.05, b * 1.15])), 0.22, s > 0 ? 'x' : '-x'); }
    for (let k = -3; k <= 3; k++) L.b('bleuVif', 0.14, 2.0, 0.22, k * 0.55, 0, 1.5, 0.04);
    L.c('plastique', 0.75, 0.55, 'y', 0, 1.6, 0); L.b('jaune', 1.3, 0.2, 0.3, 0, 1.95, 0, 0.05);
    L.b('plastique', 1.4, 1.5, 1.3, 0.4, 0, -2.0, 0.15);
  });
  L.c('galva', 0.95, 2.4, 'x', -18.2, Y, Z, { seg: 22 }); coude(L, [-16, Y, Z], [-1, 0, 0], [0, -1, 0], 0.95);
  // Boyaux 3/4 po à tresse inox (seule grosseur que donne la liste du surcompresseur, 3446039) : ils pendent du collecteur
  // de refoulement à la vanne, et du té au bossage du réservoir. Réductions six-pans aux bouts des tuyaux de 1 1/2 po.
  const c = COLL(CZ + 5.2);
  L._oriente(v3(...c), v3(c[0] + DX, c[1] + DY, c[2]), () => L.six('galva', 2.0, 0.7, 'y', 0, 0.1, 0));
  L.six('galva', 2.2, 0.7, 'y', -16, Y - 2.5, Z);
  L.flexible(prise([c[0] + DX * 0.45, c[1] + DY * 0.45, c[2]], [DX, DY, 0]), prise([-16, Y - 2.85, Z], [0, -1, 0]), 0.62, { via: [[-7.0, 4.4, 6.5], [-11, 1.4, 13], [-15.6, 4.4, 20]], mou: 1.09 });
  L.flexible(prise([-27, Y - 2.1, Z], [0, -1, 0]), prise([-38, 9.9, 8.85], [0, 0, 1]), 0.62, { versB: [1, -1, 1], arc: [0.3, 0.7] });
  // Câble du solénoïde : le long de la poutre, puis par le montant et la tablette.
  L.cable([[-20.6, Y + 5, Z - 2.6], [-20.55, Y + 5, Z - 3.9], [-19.2, Y + 5, Z - 4.7], [-17.2, Y + 5.1, Z - 3.4], [-14.4, 22.8, 22.6], [-9, 24.18, 26.6], [-6, 24.2, 26.9], [5, 24.2, 26.9], [18, 24.2, 26.9], [21, 24.15, 26.7], [27, 23.2, 23.8], [31.5, 21.4, 19], [38, 20.6, 8], [41.6, 19, -3], [43.6, 21.6, -8.8], [43.9, 26, -9.6], [43.9, 34, -9.8], [42.6, 40.6, -10.6], [40.8, 43, -9.6], [40, 43.2, -7.1]], 0.2);
  // Colliers vissés sous l'aile de la poutre (dessous à 24 1/2 po).
  for (const x of [-6, 5, 18]) { L.b('acier', 0.55, 0.1, 1.5, x, 24.46, 27.25, 0.03); L.c('acier', 0.29, 0.55, 'x', x, 24.2, 26.9, { seg: 16 }); L.vis([[x, 24.42, 27.65]], 0.26, '-y'); }
  return L.fin(SOL);
}

function electrique() {
  const L = new Lot();
  // Boîtier inox NEMA 4 sur la tablette du haut, porte vers l'avant.
  L.dans([37.4, 34.8 + 9.05, 0], [0, Math.PI / 2, 0], () => {
    L.b('inox', 14, 17.6, 7.7, 0, 0, 0, 0.2);
    L.b('inox', 14.5, 18.1, 0.75, 0, 0, 4.1, 0.16);
    L.b('caoutchouc', 14.0, 17.6, 0.12, 0, 0, 3.75);
    for (const y of [-6.4, 6.4]) { L.c('inox', 0.27, 2.6, 'y', -7.4, y, 3.8, { seg: 16 }); L.b('inox', 0.9, 2.4, 0.12, -6.9, y, 4.5, 0.03); }
    for (const [x, y] of [[7.35, 5.6], [7.35, -5.6]]) { L.b('inox', 0.8, 1.5, 1.3, x, y, 3.9, 0.12); L.vis([[x, y, 4.55]], 0.3, 'z'); }
    // Poignée à cadenas et plaque.
    L.t('plastique', [[0, 0], [1.1, 0], [1.1, 0.25], [0.8, 0.4], [0, 0.4]], 'z', 4.6, 0, 4.47, 28);
    L.b('plastique', 0.55, 3.2, 0.6, 4.6, -0.7, 5.0, 0.18);
    L.b('inox', 0.9, 1.3, 0.14, 6.3, 0, 4.56, 0.04); L.c('creux', 0.2, 0.05, 'z', 6.3, 0.2, 4.64, { seg: 14 });
    L.dans([-1.6, 3.6, 4.48], null, () => plaqueSignal(L, 5, 2.6, ['1418N4SSM8', 'BOÎTIER NEMA 4', 'ACIER INOXYDABLE']));
    for (const x of [-5, 5]) L.b('inox', 1.3, 0.14, 9.4, x, -8.9, 0, 0.03);
    L.vis([[-5, -8.8, 4.3], [5, -8.8, 4.3], [-5, -8.8, -4.3], [5, -8.8, -4.3]], 0.3, 'y');
  });
  return L.fin(SOL);
}

function admission() {
  const L = new Lot(), x = 34.6;
  // Plaque de 14 5/16 po sous la tablette (détail A), quatre trous, deux brides qui tiennent le filtre.
  L.b('rouge', 0.25, 14.3125, 11.4, x + 4.3, 24.3 - 7.16, 0, 0.06);
  L.vis([-1, 1].flatMap((a) => [-1, 1].map((b) => [x + 4.17, 17.1 + a * 6.3, b * 4.9])), 0.33, '-x');
  for (const y of [17.2, 20.9]) { L.t('acier', [[3.16, -0.45], [3.32, -0.45], [3.32, 0.45], [3.16, 0.45], [3.16, -0.45]], 'y', x, y, 0, 44); L.b('acier', 1.3, 0.9, 2.2, x + 3.7, y, 0, 0.08); L.b('boulon', 0.8, 0.5, 0.7, x - 3.4, y, 0, 0.1); }
  // Filtre à cartouche : corps, couvercle à ouïes, réducteur, colliers, adaptateur 45°.
  L.t('charbon', [[0, 15.2], [2.0, 15.2], [3.1, 16.1], [3.15, 16.3], [3.15, 22], [0, 22]], 'y', x, 0, 0, 44);
  L.t('charbon', [[0, 21.8], [3.45, 21.8], [3.5, 22.1], [3.5, 23.1], [3.2, 23.5], [1.2, 23.75], [0, 23.75]], 'y', x, 0, 0, 44);
  for (let k = 0; k < 20; k++) { const a = (k / 20) * 6.2832; L.b('creux', 0.05, 0.75, 0.4, x + Math.cos(a) * 3.49, 22.55, Math.sin(a) * 3.49, 0, [0, -a, 0]); }
  L.c('caoutchouc', 1.85, 2.2, 'y', x, 14.3, 0);
  for (const y of [13.7, 14.9]) L.tore('acier', 1.9, 0.12, 'y', x, y, 0);
  const f = [x - 2.4, 9.8, -1.6], y0 = 12.4;                                   // coude 45° court : la crosse reste bien au-dessus du plancher
  L.tuyau('acier', [[x, 13.4, 0], [x, y0, 0], f], 1.45, 1.8, 24);
  // Boyau annelé 3 po : de la tubulure du bloc, il passe au-dessus du bout d'arbre du moteur, derrière l'anneau de levage,
  // puis redescend en crosse jusqu'à l'adaptateur du filtre. Rien au plancher ni contre le garde-courroie.
  L.annele(prise(f, [f[0] - x, f[1] - y0, f[2]]), prise(TB, TD), 1.55, {
    trace: [[f[0] - 6.0, f[1] - 6.5, f[2] - 4.0], [21.4, 22.6, -11], [8, 23.6, -10.9], [TB[0] + TD[0] * 5, TB[1] + TD[1] * 5, TB[2]]], rayon: 7.7,
  });
  return L.fin(SOL);
}

function essieu() {
  const L = new Lot(), y = -15;
  // Arbre soudé de 56 1/8 po, sièges soudés sous le ventre, fusées et flasques de moyeu.
  // Hors tout 57 po et arbre de 56 1/8 po d'un bout à l'autre : les roues logent donc sous le plancher, entre le ventre
  // (38 po) et les rives (55 po). Voie de 46 1/2 po, pneu de 6 1/2 po (jeu de 1/2 po à la rive) : déduits.
  const zr = 23.25;
  L.b('rouge', 4, 4, 38.2, 0, y, 0, 0.35);
  for (const s of [-1, 1]) {
    for (const d of [-1, 1]) L.tole('rouge', [[-5, 0], [5, 0], [2, 3.6], [-2, 3.6]], 0.375, 0, y - 1.7, s * (14 + d * 2.4));
    L.b('rouge', 11, 0.5, 6.4, 0, VENTRE - 0.1, s * 14, 0.1);
    L.vis([-1, 1].flatMap((a) => [-1, 1].map((b) => [a * 4.6, VENTRE - 0.35, s * 14 + b * 2.2])), 0.55, '-y');
    L.soude([[-2, y + 2, s * 19.1], [2, y + 2, s * 19.1], [2, y - 2, s * 19.1], [-2, y - 2, s * 19.1], [-2, y + 2, s * 19.1]], 0.3);
    L.c('acier', 1.25, 5, 'z', 0, y, s * 21, { seg: 24 });                    // fusée
    L.dans([0, y, s * zr], [0, s > 0 ? 0 : Math.PI, 0.31 * s], () => roue(L, 13.5, 6.5, 8.6, { n: 26, goujons: 6 }));
    L.t('galvaPeint', [[0, 0], [1.24, 0], [1.24, 1.0], [1.05, 1.28], [0, 1.31]], s > 0 ? 'z' : '-z', 0, y, s * 26.75, 28);   // chapeau, au bout de l'arbre
  }
  return L.fin(SOL);
}

function timon() {
  const L = new Lot(), a = new THREE.Vector3(XF + 0.2, -6, 0), b = new THREE.Vector3(XF + 43, -10, 0), l = a.distanceTo(b);
  L.b('rougeTube', 0.5, 8, 9, XF + 0.3, -5, 0, 0.1);
  L.vis([-1, 1].flatMap((u) => [-1, 1].map((w) => [XF + 0.55, -5 + u * 3.1, w * 3.6])), 0.6, 'x');
  L.dans([a.x, a.y, 0], [0, 0, Math.atan2(b.y - a.y, b.x - a.x)], () => {
    L.b('rougeTube', l, 4, 4, l / 2, 0, 0, 0.35);
    L.soude([[0.4, 2, -2], [0.4, 2, 2], [0.4, -2, 2], [0.4, -2, -2], [0.4, 2, -2]], 0.34);
    // Jambes de force vers les coins du frame (vue isométrique).
    for (const s of [-1, 1]) {
      const p = [0.2, 8.6], q = [17, 2.1], d = Math.hypot(q[0] - p[0], q[1] - p[1]);
      L.b('rougeTube', d, 2.5, 1.5, (p[0] + q[0]) / 2, 0, (s * (p[1] + q[1])) / 2, 0.2, [0, -s * Math.atan2(q[1] - p[1], q[0] - p[0]), 0]);
      L.soude([[14.6, 1.3, s * 2.25], [18.2, 1.3, s * 2.05]], 0.3);
    }
    L.b('rougeTube', 0.75, 6, 6, l + 0.3, 0, 0, 0.12);
    L.b('acier', 0.75, 6, 6, l + 1.05, 0, 0, 0.12);
    L.vis([-1, 1].flatMap((u) => [-1, 1].map((w) => [l + 1.43, u * 2.25, w * 2.25])), 0.6, 'x');
    L.dans([l + 1.4, 0, 0], null, () => oeil(L, 6, 2.5, 0.85));
  });
  return L.fin(SOL);
}

export default {
  P01(api) {
    const e = (x, y, z) => [x * PO, y * PO, z * PO];
    api.part('1', frame(), e(0, -14, 0));
    api.part('2', structure(), e(0, 0, 0));
    api.part('3', poutres(), e(0, 10, 0));
    api.part('4', toit(), e(0, 34, 0));
    api.part('5', anneaux(), e(0, 20, 0));
    api.part('6', jacks(), e(0, 0, 0));
    api.part('7', cadrans(), e(0, 8, -34));
    api.part('8', support(), e(0, 6, 0));
    api.part('9', bloc(), e(-6, 92, 0));
    api.part('10', moteurElectrique(), e(14, 0, 64));
    api.part('11', garde(), e(0, 0, -44));
    api.part('12', reservoir(), e(-56, 0, 0));
    api.part('13', ligne(), e(-14, 0, 40));
    api.part('14', electrique(), e(52, 14, 0));
    api.part('15', admission(), e(40, 0, 34));
    api.part('16', essieu(), e(0, -30, 0));
    api.part('17', timon(), e(30, 0, 0));
    return { view: { dir: [0.95, 0.5, 1] } };
  },
};
