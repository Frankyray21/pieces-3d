// Tracés des boyaux hydrauliques du porteur (P083, P117, P187), à relancer après un changement d'orifice, d'organe ou de tôle :
//   node src/refonte/lp12-4845/roulage/calcul-traces.mjs [tours]                écrit traces.js
//   node src/refonte/lp12-4845/roulage/calcul-traces.mjs [tours] electrique     écrit ../electrique/traces.js (extinction,
//   graissage, câbles de batterie), autour des boyaux hydrauliques déjà tracés : à relancer après eux.
// 1. P028 est construit sans ses boyaux ; ses triangles donnent, par cases de 15 mm, la distance à la pièce la plus proche.
// 2. Chaque boyau cherche son chemin libre le plus court (A*), par les fenêtres imposées (« passe ») quand il traverse
//    l'articulation ; il devient un obstacle pour les suivants.
// 3. L'ensemble est relâché : les boyaux se repoussent entre eux et des pièces, se posent un peu par leur poids et ne
//    tournent pas plus court que 6 rayons.
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import B from '../index.js';
import { buildProcedural } from '../../../viewer/assembly.js';
import { releve } from './acheminement.js';

const GROUPE = process.argv[3] || 'hydraulique', EL = GROUPE === 'electrique';
const TOURS = +(process.argv[2] || 400), PAS = 0.015, C = 0.05, MAX = 0.055, t0 = Date.now(), dire = (...x) => console.log(((Date.now() - t0) / 1000).toFixed(1), 's', ...x);
releve.demandes = []; releve.groupe = GROUPE; releve.seul = process.env.SEUL ? new RegExp(process.env.SEUL) : null;
const M = buildProcedural(B, 'P028'); M.root.updateMatrixWorld(true);
const D = [...new Map(releve.demandes.map((d) => [d.cle, d])).values()], cles = new Set(D.map((d) => d.cle));
// ------------------------------------------------------------------ triangles fixes
const X0 = EL ? -3.95 : -2.6, Y0 = 0.3, Z0 = -1.05, NX = EL ? 460 : 370, NY = 118, NZ = 138, champ = new Float32Array(NX * NY * NZ).fill(MAX), ix = (x, y, z) => x + NX * (y + NY * z);
const tri = [], v = [0, 1, 2].map(() => new THREE.Vector3()), c = new THREE.Vector3(), q0 = new THREE.Vector3(), cases = new Map(), vus = new Map();
const caseDe = (x, y, z) => (x + 200) * 1e6 + (y + 200) * 1e3 + z + 200, fl = (x) => Math.floor(x / C);
let NOM = '';
function ajouter(a, b, d, de) {
  const l = [a.distanceToSquared(b), b.distanceToSquared(d), d.distanceToSquared(a)], m = Math.max(...l);
  if (m > 0.0225) { const k = l.indexOf(m), [p, q, r] = [[a, b, d], [b, d, a], [d, a, b]][k], h = p.clone().lerp(q, 0.5); ajouter(p, h, r, de); ajouter(h, q, r, de); return; }
  const lo = a.clone().min(b).min(d), hi = a.clone().max(b).max(d);
  if (hi.x < X0 || lo.x > X0 + NX * PAS || lo.y > Y0 + NY * PAS || hi.y < Y0 || hi.z < Z0 || lo.z > Z0 + NZ * PAS) return;
  const T = new THREE.Triangle(a.clone(), b.clone(), d.clone()), id = tri.length; tri.push([T, de, NOM]);
  for (let x = fl(lo.x); x <= fl(hi.x); x++) for (let y = fl(lo.y); y <= fl(hi.y); y++) for (let z = fl(lo.z); z <= fl(hi.z); z++) { const k = caseDe(x, y, z); if (!cases.has(k)) cases.set(k, []); cases.get(k).push(id); }
  const e = 0.045, i0 = (w, o, n) => Math.max(0, Math.min(n - 1, Math.floor((w - o) / PAS)));
  for (let z = i0(lo.z - e, Z0, NZ); z <= i0(hi.z + e, Z0, NZ); z++) for (let y = i0(lo.y - e, Y0, NY); y <= i0(hi.y + e, Y0, NY); y++) for (let x = i0(lo.x - e, X0, NX); x <= i0(hi.x + e, X0, NX); x++) {
    q0.set(X0 + (x + 0.5) * PAS, Y0 + (y + 0.5) * PAS, Z0 + (z + 0.5) * PAS); T.closestPointToPoint(q0, c); const l = c.distanceTo(q0), i = ix(x, y, z); if (l < champ[i]) champ[i] = l;
  }
}
const souple = /hose|boyau|gaine/i, fils = new Set(['6', '8', '10', '29', '31']);
for (const p of M.parts) p.traverse((o) => {
  if (!o.isMesh || o.userData.isEdges || cles.has(o.userData.trace)) return;
  // Attaches et colliers recalés sur les tracés : ils suivent le boyau.
  for (let q = o; q; q = q.parent) if (q.userData.suit) return;
  // Fils et petits boyaux des autres groupes : posés par eux, après.
  if (!EL && fils.has(p.userData.partRef) && souple.test([].concat(o.material)[0]?.name || '')) return;
  const ch = []; for (let q = o; q; q = q.parent) if (q.userData.partRef) ch.unshift(q.userData.partRef); NOM = `${ch.join('/')} ${[].concat(o.material)[0]?.name}`;
  let de = null; for (let q = o; q; q = q.parent) de ??= q.userData.de ?? null;
  const P = o.geometry.attributes.position, I = o.geometry.index, n = (I ? I.count : P.count) / 3, un = (mat) => {
    for (let t = 0; t < n; t++) { v.forEach((w, k) => w.fromBufferAttribute(P, I ? I.getX(3 * t + k) : 3 * t + k).applyMatrix4(mat)); ajouter(v[0].clone(), v[1].clone(), v[2].clone(), de); }
  };
  if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); un(m.premultiply(o.matrixWorld)); } else un(o.matrixWorld);
});
dire(D.length, 'boyaux,', tri.length, 'triangles');
// ------------------------------------------------------------------ chemins
const cel = (p) => [Math.floor((p.x - X0) / PAS), Math.floor((p.y - Y0) / PAS), Math.floor((p.z - Z0) / PAS)], pt = (i) => new THREE.Vector3(X0 + ((i % NX) + 0.5) * PAS, Y0 + ((Math.floor(i / NX) % NY) + 0.5) * PAS, Z0 + (Math.floor(i / (NX * NY)) + 0.5) * PAS);
const VOIS = []; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) if (x || y || z) VOIS.push([x, y, z, Math.hypot(x, y, z) * PAS]);
/** Dessous des tôles : rien ne pend plus bas (ventre du cadre avant et plancher du cadre arrière). */
const plancher = (x) => (x > 2.0 ? 0.36 : x > 0.44 ? 0.475 : x > -1.15 ? 0.46 : 0.4);
const cout = new Float32Array(NX * NY * NZ), parent = new Int32Array(NX * NY * NZ), tour = new Int32Array(NX * NY * NZ), clos = new Int32Array(NX * NY * NZ); let TOUR = 0;
/** Hors de portée d'un boyau qui sort en p selon d sans tourner plus court que R : l'intérieur du tore tangent à sa sortie. */
const tropCourt = (w, [p, d, R]) => { const x = w.x - p.x, y = w.y - p.y, z = w.z - p.z, a = x * d.x + y * d.y + z * d.z; if (Math.abs(a) > R) return false; const l = Math.sqrt(Math.max(0, x * x + y * y + z * z - a * a)); return a * a + (l - R) ** 2 < R * R * 0.62; };
function chemin(A, E, r, libres, sorties) {
  TOUR++; const a = ix(...cel(A)), e = ix(...cel(E)), T = [], F = [];
  const pousse = (i, f) => { let k = T.length; T.push(i); F.push(f); while (k) { const p = (k - 1) >> 1; if (F[p] <= f) break; T[k] = T[p]; F[k] = F[p]; k = p; } T[k] = i; F[k] = f; };
  const tire = () => { const s = T[0], i = T.pop(), f = F.pop(); if (T.length) { let k = 0; for (;;) { let g = 2 * k + 1; if (g >= T.length) break; if (g + 1 < T.length && F[g + 1] < F[g]) g++; if (F[g] >= f) break; T[k] = T[g]; F[k] = F[g]; k = g; } T[k] = i; F[k] = f; } return s; };
  const libre2 = libres.map((l) => l.clone()), d2 = (5.5 * r) ** 2, w = new THREE.Vector3(), ferme = clos; let vu = 0;
  tour[a] = TOUR; cout[a] = 0; parent[a] = -1; pousse(a, 0);
  while (T.length) {
    const i = tire(); if (i === e) { const l = []; for (let k = e; k >= 0; k = parent[k]) l.push(pt(k)); return l.reverse(); }
    if (ferme[i] === TOUR) continue; ferme[i] = TOUR; if (++vu > 3e6) return null;
    const x = i % NX, y = Math.floor(i / NX) % NY, z = Math.floor(i / (NX * NY));
    for (const [dx, dy, dz, l] of VOIS) {
      const X = x + dx, Y = y + dy, Z = z + dz; if (X < 0 || Y < 0 || Z < 0 || X >= NX || Y >= NY || Z >= NZ) continue;
      const j = ix(X, Y, Z), d = champ[j]; let k = 1;
      w.set(X0 + (X + 0.5) * PAS, Y0 + (Y + 0.5) * PAS, Z0 + (Z + 0.5) * PAS);
      const pres = libre2.some((q) => q.distanceToSquared(w) < d2);
      if (d < Math.max(r + 0.0025, 0.0135)) { if (!pres) continue; k = d > 0.5 * r ? 4 : 45; } else if (d < r + 0.017) k = 1 + ((EL ? 1 : 2.2) * (r + 0.017 - d)) / 0.0145;
      else if (EL) k = 1 + Math.min(0.8, (d - r - 0.017) * 30); // tenu par ses attaches : au ras des tôles plutôt qu'au milieu du vide
      if (w.y < plancher(w.x) + r) { if (!pres) continue; k = 5; }
      for (const o of sorties) if (tropCourt(w, o)) k *= 3.5;
      if (!EL && w.y > 1.5) k *= 1.35;   // de préférence sous le capot
      const g = cout[i] + l * k; if (tour[j] === TOUR && g >= cout[j]) continue;
      tour[j] = TOUR; cout[j] = g; parent[j] = i; pousse(j, g + 1.25 * w.distanceTo(E));
    }
  }
  return null;
}
const occuper = (p, r) => { for (const q of p) { const [x, y, z] = cel(q), n = 4; for (let a = -n; a <= n; a++) for (let b = -n; b <= n; b++) for (let d = -n; d <= n; d++) { const X = x + a, Y = y + b, Z = z + d; if (X < 0 || Y < 0 || Z < 0 || X >= NX || Y >= NY || Z >= NZ) continue; q0.set(X0 + (X + 0.5) * PAS, Y0 + (Y + 0.5) * PAS, Z0 + (Z + 0.5) * PAS); const l = q0.distanceTo(q) - r, i = ix(X, Y, Z); if (l < champ[i]) champ[i] = l; } } };
const longueur = (l) => l.reduce((s, p, i) => (i ? s + p.distanceTo(l[i - 1]) : 0), 0);
const echant = (l, n) => { const k = new THREE.CurvePath(); for (let i = 1; i < l.length; i++) if (l[i].distanceTo(l[i - 1]) > 1e-6) k.add(new THREE.LineCurve3(l[i - 1], l[i])); return Array.from({ length: n + 1 }, (_, i) => k.getPointAt(i / n)); };
const H = [], RC = 6.2;
// D'abord ceux qui traversent la machine (plusieurs fenêtres), puis les plus gros.
const rang = (h) => (h.passe.length > 1 ? h.passe.length : 0);
D.sort((a, b) => rang(b) - rang(a) || b.r - a.r || a.a.p.distanceTo(a.b.p) - b.a.p.distanceTo(b.b.p));
for (const h of D) {
  const { a, b, r } = h, s = a.p.clone().addScaledVector(a.d, 3.4 * r), e = b.p.clone().addScaledVector(b.d, 3.4 * r); let P = h.passe.map((p) => new THREE.Vector3(...p));
  if (P.length && s.x > e.x) P = P.reverse();
  const et = [s, ...P, e], l = [a.p.clone()]; let rate = 0;
  for (let i = 1; i < et.length; i++) {
    if (i > 1 && i < et.length - 1) { l.push(et[i - 1], et[i]); continue; }
    const m = chemin(et[i - 1], et[i], r, [a.p, s, b.p, e, ...(i > 1 ? [et[i - 1]] : []), ...(i < et.length - 1 ? [et[i]] : [])], [...(i === 1 ? [[s, a.d, RC * r]] : []), ...(i === et.length - 1 ? [[e, b.d, RC * r]] : [])]);
    if (!m) { rate++; l.push(et[i - 1], et[i]); } else l.push(et[i - 1], ...m.slice(1, -1), et[i]);
  }
  l.push(b.p.clone());
  if (rate) dire('PAS DE CHEMIN', h.ref, h.r, a.p.toArray().map((x) => x.toFixed(3)).join(' '), '->', b.p.toArray().map((x) => x.toFixed(3)).join(' '));
  // Tracé adouci avant le relâchement (moyennes glissantes), puis échantillonné à pas fixe.
  let L = longueur(l), n = Math.max(12, Math.round(L / 0.014)), p = echant(l, n);
  for (let t = 0; t < 8; t++) for (let i = 1; i < n; i++) p[i].lerp(q0.copy(p[i - 1]).add(p[i + 1]).multiplyScalar(0.5), 0.5);
  L = longueur(p); n = Math.max(12, Math.round(L / 0.014)); p = echant(p, n); const pas = L / n, k = Math.max(1, Math.ceil((1.4 * r) / pas));
  for (let i = 1; i <= k; i++) { p[i].copy(a.p).addScaledVector(a.d, i * pas); p[n - i].copy(b.p).addScaledVector(b.d, i * pas); }
  occuper(p, r); H.push({ ...h, cote: [], p, n, k, h: pas, h0: pas });
}
dire('chemins');
// ------------------------------------------------------------------ relâchement
/** Plus petit rayon de courbure, mesuré comme le contrôle : de part et d'autre d'un point, sur 2 à 2,5 rayons. */
function courbure(h, ou) {
  let serre = 1e9; const e = Math.max(1, Math.round((2.2 * h.r) / h.h));
  for (let i = 1; i < h.n; i++) { const A = h.p[Math.max(0, i - e)], K = h.p[i], E = h.p[Math.min(h.n, i + e)], x = K.clone().sub(A), y = E.clone().sub(K), s = x.angleTo(y), R = (x.length() + y.length()) / 2 / Math.max(s, 1e-6); if (R < serre) { serre = R; if (ou) ou.copy(K); } }
  return serre;
}
const d = new THREE.Vector3(), m = new THREE.Vector3(), JEU = 0.0012, MOU = 18, POUTRE = [[8, 0.12], [4, 0.25], [2, 0.4], [1, 0.7]];
const bouge = (h, i) => i > h.k && i < h.n - h.k;
for (let t = 0; t < TOURS; t++) {
  const fin = t > TOURS - 110;
  for (const h of H) {
    // Longueur : celle du chemin, allongée peu à peu (MOU rayons au plus) tant qu'une courbe est plus serrée que 4,4 rayons.
    if (t && t % 25 === 0 && t < TOURS - 160 && h.h * h.n < h.h0 * h.n + MOU * h.r && courbure(h) < 4.6 * h.r) { h.h += (1.2 * h.r) / h.n; h.long = t; for (let i = 1; i <= h.k; i++) { h.p[i].copy(h.a.p).addScaledVector(h.a.d, i * h.h); h.p[h.n - i].copy(h.b.p).addScaledVector(h.b.d, i * h.h); } }
    // Du mou en trop se reprend : 2 mm par passe quand rien ne serre.
    else if (t > 60 && !fin && t - (h.long || 0) > 60 && h.h * h.n > h.h0 * h.n * 0.97) h.h -= 0.0012 / h.n;
    // Aux fenêtres, le boyau reste à son rang.
    for (const q of h.passe) { let g = -1, e = 1e9; for (let i = h.k + 1; i < h.n - h.k; i++) { const l = EL || h.passe.length < 2 ? h.p[i].distanceTo(m.set(...q)) : Math.abs(h.p[i].x - q[0]); if (l < e) { e = l; g = i; } } if ((EL || h.passe.length < 2 || e < 0.02) && h.p[g].distanceTo(m.set(...q)) < 0.2) { d.set(EL || h.passe.length < 2 ? q[0] - h.p[g].x : 0, q[1] - h.p[g].y, q[2] - h.p[g].z).multiplyScalar(0.25); for (const [o, w] of [[0, 1], [-1, 0.8], [1, 0.8], [-2, 0.5], [2, 0.5], [-3, 0.2], [3, 0.2]]) if (bouge(h, g + o)) h.p[g + o].addScaledVector(d, w); } }
    // Poutre encastrée aux deux douilles (différences quatrièmes), à plusieurs pas : les longues courbes se forment vite.
    const lire = (i, o) => (i < 0 ? o.copy(h.a.p).addScaledVector(h.a.d, i * h.h) : i > h.n ? o.copy(h.b.p).addScaledVector(h.b.d, (h.n - i) * h.h) : o.copy(h.p[i]));
    for (const [s, w] of POUTRE) if (s === 1 || (h.n > 2.5 * s && !fin)) for (let u = 0; u < (s === 1 ? 3 : 1); u++) for (let j = h.k + 1; j < h.n - h.k; j++) {
      const i = u % 2 || t % 2 ? h.n - j : j;
      m.copy(lire(i - s, c)).add(lire(i + s, c)).multiplyScalar(4).sub(lire(i - 2 * s, c)).sub(lire(i + 2 * s, c)).multiplyScalar(1 / 6); h.p[i].lerp(m, w);
    }
    for (let i = h.k + 1; i < h.n - h.k; i++) {
      const p = h.p[i]; m.copy(h.p[i - 1]).add(h.p[i + 1]).multiplyScalar(0.5); if (!fin) p.y -= 0.00006 * Math.min(1, h.r / 0.012);
      const bas = plancher(p.x) + h.r; if (p.y < bas && i > 3 * h.k && i < h.n - 3 * h.k) p.y = bas;
    }
  }
  // Rayon de courbure d'au moins RC rayons de boyau, mesuré sur des cordes de quelques pas : le boyau prend du mou au besoin.
  for (const h of H) for (const s of [2, 4, 7]) for (let i = 0; i + 2 * s <= h.n; i++) {
    const A = h.p[i], K = h.p[i + s], E = h.p[i + 2 * s]; m.copy(A).add(E).multiplyScalar(0.5); const co = A.distanceTo(E) / 2, an = (s * h.h) / (RC * h.r); if (an > 1.45) continue;
    const mini = RC * h.r * Math.sin(an); if (co >= mini) continue;
    d.copy(E).sub(A); if (co < 1e-6) continue; d.multiplyScalar(((mini - co) * 0.3) / (2 * co));
    if (bouge(h, i)) A.sub(d); if (bouge(h, i + 2 * s)) E.add(d);
  }
  // Longueur gardée : maillons de pas fixe.
  for (const h of H) for (let u = 0; u < 6; u++) for (let j = h.k; j < h.n - h.k; j++) {
    const i = u % 2 ? h.n - 1 - j : j, A = h.p[i], E = h.p[i + 1], f = bouge(h, i), g = bouge(h, i + 1); if (!f && !g) continue;
    d.copy(E).sub(A); const l = d.length() || 1e-6; if (fin && l < h.h && l > 0.8 * h.h) continue; // à la fin, le mou en trop s'efface sans onduler
    d.multiplyScalar((l - h.h) / l / (f && g ? 2 : 1)); if (f) A.add(d); if (g) E.sub(d);
  }
  const grille = new Map(); H.forEach((h, a) => h.p.forEach((p, i) => { const k = caseDe(fl(p.x), fl(p.y), fl(p.z)); if (!grille.has(k)) grille.set(k, []); grille.get(k).push([a, i]); }));
  H.forEach((h, a) => h.p.forEach((p, i) => {
    const X = fl(p.x), Y = fl(p.y), Z = fl(p.z);
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const [b, j] of grille.get(caseDe(X + x, Y + y, Z + z)) || []) {
      if (b < a || (b === a && j - i < (9 * h.r) / h.h)) continue; const q = H[b].p[j], l = p.distanceTo(q), De = h.r + H[b].r + 0.0015; if (l >= De) continue;
      d.copy(p).sub(q); if (l < 1e-5) d.set(0, 1, 0); else d.divideScalar(l);
      const f = bouge(h, i), g = bouge(H[b], j); if (!f && !g) continue; const s = ((De - l) * 0.6) / (f && g ? 2 : 1); if (f) p.addScaledVector(d, s); if (g) q.addScaledVector(d, -s);
    }
  }));
  for (const h of H) for (let i = h.k + 1; i < h.n - h.k; i++) {
    const p = h.p[i], X = fl(p.x), Y = fl(p.y), Z = fl(p.z);
    for (let tt = 0; tt < 2; tt++) { let e = h.r + JEU, bon = null;
      for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) {
        if ((x < 0 ? p.x - X * C : x > 0 ? (X + 1) * C - p.x : 0) > e || (y < 0 ? p.y - Y * C : y > 0 ? (Y + 1) * C - p.y : 0) > e || (z < 0 ? p.z - Z * C : z > 0 ? (Z + 1) * C - p.z : 0) > e) continue;
        for (const id of cases.get(caseDe(X + x, Y + y, Z + z)) || []) { const [T3, de] = tri[id]; if (de === h.cle) continue; T3.closestPointToPoint(p, c); const l = c.distanceTo(p); if (l < e) { e = l; (bon ??= new THREE.Vector3()).copy(c); } } }
      if (!bon) { if (!tt) h.cote[i] = null; break; } if (e < 1e-5) break;
      // Un point poussé au travers d'une tôle revient du côté d'où il vient.
      d.copy(p).sub(bon); const avant = h.cote[i]; if (avant && avant[0].dot(d) < 0 && avant[1].distanceTo(bon) < 0.012) { p.copy(bon).addScaledVector(avant[0], h.r + JEU); continue; }
      h.cote[i] = [d.clone().divideScalar(e), bon.clone()];
      p.addScaledVector(d.copy(p).sub(bon).divideScalar(e), (h.r + JEU - e) * 0.8); }
  }
}
dire('relâché');
// ------------------------------------------------------------------ bilan et points utiles
const out = {}; let points = 0;
for (const h of H) {
  const ou = new THREE.Vector3(), serre = courbure(h, ou);
  const aupres = (p) => { const l = new Map(); for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const id of cases.get(caseDe(fl(p.x) + x, fl(p.y) + y, fl(p.z) + z)) || []) { if (tri[id][1] === h.cle) continue; tri[id][0].closestPointToPoint(p, c); const e = c.distanceTo(p) - h.r; if (e < 0.004) l.set(tri[id][2], Math.min(e, l.get(tri[id][2]) ?? 1)); } H.forEach((o) => { if (o.cle !== h.cle) for (const q of o.p) { const e = q.distanceTo(p) - h.r - o.r; if (e < 0.003) l.set(o.ref, Math.min(e, l.get(o.ref) ?? 1)); } }); return [...l].map(([k, e]) => `${k}:${(e * 1000).toFixed(0)}`).join(', '); };
  let pire = 1e9, lieu = null; h.p.forEach((p, i) => { if (!bouge(h, i)) return; for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const id of cases.get(caseDe(fl(p.x) + x, fl(p.y) + y, fl(p.z) + z)) || []) { if (tri[id][1] === h.cle) continue; tri[id][0].closestPointToPoint(p, c); const l = c.distanceTo(p) - h.r; if (l < pire) { pire = l; lieu = p; } } });
  if (serre < 4.5 * h.r || pire < -0.003) console.log(h.ref, 'r', h.r, serre < 4.5 * h.r ? `courbe ${(serre / h.r).toFixed(1)} r à ${ou.toArray().map((x) => x.toFixed(3))} [${aupres(ou)}]` : '', pire < -0.003 ? `mord ${(-pire * 1000).toFixed(0)} mm à ${lieu.toArray().map((x) => x.toFixed(3))} [${aupres(lieu)}]` : '');
  // Tôle franchie : segment de l'axe qui coupe un triangle étranger au boyau.
  const perce = new Set(), rayon = new THREE.Ray(); for (let i = h.k; i < h.n; i++) { const A = h.p[i], E = h.p[i + 1], l = A.distanceTo(E); rayon.set(A, d.copy(E).sub(A).normalize()); for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const id of cases.get(caseDe(fl(A.x) + x, fl(A.y) + y, fl(A.z) + z)) || []) { const [T3, de, nom] = tri[id]; if (de !== h.cle && rayon.intersectTriangle(T3.a, T3.b, T3.c, false, c) && c.distanceTo(A) <= l) perce.add(`${nom} à ${A.toArray().map((q) => q.toFixed(3))}`); } }
  if (perce.size) console.log(h.ref, 'PERCE', [...perce].slice(0, 3).join(' ; '));
  const o = [h.p[0]]; let dir = h.p[1].clone().sub(h.p[0]).normalize(), der = 0;
  for (let i = 1; i < h.n; i++) { const u = h.p[i + 1].clone().sub(h.p[i - 1]).normalize(); if (u.angleTo(dir) > 0.16 || (i - der) * h.h > 0.14 || i === h.k || i === h.n - h.k) { o.push(h.p[i]); der = i; dir = u; } }
  o.push(h.p[h.n]); points += o.length; out[h.cle] = [h.ref, longueur(h.p), o.map((p) => p.toArray().map((x) => Math.round(x * 1e4)))];
}
// SEUL='P083/30$|P117/57$' : seuls ces boyaux (et ceux dont un bout a bougé) sont recalculés ; les autres lignes du fichier restent.
const FICHIER = new URL(EL ? '../electrique/traces.js' : './traces.js', import.meta.url), gardes = releve.seul ? readFileSync(FICHIER, 'utf8').split('\n').filter((l) => l.startsWith("  '") && !out[l.split("'")[1]]) : [];
writeFileSync(FICHIER, `// Axes des ${EL ? 'boyaux d’extinction et de graisse, et des câbles,' : 'boyaux'} du porteur (dixièmes de mm, repère de la machine), écrits par calcul-traces.mjs : ne pas retoucher à la main.\nexport const TRACES = {\n${[...Object.entries(out).map(([k, [ref, L, l]]) => `  '${k}': ${JSON.stringify(l)}, // ${ref || ''} : ${(L / 0.0254).toFixed(0)} po`), ...gardes].join('\n')}\n};\n`);
dire(H.length, 'boyaux,', points, 'points');
process.exit(0);
