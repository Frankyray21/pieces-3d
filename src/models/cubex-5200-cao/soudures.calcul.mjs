// Cordons de soudure de la Cubex 5200 : le modèle CAO pose les tôles l'une contre l'autre sans dessiner les cordons. Ils se
// déduisent de la géométrie seule : partout où l'arête vive d'une tôle touche la face d'une autre tôle du même
// sous-assemblage, dans un angle rentrant, court un cordon d'angle (tôlerie mécano-soudée du manuel, F05 à F18).
//   node src/models/cubex-5200-cao/soudures.calcul.mjs
// Écrit soudures-traces.js : par groupe, par ligne et par maillage de la ligne, une suite d'entiers (mm) : bout a, bout b, et les deux directions du
// gousset (le long de la tôle d'appui, puis le long de la tôle portée) en centièmes.
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { GROUPES, prechargerCao, groupeCao } from './cao.js';
import { TOLES } from './soudures.js';

await prechargerCao();
const V = () => new THREE.Vector3(), PAS = 0.008, sortie = {};
let total = 0, nb = 0;
for (const gid of GROUPES) {
  const { geos, lignes } = groupeCao(gid), pieces = [];
  lignes.forEach((l, li) => {
    if (!TOLES.test(l.cle)) return;
    const ordre = [];
    for (const it of l.inst) {
      const e = it.slice(1), M = new THREE.Matrix4().set(...e, 0, 0, 0, 1), p = geos[it[0]].attributes.position, tri = [], mk = `${it[0]}${M.determinant() < 0 ? 'm' : ''}`;
      if (!ordre.includes(mk)) ordre.push(mk);
      if (p.count / 3 > 4200) continue;
      const v = Array.from({ length: p.count }, (_, i) => V().fromBufferAttribute(p, i).applyMatrix4(M));
      for (let i = 0; i < v.length; i += 3) {
        const [a, b, c] = [v[i], v[i + 1], v[i + 2]], n = V().crossVectors(V().subVectors(b, a), V().subVectors(c, a)), S = n.length();
        if (S < 1e-8) continue;
        n.divideScalar(S);
        if (M.determinant() < 0) n.negate();
        tri.push({ a, b, c, n });
      }
      pieces.push({ li, tri, k: ordre.indexOf(mk) });
    }
  });
  // Triangles rangés par cases de 5 cm.
  const C = 0.05, cases = new Map(), cle = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + (z + 512);
  pieces.forEach((P) => P.tri.forEach((t) => {
    const lo = V().copy(t.a).min(t.b).min(t.c), hi = V().copy(t.a).max(t.b).max(t.c);
    for (let x = Math.floor((lo.x - 0.002) / C); x <= Math.floor((hi.x + 0.002) / C); x++) for (let y = Math.floor((lo.y - 0.002) / C); y <= Math.floor((hi.y + 0.002) / C); y++) for (let z = Math.floor((lo.z - 0.002) / C); z <= Math.floor((hi.z + 0.002) / C); z++) {
      // case touchée par le plan du triangle seulement
      const d = Math.abs((x + 0.5) * C * t.n.x + (y + 0.5) * C * t.n.y + (z + 0.5) * C * t.n.z - t.a.dot(t.n));
      if (d > 0.0455) continue;
      const k = cle(x, y, z); if (!cases.has(k)) cases.set(k, []); cases.get(k).push([P, t]);
    }
  }));
  const dans = (q, t, tol) => { // q dans le triangle (vu selon sa normale)
    for (const [u, w] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) {
      const e = V().subVectors(w, u), s = V().crossVectors(e, V().subVectors(q, u)).dot(t.n) / e.length();
      if (s * t.sens < -tol) return false;
    }
    return true;
  };
  pieces.forEach((P) => P.tri.forEach((t) => { t.sens = Math.sign(V().crossVectors(V().subVectors(t.b, t.a), V().subVectors(t.c, t.a)).dot(t.n)) || 1; }));
  const appui = (P, q, nc) => {
    const l = cases.get(cle(Math.floor(q.x / C), Math.floor(q.y / C), Math.floor(q.z / C)));
    if (!l) return false;
    for (const [Q, t] of l) if (Q !== P && t.n.dot(nc) < -0.985 && Math.abs(V().subVectors(q, t.a).dot(t.n)) < 0.0016 && dans(q, t, 0.0003)) return true;
    return false;
  };
  // Intérieur d'un tube : la même pièce fait face à moins de 11 cm.
  const ferme = (P, q, d) => { const r = new THREE.Ray(q, d), h = V(); for (const t of P.tri) if (t.n.dot(d) < -0.5 && r.intersectTriangle(t.a, t.b, t.c, false, h) && h.distanceTo(q) < 0.11) return true; return false; };
  // Cordon à l'air libre : du sommet du cordon, on sort du modèle sans traverser de tôle (sinon il est noyé dans une pièce).
  const libre = (q, d) => {
    const r = new THREE.Ray(q, d), h = V(), vus = new Set(); let pres = 1, dehors = true;
    for (let x = 0; x < 0.4; x += 0.02) {
      const l = cases.get(cle(Math.floor((q.x + d.x * x) / C), Math.floor((q.y + d.y * x) / C), Math.floor((q.z + d.z * x) / C)));
      for (const [, t] of l || []) if (!vus.has(t)) { vus.add(t); if (r.intersectTriangle(t.a, t.b, t.c, false, h)) { const e = h.distanceTo(q); if (e < pres) { pres = e; dehors = t.n.dot(d) < 0; } } }
      if (pres < x) break;
    }
    return pres > 0.35 || (dehors && pres > 0.012);
  };
  const faits = new Set(), parLigne = {};
  for (const P of pieces) {
    const ar = new Map(), k3 = (p) => `${Math.round(p.x * 2e3)},${Math.round(p.y * 2e3)},${Math.round(p.z * 2e3)}`;
    for (const t of P.tri) for (const [u, w] of [[t.a, t.b], [t.b, t.c], [t.c, t.a]]) {
      const a = k3(u), b = k3(w); if (a === b) continue;
      const k = a < b ? `${a}|${b}` : `${b}|${a}`; if (!ar.has(k)) ar.set(k, { u, w, n: [] }); ar.get(k).n.push(t.n);
    }
    for (const { u, w, n } of ar.values()) {
      const L = u.distanceTo(w); if (L < 0.012 || n.length < 2) continue;
      for (const nc of n) for (const ns of n) {
        if (Math.abs(nc.dot(ns)) > 0.35) continue;
        const N = Math.max(2, Math.round(L / PAS)), bon = [];
        for (let i = 0; i <= N; i++) { const p = V().copy(u).lerp(w, (i + (i === 0 ? 0.25 : i === N ? -0.25 : 0)) / N); bon.push(appui(P, p.clone().addScaledVector(ns, 0.004), nc)); }
        if (!bon.some(Boolean)) continue;
        const up = V().copy(nc).negate(); // le long de la tôle portée
        const mi = V().copy(u).lerp(w, bon.indexOf(true) / N).addScaledVector(ns, 0.0015).addScaledVector(up, 0.006);
        if (ferme(P, mi, ns)) continue;
        for (let i = 0; i <= N; i++) {
          if (!bon[i]) continue;
          let j = i; while (j < N && bon[j + 1]) j++;
          const a = V().copy(u).lerp(w, i / N), b = V().copy(u).lerp(w, j / N);
          const g = V().copy(ns).add(up).normalize(), sorti = [0.2, 0.5, 0.8].filter((f) => libre(V().copy(a).lerp(b, f).addScaledVector(g, 0.0062), g)).length;
          if (a.distanceTo(b) >= 0.012 && sorti > 1) {
            const q = [a, b].map((p) => [p.x, p.y, p.z].map((x) => Math.round(x * 1000))).flat();
            const d = [ns, up].map((x) => [x.x, x.y, x.z].map((y) => Math.round(y * 100))).flat();
            const s = [q.slice(0, 3).join(), q.slice(3).join()].sort().join('|') + d.map((x) => Math.round(x / 20)).join();
            if (!faits.has(s)) { faits.add(s); ((parLigne[P.li + 1] ??= {})[P.k] ??= []).push([...q, ...d]); total += a.distanceTo(b); nb++; }
          }
          i = j;
        }
      }
    }
  }
  sortie[gid] = parLigne;
  console.log(gid, pieces.length, 'tôles', Object.values(parLigne).flatMap((l) => Object.values(l)).reduce((s, l) => s + l.length, 0), 'cordons');
}
console.log(nb, 'cordons', total.toFixed(1), 'm');
writeFileSync(new URL('./soudures-traces.js', import.meta.url), `// Généré par soudures.calcul.mjs — ne pas modifier à la main. Par groupe, par ligne, par maillage : [ax, ay, az, bx, by, bz (mm), appui ×100, tôle ×100].\nexport const TRACES = ${JSON.stringify(sortie).replace(/\],\[/g, '],[')};\n`);
