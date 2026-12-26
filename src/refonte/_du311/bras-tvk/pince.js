// P074 (pince à tiges V30) et P082 (mors mobile). Plan relevé sur la vue du bas de P074 (redressée, 1130 px/m) et sur P082 (2640 px/m).
// Repère de la pince : axe de l'arbre du bras à l'origine, mi-hauteur entre les deux tôles ; X le long du bras ; la gueule s'ouvre vers +Z.
import { S, THREE, G, T, P, PI, rad, fondre, bague, tole, arc, rect, conge, cercle, soud, bloc, poser, prisesDe, M } from '../outils.js';
import { prise, prisePosee } from '../../_commun/raccords.js';
import { D, ori, male, hexa, droit, boulon, ecrou, alleger } from '../mat-tvk/commun.js';

export const PINCE = { yT: 0.06, ep: 0.019, pivot: [0.3426, -0.0539], fond: [-0.0403, -0.1321], levier: 0.0622, angle: rad(228), gueule: [0.425, 0.01], hub: 0.0705, xv: 0.0615 };
const TROUS = [[0.3169, 0.1093], [0.3402, 0.0086], [0.5202, -0.0371], [0.5901, 0.0389]];
/** Coude de graissage tournant 1/8 : filet vers −Y (dans la pièce), sortie JIC-4 vers +X, écrou tournant. */
export function graisseur(pos, dir, vers, e) {
  const d = 0.0098, h = 0.0155;
  const o = G(S.cyl(d * 0.5, 0.006, 'zinc', { seg: e ? 8 : 16, pos: [0, 0.003, 0] }), T(S.box(0.0115, 0.0115, 0.0105, 'zinc', { r: e ? 0 : 0.0025 }), [0, h - 0.0045, 0]), S.cyl(0.0047, 0.011, 'zinc', { axis: 'x', seg: e ? 8 : 16, pos: [0.009, h - 0.004, 0] }), T(S.nut(0.0142, 0.0095, 'zinc', { axis: 'x' }), [0.0185, h - 0.004, 0]), S.cyl(0.0049, 0.001, 'black', { axis: 'x', seg: 12, pos: [0.0229, h - 0.004, 0] }));
  return { o: ori(o, pos, dir, vers), q: prise(ori(new THREE.Object3D(), pos, dir, vers).position.clone().add(new THREE.Vector3(...dir).multiplyScalar(h - 0.004)).add(new THREE.Vector3(...vers).multiplyScalar(0.0234)), vers) };
}

/** Mors mobile. Origine : axe du tube, mi-hauteur ; X vers l'axe du vérin. */
export function P082(api, { ensemble: e = false } = {}) {
  const n = e ? 20 : 48, h = 0.0365, f = 0.0172, C = [-0.005, -0.0904], r = 0.0635;
  const c = []; for (let i = 0; i <= (e ? 10 : 24); i++) { const t = rad(-70 + (118 * i) / (e ? 10 : 24)); c.push([C[0] + r * Math.cos(t), C[1] + r * Math.sin(t)]); }
  const tour = [[0.0747, 0.0218], [0.0826, 0.0139], [0.087, -0.0012], [0.0868, -0.1259], [0.0732, -0.1348], [0.0439, -0.1484], [0.018, -0.1565], ...c, [0.012, -0.021], [-0.0181, 0.0358], [-0.0093, 0.0548], [-0.0025, 0.0561]];
  const mil = [[0.0868, -0.04], [0.0868, -0.1259], [0.0732, -0.1348], [0.0439, -0.1484], [0.018, -0.1565], ...c, [0.012, -0.021], [-0.0181, 0.0358], [-0.0093, 0.0548], [-0.0025, 0.0561], [0.016, 0.0455], [0.0225, 0.03], [0.0245, 0.012], [0.03, -0.012], [0.041, -0.031], [0.052, -0.04]];
  // dos du mors arrondi : rayon posé sur les seuls sommets extérieurs
  const doux = (l) => conge(l.map(([x, z]) => [x, z, x > 0.06 && z < -0.1 ? 0.03 : x === 0.0439 ? 0.02 : x > 0.07 && z > 0 ? 0.01 : 0]), 0, e ? 3 : 7);
  const trou = [[0.0622, 0, 0.0129], [0, 0, 0.0238]], o = [];
  for (const s of [-1, 1]) o.push(tole('y', doux(tour), s * (h + f) / 2, h - f, M.rouge, trou));
  o.push(tole('y', doux(mil), 0, 2 * f + 0.0004, M.rouge, [[0, 0, 0.0238]]), S.cyl(0.0042, 0.0008, 'black', { axis: 'x', seg: 12, pos: [-0.0135, 0, 0.0455] }));
  // Arc qui serre la tige : la peinture n'y tient pas, acier à nu
  const nu = c.map(([x, z]) => [C[0] + (x - C[0]) * 0.993, C[1] + (z - C[1]) * 0.993]); o.push(tole('y', [...nu, ...c.map(([x, z]) => [C[0] + (x - C[0]) * 1.01, C[1] + (z - C[1]) * 1.01]).reverse()], 0, 2 * h - 0.002, 'steel'));
  api.part('2', fondre(o), [0, 0, 0]);
  const t = [bague(0.0243, 0.0159, -0.0485, 0.0485, M.rouge, 'y', [0, 0, 0], n)];
  t.push(S.weldRing(0.0248, 0.006, M.rouge, { pos: [0, h, 0] }), S.weldRing(0.0248, 0.006, M.rouge, { pos: [0, -h, 0] }));
  api.part('3', fondre(t), [0, 0.16, 0]);
  if (!e) [1, -1].forEach((s, i) => api.part('1', bague(0.0159, 0.0129, s > 0 ? 0.014 : -0.0485, s > 0 ? 0.0485 : -0.014, 'brass', 'y', [0, 0, 0], n), [0, s * 0.24, 0], { noLabel: i > 0 }));
  else api.part('1', fondre([1, -1].map((s) => bague(0.0159, 0.0129, s * 0.0468 - 0.002, s * 0.0468 + 0.002, 'brass', 'y', [0, 0, 0], n))), [0, 0, 0]);
  return { view: { dir: [-0.6, 0.8, 0.8], prises: { graisse: prise([-0.0137, 0, 0.0455], [-0.9, 0, 0.1]) } } };
}

/** haut : pince du haut (orifices et graisseurs vers le bas) ; sinon ceux du bas regardent vers le haut (note de P076). */
export function P074(api, { ensemble: e = false, haut = true } = {}) {
  alleger(e);
  const p = (r, o, ecl, k) => api.part(r, fondre(o), ecl, k ? { noLabel: true } : {}), v = haut ? -1 : 1, n = e ? 24 : 56, prises = {}, K = PINCE;
  // ----- bras soudé : deux tôles découpées, flanc à deux fenêtres, moyeux fendus, montants
  const o = [], y0 = K.yT, ep = K.ep, R = M.rouge;
  const bord = conge([[0.103, -0.002], [0.2302, 0.0019, 0.08], [0.287, 0.032, 0.05], [0.2925, 0.137, 0.012], [0.3112, 0.1432, 0.008], [0.327, 0.1387, 0.006], [0.352, 0.02, 0.06], [0.372, -0.05, 0.06], [0.44, -0.082, 0.05], [0.49, -0.0465, 0.05], [0.5919, 0.0672, 0.01], [0.6093, 0.069, 0.01], [0.6247, 0.0543, 0.008], [0.6244, 0.042, 0.004], [0.5578, -0.0849, 0.02], [0.517, -0.143, 0.09], [0.4206, -0.1695, 0.12], [0.0085, -0.1695], [-0.0245, -0.061], [0.0485, -0.0624], [0.104, -0.037]], 0, e ? 4 : 10);
  const poche1 = conge([[0.302, -0.0395, 0.006], [0.2354, -0.0385, 0.012], [0.234, -0.055, 0.01], [0.2743, -0.131, 0.014], [0.3947, -0.1352, 0.012], [0.4085, -0.12, 0.01], [0.401, -0.1025, 0.01], [0.365, -0.0885, 0.02], [0.319, -0.0845, 0.02], [0.3055, -0.056, 0.02]], 0, e ? 3 : 7);
  const poche2 = conge([[0.1906, -0.0395, 0.006], [0.1269, -0.039, 0.02], [0.05, -0.078, 0.01], [0.04, -0.1345, 0.012], [0.219, -0.129, 0.012], [0.2205, -0.111, 0.008]], 0, e ? 3 : 7);
  const trous = [poche1, poche2, [...K.pivot, 0.0131], ...TROUS.map((t) => [...t, 0.0052])];
  for (const s of [-1, 1]) o.push(tole('y', bord, s * y0, ep, R, trous));
  const zi = y0 - ep / 2, flanc = [[0.03, -zi], ...arc(0.448, 0, 0.055, 248, 112, e ? 6 : 14).map(([x, y]) => [x, y]), [0.03, zi]];
  o.push(tole('z', flanc, -0.158, 0.019, R, [rect(0.268, -0.034, 0.362, 0.034, 0.012), rect(0.138, -0.034, 0.232, 0.034, 0.012)]));
  for (const s of [-1, 1]) o.push(soud([[0.04, s * zi, -0.1475], [0.42, s * zi, -0.1475]], 0.008, R), soud([[0.05, s * (y0 - ep / 2 + 0.001), -0.0625], [0.1, s * (y0 - ep / 2), -0.041]], 0.008, R));
  const he = 0.0365, demi = arc(0, 0, 0.0461, 180, 360, e ? 12 : 26);
  const corps = [[-0.0948, -0.0008], ...demi.map(([x, z]) => [x, z - 0.0008]), [0.0948, -0.0008], [0.104, -0.037], [0.0485, -0.0622], [-0.0245, -0.0608], [0.0085, -0.1695], [0.004, -0.1745], [-0.038, -0.1755], [-0.0586, -0.158], [-0.0948, -0.059]];
  const cap = [[-0.0948, 0.0008], [-0.0972, 0.056], [0.089, 0.056], [0.0948, 0.0008], ...arc(0, 0, 0.0461, 0, 180, e ? 12 : 26).map(([x, z]) => [x, z + 0.0008])];
  for (const s of [-1, 1]) {
    const y = s * (K.hub - he / 2);
    o.push(tole('y', corps, y, he, R, [[...K.fond, 0.0131]]), tole('y', cap, y, he, R));
    o.push(soud([[0.008, s * (y0 + ep / 2), -0.168], [-0.0235, s * (y0 + ep / 2), -0.0625], [0.048, s * (y0 + ep / 2), -0.0635], [0.1035, s * (y0 + ep / 2), -0.0385]], 0.007, R));
  }
  for (const z of [-0.0425, 0.0425]) o.push(bloc(-0.0935, -0.0515, -0.0345, 0.0345, z - 0.0125, z + 0.0125, R, e ? 0 : 0.002));
  p('8', o, [0, 0, 0]);
  // ----- douilles fendues à collerette, contre les bagues de l'arbre
  [1, -1].forEach((s, i) => {
    const b = [bague(0.0578, 0.0368, ...(s > 0 ? [K.hub, K.hub + 0.006] : [-K.hub - 0.006, -K.hub]), 'brass', 'y', [0, 0, 0], n)];
    if (!e) { b.push(bague(0.046, 0.0368, ...(s > 0 ? [K.hub - 0.038, K.hub] : [-K.hub, -K.hub + 0.038]), 'brass', 'y', [0, 0, 0], n)); for (const x of [-1, 1]) b.push(bloc(x * 0.0365, x * 0.058, s * (K.hub + 0.0061), s * (K.hub + 0.0063), -0.0006, 0.0006, 'black', 0)); }
    p('1', b, [0, s * 0.2, 0], i);
  });
  // ----- vis des chapeaux, vis de calage à tête carrée contre la butée de l'arbre
  let k = 0;
  for (const s of [1, -1]) for (const x of [-K.xv, K.xv]) { const b = boulon([x, s * (K.hub - he / 2), 0.056], [0, 0, -1], 0.01905, 0.1016, { e, rond: 0.0028 }); p('12', b.vis, [0, 0, 0.2], k); p('15', b.rond, [0, 0, 0.14], k); k++; }
  [1, -1].forEach((s, i) => {
    p('14', [S.cyl(0.0095, 0.0698, 'steel', { axis: 'z', seg: e ? 12 : 24, pos: [-0.0715, 0, s * 0.0545] }), T(S.box(0.0185, 0.0185, 0.0165, 'steel', { r: e ? 0 : 0.0015 }), [-0.0715, 0, s * 0.0975])], [0, 0, s * 0.17], i);
    p('16', T(S.nut(0.0286, 0.0106, 'zinc', { axis: 'z' }), [-0.0715, 0, s * 0.0605]), [0, 0, s * 0.1], i);
  });
  // ----- mors mobile et vérin
  const m = poser(api, 'P082', [K.pivot[0], 0, K.pivot[1]], [0, K.angle, 0], { ensemble: e }); api.part('9', m, [0.02, 0, 0.32]);
  const xg = K.pivot[0] + K.levier * Math.cos(K.angle), zg = K.pivot[1] - K.levier * Math.sin(K.angle), dx = xg - K.fond[0], dz = zg - K.fond[1], L = Math.hypot(dx, dz);
  const cy = poser(api, 'P078', [K.fond[0], 0, K.fond[1]], [v < 0 ? PI : 0, 0, 0], { ensemble: e, sortie: L - 0.3134, oeilCroise: false, bouchons: false });
  cy.rotation.set(0, 0, 0); cy.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(dx / L, 0, dz / L), new THREE.Vector3(0, v, 0), new THREE.Vector3(dx / L, 0, dz / L).cross(new THREE.Vector3(0, v, 0))));
  api.part('3', cy, [-0.06, 0, -0.42]);
  const q = prisesDe(cy);
  [['fond', 0], ['tige', 1]].forEach(([nom, i]) => { const a = droit(q[nom].p.toArray(), [0, v, 0], 6, { e, L: 0.75 }); p('10', a.o, [-0.06, v * 0.12, -0.42], i); prises[nom] = a.q; });
  // ----- axes, entretoises, rondelles de friction, vis d'arrêt, goupille
  const axe = (x, z, y1, y2, r) => S.lathe([[0, y1], [r - 0.002, y1], [r, y1 + 0.002], [r, y2 - 0.002], [r - 0.002, y2], [0, y2]], 'steel', { seg: e ? 16 : 36, pos: [x, 0, z] });
  [K.pivot, K.fond].forEach((c, i) => {
    p('6', axe(c[0], c[1], -0.0905, 0.069, 0.0127), [0, -0.3, i ? -0.2 : 0], i);
    const a = i ? [0.7, 0.7] : [0.85, -0.5], l = Math.hypot(...a), ux = a[0] / l, uz = a[1] / l;
    p('13', ori(S.lathe([[0, 0.0135], [0.0048, 0.0135], [0.0048, 0.0198], [0.0025, 0.0198], [0.0025, 0.017], [0, 0.017]], 'blackOxide', { seg: e ? 8 : 16 }), [c[0], -0.083, c[1]], [ux, 0, uz]), [ux * 0.09, -0.3, uz * 0.09 - (i ? 0.2 : 0)], i);
  });
  p('5', axe(xg, zg, -0.0365, 0.0365, 0.0127), [0, -0.2, 0.32]);
  p('2', S.cyl(0.0032, 0.0508, 'steel', { axis: 'x', seg: 12, pos: [xg, -0.03, zg] }), [0.1, -0.2, 0.32]);
  [1, -1].forEach((s, i) => p('4', bague(0.0225, 0.0131, ...(s > 0 ? [0.0487, 0.0503] : [-0.0503, -0.0487]), 'brass', 'y', [K.pivot[0], 0, K.pivot[1]], n), [0.02, s * 0.09, 0.32], i));
  [[K.fond, 0.0162, 0.0335], [[xg, zg], 0.0144, 0.0171]].forEach(([c, a, b], j) => [1, -1].forEach((s, i) => p('7', bague(0.0178, 0.0131, ...(s > 0 ? [a, b] : [-b, -a]), 'steel', 'y', [c[0], 0, c[1]], e ? 16 : 32), [j ? 0.05 : -0.1, s * 0.07, j ? 0.32 : -0.42], j * 2 + i)));
  // ----- graisseurs : deux moyeux, pivot du mors, axe du vérin, œil de fond
  const dir = [0, v, 0], th = K.angle, cs = Math.cos(th), sn = Math.sin(th);
  const g = [[[0, K.hub - he / 2, 0.056], [0, 0, 1], [0, 0, 0.1]], [[0, -(K.hub - he / 2), 0.056], [0, 0, 1], [0, 0, 0.1]],
    [[K.pivot[0] - 0.0135 * cs + 0.0455 * sn, 0, K.pivot[1] + 0.0135 * sn + 0.0455 * cs], [-cs, 0, sn], [0.02, 0, 0.4]],
    [[xg + 0.0348 * cs, 0, zg - 0.0348 * sn], [cs, 0, -sn], [0.02, 0, 0.44]],
    [[K.fond[0] - 0.0286 * (dx / L), 0, K.fond[1] - 0.0286 * (dz / L)], [-dx / L, 0, -dz / L], [-0.14, 0, -0.5]]];
  g.forEach(([a, d, ec], i) => { const w = graisseur(a, d, dir, e); p('11', w.o, ec, i); prises[`graisse${i + 1}`] = w.q; });
  return { view: { dir: [0.35, 0.75, 1], prises } };
}
/** Un jeu de mors rapportés (repère 10 et option A) : arche boulonnée sur chaque tôle, semelle courbe entre les deux. */
export function jeuMors(d, e = false) {
  const r = d / 2 + 0.0015, C = PINCE.gueule, n = e ? 12 : 26, o = [];
  const inter = []; for (let i = 0; i <= n; i++) { const t = rad(195 + (143 * i) / n); inter.push([C[0] + r * Math.cos(t), C[1] + r * Math.sin(t)]); }
  const c = [[0.3, 0.121], [0.313, 0.127], [0.331, 0.117], ...inter, [0.585, 0.055], [0.6015, 0.049], [0.606, 0.034], [0.541, -0.0475], [0.505, -0.0905], [0.44, -0.0985], [0.372, -0.078], [0.322, -0.013]];
  for (const s of [-1, 1]) {
    o.push(tole('y', c, s * (0.0697 + 0.0063), 0.0125, 'steel', []));
    for (const [x, z] of TROUS) { o.push(T(S.nut(0.0143, 0.0062, 'zinc'), [x, s * 0.0854, z])); if (!e) o.push(S.cyl(0.0048, 0.046, 'zinc', { seg: 12, pos: [x, s * 0.062, z] })); o.push(T(S.nut(0.0143, 0.008, 'zinc'), [x, s * 0.0462, z])); }
  }
  // semelle courbe, fond de gueule
  const ex = [], a0 = 285, a1 = 335; for (let i = 0; i <= n; i++) { const t = rad(a0 + ((a1 - a0) * i) / n); ex.push([C[0] + r * Math.cos(t), C[1] + r * Math.sin(t)]); }
  const w = ex.map(([x, z], i) => { const t = rad(a0 + ((a1 - a0) * i) / n), k = 0.07 + 0.012; return [C[0] + (k + 0.004) * Math.cos(t), C[1] + (k + 0.004) * Math.sin(t)]; }).reverse();
  o.push(tole('y', [...ex, ...w], 0, 0.1005, 'steel'));
  return fondre(o);
}
