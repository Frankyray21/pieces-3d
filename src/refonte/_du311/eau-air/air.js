// Air comprimé : P322 (tuyauterie marche/arrêt, TVK), P392 (réservoir, TVK), P190 (réservoir), P192 (tuyauterie), P188 (ensemble), roues.
import * as P from './pieces.js';
import { S, THREE, M, V, G, T, PI, rad, fondre, tz, ty, bloc, conge, prise, etat, N, J, vers, plus, base, prB, cyl, tube, hexa, soud } from './pieces.js';
import { poser, prisesDe, arc } from '../outils.js';
import { gaine } from '../../_commun/raccords.js';

const R2 = 0.0335; // rayon extérieur du boyau d'air de 2 po
/** Boyau de 2 po en courbe de Bézier entre deux bouts (p, sens de sortie). */
function boyau2(a, da, b, db, k1, k2, r = R2) {
  const A = V(a), B = V(b), c = new THREE.CubicBezierCurve3(A, V(plus(a, da, k1)), V(plus(b, db, k2)), B);
  return gaine([plus(a, da, -0.02), ...Array.from({ length: 15 }, (_, i) => c.getPoint(i / 14)), plus(b, db, -0.02)], r, 'hose', { radial: etat.l ? 12 : 26, pas: etat.l ? 1.4 : 0.35 });
}
const DN = { noLabel: true };
/** Pose l'ensemble équerre + accouplement + vérin rotatif sur la tige d'une vanne. */
function poserCommande(api, p, dy, dx, refs, ecl) {
  const C = P.commande(), e = (k) => ecl.map((v, i) => v + V(dy).toArray()[i] * k), b = (o) => base(p, dy, dx, o);
  api.part(refs.equerre, b(C.equerre), e(0.1)); api.part(refs.verin, b(C.verin), e(0.3));
  if (!etat.l) {
    api.part(refs.arbre, b(C.arbre), e(0.2));
    C.M8.forEach(([v, r], i) => { api.part(refs.m8, b(v), e(0.16), { noLabel: i > 0 }); api.part(refs.r8, b(T(G(r), [C.M8[i][2][0], 0, C.M8[i][2][2]])), e(0.14), { noLabel: i > 0 }); });
    C.M516.forEach(([v, r, q], i) => { api.part(refs.v5, b(v), e(0.05), { noLabel: i > 0 }); api.part(refs.r5, b(T(G(r), q)), e(0.07), { noLabel: i > 0 }); });
  }
  return { ouvrir: prB(C.pr.ouvrir, p, dy, dx), fermer: prB(C.pr.fermer, p, dy, dx) };
}

// ------------------------------------------------------------------ P322
// Origine : axe du collecteur, au centre du coude du bas (sortie). Collecteur le long de Z, entrée vers -Z ; sortie vers l'avant (+X).
export const P322 = (api) => {
  const pr = {}, zz = [0, 0, 1], mz = [0, 0, -1], bas = [0, -1, 0], haut = [0, 1, 0], av = [1, 0, 0], A = P.TF[32][0], g = 0.012;
  const e = (k, y = 0, x = 0) => [x, y, k];
  // sortie : coude, mamelon, coude, plaque de retenue, mamelon, adaptateur à bride, jeu de bride
  const c1 = P.coudeF([0, 0, 0], mz, haut), y2 = 2 * A + g, c2 = P.coudeF([0, y2, 0], bas, av);
  api.part('22', fondre(c1.o), e(0.3)); api.part('26', fondre(P.mamelon(c1.e2, haut, g)), e(0.3, 0.09)); api.part('22', fondre(c2.o), e(0.3, 0.2), DN);
  api.part('26', fondre(P.mamelon(c2.e2, av, 0.018)), e(0.3, 0.2, 0.2), DN);
  api.part('11', fondre(P.whip(plus(c2.e2, av, 0.0015), av, [0, 0.35, -0.94])), e(0.3, 0.2, 0.1));
  const bd = P.brideAdapt(plus(c2.e2, av, 0.018), av, zz); api.part('4', fondre(bd.o), e(0.3, 0.2, 0.3));
  api.part('21', fondre(P.brideFendue(bd.e, av, zz)), e(0.3, 0.2, 0.42)); pr.sortieAir = prise(bd.e, av);
  // collecteur soudé : tube et quatre demi-manchons vers le bas
  const L = 0.25, z0 = -(A - 0.019), z1 = z0 - L, zp = [0.0465, 0.0805, 0.117, 0.16].map((k) => z1 + k), rp = [N[6], N[6], N[6], N[8]], yb = -0.046;
  const col = G(P.mamelon([0, 0, z0 - 0.019], mz, L - 0.038, 32, 'inox'));
  zp.forEach((z, i) => col.add(vers([0, -0.024, z], bas, tube(rp[i] * 1.45, rp[i] * 0.9, 0, -yb - 0.024, 'inox', 22), P.fondNoir(rp[i] * 0.95, 0.012)), ...(etat.l ? [] : [S.weldRing(rp[i] * 1.5, 0.004, 'inox', { pos: [0, -0.0305, z] })])));
  api.part('12', fondre(col), e(0.12));
  const te = P.teF([0, 0, z1 + 0.019 - A], zz, [-1, 0, 0]); api.part('24', fondre(te.o), e(0)); api.part('23', fondre(P.bouchonCarre(te.b, [-1, 0, 0])), e(0, 0, -0.16));
  api.part('26', fondre(P.mamelon(te.e0, mz, g)), e(-0.08), DN);
  const cl = P.clapetLigne([0, 0, te.e0[2] - g - 0.0675], zz, [-0.7, 0.7, 0]); api.part('8', fondre(cl.o), e(-0.18));
  api.part('26', fondre(P.mamelon(cl.e0, mz, g)), e(-0.27), DN);
  const vb = P.vanneBille([0, 0, cl.e0[2] - g - 0.067], zz, bas); api.part('5', fondre(vb.o), e(-0.37));
  const q = poserCommande(api, vb.tige, bas, zz, { equerre: '2', arbre: '3', verin: '6', m8: '1', r8: '29', v5: '27', r5: '28' }, [0, 0, -0.37]);
  api.part('25', fondre(P.mamelon(vb.e0, mz, 0.064)), e(-0.5));
  const c0 = P.coudeF([0, 0, vb.e0[2] - 0.064 - A], zz, bas); api.part('22', fondre(c0.o), e(-0.62), DN);
  // vérin : deux coudes de 1/4 NPT à -06 JIC, l'un vers l'arrière, l'autre vers le bas (dessin)
  for (const [n, s, x, i] of [['ouvrir', [0, -1, 0], 1, 0], ['fermer', [-1, 0, 0], -1, 1]]) { const c = P.coude(q[n].p.toArray(), q[n].d.toArray(), s, N[4], J[6]); api.part('15', fondre(c.o), [0, -0.3, -0.37 + 0.12 * x], { noLabel: i > 0 }); pr[n] = c.q; }
  // boyau d'air 2 po x 28 po : embout fileté dans le coude, l'autre bout à écrou tournant vers le coude du réservoir (P392 rép. 7)
  const h0 = c0.e2, h1 = [0, -0.32, -0.405], d1 = [0, 0, 1], a = plus(h0, bas, 0.045), b = plus(h1, d1, -0.116);
  const hs = G(boyau2(a, bas, b, mz, 0.2, 0.17), fondre(vers(h0, bas, P.filet(N[32], -0.012, 0.012), cyl(N[32] * 0.98, 0.011, 0.045, 'zinc', 28), T(P.douille(R2), [0, 0.026, 0])), P.ecrouTournant(h1, d1, R2)));
  if (!etat.l) hs.add(P.capuchon(plus(h1, d1, 0.0005), d1, 0.0318));
  api.part('9', hs, [0, -0.12, -0.62]); pr.entreeAir = prise(h1, d1);
  // sorties du collecteur : mano (16), bouchon (20), eau de nettoyage par clapet 1/4 (16, 18, 10, 13), eau par clapet 1/2 (17, 19, 7, 14)
  const po = (i) => [0, yb, zp[i]], y = (k) => e(0.12, -k);
  const d16 = P.droit(po(0), bas, N[6], J[6]); api.part('16', fondre(d16.o), y(0.07)); pr.pressionAir = d16.q;
  api.part('20', fondre(P.bouchonCreux(po(1), bas, N[6])), y(0.07)); pr.orificeV30 = prise(po(1), bas);
  const pile = (i, rn, rj, rv, s, Lc, refs, n) => {
    const a1 = P.droit(po(i), bas, rn, rj), b1 = P.pivot(a1.q.p.toArray(), bas, rj, rv), v = P.clapetHex(b1.e, bas, s, Lc, rv), k = P.coude(v.e, bas, [-0.7071, -0.7071, 0], rv, rj, { b: rj * 1.6 });
    [a1.o, b1.o, v.o, k.o].forEach((o, j) => api.part(refs[j], fondre(o), y(0.07 + 0.07 * j), refs[j] === '16' ? DN : {})); pr[n] = k.q;
  };
  pile(2, N[6], J[6], N[4], 0.027, 0.066, ['16', '18', '10', '13'], 'entreeEau1');
  pile(3, N[8], J[8], N[8], 0.037, 0.093, ['17', '19', '7', '14'], 'entreeEau2');
  return { view: { prises: pr } };
};

// ------------------------------------------------------------------ réservoir CX022407 (14 po x 30 po, 17 gal), axe X, centre à l'origine
const RT = 0.1778, LT = 0.3695; // rayon, demi-longueur bout à bout des fonds
function reservoir(bossages, m = 'rougeMRI') {
  const p = [], yc = 0.262, n = etat.l ? 8 : 34;
  for (let i = 0; i <= n; i++) { const a = (PI / 2) * (i / n), q = 2.35; p.push([Math.pow(Math.sin(a), 2 / q) * RT, -(yc + Math.pow(Math.cos(a), 2 / q) * (LT - yc))]); }
  const pr = [...p, ...p.map(([r, y]) => [r, -y]).reverse()];
  const g = G(S.lathe(pr, m, { axis: 'x', seg: etat.l ? 30 : 72 }));
  if (!etat.l) for (const s of [-1, 1]) g.add(S.weldRing(RT + 0.0006, 0.008, m, { axis: 'x', pos: [s * 0.206, 0, 0] }));
  for (const [q, d, t, h] of bossages) { const r = N[t]; g.add(vers(q, d, tube(r * 1.37, r * 0.93, -0.03, h, m, 30), P.fondNoir(r, h * 0.4)), ...(etat.l ? [] : [vers(q, d, S.weldRing(r * 1.42, 0.006, m, { pos: [0, d[0] ? 0.001 : -0.004, 0] }))])); }
  return fondre(g);
}
/** Soupape de sûreté réglée à 450 psi : entrée 1 po, le long de +Y ; sortie 1 1/2 po vers +X ; levier vers -X. */
function soupape() {
  const m = 'brass', g = G(cyl(N[16], -0.012, 0.008, m), hexa(0.045, 0.006, 0.03, m), S.lathe([[0, 0.028], [0.022, 0.028], [0.029, 0.036], [0.031, 0.045], [0.031, 0.098], [0.028, 0.104], [0, 0.104]], m, { seg: etat.l ? 18 : 36 }),
    vers([0, 0.07, 0], [1, 0, 0], S.lathe([[0, 0.02], [0.0285, 0.02], [0.031, 0.026], [0.031, 0.036], [0.034, 0.038], [0.034, 0.056], [0.0325, 0.058], [N[24], 0.058], [N[24], 0.04], [0, 0.04]], m, { seg: etat.l ? 18 : 34 }), P.fondNoir(N[24], 0.041)),
    hexa(0.052, 0.103, 0.118, m), S.lathe([[0, 0.117], [0.0225, 0.117], [0.0225, 0.18], [0.0195, 0.186], [0.0195, 0.196], [0, 0.196]], m, { seg: etat.l ? 16 : 32 }), cyl(0.0125, 0.195, 0.217, m), hexa(0.021, 0.2, 0.21, m), S.lathe([[0, 0.216], [0.011, 0.216], [0.0135, 0.222], [0.0125, 0.233], [0.006, 0.239], [0, 0.24]], 'steel', { seg: 20 }));
  g.add(tz(conge([[-0.018, 0.208], [-0.013, 0.206], [-0.028, 0.15], [-0.03, 0.118], [-0.034, 0.118], [-0.033, 0.152]], 0.002), 0.017, 'steel'), bloc(-0.0165, 0.0165, 0.2115, 0.2145, -0.0085, 0.0085, 'steel', 0.001), cyl(0.004, 0.103, 0.109, 'steel', 10));
  if (!etat.l) g.add(vers([0.0, 0.066, 0.031], [0, 0, 1], T(S.nameplate(0.026, 0.03, { material: 'zinc' }), [0, 0, 0], [-PI / 2, 0, 0])));
  return fondre(g);
}
// P392. Origine : centre du plan d'appui des quatre pattes ; axe du réservoir X à 8 cm au-dessus ; boyau vers l'arrière (-X), soupape à droite (+Z).
export const P392 = (api, opts = {}) => {
  const H = 0.08, pr = {}, ec = (o) => T(G(o), [0, H, 0]), bas = [0, -1, 0], y = (p) => [p[0], p[1] + H, p[2]];
  const polaire = (deg, x, r) => [[x, Math.cos(rad(deg)) * r, Math.sin(rad(deg)) * r], [0, Math.cos(rad(deg)), Math.sin(rad(deg))]];
  const h2 = 0.034, h1 = 0.022, B = {
    ent: [[-LT + 0.004, 0, 0], [-1, 0, 0], 32, 0.036], sor: [[LT - 0.004, 0, 0], [1, 0, 0], 32, 0.036], p5: [...polaire(-34, -0.073, RT), 32, h2], p14: [...polaire(-34, 0.075, RT), 32, h2],
    p13: [...polaire(0, -0.074, RT), 12, h1], p9: [...polaire(0, 0.074, RT), 12, h1], p10: [...polaire(18, 0, RT), 16, h1], p8: [...polaire(90, 0, RT), 12, h1], p12: [...polaire(-90, 0, RT), 8, h1], p6: [...polaire(180, 0, RT), 8, h1] };
  const f = (k) => [y(plus(B[k][0], B[k][1], B[k][3])), B[k][1]];
  api.part('4', ec(reservoir(Object.values(B))), [0, 0, 0]);
  // colliers en U renversé, pattes à plat
  const rs = RT + 0.0035, li = [[-0.262, 0.003 - H], [-rs, 0.003 - H], ...arc(0, 0, rs, 180, 0, etat.l ? 18 : 40), [rs, 0.003 - H], [0.262, 0.003 - H]];
  const n = conge(li.map(([a, b], i) => [a, b, i === 1 || i === li.length - 2 ? 0.009 : 0]), 0, 4);
  for (const x of [-0.153, 0.153]) {
    const c = G(T(P.tx(P.lev(n, 0.006), 0.05, 'rougeMRI'), [x, 0, 0]));
    api.part('1', ec(fondre(c)), [0, 0.28, 0], { noLabel: x > 0 });
    for (const z of [-0.224, 0.224]) {
      const nl = { noLabel: !(x > 0 && z > 0) };
      api.part('16', T(S.bolt(0.0127, 0.038, 'zinc'), [x, 0.0088, z]), [0, 0.38, 0], nl);
      if (etat.l) continue;
      api.part('17', tube(0.0135, 0.0067, 0.0061, 0.0087, 'zinc', 24).translateX(x).translateZ(z), [0, 0.34, 0], nl);
      api.part('17', tube(0.0135, 0.0067, -0.0155, -0.0129, 'zinc', 24).translateX(x).translateZ(z), [0, -0.08, 0], { noLabel: true });
      api.part('18', T(S.nut(0.019, 0.011, 'zinc'), [x, -0.0213, z]), [0, -0.12, 0], nl);
    }
  }
  // arrivée d'air : mamelon, coude à 45 degrés, boyau 2 po x 28 po
  const [pe, de] = f('ent'), s45 = [-0.7071, 0.7071, 0]; api.part('15', fondre(P.mamelon(pe, de, 0.012)), [-0.08, 0, 0]);
  const c11 = P.coudeF(plus(pe, de, 0.012 + 0.043), [1, 0, 0], s45, 32, 'darkSteel', 0.71); api.part('11', fondre(c11.o), [-0.16, 0, 0]);
  const h1p = [-0.86, 0.0, 0.29], a = plus(c11.e2, s45, 0.045), b = plus(h1p, bas, -0.116);
  const hs = G(boyau2(a, s45, b, [0, 1, 0], 0.17, 0.27), fondre(vers(c11.e2, s45, P.filet(N[32], -0.012, 0.012), cyl(N[32] * 0.98, 0.011, 0.045, 'zinc', 28), T(P.douille(R2), [0, 0.026, 0])), P.ecrouTournant(h1p, bas, R2)));
  if (!etat.l) hs.add(P.capuchon(plus(h1p, bas, 0.0005), bas, 0.0318));
  if (opts.boyau3) api.part('3', opts.boyau3, [-0.3, 0.12, 0]); else if (!opts.sansAir) api.part('3', hs, [-0.3, 0.12, 0]); // dans la machine : boyau branché par le montage
  pr.boyau3 = prise(plus(c11.e2, s45, 0), s45); pr.entreeAir = prise(h1p, bas);
  const pose = (ref, r, e, n2) => { api.part(ref, fondre(r.o), e); if (n2) pr[n2] = r.q; };
  pose('7', P.coude(...f('sor'), [0, 0, -1], N[32], J[32], { a: 0.062, b: 0.05 }), [0.16, 0, 0], 'versTuyauterie');
  const [p5, d5] = f('p5'); pose('5', P.coude(p5, d5, P.unit([-0.66, 0.75, 0.05]), N[32], J[32], { a: 0.05, b: 0.036 }), [0, 0.2, -0.12], 'entree2');
  api.part('14', fondre(P.bouchon(...f('p14'), N[32], { m: 'darkSteel' })), [0, 0.2, -0.12]); api.part('13', fondre(P.bouchon(...f('p13'), N[12], { m: 'darkSteel' })), [0, 0.22, 0]);
  pose('9', P.droit(...f('p9'), N[12], J[8]), [0, 0.22, 0], 'air8'); pose('8', P.droit(...f('p8'), N[12], J[6]), [0, 0, 0.16], 'pressionReservoir');
  api.part('12', fondre(P.bouchon(...f('p12'), N[8], { m: 'darkSteel' })), [0, 0, -0.16]);
  pose('6', P.coude(...f('p6'), [-1, 0, 0], N[8], J[8]), [0, -0.2, 0], 'purge');
  // soupape de sûreté sur son coude mâle-femelle de 1 po, sortie vers le bas
  const [p1, d1] = f('p10'), th = rad(18), t1 = [0, -Math.sin(th), Math.cos(th)], cc = plus(p1, d1, 0.04), cf = plus(cc, t1, 0.034);
  api.part('10', fondre(vers(p1, d1, P.filet(N[16], -0.01, 0.01, 'darkSteel')), P.tuyau([plus(p1, d1, 0.003), cc, plus(cf, t1, -0.004)], 0.0215, 'darkSteel', { rc: 0.024, radial: etat.l ? 14 : 24 }), vers(plus(cf, t1, -0.017), t1, tube(0.0262, N[16], 0, 0.017, 'darkSteel', 32))), [0, 0.16, 0.05]);
  api.part('2', base(cf, t1, [0, -Math.cos(th), -Math.sin(th)], soupape()), [0, 0.12, 0.18]); pr.soupape = prise(plus(plus(cf, t1, 0.07), [0, -Math.cos(th), -Math.sin(th)], 0.058), [0, -Math.cos(th), -Math.sin(th)]);
  return { view: { prises: pr } };
};

// ------------------------------------------------------------------ P190. Origine : centre du réservoir ; axe Z ; soupape à gauche (-Z), départs vers l'arrière (-X).
const RZ = (o) => T(G(o), null, [0, -PI / 2, 0]); // +X du réservoir -> +Z de la machine
export const P190 = (api) => {
  const pr = {}, pol = (deg, z, r) => { const a = rad(deg), d = [-Math.cos(a), Math.sin(a), 0]; return [[d[0] * r, d[1] * r, z], d]; };
  const B = { d: [...pol(19.6, 0.0725, RT), 32, 0.034], g: [...pol(19.6, -0.0725, RT), 32, 0.034], a: [...pol(-10.5, 0.074, RT), 12, 0.022], b: [...pol(-10.5, -0.074, RT), 12, 0.022], c: [...pol(-29.5, 0, RT), 16, 0.022], h: [...pol(100, 0, RT), 8, 0.022], k: [...pol(-90, 0, RT), 8, 0.022], bg: [[0, 0, -LT + 0.004], [0, 0, -1], 32, 0.036], bd: [[0, 0, LT - 0.004], [0, 0, 1], 32, 0.036] };
  const versX = ([p, d, t, h]) => [[p[2], p[1], -p[0]], [d[2], d[1], -d[0]], t, h]; // repère du réservoir (axe X)
  api.part('3', fondre(RZ(reservoir(Object.values(B).map(versX)))), [0, 0, 0]);
  const f = (k) => [plus(B[k][0], B[k][1], B[k][3]), B[k][1]];
  for (const [i, k] of ['d', 'g'].entries()) {
    const [p, d] = f(k), z = [0, 0, 1], nl = { noLabel: i > 0 }, b = P.brideAdapt(plus(p, d, 0.012), d, z);
    api.part('14', fondre(P.mamelon(p, d, 0.012)), [-0.08, 0.03, 0], nl); api.part('1', fondre(b.o), [-0.16, 0.06, 0], nl);
    api.part('6', fondre(P.brideFendue(b.e, d, z)), [-0.25, 0.09, 0], nl); pr[i ? 'departG' : 'departD'] = prise(b.e, d);
  }
  const F = { m: 'darkSteel' };
  api.part('10', fondre(P.bouchon(...f('a'), N[12], F)), [-0.14, 0, 0]); api.part('10', fondre(P.bouchon(...f('b'), N[12], F)), [-0.14, 0, 0], DN); api.part('11', fondre(P.bouchon(...f('c'), N[16], F)), [-0.12, -0.06, 0]);
  api.part('9', fondre(P.bouchon(...f('h'), N[8], F)), [0, 0.14, 0]); api.part('9', fondre(P.bouchon(...f('k'), N[8], F)), [0, -0.14, 0], DN); api.part('12', fondre(P.bouchon(...f('bd'), N[32], F)), [0, 0, 0.15]);
  // soupape : coude mâle-femelle 2 po, réduction 2 x 1 po, soupape, coude de décharge 1 1/2 po à 45 degrés
  const [pg, dg] = f('bg'), u = P.unit([-0.92, 0.39, 0]), c = plus(pg, dg, 0.056), e = plus(c, u, 0.055);
  api.part('8', fondre(vers(pg, dg, P.filet(N[32], -0.012, 0.012, 'darkSteel')), P.tuyau([plus(pg, dg, 0.003), c, plus(e, u, -0.006)], 0.0355, 'darkSteel', { rc: 0.036, radial: etat.l ? 14 : 28 }), vers(plus(e, u, -0.019), u, tube(0.042, N[32], 0, 0.019, 'darkSteel', 40))), [0, 0, -0.14]);
  api.part('7', fondre(vers(e, u, P.filet(N[32], -0.012, 0.004, 'darkSteel'), P.hexaCreux(0.064, 0.003, 0.0195, N[16], 'darkSteel'))), [-0.09, 0.03, -0.14]);
  const v = plus(e, u, 0.0195), w = P.unit([-0.39, -0.92, 0]); api.part('2', base(v, u, w, soupape()), [-0.2, 0.08, -0.14]);
  const o = plus(plus(v, u, 0.07), w, 0.058), s = P.unit([-0.93, -0.36, 0]), k = plus(o, w, 0.033), q = plus(k, s, 0.04);
  api.part('13', fondre(vers(o, w, P.filet(N[24], -0.012, 0.008, 'darkSteel')), P.tuyau([plus(o, w, 0.002), k, plus(q, s, -0.005)], 0.0285, 'darkSteel', { rc: 0.03, radial: etat.l ? 12 : 24 }), vers(plus(q, s, -0.017), s, tube(0.035, N[24], 0, 0.017, 'darkSteel', 32), P.fondNoir(N[24], 0.004))), [-0.2, -0.05, -0.14]); pr.decharge = prise(q, s);
  // berceau : deux croissants reliés par une tôle ; colliers boulonnés aux oreilles
  const t0 = 66, t1 = -112, ri = RT + 0.0045, re = 0.236, cr = [...arc(0, 0, ri, t0, t1, 30), ...arc(0, 0, re, t1 + 8, -78, 5), [0.19, -0.14], ...arc(0, 0, re, -28, t0 - 6, 16)];
  const ber = G(), zc = [-0.197, 0.197], D = (a, r, z) => [Math.cos(rad(a)) * r, Math.sin(rad(a)) * r, z];
  const oreille = (a, s, m) => { const d = D(a, 1, 0), t = [-Math.sin(rad(a)) * s, Math.cos(rad(a)) * s, 0]; return (z, dec) => base(plus([d[0] * (ri - 0.002), d[1] * (ri - 0.002), z], t, dec), d, [0, 0, 1], bloc(-0.025, 0.025, 0, 0.056, -0.003, 0.003, m, 0.0015)); };
  const o1 = oreille(t0, 1, 'rougeMRI'), o2 = oreille(t1, -1, 'rougeMRI');
  for (const z of zc) { ber.add(T(tz(cr, 0.008, 'rougeMRI', { bevel: 0.0006 }), [0, 0, z]), o1(z, 0.0015), o2(z, 0.0015)); }
  const tolB = P.lev([[re - 0.004, 0.09], [re - 0.004, -0.09], [0.185, -0.146], [-0.02, -0.226]], 0.006); ber.add(tz(conge(tolB, 0.002), 0.386, 'rougeMRI'));
  if (!etat.l) for (const z of zc) for (const s of [-1, 1]) ber.add(soud([[re - 0.008, 0.08, z + s * 0.006], [re - 0.008, -0.08, z + s * 0.006], [0.182, -0.143, z + s * 0.006]], 0.005));
  api.part('4', fondre(ber), [0.3, -0.03, 0]);
  for (const [i, z] of zc.entries()) {
    const nl = { noLabel: i > 0 }, bande = arc(0, 0, RT + 0.0035, t0 + 2.2, 360 + t1 - 2.2, etat.l ? 20 : 44);
    api.part('5', fondre(T(tz(P.lev(bande, 0.0055), 0.05, 'rougeMRI'), [0, 0, z]), o1(z, 0.0105), o2(z, 0.0105)), [-0.16, 0.05, 0], nl);
    for (const [j, [a, s]] of [[t0, 1], [t1, -1]].entries()) {
      const d = D(a, 1, 0), t = [-Math.sin(rad(a)) * s, Math.cos(rad(a)) * s, 0], c0 = [d[0] * (ri + 0.032), d[1] * (ri + 0.032), z], nb = { noLabel: i + j > 0 };
      boulon(api, plus(c0, t, 0.0137), t, 0.0152, 0.044, nb, 0.2);
    }
    // fixation du berceau au châssis : deux boulons par croissant
    for (const [j, a] of [48, -14].entries()) boulon(api, [...D(a, (ri + re) / 2 + 0.002, 0).slice(0, 2), z + Math.sign(z) * 0.0042], [0, 0, Math.sign(z)], 0.0084, 0.044, DN, 0.12);
  }
  return { view: { prises: pr } };
};
/** Boulon 1/2 po : tête en p selon d, écrou au dos à l'épaisseur ep ; refs 15, 16, 17 de P190. */
function boulon(api, p, d, ep, L, nl, k, refs = ['15', '16', '17'], D = 0.0127) {
  const e = (x) => V(d).multiplyScalar(x).toArray();
  api.part(refs[0], vers(plus(p, d, 0.0027), d, S.bolt(D, L, 'zinc')), e(k), nl);
  if (etat.l) return;
  if (refs[1]) api.part(refs[1], vers(p, d, tube(D * 1.06, D * 0.53, 0.0002, 0.0026, 'zinc', 24)), e(k * 0.7), nl);
  if (refs[2]) api.part(refs[2], vers(plus(p, d, -ep - D * 0.45), d, S.nut(D * 1.5, D * 0.87, 'zinc')), e(-k * 0.6), nl);
}

// ------------------------------------------------------------------ P192. Origine : centre du coude 90 degrés (rép. 16) ; collecteur le long de Z, arrivée auxiliaire vers -Z ; départ vers l'avant et le haut.
export const P192 = (api) => {
  const pr = {}, zz = [0, 0, 1], mz = [0, 0, -1], bas = [0, -1, 0], haut = [0, 1, 0], av = [1, 0, 0], ar = [-1, 0, 0], A = P.TF[32][0], g = 0.012, u = P.unit([1, 1, 0]), mu = u.map((x) => -x);
  const e = (k, y = 0, x = 0) => [x, y, k];
  const c1 = P.coudeF([0, 0, 0], mz, u); api.part('16', fondre(c1.o), e(0.2));
  const Lm = 0.14; api.part('20', fondre(P.mamelon(c1.e2, u, Lm)), e(0.2, 0.1, 0.1));
  api.part('8', fondre(P.whip(plus(c1.e2, u, Lm - 0.03), u, [0.35, -0.35, -0.87])), e(0.2, 0.19, 0.19));
  const c2 = P.coudeF(plus(c1.e2, u, Lm + 0.043), mu, av, 32, 'darkSteel', 0.71); api.part('15', fondre(c2.o), e(0.2, 0.26, 0.26));
  api.part('21', fondre(P.mamelon(c2.e2, av, g)), e(0.2, 0.26, 0.36)); const b1 = P.brideAdapt(plus(c2.e2, av, g), av, zz); api.part('4', fondre(b1.o), e(0.2, 0.26, 0.46));
  api.part('14', fondre(P.brideFendue(b1.e, av, zz)), e(0.2, 0.26, 0.58)); pr.sortieForage = prise(b1.e, av);
  // collecteur soudé : bossage 1/2 po en haut, trois de 1/4 po vers l'arrière
  const L = 0.27, z0 = -(A - 0.019), z1 = z0 - L, col = G(P.mamelon([0, 0, z0 - 0.019], mz, L - 0.038, 32, 'inox')), zb = [z1 + 0.055, z1 + 0.1, z1 + 0.205], yb = 0.045, z13 = z1 + 0.105;
  const bos = (p, d, r) => col.add(vers(p, d, tube(r * 1.5, r * 0.9, 0, 0.022, 'inox', 22), P.fondNoir(r * 0.95, 0.01)), ...(etat.l ? [] : [vers(p, d, S.weldRing(r * 1.55, 0.004, 'inox', { pos: [0, 0.0075, 0] }))]));
  for (const z of zb) bos([-0.024, 0, z], ar, N[4]); bos([0, 0.024, z13], haut, N[8]);
  api.part('9', fondre(col), e(0.06)); api.part('13', fondre(P.bouchonCreux([0, 0.046, z13], haut, N[8])), e(0.06, 0.09));
  const c11 = P.coude([-0.046, 0, zb[0]], ar, mz, N[4], J[6]); api.part('11', fondre(c11.o), e(0.06, 0, -0.1)); pr.pressionForage = c11.q;
  for (const [i, z] of zb.slice(1).entries()) api.part('12', fondre(P.bouchonCreux([-0.046, 0, z], ar, N[4])), e(0.06, 0, -0.08), { noLabel: i > 0 });
  // té bouché (sortie RC), vanne commandée, clapet
  const t1 = P.teF([0, 0, z1 + 0.019 - A], zz, av); api.part('18', fondre(t1.o), e(-0.06)); api.part('17', fondre(P.bouchonCarre(t1.b, av)), e(-0.06, 0, 0.16)); pr.sortieRC = prise(t1.b, av);
  api.part('21', fondre(P.mamelon(t1.e0, mz, g)), e(-0.13), DN);
  const vb = P.vanneBille([0, 0, t1.e0[2] - g - 0.067], zz, haut); api.part('5', fondre(vb.o), e(-0.22));
  const q = poserCommande(api, vb.tige, haut, zz, { equerre: '2', arbre: '3', verin: '6', m8: '1', r8: '24', v5: '22', r5: '23' }, [0, 0, -0.22]);
  for (const [i, n] of ['ouvrir', 'fermer'].entries()) {
    const c = P.coude(q[n].p.toArray(), q[n].d.toArray(), bas, N[4], J[6]), t = P.teJ(c.q.p.toArray(), bas, ar, J[6]);
    api.part('11', fondre(c.o), [0, 0.3, -0.22 + (i ? -0.1 : 0.1)], DN); api.part('10', fondre(t.o), [0, 0.22, -0.22 + (i ? -0.16 : 0.16)], { noLabel: i > 0 }); pr[n] = t.q; pr[`${n}2`] = t.b;
  }
  api.part('21', fondre(P.mamelon(vb.e0, mz, g)), e(-0.31), DN);
  const cl = P.clapetLigne([0, 0, vb.e0[2] - g - 0.0675], zz, [-0.75, 0.66, 0]); api.part('7', fondre(cl.o), e(-0.4));
  // arrivée du réservoir : té, adaptateur à bride vers le haut
  const Ln = 0.089; api.part('19', fondre(P.mamelon(cl.e0, mz, Ln)), e(-0.5));
  const t2 = P.teF([0, 0, cl.e0[2] - Ln - A], zz, haut); api.part('18', fondre(t2.o), e(-0.6), DN);
  api.part('21', fondre(P.mamelon(t2.b, haut, g)), e(-0.6, 0.07), DN); const b2 = P.brideAdapt(plus(t2.b, haut, g), haut, av); api.part('4', fondre(b2.o), e(-0.6, 0.14), DN); api.part('14', fondre(P.brideFendue(b2.e, haut, av)), e(-0.6, 0.24), DN); pr.entreeReservoir = prise(b2.e, haut);
  // arrivée auxiliaire : mamelon, clapet, plaque de retenue, vanne à levier
  api.part('19', fondre(P.mamelon(t2.e0, mz, Ln)), e(-0.7), DN);
  const c3 = P.clapetLigne([0, 0, t2.e0[2] - Ln - 0.0675], zz, [-0.75, 0.66, 0]); api.part('7', fondre(c3.o), e(-0.8), DN);
  api.part('8', fondre(P.whip(plus(c3.e0, mz, 0.0015), mz, [0.35, 0.94, 0])), e(-0.9), DN); api.part('21', fondre(P.mamelon(c3.e0, mz, 0.018)), e(-0.95), DN);
  const v2 = P.vanneBille([0, 0, c3.e0[2] - 0.018 - 0.067], zz, haut, { levier: mz }); api.part('5', fondre(v2.o), e(-1.05), DN); pr.airAuxiliaire = prise(v2.e0, mz);
  return { view: { prises: pr, anchors: { collierRiser: plus(c1.e2, u, 0.05), nipAux: [0, 0, t2.e0[2] - Ln / 2], nipClapet: [0, 0, cl.e0[2] - Ln / 2] } } };
};

// ------------------------------------------------------------------ P188. Origine : centre du réservoir P190 ; place relevée sur les deux vues (az 135 et 315).
export const P188 = (api, o = {}) => {
  const E = [-0.866, 0.03, 0.571], pr = {}, zz = [0, 0, 1], mz = [0, 0, -1], haut = [0, 1, 0], bas = [0, -1, 0], av = [1, 0, 0], ar = [-1, 0, 0], l = etat.l;
  const rt = poser(api, 'P190', [0, 0, 0], null, o); api.part('9', rt, [0.35, 0, 0]); const tu = poser(api, 'P192', E, null, o); api.part('10', tu, [-0.35, 0, 0]);
  const qr = prisesDe(rt), qt = prisesDe(tu); for (const [n, q] of Object.entries(qr)) if (!/depart/.test(n)) pr[n] = q; for (const [n, q] of Object.entries(qt)) if (n !== 'entreeReservoir') pr[n] = q;
  // boyau 16 : bride droite sur le réservoir, bride à coude 90 degrés sur le té ; boyau 15 : autre départ, bout à bride vers le porteur
  const tete = (q) => vers(q.p, q.d, P.teteBride(), T(P.douille(R2), [0, 0.03, 0])), a16 = qr.departG, a15 = qr.departD, te = qt.entreeReservoir;
  const vh = P.unit([0.93, 0.05, 0.36]), co = plus(te.p, haut, 0.093), fi = plus(co, vh, 0.07);
  const h16 = G(boyau2(plus(a16.p, a16.d, 0.05), a16.d, plus(fi, vh, 0.02), vh, 0.14, 0.13), fondre(tete(a16), vers(te.p, haut, P.teteBride()), P.tuyau([plus(te.p, haut, 0.02), co, plus(fi, vh, 0.004)], 0.0268, 'zinc', { rc: 0.066, radial: l ? 14 : 26 }), vers(fi, vh, T(P.douille(R2), [0, 0, 0]))));
  api.part('16', h16, [0, 0.22, 0]);
  // o.entree { p, d } : bout du tuyau du porteur, dans ce repère
  const dl = o.entree ? o.entree.d.map((x) => -x) : P.unit([-0.9, -0.12, 0.05]), f15 = o.entree ? o.entree.p : [-0.98, 0.225, -0.09], m15 = dl.map((x) => -x);
  const h15 = G(boyau2(plus(a15.p, a15.d, 0.05), a15.d, plus(f15, m15, 0.05), m15, 0.2, 0.22), fondre(tete(a15), vers(f15, m15, P.teteBride(), T(P.douille(R2), [0, 0.03, 0]))));
  if (!l) h15.add(P.capuchon(plus(f15, dl, 0.0004), dl, 0.026)); api.part('15', h15, [0, 0.34, 0.1]); pr.entreeAir = prise(f15, dl);
  // 13 : adaptateur code 61 - JIC 1 1/2 po dans la bride de sortie
  const sf = qt.sortieForage; api.part('13', fondre(vers(sf.p, sf.d, S.lathe([[0.02, 0.0005], [0.0345, 0.0005], [0.0355, 0.002], [0.0355, 0.0125], [0.0285, 0.014], [0.0285, 0.026], [0.02, 0.026], [0.02, 0.0005]], 'zinc', { seg: 34 }), hexa(0.056, 0.025, 0.042), P.nez(J[24], 0.042))), [0.14, 0, 0]); pr.sortieForage = { ...prise(plus(sf.p, sf.d, 0.042), sf.d), male: true };
  // 5 : bride à tuyau en deux blocs, sur le mamelon entre le té et le clapet auxiliaire ; vis longues par dessous, vis courtes à la structure
  const Zc = tu.position.z + (-0.0415 - 0.27 + 0.019 - 0.121 - 0.012 - 0.134 - 0.012 - 0.135 - 0.089 - 0.121 - 0.0445), y0 = E[1], x0 = E[0];
  const demi = (ya, yb, s) => { const c = s < 0 ? [[-0.052, ya], [0.052, ya], [0.052, -0.0006], ...arc(0, 0, 0.0304, 0, -180, 18), [-0.052, -0.0006]] : [[-0.052, 0.0006], ...arc(0, 0, 0.0304, 180, 0, 18), [0.052, 0.0006], [0.052, yb], [-0.052, yb]]; return tz(c, 0.05, 'rougeMRI', { bevel: 0.0008 }); };
  api.part('5', T(fondre(demi(-0.048, 0, -1), demi(0, 0.165, 1)), [x0, y0, Zc]), [0, 0, -0.16]);
  for (const [i, s] of [-1, 1].entries()) {
    const nl = { noLabel: i > 0 };
    api.part('22', T(S.bolt(0.0127, 0.0889, 'zinc', { axis: '-y' }), [x0 + s * 0.041, y0 - 0.0508, Zc]), [0, -0.12, -0.16], nl);
    if (!l) api.part('24', T(tube(0.0135, 0.0067, -0.0506, -0.0482, 'zinc', 22), [x0 + s * 0.041, y0, Zc]), [0, -0.09, -0.16], nl);
    const p = [x0 + s * 0.034, y0 + 0.135, Zc + 0.025]; api.part('20', vers(plus(p, zz, 0.0028), zz, S.bolt(0.0127, 0.0572, 'zinc')), [0, 0, 0.08], nl);
    if (!l) { api.part('25', vers(p, zz, tube(0.0135, 0.0067, 0.0002, 0.0026, 'zinc', 22)), [0, 0, 0.05], nl); api.part('25', vers(plus(p, mz, 0.05), mz, tube(0.0135, 0.0067, 0.0002, 0.0026, 'zinc', 22)), [0, 0, -0.2], DN); api.part('27', vers(plus(p, mz, 0.0583), mz, S.nut(0.019, 0.011, 'zinc')), [0, 0, -0.24], nl); }
  }
  // 8 et 1 : équerre et collier du mamelon incliné, boulonnés au flanc du châssis (à droite)
  const u = P.unit([1, 1, 0]), c = plus(E, u, 0.0605 + 0.052), n = P.unit([1, -1, 0]), W = 0.062, K = G();
  K.add(base(plus(c, n, 0.034), u, zz, bloc(-0.05, 0.135, -0.024, 0.024, 0, 0.012, 'rougeMRI', 0.001)));
  const pz = E[2] + 0.141; K.add(T(tz(conge([[0, -0.1], [0.12, -0.1], [0.15, -0.05], [0.15, 0.1], [0.055, 0.1], [0, 0.03]], 0.012).map(([a, b]) => [a, b]), 0.0095, 'rougeMRI', { trous: [[0.045, -0.075, 0.007], [0.115, -0.075, 0.007], [0.085, 0.075, 0.007], [0.13, 0.075, 0.007]] }), [c[0] + 0.03, c[1] - 0.035, pz]));
  K.add(T(ty(conge([[0.02, 0], [0.14, 0], [0.12, -0.07], [0.03, -0.09]], 0.006).reverse(), 0.008, 'rougeMRI'), [c[0] + 0.03, c[1] - 0.06, pz - 0.002]));
  api.part('8', fondre(K), [0.06, -0.12, 0.2]);
  // collier (1) : demi-coquille et deux oreilles, serré sur l'équerre par les vis 21
  // repère local de base() : X = Z machine, Y = axe du tube ; le collier entoure l'axe Y
  const coq = base(c, u, zz, (() => { const g = tz([[0.0304, 0.0005], ...arc(0, 0, 0.0304, 0, 180, 18).slice(1, -1), [-0.0304, 0.0005], [-0.0304, -0.03], [-0.058, -0.03], [-0.058, -0.024], [-0.0364, -0.024], ...arc(0, 0, 0.0364, 180, 0, 18), [0.0364, -0.024], [0.058, -0.024], [0.058, -0.03], [0.0304, -0.03]], 0.044, 'zinc'); g.rotation.set(PI / 2, 0, 0); return G(g); })());
  api.part('1', fondre(coq), [-0.1, 0.1, 0]);
  for (const [i, s] of [-1, 1].entries()) {
    const nl = { noLabel: i > 0 }, p = plus(plus(c, zz, s * 0.0465), n, 0.024), mn = n.map((x) => -x);
    api.part('21', vers(plus(p, mn, 0.0026), mn, S.bolt(0.0127, 0.0635, 'zinc')), [-0.18, 0.18, 0], nl); if (!l) api.part('24', vers(p, mn, tube(0.0135, 0.0067, 0.0002, 0.0025, 'zinc', 22)), [-0.15, 0.15, 0], DN);
    // 18 : équerre au collier ; 19 : équerre au châssis, écrous au dos
    api.part('18', vers([c[0] + 0.03 + [0.085, 0.13][i], c[1] - 0.035 + 0.075, pz + 0.0076], zz, S.bolt(0.0127, 0.0318, 'zinc')), [0.06, -0.12, 0.32], nl);
    api.part('19', vers([c[0] + 0.03 + [0.045, 0.115][i], c[1] - 0.035 - 0.075, pz + 0.0076], zz, S.bolt(0.0127, 0.0445, 'zinc')), [0.06, -0.12, 0.32], nl);
    if (l) continue;
    for (const [k, q] of [[0, [[0.085, 0.13][i], 0.075]], [1, [[0.045, 0.115][i], -0.075]]]) {
      const z = pz + 0.0049; api.part('25', vers([c[0] + 0.03 + q[0], c[1] - 0.035 + q[1], z], zz, tube(0.0135, 0.0067, 0.0001, 0.0025, 'zinc', 22)), [0.06, -0.12, 0.28], DN);
      if (k) { api.part('25', vers([c[0] + 0.03 + q[0], c[1] - 0.035 + q[1], pz - 0.0049], mz, tube(0.0135, 0.0067, 0.0001, 0.0025, 'zinc', 22)), [0.06, -0.12, 0.14], DN); api.part('27', vers([c[0] + 0.03 + q[0], c[1] - 0.035 + q[1], pz - 0.013], mz, S.nut(0.019, 0.011, 'zinc')), [0.06, -0.12, 0.1], DN); }
    }
  }
  // 6 et 7 : manchons taraudés soudés sur patte et platine à deux boulons ; axe X
  const support = (ref, y, z, s, rn, ecl) => {
    const zp = z + s * 0.075, L = rn * 4.2, k = G(vers([-L / 2, y, z], av, tube(rn * 1.45, rn * 0.9, 0, L, 'rougeMRI', 26)), bloc(-0.0125, 0.0125, y - 0.004, y + 0.004, z + s * rn * 1.3, zp, 'rougeMRI', 0.001), T(tz(conge([[-0.022, -0.055], [0.022, -0.055], [0.022, 0.055], [-0.022, 0.055]], 0.003), 0.0064, 'rougeMRI', { trous: [[0, 0.036, 0.0052], [0, -0.036, 0.0052]] }), [0, y - 0.018, zp]));
    api.part(ref, fondre(k), ecl);
    for (const [i, dy] of [0.036, -0.036].entries()) { const nl = { noLabel: i > 0 || ref === '7' }, p = [0, y - 0.018 + dy, zp + s * 0.0034]; boulon(api, p, [0, 0, s], 0.0068 + 0.013, 0.0445, nl, 0.12, ['17', '23', '26'], 0.0095); if (!l) api.part('23', vers(plus(p, [0, 0, -s], 0.0072 + 0.0024 + 0.013 - 0.0035), [0, 0, s], tube(0.0101, 0.005, 0, 0.002, 'zinc', 20)), [0, 0, -s * 0.05], DN); }
    return [[-L / 2, y, z], [L / 2, y, z]];
  };
  { // purge : raccord, vanne à bille 1/2 po, étranglement 1/4 po, mamelon, manchon, raccord
    const y = -0.1, z = 0.445, [ga, dr] = support('6', y, z, 1, N[8], [0, -0.05, 0.12]);
    const a = P.droit(dr, av, N[8], J[8]); api.part('11', fondre(a.o), [0.1, -0.05, 0.12]); pr.purgeDepart = a.q;
    let p = ga; api.part('14', fondre(vers(p, ar, P.filet(N[8], -0.009, 0.004), hexa(0.0254, 0.003, 0.014), P.filet(N[8], 0.013, 0.024))), [-0.06, -0.05, 0.12]); p = plus(p, ar, 0.017);
    api.part('2', fondre(vers(p, ar, P.hexaCreux(0.0286, 0.0002, 0.024, N[8], 'brass'), P.filet(N[8], 0.023, 0.034, 'brass'))), [-0.12, -0.05, 0.12]); p = plus(p, ar, 0.027);
    const v = P.vanneBille(plus(p, ar, 0.03), av, haut, { L: 0.06, k: 0.42, levier: av, m: 'brass' }); api.part('4', fondre(v.o), [-0.2, -0.05, 0.12]);
    const b = P.droit(v.e0, ar, N[8], J[8]); api.part('11', fondre(b.o), [-0.27, -0.05, 0.12], DN); pr.purge = b.q;
  }
  { // échappement : silencieux 3/4 po, manchon, adaptateur
    const y = -0.115, z = -0.45, [ga, dr] = support('7', y, z, -1, N[12], [0, -0.05, -0.12]);
    const a = P.droit(dr, av, N[12], J[8]); api.part('12', fondre(a.o), [0.1, -0.05, -0.12]); pr.echappement = a.q;
    api.part('3', fondre(vers(ga, ar, P.filet(N[12], -0.009, 0.012), S.lathe([[0, 0.01], [0.016, 0.01], [0.029, 0.018], [0.031, 0.024], [0.031, 0.1], [0.029, 0.108], [0.02, 0.112], [0, 0.112]], 'black', { seg: l ? 18 : 36 }), ...(l ? [] : [0.03, 0.045, 0.06, 0.075, 0.09].map((q) => tube(0.0318, 0.03, q, q + 0.004, 'darkSteel', 36))))), [-0.1, -0.05, -0.12]);
  }
  return { view: { prises: pr } };
};
