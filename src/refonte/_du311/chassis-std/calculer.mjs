// Écrit boyaux.data.js : tracé de chaque boyau de liens.js, d'une vraie prise à l'autre, sur la machine montée (méthode de
// ../chassis-tvk/calculer.mjs : cellules de 2 cm, chemin le moins coûteux hors des pièces et des roues, faisceaux, assouplissement).
//   CACHE=/tmp/x.json node src/refonte/_du311/chassis-std/calculer.mjs     (quelques minutes ; le cache garde les chemins inchangés)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311-std/index.js';
import { surfaces } from '../chassis-tvk/voxels.mjs';
import { toutesPrises } from './montage.js';
import { LIENS as TOUS, TES, NOEUDS, RB as RBL, CIRCUITS } from './liens.js';
import { GRAISSE, REGLES } from './reglages.js';
import { RETRACES, prisesRetraces, retracer } from './retraces.js';
import { bout, te } from '../chassis-tvk/reseau.js';
import { noeud } from './reseau.js';

const RB = { 2: 0.0045, ...RBL }, t0 = Date.now(), dire = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5), ...a), V3 = THREE.Vector3;
const V = (a) => (a.isVector3 ? a.clone() : new V3(...a)), f4 = (v) => Math.round(v * 1e4) / 1e4;
// feuille qui porte le boyau : P164 si les deux bouts y sont, P208 si aucun n'est ailleurs, sinon la machine P010
const DE164 = /^P(164|168|178|182|186|188|194|196|200|202)[BH]?\./, DE010 = /^P(028|156|416)\./, groupe = ({ a, b }) => { const g = [a, b].map((k) => (DE164.test(k) ? 'g' : DE010.test(k) ? 'm' : 'c')); return g[0] === g[1] ? g[0] : 'm'; };
const LIENS = [...TOUS.filter((l) => !l.deja && l.id !== 'P292.tuyau_ar_avant>P292.tuyau_av_arriere'), ...GRAISSE, ...RETRACES].map((l) => ({ ...l, ou: l.t === 2 || l.ou === 'r' ? l.ou : groupe(l), ...(REGLES[l.id] || {}) })).filter((l) => !l.omis);
const m = buildProcedural(B, 'P010', { ensemble: true, sansBoyaux: true, brut: true }); retracer(m.root, true); m.root.updateMatrixWorld(true);
const P = toutesPrises(m.root); prisesRetraces(P); for (const [k, n] of Object.entries(NOEUDS)) noeud(n, RB[n.t]).q.forEach((q, i) => { P[`${k}/${i + 1}`] = q; });
const absents = new Set(); for (const l of LIENS) for (const k of [l.a, l.b]) { const te0 = TES.find(([x]) => k.startsWith(`${x}/`)); if (!P[te0 ? te0[0] : k]) absents.add(`${k}   (${l.a} > ${l.b})`); }
if (absents.size) { console.log([...absents].join('\n')); if (process.argv[2] === 'prises') process.exit(1); }
if (process.argv[2] === 'prises') { console.log(`${LIENS.length} boyaux, toutes les prises existent`); process.exit(0); }
for (let i = LIENS.length - 1; i >= 0; i--) if ([LIENS[i].a, LIENS[i].b].some((k) => !P[TES.find(([x]) => k.startsWith(`${x}/`))?.[0] || k])) LIENS.splice(i, 1);
// --------------------------------------------------------------- volumes
const PAS = 0.02, X0 = -4.5, Y0 = 0, Z0 = -1.3, NX = 505, NY = 190, NZ = 130, N = NX * NY * NZ, SX = NY * NZ, SY = NZ;
const idx = (x, y, z) => { const i = Math.floor((x - X0) / PAS), j = Math.floor((y - Y0) / PAS), k = Math.floor((z - Z0) / PAS); return i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ ? -1 : i * SX + j * SY + k; };
const cx = (c) => X0 + (Math.floor(c / SX) + 0.5) * PAS, cy = (c) => Y0 + ((Math.floor(c / SY) % NY) + 0.5) * PAS, cz = (c) => Z0 + ((c % NZ) + 0.5) * PAS;
const seau = new Map(), S = [];
const fin = (x, y, z) => { const k = Math.round(x * 125) * 4e6 + Math.round(y * 125) * 2000 + Math.round(z * 125); if (seau.has(k)) return; seau.set(k, 1); S.push(x, y, z); };
surfaces(m.root, 0.009, fin); for (const n of Object.values(NOEUDS)) surfaces(noeud(n, RB[n.t]).objet, 0.009, fin);
const tes = [];
const proche = new Int32Array(N).fill(-1), D = new Float32Array(N).fill(9);
{ const file = []; for (let s = 0; s < S.length; s += 3) { const c = idx(S[s], S[s + 1], S[s + 2]); if (c < 0) continue; const d = Math.hypot(S[s] - cx(c), S[s + 1] - cy(c), S[s + 2] - cz(c)); if (d < D[c]) { if (proche[c] < 0) file.push(c); D[c] = d; proche[c] = s; } }
  for (let h = 0; h < file.length; h++) { const c = file[h]; if (D[c] > 0.14) continue; const x = cx(c), y = cy(c), z = cz(c), s = proche[c];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) { if (!a && !b && !e) continue; const n = idx(x + a * PAS, y + b * PAS, z + e * PAS); if (n < 0) continue; const d = Math.hypot(S[s] - cx(n), S[s + 1] - cy(n), S[s + 2] - cz(n)); if (d < D[n] - 1e-6) { D[n] = d; proche[n] = s; file.push(n); } } } }
// dedans des pièces pleines ou fermées, sans prise : interdit (la surface seule ne le dit pas)
{ const lab = new Int32Array(N), file = new Int32Array(N), utiles = new Set(LIENS.flatMap((l) => [l.a, l.b]).flatMap((k) => { const q = P[k] || P[k.split('/')[0]]; return [0.03, 0.06, 0.1].map((t) => { const p = V(q.p).addScaledVector(V(q.d), t); return idx(p.x, p.y, p.z); }); })); let n = 0, pleins = 0;
  for (let c0 = 0; c0 < N; c0++) { if (lab[c0] || D[c0] < 0.0115) continue; n++; let h = 0, t = 0, sert = c0 === 0; lab[c0] = n; file[t++] = c0;
    while (h < t) { const c = file[h++]; if (utiles.has(c)) sert = true; const z = c % NZ, y = Math.floor(c / SY) % NY, x = Math.floor(c / SX); for (const [ok, e] of [[z > 0, -1], [z < NZ - 1, 1], [y > 0, -SY], [y < NY - 1, SY], [x > 0, -SX], [x < NX - 1, SX]]) if (ok && !lab[c + e] && D[c + e] >= 0.0115) { lab[c + e] = n; file[t++] = c + e; } }
    if (!sert && t < 60000) { for (let i = 0; i < t; i++) D[file[i]] = 0; pleins += t; } }
  dire(`${n} volumes, ${pleins} cellules pleines`); }
// tous les points de surface, rangés par cellule : distance exacte pour le dernier assouplissement et le bilan
const tete = new Int32Array(N + 1), rang = new Int32Array(S.length / 3); { const ou = new Int32Array(S.length / 3); for (let s = 0; s < ou.length; s++) { ou[s] = idx(S[3 * s], S[3 * s + 1], S[3 * s + 2]); if (ou[s] >= 0) tete[ou[s] + 1]++; } for (let c = 0; c < N; c++) tete[c + 1] += tete[c]; const pl = tete.slice(); for (let s = 0; s < ou.length; s++) if (ou[s] >= 0) rang[pl[ou[s]]++] = 3 * s; }
const exact = (q, large = 0.02) => { let m = 1e9, r = -1; const i0 = Math.ceil(large / PAS); for (let a = -i0; a <= i0; a++) for (let b = -i0; b <= i0; b++) for (let e = -i0; e <= i0; e++) { const c = idx(q.x + a * PAS, q.y + b * PAS, q.z + e * PAS); if (c < 0) continue; for (let k = tete[c]; k < tete[c + 1]; k++) { const s = rang[k], x = S[s] - q.x, y = S[s + 1] - q.y, z = S[s + 2] - q.z, l = x * x + y * y + z * z; if (l < m) { m = l; r = s; } } } return r; };
dire(`${S.length / 3} points de surface`);
const ROUES = [1.605, -1.605].flatMap((x) => [1, -1].map((c) => [x - 0.60, x + 0.60, 0, 1.14, c > 0 ? 0.72 : -1.1, c > 0 ? 1.1 : -0.72]));
// dehors des capots, du couvercle des bancs et du dessous : interdit, repoussé vers l'intérieur [volume, axe, valeur]
const DEHORS = [[[-2.4, 2.0, 0, 0.37, -0.72, 0.72], 'y', 0.375],
  // derrière la porte de P234 (face intérieure z 0,928), flanc gauche du module cabine, dessus de P326
  [[-1.08, -0.12, 0.75, 1.6, 0.916, 1.3], 'z', 0.912], [[-1.1, -0.1, 0.3, 0.95, -1.3, -0.665], 'z', -0.66], [[-1.1, -0.1, 0.95, 1.33, -1.3, -0.61], 'z', -0.60], [[0.0, 0.75, 1.64, 2.0, -0.6, 0.3], 'y', 1.63],
  [[0.95, 1.95, 1.503, 1.64, -0.86, 0.86], 'y', 1.498], [[-3.75, -1.05, 2.055, 2.4, -0.9, 0.9], 'y', 2.05], ...[1, -1].map((c) => [[-4, -1.05, 1.05, 2.1, c > 0 ? 0.888 : -1.3, c > 0 ? 1.3 : -0.888], 'z', c * 0.883])];
const dans = (x, y, z, b) => x > b[0] && x < b[1] && y > b[2] && y < b[3] && z > b[4] && z < b[5];
const H = new Float32Array(N).fill(9); // distance au boyau déjà posé le plus proche (moins son rayon)
const cout = (c, r) => {
  const d = D[c] - r, h = H[c] - r, x = cx(c), y = cy(c), z = cz(c); let w = 1;
  if (d < 0.003) w += d < -0.6 * r ? 420 : 170; else if (d < 0.009) w += 9; else if (d < 0.018) w += 1.5; else if (D[c] > 0.035 + r) w += Math.min(3.2, 0.4 + (D[c] - 0.035 - r) * 32);
  if (h < 0.001) w += h < -0.5 * r ? 110 : 30; else if (h < 0.03) w = Math.max(0.6, w * 0.6);
  if (Math.abs(z) > 0.9) w += 4; if (y < 0.22) w += 6; if (y > 1.95 && x < 3) w += 2; if (x > 4.0) w += 0.6; if (ROUES.some((b) => dans(x, y, z, b)) || DEHORS.some(([b]) => dans(x, y, z, b))) w += 300;
  return w;
};
// --------------------------------------------------------------- départs : droit, ou coude vers un axe
const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
function departs(q, r, force, vers) {
  const l = [], nue = !q.male;
  for (const v of force ? [force] : force === 0 ? [null] : [null, ...AXES.filter((a) => Math.abs(V(a).dot(q.d)) < 0.5)]) {
    const b = bout(q, r, v, nue), a = b.fin.clone().addScaledVector(b.d, 4 * r); let w = (v ? 0.55 : 0) + 0.25 * (1 - vers.clone().sub(a).normalize().dot(b.d));
    for (let i = 0; i <= 8; i++) { const p = b.p.clone().lerp(a.clone().addScaledVector(b.d, 0.02), i / 8), c = idx(p.x, p.y, p.z); if (c < 0) { w += 9; continue; } const d = D[c] - r; if (d < 0) w += Math.min(1, -d / r) * 0.12; if (H[c] < r) w += 0.15; if (ROUES.some((b) => dans(p.x, p.y, p.z, b))) w += 0.05; if (DEHORS.some(([b]) => dans(p.x, p.y, p.z, b))) w += 0.4; }
    l.push({ v, nue, b, a, w, c: idx(a.x, a.y, a.z) });
  }
  return l.filter((x) => x.c >= 0);
}
const G = new Float32Array(N), DE = new Int32Array(N), FAIT = new Uint8Array(N), MV = [];
for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) if (a || b || e) MV.push([a * SX + b * SY + e, Math.hypot(a, b, e) * PAS]);
function chemin(DA, DB, r) {
  G.fill(1e9); FAIT.fill(0); const hk = [], hv = []; let nb = 0;
  const pousser = (c, k) => { let i = nb++; while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = c; };
  const tirer = () => { const v = hv[0], k = hk[--nb], c = hv[nb]; let i = 0; for (;;) { let s = 2 * i + 1; if (s >= nb) break; if (s + 1 < nb && hk[s + 1] < hk[s]) s++; if (hk[s] >= k) break; hk[i] = hk[s]; hv[i] = hv[s]; i = s; } hk[i] = k; hv[i] = c; return v; };
  const but = DB[0].a, heur = (c) => Math.max(0, Math.hypot(cx(c) - but.x, cy(c) - but.y, cz(c) - but.z) - 0.15) * 1.7, fins = new Map(); let best = 1e9, bf = null;
  DA.forEach((d) => { if (d.w < G[d.c]) { G[d.c] = d.w; DE[d.c] = -1; d.src = true; pousser(d.c, d.w + heur(d.c)); } }); DB.forEach((d) => { const e = fins.get(d.c); if (!e || d.w < e.w) fins.set(d.c, d); });
  while (nb) {
    const k0 = hk[0], c = tirer(); if (FAIT[c]) continue; if (k0 >= best) break; FAIT[c] = 1; const e = fins.get(c); if (e && G[c] + e.w < best) { best = G[c] + e.w; bf = e; }
    const z = c % NZ, y = Math.floor(c / SY) % NY; if (z < 1 || z > NZ - 2 || y < 1 || y > NY - 2) continue;
    for (const [dn, l] of MV) { const n = c + dn; if (n < 0 || n >= N || FAIT[n]) continue; const g = G[c] + l * cout(n, r); if (g < G[n]) { G[n] = g; DE[n] = c; pousser(n, g + heur(n)); } }
  }
  const p = []; for (let c = bf.c; c >= 0; c = DE[c]) p.push(new V3(cx(c), cy(c), cz(c))); p.reverse();
  return { p, da: DA.reduce((a, d) => (d.c === idx(p[0].x, p[0].y, p[0].z) && (!a || d.w < a.w) ? d : a), null), db: bf, cout: best };
}
const marquer = (pts, r) => { for (const p of pts) for (let a = -5; a <= 5; a++) for (let b = -5; b <= 5; b++) for (let e = -5; e <= 5; e++) { const c = idx(p.x + a * PAS, p.y + b * PAS, p.z + e * PAS); if (c < 0) continue; const d = Math.hypot(cx(c) - p.x, cy(c) - p.y, cz(c) - p.z) - r; if (d < H[c]) H[c] = d; } };
// --------------------------------------------------------------- tés : le plan le mieux dégagé
for (const [k, t, dirs] of TES) {
  const q = P[k]; if (!q || !LIENS.some((x) => x.a.startsWith(`${k}/`) || x.b.startsWith(`${k}/`))) continue; let l = dirs;
  if (!l) { let bw = 1e9; for (const a of AXES) if (Math.abs(V(a).dot(q.d)) < 0.5) for (const b of AXES) if (Math.abs(V(b).dot(q.d)) < 0.5 && String(a) < String(b)) { const w = te(q, t, [a, b], !q.male).q.reduce((s, x) => s + [0.02, 0.05, 0.08].reduce((u, e) => { const p = x.p.clone().addScaledVector(x.d, e), c = idx(p.x, p.y, p.z); return u + (c < 0 ? 1 : Math.max(0, 0.03 - D[c])); }, 0), a.some((v, i) => v && b[i]) ? 0.004 : 0); if (w < bw) { bw = w; l = [a, b]; } } }
  const x = te(q, t, l, !q.male); x.q.forEach((z, i) => { P[`${k}/${i + 1}`] = z; });
  tes.push({ k, q: [...V(q.p).toArray().map(f4), ...V(q.d).toArray().map(f4)], t, dirs: l, nue: !q.male });
}
// --------------------------------------------------------------- tracés
const lot = [], ordre = LIENS.map((l, i) => ({ l, i })).sort((a, b) => b.l.t - a.l.t || a.i - b.i);
for (const { l } of ordre) for (const k of [l.a, l.b]) if (!P[k]) throw new Error(`Prise inconnue : ${k}`);
for (const { l } of ordre) for (const k of [l.a, l.b]) { const q = P[k]; marquer([V(q.p).addScaledVector(q.d, 0.02), V(q.p).addScaledVector(q.d, 0.045)], RB[l.t] * 1.3); } // place des raccords voisins
const CACHE = process.env.CACHE, garde = CACHE && existsSync(CACHE) ? JSON.parse(readFileSync(CACHE)) : {}, cle = (l) => JSON.stringify([l, P[l.a].d, P[l.b].d, P[l.a].p, P[l.b].p]);
for (const { l } of ordre) {
  const g = garde[cle(l)]; if (g) { const r = RB[l.t], pts = g.pts.map(V); marquer(pts, r); lot.push({ l, r, a: bout(P[l.a], r, g.va, g.na), b: bout(P[l.b], r, g.vb, g.nb), ...g, pts }); continue; }
  const r = RB[l.t]; let DA = departs(P[l.a], r, l.va, V(l.via?.[0] || P[l.b].p)), DB = departs(P[l.b], r, l.vb, V(l.via?.at(-1) || P[l.a].p)), pts = [], c = 0, da, db;
  const passages = (l.via || []).map((p) => [{ a: V(p), c: idx(...p), w: 0 }]); let de = DA;
  for (const s of [...passages, DB]) { const x = chemin(de, s, r); da ??= x.da; db = x.db; pts.push(...x.p); c += x.cout; de = [{ ...s[0], a: x.p.at(-1), c: x.db.c, w: 0 }]; }
  if (lot.length % 25 === 0) dire(`${lot.length} / ${ordre.length}`);
  marquer(pts, r); lot.push({ l, r, a: da.b, b: db.b, va: da.v, vb: db.v, na: da.nue, nb: db.nue, pts, c });
}
dire(`${lot.length} chemins`);
if (CACHE) writeFileSync(CACHE, JSON.stringify(Object.fromEntries(lot.map((b) => [cle(b.l), { va: b.va, vb: b.vb, na: b.na, nb: b.nb, c: b.c, pts: b.pts.map((p) => p.toArray().map(f4)) }]))));
// --------------------------------------------------------------- assouplissement
const v = new V3(), mm = new V3();
const courber = (b) => {
  const { r } = b, tetes = [b.a.p, b.a.fin], bouts = [b.b.fin, b.b.p]; let q = b.pts; for (let t = 0; t < 3; t++) q = q.map((p, i) => (i && i < q.length - 1 ? p.clone().multiplyScalar(2).add(q[i - 1]).add(q[i + 1]).multiplyScalar(0.25) : p));
  const c = new THREE.CatmullRomCurve3([...tetes, ...q.filter((_, i) => i % 2 === 0 || i === q.length - 1), ...bouts].filter((p, i, t) => !i || p.distanceTo(t[i - 1]) > 0.004), false, 'centripetal'), L = c.getLength();
  b.courbe = r > 0.03 ? 4.4 : r > 0.018 ? 5 : r > 0.014 ? 6 : 8; b.c = c; b.L = L;
};
lot.forEach(courber);
/** Points du boyau à l'écart voulu ; bouts tenus dans l'axe des douilles. */
function decouper(b, pas) {
  b.n = Math.max(8, Math.round(b.c.getLength() / pas)); b.seg = b.c.getLength() / b.n; b.p = b.c.getSpacedPoints(b.n); b.o = b.p.map((p) => p.clone()); b.fixe = new Set([0, b.n]);
  const k = Math.max(1, Math.round((3.8 * b.r) / b.seg)); b.kt = k; for (let j = 1; j <= k; j++) { b.p[j].copy(b.a.p).addScaledVector(b.a.d, b.seg * j); b.p[b.n - j].copy(b.b.p).addScaledVector(b.b.d, b.seg * j); b.fixe.add(j); b.fixe.add(b.n - j); }
}
// du plus lâche au plus serré : les grandes courbes d'abord, puis l'écart exact aux pièces
const TOUS2 = lot; let lotA = lot; const phases = (l) => { for (const [ech, TOURS, rappel] of l) { lotA.forEach((b) => { decouper(b, Math.min(0.08, Math.max(0.0135, ech * b.r))); }); assouplir(TOURS, rappel, ech); lotA.forEach((b) => { b.c = new THREE.CatmullRomCurve3(b.p.map((p) => p.clone()), false, 'centripetal'); }); } };
phases([[4.5, 200, 0.06], [2.6, 240, 0.025], [1.5, 620, 0]]);
function assouplir(TOURS, rappel, ech) {

for (let it = 0; it < TOURS; it++) {
  const fin2 = it > TOURS - 60;
  for (const b of lotA) {
    if (it % 8 === 0) b.reel = b.p.reduce((x, q, i) => (i ? x + q.distanceTo(b.p[i - 1]) : 0), 0) / b.n;
    const { p, n, r, fixe } = b, seg = Math.min(b.reel, b.seg * 1.04), tm = b.kt, w = rappel * (1 - it / TOURS);
    for (let i = 2; i <= n - 2; i++) if (!fixe.has(i)) { mm.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(4).sub(p[i - 2]).sub(p[i + 2]).multiplyScalar(1 / 6); p[i].lerp(mm, ech < 2 && it > TOURS - 90 ? 0.7 : 0.8).lerp(b.o[i], w); }
    // points également espacés, départ dans l'axe du raccord
    for (let i = tm + 1; i < n - tm; i++) { mm.copy(p[i + 1]).sub(p[i - 1]); const l2 = mm.lengthSq() || 1e-9; v.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5).sub(p[i]); p[i].addScaledVector(mm, (v.dot(mm) / l2) * 0.6); }
    for (const [c, s, d] of [[tm, 1, b.a.d], [n - tm, -1, b.b.d]]) for (const [j, w2] of [[1, 0.75], [2, 0.4], [3, 0.2]]) { const q = p[c + s * j], u = q.distanceTo(p[c]); q.lerp(mm.copy(p[c]).addScaledVector(d, u), w2 * (it > 20 ? 1 : 0.4)); }
    // longueur réelle des chaînons, puis rayon de courbure minimal
    for (const e of [2, 3, 5, 8, 3, 2]) { if (e > n) continue; const s = seg * 0.97, an = (e * s) / (2 * b.courbe * r); if (an > 1.3) continue; const c0 = 2 * b.courbe * r * Math.sin(an); for (let i = 0; i + e <= n; i++) { v.copy(p[i + e]).sub(p[i]); const l = v.length() || 1e-6; if (l >= c0) continue; const f = fixe.has(i), h = fixe.has(i + e); if (f && h) continue; const q = ((c0 - l) / l) * (f || h ? 0.8 : 0.4); if (!f) p[i].addScaledVector(v, -q); if (!h) p[i + e].addScaledVector(v, q); } }
    for (let i = 1; i < n; i++) if (!fixe.has(i)) {
      const q = p[i], c = idx(q.x, q.y, q.z); if (c < 0 || proche[c] < 0) continue; const s = ech < 2 && D[c] < r + 0.03 ? exact(q, r + 0.004) : proche[c]; if (s < 0) continue; v.set(q.x - S[s], q.y - S[s + 1], q.z - S[s + 2]); const l = v.length() || 1e-5, vise = r + (it < TOURS - 60 ? (r > 0.014 ? 0.010 : 0.006) : 0.0035);
      if (l < vise) q.addScaledVector(v, ((vise - l) / l) * 1);
      for (const [B2, axe, val] of DEHORS) if (dans(q.x, q.y, q.z, B2)) q[axe] += (val - q[axe]) * 0.6;
      for (const B2 of ROUES) if (dans(q.x, q.y, q.z, B2)) { const k = B2[4] < 0, u = [[q.y - (B2[3] + 0.01), 'y', B2[3] + 0.01], [k ? B2[5] - q.z : q.z - B2[4], 'z', k ? B2[5] + 0.005 : B2[4] - 0.005]].sort((x, y) => Math.abs(x[0]) - Math.abs(y[0]))[0]; q[u[1]] += (u[2] - q[u[1]]) * 0.6; }
    }
  }
  if (it > 40 && it < TOURS - 45) { // écart entre boyaux
    const T0 = 0.07, g = new Map(); lotA.forEach((b, i) => b.p.forEach((q, j) => { const k = Math.floor((q.x + 5) / T0) * 1e6 + Math.floor((q.y + 5) / T0) * 1e3 + Math.floor((q.z + 5) / T0); const e = g.get(k); if (e) e.push(i, j); else g.set(k, [i, j]); }));
    for (const [k, e] of g) for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) {
      const h = g.get(k + a * 1e6 + b * 1e3 + c); if (!h) continue;
      for (let x = 0; x < e.length; x += 2) for (let y = 0; y < h.length; y += 2) { if (h[y] <= e[x]) continue; const A = lotA[e[x]], C = lotA[h[y]], q = A.p[e[x + 1]], s = C.p[h[y + 1]]; v.copy(q).sub(s); const l = v.length() || 1e-5, d = (A.r + C.r) * 1.05 + 0.001; if (l >= d) continue; const f = A.fixe.has(e[x + 1]), u = C.fixe.has(h[y + 1]); if (f && u) continue; const w = ((d - l) / l) * 0.45; if (!f) q.addScaledVector(v, u ? 2 * w : w); if (!u) s.addScaledVector(v, f ? -2 * w : -w); }
    }
  }
}
}
dire('assouplis');
/** Note d'un boyau : enfoncement (mm) et plis sous quatre rayons ; 0 = bon. */
function noter(b) { let pire = 9, pli = 9; b.p.forEach((q, i) => { if (b.fixe.has(i)) return; const s = exact(q, b.r + 0.004); if (s >= 0) pire = Math.min(pire, Math.hypot(q.x - S[s], q.y - S[s + 1], q.z - S[s + 2]) - b.r); if (i > 1 && i < b.n - 1) { const an = v.copy(q).sub(b.p[i - 2]).angleTo(mm.copy(b.p[i + 2]).sub(q)); pli = Math.min(pli, (2 * b.seg) / Math.max(an, 1e-4) / b.r); } }); return Math.max(0, -pire - 0.0015) * 1000 + Math.max(0, 4.1 - pli) * 4; }
// reprises : les boyaux encore serrés cherchent un autre chemin, plus au large, les autres en place ; le meilleur essai est gardé
for (let tour = 1; tour <= +(process.env.REPRISES || 3); tour++) {
  const etat = (b) => ({ a: b.a, b: b.b, va: b.va, vb: b.vb, na: b.na, nb: b.nb, p: b.p.map((q) => q.clone()), n: b.n, seg: b.seg, fixe: b.fixe, kt: b.kt, c: b.c, note: noter(b) });
  const avant = new Map(TOUS2.map((b) => [b, etat(b)])), mal = TOUS2.filter((b) => avant.get(b).note > 0); dire(`reprise ${tour} : ${mal.length} boyaux, note ${mal.reduce((s, b) => s + avant.get(b).note, 0).toFixed(0)}`);
  H.fill(9); for (const { l } of ordre) for (const k of [l.a, l.b]) marquer([V(P[k].p).addScaledVector(P[k].d, 0.02), V(P[k].p).addScaledVector(P[k].d, 0.045)], RB[l.t] * 1.3); for (const b of TOUS2) if (!mal.includes(b)) marquer(b.p, b.r);
  for (const b of mal) {
    const { l, r } = b, large = r + 0.004 + 0.004 * tour, DA = departs(P[l.a], large, l.va, V(l.via?.[0] || P[l.b].p)), DB = departs(P[l.b], large, l.vb, V(l.via?.at(-1) || P[l.a].p)), re = (d, q) => ({ ...d, b: bout(q, r, d.v, d.nue) });
    let de = DA, da, db; const pts = []; for (const s of [...(l.via || []).map((p) => [{ a: V(p), c: idx(...p), w: 0 }]), DB]) { const x = chemin(de, s, large); da ??= x.da; db = x.db; pts.push(...x.p); de = [{ ...s[0], a: x.p.at(-1), c: x.db.c, w: 0 }]; }
    Object.assign(b, { a: re(da, P[l.a]).b, b: re(db, P[l.b]).b, va: da.v, vb: db.v, na: da.nue, nb: db.nue, pts }); courber(b); marquer(pts, r);
  }
  lotA = mal; phases([[4.5, 200, 0.06]]); lotA = TOUS2; phases([[2.6, 160, 0.03], [1.5, 520, 0]]);
  for (const b of mal) { const e = avant.get(b); if (noter(b) > e.note) Object.assign(b, e); }
}
dire(`note finale ${TOUS2.reduce((s, b) => s + noter(b), 0).toFixed(0)}`);
// --------------------------------------------------------------- écriture et bilan
const boyaux = {}, bilan = [];
for (const { l } of LIENS.map((l) => ({ l }))) {
  const b = lot.find((x) => x.l === l), a4 = (q) => [...V(q.p).toArray(), ...V(q.d).toArray()].map(f4), p = []; b.p.forEach((q, i) => { if (i % 2 === 0 || i === b.n || b.fixe.has(i)) p.push(...q.toArray().map(f4)); });
  boyaux[l.id] = { ou: l.ou, c: l.c, t: l.t, a: a4(P[l.a]), b: a4(P[l.b]), va: b.va, vb: b.vb, na: b.na, nb: b.nb, p };
  let pire = 9, ou = null, pli = 1e9; b.p.forEach((q, i) => { if (b.fixe.has(i)) return; const s = exact(q, b.r + 0.004); if (s >= 0) { const d = Math.hypot(q.x - S[s], q.y - S[s + 1], q.z - S[s + 2]) - b.r; if (d < pire) { pire = d; ou = q; } } if (i > 1 && i < b.n - 1) { const an = v.copy(q).sub(b.p[i - 2]).angleTo(mm.copy(b.p[i + 2]).sub(q)); pli = Math.min(pli, (2 * b.seg) / Math.max(an, 1e-4) / b.r); } });
  const long = b.p.reduce((s, q, i) => (i ? s + q.distanceTo(b.p[i - 1]) : 0), 0); bilan.push({ id: l.id, pire, ou, pli, long, c: b.c, droit: V(P[l.a].p).distanceTo(V(P[l.b].p)) });
}
const ouTe = (k) => { const l = LIENS.filter((x) => x.a.startsWith(`${k}/`) || x.b.startsWith(`${k}/`)).map((x) => x.ou); return DE164.test(k) ? 'g' : l.includes('c') ? 'c' : l[0]; };
writeFileSync(new URL('./boyaux.data.js', import.meta.url), `// Écrit par calculer.mjs : bouts et points des boyaux, repère de la machine (m).\nexport const DATA = {\nrayons: ${JSON.stringify(RB)},\ncircuits: ${JSON.stringify({ ...CIRCUITS, gr: 'Graisse' })},\nnoeuds: ${JSON.stringify(NOEUDS)},\ntes: ${JSON.stringify(tes.map((x) => ({ ...x, ou: ouTe(x.k) })))},\nboyaux: {\n${Object.entries(boyaux).map(([k, x]) => `${JSON.stringify(k)}: ${JSON.stringify(x)}`).join(',\n')}\n} };\n`);
dire(`écrit ; ${bilan.reduce((s, b) => s + b.long, 0).toFixed(0)} m de boyau`);
const mauvais = bilan.filter((b) => b.pire < -0.003 || b.pli < 4 || b.long > 2.4 * b.droit + 0.5); console.log(`${mauvais.length} à revoir`);
for (const b of mauvais.sort((x, y) => x.pire - y.pire)) console.log(b.id.padEnd(48), `dans ${(-b.pire * 1000).toFixed(0)} mm`, b.ou?.toArray().map((x) => x.toFixed(2)).join(' '), `pli ${b.pli.toFixed(1)} r`, `${b.long.toFixed(2)} m / ${b.droit.toFixed(2)}`);
