// Écrit boyaux.data.js : tracé de chaque boyau de liens.js, d'une vraie prise à l'autre, sur la machine montée.
//   node src/refonte/_du311/chassis-tvk/calculer.mjs refaire '<départ>arrivée>[|x,y,z;x,y,z…]' …   ne retrace que les boyaux nommés, par l'intérieur du châssis ; puis defroisser.mjs
//   node src/refonte/_du311/chassis-tvk/calculer.mjs [bilan]        (environ cinq minutes ; TOURS=n : reprises, 5 par défaut ; CACHE=fichier garde les points de surface, tant qu'aucune pièce ne bouge)
// 1. la machine est découpée en cellules de 2 cm, avec la distance à la surface la plus proche ; 2. chaque boyau, du plus gros au plus
// petit, cherche le chemin le moins coûteux : hors des pièces et des chenilles, près des tôles, contre les boyaux déjà posés
// (faisceaux) ; un coude à 90 degrés est choisi à un bout s'il dégage le départ ; 3. tous les tracés sont assouplis ensemble : poutre
// encastrée aux raccords, rayon de courbure tenu, écart aux pièces et aux autres boyaux, jamais au travers d'une paroi ; 4. les boyaux encore
// mal passés sont arrachés et cherchent un autre chemin.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311/index.js';
import { surfaces } from './voxels.mjs';
import { toutesPrises, prisesMoteur } from './montage.js';
import { prisesTe14 } from './chassis.js';
import { LIENS, TES, RB } from './liens.js';
import { bout, te } from './reseau.js';
import { toutes, NUS } from '../avance-tvk/reseau.js';
import { monterAvant, passages } from './machine.js';

const REFAIRE = process.argv[2] === 'refaire' ? new Map(process.argv.slice(3).map((a) => { const [id, via] = a.split('|'); return [id, via ? via.split(';').map((q) => q.split(',').map(Number)) : null]; })) : null, AVANT = REFAIRE && (await import('./boyaux.data.js')).DATA;
const t0 = Date.now(), dire = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(1).padStart(5), ...a), V3 = THREE.Vector3;
const V = (a) => (a.isVector3 ? a.clone() : new V3(...a)), f4 = (v) => Math.round(v * 1e4) / 1e4;
const m = buildProcedural(B, 'P010', { ensemble: true, sansBoyaux: true, cloisons: true, lev: 0, brut: true }); m.root.updateMatrixWorld(true);
const P = { ...toutesPrises(m.root), ...prisesMoteur() }; for (const [k, q] of Object.entries(prisesTe14())) P[k] = { p: V(q.p), d: V(q.d), male: true };
const pose = V(monterAvant.pose), { cloisons, joints } = passages(), ml = (q) => ({ p: V(q.p), d: V(q.d), male: true });
cloisons.forEach((c, i) => { P[`c${i + 1}`] = ml(c.devant); P[`m${i + 1}`] = ml(c.derriere); }); joints.forEach((c, i) => { P[`k${i + 1}`] = ml(c.devant); P[`j${i + 1}`] = ml(c.derriere); });
for (const l of LIENS) if (l.av) for (const k of [l.a, l.b]) if (!/^(c|m|j|k)\d+$|^P322/.test(k)) { const q = toutes()[k]; P[k] = { p: V(q.p).add(pose), d: V(q.d), male: !NUS.test(k) }; }
// --------------------------------------------------------------- volumes
const PAS = 0.02, X0 = -3.7, Y0 = 0, Z0 = -1.24, NX = 335, NY = 175, NZ = 124, N = NX * NY * NZ, SX = NY * NZ, SY = NZ;
const idx = (x, y, z) => { const i = Math.floor((x - X0) / PAS), j = Math.floor((y - Y0) / PAS), k = Math.floor((z - Z0) / PAS); return i < 0 || j < 0 || k < 0 || i >= NX || j >= NY || k >= NZ ? -1 : i * SX + j * SY + k; };
const cx = (c) => X0 + (Math.floor(c / SX) + 0.5) * PAS, cy = (c) => Y0 + ((Math.floor(c / SY) % NY) + 0.5) * PAS, cz = (c) => Z0 + ((c % NZ) + 0.5) * PAS;
const seau = new Map(), S = [];
const fin = (x, y, z) => { const k = (Math.round(x * 170) + 1000) * 4194304 + (Math.round(y * 170) + 200) * 2048 + Math.round(z * 170) + 500; if (seau.has(k)) return; seau.set(k, 1); S.push(x, y, z); };
const CACHE = process.env.CACHE; if (CACHE && existsSync(CACHE)) { const b = readFileSync(CACHE), f = new Float32Array(b.buffer, b.byteOffset, b.length / 4); for (let i = 0; i < f.length; i++) S.push(f[i]); } else { surfaces(m.root, 0.0065, fin); if (CACHE) writeFileSync(CACHE, Buffer.from(new Float32Array(S).buffer)); }
const tes = [];
const proche = new Int32Array(N), D = new Float32Array(N), DEDANS = new Uint8Array(N); let tete, rang;
function champ() {
proche.fill(-1); D.fill(9); DEDANS.fill(0);
{ const file = []; for (let s = 0; s < S.length; s += 3) { const c = idx(S[s], S[s + 1], S[s + 2]); if (c < 0) continue; const d = Math.hypot(S[s] - cx(c), S[s + 1] - cy(c), S[s + 2] - cz(c)); if (d < D[c]) { if (proche[c] < 0) file.push(c); D[c] = d; proche[c] = s; } }
  for (let h = 0; h < file.length; h++) { const c = file[h]; if (D[c] > 0.14) continue; const x = cx(c), y = cy(c), z = cz(c), s = proche[c];
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) { if (!a && !b && !e) continue; const n = idx(x + a * PAS, y + b * PAS, z + e * PAS); if (n < 0) continue; const d = Math.hypot(S[s] - cx(n), S[s + 1] - cy(n), S[s + 2] - cz(n)); if (d < D[n] - 1e-6) { D[n] = d; proche[n] = s; file.push(n); } } } }
// tous les points de surface, rangés par cellule : distance exacte pour le dernier assouplissement et le bilan
tete = new Int32Array(N + 1); rang = new Int32Array(S.length / 3); { const ou = new Int32Array(S.length / 3); for (let s = 0; s < ou.length; s++) { ou[s] = idx(S[3 * s], S[3 * s + 1], S[3 * s + 2]); if (ou[s] >= 0) tete[ou[s] + 1]++; } for (let c = 0; c < N; c++) tete[c + 1] += tete[c]; const pl = tete.slice(); for (let s = 0; s < ou.length; s++) if (ou[s] >= 0) rang[pl[ou[s]]++] = 3 * s; }
// intérieur des pièces pleines : cellules qu'on ne peut pas atteindre depuis le bord sans passer une paroi
{ const vu = new Uint8Array(N), file = []; for (let c = 0; c < N; c++) { const k = c % NZ, j = Math.floor(c / SY) % NY, i = Math.floor(c / SX); if ((!i || !j || !k || i === NX - 1 || j === NY - 1 || k === NZ - 1) && D[c] > 0.0095) { vu[c] = 1; file.push(c); } }
  while (file.length) { const c = file.pop(), k = c % NZ, j = Math.floor(c / SY) % NY, i = Math.floor(c / SX); for (const [ok, n] of [[i, c - SX], [i < NX - 1, c + SX], [j, c - SY], [j < NY - 1, c + SY], [k, c - 1], [k < NZ - 1, c + 1]]) if (ok && !vu[n] && D[n] > 0.0095) { vu[n] = 1; file.push(n); } }
  let n = 0; for (let c = 0; c < N; c++) if (!vu[c] && D[c] > 0.0095) { DEDANS[c] = 1; n++; } dire(`${n} cellules pleines`); }
}
champ();
const exact = (q, large = 0.02) => { let m = 1e9, r = -1; const i0 = Math.ceil(large / PAS); for (let a = -i0; a <= i0; a++) for (let b = -i0; b <= i0; b++) for (let e = -i0; e <= i0; e++) { const c = idx(q.x + a * PAS, q.y + b * PAS, q.z + e * PAS); if (c < 0) continue; for (let k = tete[c]; k < tete[c + 1]; k++) { const s = rang[k], x = S[s] - q.x, y = S[s + 1] - q.y, z = S[s + 2] - q.z, l = x * x + y * y + z * z; if (l < m) { m = l; r = s; } } } return r; };
dire(`${S.length / 3} points de surface`);
const CHENILLES = [[-1.95, 1.95, 0, 0.8, 0.46, 1.0], [-1.95, 1.95, 0, 0.8, -1.0, -0.46]];
const dans = (x, y, z, b) => x > b[0] && x < b[1] && y > b[2] && y < b[3] && z > b[4] && z < b[5];
const H = new Float32Array(N).fill(9); // distance au boyau déjà posé le plus proche (moins son rayon)
const HIST = new Float32Array(N);
const cout = (c, r) => {
  const d = (DEDANS[c] ? -D[c] : D[c]) - r, h = H[c] - r, x = cx(c), y = cy(c), z = cz(c); let w = 1 + HIST[c];
  if (d < 0.003) w += d < -0.6 * r ? 160 : 45; else if (d < 0.009) w += 9; else if (d < 0.018) w += 1.5; else if (D[c] > 0.035 + r) w += Math.min(9, 0.4 + (D[c] - 0.035 - r) * 60); // un boyau va couché sur la tôle, pas en l'air
  if (h < 0.001) w += h < -0.5 * r ? 70 : 22; else if (h < 0.03) w = Math.max(0.6, w * 0.6);
  if (REFAIRE && y < 0.93 && Math.abs(z) > 0.5 && x < 1.3) w += 7; // hors du flanc : le boyau rentre dans le châssis
  if (Math.abs(z) > 0.88) w += 14; if (y < 0.22) w += 6; if (y > 1.55) w += Math.min(8, (y - 1.55) * 16); if (dans(x, y, z, CHENILLES[0]) || dans(x, y, z, CHENILLES[1])) w += 90;
  return w;
};
// --------------------------------------------------------------- départs : droit, ou coude vers un axe
const AXES = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]];
const boutNu = (q, r) => { const d = V(q.d); return { objet: [], p: V(q.p), d, fin: V(q.p).addScaledVector(d, 0.05) }; };
function departs(q, r, force, vers, nu) {
  const l = [], nue = !q.male;
  for (const v of force ? [force] : force === 0 ? [null] : [null, ...AXES.filter((a) => Math.abs(V(a).dot(q.d)) < 0.5)]) {
    const b = nu ? boutNu(q, r) : bout(q, r, v, nue), a = b.fin.clone().addScaledVector(b.d, 4 * r); let w = (v ? 0.55 : 0) + 0.25 * (1 - vers.clone().sub(a).normalize().dot(b.d));
    for (let i = 0; i <= 8; i++) { const p = b.p.clone().lerp(a.clone().addScaledVector(b.d, 0.02), i / 8), c = idx(p.x, p.y, p.z); if (c < 0) { w += 9; continue; } const d = (DEDANS[c] ? -D[c] : D[c]) - r; if (d < 0 && i > 1) w += Math.min(1, -d / r) * 0.35; if (H[c] < r && i > 1) w += 0.3; if (dans(p.x, p.y, p.z, CHENILLES[0]) || dans(p.x, p.y, p.z, CHENILLES[1])) w += 0.05; }
    l.push({ v, nue, b, a, w, c: idx(a.x, a.y, a.z) });
  }
  return l.filter((x) => x.c >= 0);
}
const DEMI = [0]; for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let c = -1; c <= 1; c++) { const k = a * 1e6 + b * 1e3 + c; if (k > 0) DEMI.push(k); }
const G = new Float32Array(N), DE = new Int32Array(N), FAIT = new Uint8Array(N), MV = [];
for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let e = -1; e <= 1; e++) if (a || b || e) MV.push([a * SX + b * SY + e, Math.hypot(a, b, e) * PAS]);
function chemin(DA, DB, r) {
  G.fill(1e9); FAIT.fill(0); const hk = [], hv = []; let nb = 0;
  const pousser = (c, k) => { let i = nb++; while (i) { const p = (i - 1) >> 1; if (hk[p] <= k) break; hk[i] = hk[p]; hv[i] = hv[p]; i = p; } hk[i] = k; hv[i] = c; };
  const tirer = () => { const v = hv[0], k = hk[--nb], c = hv[nb]; let i = 0; for (;;) { let s = 2 * i + 1; if (s >= nb) break; if (s + 1 < nb && hk[s + 1] < hk[s]) s++; if (hk[s] >= k) break; hk[i] = hk[s]; hv[i] = hv[s]; i = s; } hk[i] = k; hv[i] = c; return v; };
  const but = DB[0].a, heur = (c) => Math.max(0, Math.hypot(cx(c) - but.x, cy(c) - but.y, cz(c) - but.z) - 0.15) * 1.3, fins = new Map(); let best = 1e9, bf = null;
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
  const q = P[k]; if (!q) throw new Error(`Prise de té inconnue : ${k}`); let l = AVANT?.tes.find((x) => x.k === k)?.dirs || dirs;
  if (!l) { let bw = 1e9; for (const a of AXES) if (Math.abs(V(a).dot(q.d)) < 0.5) for (const b of AXES) if (Math.abs(V(b).dot(q.d)) < 0.5 && String(a) < String(b)) { const w = te(q, t, [a, b], !q.male).q.reduce((s, x) => s + [0.02, 0.05, 0.08].reduce((u, e) => { const p = x.p.clone().addScaledVector(x.d, e), c = idx(p.x, p.y, p.z); return u + (c < 0 ? 1 : Math.max(0, 0.03 - D[c])); }, 0), a.some((v, i) => v && b[i]) ? 0.004 : 0); if (w < bw) { bw = w; l = [a, b]; } } }
  const x = te(q, t, l, !q.male); surfaces(new THREE.Group().add(...x.objet), 0.0065, fin); x.q.forEach((z, i) => { P[`${k}/${i + 1}`] = z; });
  tes.push({ k, q: [...V(q.p).toArray().map(f4), ...V(q.d).toArray().map(f4)], t, dirs: l, nue: !q.male });
}
champ();
// --------------------------------------------------------------- tracés
const ordre = LIENS.map((l, i) => ({ l, i })).sort((a, b) => b.l.t - a.l.t || a.i - b.i);
for (const { l } of ordre) for (const k of [l.a, l.b]) if (!P[k]) throw new Error(`Prise inconnue : ${k}`);
for (const { l } of ordre) for (const k of [l.a, l.b]) { const q = P[k]; marquer([V(q.p).addScaledVector(q.d, 0.02), V(q.p).addScaledVector(q.d, 0.045)], RB[l.t] * 1.3); } // place des raccords voisins
const axeBout = (q, b) => { const l = []; for (const [x, y] of [[V(q.p), b.fin.clone().addScaledVector(b.d, -5.3 * b.rr)], [b.fin.clone().addScaledVector(b.d, -5.3 * b.rr), b.fin]]) { const n = Math.max(2, Math.ceil(x.distanceTo(y) / (0.8 * b.rr))); for (let i = 0; i < n; i++) l.push(x.clone().lerp(y, i / n)); } return l; };
function tracer(b) {
  const { l, r } = b, DA = departs(P[l.a], r, l.va, V(l.via?.[0] || P[l.b].p), l.nu), DB = departs(P[l.b], r, l.vb, V(l.via?.at(-1) || P[l.a].p), l.nu); let pts = [], c = 0, da, db, de = DA;
  for (const s of [...(l.via || []).map((p) => [{ a: V(p), c: idx(...p), w: 0 }]), DB]) { const x = chemin(de, s, r); da ??= x.da; db = x.db; pts.push(...x.p); c += x.cout; de = [{ ...s[0], a: x.p.at(-1), c: x.db.c, w: 0 }]; }
  if (l.droit) { da = DA[0]; db = DB[0]; pts = [0.25, 0.5, 0.75].map((t) => new THREE.CubicBezierCurve3(da.b.fin, da.a.clone().addScaledVector(da.b.d, 2 * r), db.a.clone().addScaledVector(db.b.d, 2 * r), db.b.fin).getPoint(t)); } // court et gros : la courbe la plus simple
  Object.assign(b, { a: da.b, b: db.b, va: da.v, vb: db.v, na: da.nue, nb: db.nue, pts, coutC: c }); b.a.rr = b.b.rr = r; b.emb = l.nu ? [b.a.p, b.a.fin, b.b.p, b.b.fin] : [...axeBout(P[l.a], b.a), ...axeBout(P[l.b], b.b)]; lisser(b);
}
// --------------------------------------------------------------- assouplissement
const v = new V3(), mm = new V3();
function lisser(b) {
  const { r } = b, tetes = [b.a.p, b.a.fin], bouts = [b.b.fin, b.b.p]; let q = b.pts; for (let t = 0; t < 2; t++) q = q.map((p, i) => (i && i < q.length - 1 ? p.clone().multiplyScalar(2).add(q[i - 1]).add(q[i + 1]).multiplyScalar(0.25) : p));
  b.c = new THREE.CatmullRomCurve3([...tetes, ...q.filter((_, i) => i % 2 === 0 || i === q.length - 1), ...bouts].filter((p, i, t) => !i || p.distanceTo(t[i - 1]) > 0.004), false, 'centripetal');
  b.courbe = r > 0.03 ? 4.8 : r > 0.018 ? 5.4 : r > 0.014 ? 6 : 7;
}
/** Points du boyau à l'écart voulu ; bouts tenus dans l'axe des douilles. */
function decouper(b, pas) {
  b.n = Math.max(8, Math.round(b.c.getLength() / pas)); b.seg = b.c.getLength() / b.n; b.p = b.c.getSpacedPoints(b.n); b.o = b.p.map((p) => p.clone()); b.fixe = new Set([0, b.n]);
  const k = Math.max(1, Math.round(((b.l.nu ? 1.6 : 3.8) * b.r) / b.seg)); b.kt = k; for (let j = 1; j <= k; j++) { b.p[j].copy(b.a.p).addScaledVector(b.a.d, b.seg * j); b.p[b.n - j].copy(b.b.p).addScaledVector(b.b.d, b.seg * j); b.fixe.add(j); b.fixe.add(b.n - j); }
  b.dur = new Float32Array(b.n + 1); b.sur = b.p.map((p) => p.clone()); b.ss = new Int32Array(b.n + 1).fill(-1); b.nn = b.p.map(() => new V3());
}
const lot = ordre.map(({ l }) => ({ l, r: RB[l.t] }));
if (REFAIRE) {
  const F = new URL('./boyaux.data.js', import.meta.url), T = readFileSync(F, 'utf8').split('\n'), r6 = (q) => [...V(q.p).toArray(), ...V(q.d).toArray()].map(f4);
  for (const b of lot) if (!REFAIRE.has(b.l.id)) { const q = []; for (let i = 0, p = AVANT.boyaux[b.l.id].p; i < p.length; i += 3) q.push(new V3(p[i], p[i + 1], p[i + 2])); marquer(new THREE.CatmullRomCurve3(q, false, 'centripetal').getSpacedPoints(Math.max(4, Math.ceil(q.length))), b.r); }
  for (const b of lot) if (REFAIRE.has(b.l.id)) {
    const via = REFAIRE.get(b.l.id); b.l = { ...b.l, ...(via ? { via } : {}) }; tracer(b); marquer(b.pts, b.r); marquer(b.emb, 1.35 * b.r); decouper(b, 0.02);
    const y = { ...AVANT.boyaux[b.l.id], a: r6(P[b.l.a]), b: r6(P[b.l.b]), va: b.va, vb: b.vb, na: b.na, nb: b.nb, p: b.p.flatMap((q) => q.toArray().map(f4)) }, d = `${JSON.stringify(b.l.id)}: `, i = T.findIndex((q) => q.startsWith(d)); T[i] = d + JSON.stringify(y) + (T[i].endsWith(',') ? ',' : '');
    dire(b.l.id, `coût ${b.coutC.toFixed(1)}, ${b.c.getLength().toFixed(2)} m`);
  }
  writeFileSync(F, T.join('\n')); process.exit(0);
}
for (const b of lot) { if (!departs(P[b.l.a], b.r, b.l.va, V(P[b.l.b].p)).length || !departs(P[b.l.b], b.r, b.l.vb, V(P[b.l.a].p)).length) throw new Error(`Prise hors de la grille : ${b.l.id}`); tracer(b); marquer(b.pts, b.r); marquer(b.emb, 1.35 * b.r); const i = lot.indexOf(b); if (i % 40 === 0) dire('chemin', i); }
dire(`${lot.length} chemins`);
// du plus lâche au plus serré : les grandes courbes d'abord, puis l'écart exact aux pièces
const etape = (ech, tours, rappel) => { lot.forEach((b) => decouper(b, Math.min(0.08, Math.max(0.0125, ech * b.r)))); assouplir(tours, rappel, ech); lot.forEach((b) => { b.c = new THREE.CatmullRomCurve3(b.p.map((p) => p.clone()), false, 'centripetal'); }); };
etape(3, 160, 0.06); etape(1.5, 300, 0.02); dire('assouplis');
/** Défauts d'un boyau : enfoncement le plus grand dans une pièce ou un autre boyau (en rayons), paroi percée. */
function juger() {
  const T0 = 0.07, g = new Map(), cle = (q, a = 0, c = 0, d = 0) => (Math.floor((q.x + 5) / T0) + a) * 1e6 + (Math.floor((q.y + 5) / T0) + c) * 1e3 + Math.floor((q.z + 5) / T0) + d;
  lot.forEach((b, i) => { b.mal = 0; b.pli = 99; b.ouMal = null; b.p.forEach((q, j) => { const k = cle(q); if (!g.has(k)) g.set(k, []); g.get(k).push(i, q, b.fixe.has(j) ? 1.34 * b.r : b.r, b.fixe.has(j)); }); b.emb.forEach((q) => { const k = cle(q); if (!g.has(k)) g.set(k, []); g.get(k).push(i, q, 1.34 * b.r, true); }); });
  lot.forEach((b, i) => b.p.forEach((q, j) => {
    if (b.fixe.has(j)) return; const note = (e) => { if (e > b.mal) { b.mal = e; b.ouMal = q; } };
    if (j > 1 && j < b.n - 1) { const pl = (2 * b.seg) / Math.max(1e-4, v.copy(q).sub(b.p[j - 2]).angleTo(mm.copy(b.p[j + 2]).sub(q))) / b.r; b.pli = Math.min(b.pli ?? 99, pl); if (pl < 2.9) note(Math.min(0.9, (3.4 - pl) * 0.55)); }
    const s = exact(q, b.r + 0.004), c = idx(q.x, q.y, q.z); if (c >= 0 && DEDANS[c]) note(1.2); else if (s >= 0) note((b.r - Math.hypot(q.x - S[s], q.y - S[s + 1], q.z - S[s + 2])) / b.r);
    for (let a = -1; a <= 1; a++) for (let e = -1; e <= 1; e++) for (let d = -1; d <= 1; d++) { const h = g.get(cle(q, a, e, d)); if (h) for (let x = 0; x < h.length; x += 4) if (h[x] !== i) { const R = h[x + 2], u = b.r + R - q.distanceTo(h[x + 1]); if (u > 0) note((u / Math.min(b.r, R)) * (R > 1.6 * b.r ? 1 : 0.9)); } }
  }));
  return lot.reduce((s, b) => s + Math.max(0, b.mal - 0.12), 0);
}
// arracher et refaire : les boyaux mal passés cherchent un autre chemin, en évitant l'endroit fautif
let mieux = juger(), garde = null; const sauver = () => { garde = lot.map((b) => ({ a: b.a, b: b.b, va: b.va, vb: b.vb, na: b.na, nb: b.nb, emb: b.emb, c: b.c, p: b.p, n: b.n, seg: b.seg, fixe: b.fixe, kt: b.kt, mal: b.mal, ouMal: b.ouMal })); }, rendre = () => lot.forEach((b, i) => Object.assign(b, garde[i]));
sauver(); dire('défauts', mieux.toFixed(1), lot.filter((b) => b.mal > 0.3).length);
for (let tour = 1; tour <= (+process.env.TOURS || 4); tour++) {
  const mauvais = lot.filter((b) => b.mal > 0.25).sort((x, y) => y.r - x.r); if (!mauvais.length) break;
  H.fill(9); const refaire = new Set(mauvais); for (const { l } of ordre) for (const k of [l.a, l.b]) { const q = P[k]; marquer([V(q.p).addScaledVector(q.d, 0.02), V(q.p).addScaledVector(q.d, 0.045)], RB[l.t] * 1.3); }
  for (const b of lot) if (!refaire.has(b)) { marquer(b.p, b.r); marquer(b.emb, 1.35 * b.r); }
  for (const b of mauvais) { const q = b.ouMal, c0 = idx(q.x, q.y, q.z); if (c0 >= 0) for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let d = -1; d <= 1; d++) { const c1 = idx(q.x + a * PAS, q.y + c * PAS, q.z + d * PAS); if (c1 >= 0) HIST[c1] += 5; } }
  for (const b of mauvais) { tracer(b); marquer(b.pts, b.r); marquer(b.emb, 1.35 * b.r); }
  etape(1.5, 260, 0.02); const j = juger(); dire(`tour ${tour} : ${mauvais.length} refaits, défauts ${j.toFixed(1)}, ${lot.filter((b) => b.mal > 0.3).length} mauvais`); if (process.env.DIRE) for (const b of lot) if (b.mal > 0.3) dire('   ', b.l.id, b.mal.toFixed(2), 'pli', b.pli.toFixed(1), b.ouMal.toArray().map((x) => x.toFixed(2)).join(' '));
  if (j < mieux) { mieux = j; sauver(); }
}
rendre();
function assouplir(TOURS, rappel, ech) {
const fixes = []; lot.forEach((b, i) => { for (const q of b.emb) fixes.push([i, q, 1.34 * b.r]); });
for (let it = 0; it < TOURS; it++) {
  for (const b of lot) {
    if (it % 8 === 0) b.reel = b.p.reduce((x, q, i) => (i ? x + q.distanceTo(b.p[i - 1]) : 0), 0) / b.n;
    const { p, n, r, fixe, dur } = b, seg = Math.min(b.reel, b.seg * 1.04), tm = b.kt, w = rappel * (1 - it / TOURS);
    for (let i = 2; i <= n - 2; i++) if (!fixe.has(i)) { mm.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(4).sub(p[i - 2]).sub(p[i + 2]).multiplyScalar(1 / 6); p[i].lerp(mm, Math.max(0.25, 0.8 * Math.pow(0.97, dur[i]))).lerp(b.o[i], w); }
    // points également espacés, départ dans l'axe du raccord
    for (let i = tm + 1; i < n - tm; i++) { mm.copy(p[i + 1]).sub(p[i - 1]); const l2 = mm.lengthSq() || 1e-9; v.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5).sub(p[i]); p[i].addScaledVector(mm, (v.dot(mm) / l2) * 0.6); }
    for (const [c, s, d] of [[tm, 1, b.a.d], [n - tm, -1, b.b.d]]) for (const [j, w2] of [[1, 0.75], [2, 0.4], [3, 0.2]]) { const q = p[c + s * j], u = q.distanceTo(p[c]); if (!fixe.has(c + s * j)) q.lerp(mm.copy(p[c]).addScaledVector(d, u), w2 * (it > 20 ? 1 : 0.4)); }
    // longueur réelle des chaînons, puis rayon de courbure minimal
    for (const e of [2, 3, 5, 8, 3, 2]) { if (e > n) continue; const s = seg * 0.97, an = (e * s) / (2 * b.courbe * r); if (an > 1.3) continue; const c0 = 2 * b.courbe * r * Math.sin(an); for (let i = 0; i + e <= n; i++) { v.copy(p[i + e]).sub(p[i]); const l = v.length() || 1e-6; if (l >= c0) continue; const f = fixe.has(i), h = fixe.has(i + e); if (f && h) continue; const q = ((c0 - l) / l) * (f || h ? 0.8 : 0.4); if (!f) p[i].addScaledVector(v, -q); if (!h) p[i + e].addScaledVector(v, q); } }
    for (let i = 1; i < n; i++) if (!fixe.has(i)) {
      const q = p[i]; let c = idx(q.x, q.y, q.z); if (c < 0) continue;
      // jamais au travers d'une paroi : si le point a passé le plan de la surface qu'il longeait, il revient où il était
      const s0 = b.ss[i], n0 = b.nn[i]; if (s0 >= 0 && b.sur[i].distanceToSquared(q) < 0.0025 && (q.x - S[s0]) * n0.x + (q.y - S[s0 + 1]) * n0.y + (q.z - S[s0 + 2]) * n0.z < 0.2 * r && Math.hypot(q.x - S[s0], q.y - S[s0 + 1], q.z - S[s0 + 2]) < 2.2 * r + 0.008) { q.copy(b.sur[i]); dur[i] += 4; c = idx(q.x, q.y, q.z); }
      if (proche[c] < 0) { b.ss[i] = -1; b.sur[i].copy(q); continue; }
      const s = D[c] < r + 0.03 ? exact(q, r + 0.004) : proche[c]; if (s < 0) { b.ss[i] = -1; b.sur[i].copy(q); continue; }
      v.set(q.x - S[s], q.y - S[s + 1], q.z - S[s + 2]); if (DEDANS[c]) { q.addScaledVector(v, -1).addScaledVector(v, -0.6 * r / (v.length() || 1)); b.ss[i] = -1; dur[i] += 2; continue; }
      const l = v.length() || 1e-5, vise = r + (it < TOURS - 60 ? (r > 0.014 ? 0.007 : 0.005) : 0.003);
      if (l < vise) { q.addScaledVector(v, (vise - l) / l); if (l < r + 0.001) dur[i] = Math.min(60, dur[i] + 1); } else if (dur[i] > 0) dur[i] -= 0.25;
      if (l > 0.35 * r) { b.ss[i] = s; b.nn[i].copy(v).multiplyScalar(1 / l); b.sur[i].copy(q); }
      for (const [k, B2] of CHENILLES.entries()) if (dans(q.x, q.y, q.z, B2)) { const u = [[q.y - (B2[3] + 0.01), 'y', B2[3] + 0.01], [k ? B2[5] - q.z : q.z - B2[4], 'z', k ? B2[5] + 0.005 : B2[4] - 0.005]].sort((x, y) => Math.abs(x[0]) - Math.abs(y[0]))[0]; q[u[1]] += (u[2] - q[u[1]]) * 0.6; }
    }
  }
  if (it > 15 && it < TOURS - 3) { // écart entre boyaux, et entre boyaux et raccords voisins
    const T0 = 0.06, g = new Map(), cle = (q) => Math.floor((q.x + 5) / T0) * 1e6 + Math.floor((q.y + 5) / T0) * 1e3 + Math.floor((q.z + 5) / T0), met = (k, i, q, R, j) => { const e = g.get(k); if (e) e.push(i, q, R, j); else g.set(k, [i, q, R, j]); };
    lot.forEach((b, i) => b.p.forEach((q, j) => met(cle(q), i, q, b.fixe.has(j) ? 1.34 * b.r : b.r, b.fixe.has(j) ? -1 : j))); for (const [i, q, R] of fixes) met(cle(q), i, q, R, -1);
    for (const [k, e] of g) for (const dk of DEMI) {
      const h = dk ? g.get(k + dk) : e; if (!h) continue;
      for (let x = 0; x < e.length; x += 4) for (let y = dk ? 0 : x + 4; y < h.length; y += 4) { if (h[y] === e[x]) continue; const f = e[x + 3] < 0, u = h[y + 3] < 0; if (f && u) continue; const q = e[x + 1], s = h[y + 1], ra = e[x + 2], rb = h[y + 2], d = (ra + rb) * 1.05 + 0.0012, dx = q.x - s.x, dy = q.y - s.y, dz = q.z - s.z, l2 = dx * dx + dy * dy + dz * dz; if (l2 >= d * d) continue; const l = Math.sqrt(l2) || 1e-5, w = ((d - l) / l) * 0.9, pa = u ? 1 : f ? 0 : (rb * rb) / (ra * ra + rb * rb); v.set(dx, dy, dz); q.addScaledVector(v, w * pa); s.addScaledVector(v, -w * (1 - pa)); if (l < 0.93 * d) { if (!f) lot[e[x]].dur[e[x + 3]] += 0.5; if (!u) lot[h[y]].dur[h[y + 3]] += 0.5; } }
    }
  }
}
}
// --------------------------------------------------------------- écriture et bilan
const boyaux = {}, bilan = [];
for (const { l } of LIENS.map((l) => ({ l }))) {
  const b = lot.find((x) => x.l === l), a4 = (q) => [...V(q.p).toArray(), ...V(q.d).toArray()].map(f4), p = []; b.p.forEach((q, i) => { if (i % 2 === 0 || i === b.n || b.fixe.has(i)) p.push(...q.toArray().map(f4)); });
  boyaux[l.id] = { ou: l.ou, c: l.c, t: l.t, a: a4(P[l.a]), b: a4(P[l.b]), va: b.va, vb: b.vb, na: b.na, nb: b.nb, p };
  let pire = 9, ou = null, pli = 1e9; b.p.forEach((q, i) => { if (b.fixe.has(i)) return; const s = exact(q, b.r + 0.004); if (s >= 0) { const d = Math.hypot(q.x - S[s], q.y - S[s + 1], q.z - S[s + 2]) - b.r; if (d < pire) { pire = d; ou = q; } } if (i > 1 && i < b.n - 1) { const an = v.copy(q).sub(b.p[i - 2]).angleTo(mm.copy(b.p[i + 2]).sub(q)); pli = Math.min(pli, (2 * b.seg) / Math.max(an, 1e-4) / b.r); } });
  const long = b.p.reduce((s, q, i) => (i ? s + q.distanceTo(b.p[i - 1]) : 0), 0); bilan.push({ id: l.id, pire, ou, pli, long, droit: V(P[l.a].p).distanceTo(V(P[l.b].p)) });
}
const ouTe = (k) => (LIENS.find((l) => l.a.startsWith(`${k}/`) || l.b.startsWith(`${k}/`))?.ou === 'm' ? 'm' : 'c');
writeFileSync(new URL('./boyaux.data.js', import.meta.url), `// Écrit par calculer.mjs : bouts et points des boyaux, repère de la machine (m, chenilles au sol).\nexport const DATA = {\ntes: ${JSON.stringify(tes.map((x) => ({ ...x, ou: ouTe(x.k) })))},\nboyaux: {\n${Object.entries(boyaux).map(([k, x]) => `${JSON.stringify(k)}: ${JSON.stringify(x)}`).join(',\n')}\n} };\n`);
dire(`écrit ; ${bilan.reduce((s, b) => s + b.long, 0).toFixed(0)} m de boyau`);
const mauvais = bilan.filter((b) => b.pire < -0.003 || b.pli < 4 || b.long > 2.4 * b.droit + 0.5); console.log(`${mauvais.length} à revoir`);
for (const b of mauvais.sort((x, y) => x.pire - y.pire)) console.log(b.id.padEnd(48), `dans ${(-b.pire * 1000).toFixed(0)} mm`, b.ou?.toArray().map((x) => x.toFixed(2)).join(' '), `pli ${b.pli.toFixed(1)} r`, `${b.long.toFixed(2)} m / ${b.droit.toFixed(2)}`);
