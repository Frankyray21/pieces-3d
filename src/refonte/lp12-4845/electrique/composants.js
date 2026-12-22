// P079 : composants électriques 628-3101 (page sans dessin : pièces d'après leurs désignations et le schéma 628-3095).
// Repère de la machine. Le klaxon est au bout cabine et l'alarme de recul au bout foreuse, comme sur le faisceau (P026, P027).
import { S, G, T, fondre, tz, tx, bloc, conge, rr, tuyau, PI, E, V, circ, collier, tubeE, poser, modele, tourne, ty, texte, matE, vis, soud, axe, gaine, cosse, morceau, tubeGeo, THREE } from './rep.js';
import { ATTACHES } from './faisceau.js';
import { cleDe } from '../roulage/acheminement.js';
import { poseFlanc } from '../chassis/arriere.js';
import { PHARE_AV, FEU_AV } from './faisceau.js';
import { batteries, BAT } from './batteries.js';

/** Phare DEL : boîtier d'aluminium à ailettes, neuf puces, étrier ; face vers +Z. */
const phare = () => modele('phare', () => {
  const o = [tz(rr(0.112, 0.112, 0.014, 4), 0.03, E.noir, { z: 0, bevel: 0.002 }), tz(rr(0.104, 0.104, 0.011, 4), 0.003, E.trou, { z: 0.0155 })];
  for (let i = 0; i < 7; i++) o.push(tz(rr(0.1 - i * 0.004, 0.1 - i * 0.004, 0.012, 1), 0.0032, E.noir, { z: -0.019 - i * 0.0062 }), ...(i ? [] : [T(S.cyl(0.042, 0.042, E.noir, { axis: 'z', seg: 24 }), [0, 0, -0.036])]));
  for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) o.push(T(S.lathe([[0.0145, 0.002], [0.0125, 0.001], [0.004, -0.004], [0, -0.004]], 'chrome', { axis: 'z', seg: 9 }), [x * 0.031, y * 0.031, 0.0165]), T(S.lathe([[0.0042, -0.004], [0.004, -0.001], [0, 0.0005]], E.led, { axis: 'z', seg: 7 }), [x * 0.031, y * 0.031, 0.0165]));
  o.push(tz(rr(0.1, 0.1, 0.01, 3), 0.0008, 'glass', { z: 0.0192 }));
  for (const s of [-1, 1]) { o.push(bloc(s * 0.0575 - 0.0015, s * 0.0575 + 0.0015, -0.066, 0.008, -0.03, -0.008, 'black'), T(S.nut(0.012, 0.007, 'zinc', { axis: 'x' }), [s * 0.0625, 0, -0.019])); }
  o.push(bloc(-0.059, 0.059, -0.068, -0.065, -0.032, -0.006, 'black'), T(S.nut(0.016, 0.008, 'zinc'), [0, -0.0605, -0.019]));
  return fondre(...o);
});
/** Feu de gabarit rouge à DEL, face vers +Z. */
const feu = () => modele('feu', () => fondre(tz(rr(0.072, 0.03, 0.013, 3), 0.01, 'rubber', { z: -0.004 }), T(tz(rr(0.058, 0.019, 0.009, 3), 0.012, E.lentilleR, { z: 0.004, bevel: 0.003 }), [0, 0, 0]), ...[-1, 0, 1].map((i) => T(S.cyl(0.0032, 0.0012, E.led, { axis: 'z', seg: 10 }), [i * 0.016, 0, 0.0093])), T(S.cyl(0.004, 0.02, 'rubber', { axis: 'z', seg: 10 }), [0, 0, -0.018])));
export const capuchonBorne = (m, r = 0.0085) => modele(`cap${m}${r}`, () => fondre(S.lathe([[0.019, -0.014], [0.019, 0.004], [0.0165, 0.013], [0.009, 0.017], [0, 0.0175]], E[m], { seg: 22 }), T(S.lathe([[0.014, 0], [0.014, 0.02], [0.0118, 0.034], [r + 0.001, 0.036], [r, 0.036]], E[m], { axis: 'x', seg: 18 }), [0.004, -0.003, 0])));

export function P079(api, { machine = false } = {}) {
  const { part } = api, etq = (ref) => { const k = (etq[ref] = (etq[ref] || 0) + 1); return { noLabel: k > 1 }; }, pose = (ref, o, e) => part(ref, G(o), e, etq(ref));
  // 13 phares, 18 feux de gabarit : bout foreuse (+X) puis bout cabine
  // Bout foreuse : les phares dans les deux fenêtres centrales du pare-chocs, sur leur tôle double 626-9423 (dessin 628-2450).
  for (const s of [-1, 1]) pose('13', T(phare(), [...PHARE_AV, s * 0.11], [0, PI / 2, 0]), [0.3, 0, 0]);
  for (const s of [-1, 1]) pose('13', T(phare(), [-3.803, 1.29, s * 0.42], [0, -PI / 2, 0]), [-0.3, 0, 0]);
  for (const s of [-1, 1]) pose('18', T(feu(), [FEU_AV[0], FEU_AV[1], s * FEU_AV[2]], [0, PI / 2, 0]), [0.3, 0, 0]);
  for (const s of [-1, 1]) pose('18', T(feu(), [-3.812, 1.29, s * 0.24], [0, -PI / 2, 0]), [-0.3, 0, 0]);
  // 7 klaxon à vibreur 24 V (disque et pavillon), sous le bout cabine
  pose('7', T(fondre(S.lathe([[0, -0.03], [0.02, -0.03], [0.022, -0.026], [0.03, -0.022], [0.044, -0.012], [0.048, -0.008], [0.048, -0.002], [0.044, 0.002], [0.03, 0.003], [0.03, 0.007], [0.0, 0.008]], 'black', { axis: 'x', seg: 36 }), ...Array.from({ length: 6 }, (_, i) => T(S.cyl(0.0026, 0.012, 'zinc', { axis: 'x', seg: 10 }), [-0.005, 0.0425 * Math.cos(i * PI / 3), 0.0425 * Math.sin(i * PI / 3)])), T(S.nut(0.013, 0.007, 'zinc', { axis: 'x' }), [0.0115, 0, 0]), bloc(0.0135, 0.0165, -0.01, 0.062, -0.0095, 0.0095, 'zinc'), bloc(0.0, 0.0165, 0.059, 0.062, -0.0095, 0.0095, 'zinc'), T(S.cyl(0.004, 0.014, 'zinc', { seg: 10 }), [0.006, 0.0645, 0]), T(S.nut(0.0125, 0.005, 'zinc'), [0.006, 0.0565, 0]), bloc(0.004, 0.0185, -0.033, -0.02, 0.012, 0.03, E.noir, 0.002)), [-3.8015, 0.491, 0.43]), [0, -0.2, 0.2]);
  // 8 alarme de recul, contre la face intérieure du longeron, bout foreuse
  pose('8', T(fondre(tz(conge([[-0.065, -0.046], [0.065, -0.046], [0.065, 0.046], [-0.065, 0.046]], 0.012, 4), 0.066, E.noir, { z: 0.037, bevel: 0.004 }), tz(rr(0.156, 0.03, 0.006), 0.004, 'zinc', { z: 0.002, trous: [circ(0.0042, -0.07, 0, 14), circ(0.0042, 0.07, 0, 14)] }), ...[-1, 1].map((s) => T(S.nut(0.0125, 0.0055, 'zinc', { axis: 'z' }), [s * 0.07, 0, 0.0068])), ...Array.from({ length: 5 }, (_, i) => S.ring(0.0068 + i * 0.0068, 0.0042 + i * 0.0068, 0.004, E.trou, { axis: 'z', seg: 24, pos: [-0.02, 0, 0.0715] })), ...[-1, 1].map((s) => T(S.nut(0.008, 0.004, 'zinc', { axis: 'z' }), [0.045, s * 0.02, 0.0735]))), [3.42, 0.695, -0.468]), [0, 0.25, 0]);
  // 20 support, 19 gyrophare ambre
  const x0 = -2.54, xs = -2.405, zs = 0.862;
  pose('20', fondre(ty(conge([[x0, zs - 0.065], [xs + 0.06, zs - 0.065, 0.02], [xs + 0.06, zs + 0.065, 0.02], [x0, zs + 0.065]], 0, 4), 0.006, 'red', { y: 2.043 }), bloc(x0, x0 + 0.006, 1.93, 2.045, zs - 0.065, zs + 0.065, 'red'), tz([[x0 + 0.006, 1.95], [xs + 0.02, 2.04], [x0 + 0.006, 2.04]], 0.005, 'red', { z: zs - 0.045 }), tz([[x0 + 0.006, 1.95], [xs + 0.02, 2.04], [x0 + 0.006, 2.04]], 0.005, 'red', { z: zs + 0.045 }), soud([[x0 + 0.008, 2.038, zs - 0.06], [x0 + 0.008, 2.038, zs + 0.06]], 0.006, 'red')), [0, 0.1, 0]);
  pose('19', T(G(fondre(tourne([[0, 0], [0.064, 0], [0.066, 0.004], [0.066, 0.022], [0.06, 0.027], [0.056, 0.027]], E.noir, 'y', null, 36), tourne([[0.055, 0.026], [0.0555, 0.03], [0.054, 0.09], [0.05, 0.116], [0.04, 0.13], [0.022, 0.136], [0, 0.137]], E.lentilleA, 'y', null, 36), ...Array.from({ length: 9 }, (_, i) => S.ring(0.0562, 0.0535, 0.0018, E.lentilleA, { axis: 'y', seg: 36, pos: [0, 0.036 + i * 0.0072, 0] })), ...[0, 1, 2].map((i) => T(S.cyl(0.0032, 0.014, 'zinc', { seg: 10 }), [0.058 * Math.cos(i * 2.09), -0.004, 0.058 * Math.sin(i * 2.09)]))), tuyau([[0, 0.002, 0], [0, -0.03, 0], [-0.02, -0.08, 0], [-0.045, -0.098, -0.004]], 0.0035, E.cableN, { rc: 0.02, radial: 7 })), [xs, 2.046, zs]), [0, 0.3, 0]);
  // 3 batteries, 4, 16, 17 capuchons ; 6 coupe-batterie ; 5 et 9 câbles de démarrage sous gaine
  const flanc = poseFlanc(-1);   // le coffre des batteries suit le biais du flanc gauche
  if (!machine) batteries().forEach((b) => { const g = G(b); flanc.decompose(g.position, g.quaternion, g.scale); pose('3', G(g), [0, -0.25, 0]); });
  const [A, B2] = BAT, bo = (b, s) => V(b.borne(s)).applyMatrix4(flanc).toArray();
  const pA = bo(A, 1), nA = bo(A, -1), pB = bo(B2, 1), nB = bo(B2, -1), sec = [-0.702, 1.46, -0.78];
  // sectionneur : embase, clé rouge vers l'avant du coffre, deux goujons arrière, équerre sous le capot
  pose('6', T(G(fondre(tourne([[0, -0.03], [0.03, -0.03], [0.034, -0.026], [0.034, 0.0], [0.03, 0.004], [0, 0.004]], E.noir, 'x', null, 30), T(tz(rr(0.098, 0.12, 0.012, 4), 0.003, 'black', { trous: [circ(0.0055, -0.036, 0.045, 12), circ(0.0055, 0.036, -0.045, 12)] }), [0.006, 0, 0], [0, PI / 2, 0]), bloc(0.0045, 0.0075, 0.055, 0.102, -0.049, 0.049, 'black'), S.lathe([[0.02, 0.007], [0.02, 0.012], [0.011, 0.016], [0.011, 0.03], [0, 0.03]], E.rougeP, { axis: 'x', seg: 22 }), bloc(0.022, 0.04, -0.005, 0.005, -0.032, 0.032, E.rougeP, 0.004), ...[-1, 1].flatMap((s) => [T(S.cyl(0.0048, 0.026, 'copper', { axis: 'x', seg: 12 }), [-0.04, 0, s * 0.016]), T(S.nut(0.0143, 0.006, 'brass', { axis: 'x' }), [-0.039, 0, s * 0.016])]))), sec), [0.1, 0.2, 0]);
  // Câbles 5 : une cosse sertie à chaque bout, sur la borne ; axes calculés dans la machine complète (roulage/calcul-traces.mjs).
  const rc = 0.0078, haut = [0, 1, 0], arr = [-1, 0, 0], y5 = -0.0125;
  const cable = (A, B, m, ref, passe) => { const p = axe(A.bout, B.bout, 0.0127, { groupe: 'electrique', ref: `P079/${ref}`, sol: false, mou: 1.02, passe }), o = gaine(p, rc, E[m], { radial: 8, pas: 3.4 }); o.userData.trace = A.objet.userData.de = B.objet.userData.de = cleDe(A.bout, B.bout, 0.0127); return { p, objet: G(o, A.objet, B.objet) }; };
  const surBat = (q, d, m) => cosse([q[0], q[1] + y5, q[2]], haut, d, rc, 0.0048, E[m]), ecrouB = (q) => T(S.nut(0.0143, 0.0075, 'brass'), [q[0], q[1] - 0.006, q[2]]);
  const DEM = [-1.54, 1.516, 0.262], MASSE = [-0.42, 1.155, -0.4855], um = [0.156, 0, -0.988], SB = [-0.7455, 1.46];
  const k1 = cable(surBat(pA, arr, 'cableR'), cosse([SB[0], SB[1], -0.796], arr, [0, -1, 0], rc, 0.005, E.cableR), 'cableR', 'positif');
  const k2 = cable(cosse([SB[0], SB[1], -0.764], arr, [0, -1, 0], rc, 0.005, E.cableR), cosse([-1.5, DEM[1], DEM[2]], arr, [0, -0.5, 0.87], rc, 0.0046, E.cableR), 'cableR', 'démarreur');
  const nega = cable(surBat(nB, [1, 0, 0], 'cableN'), cosse(MASSE, um, [1, 0, 0], rc, 0.0054), 'cableN', 'masse');
  const s1 = surBat(nA, [1, 0, 0], 'cableN'), s2 = surBat(pB, arr, 'cableN');
  const serre = (x, y, z, d) => poser(T(S.nut(0.0143, 0.006, 'brass'), [0, 0.0045, 0]), [x, y, z], d);
  pose('5', G(k1.objet, k2.objet, nega.objet, s1.objet, s2.objet, gaine([s1.bout.p, s1.bout.p.clone().lerp(s2.bout.p, 0.5), s2.bout.p], rc, E.cableN, { radial: 8 }),
    fondre(...[pA, nA, pB, nB].map(ecrouB), serre(SB[0] - 0.001, SB[1], -0.796, arr), serre(SB[0] - 0.001, SB[1], -0.764, arr), serre(-1.504, DEM[1], DEM[2], arr), poser(fondre(T(S.nut(0.019, 0.009, 'zinc'), [0, 0.0065, 0]), T(S.cyl(0.0052, 0.044, 'zinc', { seg: 10 }), [0, -0.006, 0]), T(S.nut(0.019, 0.009, 'zinc'), [0, -0.0225, 0])), MASSE, um))), [0, 0.12, 0]);
  // 9 gaine fendue 1 po : du coupe-batterie au démarreur, et sur la montée du câble positif
  const suit = (...o) => { const g = G(...o); g.userData.suit = true; return g; };   // recalé sur les tracés : hors du calcul
  const gaineP = (p, a, b) => { const l = morceau(p, a, b), o = new THREE.Mesh(tubeGeo(l, 0.0127, 10, 0.0055), E.anneaux); o.userData.noEdges = true; return o; };
  pose('9', suit(gaineP(k2.p, 0.06, 0.93), gaineP(k1.p, 0.2, 0.8)), [0, 0.2, 0]);
  /** Capuchon posé sur sa borne, manche vers le câble. */
  const cap = (ref, p, m, u, d) => { const o = G(capuchonBorne(m)), U = V(u), D = V(d).addScaledVector(U, -V(d).dot(U)).normalize(); new THREE.Matrix4().makeBasis(D, U, new THREE.Vector3().crossVectors(D, U)).decompose(o.position, o.quaternion, o.scale); o.position.set(...p); pose(ref, o, [0, 0.18, 0]); };
  cap('17', pA, 'cableR', haut, arr); cap('16', nA, 'cableN', haut, [1, 0, 0]); cap('17', pB, 'cableR', haut, arr); cap('16', nB, 'cableN', haut, [1, 0, 0]);
  cap('17', [-1.517, DEM[1], DEM[2]], 'cableR', arr, [0, -0.5, 0.87]);
  // 4 cache de protection au-dessus des bornes
  const y4 = 1.262; pose('4', fondre(bloc(-0.806, -0.374, y4, y4 + 0.003, -0.655, -0.47, E.cableR), bloc(-0.806, -0.374, y4 - 0.05, y4 + 0.003, -0.4725, -0.4695, E.cableR), ...[-0.72, -0.46].map((x) => T(S.box(0.05, 0.0012, 0.02, E.trou), [x, y4 + 0.0033, -0.56]))), [0, 0.3, 0.05]);
  // 1 capteurs de pression M1, M2 ; 14 gaine fendue ; 2 sonde de température et sa gaine 15
  const capteur = () => modele('capteurP', () => fondre(S.lathe([[0, -0.0], [0.0055, 0], [0.0055, 0.01], [0.0065, 0.012]], 'zinc', { seg: 14 }), T(S.nut(0.022, 0.009, 'zinc'), [0, 0.0145, 0]), S.lathe([[0.0098, 0.019], [0.0098, 0.043], [0.0085, 0.046], [0.0085, 0.049], [0, 0.049]], 'inox', { seg: 20 }), bloc(-0.0105, 0.0105, 0.048, 0.07, -0.0098, 0.0098, E.noir, 0.002)));
  for (const [x, s] of [[-0.88, -1], [-0.94, 1]]) { const d = V([0, 0.55, s * 0.835]).normalize(), c = V([x, 1.487, s * 0.164]).addScaledVector(d, -0.088); pose('1', poser(capteur(), c.toArray(), d.toArray()), [0, 0.2, s * 0.2]); }
  pose('14', G(tubeE([[-0.94, 1.556, 0.262], [-0.955, 1.585, 0.22], [-0.99, 1.59, 0.12], [-0.995, 1.59, -0.02]], 0.0085, E.anneaux, { rc: 0.03, radial: 10, anneau: 0.0045 })), [0, 0.2, 0]);
  const ts = [-1.92, 1.881, -0.06]; pose('2', T(fondre(S.lathe([[0, -0.012], [0.006, -0.012], [0.0065, 0]], 'brass', { seg: 14 }), T(S.nut(0.019, 0.008, 'brass'), [0, 0.004, 0]), S.lathe([[0.0075, 0.008], [0.0075, 0.018], [0.006, 0.02], [0, 0.02]], 'brass', { seg: 16 }), S.lathe([[0.0048, 0.02], [0.0048, 0.034], [0.003, 0.036], [0, 0.036]], E.noir, { seg: 12 })), ts), [0, 0.2, 0]);
  pose('15', tubeE([[ts[0], ts[1] + 0.034, ts[2]], [ts[0] + 0.005, ts[1] + 0.055, ts[2] - 0.005], [ts[0] + 0.05, 1.92, -0.12], [ts[0] + 0.09, 1.83, -0.2], [ts[0] + 0.16, 1.785, -0.232]], 0.004, E.anneaux, { rc: 0.03, radial: 8, anneau: 0.003 }), [0, 0.22, 0]);
  // 21 doigt de gant, 22 raccord 8-12, 23 transmetteur de température (réservoir d'huile)
  const zt = 0.815; pose('22', T(fondre(T(S.nut(0.0318, 0.013, 'zinc', { axis: 'z' }), [0, 0, 0.0075]), T(S.cyl(0.0125, 0.012, 'zinc', { axis: 'z', seg: 20 }), [0, 0, 0.018]), T(S.cyl(0.013, 0.014, 'zinc', { axis: 'z', seg: 18 }), [0, 0, -0.004])), [-0.34, 0.6705, zt]), [0, 0, 0.12]);
  pose('21', T(fondre(T(S.cyl(0.0055, 0.09, 'inox', { axis: 'z', seg: 14 }), [0, 0, -0.03]), T(S.nut(0.024, 0.014, 'inox', { axis: 'z' }), [0, 0, 0.031]), T(S.cyl(0.0095, 0.04, 'inox', { axis: 'z', seg: 16 }), [0, 0, 0.055])), [-0.34, 0.6705, zt]), [0, 0, 0.25]);
  pose('23', T(fondre(tourne([[0, 0], [0.0285, 0], [0.031, 0.004], [0.031, 0.03], [0.033, 0.032], [0.033, 0.044], [0.029, 0.05], [0, 0.051]], 'castAlu', 'z', [0, 0, 0], 30), T(S.nut(0.03, 0.026, 'castAlu', { axis: 'x' }), [-0.036, 0.0, 0.016]), T(S.cyl(0.0125, 0.012, 'castAlu', { axis: 'z', seg: 18 }), [0, 0, -0.005]), bloc(-0.005, 0.005, 0.03, 0.036, 0.006, 0.04, 'castAlu'), ...[0, 1, 2, 3].map((i) => T(S.cyl(0.0026, 0.002, 'zinc', { axis: 'z', seg: 8 }), [0.024 * Math.cos(i * PI / 2 + 0.78), 0.024 * Math.sin(i * PI / 2 + 0.78), 0.0515]))), [-0.34, 0.6705 + 0.0345, zt + 0.124]), [0, 0, 0.4]);
  // 10, 11, 12 colliers : câbles de démarrage et faisceau, vissés aux tôles
  // au point u (0 à 1) du câble c, vers la tôle voisine n ; recalés sur les tracés
  const surCable = (ref, c, u, n, r = 0.0129) => { const [a, b] = morceau(c, u - 0.02, u + 0.02, 1), o = G(collier(morceau(c, u, 1, 1)[0].toArray(), b.clone().sub(a).toArray(), n, r)); o.userData.suit = true; pose(ref, o, [0, 0.1, 0]); };
  surCable('10', k2.p, 0.32, [0, -0.632, 0.775]); surCable('10', k2.p, 0.4, [-0.914, -0.395, -0.094]); surCable('10', k1.p, 0.46, [-1, 0, 0]);
  surCable('11', nega.p, 0.93, [-0.156, 0, 0.988], 0.0079); surCable('11', nega.p, 0.87, [-0.156, 0, 0.988], 0.0079); surCable('11', k1.p, 0.55, [-1, 0, 0]); surCable('11', k1.p, 0.64, [0, -0.29, -0.957]); surCable('11', k1.p, 0.28, [0.434, -0.874, 0.218]);
  ATTACHES().forEach(([p, d, n, r]) => pose('12', collier(p, d, n, r), [n[0] * -0.1, n[1] * -0.1, n[2] * -0.1]));
  return { view: { dir: [0.7, 0.75, 1] } };
}
