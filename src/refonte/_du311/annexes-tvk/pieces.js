// Petites pièces communes de la famille : raccords NPT et JIC, brides fendues, colliers à boulon en T, tôles pliées en U.
import { S, THREE, V, G, T, PI, rad, fondre, tz, ty, versAxe, tuyau, arc, rr } from '../outils.js';
import { prise } from '../../_commun/raccords.js';

export { prise };
/** Pose un objet bâti le long de +Y : origine en p, axe selon d. */
export function vers(p, d, ...o) { const g = G(...o); versAxe(p, d).decompose(g.position, g.quaternion, g.scale); return G(g); }
export const plus = (p, d, k) => { const a = V(p), b = V(d).normalize(); return [a.x + b.x * k, a.y + b.y * k, a.z + b.z * k]; };
const cyl = (r, y0, y1, m, seg = 18) => S.lathe([[0, y0], [r * 0.92, y0], [r, y0 + r * 0.08], [r, y1 - r * 0.08], [r * 0.92, y1], [0, y1]], m, { seg });
export const cylY = cyl;
/** Six-pans chanfreiné, de y0 à y1 (surplat s). */
/** Vue d'ensemble (facettes réduites) : six-pans plein, sans le trou que l'on ne voit pas ; quatre fois plus vite que l'écrou percé. */
const reduit = () => { const q = S.setQuality(1); S.setQuality(q); return q < 1; };
const six6 = (s, h, m) => (reduit() ? S.lathe([[0, -h / 2], [s * 0.5, -h / 2], [s * 0.577, -h * 0.4], [s * 0.577, h * 0.4], [s * 0.5, h / 2], [0, h / 2]], m, { seg: 6 }) : S.nut(s, h, m));
export const hexa = (s, y0, y1, m = 'zinc') => G(T(six6(s, y1 - y0, m), [0, (y0 + y1) / 2, 0]));
/** Bout mâle JIC 37° : filet puis cône percé. */
export const maleJic = (r, y, m = 'zinc') => S.lathe([[0, y], [r * 0.9, y], [r, y + r * 0.2], [r, y + r * 1.15], [r * 0.86, y + r * 1.25], [r * 0.52, y + r * 1.95], [r * 0.36, y + r * 1.95], [r * 0.36, y + r * 1.2], [0, y + r * 1.2]], m, { seg: 18 });
export const J6 = 0.00714; // rayon du filet JIC -06 (9/16 po)
/** Adaptateur droit NPT-JIC posé en p, sortie d : { o, q } (q : portée de l'écrou du boyau). */
export function droitJ(p, d, r = J6, rn = 0.0067, m = 'zinc') {
  return { o: vers(p, d, cyl(rn, -r * 1.2, r * 0.3, m), hexa(r * 2.45, r * 0.2, r * 1.3, m), maleJic(r, r * 1.3, m)), q: prise(plus(p, d, r * 1.35), d) };
}
/** Coude forgé posé en p, entrée d, sortie s : corps, six-pans d'entrée, bout JIC. */
export function coudeJ(p, d, s, r = J6, { a = r * 2.5, b = r * 2.2, femelle = false, m = 'zinc' } = {}) {
  const c = plus(p, d, a), e = plus(c, s, b);
  const o = G(
    vers(p, d, cyl(r * 0.95, -r * 1.1, a * 0.5, m), femelle ? hexa(r * 2.7, 0, r * 1.5, m) : hexa(r * 2.3, r * 0.2, r * 0.9, m)),
    tuyau([plus(p, d, r * 0.5), c, e], r * 1.12, m, { rc: r * 0.9, radial: 14 }),
    vers(e, s, hexa(r * 2.35, -r * 0.5, 0.0002, m), maleJic(r, 0, m)));
  return { o, q: prise(e, s) };
}
/** Bride fendue (deux demi-brides, quatre vis) ; repère : +Y vers le tuyau, face d'appui en y = 0, grand entraxe selon X. */
export function brideFendue(P, A, B, { t = 0.022, vis = 0.0127, L = 0.04 } = {}) {
  const w = B / 2 + vis * 1.05, l = A / 2 + vis * 1.05, j = 0.0012;
  const demi = (s) => {
    const c = [[-l, s * j], [-P, s * j]];
    for (let i = 1; i < 14; i++) { const a = PI - (PI * i) / 14; c.push([Math.cos(a) * P, s * Math.max(j, Math.sin(a) * P)]); }
    c.push([P, s * j], [l, s * j], [l, s * (w - vis * 0.7)], [l - vis * 0.7, s * w], [P * 0.95, s * (w + vis * 0.12)], [P * 0.5, s * Math.max(w * 1.02, P * 1.22)], [-P * 0.5, s * Math.max(w * 1.02, P * 1.22)], [-P * 0.95, s * (w + vis * 0.12)], [-l + vis * 0.7, s * w], [-l, s * (w - vis * 0.7)]);
    return ty(s > 0 ? c : c.reverse(), t, 'darkSteel', { y: 0.003 + t / 2 });
  };
  const v = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * A / 2, 0.003 + t, b * B / 2]);
  return G(demi(1), demi(-1), S.boltSet(v, vis, L, 'zinc', { axis: 'y' }));
}
/** Tête de tube à collet pour bride fendue, le long de +Y : collet, col ; face en y = 0. */
export const collet = (r, P, m = 'zinc') => S.lathe([[r * 0.8, 0], [P * 0.97, 0], [P * 0.99, 0.0015], [P * 0.99, 0.011], [P * 0.94, 0.0125], [r * 1.14, 0.0135], [r * 1.04, 0.02], [r, 0.034], [r * 0.86, 0.034], [r * 0.86, 0.004], [r * 0.8, 0]], m, { seg: 30 });
/** Collier à boulon en T autour d'un axe Y, au rayon r, boulon vers +X. */
export function collierT(r, h = 0.019) {
  const g = G(S.shell(r + 0.0014, r - 0.0004, h, 'inox', { seg: 34 }));
  for (const s of [-1, 1]) g.add(T(S.box(0.014, h * 0.94, 0.0025, 'inox', { r: 0.001 }), [r + 0.006, 0, s * 0.0085]), T(S.cyl(0.0042, h * 0.96, 'inox', { seg: 12 }), [r + 0.0105, 0, s * 0.0105]));
  g.add(T(S.cyl(0.0032, 0.05, 'zinc', { axis: 'z', seg: 10 }), [r + 0.0105, 0, 0.007]), T(S.nut(0.0105, 0.008, 'zinc', { axis: 'z' }), [r + 0.0105, 0, 0.0195]));
  return g;
}
/** Bout cannelé pour boyau, le long de +Y : y0 (tube) à y1 (bout). */
export function cannelure(r, y0, y1, m = 'zinc') {
  const p = [[r * 0.84, y0], [r * 0.95, y0]], n = 4, e = (y1 - y0) / (n + 0.4);
  for (let i = 0; i < n; i++) p.push([r * 0.95, y0 + e * i + 0.001], [r * 1.0, y0 + e * i + 0.002], [r * 0.95, y0 + e * (i + 1)]);
  p.push([r * 0.92, y1], [r * 0.82, y1], [r * 0.84, y0]);
  return S.lathe(p, m, { seg: 24 });
}
/** Tôle pliée en U renversé : dessus et deux joues ; repère X large, Z profond, plis arrondis. */
export function capotU(L, H, D, t, m, rp = 0.02, { Hb = H } = {}) {
  const n = 6, ext = [[-L / 2, -H], ...arc(-L / 2 + rp, -rp, rp, 180, 90, n), ...arc(L / 2 - rp, -rp, rp, 90, 0, n), [L / 2, -Hb]];
  const ri = rp - t, int = [[L / 2 - t, -Hb], ...arc(L / 2 - rp, -rp, ri, 0, 90, n), ...arc(-L / 2 + rp, -rp, ri, 90, 180, n), [-L / 2 + t, -H]];
  return tz([...ext, ...int].reverse(), D, m);
}
/** Forme fondue : sections carrées à coins arrondis [y, demi-largeur x, demi-largeur z, rondeur 0 à 1], peau lisse, bouts fermés. */
export function fonte(sections, m, n = 48) {
  const pos = [], idx = [], N = sections.length;
  for (const [y, a, b, k] of sections) for (let i = 0; i < n; i++) {
    const t = (i / n) * 2 * PI, c = Math.cos(t), s = Math.sin(t), p = 2 + (1 - k) * 8, q = Math.pow(Math.pow(Math.abs(c), p) + Math.pow(Math.abs(s), p), -1 / p);
    pos.push(c * q * a, y, s * q * b);
  }
  for (let j = 0; j < N - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + ((i + 1) % n), c = a + n, d = b + n; idx.push(a, b, c, b, d, c); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const o = S.box(0.001, 0.001, 0.001, m); return new THREE.Mesh(g, o.material || o.children[0].material);
}
export { S, THREE, V, G, T, PI, rad, fondre, tz, ty, rr, arc, tuyau };
