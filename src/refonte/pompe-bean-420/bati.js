// Bâti en fonte (repère 1) : silhouette de la figure 7 et de la coupe 2B, creux, ouvert à l'arrière.
import * as S from '../../viewer/shapes.js';
import { arrondi, rect, cercle, decale, geoCoulee as C, filtrer, retourner, deformer, geoTour, piece, decalque, po } from '../_eau/outils.js';
import { COTE, RELEVE, CY, XV, AR, ZC, PALIER, BOITIER } from './cotes.js';
import { BLEU } from './matieres.js';

const B = RELEVE.bati, H = B.haut;
/** Pixel de la vue de côté agrandie (figure 7) → pouces. */
const V = (x, y, r) => [(x - 252) / 54.65, (684 - y) / 54.65, r ?? 0];
const TROUS = [[XV, CY, PALIER.trou], [AR.x, AR.y, BOITIER.trou]];
export const X_AVANT = 9.78; // paroi avant du carter, où est la plaque

export function bati() {
  const g = [], tz = (x) => B.avantZ + ((Math.min(x, 9.9) - B.x0) / (9.9 - B.x0)) * 0.33; // joues évasées (vue de dessous)
  // Carter : coque de 0,35 po d'épais, cuve d'huile comprise, ouverte à l'arrière et vers les glissières.
  const sil = [[X_AVANT, 6.5], [X_AVANT, 9.36, 0.18], [11.3, H, 0.3], [17.95, H], [17.95, 0.64], [16.3, 0.66], [13.18, 0.77, 0.25], [11.6, 2.6], [11.6, 6.5]];
  const ouvert = (c, n) => !((Math.abs(n.x) > 0.5 && c.x > 17.5) || (n.x < -0.5 && c.y < 6.4 && Math.abs(c.x - 11.6) < 0.5 && c.y > 2.7)
    || (Math.abs(n.z) < 0.3 && Math.abs(c.z) < 4 && TROUS.some(([x, y, r]) => Math.hypot(c.x - x, c.y - y) < r + 0.02)));
  g.push(filtrer(C(arrondi(sil), -5.1, 5.1, { trous: TROUS, r: 0.1 }), ouvert));
  g.push(retourner(filtrer(C(decale(sil.map(([x, y]) => [x, y]), 0.35), -4.75, 4.75, { trous: TROUS, r: 0.05, seg: 1 }), ouvert)));
  // Joues du carter et patte arrière d'un seul tenant, puis la face dressée des boîtiers (ligne ondulée de la figure 7).
  const joue = arrondi([[X_AVANT, 2.72], [X_AVANT, 9.36, 0.18], [11.3, H, 0.3], [17.95, H], [17.95, 0], [16.87, 0, 0.12], [14.7, 2.54, 0.3]]);
  const face = arrondi([V(783, 176, 0.18), V(783, 330, 0.5), V(745, 376, 0.4), V(708, 396, 0.42), V(740, 432, 0.6), V(790, 449, 0.8), V(895, 440, 0.8), V(1035, 522, 0.5), V(1055, 546, 0.3), V(1172, 684, 0.12), V(1230, 684), V(1230, 253, 0.2), V(1052, 257, 0.25), V(960, 151, 0.1), V(870, 151, 0.3)], 0, 5);
  for (const s of [-1, 1]) {
    const z = (a, b) => (s > 0 ? [a, b] : [-b, -a]);
    g.push(C(joue, ...z(4.85, 5.32), { trous: TROUS }), C(face, ...z(5.2, B.z), { trous: TROUS, r: 0.075, seg: 3 }));
    // Joue de l'avant : muret qui monte de 7,3 à 7,6 po, percé (figure 7), évasé vers le carter.
    const av = arrondi([[B.x0, 3.08, 0.12], [B.x0, 7.3, 0.12], [9.2, 7.6], [10, 7.64], [10, 2.76], [7.1, 2.86], [4.6, 2.98]]);
    g.push(deformer(C(av, ...z(-0.42, 0), { trous: [[8.6, 7.03, 0.15]], r: 0.09 }), (v) => { v.z += s * tz(v.x); }));
    // Patte avant (4,3 à 5,9 po, effilée).
    g.push(C(arrondi([[4.02, 3.3], [4.28, 0, 0.08], [5.91, 0, 0.08], [6.62, 2.62, 0.45], [7.4, 2.95], [7.4, 3.3]]), ...z(3.58, 5.02), { r: 0.1 }));
    // Pattes arrière sous la bride.
    g.push(C(arrondi([[16.87, 0], [18.33, 0], [18.33, 1.1], [15.9, 1.1]], 0.06), ...z(3.36, 5.2), { r: 0.08 }));
  }
  g.push(C(arrondi([[16.87, 0], [18.33, 0], [18.33, 1.1], [15.9, 1.1]], 0.06), -0.53, 0.53, { r: 0.08 }));
  // Bride avant à trois alésages, lamée pour les chemises ; berceau ; cloison des garnitures.
  const lat = (z, y0, y1, r) => rect(-z, z, y0, y1, r);
  const trous = (r) => ZC.map((z) => [z, CY, r]);
  const goujons = RELEVE.goujon.z.flatMap((z) => [-1, 1].map((s) => [z, CY + s * RELEVE.goujon.y, 0.26]));
  g.push(C(lat(4.8, 3.12, 7.28, 0.05), B.x0, 4.36, { axe: 'x', trous: [...trous(1.39), ...goujons], r: 0.03, seg: 1 }));
  g.push(C(lat(4.8, 3.12, 7.28, 0.05), 4.34, 4.9, { axe: 'x', trous: trous(1.13), r: 0.03, seg: 1 }));
  g.push(C(lat(4.95, 3.1, 6.97, 0.05), 5.85, 6.92, { axe: 'x', trous: trous(1.0), r: 0.04, seg: 1 }));
  // Plancher haut en creux entre les murets (deux niveaux, coupe 2B), fond.
  // Cadre du berceau, d'une seule coulée autour de son ouverture (figure 2A), en pente comme les murets ; la plaque le couvre.
  g.push(deformer(C(rect(3.99, 5.99, -4.72, 4.72), 6.7, 7.3, { axe: 'y', trous: [rect(4.6, 5.55, -3.7, 3.7, 0.15)], r: 0.035, seg: 2 }), (v) => { v.y += 0.045 * (v.x - 3.99); }));
  g.push(C(arrondi([[5.9, 6.99], [7.55, 6.98, 0.1], [7.75, 6.84, 0.1], [9.95, 6.84], [9.95, 6.45], [5.9, 6.6]]), -4.95, 4.95, { r: 0.02, seg: 1 }));
  g.push(C(arrondi([[4.4, 3.02], [7.1, 2.88], [14.4, 2.58], [14.4, 2.85], [7.1, 3.2], [4.4, 3.3]]), -4.8, 4.8, { r: 0.02, seg: 1 }));
  // Congés au pied des murets et de la paroi avant du carter.
  const conge = (n = 5) => [[0, 0], ...Array.from({ length: n + 1 }, (_, i) => { const a = (i / n) * Math.PI / 2; return [0.28 * (1 - Math.sin(a)), 0.28 * (1 - Math.cos(a))]; })];
  g.push(C(conge().map(([u, v]) => [X_AVANT - u, 6.84 + v]), -5, 5, { r: 0 }));
  // Glissières des crosses et leur cloison arrière.
  for (const z of ZC) g.push(geoTour([[1.387, 7.6], [1.56, 7.6], [1.56, 11.55], [1.387, 11.55], [1.387, 7.6]], { axe: 'x', pos: [0, CY, z], seg: 40 }));
  g.push(C(lat(4.9, 2.75, 6.7, 0.05), 11.3, 11.62, { axe: 'x', trous: trous(1.45), r: 0.03, seg: 1 }));
  // Bride arrière.
  g.push(C(lat(5.98, 0.12, 10.42, 0.5), B.bride, B.x1, { axe: 'x', trous: [rect(-4.95, 4.95, 0.95, 9.5, 0.5), ...[-3, 0, 3].map((z) => [z, 9.98, 0.17])], r: 0.09 }));
  // Goulotte de remplissage, à congé de fonderie.
  g.push(geoTour([[1.62, H - 0.04], [1.34, H + 0.03], [1.23, H + 0.1], [1.19, H + 0.2], [1.19, 10.2], [1.13, 10.26], [0.9, 10.26], [0.9, H - 0.4]], { pos: [XV - 0.03, 0, 0], seg: 40, pli: 0.6 }));
  const corps = S.group(piece(BLEU, g));
  // Trous taraudés 1/2-13 des pattes : pastilles sombres (dessous).
  const f = COTE.fixation, fix = [[f.avant.x, f.avant.z], [f.avant.x, -f.avant.z], [f.arriere.x, f.arriere.z], [f.arriere.x, -f.arriere.z], [f.arriere.x, 0]];
  corps.add(piece('blackOxide', fix.map(([x, z]) => C(cercle(x, z, 0.21, 18), -0.001, 0.02, { axe: 'y', r: 0 }))));
  // Inscription du dessus (figure 2A), blanche sur la photo ; se lit depuis les culasses.
  const t = decalque('bean-dessus', 9.6, 1.35, (c, w, h) => {
    c.fillStyle = 'rgba(238,242,246,.93)'; c.textAlign = 'center';
    c.font = '700 .74px Arial, Helvetica, sans-serif'; c.fillText('AMERICAN MFG. CO. U.S.A.', w / 2, 0.68, w - 0.1);
    c.font = '700 .5px Arial, Helvetica, sans-serif'; c.fillText('american-manufacturing.com', w / 2, 1.24, w - 1.2);
  });
  t.rotation.set(-Math.PI / 2, 0, -Math.PI / 2); t.position.set(...po(12.98, H + 0.006, 0)); corps.add(t);
  corps.userData.hasInterior = true;
  return corps;
}
