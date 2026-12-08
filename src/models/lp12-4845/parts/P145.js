// P145 — Réservoir hydraulique 628-2444 (manuel 2011076, pages 120 et 121) : réservoir d'huile de l'entraînement
// des roues (étiquette « HYDRAULIC WHEEL DRIVE OIL RESERVOIR » sur la photo), dans le caisson avant GAUCHE du cadre
// motorisé (dessin 628-2705 et photo du côté gauche de la MRI 4845).
// Différences avec 628-3848 (P157, caisson droit) : grande plaque d'appui pleine côté cadre (fenêtres d'allègement,
// fente oblongue des orifices d'aspiration et de retour en bas), trappe de visite ronde boulonnée par une seule vis
// centrale sur le pan coupé avant, indicateur de niveau sur ce même pan, reniflard sur le dessus ; ni filtre de
// retour ni goulotte de remplissage. Le caisson est aussi le logement des batteries 628-2747 (feuille P213 : vue de
// dessus, batteries dans la moitié arrière de ce caisson ; coupe A-A, bac suspendu en haut d'un puits profond à
// fond plat, orifice bas sur la paroi) : puits ouvert en haut, de l'arrière jusqu'à 0,24 m du nez, côté extérieur ;
// l'huile occupe la bande côté cadre (0,11 m) et l'avant (pan coupé, trappe, niveau, reniflard). Le couvercle à
// fentes posé sur le puits (photo) n'est ni dans 628-2444 ni dans 628-2705.
// Repère : origine au centre du fond de la cuve, x vers l'avant, y vers le haut, z vers la DROITE comme le porteur
// (la cuve s'étend vers -z, l'extérieur gauche ; plaque d'appui à z = +0,265, côté cadre).
// Cotes (estimées : dessin sans cote, proportions des vues, feuille P213 et caisson de P028) : caisson
// 0,74 × 0,53 × 0,86 m (h), pan coupé de 0,41 m portant la trappe Ø 0,34 m, puits des batteries 0,485 × 0,41 m
// (intérieur, de x = -0,355 à 0,13 et zin = 0,11 à 0,518, fond à 0,10 m), plaque d'appui 0,80 × 0,92 m, 8 encoches des vis 1/2 de 628-2705.
// Visserie aux cotes de la liste : 5/16 NC × 1-1/2 (2), 5/8 NC × 2-1/4 (1).
import { inch } from '../dim.js';
import { tole, toleXZ } from '../outils.js';

export const RES2444 = {
  zMil: 0.265, // demi-profondeur du caisson (plaque d'appui à zin = 0)
  H: 0.86,
  plaque: { x0: -0.4, x1: 0.4, y0: -0.02, y1: 0.9, t: 0.012 },
  // Encoches des 8 vis 1/2 (x, y) sur les bords de la plaque d'appui.
  trous: [[-0.383, 0.78], [-0.383, 0.7], [0.383, 0.78], [0.383, 0.7], [-0.3, -0.003], [-0.2, -0.003], [0.2, -0.003], [0.3, -0.003]],
  // Plan (x, zin) du caisson et du puits des batteries (ouvert en haut, fond à yPuits).
  plan: [[-0.37, 0], [0.37, 0], [0.37, 0.2], [0.13, 0.53], [-0.37, 0.53]],
  puits: [[-0.355, 0.11], [0.13, 0.11], [0.13, 0.512], [0.126, 0.518], [-0.355, 0.518]],
  yPuits: 0.1,
};

/** Forme de secours (pour P143) : caisson à pan coupé, plaque d'appui, trappe ronde, reniflard. */
export function reservoir2444Simple(api) {
  const { S } = api;
  const Z = (zin) => -(zin - RES2444.zMil);
  return S.group(
    toleXZ(api, RES2444.plan.map(([x, z]) => [x, Z(z)]), RES2444.H, RES2444.H / 2, 'red', [RES2444.puits.map(([x, z]) => [x, Z(z)])]),
    S.box(0.8, 0.92, 0.012, 'red', { pos: [0, 0.44, Z(-0.006)] }),
    S.at(S.cyl(0.17, 0.02, 'red', { axis: 'z' }), [0.25, 0.36, Z(0.365)], [0, Math.atan2(0.33, -0.24), 0]),
    S.at(S.cyl(0.045, 0.13, 'white', { axis: 'y' }), [0.3, RES2444.H + 0.12, Z(0.06)]),
  );
}

export default function P145(api) {
  const { S } = api;
  const { at, group, box, cyl, ring, lathe, bolt, nut, merged } = S;
  const I = inch;
  const { zMil, H, plaque: PL, trous } = RES2444;
  const Z = (zin) => -(zin - zMil);
  const P = (x, y, zin) => [x, y, Z(zin)];

  const plan = RES2444.plan;
  const puits = RES2444.puits.map(([x, z]) => [x, Z(z)]);
  // Pan coupé avant extérieur : de A (côté avant) à B (côté extérieur), normale sortante n, rotation θ autour de y.
  const A = plan[2], B = plan[3];
  const Lp = Math.hypot(B[0] - A[0], B[1] - A[1]);
  const th = Math.atan2(B[1] - A[1], B[0] - A[0]);
  const pan = (s, y, d = 0) => {
    const u = [(B[0] - A[0]) / Lp, (B[1] - A[1]) / Lp];
    const x = A[0] + u[0] * s, zin = A[1] + u[1] * s;
    const p = P(x, y, zin);
    return [p[0] + Math.sin(th) * d, p[1], p[2] + Math.cos(th) * d];
  };
  const sT = 0.2, yT = 0.36; // centre de la trappe sur le pan

  // ---------------------------------------------------------------- 1 — cuve soudée 628-2700
  {
    const g = group();
    const pl = plan.map(([x, z]) => [x, Z(z)]);
    // Caisson percé du puits des batteries (628-2747, coupe A-A : bac suspendu en haut d'un puits profond) :
    // l'huile occupe la bande côté cadre et l'avant (pan coupé, trappe, niveau).
    g.add(toleXZ(api, pl, H, H / 2, 'red', [puits]));
    // Tôle du dessus (ouverte sur le puits) et fond débordants de 10 mm, fond du puits, cordons de soudure.
    const deb = [[-0.38, 0], [0.38, 0], [0.38, 0.205], [0.135, 0.54], [-0.38, 0.54]].map(([x, z]) => [x, Z(z)]);
    g.add(toleXZ(api, deb, 0.01, H + 0.005, 'red', [puits]));
    g.add(toleXZ(api, deb, 0.01, 0.005, 'red'));
    g.add(toleXZ(api, puits, 0.01, RES2444.yPuits, 'red'));
    // Orifice bas du puits (coupe A-A : sortie du tube d'évent des batteries), sur la paroi extérieure.
    g.add(at(ring(0.03, 0.018, 0.012, 'red', { axis: 'z' }), P(-0.3, 0.17, 0.512)));
    const bord = pl.map(([x, z]) => [x, z]);
    g.add(S.weld([...bord, bord[0]].map(([x, z]) => [x, H - 0.002, z]), 0.006, 'red'));
    // Plaque d'appui côté cadre : fenêtres d'allègement, fente oblongue des orifices, 4 trous, 8 encoches.
    const { x0, x1, y0, y1 } = PL;
    const enc = trous.map(([x, y]) => [x, y, I(0.28)]);
    const fen = [S_rr(-0.3, 0.76, -0.02, 0.85, 0.03), S_rr(-0.36, 0.28, 0.38, 0.46, 0.03), S_rr(-0.27, 0.07, 0.3, 0.2, 0.065)];
    const contour = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    g.add(at(tole(api, contour, PL.t, 'red', [...enc, ...fen, [0.27, 0.79, 0.009], [0.31, 0.79, 0.009], [0.27, 0.83, 0.009], [0.31, 0.83, 0.009]]), [0, 0, Z(-PL.t / 2)]));
    // Orifices de la face côté cadre, visibles dans la fente : aspiration (bossage) et raccords de retour.
    const fac = Z(0);
    const ori = [[-0.06, 0.13, 0.024], [0.02, 0.11, 0.024], [0.1, 0.15, 0.016], [0.15, 0.15, 0.016], [0.1, 0.11, 0.016], [0.15, 0.11, 0.016], [0.2, 0.13, 0.011], [0.24, 0.15, 0.011], [0.24, 0.11, 0.011]];
    for (const [x, y, r] of ori) {
      g.add(at(ring(r * 1.5, r * 0.75, 0.012, 'red', { axis: 'z' }), [x, y, fac + 0.006]));
      g.add(at(S.fitting(r * 1.4, r * 3, 'zinc', { axis: 'z' }), [x, y, fac + 0.02]));
    }
    g.add(at(ring(0.045, 0.03, 0.012, 'red', { axis: 'z' }), [-0.17, 0.13, fac + 0.006]));
    // Pan coupé : bride soudée de la trappe (Ø 0,30 intérieur) et barrette intérieure de la chicane.
    g.add(at(ring(0.175, 0.15, 0.014, 'red', { axis: 'z', seg: 48 }), pan(sT, yT, 0.007), [0, th, 0]));
    g.add(at(cyl(0.15, 0.002, 'blackCast', { axis: 'z', seg: 48 }), pan(sT, yT, 0.001), [0, th, 0]));
    g.add(at(box(0.02, 0.28, 0.03, 'red'), pan(sT, yT, -0.03), [0, th, 0]));
    // Bossage du reniflard sur la tôle du dessus, coin avant côté cadre (photo : hors du puits des batteries).
    g.add(at(cyl(0.03, 0.03, 'red'), P(0.3, H + 0.025, 0.06)));
    api.part('1', g, [0, -0.35, 0], { labelAt: [-0.2, 0.45, Z(0.51)] });
  }

  // ---------------------------------------------------------------- 3 — trappe ronde 1001707 (joint noir) sur le pan coupé
  {
    const g = group(
      at(lathe([[0, 0], [0.17, 0], [0.17, 0.008], [0.16, 0.014], [0.05, 0.022], [0, 0.022]], 'red', { axis: 'z', seg: 56 }), [0, 0, 0.016]),
      at(S.torus(0.168, 0.007, 'rubber', { axis: 'z' }), [0, 0, 0.016]),
    );
    api.part('3', at(g, pan(sT, yT), [0, th, 0]), [0.35, 0, -0.35]);
  }
  // 8 — vis 5/8 NC × 2-1/4 au centre de la trappe.
  api.part('8', at(bolt(I(0.625), I(2.25), 'zinc', { axis: 'z', washer: true }), pan(sT, yT, 0.038), [0, th, 0]), [0.5, 0, -0.5]);
  // 4 — barrette de la chicane 1001708 : plat percé en son centre (taraudé 5/8) en travers de l'ouverture.
  api.part('4', at(group(box(0.26, 0.04, 0.012, 'zinc'), at(cyl(0.018, 0.02, 'zinc', { axis: 'z' }), [0, 0, 0.0])), pan(sT, yT, -0.012), [0, th, 0]), [0.25, 0, -0.25]);
  // 5 / 6 / 7 — vis 5/16 × 1-1/2 (×2), écrous Nylstop (×2), rondelles trempées (×2) aux bouts de la barrette.
  for (const dx of [-0.11, 0.11]) {
    const loc = (d) => { const c = pan(sT, yT, d); const u = [Math.cos(th), 0, -Math.sin(th)]; return [c[0] + u[0] * dx, c[1], c[2] + u[2] * dx]; };
    api.part('7', at(S.washer(I(0.34), I(0.17), I(0.065), 'zinc', { axis: 'z' }), loc(-0.004), [0, th, 0]), [0.2, 0, -0.2]);
    api.part('5', at(bolt(I(0.3125), I(1.5), 'zinc', { axis: 'z' }), loc(-0.002), [0, th, 0]), [0.3, 0.05, -0.3]);
    api.part('6', at(nut(I(0.5), I(0.31), 'zinc', { axis: 'z' }), loc(-0.06), [0, th, 0]), [0.1, -0.05, -0.1]);
  }

  // ---------------------------------------------------------------- 2 — indicateur de niveau 1002955 sur le pan coupé
  {
    const g = group(
      box(0.03, 0.15, 0.016, 'zinc', { r: 0.005, pos: [0, 0, 0.008] }),
      box(0.016, 0.11, 0.006, 'glass', { pos: [0, 0, 0.018] }),
      box(0.01, 0.06, 0.002, 'safety', { pos: [0, -0.02, 0.0215] }),
    );
    for (const y of [-0.06, 0.06]) g.add(at(S.nut(0.016, 0.008, 'zinc', { axis: 'z' }), [0, y, 0.02]));
    api.part('2', at(g, pan(0.045, 0.6), [0, th, 0]), [0.3, 0.05, -0.3]);
  }

  // ---------------------------------------------------------------- 9 — crépine d'aspiration 1802863 (orifice arrière, côté cadre)
  {
    const g = group();
    g.add(at(S.nut(0.06, 0.02, 'zinc', { axis: 'z' }), [0, 0, 0.012]));
    g.add(at(S.shell(0.04, 0.036, 0.085, 'zinc', { axis: 'z', seg: 28 }), [0, 0, -0.05]));
    const tr = [];
    for (let j = 0; j < 3; j++) for (let k = 0; k < 10; k++) {
      const a = (k / 10) * Math.PI * 2 + (j % 2) * 0.31;
      tr.push(at(box(0.006, 0.006, 0.006, 'black'), [Math.cos(a) * 0.0402, Math.sin(a) * 0.0402, -0.04 - j * 0.026]));
    }
    g.add(merged(tr, 'black'));
    g.add(at(cyl(0.04, 0.004, 'zinc', { axis: 'z' }), [0, 0, -0.094]));
    api.part('9', at(g, [-0.17, 0.13, Z(0)]), [0, 0, 0.35]);
  }

  // ---------------------------------------------------------------- 10 — filtre reniflard 1013417 (blanc, photo) sur son bossage
  api.part('10', group(
    at(cyl(0.01, 0.05, 'zinc'), P(0.3, H + 0.06, 0.06)),
    at(S.nut(0.026, 0.014, 'zinc'), P(0.3, H + 0.047, 0.06)),
    at(lathe([[0, 0], [0.042, 0], [0.047, 0.006], [0.047, 0.13], [0.042, 0.14], [0, 0.142]], 'white', { seg: 32 }), P(0.3, H + 0.075, 0.06)),
  ), [0, 0.4, 0]);

  return { view: { dir: [1, 0.55, -0.9] } };
}

/** Rectangle à coins arrondis [x0, y0, x1, y1], rayon r (contour). */
function S_rr(x0, y0, x1, y1, r) {
  const out = [];
  const c = [[x1 - r, y0 + r, -Math.PI / 2], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, Math.PI / 2], [x0 + r, y0 + r, Math.PI]];
  for (const [cx, cy, a0] of c) for (let k = 0; k <= 4; k++) { const a = a0 + (k / 4) * (Math.PI / 2); out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
  return out;
}
