// F04 : vue générale. Panier, attelage, console et son pied, réservoir d'aspiration, boyaux de raccordement.
// Le sol du modèle SolidWorks est à -0,02 m : toute la machine est relevée d'autant.
import { S, THREE, M, G, T, P, PI, rad, V, fondre, rr, arc, conge, tz, tx, ty, bloc, hss, pliage, vis, visDir, tourne, soud, tuyau, boyauPts, corde, versAxe, barre, imprime, autocollant, INCL, PIED, duMat } from './outils.js';
import { ballon, duBanc, COFFRET } from './plancher.js';
import { boyaux, MONTE } from './boyaux.js';
import { finirChassis, finirMat, finirCuve } from './finitions.js';

const SOL = 0.02;
/** Tôle perforée de trous oblongs en quinconce (photos du panier), plan XY. */
function tolePerforee(x0, x1, y0, y1, z, m) {
  const f = new THREE.Shape([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((p) => new THREE.Vector2(...p)));
  const px = 0.066, py = 0.036, L = 0.021, r = 0.0095, nx = Math.floor((x1 - x0 - 0.05) / px), ny = Math.floor((y1 - y0 - 0.05) / py);
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx - (j % 2); i++) {
    const x = (x0 + x1) / 2 + (i - (nx - (j % 2)) / 2) * px, y = (y0 + y1) / 2 + (j - ny / 2) * py, h = [];
    for (const [s, a0] of [[1, 90], [-1, 270]]) for (let k = 0; k <= 3; k++) { const a = rad(a0 - (180 * k) / 3); h.push(new THREE.Vector2(x + s * (L - r) + r * Math.cos(a), y + r * Math.sin(a))); }
    f.holes.push(new THREE.Path(h));
  }
  const g = new THREE.ExtrudeGeometry(f, { depth: 0.003, bevelEnabled: false, curveSegments: 1 }); g.translate(0, 0, z - 0.0015);
  return new THREE.Mesh(g, S.box(1, 1, 1, m).material);
}
function panier() {
  const m = 'red', W = 0.0508, t = (a, b, o) => hss(a, b, W, W, m, { t: 0.0048, ...o }), g = G();
  // plancher : cadre de tubes 2 × 2, plats et tôle striée
  for (const z of [-0.486, 0.483]) g.add(t([-2.883, 0.413, z], [-2.173, 0.413, z]));
  for (const x of [-2.2, -2.52]) g.add(t([x, 0.413, -0.46], [x, 0.413, 0.457]));
  g.add(t([-2.857, 0.413, -0.46], [-2.857, 0.413, 0.457]));
  g.add(bloc(-2.832, -2.226, 0.4385, 0.446, -0.515, 0.512, 'steel', 0.001));
  { const n = 17, k = 28, geo = new THREE.InstancedMesh(new THREE.BoxGeometry(0.022, 0.0016, 0.0045), S.box(1, 1, 1, 'steel').material, n * k); const o = new THREE.Object3D(); let q = 0; for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) { o.position.set(-2.81 + i * 0.035, 0.4466, -0.49 + j * 0.0363); o.rotation.set(0, (i + j) % 2 ? 0.785 : -0.785, 0); o.updateMatrix(); geo.setMatrixAt(q++, o.matrix); } g.add(geo); }
  for (const s of [1, -1]) {
    const z = s * 0.541;
    // montants, traverses, poteau du support de boyau, tôle perforée
    g.add(t([-2.852, 0.44, z], [-2.852, 1.4915, z]), t([-2.375, 0.44, z], [-2.375, 1.4915, z]), t([-2.8266, 1.466, z], [-2.4004, 1.466, z]), t([-2.8266, 1.0, z], [-2.4004, 1.0, z]), t([-2.61, 1.0254, z], [-2.61, 1.4406, z]), t([-2.883, 0.413, s * 0.541], [-2.35, 0.413, s * 0.541]));
    g.add(tolePerforee(-2.85, -2.377, 0.47, 1.487, s * 0.5135, M.tolePercee), bloc(-2.826, -2.401, 0.521, 0.527, s * 0.517, s * 0.55, m));
    for (const y of [0.4395, 0.975, 1.4405]) g.add(soud([[-2.826, y, s * 0.567], [-2.88, y, s * 0.567]], 0.006), soud([[-2.4, y, s * 0.567], [-2.352, y, s * 0.567]], 0.006));
    // main courante, crochet de boyau à gousset
    g.add(tuyau([[-2.875, 1.475, z], [-2.94, 1.475, z], [-2.94, 1.07, z], [-2.875, 0.985, z]], 0.0095, m, { rc: 0.03 }));
    g.add(bloc(-2.638, -2.59, 1.245, 1.252, s * 0.566, s * 0.742, m, 0.002), tx([[s * 0.566, 1.245], [s * 0.735, 1.245], [s * 0.566, 1.12]], 0.007, m, { x: -2.614 }), tz(conge([[-2.638, 1.18], [-2.59, 1.18], [-2.59, 1.4, 0.023], [-2.638, 1.4, 0.023]]), 0.008, m, { z: s * 0.746 }));
    // bras boulonné au réservoir, gousset et chapes articulés sur le châssis (axes)
    g.add(t([-2.352, 0.99, z], [-2.21, 0.99, z]), bloc(-2.285, -2.19, 0.915, 1.055, s * 0.511, s * 0.5178, m, 0.002), vis([[-2.27, 0.935, s * 0.518], [-2.27, 1.035, s * 0.518]], 0.0127, { axis: s > 0 ? 'z' : '-z' }));
    g.add(tz(conge([[-2.36, 0.44], [-2.2, 0.44], [-1.96, 0.605, 0.03], [-1.895, 0.655, 0.045], [-1.945, 0.71, 0.045], [-2.36, 0.765]]), 0.0127, m, { z: s * 0.5195, trous: [[-1.94, 0.655, 0.0115]] }), T(S.cyl(0.011, 0.09, 'zinc', { axis: 'z', seg: 18 }), [-1.94, 0.655, s * 0.505]), T(S.nut(0.034, 0.016, 'zinc', { axis: 'z' }), [-1.94, 0.655, s * 0.534]));
    for (const d of [-0.022, 0.022]) g.add(tz(conge([[-2.172, 0.385], [-2.106, 0.385, 0.03], [-2.075, 0.42, 0.03], [-2.106, 0.455, 0.03], [-2.172, 0.455]]), 0.0127, m, { z: s * 0.49 + d, trous: [[-2.106, 0.42, 0.0165]] }));
    g.add(T(S.cyl(0.0158, 0.085, 'zinc', { axis: 'z', seg: 20 }), [-2.106, 0.42, s * 0.49]), T(S.cyl(0.023, 0.006, 'zinc', { axis: 'z', seg: 20 }), [-2.106, 0.42, s * 0.5355]));
  }
  g.add(bloc(-2.892, -2.8825, 0.388, 0.49, -0.07, 0.057, m, 0.002));
  return g;
}
/** Attelage à crochet pivotant 5 tonnes. */
function attelage() {
  const m = 'blackCast', x = -2.892, y = 0.44, z = -0.006;
  const c = [...arc(0, 0, 0.052, 60, -165, 22), ...arc(0, 0, 0.024, -165, 45, 20)];
  return T(G(T(tx(conge([[-0.056, -0.06, 0.012], [0.056, -0.06, 0.012], [0.056, 0.055, 0.012], [-0.056, 0.055, 0.012]]), 0.014, m, { trous: [[-0.04, 0.032, 0.007], [0.04, 0.032, 0.007], [-0.04, -0.038, 0.007], [0.04, -0.038, 0.007]] }), [-0.007, 0, 0]),
    vis([[-0.014, 0.032, -0.04], [-0.014, 0.032, 0.04], [-0.014, -0.038, -0.04], [-0.014, -0.038, 0.04]], 0.0127, { axis: '-x' }),
    T(tz(c, 0.036, m, { bevel: 0.005 }), [-0.092, -0.008, 0], [0, PI, 0]), T(S.box(0.05, 0.055, 0.04, m, { r: 0.008 }), [-0.035, -0.012, 0]), T(S.box(0.026, 0.03, 0.036, m, { r: 0.006 }), [-0.046, 0.045, 0]),
    // verrou à charnière, axe et goupille à chaînette
    tz(conge([[-0.03, 0.03, 0.01], [-0.03, 0.082, 0.02], [-0.085, 0.094, 0.02], [-0.135, 0.06, 0.02], [-0.125, 0.03, 0.01], [-0.1, 0.05, 0.02], [-0.06, 0.05, 0.02]]).reverse(), 0.042, m, { bevel: 0.004 }), T(S.cyl(0.008, 0.07, 'zinc', { axis: 'z', seg: 16 }), [-0.045, 0.058, 0]), T(S.cyl(0.005, 0.075, 'zinc', { axis: 'z', seg: 12 }), [-0.075, 0.074, 0]), T(S.torus(0.016, 0.002, 'zinc', { axis: 'x' }), [-0.075, 0.09, 0.034]),
    tuyau([[-0.03, 0.07, 0.024], [-0.03, 0.112, 0.024], [-0.075, 0.112, 0.024], [-0.075, 0.085, 0.024]], 0.003, 'zinc', { rc: 0.01, radial: 8 })), [x, y, z]);
}

// ---- console à distance : pied (rep. 6 de la liste) et pupitre IP67 (rep. 7)
const CONS = [-0.35, 0, 1.72], HT = 0.82;
function pied() {
  const m = 'red', g = G(ty(rr(0.4, 0.36, 0.003, 1), 0.003, m, { y: HT }));
  for (const s of [1, -1]) g.add(bloc(-0.2, 0.2, HT - 0.012, HT + 0.018, s * 0.177, s * 0.18, m, 0.001), bloc(s * 0.197, s * 0.2, HT - 0.012, HT + 0.018, -0.18, 0.18, m, 0.001));
  const b = [];
  for (const [a, c] of [[1, 1], [-1, 1], [-1, -1], [1, -1]]) {
    const h = [a * 0.182, HT - 0.005, c * 0.162], p = [a * 0.245, 0.004, c * 0.222];
    const L = (o) => { const u = V(h).sub(V(p)), l = u.length(), e = S.extrude([[0, 0], [0.032, 0], [0.032, 0.004], [0.004, 0.004], [0.004, 0.032], [0, 0.032]], l, m); e.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), u.normalize()); e.position.copy(V(h)).add(V(p)).multiplyScalar(0.5); return G(o, e); };
    const e = L(); if (a > 0) e.children[0].scale.x = -1; if (c > 0) e.children[0].scale.y = -1; g.add(e);
    b.push([a * 0.2215, 0.32, c * 0.2]);
  }
  for (let i = 0; i < 4; i++) { const p = b[i], q = b[(i + 1) % 4], k = 1.025; g.add(barre(p.map((v, j) => (j === 1 ? v : v * k)), q.map((v, j) => (j === 1 ? v : v * k)), 0.006, m, 12)); }
  return g;
}
const COI = { h0: 0.055, h1: 0.135, w: 0.36, l: 0.33 };
const ap = Math.atan2(COI.h1 - COI.h0, COI.l);
function pupitre() {
  const { h0, h1, w, l } = COI, g = G();
  // caisson en coin, chants roulés
  g.add(tx(conge([[-l / 2, 0], [l / 2, 0], [l / 2, h0], [-l / 2, h1]], 0.006), w, 'lightGrey', { bevel: 0.003 }));
  const face = G();
  // face : u vers la droite, v vers l'arrière ; repères relevés sur la photo du pupitre
  const e = (o, u, v, h = 0) => { face.add(T(G(o), [u, h, -v])); };
  const pl = (cle, a, b, d, u, v, fond = '#1a1b1d') => e(T(imprime(cle, a, b, d, { fond }), [0, 0.0008, 0], [-PI / 2, 0, 0]), u, v);
  const bouton = (r, h) => tourne([[0, 0], [r * 1.12, 0], [r * 1.12, h * 0.14], [r, h * 0.2], [r * 0.92, h * 0.94], [r * 0.8, h], [0, h]], 'black', 'y', undefined, 26);
  for (const [i, [u, v]] of [[-0.122, 0.122], [-0.128, 0.045]].entries()) {
    pl(`pot${i}`, 0.058, 0.058, (c, W, H) => { c.strokeStyle = '#e8e8e2'; c.lineWidth = W * 0.035; c.beginPath(); c.arc(W / 2, H * 0.54, W * 0.36, 0.75 * PI, 2.25 * PI); c.stroke(); c.fillStyle = '#e8e8e2'; c.font = `700 ${H * 0.12}px Arial`; c.textAlign = 'center'; c.fillText(i ? 'PULL-DOWN' : 'ROTATION', W / 2, H * 0.13); c.fillText('0', W * 0.2, H * 0.95); c.fillText('100', W * 0.8, H * 0.95); }, u, v);
    e(bouton(0.0135, 0.02), u, v - 0.002);
  }
  // écran et ses quatre touches
  e(T(S.box(0.078, 0.009, 0.082, 'black', { r: 0.003 }), [0, 0.0045, 0]), -0.028, 0.113);
  e(T(imprime('ecran', 0.062, 0.046, (c, W, H) => { c.fillStyle = '#d7e9f7'; for (let i = 0; i < 5; i++) { c.fillRect(W * 0.06, H * (0.14 + i * 0.15), W * 0.34, H * 0.08); c.fillRect(W * 0.6, H * (0.14 + i * 0.15), W * 0.34, H * 0.08); } c.fillStyle = '#ffffff'; c.fillRect(W * 0.44, H * 0.1, W * 0.12, H * 0.8); c.fillStyle = '#0a2c55'; c.fillRect(0, H * 0.9, W, H * 0.1); }, { fond: '#1d62a8' }), [0, 0.0098, 0], [-PI / 2, 0, 0]), -0.028, 0.12);
  for (let k = 0; k < 4; k++) e(T(S.cyl(0.0055, 0.004, 'grey', { seg: 16 }), [0, 0.0105, 0]), -0.055 + k * 0.018, 0.083);
  // plaque du constructeur, interrupteur et arrêt d'urgence, sélecteur
  e(T(autocollant(0.074), [0, 0.0009, 0], [-PI / 2, 0, 0]), 0.112, 0.128);
  pl('arret', 0.068, 0.048, (c, W, H) => { c.fillStyle = '#e8e8e2'; c.font = `700 ${H * 0.14}px Arial`; c.textAlign = 'center'; c.fillText('START', W * 0.24, H * 0.95); c.fillText('STOP', W * 0.72, H * 0.95); }, 0.112, 0.072);
  e(T(S.box(0.013, 0.012, 0.027, 'red', { r: 0.003 }), [0, 0.006, 0], [0.12, 0, 0]), 0.094, 0.075); e(tourne([[0, 0], [0.009, 0], [0.009, 0.008], [0.0135, 0.011], [0.0135, 0.018], [0.011, 0.021], [0, 0.0215]], 'red', 'y', undefined, 24), 0.127, 0.075);
  e(G(T(S.cyl(0.012, 0.005, 'black', { seg: 22 }), [0, 0.0025, 0]), T(S.box(0.009, 0.014, 0.027, 'black', { r: 0.003 }), [0, 0.011, 0])), 0.112, 0.018);
  // deux claviers à touches éclairées
  const clavier = (nx, ny, u, v, a, b) => { e(T(S.box(a, 0.008, b, 'black', { r: 0.004 }), [0, 0.004, 0]), u, v); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const x = (i - (nx - 1) / 2) * 0.0185, y = (j - (ny - 1) / 2) * 0.026; e(G(T(S.cyl(0.0066, 0.003, 'grey', { seg: 18 }), [0, 0.0085, 0]), T(S.cyl(0.0046, 0.0008, 'lamp', { seg: 16 }), [0, 0.0103, 0])), u + x, v + y); } };
  clavier(4, 2, -0.018, 0.032, 0.085, 0.058); clavier(6, 2, 0.0, -0.068, 0.118, 0.06);
  for (const [cle, u, v, a, b] of [['b1', 0, -0.03, 0.1, 0.009], ['b2', 0, -0.108, 0.1, 0.012], ['b3', -0.018, -0.003, 0.075, 0.008]]) pl(cle, a, b, (c, W, H) => { c.fillStyle = '#b5141a'; c.fillRect(W * 0.3, 0, W * 0.7, H); }, u, v);
  // deux manettes : collerette carrée boulonnée, soufflet, poignée
  for (const [k, u] of [-0.125, 0.128].entries()) { e(G(T(S.box(0.052, 0.005, 0.052, 'black', { r: 0.004 }), [0, 0.0025, 0]), vis([[0.02, 0.005, 0.02], [-0.02, 0.005, 0.02], [0.02, 0.005, -0.02], [-0.02, 0.005, -0.02]], 0.004, { rondelle: false }), T(G(tourne([[0, 0], [0.024, 0], [0.026, 0.006], [0.021, 0.01], [0.022, 0.015], [0.0165, 0.02], [0.0175, 0.025], [0.012, 0.031], [0.012, 0.035], [0.0135, 0.038], [0.0145, 0.062], [0.012, 0.07], [0, 0.072]], 'rubber', 'y', undefined, 28)), [0, 0.005, 0], [k ? 0.03 : -0.04, 0, k ? -0.03 : 0.05])), u, -0.072); }
  g.add(T(G(T(face, [0, 0, 0])), [0, (h0 + h1) / 2 + 0.0032, 0], [ap, 0, 0]));
  // joues latérales et boutons de bridage (photo), prise du câble derrière
  for (const s of [1, -1]) g.add(tx(conge([[-l / 2 - 0.004, -0.004], [l / 2 + 0.004, -0.004], [l / 2 + 0.012, h0 + 0.02, 0.01], [-l / 2 - 0.008, h1 + 0.022, 0.01]]), 0.003, 'grey', { x: s * (w / 2 + 0.006) }), T(tourne([[0, 0], [0.01, 0], [0.01, 0.008], [0.019, 0.01], [0.019, 0.026], [0, 0.028]], 'castAlu', 'x', undefined, 12), [s * (w / 2 + 0.008), 0.055, 0.0], [0, 0, s < 0 ? PI : 0]));
  g.add(T(G(T(S.nut(0.034, 0.012, 'zinc', { axis: 'z' }), [0, 0, 0]), T(S.cyl(0.014, 0.04, 'zinc', { axis: 'z', seg: 20 }), [0, 0, -0.024])), [0, 0.05, -l / 2 - 0.006]));
  return g;
}

/** Câble de la console : prise arrière du pupitre, boucle au sol, par-dessus la chenille, coffret 10. */
function cable() {
  const [x, , z] = CONS, y = HT + 0.056 - SOL, fin = duBanc(0, [COFFRET[0] - 0.166, COFFRET[1] - 0.12, COFFRET[2] + 0.05]), av = duBanc(0, [COFFRET[0] - 0.24, COFFRET[1] - 0.14, COFFRET[2] + 0.05]);
  const r = 0.009, s = -SOL + r;
  // Mou lové à plat sur le sol : deux spires côte à côte, de l'extérieur vers l'intérieur ; la sortie repasse par-dessus.
  const love = []; for (let i = 0; i <= 26; i++) { const a = -PI / 2 - (4 * PI * i) / 26, R = 0.215 - (0.05 * i) / 26; love.push([x - 0.6 + R * Math.cos(a), s + (i > 24 ? 0.004 : 0), z - 0.3 + R * Math.sin(a)]); }
  const c = new THREE.CatmullRomCurve3([[x, y, z - 0.212], [x, y, z - 0.235], [x, y, z - 0.26], [x, y - 0.018, z - 0.292], [x - 0.005, y - 0.07, z - 0.312], [x - 0.02, y - 0.35, z - 0.318], [x - 0.04, 0.17, z - 0.32], [x - 0.055, 0.045, z - 0.335], [x - 0.085, s + 0.006, z - 0.355], [x - 0.2, s, z - 0.43], [x - 0.4, s, z - 0.505], ...love, [x - 0.7, s + 0.021, z - 0.468], [x - 0.8, s + 0.02, z - 0.475], [x - 0.93, s, z - 0.49], [x - 1.0, 0.04, 1.03], [x - 0.985, 0.13, 0.965], [-1.33, 0.36, 0.925], [-1.33, 0.74, 0.895], [-1.31, 0.835, 0.868], [-1.27, 0.868, 0.81], [-1.22, 0.96, 0.76], av, fin].map(V), false, 'centripetal');
  c.getPointAt = c.getPoint; c.getTangentAt = c.getTangent;   // anneaux serrés où les points le sont : départ droit dans la prise
  const m = new THREE.Mesh(new THREE.TubeGeometry(c, 210, r, 8, false), S.box(1, 1, 1, 'rubber').material);
  return Object.assign(m, { userData: { circuit: 'console', circuitLabel: 'Câble de la console', circuitFrom: 'Pupitre 7', circuitTo: 'Coffret de mise en place 10' } });
}

/** Vue d'ensemble : têtes de vis des patins sans leur tige, joints et rondelles cachés entre les maillons en peu de facettes. */
export function alleger(f05) {
  const faites = new Map();
  f05.traverse((o) => {
    if (!o.isInstancedMesh) return; let p = o; while (p && p.userData.partRef == null) p = p.parent; const ref = p?.userData.partRef;
    if (!['2', '4', '15', '16'].includes(ref)) return;
    if (!faites.has(o.geometry)) {
      o.geometry.computeBoundingBox(); const b = o.geometry.boundingBox, s = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3());
      let n; if (+ref < 5) { n = new THREE.CylinderGeometry(s.x * 0.42, s.x * 0.5, s.x * 0.36, 12, 1, false); n.translate(c.x, b.max.y - s.x * 0.18, c.z); } else { n = new THREE.CylinderGeometry(s.x / 2, s.x / 2, s.z, 14, 1, true); n.rotateX(PI / 2); n.translate(c.x, c.y, c.z); }
      n.deleteAttribute('uv'); faites.set(o.geometry, n);
    }
    o.geometry = faites.get(o.geometry);
  });
  return f05;
}
const FINIR = { F08: finirChassis, F11: finirCuve };
export const F04 = (api, { boyaux: mode = true } = {}) => {
  const haut = (o) => T(G(o), [0, SOL, 0]);
  const pt = (ref, o, e, opt) => api.part(ref, haut(fondre(o)), e, opt);
  const sub = (ref, id, e, o, opt) => { const f = (FINIR[id] || ((x) => x))(api.sub(id, o)); return api.part(ref, haut(id === 'F05' ? alleger(f) : f), e, opt); };
  sub('F05', 'F05', [0, -0.55, 0.75], { cote: 1 }, { labelAt: [-0.3, 0.3, 0.87] });
  sub('F05', 'F05', [0, -0.55, -0.75], { cote: -1 }, { noLabel: true });
  sub(5, 'F08', [0, 0, 0], {}, { labelAt: [0.55, 0.45, 0.52] });
  sub(4, 'F09', [0, 0.75, 0], { aspiration: false, boyaux: mode }, { labelAt: [0.3, 0.86, 0.7] });
  sub('F13', 'F13', [0, 1.6, 0], {}, { labelAt: [-0.6, 1.7, 0.3] });
  sub(3, 'F11', [-1.0, 0.45, 0], {}, { labelAt: [-1.75, 1.3, 0.5] });
  api.part('F14', T(G(finirMat(api.sub('F14', { monte: MONTE }))), [PIED[0], SOL, 0], [0, 0, INCL]), [1.3, 0, 0], { labelAt: [1.75, 2.9, 0.2] });
  pt(2, panier(), [-2.0, 0.25, 0], { labelAt: [-2.6, 1.5, 0.55] });
  pt(1, attelage(), [-2.6, 0.1, 0]);
  pt(8, ballon(), [0, 1.3, -0.5], { labelAt: [-0.55, 1.66, -0.78] });
  api.part(6, T(fondre(pied()), CONS), [0, 0, 0.35], { labelAt: [CONS[0] + 0.22, 0.45, CONS[2] + 0.2] });
  api.part(7, T(fondre(pupitre()), [CONS[0], HT + 0.006, CONS[2]]), [0, 0.35, 0.35], { labelAt: [CONS[0], HT + 0.13, CONS[2]] });
  const tous = boyaux({ raccords: mode === 'raccords' }), tubes = tous.children.filter((o) => o.userData.circuit); for (const o of tubes) tous.remove(o);   // un maillage par boyau : outil Circuits
  api.part(9, haut(G(fondre(tous), ...tubes, cable())), [0, 0.4, 0.9], { labelAt: [1.5, 1.6, -0.55] });
  return { view: { dir: [0.95, 0.42, 1.1], cadre: { min: [-2.45, 0.25, -0.75], max: [2.15, 2.95, 1.0] } } };
};
