// Nappes de boyaux entre le châssis et le chariot de la glissière (P088, P090) : deux rideaux rangés qui pendent en boucle libre derrière les plaques
// percées (P010, P168 ; photos U099 et U046), puis courent jusqu'aux distributeurs. Chaque boyau garde sa case (rang, couche) tout le long.
//   node src/refonte/_du311/chassis-tvk/nappes.mjs     puis polir.mjs, contacts.mjs, audit ; puis nappes.mjs copier (tracés de P088 et P090 seules)
// Les tracés devant les plaques gardent leur bout côté mât (déjà poli) ; seule la tête, de la plaque au mât, est refaite.
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311/index.js';
import { toutesPrises } from './montage.js';
import { bout } from './reseau.js';
import { RB, REMPLACE } from './liens.js';
import { monterAvant } from './machine.js';
import { CLOISON } from '../avance-tvk/reseau.js';
import { cloison } from '../mat-tvk/commun.js';
import { DATA } from './boyaux.data.js';
const V3 = THREE.Vector3, V = (a) => (a.isVector3 ? a.clone() : new V3(...a)), r4 = (v) => Math.round(v * 1e4) / 1e4, F = new URL('./boyaux.data.js', import.meta.url), FA = new URL('../avance-tvk/boyaux.data.js', import.meta.url);
const m = buildProcedural(B, 'P010', { ensemble: true, sansBoyaux: true, lev: 0, brut: true }); m.root.updateMatrixWorld(true);
const pose = monterAvant.pose, plusM = (a, s = 1) => V(a).addScaledVector(V(pose), s);
if (process.argv[2] === 'copier') { // P088 et P090 dans l'avance : mêmes tracés, repère du mât
  let S = readFileSync(FA, 'utf8');
  for (const [av, id] of REMPLACE) if (/^P0(88|90)\./.test(av)) { const q = DATA.boyaux[id].p.map((v, k) => r4(v - pose[k % 3])), d = `"${av}":[`, i = S.indexOf(d), j = S.indexOf(']', i); S = `${S.slice(0, i)}${d}${q.join(',')}${S.slice(j)}`; }
  writeFileSync(FA, S); console.log('copié'); process.exit(0);
}
const P = toutesPrises(m.root); const L = Object.keys(DATA.boyaux);
CLOISON.forEach((c, i) => { const q = cloison(plusM(c.p).toArray(), [1, 0, 0], c.t, 0.0095, { e: true }); P[`c${i + 1}`] = q.devant; P[`m${i + 1}`] = q.derriere; });
/** Nappes : âme (points), pas des rangs et des couches ; cases[n] = [rang depuis le haut, couche (0 = côté axe de la machine)] ; joints : place de l'union. */
const X = -1, NAPPES = {
  D: { s: 1, ame: [[1.36, 1.86, 0.275], [1.27, 1.83, 0.29], [1.14, 1.66, 0.37], [1.06, 1.37, 0.46], [0.97, 1.16, 0.50], [0.86, 1.07, 0.51], [0.74, 1.05, 0.515], [0.55, 1.055, 0.515], [0.38, 1.08, 0.515]], couche: 0.036,
    cases: { 5: [-0.029, 0], 4: [0, 1], 2: [0, 0], 1: [0.036, 1], 3: [0.125, -0.9], 24: [0.068, 1], 25: [0.068, 0], 14: [0.094, 1], 15: [0.094, 0] } },
  G: { s: -1, ame: [[1.36, 1.84, -0.265], [1.27, 1.81, -0.28], [1.14, 1.66, -0.35], [1.06, 1.42, -0.42], [0.98, 1.25, -0.455], [0.87, 1.175, -0.465], [0.76, 1.16, -0.465], [0.55, 1.15, -0.465], [0.36, 1.16, -0.465]], couche: 0.026,
    cases: { 23: [0, 1], 22: [0, 0], 21: [0.024, 1], 20: [0.024, 0], 17: [0.048, 1], 16: [0.048, 0], 19: [0.072, 1], 18: [0.072, 0], 11: [0.096, 1], 10: [0.096, 0], 13: [0.12, 1], 12: [0.12, 0], 7: [0.144, 1], 6: [0.144, 0], 9: [0.168, 1], 8: [0.168, 0], 26: [0.16, 2] } },
};
const JOINT = { 15: 0.72, 24: 0.64, 25: 0.72, 16: 0.60, 17: 0.60, 18: 0.68, 19: 0.68, 20: 0.80, 21: 0.80, 22: 0.88, 23: 0.88, 26: 0.52 };
/** Sortie de nappe (x) et passages jusqu'à l'arrivée, par boyau. */
const SUITE = {
  1: [0.40, []], 2: [0.40, []], 3: [1.02, [[0.93, 0.955, 0.58]]], 4: [1.0, [[0.93, 1.13, 0.70], [0.90, 1.14, 0.88]]], 5: [0.30, [[0.12, 1.30, 0.40], [0.0, 1.47, 0.22], [-0.10, 1.50, 0.02], [-0.30, 1.50, -0.12]]], 14: [0.42, []],
  8: [0.62, [[0.50, 1.02, -0.36], [0.44, 0.99, -0.12], [0.42, 0.97, 0.14], [0.36, 0.965, 0.38], [0.26, 0.97, 0.52]]], 9: [0.62, [[0.47, 0.98, -0.36], [0.41, 0.95, -0.12], [0.39, 0.93, 0.14], [0.33, 0.935, 0.38], [0.23, 0.95, 0.52]]],
};
const nb = {};
for (const [k, N] of Object.entries(NAPPES)) {
  const c = new THREE.CatmullRomCurve3(N.ame.map(V), false, 'centripetal'), n = 160, pts = c.getSpacedPoints(n), H = Math.max(...Object.values(N.cases).map((q) => q[0])) / 2;
  N.at = (num) => { const [r, w] = N.cases[num]; return pts.map((p, i) => { const t = pts[Math.min(n, i + 1)].clone().sub(pts[Math.max(0, i - 1)]).normalize(), v = new V3(0, 0, 1).addScaledVector(t, -t.z).normalize(), u = t.clone().cross(v).normalize(), s = Math.min(1, i / 40); // le rang se resserre depuis le trou de la plaque
    const g = 1.35 - 0.35 * s; return { p: p.clone().addScaledVector(u, (H - r) * g).addScaledVector(v, N.s * (w - 0.5) * (N.couche + 0.02 * (1 - s))), t }; }); };
  for (const num of Object.keys(N.cases)) nb[num] = N;
}
/** Courbe lisse par des nœuds { p, t } : Hermite, pas d'environ 1,5 rayon. */
function courbe(noeuds, r) { const o = [noeuds[0].p.clone()]; for (let i = 1; i < noeuds.length; i++) { const a = noeuds[i - 1], b = noeuds[i], l = a.p.distanceTo(b.p) * 0.38, q = new THREE.CubicBezierCurve3(a.p, a.p.clone().addScaledVector(a.t, l), b.p.clone().addScaledVector(b.t, -l), b.p), n = Math.max(2, Math.ceil(q.getLength() / Math.max(0.018, r * 1.5))); for (let j = 1; j <= n; j++) o.push(q.getPoint(j / n)); } return o; }
const tang = (l) => l.map((x, i) => (x.t ? x : { p: x.p, t: l[Math.min(l.length - 1, i + 1)].p.clone().sub(l[Math.max(0, i - 1)].p).normalize() }));
const ecrire = [], poserB = (id, x) => ecrire.push([id, x]);
const a6 = (q) => [...V(q.p).toArray(), ...V(q.d).toArray()].map(r4);
/** Trace d'une prise A à une prise B par des nœuds, bouts droits compris. */
function trace(id, A, Bq, noeuds, { va = null, vb = null } = {}) {
  const x = DATA.boyaux[id], r = RB[x.t], nue = Bq.male === undefined ? !!(/^[mj]\d+>/.test(id) ? x.nb : x.na) : !Bq.male, a = bout(A, r, va, false), b = bout(Bq, r, vb, nue), l = tang([{ p: a.fin, t: a.d }, ...noeuds, { p: b.fin, t: b.d.clone().negate() }]);
  const pts = [a.p, a.p.clone().lerp(a.fin, 0.5), ...courbe(l, r), b.p.clone().lerp(b.fin, 0.5), b.p];
  return { a: a6(A), b: a6(Bq), va, vb, na: false, nb: nue, p: pts };
}
const joints = [];
for (const id of L) {
  const [de, vers] = id.split('>'), x = DATA.boyaux[id], r = RB[x.t];
  const plaque = [de, vers].find((q) => /^m\d+$/.test(q)); if (!plaque) continue;
  const num = +plaque.slice(1), N = nb[num], rail = N.at(num), jx = JOINT[num]; let autre = de === plaque ? vers : de, B2, noeuds, inv = de !== plaque, fin = jx, suite = [];
  const S = SUITE[num] || [0.42, []];
  if (jx) { const q = rail.find((w) => w.p.x < jx).p.clone(); q.x = jx; joints[num - 15] = plusM(q, -1).toArray().map(r4); const d = 0.0143 * 0.9; P[`k${num - 14}`] = { p: q.clone().setX(q.x + d), d: new V3(1, 0, 0), male: true }; P[`j${num - 14}`] = { p: q.clone().setX(q.x - d), d: new V3(-1, 0, 0), male: true }; B2 = P[`k${num - 14}`]; fin = jx + 0.10; }
  else { B2 = P[autre] || { p: x.b.slice(0, 3), d: x.b.slice(3) }; if (inv) B2 = P[autre] || { p: x.a.slice(0, 3), d: x.a.slice(3) }; fin = S[0]; suite = S[1].map((q) => ({ p: V(q) })); }
  noeuds = rail.filter((w, i) => i >= 4 && i % 8 === 4 && w.p.x > fin); 
  const y = trace(id, P[plaque], B2, [...noeuds, ...suite], { vb: jx ? null : num === 5 ? x.vb : null });
  poserB(id, inv ? { ...y, a: y.b, b: y.a, va: y.vb, vb: y.va, na: y.nb, nb: false, p: y.p.reverse() } : y);
}
// --- des joints aux distributeurs : la case continue, puis chaque boyau plonge dans son orifice
for (const id of L) {
  const [de, vers] = id.split('>'), j = [de, vers].find((q) => /^j\d+$/.test(q)); if (!j) continue; const num = +j.slice(1) + 14, N = nb[num], autre = de === j ? vers : de, x = DATA.boyaux[id];
  const B2 = P[autre] || (de === j ? { p: x.b.slice(0, 3), d: x.b.slice(3) } : { p: x.a.slice(0, 3), d: x.a.slice(3) }), s0 = JOINT[num] - 0.10, rail = N.at(num).filter((w, i) => i % 8 === 4 && w.p.x < s0 && w.p.x > 0.40);
  const suite = num === 26 ? [[0.22, 1.33, -0.42], [0.05, 1.46, -0.28], [-0.12, 1.50, -0.2], [-0.34, 1.50, -0.17]].map((q) => ({ p: V(q) })) : [];
  const y = trace(id, P[j], B2, [...(num >= 20 && num < 24 ? [] : rail), ...suite], { vb: num === 26 ? x.vb : null }), inv = de !== j;
  poserB(id, inv ? { ...y, a: y.b, b: y.a, va: y.vb, vb: y.va, na: y.nb, nb: false, p: y.p.reverse() } : y);
}
// --- devant les plaques : sortie droite, passage au dehors du chariot, puis le bout déjà poli côté mât
for (const id of L) if (/^c\d+>/.test(id)) {
  const i = +id.slice(1).split('>')[0], x = DATA.boyaux[id], r = RB[x.t], A = P[`c${i}`], s = CLOISON[i - 1].s, a = bout(A, r, null, false), Q = []; for (let k = 0; k < x.p.length; k += 3) Q.push(V(x.p.slice(k, k + 3)));
  const xc = i >= 20 && i <= 23 ? 1.78 : i <= 5 ? 2.06 : 2.0; let k = Q.findIndex((q) => q.x > xc); k = Math.min(k, Q.length - 5); const col = Math.abs(V(A.p).z) > 0.27 ? 1 : 0, c0 = Q[k], t0 = Q[k + 1].clone().sub(c0).normalize();
  const h = V(A.p), via = [{ p: new V3(1.625, h.y - 0.004, s * (0.335 + col * 0.035 + (r > 0.012 ? 0.01 : 0))) }, { p: new V3(1.80, h.y * 0.6 + c0.y * 0.4, s * (0.40 + col * 0.03)) }];
  const l = tang([{ p: a.fin, t: a.d }, ...via, { p: c0, t: t0 }]); if (l.length > 3) l[1].t = new V3(0.72, 0, s * 0.69).normalize();
  poserB(id, { a: a6(A), va: null, na: false, p: [a.p, a.p.clone().lerp(a.fin, 0.5), ...courbe(l, r), ...Q.slice(k + 1)] });
}
const T = readFileSync(F, 'utf8').split('\n');
for (const [id, y] of ecrire) { const d = `${JSON.stringify(id)}: `, i = T.findIndex((q) => q.startsWith(d)); const z = { ...DATA.boyaux[id], ...y, p: y.p.flatMap((p) => p.toArray().map(r4)) }; T[i] = d + JSON.stringify(z) + (T[i].endsWith(',') ? ',' : ''); }
writeFileSync(F, T.join('\n'));
let S = readFileSync(FA, 'utf8'); S = S.replace(/"joints":\[\[.*?\]\],/, '').replace('DATA = {', `DATA = {"joints":${JSON.stringify(joints)},`); writeFileSync(FA, S);
console.log(`${ecrire.length} boyaux rangés`);
