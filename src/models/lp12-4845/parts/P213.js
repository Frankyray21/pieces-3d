// P213 — Batteries 628-2747 (manuel 2011076, pages 188 et 189).
// Montage posé sur le porteur : repère du porteur (origine au sol sous l'axe d'articulation, x vers l'avant,
// z vers la droite), dans le haut du caisson avant GAUCHE du cadre motorisé (au-dessus du réservoir 628-2444, P143),
// sous le couvercle plat à lumières (photo ph26, étiquette « BATTERY DISCONNECT » juste derrière).
// Deux batteries 12 V à bornes à goujon 3/8-16 côte à côte selon x, posées sur un tapis de caoutchouc au fond
// du bac du caisson, tenues par la bride 626-2204 (P215) serrée par trois tiges filetées 3/8 po (écrou sous le
// fond du bac, rondelle et écrou freiné sur la bride) ; deux bandes de caoutchouc entre les batteries
// (coupe A-A de la page 188). Place relevée sur la vue de dessus de la page 188 (avant à droite, côté gauche de
// la machine en haut) : bac de x ≈ -0,92 à -0,46 et de z ≈ -0,96 à -0,56, coin avant extérieur coupé comme le
// caisson ; dessus des tiges sous le dessus du caisson (1,23). L'inclinaison de la coupe A-A n'est pas reprise.
// Batteries : format groupe 31 à goujons (330 × 173 × 240 mm, bac en polypropylène, six bouchons, deux bornes
// plomb à goujon et écrou) — dimensions du commerce ; câbles et cosses d'après la coupe A-A et le schéma usuel
// (liaison en série entre les deux batteries, un câble rouge et un câble noir qui sortent vers l'intérieur du
// cadre, vers +z) — estimés. Hors tout ≈ 0,46 (x) × 0,31 (y) × 0,51 (z) m, de y = 0,90 à 1,21.
// Le bac (fond plié du caisson, pièce du cadre 628-2438) est dessiné pour situer le montage (sans repère).
import { inch } from '../dim.js';
import { sousOu } from '../outils.js';
import { BRIDE } from './P215.js';

// Bac reculé de 0,16 m (x de -1,08 à -0,62) : il tombe ainsi dans le puits sec du caisson 628-2444 (P145), derrière le
// compartiment d'huile du pan coupé, comme sur la vue en plan (batteries dans la moitié arrière du caisson).
export const BATT = { x: -0.85, z: -0.76, fond: 0.93 };
/**
 * Câbles de sortie des batteries (− de la batterie arrière, + de la batterie avant), de la borne au-dessus du bord
 * intérieur du puits du caisson 628-2444 (P145 : paroi du puits à z = −0,552, dessus à 1,235) : départ horizontal
 * par une encoche du rabat du capot isolant (P079, ligne 4, rabat à z = −0,58), montée dans l'intervalle entre ce
 * rabat et la paroi, passage par-dessus le bord ; le câble de démarreur et le câble de masse (P079, ligne 5)
 * partent du bout. Le − longe l'intervalle vers l'avant jusque sous le coffre du capot de transmission (P047,
 * paroi arrière à x = −0,985) avant de monter.
 */
export const SORTIES = (() => {
  const W = 0.173, jeu = inch(1.45), yB = BATT.fond + 0.01 + 0.225 + 0.016;
  const xm = BATT.x - (W + jeu) / 2 - 0.05, xp = BATT.x + (W + jeu) / 2 + 0.05, zb = BATT.z + 0.13;
  return {
    '-': [[xm, yB + 0.004, zb + 0.045], [xm + 0.005, yB + 0.009, zb + 0.063], [xm + 0.03, yB + 0.031, zb + 0.064], [-0.95, 1.245, -0.563], [-0.945, 1.262, -0.535], [-0.94, 1.264, -0.49]],
    '+': [[xp, yB + 0.004, zb + 0.045], [xp, yB + 0.014, zb + 0.063], [xp - 0.001, 1.225, zb + 0.065], [xp - 0.002, 1.252, -0.55], [xp - 0.003, 1.264, -0.49]],
  };
})();
const SZ = -1; // côté extérieur de la machine (gauche) : liaison entre batteries de ce côté, sorties vers le cadre

export default function P213(api) {
  const { S } = api;
  const { at, group, box, cyl, lathe, merged } = S;
  const { x: XB, z: ZB, fond: YT } = BATT;
  const L = 0.33, W = 0.173, Hc = 0.225; // bac de batterie (z, x, y)
  const jeu = BRIDE.gouttiere; // espace entre les batteries (gouttière de la bride)
  const tapis = 0.01;
  const y0 = YT + tapis; // dessous des batteries
  const yH = y0 + Hc; // dessus des couvercles
  const xb = [XB - (W + jeu) / 2, XB + (W + jeu) / 2];
  const rTige = inch(0.1875);

  // Bac du caisson (situation, sans repère) : fond plié à rebords, trous des tiges.
  {
    // Contour en plan (x, z) : coin avant extérieur coupé parallèlement au pan coupé du caisson.
    const x0 = XB - 0.23, x1 = XB + 0.23, zi = ZB + 0.2, ze = ZB - 0.2;
    const contour = [[x0, ze], [x1 - 0.06, ze], [x1, ze + 0.07], [x1, zi], [x0, zi]];
    const bac = S.extrude(contour, 0.006, 'red', { holes: BRIDE.trous.map((dz) => [XB, ZB + dz, inch(0.22)]) });
    const g = group(S.at(bac, [0, YT - 0.003, 0], [Math.PI / 2, 0, 0]));
    g.add(box(0.006, 0.05, 0.4, 'red', { pos: [x0 + 0.003, YT + 0.022, ZB] }));
    g.add(box(0.006, 0.05, 0.33, 'red', { pos: [x1 - 0.003, YT + 0.022, ZB + 0.035] }));
    api.add(g);
  }

  // 2 — tapis de caoutchouc sous les batteries.
  api.part('2', box(0.42, tapis, 0.36, 'rubber', { r: 0.002, pos: [XB, YT + tapis / 2, ZB] }), [0, -0.12, 0]);

  // 1 — batteries 12 V (×2) : bac à rebord de pied, couvercle à gradin, six bouchons, bornes à goujon.
  // Bornes aux deux bouts (z) du côté extérieur de la paire ; la batterie avant est retournée : + arrière et − avant côte à côte du côté extérieur −z (liaison courte), sorties vers le cadre (+z).
  const bornes = [], batteries = [];
  xb.forEach((xc, i) => {
    const g = group();
    const corps = [];
    corps.push(box(W, Hc - 0.02, L, 'plastic', { r: 0.006, pos: [0, (Hc - 0.02) / 2, 0] }));
    corps.push(box(W + 0.008, 0.012, L + 0.008, 'plastic', { r: 0.003, pos: [0, 0.006, 0] })); // rebord de pied
    // Nervures verticales des cloisons de cellules (faces longues).
    for (let k = 1; k < 6; k++) for (const s of [-1, 1]) corps.push(box(0.004, Hc - 0.05, 0.006, 'plastic', { pos: [s * (W / 2 + 0.001), (Hc - 0.02) / 2, -L / 2 + (k * L) / 6] }));
    g.add(merged(corps, 'plastic'));
    // Couvercle thermosoudé (gris foncé) et gradin des bornes.
    g.add(box(W + 0.002, 0.02, L + 0.002, 'blackCast', { r: 0.004, pos: [0, Hc - 0.01, 0] }));
    // Six bouchons de cellule (deux rangées de trois), visibles par les fenêtres de la bride.
    const bouchons = [];
    for (const dx of [-0.035, 0.035]) for (const dz of [-0.04, 0, 0.04]) {
      bouchons.push(at(lathe([[0, 0], [0.013, 0], [0.013, 0.006], [0.011, 0.009], [0, 0.009]], 'grey', { seg: 16 }), [dx, Hc, dz]));
    }
    g.add(merged(bouchons, 'grey'));
    // Bornes plomb à goujon 3/8-16, écrou et rondelle.
    const sx = i === 0 ? -1 : 1; // côté des bornes (extérieur de la paire)
    for (const [sz, pol] of (i === 0 ? [[1, '+'], [-1, '-']] : [[1, '-'], [-1, '+']])) {
      const p = [sx * 0.05, Hc, sz * SZ * 0.13];
      g.add(at(lathe([[0, 0], [0.016, 0], [0.014, 0.012], [0.011, 0.016], [0, 0.016]], 'castIron', { seg: 20 }), p));
      g.add(at(cyl(inch(0.1875), 0.03, 'zinc', { seg: 12 }), [p[0], Hc + 0.03, p[2]]));
      g.add(box(0.012, 0.0015, 0.004, pol === '+' ? 'lampRed' : 'black', { pos: [p[0] + 0.024 * -sx, Hc + 0.0008, p[2]] }));
      if (pol === '+') g.add(box(0.004, 0.0015, 0.012, 'lampRed', { pos: [p[0] + 0.024 * -sx, Hc + 0.0008, p[2]] }));
      bornes.push({ i, pol, pt: [xc + p[0], y0 + Hc + 0.016, ZB + p[2]] });
    }
    batteries.push(at(g, [xc, y0, ZB]));
  });

  // Cosses à œillet serrées sur les goujons (écrou), câbles : liaison en série, sortie + (rouge) et − (noir).
  const cosse = (p, dir) => {
    const a = Math.atan2(-dir[2], dir[0]);
    return at(group(
      S.washer(0.013, inch(0.2), 0.003, 'copper'),
      at(cyl(0.008, 0.035, 'copper', { axis: 'x', seg: 14 }), [0.028, 0.004, 0]),
      at(S.nut(inch(0.5625), inch(0.33), 'zinc'), [0, 0.008, 0]),
    ), [p[0], p[1] + 0.0015, p[2]], [0, a, 0]);
  };
  const B = (i, pol) => bornes.find((b) => b.i === i && b.pol === pol).pt;
  const yC = yH + 0.03;
  const cables = [[], []];
  // Liaison : + de la batterie arrière → − de la batterie avant (passe au-dessus de la bride).
  {
    const a = B(0, '+'), b = B(1, '-');
    cables[0].push(cosse(a, [1, 0, 0]));
    cables[1].push(cosse(b, [-1, 0, 0]));
    cables[0].push(S.tube([[a[0] + 0.045, a[1] + 0.004, a[2]], [a[0] + 0.07, yC, a[2] + SZ * 0.01], [XB, yC + 0.012, a[2] + SZ * 0.015], [b[0] - 0.07, yC, b[2] + SZ * 0.01], [b[0] - 0.045, b[1] + 0.004, b[2]]], 0.008, 'black', { seg: 40, radial: 12 }));
  }
  // Sorties : − de la batterie arrière (noir) et + de la batterie avant (rouge), vers le cadre (−z).
  {
    const a = B(0, '-'), b = B(1, '+');
    cables[0].push(cosse(a, [0, 0, -SZ]));
    cables[1].push(cosse(b, [0, 0, -SZ]));
    // (tracés : SORTIES, par-dessus la paroi du puits ; a et b sont les bornes de SORTIES)
    void a; void b;
    cables[0].push(S.tube(SORTIES['-'], 0.008, 'black', { seg: 32, radial: 12 }));
    cables[1].push(S.tube(SORTIES['+'], 0.008, 'lampRed', { seg: 32, radial: 12 }));
  }
  // Chaque batterie avec ses cosses et ses câbles (la liaison suit la batterie arrière).
  batteries.forEach((bt, i) => api.part('1', group(bt, ...cables[i]), [(i ? 1 : -1) * 0.25, 0.3, 0]));

  // 8 — bride 626-2204 posée sur les couvercles (gouttière entre les batteries).
  const yBride = yH + 0.003;
  const bride = sousOu(api, 'P215', () => group(box(BRIDE.L, BRIDE.t, BRIDE.l, 'red', { pos: [0, BRIDE.t / 2, 0] })));
  api.part('8', at(group(bride), [XB, yBride, ZB], [0, 0, 0]), [0, 0.3, 0]);

  // 3 / 4 / 5 / 6 — tiges filetées, rondelles, écrous freinés (sur la bride), écrous (sous le fond du bac).
  const yHaut = yBride + BRIDE.t;
  for (const dz of BRIDE.trous) {
    const z = ZB + dz;
    const y1 = yHaut + 0.03, yb = YT - 0.006 - 0.02;
    const tige = group(
      lathe([[0, yb], [rTige * 0.85, yb], [rTige, yb + 0.002], ...S.thread(rTige, yb + 0.002, y1 - 0.002, { pitch: 0.0016 }), [rTige * 0.85, y1], [0, y1]], 'zinc', { seg: 12 }),
    );
    api.part('3', at(tige, [XB, 0, z]), [0, 0.45, 0]);
    api.part('4', S.washer(inch(0.406), inch(0.203), inch(0.083), 'zinc', { pos: [XB, yHaut + inch(0.0415), z] }), [0, 0.36, 0]);
    const hn = inch(0.4);
    api.part('5', group(
      S.nut(inch(0.5625), hn * 0.7, 'zinc', { pos: [XB, yHaut + inch(0.083) + hn * 0.35, z] }),
      at(cyl(inch(0.26), hn * 0.3, 'black', { seg: 16 }), [XB, yHaut + inch(0.083) + hn * 0.85, z]),
    ), [0, 0.4, 0]);
    api.part('6', S.nut(inch(0.5625), inch(0.33), 'zinc', { pos: [XB, YT - 0.006 - inch(0.165), z] }), [0, -0.15, 0]);
  }

  // 7 — bandes de caoutchouc (×2) contre les faces intérieures des batteries, de part et d'autre des tiges.
  for (const s of [-1, 1]) {
    api.part('7', box(0.003, 0.15, 0.3, 'rubber', { pos: [XB + s * (jeu / 2 - 0.0015), y0 + 0.09, ZB] }), [s * 0.03, 0.35, 0]);
  }
  return { view: { dir: [0.8, 1, 1] } };
}
