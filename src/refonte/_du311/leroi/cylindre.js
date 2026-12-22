// P300 (= P452) : cylindre à ailettes. Origine : centre de la face d'appui sur le carter ; Y selon l'axe du cylindre.
import { conge } from '../outils.js';
import { S, PI, G, F, HC, fondre, tole, memo, poseur, visH, rond, PAPIER } from './commun.js';

const A = 0.083, B = 0.066, Y0 = 0.0008, Y1 = 0.0235;
export const TROUS = [[B, B], [-B, B], [-B, -B], [B, -B]];
const carre = conge([[A, A], [-A, A], [-A, -A], [A, -A]], 0.015, 4);
export const jointCylindre = () => memo('jCyl', () => tole('y', carre, Y0 / 2, Y0, PAPIER, [rond(0.0585, 40), ...TROUS.map((t) => [...t, 0.0073])]));

export function cylindre(e) {
  return memo(`cyl${e}`, () => {
    const o = [tole('y', carre, (Y0 + Y1) / 2, Y1 - Y0, F(), [rond(0.0508, 48), ...(e ? [] : TROUS.map((t) => [...t, 0.0073]))])];
    // jupe conique, fût et neuf ailettes amincies ; plan de culasse usiné ; alésage rodé
    const n = 9, pas = 0.0148, yh = HC - 0.0055, p = [[0.0508, Y1 - 0.004], [0.078, Y1 - 0.004], [0.074, Y1 + 0.006], [0.0668, Y1 + 0.022], [0.0645, Y1 + 0.03]];
    for (let i = 0; i < n - 1; i++) {
      const y = yh - (n - 1 - i) * pas, r = 0.0775 + 0.005 * Math.min(1, i / 5);
      p.push([0.0632, y - 0.0052], [0.0645, y - 0.003], [r - 0.0012, y - 0.0012], [r, y], [r - 0.0012, y + 0.0012], [0.0645, y + 0.003]);
    }
    p.push([0.0632, yh - 0.0052], [0.0645, yh - 0.004], [0.0825, yh - 0.003], [0.0835, yh - 0.002], [0.0835, HC - 0.0012], [0.0825, HC], [0.0508, HC]);
    o.push(S.lathe(p, F(), { seg: e ? 32 : 72 }));
    if (!e) o.push(S.lathe([[0.0508, HC + 0.0002], [0.0815, HC + 0.0002]], 'steel', { seg: 64 }));
    o.push(S.lathe([[0.0505, HC], [0.0505, -0.012], [0.0555, -0.012], [0.0555, 0.001]], 'steel', { seg: e ? 24 : 64 }));
    // nervures verticales du fût (devant et derrière) et huit goussets de la jupe
    for (const s of [-1, 1]) o.push(S.box(0.018, yh - Y1 - 0.024, 0.021, F(), { pos: [s * 0.069, (yh + Y1 + 0.026) / 2, 0], r: 0.003 }));
    for (let k = 0; k < 8; k++) {
      const a = PI / 8 + (k * PI) / 4, g = tole('z', [[0.06, Y1 - 0.001], [0.0865 - 0.003, Y1 - 0.001], [0.0835, Y1 + 0.002], [0.069, Y1 + 0.028], [0.06, Y1 + 0.028]], 0, 0.006, F());
      o.push(S.at(G(g), [0, 0, 0], [0, -a, 0]));
    }
    if (!e) for (const [x, z] of TROUS) o.push(S.at(S.washer(0.0135, 0.0075, 0.0006, 'steel'), [x, Y1 + 0.0002, z]));
    return o;
  });
}

export function P300(api, opts = {}) {
  const e = !!opts.ensemble, p = poseur(api, opts);
  p('2', cylindre(e), [0, 0.06, 0]);
  if (!e) p('3', jointCylindre, [0, -0.03, 0]);
  if (e) p('1', memo('visCyl', () => S.boltSet(TROUS.map(([x, z]) => [x, Y1, z]), 0.0127, 0.004, F(), { washer: false })), [0, 0.2, 0]);
  else TROUS.forEach(([x, z], i) => p('1', S.at(visH(0.0127, 0.04, F()), [x, Y1, z]), [0, 0.11, 0], i));
  return { view: {} };
}
