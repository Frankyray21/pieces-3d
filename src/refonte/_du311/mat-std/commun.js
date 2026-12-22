// Cotes et petites formes communes de l'avance de 6 pi (version à roues). Repère du mât : axe de forage à x = z = 0, dessous de la
// semelle à y = 0, face avant vers +X, droite de la machine vers +Z. Sources des cotes : RELEVE.md.
import { bague, ty } from './leger.js';
import { S, G, T, V, PI, THREE, fondre, conge } from '../outils.js';
import { ori, male, hexa, D, avance } from '../mat-tvk/commun.js';
import { prise } from '../../_commun/raccords.js';

/** XF, XB : faces avant et arrière ; HW : demi-largeur ; H : hauteur ; XV : axe du vérin ; XA : axe des trous de supports et du stinger droit. */
export const M6 = { XF: -0.254, XB: -0.5588, HW: 0.2286, H: 3.315, EA: 0.013, XV: -0.374, XA: -0.4065, ZS: 0.5006, XR: -0.408, XT: -0.524 };
/** Place de tous les sous-ensembles de P028 dans ce repère (tête en haut de course). */
export const PLACES = {
  P062: [-0.2177, 2.766, 0], P050: [0, 2.766, 0], P032: [0, 0.0125, 0], P058: [0, 0, 0], P068: [0, 0, 0], P078: [0, 0, 0], P098: [0, 0, 0],
  P070: [-0.374, -0.0255, 0], P064droit: [-0.4065, 1.167, 0.5006], P064gauche: [-0.655, 1.167, -0.532],
  P100: [-0.4065, 0.471, 0.5006], P102: [-0.067, 1.742, 0.4157], P104: [-0.4065, 1.801, 0.5006], P138: [0.04, 3.127, 0],
  P108: [-0.144, 0.357, -0.74], P140: [-0.482, 2.457, -0.673], P074: [-0.5588, 0.13, 0.28], P092: [-0.503, 0.232, -0.07],
  P076: [0.0265, 0.517, -0.4775], // sur la joue de l'ouverture du carrousel (57 degrés, r = 0,313)
};
/** Hauteurs des treize boulons d'une barre de guidage, depuis son bas (pas de 10 po). */
export const YB = [0.068, 0.1315, ...Array.from({ length: 10 }, (_, i) => 0.1315 + 0.254 * (i + 1)), 2.8235];
export const LBARRE = 2.916, Y0BARRE = 0.256;
/** Trous de fixation des supports de stinger (trois rangs au pas de 172 mm). */
export const YSUP = [[2.835, 2.663, 2.49], [1.896, 1.724, 1.552], [0.738, 0.566, 0.394]];
export const Y = (s, a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)];
export { avance };

/** Filetage de 1 1/2 po JIC (24) ; rayon du boyau d'air. */
export const D24 = 0.0476, RAIR = 0.028;
/** Raccord tournant coudé de 1 1/2 po : épaulement du filet NPT à l'origine, axe +Y ; sortie JIC vers dir (dans le plan XZ). */
export function tournant(e, dir = [1, 0, 0]) {
  const n = e ? 16 : 36, yc = 0.082, d = V(dir).normalize(), L = 0.05;
  const o = G(S.cyl(0.024, 0.03, 'zinc', { seg: n, pos: [0, -0.015, 0] }), T(S.nut(0.062, 0.04, 'zinc'), [0, 0.021, 0]), S.cyl(0.031, 0.008, 'zinc', { seg: n, pos: [0, 0.044, 0] }),
    S.lathe([[0, 0.046], [0.037, 0.046], [0.04, 0.049], [0.04, 0.115], [0.037, 0.118], [0.021, 0.118], [0.021, 0.115], [0.0195, 0.115], [0.0195, 0.1215], [0, 0.1215]], 'zinc', { seg: n }),
    ori(G(S.cyl(0.027, 0.018, 'zinc', { seg: n, pos: [0, 0.034, 0] }), T(S.nut(0.0515, 0.013, 'zinc'), [0, 0.044, 0]), T(male(D24, e), [0, L, 0])), [0, yc, 0], d.toArray()));
  return { o, q: prise([d.x * (L + D24 * 0.25), yc, d.z * (L + D24 * 0.25)], d) };
}
/** Collier d'attache de boyau à oreille (505054 et BR00050104) : feuillard autour de l'axe Y, rayon r, oreille vers +X. */
export const collierBoyau = (r, e) => fondre(bague(r + 0.0025, r, -0.0125, 0.0125, 'zinc', 'y', [0, 0, 0], e ? 16 : 36), S.box(0.02, 0.022, 0.013, 'zinc', { r: 0.001, pos: [r + 0.01, 0, 0] }), T(S.nut(0.0127, 0.006, 'zinc', { axis: 'z' }), [r + 0.012, 0, 0.0095]),
  ty(conge([[r + 0.018, -0.0065], [r + 0.05, -0.0065], [r + 0.075, -0.0035], [r + 0.075, 0.0], [r + 0.05, -0.003], [r + 0.018, -0.003]], 0, 2), 0.03, 'zinc'));
/** Biellette percée aux deux bouts (505054), axe des trous selon Z, longueur selon X depuis l'origine. */
export const biellette = (L = 0.075, w = 0.032, ep = 0.0063) => { const r = w / 2, p = []; for (let i = 0; i <= 10; i++) p.push([L + Math.sin((i / 10) * PI) * r, -Math.cos((i / 10) * PI) * r]); for (let i = 0; i <= 10; i++) p.push([-Math.sin((i / 10) * PI) * r, Math.cos((i / 10) * PI) * r]); return S.extrude(p, ep, 'zinc', { holes: [[0, 0, 0.0068], [L, 0, 0.0068]] }); };
/** Bride en P : plat percé sous la vis (origine, face d'appui y = 0, plat vers +X), boucle de rayon r autour de l'axe Z à x = −(r + 0,012). */
export function brideP(r, e, m = 'zinc', w = 0.018) {
  const c = -(r + 0.0115), n = e ? 10 : 20, a = [], b = [];
  for (let i = 0; i <= n; i++) { const t = -0.35 + ((PI * 2 - 0.5) * i) / n; a.push([c + Math.cos(t) * (r + 0.0022), r + 0.002 + Math.sin(t) * (r + 0.0022)]); b.push([c + Math.cos(t) * r, r + 0.002 + Math.sin(t) * r]); }
  return fondre(S.extrude([...a, ...b.reverse()], w, m), S.box(0.03, 0.0034, w, m, { pos: [0.0, 0.0018, 0], r: 0.0008 }));
}
export { ori, male, hexa, D };
export const curveur = (pts) => new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal');
