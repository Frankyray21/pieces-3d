// P033, P035 et P037 : circuit et réservoir de carburant (pages 8, 10 et 12). Réservoir en travers derrière le radiateur,
// longueur selon Z, remplissage au bout +Z.
import { C, S, G, T, V, PI, tx, ty, tz, bloc, conge, fondre, geoDe, tourne, rr, soud, texte, sous } from '../commun.js';
import { visH, rond, ecrou, serie, collier, cannele, queue, surBout, souple, trace, tube, dresse } from './base.js';

const XC = 0.055;                                    // couvercles décalés du côté moteur (vue de dessus, page 12)
const oblong = (L, l, n = 10) => { const a = L / 2 - l / 2, o = []; for (let i = 0; i <= n; i++) { const t = (PI * i) / n; o.push([(l / 2) * Math.cos(t), a + (l / 2) * Math.sin(t)]); } for (let i = 0; i <= n; i++) { const t = PI + (PI * i) / n; o.push([(l / 2) * Math.cos(t), -a + (l / 2) * Math.sin(t)]); } return o; };

export function P037(api) {
  const { part } = api, R = C.rouge;
  // Cuve : dessous en retrait aux deux bouts, pan coupé du remplissage, joues soudées qui dépassent d'une épaisseur.
  const p = conge([[-0.375, 0.062], [-0.322, 0.062, 0.008], [-0.322, 0, 0.008], [0.322, 0, 0.008], [0.322, 0.062, 0.008], [0.375, 0.062, 0.006], [0.375, 0.268], [0.29, 0.35], [-0.375, 0.35, 0.006]], 0);
  const g = [tx(p, 0.23, R)];
  const joue = conge([[-0.378, 0.059], [-0.325, 0.059, 0.008], [-0.325, -0.004, 0.008], [0.325, -0.004, 0.008], [0.325, 0.059, 0.008], [0.378, 0.059], [0.378, 0.27], [0.292, 0.355], [0.262, 0.356], [0.25, 0.346], [0.235, 0.346], [0.225, 0.356], [-0.225, 0.356], [-0.235, 0.346], [-0.29, 0.346], [-0.3, 0.356], [-0.378, 0.356]], 0);
  for (const s of [-1, 1]) g.push(tx(joue, 0.0045, R, { x: s * 0.1167 }));
  // Bossages des trois orifices du bout, embase du col, bossage de vidange.
  for (const [y, z] of [[0.21, 0.375], [0.105, 0.375], [0.032, 0.322]]) g.push(T(tourne([[0.012, 0], [0.024, 0], [0.024, 0.004], [0.012, 0.004]], R, 'z', undefined, 24), [-0.055, y, z]));
  g.push(visH([-0.055, 0.032, 0.326], [0, 0, 1], 0.0127, 0.01), T(tourne([[0, 0.004], [0.022, 0.004], [0.022, 0], [0, 0]].reverse(), R, 'y', undefined, 20), [0, -0.005, 0]));
  part('1', fondre(...g), [0, 0, 0]);
  const zs = [-0.1, 0.1];
  const trou = [XC, 0];
  // Couvercles oblongs : joint, plaque, bossage et plongeur (coupé en biais au bas).
  serie(api, '3', zs.map((z) => T(ty(oblong(0.156, 0.09), 0.003, 'rubber', { trous: [oblong(0.11, 0.045).reverse()] }), [trou[0], 0.3515, z])), [0, 0.12, 0]);
  serie(api, '2', zs.map((z) => T(fondre(ty(oblong(0.152, 0.086), 0.0062, R, { y: 0.0031 }), T(tourne([[0.012, 0.0062], [0.021, 0.0062], [0.02, 0.016], [0.012, 0.016]], R, 'y', undefined, 22), [0, 0, 0]), T(S.shell(0.0105, 0.0085, 0.31, 'zinc', { seg: 14 }), [0, -0.155, 0])), [trou[0], 0.353, z])), [0, 0.25, 0]);
  const v = zs.flatMap((z) => [...[-1, 0, 1].flatMap((k) => [-1, 1].map((s) => [XC + s * 0.034, z + k * 0.033])), [XC, z - 0.066], [XC, z + 0.066]]);
  serie(api, '7', v.map(([x, z]) => rond([x, 0.3592, z], [0, 1, 0], 0.0072, 0.0018, 0.0042)), [0, 0.32, 0]);
  serie(api, '6', v.map(([x, z]) => visH([x, 0.361, z], [0, 1, 0], 0.0079, 0.019)), [0, 0.38, 0]);
  // Bouchons six-pans 3/4 po : un par couvercle, un à la vidange.
  const b = (p0, d) => dresse(bouchonGeo(), 'zinc', p0, d);
  serie(api, '5', [b([XC, 0.369, -0.1], [0, 1, 0]), b([XC, 0.369, 0.1], [0, 1, 0]), b([0, -0.005, 0], [0, -1, 0])], (i) => [0, i < 2 ? 0.45 : -0.15, 0]);
  // Voyants de niveau vissés dans le bout.
  serie(api, '4', [0.21, 0.105].map((y) => T(G(T(S.nut(0.034, 0.011, 'brass', { axis: 'z' }), [0, 0, 0.0095]), tourne([[0, 0.0135], [0.0095, 0.0135], [0.0095, 0.0145], [0, 0.0145]], 'chrome', 'z', undefined, 20), T(S.torus(0.011, 0.0016, 'brass', { axis: 'z' }), [0, 0, 0.015])), [-0.055, y, 0.375])), [0, 0, 0.12]);
  return { view: { dir: [0.75, 0.55, 0.8] } };
}
let bg; const bouchonGeo = () => (bg ||= geoDe(S.lathe([[0, 0], [0.0165, 0], [0.0165, 0.003], [0, 0.003]], 'zinc', { seg: 18 }), S.lathe([[0, 0.003], [0.0145, 0.003], [0.0155, 0.005], [0.0155, 0.013], [0.0135, 0.0155], [0.005, 0.0155], [0.005, 0.0145], [0, 0.0145]], 'zinc', { seg: 6 })));

/**
 * Pose du réservoir dans le caisson arrière du cadre motorisé (coupe de la page 10, élévation de la page 160) : dessous au
 * fond du caisson, dessus au ras du pont, voyants derrière les deux trous du flanc, col sorti par la lumière du flanc.
 */
export const POSE_RESERVOIR = [0.1, -0.544, -0.347];
const COL = 0.09;                                    // allonge du col, du pan coupé au dehors du flanc
const X0 = -2.67, YT = 1.012, U = [0, Math.SQRT1_2, Math.SQRT1_2];
export function P035(api) {
  const { part } = api, R = C.rouge, N = C.noir;
  // Berceau : deux cornières et deux traverses, quatre oreilles pour les brides.
  const g = [];
  for (const s of [-1, 1]) {
    g.push(T(tz([[0, 0], [0, 0.092], [-s * 0.009, 0.092], [-s * 0.009, 0.01], [-s * 0.062, 0.01], [-s * 0.062, 0]], 0.86, R), [X0 + s * 0.151, 0.948, 0.465]));
    for (const z of [0.245, 0.77]) g.push(tx(conge([[z - 0.036, 1.03], [z + 0.036, 1.03], [z + 0.03, 1.075, 0.026], [z - 0.03, 1.075, 0.026]], 0), 0.012, R, { x: X0 + s * 0.145, trous: [[z, 1.052, 0.0104]] }), soud([[X0 + s * 0.1505, 1.04, z - 0.036], [X0 + s * 0.1505, 1.04, z + 0.036]], 0.006, R));
  }
  for (const z of [0.065, 0.865]) g.push(T(tx([[z - 0.03, 0.958], [z + 0.03, 0.958], [z + 0.03, 0.967], [z - 0.03, 0.967]], 0.285, R), [X0, 0, 0]), bloc(X0 - 0.142, X0 + 0.142, 0.967, 0.995, z - 0.005, z + 0.005, R));
  // Berceaux de la cuve entre les cornières.
  for (const z of [0.245, 0.77]) g.push(bloc(X0 - 0.143, X0 + 0.143, 0.958, 0.9985, z - 0.03, z + 0.03, R));
  part('1', fondre(...g), [0, -0.25, 0]);
  part('2', sous(api, 'P037', [X0, YT, 0.51]), [0, 0, 0]);
  const zb = [0.245, 0.77];
  // Patins : sous la cuve et sous les brides, de part et d'autre.
  serie(api, '5', zb.flatMap((z) => [...[-0.06, 0.06].map((x) => bloc(X0 + x - 0.04, X0 + x + 0.04, 0.9985, 1.0115, z - 0.03, z + 0.03, 'rubber')), ...[-0.055, 0.055].map((x) => bloc(X0 + x - 0.045, X0 + x + 0.045, 1.3675, 1.3745, z - 0.031, z + 0.031, 'rubber'))]), (i) => [0, i % 4 < 2 ? -0.12 : 0.18, 0]);
  // Brides : l'une passe par-dessus la cuve et descend côté cabine (4), l'autre remonte côté moteur (6) ; elles se serrent à mi-hauteur.
  serie(api, '4', zb.map((z) => {
    const l = [[X0 - 0.1275, 1.032], [X0 - 0.1275, 1.378], [X0 + 0.1275, 1.378], [X0 + 0.1275, 1.198], [X0 + 0.168, 1.198]];
    return T(fondre(tz(pli(l, 0.007), 0.05, N), T(S.cyl(0.021, 0.007, N, { axis: 'x', seg: 20 }), [X0 - 0.1275, 1.04, 0])), [0, 0, z]);
  }), [0, 0.3, 0]);
  serie(api, '6', zb.map((z) => T(tz(pli([[X0 + 0.1275, 1.03], [X0 + 0.1275, 1.18], [X0 + 0.168, 1.18]], 0.007), 0.05, N), [0, 0, z])), [0.12, 0, 0]);
  const v16 = zb.flatMap((z) => [-0.0135, 0.0135].map((d) => [X0 + 0.152, z + d]));
  serie(api, '16', v16.map(([x, z]) => visH([x, 1.204, z], [0, 1, 0], 0.0127, 0.051)), [0.12, 0.2, 0]);
  const v14 = [-1, 1].flatMap((s) => [0.13, 0.4, 0.62, 0.8].map((z) => [X0 + s * 0.122, z]));
  serie(api, '14', v14.map(([x, z]) => visH([x, 0.958, z], [0, 1, 0], 0.0127, 0.051)), [0, -0.12, 0]);
  serie(api, '17', [...v14.map(([x, z]) => rond([x, 0.948, z], [0, -1, 0], 0.013, 0.0025, 0.0066)), ...v16.map(([x, z]) => rond([x, 1.1765, z], [0, -1, 0], 0.013, 0.0025, 0.0066))], (i) => (i < 8 ? [0, -0.36, 0] : [0.12, -0.08, 0]));
  serie(api, '15', [...v14.map(([x, z]) => ecrou([x, 0.9455, z], [0, -1, 0], 0.0127)), ...v16.map(([x, z]) => ecrou([x, 1.174, z], [0, -1, 0], 0.0127))], (i) => (i < 8 ? [0, -0.42, 0] : [0.12, -0.12, 0]));
  // Axes 3/4 po horizontaux dans les oreilles (page 10).
  const v11 = [-1, 1].flatMap((s) => zb.map((z) => [s, z]));
  serie(api, '13', v11.map(([s, z]) => rond([X0 + s * 0.151, 1.052, z], [s, 0, 0], 0.0185, 0.0035, 0.0098)), (i) => [v11[i][0] * 0.14, 0, 0]);
  serie(api, '11', v11.map(([s, z]) => visH([X0 + s * 0.1545, 1.052, z], [s, 0, 0], 0.01905, 0.05)), (i) => [v11[i][0] * 0.2, 0, 0]);
  serie(api, '12', v11.map(([s, z]) => ecrou([X0 + s * 0.1235, 1.052, z], [-s, 0, 0], 0.01905)), (i) => [v11[i][0] * 0.04, 0, 0]);
  // Col de remplissage à 45 degrés, soudé sur le pan coupé ; il traverse le flanc du cadre (coupe de la page 10).
  const haut = ([r, s]) => [r, s + COL];
  const O = V([X0 - 0.055, 1.3213, 0.8425]), a = (s) => O.clone().addScaledVector(V(U), s).toArray();
  const lat = (p, m, seg = 32) => { const o = G(S.lathe(p, m, { seg })); o.position.copy(O); o.quaternion.setFromUnitVectors(V([0, 1, 0]), V(U)); return o; };
  part('3', fondre(lat([[0.036, -0.004], [0.043, -0.004], [0.043, 0.004], [0.039, 0.008], [0.039, 0.132 + COL], [0.053, 0.132 + COL], [0.053, 0.14 + COL], [0.036, 0.14 + COL]], R)), [0, 0.1, 0.1]);
  part('9', lat([[0.04, 0.14], [0.049, 0.14], [0.049, 0.1425], [0.04, 0.1425]].map(haut), 'rubber'), [0, 0.16, 0.16]);
  part('8', lat([[0.034, 0.01], [0.035, 0.01], ...[[0.035, 0.1425], [0.053, 0.1425], [0.053, 0.15], [0.043, 0.1505], [0.043, 0.168], [0.034, 0.168]].map(haut)], 'zinc'), [0, 0.22, 0.22]);
  part('7', fondre(lat([[0, 0.158], [0.046, 0.158], [0.0475, 0.161], [0.0475, 0.176], [0.044, 0.18], [0, 0.182]].map(haut), 'zinc'), S.rod(V(a(0.187 + COL)).add(V([-0.052, 0, 0])).toArray(), V(a(0.187 + COL)).add(V([0.052, 0, 0])).toArray(), 0.0045, 'zinc', 10), T(S.box(0.02, 0.012, 0.012, 'zinc'), a(0.184 + COL), [PI / 4, 0, 0])), [0, 0.32, 0.32]);
  // Reniflard 3/8 NPT sur le col.
  const rn = V(a(0.108 + COL)).add(V([-0.0385, 0, 0]));
  part('10', fondre(dresse(S.lathe([[0, 0], [0.008, 0], [0.008, 0.012], [0.0135, 0.013], [0.0135, 0.019], [0.0165, 0.02], [0.0165, 0.038], [0.013, 0.042], [0, 0.043]], 'brass', { seg: 20 }), 'brass', rn, [-0.9, 0.45, 0])), [0.12, 0.1, 0.1]);
  const w = [45, 135, 225, 315].map((d) => { const r = (d * PI) / 180, e1 = V([1, 0, 0]), e2 = V([0, -Math.SQRT1_2, Math.SQRT1_2]); return V(a(0.15 + COL)).addScaledVector(e1, Math.cos(r) * 0.048).addScaledVector(e2, Math.sin(r) * 0.048); });
  serie(api, '19', w.map((p) => rond(p, U, 0.0068, 0.0018, 0.0042)), [0, 0.26, 0.26]);
  serie(api, '18', w.map((p) => visH(p.clone().addScaledVector(V(U), 0.0018), U, 0.0079, 0.019)), [0, 0.3, 0.3]);
  return { view: { dir: [0.75, 0.6, 0.85] } };
}
/** Plat plié : contour fermé d'épaisseur e autour de la ligne l (plis de rayon 8 mm). */
function pli(l, e) {
  const c = [l[0], ...conge([l[0], ...l.slice(1, -1).map((p) => [...p, 0.01]), l[l.length - 1]], 0, 4).slice(1, -1), l[l.length - 1]], a = [], b = [];
  c.forEach((p, i) => { const q = c[Math.max(0, i - 1)], r = c[Math.min(c.length - 1, i + 1)], L = Math.hypot(r[0] - q[0], r[1] - q[1]), n = [(-(r[1] - q[1]) / L) * (e / 2), ((r[0] - q[0]) / L) * (e / 2)]; a.push([p[0] + n[0], p[1] + n[1]]); b.push([p[0] - n[0], p[1] - n[1]]); });
  return [...a, ...b.reverse()];
}

export function P033(api, { machine = false } = {}) {
  const { part } = api, [dx0, dy0, dz0] = POSE_RESERVOIR, xt = X0 + XC + dx0, yt = YT + 0.3845 + dy0;
  // Dans la machine entière, le réservoir est le repère 21 de P028 : il n'est posé qu'une fois.
  if (!machine) part('1', sous(api, 'P035', POSE_RESERVOIR), [-0.5, 0, 0]);
  // Orifices de la cuve : aspiration au couvercle +Z, retour au couvercle -Z ; réduction, mamelon coudé, embout.
  const zA = 0.61 + dz0, zR = 0.41 + dz0;
  const red = (z) => fondre(dresse(S.lathe([[0, -0.008], [0.0155, -0.008], [0.0155, 0], [0.019, 0.001], [0.019, 0.01], [0.0165, 0.012], [0, 0.012]], 'zinc', { seg: 6 }), 'zinc', [xt, yt, z]));
  serie(api, '3', [red(zA), red(zR)], [0, 0.12, 0]);
  const aR = -1.05, cou = (z, a = 0) => { const o = G(fondre(T(S.nut(0.021, 0.008, 'zinc'), [xt, yt + 0.016, z]), tube([[xt, yt + 0.012, z], [xt, yt + 0.036, z], [xt + 0.03, yt + 0.036, z]], 0.0082, 'zinc', { rc: 0.012, radial: 12, bords: [false, false] }), T(S.nut(0.021, 0.008, 'zinc', { axis: 'x' }), [xt + 0.028, yt + 0.036, z]))); o.children[0].position.set(-xt, 0, -z); o.position.set(xt, 0, z); o.rotation.y = a; return G(o); };
  serie(api, '4', [cou(zA), cou(zR, aR)], [0, 0.2, 0]);
  const pA = [xt + 0.032, yt + 0.036, zA], dx = [1, 0, 0], dR = [Math.cos(aR), 0, -Math.sin(aR)], pR = [xt + 0.032 * dR[0], yt + 0.036, zR + 0.032 * dR[2]];
  part('10', cannele(pA, dx, 0.0082), [0.08, 0.2, 0]); part('8', cannele(pR, dR, 0.0082), [0.08, 0.2, 0]);
  // Séparateur d'eau : tête d'aluminium à platine, élément, cuve transparente et robinet de purge.
  const f = [-2.215, 0.45], ys = -0.17;                // boulonné à la retombée intérieure de l'aile droite (z = 0,505)
  part('11', T(fondre(bloc(f[0] - 0.05, f[0] + 0.05, 1.352, 1.396, f[1] - 0.044, f[1] + 0.04, 'castAlu'), T(tz(conge([[-0.055, 1.33], [0.055, 1.33], [0.055, 1.408], [-0.055, 1.408]], 0.008), 0.008, C.noir), [f[0], 0, 0.5]), bloc(f[0] - 0.03, f[0] + 0.03, 1.36, 1.39, f[1] + 0.036, 0.498, 'castAlu'),
    T(tourne([[0, 1.215], [0.041, 1.215], [0.0425, 1.219], [0.0425, 1.346], [0.039, 1.352], [0, 1.352]], 'white', 'y', undefined, 30), [f[0], 0, f[1]]),
    T(tourne([[0, 1.15], [0.006, 1.15], [0.006, 1.162], [0.013, 1.165], [0.034, 1.172], [0.039, 1.185], [0.039, 1.215], [0, 1.215]], 'orange', 'y', undefined, 28), [f[0], 0, f[1]]),
    ...[-0.042, 0.042].flatMap((d) => [visH([f[0] + d, 1.37, 0.496], [0, 0, -1], 0.0095, 0.02), ecrou([f[0] + d, 1.37, 0.511], [0, 0, 1], 0.0095)]), cannele([f[0] - 0.05, 1.378, f[1]], [-1, 0, 0], 0.0082, 'brass'), cannele([f[0] + 0.05, 1.378, f[1]], [1, 0, 0], 0.0082, 'brass')), [0, ys, 0]), [0, 0, 0.25]);
  // Filtre à carburant du moteur : tête boulonnée au bloc, cartouche suspendue (repère 12 de la page 8).
  const h = [-1.89, 0.222];
  part('12', fondre(bloc(h[0] - 0.042, h[0] + 0.042, 1.52, 1.556, h[1] - 0.045, h[1] + 0.04, 'castAlu'), bloc(h[0] - 0.05, h[0] + 0.05, 1.525, 1.6, 0.146, h[1] - 0.04, 'castAlu'),
    T(tourne([[0, 1.372], [0.012, 1.372], [0.012, 1.385], [0.038, 1.39], [0.0405, 1.396], [0.0405, 1.512], [0.037, 1.52], [0, 1.52]], C.noir, 'y', undefined, 30), [h[0], 0, h[1]]), T(tourne([[0, 1.36], [0.005, 1.36], [0.009, 1.366], [0.009, 1.372], [0, 1.372]], 'plastic', 'y', undefined, 12), [h[0], 0, h[1]]),
    visH([h[0] - 0.028, 1.582, 0.182], [0, 0, 1], 0.008, 0.02), visH([h[0] + 0.028, 1.582, 0.182], [0, 0, 1], 0.008, 0.02), cannele([h[0] - 0.02, 1.54, h[1] + 0.04], [0, 0, 1], 0.0082, 'brass')), [0, 0, 0.15]);
  // Raccord de retour sur la culasse, enfoncé dans son bossage.
  const r0 = [-1.94, 1.8, 0.135];
  // Boyaux : 5/8 po de la cuve au séparateur puis au filtre ; retour du moteur à la cuve.
  const rb = 0.0118, A = queue(pA, dx), S1 = queue([f[0] - 0.05, 1.378 + ys, f[1]], [-1, 0, 0]), S2 = queue([f[0] + 0.05, 1.378 + ys, f[1]], [1, 0, 0]), F = queue([h[0] - 0.02, 1.54, h[1] + 0.04], [0, 0, 1]);
  const radiateur = [-2.52, -2.25, 1.1, 1.92, -0.43, 0.427];
  part('2', G(souple(A, S1, rb, { sol: 0.862, mou: 1.02, boites: [radiateur], via: [[-2.42, 0.9, 0.29], [-2.36, 0.96, 0.44], [-2.36, 1.15, 0.462]] }), souple(S2, F, rb, { sol: 1.05, mou: 1.03, via: [[-2.08, 1.24, 0.45], [-1.96, 1.42, 0.43], [-1.91, 1.53, 0.35]] })), [0, 0.1, 0.12]);
  const r1 = [r0[0], r0[1], r0[2] + 0.004], B = queue(r1, [0, 0, 1]), D = queue(pR, dR);
  part('5', G(cannele(r1, [0, 0, 1], 0.0092), trace(B, D, 0.0132, { ref: 'P033/retour', sol: 0.862, mou: 1.01, boites: [radiateur, [-2.22, -1.97, 1.5, 1.79, 0.1, 0.375]], via: [[-1.99, 1.72, 0.37], [-2.15, 1.63, 0.44], [-2.36, 1.48, 0.455], [-2.4, 1.1, 0.45], [-2.44, 0.95, 0.3]] })), [0, 0.25, 0.1]);
  serie(api, '7', [A, S1, S2, F].map((q, i) => collier(surBout(q), q.d, rb + 0.0004, { w: 0.011, a: i })), (i) => [0, i ? 0.1 : 0.2, 0.12]);
  serie(api, '6', [B, D].map((q) => collier(surBout(q), q.d, 0.0136, { w: 0.011, a: 1 })), [0, 0.25, 0.1]);
  return { view: { dir: [0.75, 0.5, 0.95] } };
}
void ty; void rr; void texte;
