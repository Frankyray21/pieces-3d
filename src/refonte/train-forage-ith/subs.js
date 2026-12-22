// Saver subs (manuel de la Cubex 5200, F18 n° 1) et casse-bits (photos F03, F04, F05).
import { THREE, relief, angles, meplat, anglesMeplat, entaille, femelle, API, piece, filet, M, PI, TAU } from './commun.js';
import * as S from '../../viewer/shapes.js';
import { BITS, rainures } from './bits.js';

const pan = (n, ap) => (a) => ap / Math.cos(((((a + PI / n) % (TAU / n)) + TAU / n) % (TAU / n)) - PI / n);
const anglesPans = (n) => Array.from({ length: n }, (_, k) => [0, 0.02, 0.3, 0.5, 0.7, 0.98].map((f) => ((k + 0.5 + f) * TAU) / n)).flat();

// Saver sub 2216208 (F18) : six pans à coins cassés, épaulement tourné, filet mâle fin et presque cylindrique (22 filets au
// dessin), entrée d'alésage conique. Le bout femelle API est dans les six pans. Proportions mesurées sur F18, échelle : sp.
export const SAVERS = [
  { api: '2-3-8', sp: 110, H: 110 },
  { api: '3-1-2', sp: 130, H: 130 },
];
export const saver = (i) => piece(`saver|${i}`, () => {
  const s = SAVERS[i], f = femelle(s.api), p = API[s.api], ap = s.sp / 2, rc = ap * 1.1, c = (e) => (a) => Math.min(pan(6, ap - e)(a), rc - e);
  const x1 = s.H * 0.45, x2 = s.H * 0.53, x4 = s.H, r = rc * 0.8, P = 1.25, ri = r * 0.86, xi = p.L + 9, rb = p.r0 - p.L / 12 - 0.2;
  const dC = Math.acos(ap / rc), A = Array.from({ length: 6 }, (_, k) => [-dC, -dC / 2, 0, dC / 2, dC].map((d) => (k * TAU) / 6 + d)).flat();
  return [
    relief([f.contour.at(-1), [0, c(3)], [0.8, c(1)], [2.5, c(0)], [x1, c(0)], [x1, rc - 0.6]], angles(72, A), 'saver'),
    relief([[x1, rc - 0.8], [x1 + 0.8, rc], [x2 - 2, rc], [x2, rc - 2], [x2, r - P - 0.6], [x2 + 2.5, r - P - 0.6], [x2 + 3.5, r - P - 0.2], [x4 - 3, r - P - 0.5], [x4 - 0.8, r - P - 1], [x4, r - P - 1.8], [x4, ri], [x4 - 1, ri - 0.8], [xi, rb + 1], [xi - 2, rb], [p.L + 2, rb]], angles(72), 'saver'),
    filet(x2 + 3, x4 - 2, r, { pas: (x4 - x2 - 5) / 22, prof: P, cone: -1 / 64, forme: 'v', m: M('filet'), seg: 56 }),
    relief([[p.L + 2, rb], ...f.contour.slice(2)], angles(40), 'alesage', { creux: true }),
    f.filet(),
  ];
}, { graisse: 0.12 });

export const CASSES = [{ bit: 3, oct: 204 }, { bit: 4, oct: 217 }, { bit: 5, oct: 255 }, { bit: 6, oct: 306 }];
export const casseBit = (i) => piece(`casse|${i}`, () => {
  const c = CASSES[i], b = BITS[c.bit], ap = c.oct / 2, Rf = 69.85, Hf = 170, H = 265, o = (e) => pan(8, ap - e), rp = b.d / 2 + 4.5, fd = H - 72, a0 = PI * 0.8, out = [];
  // fût : méplats de prise sous la cuvette
  out.push(relief([[0, 0], [0, Rf - 4], [4, Rf], ...entaille(Hf * 0.45, Hf - 14, Rf, 61, a0, 7), [Hf + 2, Rf]], angles(64, anglesMeplat(Rf, 61, a0, 7)), 'fut'));
  // cordon de soudure sous la cuvette
  const vag = (r) => (a) => r + 0.7 * Math.sin(a * 46) + 0.4 * Math.sin(a * 17);
  out.push(relief([[Hf - 9, Rf - 0.5], [Hf - 7, vag(Rf + 2.4)], [Hf - 2.5, vag(Rf + 7)], [Hf, Rf + 9]], angles(230), 'fut', { vif: 0.6 }));
  // cuvette octogonale forgée : coins arrondis, flancs bosselés, bord fondu, boue tassée au fond (F03)
  const oct = (e) => (a) => { const u = pan(8, ap - e)(a), v = (ap - e) * 1.064, k = ap * 0.03, q = Math.max(0, k - Math.abs(u - v)); return Math.min(u, v) - (q * q) / (4 * k); };
  const bos = (x, a) => 0.45 * Math.sin(5 * a + x / 13 + i) + 0.4 * Math.sin(9 * a - x / 9 + 1) + 0.3 * Math.sin(15 * a + x / 6 + 2 * i);
  const flanc = (x, e, k = 1) => [x, (a) => oct(e)(a) + k * bos(x, a)], dedans = (x, r, k = 1) => [x, (a) => r - 0.6 * k * bos(x, a + 1)];
  const bord = (e, h, k = 1) => [(a) => H - h + 0.7 * bos(3, a), (a) => oct(e)(a) + k * bos(H, a)];
  const lie = (r, h) => [(a) => fd + h + 0.9 * bos(r * 3, a) * Math.min(1, r / 20), r];
  out.push(relief([[Hf, Rf - 1], flanc(Hf, 11, 0.4), flanc(Hf + 1.4, 6, 0.7), flanc(Hf + 4.5, 2), flanc(Hf + 9, 0.2), ...[20, 34, 48, 62, 74].map((x) => flanc(Hf + x, 0)), flanc(H - 11, 0.4), bord(2, 6), bord(5, 2.4), bord(9.5, 0.2),
    [(a) => H + 0.7 * bos(3, a), (a) => (rp + 9 + oct(9.5)(a)) / 2], [(a) => H - 0.3 + 0.7 * bos(3, a), rp + 7], [(a) => H - 2 + 0.6 * bos(3, a), rp + 3], [(a) => H - 5.5 + 0.4 * bos(3, a), rp + 0.8], dedans(H - 11, rp, 0.6), dedans(H - 26, rp), dedans(H - 42, rp), dedans(fd + 16, rp - 1), dedans(fd + 8, rp - 4), lie(rp - 11, 3.4), lie(rp * 0.72, 2), lie(rp * 0.45, 1.2), lie(rp * 0.2, 1.8), [fd + 2, 0]], angles(72, anglesPans(8)), 'casse', { creux: true, vif: 0.55 }));
  // quatre ergots, à 90°, qui prennent les rainures principales du bit
  const g = rainures(b)[0], w = (2 * g.k * g.fond) / (1 - g.k), ri = g.fond + 2.5, l = rp + 3 - ri, h = 40;
  for (let k = 0; k < 4; k++) {
    const e = S.box(h, l, w * 0.72, M('casse'), { r: Math.min(8, l * 0.4, w * 0.3) }), p = new THREE.Group();
    e.position.set(fd + h / 2 - 1, ri + l / 2, 0); p.add(e); p.rotation.x = (k * PI) / 2; out.push(p);
  }
  return out;
}, { rouille: [0.6, 0.9, 0.7, 1][i] });
