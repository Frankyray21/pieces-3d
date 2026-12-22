// Tracé des boyaux de l'unité 2500 (boyaux-liste.js) : chaque boyau est une corde lourde, un peu raide, encastrée dans
// ses deux douilles et laissée tomber sur les pièces du modèle, le sol et les boyaux déjà posés.
//   node src/models/cubex5200-2500/boyaux.calcul.mjs [expression des noms à refaire]
// Écrit boyaux-cordes.js, lu au chargement (aucun calcul sur le site). À relancer si une prise ou la pose change.
// Même méthode que scripts/cordes-cubex6200.mjs ; en plus : coudes et colliers.
import * as THREE from 'three';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { buildProcedural } from '../../viewer/assembly.js';
import { bout } from './boyaux-pose.js';

const SORTIE = new URL('./boyaux-cordes.js', import.meta.url), motif = process.argv[2] ? new RegExp(process.argv[2]) : null;
const anciennes = existsSync(SORTIE) ? (await import('./boyaux-cordes.js')).CORDES : {};
if (!existsSync(SORTIE)) writeFileSync(SORTIE, 'export const CORDES = {};\n');
const { LISTE } = await import('./boyaux-liste.js');
const { default: M } = await import('./index.js');

// ------------------------------------------------ nuage de points des surfaces (un point par case de 8 mm)
const CASE = 0.05, PAS = 0.012, cases = new Map();
const cle = (x, y, z) => Math.floor(x / CASE) * 1e6 + Math.floor(y / CASE) * 1e3 + Math.floor(z / CASE);
const ajoute = (x, y, z, r = 0) => { const k = cle(x + 10, y + 1, z + 5); let l = cases.get(k); if (!l) cases.set(k, (l = [])); l.push(x, y, z, r); };
const cache = process.env.NUAGE;
if (cache && existsSync(cache)) {
  const b = readFileSync(cache), f = new Float32Array(b.buffer, b.byteOffset, b.byteLength / 4);
  for (let i = 0; i < f.length; i += 3) ajoute(f[i], f[i + 1], f[i + 2]);
} else {
  const { root } = buildProcedural(M, 'F04', { sansBoyaux: true });
  root.updateMatrixWorld(true);
  const vus = new Set(), garde = [], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), im = new THREE.Matrix4(), mw = new THREE.Matrix4();
  root.traverse((o) => {
    if (!o.isMesh) return;
    for (let q = o; q; q = q.parent) if (!q.visible) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      mw.copy(o.matrixWorld);
      if (o.isInstancedMesh) { o.getMatrixAt(k, im); mw.multiply(im); }
      for (let i = 0; i < p.count; i += 3) {
        a.fromBufferAttribute(p, i).applyMatrix4(mw); b.fromBufferAttribute(p, i + 1).applyMatrix4(mw); c.fromBufferAttribute(p, i + 2).applyMatrix4(mw);
        const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / PAS));
        for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
          const s = u / n, t = v / n, w = 1 - s - t;
          const x = a.x * w + b.x * s + c.x * t, y = a.y * w + b.y * s + c.y * t, z = a.z * w + b.z * s + c.z * t;
          const q = Math.round((x + 5) * 125) * 4194304 + Math.round((y + 1) * 125) * 2048 + Math.round((z + 3) * 125);
          if (!vus.has(q)) { vus.add(q); ajoute(x, y, z); garde.push(x, y, z); }
        }
      }
    }
  });
  if (cache) writeFileSync(cache, Buffer.from(new Float32Array(garde).buffer));
}

/** Repousse le point q (rayon r) hors du point de surface le plus enfoncé ; rend l'enfoncement. */
function pousser(q, r) {
  let bx = 0, by = 0, bz = 0, max = 0;
  const X = q.x + 10, Y = q.y + 1, Z = q.z + 5;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    const l = cases.get(cle(X + i * CASE, Y + j * CASE, Z + k * CASE)); if (!l) continue;
    for (let s = 0; s < l.length; s += 4) {
      const dx = q.x - l[s], dy = q.y - l[s + 1], dz = q.z - l[s + 2], R = r + l[s + 3] + 0.002, d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= R * R) continue;
      const d = Math.sqrt(d2);
      if (d > 1e-6 && R - d > max) { max = R - d; bx = dx / d; by = dy / d; bz = dz / d; }
    }
  }
  if (max) { const m = Math.min(max, 0.02); q.x += bx * m; q.y += by * m; q.z += bz * m; }
  return max;
}

const V = (p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p));
/** Corde d'un boyau h, de longueur `mou` fois celle du tracé de départ : points de la douille a à la douille b. */
function corde(h, mou) {
  const { r, via = [], sol = 0, raide = 0.5 } = h;
  const A = bout(h, 'a'), Z = bout(h, 'b');
  const at = (P, s) => P.p.clone().addScaledVector(P.d, s), droit = (h.droit ?? 5) * r; // la douille, puis un peu de raideur
  // Tracé de départ : bouts, points de passage et colliers dans l'ordre de `via` ({ p, d } = collier).
  const pts = via.map((p) => (p.p ? V(p.p) : V(p)));
  const guide = new THREE.CatmullRomCurve3([at(A, droit), ...pts, at(Z, droit)], false, 'centripetal');
  const L = guide.getLength() * mou, l0 = Math.min(0.036, Math.max(0.018, r * 2.2)), N = Math.max(6, Math.ceil(L / l0)), l = L / N;
  const q = guide.getSpacedPoints(N), v = q.map(() => new THREE.Vector3()), fixes = new Uint8Array(N + 1); fixes[0] = fixes[N] = 1;
  for (const c of via.filter((p) => p.p)) {
    let k = 1, m = 1e9; q.forEach((p, i) => { const e = p.distanceTo(V(c.p)); if (!fixes[i] && e < m) { m = e; k = i; } });
    const d = V(c.d).normalize(); for (const s of [-1, 0, 1]) if (k + s > 0 && k + s < N) { q[k + s].copy(V(c.p)).addScaledVector(d, s * l); fixes[k + s] = 1; }
  }
  const f0 = at(A, droit - l), f1 = at(Z, droit - l), pt = (i) => (i < 0 ? f0 : i > N ? f1 : q[i]);
  const d = new THREE.Vector3(), e = new THREE.Vector3(), Rm = h.rayon || r * 9;
  const fleche = (l * l) / (2 * Rm);
  const T = h.tours || 420;
  for (let t = 0; t < T; t++) {
    const av = q.map((x) => x.clone());
    for (let i = 1; i < N; i++) if (!fixes[i]) { v[i].y -= 0.0006 * (h.poids ?? 1); v[i].multiplyScalar(0.93); q[i].add(v[i]); }
    for (let it = 0; it < 16; it++) {
      for (let i = 0; i <= N; i++) { // raideur : vers le milieu des voisins
        d.addVectors(pt(i - 1), pt(i + 1)).multiplyScalar(0.5).sub(q[i]);
        const k = raide * (i < 5 || i > N - 5 ? 0.45 : 0.12);
        if (!fixes[i]) q[i].addScaledVector(d, k);
        if (i > 0 && !fixes[i - 1]) q[i - 1].addScaledVector(d, -k / 2);
        if (i < N && !fixes[i + 1]) q[i + 1].addScaledVector(d, -k / 2);
      }
      for (let i = 0; i < N; i++) { // chaînons de longueur fixe
        e.subVectors(q[i + 1], q[i]); const len = e.length() || 1e-6, m = (len - l) / len, wa = fixes[i] ? 0 : 1, wb = fixes[i + 1] ? 0 : 1;
        if (!(wa + wb)) continue;
        q[i].addScaledVector(e, (m * wa) / (wa + wb)); q[i + 1].addScaledVector(e, (-m * wb) / (wa + wb));
      }
      for (const ordre of [0, 1]) for (let j = 0; j <= N; j++) { // rayon de courbure plancher : flèche de chaque triplet bornée
        const i = ordre ? N - j : j, u = pt(i - 1), w = pt(i + 1);
        d.addVectors(u, w).multiplyScalar(0.5).sub(q[i]); const f = d.length(); if (f <= fleche) continue;
        const m0 = fixes[i] ? 0 : 1, m1 = i < 1 || fixes[i - 1] ? 0 : 1, m2 = i > N - 1 || fixes[i + 1] ? 0 : 1, som = m0 + (m1 + m2) / 4; if (!som) continue;
        const c = (f - fleche) / f / som;
        if (m0) q[i].addScaledVector(d, c); if (m1) u.addScaledVector(d, -c / 2); if (m2) w.addScaledVector(d, -c / 2);
      }
      if (it % 4 === 3) for (let i = 1; i < N; i++) if (!fixes[i]) { pousser(q[i], r); if (q[i].y < sol + r) q[i].y = sol + r; }
    }
    for (let i = 1; i < N; i++) { v[i].subVectors(q[i], av[i]); const s = v[i].length(); if (s > 0.02) v[i].multiplyScalar(0.02 / s); }
  }
  // Rayon mini, enfoncement restant.
  let courb = 1e9, touche = 0;
  const p = [f0, ...q, f1], f = new THREE.Vector3();
  for (let i = 1; i < p.length - 1; i++) { d.subVectors(p[i], p[i - 1]); e.subVectors(p[i + 1], p[i]); const an = d.angleTo(e); if (an > 1e-4) courb = Math.min(courb, l / an); }
  for (let i = 2; i < N - 1; i++) touche = Math.max(touche, pousser(f.copy(q[i]), r));
  const s = [at(A, 0), at(A, droit * 0.55), ...q, at(Z, droit * 0.55), at(Z, 0)].map((o) => o.toArray().map((x) => +x.toFixed(4)));
  return { s, L, rayon: courb / r, touche: touche * 1000, note: Math.min(courb / r, 9) - Math.max(0, touche * 1000 - 2) * 0.7, mou };
}
/** Longueur choisie : la première qui respecte le rayon de courbure sans rien traverser, sinon la meilleure. */
function poser(h) {
  let m = null;
  for (const mou of h.mou ? [].concat(h.mou) : [1.0, 1.02, 0.98, 1.05, 0.96, 1.09, 0.93, 1.14]) { const c = corde(h, mou); if (!m || c.note > m.note + 0.05) m = c; if (m.note >= 8) break; }
  const y = m.s.map((o) => o[1]);
  console.log(`${h.nom.padEnd(22)} L ${m.L.toFixed(2)} m (× ${m.mou}), y ${Math.min(...y).toFixed(2)} à ${Math.max(...y).toFixed(2)}, rayon mini ${m.rayon.toFixed(1)} r${m.rayon < 5 ? ' <<' : ''}, enfoncé ${m.touche.toFixed(0)} mm${m.touche > 5 ? ' **' : ''}`);
  return m.s;
}

const cordes = {};
for (const h of LISTE) {
  const pts = motif && !motif.test(h.nom) && anciennes[h.nom] ? anciennes[h.nom] : poser(h);
  cordes[h.nom] = pts;
  for (let i = 2; i < pts.length - 2; i++) { ajoute(...pts[i], h.r); if (i + 1 < pts.length - 2) ajoute(...pts[i].map((x, k) => (x + pts[i + 1][k]) / 2), h.r); }
}
writeFileSync(SORTIE, `// Généré par boyaux.calcul.mjs — ne pas modifier à la main. Points de l'âme de chaque boyau (m, repère F04).\nexport const CORDES = {\n${Object.entries(cordes).map(([n, p]) => `  ${JSON.stringify(n)}: ${JSON.stringify(p)},`).join('\n')}\n};\n`);
