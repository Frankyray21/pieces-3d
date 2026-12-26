// Tuyauterie du pont avant : aspirations P350 et P380, collecteurs P364 (pression) et P366 (retour), filtres P368, eau et huile
// du refroidisseur P392. Origines et prises : RELEVE.md.
import { formes, mode, S, G, T, V, PI, fondre, tuyau, poser, pose, axes, prise, prisesDe, repere, nez, J, te, boutTe, orifice, PF, lot, boulon, rond, long, racc } from './base.js';
import { brideFendue, collet, collierT, cannelure, hexa, cylY, maleJic, vers } from '../annexes-tvk/pieces.js';
import { std as POMPAGE } from '../annexes-tvk/index.js';
import { P228 } from './appui.js';
const d2 = Math.SQRT1_2;
/** Brides fendues code 61 : [grand entraxe, petit entraxe, rayon du col, rayon du collet]. */
const B61 = { 40: [0.0889, 0.0508, 0.0318, 0.0425], 32: [0.0778, 0.0429, 0.0255, 0.036] };
/** Collier posé sur le boyau d'aspiration (rayon intérieur r), axe d, boulon vers s. */
const collier = (r, p, d, s) => pose(G(collierT(r)), repere(p, d, s));
const manchon = (r, L) => S.lathe([[r * 0.9, 0], [r + 0.0045, 0], [r + 0.0045, L], [r * 0.9, L]], 'rubber', { seg: 30 });

// ------------------------------------------------------------ P350 : origine au centre de l'embase haute, sorties vers +X
export function P350(api) {
  const { part } = api, pr = {}, X = [1, 0, 0], bas = [0, -0.1095, 0];
  const un = (ref, refc, b, rb, p, s, y0, L, nom, i) => {
    const [A, B, rc, P] = B61[40], M = repere(p, X, s);
    part(ref, pose(G(fondre(collet(rc, P), rb < rc ? S.lathe([[rc * 0.86, 0.034], [rc, 0.034], [rb * 0.96, 0.05], [rb * 0.96, y0], [rb * 0.84, y0], [rb * 0.84, 0.05], [rc * 0.86, 0.034]], 'zinc', { seg: 30 }) : null, cannelure(rb, y0, y0 + L))), M), [0.2, 0, 0]);
    part('5', pose(G(fondre(brideFendue(rc + 0.0012, A, B, mode.leger ? { L: 0.001 } : {}))), M), [0.1, 0, 0], { noLabel: i > 0 });
    part(refc, collier(rb + 0.0052, V(p).add(V([y0 + L * 0.55, 0, 0])).toArray(), X, i ? [0, 0, 1] : [0, 1, 0]), [0.32, 0, 0]);
    pr[nom] = { ...prise([p[0] + y0 + L, p[1], p[2]], X), male: true, r: rb };
    pr[`${nom}_embase`] = prise(p, [-1, 0, 0]);
  };
  un('4', '2', 40, 0.0262, [0, 0, 0], [0, 0, 1], 0.052, 0.05, 'aspiration_haut', 0);
  un('1', '3', 40, 0.0326, bas, [0, 1, 0], 0.034, 0.055, 'aspiration_bas', 1);
  return { view: { dir: [1, 0.5, 0.9], prises: pr } };
}

// ------------------------------------------------------------ P380 : même origine que P376 (axe des pompes, bride de la pompe de 100 cm³)
export function P380(api, opts = {}) {
  const { part } = api, pr = {}, e = !!opts.ensemble, Z = [0, 0, 1];
  const coude = (ref, refb, refc, k, p, h, L, nom) => {
    const [A, B, rc, P] = B61[k], o = V(p), q = (x, z) => [o.x + x, o.y, o.z + z];
    part(ref, fondre(pose(G(collet(rc, P)), repere(p, Z, [0, 1, 0])), tuyau([q(0, 0.03), q(0, h), q(-L + 0.05, h)], rc, 'zinc', { rc: rc * 1.75, radial: e ? 16 : 28 }), pose(G(cannelure(rc * 1.03, 0, 0.055)), repere(q(-L + 0.055, h), [-1, 0, 0], [0, 1, 0]))), [0, 0, 0.2]);
    part(refb, pose(G(fondre(brideFendue(rc + 0.0012, A, B, mode.leger ? { L: 0.001 } : {}))), repere(p, Z, [0, 1, 0])), [0, 0, 0.1]);
    part(refc, collier(rc * 1.03 + 0.0052, q(-L + 0.022, h), [-1, 0, 0], [0, -1, 0]), [-0.1, 0, 0.2]);
    pr[nom] = { ...prise(q(-L, h), [-1, 0, 0]), male: true, r: rc };
  };
  // la planche montre les deux pompes pour situer les raccords : reprises de P334 quand la feuille est vue seule
  if (!e) { const g = fondre(Object.values(formes(POMPAGE.P334, api, { ensemble: true }, ['1', '2']).o).flat()); g.position.x -= 0.2; api.add(g); }
  coude('1', '9', '4', 40, [0.26, 0, 0.098], 0.105, 0.16, 'aspiration_100'); coude('2', '8', '3', 32, [0.527, 0, 0.09], 0.088, 0.135, 'aspiration_74');
  racc(api, '7', pr, 'drain_100', 12, 16, [0.11, 0.106, 0], [0, 1, 0], [-1, 0, 0], [0, 0.12, 0], { angle: 90 });
  racc(api, '6', pr, 'drain_74', 10, 12, [0.417, 0.09, 0], [0, 1, 0], [-1, 0, 0], [0, 0.12, 0], { angle: 90 });
  [[[0.17, -0.156, 0], 'ls_100'], [[0.442, -0.142, 0], 'ls_74']].forEach(([p, n], i) => racc(api, '5', pr, n, 4, 6, p, [0, -1, 0], [0, 0, -1], [0, -0.1, 0], { angle: 90, k: { noLabel: i > 0 } }));
  return { view: { dir: [-0.8, 0.55, 1], prises: pr } };
}

// ------------------------------------------------------------ P364 et P366 : bloc CP000407 de 2 1/2 × 2 1/2 × 5 1/2 po, long selon Z
const W = 0.0635, L = 0.1397, C = W / 2, A = 0.0345;
/** Bouchon à six pans creux et tête mince (FA01280). */
const creux = (b) => { const r = J[b]; return S.lathe([[0, -r * 0.6], [r * 0.95, -r * 0.6], [r * 0.95, 0], [r * 1.42, 0], [r * 1.42, r * 0.28], [r * 1.3, r * 0.42], [r * 0.62, r * 0.42], [r * 0.62, -r * 0.3], [0, -r * 0.3]], 'zinc', { seg: 22 }); };
const FACE = { bout_m: [[0, C, -L / 2], [0, 0, -1]], bout_p: [[0, C, L / 2], [0, 0, 1]], av_m: [[C, C, -A], [1, 0, 0]], av_p: [[C, C, A], [1, 0, 0]], ar_m: [[-C, C, -A], [-1, 0, 0]], ar_p: [[-C, C, A], [-1, 0, 0]], haut_m: [[0, W, -A], [0, 1, 0]], haut_p: [[0, W, A], [0, 1, 0]] };
/** l : { orifice: [ref, nom, a, b, angle, sortie] } ou { orifice: [ref, a] } (bouchon). */
function collecteur(api, opts, l, vis) {
  const { part } = api, pr = {}, e = !!opts.ensemble, vu = {};
  part('1', fondre(T(S.box(W, W, L, 'castAlu', { r: 0.0025 }), [0, C, 0]), e ? null : Object.entries(FACE).map(([n, [p, d]]) => PF(orifice(J[n[0] === 'b' ? 16 : 12]), p, d))), [0, 0, 0]);
  for (const [n, q] of Object.entries(l)) {
    const [p, d] = FACE[n], k = { noLabel: !!vu[q[0]] }, ec = d.map((v) => v * 0.12); vu[q[0]] = 1;
    if (q.length === 2) part(q[0], PF(creux(q[1]), p, d), ec, k); else racc(api, q[0], pr, q[1], q[2], q[3], p, d, q[5], ec, { angle: q[4], k });
  }
  const b = [-0.0215, 0.0215].map((x) => [[x, W + 0.0018, 0], [0, 1, 0]]);
  lot(api, vis[0], b, boulon(0.00635, 0.0762, e), [0, 0.2, 0], { e }); lot(api, vis[1], long(b, -0.0018), rond(0.00635, 0.0018, 0.9), [0, 0.15, 0], { e, fin: true });
  return { view: { dir: [1, 0.8, 1], prises: pr } };
}
export const P364 = (api, o = {}) => collecteur(api, o, { bout_m: ['2', 'P_arrivee', 16, 16, 45, [0, -1, 0]], av_m: ['3', 'P_8', 12, 8, 90, [0, 0, -1]], ar_m: ['5', 'P_12', 12, 12, 0, null], haut_p: ['4', 'P_haut', 16, 12, 90, [-1, 0, 0]], haut_m: ['6', 12], ar_p: ['6', 12], av_p: ['6', 12], bout_p: ['7', 16] }, ['8', '9']);
export const P366 = (api, o = {}) => collecteur(api, o, { bout_p: ['4', 'T_depart', 16, 16, 90, [0, 1, 0]], bout_m: ['8', 16], av_m: ['6', 'T_6', 12, 6, 0, null], av_p: ['3', 'T_8', 12, 8, 90, [0, 0, 1]], ar_m: ['5', 'T_12a', 12, 12, 0, null], ar_p: ['5', 'T_12b', 12, 12, 0, null], haut_p: ['2', 'T_haut', 12, 12, 90, [-1, 0, 0]], haut_m: ['7', 12] }, ['9', '10']);

// ------------------------------------------------------------ P368 : deux filtres Argo pendus dans leurs étriers (pièce 7 de P228)
// Origine : au milieu des deux axes, à la hauteur des boulons ; filtre avant (+X) à entrée +Z, filtre arrière à entrée -Z.
export function P368(api, opts = {}) {
  const { part } = api, e = !!opts.ensemble, pr = {}, D = 0.1155, bas = [0, -1, 0], P = {};
  [[-D, 0, 'ar'], [D, PI, 'av']].forEach(([x, a, n], i) => {
    const s = a ? 1 : -1, o = poser(api, 'P264', [x + s * 0.082, -0.012, 0], [0, a, 0], opts);
    // second jeu de bossages : le filtre est pris des deux côtés par l'étrier
    part('1', G(o, fondre([-1, 1].map((q) => [S.cyl(0.0125, 0.045, 'blackCast', { axis: 'x', seg: 18, pos: [x - s * 0.0595, 0, q * 0.03] }), S.cyl(0.0055, 0.001, 'black', { axis: 'x', seg: 12, pos: [x - s * 0.0822, 0, q * 0.03] })]))), [0, -0.2, 0], { noLabel: i > 0 });
    P[n] = prisesDe(o);
  });
  const c = (ref, q, b, k, nom) => racc(api, ref, pr, nom, 20, b, P[q].p?.toArray?.() ?? P[q].toArray(), [0, 0, 0], bas); void c;
  const pose6 = (ref, q, b, nom, k) => racc(api, ref, pr, nom, 20, b, q.p.toArray(), q.d.toArray(), bas, q.d.clone().multiplyScalar(0.12).toArray(), { angle: 90, k });
  pose6('6', P.ar.entree, 16, 'entree_ar'); pose6('6', P.av.entree, 16, 'entree_av', { noLabel: true });
  const s1 = pose6('6', P.ar.sortie, 16, null, { noLabel: true }), s2 = pose6('5', P.av.sortie, 12, null);
  const mt = (ref, q, a, noms) => { const M = repere(q.p.clone().addScaledVector(q.d, -J[a] * 1.1), q.d, [1, 0, 0]), b = boutTe(a); part(ref, pose(te(a), M), [0, -0.12, q.d.y * 0 + (a === 16 ? 0.12 : -0.12)]); const n = [nez(M, b.droit, [0, 1, 0]), nez(M, b.cote, [1, 0, 0])]; noms.forEach((x, i) => { if (x) pr[x] = { ...n[i], taille: a }; }); return n; };
  const [t4] = mt('4', s1, 16, [null, 'sortie_ar']); mt('3', s2, 12, ['sortie_av', 'sortie_av2']);
  { // réducteur 2 (1 → 3/4) au bout du té arrière
    const r = J[16], q = J[12], M = repere(t4.p.clone().addScaledVector(t4.d, -r * 1.1), t4.d);
    part('2', pose(G(fondre(hexa(r * 2.45, 0, r * 1.7), cylY(q * 1.05, r * 1.6, r * 1.9, 'zinc'), maleJic(q, r * 1.8))), M), [0, -0.24, 0.12]);
    pr.sortie_ar_12 = { ...nez(M, [0, r * 1.8 + q * 1.95, 0], [0, 1, 0]), taille: 12 };
  }
  const b = [-1, 1].flatMap((f) => [-1, 1].map((s) => [-0.03, 0.03].map((z) => [[f * D + s * (0.082 + 0.0078 + 0.0032), 0, z], [s, 0, 0]]))), inn = [...b[1], ...b[2]], ext = [...b[0], ...b[3]];
  // côté de l'étrier où la place manque : vis de 1,00 po ; côtés extérieurs : 1,25 po
  lot(api, '7', inn, boulon(0.0111, 0.025, e), 0.09, { e }); lot(api, '8', ext, boulon(0.0111, 0.032, e), 0.12, { e });
  lot(api, '9', long([...inn, ...ext], -0.0032), rond(0.0111, 0.0032, 0.9), 0.07, { e, fin: true });
  return { view: { dir: [1, 0.55, 1], prises: pr } };
}

// ------------------------------------------------------------ P392 : origine sur l'axe du refroidisseur, face des deux orifices d'eau (+X)
export const O392 = [1.555, 1.113, -0.323];
export function P392(api, opts = {}) {
  const { part } = api, e = !!opts.ensemble, pr = {}, r = J[16], seg = e ? 20 : 36, z1 = 0.0325, X = [1, 0, 0], Z = [0, 0, 1], N = 'zinc';
  // refroidisseur montré en référence sur la planche (pièce 3 de P228), quand la feuille est vue seule
  if (!e) { const g = G(formes(P228, api, { ensemble: true }, ['3']).o['3']); g.position.set(-O392[0], -O392[1], -O392[2]); api.add(g); }
  // ---- huile : bagues 2 → 1 po et coudes
  [[-0.121, [-d2, 0, -d2], 'huile_av'], [-0.327, [0, 0, 1], 'huile_ar']].forEach(([x, s, n], i) => {
    part('10', T(fondre(S.cyl(0.0295, 0.012, N, { seg, pos: [0, 0.0, 0] }), S.nut(0.067, 0.018, N, { pos: [0, 0.013, 0] }), S.ring(0.0235, r * 1.02, 0.003, N, { seg: 26, pos: [0, 0.0232, 0] })), [x, 0.1, 0]), [0, 0.1, 0], { noLabel: i > 0 });
    racc(api, '4', pr, n, 16, 16, [x, 0.1235, 0], [0, 1, 0], s, [0, 0.2, 0], { angle: 90, k: { noLabel: i > 0 } });
  });
  // ---- té NPT : mâle à l'origine vers -Y, femelle droite en y = l, femelle de côté vers +X à la cote b
  const w = 0.0385, h0 = 0.042, l0 = 0.08, b0 = 0.038;
  const teN = () => fondre(S.cyl(r * 0.98, 0.022, N, { seg: 22, pos: [0, 0.008, 0] }), S.nut(0.036, 0.008, N, { pos: [0, 0.016, 0] }), T(S.box(w, 0.05, w, N, { r: 0.006 }), [0, h0, 0]), S.lathe([[r, 0.055], [0.0205, 0.055], [0.0225, 0.062], [0.0225, l0], [r, l0], [r, 0.066], [0, 0.066]], N, { seg: 26 }),
    pose(G(S.lathe([[r, 0.015], [0.0205, 0.015], [0.0225, 0.022], [0.0225, b0], [r, b0], [r, 0.026], [0, 0.026]], N, { seg: 26 })), repere([0, h0, 0], [1, 0, 0])));
  // ---- eau : té de façade, coude réduit et son réducteur, nez de l'autre orifice
  part('11', pose(G(teN()), repere([0, 0, z1], X, Z)), [0.12, 0, 0]);
  const q5 = racc(api, '5', pr, null, 16, 8, [l0, 0, z1], X, [0, -1, 0], [0.26, 0, 0], { angle: 90 });
  { const a = J[8], b = J[6], M = repere(q5.p.clone().addScaledVector(q5.d, -a * 1.1), q5.d); part('2', pose(G(fondre(hexa(a * 2.45, 0, a * 2.2), cylY(b * 1.05, a * 2.1, a * 2.5, N), maleJic(b, a * 2.4))), M), [0.26, -0.12, 0]); pr.eau_6 = { ...nez(M, [0, a * 2.4 + b * 1.95, 0], [0, 1, 0]), taille: 6 }; }
  racc(api, '6', pr, 'eau_sortie', 16, 16, [0, 0, -z1], X, null, [0.14, 0, -0.03]);
  // ---- 8 adaptateur à écrou tournant, 3 coude tournant, puis 6, régulateur 1, té, 6 et 9, 7 vers l'arrière à côté du refroidisseur
  const z8 = z1 + b0, m8 = 0.034, zr = 0.166, xr = -0.106;
  const M8 = repere([h0, 0, z8], Z); part('8', pose(G(fondre(S.cyl(r * 0.98, 0.012, N, { seg: 20, pos: [0, -0.002, 0] }), hexa(0.038, 0.002, 0.014), S.cyl(r * 0.95, 0.008, N, { seg: 18, pos: [0, 0.016, 0] }), hexa(0.041, 0.018, m8 + 0.004))), M8), [0.12, 0, 0.14]);
  const zc = zr - z8 - m8; // du bout de l'écrou à l'axe du coude
  part('3', pose(G(fondre(maleJic(r, -0.012), cylY(r * 1.02, 0.006, zc - 0.012, N), T(S.box(r * 1.95, r * 1.95, r * 1.95, N, { r: 0.005 }), [0, zc, 0]), vers([0, zc, 0], [1, 0, 0], cylY(r * 1.0, 0.012, 0.024, N), hexa(0.041, 0.022, 0.044)))), repere([h0, 0, z8 + m8], Z, [-1, 0, 0])), [0.12, 0, 0.26]);
  const xf = xr + 0.052; // face d'entrée du régulateur
  part('6', pose(G(fondre(S.cyl(r * 0.98, 0.012, N, { seg: 20, pos: [0, -0.002, 0] }), hexa(0.038, 0.003, 0.016), cylY(r * 1.03, 0.015, 0.02, N), maleJic(r, 0.019))), repere([xf, 0, zr], X)), [0.02, 0, 0.2], { noLabel: true });
  part('1', T(fondre(
    S.lathe([[0, -0.034], [0.02, -0.034], [0.026, -0.03], [0.03, -0.018], [0.03, 0.018], [0.04, 0.026], [0.055, 0.03], [0.057, 0.034], [0.057, 0.043], [0.055, 0.046], [0.043, 0.05], [0.038, 0.056], [0.028, 0.102], [0.024, 0.114], [0.02, 0.118], [0, 0.118]], 'brass', { seg }),
    S.lathe([[r, 0.03], [0.0255, 0.03], [0.0255, 0.052], [r, 0.052], [r, 0.04], [0, 0.04]], 'brass', { axis: 'x', seg: 8 }), S.cyl(0.022, 0.07, 'brass', { axis: 'x', seg: 24, pos: [0, 0, 0] }),
    // raccord union de sortie, vis de réglage et contre-écrou, boulons du chapeau
    S.nut(0.056, 0.02, 'brass', { axis: 'x', pos: [-0.05, 0, 0] }), S.cyl(0.021, 0.02, 'brass', { axis: 'x', seg: 24, pos: [-0.062, 0, 0] }), S.nut(0.04, 0.008, 'brass', { axis: 'x', pos: [-0.072, 0, 0] }),
    S.cyl(0.0055, 0.03, N, { seg: 12, pos: [0, 0.13, 0] }), S.nut(0.0175, 0.008, N, { pos: [0, 0.122, 0] }), S.nut(0.013, 0.01, N, { pos: [0, 0.148, 0] }),
    // tamis en Y dessous
    S.cyl(0.019, 0.012, 'brass', { seg: 22, pos: [0, -0.038, 0] }), S.nut(0.026, 0.01, 'brass', { pos: [0, -0.048, 0] }),
    e ? null : S.boltSet(Array.from({ length: 6 }, (_, i) => { const a = (i * PI) / 3 + 0.3; return [Math.cos(a) * 0.049, 0.046, Math.sin(a) * 0.049]; }), 0.0065, 0.002, N, { washer: false })), [xr, 0, zr]), [-0.05, 0.05, 0.22]);
  const xt = xr - 0.076;
  part('11', pose(G(teN()), repere([xt, 0, zr], [-1, 0, 0], [0, 1, 0])), [-0.16, 0, 0.22], { noLabel: true });
  racc(api, '6', pr, 'eau_arriere', 16, 16, [xt - l0, 0, zr], [-1, 0, 0], null, [-0.28, 0, 0.22], { k: { noLabel: true } });
  // 9 coude de rue : mâle dans la branche du té, femelle vers +Z ; 7 adaptateur 1 → 1/2
  part('9', pose(G(fondre(S.cyl(r * 0.98, 0.016, N, { seg: 20, pos: [0, 0.004, 0] }), S.cyl(r * 1.12, 0.024, N, { seg: 20, pos: [0, 0.018, 0] }), T(S.box(w, w, w, N, { r: 0.009 }), [0, 0.042, 0]), pose(G(S.lathe([[r, 0.012], [0.0205, 0.012], [0.0225, 0.02], [0.0225, 0.038], [r, 0.038], [r, 0.026], [0, 0.026]], N, { seg: 26 })), repere([0, 0.042, 0], [1, 0, 0])))), repere([xt - h0, b0, zr], [0, 1, 0], Z)), [-0.16, 0.12, 0.22]);
  racc(api, '7', pr, 'eau_8', 16, 8, [xt - h0, b0 + 0.042, zr + 0.038], Z, null, [-0.16, 0.12, 0.34]);
  void axes;
  return { view: { dir: [1, 0.7, -0.6], prises: pr } };
}
