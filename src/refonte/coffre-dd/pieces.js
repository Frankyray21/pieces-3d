// Petits ensembles soudés du coffre : support de tube 0102803 (P03), boîte à clés C16062863 (P04), marteau et masses.
import { S, THREE, PI, pose, fus, arrondi, rect, cercle, peau, dense } from '../_racks/coffre.js';
import { avecPatine } from '../../models/patine-outils.js';
import { IN, ROUGE_P, ACIER, FRAPPE, MANCHE } from './commun.js';

const po = (l) => l.map((p) => p.map((v) => v * IN));

/** Support de tube D-D. Berceau dans le plan XY, base centrée sous l'origine, gousset vers +Z. */
export const P03 = avecPatine((api) => {
  const cy = 16.5, m = ROUGE_P; // centre du berceau : rayons 4 et 6 po, bouts de 1 po
  const jy = cy - Math.sqrt(36 - 2.25), a = Math.atan2(jy - cy, 1.5);
  const c = [...arrondi([[1.5, 0.5], [1.5, jy - 0.02, 0.28], [6 * Math.cos(a + 0.12), cy + 6 * Math.sin(a + 0.12)]], 0, { ferme: false }).slice(0, -1),
    ...cercle(0, cy, 6, 36, a + 0.12, 0), ...cercle(5, cy, 1, 18, 0, PI).slice(1, -1), ...cercle(0, cy, 4, 48, 0, -PI),
    ...cercle(-5, cy, 1, 18, 0, PI).slice(1, -1), ...cercle(0, cy, 6, 36, -PI, -PI - a - 0.12),
    ...arrondi([[-6 * Math.cos(a + 0.12), cy + 6 * Math.sin(a + 0.12)], [-1.5, jy - 0.02, 0.28], [-1.5, 0.5]], 0, { ferme: false }).slice(1)];
  const y = pose(S.extrude(po(c), 0.75 * IN, m), [0, 0, -1.125 * IN]);
  const s = 0.013, q = (x, h, z) => [x * IN, h * IN, z * IN];
  // Soudures d'angle de 1/2 po : autour du pied du berceau, des deux côtés du gousset.
  const pied = [S.weld([q(-1.62, 0.6, -0.68), q(-0.4, 0.6, -0.68)], s, m), S.weld([q(0.4, 0.6, -0.68), q(1.62, 0.6, -0.68)], s, m), ...[-1, 1].map((k) => S.weld([q(k * 1.6, 0.6, -1.45), q(k * 1.6, 0.6, -0.7)], s, m))];
  api.part('1', fus(y, pied), [0, 0.1, -0.04]);
  const base = S.plate(8 * IN, 3 * IN, 0.5 * IN, m, { r: 0.25 * IN, holes: [[-3.5, -1], [3.5, -1], [-3.5, 1], [3.5, 1]].map(([x, z]) => [x * IN, z * IN, 0.28 * IN]) });
  api.part('2', fus(pose(base, [0, 0.25 * IN, 0])), [0, -0.06, 0]);
  // Gousset : profil [z, y], 2 1/4 po au pied, 1/4 po en haut.
  const g = S.extrude(po([[-0.75, 0.5], [1.5, 0.5], [1.5, 0.75], [-0.5, 11.35], [-0.62, 11.5], [-0.75, 11.5]]), 0.5 * IN, m);
  g.rotation.y = -PI / 2;
  api.part('3', fus(g, ...[-1, 1].flatMap((k) => [S.weld([q(k * 0.33, 0.6, -0.68), q(k * 0.33, 11.2, -0.68)], s, m), S.weld([q(k * 0.33, 0.58, -0.6), q(k * 0.33, 0.58, 1.45)], s * 0.9, m)])), [0, 0, 0.09]);
  return { view: { dir: [0.75, 0.5, 1.2] } };
});

/** Boîte à clés. Dos de la plaque sur z = 0, haut de la plaque à y = 0, milieu à x = 0, cornières vers +Z. */
export const P04 = avecPatine((api) => {
  const m = ROUGE_P, w = 9.1875 / 2, b = 4.57 / 2, e = 0.25, k = 1 / Math.cos(PI / 6), pente = (w - b) / 4;
  api.part('1', fus(pose(S.extrude(po([[-b, -4], [b, -4], [w, 0], [-w, 0]]), e * IN, m), [0, 0, (e / 2) * IN])), [0, 0, -0.05]);
  const h = 4 - 0.5625; // cornière 2 × 2 × 1/4 coupée à plat, haut à 9/16 po sous la plaque
  const sec = arrondi([[0, e], [e * k, e, 0.12], [e * k, 2, 0.2], [2 * k, 2, 0.12], [2 * k, 2.25], [0, 2.25, 0.03]], 0, { n: 5 });
  for (const [ref, s] of [['2', -1], ['3', 1]]) {
    const o = S.extrude(po(sec), h * IN, m);
    o.matrixAutoUpdate = false; // profil [x, z] tiré vers le haut le long du bord en pente
    o.matrix.set(-s, 0, s * pente, s * (b + pente * (h / 2)) * IN, 0, 0, 1, (-4 + h / 2) * IN, 0, 1, 0, 0, 0, 0, 0, 1);
    const bord = (y) => s * (b + pente * (y + 4)) * IN;
    const cordon = S.weld([[bord(-3.97), -3.97 * IN, (e + 0.02) * IN], [bord(-0.6), -0.6 * IN, (e + 0.02) * IN]], 0.0055, m);
    api.part(ref, fus(o, cordon), [s * 0.07, 0, 0.08]);
  }
  return { view: { dir: [0.7, 0.55, 1.2] } };
});

/** Manche ovale en bois, de y = 0 (tête) à y = -l, renflé au bout. */
function manche(l, r) {
  const an = [], N = 20;
  for (let i = 0; i <= 26; i++) {
    const t = i / 26, k = 0.82 + 0.1 * Math.cos(t * 2.2 * PI) + 0.24 * t ** 5, f = t > 0.985 ? 0.7 : 1;
    an.push(Array.from({ length: N }, (_, j) => { const a = (j / N) * 2 * PI; return [Math.cos(a) * r * k * 0.76 * f, -l * t, Math.sin(a) * r * k * f]; }));
  }
  return peau(an, MANCHE, { pli: 0.8 });
}
/** Masse : tête à huit pans chanfreinée le long de Z, faces de frappe bombées et polies, manche vers le bas. a : côté, len : longueur. */
export function masse({ a, len, hl, hr }) {
  const oct = (q, z) => { const u = (a / 2) * q, c = u * 0.52; return [[u, -c], [u, c], [c, u], [-c, u], [-u, c], [-u, -c], [-c, -u], [c, -u]].map(([x, y]) => [x, y, z]); };
  const d = len / 2, tete = peau([oct(0.86, -d + a * 0.05), oct(1, -d + a * 0.2), oct(1, -d * 0.36), oct(1.06, -d * 0.22), oct(1.06, d * 0.22), oct(1, d * 0.36), oct(1, d - a * 0.2), oct(0.86, d - a * 0.05)], ACIER, { pli: 0.3 });
  const bouts = [-1, 1].map((s) => pose(S.lathe([[a * 0.4, 0], [a * 0.36, a * 0.045], [a * 0.2, a * 0.075], [0, a * 0.085]], FRAPPE, { axis: 'z', seg: 28 }), [0, 0, s * (d - a * 0.055)], s < 0 ? [0, PI, 0] : null));
  const coin = S.box(hr * 0.35, 0.002, hr * 1.2, FRAPPE, { pos: [0, a * 0.545, 0] });
  return fus(tete, bouts, coin, pose(manche(hl + a * 1.05, hr), [0, a * 0.54, 0]));
}
/** Marteau à panne ronde, tête le long de Z, manche vers le bas. */
export function marteau() {
  const t = [[0, -2.3], [0.5, -2.3], [0.56, -2.24], [0.56, -1.72], [0.42, -1.45], [0.4, -0.95], [0.52, -0.62], [0.55, 0], [0.5, 0.62], [0.34, 0.95], [0.32, 1.2], [0.48, 1.5], [0.56, 1.76], [0.5, 2.04], [0.33, 2.24], [0, 2.32]];
  const o = fus(S.lathe(po(t), ACIER, { axis: 'z', seg: 36 }));
  o.children.forEach((c) => { c.geometry = S.creaseNormals(c.geometry, 0.55); });
  return fus(o, S.cyl(0.49 * IN, 0.02 * IN, FRAPPE, { axis: 'z', seg: 32, pos: [0, 0, -2.305 * IN] }), pose(manche(12.5 * IN, 0.58 * IN), [0, 0.6 * IN, 0]));
}

/** Crochet double du côté gauche : plaque et deux tiges de 1/2 po relevées, vers -X. */
export function crochet(m) {
  const p = pose(S.extrude(po(rect(-1.75, -2, 1.75, 2, 0.35)), 0.25 * IN, m), [-0.125 * IN, 0, 0], [0, -PI / 2, 0]);
  const t = [-1, 1].flatMap((s) => {
    const l = arrondi([[0.2, 0], [3.4, 0, 0.6], [3.8, 1.5]], 0, { ferme: false, n: 7 });
    return [S.tube(dense(l, 0.3).map(([x, y]) => [-x * IN, y * IN, s * IN]), 0.25 * IN, m, { sharp: true, seg: 50, radial: 16 }), S.weldRing(0.29 * IN, 0.005, m, { axis: 'x', pos: [-0.27 * IN, 0, s * IN] })];
  });
  const c = 0.0045, bord = rect(-1.75, -2, 1.75, 2, 0.2, 2).map(([z, y]) => [-0.02 * IN, y * IN, z * IN]);
  return fus(p, t, S.weld(bord, c, m, { closed: true }));
}
export { THREE };
