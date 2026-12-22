// Transducteurs (P384, P386, P388), blocs de transducteurs (P394 TVK, P382 roues), valve de séquence P236, clapet P396.
import * as P from './pieces.js';
import { S, M, G, T, PI, fondre, tz, bloc, conge, prise, etat, N, J, vers, plus, cyl, tube, hexa } from './pieces.js';
import { poser, texte } from '../outils.js';

const bas = [0, -1, 0], haut = [0, 1, 0], av = [1, 0, 0], ar = [-1, 0, 0], zz = [0, 0, 1], mz = [0, 0, -1], DN = { noLabel: true };

// Transducteur : origine à la portée du six-pans, filet vers le haut, connecteur vers le bas (sens du montage dans les blocs).
const capteur = (psi) => (api) => {
  const g = G(P.filet(0.0055, 0.0006, 0.0125), cyl(0.0068, -0.0006, 0.0012, 'inox', 22), hexa(0.0222, -0.0118, -0.0004, 'inox'), cyl(0.0111, -0.0508, -0.0115, 'inox', 36), cyl(0.0076, -0.0565, -0.0505, 'black', 24),
    bloc(-0.0104, 0.0104, -0.0775, -0.056, -0.0092, 0.0092, 'black', 0.0016), bloc(-0.005, 0.005, -0.0785, -0.063, 0.009, 0.0122, 'black', 0.001));
  if (!etat.l) {
    g.add(tube(0.01125, 0.0105, -0.0508, -0.0494, 'inox', 36), tube(0.01125, 0.0105, -0.0143, -0.0129, 'inox', 36), bloc(-0.0085, 0.0085, -0.0779, -0.0774, -0.0073, 0.0073, 'gunmetal'));
    for (const x of [-0.0045, 0, 0.0045]) g.add(cyl(0.0008, -0.0795, -0.0775, 'brass', 8).translateX(x));
  }
  const o = fondre(g);
  if (!etat.l) o.add(T(texte(`${psi} PSI`, 0.0095, 0.0042, { fond: '#e9e7dd' }), [0, -0.031, 0.0113]));
  api.part('1', o, [0, -0.035, 0]);
  if (!etat.l) api.part('2', S.torus(0.0063, 0.00095, 'rubber', { pos: [0, 0.0022, 0] }), [0, 0.02, 0]);
  return { view: { prises: { pression: prise([0, 0, 0], haut), elec: prise([0, -0.0775, 0], bas) } } };
};
export const P384 = capteur(200), P386 = capteur(1000), P388 = capteur(5000);

/** Bloc foré : n orifices au pas de 45 mm ; dos à z = 0, orifices en façade (+Z), dessus et dessous. X centré. */
const PAS = 0.045, H = 0.0381;
function corps(n, x0, L, fix) {
  const g = G(bloc(-L / 2, L / 2, -H / 2, H / 2, 0, H, M.alu, 0.0012)), X = (i) => -L / 2 + x0 + PAS * i;
  for (let i = 0; i < n; i++) for (const [p, d] of [[[X(i), 0, H], zz], [[X(i), H / 2, H / 2], haut], [[X(i), -H / 2, H / 2], bas]]) g.add(vers(p, d, tube(0.0098, 0.0062, -0.0005, 0.0004, 'steel', 26)));
  for (const x of fix) g.add(vers([x, 0, H], zz, cyl(0.0036, -0.002, 0.0003, 'black', 14)));
  return { o: fondre(g), X };
}
const bouchonO = (p, d) => vers(p, d, cyl(0.0075, -0.004, 0.0016), hexa(0.0143, 0.0012, 0.0076), cyl(0.0048, 0.007, 0.0082));
/** Sélecteur de circuit CP17024 : cube et deux embouts six-pans ; axe X, entrée commune vers dc. */
function selecteur(c, dc) {
  const a = 0.0132, g = G(T(bloc(-a, a, -a, a, -a, a, 'zinc', 0.0012), c));
  for (const s of [-1, 1]) g.add(vers(plus(c, [s, 0, 0], a - 0.001), [s, 0, 0], P.hexaCreux(0.0205, 0.0002, 0.0115, N[4], 'zinc')));
  g.add(vers(plus(c, dc, a), dc, tube(0.0085, N[4], -0.002, 0.0008, 'zinc', 20)));
  return { o: fondre(g), g: [plus(c, ar, a + 0.0105), ar], d: [plus(c, av, a + 0.0105), av], c: [plus(c, dc, a), dc] };
}

// P394 (TVK). Origine : milieu du dos du bloc ; long selon X, raccords vers la droite (+Z), capteurs vers le bas.
export const P394 = (api, o = {}) => {
  const n = 10, L = 0.431, pr = {}, fix = [-L / 2 + 0.0135 + PAS * 1.5, -L / 2 + 0.0135 + PAS * 7.5], b = corps(n, 0.0135, L, fix), X = b.X;
  api.part('5', b.o, [0, 0, 0]);
  const noms = ['', 'retenue', 'avance', 'rotation', 'eauMine', 'airMine', 'huileCompresseur', 'reservoir', 'translation', 'airForage'], type = [0, 4, 4, 4, 2, 2, 2, 3, 4, 3], psi = { 2: 200, 3: 1000, 4: 5000 };
  let k = 0; const bo = (p, d, e) => api.part('11', fondre(bouchonO(p, d)), e, { noLabel: k++ > 0 });
  for (let i = 0; i < n; i++) bo([X(i), H / 2, H / 2], haut, [0, 0.06, 0]); bo([X(0), 0, H], zz, [0, 0, 0.06]); bo([X(0), -H / 2, H / 2], bas, [0, -0.06, 0]);
  const vu = new Set();
  for (let i = 1; i < n; i++) {
    const t = type[i], g = G(); capteur(psi[t])({ part: (r, x) => g.add(x) }); // capteur identique à celui de la version à roues
    api.part(String(t), T(fondre(g), [X(i), -H / 2, H / 2]), [0, -0.1, 0], { noLabel: vu.has(t) }); vu.add(t);
    if (i === 3) continue;
    const c = P.coude([X(i), 0, H], zz, bas, 0.0056, J[6], { a: 0.0195, b: 0.0145 }); api.part('9', fondre(c.o), [0, 0, 0.07], { noLabel: i > 1 }); pr[noms[i]] = c.q;
    if (i === 6) { const te = P.teJ(c.q.p.toArray(), bas, zz, J[6]); api.part('6', fondre(te.o), [0, -0.05, 0.13], DN); pr[noms[i]] = te.q; pr[`${noms[i]}2`] = te.b; }
  }
  const a = P.droit([X(3), 0, H], zz, 0.0056, J[4]); api.part('10', fondre(a.o), [0, 0, 0.06]);
  const pv = P.pivot(a.q.p.toArray(), zz, J[4], N[4]); api.part('8', fondre(pv.o), [0, 0, 0.1]);
  const s = selecteur(plus(pv.e, zz, 0.0132), mz); api.part('1', s.o, [0, 0, 0.16]);
  const c1 = P.coude(...s.g, bas, N[4], J[6]), c2 = P.coude(...s.d, bas, N[4], J[6]); api.part('7', fondre(c1.o), [-0.05, 0, 0.16]); api.part('7', fondre(c2.o), [0.05, 0, 0.16], DN);
  const te = P.teJ(c1.q.p.toArray(), bas, ar, J[6]); api.part('6', fondre(te.o), [-0.05, -0.05, 0.16]); pr.rotation1 = te.q; pr.rotation1b = te.b; pr.rotation2 = c2.q;
  fixations(api, fix, '12', '13');
  return { view: { prises: pr } };
};
function fixations(api, fix, v, r) {
  fix.forEach((x, i) => {
    api.part(v, T(S.bolt(0.00635, 0.0508, 'zinc', { axis: 'z' }), [x, 0, H + 0.0019]), [0, 0, 0.12], { noLabel: i > 0 });
    if (!etat.l) api.part(r, vers([x, 0, H], zz, tube(0.0067, 0.0033, 0.0001, 0.0018, 'zinc', 20)), [0, 0, 0.09], { noLabel: i > 0 });
  });
}
// P382 (roues), bâti comme P394 puis tourné par index.js : long selon Z, raccords vers l'arrière (-X), capteurs vers le bas.
export const P382 = (api, o = {}) => {
  const n = 8, L = 0.353, x0 = 0.019, pr = {}, fix = [-L / 2 + x0 + PAS * 0.5, -L / 2 + x0 + PAS * 6.5], b = corps(n, x0, L, fix), X = b.X;
  api.part('2', b.o, [0, 0, 0]);
  let k = 0; const bo = (p, d, e) => api.part('12', fondre(bouchonO(p, d)), e, { noLabel: k++ > 0 });
  for (const i of [0, 1, 2, 5, 6, 7]) bo([X(i), H / 2, H / 2], haut, [0, 0.06, 0]); for (const i of [0, 3, 5]) bo([X(i), 0, H], zz, [0, 0, 0.06]); for (const i of [0, 5]) bo([X(i), -H / 2, H / 2], bas, [0, -0.06, 0]);
  const cap = { 1: ['4', 'P386'], 2: ['3', 'P384'], 3: ['4', 'P386'], 4: ['5', 'P388'], 6: ['5', 'P388'], 7: ['5', 'P388'] }, vu = new Set();
  for (const [i, [r, id]] of Object.entries(cap)) { api.part(r, poser(api, id, [X(+i), -H / 2, H / 2], null, o), [0, -0.1, 0], { noLabel: vu.has(r) }); vu.add(r); }
  const u = P.unit([0.8, 0, 0.6]);
  for (const [j, [i, n1]] of [[1, 'reservoir'], [2, 'eauMine'], [6, 'avance'], [7, 'retenue']].entries()) {
    const c = P.coude([X(i), 0, H], zz, bas, 0.0056, J[6], { a: 0.0195, b: 0.0145 }); api.part('9', fondre(c.o), [0, 0, 0.07], { noLabel: j > 0 }); pr[n1] = c.q;
    if (i > 5) { const t = P.teJ(c.q.p.toArray(), bas, u, J[6]); api.part('6', fondre(t.o), [0, -0.05, 0.13], { noLabel: j > 2 }); pr[n1] = t.q; pr[`${n1}2`] = t.b; }
  }
  for (const [i, n1] of [[3, 'airForage'], [4, 'rotationMano']]) { const c = P.coude([X(i), H / 2, H / 2], haut, zz, 0.0056, J[6], { a: 0.0215, b: 0.0145 }); api.part('9', fondre(c.o), [0, 0.08, 0], DN); pr[n1] = c.q; }
  const a = P.droit([X(4), 0, H], zz, 0.0056, J[4]); api.part('10', fondre(a.o), [0, 0, 0.06]);
  const pv = P.pivot(a.q.p.toArray(), zz, J[4], N[4]); api.part('8', fondre(pv.o), [0, 0, 0.1]);
  const cc = plus(pv.e, zz, 0.0165), cb = plus(cc, bas, 0.0205); // coude 1/4 po femelle-mâle
  api.part('11', fondre(vers(pv.e, zz, P.hexaCreux(0.0195, 0.0001, 0.009, N[4], 'zinc')), P.tuyau([plus(pv.e, zz, 0.006), cc, plus(cb, haut, 0.003)], 0.0088, 'zinc', { rc: 0.008 }), vers(cb, haut, P.filet(N[4], -0.008, 0.005))), [0, 0, 0.15]);
  const s = selecteur(plus(cb, bas, 0.0132), haut); api.part('1', s.o, [0, -0.05, 0.16]);
  const c1 = P.coude(...s.g, bas, N[4], J[6]), c2 = P.coude(...s.d, bas, N[4], J[6]); api.part('7', fondre(c1.o), [-0.06, -0.05, 0.16]); api.part('7', fondre(c2.o), [0.06, -0.05, 0.16], DN);
  const te = P.teJ(c1.q.p.toArray(), bas, P.unit([0.8, 0, -0.6]), J[6]); api.part('6', fondre(te.o), [-0.06, -0.1, 0.16], DN); pr.rotation1 = te.q; pr.rotation1b = te.b; pr.rotation2 = c2.q;
  fixations(api, fix, '13', '14');
  return { view: { prises: pr } };
};

// P236. Origine : milieu du dessous du bloc ; cartouche réglable vers +Z ; té d'entrée vers +X.
export const P236 = (api) => {
  const W = 0.0762, D = 0.1016, h = 0.0381, y = h / 2, pr = {}, g = G(bloc(-W / 2, W / 2, 0, h, -D / 2, D / 2, M.alu, 0.0012));
  const lam = (p, d, r) => vers(p, d, tube(r * 1.65, r * 1.05, -0.0004, 0.0004, 'steel', 32));
  const z5 = -D / 2 + 0.0265, z7 = -D / 2 + 0.0565, z6 = -D / 2 + 0.0905;
  g.add(lam([W / 2, y, z5], av, 0.011), lam([-W / 2, y, z7], ar, 0.011), lam([-W / 2, y, z6], ar, 0.0071));
  // bouchon de la cavité (-Z), cartouche : six-pans, corps, contre-écrou, vis de réglage
  g.add(vers([-0.013, y, -D / 2], mz, cyl(0.0125, -0.002, 0.004), hexa(0.0254, 0.0035, 0.016)));
  g.add(vers([0.013, y, D / 2], zz, hexa(0.0286, 0.0003, 0.0105), S.lathe([[0, 0.01], [0.0118, 0.01], [0.0125, 0.0112], [0.0125, 0.0215], [0.0105, 0.0225], [0, 0.0225]], 'zinc', { seg: 30 }), hexa(0.0127, 0.0225, 0.0292), P.filet(0.0045, 0.029, 0.0385), S.lathe([[0, 0.038], [0.0045, 0.038], [0.0045, 0.0432], [0.0024, 0.0434], [0.0024, 0.041], [0, 0.041]], 'steel', { seg: 18 })));
  api.part('1', fondre(g), [0, 0, 0]);
  const c5 = P.coude([W / 2, y, z5], av, zz, 0.011, J[12], { a: 0.031, b: 0.026 }); api.part('5', fondre(c5.o), [0.07, 0, 0]);
  const t = P.teJ(c5.q.p.toArray(), zz, av, J[12]); api.part('4', fondre(t.o), [0.07, 0, 0.09]); pr.verin = t.q;
  const b = t.b.p.toArray(), r = J[12];
  api.part('2', fondre(vers(b, av, hexa(r * 2.6, 0.0003, r * 1.9), S.lathe([[0, r * 1.85], [r * 1.25, r * 1.85], [J[6] * 1.3, r * 2.3], [0, r * 2.3]], 'zinc', { seg: 24 }), hexa(J[6] * 2.3, r * 2.25, r * 2.25 + 0.0075), P.nez(J[6], r * 2.25 + 0.0075))), [0.14, 0, 0.09]);
  const k1 = P.coude(plus(b, av, r * 2.25 + 0.0075), av, zz, J[6], J[6], { ecrou: true, a: 0.026, b: 0.0155 }); api.part('3', fondre(k1.o), [0.21, 0, 0.09]); pr.pilote = k1.q;
  const c7 = P.droit([-W / 2, y, z7], ar, 0.011, J[12]); api.part('7', fondre(c7.o), [-0.07, 0, 0]); pr.pompe = c7.q;
  const c6 = P.droit([-W / 2, y, z6], ar, 0.0071, J[6]); api.part('6', fondre(c6.o), [-0.07, 0, 0], {}); const k2 = P.coude(c6.q.p.toArray(), ar, zz, J[6], J[6], { ecrou: true, a: 0.026, b: 0.0155 }); api.part('3', fondre(k2.o), [-0.14, 0, 0], DN); pr.drain = k2.q;
  for (const [i, x] of [-0.0318, 0.0318].entries()) {
    api.part('8', T(S.bolt(0.00635, 0.057, 'zinc'), [x, h + 0.0003, -D / 2 + 0.0064]), [0, 0.09, 0], { noLabel: i > 0 }); if (etat.l) continue;
    api.part('9', T(tube(0.0083, 0.0034, -0.0068, -0.005, 'zinc', 22), [x, 0, -D / 2 + 0.0064]), [0, -0.05, 0], { noLabel: i > 0 }); api.part('10', T(S.nut(0.0111, 0.0056, 'zinc'), [x, -0.0097, -D / 2 + 0.0064]), [0, -0.08, 0], { noLabel: i > 0 });
  }
  return { view: { prises: pr } };
};

// P396. Origine : portée du filet mâle (3) dans l'orifice du collecteur P322 ; pend vers le bas.
export const P396 = (api) => {
  const a = P.droit([0, 0, 0], bas, N[6], J[6]), b = P.pivot(a.q.p.toArray(), bas, J[6], N[4]), v = P.clapetHex(b.e, bas, 0.027, 0.066, N[4]), c = P.coude(v.e, bas, [-0.7071, -0.7071, 0], N[4], J[6], { b: J[6] * 1.6 });
  for (const [i, [r, o]] of [['3', a.o], ['4', b.o], ['1', v.o], ['2', c.o]].entries()) api.part(r, fondre(o), [0, -0.035 * i, 0]);
  return { view: { prises: { montage: prise([0, 0, 0], haut), graisse: c.q } } };
};
