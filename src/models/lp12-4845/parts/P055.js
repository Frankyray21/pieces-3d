// P055 — Installation de la cabine 628-0596 (manuel 2011076, pages 30 et 31).
// Montage posé sur le porteur : repère du porteur (dim.js : origine au sol sous l'axe d'articulation, x vers
// l'avant, z vers la droite), aux cotes AR.cab de P028 (bloc du repère 3) : face arrière à x = -4,08, cloison
// avant à x = -2,79, flancs à z = ±0,95, plancher à y = 0,66, dessous du toit à 2,29, dessus à 2,37 (cotes
// recalées sur ph33 et sur les proportions des coupes A-A et B-B : cabine de 1,29 m de long).
// Forme d'après le dessin (vue isométrique, vue arrière, coupes A-A et B-B) et les photos de la MRI 4845 :
// cabine ouverte à poteaux en tube carré de 3 po, toit FOPS à coins arrière coupés, paroi arrière pleine
// (fenêtre grillagée, quatre ouvertures de feux), entrées en biais aux deux coins arrière (coupe A-A : paroi
// arrière de 1,32 m entre poteaux, biais de 0,65 × 0,29 m), panneau bas des flancs à bord arrière incliné,
// deux barreaux verts devant l'entrée, grillage haut sur l'avant des flancs et de la cloison avant, poignées
// vertes aux bords de la paroi arrière, marchepieds encastrés au bas des entrées (ruban antidérapant vert).
// Console 626-5180 (P057) contre la cloison avant, face de commande vers la droite (coupe B-B vue vers -z ;
// coupe A-A : console de 0,39 × 0,68 m centrée à z = -0,14) ; boîtier de commande (repère 7) vissé dessus.
// Feux à l'intérieur de la paroi arrière dans le caisson 626-5186 (coupe A-A).
// Cotes : vis HHCS 1/4-20 × 1, 5/16-18 × 3/4, 1-1/2-12 × 5 (fixation avant au cadre, serrage 2650 lb·pi) et
// rondelles (désignations) ; le reste à l'échelle des vues (≈ 2,6 mm/px en coupe A-A, 4,3 mm/px en vue arrière)
// ramenée aux cotes AR. Hors tout ≈ 1,36 × 1,97 × 1,98 m.
import { inch } from '../dim.js';
import { AR } from './P028.js';
import { CONSOLE } from './P057.js';
import { treillis, rrect, rect, slab, M, sousOu, decal } from '../outils.js';

/** Vis de la platine avant (hauteurs au-dessus du plancher). */
export const PLATINE = { vis: [0.26, 0.14, 0.02] };
export const CAB = { zr: 0.66, tube: 0.076, tole: 0.0064, panneau: 0.86, barreau: -3.29, consoleZ: 0.057 };

export default function P055(api) {
  const { S } = api;
  const { at, group, box, cyl, extrude, tube } = S;
  const I = inch;
  const { x0, x1, z: Z, sol, toit, haut, entree: xs } = AR.cab;
  const { zr, tube: c, tole: t, panneau: hp, barreau: xb } = CAB;
  const yp = sol + hp; // dessus des panneaux bas
  const H = toit - sol;

  // ------------------------------------------------------------ 1 — cabine soudée 628-0597
  {
    const g = group();
    const poteau = (x, z) => g.add(box(c, H, c, 'red', { r: 0.004, pos: [x, sol + H / 2, z] }));
    const tubeAB = (A, B, y, h = c) => {
      const L = Math.hypot(B[0] - A[0], B[1] - A[1]);
      g.add(at(box(L, h, c, 'red', { r: 0.004 }), [(A[0] + B[0]) / 2, y, (A[1] + B[1]) / 2], [0, -Math.atan2(B[1] - A[1], B[0] - A[0]), 0]));
    };
    // Contour du toit et du plancher (x, z) : coins arrière coupés (entrées en biais).
    const C = (s) => [[x0 + c / 2, s * (zr - c / 2)], [xs, s * (Z - c / 2)], [x1 - c / 2, s * (Z - c / 2)]];
    for (const s of [-1, 1]) {
      const [Pr, Ps, Pf] = C(s);
      poteau(...Pr); poteau(...Ps); poteau(...Pf);
      // Cadre haut et cadre bas (tubes), lisse des panneaux bas.
      for (const [y, h] of [[toit - 0.035, 0.07], [sol + 0.03, 0.06]]) { tubeAB(Pr, Ps, y, h); tubeAB(Ps, Pf, y, h); }
      g.add(box(x1 - c - xb, 0.05, 0.05, 'red', { r: 0.004, pos: [(x1 - c + xb) / 2, yp, s * (Z - c / 2)] }));
      // Panneau bas du flanc, bord arrière incliné (de l'entrée en bas au barreau en haut).
      const pan = extrude([[xs + c / 2, sol], [x1 - c, sol], [x1 - c, yp], [xb, yp]], t, 'red');
      g.add(at(pan, [0, 0, s * (Z - t / 2)]));
      // Barreaux verts (deux) au-dessus du panneau, devant l'entrée.
      for (const dx of [0, 0.06]) g.add(at(cyl(0.016, toit - 0.07 - yp, 'green', { axis: 'y', seg: 16 }), [xb + dx, (yp + toit - 0.07) / 2, s * (Z - c / 2)]));
      // Grillage du haut, sur l'avant du flanc, dans un cadre en fer plat.
      const xg0 = xb + 0.1, xg1 = x1 - c, yg0 = yp + 0.025, yg1 = toit - 0.07;
      g.add(at(treillis(api, xg1 - xg0, yg1 - yg0, { pas: 0.05, d: 0.006 }), [xg0, yg0, s * (Z - c / 2)]));
      g.add(box(0.012, yg1 - yg0, 0.04, 'red', { pos: [xg0, (yg0 + yg1) / 2, s * (Z - c / 2)] }));
      // Poignée verte au bord de la paroi arrière, tournée vers l'entrée en biais.
      const nx = -(Z - zr), nz = s * (xs - x0), nl = Math.hypot(nx, nz);
      const [px, pz] = [x0 + c / 2 + (nx / nl) * 0.04, s * (zr - c / 2) + (nz / nl) * 0.04];
      const o = 0.06;
      g.add(tube([[px, sol + 0.65, pz], [px + (nx / nl) * o, sol + 0.65, pz + (nz / nl) * o], [px + (nx / nl) * o, sol + 1.4, pz + (nz / nl) * o], [px, sol + 1.4, pz]], 0.016, 'green', { sharp: true, seg: 3 }));
      // Marchepied encastré sous l'entrée (bac plié le long du biais).
      const xm = (x0 + xs) / 2, zm = s * (zr + Z) / 2, a = Math.atan2(s * (Z - zr), xs - x0);
      const bac = group(
        box(0.48, 0.006, 0.16, 'red', { pos: [0, -0.077, 0] }),
        box(0.48, 0.08, 0.006, 'red', { pos: [0, -0.04, -0.08] }),
        box(0.48, 0.08, 0.006, 'red', { pos: [0, -0.04, 0.08] }),
        box(0.006, 0.08, 0.16, 'red', { pos: [-0.24, -0.04, 0] }),
        box(0.006, 0.08, 0.16, 'red', { pos: [0.24, -0.04, 0] }),
      );
      g.add(at(bac, [xm + (nx / nl) * 0.02, sol, zm + (nz / nl) * 0.02], [0, -a, 0]));
    }
    // Cadre haut et cadre bas : traverses arrière et avant.
    for (const [y, h] of [[toit - 0.035, 0.07], [sol + 0.03, 0.06]]) {
      g.add(box(c, h, 2 * zr - c, 'red', { r: 0.004, pos: [x0 + c / 2, y, 0] }));
      g.add(box(c, h, 2 * Z - c, 'red', { r: 0.004, pos: [x1 - c / 2, y, 0] }));
    }
    // Plancher en tôle larmée.
    const fl = [[x0, -zr], [xs, -Z], [x1, -Z], [x1, Z], [xs, Z], [x0, zr]];
    g.add(at(slab(api, fl.map(([x, z]) => [x, -z]), [], 0.008, 'red'), [0, sol - 0.004, 0], [-Math.PI / 2, 0, 0]));
    {
      const lar = [];
      for (let x = x0 + 0.08; x < x1 - 0.05; x += 0.07) for (let k = 0, z = -0.6; z < 0.6; z += 0.075, k++) {
        lar.push(at(box(0.03, 0.002, 0.008, 'red', { r: 0.001 }), [x + (k % 2) * 0.035, sol + 0.001, z], [0, k % 2 ? 0.6 : -0.6, 0]));
      }
      g.add(S.merged(lar, 'red'));
    }
    // Toit FOPS : tôle de 1/2 po à coins arrière coupés, débordante ; nervures dessous.
    const o = 0.035;
    const roof = [[x0 - o, -(zr + o * 0.4)], [xs - o * 0.3, -(Z + o)], [x1 + o, -(Z + o)], [x1 + o, Z + o], [xs - o * 0.3, Z + o], [x0 - o, zr + o * 0.4]];
    g.add(at(slab(api, roof.map(([x, z]) => [x, -z]), [], I(0.5), 'red'), [0, haut - I(0.25), 0], [-Math.PI / 2, 0, 0]));
    for (const x of [-3.85, -3.45, -3.05]) g.add(box(0.05, haut - I(0.5) - toit, 2 * Z - 0.1, 'red', { pos: [x, (toit + haut - I(0.5)) / 2, 0] }));
    // Paroi arrière : fenêtre grillagée, ouvertures des feux (carrés extérieurs, oblongs intérieurs).
    const wz = zr - c;
    const ar = slab(api, rect(0, (sol + toit) / 2, 2 * wz, H), [
      rrect(-0.55, 1.5, 0.55, toit - 0.12, 0.08),
      // (ouvertures à la taille des feux de P079 : phares Ø 0,104, boîtiers des feux rouges 0,11 × 0,075)
      ...[-1, 1].flatMap((s) => [rect(s * 0.42, 1.29, 0.11, 0.11), rrect(s * 0.24 - 0.058, 1.251, s * 0.24 + 0.058, 1.329, 0.014)]),
    ], t, 'red');
    g.add(at(ar, [x0 + t / 2, 0, 0], [0, -Math.PI / 2, 0]));
    g.add(at(treillis(api, 1.1, toit - 0.12 - 1.5, { pas: 0.05, d: 0.006 }), [x0 + t + 0.004, 1.5, -0.55], [0, -Math.PI / 2, 0]));
    // Écusson Machines Roger du propriétaire (hors liste) au milieu de la paroi arrière, au-dessus des feux (ph27).
    g.add(at(decal(api, 'roger', 0.24), [x0 - 0.0015, 1.41, 0], [0, -Math.PI / 2, 0]));
    // Cloison avant : panneau bas plein, grillage haut.
    // (trou bas à droite : flexible de l'extinction d'incendie, P149)
    // (passe-câbles oblong à 1,035 m pour les gaines du faisceau P077 qui vont du tableau de bord au compartiment moteur,
    //  et trou bas de la gaine de l'extinction, P077, à z = 0,45)
    g.add(at(slab(api, rect(0, sol + hp / 2, 2 * Z - 2 * c, hp), [[0.8, sol + 0.08, 0.02], rrect(-0.2, 1.01, 0.08, 1.06, 0.02), [0.45, 0.8, 0.012]], t, 'red'), [x1 - t / 2, 0, 0], [0, -Math.PI / 2, 0]));
    g.add(box(0.05, 0.05, 2 * Z - 2 * c, 'red', { r: 0.004, pos: [x1 - c / 2, yp, 0] }));
    g.add(at(treillis(api, 2 * Z - 2 * c, toit - 0.07 - yp - 0.025, { pas: 0.05, d: 0.006 }), [x1 - c / 2, yp + 0.025, -Z + c], [0, -Math.PI / 2, 0]));
    // Platine de fixation avant au cadre motorisé (six vis de 1-1/2 po), goussets.
    // Platine de 0,42 m de haut (sous le plancher jusqu'au pont du cadre), percée des six vis, contre la tôle arrière
    // du cadre motorisé (CADRE.xr de P028).
    const trous = [];
    for (const z of [-0.65, 0.65]) for (const dy of PLATINE.vis) trous.push([z, sol + dy, I(0.8)]);
    trous.push([0.55, 0.86, 0.016]); // traversée basse de l'extinction d'incendie (P149)
    trous.push([0.45, 0.8, 0.012]); // traversée de la gaine de l'extinction (faisceau P077)
    g.add(at(slab(api, rect(0, sol + 0.08, 1.5, 0.42), trous, 0.032, 'red'), [x1 + 0.016, 0, 0], [0, -Math.PI / 2, 0]));
    api.part('1', g, [0, 0.7, 0]);
  }

  // ------------------------------------------------------------ 2 — caisson des feux 626-5186 (intérieur de la paroi arrière)
  const xi = x0 + t;
  {
    const g = group();
    const d = 0.15, h = 0.25, yc = 1.29;
    const pts = [[0, -0.5], [d, -0.42], [d, 0.42], [0, 0.5]];
    for (const y of [yc - h / 2, yc + h / 2]) g.add(at(slab(api, pts.map(([x, z]) => [x, -z]), [], 0.004, 'red'), [xi, y, 0], [-Math.PI / 2, 0, 0]));
    g.add(box(0.004, h, 0.84, 'red', { pos: [xi + d, yc, 0] }));
    for (const s of [-1, 1]) {
      g.add(at(box(Math.hypot(d, 0.08), h, 0.004, 'red'), [xi + d / 2, yc, s * 0.46], [0, s * Math.atan2(0.08, d), 0]));
      // Rebords vissés sur la paroi (haut et bas).
      g.add(box(0.004, 0.03, 0.1, 'red', { pos: [xi + 0.002, yc + s * (h / 2 + 0.015), 0.35] }));
      g.add(box(0.004, 0.03, 0.1, 'red', { pos: [xi + 0.002, yc + s * (h / 2 + 0.015), -0.35] }));
      // Les feux eux-mêmes (phares à DEL et feux rouges, lignes 13 et 18 de P079) se logent dans les ouvertures.
    }
    api.part('2', g, [0.4, 0, 0]);
    // 3 — vis HHCS-0.250NC × 1.000 (×4), 4 — rondelles Grower 1/4 (×4), 5 — rondelles plates 1/4 (×4), têtes
    //     dans la cabine, par les rebords du caisson.
    for (const s of [-1, 1]) for (const z of [-0.35, 0.35]) {
      const y = yc + s * (h / 2 + 0.015), xe = xi + 0.004;
      api.part('5', at(S.washer(I(0.28), I(0.14), I(0.05), 'zinc', { axis: 'x' }), [xe + I(0.025), y, z]), [0.5, 0, 0]);
      api.part('4', at(S.ring(I(0.24), I(0.13), I(0.06), 'zinc', { axis: 'x', seg: 16 }), [xe + I(0.08), y, z]), [0.55, 0, 0]);
      api.part('3', S.bolt(I(0.25), I(1), 'zinc', { axis: 'x', pos: [xe + I(0.11), y, z] }), [0.62, 0, 0]);
    }
  }

  // ------------------------------------------------------------ 6 — console 626-5180 (P057) contre la cloison avant
  const xcons = x1 - t - 0.084 - CONSOLE.L / 2, zc = CAB.consoleZ;
  api.part('6', at(group(sousOu(api, 'P057', () => group(
    box(CONSOLE.L, CONSOLE.H, 0.36, 'red', { pos: [0, CONSOLE.H / 2, -0.15] }),
  ))), [xcons, sol, zc]), [0, 0.3, 0.5]);

  // ------------------------------------------------------------ 7 — boîtier de commande (pièce de référence) sur la console
  const yT = sol + CONSOLE.H, zT0 = zc + CONSOLE.dos, zT1 = zc + CONSOLE.zHaut;
  {
    const g = group();
    const w = 0.62, d = zT1 - zT0, hh = 0.2;
    // Caisson inox à face inclinée vers l'opérateur, platine noire, bouton d'arrêt d'urgence, commutateurs.
    const prof = [[0, 0], [d, 0], [d, 0.06], [0.04, hh], [0, hh]];
    g.add(at(extrude(prof, w, M.inox), [0, 0, 0], [0, -Math.PI / 2, 0]));
    const ang = Math.atan2(hh - 0.06, d - 0.04);
    const face = group(box(w - 0.04, Math.hypot(hh - 0.06, d - 0.04) - 0.02, 0.003, 'black', { r: 0.004 }));
    face.add(at(cyl(0.02, 0.02, 'lampRed', { axis: 'z', seg: 20 }), [-0.22, 0.02, 0.01]));
    face.add(at(cyl(0.026, 0.006, 'safety', { axis: 'z', seg: 20 }), [-0.22, 0.02, 0.003]));
    for (let k = 0; k < 6; k++) face.add(at(cyl(0.009, 0.014, k % 3 ? 'steel' : 'lamp', { axis: 'z', seg: 12 }), [-0.12 + k * 0.06, -0.03 + (k % 2) * 0.05, 0.007]));
    face.add(box(0.07, 0.05, 0.002, 'safety', { pos: [0.0, 0.035, 0.003] }));
    g.add(at(face, [w / 2 - w / 2, (0.06 + hh) / 2, (d + 0.04) / 2 + 0.003], [-(Math.PI / 2 - ang), 0, 0]));
    // Rebord de fixation (quatre vis 8).
    g.add(box(w + 0.04, 0.005, d, M.inox, { pos: [0, 0.0025, d / 2] }));
    api.part('7', at(g, [xcons, yT + 0.005, zT0]), [0, 0.45, 0.4]);
  }
  // 8 — vis HHCS-0.313NC × 0.750 (×4) et 9 — rondelles plates 5/16 (×4) : boîtier 7 sur le dessus de la console.
  for (const dx of [-0.325, 0.325]) for (const z of [zT0 + 0.03, zT1 - 0.03]) {
    api.part('9', at(S.washer(I(0.34), I(0.17), I(0.065), 'zinc'), [xcons + dx, yT + 0.01 + I(0.0325), z]), [0, 0.55, 0.4]);
    api.part('8', S.bolt(I(0.3125), I(0.75), 'zinc', { pos: [xcons + dx, yT + 0.01 + I(0.065), z] }), [0, 0.62, 0.4]);
  }

  // ------------------------------------------------------------ 10 — vis HHCS-1.500NF × 5.000 (×6) et 11 — rondelles étroites
  //     1-1/2 po (×6) : platine avant de la cabine sur le cadre motorisé, têtes vers l'avant.
  for (const z of [-0.65, 0.65]) for (const dy of PLATINE.vis) {
    const xp = x1 + 0.032;
    api.part('11', at(S.washer(I(1.25), I(0.78), I(0.16), 'zinc', { axis: 'x' }), [xp + I(0.08), sol + dy, z]), [0.3, 0, 0]);
    api.part('10', S.bolt(I(1.5), I(5), 'zinc', { axis: 'x', pos: [xp + I(0.16), sol + dy, z] }), [0.45, 0, 0]);
  }

  // ------------------------------------------------------------ 12 — ruban antidérapant (vert) des deux marchepieds
  {
    const g = group();
    for (const s of [-1, 1]) {
      const xm = (x0 + xs) / 2, a = Math.atan2(s * (Z - zr), xs - x0);
      const nx = -(Z - zr), nz = s * (xs - x0), nl = Math.hypot(nx, nz);
      g.add(at(box(0.46, 0.002, 0.14, M.vertMarche), [xm + (nx / nl) * 0.02, sol - 0.073, s * (zr + Z) / 2 + (nz / nl) * 0.02], [0, -a, 0]));
    }
    api.part('12', g, [0, 0.25, 0]);
  }
  return { view: { dir: [-1, 0.6, 0.9] } };
}
