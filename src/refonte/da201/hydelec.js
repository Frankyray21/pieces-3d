// P09 : support et pupitre de télécommande. P25 : composants du schéma hydraulique à leur place. P28 : commandes
// électriques, phares, arrêts d'urgence, marquages.
import { THREE, S, M, at, fus, serie, conge, rect, tole, bte, cyl, barre, boulon, boulons, soud, cintre, deco, texte, fentes, boyau, boyauSerti, gaine, pend, cercle, grp, LETTRES } from './outils.js';
import { pt, tourner, YB } from './grue.js';
import { XG, ZG, XS, ZS, FY } from './avant.js';
import { XM0, XM1, ZM, YH, YP, XC0, XC1, ZC, YC1, LEVIERS, RESV, FILTRE, POSE_PHARE_TOUR } from './module.js';

const picto = (w, h, fond, f, ppm = 5000) => deco(w, h, f, { fond, ppm });

// ------------------------------------------------------------------ P09
/** Pupitre : boîtier rouge à deux loquets, face noire, manettes, arrêt, voyant ambre, sélecteur (photo du pupitre). */
function pupitre() {
  const w = 0.56, d = 0.27, h = 0.12, y = h, g = [bte(-w / 2, 0, -d / 2, w / 2, h * 0.6, d / 2, 'rouge', 0.006), bte(-w / 2, h * 0.62, -d / 2, w / 2, h, d / 2, 'rouge', 0.006), bte(-w / 2 + 0.004, h * 0.58, -d / 2 + 0.004, w / 2 - 0.004, h * 0.64, d / 2 - 0.004, 'rubber')];
  const face = deco(w - 0.03, d - 0.03, (c, W, H) => {
    c.fillStyle = '#1b1b1c'; c.fillRect(0, 0, W, H); c.strokeStyle = '#e9e7e0'; c.fillStyle = '#e9e7e0'; c.lineWidth = 1.6; c.lineCap = 'round';
    // pictogrammes schématiques : petite foreuse, bras, flèches
    const p = (x, yy, k) => { c.strokeRect(x, yy, 9, 9); c.beginPath(); c.moveTo(x + 4.5, yy); c.lineTo(x + 4.5, yy - 8); c.lineTo(x + 14, yy - 8 + k * 4); c.stroke(); c.beginPath(); c.moveTo(x + 18, yy + 8); c.lineTo(x + 18 + k * 8, yy); c.lineTo(x + 28, yy + 2); c.stroke(); };
    [[22, 78, 1], [22, 100, -1], [150, 70, 1], [175, 70, -1], [96, 142, 1], [96, 166, -1], [96, 190, 1], [355, 56, 1], [330, 104, -1], [500, 66, 1], [500, 100, -1], [398, 142, 1]].forEach((q) => p(...q));
    c.font = '700 7px Arial'; c.textAlign = 'center'; c.fillText('CX033300', W - 30, H - 8); c.fillText('0', 212, 150); c.fillText('I', 246, 150);
  }, { ppm: 1800, r: 0.012 });
  g.push(at(grp(face), [0, y + 0.0008, 0], [-Math.PI / 2, 0, 0]));
  for (const s of [-1, 1]) {
    g.push(S.plate(0.088, 0.088, 0.006, M('zinc'), { r: 0.012 }).translateX(s * 0.19).translateY(y + 0.003).translateZ(-0.03), S.lathe([[0, 0], [0.04, 0], [0.041, 0.006], [0.034, 0.012], [0.036, 0.018], [0.028, 0.025], [0.03, 0.03], [0.02, 0.038], [0.011, 0.042], [0, 0.042]], M('rubber'), { seg: 36, pos: [s * 0.19, y + 0.006, -0.03] }),
      cyl(0.0085, 0.03, 'plastic', 'y', [s * 0.19, y + 0.055, -0.03]), S.lathe([[0, 0], [0.013, 0], [0.019, 0.012], [0.0195, 0.03], [0.022, 0.05], [0.021, 0.066], [0.012, 0.074], [0, 0.076]], M('rubber'), { seg: 32, pos: [s * 0.19, y + 0.06, -0.03] }),
      boulons([-1, 1].flatMap((a) => [-1, 1].map((b) => [s * 0.19 + a * 0.036, y + 0.006, -0.03 + b * 0.036])), 0.005, 0.01, 'y'),
      bte(s * 0.2 - 0.024, h * 0.45, d / 2, s * 0.2 + 0.024, h * 0.8, d / 2 + 0.006, 'zinc', 0.002), bte(s * 0.2 - 0.024, h * 0.6, d / 2 + 0.005, s * 0.2 + 0.024, h * 0.64, d / 2 + 0.01, 'zinc', 0.001));
  }
  g.push(S.lathe([[0, 0], [0.017, 0], [0.017, 0.01], [0.011, 0.012], [0.011, 0.02], [0.02, 0.022], [0.021, 0.03], [0.018, 0.035], [0, 0.036]], M('red'), { seg: 32, pos: [0, y, -0.085] }), S.ring(0.02, 0.012, 0.008, M('zinc'), { seg: 6, pos: [0, y + 0.004, -0.085] }),
    S.ring(0.019, 0.012, 0.009, M('zinc'), { seg: 6, pos: [0, y + 0.0045, -0.025] }), S.lathe([[0, 0.006], [0.0155, 0.006], [0.0155, 0.02], [0.011, 0.028], [0, 0.03]], M('lampAmber'), { seg: 28, pos: [0, y, -0.025] }),
    S.ring(0.02, 0.012, 0.01, M('zinc'), { seg: 28, pos: [-0.048, y + 0.005, 0.045] }), cyl(0.013, 0.014, 'plastic', 'y', [-0.048, y + 0.013, 0.045]), at(S.box(0.007, 0.012, 0.03, M('lightGrey'), { r: 0.002 }), [-0.048, y + 0.024, 0.045], [0, 0.7, 0]));
  return grp(g);
}
export const P09 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k), yp = 0.8, W = 0.31;
  // joues galvanisées de la monture
  const jo = conge([[-0.15, yp - 0.06], [0.05, yp - 0.06], [0.2, yp + 0.12], [0.2, yp + 0.33], [-0.15, yp + 0.33]], 0.006);
  p(4, grp(...[-1, 1].map((s) => grp(tole('zy', jo, s * W, 0.004, 'galva'), bte(s * W, yp + 0.326, -0.15, s * (W + 0.045), yp + 0.33, 0.2, 'galva', 0.001), bte(s * W, yp - 0.06, -0.152, s * (W - 0.03), yp + 0.33, -0.148, 'galva', 0.001))), bte(-W, yp - 0.06, -0.12, W, yp - 0.054, -0.06, 'galva', 0.001), bte(-W, yp - 0.06, 0.02, W, yp - 0.054, 0.05, 'galva', 0.001)), [0, 0.15, 0]);
  p(6, grp(cintre([[-0.27, yp - 0.05, -0.1], [-0.27, yp + 0.24, -0.1], [-0.27, yp + 0.24, 0.1], [0.27, yp + 0.24, 0.1], [0.27, yp + 0.24, -0.1], [0.27, yp - 0.05, -0.1]], 0.0107, 'galva', 0.045), ...[-1, 1].map((s) => bte(s * 0.29, yp - 0.053, -0.13, s * 0.25, yp - 0.047, 0.09, 'galva', 0.001))), [0, 0.42, 0]);
  api.add(at(fus(pupitre()), [0, yp - 0.045, 0]));
  p(1, grp(S.shell(0.0302, 0.0255, 0.72, M('galva'), { pos: [0, 0.38, 0], seg: 32 }), S.plate(0.32, 0.32, 0.01, M('galva'), { r: 0.02 }).translateY(0.005), S.weldRing(0.032, 0.007, M('galva'), { pos: [0, 0.012, 0] }), S.plate(0.14, 0.2, 0.008, M('galva')).translateY(0.736).translateZ(-0.03), ...[0, 1, 2, 3].map((i) => { const o = tole('xy', [[0.029, 0.01], [0.1, 0.01], [0.029, 0.09]], 0, 0.006, 'galva'); const g = grp(o); g.rotation.y = i * 1.571 + 0.785; return g; })), [0, -0.25, 0]);
  p(5, grp(barre([0, 0.6, -0.04], [0, 0.03, -0.42], 0.0135, 'galva'), bte(-0.03, 0.015, -0.46, 0.03, 0.021, -0.4, 'galva', 0.001), bte(-0.025, 0.56, -0.08, 0.025, 0.64, -0.028, 'galva', 0.004)), [0, -0.05, -0.35]);
  p(2, grp(cyl(0.0063, 0.09, 'zinc', 'x', [0, 0.6, -0.055]), S.torus(0.014, 0.002, M('zinc'), { axis: 'z', pos: [0.055, 0.6, -0.055] })), [0.25, 0, 0]);
  const pin = fus(S.tube([[0, 0.014, 0], [0, -0.03, 0]], 0.0014, M('zinc'), { seg: 4 }), S.tube([[0, 0.014, 0], [0.008, 0.02, 0], [0.012, 0.01, 0], [0.006, -0.004, 0], [0.008, -0.028, 0]], 0.0014, M('zinc'), { seg: 20 }));
  serie(api, 3, pin, [[-0.27, yp - 0.03, 0.06], [0.27, yp - 0.03, 0.06], [-0.27, yp - 0.03, -0.075], [0.27, yp - 0.03, -0.075]], (q) => [Math.sign(q[0]) * 0.25, 0.05, 0]);
  const p3 = [[-0.05, 0.7445, -0.1], [0.05, 0.7445, -0.1], [0, 0.7445, 0.04]];
  serie(api, 7, fus(S.bolt(0.0095, 0.057, M('zinc'))), p3.map(([x, y, z]) => [x, y + 0.0045, z]), [0, 0.12, 0.3]);
  serie(api, 9, fus(S.washer(0.0105, 0.005, 0.0022, M('zinc'))), p3.flatMap(([x, y, z]) => [[x, y + 0.0032, z], [x, y - 0.0135, z]]), (q) => [0, q[1] > 0.74 ? 0.08 : -0.08, 0.3]);
  serie(api, 10, fus(S.ring(0.0085, 0.005, 0.003, M('zinc'))), p3.map(([x, y, z]) => [x, y - 0.0165, z]), [0, -0.12, 0.3]);
  serie(api, 8, fus(S.nut(0.0143, 0.0085, M('zinc'))), p3.map(([x, y, z]) => [x, y - 0.0225, z]), [0, -0.16, 0.3]);
  const p4 = [-1, 1].flatMap((a) => [-0.09, 0.035].map((z) => [[a * (W + 0.002), yp - 0.03, z], a]));
  serie(api, 11, fus(S.bolt(0.0079, 0.05, M('zinc'), { axis: 'x' })), p4.map(([q, a]) => [[q[0] + a * 0.0032, q[1], q[2]], a > 0 ? [0, 0, 0] : [0, Math.PI, 0]]), (q) => [Math.sign(q[0]) * 0.35, 0, 0]);
  serie(api, 12, fus(S.ring(0.0072, 0.0042, 0.0026, M('zinc'), { axis: 'x' })), p4.map(([q, a]) => [q[0] + a * 0.0015, q[1], q[2]]), (q) => [Math.sign(q[0]) * 0.28, 0, 0]);
  return { view: { dir: [0.45, 0.6, 1.1] } };
};

// ------------------------------------------------------------------ P25
/** Coupleur rapide (axe −Z, sortie vers la gauche de la machine) : d = diamètre nominal. */
const coupleur = (d, femelle) => femelle
  ? grp(cyl(d * 0.62, d * 0.7, 'zinc', 'z', [0, 0, -d * 0.4], { seg: 6 }), cyl(d * 0.72, d * 1.7, 'steel', 'z', [0, 0, -d * 1.55]), S.ring(d * 0.8, d * 0.6, d * 0.35, M('steel'), { axis: 'z', pos: [0, 0, -d * 1.25] }), S.ring(d * 0.8, d * 0.6, d * 0.2, M('steel'), { axis: 'z', pos: [0, 0, -d * 2.0] }), S.ring(d * 0.7, d * 0.45, d * 0.05, M('rubber'), { axis: 'z', pos: [0, 0, -d * 2.42] }))
  : grp(cyl(d * 0.62, d * 0.7, 'zinc', 'z', [0, 0, -d * 0.4], { seg: 6 }), cyl(d * 0.6, d * 0.8, 'steel', 'z', [0, 0, -d * 1.1]), cyl(d * 0.66, d * 0.16, 'steel', 'z', [0, 0, -d * 1.45]), cyl(d * 0.47, d * 0.8, 'steel', 'z', [0, 0, -d * 1.85]));
export const CLOISON = { x0: -0.392, x1: -0.262, y0: 0.745, y1: 1.06, z: -0.7 };
/** Face perforée du refroidisseur et lettres MRI ajourées. */
function refroidisseur() {
  const x0 = XC0, x1 = XC1, z0 = ZC, z1 = ZM + 0.003, y0 = 0.802, y1 = YC1, t = 0.004, cz = (z0 + z1) / 2, cy = 1.175, R = 0.243, g = [];
  // face arrière : cadre à bord rond, rosace ajourée en fentes, trois pastilles pleines en biais
  g.push(tole('zy', rect(z0, y0, z1, y1, 0.012), x0, t, 'rouge', [cercle(cz, cy, R, 72)]));
  const fa = at(grp(fentes([cercle(0, 0, R + 0.002, 72)], { e: 0.0015, pasY: 0.0132, plein: 0.004, pasX: 0.034 })), [x0 - 0.0008, cy, cz], [0, -Math.PI / 2, 0]); g.push(fa);
  for (const k of [-1, 0, 1]) g.push(cyl(0.069, 0.003, 'rouge', 'x', [x0 - 0.001, cy + k * 0.076, cz + k * 0.142], { seg: 48 }));
  // caisson : dessus, dessous, joue gauche, arêtes arrondies ; flanc droit ajouré « MRI »
  g.push(bte(x0, y1 - t, z0, x1, y1, z1, 'rouge', 0.0015), bte(x0, y0, z0, x1, y0 + t, z1, 'rouge'), bte(x0, y0, z0, x1, y1, z0 + t, 'rouge', 0.0015), ...[z0 + 0.004, z1 - 0.004].map((z) => S.rod([x0 + 0.004, y1 - 0.004, z], [x1, y1 - 0.004, z], 0.0055, M('rouge'))), S.rod([x0 + 0.002, y1 - 0.004, z0 + 0.004], [x0 + 0.002, y1 - 0.004, z1 - 0.004], 0.0055, M('rouge')));
  const H = 0.225, K = 0.31, polys = [], xl = x0 + 0.095, yl = 1.055; let x = 0;
  // sur le flanc droit, l'avant est à droite du lecteur : le texte se lit de x0 vers x1
  for (const c of 'MRI') { const L = LETTRES[c]; polys.push([L.c.map(([a, b]) => [x + a * K * 0.86, b * H]), L.t && L.t.map(([a, b]) => [x + a * K * 0.86, b * H])]); x += L.l * K * 0.86 + 0.026; }
  const dx = (x1 - x0 - x) / 2 + 0.01 - 0.095, tr = polys.map(([c]) => c.map(([a, b]) => [xl + dx + a, yl + b]));
  g.push(tole('xy', rect(x0, y0, x1, y1, 0.008), z1 + t / 2, t, 'rouge', tr));
  const gr = fentes(tr, { e: 0.0012, pasY: 0.0125, plein: 0.0034, pasX: 0.034 }); gr.position.z = z1 + t - 0.0006; g.push(gr);
  const trou = polys[1][1].map(([a, b]) => [xl + dx + a, yl + b]); g.push(tole('xy', trou, z1 + t / 2 + 0.0002, t, 'rouge'));
  // garniture intérieure sombre et fond avant du caisson
  g.push(bte(x1 - 0.004, y0, z0, x1, y1, z1, 'noirChassis'), bte(x0 + 0.005, y0 + t, z0 + t, x1 - 0.004, y1 - t - 0.001, z0 + t + 0.002, 'noirChassis'), bte(x0 + 0.005, y1 - t - 0.007, z0 + t, x1 - 0.004, y1 - t - 0.005, z1 - 0.002, 'noirChassis'), bte(x0 + 0.005, y0 + t, z0 + t, x1 - 0.004, y0 + t + 0.002, z1 - 0.002, 'noirChassis'),
    bte(x0 + 0.28, 1.0, z1 - 0.05, x1 - 0.005, 1.35, z1 - 0.048, 'noirChassis'), bte(x0 + 0.01, 1.0, z1 - 0.012, x0 + 0.2, 1.35, z1 - 0.01, 'noirChassis'));
  // faisceau, buse, ventilateur visible derrière la rosace
  g.push(bte(x0 + 0.2, y0 + 0.03, z0 + 0.03, x0 + 0.27, y1 - 0.03, z1 - 0.03, 'noirChassis'), ...Array.from({ length: 26 }, (_, i) => bte(x0 + 0.198, y0 + 0.045 + i * 0.0255, z0 + 0.04, x0 + 0.2, y0 + 0.049 + i * 0.0255, z1 - 0.04, 'castAlu')));
  g.push(S.shell(R + 0.015, R + 0.011, 0.07, M('noirChassis'), { axis: 'x', pos: [x0 + 0.15, cy, cz], seg: 48 }), cyl(0.05, 0.05, 'zinc', 'x', [x0 + 0.13, cy, cz]));
  for (let i = 0; i < 8; i++) { const o = S.box(0.004, 0.18, 0.085, M('noirChassis'), { r: 0.001 }); o.rotation.y = 0.6; o.position.y = 0.135; const h = grp(o); h.position.set(x0 + 0.14, cy, cz); h.rotation.x = i * Math.PI / 4; g.push(h); }
  for (const r of [0.07, 0.12, 0.17, 0.22]) g.push(S.torus(r, 0.0018, M('zinc'), { axis: 'x', pos: [x0 + 0.075, cy, cz] }));
  for (let i = 0; i < 12; i++) g.push(barre([x0 + 0.077, cy, cz], [x0 + 0.077, cy + Math.cos(i * 0.5236) * 0.225, cz + Math.sin(i * 0.5236) * 0.225], 0.0015, 'zinc', 6));
  // collecteurs et raccords du faisceau, vis de façade
  g.push(boulons([[y0 + 0.025, z0 + 0.03], [y0 + 0.025, cz], [y0 + 0.025, z1 - 0.03], [y1 - 0.03, z0 + 0.03], [y1 - 0.03, cz], [y1 - 0.03, z1 - 0.03], [cy, z0 + 0.025], [cy, z1 - 0.025]].map(([y, z]) => [x0 - t / 2, y, z]), 0.0095, 0.02, '-x'));
  g.push(boulons([[x0 + 0.04, y0 + 0.03], [(x0 + x1) / 2, y0 + 0.03], [x1 - 0.04, y0 + 0.03], [x0 + 0.04, y1 - 0.03], [(x0 + x1) / 2, y1 - 0.03], [x1 - 0.04, y1 - 0.03], [x0 + 0.03, 1.17], [x1 - 0.02, 1.17]].map(([a, y]) => [a, y, z1 + t]), 0.0095, 0.02, 'z'));
  return grp(g);
}
const cart = (r, h, m = 'zinc') => grp(cyl(r, h * 0.35, m, 'y', [0, h * 0.18, 0], { seg: 6 }), cyl(r * 0.72, h * 0.6, m, 'y', [0, h * 0.6, 0]), cyl(r * 0.4, h * 0.2, m, 'y', [0, h, 0], { seg: 6 }));
const bloc = (w, h, d, m = 'castAlu') => grp(S.box(w, h, d, M(m), { r: 0.003 }));

/** Boucles du faisceau ombilical, posées sur les deux crochets du flanc gauche. k : grandeur, dz : rang vers l'extérieur. */
export const CROCHETS = [[0.04, 1.255], [1.12, 1.255]];
function boucle(k, dz, tours = 1, ph = 0) {
  const P = [], B = [[0.04, 1.275, 0], [0.32, 1.225, 0.3], [0.58, 1.205, 0.35], [0.86, 1.225, 0.3], [1.12, 1.275, 0], [1.235, 1.19, 0.35], [1.2, 1.02, 0.7], [1.0, 0.88, 0.95], [0.72, 0.8, 1], [0.44, 0.795, 1], [0.17, 0.87, 0.95], [-0.03, 1.02, 0.7], [-0.065, 1.18, 0.35]];
  for (let t = 0; t < tours; t++) B.forEach(([x, y, v], i) => { const c = [0.58, 1.27], q = i < 5 && (i === 0 || i === 4) ? 1 : k; P.push([c[0] + (x - c[0]) * (i < 5 ? 1 + (k - 1) * 0.25 : 1 + (k - 1) * 0.55), y < 1.2 || i > 4 ? c[1] + (y - c[1]) * k : y + (1 - k) * 0.03 * q, -0.79 - dz - v * 0.035 - Math.sin(i * 2.1 + ph) * 0.006]); });
  P.push([...P[0].slice(0, 2), P[0][2] - 0.012]);
  return P;
}
export const boucleManchon = () => boucle(1.1, 0.055, 1, 2).slice(0, 13);

export const P25 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k), T = (o, x, y, z, rot) => at(grp(o), [x, y, z], rot);
  // --- groupe de pompage, devant le volant du moteur
  p(1, grp(cyl(0.085, 0.02, 'blackCast', 'x', [-0.56, 1.05, 0.36]), cyl(0.062, 0.1, 'blackCast', 'x', [-0.505, 1.05, 0.36]), bte(-0.475, 0.985, 0.295, -0.43, 1.115, 0.425, 'blackCast', 0.012), cyl(0.026, 0.03, 'zinc', 'z', [-0.45, 1.05, 0.44], { seg: 6 }), cyl(0.032, 0.03, 'zinc', 'z', [-0.45, 1.05, 0.28], { seg: 6 }), bte(-0.53, 1.11, 0.33, -0.47, 1.145, 0.39, 'blackCast', 0.006), boulons([[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => [-0.549, 1.05 + a * 0.052, 0.36 + b * 0.052]), 0.0127, 0.02, 'x')), [0.3, 0, 0.2]);
  p(3, grp(S.lathe([[0, 0], [0.03, 0], [0.052, 0.02], [0.057, 0.05], [0.057, 0.15], [0.052, 0.18], [0.03, 0.2], [0, 0.202]], M('blackCast'), { seg: 36, pos: [-0.5, 0.84, 0.02] }), cyl(0.017, 0.03, 'zinc', 'y', [-0.5, 0.828, 0.02], { seg: 6 }), S.ring(0.06, 0.0572, 0.025, M('zinc'), { pos: [-0.5, 0.95, 0.02] })), [0.3, 0, -0.1]);
  // --- distributeur de translation, six sections, sous le pupitre incliné
  const lz = LEVIERS.slice(0, 6).map((q) => q[2]), zm = (lz[0] + lz[5]) / 2;
  p(4, grp(...lz.map((z) => grp(bte(-1.14, 1.375, z - 0.022, -1.06, 1.455, z + 0.022, 'blackCast', 0.003), cyl(0.012, 0.02, 'zinc', 'x', [-1.055, 1.395, z], { seg: 6 }), cyl(0.013, 0.03, 'blackCast', 'y', [-1.118, 1.47, z]),
    barre([-1.118, 1.48, z], [-1.137, 1.615, z], 0.0055, 'steel', 10), S.lathe([[0, 0], [0.008, 0], [0.0125, 0.03], [0.0125, 0.055], [0.007, 0.066], [0, 0.067]], M('plastic'), { seg: 16, pos: [0, 0, 0] }).translateX(-1.1345).translateY(1.6).translateZ(z).rotateZ(0.14))), ...[-1, 1].map((s) => bte(-1.14, 1.375, zm + s * 0.143, -1.06, 1.455, zm + s * 0.172, 'blackCast', 0.003)), ...[1.39, 1.44].map((y) => cyl(0.005, 0.36, 'zinc', 'z', [-1.1, y, zm]))), [-0.3, 0.3, 0]);
  // --- distributeur Hiab derrière la plaque avant : sept sections, poussoirs au ras du bord du haut
  const zh = Array.from({ length: 7 }, (_, i) => ZS + 0.21 - i * 0.07);
  p(5, grp(...zh.map((z) => grp(bte(XS - 0.095, 0.83, z - 0.03, XS - 0.02, 0.97, z + 0.03, 'blackCast', 0.003), bte(XS - 0.09, 0.97, z - 0.02, XS - 0.03, 1.05, z + 0.02, 'plastic', 0.004), cyl(0.011, 0.022, 'zinc', 'y', [XS - 0.045, 1.06, z], { seg: 6 }), cyl(0.0075, 0.02, 'zinc', 'y', [XS - 0.075, 1.058, z + 0.012]), bte(XS - 0.088, 0.75, z - 0.018, XS - 0.03, 0.83, z + 0.018, 'plastic', 0.004), ...[0.87, 0.93].map((y) => cyl(0.013, 0.024, 'zinc', 'x', [XS - 0.106, y, z], { seg: 6 })))), ...[-1, 1].map((s) => bte(XS - 0.095, 0.83, ZS + s * 0.24, XS - 0.02, 0.97, ZS + s * 0.268, 'blackCast', 0.004))), [-0.35, 0.2, 0]);
  // --- valves et accessoires dans le module (places estimées)
  const xv = -0.445;
  p(35, grp(bte(xv - 0.05, 0.9, -0.32, xv + 0.02, 1.0, -0.1, 'castAlu', 0.003), ...[0, 1, 2, 3].map((i) => cyl(0.013, 0.02, 'zinc', 'x', [xv - 0.058, 0.95, -0.29 + i * 0.055], { seg: 6 }))), [0.25, 0, -0.2]);
  p(6, T(cart(0.016, 0.06), xv - 0.015, 1.0, -0.28), [0.25, 0.15, -0.2]);
  serie(api, 33, fus(cart(0.015, 0.055, 'blackOxide')), [[xv - 0.015, 1.0, -0.22], [xv - 0.015, 1.0, -0.17]], [0.25, 0.2, -0.15]);
  p(32, T(cart(0.014, 0.035), xv - 0.015, 1.0, -0.125), [0.25, 0.15, -0.05]);
  p(7, S.ring(0.018, 0.00787, 0.008, M('steel'), { axis: 'x', pos: [xv - 0.075, 0.95, -0.29], seg: 28 }), [-0.2, 0.1, -0.2]);
  const vb = (x, y, z, m, dessus) => grp(T(bloc(0.05, 0.06, 0.05, m), x, y, z), T(dessus, x, y + 0.03, z), cyl(0.01, 0.014, 'zinc', 'z', [x, y - 0.005, z + 0.031], { seg: 6 }), cyl(0.01, 0.014, 'zinc', 'z', [x, y - 0.005, z - 0.031], { seg: 6 }));
  p(11, vb(-0.47, 1.25, -0.25, 'castAlu', cart(0.012, 0.05)), [0.25, 0.1, -0.2]);
  p(24, vb(-0.47, 1.25, -0.13, 'castAlu', cart(0.012, 0.05)), [0.25, 0.1, -0.1]);
  p(27, vb(-0.47, 1.38, -0.19, 'blackCast', grp(cyl(0.016, 0.055, 'plastic', 'y', [0, 0.03, 0]), bte(-0.015, 0.06, -0.012, 0.015, 0.08, 0.02, 'plastic', 0.003))), [0.25, 0.25, -0.2]);
  p(23, vb(-0.47, 1.25, 0.02, 'steel', grp(cyl(0.006, 0.03, 'steel', 'y', [0, 0.015, 0]), bte(-0.008, 0.028, -0.01, 0.07, 0.034, 0.01, 'red', 0.002))), [0.25, 0.15, 0]);
  p(25, grp(cyl(0.013, 0.02, 'zinc', 'x', [-0.485, 1.12, -0.19], { seg: 6 }), cyl(0.014, 0.045, 'plastic', 'x', [-0.453, 1.12, -0.19]), cyl(0.009, 0.012, 'brass', 'x', [-0.424, 1.12, -0.19])), [0.25, 0, 0]);
  serie(api, 9, fus(bte(-0.004, -0.025, -0.05, 0, 0.025, 0.05, 'zinc', 0.001), bte(-0.03, -0.025, -0.05, 0, -0.021, 0.05, 'zinc', 0.001)), [[-0.436, 1.17, 0.14], [-0.436, 1.17, -0.08]], [0.3, 0, 0]);
  serie(api, 31, fus(cyl(0.011, 0.045, 'brass', 'z', [0, 0, 0], { seg: 6 }), cyl(0.008, 0.022, 'brass', 'x', [-0.012, 0, 0], { seg: 6 }), ...[-1, 1].map((s) => cyl(0.007, 0.012, 'zinc', 'z', [0, 0, s * 0.028], { seg: 6 }))), [[-0.447, 1.175, 0.11], [-0.447, 1.175, 0.17], [-0.447, 1.175, -0.08]], [0.25, 0.05, 0]);
  // --- sur le réservoir : tête de filtre de retour, élément, sonde, reniflard, coude d'aspiration
  const { x0, x1, y0, y1, z0, z1 } = RESV, xf = x0 + 0.12, zf = (z0 + z1) / 2;
  api.part(12, api.sub('P26'), [0, 0, -0.35]);
  p(13, grp(cyl(0.052, 0.035, 'castAlu', 'y', [xf, y1 + 0.027, zf]), cyl(0.056, 0.01, 'castAlu', 'y', [xf, y1 + 0.05, zf]), cyl(0.02, 0.03, 'zinc', 'x', [xf + 0.062, y1 + 0.03, zf], { seg: 6 })), [0, 0.3, -0.35]);
  p(14, S.shell(0.038, 0.02, 0.17, M('cream'), { pos: [xf, y0 + 0.13, zf], seg: 40 }), [-0.3, 0.1, -0.55]);
  p(8, grp(cyl(0.012, 0.02, 'zinc', 'y', [x1 - 0.06, y1 + 0.018, z0 + 0.07], { seg: 6 }), cyl(0.011, 0.03, 'plastic', 'y', [x1 - 0.06, y1 + 0.04, z0 + 0.07]), cyl(0.004, 0.2, 'steel', 'y', [x1 - 0.06, y1 - 0.09, z0 + 0.07])), [0, 0.35, -0.35]);
  p(30, grp(S.lathe([[0, 0], [0.02, 0], [0.02, 0.018], [0.036, 0.022], [0.038, 0.03], [0.038, 0.058], [0.033, 0.066], [0, 0.068]], M('safety'), { seg: 36, pos: [-0.69, YH + 0.012, -0.28] })), [0, 0.45, 0]);
  p(20, grp(cyl(0.034, 0.03, 'zinc', 'z', [x0 + 0.1, y0 + 0.055, z1 + 0.04], { seg: 6 }), cintre([[x0 + 0.1, y0 + 0.055, z1 + 0.05], [x0 + 0.1, y0 + 0.055, z1 + 0.1], [x0 + 0.1, y0 + 0.01, z1 + 0.145]], 0.027, 'zinc', 0.03)), [0, 0, 0.1]);
  p(37, grp(cyl(0.03, 0.02, 'zinc', 'z', [-0.45, 1.05, 0.255], { seg: 6 }), S.lathe([[0.02, 0], [0.024, 0.004], [0.027, 0.008], [0.024, 0.012], [0.027, 0.02], [0.024, 0.024], [0.027, 0.032], [0.024, 0.036], [0.02, 0.04]], M('zinc'), { axis: '-z', pos: [-0.45, 1.05, 0.25] })), [0.2, 0, -0.1]);
  api.part(28, api.sub('P27'), [0.1, 0, 0.4]);
  p(15, refroidisseur(), [-0.55, 0, 0.25]);
  // --- coupleurs rapides de la cloison, avec leurs bouchons
  const zc = CLOISON.z - 0.006, xa = -0.358, xb = -0.297, d34 = 0.034, d38 = 0.024, C = (r, d, f, x, y) => p(r, T(coupleur(d, f), x, y, zc), [0, 0, -0.3]);
  C(16, d34, true, xa, 1.01); C(16, d34, true, xa, 0.93); C(18, d34, false, xb, 1.01); C(18, d34, false, xb, 0.93); C(21, d38, true, xa, 0.85); C(26, d38, false, xb, 0.85);
  const bou = (d, y, x, m) => grp(S.lathe([[0, 0], [d * 0.62, 0], [d * 0.78, d * 0.12], [d * 0.78, d * 0.7], [d * 0.6, d * 0.7], [d * 0.6, d * 0.2], [0, d * 0.2]].reverse().map(([r, q]) => [r, -q]), M(m), { axis: 'z', seg: 28 }).translateX(x).translateY(y));
  p(17, at(bou(d34, 0.93, xb, 'rubber'), [0, 0, zc - d34 * 2.45], [0, 0, 0]), [0, 0, -0.42]);
  p(19, at(grp(cyl(d34 * 0.44, 0.03, 'rubber', 'z', [xa, 0.93, 0.004]), cyl(d34 * 0.8, 0.01, 'rubber', 'z', [xa, 0.93, -0.012])), [0, 0, zc - d34 * 2.45]), [0, 0, -0.42]);
  p(22, at(bou(d38, 0.85, xb, 'rubber'), [0, 0, zc - d38 * 2.45], [0, 0, 0]), [0, 0, -0.42]);

  // --- 34 : boyaux du bras et de la pince
  const h = [], w = (a, b, c) => pt([a, b, c]), r1 = 0.0075, L = (l) => l.map((q) => w(...q));
  // le long du bras, dans les brides, puis boucle lâche vers la pince
  const ports = [[0.385, YB + 0.06, ZG + 0.062], [0.385, YB - 0.06, ZG + 0.062], [0.25, 1.86, ZG + 0.05], [0.235, 1.87, ZG - 0.055], [0.1, 1.81, ZG + 0.07], [0.06, 1.77, ZG - 0.07], [-0.02, 1.66, ZG + 0.05], [-0.03, 1.65, ZG - 0.05]];
  ports.forEach((q, i) => {
    const s = i % 2 ? -1 : 1, k = i >> 1, za = ZG + s * (0.068 + 0.004 * (k % 2)), ya = YB + (s > 0 ? 0.041 : 0.056) - k * 0.017 - (s < 0 && k > 1 ? 0.045 : 0), fl = 0.2 + 0.055 * ((i * 5) % 4);
    h.push(boyau(L([[1.83 + 0.012 * k, ya - 0.05, za], [1.74, ya, za], [1.3, ya - 0.002, za], [0.93, ya, za], [0.82, ya - 0.05, za + s * 0.03], [0.7 - 0.02 * k, YB - fl, za + s * (0.035 + 0.01 * k)], [0.55 - 0.03 * k, YB - fl - 0.03, za + s * (0.04 + 0.012 * k)], [q[0] + 0.09, q[1] - fl * 0.45, q[2] + s * 0.055], [q[0] + 0.02, q[1] - 0.03, q[2] + s * 0.035], q]), r1, i % 3 ? 'hose' : 'boyauGris'));
    h.push(at(cyl(0.011, 0.03, 'zinc', 'z', [0, 0, 0], { seg: 6 }), w(...q)));
  });
  // écheveau de réserve pendu au porte-boyaux droit
  for (let i = 0; i < 4; i++) { const a = 0.055 + i * 0.013, b = 0.17 + i * 0.022, zz = ZG + 0.078 + 0.014 * (i % 2) + 0.006 * i, cy = 1.76 - b, cx = 1.18 + 0.006 * i; const P = []; for (let k = 0; k <= 14; k++) { const t = Math.PI / 2 + (k / 14) * 2 * Math.PI; P.push([cx + Math.cos(t) * a * (1.15 - 0.3 * Math.sin(t)), cy + Math.sin(t) * b, zz + 0.012 * Math.sin(k * 1.3 + i)]); } h.push(boyau(L(P), r1, i % 2 ? 'hose' : 'boyauGris')); }
  h.push(boyau(L([[1.45, YB - 0.045, ZG + 0.09], [1.3, YB - 0.06, ZG + 0.095], [1.2, 1.79, ZG + 0.09], [1.15, 1.74, ZG + 0.085]]), r1), gaine(L([[1.8, YB - 0.045, ZG + 0.096], [1.55, YB - 0.045, ZG + 0.096], [1.25, YB - 0.046, ZG + 0.096], [1.12, YB - 0.07, ZG + 0.098]]), 0.0235, 0.04));
  // descente au distributeur : deux gaines à droite, une à gauche (photo de face)
  const bas = [[[1.84, YB - 0.05, ZG + 0.1], [1.87, 1.72, ZG + 0.12], [1.9, 1.4, ZG + 0.17], [1.9, 1.1, ZG + 0.27], [1.87, 0.82, ZG + 0.4], [1.85, 0.6, ZG + 0.47], [1.86, 0.44, ZG + 0.4], [1.88, 0.42, ZG + 0.27], [1.9, 0.52, ZG + 0.17], [1.905, 0.7, ZG + 0.12]], [[1.83, YB - 0.02, ZG + 0.085], [1.85, 1.68, ZG + 0.075], [1.86, 1.35, ZG + 0.11], [1.85, 1.1, ZG + 0.19], [1.84, 0.93, ZG + 0.2], [1.86, 0.88, ZG + 0.16], [1.9, 0.9, ZG + 0.12]], [[1.84, YB - 0.08, ZG - 0.08], [1.88, 1.66, ZG - 0.085], [1.89, 1.35, ZG - 0.08], [1.87, 1.12, ZG - 0.05], [1.86, 0.98, ZG - 0.03], [1.9, 0.92, ZG - 0.03]]];
  bas.forEach((b, i) => { const q = b.map((v, k) => (k < 3 ? pt(v) : v)); h.push(gaine(q, [0.029, 0.023, 0.028][i], 0.055)); });
  for (let i = 0; i < 6; i++) { const z = zh[i], s = i < 3 ? 1 : -1, y = i % 2 ? 0.87 : 0.93; h.push(boyau([[XS - 0.118, y, z], [XS - 0.145, y - 0.005, z], [XS - 0.165, y - 0.07 - 0.02 * i, z - 0.02 * s], [1.83, 0.66 - 0.015 * i, z * 0.8 + s * 0.03], [1.86, 0.6, ZG + s * 0.12], [XS - 0.1, 0.68, ZG + s * 0.1]], 0.0085, i % 2 ? 'hose' : 'boyauGris')); }
  // du distributeur au moteur de la couronne et au vérin de levage
  h.push(boyau([[1.408, 0.735, 0.13], [1.42, 0.79, 0.15], [1.52, 0.82, 0.22], [1.7, 0.74, 0.25], [1.83, 0.72, 0.16], [XS - 0.11, 0.87, zh[1]]], r1), boyau([[1.392, 0.735, 0.09], [1.4, 0.81, 0.12], [1.53, 0.85, 0.2], [1.72, 0.79, 0.23], [1.84, 0.76, 0.12], [XS - 0.11, 0.87, zh[2]]], r1, 'boyauGris'));
  p(34, grp(h), [0.15, 0.35, 0.35], { labelAt: [0.9, 2.05, 0.3] });

  // --- 36 : faisceau ombilical en boucles sur les crochets, du distributeur de la cloison à ses coupleurs libres
  const o = [];
  [[1.02, 0.0, 0], [0.9, 0.012, 1.1], [0.8, 0.028, 2.3], [0.7, 0.0, 3.2], [0.96, 0.03, 4.4], [0.62, 0.03, 5.1], [1.06, 0.022, 0.6]].forEach(([k, dz, ph], i) => o.push(boyau(boucle(k, dz, 1, ph), [0.0125, 0.0105, 0.0125, 0.0085, 0.0085, 0.0105, 0.0065][i], i % 3 === 1 ? 'boyauGris' : 'hose')));
  o.push(gaine(boucle(0.86, 0.062, 1, 1.7).slice(0, 7), 0.026), gaine(boucle(0.94, 0.045, 1, 0.4).slice(6, 13), 0.026));
  // retours vers la cloison, bouts libres à coupleurs qui pendent du crochet arrière
  [[xa, 1.01, d34], [xb, 1.01, d34], [xa, 0.85, d38]].forEach(([x, y, d], i) => o.push(boyau([[x, y, zc - d * 2.2], [x + 0.005, y - 0.008, zc - d * 2.2 - 0.05], [x + 0.06, y - 0.06 - 0.02 * i, -0.86 - 0.012 * i], [-0.14, 0.93 - 0.02 * i, -0.86 - 0.01 * i], [-0.05, 1.08, -0.83 - 0.012 * i], [0.03, 1.262 - 0.012 * i, -0.8 - 0.015 * i], [0.2, 1.23, -0.8 - 0.015 * i]], [0.0125, 0.0125, 0.0085][i])));
  [[-0.1, 0.8, 0.0125], [-0.17, 0.77, 0.0125], [-0.215, 0.86, 0.0085]].forEach(([x, y, r], i) => o.push(boyau([[0.24, 1.215, -0.815 - 0.014 * i], [0.06, 1.268, -0.81 - 0.016 * i], [-0.03 - 0.03 * i, 1.2, -0.84], [x + 0.012, 1.0, -0.855], [x, y + 0.07, -0.85]], r), T(grp(cyl(r * 1.4, 0.05, 'zinc', 'y', [0, 0.045, 0]), cyl(r * 1.75, 0.02, 'zinc', 'y', [0, 0.012, 0], { seg: 6 }), cyl(r * 1.6, 0.045, 'steel', 'y', [0, -0.02, 0]), S.ring(r * 1.85, r * 1.5, 0.01, M('steel'), { pos: [0, -0.03, 0] })), x, y, -0.85)));
  p(36, grp(o), [0, 0, -0.6]);
  return { view: { dir: [0.8, 0.5, -1.1] } };
};

// ------------------------------------------------------------------ P28
/** Phare DEL carré à ailettes, cinq diodes ; face vers +X, pied au point d'origine. */
export function phare() {
  const s = 0.05, g = [bte(-0.028, 0.02, -s, 0.018, 0.02 + 2 * s, s, 'blackCast', 0.007), ...Array.from({ length: 9 }, (_, i) => bte(-0.05, 0.026, -s + 0.008 + i * 0.0105 - 0.0015, -0.027, 0.014 + 2 * s, -s + 0.008 + i * 0.0105 + 0.0015, 'blackCast')),
    bte(0.018, 0.028, -s + 0.008, 0.0195, 0.012 + 2 * s, s - 0.008, 'plastic'), ...[[0, 0], [1, 1], [1, -1], [-1, 1], [-1, -1]].map(([a, b]) => grp(S.lathe([[0, 0.001], [0.004, 0.001], [0.0125, 0.0055], [0.0135, 0.0055], [0.0135, 0], [0, 0]].reverse(), M('chrome'), { axis: 'x', seg: 20, pos: [0.0193, 0.07 + a * 0.024, b * 0.024] }), cyl(0.006, 0.003, 'lamp', 'x', [0.022, 0.07 + a * 0.024, b * 0.024], { seg: 14 }))),
    ...[-1, 1].map((k) => bte(-0.018, 0, k * (s + 0.001), 0.008, 0.078, k * (s + 0.004), 'blackCast', 0.001)), bte(-0.018, 0, -s - 0.004, 0.008, 0.003, s + 0.004, 'blackCast', 0.001), ...[-1, 1].map((k) => cyl(0.007, 0.005, 'zinc', 'z', [-0.005, 0.07, k * (s + 0.006)], { seg: 6 })), cyl(0.0065, 0.02, 'zinc', 'y', [-0.005, -0.004, 0], { seg: 6 })];
  return grp(g);
}
/** Arrêt d'urgence : boîtier jaune et gris, collerette, champignon rouge ; face vers +X. */
const arret = () => grp(bte(-0.055, -0.036, -0.036, -0.02, 0.036, 0.036, 'lightGrey', 0.005), bte(-0.02, -0.036, -0.036, 0, 0.036, 0.036, 'safety', 0.005), S.lathe([[0, 0], [0.03, 0], [0.03, 0.002], [0.015, 0.002], [0.013, 0.014], [0.0205, 0.018], [0.0215, 0.028], [0.018, 0.035], [0, 0.037]], M('red'), { axis: 'x', seg: 36 }), S.ring(0.03, 0.021, 0.0035, M('safety'), { axis: 'x', pos: [0.002, 0, 0] }),
  boulons([[0, 0.03, 0.03], [0, 0.03, -0.03], [0, -0.03, 0.03], [0, -0.03, -0.03]], 0.004, 0.006, 'x'), cyl(0.0095, 0.018, 'plastic', 'y', [-0.036, -0.044, 0], { seg: 6 }));
const cadran = (r) => deco(r * 2, r * 2, (g, W) => { const c = W / 2; g.beginPath(); g.arc(c, c, c - 0.3, 0, 7); g.fillStyle = '#151515'; g.fill(); g.strokeStyle = '#ecebe4'; g.lineWidth = 0.7; for (let i = 0; i <= 10; i++) { const a = 2.4 + (i / 10) * 4.6; g.beginPath(); g.moveTo(c + Math.cos(a) * c * 0.86, c + Math.sin(a) * c * 0.86); g.lineTo(c + Math.cos(a) * c * 0.68, c + Math.sin(a) * c * 0.68); g.stroke(); } g.strokeStyle = '#e9812a'; g.lineWidth = 1.1; g.beginPath(); g.moveTo(c, c); g.lineTo(c - c * 0.45, c + c * 0.3); g.stroke(); }, { ppm: 7000 });

export const P28 = (api) => {
  const p = (r, o, e, k) => api.part(r, fus(o), e, k);
  // --- six phares : barre du bras (2), garde avant (2), tour (1), coin arrière droit (1)
  const ph = fus(phare()), P = (pos, ry, rz, e) => { const g = new THREE.Group(); g.add(ph.clone()); at(g, pos); g.rotation.set(0, ry, rz, 'YXZ'); api.part(10, g, e); };
  for (const s of [1, -1]) { const q = pt([1.785, YB + 0.232, ZG + s * 0.165]); P(q, 0.385 + s * 0.2, -0.12, [0.1, 0.3, 0]); }
  for (const s of [1, -1]) P([XS + 0.005, 1.055, ZS + s * 0.41], 0, 0, [0.35, 0, 0]);
  P([POSE_PHARE_TOUR.pos[0], POSE_PHARE_TOUR.pos[1] - 0.075, POSE_PHARE_TOUR.pos[2]], 0, POSE_PHARE_TOUR.rz, [0.3, 0.1, 0]);
  P([XC0 + 0.05, YC1 + 0.028, 0.655], Math.PI, 0, [-0.2, 0.25, 0]);
  // --- arrêts d'urgence
  const ar = fus(arret()), A = (pos, ry, e) => { const g = new THREE.Group(); g.add(ar.clone()); at(g, pos, [0, ry, 0]); api.part(31, g, e); };
  A([XS - 0.072, 0.867, ZS + 0.5], -Math.PI / 2, [0, 0, 0.3]);
  A([-0.985, 1.085, -ZM + 0.05], Math.PI / 2, [0, 0, -0.4]);
  A([-1.215, YH + 0.067, -0.63], Math.PI, [-0.3, 0.1, 0]);
  // --- panneau de commande du moteur : cadrans, voyants, clé ; et son capot
  const pn = (o) => { const g = grp(o); g.rotation.set(-(Math.PI / 2 - 0.95), -Math.PI / 2, 0, 'YXZ'); g.position.set(-1.165, 1.475, 0.035); return g; };
  p(33, pn(grp(bte(-0.056, -0.11, -0.05, 0.056, 0.11, 0, 'blackCast', 0.004), ...[[-0.027, 0.08], [0.027, 0.08], [-0.027, 0.026], [0.027, 0.026], [0.03, -0.024]].map(([x, y]) => grp(S.ring(0.0245, 0.021, 0.006, M('zinc'), { axis: 'z', pos: [x, y, 0.002], seg: 36 }), at(cadran(0.021), [x, y, 0.0022]))),
    at(picto(0.034, 0.05, '#cfcdc4', (g, W, H) => { g.fillStyle = '#b3201c'; for (let i = 0; i < 5; i++) { g.beginPath(); g.arc(9, 8 + i * 8.5, 2.2, 0, 7); g.fill(); } g.fillStyle = '#222'; for (let i = 0; i < 5; i++) g.fillRect(15, 7 + i * 8.5, 14, 2); }), [-0.028, -0.032, 0.0012]), cyl(0.0095, 0.014, 'zinc', 'z', [-0.028, -0.083, 0.006]), cyl(0.0085, 0.012, 'red', 'z', [0.02, -0.083, 0.006]))), [-0.3, 0.1, 0.1]);
  p(39, pn(grp(bte(-0.06, 0.112, -0.05, 0.06, 0.115, 0.055, 'noirChassis', 0.001), ...[-1, 1].map((s) => tole('zy', [[-0.05, -0.11], [0.0, -0.11], [0.055, 0.115], [-0.05, 0.115]], s * 0.0585, 0.003, 'noirChassis')))), [-0.2, 0.35, 0.1]);
  // --- panneau d'alimentation principal, inox, 20 × 16 × 6 po, sur sa monture pivotante
  const bx = -1.345, bz = -0.515, by = 1.135, w = 0.203, hh = 0.254;
  p(34, grp(bte(bx - 0.148, by - hh, bz - w, bx, by + hh, bz + w, 'inox', 0.004), tole('zy', rect(bz - w - 0.004, by - hh - 0.004, bz + w + 0.004, by + hh + 0.004, 0.004), bx - 0.158, 0.012, 'inox'), cyl(0.005, 2 * hh - 0.03, 'zinc', 'y', [bx - 0.154, by, bz - w - 0.006]),
    ...[-0.16, 0.16].map((y) => bte(bx - 0.166, by + y - 0.022, bz + w - 0.002, bx - 0.12, by + y + 0.022, bz + w + 0.02, 'zinc', 0.002)), bte(bx - 0.17, by + hh, bz - 0.016, bx - 0.13, by + hh + 0.026, bz + 0.016, 'zinc', 0.003), ...[[-0.13, -0.1], [-0.13, 0.12], [-0.23, -0.1], [-0.23, 0.12]].map(([y, z]) => cyl(0.0055, 0.004, 'zinc', 'x', [bx - 0.166, by + y + 0.05, bz + z])),
    at(grp(picto(0.082, 0.042, '#e9e8e3', (g, W, H) => { g.textAlign = 'center'; g.fillStyle = '#333'; g.font = '700 5.4px Arial'; g.fillText('MPP', W / 2, 11); g.fillText('PANNEAU D’ALIMENTATION', W / 2, 23, 76); g.fillText('PRINCIPAL', W / 2, 33); })), [bx - 0.1647, by + 0.15, bz - 0.04], [0, -Math.PI / 2, 0]), at(grp(picto(0.06, 0.066, '#efeee9', (g, W) => { g.fillStyle = '#333'; g.textAlign = 'center'; g.font = '700 6px Arial'; g.fillText('24 VDC', W / 2, 9); g.fillText('0      I', W / 2, 17); })), [bx - 0.1647, by + 0.05, bz - 0.02], [0, -Math.PI / 2, 0]),
    cyl(0.018, 0.01, 'zinc', 'x', [bx - 0.169, by + 0.043, bz - 0.02]), (() => { const o = S.box(0.012, 0.03, 0.01, M('blackCast'), { r: 0.002 }); const g = grp(o); at(g, [bx - 0.179, by + 0.043, bz - 0.02], [0.75, 0, 0]); return g; })(),
    // presse-étoupes et câbles qui descendent sur la tablette
    ...Array.from({ length: 11 }, (_, i) => { const z = bz - 0.17 + i * 0.034, x = bx - 0.05 - (i % 2) * 0.05, r = [0.0055, 0.0075, 0.005, 0.009][i % 4]; return grp(cyl(r * 1.9, 0.022, 'plastic', 'y', [x, by - hh - 0.012, z], { seg: 6 }), boyau([[x, by - hh - 0.02, z], [x - 0.004, by - hh - 0.055, z + 0.004], [x + 0.01, 0.832 + (i % 3) * 0.008, z + 0.02], [x + 0.06, 0.816 + (i % 3) * 0.008, z + 0.06 + (i % 4) * 0.02], [-1.205, 0.82 + (i % 3) * 0.012, z + 0.1 + (i % 3) * 0.02]], r, i % 3 ? 'hose' : 'boyauGris', 7)); }),
  ), [-0.5, 0, -0.2]);
  p(43, grp(bte(bx - 0.175, by + hh + 0.03, bz - w - 0.015, bx + 0.01, by + hh + 0.034, bz + w + 0.015, 'rouge', 0.001), bte(bx - 0.0, by + hh - 0.02, bz - w - 0.015, bx + 0.004, by + hh + 0.034, bz + w + 0.015, 'rouge', 0.001)), [-0.3, 0.35, -0.2]);
  // --- boîte de jonction de la grue, poste de translation et son capot
  p(35, grp(bte(-0.68, YH + 0.004, 0.02, -0.56, YH + 0.1, 0.16, 'grey', 0.006), bte(-0.685, YH + 0.094, 0.015, -0.555, YH + 0.108, 0.165, 'grey', 0.004), boulons([[-0.672, 0.028], [-0.568, 0.028], [-0.672, 0.152], [-0.568, 0.152]].map(([x, z]) => [x, YH + 0.108, z]), 0.005, 0.01, 'y'), cyl(0.012, 0.024, 'plastic', 'x', [-0.545, YH + 0.05, 0.09], { seg: 6 }), boyau([[-0.54, YH + 0.05, 0.09], [-0.5, YH + 0.045, 0.1], [-0.44, YH + 0.012, 0.13], [-0.39, YH - 0.04, 0.16], [-0.378, 1.42, 0.19], [-0.375, 1.2, 0.2]], 0.0075)), [0, 0.4, 0]);
  p(37, grp(bte(-1.075, 1.6, -0.36, -1.01, 1.665, -0.07, 'galva', 0.003), bte(-1.045, YH, -0.33, -1.035, 1.605, -0.1, 'galva', 0.001), ...[0, 1, 2, 3].map((i) => grp(S.ring(0.0145, 0.009, 0.006, M('zinc'), { axis: 'x', seg: 6, pos: [-1.078, 1.633, -0.32 + i * 0.07] }), S.lathe([[0, 0], [0.011, 0], [0.0135, 0.006], [0.0125, 0.02], [0, 0.022]], M('redDark'), { axis: '-x', seg: 24, pos: [-1.08, 1.633, -0.32 + i * 0.07] })))), [-0.25, 0.4, 0]);
  p(44, grp(bte(-1.09, 1.668, -0.368, -1.0, 1.671, -0.062, 'rouge', 0.001), bte(-1.003, 1.6, -0.368, -1.0, 1.671, -0.062, 'rouge', 0.001)), [-0.1, 0.6, 0]);
  // --- marquages : flanc gauche « DA201 » et « SANDVIK », plaque des leviers de grue, étiquettes
  const g0 = (o, x, y, z) => at(grp(o), [x, y, z], [0, Math.PI, 0]);
  p(46, grp(g0(texte(0.2, 0.062, 'DA201', { police: '900 {h}px Impact, "Arial Narrow", Arial, sans-serif', etire: 1.25 }), -0.975, 1.28, -ZM - 0.0052), g0(texte(0.53, 0.086, 'SANDVIK', { police: '900 {h}px Arial, Helvetica, sans-serif', etire: 1.3 }), -0.765, 0.895, -ZM - 0.0052)), [0, 0, -0.55]);
  const triangle = () => picto(0.05, 0.05, null, (g, W, H) => { g.beginPath(); g.moveTo(W / 2, 3); g.lineTo(W - 2, H - 5); g.lineTo(2, H - 5); g.closePath(); g.lineJoin = 'round'; g.fillStyle = '#e7b91c'; g.fill(); g.lineWidth = 3; g.strokeStyle = '#111'; g.stroke(); g.fillStyle = '#111'; g.font = '900 24px Arial'; g.textAlign = 'center'; g.fillText('!', W / 2, H - 10); });
  const lev = picto(0.46, 0.05, '#c9c6bd', (g, W) => { g.fillStyle = '#1c1c1c'; g.textAlign = 'center'; g.font = '700 6.2px Arial'; [['POSITIONNEMENT', 'BRAS', 40, 0], ['EXTENSION', 'BRAS', 122, 0], ['POSITIONNEMENT', 'POIGNET', 212, 0], ['PINCE', 'POIGNET', 302, 0], ['POSITIONNEMENT', 'BRAS COLLIER', 405, 0], ['MONTER/DESCENDRE', 'BRAS', 82, 1], ['ROTATION', 'POIGNET', 165, 1], ['ROTATION X', 'POIGNET', 257, 1], ['PINCE', 'BRAS', 350, 1]].forEach(([a, b, x, l]) => { g.fillText(a, x, 9 + l * 23); g.fillText(b, x, 17 + l * 23); }); g.strokeStyle = '#777'; g.strokeRect(1, 1, W - 2, 48); }, 3500);
  const xf = (o, y, z) => at(grp(o), [XS + 0.0056, y, z], [0, Math.PI / 2, 0]);
  p(47, grp(xf(lev, 1.03, ZS + 0.02), at(grp(triangle()), [-0.45, 1.44, -ZM - 0.0052], [0, Math.PI, 0]), at(grp(triangle()), [-0.45, 1.44, ZM + 0.0052]), at(grp(triangle()), [XM1 + 0.0022, 1.39, -0.55], [0, Math.PI / 2, 0])), [0.1, 0.1, 0]);
  return { view: { dir: [-1, 0.6, -1] } };
};
