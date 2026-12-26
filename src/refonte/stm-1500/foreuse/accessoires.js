// Malaxeur à boue UM-024-100A (page 3.x) et pompe à eau FMC 435 UM-058-800PP.
import { S, THREE, k, po, tXY, tYZ, tXZ, bx, cy, tu, to, rr, arc, oblong, cord, gr, souder, vis, visCHC, rond, logoUM } from './outils.js';

const n1 = (i) => ({ noLabel: i > 0 });
const d3 = (a) => (a * Math.PI) / 180;

export const malaxeur = (api) => {
  const N = 'black', W = 12.5 * po; // largeur écrite 318 (hauteur 432, longueur 352)
  // Support : joues rondes à fentes courbes, fond, deux tubes.
  const cz = W / 2 - 4, C = [0, 212];
  const joue = [[-150, 62], [150, 62], ...arc(C[0], C[1], 158, -22, 202, 40)];
  const fente = (a0, a1) => [...arc(C[0], C[1], 137, a0, a1, 14), ...arc(C[0], C[1], 122, a1, a0, 14)];
  const logo = logoUM(0, 0, 1).map((P) => P.map(([a, b]) => [40 + a * 38, 96 + b * 44]));
  api.part('5', souder([-1, 1].map((s) => tXY(joue, s * cz - 3, s * cz + 3, N, [[C[0], C[1], 7], fente(18, 92), fente(112, 178), ...(s > 0 ? logo : [])])),
    tXZ(rr(-150, 150, -cz, cz, 2), 62, 68, N, [[-60, 0, 26], [60, 60, 7]]), [-110, 110].map((x) => tXY(rr(x - 32, x + 32, 0, 62, 6), -cz, cz, N, [rr(x - 26, x + 26, 6, 56, 4)])),
    [-1, 1].map((s) => [cord([[-148, 69, s * (cz - 5)], [148, 69, s * (cz - 5)]], 7, N)])), [0, -0.12, 0]);
  // Trémie hexagonale inclinée (pivote dans les fentes).
  const B = (o) => gr([o], [C[0], C[1], 0], [0, 0, 24]);
  const hexa = (w, h, c) => [[-w + c, -h], [w - c, -h], [w, -h + c], [w, h - c], [w - c, h], [-w + c, h], [-w, h - c], [-w, -h + c]];
  const anneau = (y0, y1, a, b, t) => { // tronc hexagonal creux entre deux sections
    const g = new THREE.BufferGeometry(), v = [], q = (p, y) => [p[0] * k, y * k, p[1] * k];
    const face = (A, B2, y0b, y1b, inv) => A.forEach((p, i) => { const j = (i + 1) % A.length, P = [q(p, y0b), q(A[j], y0b), q(B2[j], y1b), q(B2[i], y1b)]; const o = inv ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2]; o.forEach((m) => v.push(...P[m])); });
    const A = hexa(...a), Bb = hexa(...b), Ai = hexa(a[0] - t, a[1] - t, a[2]), Bi = hexa(b[0] - t, b[1] - t, b[2]);
    face(A, Bb, y0, y1, false); face(Ai, Bi, y0, y1, true); face(Bb, Bi, y1, y1, false); face(A, Ai, y0, y0, true);
    g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
    const m = S.box(0.01, 0.01, 0.01, N).clone(); m.geometry = g; return m;
  };
  const etq = gr([souder(bx(-46, 46, -34, 34, 0, 1, 'lightGrey', 0), bx(-46, 46, -34, -8, 1, 1.4, 'green', 0), logoUM(-36, -2, 28).map((P) => tXY(P, 1, 1.6, 'bleuRoi')), [18, 10, 2].map((y) => bx(4, 38, y, y + 3, 1, 1.4, 'black', 0)))], [-6, 118, 135], [4, 0, 0]);
  api.part('4', B(souder(anneau(-62, 196, [70, 104, 34], [104, 136, 40], 5), tXZ(hexa(70, 104, 34), -66, -62, N, [[0, 0, 18], ...[[-38, -38], [38, -38], [-38, 38], [38, 38]].map(([a, b]) => [a, b, 4])]), [-1, 1].map((s) => [cy('z', 12, s > 0 ? 104 : -cz + 3, s > 0 ? cz - 3 : -104, 0, 0, N, 20), cy('z', 12, s > 0 ? 104 : -cz + 3, s > 0 ? cz - 3 : -104, 0, 129, N, 20)]), etq)), [0, 0.28, 0]);
  // Moteur MGG10, cœur, clavette, hélices.
  api.part('3', B(souder(tXZ(rr(-44, 44, -44, 44, 12), -78, -66, 'castIron'), tXZ(rr(-34, 34, -44, 44, 14), -120, -78, 'castIron'), tXZ(rr(-36, 36, -46, 46, 14), -136, -120, 'castIron'), cy('y', 8, -66, -8, 0, 0, 'steel', 20), [-1, 1].map((s) => [cy('z', 14, s > 0 ? 44 : -58, s > 0 ? 58 : -44, 0, -100, 'castIron', 22), cy('z', 12, s > 0 ? 58 : -72, s > 0 ? 72 : -58, 0, -100, 'zinc', 6), cy('z', 9, s > 0 ? 72 : -88, s > 0 ? 88 : -72, 0, -100, 'zinc', 18)]))), [0, -0.02, 0.25]);
  [[-38, -38], [38, -38], [-38, 38], [38, 38]].forEach(([x, z], i) => api.part('8', B(vis(0.25, 1, '-y', [x, -78, z])), [0, -0.1, 0.25], n1(i)));
  api.part('7', B(bx(6.4, 9.6, -40, -14, -1.6, 1.6, 'steel', 0.3)), [0.1, 0.36, 0]);
  api.part('6', B(souder(tXZ([[-14, -50], [14, -50], [20, -20], [36, -12], [36, 12], [20, 20], [14, 50], [-14, 50], [-20, 20], [-36, 12], [-36, -12], [-20, -20]], -46, -24, 'blackOxide'), cy('y', 17, -24, -10, 0, 0, 'blackOxide', 26))), [0, 0.44, 0]);
  const pale = (n, l, tors, y, mat, coupe) => Array.from({ length: n }, (_, i) => gr([gr([tXZ(coupe, -1.6, 1.6, mat)], [0, 0, 0], [tors, 0, 0])], [0, y, 0], [0, (i * 360) / n, 0])).concat(l);
  api.part('1', B(souder(pale(4, [cy('y', 17, -8, 16, 0, 0, 'gunmetal', 26)], 24, 2, 'gunmetal', [[12, -10], [56, -16], [62, -6], [56, 2], [62, 10], [50, 16], [12, 10]]), pale(4, [], -24, 10, 'gunmetal', [[12, -9], [40, -13], [46, 0], [40, 13], [12, 9]]))), [0, 0.56, 0]);
  api.part('2', gr([souder(pale(2, [cy('y', 17, -12, 14, 0, 0, 'gunmetal', 26)], 20, 2, 'gunmetal', [[10, -16], [44, -22], [62, -8], [64, 8], [48, 20], [10, 14]]))], [40, 12, 250]), [0, 0.06, 0.1]);
  // Vis de réglage des fentes, d'assemblage du support.
  const P = (x, y) => { const a = d3(24); return [C[0] + x * Math.cos(a) - y * Math.sin(a), C[1] + x * Math.sin(a) + y * Math.cos(a)]; };
  let r = 0, v = 0;
  for (const s of [-1, 1]) for (const [x, y] of [[0, 0], [0, 129]]) { const [a, b] = P(x, y), ax = s > 0 ? 'z' : '-z'; api.part('11', rond(0.5, ax, [a, b, s * (cz + 3)]), [0, 0, s * 0.12], n1(r++)); api.part('10', vis(0.5, 0.75, ax, [a, b, s * (cz + 5.2)]), [0, 0, s * 0.2], n1(v++)); }
  for (const s of [-1, 1]) api.part('10', B(vis(0.5, 0.75, s > 0 ? 'z' : '-z', [38, 40, s * 116])), [0.1, 0.28, s * 0.14], { noLabel: true });
  api.part('10', B(vis(0.5, 0.75, 'x', [84, 60, 0])), [0.2, 0.28, 0], { noLabel: true });
  [[-110, -90], [110, -90], [-110, 90], [110, 90]].forEach(([x, z], i) => api.part('9', vis(0.5, 1, 'y', [x, 68, z]), [0, 0.06, 0], n1(i)));
  return { view: { dir: [-0.5, 0.55, 1.1] } };
};

/** Pompe à pistons 435 : carter, bloc à trois soupapes ; traîneau à deux profilés C4. */
export const pompe = (api) => {
  const B = 'bleuRoi', N = 'black';
  const Y0 = 118; // dessus de la platine
  // Traîneau : deux C4 × 5.4 à bouts relevés, entretoises, arceau et anneau de levage.
  const c4 = (s) => souder(tYZ([[s * 178, 0], [s * 78, 0], [s * 78, 40], [s * 85, 40], [s * 85, 8], [s * 171, 8], [s * 171, 40], [s * 178, 40]], -330, 330, N), [-1, 1].map((e) => gr([bx(0, 92, 0, 7, s * 78, s * 178, N, 1)], [e * 328, 0, 0], [0, e < 0 ? 180 : 0, 32])),
    s > 0 ? [[-210, 210].map((x) => cy('z', 15, -80, 80, x, 24, N, 22)), [-1, 1].map((t) => tXZ(rr(-26, 26, t * 178, t * 138, 3), 8, 470, N)), bx(-26, 26, 430, 470, -178, 178, N, 3), S.tube([...arc(0, 0, 30, -20, 200, 14)].map(([a, b]) => [a * k, (482 + b) * k, 0]), 0.008, N, { seg: 44, radial: 10 }), cord([[-26, 471, -30], [-26, 471, 30]], 7, N)] : null);
  api.part('2', c4(1), [0, -0.1, 0.1]);
  api.part('2', c4(-1), [0, -0.1, -0.25], { noLabel: true });
  // Platine pliée à trou rond et fentes.
  api.part('1', souder(tXZ([[-190, -150], [190, -150], [190, 150], [-190, 150]], Y0 - 6, Y0, 'zinc', [[-40, 0, 82], ...[-1, 1].flatMap((s) => [oblong(-150, s * 100, 60, 18), oblong(-60, s * 122, 60, 18), oblong(80, s * 122, 60, 18), oblong(150, s * 95, 60, 18), oblong(150, s * 40, 50, 16)])]), [-1, 1].map((s) => tXY([[-190, Y0 - 6], [190, Y0 - 6], [190, 40], [148, 40], [138, 74], [108, 88], [-108, 88], [-138, 74], [-148, 40], [-190, 40]], s * 150 - 3, s * 150 + 3, 'zinc')), [-1, 1].flatMap((s) => [-169, 169].map((x) => tXZ(rr(x - 21, x + 21, s * 153, s * 116, 3), 40, 46, 'zinc')))), [0, 0.02, 0]);
  // Pompe : carter arrondi, bouchon, bloc-culasse à trois paires de soupapes, axe.
  const cx = -58, cyl = Y0 + 128;
  const carter = [tXY([[-190, Y0], [70, Y0], [84, Y0 + 60], [84, Y0 + 150], [40, Y0 + 196], [-100, Y0 + 212], ...arc(-118, Y0 + 140, 72, 92, 200, 12), [-200, Y0 + 40]], -118, 118, B), [-1, 1].flatMap((s) => [-160, 40].map((x) => bx(x - 26, x + 26, Y0, Y0 + 20, s * 100, s * 142, B, 5))), [-1, 1].map((s) => to('z', [[0, 0], [66, 0], [66, 8], [60, 12], [0, 12]].map(([r, z]) => [r, s * (118 + z)]), cx, cyl, B, 40))];
  const culasse = [bx(84, 128, Y0 + 14, Y0 + 134, -112, 112, B, 8), bx(128, 214, Y0 + 6, Y0 + 104, -120, 120, B, 9), bx(128, 196, Y0 + 104, Y0 + 124, -116, 116, B, 5)];
  for (const z of [-74, 0, 74]) {
    culasse.push(cy('y', 23, Y0 + 124, Y0 + 142, 164, z, B, 6), cy('y', 15, Y0 + 142, Y0 + 160, 164, z, B, 24), S.lathe([[0, 0], [9, 0], [9, 12], [4, 22], [0, 22]].map((p) => p.map((v) => v * k)), 'gunmetal', { seg: 16, pos: [0.164, (Y0 + 160) * k, z * k] }));
    culasse.push(cy('x', 24, 214, 230, Y0 + 62, z, B, 6), cy('x', 15, 230, 246, Y0 + 62, z, B, 22), cy('x', 17, 214, 226, Y0 + 26, z, B, 6), to('x', [[0, 246], [8, 246], [8, 256], [3, 264], [0, 264]], Y0 + 62, z, 'gunmetal', 16), cy('y', 6, Y0 + 124, Y0 + 131, 142, z + 37, 'blackOxide', 6), cy('x', 27, 60, 90, Y0 + 86, z, B, 28));
  }
  api.part('3', souder(carter, culasse, cy('y', 24, Y0 + 205, Y0 + 212, -70, 0, B, 30), tXZ(Array.from({ length: 10 }, (_, i) => arc(-70, 0, i % 2 ? 24 : 28, i * 36 - 12, i * 36 + 12, 2)).flat(), Y0 + 212, Y0 + 236, 'plastic'), cy('z', 17, 118, 178, cx, cyl, 'steel', 28), cy('x', 11, -206, -196, Y0 + 70, 0, 'brass', 24), cy('z', 14, 120, 134, 170, Y0 + 40, 'zinc', 6), cy('z', 14, -134, -120, 170, Y0 + 40, 'zinc', 6), cy('x', 9, -204, -196, Y0 + 26, 60, 'zinc', 6)), [0, 0.22, 0]);
  // Côté moteur (+Z) : roulement, joint d'huile, accouplement, lanterne, moteur White.
  const Zc = (a, b, R, r, mat, s = 40) => tu('z', R, r, a, b, cx, cyl, mat, s);
  api.part('5', S.bearing(0.04, 0.0175, 0.031, 'steel', { axis: 'z', pos: [cx * k, cyl * k, 0.108] }), [0, 0.22, 0.2]);
  api.part('5', S.bearing(0.04, 0.0175, 0.031, 'steel', { axis: 'z', pos: [cx * k, cyl * k, -0.108] }), [0, 0.22, -0.2], { noLabel: true });
  api.part('8', Zc(124, 133, 40, 17.4, 'rubber'), [0, 0.22, 0.26]);
  const jnt = (z) => tXY(arc(cx, cyl, 60, 0, 354, 40), z - 0.4, z + 0.4, 'gunmetal', [[cx, cyl, 41], ...[30, 150, 270].map((a) => [cx + 50 * Math.cos(d3(a)), cyl + 50 * Math.sin(d3(a)), 7])]);
  api.part('14', jnt(130.6), [0, 0.22, 0.32]);
  api.part('14', jnt(-130.6), [0, 0.22, -0.28], { noLabel: true });
  api.part('13', bx(cx - 3.5, cx + 3.5, cyl + 13, cyl + 20.5, 136, 176, 'steel', 0.5), [0, 0.3, 0.38]);
  api.part('15', bx(cx - 4, cx + 4, cyl + 12, cyl + 20, 182, 217, 'steel', 0.5), [0, 0.3, 0.44]);
  api.part('9', souder(Zc(138, 178.5, 29, 17.1, 'steel'), Zc(179.5, 222, 29, 16.2, 'steel')), [0, 0.22, 0.42]);
  api.part('4', souder(to('z', [[42, 131], [62, 131], [62, 143], [44, 146], [40, 196], [54, 204], [66, 206], [66, 220], [42, 220]], cx, cyl, 'castAlu', 48), [30, 150, 270].map((a) => cy('z', 13, 131, 146, cx + 58 * Math.cos(d3(a)), cyl + 58 * Math.sin(d3(a)), 'castAlu', 20)), cy('x', 9, cx + 40, cx + 46, cyl, 170, 'blackOxide', 20)), [0, 0.22, 0.56]);
  [30, 150, 270].forEach((a, i) => {
    const x = cx + 54 * Math.cos(d3(a)), y = cyl + 54 * Math.sin(d3(a));
    api.part('17', visCHC(0.5, 1.25, 'z', [x, y, 146]), [0, 0.22, 0.66], n1(i));
    api.part('10', vis(0.5, 1.25, '-z', [x, y, -149]), [0, 0.22, -0.5], n1(i));
  });
  api.part('7', souder(tXY(arc(cx, cyl, 66, 0, 350, 36), 220, 236, 'blackCast', []), to('z', [[0, 220], [40, 220], [40, 236], [54, 238], [54, 262], [52, 264], [52, 280], [58, 282], [58, 298], [50, 300], [50, 303], [58, 305], [58, 321], [50, 323], [50, 326], [58, 328], [58, 348], [54, 352], [0, 352]], cx, cyl, 'blackCast', 44), cy('z', 16, 190, 222, cx, cyl, 'steel', 24), [-22, 22].map((x) => cy('y', 14, cyl + 40, cyl + 62, cx + x, 256, 'blackCast', 24)), Array.from({ length: 6 }, (_, i) => cy('z', 6.5, 352, 358, cx + 42 * Math.cos(i * Math.PI / 3), cyl + 42 * Math.sin(i * Math.PI / 3), 'blackOxide', 6))), [0, 0.22, 0.78]);
  [45, 135, 225, 315].forEach((a, i) => api.part('16', visCHC(0.5, 1.5, 'z', [cx + 57 * Math.cos(d3(a)), cyl + 57 * Math.sin(d3(a)), 236]), [0, 0.22, 0.95], n1(i)));
  api.part('6', to('z', [[0, -149], [58, -149], [60, -147], [60, -131.5], [40, -131.5], [40, -138], [0, -138]], cx, cyl, B, 44), [0, 0.22, -0.4]);
  // Boulons de la pompe sur la platine.
  [[-160, -122], [-160, 122], [40, -122], [40, 122]].forEach(([x, z], i) => { api.part('12', rond(0.625, '-y', [x, Y0 - 6, z]), [0, -0.05, 0], n1(i)); api.part('11', vis(0.625, 1.75, '-y', [x, Y0 - 9, z]), [0, -0.12, 0], n1(i)); });
  return { view: { dir: [0.95, 0.6, 1.1] } };
};
