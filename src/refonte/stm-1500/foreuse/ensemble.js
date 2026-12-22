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
const POSE = { console: [[1.0, 0, -3.6], Math.PI], groupe: [[5.0, 0, -5.7], (-155 * Math.PI) / 180] };
const DEFAUT = {
  G_PRESSION: [0.3, 0.42, -0.46], G_DRAIN: [0.24, 0.42, -0.46], INCL_A: [0.18, 0.42, -0.46], G_RETOUR: [0.1, 0.42, -0.46], ROT_A: [0.02, 0.42, -0.46], ROT_B: [-0.12, 0.42, -0.46], INCL_B: [-0.18, 0.42, -0.46],
  AVANCE_A: [-0.24, 0.42, -0.46], AVANCE_B: [-0.3, 0.42, -0.46], WATER_PUMP: [-0.05, 0.78, -0.44], WIRE_LINE: [-0.21, 0.78, -0.44], PRESSION_3: [-0.29, 0.78, -0.44],
};
export const ensemble = (api) => {
  api.part('1', api.sub('P010', { incl: INCL }), [0, 0, 0.6], { labelAt: [0.4, 2.2, 0] });
  const poser3 = (id, [p, ry]) => { const o = api.sub(id); o.position.set(...p); o.rotation.y = ry; const an = o.userData.view?.anchors || {}, m = new THREE.Matrix4().makeRotationY(ry).setPosition(...p); return { o, an: (n) => { const x = an[n]; if (!x) return null; return { p: new THREE.Vector3(...x.p).applyMatrix4(m), d: new THREE.Vector3(...x.d).transformDirection(m), r: x.r }; }, m }; };
  const G = poser3('P068', POSE.groupe), C = poser3('P078', POSE.console);
  api.part('2', G.o, [0.9, 0, -0.6]);
  api.part('3', C.o, [0, 0, -0.5]);
  const bout = (n) => C.an(n) || { p: new THREE.Vector3(...(DEFAUT[n] || [0, 0.5, -0.46])).applyMatrix4(C.m), d: new THREE.Vector3(0, 0, -1).transformDirection(C.m), r: 0.0125 };
  const boutG = (n, y) => G.an(n) || { p: new THREE.Vector3(1.28, y, 0).applyMatrix4(G.m), d: new THREE.Vector3(1, 0, 0).transformDirection(G.m), r: 0.0165 };
  // Obstacles (m) : patins et traverses du traîneau, treuil, console, groupe.
  const BO = [[-0.62, 2.0, 0, 0.16, -0.435, -0.318], [-0.62, 2.0, 0, 0.16, 0.318, 0.435], [0.62, 1.4, 0, 1.45, -4.0, -3.2]];
  // Boyau posé : départ, points de passage au sol, arrivée.
  const v3 = (o) => (Array.isArray(o) ? o : o.toArray());
  const mene = (A, via, B, { mou = 1.03, r = A.r, tours, mat = 'hose' } = {}) => {
    const p0 = v3(A.p), d0 = v3(A.d), p1 = v3(B.p), d1 = v3(B.d), av = (p, d, n) => p.map((c, i) => c + d[i] * n);
    const pts = [p0, av(p0, d0, 0.16), ...via, av(p1, d1, 0.16), p1];
    api.add(boyauM(poser(pts, r, { d0, d1: d1, sol: true, boites: BO, mou, tours }), r, mat));
  };
  // Groupe → console.
  const gc = [['PRESSION', 'G_PRESSION', 0.55, 0], ['RETOUR', 'G_RETOUR', 0.45, 1], ['DRAIN', 'G_DRAIN', 0.6, 2]];
  for (const [ga, ca, y, i] of gc) { const A = boutG(ga, y), B = bout(ca); mene({ ...A, r: B.r }, [[3.3 - i * 0.08, 0.05, -4.75 - i * 0.1], [2.5 - i * 0.05, 0.05, -4.0 + i * 0.1], [1.75, 0.05, -2.75 + i * 0.1], [1.1 + i * 0.05, 0.05, -2.62 + i * 0.09]], B); }
  // Console → foreuse : le faisceau file au sol jusqu'au traîneau.
  const monde = ([x, y, z]) => new THREE.Vector3(...tourne([x, y, z], INCL)).multiplyScalar(k), dirM = ([x, y, z]) => { const a = (INCL * Math.PI) / 180; return new THREE.Vector3(x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z); };
  const rot = boutsMoteur().map((o) => ({ p: monde(o.p), d: dirM(o.d) }));
  // Boucle de service : le long de la foreuse jusqu'à l'aplomb de la tête.
  ['ROT_A', 'ROT_B'].forEach((n, i) => mene(bout(n), [[0.9 - i * 0.07, 0.05, -2.6], [0.4 - i * 0.08, 0.05, -1.75], [0.2 - i * 0.08, 0.05, -1.05], [0.15 - i * 0.06, 0.7, -0.75]], rot[i], { mou: 1.06 }));
  const vanne = (x, z, d) => ({ p: [x, 0.177, z], d: [0, 0, d] });
  [['AVANCE_A', vanne(-0.364, -0.322, -1)], ['AVANCE_B', vanne(-0.296, -0.322, -1)], ['INCL_A', vanne(-0.364, 0.202, -1)], ['INCL_B', vanne(-0.296, 0.202, -1)]].forEach(([n, B], i) => {
    const via = [[0.75 - i * 0.07, 0.05, -2.55], [0.1 - i * 0.06, 0.05, -1.7], [-0.1 - i * 0.05, 0.05, -0.95], [-0.3 - i * 0.03, 0.2, -0.45]];
    if (i > 1) via.push([-0.33, 0.1, -0.2], [-0.33, 0.1, 0.0]);
    mene(bout(n), via, B);
  });
  return { view: { dir: [-0.35, 0.5, -1] } };
};
const boyauM = (pts, r, mat) => boyau(pts.map((p) => p.map((c) => c / k)), r / k, mat);
