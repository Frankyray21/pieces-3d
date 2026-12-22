// P003 : cadre avant 628-2450 (porte-cassette), soudé. Dessin coté de Breaker Technology ; ce qui n'est pas coté est mesuré
// sur la page à l'échelle des cotes (5,373 px/po). Repère : axe d'articulation en x = 0, dessus des flancs en y = 0. Pouces.
import { S, G, T, C, tourne, fondre, PI, PO, rad } from '../commun.js';
import { p, pp, enPlan, enTravers, enLong, pave, oblong, carre, cordon, tolePliee, flancCoude, ligne, barreRonde } from './outils.js';

export const AXE_ROUE = [102.0625, -12.25];
const Z = 19.1875, t = 1.5, ZI = Z - t;
// Face extérieure des flancs en plan : coude de 30° à l'arrière, de 10° à l'avant, plis roulés.
const droit = ligne([[0, Z - 29.2 * Math.tan(rad(30))], [29.2, Z], [147.7, Z], [165.8, 16.03]]);
const plan = (x) => (droit(x - 1) + droit(x) + droit(x + 1)) / 3;
export const zFlancAvant = plan;
const bas = ligne([[0, -19], [5.3, -19.1], [7.75, -21.25], [82.97, -14.7]]);
/** Contour du caisson de moteur de roue, relatif à l'axe de roue (vue de côté). */
export const CAISSON = [[-10.15, -2.95], [-8.3, 8.05], [8.3, 8.05], [10.15, -2.95], [6.9, -8.25], [-6.9, -8.25]];
const suite = (a, b, n) => Array.from({ length: n + 1 }, (_, i) => a + ((b - a) * i) / n);

function flanc(cote) {
  const o = [];
  // Languette du haut, par-dessus la plaque d'articulation ; languette du bas, dessous ; aile à 30° ; joue avant à 10°.
  const haut = ligne([[3.6, 6.95], [6.5, 8.875], [14.1, 8.875], [14.6, 7.9], [15.8, 3.4], [16.5, 1.4], [17.2, 0.45], [18.2, 0], [40, 0]]);
  o.push(flancCoude([3.6, 5, 6.5, 10], haut, () => 5.81, plan, t, cote));
  o.push(flancCoude([5.3, 7.75, 10], () => -18.66, bas, plan, t, cote));
  o.push(flancCoude([10, 14.1, 14.6, 15.2, 15.8, 16.5, 17.2, 18.2, 22, 26, 28.2, 28.7, 29.2, 29.7, 30.2, 31], haut, bas, plan, t, cote));
  const [ax, ay] = AXE_ROUE, demi = (cx) => Array.from({ length: 7 }, (_, i) => { const a = PI - (PI * i) / 6; return [ax + cx + 1.32 * Math.cos(a), ay + 8.05 + 1.5 * Math.sin(a)]; });
  // Ouverture du caisson, avec les deux demi-lunes de passage des boyaux, décalées d'un flanc à l'autre (vue de dessus).
  const b = CAISSON.map(([x, y]) => [ax + x, ay + y]);
  const trouCaisson = [b[0], b[1], ...(cote > 0 ? demi(-1.9) : demi(-1.5)), ...(cote > 0 ? demi(1.7) : demi(1.85)), b[2], b[3], b[4], b[5]];
  o.push(enLong([[31, bas(31)], [84.6, -14.55, 1.6], [90.4, -21.92, 1.8], [112.9, -21.92, 1.8], [122.9, -9.3, 1.8], [146.5, -9.3], [146.5, 0], [31, 0]], cote > 0 ? ZI : -Z, cote > 0 ? Z : -ZI, C.rouge,
    [[52.25, -3.26, 1], [142.25, -3.26, 1], trouCaisson]));
  o.push(flancCoude([146.5, 147.2, 147.7, 148.2, 149, 153.6, 154.6, 155.4, 156.4, 159, 159.5, 160.2, 165.8], () => 0, ligne([[146, -9.3], [153.6, -9.3], [154.6, -9.45], [155.4, -9.9], [156.4, -10.9], [159, -14.5], [159.5, -14.95], [160.2, -15.05], [166, -15.05]]), plan, t, cote));
  return fondre(...o);
}

/** Articulation 628-0156 : quatre chapes, platine percée, goussets, chapes des vérins de direction, butées. */
export const CHAPES = [[4.8, 5.78], [1.33, 2.33], [-15.15, -14.2], [-18.62, -17.62]];
export const CHAPES_VERIN = [[-5.74, -4.78], [-8.6, -7.62]];
export const OEIL_AV = [5.3, -6.69, 10.2];
function articulation() {
  const nez = Array.from({ length: 13 }, (_, i) => { const a = rad(134 + (92 * i) / 12); return [6.5 * Math.cos(a), 6.5 * Math.sin(a)]; });
  const o = CHAPES.map(([a, b], i) => enPlan([...nez, [3.9, -11.75], [5.3, -13.1, 0.9], [9, -12.75], [9, 12.75], [5.3, 13.1, 0.9], [3.9, 11.75]], a, b, C.rouge,
    [[0, 0, 1.63], [0, 5.95, 1.6], [2.1, 7.9, 0.3], ...(i % 3 === 0 ? [[8, 0, 0.45], [8, 3.3, 0.45], [8, -3.3, 0.45]] : [])]));
  // Platine : grande fenêtre de passage, fente du haut.
  o.push(enTravers([[-12.75, -18.6, 0.6], [12.75, -18.6, 0.6], [12.75, 5.5, 0.6], [-12.75, 5.5, 0.6]], 9, 9.98, C.rouge, [carre(0, -6.4, 9.06, 13.4, 1.2), carre(0, 4.2, 8, 1.5, 0.4)]));
  for (const s of [1, -1]) {
    o.push(enLong([[2.5, 1.33], [2.5, 0.2, 0.3], [6, -0.8, 1.2], [6, -12, 1.2], [2.5, -13.1, 0.3], [2.5, -14.2], [9, -14.2], [9, 1.33]], s * 5.5 - 0.6, s * 5.5 + 0.6));
    for (const [a, b] of CHAPES_VERIN) {
      o.push(enPlan([[9, 6.1], [4.2, 6.6, 0.5], [2.35, 8.7, 0.9], [2.35, 11.7, 0.9], [4.2, 13.0, 0.9], [9, 12.75]].map(([x, z, r]) => [x, z * s, r ?? 0]), a, b, C.rouge, [[5.3, 10.2 * s, 0.93], [3.8, 10.2 * s, 0.33], [6.8, 10.2 * s, 0.33]]));
    }
    for (const [a, b] of [[2.33, 4.8], [-17.62, -15.15]]) o.push(T(S.box(p(2.5), p(b - a), p(2.1), C.rouge, { r: 0.002 }), pp([[6.4, (a + b) / 2, s * 11.55]])[0], [0, s * rad(24), 0]));
    for (const y of [5.85, 1.27]) o.push(cordon([[8.9, y, s * 1], [8.9, y, s * 11.8]], 0.011));
    o.push(cordon([[10.05, 5, s * (plan(10) + 0.15)], [10.05, -18, s * (plan(10) + 0.15)]], 0.014));
    o.push(cordon([[4.4, 5.9, s * (plan(4.4) + 0.12)], [9.8, 5.9, s * (plan(9.8) + 0.12)]], 0.012));
  }
  return fondre(...o);
}

/** Pion de centrage 626-9422 : plaque en « U » posée sur le flanc, portée usinée et cône. */
const pion = () => fondre(
  T(tolePliee([[-4.8, -4.0], [-4.8, 0.39], [4.8, 0.39], [4.8, -4.0]], 0.75, 1.3, { rp: 0.9 }), [0, 0, p(16.38)]),
  pave(-3.45, 3.45, 0.02, 0.765, 17.6, 19.1), pave(-3.45, 3.45, -0.02, 0.4, 17.55, 17.7),
  T(tourne([[1.16, 0.7], [1.16, 2.0], [1.08, 2.08], [0.42, 4.2], [0.25, 4.35], [0, 4.35]].map(([a, b]) => [a * PO, b * PO]), 'steel', 'y', null, 28), [0, 0, p(16.75)]),
  T(S.weldRing(p(1.2), 0.009, C.rouge), pp([[0, 0.8, 16.75]])[0]),
);
/** Fenêtre bordée d'une barre ronde (repère 14) : contour dans le plan (z, y) à l'abscisse x. */
const bordure = (x, cz, cy, w, h, r = 0.9) => barreRonde(carre(cz, cy, w, h, r).map(([z, y]) => [x, y, z]), 0.27, C.rouge, true, 36);

/** Caisson de moteur de roue (repères 10 et 11), aussi repris par l'essieu arrière. fen : fenêtres à percer. */
export function caissonHaut(ax, ay, dz, { dessus = [], avant = [], arriere = [] } = {}) {
  const q = CAISSON.slice(0, 4).map(([x, y]) => [ax + x * 0.975, ay + (y > 0 ? y - 0.25 : y)]);
  return tolePliee(q, 0.5, dz, { rp: 1, trous: { 0: arriere, 1: dessus, 2: avant } });
}
export const caissonBas = (ax, ay, dz) => tolePliee([3, 4, 5, 0].map((i) => CAISSON[i]).map(([x, y], i) => [ax + x * (i % 3 ? 0.975 : 0.985), ay + (i % 3 ? y + 0.25 : y - 0.12)]), 0.5, dz, { rp: 0.8 });
export const platine = (ax, ay, z0, z1, k = 0.965) => enLong(CAISSON.map(([x, y]) => [ax + x * k, ay + y * (y > 0 ? 0.985 : 0.985), 0.8]), z0, z1, C.rouge, [[ax, ay, 6.08]]);

export function P003(api) {
  const R = C.rouge;
  api.part('1', articulation(), [-0.7, 0.1, 0]);
  api.part('2', flanc(1), [0, 0, 0.55], { labelAt: [p(70), p(-8), p(Z)] });
  api.part('3', flanc(-1), [0, 0, -0.55], { labelAt: [p(70), p(-1), -p(Z)] });
  const [ax, ay] = AXE_ROUE;
  // Traverses pliées à 40 et 67 po, fenêtre centrale bordée.
  for (const [x, s] of [[39.65, 1], [67.05, -1]]) {
    const q = [[x - s * 8.35, -5.4], [x - s * 5.25, -0.75], [x, -0.75], [x, -13.1]];
    api.part('4', fondre(tolePliee(q, 0.5, ZI, { rp: 0.9, trous: { 2: [carre(8.85, 0, 4.4, 10, 0.9)] } }), ...[1, -1].map((c) => cordon([[x + s * 0.3, -1.6, c * (ZI - 0.05)], [x + s * 0.3, -13, c * (ZI - 0.05)]], 0.011))), [0, 0.3, 0], { noLabel: s < 0 });
  }
  // Pare-chocs plié, pris entre les joues, percé des quatre fenêtres.
  const zi = (x) => plan(x) - t - 0.1;
  const fen = [];
  for (const s of [1, -1]) fen.push(carre(s * 4.27, -9.2, 7.4, 5.4, 0.7), carre(s * 11.6, -9.3, 3.9, 4.4, 0.35));
  api.part('5', fondre(tolePliee([[159.6, -0.45], [165.4, -0.45], [165.4, -14.75], [160.2, -14.75]], 0.5, (q) => zi(q[0]), { rp: 0.8, trous: { 1: [...fen.map((c) => c.map(([z, y]) => [-0.45 - y, z])), [3.29, 11.6, 0.24], [3.29, -11.6, 0.24]] } }),
    ...[1, -1].map((s) => cordon([[165.75, -1, s * (zi(165.4) + 0.05)], [165.75, -14.2, s * (zi(165.4) + 0.05)]], 0.009))), [0.5, 0, 0]);
  // Support des deux phares : tôle en « U » derrière la face, cadre des deux fenêtres centrales.
  const u = tolePliee([[160.4, -8.6], [164.95, -8.6], [164.95, 8.6], [160.4, 8.6]], 0.3, 2.95, { rp: 0.7, trous: { 1: [carre(4.33, 0, 6.6, 4.5, 0.6), carre(12.87, 0, 6.6, 4.5, 0.6)] } });
  api.part('6', T(G(T(u, null, [PI / 2, 0, 0])), [0, p(-9.35), 0]), [0.3, 0.18, 0]);
  for (const x of [52.25, 142.25]) for (const s of [1, -1]) { const g = G(pion()); g.scale.z = s; api.part('7', T(G(g), [p(x), 0, 0]), [0, 0.35, 0], { noLabel: x > 60 || s < 0 }); }
  for (const s of [1, -1]) api.part('8', fondre(pave(45.4, 47.05, -7.95, -0.75, s * Z, s * 22.7, R, 0.35), cordon([[45.3, -0.9, s * (Z + 0.05)], [45.3, -7.8, s * (Z + 0.05)]], 0.012)), [0, 0, s * 0.8], { noLabel: s < 0 });
  // Oreilles de rattache de la cassette, sur l'aile à 30°, à 14-5/16 po de la pointe.
  for (const s of [1, -1]) {
    const c = Math.cos(rad(30)), n = Math.sin(rad(30)), P0 = [3.6, 4.4], pt = (u, v) => [P0[0] + u * c - v * n, s * (P0[1] + u * n + v * c)];
    api.part('9', fondre(enPlan([[...pt(14.31, 0), 0], [...pt(21.2, 0), 0], [...pt(21.2, 2.75), 0.5], [...pt(14.31, 2.75), 0.5]], -10.55, -9.05, R, [[...pt(15.95, 1.35), 0.72], [...pt(19.85, 1.35), 0.72]]),
      cordon([[...pt(14.4, 0.05), 0], [...pt(21.1, 0.05), 0]].map(([x, z]) => [x, -9, z]), 0.012)), [-0.1, 0, s * 0.8], { noLabel: s < 0 });
  }
  // Caisson des moteurs de roue : tôle du haut (ouvertures de visite), tôle du bas, platines de 1-1/4 po.
  const L = 24.34, U = CAISSON[1][0] * 0.975, dessus = [carre(-U, 0, 10.1, 12, 0.7)];
  for (const s of [1, -1]) { dessus.push([[-U - 5.1, 24 * s, 0.7], [-U + 5.1, 24 * s, 0.7], [-U + 5.1, 17.6 * s], [-U - 2.8, 17.6 * s], [-U - 2.8, 20.1 * s, 0.6], [-U - 5.1, 20.1 * s, 0.6]]); }
  const cote2 = [carre(5.8, 22, 6.6, 3.6, 0.8), carre(5.8, -22, 6.6, 3.6, 0.8)];
  api.part('10', fondre(caissonHaut(ax, ay, L, { dessus, avant: cote2.map((c) => c.map(([u2, z]) => [u2 - 0.4, z])), arriere: [...cote2, carre(5.8, 0, 3.9, 7.7, 0.8), [8.0, -4.72, 0.62]] }),   // trou du drain à côté de la fenêtre
    ...[1, -1].flatMap((s) => [cordon([...CAISSON, CAISSON[0]].map(([x, y]) => [ax + x * 1.015, ay + y * 1.02, s * (Z + 0.1)]), 0.016)])), [0, 0.55, 0]);
  api.part('11', fondre(caissonBas(ax, ay, L)), [0, -0.4, 0]);
  for (const s of [1, -1]) api.part('12', fondre(platine(ax, ay, s > 0 ? L : -L - 1.25, s > 0 ? L + 1.25 : -L), cordon([...CAISSON, CAISSON[0]].map(([x, y]) => [ax + x * 0.98, ay + y, s * (L + 0.05)]), 0.012)), [0, 0, s * 0.75], { noLabel: s < 0 });
  // Cloison de raccords pendue au bord avant de l'ouverture centrale (coupe G-G).
  api.part('13', enTravers([[-1.55, -4.58], [-0.62, -4.9, 0.3], [-0.62, -6.2, 0.3], [-1.03, -7.0], [-1.03, -12.1, 0.3], [1.03, -12.1, 0.3], [1.03, -8.2], [1.55, -4.58]], ax + 4.75, ax + 5.12, R, [[0, -7.75, 0.4], [0, -9.25, 0.57], [0, -11.1, 0.67]]), [0.1, 0.75, 0]);
  // Barres rondes de protection des boyaux : traverses, fenêtre arrière du caisson, fenêtres des quatre bouts.
  api.part('14', bordure(39.65, 0, -9.6, 9.7, 4.1), [0.12, 0.3, 0]);
  api.part('14', bordure(67.05, 0, -9.6, 9.7, 4.1), [-0.12, 0.3, 0], { noLabel: true });
  const incl = (s, cz, w) => barreRonde(carre(cz, 0, w, w > 5 ? 3.6 : 6.3, 0.75).map(([z, v]) => { const y = ay + 2.7 + v; return [ax + s * (10.15 - ((y - ay + 2.95) / 11) * 1.85) * 0.975, y, z]; }), 0.24, R, true, 32);
  api.part('14', incl(-1, 0, 7.4), [-0.3, 0.2, 0], { noLabel: true });
  api.part('14', G(incl(-1, 22, 3.3)), [-0.3, 0, 0.75], { noLabel: true });
  api.part('14', G(incl(-1, -22, 3.3)), [-0.3, 0, -0.75], { noLabel: true });
  api.part('14', G(incl(1, 22, 3.3), incl(1, -22, 3.3)), [0.3, 0, 0], { noLabel: true });
  // Barre en « U » dans la grande fenêtre de la platine (coupe C-C) : fond à 3-5/8 po du bas de la fenêtre.
  api.part('15', fondre(barreRonde([[10.25, -3.4, -5.6], [10.25, -3.4, -4.6], [10.1, -3.7, -4.3], [9.6, -5, -4.25], [9.5, -8.6, -4.25], [9.5, -9.4, -3.7], [9.5, -9.48, 0], [9.5, -9.4, 3.7], [9.5, -8.6, 4.25], [9.6, -5, 4.25], [10.1, -3.7, 4.3], [10.25, -3.4, 4.6], [10.25, -3.4, 5.6]], 0.25, R, false, 60)), [-0.35, 0.1, 0]);
  // Blindage ventral : sous les flancs, bords découpés, deux fentes de lavage, bord avant en « V ».
  const pente = Math.atan((21.25 - 14.7) / (82.97 - 7.75)), c = Math.cos(pente), bord = [[17.45, 11.6], [25.3, 15.7], [28.5, 13.9, 2.5], [32.8, 14.2, 2.5], [35.9, 18.45, 0.6], [44, 18.45, 0.6], [46.6, 14.55, 1.2], [56, 14.55, 1.2], [58.6, 18.45, 0.6], [67, 18.45, 0.6], [69.4, 14.5, 1.2], [76.6, 14.5, 1.2], [79, 18.45, 0.6], [84, 18.45]];
  const pl = enPlan([...bord, [76.3, 0], ...[...bord].reverse().map(([x, z, r]) => [x, -z, r ?? 0])].map(([x, z, r]) => [(x - 17.45) / c, z, r ?? 0]), -0.4, 0, R, [oblong(16.4, 0, 8.55, 2.07), oblong(43.3, 0, 8.55, 2.07)]);
  api.part('16', T(G(pl), pp([[17.45, bas(17.45) - 0.03, 0]])[0], [0, 0, pente]), [0, -0.35, 0]);
  return { view: { dir: [0.75, 0.62, 0.8] } };
}
