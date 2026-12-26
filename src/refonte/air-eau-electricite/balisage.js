// Balisage (P04) : deux trépieds orange, deux bidons de 20 L, banderole DANGER. Aucune photo : formes usuelles.
import { S, THREE, V, M, grp, boite, cyl, tour, toile, ecrire, salir } from './outils.js';

const TR = { H: 1.1, pied: 0.45, r: 0.0127 }, BI = { L: 0.3, H: 0.4, P: 0.18 };
const Y_AN = TR.H - 0.036;   // centre de l'anneau

function trepied(rot) {
  const g = new THREE.Group(), yt = 0.965, o = 'orangePeint';
  // Tête : bague, trois chapes soudées, anneau de tige ronde.
  g.add(tour([[0, yt - 0.03], [0.026, yt - 0.03], [0.028, yt - 0.028], [0.028, yt + 0.038], [0.026, yt + 0.04], [0, yt + 0.04]], o, null, 'y', 36), cyl(0.008, 0.03, o, [0, yt + 0.05, 0]), S.torus(0.03, 0.006, M(o), { axis: 'z', pos: [0, Y_AN, 0] }), S.weldRing(0.009, 0.004, M(o), { pos: [0, yt + 0.04, 0] }));
  const haut = [], bas = [];
  for (let i = 0; i < 3; i++) {
    const a = rot + (i * 2 * Math.PI) / 3, c = Math.cos(a), s = Math.sin(a), h = V([c * 0.05, yt, s * 0.05]), b = V([c * TR.pied, 0.016, s * TR.pied]);
    haut.push(h); bas.push(b);
    const d = b.clone().sub(h).normalize();
    g.add(S.rod(h.clone().addScaledVector(d, -0.012), b.clone().addScaledVector(d, -0.004), TR.r, M(o), 20));
    // Chape : deux joues et boulon de charnière.
    const ch = new THREE.Group();
    for (const k of [-1, 1]) ch.add(boite(0.05, 0.036, 0.004, o, [0.047, 0, k * 0.0152], 0.0015));
    ch.add(S.bolt(0.008, 0.044, M('boulon'), { axis: 'z', washer: true, pos: [0.052, 0, 0.0172] }), S.nut(0.013, 0.0065, M('boulon'), { axis: 'z', pos: [0.052, 0, -0.0205] }));
    ch.position.y = yt; ch.rotation.y = -a; g.add(ch);
    // Patin de caoutchouc, posé à plat.
    const p = grp(tour([[0, 0], [0.0225, 0], [0.024, 0.002], [0.0235, 0.008], [0.019, 0.013], [0.0165, 0.04], [0.0155, 0.043], [0.0128, 0.043], [0, 0.043]], 'noir', null, 'y', 28)); p.position.set(b.x, 0, b.z);
    // Le fourreau suit la patte : léger cisaillement.
    p.children[0].traverse((m) => { if (!m.isMesh) return; m.geometry = m.geometry.clone(); const q = m.geometry.attributes.position; for (let j = 0; j < q.count; j++) { const y = Math.max(0, q.getY(j) - 0.009); q.setX(j, q.getX(j) - (d.x / d.y) * -y); q.setZ(j, q.getZ(j) - (d.z / d.y) * -y); } m.geometry.computeVertexNormals(); });
    g.add(p);
  }
  // Entretoises : tubes aplatis aux bouts, boulonnés sur un collier à mi-hauteur.
  const f = 0.52, mi = haut.map((h, i) => h.clone().lerp(bas[i], f));
  mi.forEach((m, i) => { const n = mi[(i + 1) % 3], d = n.clone().sub(m).normalize(), v = V([m.x, 0, m.z]).normalize(), da = bas[i].clone().sub(haut[i]).normalize();
    const col = tour([[TR.r, -0.012], [TR.r + 0.003, -0.012], [TR.r + 0.003, 0.012], [TR.r, 0.012], [TR.r, -0.012]], o, null, 'y', 24); col.position.copy(m); col.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), da); g.add(col);
    const a = m.clone().addScaledVector(v, -0.017), b = n.clone().addScaledVector(V([n.x, 0, n.z]).normalize(), -0.017);
    g.add(S.rod(a.clone().addScaledVector(d, 0.035), b.clone().addScaledVector(d, -0.035), 0.0065, M(o), 14));
    for (const [e, s] of [[a, 1], [b, -1]]) { const q = boite(0.05, 0.014, 0.0045, o, [0, 0, 0], 0.0018); q.position.copy(e).addScaledVector(d, s * 0.018); q.rotation.y = -Math.atan2(d.z, d.x); g.add(q); }
    g.add(S.rod(m.clone().addScaledVector(v, 0.021), m.clone().addScaledVector(v, -0.03), 0.004, M('boulon'), 6), (() => { const t = S.bolt(0.007, 0.004, M('boulon'), { washer: true }); t.position.copy(m).addScaledVector(v, TR.r + 0.003); t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v); return t; })());
  });
  return g;
}

/** Bidon moulé de 20 L : sections arrondies empilées, panneaux en creux, poignée venue de moulage, bouchon cannelé. */
function bidon() {
  const g = new THREE.Group(), { L, P } = BI, m = M('orangePlast'), ns = 56;
  // [hauteur, retrait] : pied, nervures creuses, épaule bombée.
  const S0 = [[0, 0.02], [0.002, 0.009], [0.007, 0.003], [0.016, 0.0]];
  for (const y of [0.075, 0.15, 0.225]) S0.push([y - 0.009, 0], [y - 0.0045, 0.0035], [y, 0.0045], [y + 0.0045, 0.0035], [y + 0.009, 0]);
  S0.push([0.285, 0], [0.303, 0.0012], [0.318, 0.005], [0.33, 0.012], [0.338, 0.022], [0.3425, 0.036], [0.344, 0.055], [0.345, 0.089]);
  const pos = [], idx = [], v = (y, d, t) => {
    // Superellipse : flancs plats, coins ronds.
    const a = L / 2 - d, b = Math.max(0.0005, P / 2 - d), n = 6.5, c = Math.cos(t), s = Math.sin(t), k = (Math.abs(c) ** n + Math.abs(s) ** n) ** (-1 / n);
    return [a * c * k, y, b * s * k];
  };
  S0.forEach(([y, d]) => { for (let j = 0; j < ns; j++) { const t0 = (j / ns) * 2 * Math.PI, t = t0 - 0.17 * Math.sin(4 * t0); pos.push(...v(y, d, t)); } });
  const nr = S0.length;
  for (let i = 0; i < nr - 1; i++) for (let j = 0; j < ns; j++) { const a = i * ns + j, b = i * ns + ((j + 1) % ns), c = a + ns, d = b + ns; idx.push(a, c, b, b, c, d); }
  const k0 = pos.length / 3; pos.push(0, 0, 0, 0, 0.345, 0); for (let j = 0; j < ns; j++) { idx.push(k0, j, (j + 1) % ns); idx.push(k0 + 1, (nr - 1) * ns + ((j + 1) % ns), (nr - 1) * ns + j); }
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setIndex(idx); geo.computeVertexNormals(); geo.userData.edgeAngle = 80;
  const corps = new THREE.Mesh(geo, m); corps.userData.noEdges = true; g.add(corps);
  // Joint de moule, à mi-épaisseur : filet sur les flancs.
  const joint = S.tube([[-L / 2 + 0.0002, 0.02, 0], [-L / 2 + 0.0002, 0.15, 0], [-L / 2 + 0.0002, 0.285, 0]], 0.0011, m, { seg: 6, radial: 6, ends: 'none' }); g.add(joint); const j2 = joint.clone(); j2.position.x = L - 0.0004; g.add(j2);
  // Poignée : pont ovale au-dessus de l'épaule, pieds évasés.
  const c = new THREE.CatmullRomCurve3([[-0.118, 0.318, 0], [-0.112, 0.35, 0], [-0.1, 0.378, 0], [-0.075, 0.3895, 0], [-0.03, 0.391, 0], [0.012, 0.388, 0], [0.034, 0.373, 0], [0.044, 0.35, 0], [0.05, 0.325, 0]].map(V), false, 'centripetal');
  const p = new THREE.TubeGeometry(c, 60, 0.0105, 18, false), q = p.attributes.position; for (let i = 0; i < q.count; i++) { const f = Math.max(0, (0.366 - q.getY(i)) / 0.045); q.setZ(i, q.getZ(i) * (1.45 + 0.9 * f)); } p.computeVertexNormals(); p.userData.edgeAngle = 80;
  const po = new THREE.Mesh(p, m); po.userData.noEdges = true; g.add(po);
  // Goulot, bague d'inviolabilité, bouchon cannelé.
  const x = 0.098;
  g.add(tour([[0, 0.338], [0.034, 0.338], [0.031, 0.345], [0.027, 0.349], [0.027, 0.356], [0, 0.356]], m, [x, 0, 0], 'y', 36), tour([[0, 0.353], [0.0285, 0.353], [0.0285, 0.358], [0, 0.358]], 'noir', [x, 0, 0], 'y', 36), tour([[0, 0.359], [0.0275, 0.359], [0.0285, 0.3605], [0.0285, 0.3795], [0.0265, 0.382], [0.018, 0.383], [0.017, 0.3815], [0, 0.3815]], 'noir', [x, 0, 0], 'y', 40));
  const st = []; for (let i = 0; i < 30; i++) { const a = (i * Math.PI) / 15, b = S.box(0.0022, 0.0175, 0.0032, M('noir'), { r: 0.0007 }); b.position.set(x + 0.0287 * Math.cos(a), 0.3695, 0.0287 * Math.sin(a)); b.rotation.y = -a; st.push(b); } g.add(S.merged(st, M('noir')));
  return g;
}

let RUBAN = null;
function matRuban() {
  if (RUBAN) return RUBAN;
  const t = toile('banderole', 1024, 128, (g, l, h) => {
    g.fillStyle = '#c81a1e'; g.fillRect(0, 0, l, h); g.fillStyle = '#efe9e2'; g.fillRect(0, 7, l, 3); g.fillRect(0, h - 10, l, 3);
    for (const x of [0.25, 0.75]) ecrire(g, 'DANGER', l * x, h * 0.53, 88, '#f3efe9', { etroit: 1.05 }); salir(g, l, h, { n: 160, voile: 6, force: 0.2 });
  }, { repete: true });
  RUBAN = new THREE.MeshPhysicalMaterial({ color: t ? 0xffffff : 0xc81a1e, map: t || null, side: THREE.DoubleSide, roughness: 0.42, clearcoat: 0.35, clearcoatRoughness: 0.3 }); RUBAN.name = 'aee-banderole';
  return RUBAN;
}
/** Ruban plat : largeur l(t) et vrille a(t) le long de la courbe ; plis du plastique fin aux étranglements. */
function ruban(pts, larg, vrille, u0 = 0, U = new THREE.Vector3(0, 1, 0)) {
  const c = new THREE.CatmullRomCurve3(pts.map(V), false, 'centripetal'); c.arcLengthDivisions = 600;
  const L = c.getLength(), n = Math.max(10, Math.round(L / 0.014)), k = 8, pos = [], uv = [], idx = [];
  for (let i = 0; i <= n; i++) {
    const t = i / n, p = c.getPointAt(t), d = c.getTangentAt(t), w = larg(t), h = U.clone().addScaledVector(d, -U.dot(d)); if (h.lengthSq() < 0.02) h.set(1, 0, 0).addScaledVector(d, -d.x); h.normalize().applyAxisAngle(d, vrille(t));
    const nn = d.clone().cross(h).normalize(), pli = Math.min(1, (1 - w / 0.075) * 1.4);
    for (let j = 0; j <= k; j++) { const s = j / k - 0.5, z = pli * 0.008 * (j % 2 ? 1 : -1) * (0.7 + 0.3 * Math.sin(i * 0.9 + j)) + 0.0022 * Math.sin(t * L * 9 + s * 3) * (1 - pli); const q = p.clone().addScaledVector(h, s * w).addScaledVector(nn, z); pos.push(q.x, q.y, q.z); uv.push(u0 + (t * L) / 0.9, 0.5 + s); }
    if (i < n) for (let j = 0; j < k; j++) { const a = i * (k + 1) + j, b = a + k + 1; idx.push(a, b, a + 1, a + 1, b, b + 1); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); g.userData.edgeAngle = 180;
  const m = new THREE.Mesh(g, matRuban()); m.userData.noEdges = true;
  return m;
}

const X_B = [-2.25, -0.8, 0.8, 2.25], Z_B = [0.12, -0.04, 0.06, 0.1], RY_B = [0.35, Math.PI - 0.3], ROT_T = [0.4, 1.25];
/** Ce qui touche le sol, pour la boue de la vue d'ensemble : pieds des bidons, patins des trépieds. */
export const APPUIS_SOL = [...[0, 3].map((i, k) => [X_B[i], Z_B[i], BI.L / 2 - 0.012, BI.P / 2 - 0.012, RY_B[k]]), ...[1, 2].flatMap((i, k) => [0, 1, 2].map((j) => [X_B[i] + TR.pied * Math.cos(ROT_T[k] + (j * 2 * Math.PI) / 3), Z_B[i] + TR.pied * Math.sin(ROT_T[k] + (j * 2 * Math.PI) / 3), 0.0225]))];

export function P04(api) {
  const x = X_B, z = Z_B, ry = RY_B;
  const b = [bidon(), bidon()]; [0, 3].forEach((i, k) => { b[k].position.set(x[i], 0, z[i]); b[k].rotation.y = ry[k]; });
  api.part('2', b[0], [-0.1, 0, 0.3]);
  [1, 2].forEach((i, k) => { const t = trepied(ROT_T[k]); t.position.set(x[i], 0, z[i]); api.part('1', t, [0, 0.0, 0.3]); });
  api.part('2', b[1], [0.1, 0, 0.3]);
  // Banderole : nouée aux poignées, elle passe pincée dans l'anneau des trépieds.
  const g = new THREE.Group(), noeud = (k) => { const o = b[k]; o.updateMatrix(); return V([-0.035, 0.391, 0]).applyMatrix4(o.matrix); };
  const nA = noeud(0), nB = noeud(1), an = [1, 2].map((i) => V([x[i], Y_AN - 0.02, z[i]]));
  const chaine = (p, q, f) => { const l = []; for (let i = 0; i <= 16; i++) { const t = i / 16; l.push(p.clone().lerp(q, t).add(V([0, -4 * f * t * (1 - t), 0.02 * Math.sin(t * 7)]))); } return l; };
  const pince = (a, c) => (t) => 0.075 * Math.min(1, 0.3 + 0.7 * Math.min(1, (t / a) ** 1.1), 0.3 + 0.7 * Math.min(1, ((1 - t) / c) ** 1.1));
  const trous = [[nA, an[0], 0.17, 0.14, 0.16], [an[0], an[1], 0.2, 0.15, 0.15], [an[1], nB, 0.18, 0.16, 0.14]];
  const vr = [(t) => 0.35 * Math.sin(3 * t) + 2 * Math.PI * (0.5 - 0.5 * Math.cos(Math.PI * Math.min(1, Math.max(0, (t - 0.3) / 0.3)))), (t) => 0.3 * Math.sin(5 * t + 1), (t) => -0.3 * Math.sin(4 * t)];
  trous.forEach(([p, q, f, a, c], i) => g.add(ruban(chaine(p, q, f), pince(a, c), vr[i], i * 0.37)));
  // Tours serrés autour des poignées, nœud et deux bouts qui pendent.
  [[nA, ry[0], 1], [nB, ry[1], -1]].forEach(([p, r, s], k) => {
    const n = new THREE.Group(), tours = [];
    for (let i = 0; i <= 40; i++) { const a = (i / 40) * 4 * Math.PI + 0.6; tours.push([(i / 40 - 0.5) * 0.02, 0.0135 * Math.cos(a), 0.0185 * Math.sin(a)]); }
    n.add(ruban(tours, () => 0.024, () => 0, 0.1));
    n.position.copy(p); n.rotation.y = r; g.add(n);
    g.add(ruban([p.clone().add(V([0, 0.004, 0.017])), p.clone().add(V([s * 0.012, 0.006, 0.04])), p.clone().add(V([s * 0.03, -0.03, 0.085 + 0.02])), p.clone().add(V([s * 0.03, -0.11, 0.118])), p.clone().add(V([s * 0.045, -0.2, 0.112]))], (t) => 0.022 + 0.05 * Math.min(1, t * 1.8), (t) => 0.3 + 0.35 * t, 0.2 + k * 0.3, V([1, 0, 0])));
    g.add(ruban([p.clone().add(V([0, 0.004, 0.017])), p.clone().add(V([-s * 0.014, 0.008, 0.036])), p.clone().add(V([-s * 0.05, -0.012, 0.095])), p.clone().add(V([-s * 0.062, -0.066, 0.134])), p.clone().add(V([-s * 0.055, -0.125, 0.138]))], (t) => 0.02 + 0.05 * Math.min(1, t * 1.8), (t) => -0.25 - 0.4 * t, 0.6, V([1, 0, 0])));
    const nd = S.ball(0.0115, matRuban(), { pos: [p.x, p.y + 0.002, p.z] }); nd.position.z += 0; nd.scale.set(1.1, 0.95, 0.8); const w = grp(nd); w.position.copy(V([0, 0, 0.017])); g.add(w);
  });
  api.part('3', g, [0, 0.3, 0.3]);
  return { view: { dir: [0.24, 0.3, 0.92] } };
}
