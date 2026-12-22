// Pièces propres à l'unité 2873, d'après ses photos : contrôleur de la console, porte du groupe, plaque de pied à fentes et pine
// d'ancrage, raccord tournant derrière la broche. Mètres pour les coffrets, millimètres (outils de la foreuse) pour l'acier.
import * as THREE from 'three';
import * as S from '../../viewer/shapes.js';
import { tYZ, to, oblong, souder, gr, k } from '../stm-1500/foreuse/outils.js';
import { plaque, txt, arrondi, fondre, VOYANT } from '../stm-1500/console/outils.js';
import { TOLE_ETIRE } from '../stm-1500/console/groupe.js';
import { peinture, pieces } from '../_machines/peinture.js';

const { at, box, cyl, lathe, extrude, group, ring } = S, PI = Math.PI;

/** Retire d'un objet les triangles dont les trois sommets satisfont garde(x, y, z) dans le repère de l'objet. */
export function rogner(objet, enlever) {
  objet.updateMatrixWorld(true);
  const vides = [], inv = objet.matrixWorld.clone().invert(), v = new THREE.Vector3(), M = new THREE.Matrix4();
  objet.traverse((o) => {
    if (!o.isMesh || !o.geometry.attributes.position) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, P = g.attributes.position, l = [];
    M.multiplyMatrices(inv, o.matrixWorld);
    for (let i = 0; i < P.count; i += 3) { let n = 0; for (let j = 0; j < 3; j++) { v.fromBufferAttribute(P, i + j).applyMatrix4(M); if (enlever(v.x, v.y, v.z)) n++; } if (n < 3) l.push(i); }
    if (l.length * 3 === P.count) return;
    if (!l.length) { vides.push(o); return; }
    const h = new THREE.BufferGeometry(); h.userData = { ...g.userData };
    for (const [nom, a] of Object.entries(g.attributes)) { const s = a.itemSize, T = new a.array.constructor(l.length * 3 * s); l.forEach((i, m) => T.set(a.array.subarray(i * s, (i + 3) * s), m * 3 * s)); h.setAttribute(nom, new THREE.BufferAttribute(T, s, a.normalized)); }
    o.geometry = h;
  });
  for (const o of vides) o.removeFromParent();
  return objet;
}

// ------------------------------------------------------------------ contrôleur « CONSOLE SYSTEM » (photo 60920)
const CREME = 0xd9d7ac;
/** Bouton-poussoir chromé, face vers +Z. */
const bouton = (r, mat, dessin) => group(at(lathe([[r * 1.24, 0], [r * 1.24, 0.005], [r * 1.12, 0.0105], [r * 1.02, 0.0105], [r * 1.02, 0]], 'chrome', { axis: 'z', seg: 36 }), [0, 0, 0]), lathe([[0, 0], [r, 0], [r, 0.0095], [r * 0.93, 0.0112], [r * 0.6, 0.0098], [0, 0.0092]], mat, { axis: 'z', seg: 36 }), dessin === 'I' ? box(0.0024, 0.013, 0.0008, 'white', { pos: [0, 0, 0.0102] }) : dessin === 'O' ? ring(r * 0.45, r * 0.33, 0.0008, 'white', { axis: 'z', pos: [0, 0, 0.0104] }) : null);
const arretUrgence = (r, h = 0.034) => group(cyl(r * 0.52, h * 0.6, 'plastic', { axis: 'z', pos: [0, 0, h * 0.3] }), lathe([[0, h * 0.5], [r * 0.8, h * 0.5], [r, h * 0.62], [r, h * 0.86], [r * 0.93, h * 0.98], [r * 0.56, h], [r * 0.52, h * 0.95], [0, h * 0.95]], 'red', { axis: 'z', seg: 44 }));
const voyant = (nom, couleur, allume) => group(lathe([[0.0075, 0], [0.0075, 0.004], [0.0058, 0.006], [0.0046, 0.006], [0.0046, 0]], 'chrome', { axis: 'z', seg: 22 }), at(S.ball(0.0044, allume ? VOYANT(nom, couleur) : 'plastic'), [0, 0, 0.004]));
/** Coffret inox, plaque crème ; centre au milieu du coffret, face vers +Z. Cotes estimées d'après les manomètres : 0,32 × 0,40 m. */
export function consoleSystem() {
  const W = 0.32, H = 0.4, D = 0.1, w = 0.268, h = 0.352, X = (u) => (u / 1000) * w - w / 2, Y = (v) => h / 2 - (v / 1000) * h, z = D / 2 + 0.0082;
  const g = group(box(W - 0.006, H - 0.006, D, 'steel', { r: 0.004 }), at(fondre(box(W, H, 0.004, 'steel', { r: 0.0015 }), [-1, 1].map((s) => box(0.003, H, 0.016, 'steel', { pos: [s * (W / 2 - 0.0015), 0, -0.007] })), [-1, 1].map((s) => box(W, 0.003, 0.016, 'steel', { pos: [0, s * (H / 2 - 0.0015), -0.007] }))), [0, 0, D / 2 + 0.005]));
  for (const y of [0.12, -0.12]) g.add(box(0.014, 0.05, 0.02, 'steel', { pos: [W / 2 + 0.005, y, D / 2 - 0.004], r: 0.002 }), cyl(0.005, 0.056, 'steel', { pos: [W / 2 + 0.011, y, D / 2 + 0.006] }));
  g.add(at(plaque('consoleSystem2873', arrondi(-w / 2, -h / 2, w / 2, h / 2, 0.014, 6), 0.0008, CREME, (c) => {
    const T = (s, u, v, t = 6.4) => txt(c, s, (u / 1000) * 268, (v / 1000) * 352, t);
    // Plaque salie au bord, cadre noir épais, éraflures et éclaboussures.
    for (let i = 0; i < 90; i++) { const u = Math.abs(Math.sin(i * 12.9898) * 43758.5) % 1, v = Math.abs(Math.sin(i * 78.233) * 12543.1) % 1; c.fillStyle = `rgba(${i % 3 ? '96,74,40' : '40,38,34'},${0.1 + 0.3 * u})`; c.beginPath(); c.ellipse(u * 268, v * 352, 0.4 + 1.1 * v, 0.4 + 0.9 * u, 0, 0, 7); c.fill(); }
    for (let i = 0; i < 26; i++) { const u = Math.abs(Math.sin(i * 7.13) * 9341.7) % 1, v = Math.abs(Math.sin(i * 3.71) * 5711.3) % 1; c.strokeStyle = 'rgba(60,56,40,0.35)'; c.lineWidth = 0.25; c.beginPath(); c.moveTo(90 + u * 110, 60 + v * 130); c.lineTo(90 + u * 110 + 18 * (v - 0.5), 60 + v * 130 + 8 + 26 * u); c.stroke(); }
    c.strokeStyle = '#1b1d26'; c.lineWidth = 5; c.beginPath(); c.roundRect(7, 7, 254, 338, 13); c.stroke();
    [['ESTOP', 165], ['START', 380], ['STOP', 600], ['RESET', 815]].forEach(([s, u]) => T(s, u, 72));
    T('POWER\nON', 185, 338); T('RESET\nON', 800, 345); T('DOOR', 235, 432); T('TRANSMISSION', 490, 436); T('DEAD MEN', 740, 440);
    T('SLOW\nROTATION', 140, 524); T('FAST\nROTATION', 368, 527); T('DEAD MEN\nVALVE', 594, 530); T('PERMISSIVE\nTO OPERATE', 822, 533);
    T('CONSOLE SYSTEM', 485, 752, 19);
    T('MACHINES', 250, 903, 5.4); T('R', 170, 938, 15); T('GER', 285, 938, 15); T('INTERNATIONAL', 250, 970, 4);
    c.fillStyle = '#c4231f'; c.beginPath(); c.arc(0.2 * 268, 0.938 * 352, 6.6, 0, 7); c.fill();
    c.fillStyle = '#3f8fc4'; c.beginPath(); c.moveTo(196, 316); c.lineTo(238, 316); c.lineTo(238, 334); c.quadraticCurveTo(206, 334, 196, 316); c.fill();
  }, { rivets: [], px: 4, rough: 0.5 }), [0, 0, D / 2 + 0.0072]));
  g.add(at(arretUrgence(0.0275), [X(140), Y(196), z]), at(bouton(0.0165, peinture('boutonVert2873', 'plastic', 0x1d7a55), 'I'), [X(372), Y(203), z]), at(bouton(0.0165, peinture('boutonRouge2873', 'plastic', 0xb0202c), 'O'), [X(600), Y(208), z]), at(bouton(0.0165, peinture('boutonBleu2873', 'plastic', 0x24476f)), [X(826), Y(208), z]));
  for (const [u, v, n, c] of [[185, 394, 'ambre', 0xffa21a], [802, 402, 'brun', 0x7a2c14], [232, 486, 'vert', 0x58ff2a], [486, 495], [742, 498], [142, 590], [368, 592], [594, 594], [820, 600, 'vert', 0x58ff2a]]) g.add(at(voyant(`v2873${n}`, c, n && n !== 'brun'), [X(u), Y(v), z]));
  return g;
}
/** Remplace le petit contrôleur du manuel (repère 27 de P079) sur la console posée. */
export function poserConsoleSystem(consoleO) {
  // Contrôleur et équerre du manuel : au-dessus de la tôle du dessus, à droite du poste marche-arrêt.
  rogner(consoleO, (x, y, z) => y > 1.2255 && x > 0.012 && x < 0.3 && z > 0.0 && z < 0.27);
  const g = at(consoleSystem(), [0.127, 1.222 + 0.2, 0.128], [-0.06, 0, 0]);
  consoleO.add(g);
}

// ------------------------------------------------------------------ porte de la boîte électrique du groupe (photos 60921 et 60923)
/** Porte 0,81 × 0,94 m : u vers la droite vue de face, face vers +Z, centre au milieu. */
export function porteGroupe(ROUGE) {
  const g = [], W = 0.81, H = 0.94, R = ROUGE, m = (x0, x1, y0, y1, e, z, mat = R) => box(x1 - x0, y1 - y0, e, mat, { pos: [(x0 + x1) / 2, (y0 + y1) / 2, z] });
  // Cadre chanfreiné, bande pleine du haut.
  const biais = (w, h, l, e) => [[0, h / 2, w, 0], [w / 2, 0, h, -PI / 2], [0, -h / 2, w, PI], [-w / 2, 0, h, PI / 2]].map(([x, y, L, r]) => at(extrude([[-L / 2 + l, -l], [L / 2 - l, -l], [L / 2, 0], [-L / 2, 0]], e, R), [x, y, 0], [0, 0, r]));
  g.push(...biais(W, H, 0.058, 0.04), m(-0.347, 0.347, 0.325, 0.412, 0.005, 0.012));
  // Tôle découpée en marche d'escalier autour des deux fenêtres, puis rebord soudé.
  const F = [[-0.275, -0.255], [-0.075, -0.255], [-0.075, -0.145], [0.3, -0.145], [0.3, 0.255], [-0.045, 0.255], [-0.045, 0.165], [-0.275, 0.165]];
  const T = [[-0.315, -0.295], [0.005, -0.295], [0.005, -0.185], [0.348, -0.185], [0.348, 0.325], [-0.09, 0.325], [-0.09, 0.215], [-0.315, 0.215]];
  g.push(at(extrude(T, 0.005, R, { holes: [F] }), [0, 0, 0.012]));
  F.forEach(([x0, y0], i) => { const [x1, y1] = F[(i + 1) % F.length], h = Math.abs(y1 - y0) < 1e-6; g.push(h ? m(Math.min(x0, x1) - 0.003, Math.max(x0, x1) + 0.003, y0 - 0.003, y0 + 0.003, 0.052, 0.03) : m(x0 - 0.003, x0 + 0.003, Math.min(y0, y1), Math.max(y0, y1), 0.052, 0.03)); });
  // Métal déployé derrière.
  const grille = (x0, x1, y0, y1) => at(TOLE_ETIRE(x1 - x0, y1 - y0, { pas: [0.026, 0.05], b: 0.0055, mat: 'red' }), [(x0 + x1) / 2, (y0 + y1) / 2, 0.004]);
  g.push(grille(-0.347, -0.09, 0.214, 0.326), grille(-0.347, -0.31, -0.295, 0.214), grille(-0.347, 0.347, -0.412, -0.294), grille(0.004, 0.347, -0.295, -0.184));
  g.forEach((o) => o.traverse?.((q) => { if (q.isMesh && q.material.name === 'red') q.material = R; }));
  // Charnières à droite, taquet de fermeture à gauche.
  for (const y of [-0.3, 0.02, 0.3]) g.push(cyl(0.011, 0.075, R, { pos: [W / 2 + 0.012, y, 0.006] }));
  g.push(box(0.05, 0.035, 0.03, R, { pos: [-W / 2 - 0.004, 0.04, 0.012] }), at(S.bolt(0.012, 0, 'zinc', { axis: 'z', washer: true }), [-W / 2 - 0.012, 0.04, 0.028]));
  const o = group(fondre(g));
  // Panneau de commande crème et tôle grise du sectionneur, au fond.
  const zp = -0.012, x0 = -0.3, y1 = 0.27, P = (x, y) => [(x - x0) * 1000, (y1 - y) * 1000];
  o.add(at(plaque('panneauGroupe2873', arrondi(x0, -0.28, 0.035, y1, 0.002), 0.002, 0xd6d4a4, (c) => {
    const t = (s, x, y, h = 6) => txt(c, s, ...P(x, y), h);
    c.strokeStyle = '#1b1c1e'; c.lineWidth = 2; c.strokeRect(12, 6, 312, 538);
    for (let i = 0; i < 60; i++) { const a = Math.abs(Math.sin(i * 12.98) * 4375.8) % 1, b = Math.abs(Math.sin(i * 78.2) * 1254.3) % 1; c.fillStyle = `rgba(110,92,58,${0.08 + 0.2 * a})`; c.beginPath(); c.ellipse(a * 335, b * 550, 1 + 7 * b, 0.6 + 2 * a, a * 3, 0, 7); c.fill(); }
    t('POWER ON', -0.235, 0.155); t('EMERGENCY\nSTOP', -0.235, 0.086, 5.4); t('GC START', -0.235, 0.008); t('GAZ DETECTOR\nRESET', -0.232, -0.063, 5.4); t('SOFTSTART\nFAULT/RESET', -0.232, -0.142, 5.4); t('LOW\nOIL LEVEL', -0.152, -0.142, 5.4); t('HOUR METER', -0.115, 0.006);
  }, { rivets: [], px: 3, rough: 0.5 }), [0, 0, zp]), at(plaque('sectionneur2873', arrondi(0.037, -0.28, 0.325, y1, 0.002), 0.002, 0x77736d, (c) => {
    c.fillStyle = '#111'; c.fillRect(38, 318, 172, 52); c.fillStyle = '#efe9c8'; c.fillRect(38, 370, 172, 56); c.fillStyle = '#c4231f'; c.beginPath(); c.ellipse(124, 344, 72, 21, 0, 0, 7); c.fill();
    txt(c, 'DANGER', 124, 345, 25, { coul: '#fff' }); txt(c, '600', 124, 398, 46, { coul: '#c4231f' });
  }, { rivets: [], px: 2.5 }), [0, 0, zp]));
  const z = zp + 0.0022, B = (x, y, r, mat, h = 0.024) => at(group(ring(r * 1.18, r * 0.9, 0.008, 'chrome', { axis: 'z', pos: [0, 0, 0.004] }), lathe([[0, 0], [r, 0], [r, h * 0.86], [r * 0.9, h], [0, h * 0.96]], mat, { axis: 'z', seg: 30 })), [x, y, z]);
  o.add(B(-0.235, 0.128, 0.0165, VOYANT('ambre2873', 0xffa21a), 0.036), at(arretUrgence(0.02, 0.036), [-0.235, 0.05, z]), B(-0.235, -0.02, 0.0155, 'plastic'), B(-0.232, -0.095, 0.0155, 'plastic'), B(-0.232, -0.185, 0.0165, peinture('voyantJaune2873', 'plastic', 0x9c8b3c), 0.04), B(-0.152, -0.18, 0.0135, peinture('voyantProune2873', 'plastic', 0x3c1a2c), 0.03));
  o.add(at(group(box(0.058, 0.102, 0.012, peinture('clavier2873', 'plastic', 0xa9b6c4), { r: 0.002, pos: [0, 0, 0.006] }), box(0.04, 0.014, 0.001, 'plastic', { pos: [0, 0.02, 0.0126] }), box(0.026, 0.008, 0.0012, VOYANT('rouge2873', 0xff2a5a), { pos: [0.004, 0.02, 0.0128] }), [0, 1, 2, 3, 4, 5].map((i) => at(cyl(0.0056, 0.0014, i === 2 ? 'green' : i === 5 ? 'red' : 'plastic', { axis: 'z' }), [((i % 3) - 1) * 0.0155, i < 3 ? 0.002 : -0.012, 0.0126]))), [-0.115, 0.085, z]));
  o.add(at(group(lathe([[0, 0], [0.034, 0], [0.034, 0.006], [0.028, 0.011], [0.025, 0.007], [0, 0.007]], 'plastic', { axis: 'z', seg: 40 }), box(0.026, 0.006, 0.001, 'white', { pos: [0, 0, 0.0075] })), [-0.115, -0.045, z]));
  // Sectionneur rotatif, poignée noire.
  o.add(at(group(box(0.105, 0.105, 0.018, 'plastic', { r: 0.006, pos: [0, 0, 0.009] }), cyl(0.043, 0.012, 'plastic', { axis: 'z', pos: [0, 0, 0.023] }), at(group(box(0.03, 0.125, 0.03, 'plastic', { r: 0.008, pos: [0, -0.032, 0.046] }), Array.from({ length: 7 }, (_, i) => box(0.031, 0.002, 0.031, 'black', { pos: [0, -0.045 - i * 0.007, 0.0465] }))), [0, 0, 0], [0, 0, -0.62])), [0.16, 0.12, z]));
  return o;
}
/** Change la porte du groupe P068 posé : l'ancienne porte et les organes du coffret qui la touchent sont retirés. */
export function poserPorte(groupeO, ROUGE) {
  for (const o of pieces(groupeO, '5')) rogner(o, (x, y, z) => z < -0.5555 && x > -1.045 && x < -0.15 && y > 0.43 && y < 1.392);
  for (const o of pieces(groupeO, '30')) { o.updateMatrix(); const d = o.position; rogner(o, (x, y, z) => z + d.z < -0.5455); }
  groupeO.add(at(porteGroupe(ROUGE), [-0.605, 0.915, -0.578], [0, PI, 0]));
}

// ------------------------------------------------------------------ plaque de pied à fentes et pine d'ancrage
const AXE = 1235;
/** Pied FBRA-002-305BB : tôle refaite avec les deux oreilles du haut (photos 60909 et 60918) et la fente du bas élargie à 46 × 136 mm. */
export function piedAFentes(objet, mat) {
  // Les deux tirants du manuel (pied → plateforme) ne sont pas montés sur cette machine (photos 60909, 60917, 60918).
  const A = [-0.895, 1.393], D = [0.43, -0.343], L2 = D[0] ** 2 + D[1] ** 2;
  rogner(objet, (x, y, z) => { if (x < -0.9748) return true; const t = Math.min(1, Math.max(0, ((x - A[0]) * D[0] + (y - A[1]) * D[1]) / L2)); return Math.abs(z) > 0.222 && Math.hypot(x - A[0] - D[0] * t, y - A[1] - D[1] * t) < 0.034; });
  const face = [[-230, 760], [-172, 652], [172, 652], [230, 760], [230, 1300], [214, 1345], [230, 1385], [230, 1440], [190, 1480], [90, 1480], [42, 1432], [32, 1396], [-32, 1396], [-42, 1432], [-90, 1480], [-190, 1480], [-230, 1440], [-230, 1385], [-214, 1345], [-230, 1300]];
  const a = Array.from({ length: 41 }, (_, i) => { const t = ((-90 + 9 * i) * PI) / 180; return [112 * Math.cos(t), AXE + 112 * Math.sin(t)]; }).slice(0, 40);
  const o = souder(tYZ(face, -1000, -975, mat, [a, oblong(0, 745, 136, 46, 90), oblong(0, 945, 100, 46, 90)]));
  const g = new THREE.Group(); g.add(objet, o); return g;
}
/** Pine Ø 32 dans la fente du bas, plantée au sol à 60° (angle et longueur estimés). Repère du mât (mm), mât horizontal, décalage dx. */
export function pine(dx, mat) {
  const a = PI / 3, c = [-987 + dx, 745], P = (t) => [(c[0] - t * Math.cos(a)) * k, (c[1] - t * Math.sin(a)) * k, 0], L = (745 + 40) / Math.sin(a);
  return group(S.rod(P(-130), P(L - 60), 0.016, mat, 20), S.rod(P(-132), P(-118), 0.0215, mat, 20));
}

// ------------------------------------------------------------------ raccord derrière la broche (photos 60915 et 60917)
/** Bout de la tige, réduction, raccord à marteau et embouts hexagonaux ; x0 en mm, repère de la tête. Rend { o, bout } (mm). */
export function raccordBroche(x0, ROUILLE) {
  const Y = AXE, T = (p, m, seg = 36) => to('x', p.map(([r, x]) => [r, x0 + x]), Y, 0, m, seg);
  const o = souder(T([[0, 0], [30, 0], [34, 6], [34, 74], [28, 82], [0, 82]], ROUILLE), T([[0, 82], [26, 82], [26, 118], [0, 118]], 'castIron'), T([[0, 112], [44, 112], [47, 116], [47, 160], [42, 166], [0, 166]], 'castIron'),
    [0, 90, 180, 270].map((d) => gr([S.box(0.03, 0.02, 0.022, 'castIron')], [x0 + 138, Y + 52 * Math.sin((d * PI) / 180), 52 * Math.cos((d * PI) / 180)], [-d, 0, 0])),
    T([[0, 166], [33, 166], [36, 169], [36, 200], [33, 203], [0, 203]], 'zinc', 6), T([[0, 203], [24, 203], [24, 216], [0, 216]], 'zinc'), T([[0, 214], [30, 214], [33, 217], [33, 246], [30, 249], [0, 249]], 'zinc', 6));
  return { o, bout: [x0 + 249, Y, 0] };
}
