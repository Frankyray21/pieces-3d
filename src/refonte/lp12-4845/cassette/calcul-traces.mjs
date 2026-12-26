// Calcul des tracés des boyaux de la cassette (à relancer après un changement de prises.js ou de liaisons()) :
//   node src/refonte/lp12-4845/cassette/calcul-traces.mjs     écrit traces.js
// Chaque boyau part de ses points de passage, puis on relâche l'ensemble : ils se repoussent entre eux et des pièces,
// ne tournent pas plus court que 6 rayons, et se posent par leur poids sur le plancher et sur la dalle du bras.
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { S, G, T } from '../commun.js';
import * as K from './index.js';
import { liaisons } from './boyaux.js';
import { traceDe } from './formes.js';

const TOURS = +(process.argv[2] || 300), C = 0.05, H = [];
const solides = G(K.chassisCassette(), K.moteurPompes(), K.triplex(), K.refroidisseur(), K.reservoir(), K.distributeurs(), T(S.box(1.188, 0.395, 1.216), [3.594, 1.0475, 0]), T(S.box(0.7, 0.75, 0.43), [3.345, 1.62, -0.315]),
  // Arêtes de la dalle adoucies pour le calcul seulement : les boyaux les franchissent sans s'y casser.
  S.rod([3.07, 1.163, -0.08], [3.07, 1.163, 0.62], 0.09, 'red', 48), S.rod([3.42, 1.203, 0.566], [4.1, 1.203, 0.566], 0.05, 'red', 32));
for (const [nom, [a, b, , , , o]] of Object.entries(liaisons())) {
  const t = traceDe(a, b, o || {}), c = new THREE.CurvePath(); for (let i = 1; i < t.pts.length; i++) c.add(new THREE.LineCurve3(t.pts[i - 1], t.pts[i]));
  const L = c.getLength(), n = Math.max(14, Math.round(L / 0.014)), p = Array.from({ length: n + 1 }, (_, i) => c.getPointAt(i / n)), k = Math.max(1, Math.ceil((3.6 * t.r) / (L / n)));
  for (let i = 1; i <= k; i++) { p[i].copy(t.a.p).addScaledVector(t.a.d, (i * L) / n); p[n - i].copy(t.b.p).addScaledVector(t.b.d, (i * L) / n); }
  H.push({ nom, r: t.r, p, n, k, h: L / n }); t.a.objet.userData.de = t.b.objet.userData.de = nom; solides.add(t.a.objet, t.b.objet);
}
// Triangles des pièces, rangés par cases.
solides.updateMatrixWorld(true); const tri = [], cases = new Map(), v = [0, 1, 2].map(() => new THREE.Vector3());
solides.traverse((o) => {
  if (!o.isMesh) return; let de = null; for (let q = o; q; q = q.parent) de ??= q.userData.de ?? null;
  const P = o.geometry.attributes.position, I = o.geometry.index, n = (I ? I.count : P.count) / 3;
  for (let t = 0; t < n; t++) {
    v.forEach((w, k) => w.fromBufferAttribute(P, I ? I.getX(3 * t + k) : 3 * t + k).applyMatrix4(o.matrixWorld));
    const lo = v[0].clone().min(v[1]).min(v[2]), hi = v[0].clone().max(v[1]).max(v[2]), id = tri.length; tri.push([new THREE.Triangle(...v.map((w) => w.clone())), de]);
    for (let x = Math.floor(lo.x / C); x <= Math.floor(hi.x / C); x++) for (let y = Math.floor(lo.y / C); y <= Math.floor(hi.y / C); y++) for (let z = Math.floor(lo.z / C); z <= Math.floor(hi.z / C); z++) { const k = (x + 200) * 1e6 + (y + 200) * 1e3 + z + 200; if (!cases.has(k)) cases.set(k, []); cases.get(k).push(id); }
  }
});
const c = new THREE.Vector3(), d = new THREE.Vector3(), m = new THREE.Vector3();
for (let t = 0; t < TOURS; t++) {
  const fin = t > TOURS - 60;
  for (const h of H) for (let i = h.k + 1; i < h.n - h.k; i++) {
    const p = h.p[i]; if (!fin) p.y -= 0.0002;
    m.copy(h.p[i - 1]).add(h.p[i + 1]).multiplyScalar(0.5); const e = 2 * m.distanceTo(p) / (h.h * h.h), w = e > 1 / (7.5 * h.r) ? 0.6 : 0.06; p.lerp(m, w);
  }
  // Près des douilles, poutre encastrée (différences quatrièmes) : le boyau sort dans l'axe et tourne peu à peu.
  for (const h of H) {
    const large = Math.round((22 * h.r) / h.h);
    for (let u = 0; u < 6; u++) for (let j = h.k + 1; j < h.n - h.k; j++) {
      const i = u % 2 ? h.n - j : j; if (i - h.k > large && h.n - h.k - i > large) continue;
      m.copy(h.p[i - 1]).add(h.p[i + 1]).multiplyScalar(4).sub(h.p[i - 2]).sub(h.p[i + 2]).multiplyScalar(1 / 6); h.p[i].lerp(m, 0.75);
    }
  }
  // Boyaux entre eux.
  const grille = new Map(), cle = (p) => (Math.floor(p.x / C) + 200) * 1e6 + (Math.floor(p.y / C) + 200) * 1e3 + Math.floor(p.z / C) + 200;
  H.forEach((h, a) => h.p.forEach((p, i) => { const k = cle(p); if (!grille.has(k)) grille.set(k, []); grille.get(k).push([a, i]); }));
  H.forEach((h, a) => h.p.forEach((p, i) => {
    const X = Math.floor(p.x / C), Y = Math.floor(p.y / C), Z = Math.floor(p.z / C);
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const [b, j] of grille.get((X + x + 200) * 1e6 + (Y + y + 200) * 1e3 + Z + z + 200) || []) {
      if (b <= a) continue; const q = H[b].p[j], l = p.distanceTo(q), D = h.r + H[b].r + 0.0012; if (l >= D) continue;
      d.copy(p).sub(q); if (l < 1e-5) d.set(0, 1, 0); else d.divideScalar(l);
      const f = i > h.k && i < h.n - h.k, g = j > H[b].k && j < H[b].n - H[b].k; if (!f && !g) continue; const s = ((D - l) * 0.6) / (f && g ? 2 : 1); if (f) p.addScaledVector(d, s); if (g) q.addScaledVector(d, -s);
    }
  }));
  for (const h of H) for (let i = h.k + 1; i < h.n - h.k; i++) {
    const p = h.p[i], X = Math.floor(p.x / C), Y = Math.floor(p.y / C), Z = Math.floor(p.z / C); let e = h.r + 0.0008, bon = null;
    for (let x = -1; x < 2; x++) for (let y = -1; y < 2; y++) for (let z = -1; z < 2; z++) for (const id of cases.get((X + x + 200) * 1e6 + (Y + y + 200) * 1e3 + Z + z + 200) || []) { const [T3, de] = tri[id]; if (de === h.nom) continue; T3.closestPointToPoint(p, c); const l = c.distanceTo(p); if (l < e) { e = l; bon = c.clone(); } }
    if (bon && e > 1e-5) p.addScaledVector(d.copy(p).sub(bon).divideScalar(e), (h.r + 0.0008 - e) * 0.8);
  }
}
// Points utiles seulement.
const out = {};
for (const h of H) {
  const o = [h.p[0]]; let dir = h.p[1].clone().sub(h.p[0]).normalize(), der = 0;
  for (let i = 1; i < h.n; i++) { const u = h.p[Math.min(h.n, i + 1)].clone().sub(h.p[i - 1]).normalize(); if (u.angleTo(dir) > 0.15 || (i - der) * h.h > 0.13 || i === h.k || i === h.k + 1 || i === h.n - h.k || i === h.n - h.k - 1) { o.push(h.p[i]); der = i; dir = u; } }
  o.push(h.p[h.n]); out[h.nom] = o.map((p) => p.toArray().map((x) => +x.toFixed(4)));
}
writeFileSync(new URL('./traces.js', import.meta.url), `// Axes des boyaux de la cassette (m, repère de la machine), écrits par calcul-traces.mjs : ne pas retoucher à la main.\nexport const TRACES = {\n${Object.entries(out).map(([k, l]) => `  ${k}: ${JSON.stringify(l)},`).join('\n')}\n};\n`);
console.log(H.length, 'boyaux,', Object.values(out).reduce((s, l) => s + l.length, 0), 'points');
