// P012 — Jack de coin FA009 (page 12) : vérin stabilisateur (HB-014 à l'avant, HB-015 à l'arrière), sabot FA010 et
// les quatre boulons 3/4-10 × 2 1/4 qui tiennent sa bride sur le support de jack du châssis (P005 rep. 4 et 8).
// Repère local : origine sur l'axe du jack, au sol ; Y vers le haut. Jack rentré (transport) : dessous du sabot à
// JACK.yPied du sol. La bride carrée repose sur la plaque du support (dessus en JACK.yBride) ; têtes des vis sur la
// bride, rondelles et écrous sous la plaque du support (ordre de la vue éclatée p. 12).
// Cotes : _chassis.js (JACK) [mesure p. 12 et couverture] ; visserie 3/4-10 [manuel].
import { IN } from '../layout.js';
import { JACK } from './_chassis.js';
import { enJaune } from '../peinture.js';

export default enJaune(P012);
function P012(api) {
  const S = api.S;
  const { yBride: yb, bride: B, epBride: eb, entraxe: e, epSupport: es, rFut, top, rTige, yPied } = JACK;

  // 07-01 — Jack : fût au-dessus de la bride, bride carrée à 4 trous, fourreau de tige en dessous, bout percé.
  const yBas = yPied + 0.06;
  const jack = S.group(
    S.cyl(rFut, top - yb - eb, 'black', { pos: [0, (top + yb + eb) / 2, 0] }),
    S.cyl(rFut - 0.006, 0.012, 'black', { pos: [0, top + 0.004, 0] }),
    S.at(S.plate(B, B, eb, 'black', { r: 0.012, holes: [-1, 1].flatMap((i) => [-1, 1].map((k) => [i * e / 2, k * e / 2, 0.0105])) }), [0, yb + eb / 2, 0]),
    S.cyl(rTige, yb - yBas, 'steel', { pos: [0, (yb + yBas) / 2, 0] }),
    S.cyl(0.011, 2 * rTige + 0.004, 'darkSteel', { axis: 'z', pos: [0, yBas + 0.035, 0] }),
  );
  api.part('07-01', jack, [0, 0.1, 0]);

  // 07-02 — Sabot FA010 : semelle ronde, douille qui coiffe le bout du jack, quatre goussets.
  const sabot = [
    S.cyl(0.115, 0.012, 'yellow', { pos: [0, yPied + 0.006, 0] }),
    S.lathe([[0.02, yPied + 0.012], [0.1, yPied + 0.012], [0.085, yPied + 0.03], [rTige + 0.014, yPied + 0.04], [rTige + 0.014, yPied + 0.11],
      [rTige + 0.002, yPied + 0.11], [rTige + 0.002, yPied + 0.03], [0.02, yPied + 0.03], [0.02, yPied + 0.012]], 'yellow'),
  ];
  for (let k = 0; k < 4; k++) {
    const a = (k * Math.PI) / 2 + Math.PI / 4;
    const g = S.extrude([[rTige + 0.012, yPied + 0.012], [0.1, yPied + 0.012], [0.1, yPied + 0.02], [rTige + 0.012, yPied + 0.095]], 0.008, 'yellow');
    sabot.push(S.at(S.group(g), [0, 0, 0], [0, a, 0]));
  }
  api.part('07-02', S.group(sabot), [0, -0.2, 0]);

  // 07-03 à 07-05 — Boulons 3/4-10 × 2 1/4, rondelles plates et écrous.
  const d = 0.75 * IN;
  for (const i of [-1, 1]) for (const k of [-1, 1]) {
    const p = [i * e / 2, 0, k * e / 2];
    api.part('07-03', S.bolt(d, 2.25 * IN, 'zinc', { pos: [p[0], yb + eb, p[2]] }), [0, 0.24, 0], { noLabel: i + k !== 2 });
    api.part('07-04', S.washer(0.019, 0.0103, 0.0035, 'zinc', { pos: [p[0], yb - es - 0.00175, p[2]] }), [0, -0.05, 0], { noLabel: i + k !== 2 });
    api.part('07-05', S.nut(1.125 * IN, 0.0165, 'zinc', { pos: [p[0], yb - es - 0.0035 - 0.00825, p[2]] }), [0, -0.09, 0], { noLabel: i + k !== 2 });
  }
  return { view: { dir: [0.8, 0.5, 0.6] } };
}
