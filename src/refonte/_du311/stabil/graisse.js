// P318 et P320 de la TVK : pompe à graisse sur seau, dévidoir de boyau de 50 pi. Cotes : pages 318 et 320 (vues d'équerre à
// 345 px/m, seau de 5 gal Ø 0,30 m), recoupées sur P010.
import { S, THREE, M, PI, G, T as pos, P, fondre, tz, tx, ty, rr, conge, bloc, cylE, tourne, soud, bague, rad, poser, prisesDe, pliage, tuyau, torique, texte, V, versAxe, geoDe } from '../outils.js';
import { mat } from '../../../viewer/materials.js';
import { prise, raccord } from '../../_commun/raccords.js';

const auBout = (o, q) => { versAxe(q.p, q.d).decompose(o.position, o.quaternion, o.scale); return o; };
/** Raccord JIC mâle (hexagone, cône fileté), portée à y = 0, épaulement à y = 0,0095. */
const jic = (h = 0.0175) => fondre(S.nut(h, 0.009, 'zinc', { pos: [0, 0.005, 0] }), tourne([[h * 0.45, 0.0095], [h * 0.4, 0.0105], [h * 0.4, 0.018], [h * 0.3, 0.021], [h * 0.2, 0.021], [h * 0.2, 0.012]], 'zinc', 'y', undefined, 16));

// ------------------------------------------------ P320 : dévidoir
// Origine : centre de la face d'appui du socle (vertical, normale +X) ; axe du tambour le long de Z à x = 0,263, face avant
// vers −Z, guide à rouleaux en haut vers l'avant. Prises : entree (moyeu, côté +Z), bout (boyau).
const XH = 0.263, RD = 0.234, WD = 0.041, RB = 0.0072;
export function P320(api, { ensemble: ens = false, pistolet = false } = {}) {
  const { part } = api, N = 'black', seg = ens ? 32 : 72, o = [];
  // Flasques embouties : jonc roulé, voile, cuvette ; tambour
  const fl = [[0.0, 0.0125], [0.076, 0.0125], [0.082, 0.0145], [0.0845, 0.02], [0.1, 0.022], [0.1065, 0.026], [0.1085, 0.0385], [0.113, 0.0412], [0.194, 0.0412], [0.198, 0.0442], [0.204, 0.0442], [0.208, 0.0412], [0.2255, 0.0412], [0.2285, 0.0432], [0.2325, 0.0428], [RD, 0.0398], [0.2325, 0.0372], [0.2285, 0.0372], [0.2255, 0.0394], [0.113, 0.0394], [0.1065, 0.037]];
  for (const s of [-1, 1]) o.push(tourne(s > 0 ? fl.map(([r, z]) => [r, z]).reverse() : fl.map(([r, z]) => [r, -z]), N, 'z', [XH, 0, 0], seg));
  o.push(tourne([[0.1065, -0.037], [0.1065, 0.037]], N, 'z', [XH, 0, 0], ens ? 24 : 48));
  // Moyeu, bride à quatre vis, écrou de l'arbre
  o.push(tourne([[0, -0.02], [0.03, -0.02], [0.036, -0.017], [0.036, -0.0125]], 'zinc', 'z', [XH, 0, 0], 32), pos(S.nut(0.03, 0.012, 'zinc', { axis: 'z' }), [XH, 0, -0.026]));
  if (!ens) for (let k = 0; k < 4; k++) { const a = 0.6 + k * PI / 2; o.push(S.bolt(0.005, 0, 'zinc', { axis: '-z', pos: [XH + Math.cos(a) * 0.0305, Math.sin(a) * 0.0305, -0.0185] })); }
  // Pied unique du côté +Z : socle, joue horizontale, bras du guide replié
  o.push(tx([...conge([[-0.062, -0.1], [0.066, -0.1], [0.066, 0.1], [-0.062, 0.1]], 0.014, 4)], 0.006, N, { x: 0.003, trous: [[-0.042, -0.075, 0.0072], [0.042, -0.075, 0.0072], [-0.042, 0.075, 0.0072], [0.042, 0.075, 0.0072]] }));
  const zb = 0.06, joue = conge([[0.003, -0.08], [XH, -0.08], [XH + 0.052, -0.045, 0.03], [XH + 0.052, 0.03, 0.02], [XH + 0.228, 0.237, 0.004], [XH + 0.125, 0.237, 0.004], [XH - 0.03, 0.08, 0.03], [0.003, 0.08]], 0.004, 5);
  o.push(tz(joue, 0.006, N, { z: zb, trous: [[XH, 0, 0.02]], bevel: ens ? 0 : 0.0006 }));
  if (!ens) o.push(soud([[0.006, -0.078, zb - 0.003], [0.006, 0.078, zb - 0.003]], 0.006, N));
  o.push(tourne([[0.02, 0.013], [0.02, 0.064], [0.034, 0.064], [0.034, 0.07], [0.02, 0.07], [0.02, 0.084], [0.0, 0.084]], 'zinc', 'z', [XH, 0, 0], 28));
  // Guide : plaque percée, quatre rouleaux, supports aux coins
  const xg = XH + 0.176, yg = 0.24;
  o.push(ty(conge([[xg - 0.058, -0.052], [xg + 0.058, -0.052], [xg + 0.058, zb + 0.003], [xg - 0.058, zb + 0.003]], 0.008, 4), 0.006, N, { y: yg, trous: [rr(0.05, 0.05, 0.006, 3), ].map((l) => l.map(([x, z]) => [x + xg, z])) }));
  const rl = (a, b) => S.rod(a, b, 0.0085, 'steel', ens ? 10 : 18), yr = yg + 0.013;
  o.push(rl([xg - 0.028, yr, -0.027], [xg - 0.028, yr, 0.027]), rl([xg + 0.028, yr, -0.027], [xg + 0.028, yr, 0.027]), rl([xg - 0.024, yr + 0.004, -0.03], [xg + 0.024, yr + 0.004, -0.03]), rl([xg - 0.024, yr + 0.004, 0.03], [xg + 0.024, yr + 0.004, 0.03]));
  for (const a of [-1, 1]) for (const b of [-1, 1]) { o.push(bloc(xg + a * 0.034 - 0.007, xg + a * 0.034 + 0.007, yg + 0.002, yg + 0.028, b * 0.034 - 0.007, b * 0.034 + 0.007, N, 0.003)); if (!ens) o.push(S.bolt(0.005, 0, 'zinc', { pos: [xg + a * 0.05, yg + 0.003, b * 0.044] })); }
  // Boyau de 50 pi : du joint tournant au tambour, enroulé, puis hors du guide, retombant devant le flasque
  const a0 = rad(100), rad0 = [Math.cos(a0), Math.sin(a0), 0];
  const sw = prise([XH + rad0[0] * 0.03, rad0[1] * 0.03, -0.052], rad0);
  // le joint tournant est court : le boyau passe par la fenêtre de la cuvette
  const r1 = raccord(sw, RB, { adapt: false, coude: 0 }), pts = [r1.p, r1.p.clone().addScaledVector(r1.d, 0.006)];
  const nT = 15, aF = Math.floor(nT + 1) * 2 * PI, a1 = a0 + 1.0;
  const pas = ens ? 15 : 26, nP = Math.ceil(((aF - a1) / (2 * PI)) * pas);
  pts.push(V([XH + Math.cos(a0 + 0.18) * 0.1125, Math.sin(a0 + 0.18) * 0.1125, -0.047]), V([XH + Math.cos(a0 + 0.55) * 0.1165, Math.sin(a0 + 0.55) * 0.1165, -0.036]));
  for (let i = 0; i <= nP; i++) {
    const a = a1 + ((aF - a1) * i) / nP, u = (a - a1) / (2 * PI) / 4.4, k = Math.floor(u), f = u - k, z = (k % 2 ? 1 - 2 * f : -1 + 2 * f) * 0.0305;
    const lisse = Math.min(1, (aF - a) / 2), r = 0.1155 + 0.0138 * (k + Math.max(0, (f - 0.85) / 0.15));
    pts.push(V([XH + Math.cos(a) * r, Math.sin(a) * r, z * lisse]));
  }
  const xl = pts.at(-1).x; // quitte le tambour vers le haut
  const queue = [pts.at(-1), V([xl + 0.0005, 0.035, 0]), V([xl + 0.004, 0.09, 0]), V([xg - 0.006, 0.19, 0]), V([xg, yg, 0]), V([xg, yg + 0.05, 0]), V([xg, yg + 0.095, -0.004]), V([xg, yg + 0.145, -0.05]), V([xg, yg + 0.135, -0.105]), V([xg, yg + 0.07, -0.135]), V([xg, yg - 0.03, -0.14]), V([xg, 0.02, -0.14])];
  const fin = prise([xg, 0.02 - 8.55 * RB + 0.004, -0.14], [0, 1, 0]), r2 = raccord(fin, RB, { adapt: false, coude: 0 });
  queue.push(r2.p.clone());
  pts.push(...new THREE.CatmullRomCurve3(queue, false, 'centripetal').getSpacedPoints(ens ? 24 : 48).slice(1));
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
  c.getPointAt = c.getPoint; c.getTangentAt = c.getTangent; // un anneau par point : fin où il faut
  const g = new THREE.TubeGeometry(c, pts.length - 1, RB, ens ? 6 : 10, false);
  const bo = new THREE.Mesh(g, mat('hose')); bo.userData.noEdges = true;
  const capu = pistolet ? null : auBout(fondre(tourne([[0, -0.013], [0.0085, -0.013], [0.0085, 0], [0, 0]], 'safety', 'y', undefined, 18)), { p: fin.p, d: V([0, 1, 0]) });
  part('3', G(fondre(o), capu, bo, r1.objet, r2.objet, ...[1, -1].map((s) => P(texte(s > 0 ? 'GRAISSE' : 'BOYAU 1/4 PO x 50 PI', 0.13, 0.024, { cadre: false }), [XH, s * 0.15, -0.0417], [0, PI, 0]))), [0, 0, 0]);
  // 1 : joint tournant universel, deux corps ronds en équerre
  part('1', fondre(cylE('z', -0.066, -0.032, 0.0125, XH, 0, 'zinc', 24), S.nut(0.022, 0.008, 'zinc', { axis: 'z', pos: [XH, 0, -0.035] }), auBout(fondre(cylE('y', 0, 0.02, 0.0085, 0, 0, 'zinc', 18), S.nut(0.0165, 0.012, 'zinc', { pos: [0, 0.024, 0] })), { p: V([XH, 0, -0.052]), d: V(rad0) }), auBout(fondre(cylE('y', 0.01, 0.028, 0.0095, 0, 0, 'zinc', 18)), { p: V([XH, 0, -0.052]), d: V([-Math.sin(a0), Math.cos(a0), 0]) })), [0, 0, -0.14]);
  // 2 : arrêt à bille réglable, deux coquilles serrées sur le boyau au-dessus du guide
  const ya = yg + 0.062;
  part('2', fondre(tourne([[0.0074, ya - 0.021], [0.013, ya - 0.021], [0.0195, ya - 0.012], [0.0215, ya], [0.0195, ya + 0.012], [0.013, ya + 0.021], [0.0074, ya + 0.021]], M.polymere, 'y', [xg, 0, 0], 28), [-1, 1].map((s) => cylE('x', xg - 0.017, xg + 0.017, 0.0032, ya, s * 0.0135, 'zinc', 10))), [0, 0.12, 0]);
  return { view: { dir: [-0.35, 0.4, -0.85], prises: { entree: prise([XH, 0, 0.084], [0, 0, 1]), bout: prise(fin.p, [0, -1, 0]) } } };
}

// ------------------------------------------------ P318 : pompe sur seau, supports, dévidoir
// Origine : axe du seau, dessous du support de seau. Le support se visse par sa face +X (x = 0,163) sur le montant du
// marchepied ; le support du dévidoir par la face +Z de sa tôle (z = 0,0965). Prises : air (bas de la vanne), graisse (coude 6
// de la pompe), devidoir (coude 7).
export function P318(api, { ensemble: ens = false } = {}) {
  const { part } = api, R = M.rouge, seg = ens ? 32 : 64, nl = { noLabel: true };
  // 4 : support de seau
  const sup = [], xf = 0.163, car = conge([[-0.152, -0.155], [xf - 0.01, -0.155, 0.002], [xf - 0.01, 0.155, 0.002], [-0.152, 0.155]], 0.05, 7), cd = [];
  for (let i = 0; i < 40; i++) cd.push([Math.cos(i * PI / 20) * 0.139, Math.sin(i * PI / 20) * 0.139]);
  sup.push(ty(car, 0.0064, R, { y: 0.0032, bevel: ens ? 0 : 0.0006 }), ty(car, 0.0064, R, { y: 0.168, trous: [cd, ...(ens ? [] : [[-0.125, -0.125, 0.006], [-0.125, 0.125, 0.006], [0.125, -0.13, 0.006], [0.125, 0.13, 0.006]])] }));
  sup.push(tx(conge([[-0.15, 0], [0.15, 0], [0.15, 0.172], [-0.15, 0.172]], 0.003, 2), 0.0095, R, { x: xf - 0.00475, trous: [conge([[-0.09, 0.03], [0.09, 0.03], [0.09, 0.13], [-0.09, 0.13]], 0.012, 4), ...(ens ? [] : [-1, 1].flatMap((s) => [0.04, 0.128].map((y) => [s * 0.122, y, 0.0052])))] }));
  for (const s of [-1, 1]) sup.push(tz(conge([[-0.085, 0.0064], [xf - 0.0095, 0.0064], [xf - 0.0095, 0.1648], [-0.085, 0.1648]], 0.002, 1), 0.0064, R, { z: s * 0.1475, trous: [conge([[-0.05, 0.045], [0.02, 0.045], [0.02, 0.03], [xf - 0.04, 0.03], [xf - 0.04, 0.135], [-0.05, 0.135]], 0.006, 3)] }));
  if (!ens) for (const y of [0.0075, 0.164]) sup.push(soud([[xf - 0.0105, y, -0.14], [xf - 0.0105, y, 0.14]], 0.006));
  part('4', fondre(sup), [0, -0.12, 0]);
  // 1 : seau, couvercle, pompe à air, arceau, pistolet
  const po = [], gr = 'grey';
  po.push(tourne([[0, 0.0066], [0.126, 0.0066], [0.1285, 0.0095], [0.1365, 0.262], [0.1425, 0.264], [0.1425, 0.27], [0.1385, 0.273], [0.139, 0.29], [0.1455, 0.292], [0.1455, 0.299], [0.1405, 0.302], [0.141, 0.32], [0.1475, 0.322], [0.1475, 0.33], [0.142, 0.333], [0.1425, 0.35]], gr, 'y', undefined, seg));
  po.push(tourne([[0.1445, 0.342], [0.151, 0.342], [0.1525, 0.346], [0.1525, 0.359], [0.149, 0.364], [0.143, 0.366], [0.139, 0.3705], [0.05, 0.374], [0, 0.374]], N0, 'y', undefined, seg));
  if (!ens) {
    for (const a of [-0.45, 1.15, 2.7, 4.2]) po.push(pos(S.box(0.06, 0.004, 0.007, N0, { r: 0.0015 }), [Math.cos(a) * 0.095, 0.373, Math.sin(a) * 0.095], [0, -a, 0]));
    po.push(tourne([[0.022, 0.373], [0.021, 0.377], [0.008, 0.378], [0.008, 0.382], [0, 0.382]], N0, 'y', [-0.085, 0, 0.055], 20));
    for (const a of [0.2, 2.3, 4.4]) po.push(G(pos(S.bolt(0.006, 0.02, 'zinc', { axis: 'x' }), [0.155, 0.352, 0])).rotateY(a));
  }
  po.push(cylE('y', 0.372, 0.412, 0.021, 0, 0, 'castAlu', 24), tourne([[0.034, 0.374], [0.034, 0.381], [0.021, 0.384]], 'castAlu', 'y', undefined, 28), S.nut(0.05, 0.01, 'zinc', { pos: [0, 0.398, 0] }));
  // Moteur pneumatique : corps en alu, capot à section carrée en dépouille
  const sect = (a, y) => conge([[-a, -a], [a, -a], [a, a], [-a, a]], a * 0.3, ens ? 3 : 6).map(([x, z]) => V([x, y, z]));
  const perte = (sec, m) => { const n = sec[0].length, p = [], tri = (...q) => q.forEach((v) => p.push(v.x, v.y, v.z)); for (let k = 0; k < sec.length - 1; k++) for (let i = 0; i < n; i++) { const j = (i + 1) % n, [a, b] = [sec[k], sec[k + 1]]; tri(a[i], b[i], a[j]); tri(a[j], b[i], b[j]); } const top = sec.at(-1), bas = sec[0], ct = V([0, top[0].y, 0]), cb = V([0, bas[0].y, 0]); for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(top[i], ct, top[j]); tri(bas[i], bas[j], cb); } const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); return new THREE.Mesh(S.creaseNormals ? S.creaseNormals(g, 0.6) : g, mat(m)); };
  po.push(perte([sect(0.052, 0.408), sect(0.059, 0.415), sect(0.0625, 0.442)], 'castAlu'), perte([sect(0.0665, 0.442), sect(0.0665, 0.452)], N0), perte([sect(0.0645, 0.452), sect(0.0565, 0.643), sect(0.053, 0.652), sect(0.046, 0.656)], N0));
  po.push(tourne([[0.014, 0.656], [0.013, 0.659], [0.007, 0.659], [0.007, 0.67], [0.0055, 0.672], [0, 0.672]], 'zinc', 'y', undefined, 20));
  po.push(tuyau([[0.138, 0.37, -0.055], [0.138, 0.55, -0.055], [0.165, 0.612, -0.055], [0.165, 0.612, 0.055], [0.138, 0.55, 0.055], [0.138, 0.37, 0.055]], 0.0055, 'zinc', { rc: 0.022, radial: ens ? 8 : 12 }));
  for (const s of [-1, 1]) po.push(S.nut(0.0143, 0.008, 'zinc', { pos: [0.138, 0.376, s * 0.055] }));
  // Bossages : entrée d'air (−Z), refoulement (+Z)
  po.push(cylE('z', -0.076, -0.055, 0.0115, 0.012, 0.6, 'castAlu', 20), cylE('z', 0.052, 0.072, 0.0115, 0, 0.427, 'castAlu', 20));
  const etq = P(texte('GRAISSE', 0.13, 0.042), [0, 0.226, -0.1366], [-0.03, PI, 0]);
  // dévidoir posé, pour accrocher le pistolet au bout du boyau
  const th = rad(25), dev = poser(api, 'P320', [0.942, 0.02, 0.03], [0, th, 0], { ensemble: ens, pistolet: true }), qd = prisesDe(dev);
  const pist = auBout(fondre(jic(0.0165), tourne([[0.0095, -0.002], [0.0095, -0.03], [0.0125, -0.034], [0.0125, -0.09], [0.008, -0.096], [0.0055, -0.1], [0.0055, -0.18], [0.008, -0.184], [0.008, -0.206], [0.0035, -0.211], [0, -0.211]].reverse(), 'zinc', 'y', undefined, 20), tuyau([[0.011, -0.04, 0], [0.034, -0.045, 0], [0.038, -0.13, 0]], 0.0035, N0, { rc: 0.012, radial: 8 })), { p: qd.bout.p, d: V([0, 1, 0]) });
  part('1', G(fondre(po), etq, pist), [0, 0.3, 0]);
  // 9, 2, 8 : coude, vanne à bille, adaptateur (arrivée d'air)
  const xv = 0.012, zv = -0.112;
  part('9', fondre(S.nut(0.019, 0.011, 'zinc', { axis: 'z', pos: [xv, 0.6, -0.082] }), tuyau([[xv, 0.6, -0.085], [xv, 0.6, zv], [xv, 0.574, zv]], 0.0083, 'zinc', { rc: 0.013 })), [0, 0.3, -0.1]);
  part('2', fondre(S.nut(0.021, 0.013, 'brass', { pos: [xv, 0.571, zv] }), S.nut(0.021, 0.013, 'brass', { pos: [xv, 0.529, zv] }), tourne([[0.0095, 0.532], [0.0125, 0.54], [0.0135, 0.55], [0.0125, 0.56], [0.0095, 0.568]], 'brass', 'y', [xv, 0, zv], 24), cylE('z', zv - 0.021, zv - 0.01, 0.0058, xv, 0.55, 'brass', 16), S.nut(0.0095, 0.004, 'zinc', { axis: 'z', pos: [xv, 0.55, zv - 0.024] }), tx(pliage([[zv - 0.021, 0.556], [zv - 0.021, 0.53], [zv - 0.034, 0.505], [zv - 0.034, 0.445]], 0.0028, 0.006), 0.014, 'zinc', { x: xv }), tx(pliage([[zv - 0.034, 0.5], [zv - 0.034, 0.44]], 0.006, 0.003), 0.017, 'safety', { x: xv })), [0, 0.26, -0.16]);
  const air = prise([xv, 0.5225, zv], [0, -1, 0]);
  part('8', auBout(jic(), air), [0, 0.2, -0.16]);
  // 6 : coude 1/4 NPT-JIC au refoulement, sortie vers le dévidoir
  part('6', fondre(S.nut(0.0175, 0.007, 'zinc', { axis: 'z', pos: [0, 0.427, 0.0755] }), tuyau([[0, 0.427, 0.074], [0, 0.427, 0.093], [0.018, 0.427, 0.093]], 0.0078, 'zinc', { rc: 0.011 }), auBout(jic(0.0165), { p: V([0.017, 0.427, 0.093]), d: V([1, 0, 0]) })), [0.05, 0.3, 0.14]);
  // 10, 13 : vis 3/8 et rondelles du support de seau
  [-1, 1].flatMap((s) => [0.04, 0.128].map((y) => [s * 0.122, y])).forEach(([z, y], i) => {
    part('10', fondre(S.nut(0.0143, 0.0062, 'zinc', { axis: 'x', pos: [xf - 0.0095 - 0.0052, y, z] }), cylE('x', xf - 0.0115, xf + 0.0139, 0.0047, y, z, 'zinc', 12)), [-0.12, 0, 0], { noLabel: i > 0 });
    part('13', fondre(bague(0.0093, 0.005, xf - 0.0116, xf - 0.0095, 'zinc', 'x', [0, y, z], 18)), [-0.08, 0, 0], { noLabel: i > 0 });
  });
  // 3 : support du dévidoir, tôle pliée en V fermée de deux goussets
  const cy = 0.02, zA = 0.0901, t = 0.0127, B3 = [], w = [-Math.sin(th), -Math.cos(th)], nx = Math.cos(th), nz = -Math.sin(th), bx = 0.942 - nx * t / 2, bz = 0.03 - nz * t / 2;
  const pl = [[bx + w[0] * 0.068, bz + w[1] * 0.068], [bx - w[0] * 0.066, bz - w[1] * 0.066], [0.86, zA]];
  B3.push(ty(pliage(pl, t, 0.012), 0.34, R, { y: cy }));
  B3.push(tz(conge([[0.775, -0.215], [0.885, -0.215], [0.885, 0.21], [0.775, 0.21]], 0.006, 3), t, R, { z: zA, trous: [[0.84, 0.07, 0.0135], [0.818, -0.183, 0.0135]] }));
  const V3 = conge([[pl[0][0] - 0.004, pl[0][1] + 0.002], [pl[1][0] - 0.012, zA - 0.004], [0.79, zA - 0.004], [0.79, zA - 0.03]], 0.006, 3);
  for (const s of [-1, 1]) B3.push(ty(V3, 0.0095, R, { y: cy + s * 0.165, trous: [[0.9, 0.052, 0.0125]] }));
  part('3', fondre(B3), [-0.0, 0, 0.0]);
  part('5', dev, [nx * 0.16, 0, nz * 0.16]);
  // 11, 15 : vis 1/2 po du socle, têtes dans le V ; 12, 14, 16 : boulons de 1 po à travers la lisse du marchepied
  [-1, 1].flatMap((a) => [-1, 1].map((b) => [a * 0.042, b * 0.075])).forEach(([u, v], i) => {
    // socle au repère local z = u : décalage −u le long de w
    const c = V([0.942 + Math.sin(th) * u, cy + v, 0.03 + Math.cos(th) * u]), d = V([nx, 0, nz]);
    part('11', auBout(fondre(S.nut(0.019, 0.0079, 'zinc', { pos: [0, 0.0042, 0] }), cylE('y', -0.0254, 0.002, 0.0063, 0, 0, 'zinc', 12)), { p: c.clone().addScaledVector(d, 0.0084), d }), d.clone().multiplyScalar(0.1).toArray(), { noLabel: i > 0 });
    part('15', auBout(fondre(bague(0.0128, 0.0066, 0, 0.0025, 'zinc', 'y', undefined, 20)), { p: c.clone().addScaledVector(d, 0.006), d }), d.clone().multiplyScalar(0.06).toArray(), { noLabel: i > 0 });
  });
  [[0.84, 0.07], [0.818, -0.183]].forEach(([x, y], i) => {
    const z0 = zA - t / 2, z1 = z0 + 0.0762, k = { noLabel: i > 0 };
    part('12', fondre(S.nut(0.0381, 0.0155, 'zinc', { axis: 'z', pos: [x, y, z0 - 0.0117] }), cylE('z', z0 - 0.004, z0 + 0.0977, 0.0126, x, y, 'zinc', 22)), [0, 0, -0.18], k);
    part('14', fondre(bague(0.0225, 0.0132, z0 - 0.004, z0, 'zinc', 'z', [x, y, 0], 26)), [0, 0, -0.1], k);
    part('14', fondre(bague(0.0225, 0.0132, z1 - 0.004, z1, 'zinc', 'z', [x, y, 0], 26)), [0, 0, 0.08], nl);
    part('16', fondre(S.nut(0.0381, 0.0218, 'zinc', { axis: 'z', pos: [x, y, z1 + 0.0109] })), [0, 0, 0.14], k);
  });
  // 7 : coude 1/2 NPT-JIC n° 6 sur l'arbre du dévidoir
  const e = qd.entree, u = V([-nx * 0.7, -0.71, -nz * 0.7]).normalize(), K = e.p.clone().addScaledVector(e.d, 0.024);
  part('7', fondre(auBout(fondre(S.nut(0.0238, 0.009, 'zinc', { pos: [0, 0.0046, 0] })), e), tuyau([e.p, K, K.clone().addScaledVector(u, 0.022)], 0.0095, 'zinc', { rc: 0.012 }), auBout(jic(), { p: K.clone().addScaledVector(u, 0.02), d: u })), [0, 0, 0.14]);
  const male = (q) => prise(q.p.clone().addScaledVector(q.d, 0.0095), q.d);
  return { view: { dir: [-0.6, 0.45, -0.7], prises: { air: male(air), graisse: male({ p: V([0.017, 0.427, 0.093]), d: V([1, 0, 0]) }), devidoir: male({ p: K.clone().addScaledVector(u, 0.02), d: u }) } } };
}
const N0 = 'black';
