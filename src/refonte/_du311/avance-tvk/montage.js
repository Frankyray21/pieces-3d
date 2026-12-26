// Place de chaque sous-ensemble de l'avance dans le repère du mât, et prises de tous les orifices : base commune de P032 et des trousses de boyaux.
import { poser, prisesDe } from '../outils.js';
import { SUPPORTS } from '../mat-tvk/mat.js';
import { TETE } from './pieces.js';
import { BRAS, place } from '../bras-tvk/bras.js';

const PI = Math.PI, A = place(), rot = (a) => [0, a, 0];
/** Bloc à graisse sur l'arbre du bras (deux trous relevés sur P072, 198,5° du cap des pinces). */
const gA = A.cap + (198.5 * PI) / 180, bloc48 = [A.x + Math.cos(gA) * (BRAS.r + 0.0002), 1.219, A.z + Math.sin(gA) * (BRAS.r + 0.0002)];
export const ZS = 0.4925, XM = -0.615, YSG = [2.672, 1.8934, 1.6866, 0.6756, 0.499], YSD = [2.672, 1.694, 0.499];
/** [repère, feuille, position, rotation, options] */
export const PLACES = [
  ['32', 'P130', [0, 0, 0]],
  ['33', 'P138', [0, TETE.yt, 0]],
  ['22', 'P092', [0, 0.062, 0], null, { sansCales: true }],
  ['34', 'P146', [0, 0.062, 0]],
  ['7', 'P044', [0, 0.062, 0]],
  ['2', 'P036', [0, 0.062, 0]],
  ['3', 'P040', [0, 0, 0], null, { yAimant: 2.5 }],
  ['5', 'P042', [-0.655, 1.07, -0.2126], [0, 0, -PI / 2]],
  ['9', 'P046', [-0.2177, 2.70 - 0.04445, 0.045], null, { sansFourche: true }],
  ['10', 'P048', bloc48, rot(-gA)],
  ['11', 'P050', [-0.51, 0.062 - 0.309, -0.545]],
  ['12', 'P052', [-0.745, 0.062 - 0.309, -0.385]],
  ['14', 'P056', [-0.595, 1.087, 0.2126], [PI / 2, -PI / 2, 0]],
  ['18', 'P070', [0, 0, 0]],
  ['30', 'P126', [-0.89, 0.09, 0]],
  ['35', 'P148', [XM, 1.88, ZS]],
  ['36', 'P150', [BRAS.xR - 0.0005, 1.64, -0.5225]],
  ['37', 'P152', [XM, 0.98, ZS]],
  ['38', 'P154', [XM, 0.613, ZS], rot(-0.372), { pied: 1.096 }],
  ['39', 'P156', [XM, 1.6685, ZS]],
  ['42', 'P164', [XM, 1.556, ZS]],
  ['42', 'P164', [XM, 1.556, -ZS], rot(-PI / 2)],
  ['29', 'P124', [-0.756, 2.9525, 0.2125], [0, 0, PI], { inverse: true }],
  ['29', 'P124', [-0.756, 0.2725, -0.2125], rot(PI)],
  ...[['P118', 0], ['P118', 1], ['P122', 2], ['P122', 3], ['P120', 4]].map(([f, i]) => [{ P118: '23', P120: '24', P122: '25' }[f], f, [XM, YSG[i], -ZS], rot(PI), { sansVis: false }]),
  ...[['P118', 0], ['P122', 1], ['P120', 2]].map(([f, i]) => [{ P118: '23', P120: '24', P122: '25' }[f], f, [XM, YSD[i], ZS], null, { sansVis: i < 2 }]),
];
export const POS160 = [-0.66, 0.635, 0.665]; // raccords rapides de 1/4 po, en ligne sur les deux boyaux du déflecteur (détail A de P060)
export const POS162 = [-0.804, 1.1625, -0.47]; // raccords rapides de 3/8 po, sur les unions PA et PB du centreur (P064), à gauche de la plaque P024 : derrière elle, ils seraient dans la tôle
/** Prises de toutes les feuilles posées : { feuille: { nom: prise } } ; stingers : P164D, P164G. Construites une seule fois (mode ensemble). */
let memo = null;
export function prisesMat(api, bati = null) {
  if (memo) return memo;
  const out = {}, vu = {};
  for (const [, f, pos, r, o] of PLACES) {
    const nom = f === 'P164' ? (pos[2] > 0 ? 'P164D' : 'P164G') : f;
    if (['P118', 'P120', 'P122', 'P124', 'P146', 'P044'].includes(f)) continue;
    const ob = bati?.get(nom) || poser(api, f, pos, r || null, { ...(o || {}), ensemble: true });
    out[nom] = prisesDe(ob); vu[nom] = 1;
    if (['P092', 'P126', 'P050', 'P052', 'P056'].includes(f)) for (const [n, q] of Object.entries(out[nom])) if (n !== 'sortieDebris') q.p.addScaledVector(q.d, -0.0115); // prises au bout du cône : l'écrou couvre le mâle
  }
  out.P138.haut = { p: out.P138.AIR.p.clone().set(0, TETE.yt + 0.435, 0), d: out.P138.AIR.d.clone().set(0, 1, 0) }; // bout du petit tube de l'émerillon
  out.P160 = prisesDe(poser(api, 'P160', POS160, null, { ensemble: true, accouple: true }));
  out.P162 = prisesDe(poser(api, 'P162', POS162, null, { ensemble: true, accouple: true }));
  return (memo = out);
}
