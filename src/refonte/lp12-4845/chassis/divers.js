// P203 verrou de cassette, P217 et P219 cales de roue.
import { THREE, S, G, T, C, fondre, tourne, finsDeFil, PI, PO, sous } from '../commun.js';
import { mat } from '../../../viewer/materials.js';
import { p, copie, rondelle } from './outils.js';

const V = (q) => new THREE.Vector3(...q);
const fil = (l, r, m, n = 32, ferme = false, k = 5) => { const o = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(l.map(V), ferme, 'centripetal'), n, r, k, ferme), mat(m)); o.geometry.userData.edgeAngle = 80; return ferme ? o : finsDeFil(o); };
/** Verrou : pion conique soudé dans une équerre à œil. Pion vers −z ; appui de l'équerre sur la tôle en z = −0,0126. */
export function P203(api) {
  const m = C.rouge, z0 = -0.0126, t = 0.0064;
  const eq = S.extrude([[-0.019, -0.024], [0.019, -0.024], [0.019, 0.026], [0.0165, 0.045], ...Array.from({ length: 9 }, (_, i) => { const a = (PI * (1 + i)) / 10; return [0.0165 * Math.cos(a), 0.047 + 0.0125 * Math.sin(a)]; }), [-0.0165, 0.045], [-0.019, 0.026]], t, m, { holes: [[0, 0.043, 0.0095]] });
  const patte = S.extrude([[-0.019, 0], [0.019, 0], [0.019, 0.014], ...Array.from({ length: 9 }, (_, i) => { const a = (PI * i) / 8; return [0.019 * Math.cos(a), 0.018 + 0.017 * Math.sin(a)]; }), [-0.019, 0.014]], t, m, { holes: [[0, 0.018, 0.0088]] });
  api.part('1', fondre(tourne([[0, -0.118], [0.0055, -0.1175], [0.0085, -0.115], [0.0222, -0.082], [0.0222, z0 + 0.001]], 'steel', 'z', null, 24), T(eq, [0, 0, z0 + t / 2]), T(patte, [0, -0.0208, z0 + t * 0.5], [PI / 2, 0, 0]),
    T(S.weldRing(0.0225, 0.005, m, { axis: 'z' }), [0, 0, z0 - 0.0005])), [0, 0, 0]);
  // Lanière : bague dans la patte, câble de 1,25 pi, bague dans la goupille.
  const cap = z0 + t + 0.018;                       // centre du trou de la patte
  const bA = [], bB = [];
  for (let i = 0; i < 18; i++) { const a = (i * PI) / 9; bA.push([0, -0.0235 + 0.0098 * Math.cos(a) - 0.004, cap + 0.0085 + 0.0098 * Math.sin(a)]); bB.push([0.0245 + 0.009 * Math.cos(a), 0.0335 + 0.0025 * Math.cos(a), 0.021 + 0.009 * Math.sin(a)]); }
  // Goupille « bêta » passée dans l'œil de l'équerre : branche droite dans l'œil, branche ondulée dehors.
  const zc = z0 + t;
  api.part('2', fil([[0.001, 0.0405, zc - 0.03], [0.001, 0.0405, zc], [0.001, 0.0405, zc + 0.022], [0.005, 0.0415, zc + 0.031], [0.0125, 0.0425, zc + 0.031], [0.0155, 0.0425, zc + 0.022], [0.0085, 0.0425, zc + 0.012], [0.0045, 0.0425, zc + 0.004], [0.0105, 0.043, zc - 0.0005], [0.0145, 0.0435, zc + 0.0015]].map(([a, b, c], i) => (i < 2 ? [a, b, c] : [a + (i > 2 ? 0.002 : 0), b, c + 0.0015])), 0.00198, 'zinc', 32), [0, 0.05, 0.05]);
  const a0 = V([0, -0.0235 - 0.004, cap + 0.0183]), b0 = V([0.0335, 0.0365, 0.021]);
  const dA = V([0.25, -0.75, 0.6]).normalize(), dB = V([0.9, -0.1, 0.45]).normalize();
  const sA = a0.clone().addScaledVector(dA, 0.007), sB = b0.clone().addScaledVector(dB, 0.007);
  const manchon = (q, d) => { const o = G(tourne([[0.0021, -0.0065], [0.0036, -0.0062], [0.0038, -0.003], [0.0033, 0], [0.0038, 0.003], [0.0036, 0.0062], [0.0021, 0.0065]], 'castAlu', 'y', null, 14)); o.position.copy(q); o.quaternion.setFromUnitVectors(V([0, 1, 0]), d); return o; };
  api.part('3', fondre(manchon(sA, dA), manchon(sB, dB)), [0.05, 0.02, 0.03]);
  const c = [a0.clone().addScaledVector(dA, 0.002), sA, a0.clone().addScaledVector(dA, 0.022), V([0.018, -0.105, 0.07]), V([0.058, -0.108, 0.085]), V([0.088, -0.062, 0.078]), V([0.08, 0.0, 0.056]), b0.clone().addScaledVector(dB, 0.024), sB, b0.clone().addScaledVector(dB, 0.002)];
  api.part('4', G(fil(c.map((q) => q.toArray()), 0.0016, 'steel', 36), fil(bA, 0.0016, 'steel', 14, true), fil(bB, 0.0016, 'steel', 14, true)), [0.08, -0.03, 0.03]);
  return { view: { dir: [0.75, 0.45, 0.9] } };
}

// ---------------------------------------------------------------- cales de roue
const DEC = 0.26, X0 = -3.82 - DEC;                 // tôle arrière de la cabine (repère propre des assemblages arrière)
/** Profil de la cale (coupe C de la page 194) : (u vers l'arrière, v vers le haut). */
function cale() {
  return copie('cale', () => {
    const dehors = [[0, 0], [0.004, 0.2, 0.006], [0.028, 0.212, 0.008], [0.07, 0.196, 0.006], [0.115, 0.168, 0.008], [0.122, 0.12, 0.012], [0.098, 0.1], [0.072, 0.074], [0.047, 0.043], [0.026, 0.012], [0.02, 0, 0.004]];
    const pts = []; const L = dehors.length;
    dehors.forEach((q, i) => { const r = q[2] || 0; if (!r) { pts.push([q[0], q[1]]); return; } const a = dehors[(i + L - 1) % L], b = dehors[(i + 1) % L]; const f = (k) => { const d = Math.hypot(k[0] - q[0], k[1] - q[1]); return [q[0] + ((k[0] - q[0]) * r) / d, q[1] + ((k[1] - q[1]) * r) / d]; }; const A = f(a), B = f(b); for (let j = 0; j <= 4; j++) { const t = j / 4; pts.push([(1 - t) ** 2 * A[0] + 2 * t * (1 - t) * q[0] + t * t * B[0], (1 - t) ** 2 * A[1] + 2 * t * (1 - t) * q[1] + t * t * B[1]]); } });
    const joue = (z) => T(S.extrude(pts, 0.036, C.jauneCat), [0, 0, z]);
    // Creux central de préhension avec barre-poignée ronde.
    const milieu = [[0, 0], [0.004, 0.2], [0.02, 0.2], [0.034, 0.112], [0.098, 0.1], [0.072, 0.074], [0.047, 0.043], [0.026, 0.012], [0.02, 0]];
    const crans = [0.18, 0.4, 0.62, 0.84].map((t) => { const x = 0.026 + 0.09 * t, y = 0.012 + 0.1 * t ** 0.9; return T(S.box(0.007, 0.007, 0.166, C.jauneCat, { r: 0.001 }), [x + 0.0005, y - 0.001, 0], [0, 0, 0.8]); });
    return fondre(joue(-0.067), joue(0.067), T(S.extrude(milieu, 0.1, C.jauneCat), [0, 0, 0]), T(S.cyl(0.008, 0.1, C.jauneCat, { axis: 'z', seg: 18 }), [0.082, 0.158, 0]), ...crans);
  });
}
export function P219(api) {
  const m = C.rouge;
  for (const s of [1, -1]) {
    const z = s * 0.48, n = { noLabel: s < 0 }, V8 = [[0.055, 1.105], [-0.055, 1.105], [0.055, 0.93], [-0.055, 0.93]];
    // Support soudé à la tôle : patte pliée en haut, appui en bas ; la cale est inclinée comme sur la coupe.
    const patte = (y0, w, a) => G(T(S.box(0.0064, 0.05, w, m, { r: 0.001 }), [X0 - 0.0032, y0, z]), T(S.box(a, 0.0064, w, m, { r: 0.001 }), [X0 - a / 2, y0 + 0.0218, z]), T(S.box(0.0064, 0.05, w, m, { r: 0.001 }), [X0 - a - 0.0032, y0, z]));
    api.part('1', fondre(patte(1.105, 0.17, 0.04), T(S.box(0.0095, 0.05, 0.17, m, { r: 0.001 }), [X0 - 0.00475, 0.93, z]), S.weld([[X0 - 0.002, 1.131, z - 0.08], [X0 - 0.002, 1.131, z + 0.08]], 0.007, m), S.weld([[X0 - 0.004, 0.956, z - 0.08], [X0 - 0.004, 0.956, z + 0.08]], 0.007, m)), [0.12, 0, 0], n);
    const inc = Math.atan((0.0464 - 0.0095) / 0.175), g = G(); // bac : tôle de fond, crochet du haut, rebord du bas
    const bac = fondre(T(S.box(0.0036, 0.262, 0.2, 'zinc', { r: 0.0008 }), [-0.0018, 0.121, 0]), T(S.box(0.036, 0.0036, 0.2, 'zinc', { r: 0.0008 }), [-0.02, -0.0082, 0]), T(S.box(0.0036, 0.016, 0.2, 'zinc', { r: 0.0008 }), [-0.0382, -0.002, 0]),
      T(S.box(0.016, 0.0036, 0.12, 'zinc', { r: 0.0008 }), [-0.0095, 0.2502, 0]), T(S.box(0.0036, 0.028, 0.12, 'zinc', { r: 0.0008 }), [-0.0165, 0.238, 0]));
    const yb = 0.905, xb = X0 - 0.0095 - 0.0002;
    const poser = (o, d = [0, 0, 0]) => { const h = G(o); h.position.set(...d); const k = G(h); k.position.set(xb + (0.93 - yb) * Math.tan(inc), yb, z); k.rotation.z = inc; return k; };
    api.part('3', poser(bac), [-0.15, 0, 0], n);
    const c = G(cale()); c.rotation.y = PI; // u vers −x
    api.part('2', poser(c, [-0.0038, -0.0062, 0]), [-0.35, 0.05, 0], n);
    // Quatre vis à tête bombée par cale, têtes dans le bac, à travers les pattes.
    V8.forEach(([dz, y], i) => {
      const x = xb - (y - 0.93) * Math.tan(inc) - 0.0038 / Math.cos(inc), q = [x, y, z + dz], D = [-Math.cos(inc), -Math.sin(inc), 0];
      api.part('5', rondelle(0.0125, 0.0052, 0.002, q, D), [-0.2, 0, 0], { noLabel: s < 0 || i > 0 });
      const v = copie('bhcs38', () => fondre(tourne([[0, -0.0317], [0.0044, -0.0317], [0.00476, -0.031], [0.00476, 0], [0.0088, 0], [0.0088, 0.0012], [0.007, 0.0038], [0.0042, 0.005], [0.0036, 0.005], [0.0032, 0.003], [0, 0.003]], 'zinc', 'y', null, 16)));
      v.position.set(q[0] + D[0] * 0.002, q[1] + D[1] * 0.002, q[2]); v.quaternion.setFromUnitVectors(V([0, 1, 0]), V(D));
      api.part('4', G(v), [-0.27, 0, 0], { noLabel: s < 0 || i > 0 });
    });
  }
  return { view: { dir: [-0.8, 0.45, 0.6] } };
}
export function P217(api) { api.part('1', sous(api, 'P219'), [0, 0, 0]); return { view: { dir: [-0.8, 0.45, 0.6] } }; }
