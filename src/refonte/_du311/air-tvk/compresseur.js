// P280 (TVK) et P432 (roues) : compresseur Le Roi monté, avec ses brides, ses blocs d'aspiration et sa tuyauterie ; P460 tendeur.
// Origine commune : axe du vilebrequin (X), milieu du carter. Volant vers -X, pompe à huile vers +X, trois cylindres en éventail
// (0 et ±60° autour de X, +Z à droite). Cotes relevées sur les vues d'équerre de P280 (430 px/m) et P432 (391 px/m).
import { S, THREE, M, G, T, P, V, PI, rad, fondre, tz, tx, ty, bloc, vis, visDir, soud, bague, disque, cylE, conge, rr, arc, trousC, cercle, hss, poser, prisesDe, visCreuse, vers, plus, hexa, cylY, mat, prise, brancher, nez, neg, RT, RJ, FM, Z, tube, malleable, reduction, droit, coudeJic, sansAdapt, flexion } from './fer.js';
import { jante, DV } from './entrainement.js';

/** Culasses : angle depuis la verticale vers +Z, décalage de l'axe du cylindre le long du vilebrequin. */
// Taille du Le Roi : le volant mesuré sur P418 et le calque de P274 veulent 7,5 % de plus que les feuilles de la famille leroi.
const RP0 = 0.3625, K = 1.075;
export const XV = -0.271 * K, YP = -0.1825 * K;
export const CUL = { centre: { a: 0, x: 0 }, droite: { a: 60, x: -0.035 * K }, gauche: { a: -60, x: 0.035 * K } };
export const RP = RP0 * K, DA = 0.109 * K, DR = 0.092 * K; // rayon des orifices de culasse ; aspiration à -X, refoulement à +X de l'axe
const radial = (a) => [0, Math.cos(rad(a)), Math.sin(rad(a))];
const pt = (k, x, r, t = 0) => { const u = radial(CUL[k].a), w = [0, -u[2], u[1]]; return [CUL[k].x + x, u[1] * r + w[1] * t, u[2] * r + w[2] * t]; };
/** Orifices attendus de P282 : face d'appui sur la culasse. */
export const asp = (k) => prise(pt(k, -DA, RP), [-1, 0, 0]);
export const ref = (k) => prise(pt(k, DR, RP), [1, 0, 0]);

/** Compresseur simplifié, seulement tant que la famille leroi n'a pas livré P282 / P434. */
function gabarit(l) {
  const g = G(), m = 'grey', sg = l ? 28 : 48;
  g.add(tx(conge([[-0.137, -0.1825], [0.146, -0.1825], [0.155, 0.03], [0.1, 0.135], [-0.1, 0.135], [-0.155, 0.03]], 0.03), 0.3, m, { x: 0.008 }));
  for (const x of [-0.08, 0.129]) for (const s of [-1, 1]) g.add(bloc(x - 0.03, x + 0.03, -0.1825, -0.155, s * 0.13, s * 0.21, m, 0.006), vis([[x, -0.155, s * 0.1735]], 0.0159));
  for (const k of Object.keys(CUL)) {
    const c = G(cylY(0.082, 0.1, 0.33, m, sg), bloc(-0.1, 0.1, 0.12, 0.145, -0.09, 0.09, m, 0.008));
    for (let i = 0; i < (l ? 7 : 10); i++) c.add(S.cyl(0.108, 0.005, m, { seg: sg, pos: [0, 0.165 + (i * 0.14) / (l ? 7 : 10), 0] }));
    c.add(ty(rr(0.2, 0.19, 0.05, 5), 0.075, m, { y: 0.3625, bevel: 0.006 }), cylE('x', -0.109, 0.092, 0.036, RP0, 0, m, 26));
    for (const x of [-0.045, 0.05]) c.add(T(G(cylY(0.043, 0.41, 0.45, m, 26), hexa(0.05, 0.45, 0.47, m)), [x, 0, 0]));
    g.add(P(c, [CUL[k].x, 0, 0], [rad(CUL[k].a), 0, 0]));
  }
  g.add(cylE('x', 0.158, 0.178, 0.12, 0, 0, m, sg), cylE('x', 0.178, 0.215, 0.045, 0, 0, m, 28), cylE('x', -0.3, -0.14, 0.032, 0, 0, 'steel', 28));
  const xv = -0.271, bras = []; for (let i = 0; i < 3; i++) bras.push(P(bloc(-0.012, 0.012, 0.04, DV / 2 / K - 0.03, -0.028, 0.028, 'blackCast', 0.004), [xv, 0, 0], [(i * 2 * PI) / 3 + PI, 0, 0]));
  g.add(T(S.lathe(jante(DV / 2 / K), 'blackCast', { axis: 'x', seg: l ? 48 : 96 }), [xv, 0, 0]), ...bras, cylE('x', xv - 0.045, xv + 0.06, 0.055, 0, 0, 'blackCast', 30));
  return fondre(g);
}
export function leroi(api, id, l) {
  let s = null; try { s = api.sub(id, { ensemble: l }); } catch { s = null; }
  // ramené à la taille relevée, quelle que soit celle de la feuille du compresseur
  const q = s && Object.values(prisesDe(s)).filter((v) => Math.abs(v.d.x + 1) < 1e-3 && v.p.y > 0.25)[0], g = G(s || gabarit(l));
  g.scale.setScalar(q ? RP / Math.hypot(q.p.y, q.p.z) : K);
  return g;
}
// ---- pièces communes des deux montages
/** Bloc d'aspiration (rép. 9 de P280) : face contre la culasse à x = 0, sortie filetée sur le dessus (+Y), long selon Z. */
const blocAsp = (l) => fondre(tx(rr(0.107, 0.084, 0.003, 2), 0.081, M.noir, { x: -0.0405, bevel: 0.0012 }), S.lathe([[0.034, 0.0422], [0.034, 0.0426], [0.0225, 0.0426]], 'steel', { pos: [-0.0405, 0, 0], seg: 26 }), l ? G() : S.lathe([[0.0225, 0.0423], [0, 0.0423]], 'black', { pos: [-0.0405, 0, 0], seg: 20 }));
/** Bride ronde à trois vis (rép. 8) le long de +Y : face d'appui en y = 0, orifice #24 ORB en y = 0,026. */
const brideO = (l) => fondre(T(tz(cercle(0, 0, 0.0465, l ? 30 : 56), 0.024, 'steel', { bevel: 0.0014, trous: [[0, 0, 0.0222], ...trousC(3, 0.0345, 0.0052, PI / 2)] }), [0, 0.0135, 0], [PI / 2, 0, 0]), S.lathe([[0.028, 0.0268], [0.0275, 0.0285], [0.0222, 0.0285], [0.0222, 0.004], [0, 0.004]], 'steel', { seg: 28 }));
const jointO = () => fondre(T(tz(arrTri(), 0.0014, 'charcoal', { trous: [[0, 0, 0.02], ...trousC(3, 0.0345, 0.0054, PI / 2)] }), [0, 0.0007, 0], [PI / 2, 0, 0]));
const arrTri = () => { const p = []; for (let i = 0; i < 48; i++) { const a = (i / 48) * 2 * PI, k = 0.037 + 0.0085 * Math.max(0, Math.cos(3 * (a - PI / 2))); p.push([Math.cos(a) * k, Math.sin(a) * k]); } return p; };
const EB = 0.0285; // épaisseur de la bride, joint compris
/** Repère d'une culasse : objets bâtis avec +Y = radial, X = X. */
const surCul = (k, o, x = 0) => P(o, [CUL[k].x + x, 0, 0], [rad(CUL[k].a), 0, 0]);

/** Bride de refoulement ou d'aspiration complète : joint, bride, vis, rondelles ; rend la face de l'orifice. */
function brideComplete(api, l, q, R, ecl, compte) {
  const p = q.p.toArray(), d = q.d.toArray(), e = (k) => ecl.map((v, i) => v + d[i] * k), nl = { noLabel: compte.n > 0 };
  if (!l) api.part(R.joint, vers(p, d, jointO()), e(0.03), nl);
  api.part(R.bride, vers(p, d, brideO(l)), e(0.08), nl);
  const vs = [0, 1, 2].map((i) => { const g = vers([0, 0, 0], d); g.updateMatrixWorld(true); const a = PI / 2 + (i * 2 * PI) / 3; return V([Math.cos(a) * 0.0345, 0, Math.sin(a) * 0.0345]).applyMatrix4(g.children[0].matrixWorld).add(q.p).toArray(); });
  if (R.vis) vs.forEach((c, i) => { const s = { noLabel: compte.n > 0 || i > 0 };
    if (!l) api.part(R.rond, vers(plus(c, d, 0.0255), d, bague(0.0072, 0.0049, 0, 0.0024, 'blackOxide', 'y', [0, 0, 0], 18)), e(0.15), s);
    api.part(R.vis, l ? vers(plus(c, d, 0.0255), d, cylY(0.0072, 0, 0.0095, 'blackOxide', 10)) : vers(plus(c, d, 0.0279), d, visCreuse(0.0095, 0.03, 'blackOxide')), e(0.2), s); });
  else if (!l) api.add(fondre(...vs.map((c) => vers(plus(c, d, 0.0255), d, visCreuse(0.0095, 0.02, 'blackOxide')))));
  compte.n++;
  return prise(plus(p, d, EB), d);
}
// ------------------------------------------------------------------------------------------------ P280
export const P280 = (api, o = {}) => {
  const l = !!o.ensemble, pr = {}, c8 = { n: 0 };
  api.part('6', leroi(api, 'P282', l), [0, 0, 0], { labelAt: [0.1, -0.15, 0.17] });
  const R = { joint: '5', bride: '8', vis: '20', rond: '22' };
  // aspiration : joint torique, bloc, deux vis longues, coude #24
  let i = 0;
  for (const k of ['centre', 'droite', 'gauche']) {
    const u = radial(CUL[k].a), nl = { noLabel: i > 0 }, e = [-0.1, u[1] * 0.02, u[2] * 0.06], x = -DA;
    if (!l) api.part('1', surCul(k, S.torus(0.0265, 0.0022, 'rubber', { axis: 'x', pos: [x - 0.0012, RP, 0] })), [-0.05, 0, 0], nl);
    api.part('9', surCul(k, T(G(blocAsp(l)), [x - 0.0004, RP, 0])), e, nl);
    for (const s of [-1, 1]) {
      const p = [x - 0.0815, RP - 0.012, s * 0.036], n2 = { noLabel: i > 0 || s > 0 };
      if (!l) api.part('23', surCul(k, vers(p, [-1, 0, 0], bague(0.0105, 0.0066, 0, 0.003, 'blackOxide', 'y', [0, 0, 0], 20))), [e[0] - 0.09, e[1], e[2]], n2);
      api.part('21', surCul(k, l ? vers(p, [-1, 0, 0], cylY(0.0098, 0, 0.015, 'blackOxide', 10)) : vers(plus(p, [-1, 0, 0], 0.003), [-1, 0, 0], visCreuse(0.0127, 0.0762, 'blackOxide'))), [e[0] - 0.14, e[1], e[2]], n2);
    }
    // coude : du dessus du bloc, vers l'arrière au centre, vers le haut de biais sur les côtés
    const w = u[2] ? [0, u[2] > 0 ? u[2] : -u[2], u[2] > 0 ? -u[1] : u[1]] : [-1, 0, 0];
    const c = coudeJic(pt(k, x - 0.0409, RP + 0.0427), u, w, 24, 24, { a: 0.048 });
    api.part('10', c.o, [e[0], e[1] + u[1] * 0.1, e[2] + u[2] * 0.1], nl);
    pr[`aspiration_${k}`] = c.q; i++;
  }
  // refoulement : brides, raccords, rampe de fonte 2 po (coude, croix, té)
  const f = {}; for (const k of ['droite', 'gauche', 'centre']) f[k] = brideComplete(api, l, ref(k), R, [0.04, 0, 0], c8);
  const jd = droit(f.droite.p.toArray(), [1, 0, 0], 24), jg = droit(f.gauche.p.toArray(), [1, 0, 0], 24);
  api.part('7', jd.o, [0.2, 0, 0]); api.part('7', jg.o, [0.2, 0, 0], { noLabel: true });
  const X = 0.222, yh = f.centre.p.y, A = 0.0572, r2 = RT[32], c4 = [X, yh - 2 * A - 0.012, 0], c17 = [X, c4[1], 2 * A + 0.012], cE = [X, yh, 0], E = [0.24, 0.04, 0];
  const f11 = [f.centre.p.x, yh, 0], b15 = [X - A, yh, 0];
  api.part('11', fondre(vers(f11, [1, 0, 0], cylY(RT[24] * 0.94, -0.012, 0.004, Z, 26), hexa(0.0572, 0.003, 0.021, Z), cylY(RT[24], 0.02, Math.max(0.022, b15[0] - f11[0] - 0.012), Z, 26))), [0.13, 0.02, 0]);
  api.part('15', reduction(b15, [-1, 0, 0], r2, RT[24]), [0.18, 0.05, 0]);
  api.part('16', malleable(cE, [[-1, 0, 0], [0, -1, 0]], A, r2), [E[0], 0.16, 0]);
  api.part('18', tube([X, yh - A - 0.016, 0], [X, yh - A + 0.028 - 0.016 - 0.012 - 0.012, 0].map((v, j) => (j === 1 ? c4[1] + A - 0.016 : v)), r2, 'black'), [E[0], 0.1, 0]);
  api.part('4', malleable(c4, [[0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], A, r2), E);
  api.part('18', tube([X, c4[1], A - 0.016], [X, c4[1], c17[2] - A + 0.016], r2, 'black'), [E[0], 0.04, 0.08], { noLabel: true });
  api.part('17', malleable(c17, [[0, 0, 1], [0, 0, -1], [1, 0, 0]], A, r2), [E[0], 0.04, 0.17]);
  const j13 = droit(plus(c17, [1, 0, 0], A), [1, 0, 0], 32); api.part('13', j13.o, [E[0] + 0.12, 0.04, 0.17]); pr.refoulement = j13.q;
  const pb = plus(c17, [0, 0, 1], A); api.part('14', reduction(pb, [0, 0, 1], r2, RT[8], 'steel'), [E[0], 0.04, 0.24]);
  const pt2 = plus(pb, [0, 0, 1], r2 * 0.42);
  api.part('2', fondre(vers(pt2, [0, 0, 1], cylY(0.0035, -0.075, 0, 'inox', 12), cylY(RT[8], -0.008, 0.004, 'inox', 18), hexa(0.0222, 0.003, 0.021, 'inox'), cylY(0.0075, 0.02, 0.03, 'inox', 14))), [E[0], 0.04, 0.32]);
  const pg = plus(pt2, [0, 0, 1], 0.026);
  api.part('3', fondre(vers(pg, [0, 0, 1], hexa(0.0142, 0, 0.012, 'inox'), S.lathe([[0, 0.012], [0.008, 0.012], [0.03, 0.014], [0.0375, 0.017], [0.0385, 0.019], [0.0385, 0.027], [0.0365, 0.0285], [0.034, 0.0275], [0.034, 0.0255]], 'inox', { seg: l ? 24 : 44 }), S.lathe([[0.034, 0.0255], [0, 0.0255]], 'white', { seg: 32 }), T(S.box(0.0018, 0.0012, 0.03, 'black'), [0.006, 0.0262, -0.004], [0, 0.7, 0]), S.lathe([[0.0025, 0.0275], [0, 0.0275]], 'black', { seg: 12 }))), [E[0], 0.04, 0.4]);
  // coudes de retour : côté gauche et dessous, vers l'avant
  const pl = plus(c4, [0, 0, -1], A), pd = plus(c4, [0, -1, 0], A), k15 = r2 * 0.42;
  api.part('15', reduction(pl, [0, 0, -1], r2, RT[24]), [E[0], 0.04, -0.06], { noLabel: true }); api.part('15', reduction(pd, [0, -1, 0], r2, RT[24]), [E[0], -0.04, 0], { noLabel: true });
  const e1 = coudeJic(plus(pl, [0, 0, -1], k15), [0, 0, -1], [1, 0, 0], 24), e2 = coudeJic(plus(pd, [0, -1, 0], k15), [0, -1, 0], [1, 0, 0], 24);
  api.part('12', e1.o, [E[0], 0.04, -0.12]); api.part('12', e2.o, [E[0], -0.12, 0], { noLabel: true });
  // boyaux HA24553-34 (34 po) : têtes latérales vers la croix, en boucle vers l'avant
  const opt = { ...sansAdapt, sol: -1, radial: l ? 10 : 24, tours: 150, courbe: 9 };
  api.part('19', brancher(jg.q, e1.q, 0.0265, { ...opt, via: [[0.5, 0.205, -0.4], [0.64, 0.215, -0.25], [0.5, 0.235, -0.1]], mou: 1.03, courbe: 14, pas: 0.075, circuit: ['air-hp', 'Air comprimé', 'Culasse gauche', 'Croix de refoulement'] }), [0.42, 0.04, -0.1]);
  api.part('19', brancher(jd.q, e2.q, 0.0265, { ...opt, via: flexion(jd.q, e2.q, 0.0265, 0.4, 8), mou: 1, courbe: 10, pas: 0.085, circuit: ['air-hp', 'Air comprimé', 'Culasse droite', 'Croix de refoulement'] }), [0.42, -0.06, 0.12], { noLabel: true });
  return { view: { prises: pr, anchors: { pieds: V([0.0245 * K, YP, 0]), volant: V([XV, 0, 0]) } } };
};
// ------------------------------------------------------------------------------------------------ P460
/** Origine : axe de l'œil gauche (rép. 2) ; tendeur le long de +X ; 427 mm d'œil à œil au réglage du dessin. */
export const LT = 0.427;
export const P460 = (api, o = {}) => {
  const l = !!o.ensemble, rt = 0.0095, B = [0.1535, 0.3205];
  api.part('1', fondre(tx(cercle(0, 0, 0.0195, l ? 20 : 40), 0.176, 'zinc', { x: LT / 2, bevel: 0.001, trous: [[0, 0, rt + 0.0006]] }), ...[-1, 1].map((s) => cylE('z', s * 0.0188, s * 0.0194, 0.0065, LT / 2, 0, 'black', 14))), [0, 0, 0]);
  for (const s of [0, 1]) {
    const X = (x) => (s ? LT - x : x), k = s ? -1 : 1, e = [k * -0.12, 0, 0];
    const tige = l ? cylE('x', X(0.03), X(0.16), rt, 0, 0, 'steel', 14) : G(S.lathe((() => { const p = []; for (let i = 0; i < 40; i++) { const x = 0.05 + i * 0.0028; p.push([rt - 0.0014, X(x)], [rt, X(x + 0.0014)]); } if (s) p.reverse(); return p; })(), 'steel', { axis: 'x', seg: 20 }), cylE('x', X(0.026), X(0.05), rt, 0, 0, 'steel', 20));
    // embout à rotule : tête, bague sphérique, douille
    api.part(s ? '3' : '2', fondre(tige, S.ring(0.022, 0.0165, 0.0165, 'zinc', { axis: 'z', seg: l ? 22 : 40, pos: [X(0), 0, 0] }), S.lathe([[0.0096, -0.011], [0.0128, -0.011], [0.0155, -0.0065], [0.0166, 0], [0.0155, 0.0065], [0.0128, 0.011], [0.0096, 0.011], [0.0096, -0.011]], 'chrome', { axis: 'z', seg: 40, pos: [X(0), 0, 0] }), S.lathe([[0.007, X(0.0185)], [0.0125, X(0.026)], [0.0125, X(0.066)], [rt, X(0.068)]].slice()[s ? 'reverse' : 'slice'](), 'zinc', { axis: 'x', seg: 24 })), e, { labelAt: [X(0.04), 0.012, 0] });
    api.part(s ? '4' : '5', T(S.nut(0.0286, 0.0105, 'zinc', { axis: 'x' }), [X(0.0735), 0, 0]), [k * -0.05, 0, 0]);
  }
  return { view: { anchors: { a: V([0, 0, 0]), b: V([LT, 0, 0]) } } };
};
// ------------------------------------------------------------------------------------------------ P432
export const P432 = (api, o = {}) => {
  const l = !!o.ensemble, C = M.rouge, pr = {}, c7 = { n: 0 }, c9 = { n: 0 };
  api.part('4', leroi(api, 'P434', l), [0, 0, 0], { labelAt: [0.1, -0.15, 0.17] });
  // aspiration : bride ronde (9) et coude #24 vers le haut ; joint torique (2) entre culasse et bride
  let i = 0;
  for (const k of ['centre', 'droite', 'gauche']) {
    const q = asp(k), p = q.p.toArray(), nl = { noLabel: i > 0 };
    if (!l) api.part('2', S.torus(0.0262, 0.0022, 'rubber', { axis: 'x', pos: [p[0] - 0.0004, p[1], p[2]] }), [-0.03, 0, 0], nl);
    const vs = l ? [] : [0, 1, 2].map((j) => { const a = PI / 2 + (j * 2 * PI) / 3; return T(P(visCreuse(0.0095, 0.02, 'blackOxide', '-x')), [p[0] - 0.026, p[1] + Math.sin(a) * 0.0345, p[2] + Math.cos(a) * 0.0345]); });
    api.part('9', fondre(vers(p, [-1, 0, 0], brideO(l)), ...vs), [-0.09, 0, 0], nl);
    const c = coudeJic(plus(p, [-1, 0, 0], EB), [-1, 0, 0], [0, 1, 0], 24, 24, { a: 0.046 });
    api.part('8', c.o, [-0.18, 0, 0], nl); pr[`aspiration_${k}`] = c.q; i++;
  }
  // refoulement : joint (3), bride (7) ; raccord droit (6) au centre et à droite, coude (8) à gauche
  const f = {}; for (const k of ['centre', 'droite', 'gauche']) f[k] = brideComplete(api, l, ref(k), { joint: '3', bride: '7' }, [0.02, 0, 0], c7);
  const a = droit(f.centre.p.toArray(), [1, 0, 0], 24), b = droit(f.droite.p.toArray(), [1, 0, 0], 24), c = coudeJic(f.gauche.p.toArray(), [1, 0, 0], [0, -0.5, 0.866], 24, 24, { a: 0.046 });
  api.part('6', a.o, [0.16, 0, 0]); api.part('6', b.o, [0.16, 0, 0], { noLabel: true }); api.part('8', c.o, [0.16, 0, 0], { noLabel: true });
  pr.refoulement_centre = a.q; pr.refoulement_droite = b.q; pr.refoulement_gauche = c.q;
  // patte du bloc du filtre à huile, contre le carter
  api.part('1', fondre(tx(conge([[0.135, 0.12], [0.22, 0.12], [0.255, 0.3], [0.255, 0.395], [0.135, 0.395], [0.135, 0.3], [0.1, 0.12]].map(([z, y]) => [z, y]), 0.01).reverse(), 0.0065, C, { x: 0.166, trous: [[0.165, 0.33, 0.006], [0.225, 0.33, 0.006]] }), T(S.box(0.05, 0.0065, 0.12, C, { r: 0.002 }), [0.144, 0.123, 0.16])), [0.1, 0.12, 0.05]);
  // berceau : deux cornières de bout, deux longerons en U, arbre de pivot, oreilles et traverse du tendeur
  const g = G(), yL = -0.203, yB = -0.303, xa = -0.17, xb = 0.217, t = 0.0095, zg = [-0.41, 0.264];
  for (const x of [xa, xb]) { const s = x < 0 ? -1 : 1, u = [[0, yL], [s * -0.038, yL], [s * -0.038, yL - 0.007], [s * -0.007, yL - 0.007], [s * -0.007, yB + 0.017], [s * -0.038, yB + 0.017], [s * -0.038, yB + 0.01], [0, yB + 0.01]].map(([q, y]) => [x + s * 0.02 + q, y]); g.add(T(tz(s > 0 ? u : u.reverse(), zg[1] - zg[0], C), [0, 0, (zg[0] + zg[1]) / 2])); }
  for (const [z, s] of [[zg[0], -1], [zg[1], 1]]) { const c2 = conge([[0, yL + 0.008], [s * t, yL + 0.008], [s * t, yB + t, 0.008], [s * 0.105, yB + t], [s * 0.105, yB], [0, yB, 0.012]], 0, 5).map(([q, y]) => [z + q, y]); g.add(tx(s > 0 ? c2 : c2.reverse(), 0.647, C, { x: 0.0085 })); for (const x of [-0.25, 0.27]) g.add(cylE('y', yB + t, yB + t + 0.0006, 0.0105, x, z + s * 0.068, 'black', 16)); if (!l) for (const x of [xa, xb]) g.add(S.weld([[x - 0.02, yL - 0.01, z - s * 0.001], [x - 0.02, yB + 0.02, z - s * 0.001]], 0.007, C)); }
  // semelle basculante : pivot Ø 25 à z = -0,295, tôle sous les pieds du compresseur
  const zp = -0.295, yp = -0.145;
  g.add(ty(conge([[-0.135, -0.27], [0.18, -0.27], [0.18, 0.26], [-0.135, 0.26]], 0.01).reverse(), 0.012, C, { y: -0.239 }));
  for (const [x, s] of [[xa - 0.026, -1], [xb + 0.026, 1]]) {
    g.add(tx(conge([[zp - 0.045, yL + 0.001], [zp - 0.045, yp + 0.02, 0.03], [zp + 0.015, 0.0, 0.03], [zp + 0.105, 0.0, 0.03], [zp + 0.105, -0.06, 0.02], [zp + 0.05, yp, 0.02], [zp + 0.045, yL + 0.001]], 0.006).reverse(), 0.0127, C, { x: x - s * 0.02, trous: [[zp, yp, 0.0128]] }));
    g.add(vers([x - s * 0.013, yp, zp], [s, 0, 0], bague(0.022, 0.0128, 0, 0.004, 'zinc', 'y', [0, 0, 0], 28), hexa(0.038, 0.004, 0.024, 'zinc'), cylY(0.0125, 0.02, 0.034, 'zinc', 20)));
  }
  g.add(cylE('x', xa - 0.03, xb + 0.03, 0.0125, yp, zp, 'steel', 22), hss([xa - 0.006, -0.03, -0.228], [xb + 0.006, -0.03, -0.228], 0.045, 0.045, C, { t: 0.005 }), ...[-0.1, 0.14].map((x) => tx([[zp - 0.022, yp - 0.03], [zp + 0.022, yp - 0.03], [zp + 0.05, -0.24], [zp - 0.0, -0.24]], 0.01, C, { x })));
  // chapes du tendeur : sur la cornière gauche et sur la traverse
  const A = [0.0, -0.217, -0.569], B = [0, A[1] + (LT * 0.196) / Math.hypot(0.374, 0.196), A[2] + (LT * 0.374) / Math.hypot(0.374, 0.196)];
  for (const s of [-1, 1]) {
    g.add(tx(conge([[A[2] - 0.02, A[1] + 0.022, 0.018], [A[2] + 0.06, A[1] + 0.022, 0.012], [zg[0] - 0.001, A[1] + 0.022], [zg[0] - 0.001, yB + t], [A[2] + 0.05, yB + t], [A[2] - 0.022, A[1] - 0.022, 0.018]], 0).reverse(), 0.0095, C, { x: s * 0.018, trous: [[A[2], A[1], 0.0097]] }));
    g.add(tx(conge([[B[2] - 0.022, B[1] - 0.02, 0.012], [B[2] + 0.02, B[1] - 0.02, 0.006], [B[2] + 0.02, B[1] + 0.02, 0.016], [B[2] - 0.022, B[1] + 0.02, 0.016]], 0).reverse(), 0.0095, C, { x: s * 0.018, trous: [[B[2], B[1], 0.0097]] }), tx([[B[2] - 0.014, B[1] - 0.012], [B[2] + 0.02, B[1] - 0.012], [-0.206, -0.05], [-0.25, -0.05]], 0.0095, C, { x: s * 0.018 }));
  }
  for (const p of [A, B]) g.add(vers([-0.0228, p[1], p[2]], [-1, 0, 0], hexa(0.0286, 0, 0.012, 'zinc')), cylE('x', -0.023, 0.04, 0.0094, p[1], p[2], 'zinc', 18), vers([0.0228, p[1], p[2]], [1, 0, 0], hexa(0.0286, 0, 0.016, 'zinc')));
  g.add(vis([-0.08, 0.129].flatMap((x) => [-1, 1].map((q) => [x * K, -0.2, q * 0.1735 * K])), 0.0159));
  const DY = YP + 0.233; // le berceau monte sous les pieds du compresseur
  api.part('10', T(fondre(g), [0, DY, 0]), [0, -0.3, 0], { labelAt: [0.25, -0.29, 0.3] });
  const te = poser(api, 'P460', A, null, o);
  { const x = V(B).sub(V(A)).normalize(), z = new THREE.Vector3(1, 0, 0), y = new THREE.Vector3().crossVectors(z, x); te.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z)); }
  te.position.y += DY;
  api.part('5', te, [0, 0.02, -0.2]);
  // détail M : piquage de pression d'huile au bas du carter, coude puis deux tés tournants
  const p0 = [0.166, -0.175, -0.03], n6 = coudeJic(p0, [1, 0, 0], [0, 0, 1], 6, 8);
  const t1 = teP(n6.q, [0, 1, 0]), t2 = teP(t1.q2, [0, 0, 1]);
  api.part('13', fondre(cylE('x', 0.15, 0.167, 0.018, p0[1], p0[2], 'grey', 20), n6.o), [0.12, 0, 0]); api.part('12', t1.o, [0.16, 0, 0.06]); api.part('11', t2.o, [0.16, 0.06, 0.06]);
  pr.huile_1 = t1.q1; pr.huile_2 = t2.q1; pr.huile_3 = t2.q2;
  return { view: { prises: pr, anchors: { semelle: V([0.0085, yB + DY, 0]) } } };
};
import { teJic } from './fer.js';
const teP = (q, s) => teJic(q.p.toArray(), q.d.toArray(), s, 6);
