// Raccords des boyaux : chaque bout de boyau doit finir dans un raccord, lui-même posé sur une pièce de la machine.
//   node scripts/audit-raccords.mjs --eq stm-1500 [P002 P010…] [--ancien] [--json sortie.json] [--tout] [--mats]
// Sans vue nommée : la vue d'ouverture de l'équipement. --ancien : modèle de src/models/ même s'il a été refait.
// --tout : liste aussi les bouts corrects ; --mats : matériaux des tubes trouvés (pour régler SOUPLE).
//
// Méthode, sur les triangles du modèle : chaque maillage est découpé en morceaux d'un seul tenant ; un morceau
// souple ouvert à ses deux bouts est un boyau. À chaque bout, on suit de proche en proche les petits morceaux qui se
// touchent (sertissage, écrou, coude, adaptateur) jusqu'à une pièce de la machine. Verdicts :
//   LIBRE     rien au bout, ou un raccord qui ne touche aucune pièce (il flotte) ;
//   SANS RACCORD  le boyau entre directement dans une pièce, sans embout ;
//   ÉCART     le raccord le plus proche est plus loin que le bout du boyau (jeu visible, en mm) ;
//   DÉSAXÉ    l'embout n'est pas dans l'axe du boyau ;
//   PLI       le boyau tourne plus serré que quatre fois son rayon ;
//   TRAVERSE  le boyau passe dans une pièce pleine.
// Un bouchon au bout d'un boyau volontairement débranché compte comme LIBRE : le noter dans RELEVE.md.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../src/viewer/assembly.js';
import { place } from './outils/place.mjs';

const args = process.argv.slice(2);
const flag = (n) => { const i = args.indexOf(n); if (i >= 0) args.splice(i, 1); return i >= 0; };
const val = (n) => { const i = args.indexOf(n); return i >= 0 ? args.splice(i, 2)[1] : null; };
const eq = val('--eq'), sortie = val('--json'), ancien = flag('--ancien'), tout = flag('--tout'), mats = flag('--mats');
if (!eq) { console.log('Il manque --eq <id>.'); process.exit(2); }
const SOUPLE = /hose|boyau|rubber|caoutchouc|gaine|flex|tresse|pushlok/i;
const PAS_SOUPLE = /^(tire|pneu|chenille|track)/i;

const refait = !ancien && existsSync(new URL(`../src/refonte/${eq}/index.js`, import.meta.url));
const mod = await import(`../src/${refait ? 'refonte' : 'models'}/${eq}/index.js`);
const B = mod.default;
if (B.preload) await B.preload();
const data = JSON.parse(readFileSync(new URL(`../public/equipment/${eq}/data.json`, import.meta.url), 'utf8'));
let vues = args.filter((a) => !a.startsWith('--'));
if (!vues.length) vues = [data.root || Object.keys(data.assemblies).find((k) => B[k])];

await place('audit');
const V = (a, i) => [a[3 * i], a[3 * i + 1], a[3 * i + 2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const len = (a) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
const unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const mm = (v) => Math.round(v * 1000);

/** Découpe un maillage (repère monde) en morceaux d'un seul tenant. */
function morceaux(o, M, mat, piece, out) {
  const g = o.geometry, pos = g.attributes.position, idx = g.index, n = pos.count;
  const nt = Math.floor((idx ? idx.count : n) / 3);
  if (!nt) return;
  const P = new Float64Array(n * 3), v = new THREE.Vector3();
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(pos, i).applyMatrix4(M); P[3 * i] = v.x; P[3 * i + 1] = v.y; P[3 * i + 2] = v.z; }
  // Sommets confondus (0,02 mm).
  const W = new Int32Array(n), cles = new Map(), U = [];
  for (let i = 0; i < n; i++) {
    const k = `${Math.round(P[3 * i] * 5e4)},${Math.round(P[3 * i + 1] * 5e4)},${Math.round(P[3 * i + 2] * 5e4)}`;
    let w = cles.get(k);
    if (w === undefined) { w = U.length; cles.set(k, w); U.push(i); }
    W[i] = w;
  }
  const pere = new Int32Array(U.length).map((_, i) => i);
  const f = (x) => { while (pere[x] !== x) { pere[x] = pere[pere[x]]; x = pere[x]; } return x; };
  const T = new Int32Array(nt * 3);
  for (let t = 0; t < nt; t++) {
    const a = W[idx ? idx.getX(3 * t) : 3 * t], b = W[idx ? idx.getX(3 * t + 1) : 3 * t + 1], c = W[idx ? idx.getX(3 * t + 2) : 3 * t + 2];
    T[3 * t] = a; T[3 * t + 1] = b; T[3 * t + 2] = c;
    const ra = f(a), rb = f(b); if (ra !== rb) pere[rb] = ra;
    const rc = f(c), rd = f(a); if (rc !== rd) pere[rc] = rd;
  }
  const S = new Float64Array(U.length * 3);
  U.forEach((i, w) => { S[3 * w] = P[3 * i]; S[3 * w + 1] = P[3 * i + 1]; S[3 * w + 2] = P[3 * i + 2]; });
  const par = new Map();
  for (let t = 0; t < nt; t++) {
    const a = T[3 * t], b = T[3 * t + 1], c = T[3 * t + 2];
    if (a === b || b === c || a === c) continue;
    const r = f(a);
    let m = par.get(r);
    if (!m) { m = { S, tri: [], mat, piece, min: [1e9, 1e9, 1e9], max: [-1e9, -1e9, -1e9], id: out.length }; par.set(r, m); out.push(m); }
    m.tri.push(a, b, c);
    for (const w of [a, b, c]) for (let k = 0; k < 3; k++) { const x = S[3 * w + k]; if (x < m.min[k]) m.min[k] = x; if (x > m.max[k]) m.max[k] = x; }
  }
}

/** Bords libres d'un morceau : boucles de sommets. null si le morceau n'a pas exactement deux bouts. */
function boyau(m) {
  const E = new Map();
  for (let i = 0; i < m.tri.length; i += 3) for (let k = 0; k < 3; k++) {
    const a = m.tri[i + k], b = m.tri[i + (k + 1) % 3], c = a < b ? a * 67108864 + b : b * 67108864 + a;
    E.set(c, (E.get(c) || 0) + 1);
  }
  const N = new Map(), lien = (a, b) => { if (!N.has(a)) N.set(a, []); N.get(a).push(b); };
  let ouverts = 0;
  for (const [c, n] of E) if (n === 1) { const a = Math.floor(c / 67108864), b = c % 67108864; lien(a, b); lien(b, a); ouverts++; }
  m.ferme = ouverts === 0;
  if (!ouverts) return null;
  const vu = new Set(), boucles = [];
  for (const s of N.keys()) {
    if (vu.has(s)) continue;
    const l = [], pile = [s]; vu.add(s);
    while (pile.length) { const x = pile.pop(); l.push(x); for (const y of N.get(x)) if (!vu.has(y)) { vu.add(y); pile.push(y); } }
    if (l.length >= 3) boucles.push(l);
  }
  if (boucles.length !== 2) return null;
  // Ligne centrale : couches successives de sommets depuis le premier bout.
  const A = new Map(), l2 = (a, b) => { if (!A.has(a)) A.set(a, new Set()); A.get(a).add(b); };
  for (let i = 0; i < m.tri.length; i += 3) for (let k = 0; k < 3; k++) { const a = m.tri[i + k], b = m.tri[i + (k + 1) % 3]; l2(a, b); l2(b, a); }
  const centre = (l) => { const c = [0, 0, 0]; for (const w of l) for (let k = 0; k < 3; k++) c[k] += m.S[3 * w + k] / l.length; return c; };
  const ligne = [], fait = new Set(boucles[0]); let couche = boucles[0];
  while (couche.length) { ligne.push(centre(couche)); const suite = []; for (const a of couche) for (const b of A.get(a)) if (!fait.has(b)) { fait.add(b); suite.push(b); } couche = suite; }
  const r = boucles.map((l) => { const c = centre(l); return l.reduce((s, w) => s + len(sub(V(m.S, w), c)), 0) / l.length; });
  let L = 0; for (let i = 1; i < ligne.length; i++) L += len(sub(ligne[i], ligne[i - 1]));
  const c0 = centre(boucles[0]), c1 = centre(boucles[1]);
  ligne[ligne.length - 1] = c1;
  const n = ligne.length;
  if (n < 3 || L < 5 * Math.max(...r) || Math.max(...r) > 0.09) return null;
  const pas = Math.max(1, Math.min(3, Math.floor(n / 4)));
  return { r: (r[0] + r[1]) / 2, L, ligne, bouts: [{ c: c0, d: unit(sub(c0, ligne[pas])) }, { c: c1, d: unit(sub(c1, ligne[n - 1 - pas])) }] };
}

const touche = (m, c, R) => { let d = 0; for (let k = 0; k < 3; k++) { const x = c[k] < m.min[k] ? m.min[k] - c[k] : c[k] > m.max[k] ? c[k] - m.max[k] : 0; d += x * x; } return d <= R * R; };
const diag = (m) => len(sub(m.max, m.min));

/** Échantillonne les triangles d'un morceau dans la boule (c, R) : une case de grille par point. */
const TAS = new Float64Array(9 * 4096);
function semer(m, c, R, pas, cases) {
  const [cx, cy, cz] = c, S = m.S, inv = 1 / pas;
  for (let i = 0; i < m.tri.length; i += 3) {
    let h = 0; // le triangle, repère centré sur le bout
    for (let k = 0; k < 3; k++) { const w = 3 * m.tri[i + k]; TAS[h++] = S[w] - cx; TAS[h++] = S[w + 1] - cy; TAS[h++] = S[w + 2] - cz; }
    while (h) {
      h -= 9;
      const ax = TAS[h], ay = TAS[h + 1], az = TAS[h + 2], bx = TAS[h + 3], by = TAS[h + 4], bz = TAS[h + 5], dx = TAS[h + 6], dy = TAS[h + 7], dz = TAS[h + 8];
      const gx = (ax + bx + dx) / 3, gy = (ay + by + dy) / 3, gz = (az + bz + dz) / 3;
      const e = Math.sqrt(Math.max((ax - gx) ** 2 + (ay - gy) ** 2 + (az - gz) ** 2, (bx - gx) ** 2 + (by - gy) ** 2 + (bz - gz) ** 2, (dx - gx) ** 2 + (dy - gy) ** 2 + (dz - gz) ** 2));
      const l = R + e;
      if (gx * gx + gy * gy + gz * gz > l * l) continue;
      if (e <= pas) {
        const k = Math.floor(gx * inv) * 1048576 + Math.floor(gy * inv) * 1024 + Math.floor(gz * inv);
        let q = cases.get(k); if (!q) cases.set(k, (q = new Map())); if (!q.has(m)) q.set(m, [gx + cx, gy + cy, gz + cz]);
        continue;
      }
      // On coupe le plus long côté.
      const ab = (ax - bx) ** 2 + (ay - by) ** 2 + (az - bz) ** 2, bd = (bx - dx) ** 2 + (by - dy) ** 2 + (bz - dz) ** 2, da = (dx - ax) ** 2 + (dy - ay) ** 2 + (dz - az) ** 2;
      const met = (o, x1, y1, z1, x2, y2, z2, x3, y3, z3) => { TAS[o] = x1; TAS[o + 1] = y1; TAS[o + 2] = z1; TAS[o + 3] = x2; TAS[o + 4] = y2; TAS[o + 5] = z2; TAS[o + 6] = x3; TAS[o + 7] = y3; TAS[o + 8] = z3; };
      if (ab >= bd && ab >= da) { const x = (ax + bx) / 2, y = (ay + by) / 2, z = (az + bz) / 2; met(h, ax, ay, az, x, y, z, dx, dy, dz); met(h + 9, x, y, z, bx, by, bz, dx, dy, dz); }
      else if (bd >= da) { const x = (bx + dx) / 2, y = (by + dy) / 2, z = (bz + dz) / 2; met(h, ax, ay, az, bx, by, bz, x, y, z); met(h + 9, ax, ay, az, x, y, z, dx, dy, dz); }
      else { const x = (ax + dx) / 2, y = (ay + dy) / 2, z = (az + dz) / 2; met(h, ax, ay, az, bx, by, bz, x, y, z); met(h + 9, x, y, z, bx, by, bz, dx, dy, dz); }
      h += 18;
    }
  }
}

function bout(tousM, H, b, autresB) {
  const { r } = H, { c, d } = b, R = Math.min(0.24, Math.max(0.1, 8 * r)), pas = Math.min(0.0038, Math.max(0.002, r * 0.25));
  const pres = tousM.filter((m) => m !== H.m && touche(m, c, R));
  const cases = new Map();
  for (const m of pres) semer(m, c, R, pas, cases);
  // Contacts entre morceaux (cases voisines), avec le point de contact.
  const vois = new Map(), note = (a, x, p) => { if (!vois.has(a)) vois.set(a, new Map()); const s = vois.get(a); if (!s.has(x)) s.set(x, []); if (s.get(x).length < 60) s.get(x).push(p); };
  const depart = new Map(); let pluspres = 1e9;
  for (const [k, s] of cases) {
    for (const [m, p] of s) {
      const q = sub(p, c), t = dot(q, d), rad = len(add(q, d, -t));
      if (t > -2.6 * r && rad < 1.5 * r + 0.002 && !m.boyau) { if (t > 0) pluspres = Math.min(pluspres, t); if (t < Math.max(0.6 * r, 0.004)) { if (!depart.has(m)) depart.set(m, []); depart.get(m).push([t, rad]); } }
    }
    for (const dk of [0, 1, 1024, 1048576, 1025, 1048577, 1049600, 1048575, 1023, 1047552]) {
      const s2 = dk ? cases.get(k + dk) : s; if (!s2) continue;
      for (const [m, p] of s) for (const [x, p2] of s2) if (m !== x) { note(m, x, p); note(x, m, p2); }
    }
  }
  const grand = (m) => !m.boyau && (diag(m) > Math.max(0.17, 10 * r) || [0, 1, 2].some((k) => m.min[k] < c[k] - R || m.max[k] > c[k] + R));
  const petits = [...depart.keys()].filter((m) => !grand(m));
  // Un embout : petit morceau qui entoure ou prolonge le bout du boyau.
  const embouts = petits.filter((m) => depart.get(m).some(([t, rad]) => rad > 0.35 * r));
  if (!embouts.length) {
    const direct = [...depart.keys()].filter(grand);
    if (direct.length) return { v: 'SANS RACCORD', vers: direct[0].piece };
    if (pluspres < 0.06) return { v: 'ÉCART', mm: mm(pluspres) };
    return { v: 'LIBRE' };
  }
  // Désaxé : le milieu de l'embout sort de l'axe du boyau.
  let ecartAxe = 1e9;
  for (const m of embouts) { const g = [0, 1, 2].map((k) => (m.min[k] + m.max[k]) / 2), q = sub(g, c), t = dot(q, d); ecartAxe = Math.min(ecartAxe, len(add(q, d, -t))); }
  // De proche en proche jusqu'à une pièce de la machine ; un appui en arrière du bout (sertissage posé sur le pont) ne compte pas.
  const vu = new Set(embouts), file = [...embouts]; let but = null, autre = null;
  while (file.length && !but) {
    const m = file.shift();
    for (const [x, pts] of vois.get(m) || []) {
      if (vu.has(x)) continue;
      if (x.boyau) { if (x !== H.m) { const o = autresB.find((q) => q.H.m === x && q.b !== b && len(sub(q.b.c, c)) < R); if (o) autre = x; } continue; }
      if (!pts.some((p) => dot(sub(p, c), d) > -0.4 * r)) continue;
      vu.add(x);
      if (grand(x)) { but = x; break; }
      file.push(x);
    }
  }
  if (!but && !autre && vu.size < 14) return { v: 'LIBRE', suite: vu.size };
  if (ecartAxe > Math.max(0.9 * r, 0.006)) return { v: 'DÉSAXÉ', mm: mm(ecartAxe), vers: but?.piece };
  return { v: 'ok', vers: but ? but.piece : autre ? 'autre boyau' : 'chaîne de raccords' };
}

/** Points de la ligne centrale à l'intérieur d'un morceau fermé (parité d'un rayon). */
function dedans(m, p) {
  for (let k = 0; k < 3; k++) if (p[k] < m.min[k] || p[k] > m.max[k]) return false;
  let n = 0; const D = [0.5773, 0.5211, 0.6286];
  for (let i = 0; i < m.tri.length; i += 3) {
    const a = V(m.S, m.tri[i]), e1 = sub(V(m.S, m.tri[i + 1]), a), e2 = sub(V(m.S, m.tri[i + 2]), a), h = cross(D, e2), det = dot(e1, h);
    if (Math.abs(det) < 1e-16) continue;
    const s = sub(p, a), u = dot(s, h) / det; if (u < 0 || u > 1) continue;
    const q = cross(s, e1), w = dot(D, q) / det; if (w < 0 || u + w > 1) continue;
    if (dot(e2, q) / det > 1e-7) n++;
  }
  return n % 2 === 1;
}

/** Premier obstacle entre p et la caméra (direction u, distance D) : 0 si la vue est dégagée. */
function cache(tousM, m0, p, u, D) {
  let n = 0;
  const q = add(p, u, D), lo = [0, 1, 2].map((k) => Math.min(p[k], q[k])), hi = [0, 1, 2].map((k) => Math.max(p[k], q[k]));
  for (const m of tousM) {
    if (m === m0 || [0, 1, 2].some((k) => m.max[k] < lo[k] || m.min[k] > hi[k])) continue;
    for (let i = 0; i < m.tri.length; i += 3) {
      const A = 3 * m.tri[i], C = 3 * m.tri[i + 1], E = 3 * m.tri[i + 2], T = m.S; let loin = false;
      for (let k = 0; k < 3 && !loin; k++) loin = Math.max(T[A + k], T[C + k], T[E + k]) < lo[k] || Math.min(T[A + k], T[C + k], T[E + k]) > hi[k];
      if (loin) continue;
      const a = V(m.S, m.tri[i]), e1 = sub(V(m.S, m.tri[i + 1]), a), e2 = sub(V(m.S, m.tri[i + 2]), a), h = cross(u, e2), det = dot(e1, h);
      if (Math.abs(det) < 1e-16) continue;
      const s = sub(p, a), x = dot(s, h) / det; if (x < 0 || x > 1) continue;
      const c = cross(s, e1), w = dot(u, c) / det; if (w < 0 || x + w > 1) continue;
      const t = dot(e2, c) / det; if (t > 0 && t < D) { n++; break; }
    }
  }
  return n;
}
/** Direction de caméra qui montre le mieux un bout de boyau : de côté, de préférence au-dessus, sans rien devant. */
function vueDe(tousM, h, b) {
  const D = Math.max(0.22, 14 * h.r); let mieux = null, note = 1e9;
  const x = unit(Math.abs(b.d[1]) > 0.9 ? cross(b.d, [1, 0, 0]) : cross(b.d, [0, 1, 0])), y = cross(b.d, x);
  for (let i = 0; i < 8; i++) for (const av of [0.25, -0.35]) {
    const a = (i * Math.PI) / 4, u = unit(add(add([0, 0, 0], add(add([0, 0, 0], x, Math.cos(a)), y, Math.sin(a))), b.d, av));
    const p = add(b.c, u, 1.7 * h.r), n = cache(tousM, h.m, p, u, D) * 3 + (u[1] < -0.1 ? 2.5 : 0) - u[1] * 0.8;
    if (n < note) { note = n; mieux = u; }
  }
  return { u: mieux, D };
}

const bilan = {};
for (const id of vues) {
  const model = buildProcedural(B, id);
  if (!model) { console.log(`✕ ${id} : aucun modèle`); continue; }
  model.root.updateMatrixWorld(true);
  const M = [];
  model.root.traverse((o) => {
    if (!o.isMesh || o.userData.isEdges || !o.geometry?.attributes?.position) return;
    const chemin = []; for (let q = o; q; q = q.parent) { if (q.userData.partRef) chemin.unshift(q.userData.partRef); else if (q.userData.isAssembly && q !== model.root) chemin.unshift(q.userData.assemblyId); }
    const mat = [].concat(o.material)[0]?.name || '', piece = chemin.join('/') || '(hors liste)';
    if (o.isInstancedMesh) { const I = new THREE.Matrix4(); for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, I); morceaux(o, I.premultiply(o.matrixWorld), mat, piece, M); } }
    else morceaux(o, o.matrixWorld, mat, piece, M);
  });
  const parMat = {};
  const H = [];
  for (const m of M) {
    const souple = SOUPLE.test(m.mat) && !PAS_SOUPLE.test(m.mat);
    if (!souple && !mats) continue;
    const h = boyau(m);
    if (!h) continue;
    parMat[m.mat] = (parMat[m.mat] || 0) + 1;
    if (!souple) continue;
    m.boyau = true; h.m = m; H.push(h);
  }
  if (mats) console.log(id, 'tubes par matériau :', JSON.stringify(parMat));
  const bouts = H.flatMap((h) => h.bouts.map((b) => ({ H: h, b })));
  const L = [], tousBouts = [], compte = { boyaux: H.length, bouts: bouts.length };
  const place = (p) => p.map((x) => x.toFixed(3)).join(' ');
  for (const { H: h, b } of bouts) {
    const v = bout(M, h, b, bouts);
    compte[v.v] = (compte[v.v] || 0) + 1;
    const e = { v: v.v, mm: v.mm, piece: h.m.piece, r: mm(h.r), p: b.c.map((x) => +x.toFixed(3)), d: b.d.map((x) => +x.toFixed(2)), vers: v.vers };
    if (sortie) { const w = vueDe(M, h, b); e.u = w.u.map((x) => +x.toFixed(3)); e.D = +w.D.toFixed(3); }
    tousBouts.push(e);
    if (v.v !== 'ok' || tout) L.push(e);
  }
  const pleins = M.filter((m) => !m.boyau && diag(m) > 0.05 && !SOUPLE.test(m.mat));
  for (const h of H) {
    // Pli : rayon de courbure mesuré sur trois points distants d'environ deux rayons.
    let serre = 1e9, ou = null; const l = h.ligne;
    for (let i = 1, j = 0, k = 1; i < l.length - 1; i++) {
      while (len(sub(l[i], l[j])) > 2.5 * h.r && j < i - 1) j++;
      k = Math.max(k, i + 1); while (k < l.length - 1 && len(sub(l[k], l[i])) < 2 * h.r) k++;
      const a = sub(l[i], l[j]), b = sub(l[k], l[i]), s = len(cross(a, b)) / (len(a) * len(b) || 1);
      if (s > 0.2) { const rc = len(sub(l[k], l[j])) / (2 * s); if (rc < serre) { serre = rc; ou = l[i]; } }
    }
    if (serre < 3.6 * h.r) { compte.PLI = (compte.PLI || 0) + 1; L.push({ v: 'PLI', piece: h.m.piece, r: mm(h.r), rayon: +(serre / h.r).toFixed(1), p: ou.map((x) => +x.toFixed(3)) }); }
    const t = new Map();
    let s = 0; const total = h.L;
    for (let i = 1; i < l.length; i++) {
      s += len(sub(l[i], l[i - 1]));
      if (s < 3.5 * h.r || s > total - 3.5 * h.r) continue;
      for (const m of pleins) {
        if (m.ferme === undefined) boyau(m);
        // Ses propres embouts, enfilés sur les derniers centimètres du boyau, ne comptent pas.
        if (diag(m) < 14 * h.r && (s < 9 * h.r || s > total - 9 * h.r)) continue;
        if (m.ferme && dedans(m, l[i])) { const x = t.get(m) || { n: 0, p: l[i] }; x.n++; t.set(m, x); }
      }
    }
    for (const [m, x] of t) { compte.TRAVERSE = (compte.TRAVERSE || 0) + 1; L.push({ v: 'TRAVERSE', piece: h.m.piece, r: mm(h.r), vers: m.piece, mat: m.mat, n: x.n, p: x.p.map((y) => +y.toFixed(3)) }); }
  }
  bilan[id] = { compte, bouts: tousBouts, autres: L.filter((x) => x.v === 'PLI' || x.v === 'TRAVERSE') };
  console.log(`${eq} ${id} : ${Object.entries(compte).map(([k, n]) => `${k} ${n}`).join(' ; ')}`);
  for (const x of L) console.log(`  ${x.v}${x.mm != null ? ` ${x.mm} mm` : ''}${x.rayon ? ` ${x.rayon} r` : ''}  pièce ${x.piece}, rayon ${x.r} mm, à ${place(x.p)}${x.d ? ` vers ${x.d.join(' ')}` : ''}${x.vers ? ` → ${x.vers}` : ''}${x.mat ? ` (${x.mat})` : ''}`);
}
if (sortie) writeFileSync(sortie, JSON.stringify(bilan));
process.exit(0);
