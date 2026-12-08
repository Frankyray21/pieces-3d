// P012 — Treuil de câble (wireline hoist) XW-900 / XW-1300, 206-100 (manuel GA035 rév. B, page 9 : éclaté X-Spec
// C2942 et liste de 40 repères avec poids unitaires en lb). Vis d'enroulement 206-019 : P013 (repère 8).
// Ce treuil ne figure sur aucune photo de la MRI 4845 : seul le dessin fait foi.
//
// REPÈRE PROPRE : origine au centre de la base 206-014, sur sa face de dessous. Z = axe du tambour (plaque gauche
// 206-016 et moteur hydraulique côté +Z, plaque droite 206-015 et transmission côté −Z), X vers le côté du
// guide-câble (vis d'enroulement et sortie du câble par la fente du carter avant 206-023), Y vers le haut.
// Hors tout ≈ 24,5 (X) × 14,7 (Y) × 29,5 po (Z, du boulon du volant 206-018 au bout du moteur), soit 0,62 × 0,37 × 0,75 m.
// Axe du tambour à x = +0,23 po, y = 7 po ; axe de la vis à x = 10,87, y = 5,2 po (TREUIL.axe et TREUIL.vis, en mètres).
//
// Même famille que le treuil XW-2100 du DR-1500 (dr1500-u, P014) : mêmes paliers MFC-2, pignon 40BS14-1, pignon
// 206-033, tendeur Rosta SE15 et pignon N0.500-10S, volant 206-018, rondelle 206-004. Différences lues page 9 :
// moteur hydraulique WL-1401-DR6 sur un support en cloche 206-027 côté gauche (bague d'encodeur 206-028 entre le
// palier et le support), chaîne de 39 po listée (206-032), quatre entretoises 206-020, base 206-014 à quatre
// taquets, carter avant 206-023 à fente (doublure 206-025 et plaque de maintien 206-026 à l'intérieur), plaque de
// garde 206-030 en cornière sous le carter avant, gardes latérales 206-022 (droite, sur la chaîne) et 206-031.
// La sonde IFM 205 dessinée sur le support de moteur n'a pas de ligne dans la liste : elle n'est pas dessinée.
//
// COTES (pouces) — sources :
//   [manuel] chaîne 39 po (78 pas de 1/2, RS40), pignon 40BS14 alésage 1 po, clavette 1/4 × 1/4 × 1, paliers MFC-2
//            (arbre Ø 2), arbre du moteur Ø 1 1/4, doublure 0,250 po, visserie désignée.
//   [norme]  pignons ANSI 40 : rayon primitif = p / (2 sin(π/N)) (14, 52 et 10 dents comme le XW-2100) ;
//            maillons RS40 ; Rosta SE15 (corps ≈ 40 mm, bras 80 mm, vis M8).
//   [poids, colonne de droite] tambour 84,6 lb → fût Ø 7,7 × 3/8 sur 13,4 po, joues Ø 11,8 × 1/2, arbre Ø 2 ;
//            entretoises 1,97 lb → Ø 3/4 × 16 po, d'où l'écartement intérieur des plaques (16 po) ; base 26,3 lb →
//            1/2 × 16 × 15 po, fenêtre 9 × 9 et quatre taquets ; support de moteur 12,5 lb ; bague d'encodeur
//            3,7 lb → Ø 5 × 3/8 ; volant 8,9 lb → disque plein Ø 7 ; plaque de garde 5,1 lb → cornière 3/16.
//   [mesure, p. 9, rapports sur le dessin] tête des plaques (rayon ≈ 1,3 × celui des joues), fût ≈ 0,65 × joues,
//            largeur du tambour ≈ 0,87 × entretoises, forme des plaques (tête ronde, gradin, prolongement bas vers
//            la vis), formes des gardes.
//   [estimé] épaisseurs (plaques 1/2, gardes 12 et 10 ga), hauteur de l'axe (7 po), place des trous, du tendeur,
//            des pattes. L'entraxe tambour / vis est CALCULÉ pour que la boucle de 39 po se ferme (≈ 10,9 po).
//            Plaques de côté : ≈ 34 lb à 1/2 po d'épaisseur pour 29,5 lb au manuel (contour estimé un peu grand).
import { inch } from '../dim.js';
import { sousOu } from '../outils.js';
import { p3, kit, chainPath, tangente, resample, circle, arc, slot, perfs, hull, offsetConvex } from '../../dr1500-u/parts/_treuil.js';
import { VIS } from './P013.js';

const IN = inch(1);
const rp = (n) => 0.5 / (2 * Math.sin(Math.PI / n)); // rayon primitif ANSI 40 (pouces) [norme]
const N_TAMBOUR = 14, N_VIS = 52, N_TENDEUR = 10, PAS = 78; // 39 po / 0,5 [manuel]
const HA = 7.0; // axe du tambour (pouces au-dessus du dessous de la base) [estimé]
const YS = 5.2; // axe de la vis : bas des porte-roulements à 0,7 po [estimé]
const PUSH = 0.35; // enfoncement du brin du bas par le pignon tendeur [estimé]
const G = 8.0, TP = 0.5; // demi-écartement intérieur des plaques [poids des entretoises], épaisseur [estimé]
const ZPO = G + TP; // faces extérieures des plaques
const ZC = -10.9; // plan de la chaîne (côté droit, −Z)
const R_PL = 7.7; // tête des plaques autour de l'axe [mesure]
const RF = 5.9, ZF = [6.7, 7.2]; // joues du tambour : rayon, faces intérieure et extérieure [poids, mesure]

/** Boucle de la chaîne (repère du tambour : x depuis l'axe du tambour vers la vis) pour une abscisse xs de la vis. */
function boucle(xs) {
  const A = [0, HA], B = [xs, YS];
  const rA = rp(N_TAMBOUR), rB = rp(N_VIS), rC = rp(N_TENDEUR);
  const t = tangente(A, rA, 1, B, rB, 1); // brin du bas, du tambour vers la vis
  const m = [(t.p[0] + t.q[0]) / 2, (t.p[1] + t.q[1]) / 2];
  const d = [t.q[0] - t.p[0], t.q[1] - t.p[1]], L = Math.hypot(d[0], d[1]);
  const n = [d[1] / L, -d[0] / L]; // vers l'extérieur de la boucle (dessous)
  const C = [m[0] + n[0] * (rC - PUSH), m[1] + n[1] * (rC - PUSH)];
  const wheels = [{ c: A, r: rA, s: 1 }, { c: C, r: rC, s: -1 }, { c: B, r: rB, s: 1 }];
  return { A, B, C, ...chainPath(wheels) };
}
function entraxe() {
  let lo = 6, hi = 20;
  for (let i = 0; i < 60; i++) { const mid = (lo + hi) / 2; if (boucle(mid).len > PAS * 0.5) hi = mid; else lo = mid; }
  return (lo + hi) / 2;
}
const XS = entraxe(); // ≈ 10,7 po
const X_AR = -R_PL; // arrière des plaques et de la base
const X_EXT = XS + 3.75; // avant des plaques (prolongement bas)
const Y_EXT = YS + 3.4; // dessus du prolongement bas
const XB = XS - 3.4; // avant de la base
const XO = (X_AR + XB) / 2; // milieu de la base : origine du repère
const XF = XS + 5.25; // face intérieure du carter avant
const Y_TOP = 11.4; // dessus du carter avant
const YC = YS + 4.39; // hauteur du câble sur les rouleaux du suiveur (P013)

/** Cotes du treuil exportées (mètres, repère propre). */
export const TREUIL = { axe: [-XO * IN, HA * IN, 0], vis: [(XS - XO) * IN, YS * IN, 0] };

export default function P012(api, opts = {}) {
  const S = api.S, T = api.THREE;
  const { box, cyl, ring, lathe, bolt, washer, nut, group, at, merged, gear, torus } = S;
  const K = kit(api);
  // Toutes les cotes ci-dessous sont dans le repère du tambour (pouces) ; q3 les ramène au repère propre.
  const q3 = (x, y, z) => p3(x - XO, y, z);
  const pose = (obj) => { const g = group(obj); g.position.x -= XO * IN; return g; };
  const P = (ref, obj, ex) => api.part(ref, pose(obj), ex && ex.map((v) => v * IN));
  const each = (ref, objs, ex) => objs.forEach((o, i) => P(ref, o, typeof ex === 'function' ? ex(i) : ex));
  const m = (pts) => pts.map(([x, y]) => [x * IN, y * IN]);
  const mh = (holes) => holes.map((h) => (Array.isArray(h[0]) ? m(h) : [h[0] * IN, h[1] * IN, h[2] * IN]));
  const tole = (outline, holes, t, mat, z, seg = 20) => K.sheet(m(outline), mh(holes), t * IN, mat, z * IN, seg);
  const deg = (a) => (a * Math.PI) / 180;
  const A = [0, HA], B = [XS, YS];
  const ch = boucle(XS);
  const C = ch.C;
  const ROSTA = [C[0] - 2.5, C[1] - 1.85]; // axe du Rosta SE15 sur la plaque droite [estimé]

  // Places communes (repère du tambour, pouces).
  const RODS = [50, 95, 140, 205].map((a) => [6.6 * Math.cos(deg(a)), HA + 6.6 * Math.sin(deg(a))]);
  const BRG = [45, 135, 225, 315].map((a) => [2.2 * Math.cos(deg(a)), HA + 2.2 * Math.sin(deg(a))]);
  const LUGS = [-5.6, XB - 1.3]; // taquets de la base (x du milieu)
  const LUG_BOLTS = LUGS.flatMap((x) => [[x - 0.5, 1.125], [x + 0.5, 1.125]]);
  // Trous taraudés des porte-roulements de la vis (P013 tourné d'un demi-tour : x local → −x).
  const TAPS = VIS.taps.map(([a, b]) => [XS - a, YS + b]);
  const DG_TABS = [36, 120].map((a) => [6.95 * Math.cos(deg(a)), HA + 6.95 * Math.sin(deg(a))]); // garde du tambour
  const FG_BOLTS = [[XS + 3.4, 2.4], [XS + 3.4, 7.2]]; // carter avant (pattes sur les plaques)
  const MM_BOLTS = [0, 60, 120, 180, 240, 300].map((a) => [3.85 * Math.cos(deg(a + 30)), HA + 3.85 * Math.sin(deg(a + 30))]);
  const LH_BOLTS = [[6.7, 9.5], [XS - 1.75, 7.4], [XS + 1.9, 7.4]];
  const RH_TABS = [[-3.4, 7.0], [2.0, 10.0], [4.0, 1.0], [XS + 3.4, 4.8]];
  const PINS = [[-3.4, HA + 3.4]]; // arbres 206-029

  // ---------------------------------------------------------------- 3 — base 206-014
  // Plaque 1/2 po entre les plaques de côté : fenêtre sous le tambour, quatre trous de fixation, quatre taquets
  // (2 × 1 1/4 × 1 1/4) contre les plaques, taraudés deux fois pour les vis 15207 (rep. 26, rondelles rep. 35).
  const baseL = XB - X_AR;
  const base = S.plate(baseL * IN, 2 * G * IN, 0.5 * IN, 'red', {
    holes: [[-baseL / 2 + 1.0, 6.4], [-baseL / 2 + 1.0, -6.4], [baseL / 2 - 0.8, 4.0], [baseL / 2 - 0.8, -4.0]].map(([x, z]) => [x * IN, z * IN, 0.34 * IN]),
    cutouts: [[(0 - (X_AR + XB) / 2) * IN, 0, 9 * IN, 9 * IN]],
  });
  const lugs = LUGS.flatMap((x) => [1, -1].map((s) => at(box(2.0 * IN, 1.25 * IN, 1.25 * IN, 'red', { r: 0.002 }), p3(x, 0.5 + 0.625, s * (G - 0.625)))));
  P('3', group(at(base, p3((X_AR + XB) / 2, 0.25, 0)), ...lugs), [0, -7, 0]);
  each('26', [1, -1].flatMap((s) => LUG_BOLTS.map(([x, y]) => at(bolt(0.5 * IN, 1.25 * IN, 'zinc', { axis: s > 0 ? 'z' : '-z' }), p3(x, y, s * (ZPO + 0.12))))), (i) => [0, -7, i < 4 ? 8 : -8]);
  each('35', [1, -1].flatMap((s) => LUG_BOLTS.map(([x, y]) => at(ring(0.45 * IN, 0.26 * IN, 0.12 * IN, 'zinc', { axis: 'z', seg: 16 }), p3(x, y, s * (ZPO + 0.06))))), (i) => [0, -7, i < 4 ? 6 : -6]);

  // ---------------------------------------------------------------- 4, 5 — plaques de côté 206-015 (droite, −Z) et 206-016 (gauche, +Z)
  // Tête ronde autour du tambour, gradin, prolongement bas jusqu'à l'avant (porte-roulements de la vis boulonnés
  // contre la face intérieure). Trous : centrage du palier MFC-2 et ses quatre vis, entretoises, taquets, vis des
  // porte-roulements, pattes des gardes ; droite : passage du bout de la vis, Rosta, carter ; gauche : support de moteur.
  const a0 = (Math.asin((Y_EXT - HA) / R_PL) * 180) / Math.PI;
  const plOutline = [[X_AR, 0], [X_EXT, 0], [X_EXT, Y_EXT], ...arc(A, R_PL, a0, 180, 40)];
  const commun = [[A[0], A[1], 1.65], ...BRG.map(([x, y]) => [x, y, 0.2]), ...RODS.map(([x, y]) => [x, y, 0.2]), ...LUG_BOLTS.map(([x, y]) => [x, y, 0.27]),
    ...TAPS.map(([x, y]) => [x, y, 0.2]), ...DG_TABS.map(([x, y]) => [x, y, 0.2]), ...FG_BOLTS.map(([x, y]) => [x, y, 0.2]),
    [-5.6, 4.0, 0.5], [X_EXT - 1.2, 0.9, 0.35]];
  const droite = tole(plOutline, [...commun, [B[0], B[1], 0.6], [ROSTA[0], ROSTA[1], 0.17], ...RH_TABS.map(([x, y]) => [x, y, 0.2])], TP, 'red', -(G + TP / 2), 28);
  const gauche = tole(plOutline, [...commun, ...MM_BOLTS.map(([x, y]) => [x, y, 0.2]), ...LH_BOLTS.map(([x, y]) => [x, y, 0.2])], TP, 'red', G + TP / 2, 28);
  P('4', droite, [0, 0, -12]);
  P('5', gauche, [0, 0, 14]);

  // ---------------------------------------------------------------- 6 — tambour 206-017
  // Fût Ø 7,7 × 3/8 entre deux joues Ø 11,8 × 1/2 (arêtes cassées, moyeux), arbre Ø 2 : portées des MFC-2, bout
  // droit Ø 1 po (pignon 40BS14 claveté), bout gauche alésé pour l'arbre du moteur.
  const tambour = group(
    lathe([[3.475, -ZF[0]], [3.85, -ZF[0]], [3.85, ZF[0]], [3.475, ZF[0]]].map(([r, z]) => [r * IN, z * IN]), 'red', { axis: 'z', seg: 64 }),
    ...[1, -1].map((s) => lathe([[1.0, s > 0 ? ZF[0] : -ZF[1]], [RF - 0.06, s > 0 ? ZF[0] : -ZF[1]], [RF, (s > 0 ? ZF[0] : -ZF[1]) + 0.06], [RF, (s > 0 ? ZF[1] : -ZF[0]) - 0.06], [RF - 0.06, s > 0 ? ZF[1] : -ZF[0]], [1.0, s > 0 ? ZF[1] : -ZF[0]]]
      .map(([r, z]) => [r * IN, z * IN]), 'red', { axis: 'z', seg: 72 })),
    ...[1, -1].map((s) => at(ring(1.9 * IN, 1.0 * IN, 0.5 * IN, 'red', { axis: 'z', seg: 32 }), p3(0, 0, s * (ZF[1] + 0.25)))),
    ...[1, -1].map((s) => at(ring(3.475 * IN, 1.0 * IN, 0.375 * IN, 'red', { axis: 'z', seg: 32 }), p3(0, 0, s * (ZF[0] - 0.19)))),
    lathe([[0, -11.2], [0.46, -11.2], [0.5, -11.16], [0.5, -10.1], [1.0, -10.05], [1.0, 10.8], [0.96, 10.85], [0.66, 10.85], [0.66, 9.6], [0, 9.6]]
      .map(([r, z]) => [r * IN, z * IN]), 'steel', { axis: 'z', seg: 32 }),
    at(cyl(0.25 * IN, 0.52 * IN, 'blackOxide', { axis: 'z', seg: 16 }), p3(4.4 * Math.cos(2.4), 4.4 * Math.sin(2.4), -ZF[0] - 0.25)), // ancrage du câble
  );
  P('6', at(tambour, p3(0, HA, 0)), [0, 9, 0]);
  // 40 — clavette 1/4 × 1/4 × 1 du pignon 40BS14.
  P('40', at(box(0.25 * IN, 0.25 * IN, 0.95 * IN, 'steel', { r: 0.0005 }), p3(0, HA + 0.5, -10.65)), [0, 3, -16]);

  // ---------------------------------------------------------------- 9 — entretoises 206-020 (Ø 3/4 × 16) ; 23 — vis 3/8 × 1 aux bouts ; 34 — rondelles Grower
  for (const [x, y] of RODS) P('9', at(lathe([[0, -G], [0.34, -G], [0.375, -G + 0.04], [0.375, G - 0.04], [0.34, G], [0, G]].map(([r, z]) => [r * IN, z * IN]), 'steel', { axis: 'z', seg: 20 }), p3(x, y, 0)), [x * 0.2, 12, 0]);
  const rodEnds = RODS.flatMap(([x, y], i) => [1, -1].map((s) => ({ i, s, x, y })));
  each('23', rodEnds.map(({ s, x, y }) => at(bolt(0.375 * IN, 1.0 * IN, 'zinc', { axis: s > 0 ? 'z' : '-z' }), p3(x, y, s * (ZPO + 0.09)))), (k) => [rodEnds[k].x * 0.2, 12, rodEnds[k].s * 18]);
  each('34', rodEnds.map(({ s, x, y }) => at(ring(0.34 * IN, 0.2 * IN, 0.09 * IN, 'zinc', { axis: 'z', seg: 16 }), p3(x, y, s * (ZPO + 0.045)))), (k) => [rodEnds[k].x * 0.2, 12, rodEnds[k].s * 16]);

  // ---------------------------------------------------------------- 36 — paliers à bride MFC-2 (fonte, 4 vis) sur les faces extérieures
  // Bride Ø 5 5/8 × 1/2, centrage dans l'alésage Ø 3 1/4, corps Ø 4,1, insert et collier de blocage, graisseur.
  const palier = () => group(
    lathe([[1.0, 0], [1.6, 0], [1.6, 0.25], [2.8, 0.25], [2.8, 0.7], [2.7, 0.75], [2.05, 0.85], [2.05, 1.35], [1.0, 1.35]]
      .map(([r, z]) => [r * IN, (ZPO - 0.25 + z) * IN]), 'charcoal', { axis: 'z', seg: 40 }),
    ...[0, 1, 2, 3].map((k) => at(cyl(0.42 * IN, 0.18 * IN, 'charcoal', { axis: 'z', seg: 16 }), p3(2.2 * Math.cos(deg(45 + 90 * k)), 2.2 * Math.sin(deg(45 + 90 * k)), ZPO + 0.55))),
    at(ring(1.4 * IN, 1.0 * IN, 0.4 * IN, 'steel', { axis: 'z', seg: 32 }), p3(0, 0, ZPO + 1.3)),
    at(cyl(0.12 * IN, 0.2 * IN, 'blackOxide', { axis: 'y', seg: 6 }), p3(0, 1.45, ZPO + 1.3)),
    at(cyl(0.09 * IN, 0.15 * IN, 'zinc', { axis: 'y', seg: 8 }), p3(0, 2.1, ZPO + 0.95)), // graisseur
  );
  P('36', at(palier(), p3(0, HA, 0)), [0, 0, 22]);
  P('36', at(palier(), p3(0, HA, 0), [0, Math.PI, 0]), [0, 0, -20]);
  // 24 — vis 3/8-16 × 1 1/4 des paliers ; 30 — rondelles plates 3/8 SAE.
  const brgB = [1, -1].flatMap((s) => BRG.map(([x, y]) => ({ s, x, y })));
  each('30', brgB.map(({ s, x, y }) => at(washer(0.406 * IN, 0.2 * IN, 0.065 * IN, 'zinc', { axis: 'z' }), p3(x, y, s * (ZPO + 0.5 + 0.0325)))), (k) => [0, 0, brgB[k].s * 26]);
  each('24', brgB.map(({ s, x, y }) => at(bolt(0.375 * IN, 1.25 * IN, 'zinc', { axis: s > 0 ? 'z' : '-z' }), p3(x, y, s * (ZPO + 0.565)))), (k) => [0, 0, brgB[k].s * 28]);

  // ---------------------------------------------------------------- côté gauche (+Z) : 16 — bague d'encodeur 206-028, 15 — support de moteur 206-027, 39 — moteur
  // Bague : disque Ø 5 × 3/8 à quatre encoches (cibles de la sonde), moyeu Ø 2 3/4 sur l'arbre Ø 2 ; 28 — deux vis de pression.
  const notches = [0, 90, 180, 270].map((a) => {
    const c = Math.cos(deg(a)), s = Math.sin(deg(a));
    return [[-0.3, 1.95], [0.3, 1.95], [0.3, 2.3], [-0.3, 2.3]].map(([u, w]) => [u * c - w * s, u * s + w * c]);
  });
  const ZE = 10.45;
  P('16', at(group(
    tole(circle([0, 0], 2.5, 64), [[0, 0, 1.0], ...notches], 0.375, 'darkSteel', ZE + 0.1875, 24),
    at(ring(1.375 * IN, 1.0 * IN, 0.4 * IN, 'darkSteel', { axis: 'z', seg: 28 }), p3(0, 0, ZE - 0.2)),
  ), p3(0, HA, 0)), [0, 4, 30]);
  each('28', [90, 0].map((a) => at(cyl(0.156 * IN, 0.75 * IN, 'blackOxide', { axis: a ? 'y' : 'x', seg: 6 }), p3(1.3 * Math.cos(deg(a)), HA + 1.3 * Math.sin(deg(a)), ZE - 0.2))), [0, 6, 30]);
  // Support en cloche : bride Ø 8 1/2 × 1/2 (six vis rep. 23 sur la plaque), fût Ø 7 / 6 1/4, fond 1/2 percé Ø 3,3
  // (centrage du moteur) et quatre trous taraudés 1/2-13.
  const zM = [ZPO, 11.4];
  const motorBolts = [45, 135, 225, 315].map((a) => [1.9 * Math.cos(deg(a)), 1.9 * Math.sin(deg(a))]);
  P('15', at(group(
    tole(circle([0, 0], 4.25, 64), [[0, 0, 2.95], ...MM_BOLTS.map(([x, y]) => [x, y - HA, 0.2])], 0.5, 'red', zM[0] + 0.25),
    lathe([[3.125, zM[0] + 0.5], [3.5, zM[0] + 0.5], [3.5, zM[1] - 0.5], [3.125, zM[1] - 0.5]].map(([r, z]) => [r * IN, z * IN]), 'red', { axis: 'z', seg: 56 }),
    tole(circle([0, 0], 3.5, 56), [[0, 0, 1.65], ...motorBolts.map(([x, y]) => [x, y, 0.25])], 0.5, 'red', zM[1] - 0.25),
  ), p3(0, HA, 0)), [0, 4, 40]);
  const mmB = MM_BOLTS.map(([x, y]) => ({ x, y }));
  each('34', mmB.map(({ x, y }) => at(ring(0.34 * IN, 0.2 * IN, 0.09 * IN, 'zinc', { axis: 'z', seg: 16 }), p3(x, y, ZPO + 0.5 + 0.045))), [0, 4, 44]);
  each('23', mmB.map(({ x, y }) => at(bolt(0.375 * IN, 1.0 * IN, 'zinc', { axis: 'z' }), p3(x, y, ZPO + 0.59))), [0, 4, 46]);
  // 39 — moteur hydraulique WL-1401-DR6 (orbital, arbre Ø 1 1/4 cannelé 14 dents engagé dans le bout du tambour) :
  // bride carrée 4 1/4 à centrage Ø 3 1/4, palier, section du rotor (corps carré à quatre vis traversantes), couvercle
  // arrière, bloc des deux orifices sur le dessus. 27 — vis CHC 1/2-13 × 1 1/4 de la bride.
  const zm = zM[1];
  const moteur = group(
    at(box(4.25 * IN, 4.25 * IN, 0.5 * IN, 'black', { r: 0.008 }), p3(0, 0, zm + 0.25)),
    at(cyl(1.62 * IN, 0.2 * IN, 'black', { axis: 'z', seg: 40 }), p3(0, 0, zm - 0.1)),
    at(cyl(2.15 * IN, 1.3 * IN, 'black', { axis: 'z', seg: 40 }), p3(0, 0, zm + 1.15)),
    at(box(4.1 * IN, 4.1 * IN, 1.5 * IN, 'black', { r: 0.012 }), p3(0, 0, zm + 2.55)),
    at(box(4.1 * IN, 4.1 * IN, 1.0 * IN, 'black', { r: 0.012 }), p3(0, 0, zm + 3.8)),
    ...[45, 135, 225, 315].map((a) => at(cyl(0.3 * IN, 0.06 * IN, 'zinc', { axis: 'z', seg: 12 }), p3(1.55 * Math.cos(deg(a)), 1.55 * Math.sin(deg(a)), zm + 4.33))),
    at(box(2.6 * IN, 0.9 * IN, 1.7 * IN, 'black', { r: 0.004 }), p3(0, 2.4, zm + 3.4)), // bloc des orifices
    ...[-0.7, 0.7].map((x) => group(
      at(cyl(0.42 * IN, 0.12 * IN, 'zinc', { axis: 'y', seg: 6 }), p3(x, 2.9, zm + 3.4)),
      at(cyl(0.3 * IN, 0.02 * IN, 'blackOxide', { axis: 'y', seg: 16 }), p3(x, 2.97, zm + 3.4)),
    )),
    // Arbre Ø 1 1/4 cannelé (dans le bout alésé de l'arbre du tambour).
    at(cyl(0.625 * IN, 1.85 * IN, 'steel', { axis: 'z', seg: 14 }), p3(0, 0, zm - 0.9)),
  );
  P('39', at(moteur, p3(0, HA, 0)), [0, 0, 52]);
  each('27', motorBolts.map(([x, y]) => at(group(
    at(cyl(0.375 * IN, 0.5 * IN, 'blackOxide', { axis: 'z', seg: 20 }), p3(0, 0, 0.25)),
    at(cyl(0.18 * IN, 0.02 * IN, 'gunmetal', { axis: 'z', seg: 6 }), p3(0, 0, 0.5)),
    at(cyl(0.25 * IN, 1.25 * IN, 'blackOxide', { axis: 'z', seg: 14 }), p3(0, 0, -0.625)),
  ), p3(x, HA + y, zm + 0.5))), [0, 0, 58]);

  // 17 — arbres 206-029 (Ø 3/4 × 1) : tétons sur les faces extérieures des deux plaques, au-dessus du palier (dessin).
  for (const s of [1, -1]) for (const [x, y] of PINS) P('17', at(cyl(0.375 * IN, 1.0 * IN, 'steel', { axis: 'z', seg: 20 }), p3(x, y, s * (ZPO + 0.5))), [0, 4, s * 10]);

  // ---------------------------------------------------------------- 8 — vis d'enroulement 206-019 (P013), contre les plaques, tournée d'un demi-tour
  // 25 — vis 3/8-16 × 1 3/4 (à travers les plaques dans le cadre des porte-roulements) ; 34 — rondelles Grower.
  const secours = () => group(
    at(cyl(0.75 * IN, 13.8 * IN, 'steel', { axis: 'z' }), [0, 0, 0]),
    ...[1, -1].map((s) => at(box(6 * IN, 7.5 * IN, 1.1 * IN, 'grey'), p3(0, -0.75, s * 7.45))),
    at(box(4 * IN, 3.6 * IN, 3.5 * IN, 'grey'), p3(0, 0.2, 0)),
  );
  P('8', at(group(sousOu(api, 'P013', secours)), q3(XS, YS, 0), [0, Math.PI, 0]), [9, 0, 0]);
  const tapB = [1, -1].flatMap((s) => TAPS.map(([x, y]) => ({ s, x, y })));
  each('34', tapB.map(({ s, x, y }) => at(ring(0.34 * IN, 0.2 * IN, 0.09 * IN, 'zinc', { axis: 'z', seg: 16 }), p3(x, y, s * (ZPO + 0.045)))), (k) => [9, 0, tapB[k].s * 6]);
  each('25', tapB.map(({ s, x, y }) => at(bolt(0.375 * IN, 1.75 * IN, 'zinc', { axis: s > 0 ? 'z' : '-z' }), p3(x, y, s * (ZPO + 0.09)))), (k) => [9, 0, tapB[k].s * 8]);

  // ---------------------------------------------------------------- transmission (côté droit, −Z)
  const pins = resample(ch.pts, PAS);
  const phase = (c, r, N) => {
    let best = null;
    for (const q of pins) { const d = Math.abs(Math.hypot(q[0] - c[0], q[1] - c[1]) - r); if (!best || d < best.d) best = { d, q }; }
    return Math.atan2(best.q[1] - c[1], best.q[0] - c[0]) - 0.85 * ((2 * Math.PI) / N);
  };
  const pignon = (c, N, t, mat, hole) => {
    const r = rp(N);
    const g = gear((r - 0.156) * IN, (r + (N > 20 ? 0.13 : 0.12)) * IN, N, t * IN, mat, { axis: 'z', hole: hole * IN });
    g.rotation.z = phase(c, r, N);
    return g;
  };
  // 21 — pignon 206-033 (52 dents) et sa bague, goupillé sur le bout Ø 1 po de la vis (goupille : P013 rep. 21).
  P('21', group(
    at(pignon(B, N_VIS, 0.284, 'black', 1.0), p3(B[0], B[1], ZC)),
    at(ring(1.0 * IN, 0.5 * IN, 2.05 * IN, 'black', { axis: 'z', seg: 32 }), p3(B[0], B[1], ZC + 1.17)),
    at(ring(0.72 * IN, 0.5 * IN, 0.08 * IN, 'green', { axis: 'z', seg: 28 }), p3(B[0], B[1], ZC - 0.18)),
  ), [0, 0, -16]);
  // 33 — jonc extérieur 045100-0100 (arbre de 1 po), contre le pignon.
  P('33', at(torus(0.53 * IN, 0.04 * IN, 'blackOxide', { axis: 'z' }), p3(B[0], B[1], -VIS.zRing)), [0, 0, -20]);
  // 1 — pignon 40BS14-1 (14 dents, alésage 1 po, moyeu côté palier, vis de pression) sur le bout du tambour.
  P('1', group(
    at(pignon(A, N_TAMBOUR, 0.284, 'darkSteel', 0.5), p3(0, HA, ZC)),
    at(ring(0.875 * IN, 0.5 * IN, 0.55 * IN, 'darkSteel', { axis: 'z', seg: 28 }), p3(0, HA, ZC + 0.42)),
    at(cyl(0.125 * IN, 0.15 * IN, 'blackOxide', { axis: 'y', seg: 6 }), p3(0, HA - 0.88, ZC + 0.42)),
  ), [0, 0, -18]);
  // 38 — tendeur Rosta SE15 (corps carré, bras de 80 mm vers le pignon tendeur) ; 32 — vis M8 × 40.
  const armAng = Math.atan2(C[1] - ROSTA[1], C[0] - ROSTA[0]), armL = Math.hypot(C[0] - ROSTA[0], C[1] - ROSTA[1]);
  const bras = group(at(box((armL + 0.9) * IN, 0.9 * IN, 0.2 * IN, 'darkSteel', { r: 0.004 }), p3(armL / 2, 0, 0)));
  bras.rotation.z = armAng;
  bras.position.set(ROSTA[0] * IN, ROSTA[1] * IN, (ZC + 0.55) * IN);
  P('38', group(
    at(box(1.6 * IN, 1.6 * IN, 1.25 * IN, 'safety', { r: 0.003 }), p3(ROSTA[0], ROSTA[1], -ZPO - 0.625), [0, 0, 0.3]),
    at(box(1.1 * IN, 1.1 * IN, 1.3 * IN, 'rubber', { r: 0.004 }), p3(ROSTA[0], ROSTA[1], -ZPO - 0.63), [0, 0, 0.3 + Math.PI / 4]),
    bras,
  ), [0, -4, -16]);
  P('32', at(bolt((8 / 25.4) * IN, (40 / 25.4) * IN, 'zinc', { axis: '-z' }), p3(ROSTA[0], ROSTA[1], ZC + 0.45)), [0, -4, -22]);
  // 37 — pignon tendeur N0.500-10S (10 dents) sur son axe et son roulement, au bout du bras ; 31 — écrou Nylstop.
  P('37', group(
    at(pignon(C, N_TENDEUR, 0.284, 'darkSteel', 0.0), p3(C[0], C[1], ZC)),
    at(ring(0.5 * IN, 0.25 * IN, 0.4 * IN, 'steel', { axis: 'z', seg: 20 }), p3(C[0], C[1], ZC + 0.34)),
    at(bolt(0.375 * IN, 1.1 * IN, 'zinc', { axis: '-z' }), p3(C[0], C[1], ZC - 0.14)),
  ), [0, -4, -20]);

  // 20 — chaîne 206-032, RS40 de 39 po (78 pas) : maillons intérieurs et extérieurs alternés, rouleaux, maille d'attache.
  {
    const p = 0.5, hp = 0.235, tPl = 0.06;
    const plOut = [...arc([0, 0], hp, 90, 270, 8), ...arc([p, 0], hp, -90, 90, 8)];
    const maillons = [], rouleaux = [], speciales = [];
    for (let i = 0; i < pins.length; i++) {
      const a = pins[i], b = pins[(i + 1) % pins.length];
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      const inner = i % 2 === 0;
      const zz = inner ? 0.156 + tPl / 2 + 0.005 : 0.156 + tPl * 1.5 + 0.015;
      for (const s of [1, -1]) {
        const g = group(tole(plOut, [], tPl, 'darkSteel', 0, 6));
        g.position.set(a[0] * IN, a[1] * IN, (ZC + s * zz) * IN);
        g.rotation.z = ang;
        maillons.push(g);
      }
      rouleaux.push(at(cyl(0.156 * IN, 0.31 * IN, 'darkSteel', { axis: 'z', seg: 10 }), p3(a[0], a[1], ZC)));
      if (!inner) rouleaux.push(at(cyl(0.08 * IN, 0.62 * IN, 'steel', { axis: 'z', seg: 8 }), p3(a[0], a[1], ZC)));
      if (i === 1) {
        const c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
        speciales.push(at(box(0.62 * IN, 0.2 * IN, 0.03 * IN, 'steel', { r: 0.0008 }), p3(c[0], c[1], ZC - 0.31), [0, 0, ang]));
      }
    }
    P('20', group(merged(maillons, 'darkSteel'), merged(rouleaux, 'darkSteel'), merged(speciales, 'steel')), [0, -3, -24]);
  }

  // ---------------------------------------------------------------- 7 — volant 206-018 ; 2 — rondelle 206-004 ; 22 — ressort ; 29 — boulon à épaulement
  // Volant plein Ø 7 (8,9 lb) : jante arrondie, voile embouti, moyeu Ø 1 3/4 sur le bout de la vis (passe par le trou
  // du carter droit) ; le ressort 9434K147 le pousse vers le pignon (volant débrayable).
  const zH = -11.2;
  P('7', at(group(
    lathe([[0.5, 0], [0.875, 0], [0.875, 0.75], [1.05, 0.9], [3.2, 0.95], [3.5, 1.05], [3.5, 1.35], [3.2, 1.45], [1.1, 1.4], [0.875, 1.25], [0.5, 1.25]]
      .map(([r, z]) => [r * IN, (-z) * IN]), 'lightGrey', { axis: 'z', seg: 56 }),
    ...[0, 1, 2].map((k) => at(ring((1.6 + 0.6 * k) * IN, (1.55 + 0.6 * k) * IN, 0.02 * IN, 'lightGrey', { axis: 'z', seg: 48 }), p3(0, 0, -1.45))),
  ), p3(B[0], B[1], zH)), [0, 0, -44]);
  P('2', at(ring(0.875 * IN, 0.265 * IN, 0.19 * IN, 'steel', { axis: 'z', seg: 32 }), p3(B[0], B[1], zH - 1.25 - 0.095)), [0, 0, -48]);
  P('22', at(merged([S.spring(0.42 * IN, 0.07 * IN, 0.75 * IN, 5, 'steel', { axis: 'z' })], 'steel'), p3(B[0], B[1], zH - 1.44 - 0.375)), [0, 0, -51]);
  P('29', at(group(
    at(cyl(0.375 * IN, 0.31 * IN, 'blackOxide', { axis: 'z', seg: 24 }), p3(0, 0, -0.155)),
    at(cyl(0.125 * IN, 0.02 * IN, 'gunmetal', { axis: 'z', seg: 6 }), p3(0, 0, -0.31)),
    at(cyl(0.25 * IN, 1.25 * IN, 'blackOxide', { axis: 'z', seg: 16 }), p3(0, 0, 0.625)),
    at(cyl(0.1875 * IN, 0.6 * IN, 'blackOxide', { axis: 'z', seg: 12 }), p3(0, 0, 1.55)),
  ), p3(B[0], B[1], -VIS.zEndR - 1.25)), [0, 0, -55]);

  // ---------------------------------------------------------------- 10 — garde droite 206-022 (carter de chaîne, 10 ga)
  // Boîte de la plaque droite (−8,5) au plan −11,6 : enveloppe des deux pignons, du tendeur et du palier, et fermeture
  // du côté droit au-dessus du prolongement de la plaque ; trou du moyeu du volant ; quatre pattes vissées (rep. 23).
  const t10 = 0.135, t12 = 0.105;
  const zg = [-(ZPO + t12), -11.6]; // posée sur les pattes du carter avant
  const g10 = hull([...circle(A, 3.3, 28), ...circle(B, 4.75, 40), ...circle(C, 1.15, 12), ...circle(ROSTA, 1.3, 12),
    ...RH_TABS.flatMap(([x, y]) => circle([x, y], 0.6, 8))]);
  P('10', group(
    tole(g10, [[B[0], B[1], 1.05]], t10, 'red', zg[1] + t10 / 2, 24),
    tole(g10, [offsetConvex(g10, t10)], zg[0] - zg[1] - t10, 'red', (zg[0] + zg[1] + t10) / 2, 24),
    ...RH_TABS.map(([x, y]) => at(box(1.1 * IN, 1.1 * IN, t10 * IN, 'red', { r: 0.003 }), p3(x, y, zg[0] - t10 / 2))),
  ), [0, 4, -34]);
  each('34', RH_TABS.map(([x, y]) => at(ring(0.34 * IN, 0.2 * IN, 0.09 * IN, 'zinc', { axis: 'z', seg: 16 }), p3(x, y, zg[0] - t10 - 0.045))), [0, 4, -36]);
  each('23', RH_TABS.map(([x, y]) => at(bolt(0.375 * IN, 1.0 * IN, 'zinc', { axis: '-z' }), p3(x, y, zg[0] - t10 - 0.09))), [0, 4, -38]);

  // ---------------------------------------------------------------- 12 — garde du tambour 206-024 (tôle 12 ga perforée pliée)
  // Pans en travers du tambour entre les plaques (rayon 7,15 de 35° à 150°), perforés en quinconce sauf le bord avant ;
  // pattes aux deux bouts vissées aux plaques (rep. 23 et 34).
  const zIn = G - 0.05;
  const DG = [35, 64, 93, 122, 150].map((a) => [7.15 * Math.cos(deg(a)), HA + 7.15 * Math.sin(deg(a))]);
  const pans = [];
  for (let i = 0; i < DG.length - 1; i++) {
    const a = DG[i], b = DG[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const holes = i > 0 ? perfs(0.5, L - 0.5, -zIn + 0.9, zIn - 0.9, 0.16, 0.55).map(m) : [];
    pans.push(K.panel(m([a])[0], m([b])[0], -zIn * IN, zIn * IN, t12 * IN, 'red', holes, -1));
  }
  // Bord arrière replié vers le bas.
  const bEnd = DG[DG.length - 1], bDir = [Math.cos(deg(240)), Math.sin(deg(240))];
  pans.push(K.panel(m([bEnd])[0], m([[bEnd[0] + bDir[0] * 1.2, bEnd[1] + bDir[1] * 1.2]])[0], -zIn * IN, zIn * IN, t12 * IN, 'red', [], -1));
  const dgTabs = [1, -1].flatMap((s) => DG_TABS.map(([x, y]) => at(box(1.1 * IN, 1.1 * IN, t12 * IN, 'red', { r: 0.003 }), p3(x, y, s * (zIn - t12 / 2)))));
  P('12', group(...pans, ...dgTabs), [0, 16, 0]);
  const dgB = [1, -1].flatMap((s) => DG_TABS.map(([x, y]) => ({ s, x, y })));
  each('34', dgB.map(({ s, x, y }) => at(ring(0.34 * IN, 0.2 * IN, 0.09 * IN, 'zinc', { axis: 'z', seg: 16 }), p3(x, y, s * (ZPO + 0.045)))), (k) => [0, 16, dgB[k].s * 6]);
  each('23', dgB.map(({ s, x, y }) => at(bolt(0.375 * IN, 1.0 * IN, 'zinc', { axis: s > 0 ? 'z' : '-z' }), p3(x, y, s * (ZPO + 0.09)))), (k) => [0, 16, dgB[k].s * 8]);

  // ---------------------------------------------------------------- 11 — carter avant 206-023 (12 ga) ; 13 — doublure 206-025 ; 14 — plaque de maintien 206-026
  // Face avant : grande ouverture oblongue à la hauteur du câble, zone perforée dessous ; dessus perforé jusqu'à la
  // garde du tambour ; pattes pliées sur les faces extérieures des plaques (vis rep. 23, écrous Nylstop rep. 31).
  // À l'intérieur de la face : doublure 1/4 en UHMW à fente étroite et plaque de maintien 1/8 (quatre vis, écrous).
  const zW = ZPO + t12;
  const ouverture = slot([0, YC], 14.5, 1.4, 0);
  const faceHoles = [ouverture, ...perfs(-zW + 0.9, zW - 0.9, 2.4, YC - 1.3, 0.16, 0.55), [-5, 1.6, 0.2], [5, 1.6, 0.2],
    ...[-6.8, -2.3, 2.3, 6.8].map((u) => [u, YC + (u < 0 ? 1.05 : -1.05), 0.2])];
  const faceG = group(tole([[-zW, 0.9], [zW, 0.9], [zW, Y_TOP], [-zW, Y_TOP]], faceHoles, t12, 'red', 0, 12));
  faceG.rotation.y = -Math.PI / 2; // u → +Z, épaisseur → +X
  faceG.position.set((XF + t12 / 2) * IN, 0, 0);
  const top11 = K.panel(m([[XF + t12, Y_TOP]])[0], m([[5.6, Y_TOP]])[0], -zW * IN, zW * IN, t12 * IN, 'red',
    perfs(0.8, XF - 5.6 - 0.6, -zIn + 0.9, zIn - 0.9, 0.16, 0.55).map(m), 1);
  const flanges = [1, -1].map((s) => tole([[XS + 2.9, 0.9], [XF, 0.9], [XF, Y_TOP], [XS + 2.9, Y_EXT - 0.2]], FG_BOLTS.map(([x, y]) => [x, y, 0.2]), t12, 'red', s * (ZPO + t12 / 2)));
  P('11', group(faceG, top11, ...flanges), [30, 6, 0]);
  const fgB = [1, -1].flatMap((s) => FG_BOLTS.map(([x, y]) => ({ s, x, y })));
  each('23', fgB.map(({ s, x, y }) => at(bolt(0.375 * IN, 1.0 * IN, 'zinc', { axis: s > 0 ? 'z' : '-z' }), p3(x, y, s * (ZPO + t12)))), (k) => [30, 6, fgB[k].s * 4]);
  each('31', fgB.map(({ s, x, y }) => at(nut(0.5625 * IN, 0.33 * IN, 'zinc', { axis: 'z' }), p3(x, y, s * (G - 0.165)))), (k) => [30, 6, -fgB[k].s * 2]);
  // Doublure et plaque de maintien : tôles dans le plan YZ (u = z, v = y), contre la face intérieure.
  const vertical = (obj, x) => { const g = group(obj); g.rotation.y = -Math.PI / 2; g.position.set(x * IN, 0, 0); return g; };
  const hpBolts = [-6.8, -2.3, 2.3, 6.8].map((u) => [u, YC + (u < 0 ? 1.05 : -1.05)]);
  P('13', vertical(tole(slot([0, YC], 15.6, 2.8, 0), [slot([0, YC], 14.2, 0.45, 0), ...hpBolts.map(([u, v]) => [u, v, 0.2])], 0.25, 'plastic', 0, 16), XF - 0.125), [24, 6, 0]);
  P('14', vertical(tole([[-7.8, YC - 1.35], [7.8, YC - 1.35], [7.8, YC + 1.35], [-7.8, YC + 1.35]], [slot([0, YC], 14.5, 1.4, 0), ...hpBolts.map(([u, v]) => [u, v, 0.2])], 0.125, 'red', 0, 16), XF - 0.25 - 0.0625), [18, 6, 0]);
  each('23', hpBolts.map(([u, v]) => at(bolt(0.375 * IN, 1.0 * IN, 'zinc', { axis: '-x' }), p3(XF - 0.375, v, u))), [14, 6, 0]);
  each('31', hpBolts.map(([u, v]) => at(nut(0.5625 * IN, 0.33 * IN, 'zinc', { axis: 'x' }), p3(XF + t12 + 0.165, v, u))), [36, 6, 0]);

  // ---------------------------------------------------------------- 18 — plaque de garde 206-030 : cornière 3/16 sous le carter avant
  // Aile verticale derrière le bas de la face avant (deux vis rep. 23 taraudées), aile du bas vers la vis.
  const t18 = 0.1875;
  P('18', group(
    at(box(t18 * IN, 2.2 * IN, 2 * (G - 0.05) * IN, 'red', { r: 0.001 }), p3(XF - t18 / 2, 1.1, 0)),
    at(box(3.5 * IN, t18 * IN, 2 * (G - 0.05) * IN, 'red', { r: 0.001 }), p3(XF - 1.75, t18 / 2, 0)),
  ), [16, -7, 0]);
  each('23', [-5, 5].map((z) => at(bolt(0.375 * IN, 1.0 * IN, 'zinc', { axis: 'x' }), p3(XF + t12, 1.6, z))), [34, -7, 0]);

  // ---------------------------------------------------------------- 19 — garde gauche 206-031 (10 ga) : ferme le côté gauche du carter avant
  const g19 = [[XS - 3.6, Y_EXT - 1.9], [XF + t12, Y_EXT - 1.9], [XF + t12, Y_TOP + 0.1], [5.6, Y_TOP + 0.1], [5.6, 10.4], [7.0, Y_EXT - 0.4]];
  P('19', tole(g19, LH_BOLTS.map(([x, y]) => [x, y, 0.2]), t10, 'red', ZPO + t12 + t10 / 2), [0, 3, 22]);
  each('23', LH_BOLTS.map(([x, y]) => at(bolt(0.375 * IN, 1.0 * IN, 'zinc', { axis: 'z' }), p3(x, y, ZPO + t12 + t10))), [0, 3, 26]);

  return { view: { dir: [1, 0.75, -1.15] } };
}
