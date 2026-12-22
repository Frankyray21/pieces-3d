// Table à carottes C16080960 (Foresco, 2016) refaite à neuf : chaque tôle est tracée d'après le plan d'assemblage, le
// développé de la jupe et les cotes mesurées sur la CAO SolidWorks (voir RELEVE.md). Aucun maillage repris.
// Unités : pouces. X dans la largeur, Y vers le haut (sol à 0), +Z vers le devant (côté du plan de travail).
import * as THREE from 'three';
import { cordon } from '../_racks/acier.js';
import { Tole, NAVIGATEUR, matiere, fondAlu, arc, rect, rectRond, rond, fente, toile, texture, peindre, bruit, nuage, rampe, PO } from '../_racks/bois.js';

const T = 0.1875, RI = 0.1875, RE = 0.375; // tôle de 3/16 po, pliée à 3/16 po de rayon intérieur
const ALU = { px: 16, casse: 0.04, largeur: 1200, tranche: 66 };
const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], mX = [-1, 0, 0], mY = [0, -1, 0], mZ = [0, 0, -1];
const pres = (a, b) => Math.abs(a - b) < 1e-4;
const enX = (...v) => (a, b) => pres(a[0], b[0]) && v.some((x) => pres(a[0], x));
const enY = (...v) => (a, b) => pres(a[1], b[1]) && v.some((x) => pres(a[1], x));
const ou = (...f) => (a, b) => f.some((g) => g(a, b));

// Une tôle, une coulée : gris un peu plus clairs, plus chauds ou plus bleus d'une pièce à l'autre.
const NUANCE = { C16080961: 0xf1f2f4, C16080962: 0xdfdcd6, C16080963: 0xe3e6ea, C16080964: 0xfbfaf7, C16080965: 0xeceff2, C16080967: 0xd6d3cd, C16080968: 0xe0dfdc };
/** Maillage d'une tôle : géométrie, atlas d'aluminium et saleté. */
function monter(t, nom) {
  const g = t.geometrie(), c = NAVIGATEUR ? t.cartes(fondAlu) : {};
  const m = matiere('zinc', { color: NAVIGATEUR ? NUANCE[nom] || 0xffffff : 0xc4c7c9, roughness: NAVIGATEUR ? 1 : 0.45, metalness: NAVIGATEUR ? 1 : 0.9, ...c }, 'machined', { fine: 0.014, fs: 34, stretch: 0.05, wave: 0.002, rough: 0.1, tint: 0.06, tache: 0, env: 1.85 });
  const o = new THREE.Mesh(g, m);
  o.name = nom;
  return o;
}

// ------------------------------------------------------------------ 1 : jupe C16080961
// Lettres « MRI » découpées au laser : contours du développé, x depuis le bord gauche du mot, y depuis le sol.
const M = [[1.65, 18.55], [1.65, 21.49], [3.2, 19.07], [4.26, 19.07], [5.86, 21.49], [5.86, 18.51], [7.51, 18.51], [7.51, 23.32], [5.73, 23.32], [3.73, 20.51], [1.78, 23.32], [0, 23.32], [0, 17.68]];
const R1 = [[8.26, 23.32], [8.26, 17.68], [9.91, 18.56], [9.91, 20.09], [11.03, 20.09], [11.03, 21.29], [9.91, 21.29], [9.91, 22.11], [11.03, 22.11], [11.03, 23.32]];
const R2 = [[14.49, 18.51], [14.49, 19.91], [13.64, 20.71], [14.49, 21.8], [13.33, 23.32], [11.28, 23.32], [11.28, 22.11], [12.39, 22.11], [12.79, 21.63], [12.51, 21.29], [11.28, 21.29], [11.28, 20.09], [12.41, 20.09], [12.84, 19.67], [12.84, 18.51]];
const I = [[15.24, 23.32], [15.24, 17.68], [16.89, 18.54], [16.89, 23.32]];
const MRI = [M, R1, R2, I];
/** Échancrure entre deux pieds : de a à b, 7 po de haut, coins de 2 1/2 po. */
const pieds = (a, b, r = 2.5) => [[a, 0], ...arc(a + r, 7 - r, r, 180, 90, 9), ...arc(b - r, 7 - r, r, 90, 0, 9), [b, 0]];
/** Ouverture d'un passage de fourche dans une tôle (8 × 4 po, coins de 3/16). */
const passage = (c) => rectRond(c - 4, 8, c + 4, 12, 0.1875, 4);

function jupe() {
  const t = new Tole(ALU);
  const fond = 31.63, zf = 17.063;
  // Façade ouverte : 59 1/4 × 14 1/2 po, passages de fourche, deux pieds.
  const f = t.panneau({
    contour: [[-31.63, 0], ...pieds(-27.63, 27.63), [31.63, 0], [31.63, fond], [-31.63, fond]], trous: [rect(-29.63, 15.13, 29.63, 29.63), passage(-18), passage(18)],
    O: [0, 0, zf - T], U: X, V: Y, ep: T, pli: ou(enX(-31.63, 31.63), enY(fond)),
    peint: (p) => {
      p.bord([-31.6, 0], [31.6, 0], 6, 0.6); p.bord([-27, 7], [27, 7], 2.2, 0.42); p.bord([-29.6, 14.2], [29.6, 14.2], 1.2, 0.3);
      for (const c of [-18, 18]) { p.bord([c - 4, 7.7], [c + 4, 7.7], 1.1, 0.5, -1); p.bord([c + 4.1, 8], [c + 4.1, 12], 0.8, 0.45, -1); p.bord([c - 4.1, 8], [c - 4.1, 12], 0.8, 0.45); p.eraflures(26, 7, ['#fff', '#75787a'], 0.1); }
      p.coulures(16, 15, 6, 0.2);
    },
  });
  for (const s of [-1, 1]) {
    // Côté : z du devant (16 11/16) à l'arrière (−6 9/16) ; « MRI » se lit de l'extérieur.
    const z0 = -6.567, z1 = 16.688, lettres = MRI.map((l) => l.map(([x, y]) => [s > 0 ? 13.57 - x : x - 3.32, y]));
    const c = t.panneau({
      contour: [[z0, 0], ...pieds(-2.94, 12.69), [z1, 0], [z1, fond], [z0, fond]], trous: lettres,
      O: [s > 0 ? 32 : -32 + T, 0, 0], U: Z, V: Y, ep: T, pli: ou(enX(z0, z1), enY(fond)),
      peint: (p) => { p.bord([z0, 0], [z1, 0], 5.5, 0.6); p.bord([0, 7], [10, 7], 2, 0.4); p.bord([-3.3, 17.4], [13.5, 17.4], 1.3, 0.2); p.coulures(8, 18, 6, 0.18); },
    });
    // Coins verticaux : devant et derrière, puis retour arrière de 1 5/8 po.
    const xc = s * (32 - RE), a = [s, 0, 0];
    t.pli({ C: [xc, 0, zf - RE], a, b: Z, W: Y, L: fond, ri: RI, re: RE, pan: c, bord: (h) => [z1, h] });
    t.pli({ C: [xc, 0, -6.937 + RE], a, b: mZ, W: Y, L: fond, ri: RI, re: RE, pan: c, bord: (h) => [z0, h] });
    t.panneau({ contour: s > 0 ? rect(30, 0, 31.625, 31.8) : rect(-31.625, 0, -30, 31.8), O: [0, 0, -6.937], U: X, V: Y, ep: T, pli: enX(s * 31.625), peint: (p) => p.bord([s * 31.6, 0], [s * 30, 0], 4, 0.5, -s) });
    // Rebord du dessus, plié vers l'intérieur sur 2 po, coupé d'onglet au coin avant.
    const h = s > 0 ? [[30, -6.75], [31.625, -6.75], [31.625, 16.66], [30, 15.04]] : [[-31.625, -6.75], [-30, -6.75], [-30, 15.04], [-31.625, 16.66]];
    const d = t.panneau({ contour: h.map(([x, z]) => [x, -z]), O: [0, 32 - T, 0], U: X, V: mZ, ep: T, pli: enX(s * 31.625) });
    t.pli({ C: [xc, 32 - RE, -6.75], a, b: Y, W: Z, L: 23.43, ri: RI, re: RE, pan: d, bord: (k) => [s * 31.625, 6.75 - k] });
  }
  const d = t.panneau({ contour: [[-29.97, -15.06], [-31.59, -16.688], [31.59, -16.688], [29.97, -15.06]], O: [0, 32 - T, 0], U: X, V: mZ, ep: T, pli: enY(-16.688) });
  t.pli({ C: [-31.6, 32 - RE, zf - RE], a: Z, b: Y, W: X, L: 63.2, ri: RI, re: RE, pan: d, bord: (k) => [k - 31.6, -16.688] });
  return monter(t, 'C16080961');
}

// ------------------------------------------------------------------ 2 : tablette du bas C16080962
function tabletteBas() {
  const t = new Tole(ALU), trous = [];
  for (const x of [-29.18, 0, 29.13]) for (const z of [-5.125, 5, 15]) trous.push(fente(x, -z, 2, 0.5));
  const f = t.panneau({
    contour: rect(-31.375, -16.5, 31.375, 6.625), trous, O: [0, 12, 0], U: X, V: mZ, ep: T, pli: ou(enX(-31.375, 31.375), enY(-16.5, 6.625)),
    peint: (p) => { p.bord([-31, 6.5], [31, 6.5], 3.5, 0.5, -1); p.bord([-31, -16.4], [31, -16.4], 2.5, 0.45); p.bord([-31.2, -16], [-31.2, 6], 3, 0.45, -1); p.bord([31.2, -16], [31.2, 6], 3, 0.45); p.poussiere(0.13); p.eraflures(150, 14, ['#fff', '#7c7f81']); },
  });
  const cote = (O, U, l0, l1) => t.panneau({ contour: rect(l0, 12.375, l1, 14.1875), O, U, V: Y, ep: T, pli: enY(12.375) });
  cote([0, 0, 16.6875], X, -31.55, 31.55);
  t.pli({ C: [-31.55, 12.375, 16.5], a: mY, b: Z, W: X, L: 63.1, ri: RI, re: RE, pan: f, bord: (s) => [s - 31.55, -16.5] });
  cote([0, 0, -7], X, -29.875, 29.875);
  t.pli({ C: [-29.875, 12.375, -6.625], a: mY, b: mZ, W: X, L: 59.75, ri: RI, re: RE, pan: f, bord: (s) => [s - 29.875, 6.625] });
  for (const s of [-1, 1]) {
    cote([s > 0 ? 31.75 - T : -31.75, 0, 0], mZ, -16.6875, 6.625); // U × V = +X
    t.pli({ C: [s * 31.375, 12.375, -6.625], a: mY, b: [s, 0, 0], W: Z, L: 23.31, ri: RI, re: RE, pan: f, bord: (k) => [s * 31.375, 6.625 - k] });
  }
  return monter(t, 'C16080962');
}

// ------------------------------------------------------------------ 3 : panneau arrière C16080963
function panneauArriere() {
  const t = new Tole(ALU), xb = 31.625, z = -6.9375;
  const f = t.panneau({
    contour: [[-32, 0], ...pieds(-28, 28), [32, 0], [32, 21.03], [31.53, 21.03], [31.53, 21.125], [xb, 21.125], [xb, 58.625], [-xb, 58.625], [-xb, 21.125], [-31.53, 21.125], [-31.53, 21.03], [-32, 21.03]],
    trous: [rect(-30, 35, 30, 57), passage(-18), passage(18)], O: [0, 0, z - T], U: X, V: Y, ep: T, pli: ou(enX(-xb, xb), enY(58.625)),
    peint: (p) => { p.bord([-32, 0], [32, 0], 5.5, 0.55); p.bord([-27, 7], [27, 7], 2, 0.4); p.bord([-31, 32.3], [31, 32.3], 2, 0.42); p.bord([-31, 14], [31, 14], 1.5, 0.25); p.coulures(20, 32, 9, 0.18); p.coulures(8, 8, 3, 0.25); },
  });
  for (const s of [-1, 1]) {
    // Retour de 3 po vers l'arrière, coupé à 45° en bas.
    t.panneau({ contour: [[7.3125, 21.32], [9.9375, 23.93], [9.9375, 58.8125], [7.3125, 58.8125]], O: [s > 0 ? 32 - T : -32, 0, 0], U: mZ, V: Y, ep: T, pli: enX(7.3125) });
    t.pli({ C: [s * xb, 21.32, z - RE], a: Z, b: [s, 0, 0], W: Y, L: 37.49, ri: RI, re: RE, pan: f, bord: (k) => [s * xb, 21.32 + k] });
  }
  t.panneau({ contour: rect(-31.8, 7.3125, 31.8, 7.9375), O: [0, 59 - T, 0], U: X, V: mZ, ep: T, pli: enY(7.3125) });
  t.pli({ C: [-31.8, 58.625, z - RE], a: Z, b: Y, W: X, L: 63.6, ri: RI, re: RE, pan: f, bord: (k) => [k - 31.8, 58.625] });
  return monter(t, 'C16080963');
}

// ------------------------------------------------------------------ 4 : dessus de table C16080964
function dessus() {
  const t = new Tole(ALU), xb = 31.625, z0 = -6.9375, z1 = 17.0625;
  const f = t.panneau({
    contour: rect(-xb, -z1, xb, -z0), O: [0, 32, 0], U: X, V: mZ, ep: T, pli: enX(-xb, xb),
    peint: (p) => { p.bord([-31.6, 6.8], [31.6, 6.8], 3.5, 0.5, -1); p.bord([-31.5, -17], [-31.5, 6.8], 2.2, 0.45, -1); p.bord([31.5, -17], [31.5, 6.8], 2.2, 0.45); p.poussiere(0.13); p.eraflures(320, 16, ['#fff', '#fff', '#73767a']); },
  });
  for (const s of [-1, 1]) {
    // Rebord de 3 po, deux trous ronds de 1 1/4 po, coin avant rabattu.
    const prof = [[-z0, 32.375], [-z0, 35], [-13.91, 35], [-14.1, 34.96], [-14.19, 34.91], [-16.84, 33.15], [-17, 32.97], [-z1, 32.73], [-z1, 32.375]];
    t.panneau({ contour: prof, trous: [rond(-13.0625, 33.5, 0.625), rond(2.9375, 33.5, 0.625)], O: [s > 0 ? 32 - T : -32, 0, 0], U: mZ, V: Y, ep: T, pli: enY(32.375) });
    t.pli({ C: [s * xb, 32.375, z0], a: mY, b: [s, 0, 0], W: Z, L: 24, ri: RI, re: RE, pan: f, bord: (k) => [s * xb, -z0 - k] });
  }
  return monter(t, 'C16080964');
}

// ------------------------------------------------------------------ 5 : tablette haute C16080965
function tabletteHaute() {
  const t = new Tole(ALU), xb = 31.8125, zb = -16.9375, zf = -1.3125, za = -6.88;
  const f = t.panneau({
    contour: [[-31.97, -zf], [31.97, -zf], [31.97, -za], [xb, -za], [xb, -zb], [-xb, -zb], [-xb, -za], [-31.97, -za]],
    O: [0, 59, 0], U: X, V: mZ, ep: T, pli: ou(enY(-zb), enX(-xb, xb)),
    peint: (p) => { p.bord([-31, 16.8], [31, 16.8], 3, 0.5, -1); p.poussiere(0.13); p.eraflures(120, 9, ['#fff', '#7c7f81']); },
  });
  const dos = t.panneau({ contour: rect(-xb, 59.375, xb, 65), O: [0, 0, -17.3125], U: X, V: Y, ep: T, pli: ou(enY(59.375), enX(-xb, xb)), peint: (p) => { p.bord([-31, 59.4], [31, 59.4], 1.6, 0.35); p.coulures(12, 65, 4, 0.16); } });
  t.pli({ C: [-xb, 59.375, zb], a: mY, b: mZ, W: X, L: 2 * xb, ri: RI, re: RE, pan: f, bord: (k) => [k - xb, -zb] });
  for (const s of [-1, 1]) {
    // Joue pliée avec le dos : 5 13/16 po à l'arrière, 2 1/4 po au bord avant, coin arrondi d'un pouce.
    const prof = [[16.9375, 65], [16.9375, 59.19], [6.88, 59.19], [6.88, 59.09], [-zf, 59.09], [-zf, 61.35], [1.34, 61.58], [1.42, 61.8], [1.54, 61.99], [1.72, 62.15], [1.92, 62.27], [2.13, 62.34]];
    t.panneau({ contour: prof, O: [s > 0 ? 32 : -32.1875, 0, 0], U: mZ, V: Y, ep: T, pli: enX(16.9375), peint: (p) => p.bord([16, 59.3], [2, 59.3], 1.2, 0.3, -1) });
    t.pli({ C: [s * xb, 59.19, zb], a: mZ, b: [s, 0, 0], W: Y, L: 5.81, ri: RI, re: RE, pan: dos, bord: (k) => [s * xb, 59.375 + k * 0.96] });
    // Gousset triangulaire plié vers le bas depuis la tablette, contre le panneau arrière.
    const g = t.panneau({ contour: [[6.9375, 55], [16.47, 58.8125], [6.9375, 58.8125]], O: [s > 0 ? 32 : -32.1875, 0, 0], U: mZ, V: Y, ep: T, pli: enY(58.8125) });
    t.pli({ C: [s * xb, 58.8125, -16.6], a: Y, b: [s, 0, 0], W: Z, L: 9.66, ri: RI, re: RE, pan: g, bord: (k) => [Math.min(16.4, 16.6 - k), 58.8] });
  }
  return monter(t, 'C16080965');
}

// ------------------------------------------------------------------ 6 et 7 : passages de fourche C16080966
const Z0 = -7.375, Z1 = 17.3125;
function auge(c) {
  const t = new Tole(ALU), l0 = -Z1, l1 = -Z0;
  const f = t.panneau({ contour: rect(-3.625, l0, 3.625, l1), O: [c, 8, 0], U: X, V: mZ, ep: T, pli: enX(-3.625, 3.625), peint: (p) => { p.poussiere(0.42); p.bord([-3.6, l0], [3.6, l0], 5, 0.45); p.eraflures(60, 12, ['#fff', '#6c6f72'], 1.57); } });
  for (const s of [-1, 1]) {
    t.panneau({ contour: rect(l0, 8.375, l1, 11.75), O: [c + (s > 0 ? 4 - T : -4), 0, 0], U: mZ, V: Y, ep: T, pli: enY(8.375) });
    t.pli({ C: [c + s * 3.625, 8.375, Z0], a: mY, b: [s, 0, 0], W: Z, L: Z1 - Z0, ri: RI, re: RE, pan: f, bord: (k) => [s * 3.625, -Z0 - k] });
  }
  return monter(t, 'C16080967');
}
function couvercle(c) {
  const t = new Tole({ ...ALU, casse: 0.045 });
  t.panneau({ contour: rect(-3.8125, -Z1, 3.8125, -Z0), O: [c, 11.75, 0], U: X, V: mZ, ep: 0.25, peint: (p) => p.poussiere(0.42) });
  return monter(t, 'C16080968');
}

// ------------------------------------------------------------------ 8 : contreplaqué de 1/2 po
let PLI = null;
function cartePli() {
  if (PLI) return PLI;
  const w = 1408, h = 640, t = 48, c = toile(w, 2 * h + t), x = c.getContext('2d'), L = 1616, H = 673;
  // Placage déroulé : flammes = lignes de niveau d'un champ très étiré dans la largeur ; quelques nœuds réparés par la vie.
  const NOEUDS = [[[0.17, 0.3, 11], [0.64, 0.71, 9], [0.83, 0.22, 13], [0.42, 0.86, 7]], [[0.31, 0.62, 15], [0.56, 0.18, 10], [0.9, 0.55, 17], [0.72, 0.84, 9], [0.08, 0.2, 8], [0.45, 0.42, 12]]];
  // Face (0) et contre-face (1) : deux placages différents, le second plus noueux.
  for (const N of NOEUDS) { const dos = N === NOEUDS[1] ? 1 : 0; peindre(x, 0, dos * h, w, h, (u, v) => {
    const X0 = u * L + dos * 5210, Y0 = v * H + dos * 2930;
    let dv = 0, oeil = 0, halo = 0;
    for (const [nu, nv, r] of N) { const a = (u - nu) * L * 0.55, b = (v - nv) * H, d = Math.hypot(a, b); if (d < r * 9) { dv += b * Math.exp(-((d / (r * 2.6)) ** 2)) * 0.7; oeil = Math.max(oeil, 1 - rampe(r * 0.55, r * 0.8, d)); halo = Math.max(halo, 1 - rampe(r * 0.8, r * 1.8, d)); } }
    const y = Y0 - dv, f = 5.5 * nuage(X0 * 0.0007 + 3, y * 0.0052 + 8, 2) + 0.011 * y + 0.1 * bruit(X0 * 0.02, y * 0.05), k = f * 3.2, g = k - Math.floor(k);
    const ete = rampe(0.25, 0.8, g) * (1 - rampe(0.88, 1, g)), fib = bruit(X0 * 0.045, y * 1.9), fin = bruit(X0 * 0.018 + 70, y * 0.7), pore = bruit(X0 * 0.12, y * 2.3 + 60);
    const m = 1 + 0.09 * (fib - 0.5) + 0.12 * (fin - 0.5) + 0.12 * (nuage(X0 * 0.004, Y0 * 0.005 + 40, 3) - 0.5) - 0.1 * rampe(0.72, 0.9, pore);
    let r = (218 - 25 * ete) * m, q = (188 - 33 * ete) * m, b = (146 - 37 * ete) * m;
    const mel = (a, i, j, l) => { r += (i - r) * a; q += (j - q) * a; b += (l - b) * a; };
    mel(halo * 0.45, 158, 108, 62); mel(oeil * 0.85, 96, 60, 34);
    const sale = 0.42 * rampe(0.5, 0.78, nuage(X0 * 0.006 + 11, Y0 * 0.008, 5)) * (0.45 + 0.55 * rampe(0.55, 1, v)) + 0.3 * rampe(0.965, 1, v + 0.02 * bruit(X0 * 0.03, 4));
    mel(sale * 0.8, 128, 118, 104); if (dos) mel(0.12, 176, 140, 104);
    return [r, q, b];
  }); }
  // Tranche : cinq plis croisés, le deuxième et le quatrième en bois de bout.
  peindre(x, 0, 2 * h, w, t, (u, v) => { const k = Math.min(4, Math.floor(v * 5)), d = Math.abs(v * 5 - k - 0.5), b = k % 2 ? 0.68 + 0.22 * bruit(u * 900, v * 60) : 0.95 + 0.1 * bruit(u * 60, v * 130), l = b * (1 - 0.35 * rampe(0.42, 0.5, d)); return [214 * l, 178 * l, 130 * l]; });
  return (PLI = { map: texture(c), h: h / (2 * h + t) });
}
function contreplaque() {
  const x = 31.8125, y0 = 32.1875, y1 = 58.6875, z0 = -7.625, z1 = -7.125, c = NAVIGATEUR ? cartePli() : { h: 0.48 };
  const g = new THREE.BoxGeometry(2 * x * PO, (y1 - y0) * PO, 0.5 * PO).toNonIndexed(), uv = g.attributes.uv, n = g.attributes.normal;
  for (let i = 0; i < uv.count; i++) {
    if (Math.abs(n.getZ(i)) > 0.5) uv.setY(i, 1 - c.h * (n.getZ(i) < 0 ? 2 : 1) + uv.getY(i) * c.h);
    else if (Math.abs(n.getY(i)) > 0.5) uv.setY(i, uv.getY(i) * (1 - 2 * c.h) * 0.98);
    else uv.setXY(i, uv.getY(i) * 0.41, uv.getX(i) * (1 - 2 * c.h) * 0.98);
  }
  g.translate(0, ((y0 + y1) / 2) * PO, ((z0 + z1) / 2) * PO);
  const m = matiere('woodPlaned', { color: NAVIGATEUR ? 0xffffff : 0xd0b080, roughness: 0.8, metalness: 0, map: c.map || null }, 'wood', { grain: 0, tint: 0.05, fine: 0.04 });
  const o = new THREE.Mesh(g, m);
  o.name = 'Plywood';
  return o;
}

// ------------------------------------------------------------------ cordons (assemblage sans boulon : soudé ; places supposées)
/** Cordon fait en plusieurs passes : la baguette s'arrête et repart, à peine à côté, un peu plus large ou plus mince. */
function reprises(bornes, pt, u, v, jambe, g) {
  const s = bornes.map((_, i) => 0.88 + 0.2 * bruit(i * 1.7 + g, g * 3.1));
  return bornes.slice(1).map((b, i) => { const p = pt(bornes[i] - (i ? 0.16 : 0)), q = pt(b); const d = 0.05 * (s[i] - 0.98); p[1] += d; q[1] -= d; return [p, q, u, v, jambe * s[i], true]; });
}
/** lignes : [point, point, u, v, jambe, plat] (po). */
function cordons(S, lignes) {
  const g = S.merged(lignes.map(([a, b, u, v, j = 0.19, plat = false], i) => cordon([a, b], u, v, j, CORDON, { plat, grain: i + 1, pas: 0.62, bombe: 0.15 })), CORDON);
  g.material = CORDON; g.name = 'cordons'; g.geometry.userData.edgeAngle = 180; g.userData.noEdges = true;
  return g;
}
const CORDON = matiere('zinc', { color: 0xc3c6c8, roughness: 0.36, metalness: 0.95 }, 'machined', { fine: 0.02, stretch: 1, fs: 30, env: 1.5 });

export function P001(api) {
  const S = api.S, avec = (o, c) => { o.updateMatrix(); return S.group(o, c); }, C = [-1, 1];
  api.part('1', jupe(), [0, -0.3, 0.45]);
  api.part('2', tabletteBas(), [0, 0, 1.15]);
  api.part('3', panneauArriere(), [0, 0, -0.55]);
  // Dessus sur jupe : cordon continu qui remplit la gorge entre les deux plis (côtés), puis sous la lèvre avant.
  api.part('4', avec(dessus(), cordons(S, [
    ...C.flatMap((s) => reprises([-6.85, -1.2 - s * 0.7, 3.6 + s, 10.9 - s * 0.8, 16.55], (z) => [s * 31.93, 32, z], Y, [s, 0, 0], 0.42, 3 + s)),
    ...reprises([-31.3, -24.6, -15.9, -9.8, 0.7, 8.2, 18.8, 25.1, 31.3], (x) => [x, 31.9, 16.99], Y, Z, 0.29, 9),
  ])), [0, 0.4, 0.25]);
  // Tablette haute : goussets et joues contre les retours du panneau arrière.
  api.part('5', avec(tabletteHaute(), cordons(S, C.map((s) => [[s * 32, 55.1, -6.94], [s * 32, 58.6, -6.94], [s, 0, 0], Z, 0.19]))), [0, 0.45, -0.3]);
  for (const c of [18, -18]) {
    api.part('6', avec(auge(c), cordons(S, [
      [[c - 4, 8.4, 17.063], [c - 4, 11.7, 17.063], [-1, 0, 0], Z], [[c + 4, 8.4, 17.063], [c + 4, 11.7, 17.063], X, Z], [[c - 3.6, 8, 17.063], [c + 3.6, 8, 17.063], mY, Z],
    ])), [0, -0.5, 0], { noLabel: c < 0 });
    api.part('7', couvercle(c), [0, -0.32, 0], { noLabel: c < 0 });
  }
  api.part('8', contreplaque(), [0, 0.1, 0.45]);
  return { view: { dir: [-0.72, 0.5, 1] } };
}

export const refonte = { date: '2026-12-22', sources: 'plan C16080960 (Foresco, 2016-09-08), développé C16080961, cotes mesurées sur la CAO SolidWorks' };
export default { P001 };
