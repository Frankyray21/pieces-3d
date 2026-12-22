// Moteurs de roue Poclain 1012934 (arrière) et 1012933 (avant), et leurs quatre sections. Axe Z, face d'appui de la bride
// à z = 0, moyeu de roue vers +Z, frein et orifices côté -Z.
import { G, T, C, tz, conge, fondre, repete, geoDe, m4, PI, rad, sous } from '../commun.js';
import { MOTEUR as Q } from './prises.js';
import { S, allege, bossage, tour } from './pieces.js';

const F = () => C.noir;
const cercle = (n, R, ph = 0) => Array.from({ length: n }, (_, i) => { const a = ph + (i * 2 * PI) / n; return [R * Math.cos(a), R * Math.sin(a), a]; });
const Rz = (profil, m, seg = 48) => tour(profil, m, { axis: 'z', seg });

/** Bride du support : cinq trous de chaque côté, flancs plats en haut et en bas (page 98). */
function contourBride() {
  const pts = [];
  for (const [a0, a1] of [[-72, 72], [108, 252]]) for (let a = a0; a <= a1; a += 12) { const r = 0.2045; pts.push([r * Math.cos(rad(a)) * (Math.abs(Math.cos(rad(a))) < 0.4 ? 1.08 : 1), r * Math.sin(rad(a)) * (Math.abs(Math.sin(rad(a))) > 0.9 ? 0.985 : 1)]); }
  return conge(pts, 0.012, 3);
}
/** Support fondu : bride percée et corps lisse légèrement conique. */
const support = () => fondre(
  tz(contourBride(), 0.03, F(), { z: 0.015, trous: [...cercle(10, 0.183).map(([x, y]) => [x, y, 0.0105]), [0, 0, 0.13]], bevel: 0.0015 }),
  Rz([[0.13, 0], [0.13, -0.004], [0.158, -0.004], [0.1605, 0.03], [0.1605, 0.045], [0.157, 0.06], [0.155, 0.12], [0.148, 0.165], [0.136, 0.19], [0.128, 0.198], [0.122, 0.2], [0.119, 0.198], [0.119, 0.142], [0.106, 0.138], [0.106, 0.045], [0.119, 0.04], [0.13, 0]], F(), 38),
  T(S.box(0.05, 0.022, 0.003, 'zinc', { r: 0.001 }), [0, 0.1565, 0.1], [0.02 - PI / 2, 0, 0]),
);
/** Arbre-moyeu : plateau de roue à dix goujons, tourillons et cannelures. */
const arbre = (leger) => fondre(
  Rz([[0, 0.262], [0.004, 0.262], [0.006, 0.2645], [0.012, 0.2645], [0.0135, 0.266], [0.083, 0.266], [0.085, 0.271], [0.088, 0.271], [0.09, 0.262], [0.096, 0.262], [0.148, 0.262], [0.15, 0.26], [0.15, 0.238], [0.148, 0.236], [0.122, 0.234], [0.115, 0.222], [0.115, 0.205], [0.084, 0.2], [0.084, 0.142], [0.066, 0.12], [0.0655, 0.0], [0.055, -0.004], [0.055, -0.008], [0, -0.008]], F(), 38),
  ...(leger ? [] : [T(S.gear(0.046, 0.051, 30, 0.028, 'steel', { axis: 'z' }), [0, 0, -0.021])]),   // cannelures dans le moteur
);
/** Roulement à rouleaux coniques : cuvette, cône, rouleaux, cage. s : sens du cône. */
function roulement(ro, ri, z0, z1, n, s) {
  const zm = (z0 + z1) / 2, w = z1 - z0, rm = (ro + ri) / 2, e = (ro - ri) * 0.5, inc = 0.22 * s;
  const rl = S.cyl(e * 0.42, w * 0.72, 'chrome', { axis: 'z', r2: e * 0.38, seg: 10 });
  const g = [Rz([[ro, z0], [ro, z1], [ro - e * 0.42 - inc * w * 0.25, z1], [ro - e * 0.42 + inc * w * 0.25, z0], [ro, z0]], 'steel', 40), Rz([[ri, z0], [ri, z1], [ri + e * 0.5 - inc * w * 0.3, z1], [ri + e * 0.5 + inc * w * 0.3, z0], [ri, z0]], 'steel', 40)];
  for (const [, , a] of cercle(n, rm)) g.push(T(G(T(rl.clone(), [rm + e * 0.06, 0, zm], [0, -inc * 0.5, 0])), null, [0, 0, a]));
  g.push(Rz([[rm - e * 0.12, z0 + w * 0.05], [rm + e * 0.1, z0 + w * 0.05], [rm + e * 0.1, z0 + w * 0.14], [rm - e * 0.12, z0 + w * 0.14], [rm - e * 0.12, z0 + w * 0.05]], 'brass', 32));
  return fondre(...g);
}
const goujons = () => { const b = fondre(S.cyl(0.0112, 0.118, 'zinc', { axis: 'z', seg: 9 }), T(S.cyl(0.0102, 0.004, 'zinc', { axis: 'z', seg: 9 }), [0, 0, 0.0605])); return fondre(...cercle(10, 0.1185, PI / 2).map(([x, y]) => T(b.clone(), [x, y, 0.28]))); };
const ecrousRoue = () => { const e = fondre(T(S.ring(0.0165, 0.0112, 0.004, 'steel', { axis: 'z', seg: 18 }), [0, 0, 0.281]), tour([[0.0112, 0.283], [0.0145, 0.283], [0.0165, 0.286], [0.0165, 0.301], [0.0145, 0.305], [0.0112, 0.305]], 'steel', { axis: 'z', seg: 6 })); return fondre(...cercle(10, 0.1185, PI / 2).map(([x, y]) => T(e.clone(), [x, y, 0]))); };

/** Came : dix lobes intérieurs, seize trous de vis. */
function came(lobes) {
  const n = 180, trou = Array.from({ length: n }, (_, i) => { const a = (-i / n) * 2 * PI, r = 0.1135 + 0.0065 * Math.cos(lobes * a); return [r * Math.cos(a), r * Math.sin(a)]; });
  return tz(cercle(72, 0.136).map(([x, y]) => [x, y]), 0.064, 'steel', { z: -0.033, trous: [trou, ...cercle(16, 0.1255, PI / 16).map(([x, y]) => [x, y, 0.0052])], bevel: 0.0008 });
}
/** Barillet à dix alésages radiaux et cannelures. */
function barillet(vieux) {
  const g = [Rz([[0.047, -0.062], [0.086, -0.062], [0.094, -0.056], [0.0965, -0.05], [0.0965, -0.016], [0.094, -0.011], [0.086, -0.005], [0.047, -0.005], [0.047, -0.062]], 'steel', 60)];
  for (const [x, y, a] of cercle(10, 0.0945)) g.push(T(S.ring(0.0192, 0.0166, 0.006, 'darkSteel', { axis: 'x', seg: 20 }), [x, y, -0.0325], [0, 0, a]));
  g.push(T(S.ring(0.05, 0.0455, 0.05, 'darkSteel', { axis: 'z', seg: 30 }), [0, 0, -0.0335]));
  for (const [x, y] of cercle(10, 0.067, PI / 10)) g.push(T(S.cyl(0.0045, 0.0012, 'darkSteel', { axis: 'z', seg: 10 }), [x, y, -0.0625]));
  if (vieux) g.push(Rz([[0.074, -0.0628], [0.0765, -0.0628], [0.0765, -0.0605], [0.074, -0.0605]], 'black', 40));
  return fondre(...g);
}
const piston = () => geoDe(T(S.cyl(0.0163, 0.03, 'steel', { axis: 'x', seg: 18 }), [0.078, 0, 0]), T(S.cyl(0.0095, 0.03, 'steel', { axis: 'z', seg: 16 }), [0.1015, 0, 0]), T(S.box(0.014, 0.026, 0.028, 'steel', { r: 0.003 }), [0.0935, 0, 0]));
const segments = () => fondre(...cercle(10, 0.072).map(([x, y, a]) => T(S.ring(0.0167, 0.0155, 0.002, 'black', { axis: 'x', seg: 18 }), [x, y, -0.0325], [0, 0, a])));
function blocCylindres(vieux) {
  return (api, o = {}) => {
    if (o.leger) { api.part('3505', Rz([[0.115, -0.001], [0.136, -0.001], [0.136, -0.066], [0.115, -0.066], [0.115, -0.001]], 'steel', 40)); return {}; }
    api.part('3505', G(came(vieux ? 9 : 11)), [0, 0, 0.16]);
    api.part('3005', barillet(vieux), [0, 0, 0]);
    repete(api, '3010', piston(), 'steel', cercle(10, 0).map(([, , a]) => m4([0, 0, -0.0325], [0, 0, a])), (i) => { const a = (i * 2 * PI) / 10; return [0.07 * Math.cos(a), 0.07 * Math.sin(a), 0]; });
    api.part('9305', segments(), [0, 0, 0.32]);
    return { view: { dir: [0.75, 0.35, -0.85], explode: 0.2 } };
  };
}

/** Carter du frein : tambour lisse, dix vis logées, embase du raccord de desserrage (X). */
const carterFrein = () => fondre(
  Rz([[0.09, -0.235], [0.106, -0.235], [0.1145, -0.229], [0.1165, -0.222], [0.1165, -0.172], [0.113, -0.166], [0.113, -0.155], [0.1165, -0.15], [0.052, -0.15], [0.052, -0.158], [0.0885, -0.162], [0.0885, -0.235]], F(), 56),
  bossage(Q.X, 0.009, 0.014, F()),
  T(S.box(0.045, 0.02, 0.05, F(), { r: 0.006 }), [0, 0.108, -0.192]),
  ...cercle(8, 0.1165, PI / 8).map(([x, y, a]) => T(S.box(0.006, 0.016, 0.05, F(), { r: 0.002 }), [x * 0.985, y * 0.985, -0.196], [0, 0, a])),
);
const arbreFrein = () => fondre(S.cyl(0.03, 0.1, 'steel', { axis: 'z', seg: 24, pos: [0, 0, -0.1] }), T(S.gear(0.0345, 0.039, 26, 0.055, 'steel', { axis: 'z' }), [0, 0, -0.18]), T(S.gear(0.032, 0.036, 24, 0.03, 'steel', { axis: 'z' }), [0, 0, -0.056]));
const disques = () => { const g = []; for (let i = 0; i < 8; i++) g.push(T(S.ring(i % 2 ? 0.083 : 0.078, i % 2 ? 0.045 : 0.0395, 0.0024, i % 2 ? 'steel' : 'darkSteel', { axis: 'z', seg: 30 }), [0, 0, -0.166 - i * 0.0036])); return fondre(...g); };
const fondBrut = () => fondre(Rz([[0, -0.241], [0.06, -0.241], [0.0805, -0.239], [0.0805, -0.2375], [0, -0.2375]], F(), 32), T(S.cyl(0.009, 0.004, 'zinc', { axis: 'z', seg: 6 }), [0, 0, -0.243]));
function frein(api, o = {}) {
  api.part('2005', carterFrein(), [0, 0, 0]);
  const v = geoDe(S.bolt(0.0088, 0.1, 'steel', { axis: 'z', head: 'socket' }));
  repete(api, '2010', v, 'steel', cercle(10, 0.1005, rad(18)).map(([x, y]) => m4([x, y, -0.2345], [PI, 0, 0])), [0, 0, -0.12]);
  if (o.leger) { api.part('9200', fondBrut()); return {}; }
  api.part('2205', arbreFrein(), [0, 0, 0.26]);
  api.part('9210', disques(), [0, 0, 0.12]);
  api.part('2425', G(T(S.ring(0.083, 0.046, 0.0015, 'zinc', { axis: 'z' }), [0, 0, -0.1945])), [0, 0, 0.06]);
  api.part('2305', G(Rz([[0.03, -0.195], [0.082, -0.195], [0.086, -0.199], [0.086, -0.217], [0.083, -0.221], [0.05, -0.221], [0.05, -0.21], [0.03, -0.21], [0.03, -0.195]], 'steel', 40)), [0, 0, -0.1]);
  api.part('2040', G(Rz([[0.04, -0.222], [0.083, -0.2335], [0.083, -0.2365], [0.04, -0.225], [0.04, -0.222]], 'darkSteel', 36)), [0, 0, -0.17]);
  api.part('2080', G(T(S.ring(0.089, 0.081, 0.0025, 'zinc', { axis: 'z' }), [0, 0, -0.2375])), [0, 0, -0.23]);
  for (const s of [-1, 1]) api.part('2950', T(G(S.bolt(0.01, 0.026, 'zinc', { axis: 'z', head: 'socket' })), [s * 0.0965, 0, -0.2355], [PI, 0, 0]), [s * 0.04, 0, -0.27]);
  // Couvercle de fond du frein (repères 2505 et 2520 du dessin, sans ligne dans la liste) : il reste avec la trousse 9200.
  api.part('9200', fondBrut(), [0, 0, -0.33]);
  return { view: { dir: [0.8, 0.4, -0.9], explode: 0.2 } };
}

/** Couvercle de distribution : couronne à seize vis, bloc plat du haut avec les deux orifices à brides, trois bossages. */
const couvercle = () => {
  const pad = conge([[-0.088, 0.07], [0.088, 0.07], [0.088, 0.112], [0.078, 0.118], [-0.078, 0.118], [-0.088, 0.112]], 0.004, 3);
  const lum = (q) => { const g = [T(S.ring(0.0165, 0.0112, 0.0012, 'steel', { seg: 22 }), [q.p.x, q.p.y - 0.0002, q.p.z]), T(S.cyl(0.0113, 0.0014, 'black', { seg: 20 }), [q.p.x, q.p.y - 0.0009, q.p.z])]; return g; };
  return fondre(
    Rz([[0.052, -0.15], [0.112, -0.15], [0.118, -0.143], [0.12, -0.1], [0.127, -0.094], [0.1355, -0.09], [0.1355, -0.069], [0.1345, -0.067], [0.052, -0.067], [0.052, -0.15]], F(), 56),
    tz(pad, 0.08, F(), { z: -0.109, bevel: 0.002 }), ...lum(Q.R), ...lum(Q.L),
    bossage(Q.drain, 0.015, 0.055, F()), bossage(Q.Y, 0.009, 0.05, F()),
    T(S.box(0.05, 0.05, 0.05, F(), { r: 0.012 }), [0.098, 0.075, -0.118], [0, 0, rad(38)]), T(S.box(0.045, 0.045, 0.05, F(), { r: 0.012 }), [-0.098, 0.075, -0.118], [0, 0, rad(-38)]),
    ...[[-0.08, -0.075], [0.08, -0.075]].map(([x, y]) => T(S.box(0.055, 0.05, 0.05, F(), { r: 0.012 }), [x, y, -0.115], [0, 0, rad(x < 0 ? 45 : -45)])),
  );
};
function distribution(api, o = {}) {
  api.part('4005', couvercle(), [0, 0, -0.05]);
  api.part('4010', G(S.cyl(0.0045, 0.03, 'steel', { axis: 'z', seg: 12, pos: [0.125, 0, -0.065] })), [0.06, 0, 0.05]);
  repete(api, '4070', geoDe(S.bolt(0.0092, 0.115, 'steel', { axis: 'z' })), 'steel', cercle(16, 0.1265, PI / 16).map(([x, y]) => m4([x, y, -0.0905], [PI, 0, 0])), [0, 0, -0.2]);
  if (o.leger) return {};
  api.part('4105', G(T(S.torus(0.108, 0.002, 'rubber', { axis: 'z' }), [0, 0, -0.066])), [0, 0, 0.12]);
  api.part('4960', G(T(S.nut(0.02, 0.008, 'zinc', { axis: 'x' }), [0.15, 0, -0.12]), T(S.cyl(0.0125, 0.03, F(), { axis: 'x', seg: 16 }), [0.131, 0, -0.12])), [0.09, 0, 0]);
  api.part('9440', fondre(S.cyl(0.0085, 0.09, 'steel', { axis: 'x', seg: 14, pos: [0, 0, -0.12] }), ...[-0.03, -0.01, 0.012, 0.032].map((x) => T(S.ring(0.0115, 0.006, 0.01, 'steel', { axis: 'x', seg: 16 }), [x, 0, -0.12]))), [0, -0.2, 0]);
  api.part('9420', fondre(...cercle(6, 0.065).map(([x, y]) => S.spring(0.005, 0.0011, 0.02, 5, 'steel', { axis: 'z', pos: [x, y, -0.06], perTurn: 8, radial: 5 }))), [0, 0, 0.2]);
  return { view: { dir: [0.8, 0.45, 0.85], explode: 0.2 } };
}

/** Moteur complet. leger : la vue d'ensemble ne garde que ce qui se voit. */
function moteur(bloc) {
  return (api, o = {}) => {
    const l = { leger: !!o.leger };
    api.part('1', sous(api, bloc, undefined, null, l), [0, 0, 0]);
    api.part('2', sous(api, 'P127', undefined, null, l), [0, 0, 0.22]);
    api.part('3', sous(api, 'P129', undefined, null, l), [0, 0, -0.42]);
    api.part('4', sous(api, 'P131', undefined, null, l), [0, 0, -0.2]);
    api.part('5', ecrousRoue(), [0, 0, 0.36]);
    api.part('6', fondre(T(S.cyl(0.009, 0.05, 'steel', { seg: 16 }), [0, 0.112, -0.048]), T(S.nut(0.024, 0.008, 'zinc'), [0, 0.139, -0.048]), T(S.cyl(0.0078, 0.026, 'black', { seg: 14 }), [0, 0.155, -0.048]), T(S.cyl(0.0065, 0.014, 'black', { seg: 12 }), [0, 0.174, -0.048])), [0, 0.12, 0]);
    api.part('7', fondre(T(S.box(0.05, 0.004, 0.03, 'zinc', { r: 0.003 }), [0, 0.1375, -0.048]), S.boltSet([[0.019, 0.1395, -0.048], [-0.019, 0.1395, -0.048]], 0.005, 0.01, 'zinc')), [0, 0.07, 0]);
    return { view: { dir: [0.75, 0.42, 1], explode: 0.35 } };
  };
}
const sections = {
  P123: moteur('P125'), P133: moteur('P135'),
  P125: blocCylindres(true), P135: blocCylindres(false),
  P127: (api, o = {}) => {
    api.part('1005', support(), [0, 0, -0.14]);
    api.part('1105', arbre(o.leger), [0, 0, 0.14]);
    if (o.leger) { api.part('9150', goujons()); return {}; }
    api.part('1205', roulement(0.119, 0.084, 0.145, 0.191, 24, 1), [0, 0, 0.02]);
    api.part('1305', roulement(0.104, 0.0655, 0.005, 0.045, 22, -1), [0, 0, -0.3]);
    api.part('9150', goujons(), [0, 0, 0.3]);
    return { view: { dir: [0.8, 0.4, 1], explode: 0.2 } };
  },
  P129: frein, P131: distribution,
};
/** leger : true — facettes réduites et sans l'intérieur, pour la machine entière. */
export default Object.fromEntries(Object.entries(sections).map(([k, f]) => [k, (api, o = {}) => allege(!!o.leger, () => f(api, o))]));
