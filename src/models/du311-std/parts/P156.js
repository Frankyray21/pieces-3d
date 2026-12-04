// P156 — MCP « ASSY, MCP - 6' FEED » CX036216 rév. 1 (page 156,
// isométrique). Plaque de liaison du mât (2, P160) vissée sur la bride de
// sortie de l'actionneur rotatif ; vérin d'extension de l'avance (1, P158)
// couché sur sa face avant entre les barres de guidage du cadre du
// carrousel : œil de tige dans la chape du bout bas rétréci de la plaque
// (P160) ; fond-bloc et valves d'équilibrage au-delà du bout large, œil de
// fond dans le support du haut du cadre du carrousel (P098 rep. 5, EYE_TOP,
// à l'opposé des déflecteurs bas 7 et 8, p. 98). Le support suit l'avance :
// le vérin raccourcit quand l'avance sort (Feed Extend, pied du mât vers le
// sol) et s'allonge quand elle rentre. Coudes 90° ORB → JIC (3) sur les
// orifices des faces latérales du fond-bloc (faces des valves d'équilibrage)
// et coude 45° à écrou tournant (4) vissé sur le nez de l'un d'eux.
// Repère : celui du MCP simplifié de ../slide.js (inchangé, P010 le pose sur
// l'actionneur) : plaque dans le plan XY centrée à l'origine, longueur selon
// Y (haut du mât vers +Y), face avant (vers le mât) selon +Z, face arrière à
// z = −MCP.t / 2 ; barres de guidage à x = ±0.265. Vérin d'axe (x = 0,
// z = 0.115) : œil de tige en y = −0.93 (chape de P160), œil de fond à la
// chape du cadre, avance au repos (≈ +1.08) : entraxe ≈ 2.01 m + extension
// de l'avance ; fermé à 1.759 m (extension −0.251 m), sorti de 0.991 m à
// l'extension +0.74 m (39 po, p. 175), dans la course de 1.372 m.
// Encombrement ≈ 0.73 × 2.2 × 0.24 m.
// Simulation : vérin détaillé « mcp » (œil de fond, fût et fond-bloc sur
// « ext » avec le cadre, œil de tige sur « roll » avec la plaque) ; coudes du
// fond-bloc sur « ext ».
import { body, ramDetailed } from '../layout.js';
import { IN, u, frame, jicElbow, hexPrism, L, SLIDE } from './_slide.js';
import { P160G } from './P160.js';
import { CYL158 } from './P158.js';
import { EYE_TOP } from './P098.js';
import { FEED_POS } from '../machine.js';

const ROD_Y = P160G.clevis.y; // œil de tige : chape du bout bas rétréci de la plaque (p. 156 et 160)
// Œil de fond : support du haut du cadre du carrousel, avance au repos (P098 rep. 5, p. 98 ; repère du MCP).
const CAP_Y = EYE_TOP[1] + FEED_POS.y - SLIDE.rot.y;

export default function P156(api) {
  const { THREE, S } = api;
  const { group, at, merged } = S;
  const P = (ref, obj, e) => api.part(ref, obj, e);
  const { z: ZC } = P160G.clevis;
  const L0 = CAP_Y - ROD_Y;
  const ext = L0 - CYL158.retracted;

  // 2 — plaque de liaison du mât (même repère)
  P('2', api.sub('P160'), [0, 0, -0.35]);

  // 1 — vérin d'extension, fond-bloc en haut : axe vers −Y (du fond vers la tige), axes des œils selon X, tube
  // d'huile vers l'avant (+Z)
  const cylObj = frame(THREE, api.sub('P158', { ext }), [0, CAP_Y, ZC], [0, -1, 0], [0, 0, 1], [-1, 0, 0]);
  P('1', ramDetailed('mcp', 'ext', 'roll', cylObj, { rear: [0, 0, 0], rod: [L0, 0, 0], stroke: CYL158.stroke, closed: CYL158.retracted }), [0, 0, 0.45]);

  // 3 — coudes 90° sur les orifices des faces latérales du fond-bloc (faces ±X des valves d'équilibrage) : queue
  // vissée dans la face, nez JIC vers le bas (vers la tige, le long du vérin)
  const E3 = { y: 0.62, nez: 0.62 + 0.62 * 0.562, x0: 0.562 }; // coude JIC -6 (jicElbow) : pied, axe et début du nez (po)
  for (const s of [-1, 1]) {
    const p = [s * u(2.25), CAP_Y - u(2.2), ZC + u(0.9)];
    const g = group(merged([hexPrism(S, THREE, 0.75, 0.3, 0, 0, 'zinc')], 'zinc'), at(jicElbow(S, THREE, 6), [0, u(E3.y), 0]));
    P('3', body('ext', frame(THREE, g, p, [0, -1, 0], [s, 0, 0], [0, 0, s])), [s * 0.12, 0, 0.3]);
  }
  // 4 — coude 45° à écrou tournant (SFJIC → MJIC, p. 156-157) vissé sur le nez JIC du coude 3 de la face +X : écrou
  // dans l'axe du nez, sortie inclinée de 45° vers l'extérieur et vers la tige
  {
    const p = [u(2.25 + E3.nez), CAP_Y - u(2.2 + E3.x0 + 0.04), ZC + u(0.9)];
    const el = group(
      merged([hexPrism(S, THREE, 0.875, 0.55, 0, 0.33, 'zinc'), L(S, [[0, 0.55], [0.3, 0.55], [0.3, 0.9], [0, 0.9]], 'zinc', 14)], 'zinc'),
      at(merged([L(S, [[0, 0], [0.3, 0], [0.3, 0.5], [0, 0.5]], 'zinc', 14), hexPrism(S, THREE, 0.75, 0.25, 0.5, 0, 'zinc'), L(S, [[0, 0.75], [0.23, 0.75], ...S.thread(0.281, 0.8, 1.15, { pitch: 0.06, maxTurns: 4, chamferBottom: false }), [0.2, 1.3], [0, 1.3]], 'zinc', 14)], 'zinc'), [0, u(0.85), 0], [0, 0, Math.PI / 4]),
    );
    P('4', body('ext', frame(THREE, el, p, [-1, 0, 0], [0, -1, 0], [0, 0, 1])), [0.15, -0.1, 0.3]);
  }
  void IN;
  return { view: { dir: [0.9, 0.5, 1.2] } };
}
