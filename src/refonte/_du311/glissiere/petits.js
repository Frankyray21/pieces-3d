// Lasers d'alignement (P180, P182 = P182, P184), caméra de route P186, clapet P200, bloc Accrafeed P202 et P204 (roues).
import { PO, PI, rr, texte, pliage, poser, prisesDe } from '../outils.js';
import { F, ecr6, cube, S, G, T, V, bague, disque, tourne, cylE, tuyau, pr, droit, coude90, bouchon, cartouche, geoVis, geoRond, geoEcrou, poses, M, tz, tx, ty, tole, bloc } from './commun.js';
import { gaine } from '../../_commun/raccords.js';

// ---------------------------------------------------------------- laser : corps de 1/2 po, faisceau selon +X (origine : face avant)
export function laser(api, { ensemble = false } = {}) {
  const p = api.part, n = (x) => T(ecr6(0.0172, 0.004, 'zinc', { axis: 'x' }), [x, 0, 0]);
  p('1', F(cylE('x', -0.034, -0.0025, 0.0055, 0, 0, 'black', 24), cylE('x', -0.0025, 0, 0.0045, 0, 0, 'black', 20), cylE('x', -0.0004, 0.0004, 0.0022, 0, 0, 'red', 12), n(-0.0045), n(-0.0165),
    [-0.007, -0.0138].map((x) => T(S.gear(0.0082, 0.0094, 16, 0.0008, 'steel', { axis: 'x', hole: 0.0057 }), [x, 0, 0])), cylE('x', -0.043, -0.034, 0.0026, 0, 0, 'black', 12)), [0.05, 0, 0]);
  if (ensemble) return { view: { prises: {} } };
  const c = [[-0.042, 0, 0], [-0.09, -0.003, 0.004], [-0.15, -0.012, -0.004], [-0.2, -0.004, 0], [-0.245, 0, 0]];
  const cable = gaine(c, 0.0021, 'black', { radial: 8 }); // câble du laser, livré avec lui
  api.add(cable);
  p('5', F(tourne([[0.0023, -0.262], [0.0072, -0.262], [0.0074, -0.258], [0.0032, -0.244], [0.003, -0.228], [0.0023, -0.228], [0.0023, -0.262]], 'rubber', 'x', undefined, 18)), [0, 0.04, 0]);
  p('2', F(bloc(-0.284, -0.263, -0.0062, 0.0062, -0.0085, 0.0085, 'grey', 0.002), bague(0.0078, 0.004, -0.2675, -0.2635, 'rubber', 'x', [0, 0, 0], 18), bloc(-0.304, -0.284, -0.0078, 0.0078, -0.0105, 0.0105, 'grey', 0.0025), bloc(-0.301, -0.288, 0.0078, 0.0095, -0.003, 0.003, 'grey', 0.001), bloc(-0.3045, -0.3035, -0.005, 0.005, -0.0075, 0.0075, 'black')), [-0.03, 0, 0]);
  p('3', F(bloc(-0.31, -0.3045, -0.0038, 0.0038, -0.006, 0.006, 'orange', 0.001)), [-0.09, 0, 0]);
  for (const [i, z] of [-0.0038, 0.0038].entries()) p('4', F(cylE('x', -0.3, -0.282, 0.0013, 0, z, 'brass', 10), cylE('x', -0.282, -0.274, 0.0018, 0, z, 'brass', 10)), [-0.02, 0.05, z * 4], { noLabel: i > 0 });
  return { view: { dir: [0.4, 0.5, 0.8], prises: {} } };
}
/** P180 : les deux platines rondes à fentes, faisceau vers l'extérieur (±Z). ecart : demi-distance entre les faces d'appui. */
export const lasers = (idLaser) => (api, { ensemble = false, ecart = 0.13 } = {}) => {
  const f = []; const n = 9;
  for (const a0 of [90, 210, 330]) { const o = []; for (let i = 0; i <= n; i++) { const a = ((a0 - 27 + (54 * i) / n) * PI) / 180; o.push([Math.cos(a) * 0.0535, Math.sin(a) * 0.0535]); } for (let i = n; i >= 0; i--) { const a = ((a0 - 27 + (54 * i) / n) * PI) / 180; o.push([Math.cos(a) * 0.0425, Math.sin(a) * 0.0425]); } f.push(o); }
  const cz = Array.from({ length: 40 }, (_, i) => [Math.cos((i / 40) * 2 * PI) * 0.0635, Math.sin((i / 40) * 2 * PI) * 0.0635]);
  const pet = [30, 150, 270].map((a) => [Math.cos((a * PI) / 180) * 0.042, Math.sin((a * PI) / 180) * 0.042, 0.0034]);
  const B = [], pl = tz(cz, 0.0095, 'zinc', { trous: [...f, ...pet, [0, 0, 0.0058]] });
  for (const [i, s] of [1, -1].entries()) {
    api.part('1', T(F(pl), [0, 0, s * (ecart + 0.0048)]), [0, 0, s * 0.05], { noLabel: i > 0 });
    api.part('2', poser(api, idLaser, [0, 0, s * (ecart + 0.0195)], [0, -s * PI / 2, 0], { ensemble }), [0, 0, s * 0.2], { noLabel: i > 0 });
    for (const a of [105, 225, 345]) B.push([[Math.cos((a * PI) / 180) * 0.048, Math.sin((a * PI) / 180) * 0.048, s * (ecart + 0.0095)], [0, 0, s]]);
  }
  poses(api, '4', geoRond(0.0095, 0.0016, 1.15), 'zinc', B, 0.1, { leger: ensemble }); poses(api, '3', geoVis(0.0095, 0.0254), 'zinc', B, 0.15, { leger: ensemble, recul: 0.0016 });
  return { view: { dir: [0.5, 0.3, 0.8], prises: {} } };
};

// ---------------------------------------------------------------- P186 : caméra de route, regard vers +X ; origine : dessus du support
export function P186(api, { ensemble = false } = {}) {
  const p = api.part, R = M.rouge, w = 0.104, h = 0.116, x0 = -0.078, x1 = 0.02, y0 = 0.001, yc = 0.062;
  const cadre = rr(w, h, 0.01, 4);
  const trouL = [[x1 - 0.062 + 0.012, yc, 0.024]];
  // Boîtier : tube carré ouvert devant, flanc percé, deux goujons derrière
  const flancs = [1, -1].map((s) => tz([[x0, y0 + 0.008], [x1, y0 + 0.008], [x1, y0 + h - 0.008], [x0, y0 + h - 0.008]], 0.004, R, { z: s * (w / 2 - 0.002), trous: trouL }));
  const dessus = [y0 + 0.002, y0 + h - 0.002].map((y, i) => ty([[x0, -w / 2 + 0.008], [x1, -w / 2 + 0.008], [x1, w / 2 - 0.008], [x0, w / 2 - 0.008]], 0.004, R, { y, trous: i ? [[-0.02, 0.02, 0.004], [-0.045, -0.01, 0.004]] : [[-0.02, 0, 0.0085]] }));
  const coins = []; for (const [sy, cy] of [[1, y0 + h - 0.008], [-1, y0 + 0.008]]) for (const sz of [1, -1]) { const a = [], n = 5; for (let i = 0; i <= n; i++) { const t = (i / n) * PI / 2; a.push([sz * (w / 2 - 0.008 + 0.008 * Math.cos(t)), cy + sy * 0.008 * Math.sin(t)]); } for (let i = n; i >= 0; i--) { const t = (i / n) * PI / 2; a.push([sz * (w / 2 - 0.008 + 0.004 * Math.cos(t)), cy + sy * 0.004 * Math.sin(t)]); } coins.push(tx(a, x1 - x0, R, { x: (x0 + x1) / 2 })); }
  const goujons = [[0.1, -0.04], [0.02, 0.04]].map(([y, z]) => cylE('x', x0 - 0.02, x0 + 0.004, 0.0039, y, z, 'zinc', 14));
  p('5', F(flancs, dessus, coins, goujons), [0, 0.16, 0]);
  p('4', F(tx(rr(w, h, 0.01, 4).map(([z, y]) => [z, y + y0 + h / 2]), 0.004, R, { x: x0 - 0.0025, trous: [[-0.04, 0.1, 0.0045], [0.04, 0.02, 0.0045]] })), [-0.16, 0.16, 0]);
  // Caméra : corps à visière, volet, verre, trois DEL ; étrier
  const cam = [tx(rr(0.078, 0.052, 0.012, 4).map(([z, y]) => [z, y + yc]), 0.048, 'black', { x: -0.026 }), tx(rr(0.066, 0.04, 0.006, 3).map(([z, y]) => [z, y + yc]), 0.004, 'darkSteel', { x: -0.001 }), tx(rr(0.04, 0.026, 0.003, 3).map(([z, y]) => [z - 0.004, y + yc]), 0.003, 'black', { x: 0.0025 }), bague(0.0065, 0.004, 0.003, 0.0055, 'darkSteel', 'x', [0, yc, -0.004], 20), disque(0.0042, 0.003, 0.0045, 'glass', 'x', [0, yc, -0.004], 18),
    [-0.008, 0, 0.008].map((k) => disque(0.0014, 0.004, 0.0048, 'red', 'x', [0, yc + k, 0.012], 8)), ty([[-0.05, -0.042], [0.012, -0.036], [0.012, 0.036], [-0.05, 0.042]], 0.0025, 'black', { y: yc + 0.0275 }),
    [1, -1].map((s) => F(tz([[-0.036, yc - 0.045], [-0.016, yc - 0.045], [-0.012, yc], [-0.026, yc + 0.014], [-0.04, yc]], 0.003, 'black', { z: s * 0.0425 }), bague(0.013, 0.005, s > 0 ? 0.044 : -0.047, s > 0 ? 0.047 : -0.044, 'darkSteel', 'z', [-0.026, yc, 0], 20))), bloc(-0.036, -0.016, yc - 0.0465, yc - 0.0435, -0.0435, 0.0435, 'black')];
  p('1', F(cam), [0.18, 0.16, 0]);
  // Faisceau de 60 pi : le départ sort du presse-étoupe arrière et reste lové derrière la plaque
  const cable = []; for (let i = 0; i <= 70; i++) { const a = (i / 70) * 2 * PI * 3.4 + PI / 2, r = 0.052 + 0.0004 * i / 7; cable.push([-0.115 - 0.009 * Math.sin(i * 0.7) - 0.006 * (i / 70), yc - 0.02 + Math.sin(a) * r, Math.cos(a) * r]); }
  if (!ensemble) p('2', F(gaine([[-0.05, yc, 0], [-0.075, yc, 0], [-0.1, yc + 0.012, 0], ...cable], 0.0032, 'black', { radial: 7, pas: 3.2 }), cylE('x', -0.066, -0.05, 0.006, yc, 0, 'black', 14)), [-0.1, 0, 0.18]);
  else p('2', F(gaine([[-0.05, yc, 0], [-0.09, yc, 0]], 0.0032, 'black', { radial: 6 })), [0, 0, 0]);
  // Support : pli en équerre, joues et semelle inclinée à 45°
  const L = 0.155, H = 0.15, e = 0.006;
  p('3', F(ty([[-0.115, -w / 2], [0.04, -w / 2], [0.04, w / 2], [-0.115, w / 2]], e, R, { y: -e / 2, trous: [[-0.02, 0, 0.0045]] }), tx([[-w / 2, -H], [w / 2, -H], [w / 2, -0.001], [-w / 2, -0.001]], e, R, { x: 0.037 }),
    [1, -1].map((s) => tz([[-0.112, -0.004], [0.036, -0.004], [0.036, -H + 0.004]], e, R, { z: s * (w / 2 - e / 2) })), T(cube(Math.hypot(L, H) + 0.004, e, w, R, { r: 0.001 }), [-0.038, -H / 2 - 0.002, 0], [0, 0, -Math.atan2(H, L)]), S.weld([[-0.112, -0.006, w / 2], [0.034, -H, w / 2]], 0.005, R)), [0, -0.05, 0]);
  const V1 = [[[-0.02, 0.0053, 0], [0, 1, 0]]], n = V([H, L, 0]).normalize().toArray();
  const V2 = [0.026, -0.026].map((z) => [[-0.045, -0.071, z], n]), V3 = [[0.1, -0.04], [0.02, 0.04]].map(([y, z]) => [[x0 - 0.0046, y, z], [-1, 0, 0]]);
  poses(api, '8', geoRond(0.0079), 'zinc', [...V1, ...V2, ...V3], 0.06, { leger: ensemble });
  poses(api, '6', geoVis(0.0079, 0.0127), 'zinc', V1, 0.1, { leger: ensemble, recul: 0.0013 }); poses(api, '7', geoVis(0.0079, 0.019), 'zinc', V2, 0.1, { leger: ensemble, recul: 0.0013 }); poses(api, '9', geoEcrou(0.0079, 0.0068), 'zinc', V3, 0.1, { leger: ensemble, recul: 0.0013 });
  return { view: { dir: [0.8, 0.35, 0.5], prises: {} } };
}

// ---------------------------------------------------------------- P200 : double clapet de retenue ; origine : dessous, au centre
export function P200(api, { ensemble = false } = {}) {
  // Isométrie de la feuille : 1/4 NPT et vis de 5/16 donnent un bloc de 97 × 57 × 98 mm (X × Y × Z)
  const p = api.part, a = 0.045, b = 0.042, h = 0.052, q = 0.0062;
  const eti = (mot, z) => T(texte(mot, 0.052, 0.012, { fond: '#a9abab', encre: '#77797a', cadre: false }), [0.004, h + 0.0012, z], [-PI / 2, 0, 0]);
  p('1', G(F(bloc(-a, a, 0, h, -b, b, 'castAlu', 0.004), ty(rr(a * 2 - 0.018, b * 2 - 0.018, 0.004, 3), 0.002, 'castAlu', { y: h }), [1, -1].map((s) => F(bague(0.0155, 0.004, s > 0 ? b - 0.001 : -b - 0.001, s > 0 ? b + 0.001 : -b + 0.001, 'steel', 'z', [-0.012, h * 0.47, 0], 30), T(ecr6(0.025, 0.006, 'zinc', { axis: 'z' }), [-0.012, h * 0.47, s * (b + 0.002)]), bloc(-0.018, -0.006, h * 0.47 - 0.0009, h * 0.47 + 0.0009, s * (b + 0.0042), s * (b + 0.0054), 'black')))), eti('VALVE 1  CK3', -0.012), eti('VALVE 2  CK1', 0.014)), [0, 0, 0]);
  const P1 = [-a, h * 0.47, -0.02], P2 = [-a, h * 0.47, 0.02], P3 = [a, h * 0.47, -0.02];
  const c = [coude90(P1, [-1, 0, 0], [0, 1, 0], q), coude90(P2, [-1, 0, 0], [0, 1, 0], q), coude90(P3, [1, 0, 0], [0, 1, 0], q)];
  c.forEach((o, i) => p('2', G(o.o), [i < 2 ? -0.08 : 0.08, 0, 0], { noLabel: i > 0 }));
  p('3', bouchon([a, h * 0.47, 0.02], [1, 0, 0], 0.0075), [0.08, 0, 0]);
  const B = [[-0.032, 0.03], [0.032, 0.03]].map(([x, z], i) => [[x, h + 0.001, i ? z : -z], [0, 1, 0]]);
  poses(api, '5', geoRond(0.0079), 'zinc', B, 0.05, { leger: ensemble }); poses(api, '4', geoVis(0.0079, 0.0508), 'zinc', B, 0.09, { leger: ensemble, recul: 0.0013 });
  return { view: { dir: [0.7, 0.6, 0.6], prises: { V1: c[0].q, V2: c[1].q, C: c[2].q } } };
}

// ---------------------------------------------------------------- P204 : bloc Accrafeed, 7 × 6 × 6 po, cotes de la feuille
// Origine : centre du bloc. X = longueur de 7 po ; +Y = face P1 à P5 et LSAB1 ; +Z = face A, B, AC1, BC2 ; +X = face C1, C2, MA, MB ;
// -X = commandes du retour et du forage ; -Z = réglages des pressions ; -Y = face de pose (quatre taraudages).
const HX = 3.5 * PO, HY = 3 * PO, HZ = 3 * PO;
const solenoide = (pt, d, v, seg = 24) => { // cartouche, bobine, connecteur Deutsch, écrou moleté
  const r = 0.0175, o = [T(ecr6(0.0285, 0.017, 'zinc'), [0, 0.0085, 0]), S.cyl(0.0125, 0.012, 'zinc', { seg: 16, pos: [0, 0.02, 0] }), tourne([[0, 0.026], [r - 0.002, 0.026], [r, 0.028], [r, 0.07], [r - 0.002, 0.072], [0, 0.072]], M.bobine, 'y', undefined, seg),
    S.gear(0.0135, 0.0152, 12, 0.02, 'black', { axis: 'y', pos: [0, 0.082, 0] }), disque(0.0095, 0.0915, 0.0935, 'grey', 'y', [0, 0, 0], 18), cube(0.017, 0.018, 0.02, M.bobine, { r: 0.002, pos: [0.0215, 0.044, 0] }), cube(0.014, 0.024, 0.016, M.bobine, { r: 0.002, pos: [0.0245, 0.06, 0] }), cube(0.004, 0.007, 0.006, 'black', { pos: [0.0325, 0.062, 0] })];
  const g = F(o), Y = V(d).normalize(), X = V(v); X.addScaledVector(Y, -X.dot(Y)).normalize();
  g.quaternion.setFromRotationMatrix(new S_M().makeBasis(X, Y, X.clone().cross(Y))); g.position.copy(V(pt)); return G(g);
};
import { THREE } from './commun.js';
const S_M = THREE.Matrix4;
// Orifices : nom → [point, direction, grosseur (rayon du raccord), étiquette]
const po = (x) => x * PO;
const OR = {
  BC2: [[po(1.91) - HX, HY - po(1.84), HZ], [0, 0, 1], 12], AC1: [[po(4.13) - HX, HY - po(2.75), HZ], [0, 0, 1], 12], A: [[po(2.38) - HX, HY - po(4.13), HZ], [0, 0, 1], 12], B: [[po(5.25) - HX, HY - po(5), HZ], [0, 0, 1], 12],
  C2: [[HX, HY - po(2.5), HZ - po(1.38)], [1, 0, 0], 12], C1: [[HX, HY - po(4.7), HZ - po(2.6)], [1, 0, 0], 12], MB: [[HX, HY - po(1.6), HZ - po(4.13)], [1, 0, 0], 12], MA: [[HX, HY - po(3.6), HZ - po(4.9)], [1, 0, 0], 12],
  P1: [[po(3.13) - HX, HY, po(3.5) - HZ], [0, 1, 0], 6], P2: [[po(4.69) - HX, HY, po(3.31) - HZ], [0, 1, 0], 6], P4: [[po(3.56) - HX, HY, po(2.5) - HZ], [0, 1, 0], 6], P5: [[po(6.0) - HX, HY, po(2.5) - HZ], [0, 1, 0], 6], P7: [[po(4.13) - HX, HY, po(4.5) - HZ], [0, 1, 0], 6], LSAB1: [[po(5.38) - HX, HY, po(4.19) - HZ], [0, 1, 0], 4],
  CD: [[-HX, HY - po(1.1), HZ - po(1)], [-1, 0, 0], 4], P3: [[-HX, HY - po(5.2), HZ - po(1.87)], [-1, 0, 0], 6], P6: [[-HX, HY - po(1.5), po(0.5) - HZ], [-1, 0, 0], 6], LSAB2: [[po(1.56) - HX, HY - po(2.75), -HZ], [0, 0, -1], 4],
};
const RG = { 4: 0.0058, 6: 0.0072, 12: 0.0135 };
export function P204(api, { ensemble = false, monte = false } = {}) {
  const p = api.part;
  const o = [bloc(-HX, HX, -HY, HY, -HZ, HZ, 'castAlu', 0.0018)];
  for (const [pt, d, t] of Object.values(OR)) o.push(T(G(), [0, 0, 0]), F(orif(pt, d, RG[t])));
  for (const [x, z] of [[0.5, 0.5], [6.5, 0.5], [0.5, 5.26], [6.5, 5.26]]) o.push(cylE('y', -HY - 0.0004, -HY + 0.002, 0.0064, po(x) - HX, po(z) - HZ, 'black', 16));
  const g = G(F(o));
  // Repères frappés près des orifices
  const mot = (t, pt, rot, w = 0.014) => g.add(T(texte(t, w, 0.006, { fond: '#a8aaab', encre: '#4c4e50', cadre: false }), pt, rot));
  if (!ensemble) for (const [n, [pt, d, t]] of Object.entries(OR)) { const e = RG[t] * 1.5 + 0.0062, l = 0.0035 * n.length + 0.002; if (d[1]) mot(n, [pt[0], pt[1] + 0.0006, pt[2] + e], [-PI / 2, 0, 0], l); else if (d[0] > 0) mot(n, [pt[0] + 0.0006, pt[1] + e, pt[2]], [0, PI / 2, 0], l); else if (d[0] < 0) mot(n, [pt[0] - 0.0006, pt[1] + e, pt[2]], [0, -PI / 2, 0], l); else mot(n, [pt[0], pt[1] + e, pt[2] + d[2] * 0.0006], [0, d[2] > 0 ? 0 : PI, 0], l); }
  p('1', g, [0, 0, 0]);
  const at = (f, u, v) => (f === '-x' ? [-HX, HY - po(v), HZ - po(u)] : f === '-z' ? [po(u) - HX, HY - po(v), -HZ] : f === '+y' ? [po(u) - HX, HY, po(v) - HZ] : [po(u) - HX, -HY, po(v) - HZ]);
  const D = { '-x': [-1, 0, 0], '-z': [0, 0, -1], '+y': [0, 1, 0], '-y': [0, -1, 0] }, E = (f, k = 0.12) => V(D[f]).multiplyScalar(k).toArray();
  const sg = ensemble ? 14 : 24;
  p('8', solenoide(at('-z', 2.5, 0.95), D['-z'], [1, 0, 0], sg), E('-z'));                                  // PPDB / RBAP, retenue
  const S9 = [['-z', 4.75, 2.75, [1, 0, 0]]];
  // Neuf cartouches au repère 9 sur la liste ; le schéma et les vues n'en montrent qu'une (RBAN) : les huit autres sont à côté du bloc.
  p('9', solenoide(at(...S9[0].slice(0, 3)), D['-z'], S9[0][3], sg), E('-z'));
  if (!ensemble && !monte) for (let i = 0; i < 8; i++) p('9', solenoide([-0.14 + (i % 4) * 0.09, -HY, 0.2 + Math.floor(i / 4) * 0.08], [0, 1, 0], [0, 0, 1], 18), [0, 0, 0.12], { noLabel: true });
  p('7', solenoide(at('+y', 1.9, 4.88), D['+y'], [-1, 0, 0], sg), E('+y'));                                 // DMDA-1
  // deux autres sélecteurs de la vue gauche (DMDA-2, DMDA-3) : portés sans repère, la liste n'en compte qu'un
  api.add(solenoide(at('-x', 5, 3.9), D['-x'], [0, 0, -1], sg)); api.add(solenoide(at('-x', 3.25, 2.0), D['-x'], [0, 0, -1], sg));
  p('2', cartouche(at('-x', 1.4, 3.5), D['-x'], 0.017), E('-x')); p('5', cartouche(at('-x', 3.25, 3.25), D['-x'], 0.0115), E('-x'));
  p('3', F(T(ecr6(0.0254, 0.013, 'zinc', { axis: 'y' }), [po(4.75) - HX, HY + 0.0065, po(5.5) - HZ])), E('+y'));
  p('4', cartouche(at('-z', 4.75, 1.0), D['-z'], 0.0115), E('-z'));
  const c6 = [['-z', 2.75, 2.75], ['-z', 0.5, 2.75]];
  p('6', cartouche(at(...c6[0]), D['-z'], 0.0115), E('-z')); p('13', cartouche(at(...c6[1]), D['-z'], 0.0115), E('-z'));
  if (!ensemble && !monte) { for (const [i, r] of ['6', '6', '13'].entries()) p(r, cartouche([0.22, -HY, 0.2 + i * 0.05], [0, 1, 0], 0.0115), [0.1, 0, 0], { noLabel: true }); }
  p('14', cartouche(at('-z', 2.5, 0.95).map((v, i) => (i === 2 ? v - 0.0935 : v)), D['-z'], 0.0062), E('-z', 0.2));
  // Bouchons : quatre SAE-4 (item 11) dessous, un SAE-6 (item 12) sur P2
  for (const [i, [x, z]] of [[1.3, 5.05], [2.3, 4.0], [6.0, 3.0], [5.6, 1.6]].entries()) p('11', bouchon(at('-y', x, z), D['-y'], 0.0062), E('-y', 0.08), { noLabel: i > 0 });
  p('12', bouchon(OR.P2[0], OR.P2[1], 0.0078), E('+y', 0.08));
  if (monte) for (const n of ['P4', 'P7']) api.add(bouchon(OR[n][0], OR[n][1], 0.0078));
  const prises = {}; for (const [n, [pt, d]] of Object.entries(OR)) if (n !== 'P2') prises[n] = pr(pt, d);
  return { view: { dir: [0.65, 0.55, 0.65], prises } };
}
const orif = (pt, d, r) => { const g = G(bague(r * 1.75, r * 0.95, -0.0004, 0.0006, 'steel', 'y', [0, 0, 0], 22), disque(r * 0.98, -0.001, 0.0003, 'black', 'y', [0, 0, 0], 18)), Y = V(d); g.quaternion.setFromUnitVectors(V([0, 1, 0]), Y); g.position.copy(V(pt)); return G(g); };

// ---------------------------------------------------------------- P202 : le bloc et ses raccords ; même origine que P204
export function P202(api, { ensemble = false } = {}) {
  const p = api.part, prises = {}, r12 = 0.0112, r6 = 0.0062, r4 = 0.0052;
  p('1', poser(api, 'P204', [0, 0, 0], null, { ensemble, monte: true }), [0, 0, 0]);
  const met = (ref, n, l, k = 0) => { p(ref, G(l.o), V(OR[n][1]).multiplyScalar(0.1).toArray(), { noLabel: k > 0 }); prises[n] = l.q; };
  ['AC1', 'B', 'MA', 'C1'].forEach((n, k) => met('8', n, droit(OR[n][0], OR[n][1], r12), k));
  met('5', 'BC2', coude90(OR.BC2[0], OR.BC2[1], [-1, 0, 0], r12)); met('5', 'A', coude90(OR.A[0], OR.A[1], [-1, 0, 0], r12), 1);
  // Coudes à 45° : hexagone, corps incliné, bout mâle
  const c45 = (pt, d, v) => { const A = V(pt), Y = V(d), W = Y.clone().add(V(v)).normalize(), k = A.clone().addScaledVector(Y, r12 * 2.1), b = k.clone().addScaledVector(W, r12 * 2.4); const n = T(ecr6(r12 * 2.7, r12, 'zinc'), [0, 0, 0]); const g1 = G(n); g1.quaternion.setFromUnitVectors(V([0, 1, 0]), Y); g1.position.copy(A).addScaledVector(Y, r12 * 0.5); return { o: F(g1, tuyau([A.toArray(), k.toArray(), b.toArray()], r12 * 0.98, 'zinc', { rc: r12 * 1.2, radial: 14 })), q: { p: b, d: W, male: true } }; };
  met('3', 'C2', c45(OR.C2[0], OR.C2[1], [0, 0, 1])); met('3', 'MB', c45(OR.MB[0], OR.MB[1], [0, 0, 1]), 1);
  met('4', 'P5', coude90(OR.P5[0], OR.P5[1], [0, 0, 1], r6));
  { // P1 : coude long
    const A = V(OR.P1[0]), t = coude90(A.clone().add(V([0, 0.022, 0])), [0, 1, 0], [0, 0, 1], r6);
    p('6', F(T(ecr6(0.0168, 0.0065, 'zinc'), [A.x, A.y + 0.0033, A.z]), cylE('y', A.y, A.y + 0.024, r6, A.x, A.z, "zinc", 12), t.o), [0, 0.12, 0]); prises.P1 = t.q;
  }
  const l1 = droit(OR.LSAB1[0], OR.LSAB1[1], r4); p('7', G(l1.o), [0, 0.08, 0]);
  { // Té tournant sur LSAB1 : écrou, corps, deux mâles
    const A = V(l1.q.p), y = A.y + 0.019;
    p('2', F(T(ecr6(0.0175, 0.012, 'zinc'), [A.x, A.y + 0.003, A.z]), cylE('y', A.y + 0.006, y, r6, A.x, A.z, 'zinc', 12), cube(0.0128, 0.0128, 0.0128, 'zinc', { r: 0.002, pos: [A.x, y, A.z] }), cylE('z', A.z - 0.02, A.z + 0.02, 0.0058, A.x, y, 'zinc', 14)), [0, 0.15, 0]);
    prises.LSAB1 = pr([A.x, y, A.z + 0.018], [0, 0, 1], true); prises.LSAB1b = pr([A.x, y, A.z - 0.018], [0, 0, -1], true);
  }
  ['CD', 'LSAB2'].forEach((n, k) => met('7', n, droit(OR[n][0], OR[n][1], r4), 1));
  const B = [[0.5, 0.5], [6.5, 0.5], [0.5, 5.26], [6.5, 5.26]].map(([x, z]) => [[po(x) - HX, -HY - 0.0, po(z) - HZ], [0, -1, 0]]);
  poses(api, '10', geoRond(0.0127), 'zinc', B, 0.05, { leger: ensemble, recul: 0.0065 }); poses(api, '9', geoVis(0.0127, 0.032), 'zinc', B, 0.09, { leger: ensemble, recul: 0.0086 });
  for (const n of ['P3', 'P6']) prises[n] = pr(OR[n][0], OR[n][1]);
  return { view: { dir: [0.65, 0.55, 0.65], prises } };
}
