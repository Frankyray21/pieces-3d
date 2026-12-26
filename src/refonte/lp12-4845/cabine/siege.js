// P061 siège à suspension (page 36), P059 et P063 ses deux poses (pages 34 et 38, orientation du plan de la page 160).
// Repère du siège : dessous des glissières à y = 0, avant du siège vers +X.
import { S, G, T, P, C, PI, conge, rr, hss, fondre, tuyau, gaine, sous, bloc, THREE, geoDe } from '../commun.js';
import { serie, boulonGeo, creuseGeo, rondelleGeo, ecrouGeo, coussin, cintre, ruban, Q, memo, pose1, cordon, cable, tx, ty, tz } from './petit.js';
import { CAB } from './cabine.js';

const INC = 0.2;                                   // dossier penché en arrière
const DOS = (o) => P(o, [-0.215, 0.27, 0], [0, 0, INC]);
const surface = (f, m = Q.vinyle, r = 0.0026, n = 40) => gaine(Array.from({ length: n + 1 }, (_, i) => f(i / n)), r, m, { radial: 7, pas: 5 });

function assise() {
  const fn = (v) => {
    const u = v.x / 0.235, w = v.z / 0.245, y = v.y;   // le nez descend à proportion de la hauteur : les rangs de l'arrondi ne se croisent pas
    if (v.y > 0) { v.y += 0.017 * Math.exp(-(((Math.abs(w) - 0.86) / 0.2) ** 2)) - 0.012 * Math.exp(-((w / 0.55) ** 2) - (((u + 0.25) / 0.6) ** 2)); if (u > 0.55) v.y -= 0.032 * ((u - 0.55) / 0.45) ** 2 * Math.min(1, y / 0.0525); }
    const l = 1 - 0.07 * Math.max(0, -u) ** 2; v.z *= l; if (u > 0.7) v.x -= 0.02 * w * w;
  };
  const g = G(T(coussin(0.47, 0.105, 0.49, 0.036, fn, Q.vinyle, [18, 6, 20]), [0.01, 0.252, 0]));
  const h = (u, w) => 0.3052 + 0.017 * Math.exp(-(((Math.abs(w) - 0.86) / 0.2) ** 2)) - 0.012 * Math.exp(-((w / 0.55) ** 2) - (((u + 0.25) / 0.6) ** 2)) - (u > 0.55 ? 0.032 * ((u - 0.55) / 0.45) ** 2 : 0);
  // Couture en fer à cheval de la page 36.
  g.add(surface((t) => { const a = -PI * 0.62 + t * PI * 1.24, u = 0.62 * Math.cos(a) - 0.02, w = 0.66 * Math.sin(a); return [0.01 + u * 0.235, h(u, w), w * 0.245]; }, Q.vinyle, 0.003, 44));
  g.add(surface((t) => { const a = t * 2 * PI, c = Math.cos(a), s = Math.sin(a), q = (x) => Math.sign(x) * Math.abs(x) ** 0.42; return [0.01 + q(c) * 0.229, 0.24, q(s) * 0.239]; }, Q.vinyle, 0.0035, 60));
  return g;
}
const largeurDos = (y) => (y < 0.12 ? 0.6 + (0.4 * y) / 0.12 : y > 0.36 ? 1 - 0.3 * ((y - 0.36) / 0.2) ** 2 : 1);
function dossier() {
  // y : 0,03 à 0,59 le long du dossier ; oreilles latérales au tiers bas, haut arrondi.
  const fn = (v) => {
    const y = v.y + 0.29, w = v.z / 0.24; v.z *= largeurDos(y);
    if (v.x > 0) v.x += 0.03 * Math.exp(-(((Math.abs(w) - 0.93) / 0.22) ** 2)) * Math.exp(-(((y - 0.26) / 0.17) ** 2)) + 0.014 * Math.exp(-(((y - 0.2) / 0.1) ** 2)) * (1 - Math.min(1, Math.abs(w)));
    if (y > 0.5) v.y -= 0.03 * w * w;
  };
  const g = G(T(coussin(0.09, 0.56, 0.48, 0.034, fn, Q.vinyle, [6, 20, 20]), [0, 0.32, 0]));
  const X = (y, w) => 0.0462 + 0.03 * Math.exp(-(((Math.abs(w) - 0.93) / 0.22) ** 2)) * Math.exp(-(((y - 0.26) / 0.17) ** 2)) + 0.014 * Math.exp(-(((y - 0.2) / 0.1) ** 2)) * (1 - Math.min(1, Math.abs(w)));
  g.add(surface((t) => { const a = -PI * 0.36 + t * PI * 1.72, w = 0.66 * Math.cos(a), y = 0.32 + 0.2 * Math.sin(a); return [X(y, w), y + 0.03, w * 0.24 * largeurDos(y)]; }, Q.vinyle, 0.003, 44));
  return DOS(g);
}
function rallonge() {
  const fn = (v) => { const w = v.z / 0.19, y = v.y / 0.11; if (y > 0) v.z *= 1 - 0.12 * y * y; if (v.x > 0) v.x -= 0.016 * y * (y > 0 ? Math.min(1, v.x / 0.0425) : 1); if (y > 0.5) v.y -= 0.02 * w * w; };
  return DOS(G(T(coussin(0.085, 0.215, 0.385, 0.034, fn, Q.vinyle, [6, 10, 16]), [-0.012, 0.715, 0]), ...[-0.085, 0.085].map((z) => S.rod([-0.018, 0.56, z], [-0.018, 0.64, z], 0.0065, 'zinc', 12))));
}
function coqueDos() {
  const c = conge([[-0.2, -0.045, 0.03], [0.2, -0.045, 0.03], [0.235, 0.14, 0.06], [0.232, 0.36, 0.08], [0.17, 0.57, 0.07], [-0.17, 0.57, 0.07], [-0.232, 0.36, 0.08], [-0.235, 0.14, 0.06]], 0, 6);
  // Ferrures latérales d'articulation.
  const g = G(tx(c, 0.014, Q.plastique, { x: -0.052, bevel: 0.004 }));
  for (const s of [-1, 1]) g.add(tz(conge([[-0.062, -0.075, 0.02], [0.012, -0.075, 0.02], [0.012, 0.03, 0.02], [-0.03, 0.12, 0.02], [-0.062, 0.12, 0.01]], 0, 4), 0.004, 'black', { z: s * 0.236 }));
  return DOS(g);
}
function boiteDocuments() {
  const c = (k) => conge([[-0.17 * k, 0.09, 0.03], [0.17 * k, 0.09, 0.03], [0.18 * k, 0.3, 0.05], [0.13 * k, 0.45, 0.03], [-0.13 * k, 0.45, 0.03], [-0.18 * k, 0.3, 0.05]], 0, 5);
  const g = G(tx(c(1), 0.018, Q.plastique, { x: -0.074, bevel: 0.004 }), tx(c(0.93), 0.012, Q.plastique, { x: -0.089, bevel: 0.005 }), T(S.box(0.018, 0.022, 0.06, Q.plastique, { r: 0.004 }), [-0.088, 0.452, 0]));
  g.add(T(S.boltSet([[0, 0.12, 0.15], [0, 0.12, -0.15], [0, 0.33, 0.16], [0, 0.33, -0.16]], 0.006, 0.004, 'black', { axis: '-x', washer: false }), [-0.085, 0, 0]));
  return DOS(g);
}
function plateauHaut() {
  const g = G(ty(rr(0.44, 0.47, 0.02, 5, -0.01, 0), 0.004, 'black', { y: 0.172, trous: [rr(0.16, 0.2, 0.02, 4, 0.03, 0), ...[-0.17, 0.17].flatMap((z) => [-0.12, 0, 0.12].map((x) => [x, z, 0.012]))] }));
  for (const s of [-1, 1]) {
    g.add(T(S.box(0.44, 0.026, 0.004, 'black'), [-0.01, 0.16, s * 0.233]));
    g.add(tz(conge([[-0.27, 0.15], [-0.12, 0.15], [-0.14, 0.2, 0.02], [-0.19, 0.295, 0.025], [-0.255, 0.295, 0.025]], 0, 5), 0.005, 'black', { z: s * 0.242, trous: [[-0.215, 0.24, 0.011]] }));
  }
  for (const s of [-1, 1]) g.add(T(S.box(0.004, 0.026, 0.466, 'black'), [s * 0.22 - 0.01, 0.16, 0]));
  return fondre(g);
}
function plateauBas() {
  const g = G(ty(rr(0.4, 0.36, 0.014, 4), 0.004, 'black', { y: 0.038, trous: [rr(0.2, 0.18, 0.03, 4), ...[-0.15, 0.15].flatMap((z) => [-0.17, -0.1, 0.1, 0.17].map((x) => [x, z, 0.0065]))] }));
  for (const s of [-1, 1]) g.add(T(S.box(0.4, 0.016, 0.004, 'black'), [0, 0.046, s * 0.178]));
  // Ciseaux de la suspension MSG65, axes et galets.
  for (const s of [-1, 1]) for (const [a, b, z] of [[-0.15, 0.15, 0.142], [0.15, -0.15, 0.128]]) g.add(hss([a, 0.052, s * z], [b, 0.156, s * z], 0.008, 0.026, 'darkSteel', { r: 0.002, haut: [0, 1, 0] }));
  for (const [x, y] of [[-0.15, 0.052], [0.15, 0.052], [-0.15, 0.156], [0.15, 0.156], [0, 0.104]]) g.add(S.rod([x, y, -0.15], [x, y, 0.15], 0.0075, 'steel', 12));
  g.add(T(S.spring(0.016, 0.0032, 0.2, 9, 'black', { axis: 'x', perTurn: 7, radial: 4 }), [-0.01, 0.075, -0.05]), T(S.spring(0.016, 0.0032, 0.2, 9, 'black', { axis: 'x', perTurn: 7, radial: 4 }), [-0.01, 0.075, 0]));
  return fondre(g);
}
/** Soufflet : trois plis en accordéon, contour à coins ronds. */
function soufflet() {
  const niv = [[0.036, 0], [0.05, 0.016], [0.066, 0.002], [0.083, 0.016], [0.1, 0.002], [0.117, 0.016], [0.134, 0.002], [0.148, 0.01]], c = (e) => rr(0.4 + 2 * e, 0.372 + 2 * e, 0.035, 4), n = c(0).length, pos = [], idx = [];
  niv.forEach(([y, e], j) => { c(e).forEach(([x, z]) => pos.push(x, y, z)); if (j) for (let i = 0; i < n; i++) { const a = (j - 1) * n + i, b = (j - 1) * n + ((i + 1) % n), d = a + n, f = b + n; idx.push(a, d, b, b, d, f); } });
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals();
  const m = T(S.box(0.01, 0.01, 0.01, 'rubber')); m.geometry = g; m.material = m.material.clone(); m.material.side = THREE.DoubleSide; return m;
}
const flasque = (s) => { const c = conge([[-0.29, 0.15, 0.012], [-0.135, 0.15, 0.012], [-0.14, 0.215, 0.03], [-0.185, 0.305, 0.04], [-0.275, 0.305, 0.03]], 0, 6); return G(tz(c, 0.018, Q.plastique, { z: s * 0.26, bevel: 0.005 }), T(S.cyl(0.015, 0.004, 'black', { axis: 'z', seg: 20 }), [-0.215, 0.24, s * 0.274])); };
function accoudoir(s) {
  const fn = (v) => { const u = v.x / 0.16, y = v.y; v.y += 0.012 * (Math.max(0, u) * (0.5 - y / 0.062) - u * u); v.z *= 1 - 0.12 * Math.max(0, u); };
  const z = s * 0.297;
  return G(P(coussin(0.32, 0.062, 0.068, 0.026, fn, Q.vinyle, [14, 6, 6]), [-0.083, 0.452, z], [0, 0, 0.05]), T(S.box(0.29, 0.014, 0.05, Q.plastique, { r: 0.005 }), [-0.09, 0.418, z]),
    P(G(tz(conge([[-0.02, -0.04, 0.015], [0.02, -0.04, 0.015], [0.026, 0.12, 0.02], [-0.026, 0.12, 0.02]], 0, 5), 0.01, 'black', { trous: [rr(0.012, 0.06, 0.005, 3, 0, 0.0)] }), T(S.cyl(0.022, 0.014, 'black', { axis: 'z', seg: 20 }), [0, 0.1, 0])), [-0.228, 0.325, s * 0.281], [0, 0, 0.16]),
    T(S.cyl(0.006, 0.02, 'zinc', { axis: 'z', seg: 6 }), [-0.226, 0.305, s * 0.288]));
}
function rails() {
  const g = G();
  for (const z of [-0.145, 0.145]) {
    g.add(T(P(S.extrude([[-0.02, 0], [0.02, 0], [0.02, 0.014], [0.0165, 0.014], [0.0165, 0.0035], [-0.0165, 0.0035], [-0.0165, 0.014], [-0.02, 0.014]], 0.38, 'zinc'), null, [0, PI / 2, 0]), [0, 0, z]), T(P(S.extrude([[-0.0145, 0.005], [0.0145, 0.005], [0.0145, 0.035], [-0.0145, 0.035]], 0.36, 'darkSteel'), null, [0, PI / 2, 0]), [0.005, 0, z]));
    for (const x of [-0.1, -0.05, 0.05, 0.1]) g.add(T(S.box(0.014, 0.0012, 0.008, 'black'), [x, 0.0352, z]));
  }
  return fondre(g);
}
function ceinture() {
  const g = G(T(S.box(0.05, 0.075, 0.03, 'black', { r: 0.008 }), [-0.2, 0.215, 0.296]), tz(conge([[-0.215, 0.13, 0.01], [-0.185, 0.13, 0.01], [-0.185, 0.2], [-0.215, 0.2]], 0, 4), 0.004, 'zinc', { z: 0.279 }));
  // Brin rétractable ramené sur l'assise, languette dans la boucle.
  const L = [[-0.2, 0.245, 0.297], [-0.17, 0.315, 0.262], [-0.13, 0.334, 0.215], [-0.09, 0.318, 0.12], [-0.08, 0.312, 0], [-0.09, 0.318, -0.12], [-0.13, 0.336, -0.21], [-0.165, 0.322, -0.262]];
  g.add(sangle(L, 0.046));
  g.add(P(G(T(S.box(0.056, 0.085, 0.026, 'black', { r: 0.006 }), [0, 0, 0]), T(S.box(0.03, 0.022, 0.004, C.rouge), [0, 0.018, -0.0135])), [-0.185, 0.275, -0.277], [-0.35, 0, 0]), tz(conge([[-0.21, 0.13, 0.01], [-0.17, 0.13, 0.01], [-0.17, 0.25], [-0.21, 0.25]], 0, 4), 0.004, 'zinc', { z: -0.272 }));
  return g;
}
function sangle(pts, w) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), n = 40, pos = [], idx = [], e = 0.0012, X = new THREE.Vector3(1, 0, 0);
  for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), u = X.clone().addScaledVector(t, -X.dot(t)).normalize(), k = t.clone().cross(u); for (const [a, b] of [[-1, 1], [1, 1], [1, -1], [-1, -1]]) { const q = p.clone().addScaledVector(u, (a * w) / 2).addScaledVector(k, b * e); pos.push(q.x, q.y, q.z); } if (i) for (let j = 0; j < 4; j++) { const a = (i - 1) * 4 + j, b = (i - 1) * 4 + ((j + 1) % 4); idx.push(a, b, a + 4, b, b + 4, a + 4); } }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g = g.toNonIndexed(); g.computeVertexNormals();
  const m = T(S.box(0.01, 0.01, 0.01, Q.sangle)); m.geometry = g; m.material = m.material.clone(); m.material.side = THREE.DoubleSide; return m;
}

export function P061(api, { accoudoirs = true } = {}) {
  const p = (r, o, e, opt) => api.part(r, o, e, opt);
  p('20', rails(), [0, -0.12, 0]);
  p('23', fondre(...[-0.145, 0.145].flatMap((z) => [-0.12, 0.12].map((x) => G(T(S.bolt(0.008, 0.024, 'zinc'), [x, 0.0425, z]), T(S.nut(0.013, 0.0065, 'zinc'), [x, 0.0065, z]))))), [0, -0.2, 0]);
  p('17', plateauBas(), [0, -0.05, 0]);
  p('13', soufflet(), [0.55, 0, 0]);
  p('18', G(S.rod([-0.14, 0.062, 0.055], [-0.02, 0.1, 0.055], 0.0135, 'black', 16), S.rod([-0.03, 0.097, 0.055], [0.12, 0.144, 0.055], 0.0055, 'chrome', 12), T(S.ring(0.011, 0.005, 0.018, 'black', { axis: 'z', seg: 16 }), [-0.142, 0.061, 0.055]), T(S.ring(0.011, 0.005, 0.018, 'black', { axis: 'z', seg: 16 }), [0.122, 0.145, 0.055])), [0, 0.02, 0.35]);
  p('10', plateauHaut(), [0, 0.12, 0]);
  p('25', G(...[-0.15, 0.15].map((z) => T(S.box(0.05, 0.005, 0.02, 'plastic', { r: 0.002 }), [0.15, 0.1765, z]))), [0.15, 0.2, 0]);
  p('9', G(cable([[-0.178, 0.1625, 0.055], [-0.14, 0.164, 0.05], [-0.07, 0.1665, 0.025], [0.03, 0.1665, 0.03], [0.112, 0.1625, 0.05]], 0.0035, { pas: 4 }), T(S.box(0.03, 0.016, 0.022, 'black'), [0.125, 0.163, 0.05]), T(S.box(0.03, 0.016, 0.02, 'black'), [-0.19, 0.163, 0.055])), [0, 0.16, 0.2]);
  p('24', G(cable([[-0.205, 0.155, 0.075], [-0.24, 0.13, 0.09], [-0.255, 0.075, 0.1], [-0.235, 0.045, 0.11]], 0.004, { pas: 4 }), T(S.box(0.035, 0.018, 0.022, 'black'), [-0.225, 0.04, 0.112]), T(S.box(0.026, 0.018, 0.022, 'black'), [-0.2, 0.158, 0.072])), [-0.25, 0, 0.1]);
  p('15', G(T(S.box(0.03, 0.06, 0.13, Q.plastique, { r: 0.008 }), [0.215, 0.122, 0]), T(S.cyl(0.013, 0.012, 'black', { axis: 'x', seg: 18 }), [0.234, 0.124, 0.035]), T(S.box(0.004, 0.02, 0.045, 'white'), [0.2315, 0.126, -0.02])), [0.2, 0, 0]);
  p('14', G(T(S.box(0.016, 0.022, 0.11, Q.plastique, { r: 0.006 }), [0.24, 0.088, 0]), S.rod([0.2, 0.09, 0], [0.24, 0.089, 0], 0.006, 'black', 10)), [0.3, 0, 0]);
  p('19', G(tuyau([[0.12, 0.028, -0.145], [0.225, 0.028, -0.145], [0.235, 0.03, -0.06], [0.235, 0.03, 0.06], [0.225, 0.028, 0.145], [0.12, 0.028, 0.145]], 0.0055, 'black', { rc: 0.03, radial: 10 }), T(S.box(0.035, 0.018, 0.075, Q.plastique, { r: 0.007 }), [0.24, 0.03, 0])), [0.25, -0.1, 0]);
  p('2', memo('assise', assise).clone(), [0.1, 0.3, 0]);
  p('4', coqueDos(), [-0.15, 0.25, 0]);
  p('1', memo('dossier', dossier).clone(), [0.15, 0.4, 0]);
  p('3', memo('rallonge', rallonge).clone(), [0.05, 0.6, 0]);
  p('7', boiteDocuments(), [-0.4, 0.25, 0]);
  p('5', DOS(G(T(S.cyl(0.026, 0.022, 'plastic', { axis: 'z', seg: 28 }), [-0.02, 0.17, -0.252]), T(S.gear(0.026, 0.028, 20, 0.014, 'plastic', { axis: 'z' }), [-0.02, 0.17, -0.254]))), [0, 0.25, -0.3]);
  p('6', G(...[-1, 1].map((s) => G(T(S.cyl(0.0075, 0.03, 'zinc', { axis: 'z', seg: 14 }), [-0.215, 0.24, s * 0.248]), T(S.cyl(0.014, 0.008, 'zinc', { axis: 'z', seg: 6 }), [-0.215, 0.24, s * 0.232])))), [0, 0.2, 0]);
  p('26', G(T(S.gear(0.03, 0.034, 24, 0.006, 'darkSteel', { axis: 'z' }), [-0.215, 0.24, 0.2475]), tz(conge([[-0.225, 0.225, 0.006], [-0.17, 0.195, 0.006], [-0.165, 0.21, 0.006], [-0.21, 0.255, 0.006]], 0, 4), 0.004, 'black', { z: 0.2475 })), [0, 0.1, 0.35]);
  p('22', G(tuyau([[-0.2, 0.225, 0.283], [-0.14, 0.2, 0.287], [-0.05, 0.185, 0.29]], 0.006, 'black', { rc: 0.02, radial: 10 }), P(T(S.box(0.09, 0.02, 0.012, 'plastic', { r: 0.005 })), [-0.07, 0.189, 0.29], [0, 0, -0.17])), [0, 0, 0.35]);
  p('8', flasque(1), [0, 0.1, 0.25]); p('8', flasque(-1), [0, 0.1, -0.25], { noLabel: true });
  if (accoudoirs) { p('11', accoudoir(-1), [0, 0.2, -0.35]); p('12', accoudoir(1), [0, 0.2, 0.35]); }
  p('21', ceinture(), [0, 0.35, 0]);
  p('16', fondre(...[[-0.15, -0.155], [0.15, -0.155], [-0.15, 0.155], [0.15, 0.155]].map(([x, z]) => T(S.cyl(0.0115, 0.013, 'plastic', { axis: 'z', seg: 16 }), [x, 0.052, z]))), [0, -0.1, 0.15]);
  p('16', fondre(...[[-0.15, -0.155], [0.15, -0.155], [-0.15, 0.155], [0.15, 0.155]].map(([x, z]) => T(S.cyl(0.0115, 0.013, 'plastic', { axis: 'z', seg: 16 }), [x, 0.156, z]))), [0, 0.1, 0.15], { noLabel: true });
  p('16', fondre(...[-0.13, 0.13].flatMap((x) => [-0.12, 0.12].map((z) => T(S.bolt(0.008, 0.014, 'zinc'), [x, 0.174, z])))), [0, 0.2, -0.15], { noLabel: true });
  // Trousse de la ligne 27 : enrouleur, sangle et pêne posés le long du dossier (encadré de la page 36).
  p('27', DOS(G(T(S.box(0.04, 0.06, 0.028, 'black', { r: 0.008 }), [-0.04, 0.06, 0.262]), tz(conge([[-0.055, -0.03, 0.01], [-0.025, -0.03, 0.01], [-0.025, 0.05], [-0.055, 0.05]], 0, 4), 0.004, 'zinc', { z: 0.247 }))), [0, 0.2, 0.45]);
  return { view: { dir: [0.9, 0.5, 0.75] } };
}

/** Pied du siège 625-2089 : colonne en tôle pliée, semelle et platine (page 34). */
function pied() {
  const g = G(ty(rr(0.47, 0.4, 0.02, 5), 0.008, C.rouge, { y: 0.004, trous: [[-0.21, 0.13, 0.0045], [0.21, 0.13, 0.0045], [-0.21, -0.13, 0.0045], [0.21, -0.13, 0.0045]] }), ty(rr(0.36, 0.38, 0.02, 5), 0.008, C.rouge, { y: 0.238 }));
  g.add(ty(rr(0.25, 0.27, 0.03, 6), 0.228, C.rouge, { y: 0.12, trous: [rr(0.24, 0.26, 0.026, 5)] }));
  g.add(cordon([...rr(0.255, 0.275, 0.032, 4).map(([x, z]) => [x, 0.0095, z]), [0.1275, 0.0095, 0.1055]], 0.008, C.rouge));
  return fondre(g);
}
/** Poses (x, z, cap) relevées sur le plan de la page 160 : dossier contre la tôle avant, regard vers la façade de la cabine. */
export const SIEGES = { P059: [-3.27, 0.475, PI - 0.2], P063: [-3.29, -0.541, PI] };
// Entre la console et la joue gauche il reste 0,59 m : le siège du passager y tient sans ses accoudoirs démontables (0,66 m avec).
function pose(api, id, refSiege) {
  const [x, z, a] = SIEGES[id], y0 = CAB.sol, ca = Math.cos(a), sa = Math.sin(a), m = ([u, v]) => [x + u * ca + v * sa, z - u * sa + v * ca];
  api.part('1', T(memo('pied', pied).clone(), [x, y0, z], [0, a, 0]), [0, -0.25, 0]);
  api.part(refSiege, sous(api, 'P061', [x, y0 + 0.242, z], [0, a, 0], { accoudoirs: id === 'P059' }, [-0.44, 0.27, 0, 1.07, -0.33, 0.33]), [0, 0.35, 0]);
  const d = 0.0079, haut = [-0.12, 0.12].flatMap((u) => [-0.145, 0.145].map((v) => m([u, v]))), bas = [-0.21, 0.21].flatMap((u) => [-0.13, 0.13].map((v) => m([u, v])));
  serie(api, '3', rondelleGeo(d, 0.0016), [...haut.map(([p, q]) => [[p, y0 + 0.234, q], [0, -1, 0]]), ...bas.map(([p, q]) => [[p, y0 + 0.008, q], [0, 1, 0]])], 0.06);
  serie(api, '2', boulonGeo(d, 0.0254), [...haut.map(([p, q]) => [[p, y0 + 0.2324, q], [0, -1, 0]]), ...bas.map(([p, q]) => [[p, y0 + 0.0096, q], [0, 1, 0]])], 0.12);
  serie(api, '6', ecrouGeo(d), bas.map(([p, q]) => [[p, y0 - 0.006, q], [0, -1, 0]]), 0.1);
  return { view: { dir: [-0.85, 0.5, id === 'P059' ? 0.85 : -0.85] } };
}
export const P059 = (api) => pose(api, 'P059', '5');
export const P063 = (api) => pose(api, 'P063', '4');
