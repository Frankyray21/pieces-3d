// P134 (chenilles) et P062 (roues) : plaque de tête, coulisseaux et chapes du vérin d'avance.
// Origine : au milieu (z = 0) de la face avant de la plaque, là où s'appuient les pattes de la tête RH6230-A ; y = 0 à la hauteur du
// plan de joint de la tête montée sur les trous du bas. X vers la tête, mât du côté -X, Y le long du mât.
import { S, PI, G, fondre, tole, conge, soud, visCreuse, M } from '../outils.js';
import { surAxe, visH } from './commun.js';
import { TROUS_FIX, Z_FIX } from './rh6230.js';

const EP = 0.0318, WR = 0.2945, LR = 0.673;     // épaisseur de la plaque, demi-écart des boîtiers, coulisseaux de 26 1/2 po
const TVK = {
  y0: 0.4365, y1: -0.377, tete: 0.252, haut: 0.0525, oreille: 0.243, fente: 0.116, yf: 0.4265 - 0.65, rail: 0.029,
  fen: [0.336, 0.056, 0.087], // fenêtre : y haut, y bas, demi-largeur
  larges: { y: -0.29, z: 0.1815, h: 0.156, w: 0.112 }, etroits: { y: 0.333, z: 0.19, h: 0.165, w: 0.075 },
  chape: { y: -0.007, z: 0.131, L: 0.366, H: 0.223, // lumière dans l'axe du vérin d'avance (0,16 derrière la face avant)
    t: 0.032, trous: [0.145, 0.104, -0.105, -0.146], oblong: [0.1, 0.058] },
  plus: [[0.408, 0.13], [0.3, 0.13]],
};
const STD = {
  y0: 0.504, y1: -0.374, tete: 0.293, haut: 0.128, oreille: 0.262, fente: 0.117, yf: 0.504 - 0.723, rail: 0.036,
  fen: [0.339, 0.064, 0.083],
  larges: { y: -0.2785, z: 0.1865, h: 0.166, w: 0.116 }, etroits: { y: 0.325, z: 0.1895, h: 0.168, w: 0.072 },
  recul: 0.0091, // gorge des coulisseaux à x -0,0779 (coupe B-B de P080)
  chape: { y: 0.031, z: 0.133, L: 0.366, H: 0.1982, t: 0.0316, lum: -0.156, trous: [0.138, 0.1, -0.098, -0.138], oblong: [0.112, 0.07] },
  support: [[0.117, 0.371], [0.117, 0.271], [-0.138, 0.271]], // vis du support de boucle P104-6
  plus: [[0.17, 0.158], [0.145, 0.158], [-0.13, 0.158], [-0.155, 0.158]],
};
const sym = (l) => [...l, ...l.slice().reverse().map(([z, y, r]) => [-z, y, r])];
const cadre = (w, h, cz, cy, r, n = 5) => conge([[cz - w / 2, cy - h / 2], [cz + w / 2, cy - h / 2], [cz + w / 2, cy + h / 2], [cz - w / 2, cy + h / 2]], r, n);
const stade = (w, h, cz, cy, n = 10) => { const p = [], r = w / 2; for (let i = 0; i <= n; i++) { const a = (i / n) * PI; p.push([cz + Math.cos(a) * r, cy + h / 2 - r + Math.sin(a) * r]); } for (let i = 0; i <= n; i++) { const a = PI + (i / n) * PI; p.push([cz + Math.cos(a) * r, cy - h / 2 + r + Math.sin(a) * r]); } return p; };

export function plaque(v) {
  const c = v === 'tvk' ? TVK : STD, tvk = v === 'tvk', N = tvk
    ? { plaque: '9', coul: '1', dos: '3', boit: '2', chape: '4', vChape: '12', rChape: '15', large: '6', etroit: '8', cale: '5', usure: '7', vPl: '11', rPl: '16', vReg: '10', eReg: '17', vB: '13', vC: '14', eC: '18' }
    : { plaque: '4', coul: '1', dos: '2', boit: '5', chape: '8', vChape: '15', rChape: '17', large: '10', etroit: '9', cale: '7', usure: '6', vPl: '13', rPl: '19', vReg: '12', eReg: '21', vB: '14', rB: '20', vC: '16', eC: '22', bride: '3', vBr: '11', rBr: '18' };
  return (api, opts = {}) => {
    const e = !!opts.ensemble, n = e ? 2 : 5, seg = e ? 16 : 28;
    const compte = {}, p1 = (ref, o, d) => { compte[ref] = (compte[ref] || 0) + 1; return api.part(ref, o, d, { noLabel: compte[ref] > 1 }); };
    const yr = c.rail, W = WR;
    // ---- plaque : contour, fenêtre, logements des blocs d'usure, trous de fixation de la tête
    const cont = conge(sym([[0, c.y0, 0], [c.tete, c.y0, 0.012], [c.tete, c.y0 - c.haut, 0.012], [W, c.y0 - c.haut, 0.004], [W, c.y1 + 0.075, 0.012], [c.oreille, c.y1 + 0.06, 0.03], [c.oreille, c.y1, 0.02], [c.fente, c.y1, 0.02], [c.fente, c.yf, 0.026], [0, c.yf, 0]]), 0, n);
    const poches = [];
    for (const s of [-1, 1]) for (const k of ['larges', 'etroits']) poches.push([s, c[k], k]);
    const trous = [cadre(c.fen[2] * 2, c.fen[0] - c.fen[1], 0, (c.fen[0] + c.fen[1]) / 2, 0.045, n + 2)];
    for (const [s, q] of poches) trous.push(tvk ? conge([[-0.0265, -0.078], [0.0265, -0.078], [0.0265, 0.078], [-0.0265, 0.078]].map(([z, y]) => [s * q.z + z, q.y + y]), 0.008, 3) : stade(0.055, 0.156, s * q.z, q.y, e ? 6 : 12));
    const yT = [...Array(8)].map((_, i) => TROUS_FIX[0] + i * 0.04445);
    const libres = [];
    for (const s of [-1, 1]) { for (const y of yT) libres.push([s * Z_FIX, y, 0.0082]); for (const [y, z] of c.plus) libres.push([s * z, y, 0.0075]); }
    if (!tvk) for (const s of [-1, 1]) for (const [z, y] of [[0.262, 0.47], [0.262, 0.42], [0.2, 0.475]]) libres.push([s * z, y, 0.008]);
    for (const [z, y] of c.support || []) libres.push([z, y, 0.0068]);
    const o = [tole('x', cont, -EP / 2, EP, M.rouge, [...trous, ...libres])];
    for (const s of [-1, 1]) {
      // barre de bord où se vissent les boîtiers, soudée sur la face avant
      o.push(tole('y', [[0, s * 0.268], [0.0315, s * 0.268], [0.0345, s * 0.271], [0.0345, s * (W - 0.0005)], [-0.001, s * (W - 0.0005)]], yr, LR - 0.004, M.rouge));
      if (!e) o.push(soud([[0.001, yr - LR / 2 + 0.01, s * 0.2675], [0.001, yr + LR / 2 - 0.01, s * 0.2675]], 0.007, M.rouge));
    }
    // surlargeurs usinées autour des logements
    p1(N.plaque, fondre(o), [0, 0, 0]);
    // ---- blocs d'usure, cales, plaques de retenue, vis de réglage
    for (const [s, q, k] of poches) {
      const z = s * q.z, large = k === 'larges', ref = large ? N.large : N.etroit, dx = 0.12;
      if (!e) {
        p1(N.usure, tvk
          ? fondre(tole('x', conge([[-0.0255, -0.077], [0.0255, -0.077], [0.0255, 0.077], [-0.0255, 0.077]].map(([a, b]) => [z + a, q.y + b]), 0.007, 3), -0.0225, 0.0125, M.polymere), tole('x', conge([[-0.02, -0.0765], [0.02, -0.0765], [0.02, 0.0765], [-0.02, 0.0765]].map(([a, b]) => [z + a, q.y + b]), 0.006, 3), -0.033, 0.009, M.polymere))
          : tole('x', stade(0.0535, 0.154, z, q.y, 14), -0.0255, 0.021, M.polymere), [dx * 0.45, 0, 0]);
        p1(N.cale, tole('x', tvk ? conge([[-0.0255, -0.077], [0.0255, -0.077], [0.0255, 0.077], [-0.0255, 0.077]].map(([a, b]) => [z + a, q.y + b]), 0.013, 1) : stade(0.0535, 0.154, z, q.y, 14), -0.0118, 0.0063, 'steel', [[z, q.y, 0.004]]), [dx * 0.85, 0, 0]);
      }
      const reg = tvk ? (large ? [[-0.021, 0.03], [0.021, 0.03], [-0.021, -0.03], [0.021, -0.03]] : [[-0.016, 0.034], [0.016, 0.034], [-0.016, -0.034], [0.016, -0.034]]) : [[0, 0.032], [0, -0.032]];
      const fix = large ? [[-0.044, 0.064], [0.044, 0.064], [-0.044, 0], [0.044, 0], [-0.044, -0.064], [0.044, -0.064]] : [[-0.026, 0.07], [0.026, 0.07], [-0.026, -0.07], [0.026, -0.07]];
      p1(ref, tole('x', cadre(q.w, q.h, z, q.y, 0.007, 3), 0.0066, 0.0127, M.rouge), [dx * 1.35, 0, 0]);
      if (e) {
        p1(N.vPl, S.boltSet(fix.map(([a, b]) => [0.013, q.y + b, z + a]), 0.0127, 0.004, 'zinc', { axis: 'x' }), [dx * 1.8, 0, 0]);
        p1(N.vReg, fondre(reg.map(([a, b]) => surAxe(G(S.nut(0.019, 0.0079, 'zinc', { pos: [0, 0.004, 0] }), S.cyl(0.0062, 0.012, 'zinc', { seg: 10, pos: [0, 0.012, 0] }), S.nut(0.019, 0.008, 'zinc', { pos: [0, 0.0205, 0] })), [0.013, q.y + b, z + a], [1, 0, 0]))), [dx * 2.2, 0, 0]);
      } else {
        for (const [a, b] of fix) { p1(N.rPl, S.at(S.washer(0.0135, 0.0067, 0.0021, 'zinc', { axis: 'x' }), [0.01405, q.y + b, z + a]), [dx * 1.75, 0, 0]); p1(N.vPl, surAxe(visH(0.0127, 0.0381), [0.0151, q.y + b, z + a], [1, 0, 0]), [dx * 2, 0, 0]); }
        for (const [a, b] of reg) { p1(N.eReg, S.at(S.nut(0.01905, 0.0079, 'zinc', { axis: 'x' }), [0.0171, q.y + b, z + a]), [dx * 2.3, 0, 0]); p1(N.vReg, surAxe(visH(0.0127, 0.0318), [0.0232, q.y + b, z + a], [1, 0, 0]), [dx * 2.65, 0, 0]); }
      }
    }
    // ---- coulisseaux en V, équerres d'appui, boîtiers et leurs vis
    const rc = c.recul || 0, xg = -EP - 0.004, xl = xg - rc; // roues : coulisseau plus épais, gorge et dos reculés
    for (const s of [-1, 1]) {
      const Z = (d) => s * (W - d), dz = s;
      p1(N.coul, tole('y', [[xg - 0.002, Z(0.0075)], [xg - 0.002, Z(0.0555)], [xl - 0.013, Z(0.0555)], [xl - 0.033, Z(0.03)], [xl - 0.053, Z(0.0555)], [xl - 0.0645, Z(0.0555)], [xl - 0.0645, Z(0.0075)]], yr, LR, M.guide), [0, 0, dz * 0.09]);
      p1(N.dos, tole('y', [[xg + 0.004, Z(0.0005)], [xg + 0.004, Z(0.05)], [xg - 0.0015, Z(0.05)], [xg - 0.0015, Z(0.0068)], [xl - 0.0645, Z(0.0068)], [xl - 0.0645, Z(0.0005)]], yr, LR, 'steel'), [0, 0, dz * 0.17]);
      const y0 = yr - LR / 2, y1 = yr + LR / 2, xa = 0.031, xb = xl - 0.084, ze = tvk ? 0.0205 : 0.0195;
      const zf = W + 0.0005 + ze;
      const yC = [0.231, 0, -0.231].map((y) => yr + y), xC = xl - 0.033, yB = [0.308, 0.206, 0.103, 0, -0.103, -0.206, -0.308].map((y) => yr + y), xB = (i) => (i % 2 ? 0.0145 : -0.0165);
      const bt = [tole('z', [[xb, y0], [xa, y0], [xa, y1], [xb, y1]], s * (W + 0.0005 + ze / 2), ze, M.rouge), tole('y', [[xb, Z(0)], [xb, Z(0.049)], [xb + 0.0125, Z(0.049)], [xb + 0.0125, Z(0)]], yr, LR, M.rouge)];
      if (tvk) yB.forEach((y, i) => bt.push(surAxe(S.cyl(0.0142, 0.0006, 'black', { seg: 24 }), [xB(i), y, s * zf], [0, 0, s])));
      if (!e) bt.push(soud([[xb + 0.0135, y0 + 0.006, Z(0.0008)], [xb + 0.0135, y1 - 0.006, Z(0.0008)]], 0.006, M.rouge));
      if (!tvk) {
        // protecteur plié des vis de réglage : plat à trois lumières, tenu par deux goussets
        const h0 = LR / 2 - 0.02, t = 0.0095, z0 = zf, z1 = zf + 0.0455;
        const prof = [[z0, h0], [z0 + 0.004, h0], [z1, h0 - 0.058], [z1, -h0 + 0.058], [z0 + 0.004, -h0], [z0, -h0], [z0, -h0 + 0.012], [z1 - t, -h0 + 0.062], [z1 - t, h0 - 0.062], [z0, h0 - 0.012]];
        const l = 0.064, xm = xC;
        bt.push(tole('x', prof.map(([z, y]) => [s * z, y + yr]), xm - l / 2 + 0.008, 0.016, M.rouge), tole('x', prof.map(([z, y]) => [s * z, y + yr]), xm + l / 2 - 0.008, 0.016, M.rouge));
        const bords = [h0 - 0.062, 0.03, -0.03, -h0 + 0.062];
        for (let i = 0; i < bords.length; i += 2) if (bords[i] > bords[i + 1]) bt.push(tole('z', [[xm - l / 2 + 0.0155, yr + bords[i + 1]], [xm + l / 2 - 0.0155, yr + bords[i + 1]], [xm + l / 2 - 0.0155, yr + bords[i]], [xm - l / 2 + 0.0155, yr + bords[i]]], s * (z1 - t / 2), t, M.rouge));
        for (const y of [0.185, -0.185]) bt.push(tole('y', [[xm - 0.028, s * z0], [xm + 0.028, s * z0], [xm + 0.028, s * (z1 - t)], [xm - 0.028, s * (z1 - t)]], yr + y, 0.0095, M.rouge));
      }
      p1(N.boit, fondre(bt), [0, 0, dz * 0.27]);
      yB.forEach((y, i) => {
        const q = [xB(i), y, s * (tvk ? zf - 0.0125 : zf)];
        if (tvk) p1(N.vB, e ? surAxe(fondre(S.cyl(0.0119, 0.0155, 'blackOxide', { seg: 14, pos: [0, 0.0078, 0] }), S.cyl(0.0064, 0.0006, 'black', { seg: 6, pos: [0, 0.0158, 0] })), q, [0, 0, s]) : surAxe(G(visCreuse(0.0159, 0.0381, 'blackOxide')), q, [0, 0, s]), [0, 0, dz * 0.42]);
        else {
          if (!e) p1(N.rB, S.at(S.washer(0.0186, 0.0101, 0.003, 'zinc', { axis: 'z' }), [q[0], q[1], q[2] + s * 0.0015]), [0, 0, dz * 0.38]);
          p1(N.vB, e ? S.at(G(S.boltSet([[0, 0, 0]], 0.01905, 0.004, 'zinc', { axis: s > 0 ? 'z' : '-z' })), q) : surAxe(visH(0.01905, 0.0508), [q[0], q[1], q[2] + s * 0.003], [0, 0, s]), [0, 0, dz * 0.45]);
        }
      });
      yC.forEach((y) => {
        const q = [xC, y, s * zf], vC = fondre(S.cyl(0.0094, 0.052, 'steel', { seg: seg - 8, pos: [0, 0.008, 0] }), S.lathe([[0, 0.033], [0.0094, 0.033], [0.0094, 0.036], [0, 0.036]], 'steel', { seg: 18 }), S.box(0.01905, 0.016, 0.01905, 'steel', { r: 0.0022, pos: [0, 0.043, 0] }));
        if (!tvk && !e) p1(N.rB, S.at(S.washer(0.0186, 0.0101, 0.003, 'zinc', { axis: 'z' }), [q[0], q[1], q[2] + s * 0.0015]), [0, 0, dz * 0.4]);
        p1(N.eC, surAxe(G(S.nut(0.0286, 0.0107, 'zinc', { pos: [0, tvk ? 0.0055 : 0.0085, 0] })), q, [0, 0, s]), [0, 0, dz * 0.46]);
        p1(N.vC, surAxe(vC, q, [0, 0, s]), [0, 0, dz * 0.56]);
      });
    }
    // ---- chapes du vérin d'avance, huit vis de 9 po vissées dans la plaque
    const h = c.chape, x1 = -EP, x0 = -EP - h.H;
    for (const s of [-1, 1]) {
      const z = s * h.z, d = [-0.3, 0, 0];
      const b = tole('z', conge([[x0, h.y - h.L / 2 + (tvk ? 0.012 : 0)], [x1, h.y - h.L / 2], [x1, h.y + h.L / 2], [x0, h.y + h.L / 2 - (tvk ? 0.012 : 0)]], 0.006, 3), z, h.t, M.rouge, [conge([[-h.oblong[1] / 2, -h.oblong[0] / 2], [h.oblong[1] / 2, -h.oblong[0] / 2], [h.oblong[1] / 2, h.oblong[0] / 2], [-h.oblong[1] / 2, h.oblong[0] / 2]].map(([a, y]) => [(h.lum ?? x0 + 0.095) + a, h.y + y]), h.oblong[1] * 0.49, e ? 4 : 9)]);
      p1(N.chape, G(b), d);
      for (const y of h.trous) {
        const q = [x0, h.y + y, z];
        if (e) p1(N.vChape, S.at(G(S.boltSet([[0, 0, 0]], 0.01905, 0.004, 'zinc', { axis: '-x' })), q), d);
        else { p1(N.rChape, S.at(S.ring(0.0165, 0.0099, 0.0048, 'zinc', { axis: 'x' }), [q[0] - 0.0024, q[1], q[2]]), [-0.42, 0, 0]); p1(N.vChape, surAxe(visH(0.01905, 0.2286), [q[0] - 0.0048, q[1], q[2]], [-1, 0, 0]), [-0.56, 0, 0]); }
      }
    }
    // ---- roues : bride de tuyau Ø 9/16 po sur la face avant
    if (N.bride) {
      const yb = 0.174, zb = 0.205;
      const pr = []; for (let i = 0; i <= 14; i++) { const a = -0.5 + (i / 14) * (PI + 1.0); pr.push([0.0135 + Math.cos(a) * 0.0088, Math.sin(a) * 0.0088]); }
      for (let i = 14; i >= 0; i--) { const a = -0.5 + (i / 14) * (PI + 1.0); pr.push([0.0135 + Math.cos(a) * 0.0072, Math.sin(a) * 0.0072]); }
      p1(N.bride, fondre(S.at(tole('z', [[0.0001, 0.008], [0.0017, 0.008], [0.0017, 0.034], [0.0001, 0.034]], 0, 0.019, 'zinc'), [0, 0, 0]), S.at(tole('z', pr.map(([x, y]) => [x - 0.0048 + 0.0001, y]), 0, 0.019, 'zinc'), [0, 0, 0])), [0.1, 0, 0]).position.set(0, yb, zb);
      p1(N.rBr, S.at(S.washer(0.0102, 0.0051, 0.0016, 'zinc', { axis: 'x' }), [0.0025, yb + 0.022, zb]), [0.15, 0, 0]);
      p1(N.vBr, surAxe(visH(0.0095, 0.0159), [0.0033, yb + 0.022, zb], [1, 0, 0]), [0.19, 0, 0]);
    }
    return { view: { dir: [1, 0.35, 0.7], prises: {} } };
  };
}
