// Tracé des boyaux pendants des Cubex 6200 (modèle de type et unité 2819).
//   node scripts/cordes-cubex6200.mjs cubex-mri-6200 | cubex6200-2819
// Chaque boyau est une corde lourde, un peu raide, tenue à ses deux bouts (avec une sortie droite d'embout) et
// laissée tomber sur les pièces du modèle, le sol et les boyaux déjà posés. Les points obtenus sont écrits dans
// src/models/<équipement>/boyaux-trajets.js, lus par boyaux.js : aucun calcul au chargement du site.
import * as THREE from 'three';
import { writeFileSync } from 'node:fs';
import { buildProcedural } from '../src/viewer/assembly.js';
import { sortieCoude } from '../src/models/cubex-mri-6200/boyaux.js';

const id = process.argv[2];
const fichier = new URL(`../src/models/${id}/boyaux-trajets.js`, import.meta.url);
writeFileSync(fichier, 'export const TRAJETS = [];\n'); // les anciens boyaux ne gênent pas le nouveau tracé
const { default: M } = await import(`../src/models/${id}/index.js`);
const { default: BOYAUX, SANS } = await import(`./cordes-${id}.mjs`);
await M.preload();
const { root } = buildProcedural(M, 'P01');
root.updateMatrixWorld(true);

// Nuage de points des surfaces (1,2 cm), rangé en cases de 5 cm.
const CASE = 0.05, PAS = 0.012, cases = new Map();
const cle = (x, y, z) => Math.floor(x / CASE) * 1e6 + Math.floor(y / CASE) * 1e3 + Math.floor(z / CASE);
const ajoute = (x, y, z, r = 0) => { const k = cle(x + 10, y + 1, z + 5); let l = cases.get(k); if (!l) cases.set(k, (l = [])); l.push([x, y, z, r]); };
const vus = new Set(); // un seul point par case de 8 mm
const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), im = new THREE.Matrix4(), mw = new THREE.Matrix4();
for (const piece of root.children) {
  if (SANS.includes(piece.userData.partRef)) continue;
  piece.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry, p = g.attributes.position;
    for (let k = 0; k < (o.isInstancedMesh ? o.count : 1); k++) {
      mw.copy(o.matrixWorld);
      if (o.isInstancedMesh) { o.getMatrixAt(k, im); mw.multiply(im); }
      for (let i = 0; i < p.count; i += 3) {
        a.fromBufferAttribute(p, i).applyMatrix4(mw); b.fromBufferAttribute(p, i + 1).applyMatrix4(mw); c.fromBufferAttribute(p, i + 2).applyMatrix4(mw);
        if (Math.max(a.x, b.x, c.x) < 0.2) continue;
        const n = Math.max(1, Math.ceil(Math.max(a.distanceTo(b), b.distanceTo(c), c.distanceTo(a)) / PAS));
        for (let u = 0; u <= n; u++) for (let v = 0; v <= n - u; v++) {
          const s = u / n, t = v / n, w = 1 - s - t;
          const x = a.x * w + b.x * s + c.x * t, y = a.y * w + b.y * s + c.y * t, z = a.z * w + b.z * s + c.z * t;
          const q = Math.round(x * 125) * 4194304 + Math.round((y + 1) * 125) * 2048 + Math.round((z + 3) * 125);
          if (!vus.has(q)) { vus.add(q); ajoute(x, y, z); }
        }
      }
    }
  });
}

function pousser(q, r) {
  let bx = 0, by = 0, bz = 0, max = 0;
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let k = -1; k <= 1; k++) {
    for (const s of cases.get(cle(q.x + 10 + i * CASE, q.y + 1 + j * CASE, q.z + 5 + k * CASE)) || []) {
      const dx = q.x - s[0], dy = q.y - s[1], dz = q.z - s[2], d = Math.hypot(dx, dy, dz), R = r + s[3] + 0.002;
      if (d < R && d > 1e-6 && R - d > max) { max = R - d; bx = dx / d; by = dy / d; bz = dz / d; }
    }
  }
  if (max) { const m = Math.min(max, 0.02); q.x += bx * m; q.y += by * m; q.z += bz * m; }
  return max;
}

// tenue : longueur gardée droite à chaque bout (raideur d'un gros boyau à la sortie de son embout).
const sortie = [];
for (const h of BOYAUX) {
  const { nom, r, mid = [], mou = 1.02, ends = [true, true], sol = 0, raide = 0.5, tenue = [0, 0] } = h;
  const at = (P, s) => new THREE.Vector3(...P.p).addScaledVector(new THREE.Vector3(...P.d).normalize(), s);
  const bout = (P) => (P.coude ? { p: sortieCoude(P.p, P.d, P.coude), d: P.d } : P);
  const A = bout(h.a), Z = bout(h.b), droit = [ends[0] ? Math.min(0.105, r * 4.5) + 0.015 : 0.03, ends[1] ? Math.min(0.105, r * 4.5) + 0.015 : 0.03].map((x, i) => Math.max(x, tenue[i]));
  const guide = new THREE.CatmullRomCurve3([at(A, droit[0]), ...mid.map((p) => new THREE.Vector3(...p)), at(Z, droit[1])], false, 'centripetal');
  const L = guide.getLength() * mou, N = Math.max(8, Math.ceil(L / 0.035)), l = L / N;
  const q = guide.getSpacedPoints(N), v = q.map(() => new THREE.Vector3());
  // Bouts encastrés : deux points de chaque côté restent dans l'axe de l'embout.
  const fixe = [at(A, droit[0] - l), q[0].clone()], fixeZ = [q[N].clone(), at(Z, droit[1] - l)];
  const pt = (i) => (i < 0 ? fixe[0] : i > N ? fixeZ[1] : q[i]);
  const d = new THREE.Vector3(), e = new THREE.Vector3(), f = new THREE.Vector3();
  const Rm = h.rayon || r * 9, portees = [...new Set([2, 3, Math.max(4, Math.round(Rm / l)), Math.max(6, Math.round((1.6 * Rm) / l))])].filter((m) => m <= N);
  const T = h.tours || 450;
  for (let t = 0; t < T; t++) {
    const av = q.map((x) => x.clone());
    for (let i = 1; i < N; i++) { v[i].y -= 0.0006; v[i].multiplyScalar(0.93); q[i].add(v[i]); }
    for (let it = 0; it < 16; it++) {
      // Raideur : chaque point tiré vers le milieu de ses voisins (plus fort pour un gros boyau).
      for (let i = 0; i <= N; i++) {
        d.addVectors(pt(i - 1), pt(i + 1)).multiplyScalar(0.5).sub(q[i]);
        const k = raide * (i < 5 || i > N - 5 ? 0.45 : 0.1);
        if (i > 0 && i < N) q[i].addScaledVector(d, k);
        if (i - 1 > 0) q[i - 1].addScaledVector(d, -k / 2);
        if (i + 1 < N) q[i + 1].addScaledVector(d, -k / 2);
      }
      for (let i = 0; i < N; i++) {
        e.subVectors(q[i + 1], q[i]); const len = e.length() || 1e-6, m = (len - l) / len;
        const wa = i === 0 ? 0 : 1, wb = i + 1 === N ? 0 : 1; if (!(wa + wb)) continue;
        q[i].addScaledVector(e, (m * wa) / (wa + wb)); q[i + 1].addScaledVector(e, (-m * wb) / (wa + wb));
      }
      // Rayon de courbure plancher : la corde sous un arc de rayon Rm ne raccourcit pas davantage.
      for (const m of portees) for (let i = -1; i + m <= N + 1; i++) {
        const u = pt(i), w = pt(i + m), wa = i <= 0 ? 0 : 1, wb = i + m >= N ? 0 : 1; if (!(wa + wb)) continue;
        e.subVectors(w, u); const len = e.length() || 1e-6, mini = 2 * Rm * Math.sin(Math.min(1.5, (m * l) / (2 * Rm)));
        if (len >= mini) continue;
        const c1 = (0.5 * (len - mini)) / len / (wa + wb);
        if (wa) u.addScaledVector(e, c1); if (wb) w.addScaledVector(e, -c1);
      }
      if (it % 4 === 3) for (let i = 2; i < N - 1; i++) { pousser(q[i], r); if (q[i].y < sol + r) q[i].y = sol + r; }
    }
    for (let i = 1; i < N; i++) { v[i].subVectors(q[i], av[i]); const s = v[i].length(); if (s > 0.02) v[i].multiplyScalar(0.02 / s); }
  }
  let courb = Infinity, touche = 0;
  for (let i = 1; i < N; i++) {
    d.subVectors(q[i], q[i - 1]); e.subVectors(q[i + 1], q[i]);
    const an = d.angleTo(e); if (an > 1e-4) courb = Math.min(courb, l / an);
    if (i > 1 && i < N - 1) touche = Math.max(touche, pousser(f.copy(q[i]), r));
  }
  for (let i = 0; i <= N; i++) ajoute(q[i].x, q[i].y, q[i].z, r);
  for (let i = 0; i < N; i++) { f.lerpVectors(q[i], q[i + 1], 0.5); ajoute(f.x, f.y, f.z, r); }
  const pas = N > 24 ? 2 : 1, garde = q.filter((_, i) => i % pas === 0 || i === N);
  if (pas === 2 && N % 2) garde.splice(-2, 1);
  const rond = (p) => p.toArray().map((x) => +x.toFixed(3));
  const P0 = at(A, 0), P1 = at(Z, 0);
  sortie.push({ nom, r, da: A.d, db: Z.d, ends, p: [P0, ...garde, P1].map(rond) });
  console.log(`${nom.padEnd(14)} L ${L.toFixed(2)} m, y ${Math.min(...q.map((p) => p.y)).toFixed(2)} à ${Math.max(...q.map((p) => p.y)).toFixed(2)}, rayon mini ${(courb / (2 * r)).toFixed(1)} Ø, pénétration ${(touche * 1000).toFixed(0)} mm`);
}
writeFileSync(fichier, `// Généré par scripts/cordes-cubex6200.mjs — ne pas modifier à la main.\n// Repère machine (m) : r rayon, da et db sorties d'embout, p points de l'orifice a à l'orifice b.\nexport const TRAJETS = [\n${sortie.map((t) => JSON.stringify(t)).join(',\n')},\n];\n`);
