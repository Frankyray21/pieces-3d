// Page 27 : pied roulant de l'écran tactile et de la radiocommande. Face de l'opérateur vers +Z.
import { S, PI, NOIR, ECRAN, fus, pose, arrondi, rect, cercle, tole, boite, cylE, axeY, tour } from './outils.js';

export function P027(api) {
  const { part } = api, N = NOIR, o = [];
  // Pied en H : longeron double, quatre jambes coudées à sabot
  o.push(boite(-0.34, 0.34, 0.17, 0.215, -0.045, 0.045, N, 0.003), boite(-0.34, 0.34, 0.213, 0.221, -0.075, 0.03, N, 0.002));
  for (const s of [-1, 1]) for (const k of [-1, 1]) {
    o.push(tole('x', arrondi([[0, 0.17], [0.1, 0.17, 0.05], [0.29, 0.05, 0.02], [0.29, 0], [0.335, 0], [0.335, 0.07, 0.02], [0.13, 0.215, 0.06], [0, 0.215]].map(([z, y, r]) => [k * z, y, r]), 0.002, 6), s * 0.36, 0.042, N));
    o.push(boite(s * 0.36 - 0.0225, s * 0.36 + 0.0225, 0, 0.006, k > 0 ? 0.287 : -0.338, k > 0 ? 0.338 : -0.287, 'rubber'));
  }
  // Colonne télescopique carrée, vis de blocage, support d'écran et tablette de la radiocommande
  o.push(boite(-0.024, 0.024, 0.22, 0.6, -0.024, 0.024, N, 0.003), boite(-0.031, 0.031, 0.44, 0.78, -0.031, 0.031, N, 0.004), S.weld([[-0.024, 0.222, 0.026], [0.024, 0.222, 0.026]], 0.006, N), axeY([S.cyl(0.0045, 0.03, 'zinc', { seg: 12, pos: [0, 0.012, 0] }), S.gear(0.014, 0.0165, 7, 0.013, 'black', { axis: 'y', pos: [0, 0.03, 0] })], '-x', [-0.031, 0.5, 0]));
  o.push(tole('x', [[-0.05, 0.77], [0.05, 0.77], [0.17, 0.83], [0.17, 0.842], [0.02, 0.9], [-0.05, 0.9]], 0, 0.05, N));
  // tablette inclinée avec bord avant retroussé
  const T = S.group(tole('y', arrondi([[-0.13, -0.09], [0.13, -0.09], [0.13, 0.11], [-0.13, 0.11]], 0.015), 0, 0.004, N), boite(-0.1, 0.1, -0.002, 0.045, 0.108, 0.112, N, 0.001));
  o.push(S.at(T, [0, 0.845, 0.21], [0.3, 0, 0]));
  // Caisson de l'écran (tôle pliée, face inclinée) et couvercle relevé
  const y0 = 0.87, prof = [[0.05, 0], [0.075, 0.13], [-0.075, 0.44], [-0.14, 0.42], [-0.115, 0]].map(([z, y]) => [z, y + y0]);
  o.push(tole('x', arrondi(prof, 0.006, 3), 0, 0.43, N), cylE('y', y0 - 0.0, y0 + 0.002, 0.04, 0, 0, N));
  const inc = -Math.atan2(0.15, 0.31);
  const lid = S.group(boite(-0.216, 0.216, 0, 0.32, -0.002, 0.002, N), boite(-0.216, -0.212, 0, 0.32, 0, 0.022, N), boite(0.212, 0.216, 0, 0.32, 0, 0.022, N), boite(-0.216, 0.216, 0.316, 0.32, 0, 0.022, N), cylE('x', -0.2, 0.2, 0.005, 0, -0.002, 'darkSteel', 12));
  o.push(S.at(lid, [0, y0 + 0.445, -0.083], [-0.3, 0, 0]));
  o.push(S.cyl(0.011, 0.012, 'black', { axis: 'z', pos: [0.17, y0 + 0.1, 0.072], seg: 20 }), S.cyl(0.016, 0.004, 'steel', { axis: 'z', pos: [0.17, y0 + 0.1, 0.068], seg: 6 }));
  part('3', fus(o), [0, 0, 0]);
  // 2 écran tactile : cadre, dalle, onze boutons
  const e = [tole('z', rect(-0.185, -0.135, 0.185, 0.135, 0.018), 0.004, 0.012, 'plastic'), tole('z', rect(-0.176, -0.126, 0.176, 0.126, 0.012), 0.0105, 0.002, 'black'), boite(-0.135, 0.135, -0.1, 0.105, 0.0108, 0.013, ECRAN)];
  for (const s of [-1, 1]) for (let i = 0; i < 6; i++) if (!(s > 0 && i === 5)) e.push(S.cyl(0.0105, 0.004, 'grey', { axis: 'z', seg: 20, pos: [s * 0.156, 0.1 - i * (i === 5 ? 0.04 : 0.032), 0.0125] }));
  e.push(tole('z', arrondi([[0.144, -0.085], [0.156, -0.097], [0.168, -0.085], [0.156, -0.073]], 0.002), 0.0125, 0.004, 'grey'));
  e.push(...[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => S.cyl(0.004, 0.003, 'steel', { axis: 'z', seg: 12, pos: [a * 0.177, b * 0.127, 0.011] })));
  part('2', S.at(fus(e), [0, y0 + 0.285, 0.0], [inc, 0, 0]), [0, 0.12, 0.35]);
  // 1 radiocommande : coque à bandeau, garde-corps, manettes, interrupteurs, arrêt d'urgence, afficheur
  const c = arrondi([[-0.15, -0.055], [0.15, -0.055], [0.16, 0.02], [0.125, 0.085], [-0.125, 0.085], [-0.16, 0.02]], 0.035, 7), r = [];
  r.push(tole('y', c, 0.03, 0.055, 'plastic'), tole('y', c.map(([x, z]) => [x * 0.93, z * 0.9 + 0.001]), 0.06, 0.008, 'grey'), tole('y', c.map(([x, z]) => [x * 0.9, z * 0.85]), 0.004, 0.008, 'black'));
  for (const s of [-1, 1]) r.push(S.tube([[s * 0.13, 0.055, -0.045], [s * 0.168, 0.095, -0.03], [s * 0.176, 0.1, 0.02], [s * 0.15, 0.09, 0.07], [s * 0.11, 0.05, 0.088]], 0.0085, 'plastic', { seg: 36 }));
  r.push(S.tube([[-0.168, 0.095, -0.03], [-0.13, 0.115, -0.065], [0, 0.122, -0.075], [0.13, 0.115, -0.065], [0.168, 0.095, -0.03]], 0.0085, 'plastic', { seg: 40 }), boite(-0.04, 0.04, 0.062, 0.105, -0.07, -0.055, 'plastic', 0.004), boite(-0.032, 0.032, 0.072, 0.1, -0.0555, -0.0535, ECRAN));
  for (let i = 0; i < 8; i++) { const x = -0.112 + i * 0.032; r.push(S.lathe([[0, 0], [0.0125, 0], [0.012, 0.008], [0.006, 0.016], [0.0035, 0.02], [0.0035, 0.034], [0.008, 0.038], [0.009, 0.048], [0.007, 0.054], [0, 0.055]], 'black', { pos: [x, 0.063, -0.022], seg: 18 })); }
  for (let i = 0; i < 9; i++) { const x = -0.112 + i * 0.028; if (i === 4) continue; r.push(S.cyl(0.0065, 0.006, 'steel', { seg: 6, pos: [x, 0.066, 0.02] }), S.at(S.cyl(0.0028, 0.016, 'chrome', { seg: 10, pos: [0, 0.008, 0] }), [x, 0.068, 0.02], [0.3, 0, 0])); }
  r.push(S.cyl(0.013, 0.01, 'steel', { pos: [0, 0.068, 0.045] }), S.lathe([[0, 0], [0.011, 0], [0.011, 0.01], [0.018, 0.012], [0.0185, 0.021], [0.015, 0.025], [0, 0.026]], 'red', { pos: [0, 0.07, 0.045], seg: 28 }));
  for (const [x, m] of [[-0.09, 'green'], [-0.06, 'black'], [0.06, 'black'], [0.09, 'lampAmber']]) r.push(S.cyl(0.0095, 0.006, 'steel', { pos: [x, 0.066, 0.052], seg: 24 }), S.cyl(0.0075, 0.007, m, { pos: [x, 0.069, 0.052], seg: 24 }));
  part('1', S.at(fus(r), [0, 0.852, 0.21], [0.3, 0, 0]), [0, 0.1, 0.35]);
  return { view: { dir: [-0.45, 0.4, 1] } };
}
