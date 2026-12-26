// P246 ensemble moteur (P246 à P259), bâti dans le repère de la machine : à poser en [0, 0, 0].
// Cotes : cinq vues d'équerre de P248 ; détails : P250, P252, P254, P256, P258 ; branchements : P502, P506, P510, P512.
import { S, G, T, V, PI, rr, conge, tz, tx, ty, dir, hexa, plein6, cylD, rond, vis1, rondelle, ecrou, tuyau, tourne, pave, C, chantier, collierT, collierU, allege, prise, droit, coudeP, coude45, te, bride, durite } from './base.js';
import { poser, prisesDe, vanne } from '../outils.js';
import { VIL, PIEDS, ISO, moteur, supports } from './moteur.js';
import { O266, O270 } from './refroid.js';
import { O268, O272, O274, bandage } from './circuits.js';
import { O276, POSE, M260, en260, PA, PB, ASP, REF, FASP, PG, BL, MU, pompe90, pompe60, aspiration, moteurVentilateur, pompeEngrenages, blocSurp, multiplicateur, collierBande, raccordsSurp } from './hydro.js';

const [X, Y] = VIL, RG = 'rougeMRI', UP = [0, 1, 0], BAS = [0, -1, 0];
const plus = (p, d, k) => V(p).addScaledVector(V(d), k).toArray();
const en262 = (x, y, z) => [x + POSE.P262[0][0], y + POSE.P262[0][1], z + POSE.P262[0][2]];
/** Cartouche de clapet ou de limiteur : six-pans, corps, vis de réglage et contre-écrou. */
const cartouche = (p, d, s = 0.0318, L = 0.05, reglage = true) => G(plein6(p, d, s, 0.016, 'zinc'), rond(plus(p, d, 0.016), d, [[0, 0], [s * 0.42, 0], [s * 0.42, L * 0.55], [s * 0.36, L * 0.6], [0, L * 0.6]], 'zinc', 24), ...(reglage ? [hexa(plus(p, d, 0.016 + L * 0.6), d, 0.0143, 0.006), cylD(plus(p, d, 0.016 + L * 0.6), d, 0.004, 0.018, 'zinc', 12)] : []));
/** Clapet anti-retour en ligne : corps rond, six-pans aux deux bouts ; le long de d. */
const clapet = (p, d, L = 0.075, r = 0.0145) => G(plein6(p, d, r * 2, 0.015, 'zinc'), rond(plus(p, d, 0.015), d, [[0, 0], [r * 0.98, 0], [r * 0.98, L - 0.03], [0, L - 0.03]], 'zinc', 24), plein6(plus(p, d, L - 0.015), d, r * 2, 0.015, 'zinc'));

export const P246 = (api, opts = {}) => {
  const a0 = allege(!!opts.ensemble), { pt, pr, e } = chantier(api, opts, [0, 0, 0]), q = {}, n = e ? 20 : 36, sub = { monte: true, ensemble: e };
  const b1 = (ref, p, d, D, L, ecl, i = 0, o = {}) => pt(ref, vis1(p, d, D, L), ecl, { noLabel: i > 0, ...o });
  /** Vis avec ses rondelles : l'empilage part de la portée p vers d ; rondelles de la portée à la tête. */
  const pile = (ref, l, D, L, ronds, ecl, o = {}) => l.forEach(([p, d], i) => { let k = 0; const dd = V(d).multiplyScalar(0.035).toArray(), ec = (j) => ecl.map((c, a) => c + dd[a] * j); ronds.forEach((w, j) => { pt(w, rondelle(plus(p, d, k), d, D), ec(j + 1), { noLabel: i > 0, cache: true }); k += D * 0.2; }); b1(ref, plus(p, d, k), d, D, L, ec(ronds.length + 1), i, o); });
  const fit = (ref, f, nom, ecl, o = {}) => { pt(ref, f.o, ecl, o); if (nom) q[nom] = f.q; return f; };

  // ---------------------------------------------------------------- moteur et ses supports
  pt(2, moteur(e), [0, 0, 0]); pt(36, supports(e), [0, -0.35, 0]);
  pile(85, PIEDS.map(([x, y, z], i) => [[x, y + ISO + (i < 2 ? 0.026 : 0.013), z], UP]), 0.019, 0.114, [89], [0, 0.1, 0]);
  PIEDS.forEach(([x, y, z], i) => { pt(96, rondelle([x, y - 0.032, z], BAS, 0.019), [0, -0.46, 0], { noLabel: i > 0, cache: true }); pt(98, ecrou([x, y - 0.036, z], BAS, 0.019), [0, -0.5, 0], { noLabel: i > 0, cache: true }); });
  const iso = PIEDS.flatMap(([x, y, z]) => [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [[x + a * 0.042, y + 0.013, z + b * 0.042], UP]));
  pile(78, iso.filter((_, i) => i !== 9 && i !== 11), 0.0111, 0.019, [94], [0, -0.2, 0]); pile(79, [iso[9], iso[11]], 0.0111, 0.0254, [94], [0, -0.2, -0.05]);
  // patte du collier de boyau sur l'isolateur arrière droit
  { const [x, y, z] = PIEDS[2]; pt(39, [pave(x - 0.055, x + 0.055, y + 0.0128, y + 0.0165, z - 0.055, z - 0.03, RG, 0.001), pave(x - 0.02, x + 0.02, y - 0.09, y + 0.0165, z - 0.0585, z - 0.055, RG, 0.001), tz(rr(0.04, 0.03, 0.006, 3, x, y - 0.09), 0.0035, RG, { z: z - 0.0568, trous: [[x, y - 0.09, 0.0055]] })], [0.1, -0.1, -0.12]); }
  // vis M16 du carter de volant aux supports arrière, rondelles à cames par paires
  const s1 = [1, -1].flatMap((s) => [0.06, 0.15].flatMap((h) => [1, -1].map((c) => [[s > 0 ? -1.364 : -1.836, 1.416 + h, -0.205 + c * 0.034], [s, 0, 0]])));
  pile(1, s1, 0.016, 0.04, [95, 95], [0, 0, 0]);
  pt(37, [rond([-1.36, 1.763, -0.187], [0, 0, -1], [[0, 0], [0.011, 0], [0.011, 0.012], [0, 0.012]], 'zinc', 16), pave(-1.392, -1.328, 1.746, 1.78, -0.222, -0.199, 'brass', 0.004), ...[[1, 0, 0], [-1, 0, 0]].map((d) => droit(plus([-1.36, 1.763, -0.2105], d, 0.032), d, 6, 'brass').o), droit([-1.36, 1.78, -0.2105], UP, 6, 'brass').o], [0.12, 0.2, -0.1]);
  pt(13, bandage(e), [-0.2, 0.1, -0.35]);
  // vidange d'huile du moteur : adaptateur au carter, robinet déporté
  fit(18, droit([-1.65, 1.21, 0], BAS, 12), 'vidangeHuile', [0, -0.3, 0]);
  { const g = vanne(0.022, { corps: 'brass', levier: 'zinc' }); g.position.set(-1.153, 1.293, 0.414); g.rotation.y = PI / 2; pt(27, g, [0.35, -0.15, 0.2]); }

  // ---------------------------------------------------------------- pompes
  // bossages usinés de la pompe de 90 cm3 : rejoignent la fonte derrière la face du raccord (distances relevées par outils/preuve-bouts.mjs)
  const embase = (p, d, r, l) => rond(p, d, [[0, -l], [r, -l], [r, 0.0008], [0, 0.0008]], 'blackCast', r > 0.012 ? 20 : 12);
  pt(3, G(pompe90(e), embase([X + 0.103, 1.505, -0.45], [1, 0, 0], 0.017, 0.013), embase([-1.777, 1.419, -0.455], [-1, 0, 0], 0.0085, 0.007), embase([-1.777, 1.591, -0.455], [-1, 0, 0], 0.0085, 0.007), embase([-1.655, 1.413, -0.585], BAS, 0.0135, 0.010)), [0, 0, -0.3]); pt(5, pompe60(e), [0, 0, -0.62]); pt(14, rond([X, Y, -0.627], [0, 0, 1], [[0.048, -0.0015], [0.0515, -0.0015], [0.0515, 0.0015], [0.048, 0.0015], [0.048, -0.0015]], 'rubber', 40), [0, 0, -0.46], { cache: true });
  pile(84, [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [[X + a * 0.081, Y + b * 0.078, -0.349], [0, 0, -1]]), 0.019, 0.05, [89, 93], [0, 0, -0.12]);
  pile(81, [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [[X + a * 0.093, Y + b * 0.022, -0.643], [0, 0, -1]]), 0.0127, 0.0445, [92], [0, 0, -0.42]);
  // brides de 1 po code 62 : pompe de translation (2), collecteur (4) ; bride de 2 po et de 1 po code 61 de la pompe de service
  const br = [[PA, UP, 'pompe_C', [0.16, 0, -0.3]], [PB, UP, 'pompe_D', [-0.2, 0, -0.3]], ...[['A', -0.035, -0.055], ['B', 0.036, -0.055], ['1A', -0.035, 0.034], ['1B', 0.036, 0.034]].map(([k, x, z]) => [{ p: en260(x, -0.0985, z), d: [1, 0, 0] }, [0, 0, 1], { A: 'pompe_A', B: 'pompe_B', '1A': 'filtre_C', '1B': 'filtre_D' }[k], [-0.12, -0.1, 0]])];
  // code 62 : 57 x 27,8 mm d'entraxe
  br.forEach(([o, u, nom, ecl], i) => { const f = i < 2 ? bride(o.p, o.d, u, 0.019, 0.0111) : bride(o.p, o.d, u, 0.0165, 0.0095, { e1: 0.022, e2: 0.0118 }); pt(74, f.o, ecl, { noLabel: i > 0 }); q[nom] = f.q; });
  pt(15, aspiration(e), [0.3, 0, -0.62]); pt(73, bride(ASP.p, ASP.d, UP, 0.032, 0.0127, { e1: 0.0389, e2: 0.0214, h: 0.024 }).o, [0.2, 0, -0.62]); q.aspiration = prise(FASP.p, FASP.d);
  fit(68, droit(plus(REF.p, REF.d, 0.012), REF.d, 12), 'pompe60_P', [-0.25, 0, -0.62]); pt(72, bride(REF.p, REF.d, UP, 0.0185, 0.0095, { e1: 0.0262, e2: 0.0131, h: 0.016 }).o, [-0.14, 0, -0.62]);
  fit(57, coudeP([-1.60, 1.637, -0.82], UP, [-1, 0, 0], 16), 'pompe60_drain', [0, 0.14, -0.62]); fit(57, coudeP([PG.hS[0], PG.hS[1], PG.hS[2]], BAS, [0.4, 0, 1], 16), 'pompeEng_S', [0.2, -0.1, 0], { noLabel: true });
  fit(56, coudeP([-1.60, 1.413, -0.585], BAS, [0.3, 0, -1], 12), 'pompe90_drainBas', [0, -0.12, -0.3]);
  fit(58, coudeP([X + 0.103, 1.505, -0.45], [1, 0, 0], BAS, 20), 'pompe90_gavage', [0.14, 0, -0.3]);
  fit(67, droit([-1.517, 1.609, -0.485], UP, 16), 'pompe90_drain', [0, 0.14, -0.3]); pt(71, plein6([X + 0.045, 1.598, -0.40], UP, 0.027, 0.011, 'zinc'), [0.04, 0.14, -0.3]);
  // petits orifices de commande : pompe de 90 cm3 et pompe de 60 cm3
  [[[-1.546, 1.624, -0.596], UP], [[-1.654, 1.632, -0.596], UP]].forEach(([p, d], i) => fit(60, droit(p, d, 6), `pompe90_X${i + 1}`, [0, 0.12, -0.3], { noLabel: i > 0 }));
  fit(60, droit([-1.511, 1.622, -0.83], [1, 0, 0], 6), 'pompe60_LS', [0.12, 0.04, -0.62], { noLabel: true });
  [[[-1.466, 1.575, -0.60], [1, 0, 0]], [[-1.69, 1.606, -0.484], UP], [[-1.777, 1.419, -0.455], [-1, 0, 0]], [[-1.777, 1.591, -0.455], [-1, 0, 0]], [[-1.60, 1.434, -0.71], BAS]].forEach(([p, d], i) => fit(62, droit(p, d, 6), `pompe_M${i + 1}`, [d[0] * 0.12, d[1] * 0.12, -0.45], { noLabel: i > 0 }));
  { const g = [-1.531, 1.624, -0.552], u = UP, d = [-1, 0, 0]; pt(26, rond(g, u, [[0, 0], [0.0045, 0], [0.0045, 0.005], [0, 0.005]], 'brass', 12), [-0.2, 0, -0.3], { cache: true }); fit(64, droit(plus(g, u, 0.001), u, 6), 'pompe90_pilote', [0, 0.14, -0.3]);
    const a = droit([-1.709, 1.588, -0.556], d, 4), r1 = droit(plus(a.q.p.toArray(), d, -0.001), d, 6), c = coudeP(plus(r1.q.p.toArray(), d, -0.001), d, UP, 6); pt(17, a.o, [-0.14, 0, -0.3]); pt(45, r1.o, [-0.18, 0, -0.3]); fit(43, c, 'pompe90_commande', [-0.22, 0, -0.3]); }
  // noms des orifices de la pompe de 90 cm3 d'après P506 ; les anciens noms restent
  Object.assign(q, { pompe90_MA: q.pompe90_X1, pompe90_MB: q.pompe90_X2, pompe90_G: q.pompe90_pilote, pompe90_T2: q.pompe90_drain, pompe90_Fe: q.pompe90_drainBas, pompe90_Fa: prise([-1.655, 1.413, -0.585], BAS), pompe90_S: q.pompe90_gavage, pompe90_PS: q.pompe_M2, pompe90_piloteX1: q.pompe_M3, pompe90_piloteX2: q.pompe_M4, pompe90_Z: q.pompe90_commande });
  // pompe à engrenages du ventilateur
  pt(6, pompeEngrenages(e), [0.25, 0, 0]); fit(53, coude45(PG.hP, UP, [0.4, 0, 1], 12), 'pompeEng_P', [0.2, 0.12, 0]);

  // ---------------------------------------------------------------- collecteur de translation P260 (4) sur la console de P274
  const c4 = api.sub('P260', sub); M260.decompose(c4.position, c4.quaternion, c4.scale); pt(4, c4, [-0.2, 0, 0], { brut: true });
  ['DRAIN', 'PILOTE', 'P1', 'P2', 'P3'].forEach((k, i) => { const o = prisesDe(c4)[k] || {}; const s = { DRAIN: [0, 0, 1], PILOTE: [0, 0, -1], P1: [0, 0, -1], P2: [0, 0, -1], P3: [-1, 0, 0] }[k]; fit(54, coudeP(o.p, o.d, s, 6), `translation_${k}`, [-0.24, 0, 0], { noLabel: i > 0 }); });
  const r = raccordsSurp(), nn = (i) => ({ noLabel: i > 0 });
  [r.s2A, r.s2B].forEach((f, i) => pt(63, f.o, [-0.1, 0, 0], nn(i)));
  pile(80, [[-0.055, 1.448], [0.055, 1.448], [-0.055, 1.253], [0.055, 1.253]].map(([a, y]) => [[-2.2955 + a, y, -0.606], [0, 0, 1]]), 0.0127, 0.032, [88, 92], [-0.2, 0, 0.1]);
  pile(80, [[-2.158, -0.775], [-2.158, -0.70], [-2.434, -0.775], [-2.434, -0.70]].map(([x, z]) => [[x, 1.1005, z], UP]), 0.0127, 0.032, [88, 92], [-0.2, -0.1, 0]);

  // ---------------------------------------------------------------- distributeur P262 (23)
  const c23 = poser(api, 'P262', ...POSE.P262, sub); pt(23, c23, [0.35, 0.15, 0], { brut: true });
  let k65 = 0; for (const k of [1, 2, 4, 5]) for (const c of ['A', 'B']) { const o = prisesDe(c23)[c + k]; fit(65, droit(o.p, o.d, 6), `distributeur_${c}${k}`, [0.24, 0.15, 0], nn(k65++)); }
  pt(66, r.A3.o, [0.24, 0.15, 0]); pt(66, r.B3.o, [0.24, 0.15, 0], nn(1));
  ['LS', 'LX'].forEach((k, i) => { const o = prisesDe(c23)[k]; fit(61, droit(o.p, o.d, 6), `distributeur_${k}`, [0.35, 0.15 + (i ? -0.08 : 0.08), 0.05], nn(i)); });
  fit(67, droit(en262(-0.107, 0.13, -0.036), [-1, 0, 0], 12), 'distributeur_P', [0.24, 0.2, 0], nn(1)); pt(67, r.T1.o, [0.24, 0.2, 0], nn(2));
  pt(46, r.tv.o, [0.2, 0.24, 0]); q.distributeur_T = r.tv.q[1]; pt(42, r.rv.o, [0.2, 0.3, 0]);

  // ---------------------------------------------------------------- surpression de la translation : bloc 21, plaque 40, multiplicateur 16
  pt(21, blocSurp(e), [0, 0.3, -0.45]); pt(40, [tz(conge([[-1.662, 1.763], [-1.526, 1.763], [-1.526, 2.044], [-1.662, 2.044]], 0.006, 3), 0.0065, RG, { z: -0.67, trous: [[-1.562, 2.02, 0.007], [-1.628, 2.02, 0.007], ...[-1.62, -1.568].flatMap((x) => [1.79, 1.91].map((y) => [x, y, 0.0052]))] }), pave(-1.662, -1.526, 1.988, 1.9945, -0.7455, -0.667, RG, 0.001), tz(conge([[-1.662, 1.988], [-1.526, 1.988], [-1.526, 2.044], [-1.662, 2.044]], 0.006, 3), 0.0065, RG, { z: -0.7423, trous: [[-1.562, 2.02, 0.007], [-1.628, 2.02, 0.007]] })], [0, 0.42, -0.3]);
  pile(77, [-1.62, -1.568].flatMap((x) => [1.79, 1.91].map((y) => [[x, y, -0.6667], [0, 0, 1]])), 0.0095, 0.0318, [87, 90], [0, 0.4, -0.2]);
  Object.values(r.c).forEach((c, i) => pt(55, c.o, [i < 2 ? 0.08 : i < 4 ? -0.08 : 0, 0.3, i > 3 ? -0.54 : -0.45], nn(i)));
  pt(52, r.t.o, [0.1, 0.33, -0.45]); r.red.forEach((c, i) => pt(42, c.o, [0.12, 0.33 + (i ? -0.06 : 0.06), -0.45], nn(1)));
  [[-1.60, 1.90], [-1.56, 1.80]].forEach(([x, y], i) => { pt(12, [plein6([x, y, BL.z0], [0, 0, -1], 0.0175, 0.012, 'zinc'), rond([x, y, BL.z0 - 0.012], [0, 0, -1], [[0, 0], [0.0075, 0], [0.0075, 0.012], [0, 0.012]], 'zinc', 16), rond([x, y, BL.z0 - 0.024], [0, 0, -1], [[0, 0], [0.0092, 0], [0.0092, 0.016], [0.008, 0.018], [0, 0.018]], 'black', 20)], [0, 0.3, -0.56], nn(i)); });
  [-1.62, -1.568].forEach((x, i) => pt(22, cartouche([x, BL.y1, -0.755], UP, 0.0254, 0.042), [0, 0.42, -0.45], nn(i)));
  pt(16, multiplicateur(e), [0.1, -0.2, -0.45]); [MU.x0 + 0.075, MU.x1 - 0.075].forEach((x, i) => pt(10, collierBande(x, e), [0.1, -0.3, -0.45], nn(i)));
  Object.values(r.i69).forEach((c, i) => pt(69, c.o, [i < 2 ? 0.16 : 0.04, -0.2, -0.45], nn(i))); Object.values(r.i44).forEach((c, i) => pt(44, c.o, [i < 2 ? 0.22 : -0.02, -0.2, -0.45], nn(i)));
  const tr = poser(api, 'P276', O276, null, { ...sub }); pt(41, tr, [0, 0.12, -0.8], { brut: true });

  // ---------------------------------------------------------------- filtres à haute pression (28), supports 30 et 31, retour 7 et 8
  const F1 = poser(api, 'P264', ...POSE.P264a, sub), F2 = poser(api, 'P264', ...POSE.P264b, sub);
  pt(28, F1, [-0.1, 0.1, -0.35], { brut: true }); pt(28, F2, [-0.1, 0.1, 0.35], { brut: true, noLabel: true });
  const oreilles = (xa, xb, z, xs) => tz(conge([[xa, 1.988], [xb, 1.988], [xb, 2.044], [xa, 2.044]], 0.006, 3), 0.0065, RG, { z, trous: xs.map((x) => [x, 2.022, 0.007]) });
  pt(30, [tz(conge([[-1.888, 1.80], [-1.764, 1.80], [-1.764, 1.995], [-1.888, 1.995]], 0.008, 3), 0.0065, RG, { z: -0.7975 }), pave(-1.888, -1.75, 1.988, 1.9945, -0.8007, -0.667, RG, 0.001), oreilles(-1.872, -1.75, -0.67, [-1.777, -1.843]), oreilles(-1.872, -1.75, -0.7423, [-1.777, -1.843])], [-0.1, 0.25, -0.35]);
  pt(31, [pave(-2.276, -2.085, 1.952, 1.9585, 0.383, 0.7485, RG, 0.001), ...[0.7452, 0.673].map((z) => tz(conge([[-2.276, 1.955], [-2.085, 1.955], [-2.085, 2.042], [-2.276, 2.042]], 0.006, 3), 0.0065, RG, { z, trous: [[-2.242, 2.022, 0.007], [-2.112, 2.022, 0.007]] })), tx(conge([[0.383, 1.70], [0.668, 1.70], [0.668, 1.955], [0.383, 1.955]].map(([z, y]) => [z, y]), 0.01, 3), 0.0065, RG, { x: -2.1295 })], [-0.1, 0.25, 0.3]);
  // 7/16 : filtres et tête de retour sur leurs supports
  pile(79, [...[-1.853, -1.799].map((x) => [[x, 1.915, -0.8008], [0, 0, -1]]), [[-1.826, 1.86, -0.8008], [0, 0, -1]], ...[0.565, 0.615].map((z) => [[-2.1328, 1.815, z], [-1, 0, 0]]), ...[0.41, 0.50].map((z) => [[-2.1262, 1.845, z], [1, 0, 0]])], 0.0111, 0.0254, [91], [-0.1, 0.14, 0]);
  { const m = 'castAlu', x = -2.207; pt(7, [tx(conge([[0.365, 1.80], [0.645, 1.80], [0.645, 1.865], [0.62, 1.883], [0.39, 1.883], [0.365, 1.865]], 0.012, 4), 0.148, m, { x, bevel: 0.004 }), ...[0.435, 0.575].map((z) => rond([x, 1.80, z], BAS, [[0, 0], [0.068, 0], [0.066, 0.012], [0, 0.012]], m, n)), ...[[0, 0, 1], [0, 0, -1]].map((d) => rond([x, 1.842, 0.505 + d[2] * 0.14], d, [[0, 0], [0.029, 0], [0.029, 0.008], [0, 0.008]], m, 24)), pave(x - 0.045, x + 0.045, 1.88, 1.8875, 0.40, 0.61, m, 0.004)], [-0.25, 0.1, 0.2]);
    [0.435, 0.575].forEach((z, i) => pt(8, rond([x, 1.79, z], BAS, [[0, 0], [0.066, 0], [0.0695, 0.003], [0.0695, 0.012], [0.068, 0.014], [0.068, 0.145], [0.064, 0.158], [0.05, 0.164], [0, 0.164]], 'white', n), [-0.25, -0.12, 0.2], nn(i)));
    pile(76, [[-0.033, 0.415], [0.033, 0.415], [-0.033, 0.595], [0.033, 0.595]].map(([a, z]) => [[x + a, 1.8875, z], UP]), 0.0095, 0.0254, [90], [-0.25, 0.14, 0.2]);
    fit(48, coudeP([x, 1.842, 0.357], [0, 0, -1], [0, 0.4, -0.001 + 0], 16), 'retour_E', [-0.25, 0.1, 0.05]);
    const a = droit([x, 1.842, 0.653], [0, 0, 1], 16); pt(50, a.o, [-0.25, 0.1, 0.32]); fit(99, coude45(plus(a.q.p.toArray(), [0, 0, 1], -0.002), [0, 0, 1], [0, -1, 0], 16), 'retour_S', [-0.25, 0.1, 0.4]);
    const p9 = [x - 0.074, 1.84, 0.505]; pt(70, [hexa(p9, [-1, 0, 0], 0.017, 0.008, 'brass'), tuyau([p9, plus(p9, [-1, 0, 0], 0.018), plus(plus(p9, [-1, 0, 0], 0.018), UP, 0.02)], 0.0075, 'brass', { rc: 0.008, radial: 12 })], [-0.32, 0.1, 0.2]); pt(9, [cylD([p9[0] - 0.018, 1.858, 0.505], UP, 0.006, 0.01, 'brass', 14), rond([p9[0] - 0.018, 1.866, 0.505], UP, [[0, 0], [0.02, 0], [0.021, 0.004], [0.021, 0.02], [0, 0.02]], 'black', 28), cylD([p9[0] - 0.018, 1.8862, 0.505], UP, 0.0185, 0.0006, 'white', 28)], [-0.32, 0.2, 0.2]); }
  // raccords des filtres : coudes n° 12 aux quatre orifices
  const pf = [prisesDe(F1), prisesDe(F2)], c59 = (o, s, nom, ecl, i) => fit(59, coudeP(o.p, o.d, s, 12), nom, ecl, nn(i));
  c59(pf[0].entree, BAS, 'filtre1_E', [0, 0.1, -0.35], 0); c59(pf[0].sortie, BAS, 'filtre1_S', [-0.2, 0.1, -0.35], 1); c59(pf[1].entree, [0.3, -1, 0], 'filtre2_E', [-0.05, 0.1, 0.25], 1);
  const s2 = c59(pf[1].sortie, BAS, null, [-0.05, 0.1, 0.42], 1), t2 = te(plus(s2.q.p.toArray(), s2.q.d.toArray(), -0.002), [0, -1, 0], [1, 0, 0], 12); pt(46, t2.o, [-0.05, 0.02, 0.45], nn(1)); 
  // P256 et P506 : branche de côté = clapet 24 et coude 47 (avance, boyau 101) ; branche du bas = 51, clapet 25 et 49 (collecteur de pression, boyau 91)
  const s51 = (w, ecl, i) => { const d = w.d.toArray(), g = plus(w.p.toArray(), d, -0.002); pt(51, G(plein6(g, d, 0.032, 0.02, 'zinc'), cylD(plus(g, d, 0.02), d, 0.0105, 0.012, 'zinc', 16)), ecl, nn(i)); return [plus(g, d, 0.03), d]; };
  { const [g, d] = s51(t2.q[0], [0.02, 0.02, 0.45], 0); pt(24, clapet(g, d, 0.06, 0.0165), [0.05, 0.02, 0.45]); const k = coudeP(plus(g, d, 0.062), d, BAS, 12); pt(47, k.o, [0.12, 0.02, 0.45]); q.filtre2_a = k.q; }
  { const [g, d] = s51(t2.q[1], [-0.05, -0.05, 0.45], 1); pt(25, clapet(g, d, 0.06, 0.0165), [-0.05, -0.11, 0.45]); fit(49, droit(plus(g, d, 0.062), d, 12), 'filtre2_S', [-0.05, -0.17, 0.45]); }

  // ---------------------------------------------------------------- étriers du tube de l'auvent : 1/2 po, traversant les deux oreilles
  const tra = [[-1.562, 2.02, -0.667], [-1.628, 2.02, -0.667], [-1.777, 2.022, -0.667], [-1.843, 2.022, -0.667], [-2.242, 2.022, 0.7484], [-2.112, 2.022, 0.7484]];
  tra.forEach((p, i) => { const D = 0.0127, d = [0, 0, 1], a = i > 3 ? [p[0], p[1], 0.6697] : [p[0], p[1], -0.7455], ecl = [0, 0.4, i > 3 ? 0.42 : -0.2], er = [ecl[0], ecl[1], ecl[2] - 0.2];
    pt(88, rondelle(p, d, D), ecl, { noLabel: true, cache: true }); b1(i < 2 ? 82 : 83, plus(p, d, D * 0.2), d, D, 0.085, [ecl[0], ecl[1], ecl[2] + 0.05], i % 2 || i > 2 ? 1 : 0);
    pt(88, rondelle(a, [0, 0, -1], D), er, { noLabel: true, cache: true }); pt(92, rondelle(plus(a, [0, 0, -1], D * 0.2), [0, 0, -1], D), er, { noLabel: true, cache: true }); pt(97, ecrou(plus(a, [0, 0, -1], D * 0.4), [0, 0, -1], D), [er[0], er[1], er[2] - 0.05], nn(i)); });

  // ---------------------------------------------------------------- radiateur, refroidisseur, échappement, courroies, tuyauteries
  pt(29, poser(api, 'P266', O266, null, sub), [-0.7, 0, 0], { brut: true }); pt(33, poser(api, 'P270', O270, null, sub), [-0.2, 0.1, 0.8], { brut: true });
  pt(34, poser(api, 'P272', O272, null, sub), [-0.25, -0.5, 0], { brut: true }); pt(32, poser(api, 'P268', O268, null, sub), [0.1, 0, 0.4], { brut: true }); pt(35, poser(api, 'P274', O274, null, sub), [-0.2, 0.6, 0], { brut: true });
  const mv = moteurVentilateur(e); pt(11, mv.o, [-0.35, 0, 0]);
  pile(86, mv.vis.map((p) => [p, [1, 0, 0]]), 0.0095, 0.0318, [87, 90], [-0.3, 0, 0]);
  fit(56, coudeP(mv.a.p, mv.a.d, UP, 12), 'ventilateur_E', [-0.35, 0, 0.1], nn(1)); fit(67, droit(mv.b.p, mv.b.d, 12), 'ventilateur_S', [-0.35, 0, -0.1], nn(1)); fit(54, coudeP(mv.drain.p, mv.drain.d, BAS, 6), 'ventilateur_D', [-0.28, 0, 0], nn(1));
  const pc = prisesDe(api.root || {}.x || c4); void pc;

  // ---------------------------------------------------------------- remplissage du carburant : support 38, raccord cannelé 75, colliers
  const g0 = [-1.243, 1.62, -0.718], dg = V([0.25, 0.93, -0.27]).normalize().toArray(), gb = plus(g0, dg, -0.05);
  pt(38, [ty(conge([[-1.33, -0.83], [-1.18, -0.83], [-1.18, -0.65], [-1.33, -0.65]], 0.012, 4), 0.0065, RG, { y: 1.60, trous: [[g0[0], g0[2], 0.036]] }), pave(-1.333, -1.3265, 1.60, 1.665, -0.83, -0.65, RG, 0.001), rond(plus(g0, dg, -0.03), dg, [[0.0305, 0], [0.034, 0], [0.034, 0.085], [0.0305, 0.085], [0.0305, 0]], RG, n)], [0.3, 0.05, -0.2]);
  const h75 = plus(g0, [0, 1, 0], 0.012); pt(75, [hexa([-1.20, 1.6035, -0.80], UP, 0.019, 0.012, 'brass'), tuyau([[-1.20, 1.61, -0.80], [-1.20, 1.632, -0.80], [-1.165, 1.632, -0.80]], 0.0065, 'brass', { rc: 0.008, radial: 12 }), rond([-1.175, 1.632, -0.80], [1, 0, 0], [[0, 0], [0.0062, 0], [0.0072, 0.006], [0.0062, 0.0065], [0.0072, 0.0125], [0.0055, 0.018], [0, 0.018]], 'brass', 14)], [0.4, 0.08, -0.2]); void h75;
  const bas = [-1.412, 1.15, -0.358], c20 = [gb, plus(bas, UP, 0.02)];
  c20.forEach((p, i) => pt(20, collierT(p, i ? UP : dg, 0.0365, 0.019), [0.3, -0.05, -0.2], nn(i)));
  const c19 = [[[-1.158, 1.632, -0.80], [1, 0, 0]], [[-1.36, 1.15, -0.40], UP]]; c19.forEach(([p, d], i) => pt(19, collierT(p, d, 0.0092, 0.008), [0.38, -0.05, -0.2], nn(i)));
  q.remplissage = prise(gb, V(dg).negate()); q.event = prise([-1.157, 1.632, -0.80], [1, 0, 0]);
  if (!e && api.add) api.add(G(S.tube([plus(g0, dg, -0.012), gb, plus(gb, dg, -0.06), [-1.30, 1.43, -0.62], [-1.38, 1.30, -0.45], [-1.41, 1.23, -0.375], bas], 0.0362, 'rubber', { seg: 60, ends: 'none', radial: 20 }), S.tube([[-1.175, 1.632, -0.80], [-1.13, 1.625, -0.80], [-1.10, 1.57, -0.79], [-1.14, 1.42, -0.68], [-1.28, 1.24, -0.46], [-1.36, 1.17, -0.40], [-1.36, 1.13, -0.40]], 0.009, 'rubber', { seg: 60, ends: 'none', radial: 12 })));
  allege(a0);
  return { view: { dir: [1, 0.55, -1], prises: pr(q) } };
};
void dir; void tourne; void collierU; void durite; void T; void C;
