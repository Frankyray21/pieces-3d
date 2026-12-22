// P068 : supports du stinger droit (repère du mât). P100 : support latéral de boyaux. P076 : rampe de levage. P078 : capteur de position (repère du mât).
import { bague, disque, tx, ty, tz, soud, alleger, boulon, rondelle } from './leger.js';
import { G, T, P, PI, fondre, rr, arc, conge, tuyau } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
import { S, bloc, ecrou, poseur, cable } from '../mat-tvk/commun.js';
import { M6, YSUP, Y, ori, hexa, brideP } from './commun.js';

const R = 'rougeMRI', { XA, ZS, HW } = M6, ZP = ZS - HW, EB = 0.051, AL = 0.0511;
/** Hauteurs du milieu des cinq bras (axe des vis de chapeau). */
export const YBRAS = [2.7395, 1.8005, 1.6285, 0.6425, 0.4705];

/** Bras et chapeau, axe du stinger à l'origine, y = 0 au dessus ; le mât est vers −Z. */
function bras(e, y0, oreille) {
  const o = [], b = e ? 0 : 0.0016, n = e ? 14 : 30, y = y0 - EB / 2;
  const c = conge([[0.0944, -0.037], [0.054, -0.105, 0.02], [0.044, -0.138, 0.02], [0.044, -(ZP - 0.0254)], [-0.044, -(ZP - 0.0254)], [-0.044, -0.138, 0.02], [-0.054, -0.105, 0.02], [-0.0944, -0.037]], 0, 4);
  o.push(ty([[0.0944, 0.0004], ...c, [-0.0944, 0.0004], ...arc(0, 0, AL, 180, 360, n / 2).map(([x, z]) => [x, z + 0.0004])], EB, R, { y, bevel: b, trous: [[-0.045, -0.097, 0.0042], [0.045, -0.097, 0.0042]] }));
  o.push(ty([[-0.0944, 0.0016], [-0.0944, 0.0775], [0.0944, 0.0775], [0.0944, 0.0016], ...arc(0, 0, AL, 0, 180, n / 2).map(([x, z]) => [x, z + 0.0016])], EB, R, { y, bevel: b, trous: [] }));
  // boucle de rond soudée au bout, côté arrière : passage de boyau
  o.push(tuyau([[-0.092, y, -0.028], [-0.125, y, -0.028], [-0.14, y, 0.012], [-0.125, y, 0.052], [-0.092, y, 0.052]], 0.0064, R, { rc: 0.014, radial: e ? 7 : 12 }));
  if (oreille) o.push(ty([[0.088, -0.02], [0.1, -0.02], [0.13, -0.075], ...arc(0.124, -0.043, 0.032, -80, 85, 12), [0.088, 0.02]], 0.027, R, { y, bevel: b, trous: [[0.124, -0.043, 0.013]] }));
  if (!e) o.push(soud([[-0.044, y0 + 0.001, -(ZP - 0.0264)], [0.044, y0 + 0.001, -(ZP - 0.0264)]], 0.01), soud([[0.045, y0, -(ZP - 0.0264)], [0.045, y0 - EB, -(ZP - 0.0264)]], 0.01), soud([[-0.045, y0, -(ZP - 0.0264)], [-0.045, y0 - EB, -(ZP - 0.0264)]], 0.01));
  return o;
}
function corps(e, dessus, vis, oreille) {
  const o = [], haut = vis[0] + 0.015, bas = Math.min(vis[vis.length - 1] - 0.03, dessus[dessus.length - 1] - EB - 0.02), b = e ? 0 : 0.0016;
  for (const y of dessus) o.push(...bras(e, y, oreille));
  o.push(tz(conge([[-0.057, bas], [0.057, bas], [0.057, haut], [-0.057, haut]], 0.008, 3), 0.0254, R, { z: -(ZP - 0.0127), bevel: b, trous: vis.flatMap((y) => [[-0.0375, y, 0.0088], [0.0375, y, 0.0088]]) }));
  // nervure au-dessus de chaque bras, voile entre les deux bras d'un support double
  for (const y of dessus) { const h = Math.min(0.055, haut - y - 0.008); o.push(tx([[-0.112, y - 0.001], [-(ZP - 0.0254), y - 0.001], [-(ZP - 0.0254), y + h], [-0.112, y + 0.007]], 0.0127, R, { x: 0, bevel: e ? 0 : 0.001 })); }
  if (dessus.length > 1) o.push(tx([[-0.13, dessus[1] - 0.001], [-(ZP - 0.0254), dessus[1] - 0.001], [-(ZP - 0.0254), dessus[0] - EB + 0.001], [-0.13, dessus[0] - EB + 0.001]], 0.0127, R, { x: 0 }));
  return o;
}
/** Origine : repère du mât (axe de forage, dessous de la semelle). Côté droit seulement ; les vis des chapeaux appartiennent à P100 et à P104. */
export function P068(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), pos = [XA, 0, ZS];
  const pl = [['3', [2.765], YSUP[0].slice(0, 2), false], ['2', [1.826, 1.654], YSUP[1], false], ['1', [0.668, 0.496], YSUP[2], true]];
  let k = 0;
  pl.forEach(([ref, d, v, o]) => {
    p(ref, T(fondre(corps(e, d, v, o)), pos), [0, 0, 0.16]);
    for (const y of v) for (const s of [-1, 1]) {
      const q = [XA + s * 0.0375, y, ZS - ZP + 0.0254], w = boulon(q, [0, 0, -1], 0.0159, 0.0635, { e }); p('4', w.vis, [0, 0, 0.34], k); p('5', w.rond, [0, 0, 0.28], k);
      const zb = HW - 0.013 - 0.0064; p('5', rondelle([q[0], y, zb], [0, 0, -1], 0.0159, e), [0, 0, -0.06], 1); p('6', ecrou([q[0], y, zb - 0.0025], [0, 0, -1], 0.0159), [0, 0, -0.1], k++);
    }
  });
  return { view: { dir: [0.9, 0.4, 1.1], prises: {} } };
}

// ---------------------------------------------------------------- support latéral de boyaux (P100)
/** Origine : axe du stinger droit, hauteur des vis du chapeau le plus bas ; la plaque s'applique sur les chapeaux (z = 0,0775), +Z dehors. */
export function P100(api, { ensemble: e = false } = {}) {
  alleger(e); const p = poseur(api), ep = 0.0127, z0 = 0.0775, z1 = z0 + ep, b = e ? 0 : 0.0012, prises = {}, X0 = -0.097, X1 = 0.118;
  const Yv = [0, 0.172, 1.159], fen = (x, y, w, h) => conge([[x - w / 2, y - h / 2], [x + w / 2, y - h / 2], [x + w / 2, y + h / 2], [x - w / 2, y + h / 2]], 0.02, 4);
  const o = [tz(conge([[X0, -0.013], [X1, -0.013], [X1, 1.194], [X0 + 0.06, 1.194, 0.02], [X0 + 0.0, 1.125, 0.02]], 0.006, 4), ep, R, { z: (z0 + z1) / 2, bevel: b, trous: [...Yv.flatMap((y) => [[-0.0755, y, 0.0088], [0.0755, y, 0.0088]]).filter(([x, y]) => !(x < 0 && y > 1)), [-0.0755 + 0.02, 1.159, 0.0088]].slice(0, 5).concat([fen(0.011, 0.67, 0.12, 0.14), fen(0, 0.403, 0.085, 0.17), fen(0.01, 0.077, 0.11, 0.07)]) }),
    // patte du coin haut gauche, qui reprend la sixième vis
    tz(conge([[X0, 1.115], [X0 + 0.07, 1.115], [X0 + 0.07, 1.194], [X0, 1.194]], 0.008, 3), ep, R, { z: (z0 + z1) / 2, bevel: b, trous: [[-0.0755, 1.159, 0.0088]] }),
    // aile de cornière au bord avant, vers le mât
    bloc(X1 - 0.0127, X1, -0.013, 1.194, z0 - 0.05, z0 + 0.001, R, 0.0015)];
  // ailes de garde évasées vers l'extérieur, plaquette percée entre elles
  for (const s of [-1, 1]) { const x = s < 0 ? X0 + 0.005 : X1 - 0.005; o.push(tx(conge([[z1 - 0.001, 0.755], [z1 + 0.054, 0.785, 0.012], [z1 + 0.054, 0.885, 0.012], [z1 - 0.001, 0.925]], 0, 4), 0.0095, R, { x, bevel: b })); }
  o.push(tz(conge([[-0.045, 0.758], [0.055, 0.758], [0.055, 0.796], [-0.045, 0.796]], 0.004, 3), 0.0095, R, { z: z1 + 0.0045, bevel: b, trous: [[-0.02, 0.777, 0.0052], [0.03, 0.777, 0.0052]] }));
  // poignée en U du côté du mât
  o.push(tuyau([[-0.03, 0.955, z0 + 0.002], [-0.03, 0.955, z0 - 0.0], [0.09, 0.955, z0 - 0.0], [0.09, 0.955, z0 - 0.02], [0.16, 0.955, z0 - 0.055], [0.16, 1.135, z0 - 0.055], [0.09, 1.135, z0 - 0.02], [0.09, 1.135, z0 + 0.002]].slice(3), 0.0064, R, { rc: 0.016, radial: e ? 7 : 12 }));
  if (!e) o.push(soud([[X0 + 0.011, 0.76, z1], [X0 + 0.011, 0.92, z1]], 0.006), soud([[X1 - 0.011, 0.76, z1], [X1 - 0.011, 0.92, z1]], 0.006), soud([[X1 - 0.0135, 0, z0], [X1 - 0.0135, 1.18, z0]], 0.006));
  // pivot du collier 2
  const xp = X0 - 0.034, yp = 1.03, zp = 0.0845;
  o.push(bloc(X0 - 0.034, X0 + 0.004, yp - 0.03, yp + 0.03, z0 + 0.0015, z1 - 0.0015, R, 0.002));
  p('3', o, [0, 0, 0]);
  Yv.forEach((y, i) => [-1, 1].forEach((s, j) => { const w = boulon([s * 0.0755, y, z1], [0, 0, -1], 0.0159, 0.1143, { e }); p('5', w.vis, [0, 0, 0.24], i * 2 + j); p('7', w.rond, [0, 0, 0.17], i * 2 + j); }));
  // 2 collier de 3,75 po monté sur pivot : deux demi-coquilles, axe horizontal selon X vers l'arrière
  const rc = 0.0476, zc = zp + 0.0, xc = xp - rc - 0.022;
  p('2', [ori(fondre(bague(rc + 0.0063, rc, -0.0254, 0.0254, 'zinc', 'y', [0, 0, 0], e ? 20 : 44), ...[-1, 1].flatMap((s) => [-0.0036, 0.0036].map((d) => bloc(Math.min(s * (rc + 0.004), s * (rc + 0.03)), Math.max(s * (rc + 0.004), s * (rc + 0.03)), -0.02, 0.02, d - 0.0026, d + 0.0026, 'zinc', 0.0008))), ...[-1, 1].map((s) => T(S.nut(0.0143, 0.0085, 'zinc', { axis: 'z' }), [s * (rc + 0.019), 0, 0.0106])), ...[-1, 1].map((s) => T(S.nut(0.0143, 0.006, 'zinc', { axis: 'z' }), [s * (rc + 0.019), 0, -0.0093]))), [xc, yp, zc], [0, 0, 1], [0, 1, 0]),
    S.cyl(0.0125, 0.05, 'zinc', { axis: 'x', seg: 20, pos: [xp - 0.005, yp, zc] }), T(S.nut(0.0285, 0.012, 'zinc', { axis: 'x' }), [xp + 0.003, yp, zc])], [-0.14, 0, 0]);
  prises.collier = prise([xc, yp, zc], [0, 0, 1]);
  // 1 bride en P de 2 po, 4 et 6
  p('1', T(G(ori(brideP(0.0254, e, 'zinc', 0.025), [0, 0, 0], [0, 0, 1], [1, 0, 0])), [0.05, 0.25, z1]), [0, 0, 0.1]);
  const w = boulon([0.05, 0.25, z1 + 0.0036], [0, 0, -1], 0.0095, 0.0127, { e, rond: 0.0016 }); p('4', w.vis, [0, 0, 0.2]); p('6', w.rond, [0, 0, 0.15]);
  prises.bride = prise([0.05 - 0.0369, 0.25, z1 + 0.0274], [0, 1, 0]);
  return { view: { dir: [-0.55, 0.35, 1], prises } };
}

// ---------------------------------------------------------------- rampe de levage (P076)
/** Deux blocs identiques, l'un au-dessus de l'autre comme sur la planche (ecart : hauteur entre les deux, 1,632 dans le carrousel). Origine : dessous du bloc du bas, milieu ; corne du côté −X. */
export function P076(api, { ensemble: e = false, ecart = 0.15 } = {}) {
  alleger(e); const p = poseur(api), n = e ? 8 : 20, b = e ? 0 : 0.0016, H = 0.065;
  [0, 1].forEach((i) => { const y0 = i * ecart, up = i ? 1 : -1; // bloc du bas : vis posées par le dessus ; bloc du haut : par le dessous
    const c = [[-0.045, 0], [0.045, 0]]; for (let k = 0; k <= n; k++) { const t = (k / n) * (PI / 2); c.push([0.045 - Math.sin(t) * 0.075, 0.048 - Math.cos(t) * 0.044]); } c.push([-0.045, 0.048]);
    p('1', [ty(rr(0.058, 0.09, 0.008), H, R, { y: y0 + H / 2, bevel: b, trous: [[0, -0.022, 0.0102], [0, 0.022, 0.0102]] }), tx(c.map(([z, y]) => [z, y + y0 + H - 0.0005]), 0.0075, R, { x: -0.025, bevel: e ? 0 : 0.0008 }), ...(e ? [] : [soud([[-0.0205, y0 + H, -0.04], [-0.0205, y0 + H, 0.04]], 0.005)])], [0, i ? 0.05 : -0.05, 0], i);
    [-0.022, 0.022].forEach((z, j) => { const w = boulon([0, i ? y0 : y0 + H, z], [0, up, 0], 0.0191, 0.0889, { e }); p('2', w.vis, [0, (i ? -0.02 : 0.06), 0], i * 2 + j); p('3', w.rond, [0, i ? 0.0 : 0.03, 0], i * 2 + j); });
  });
  return { view: { dir: [1, 0.7, 0.7], prises: { berceau: prise([0, H, 0], [0, 1, 0]) } } };
}

// ---------------------------------------------------------------- transducteur de position (P078)
/** Origine : repère du mât, tête en haut de course ; dy abaisse l'aimant avec la tête. */
export function P078(api, { ensemble: e = false, dy = 0 } = {}) {
  alleger(e); const p = poseur(api), x = -0.333, za = -0.2156, zs = -0.1855, n = e ? 10 : 24, prises = {};
  // 4 profilé d'aluminium à rainures, bouts moulés, connecteur, étriers de fixation dans l'âme du mât
  const y0 = 0.63, y1 = 3.07, prof = conge([[-0.0185, -0.0185], [-0.006, -0.0185], [-0.006, -0.0135], [0.006, -0.0135], [0.006, -0.0185], [0.0185, -0.0185], [0.0185, 0.004], [0.0145, 0.004], [0.0145, 0.0095], [0.0185, 0.0095], [0.0185, 0.0185], [-0.0185, 0.0185], [-0.0185, 0.0095], [-0.0145, 0.0095], [-0.0145, 0.004], [-0.0185, 0.004]], 0.0008, 1);
  const c = [T(ty(prof, y1 - y0 - 0.1, 'castAlu', { bevel: 0 }), [x, (y0 + y1) / 2 - 0.01, zs]), bloc(x - 0.0195, x + 0.0195, y0, y0 + 0.042, zs - 0.0195, zs + 0.0195, 'black', 0.002), bloc(x - 0.0195, x + 0.0195, y1 - 0.062, y1, zs - 0.0195, zs + 0.0195, 'castAlu', 0.003),
    S.cyl(0.0095, 0.012, 'steel', { seg: n, pos: [x, y1 + 0.005, zs] }), ori(G(bague(0.0092, 0.006, 0, 0.014, 'steel', 'y', [0, 0, 0], n), hexa(0.0125, 0.007, 0)), [x, y1 + 0.011, zs])];
  for (const y of [3.017, 2.763, 2.52, 2.01, 1.76, 1.48, 1.226, 0.972, 0.694]) c.push(tx([[za + 0.0005, y - 0.012], [zs + 0.002, y - 0.012], [zs + 0.002, y + 0.012], [za + 0.0005, y + 0.012]], 0.0032, 'galva', { x: x - 0.0203 }), bloc(x - 0.045, x - 0.0188, y - 0.012, y + 0.012, za + 0.0003, za + 0.0035, 'galva', 0.0005), hexe([x - 0.036, y, za + 0.0035], [0, 0, 1], 0.0085, 0.0045));
  p('4', c, [0, 0, 0.12]); prises.capteur = prise([x, y1 + 0.025, zs], [0, 1, 0]);
  // 7 support d'aimant sur la chape de P062, 5 plaque de plastique, 1 aimant en U, 2 et 3 visserie M4
  const ys = 2.98 + dy, zc = -0.133;
  p('7', [ty(conge([[-0.405, zc - 0.024], [-0.265, zc - 0.024], [-0.265, zc + 0.024], [-0.405, zc + 0.024]], 0.004, 3), 0.0063, 'zinc', { y: ys + 0.0032, trous: [[-0.287, zc + 0.006, 0.0052], [-0.381, zc + 0.006, 0.0052]] }), bloc(x - 0.032, x + 0.032, ys, ys + 0.06, zc - 0.024, zc - 0.0205, 'zinc', 0.0006)], [0, 0.1, 0.1]);
  p('5', bloc(x - 0.03, x + 0.03, ys + 0.012, ys + 0.058, zc - 0.0301, zc - 0.0242, 'plastic', 0.0008), [0, 0.1, 0.06]);
  p('1', [tz(conge([[x - 0.03, ys + 0.014], [x + 0.03, ys + 0.014], [x + 0.03, ys + 0.056], [x - 0.03, ys + 0.056]], 0.006, 3), 0.0055, 'black', { z: zc - 0.0331, trous: [[x - 0.02, ys + 0.05, 0.0024], [x + 0.02, ys + 0.05, 0.0024], [x, ys + 0.02, 0.0024]] }), ], [0, 0.1, 0.02]);
  [[-0.02, 0.05], [0.02, 0.05], [0, 0.02]].forEach(([a, b], i) => { const w = boulon([x + a, ys + b, zc - 0.0205], [0, 0, -1], 0.004, 0.05 * 0.32, { e, rond: 0.0004 }); p('2', w.vis, [0, 0.1, 0.2], i); p('3', ecrou([x + a, ys + b, zc - 0.036], [0, 0, -1], 0.004), [0, 0.1, -0.03], i); });
  let k = 0;
  for (const xv of [-0.287, -0.381]) { const w = boulon([xv, ys + 0.0063, zc + 0.006], [0, -1, 0], 0.0095, 0.0159, { e, rond: 0.0016 }); p('8', w.vis, [0, 0.22, 0.1], k); p('9', w.rond, [0, 0.17, 0.1], k++); }
  // 6 brides de câble sur le flanc extérieur
  [3.158, 2.991, 2.557].forEach((y, i) => { const q = [-0.435, y, -HW], g = ori(brideP(0.0064, e, 'zinc', 0.0127), q, [0, 0, -1], [0, 1, 0]); p('6', g, [0, 0, -0.08], i); const w = boulon([q[0], y, -HW - 0.0036], [0, 0, 1], 0.0095, 0.0159, { e, rond: 0.0016 }); p('8', w.vis, [0, 0, -0.18], k); p('9', w.rond, [0, 0, -0.13], k++); });
  void cable; void disque; void P; void Y;
  return { view: { dir: [0.6, 0.35, 1], prises } };
}
const hexe = (pos, dir, d, h) => ori(G(T(S.nut(d, h, 'zinc'), [0, h / 2, 0])), pos, dir);
