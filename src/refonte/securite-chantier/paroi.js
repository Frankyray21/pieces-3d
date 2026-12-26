// Appuis de la vue d'ensemble : deux bouts de treillis fixés à la paroi par des boulons d'ancrage à plaque (PH1, PH3, PH6),
// un crochet de tige ronde comme ceux de PH1, un étrier de la même tige pour le harnais (forme supposée). Décor hors
// liste, sur un pan de roc à béton projeté qui s'efface vu de derrière. Repère d'un panneau, en pouces : X le long de la paroi, Y en haut, Z vers la galerie,
// 0 = axe des fils verticaux.
import * as THREE from 'three';
import { Lot, M, arrondi, boite, bruit, cyl, fbm, hasard, ecailles, hexa, metal, pan, PO, rampe, rect, surface, tole, tour, tuyau } from '../_racks/securite.js';

const MAILLE = 3.937, Y0 = 3.07, RF = 0.112, HAUT = 67.2;    // maille de 100 mm, à l'œil sur les photos
const rouille = () => { const m = surface('plaque-ancrage', 0x7d6a5b, 512, (u, v) => {
  // PH1 : plaques brun-gris, rouille terne sous la poussière de roc.
  const x = u * 9, y = v * 9, f = fbm(x * 0.8, y * 0.8, 5), g = bruit(x * 14, y * 14), p = rampe(0.42, 0.62, 0.7 * f + 0.3 * bruit(x * 5, y * 5)), c = [112 + 40 * g * f, 78 + 26 * g * f, 58 + 18 * g];
  return [c[0] + (140 - c[0]) * p * 0.75, c[1] + (134 - c[1]) * p * 0.75, c[2] + (124 - c[2]) * p * 0.75, 0.4 + 0.3 * g, 0.85];
}, { metalness: 0.15, bumpScale: 1 }); m.userData.tuile = 9; return m; };

/** Bosses du roc suivies par le treillis (po, ≤ 0) : nulles au droit des appuis et du fil du ruban (X = 0). */
const creux = (X, Y, plat, graine) => { let k = rampe(0, 8, Math.abs(X)); for (const [p, q, r] of plat) k = Math.min(k, rampe(r, r + 9, Math.hypot(X - p, Y - q))); return -k * (0.4 + 6.2 * rampe(0.25, 0.8, fbm(X * 0.085 + graine * 5, Y * 0.075, 3))); };
/** Pan de roc derrière le treillis : il touche presque les fils sur les bosses et s'enfonce entre elles. */
export function roc(a, b, plat, plaques, graine = 1) {
  return pan({ x: [(a - 3.5) * PO, (b + 3.5) * PO], y: [-0.03, (HAUT + 4) * PO], bords: [0.1, 0.1, 0, 0.12], graine, relief: (x, y) => { const X = x / PO, Y = y / PO; let p = 1; for (const [c, d] of plaques) p = Math.min(p, rampe(2.5, 7, Math.hypot(X - c, Y - d))); return (creux(X, Y, plat, graine) - 0.95) * PO - ecailles(x + graine * 3, y) * (0.25 + 0.75 * p); },
    teinte: (x, y) => { const e = ecailles(x + graine * 3, y) / 0.05, h = 0.34 * rampe(0.42, 0.12, y + 0.25 * (fbm(x * 6, y * 6, 4) - 0.5)), t = (1 - h) * (1 - 0.4 * e); return [t, t * 0.985, t * 0.955]; } });
}
/** Treillis de X = a à b, posé sur un roc inégal ; plat : [X, Y, rayon] où il reste dans le plan ; plaques : [X, Y, angle]. */
export function treillis(a, b, plat, plaques, graine = 1) {
  const o = new Lot(), g = () => metal('treillis-paroi', 0xcfccc4, 0.15, 0.6, 'galva', { tint: 0.06 }), h = hasard(graine * 13), n0 = Math.ceil((a + 0.3) / MAILLE), n1 = Math.floor((b - 0.3) / MAILLE), N = Math.floor((HAUT - Y0) / MAILLE);
  const z = (X, Y) => creux(X, Y, plat, graine);
  const X = (i) => i * MAILLE, Y = (j) => Y0 + j * MAILLE;
  for (let i = n0; i <= n1; i++) { const p = [], bas = 0.15 + 0.5 * h(), ht = HAUT + 0.6 * h(); for (let k = 0; k <= 34; k++) { const y = bas + (ht - bas) * k / 34; p.push([X(i), y, z(X(i), y)]); } o.a(g, tuyau(p, i ? RF : RF - 0.008, { brut: true, radial: 7 })); }
  for (let j = 0; j <= N; j++) { const p = [], xa = a + 0.4 * h(), xb = b - 0.4 * h(), K = Math.max(6, Math.round((b - a) / 2)); for (let k = 0; k <= K; k++) { const x = xa + (xb - xa) * k / K; p.push([x, Y(j), z(x, Y(j)) - 0.215]); } o.a(g, tuyau(p, RF, { brut: true, radial: 7 })); }
  for (let i = n0; i <= n1; i++) for (let j = 0; j <= N; j++) o.a(g, new THREE.SphereGeometry(0.135 + 0.03 * h(), 7, 4), [X(i), Y(j), z(X(i), Y(j)) - 0.107], [0, 0, 90 * h()], [1.1, 0.85, 0.4]);
  // Plaque emboutie de 6 po, rondelle bombée, écrou, bout de barre fileté.
  plaques.forEach(([x, y, r], k) => o.dans([x, y, z(x, y) + RF], [0, 0, r], () => {
    const p = tole(arrondi(rect(6, 6), 0.25, 3), 0.22, [], 0.04), q = p.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) + 0.012 * Math.abs(q.getX(i) * q.getY(i)));
    o.a(rouille, p, [0, 0, 0.12]).a(rouille, tour([[0, 0.1], [2.1, 0.14], [1.75, 0.3], [1.0, 0.72], [0.8, 0.8], [0, 0.8]], 32), [0, 0, 0.06], [90, 0, 0]);
    o.a(rouille, hexa(1.25, 0.75), [0, 0, 1.2], [90, k * 17, 0]).a(rouille, cyl(0.37, 4.4 - k, 16, 0.05), [0, 0, 0.9 + k * 0.4], [90, 0, 0]);
    for (let f = 0; f < 5; f++) o.a(rouille, tour([[0.36, -0.05], [0.41, 0], [0.36, 0.05]], 16), [0, 0, 1.75 + f * 0.17], [90, 0, 0]);
  }));
  return o;
}
/** Crochet de tige ronde passé sur le fil horizontal j (PH1) ; bras à y, portée l, bout relevé. */
export function crochet(o, x, j, y, l) {
  const w = Y0 + j * MAILLE;
  o.a(rouille, tuyau([[x, w - 0.9, -0.56], [x, w + 0.05, -0.56], [x, w + 0.31, -0.22], [x, w + 0.1, 0.2], [x, w - 0.7, 0.36], [x, y + 0.45, 0.62], [x, y + 0.06, 1.6], [x, y, l], [x, y + 0.2, l + 0.9], [x, y + 1.1, l + 1.35]], 0.2, { seg: 60, radial: 12 }));
}
/** Étrier du harnais : la tige passe à plat sous les deux bretelles, au droit des épaules, et revient s'accrocher aux fils.
 *  x : milieu ; d : distance de la paroi à l'axe du harnais ; hauteurs relevées sur les sangles d'antichute.js. */
export function etrier(o, x, d) {
  const cote = (s) => [[s * 5.75, 57.1, -0.56], [s * 5.75, 58.2, -0.56], [s * 5.75, 58.5, -0.22], [s * 5.75, 58.5, 0.4], [s * 5.75, 58.5, d - 1.2], [s * 5.65, 58.52, d - 0.35], [s * 5.25, 58.62, d], [s * 4.4, 58.99, d], [s * 3.4, 59.4, d], [s * 1.8, 59.8, d]].map(([a, y, z]) => [x + a, y, z]);
  o.a(rouille, tuyau([...cote(-1), [x, 59.9, d], ...cote(1).reverse()], 0.2, { seg: 150, radial: 12 }));
}
/** Barrette et écrous au dos du treillis, au bout des deux vis de la boîte. */
export function barrette(o, x, y) {
  o.a(M.zinc, boite(9.4, 1, 0.12, 0.03), [x, y, -RF - 0.07]);
  for (const s of [-2.5, 2.5]) o.a(M.zinc, hexa(0.44, 0.2), [x + s, y, -RF - 0.23], [-90, 0, 0]).a(M.zinc, cyl(0.12, 0.7, 12), [x + s, y, -0.2], [90, 0, 0]);
}
