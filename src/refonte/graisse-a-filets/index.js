// Graisse à filets des tiges de forage : bidon de fer-blanc de 1 gal US, graisse brassée et pinceau. Refait à neuf par
// Opus 5.6 d'après les deux photos du client (P01) et la page de cotes (P02). Voir RELEVE.md. Les clés à tuyau de la
// photo ne servent que d'échelle : la fiche les exclut du modèle.
//
// Repère, en millimètres : y vers le haut (0 sous le bidon), x par les deux oreilles, +z vers l'observateur de la photo.
import * as THREE from 'three';
import { creaseNormals } from '../../viewer/shapes.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { MM, TAU, borne, doux, mel, fondre, texel, rvb, alea, fbm, bruit, grain, normales, conges, tour, cuire, matiereTextures, unie } from '../_graisse/outils.js';

const RAD = Math.PI / 180;
// ------------------------------------------------------------------ cotes (mm ; page P02 et fiche)
const R = 82.55, H = 190.5, TOLE = 0.4, NIVEAU = H - 24, FOND = 5;
const OREILLE = { r: 9, saillie: 7, y: H - 24 }, AGRAFE = 8 * RAD;
const PIN = { soies: 55, virole: 28, manche: 185, l: 19, e: 13, bande: [100, 143], bout: 6, hors: 157, cote: 22, pente: 18 * RAD, angle: 25 * RAD };
const LONG = PIN.soies + PIN.virole + PIN.manche;
const ca = Math.cos(PIN.angle), sa = Math.sin(PIN.angle), cp = Math.cos(PIN.pente), sp = Math.sin(PIN.pente);
const DIR = new THREE.Vector3(cp * ca, sp, -cp * sa);
// Le manche passe 22 mm en avant de l'axe (photo : son pied est tout près de l'anneau, devant, et il croise le serti près de l'oreille).
const SA = Math.sqrt((R - 1) ** 2 - PIN.cote ** 2);
const APPUI = new THREE.Vector3(SA * ca + PIN.cote * sa, H + PIN.e / 2 + 0.3, -SA * sa + PIN.cote * ca);
const ORIGINE = APPUI.clone().addScaledVector(DIR, -(LONG - PIN.hors)); // bout des soies

const G = (...o) => { const g = new THREE.Group(); g.add(...o.flat()); return g; };
const pres = (v, c, l) => borne(1 - Math.abs(v - c) / l);
const ecart = (a, b) => { const d = a - b; return d - TAU * Math.round(d / TAU); };
const CREME = rvb(226, 215, 176), HUILE = rvb(194, 175, 118);
// Teintes des matières cuites.
const T0 = rvb(186, 188, 190), T1 = rvb(132, 134, 137), T2 = rvb(150, 92, 52), T3 = rvb(62, 56, 47), T4 = rvb(218, 220, 223), T5 = rvb(192, 194, 197), T6 = rvb(210, 205, 193), T7 = rvb(172, 170, 166), T8 = rvb(226, 228, 232), T9 = rvb(92, 90, 88), T10 = rvb(172, 136, 98), T11 = rvb(184, 112, 62), T12 = rvb(108, 66, 42), T13 = rvb(70, 60, 50), T14 = rvb(38, 32, 28), T15 = rvb(212, 212, 208), T16 = rvb(226, 226, 220), T17 = rvb(152, 92, 52), T18 = rvb(96, 60, 40), T19 = rvb(150, 146, 138), T20 = rvb(196, 187, 140), T21 = rvb(150, 144, 98), T22 = rvb(208, 198, 150), T23 = rvb(184, 118, 44), T24 = rvb(244, 241, 228), T25 = rvb(214, 206, 178), T26 = rvb(118, 112, 98), T27 = rvb(50, 45, 41), T28 = rvb(52, 43, 36), T29 = rvb(112, 106, 98), T30 = rvb(58, 52, 47), T31 = rvb(202, 116, 66), T32 = rvb(158, 80, 46), T33 = rvb(176, 128, 88), T34 = rvb(116, 80, 56), T35 = rvb(92, 60, 44), T36 = rvb(230, 226, 210), T37 = rvb(176, 164, 138), T38 = rvb(220, 221, 216), T39 = rvb(58, 48, 41), T40 = rvb(232, 226, 204);

// ------------------------------------------------------------------ bidon

/** Peau d'une tôle : ligne moyenne [[r, y], …] décalée de d vers sa droite (dehors quand on monte). */
function peau(pts, d) {
  return pts.map(([r, y], i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [Math.max(0, r + ((b[1] - a[1]) / l) * d), y - ((b[0] - a[0]) / l) * d];
  });
}
/** Bruits larges du fer-blanc. */
const champsTole = ({ x, y, z }) => [fbm(x, y * 0.45, z, 0.028, 4), fbm(x, y * 0.6, z, 0.16, 4), fbm(x + 90, y * 0.12, z, 0.11, 3), fbm(x, y + 70, z, 0.05, 3)];
// Plaques de rouille du flanc [s (mm depuis l'agrafe, + à droite), y, demi-largeur, demi-hauteur, force] : l'avant d'après la photo, le dos supposé.
const PLAQUES = [[17, 150, 21, 40, 1], [38, 158, 16, 26, 0.55], [18, 72, 7, 46, 0.72], [22, 20, 24, 17, 0.85], [-42, 134, 15, 44, 1], [-52, 172, 24, 13, 0.7], [-38, 48, 14, 26, 0.95], [-26, 16, 28, 11, 0.9], [-72, 40, 21, 30, 1],
  [-84, 104, 13, 9, 0.6], [-9, 128, 5, 22, 0.55], [78, 26, 26, 17, 0.8], [92, 150, 18, 30, 0.75], [128, 92, 14, 34, 0.55], [152, 24, 34, 18, 0.95], [178, 156, 26, 26, 0.9], [214, 60, 18, 34, 0.7], [250, 158, 22, 22, 0.8], [262, 20, 30, 15, 0.9], [-196, 120, 15, 36, 0.6], [-160, 164, 24, 20, 0.85], [-140, 34, 28, 24, 0.85], [-112, 160, 13, 24, 0.5]];
// Frottis sombres [s, y, demi-largeur, demi-hauteur, pente] : en haut à gauche et à mi-hauteur à droite (photo).
const FROTTIS = [[-88, 146, 20, 11, -0.55], [-96, 172, 9, 12, -0.6], [58, 112, 16, 34, 0.5], [44, 82, 12, 20, 0.5], [190, 96, 22, 26, 0.4]];
const boule = (s, y, [a, b, l, h], pente = 0) => { const u = ecart((s - a) / R, 0) * R, v = y - b - pente * u; return Math.exp(-((u / l) ** 2) - (v / h) ** 2); };
/** Champs du dehors : les quatre bruits, puis plaques de rouille et frottis. */
const champsDehors = (p) => {
  const s = ecart(p.a, AGRAFE) * R; let ro = 0, fr = 0;
  if (p.r > R - 1) { for (const b of PLAQUES) ro = Math.max(ro, b[4] * boule(s, p.y, b)); for (const b of FROTTIS) fr = Math.max(fr, boule(s, p.y, b, b[4])); }
  return [...champsTole(p), ro, fr];
};
/** Bande verticale : 1 entre les bords s0 et s1 (mm depuis l'agrafe, + à droite), fondue sur f. */
const bande = (s, s0, s1, f) => doux(s0 - f, s0 + f, s) * doux(s1 + f, s1 - f, s);
/**
 * Fer-blanc terni (photo) : tôle claire à gauche de l'agrafe, ailleurs voile gris beige moucheté et frottis sombres ;
 * rouille ocre diffuse à droite, orangée et en coulures à gauche et au bas ; sertis restés brillants. dehors : flanc ou intérieur.
 */
function ferBlanc(p, q, dehors) {
  const { y, a, r, i, j } = p, [g, m, v, k] = q, f = grain(i, j), f2 = grain(j * 3 + 77, i * 3 + 191), long = grain(i * 2 + 33, (j >> 2) + 140);
  const flanc = dehors && r > R - 1 && y > 6 && y < H - 6, s = ecart(a, AGRAFE) * R;
  if (!dehors || !flanc) { // sertis, anneau, intérieur : métal gris ; crasse et graisse dans les angles
    let c = fondre(T0, T1, borne(0.35 + 0.35 * f + (m - 0.5))), ro = 0.3 + 0.1 * f + 0.14 * m, me = 0.92;
    const terni = borne(doux(0.42, 0.68, v * 0.55 + m * 0.45) * 0.8 + 0.3 * f2); c = fondre(c, T7, terni * 0.55); ro = mel(ro, 0.6, terni); me = mel(me, 0.55, terni); // voile mat, inégal
    let cr = 0; // crasse au creux des plis
    if (dehors) cr = r > R - 3 ? borne(pres(y, 5.6, 1.6) + pres(y, H - 6, 1.4)) : r < R - 5 && y < 20 ? 0.5 : 0;
    if (dehors && r < R - 1.5 && y > H - 22) cr = pres(y, H - 10.5, 3.6) * 0.95 + pres(y, H - 5.8, 1) * 0.5;
    if (dehors && r > R - 3 && y < 7) { const ro2 = doux(0.52, 0.66, g * 0.6 + m * 0.4 + f * 0.05); c = fondre(c, T2, ro2 * 0.7); ro = mel(ro, 0.8, ro2); me = mel(me, 0.2, ro2 * 0.8); }
    cr = borne(cr * (0.6 + 0.8 * m + 0.35 * f)); c = fondre(c, T3, cr); ro = mel(ro, 0.55, cr); me = mel(me, 0.1, cr);
    if (!dehors && r > R - 2 && y < H - 7) { const w = doux(H - 9, NIVEAU + 3, y + (m - 0.5) * 16 + f * 2.5); c = fondre(c, fondre(HUILE, CREME, doux(0.45, 0.65, m)), w * 0.92); ro = mel(ro, 0.3, w); me = mel(me, 0, w); }
    return texel(c, ro, me, f * 0.006);
  }
  const claire = bande(s + 5 * (m - 0.5) + 1.5 * f, -23, -2, 4) * (0.75 + 0.5 * (g - 0.5)), pt = grain((i >> 1) + 300, (j >> 1) + 55), mu = grain(i * 5 + 17, j * 7 + 90); // mu : piqûres d'un texel
  // Fond : fer-blanc terni, marbré, piqueté fin d'oxyde beige ; plus lisse et plus net à gauche de l'agrafe.
  let c = fondre(T4, T5, borne(0.45 + 0.35 * long + 1.6 * (v - 0.5))), ro = 0.4 + 0.08 * f + 0.25 * (k - 0.5), me = 0.88, h = 0.004 * f;
  const voile = (1 - 0.8 * claire) * borne(0.22 + doux(0.32, 0.66, g * 0.5 + k * 0.35 + m * 0.15) * 0.5 + 0.3 * f2 + 0.24 * pt + 0.32 * mu);
  c = fondre(c, fondre(T6, T7, borne(0.42 + 0.5 * f + (k - 0.5))), voile * 0.72); ro = mel(ro, 0.74, voile); me = mel(me, 0.3, voile); h += voile * 0.006;
  c = fondre(c, T8, claire * 0.35); me = mel(me, 0.75, claire * 0.7);
  // Frottis gris-noir, étirés et mangés par le grain.
  const frot = borne(doux(0.25, 1.05, q[5] + 0.7 * (m - 0.5) + 0.14 * long + 0.3 * f + 0.16 * mu)) * (1 - claire) + 0.22 * doux(0.62, 0.8, k * 0.6 + v * 0.4 + 0.1 * f);
  c = fondre(c, T9, borne(frot * 0.5)); ro = mel(ro, 0.6, borne(frot * 0.6));
  // Rouille : tache ocre large et fondue, puis croûte orangée granuleuse qui se perd en piqûres ; coulures vers le bas.
  const n = q[4] * 0.62 + (g * 0.35 + m * 0.4 + v * 0.45 - 0.6) * 1.15 - 0.34 * claire, ocre = doux(0.02, 0.62, n + 0.1 * pt);
  const rou = doux(-0.09, 0.13, n - 0.43 + 0.2 * f + 0.17 * f2 + 0.18 * pt + 0.13 * mu), coeur = doux(0.42, 0.85, n + 0.16 * f2 + 0.12 * pt);
  c = fondre(c, T10, ocre * 0.55); ro = mel(ro, 0.82, ocre); me = mel(me, 0.12, ocre * 0.85);
  c = fondre(c, fondre(T11, T12, borne(coeur * 0.6 + 0.5 * f + 0.4 * mu)), rou * 0.82); me = mel(me, 0, rou); ro = mel(ro, 0.92, rou);
  h += rou * (0.022 + 0.022 * f2 + 0.02 * f + 0.012 * mu);
  // Pied et tête du flanc : crasse au bord des sertis.
  const pied = borne(pres(y, 7, 3) + pres(y, H - 7, 2.6)) * borne(0.45 + 0.6 * f + (m - 0.3)); c = fondre(c, T13, pied * 0.7); ro = mel(ro, 0.8, pied); me = mel(me, 0.2, pied);
  // Agrafe : fente noire irrégulière, pli rabattu dont l'arête est frottée ; éraflure blanche en travers, vers le bas (photo).
  const fe = borne(pres(s, 2.4, 0.55 + 0.25 * f2) * 1.6) * (0.75 + 0.25 * long); c = fondre(c, T14, fe); ro = mel(ro, 0.9, fe); me = mel(me, 0.1, fe); h -= fe * 0.1;
  const ar = pres(s, 1.2, 0.6) * borne(0.45 + f) * (1 - fe); c = fondre(c, T15, ar * 0.6);
  const er = pres(y - s * 0.02 + 0.5 * long, 57, 1.5) * bande(s, -21, 9, 3) * borne(0.9 + 1.2 * f); c = fondre(c, T16, er); ro = mel(ro, 0.35, er);
  return texel(c, ro, me, h);
}
/** 1. Bidon : fond rentré, sertis roulés, flanc un peu cabossé, anneau à gorge, oreilles d'anse. */
function bidon(seg = 192) {
  const flanc = Array.from({ length: 21 }, (_, i) => [R - TOLE / 2, 7.5 + (H - 15.5) * (i / 20)]);
  const axe = conges([[0, FOND], [R - 4.2, FOND, 1.2], [R - 4.2, 0.6, 1.2], [R + 1.2, 0.6, 1.6], [R + 1.2, 4.8, 1], ...flanc, [R + 1.2, H - 5, 1], [R + 1.2, H - 0.4, 1.7], [R - 2.6, H - 0.4, 1.2], [R - 3, H - 5.6, 0.8], [R - 5, H - 6, 0.8], [R - 6.4, H - 10.2, 1], [R - 8.4, H - 10.2, 1], [R - 9.6, H - 4, 0.8], [R - 10.8, H - 3.8, 0.6], [R - 10.9, H - 7]], 4);
  const pas = (a, r, y) => {
    if (r < R - 2 || y < 7 || y > H - 7) return r;
    const k = doux(7, 22, y) * doux(H - 7, H - 22, y), s = Math.abs(ecart(a, AGRAFE)) * R;
    return r + (fbm(Math.sin(a) * 82, y, Math.cos(a) * 82, 0.024, 3) - 0.5) * 2.1 * k + 0.4 * doux(3.4, 2.4, s);
  };
  const dehors = tour(peau(axe, TOLE / 2), cuire('bidon-dehors', (p, q) => ferBlanc(p, q, true), { w: 2048, h: 800, champs: champsDehors, ech: 8, reglages: { stretch: 1, fine: 0.012, fs: 12, tint: 0.03 } }), { seg, rayon: pas, pli: 0.7 });
  const dedans = tour(peau(axe, -TOLE / 2).reverse(), cuire('bidon-dedans', (p, q) => ferBlanc(p, q, false), { w: 512, h: 512, champs: champsTole, reglages: { stretch: 1, fine: 0.012 } }), { seg, rayon: pas, pli: 0.7 });
  const mO = cuire('bidon-oreille', (p, [m]) => { const f = grain(p.i, p.j), t = doux(0.46, 0.6, m + 0.09 * f); return [...fondre(fondre(T17, T18, borne(0.5 + 0.8 * f)), T19, t), mel(0.88, 0.45, t), mel(0.05, 0.85, t), (1 - t) * (0.05 + 0.04 * f)]; }, { w: 512, h: 128, champs: (p) => [fbm(p.x, p.y, p.z, 0.4, 3)] });
  const oreilles = [1, -1].map((s) => {
    const o = tour(conges([[OREILLE.r, -0.8], [OREILLE.r, 0.6, 0.5], [6.4, 1.2, 1], [5.8, 5.6, 0.8], [4.8, OREILLE.saillie, 0.8], [2.3, OREILLE.saillie, 0.5], [2.1, 2], [0, 1.8]]), mO, { seg: 40 });
    o.rotation.z = -s * Math.PI / 2; o.position.set(s * (R - 0.1) * MM, OREILLE.y * MM, 0); return o;
  });
  const g = G(dehors, dedans, oreilles);
  g.userData.hasInterior = true;
  return g;
}

// ------------------------------------------------------------------ graisse
// Contour de l'îlot de pâte brassée vu de dessus [x, z] (photo) : pointe à gauche, bord net derrière, jusqu'à l'anneau devant.
const ILOT = [[-55, -10], [-44, -25], [-16, -30], [10, -38], [34, -46], [56, -46], [68, -30], [68, -8], [62, 16], [48, 38], [28, 56], [4, 65], [-14, 60], [-22, 44], [-36, 26], [-50, 8]];
/** Distance signée au contour, positive dedans. */
function dedansIlot(x, z) {
  let d = 1e9, w = false;
  for (let i = 0, j = ILOT.length - 1; i < ILOT.length; j = i++) {
    const [ax, az] = ILOT[i], [bx, bz] = ILOT[j], ex = bx - ax, ez = bz - az, u = borne(((x - ax) * ex + (z - az) * ez) / (ex * ex + ez * ez));
    d = Math.min(d, Math.hypot(x - ax - ex * u, z - az - ez * u)); if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * ex) w = !w;
  }
  return w ? d : -d;
}
const S0 = ORIGINE.x * ca - ORIGINE.z * sa, S1 = S0 + PIN.soies * cp, S2 = S1 + PIN.virole * cp; // bouts des soies et de la virole, sur s
/** Dessus de la graisse au point (x, z) : h (mm), p (0 = fond huileux translucide, 1 = pâte blanche), noir (pied du manche), creux, plis. */
function dessus(x, z) {
  const s = x * ca - z * sa, t = x * sa + z * ca - PIN.cote, r = Math.hypot(x, z); // repère du pinceau : s vers le manche, t vers l'observateur
  const n1 = fbm(x, 0, z, 0.055, 3) - 0.5, n2 = fbm(x, 9, z, 0.17, 3) - 0.5, d = dedansIlot(x, z) + n1 * 15 + n2 * 9, p = doux(-0.7, 1.1, d);
  // Plaques déposées par le pinceau : marches à bord net, un peu en éventail, et grumeaux.
  const e = t + 0.42 * s + n1 * 34, pl = e / 15 + 40, k = Math.floor(pl), u = pl - k, ht = 1 + 2.3 * bruit(k * 1.7, 3, 8) + n1 * 4, marche = ht * doux(0, 0.3, u) * mel(1, 0.2, doux(0.3, 1, u));
  let h = p * (0.8 + Math.min(d, 5) * 0.22 + marche + Math.max(0, n2) * 3 + n2);
  // Îlot bas et étalé, qui se relève en pente douce vers le pinceau ; une mince couche seulement sur la virole.
  h += p * 6.5 * doux(60, 0, Math.abs(t + 4 + n1 * 10)) * doux(S0 - 34, S1 + 6, s) * doux(S2 + 30, S2, s) * doux(0, 16, d);
  const lar = mel(27, 11, doux(S1 - 2, S1 + 18, s)), brut = ORIGINE.y + (s - S0) * (sp / cp) - NIVEAU + 6.2, haut = brut - 2.5 * Math.log(1 + Math.exp((brut - 18.5) / 2.5)); // plafonné sous le haut de l'anneau : la virole engluée ressort au pied du manche
  const mont = doux(lar + 27, lar - 3, Math.abs(t + n1 * 9)) * doux(S0 - 12, S0 + 8, s) * doux(S2 + 11, S2 - 1, s + n2 * 5);
  h = Math.max(h, mel(h, haut + 0.7 + Math.abs(n2) * 4 + marche * 0.35, mont * mel(mont, 1, 0.45)));
  const noir = 0.85 * doux(S2 - 14, S2 + 2, s + n1 * 14) * doux(S2 + 15, S2 + 7, s) * doux(17, 8, Math.abs(t - 1) + n2 * 10);
  // Fond huileux : ondulation lente, trace ambrée le long du bord arrière, ménisque sur la tôle.
  const am = Math.exp(-(((d + 3.6) / 1.5) ** 2)) * doux(-30, -5, x) * doux(62, 40, x) * doux(5, -12, z);
  h += (1 - p) * ((fbm(x, 40, z, 0.03, 2) - 0.5) * 3 + 0.9 * am) + 2.2 * doux(R - 9, R - 0.8, r);
  return { h, p, noir, am, u, d, n1, n2, mont };
}
let mGraisse = null;
/** Matière de la graisse, à plat sur le dessus : pâte blanc crème grumeleuse, fond jaune verdâtre translucide et brillant. */
function matGraisse() {
  if (mGraisse) return mGraisse;
  const n = 1024, c = new Uint8Array(n * n * 4), o = new Uint8Array(n * n * 4), rl = new Float32Array(n * n), D = [], m = 176;
  for (let j = 0; j <= m; j++) for (let i = 0; i <= m; i++) { const x = (i / m * 2 - 1) * R, z = (j / m * 2 - 1) * R, d = dessus(x, z); D.push([d.p, d.noir, d.am, d.d, d.n1, d.n2, d.mont, fbm(x, 5, z, 0.03, 4)]); }
  const q = new Float32Array(8);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const u = (i + 0.5) / n * m, v = (j + 0.5) / n * m, i0 = Math.floor(u), j0 = Math.floor(v), fu = u - i0, fv = v - j0, A = D[j0 * (m + 1) + i0], B = D[j0 * (m + 1) + i0 + 1], C = D[(j0 + 1) * (m + 1) + i0], E = D[(j0 + 1) * (m + 1) + i0 + 1];
    for (let k = 0; k < 8; k++) q[k] = (A[k] * (1 - fu) + B[k] * fu) * (1 - fv) + (C[k] * (1 - fu) + E[k] * fu) * fv;
    const x = ((i + 0.5) / n * 2 - 1) * R, z = ((j + 0.5) / n * 2 - 1) * R, s = x * ca - z * sa, t = x * sa + z * ca - PIN.cote, f = grain(i, j), f2 = grain(j * 2 + 60, i * 2 + 200), lg = grain(Math.round(s * 1.6) + 200, Math.round(t * 12 + s * 3) + 90), e = (j * n + i) * 4;
    const p = doux(-0.5, 0.7, q[3] + f * 1.3), noir = borne(q[1] * (0.95 + 0.5 * f)) * doux(0.62, 0.2, lg);
    let k = fondre(T20, T21, borne(doux(0.38, 0.66, q[7]) + doux(-20, -70, x) * 0.45));
    k = fondre(k, T22, doux(-7, 0, q[3]) * 0.55); k = fondre(k, T23, borne(q[2] * (0.75 + 0.3 * f)));
    k = fondre(k, fondre(T24, T25, borne(0.35 - q[5] * 2 + 0.12 * lg + 0.05 * f)), p);
    k = fondre(k, T26, p * borne(doux(0.1, 0.24, q[4] + 0.05 * lg) * 0.3 + q[6] * doux(0.15, 0.6, lg + 0.3 * f2) * 0.35)); // traînées grises
    k = fondre(k, T27, noir * 0.92);
    c[e] = k[0]; c[e + 1] = k[1]; c[e + 2] = k[2]; c[e + 3] = 255;
    o[e] = 255; o[e + 1] = 255 * borne(mel(0.1, 0.24 + 0.04 * f, p)); o[e + 2] = 0; o[e + 3] = 255;
    rl[j * n + i] = p * (0.012 * f + 0.024 * lg) + noir * 0.05 * f2;
  }
  // Teinte peu verticale : v suit +z, le repère de la carte suit les dérivées des UV.
  mGraisse = matiereTextures('graisse-filets', c, o, n, n, 'plastic', { fine: 0.008, wave: 0.003, env: 1.2, tint: 0.01, rough: 0.03 }, { clearcoat: 0.55, clearcoatRoughness: 0.12, specularIntensity: 0.9 });
  mGraisse.normalMap = normales(rl, n, n, () => 2 * R, 2 * R);
  return mGraisse;
}
/** 2. Graisse : dessus modelé, flanc et dessous contre la tôle, bavures sur l'anneau devant le pinceau. */
function graisse(SEG = 270, ANN = 104) {
  const rG = R - 1.3, pos = [], uv = [], idx = [], P = (r, a, y) => { const x = r * Math.sin(a), z = r * Math.cos(a); pos.push(x * MM, y * MM, z * MM); uv.push((x / R + 1) / 2, (z / R + 1) / 2); };
  const N = ANN + 3, W = SEG + 1;
  for (let i = 0; i < N; i++) for (let j = 0; j <= SEG; j++) {
    const a = (j / SEG) * TAU, r = i <= ANN ? rG * Math.pow(i / ANN, 0.85) : i === ANN + 1 ? rG : 0;
    P(r, a, i <= ANN ? NIVEAU + dessus(r * Math.sin(a), r * Math.cos(a)).h : FOND + 0.6);
  }
  for (let i = 0; i < N - 1; i++) for (let j = 0; j < SEG; j++) { const a = i * W + j, b = a + 1, c = a + W, d = c + 1; if (i > 0) idx.push(a, c, b); if (i < N - 2) idx.push(b, c, d); }
  let g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('normal', new THREE.Float32BufferAttribute(new Float32Array(pos.length), 3)); g.setIndex(idx);
  g = creaseNormals(g, 0.9);
  const m = new THREE.Mesh(g, matGraisse()); m.userData.noEdges = true;
  // Bavures : courtes touches de pâte écrasées en travers de l'anneau, devant le manche ; bords amincis, épaisseur inégale.
  const rnd = alea(12), touches = [], rim = [[R - 10.6, H - 3.6], [R - 9, H - 5.2], [R - 7.4, H - 9.4], [R - 5.6, H - 7.4], [R - 3.2, H - 4.4], [R - 2.7, H - 0.6], [R - 0.6, H - 0.2], [R + 1.3, H - 0.9], [R + 1.5, H - 3.6], [R + 1.4, H - 6]];
  const cr = new THREE.CatmullRomCurve3(rim.map(([r, y]) => new THREE.Vector3(r, y, 0)), false, 'centripetal'), nu = 26, nv = 10;
  for (let k = 0; k < 10; k++) {
    const a = (-72 + k * 3.3 + (rnd() - 0.5) * 2.2) * RAD, u0 = k % 4 === 1 ? 0.26 : 0.36 + 0.14 * rnd(), u1 = k % 5 !== 1 && k % 3 !== 2 ? 0.86 + 0.12 * rnd() : 0.66 + 0.16 * rnd(), lg = 0.8 + 0.9 * rnd() ** 2, ep = 0.24 + 0.24 * rnd(), biais = 0.03 + (rnd() - 0.5) * 0.07, P0 = [];
    for (let i = 0; i <= nu; i++) {
      const w = i / nu, c = cr.getPointAt(mel(u0, u1, w)), T = cr.getTangentAt(mel(u0, u1, w)), l = lg * Math.sqrt(borne(Math.min(w, 1 - w) * 14 + 0.02)) * (0.7 + 0.7 * bruit(w * 6, k * 3.1, 4)), e = ep * (0.5 + 1.1 * bruit(w * 7, k * 5.3, 9)) * Math.sqrt(borne(Math.min(w, 1 - w) * 16));
      for (let j = 0; j <= nv; j++) {
        const x = (j / nv) * 2 - 1, d = e * Math.sqrt(Math.max(0, 1 - x * x)) * (0.75 + 0.5 * bruit(w * 9, x * 3 + k, 6)) - 0.05, r = c.x - T.y * d, y = c.y + T.x * d, b = a + biais * w + ((x + (bruit(w * 8, k, 1) - 0.5) * 0.5) * l) / r;
        P0.push(new THREE.Vector3(r * Math.cos(b) * MM, y * MM, -r * Math.sin(b) * MM));
      }
    }
    const pos2 = [], id = []; for (const v of P0) pos2.push(v.x, v.y, v.z);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * (nv + 1) + j; id.push(q, q + nv + 1, q + 1, q + 1, q + nv + 1, q + nv + 2); }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P0.length * 2), 2)); g2.setIndex(id); g2.computeVertexNormals(); touches.push(g2);
  }
  const b = new THREE.Mesh(mergeGeometries(touches, false), unie('graisse-bavure', 0xeeead8, { rug: 0.45, fini: 'plastic', clearcoat: 0.25, clearcoatRoughness: 0.25, side: THREE.DoubleSide })); b.userData.noEdges = true;
  const o = G(m, b); o.userData.hasInterior = true;
  return o;
}

// ------------------------------------------------------------------ pinceau
/** Section superelliptique : demi-largeur l, demi-épaisseur e, exposant n. */
const sup = (l, e, n) => (a) => (Math.abs(Math.sin(a) / l) ** n + Math.abs(Math.cos(a) / e) ** n) ** (-1 / n);
/** 3. Pinceau : soies, virole, manche. Repère : Y vers le bout du manche, Z vers le dessus, 0 au bout des soies. */
function pinceau() {
  const y1 = PIN.soies, y2 = y1 + PIN.virole, y3 = LONG, pas = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => [1, mel(a, b, i / n)]);
  const soies = tour([[0, 1], ...pas(1, y1, 16), [0, y1]], cuire('pinceau-soies', (p, [m]) => { const f = grain(p.i * 2, p.j >> 3), g = grain(p.i, p.j), t = borne(doux(0.35, 0.6, m + 0.1 * g) + f * 0.35); return [...fondre(T28, CREME, t), 0.55 + 0.1 * f, 0, 0.25 * f]; }, { w: 512, h: 128, fini: 'rubber', reglages: { fine: 0.02 }, champs: (p) => [fbm(p.a * 9, p.y, 4, 0.14, 3)] }),
    { seg: 96, rayon: (a, r, y) => sup(25 * mel(0.93, 1, doux(0, 25, y)), 5.5 * mel(0.35, 1, doux(0, 24, y)), 5)(a) + (bruit(a * 40, y * 0.06, 1) - 0.5) * 0.9 });
  // Virole pincée : large aux soies, resserrée au manche.
  const pv = conges([[0, y1 - 1], [1, y1 - 1], [1, y1 + 5], [0.95, y1 + 6.2, 1], [1, y1 + 7.4], ...Array.from({ length: 10 }, (_, i) => [1, y1 + 9 + i * 1.8]), [1, y2], [0, y2]], 3);
  const virole = tour(pv, cuire('pinceau-virole', (p, [m, n]) => { const f = grain(p.i, p.j), s = doux(0.34, 0.8, n * 0.55 + m * 0.35 + 0.14 * f + 0.3 * doux(y2 - 3, y1 + 9, p.y) - 0.06); return [...fondre(fondre(T30, T27, borne(doux(0.35, 0.65, m) + 0.3 * f)), T25, s * 0.8), 0.45 + 0.12 * f, 0, 0.08 * s * (1 + f)]; }, { w: 512, h: 128, reglages: { stretch: 1, fine: 0.012 }, champs: (p) => [fbm(p.a * 12, p.y, 7, 0.2, 4), fbm(p.a * 12, p.y * 1.4, 30, 0.2, 3)] }),
    { seg: 96, pli: 0.7, rayon: (a, r, y) => { const k = doux(y1 + 2, y1 + 17, y); return r * sup(mel(25, 10, k), mel(5.6, 6, k), mel(6, 2.6, k))(a) + k * 2.2 * (fbm(a * 3.2 + 9, y * 0.12, 5, 1, 3) - 0.42); } });
  // Manche : gorge à la virole, ventre, bout arrondi ; ovale de 19 × 13 mm.
  const d = (y) => mel(1.12, 1, doux(0, 26, y)) - 0.1 * Math.exp(-(((y - 6) / 5) ** 2)) - 0.07 * doux(95, 180, y);
  const pm = [[0, y2 - 0.1]]; for (let i = 0; i <= 44; i++) { const y = (PIN.manche - 2.5) * (i / 44); pm.push([d(y), y2 + y]); }
  pm.push([d(184) * 0.95, y3 - 1.2], [d(184) * 0.84, y3 - 0.3], [d(184) * 0.7, y3], [0, y3]);
  const manche = tour(pm, cuire('pinceau-manche', (p, [g, m, veine, tr]) => {
    const y = p.y - y2, a = ecart(p.a, 0), f = grain(p.i, p.j), fl = grain(p.i * 3 + 40, (p.j >> 3) + 210);
    let c = fondre(T31, T32, borne(doux(0.28, 0.72, g * 0.35 + veine * 0.65) + 0.4 * fl)), ro = 0.62 + 0.1 * f, h = 0.03 * fl;
    // Vernis écaillé (bois grisé dessous), crasse de la main au milieu du manche.
    const use = doux(0.56, 0.72, m * 0.7 + veine * 0.3 + 0.1 * f + 0.12 * fl); c = fondre(c, fondre(T33, T34, borne(0.5 + 0.8 * fl)), use * 0.6); ro = mel(ro, 0.8, use); h -= use * 0.05;
    const main = pres(y, 82, 60) * borne(doux(0.36, 0.66, g + 0.12 * f) + 0.15) * 0.62; c = fondre(c, T35, main); ro = mel(ro, 0.6, main);
    // Étiquette blanche sur le dessus, bords un peu mangés ; bout trempé dans le blanc.
    const b = (m - 0.5) * 0.9 + 0.35 * f, bl = doux(PIN.bande[0] - 0.4, PIN.bande[0] + 0.2, y + b) * doux(PIN.bande[1] + 0.4, PIN.bande[1] - 0.2, y + b) * doux(1.42, 1.36, Math.abs(a - 0.25) + b * 0.05);
    c = fondre(c, fondre(T36, T37, borne(doux(0.4, 0.72, g * 0.5 + m * 0.5) * 0.8 + 0.25 * f + 0.2 * fl)), bl * borne(1.02 - 0.6 * doux(0.62, 0.8, m + 0.14 * f))); ro = mel(ro, 0.7, bl); h += bl * 0.09;
    const bt = doux(PIN.manche - PIN.bout - 0.3, PIN.manche - PIN.bout + 0.3, y + b * 2.4) * doux(-0.75, -0.55, f); c = fondre(c, T38, bt); ro = mel(ro, 0.6, bt); h += bt * 0.05;
    // Pâte : manchette noirâtre à la virole, traces de doigts en virgules sur le premier tiers.
    const gr = doux(11, 2, y + (g - 0.5) * 14 + 3 * f), vir = doux(0.63, 0.68, tr + 0.05 * f + 0.05 * fl) * doux(78, 40, y);
    c = fondre(c, T39, gr * 0.85); c = fondre(c, T40, borne(vir)); ro = mel(ro, 0.42, borne(vir)); h += vir * 0.16;
    return texel(c, ro, 0, h);
  }, { w: 512, h: 1024, fini: 'plastic', reglages: { fine: 0.01, tint: 0.02 }, champs: (p) => { const y = p.y - y2, s = 9 * Math.sin(p.a), k = 9 * Math.cos(p.a); return [fbm(s, y * 0.35, k, 0.12, 4), fbm(s, y, k + 40, 0.22, 4), fbm(s, y * 0.05, k + 80, 0.5, 3), fbm(s * 1.3 + y * 0.5, y * 0.5, k + 11, 0.24, 2)]; } }),
  { seg: 72, pli: 0.8, rayon: (a, r) => r * sup(PIN.l / 2, PIN.e / 2, 2.35)(a) });
  return G(soies, virole, manche);
}
/** Pinceau posé : manche appuyé sur le serti, tête dans la graisse. */
function pose() {
  const p = pinceau(), Y = DIR, X = new THREE.Vector3(sa, 0, ca), Z = new THREE.Vector3().crossVectors(X, Y);
  p.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, Y, Z)); p.position.copy(ORIGINE).multiplyScalar(MM);
  return p;
}

// ------------------------------------------------------------------ assemblage
export function P01(api) {
  api.part('1', bidon(), [0, 0, 0], { labelAt: [0, H * 0.45 * MM, R * MM] });
  api.part('2', graisse(), [0, 0.17, 0], { labelAt: [-R * 0.55 * MM, (NIVEAU + 2) * MM, R * 0.2 * MM] });
  api.part('3', pose(), [0.1, 0.3, -0.045], { labelAt: [0, (PIN.soies + PIN.virole + 70) * MM, 7 * MM] });
  return { view: { dir: [0.3, 0.6, 0.85], section: { axis: 'z', pos: 0.5 } } };
}
/** Bidon, graisse et pinceau assemblés, allégés, pour un décor (même nom et mêmes options que l'ancien modèle). */
export function ensemble({ seg = 64, SEG = 64, ANN = 30 } = {}) {
  const g = G(bidon(seg), graisse(SEG, ANN), pose());
  g.name = 'graisse-a-filets';
  return g;
}

export default { P01 };
export const refonte = { date: '2026-12-22', sources: 'deux photos du bidon fournies par le client (P01) et page de cotes P02' };
