// Repère 8 de P001 : refroidisseur d'huile 39 à deux ventilateurs 24 V (vers l'intérieur), grille vers la droite, sur support gris.
import { S, G, T, C, THREE, fondre, bloc, tz, tx, tourne, conge, rr, hss, imprime } from '../commun.js';
import { PRISES, SOL } from './prises.js';
import { bossages, vis } from './formes.js';

export function refroidisseur() {
  const g = G(), x0 = 0.98, x1 = 1.88, y0 = 1.76, y1 = 2.42, zi = 0.7, ze = 0.88, X = (x0 + x1) / 2, Y = (y0 + y1) / 2;
  // Support : deux portiques en tube, traverses, platines boulonnées au plancher, goussets.
  const pot = [1.04, 1.83], pieds = [0.69, 0.9];
  g.add(fondre(...pot.flatMap((x) => [...pieds.map((z) => hss([x, SOL + 0.01, z], [x, y0 - 0.05, z], 0.05, 0.05, C.grisFonce)), ...pieds.map((z) => bloc(x - 0.045, x + 0.045, SOL, SOL + 0.01, z - 0.045, z + 0.045, C.grisFonce)), hss([x, y0 - 0.055, 0.665], [x, y0 - 0.055, 0.925], 0.05, 0.05, C.grisFonce), hss([x, 1.09, 0.715], [x, 1.09, 0.875], 0.04, 0.04, C.grisFonce)]),
    ...pieds.map((z) => hss([x0 - 0.03, y0 - 0.015, z], [x1 + 0.03, y0 - 0.015, z], 0.04, 0.03, C.grisFonce)),
    ...pot.flatMap((x, i) => pieds.map((z) => tz(i ? [[x - 0.025, y0 - 0.03], [x - 0.14, y0 - 0.03], [x - 0.025, y0 - 0.16]] : [[x + 0.025, y0 - 0.03], [x + 0.14, y0 - 0.03], [x + 0.025, y0 - 0.16]], 0.006, C.grisFonce, { z })))),
    vis(pot.flatMap((x) => pieds.flatMap((z) => [[-1, -1], [1, 1]].map(([a, b]) => [x + a * 0.034, SOL + 0.01, z + b * 0.034]))), 0.01));
  // Cadre plié.
  g.add(fondre(bloc(x0, x1, y1 - 0.05, y1, zi, ze, C.grisFonce, 0.005), bloc(x0, x1, y0, y0 + 0.05, zi, ze, C.grisFonce, 0.005), bloc(x0, x0 + 0.05, y0 + 0.05, y1 - 0.05, zi, ze, C.grisFonce, 0.003), bloc(x1 - 0.05, x1, y0 + 0.05, y1 - 0.05, zi, ze, C.grisFonce, 0.003)),
    vis([0.12, 0.45, 0.78].flatMap((a) => [y0 + 0.025, y1 - 0.025].map((y) => [x0 + a, y, ze])), 0.008, { axis: 'z' }));
  // Boîtes à huile aux deux bouts, et leurs orifices.
  g.add(fondre(bloc(x1, x1 + 0.03, y0 + 0.04, y1 - 0.04, 0.745, 0.835, 'castAlu', 0.004), bloc(x0 - 0.02, x0, y0 + 0.04, y1 - 0.04, 0.745, 0.835, 'castAlu', 0.004)));
  const q = PRISES.refroidisseur39;
  g.add(fondre(...bossages([q.sortieA, q.sortieB], 'castAlu', 0.03), ...bossages([q.entree], 'castAlu', 0.05)));
  // Faisceau : ailettes ondulées entre les tubes plats (image, une seule plaque par face), nervures en relief devant.
  const nid = () => imprime('faisceau-huile', x1 - x0 - 0.1, y1 - y0 - 0.1, (c, W, H) => {
    c.fillStyle = '#2a2724'; c.fillRect(0, 0, W, H); const n = 22, h = H / n;
    for (let i = 0; i < n; i++) { c.strokeStyle = '#6d6459'; c.lineWidth = 1.6; c.beginPath(); for (let x = 0; x <= W; x += 5) c.lineTo(x, i * h + (Math.floor(x / 5) % 2 ? h * 0.24 : h * 0.9)); c.stroke(); c.fillStyle = '#8b8174'; c.fillRect(0, i * h, W, h * 0.2); }
  }, { px: 1500 });
  g.add(T(nid(), [X, Y, ze - 0.03]), T(nid(), [X, Y, zi + 0.05], [0, Math.PI, 0]));
  // Grille de protection vers la droite : fils horizontaux et verticaux, dans le cadre.
  const f = []; for (let i = 0; i <= 13; i++) f.push(S.box(x1 - x0 - 0.1, 0.003, 0.003, C.noir, { pos: [X, y0 + 0.06 + (i * (y1 - y0 - 0.12)) / 13, ze - 0.006] }));
  for (let i = 0; i <= 6; i++) f.push(S.box(0.004, y1 - y0 - 0.1, 0.004, C.noir, { pos: [x0 + 0.055 + (i * (x1 - x0 - 0.11)) / 6, Y, ze - 0.01] }));
  g.add(fondre(...f));
  // Deux ventilateurs : tôle, virole, pales, moteur, grille à cercles.
  for (const s of [-1, 1]) {
    const x = X + s * 0.205, R = 0.172;
    g.add(tz(rr(0.395, 0.54, 0.004, 1, x, Y), 0.003, C.noir, { z: zi + 0.012, trous: [[x, Y, R]] }), tourne([[R + 0.012, -0.012], [R + 0.012, 0.003], [R + 0.003, 0.007], [R + 0.003, 0.045], [R, 0.045], [R, 0.004], [R + 0.009, 0], [R + 0.009, -0.012], [R + 0.012, -0.012]], C.noir, 'z', [x, Y, zi], 36));
    const pales = Array.from({ length: 7 }, (_, i) => { const a = (i / 7) * 2 * Math.PI, o = tz(conge([[0.045, -0.018], [0.155, -0.045], [0.166, 0.02], [0.05, 0.02]], 0.01, 3), 0.003, 'plastic'); return T(G(T(o, null, [0.42, 0, 0])), [x, Y, zi + 0.024], [0, 0, a]); });
    g.add(fondre(...pales, T(S.cyl(0.052, 0.035, 'plastic', { axis: 'z', seg: 24 }), [x, Y, zi + 0.02])), T(S.cyl(0.046, 0.02, 'zinc', { axis: 'z', seg: 24 }), [x, Y, zi - 0.006]));
    const cerc = [0.075, 0.108, 0.141, 0.174].map((r) => { const t = S.box(0.001, 0.001, 0.001, 'zinc'); t.geometry = new THREE.TorusGeometry(r, 0.0016, 4, 32); return T(t, [x, Y, zi - 0.014]); });
    g.add(fondre(...cerc, ...[0, 1, 2, 3].map((i) => { const a = Math.PI / 4 + (i * Math.PI) / 2; return S.rod([x + 0.045 * Math.cos(a), Y + 0.045 * Math.sin(a), zi - 0.012], [x + 0.186 * Math.cos(a), Y + 0.186 * Math.sin(a), zi - 0.012], 0.0022, 'zinc', 6); })), vis([0, 1, 2, 3].map((i) => { const a = Math.PI / 4 + (i * Math.PI) / 2; return [x + 0.19 * Math.cos(a), Y + 0.19 * Math.sin(a), zi + 0.01]; }), 0.006, { axis: '-z', len: 0.008 }));
  }
  return g;
}
