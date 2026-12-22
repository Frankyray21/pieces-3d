// P083 : tuyauterie hydraulique 628-2442 (77 lignes). Le plan pleine grandeur annoncé pages P083 et P085 manque au
// manuel : chaque ligne suit le schéma 628-2440 (P231), la liste et le groupement de ses lignes (55 à 57, 58 à 61, 62 à 64,
// 65 à 67, 68 à 71 : un demi-raccord rapide, son adaptateur, son bouchon). Repère de la machine.
import * as THREE from 'three';
import { S, G, T, C, PI, fondre, conge, rr, pliage, imprime, pose, prise, vis } from '../commun.js';
import { tx, ty, tz } from './extrusion.js';
import { withFinish } from '../../../viewer/materials.js';
import { surPrise, le, droit, forge, cloison, bouchon, bride, trousBride, SAE61, boyau, boyauBrides } from './pieces.js';
import { POSES, dans83, RESERVOIR, COUPLEURS } from './prises.js';
import { plomberieVerins, poseVerin, PILOTE6 } from '../chassis/direction.js';
import { POSE_P157 } from '../roulage/prises.js';
import { allege } from '../roulage/pieces.js';

const R = { p4: 0.007, p6: 0.009, p8: 0.011, p12: 0.015, p16: 0.019, p32: 0.032 };   // rayons extérieurs des boyaux
const h = [0, 1, 0], b = [0, -1, 0], av = [0, 0, 1], ar = [0, 0, -1];
let fantome = null;
/** Matière des pièces voisines montrées pour situer le montage (autres groupes) : gris translucide. */
const voisin = () => { if (!fantome) { fantome = new THREE.MeshStandardMaterial({ color: 0x9aa3ab, metalness: 0, roughness: 0.8, transparent: true, opacity: 0.32, depthWrite: false }); fantome.name = 'voisinP083'; } return fantome; };

// ------------------------------------------------------------------ cloisons
const PL = { x0: -0.92, x1: -0.485, y0: 1.243, y1: 1.485, z: 0.53, e: 0.0064 };   // 626-5408 : z = face avant
const dos = (x, y) => prise([x, y, PL.z - PL.e], ar), face = (x, y) => prise([x, y, PL.z], av);
function cloison4() {
  const t = [[-0.6, 1.42, 0.0165], [-0.6, 1.3, 0.0165], [-0.53, 1.3, 0.0125], [-0.53, 1.42, 0.0085], [-0.67, 1.42, 0.0085]];
  const p = conge([[PL.x0, PL.y0], [PL.x1, PL.y0], [PL.x1, PL.y1, 0.014], [PL.x0, PL.y1, 0.014]], 0, 6);
  // Tôle pliée : pied boulonné sur le haut du cadre, pan vertical percé.
  const g = G(tz(p, PL.e, C.rouge, { z: PL.z - PL.e / 2, trous: t }), T(ty(conge([[PL.x0, 0.413], [PL.x0, 0.5275], [PL.x1, 0.5275], [PL.x1, 0.413]].map(([x, z], i) => [x, z, i === 0 || i === 3 ? 0.014 : 0]), 0, 5), PL.e, C.rouge, { trous: [[-0.5375, 0.471, 0.0148]] }), [0, 1.2432, 0]),
    vis([[-0.86, 1.2464, 0.435], [-0.545, 1.2464, 0.435]], 0.0127));
  const mot = (cle, l1, l2) => imprime(`cloison-${cle}`, 0.05, 0.014, (k, W, H) => { k.fillStyle = '#17181a'; k.textAlign = 'center'; k.textBaseline = 'middle'; k.font = `700 ${H * 0.42}px Arial, sans-serif`; k.fillText(l1, W / 2, H * 0.28); k.font = `600 ${H * 0.36}px Arial, sans-serif`; k.fillText(l2, W / 2, H * 0.73); }, { fond: '#e9e7df' });
  g.add(T(mot('p', 'PRESSURE', 'PRESSION'), [-0.6, 1.455, PL.z + 0.0006]), T(mot('r', 'RETURN', 'RETOUR'), [-0.6, 1.335, PL.z + 0.0006]), T(mot('d', 'DRAIN', 'DRAIN'), [-0.53, 1.335, PL.z + 0.0006]), T(mot('l', 'LS', 'PILOTAGE'), [-0.53, 1.455, PL.z + 0.0006]));
  return fondre(g);
}
// ------------------------------------------------------------------ raccords rapides et manomètre
/** Demi-raccord rapide posé sur q (le bout arrière), long de L ; femelle à bague moletée ou mâle à embout. */
function rapide(q, r, { male = false, L = 0.062 } = {}) {
  const m = 'zinc', a = L * 0.34;
  const p = male
    ? [[0, 0], [1.25 * r, 0], [1.25 * r, a], [1.05 * r, a + 0.002], [1.05 * r, L * 0.62], [0.8 * r, L * 0.64], [0.8 * r, L * 0.7], [0.98 * r, L * 0.73], [0.98 * r, L * 0.8], [0.84 * r, L * 0.84], [0.84 * r, L], [0.6 * r, L], [0.6 * r, L - 0.004], [0, L - 0.004]]
    : [[0, 0], [1.2 * r, 0], [1.2 * r, a], [1.5 * r, a + 0.001], [1.5 * r, a + 0.006], [1.42 * r, a + 0.008], [1.42 * r, L * 0.72], [1.5 * r, L * 0.74], [1.5 * r, L * 0.9], [1.32 * r, L * 0.92], [1.32 * r, L], [0.98 * r, L], [0.98 * r, L - 0.005], [0, L - 0.005]];
  const g = G(S.lathe(p, m, { seg: 30 }), S.lathe([[0, 0.001], [1.3 * r, 0.001], [1.42 * r, 0.0025], [1.42 * r, a * 0.72], [1.3 * r, a * 0.78], [0, a * 0.78]], m, { seg: 6 }));
  if (!male) for (let i = 0; i < 18; i++) { const t = (i / 18) * 2 * PI; g.add(T(S.box(0.0012, L * 0.13, 0.0024, m), [Math.cos(t) * 1.5 * r, L * 0.82, Math.sin(t) * 1.5 * r], [0, -t, 0])); }
  return { o: surPrise(fondre(g), q), s: { p: le(q, L), d: q.d.clone() } };
}
/** Bouchon ou capuchon anti-poussière en caoutchouc, avec sa languette ; coiffe : recouvre le bout mâle. */
function poussiere(q, r, { coiffe = false, m = C.bleuMoteur } = {}) {
  const R1 = coiffe ? 1.18 * r : 1.4 * r, y = coiffe ? -0.012 : 0;
  return surPrise(fondre(S.lathe([[0, coiffe ? 0 : -0.004], ...(coiffe ? [[0.86 * r, 0], [0.86 * r, y]] : [[0.9 * r, -0.004], [0.9 * r, 0]]), [R1, y], [R1, 0.007], [R1 * 0.9, 0.0095], [0, 0.0095]], m, { seg: 30 }), T(S.torus(0.55 * r, 0.0016, m, { axis: 'x' }), [0, 0.0095 + 0.45 * r, 0])), q);
}
function manometre(q) {
  // Cadran 5000 PSI face avant, queue arrière au travers de la cloison.
  const r = 0.0315, cad = imprime('mano5000', r * 1.76, r * 1.76, (k, W) => {
    const c = W / 2; k.fillStyle = '#f4f3ec'; k.beginPath(); k.arc(c, c, c, 0, 7); k.fill(); k.strokeStyle = '#141416'; k.fillStyle = '#141416'; k.textAlign = 'center'; k.textBaseline = 'middle';
    for (let i = 0; i <= 50; i++) { const a = (135 + i * 5.4) * PI / 180, l = i % 10 ? 0.06 : 0.13; k.lineWidth = W * (i % 10 ? 0.006 : 0.013); k.beginPath(); k.moveTo(c + Math.cos(a) * c * 0.9, c + Math.sin(a) * c * 0.9); k.lineTo(c + Math.cos(a) * c * (0.9 - l), c + Math.sin(a) * c * (0.9 - l)); k.stroke(); if (i % 10 === 0) { k.font = `700 ${W * 0.085}px Arial, sans-serif`; k.fillText(String(i * 100), c + Math.cos(a) * c * 0.6, c + Math.sin(a) * c * 0.6); } }
    k.font = `700 ${W * 0.1}px Arial, sans-serif`; k.fillText('PSI', c, c * 1.55); k.strokeStyle = '#b6141a'; k.lineWidth = W * 0.022; const a = 135 * PI / 180; k.beginPath(); k.moveTo(c - Math.cos(a) * c * 0.15, c - Math.sin(a) * c * 0.15); k.lineTo(c + Math.cos(a) * c * 0.78, c + Math.sin(a) * c * 0.78); k.stroke(); k.beginPath(); k.arc(c, c, W * 0.035, 0, 7); k.fill();
  }, { fond: '#f4f3ec', px: 7000 });
  cad.geometry = new THREE.CircleGeometry(r * 0.88, 40);
  const g = G(S.lathe([[0, 0.0005], [r * 0.95, 0.0005], [r, 0.003], [r, 0.022], [r * 1.05, 0.0225], [r * 1.05, 0.0265], [r * 0.98, 0.028], [r * 0.9, 0.028], [r * 0.89, 0.0255], [0, 0.0255]], C.inox, { seg: 44 }), S.lathe([[0, -0.028], [0.0065, -0.028], [0.0065, 0.001], [0, 0.001]], 'brass', { seg: 18 }), S.lathe([[0, -0.0145], [0.0095, -0.0145], [0.0095, -PL.e], [0, -PL.e]], 'brass', { seg: 6 }));
  T(cad, [0, 0.0258, 0], [-PI / 2, 0, 0]);
  return { o: surPrise(G(fondre(g), cad), q), s: { p: le(q, -0.02), d: q.d.clone().negate() } };
}
/** Clapet navette 1009477 : corps six-pans sur cale, orifices en bout (−X, +X) et au dos. */
function navette(c) {
  const o = fondre(T(S.lathe([[0, -0.03], [0.0135, -0.03], [0.0145, -0.029], [0.0145, 0.029], [0.0135, 0.03], [0, 0.03]], 'steel', { axis: 'x', seg: 6 }), c), T(S.cyl(0.0125, 0.012, 'steel', { axis: 'z', seg: 24 }), [c[0], c[1], c[2] - 0.0125]),
    T(S.box(0.026, 0.03, PL.z - PL.e - c[2] - 0.004, 'zinc', { r: 0.002 }), [c[0], c[1], (PL.z - PL.e + c[2] + 0.004) / 2]), ...[-0.02, 0.02].map((x) => T(tx(conge([[-0.0155, -0.0185, 0.003], [0.0155, -0.0185, 0.003], [0.0155, 0.0185, 0.003], [-0.0155, 0.0185, 0.003]], 0, 3).map(([z, y]) => [z + 0.004, y]), 0.003, 'zinc', { trous: [[0, 0, 0.0142]] }), [c[0] + x, c[1], c[2]])));
  return { o, ls: prise([c[0] - 0.03, c[1], c[2]], [-1, 0, 0]), outil: prise([c[0] + 0.03, c[1], c[2]], [1, 0, 0]), pompe: prise([c[0], c[1], c[2] - 0.0185], ar) };
}

// ------------------------------------------------------------------ pièces voisines (vue de l'assemblage seul)
function voisins(api) {
  const f = (o) => { o.traverse((c) => { if (c.isMesh) c.material = voisin(); }); return o; };
  const cuve = f(G(api.sub('P157', { nu: true }))); POSE_P157.decompose(cuve.position, cuve.quaternion, cuve.scale); api.add(cuve);
  for (const s of [-1, 1]) { const [q, a] = poseVerin(s); api.add(T(f(G(api.sub('P189', { interieur: false }))), q, a)); }
}

// ------------------------------------------------------------------ assemblage
const monter = (api, { machine = false } = {}) => {
  const res = RESERVOIR, r = R, S83 = dans83;
  const part = (ref, x, o) => { const e = x.o || x;  api.part(ref, e, null, o); return x; };
  if (!machine) voisins(api);
  // ---- organes
  const sp = (id, opts) => T(machine ? cacher(api.sub(id, opts)) : api.sub(id, opts), POSES[id].pos, POSES[id].rot);
  part(1, sp('P087', { raccorde: true })); part(3, sp('P099')); part(5, sp('P101', { raccorde: true })); part(2, sp('P097'));
  part(4, cloison4(), { labelAt: [-0.9, 1.45, 0.53] });
  // Plaque 6, tés 29, raccords 15 et trousse 41 : aussi les lignes 5 à 8 de P187, qui les dessine dans la machine entière.
  const vv = plomberieVerins();
  if (!machine) { part(6, vv.plaque); vv.tes.forEach((t) => part(29, t.objet)); vv.raccords.forEach((f) => part(15, f.objet)); part(41, vv.boyaux); }
  const el = new THREE.Group(); // élément filtrant 1010751, dans la cuve
  { const n = 40, p = []; for (let i = 0; i < n * 2; i++) { const a = (i / n) * PI, k = i % 2 ? 0.0455 : 0.034; p.push([k * Math.cos(a), k * Math.sin(a)]); } el.add(fondre(ty(p, 0.255, 'cream', { y: 1.582 }), S.shell(0.0465, 0.026, 0.004, 'zinc', { pos: [0, 1.7115, 0], seg: 34 }), S.cyl(0.0465, 0.004, 'zinc', { pos: [0, 1.4535, 0], seg: 34 }), S.shell(0.0262, 0.0245, 0.255, 'zinc', { pos: [0, 1.582, 0], seg: 26 }))); el.position.set(-0.79, 0, 0.75); }
  if (!machine) api.part(72, el, [0, -0.6, 0]);

  // ---- aspiration : réservoir (2 po) → pompe
  const S1 = S83('P087', 'aspiration'), b1 = bride(S1, 32, { tour: PI / 2 });
  const sensV = (q, n, k) => trousBride(n).map(([x, z]) => new THREE.Vector3(x, k, z).applyAxisAngle(new THREE.Vector3(0, 1, 0), PI / 2).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), q.d)).add(q.p));
  part(17, b1);
  const boulons = (q, n, k0, [rv, rr2, rp], d, L) => sensV(q, n, 0).forEach((c) => {
    const P1 = (o, y) => surPrise(o, { p: c.clone().addScaledVector(q.d, k0 + y), d: q.d });
    part(rp, P1(S.ring(d * 1.02, d * 0.54, 0.0018, 'zinc', { axis: 'y', pos: [0, 0.0009, 0], seg: 22 }), 0));
    part(rr2, P1(S.ring(d * 0.86, d * 0.54, 0.0024, 'zinc', { axis: 'y', pos: [0, 0.0012, 0], seg: 20 }), 0.0018));
    part(rv, P1(S.bolt(d, L, 'zinc', { axis: 'y' }), 0.0042));
  });
  boulons(S1, 32, b1.e + 0.0025, [44, 46, 45], 0.0127, 0.0445);
  // Coude à bride 500024-32-32 sur la colonne du réservoir, tourné vers la pompe.
  const A2 = bride(res.aspiration, 32, { visIncluses: true }); part(17, A2);
  const vA = new THREE.Vector3(-0.1, 0, -1).normalize(), y0 = A2.s.p.y, RC = 0.062, cen = res.aspiration.p.clone().setY(y0 + RC), pts = [];
  for (let i = 0; i <= 10; i++) { const a = (i / 10) * PI / 2; pts.push(cen.clone().addScaledVector(vA, RC * (1 - Math.cos(a))).add(new THREE.Vector3(0, RC * (Math.sin(a) - 1) + 0, 0))); }
  const fin = pts.at(-1).clone().addScaledVector(vA, 0.012); pts.unshift(pts[0].clone().add(new THREE.Vector3(0, -0.012, 0))); pts.push(fin);
  part(77, fondre(S.tube(pts, 0.029, 'zinc', { seg: 30, radial: 24 }), surPrise(S.lathe([[0.024, -0.008], [0.0335, -0.008], [0.0335, 0], [0.024, 0]], 'zinc', { seg: 30 }), { p: fin, d: vA })));
  part(21, boyauBrides(b1.s, { p: fin, d: vA }, r.p32));

  // ---- refoulement : pompe → filtre (1 po, 45 po de long) → distributeur et valve logique
  const Rf = S83('P087', 'refoulement'), b2 = part(10, bride(Rf, 16, { tour: PI / 2 }));
  boulons(Rf, 16, b2.e + 0.0025, [73, 75, 74], 0.0095, 0.032);
  const c1 = part(13, forge(S83('P099', 'entree'), [[0.35, -1, 0]], r.p16, { rb: 0.0225 })), c2 = part(13, forge(S83('P099', 'sortie'), [b], r.p16, { rb: 0.0225 }));
  part(12, boyau(b2.s, c1.s[0], r.p16, { ref: 'P083/12', versA: [0, -1, -0.4] }));
  const red = part(20, reducteur(c2.s[0], r.p16, r.p12));
  const t1 = part(18, forge(S83('P097', '1'), [h, av], r.p12, { h: 0.06 }));
  part(23, boyau(red.s, t1.s[1], r.p12, { ref: 'P083/23' }));
  const pP = part(14, droit(S83('P101', 'P'), r.p12)), pT = part(14, droit(S83('P101', 'T'), r.p12));
  part(27, boyau(t1.s[0], pP.s, r.p12, { ref: 'P083/27', versB: [0.6, 0.35, 1] }));

  // ---- valve logique → raccord rapide de pression
  const v2 = part(14, droit(S83('P097', '2'), r.p12));
  const f63 = coupleurs(part, r);
  part(24, boyau(v2.s, f63.pression, r.p12, { ref: 'P083/24', versA: [0, 1, -0.15], versB: [-0.35, 1, 0] }));

  // ---- retours : distributeur et raccord rapide → té → filtre de retour du réservoir
  const buse = part(49, bague(res.filtreRetour, 0.03, r.p12)), a62 = part(62, droit(buse.s, r.p12, { joint: false }));
  const te = part(50, forge(a62.s, [ar, [-1, 0, 0]], r.p12, { tournant: true, h: 0.034 }));
  part(28, boyau(te.s[0], pT.s, r.p12, { ref: 'P083/28', versB: [0.6, 0, 1] }));
  part(25, boyau(te.s[1], f63.retour, r.p12, { ref: 'P083/25', versA: [-1, 0.2, -0.6], versB: [-1, 0, 0] }));

  // ---- drains. Le raccord 8 est droit au manuel ; coudé ici, le capot passe à 7 cm au-dessus de l'orifice L1.
  const l1c = part(8, forge(S83('P087', 'drainL1'), [[0.25, 0, 1]], r.p12, { rb: 0.0135, h: 0.03, bras: 0.022 })), l1 = { s: l1c.s[0] }, e11 = part(11, forge(res.f1, [h], r.p12, { rb: 0.0155 }));
  part(22, boyau(l1.s, e11.s[0], r.p12, { ref: 'P083/22', versB: [0.3, 1, 0] }));
  part(16, bouchon(S83('P087', 'drainL2'), 0.0125, { manchon: 0 }));
  const d51 = part(51, droit(res.f2, r.p8, { rb: 0.0125, joint: false })), d52 = part(52, droit(res.f3, r.p4, { rb: 0.0125, joint: false }));
  part(26, boyau(f63.drain, d51.s, r.p8, { ref: 'P083/26', versA: [1, -0.2, 0], versB: [0, 1, 1.2] }));

  // ---- pilotage LS : distributeur → clapet navette → pompe ; valve logique ; raccord rapide
  const a34 = (q) => part(34, adaptateurSAE(q, 0.0072, 0.0062));
  const te42 = part(42, forge(a34(S83('P101', 'LS')).s, [[1, 0, 0], [-1, 0, 0]], r.p4, { rb: 0.0062 }));
  const e35 = part(35, forge(a34(S83('P097', '3')).s, [h], r.p4, { rb: 0.0062, h: 0.0125 })), e35b = part(35, forge(a34(S83('P101', 'LSY')).s, [[-1, 0, 0]], r.p4, { rb: 0.0062 }));
  const nav = navette([-0.76, 1.42, 0.5]); part(7, nav.o);
  const n1 = part(43, droit(nav.ls, r.p4, { rb: 0.0085 })), n2 = part(43, droit(nav.outil, r.p4, { rb: 0.0085 })), n3 = part(48, droit(nav.pompe, r.p6));
  const x47 = part(47, droit(S83('P087', 'pilotageX'), r.p6, { rb: 0.0068 }));
  part(30, boyau(n3.s, x47.s, r.p6, { ref: 'P083/30', versA: [-1, 0.3, 0], versB: [0.1, 0.1, 1] }));
  part(36, boyau(te42.s[1], n1.s, r.p4, { ref: 'P083/36', versB: h }));
  part(38, boyau(te42.s[0], e35.s[0], r.p4, { ref: 'P083/38' }));
  part(32, boyau(e35b.s[0], d52.s, r.p4, { ref: 'P083/32', versB: h }));
  const b58 = cloison(PILOTE6, r.p4, PILOTE6.ep); part(58, b58.o);
  part(40, boyau(n2.s, b58.avant, r.p4, { ref: 'P083/40', versA: [-0.5, -1, 0] }));
  part(59, boyau(b58.arriere, f63.pilotage, r.p4, { ref: 'P083/59', versB: [0.6, 1, 0] }));

  // ---- manomètre de refoulement
  const ma = part(9, manometre(face(-0.67, 1.42))), m37 = part(37, droit(ma.s, r.p4, { rb: 0.0088, joint: false })), m2 = part(43, droit(S83('P087', 'mesureM2'), r.p4, { rb: 0.0085 }));
  part(39, boyau(m2.s, m37.s, r.p4, { ref: 'P083/39', versA: [-0.8, 0, 0.6], versB: [-0.45, 1, 0] }));

  // ---- direction : A et B → tés de la cloison 6 → quatre orifices des vérins
  const coudes = ['A', 'B'].map((k) => part(33, forge(part(19, droit(S83('P101', k), r.p8, { rb: 0.0125 })).s, [[0, 0.1, 1]], r.p8, { tournant: true, h: k === 'A' ? 0.052 : 0.024 })));
  part(31, boyau(coudes[0].s[0], vv.tes[1].haut, r.p8, { ref: 'P083/31' }));
  part(31, boyau(coudes[1].s[0], vv.tes[0].haut, r.p8, { ref: 'P083/31', passe: [[-0.4, 1.125, 0.4]] }));

  // ---- réservoir : prise 3/4 po réduite à 1/4 po avec demi-raccord mâle, bouchons des manchons libres
  const b68 = part(68, bague(res.f4, 0.0155, 0.0062)), n69 = part(69, adaptateurSAE(b68.s, 0.0068, 0.0062)), q70 = part(70, rapide(n69.s, 0.0075, { male: true, L: 0.04 }));
  part(71, poussiere(q70.s, 0.0075, { coiffe: true }));
  for (const k of ['b1', 'b2', 'b3']) part(76, bouchon(res[k], 0.0125, { manchon: 0 })); part(54, bouchon(res.vidange, 0.023, { manchon: 0 })); part(54, bouchon(res.s1, 0.0125, { manchon: 0 })); part(53, bouchon(res.s2, 0.0105));
  return { view: { dir: [0.75, 0.42, 1] } };
};

/** Bague de réduction six-pans ; s : son taraudage. */
function bague(q, R1, r2) { const y = 0.42 * R1; return { o: surPrise(fondre(S.lathe([[0, -0.1 * R1], [0.98 * R1, -0.1 * R1], [0.98 * R1, 0.06 * R1], [0, 0.06 * R1]], 'zinc', { seg: 26 }), S.lathe([[0, 0], [1.12 * R1, 0], [1.2 * R1, 0.05 * R1], [1.2 * R1, y - 0.05 * R1], [1.12 * R1, y], [0, y]], 'zinc', { seg: 6 })), q), s: { p: le(q, y), d: q.d.clone() } }; }
/** Adaptateur 2216 : mâle à joint torique, femelle 1/8 po au bout. */
function adaptateurSAE(q, rb, r2) { const L = 0.0125; return { o: surPrise(fondre(S.lathe([[0, -0.001], [1.2 * rb, -0.001], [1.2 * rb, 0.001], [0, 0.001]], 'zinc', { seg: 18 }), S.lathe([[0, 0.0008], [1.1 * rb, 0.0008], [1.25 * rb, 0.0016], [1.25 * rb, L - 0.0008], [1.1 * rb, L], [0, L]], 'zinc', { seg: 6 })), q), s: { p: le(q, L), d: q.d.clone() } }; }
/** Réducteur 221501 à écrou tournant : s'enfile sur un mâle r1, offre un mâle r2. */
function reducteur(q, r1, r2) {
  const x = droit({ p: le(q, 1.15 * r1), d: q.d }, r2, { rb: r1 * 0.8, joint: false });
  return { o: fondre(surPrise(S.lathe([[0, 0], [1.2 * r1, 0], [1.4 * r1, 0.1 * r1], [1.4 * r1, 1.0 * r1], [1.2 * r1, 1.1 * r1], [0, 1.18 * r1]], 'zinc', { seg: 6 }), q), x.o), s: x.s };
}
/** Quatre demi-raccords rapides de la cloison 4 (schéma : pression, retour, drain, pilotage), leurs adaptateurs et bouchons. */
function coupleurs(part, r) {
  const s = {};
  const poseC = (nom, x, y, [ad, rc, bou], rr0, male, Rr, brideAv) => {
    const c = cloison(prise([x, y, PL.z], av), Rr, PL.e, { avant: true }); part(ad, c.o);
    const L = COUPLEURS[nom].p.z - c.avant.p.z, k = rapide(c.avant, rr0, { male, L }); part(rc, k.o);
    if (bou) part(bou, poussiere(k.s, rr0, { coiffe: male }));
    s[nom] = c.arriere;
  };
  poseC('pression', -0.6, 1.42, [62, 63, 64], 0.0155, false, r.p12);
  poseC('retour', -0.6, 1.3, [65, 66, 67], 0.0165, true, r.p12);
  poseC('drain', -0.53, 1.3, [55, 56, 57], 0.0118, false, r.p8);
  poseC('pilotage', -0.53, 1.42, [60, 61, null], 0.0085, false, r.p4);
  return s;
}
/** Pièces enfermées dans la pompe, le distributeur, la valve et le filtre : ressorts, tiroirs, joints, arbre. */
const CACHES = { P089: '3 4 5 6 8 9 10 11 13 14', P091: '1 2 3 6', P093: '1 2 5', P095: '2', P101: '5', P103: '4 5 10 11 12', P105: '19', P107: '1 6 14 15 16 17 18', P109: '1 12 13', P113: '21 22', P115: '4 5 6 7', P099: '2 3 6 7' };
function cacher(racine) {
  const l = []; racine.traverse((o) => { if (o.userData.isAssembly) l.push(o); });
  for (const a of l) { const n = (CACHES[a.userData.assemblyId] || '').split(' '), garde = (p) => !n.includes(p.userData.partRef); a.children.filter((p) => !garde(p)).forEach((p) => a.remove(p)); a.userData.parts = a.userData.parts.filter(garde); }
  return racine;
}
/** Dans la machine entière (option machine) : facettes et raccords allégés, sans pièces enfermées ni voisins translucides. */
const P083 = (api, o = {}) => {
  if (!o.machine) return monter(api, o);
  const q = S.setQuality(0.33);
  try { return allege(true, () => monter(api, o)); } finally { S.setQuality(q); }
};
export default { P083 };
