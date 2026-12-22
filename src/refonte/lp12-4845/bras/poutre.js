// P007, bras de positionnement GA038 (manuel 4/10) : deux flasques coudés à doubleurs percées, semelles, selle, oreilles du
// vérin d'inclinaison. Repère de P004, plan médian z = ZB.
import { S, G, T, C, conge, arc, bloc, fondre } from '../commun.js';
import { ZB, A } from './base.js';
import { soud, tz, tx,  fixer, bague, graisseur, axeGoutte, losange, bande, vers, poser, repere } from './pieces.js';

export const CB = [1.55, 0.54], TL = [-0.32, 1.13], PT = [0.3, 0.725];     // axe avant, œil du vérin 14, œil de tige du 13
const LIGNE = [A, [0.1, 0.91], [0.5, 0.54], CB], h = 0.092, zi = 0.054, ep = 0.028, ZD = zi + ep;
export const FLANC = ZD + 0.012;                                             // face extérieure des doubleurs
const TROUS = [[1.14, 0.54], [0.95, 0.54], [0.76, 0.54], [0.57, 0.545], [0.42, 0.614], [0.19, 0.827], [0.085, 0.905], [-0.07, 0.91]];

function flasque(s) {
  const { haut, bas } = bande(LIGNE, h), pts = [
    ...arc(CB[0], CB[1], h, -90, 90, 20), ...conge([[1.5, haut[3][1]], [haut[2][0], haut[2][1], 0.06], [haut[1][0], haut[1][1], 0.06], [-0.16, 1.002, 0.05], [-0.268, 1.142, 0]], 0).slice(1, -1),
    ...arc(TL[0], TL[1], 0.056, 32, 160, 14), ...arc(A[0], A[1], 0.105, 122, 270, 18), ...conge([[-0.3, 0.805], [0.02, 0.812], [bas[1][0], bas[1][1], 0.06], [bas[2][0], bas[2][1], 0.06], [1.4, bas[3][1]]], 0).slice(0, -1)];
  return tz(pts, ep, C.rouge, { z: ZB + s * (zi + ep / 2), trous: [[CB[0], CB[1], 0.0462], [A[0], A[1], 0.0462], [TL[0], TL[1], 0.0262], [PT[0], PT[1], 0.0318], ...TROUS.map((p) => arc(p[0], p[1], 0.0365, 0, 330, 11))] });
}
/** Doubleur : bande plus étroite, bout avant arrondi, bout arrière coupé en biais. */
function doubleur(s) {
  const { haut, bas } = bande([[-0.2, 0.91], [0.1, 0.91], [0.5, 0.54], [1.27, 0.54]], h - 0.017), r = h - 0.017;
  const pts = [...arc(1.27, 0.54, r, -90, 90, 14), ...conge([[1.2, haut[3][1]], [haut[2][0], haut[2][1], 0.05], [haut[1][0], haut[1][1], 0.05], [-0.2, haut[0][1]]], 0).slice(1, -1), ...conge([[0.0, haut[0][1]], [-0.15, haut[0][1], 0.02], [-0.24, bas[0][1], 0.02], [0.0, bas[0][1]]], 0).slice(1, -1), ...conge([[-0.1, bas[0][1]], [bas[1][0], bas[1][1], 0.05], [bas[2][0], bas[2][1], 0.05], [1.2, bas[3][1]]], 0).slice(1, -1)];
  return tz(pts, 0.012, C.rouge, { z: ZB + s * (ZD + 0.006), trous: [[PT[0], PT[1], 0.0318], ...TROUS.map((p) => [...p, 0.033])] });
}
/** Semelle entre les flasques le long d'une ligne (retrait sous le bord). */
const semelle = (l, t = 0.014) => { const { haut, bas } = bande(l, t / 2); return tz(conge([...haut.map((p, i) => [...p, i && i < l.length - 1 ? 0.03 : 0]), ...bas.reverse().map((p, i) => [...p, i && i < l.length - 1 ? 0.03 : 0])], 0), 2 * zi + 0.002, C.rouge, { z: ZB }); };

export function P007(api) {
  const { haut, bas } = bande(LIGNE, h - 0.02), o = [flasque(-1), flasque(1), doubleur(-1), doubleur(1)];
  o.push(semelle([[1.42, haut[3][1]], haut[2], haut[1], [-0.17, haut[0][1]]]));
  o.push(semelle([[1.42, bas[3][1]], [bas[2][0] + 0.02, bas[2][1]], [0.44, bas[3][1] + 0.022]]), semelle([[0.1, bas[1][1] + 0.03], [0.02, bas[1][1] + 0.002], [-0.22, bas[1][1]]]));
  // Fente de la semelle inclinée (dessin) : cadre rapporté sombre, nervures du bout avant.
  o.push(T(S.box(0.09, 0.003, 0.034, C.noir, { r: 0.001 }), [0.352, 0.7765, ZB], [0, 0, -0.746]));
  for (const y of [-0.05, -0.018, 0.016, 0.05]) o.push(bloc(1.41, 1.6 - Math.abs(y) * 0.6, CB[1] + y * 1.25 - 0.006, CB[1] + y * 1.25 + 0.006, ZB - zi, ZB + zi, C.rouge, 0.001));
  // Moyeux (l'axe tourne dans les bagues) : tubes entre flasques.
  o.push(S.ring(0.058, 0.0462, 2 * zi, C.rouge, { axis: 'z', pos: [...A, ZB] }), S.ring(0.058, 0.0462, 2 * zi, C.rouge, { axis: 'z', pos: [...CB, ZB] }));
  // Selle à deux joues sur le dessus : butée du support IMO replié.
  for (const s of [-1, 1]) {
    o.push(tz([[1.44, 0.63], [1.23, 0.63], ...arc(1.23, 0.69, 0.06, 270, 350, 8).slice(1), [1.297, 0.722], [1.355, 0.722], [1.365, 0.70], ...arc(1.44, 0.7, 0.07, 185, 265, 8)], ep, C.rouge, { z: ZB + s * (zi + ep / 2) }));
    // Butées latérales près de l'axe avant.
    o.push(tz([[1.33, 0.59], [1.385, 0.6], [1.405, 0.51], [1.365, 0.505]], 0.03, C.rouge, { z: ZB + s * (ZD + 0.014) }));
    for (const l of [[[-0.14, 0.985], [0.115, 0.985]], [[0.14, 0.974], [0.52, 0.622]], [[0.56, 0.615], [1.27, 0.615]], [[1.27, 0.465], [0.56, 0.465]], [[0.44, 0.482], [0.07, 0.825]], [[0.03, 0.835], [-0.14, 0.835]], arc(1.27, 0.54, 0.0755, 90, -90, 10)]) o.push(soud(l.map((p) => [p[0], p[1], ZB + s * (ZD + 0.001)]), 0.007, C.rouge));
    o.push(S.weldRing(0.036, 0.009, C.rouge, { axis: 'z', pos: [...PT, ZB + s * (FLANC - 0.001)] }));
  }
  o.push(bloc(1.3, 1.352, 0.69, 0.712, ZB - zi, ZB + zi, C.rouge, 0.003));
  // Cale sous la poutre.
  o.push(tz([[0.76, 0.45], [0.88, 0.45], [0.85, 0.43], [0.845, 0.375], [0.79, 0.375], [0.785, 0.43]], 0.06, C.rouge, { z: ZB }));
  // Plaque passe-boyaux percée, au pli haut (côté opérateur).
  o.push(poser(S.extrude(conge([[-0.06, 0], [0.06, 0], [0.06, 0.1, 0.02], [-0.06, 0.1, 0.02]], 0), 0.008, C.rouge, { holes: [-0.036, -0.012, 0.012, 0.036].flatMap((u) => [0.045, 0.075].map((v) => arc(u, v, 0.009, 0, 324, 9))) }), repere([0.158, 0.783, ZB - ZD], [0.734, -0.679, 0], [0, 0, -1])));
  api.add(fondre(...o));
  // Bagues des axes A et C.
  for (const [p, d] of [[A, 0], [CB, 1]]) for (const s of [-1, 1]) api.part('2', T(G(bague(0.046, 0.0381, 0.045, C.laiton)), [...p, ZB + s * 0.0425]), [d * 0.05, 0, s * 0.2]);
  for (const s of [-1, 1]) api.part('3', T(G(bague(0.06, 0.0381, 0.062, C.acier)), [...A, ZB + s * 0.1145]), [0, 0, s * 0.32]);
  api.part('8', vers(graisseur(), [A[0] - 0.02, A[1] + 0.103, ZB + 0.068], [-0.2, 1, 0]), [0, 0.15, 0]);
  api.part('8', vers(graisseur(), [CB[0], CB[1] - h, ZB + 0.068], [0, -1, 0]), [0, -0.15, 0]);
  // Vérin d'inclinaison : bagues 1, axe 6.
  for (const s of [-1, 1]) api.part('1', T(G(bague(0.026, 0.0207, 0.032, C.laiton)), [...TL, ZB + s * 0.068]), [0, 0, s * 0.18]);
  api.part('6', T(G(axeGoutte(0.0203, 0.083, -0.09, -1.15, { R: 0.034, L: 0.075 })), [...TL, ZB]), [0, 0, 0.3]);
  // Tige du vérin de levée : bagues 4, axe 7, bride 5.
  for (const s of [-1, 1]) api.part('4', T(G(bague(0.0316, 0.0258, 0.04, C.laiton)), [...PT, ZB + s * 0.074]), [0, 0, s * 0.2]);
  const a = -2.3;
  api.part('7', T(G(axeGoutte(0.0254, -FLANC, FLANC, a, { R: 0.042 })), [...PT, ZB]), [0, 0, -0.32]);
  // Bride GP0204 et ses deux vis au bout opposé (l'encoche de l'axe 7 reste libre, comme sur le dessin).
  api.part('5', T(G(losange(0.55, FLANC + 0.006)), [...PT, ZB]), [0, 0, 0.3]);
  for (const k of [-1, 1]) fixer(api, { v: '11', g: '10', r: '9' }, [PT[0] + k * 0.052 * Math.cos(0.55), PT[1] + k * 0.052 * Math.sin(0.55), ZB + FLANC + 0.012], [0, 0, 1], 0.0127, 0.028, { large: 1.05, ecl: 4 });
  return { view: { dir: [0.75, 0.42, -0.85] } };
}
