// P157 — Réservoir hydraulique 628-3848 (manuel 2011076, pages 132 et 133) : réservoir des circuits d'outils,
// dans le caisson avant DROIT du cadre motorisé (dessin 628-3847 vu du côté droit, photo du côté droit : filtre de
// retour rouge à manomètre et étiquette « HYDRAULIC RETURN FILTER BYPASS 15 PSI »).
// Cuve soudée en caisson : plan à pan coupé à l'angle avant extérieur (vue de dessus), tôle du dessus débordante,
// plaque d'accrochage en C côté cadre (8 trous des vis 1/2 de 628-3847), oreilles de levage, bossages d'orifices
// et deux voyants sur la face extérieure près de l'arrière (vue de côté) ; dessus : filtre de retour 216-0223 à
// l'arrière, couvercle boulonné (13 vis) portant la goulotte à crépine, le bouchon et le reniflard à l'avant.
// Repère : origine au centre du fond de la cuve, x vers l'avant, y vers le haut, z vers l'extérieur (droite).
// Cotes (estimées à l'échelle du dessin, tôle du dessus de 0,74 m de long comme le caisson de P028) : cuve
// 0,62 × 0,36 × 0,59 m (h), plaque en C 0,76 × 0,83 m, hors tout ≈ 0,76 × 0,94 × 0,45 m. Visserie aux cotes
// de la liste (3/8 NC × 1-1/4 et × 1-1/2, 5/16 NC × 3/4).
import { inch } from '../dim.js';
import { toleXZ, tole, sousOu } from '../outils.js';
import { filtreRetourSimple } from './P159.js';

// Plan de la cuve (x, distance au plan d'appui côté cadre « zin ») ; zin = 0 : face intérieure de la cuve.
export const RES3848 = {
  zMil: 0.18, // zin du centre du fond (origine)
  H: 0.59, // hauteur de la cuve
  plaque: { x0: -0.38, x1: 0.38, y0: -0.065, y1: 0.76, t: 0.012 },
  // Trous des 8 vis 1/2 de fixation au cadre (x, y) dans la plaque en C.
  trous: [[-0.345, 0.65], [-0.345, 0.72], [0.345, 0.65], [0.345, 0.72], [-0.33, -0.03], [-0.25, -0.03], [0.25, -0.03], [0.33, -0.03]],
  // Bossage de la face extérieure (x, y, zin de sa face) où P079 visse la sonde de température (raccord 2216-8-12, qui coiffe le bouchon).
  sonde: [-0.155, 0.32, 0.374],
};

/** Forme de secours du réservoir (pour P155) : caisson à pan coupé, plaque en C, filtre et reniflard. */
export function reservoir3848Simple(api) {
  const { S } = api;
  const Z = (z) => z - RES3848.zMil;
  return S.group(
    toleXZ(api, [[-0.31, Z(0)], [0.31, Z(0)], [0.31, Z(0.05)], [0.07, Z(0.36)], [-0.31, Z(0.36)]], RES3848.H, RES3848.H / 2, 'red'),
    S.box(0.76, 0.83, 0.012, 'red', { pos: [0, 0.35, Z(-0.006)] }),
    S.at(filtreRetourSimple(api), [-0.13, 0.6, Z(0.25)]),
    S.at(S.cyl(0.045, 0.12, 'white', { axis: 'y' }), [0.17, 0.68, Z(0.15)]),
  );
}

export default function P157(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, lathe, merged, bolt, nut } = S;
  const I = inch;
  const { zMil, H, plaque: PL, trous } = RES3848;
  const Z = (zin) => zin - zMil;
  const P = (x, y, zin) => [x, y, Z(zin)];
  const yT = H + 0.005; // dessus de la tôle supérieure (10 mm)
  const t = 0.01;

  // Plans (x, z local).
  const planCuve = [[-0.31, 0], [0.31, 0], [0.31, 0.05], [0.07, 0.36], [-0.31, 0.36]].map(([x, z]) => [x, Z(z)]);
  const planDessus = [[-0.37, 0], [0.37, 0], [0.37, 0.03], [0.08, 0.42], [-0.32, 0.42], [-0.35, 0.415], [-0.365, 0.4], [-0.37, 0.37]].map(([x, z]) => [x, Z(z)]);
  const planFond = [[-0.325, 0], [0.325, 0], [0.325, 0.045], [0.075, 0.375], [-0.325, 0.375]].map(([x, z]) => [x, Z(z)]);

  // Emplacements sur le dessus (vue de dessus) : filtre à l'arrière, goulotte et reniflard à l'avant.
  const F = { x: -0.13, zin: 0.25, r: 0.072 }; // filtre de retour (trou de passage de la cuve)
  const G = { x: 0.07, zin: 0.25 }; // goulotte de remplissage
  const B = { x: 0.2, zin: 0.12 }; // reniflard
  const Q = { x: 0.08, zin: 0.11 }; // bloc carré (orifice -6)
  // Couvercle : contour qui suit le pan coupé, ouverture dessous.
  const couv = [[-0.02, 0.06], [0.27, 0.06], [0.3, 0.09], [0.12, 0.33], [0.09, 0.36], [-0.02, 0.36], [-0.04, 0.34], [-0.04, 0.08]];
  const couvL = couv.map(([x, z]) => [x, Z(z)]);
  const ouv = [[0.0, 0.085], [0.24, 0.085], [0.25, 0.1], [0.1, 0.31], [0.0, 0.31]].map(([x, z]) => [x, Z(z)]);
  // 13 vis du couvercle, le long du contour.
  const visC = [[-0.02, 0.07], [0.06, 0.07], [0.14, 0.07], [0.22, 0.07], [0.275, 0.1], [0.23, 0.165], [0.18, 0.23], [0.135, 0.29],
    [0.08, 0.345], [0.02, 0.345], [-0.03, 0.29], [-0.03, 0.21], [-0.03, 0.13]];

  // ---------------------------------------------------------------- 1 — cuve soudée 626-0526
  {
    const g = group();
    // Caisson : flancs et fond (prisme du plan), tôle du dessus débordante percée (filtre, ouverture du couvercle).
    g.add(toleXZ(api, planCuve, H - 0.012, (H - 0.012) / 2 + 0.006, 'red'));
    g.add(toleXZ(api, planFond, 0.012, 0.006, 'red'));
    g.add(toleXZ(api, planDessus, t, H, 'red', [[F.x, Z(F.zin), 0.068], ouv]));
    // Cordons de soudure du dessus et du fond sur le pourtour du caisson.
    const bord = planCuve.map(([x, z]) => [x, 0, z]);
    g.add(S.weld([...bord, bord[0]].map(([x, , z]) => [x, H - 0.006, z]), 0.006, 'red'));
    g.add(S.weld([...bord, bord[0]].map(([x, , z]) => [x, 0.012, z]), 0.006, 'red'));
    // Plaque d'accrochage en C côté cadre : bande haute, bande basse, montant arrière, ouverte vers l'avant.
    const { x0, x1, y0, y1 } = PL;
    const C = [[x0, y0], [x1, y0], [x1, 0.06], [x0 + 0.13, 0.06], [x0 + 0.1, 0.09], [x0 + 0.1, H - 0.03], [x0 + 0.13, H], [x1, H],
      [x1 - 0.02, y1], [x0 + 0.02, y1], [x0, y1 - 0.02]];
    g.add(at(tole(api, C, PL.t, 'red', trous.map(([x, y]) => [x, y, I(0.28)])), [0, 0, Z(-PL.t / 2)]));
    // Oreilles de levage triangulaires (dessus, contre la bande haute), trou Ø 30.
    for (const x of [-0.29, 0.26]) {
      const o = tole(api, [[0, 0], [0.13, 0], [0, 0.15]], 0.012, 'red', [[0.035, 0.05, 0.015]]);
      g.add(at(o, P(x, H + 0.005, 0.0), [0, -Math.PI / 2, 0]));
    }
    // Chicane intérieure (coupe A-A) : tôle debout au milieu, ouverte en haut et en bas.
    g.add(box(0.006, H - 0.16, 0.3, 'red', { pos: P(0.02, H / 2, 0.17) }));
    // Bossages d'orifices soudés sur la face extérieure (vue de côté) : bouchons six-pans, orifice d'aspiration bas.
    const faceZ = Z(0.36);
    const orifices = [[-0.27, 0.27, 0.018], [-0.27, 0.19, 0.02], [-0.27, 0.11, 0.02], [-0.17, 0.53, 0.016], [-0.17, 0.45, 0.016], [-0.17, 0.39, 0.016], [-0.155, 0.32, 0.018]];
    for (const [x, y, r] of orifices) {
      g.add(at(ring(r * 1.6, r * 0.7, 0.014, 'red', { axis: 'z' }), [x, y, faceZ + 0.007]));
      g.add(at(S.nut(r * 1.5, 0.008, 'zinc', { axis: 'z' }), [x, y, faceZ + 0.018]));
    }
    g.add(at(ring(0.05, 0.03, 0.02, 'red', { axis: 'z' }), [-0.11, 0.06, faceZ + 0.01]));
    g.add(at(cyl(0.03, 0.01, 'blackCast', { axis: 'z' }), [-0.11, 0.06, faceZ + 0.006]));
    api.part('1', g, [0, -0.35, 0], { labelAt: [0.0, 0.3, Z(0.37)] });
  }

  // ---------------------------------------------------------------- 3 — joint caoutchouc 626-1385 (sous le couvercle)
  api.part('3', toleXZ(api, couvL, 0.003, yT + 0.0015, 'rubber', [ouv]), [0, 0.12, 0]);

  // ---------------------------------------------------------------- 2 — couvercle 628-3849 : tôle 10 mm, bloc carré soudé
  {
    const g = group();
    const trousV = visC.map(([x, z]) => [x, Z(z), I(0.2)]);
    g.add(toleXZ(api, couvL, t, yT + 0.003 + t / 2, 'red', [...trousV, [G.x, Z(G.zin), 0.04], [B.x, Z(B.zin), 0.012]]));
    const yC = yT + 0.003 + t;
    // Bloc carré 70 × 70 × 45 (orifice -6 au-dessus).
    g.add(box(0.07, 0.045, 0.07, 'red', { r: 0.004, pos: P(Q.x, yC + 0.0225, Q.zin) }));
    // Bossage du reniflard.
    g.add(at(cyl(0.022, 0.02, 'red'), P(B.x, yC + 0.01, B.zin)));
    api.part('2', g, [0, 0.22, 0]);
  }
  const yC = yT + 0.003 + t; // dessus du couvercle

  // ---------------------------------------------------------------- 4 — filtre de retour 216-0223 (P159), orifice vers l'extérieur
  api.part('4', at(group(sousOu(api, 'P159', () => filtreRetourSimple(api))), P(F.x, yT, F.zin), [0, -Math.PI / 2, 0]), [-0.3, 0.45, 0]);
  // 9 / 10 — vis 3/8 NC × 1-1/4 (×4) et rondelles Grower (×4) de la bride du filtre.
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    const p = P(F.x + Math.cos(a) * 0.085, yT + 0.012, F.zin + Math.sin(a) * 0.085);
    api.part('10', at(ring(I(0.34), I(0.2), I(0.09), 'zinc'), [p[0], p[1] + I(0.045), p[2]]), [-0.3, 0.3, 0]);
    api.part('9', bolt(I(0.375), I(1.25), 'zinc', { pos: [p[0], p[1] + I(0.09), p[2]] }), [-0.3, 0.38, 0]);
  }

  // ---------------------------------------------------------------- 6 — goulotte à crépine 1001379 ; 17 — joint torique ; 5 — bouchon
  {
    const g = group();
    // Collerette carrée à 4 trous, col Ø 70, crépine perforée qui plonge dans la cuve (coupe A-A).
    g.add(box(0.1, 0.008, 0.1, 'zinc', { r: 0.008, pos: P(G.x, yC + 0.004, G.zin) }));
    g.add(at(lathe([[0.033, 0], [0.037, 0], [0.037, 0.04], [0.042, 0.045], [0.042, 0.055], [0.033, 0.055]], 'zinc', { seg: 32 }), P(G.x, yC + 0.008, G.zin)));
    g.add(at(S.shell(0.032, 0.03, 0.2, 'zinc', { seg: 28 }), P(G.x, yC - 0.1, G.zin)));
    const tr = [];
    for (let j = 0; j < 7; j++) for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + (j % 2) * 0.31;
      tr.push(at(cyl(0.004, 0.004, 'black', { axis: 'x', seg: 8 }), [Math.cos(a) * 0.0322, -0.03 - j * 0.024, Math.sin(a) * 0.0322], [0, -a, 0]));
    }
    g.add(at(merged(tr, 'black'), P(G.x, yC, G.zin)));
    g.add(at(cyl(0.032, 0.003, 'zinc'), P(G.x, yC - 0.2, G.zin)));
    api.part('6', g, [0.3, 0.3, 0.1], { labelAt: [G.x, yC + 0.03, Z(G.zin) + 0.05] });
    api.part('17', at(S.torus(0.04, 0.003, 'rubber'), P(G.x, yC + 0.0015, G.zin)), [0.3, 0.24, 0.1]);
  }
  {
    // Bouchon de remplissage 1001294 : chapeau à jupe moletée et anse ovale (détail B), chaînette.
    const g = group();
    g.add(at(lathe([[0, 0], [0.046, 0], [0.048, 0.004], [0.048, 0.022], [0.044, 0.026], [0.03, 0.03], [0, 0.032]], 'blackCast', { seg: 36 }), P(G.x, yC + 0.063, G.zin)));
    const mol = [];
    for (let k = 0; k < 24; k++) { const a = (k / 24) * Math.PI * 2; mol.push(at(box(0.004, 0.016, 0.004, 'blackCast'), [Math.cos(a) * 0.048, 0.012, Math.sin(a) * 0.048], [0, -a, 0])); }
    g.add(at(merged(mol, 'blackCast'), P(G.x, yC + 0.063, G.zin)));
    g.add(at(S.torus(0.024, 0.0045, 'blackCast', { axis: 'x' }), P(G.x, yC + 0.112, G.zin), [0, 0, 0], [1, 0.75, 1.4]));
    api.part('5', g, [0.3, 0.5, 0.1]);
  }
  // 11 / 12 — vis 5/16 NC × 3/4 (×4) et rondelles Grower (×4) de la collerette de la goulotte.
  for (const [dx, dz] of [[-0.038, -0.038], [0.038, -0.038], [-0.038, 0.038], [0.038, 0.038]]) {
    const p = P(G.x + dx, yC + 0.008, G.zin + dz);
    api.part('12', at(ring(I(0.29), I(0.17), I(0.078), 'zinc'), [p[0], p[1] + I(0.039), p[2]]), [0.3, 0.4, 0.1]);
    api.part('11', bolt(I(0.3125), I(0.75), 'zinc', { pos: [p[0], p[1] + I(0.078), p[2]] }), [0.3, 0.46, 0.1]);
  }

  // ---------------------------------------------------------------- 7 — reniflard 1002912 : filtre cylindrique blanc sur tige
  api.part('7', group(
    at(cyl(0.008, 0.035, 'zinc'), P(B.x, yC + 0.037, B.zin)),
    at(S.nut(0.022, 0.012, 'zinc'), P(B.x, yC + 0.026, B.zin)),
    at(lathe([[0, 0], [0.04, 0], [0.045, 0.006], [0.045, 0.1], [0.04, 0.108], [0, 0.11]], 'white', { seg: 32 }), P(B.x, yC + 0.05, B.zin)),
    at(cyl(0.046, 0.006, 'lightGrey'), P(B.x, yC + 0.12, B.zin)),
  ), [0, 0.4, 0]);

  // ---------------------------------------------------------------- 16 — raccord 2082-6 dans le bloc carré
  api.part('16', at(S.fitting(I(0.375), 0.04, 'zinc'), P(Q.x, yC + 0.045 + 0.026, Q.zin)), [0, 0.3, 0]);

  // ---------------------------------------------------------------- 8 — voyants de niveau 1009055 (×2), face extérieure
  for (const y of [0.52, 0.39]) {
    const g = group(
      at(S.nut(0.036, 0.012, 'zinc', { axis: 'z' }), [0, 0, 0.006]),
      at(cyl(0.013, 0.004, 'glass', { axis: 'z' }), [0, 0, 0.013]),
      at(ring(0.016, 0.013, 0.004, 'zinc', { axis: 'z' }), [0, 0, 0.013]),
      at(cyl(0.0105, 0.001, 'safety', { axis: 'z' }), [0, -0.003, 0.0145]),
    );
    api.part('8', at(g, P(-0.27, y, 0.36)), [0, 0, 0.2]);
  }

  // ---------------------------------------------------------------- 13 / 14 / 15 — vis 3/8 × 1-1/2 (×13), écrous (×13), rondelles (×26)
  for (const [x, zin] of visC) {
    const p = P(x, yC, zin);
    api.part('15', at(S.washer(I(0.41), I(0.2), I(0.065), 'zinc'), [p[0], p[1] + I(0.0325), p[2]]), [0, 0.3, 0]);
    api.part('13', bolt(I(0.375), I(1.5), 'zinc', { pos: [p[0], p[1] + I(0.065), p[2]] }), [0, 0.42, 0]);
    const yb = H - t / 2;
    api.part('15', at(S.washer(I(0.41), I(0.2), I(0.065), 'zinc'), [p[0], yb - I(0.0325), p[2]]), [0, -0.15, 0]);
    api.part('14', nut(I(0.5625), I(0.36), 'zinc', { pos: [p[0], yb - I(0.065) - I(0.18), p[2]] }), [0, -0.22, 0]);
  }

  return { view: { dir: [0.8, 0.7, 1] } };
}
