// P290 : siège du conducteur. Origine : milieu des deux supports, au plancher ; le conducteur regarde la gauche (-Z).
// Bâti face à +X, puis tourné. Vinyle noir à coussins cousus (photo U116), ceinture à enrouleur, manche de conduite.
import { S, G, T, P, PI, fondre, tole, conge, pliage, cylE, bague, collecte, cond, THREE, mat, bloc, repere, pose } from './base.js';
import { M } from '../outils.js';
/** Coussin galbé : pavé à bords ronds, dessus bombé. */
function coussin(L, W, H, r, seg, bombe = 0.012, creux = 0) {
  const g = new THREE.BoxGeometry(L, H, W, seg, Math.max(3, seg >> 1), seg).toNonIndexed(), p = g.attributes.position, v = new THREE.Vector3(), q = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i); q.set(THREE.MathUtils.clamp(v.x, -L / 2 + r, L / 2 - r), THREE.MathUtils.clamp(v.y, -H / 2 + r, H / 2 - r), THREE.MathUtils.clamp(v.z, -W / 2 + r, W / 2 - r));
    const d = v.clone().sub(q); if (d.lengthSq() > 1e-12) d.normalize().multiplyScalar(r); q.add(d);
    if (q.y > 0) { const a = 1 - (2 * q.x / L) ** 2, b = 1 - (2 * q.z / W) ** 2; q.y += bombe * a * b; if (creux) q.y += creux * Math.min(1, Math.max(0, (Math.abs(2 * q.z / W) - 0.62) / 0.2)) * Math.max(0, a); }
    p.setXYZ(i, q.x, q.y, q.z);
  }
  return new THREE.Mesh(S.creaseNormals ? S.creaseNormals(g, 1.1) || g : (g.computeVertexNormals(), g), vinyle());
}
const vinyle = () => { const m = mat('rubber'); if (!vinyle.m) { vinyle.m = m.clone(); vinyle.m.name = 'vinyleNoir'; vinyle.m.color.set(0x1f2022); vinyle.m.roughness = 0.46; if (m.onBeforeCompile) { vinyle.m.onBeforeCompile = m.onBeforeCompile; vinyle.m.customProgramCacheKey = m.customProgramCacheKey; } } return vinyle.m; };

export function P290(api, { ensemble: e = false } = {}) {
  const c = collecte(api, e), sg = e ? 4 : 16, n = e ? 2 : 5;
  const Hb = 0.15, W = 0.42;
  // 3 : deux supports en tôle pliée, longs, ouverts vers l'intérieur
  for (const s of [-1, 1]) {
    const o = T(G(S.extrude(pliage([[s * 0.075, 0.004], [0, 0.004], [0, Hb - 0.004], [s * 0.075, Hb - 0.004]], 0.0079, 0.014), 0.4, 'rougeMRI')), [0.0, 0, s * W / 2], [0, PI / 2, 0]);
    c.mets('3', cond(fondre(T(G(o), [0, 0, 0]))), [s * 0.12, 0, 0]);
  }
  // 5, 7 : vis de 1/2 po au plancher ; 4, 6, 8 : vis de 5/16 po de l'embase du siège
  const zi = 0.0;
  void zi;
  for (const x of [-0.16, 0.16]) for (const s of [-1, 1]) {
    const z = s * (W / 2 - 0.048);
    const y0 = 0.008;
    c.mets('5', cond(S.bolt(0.0127, e ? 0 : 0.032, 'zinc', { pos: [x, y0 + 0.0025, z] })), [0, 0.12, 0]);
    if (!e) c.mets('7', cond(S.washer(0.0135, 0.0067, 0.0025, 'zinc', { pos: [x, y0 + 0.00125, z] })), [0, 0.06, 0]);
    const z2 = s * 0.168, y2 = Hb + 0.0085;
    c.mets('4', cond(S.bolt(0.0079, e ? 0 : 0.032, 'zinc', { pos: [x * 0.95, y2 + 0.002, z2] })), [0, 0.22, 0]);
    if (!e) { for (const y of [y2, Hb - 0.0098]) c.mets('6', cond(S.washer(0.0088, 0.0042, 0.002, 'zinc', { pos: [x * 0.95, y + 0.001, z2] })), [0, y > Hb ? 0.19 : 0.05, 0]); c.mets('8', cond(S.nut(0.0127, 0.0068, 'zinc', { pos: [x * 0.95, Hb - 0.0135, z2] })), [0, 0.02, 0]); }
  }
  // 1 : siège : embase à glissières, suspension en ciseaux, assise, dossier, appuie-tête, accoudoirs, ceinture
  const g = G(), A = (...o) => g.add(...o.flat(9)), N = 'black', ya = Hb + 0.078;
  for (const s of [-1, 1]) {
    A(bloc(-0.2, 0.2, Hb, Hb + 0.0085, s * 0.168 - 0.016, s * 0.168 + 0.016, N, 0.002), bloc(-0.21, 0.21, Hb + 0.0085, Hb + 0.03, s * 0.14 - 0.012, s * 0.14 + 0.012, N, 0.002), bloc(-0.21, 0.23, ya - 0.022, ya - 0.004, s * 0.14 - 0.012, s * 0.14 + 0.012, N, 0.002));
    for (const k of [-1, 1]) A(S.rod([-0.15 * k, Hb + 0.028, s * (0.12 - 0.006 * k)], [0.15 * k, ya - 0.018, s * (0.12 - 0.006 * k)], 0.0075, N, 8));
  }
  for (const x of [-0.205, 0.205]) A(bloc(x - 0.012, x + 0.012, Hb + 0.002, Hb + 0.024, -0.15, 0.15, N, 0.002));
  A(S.tube([[0.2, ya - 0.012, -0.1], [0.275, ya - 0.012, -0.1], [0.285, ya - 0.012, -0.085], [0.285, ya - 0.012, 0.085], [0.275, ya - 0.012, 0.1], [0.2, ya - 0.012, 0.1]], 0.006, 'zinc', { seg: e ? 12 : 40, tension: 0.2 }));
  A(bloc(-0.24, 0.255, ya - 0.004, ya + 0.02, -0.225, 0.225, M.polymere, 0.008));
  A(T(coussin(0.5, 0.46, 0.105, 0.04, sg, 0.006, 0.026), [0.012, ya + 0.068, 0], [0, 0, 0.05]));
  const yt = ya + 0.122, inc = (x) => (x - 0.012) * 0.05;
  const case_ = (x0, x1, z0, z1, y, r = 0.012) => T(coussin(x1 - x0, z1 - z0, 0.02, 0.009, e ? 2 : 6, 0.004), [(x0 + x1) / 2, y, (z0 + z1) / 2], [0, 0, 0.05]);
  for (const s of [-1, 1]) A(case_(-0.095, 0.015, s > 0 ? 0.012 : -0.128, s > 0 ? 0.128 : -0.012, yt + inc(-0.04) + 0.002), case_(-0.21, -0.11, s > 0 ? 0.012 : -0.128, s > 0 ? 0.128 : -0.012, yt + inc(-0.16)));
  A(case_(0.03, 0.108, -0.135, 0.135, yt + inc(0.07) + 0.002), case_(0.125, 0.2, -0.135, 0.135, yt + inc(0.16)));
  // dossier incliné de 12 degrés, coque arrière, quatre coussins, appuie-tête
  const d = G(), B = (...o) => d.add(...o.flat(9));
  B(T(coussin(0.5, 0.43, 0.1, 0.042, sg, 0.004, 0.024), [0, 0.25, 0], [0, 0, -PI / 2]), T(coussin(0.47, 0.41, 0.03, 0.012, e ? 4 : 10, 0), [-0.058, 0.245, 0], [0, 0, PI / 2]));
  for (const s of [-1, 1]) for (const [y0, y1] of [[0.13, 0.245], [0.262, 0.385]]) B(T(coussin(y1 - y0, 0.118, 0.02, 0.009, e ? 2 : 6, 0.004), [0.054, (y0 + y1) / 2, s * 0.069], [0, 0, -PI / 2]));
  B(T(coussin(0.18, 0.33, 0.105, 0.04, sg, 0.012), [-0.004, 0.595, 0], [0, 0, -PI / 2 - 0.06]));
  for (const s of [-1, 1]) B(S.rod([-0.02, 0.45, s * 0.07], [-0.02, 0.53, s * 0.07], 0.006, 'chrome', 10));
  const dos = P(d, [-0.175, yt - 0.055, 0], [0, 0, 0.1]); A(dos);
  // articulations, accoudoirs, molette de réglage, enrouleur et boucle de ceinture
  for (const s of [-1, 1]) {
    A(T(S.cyl(0.05, 0.028, N, { axis: 'z', seg: e ? 14 : 28 }), [-0.215, yt - 0.03, s * 0.232]), T(S.cyl(0.03, 0.02, M.polymere, { axis: 'z', seg: 18 }), [-0.215, yt - 0.03, s * 0.25]));
    A(tole('z', conge([[-0.25, yt - 0.03], [-0.19, yt - 0.03], [-0.22, yt + 0.2, 0.02], [-0.27, yt + 0.2, 0.02]], 0.01, n), s * 0.232, 0.008, N), T(S.cyl(0.02, 0.05, N, { axis: 'z', seg: 14 }), [-0.24, yt + 0.185, s * 0.245]));
    A(T(coussin(0.27, 0.062, 0.05, 0.016, e ? 4 : 8, 0.003), [-0.13, yt + 0.19, s * 0.283]), tole('z', conge([[-0.262, yt + 0.16], [-0.215, yt + 0.16], [-0.1, yt + 0.17], [-0.262, yt + 0.21]], 0.004, 2), s * 0.253, 0.006, N));
  }
  A(T(S.cyl(0.034, 0.03, M.polymere, { axis: 'z', seg: 20 }), [-0.285, yt + 0.27, -0.215]));
  A(T(S.box(0.075, 0.09, 0.04, M.polymere, { r: 0.01 }), [-0.17, yt - 0.02, -0.268], [0, 0, 0.3]), T(S.box(0.045, 0.022, 0.05, 'zinc', { r: 0.003 }), [-0.17, yt + 0.028, -0.268]));
  A(T(S.box(0.05, 0.085, 0.024, M.polymere, { r: 0.007 }), [-0.13, yt + 0.02, 0.262], [0, 0, 0.45]), T(S.box(0.02, 0.012, 0.022, 'red', { r: 0.003 }), [-0.111, yt + 0.06, 0.262], [0, 0, 0.45]));
  // sangle : de l'enrouleur, sur l'assise, à la boucle
  const sangle = [[-0.15, yt + 0.045, -0.262], [-0.105, yt + 0.06, -0.2], [-0.085, yt + 0.034, -0.12], [-0.08, yt + 0.022, 0], [-0.085, yt + 0.034, 0.12], [-0.105, yt + 0.062, 0.2], [-0.108, yt + 0.068, 0.252]];
  A(ruban(sangle, 0.046, 0.0022, e ? 14 : 40));
  api.part('1', cond(fondre(g)), [0, 0.35, 0]);
  // 2 : support du manche, à gauche... du siège : tôle pliée montant de la glissière, platine, manche à deux axes
  const j = G(), K = (...o) => j.add(...o.flat(9)), xj = 0.236, zj = -0.305, yj = yt + 0.085;
  K(tole('z', conge([[xj - 0.13, yj - 0.12], [xj - 0.055, yj - 0.2], [xj + 0.0, Hb + 0.05], [xj + 0.06, Hb + 0.05], [xj + 0.055, yj - 0.004], [xj - 0.1, yj - 0.004]].reverse(), 0.012, n), zj + 0.062, 0.0064, 'rougeMRI', [[xj - 0.075, yj - 0.045, 0.012], [xj - 0.06, yj - 0.09, 0.012]]));
  K(bloc(xj - 0.05, xj + 0.055, yj - 0.007, yj, zj - 0.055, zj + 0.064, 'rougeMRI', 0.002), bloc(xj + 0.0, xj + 0.06, Hb + 0.04, Hb + 0.047, -0.24, -0.15, 'rougeMRI', 0.002));
  K(tole('y', conge([[xj - 0.048, zj - 0.05], [xj + 0.052, zj - 0.05], [xj + 0.052, zj + 0.05], [xj - 0.048, zj + 0.05]], 0.008, 3), yj + 0.003, 0.005, 'black', []), cylE('y', yj - 0.085, yj - 0.006, 0.037, xj, zj, 'black', 24));
  K(S.lathe([[0, 0], [0.03, 0], [0.031, 0.008], [0.026, 0.015], [0.0275, 0.021], [0.021, 0.028], [0.0225, 0.034], [0.0135, 0.044], [0.011, 0.07], [0.014, 0.082], [0.021, 0.09], [0.0235, 0.112], [0.021, 0.128], [0.012, 0.134], [0, 0.135]], M.polymere, { seg: e ? 12 : 28, pos: [xj, yj + 0.0055, zj] }));
  K(S.cyl(0.008, 0.005, 'red', { pos: [xj, yj + 0.142, zj], seg: 14 }));
  if (!e) for (const a of [-0.04, 0.044]) for (const b of [-0.042, 0.042]) K(S.bolt(0.005, 0, 'zinc', { head: 'socket', pos: [xj + a, yj + 0.0055, zj + b] }));
  api.part('2', cond(fondre(j)), [-0.3, 0.1, 0]);
  c.fin();
  return { view: { dir: [0.85, 0.5, -0.8], prises: {} } };
}
/** Sangle plate le long d'une ligne. */
function ruban(pts, w, t, n) {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), P3 = [], I = [];
  for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n), u = c.getTangentAt(i / n), x = new THREE.Vector3(1, 0, 0).addScaledVector(u, -u.x).normalize(), y = new THREE.Vector3().crossVectors(u, x); if (y.y < 0) y.negate(); for (const [a, b] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) P3.push(...p.clone().addScaledVector(x, (a * w) / 2).addScaledVector(y, (b * t) / 2).toArray()); if (i) for (let k = 0; k < 4; k++) { const a = (i - 1) * 4 + k, b = (i - 1) * 4 + ((k + 1) % 4); I.push(a, a + 4, b, b, a + 4, b + 4); } }
  let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P3, 3)); g.setIndex(I); g = g.toNonIndexed(); g.computeVertexNormals();
  const h = g.clone(), q = h.attributes.position.array; for (let i = 0; i < q.length; i += 9) for (let k = 0; k < 3; k++) { const s = q[i + 3 + k]; q[i + 3 + k] = q[i + 6 + k]; q[i + 6 + k] = s; } h.computeVertexNormals();
  return G(new THREE.Mesh(g, mat('plastic')), new THREE.Mesh(h, mat('plastic')));
}
void [bague, repere, pose];
