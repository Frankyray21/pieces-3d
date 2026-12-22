// Nappes du faisceau châssis-mât : boyaux des deux bancs vers les deux plaques de passe-cloisons de P168. Chaque boyau garde son rang
// (hauteur) et sa colonne (écart de l'axe) d'un bout à l'autre : aucun n'en croise un autre. Écrit dans boyaux.data.js ; reprendre.mjs n'y touche plus.
//   node src/refonte/_du311/chassis-std/nappes.mjs
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { bout } from '../chassis-tvk/reseau.js';
import { DATA } from './boyaux.data.js';
import { NAPPES, BAS, HAUT } from './nappes.js';

const V = (a) => new THREE.Vector3(...a), f4 = (a) => a.map((w) => Math.round(w * 1e4) / 1e4);
/** Courbe monotone par morceaux (Hermite) : abscisses croissantes. */
export const cubique = (P) => (x) => { const n = P.length; if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (P[i + 1][0] < x) i++; const d = (k) => (P[k + 1][1] - P[k][1]) / (P[k + 1][0] - P[k][0]), m = (k) => { if (!k) return d(0); if (k === n - 1) return d(n - 2); const a = d(k - 1), b = d(k); return a * b <= 0 ? 0 : (2 * a * b) / (a + b); }, h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h; return (2 * t ** 3 - 3 * t * t + 1) * P[i][1] + (t ** 3 - 2 * t * t + t) * h * m(i) + (3 * t * t - 2 * t ** 3) * P[i + 1][1] + (t ** 3 - t * t) * h * m(i + 1); };
const bas = cubique(BAS), haut = cubique(HAUT);
let n = 0;
for (const N of NAPPES) {
  const x = DATA.boyaux[N.id]; if (!x) { console.log('absent', N.id); continue; }
  const r = DATA.rayons[x.t]; x.va = N.va || null; x.vb = N.vb || null;
  const A = bout({ p: x.a.slice(0, 3), d: x.a.slice(3) }, r, x.va, x.na, true), B = bout({ p: x.b.slice(0, 3), d: x.b.slice(3) }, r, x.vb, x.nb, true), p = [];
  if (N.pts) p.push(...N.pts.map(V)); else {
    // sortie droite du banc, plongée le long du banc, puis la nappe : hauteur entre BAS et HAUT, écart suivant z
    const s = Math.sign(A.p.z), zc = cubique(N.z), X0 = N.x0 ?? A.fin.x + 0.10, X1 = B.fin.x - 0.02;
    p.push(A.fin.clone(), ...(N.via || []).map(V)); void s;
    for (let k = 0, m = Math.ceil((X1 - X0) / 0.09); k <= m; k++) { const X = X0 + ((X1 - X0) * k) / m, c = cubique(N.rang)(X); p.push(new THREE.Vector3(X, bas(X) + (haut(X) - bas(X)) * c, zc(X))); }
    p.push(B.fin.clone());
  }
  // points réguliers sur la courbe lissée
  const c = new THREE.CatmullRomCurve3([A.p.clone(), ...p, B.p.clone()], false, 'centripetal'), L = c.getLength(), q = c.getSpacedPoints(Math.max(12, Math.round(L / Math.max(0.02, 1.7 * r))));
  // coudes trop serrés : détendus sur place, bouts tenus
  for (let t = 0; t < 400; t++) { let vu = 0; for (let i = 2; i < q.length - 2; i++) { const u = q[i].clone().sub(q[i - 1]), w = q[i + 1].clone().sub(q[i]), an = u.angleTo(w); if ((u.length() + w.length()) / 2 / Math.max(an, 1e-5) < 4.5 * r) { vu = 1; q[i].lerp(q[i - 1].clone().add(q[i + 1]).multiplyScalar(0.5), 0.25); } } if (!vu) break; }
  x.p = f4(q.flatMap((v) => v.toArray())); x.nappe = 1; n++;
}
writeFileSync(new URL('./boyaux.data.js', import.meta.url), `// Écrit par calculer.mjs, repris par reprendre.mjs et nappes.mjs : bouts et points des boyaux, repère de la machine (m).\nexport const DATA = {\nrayons: ${JSON.stringify(DATA.rayons)},\ncircuits: ${JSON.stringify(DATA.circuits)},\nnoeuds: ${JSON.stringify(DATA.noeuds)},\ntes: ${JSON.stringify(DATA.tes)},\nboyaux: {\n${Object.entries(DATA.boyaux).map(([k, x]) => `${JSON.stringify(k)}: ${JSON.stringify(x)}`).join(',\n')}\n} };\n`);
console.log(n, 'boyaux en nappe');
