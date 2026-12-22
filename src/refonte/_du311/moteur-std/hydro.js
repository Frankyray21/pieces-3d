// P246 : pompes, filtres, bloc de surpression de la translation, multiplicateur, petits raccords ; P276 boyaux du surpresseur.
// Repère de la machine. Cotes : P248 (vue de gauche et de devant), P250, P254, P256 et P258 ; branchements : P502, P510 et P512.
import { THREE, S, G, T, V, PI, rr, conge, tz, tx, ty, arc, dir, hexa, plein6, cylD, rond, vis, vis1, rondelle, ecrou, tuyau, tourne, pave, C, chantier, collierT, allege, prise, brancher, droit, coudeP, coude45, te, bride, R } from './base.js';
import { VIL, DISQUE } from './moteur.js';

const [X, Y] = VIL, zt = (p, m, seg = 40, pos = [X, Y, 0]) => tourne(p, m, 'z', pos, seg);
/** Prises et poses des sous-ensembles venus des autres familles. */
export const POSE = { P262: [[-1.386, 1.778, -0.594], [0, 0, 0]], P264a: [[-1.826, 1.885, -0.794], [0, -PI / 2, 0]], P264b: [[-2.126, 1.79, 0.59], [0, 0, 0]] };
/** P260 : longueur debout, brides vers +X, soupapes vers -Z. */
export const M260 = new THREE.Matrix4().makeBasis(V([0, -1, 0]), V([-1, 0, 0]), V([0, 0, -1])).setPosition(-2.2955, 1.3505, -0.71);
export const en260 = (x, y, z) => V([x, y, z]).applyMatrix4(M260).toArray();
const en262 = (x, y, z) => [x - 1.386, y + 1.778, z - 0.594];

// ---------------------------------------------------------------- pompes
export const PA = { p: [-1.488, 1.505, -0.585], d: [1, 0, 0] }, PB = { p: [-1.704, 1.505, -0.585], d: [-1, 0, 0] };
/** Pompe à pistons de translation, 90 cm3 (n° 3), et sa commande sur le flanc -X. */
export function pompe90(e) {
  const o = [], m = 'blackCast', n = e ? 24 : 44;
  o.push(tz(conge([[X - 0.13, Y - 0.03], [X - 0.09, Y + 0.09], [X + 0.09, Y + 0.09], [X + 0.13, Y - 0.03], [X + 0.09, Y - 0.09], [X - 0.09, Y - 0.09]].reverse(), 0.03, 4), 0.016, m, { z: DISQUE.z - 0.009 }), zt([[0, -0.336], [0.088, -0.336], [0.09, -0.37], [0.099, -0.40], [0.099, -0.51], [0.092, -0.535], [0, -0.535]].reverse(), m, n), pave(-1.695, -1.505, 1.405, 1.612, -0.52, -0.40, m, 0.02));
  o.push(tz(conge([[-1.705, 1.42], [-1.487, 1.42], [-1.487, 1.60], [-1.52, 1.62], [-1.68, 1.62], [-1.705, 1.60]].reverse(), 0.02, 5), 0.092, m, { z: -0.58, bevel: 0.004 }), tz(rr(0.23, 0.2, 0.03, 5, X, Y), 0.012, m, { z: -0.53 }));
  for (const s of [1, -1]) o.push(pave(X + s * 0.05 - 0.01, X + s * 0.05 + 0.01, 1.405, 1.415, -0.52, -0.35, m, 0.003));
  // coffret de commande, couvercle rond du dessus, électroaimants proportionnels
  o.push(pave(-1.776, -1.69, 1.40, 1.606, -0.52, -0.355, m, 0.01), rond([-1.728, 1.604, -0.392], [0, 1, 0], [[0, 0], [0.036, 0], [0.036, 0.007], [0.03, 0.01], [0.016, 0.01], [0.013, 0.02], [0, 0.021]], m, n), tz(conge([[-1.778, 1.605], [-1.68, 1.605], [-1.68, 1.59], [-1.778, 1.59]], 0.004, 2), 0.07, m, { z: -0.392 }));
  o.push(cylD([-1.735, 1.455, -0.52], [0, 0, -1], 0.018, 0.045, 'plastic', 22), cylD([-1.735, 1.545, -0.52], [0, 0, -1], 0.018, 0.045, 'plastic', 22), hexa([-1.735, 1.455, -0.565], [0, 0, -1], 0.017, 0.006), hexa([-1.735, 1.545, -0.565], [0, 0, -1], 0.017, 0.006));
  if (!e) { o.push(vis([[-1.777, 1.42, -0.37], [-1.777, 1.42, -0.505], [-1.777, 1.59, -0.37], [-1.777, 1.59, -0.505], [-1.777, 1.505, -0.37]].map((p) => p), 0.008, { axis: '-x' }), vis([[-1.755, 1.612, -0.366], [-1.70, 1.612, -0.366], [-1.755, 1.612, -0.418], [-1.70, 1.612, -0.418]], 0.007)); }
  for (const [x, z] of [[-1.655, -0.555], [-1.655, -0.605], [-1.50 - 0.02, -0.555]]) o.push(plein6([x, 1.62, z], [0, 1, 0], 0.022, 0.012, 'zinc'));
  o.push(plein6([-1.486, 1.575, -0.60], [1, 0, 0], 0.026, 0.02, 'zinc'));
  return G(o);
}
export const ASP = { p: [-1.514, 1.505, -0.805], d: [1, 0, 0] }, REF = { p: [-1.684, 1.505, -0.805], d: [-1, 0, 0] };
/** Pompe à pistons à détection de charge, 60 cm3 (n° 5). */
export function pompe60(e) {
  const o = [], m = 'blackCast', n = e ? 24 : 40;
  o.push(tz(conge([[X - 0.112, Y - 0.02], [X - 0.112, Y + 0.02], [X - 0.05, Y + 0.075], [X + 0.05, Y + 0.075], [X + 0.112, Y + 0.02], [X + 0.112, Y - 0.02], [X + 0.05, Y - 0.075], [X - 0.05, Y - 0.075]].reverse(), 0.016, 4), 0.016, m, { z: -0.635 }), pave(-1.678, -1.522, 1.434, 1.592, -0.745, -0.64, m, 0.022), zt([[0, -0.64], [0.083, -0.64], [0.085, -0.70], [0.08, -0.745], [0, -0.745]].reverse(), m, n), tz(rr(0.166, 0.152, 0.018, 4, X, 1.508), 0.115, m, { z: -0.80, bevel: 0.003 }));
  o.push(zt([[0, -0.857], [0.072, -0.857], [0.072, -0.872], [0.062, -0.876], [0.06, -0.888], [0.057, -0.897], [0.046, -0.897], [0.044, -0.888], [0, -0.888]], m, e ? 24 : 48), vis([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [X + a * 0.023, Y - 0.003 + b * 0.023, -0.888]), 0.009, { axis: '-z', m: 'blackOxide', rondelle: false }));
  o.push(pave(-1.665, -1.525, 1.58, 1.637, -0.862, -0.79, m, 0.006), ...[1.597, 1.622].map((y) => cylD([-1.525, y, -0.83], [1, 0, 0], 0.009, 0.014, 'zinc', 18)), rond([-1.60, 1.637, -0.82], [0, 1, 0], [[0, 0], [0.007, 0], [0.007, 0.004], [0, 0.004]], 'zinc', 14));
  if (!e) o.push(vis([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [X + a * 0.07, 1.508 + b * 0.063, -0.858]), 0.01, { axis: '-z', m: 'blackOxide' }));
  return G(o);
}
/** Raccord d'aspiration de 2 po à 90 degrés (n° 15) : bout cannelé. */
export const FASP = { p: [-1.405, 1.415, -0.655], d: [0, -0.45, 0.893] };
export function aspiration(e) { const d = V(FASP.d).normalize(), P = V(FASP.p), n = e ? 20 : 36, a = [ASP.p[0] + 0.012, ASP.p[1], ASP.p[2]]; return G(tuyau([a, P.clone().addScaledVector(d, -0.165).toArray(), P.clone().addScaledVector(d, -0.05).toArray()], 0.0262, 'black', { rc: 0.07, radial: n }), rond(P.clone().addScaledVector(d, -0.055), d, [[0, 0], [0.0255, 0], ...[0, 1, 2, 3, 4, 5].flatMap((i) => [[0.0272, i * 0.009 + 0.002], [0.0252, i * 0.009 + 0.0088]]), [0.0235, 0.055], [0, 0.055]], 'zinc', n), rond([ASP.p[0], ASP.p[1], ASP.p[2]], [1, 0, 0], [[0, 0], [0.0355, 0], [0.0355, 0.0095], [0.027, 0.014], [0, 0.014]], 'zinc', n)); }
/** Moteur à engrenages du ventilateur (n° 11), corps vers +X, face de montage dans le moyeu du croisillon. */
export const VM = { x: -2.178, y: 1.404 };
export function moteurVentilateur(e) {
  const { x, y } = VM, m = 'castAlu', n = e ? 16 : 28, oct = (s) => conge([[-s, -s * 0.55], [-s * 0.6, -s], [s * 0.6, -s], [s, -s * 0.55], [s, s * 0.55], [s * 0.6, s], [-s * 0.6, s], [-s, s * 0.55]], 0.006, 2).map(([a, b]) => [a, b + y]);
  const o = G(tx(conge([[-0.055, -0.03], [0.055, -0.03], [0.055, 0.03], [-0.055, 0.03]], 0.02, 4).map(([a, b]) => [a, b + y]), 0.014, m, { x: x + 0.007 }), tx(oct(0.046), 0.064, m, { x: x + 0.045 }), tx(oct(0.047), 0.02, 'blackCast', { x: x + 0.087 }), vis([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [x + 0.097, y + a * 0.033, b * 0.033]), 0.008, { axis: 'x' }), rond([x, y, 0], [-1, 0, 0], [[0, 0], [0.026, 0], [0.026, 0.008], [0.011, 0.008], [0.009, 0.05], [0, 0.05]], 'steel', n), ...[1, -1].map((s) => cylD([x + 0.045, y, s * 0.045], [0, 0, s], 0.02, 0.005, m, 22)));
  return { o, a: { p: [x + 0.045, y, 0.05], d: [0, 0, 1] }, b: { p: [x + 0.045, y, -0.05], d: [0, 0, -1] }, drain: { p: [x + 0.097, y, 0], d: [1, 0, 0] }, vis: [[x + 0.014, y, 0.044], [x + 0.014, y, -0.044]] };
}
/** Pompe à engrenages de 32 cm3 (n° 6), sur le flanc avant du moteur. */
export const PG = { x: -1.336, y: 1.522, hP: [-1.336, 1.566, 0.105], hS: [-1.336, 1.478, 0.105] };
export function pompeEngrenages(e) {
  const { x, y } = PG, m = 'castAlu', n = e ? 18 : 32, P = [x, y, 0], ov = conge([[-0.047, -0.025], [-0.047, 0.03], [-0.022, 0.056], [0.022, 0.056], [0.047, 0.03], [0.047, -0.025], [0.022, -0.05], [-0.022, -0.05]].reverse(), 0.012, 3).map(([a, b]) => [a + x, b + y]);
  return G(tz(ov, 0.10, m, { z: 0.085, bevel: 0.002 }), tz(ov.map(([a, b]) => [x + (a - x) * 0.96, y + (b - y) * 0.96]), 0.02, 'blackCast', { z: 0.146 }), tourne([[0, -0.064], [0.05, -0.064], [0.05, -0.03], [0.066, -0.03], [0.066, -0.012], [0.052, -0.012], [0.05, 0.03], [0.044, 0.036], [0, 0.036]].reverse(), 'blackCast', 'z', P, n), vis([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [x + a * 0.032, y + 0.003 + b * 0.036, 0.156]), 0.0095, { axis: 'z' }), pave(-1.42, x - 0.02, y - 0.04, y + 0.04, -0.06, -0.015, C.bloc, 0.01), cylD([x, y + 0.05, 0.105], [0, 1, 0], 0.024, 0.006, m, 24), cylD([x, y - 0.044, 0.105], [0, -1, 0], 0.024, 0.006, m, 24));
}

// ---------------------------------------------------------------- surpression de la translation
export const BL = { x0: -1.647, x1: -1.541, y0: 1.763, y1: 1.938, z0: -0.833, z1: -0.677 };
/** Orifices du bloc 21 : entrées A et B, sorties 2A et 2B, départ IN, retour H, té de retour (T, R). */
export const OB = {
  A: { p: [BL.x1, 1.822, -0.706], d: [1, 0, 0], e: [0, -1, 0] }, B: { p: [BL.x1, 1.79, -0.795], d: [1, 0, 0], e: [0, -1, 0] },
  s2A: { p: [BL.x0, 1.885, -0.712], d: [-1, 0, 0], e: [0, -1, 0] }, s2B: { p: [BL.x0, 1.805, -0.79], d: [-1, 0, 0], e: [0, -1, 0] },
  IN: { p: [-1.57, 1.862, BL.z0], d: [0, 0, -1], e: [0, -1, 0] }, H: { p: [-1.62, 1.79, BL.z0], d: [0, 0, -1], e: [0, -1, 0] },
  T: { p: [BL.x1, 1.90, -0.755], d: [1, 0, 0], e: [0, 0.72, 0.69] },
};
export const blocSurp = (e) => G(pave(BL.x0, BL.x1, BL.y0, BL.y1, BL.z0, BL.z1, 'zinc', 0.002), ...(e ? [] : [[-1.60, 1.90], [-1.60, 1.83], [-1.56, 1.80]].map(([x, y]) => G(rond([x, y, BL.z0], [0, 0, -1], [[0, 0], [0.009, 0], [0.009, 0.002], [0.005, 0.002], [0.004, 0], [0, 0]], 'zinc', 18)))), ...(e ? [] : [vis([[-1.63, 1.915, BL.z0], [-1.558, 1.915, BL.z0]], 0.0064, { axis: '-z', m: 'blackOxide', tete: 'cap' }), T(S.nameplate(0.05, 0.02), [-1.594, 1.775, BL.z0 - 0.0008], [0, PI, 0]), rond([-1.565, 1.938, -0.80], [0, 1, 0], [[0, 0], [0.008, 0], [0.008, 0.003], [0, 0.003]], 'zinc', 16)]));
/** Multiplicateur de pression (n° 16), axe selon X ; IN et R au bout +X, H au bout -X. */
export const MU = { x0: -1.645, x1: -1.285, y: 1.349, z: -0.81, R: 0.0508 };
export const MO = { IN: { p: [MU.x1, MU.y + 0.024, MU.z - 0.012] }, R: { p: [MU.x1, MU.y - 0.026, MU.z - 0.012] }, H: { p: [MU.x0, MU.y, MU.z] } };
export function multiplicateur(e) {
  const { x0, x1, y, z, R: q } = MU, n = e ? 24 : 48;
  return G(tourne([[0, x0], [q - 0.003, x0], [q, x0 + 0.003], [q, x0 + 0.098], [q - 0.0012, x0 + 0.0985], [q - 0.0012, x0 + 0.1005], [q, x0 + 0.101], [q, x1 - 0.099], [q - 0.0012, x1 - 0.0985], [q - 0.0012, x1 - 0.0965], [q, x1 - 0.096], [q, x1 - 0.003], [q - 0.003, x1], [0, x1]].reverse(), 'zinc', 'x', [0, y, z], n), rond([x1, y + 0.001, z + 0.02], [1, 0, 0], [[0, 0], [0.009, 0], [0.009, 0.001], [0, 0.001]], 'black', 18), pave(x1 - 0.055, x1 - 0.02, y - 0.013, y + 0.013, z - q - 0.0006, z - q + 0.004, 'steel', 0.0005), pave(x0 + 0.02, x0 + 0.05, y - 0.013, y + 0.013, z - q - 0.0006, z - q + 0.004, 'steel', 0.0005), ...(e ? [] : [[0.034, 0.03], [0.034, -0.03], [-0.034, 0.03]].map(([a, b]) => T(S.cyl(0.0062, 0.002, 'blackOxide', { axis: 'x', seg: 16 }), [x1 + 0.0002, y + a, z + b]))));
}
/** Collier de 4 po à bande plate et tiges (n° 10). */
export function collierBande(x, e) {
  const { y, z, R: q } = MU, w = 0.016, o = [T(tourne(null || [[q, x - w], [q + 0.003, x - w], [q + 0.003, x + w], [q, x + w], [q, x - w]], 'zinc', 'x', undefined, e ? 24 : 48), [0, y, z])];
  for (const s of [1, -1]) o.push(S.rod([x, y + 0.01, z + s * (q + 0.006)], [x, y - 0.115, z + s * (q + 0.006)], 0.0048, 'zinc', 12), pave(x - 0.014, x + 0.014, y - 0.075, y - 0.045, z + s * (q + 0.006) - 0.011, z + s * (q + 0.006) + 0.011, 'zinc', 0.002), hexa([x, y - 0.075, z + s * (q + 0.006)], [0, -1, 0], 0.0143, 0.008), hexa([x, y - 0.088, z + s * (q + 0.006)], [0, -1, 0], 0.0143, 0.008));
  o.push(pave(x - 0.013, x + 0.013, y - q - 0.008, y - q + 0.001, z - q - 0.004, z + q + 0.004, 'zinc', 0.002));
  return G(o);
}
/** Raccords n° 8 de la surpression et leurs prises ; une seule définition pour P246 et P276. */
export function raccordsSurp() {
  const k = (n) => coudeP(OB[n].p, OB[n].d, OB[n].e, 8), t = te(OB.T.p, OB.T.d, OB.T.e, 12), red = t.q.map((q) => reduction(q));
  const ad = (o) => { const a = droit(o.p, o.d, 8); return a; };
  const i69 = { IN: ad({ ...MO.IN, d: [1, 0, 0] }), R: ad({ ...MO.R, d: [1, 0, 0] }), H: ad({ ...MO.H, d: [-1, 0, 0] }) };
  const av = (q, m) => V(q.p).addScaledVector(V(q.d), m), i44 = { IN: coudeP(av(i69.IN.q, 0.003), [1, 0, 0], [0, 0.45, -0.9], 8), R: coudeP(av(i69.R.q, 0.003), [1, 0, 0], [0, -0.2, -1], 8), H: coudeP(av(i69.H.q, 0.003), [-1, 0, 0], [0, -0.2, -1], 8) };
  const A3 = droit(en262(-0.108, -0.008, -0.017), [-1, 0, 0], 8), B3 = droit(en262(-0.108, -0.02, 0.015), [-1, 0, 0], 8);
  const T1 = droit(en262(-0.107, 0.13, 0.036), [-1, 0, 0], 12), tv = te(V(T1.q.p).addScaledVector(V(T1.q.d), 0.003), [-1, 0, 0], [0, 1, 0.35], 12), rv = reduction(tv.q[0]);
  const s2A = droit(en260(-0.107, -0.098, 0.061), [1, 0, 0], 8), s2B = droit(en260(0.107, -0.098, 0.061), [1, 0, 0], 8);
  return { c: { A: k('A'), B: k('B'), s2A: k('s2A'), s2B: k('s2B'), IN: k('IN'), H: k('H') }, t, red, i69, i44, A3, B3, T1, tv, rv, s2A, s2B };
}
/** Réducteur JIC 12 femelle à JIC 8 mâle, vissé sur la prise q. */
const reduction = (q) => { const d = V(q.d), p = V(q.p).addScaledVector(d, -R[12] * 0.1), a = droit(p.clone().addScaledVector(d, R[12] * 1.55), d, 8); return { o: G(hexa(p, d, R[12] * 2.45, R[12] * 1.5), a.o), q: a.q }; };
/** Origine de P276 : centre du bloc de surpression. */
export const O276 = [-1.594, 1.85, -0.755];
export const P276 = (api, opts = {}) => {
  const { pt, pr, e } = chantier(api, opts, O276), r = raccordsSurp(), h = 0.0112, m = { raccordA: { adapt: false }, raccordB: { adapt: false }, sol: 1.12, tours: e ? 60 : 150, pas: e ? 0.03 : 0.02, courbe: 5.5, radial: e ? 7 : 10 };
  // obstacles : pompes, bloc, distributeur, filtres, multiplicateur
  const bo = [[-1.70, -1.49, 1.40, 1.625, -0.63, -0.34], [-1.685, -1.515, 1.43, 1.64, -0.90, -0.62], [-1.649, -1.539, 1.761, 1.94, -0.835, -0.675], [-1.492, -1.386, 1.606, 1.95, -0.83, -0.43], [-1.645, -1.285, 1.298, 1.40, -0.862, -0.758], [-1.886, -1.766, 1.585, 1.80, -0.772, -0.652]];
  const b = (ref, A, B, via, ecl, circ, o = {}) => pt(ref, brancher(A.q, B.q, h, { ...m, via, mou: 1.0, circuit: ['translation-surpression', ...circ], ...o }), ecl, { brut: true, noLabel: !!o.muet });
  b(1, r.A3, r.c.A, [[-1.60, 1.765, -0.60], [-1.685, 1.73, -0.545], [-1.70, 1.69, -0.46], [-1.62, 1.665, -0.42], [-1.54, 1.665, -0.50], [-1.518, 1.69, -0.63]], [0.1, -0.1, 0.15], ['Translation A', 'Distributeur, section de translation A', 'Bloc de surpression A'], { boites: bo });
  b(1, r.B3, r.c.B, [[-1.59, 1.75, -0.575], [-1.72, 1.71, -0.57], [-1.76, 1.68, -0.68], [-1.72, 1.67, -0.80], [-1.62, 1.665, -0.86], [-1.53, 1.675, -0.84]], [0.1, -0.16, 0.05], ['Translation B', 'Distributeur, section de translation B', 'Bloc de surpression B'], { boites: bo, muet: true });
  b(1, r.c.IN, r.i44.IN, [[-1.55, 1.74, -0.885], [-1.48, 1.60, -0.945], [-1.33, 1.48, -0.95]], [0.1, -0.1, -0.2], ['Alimentation du multiplicateur', 'Bloc de surpression', 'Multiplicateur IN'], { boites: bo, muet: true });
  b(3, r.i44.R, { q: r.red[1].q }, [[-1.25, 1.31, -0.96], [-1.21, 1.45, -1.0], [-1.33, 1.70, -0.99], [-1.44, 1.80, -0.92]], [0.18, 0, -0.2], ['Retour du multiplicateur', 'Multiplicateur R', 'Bloc de surpression T'], { boites: bo });
  b(2, { q: r.red[0].q }, r.rv, [[-1.52, 2.03, -0.67], [-1.53, 2.07, -0.6], [-1.545, 2.05, -0.535]], [0.08, 0.2, 0], ['Retour', 'Bloc de surpression T', 'Distributeur T'], { boites: bo });
  b(4, r.i44.H, r.c.H, [[-1.70, 1.33, -0.92], [-1.74, 1.42, -0.98], [-1.70, 1.60, -0.97], [-1.63, 1.70, -0.90]], [-0.1, -0.1, -0.24], ['Haute pression', 'Multiplicateur H', 'Bloc de surpression'], { boites: bo });
  b(5, r.c.s2A, r.s2A, [[-1.68, 1.76, -0.70], [-1.71, 1.62, -0.60], [-1.80, 1.50, -0.62], [-1.96, 1.42, -0.72], [-2.09, 1.44, -0.771]], [-0.2, -0.05, 0.1], ['Translation A, haute pression', 'Bloc de surpression', 'Collecteur de translation 2A'], { boites: bo });
  b(5, r.c.s2B, r.s2B, [[-1.685, 1.68, -0.79], [-1.72, 1.45, -0.80], [-1.80, 1.28, -0.80], [-1.95, 1.21, -0.79], [-2.09, 1.23, -0.771]], [-0.2, -0.15, 0], ['Translation B, haute pression', 'Bloc de surpression', 'Collecteur de translation 2B'], { boites: bo, muet: true });
  // seule, la trousse montre les raccords d'arrivée (lignes de P246), pour voir où va chaque boyau
  if (!opts.monte && !e && api.add) { const g = G(...Object.values(r.c).map((k) => k.o), r.t.o, ...r.red.map((k) => k.o), ...Object.values(r.i44).map((k) => k.o), r.A3.o, r.B3.o, r.rv.o, r.s2A.o, r.s2B.o); g.position.sub(V(O276)); api.add(G(g)); }
  return { view: { dir: [0.9, 0.5, -1], prises: pr({}) } };
};
void arc; void ty; void coude45; void bride; void collierT; void allege; void prise; void vis1; void rondelle; void ecrou;
