// Appuis de la vue d'ensemble : deux plaques de roc cassées à même la paroi, avec leur épaisseur et leur dos, leur treillis fixé par
// des boulons d'ancrage à plaque (PH1, PH3, PH6), un crochet de tige ronde comme ceux de PH1, un étrier de la même tige pour le
// harnais (forme supposée). Décor hors liste. Repère d'un panneau, en pouces : X le long de la paroi, Y en haut, Z vers la galerie,
// 0 = axe des fils verticaux.
import * as THREE from 'three';
import { Lot, M, arrondi, boite, bruit, cyl, fbm, hexa, PO, rampe, rect, surface, tole, tour, tuyau } from '../_racks/securite.js';
import { casse, doux, filTreillis, massif, plafond, relief, rocSaute, teinterRoc, treillisTendu, val } from '../_racks/roc-saute.js';

const MAILLE = 3.937, Y0 = 3.07, RF = 0.112, HAUT = 67.2;    // maille de 100 mm, à l'œil sur les photos
const rouille = () => { const m = surface('plaque-ancrage', 0x7d6a5b, 512, (u, v) => {
  // PH1 : plaques brun-gris, rouille terne sous la poussière de roc.
  const x = u * 9, y = v * 9, f = fbm(x * 0.8, y * 0.8, 5), g = bruit(x * 14, y * 14), p = rampe(0.42, 0.62, 0.7 * f + 0.3 * bruit(x * 5, y * 5)), c = [112 + 40 * g * f, 78 + 26 * g * f, 58 + 18 * g];
  return [c[0] + (140 - c[0]) * p * 0.75, c[1] + (134 - c[1]) * p * 0.75, c[2] + (124 - c[2]) * p * 0.75, 0.4 + 0.3 * g, 0.85];
}, { metalness: 0.15, bumpScale: 1 }); m.userData.tuile = 9; return m; };

const TONS = { gris: 0x868b8e, clair: 0xb3b5b4, sombre: 0x61666a, terre: 0x5f5d58, bas: 0.02, haut: 0.36, boue: 0.8 };
/**
 * Plaque de roc de X = a à b (po) et ce qu'elle porte : treillis tendu sur ses bosses, plaques de boulon qui l'écrasent contre la
 * pierre. plat : [X, Y, rayon] où treillis et roc restent dans le plan des fixations ; plaques : [X, Y, angle].
 */
export function mur(a, b, plat, plaques, graine = 1) {
  const G = new THREE.Group(), g = 10 + 7 * graine, x0 = (a - 3.4) * PO, x1 = (b + 3.9) * PO, H = 1.8;
  const libre = (x, y) => { let k = doux(0, 0.13, Math.abs(x)); for (const [p, q, r] of plat) k = Math.min(k, doux(r * PO, (r + 6) * PO, Math.hypot(x - p * PO, y - q * PO))); return k; };
  const fixe = (x, y) => { let k = doux(0.02, 0.16, Math.abs(x)); if (graine === 2) for (const [p, q] of plat) k = Math.min(k, doux(0.09, 0.24, Math.hypot(x - p * PO, y - q * PO))); return k; };
  const face = (x, y) => -0.021 - libre(x, y) * (0.052 - plafond(relief(x + 1.7 * graine, y + 0.6 * graine, g), 0.046));
  const bout = (y, s) => 0.7 * casse(y, s + 3 * graine) + 0.05 * val(y * 2.1, s, 97 + graine);
  const f = (u, v) => { const xm = x0 + u * (x1 - x0), y = -0.05 + v * (H + casse(xm * 1.6, 20 + graine) + 0.09 * val(xm * 2.6, 3, 98 + graine) + 0.05), p = x0 + bout(y, 11), q = x1 + bout(y, 12), x = p + u * (q - p); return [x, y, face(x, y)]; };
  const creux = (x, y) => libre(x, y) * (1 - doux(-0.1, 0, relief(x + 1.7 * graine, y + 0.6 * graine, g)));
  for (const m of massif(Math.round((x1 - x0) / 0.018), 100, f, [0, 0, -1], 0.24, 'hbgdf', rocSaute(), { plan: [0, 1], teinte: (q, devant) => teinterRoc(q, devant ? creux : undefined, TONS) })) G.add(m);
  const t = treillisTendu({ x: [a * PO, b * PO], y: [0.07, HAUT * PO], roc: face, plaques: plaques.map(([x, y]) => [x * PO, y * PO]), libre, fixe, maille: MAILLE * PO, f: 0.0027, origine: [0, Y0 * PO], poche: 0.07, tors: 0.1, graine });
  const fils = new THREE.Mesh(t.geo, filTreillis()); fils.userData.noEdges = true; G.add(fils);
  // Plaque emboutie de 6 po, rondelle bombée, écrou, bout de barre fileté.
  const o = new Lot();
  plaques.forEach(([x, y, r], k) => o.dans([x, y, t.z(x * PO, y * PO) / PO + RF], [0, 0, r], () => {
    const p = tole(arrondi(rect(6, 6), 0.25, 3), 0.22, [], 0.04), q = p.attributes.position; for (let i = 0; i < q.count; i++) q.setZ(i, q.getZ(i) + 0.012 * Math.abs(q.getX(i) * q.getY(i)));
    o.a(rouille, p, [0, 0, 0.12]).a(rouille, tour([[0, 0.1], [2.1, 0.14], [1.75, 0.3], [1.0, 0.72], [0.8, 0.8], [0, 0.8]], 32), [0, 0, 0.06], [90, 0, 0]);
    o.a(rouille, hexa(1.25, 0.75), [0, 0, 1.2], [90, k * 17, 0]).a(rouille, cyl(0.37, 4.4 - k, 16, 0.05), [0, 0, 0.9 + k * 0.4], [90, 0, 0]);
    for (let f = 0; f < 5; f++) o.a(rouille, tour([[0.36, -0.05], [0.41, 0], [0.36, 0.05]], 16), [0, 0, 1.75 + f * 0.17], [90, 0, 0]);
  }));
  G.add(o.fin()); G.name = 'decor-paroi';
  return G;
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
