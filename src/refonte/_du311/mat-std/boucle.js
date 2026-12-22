// P104 : boucle de boyaux côté droit du mât. P106 : tuyauterie rigide d'air. P138 : boyau d'air bleu de 1 1/2 po. P102 : arrêt d'urgence à câble.
import { bague, disque, tx, ty, tz, soud, poser, alleger, cloison90, boulon, rondelle } from './leger.js';
import { G, T, P, V, PI, M, fondre, conge, tuyau } from '../outils.js';
import { prise, brancher } from '../../_commun/raccords.js';
import { S, bloc, cloison, droit, coude, ecrou, cable, ecrouT, poseur } from '../mat-tvk/commun.js';
import { brideP, ori, male, hexa, D, D24, RAIR, avance, tournant, collierBoyau, biellette, Y } from './commun.js';

const R = 'rougeMRI';
/** Place de P106 (centre du coude de 2 po) dans le repère de P104, et bas du boyau P138 : dessus du coude. */
export const POS106 = [0.52, -0.135, 0.1295], HC = 0.064;

// ---------------------------------------------------------------- tuyauterie rigide (P106)
/** Origine : centre du coude de 2 po ; ouverture vers +Y (adaptateur de P138) ; le collecteur file vers −X. */
export function P106(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), n = e ? 18 : 40, rt = 0.0302, prises = {}, ax = (r, r0, a, b, m, sg = n) => bague(r, r0, Math.min(a, b), Math.max(a, b), m, 'x', [0, 0, 0], sg);
  // 14 coude malléable à bourrelets
  p('14', [tuyau([[-0.034, 0, 0], [0, 0, 0], [0, 0.034, 0]], 0.0345, 'galva', { rc: 0.0335, radial: n, bout: false }), ax(0.0405, 0.0295, -0.064, -0.034, 'galva'), bague(0.0405, 0.0295, 0.034, HC, 'galva', 'y', [0, 0, 0], n)], [0.1, 0, 0]);
  prises.haut = prise([0, HC, 0], [0, 1, 0]);
  // 5 collecteur : tuyau de 2 po, filetages, bossages de 3/8 et de 1/2 po en dessus, 3/8 de côté
  const boss = (x, d, r, h) => ori(G(S.cyl(r, h, 'rougeMRI', { seg: e ? 12 : 24, pos: [0, h / 2, 0] }), S.cyl(r * 0.66, 0.0008, 'black', { seg: 16, pos: [0, h, 0] })), [x, d[1] * 0.0275, d[2] * 0.0275], d);
  p('5', [ax(rt, 0.0262, -0.055, -0.245, 'rougeMRI'), ax(rt - 0.001, 0.0262, -0.035, -0.055, 'steel'), ax(rt - 0.001, 0.0262, -0.245, -0.262, 'steel'), boss(-0.13, [0, 1, 0], 0.0135, 0.016), boss(-0.222, [0, 1, 0], 0.016, 0.018), boss(-0.17, [0, 0, 1], 0.0135, 0.016)], [0, 0, 0]);
  p('11', ori(G(S.cyl(0.0085, 0.014, 'zinc', { seg: 16, pos: [0, -0.004, 0] }), T(S.nut(0.0175, 0.009, 'zinc'), [0, 0.0072, 0])), [-0.17, 0, 0.0435], [0, 0, 1]), [0, 0, 0.08]);
  // 3 clapet de retenue à ressort, corps fonte à deux hexagones ; 15 mamelon ; 13 manchon ; 12 réduction ; 1 raccord tournant
  p('3', [T(S.nut(0.078, 0.026, 'castAlu', { axis: 'x' }), [-0.262, 0, 0]), S.lathe([[0.0385, -0.275], [0.0545, -0.292], [0.0545, -0.372], [0.0385, -0.392]].map(([r, x]) => [r, -x]), 'castAlu', { seg: n, axis: 'x', pos: [0, 0, 0] })].map((o, i) => (i ? T(G(o), [0, 0, 0], [0, PI, 0]) : o)).concat([T(S.nut(0.078, 0.026, 'castAlu', { axis: 'x' }), [-0.398, 0, 0]), T(ori(disque(0.007, 0, 0.0012, 'brass', 'y', [0, 0, 0], 12), [0, 0, 0], [0, 1, 0]), [-0.332, 0.0541, 0])]), [-0.08, 0, 0]);
  p('15', ax(rt - 0.0004, 0.0262, -0.4, -0.46, 'galva'), [-0.14, 0, 0]);
  p('13', [ax(0.0385, 0.0298, -0.44, -0.446, 'galva'), ax(0.0372, 0.0298, -0.446, -0.519, 'galva'), ax(0.0385, 0.0298, -0.519, -0.525, 'galva')], [-0.2, 0, 0]);
  p('12', [T(S.nut(0.062, 0.012, 'galva', { axis: 'x' }), [-0.531, 0, 0]), ax(0.0298, 0.0245, -0.5, -0.526, 'galva')], [-0.26, 0, 0]);
  { const t = tournant(e, [0, 0, 1]), pos = [-0.537, 0, 0]; // sortie JIC vers le bas
    p('1', ori(t.o, pos, [-1, 0, 0], [0, 0, 1]), [-0.36, 0, 0]); }
  // 8 mamelon, 2 clapet de 1/2 po, 10 coude ; 9 coude femelle, 7 adaptateur ; 4 clapet de 1/4 po, 6 adaptateur
  const xb = -0.222, yb = 0.0455, xc = -0.13, yc = 0.0435;
  const clapet = (L, h) => G(S.lathe([[0, 0], [h * 0.42, 0], [h * 0.42, L], [0, L]], 'brass', { seg: e ? 10 : 20 }), T(S.nut(h, L * 0.26, 'brass'), [0, L * 0.14, 0]), T(S.nut(h, L * 0.2, 'brass'), [0, L * 0.88, 0]), S.cyl(h * 0.56, L * 0.44, 'brass', { seg: e ? 12 : 26, pos: [0, L * 0.5, 0] }));
  const jic = (d, npt = 0.6) => G(S.cyl(d * 0.42, d * npt, 'zinc', { seg: 12, pos: [0, -d * npt * 0.5, 0] }), hexa(d, d * 0.45, 0), T(male(d, e), [0, d * 0.45, 0]));
  p('8', ori(jic(D[8]), [xb, yb, 0], [0, 1, 0]), [0, 0.08, 0]);
  const y10 = yb + D[8] * 0.6; // 10 : écrou tournant femelle sur le mamelon, bout MNPT vers −X
  p('10', [ori(ecrouT(D[8], e), [xb, y10, 0]), S.cyl(0.0085, 0.026, 'zinc', { seg: 14, pos: [xb, y10 + 0.03, 0] }), S.box(0.021, 0.022, 0.02, 'zinc', { r: 0.005, pos: [xb, y10 + 0.049, 0] }), S.cyl(0.0098, 0.028, 'zinc', { axis: 'x', seg: 16, pos: [xb - 0.02, y10 + 0.049, 0] })], [0, 0.14, 0]);
  const y2 = y10 + 0.049, x2 = xb - 0.026;
  p('2', ori(clapet(0.095, 0.0285), [x2, y2, 0], [-1, 0, 0]), [-0.06, 0.14, 0]);
  p('8', ori(jic(D[8]), [x2 - 0.095, y2, 0], [-1, 0, 0]), [-0.14, 0.14, 0], 1); prises.derive1 = prise([x2 - 0.095 - D[8] * 0.7, y2, 0], [-1, 0, 0]);
  p('7', ori(jic(D[6]), [xc, yc, 0], [0, 1, 0]), [0.03, 0.08, 0]);
  const y9 = yc + D[6] * 0.6;
  const w4 = [-0.927, 0, 0.375], c9 = [xc, y9 + 0.042, 0]; // presque parallèle au gros clapet, écarté vers l'extérieur
  p('9', [ori(ecrouT(D[6], e), [xc, y9, 0]), S.cyl(0.0068, 0.024, 'zinc', { seg: 12, pos: [xc, y9 + 0.024, 0] }), S.ball(0.0112, 'zinc', { pos: c9 }), ori(hexa(0.0146, 0.016, 0.008), c9, w4)], [0.03, 0.14, 0]);
  p('4', ori(clapet(0.066, 0.019), avance(c9, w4, 0.024), w4), [-0.0, 0.14, 0.05]);
  p('6', ori(jic(D[6]), avance(c9, w4, 0.09), w4), [-0.04, 0.14, 0.07]); prises.derive2 = prise(avance(c9, w4, 0.09 + D[6] * 0.7), w4);
  { const k = 0.05 + D24 * 0.25; prises.bas = prise([-0.537 - 0.082, -k, 0], [0, -1, 0]); }
  return { view: { dir: [0.25, 0.5, 1], prises } };
}

// ---------------------------------------------------------------- boucle de boyaux (P104)
export const DZ = 0.083, XM104 = 0.3165;
/** Chemin commun des boyaux et des câbles, plan (Z, Y) du repère de P104 ; dX écarte en montant (la boucle passe devant la tête). */
export const CHEMIN = [[0.0375, -0.06], [0.0125, 0.5], [0.028, 1.032], [-0.03, 1.375], [-0.16, 1.506], [-0.325, 1.53], [-0.5076, 1.5], [-0.57, 1.45], [-0.643, 1.371], [-0.665, 1.335]];
export const dX = (y) => 0.068 * Math.min(1, Math.max(0, (y - 0.1) / 0.9));
/** Sept passages, dans le même ordre que les raccords de la tablette (8, 8, 12, 12, 6, 8, 6) : deux boyaux n° 6, trois n° 8, deux n° 12, au rayon extérieur des boyaux posés par avance-std. */
export const TROUS = [[-0.083, 0.0102], [-0.054, 0.0102], [-0.019, 0.0152], [0.019, 0.0152], [0.052, 0.0092], [0.078, 0.0102], [0.103, 0.0092]];
/** Entretoise en deux demi-barres : longueur selon X, boyaux selon Y, joint dans le plan z = 0. */
function entretoise(e, L = 0.285) {
  const q = [], cb = 0.1285, tr = [[-cb, 0.0066], ...TROUS, [cb, 0.0066]], n = e ? 4 : 10;
  for (const s of [-1, 1]) { const c = [[-L / 2, 0.0003], [-L / 2, 0.0225], [L / 2, 0.0225], [L / 2, 0.0003]]; for (const [x, r] of tr.slice().reverse()) for (let i = 0; i <= n; i++) { const t = (i / n) * PI; c.push([x + Math.cos(t) * r, 0.0003 + Math.sin(t) * r]); } q.push(ty(c.map(([x, z]) => [x, s * z]), 0.033, 'plastic', { bevel: e ? 0 : 0.0008 })); }
  return q;
}
/** Origine : axe du stinger droit, hauteur des vis du chapeau supérieur du support double du milieu ; la plaque 8 s'applique sur le chapeau. */
export function P104(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), b = e ? 0 : 0.0012, prises = {}, ep = 0.0095, yt = -0.06, zb = 0.0775, zf = 0.0895;
  const c12 = [[0.359, -0.041], [0.319, -0.081], [0.244, -0.08], [0.281, -0.033]], c6 = [[0.374, -0.0745], [0.4235, -0.0735]], c8 = [0.4015, -0.0335], cb = [[0.188, -0.046], [0.445, -0.046]];
  // 8 support bas : plaque sur le chapeau, tablette percée, blocs de câble, goussets
  const o = [tz(conge([[-0.09, -0.06], [0.485, -0.06], [0.485, 0.045], [0.17, 0.045, 0.02], [0.14, 0.015, 0.02], [-0.09, 0.015]], 0.006, 4).map((q) => q), 0.012, R, { z: (zb + zf) / 2, bevel: b, trous: [[-0.0755, 0, 0.0088], [0.0755, 0, 0.0088], [0.4, 0.012, 0.0068]].filter(([x]) => x > -0.08) }),
    ty(conge([[0.13, zb + 0.001], [0.49, zb + 0.001], [0.49, DZ - 0.134], [0.13, DZ - 0.134]], 0.008, 4), ep, R, { y: yt - ep / 2, bevel: b, trous: [...c12.map(([x, z]) => [x, z + DZ, 0.0138]), ...c6.map(([x, z]) => [x, z + DZ, 0.0075]), [c8[0], c8[1] + DZ, 0.0098]] }),
    tx([[zb + 0.001, yt], [zb - 0.045, yt], [zb + 0.001, 0.035]], 0.0095, R, { x: 0.478, bevel: b }), tx([[zb + 0.001, yt], [zb - 0.04, yt], [zb + 0.001, 0.008]], 0.0095, R, { x: 0.142, bevel: b })];
  for (const [x, z] of cb) o.push(bloc(x - 0.0145, x + 0.0145, yt - 0.001, yt + 0.045, z + DZ - 0.02, z + DZ + 0.006, R, 0.002));
  // sellettes du tuyau P106 : demi-berceau soudé à la plaque et demi-chapeau
  for (const [x, r] of [[0.45, 0.0307], [0.037, 0.0388]]) { const [, yc, zc] = POS106, h = r + 0.022, demi = (s) => { const c = [[s * 0.0006, -h], [s * 0.016, -h], [s * 0.016, -r * 0.92], [s * (r + 0.0105), -r * 0.45], [s * (r + 0.0105), r * 0.45], [s * 0.016, r * 0.92], [s * 0.016, h], [s * 0.0006, h], [s * 0.0006, r]]; const m = e ? 6 : 14; for (let i = 1; i < m; i++) { const t = PI / 2 - (PI * i) / m; c.push([s * Math.cos(t) * r, Math.sin(t) * r]); } c.push([s * 0.0006, -r]); return T(tx(c, 0.0254, R, { bevel: b }), [x, yc, zc]); };
    o.push(demi(1), demi(-1), bloc(x - 0.0127, x + 0.0127, yc + r + 0.004, 0.0, zf - 0.001, zc - 0.002 - 0.0145 + 0.0145, R, 0.001)); }
  if (!e) o.push(soud([[0.135, yt + 0.001, zb], [0.485, yt + 0.001, zb]], 0.007));
  p('8', o, [0, 0, 0]);
  [-1, 1].forEach((s, i) => { const w = boulon([s * 0.0755, 0, zf], [0, 0, -1], 0.0159, 0.1207, { e }); p('18', w.vis, [0, 0, 0.24], i); p('22', w.rond, [0, 0, 0.18], i); });
  // ---- chemin
  const pt = (x, [z, y]) => [x + dX(y), y, z], tang = (i) => { const a = CHEMIN[i - 1], c = CHEMIN[Math.min(CHEMIN.length - 1, i + 1)]; return V([0, c[1] - a[1], c[0] - a[0]]).normalize(); };
  // 4 trois entretoises, livrées avec leurs six vis ; 14, 20 et 24 : les six vis de l'entretoise d'extrémité
  const VX = [-0.109, -0.0685, -0.0385, 0, 0.0385, 0.1155];
  [1, 2, 4].forEach((i, j) => { const t = tang(i), c = pt(XM104, CHEMIN[i]), q = entretoise(e);
    for (const x of VX) { q.push(ori(hexa(0.0098, 0.005), [x, 0, 0.0225], [0, 0, 1]), ori(hexa(0.0098, 0.0065), [x, 0, -0.0225], [0, 0, -1])); if (!e) q.push(S.cyl(0.0038, 0.004, 'zinc', { axis: 'z', seg: 10, pos: [x, 0, -0.031] })); }
    p('4', ori(q, c, t.toArray(), [1, 0, 0]), [0.12, 0, 0], j); });
  // 6 support haut : platine sur la face avant de la plaque de tête, bras vers l'avant qui porte l'entretoise d'extrémité
  const i5 = 8, t5 = tang(i5), c5 = pt(XM104, CHEMIN[i5]), n5 = V([1, 0, 0]).cross(t5), ref = V([1, 0, 0]), s5 = n5.y < 0 ? 1 : -1, base5 = V(c5).addScaledVector(n5, s5 * 0.0225); // côté bas (intérieur de la boucle)
  const XP = 0.1888, bz = (a) => a - 0.5006, by = (a) => a - 1.801, vis6 = [[0.117, 3.137], [0.117, 3.037], [-0.138, 3.037]];
  const arm = ori(ty(conge([[XP - c5[0] + 0.004, -0.03], [0.146, -0.03], [0.146, 0.075], [XP - c5[0] + 0.004, 0.075]], 0.006, 3), 0.0127, R, { bevel: b }), avance(base5.toArray(), n5.clone().multiplyScalar(s5).toArray(), 0.0064), n5.clone().multiplyScalar(s5).toArray(), [1, 0, 0]);
  void ref;
  const plots = [-1, 1].map((s) => ori(S.cyl(0.0145, 0.0182, R, { seg: e ? 10 : 20, pos: [0, 0, 0] }), V([XM104 + s * 0.1285 + dX(1.4), c5[1], c5[2]]).addScaledVector(t5, 0.055).addScaledVector(n5, s5 * 0.0135).toArray(), n5.toArray()));
  p('6', [...plots, tx(conge([[bz(0.16), by(2.995)], [bz(0.16), by(3.18)], [bz(0.05), by(3.18), 0.03], [bz(-0.02), by(3.205), 0.02], [bz(-0.19), by(3.205)], [bz(-0.19), by(2.995)]], 0.012, 4), 0.0127, R, { x: XP + 0.0064, bevel: b, trous: vis6.map(([z, y]) => [bz(z), by(y), 0.0104]) }), arm,
    tx([[c5[2] - 0.0, base5.y - 0.012], [c5[2] + 0.05, base5.y - 0.03], [c5[2] + 0.02, base5.y - 0.075], [c5[2] - 0.02, base5.y - 0.05]], 0.001, R, { x: XP + 0.014 })].concat(e ? [] : []), [0.0, 0.12, 0]);
  vis6.forEach(([z, y], i) => { const w = boulon([XP + 0.0127, by(y), bz(z)], [-1, 0, 0], 0.0191, 0.0445, { e }); p('19', w.vis, [0.2, 0.12, 0], i); p('23', w.rond, [0.15, 0.12, 0], i); });
  // 5 entretoise d'extrémité serrée sur le bras
  p('5', ori(entretoise(e), c5, t5.toArray(), [1, 0, 0]), [0.1, 0.2, 0]);
  const dehors = n5.clone().multiplyScalar(-s5), dedans = n5.clone().multiplyScalar(s5); let r21 = 0;
  VX.forEach((x, k) => { const m = V(c5).add(V([x, 0, 0])), w = boulon(m.clone().addScaledVector(dehors, 0.0225).toArray(), dedans.toArray(), 0.0079, 0.0762, { e, rond: 0.0016 }), q2 = m.clone().addScaledVector(dedans, 0.0352).toArray();
    p('14', w.vis, dehors.clone().multiplyScalar(0.2).toArray(), k); p('20', w.rond, dehors.clone().multiplyScalar(0.15).toArray(), k); p('20', rondelle(q2, dedans.toArray(), 0.0079, e, 0.0016), dedans.clone().multiplyScalar(0.06).toArray(), 1); p('24', ecrou(avance(q2, dedans.toArray(), 0.0016), dedans.toArray(), 0.0079), dedans.clone().multiplyScalar(0.1).toArray(), k); });
  // 3 câbles anti-fouet de 96 po, œils sertis ; bas boulonné sur les blocs de la tablette
  cb.forEach(([x], i) => { const s = i ? 1 : -1, X = XM104 + s * 0.1285, l = CHEMIN.map((q, j) => (j ? pt(X, q) : [X, yt + 0.055, q[0]])); l.splice(1, 0, [X, yt + 0.2, 0.031], [X + dX(0.3), 0.3, 0.018]);
    // bout haut : le câble traverse l'entretoise 5, son œil se boulonne au bras
    const c0 = V([X + dX(1.4), c5[1], c5[2]]), oe = c0.clone().addScaledVector(t5, 0.055); l.splice(l.length - 2, 2, c0.toArray(), c0.clone().addScaledVector(t5, 0.034).toArray());
    p('3', [cable(l, 0.0063, e), bague(0.0095, 0.0055, yt + 0.05, yt + 0.11, 'galva', 'y', [X, 0, 0.0345], e ? 10 : 18), T(tz(conge([[-0.0135, -0.0], [0.0135, 0], [0.0135, 0.052], [-0.0135, 0.052]], 0.012, 5), 0.006, 'galva', { trous: [[0, 0.016, 0.0068]] }), [X, yt + 0.0005, 0.0461]),
      ori(bague(0.0135, 0.0068, -0.0045, 0.0045, 'galva', 'y', [0, 0, 0], e ? 12 : 24), oe.toArray(), dehors.toArray())], [0.2, 0, 0], i);
    const w = boulon([X, yt + 0.0165, 0.0493], [0, 0, -1], 0.0127, 0.0381, { e }); p('16', w.vis, [0, 0, 0.12], i); p('21', w.rond, [0, 0, 0.08], r21++); p('25', ecrou([X, yt + 0.0165, 0.0169], [0, 0, -1], 0.0127), [0, 0, -0.06], i);
    const h = boulon(oe.clone().addScaledVector(dehors, 0.0045).toArray(), dedans.toArray(), 0.0127, 0.0381, { e }); p('16', h.vis, dehors.clone().multiplyScalar(0.16).toArray(), 2 + i); p('21', h.rond, dehors.clone().multiplyScalar(0.12).toArray(), r21++); p('25', ecrou(oe.clone().addScaledVector(dedans, 0.0225 + 0.0127).toArray(), dedans.toArray(), 0.0127), dedans.clone().multiplyScalar(0.1).toArray(), 2 + i); });
  // ---- raccords de la tablette
  c12.forEach(([x, z], i) => { const c = cloison90([x, yt, z + DZ], [0, 1, 0], [0, 0, -1], 12, ep, { e }); p('10', c.o, [0, 0, 0], i); prises[`bas${i + 1}`] = c.derriere;
    let q = c.devant.p.toArray(); q[1] -= 0.002; const d = D[12];
    if (i > 1) { // 12 té tournant
      const br = i === 3 ? [0, 0, -1] : [-1, 0, 0];
      p('12', ori(G(ecrouT(d, e), T(S.nut(d * 1.12, d * 1.5, 'zinc'), [0, d * 1.75, 0]), T(male(d, e), [0, d * 2.5, 0]), ori(G(S.cyl(d * 0.45, d * 0.55, 'zinc', { seg: e ? 10 : 18, pos: [0, d * 0.5, 0] }), T(male(d, e), [0, d * 0.62, 0])), [0, d * 1.75, 0], [1, 0, 0])), q, [0, 1, 0], br), [0, 0.12, 0], i - 2);
      prises[`derive${i - 1}`] = prise([q[0] + br[0] * d * 0.87, q[1] + d * 1.75, q[2] + br[2] * d * 0.87], br);
      const bq = [q[0] + br[0] * d * 0.87, q[1] + d * 1.75, q[2] + br[2] * d * 0.87], bt = [q[0], q[1] + d * 2.75, q[2]]; [[bt, [0, 1, 0], 'boucle'], [bq, br, 'derive']].forEach(([o0, dd, nom], m) => { const o1 = avance(o0, dd, -0.002);
        p('11', ori(G(ecrouT(d, e), hexa(D[8] * 1.1, D[8] * 0.5, d * 1.05), T(male(D[8], e), [0, d * 1.05 + D[8] * 0.5, 0])), o1, dd), m ? V(dd).multiplyScalar(0.08).add(V([0, 0.12, 0])).toArray() : [0, 0.2, 0], (i - 2) * 2 + m); prises[nom + (m ? i - 1 : i + 1)] = prise(avance(o1, dd, d * 1.05 + D[8] * 0.75), dd); }); }
    else prises[`boucle${i + 1}`] = c.devant; });
  c6.forEach(([x, z], i) => { const c = cloison90([x, yt, z + DZ], [0, 1, 0], i ? [1, 0, 0] : [0.55, 0, -1], 6, ep, { e }); p('9', c.o, [0, 0, 0], i); prises[`boucle${5 + i}`] = c.devant; prises[`bas${5 + i}`] = c.derriere; });
  { const c = cloison([c8[0], yt, c8[1] + DZ], [0, 1, 0], 8, ep, { e }); p('13', c.o, [0, 0, 0]); prises.boucle7 = c.devant; prises.bas7 = c.derriere; }
  // ---- 7 tuyauterie d'air P106, tenue par le collier 2 et la biellette 1
  p2(api, '7', poser(api, 'P106', POS106, null, { ensemble: e }), [0.1, -0.12, 0.08]);
  const v = (q) => q.map((a, i) => a + POS106[i]); prises.airHaut = prise(v([0, HC, 0]), [0, 1, 0]); prises.airBas = prise(v([-0.619, -0.0619, 0]), [0, -1, 0]);
  { const y2 = 0.0455 + D[8] * 0.6 + 0.049, y9 = 0.0435 + D[6] * 0.6 + 0.042, w4 = [-0.927, 0, 0.375]; prises.eau = prise(v([-0.343 - D[8] * 0.7, y2, 0]), [-1, 0, 0]); prises.graisse = prise(v(avance([-0.13, y9, 0], V(w4).normalize().toArray(), 0.09 + D[6] * 0.7)), w4); } // clapets de P106 : eau 1/2 po, graisse 1/4 po
  const xc = 0.40, aa = 0.33, rc = 0.0306, u = [0, Math.cos(aa), -Math.sin(aa)], ce = avance([xc, POS106[1], POS106[2]], u, rc + 0.0625);
  p('2', ori(collierBoyau(rc, e), [xc, POS106[1], POS106[2]], [1, 0, 0], u), [0, -0.06, 0.08]);
  const ly = 0.012 - ce[1]; p('1', T(G(biellette(ly, 0.03)), [xc, ce[1], zf + 0.0034], [0, 0, PI / 2]), [0, 0, 0.07]);
  { const w = boulon([xc, ce[1], zf + 0.017], [0, 0, -1], 0.0127, 0.0191, { e }); p('15', w.vis, [0, -0.02, 0.18]); p('21', w.rond, [0, -0.02, 0.14], r21++); }
  // sellettes en deux moitiés qui serrent le collecteur et le manchon sous la plaque : quatre vis 17
  [[0.45, 0.0307], [0.037, 0.0388]].forEach(([x, r], j) => { const zc = POS106[2], yc = POS106[1], ya = yc + r + 0.022;
    for (const s of [-1, 1]) { const y = yc + s * (r + 0.011), w = boulon([x, y, zc + 0.016], [0, 0, -1], 0.0127, 0.0508, { e }); p('17', w.vis, [0, 0, 0.2], j * 2 + (s > 0 ? 1 : 0)); p('21', w.rond, [0, 0, 0.16], r21++); } void ya; });
  return { view: { dir: [1, 0.45, 1], prises } };
}
const p2 = (api, r, o, ecl) => api.part(r, o, ecl);

// ---------------------------------------------------------------- boyau d'air bleu de 1 1/2 po (P138)
/** Bas du boyau (dessus du coude de P106) dans le repère de P138. */
export const BAS138 = [0.0735, -1.397, 0.6301];
/** Origine : centre de la face AIR de l'émerillon de P050, axe +X vers l'avant ; le bas se visse dans le coude 14 de P106. */
export function P138(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), n = e ? 16 : 36, prises = {}, k = 0.03, w = V([0, 0.5, 0.87]).normalize();
  // 5 longue bague hexagonale 2 x 1 1/2 po, 4 raccord tournant
  p('5', [T(S.nut(0.066, k, 'zinc', { axis: 'x' }), [k / 2, 0, 0]), S.cyl(0.0298, 0.026, 'zinc', { axis: 'x', seg: n, pos: [-0.013, 0, 0] })], [0.05, 0, 0]);
  const t = tournant(e, [1, 0, 0]); p('4', ori(t.o, [k, 0, 0], [1, 0, 0], w.toArray()), [0.14, 0, 0]);
  const L = 0.05 + D24 * 0.25, A = prise(avance([k + 0.082, 0, 0], w.toArray(), L), w);
  // 6 adaptateur droit
  p('6', T(G(S.cyl(0.03, 0.024, 'zinc', { seg: n, pos: [0, -0.012, 0] }), T(S.nut(0.0665, 0.021, 'zinc'), [0, 0.0105, 0]), S.cyl(0.025, 0.008, 'zinc', { seg: n, pos: [0, 0.024, 0] }), T(male(D24, e), [0, 0.027, 0])), BAS138), [0, -0.12, 0]);
  const B = prise([BAS138[0], BAS138[1] + 0.027 + D24 * 0.25, BAS138[2]], [0, 1, 0]);
  // 3 boyau bleu de 82 po : monte le long de la boucle, passe par-dessus et revient à l'émerillon
  const abs = ([y, z, x]) => [x - 0.04, y - 3.127, z], via = [[3.262, 0.262, 0.165], [3.318, 0.40, 0.188], [3.305, 0.56, 0.212], [3.205, 0.715, 0.232], [3.02, 0.825, 0.245], [2.78, 0.868, 0.248], [2.52, 0.845, 0.236], [2.28, 0.775, 0.205], [2.08, 0.70, 0.165]].map(abs);
  const mat = M.boyauBleu || 'hose';
  const h = brancher(A, B, RAIR, { raccordA: { adapt: false }, raccordB: { adapt: false }, via, sol: false, mou: 1.0, mat, circuit: ['air', 'Air comprimé', 'Tuyauterie rigide P106', 'Émerillon de la tête'] });
  p('3', h, [0, 0, 0]);
  // 2 colliers de boyau et 1 biellettes d'attache aux deux bouts ; 7, 8, 9, 10
  const bouts = [[A, 0.135, V([1, 0, 0]), '7', 0.0318], [B, 0.135, V([-1, 0, 0]), '8', 0.0381]]; let r9 = 0;
  const pts = courbeDe(h);
  bouts.forEach(([q, d, ref, vis, Lv], i) => { const { p: c, d: dir } = proche(pts, i ? 1 : 0, d, q), tb = V(dir), x = ref.clone().addScaledVector(tb, -ref.dot(tb)).normalize();
    p('2', ori(collierBoyau(RAIR + 0.0008, e), c.toArray(), tb.toArray(), x.toArray()), x.clone().multiplyScalar(0.08).toArray(), i);
    const z = V([0, 0, 0]).crossVectors(x, tb), o = c.clone().addScaledVector(x, RAIR + 0.0008 + 0.0615); // axe de la vis selon tb ? l'oreille est plate dans le plan (x, tb), vis selon z
    const u = tb.clone().negate(); // la biellette file vers le bout du boyau
    const g = G(biellette(0.075, 0.032)); g.rotation.x = 0; const bas = ori(P(g, null, [PI / 2, 0, 0]), o.clone().addScaledVector(z, 0.0064 + -0.0).toArray(), z.toArray(), u.toArray()); p('1', bas, x.clone().multiplyScalar(0.14).toArray(), i);
    const wv = boulon(o.clone().addScaledVector(z, 0.0098).toArray(), z.clone().negate().toArray(), 0.0127, Lv, { e }); p(vis, wv.vis, z.clone().multiplyScalar(0.12).add(x.clone().multiplyScalar(0.14)).toArray()); p('9', wv.rond, z.clone().multiplyScalar(0.08).add(x.clone().multiplyScalar(0.14)).toArray(), r9++);
    const ob = o.clone().addScaledVector(z, -0.0035).toArray(), mz = z.clone().negate().toArray(); p('9', rondelle(ob, mz, 0.0127, e), z.clone().multiplyScalar(-0.05).add(x.clone().multiplyScalar(0.14)).toArray(), r9++); p('10', ecrou(avance(ob, mz, 0.0025), mz, 0.0127), z.clone().multiplyScalar(-0.09).add(x.clone().multiplyScalar(0.14)).toArray(), i);
  });
  prises.air = prise([0, 0, 0], [-1, 0, 0]); prises.bas = prise(BAS138, [0, -1, 0]);
  return { view: { dir: [1, 0.3, 0.6], prises } };
}
/** Axe du boyau : centres des sections du plus long tube. */
function courbeDe(h) {
  let g = null; h.updateMatrixWorld(true);
  h.traverse((o) => { const q = o.geometry; if (q && q.type === 'TubeGeometry' && (!g || q.parameters.tubularSegments > g.geometry.parameters.tubularSegments)) g = o; });
  const c = g.geometry.parameters.path, l = c.getLength(), n = 200, out = []; for (let i = 0; i <= n; i++) out.push({ p: c.getPointAt(i / n), d: c.getTangentAt(i / n), s: (l * i) / n }); return { out, l };
}
const proche = ({ out, l }, bout, d, A) => { const deb = out[0].p.distanceTo(A.p) < out[out.length - 1].p.distanceTo(A.p); const s = deb ? d : l - d; let m = out[0]; for (const o of out) if (Math.abs(o.s - s) < Math.abs(m.s - s)) m = o; void bout; return { p: m.p.clone(), d: m.d.clone().multiplyScalar(deb ? 1 : -1) }; };

// ---------------------------------------------------------------- arrêt d'urgence à câble (P102)
/** Origine : dessous de la patte de l'équerre 9, sur l'axe du câble ; le mât est vers −X. */
export function P102(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), n = e ? 10 : 20, b = e ? 0 : 0.0008, prises = {}, es = 0.0063, yb = -1.006;
  // 9 équerre : aile haute percée, aile qui descend derrière le câble, retour percé pour le guide
  p('9', [ty(conge([[-0.03, -0.028], [0.022, -0.028], [0.022, 0.108], [-0.03, 0.108]], 0.006, 3), es, R, { y: es / 2, bevel: b, trous: [[0, 0, 0.0085], [-0.004, 0.043, 0.0052], [-0.004, 0.09, 0.0052]] }), bloc(-0.03, -0.0237, -0.104, 0.001, -0.028, 0.028, R, 0.001), ty(conge([[-0.03, -0.02], [0.014, -0.02, 0.012], [0.014, 0.02, 0.012], [-0.03, 0.02]], 0, 4), es, R, { y: -0.0975, bevel: b, trous: [[0, 0, 0.0042]] }), ...(e ? [] : [soud([[-0.0235, 0, -0.026], [-0.0235, 0, 0.026]], 0.005)])], [-0.1, 0, 0]);
  [0.043, 0.09].forEach((z, i) => { const w = boulon([-0.004, es, z], [0, -1, 0], 0.0095, 0.0318, { e, rond: 0.0016 }); p('13', w.vis, [0, 0.1, 0.06], i); p('15', w.rond, [0, 0.07, 0.06], i); p('15', rondelle([-0.004, 0, z], [0, -1, 0], 0.0095, e, 0.0016), [0, -0.04, 0.06], 1); p('16', ecrou([-0.004, -0.0016, z], [0, -1, 0], 0.0095), [0, -0.07, 0.06], i); });
  // 2 interrupteur : boîtier, couvercle, tête de traction, bouton de réarmement, anneau
  const yi = 0.1;
  p('2', [bloc(-0.02, 0.019, yi, yi + 0.078, -0.021, 0.021, 'castAlu', 0.004), bloc(0.019, 0.0235, yi + 0.003, yi + 0.075, -0.019, 0.019, 'safety', 0.002), bloc(-0.018, 0.018, es, yi, -0.018, 0.018, 'castAlu', 0.003), S.cyl(0.0125, 0.012, 'castAlu', { seg: n, pos: [0, 0.0, 0] }), S.cyl(0.0045, 0.03, 'steel', { seg: 12, pos: [0, -0.012, 0] }), S.cyl(0.0085, 0.012, 'black', { axis: 'x', seg: n, pos: [0.0235, 0.055, 0] }),
    ...[[-1, 1], [1, 1], [-1, -1], [1, -1]].map(([z, y]) => S.cyl(0.0026, 0.0015, 'zinc', { axis: 'x', seg: 10, pos: [0.024, yi + 0.039 + y * 0.029, z * 0.0145] })), S.cyl(0.0108, 0.012, 'black', { seg: n, pos: [0, yi + 0.0835, 0] }), T(S.nut(0.022, 0.005, 'black'), [0, yi + 0.0805, 0]),
    T(tuyau([[0, 0.012, 0], [0.0085, 0.006, 0], [0.0085, -0.006, 0], [0, -0.012, 0], [-0.0085, -0.006, 0], [-0.0085, 0.006, 0], [0, 0.012, 0]], 0.0019, 'steel', { rc: 0.0045, radial: 7 }), [0, -0.0315, 0])], [0, 0.16, 0]);
  prises.cable = prise([0, yi + 0.0895, 0], [0, 1, 0]);
  p('1', [S.cyl(0.004, 0.02, 'zinc', { seg: 12, pos: [-0.013, 0.001, 0.0225] }), T(S.nut(0.013, 0.0053, 'zinc'), [-0.013, -0.0028, 0.0225])], [0, -0.06, 0.05]);
  p('4', [bague(0.008, 0.0028, -0.1105, -0.0875, 'brass', 'y', [0, 0, 0], n), T(S.nut(0.0143, 0.0055, 'brass'), [0, -0.0915, 0])], [0.06, -0.02, 0]);
  // 7 crochet en J dans l'équerre 10, 6 ressort, 8 câble, 5 serre-câbles
  const y7 = yb + 0.085, yr1 = y7 + 0.082;
  p('7', [tuyau([[0, yb - 0.016, 0], [0, yb + 0.055, 0], [0.0, yb + 0.066, 0.006], [0, yb + 0.076, 0.013], [0, yb + 0.092, 0.0], [0, yb + 0.076, -0.013], [0, yb + 0.068, -0.004]], 0.0039, 'zinc', { rc: 0.007, radial: e ? 7 : 12 }), T(S.nut(0.0127, 0.0068, 'zinc'), [0, yb + 0.0098, 0]), T(S.nut(0.0127, 0.0068, 'zinc'), [0, yb - 0.0098 + 0.0, 0])], [0.08, -0.05, 0]);
  p('6', [S.spring(0.0095, 0.0016, 0.05, e ? 8 : 15, 'galva', { pos: [0, y7 + 0.045, 0], perTurn: e ? 8 : 18, radial: e ? 4 : 7 }), T(tuyau([[0, 0.012, 0], [0.007, 0.006, 0], [0.007, -0.006, 0], [0, -0.012, 0], [-0.007, -0.006, 0], [-0.007, 0.006, 0], [0, 0.012, 0]], 0.0016, 'galva', { rc: 0.004, radial: 6 }), [0, y7 + 0.012, 0]), T(tuyau([[0, 0.012, 0], [0.007, 0.006, 0], [0.007, -0.006, 0], [0, -0.012, 0], [-0.007, -0.006, 0], [-0.007, 0.006, 0], [0, 0.012, 0]], 0.0016, 'galva', { rc: 0.004, radial: 6 }), [0, yr1, 0])], [0.12, 0, 0]);
  const yh = -0.041, ybo = yr1 + 0.008, x = 0.0036;
  const boucle = (y0, s) => cable([[0, y0, 0], [0.0062, y0 + s * 0.007, 0], [0.0066, y0 + s * 0.022, 0], [x, y0 + s * 0.045, 0], [x, y0 + s * 0.105, 0]], 0.0016, true);
  p('8', [cable([[0, ybo - 0.002, 0], [-0.004, ybo + 0.012, 0], [0, ybo + 0.05, 0], [0, (ybo + yh) / 2, 0], [0, yh - 0.05, 0], [-0.004, yh - 0.01, 0], [0, yh, 0]], 0.0016, true), boucle(ybo - 0.002, 1), cable([[0, yh, 0], [0.0052, yh - 0.006, 0], [0.0052, yh - 0.018, 0], [x, yh - 0.032, 0], [0.002, yh - 0.1, 0]], 0.0013, true)], [0.18, 0, 0]);
  [-0.069, -0.055 - 0.0245, ybo + 0.052, ybo + 0.08].forEach((y, i) => p('5', [bloc(-0.003, 0.0075, y - 0.0045, y + 0.0045, -0.006, -0.0005, 'galva', 0.001), tuyau([[-0.002, y, -0.011], [-0.002, y, 0.0035], [0.0064, y, 0.0035], [0.0064, y, -0.011]], 0.0014, 'galva', { rc: 0.003, radial: 6 }), ...[-0.002, 0.0064].map((d) => T(S.nut(0.0055, 0.003, 'galva', { axis: 'z' }), [d, y, -0.0078]))], [0.24, 0, 0], i));
  // 10 équerre du bas en U : fixée sur l'oreille du support de stinger, elle descend puis avance sous le câble
  const u = 0.0045, prof = [[0.02, yb], [-0.13, yb], [-0.24, yb - 0.068 + 0.0], [-0.33, yb - 0.068]];
  const lg = (a, c, k) => { const dx = c[0] - a[0], dy = c[1] - a[1], L = Math.hypot(dx, dy), g = G(bloc(0, L, 0, u, -0.0225, 0.0225, R, 0.0006), ...[-1, 1].map((s) => bloc(0, L, 0, 0.045, ...Y(s, 0.018, 0.0225), R, 0.0006))); g.position.set(a[0], a[1], 0); g.rotation.set(PI * 0, 0, Math.atan2(dy, dx)); if (dx < 0) { g.rotation.set(PI, 0, Math.atan2(dy, dx)); } void k; return g; };
  p('10', [lg(prof[1], [0.02, yb], 0), lg([-0.24, yb - 0.068], [-0.128, yb], 1), lg([-0.33, yb - 0.068], [-0.238, yb - 0.068], 2)], [-0.06, -0.08, 0]);
  const y12 = yb - 0.068 + u; [-1, 1].forEach((s, i) => { const w = boulon([-0.295, y12, s * 0.011], [0, -1, 0], 0.0095, 0.0191, { e, rond: 0.0016 }); p('12', w.vis, [-0.06, 0.06, 0], i); p('15', w.rond, [-0.06, 0.02, 0], 2 + i); });
  // 3 bride 3/8 du câble électrique, 11 vis, 14 rondelles
  const q3 = [-0.03, -0.05, 0.0]; p('3', T(ori(brideP(0.0048, e, 'zinc', 0.0127), q3, [-1, 0, 0], [0, 0, 1]), [0, 0, 0]), [-0.14, 0, 0]);
  { const w = boulon([-0.0336, -0.05, 0], [1, 0, 0], 0.0079, 0.0191, { e, rond: 0.0016 }); p('11', w.vis, [-0.24, 0, 0]); p('14', w.rond, [-0.2, 0, 0]); p('14', rondelle([-0.0237, -0.05, 0], [1, 0, 0], 0.0079, e, 0.0016), [0.02, 0, 0.06], 1); p('14', rondelle([0, yb + 0.0045, 0], [0, 1, 0], 0.0079, e, 0.0016), [0.04, 0.03, 0], 1); p('14', rondelle([0, yb - 0.0002, 0], [0, -1, 0], 0.0079, e, 0.0016), [0.08, -0.03, 0], 1); }
  void rondelle; void coude; void droit; void disque;
  return { view: { dir: [1, 0.35, 0.8], prises } };
}
