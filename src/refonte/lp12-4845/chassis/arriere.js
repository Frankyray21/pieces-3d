// Cadre motorisé arrière 628-2438 (repère 1 de P028) : châssis soudé vu sur P143, P155, P181, P187, P197 et P201.
// Mesuré sur P181 (7,475 px/po à l'écran, échelle recoupée par les chapes du dessin coté) puis étiré derrière la chape du
// vérin pour l'essieu à −1,62 m et la cabine boulonnée à −2,498 m. Pouces, y = 0 au dessus du cadre avant (0,85 m).
import { THREE, S, G, T, C, fondre, tourne, PI, PO, RAIL, rad } from '../commun.js';
import { p, enPlan, enTravers, enLong, pave, oblong, carre, cordon, tolePliee, ligne, unefois } from './outils.js';

// Étirement : abscisse mesurée sur le dessin → abscisse de la machine.
export const X = ligne([[-90.9, -98.35], [-60.2, -63.78], [-39.7, -39.7], [10, 10]]);
export const ESS = -63.78;
/** Flanc avant du cadre arrière : pivot sur le boulon avant de la batterie et du réservoir, ouvert de 8,97° vers l'arrière. */
export const FLANC = { x: -5.7, z: 16.85, angle: rad(8.97) };
export const zFlanc = (x) => Math.min(22.2, FLANC.z + (FLANC.x - x) * Math.tan(FLANC.angle));
const COUDE = FLANC.x - (22.2 - FLANC.z) / Math.tan(FLANC.angle);
/**
 * Pose à donner, dans P028, à une pièce boulonnée au flanc (réservoir P155, batterie P143) dessinée à plat contre z = ±0,428 :
 * elle tourne de 8,97° autour du boulon avant. cote : +1 à droite (réservoir), −1 à gauche (batterie).
 */
export const poseFlanc = (cote, base = [0.26, 0, 0]) => {
  const c = [-0.145, 0, 0.428 * cote], a = cote * FLANC.angle;
  return new THREE.Matrix4().makeTranslation(...c).multiply(new THREE.Matrix4().makeRotationY(a)).multiply(new THREE.Matrix4().makeTranslation(base[0] - c[0], base[1], base[2] - c[2]));
};
/** Œil arrière du vérin de direction, axe d'oscillation de l'essieu, trous de blocage. */
export const OEIL_AR = [-33.6, -6.69, 16.4];
export const AXE_OSC = -3.76;
/** Axe vertical de la pompe à graisse dans le caisson arrière, côté passager (machine : x, z). */
export const PG = [-2.262, -0.4005];
const YH = 3.565, YB = -16.4;                         // milieux des deux chapes d'articulation

function flancArriere(s) {
  const zi = 21.7, ze = 22.2, o = [];
  const arche = [[X(-44.3), -7.2, 0.6], [X(-44.3), 0.3, 1], [X(-75.6), 0.3, 1], [X(-75.6), -15.7, 0.3]];
  o.push(enLong([[COUDE, -16.4], [X(-41.9), -16.4, 0.4], ...arche, [X(-77.5), -18.3, 0.4], [-98.35, -18.3], [-98.35, 7.9, 2], [COUDE, 7.9]], s > 0 ? zi : -ze, s > 0 ? ze : -zi, C.rouge,
    [oblong(-93.1, 0.4, 2.25, 4.65), [-93.1, -7.0, 1.5], [-93.1, -11.6, 1.5]]));
  // Doublure de 1 po autour du passage de roue.
  const doublure = [[X(-82.9), 6.6, 1.6], [X(-40.4), 6.6, 1.2], [X(-40.4), -14.6, 0.45], [X(-41.4), -14.6, 0.4], [X(-43.4), -6.9, 0.8], [X(-43.5), 1.13, 1.1], [X(-76.1), 1.13, 1.1], [X(-76.1), -15.5, 1.3], [X(-82.9), -15.5, 1.6]];
  o.push(enLong(doublure, s > 0 ? ze : -ze - 1, s > 0 ? ze + 1 : -ze));
  o.push(cordon([[X(-82), 6.65, s * (ze + 0.05)], [X(-41.4), 6.65, s * (ze + 0.05)]], 0.012), cordon([[X(-82.95), 5, s * (ze + 0.05)], [X(-82.95), -14, s * (ze + 0.05)]], 0.012));
  // Partie avant, en une tôle ouverte de 8,97° : passage du vérin de direction, fenêtre haute, oblong du bas.
  const c = Math.cos(FLANC.angle), u = (x) => (x - COUDE) / c, b = (l) => l.map(([x, y, r]) => [u(x), y, r ?? 0]);
  const av = enLong(b([[COUDE, -16.4], [COUDE, 7.9], [-38.6, 7.9], [-38.6, 14.4, 0.7], [-4.7, 14.4, 0.9], [-4.7, -3.5, 0.3], [-6.8, -3.5, 0.6], [-8, -2.2, 0.5], [-26.9, -2.2, 0.8], [-34.6, 1.7, 1.6], [-35.9, 0.2, 1.4], [-35.5, -9, 0.4], [-11.8, -9, 0.6], [-10.8, -9.9, 0.6], [-4.7, -9.9], [-4.7, -18.85], [-36.5, -18.85], [-38.4, -16.4]]), -0.5, 0, C.rouge, [
    b([[-31.6, 12.4, 0.8], [-9.6, 12.4, 2], [-9.6, 7.4, 0.5], [-12.6, 3.7, 0.5], [-27.7, 3.9, 0.5], [-31.6, 5.9, 0.5]]), b(oblong(-23.1, -14.35, 9.5, 1.95)),
    [u(-37.9), 12.9, 0.42], [u(-37.9), 9.35, 0.42], 
    ...(s > 0 ? [9.84, 12.6] : [8.27, 11.42]).flatMap((y) => [[u(-33.27), y, 0.45], [u(-5.71), y, 0.45]]),
    ...[-34.9, -31.5, -12.3, -8.7].map((x) => [u(x), -18.3 + 0.15, 0.36])]);
  const g = G(av); g.position.set(p(COUDE), 0, p(22.2)); g.rotation.y = FLANC.angle;
  if (s > 0) o.push(g); else { const m = G(g); m.scale.z = -1; o.push(m); }
  o.push(cordon([[COUDE, 7.6, s * 22.25], [COUDE, -16, s * 22.25]], 0.012));
  return o;
}
function chapes() {
  const o = [];
  const l = [[-8.3, -16.35], [-5.75, -16.35], [-5.2, -14.6], [-4.2, -12.2], [-3.5, -12], [-1.46, -7.9], [1.27, -3.8, 1], [2.9, -1.4, 1.5], [3.15, 0, 0.6], [3.15, 8.1, 0.3], [-3.5, 12], [-4.2, 12.2], [-5.2, 14.6], [-5.75, 16.35], [-8.3, 16.35]];
  for (const y of [YH, YB]) {
    o.push(enPlan(l, y - 0.75, y + 0.75, C.rouge, [[0, 0, 1.98], [0, 5.95, 1.6]]));
    for (const s of [1, -1]) o.push(T(tourne([[1.98, -0.13], [3.02, -0.13], [3.02, 0.1], [2.9, 0.16], [1.98, 0.16], [1.98, -0.13]].map(([a, b]) => [a * PO, b * PO]), 'steel', 'y', null, 40), [0, p(y + s * 0.75), 0], [s > 0 ? 0 : PI, 0, 0]));
    for (const s of [1, -1]) o.push(cordon([[-7.25, y + (y > 0 ? -0.85 : 0.85), s * 1], [-7.25, y + (y > 0 ? -0.85 : 0.85), s * 9]], 0.014), cordon([[-7.2, y + 0.8, s * 9.5], [-7.2, y + 0.8, s * 1]], 0.014));
  }
  // Cloison avant : échancrures rondes des vérins, grande fenêtre ovale, barre à deux trous au-dessus.
  const arc = (s) => Array.from({ length: 9 }, (_, i) => { const a = rad(-90 - (180 * i) / 8); return [s * (9.5 + 3.1 * Math.cos(a)), -6.8 + 3.1 * Math.sin(a)]; });
  const droite = [[16.7, -15.65], [16.7, -9.9], ...arc(1), [16.7, -3.7], [16.7, 2.8]];
  o.push(enTravers([...droite, ...droite.map(([z, y]) => [-z, y]).reverse()], -8.3, -7.3, C.rouge, [carre(0, -8.6, 8.8, 8.6, 1.9), [5.2, -14.2, 0.3], [-5.2, -14.2, 0.3]]));
  o.push(enTravers([[-4.4, 4.32, 0.3], [4.4, 4.32, 0.3], [4.4, 6.5, 0.6], [-4.4, 6.5, 0.6]], -8.3, -7.2, C.rouge, [[3.6, 5.5, 0.34], [-3.6, 5.5, 0.34]]));
  o.push(pave(-8.3, -7.3, -19.2, -17.15, -9, 9));
  return o;
}
function planchers() {
  const o = [], pente = Math.atan(4 / 10.4), c = Math.cos(pente);
  for (const s of [1, -1]) {
    const m = (l) => l.map(([x, z, r]) => [x, z * s, r ?? 0]), zi = (x) => zFlanc(x) - 0.5;
    // Tôle du haut : à plat au niveau de la chape, puis montant vers le dessus du longeron, percée au-dessus du vérin.
    o.push(enPlan(m([[-29.6, zi(-29.6)], [-8.3, zi(-8.3)], [-8.3, 5.7], [-9.3, 5.7], [-16.8, 10.3], [-28.1, 10.3, 0.3], [-28.4, 11.4], [-29.6, 11.55]]), 3.6, 4.1, C.rouge, [oblong(-26.4, s * 15.4, 0.75, 0.42), oblong(-21.2, s * 14.6, 0.75, 0.42), [-26.4, s * 11.6, 0.35], [-21.2, s * 11.6, 0.35]]));
    const inc = enPlan(m([[-10.4 / c, zi(-40)], [0, zi(-29.6)], [0, 11.55], [-8.9 / c, 13], [-10.4 / c, 13.9]]), -0.25, 0.25, C.rouge, [oblong(-3.6 / c, s * 16.9, 2, 1.55)]);
    const gi = G(inc); gi.position.set(p(-29.6), p(3.85), 0); gi.rotation.z = -pente; o.push(gi);
    o.push(enPlan(m([[X(-75.5), 21.9], [COUDE, 21.9], [-39.9, zi(-39.9)], [-39.9, 13.9], [X(-43.4), 15.4], [X(-75.5), 15.4]]), 7.6, 8.1, C.rouge, [-74, -69.5, -46.8, -42].map((x) => [X(x), s * 20.2, 0.4])));
    // Âme intérieure du longeron, porte ronde au droit de l'essieu, puis voile vers la chape du vérin.
    const porte = [[ESS - 2.05, 0.35], [ESS - 2.05, 2.4], ...Array.from({ length: 9 }, (_, i) => { const a = PI - (PI * i) / 8; return [ESS + 2.05 * Math.cos(a), 2.6 + 2.05 * Math.sin(a)]; }), [ESS + 2.05, 0.35]];
    o.push(enLong([[X(-75.5), 0.3], ...porte, [X(-43.4), 0.3], [X(-43.4), 7.6], [X(-75.5), 7.6]], s > 0 ? 15.5 : -15.9, s > 0 ? 15.9 : -15.5));
    const x0 = X(-43.4), dx = -38.9 - x0, dz = 13 - 15.7, L = Math.hypot(dx, dz), v = enLong([[0, -16.1], [L, -16.1], [L, 7.4], [0, 7.6]], -0.2, 0.2, C.rouge, [[L * 0.52, 4.6, 1.9]]);
    const gv = G(v); gv.position.set(p(x0), 0, p(s * 15.7)); gv.rotation.y = -Math.atan2(dz * s, dx); o.push(gv);
    o.push(enTravers([[13 * s, -16.1], [21.4 * s, -16.1], [21.4 * s, 6.9], [13 * s, 6.9]], -39.1, -38.7, C.rouge));
    // Chape arrière du vérin de direction.
    const [ox, , oz] = OEIL_AR;
    for (const [a, b] of [[-5.74, -4.78], [-8.6, -7.62]]) o.push(enPlan(m([[-38.7, 13.2], [ox - 1, 13.6, 0.6], [ox + 1.7, 14.1, 1.6], [ox + 2.5, oz, 1.6], [ox + 1.7, 18.7, 1.6], [ox - 1, 19.6, 0.8], [-38.7, 20.6]]), a, b, C.rouge, [[ox, oz * s, 0.93], [ox - 1.5, oz * s, 0.33], [ox + 1.5, oz * s, 0.33]]));
    o.push(cordon([[-38.6, -4.7, s * 13.4], [-38.6, -4.7, s * 20.4]], 0.012));
    // Tôle de pont du passage de roue : deux ailes et fond arrière, encoches en « U », fentes et trous de fixation.
    o.push(enPlan(m([[X(-44.3), 10.3], [X(-44.3), 21.7], [X(-86.5), 21.7], [X(-86.5), 17.5, 0], ...Array.from({ length: 7 }, (_, i) => { const a = (PI * i) / 6; return [X(-88.8) + 2.3 * Math.cos(a), 17.5 - 2.3 * Math.sin(a)]; }), [X(-91.1), 21.7], [-98.35, 21.7], [-98.35, 0], ...(s > 0 ? [[-92, 0], [-92, 13.9, 0.8], [-84, 13.9, 0.8], [-84, 10.3]] : [[X(-83.4), 0], [X(-83.4), 10.3]])]), -0.26, 0.3, C.rouge,
      [oblong(X(-66.2), s * 12.4, 1.2, 0.42), oblong(X(-60), s * 12.4, 1.2, 0.42), [X(-76.8), s * 11.2, 0.36], [X(-76.8), s * 13.4, 0.36], [X(-62.4), s * 11.2, 0.36], [X(-62.4), s * 13.4, 0.36], [X(-90), s * 4.4, 0.36],
        // Côté réservoir de carburant (z > 0) : échancrure au droit des couvercles ; côté passager : passage de la pompe à graisse.
        ...(s > 0 ? [[X(-79), 17.2, 0.4]] : [[X(-84.4), -4.4, 0.36], [PG[0] / PO, PG[1] / PO, 4.68]])]));
    // Platine de la cabine, devant la tôle avant de celle-ci (perçages de la page 30), son gousset du bas.
    o.push(enTravers([[21.7 * s, -17.7], [28 * s, -17.7], [28 * s, 3.85], [21.7 * s, 3.85]], -98.22, -97.17, C.rouge, [[23.7 * s, 0.945, 0.9], [23.7 * s, -5.12, 0.9], [23.7 * s, -14.17, 0.9]]));
    o.push(enPlan(m([[-98.35, 22.2], [-98.35, 27.6], [-97.4, 27.2], [X(-85.2), 22.2]]), -18.3, -17.75));
    o.push(cordon([[-97.1, 3.6, s * 22.3], [-97.1, -17.5, s * 22.3]], 0.014), pave(-38.6, -37.4, 13.4, 14.6, s * 16.2, s * 21.8));
    // Parois du passage de roue, côté avant : joues droites puis tôle inclinée.
    o.push(enTravers([[10.3 * s, -7.2], [21.7 * s, -7.2], [21.7 * s, -0.2], [10.3 * s, -0.2]], X(-44.8), X(-44.3), C.rouge, s < 0 ? [[-13.19, -3.937, 0.345]] : []));
  }
  // Plancher bas : ouverture de visite boulonnée et échancrure centrale.
  const zb = (x) => zFlanc(x) - 0.5;
  o.push(enPlan([[X(-41.9), -21.5], [COUDE, -21.7], [-8.3, -zb(-8.3)], [-8.3, zb(-8.3)], [COUDE, 21.7], [X(-41.9), 21.5]], YB - 0.25, YB + 0.25, C.rouge, [carre(-20.35, 0, 11.3, 19, 0.6), carre(-36, 0, 8, 20.6, 0.6)]));
  const ecrous = []; for (const x of [-27, -13.7]) for (const z of [-5, 0, 5]) ecrous.push([p(x), p(YB + 0.25), p(z)]);
  o.push(S.boltSet(ecrous, 0.0127, 0.012, 'zinc', { axis: 'y' }));
  const dxi = X(-41.9) - X(-44.5), Li = Math.hypot(dxi, 9.2), ti = enTravers([[-21.7, -Li], [21.7, -Li], [21.7, 0], [10.3, 0], [10.3, -3], [-10.3, -3], [-10.3, 0], [-21.7, 0]], -0.25, 0.25), gt = G(ti);
  gt.position.set(p(X(-44.5)), p(-7.1), 0); gt.rotation.z = Math.atan(dxi / 9.2); o.push(gt);
  // Caisson arrière : paroi du passage de roue à fenêtre, fond, pan coupé, tôle arrière ajourée.
  o.push(enTravers([[-21.7, -15.6], [21.7, -15.6], [21.7, -0.2], [-21.7, -0.2]], X(-76.1), X(-75.6), C.rouge, [carre(0, -8.4, 34, 9.4, 0.5), [18.5, -13.8, 0.4], [-18.5, -13.8, 0.4]]));
  o.push(tolePliee([[-98.3, -18.05], [X(-77.4), -18.05], [X(-75.5), -15.8]], 0.5, 21.7, { rp: 0.8 }));
  o.push(enTravers([[-21.7, -18.2], [21.7, -18.2], [21.7, -0.2], [-21.7, -0.2]], -98.35, -97.8, C.rouge, [carre(0, -9, 26, 9, 1.2)]));
  return o;
}
/** Berceaux de l'axe d'oscillation : deux caissons en « U » renversé entre deux flasques. */
function berceaux() {
  const o = [], a = -11.417;
  for (const s of [1, -1]) {
    const x = (v) => ESS + s * v, y = (v) => a + v;
    o.push(enPlan([[x(10.95), -10.3], [x(15.25), -10.3], [x(15.25), 10.3], [x(10.95), 10.3]], y(12), y(13), C.rouge, [oblong(x(13.1), 0, 0.68, 1.55)]));
    for (const [u, v] of [[10.4, 11.3], [15, 15.8]]) o.push(enTravers([[-10.3, y(5.05), 0.4], [10.3, y(5.05), 0.4], [10.3, y(12)], [-10.3, y(12)]], Math.min(x(u), x(v)), Math.max(x(u), x(v)), C.rouge, [[0, AXE_OSC, 1.02], ...(u < 11 ? [[1.72, AXE_OSC, 0.32], [-1.72, AXE_OSC, 0.32]] : [])]));
    for (const c of [1, -1]) {
      o.push(enLong([[x(18.1), y(5)], [x(18.1), y(14.3), 1.1], [x(8.8), y(14.3), 1.1], [x(8.8), y(9.8)], [x(9.9), y(5)]], c > 0 ? 8 : -8.8, c > 0 ? 8.8 : -8));
      o.push(cordon([[x(10.9), y(13.05), c * 7.9], [x(15.3), y(13.05), c * 7.9]], 0.011));
    }
    if (s > 0) o.push(enPlan([[x(18), -0.55], [x(20.9), -0.55, 0.3], [x(20.9), 0.55, 0.3], [x(18), 0.55]], -2.12, -1.8, C.rouge, [[x(18.9), 0, 0.2], [x(20.3), 0, 0.2]])); // patte du collier de graissage
    for (const v of [9.4, 5.75]) o.push(pave(x(15.8), x(18.1), y(v - 0.38), y(v + 0.38), -8, 8));
  }
  return o;
}
/** Repère 1 de P028 : cadre motorisé 628-2438, dans le repère de P028 (origine au sol sous l'articulation). */
export const cadreMoteur = () => unefois('cadreMoteur', () => {
  const o = fondre(...flancArriere(1), ...flancArriere(-1), ...chapes(), ...planchers(), ...berceaux());
  return T(o, [0, RAIL, 0]);
}).clone(true);
