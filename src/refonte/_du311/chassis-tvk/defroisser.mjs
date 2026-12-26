// Ôte les ondulations laissées par polir.mjs : tous les boyaux de P010 ensemble, chacun pris comme une poutre souple encastrée à ses raccords,
// rappelé vers son tracé adouci, tenu hors des pièces et des autres boyaux. Les bouts ne bougent pas.
//   node src/refonte/_du311/chassis-tvk/defroisser.mjs [tours=400] [adouci en m=0.10]     (ESSAI=1 : n'écrit rien ; MOU=1 : donne leur mou aux boyaux du mât, de la table et des vérins de calage ; SEULS=a,b : ceux dont le nom contient a ou b)
// À lancer après calculer.mjs refaire ou tendre.mjs ; puis polir.mjs 4 6000 (contacts restants), contacts.mjs, audit.
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311/index.js';
import { surfaces } from './voxels.mjs';
import { DATA } from './boyaux.data.js';
import { DATA as DAV } from '../avance-tvk/boyaux.data.js';
import { RB, REMPLACE } from './liens.js';
import { LIENS as LAV, RB as RAV } from '../avance-tvk/reseau.js';
import { monterAvant } from './machine.js';
const TOURS = +(process.argv[2] || 400), DOUX = +(process.argv[3] || 0.10), V3 = THREE.Vector3, t0 = Date.now(), dire = (...a) => console.log(((Date.now() - t0) / 1000).toFixed(0).padStart(4), ...a);
const m = buildProcedural(B, 'P010', { ensemble: true, sansBoyaux: true, cloisons: true, lev: 0, brut: true }); m.root.updateMatrixWorld(true);
// les boyaux de l'avance sont dans P032 : leurs gaines sortent des obstacles, leurs raccords y restent
const aOter = []; m.root.traverse((o) => { if (o.userData.boyau) aOter.push(o); });
/** Brides de la boucle (P156 rép. 7) : les boyaux passent dans leurs trous, serrés ; elles ne les repoussent pas. */
m.root.traverse((o) => { if (o.userData.partRef === '7') { let q = o.parent; while (q && !q.userData.assemblyId) q = q.parent; if (q?.userData.assemblyId === 'P156') aOter.push(o); } });
for (const o of aOter) o.parent.remove(o);
const pose = monterAvant.pose, F = [], lire = (a, d = [0, 0, 0]) => { const q = []; for (let i = 0; i < a.length; i += 3) q.push(new V3(a[i] + d[0], a[i + 1] + d[1], a[i + 2] + d[2])); return q; };
for (const [id, x] of Object.entries(DATA.boyaux)) F.push({ id, r: RB[x.t], src: 'c', brut: lire(x.p) });
for (const l of LAV) if (!REMPLACE.has(l.id)) F.push({ id: l.id, r: RAV[l.t], src: 'a', brut: lire(DAV.points[l.id], pose) });
// Mou des boyaux du mât, de la table et des vérins de calage : longueur visée (listes P054 à P084, bornée à 1,13 fois la corde : l'excédent du
// manuel ne se place pas sans boucle). Une seule grande courbe, du côté le plus dégagé ; aux vérins de calage avant, la dernière portée pend de quelques centimètres.
const PO = new Map(LAV.filter((l) => /^P0(54|60|64|84)$/.test(l.kit)).map((l) => [REMPLACE.get(l.id) || l.id, l.po * 0.0254]));
function mou(f) {
  const n = f.n, L0 = f.n * f.pas, po = PO.get(f.id), corde = f.brut[0].distanceTo(f.brut.at(-1)), o = f.p.map((q) => q.clone());
  const bosse = (A, d, i0, i1) => o.map((q, i) => { const t = (i - i0) / (i1 - i0); return t <= 0 || t >= 1 ? q.clone() : q.clone().addScaledVector(d, A * Math.sin(Math.PI * t) ** 2); });
  const libre0 = (p) => p.reduce((s, q, i) => s + (f.libre(i) ? Math.max(0, f.r + 0.004 - proche(q, f.r + 0.004)) : 0), 0);
  let mieux = null;
  if (/>P332AV/.test(f.id)) mieux = { p: bosse(0.09, new V3(0, -1, 0), n - Math.round(0.55 / f.pas), n - f.k) };
  else {
    if (!po || corde < 0.3) return; const vise = Math.min(po - 6 * f.r, corde * 1.13); if (vise < L0 * 1.03) return;
    const axe = f.brut.at(-1).clone().sub(f.brut[0]).normalize(), u = new V3(0, 1, 0).cross(axe); if (u.length() < 0.2) u.set(1, 0, 0).cross(axe); u.normalize(); const w = axe.clone().cross(u);
    for (let k = 0; k < 16; k++) { const d = u.clone().multiplyScalar(Math.cos(k * Math.PI / 8)).addScaledVector(w, Math.sin(k * Math.PI / 8)); let A = 0.02, p; for (; A < 0.4; A += 0.01) { p = bosse(A, d, f.k, n - f.k); let l = 0; for (let i = 1; i <= n; i++) l += p[i].distanceTo(p[i - 1]); if (l >= vise) break; } const c = libre0(p) + 0.05 * Math.max(0, d.y) + 0.03 * A; if (!mieux || c < mieux.c) mieux = { c, p, A, d }; }
    dire('mou', f.id, `${L0.toFixed(2)} -> ${vise.toFixed(2)} m, flèche ${(mieux.A * 100).toFixed(0)} cm vers ${mieux.d.toArray().map((v) => v.toFixed(1))}`);
  }
  f.p = new THREE.CatmullRomCurve3(mieux.p, false, 'centripetal').getSpacedPoints(n); f.o = f.p.map((q) => q.clone());
}
const SEULS = process.env.SEULS?.split(',');
for (const f of F) f.fige = (f.r > 0.03 && !/asp2/.test(f.id)) || (SEULS && !SEULS.some((s) => f.id.includes(s)));
// ------------------------------------------------ pièces
const H = 0.02, cle = (i, j, k) => (i + 400) * 1048576 + (j + 100) * 1024 + k + 200, NU = new Map(), vu = new Set(); let np = 0;
surfaces(m.root, 0.006, (x, y, z) => { const k = (Math.round(x * 200) + 2000) * 4194304 + (Math.round(y * 200) + 200) * 2048 + Math.round(z * 200) + 800; if (vu.has(k)) return; vu.add(k); const c = cle(Math.floor(x / H), Math.floor(y / H), Math.floor(z / H)); let l = NU.get(c); if (!l) NU.set(c, l = []); l.push(x, y, z); np++; }); vu.clear();
const N = new V3(); /** Surface la plus proche de q à moins de R : point dans N, distance rendue (R si rien). */
const proche = (q, R) => { let b = R * R; const lo = (v) => Math.floor((v - R) / H), hi = (v) => Math.floor((v + R) / H); for (let i = lo(q.x); i <= hi(q.x); i++) for (let j = lo(q.y); j <= hi(q.y); j++) for (let k = lo(q.z); k <= hi(q.z); k++) { const l = NU.get(cle(i, j, k)); if (l) for (let s = 0; s < l.length; s += 3) { const d = (l[s] - q.x) ** 2 + (l[s + 1] - q.y) ** 2 + (l[s + 2] - q.z) ** 2; if (d < b) { b = d; N.set(l[s], l[s + 1], l[s + 2]); } } } return Math.sqrt(b); };
// ------------------------------------------------ chaînes
for (const f of F) {
  const c = new THREE.CatmullRomCurve3(f.brut, false, 'centripetal'), L = c.getLength(), pas = Math.max(0.012, 1.1 * f.r); f.n = Math.max(10, Math.round(L / pas)); f.p = c.getSpacedPoints(f.n); f.pas = L / f.n;
  f.k = Math.max(1, Math.ceil((3.7 * f.r) / f.pas)); f.libre = (i) => i > f.k && i < f.n - f.k; f.g = f.p.map(() => ({ s: null, n: null, q: null })); f.ap = f.p.map(() => null);
  f.o = f.p.map((q) => q.clone()); for (let t = Math.round((DOUX / f.pas) ** 2 * 1.2); t > 0; t--) { let av = f.o[f.k].clone(); for (let i = f.k + 1; i < f.n - f.k; i++) { const x = f.o[i].clone(); f.o[i].multiplyScalar(2).add(av).add(f.o[i + 1]).multiplyScalar(0.25); av = x; } }
}
if (process.env.MOU) for (const f of F) if (!f.fige) { const e = f.o; mou(f); if (f.o !== e) f.mou = 1; }
dire(`${F.length} boyaux, ${F.reduce((s, f) => s + f.n, 0)} points, ${np} points de surface`);
/** Froissement : part du virage qui ne sert pas (somme des changements de courbure). */
const froisse = () => { let s = 0; const u = new V3(), w = new V3(), x = new V3(); for (const f of F) for (let i = 2; i < f.n - 2; i++) { u.copy(f.p[i]).sub(f.p[i - 1]).normalize(); w.copy(f.p[i + 1]).sub(f.p[i]).normalize(); x.copy(f.p[i + 2]).sub(f.p[i + 1]).normalize(); s += u.cross(w).sub(w.clone().cross(x)).length(); } return s; };
const etat = (q) => { let t = 0, pire = 0, plis = 0; const u = new V3(), w = new V3(); for (const f of F) { let e = 0, R = 99; for (let i = f.k + 2; i < f.n - f.k - 1; i++) { e = Math.max(e, f.r - proche(f.p[i], f.r)); u.copy(f.p[i]).sub(f.p[i - 2]); w.copy(f.p[i + 2]).sub(f.p[i]); R = Math.min(R, 2 * f.pas / Math.max(1e-4, u.angleTo(w)) / f.r); } f.R = R; f.e = e; if (e > 0.0015) t++; if (R < 4) plis++; pire = Math.max(pire, e / f.r); } dire(q, `: froissement ${froisse().toFixed(0)}, ${t} dans une pièce, ${plis} plis`); };
etat('avant');
const a = new V3(), b = new V3(), T0 = 0.06;
for (let it = 0; it < TOURS; it++) {
  const mol = it > TOURS * 0.5 ? 0.3 : 1; const w = 0.008 * Math.max(0, 1 - (1.4 * it) / TOURS) ** 2;
  for (const f of F) if (!f.fige) {
    const { p, n, r } = f;
    for (let i = 2; i <= n - 2; i++) if (f.libre(i)) { a.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(4).sub(p[i - 2]).sub(p[i + 2]).multiplyScalar(1 / 6); p[i].lerp(a, 0.8).lerp(f.o[i], f.mou ? Math.max(w, 0.004) : w); a.copy(p[i + 1]).sub(p[i - 1]); b.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5).sub(p[i]); p[i].addScaledVector(a, (b.dot(a) / (a.lengthSq() || 1)) * 0.5); }
    for (const e of [2, 4, 7]) { if (e > n) continue; const C = r > 0.025 ? 4.4 : 5.2, an = (e * f.pas) / (2 * C * r); if (an > 1.3) continue; const c0 = 2 * C * r * Math.sin(an); for (let i = 0; i + e <= n; i++) { b.copy(p[i + e]).sub(p[i]); const l = b.length() || 1e-6; if (l >= c0) continue; const u = !f.libre(i), h = !f.libre(i + e); if (u && h) continue; const q = ((c0 - l) / l) * (u || h ? 0.8 : 0.4); if (!u) p[i].addScaledVector(b, -q); if (!h) p[i + e].addScaledVector(b, q); } }
    for (let i = 0; i <= n; i++) if (f.libre(i)) {
      const q = p[i], g = f.g[i], vise = r + 0.0035;
      if ((it + i) % 3 === 0 || g.d < vise + 0.004) { g.d = proche(q, r + 0.02); g.s = g.d < r + 0.0199 ? (g.s || new V3()).copy(N) : null; }
      if (!g.s) { g.q = null; continue; }
      if (g.q && (a.copy(q).sub(g.s)).dot(g.n) < 0.15 * r && a.length() < 2.2 * r) { q.copy(g.q); continue; } // jamais au travers d'une paroi
      a.copy(q).sub(g.s); const l = a.length() || 1e-6; if (l < vise) q.addScaledVector(a, (mol * (vise - l)) / l); if (l > 0.35 * r) { (g.n ||= new V3()).copy(a).multiplyScalar(1 / l); (g.q ||= new V3()).copy(q); }
    }
  }
  if (it > 10) { // écart entre boyaux
    const G = new Map(), kc = (q) => Math.floor((q.x + 6) / T0) * 1e6 + Math.floor((q.y + 6) / T0) * 1e3 + Math.floor((q.z + 6) / T0);
    F.forEach((f, u) => f.p.forEach((q, i) => { const k = kc(q), l = G.get(k); if (l) l.push(u, i); else G.set(k, [u, i]); }));
    for (const [k, l] of G) for (let da = 0; da <= 1; da++) for (let dv = da ? -1 : 0; dv <= 1; dv++) for (let dw = da || dv ? -1 : 0; dw <= 1; dw++) { const h = da || dv || dw ? G.get(k + da * 1e6 + dv * 1e3 + dw) : l; if (!h) continue; for (let x = 0; x < l.length; x += 2) for (let y = h === l ? x + 2 : 0; y < h.length; y += 2) { if (l[x] === h[y]) continue; const A = F[l[x]], C = F[h[y]], q = A.p[l[x + 1]], s = C.p[h[y + 1]], fa = A.fige || !A.libre(l[x + 1]), fc = C.fige || !C.libre(h[y + 1]); if (fa && fc) continue; a.copy(q).sub(s); const d = (A.r * (fa && !A.fige ? 1.3 : 1) + C.r * (fc && !C.fige ? 1.3 : 1)) * 1.03 + 0.0015, z = a.lengthSq(); if (z >= d * d) continue; const e = Math.sqrt(z) || 1e-5, v = ((d - e) / e) * 0.9 * mol, pa = fc ? 1 : fa ? 0 : C.r ** 2 / (A.r ** 2 + C.r ** 2); q.addScaledVector(a, v * pa); s.addScaledVector(a, -v * (1 - pa)); } }
  }
  if (it % 100 === 99) etat(`tour ${it + 1}`);
}
for (const f of F.filter((x) => !x.fige && (x.e > 0.0015 || x.R < 4)).sort((x, y) => y.e / y.r - x.e / x.r).slice(0, 30)) console.log('  ', f.id.padEnd(46), `${(f.e * 1000).toFixed(1)} mm, pli ${f.R.toFixed(1)}`);
if (!process.env.ESSAI) {
  const r4 = (v) => Math.round(v * 1e4) / 1e4, FC = new URL('./boyaux.data.js', import.meta.url), FA = new URL('../avance-tvk/boyaux.data.js', import.meta.url), L = readFileSync(FC, 'utf8').split('\n'); let S = readFileSync(FA, 'utf8');
  for (const f of F) if (!f.fige) {
    const P = f.p, inutile = (i) => i % 2 && i > 2 && i < f.n - 2 && a.copy(P[i - 1]).add(P[i + 1]).multiplyScalar(9 / 16).addScaledVector(P[i - 3], -1 / 16).addScaledVector(P[i + 3], -1 / 16).distanceTo(P[i]) < 0.04 * f.r;
    const q = P.filter((_, i) => i <= f.k + 1 || i >= f.n - f.k - 1 || !inutile(i)); q[0] = f.brut[0]; q[q.length - 1] = f.brut.at(-1);
    if (f.src === 'c') { const d = `${JSON.stringify(f.id)}: `, i = L.findIndex((x) => x.startsWith(d)), v = L[i].endsWith(','), y = JSON.parse(L[i].slice(d.length, v ? -1 : undefined)); y.p = q.flatMap((p) => p.toArray().map(r4)); L[i] = d + JSON.stringify(y) + (v ? ',' : ''); }
    else { const d = `"${f.id}":[`, i = S.indexOf(d), j = S.indexOf(']', i); S = `${S.slice(0, i)}${d}${q.flatMap((p) => p.toArray().map((v, k) => r4(v - pose[k]))).join(',')}${S.slice(j)}`; }
  }
  writeFileSync(FC, L.join('\n')); writeFileSync(FA, S); dire('écrit');
}
