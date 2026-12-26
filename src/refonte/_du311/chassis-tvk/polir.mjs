// Dernière passe sur les tracés, après calculer.mjs : tous les boyaux de P010 (châssis, machine, avance) sont pris ensemble, et chacun est
// déplacé par petites bosses lisses tant que cela diminue son coût : entrer dans une pièce ou un autre boyau, plier à moins de 4,3 rayons,
// monter plus haut que ses deux bouts, sortir du flanc de la machine, être long. Les bouts ne bougent pas.
//   node src/refonte/_du311/chassis-tvk/polir.mjs [passes=6] [essais=2500]      (CACHE=fichier : points de surface ; ESSAI=1 : n'écrit rien ; TOUS=1 : passe aussi sur les boyaux sans défaut)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311/index.js';
import { surfaces } from './voxels.mjs';
import { DATA } from './boyaux.data.js';
import { DATA as DAV } from '../avance-tvk/boyaux.data.js';
import { RB, REMPLACE } from './liens.js';
import { LIENS as LAV, RB as RAV } from '../avance-tvk/reseau.js';
import { monterAvant } from './machine.js';

const PASSES = +(process.argv[2] || 6), ESSAIS = +(process.argv[3] || 2500), V3 = THREE.Vector3, t0 = Date.now(), dire = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4), ...a);
const m = buildProcedural(B, 'P010', { ensemble: true, lev: 0, brut: true }); m.root.updateMatrixWorld(true);
const pose = monterAvant.pose, F = [];
const lire = (a, d = [0, 0, 0]) => { const q = []; for (let i = 0; i < a.length; i += 3) q.push(new V3(a[i] + d[0], a[i + 1] + d[1], a[i + 2] + d[2])); return q; };
for (const [id, x] of Object.entries(DATA.boyaux)) F.push({ id, r: RB[x.t], src: 'c', brut: lire(x.p), nappe: /(^|>)[mc]\d+|^P322.sortieAir/.test(id) }); // nappes de nappes.mjs : elles gardent leur rang
for (const l of LAV) if (!REMPLACE.has(l.id)) F.push({ id: l.id, r: RAV[l.t], src: 'a', brut: lire(DAV.points[l.id], pose), doux: /^P058|^P032/.test(l.id) });
// ------------------------------------------------ pièces : points de surface en cellules de 2 cm
const H = 0.02, cle = (x, y, z) => ((Math.floor(x / H) + 400) * 1048576) + ((Math.floor(y / H) + 100) * 1024) + Math.floor(z / H) + 200, NU = new Map(), vu = new Set(); let np = 0;
const met = (x, y, z) => { const k = (Math.round(x * 220) + 2000) * 4194304 + (Math.round(y * 220) + 200) * 2048 + Math.round(z * 220) + 800; if (vu.has(k)) return; vu.add(k); const c = cle(x, y, z); let l = NU.get(c); if (!l) NU.set(c, l = []); l.push(x, y, z); np++; };
const aOter = []; m.root.traverse((o) => { if (!o.isMesh) return; const u = o.userData, g = o.geometry.userData || {}; if (u.boyau || DATA.boyaux[`${u.circuitFrom}>${u.circuitTo}`] || DATA.boyaux[`${g.circuitFrom}>${g.circuitTo}`]) aOter.push(o); });
/** Brides de la boucle (P156 rép. 7) : les boyaux passent dans leurs trous, serrés ; elles ne les repoussent pas. */
m.root.traverse((o) => { if (o.userData.partRef === '7') { let q = o.parent; while (q && !q.userData.assemblyId) q = q.parent; if (q?.userData.assemblyId === 'P156') aOter.push(o); } });
for (const o of aOter) o.parent.remove(o);
// aspiration de P212 : la gaine n'a pas de circuit, elle est reconnue à ses bouts
m.root.traverse((o) => { if (o.isMesh && [].concat(o.material)[0]?.name === 'hose') { const p = o.geometry.attributes.position, a = new V3(), n = p.count; if (n > 60) for (const f of F) if (f.r > 0.03 && f.src === 'c' && !f.ote) { a.set(0, 0, 0); const w = new V3(); for (let i = 0; i < 14; i++) a.add(w.fromBufferAttribute(p, i)); a.divideScalar(14).applyMatrix4(o.matrixWorld); if (a.distanceTo(f.brut[0]) < 0.004) { f.ote = o; } } } });
for (const f of F) if (f.ote) f.ote.parent?.remove(f.ote);
surfaces(m.root, 0.005, met); vu.clear();
dire(`${F.length} boyaux, ${np} points, ${aOter.length} gaines retirées`);
const dPiece = (x, y, z, R) => { let b = R * R; const i0 = Math.floor((x - R) / H), i1 = Math.floor((x + R) / H), j0 = Math.floor((y - R) / H), j1 = Math.floor((y + R) / H), k0 = Math.floor((z - R) / H), k1 = Math.floor((z + R) / H); for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (let k = k0; k <= k1; k++) { const l = NU.get(((i + 400) * 1048576) + ((j + 100) * 1024) + k + 200); if (l) for (let s = 0; s < l.length; s += 3) { const d = (l[s] - x) ** 2 + (l[s + 1] - y) ** 2 + (l[s + 2] - z) ** 2; if (d < b) b = d; } } return Math.sqrt(b); };
// ------------------------------------------------ boyaux : points également espacés, grille commune de 6 cm
const T0 = 0.06, BO = new Map(), cb = (p) => ((Math.floor(p.x / T0) + 100) * 1048576) + ((Math.floor(p.y / T0) + 100) * 1024) + Math.floor(p.z / T0) + 100;
const poserB = (f) => { f.p.forEach((q, i) => { const k = cb(q); let s = BO.get(k); if (!s) BO.set(k, s = new Set()); s.add(q); q.f = f; q.i = i; q.k = k; }); }, oterB = (f) => { for (const q of f.p) BO.get(q.k)?.delete(q); };
for (const f of F) {
  const c = new THREE.CatmullRomCurve3(f.brut, false, 'centripetal'), L = c.getLength(); f.pas = Math.max(0.0095, 0.95 * f.r); f.n = Math.max(10, Math.round(L / f.pas)); f.p = c.getSpacedPoints(f.n); f.pas = L / f.n;
  f.fx = Math.max(1, Math.ceil((3.6 * f.r) / f.pas)); f.hors = Math.ceil((4.4 * f.r) / f.pas); f.o = f.p.map((q) => q.clone()); f.memo = new Map(); f.ym = Math.max(f.brut[0].y, f.brut.at(-1).y) + 0.05; f.zm = Math.max(0.90, Math.abs(f.brut[0].z) + 0.05, Math.abs(f.brut.at(-1).z) + 0.05);
}
F.forEach(poserB);
const a = new V3(), b = new V3();
/** Coût du point i (et ses mesures : e enfoncement, R rayon de pli). */
/** Deux boyaux qui partent de raccords voisins se touchent près du raccord : normal. */
const voisins = (f, G) => { const m = 5 * Math.max(f.r, G.r); return [f.p[0], f.p[f.n]].some((x) => x.distanceTo(G.p[0]) < m || x.distanceTo(G.p[G.n]) < m); };
const M0 = { e: 0, R: 99, x: null };
function point(f, i, P = f.p) {
  const { r, n } = f, q = P[i]; let w = 0; M0.e = 0; M0.R = 99; M0.x = null; const libre = i > f.hors && i < n - f.hors;
  if (i > 0 && i < n) { a.copy(q).sub(P[i - 1]); b.copy(P[i + 1]).sub(q); const la = a.length(), lb = b.length(); w += (la + lb) * (f.doux || f.nappe ? 0.5 : 1.6); const t = (la + lb) / 2 / Math.max(1e-4, a.angleTo(b)) / r; M0.R = t; if (t < 4.5) w += (4.5 - t) ** 2 * 0.35; const u = (la - f.pas) / f.pas; w += u * u * 0.05 + (u > 0.15 ? 30 * (u - 0.15) ** 2 : 0); }
  if (i > 1 && i < n - 1) { a.copy(q).sub(P[i - 2]); b.copy(P[i + 2]).sub(q); const t = (a.length() + b.length()) / 2 / Math.max(1e-4, a.angleTo(b)) / r; if (t < M0.R) M0.R = t; if (t < 4.7) w += (4.7 - t) ** 2 * 0.5; }
  if (q.y > f.ym) w += (q.y - f.ym) * (f.src === 'a' ? 0.1 : 1.1) * f.pas / 0.02; const z = Math.abs(q.z); if (z > f.zm && f.src === 'c') w += (z - f.zm) * 5 * f.pas / 0.02;
  if (f.doux || f.nappe) { const e = q.distanceTo(f.o[Math.min(n, i)]); w += f.nappe ? e * 1.2 + e * e * 25 : e * 0.4; }
  if (libre) { const R = r + 0.012, k = Math.round(q.x * 400) * 67108864 + Math.round(q.y * 400) * 8192 + Math.round(q.z * 400); let d = f.memo.get(k); if (d === undefined) { d = dPiece(Math.round(q.x * 400) / 400, Math.round(q.y * 400) / 400, Math.round(q.z * 400) / 400, R); f.memo.set(k, d); }
    const e = r + 0.0022 - d; if (e > 0) { w += 0.4 * (e / r) + 14 * (e / r) ** 2; if (e - 0.0022 > M0.e) { M0.e = e - 0.0022; M0.x = 'pièce'; } } }
  const X = Math.floor(q.x / T0), Y = Math.floor(q.y / T0), Z = Math.floor(q.z / T0);
  if (i > f.fx) for (let u = -1; u <= 1; u++) for (let v = -1; v <= 1; v++) for (let s = -1; s <= 1; s++) { const h = BO.get(((X + u + 100) * 1048576) + ((Y + v + 100) * 1024) + Z + s + 100); if (h) for (const g of h) { if (g.f === f) continue; const G = g.f, bo = g.i < G.hors || g.i > G.n - G.hors; if (!libre && bo && voisins(f, G)) continue; const S = r + G.r + 0.0022, dx = q.x - g.x, dy = q.y - g.y, dz = q.z - g.z, l2 = dx * dx + dy * dy + dz * dz;
    if (l2 >= (S + 0.006) ** 2) continue; // distance au segment voisin
    let l = Math.sqrt(l2); const g2 = G.p[g.i + 1]; if (g2) { const ex = g2.x - g.x, ey = g2.y - g.y, ez = g2.z - g.z, k = (dx * ex + dy * ey + dz * ez) / (ex * ex + ey * ey + ez * ez || 1); if (k > 0 && k < 1) l = Math.sqrt(Math.max(0, l2 - k * k * (ex * ex + ey * ey + ez * ez))); }
    const e = S - l; if (e > 0) { const mr = Math.min(r, G.r); w += 0.3 * (e / mr) + 9 * (e / mr) ** 2; if (e - 0.0022 > M0.e) { M0.e = e - 0.0022; M0.x = G.id; } } } }
  return w;
}
const mesure = (f) => { let e = 0, R = 99, x = null, w = 0, ou = null; for (let i = 0; i <= f.n; i++) { w += point(f, i); if (M0.e > e) { e = M0.e; x = M0.x; ou = f.p[i]; } if (i > f.fx - 1 && i < f.n - f.fx + 1 && M0.R < R) R = M0.R; } return Object.assign(f, { e, R, x, w, ou }); };
const al = Math.random, gauss = () => { let s = 0; for (let i = 0; i < 4; i++) s += al(); return (s - 2) * 1.2; };
/** Bosses lisses, au hasard ; on garde ce qui baisse le coût. */
function polir(f, essais) {
  const { n, fx, p } = f, C = new Float64Array(n + 1); for (let i = 0; i <= n; i++) C[i] = point(f, i);
  const Q = p.map((q) => q.clone()), d = new V3(); let gagne = 0; const pires = () => { let s = 0; for (let i = 0; i <= n; i++) s += C[i]; let t = al() * s; for (let i = 0; i <= n; i++) { t -= C[i]; if (t <= 0) return i; } return n >> 1; };
  for (let k = 0; k < essais; k++) {
    const l = Math.max(3, Math.round(Math.min(n / 2, (3 + al() ** 2 * 40)))), c = Math.min(n - fx - 1, Math.max(fx + 1, (al() < 0.7 ? pires() : Math.floor(al() * n)) + Math.round(gauss() * l * 0.4))), i0 = Math.max(fx + 1, c - l), i1 = Math.min(n - fx - 1, c + l); if (i1 <= i0) continue;
    const lisse = al() < 0.25; if (!lisse) { const g = 10 ** (-3.4 + al() * 2.1); d.set(gauss(), gauss(), gauss()).multiplyScalar(Math.min(g, l * f.pas * 0.5)); }
    const force = al();
    for (let i = i0; i <= i1; i++) { const u = i < c ? (i - i0 + 1) / (c - i0 + 1) : (i1 - i + 1) / (i1 - c + 1), h = u * u * (3 - 2 * u); if (lisse) { const j = Math.min(i - 0, n - i, 3); Q[i].copy(p[i]).multiplyScalar(1 - force * h).addScaledVector(p[i - j], force * h / 2).addScaledVector(p[i + j], force * h / 2); } else Q[i].copy(p[i]).addScaledVector(d, h); }
    let av = 0, ap = 0; const j0 = Math.max(0, i0 - 2), j1 = Math.min(n, i1 + 2), N = []; for (let j = j0; j <= j1; j++) av += C[j]; for (let j = j0; j <= j1 && ap < av; j++) { const w = point(f, j, Q); N.push(w); ap += w; }
    if (ap < av - 1e-6) { for (let i = i0; i <= i1; i++) p[i].copy(Q[i]); for (let j = j0; j <= j1; j++) C[j] = N[j - j0]; gagne += av - ap; } else for (let i = i0; i <= i1; i++) Q[i].copy(p[i]);
  }
  oterB(f); poserB(f); return gagne;
}
const etat = (q) => { F.forEach(mesure); const c = F.filter((f) => f.e > 0.0015), z = F.filter((f) => f.R < 4); dire(q, `: ${c.length} boyaux touchent (${c.filter((f) => f.e > 0.35 * f.r).length} de plus d'un tiers de rayon), ${z.length} plis sous 4 r (${z.filter((f) => f.R < 3).length} sous 3), ${F.reduce((s, f) => s + f.p.reduce((u, x, i) => (i ? u + x.distanceTo(f.p[i - 1]) : 0), 0), 0).toFixed(0)} m`); };
etat('avant'); if (process.env.VOIR) for (const f of F) if (process.env.VOIR.split(',').some((v) => f.id.includes(v))) f.p.forEach((q, i) => { point(f, i); console.log(f.id, i, f.n, f.fx, f.hors, q.toArray().map((v) => v.toFixed(3)).join(' '), (dPiece(q.x, q.y, q.z, f.r + 0.012) * 1000).toFixed(1), M0.R.toFixed(1)); });
for (let k = 0; k < PASSES; k++) { const l = F.filter((f) => (process.env.TOUS && k < 2) || f.e > 0.0008 || f.R < 4.05).sort((x, y) => y.e / y.r - x.e / x.r); for (const f of l) { oterB(f); poserB(f); polir(f, ESSAIS); mesure(f); } etat(`passe ${k + 1}, ${l.length} repris`); }
for (const f of F.filter((x) => x.e > 0.0015 || x.R < 4).sort((x, y) => y.e / y.r - x.e / x.r)) console.log(' ', f.id.padEnd(46), `${(f.e * 1000).toFixed(1)} mm (${(f.e / f.r).toFixed(2)} r) ${f.x || ''} à ${f.ou ? f.ou.toArray().map((v) => v.toFixed(2)).join(' ') : ''} pli ${f.R.toFixed(1)}`);
if (!process.env.ESSAI) {
  const r4 = (v) => Math.round(v * 1e4) / 1e4, FC = new URL('./boyaux.data.js', import.meta.url), FA = new URL('../avance-tvk/boyaux.data.js', import.meta.url);
  const L = readFileSync(FC, 'utf8').split('\n'); let S = readFileSync(FA, 'utf8');
  for (const f of F) {
    // un point sur deux là où la courbe passe quand même à moins de 4 % du rayon du point retiré ; les extrémités restent celles du raccord
    const P = f.p, inutile = (i) => i % 2 && a.copy(P[i - 1]).add(P[i + 1]).multiplyScalar(9 / 16).addScaledVector(P[i - 3], -1 / 16).addScaledVector(P[i + 3], -1 / 16).distanceTo(P[i]) < 0.04 * f.r;
    const q = P.filter((_, i) => i <= f.fx + 1 || i >= f.n - f.fx - 1 || !inutile(i)); q[0] = f.brut[0]; q[q.length - 1] = f.brut.at(-1);
    if (f.src === 'c') { const d = `${JSON.stringify(f.id)}: `, i = L.findIndex((x) => x.startsWith(d)), v = L[i].endsWith(','), y = JSON.parse(L[i].slice(d.length, v ? -1 : undefined)); y.p = q.flatMap((p) => p.toArray().map(r4)); L[i] = d + JSON.stringify(y) + (v ? ',' : ''); }
    else { const d = `"${f.id}":[`, i = S.indexOf(d), j = S.indexOf(']', i); S = `${S.slice(0, i)}${d}${q.flatMap((p) => p.toArray().map((v, k) => r4(v - pose[k]))).join(',')}${S.slice(j)}`; }
  }
  writeFileSync(FC, L.join('\n')); writeFileSync(FA, S); dire('écrit');
}
