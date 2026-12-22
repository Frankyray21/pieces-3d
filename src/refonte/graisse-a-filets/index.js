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
const PIN = { soies: 55, virole: 28, manche: 185, l: 19, e: 13, bande: [100, 143], bout: 6, hors: 160, pente: 18 * RAD, angle: 25 * RAD };
const LONG = PIN.soies + PIN.virole + PIN.manche;
const ca = Math.cos(PIN.angle), sa = Math.sin(PIN.angle), cp = Math.cos(PIN.pente), sp = Math.sin(PIN.pente);
const DIR = new THREE.Vector3(cp * ca, sp, -cp * sa);
const APPUI = new THREE.Vector3((R - 1) * ca, H + PIN.e / 2 + 0.3, -(R - 1) * sa);
const ORIGINE = APPUI.clone().addScaledVector(DIR, -(LONG - PIN.hors)); // bout des soies

const G = (...o) => { const g = new THREE.Group(); g.add(...o.flat()); return g; };
const pres = (v, c, l) => borne(1 - Math.abs(v - c) / l);
const ecart = (a, b) => { const d = a - b; return d - TAU * Math.round(d / TAU); };
const CREME = rvb(226, 215, 176), HUILE = rvb(194, 175, 118);
// Teintes des matières cuites.
const T0 = rvb(186, 188, 190), T1 = rvb(132, 134, 137), T2 = rvb(150, 92, 52), T3 = rvb(62, 56, 47), T4 = rvb(208, 210, 214), T5 = rvb(180, 182, 186), T6 = rvb(210, 205, 193), T7 = rvb(172, 170, 166), T8 = rvb(226, 228, 232), T9 = rvb(92, 90, 88), T10 = rvb(172, 136, 98), T11 = rvb(178, 112, 66), T12 = rvb(112, 70, 46), T13 = rvb(70, 60, 50), T14 = rvb(38, 32, 28), T15 = rvb(212, 212, 208), T16 = rvb(226, 226, 220), T17 = rvb(152, 92, 52), T18 = rvb(96, 60, 40), T19 = rvb(150, 146, 138), T20 = rvb(196, 187, 140), T21 = rvb(150, 144, 98), T22 = rvb(208, 198, 150), T23 = rvb(184, 118, 44), T24 = rvb(244, 241, 228), T25 = rvb(214, 206, 178), T26 = rvb(118, 112, 98), T27 = rvb(50, 45, 41), T28 = rvb(52, 43, 36), T29 = rvb(112, 106, 98), T30 = rvb(58, 52, 47), T31 = rvb(184, 92, 52), T32 = rvb(136, 62, 38), T33 = rvb(128, 92, 66), T34 = rvb(84, 60, 46), T35 = rvb(82, 56, 44), T36 = rvb(230, 226, 210), T37 = rvb(176, 164, 138), T38 = rvb(220, 221, 216), T39 = rvb(58, 48, 41), T40 = rvb(232, 226, 204);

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
    let cr = 0; // crasse au creux des plis
    if (dehors) cr = r > R - 3 ? borne(pres(y, 5.6, 1.6) + pres(y, H - 6, 1.4)) : r < R - 5 && y < 20 ? 0.5 : 0;
    if (dehors && r < R - 1.5 && y > H - 22) cr = pres(y, H - 10.5, 3.6) * 0.95 + pres(y, H - 5.8, 1) * 0.5;
    if (dehors && r > R - 3 && y < 7) { const ro2 = doux(0.52, 0.66, g * 0.6 + m * 0.4 + f * 0.05); c = fondre(c, T2, ro2 * 0.7); ro = mel(ro, 0.8, ro2); me = mel(me, 0.2, ro2 * 0.8); }
    cr = borne(cr * (0.6 + 0.8 * m + 0.35 * f)); c = fondre(c, T3, cr); ro = mel(ro, 0.55, cr); me = mel(me, 0.1, cr);
    if (!dehors && r > R - 2 && y < H - 7) { const w = doux(H - 9, NIVEAU + 3, y + (m - 0.5) * 16 + f * 2.5); c = fondre(c, fondre(HUILE, CREME, doux(0.45, 0.65, m)), w * 0.92); ro = mel(ro, 0.3, w); me = mel(me, 0, w); }
    return texel(c, ro, me, f * 0.006);
  }
  const claire = bande(s + 6 * (m - 0.5) + f, -24, -1, 6) * 0.65;
  // Fond : fer-blanc sous un voile de poussière et d'oxyde, moucheté fin ; quelques frottis presque noirs.
  let c = fondre(T4, T5, borne(0.5 + 0.5 * long + (v - 0.5))), ro = 0.36 + 0.07 * f, me = 0.92, h = 0.004 * f;
  const voile = (1 - claire) * borne(doux(0.25, 0.8, g * 0.4 + m * 0.3 + v * 0.3 + f * 0.07) * 0.75 + 0.08);
  c = fondre(c, fondre(T6, T7, borne(0.45 + 0.35 * f2 + (k - 0.5))), voile * 0.5); ro = mel(ro, 0.58, voile); me = mel(me, 0.6, voile);
  c = fondre(c, T8, claire * 0.5); me = mel(me, 0.7, claire); ro = mel(ro, 0.42, claire);
  const frot = (1 - claire) * borne(0.5 * doux(0.66, 0.84, k * 0.7 + v * 0.3 + long * 0.08) + 0.9 * pres(s + (y - 150) * 0.5, -92, 9) * pres(y, 146, 22) * (0.5 + 1.3 * long + 0.5 * f));
  c = fondre(c, T9, frot * 0.26); ro = mel(ro, 0.55, frot * 0.6);
  // Rouille : voile ocre large, puis cœurs orangés aux bords rongés par le grain, coulures vers le bas.
  const bas = doux(64, 10, y), haut = doux(H - 78, H - 24, y);
  const ou = 0.085 * bas + 0.085 * bande(s, 3, 48, 7) * (0.45 + 0.55 * haut) + 0.1 * bande(s, -56, -30, 6) * (0.35 + 0.65 * Math.max(haut, bas)) + 0.07 * haut * bande(s, 170, 235, 22) + 0.05 * haut * bande(s, -190, -150, 14) - 0.16 * claire;
  const n = g * 0.45 + m * 0.3 + v * 0.25 + ou + 0.05 * f + 0.025 * long, ocre = doux(0.5, 0.76, n), rou = doux(0.6, 0.76, n + 0.09 * f2 + 0.05 * f + 0.05 * (v - 0.5));
  c = fondre(c, T10, ocre * 0.6); ro = mel(ro, 0.8, ocre); me = mel(me, 0.15, ocre * 0.85);
  c = fondre(c, fondre(T11, T12, borne(doux(0.62, 0.8, n) * 0.7 + 0.5 * f2)), rou * 0.86); me = mel(me, 0, rou); ro = mel(ro, 0.9, rou);
  h += rou * (0.015 + 0.02 * f2 + 0.012 * f);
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
  const dehors = tour(peau(axe, TOLE / 2), cuire('bidon-dehors', (p, q) => ferBlanc(p, q, true), { w: 1536, h: 704, champs: champsTole, ech: 6, reglages: { stretch: 1, fine: 0.012, fs: 12, tint: 0.03 } }), { seg, rayon: pas, pli: 0.7 });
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
  const s = x * ca - z * sa, t = x * sa + z * ca, r = Math.hypot(x, z); // repère du pinceau : s vers le manche, t vers l'observateur
  const n1 = fbm(x, 0, z, 0.055, 3) - 0.5, n2 = fbm(x, 9, z, 0.17, 3) - 0.5, d = dedansIlot(x, z) + n1 * 15 + n2 * 9, p = doux(-0.7, 1.1, d);
  // Plaques déposées par le pinceau : marches à bord net, un peu en éventail, et grumeaux.
  const e = t + 0.42 * s + n1 * 34, pl = e / 15 + 40, k = Math.floor(pl), u = pl - k, ht = 1 + 2.3 * bruit(k * 1.7, 3, 8) + n1 * 4, marche = ht * doux(0, 0.3, u) * mel(1, 0.2, doux(0.3, 1, u));
  let h = p * (0.8 + Math.min(d, 5) * 0.22 + marche + Math.max(0, n2) * 3 + n2);
  // Le pinceau est enfoui : la pâte monte sur lui, étroite et sale au pied du manche.
  const lar = mel(29, 14, doux(S1 + 9, S2, s)), haut = ORIGINE.y + (s - S0) * (sp / cp) - NIVEAU + mel(7, 8.5, doux(S1, S2, s));
  const mont = doux(lar + 24, lar - 1.5, Math.abs(t + n1 * 5)) * doux(S0 - 16, S0 + 8, s) * doux(S2 + 15, S2 - 1, s + n2 * 5);
  h = Math.max(h, mel(h, haut + 2.6 + n2 * 4 + (marche - 1.5) * 0.5, mont));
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
    const x = ((i + 0.5) / n * 2 - 1) * R, z = ((j + 0.5) / n * 2 - 1) * R, s = x * ca - z * sa, t = x * sa + z * ca, f = grain(i, j), f2 = grain(j * 2 + 60, i * 2 + 200), lg = grain(Math.round(s * 1.6) + 200, Math.round(t * 12 + s * 3) + 90), e = (j * n + i) * 4;
    const p = doux(-0.5, 0.7, q[3] + f * 1.3), noir = borne(q[1] * (0.95 + 0.5 * f)) * doux(0.62, 0.2, lg);
    let k = fondre(T20, T21, borne(doux(0.38, 0.66, q[7]) + doux(-20, -70, x) * 0.45));
    k = fondre(k, T22, doux(-7, 0, q[3]) * 0.55); k = fondre(k, T23, borne(q[2] * (0.75 + 0.3 * f)));
    k = fondre(k, fondre(T24, T25, borne(0.35 - q[5] * 2 + 0.12 * lg + 0.05 * f)), p);
    k = fondre(k, T26, p * borne(doux(0.1, 0.24, q[4] + 0.05 * lg) * 0.3 + q[6] * doux(0.15, 0.6, lg + 0.3 * f2) * 0.35)); // traînées grises
    k = fondre(k, T27, noir * 0.92);
    c[e] = k[0]; c[e + 1] = k[1]; c[e + 2] = k[2]; c[e + 3] = 255;
    o[e] = 255; o[e + 1] = 255 * borne(mel(0.1, 0.24 + 0.04 * f, p)); o[e + 2] = 0; o[e + 3] = 255;
    rl[j * n + i] = p * (0.012 * f + 0.045 * lg) + noir * 0.05 * f2;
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
  for (let k = 0; k < 14; k++) {
    const a = (13 - k * 2.5 + (rnd() - 0.5) * 1.8) * RAD, u0 = k % 4 === 1 ? 0.3 : 0.44 + 0.1 * rnd(), u1 = k % 3 === 0 ? 0.9 + 0.09 * rnd() : 0.62 + 0.24 * rnd(), lg = 0.55 + 0.8 * rnd() ** 2, ep = 0.3 + 0.3 * rnd(), biais = (rnd() - 0.5) * 0.05, P0 = [];
    for (let i = 0; i <= nu; i++) {
      const w = i / nu, c = cr.getPointAt(mel(u0, u1, w)), T = cr.getTangentAt(mel(u0, u1, w)), l = lg * Math.sqrt(borne(Math.min(w, 1 - w) * 6 + 0.02)) * (0.7 + 0.7 * bruit(w * 6, k * 3.1, 4)), e = ep * (0.5 + 1.1 * bruit(w * 7, k * 5.3, 9)) * Math.sqrt(borne(Math.min(w, 1 - w) * 9));
      for (let j = 0; j <= nv; j++) {
        const x = (j / nv) * 2 - 1, d = e * Math.sqrt(Math.max(0, 1 - x * x)) * (0.75 + 0.5 * bruit(w * 9, x * 3 + k, 6)) - 0.12, r = c.x - T.y * d, y = c.y + T.x * d, b = a + biais * w + ((x + (bruit(w * 8, k, 1) - 0.5) * 0.5) * l) / r;
        P0.push(new THREE.Vector3(r * Math.cos(b) * MM, y * MM, -r * Math.sin(b) * MM));
      }
    }
    const pos2 = [], id = []; for (const v of P0) pos2.push(v.x, v.y, v.z);
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const q = i * (nv + 1) + j; id.push(q, q + nv + 1, q + 1, q + 1, q + nv + 1, q + nv + 2); }
    const g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos2, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P0.length * 2), 2)); g2.setIndex(id); g2.computeVertexNormals(); touches.push(g2);
  }
  const b = new THREE.Mesh(mergeGeometries(touches, false), unie('graisse-bavure', 0xe2dcc4, { rug: 0.45, fini: 'plastic', clearcoat: 0.25, clearcoatRoughness: 0.25, side: THREE.DoubleSide })); b.userData.noEdges = true;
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
  const virole = tour(pv, cuire('pinceau-virole', (p, [m, n]) => { const f = grain(p.i, p.j), s = doux(0.42, 0.56, n + 0.08 * f); return [...fondre(fondre(T29, T30, borne(doux(0.35, 0.65, m) + 0.3 * f)), CREME, s * 0.8), mel(0.5, 0.4, s), 0.7 * (1 - s), 0.08 * s * (1 + f)]; }, { w: 512, h: 128, reglages: { stretch: 1, fine: 0.012 }, champs: (p) => [fbm(p.a * 12, p.y, 7, 0.2, 4), fbm(p.a * 12, p.y, 30, 0.12, 3)] }),
    { seg: 96, pli: 0.7, rayon: (a, r, y) => { const k = doux(y1 + 8, y2 - 1, y); return r * sup(mel(26, 11.4, k), mel(6.5, 7.6, k), mel(6, 2.6, k))(a); } });
  // Manche : gorge à la virole, ventre, bout arrondi ; ovale de 19 × 13 mm.
  const d = (y) => mel(1.12, 1, doux(0, 26, y)) - 0.1 * Math.exp(-(((y - 6) / 5) ** 2)) - 0.07 * doux(95, 180, y);
  const pm = [[0, y2 - 0.1]]; for (let i = 0; i <= 44; i++) { const y = (PIN.manche - 2.5) * (i / 44); pm.push([d(y), y2 + y]); }
  pm.push([d(184) * 0.95, y3 - 1.2], [d(184) * 0.84, y3 - 0.3], [d(184) * 0.7, y3], [0, y3]);
  const manche = tour(pm, cuire('pinceau-manche', (p, [g, m, veine, tr]) => {
    const y = p.y - y2, a = ecart(p.a, 0), f = grain(p.i, p.j), fl = grain(p.i * 3 + 40, (p.j >> 3) + 210);
    let c = fondre(T31, T32, borne(doux(0.3, 0.7, g * 0.6 + veine * 0.4) + 0.22 * fl)), ro = 0.44 + 0.08 * f, h = 0.03 * fl;
    // Vernis écaillé (bois grisé dessous), crasse de la main au milieu du manche.
    const use = doux(0.61, 0.66, m + 0.09 * f + 0.05 * fl); c = fondre(c, fondre(T33, T34, borne(0.5 + 0.8 * fl)), use * 0.85); ro = mel(ro, 0.75, use); h -= use * 0.05;
    const main = pres(y, 82, 60) * borne(doux(0.4, 0.65, g + 0.12 * f) + 0.1) * 0.5; c = fondre(c, T35, main); ro = mel(ro, 0.6, main);
    // Étiquette blanche sur le dessus, bords un peu mangés ; bout trempé dans le blanc.
    const b = (m - 0.5) * 0.9 + 0.35 * f, bl = doux(PIN.bande[0] - 0.4, PIN.bande[0] + 0.2, y + b) * doux(PIN.bande[1] + 0.4, PIN.bande[1] - 0.2, y + b) * doux(1.42, 1.36, Math.abs(a - 0.25) + b * 0.12);
    c = fondre(c, fondre(T36, T37, borne(doux(0.5, 0.8, g) + 0.25 * f)), bl * 0.97); ro = mel(ro, 0.7, bl); h += bl * 0.09;
    const bt = doux(PIN.manche - PIN.bout - 0.3, PIN.manche - PIN.bout + 0.3, y + b * 2.4) * doux(-0.75, -0.55, f); c = fondre(c, T38, bt); ro = mel(ro, 0.6, bt); h += bt * 0.05;
    // Pâte : manchette noirâtre à la virole, traces de doigts en virgules sur le premier tiers.
    const gr = doux(11, 2, y + (g - 0.5) * 14 + 3 * f), vir = doux(0.63, 0.68, tr + 0.05 * f + 0.05 * fl) * doux(78, 40, y);
    c = fondre(c, T39, gr * 0.85); c = fondre(c, T40, borne(vir)); ro = mel(ro, 0.42, borne(vir)); h += vir * 0.16;
    return texel(c, ro, 0, h);
  }, { w: 512, h: 1024, fini: 'plastic', reglages: { fine: 0.01, tint: 0.02 }, params: { clearcoat: 0.15, clearcoatRoughness: 0.4 }, champs: (p) => { const y = p.y - y2, s = 9 * Math.sin(p.a), k = 9 * Math.cos(p.a); return [fbm(s, y * 0.35, k, 0.12, 4), fbm(s, y, k + 40, 0.22, 4), fbm(s, y * 0.05, k + 80, 0.5, 3), fbm(s * 1.3 + y * 0.5, y * 0.5, k + 11, 0.24, 2)]; } }),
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
