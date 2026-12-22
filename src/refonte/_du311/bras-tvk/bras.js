// P070 (vues P070 et P072) : bras à tiges V30 à un axe. Repère du mât : axe du trou x = z = 0, dessous de la semelle y = 0.
// Cotes : vues d'équerre de P072 (337 px/m en haut, 415 px/m en bas). Configuration 5 pi : pince du haut sous sa bague (note de P034).
// Le châssis se boulonne sur les chapeaux des supports du stinger gauche ; les vérins rotatifs font tourner l'arbre 7 AUTOUR de leur axe.
import { S, THREE, G, T, P, PI, rad, fondre, bague, tole, arc, conge, rect, bloc, soud, tuyau, texte, poser, prisesDe, M } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
import { D, ori, male, hexa, droit, coude, boulon, ecrou, ecrouT, rondelle, alleger, avance } from '../mat-tvk/commun.js';
import { ACT } from './actionneur.js';
import { jeuMors, PINCE } from './pince.js';

export const BRAS = {
  act: [-0.422, -0.4745], R: 0.2085, dPince: rad(9), xA: -0.511, xR: -0.719, zE: -0.583, zI: -0.57, xs: -0.615,
  yHaut: 1.698, yBas: 0.674, pinceH: 1.5135, pinceB: 0.7555, y0: 0.451, y1: 1.8905, boulons: [0.4735, 0.6501, 1.6611, 1.8679], valve: [-0.511, 1.5, -0.5275], r: 0.0365,
  colliers: [[2, 1.383], [3, 1.067]],
};
// Angle de la bielle : la gueule des pinces arrive sur l'axe du trou.
const [gx, gz] = PINCE.gueule, cd = Math.cos(BRAS.dPince), sd = Math.sin(BRAS.dPince);
const but = Math.atan2(BRAS.R * 0 + gx * sd + gz * cd, BRAS.R + gx * cd - gz * sd);
export const ANGLE = Math.atan2(-BRAS.act[1], -BRAS.act[0]) - but;
/** Place de l'arbre 7 et cap des pinces pour un angle de bielle (rad, de X vers Z). */
export const place = (a = ANGLE) => ({ x: BRAS.act[0] + BRAS.R * Math.cos(a), z: BRAS.act[1] + BRAS.R * Math.sin(a), cap: a + BRAS.dPince });

export function P070(api, { ensemble: e = false, angle = ANGLE } = {}) {
  alleger(e);
  const B = BRAS, R = M.rouge, n = e ? 26 : 60, prises = {}, p = (r, o, ecl, k) => api.part(r, fondre(o), ecl, k ? { noLabel: true } : {});
  const A = place(angle), pose = (o) => P(o, [A.x, 0, A.z], [0, -A.cap, 0]), dirP = (x, y, z) => [x * Math.cos(A.cap) - z * Math.sin(A.cap), y, x * Math.sin(A.cap) + z * Math.cos(A.cap)];
  const ecP = (x, y, z) => dirP(x, y, z), ey = 0;
  // ---------- 6 : châssis en U : âme percée de trois fenêtres, aile avant découpée, aile arrière, goussets, barres des vérins
  const f = [], t = 0.0127, ta = 0.0095, xm = (B.xA + B.xR) / 2, H = [B.y0, B.y1];
  const trous = B.boulons.flatMap((y) => [-0.0755, 0.0755].map((d) => [B.xs + d, y, 0.0088]));
  f.push(tole('z', conge([[B.xR, H[0], 0.004], [B.xA, H[0], 0.004], [B.xA, H[1], 0.004], [B.xR, H[1], 0.004]], 0, 3), (B.zI + B.zE) / 2, t, R, [...trous, ...[[0.89, 1.0717], [1.2435, 1.4265], [1.461, 1.637]].map(([a, b]) => rect(-0.664, a, -0.566, b, 0.018))]));
  // aile avant : profil (z, y) avec les deux élargissements qui portent les vérins et les deux pattes de butée
  const zi = B.zI, za = -0.375, zc = -0.487;
  const aile = conge([[zi - 0.012, H[0]], [zc + 0.03, H[0]], [zc + 0.03, 0.505, 0.012], [za, 0.519, 0.01], [za, 0.774, 0.012], [zc, 0.774, 0.014], [zc, 1.59, 0.014], [za, 1.59, 0.012], [za, 1.835, 0.01], [zc + 0.004, 1.85], [zc + 0.004, H[1], 0.012], [zi - 0.012, H[1]]], 0, e ? 3 : 6);
  f.push(tole('x', aile, B.xA - ta / 2, ta, R));
  f.push(tole('x', rect(zi - 0.012, H[0], zi + 0.095, H[1], 0.004), B.xR + ta / 2, ta, R));
  for (const y of [0.55, 0.76, 1.6, 1.79]) f.push(tole('y', conge([[B.xR + ta, zi], [B.xA - ta, zi], [B.xA - ta, zi + 0.06, 0.01], [-0.565, zi + 0.0175, 0.02], [-0.665, zi + 0.0175, 0.02], [B.xR + ta, zi + 0.06, 0.01]], 0, 4), y, ta, R));
  for (const y of [B.yBas, B.yHaut]) for (const s of [-1, 1]) f.push(bloc(B.xA, B.xA + 0.0095, y + s * ACT.yPatte - 0.02, y + s * ACT.yPatte + 0.02, B.act[1] - 0.095, B.act[1] + 0.095, R, e ? 0 : 0.0015));
  // pattes des vis de butée, au bout de l'aile
  const but1 = [1.8135, 0.5545];
  for (const y of but1) f.push(tole('z', conge([[B.xA - ta, y - 0.019], [-0.418, y - 0.019, 0.012], [-0.418, y + 0.019, 0.012], [B.xA - ta, y + 0.019]], 0, 4), za - 0.0127, 0.0254, R, [[-0.442, y, 0.0098]]), tole('z', [[B.xA, y - 0.04], [B.xA + 0.03, y - 0.0185], [B.xA, y - 0.0185]], za - 0.0127, 0.012, R));
  if (!e) { f.push(soud([[B.xA - 0.001, H[0], zi + 0.002], [B.xA - 0.001, H[1], zi + 0.002]], 0.006, R)); for (const y of [B.yBas, B.yHaut]) for (const s of [-1, 1]) f.push(soud([[B.xA + 0.001, y + s * ACT.yPatte + 0.0205, B.act[1] - 0.09], [B.xA + 0.001, y + s * ACT.yPatte + 0.0205, B.act[1] + 0.09]], 0.006, R)); }
  p('6', f, [-0.35, 0, -0.1]);
  let k = 0;
  for (const y of B.boulons) for (const d of [-0.0755, 0.0755]) { const b = boulon([B.xs + d, y, B.zE], [0, 0, 1], 0.0159, 0.127, { e, rond: 0.003 }); p('21', b.vis, [-0.35, 0, -0.34], k); p('28', b.rond, [-0.35, 0, -0.26], k); k++; }
  // ---------- vérins rotatifs : plateau en haut pour celui du haut, en bas pour l'autre
  const vr = [[B.yHaut, 1], [B.yBas, -1]].map(([y, s], i) => {
    const o = poser(api, 'P080', [B.act[0], y, B.act[1]], [s > 0 ? 0 : PI, 0, 0], { ensemble: e, monte: true });
    api.part('1', o, [0, 0, 0], { noLabel: i > 0 });
    for (const a of [-1, 1]) for (const c of [-1, 1]) {
      const der = k === 15; const b = boulon([B.act[0] - 0.0515, y + a * ACT.yPatte, B.act[1] + c * ACT.zPatte], [-1, 0, 0], 0.01905, der ? 0.0699 : 0.0826, { e, rond: 0.0028 }); k++;
      p(der ? '23' : '24', b.vis, [0.2, 0, 0], der ? 0 : k > 9); p('27', b.rond, [0.15, 0, 0], k > 9);
    }
    // raccords des orifices : droit à gauche (−Z), coude à droite (+Z), vers le bas en haut et vers le haut en bas (P072)
    const q = prisesDe(o), av = Object.values(q).find((c) => c.d.z > 0), ar = Object.values(q).find((c) => c.d.z < 0);
    const g = coude(av.p.toArray(), [0, 0, 1], [0, -s, 0], 6, { e, L: 0.72 }), d = droit(ar.p.toArray(), [0, 0, -1], 6, { e });
    p('16', g.o, [0, 0, 0.08], i); p('17', d.o, [0, 0, -0.08], i);
    const nom = s > 0 ? 'rotH' : 'rotB'; prises[nom + '1'] = g.q; prises[nom + '2'] = d.q;
    // bielle 8 : anneau vissé au plateau, queue boulonnée sous le plateau de l'arbre
    const yb = y + s * (ACT.H / 2 + 0.0115 + 0.0003), dx = B.R;
    const c = [...arc(0, 0, 0.0555, 48, 312, e ? 18 : 40), [0.062, -0.034], [0.262, -0.034], [0.262, 0.034], [0.062, 0.034]];
    const tr = [[0, 0, 0.0145], ...(e ? [] : Array.from({ length: 8 }, (_, j) => [Math.cos((j * PI) / 4) * ACT.percage, Math.sin((j * PI) / 4) * ACT.percage, 0.0052]))];
    const ra = (o2) => P(o2, [B.act[0], 0, B.act[1]], [0, -angle, 0]);
    // évidement de l'arbre : la queue s'arrête contre le tube
    const queue = [...arc(0, 0, 0.0555, 48, 312, e ? 18 : 40), [0.062, -0.041], [dx - 0.012, -0.041], ...arc(dx, 0, 0.0372, 262, 98, e ? 8 : 16), [dx - 0.012, 0.041], [0.062, 0.041]];
    p('8', ra(tole('y', queue, yb, 0.023, R, tr)), [0, s * 0.18, 0], i);
    for (let j = 0; j < 8; j++) { const an = (j * PI) / 4, b = boulon([Math.cos(an) * ACT.percage, yb + s * 0.0115, Math.sin(an) * ACT.percage], [0, -s, 0], 0.0095, 0.0381, { e, rond: 0.0018 }); p('20', ra(b.vis), [0, s * 0.32, 0], i || j); p('26', ra(b.rond), [0, s * 0.27, 0], i || j); }
    return o;
  });
  // ---------- 7 : arbre, bagues, butées des pinces, plateaux d'attelage
  const a = [], tube = (y0, y1) => S.lathe([[0.026, y0], [B.r, y0], [B.r, y1], [0.026, y1], [0.026, y0]], R, { seg: n });
  a.push(tube(0.3966, 1.8436));
  const col = (y0, y1, r = 0.0555) => a.push(S.lathe([[B.r - 0.001, y0], [r - 0.0015, y0], [r, y0 + 0.0015], [r, y1 - 0.0015], [r - 0.0015, y1], [B.r - 0.001, y1]], R, { seg: n }));
  col(1.7566, 1.7675); col(1.5905, 1.603); col(1.4245, 1.4365); col(0.8325, 0.845); col(0.6665, 0.6785); col(0.3966, 0.4086, 0.0545);
  for (const y of [1.679, B.pinceH, B.pinceB]) a.push(bloc(-0.082, -B.r + 0.004, y - 0.027, y + 0.027, -0.0195, 0.0195, R, e ? 0 : 0.0015));
  // plateaux : la patte part vers le vérin rotatif, deux lumières (rattrapage)
  const av = B.dPince, rp = (x, z) => [x * Math.cos(av) + z * Math.sin(av), -x * Math.sin(av) + z * Math.cos(av)];
  const pl = conge([[0.052, 0.012, 0.03], [0.03, 0.055, 0.025], [-0.035, 0.066, 0.01], [-0.112, 0.045, 0.008], [-0.112, -0.045, 0.008], [-0.035, -0.066, 0.01], [0.03, -0.055, 0.025], [0.052, -0.012, 0.03]], 0, e ? 3 : 6).map(([x, z]) => rp(x, z));
  const vv = [[-0.079, 0.021], [-0.079, -0.021]].map(([x, z]) => rp(x, z));
  for (const [y0, y1] of [[1.8218, 1.8436], [0.5617, 0.5836]]) a.push(tole('y', pl, (y0 + y1) / 2, y1 - y0, R, [arc(0, 0, B.r - 0.0002, 0, 360, e ? 20 : 40).slice(0, -1), ...vv.map(([x, z]) => [x, z, 0.0102])]));
  if (!e) for (const y of [1.7675, 1.5905, 1.4365, 0.845, 0.6665, 0.4086, 1.8215, 0.5838]) a.push(S.weldRing(B.r + 0.001, 0.005, R, { pos: [0, y, 0] }));
  p('7', pose(a), ecP(0.38, ey, 0));
  // retenues 5 et leurs vis
  [[1.8436, 1.8218 - 0.0235, 1], [0.5836, 0.5382, 1]].forEach(([y], i) => {
    p('5', pose(tole('y', conge([[-0.107, 0.04, 0.012], [-0.058, 0.04, 0.012], [-0.058, -0.04, 0.012], [-0.107, -0.04, 0.012]], 0, 4).map(([x, z]) => rp(x, z)), y + 0.0055, 0.0108, R)), ecP(0.38, i ? 0.06 : 0.12, 0), i);
    vv.forEach(([x, z], j) => { const b = boulon([x, y + 0.011, z], [0, -1, 0], 0.01905, 0.0635, { e, rond: 0.0028 }); p('22', pose(b.vis), ecP(0.38, i ? 0.14 : 0.26, 0), i || j); p('27', pose(b.rond), ecP(0.38, i ? 0.1 : 0.2, 0), 1); });
  });
  // vis de butée 22 et contre-écrous 29
  but1.forEach((y, i) => { const b = boulon([-0.442, y, za + 0.04], [0, 0, -1], 0.01905, 0.0635, { e, rond: 0.0001 }); p('22', e ? G(b.vis, S.cyl(0.0094, 0.041, 'zinc', { axis: 'z', seg: 12, pos: [-0.442, y, za + 0.0195] })) : b.vis, [-0.1, 0, 0.2], 1); p('29', ecrou([-0.442, y, za + 0.0005], [0, 0, 1], 0.01905), [-0.1, 0, 0.12], i); });
  // ---------- pinces 11 et mors 10
  [[B.pinceH, true], [B.pinceB, false]].forEach(([y, haut], i) => {
    const o = poser(api, 'P074', [A.x, y, A.z], [0, -A.cap, 0], { ensemble: e, haut });
    api.part('11', o, ecP(0.78, 0, 0), { noLabel: i > 0 });
    const q = prisesDe(o); for (const [nom, c] of Object.entries(q)) prises[(haut ? 'pinceH_' : 'pinceB_') + nom] = c;
  });
  p('10', pose([B.pinceH, B.pinceB].map((y) => T(G(jeuMors(0.127, e)), [0, y, 0]))), ecP(0.92, 0, 0.1));
  // option A : six jeux au choix, présentés à part comme sur la feuille (six lignes A de la liste, une pièce)
  if (!e) api.part('A', pose(fondre([3.13, 3.25, 3.5, 4, 4.5, 5].map((d, i) => T(G(jeuMors(d * 0.0254, true)), [0.62, 1.86 - i * 0.28, 0.32])))), [0, 0, 0]);
  // ---------- 9 : arrêt de tiges, collier sur le bas de l'arbre, rampe pliée et deux goussets
  const s9 = [], yb = 0.4455;
  s9.push(tole('y', [[-0.058, 0.0008], [-0.0455, 0.0445], [0.058, 0.0445], [0.058, 0.0008], ...arc(0, 0, B.r + 0.0003, 0, 180, e ? 10 : 20).map(([x, z]) => [x, z + 0.0008])], yb, 0.049, R), tole('y', [[-0.058, -0.0008], [-0.0455, -0.0445], [0.058, -0.0445], [0.058, -0.0008], ...arc(0, 0, B.r + 0.0003, 0, 180, e ? 10 : 20).map(([x, z]) => [x, -z - 0.0008])], yb, 0.049, R));
  for (const y of [yb - 0.0125, yb + 0.0125]) for (const o of [boulon([-0.0505, y, 0.034], [0, 0, -1], 0.0127, 0.06, { e, rond: 0.002 })]) s9.push(o.vis, o.rond);
  // rampe : pliée de l'horizontale au collier
  const u = 0.0125;
  s9.push(P(tole('y', [[0, -0.075], [0.115, -0.075], [0.115, 0.075], [0, 0.075]], 0, u, R), [0.036, 0.416, 0], [0, 0, -Math.atan2(0.073, 0.098)]));
  s9.push(tole('y', conge([[0.128, -0.082], [0.21, -0.082], [0.34, -0.03, 0.05], [0.44, -0.06, 0.03], [0.56, -0.085, 0.015], [0.56, 0.06, 0.02], [0.47, 0.155, 0.09], [0.32, 0.155, 0.05], [0.24, 0.082, 0.03], [0.128, 0.082]], 0, e ? 4 : 9), 0.343, u, R));
  for (const z of [-0.0705, 0.0705]) s9.push(tole('z', conge([[0.03, 0.4712], [0.075, 0.4712, 0.02], [0.292, 0.349], [0.14, 0.349], [0.03, 0.43]], 0, 4), z, 0.0095, R), bloc(0.02, 0.058, 0.43, 0.4695, z * 0.55, z * 1.02, R, 0));
  p('9', pose(s9), ecP(0.38, -0.26, 0));
  // ---------- 4 : double clapet, ses vis et ses raccords (détail A de P072)
  const [vx, vy, vz] = B.valve, L = 0.0726, W = 0.0635, q = [];
  q.push(bloc(vx + 0.0002, vx + 0.0345, vy - L / 2, vy + L / 2, vz - W / 2, vz + W / 2, 'castAlu', e ? 0 : 0.0018));
  for (const s of [-1, 1]) q.push(ori(G(hexa(0.0195, 0.007), S.cyl(0.0085, 0.0045, 'zinc', { seg: e ? 10 : 18, pos: [0, 0.011, 0] })), [vx + 0.0173, vy, vz + (s * W) / 2], [0, 0, s]));
  if (!e) { q.push(tole('x', rect(vz - 0.0265, vy - 0.031, vz + 0.0265, vy + 0.031, 0.003), vx + 0.0347, 0.0007, 'steel')); [['VALVE 2', 0.015, 0.012], ['VALVE 1', -0.015, 0.012], ['CYL 2', 0.015, -0.02], ['CYL 1', -0.015, -0.02]].forEach(([m, z, y]) => q.push(T(texte(m, 0.02, 0.0055, { cadre: false, fond: '#8f908f' }), [vx + 0.0353, vy + y, vz + z], [0, PI / 2, PI / 2]))); }
  p('4', q, [0.14, 0, 0]);
  [[0.0275, 0.006], [-0.0275, -0.006]].forEach(([y, z], i) => { const b = boulon([vx + 0.0355, vy + y, vz + z], [-1, 0, 0], 0.0079, 0.0572, { e, rond: 0.0016 }); p('18', b.vis, [0.3, 0, 0], i); p('25', b.rond, [0.24, 0, 0], i); });
  const xv = vx + 0.0173, dz = 0.0152, d6 = D[6];
  const h1 = droit([xv, vy + L / 2, vz - dz], [0, 1, 0], 6, { e }), b1 = droit([xv, vy - L / 2, vz - dz], [0, -1, 0], 6, { e }), b2 = droit([xv, vy - L / 2, vz + dz], [0, -1, 0], 6, { e });
  p('15', h1.o, [0.14, 0.07, 0]); p('15', b1.o, [0.14, -0.07, 0], 1); p('15', b2.o, [0.14, -0.07, 0], 1);
  const h2 = coude([xv, vy + L / 2, vz + dz], [0, 1, 0], [0, 0, 1], 6, { e, L: 0.75 }); p('14', h2.o, [0.14, 0.07, 0.03]);
  /** Coude tournant : écrou posé sur le mâle q0, sortie vers « vers ». */
  const tournant = (q0, vers) => { const c = ori(G(ecrouT(d6, e), T(S.box(d6 * 0.98, d6 * 1.05, d6 * 0.95, 'zinc', { r: e ? 0 : 0.003 }), [0, d6 * 1.45, 0]), ori(G(S.cyl(d6 * 0.44, d6 * 0.45, 'zinc', { seg: e ? 8 : 18, pos: [0, d6 * 0.55, 0] }), T(male(d6, e), [0, d6 * 0.7, 0])), [0, d6 * 1.5, 0], [1, 0, 0], [0, 1, 0])), q0.p.toArray(), q0.d.toArray(), vers); const m = avance(q0.p, q0.d, d6 * 1.5); return { o: c, q: prise(avance(m, vers, d6 * 0.95), vers) }; };
  const c1 = tournant(h1.q, [0, 0, 1]); p('12', c1.o, [0.14, 0.13, 0.03]);
  // té tournant sous CYL 2 : sortie droite et sortie de côté, où se visse le second coude tournant
  const m = avance(b2.q.p, [0, -1, 0], d6 * 1.5);
  p('13', ori(G(ecrouT(d6, e), T(S.box(d6 * 0.98, d6 * 1.05, d6 * 0.95, 'zinc', { r: e ? 0 : 0.003 }), [0, d6 * 1.45, 0]), T(male(d6, e), [0, d6 * 1.95, 0]), ori(G(S.cyl(d6 * 0.44, d6 * 0.35, 'zinc', { seg: e ? 8 : 18, pos: [0, d6 * 0.5, 0] }), T(male(d6, e), [0, d6 * 0.6, 0])), [0, d6 * 1.5, 0], [1, 0, 0], [0, 1, 0])), b2.q.p.toArray(), [0, -1, 0], [0, 0, 1]), [0.14, -0.14, 0]);
  const c2 = tournant(prise(avance(m, [0, 0, 1], d6 * 0.85), [0, 0, 1]), [0, -1, 0]); p('12', c2.o, [0.14, -0.14, 0.08], 1);
  Object.assign(prises, { valve1: c1.q, valve2: h2.q, cyl1: b1.q, cyl2: prise(avance(b2.q.p, [0, -1, 0], d6 * 2.2), [0, -1, 0]), cyl2bis: c2.q });
  // ---------- colliers à coussin 2 et 3 sur l'arbre (boulon 19, rondelle 26)
  const ang = rad(243), di = [Math.cos(ang), 0, Math.sin(ang)];
  B.colliers.forEach(([ref, y], i) => {
    const r = i ? 0.0195 : 0.0165, c = [[B.r + r + 0.001, 0]], tl = [di[2], 0, -di[0]], ctr = [di[0] * (B.r + r + 0.0035), y, di[2] * (B.r + r + 0.0035)];
    const bo = ori(G(bague(r + 0.0026, r + 0.001, -0.0095, 0.0095, 'zinc', 'y', [0, 0, 0], e ? 14 : 32), bague(r + 0.001, r - 0.0014, -0.011, 0.011, 'rubber', 'y', [0, 0, 0], e ? 14 : 32), bloc(-r - 0.0048, -r - 0.001, -0.0095, 0.0095, 0, r + 0.026, 'zinc', 0)), ctr, [0, 1, 0], di);
    p(ref, pose(bo), ecP(0.38 + di[0] * 0.09, 0, di[2] * 0.09));
    const z = r + 0.016, bp = [di[0] * (B.r + 0.0065) + tl[0] * -z * -1, y, di[2] * (B.r + 0.0065) - di[0] * z];
    const zz = [ctr[0] - di[0] * (r + 0.0008) - di[2] * z, y, ctr[2] - di[2] * (r + 0.0008) + di[0] * z];
    const b = boulon(zz, [-di[0], 0, -di[2]], 0.0095, 0.019, { e, rond: 0.0018 }); p('19', pose(b.vis), ecP(0.38 + di[0] * 0.18, 0, di[2] * 0.18), i); p('26', pose(b.rond), ecP(0.38 + di[0] * 0.14, 0, di[2] * 0.14), 1);
    const cw = [ctr[0] * Math.cos(A.cap) - ctr[2] * Math.sin(A.cap) + A.x, y, ctr[0] * Math.sin(A.cap) + ctr[2] * Math.cos(A.cap) + A.z];
    prises[`collier${ref}`] = prise(cw, [0, 1, 0]);
  });
  return { view: { dir: [1, 0.55, -1], prises, arbre: A } };
}
