// P091 — Pompe 1013338 : arbre, bride auxiliaire et couvercle arrière (section 1013338-B, manuel 2011076, p. 66 et 67).
// Repère de la pompe (voir P093) : origine sur l'axe de l'arbre à la face d'appui de la bride, arbre = x (bout cannelé
// vers +x), y vers le haut, orifice de refoulement à +z.
// Couvercle arrière « CW » (rotation horaire) : bloc coulé de x = -0,188 à -0,26, plage de la commande dessus (quatre
// vis + passages), orifice de refoulement à bride (4 trous) à +z, orifice d'aspiration plus grand à -z, plage
// auxiliaire ronde à l'arrière avec son couvercle à deux vis (repère « TOP », dessin P087), oreille de levage dessous.
// Arbre : cannelé SAE C 1-1/4 po 14 dents (côté entraînement), portée du joint Ø 1-1/2 po, épaulement de roulement,
// cannelure du barillet, pivot arrière dans le couvercle (dessin) ; longueurs estimées à l'échelle de l'éclaté.
// Clapet anti-retour (pointeau 1 et ressort 2) et pion de centrage 6 sur la face avant du couvercle (côté glace).
// Hors tout de la section : x -0,275 → +0,065 ; 0,19 × 0,20 m.
import { inch } from '../dim.js';
import { PO } from './P093.js';

const I = inch;
const X0 = PO.xAr, X1 = PO.xCa; // faces avant et arrière du couvercle

/** Couvercle arrière coulé (forme aussi utilisée en secours par P087). */
export function couvercle(api) {
  const { S } = api;
  const { at, group, box, cyl, extrude, lathe } = S;
  const c = PO.cote, xm = (X0 + X1) / 2, L = X0 - X1;
  const g = group(box(L, 2 * c, 2 * c, 'blackCast', { r: 0.008, pos: [xm, 0, 0] }));
  // Plage de la commande sur le dessus : socle usiné, quatre taraudages et deux passages.
  g.add(box(0.055, 0.012, 0.13, 'blackCast', { r: 0.002, pos: [X1 + 0.03, c + 0.006, -0.005] }));
  // Orifice de refoulement à +z : plage carrée, quatre taraudages, alésage Ø 1 po.
  const plage = (z, s, w, h, rp) => {
    const p = extrude([[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]], 0.012, 'blackCast',
      { holes: [[0, 0, rp], [-w / 2 + 0.011, -h / 2 + 0.011, I(0.2)], [w / 2 - 0.011, -h / 2 + 0.011, I(0.2)], [w / 2 - 0.011, h / 2 - 0.011, I(0.2)], [-w / 2 + 0.011, h / 2 - 0.011, I(0.2)]], bevel: 0.001 });
    return at(p, [xm, -0.01, z + s * 0.006]);
  };
  g.add(plage(c, 1, 0.06, 0.075, I(0.5)));
  g.add(plage(-c, -1, 0.07, 0.1, I(0.8)));
  g.add(at(cyl(I(0.5) - 0.001, 0.004, 'black', { axis: 'z', seg: 24 }), [xm, -0.01, c + 0.011]));
  g.add(at(cyl(I(0.8) - 0.001, 0.004, 'black', { axis: 'z', seg: 24 }), [xm, -0.01, -c - 0.011]));
  // Plage auxiliaire ronde à l'arrière, couvercle bombé à deux vis marqué « TOP » (nervure).
  g.add(lathe([[0, X1 - 0.006], [0.058, X1 - 0.006], [0.06, X1], [0, X1]].map(([r, x]) => [r, x]), 'blackCast', { axis: 'x', seg: 48 }));
  g.add(lathe([[0, X1 - 0.022], [0.03, X1 - 0.022], [0.048, X1 - 0.012], [0.052, X1 - 0.006], [0, X1 - 0.006]], 'blackCast', { axis: 'x', seg: 48 }));
  for (const y of [0.05, -0.05]) {
    g.add(at(cyl(0.012, 0.01, 'blackCast', { axis: 'x', seg: 20 }), [X1 - 0.011, y, -y * 0.35]));
    g.add(S.bolt(I(0.375), I(0.75), 'zinc', { axis: '-x', pos: [X1 - 0.016, y, -y * 0.35] }));
  }
  g.add(box(0.003, 0.03, 0.006, 'blackCast', { pos: [X1 - 0.0235, 0.012, 0] }));
  // Bossage du limiteur de cylindrée (P095), en haut à -z.
  g.add(at(cyl(0.014, 0.012, 'blackCast', { axis: 'x', seg: 24 }), [X1 - 0.006, 0.055, -0.045]));
  return g;
}

export default function P091(api) {
  const { S } = api;
  const { at, group, lathe } = S;

  // 4 — couvercle arrière CW 1017389.
  api.part('4', couvercle(api), [-0.2, 0, 0]);

  // 3 — arbre 1017388 : cannelure d'entraînement, portée du joint, épaulement, cannelure du barillet, pivot arrière.
  {
    const r = I(0.625), p = [
      [0, X0 - 0.035], [0.011, X0 - 0.035], [0.012, X0 - 0.033], [0.012, X0 - 0.015], [0.017, X0 - 0.012], [0.017, -0.15], [0.019, -0.148], [0.019, -0.065],
      [0.0255, -0.062], [0.0255, -0.052], [0.022, -0.05], [0.022, -0.012], [0.0192, -0.01], [0.0192, 0.016], [0.0175, 0.018], [0.0175, 0.022], [r * 0.82, 0.024], [r * 0.82, 0.064], [r * 0.7, 0.066], [0, 0.066],
    ];
    const g = group(lathe(p, 'steel', { axis: 'x', seg: 36 }));
    g.add(at(S.gear(r * 0.86, r, 14, 0.04, 'steel', { axis: 'x' }), [0.045, 0, 0]));
    g.add(at(S.gear(0.019, 0.0215, 22, 0.035, 'steel', { axis: 'x' }), [-0.13, 0, 0]));
    g.add(at(S.ring(0.0262, 0.0228, 0.002, 'blackOxide', { axis: 'x' }), [-0.045, 0, 0]));
    api.part('3', g, [0.3, 0, 0]);
  }

  // 1 — pointeau du clapet 1017386 ; 2 — ressort 1017387 (logés dans la face avant du couvercle).
  const yc = -0.045, zc = 0.045;
  api.part('1', at(lathe([[0, X0 - 0.002], [0.0045, X0 - 0.002], [0.0055, X0 + 0.002], [0.0055, X0 + 0.008], [0, X0 + 0.01]], 'steel', { axis: 'x', seg: 20 }), [0, yc, zc]), [0.12, -0.03, 0.03]);
  api.part('2', at(S.spring(0.0035, 0.0006, 0.016, 6, 'steel', { axis: 'x' }), [X0 - 0.01, yc, zc]), [0.07, -0.03, 0.03]);
  // 6 — pion de centrage 1016962 de la glace (face avant du couvercle).
  api.part('6', at(S.cyl(0.003, 0.016, 'steel', { axis: 'x', seg: 12 }), [X0 + 0.002, 0.05, 0]), [0.12, 0.03, 0]);

  // 5 — vis CHC 1047390 (×4) du couvercle sur le carter, aux coins.
  for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
    api.part('5', S.bolt(I(0.5), 0.1, 'blackOxide', { axis: '-x', head: 'socket', pos: [X1, a * PO.vis, b * PO.vis] }), [-0.18, 0, 0]);
  }
  // 7 — patte de levage 1016963 sous le couvercle ; 8 — vis CHC 1016964.
  {
    const p = S.extrude([[-0.012, 0], [0.012, 0], [0.012, -0.03], [0, -0.042], [-0.012, -0.03]], 0.005, 'blackCast', { holes: [[0, -0.008, 0.0045], [0, -0.03, 0.006]], bevel: 0.0006 });
    api.part('7', group(at(p, [X1 + 0.02, -PO.cote + 0.008, -0.02], [0, Math.PI / 2, 0]), S.box(0.03, 0.005, 0.024, 'blackCast', { pos: [X1 + 0.035, -PO.cote - 0.0025, -0.02] })), [0, -0.1, -0.05]);
    api.part('8', S.bolt(I(0.3125), I(0.625), 'blackOxide', { axis: '-y', head: 'socket', pos: [X1 + 0.04, -PO.cote - 0.006, -0.02] }), [0, -0.16, -0.06]);
  }
  return { view: { dir: [-0.9, 0.6, 0.7] } };
}
