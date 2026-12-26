// Pages 24 et 25 : treuil à câble « Wireline 900M » et son guide-câble à vis sans fin.
// Axe du tambour = X ; -X : côté chaîne et volant ; +X : moteur hydraulique ; -Z : plaque d'ancrage (mât).
import { teinte, S, THREE, PI, JAUNE, NOIR, fus, pose, arrondi, rect, cercle, tole, boite, cylE, tour, bague, disque, rosace, trousC, boulon, boulons, axeY, roulement, circlip, gerotor, chaine, ovale } from './outils.js';

const YV = 0.225, ZV = 0.05, DX = 0.19; // axe de la vis ; demi-écart des flasques
const Xp = -0.262; // plan de la chaîne

/** Connecteur moulé au bout du fil du capteur de vitesse : bague moletée et corps, dans l'axe du fil. */
const axeConnecteur = () => { const g = S.group(S.cyl(0.0062, 0.008, 'zinc', { seg: 16, pos: [0, 0.02, 0] }), S.cyl(0.0052, 0.018, 'plastic', { seg: 16, pos: [0, 0.008, 0] })); g.position.set(0.029, 0.092, -0.0205); g.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0.65, -0.05, -0.75).normalize()); return g; };

/** Vis d'Archimède croisée : deux filets inverses creusés dans un cylindre d'axe X. */
function visCroisee(x0, x1, r, pas, prof) {
  const nx = 150, na = 40, P = [];
  const R = (x, a) => {
    const d = (s) => { const u = (x / pas - (s * a) / (2 * PI)) % 1, v = Math.abs(((u + 1.5) % 1) - 0.5); return Math.max(0, Math.min(1, (0.19 - v) / 0.05)); };
    return r - prof * Math.max(d(1), d(-1));
  };
  const pt = (i, j) => { const x = x0 + ((x1 - x0) * i) / nx, a = (j / na) * 2 * PI, q = R(x, a); return [x, Math.cos(a) * q, Math.sin(a) * q]; };
  for (let i = 0; i < nx; i++) for (let j = 0; j < na; j++) { const A = pt(i, j), B = pt(i, j + 1), C = pt(i + 1, j + 1), D = pt(i + 1, j); P.push(...A, ...B, ...C, ...A, ...C, ...D); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array((P.length / 3) * 2), 2));
  return new THREE.Mesh(S.creaseNormals(g, 0.5), S.box(1, 1, 1, 'steel').material);
}

export function P025(api) {
  const avant = teinte(null);
  const { part } = api, M = NOIR, U = 'steel', xg = -0.115; // position du chariot
  const p = (r, o, d, k = 0) => part(r, fus(o), d, { noLabel: k > 0 });
  // 11 vis, 12 arbre de guidage, 15 barre de support
  p('11', [visCroisee(-0.125, 0.13, 0.0235, 0.03, 0.0065), cylE('x', 0.13, 0.178, 0.0235, 0, 0, U), cylE('x', 0.178, 0.206, 0.015, 0, 0, U), cylE('x', -0.17, -0.125, 0.0235, 0, 0, U), cylE('x', -0.215, -0.17, 0.0165, 0, 0, U), cylE('x', -0.345, -0.215, 0.0125, 0, 0, U), axeY(disque(0.004, 0.0105, 0.0132, 'black', 'y', [0, 0, 0], 12), 'y', [-0.29, 0, 0])], [0, 0, 0]);
  p('12', [cylE('x', -0.186, 0.186, 0.0175, 0.028, -0.052, U), cylE('x', -0.198, 0.198, 0.0125, 0.028, -0.052, U)], [0, 0.09, -0.12]);
  p('15', [boite(-0.188, 0.188, 0.058, 0.076, -0.108, -0.082, M, 0.0015), S.cyl(0.004, 0.001, 'black', { pos: [0, 0.0765, -0.095], seg: 12 })], [0, 0.16, -0.24]);
  // 17 bloc : alésages de la vis, de l'arbre et du suiveur
  p('17', [tole('x', [[-0.082, -0.0], [-0.034, -0.0], [-0.034, -0.042], [0.036, -0.042], [0.036, 0.044], [-0.034, 0.044], [-0.034, 0.056], [-0.082, 0.056]], xg, 0.082, 'steel', [[0, 0, 0.0265], [-0.052 - 0.003, 0.028, 0.0215]]), bague(0.03, 0.022, 0.042, 0.0465, U, 'y', [xg, 0, 0]), ...[-0.03, 0.03].map((x) => S.cyl(0.0045, 0.002, 'black', { axis: 'z', pos: [xg + x, -0.03, 0.036], seg: 12 }))], [0, 0, 0.0]);
  p('10', [disque(0.0205, 0.024, 0.046, 'brass', 'y', [xg, 0, 0]), S.torus(0.0205, 0.0013, 'black', { axis: 'y', pos: [xg, 0.038, 0] }), tole('x', [[-0.006, 0.026], [0.006, 0.026], [0.003, 0.014], [-0.003, 0.014]], xg, 0.014, 'brass')], [0, 0.11, 0]);
  p('9', [disque(0.0305, 0.0465, 0.056, U, 'y', [xg, 0, 0]), S.cyl(0.002, 0.001, 'brass', { pos: [xg, 0.0565, 0], seg: 10 })], [0, 0.17, 0]);
  [-1, 1].forEach((s, i) => p('1', S.at(boulon(0.0095, 0.0254), [xg + s * 0.021, 0.056, 0]), [0, 0.24, 0], i));
  [-1, 1].forEach((s, i) => { p('5', axeY(bague(0.0262, 0.0237, 0, 0.03, 'brass'), s > 0 ? 'x' : '-x', [xg + s * 0.006, 0, 0]), [s * 0.07, 0, 0.09], i); p('4', axeY(circlip(0.0268, 0.0045, 0, 0.0016), 'x', [xg + s * 0.0385, 0, 0]), [s * 0.13, 0, 0.09], i); });
  p('8', axeY(bague(0.0213, 0.0177, -0.036, 0.036, 'brass'), 'x', [xg, 0.028, -0.055]), [0.14, 0.05, -0.1]);
  p('7', axeY(circlip(0.0217, 0.004, 0, 0.0015), 'x', [xg + 0.0395, 0.028, -0.055]), [0.22, 0.05, -0.1]);
  // Guide : cadre 16, deux rouleaux horizontaux 13-A, deux verticaux 13-B, vis épaulées, écrous et rondelles
  const zg = 0.085, ya = 0.008, yb = -0.108, fr = [];
  for (const s of [-1, 1]) fr.push(tole('x', arrondi([[zg - 0.022, yb - 0.015], [zg + 0.02, yb - 0.02], [zg + 0.03, yb + 0.01], [zg + 0.026, ya + 0.005], [zg + 0.006, ya + 0.022], [zg - 0.02, ya + 0.015], [zg - 0.03, yb + 0.03]], 0.01, 5), xg + s * 0.041, 0.006, M, [arrondi([[zg + 0.004, yb + 0.03], [zg + 0.014, yb + 0.03], [zg + 0.012, ya - 0.03], [zg + 0.002, ya - 0.03]], 0.0045, 4), [zg, ya, 0.0065], [zg, yb, 0.0065]]));
  const pl = arrondi([[xg - 0.044, -0.098], [xg - 0.022, -0.098], [xg - 0.018, -0.086], [xg + 0.018, -0.086], [xg + 0.022, -0.098], [xg + 0.044, -0.098], [xg + 0.044, -0.036], [xg + 0.03, -0.036], [xg + 0.024, -0.024], [xg + 0.012, -0.036], [xg - 0.012, -0.036], [xg - 0.024, -0.024], [xg - 0.03, -0.036], [xg - 0.044, -0.036]], 0.003, 2);
  fr.push(tole('z', pl, zg + 0.03, 0.005, M, [[xg - 0.02, -0.06, 0.0065], [xg + 0.02, -0.06, 0.0065]]), tole('z', pl, zg - 0.03, 0.005, M, [[xg - 0.02, -0.06, 0.0065], [xg + 0.02, -0.06, 0.0065]]), boite(xg - 0.038, xg + 0.038, -0.036, 0.0, 0.037, 0.055, M, 0.002));
  p('16', fr, [0, -0.05, 0.16]);
  const vis = () => fus(tour([[0, -0.089], [0.0045, -0.089], [0.0047, -0.078], [0.0063, -0.076], [0.0063, 0], [0.0095, 0], [0.0095, 0.0065], [0.0085, 0.0078], [0.004, 0.0078], [0.004, 0.003], [0, 0.003]], 'blackOxide', 'y', [0, 0, 0], 20));
  [ya, yb].forEach((y, i) => {
    p('13-A', axeY([bague(0.0254, 0.0066, -0.0365, 0.0365, U), ...[-1, 1].map((s) => bague(0.017, 0.0066, Math.min(s * 0.0365, s * 0.0378), Math.max(s * 0.0365, s * 0.0378), 'brass'))], 'x', [xg, y, zg]), [0, i ? -0.16 : 0.06, 0.2], i);
    p('2', axeY(vis(), 'x', [xg + 0.045, y, zg]), [0.14, i ? -0.16 : 0.06, 0.2], i);
    p('22', axeY(bague(0.011, 0.005, 0, 0.002, 'zinc'), 'x', [xg - 0.0465, y, zg]), [-0.06, i ? -0.16 : 0.06, 0.2], i);
    p('3', axeY([S.cyl(0.0085, 0.0085, 'zinc', { seg: 6 }), bague(0.0072, 0.005, 0.0042, 0.0068, 'cream')], '-x', [xg - 0.0515, y, zg]), [-0.12, i ? -0.16 : 0.06, 0.2], i);
  });
  [-1, 1].forEach((s, i) => { p('13-B', S.at(axeY(bague(0.0127, 0.0066, -0.0265, 0.0265, U), 'z'), [xg + s * 0.02, -0.06, zg]), [0, -0.08, 0.32], i); p('2', axeY(vis(), 'z', [xg + s * 0.02, -0.06, zg + 0.034]), [0, -0.08, 0.44], i + 1); });
  // 20, 21 attaches latérales à gorge ; roulements 6006, rondelle 23, visserie
  const att = (s) => { const X = (a, b) => [Math.min(s * a, s * b), Math.max(s * a, s * b)], c = rect(-0.115, -0.066, 0.05, 0.09, 0.003);
    return [tole('x', c, s * 0.2145, 0.011, 'steel', [[0, 0, 0.021], [-0.08, -0.03, 0.006], [0.03, 0.06, 0.004]]), tole('x', c, s * 0.2, 0.018, 'steel', [arrondi([[-0.095, -0.05], [0.0405, -0.05], [0.0405, 0.066], [-0.095, 0.066]], 0.012)]), bague(0.0285, 0.0277, ...X(0.196, 0.209), 'steel', 'x')]; };
  p('21', att(-1), [-0.24, 0, 0]); p('20', att(1), [0.24, 0, 0]);
  [-1, 1].forEach((s, i) => p('6', axeY(roulement(0.0275, 0.015, 0, 0.013, { etanche: true }), s > 0 ? 'x' : '-x', [s * 0.194, 0, 0]), [s * 0.12, 0, 0], i));
  p('23', bague(0.0205, 0.0128, 0.216, 0.2215, U, 'x'), [0.3, 0, 0]);
  let k = 0;
  for (const s of [-1, 1]) for (const [z, y] of [[-0.105, 0.08], [0.041, 0.08], [-0.105, -0.056], [0.041, -0.056]]) p('19', S.at(boulon(0.0095, 0.0445, s > 0 ? 'x' : '-x'), [s * 0.22, y, z]), [s * 0.36, 0, 0], k++);
  [-1, 1].forEach((s, i) => p('18', S.at(boulon(0.008, 0.032, s > 0 ? 'x' : '-x'), [s * 0.22, 0.067, -0.095]), [s * 0.4, 0.05, 0], i));
  teinte(avant);
  return { view: { dir: [-0.35, 0.5, 1] } };
}

export function P024(api) {
  const avant = teinte(null);
  const { part, sub } = api, J = JAUNE, U = 'steel';
  const p = (r, o, d, k = 0) => part(r, fus(o), d, { noLabel: k > 0 });
  // 3, 4 flasques : bas rond autour du tambour, haut droit adossé à la plaque d'ancrage
  const fl = [...cercle(0, 0, 0.168, 40, -PI * 0.86, PI * 0.12), [0.115, 0.13], [0.105, 0.15], [0.105, 0.33], [-0.1, 0.33], [-0.1, 0.36], [-0.175, 0.36], [-0.175, -0.05]].map(([z, y]) => [z, y]);
  const fenetre = rect(ZV - 0.095, YV - 0.05, ZV + 0.036, YV + 0.07, 0.01);
  const tf = [[0, 0, 0.045], ...trousC(12, 0.118, 0.0065, 0.26), fenetre];
  const flasque = (s) => [tole('x', arrondi(fl, 0.004, 2), s * DX, 0.012, J, tf), tole('x', arrondi([[-0.187, -0.06], [-0.165, -0.06], [-0.165, 0.33], [-0.187, 0.33]], 0.003), s * (DX - 0.012), 0.014, J)];
  p('3', flasque(-1), [-0.28, 0, 0]); p('4', flasque(1), [0.28, 0, 0]);
  // 21 tambour : fût, joues, trou d'attache, arbres
  p('21', [cylE('x', -0.165, 0.165, 0.085, 0, 0, J, 56), ...[-1, 1].map((s) => tour([[0.03, -0.004], [0.148, -0.004], [0.151, 0], [0.148, 0.004], [0.03, 0.004], [0.03, -0.004]], J, 'x', [s * 0.169, 0, 0], 64)), cylE('x', -0.235, 0.215, 0.0225, 0, 0, U), cylE('x', -0.29, -0.235, 0.0125, 0, 0, U), axeY(disque(0.011, 0.0838, 0.0856, 'black', 'y', [0, 0, 0], 20), 'z', [0.145, 0, 0]), S.weldRing(0.086, 0.006, J, { axis: 'x', pos: [-0.163, 0, 0] }), S.weldRing(0.086, 0.006, J, { axis: 'x', pos: [0.163, 0, 0] })], [0, 0, 0]);
  // 23 entretoises
  [[0.158, 0.35], [0.158, -0.55], [0.158, -1.3], [0.158, -2.1]].forEach(([r, a], i) => p('23', [cylE('x', -DX + 0.006, DX - 0.006, 0.0095, Math.sin(a) * r, Math.cos(a) * r, U, 20), ...[-1, 1].map((s) => cylE('x', Math.min(s * (DX + 0.006), s * (DX + 0.014)), Math.max(s * (DX + 0.006), s * (DX + 0.014)), 0.0055, Math.sin(a) * r, Math.cos(a) * r, 'zinc', 6))], [0, Math.sin(a) * 0.14, Math.cos(a) * 0.14], i));
  // 10 paliers à bride, vis et rondelles
  const pal = () => fus([tole('y', arrondi([[-0.057, -0.057], [0.057, -0.057], [0.057, 0.057], [-0.057, 0.057]], 0.028, 8), 0.006, 0.012, 'blackCast', [[0, 0, 0.0226]]), tour([[0.0226, 0.012], [0.046, 0.012], [0.041, 0.026], [0.036, 0.03], [0.0226, 0.03]], 'blackCast'), bague(0.0305, 0.0226, 0.028, 0.036, U), axeY(S.cyl(0.003, 0.004, 'brass', { seg: 6 }), 'x', [0.043, 0.02, 0]), S.cyl(0.0035, 0.01, 'zinc', { seg: 6, pos: [0.03, 0.03, 0.03] })]);
  let k18 = 0, k19 = 0;
  const p18 = (pos, axe, d) => p('18', S.at(boulon(0.0127, 0.0318, axe), pos), d, k18++);
  for (const [i, s] of [-1, 1].entries()) {
    const ax = s > 0 ? 'x' : '-x', x = s * (DX + 0.006);
    p('10', axeY(pal(), ax, [x, 0, 0]), [s * (i ? 0.42 : 0.44), 0, 0], i);
    for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) {
      p('19', axeY(bague(0.013, 0.007, 0, 0.0024, 'zinc'), ax, [x + s * 0.012, a * 0.0425, b * 0.0425]), [s * 0.5, 0, 0], k19++);
      p18([x + s * 0.0144, a * 0.0425, b * 0.0425], ax, [s * 0.56, 0, 0]);
    }
  }
  // 15 couronne du capteur, 13 cloche du moteur, 25 moteur, 14 capteur
  p('15', axeY(tole('y', cercle(0, 0, 0.062, 80).map(([a, b], i) => (i % 10 < 3 ? [a * 0.86, b * 0.86] : [a, b])), 0, 0.01, U, [[0, 0, 0.0255]]), 'x', [DX + 0.048, 0, 0]), [0.62, 0, 0]);
  p('13', axeY([tour([[0.098, 0], [0.135, 0], [0.135, 0.012], [0.105, 0.013], [0.102, 0.03], [0.098, 0.07], [0.09, 0.075], [0.042, 0.075], [0.042, 0.066], [0.088, 0.066], [0.092, 0.03], [0.096, 0.012], [0.098, 0]], J, 'y', [0, 0, 0], 56), boulons(rosace(12, 0.118, ([a, b]) => [a, 0.012, b], 0.26), 0.0095, 'y')], 'x', [DX + 0.006, 0, 0]), [0.68, 0, 0]);
  p('14', S.at([cylE('y', 0, 0.045, 0.006, 0, 0, U, 20), S.cyl(0.011, 0.005, 'zinc', { seg: 6, pos: [0, 0.024, 0] }), S.cyl(0.0075, 0.02, 'black', { pos: [0, 0.054, 0] }), S.tube([[0, 0.062, 0], [0.008, 0.083, -0.001], [0.022, 0.092, -0.013], [0.03, 0.092, -0.022]], 0.0025, 'black', { ends: 'none', seg: 16, radial: 8 }), axeConnecteur()].reduce((g, o) => g.add(o), new THREE.Group()), [DX + 0.048, 0.066, 0.02]), [0.68, 0.2, 0]);
  p('25', axeY(gerotor(0.19, 0.052, NOIR, 0.05), '-x', [DX + 0.097, 0, 0]), [0.85, 0, 0]);
  for (const [a, b] of [[1, 1], [1, -1], [-1, 1], [-1, -1]]) p18([DX + 0.097, a * 0.022, b * 0.063], 'x', [0.98, 0, 0]);
  // 12 pignon du tambour (14 dents), 16 roue de la vis (60 dents), chaîne 40, tendeur 11, 27
  const P40 = 0.0127, r14 = P40 / 2 / Math.sin(PI / 14), r60 = P40 / 2 / Math.sin(PI / 60);
  p('12', axeY([S.gear(r14 - 0.004, r14 + 0.004, 14, 0.0072, 'darkSteel', { axis: 'y', hole: 0.0125 }), bague(0.0205, 0.0125, 0.0036, 0.022, 'darkSteel')], '-x', [Xp, 0, 0]), [-0.52, 0, 0]);
  p('16', axeY([S.gear(r60 - 0.004, r60 + 0.004, 60, 0.0072, 'darkSteel', { axis: 'y', hole: 0.0215 }), bague(0.03, 0.0215, -0.004, 0.0045, 'darkSteel')], '-x', [Xp, YV, ZV]), [-0.55, 0.05, 0]);
  // tracé de la chaîne : grande roue, brin renvoyé par le galet tendeur, petit pignon
  const D = Math.hypot(YV, ZV), dir = Math.atan2(YV, ZV), tr = ovale(0, r14, D, r60, 26).map(([u, v]) => [u * Math.cos(dir) - v * Math.sin(dir), u * Math.sin(dir) + v * Math.cos(dir)]);
  // le brin du côté -Z est poussé vers l'intérieur
  const gal = [-0.03, 0.095], rg = 0.026;
  const tot = []; tr.forEach((q, i) => { tot.push(q); const n = tr[(i + 1) % tr.length]; if (Math.hypot(n[0] - q[0], n[1] - q[1]) > 0.12 && Math.min(n[0], q[0]) < -0.0) { const inv = n[1] < q[1]; const c = Array.from({ length: 7 }, (_, j) => { const a = -0.62 + (1.24 * j) / 6; return [gal[0] + Math.cos(a) * rg, gal[1] + Math.sin(a) * rg]; }); tot.push(...(inv ? c.reverse() : c)); } });
  p('31', pose(chaine(tot.map(([z, y]) => [-y, z]), P40, 0.0085, 1), [Xp, 0, 0], [0, 0, -PI / 2]), [-0.62, 0.02, 0]);
  p('27', axeY([S.gear(rg - 0.006, rg - 0.0005, 12, 0.007, 'darkSteel', { axis: 'y', hole: 0.008 }), bague(0.013, 0.005, -0.007, 0.007, 'zinc'), S.cyl(0.0085, 0.006, 'zinc', { seg: 6, pos: [0, 0.011, 0] }), cylE('y', -0.045, 0.012, 0.0045, 0, 0, 'zinc', 14)], '-x', [Xp, gal[1], gal[0]]), [-0.68, -0.05, -0.1]);
  p('11', [cylE('x', -0.246, -0.197, 0.019, 0.035, -0.1, NOIR, 6), cylE('x', -0.202, -0.196, 0.026, 0.035, -0.1, NOIR, 30), S.at(tole('z', arrondi([[-0.012, -0.012], [0.012, -0.012], [0.01, 0.1], [-0.01, 0.1]], 0.009), 0, 0.007, NOIR), [-0.249, 0.035, -0.1], [Math.atan2(gal[0] + 0.1, gal[1] - 0.035), PI / 2, 0, 'XYZ'])], [-0.42, 0, -0.15]);
  // 8 ensemble vis (page 25)
  part('8', S.at(sub('P025', { quality: 0.7 }), [0, YV, ZV]), [0, 0.16, 0.3]);
  // 7 couvercle de chaîne : tôle roulée, bride et perçage du volant
  const ct = arrondi([[-0.045, -0.06, 0.045], [0.02, -0.062, 0.05], [0.085, 0.03, 0.05], [0.2, 0.2, 0.02], [0.2, 0.372, 0.004], [-0.095, 0.372, 0.004], [-0.105, 0.17, 0.05]], 0, 8), gr = (e) => ct.map(([z, y]) => { const cz = 0.045, cy = 0.17, l = Math.hypot(z - cz, y - cy); return [z + ((z - cz) / l) * e, y + ((y - cy) / l) * e]; });
  p('7', [tole('x', ct, -0.303, 0.003, J, [[ZV, YV, 0.036]]), tole('x', ct, -0.2665, 0.073, J, [gr(-0.003)]), tole('x', gr(0.016), -0.23, 0.003, J, [gr(-0.003)])], [-0.95, 0, 0]);
  // 26 volant débrayable, 22 rondelle, 20 ressort, 17 vis épaulée ; goupilles 24 et 30
  p('26', axeY([tour([[0.0128, 0.0], [0.034, 0], [0.034, 0.045], [0.0128, 0.045], [0.0128, 0]], NOIR), S.torus(0.066, 0.011, NOIR, { axis: 'y', pos: [0, 0.056, 0] }), bague(0.06, 0.0205, 0.045, 0.053, NOIR)], '-x', [-0.268, YV, ZV]), [-1.2, 0, 0]);
  [-1, 1].forEach((s, i) => p('24', cylE('x', -0.285, -0.256, 0.0048, YV + s * 0.026, ZV, U, 14), [-0.6, 0.05 + s * 0.02, 0], i));
  p('22', bague(0.0205, 0.0128, -0.331, -0.3255, U, 'x', [0, YV, ZV]), [-1.32, 0, 0]);
  p('20', S.spring(0.0095, 0.0014, 0.02, 6, U, { axis: 'x', pos: [-0.342, YV, ZV] }), [-1.42, 0, 0]);
  p('17', axeY([cylE('y', -0.008, 0.024, 0.0063, 0, 0, U, 20), tour([[0, 0.024], [0.0125, 0.024], [0.0125, 0.031], [0.005, 0.031], [0.005, 0.027], [0, 0.027]], 'blackOxide')], '-x', [-0.33, YV, ZV]), [-1.52, 0, 0]);
  p('30', axeY(disque(0.004, -0.0254, 0.0254, U, 'y', [0, 0, 0], 14), 'y', [-0.247, YV, ZV]), [-0.46, 0.16, 0]);
  // 6 plaque d'ancrage à quatre fenêtres et tasseaux
  const za = -0.193; const tr6 = []; for (const [a, b] of [[-1, 0], [1, 0], [-1, 1], [1, 1]]) tr6.push(arrondi([[a * 0.085 - 0.06, -0.09 + b * 0.24], [a * 0.085 + 0.06, -0.09 + b * 0.24], [a * 0.085 + 0.06, 0.07 + b * 0.24], [a * 0.085 - (a < 0 && b ? 0.03 : 0.06), 0.07 + b * 0.24], ...(a < 0 && b ? [[a * 0.085 - 0.06, 0.04 + b * 0.24]] : [])], 0.01));
  for (const x of [-0.17, 0.17]) for (const y of [-0.11, 0.3]) tr6.push([x * 0.95, y, 0.009]);
  p('6', [tole('z', rect(-0.215, -0.15, 0.215, 0.36, 0.005), za, 0.01, J, tr6), ...[-1, 1].flatMap((s) => [-0.085, 0.29].map((y) => boite(s * 0.215 - 0.012, s * 0.215 + 0.012, y - 0.045, y + 0.045, za - 0.005, za + 0.022, J, 0.002)))], [0, 0.05, -0.55]);
  let k9 = 0; for (const s of [-1, 1]) for (const y of [-0.105, -0.065, 0.27, 0.31]) p('9', S.at(boulon(0.0127, 0.0318, s > 0 ? 'x' : '-x'), [s * 0.227, y, za + 0.012]), [s * 0.35, 0.05, -0.55], k9++);
  // 1 et 29 gardes supérieurs, 28 toile Linatex sous la lumière du câble, 5 garde latéral, 2 garde inférieur
  const w = 0.168, g1 = [];
  for (const s of [-1, 1]) g1.push(tole('x', arrondi([[-0.13, 0.4], [-0.11, 0.42], [0.13, 0.42, 0.03], [0.145, 0.34], [0.15, 0.2], [0.14, 0.12], [0.128, 0.13], [0.128, 0.34], [-0.09, 0.39], [-0.13, 0.385]], 0.006, 3), s * (w + 0.008), 0.012, J));
  g1.push(tole('y', rect(-w, -0.09, w, 0.125), 0.401, 0.004, J, [rect(-w + 0.025, -0.075, w - 0.025, -0.01, 0.012), arrondi([[-w + 0.03, 0.02], [w - 0.03, 0.02], [w - 0.03, 0.05], [-w + 0.03, 0.05]], 0.014, 6)]), tole('z', rect(-w, 0.19, w, 0.4), 0.142, 0.004, J, [rect(-w + 0.025, 0.25, w - 0.025, 0.37, 0.012)]), S.boltSet([[-0.05, 0.403, 0.075], [0.06, 0.403, 0.075], [0.06, 0.403, 0.005]], 0.008, 0.002, 'zinc', { head: 'button' }));
  p('1', g1, [0, 0.5, 0.1]);
  p('28', tole('y', rect(-w + 0.012, 0.0, w - 0.012, 0.07, 0.006), 0.396, 0.004, 'rubber', [arrondi([[-w + 0.03, 0.033], [w - 0.03, 0.033], [w - 0.03, 0.037], [-w + 0.03, 0.037]], 0.0015)]), [0, 0.42, 0.1]);
  p('29', [boite(-w, w, 0.375, 0.379, -0.17, -0.1, J), S.at(S.box(2 * w, 0.1, 0.004, J), [0, 0.33, -0.112], [0.18, 0, 0]), boite(-w, w, 0.28, 0.284, -0.135, -0.104, J)], [0, 0.34, -0.15]);
  p('5', tole('x', arrondi([[-0.13, 0.42], [0.125, 0.42, 0.03], [0.155, 0.36, 0.02], [0.155, 0.19], [0.13, 0.06], [0.105, 0.16], [0.105, 0.34], [-0.05, 0.36], [-0.05, 0.3], [-0.12, 0.31]], 0.005, 3), w + 0.0185, 0.003, J, [rect(0.112, 0.22, 0.146, 0.31, 0.004), [0.128, 0.36, 0.01], [0.128, 0.18, 0.009]]), [0.3, 0.42, 0.15]);
  const wl = DX - 0.012, seg = (a, b, tr) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); return S.at(tole('z', rect(-wl, -l / 2, wl, l / 2), 0, 0.003, J, tr ? [rect(-wl + 0.025, -l * 0.28, wl - 0.025, l * 0.28, Math.min(0.012, l * 0.12))] : []), [0, (a[1] + b[1]) / 2, (a[0] + b[0]) / 2], [Math.atan2(b[0] - a[0], b[1] - a[1]), 0, 0]); };
  const pr = [[0.178, 0.12], [0.182, -0.04], [0.09, -0.182], [0.03, -0.2], [-0.13, -0.17]];
  p('2', [seg(pr[0], pr[1], true), seg(pr[1], pr[2], true), seg(pr[2], pr[3], false), seg(pr[3], pr[4], true), S.at(S.box(2 * wl, 0.035, 0.003, J), [0, 0.135, 0.172], [-0.45, 0, 0])], [0, -0.35, 0.25]);
  teinte(avant);
  return { view: { dir: [-0.8, 0.45, 1] } };
}
