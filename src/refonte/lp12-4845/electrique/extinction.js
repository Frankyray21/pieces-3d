// P147, P149 : extinction d'incendie à six buses 626-4704 ; P151, P153 : pressostat (manuel p. 122 à 129).
// La page 124 renvoie à un plan absent du manuel fourni : le réseau suit la liste (longueurs et raccords des boyaux).
// Repère propre : arrière coté 0,26 m en retrait. Réservoir, buses et commandes : décor sans ligne dans la liste.
import { S, G, T, V, fondre, tz, ty, tx, bloc, rr, conge, circ, PI, E, C, tuyau, tourne, poser, modele, sous, prise, brancher, raccordMale, coudeMale, teMale, passe, imprime, soud, tubeE, matE, THREE, alleger, manchonFil } from './rep.js';
import { relier } from '../roulage/acheminement.js';

const r4 = 0.007, r8 = 0.011, r12 = 0.015;
const suivis = {};
/** Boyau entre deux bouts mâles ; son tracé reste connu pour y poser les attaches. */
const boyau = (A, B, r, o = {}) => {
  const g = relier(A, B, r, { raccordA: { adapt: false }, raccordB: { adapt: false }, sol: false, groupe: 'electrique', dec: 0.26, ref: `P149/${o.circuit?.[0]}`, ...o });
  alleger(g, r); const c = g.children[0].geometry.parameters.path, k = o.circuit?.[0].replace('extinction-', ''); if (k) suivis[k] = { p: c.getSpacedPoints(60), r };
  return g;
};
const circ1 = (nom, de, a) => [`extinction-${nom}`, 'Extinction d’incendie', de, a];

/** Buse et son raccord 2025-8-8 : raccord tourné vers h, jet vers s, capuchon bleu. */
function buse(p, h, s) {
  const c = coudeMale(r8, p, h, [-s[0], -s[1], -s[2]], { nu: true });
  const jet = poser(fondre(T(S.nut(0.022, 0.012, 'brass'), [0, 0.018, 0]), S.lathe([[0.008, 0.02], [0.0125, 0.026], [0.0135, 0.04], [0.0115, 0.05], [0, 0.05]], 'brass', { seg: 12 }), S.lathe([[0.0145, 0.036], [0.0148, 0.052], [0.012, 0.055], [0, 0.0555]], E.bleu, { seg: 12 })), p, s);
  return { objet: c.objet, prise: c.prise, jet };
}
const BUSES = [[[-1.65, 1.925, -0.392], [0, 0, 1], [0, -1, -0.2]], [[-2.15, 1.737, 0.434], [0, 1, 0], [0.5, -0.3, -0.8]], [[-1.36, 1.777, 0.386], [0, 0.35, -1], [-0.7, -0.4, -0.6]], [[-1.36, 1.68, -0.152], [0, 1, 0], [-1, -0.5, 0]], [[-0.86, 1.318, -0.585], [0, 1, 0], [0.5, -0.4, 0.7]], [[-0.95, 1.397, 0.546], [0, 1, 0], [0.5, -0.3, -0.8]]];

function reservoir() {
  const R = 0.1, corps = tourne([[0, 0], [0.085, 0], [0.09, 0.006], [0.09, 0.02], [R, 0.034], [R, 0.4], [0.094, 0.428], [0.072, 0.452], [0.034, 0.463], [0.034, 0.475], [0, 0.475]], 'red', 'y', null, 32);
  return fondre(corps, S.weldRing(R, 0.004, 'red', { pos: [0, 0.4, 0] }), S.weldRing(R, 0.004, 'red', { pos: [0, 0.036, 0] }), tourne([[0, 0.472], [0.043, 0.472], [0.045, 0.476], [0.045, 0.502], [0.04, 0.508], [0, 0.508]], E.noir, 'y', null, 32), ...Array.from({ length: 10 }, (_, i) => T(S.box(0.008, 0.026, 0.006, E.noir), [0.0455 * Math.cos(i * 0.628), 0.489, 0.0455 * Math.sin(i * 0.628)], [0, -i * 0.628, 0])),
    T(S.cyl(0.021, 0.05, 'steel', { axis: 'x', seg: 22 }), [0.092, 0.36, 0]), T(S.nut(0.042, 0.014, 'steel', { axis: 'x' }), [0.112, 0.36, 0]), T(S.cyl(0.012, 0.035, 'steel', { axis: 'x', seg: 18 }), [-0.107, 0.38, 0.004]));
}
// Debout sur l'aile droite, devant la cabine : dans la cabine le siège occupe toute la place.
const RES = [-2.41, 1.352, 0.735];
const etiquette = () => { const g = imprime('extinction', 0.1, 0.13, (c, W, H) => { c.fillStyle = '#b5141a'; c.fillRect(0, 0, W, H * 0.26); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff'; c.font = `900 ${H * 0.13}px Arial`; c.fillText('FIRE', W / 2, H * 0.14); c.fillStyle = '#17181a'; c.font = `800 ${H * 0.085}px Arial`; c.fillText('SUPPRESSION', W / 2, H * 0.36); c.fillText('SYSTEM', W / 2, H * 0.47); c.font = `600 ${H * 0.06}px Arial`; c.fillText('6 NOZZLES', W / 2, H * 0.64); c.fillText('DRY CHEMICAL', W / 2, H * 0.74); c.strokeRect(W * 0.08, H * 0.56, W * 0.84, H * 0.28); }, { fond: '#f0efe8' }); return g; };
/** Commande manuelle : cartouche verticale et bouton rouge à goupille. */
const commande = () => fondre(tourne([[0, 0], [0.019, 0], [0.019, 0.064], [0.014, 0.072], [0.0095, 0.076], [0, 0.076]], 'zinc', 'y', null, 22), T(S.cyl(0.012, 0.03, 'brass', { axis: 'x', seg: 16 }), [-0.024, 0.058, 0]), T(tourne([[0, 0], [0.02, 0], [0.021, 0.004], [0.021, 0.012], [0.017, 0.016], [0, 0.017]], E.rougeP, 'x', null, 24), [-0.056, 0.058, 0], [0, PI, 0]), S.torus(0.009, 0.0011, 'steel', { axis: 'x', pos: [-0.034, 0.081, 0] }));

/** Commande montée en traversée de tôle : bouton du côté de n, corps et prise derrière. */
const commandeTole = () => fondre(tourne([[0, -0.07], [0.0095, -0.07], [0.0155, -0.064], [0.0155, 0.012], [0, 0.012]], 'zinc', 'y', null, 22), T(S.nut(0.03, 0.007, 'zinc'), [0, -0.0065, 0]), T(S.nut(0.03, 0.006, 'zinc'), [0, 0.0095, 0]), tourne([[0, 0.012], [0.008, 0.012], [0.008, 0.026], [0.02, 0.027], [0.021, 0.031], [0.021, 0.039], [0.017, 0.043], [0, 0.044]], E.rougeP, 'y', null, 24), S.torus(0.009, 0.0011, 'steel', { axis: 'x', pos: [0, 0.019, 0.014] }));

export function P149(api) {
  const { part, add } = api, n = {}, pt = (ref, o, e) => { const g = G(o); g.userData.suit = ref === '43' || ref === '44'; part(ref, g, e, { noLabel: !!n[ref] }); n[ref] = 1; };
  add(T(G(reservoir()), RES)); { const q = etiquette(); const m = new THREE.Mesh(new THREE.CylinderGeometry(0.1006, 0.1006, 0.13, 20, 1, true, -0.5, 1), q.material); m.position.set(RES[0], RES[1] + 0.2, RES[2]); m.rotation.y = 0; m.userData.imprime = true; add(m); }
  // 3 support : plaque debout sur l'aile, équerres au pied, berceaux et deux sangles serrées devant
  const [rx, , rz] = RES, sangle = (y) => [T(S.ring(0.1035, 0.1003, 0.028, 'red', { axis: 'y', seg: 40 }), [rx, y, rz]), bloc(rx - 0.055, rx + 0.055, y - 0.02, y + 0.02, 0.611, 0.652, 'red'),
    ...[-0.0125, 0.0125].map((d) => bloc(rx + d - 0.0015, rx + d + 0.0015, y - 0.014, y + 0.014, rz + 0.1, rz + 0.122, 'red')), T(S.cyl(0.004, 0.04, 'zinc', { axis: 'x', seg: 10 }), [rx, y, rz + 0.112]), T(S.nut(0.0127, 0.006, 'zinc', { axis: 'x' }), [rx - 0.017, y, rz + 0.112]), T(S.nut(0.0127, 0.006, 'zinc', { axis: 'x' }), [rx + 0.017, y, rz + 0.112])];
  pt('3', fondre(tz(rr(0.44, 0.47, 0.025, 4, -2.28, 1.569), 0.006, 'red', { z: 0.609 }), ty(rr(0.44, 0.24, 0.02, 4, -2.28, 0.73), 0.006, 'red', { y: 1.342 }), ...[-2.49, -2.07].map((x) => tx([[0.611, 1.344], [0.8, 1.344], [0.8, 1.356], [0.63, 1.5], [0.611, 1.5]], 0.006, 'red', { x })), ...[1.47, 1.68].flatMap(sangle), T(S.cyl(0.085, 0.008, 'red', { seg: 30 }), [rx, 1.348, rz]),
    soud([[-2.48, 1.346, 0.613], [-2.08, 1.346, 0.613]], 0.005, 'red'), ...[-2.46, -2.1].map((x) => T(S.nut(0.019, 0.009, 'zinc'), [x, 1.3495, 0.825]))), [0, 0.1, 0.25]);
  // 41 plaque des sorties, sur la tablette du moteur ; quatre vis (29 à 31)
  pt('41', fondre(tz(rr(0.16, 0.1, 0.008), 0.008, 'red', { z: 0.435, trous: [[-0.06, -0.035], [0.06, -0.035], [-0.06, 0.035], [0.06, 0.035]].map(([a, b]) => circ(0.0045, a, b, 12)) }).translateX(-2.3).translateY(1.0), ty([[-2.38, 0.42], [-2.22, 0.42], [-2.22, 0.439], [-2.38, 0.439]], 0.006, 'red', { y: 0.954 }), T(S.torus(0.0245, 0.003, 'zinc', { axis: 'x' }), [-2.318, 0.998, 0.472]), bloc(-2.322, -2.314, 0.972, 1.024, 0.4385, 0.45, 'zinc')), [0, 0, -0.15]);
  const rond = () => S.ring(0.008, 0.0036, 0.0014, 'zinc', { axis: 'z', seg: 18 }), rf = () => S.ring(0.0058, 0.0034, 0.0016, 'zinc', { axis: 'z', seg: 14 }), ec = () => T(S.nut(0.0111, 0.0055, 'zinc', { axis: 'z' }), [0, 0, 0]);
  for (const [x, y] of [[-2.36, 0.965], [-2.24, 0.965], [-2.36, 1.035], [-2.24, 1.035]]) { pt('29', T(rond(), [x, y, 0.4399]), [0, 0, 0.1]); pt('30', T(rf(), [x, y, 0.4414]), [0, 0, 0.14]); pt('31', T(ec(), [x, y, 0.445]), [0, 0, 0.18]); }
  for (const x of [-2.46, -2.1]) pt('29', T(S.ring(0.0145, 0.0036, 0.0014, 'zinc', { axis: 'y', seg: 18 }), [x, 1.3457, 0.825]), [0, 0.1, 0]);
  // Refoulement : réservoir -> bloc de sorties
  const dep = raccordMale(r12, [RES[0] + 0.119, RES[1] + 0.36, RES[2]], [1, 0, 0]); pt('28', dep.objet, [0.08, 0.06, 0]);
  const bl = [-2.318, 0.998, 0.492], corps = fondre(T(S.nut(0.038, 0.05, 'zinc', { axis: 'x' }), bl), T(S.cyl(0.0145, 0.066, 'zinc', { axis: 'x', seg: 20 }), bl));
  const e0 = raccordMale(r12, [bl[0] - 0.025, bl[1], bl[2]], [-1, 0, 0]); pt('23', G(corps, e0.objet), [0, 0.05, 0.05]);
  const s1 = raccordMale(r8, [bl[0] + 0.025, bl[1], bl[2]], [1, 0, 0]), s2 = raccordMale(r8, [bl[0], bl[1] + 0.019, bl[2]], [0, 1, 0]), s3 = coudeMale(r8, [bl[0] + 0.0, bl[1], bl[2] + 0.028], [1, 0, 0], [0, 0, -1]);
  pt('22', s1.objet, [0.08, 0, 0]); pt('22', s2.objet, [0, 0.12, 0]); pt('49', s3.objet, [0, 0, 0.12]);
  pt('36', G(boyau(dep.prise, e0.prise, r12, { versA: [0, -1, 0], via: [[-2.165, 1.6, 0.735], [-2.15, 1.45, 0.71], [-2.17, 1.335, 0.665], [-2.3, 1.18, 0.6], [-2.44, 1.1, 0.55], [-2.45, 1.01, 0.51]], colliers: [[-2.17, 1.335, 0.665]], circuit: circ1('refoulement', 'réservoir', 'bloc de sorties') }), passe([-2.17, 1.335, 0.665], [0, 1, 0.12], r12)), [0, 0.1, 0.1]);
  // Tés sous le capot, boyaux vers les buses
  const t1 = teMale(r8, [-2.158, 1.925, 0.05], [0, 0, 1], [0, -1, 0]), t2 = teMale(r8, [-1.392, 1.925, 0.05], [0, 0, 1], [0, -1, 0]), t3 = teMale(r8, [-0.61, 1.46, 0], [0, 0, 1], [0, -1, 0]);
  for (const t of [t1, t2, t3]) pt('38', t.objet, [0, 0.12, 0]);
  const bu = BUSES.map((b) => buse(...b)); for (const b of bu) { pt('27', b.objet, [0, -0.08, 0]); add(b.jet); }
  pt('46', boyau(s2.prise, t1.a, r8, { via: [[-2.315, 1.15, 0.487], [-2.31, 1.3, 0.485], [-2.25, 1.6, 0.465], [-2.18, 1.88, 0.41], [-2.158, 1.935, 0.25]], colliers: [[-2.313, 1.25, 0.486], [-2.24, 1.64, 0.462], [-2.16, 1.94, 0.3]], circuit: circ1('b1', 'bloc de sorties', 'té, buses 1 et 2') }), [0, 0.08, 0.1]);
  pt('46', boyau(s3.prise, t2.a, r8, { via: [[-2.0, 0.972, 0.515], [-1.6, 0.97, 0.5], [-1.36, 1.02, 0.47], [-1.37, 1.25, 0.49], [-1.37, 1.5, 0.475], [-1.38, 1.75, 0.43], [-1.392, 1.93, 0.3]], colliers: [[-2.0, 0.964, 0.515], [-1.65, 0.964, 0.505], [-1.37, 1.45, 0.479], [-1.395, 1.935, 0.32]], circuit: circ1('b2', 'bloc de sorties', 'té, buses 3 et 4') }), [0, 0.08, 0.1]);
  pt('19', boyau(s1.prise, t3.c, r8, { via: [[-2.1, 0.965, 0.475], [-1.6, 0.965, 0.465], [-1.25, 1.0, 0.46], [-1.05, 1.1, 0.34], [-0.9, 1.32, 0.12], [-0.8, 1.42, 0.02]], colliers: [[-2.0, 0.964, 0.478], [-1.6, 0.964, 0.466], [-1.05, 1.12, 0.33]], circuit: circ1('b3', 'bloc de sorties', 'té, buses 5 et 6') }), [0, 0.05, 0.12]);
  pt('39', boyau(t1.c, bu[1].prise, r8, { via: [[-2.25, 1.93, 0.12], [-2.2, 1.93, 0.36]], mou: 1.02, circuit: circ1('n2', 'té', 'buse 2') }), [-0.1, 0.05, 0]);
  pt('18', boyau(t1.b, bu[0].prise, r8, { via: [[-2.13, 1.93, -0.09], [-1.95, 1.94, -0.13], [-1.8, 1.92, -0.15], [-1.74, 1.86, -0.24]], colliers: [[-1.9, 1.945, -0.13]], circuit: circ1('n1', 'té', 'buse 1') }), [0, 0.1, -0.1]);
  pt('39', boyau(t2.c, bu[2].prise, r8, { via: [[-1.345, 1.92, 0.08], [-1.36, 1.91, 0.3]], mou: 1.0, circuit: circ1('n3', 'té', 'buse 3') }), [0.1, 0.05, 0]);
  pt('48', boyau(t2.b, bu[3].prise, r8, { via: [[-1.385, 1.92, -0.09], [-1.365, 1.86, -0.145]], mou: 1.02, circuit: circ1('n4', 'té', 'buse 4') }), [0.05, 0.08, -0.05]);
  pt('17', boyau(t3.b, bu[4].prise, r8, { passe: [[-0.49, 1.25, -0.405]], via: [[-0.67, 1.45, -0.22], [-0.78, 1.47, -0.42]], colliers: [[-0.7, 1.4, -0.32]], circuit: circ1('n5', 'té', 'buse 5') }), [0, 0.1, -0.05]);
  pt('32', boyau(t3.a, bu[5].prise, r8, { passe: [[-0.6, 1.25, 0.405]], via: [[-0.67, 1.45, 0.2], [-0.78, 1.47, 0.35], [-0.92, 1.53, 0.5]], colliers: [[-0.72, 1.42, 0.27]], circuit: circ1('n6', 'té', 'buse 6') }), [0, 0.1, 0.05]);
  add(fondre(bloc(-1.372, -1.268, 1.7885, 1.7915, 0.374, 0.398, 'red')));   // patte de la buse 3 contre le capot
  // 45 colliers des buses, 44 colliers des boyaux
  const pat = (r) => fondre(S.ring(r + 0.003, r, 0.016, 'zinc', { axis: 'y', seg: 18 }), bloc(r, r + 0.028, -0.008, 0.008, -0.0045, -0.0025, 'zinc'), bloc(r, r + 0.028, -0.008, 0.008, 0.0005, 0.0025, 'zinc'), T(S.nut(0.0111, 0.006, 'zinc', { axis: 'z' }), [r + 0.018, 0, 0.0055]), T(S.cyl(0.0031, 0.022, 'zinc', { axis: 'z', seg: 10 }), [r + 0.018, 0, -0.003]));
  for (const [p, , s] of BUSES) pt('45', poser(pat(0.0118), V(p).addScaledVector(V(s).normalize(), 0.0265).toArray(), s), [0, -0.12, 0]);
  const quatre = [['refoulement', [-2.36, 1.1, 0.58], r12], ['b2', [-2.0, 0.964, 0.515], r8], ['b2', [-1.65, 0.964, 0.505], r8], ['b3', [-1.6, 0.964, 0.466], r8]];
  const surBoyau = (h, p) => { let i = 1, e = 9; h.p.forEach((q, j) => { const d = q.distanceTo(V(p)); if (j && j < h.p.length - 1 && d < e) { e = d; i = j; } }); return [h.p[i].toArray(), h.p[i + 1].clone().sub(h.p[i - 1]).toArray()]; };
  quatre.forEach(([k, p, r]) => pt('44', poser(modele(`p44${r}`, () => pat(r)), ...surBoyau(suivis[k], p)), [0, -0.08, 0]));
  // ---- détection et commande : lignes 1/4 po
  const th = [RES[0] - 0.13, RES[1] + 0.38, RES[2] + 0.004];
  pt('50', fondre(bloc(th[0] - 0.009, th[0] + 0.009, th[1] - 0.012, th[1] + 0.012, th[2] - 0.009, th[2] + 0.012, 'zinc', 0.002), T(S.cyl(0.0065, 0.018, 'zinc', { axis: 'x', seg: 14 }), [th[0] + 0.013, th[1], th[2]])), [-0.08, 0, 0]);
  pt('21', raccordMale(r4, [th[0] + 0.0235, th[1], th[2]], [-1, 0, 0]).objet, [-0.04, 0, 0]);
  const h1 = raccordMale(r4, [th[0], th[1] + 0.012, th[2]], [0, 1, 0]), h2 = raccordMale(r4, [th[0], th[1] - 0.012, th[2]], [0, -1, 0]), h3 = raccordMale(r4, [th[0], th[1], th[2] - 0.009], [0, 0, -1]);
  for (const h of [h1, h2, h3]) pt('24', h.objet, [-0.1, 0, 0.03]);
  const PS = [-2.36, 1.6, 0.606]; pt('42', sous(api, 'P151', PS, [-PI, 0, -PI]), [0, 0.1, 0.3]);
  const bas = [PS[0], PS[1] + 0.01, PS[2] - 0.065];
  pt('25', boyau(h3.prise, prise(bas, [0, -1, 0]), r4, { mou: 1.0, via: [[-2.555, 1.7, 0.6], [-2.5, 1.58, 0.55], [-2.38, 1.53, 0.541]], circuit: circ1('press', 'té du réservoir', 'pressostat') }), [-0.1, -0.05, 0.1]);
  // Commande du poste, dans l'oreille percée de la console (page 32) ; prise derrière
  const A = [-3.4945, 1.614, -0.042], pa = raccordMale(r4, [A[0], A[1], A[2] - 0.069], [0, 0, -1]); add(poser(commandeTole(), A, [0, 0, 1])); pt('21', pa.objet, [0, 0, -0.06]);
  const tr = (x, y, z) => { const g = raccordMale(r4, [x - 0.012, y, z], [-1, 0, 0], { ecrou: true }), d = raccordMale(r4, [x + 0.009, y, z], [1, 0, 0]); return { g, d }; };
  const k1 = tr(-2.758, 1.25, 0.5), k2 = tr(-1.342, 1.855, -0.5);
  pt('34', k1.g.objet, [-0.06, 0, 0]); pt('35', G(k1.d.objet, T(S.cyl(0.0062, 0.03, 'zinc', { axis: 'x', seg: 12 }), [-2.7565, 1.25, 0.5]), T(S.nut(0.019, 0.005, 'zinc', { axis: 'x' }), [-2.7638, 1.25, 0.5]), T(S.nut(0.019, 0.005, 'zinc', { axis: 'x' }), [-2.7522, 1.25, 0.5])), [0.06, 0, 0]); pt('34', G(k2.d.objet, T(S.cyl(0.006, 0.024, 'zinc', { axis: 'x', seg: 12 }), [-1.342, 1.855, -0.5])), [0.06, 0, 0]); pt('35', k2.g.objet, [-0.06, 0, 0]);
  const k1a = raccordMale(r4, k1.g.prise.p.toArray(), [-1, 0, 0]); pt('24', k1a.objet, [-0.08, 0, 0]);
  pt('15', boyau(h2.prise, k1.d.prise, r4, { via: [[-2.555, 1.6, 0.72], [-2.61, 1.4, 0.63], [-2.66, 1.26, 0.51]], mou: 1.0, circuit: circ1('commande1', 'té du réservoir', 'cloison de cabine') }), [0, 0.12, 0]);
  pt('15', boyau(k1a.prise, pa.prise, r4, { passe: [[-3.0, 1.475, -0.275], [-2.6, 1.46, -0.275]], via: [[-2.84, 1.27, 0.42], [-2.86, 1.33, 0.2], [-2.87, 1.38, -0.15], [-2.96, 1.46, -0.268], [-3.2, 1.475, -0.266], [-3.44, 1.485, -0.266], [-3.4945, 1.57, -0.2]], colliers: [[-2.96, 1.46, -0.268], [-3.2, 1.475, -0.266], [-3.44, 1.485, -0.266]], mou: 1.0, circuit: circ1('commande2', 'cloison de cabine', 'commande du poste') }), [-0.1, 0, 0.05]);
  pt('26', boyau(h1.prise, k2.g.prise, r4, { passe: [[-1.895, 1.65, 0.477]], via: [[-2.56, 1.82, 0.68], [-2.535, 1.86, 0.61], [-2.4, 1.86, 0.55], [-2.1, 1.82, 0.47], [-1.75, 1.85, 0.38], [-1.55, 1.9, 0.27], [-1.47, 1.945, 0], [-1.47, 1.93, -0.3], [-1.47, 1.85, -0.44], [-1.42, 1.85, -0.5]], colliers: [[-1.75, 1.85, 0.38], [-1.55, 1.9, 0.27], [-1.47, 1.945, 0], [-1.47, 1.93, -0.3]], mou: 1.0, circuit: circ1('commande3', 'té du réservoir', 'capot, côté gauche') }), [0, 0.05, 0.12]);
  // Commande extérieure : sur la tablette avant gauche du capot, sous l'étiquette 14 de la page 160
  const Bq = [-1.235, 1.812, -0.575], pb = raccordMale(r4, [Bq[0], Bq[1] + 0.075, Bq[2]], [0, 1, 0]); pt('21', pb.objet, [0, 0.08, 0]);
  add(T(G(commande()), Bq, [0, -PI / 2, 0]));
  pt('20', boyau(k2.d.prise, pb.prise, r4, { passe: [[-1.0, 1.972, -0.535]], via: [[-1.22, 1.88, -0.49], [-1.17, 1.95, -0.52], [-1.2, 1.985, -0.565]], mou: 1.0, circuit: circ1('commande4', 'capot, côté gauche', 'commande extérieure') }), [0.1, 0, 0]);
  // 43 attaches : sur les boyaux tenus, contre les tôles
  const L = [[-2.313, 1.25, 0.486], [-2.24, 1.64, 0.462], [-2.16, 1.94, 0.3], [-1.37, 1.45, 0.479], [-1.395, 1.935, 0.32], [-1.9, 1.945, -0.13], [-0.7, 1.4, -0.32], [-0.72, 1.42, 0.27], [-1.05, 1.12, 0.33], [-2.0, 0.964, 0.478]].map((p) => [p, r8]).concat([[-1.75, 1.85, 0.38], [-1.55, 1.9, 0.27], [-1.47, 1.945, 0], [-1.47, 1.93, -0.3], [-3.2, 1.475, -0.266]].map((p) => [p, r4]));
  const lien = (r) => modele(`lien${r}`, () => fondre(S.ring(r + 0.0014, r, 0.0046, E.noir, { axis: 'y', seg: 16 }), bloc(r, r + 0.0055, -0.0035, 0.0035, -0.0035, 0.0035, E.noir), T(S.box(0.012, 0.004, 0.0012, E.noir), [r + 0.008, 0, 0])));
 
  L.forEach(([p, r]) => {   // au point du boyau le plus proche de l'endroit voulu
    let m = null; for (const h of Object.values(suivis)) if (h.r === r) h.p.forEach((q, i) => { const e = q.distanceTo(V(p)); if (i && i < h.p.length - 1 && (!m || e < m.e)) m = { e, q, t: h.p[i + 1].clone().sub(h.p[i - 1]) }; });
    pt('43', poser(lien(r), m.q.toArray(), m.t.toArray()), [0, 0.06, 0]);
  });
  for (const [k, u] of [['refoulement', 0.35], ['refoulement', 0.75], ['b1', 0.35], ['b2', 0.3], ['b2', 0.7], ['b3', 0.55], ['b3', 0.85], ['commande1', 0.5], ['commande3', 0.35], ['commande3', 0.6]]) {
    const h = suivis[k], i = Math.max(1, Math.min(h.p.length - 2, Math.round(u * (h.p.length - 1)))); pt('43', poser(lien(h.r), h.p[i].toArray(), h.p[i + 1].clone().sub(h.p[i - 1]).toArray()), [0, 0.06, 0]);
  }
  return { view: { dir: [0.6, 0.55, 1] } };
}

export function P147(api) { api.part('1', sous(api, 'P149'), [0, 0, 0]); return { view: { dir: [0.6, 0.55, 1] } }; }

export function P151(api) {
  const { part } = api;
  // Équerre pliée à bout rond, fixée au mur (z = 0) ; tablette percée pour le passe-cloison
  const a = tx(conge([[0, -0.065, 0.012], [0.0065, -0.065, 0.0], [0.0065, 0.0335, 0.004], [0.085, 0.0335], [0.085, 0.04], [0.0, 0.04, 0.01]].map(([z, y, r]) => [z, y, r]), 0, 5), 0.04, 'red');
  part('2', fondre(a, T(S.cyl(0.02, 0.0065, 'red', { seg: 28 }), [0, 0.03675, 0.085])), [0, 0, 0]);
  part('4', fondre(S.lathe([[0.0062, 0.01], [0.0068, 0.0115], [0.0068, 0.048], [0, 0.048]], 'zinc', { seg: 16, pos: [0, 0, 0.065] }), ...[0.014, 0.018, 0.022, 0.026].map((y) => S.ring(0.0073, 0.006, 0.0014, 'zinc', { axis: 'y', seg: 14, pos: [0, y, 0.065] })), T(S.nut(0.019, 0.0065, 'zinc'), [0, 0.0298, 0.065]), T(S.nut(0.0205, 0.0095, 'zinc'), [0, 0.0445, 0.065])), [0, -0.09, 0]);
  part('3', fondre(S.lathe([[0.006, 0.046], [0.0092, 0.05], [0.0092, 0.064], [0.0085, 0.066]], 'zinc', { seg: 18, pos: [0, 0, 0.065] }), T(S.nut(0.0205, 0.012, 'zinc'), [0, 0.071, 0.065]), S.lathe([[0.0092, 0.077], [0.0092, 0.094], [0.0075, 0.098], [0.0062, 0.102]], 'zinc', { seg: 18, pos: [0, 0, 0.065] })), [0, 0.05, 0]);
  part('1', sous(api, 'P153', [0, 0.097, 0.065]), [0, 0.12, 0]);
  for (const y of [-0.012, -0.048]) {
    part('6', S.ring(0.0082, 0.0042, 0.0032, 'zinc', { axis: 'z', seg: 22, pos: [0, y, 0.0082] }), [0, 0, 0.06], { noLabel: y < -0.02 });
    part('5', T(fondre(T(S.nut(0.0127, 0.0052, 'zinc', { axis: 'z' }), [0, 0, 0.0126]), T(S.cyl(0.004, 0.024, 'zinc', { axis: 'z', seg: 14 }), [0, 0, 0])), [0, y, 0]), [0, 0, 0.11], { noLabel: y < -0.02 });
  }
  return { view: { dir: [-0.75, 0.55, 1] } };
}
export function P153(api) {
  const { part } = api;
  const corps = fondre(T(S.nut(0.0143, 0.012, 'steel'), [0, 0.011, 0]), S.lathe([[0, 0], [0.0062, 0], [0.0062, 0.006]], 'steel', { seg: 14 }), S.lathe([[0, 0.017], [0.0115, 0.017], [0.0115, 0.028], [0.0165, 0.029], [0.0165, 0.058], [0.0155, 0.06], [0, 0.06]], E.noir, { seg: 26 }), T(S.cyl(0.0045, 0.008, E.noir, { seg: 12 }), [-0.005, 0.062, -0.004]));
  const et = T(new THREE.Mesh(new THREE.CylinderGeometry(0.0167, 0.0167, 0.02, 20, 1, true, -1.2, 2.4), imprime('press-etiq', 0.04, 0.02, (g, W, H) => { g.fillStyle = '#17181a'; g.font = `700 ${H * 0.17}px Arial`; ['PRESSURE SWITCH', 'P/N 1016996', '24 V DC   N/O'].forEach((t, i) => g.fillText(t, W * 0.07, H * (0.26 + i * 0.27))); }).material), [0, 0.0435, 0]);
  const c1 = [[0.0055, 0.058, 0.003], [0.006, 0.12, 0.004], [0.03, 0.185, 0.006], [0.1, 0.198, 0.01], [0.2, 0.19, 0.016], [0.255, 0.16, 0.02], [0.262, 0.13, 0.02], [0.262, 0.104, 0.02]], c2 = [[0.0, 0.058, -0.006], [-0.002, 0.09, -0.006], [0.02, 0.135, -0.004], [0.075, 0.15, 0.0], [0.17, 0.145, 0.012], [0.232, 0.11, 0.02], [0.2405, 0.08, 0.02], [0.2405, 0.053, 0.02]];
  part('1', G(corps, et, tubeE(c1, 0.0027, E.cableN, { rc: 0.05, radial: 8 }), tubeE(c2, 0.0023, E.cableN, { rc: 0.04, radial: 8 }), ...[[c1, 0.0027], [c2, 0.0023]].flatMap(([c, r]) => [manchonFil(c[0], V(c[0]).sub(V(c[1])).toArray(), r), manchonFil(c.at(-1), V(c.at(-1)).sub(V(c.at(-2))).toArray(), r)])), [0, 0, 0]);
  const conn = (m, L) => fondre(S.lathe([[0, 0], [0.0088, 0], [0.0098, 0.003], [0.0098, 0.012], [0.0112, 0.013], [0.0112, 0.022], [0.0098, 0.023], [0.0092, 0.024], [0.0092, L - 0.03], [0.0112, L - 0.028], [0.0112, L - 0.018], [0.0095, L - 0.016], [0.0075, L - 0.004], [0.004, L], [0, L]], E[m], { seg: 22 }), ...Array.from({ length: 6 }, (_, i) => T(S.box(0.003, 0.009, 0.0035, E[m]), [0.0112 * Math.cos(i * 1.047), L - 0.023, 0.0112 * Math.sin(i * 1.047)], [0, -i * 1.047, 0])));
  part('2', G(T(conn('noir', 0.12), [0.262, -0.015, 0.02]), T(conn('blanc', 0.07), [0.2405, -0.018, 0.02]), T(S.ring(0.0245, 0.0215, 0.004, E.noir, { axis: 'y', seg: 20 }), [0.2512, 0.0, 0.02])), [0.1, 0, 0]);
  return { view: { dir: [0.3, 0.3, 1] } };
}
