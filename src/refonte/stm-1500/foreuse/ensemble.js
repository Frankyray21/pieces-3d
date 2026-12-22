// P010 : foreuse complète FBRA-002-100AS. P002 : STM-1500 (foreuse, console, groupe hydraulique) prête à forer à 45°.
// Tous les sous-assemblages sont construits dans le repère de P010 : ils se posent ici sans déplacement.
import { THREE, k, gr, boyau, poser } from './outils.js';
import { PIV, jambe, attelage } from './traineau.js';
import { piedMonte } from './mat.js';
import { boutsMoteur } from './tete.js';

const TREUIL = [1172, 57, 0];   // coin avant bas du bâti du treuil, entre les patins
/** Point (mm) porté par le support une fois celui-ci basculé de `incl` degrés autour de l'axe avant du traîneau. */
export const tourne = ([x, y, z = 0], incl) => { const a = (incl * Math.PI) / 180, X = x - PIV[0], Y = y - PIV[1]; return [PIV[0] + X * Math.cos(a) - Y * Math.sin(a), PIV[1] + X * Math.sin(a) + Y * Math.cos(a), z]; };

export const foreuse = (api, { incl = 0 } = {}) => {
  const a = (incl * Math.PI) / 180;
  // Ensemble basculant : on tourne chaque pièce avec le support.
  const T = (o) => { if (!incl) return o; const p = new THREE.Group(), q = new THREE.Group(); q.add(o); q.position.set(-PIV[0] * k, -PIV[1] * k, 0); p.add(q); p.rotation.z = a; p.position.set(PIV[0] * k, PIV[1] * k, 0); return p; };
  const e = (x, y, z) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
  const t = (ref, o, ex, op) => api.part(ref, T(o), e(...ex), op);
  api.part('1', api.sub('P011', { cales: true }), [0, -0.35, 0]);
  api.part('4', gr([api.sub('P042')], TREUIL), [0.9, 0, 0]);
  t('5', api.sub('P012'), [0, 0, 0]);
  t('2', api.sub('P013', { partie: 'poutre' }), [0, 0.45, 0]);
  t('10', api.sub('P013', { partie: 'rallonge' }), [0.75, 0.45, 0]);
  t('3', piedMonte(), [-0.55, 0.2, 0]);
  t('15', api.sub('P014'), [-0.35, 0.45, 0]);
  t('16', api.sub('P032', { enPlace: true }), [-0.75, 0.75, 0]);
  t('11', api.sub('P018'), [0, 0.8, 0]);
  t('9', api.sub('P048', { enPlace: true }), [0, 1.25, 0]);
  t('20', api.sub('P029', { enPlace: true }), [0.5, 1.25, 0]);
  t('17', api.sub('P021'), [0.35, 0.2, 0.55]);
  t('12', api.sub('P019', { qui: 'relevage', A: [-432, 683], B: [1480, 682] }), [0.35, 0.1, 0.75]);
  t('19', api.sub('P023'), [0, 0.6, -0.6]);
  const B = incl ? tourne([-328, 575], incl) : [-328, 575];
  for (const s of [-1, 1]) api.part('18', api.sub('P019', { qui: 'bascule', A: [0, 168], B: [B[0], B[1]], z: s * 465, retourne: s < 0 }), [0, 0, s * 0.5], { noLabel: s < 0 });
  if (incl) {
    // Page 1.01, 45° vers le bas : attelage amovible sous la poutre, jambes jusqu'aux oreilles arrière du traîneau.
    const H = [1872, 690], w = tourne(H, incl), L = Math.hypot(w[0] - 550, w[1] - 452), an = (Math.atan2(w[1] - 452, w[0] - 550) * 180) / Math.PI;
    const att = new THREE.Group();
    attelage(collecteur(api, att), (o) => gr([o], [...H, 0]));
    api.part('13', T(att), e(0.4, -0.2, 0));
    for (const s of [-1, 1]) { const j = new THREE.Group(); jambe(collecteur(api, j), (o) => gr([o], [550, 452, s * 247], [0, 0, an]), L); api.part('14', j, [0.3, 0, s * 0.4], { noLabel: s < 0 }); }
  }
  return { view: { dir: incl ? [-0.35, 0.4, -1] : [-0.55, 0.42, 1] } };
};
/** Fait passer un sous-ensemble entier pour une seule pièce : `part` ajoute au groupe donné. */
const collecteur = (api, g) => ({ ...api, S: api.S, part: (_, o) => { g.add(o); return o; }, add: (o) => { g.add(o); return o; } });

// ------------------------------------------------------------------ P002
const INCL = 45;
const POSE = { console: [[1.0, 0, -3.25], Math.PI], groupe: [[3.9, 0, -4.75], (-155 * Math.PI) / 180] };
const DEFAUT = {
  G_PRESSION: [0.3, 0.42, -0.46], G_DRAIN: [0.24, 0.42, -0.46], INCL_A: [0.18, 0.42, -0.46], G_RETOUR: [0.1, 0.42, -0.46], ROT_A: [0.02, 0.42, -0.46], ROT_B: [-0.12, 0.42, -0.46], INCL_B: [-0.18, 0.42, -0.46],
  AVANCE_A: [-0.24, 0.42, -0.46], AVANCE_B: [-0.3, 0.42, -0.46], WATER_PUMP: [-0.05, 0.78, -0.44], WIRE_LINE: [-0.21, 0.78, -0.44], PRESSION_3: [-0.29, 0.78, -0.44],
};
export const ensemble = (api) => {
  const F = api.sub('P010', { incl: INCL, quality: 0.7 });
  api.part('1', F, [0, 0, 0.6], { labelAt: [0.4, 2.2, 0] });
  const pose = (id, [p, ry]) => { const o = api.sub(id); o.position.set(...p); o.rotation.y = ry; const an = o.userData.view?.anchors || {}, m = new THREE.Matrix4().makeRotationY(ry).setPosition(...p); return { o, m, an: (n) => { const x = an[n] || (DEFAUT[n] && { p: DEFAUT[n], d: [0, 0, -1] }) || { p: [1.28, 0.5, 0], d: [1, 0, 0] }; return { p: new THREE.Vector3(...x.p).applyMatrix4(m).toArray(), d: new THREE.Vector3(...x.d).transformDirection(m).toArray(), r: x.r || 0.0125 }; } }; };
  const G = pose('P068', POSE.groupe), C = pose('P078', POSE.console);
  api.part('2', G.o, [0.9, 0, -0.6]);
  api.part('3', C.o, [0, 0, -0.5]);
  // Orifices nommés de la foreuse, lus sur les raccords modélisés.
  F.updateMatrixWorld(true);
  const pr = [];
  F.traverse((o) => { const q = o.userData.prise; if (q) pr.push({ nom: q.nom, p: new THREE.Vector3(...q.p).applyMatrix4(o.matrixWorld).toArray(), d: new THREE.Vector3(...q.d).transformDirection(o.matrixWorld).toArray() }); });
  const orif = (nom, cote = 0) => pr.find((q) => q.nom === nom && (!cote || Math.sign(q.p[2]) === cote));
  const monde = ([x, y, z]) => new THREE.Vector3(...tourne([x, y, z], INCL)).multiplyScalar(k).toArray(), dirM = ([x, y, z]) => { const a = (INCL * Math.PI) / 180; return [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]; };
  const rot = boutsMoteur().map((o) => ({ p: monde(o.p), d: dirM(o.d) }));
  // Obstacles (m) : patins, console, bâti du treuil.
  const BO = [[-0.408, -0.197, 0, 0.13, -0.33, 0.33], [0.197, 0.413, 0, 0.13, -0.33, 0.33], [-0.72, 1.98, 0, 0.158, -0.435, -0.318], [-0.72, 1.98, 0, 0.158, 0.318, 0.435], [0.62, 1.4, 0, 1.45, -3.67, -2.83], [0.65, 1.105, 0.157, 0.21, -0.435, -0.36], [1.18, 1.25, 0.157, 0.24, -0.435, -0.32], [-0.54, -0.42, 0.158, 0.6, -0.44, -0.33], [0.42, 0.54, 0.158, 0.6, -0.44, -0.33], [1.17, 1.98, 0.05, 0.225, -0.39, -0.3]];
  // Obstacles basculés avec le support : support, poutre et table, mandrin, transmission.
  const BI = [[0.36, 0.62, 0.5, 0.74, -0.52, 0.52], [-0.9, 0.72, 0.62, 0.8, -0.36, 0.36], [-0.95, 2.0, 0.74, 1.09, -0.41, 0.36], [0.02, 0.44, 1.05, 1.39, -0.16, 0.16], [-0.25, 0.55, 1.0, 1.5, -0.6, -0.17]].map((b) => ({ b, c: PIV.map((v) => v * k), a: (INCL * Math.PI) / 180 }));
  const av = (o, n) => o.p.map((c, i) => c + o.d[i] * n);
  /** Boyau lourd posé d'un orifice à l'autre en passant par les points donnés. */
  const mene = (A, B, via, r, mou = 1.03, boites = BO) => { const l = pas(r); api.add(boyauM(poser([A.p, av(A, 0.14), ...via, av(B, 0.14), B.p], r, { d0: A.d, d1: B.d, sol: true, boites, mou, pas: l }), r)); };
  const pas = (r) => Math.max(0.045, r * 2.6);
  // Groupe → console : trois boyaux côte à côte, une grande courbe au sol derrière la console.
  [['PRESSION', 'G_PRESSION', 0], ['RETOUR', 'G_RETOUR', 1], ['DRAIN', 'G_DRAIN', 2]].forEach(([a, c, i]) => {
    const A = G.an(a), B = C.an(c), e = i * 0.075;
    mene(A, B, [[2.55 - e, 0.03, -4.12 + e], [2.05 - e, 0.03, -3.7 + e], [1.9 - e, 0.03, -2.95 + e], [1.65 - e, 0.03, -2.3 + e], [1.22 - e * 0.4, 0.03, -2.06 + e], [B.p[0] + 0.04, 0.05, -2.33 + e]], B.r);
  });
  // Console → tête : le faisceau file au sol, monte le long de la foreuse avec une boucle de service.
  const mandrin = orif('MANDRIN');
  const haut = [[monde([1080, 1400, -590]), monde([1080, 1150, -680])], [monde([1090, 1420, -300]), monde([1120, 1150, -500])], [monde([500, 1450, -50]), monde([800, 1480, -130]), monde([1010, 1420, -330]), monde([1020, 1150, -490])]];
  [['ROT_A', rot[0], 0], ['ROT_B', rot[1], 1], ['PRESSION_3', mandrin, 2]].forEach(([n, B, i]) => {
    const A = C.an(n), e = i * 0.07;
    mene(A, B, [[A.p[0] - 0.02, 0.04, -2.46 + e], [1.05 - e, 0.03, -1.99], [1.3 - e, 0.03, -1.48], [1.15 - e, 0.04, -1.01 + e * 0.5], [0.78 - e, 0.12, -0.86 + e * 0.5], ...haut[i].reverse()], A.r, 1.04, [...BO, ...BI, [-0.36, 0.1, 0, 0.62, -0.62, -0.38]]);
  });
  // Console → sélecteurs DF10 du traîneau (avance) et bloc du vérin de bascule.
  [['AVANCE_A', orif('DF-1_1_-1'), 0], ['AVANCE_B', orif('DF-1_0_-1'), 1], ['INCL_A', orif('INCL_A', -1), 2], ['INCL_B', orif('INCL_B', -1), 3]].forEach(([n, B, i]) => {
    if (!B) return;
    const A = C.an(n), e = i * 0.06;
    mene(A, B, [[A.p[0] - 0.1, 0.03, -2.48 + e], [0.48 - e, 0.03, -2.03], [0.42 - e, 0.03, -1.52], [0.0 - e, 0.03, -1.01], [B.p[0] + (i > 1 ? -0.1 : 0), 0.19, -0.42]], A.r);
  });
  // Console → moteur du treuil.
  { const A = C.an('WIRE_LINE'), B = orif('TREUIL_A'); mene(A, B, [[A.p[0] + 0.06, 0.03, -2.43], [1.35, 0.03, -1.86], [1.35, 0.03, -1.14], [1.12, 0.05, -0.65], [1.08, 0.2, -0.36], [1.12, 0.1, -0.05], [1.3, 0.42, 0.15]], A.r); }
  // Sélecteurs → vérin d'avance, par-dessous la poutre.
  [['DF-1_P', 'AVANCE_A', 0], ['DF1_P', 'AVANCE_B', 1]].forEach(([a, b, i]) => { const A = orif(a), B = orif(b); if (A && B) mene(A, B, [[0.05, 0.12, A.p[2]], [0.5 + i * 0.05, 0.25, -0.2 + i * 0.3], ...(i ? [monde([330, 520, -60]), monde([300, 660, -90])] : [[B.p[0] + 0.1, B.p[1] - 0.6, -0.25]])], 0.0165, 1.02, i ? [...BO, { ...BI[0], b: [-0.17, 0.19, 0.3, 0.64, -0.3, 0.3] }] : BO); });
  return { view: { dir: [-0.35, 0.5, -1] } };
};
const boyauM = (pts, r, mat = 'hose') => boyau(pts.map((p) => p.map((c) => c / k)), r / k, mat);
