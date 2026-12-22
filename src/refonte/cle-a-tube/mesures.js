// Mesures du mécanisme de la clé à tube, prises sur les champs mêmes des pièces (index.js) : rien n'est redessiné ici.
// Les contours sont ceux de la matière dans un plan, au micron près. Lu par scripts/check-cle-a-tube.mjs, pas par le site.
import {
  R, AXE_A, AXE_B, LIAISON, CROCHET, MANCHE, R_ERGOT, PAS_ERGOT, OUVERT, LEVE, APPROCHE, fCrochet, fLiaison, fSabot, fManche,
} from './index.js';
import { RAD, pol } from '../_tubes/champ.js';

const A = [AXE_A.x, AXE_A.y], B = [AXE_B.x, AXE_B.y];
const angle = (de, vers) => Math.atan2(vers[1] - de[1], vers[0] - de[0]) / RAD;
export function tourner(p, c, deg) {
  const co = Math.cos(deg * RAD), si = Math.sin(deg * RAD), x = p[0] - c[0], y = p[1] - c[1];
  return [c[0] + x * co - y * si, c[1] + x * si + y * co];
}

/** Bord extérieur (la plus longue boucle) de la matière f(x, y) < 0, un point tous les demi-millimètres environ. */
function contour(f, [x0, y0], [x1, y1], pas = 0.5) {
  const nx = Math.ceil((x1 - x0) / pas) + 1, ny = Math.ceil((y1 - y0) / pas) + 1, v = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) v[i + nx * j] = f(x0 + i * pas, y0 + j * pas) || 1e-12;
  // Croisement d'une arête de la grille : bissection sur le champ (le point est exactement sur la surface).
  const pt = new Map(), croise = (i, j, k, l) => {
    const c = (i + nx * j) * 2 + (l > j ? 1 : 0);
    if (!pt.has(c)) {
      let p = [x0 + i * pas, y0 + j * pas], q = [x0 + k * pas, y0 + l * pas]; if (v[i + nx * j] > 0) [p, q] = [q, p];
      for (let t = 0; t < 44; t++) { const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (f(...m) < 0) p = m; else q = m; }
      pt.set(c, q);
    }
    return c;
  };
  const suite = new Map();
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const s = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], d = s.map(([a, b]) => v[a + nx * b] < 0), bords = [];
    for (let k = 0; k < 4; k++) { const n = (k + 1) & 3; if (d[k] !== d[n]) { const [p, q] = s[k][0] + s[k][1] < s[n][0] + s[n][1] ? [s[k], s[n]] : [s[n], s[k]]; bords.push([croise(...p, ...q), d[k]]); } }
    // Entrée (matière → vide) reliée à la sortie suivante : la matière reste du même côté.
    for (let k = 0; k < bords.length; k++) if (bords[k][1]) suite.set(bords[k][0], bords[(k + 1) % bords.length][0]);
  }
  let long = [];
  const vus = new Set();
  for (const d of suite.keys()) { const l = []; for (let c = d; c !== undefined && !vus.has(c); c = suite.get(c)) { vus.add(c); l.push(pt.get(c)); } if (l.length > long.length) long = l; }
  return long;
}
const une = (fn) => { let c; return () => (c ||= fn()); };
export const contourCrochet = une(() => contour((x, y) => fCrochet(x, y, 0), [-60, -62], [68, 36]));
/** Joue : plan pris au milieu de son épaisseur ; sabot : son champ seul. */
export const contourJoue = une(() => contour((x, y) => fLiaison(x, y, 15.5), [-76, -32], [68, 52]));
export const contourSabot = une(() => contour(fSabot, [-50, -10], [50, 52]));
export const contourManche = une(() => contour((x, y) => fManche(x, y, 0), [AXE_A.x - MANCHE.long - 4, -64], [-12, 10]));

/** Rayon, dans la direction deg vue du tube, où f(x, y) change de signe entre r0 et r1. */
function bord(f, deg, r0, r1) {
  const s = f(...pol(r0, deg)) < 0;
  for (let t = 0; t < 60; t++) { const m = (r0 + r1) / 2; if (f(...pol(m, deg)) < 0 === s) r0 = m; else r1 = m; }
  return (r0 + r1) / 2;
}
/** Milieu du dessus de l'ergot, mâchoire fermée. */
const milieu = CROCHET.a + PAS_ERGOT / 2;
export const APPUI = pol(bord((x, y) => fCrochet(x, y, 0), milieu, R_ERGOT - 2, R_ERGOT + 2), milieu);

/** Point du manche (donné en prise), manche relevé de psi degrés ; point du crochet (donné fermé), ouvert de phi degrés. */
export const pointManche = (p, psi) => tourner(p, A, -psi);
export const pointCrochet = (p, phi) => tourner(p, B, phi);
/** Jeu entre le nez du manche et le tube ; entre la mâchoire crochet et le tube (mm). */
export const jeuNez = (psi = 0) => Math.min(...contourManche().filter((p) => p[0] > AXE_A.x).map((p) => Math.hypot(...pointManche(p, psi)) - R));
export const jeuCrochet = (phi = 0) => Math.min(...contourCrochet().map((p) => Math.hypot(...pointCrochet(p, phi)) - R));
/** Passage laissé au tube (mm) quand la clé le quitte dans la direction APPROCHE ; négatif : la clé l'accroche. */
export function passage(phi = OUVERT, psi = LEVE) {
  const u = pol(1, APPROCHE + 180);
  const libre = (p) => { const le = p[0] * u[0] + p[1] * u[1], tr = Math.abs(p[0] * u[1] - p[1] * u[0]); return le <= 0 ? Math.hypot(p[0], p[1]) - R : tr - R; };
  return Math.min(...[
    ...contourCrochet().map((p) => pointCrochet(p, phi)),
    ...contourManche().filter((p) => p[0] > AXE_A.x).map((p) => pointManche(p, psi)),
    ...contourJoue(), // (le sabot, lui, porte sur le tube : le contact ne gêne pas la sortie)
  ].map(libre));
}

/**
 * Vrai si le manche (relevé de psi degrés) et la mâchoire crochet (ouverte de phi degrés) se pénètrent de plus de
 * 0,05 mm : chaque point d'un contour est lu dans le champ de l'autre pièce ; un simple contact ne compte pas.
 */
export function heurt(phi = 0, psi = 0) {
  const marge = -0.05;
  return contourCrochet().some((p) => { const q = pointManche(pointCrochet(p, phi), -psi); return q[0] > AXE_A.x - 30 && fManche(q[0], q[1], 0) < marge; })
    || contourManche().some((p) => { if (p[0] < AXE_A.x - 30) return false; const q = pointCrochet(pointManche(p, psi), -phi); return fCrochet(q[0], q[1], 0) < marge; });
}
/** Jeu entre le fond de la coche et le dessus de l'ergot (mm), manche relevé de psi degrés, mâchoire fermée. */
const fondCoche = une(() => Array.from({ length: 13 }, (_, i) => { const a = CROCHET.a + (PAS_ERGOT * i) / 12; return pol(bord((x, y) => fManche(x, y, 0), a, R_ERGOT - 1.5, R_ERGOT + 3), a); }));
export const jeuCoche = (psi = 0) => Math.min(...fondCoche().map((p) => Math.hypot(...pointManche(p, psi)) - R_ERGOT));
/** Bras de levier de la coche (mm) et rapport avec la longueur du manche. */
export const BRAS = Math.hypot(A[0] - APPUI[0], A[1] - APPUI[1]);
export const LEVIER = (MANCHE.long - MANCHE.trou.duBout) / BRAS;
/** Écart (degrés) entre la poussée de la coche et la droite ergot–centre du tube ; moment autour du boulon (négatif : referme). */
const poussee = angle(APPUI, pointManche(APPUI, -1));
export const POUSSEE = (() => { const a = Math.abs(poussee - angle(APPUI, [0, 0])) % 360; return a > 180 ? 360 - a : a; })();
export const MOMENT_COCHE = (() => { const n = pol(1, poussee); return (APPUI[0] - B[0]) * n[1] - (APPUI[1] - B[1]) * n[0]; })();
export const ENVELOPPE = (LIAISON.de - LIAISON.a) + (CROCHET.de - CROCHET.a);
export const HORS_TOUT = Math.max(...contourCrochet().map((p) => p[0]), ...contourJoue().map((p) => p[0])) - (AXE_A.x - MANCHE.long);
