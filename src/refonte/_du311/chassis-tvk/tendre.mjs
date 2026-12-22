// Repose un boyau nommé entre ses prises d'aujourd'hui, par les passages donnés, sans recalculer les autres ; polir.mjs l'ajuste ensuite.
//   node src/refonte/_du311/chassis-tvk/tendre.mjs '<départ>arrivée>[|x,y,z;x,y,z…[|coude départ x,y,z|coude arrivée x,y,z]]' …
// Sans passage : une seule courbe. Coude : direction de sortie, « 0 » pour un bout droit, vide pour garder. À lancer dès qu'une prise bouge :
//   node …/tendre.mjs perimes    donne la liste des boyaux dont une prise n'est plus à sa place.
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311/index.js';
import { toutesPrises, prisesMoteur } from './montage.js';
import { prisesTe14 } from './chassis.js';
import { RB, LIENS } from './liens.js';
import { toutes, NUS } from '../avance-tvk/reseau.js';
import { monterAvant } from './machine.js';
import { bout, te } from './reseau.js';
import { DATA } from './boyaux.data.js';
const V = (a) => (a.isVector3 ? a.clone() : new THREE.Vector3(...a)), r4 = (v) => Math.round(v * 1e4) / 1e4;
const m = buildProcedural(B, 'P010', { ensemble: true, sansBoyaux: true, lev: 0, brut: true }); m.root.updateMatrixWorld(true);
const P = { ...toutesPrises(m.root), ...prisesMoteur(), ...prisesTe14() };
for (const l of LIENS) if (l.av) for (const k of [l.a, l.b]) if (!/^(c|m|j|k)\d+$|^P322/.test(k)) { const q = toutes()[k]; P[k] = { p: V(q.p).add(V(monterAvant.pose)), d: V(q.d), male: !NUS.test(k) }; }
for (const t of DATA.tes) { const q = P[t.k]; if (q) { t.q = [...V(q.p).toArray(), ...V(q.d).toArray()].map(r4); te(q, t.t, t.dirs, t.nue).q.forEach((z, i) => { P[`${t.k}/${i + 1}`] = z; }); } }
const a6 = (q, x) => (q ? [...V(q.p).toArray(), ...V(q.d).toArray()].map(r4) : x), loin = (u, v) => u.some((c, i) => Math.abs(c - v[i]) > 0.0015);
const F = new URL('./boyaux.data.js', import.meta.url), L = readFileSync(F, 'utf8').split('\n'), dir = (s, x) => (s === undefined || s === '' ? x : s === '0' ? null : s.split(',').map(Number));
if (process.argv[2] === 'perimes') { for (const [id, x] of Object.entries(DATA.boyaux)) { const [a, b] = id.split('>'), u = loin(a6(P[a], x.a), x.a), v = loin(a6(P[b], x.b), x.b); if (u || v) console.log(id, u ? 'départ' : '', v ? 'arrivée' : ''); } }
else {
  for (const arg of process.argv.slice(2)) {
    const [id, via, ca, cb] = arg.split('|'), x = DATA.boyaux[id]; if (!x) { console.log('inconnu', id); continue; }
    const [na, nb] = id.split('>'), r = RB[x.t], nu = x.c === 'asp', y = { ...x, a: a6(P[na], x.a), b: a6(P[nb], x.b), va: dir(ca, x.va), vb: dir(cb, x.vb) };
    const f = (q, v, n) => { const p = q.slice(0, 3), d = V(q.slice(3)).normalize(); return nu ? { p: V(p), d, fin: V(p).addScaledVector(d, 0.05) } : bout({ p, d }, r, v, n); }, A = f(y.a, y.va, y.na), Z = f(y.b, y.vb, y.nb);
    const pts = [A.fin, ...(via ? via.split(';').map((s) => V(s.split(',').map(Number))) : []), Z.fin], T = pts.map((p, i) => (i ? (i < pts.length - 1 ? pts[i + 1].clone().sub(pts[i - 1]).normalize() : Z.d.clone().negate()) : A.d)), o = [A.p, A.p.clone().lerp(A.fin, 0.5)];
    for (let i = 1; i < pts.length; i++) { const l = pts[i].distanceTo(pts[i - 1]) * 0.4, c = new THREE.CubicBezierCurve3(pts[i - 1], pts[i - 1].clone().addScaledVector(T[i - 1], l), pts[i].clone().addScaledVector(T[i], -l), pts[i]), n = Math.max(3, Math.ceil(c.getLength() / Math.max(0.02, r * 1.5))); for (let k = i > 1 ? 1 : 0; k <= n; k++) o.push(c.getPoint(k / n)); }
    o.push(Z.p.clone().lerp(Z.fin, 0.5), Z.p); y.p = o.flatMap((p) => p.toArray().map(r4));
    const d = `${JSON.stringify(id)}: `, i = L.findIndex((s) => s.startsWith(d)); L[i] = d + JSON.stringify(y) + (L[i].endsWith(',') ? ',' : ''); console.log('posé', id);
  }
  const i = L.findIndex((s) => s.startsWith('tes:')); L[i] = `tes: ${JSON.stringify(DATA.tes)},`; writeFileSync(F, L.join('\n'));
}
