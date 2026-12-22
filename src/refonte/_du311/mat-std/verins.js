// P070 : vérin d'avance télescopique à tourillons (deux tiges fixes, tube central à piston, fût extérieur). P064 : stinger double.
import { bague, disque, ty, tz, soud, alleger, boulon } from './leger.js';
import { G, T, PI, V, fondre, arc, conge, torique, circlip } from '../outils.js';
import { prise, brancher } from '../../_commun/raccords.js';
import { S, bloc, coude, droit, poseur, D } from '../mat-tvk/commun.js';
import { Y, ori, hexa, male, brideP, avance } from './commun.js';

const R = 'rougeMRI';
export const LV = 3.3565, YT_MI = 1.64;
/** Hauteur du tourillon (repère du vérin) quand la plaque de tête P062 a son origine à y (repère du mât). */
export const yTourillon = (yPlaque) => yPlaque + 0.031 + 0.0255;

// ---------------------------------------------------------------- vérin d'avance (P070)
/** Origine : dessous de la bride du bas, axe selon Y. Bride du haut : orifice vers +Z. yT : hauteur des tourillons (mi-course par défaut). */
export function P070(api, { ensemble: e = false, yT = YT_MI } = {}) {
  alleger(e); const p = poseur(api), n = e ? 22 : 44, prises = {};
  const s = yT - YT_MI, ci = 1.63 + 0.712 * s, i0 = ci - 0.77, i1 = ci + 0.77, f0 = yT - 0.42, f1 = yT + 0.402, rf = 0.0699, ri = 0.054, rt = 0.02223;
  const tube = (ro, r, y0, y1, m, sg = n) => bague(ro, r, y0, y1, m, 'y', [0, 0, 0], sg);
  const quatre = [[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [a * 0.0497, b * 0.0497, 0.0085]);
  // 10 bride du bas vissée, 9 et 8 tiges percées ; 8 porte la bride du haut à quatre lobes et son orifice de côté
  p('10', [ty(arc(0, 0, 0.074, 0, 360, n).slice(0, -1), 0.0255, 'black', { y: 0.01275, bevel: e ? 0 : 0.0012, trous: [[0, 0, 0.0195], ...quatre] }), tube(0.038, 0.0195, 0.0255, 0.07, 'black')], [0, -0.35, 0]);
  p('9', [tube(rt, 0.0098, -0.002, e ? i0 + 0.05 : ci - 0.01, 'chrome'), ...(e ? [] : [disque(0.0195, 0.07, 0.078, 'steel', 'y', [0, 0, 0], n)])], [0, -0.22, 0]);
  const lobe = []; for (let q = 0; q < 4; q++) { const a = q * 90 + 45; lobe.push(...arc(0, 0, 0.081, a - 27, a + 27, 8), ...arc(0, 0, 0.066, a + 33, a + 57, 3)); }
  p('8', [ty(lobe, 0.051, 'black', { y: LV - 0.0255, bevel: e ? 0 : 0.0015, trous: quatre }), tube(0.0413, 0.02, LV - 0.0945, LV - 0.051, 'black'), tube(rt, 0.0098, e ? i1 - 0.05 : ci + 0.03, LV - 0.09, 'chrome'), bloc(-0.0225, 0.0225, LV - 0.047, LV - 0.004, 0.06, 0.0795, 'black', 0.003), S.cyl(0.0115, 0.0008, 'steel', { axis: 'z', seg: 18, pos: [0, LV - 0.0255, 0.0797] })], [0, 0.35, 0]);
  // 11 tube central à piston intégré ; 7 fût extérieur et ses blocs d'orifices soudés
  p('11', [tube(ri, 0.0425, i0 + 0.012, i1 - 0.012, 'chrome'), ...(e ? [] : [tube(0.0615, ri - 0.0005, ci - 0.045, ci + 0.045, 'steel')])], [0, -0.0, 0]);
  const zb = 0.0725, yb0 = f1 - 0.125, yb1 = f1 - 0.03, k45 = Math.SQRT1_2, yo = f0 + 0.06;
  const orif = ori(G(bloc(-0.018, 0.018, -0.004, 0.027, -0.02, 0.02, R, 0.003), S.cyl(0.012, 0.0008, 'steel', { seg: 18, pos: [0, 0.0272, 0.0] })), [-k45 * rf, yo, k45 * rf], [-k45, 0, k45], [0, 1, 0]);
  p('7', [tube(rf, 0.0625, f0 + 0.012, f1 - 0.012, R), bloc(rf - 0.006, rf + 0.043, yb0, yb1, -0.0215, 0.0215, R, 0.003), ...[-0.0, 0].slice(1).map(() => bloc(rf - 0.006, rf + 0.016, yb0 - 0.02, yb1 + 0.012, -0.03, 0.03, R, 0.003)), orif,
    // bossage taraudé qui porte la première bride du boyau
    ori(S.cyl(0.009, 0.014, R, { seg: 14, pos: [0, 0.005, 0] }), [rf * 0.5, yT + 0.108, rf * 0.866], [0.5, 0, 0.866]),
    ...(e ? [] : [soud([[rf + 0.0005, yb0 - 0.02, 0.0305], [rf + 0.0005, yb1 + 0.012, 0.0305]], 0.006), soud([[rf + 0.0005, yb0 - 0.02, -0.0305], [rf + 0.0005, yb1 + 0.012, -0.0305]], 0.006)])], [0, 0, 0]);
  // presse-étoupes : 3 (gros), 2 (petits), crans de clé
  const presse = (ro, r, y, k) => { const o = [tube(ro, r, ...(k > 0 ? [y - 0.012, y] : [y, y + 0.012]), 'steel')]; if (!e) { o.push(tube(ro - 0.0085, r, ...(k > 0 ? [y - 0.055, y - 0.012] : [y + 0.012, y + 0.055]), 'steel')); for (let i = 0; i < 4; i++) o.push(T(S.box(0.007, 0.0015, 0.009, 'black'), [Math.cos((i * PI) / 2) * (ro - 0.0035), y + k * 0.0002, Math.sin((i * PI) / 2) * (ro - 0.0035)], [0, (-i * PI) / 2 + PI / 2, 0])); } return o; };
  p('3', presse(rf, ri + 0.0003, f1, 1), [0, 0.17, 0]); p('3', presse(rf, ri + 0.0003, f0, -1), [0, -0.1, 0], 1);
  p('2', presse(ri, rt + 0.0003, i1, 1), [0, 0.25, 0]); p('2', presse(ri, rt + 0.0003, i0, -1), [0, -0.16, 0], 1);
  // 6 collier à tourillons en deux moitiés, 5 bagues d'usure, 19 et 20 vis
  const hc = 0.0645, moitie = (q) => { const c = [[0, -(rf + 0.0004)], [0, -0.116], [0.05, -0.116], [0.085, -0.088], [0.085, 0.088], [0.05, 0.116], [0, 0.116], [0, rf + 0.0004]]; for (let i = 1; i < 12; i++) { const t = PI / 2 - (PI * i) / 12; c.push([Math.cos(t) * (rf + 0.0004), Math.sin(t) * (rf + 0.0004)]); } return ty(c.map(([x, z]) => [q * (x + 0.0006), z]), 2 * hc, R, { y: yT, bevel: e ? 0 : 0.0022 }); };
  p('6', [moitie(1), moitie(-1), ...[-1, 1].map((q) => disque(0.0365, ...Y(q, 0.1155, 0.1462), 'steel', 'z', [0, yT, 0], n)), ...(e ? [] : [-0.024, 0.024].flatMap((y) => [S.cyl(0.005, 0.0008, 'black', { axis: 'x', seg: 12, pos: [0.0858, yT + y, 0.03] }), S.cyl(0.005, 0.0008, 'black', { axis: 'x', seg: 12, pos: [0.0858, yT + y, -0.03] })]))], [0, 0, 0]);
  for (const q of [-1, 1]) p('5', bague(0.0403, 0.0363, ...Y(q, 0.1163, 0.146), 'brass', 'z', [0, yT, 0], n), [0, 0, q * 0.12], q > 0 ? 1 : 0);
  let k = 0;
  for (const q of [-1, 1]) for (const y of [-0.042, 0, 0.042]) { const b = boulon([-0.045, yT + y, q * 0.098], [1, 0, 0], 0.0127, 0.0762, { e, rond: 0.0025 }); p('19', T(fondre(b.vis), [-0.02, 0, 0]), [-0.22, 0, 0], k); p('20', T(fondre(b.rond), [-0.02, 0, 0]), [-0.15, 0, 0], k++); }
  // ---- raccords : 13 coude du bas, 16 et 14 en haut, deux 15 et 12 sur le bloc, 15 en bas du fût
  const c13 = coude([0, -0.002, 0], [0, -1, 0], [0, 0, 1], 8, { e, L: 0.75 }); p('13', c13.o, [0, -0.5, 0]); prises.bas = c13.q;
  p('16', T(ori(G(S.lathe([[0.0085, -0.006], [0.0085, 0], [0.0155, 0.0005], [0.0155, 0.004], [0.0085, 0.004]], 'zinc', { seg: e ? 10 : 24 }), hexa(0.0222, 0.014, 0.004)), [0, 0, 0], [0, 0, 1]), [0, LV - 0.0255, 0.0795]), [0, 0.35, 0.1]);
  const d14 = droit([0, LV - 0.0255, 0.0972], [0, 0, 1], 8, { e }); p('14', d14.o, [0, 0.35, 0.17]); prises.haut = d14.q;
  [-0.0, 0.0].forEach((_, i) => { const q = i ? [rf + 0.0335, yb1 - 0.0005, 0] : [rf + 0.0045, yb1 + 0.0115, 0]; const d = droit(q, [0, 1, 0], 8, { e }); p('15', d.o, [0.05, 0.12 + 0.06 * i, 0], i); prises[i ? 'bloc2' : 'bloc1'] = d.q; });
  const c12 = coude45([rf + 0.026, yb0 + 0.0005, 0], [0, -1, 0], [0.12, -0.7, 0.7], 8, e); p('12', c12.o, [0.12, -0.1, 0.06]);
  // l'adaptateur du bas monte le long du fût : bloc à sortie vers le haut
  const pb = [-k45 * (rf + 0.0125), yo + 0.0178, k45 * (rf + 0.0125)];
  const bb = droit([pb[0], pb[1], pb[2]], [0, 1, 0], 8, { e }); p('15', bb.o, [-0.05, 0, 0.05], 2);
  // ---- 17 boyau de 31 1/2 po, brides 4, vis 18 et 21
  const r = 0.0098;
  // trois points de passage dans les brides : le boyau tourne autour du fût, de l'avant vers la gauche du tourillon
  const A = (a, y, rr) => [Math.cos(a) * rr, y, Math.sin(a) * rr], a1 = PI * 0.345;
  const c1 = A(a1, yT + 0.123, rf + 0.024), c2 = [-0.1, yT + 0.044, 0.062], c3 = [-0.1, yT - 0.044, 0.062];
  const h = brancher(c12.q, bb.q, r, { raccordA: { adapt: false }, raccordB: { adapt: false }, via: [c1, A(PI * 0.6, yT + 0.1, rf + 0.04), A(PI * 0.8, yT + 0.082, rf + 0.064), c2, c3], colliers: [c1, c2, c3], sol: false, mou: 1.0, tours: e ? 60 : 160, courbe: 6 });
  p('17', [h], [0, 0, 0.0]);
  [[c1, [Math.cos(a1), 0, Math.sin(a1)], [-0.6, -0.75, 0.44]], [c2, [-1, 0, 0], [0, 1, 0]], [c3, [-1, 0, 0], [0, 1, 0]]].forEach(([c, nrm, t], i) => {
    // boucle autour du boyau ; plat serré sur le collier (ou sur le bossage du fût)
    const N = V(nrm).normalize(), t0 = V(t).normalize(); const u = V([0, 0, 0]).crossVectors(N, t0).normalize(); if (i) u.set(0, 0, -1);
    const g = brideAuto(r + 0.0012, e), base = V(c).addScaledVector(N, -(r + 0.0032));
    const o = ori(G(g), base.toArray(), N.toArray(), u.toArray()); p('4', o, N.clone().multiplyScalar(0.1).toArray(), i);
    const w = base.clone().addScaledVector(u, r + 0.0125), v = boulon(w.clone().addScaledVector(N, 0.0036).toArray(), N.clone().negate().toArray(), 0.0095, 0.019, { e, rond: 0.0018 });
    p('18', v.vis, N.clone().multiplyScalar(0.18).toArray(), i); p('21', v.rond, N.clone().multiplyScalar(0.14).toArray(), i);
  });
  if (!e) { // intérieur : petit piston et trousse de joints 22
    p('1', [tube(0.0397, rt - 0.004, ci - 0.042, ci + 0.042, 'steel'), tube(0.0402, 0.038, ci - 0.03, ci - 0.018, 'black')], [0.3, 0, 0]);
    const j = [['22.1', rt, 0.0018, 'rubber', 1], ['22.2', rt + 0.004, 0.0028, 'black', 2], ['22.3', rt + 0.005, 0.003, 'rubber', 2], ['22.4', rt + 0.003, 0.002, 'polymereBlanc', 2, 0.012], ['22.5', 0.039, 0.0028, 'rubber', 1], ['22.6', 0.039, 0.002, 'brass', 1, 0.014], ['22.7', ri + 0.004, 0.0028, 'black', 2], ['22.8', ri + 0.005, 0.0032, 'rubber', 2], ['22.9', ri + 0.003, 0.002, 'brass', 2, 0.014], ['22.10', 0.061, 0.0032, 'rubber', 1], ['22.11', 0.061, 0.002, 'brass', 1, 0.016], ['22.12', 0.043, 0.0024, 'rubber', 2], ['22.13', 0.06, 0.0026, 'rubber', 2], ['22.14', 0.043, 0.0016, 'plastic', 2], ['22.15', 0.06, 0.0016, 'plastic', 2]];
    const tout = []; let y = yT - 0.38;
    for (const [ref, rj, t, m, q, w] of j) for (let i = 0; i < q; i++) { const mm = m === 'polymereBlanc' ? 'white' : m; const o = w ? tube(rj + t, rj - t * 0.2, y - w / 2, y + w / 2, mm) : torique(rj, t, y, mm); const g = fondre(o); p(ref, g, [0.55, 0, 0], i); tout.push(ref); y += 0.03; }
    p('22', torique(0.0, 0.0, 0, 'rubber'), [0.55, 0, 0]);
  }
  prises.tourillonG = prise([0, yT, -0.146], [0, 0, -1]); prises.tourillonD = prise([0, yT, 0.146], [0, 0, 1]);
  return { view: { dir: [1, 0.25, 1], prises } };
}
/** Coude à 45° posé sur un orifice. */
function coude45(pos, dir, vers, t, e) {
  const d = D[t], y = V(dir).normalize(), v = V(vers); v.addScaledVector(y, -v.dot(y)).normalize();
  const h = d * 0.95, w = y.clone().multiplyScalar(Math.SQRT1_2).addScaledVector(v, Math.SQRT1_2), sg = e ? 8 : 20;
  const c = V(pos).addScaledVector(y, h);
  const o = G(ori(G(S.lathe([[0.3 * d, 0], [d * 0.62, 0], [d * 0.62, d * 0.1], [d * 0.45, d * 0.12]], 'zinc', { seg: sg }), hexa(d, d * 0.35, d * 0.1), S.cyl(d * 0.43, h - d * 0.35, 'zinc', { seg: sg, pos: [0, d * 0.35 + (h - d * 0.35) / 2, 0] })), pos, y.toArray()),
    S.ball(d * 0.46, 'zinc', { pos: c.toArray() }), ori(G(hexa(d * 0.92, d * 0.5, d * 0.1), S.cyl(d * 0.42, d * 0.3, 'zinc', { seg: sg, pos: [0, d * 0.1, 0] }), T(male(d, e), [0, d * 0.55, 0])), c.toArray(), w.toArray()));
  return { o, q: prise(avance(c, w, d * 0.8), w) };
}
/** Bride P posée : base à l'origine, normale +Y, plat vers +X, boyau selon Z au-dessus de l'origine. */
const brideAuto = (r, e) => T(G(brideP(r, e)), [r + 0.0115, 0, 0]);

// ---------------------------------------------------------------- stinger (P064, P066)
export const ST = { haut: 2.126, bas: -1.324, tete: [0.106, 0.192], port: 0.221 };
/** Origine : axe, milieu du bloc à clapets (plus près du bas). +Z : face des coudes 12 reliés aux têtes ; R1, R2 vers +X ; E1, E2 vers −X. */
export function P064(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), n = e ? 24 : 48, Rt = 0.0508, Re = 0.0381, Rb = 0.0445, prises = {};
  const bouts = [[1, ST.haut], [-1, -ST.bas]], c = [];
  // bloc central : plein, quatre méplats
  c.push(ty(conge([[-0.0405, -0.031], [-0.031, -0.0405], [0.031, -0.0405], [0.0405, -0.031], [0.0405, 0.031], [0.031, 0.0405], [-0.031, 0.0405], [-0.0405, 0.031]], 0, 2), 0.128, R, { bevel: 0 }));
  for (const s of [-1, 1]) c.push(S.lathe([[0, s > 0 ? 0.064 : -0.0715], [s > 0 ? Rt : 0.049, s > 0 ? 0.064 : -0.0715], [Rt, s > 0 ? 0.0645 : -0.069], [Rt, s > 0 ? 0.069 : -0.0645], [s > 0 ? 0.049 : Rt, s > 0 ? 0.0715 : -0.064], [0, s > 0 ? 0.0715 : -0.064]], R, { seg: n }));
  for (const [s, L] of bouts) {
    c.push(bague(Rt, Rb, ...Y(s, 0.0735, L - 0.19), R, 'y', [0, 0, 0], n), bague(Rt - 0.0012, Rb, ...Y(s, 0.07, 0.0736), R, 'y', [0, 0, 0], n));
    for (const d of [0.507, 0.593, 0.897]) { c.push(bague(0.0565, Rt - 0.0005, ...Y(s, L - d - 0.0063, L - d + 0.0063), R, 'y', [0, 0, 0], n)); if (!e) for (const k of [-1, 1]) c.push(S.weldRing(0.0512, 0.004, R, { pos: [0, s * (L - d) + k * 0.0078, 0] })); }
    c.push(S.lathe([[0.0125, 0.044], [0.0145, 0.05], [0.0145, 0.06], [0.0135, 0.0615], [0.0075, 0.0615]], R, { axis: 'z', seg: e ? 12 : 22, pos: [0, s * (L - ST.port), 0] }));
  }
  p('5', c, [0, 0, 0]);
  // orifices et coudes 12 : têtes, bloc vers les têtes, puis R et E
  const cd = (pos, dir, vers, nom, ecl, k) => { const q = coude(pos, dir, vers, 6, { e, L: 0.7 }); p('12', q.o, ecl, k); prises[nom] = q.q; };
  bouts.forEach(([s, L], i) => {
    cd([0, s * (L - ST.port), 0.061], [0, 0, 1], [0, -s, 0], s > 0 ? 'teteHaut' : 'teteBas', [0, 0, 0.12], i);
    cd([-0.02, s * 0.031, 0.0402], [0, 0, 1], [0, s, 0], s > 0 ? 'blocHaut' : 'blocBas', [0, 0, 0.12], 1);
    cd([0.0402, s * 0.031, 0.004], [1, 0, 0], [0, s, 0], s > 0 ? 'R1' : 'R2', [0.14, 0, 0], 1);
    cd([-0.0402, s * 0.031, 0.004], [-1, 0, 0], [0, s, 0], s > 0 ? 'E1' : 'E2', [-0.14, 0, 0], 1);
    // clapets d'équilibrage en cartouche : 2 (retour, face des coudes), 4 (sortie, face opposée)
    const clapet = (h) => G(hexa(0.0222, 0.012, 0), S.cyl(0.0095, 0.008, 'zinc', { seg: e ? 10 : 20, pos: [0, 0.016, 0] }), T(S.nut(0.0143, 0.0065, 'zinc'), [0, 0.023, 0]), S.cyl(0.0036, h, 'steel', { seg: 12, pos: [0, 0.026 + h / 2, 0] }), ...(e ? [] : [S.lathe([[0, -0.042], [0.0075, -0.042], [0.0075, -0.03], [0.009, -0.029], [0.009, -0.016], [0.0105, -0.015], [0.0105, 0], [0, 0]], 'steel', { seg: 20 }), torique(0.0085, 0.0014, -0.031), torique(0.0098, 0.0014, -0.0165)]));
    p('2', ori(clapet(0.008), [0.017, s * 0.031, 0.0402], [0, 0, 1]), [0, 0, 0.22], i);
    p('4', ori(clapet(0.013), [0, s * 0.031, -0.0402], [0, 0, -1]), [0, 0, -0.18], i);
    // 6, 7 tiges ; 9 têtes ; 11 pastilles ; 3 vis à bout de nylon
    const yi = e ? L - 0.25 : 0.12;
    p(s > 0 ? '7' : '6', [S.cyl(Re, L - 0.0125 - yi, 'chrome', { seg: n, pos: [0, (s * (L - 0.0125 + yi)) / 2, 0] }), ...[-1, 1].map((k) => bloc(...Y(k, 0.0325, 0.0384), ...Y(s, L - 0.072, L - 0.038), -0.02, 0.02, 'steel', 0.0008)), ...(e ? [] : [S.cyl(0.0125, 0.045, 'steel', { seg: 24, pos: [0, s * 0.1, 0] })])], [0, s * 0.9, 0], 0);
    p('9', [bague(0.0567, Re + 0.0004, ...Y(s, L - ST.tete[1], L - ST.tete[0]), R, 'y', [0, 0, 0], n), bague(0.0445, Re, ...Y(s, L - ST.tete[0], L - ST.tete[0] + 0.0022), 'rubber', 'y', [0, 0, 0], n), ...(e ? [] : [S.cyl(0.004, 0.0009, 'black', { axis: 'z', seg: 12, pos: [0, s * (L - 0.135), 0.0567] })])], [0, s * 0.4, 0], i);
    if (!e) p('3', S.cyl(0.0032, 0.008, 'black', { axis: 'z', seg: 10, pos: [0, s * (L - 0.182), 0.0535] }), [0, s * 0.4, 0.07], i);
    const w = [disque(0.038, ...Y(s, L - 0.0125, L - 0.0035), 'steel', 'y', [0, 0, 0], n)], pas = e ? 0.0125 : 0.0082;
    for (let a = -4; a <= 4; a++) for (let b = -4; b <= 4; b++) { const x = a * pas, z = b * pas; if (Math.hypot(x, z) < 0.034) w.push(T(S.cyl(pas * 0.62, 0.0035, 'steel', { seg: 4, r2: pas * 0.3 }), [x, s * (L - 0.0018), z], [s > 0 ? 0 : PI, PI / 4, 0])); }
    p('11', w, [0, s * 1.05, 0], i);
    if (!e) { // intérieur sorti de côté en vue éclatée
      p('8', [bague(0.0443, 0.0125, ...Y(s, 0.079, 0.114), 'steel', 'y', [0, 0, 0], n)], [0.24, s * 0.1, 0], i);
      p('10', bague(0.0442, Re + 0.0005, ...Y(s, 0.124, 0.29), 'steel', 'y', [0, 0, 0], n), [0.24, s * 0.26, 0], i);
      p('1', T(S.nut(0.038, 0.0155, 'zinc'), [0, s * 0.0775, 0]), [0.24, s * 0.0, 0], i);
      [['13.1', 0.015, 0.0016, 'rubber'], ['13.2', 0.0425, 0.0028, 'black'], ['13.3', 0.0432, 0.0014, 'brass', 0.0127], ['13.4', 0.0455, 0.0018, 'rubber'], ['13.5', 0.0455, 0.0013, 'plastic'], ['13.6', 0.0395, 0.0014, 'brass', 0.0127], ['13.7', 0.0405, 0.0025, 'black'], ['13.8', 0.0405, 0.0028, 'rubber']].forEach(([ref, r, t, m, l], j) => { const y = s * (0.15 + j * 0.035); p(ref, l ? bague(r + t, r - t * 0.3, y - l / 2, y + l / 2, m, 'y', [0, 0, 0], n) : torique(r, t, y, m), [0.42, 0, 0], i); });
    }
  });
  if (!e) p('13', S.cyl(0.0001, 0.0001, 'rubber', { pos: [0, 0, 0] }), [0.42, 0, 0]);
  return { view: { dir: [0.75, 0.3, 1], prises } };
}
