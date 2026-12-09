// P003 — Cadre avant 628-2450 « Frame Implement LP12 HDW MPV » (dessin Breaker Technology, 1 page, 3727,6 lb).
// Repère du cadre : origine sur l'axe des axes d'articulation, au niveau du dessus des longerons ; x vers l'avant,
// z vers la droite. Toutes les cotes en pouces (dessin), converties par I().
// Cotes du dessin : pions de centrage à 52-1/4 et 142-1/4 po (entraxe 90 po), écartement 33-1/2 po ; tôle
// transversale à 40 po ; axe des moteurs de roue à 102-1/16 po et 11,4 po sous le dessus ; flancs de 3/4 po,
// 38-3/8 po hors tout, rétrécis à 32-1/16 po au pare-chocs ; plaques de moteur de roue à 51-3/16 po hors tout ;
// hauteur 30-1/8 po en bout. Profondeurs des flancs relevées à l'échelle du dessin (≈ 6,74 px/po à 250 ppp).
import { IN } from '../dim.js';
import { bent } from '../outils.js';

const I = (v) => v * IN;
const P = (pts) => pts.map(([x, y]) => [I(x), I(y)]);

export default function P003(api) {
  const { S } = api;
  const { at, group, box, cyl, extrude, merged, ring } = S;
  const T = 0.75; // flancs 3/4 po
  const ZF = 38.375 / 2 - T / 2; // plan moyen des flancs
  const ZN = 12.5; // flancs au nez d'articulation (convergence en V)
  const XV = 40; // fin du V, tôle transversale

  // 2 / 3 — flancs droit et gauche : partie droite (40 → 146 po) et retour en V vers l'articulation.
  // Échancrure en arche au droit des moteurs de roue : l'arrière du moteur (frein Ø 234 mm, 0,235 m derrière sa bride)
  // traverse le plan des flancs (moteurs 1012933, pages 108 et 158 du manuel 2011076).
  const arche = [];
  for (let k = 0; k <= 12; k++) { const q = (k / 12) * Math.PI; arche.push([102.0625 + 5.6 * Math.cos(q), -11.4 + 5.6 * Math.sin(q)]); }
  const prof = P([[XV, 0], [146, 0], [146, -9.2], [123, -9.2], [118, -14.4], [107.6625, -14.4], ...arche, [96.4625, -14.4], [83, -14.4], [XV, -17.93]]);
  // passages de boyaux ; fentes des verrous de cassette (P203 : goupille et câble de l'épingle) au droit des pions
  const fente = (x) => { const r = I(0.3), pts = []; for (const [cx, cy, a0] of [[x + 1.7 - 0.3, -5.4 + 0.3, -Math.PI / 2], [x + 1.7 - 0.3, -1.0 - 0.3, 0], [x - 1.7 + 0.3, -1.0 - 0.3, Math.PI / 2], [x - 1.7 + 0.3, -5.4 + 0.3, Math.PI]]) for (let k = 0; k <= 4; k++) { const q = a0 + (k / 4) * (Math.PI / 2); pts.push([I(cx) + r * Math.cos(q), I(cy) + r * Math.sin(q)]); } return pts; };
  // Trou de passage du câble du capteur de vitesse du moteur de roue (P123, repère 6), juste au-dessus de l'arche.
  const trous = [[I(70), I(-7), I(2.2)], [I(132), I(-4.6), I(1.6)], [2.595, -0.12, 0.011], fente(52.25), fente(142.25)];
  const L = Math.hypot(XV - 5, ZF - ZN), a = Math.atan2(ZF - ZN, XV - 5);
  const profV = P([[0, 0], [L, 0], [L, -17.93], [0, -20.8]]);
  for (const [ref, s] of [['2', 1], ['3', -1]]) {
    const droit = at(extrude(prof, I(T), 'red', { holes: trous }), [0, 0, I(s * ZF)]);
    const v = at(extrude(profV, I(T), 'red'), [I(5), 0, I(s * ZN)], [0, s * -a, 0]);
    api.part(ref, group(droit, v), [0, 0, s * 0.35]);
  }

  // 1 — embase d'articulation (« rear frame base articulation ») : oreilles haute et basse percées pour les axes
  // d'articulation, âme verticale soudée au bout des flancs.
  const oreille = (y0, t) => {
    const pts = [];
    for (let k = 0; k <= 16; k++) { const q = Math.PI / 2 + (k / 16) * Math.PI; pts.push([6.5 * Math.cos(q), 6.5 * Math.sin(q)]); }
    pts.push([5.4, -ZN - 0.4], [5.4, ZN + 0.4]);
    // Alésage de la rotule 1000508 de l'axe d'articulation (Ø ext. 4-3/4 po, P197) et trou de la goupille de
    // verrouillage 626-1032 (P199) à côté de l'axe, en face de celui du nez du cadre motorisé.
    const o = extrude(P(pts), I(t), 'red', { holes: [[0, 0, I(2.375)], [-0.03, 0.13, 0.024]] });
    return at(o, [0, I(y0 + t / 2), 0], [Math.PI / 2, 0, 0]);
  };
  // Chapes des œils de tige des vérins de direction (P187, œil à x = 0,03 m, z = ±0,34 m, 0,06 m sous le dessus) :
  // deux plats de 3/4 po écartés de 1,6 po, soudés au dos de l'âme de l'embase (comptés avec l'embase, repère 1).
  const chapes = group();
  {
    const xo = 0.03, zo = 0.34, ro = 0.045, xw = I(4.2 - 1.2);
    for (const s of [-1, 1]) for (const yc of [-0.06 + I(0.8 + 0.375), -0.06 - I(0.8 + 0.375)]) {
      const pts = [[xw, zo + ro], [xo, zo + ro]];
      for (let k = 1; k < 10; k++) { const q = Math.PI / 2 + (k / 10) * Math.PI; pts.push([xo + ro * Math.cos(q), zo + ro * Math.sin(q)]); }
      pts.push([xo, zo - ro], [xw, zo - ro]);
      const pl = extrude(pts.map(([x, z]) => [x, -s * z]), I(0.75), 'red', { holes: [[xo, -s * zo, I(0.78)]] });
      chapes.add(at(pl, [0, yc, 0], [-Math.PI / 2, 0, 0]));
    }
  }

  api.part('1', group(
    chapes, oreille(6, 2.6), oreille(-19, 2.6),
    box(I(2.4), I(27.6), I(2 * ZN + 1.5), 'red', { pos: [I(4.2), I(-5.2), 0] }),
    // goussets entre oreilles et âme
    at(extrude(P([[0, 0], [3, 0], [3, 5], [0, 2]]), I(0.75), 'red'), [I(0.2), I(-16.4), I(-6)]),
    at(extrude(P([[0, 0], [3, 0], [3, 5], [0, 2]]), I(0.75), 'red'), [I(0.2), I(-16.4), I(6)]),
    at(extrude(P([[0, 0], [3, 0], [3, -5], [0, -2]]), I(0.75), 'red'), [I(0.2), I(6), I(-6)]),
    at(extrude(P([[0, 0], [3, 0], [3, -5], [0, -2]]), I(0.75), 'red'), [I(0.2), I(6), I(6)]),
  ), [-0.35, 0, 0]);

  // 4 — tôles transversales (×2) : à 40 po (cote du dessin) et devant les moteurs de roue.
  for (const x of [XV, 121]) {
    const h = x === XV ? 17.5 : 12;
    api.part('4', at(extrude(P([[-ZF + T / 2, 0], [ZF - T / 2, 0], [ZF - T / 2, -h], [-ZF + T / 2, -h]]), I(1), 'red',
      { holes: [[I(-8), I(-h / 2), I(2.5)], [I(8), I(-h / 2), I(2.5)]] }), [I(x), 0, 0], [0, Math.PI / 2, 0]), [0, 0.25, 0]);
  }

  // 5 — pare-chocs plié : retours en biais (38-3/8 → 32-1/16 po) et face avant, sur la hauteur du bout de cadre.
  const ligne = P([[146, 19.19 - T / 2], [165.5, 16.03 - T / 2], [165.5, -(16.03 - T / 2)], [146, -(19.19 - T / 2)]]);
  const pc = bent(api, ligne, I(T), I(14.4), 'red');
  api.part('5', at(pc, [0, I(-7.2), 0], [Math.PI / 2, 0, 0]), [0.35, 0, 0]);

  // 6 — support double de phares (plié) : bavette verticale sur le pare-chocs, deux découpes de phare.
  api.part('6', group(
    at(extrude(P([[-13, 0], [13, 0], [13, 6.5], [9, 8], [-9, 8], [-13, 6.5]]), I(0.375), 'red',
      { holes: [[I(-7), I(4.2), I(2.3)], [I(7), I(4.2), I(2.3)]] }), [I(165.2), 0, 0], [0, Math.PI / 2, 0]),
    box(I(3), I(0.375), I(26), 'red', { pos: [I(163.6), I(0.19), 0] }),
  ), [0.3, 0.15, 0]);

  // 7 — pions de centrage de la cassette (×4) : console soudée sur la face intérieure du flanc, pion à pointe conique.
  for (const x of [52.25, 142.25]) for (const s of [-1, 1]) {
    const z = s * 16.75;
    const pion = S.lathe(P([[0, 3.6], [0.5, 3.6], [1.25, 2.2], [1.25, 0.6], [1.6, 0.6], [1.6, 0], [0, 0]]), 'steel', { axis: 'y', seg: 24 });
    api.part('7', group(
      // console percée en travers pour le verrou de cassette 625-8217 (P203, axe à 1,6 po sous le dessus), fendue
      // par-dessous sur toute sa profondeur pour l'épingle et le câble
      at(extrude(P([[-2, -3], [-1.4, -3], [-1.4, -0.9], [1.4, -0.9], [1.4, -3], [2, -3], [2, 0], [-2, 0]]), I(3.44), 'red'), [I(x), 0, I(s * 16.72)]),
      at(pion, [I(x), 0, I(z)]),
    ), [0, 0.3, 0]);
  }

  // 8 — butées (×2) sur le dessus des flancs, derrière la cassette.
  for (const s of [-1, 1]) api.part('8', box(I(0.75), I(2.5), I(3), 'red', { pos: [I(47.5), I(1.25), I(s * ZF)] }), [0, 0.25, 0]);

  // 9 — plaques de rangement des verrous de cassette (×2), en saillie sur la face extérieure des flancs.
  for (const s of [-1, 1]) {
    api.part('9', at(extrude(P([[0, -2], [3.2, -2], [3.2, 2], [0, 2]]), I(0.5), 'red', { holes: [[I(1.9), 0, I(0.56)]] }),
      [I(60), I(-1.2), I(s * (ZF + T / 2))], [Math.PI / 2, 0, s > 0 ? Math.PI / 2 : -Math.PI / 2]), [0, 0, s * 0.25]);
  }

  // 10 / 11 / 12 — caisson des moteurs de roue : tôle de montage (dessus) et tôle de fond traversant les flancs,
  // patins d'appui des moteurs à 51-3/16 po hors tout, alésage centré sur l'axe à 102-1/16 po.
  const XM = 102.0625, YM = -11.4, X0 = 88, X1 = 116;
  const largeur = 51.1875 - 2 * 1.0;
  api.part('10', box(I(X1 - X0), I(0.75), I(largeur), 'red', { pos: [I(XM + (X0 + X1) / 2 - XM), I(-2.4), 0] }), [0, 0.2, 0]);
  api.part('11', box(I(X1 - X0), I(0.75), I(largeur), 'red', { pos: [I((X0 + X1) / 2), I(-21.4), 0] }), [0, -0.25, 0]);
  for (const s of [-1, 1]) {
    // Alésage Ø 280 mm pour l'arrière du moteur et dix trous Ø 22 sur Ø 366 mm (bride du moteur 1012933, vis M20).
    const holes = [[0, 0, 0.14]];
    for (let k = 0; k < 10; k++) { const q = Math.PI / 2 + ((k + 0.5) / 10) * Math.PI * 2; holes.push([0.183 * Math.cos(q), 0.183 * Math.sin(q), 0.011]); }
    const pad = extrude(P([[-14, -9.8], [14, -9.8], [14, 9], [-14, 9]]), I(1), 'red', { holes });
    api.part('12', at(pad, [I(XM), I(YM), I(s * (51.1875 / 2 - 0.5))]), [0, 0, s * 0.3]);
  }

  // 13 — cloison transversale percée pour les boyaux.
  api.part('13', at(extrude(P([[-ZF + T / 2, 0], [ZF - T / 2, 0], [ZF - T / 2, -14.4], [-ZF + T / 2, -14.4]]), I(0.5), 'red',
    { holes: [[I(-10), I(-6), I(2)], [I(-4), I(-6), I(2)], [I(4), I(-6), I(2)], [I(10), I(-6), I(2)], [0, I(-11), I(1.5)]] }),
  [I(62), 0, 0], [0, Math.PI / 2, 0]), [0, 0.3, 0]);

  // 14 — barres rondes de garde des boyaux (×6) entre les flancs en V, au-dessus du passage des boyaux.
  for (let k = 0; k < 6; k++) {
    const x = 9 + k * 5.4;
    const zi = ZN + ((ZF - ZN) * (x - 5)) / (XV - 5) - T / 2;
    api.part('14', S.rod([I(x), I(-0.6), I(-zi)], [I(x), I(-0.6), I(zi)], I(0.5), 'red'), [0, 0.2, 0]);
  }
  // 15 — barre ronde de garde longitudinale, sous les barres transversales.
  api.part('15', S.rod([I(7), I(-1.6), 0], [I(38), I(-1.6), 0], I(0.5), 'red'), [0, 0.15, 0]);

  // 16 — tôle de ventre (belly pan) entre les flancs, sous la cloison.
  api.part('16', box(I(83 - 62), I(0.5), I(2 * (ZF - T / 2)), 'red', { pos: [I((62 + 83) / 2), I(-14.15), 0] }), [0, -0.25, 0]);

  return { view: { dir: [0.9, 0.7, 1.1] } };
}
