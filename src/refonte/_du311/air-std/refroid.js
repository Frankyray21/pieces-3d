// P468 refroidisseur final à plaques sur sa plaque de montage, P466 le même avec sa tuyauterie (DU311 sur roues).
// Origine des deux : milieu de la face arrière de la plaque ; long selon Z, orifices vers l'arrière (−X).
import { S, THREE, M, G, T, V, PI, fondre, tz, tx, ty, bloc, vis, visDir, soud, bague, cylE, conge, rr, tole, vers, plus, hexa, cylY, prise, nez, poser, RT, RJ, FM, Z, tube, malleable, reduction, droit, coudeJic, maleJic, X1, X_, Y1, Y_, Z1, Z_, fa, coudeNpt, teNpt, sonde, mat } from './base.js';
const PZ = 0.215, PY = 0.05, R2 = RT[32], A2 = 0.0572, SAIL = 0.034; // entraxes des orifices, saillie des bouts filetés
export const ORI = { F1: [PY, PZ], F2: [-PY, PZ], F3: [-PY, -PZ], F4: [PY, -PZ] };
export const P468 = (api, o = {}) => {
  const l = !!o.ensemble, t = 0.0095, H = 0.27, L = 0.55, c0 = t + 0.012;
  // 1 : plaque pliée, retours haut et bas vers l'avant, quatre passages
  const pl = G(tx(rr(L, H, 0.006, 3).map(([z, y]) => [z, y]), t, 'rougeMRI', { x: t / 2, trous: Object.values(ORI).map(([y, z]) => [z, y, 0.037]), bevel: 0.0008 }),
    ty(conge([[0, -L / 2], [0.105, -L / 2, 0.012], [0.105, L / 2, 0.012], [0, L / 2]], 0), t, 'rougeMRI', { y: -H / 2 + t / 2, trous: [[0.075, -0.2, 0.0068], [0.075, 0.2, 0.0068]] }),
    ty(conge([[0, -L / 2], [0.07, -L / 2, 0.012], [0.07, L / 2, 0.012], [0, L / 2]], 0), t, 'rougeMRI', { y: H / 2 - t / 2 }),
    cylE('z', -L / 2, L / 2, t * 0.5, t * 0.5, H / 2 - t * 0.5, 'rougeMRI', 12), cylE('z', -L / 2, L / 2, t * 0.5, t * 0.5, -H / 2 + t * 0.5, 'rougeMRI', 12));
  api.part('1', fondre(pl), [-0.16, 0, 0]);
  api.part('5', tx(rr(0.5, 0.2, 0.03, 5), 0.0115, 'rubber', { x: t + 0.006, trous: Object.values(ORI).map(([y, z]) => [z, y, 0.037]) }), [-0.08, 0, 0]);
  // 4 : échangeur brasé : plaque de tête, pile de plaques ondulées, quatre manchons 2 po
  const e = G(tx(rr(0.52, 0.205, 0.05, 8), 0.006, 'inox', { x: c0 + 0.003 })), n = l ? 9 : 24, E = 0.066, p = E / n;
  for (let i = 0; i < n; i++) e.add(tx(rr(0.515, 0.2, 0.05, l ? 4 : 8), p * 0.56, i % 2 ? 'inox' : 'castAlu', { x: c0 + 0.006 + p * (i + 0.3) }), tx(rr(0.505, 0.19, 0.046, l ? 3 : 7), p * 0.5, 'charcoal', { x: c0 + 0.006 + p * (i + 0.8) }));
  for (const [y, z] of Object.values(ORI)) e.add(tube([c0, y, z], [-SAIL, y, z], R2, 'inox'));
  api.part('4', fondre(e), [0, 0, 0]);
  const x3 = c0 + 0.006 + E; // dos de la pile
  api.part('3', tx(rr(0.46, 0.18, 0.02, 4), 0.012, 'rubber', { x: x3 + 0.006 }), [0.07, 0, 0]);
  // 2 : étrier de serrage : dos plié et quatre pattes boulonnées à la plaque
  const xb = x3 + 0.012 + 0.004, b = G(tx(rr(0.42, 0.218, 0.008, 3), 0.008, 'rougeMRI', { x: xb }));
  for (const s of [-1, 1]) for (const z of [-0.12, 0.12]) b.add(bloc(t + 0.001, xb + 0.004, s * 0.109 - 0.004, s * 0.109 + 0.004, z - 0.045, z + 0.045), bloc(t + 0.0005, t + 0.0085, s * 0.107, s * 0.107 + s * 0.02, z - 0.045, z + 0.045));
  api.part('2', fondre(b), [0.15, 0, 0]);
  // 6 et 9 : quatre vis 3/8 de l'échangeur ; 7, 8, 10 : huit boulons 1/2 de l'étrier
  let k = 0; for (const y of [-0.085, 0.085]) for (const z of [-0.13, 0.13]) { api.part('9', cylE('x', -0.0025, 0, 0.0095, y, z, Z, fa(20)), [-0.24, 0, 0], { noLabel: k > 0 }); api.part('6', vis([[-0.0025, y, z]], 0.0095, { axis: '-x', len: 0.05, rondelle: false }), [-0.3, 0, 0], { noLabel: k++ > 0 }); }
  k = 0; for (const y of [-0.118, 0.118]) for (const z of [-0.15, -0.09, 0.09, 0.15]) {
    const nl = { noLabel: k++ > 0 };
    api.part('7', fondre(vers([0, y, z], X_, hexa(0.019, 0, 0.008, Z)), cylE('x', 0, 0.034, 0.0062, y, z, Z, 12)), [-0.22, 0, 0], nl);
    api.part('10', cylE('x', t + 0.0085, t + 0.0113, 0.0135, y, z, Z, fa(20)), [0.2, 0, 0], nl); api.part('8', fondre(vers([t + 0.0113, y, z], X1, hexa(0.019, 0, 0.012, Z))), [0.24, 0, 0], nl);
  }
  return { view: { prises: Object.fromEntries(Object.entries(ORI).map(([n2, [y, z]]) => [n2, prise([-SAIL, y, z], X_)])) } };
};
/** Bride SAE 61 de 2 po, vissée : face d'appui en p, sortie d. */
export const bride61 = (p, d, t = 0.03) => fondre(vers(p, d, T(tz(conge([[-0.051, -0.024], [-0.024, -0.047], [0.024, -0.047], [0.051, -0.024], [0.051, 0.024], [0.024, 0.047], [-0.024, 0.047], [-0.051, 0.024]], 0.007), t, FM, { bevel: 0.001, trous: [[0, 0, 0.0245], ...[-1, 1].flatMap((a) => [-1, 1].map((b) => [a * 0.0389, b * 0.0214, 0.0066]))] }), [0, -t / 2, 0], [PI / 2, 0, 0]), S.lathe([[0.0245, -t], [0.0245, 0]].reverse(), 'black', { seg: 24 }), S.lathe([[0.03, -t - 0.012], [0.038, -t - 0.01], [0.038, -t]], FM, { seg: fa(32) })));
export const P466 = (api, o = {}) => {
  const pr = {}, F = (n) => [-SAIL + 0.02, ...ORI[n]];
  api.part('5', poser(api, 'P468', [0, 0, 0], null, o), [0.12, 0, 0]);
  // F1 : arrivée d'air, bride 2 po C61
  const x1 = -0.085; api.part('1', bride61([x1, ...ORI.F1], X_), [-0.12, 0, 0]); pr.air_entree = prise([x1, ...ORI.F1], X_);
  // F4 : départ d'air : té, coude haut et clapet, coude bas et réductions
  const [y4, z4] = ORI.F4, xt = F('F4')[0] - A2, c = [xt, y4, z4], k = 0.006;
  api.part('15', malleable(c, [X1, X_, Y1], A2, R2), [-0.12, 0, 0]);
  const L = A2 * 2 + k, ch = [xt, y4 + L, z4], cb = [xt - L, y4, z4], g = 0.02;
  const mam = (a, d, e, i) => api.part('16', tube(plus(a, d, A2 - g), plus(a, d, A2 + k + g), R2, Z), e, { noLabel: i > 0 });
  mam(c, Y1, [-0.12, 0.06, 0], 0); mam(c, X_, [-0.18, 0, 0], 1);
  const dv = [0, 0.38, -0.925], ev = [-0.12, 0.12, 0];
  api.part('14', malleable(ch, [Y_, dv], A2, R2), ev);
  api.part('14', malleable(cb, [X1, Y_], A2, R2), [-0.24, 0, 0], { noLabel: true });
  mam(ch, dv, [-0.12, 0.14, -0.05], 2);
  const p2 = plus(ch, dv, A2 + k), Lc = 0.118;
  api.part('2', fondre(vers(p2, dv, hexa(0.082, 0, 0.022, Z), S.lathe([[0.041, 0.02], [0.056, 0.03], [0.057, 0.034], [0.057, 0.082], [0.054, 0.088], [0.041, 0.098]], Z, { seg: fa(44) }), bague(0.0585, 0.05, 0.028, 0.036, Z, 'y', [0, 0, 0], fa(44)), hexa(0.08, 0.096, Lc, Z))), [-0.12, 0.17, -0.11]);
  const j9 = coudeJic(plus(p2, dv, Lc), dv, [0, -0.925, -0.38], 32, 32, { a: 0.062, b: 0.058 }); api.part('9', j9.o, [-0.12, 0.2, -0.18]); pr.air_sortie = j9.q;
  const p11 = plus(cb, Y_, A2), j11 = droit(p11, Y_, 24, 32); api.part('11', j11.o, [-0.24, -0.06, 0]);
  const p7 = j11.q.p.toArray(); api.part('7', fondre(vers(p7, Y_, hexa(0.063, 0.001, 0.034, Z), cylY(0.025, 0.033, 0.041, Z, 22), maleJic(RJ[20], 0.041, Z))), [-0.24, -0.12, 0]); pr.air_derivation = nez(prise(plus(p7, Y_, 0.041), Y_));
  // F3 : entrée d'eau
  const h4 = 0.042, red = (n, e, i) => { const p = F(n); api.part('4', fondre(vers(p, X_, S.lathe([[R2 * 0.95, 0], [0.041, 0], [0.041, 0.018], [0.036, 0.024], [0.025, 0.034], [0.025, h4], [RT[16], h4]], FM, { seg: fa(36) }))), e, { noLabel: i > 0 }); return plus(p, X_, h4); };
  const j8 = coudeJic(red('F3', [-0.1, -0.02, 0], 0), X_, Y_, 16, 16, { a: 0.034, b: 0.032 }); api.part('8', j8.o, [-0.16, -0.05, 0]); pr.eau_entree = j8.q;
  // F2 : sortie d'eau, té vers la soupape, sonde de température
  const q12 = coudeNpt(red('F2', [-0.1, -0.02, 0], 1), X_, Z_, 16); api.part('12', q12.o, [-0.17, -0.04, 0]);
  const t13 = teNpt(q12.p, Z_, Y_, 16); api.part('13', t13.o, [-0.17, -0.04, -0.06]);
  const j10 = droit(t13.p2, Y_, 16); api.part('10', j10.o, [-0.17, -0.11, -0.06]); pr.eau_sortie = j10.q;
  api.part('3', reduction(t13.p1, Z_, RT[16], RT[8], Z), [-0.17, -0.04, -0.12]);
  api.part('6', sonde(plus(t13.p1, Z_, RT[16] * 0.42), Z_, Y1), [-0.17, -0.04, -0.2]); pr.sonde = prise(plus(plus(t13.p1, Z_, RT[16] * 0.42 + 0.105), Y1, 0.063), Y1);
  return { view: { prises: pr } };
};
