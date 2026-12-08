// P073 — Boîtier électrique arrière 628-3098 « Rear Assembly » (manuel 2011076, pages 48 à 51 ; feuilles P073 à
// P076 : le même dessin sur les deux paires de pages, liste en deux parties).
// Composant. Repère propre : origine au centre de la face de fixation du coffret (dos du coffret) ; x sortant de la
// face de fixation vers la porte ; y vers le haut ; z le long de la largeur (droite du dessin = -z).
// Le dessin montre le coffret porte ouverte, rabattue vers le bas sur ses charnières du bas (ordinateur Smart Drive
// vissé à l'intérieur de la porte) : c'est la pose par défaut ; option { ferme: true } pour la porte fermée (pose
// sur la machine).
// Contenu à sa place d'après la vue de face : platine 1013531 sur goujons, deux relais de puissance R2 R3 en haut à
// droite, rail DIN de 0,5 m (liste) au milieu, de gauche à droite : butée, 12 bornes 1010886 et plaque double,
// 7 bornes 1010045 et plaque, 19 bornes 1009210 et plaque (résistance 120 Ω posée dessus), borne à diode, disjoncteurs
// CB5 3 A et CB11 15 A, borne 1009027 + borne 1008724 et plaque, disjoncteur CB3 32 A, deux bornes 1008724 pontées et
// plaque, disjoncteurs CB1 32 A et CB2 50 A, deux bornes 1009896 pontées et plaque, butée ; ponts enfichables rouges.
// Vue de dessous : neuf presse-étoupes de gaine annelée (1 à 9 de la légende), 3 coudés 90° taille 12 (rangée près de
// la porte : 4, 5, 6), 4 droits taille 17 (2, 7, 8, 9), 2 à 45° taille 23 en 3/4 NPT (1, 3), contre-écrous dedans,
// joints dehors.
// Cotes : rail 0,5 m (liste) = 494 px du dessin → 25,1 px/po ; coffret 24 × 18 po (602 × 475 px, format du
// commerce) × 7,25 po de profondeur (vue de dessous), porte embouti de 0,7 po ; platine 22,2 × 17,1 po ; places de
// tous les appareils relevées à cette échelle. Dimensions du commerce : rail DIN 35 × 7,5, bornes à vis (pas de 6,2,
// 8,2 et 5,2 mm), disjoncteurs modulaires 12,5 et 18 mm, relais de puissance à boîtier rond Ø 1,75 po, filetages 1/2 et
// 3/4 NPT, gaine PMA tailles 12, 17, 23 (Ø ext. 15,8, 21,2, 28,5 mm). Profondeur de l'ordinateur (2,4 po), hauteur des
// bornes et teinte grise du coffret estimées (aucune photo du coffret).
// Hors tout, porte fermée : 0,203 (x) × 0,457 (+ 0,07 de presse-étoupes sous le fond) × 0,61 m ; porte ouverte :
// 0,25 × 0,99 × 0,61 m.
// Pose retenue par le faisceau P077 (estimée, voir POSE) : debout sur le caisson avant droit (batteries), dos contre le
// flanc droit du capot de transmission, porte vers la droite de la machine.
import { inch } from '../dim.js';

const I = inch;
const PXI = 25.1; // px du dessin par pouce
const U = (px) => I((px - 496) / PXI); // abscisse du dessin (droite +)
const V = (py) => I((655.5 - py) / PXI); // ordonnée du dessin (haut +)
const W_ = 24, H_ = 18, D_ = 7.25, TP = 0.7; // coffret (po)
const T = I(0.075); // tôle 14 ga

/**
 * Pose du coffret dans le repère du porteur (estimée) : centre de la face de fixation contre le flanc droit du capot
 * de transmission (z = 0,455), au-dessus du caisson des batteries ; porte vers +z.
 */
export const POSE = { pos: [-0.605, 1.36 + I(9), 0.455], rot: [0, -Math.PI / 2, 0] };

/**
 * Sorties des presse-étoupes (bout de l'embout, direction de la gaine), dans le repère du coffret :
 * numéro de la légende → { p: [x, y, z], d: [dx, dy, dz], taille }.
 */
export const SORTIES = (() => {
  const out = {};
  const rows = [[6, 270, 4.5, 90, 12], [5, 662, 4.5, 90, 12], [4, 722, 4.5, 90, 12],
    [9, 240, 2.4, 0, 17], [8, 300, 2.4, 0, 17], [7, 360, 2.4, 0, 17], [2, 692, 2.4, 0, 17],
    [3, 632, 2.4, 45, 23], [1, 752, 2.4, 45, 23]];
  for (const [n, px, w, a, taille] of rows) {
    const u = U(px), y0 = -I(H_ / 2);
    let p, d;
    if (a === 0) { p = [I(w), y0 - I(1.6), -u]; d = [0, -1, 0]; }
    else if (a === 90) { p = [I(w) - I(1.5), y0 - I(1.15), -u]; d = [-1, 0, 0]; }
    else { p = [I(w) - I(0.75), y0 - I(1.46), -u]; d = [-Math.SQRT1_2, -Math.SQRT1_2, 0]; }
    out[n] = { p, d, taille };
  }
  return out;
})();

/** Diamètre extérieur des gaines PMA (m) par taille. */
export const GAINE_OD = { 10: 0.013, 12: 0.0158, 17: 0.0212, 23: 0.0285 };

export default function P073(api, opts = {}) {
  const { S } = api;
  const { at, group, box, cyl, extrude, lathe, merged, ring } = S;
  const ferme = !!opts.ferme;
  const Wm = I(W_), Hm = I(H_), Dm = I(D_);
  // Pièces construites dans le repère du dessin (x = droite du dessin, y = haut, z = vers la porte), tournées en fin.
  const R = (o) => at(group(o), [0, 0, 0], [0, Math.PI / 2, 0]);
  const E = (du, dv, dw) => [dw, dv, -du];
  const part = (ref, o, ex, op) => api.part(ref, R(o), ex, op);
  // Porte : charnière horizontale au bas de la face avant ; ouverte (dessin) = rabattue de 180° vers le bas.
  const PIV = [0, -Hm / 2, Dm + I(0.35)];
  const theta = ferme ? 0 : Math.PI;
  const P = (o) => {
    const inner = group(o);
    inner.position.set(0, -PIV[1], -PIV[2]);
    return at(group(inner), PIV, [theta, 0, 0]);
  };
  const ED = (du, dv, dw) => (ferme ? E(du, dv, dw) : E(du, -dv, dw)); // éclaté d'une pièce de la porte

  // ------------------------------------------------------------ 1 — coffret 628-3099 : caisse, porte, charnières
  {
    const g = group();
    const mat = 'lightGrey';
    g.add(box(Wm, Hm, T, mat, { pos: [0, 0, T / 2] }));
    for (const s of [-1, 1]) g.add(box(T, Hm, Dm, mat, { pos: [s * (Wm / 2 - T / 2), 0, Dm / 2] }));
    g.add(box(Wm - 2 * T, T, Dm, mat, { pos: [0, Hm / 2 - T / 2, Dm / 2] }));
    // Fond percé des neuf passages de presse-étoupes.
    const trous = [];
    for (const n of Object.keys(SORTIES)) {
      const s = SORTIES[n];
      const u = -s.p[2];
      const w = [6, 5, 4].includes(Number(n)) ? I(4.5) : I(2.4);
      trous.push([u, w - Dm / 2, s.taille === 23 ? I(0.53) : I(0.43)]);
    }
    g.add(at(S.plate(Wm - 2 * T, Dm, T, mat, { holes: trous }), [0, -Hm / 2 + T / 2, Dm / 2]));
    // Rebord roulé de l'ouverture et joint de porte.
    const L = I(0.75);
    for (const s of [-1, 1]) {
      g.add(box(L, Hm, T, mat, { pos: [s * (Wm / 2 - L / 2), 0, Dm - T / 2] }));
      g.add(box(Wm - 2 * L, L, T, mat, { pos: [0, s * (Hm / 2 - L / 2), Dm - T / 2] }));
    }
    // Goujons de platine soudés au dos (4), écrous.
    for (const [px, py] of [[233, 458], [757, 458], [233, 855], [757, 855]]) {
      g.add(at(cyl(I(0.25), I(0.5), 'zinc', { axis: 'z', seg: 12 }), [U(px), V(py), T + I(0.25)]));
      g.add(S.nut(I(0.5), I(0.22), 'zinc', { axis: 'z', pos: [U(px), V(py), I(0.71)] }));
    }
    // Charnières (deux, en bas) : nœuds et lames sur la caisse.
    for (const px of [285, 705]) {
      const u = U(px);
      g.add(at(cyl(I(0.18), I(2.0), 'steel', { axis: 'x', seg: 14 }), [u, PIV[1], PIV[2]]));
      g.add(box(I(2.0), I(0.9), I(0.06), 'steel', { pos: [u, PIV[1] + I(0.45), Dm + I(0.03)] }));
    }
    // Porte emboutie : peau, retours, joint, came de fermeture et serrure quart de tour.
    const p = group();
    p.add(box(Wm, Hm, T, mat, { r: 0.002, pos: [0, 0, Dm + I(TP) - T / 2] }));
    for (const s of [-1, 1]) {
      p.add(box(T, Hm, I(TP) - I(0.05), mat, { pos: [s * (Wm / 2 - T / 2), 0, Dm + I(0.05) + (I(TP) - I(0.05)) / 2] }));
      p.add(box(Wm - 2 * T, T, I(TP) - I(0.05), mat, { pos: [0, s * (Hm / 2 - T / 2), Dm + I(0.05) + (I(TP) - I(0.05)) / 2] }));
    }
    const jw = I(0.4), jz = Dm + I(TP) - T - I(0.1);
    for (const s of [-1, 1]) {
      p.add(box(jw, Hm - I(1.2), I(0.2), 'rubber', { pos: [s * (Wm / 2 - I(0.85)), 0, jz] }));
      p.add(box(Wm - I(1.2), jw, I(0.2), 'rubber', { pos: [0, s * (Hm / 2 - I(0.85)), jz] }));
    }
    for (const px of [285, 705]) p.add(box(I(2.0), I(0.9), I(0.06), 'steel', { pos: [U(px), -Hm / 2 + I(0.45), Dm + I(TP) + I(0.03)] }));
    const yl = -Hm / 2 + I((1310 - 893) / PXI);
    p.add(at(cyl(I(0.45), I(0.35), 'black', { axis: 'z', seg: 20 }), [0, yl, Dm + I(TP) + I(0.17)]));
    p.add(box(I(0.6), I(0.12), I(0.08), 'steel', { pos: [0, yl, Dm + I(TP) + I(0.38)] }));
    p.add(box(I(0.5), I(1.6), I(0.12), 'steel', { pos: [0, yl + I(0.5), Dm + I(TP) - T - I(0.5)] }));
    p.add(S.nut(I(0.7), I(0.3), 'steel', { axis: 'z', pos: [0, yl, Dm + I(TP) - T - I(0.2)] }));
    g.add(P(p));
    part('1', g, E(0, 0, -0.05), { labelAt: [0.1, Hm / 2, Wm / 2 - 0.02] });
  }

  // ------------------------------------------------------------ 2 — platine 1013531 sur les goujons
  const ZP = I(0.6); // face avant de la platine
  {
    const holes = [[233, 458], [757, 458], [233, 855], [757, 855]].map(([px, py]) => [U(px), -V(py), I(0.17)]);
    const pl = S.plate(I(22.2), I(17.1), I(0.1), 'white', { holes, r: I(0.3) });
    part('2', at(pl, [0, V(655), ZP - I(0.05)], [Math.PI / 2, 0, 0]), E(0, 0, 0.1));
  }

  // ------------------------------------------------------------ 38 — étiquette des composants 500-1476 (platine)
  part('38', at(S.nameplate(I(6.5), I(3.4), { material: 'white', ink: 'black' }), [U(330), V(545), ZP]), E(0, 0, 0.2));

  // ------------------------------------------------------------ 5 — relais de puissance R2, R3 (1003895)
  for (const px of [585, 697]) {
    const u = U(px), yb = V(545), zc = ZP + I(1.0);
    const g = group();
    // Patte de fixation à deux oreilles fendues sur la platine.
    g.add(at(extrude([[-I(1.6), 0], [I(1.6), 0], [I(1.6), I(0.6)], [I(0.95), I(0.6)], [I(0.95), I(1.0)], [-I(0.95), I(1.0)], [-I(0.95), I(0.6)], [-I(1.6), I(0.6)]], I(0.06), 'zinc',
      { holes: [[[-I(1.4), I(0.2)], [-I(1.1), I(0.2)], [-I(1.1), I(0.4)], [-I(1.4), I(0.4)]], [[I(1.1), I(0.2)], [I(1.4), I(0.2)], [I(1.4), I(0.4)], [I(1.1), I(0.4)]]] }), [u, yb, ZP + I(0.03)]));
    // Corps rond, couvercle isolant, deux bornes de puissance latérales à écrous, deux cosses de bobine en façade.
    g.add(at(cyl(I(0.875), I(2.1), 'zinc', { seg: 28 }), [u, yb + I(1.6), zc]));
    g.add(at(S.lathe([[0, 0], [I(0.92), 0], [I(0.92), I(0.35)], [I(0.7), I(0.5)], [0, I(0.5)]], 'black', { seg: 28 }), [u, yb + I(2.65), zc]));
    for (const s of [-1, 1]) {
      g.add(at(cyl(I(0.16), I(0.7), 'brass', { axis: 'x', seg: 10 }), [u + s * I(0.85), yb + I(2.85), zc]));
      g.add(S.nut(I(0.5), I(0.25), 'brass', { axis: 'x', pos: [u + s * I(0.75), yb + I(2.85), zc] }));
      g.add(box(I(0.12), I(0.25), I(0.03), 'brass', { pos: [u + s * I(0.25), yb + I(2.95), zc + I(0.55)] }));
    }
    g.add(box(I(0.5), I(0.25), I(0.01), 'white', { pos: [u, yb - I(0.2), ZP + I(0.005)] }));
    part('5', g, E(0, 0.05, 0.22));
  }

  // ------------------------------------------------------------ rail DIN et bornier
  const yR = V(715), zR = ZP; // axe du rail, dos du rail
  part('6', at(extrude([[-0.0175, 0.0075], [-0.0125, 0.0075], [-0.0125, 0], [0.0125, 0], [0.0125, 0.0075], [0.0175, 0.0075], [0.0175, 0.0065], [0.0135, 0.0065],
    [0.0135, 0.001], [-0.0135, 0.001], [-0.0135, 0.0065], [-0.0175, 0.0065]], 0.5, 'zinc'), [U(500), yR, zR], [Math.PI / 2, Math.PI / 2, 0]), E(0, 0, 0.05));
  const z0 = zR + 0.0075; // pied des bornes
  // Profils (travers du rail, hauteur) des bornes, en mètres.
  const PROF = {
    d: { pts: [[-0.045, 0], [0.045, 0], [0.045, 0.026], [0.033, 0.03], [0.033, 0.044], [0.018, 0.047], [0.012, 0.06], [-0.012, 0.06], [-0.018, 0.047], [-0.033, 0.044], [-0.033, 0.03], [-0.045, 0.026]],
      vis: [[-0.039, 0.026], [0.039, 0.026], [-0.026, 0.044], [0.026, 0.044]], h: 0.06 },
    s: { pts: [[-0.03, 0], [0.03, 0], [0.03, 0.026], [0.02, 0.03], [0.013, 0.047], [-0.013, 0.047], [-0.02, 0.03], [-0.03, 0.026]], vis: [[-0.024, 0.026], [0.024, 0.026]], h: 0.047 },
    cb: { pts: [[-0.04, 0], [0.04, 0], [0.04, 0.045], [0.024, 0.05], [0.024, 0.072], [-0.024, 0.072], [-0.024, 0.05], [-0.04, 0.045]], vis: [[-0.032, 0.045], [0.032, 0.045]], h: 0.072 },
  };
  // Profil couché : travers → y, hauteur → z, épaisseur → x.
  const prof = (pts, e, mat, x) => at(extrude(pts, e, mat), [x, yR, z0], [Math.PI / 2, Math.PI / 2, 0]);
  const vis = (type, x) => merged(PROF[type].vis.map(([a, h]) => at(cyl(0.0019, 0.002, 'steel', { axis: 'z', seg: 8 }), [x, yR + a, z0 + h - 0.0035 + 0.001])), 'steel');
  const borne = (x, w, type, mat = 'lightGrey') => group(prof(PROF[type].pts, w * 0.96, mat, x + w / 2), vis(type, x + w / 2));
  const plaque = (x, type, mat = 'grey') => prof(PROF[type].pts, 0.0018, mat, x + 0.0009);
  const butee = (x) => group(prof([[-0.022, 0], [0.022, 0], [0.022, 0.006], [0.008, 0.035], [-0.008, 0.035], [-0.022, 0.006]], 0.009, 'grey', x),
    at(cyl(0.0022, 0.004, 'steel', { axis: 'z', seg: 10 }), [x, yR, z0 + 0.037]));
  const pont = (x0, n, w, type, niveau = 0, mat = 'red') => {
    const P = PROF[type];
    const zt = z0 + P.h - niveau * 0.014 - 0.004, yy = yR + (niveau ? 0.02 : 0);
    const g = group(box(n * w - 0.001, 0.003, 0.004, mat, { pos: [x0 + (n * w) / 2, yy, zt + 0.006] }));
    for (let k = 0; k < n; k++) g.add(box(0.0026, 0.0024, 0.008, mat, { pos: [x0 + (k + 0.5) * w, yy, zt + 0.001] }));
    return g;
  };
  const disj = (x, w, A) => {
    const g = group(prof(PROF.cb.pts, w * 0.96, 'lightGrey', x + w / 2), vis('cb', x + w / 2));
    g.add(box(Math.min(w * 0.5, 0.007), 0.006, 0.012, 'black', { pos: [x + w / 2, yR + 0.004, z0 + 0.078] }));
    g.add(box(w * 0.6, 0.0005, 0.006, 'white', { pos: [x + w / 2, yR + 0.0242, z0 + 0.06] }));
    g.add(box(w * 0.5, 0.0005, 0.004, A >= 32 ? 'red' : 'blue', { pos: [x + w / 2, yR - 0.0242, z0 + 0.06] }));
    return g;
  };
  const EX = E(0, 0, 0.2), EXP = E(0, 0, 0.3);
  // 7 — butées d'extrémité (×2).
  part('7', butee(U(268)), E(-0.05, 0, 0.2));
  part('7', butee(U(732)), E(0.05, 0, 0.2));
  // 27 — 12 bornes 1010886 ; 28 — plaque double ; 29 — pont.
  let x = U(283);
  const x27 = x;
  for (let i = 0; i < 12; i++) { part('27', borne(x, 0.0062, 'd'), EX); x += 0.0062; }
  part('28', plaque(x, 'd'), EX); x += 0.002;
  part('29', pont(x27, 10, 0.0062, 'd'), EXP);
  // 8 — 7 bornes 1010045 ; 9 — plaque ; 10 — ponts 2 pôles (×2) ; 11 — ponts 4 pôles (×3).
  x = Math.max(x + 0.001, U(358));
  const x8 = x;
  for (let i = 0; i < 7; i++) { part('8', borne(x, 0.0082, 'd'), EX); x += 0.0082; }
  part('9', plaque(x, 'd'), EX); x += 0.002;
  part('10', pont(x8, 2, 0.0082, 'd', 0), EXP);
  part('10', pont(x8 + 2 * 0.0082, 2, 0.0082, 'd', 0), EXP);
  part('11', pont(x8 + 4 * 0.0082, 3, 0.0082, 'd', 0), EXP);
  part('11', pont(x8, 4, 0.0082, 'd', 1), EXP);
  part('11', pont(x8 + 4 * 0.0082, 3, 0.0082, 'd', 1), EXP);
  // 13 — 19 bornes 1009210 ; 14 — plaque ; 15 — ponts (×4) ; 16 — pont ; 44 — résistance 120 Ω sur les deux dernières.
  x = Math.max(x + 0.001, U(415));
  const x13 = x;
  for (let i = 0; i < 19; i++) { part('13', borne(x, 0.0062, 'd'), EX); x += 0.0062; }
  part('14', plaque(x, 'd'), EX); x += 0.002;
  for (let k = 0; k < 4; k++) part('15', pont(x13 + (2 + 3 * k) * 0.0062, 2, 0.0062, 'd', k % 2), EXP);
  part('16', pont(x13 + 14 * 0.0062, 3, 0.0062, 'd', 0), EXP);
  {
    const xa = x13 + 18 * 0.0062, ya = yR - 0.012, za = z0 + 0.052;
    part('44', group(at(cyl(0.0022, 0.007, 'cream', { axis: 'x', seg: 12 }), [xa - 0.003, ya, za + 0.006]),
      ring(0.0023, 0.0015, 0.001, 'copper', { axis: 'x', seg: 12, pos: [xa - 0.005, ya, za + 0.006] }),
      S.tube([[xa - 0.0093, ya, za - 0.002], [xa - 0.009, ya, za + 0.006], [xa + 0.003, ya, za + 0.006], [xa + 0.0031, ya, za - 0.002]], 0.0004, 'steel', { sharp: true, radial: 6 })), E(0, 0, 0.34));
  }
  // 18 — borne à diode.
  x = Math.max(x + 0.001, U(528));
  {
    const b = borne(x, 0.0062, 's', 'grey');
    b.add(box(0.0063, 0.007, 0.007, 'black', { pos: [x + 0.0031, yR - 0.006, z0 + 0.035] }));
    part('18', b, EX); x += 0.0062;
  }
  // 42 — disjoncteur CB5 3 A ; 43 — disjoncteur CB11 15 A.
  part('42', disj(x, 0.0125, 3), EX); x += 0.0125;
  part('43', disj(x, 0.0125, 15), EX); x += 0.0125;
  // 19 — borne 1009027 ; 22 — borne 1008724 ; 21 — plaque.
  part('19', borne(x, 0.0062, 's'), EX); x += 0.0062;
  part('22', borne(x, 0.0052, 's'), EX); x += 0.0052;
  part('21', plaque(x, 's'), EX); x += 0.002;
  // 41 — disjoncteur CB3 32 A.
  x = Math.max(x + 0.001, U(590));
  part('41', disj(x, 0.018, 32), EX); x += 0.018;
  // 22 (×2) — bornes 1008724 ; 23 — pont ; 21 — plaque.
  const x22 = x + 0.001; x = x22;
  for (let i = 0; i < 2; i++) { part('22', borne(x, 0.0052, 's'), EX); x += 0.0052; }
  part('21', plaque(x, 's'), EX); x += 0.002;
  part('23', pont(x22, 2, 0.0052, 's', 0, 'black'), EXP);
  // 41 — CB1 32 A ; 40 — CB2 50 A.
  x = Math.max(x + 0.001, U(638));
  part('41', disj(x, 0.018, 32), EX); x += 0.018;
  part('40', disj(x, 0.018, 50), EX); x += 0.018;
  // 24 (×2) — bornes 1009896 ; 25 — plaque ; 26 — pont.
  x = Math.max(x + 0.001, U(683));
  const x24 = x;
  for (let i = 0; i < 2; i++) { part('24', borne(x, 0.0082, 's'), EX); x += 0.0082; }
  part('25', plaque(x, 's'), EX); x += 0.002;
  part('26', pont(x24, 2, 0.0082, 's', 0, 'black'), EXP);

  // ------------------------------------------------------------ 37 — embases de colliers adhésives (×15)
  {
    const pts = [];
    for (let k = 0; k < 8; k++) pts.push([U(285 + k * 63), V(625)]);
    for (let k = 0; k < 5; k++) pts.push([U(290 + k * 100), V(805)]);
    pts.push([U(520), V(520)], [U(760), V(560)]);
    for (const [u, v] of pts) part('37', box(0.019, 0.019, 0.005, 'white', { r: 0.002, pos: [u, v, ZP + 0.0025] }), E(0, 0, 0.15));
  }

  // ------------------------------------------------------------ presse-étoupes sous le fond
  // 30 — coudés 90° 12 × 1/2 NPT (×3) ; 31 — droits 17 × 1/2 NPT (×4) ; 32 — 45° 23 × 3/4 NPT (×2) ;
  // 33 / 35 — contre-écrous 1/2 / 3/4 (dedans) ; 34 / 36 — joints 1/2 / 3/4 (dehors, sous le corps).
  for (const n of Object.keys(SORTIES)) {
    const s = SORTIES[n];
    const num = Number(n), u = -s.p[2];
    const w = [6, 5, 4].includes(num) ? I(4.5) : I(2.4);
    const gros = s.taille === 23;
    const rf = gros ? I(0.52) : I(0.41); // filetage NPT
    const af = gros ? I(1.38) : I(1.06), rc = GAINE_OD[s.taille] / 2;
    const yb = -Hm / 2;
    const g = group();
    // Queue filetée au travers du fond, six-pans, joint.
    g.add(lathe([[0, -I(0.1)], [rf * 0.85, -I(0.1)], ...S.thread(rf * 0.9, -I(0.1), I(0.4), { pitch: I(0.07) }), [rf * 0.8, I(0.4)], [0, I(0.4)]], 'black', { seg: 18 }).translateY(yb - I(0.1)));
    g.add(S.nut(af, I(0.32), 'black', { pos: [0, yb - I(0.24), 0] }));
    const ye = yb - I(0.4);
    if (s.d[1] === -1) {
      // Droit : écrou de serrage bombé, embout cannelé de la gaine.
      g.add(lathe([[0, 0], [rc * 1.5, 0], [rc * 1.55, -I(0.3)], [rc * 1.45, -I(0.75)], [rc * 1.15, -I(0.95)], [rc * 1.05, -I(1.2)], [0, -I(1.2)]], 'black', { seg: 20 }).translateY(ye));
    } else {
      // Coudé : corps cintré vers le dos du coffret (90° ou 45°), écrou de serrage au bout.
      const a = s.d[1] === 0 ? Math.PI / 2 : Math.PI / 4, Rb = I(0.75);
      const pts = [];
      for (let k = 0; k <= 8; k++) { const q = (k / 8) * a; pts.push([0, ye - Rb * Math.sin(q), -(Rb - Rb * Math.cos(q))]); }
      g.add(S.tube([[0, ye + I(0.02), 0], ...pts], rc * 1.35, 'black', { radial: 16 }));
      const end = pts[pts.length - 1];
      const nut = lathe([[0, 0], [rc * 1.55, 0], [rc * 1.5, I(0.45)], [rc * 1.15, I(0.6)], [rc * 1.05, I(0.75)], [0, I(0.75)]], 'black', { seg: 20 });
      g.add(at(group(nut), end, [-(Math.PI - a), 0, 0]));
    }
    const ref = num === 1 || num === 3 ? '32' : [4, 5, 6].includes(num) ? '30' : '31';
    part(ref, at(g, [u, 0, w]), E(0, -0.08, 0));
    part(gros ? '36' : '34', at(ring(af * 0.62, rf * 0.95, I(0.08), 'rubber', { seg: 20 }), [u, yb - I(0.04), w]), E(0, -0.04, 0));
    part(gros ? '35' : '33', at(S.nut(af * 1.05, I(0.12), 'black'), [u, yb + T + I(0.06), w]), E(0, 0.05, 0));
  }

  // ------------------------------------------------------------ porte : ordinateur Smart Drive et ses connecteurs
  // Coordonnées « porte fermée » : v = -H/2 + distance à la charnière relevée sur la porte ouverte du dessin.
  const VP = (py) => -Hm / 2 + I((py - 893) / PXI);
  const zi = Dm + I(TP) - T; // face intérieure de la peau de porte
  // 3 — ordinateur 1012949 « Smart Drive Off Road » : semelle à oreilles, corps à ailettes, plage d'étiquette.
  {
    const g = group();
    const u0 = U(572), v0 = VP(1158), w = I(11.4), h = I(9.4), e = I(2.2);
    g.add(at(extrude([[-I(6.3), -I(4.5)], [-I(6.3), I(4.5)], [-I(5.7), I(5.2)], [I(5.7), I(5.2)], [I(6.3), I(4.5)], [I(6.3), -I(4.5)], [I(5.7), -I(5.2)], [-I(5.7), -I(5.2)]], I(0.25), 'castAlu',
      { holes: [[-I(5.9), I(4.7), I(0.13)], [I(5.9), I(4.7), I(0.13)], [-I(5.9), -I(4.7), I(0.13)], [I(5.9), -I(4.7), I(0.13)]] }), [u0, v0, zi - I(0.125)]));
    g.add(box(w, h, e - I(0.25), 'castAlu', { r: 0.004, pos: [u0, v0, zi - I(0.25) - (e - I(0.25)) / 2] }));
    const ail = [];
    for (let k = 0; k < 22; k++) ail.push(box(I(0.08), h - I(0.6), I(0.35), 'castAlu', { pos: [u0 - w / 2 + I(0.5) + k * I(0.33), v0, zi - e - I(0.17)] }));
    g.add(merged(ail, 'castAlu'));
    g.add(box(I(3.4), h - I(0.8), I(0.03), 'black', { pos: [u0 + w / 2 - I(2.0), v0, zi - e - I(0.01)] }));
    g.add(box(I(0.6), I(4.2), I(0.01), 'white', { pos: [u0 + w / 2 - I(2.4), v0, zi - e - I(0.03)] }));
    for (const [du, dv] of [[-5.9, 4.7], [5.9, 4.7], [-5.9, -4.7], [5.9, -4.7]]) g.add(S.nut(I(0.34), I(0.12), 'zinc', { axis: 'z', pos: [u0 + I(du), v0 + I(dv), zi - I(0.31)] }));
    part('3', P(g), ED(0, -0.05, 0.25));
  }
  // 4 — connecteur principal 1012954 : deux fiches à levier sur le chant (côté charnière), faisceau vers le bas.
  {
    const g = group();
    const zc = zi - I(1.2);
    for (const [px0, px1] of [[475, 540], [555, 615]]) {
      const u = U((px0 + px1) / 2), wdt = I((px1 - px0) / PXI);
      g.add(box(wdt, I(1.0), I(1.2), 'black', { r: 0.003, pos: [u, VP(1032), zc] }));
      g.add(box(wdt * 0.9, I(0.15), I(0.9), 'grey', { pos: [u, VP(1032) - I(0.55), zc] }));
      g.add(S.cable([[u, VP(1032) - I(0.6), zc], [u, VP(1032) - I(1.6), zc - I(0.2)], [u + I(0.5), -Hm / 2 + I(1.2), zc - I(1.5)]], I(0.3)));
    }
    part('4', P(g), ED(0, -0.12, 0.3));
  }
  // 45 — connecteur de communication 14 broches 1013534 (rond, à baïonnette).
  {
    const u = U(672), v = VP(1025), zc = zi - I(1.2);
    part('45', P(group(at(cyl(I(0.45), I(0.9), 'black', { seg: 20 }), [u, v, zc]),
      at(ring(I(0.5), I(0.38), I(0.25), 'grey', { seg: 20 }), [u, v - I(0.2), zc]),
      S.cable([[u, v - I(0.45), zc], [u, v - I(1.2), zc - I(0.2)], [u - I(0.3), -Hm / 2 + I(1.2), zc - I(1.3)]], I(0.14)))), ED(0, -0.12, 0.32));
  }

  return { view: { dir: [1, 0.35, -0.75] } };
}
