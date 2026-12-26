// P225 : admission d'air 628-3569, filtre Donaldson et préfiltre « turbo II » (page 200 et photo du compartiment).
import { C, S, G, T, V, PI, tx, bloc, conge, fondre, tourne, imprime, arc } from '../commun.js';
import * as THREE from 'three';
import { withFinish } from '../../../viewer/materials.js';
import { visH, rond, ecrou, serie, collier, collierT, tube, dresse, ronde, couchee, manchon, chemin } from './base.js';
import { bosse, patte } from './refroid.js';

const Y = 1.65, Z = -0.78, N = () => C.noir;
/** Paroi de la cabine moteur (P047), côté -Z : z selon la hauteur (coupe A-A de la page 6). */
export const paroi = (y) => -(0.425 + (1.99 - y) * 0.168);
const ex = (p, m, seg = 48) => T(tourne(p, m, 'x', undefined, seg), [0, Y, Z]);

function filtre() {
  const n = N(), o = [
    // Corps : couvercle arrière emboîté, virole, face avant à collet et sortie.
    ex([[0, -2.36], [0.112, -2.36], [0.121, -2.352], [0.121, -2.283], [0.1255, -2.281], [0.1255, -2.262], [0.118, -2.26], [0.118, -2.235], [0.119, -2.23], [0.119, -1.838], [0.115, -1.828], [0.075, -1.822], [0.056, -1.814], [0.0525, -1.806], [0.0525, -1.758], [0.049, -1.758], [0.049, -1.81], [0, -1.81]], n, 56),
    ex([[0.1185, -2.246], [0.1215, -2.243], [0.1215, -2.232], [0.1185, -2.229]], 'zinc', 48),
    // Entrée verticale raccordée au corps par un congé.
    T(tourne([[0.095, 1.745], [0.086, 1.765], [0.077, 1.785], [0.071, 1.805], [0.069, 1.82], [0.069, 1.862], [0.064, 1.862], [0.064, 1.8]], n, 'y', undefined, 40), [-1.95, 0, Z]),
    // Soupape à poussière sous le couvercle arrière.
    T(tourne([[0, 1.452], [0.006, 1.452], [0.012, 1.47], [0.024, 1.502], [0.026, 1.53], [0, 1.53]], 'rubber', 'y', undefined, 20), [-2.315, 0, Z]), T(S.box(0.004, 0.022, 0.03, 'rubber'), [-2.315, 1.46, Z]),
    ...[0.7, 2.6, 4.6].map((a) => T(S.box(0.045, 0.012, 0.018, 'zinc'), [-2.258, Y + Math.cos(a) * 0.126, Z + Math.sin(a) * 0.126], [a, 0, 0]))];
  const g = fondre(...o);
  // Plaque signalétique, face au conducteur de la photo (-Z).
  const e = couchee('donaldson', 0.1199, 0.118, 0.085, (c, L, K) => { c.fillStyle = '#e9e4cf';
    c.font = `600 ${K * 0.15}px Georgia, serif`; c.fillText('Donaldson', L * 0.03, K * 0.15); c.font = `600 ${K * 0.09}px Arial`; c.fillText('Air Cleaner', L * 0.62, K * 0.13); c.fillRect(L * 0.02, K * 0.19, L * 0.96, K * 0.012);
    for (let i = 0; i < 13; i++) c.fillRect(L * 0.04, K * (0.25 + i * 0.055), L * (0.32 + 0.06 * Math.sin(i * 2.3)), K * 0.016);
    for (let i = 0; i < 4; i++) { c.fillStyle = '#e9e4cf'; c.fillRect(L * 0.46, K * (0.27 + i * 0.17), L * 0.5, K * 0.125); c.fillStyle = '#1d1e20'; c.fillRect(L * 0.72, K * (0.27 + i * 0.17), L * 0.006, K * 0.125); c.font = `600 ${K * 0.05}px Arial`; c.fillText(['MODEL', 'PRIMARY', 'SAFETY', 'SERVICE'][i], L * 0.475, K * (0.345 + i * 0.17)); }
    c.strokeStyle = '#e9e4cf'; c.lineWidth = K * 0.012; c.beginPath(); c.moveTo(L * 0.05, K * 0.92); c.lineTo(L * 0.2, K * 0.85); c.lineTo(L * 0.35, K * 0.92); c.lineTo(L * 0.2, K * 0.985); c.closePath(); c.stroke();
  });
  e.position.set(-1.9005, Y, Z); e.rotation.x = -0.12; g.add(e);
  return g;
}

function prefiltre() {
  const n = N(), g = fondre(
    // Collier du bas, cuve, jupe, tambour, chapeau évasé et son écrou.
    T(tourne([[0.0695, 1.826], [0.0735, 1.826], [0.0735, 1.866], [0.07, 1.874], [0.108, 1.878], [0.119, 1.886], [0.1235, 1.9], [0.1255, 1.945], [0.1235, 1.95], [0.106, 1.952], [0.106, 1.958], [0.103, 1.958], [0.103, 1.95], [0, 1.95]], n, 'y', undefined, 56), [-1.95, 0, Z]),
    T(tourne([[0.106, 2.068], [0.112, 2.066], [0.124, 2.071], [0.128, 2.078], [0.128, 2.081], [0.122, 2.0795], [0.108, 2.077], [0.09, 2.079], [0.084, 2.088], [0.05, 2.093], [0, 2.094]], n, 'y', undefined, 56), [-1.95, 0, Z]),
    T(tourne([[0, 2.0935], [0.0085, 2.0935], [0.0085, 2.104], [0.006, 2.106], [0, 2.106]], 'zinc', 'y', undefined, 14), [-1.95, 0, Z]),
    tetes3([0.5, 2.6, 4.7].map((a) => [-1.95 + Math.cos(a) * 0.1254, 1.922, Z + Math.sin(a) * 0.1254, Math.cos(a), Math.sin(a)])),
    collierT([-1.95, 1.846, Z], [0, 1, 0], 0.0738, { w: 0.02, a: -1.9 }));
  // Tôle perforée et bande « turbo II » : une seule image enroulée, deux fois le même mot autour du tambour.
  const t = ronde('turbo2', 0.1058, 0.112, 2 * PI, (c, W, H) => {
    c.fillStyle = '#55585d'; c.fillRect(0, 0, W, H);
    // Tôle perforée : trous de 9 mm en quinconce, larges assez pour se lire de loin (photo).
    const d = W / 58, hy = H * 0.56; c.fillStyle = '#040405';
    for (let j = 0; j * d * 0.866 < hy; j++) for (let i = 0; i <= 58; i++) { c.beginPath(); c.arc((i + (j % 2) / 2) * d, d * 0.6 + j * d * 0.866, d * 0.4, 0, 7); c.fill(); }
    c.fillStyle = '#17181a'; c.fillRect(0, hy, W, H - hy); c.fillStyle = '#ece8dc'; c.textAlign = 'center';
    for (const u of [0.25, 0.75]) { c.save(); c.translate(W * u, H * 0.93); c.rotate(-0.05); c.transform(1, 0, -0.18, 1, 0, 0); c.font = `900 ${H * 0.4}px Arial Black, Arial, sans-serif`; c.fillText('turbo', -H * 0.12, 0); c.font = `900 ${H * 0.4}px Georgia, serif`; c.fillText('II', H * 0.72, 0); c.restore(); c.font = `700 ${H * 0.045}px Arial`; c.fillText('PRECLEANER', W * u - H * 0.35, H * 0.62); c.fillText('MADE IN USA', W * u + H * 0.62, H * 0.62); }
  }, { seg: 56, px: 2400 });
  t.position.set(-1.95, 2.013, Z); t.rotation.y = PI / 2 - 0.28; g.add(t);
  return g;
}
const tetes3 = (l) => fondre(...l.map(([x, y, z, a, b]) => visH([x, y, z], [a, 0, b], 0.0065, 0.004, 'darkSteel')));

export function P225(api) {
  const { part } = api, n = N();
  part('1', filtre(), [0, 0, 0]);
  // Éléments (non montrés au dessin) : dans la cuve, sortis par l'arrière en vue éclatée.
  const plisse = (R0, R1, x0, x1, k, m) => { const c = [], d = []; for (let i = 0; i < k; i++) { const a = (i * 2 * PI) / k; c.push([Math.sin(a) * (i % 2 ? R0 - 0.012 : R0), Math.cos(a) * (i % 2 ? R0 - 0.012 : R0)]); } for (let i = 0; i < 24; i++) { const a = (-i * 2 * PI) / 24; d.push([Math.sin(a) * R1, Math.cos(a) * R1]); } return T(tx(c, x1 - x0, m, { trous: [d] }), [(x0 + x1) / 2, Y, Z]); };
  part('18', fondre(plisse(0.102, 0.066, -2.235, -1.895, 72, 'cream'), ex([[0.066, -2.248], [0.106, -2.248], [0.106, -2.234], [0.066, -2.234]], n, 36), ex([[0.066, -1.896], [0.106, -1.896], [0.106, -1.882], [0.066, -1.882]], 'rubber', 36)), [-0.75, 0, 0]);
  part('17', fondre(plisse(0.058, 0.04, -2.225, -1.89, 40, 'white'), ex([[0, -2.236], [0.06, -2.236], [0.06, -2.224], [0, -2.224]], n, 28)), [-1.15, 0, 0]);
  part('19', fondre(ex([[0, -2.259], [0.009, -2.259], [0.011, -2.248], [0, -2.248]], 'zinc', 16), ...[-1, 1].map((s) => T(S.box(0.006, 0.016, 0.014, 'zinc'), [-2.258, Y + s * 0.015, Z], [s * 0.4, 0, 0]))), [-0.95, 0, 0]);
  part('2', prefiltre(), [0, 0.3, 0]);
  // Colliers de montage : bande autour de la cuve, caisson boulonné à la paroi de la cabine moteur (page 200).
  const xb = [-2.2, -1.98], yb = [1.705, 1.595];
  serie(api, '7', xb.map((x) => {
    const zi = Z + 0.105, h = 0.082, l = [[zi, Y + h], [paroi(Y + h) - 0.002, Y + h], [paroi(Y - h) - 0.002, Y - h], [zi, Y - h]], l2 = [[zi, Y - h + 0.004], [paroi(Y - h) - 0.0065, Y - h + 0.004], [paroi(Y + h) - 0.0065, Y + h - 0.004], [zi, Y + h - 0.004]];
    return fondre(ex([[0.1192, x - 0.02], [0.1222, x - 0.019], [0.1222, x + 0.019], [0.1192, x + 0.02]], n, 56), ex([[0.1222, x - 0.003], [0.125, x], [0.1222, x + 0.003]], n, 48), tx([...l, ...l2], 0.038, n, { x }));
  }), (i) => [i ? 0.08 : -0.08, 0, 0.1]);
  const nn = [0, 0.166, 0.986], v = xb.flatMap((x) => yb.map((y) => [x, y]));
  const c = (x, y, s) => [x, y + nn[1] * s, paroi(y) - 0.0062 + nn[2] * s];
  serie(api, '11', v.flatMap(([x, y]) => [rond(c(x, y, 0), nn.map((q) => -q), 0.0102, 0.002, 0.0052), rond(c(x, y, 0.0125), nn, 0.0102, 0.002, 0.0052)]), (i) => [0, 0, i % 2 ? 0.3 : 0.04]);
  serie(api, '9', v.map(([x, y]) => visH(c(x, y, -0.002), nn.map((q) => -q), 0.0095, 0.032)), [0, 0, 0]);
  serie(api, '10', v.map(([x, y]) => ecrou(c(x, y, 0.0145), nn, 0.0095)), [0, 0, 0.36]);
  // Indicateur de colmatage sur la sortie : mamelon, coude, corps noir à étiquette jaune.
  const xi = -1.789;
  part('14', fondre(dresse(S.lathe([[0, -0.003], [0.0058, -0.003], [0.0058, 0.002], [0.0078, 0.002], [0.0078, 0.009], [0.0055, 0.01], [0.0055, 0.016], [0, 0.016]], 'brass', { seg: 6 }), 'zinc', [xi, Y + 0.0525, Z])), [0.05, 0.14, 0]);
  part('15', fondre(T(S.box(0.017, 0.02, 0.017, 'zinc'), [xi, Y + 0.0735, Z]), T(S.cyl(0.0085, 0.012, 'zinc', { axis: 'z', seg: 14 }), [xi, Y + 0.0735, Z - 0.013]), T(S.nut(0.016, 0.006, 'zinc'), [xi, Y + 0.0865, Z])), [0.05, 0.19, 0]);
  const ind = fondre(T(tourne([[0, 0], [0.009, 0], [0.0165, 0.008], [0.0165, 0.066], [0.0178, 0.068], [0.0178, 0.092], [0.016, 0.096], [0, 0.097]], 'plastic', 'y', undefined, 24), [xi, Y + 0.0885, Z]));
  const et = ronde('indic', 0.0167, 0.032, 1.7, (q, W, H) => { q.fillStyle = '#17181a'; for (let i = 0; i < 5; i++) { q.fillRect(W * 0.12, H * (0.12 + i * 0.17), W * 0.3, H * 0.05); q.fillRect(W * 0.55, H * (0.12 + i * 0.17), W * 0.3, H * 0.05); } }, { fond: '#f3cf1b' });
  et.position.set(xi, Y + 0.128, Z); et.rotation.y = PI + 0.15; ind.add(et);
  part('8', ind, [0.05, 0.26, 0]);
  // Durite à bosse, réduction conique, tuyau en S vers le compresseur, coude de caoutchouc.
  // Manchette à gradins (photo du compartiment) : portée lisse, deux larges bourrelets plats, portée lisse ; un collier à chaque bout.
  const grad = (y0, y1, R) => [[0.0568, y0], [R - 0.0015, y0 + 0.0035], [R, y0 + 0.006], [R, y1 - 0.006], [R - 0.0015, y1 - 0.0035], [0.0568, y1]];
  part('4', dresse(S.lathe([[0.044, 0], [0.0565, 0], [0.0565, 0.028], ...grad(0.031, 0.062, 0.0675), ...grad(0.066, 0.1, 0.0635), [0.0565, 0.103], [0.0565, 0.135], [0.044, 0.135]], 'rubber', { seg: 40 }), gommeAir(), [-1.79, Y, Z], [1, 0, 0]), [0.12, 0, 0]);
  serie(api, '6', [collierT([-1.776, Y, Z], [1, 0, 0], 0.0572, { a: 2.6 }), collierT([-1.669, Y, Z], [1, 0, 0], 0.0572, { a: 2.6 })], (i) => [0.08 + i * 0.09, 0.08, -0.05]);
  const axe = chemin([[-1.69, Y, Z], [-1.545, 1.648, Z], [-1.553, 1.645, -0.55], [-1.545, 1.642, -0.485], [-1.5, 1.636, -0.42], [-1.4985, 1.635, -0.345]], 0.075, 0.016);
  part('3', manchon(axe, (s) => (s < 0.045 ? 0.0525 : s < 0.095 ? 0.0525 - ((s - 0.045) / 0.05) * 0.011 : 0.0415), gommeAir(), { radial: 24 }), [0.26, 0, -0.03]);
  part('16', tubeR([[-1.4985, 1.635, -0.372], [-1.4985, 1.635, -0.3], [-1.602, 1.635, -0.3]], 0.0465), [0.26, -0.05, 0.1]);
  serie(api, '5', [collier([-1.4985, 1.635, -0.362], [0, 0, 1], 0.0469, { a: 0.6 }), collier([-1.588, 1.635, -0.3], [1, 0, 0], 0.0469, { a: 2.6 })], (i) => [0.24 - i * 0.08, 0.06, 0.08]);
  // Étrier 2 1/2 po et patte perforée vers la paroi.
  const u = [-1.549, 1.6435, -0.52], Ru = 0.0455;
  const demi = arc(0, 0, Ru, 200, -20, 18), anneau = [...demi.map(([a, b]) => [a * 1.085, b * 1.085]), ...demi.map(([a, b]) => [a * 0.92, b * 0.92]).reverse()];
  const etr = fondre(T(S.extrude(anneau, 0.0075, 'zinc'), [0, 0, 0]), T(S.extrude(conge([[-0.06, -0.012], [-0.044, -0.012], ...arc(0, 0, 0.0422, 197, 343, 10), [0.044, -0.012], [0.06, -0.012], [0.052, -0.05], [-0.052, -0.05]], 0), 0.018, 'zinc'), [0, 0, 0]), ...[-1, 1].flatMap((s) => [T(S.cyl(0.004, 0.066, 'zinc', { seg: 10 }), [s * Ru, -0.026, 0]), ecrou([s * Ru, -0.05, 0], [0, -1, 0], 0.0079)]));
  etr.position.set(...u); etr.rotation.z = -0.35;
  part('13', G(etr), [0.26, 0.04, -0.12]);
  part('12', patte([-1.53, 1.6885, -0.52], [-1.522, 1.7, -0.514], [-1.472, 1.835, paroi(1.835) - 0.006], 6), [0.26, 0.16, -0.12]);
  return { view: { dir: [0.75, 0.45, -1] } };
}
let GA = null;
/** Caoutchouc de l'admission : gris, mat, blanchi par la poussière (photo). */
const gommeAir = () => (GA ||= withFinish(Object.assign(new THREE.MeshStandardMaterial({ color: 0x4b4b49, metalness: 0, roughness: 0.92 }), { name: 'rubberAdmission' }), 'rubber', { tint: 0.34, fine: 0.16 }));
const tubeR = (pts, R) => manchon(chemin(pts, 0.066, 0.013), (s) => R + 0.0012 * Math.sin(Math.min(1, s / 0.17) * PI), gommeAir(), { radial: 26 });
void bosse; void bloc; void imprime; void V; void tube;
