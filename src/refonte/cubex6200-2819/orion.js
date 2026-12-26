// Mât Orion de l'unité 2819 (repère F14), plus gros et plus robuste que celui de la 5200, à neuf d'après les photos 1, 6, 8, 11, 12
// et 13. Hauteur 4,402 m et tiges de 6 pi : fiche du fabricant ; les autres cotes sont estimées sur photo.
// Repère du mât : X vers l'avant (forage), Y le long du mât, dessous du pied à y = 0, +Z du côté du vérin d'appui.
import { S, THREE, G, T, P, PI, rad, V, fondre, rr, arc, conge, tz, tx, ty, bloc, hss, pliage, vis, visDir, tourne, soud, tuyau, versAxe, barre } from '../cubex-mri-5200/outils.js';
import { prise } from '../_commun/raccords.js';
import { user } from '../_machines/peinture.js';
import { C, piece } from './matieres.js';
import { MAT, SOL, GARDE } from './accroches.js';

export const H = 4.402, AXE = 0.62, YC = 2.8;    // hauteur hors tout, axe de forage, milieu du chariot (photo 1)
const ZA = 0.29, ZE = 0.392;                     // âme et bord extérieur des poutres
const XR = -0.222, XV = 0.09;                    // faces arrière et avant des poutres
const DESSUS = 0.385;                            // dessus de la table du bas
const cyl = (x, y0, y1, z, r, m, seg = 32) => T(S.cyl(r, y1 - y0, m, { seg }), [x, (y0 + y1) / 2, z]);
const CU = [1, -1];

/** Cadre de tête : grande fenêtre à coins coupés, épaules biseautées (photos 6, 8, 10, 12 et 13). */
const EP = 0.2, TETE = [[-0.392, 3.3], [-0.262, 3.3], [-0.262, H - 0.5], [-0.135, H - 0.25], [0.135, H - 0.25], [0.262, H - 0.5], [0.262, 3.3], [0.392, 3.3], [0.392, H - EP], [0.292, H - 0.03], [-0.292, H - 0.03], [-0.392, H - EP]];
/** Jour de l'âme, au-dessus de la tôle claire : on voit au travers des deux poutres (photos 6, 8 et 10). */
const YTC = 3.8, JOUR = [[XR + 0.045, YTC + 0.02], [XV - 0.045, YTC + 0.02], [XV - 0.045, H - 0.36], [XV - 0.085, H - 0.27], [XR + 0.085, H - 0.27], [XR + 0.045, H - 0.36]];
/** Deux poutres caissonnées, tête biseautée, traverses arrière, manilles. */
function bati() {
  const m = C.bati, g = G();
  for (const s of CU) {
    // Âme pleine (photo 8), ailes larges coupées en biseau en haut, joue extérieure qui ferme le caisson, épaule en tôle.
    g.add(tz([[XR + 0.02, 0.02], [XV - 0.02, 0.02], [XV - 0.02, H - 0.03], [XR + 0.02, H - 0.03]], 0.019, m, { z: s * ZA, trous: [...[0.95, 1.95, 2.95].map((y) => [-0.066, y, 0.032]), conge(JOUR, 0.02).reverse()] }));
    for (const x of [XR + 0.012, XV - 0.012]) g.add(tx([[s * (ZA - 0.012), 0.02], [s * ZE, 0.02], [s * ZE, H - EP], [s * 0.292, H - 0.03], [s * (ZA - 0.012), H - 0.03]], 0.024, m, { x, bevel: 0.0035 }));
    // Cordons continus entre la joue et les ailes, devant et derrière ; reprise sur chaque diaphragme
    for (const [y0, y1] of [[0.86, 1.24], [1.51, 1.94], [2.21, 2.69], [2.96, 3.29]]) g.add(soud([[XV - 0.022, y0, s * 0.3815], [XV - 0.022, y1, s * 0.3815]], 0.0085, C.soudure));
    for (const y of [3.52, YTC, 4.15]) g.add(soud([[XR + 0.03, y + 0.009, s * 0.377], [XV - 0.03, y + 0.009, s * 0.377]], 0.0095, C.soudure));
    g.add(tx([[s * ZE, H - EP], [s * 0.292, H - 0.024], [s * 0.274, H - 0.024], [s * (ZE - 0.016), H - EP - 0.01]], XV - XR - 0.004, m, { x: (XV + XR) / 2 }), soud([[XR - 0.001, H - EP, s * ZE], [XR - 0.001, H - 0.03, s * 0.293]], 0.0095, C.soudure));
    g.add(bloc(XR + 0.02, XV - 0.02, 0.45, 3.3, s * 0.366, s * 0.38, m, 0.003));
    for (const y of [0.45, 3.3]) g.add(bloc(XR + 0.02, XV - 0.02, y - 0.008, y + 0.008, s * ZA, s * 0.386, m));
    for (const y of [3.52, YTC, 4.15]) g.add(bloc(XR + 0.02, XV - 0.02, y - 0.007, y + 0.007, s * ZA, s * 0.38, m));
    for (const [y0, y1] of [[0.55, 0.85], [1.25, 1.5], [1.95, 2.2], [2.7, 2.95]]) g.add(soud([[XV - 0.022, y0, s * 0.3815], [XV - 0.022, y1, s * 0.3815]], 0.011, C.soudure), soud([[XR + 0.026, y0, s * 0.3815], [XR + 0.026, y1, s * 0.3815]], 0.011, C.soudure));
    // Platines boulonnées sur la joue
    for (const y of [0.78, 2.32]) g.add(bloc(-0.15, 0.02, y - 0.09, y + 0.09, s * 0.38, s * 0.39, m, 0.003), vis(CU.flatMap((a) => CU.map((b) => [-0.065 + a * 0.06, y + b * 0.065, s * 0.39])), 0.0127, { axis: s > 0 ? 'z' : '-z', m: C.boulon }));
    for (const x of [XR - 0.001, XV + 0.001]) g.add(soud([[x, H - 0.51, s * 0.266], [x, H - 0.255, s * 0.139]], 0.0095, C.soudure));
    // Manille de levage au coin arrière
    g.add(tz(conge([[XR - 0.07, H - 0.5, 0.03], [XR + 0.004, H - 0.52], [XR + 0.004, H - 0.34], [XR - 0.07, H - 0.4, 0.03]]), 0.02, m, { z: s * 0.35, trous: [[XR - 0.04, H - 0.445, 0.013]] }));
    g.add(T(G(T(S.torus(0.04, 0.009, C.acierB, { axis: 'z' }), [0, -0.045, 0]), T(S.cyl(0.011, 0.075, C.acierB, { axis: 'z', seg: 14 }), [0, 0, 0]), T(S.nut(0.024, 0.014, C.boulon, { axis: 'z' }), [0, 0, 0.04])), [XR - 0.04, H - 0.445, s * 0.35], [0, 0, s * 0.1]));
  }
  // Cadre découpé d'une pièce, devant et derrière ; tôle claire boulonnée en dedans de chaque poutre, à mi-hauteur de la fenêtre
  // (droite : photos 8, 10, 11 et 12 ; gauche : photo 6), l'âme est à jour au-dessus.
  for (const x of [XR + 0.006, XV - 0.006]) g.add(tx(conge(TETE), 0.013, m, { x }));
  for (const s of CU) g.add(tz(conge([[XR + 0.035, 3.33], [XV - 0.03, 3.33], [XV - 0.03, YTC - 0.05], [XV - 0.075, YTC], [XR + 0.08, YTC], [XR + 0.035, YTC - 0.05]]), 0.006, C.claire, { z: s * (ZA - 0.0125) }), vis([3.42, 3.7].flatMap((y) => [[XR + 0.06, y, s * (ZA - 0.0155)], [XV - 0.055, y, s * (ZA - 0.0155)]]), 0.0127, { axis: s > 0 ? '-z' : 'z', m: C.boulon }));
  // Traverse de tête : deux plats, dessus débordant, chape de la tige haute du vérin d'avance
  g.add(bloc(XV - 0.022, XV + 0.004, H - 0.2, H - 0.02, -0.29, 0.29, m, 0.004), bloc(XR, XR + 0.02, H - 0.2, H - 0.02, -0.29, 0.29, m, 0.004), bloc(XR - 0.01, XV + 0.012, H - 0.03, H, -0.3, 0.3, m, 0.004), bloc(XV - 0.01, XV + 0.022, H - 0.085, H - 0.03, -0.27, 0.27, m, 0.006));
  g.add(bloc(-0.1, 0.04, H - 0.23, H - 0.03, -0.075, -0.05, m, 0.003), bloc(-0.1, 0.04, H - 0.23, H - 0.03, 0.05, 0.075, m, 0.003), T(S.cyl(0.018, 0.19, C.acierB, { axis: 'z', seg: 18 }), [-0.03, H - 0.19, 0]));
  // Traverses arrière en tube
  for (const [y0, y1] of [[0.5, 0.68], [1.98, 2.12], [3.12, 3.3]]) {
    g.add(bloc(XR + 0.026, XR + 0.14, y0, y1, -0.282, 0.282, m, 0.012));
    for (const s of CU) g.add(soud([[XR + 0.03, y0, s * 0.277], [XR + 0.136, y0, s * 0.277]], 0.013, C.soudure), soud([[XR + 0.142, y0 + 0.01, s * 0.277], [XR + 0.142, y1 - 0.01, s * 0.277]], 0.013, C.soudure));
  }
  return g;
}
/** Glissières : barres beiges usées, arête d'acier poli, vis noyées. */
function glissieres() {
  const g = G(), y0 = 0.55, y1 = H - 0.24, ym = (y0 + y1) / 2;
  for (const s of CU) {
    g.add(ty(conge([[XV, s * 0.275], [XV + 0.05, s * 0.268, 0.004], [XV + 0.064, s * 0.285, 0.003], [XV + 0.064, s * 0.33, 0.003], [XV + 0.034, s * 0.362, 0.003], [XV, s * 0.34]], 0), y1 - y0, C.beige, { y: ym }));
    g.add(bloc(XV + 0.0635, XV + 0.0655, y0 + 0.01, y1 - 0.01, s * 0.319, s * 0.329, 'steel', 0.0005));
    for (let y = 0.7; y < y1; y += 0.42) g.add(T(S.cyl(0.0095, 0.0016, 'darkSteel', { axis: 'x', seg: 14 }), [XV + 0.0645, y, s * 0.302]));
    g.add(bloc(XV, XV + 0.07, y0 - 0.03, y0, s * 0.262, s * 0.37, C.bati, 0.003), bloc(XV, XV + 0.07, y1, y1 + 0.03, s * 0.262, s * 0.37, C.bati, 0.003));
  }
  return g;
}
/** Vérin d'avance télescopique : fût bruni sur le chariot, gros étage chromé puis tige mince (photo 1). */
function verinAvance() {
  const x = -0.03, a = YC - 0.62, b = YC + 0.36;
  return G(tourne([[0, a], [0.078, a], [0.084, a + 0.006], [0.084, a + 0.075], [0.076, a + 0.08], [0.076, b - 0.07], [0.084, b - 0.066], [0.084, b - 0.006], [0.078, b], [0, b]], C.fut, 'y', [x, 0, 0], 48),
    cyl(x, 0.98, a + 0.01, 0, 0.0525, 'chrome', 40), tourne([[0, 0.955], [0.05, 0.955], [0.057, 0.962], [0.057, 1.0], [0, 1.0]], C.acierB, 'y', [x, 0, 0], 40), cyl(x, 0.43, 0.96, 0, 0.0285, 'chrome', 30), cyl(x, DESSUS, 0.45, 0, 0.045, C.acierB, 30),
    cyl(x, b, b + 0.07, 0, 0.0525, 'chrome', 40), cyl(x, b + 0.06, b + 0.085, 0, 0.057, C.acierB, 40), cyl(x, b + 0.08, H - 0.25, 0, 0.0225, 'chrome', 26), tz(conge([[x - 0.035, H - 0.26], [x + 0.035, H - 0.26], [x + 0.035, H - 0.155, 0.03], [x - 0.035, H - 0.155, 0.03]]), 0.045, C.acierB),
    T(S.box(0.07, 0.07, 0.3, C.fut, { r: 0.008 }), [x, YC, 0]),
    ...[a + 0.12, b - 0.12].map((y) => T(G(T(S.cyl(0.018, 0.034, C.fut, { axis: 'z', seg: 18 }), [0, 0, 0]), T(S.nut(0.032, 0.016, 'zinc', { axis: 'z' }), [0, 0, -0.024])), [x, y, -0.088])));
}
/** Chariot : grande plaque à pans, patins autour des glissières, molettes de réglage, poignées de tringle. */
function chariot() {
  const m = C.bati, g = G(), xp = 0.2, y0 = YC - 0.44, y1 = YC + 0.44;
  const mol = [[0.33, YC + 0.29], [-0.33, YC + 0.29], [0.33, YC - 0.31], [-0.33, YC - 0.31]];
  g.add(tx(conge([[-0.44, y0, 0.012], [0.44, y0, 0.012], [0.44, y1, 0.012], [0.3, y1, 0.03], [0.2, y1 - 0.18, 0.03], [-0.2, y1 - 0.18, 0.03], [-0.3, y1, 0.03], [-0.44, y1, 0.012]]), 0.03, m, { x: xp, bevel: 0.003 }));
  for (const s of CU) {
    g.add(bloc(0.035, xp - 0.013, y0, y1, s * 0.418, s * 0.44, m, 0.004), bloc(0.034, 0.06, y0, y1, s * 0.398, s * 0.44, m, 0.004));
    g.add(ty([[XV + 0.004, s * 0.366], [XV + 0.038, s * 0.366], [XV + 0.07, s * 0.334], [XV + 0.07, s * 0.276], [xp - 0.015, s * 0.276], [xp - 0.015, s * 0.416], [XV + 0.004, s * 0.416]], y1 - y0 - 0.02, C.beige, { y: YC }));
    for (const y of [y0 - 0.004, y1 + 0.004]) g.add(bloc(XV + 0.075, xp + 0.012, y - 0.004, y + 0.004, s * 0.27, s * 0.435, m), bloc(0.04, XV + 0.075, y - 0.004, y + 0.004, s * 0.396, s * 0.435, m), vis([[xp - 0.02, 0.3], [xp - 0.02, 0.41], [0.06, 0.415]].map(([x, z]) => [x, y + (y > YC ? 0.004 : -0.004), s * z]), 0.0127, { axis: y > YC ? 'y' : '-y' }));
    for (const y of [YC + 0.24, YC - 0.24]) g.add(tuyau([[0.13, y - 0.13, s * 0.436], [0.13, y - 0.13, s * 0.51], [0.13, y + 0.13, s * 0.51], [0.13, y + 0.13, s * 0.436]], 0.0075, m, { rc: 0.035, radial: 10 }));
    g.add(soud([[xp - 0.017, y0 + 0.02, s * 0.441], [xp - 0.017, y1 - 0.02, s * 0.441]], 0.011, C.soudure));
  }
  // Molettes crantées et leurs vis de réglage (photo 1, coin haut)
  for (const [z, y] of mol) {
    const n = 8, c = Array.from({ length: n * 6 }, (_, i) => { const a = (i / (n * 6)) * 2 * PI, r = 0.046 + 0.0065 * Math.cos(a * n); return [z + r * Math.cos(a), y + r * Math.sin(a)]; });
    g.add(T(S.ring(0.058, 0.03, 0.02, m, { axis: 'x', seg: 30 }), [xp + 0.024, y, z]), tx(c, 0.024, C.noir, { x: xp + 0.046, bevel: 0.003 }), T(S.nut(0.036, 0.02, C.boulon, { axis: 'x' }), [xp + 0.066, y, z]), T(S.cyl(0.0115, 0.035, C.acierB, { axis: 'x', seg: 14 }), [xp + 0.085, y, z]));
  }
  // Bras à boyaux du côté gauche, collier (photo 1 : le faisceau descend au flanc de la tête)
  g.add(bloc(xp - 0.01, xp + 0.03, YC + 0.17, YC + 0.23, -0.6, -0.43, m, 0.004), bloc(xp - 0.01, xp + 0.17, YC + 0.17, YC + 0.23, -0.612, -0.6, m, 0.004), bloc(xp + 0.02, xp + 0.17, YC + 0.17, YC + 0.23, -0.455, -0.443, m, 0.004));
  // Entretoise noire vers la tête et tablette sous celle-ci
  g.add(bloc(xp + 0.014, 0.345, YC - 0.24, YC + 0.17, -0.2, 0.2, C.noir, 0.01), bloc(xp + 0.014, 0.34, YC - 0.3, YC - 0.24, -0.265, 0.265, C.noir, 0.008), bloc(xp + 0.014, 0.33, y0 + 0.01, y0 + 0.06, -0.38, 0.38, m, 0.005));
  g.add(...CU.flatMap((s) => [0.1, 0.24].map((z) => tz([[xp + 0.014, y0 + 0.06], [0.32, y0 + 0.06], [xp + 0.014, y0 + 0.13]], 0.012, m, { z: s * z }))));
  g.add(vis(CU.flatMap((s) => [-0.19, -0.06, 0.07].map((d) => [0.31, YC + d, s * 0.2])).map(([x, y, z]) => [x, y, z]), 0.016, { axis: 'z' }));
  return g;
}
/** Métal mis à nu en fondu : image à transparence calculée, plus forte sur les arêtes et au milieu de la face. */
let VOILE = null;
function voile() {
  if (VOILE) return VOILE;
  const W = 96, H1 = 128, d = new Uint8Array(W * H1 * 4), b = (x, y, k) => { const f = (i, j) => { const v = Math.sin(i * 127.1 + j * 311.7 + k) * 43758.5453; return v - Math.floor(v); }, i = Math.floor(x), j = Math.floor(y), u = x - i, w = y - j, s = (t) => t * t * (3 - 2 * t); return (f(i, j) * (1 - s(u)) + f(i + 1, j) * s(u)) * (1 - s(w)) + (f(i, j + 1) * (1 - s(u)) + f(i + 1, j + 1) * s(u)) * s(w); };
  for (let y = 0; y < H1; y++) for (let x = 0; x < W; x++) {
    const u = x / (W - 1), v = y / (H1 - 1), n = 0.55 * b(u * 3, v * 4, 1) + 0.33 * b(u * 8, v * 6, 2) + 0.12 * b(u * 26, v * 14, 3), bord = Math.min(1, Math.min(v, 1 - v) * 6), t = 0.74 + 0.26 * b(u * 40, v * 9, 5), i = 4 * (y * W + x);
    d[i] = 158 * t; d[i + 1] = 138 * t; d[i + 2] = 124 * t; d[i + 3] = 255 * Math.max(0, Math.min(0.85, (n - 0.4) * 2.6 + 0.25)) * bord;
  }
  const x = new THREE.DataTexture(d, W, H1); x.colorSpace = THREE.SRGBColorSpace; x.magFilter = x.minFilter = THREE.LinearFilter; x.needsUpdate = true;
  VOILE = new THREE.MeshStandardMaterial({ map: x, transparent: true, depthWrite: false, metalness: 0.35, roughness: 0.42, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
  VOILE.name = 'metal-nu-fondu';
  return VOILE;
}
/** Tête de rotation à deux moteurs : carter à pans, joint tournant, collerette, raccord d'usure. */
const YT = YC - 0.04;
function tete() {
  const m = C.vif, X = AXE, g = G();
  const lobe = [[0.36, 0.17], [0.52, 0.17], [0.70, 0.165, 0.012], [0.785, 0.095, 0.012]], c = [...lobe, ...[...lobe].reverse().map(([x, z, r]) => [x, -z, r])];
  g.add(ty(conge(c), 0.27, m, { y: YT, bevel: 0.007 }), bloc(0.34, 0.366, YT - 0.2, YT + 0.17, -0.27, 0.27, m, 0.004));
  g.add(vis(CU.flatMap((s) => [-0.17, -0.06, 0.05, 0.145].map((d) => [0.366, YT + d, s * 0.25])), 0.0175, { axis: 'x', m: C.boulon }));
  // Faces avant où la peinture s'efface jusqu'au métal (photo 1) : voile fondu, sans contour
  for (const [p, q] of [[[0.7925, 0.09], [0.7925, -0.09]], [[0.716, 0.163], [0.78, 0.109]], [[0.78, -0.109], [0.716, -0.163]]]) {
    const L = Math.hypot(q[0] - p[0], q[1] - p[1]), a = Math.atan2(q[1] - p[1], q[0] - p[0]), n = [-(q[1] - p[1]) / L, (q[0] - p[0]) / L];
    const o = new THREE.Mesh(new THREE.PlaneGeometry(L * 0.98, 0.262), voile()); o.renderOrder = 1; o.userData.noEdges = true;
    g.add(T(G(o), [(p[0] + q[0]) / 2 + n[0] * 0.0012, YT, (p[1] + q[1]) / 2 + n[1] * 0.0012], [0, -a, 0]));
  }
  // Joues des moteurs, moteurs hydrauliques debout, bloc d'orifices sur le dessus
  for (const s of CU) {
    g.add(T(S.box(0.2, 0.25, 0.12, m, { r: 0.014 }), [0.48, YT, s * 0.225]), T(S.box(0.16, 0.03, 0.115, m, { r: 0.006 }), [0.48, YT + 0.137, s * 0.225]));
    g.add(vis([[0.5825, YT + 0.09, s * 0.255], [0.5825, YT - 0.09, s * 0.255]], 0.0127, { axis: 'x', m: C.boulon }));
    g.add(cyl(0.48, YT + 0.15, YT + 0.175, s * 0.225, 0.055, C.noir, 28), cyl(0.48, YT + 0.17, YT + 0.27, s * 0.225, 0.05, C.noir, 28), T(S.box(0.13, 0.05, 0.075, C.noir, { r: 0.008 }), [0.48, YT + 0.29, s * 0.225]));
    for (const k of CU) g.add(cyl(0.48 + k * 0.034, YT + 0.31, YT + 0.32, s * 0.225, 0.0205, C.noir, 20));
  }
  // Dessus : flasque boulonné, joint tournant rouge, entrée d'air
  g.add(tourne([[0, YT + 0.13], [0.135, YT + 0.13], [0.135, YT + 0.155], [0.128, YT + 0.162], [0.07, YT + 0.162], [0.07, YT + 0.3], [0.062, YT + 0.312], [0, YT + 0.312]], m, 'y', [X, 0, 0], 48), vis(arc(X, 0, 0.108, 0, 315, 7).map(([x, z]) => [x, YT + 0.162, z]), 0.0127, { m: C.boulon }));
  g.add(T(S.box(0.08, 0.075, 0.08, C.fut, { r: 0.01 }), [X, YT + 0.345, 0]));
  // Dessous : collerettes empilées, bague usée, raccord d'usure à six pans
  const bas = (p, mm) => tourne([...p].reverse(), mm, 'y', [X, 0, 0], 56);
  // Gros collier du logement de broche, droit, deux fois et demie la tige ; ceinture usée percée de trois trous, bride plate dessous (photo 1)
  g.add(bas([[0, YT - 0.12], [0.156, YT - 0.13], [0.164, YT - 0.138], [0.164, YT - 0.212], [0.158, YT - 0.218], [0, YT - 0.218]], m), bas([[0, YT - 0.216], [0.155, YT - 0.216], [0.155, YT - 0.262], [0, YT - 0.262]], C.patine));
  g.add(bas([[0, YT - 0.26], [0.172, YT - 0.26], [0.178, YT - 0.266], [0.178, YT - 0.283], [0.173, YT - 0.289], [0, YT - 0.289]], m), vis(arc(X, 0, 0.142, 20, 340, 7).map(([x, z]) => [x, YT - 0.289, z]), 0.0127, { axis: '-y', m: C.boulon }));
  g.add(bas([[0, YT - 0.285], [0.092, YT - 0.285], [0.092, YT - 0.306], [0.084, YT - 0.316], [0, YT - 0.316]], C.acierB), T(S.nut(0.142, 0.07, C.patine), [X, YT - 0.348, 0]), cyl(X, YT - 0.42, YT - 0.38, 0, 0.0585, C.acierB, 36));
  for (const a of [40, 160, 280]) g.add(T(S.cyl(0.012, 0.012, 'darkSteel', { axis: 'x', seg: 14 }), [X + 0.154 * Math.cos(rad(a)), YT - 0.239, 0.154 * Math.sin(rad(a))], [0, rad(-a), 0]));
  return g;
}
export const BAS_TETE = YT - 0.42;

/** Pied et tables : caisson en retrait, plaque du bas à pattes percées, centreur, mors à étrier, caisse de droite marquée. */
function tables() {
  const m = C.table, g = G(), X = AXE;
  // Caisson du pied, en retrait derrière la tige
  g.add(bloc(-0.235, 0.47, 0, 0.026, -0.4, 0.36, m, 0.004), bloc(0.445, 0.47, 0.02, 0.27, -0.39, 0.35, m, 0.004), bloc(-0.232, -0.212, 0.02, 0.36, -0.39, 0.35, m, 0.004));
  for (const z of [-0.39, -0.13, 0.13, 0.34]) g.add(tz([[-0.215, 0.02], [0.45, 0.02], [0.45, 0.27], [0.56, 0.355], [-0.215, 0.355]], 0.016, m, { z }));
  g.add(bloc(0.44, 0.5, 0.15, 0.175, -0.4, 0.36, m, 0.004), vis([-0.33, -0.2, 0, 0.2, 0.3].map((z) => [0.47, 0.09, z]), 0.0159, { axis: 'x', m: C.boulon }));
  // Plaque du bas, échancrée au passage de tige, pattes carrées percées sous son bord (photo 1)
  const contour = conge([[-0.235, -0.42], [0.66, -0.42, 0.03], [0.8, -0.34, 0.03], [0.8, 0.27, 0.03], [0.62, 0.38, 0.03], [-0.235, 0.38]]);
  g.add(ty(contour, 0.03, m, { y: DESSUS - 0.015, trous: [[X, 0, 0.085, 36]], bevel: 0.002 }));
  for (const z of [-0.31, -0.15, 0.08, 0.24]) g.add(tx([[z - 0.032, 0.36], [z + 0.032, 0.36], [z + 0.032, 0.295], [z - 0.032, 0.295]], 0.016, m, { x: 0.788, trous: [[z, 0.322, 0.0115]] }));
  g.add(soud([[0.802, DESSUS - 0.028, -0.3], [0.802, DESSUS - 0.028, 0.24]], 0.0095, C.soudure));
  // Centreur fixe : bague usée, bride à quatre boulons
  g.add(T(S.ring(0.125, 0.067, 0.03, m, { seg: 44 }), [X, DESSUS + 0.014, 0]), T(S.ring(0.097, 0.064, 0.05, C.patine, { seg: 44 }), [X, DESSUS + 0.045, 0]), vis([45, 135, 225, 315].map((a) => [X + 0.111 * Math.cos(rad(a)), DESSUS + 0.03, 0.111 * Math.sin(rad(a))]), 0.0143, { m: C.boulon }));
  // Étrier courbe du mors, de la tige vers la droite, et son pivot debout devant la tige
  const et = conge([...arc(X, 0, 0.15, 110, -75, 18), [0.6, -0.3, 0.05], [0.5, -0.36, 0.03], [0.44, -0.3, 0.03], [0.5, -0.2, 0.05], ...arc(X, 0, 0.082, -100, 100, 16)]);
  g.add(ty(et, 0.032, m, { y: DESSUS + 0.105, bevel: 0.003 }), T(S.ring(0.105, 0.0605, 0.075, C.patine, { seg: 40 }), [X, DESSUS + 0.105, 0]));
  const pv = [X + 0.125, -0.055];
  g.add(cyl(pv[0], DESSUS, DESSUS + 0.29, pv[1], 0.024, C.acierB, 26), cyl(pv[0], DESSUS + 0.06, DESSUS + 0.25, pv[1], 0.036, m, 30), T(S.nut(0.058, 0.026, C.boulon), [pv[0], DESSUS + 0.3, pv[1]]), T(S.box(0.045, 0.06, 0.05, C.noir, { r: 0.005 }), [pv[0], DESSUS + 0.2, pv[1] + 0.055]));
  // Caisse de droite : profilé en C fermé, tablette débordante, coups de peinture beige
  const z0 = -0.15, z1 = -0.52;
  g.add(bloc(0.16, 0.64, DESSUS + 0.11, DESSUS + 0.127, z1 - 0.05, z0 + 0.03, m, 0.003), bloc(0.18, 0.6, DESSUS + 0.127, DESSUS + 0.245, z1, z0, m, 0.012), bloc(0.6, 0.625, DESSUS + 0.225, DESSUS + 0.25, z1, z0, m, 0.003), bloc(0.6, 0.625, DESSUS + 0.127, DESSUS + 0.15, z1, z0, m, 0.003), bloc(0.6, 0.625, DESSUS + 0.127, DESSUS + 0.25, z1, z1 + 0.014, m, 0.003), bloc(0.6, 0.625, DESSUS + 0.127, DESSUS + 0.25, z0 - 0.014, z0, m, 0.003));
  for (const [x, z] of [[0.2, z1 + 0.02], [0.55, z1 + 0.02], [0.2, z0 - 0.03], [0.42, z0 - 0.03]]) g.add(bloc(x - 0.03, x + 0.03, DESSUS, DESSUS + 0.112, z - 0.03, z + 0.03, m, 0.004));
  g.add(cyl(0.42, DESSUS + 0.245, DESSUS + 0.29, -0.31, 0.05, C.vif, 30), T(S.nut(0.045, 0.02, C.boulon), [0.42, DESSUS + 0.3, -0.31]));
  const tache = (y, z, w, h, a) => tx(Array.from({ length: 14 }, (_, i) => { const t = (i / 14) * 2 * PI, k = 0.8 + 0.25 * Math.sin(i * 2.7 + w * 90); const p = Math.cos(t) * w * k, q = Math.sin(t) * h * k; return [z + p * Math.cos(a) - q * Math.sin(a), y + p * Math.sin(a) + q * Math.cos(a)]; }), 0.0012, C.beige, { x: 0.6012 });
  g.add(tache(DESSUS + 0.19, -0.23, 0.03, 0.014, 1), tache(DESSUS + 0.17, -0.27, 0.02, 0.01, 0.2), tache(DESSUS + 0.185, -0.35, 0.045, 0.011, -0.9), tache(DESSUS + 0.19, -0.41, 0.045, 0.012, 1), tache(DESSUS + 0.185, -0.47, 0.042, 0.011, -1.1));
  // Vérin du mors à gauche, couché en travers, chapes et axes
  const yv = DESSUS + 0.085;
  g.add(T(S.cyl(0.04, 0.23, C.fut, { axis: 'z', seg: 30 }), [0.55, yv, 0.31]), T(S.cyl(0.046, 0.03, C.fut, { axis: 'z', seg: 30 }), [0.55, yv, 0.21]), T(S.cyl(0.018, 0.07, 'chrome', { axis: 'z', seg: 20 }), [0.55, yv, 0.165]), T(S.box(0.05, 0.05, 0.05, m, { r: 0.006 }), [0.56, yv, 0.13]));
  for (const y of [yv - 0.05, yv + 0.05]) g.add(ty(conge([[0.51, 0.4], [0.59, 0.4], [0.59, 0.47, 0.035], [0.51, 0.47, 0.035]]), 0.014, m, { y, trous: [[0.55, 0.445, 0.013]] }));
  g.add(cyl(0.55, yv - 0.075, yv + 0.075, 0.445, 0.0125, 'zinc', 18), bloc(0.51, 0.59, DESSUS, yv - 0.043, 0.36, 0.372, m), bloc(0.51, 0.59, yv - 0.057, yv + 0.057, 0.405, 0.42, m));
  // Attaches de la patte gauche de la table (photo 1 : fer percé et raccords)
  g.add(bloc(0.3, 0.42, DESSUS, DESSUS + 0.06, 0.24, 0.34, m, 0.005), T(S.box(0.09, 0.05, 0.07, C.noir, { r: 0.005 }), [0.36, DESSUS + 0.085, 0.29]));
  return g;
}
/** Vérin d'appui (« stinger ») : fût du bas rouge vif, fûts du haut brunis, colliers, arrêt d'urgence jaune à câble. */
const ZS = 0.55, XS = 0.0;
function appui() {
  const g = G(), q = (p, m, seg = 40) => tourne(p, m, 'y', [XS, 0, ZS], seg);
  g.add(q([[0, 0.62], [0.05, 0.62], [0.056, 0.628], [0.056, 0.68], [0.0505, 0.685], [0.0505, 2.66], [0.0565, 2.665], [0.0565, 2.72], [0, 2.72]], C.vif));
  g.add(q([[0, 2.72], [0.0495, 2.72], [0.0495, 3.86], [0.057, 3.866], [0.057, 3.92], [0.049, 3.926], [0.049, 4.2], [0.055, 4.206], [0.055, 4.25], [0.043, 4.262], [0.043, 4.42], [0.038, 4.43], [0.034, 4.52], [0.026, 4.56], [0, 4.565]], C.brun));
  g.add(q([[0, 0.3], [0.032, 0.3], [0.032, 0.63], [0, 0.63]], C.brun, 32), q([[0, 0.24], [0.045, 0.24], [0.05, 0.25], [0.05, 0.3], [0.034, 0.315], [0, 0.315]], C.brun, 32));
  for (const y of [0.76, 3.42]) {
    // Bras depuis la poutre, demi-colliers boulonnés, gousset
    g.add(bloc(-0.075, 0.075, y - 0.022, y + 0.022, 0.38, ZS - 0.045, C.brun, 0.004), T(S.ring(0.084, 0.05, 0.05, C.brun, { seg: 40 }), [XS, y, ZS]), tx([[0.384, y - 0.022], [ZS - 0.06, y - 0.022], [0.384, y - 0.12]], 0.014, C.brun));
    for (const s of CU) g.add(T(S.box(0.034, 0.05, 0.075, C.brun, { r: 0.004 }), [s * 0.092, y, ZS]), T(S.cyl(0.0085, 0.11, C.acierB, { axis: 'z', seg: 12 }), [s * 0.094, y, ZS]), ...CU.map((k) => T(S.nut(0.026, 0.013, C.boulon, { axis: 'z' }), [s * 0.094, y, ZS + k * 0.046])));
  }
  // Tringle d'attache entre l'appui et la poutre (haut), orifices
  for (const y of [3.95, 4.05]) g.add(barre([XS, y, ZS - 0.04], [-0.02, y - 0.02, 0.385], 0.012, C.brun, 10));
  for (const y of [0.735, 2.6]) g.add(T(S.cyl(0.018, 0.03, C.vif, { axis: 'x', seg: 18 }), [XS + 0.06, y, ZS]));
  // Arrêt d'urgence : boîtier jaune et gris, tirette, câble jusqu'au bas
  const xb = XS + 0.085;
  g.add(bloc(0.04, 0.06, 2.88, 3.1, ZS - 0.035, ZS + 0.035, C.brun, 0.002), T(S.box(0.055, 0.085, 0.07, 'yellow', { r: 0.008 }), [xb, 3.045, ZS]), T(S.box(0.06, 0.085, 0.075, C.conduite, { r: 0.006 }), [xb, 2.955, ZS]), T(S.cyl(0.013, 0.03, C.noir, { seg: 16 }), [xb, 2.9, ZS]), T(S.torus(0.01, 0.0025, 'zinc', { axis: 'z' }), [xb, 2.875, ZS]));
  g.add(barre([xb, 2.866, ZS], [xb - 0.01, 0.98, ZS], 0.0024, C.acierB, 6), bloc(0.04, 0.09, 0.93, 0.945, ZS - 0.02, ZS + 0.02, C.brun, 0.002), T(S.torus(0.01, 0.0025, 'zinc', { axis: 'z' }), [xb - 0.01, 0.97, ZS]));
  return g;
}
/** Plaque de jonction des boyaux, flanc gauche du mât : traversées de cloison (z négatif). */
/** Orifices du flanc gauche : [x, y, rayon du boyau], trois grosseurs (photos 1, 8 et 11). */
export const DOS = [[-0.175, 2.335, 0.0225], [-0.105, 2.295, 0.0155], [-0.045, 2.36, 0.0125], [0.01, 2.3, 0.0175], [-0.115, 2.4, 0.0195]];
const YJ = 1.62, JX = [-0.1, -0.035, 0.03];
function jonction() {
  const m = C.bati, g = G(bloc(-0.16, 0.09, YJ - 0.09, YJ + 0.09, -0.392, -0.38, m, 0.003), bloc(-0.15, 0.08, YJ - 0.007, YJ + 0.007, -0.58, -0.39, m, 0.003), tx([[-0.392, YJ - 0.006], [-0.55, YJ - 0.006], [-0.392, YJ - 0.09]], 0.01, m, { x: -0.148 }), tx([[-0.392, YJ - 0.006], [-0.55, YJ - 0.006], [-0.392, YJ - 0.09]], 0.01, m, { x: 0.078 }));
  for (const x of JX) for (const z of [-0.45, -0.525]) g.add(T(S.nut(0.034, 0.014, C.boulon), [x, YJ + 0.014, z]), T(S.nut(0.034, 0.014, C.boulon), [x, YJ - 0.014, z]), cyl(x, YJ - 0.03, YJ + 0.03, z, 0.0125, C.acierB, 16));
  g.add(bloc(-0.035, 0.035, 2.33, 2.4, 0.38, 0.46, C.noir, 0.004));   // bloc du vérin d'appui, flanc droit
  for (const [x, y, r] of DOS) g.add(T(S.cyl(r * 1.05, 0.02, C.acierB, { axis: 'z', seg: 18 }), [x, y, -0.397]));
  return g;
}
/** Table d'extension : plaque fixée au plateau tournant, mors autour des ailes arrière, vérin d'extension. */
function extension(montee) {
  const m = C.bati, g = G(), y = MAT.pivot[1] - montee, zc = MAT.pivot[2], x1 = XR - 0.0035, x0 = x1 - 0.026;
  g.add(tx(conge([[-0.46, y - 0.46, 0.02], [0.46, y - 0.46, 0.02], [0.46, y + 0.46, 0.02], [-0.46, y + 0.46, 0.02]]), x1 - x0, m, { x: (x0 + x1) / 2, bevel: 0.002 }));
  g.add(T(S.cyl(MAT.rPlateau, x0 - MAT.pivot[0], C.fonte, { axis: 'x', seg: 56 }), [(x0 + MAT.pivot[0]) / 2, y, zc]));
  for (const s of CU) {
    g.add(bloc(x1, XR + 0.028, y - 0.45, y + 0.45, s * 0.396, s * 0.45, m, 0.004), bloc(XR + 0.0265, XR + 0.05, y - 0.45, y + 0.45, s * 0.386, s * 0.45, m, 0.004), bloc(x1 - 0.001, x1 + 0.0035, y - 0.44, y + 0.44, s * 0.28, s * 0.39, C.beige));
    g.add(vis([-0.4, -0.24, -0.08, 0.08, 0.24, 0.4].map((d) => [XR + 0.05, y + d, s * 0.424]), 0.0159, { axis: 'x', m: C.boulon }));
  }
  // Boîtier sur son poteau, au dos du mât, un peu à droite (photos 6, 8, 10 et 12) : contenu non visible
  g.add(bloc(x0 - 0.15, x0 + 0.004, y + 0.3, y + 0.63, 0.06, 0.2, m, 0.006), T(S.box(0.25, 0.07, 0.34, m, { r: 0.008 }), [x0 - 0.1, y + 0.665, 0.13], [0, 0, 0.12]), T(S.box(0.262, 0.012, 0.352, C.tole, { r: 0.003 }), [x0 - 0.105, y + 0.705, 0.13], [0, 0, 0.12]), vis([0.36, 0.44].flatMap((d) => [[x0 - 0.151, y + d, 0.09], [x0 - 0.151, y + d, 0.17]]), 0.0127, { axis: '-x', m: C.boulon }), soud([[x0 - 0.004, y + 0.31, 0.057], [x0 - 0.004, y + 0.455, 0.057]], 0.0095, C.soudure));
  const xe = x0 - 0.005, ze = 0.505, bas = 0.15, haut = y + 0.36;
  g.add(bloc(xe - 0.02, xe + 0.02, haut - 0.05, haut + 0.05, 0.44, ze + 0.03, m, 0.006), bloc(xe - 0.02, xe + 0.02, bas - 0.05, bas + 0.05, 0.33, ze + 0.03, C.table, 0.006));
  g.add(cyl(xe, bas + 0.32, haut - 0.03, ze, 0.041, C.fut, 32), cyl(xe, bas + 0.04, bas + 0.33, ze, 0.021, 'chrome', 24), T(S.cyl(0.015, 0.09, 'zinc', { axis: 'x', seg: 18 }), [xe, haut, ze]), T(S.cyl(0.015, 0.09, 'zinc', { axis: 'x', seg: 18 }), [xe, bas, ze]), T(S.ring(0.03, 0.014, 0.036, C.fut, { axis: 'x' }), [xe - 0.035, haut, ze]), T(S.ring(0.03, 0.014, 0.036, C.acierB, { axis: 'x' }), [xe - 0.035, bas, ze]));
  return g;
}

/** Orifices du mât (repère du mât) pour boyaux.js. */
export const PRISES = {
  moteurs: CU.flatMap((s) => CU.map((k) => prise([0.48 + k * 0.034, YT + 0.32, s * 0.225], [0, 1, 0]))),
  air: prise([AXE - 0.04, YT + 0.35, 0], [-1, 0, 0]),
  jonctionHaut: JX.flatMap((x) => [-0.45, -0.525].map((z) => prise([x, YJ + 0.03, z], [0, 1, 0]))),
  jonctionBas: JX.flatMap((x) => [-0.45, -0.525].map((z) => prise([x, YJ - 0.03, z], [0, -1, 0]))),
  mors: [prise([0.55, DESSUS + 0.125, 0.23], [0, 1, 0]), prise([0.55, DESSUS + 0.125, 0.37], [0, 1, 0])],
  pivot: prise([AXE + 0.1475, DESSUS + 0.2, 0.0], [1, 0, 0]),
  blocGauche: [-0.022, 0.022].map((d) => prise([0.36, DESSUS + 0.11, 0.29 + d * 1.0], [0, 1, 0])),
  bras: Array.from({ length: 6 }, (_, i) => [0.265 + (i % 2) * 0.05, YC + 0.2, -0.48 - (i >> 1) * 0.044]),
  dos: DOS.map(([x, y]) => prise([x, y, -0.405], [0, 0, -1])),
  appui: [prise([XS + 0.075, 0.735, ZS], [1, 0, 0]), prise([XS + 0.075, 2.6, ZS], [1, 0, 0])],
  avance: [prise([-0.03, YC - 0.5, -0.12], [0, 0, -1])],
  flanc: prise([0.0, 2.33, 0.43], [0, -1, 0]),
};
/** Relèvement du mât dans sa table d'extension (pied à GARDE du sol, photo 1) ; il est porté par le vérin d'extension. */
export const MONTEE = SOL + GARDE;
/** Pose du mât dans la machine (repère de la 5200). */
export const poseMat = (incl = MAT.incl, montee = MONTEE) => new THREE.Matrix4().makeTranslation(...MAT.pied).multiply(new THREE.Matrix4().makeRotationZ(incl)).multiply(new THREE.Matrix4().makeTranslation(0, montee, 0));

/** F14 : mât Orion complet, posé. incl : inclinaison (rad) ; montee : course de l'extension (m). */
export function matOrion(api, { incl = MAT.incl, montee = MONTEE } = {}) {
  const g = G();
  for (const [nom, o] of [['bati', bati()], ['glissieres', glissieres()], ['avance', verinAvance()], ['chariot', chariot()], ['tete', tete()], ['tables', tables()], ['appui', appui()], ['jonction', jonction()], ['extension', extension(montee)]]) { const f = fondre(o); f.name = nom; g.add(f); }
  poseMat(incl, montee).decompose(g.position, g.quaternion, g.scale);
  const p = V([0, H * 0.75, -0.4]).applyMatrix4(poseMat(incl, montee));
  return [piece('F14', G(g), [1.3, 0, 0], { labelAt: p.toArray() })];
}
/** Acier rouillé et mouillé : rayures longues, inégales, coulées sombres, rouille avivée par plaques (photo 1). Image calculée. */
let ROUILLE = null;
function acierMouille() {
  if (ROUILLE) return ROUILLE;
  const W = 192, H1 = 1024, c = new Uint8Array(W * H1 * 4), q = new Uint8Array(W * H1 * 4);
  const h = (i, j, k) => { const v = Math.sin(i * 127.1 + j * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); }, l = (t) => t * t * (3 - 2 * t);
  const b = (u, v, nu, nv, k) => { const x = u * nu, y = v * nv, i = Math.floor(x), j = Math.floor(y), a = l(x - i), e = l(y - j), g = (m) => ((m % nu) + nu) % nu; return (h(g(i), j, k) * (1 - a) + h(g(i + 1), j, k) * a) * (1 - e) + (h(g(i), j + 1, k) * (1 - a) + h(g(i + 1), j + 1, k) * a) * e; };
  const mix = (a, d, t) => a.map((x, i) => x + (d[i] - x) * t), lim = (t) => Math.max(0, Math.min(1, t));
  for (let y = 0; y < H1; y++) for (let x = 0; x < W; x++) {
    const v = y / H1, u = (x / W + 0.05 * (b(0.3, v, 1, 5, 9) - 0.5) + 1) % 1, i = 4 * (y * W + x);
    const large = b(u, v, 5, 7, 1), fil = 0.5 * b(u, v, 34, 9, 2) + 0.3 * b(u, v, 70, 22, 3) + 0.2 * b(u, v, 96, 90, 4), coule = lim((b(u, v, 9, 3, 5) - 0.56) * 5), nu = lim((b(u, v, 26, 6, 6) * 0.6 + b(u, v, 80, 40, 7) * 0.4 - 0.62) * 7);
    let t = mix([70, 44, 27], [128, 80, 44], lim(large * 0.75 + fil * 0.6 - 0.2)); t = mix(t, [44, 29, 20], coule * 0.75); t = mix(t, [146, 128, 110], nu * 0.6);
    const g = 0.86 + 0.28 * b(u, v, 120, 300, 8);
    c[i] = Math.min(255, t[0] * g); c[i + 1] = Math.min(255, t[1] * g); c[i + 2] = Math.min(255, t[2] * g); c[i + 3] = 255;
    q[i] = 255; q[i + 1] = 255 * lim(0.2 + 0.42 * fil * (1 - coule * 0.7) + 0.1 * large - 0.1 * nu); q[i + 2] = 255 * lim(0.35 + 0.5 * nu); q[i + 3] = 255;
  }
  const tex = (d, srgb) => { const o = new THREE.DataTexture(d, W, H1); if (srgb) o.colorSpace = THREE.SRGBColorSpace; o.wrapS = THREE.RepeatWrapping; o.wrapT = THREE.RepeatWrapping; o.magFilter = THREE.LinearFilter; o.minFilter = THREE.LinearMipmapLinearFilter; o.generateMipmaps = true; o.anisotropy = 4; o.needsUpdate = true; return o; };
  const f = tex(q); ROUILLE = new THREE.MeshStandardMaterial({ map: tex(c, true), roughnessMap: f, metalnessMap: f, metalness: 1, roughness: 1 }); ROUILLE.name = 'acier-mouille-2819';
  return ROUILLE;
}
/** 13 : tige de forage, de la tête jusque dans le trou ; joints tous les 6 pi, brune et mouillée. */
export function tige(api, { incl = MAT.incl, montee = MONTEE, fond = 0.15 } = {}) {
  const m = acierMouille(), g = G(), haut = BAS_TETE, r = 0.057, bas = -(montee - SOL) - fond, L = 1.829;
  const tube = (y0, y1, R, k) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(R, R, y1 - y0, 44, 1, true), m), uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) + k * 0.37, (uv.getY(i) * (y1 - y0)) / 1.9 + k * 0.29); return T(G(o), [AXE, (y0 + y1) / 2, 0]); };
  for (let y = haut, k = 0; y > bas; y -= L, k++) {
    const b = Math.max(bas, y - L);
    // Corps droit et lisse ; manchon du joint à peine plus gros, épaulements et gorge
    g.add(tube(b + 0.003, y - 0.135, r, k), tube(y - 0.13, y - 0.03, r + 0.0025, k + 3));
    g.add(tourne([[0, b], [r - 0.003, b], [r, b + 0.0032]], C.acierB, 'y', [AXE, 0, 0], 44), tourne([[r - 0.0002, y - 0.1355], [r + 0.0025, y - 0.1295]], C.acierB, 'y', [AXE, 0, 0], 44), tourne([[r + 0.0025, y - 0.0305], [r - 0.002, y - 0.026], [r - 0.002, y]], C.acierB, 'y', [AXE, 0, 0], 44));
  }
  const o = user(g, { haut: 2, graisse: 0.5 });   // mouillée : sans poussière jusque dans le trou
  o.userData.patine = { gras: 0, boue: 0 };
  const h = G(o); poseMat(incl, montee).decompose(h.position, h.quaternion, h.scale);
  return [piece('13', G(h), [2.1, 0, 0])];
}
