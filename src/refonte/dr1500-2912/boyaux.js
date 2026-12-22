// Boyaux et câbles de l'unité 2912. Photos : gros faisceau sous gaine de toile qui part de l'arrière du moteur de la tête,
// descend derrière le mât, pend en boucle dessous (colliers d'acier rouillés, toile déchirée) puis se couche au sol ; tas de
// boyaux boueux derrière la foreuse ; deux boyaux sur une plaque au montant arrière. Affectations supposées : RELEVE.md.
import { S, THREE, fusion, traversee, tole, rect, MAT } from '../dr1500-u/_outils.js';
import { MOTEUR } from '../dr1500-u/tete.js';
import { PLAQUE, IO } from '../dr1500-u/structure.js';
import { PRISES } from '../dr1500-u/groupe.js';
import { EAU } from '../dr1500-u/waterpack.js';
import { CABLE } from '../dr1500-u/console.js';
import { bride, BRIDE, fiche, FICHE } from '../dr1500-u/boyaux.js';
import { POULIE, TREUIL } from '../dr1500-u/cotes.js';
import { prise, corde, gaine, raccord } from '../_commun/raccords.js';
import { serrer } from '../_machines/gaines.js';
import { peinture } from '../_machines/peinture.js';
import { CABLE_BRUN } from './treuil.js';
import { POSE, M, pt, poser, PX } from './pose.js';
import { GALET, teteLevage, orificeVerin } from './structure.js';
import { rail, manchon, collier, tasser, matSouple } from './toile.js';
import { FENTE } from './treuil.js';

const { at, group } = S;
const R12 = 0.011, R1 = 0.019, R34 = 0.015, R14 = 0.0075, RC = 0.0135, RJ = 0.007;
const poseeSur = (m, p, d) => prise(new THREE.Vector3(...p).applyMatrix4(m), new THREE.Vector3(...d).transformDirection(m));
const matrice = ({ p, a }) => new THREE.Matrix4().makeRotationY(a).setPosition(...p);

// Boyaux noirs passés et boueux ; gaine de toile grise ; bleu usé, jaune sali ; colliers et raccords ternis.
const NOIRS = () => [0x464646, 0x343434, 0x565554, 0x3d3d3e].map((c, i) => matSouple(`hose-2912-${i}`, 'hose', c, 0.84));
const BLEU = () => matSouple('hose-2912-bleu', 'hose', 0x2f5d86, 0.7), JAUNE = () => matSouple('hose-2912-jaune', 'hose', 0xa58a3c, 0.75);
const TOILE = () => matSouple('plastique-toile-2912', 'hose', 0x595856, 0.95, true), TOILE2 = () => matSouple('plastique-toile-2912-b', 'hose', 0x6e6c69, 0.95, true);
const COLLIER = () => peinture('collier-2912', 'black', 0x55392f, { rust: 0.45, rs: 26, rz: 0.2, re: 0.7, rh: 0.8, rc: 0.4 }, { roughness: 0.85, clearcoat: 0, metalness: 0.2 });
const TERNI = () => peinture('raccord-2912', 'zinc', 0x5b5955, null, { roughness: 0.78, metalness: 0.45 });

// Obstacles des cordes, repère de la foreuse : patins, montants, treuil, pattes, mât (boîte inclinée).
const COINS = [[-1.86, 0.02, 0, 0.1, 0.36, 0.62], [-1.86, 0.02, 0, 0.1, -0.62, -0.36], [-1.95, -1.71, 0, 0.13, 0.6, 0.8], [-1.95, -1.71, 0, 0.13, -0.8, -0.6]];
const BOITES = [...COINS, [-1.72, -1.44, 0, 0.62, 0.39, 0.59], [-1.72, -1.44, 0, 0.62, -0.59, -0.39], [-0.56, -0.28, 0, 0.62, 0.36, 0.59], [-1.58, -0.7, 0, 0.72, -0.38, 0.38]];
const MAT_B = { b: [-3.1, 0.58, 0.70, 0.967, -0.237, 0.237], c: [PX, POSE.pivotY], a: -POSE.bascule };

// Chemin commun au sol, de derrière la foreuse au groupe : [x, z] relevés au sol sur vue-ensemble jusqu'à z −1,3, supposés après.
const NAPPE = [[-2.48, 0.86], [-2.63, 0.55], [-2.68, 0.1], [-2.78, -0.5], [-2.92, -1.25], [-3.2, -1.95], [-3.8, -2.35], [-4.5, -2.5], [-5.1, -2.85], [-5.3, -3.45], [-5.12, -4.05], [-4.86, -4.5]];
const INTERDITS = [[-1.83, 0.70, 0.17], [-1.83, -0.70, 0.17], [-1.45, 0.2, 0.5]];     // pieds des pattes, patin : [x, z, rayon]
/** Brin au sol : écart d à la nappe, serpentement ampl, boucles de mou [abscisse, longueur, rayon, sens]. */
function brin(d, g, ampl, boucles = [], axe = NAPPE) {
  const c = new THREE.CatmullRomCurve3(axe.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), L = c.getLength(), n = Math.round(L / 0.06), out = [];
  for (let i = 0; i <= n; i++) {
    const p = c.getPointAt(i / n), t = c.getTangentAt(i / n), s = (i / n) * L, bout = Math.min(1, s / 0.5) * Math.min(1, (L - s) / 1.6);
    let k = d * (0.3 + 0.7 * bout) + bout * ampl * (Math.sin(s * 0.85 + g * 2.1) + 0.45 * Math.sin(s * 1.8 + g * 4.7)), a = 0;
    for (const [s0, w, R, q] of boucles) { const u = (s - s0) / w; if (u > 0 && u < 1) { const h = u * 2 * Math.PI; k += q * R * (1 - Math.cos(h)); a += R * 1.15 * Math.sin(h); } }
    let x = p.x - t.z * k + t.x * a, z = p.z + t.x * k + t.z * a;
    for (const [cx, cz, R] of INTERDITS) { const D = Math.hypot(x - cx, z - cz); if (D < R) { x = cx + ((x - cx) / D) * R; z = cz + ((z - cz) / D) * R; } }
    if (!out.length || Math.hypot(x - out.at(-1)[0], z - out.at(-1)[1]) > 0.03) out.push([x, z]);
  }
  return out;
}
const etiquette = (m, c) => { const [circuit, circuitLabel, circuitFrom, circuitTo] = c; Object.assign(m.userData, { circuit, circuitLabel, circuitFrom, circuitTo, noEdges: true }); return m; };
const tube = (p, r, mat, c, radial = r > 0.012 ? 12 : 9) => {
  const k = new THREE.CatmullRomCurve3(p, false, 'centripetal'); k.arcLengthDivisions = 500;
  const g = new THREE.TubeGeometry(k, Math.min(700, Math.round(k.getLength() / Math.max(0.016, r * 1.6))), r, radial, false); g.userData.edgeAngle = 70;
  return etiquette(new THREE.Mesh(g, mat), c);
};
/** Ouvre les seuls coudes plus serrés que six rayons (raccords de deux tracés), sans toucher aux bouts. */
function deplier(pts, r) {
  const c = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); c.arcLengthDivisions = 1200;
  const n = Math.round(c.getLength() / Math.max(0.02, r * 1.7)), p = c.getSpacedPoints(n), h = c.getLength() / n, u = new THREE.Vector3(), v = new THREE.Vector3(), max = h / (6 * r);
  for (let t = 0; t < 60; t++) for (let i = 4; i < n - 3; i++) {
    u.copy(p[i]).sub(p[i - 1]); v.copy(p[i + 1]).sub(p[i]);
    if (u.angleTo(v) > max) for (const k of [i, i - 1, i + 1]) { if (k < 4 || k > n - 4) continue; u.copy(p[k - 1]).add(p[k + 1]).multiplyScalar(0.5); p[k].lerp(u, 0.5); }
  }
  return p;
}
const dirDe = (a, b) => b.clone().sub(a).normalize();
/** Boyau complet : raccord A, corde jusqu'au sol, brin posé, corde jusqu'au raccord B. depart : points déjà tracés (faisceau). */
function relier({ A, B, r, depart, sol, chute, viaA = [], viaB = [], versA, versB, mat, circuit, boites = BOITES, mou = 1.02 }) {
  const o = [], T = TERNI(), n = sol.length;
  let p = depart;
  if (!p) { const x = raccord(A, r, { vers: versA, mat: T }); o.push(x.objet); p = chute ? [x.p, x.p.clone().addScaledVector(x.d, 3.5 * r), ...chute.map((v) => new THREE.Vector3(...v)), sol[0]] : corde(x, { p: sol[0], d: dirDe(sol[1], sol[0]) }, r, { via: viaA, boites, mou, tours: 220 }); }
  else if (sol[0].distanceTo(p.at(-1)) > 0.05) p = [...p, ...corde({ p: p.at(-1), d: dirDe(p.at(-2), p.at(-1)) }, { p: sol[0], d: dirDe(sol[1], sol[0]) }, r, { mou: 1.01, tours: 60, courbe: 8 }).slice(1)];
  const y = raccord(B, r, { vers: versB, mat: T }); o.push(y.objet);
  const q = corde({ p: sol[n - 1], d: dirDe(sol[n - 2], sol[n - 1]) }, y, r, { via: viaB, boites: [], mou: 1.03, tours: 220 });
  o.unshift(tube(deplier([...p, ...sol.slice(1), ...q.slice(1)], r), r, mat, circuit));
  return group(...o);
}
/** Boyau court bridé à la machine : il suit exactement ses points de passage, dans l'axe de ses deux raccords. */
function court(A, B, r, via, circuit, mat, o = {}) {
  const T = TERNI(), x = raccord(A, r, { vers: o.versA, mat: T }), y = raccord(B, r, { vers: o.versB, mat: T }), bout = (q) => [q.p, q.p.clone().addScaledVector(q.d, 3.5 * r)];
  return group(tube([...bout(x), ...via.map((p) => new THREE.Vector3(...p)), ...bout(y).reverse()], r, mat, circuit), x.objet, y.objet);
}
/** Tracé au sol repris à pas égal et adouci : aucun coude plus serré qu'un vrai boyau. */
function lisser(xz, tours = 30) {
  const c = new THREE.CatmullRomCurve3(xz.map(([x, z]) => new THREE.Vector3(x, 0, z)), false, 'centripetal'), n = Math.round(c.getLength() / 0.06); c.arcLengthDivisions = 500;
  const p = c.getSpacedPoints(n);
  for (let t = 0; t < tours; t++) for (let i = 1; i < n; i++) { p[i].x += 0.5 * ((p[i - 1].x + p[i + 1].x) / 2 - p[i].x); p[i].z += 0.5 * ((p[i - 1].z + p[i + 1].z) / 2 - p[i].z); }
  return p.map((q) => [q.x, q.z]);
}

export const PLAQUE_M = { x: -1.652, trous: [[0.325, 0.490], [0.362, 0.430]] };       // plaque du montant arrière : [z, y]
/** Plaque à deux traversées au montant arrière côté goulotte (dessous-glissiere) et ses deux tés, d'où partent les vérins de tilt. */
function plaqueMontant(mat) {
  const x = PLAQUE_M.x, g = [tole(rect(0.29, 0.385, 0.40, 0.535, 0.004), 0.008, mat, { plan: 'zy', c: x, holes: PLAQUE_M.trous.map(([z, y]) => [z, y, 0.0142]) })], T = TERNI();
  const o = [], sorties = [];
  for (const [z, y] of PLAQUE_M.trous) {
    g.push(at(traversee(R34, 0.008, [-1, 0, 0]), [x - 0.004, y, z]));
    g.push(S.box(0.074, 0.028, 0.028, T, { r: 0.003, pos: [x + 0.058, y, z] }));
    sorties.push([0.04, 0.078].map((d) => prise([x + d, y - 0.014, z], [0, -1, 0])));
  }
  o.push(fusion(...g));
  return { objet: group(...o), sorties };
}

const spire = (c, r0, r1, a0, n, y) => { const m = Math.round(Math.abs(n) * 12); return Array.from({ length: m + 1 }, (_, i) => { const u = i / m, a = a0 + n * 2 * Math.PI * u, r = r0 + (r1 - r0) * u + 0.012 * Math.sin(i * 2.3); return [c[0] + Math.cos(a) * r, y + Math.abs(n) * u * 0.026, c[1] + Math.sin(a) * r]; }); };


export function boyauxFoyer(G, W, tl) {
  const T = M.table.clone().multiply(new THREE.Matrix4().makeTranslation(-POSE.tete, 0, 0)), out = [], N = NOIRS();
  const o = Object.fromEntries(['A', 'B', 'D'].map((k) => [k, poseeSur(T, MOTEUR[k].p, MOTEUR[k].d)]));
  for (const k of ['A', 'B']) out.push(bride(o[k]));
  const sur = (q, h) => prise(q.p.clone().addScaledVector(q.d, h), q.d), arr = new THREE.Vector3(-1, 0, 0).transformDirection(M.mat), X = [-1, 0, 0];
  // Orifices du haut du vérin d'avance (p. 4) et presse-étoupe du bloc I/O (p. 2).
  const avance = [-1.52, -1.585].map((x) => poseeSur(M.mat, [x - POSE.recul, 1.0105, 0], [0, 1, 0]));
  const io = poseeSur(T, [IO.x + 0.02, IO.y + 0.03, IO.z - 0.131 - 0.028], [0, 0, -1]);

  // ---- Faisceau : arrière du moteur, derrière le mât, boucle sous lui, puis le plancher (rétroprojection de vue-ensemble).
  const trajet = corde({ p: [-1.86, 1.89, 0.46], d: [-0.9, -0.42, 0.02] }, { p: [-2.17, 0.17, 0.97], d: [0.45, 0.75, -0.1] }, 0.045, {
    via: [[-2.02, 1.81, 0.47], [-2.22, 1.68, 0.46], [-2.38, 1.47, 0.42], [-2.35, 1.24, 0.38], [-2.18, 1.11, 0.39], [-1.99, 1.10, 0.46], [-1.88, 1.17, 0.57], [-1.87, 1.12, 0.69], [-1.95, 0.92, 0.80], [-2.02, 0.65, 0.87], [-2.07, 0.4, 0.93]],
    colliers: [[-2.22, 1.68, 0.46], [-2.18, 1.10, 0.39], [-1.88, 1.17, 0.57], [-1.99, 0.75, 0.84]], mou: 1.0, courbe: 2.6, raide: 0.3, tours: 90, boites: [MAT_B, ...COINS] });
  const voie = rail(trajet), LF = voie.L, sortie = (() => { let m = 9, r = 0; for (let s = 0; s < LF; s += 0.01) { const d = voie.en(s).p.distanceTo(new THREE.Vector3(-1.88, 1.17, 0.57)); if (d < m) { m = d; r = s; } } return r; })();
  const F = [
    { r: R1, A: sur(o.A, BRIDE), versA: arr, mat: N[0] }, { r: R1, A: sur(o.B, BRIDE), versA: arr, mat: N[1] }, { r: R34, A: o.D, versA: arr, mat: N[2] },
    { r: R12, A: avance[0], versA: [-0.2, 0.55, 0.8], fin: sortie, mat: BLEU(), via: [[-1.5, 1.62, 0.26], [-1.52, 1.86, 0.52]] }, { r: R12, A: avance[1], versA: [-0.2, 0.55, 0.8], fin: sortie, mat: N[1], via: [[-1.56, 1.62, 0.28], [-1.58, 1.82, 0.56]] },
    { r: RJ, A: io, mat: JAUNE() },
  ];
  const places = serrer(F.map((f) => f.r)), RF = (l) => Math.max(...l.map((i) => Math.hypot(...places[i]) + F[i].r)), T0 = TERNI();
  const lieu = (s, i) => { const q = voie.en(s), a = 0.9 + s * 0.8, [x, y] = places[i], c = Math.cos(a), d = Math.sin(a); return q.p.clone().addScaledVector(q.u, x * c - y * d).addScaledVector(q.v, x * d + y * c); };
  F.forEach((f, i) => {
    const fin = f.fin ?? LF, n = Math.round(fin / 0.035), dedans = Array.from({ length: n + 1 }, (_, j) => lieu((j * fin) / n, i)), q = voie.en(0);
    const x = raccord(f.A, f.r, { vers: f.versA, mat: i === 5 ? 'black' : T0 }); out.push(x.objet);
    let via = f.via || [];
    const fixe = i === 5;
    if (i === 5) { const V = (p) => new THREE.Vector3(...p).applyMatrix4(T).toArray(); via = [[-0.715, 1.50, -0.08], [-0.705, 1.495, -0.17], [-0.725, 1.42, -0.255], [-0.80, 1.385, -0.25], [-0.87, 1.44, -0.215], [-0.91, 1.53, -0.09], [-0.98, 1.575, 0.07], [-1.12, 1.575, 0.17], [-1.36, 1.56, 0.20], [-1.6, 1.57, 0.23]].map(V); }
    f.p = [...(fixe ? [x.p, ...via.map((p) => new THREE.Vector3(...p)), dedans[0]] : corde(x, { p: dedans[0], d: q.t.clone().negate() }, f.r, { via, sol: false, mou: 1.02, courbe: i < 3 ? 9 : 13, tours: 200, boites: [MAT_B] })), ...dedans.slice(1)];
  });
  // Toile en deux longueurs, déchirée là où elle plie, et colliers.
  const R1F = RF([0, 1, 2, 3, 4, 5]) + 0.008, R2F = RF([0, 1, 2, 5]) + 0.006;
  out.push(manchon(voie, R1F, 0.05, sortie - 0.05, { graine: 5, plis: 0.085, radial: 34, pas: 0.011, mat: TOILE(), trous: [[0.36, 1.1, 0.11, 0.55], [0.36, 4.3, 0.09, 0.5], [0.88, 4.2, 0.14, 0.8], [0.9, 0.9, 0.12, 0.7], [1.2, 2.4, 0.09, 0.6], [1.24, 5.3, 0.08, 0.6]] }));
  out.push(manchon(voie, R2F, sortie + 0.05, LF - 0.12, { graine: 9, radial: 34, pas: 0.011, mat: TOILE2(), plis: 0.1, trous: [[sortie + 0.28, 3.4, 0.12, 0.8], [sortie + 0.25, 0.4, 0.13, 0.7], [sortie + 0.66, 0.7, 0.16, 0.7], [sortie + 0.7, 3.7, 0.13, 0.7], [LF - 0.3, 4.6, 0.09, 0.6]] }));
  for (const [s, R, l, b] of [[0.2, R1F, 0.055, 0.1], [0.72, R1F, 0.06, -0.12], [1.02, R1F, 0.05, 0.2], [sortie - 0.07, R1F, 0.05, -0.1], [sortie + 0.44, R2F, 0.045, 0.16]]) out.push(collier(voie, s, R * 1.05, { larg: l, biais: b, mat: COLLIER() }));

  // ---- Orifices de la goulotte (percée des deux côtés) et plaque du montant arrière.
  const trous = [...PLAQUE.demiPouce].sort((a, b) => a[0] - b[0]), xp = PLAQUE.x + 0.02, pm = plaqueMontant(peinture('noir-2912-frame', 'black', 0x4a4947));
  out.push(pm.objet);
  const Ga = [1, 2, 3, 5].map((k) => { const [z, y] = trous[k]; out.push(poser('assise', at(traversee(R12, PLAQUE.ep, X), [xp, y, z]))); return { A: poseeSur(M.assise, [xp, y, z], X), C: poseeSur(M.assise, [xp + PLAQUE.ep + 0.02, y, z], [1, 0, 0]) }; });
  const valve = PRISES.valve.map((p, i) => ({ p, i })).sort((a, b) => a.p[2] - b.p[2] || a.p[1] - b.p[1]);

  // ---- Tas au sol, du premier posé au dernier. e : épaisseur de la gaine de toile portée par endroits.
  const B = [
    { nom: 'A', d: 0.02, g: 1, a: 0.10, l: [[0.2, 1.7, 0.27, 1]], r: R1, f: 0, B: PRISES.A, manchons: [[0.35, 1.9], [3.1, 4.4]] },
    { nom: 'B', d: 0.12, g: 2.3, a: 0.13, l: [[0.9, 1.7, 0.24, -1]], r: R1, f: 1, B: PRISES.B, manchons: [[0.2, 1.2], [2.4, 3.6]] },
    { nom: 'D', d: 0.22, g: 4.1, a: 0.12, l: [], r: R34, f: 2, B: PRISES.drain, manchons: [[1.6, 2.8]] },
    { nom: 0, d: -0.14, g: 5.2, a: 0.15, l: [[0.3, 1.8, 0.33, 1]], r: R12, manchons: [[0.9, 2.2]] }, { nom: 1, d: -0.06, g: 0.4, a: 0.16, l: [[1.5, 1.6, 0.22, 1]], r: R12, manchons: [] },
    { nom: 2, d: 0.08, g: 3.3, a: 0.15, l: [], r: R12, manchons: [[2.0, 2.9]] }, { nom: 3, d: -0.2, g: 2.9, a: 0.14, l: [], r: R12, manchons: [] },
    { nom: 4, d: 0.03, g: 1.7, a: 0.14, l: [], r: R34, manchons: [[0.5, 1.3]] }, { nom: 5, d: 0.28, g: 0.9, a: 0.08, l: [], r: R34, manchons: [] },
    { nom: 'J', d: -0.03, g: 3.9, a: 0.18, l: [], r: RJ, f: 5, manchons: [] },
  ];
  for (const b of B) {
    b.xz = brin(b.d, b.g, b.a, b.l); b.e = b.manchons.length ? (b.r > 0.012 ? 0.007 : 0.010) : 0;
    if (b.nom === 4 || b.nom === 5) {
      // Ils tombent du montant arrière en arc devant le tas (dessous-glissiere) ; le mou du dernier est lové près de la patte (vue-ensemble).
      const i = b.xz.findIndex((q) => q[1] < -0.35); b.xz.splice(0, i, [-2.12, 0.42 - 0.12 * (b.nom - 4)], [-2.3, 0.05 - 0.1 * (b.nom - 4)]);
      if (b.nom === 5) { const j = b.xz.findIndex((q) => q[1] < -1.75); b.xz.splice(2, j - 2, [-2.36, -0.34], ...boucle([-1.80, -1.06], 0.33, 0.28, 0.35 * Math.PI, -2.15), [-2.3, -1.62], [-2.85, -1.85]); }
    }
  }
  for (const b of B) b.xz = lisser(b.xz);
  const eau = { nom: 'E', r: R34, e: 0, manchons: [], xz: lisser(tl.eau) };
  B.push(eau);
  const poses = tasser(B.map((b) => ({ xz: b.xz, r: b.r + b.e })));
  const noms = { A: ['dr-rotation-a', 'Rotation A, 1 po', 'Tête : orifice A du moteur', 'Groupe : orifice A de la pompe hydrostatique'], B: ['dr-rotation-b', 'Rotation B, 1 po', 'Tête : orifice B du moteur', 'Groupe : orifice B de la pompe hydrostatique'], D: ['dr-drain', 'Drain, 3/4 po', 'Tête : drain du moteur', 'Groupe : retour de drain, plaque basse'], J: ['dr-bloc-io', 'Câble du bloc I/O', 'Tête : presse-étoupe du bloc I/O', 'Groupe : coffret électrique (arrivée supposée)'] };
  B.forEach((b, i) => {
    const sol = poses[i], mat = b.nom === 'J' ? JAUNE() : N[i % 4];
    if (b.nom === 'E') { out.push(relier({ A: tl.prise, viaA: tl.via, viaB: [[tl.e.x + 0.40, 0.10, tl.e.z + 0.14], [tl.e.x + 0.27, 0.5, tl.e.z + 0.04]], B: poseeSur(W, EAU.p, EAU.d), versB: new THREE.Vector3(0, -0.55, 0.83).transformDirection(W).toArray(), r: b.r, sol, mat: matSouple('hose-2912-eau', 'rubber', 0x3a3a38, 0.85), boites: COINS, circuit: ['dr-eau', "Boyau d'eau", "Tête d'eau pendue au câble du treuil (branchement supposé)", 'Waterpack : refoulement de la pompe KF40'] })); }
    else if (b.f !== undefined) out.push(relier({ depart: F[b.f].p, B: b.nom === 'J' ? poseeSur(G, [1.0275, 0.72, PRISES.plug[2]], [1, 0, 0]) : poseeSur(G, b.B, X), r: b.r, sol, mat: F[b.f].mat, circuit: noms[b.nom], ...(b.nom === 'J' ? { viaB: [[1.55, 0.05, -0.3], [1.35, 0.35, -0.36]].map((p) => new THREE.Vector3(...p).applyMatrix4(G)) } : {}) }));
    else {
      const k = b.nom, v = valve[k], but = ['vérin de déplacement du mât HCL-2548', 'vérin de déplacement du mât HCL-2548', "vérin d'avance DR-FE3560H", "vérin d'avance DR-FE3560H", 'vérins de tilt HBU3532', 'vérins de tilt HBU3532'][k];
      const A = k < 4 ? Ga[k].A : prise([PLAQUE_M.x - 0.004, PLAQUE_M.trous[k - 4][1], PLAQUE_M.trous[k - 4][0]], X), a = A.p;
      const w = k * 0.025, chute = k < 4 ? [[-0.16, 0.06, 0.005], [-0.26, 0.05, 0.02], [-0.35 - w, -0.03, 0.05], [-0.42 - w, -0.18, 0.09], [-0.47 - w, -0.45, 0.13], [-0.52 - w, -0.78, 0.17], [-0.60 - w, -1.0, 0.18]].map(([x, y, z]) => [a.x + x, a.y + y, a.z + z]) : null, viaA = k < 4 ? [] : [[a.x - 0.20, a.y + 0.03, a.z + 0.02], [a.x - 0.36, a.y - 0.17, a.z + 0.03]];
      b.circuit = [`dr-valve-${k + 1}`, `Boyau 1/2 po n° ${k + 1}`, `Foreuse : ${k < 4 ? 'plaque passe-cloison de la goulotte' : 'plaque du montant arrière'}, vers le ${but} (affectation supposée)`, `Groupe : orifice de travail ${v.i + 1} de la valve directionnelle M4-12-3`];
      out.push(relier({ A, chute, viaA, B: poseeSur(G, v.p, X), r: b.r, sol, mat, circuit: b.circuit, mou: 1.03 }));
    }
    if (b.manchons.length) { const w = rail(sol, 0.02); b.manchons.forEach(([s0, s1], j) => out.push(manchon(w, b.r + b.e, s0, Math.min(s1, w.L - 0.1), { graine: 11 + i * 3 + j, plis: 0.045, radial: 12, pas: 0.022, mat: (i + j) % 2 ? TOILE() : TOILE2(), trous: [[(s0 + s1) / 2, 1.4, 0.10, 0.6]] }))); }
  });

  // ---- De la goulotte aux vérins : par-dessus la plaque, puis sous l'assise (déplacement du mât) ou dans la gaine (avance).
  const As = (l) => l.map((p) => pt('assise', p)), nom = (k, de, a) => [`dr-valve-${k + 1}`, `Boyau 1/2 po n° ${k + 1}, côté foreuse`, de, a];
  const tour = (y, z, h) => [[-1.29, y, z], [-1.19, y + 0.05, z], [-1.165, y + 0.15, z], [-1.23, y + h - 0.02, z], [-1.36, y + h + 0.02, z]];     // demi-tour hors du bac
  const HCL = [[-0.93, 0.717, 0.061], [-0.17, 0.717, 0.061]].map((p) => poseeSur(M.assise, p, [0, 0, 1]));
  [0, 1].forEach((k) => {
    const [z, y] = trous[k + 1], d = k * 0.035, fin = k ? [[-1.0, 0.70, 0.225], [-0.62, 0.732, 0.215], [-0.39, 0.737, 0.215], [-0.23, 0.728, 0.205]] : [[-1.05, 0.68, 0.19], [-0.97, 0.708, 0.175]];
    out.push(court(Ga[k].C, HCL[k], R12, As([...tour(y, z, 0.24 + d), [-1.52, 1.05 + d, z - 0.02], [-1.66 - d, 0.93, 0.45 - d], [-1.71 - d, 0.77, 0.36 - d], [-1.665 - d, 0.64, 0.27 - d / 2], [-1.54, 0.595 - d * 0.3, 0.225], [-1.32, 0.625, 0.215 + d * 0.3], ...fin]), nom(k, 'Goulotte : dos de la plaque passe-cloison', `Vérin de déplacement du mât HCL-2548, orifice ${k ? 'de la tige' : 'du fond'} (supposé)`), N[k + 1]));
  });
  [2, 3].forEach((k) => {
    const f = F[k + 1], [z, yt] = trous[k === 2 ? 3 : 5], y = raccord(Ga[k].C, R12, { mat: T0 }), e = k === 2 ? 0 : 0.03, q = f.p.at(-1);
    const c = [[q.x + 0.10, q.y + 0.09, q.z + 0.03], [-1.56, 1.34 + e, z - 0.01], [-1.36, 1.41 + e, z], ...As([...tour(yt, z, 0.22 + e)].reverse().slice(1))].map((p) => new THREE.Vector3(...p));
    out.push(group(tube([...f.p, ...c, y.p.clone().addScaledVector(y.d, 4 * R12), y.p], R12, f.mat, nom(k, `Vérin d'avance DR-FE3560H, orifice ${k - 1}`, 'Goulotte : dos de la plaque passe-cloison (supposé)')), y.objet));
  });
  // ---- Des tés du montant aux deux vérins de tilt : le long du treuil, puis en travers devant lui.
  for (const j of [0, 1]) for (const s of [1, -1]) {
    const q = orificeVerin(s, j), a = pm.sorties[j][s > 0 ? 0 : 1], e = j * 0.022, z = 0.320 + (2 * j + (s > 0 ? 1 : 0)) * 0.0175;
    const via = [[a.p.x + 0.008, a.p.y - 0.09, (a.p.z + z) / 2], [a.p.x + 0.045, 0.305, z], [a.p.x + 0.12, 0.2865, z], [-1.05, 0.2865, z]];
    if (s > 0) via.push([q.p.x - 0.11, 0.29, z + 0.01], [q.p.x - 0.015, 0.235, 0.405]); else via.push([-0.82 + e, 0.297, 0.315 - e], [-0.70 + e, 0.27, 0.24 - e], [-0.655 + e, 0.13, 0.14 - e], [-0.63 + e, 0.02, 0.0], [-0.65 + e, 0.08, -0.17], [-0.685 + e, 0.20, -0.32], [-0.73 + e * 0.5, 0.22, -0.415]);
    out.push(court(a, q, R14, via, nom(4 + j, 'Té de la plaque du montant arrière', `Vérin de tilt ${s > 0 ? 'côté goulotte' : 'côté opposé'} (supposé)`), N[(j + (s > 0 ? 0 : 2)) % 4]));
  }
  return out;
}
/** Boucle lovée : centre, rayons, angle de départ, tours (négatif : sens inverse). */
const boucle = (c, r0, r1, a0, n) => { const m = Math.round(Math.abs(n) * 12); return Array.from({ length: m + 1 }, (_, i) => { const u = i / m, a = a0 + n * 2 * Math.PI * u, r = r0 + (r1 - r0) * u + 0.018 * Math.sin(i * 1.7); return [c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]; }); };

/** Gros câble de la console : il pend derrière elle, son mou est lové au sol, puis il va à la prise du coffret du groupe. */
function commande(C, G) {
  const V = (m, p) => new THREE.Vector3(...p).applyMatrix4(m), A = poseeSur(C, CABLE.p, CABLE.d), a = A.p, q = poseeSur(G, PRISES.plug, [1, 0, 0]);
  const c = V(C, [-0.16, 0, -0.66]), au = Math.atan2(a.z - c.z, a.x - c.x);
  const B = { p: q.p.clone().addScaledVector(q.d, FICHE), d: q.d };
  const derriere = [[-0.75, -0.98], [0.1, -0.95], [0.9, -0.92], [1.3, -0.78]].map(([x, z]) => V(G, [x, RC, z]).toArray());
  const sol = [...spire([c.x, c.z], 0.25, 0.2, au + 1.15, 2.4, RC + 0.003), ...derriere].map((v) => new THREE.Vector3(...v)), n = sol.length;
  const p = [...corde(A, { p: sol[0], d: sol[0].clone().sub(sol[1]) }, RC, { via: [V(C, [-0.18, 0.74, -0.35]).toArray(), V(C, [-0.18, 0.3, -0.38]).toArray()], mou: 1.02, courbe: 7 }), ...sol.slice(1),
    ...corde({ p: sol[n - 1], d: sol[n - 1].clone().sub(sol[n - 2]) }, B, RC, { via: [V(G, [1.42, 0.12, -0.55]).toArray(), V(G, [1.4, 0.6, -0.42]).toArray()], mou: 1.0 }).slice(1)];
  const m = gaine(p, RC, 'rubber'); Object.assign(m.userData, { circuit: 'dr-commande', circuitLabel: 'Câble de commande', circuitFrom: 'Console : presse-étoupe au dos du boîtier', circuitTo: 'Groupe : prise du coffret électrique' });
  return [m, fiche(q)];
}

/** Câble du treuil, mou : du tambour par la fente du capot, poulies du kit, galet de la patte, puis tête d'eau posée au plancher. */
export function cableTreuil() {
  const c = new THREE.Vector2(-3.72 - POSE.kit, 0.9), k = Math.cos(POSE.penche), s = Math.sin(POSE.penche), r = 0.0045;
  const poulie = ([x, y]) => { const X = x - POSE.kit - c.x, Y = y - c.y; return new THREE.Vector3(c.x + X * k - Y * s, c.y + X * s + Y * k, 0).applyMatrix4(M.mat); };
  const h = poulie(POULIE.haut), b = poulie(POULIE.bas), g = new THREE.Vector3(GALET.x, GALET.y, GALET.z).applyMatrix4(M.mat);
  const arc = (o, R, a0, a1, n = 8) => Array.from({ length: n + 1 }, (_, i) => { const a = ((a0 + (a1 - a0) * (i / n)) * Math.PI) / 180; return [o.x + Math.cos(a) * R, o.y + Math.sin(a) * R, o.z]; });
  const yt = TREUIL.y + POSE.treuil, f = [TREUIL.x + FENTE.x, yt + FENTE.y, -0.02], y0 = 0.735, hang = [g.x + GALET.r + r + 0.05, y0, GALET.z];
  // Brins détendus, tordus (dessous-glissiere, vue-ensemble) : ondulations inégales entre les poulies.
  const L = (p, q, t, dy = 0, dz = 0) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t + dy, p[2] + (q[2] - p[2]) * t + dz], pb = arc(b, 0.044 + r, -50, -180), ph = arc(h, 0.052 + r, 180, 68), pg = arc(g, GALET.r + r, 100, 8, 6), F0 = [f[0] - 0.06, f[1] + 0.02, f[2]];
  const pts = [[TREUIL.x - 0.125, yt - 0.015, -0.03], [f[0] + 0.05, f[1] - 0.004, -0.021], f, F0, L(F0, pb[0], 0.12, -0.015, 0.03), L(F0, pb[0], 0.24, -0.045, 0.045), L(F0, pb[0], 0.36, -0.05, 0.01), L(F0, pb[0], 0.5, -0.12, -0.03), L(F0, pb[0], 0.66, -0.10, 0.02), L(F0, pb[0], 0.8, -0.05, -0.012), L(F0, pb[0], 0.92, -0.035, 0), ...pb, ...ph,
    L(ph.at(-1), pg[0], 0.16, -0.004, 0.012), L(ph.at(-1), pg[0], 0.34, -0.035, -0.02), L(ph.at(-1), pg[0], 0.5, -0.02, 0.015), L(ph.at(-1), pg[0], 0.68, -0.045, -0.012), L(ph.at(-1), pg[0], 0.86, -0.018, 0.004), ...pg, [g.x + GALET.r + r + 0.004, g.y - 0.3, GALET.z], [g.x + GALET.r + 0.022, g.y - 0.6, GALET.z + 0.006], [hang[0] - 0.012, y0 + 0.25, GALET.z], hang];
  const m = S.tube(pts, r, CABLE_BRUN(), { seg: 320, ends: 'none', radial: 6, tension: 0.4 });
  m.name = 'Câble du treuil';
  // Tête d'eau inclinée, le bout sur les planches ; sa sortie de côté regarde vers l'arrière.
  const t = at(group(teteLevage()), [hang[0] + 0.15, 0.012, GALET.z - 0.12]), d = new THREE.Vector3(...hang).sub(t.position), l = d.length();
  t.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.clone().normalize()).multiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), 2.5)); t.scale.setScalar(l / 0.675);
  t.name = 'Tête d\'eau pendue au câble (hors manuel, photos)'; t.updateMatrix();
  return { objets: [m, t], prise: poseeSur(t.matrix, [0.1, 0.47, 0], [1, 0, 0]) };
}

export function tomber(P) {
  const G = matrice(P.groupe), W = matrice(P.water), C = matrice(P.console), tl = cableTreuil(), a = tl.prise.p, e = new THREE.Vector3(...EAU.p).applyMatrix4(W);
  const pied = [a.x + tl.prise.d.x * 0.42, a.z + tl.prise.d.z * 0.42 - 0.12];
  tl.e = e;
  tl.via = [[a.x + tl.prise.d.x * 0.24, a.y - 0.06, a.z + tl.prise.d.z * 0.24], [pied[0], 0.12, pied[1]]];
  tl.eau = [[pied[0] - 0.05, pied[1] - 0.22], [-2.42, -1.35], [-2.05, -1.95], [-1.72, -2.7], [-1.62, -3.6], ...boucle([-1.95, -4.35], 0.36, 0.3, 0.3, 1.5), [-1.75, -5.2], [e.x + 0.62, e.z + 0.62], [e.x + 0.46, e.z + 0.22]];
  const l = [...boyauxFoyer(G, W, tl), ...commande(C, G)];
  // Bas des boyaux gris de boue, haut seulement poudré.
  for (const o of l) o.traverse((m) => { if (m.isMesh && m.userData.hautUsure == null) m.userData.hautUsure = 0.42; });
  return [...l, ...tl.objets];
}
