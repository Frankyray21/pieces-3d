// P114 (axe du barillet), P090 (étoiles guides), P112 (capteur), P122 (vérin Ø3 po x 6 1/8 po).
import { S, G, T, PI, K, PHASE, poseur, arc, rad, ty, bague, disque, dents, ori, ecrou, rondelle } from './base.js';
import { M, tole, tourne, tuyau, circlip, torique, conge } from '../outils.js';
import { prise } from '../../_commun/raccords.js';
const R = 'rougeMRI';

/** Origine : axe du barillet, dessous de la plaque du bas (comme P108). */
export function P114(api, o = {}) {
  const p = poseur(api, o), e = p.e, n = e ? 20 : 48, RB = 0.099, tb = 0.0195, rt = 0.0381, [j1, j2] = K.joints;
  const plat = [...arc(0, 0, RB, 28, 332, e ? 20 : 48)], pb = 0.076;
  const trou = (k, r, a0) => Array.from({ length: k }, (_, i) => { const a = a0 + (i / k) * 2 * PI; return [Math.cos(a) * pb, Math.sin(a) * pb, r]; });
  const bride = (y, etoile) => { const pts = etoile && !e ? encoche(plat) : plat; return G(ty(pts, tb, R, { y, trous: e ? [] : trou(etoile ? 8 : 6, 0.0103, etoile ? PHASE + PI / 12 : PI / 6), bevel: 0.001 }), e ? [] : [S.weldRing(rt, 0.007, R, { pos: [0, y + tb / 2, 0] }), S.weldRing(rt, 0.007, R, { pos: [0, y - tb / 2, 0] })]); };
  function encoche(l) { const out = []; for (const q of l) { const a = Math.atan2(q[1], q[0]); const d = Math.min(...[1.9, 2.75].map((x) => Math.abs(a - x))); out.push(d < 0.03 ? [q[0] * 0.9, q[1] * 0.9] : q); } return out; }
  const tube = (y0, y1, r = rt) => disque(r, y0, y1, R, 'y', [0, 0, 0], n), col = (y0, y1) => bague(0.049, rt - 0.001, y0, y1, R, 'y', [0, 0, 0], n);
  const b = K.brides, E1 = [0, 0.32, 0], E3 = [0, -0.32, 0];
  p('2', [tube(j2 + 0.001, 1.95), col(1.925, 1.945), bride(b[2], 1), bride(b[1], 1), bride(j2 + 0.0008 + tb / 2), disque(0.031, 1.95, 1.972, 'steel', 'y', [0, 0, 0], n), ty(dents(0.031, 0.0265), 0.093, 'steel', { y: 2.0185, bevel: e ? 0 : 0.001 })], E1);
  p('3', [tube(j1 + 0.001, j2 - 0.001), bride(j2 - 0.0008 - tb / 2), bride(j1 + 0.0008 + tb / 2)], [0, 0, 0]);
  p('4', [tube(0.09, j1 - 0.001), col(0.0915, 0.111), bride(b[0], 1), bride(j1 - 0.0008 - tb / 2), disque(0.0315, 0.022, 0.0915, 'steel', 'y', [0, 0, 0], n)], E3);
  p.n('5', [j2 + 0.0004, j2 - 0.0004, j1 + 0.0004, j1 - 0.0004].map((y) => ty(plat, 0.0008, 'galva', { y, trous: [[0, 0, 0.042], ...(e ? [] : trou(6, 0.0103, PI / 6))] })), (i) => [0, (i < 2 ? 0.17 : -0.15) - (i % 2) * 0.05, 0]);
  p('1', bague(0.038, 0.0105, 2.0652, 2.0715, 'zinc', 'y', [0, 0, 0], n), [0, 0.42, 0]);
  const pts = (y, s) => trou(6, 0, PI / 6).map(([x, z]) => [[x, y, z], [0, s, 0]]);
  p.b('6', null, [[[0, 2.0715, 0], [0, -1, 0]]], 0.01905, 0.0381, 0.5);
  p.b('7', null, [...pts(j2 - tb - 0.001, 1), ...pts(j1 + tb + 0.001, -1)], 0.01905, 0.0635, 0.12);
  const ro = [[[0, 2.0715, 0], [0, 1, 0], [0, 0.46, 0]]], ec = [];
  for (const [y0, s, dy] of [[j2, 1, 0.32], [j1, -1, -0.32]]) for (const [x, , z] of pts(0, 1).map((q) => q[0])) {
    ro.push([[x, y0 - s * (tb + 0.001), z], [0, -s, 0], [0, -s * 0.07, 0]], [[x, y0 + s * (tb + 0.001), z], [0, s, 0], [0, dy + s * 0.05, 0]]);
    ec.push([[x, y0 + s * (tb + 0.0035), z], [0, s, 0], [0, dy + s * 0.09, 0]]);
  }
  p.n('8', ro.map(([q, d]) => rondelle(q, d, 0.01905, e)), (i) => ro[i][2]);
  p.n('9', ec.map(([q, d]) => ecrou(q, d, 0.01905)), (i) => ec[i][2]);
  return { view: { dir: [1, 0.5, 0.8], prises: {} } };
}

/** Contour de l'étoile à douze logements : cinq vont jusqu'au rang intérieur (12 + 5 = 17 tiges). */
export const PROFONDS = [1, 3, 5, 8, 10];
export function etoile(e, RE = 0.315) {
  const r = K.rp, out = [], tr = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * 2 * PI, c = Math.cos(a), s = Math.sin(a), rc = PROFONDS.includes(i) ? 0.1465 : K.Rp, h = Math.sqrt(RE * RE - r * r), q = (x, z) => [x * c - z * s, x * s + z * c];
    out.push(q(h - 0.004, -r * 1.12), q(h - 0.02, -r)); for (let k = 0; k <= (e ? 6 : 16); k++) { const t = -PI / 2 - (k / (e ? 6 : 16)) * PI; out.push(q(rc + Math.cos(t) * r, Math.sin(t) * r)); } out.push(q(h - 0.02, r), q(h - 0.004, r * 1.12));
    if (!e) { const m = a + PI / 12, t = (x, z) => [x * Math.cos(m) - z * Math.sin(m), x * Math.sin(m) + z * Math.cos(m)]; tr.push(conge([t(0.262, 0), t(0.302, -0.017), t(0.302, 0.017)].map((v) => [...v, 0.004]), 0, 4)); }
  }
  return { pts: out, tr };
}
/** Même origine que P108 : une étoile sous la bride du haut, l'autre sur celle du bas. */
export function P090(api, o = {}) {
  const p = poseur(api, o), e = p.e, h = 0.064, tb = 0.0195, pb = 0.076, F = etoile(e), rot = (q) => T(G(q), null, [0, -PHASE, 0]);
  const yH = K.brides[2] - tb / 2 - h / 2, yB = K.brides[0] + tb / 2 + h / 2, t8 = Array.from({ length: 8 }, (_, i) => { const a = PI / 12 + (i / 8) * 2 * PI; return [Math.cos(a) * pb, Math.sin(a) * pb]; });
  p.n('3', [yH, yB].map((y) => rot([ty(F.pts, h, M.rouge, { y, trous: [arc(0, 0, 0.0392, 0, 360, e ? 14 : 36).slice(0, -1), ...F.tr], bevel: 0.0015 }), ...(e ? [] : [[0, 1], [PI, 1]].map(([a]) => T(G(S.box(0.055, h + 0.0004, 0.0012, 'black', { r: 0 })), [Math.cos(a) * 0.067, y, 0])))])), [0, 0, 0]);
  const lune = ty([...arc(0, 0, 0.0945, 8, 172, e ? 10 : 26), ...arc(0, 0, 0.055, 172, 8, e ? 10 : 26)], 0.0065, 'zinc', { trous: e ? [] : t8.slice(0, 4).map(([x, z]) => [x, z, 0.0103]) });
  const yc = [K.brides[2] + tb / 2 + 0.0033, K.brides[0] - tb / 2 - 0.0033], q = (x, z) => { const c = Math.cos(PHASE), s = Math.sin(PHASE); return [x * c - z * s, x * s + z * c]; };
  p.n('1', yc.flatMap((y) => [0, PI].map((a) => rot(T(G(lune.clone()), [0, y, 0], [0, a, 0])))), (i) => [0, i < 2 ? 0.16 : -0.16, 0]);
  const bo = yc.flatMap((y, i) => t8.map(([x, z]) => { const [a, b] = q(x, z), s = i ? 1 : -1; return [[a, y - s * 0.0033, b], [0, s, 0]]; })), Lg = 0.0065 + tb + h;
  p.b('5', '7', bo, 0.01905, 0.1143, 0.3);
  p.n('7', bo.map(([c, d]) => rondelle([c[0], c[1] + d[1] * Lg, c[2]], d, 0.01905, e)), (i) => [0, bo[i][1][1] * 0.07, 0]);
  p.n('8', bo.map(([c, d]) => ecrou([c[0], c[1] + d[1] * (Lg + 0.0025), c[2]], d, 0.01905)), (i) => [0, bo[i][1][1] * 0.11, 0]);
  // entretoises en V, deux par étoile, du côté des écrous
  const V2 = (m) => { const c = [], b0 = rad(15 + 30 * m), dd = rad(30); const w = 0.0125, P = [[0.17, -1], [0.108, 0], [0.17, 1]].map(([r, k]) => [Math.cos(b0 + (k * dd) / 2 * 1.0) * r, Math.sin(b0 + (k * dd) / 2) * r]); const ang = [Math.atan2(P[0][1] - P[1][1], P[0][0] - P[1][0]), Math.atan2(P[2][1] - P[1][1], P[2][0] - P[1][0])]; const at = (q2, a, k) => [q2[0] - Math.sin(a) * w * k, q2[1] + Math.cos(a) * w * k]; c.push(at(P[1], ang[0], -1), at(P[0], ang[0], -1), at(P[0], ang[0], 1), at(P[1], (ang[0] + ang[1]) / 2, 0).map((v, i) => v + (i ? Math.sin(b0) : Math.cos(b0)) * 0.03), at(P[2], ang[1], -1), at(P[2], ang[1], 1), at(P[1], ang[1], 1)); return { c, P }; };
  const ent = [[yB + h / 2, 1], [yH - h / 2, -1]].flatMap(([y, s]) => [2, 8].map((m) => ({ y, s, ...V2(m) })));
  p.n('2', ent.map((x) => rot(ty(conge(x.c.map((c) => [...c, 0.008]), 0, 4), 0.0065, 'zinc', { y: x.y + x.s * 0.0033 }))), (i) => [0, ent[i].s * 0.17, 0]);
  p.b('4', '6', ent.flatMap((x) => [x.P[0], x.P[2]].map(([a, b]) => { const w = q(a, b); return [[w[0], x.y + x.s * 0.0065, w[1]], [0, -x.s, 0]]; })), 0.0127, 0.0318, 0.24);
  return { view: { dir: [1, 0.6, 0.6], prises: {} } };
}

/** Capteur M30 sous capot. Origine : centre de la face sensible, corps vers −Y, câble en bas. Coupe A-A : 11,13 px/mm (filet M30). */
export function P112(api, o = {}) {
  const p = poseur(api, o), e = p.e, n = e ? 16 : 40, L = (l, m, s) => S.lathe(l.map(([r, y]) => [r, -y]).reverse(), m, { seg: s || n });
  p('2', L([[0, 0], [0.0185, 0], [0.02, 0.0015], [0.02, 0.0205], [0.0152, 0.0205], [0.0152, 0.003], [0, 0.003]], 'plastic'), [0, 0.06, 0]);
  p('1', L([[0.0148, 0.0206], [0.0209, 0.0206], [0.0219, 0.0216], [0.0219, 0.0824], [0.0209, 0.0834], [0.013, 0.0834], [0.016, 0.081], [0.016, 0.046], [0.0148, 0.044], [0.0148, 0.0206]], M.noir), [0, 0, 0]);
  if (!e) {
    p('4', T(S.torus(0.0165, 0.0014, M.joint, { axis: 'y' }), [0, -0.0215, 0]), [0, 0.035, 0]);
    const f = [[0, 0.0032], [0.0137, 0.0032], [0.0137, 0.013], [0.015, 0.0142]]; for (let i = 0; i < 14; i++) f.push([0.015, 0.0145 + i * 0.002], [0.0141, 0.0155 + i * 0.002]); f.push([0.0137, 0.0438], [0.0137, 0.053], [0.0055, 0.0535], [0.0055, 0.058], [0, 0.058]);
    p('5', L(f, 'brass'), [0.07, 0, 0]);
  }
  p('3', [L([[0, 0.0815], [0.014, 0.0815], [0.014, 0.0895], [0.0045, 0.0896], [0.0045, 0.1033], [0, 0.1033]], M.bobine)], [0, -0.05, 0]);
  p('6', [L([[0, 0.0585], [0.0072, 0.0585], [0.0074, 0.068], [0.0074, 0.069], [0.004, 0.07], [0, 0.07]], M.bobine, 20), tuyau([[0, -0.07, 0], [0, -0.113, 0], [0.0, -0.1155, -0.012], [0.004, -0.098, -0.0145]], 0.0025, M.bobine, { rc: 0.006, radial: 10 })], [0, -0.1, 0]);
  return { view: { dir: [1, 0.5, 0.8], prises: { cable: prise([0.004, -0.098, -0.0145], [0, 1, 0]) } } };
}

/** Vérin Ø3 po x 6 1/8 po. Origine : axe de l'œil de fond ; +X vers la tige ; axes des yeux selon Y ; orifices vers −Z. Coupe : 3,19 px/mm. */
export const V122 = { L0: 0.3374, course: 0.1556 };
export function P122(api, { sortie = 0.02, bouchons = true, ...o } = {}) {
  const p = poseur(api, o), e = p.e, n = e ? 22 : 56, d = sortie, xe = V122.L0 + d, X = (l, m = R) => tourne(l, m, 'x', undefined, n), prises = {};
  const oeil = (x, r, w, s) => tole('y', [...arc(x, 0, r, s > 0 ? 90 : 270, s > 0 ? 270 : 450, e ? 10 : 24), [x + s * w, s > 0 ? -r : r], [x + s * w, s > 0 ? r : -r]], 0, 0.027, s > 0 ? R : 'steel', [[x, 0, 0.0204]]);
  const c = [oeil(0, 0.0345, 0.036, 1), X([[0, 0.0348], [0.0443, 0.0348], [0.0443, 0.0385], [0.0405, 0.0425], [0.0443, 0.0475], [0.0443, 0.2868], [0.038, 0.2868], ...(e ? [[0, 0.2868]] : [[0.038, 0.0476], [0, 0.0476]])])];
  for (const [nom, x] of [['fond', 0.0618], ['tige', 0.2518]]) {
    c.push(T(S.lathe([[0.011, 0.04], [0.011, 0.0592], [0.0102, 0.0602], [0.0068, 0.0602], [0.0064, 0.0585], [0, 0.0585]], R, { seg: e ? 12 : 28 }), [x, 0, 0], [-PI / 2, 0, 0]));
    if (!e) c.push(T(G(S.weldRing(0.0118, 0.005, R)), [x, 0, -0.0438], [PI / 2, 0, 0]));
    prises[nom] = prise([x, 0, -0.0602], [0, 0, -1]);
  }
  p('4', c);
  p('6', [X([[0.0159, 0.2465], [0.036, 0.2465], [0.0375, 0.262], [0.0375, 0.2805], [0.0443, 0.287], [0.0443, 0.291], [0.043, 0.2928], [0.0159, 0.2928], [0.0159, 0.2465]], 'steel'), ...(e ? [] : [-1, 1].map((s) => S.cyl(0.004, 0.0008, 'black', { axis: 'x', seg: 14, pos: [0.293, 0, s * 0.03] })))], [0.12, 0, 0]);
  p('7', [X([[0, e ? 0.28 : 0.048], [0.0111, e ? 0.28 : 0.048], ...(e ? [] : [[0.0111, 0.091], [0.0157, 0.0925]]), [0.0157, 0.2928 + d], [0.0095, 0.2955 + d], [0.0095, 0.2995 + d], [0, 0.2995 + d]], 'chrome'), oeil(xe, 0.0286, 0.038, -1)], [0.28, 0, 0]);
  [[0, 0], [xe, 0.28]].forEach(([x, dx], i) => {
    p('2', T(G(bague(0.0203, 0.0165, -0.0095, 0.0095, 'darkSteel', 'y', [0, 0, 0], n), tourne([[0.0128, -0.0142], [0.0148, -0.0142], [0.0172, 0], [0.0148, 0.0142], [0.0128, 0.0142], [0.0128, -0.0142]], 'steel', 'y', undefined, n)), [x, 0, 0]), [dx, 0.07, 0], i);
    if (!e) p('3', T(G(circlip(0.0204, 0.0035, 0, 0.0013)), [x, 0.0112, 0]), [dx, 0.12, 0], i);
  });
  if (bouchons && !e) p.n('8', [0.0618, 0.2518].map((x) => ori([T(S.nut(0.0142, 0.0055, 'zinc'), [0, 0.003, 0]), S.cyl(0.0056, 0.011, 'zinc', { seg: 18, pos: [0, -0.0055, 0] })], [x, 0, -0.0602], [0, 0, -1])), [0, 0, -0.07]);
  if (!e) {
    p('5', X([[0.011, 0.0635], [0.026, 0.0635], [0.026, 0.069], [0.0374, 0.0635], [0.0374, 0.09], [0.011, 0.09], [0.011, 0.0635]], 'steel'), [0.02, 0, 0.16]);
    p('1', T(S.nut(0.0333, 0.0222, 'zinc', { axis: 'x' }), [0.0605, 0, 0]), [-0.03, 0, 0.16]);
    p('9', [[0.0125, 0.0015], [0.0368, 0.0024], [0.0372, 0.0018], [0.0185, 0.0024], [0.0185, 0.0018], [0.0355, 0.0026]].map(([r, t], i) => T(torique(r, t, 0, i % 2 ? M.joint : M.jointVert), [0.07 + i * 0.026, 0, 0], [0, 0, PI / 2])), [0, -0.15, 0]);
  }
  return { view: { dir: [0.75, 0.6, -0.9], prises, longueur: xe } };
}
