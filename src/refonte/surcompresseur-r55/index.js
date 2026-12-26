// Surcompresseur R-55 Booster (Cubex / Machines Roger International), refait à neuf par Opus 5.6 d'après les cotes et la
// liste de pièces des pages F03 à F05 du manuel P15125-MRI. Relevé : RELEVE.md. Un repère de la liste P01 = une pièce.
// Cotes en pouces ; +X = timon et boîtier de commande ; côté −Z = garde-courroie ; Y = 0 au dessus du plancher.
import * as THREE from 'three';
import { Lot, PO, balai, imprime, prise, rentre, v3 } from '../_r55/lot.js';
import { manometre, plaqueSignal, roue, verin, moteur, volant, courroies, cylindre, cuve, berceau, soupape, vanne, manchon, ligneFiletee, filtre, griffes, poteau, oreille, oeil, rect, arrondi } from '../_r55/organes.js';

export const refonte = {
  date: '2026-12-22',
  sources: 'Manuel P15125-MRI, pages F03 (cotes hors tout, vues), F04 et F05 (vues éclatées, listes) ; cotes intérieures mesurées à l\'échelle ou estimées',
  usure: { vue: 'P01', options: { neuve: true, poussiere: 0 } },
};

const mm = (v) => v / 25.4;
const ESS = -3;                                  // essieu
const XR = -46.25, XF = 46.25;                   // cage
const BOUT = ESS + mm(2653.45);                  // bout de l'œil : 2653,45 mm devant l'essieu (F03)
const ARR = ESS - mm(1274.6);                    // bout arrière : 1274,60 mm derrière l'essieu (F03)
const ZS = mm(1541.45) / 2;                      // cadre de 1541,45 mm (F03)
const ZM = mm(2056.25) / 2;                      // 2056,25 mm aux manivelles (F03)
const SOL = -27.75;                              // plancher à 705 mm du sol (mesuré)
const H = mm(2018.22) + SOL;                     // toit à 2018,22 mm du sol (F03)
const XH = XF - 14;                              // début du capot incliné
const VENTRE = -13, VZ = 15.5;                   // caisson bas entre les roues (vue de bout)
const MX = 18, MY = 11.5, MZ = 1;                // moteur
const BX = -14, BY = 11.5, BZ = -2;              // vilebrequin
const ZG = -21;                                  // plan des courroies
const TX = [-38, -21], TY = 17.5, TZ = 14, TR = 8.25;   // réservoir

function rive(L, a, b, y0, y1, ep, mt = 'rouge') {
  const l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  L.b(mt, l, y1 - y0, ep, (a[0] + b[0]) / 2, (y0 + y1) / 2, (a[1] + b[1]) / 2, 0.09, [0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0]);
}

function plancher() {
  const L = new Lot(), c = [[XR, -ZS], [XF, -ZS], [XF, ZS], [XR, ZS]];
  c.forEach((p, i) => { const q = c[(i + 1) % 4], k = (r) => [r[0] - Math.sign(r[0]) * 0.19, r[1] - Math.sign(r[1]) * 0.19]; rive(L, k(p), k(q), -3.5, 0.02, 0.375); });
  for (const s of [-1, 1]) { L.b('rouge', XF - XR - 0.8, 0.3, 2, 0, -3.35, s * (ZS - 1.3), 0.07); L.soude([[XR + 0.4, 0.03, s * (ZS - 0.4)], [XF - 0.4, 0.03, s * (ZS - 0.4)]], 0.26); }
  const vid = []; for (const x of [-42, -2, 32]) for (const z of [-26.4, 26.4]) vid.push([x, z, 0.75]);
  L.dalle('rougeDessus', c.map(([x, z]) => [x * 0.993, z * 0.99]), 0.375, 0.02, vid);
  for (const x of [-34, -18, 14, 30]) for (const s of [-1, 1]) L.b('rouge', 0.4, 2.8, 13.6, x, -1.8, s * 22.6, 0.06);
  // Caisson bas aux bouts relevés, cordons aux plis.
  const v = [[XR + 2, -3.4], [XR + 8, VENTRE], [XF - 8, VENTRE], [XF - 2, -3.4]];
  L.tole('rouge', [...v, [XF - 2, -0.4], [XR + 2, -0.4]], 2 * VZ, 0, 0, 0, null, [], 0.12);
  for (const s of [-1, 1]) L.soude(v.map(([x, y]) => [x, y, s * (VZ + 0.1)]), 0.3);
  // Fourreau du timon : tube carré, collet de renfort, trou de goupille.
  L.b('rouge', 28, 5.4, 5.4, XF - 13.4, -6.25, 0, 0.35);
  L.b('rouge', 1.2, 6.2, 6.2, XF + 0.2, -6.25, 0, 0.25);
  // Coins des rives soudés sur toute la hauteur ; joint des deux tôles du plancher, soudé et meulé, entre bloc et moteur.
  for (const [x, z] of c) L.soude([[x, -3.4, z], [x, -0.1, z]], 0.34);
  L.soude([[0.6, 0, -ZS + 0.4], [0.6, 0, ZS - 0.4]], 0.32);
  // Boue séchée dans l'angle du plancher (les montants l'arrêtent) et au pied de ce qui est posé.
  const d = 0.5; L.depot([[XR + d, -ZS + d], [XF - d, -ZS + d], [XF - d, ZS - d], [XR + d, ZS - d], [XR + d, -ZS + d]], 0.03, 1.8, 1, { plein: 0.5, haut: 0.06 });
  for (const [p, l] of [[[BX - 10.6, BX + 10.6, BZ - 9.2, BZ + 9.2], 1.3], [[MX - 11.6, MX + 11.6, 7.3, 11.5], 1], [[MX - 11.6, MX + 11.6, -9.5, -5.3], 1], [[BX - 12.7, MX + 7.5, ZG - 3.5, ZG + 2.7], 1.5], [[-36.5, -32.7, 7.4, 20.6], 1], [[-26.3, -22.5, 7.4, 20.6], 1], [[XF - 11.8, XF - 3.9, -13.3, -10.7], 0.8], [[XF - 11.8, XF - 3.9, 10.7, 13.3], 0.8], [[25, 30.2, 22.4, 27.8], 0.8]]) L.pied(p, 0.03, l);
  for (const x of [-20, 4, 29]) for (const s of [-1, 1]) L.depot([[x - 1.55, s * (ZS - 0.4)], [x - 1.55, s * (ZS - 3.05)], [x + 1.55, s * (ZS - 3.05)], [x + 1.55, s * (ZS - 0.4)]], 0.03, 0.9, s, { graine: x });
  // Flaque au pied du support, où finit la coulée du regard d'huile du bloc.
  L.plaque(BX + 5.6, 0.07, BZ + 9.8, 2.5, 'huileSale', 0.78);
  for (const s of [-1, 1]) L.coulures([-40, -27, -12, 9, 20, 36].map((x) => [x, -0.1, s * ZS]), [0, 0, s], 2.4, 0.8, 'crasse', 0.32);
  return L.fin(SOL, { chassis: { bas: -3.5, fond: VENTRE, z: VZ, x: XF - 0.9 }, maille: { rouge: 5, rougeDessus: 5 } });
}

function cadre() {
  const L = new Lot(), z = ZS - 1.5, xs = [XR + 1.5, -20, 4, 29, XF - 1.5];
  for (const x of xs) for (const s of [-1, 1]) poteau(L, x, s * z, 0, x > XF - 2 ? H - 9.6 : H - 3.1, 3, x > XF - 2 ? [0.12] : [0.12, H - 3.1]);
  const lisse = (a, b, y, d = 3, h = 3) => {                                 // tube entre deux points du plan, soudé aux bouts
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]), r = -Math.atan2(b[1] - a[1], b[0] - a[0]);
    L.dans([(a[0] + b[0]) / 2, y, (a[1] + b[1]) / 2], [0, r, 0], () => {
      L.b('rougeTube', l, h, d, 0, 0, 0, 0.32);
      for (const e of [-1, 1]) L.soude([[e * (l / 2), -h / 2, -d / 2], [e * (l / 2), h / 2, -d / 2], [e * (l / 2), h / 2, d / 2], [e * (l / 2), -h / 2, d / 2], [e * (l / 2), -h / 2, -d / 2]], 0.38);
    });
  };
  for (const s of [-1, 1]) {
    lisse([XR, s * z], [XH, s * z], H - 1.7);
    for (let i = 0; i < 4; i++) lisse([xs[i] + 1.5, s * z], [xs[i + 1] - 1.5, s * z], 25.2);           // lisse à mi-hauteur, coupée aux montants
    const a = [XH, H - 1.7], b = [XF - 1.5, H - 9.8];
    L.b('rougeTube', Math.hypot(b[0] - a[0], b[1] - a[1]) + 2.2, 3, 3, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, s * z, 0.32, [0, 0, Math.atan2(b[1] - a[1], b[0] - a[0])]);
  }
  lisse([XR + 1.5, -z + 1.5], [XR + 1.5, z - 1.5], H - 1.7);
  lisse([XR + 1.5, -z + 1.5], [XR + 1.5, z - 1.5], 25.2);
  lisse([XH - 1.5, -z + 1.5], [XH - 1.5, z - 1.5], H - 1.7);
  lisse([XF - 1.5, -z + 1.5], [XF - 1.5, z - 1.5], H - 11.2);
  for (const x of [-4, 14]) lisse([x, -z + 1.5], [x, z - 1.5], 25.4, 2, 2);                            // appuis de l'admission et des filtres
  for (const x of [-4, 14]) for (const s of [-1, 1]) L.b('rouge', 3, 2, 0.3, x, 25.4, s * (z - 1.62), 0.05);
  // Plats qui portent le bloc de distribution, entre la lisse et le haut.
  for (const x of [-39.4, -26.2]) L.b('rouge', 2, H - 29.6, 0.3, x, (H + 23.4) / 2, -z + 3.2, 0.06);
  for (const x of [-39.4, -26.2]) for (const y of [26.4, H - 3]) L.b('rouge', 2, 0.3, 2, x, y, -z + 2.2, 0.05);
  // Goussets au pied des montants d'angle.
  const g = [[0, 0], [8.5, 0], [8.5, 0.6], [0.7, 14], [0, 14]];
  for (const s of [-1, 1]) {
    L.tole('rouge', g, 0.375, XR + 3, 0.02, s * z); L.tole('rouge', g, 0.375, XF - 3, 0.02, s * z, [0, Math.PI, 0]);
    L.soude([[XR + 3.05, 0.2, s * (z + 0.24)], [XR + 3.05, 14, s * (z + 0.24)]], 0.26); L.soude([[XF - 3.05, 0.2, s * (z + 0.24)], [XF - 3.05, 14, s * (z + 0.24)]], 0.34);
    for (const f of [-0.24, 0.24]) for (const [x, d] of [[XR + 3.1, 1], [XF - 3.1, -1]]) L.soude([[x, 0.08, s * (z + f)], [x + d * 8.4, 0.08, s * (z + f)]], 0.32);   // pied des goussets, des deux côtés
    // Oreilles de levage aux bouts (vue de côté F03).
    L.dans([XR, H - 3, s * (z - 2.4)], [0, Math.PI, 0], () => oreille(L, 'rouge')); L.dans([XF, H - 12.4, s * (z - 2.4)], null, () => oreille(L, 'rouge'));
  }
  L.dans([-32.4, 25.2, ZS + 0.02], null, () => plaqueSignal(L, 5.6, 2.7, ['CUBEX / MRI R-55 BOOSTER', '700 PI³/MIN À 90 PSI', '350 PSI MAX · 1000 V 50 HZ', '75 HP · 4 600 LB']));
  return L.fin(SOL);
}

function toit() {
  const L = new Lot(), y = H - 0.18, z = ZS + 0.35;
  const l = XH - XR + 0.6;
  L.b('rougeDessus', l, 0.16, 2 * z, (XR + XH) / 2 - 0.3, y + 0.08, 0, 0.05);
  const a = [XH, y + 0.08], b = [XF + 0.7, H - 8.9], d = Math.hypot(b[0] - a[0], b[1] - a[1]), t = Math.atan2(b[1] - a[1], b[0] - a[0]);
  L.b('rougeDessus', d, 0.16, 2 * z, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, 0, 0.05, [0, 0, t]);
  for (const s of [-1, 1]) {
    L.b('rougeDessus', l, 1.5, 0.16, (XR + XH) / 2 - 0.3, y - 0.67, s * z, 0.05);
    L.dans([a[0], a[1], s * z], [0, 0, t], () => L.b('rougeDessus', d, 1.5, 0.16, d / 2, -0.75, 0, 0.05));
  }
  L.b('rougeDessus', 0.16, 1.5, 2 * z, XR - 0.62, y - 0.67, 0, 0.05);
  L.dans([b[0], b[1], 0], null, () => L.b('rougeDessus', 0.16, 1.3, 2 * z, 0, -0.6, 0, 0.05));
  L.soude([[XH, y + 0.17, -z + 0.2], [XH, y + 0.17, z - 0.2]], 0.24);
  const vis = [];
  for (let i = 0; i < 5; i++) for (const s of [-1, 1]) vis.push([XR + 4 + i * 17.8, y + 0.16, s * (ZS - 1.6)]);
  L.vis(vis, 0.5, 'y');
  L.dans([a[0], a[1], 0], [0, 0, t], () => L.vis([0.25, 0.8].flatMap((u) => [-1, 1].map((s) => [d * u, 0.08, s * (ZS - 1.6)])), 0.5, 'y'));
  return L.fin(SOL);
}

function verins() {
  const L = new Lot(), tours = [0.3, -0.7, 0.9, 2.4], zv = ZS + 2.15;
  let i = 0;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) L.dans([sx * (XF - 3), 0, sz * zv], [0, (-sz * Math.PI) / 2, 0], () => {
    verin(L, { sol: SOL, bas: -6, haut: 17.5, mt: 'rougeAchat', portee: ZM - zv, manivelle: 'rougeAchat', tour: tours[i++] });
    L.b('rouge', 0.5, 5.6, 6, -1.8, -1.6, 0, 0.1);                            // plaque boulonnée sur la rive du plancher
    L.b('rouge', 0.5, 3, 4.6, -1.8, 13.6, 0, 0.1);
    L.vis([[-1.55, -2.8, -2.4], [-1.55, -2.8, 2.4], [-1.55, 0.3, -2.4], [-1.55, 0.3, 2.4]], 0.5, 'x');
    for (const s of [-1, 1]) L.soude([[-1.52, -4.2, s * 1.55], [-1.52, 1, s * 1.55]], 0.28);
  });
  return L.fin(SOL);
}

function commande() {
  const L = new Lot(), w = 34, h = 40, d = 9;
  // Façade vers l'extérieur (+X) ; repère local : x = largeur, z = profondeur.
  L.dans([XF - 7.6, 1.4 + h / 2, 0], [0, Math.PI / 2, 0], () => {
    L.b('gris', w, h, d, 0, 0, -0.3, 0.25);
    L.b('caoutchouc', w - 1, h - 1, 0.15, 0, 0, d / 2 - 0.25);
    L.b('gris', w - 0.3, h - 0.3, 0.7, 0, 0, d / 2 + 0.2, 0.18);
    const zf = d / 2 + 0.55;
    // Ouïes verticales de la porte (vue isométrique F03) : lame emboutie à rebord, bouts fermés, ouverte d'un seul côté.
    for (let k = 0; k < 12; k++) L.dans([-12.4 + k * 2.05, -1.5, zf], null, () => ouie(L, 'gris', 1.45, 25.8, 0.52));
    // Charnières, serrures, sectionneur à poignée cadenassable.
    for (const y of [-15, 0, 15]) { L.c('acier', 0.33, 3, 'y', -w / 2 - 0.12, y, d / 2 + 0.1, { seg: 16 }); L.b('acier', 1.3, 2.6, 0.12, -w / 2 + 0.8, y, zf + 0.03, 0.03); }
    for (const y of [-14, 14]) { L.c('acier', 0.75, 0.35, 'z', w / 2 - 1.7, y, zf + 0.1, { seg: 24 }); L.b('plastique', 0.5, 2.2, 0.55, w / 2 - 1.7, y, zf + 0.45, 0.16); }
    L.b('plastique', 3.4, 5.4, 0.45, w / 2 - 3.2, 3.2, zf + 0.18, 0.2);
    L.t('rougeVif', [[0, 0], [1.05, 0], [1.05, 0.5], [0.8, 0.75], [0, 0.75]], 'z', w / 2 - 3.2, 3.6, zf + 0.35, 28);
    L.b('rougeVif', 0.7, 3.3, 0.65, w / 2 - 3.2, 2.7, zf + 1.25, 0.2);
    L.dans([4.4, 15.6, zf], null, () => plaqueSignal(L, 7, 3, ['BOÎTIER DE COMMANDE', '0300030-ASS', '1000 V · 50 HZ · 75 HP']));
    for (const x of [-12, 12]) { L.b('gris', 2.6, 1.6, d - 1, x, -h / 2 - 0.6, -0.3, 0.12); }
    // Bandeau d'avertissement de tension (1000 V, F03), larmier plié au-dessus de la porte, joints du caisson et panneaux
    // de côté emboutis et vissés.
    L.libre(imprime(9.4, 4.4, (c, W, H) => {
      c.fillStyle = '#f2b90f'; c.fillRect(0, 0, W, H); c.strokeStyle = '#17181a'; c.lineWidth = H * 0.035; c.strokeRect(H * 0.05, H * 0.05, W - H * 0.1, H * 0.9);
      const x0 = H * 0.52, r = H * 0.36; c.lineJoin = 'round'; c.lineWidth = H * 0.055;
      c.beginPath(); c.moveTo(x0, H * 0.14); c.lineTo(x0 + r, H * 0.82); c.lineTo(x0 - r, H * 0.82); c.closePath(); c.stroke();
      c.fillStyle = '#17181a'; c.beginPath(); [[0.06, 0.34], [-0.11, 0.6], [0, 0.6], [-0.06, 0.77], [0.12, 0.53], [0.01, 0.53]].forEach(([a, b], i) => (i ? c.lineTo(x0 + a * H, b * H) : c.moveTo(x0 + a * H, b * H))); c.closePath(); c.fill();
      c.textAlign = 'center'; c.textBaseline = 'middle'; const X = W * 0.68, l = W * 0.56;
      c.font = `900 ${H * 0.25}px Arial, sans-serif`; c.fillText('DANGER', X, H * 0.27, l); c.font = `800 ${H * 0.25}px Arial, sans-serif`; c.fillText('1000 V', X, H * 0.55, l);
      c.font = `700 ${H * 0.105}px Arial, sans-serif`; c.fillText('TENSION ÉLECTRIQUE', X, H * 0.79, l);
    }), [-7.6, 15.6, zf + 0.012]);
    L.b('gris', w + 0.8, 0.14, 1.9, 0, h / 2 + 0.05, d / 2 + 0.3, 0.05, [0.16, 0, 0]); L.b('gris', w + 0.8, 0.5, 0.14, 0, h / 2 - 0.32, d / 2 + 1.2, 0.04);
    for (const s of [-1, 1]) {
      L.b('gris', 0.5, h - 5, d - 2.6, s * (w / 2 + 0.03), 0, -0.4, 0.09);
      L.vis([-1, 0, 1].flatMap((a) => [-1, 1].map((b) => [s * (w / 2 + 0.28), a * (h / 2 - 3.2), -0.4 + b * (d / 2 - 1.8)])), 0.26, s > 0 ? 'x' : '-x', 'boulon', 'button');
    }
    L.b('gris', w - 2.4, h - 2.4, 0.14, 0, 0, -d / 2 - 0.34, 0.05);
    L.vis([[-15.6, h / 2, 2.8], [15.6, h / 2, 2.8], [-15.6, h / 2, -3], [15.6, h / 2, -3]], 0.4, 'y');
  });
  return L.fin(SOL);
}

/** Ouïe emboutie (face +Z, ouverte vers -X) : rebord plat, dos bombé, lèvre roulée, bouts fermés en arrondi. */
function ouie(L, mt, w, h, f) {
  // Section en travers : [x, relief] de la lèvre ouverte au rebord du dos.
  const sec = [[-0.46, 0.62], [-0.5, 0.8], [-0.46, 0.97], [-0.36, 1], [-0.16, 0.94], [0.06, 0.74], [0.24, 0.42], [0.34, 0.16], [0.4, 0.09], [0.47, 0.09], [0.5, 0]], N = 44, pos = [], idx = [], K = sec.length;
  for (let i = 0; i <= N; i++) {
    const t = i / N, u = t < 0.25 ? (t / 0.25) * 0.05 : t > 0.75 ? 1 - ((1 - t) / 0.25) * 0.05 : 0.05 + ((t - 0.25) / 0.5) * 0.9, y = (u - 0.5) * h;
    const e = Math.min(1, Math.min(u, 1 - u) * h / 1.2), q = Math.sqrt(Math.max(0, 1 - (1 - e) * (1 - e)));
    for (const [x, z] of sec) pos.push(x * w, y, 0.012 + z * f * q);
    if (i) for (let j = 1; j < K; j++) { const m = i * K + j; idx.push(m - K - 1, m - K, m, m - K - 1, m, m - 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  L.geo(mt, g);
  L.b('creux', 0.16, h - 1.1, 0.34, -0.36 * w, 0, 0.15, 0);                     // jour sous la lèvre
  for (const e of [-1, 1]) L.b(mt, w * 0.96, 0.12, 0.06, 0, e * (h / 2 + 0.05), 0.03, 0.03);
  L.b(mt, 0.12, h + 0.2, 0.07, -0.6 * w, 0, 0.03, 0.03);
}

function moteur75() {
  const L = new Lot();
  for (const s of [-1, 1]) {                                                 // glissières de tension
    const z = MZ + s * 8.4;
    L.b('acier', 23, 0.35, 4, MX, 0.25, z, 0.06);
    for (const e of [-1, 1]) L.b('acier', 23, 0.95, 0.35, MX, 0.85, z + e * 1.75, 0.06);
    L.c('boulon', 0.34, 5, 'x', MX + 11, 1, z, { seg: 12 }); L.six('boulon', 0.95, 0.55, 'x', MX + 13.2, 1, z);
  }
  L.dans([MX, MY, MZ], null, () => {
    moteur(L, 'bleu', { R: 7.8, lg: 21, hp: 10.15, ail: 1.7, sortie: 12, rp: 4.2, gorges: 3, zp: ZG - MZ });
    L.dans([0, 0, 0], [0, 0, 2.5], () => { L.b('bleu', 1.8, 3.4, 5.2, 8.8, 0, 3, 0.12); L.dans([9.71, 0, 3], [0, Math.PI / 2, 0], () => L.dans([0, 0, 0], [0, 0, Math.PI], () => plaqueSignal(L, 4.8, 3, ['MOTEUR 2000100', '75 HP · 3 PHASES', '1000 V · 50 HZ']))); });
  });
  courroies(L, [BX, BY], 9.85, [MX, MY], 4.05, 3, ZG);
  // Câble 1000 V : de la boîte à bornes, il descend le long du dos du boîtier de commande, tenu par deux colliers vissés, et
  // y entre par un raccord coudé.
  const zc = MZ + 2.2, xd = XF - 12.4, xc = xd - 1.9;
  L.six('laiton', 2.0, 0.6, 'x', xd - 0.3, 6.6, zc);
  L.tuyau('laiton', [[xd - 0.5, 6.6, zc], [xc, 6.6, zc], [xc, 8.2, zc]], 0.68, 0.95, 16);
  L.cordon(prise([xc, 8.1, zc], [0, 1, 0]), prise([MX + 3.2, 23.1, zc], [1, 0, 0]), 0.52, { via: [[xc, 12, zc], [xc, 17, zc], [xc - 1.4, 21.4, zc], [27, 23.0, zc]], colliers: [[xc, 12.6, zc], [xc, 17.6, zc]], mou: 1.0, pas: 0.9 * PO });
  for (const y of [12.6, 17.6]) {
    L.t('caoutchouc', [[0.5, -0.45], [0.68, -0.45], [0.68, 0.45], [0.5, 0.45], [0.5, -0.45]], 'y', xc, y, zc, 24);
    L.t('acier', [[0.67, -0.32], [0.77, -0.32], [0.77, 0.32], [0.67, 0.32], [0.67, -0.32]], 'y', xc, y, zc, 24);
    L.b('acier', 0.14, 0.64, 1.9, xd - 0.08, y, zc + 0.9, 0.03); L.b('acier', 1.3, 0.64, 0.14, xd - 0.72, y, zc + 0.74, 0.03);
    L.vis([[xd - 0.15, y, zc + 1.45]], 0.3, '-x');
  }
  return L.fin(SOL);
}

function support() {
  const L = new Lot();
  L.b('noirFonte', 20, 0.6, 17, BX, 2.5, BZ, 0.12);
  for (const s of [-1, 1]) { L.b('noirFonte', 20, 2.2, 0.5, BX, 1.15, BZ + s * 7, 0.08); L.b('noirFonte', 21, 0.4, 3, BX, 0.24, BZ + s * 7.6, 0.08); L.b('noirFonte', 0.5, 2.2, 14, BX + s * 8, 1.15, BZ, 0.08); }
  L.filet([[BX + 5.6, 2.82, BZ + 6.4], [BX + 5.6, 2.82, BZ + 8.53], [BX + 5.6, 2.1, BZ + 8.54], [BX + 5.6, 0.47, BZ + 8.55], [BX + 5.6, 0.47, BZ + 9.13], [BX + 5.6, 0.06, BZ + 9.14]], 1.9, 0.9);
  L.vis([-1, 1].flatMap((a) => [-1, 1].map((b) => [BX + a * 9.2, 0.44, BZ + b * 8.6])), 0.6, 'y');
  return L.fin(SOL);
}

/** Bloc à deux cylindres en V ; admission en +Z (boyau de 2 po), refoulement en −Z. */
function bloc() {
  const L = new Lot(), A = 0.7, m = 'noirFonte';
  L.dans([BX, BY, BZ], null, () => {
    L.tole(m, arrondi([[-8, -8.4, 0.9], [8, -8.4, 0.9], [8, -1.4, 1], [7.7, 1.55, 0.4], [0.9, 7.2, 0.5], [-0.9, 7.2, 0.5], [-7.7, 1.55, 0.4], [-8, -1.4, 1]]), 11.6, 0, 0, 0, null, [], 0.5);
    L.b(m, 17.6, 1, 12.8, 0, -8.2, 0, 0.3);
    L.vis([-1, 1].flatMap((a) => [-1, 1].map((b) => [a * 8.1, -7.7, b * 5.3])), 0.6, 'y');
    for (const s of [-1, 1]) {
      L.t(m, [[0, 0], [5.8, 0], [5.8, 0.5], [5.3, 0.75], [3.2, 0.95], [2.8, 1.7], [0, 1.7]], s > 0 ? 'z' : '-z', 0, -1.2, s * 6.25, 44);
      L.vis(Array.from({ length: 10 }, (_, k) => { const a = (k / 10) * 6.283; return [Math.cos(a) * 5.2, -1.2 + Math.sin(a) * 5.2, s * 6.8]; }), 0.42, s > 0 ? 'z' : '-z');
    }
    L.t('chrome', [[0, 0], [1.05, 0], [1.05, 0.3], [0.8, 0.42], [0.75, 0.2], [0, 0.2]], 'z', 5.6, -6.3, 6.25, 28);
    L.c('jaune', 0.72, 0.05, 'z', 5.6, -6.3, 6.5);
    L.six('acier', 1.1, 0.6, 'z', -5.6, -7, 6.6);
    L.t('plastique', [[0, 0], [0.55, 0], [0.55, 1.1], [1.0, 1.2], [1.0, 2.3], [0.75, 2.5], [0, 2.5]], 'x', 8, -3, 3, 20);
    L.dans([0, 4.3, 6.27], null, () => plaqueSignal(L, 4, 1.9, ['3110805-ASS', '350 PSI MAX', 'VÉRIFIER L\'HUILE']));
    for (const a of [-A, A]) L.dans([0, 0, 0], [0, 0, -a], () => {
      cylindre(L, 'fonteGrise', { r0: 6, n: 9, p: 0.635, d: 4.75, alesage: 3.0, rond: true, culasse: 2.4, fut: 'creux' });
      for (const s of [-1, 1]) { L.b(m, 3.2, 1.8, 0.6, 0, 14, s * 4.75, 0.15); L.c(m, s > 0 ? 1.3 : 0.9, 1.6, 'z', 0, 14, s * 5.6, { seg: 24 }); L.vis([[-1.25, 14, s * 5.05], [1.25, 14, s * 5.05]], 0.36, s > 0 ? 'z' : '-z'); }
    });
    const p = (a, r, z) => [Math.sin(a) * r, Math.cos(a) * r, z];
    // Collecteur d'admission en Y et collecteur de refoulement.
    L.tuyau(m, [p(-A, 14, 6.4), [-4.2, 11.6, 6.4], [4.2, 11.6, 6.4], p(A, 14, 6.4)], 1.25, 1.6, 20);
    for (const s of [-1, 1]) { const q = p(s * A, 14, 6.3); L.obj(ballon(1.36), q); }
    L.c(m, 1.35, 1.9, 'z', 2, 11.6, 7.3); L.six('acier', 3.1, 0.9, 'z', 2, 11.6, 8.5);                          // prise du boyau de 2 po
    L.tuyau('galva', [p(A, 14, -6.2), [4.6, 12.2, -6.2], [-4.6, 12.2, -6.2], p(-A, 14, -6.2)], 0.72, 1.2, 16);
    for (const s of [-1, 1]) L.obj(ballon(0.82, 'galva'), p(s * A, 14, -6.2));
    const [rx, ry, rz] = p(-A, 14, -6.2);                                     // départ du refoulement
    L.c('galva', 0.66, 1.6, 'x', rx - 1.3, ry, rz, { seg: 18 }); L.six('galva', 1.5, 0.7, 'x', rx - 1.9, ry, rz);
    L.c('acier', 1.35, 11, 'z', 0, 0, -12.6, { seg: 24 });
  });
  L.dans([BX, BY, 0], null, () => volant(L, 'noirFonte', 10, 3, ZG));
  // Huile : suintement sous la bride de palier et les pieds de cylindre.
  L.coulures([[BX - 3.8, BY - 6.2, BZ + 6.32], [BX + 1.1, BY - 7.1, BZ + 6.32], [BX + 5.9, BY - 7.3, BZ + 6.32], [BX + 4.8, BY + 2.6, BZ + 6.32], [BX - 5.1, BY + 2.4, BZ + 6.32]], [0, 0, 1], 3.6, 0.8, 'huileSale', 0.85);
  L.filet([[BX + 5.6, BY - 7.3, BZ + 6.3], [BX + 5.6, BY - 7.68, BZ + 6.32], [BX + 5.6, BY - 8.72, BZ + 6.43]], 1.6, 0.9);
  return L.fin(SOL, { graisse: 1.5 });
}
const ballon = (r, mt = 'noirFonte') => new Lot().doux(mt, Array.from({ length: 11 }, (_, i) => [Math.max(0.001, Math.sin((i / 10) * Math.PI) * r), -Math.cos((i / 10) * Math.PI) * r]), 'y', 0, 0, 0, 20).fin(0);

function garde() {
  const L = new Lot(), z0 = ZG - 3.4, z1 = ZG + 2.6, xa = BX - 12.6, xb = MX + 7.4;
  const ext = arrondi([[xa, 0.6, 9], [xb, 0.6, 5.4], [xb, 21, 6], [BX + 8, 25.6, 10], [xa, 25.6, 11.4]], 14);
  L.tole('noir', ext, 0.14, 0, 0, z0);
  L.tole('noir', ext, z1 - z0, 0, 0, (z0 + z1) / 2, null, [rentre(ext, 0.16)]);
  L.tole('noir', ext, 0.14, 0, 0, z1, null, [rentre(ext, 1.2)]);
  // Couvercle en deux tôles, bord replié sur tout le tour, joint à recouvrement boulonné entre le volant et le moteur ;
  // deux plis raidisseurs devant la poulie.
  const XJ = 6.2, couv = rentre(ext, 0.5), cote = (s, x0) => { const g = [], d = (p) => s * (p[0] - x0); couv.forEach((p, i) => { const q = couv[(i + 1) % couv.length]; if (d(p) >= 0) g.push(p); if (d(p) * d(q) < 0) { const t = d(p) / (d(p) - d(q)); g.push([x0, p[1] + (q[1] - p[1]) * t]); } }); return g; };
  L.tole('noir', cote(-1, XJ + 1), 0.14, 0, 0, z0 - 0.13, null, [], 0.03);
  L.tole('noir', cote(1, XJ - 1), 0.14, 0, 0, z0 - 0.28, null, [], 0.03);
  const levre = rentre(ext, -0.22), jonc = [...levre, levre[0]].map(([x, y]) => [x, y, z0 - 0.02]);
  L.geo('noir', balai(jonc.map((p) => v3(...p)), 0.2, 8));
  const vis = [[XJ, 3], [XJ, 8.6], [XJ, 14.2], [XJ, 19.8]].map(([x, y]) => [x, y, z0 - 0.36]), r1 = rentre(ext, 1.25);
  let acc = 0; for (let i = 1; i < r1.length; i++) { const d = Math.hypot(r1[i][0] - r1[i - 1][0], r1[i][1] - r1[i - 1][1]); acc += d; if (acc > 8) { acc = 0; vis.push([r1[i][0], r1[i][1], z0 - (r1[i][0] > XJ - 1 ? 0.36 : 0.2)]); } }
  for (const x of [-4, 13]) vis.push([x, 1.85, z0 - (x > XJ ? 0.36 : 0.2)]);
  L.vis(vis, 0.36, '-z');
  for (const y of [8.2, 14.6]) L.nervure('noir', 15.6, y, z0 - 0.345, 10, 2.2, 0.42);
  // Disque gris devant le volant : tôle emboutie, bord roulé, nervure en couronne, huit boulons.
  L.t('gris', [[0, 0], [8.5, 0], [8.5, 0.16], [8.36, 0.3], [8.1, 0.3], [7.95, 0.17], [6.0, 0.17], [5.75, 0.36], [5.35, 0.42], [4.95, 0.36], [4.7, 0.17], [0, 0.17]], '-z', BX, BY, z0 - 0.2, 72);
  L.vis(Array.from({ length: 8 }, (_, k) => [BX + Math.cos((k + 0.5) * 0.7854) * 7.2, BY + Math.sin((k + 0.5) * 0.7854) * 7.2, z0 - 0.38]), 0.36, '-z');
  for (const x of [BX - 4, MX]) { L.b('noir', 3, 0.3, 3, x, 0.2, z1 + 1.2, 0.05); L.b('noir', 3, 3, 0.3, x, 1.5, z1 + 0.2, 0.05); L.vis([[x, 0.35, z1 + 1.5]], 0.45, 'y'); }
  return L.fin(SOL);
}

function reservoir() {
  const L = new Lot(), [xa, xb] = TX;
  cuve(L, 'rougeAchat', xa, xb, TY, TZ, TR);
  for (const x of [xa + 3.4, xb - 3.4]) berceau(L, 'rouge', x, TY, TZ, TR, 11.5);
  L.dans([xa + 5, TY + TR - 0.1, TZ], null, () => soupape(L));                                          // soupape 3118885
  // Manomètre sur sa colonnette.
  L.c('galva', 0.36, 3, 'y', -29.5, TY + TR + 1.2, TZ, { seg: 14 }); L.six('laiton', 1.1, 0.6, 'y', -29.5, TY + TR + 0.7, TZ);
  L.dans([-29.5, TY + TR + 4.2, TZ], [0, 0, 0], () => { manometre(L, 1.55, 0.62, 'psi', 600); L.t('acier', [[0, -0.7], [1.4, -0.7], [1.55, -0.45], [1.55, 0.02], [0, 0.02]], 'z', 0, 0, 0, 32); });
  ligneFiletee(L, [[-23.4, TY + TR + 0.6, TZ], [-23.4, 28.2, TZ], [-23.4, 28.2, TZ - 2]], 0.6); L.six('galva', 1.5, 0.7, 'z', -23.4, 28.2, TZ - 2.25);
  // Purge.
  L.c('galva', 0.45, 1.8, 'y', -30, TY - TR - 0.5, TZ, { seg: 16 }); vanne(L, 0.75, 'z', [-30, TY - TR - 1.6, TZ + 0.6]);
  // Bossages : entrée du refoulement, prise de côté, plaque.
  L.t('rougeAchat', [[0, 0], [1.3, 0], [1.15, 1.2], [0, 1.2]], 'y', -23.4, TY + TR - 0.35, TZ, 24);
  L.t('rougeAchat', [[0, 0], [1.3, 0], [1.15, 1.2], [0, 1.2]], '-z', -32, TY, TZ - TR + 0.3, 24);
  L.dans([0, TY, TZ], [-0.35, 0, 0], () => L.dans([-29.5, 0, TR + 0.12], null, () => { L.b('rouge', 5, 3, 0.5, 0, 0, -0.2, 0.08); plaqueSignal(L, 4.6, 2.6, ['RÉSERVOIR D\'AIR', '3141029', '350 PSI MAX']); }));
  return L.fin(SOL);
}

function vannes() {
  const L = new Lot();
  // Sortie 2 po vers la foreuse : bossage, tuyau, vanne 3302310, demi-raccord à griffes au bout arrière (F03).
  L.t('galva', [[0, 0], [1.75, 0], [1.6, 1.4], [0, 1.4]], '-x', TX[0] - 3.2, TY, TZ, 28);
  L.c('galva', 1.19, 6.4, 'x', -44.4, TY, TZ, { seg: 24 });
  vanne(L, 2.0, 'x', [-47.8, TY, TZ], [0, Math.PI, 0]);
  L.dans([ARR + 3.1, TY, TZ], null, () => griffes(L));
  // Vanne 1 po 3110813-1 sur le réservoir : coude et bouchon.
  L.t('rouge', [[0, 0], [1.05, 0], [0.95, 1], [0, 1]], 'y', -26.2, TY + TR - 0.75, TZ + 3, 24);
  ligneFiletee(L, [[-26.2, TY + TR, TZ + 3], [-26.2, TY + TR + 2.4, TZ + 3], [-26.2, TY + TR + 2.4, TZ + 5.4]], 0.62);
  vanne(L, 1.0, 'z', [-26.2, TY + TR + 2.4, TZ + 6.4], [0, Math.PI, 0]);
  L.six('galva', 1.5, 0.7, 'z', -26.2, TY + TR + 2.4, TZ + 7.9);
  return L.fin(SOL);
}

function admission() {
  const L = new Lot(), Y = 32, Z = 5, fz = -ZS + 6.6, YF = 38.6;
  // Long cylindre noir à bout conique 5000020 (F05 rep. 1), couché sur deux traverses.
  L.t('noir', [[0, -15.2], [1.4, -15.2], [1.4, -14.2], [3.35, -8.6], [3.35, 20.6], [0, 20.6]], 'x', 0, Y, Z, 52);
  L.t('noir', [[0, 20.4], [3.75, 20.4], [3.75, 21.1], [3.4, 21.3], [0, 21.4]], 'x', 0, Y, Z, 52);
  L.soudeRond(3.36, 0.34, 'x', -8.6, Y, Z, 'noir'); L.soudeRond(3.36, 0.34, 'x', 20.3, Y, Z, 'noir');
  // Tube roulé : cordon en long, cône soudé en long lui aussi, collet du bout conique.
  L.soude([[-8.5, Y + 1.5, Z + 3.02], [20.2, Y + 1.5, Z + 3.02]], 0.34, 'noir'); L.soude([[-14.1, Y - 0.6, Z + 1.35], [-8.7, Y - 1.45, Z + 3.05]], 0.28, 'noir');
  L.soudeRond(1.46, 0.26, 'x', -14.2, Y, Z, 'noir');
  L.vis(Array.from({ length: 8 }, (_, k) => [21.28, Y + Math.cos(k * 0.785) * 2.9, Z + Math.sin(k * 0.785) * 2.9]), 0.3, 'x');
  for (const x of [-4, 14]) {
    L.t('acier', [[3.36, -0.6], [3.5, -0.6], [3.5, 0.6], [3.36, 0.6], [3.36, -0.6]], 'x', x, Y, Z, 48);
    L.b('acier', 2, 0.25, 9, x, Y - 3.4, Z, 0.05); L.vis([[x, Y - 3.27, Z - 3.9], [x, Y - 3.27, Z + 3.9]], 0.4, 'y');
    L.b('rouge', 2, Y - 3.5 - 26.4, 6, x, (Y - 3.5 + 26.4) / 2, Z, 0.1);
  }
  // Arrivée du réseau 2 po au bout arrière, puis les deux filtres à tête rouge (vue de côté F03).
  L.dans([ARR + 3.1, YF, -10], null, () => griffes(L));
  ligneFiletee(L, [[ARR + 2.6, YF, -10], [-1.5, YF, -10], [-1.5, YF, fz], [4, YF, fz]], 1.0);
  for (const x of [-44.7]) { L.b('rouge', 2.4, 0.3, 2.4, x, YF - 1.3, -10, 0.05); L.b('rouge', 2, YF - 28, 0.3, x, (YF + 25.4) / 2, -10, 0.05); L.tore('acier', 1.12, 0.14, 'x', x, YF, -10); }
  manchon(L, 1.0, 'x', -30, YF, -10, 1.9); manchon(L, 1.0, 'x', -8, YF, -10, 1.9);
  for (const x of [6.6, 13.4]) {
    L.dans([x, YF, fz], [0, Math.PI, 0], () => filtre(L, { tete: 'rougeVif', cuve: 'alu', r: 1.75, h: 9.2 }));
    L.b('rouge', 3, 0.25, 6.4, x, YF + 1.75, fz - 1.9, 0.05); L.vis([[x - 1, YF + 1.88, fz], [x + 1, YF + 1.88, fz]], 0.32, 'y');
  }
  L.b('rouge', 13, 0.3, 2.4, 10, YF + 1.8, fz - 4.4, 0.05); for (const x of [5.4, 14.6]) L.b('rouge', 1.6, H - YF - 4.8, 0.25, x, (H - 3.2 + YF + 1.8) / 2, fz - 5, 0.05);
  L.c('galva', 1.0, 4, 'x', 10, YF, fz, { seg: 20 });
  ligneFiletee(L, [[15.8, YF, fz], [24.8, YF, fz], [24.8, YF, Z], [24.8, Y, Z], [21.2, Y, Z]], 1.0);
  manchon(L, 1.0, 'x', 19.6, YF, fz, 1.9); manchon(L, 1.0, 'z', 24.8, YF, -8, 1.9);
  // Boyau tressé 2 po × 20 po (3446026) : coude au bout conique, boucle ouverte, prise du collecteur d'admission.
  L.flexible(prise([-15.2, Y, Z], [-1, 0, 0]), prise([BX + 2, BY + 11.6, BZ + 8.95], [0, 0, 1]), 1.12, { versA: [0, 0, 1], arc: [0.8, 0.6] });
  // Boyau tressé 3/4 po (3446039) : refoulement, derrière la culasse gauche → tuyau du dessus du réservoir.
  const a = 0.7, rx = BX - Math.sin(a) * 14 - 2.25, ry = BY + Math.cos(a) * 14, rz = BZ - 6.2;
  L.flexible(prise([rx, ry, rz], [-1, 0, 0]), prise([-23.4, 28.2, TZ - 2.6], [0, 0, -1]), 0.56, { versA: [-1, 0, 1], versB: [-1, 0, -1], arc: 0.4 });
  return L.fin(SOL);
}

function distribution() {
  const L = new Lot(), x = -32.8, y = 38, z = -ZS + 3.2;
  // Bloc 3113075 percé d'orifices vers l'extérieur (vue de côté F03), sur sa tôle.
  L.b('rouge', 15.4, 10, 0.3, x, y, z + 1.7, 0.08);
  L.b('rouge', 11.4, 7.6, 3.4, x, y, z - 0.15, 0.22);
  for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) {
    const px = x - 3.7 + i * 3.7, py = y - 1.8 + j * 3.6;
    // Orifices non raccordés : bossage usiné et bouchon fileté, à tête six-pans ou à six-pans creux.
    L.t('acier', [[0, 0], [1.12, 0], [1.12, 0.06], [0, 0.06]], '-z', px, py, z - 1.84, 28);
    if ((i + j) % 3 === 2) L.obj(ferme(), [px, py, z - 1.9]);
    else { L.t('galva', [[0, 0], [0.74, 0], [0.74, 0.14], [0.66, 0.2], [0, 0.2]], '-z', px, py, z - 1.9, 24); L.six('galva', 1.25, 0.5, 'z', px, py, z - 2.33); }
  }
  L.vis([-1, 1].flatMap((a) => [-1, 1].map((b) => [x + a * 6.7, y + b * 4.2, z + 1.55])), 0.4, '-z');
  L.vis([-1, 1].flatMap((a) => [-1, 1].map((b) => [x + a * 5.1, y + b * 3.2, z - 1.85])), 0.34, '-z');
  // Régulateur de pression d'eau 3110860 : corps, cloche à ressort, vis de réglage, manomètre.
  const rx = -22.4;
  L.tuyau('galva', [[x + 5.6, y, z], [rx - 1.6, y, z]], 0.52, 0.3, 14); L.six('laiton', 1.5, 0.7, 'x', x + 6.1, y, z);
  L.t('laiton', [[0, -1.5], [0.9, -1.5], [1.2, -1.1], [1.2, 1.1], [1.75, 1.3], [1.75, 1.75], [1.3, 1.9], [1.05, 3.9], [0.7, 4.3], [0, 4.3]], 'y', rx, y, z, 32);
  for (const s of [-1, 1]) L.six('laiton', 1.7, 0.9, 'x', rx + s * 1.5, y, z);
  L.c('boulon', 0.22, 1.6, 'y', rx, y + 4.9, z, { seg: 12 }); L.six('boulon', 0.8, 0.3, 'y', rx, y + 4.6, z);
  L.dans([rx, y - 0.1, z - 2.1], [0, Math.PI, 0], () => { L.t('chrome', [[0, -0.5], [1.1, -0.5], [1.15, 0], [0, 0]], 'z', 0, 0, 0, 28); manometre(L, 1.1, 0.4, 'psi', 200); L.c('laiton', 0.3, 1.2, 'z', 0, 0, -1); });
  L.c('galva', 0.5, 1.4, 'x', rx + 2.4, y, z, { seg: 18 }); L.six('galva', 1.3, 0.6, 'x', rx + 3.2, y, z);
  // Boyau 3/4 po : dessous du bloc → prise de côté du réservoir, en pendant.
  L.flexible(prise([x, y - 3.8, z], [0, -1, 0]), prise([-32, TY, TZ - TR - 0.9], [0, 0, -1]), 0.56, { via: [[x, 22, z + 1.6], [-32.4, 13, -18], [-32, 13.4, -7]], mou: 1.02 });
  return L.fin(SOL);
}
const ferme = () => { const l = new Lot(); l.t('acier', [[0, 0], [0.95, 0], [0.95, 0.25], [0.8, 0.35], [0, 0.35]], '-z', 0, 0, 0, 24); l.b('creux', 0.5, 0.5, 0.03, 0, 0, -0.36); return l.fin(0); };

function extincteur() {
  const L = new Lot(), x = 27.6, z = ZS - 5.6;
  L.doux('rougeVif', [[0.001, 0.9], [2.0, 0.9], [2.3, 1.15], [2.35, 1.5], [2.35, 14.2], [2.15, 15.2], [1.6, 16.1], [0.8, 16.6], [0.7, 16.9], [0.001, 16.9]], 'y', x, 0, z, 44);
  L.t('chrome', [[0, 16.8], [0.62, 16.8], [0.62, 17.4], [0.85, 17.5], [0.85, 18.5], [0.5, 18.8], [0, 18.8]], 'y', x, 0, z, 24);
  L.b('plastique', 3.6, 0.32, 0.75, x + 1.3, 18.7, z, 0.12, [0, 0, -0.08]); L.b('plastique', 3.8, 0.32, 0.75, x + 1.3, 19.8, z, 0.12, [0, 0, 0.16]);
  L.tore('acier', 0.42, 0.05, 'x', x, 19.2, z + 0.85); L.c('jaune', 0.42, 0.25, 'z', x - 0.1, 17.9, z + 0.9, { seg: 18 });
  // Boyau serti sur le côté de la valve ; la buse est tenue par une pince contre la bouteille.
  const d = [-0.78, -0.62, 0], v = [x - 0.6, 17.9, z];
  L._oriente(v3(...v), v3(v[0] + d[0], v[1] + d[1], z), () => L.c('chrome', 0.36, 0.9, 'y', 0, 0.35, 0, { seg: 18 }));
  L.t('plastique', [[0, 0], [0.36, 0], [0.5, 0.25], [0.44, 2.4], [0.4, 3.1], [0.32, 3.3], [0, 3.3]], 'y', x - 3.0, 4.4, z, 20);
  L.b('acier', 1.0, 0.7, 0.16, x - 2.72, 6.2, z - 0.5, 0.03); L.b('acier', 1.0, 0.7, 0.16, x - 2.72, 6.2, z + 0.5, 0.03); L.b('acier', 0.16, 0.7, 1.16, x - 2.36, 6.2, z, 0.03);
  L.flexible(prise([v[0] + d[0] * 0.8, v[1] + d[1] * 0.8, z], d), prise([x - 3.0, 7.65, z], [0, 1, 0]), 0.29, { tresse: false, raccordB: { adapt: false }, arc: 0.4, radial: 12 });
  L.b('acier', 5.2, 0.3, 5.2, x, 0.3, z, 0.06); L.t('acier', [[2.4, 0.4], [2.6, 0.4], [2.6, 1.8], [2.4, 1.8], [2.4, 0.4]], 'y', x, 0, z, 40);
  L.t('acier', [[2.36, 10.6], [2.5, 10.6], [2.5, 11.6], [2.36, 11.6], [2.36, 10.6]], 'y', x, 0, z, 40);
  L.b('acier', 1.2, 14, 0.22, x + 2.2, 7.2, z + 2.3, 0.04, [0, 0.78, 0]);
  const et = imprime(3.2, 4.6, (c, w, h) => {
    c.fillStyle = '#f2efe6'; c.fillRect(0, 0, w, h); c.fillStyle = '#b5161a'; c.fillRect(0, 0, w, h * 0.24); c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = `800 ${h * 0.12}px Arial, sans-serif`; c.fillText('EXTINCTEUR', w / 2, h * 0.125, w * 0.9); c.fillStyle = '#1a1b1d'; c.font = `800 ${h * 0.2}px Arial, sans-serif`; c.fillText('ABC', w / 2, h * 0.42);
    c.font = `${h * 0.075}px Arial, sans-serif`; ['POUDRE POLYVALENTE', '1. TIRER LA GOUPILLE', '2. VISER LA BASE', '3. SERRER LA POIGNÉE'].forEach((t, i) => c.fillText(t, w / 2, h * (0.6 + i * 0.1), w * 0.9));
  }, { px: 384 });
  if (et) { et.geometry.dispose(); const g = new THREE.CylinderGeometry(2.365 * PO, 2.365 * PO, 4.6 * PO, 20, 1, true, -0.68, 1.36); et.geometry = g; L.libre(et, [x, 6.6, z], [0, 0, 0]); }
  return L.fin(SOL);
}

function essieu() {
  const L = new Lot(), R = 11.75, W = 8.5, y = SOL + R, zc = mm(1463.23) / 2 - W / 2;
  L.b('rouge', 4, 4, 2 * zc - 7, ESS, y, 0, 0.35);
  for (const s of [-1, 1]) {
    L.b('rouge', 10, 0.5, 5, ESS, VENTRE - 0.2, s * 11.5, 0.1);
    for (const d of [-1, 1]) L.tole('rouge', [[-4.4, 0], [4.4, 0], [2.4, -3], [-2.4, -3]], 0.375, ESS, VENTRE - 0.4, s * 11.5 + d * 1.8);
    L.vis([-1, 1].flatMap((a) => [-1, 1].map((b) => [ESS + a * 4.2, VENTRE - 0.45, s * 11.5 + b * 1.7])), 0.55, '-y');
    L.t('rouge', [[0, 0], [2.8, 0], [2.8, 0.5], [1.9, 0.9], [1.3, 1.2], [1.2, 3.2], [0, 3.2]], s > 0 ? 'z' : '-z', ESS, y, s * (zc - 3.6), 32);
    L.dans([ESS, y, s * zc], [0, s > 0 ? 0 : Math.PI, 0.4 * s], () => roue(L, R, W, 7.4, { n: 22, goujons: 6, plein: true }));
  }
  return L.fin(SOL);
}

function timon() {
  const L = new Lot(), y = -6.25, x1 = BOUT - 3.35 - 6 - 1.5;
  L.b('rougeTube', x1 - XF + 20, 4, 4, (x1 + XF - 20) / 2, y, 0, 0.35);
  L.b('rougeTube', 0.75, 6, 6, x1 + 0.37, y, 0, 0.12); L.b('acier', 0.75, 6, 6, x1 + 1.12, y, 0, 0.12);
  L.soude([[x1 - 0.05, y + 2.05, -2.05], [x1 - 0.05, y + 2.05, 2.05], [x1 - 0.05, y - 2.05, 2.05], [x1 - 0.05, y - 2.05, -2.05], [x1 - 0.05, y + 2.05, -2.05]], 0.34);
  L.vis([-1, 1].flatMap((u) => [-1, 1].map((w) => [x1 + 1.5, y + u * 2.25, w * 2.25])), 0.6, 'x');
  L.dans([x1 + 1.5, y, 0], null, () => oeil(L, 6, 2.45, 0.9));
  // Goupille du fourreau et son anneau.
  L.c('acier', 0.5, 7.4, 'z', XF - 4.4, y, 0.3, { seg: 18 }); L.c('acier', 0.8, 0.35, 'z', XF - 4.4, y, 4.1, { seg: 20 });
  L.tore('acier', 0.95, 0.14, 'x', XF - 4.4, y - 0.8, 4.5);
  return L.fin(SOL);
}

function cales() {
  const L = new Lot(), zc = mm(1463.23) / 2 - 4.25;
  for (const s of [-1, 1]) L.dans([ESS + s * 4.75, SOL, zc], [0, s > 0 ? 0 : Math.PI, 0], () => {
    // Arêtes des flancs chanfreinées ; contour rentré d'autant, encombrement inchangé.
    L.tole('caoutchouc', rentre(arrondi([[0, 0], [8, 0], [8, 5.6, 0.9], [6.4, 5.7, 0.9], [3.6, 3.3, 5], [0, 0.85]]), 0.3), 5.8, 0, 0, 0, null, [[6.5, 2.2, 0.7]], 0.3);
    for (let k = 0; k < 5; k++) L.b('caoutchouc', 0.35, 0.22, 5.6, 1.2 + k * 1.15, 1.45 + k * 0.92, 0, 0.05, [0, 0, 0.68]);
  });
  return L.fin(SOL);
}

export default {
  P01(api) {
    const e = (x, y, z) => [x * PO, y * PO, z * PO];
    api.part('1', plancher(), e(0, -14, 0));
    api.part('2', cadre(), e(0, 0, 0));
    api.part('3', toit(), e(0, 30, 0));
    api.part('4', verins(), e(0, 0, 0));
    api.part('5', commande(), e(56, 0, 0));
    api.part('6', moteur75(), e(12, 0, 62));
    api.part('7', support(), e(0, 5, 0));
    api.part('8', bloc(), e(-6, 84, 0));
    api.part('9', garde(), e(0, 0, -44));
    api.part('10', reservoir(), e(-50, 0, 14));
    api.part('11', vannes(), e(-66, 0, 14));
    api.part('12', admission(), e(0, 102, 0));
    api.part('13', distribution(), e(-14, 0, -40));
    api.part('14', extincteur(), e(20, 0, 34));
    api.part('15', essieu(), e(0, -30, 0));
    api.part('16', timon(), e(30, 0, 0));
    api.part('17', cales(), e(0, 0, 30));
    return { view: { dir: [0.95, 0.5, 1] } };
  },
};
