// Graissage du porteur : réservoir de 32 L P370, sa pompe P368, sa commande d'air P360, le détecteur de bas niveau P342 ;
// cloison de raccordement P388 ; chaîne de sécurité P348.
import { S, THREE, G, T, PI, X, Y, Z, fondre, tole, conge, rr, cylE, texte, J, droit, coudeJ, boutCoude, bouchonNoye, repere, pose, nez, PF, orifice, prise, poser, decale, boulons, rondelle, soud, mat } from './base.js';

/** Reniflard à grosses côtes, base à l'origine, axe Y. */
export const reniflard = (e) => fondre(S.cyl(0.0132, 0.02, 'zinc', { seg: 18, pos: [0, 0.01, 0] }), S.nut(0.034, 0.008, 'black', { pos: [0, 0.022, 0] }), S.lathe([[0, 0.026], [0.033, 0.026], [0.036, 0.03], [0.036, 0.034], [0.034, 0.036], [0.034, 0.062], [0.031, 0.069], [0.022, 0.072], [0.02, 0.07], [0, 0.07]], 'black', { seg: 32 }), e ? null : Array.from({ length: 20 }, (_, i) => { const a = (i / 20) * 2 * PI; return T(S.box(0.0055, 0.024, 0.0055, 'black', { r: 0.0015 }), [Math.cos(a) * 0.0348, 0.049, Math.sin(a) * 0.0348], [0, -a, 0]); }));
/** Regard de niveau vissé : hexagone creux, verre. Axe Y vers l'extérieur. */
export const regard = () => fondre(S.nut(0.031, 0.01, 'brass', { pos: [0, 0.007, 0] }), S.lathe([[0, -0.012], [0.0125, -0.012], [0.0125, 0.002], [0, 0.002]], 'brass', { seg: 18 }), S.ring(0.0125, 0.009, 0.003, 'brass', { seg: 22, pos: [0, 0.0135, 0] }), S.cyl(0.009, 0.0015, 'white', { seg: 18, pos: [0, 0.0125, 0] }));

// ------------------------------------------------------------ P370 réservoir : 370 × 288 × 294 mm = 31 L
// Origine : milieu du dessous. Regards vers l'arrière (-X), bouchons noyés et patte vers l'avant (+X).
const LT = 0.37, HT = 0.288, PT = 0.294;
export const P370 = (api, opts = {}) => {
  const e = opts.ensemble, x0 = -LT / 2, z1 = PT / 2, xc = -0.098, xr = 0.098;
  const plaque = (g, ep, m, y, trou) => tole('y', conge([[xc - g, -0.138, 0.012], [xc + g, -0.138, 0.012], [xc + g, 0.138, 0.012], [xc - g, 0.138, 0.012]], 0), y, ep, m, trou);
  const bv = [-0.122, -0.04, 0.04, 0.122].flatMap((z) => [-0.07, 0.07].map((x) => [xc + x, z])).concat([[xc, -0.125], [xc, 0.125]]);
  const fen = conge([[xc - 0.052, -0.105, 0.01], [xc - 0.052, 0.105, 0.01], [xc + 0.052, 0.105, 0.01], [xc + 0.052, -0.105, 0.01]], 0);
  api.part('6', fondre(
    tole('x', rr(PT, HT, 0.004, 2, 0, HT / 2), x0 + 0.0025, 0.005), tole('x', rr(PT, HT, 0.004, 2, 0, HT / 2), -x0 - 0.0025, 0.005),
    tole('z', rr(LT - 0.004, HT, 0.004, 2, 0, HT / 2), z1 - 0.0025, 0.005), tole('z', rr(LT - 0.004, HT, 0.004, 2, 0, HT / 2), -z1 + 0.0025, 0.005),
    tole('y', rr(LT - 0.004, PT - 0.004, 0.004, 2), 0.0025, 0.005), tole('y', rr(LT, PT, 0.004, 2), HT - 0.0025, 0.005, 'rougeMRI', [fen, [xr, 0.02, 0.016]]),
    plaque(0.083, 0.01, 'rougeMRI', HT + 0.005, [fen]),
    S.ring(0.023, 0.0165, 0.012, 'rougeMRI', { seg: 26, pos: [xr, HT + 0.006, 0.02] }),
    [0.05, 0.115, 0.18].map((y) => S.ring(0.021, 0.0125, 0.01, 'rougeMRI', { axis: 'x', seg: 24, pos: [x0 - 0.005, y, -0.09] })),
    [-0.09, 0.09].map((z) => S.ring(0.022, 0.013, 0.02, 'rougeMRI', { axis: 'x', seg: 24, pos: [-x0 + 0.01, 0.07, z] })),
    // patte arrière pliée avec ses deux goussets
    T(S.box(0.09, 0.006, 0.17, 'rougeMRI'), [-x0 + 0.042, 0.003, 0]), [-1, 1].map((s) => tole('z', [[-x0, 0.005], [-x0 + 0.08, 0.005], [-x0 + 0.075, 0.012], [-x0, 0.09]], s * 0.082, 0.005)),
    e ? null : [soud([[-x0 - 0.001, HT, -z1], [-x0 - 0.001, HT, z1]], 0.006), soud([[x0, HT, z1], [-x0, HT, z1]], 0.006), soud([[-x0, 0, z1], [-x0, HT, z1]], 0.006), S.ring(0.06, 0.05, 0.004, 'rougeMRI', { seg: 32, pos: [0.055, 0.002, 0] })],
  ), [0, 0, 0]);
  api.part('7', plaque(0.083, 0.003, 'rubber', HT + 0.0115, [fen, ...bv.map(([x, z]) => [x, z, 0.005])]), [0, 0.05, 0]);
  api.part('5', fondre(plaque(0.083, 0.008, 'rougeMRI', HT + 0.017, [[xc, 0, 0.054], ...bv.map(([x, z]) => [x, z, 0.0052])]), S.shell(0.06, 0.054, 0.05, 'rougeMRI', { seg: 40, pos: [xc, HT + 0.046, 0] }), S.weldRing(0.0605, 0.006, 'rougeMRI', { pos: [xc, HT + 0.0215, 0] })), [0, 0.12, 0]);
  api.part('3', T(fondre(S.lathe([[0, 0.012], [0.053, 0.012], [0.053, 0], [0.065, 0], [0.067, 0.003], [0.067, 0.02], [0.062, 0.025], [0, 0.025]], 'black', { seg: 44 }), [0, PI / 2].map((a) => T(S.box(0.128, 0.011, 0.007, 'black', { r: 0.002 }), [0, 0.029, 0], [0, a + PI / 4, 0])), e ? null : [0, 1, 2, 3].map((i) => S.cyl(0.006, 0.0015, 'darkSteel', { seg: 12, pos: [Math.cos((i * PI) / 2) * 0.035, 0.0252, Math.sin((i * PI) / 2) * 0.035] }))), [xc, HT + 0.058, 0]), [0, 0.32, 0]);
  api.part('8', T(fondre(S.cyl(0.0165, 0.026, 'zinc', { seg: 20, pos: [0, 0.0, 0] }), S.nut(0.042, 0.011, 'zinc', { pos: [0, 0.018, 0] })), [xr, HT + 0.006, 0.02]), [0, 0.13, 0]);
  api.part('1', T(reniflard(e), [xr, HT + 0.022, 0.02]), [0, 0.25, 0]);
  [0.05, 0.115, 0.18].forEach((y, i) => api.part('2', PF(regard(), [x0 - 0.01, y, -0.09], [-1, 0, 0]), [-0.1, 0, 0], { noLabel: i > 0 }));
  [-0.09, 0.09].forEach((z, i) => api.part('9', PF(bouchonNoye(0.0128), [-x0 + 0.02, 0.07, z], [1, 0, 0]), [0.1, 0, 0], { noLabel: i > 0 }));
  if (!e) api.part('4', S.ring(0.058, 0.05, 0.004, 'zinc', { seg: 44, pos: [0.055, -0.002, 0] }), [0, -0.12, 0]);
  const p = bv.map(([x, z]) => [x, HT + 0.021, z]);
  boulons(api, '10', p.map(([x, y, z]) => [x, y + 0.002, z]), [0, 1, 0], 0.0095, 0.019, [0, 0.2, 0], { e });
  boulons(api, '11', p, [0, 1, 0], 0, 0, [0, 0.165, 0], { e, fin: true, forme: rondelle(0.0095, 0.002) });
  return { view: { dir: [-1, 0.7, 0.9], prises: { niveau: prise([-x0 + 0.02, 0.07, -0.09], [1, 0, 0]) } } };
};

// ------------------------------------------------------------ P368 : réservoir et pompe à graisse pneumatique pendue dessous
/** Origine : milieu du dessous du réservoir (repère de P370). */
export const P368 = (api, opts = {}) => {
  const e = opts.ensemble, seg = e ? 24 : 40, pr = {}, ya = -0.095, xa = 0.055;
  api.part('1', poser(api, 'P370', [0, 0, 0], null, opts), [0, 0.12, 0]);
  api.part('2', fondre(
    // moteur pneumatique : fond bombé, chemise, quatre tirants, tête à cuvette
    S.lathe([[0, -0.205], [0.045, -0.205], [0.06, -0.198], [0.066, -0.188], [0.066, -0.176], [0.058, -0.174], [0.058, -0.028], [0.064, -0.026], [0.064, -0.006], [0, -0.006]], 'castAlu', { axis: 'x', seg, pos: [xa, ya, 0] }),
    Array.from({ length: 4 }, (_, i) => { const a = PI / 4 + (i * PI) / 2; return [cylE('x', xa - 0.2, xa, 0.004, ya + Math.sin(a) * 0.066, Math.cos(a) * 0.066, 'zinc', 10), S.nut(0.013, 0.007, 'zinc', { axis: 'x', pos: [xa - 0.203, ya + Math.sin(a) * 0.066, Math.cos(a) * 0.066] })]; }),
    S.lathe([[0.046, 0], [0.057, 0], [0.057, -0.012], [0.05, -0.02], [0.044, -0.05], [0.046, -0.05], [0, -0.055], [0, -0.05], [0.038, -0.045], [0.044, -0.014], [0.046, 0]], 'castAlu', { seg, pos: [xa, -0.004, 0] }),
    T(S.box(0.075, 0.075, 0.075, 'castAlu', { r: 0.012 }), [xa + 0.005, ya + 0.02, 0]), T(S.box(0.05, 0.08, 0.03, 'black', { r: 0.006 }), [xa - 0.005, ya + 0.01, 0.052]),
    // cylindre de pression, écrou, sortie
    S.lathe([[0, 0.03], [0.03, 0.03], [0.034, 0.036], [0.034, 0.058], [0.024, 0.062], [0.021, 0.066], [0.021, 0.115], [0, 0.115]], 'castAlu', { axis: 'x', seg: 30, pos: [xa, ya, 0] }), S.nut(0.046, 0.034, 'zinc', { axis: 'x', pos: [xa + 0.132, ya, 0] }),
    // tirant central dans le réservoir et son écrou sur le dessus
    e ? null : cylE('y', -0.03, 0.29, 0.0065, xa, 0, 'steel', 14), S.nut(0.03, 0.007, 'zinc', { pos: [xa, 0.2925, 0] }), S.cyl(0.006, 0.006, 'zinc', { seg: 12, pos: [xa, 0.298, 0] }),
  ), [0, -0.14, 0]);
  api.part('3', PF(bouchonNoye(0.0105), [xa + 0.0445, -0.028, 0], [1, 0, 0]), [0.08, -0.14, 0]);
  [[[xa + 0.149, ya, 0], [1, 0, 0], [0, 0, 1], 'graisse'], [[xa - 0.205, ya, 0], [-1, 0, 0], [0, 0, 1], 'air'], [[xa - 0.005, ya - 0.01, 0.067], [0, 0, 1], [-1, 0, 0], 'air2']].forEach(([p, d, s, n], i) => { const M = repere(p, d, s); api.part('4', pose(coudeJ(4, 6), M), d.map((v, j) => v * 0.1 + (j === 1 ? -0.14 : 0)), { noLabel: i > 0 }); pr[n] = nez(M, boutCoude(4, 6), [1, 0, 0]); });
  return { view: { dir: [0.9, 0.5, 1], prises: pr } };
};

// ------------------------------------------------------------ P342 détecteur de bas niveau ; origine : portée du six-pans
// Sonde vers -X (dans le réservoir), tête et câble vers +X.
export const P342 = (api, opts = {}) => {
  const e = opts.ensemble;
  api.part('1', fondre(axeX([
    S.lathe([[0, -0.028], [0.0135, -0.028], [0.0165, -0.024], [0.0165, 0], [0, 0]], 'zinc', { seg: 24 }), ...(e ? [] : [0, 1, 2, 3, 4].map((i) => S.torus(0.0163, 0.0008, 'zinc', { pos: [0, -0.022 + i * 0.0045, 0] }))),
    S.nut(0.036, 0.011, 'zinc', { pos: [0, 0.0055, 0] }), S.cyl(0.0145, 0.013, 'zinc', { seg: 20, pos: [0, 0.017, 0] }),
    S.lathe([[0, 0.023], [0.026, 0.023], [0.0275, 0.026], [0.0275, 0.044], [0, 0.044]], 'plastic', { seg: 32 }), S.lathe([[0, 0.044], [0.0325, 0.044], [0.0335, 0.046], [0.0335, 0.067], [0.031, 0.0695], [0, 0.071]], 'plastic', { seg: 32 }),
    [-1, 1].map((s) => T(S.box(0.0022, 0.06, 0.009, 'steel', { r: 0.001 }), [s * 0.0055, -0.055, 0], [0, 0, s * 0.03])),
    T(S.nut(0.02, 0.012, 'zinc', { axis: 'x' }), [0.039, 0.055, 0]), S.cyl(0.0085, 0.012, 'plastic', { axis: 'x', seg: 18, pos: [0.05, 0.055, 0] }),
  ]), // câble et fiche à deux broches
  T(S.tube([[0.055, -0.055, 0], [0.056, -0.09, 0.004], [0.075, -0.15, 0.012], [0.11, -0.185, 0.02], [0.155, -0.195, 0.026]], 0.0035, 'black', { ends: 'none', seg: 30, radial: 8 }), [0, 0, 0]),
  T(G(S.lathe([[0, 0], [0.006, 0], [0.0085, 0.02], [0.0085, 0.028], [0, 0.028]], 'plastic', { seg: 16 }), T(S.box(0.019, 0.026, 0.017, 'plastic', { r: 0.002 }), [0, 0.04, 0]), T(S.box(0.022, 0.006, 0.02, 'black', { r: 0.001 }), [0, 0.03, 0])), [0.154, -0.195, 0.026], [0, -0.3, -PI / 2]),
  ), [0.1, 0, 0]);
  return { view: { dir: [0.4, 0.3, 1] } };
};
const axeX = (l) => { const g = G(l); g.rotation.z = -PI / 2; return G(g); };

// ------------------------------------------------------------ P360 commande d'air de la pompe à graisse
export const O360 = [X(377.5), Y(1258), Z(938)];
/** Origine : milieu du rabat de l'équerre, face appuyée au poteau de la passerelle. */
export const P360 = (api0, opts = {}) => {
  const api = decale(api0, O360), e = opts.ensemble, pr = api.prises, [xo, yo] = O360, zp = Z(934.5), za = Z(943);
  const seg = e ? 22 : 36, yt = Y(1270);
  // Équerre 6 : grand voile, rabat percé de deux trous, tablette de l'électrovanne
  api.part('6', fondre(tole('z', conge([[xo - 0.15, yo + 0.13, 0.014], [xo - 0.002, yo + 0.13], [xo - 0.002, yo - 0.12], [xo - 0.11, yo - 0.12], [xo - 0.15, yo - 0.09, 0.01]], 0), zp, 0.005), tole('x', conge([[zp - 0.0025, yo - 0.095], [zp + 0.05, yo - 0.095, 0.014], [zp + 0.05, yo + 0.13, 0.014], [zp - 0.0025, yo + 0.13]], 0), xo - 0.0025, 0.005, 'rougeMRI', [[zp + 0.032, yo + 0.095, 0.0055], [zp + 0.032, yo - 0.06, 0.0055]]), T(S.box(0.1, 0.005, 0.07, 'rougeMRI'), [xo - 0.055, yo - 0.12, zp - 0.033])), [0, 0, -0.16]);
  const tete = (x) => fondre(T(S.extrude(conge([[-0.032, -0.036, 0.014], [0.032, -0.036, 0.014], [0.032, 0.036, 0.014], [-0.032, 0.036, 0.014]], 0, 2), 0.052, 'black', { bevel: 0.0015 }), [x, yt + 0.014, za], [PI / 2, 0, 0]), [-1, 1].map((s) => T(S.box(0.007, 0.046, 0.046, 'black', { r: 0.002 }), [x + s * 0.0345, yt + 0.012, za])), S.cyl(0.033, 0.014, 'black', { seg, pos: [x, yt - 0.018, za] }));
  const cuve = (x) => fondre(S.lathe([[0, -0.118], [0.016, -0.118], [0.026, -0.11], [0.0295, -0.095], [0.0295, -0.022], [0, -0.022]], 'black', { seg, pos: [x, yt, za] }), T(S.box(0.028, 0.07, 0.006, 'grey', { r: 0.002 }), [x, yt - 0.062, za + 0.029]), S.cyl(0.009, 0.0015, 'white', { axis: 'z', seg: 14, pos: [x, yt - 0.078, za + 0.0325] }), T(S.box(0.012, 0.016, 0.01, 'grey', { r: 0.002 }), [x, yt - 0.03, za + 0.033]));
  const xf = xo - 0.11, xl = xo - 0.036;
  api.part('3', fondre(tete(xf), cuve(xf), S.nut(0.012, 0.008, 'black', { pos: [xf, yt - 0.122, za] }), T(S.box(0.022, 0.004, 0.009, 'black', { r: 0.001 }), [xf + 0.006, yt - 0.128, za])), [-0.12, 0, 0]);
  api.part('4', fondre(tete(xl), cuve(xl), S.nut(0.026, 0.007, 'black', { pos: [xl, yt + 0.0435, za] }), S.cyl(0.011, 0.016, 'white', { seg: 20, pos: [xl, yt + 0.054, za] }), S.cyl(0.0085, 0.01, 'black', { seg: 16, pos: [xl, yt + 0.067, za] })), [0.05, 0, 0.08]);
  api.part('5', fondre(T(S.box(0.006, 0.05, 0.052, 'black', { r: 0.001 }), [(xf + xl) / 2, yt + 0.012, za]), T(S.box(0.024, 0.06, 0.006, 'black', { r: 0.001 }), [(xf + xl) / 2, yt + 0.055, zp + 0.006]), T(S.box(0.024, 0.006, za - zp, 'black'), [(xf + xl) / 2, yt + 0.034, (za + zp) / 2]), [-1, 1].map((s) => cylE('x', xf + 0.02, xl - 0.02, 0.003, yt + 0.012 + s * 0.016, za + 0.018, 'zinc', 8))), [-0.03, 0.02, -0.08]);
  // Détendeur 2 à membrane, clé en T ; manomètre 1 par son adaptateur 12
  const xd = xf - 0.105, yd = yt + 0.012;
  api.part('2', fondre(S.lathe([[0, -0.03], [0.018, -0.028], [0.022, -0.018], [0.024, 0], [0.026, 0.008], [0.045, 0.014], [0.048, 0.018], [0.048, 0.03], [0.044, 0.034], [0.03, 0.038], [0.0255, 0.05], [0.0235, 0.084], [0.018, 0.092], [0.012, 0.094], [0, 0.094]], 'castAlu', { seg, pos: [xd, yd, za] }), S.nut(0.02, 0.008, 'zinc', { pos: [xd, yd + 0.098, za] }), S.cyl(0.0055, 0.034, 'zinc', { seg: 12, pos: [xd, yd + 0.115, za] }), S.cyl(0.0035, 0.056, 'zinc', { axis: 'x', seg: 10, pos: [xd, yd + 0.128, za] }), Array.from({ length: 6 }, (_, i) => { const a = (i * PI) / 3; return S.nut(0.0095, 0.005, 'zinc', { pos: [xd + Math.cos(a) * 0.041, yd + 0.035, za + Math.sin(a) * 0.041] }); }), T(S.box(0.056, 0.026, 0.026, 'castAlu', { r: 0.004 }), [xd, yd - 0.004, za]), T(S.box(0.026, 0.026, 0.056, 'castAlu', { r: 0.004 }), [xd, yd - 0.004, za])), [-0.26, 0, 0]);
  api.part('11', T(fondre(S.cyl(0.008, 0.05, 'zinc', { axis: 'x', seg: 14 }), S.nut(0.019, 0.016, 'zinc', { axis: 'x' })), [(xd + xf) / 2 - 0.004, yd - 0.004, za]), [-0.18, 0, 0]);
  api.part('12', T(fondre(S.cyl(0.0065, 0.036, 'zinc', { axis: 'z', seg: 12 }), S.nut(0.016, 0.022, 'zinc', { axis: 'z' })), [xd, yd - 0.004, za + 0.044]), [-0.26, 0, 0.08]);
  api.part('1', T(fondre(S.lathe([[0, 0], [0.03, 0], [0.034, 0.004], [0.034, 0.022], [0.036, 0.024], [0.036, 0.029], [0.031, 0.029], [0.031, 0.026], [0, 0.026]], 'black', { axis: 'z', seg }), S.cyl(0.0305, 0.0005, 'white', { axis: 'z', seg, pos: [0, 0, 0.0265] }), T(S.box(0.024, 0.0018, 0.0006, 'black'), [0.004, 0.004, 0.0272], [0, 0, 0.5]), e ? null : T(texte('400 psi', 0.022, 0.006, { cadre: false }), [0, -0.013, 0.0272])), [xd, yd - 0.004, za + 0.058]), [-0.26, 0, 0.18]);
  // Électrovanne 7 pendue sous la tablette
  const ye = yo - 0.1225, xe = xo - 0.058, ze = zp - 0.034;
  api.part('7', fondre(T(S.box(0.062, 0.034, 0.04, 'castAlu', { r: 0.003 }), [xe, ye - 0.017, ze]), T(S.box(0.036, 0.05, 0.034, 'plastic', { r: 0.004 }), [xe, ye - 0.06, ze]), T(S.box(0.02, 0.02, 0.02, 'plastic', { r: 0.002 }), [xe + 0.026, ye - 0.062, ze]), S.cyl(0.0075, 0.004, 'zinc', { axis: 'z', seg: 14, pos: [xe, ye - 0.06, ze - 0.019] })), [0, -0.12, 0]);
  const c = (n, p, d, s, ecl, i) => { const M = repere(p, d, s); api.part('8', pose(coudeJ(4, 6), M), ecl, { noLabel: i > 0 }); pr[n] = nez(M, boutCoude(4, 6), [1, 0, 0]); };
  c('air_regle', [xd - 0.028, yd - 0.004, za], [-1, 0, 0], [0, -1, 0], [-0.36, 0, 0], 0);
  c('ev_sortie', [xe - 0.031, ye - 0.017, ze], [-1, 0, 0], [0, -1, 0], [-0.1, -0.12, 0], 1);
  c('ev_echappement', [xe + 0.016, ye - 0.017, ze - 0.02], [0, 0, -1], [0, -1, 0], [0, -0.12, -0.1], 2);
  [[[xe - 0.012, ye - 0.017, ze - 0.02], [0, 0, -1], 'ev_entree', [0, -0.12, -0.1]], [[xe + 0.031, ye - 0.017, ze], [1, 0, 0], 'ev_sortie2', [0.1, -0.12, 0]]].forEach(([p, d, n, ec], i) => { const M = repere(p, d); api.part('10', pose(droit(4, 6), M), ec, { noLabel: i > 0 }); pr[n] = nez(M, [0, J[4] * 1.45 + J[6] * 1.8, 0], [0, 1, 0]); });
  { const M = repere([xl + 0.038, yt + 0.012, za], [1, 0, 0], [0, -1, 0]); api.part('9', pose(coudeJ(6, 6), M), [0.16, 0, 0.08]); pr.air_entree = nez(M, boutCoude(6, 6), [1, 0, 0]); }
  api.part('13', T(fondre(T(S.box(0.009, 0.009, 0.009, 'zinc'), [0, 0, -0.008]), S.cyl(0.006, 0.006, 'zinc', { axis: 'z', seg: 12 })), [xd, yd - 0.004, za - 0.03]), [-0.26, 0, -0.07]);
  return { view: { dir: [-0.7, 0.4, 1], prises: api.fin() } };
};

// ------------------------------------------------------------ P388 cloison de raccordement ; origine : milieu du dessous de la semelle
// Bouchons vers l'extérieur (+Z), coudes à 45 degrés vers la machine (-Z).
export const P388 = (api, opts = {}) => {
  const e = opts.ensemble, pr = {}, y = 0.05, zf = 0, L = 0.196, xb = 0.074;
  api.add(fondre(tole('z', conge([[-L / 2, 0], [L / 2, 0], [L / 2, 0.082, 0.014], [-L / 2, 0.082, 0.014]], 0), zf, 0.0065, 'rougeMRI', [[-xb, y, 0.02], [0, y - 0.004, 0.011], [xb, y, 0.02]]), tole('y', conge([[-L / 2, zf - 0.003], [L / 2, zf - 0.003], [L / 2, zf - 0.075, 0.014], [-L / 2, zf - 0.075, 0.014]], 0), 0.00325, 0.0065, 'rougeMRI', e ? [] : [[-0.078, -0.05, 0.0055], [0.078, -0.05, 0.0055]]),
    [[-xb, y, 0.0185, 0.0128, 0.054], [0, y - 0.004, 0.0125, 0.0082, 0.042], [xb, y, 0.0185, 0.0128, 0.054]].map(([x, yy, R, r, l]) => S.shell(R, r, l, 'steel', { axis: 'z', seg: e ? 18 : 32, pos: [x, yy, zf] }))));
  api.part('2', T(e || typeof document === 'undefined' ? S.box(0.18, 0.02, 0.0012, 'black') : S.group(S.box(0.18, 0.02, 0.0012, 'black'), plaqueISO()), [0, 0.0145, zf + 0.004]), [0, -0.03, 0.03]);
  const npt = (r, h) => fondre(S.lathe([[0, -0.02], [r * 0.92, -0.02], [r, 0], [0, 0]], 'zinc', { seg: 20 }), S.nut(r * 2.15, h, 'zinc', { pos: [0, h / 2 + 0.002, 0] }), S.cyl(r * 0.75, h - 0.001, 'zinc', { seg: 14, pos: [0, h / 2 + 0.002, 0] }));
  api.part('5', PF(npt(0.0085, 0.009), [0, y - 0.004, zf + 0.022], [0, 0, 1]), [0, 0, 0.09]);
  [-xb, xb].forEach((x, i) => { api.part('6', PF(npt(0.0136, 0.014), [x, y, zf + 0.028], [0, 0, 1]), [0, 0, 0.11], { noLabel: i > 0 });
    const M = repere([x, y, zf - 0.027], [0, 0, -1], [0, -1, 0]); api.part('4', pose(coudeJ(12, 12, 45), M), [0, 0, -0.11], { noLabel: i > 0 }); pr[i ? 'P' : 'T'] = nez(M, boutCoude(12, 12, 45), [Math.SQRT1_2, Math.SQRT1_2, 0]); });
  { const M = repere([0, y - 0.004, zf - 0.021], [0, 0, -1], [0, -1, 0]); api.part('3', pose(coudeJ(6, 6, 45), M), [0, 0, -0.09]); pr.LS = nez(M, boutCoude(6, 6, 45), [Math.SQRT1_2, Math.SQRT1_2, 0]); }
  return { view: { dir: [0.6, 0.6, 1], prises: pr } };
};
/** Étiquette gravée : les symboles ISO de la planche (réservoir, détection de charge, pompe). */
function plaqueISO() {
  const m = 'zinc', t = (w, h, x, y, a = 0) => T(S.box(w, h, 0.0006, m), [x, y, 0.0009], [0, 0, a]), c = (x) => T(S.torus(0.005, 0.0004, m, { axis: 'z' }), [x, 0, 0.0008]);
  return T(fondre(t(0.001, 0.009, -0.078, -0.002), t(0.001, 0.009, -0.066, -0.002), t(0.013, 0.001, -0.072, -0.006), t(0.001, 0.01, -0.072, 0.001), c(0), t(0.001, 0.016, 0, 0), t(0.012, 0.001, 0, 0, 0.8), t(0.009, 0.005, 0.012, -0.004), c(0.072), t(0.001, 0.006, 0.072, 0.008), t(0.001, 0.006, 0.072, -0.008), t(0.004, 0.004, 0.072, 0.002, PI / 4), [-0.086, 0.086].map((x) => S.cyl(0.0016, 0.001, m, { axis: 'z', seg: 10, pos: [x, 0, 0.001] }))), null, null, [1, 0.8, 1]);
}

// ------------------------------------------------------------ P348 chaîne de sécurité ; origine : point d'accrochage du haut
export const P348 = (api, opts = {}) => {
  const e = opts.ensemble, L = 1.0, pas = 0.0135 * 2, n = Math.round(L / pas);
  api.part('1', T(fondre(S.tube([[0.004, 0.006, 0], [0.012, -0.004, 0], [0.0115, -0.02, 0], [0.007, -0.052, 0], [0, -0.058, 0], [-0.007, -0.052, 0], [-0.0115, -0.02, 0], [-0.012, -0.004, 0], [-0.004, 0.006, 0]], 0.0032, 'steel', { closed: true, seg: 40, ends: 'none', radial: 8 }), S.cyl(0.004, 0.022, 'zinc', { seg: 10, pos: [0.0095, -0.034, 0] })), [0, 0, 0]), [0, 0.08, 0]);
  const maille = new THREE.TorusGeometry(0.0085, 0.0024, e ? 5 : 8, e ? 10 : 20); { const a = maille.attributes.position; for (let i = 0; i < a.count; i++) a.setY(i, a.getY(i) + Math.sign(a.getY(i)) * 0.0062); maille.computeVertexNormals(); }
  const visibles = Array.from({ length: n }, (_, i) => i).filter((i) => !e || i < 4 || i > n - 5);
  const c = new THREE.InstancedMesh(maille, mat('zinc'), visibles.length);
  visibles.forEach((i, j) => c.setMatrixAt(j, new THREE.Matrix4().makeRotationY(i % 2 ? PI / 2 : 0).setPosition(0, -0.066 - i * pas * 0.93, 0)));
  c.computeBoundingBox(); c.computeBoundingSphere();
  api.part('3', G(c), [0, 0, 0]);
  api.part('2', S.shell(0.0145, 0.0125, L * 0.93 - 0.14, 'plastic', { seg: e ? 12 : 24, pos: [0, -0.066 - (L * 0.93) / 2 + 0.01, 0] }), [0.08, 0, 0]);
  return { view: { dir: [0.5, 0.2, 1] } };
};
