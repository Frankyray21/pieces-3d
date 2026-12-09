// P047 — Capots et garde-boue 628-2646 « Shrouding Installation » (manuel 2011076, pages 22 et 23).
// Montage posé sur le porteur : repère du porteur (dim.js : origine au sol sous l'axe d'articulation, x vers
// l'avant, z vers la droite), aux cotes AR de P028 (bloc du repère 2) : capot moteur de x = -2,55 à -1,20, dessus
// à 1,98 ; garde-boue de x = -2,55 à -1,15, tablette à 1,36, face extérieure à z = ±0,97, arche de roue de rayon
// 0,66 centrée sur l'essieu oscillant (cotes recalées sur ph33 : voir AR dans P028).
// Forme d'après le dessin (vue isométrique, coupe B-B, vue de côté) et les photos des deux côtés de la MRI 4845 :
// capot moteur 628-2647 en U renversé, plus étroit que la machine (coupe B-B : ±0,52 m en haut — flancs presque
// droits comme sur ph26 et ph04, place des tuyaux du radiateur —, ±0,54 m au
// niveau des tablettes), flancs à grande fenêtre arrondie, oreilles en haut de la face avant, trappe à poignée et
// charnières sur le dessus (à l'arrière de la découpe du vase du radiateur, photos), face avant ouverte ;
// garde-boue en caisson (flanc à arche, tablette large où se posent l'extincteur à droite et le filtre à air à
// gauche, bord intérieur tombé et boulonné au capot, joues avant et arrière, arche intérieure), « LP12 » découpé ;
// capots de transmission en deux moitiés arrondies (gauche à trappe), sur le cadre de transmission 628-3195,
// devant le capot moteur jusqu'à l'articulation (dessus à 1,48 m, photo du côté gauche) ; équerres pliées 626-1635
// au pied du capot moteur.
// Cotes : visserie (désignations) : HHCS 3/8-16 × 1-1/4, 1/2-13 × 1, × 1-1/2, × 2, rondelles, rondelles Grower,
// écrous Nylstop ; tôles de 3/16 po (capots) et 1/4 po (garde-boue) estimées ; le reste à l'échelle des vues
// (≈ 2,9 mm/px en coupe B-B) ramenée aux cotes AR. Hors tout ≈ 2,31 × 1,48 × 1,94 m.
import { inch, ROUE } from '../dim.js';
import { AR, ESSIEU_CORPS } from './P028.js';
import { arc, rrect, rect, slab, bent, decal, toleXZ } from '../outils.js';

// Capot de transmission : de la face avant du capot moteur (x = AR.capot.x1) à −0,45 ; dessus à 1,56 (au-dessus du
// bloc de commande de la pompe P087, 1,53 ; photo ph33 : ≈ 1,51).
// Le capot gauche 628-3889 (pièce différente du droit 626-9324) déborde au-dessus du caisson avant gauche jusqu'à
// la face du garde-boue (ZL) : c'est le coffre rouge à porte et deux attaches de ph26, qui couvre les blocs de
// translation et de frein posés sur le caisson (P117) ; sa partie large commence devant le filtre de gavage (XL).
export const CAPOT = { ZT: 0.52, ZB: 0.54, pied: 1.1, trans: { x0: AR.aile.x1, x1: -0.45, z: 0.43, bas: 1.0, haut: 1.56, ZL: 0.95, XL: -0.985, yL: 1.245 } };

/**
 * Ouverture basse de la tôle avant du cadre de transmission 628-3195 (passage de l'arbre, des boyaux des moteurs avant,
 * des freins avant, du remplissage et de la branche du faisceau vers la valve de traction) : du pont du cadre motorisé
 * (T.bas) à 0,2 m, de z = −0,19 à 0,12 (le dessin ne montre pas cette face ; largeur estimée d'après les boyaux et la
 * gaine qui y passent, côté gauche élargi pour la rangée basse des boyaux du coffre gauche).
 */
export const OUV = { z0: -0.19, z1: 0.12, h: 0.2 };
/** Encoche du coin bas gauche de la même tôle, au droit de la lumière du dessus de l'avant du caisson : passage de la
 * gaine 23 du faisceau P077 (montée vers le coupe-batterie) ; cotes estimées (gaine Ø 28,5 mm et son jeu). */
const ENC = { z0: -0.445, z1: -0.365, y1: 1.285 }; // (fente ouverte en bas, du pont du cadre à 1,285)

/** Échancrure arrière du dessus du capot de transmission droit (au droit du distributeur de direction de P083). */
const ECH = { x: -0.975, z0: 0.03, z1: 0.31 };
/** Passe-cloisons du flanc du capot de transmission droit [x, y, r] (cotes du corps), jeu de 4 mm autour des boyaux. */
const PASSES = [[-0.493, 1.215, 0.035], [-0.716, 1.351, 0.017], [-0.935, 1.36, 0.021], [-0.92, 1.45, 0.0155], [-0.765, 1.44, 0.014], [-0.851, 1.444, 0.014]];

export default function P047(api) {
  const { S } = api;
  const { at, group, box, cyl, extrude, tube } = S;
  const I = inch;
  const { capot, aile, ZE } = AR;
  const { ZT, ZB, pied, trans: T } = CAPOT;
  const tc = I(3 / 16), ta = I(0.25);
  const ys = aile.haut; // tablette des garde-boue
  const Ls = Math.hypot(capot.haut - ys, ZB - ZT);
  const psi = Math.asin((ZB - ZT) / Ls);

  // ------------------------------------------------------------ 16 — capot moteur 628-2647
  {
    const g = group();
    for (const s of [-1, 1]) {
      // Flanc incliné à fenêtre arrondie (plan local x, y' le long du flanc).
      const fl = slab(api, rect((capot.x0 + capot.x1) / 2, Ls / 2, capot.x1 - capot.x0, Ls), [rrect(-2.18, 0.05, -1.31, Ls - 0.055, 0.07)], tc, 'red');
      g.add(at(group(fl), [0, ys, s * ZB], [-s * psi, 0, 0]));
      // Partie basse verticale du flanc (sous la tablette), trous des équerres et du garde-boue.
      g.add(box(capot.x1 - capot.x0, ys - pied, tc, 'red', { pos: [(capot.x0 + capot.x1) / 2, (ys + pied) / 2, s * ZB] }));
      // Oreille en haut de la face avant (coupe B-B, photos).
      g.add(box(0.13, 0.01, 0.12, 'red', { r: 0.003, pos: [capot.x1 - 0.075, capot.haut - 0.09, s * (ZT + 0.075)] }));
    }
    // Dessus : tôle à bords tombés, découpe du vase du radiateur (bloc moteur de P028), ouverture de la trappe.
    const dessus = slab(api, rect((capot.x0 + capot.x1) / 2, 0, capot.x1 - capot.x0 + 0.02, 2 * ZT + 0.03),
      [rect(-1.9, 0, 0.74, 0.6), rect(-2.405, 0, 0.2, 0.42)], tc, 'red');
    g.add(at(dessus, [0, capot.haut - tc / 2, 0], [Math.PI / 2, 0, 0]));
    for (const s of [-1, 1]) g.add(box(capot.x1 - capot.x0 + 0.02, 0.035, tc, 'red', { pos: [(capot.x0 + capot.x1) / 2, capot.haut - 0.0175, s * (ZT + 0.015)] }));
    // Trappe du dessus : couvercle à rebord, deux charnières à l'arrière, poignée en U, deux loquets.
    {
      const tr = group(box(0.27, 0.006, 0.5, 'red', { r: 0.004, pos: [0, 0.003, 0] }));
      for (const z of [-0.16, 0.16]) {
        tr.add(at(cyl(0.008, 0.07, 'steel', { axis: 'z', seg: 12 }), [-0.14, 0.008, z]));
        tr.add(box(0.05, 0.003, 0.06, 'steel', { pos: [-0.115, 0.0075, z] }));
        tr.add(box(0.04, 0.012, 0.025, 'blackCast', { pos: [0.115, 0.012, z] }));
      }
      tr.add(tube([[0.08, 0.006, -0.07], [0.08, 0.04, -0.06], [0.08, 0.04, 0.06], [0.08, 0.006, 0.07]], 0.006, 'steel', { seg: 24 }));
      g.add(at(tr, [-2.405, capot.haut, 0]));
    }
    // Face avant : tôle trapézoïdale à grande ouverture arrondie (passage de la transmission), au-dessus du
    // capot de transmission.
    // Échancrure basse au profil du capot de transmission, qui s'emboîte dessous (pompe d'avancement et pompe P087
    // passent du capot moteur au capot de transmission sans traverser la tôle).
    const fa = slab(api, [[-ZB, pied], [-T.z - 0.005, pied], [-T.z - 0.005, T.haut + 0.005], [T.z + 0.005, T.haut + 0.005], [T.z + 0.005, pied],
      [ZB, pied], [ZB, ys], [ZT, capot.haut], [-ZT, capot.haut], [-ZB, ys]], [rrect(-0.36, T.haut + 0.05, 0.36, capot.haut - 0.06, 0.06)], tc, 'red');
    // (le coffre large du capot de transmission gauche commence à x = T.XL, devant le filtre de gavage : la face
    // avant du capot moteur reste pleine à gauche de l'échancrure)
    g.add(at(fa, [capot.x1 - tc / 2, 0, 0], [0, -Math.PI / 2, 0]));
    // Cordons d'angle.
    for (const s of [-1, 1]) g.add(S.weld([[capot.x1, capot.haut - 0.01, s * ZT], [capot.x0, capot.haut - 0.01, s * ZT]], 0.006, 'red'));
    api.part('16', g, [0, 0.7, 0]);
  }

  // ------------------------------------------------------------ 1 (droit) / 2 (gauche) — garde-boue soudés
  const cx = ESSIEU_CORPS, R = ROUE.r, ra = 0.66, da = Math.sqrt(ra * ra - 0.06 * 0.06);
  for (const [ref, s] of [['1', 1], ['2', -1]]) {
    const g = group();
    const zi = ZB + tc; // bord intérieur, contre le flanc du capot
    // Flanc extérieur à arche de roue.
    const flanc = [[aile.x1, 0.5], [aile.x1, ys], [aile.x0, ys], [aile.x0, 0.5], [cx - da, 0.5], ...arc(cx, R, ra, Math.PI + 0.091, -0.091, 28), [cx + da, 0.5]];
    g.add(at(slab(api, flanc, [], ta, 'red'), [0, 0, s * (ZE - ta / 2)]));
    // Tablette, rebord tombé intérieur (boulonné au capot), joues avant et arrière.
    g.add(box(aile.x1 - aile.x0, ta, ZE - zi, 'red', { pos: [(aile.x0 + aile.x1) / 2, ys - ta / 2, s * (zi + ZE) / 2] }));
    g.add(box(capot.x1 - capot.x0 - 0.04, 0.12, ta, 'red', { pos: [(capot.x0 + capot.x1) / 2, ys - 0.06, s * (zi + ta / 2)] }));
    for (const x of [aile.x0 + ta / 2, aile.x1 - ta / 2]) g.add(box(ta, ys - 0.5, ZE - zi - 0.1, 'red', { pos: [x, (ys + 0.5) / 2, s * (ZE - (ZE - zi - 0.1) / 2)] }));
    // Arche intérieure : bande cintrée au rayon de l'arche, de la face extérieure vers l'intérieur.
    const ligne = arc(cx, R, ra + ta / 2, Math.PI + 0.091, -0.091, 32);
    g.add(at(bent(api, ligne, ta, ZE - 0.62, 'red'), [0, 0, s * (ZE + 0.62) / 2]));
    // Cordons de soudure tablette / flanc.
    g.add(S.weld([[aile.x0, ys - ta, s * (ZE - ta)], [aile.x1, ys - ta, s * (ZE - ta)]], 0.008, 'red'));
    // « LP12 » découpé au laser.
    g.add(at(decal(api, 'lp12', 0.3), [-2.37, 1.25, s * (ZE + 0.001)], s > 0 ? null : [0, Math.PI, 0]));
    api.part(ref, g, [0, 0.1, s * 0.6]);
  }

  // ------------------------------------------------------------ 17 — cadre de transmission 628-3195 et 3 / 4 — capots de transmission
  {
    const g = group();
    // Longerons en cornière au pied des capots, traverse avant percée (passage de l'arbre), pattes de fixation.
    for (const s of [-1, 1]) {
      g.add(box(T.x1 - T.x0, 0.006, 0.06, 'red', { pos: [(T.x0 + T.x1) / 2, T.bas + 0.003, s * (T.z - 0.03)] }));
      g.add(box(T.x1 - T.x0, 0.06, 0.006, 'red', { pos: [(T.x0 + T.x1) / 2, T.bas + 0.03, s * (T.z - 0.003)] }));
      for (const x of [T.x0 + 0.05, T.x1 - 0.05]) g.add(box(0.07, 0.008, 0.08, 'red', { pos: [x, T.bas + 0.004, s * (T.z - 0.04)] }));
    }
    g.add(at(slab(api, [[ENC.z1, T.bas], [T.z, T.bas], [T.z, T.haut - 0.08], [T.z - 0.08, T.haut], [-T.ZL + 0.08, T.haut], [-T.ZL, T.haut - 0.08], [-T.ZL, T.yL],
      [ENC.z0, T.yL], [ENC.z0, ENC.y1], [ENC.z1, ENC.y1]],
      [rrect(OUV.z0, T.bas, OUV.z1, T.bas + OUV.h, [0, 0, 0.05, 0.05])], tc, 'red'), [T.x1 - tc / 2, 0, 0], [0, -Math.PI / 2, 0]));
    api.part('17', g, [0.5, 0, 0]);
  }
  // Moitiés de capot : profil (z, y) tôle pliée à angle arrondi, extrudée selon x.
  const moitie = (s, trappe) => {
    const g = group();
    const r = 0.08;
    const profil = (zl, y0) => [[s * (zl - tc / 2), y0], [s * (zl - tc / 2), T.haut - r],
      ...arc(s * (zl - r), T.haut - r, r - tc / 2, s > 0 ? 0 : Math.PI, Math.PI / 2, 8).slice(1), [s * 0.005, T.haut - tc / 2]];
    if (trappe) {
      // Partie étroite (devant le capot moteur, derrière le filtre de gavage), puis coffre large au-dessus du caisson.
      g.add(at(group(bent(api, profil(T.z, T.bas + 0.06), tc, T.XL - T.x0, 'red')), [(T.x0 + T.XL) / 2, 0, 0], [0, -Math.PI / 2, 0]));
      g.add(at(group(bent(api, profil(T.ZL, T.yL), tc, T.x1 - T.XL - 0.01, 'red')), [(T.XL + T.x1 - 0.01) / 2, 0, 0], [0, -Math.PI / 2, 0]));
      g.add(at(slab(api, [[-T.z, T.yL], [-T.ZL, T.yL], [-T.ZL, T.haut - 0.08], [-T.ZL + 0.08, T.haut], [-T.z, T.haut]], [], tc, 'red'), [T.XL + tc / 2, 0, 0], [0, -Math.PI / 2, 0]));
    } else {
      // Moitié droite : flanc et pli arrondi d'une pièce, dessus plat échancré à l'arrière au droit du distributeur de
      // direction (P101 de P083, qui dépasse du dessus) et de ses raccords : échancrure à coins arrondis, jeu ≈ 15 mm.
      // Flanc plat percé des passe-cloisons des boyaux du groupe hydraulique (P083 : 21, 22, 28, 36, 59) et de la
      // ligne d'extinction (P149 : 32), qui vont du tunnel de transmission au-dessus du caisson droit ; pli arrondi.
      const pr = profil(T.z, T.bas + 0.06).slice(1, -1);
      const pl = bent(api, pr, tc, T.x1 - T.x0 - 0.01, 'red');
      g.add(at(group(pl), [(T.x0 + T.x1) / 2, 0, 0], [0, -Math.PI / 2, 0]));
      const yb = T.bas + 0.06, yh = T.haut - r;
      g.add(at(slab(api, rect((T.x0 + T.x1 - 0.01) / 2, (yb + yh) / 2, T.x1 - T.x0 - 0.01, yh - yb), PASSES, tc, 'red'), [0, 0, T.z - tc / 2]));
      const xa = T.x0, xb = T.x1 - 0.01, zf = T.z - r, xe = ECH.x, z0 = ECH.z0, z1 = ECH.z1, rc = 0.02;
      const dessus = [[xa, 0.005], [xb, 0.005], [xb, zf], [xa, zf], [xa, z1],
        ...arc(xe - rc, z1 - rc, rc, Math.PI / 2, 0, 5), ...arc(xe - rc, z0 + rc, rc, 0, -Math.PI / 2, 5), [xa, z0]];
      g.add(toleXZ(api, dessus, tc, T.haut - tc / 2, 'red'));
    }
    // Rebord du faîte (recouvrement des deux moitiés).
    g.add(box(T.x1 - T.x0 - 0.01, 0.03, tc, 'red', { pos: [(T.x0 + T.x1) / 2, T.haut - 0.015, s * 0.005] }));
    if (trappe) {
      // Trappe de visite rectangulaire vissée sur la face du coffre (entre les deux attaches, ph26).
      g.add(box(0.26, 0.17, 0.004, 'red', { r: 0.004, pos: [-0.66, 1.4, s * (T.ZL + 0.002)] }));
      for (const [dx, dy] of [[-0.11, -0.065], [0.11, -0.065], [-0.11, 0.065], [0.11, 0.065]]) g.add(S.bolt(0.006, 0.01, 'zinc', { axis: s > 0 ? 'z' : '-z', pos: [-0.66 + dx, 1.4 + dy, s * (T.ZL + 0.004)] }));
    } else {
      // Rangées de trous oblongs sur le dessus (vue isométrique).
      for (const x of [-0.93, -0.65, -0.55]) g.add(box(0.05, 0.002, 0.012, 'blackCast', { r: 0.005, pos: [x, T.haut + 0.0005, 0.2] }));
    }
    return g;
  };
  api.part('4', moitie(-1, true), [0, 0.3, -0.4]);
  api.part('3', moitie(1, false), [0, 0.3, 0.4]);

  // ------------------------------------------------------------ 15 — attaches de capot (×4) : sangle caoutchouc à poignée en T
  for (const s of [-1, 1]) for (const x of s < 0 ? [-0.82, -0.49] : [-1.0, -0.6]) {
    const g = group(
      box(0.03, 0.13, 0.008, 'rubber', { r: 0.003, pos: [0, -0.065, 0] }),
      at(cyl(0.006, 0.05, 'blackCast', { axis: 'x', seg: 12 }), [0, -0.132, 0.004]),
      box(0.04, 0.03, 0.012, 'zinc', { pos: [0, 0.01, -0.002] }),
      box(0.05, 0.025, 0.02, 'zinc', { pos: [0, -0.15, -0.006] }),
    );
    api.part('15', at(g, [x, T.haut - 0.12, s * ((s < 0 ? T.ZL : T.z) + 0.008)], s > 0 ? null : [0, Math.PI, 0]), [0, 0, s * 0.25]);
  }

  // ------------------------------------------------------------ 5 — équerres pliées (×4) au pied du capot moteur, et leur visserie
  const lw = I(0.1), w5 = I(0.5);
  for (const s of [-1, 1]) for (const xe of [capot.x0 + 0.15, capot.x1 - 0.15]) {
    const zf = s * (ZB + tc / 2);
    const eq = group(
      box(0.1, 0.2, 0.01, 'red', { pos: [0, 0.1, s * 0.005] }),
      box(0.1, 0.01, 0.08, 'red', { pos: [0, 0.005, s * 0.04] }),
    );
    api.part('5', at(eq, [xe, 0.95, zf + s * tc / 2]), [0, -0.1, s * 0.3]);
    // 13 — HHCS 1/2 × 1-1/2 (×2 par équerre) dans le flanc du capot, 7 — rondelles (×2 chacune), 9 — écrous Nylstop.
    for (const dx of [-0.025, 0.025]) {
      const x = xe + dx, y = pied + 0.04, zo = zf + s * (tc / 2 + 0.01);
      api.part('7', at(S.washer(I(0.53), I(0.27), lw, 'zinc', { axis: 'z' }), [x, y, zo + s * lw / 2]), [0, 0, s * 0.4]);
      api.part('13', S.bolt(w5, I(1.5), 'zinc', { axis: s > 0 ? 'z' : '-z', pos: [x, y, zo + s * lw] }), [0, 0, s * 0.5]);
      const zi = zf - s * tc / 2;
      api.part('7', at(S.washer(I(0.53), I(0.27), lw, 'zinc', { axis: 'z' }), [x, y, zi - s * lw / 2]), [0, 0, -s * 0.3]);
      api.part('9', at(S.nut(I(0.75), I(0.5), 'zinc', { axis: 'z' }), [x, y, zi - s * (lw + I(0.25))]), [0, 0, -s * 0.4]);
    }
    // 13 — HHCS 1/2 × 1-1/2 (×2 par équerre) dans le cadre, 6 — rondelles Grower 1/2.
    for (const dx of [-0.025, 0.025]) {
      const x = xe + dx, z = zf + s * 0.05, y = 0.96;
      api.part('6', at(S.ring(I(0.44), I(0.26), I(0.125), 'zinc', { seg: 16 }), [x, y + I(0.0625), z]), [0, 0.3, 0]);
      api.part('13', S.bolt(w5, I(1.5), 'zinc', { pos: [x, y + I(0.125), z] }), [0, 0.4, 0]);
    }
  }

  // ------------------------------------------------------------ 11 — HHCS 3/8 × 1-1/4 (×8) : rebord des garde-boue sur le capot,
  //     8 — rondelles 3/8 (×16), 10 — écrous Nylstop 3/8 (×8).
  const lw8 = I(0.083);
  for (const s of [-1, 1]) for (const x of [-2.5, -2.1, -1.7, -1.3]) {
    const y = ys - 0.06, ze = s * (ZB + tc + ta), zi = s * (ZB - tc / 2);
    api.part('8', at(S.washer(I(0.406), I(0.203), lw8, 'zinc', { axis: 'z' }), [x, y, ze + s * lw8 / 2]), [0, 0, s * 0.3]);
    api.part('11', S.bolt(I(0.375), I(1.25), 'zinc', { axis: s > 0 ? 'z' : '-z', pos: [x, y, ze + s * lw8] }), [0, 0, s * 0.4]);
    api.part('8', at(S.washer(I(0.406), I(0.203), lw8, 'zinc', { axis: 'z' }), [x, y, zi - s * lw8 / 2]), [0, 0, -s * 0.2]);
    api.part('10', at(S.nut(I(0.5625), I(0.33), 'zinc', { axis: 'z' }), [x, y, zi - s * (lw8 + I(0.165))]), [0, 0, -s * 0.3]);
  }

  // ------------------------------------------------------------ 12 — HHCS 1/2 × 2 (×4) : cadre de transmission sur le cadre motorisé,
  //     avec 7 (×2 chacune) et 9.
  for (const s of [-1, 1]) for (const x of [T.x0 + 0.05, T.x1 - 0.05]) {
    const z = s * (T.z - 0.045), y = T.bas + 0.008;
    api.part('7', at(S.washer(I(0.53), I(0.27), lw, 'zinc'), [x, y + lw / 2, z]), [0, 0.3, 0]);
    api.part('12', S.bolt(w5, I(2), 'zinc', { pos: [x, y + lw, z] }), [0, 0.4, 0]);
    api.part('7', at(S.washer(I(0.53), I(0.27), lw, 'zinc'), [x, T.bas - 0.03 - lw / 2, z]), [0, -0.3, 0]);
    api.part('9', at(S.nut(I(0.75), I(0.5), 'zinc'), [x, T.bas - 0.03 - lw - I(0.25), z]), [0, -0.4, 0]);
  }

  // ------------------------------------------------------------ 18 — HHCS 1/2 × 1 (×2) et 7 (×2) : pied arrière des garde-boue.
  for (const s of [-1, 1]) {
    const x = aile.x0 + 0.012, y = 0.54, z = s * ZE; // jambe arrière étroite (arche à x = −2,537)
    api.part('7', at(S.washer(I(0.53), I(0.27), lw, 'zinc', { axis: 'z' }), [x, y, z + s * lw / 2]), [0, 0, s * 0.3]);
    api.part('18', S.bolt(w5, I(1), 'zinc', { axis: s > 0 ? 'z' : '-z', pos: [x, y, z + s * lw] }), [0, 0, s * 0.4]);
  }

  return { view: { dir: [-0.6, 0.6, 1] } };
}
