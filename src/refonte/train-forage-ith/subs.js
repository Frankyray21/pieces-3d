// Saver subs (manuel de la Cubex 5200, F18 n° 1) et casse-bits (photos F03, F04, F05).
import { THREE, relief, angles, meplat, anglesMeplat, entaille, femelle, piece, filet, M, PI, TAU } from './commun.js';
import * as S from '../../viewer/shapes.js';
import { BITS, rainures } from './bits.js';

const pan = (n, ap) => (a) => ap / Math.cos(((((a + PI / n) % (TAU / n)) + TAU / n) % (TAU / n)) - PI / n);
const anglesPans = (n) => Array.from({ length: n }, (_, k) => [0, 0.02, 0.3, 0.5, 0.7, 0.98].map((f) => ((k + 0.5 + f) * TAU) / n)).flat();

export const SAVERS = [
  { api: '2-3-8', sp: 110, col: 72, Rb: 52, Rm: 46, H: 287 },
  { api: '3-1-2', sp: 130, col: 85, Rb: 64, Rm: 56, H: 306 },
];
export const saver = (i) => piece(`saver|${i}`, () => {
  const s = SAVERS[i], f = femelle(s.api), ap = s.sp / 2, c = pan(6, ap), rc = ap / Math.cos(PI / 6);
  const x1 = s.H * 0.36, x2 = x1 + 24, x3 = x2 + 72, x4 = s.H, P = 1.7;
  const ch = (e) => (a) => Math.min(c(a), rc - e);
  return [
    relief([f.contour.at(-1), [0, s.Rb - 2.5], [2.5, s.Rb], [x1 - 6, s.Rb], [x1 - 2, s.Rb + 2], [x1, s.Rb + 6], [x1, s.col - 3], [x1 + 3, s.col], [x2 - 3, s.col], [x2, s.col - 3], [x2, rc + 0.6]], angles(72), 'saver'),
    relief([[x2, rc + 0.6], [x2, c], [x3 - 6, c], [x3 - 3, ch(3)], [x3, ch(8.6)], [x3, s.Rm + 0.5]], angles(48, anglesPans(6)), 'saver'),
    relief([[x3, s.Rm + 0.5], [x3 + 1, s.Rm - P - 1], [x3 + 7, s.Rm - P - 1], [x3 + 8, s.Rm - P - 0.25], [x4 - 5, s.Rm - P - 0.25], [x4 - 1.5, s.Rm - P - 2], [x4, s.Rm - P - 4], [x4, s.Rm * 0.72], [x4 - 40, s.Rm * 0.5], [x4 - 41, f.contour[0][1]]], angles(64), 'saver'),
    filet(x3 + 7, x4 - 3, s.Rm, { pas: 4.2, prof: P, forme: 'v', m: M('filet'), seg: 56 }),
    relief([[x4 - 41, f.contour[0][1]], ...f.contour], angles(40), 'alesage', { creux: true }),
    f.filet(),
  ];
}, { graisse: 0.45 });

export const CASSES = [{ bit: 3, oct: 204 }, { bit: 4, oct: 217 }, { bit: 5, oct: 255 }, { bit: 6, oct: 306 }];
export const casseBit = (i) => piece(`casse|${i}`, () => {
  const c = CASSES[i], b = BITS[c.bit], ap = c.oct / 2, Rf = 69.85, Hf = 170, H = 265, o = (e) => pan(8, ap - e), rp = b.d / 2 + 4.5, fd = H - 72, a0 = PI * 0.8, out = [];
  // fût : méplats de prise sous la cuvette
  out.push(relief([[0, 0], [0, Rf - 4], [4, Rf], ...entaille(Hf * 0.45, Hf - 14, Rf, 61, a0, 7), [Hf + 2, Rf]], angles(64, anglesMeplat(Rf, 61, a0, 7)), 'fut'));
  // cordon de soudure sous la cuvette
  const vag = (r) => (a) => r + 0.7 * Math.sin(a * 46) + 0.4 * Math.sin(a * 17);
  out.push(relief([[Hf - 9, Rf - 0.5], [Hf - 7, vag(Rf + 2.4)], [Hf - 2.5, vag(Rf + 7)], [Hf, Rf + 9]], angles(230), 'fut', { vif: 0.6 }));
  // cuvette octogonale chanfreinée, poche ronde, fond en cuvette
  out.push(relief([[Hf, Rf - 1], [Hf, o(9)], [Hf + 2.5, o(4)], [Hf + 8, o(0)], [H - 9, o(0)], [H - 3, o(3)], [H, o(8)], [H, rp + 4], [H - 1.4, rp + 1.4], [H - 5, rp], [fd + 10, rp - 1.5], [fd + 3, rp - 4.5], [fd, rp - 12], [fd, 0]], angles(64, anglesPans(8)), 'casse', { creux: true }));
  // quatre ergots, à 90°, qui prennent les rainures principales du bit
  const g = rainures(b)[0], w = (2 * g.k * g.fond) / (1 - g.k), ri = g.fond + 2.5, l = rp + 3 - ri, h = 46;
  for (let k = 0; k < 4; k++) {
    const e = S.box(h, l, w * 0.72, M('casse'), { r: Math.min(5, l * 0.25) }), p = new THREE.Group();
    e.position.set(fd + h / 2 - 1, ri + l / 2, 0); p.add(e); p.rotation.x = (k * PI) / 2; out.push(p);
  }
  return out;
}, { graisse: 0.12 });
