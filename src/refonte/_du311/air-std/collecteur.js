// P476 collecteur de refoulement du surpresseur. Origine : milieu du corps, axe selon X ; bride 2 po vers l'avant (+X), arrivées des
// culasses vers −Z ; patte à rainures sous l'arrière, boulonnée au poteau du châssis.
import { S, THREE, M, G, T, PI, fondre, tz, bague, conge, rr, soud, cylE, vers, plus, hexa, cylY, prise, RT, FM, Z, reduction, droit, coudeJic, X1, X_, Y1, Y_, Z1, Z_, fa, sonde } from './base.js';
import { bride61 } from './refroid.js';
export const RC = 0.0706, XB = 0.2;
export const P476 = (api) => {
  const pr = {}, xp = [0.045, -0.027, -0.099], xh = [0.05, -0.012, -0.088], m = 'black', h1 = RC + 0.014, r24 = RT[24];
  const g = G(S.lathe([[0.03, 0.166], [0.0305, 0.14], [0.045, 0.137], [0.062, 0.128], [0.0695, 0.112], [RC, 0.1], [RC, -0.12], [0.0695, -0.133], [0.062, -0.151], [0.045, -0.164], [0.02, -0.17], [0, -0.171]].reverse(), m, { axis: 'x', seg: fa(56) }), bride61([XB, 0, 0], X1, 0.034), S.torus(RC, 0.0028, m, { axis: 'x', pos: [0.1, 0, 0] }), S.torus(RC, 0.0028, m, { axis: 'x', pos: [-0.12, 0, 0] }));
  const man = (p, d, r) => g.add(vers(p, d, S.lathe([[r * 1.34, -0.03], [r * 1.34, 0.013], [r * 1.28, 0.014], [r * 0.99, 0.014], [r * 0.99, 0.0]], m, { seg: fa(28) })));
  xp.forEach((x) => man([x, 0, -RC], Z_, r24)); xh.forEach((x) => man([x, RC, 0], Y1, RT[16])); man([-0.171, 0, 0], X_, RT[8]);
  // patte : tôle pliée à quatre rainures, soudée sous le dôme
  const zp = -0.058, w = 0.1;
  g.add(T(tz(conge([[-0.37, -w / 2, 0.01], [-0.125, -w / 2], [-0.125, w / 2], [-0.37, w / 2, 0.01]], 0), 0.008, m, { bevel: 0.0008, trous: [-0.325, -0.255].flatMap((x) => [-0.03, 0.03].map((y) => rr(0.045, 0.011, 0.0054, 5, x, y).reverse())) }), [0, 0, zp]), T(tz(conge([[-0.004, -w / 2], [0.03, -w / 2, 0.008], [0.03, w / 2, 0.008], [-0.004, w / 2]], 0), 0.008, m), [-0.13, 0, zp + 0.004], [0, -PI / 2, 0]), soud([[-0.134, -0.045, -0.045], [-0.134, 0.045, -0.045]], 0.007, m));
  api.part('2', fondre(g), [0, 0, 0]);
  const c = coudeJic([xp[0], 0, -h1], Z_, [Math.SQRT1_2, 0, -Math.SQRT1_2], 24, 24, { a: 0.044, b: 0.04 }); api.part('4', c.o, [0, 0, -0.12]); pr.refoulement_1 = c.q;
  xp.slice(1).forEach((x, i) => { const j = droit([x, 0, -h1], Z_, 24); api.part('6', j.o, [0, 0, -0.12], { noLabel: i > 0 }); pr[`refoulement_${i + 2}`] = j.q; });
  api.part('3', sonde([xh[0], h1 - 0.001, 0], Y1, X1), [0, 0.18, 0]);
  xh.slice(1).forEach((x, i) => api.part('1', reduction([x, h1, 0], Y1, RT[16], RT[8], Z, 0.013), [0, 0.09, 0], { noLabel: i > 0 }));
  pr.sonde_manometre = prise([xh[1], h1 + 0.013, 0], Y1);
  api.part('7', fondre(vers([xh[2], h1 + 0.013, 0], Y1, S.lathe([[RT[8], -0.01], [RT[8], 0.002], [0.0065, 0.0025]], Z, { seg: 20 }), S.lathe([[0.0065, 0.0025], [0, 0.0024]], 'black', { seg: 6 }))), [0, 0.15, 0]);
  const j5 = droit([-0.185, 0, 0], X_, 6, 8); api.part('5', j5.o, [-0.1, 0, 0]); pr.signal = j5.q;
  let k = 0; for (const x of [-0.325, -0.255]) for (const y of [-0.03, 0.03]) {
    const nl = { noLabel: k++ > 0 }, z0 = zp + 0.004, z1 = zp - 0.004 - 0.0095; // tôle du poteau comprise
    api.part('8', fondre(vers([x, y, z0 + 0.0016], Z1, hexa(0.0143, 0, 0.0062, Z)), cylE('z', z1 - 0.026, z0, 0.0047, x, y, Z, 12)), [0, 0, 0.1], nl);
    api.part('9', cylE('z', z0, z0 + 0.0016, 0.0105, x, y, Z, fa(18)), [0, 0, 0.07], nl); api.part('10', cylE('z', z1 - 0.0024, z1, 0.0088, x, y, Z, fa(18)), [0, 0, -0.1], nl);
    api.part('11', fondre(vers([x, y, z1 - 0.0024], Z_, hexa(0.0143, 0, 0.0084, Z))), [0, 0, -0.14], nl);
  }
  pr.air_sortie = prise([XB, 0, 0], X1);
  return { view: { prises: pr } };
};
