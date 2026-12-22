// Moteur hydraulique gérotor ME18 (chenilles) ou ME12 (roues), avec capteur. Relevé sur P138, P050 et la vue de face P028.
// Repère : axe Y, y = 0 sous la bride, arbre vers le bas, orifices A et B vers +X (A du côté -Z). H : hauteur totale.
import { S, PI, G, fondre, tole, tourne, conge, cannele, M } from '../outils.js';
import { orifice, surAxe } from './commun.js';

export const HAUTEUR = { ME18: 0.203, ME12: 0.197 };
export const TROUS = [[0.0225, 0.0485], [0.0225, -0.0485], [-0.0225, 0.0485], [-0.0225, -0.0485]];
export const PORTS = { A: [0.066, 0.0645, -0.0235], B: [0.066, 0.0645, 0.0235] }; // centre de face
export const CAPTEUR = { p: [-0.0455, 0.082, 0.0455], d: [-0.7071, 0, 0.7071] };

/** Lettre en relief A ou B dans le plan YZ (face +X), hauteur h. */
function lettre(c, h, pos) {
  const t = c === 'A' ? [[0, 0, 0.42, 1], [0.84, 0, 0.42, 1], [0.17, 0.36, 0.67, 0.36]] : [[0, 0, 0, 1], [0, 1, 0.55, 0.96], [0, 0.52, 0.6, 0.52], [0, 0, 0.6, 0.02], [0.6, 0.55, 0.6, 0.94], [0.68, 0.06, 0.68, 0.46]];
  return t.map(([a, b, c2, d]) => { const l = Math.hypot(c2 - a, d - b) * h; const o = S.box(0.0012, h * 0.15, l + h * 0.12, 'cream'); return S.at(o, [pos[0], pos[1] + ((b + d) / 2) * h, pos[2] - ((a + c2) / 2 - 0.42) * h], [Math.atan2(d - b, c2 - a) * 1, 0, 0]); });
}
let cache = {};
export function moteur(type, { leger = false } = {}) {
  const cle = type + leger;
  if (cache[cle]) return G(cache[cle].clone());
  const H = HAUTEUR[type], m = M.noir, F = M.fonteN, seg = leger ? 28 : 56, o = [];
  // bride à quatre trous, embase de centrage, arbre cannelé
  o.push(tole('y', conge([[-0.042, -0.05], [-0.024, -0.0645], [0.024, -0.0645], [0.042, -0.05], [0.05, -0.02], [0.05, 0.02], [0.042, 0.05], [0.024, 0.0645], [-0.024, 0.0645], [-0.042, 0.05], [-0.05, 0.02], [-0.05, -0.02]], 0.014, 5), 0.0075, 0.015, F, TROUS.map(([x, z]) => [x, z, 0.007])));
  if (!leger) {
    o.push(tourne([[0.012, -0.007], [0.0405, -0.007], [0.0412, -0.006], [0.0412, 0.001], [0.012, 0.001]], 'steel', 'y', undefined, 40));
    o.push(cannele(0.0172, -0.05, -0.022, 14, 'steel'), S.cyl(0.0158, 0.02, 'steel', { pos: [0, -0.014, 0] }));
  }
  // corps coulé : fût nervuré, tête aux orifices, congés
  o.push(tole('y', conge([[-0.036, -0.026], [-0.026, -0.036], [0.026, -0.036], [0.036, -0.026], [0.036, 0.026], [0.026, 0.036], [-0.026, 0.036], [-0.036, 0.026]], 0.006, 3), 0.032, 0.036, F));
  for (const s of [-1, 1]) o.push(tole('x', [[s * 0.03, 0.013], [s * 0.05, 0.013], [s * 0.046, 0.019], [s * 0.046, 0.05], [s * 0.058, 0.064], [s * 0.03, 0.064]], -0.008, 0.012, F));
  o.push(tourne([[0, 0.04], [0.04, 0.04], [0.047, 0.05], [0.0575, 0.066], [0.0605, 0.076], [0.0605, 0.0975], [0, 0.0975]], F, 'y', undefined, seg));
  // bloc des deux orifices, chanfreiné, sillon entre A et B
  o.push(tole('y', conge([[0, -0.047], [0.057, -0.047], [0.0635, -0.0425], [0.0635, 0.0425], [0.057, 0.047], [0, 0.047], [-0.02, 0.036], [-0.02, -0.036]], 0.004, 3), 0.0635, 0.053, F));
  o.push(tole('y', [[0.05, -0.0445], [0.0645, -0.0445], [0.0645, -0.001], [0.05, -0.001]], 0.0635, 0.05, F), tole('y', [[0.05, 0.001], [0.0645, 0.001], [0.0645, 0.0445], [0.05, 0.0445]], 0.0635, 0.05, F));
  for (const p of Object.values(PORTS)) o.push(surAxe(orifice(0.0128), [0.0648, p[1], p[2]], [1, 0, 0]));
  o.push(lettre('A', 0.0075, [0.0652, 0.0405, -0.0095]), lettre('B', 0.0075, [0.0652, 0.0405, 0.0105]));
  // capteur de vitesse : bossage et prise M12
  o.push(surAxe(G(S.cyl(0.011, 0.03, F, { seg: 20, pos: [0, -0.013, 0] }), S.lathe([[0.0045, 0.002], [0.0082, 0.002], [0.0082, 0.0015], [0.006, 0.0015], [0.006, 0.008], [0.0045, 0.008]], 'steel', { seg: 18 }), S.cyl(0.0045, 0.004, 'black', { seg: 14, pos: [0, 0.004, 0] })), CAPTEUR.p, CAPTEUR.d));
  // étage gérotor, distributeur et couvercle à sept vis noyées
  const yc = H - 0.0135;
  o.push(tourne([[0, 0.0965], [0.0641, 0.0965], [0.065, 0.0975], [0.065, yc - 0.0065], [0.0644, yc - 0.0058], [0, yc - 0.0058]], m, 'y', undefined, seg));
  o.push(tourne([[0, yc - 0.006], [0.063, yc - 0.006], [0.063, yc - 0.004], [0.0648, yc - 0.0036], [0.0648, yc + 0.001], [0, yc + 0.001]], m, 'y', undefined, seg));
  const c = [], n = 7, R = 0.0645;
  for (let i = 0; i < n; i++) {
    const a = 0.013 + (i / n) * 2 * PI, w = 0.235, k = PI / n;
    for (const [d, r] of [[-w, R - 0.0008], [-w * 0.82, 0.0415], [-w * 0.35, 0.0372], [w * 0.35, 0.0372], [w * 0.82, 0.0415], [w, R - 0.0008], [k, R - 0.0008]]) c.push([Math.cos(a + d) * r, Math.sin(a + d) * r]);
  }
  // le bord du couvercle suit le cercle entre les créneaux
  const c2 = []; c.forEach((p, i) => { c2.push(p); if (i % 7 === 5 || i % 7 === 6) { const q = c[(i + 1) % c.length], x = (p[0] + q[0]) / 2, y = (p[1] + q[1]) / 2, l = Math.hypot(x, y); c2.push([(x / l) * (R - 0.0008), (y / l) * (R - 0.0008)]); } });
  o.push(tole('y', c2, yc + 0.0068, 0.0125, m));
  o.push(S.boltCircle(n, 0.0492, 0.0085, 0.006, 'zinc', { phase: 0.013, pos: [0, yc + 0.0045, 0], washer: false }));
  o.push(tourne([[0.0205, H - 0.0006], [0.0215, H - 0.0006], [0.0215, H + 0.0003], [0.0205, H + 0.0003]], 'darkSteel', 'y', undefined, 28), S.at(S.box(0.018, 0.0008, 0.005, 'steel'), [0, H - 0.0002, 0], [0, 0.6, 0]));
  const g = fondre(o); cache[cle] = g;
  return G(g.clone());
}
