// Cuit les tracés des boyaux de la DU311-TK (parts/_boyaux.js) dans parts/_traces.js : chaque boyau est posé par
// parts/_corde.js au contact des vrais triangles de la machine (et des boyaux déjà posés), dans l'assemblage le plus
// complet où il paraît, puis ramené dans son repère. À relancer après tout changement de prise, de via ou de pièce voisine.
//   node src/models/du311/cuire-traces.mjs            tous les boyaux
//   node src/models/du311/cuire-traces.mjs P264 P412  seulement les clés qui commencent ainsi
// Un boyau à option route { pas, marge } cherche d'abord son chemin entre les pièces (itineraire(), au plus près des
// tôles) ; il y est tenu tous les pas mètres (attaches), comme un boyau couru le long du châssis.
import { readFileSync, writeFileSync } from 'node:fs';
import * as THREE from 'three';
import { buildProcedural } from '../../viewer/assembly.js';
import MODELES from './index.js';
import { latte } from './parts/_corde.js';

const ICI = new URL('./parts/_traces.js', import.meta.url);
const args = process.argv.slice(2), voulu = (k) => !args.length || args.some((a) => k.startsWith(a));
const TRACES = (await import(`./parts/_traces.js?${Date.now()}`)).TRACES;
const neuf = { ...TRACES }, faits = new Set();
// Du plus complet au plus simple : une clé n'est cuite qu'une fois, là où toutes ses voisines sont présentes.
const CADRES = (process.env.CADRES || 'P010,P186,P032,P242,P274,P168,P024,P400').split(',').concat(Object.keys(MODELES).filter((k) => /^P\d+$/.test(k)));
globalThis.CUISSON_DU311 = {};

const C = 0.02, cleCase = (x, y, z) => (x + 4096) * 67108864 + (y + 4096) * 8192 + (z + 4096);
for (const cadre of [...new Set(CADRES)]) {
  if (!MODELES[cadre]) continue;
  if (args.length && args.every((a) => [...faits].some((k) => k.startsWith(a)))) break;
  const model = buildProcedural(MODELES, cadre);
  model.root.updateMatrixWorld(true);
  const tous = [];
  model.root.traverse((o) => { if (o.userData.axe) tous.push(o); });
  const vus = new Set(), L = tous.filter((o) => { const k = o.userData.axe.cle; if (faits.has(k) || vus.has(k) || !voulu(k)) return false; vus.add(k); return true; });
  if (!L.length) continue;
  // Triangles proches des boyaux à cuire (gaines provisoires exclues), rangés dans une grille.
  const zone = L.map((o) => { const b = new THREE.Box3(); const { a, b: b2, o: op } = o.userData.axe; for (const p of [a.p, b2.p, ...(op.via ?? []).map((v) => new THREE.Vector3(...(v.isVector3 ? v.toArray() : v)))]) b.expandByPoint(p.clone().applyMatrix4(o.matrixWorld)); return b.expandByScalar(op.route?.marge ?? 0.35); });
  const T = [], grille = new Map(), v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], bt = new THREE.Box3(), bc = new THREE.Box3(), tri = new THREE.Triangle();
  model.root.traverse((o) => {
    if (!o.isMesh || o.userData.isEdges || !o.geometry?.attributes?.position) return;
    let moi = null, saute = false; for (let q = o; q; q = q.parent) { if (q.userData.axe) { moi = q; if (q.userData.axe.gaine === o) saute = true; } }
    if (saute) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    const Ms = []; if (o.isInstancedMesh) for (let i = 0; i < o.count; i++) { const m = new THREE.Matrix4(); o.getMatrixAt(i, m); Ms.push(m.premultiply(o.matrixWorld)); } else Ms.push(o.matrixWorld);
    const P = o.geometry.attributes.position, I = o.geometry.index, nt = (I ?? P).count / 3;
    for (const M of Ms) {
      bt.copy(o.geometry.boundingBox).applyMatrix4(M); const zs = zone.filter((z) => z.intersectsBox(bt)); if (!zs.length) continue;
      for (let t = 0; t < nt; t++) {
        for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(P, I ? I.getX(t * 3 + k) : t * 3 + k).applyMatrix4(M);
        bt.makeEmpty(); for (const q of v) bt.expandByPoint(q);
        const z1 = zs.filter((z) => z.intersectsBox(bt)); if (!z1.length) continue;
        const id = T.push({ t: new THREE.Triangle(v[0].clone(), v[1].clone(), v[2].clone()), moi }) - 1; tri.set(...v);
        const cases = new Set();
        for (const z of z1) {
          const lo = bt.min.clone().max(z.min).divideScalar(C).floor(), hi = bt.max.clone().min(z.max).divideScalar(C).floor(), gros = hi.x - lo.x + hi.y - lo.y + hi.z - lo.z > 3;
          for (let x = lo.x; x <= hi.x; x++) for (let y = lo.y; y <= hi.y; y++) for (let w = lo.z; w <= hi.z; w++) {
            const k = cleCase(x, y, w); if (cases.has(k)) continue;
            if (gros) { bc.min.set(x * C, y * C, w * C); bc.max.set((x + 1) * C, (y + 1) * C, (w + 1) * C); if (!bc.intersectsTriangle(tri)) continue; }
            cases.add(k); let l = grille.get(k); if (!l) grille.set(k, l = []); l.push(id);
          }
        }
      }
    }
  });
  const poses = new Map(); // boyaux déjà posés dans ce cadre : points dans le monde, rayon
  const q = new THREE.Vector3(), sg = new THREE.Line3();
  // Listes de voisins par nœud, refaites seulement quand le nœud a bougé de plus de la moitié de la marge.
  const MARGE = 0.024;
  const contact = (moi, sol) => { const memoire = new Map(); return (p, R, i) => {
    let m = memoire.get(i);
    if (!m || m.p.distanceToSquared(p) > (MARGE / 2) ** 2) {
      const S = R + MARGE, l = [], vu = new Set(), x0 = Math.floor((p.x - S) / C), x1 = Math.floor((p.x + S) / C), y0 = Math.floor((p.y - S) / C), y1 = Math.floor((p.y + S) / C), z0 = Math.floor((p.z - S) / C), z1 = Math.floor((p.z + S) / C);
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) {
        const g = grille.get(cleCase(x, y, z)); if (!g) continue;
        for (const id of g) { if (vu.has(id)) continue; vu.add(id); const t = T[id]; if (t.moi === moi) continue; t.t.closestPointToPoint(p, q); if (q.distanceToSquared(p) < S * S) l.push(t.t); }
      }
      memoire.set(i, m = { p: p.clone(), l });
    }
    const pr = [];
    for (const t of m.l) { t.closestPointToPoint(p, q); const d = q.distanceTo(p); if (d < R && d > 1e-6) pr.push({ d, c: q.clone() }); }
    for (const [o, { pts, r }] of poses) { if (o === moi) continue; for (let i = 0; i < pts.length - 1; i++) { if (Math.abs(pts[i].x - p.x) > 0.12 || Math.abs(pts[i].y - p.y) > 0.12 || Math.abs(pts[i].z - p.z) > 0.12) continue; sg.set(pts[i], pts[i + 1]).closestPointToPoint(p, true, q); const d = q.distanceTo(p) - r; if (d < R && d > -r) pr.push({ d, c: q.clone().addScaledVector(p.clone().sub(q).normalize(), r) }); } }
    if (sol !== undefined && p.y < sol + R) pr.push({ d: p.y - sol, c: new THREE.Vector3(p.x, sol, p.z), n: new THREE.Vector3(0, 1, 0) });
    if (!pr.length) return null;
    pr.sort((a, b) => a.d - b.d);
    const pl = [];
    for (const e of pr) { const n = e.n ?? p.clone().sub(e.c).normalize(); if (pl.every((o) => o.n.dot(n) < 0.8)) pl.push({ c: e.c, n }); if (pl.length > 2) break; }
    return pl;
  }; };
  // Itinéraire : grille de 12 mm, distance aux pièces (transformée euclidienne), puis A* ; un pas coûte plus cher loin de
  // toute tôle, trop près, et là où passe déjà un boyau.
  const itineraire = (o, A, B, r, z, op) => {
    const H = 0.012, n = [0, 1, 2].map((k) => Math.ceil((z.max.getComponent(k) - z.min.getComponent(k)) / H) + 1), N = n[0] * n[1] * n[2];
    const ix = (i, j, k) => (i * n[1] + j) * n[2] + k, F = new Float32Array(N).fill(1e6), m0 = z.min;
    const e = new THREE.Vector3(), bx = new THREE.Box3();
    const poser = (p) => { const i = Math.round((p.x - m0.x) / H), j = Math.round((p.y - m0.y) / H), k = Math.round((p.z - m0.z) / H); if (i >= 0 && j >= 0 && k >= 0 && i < n[0] && j < n[1] && k < n[2]) F[ix(i, j, k)] = 0; };
    for (const { t, moi } of T) {
      if (moi === o) continue;
      bt.makeEmpty().expandByPoint(t.a).expandByPoint(t.b).expandByPoint(t.c); if (!bt.intersectsBox(z)) continue;
      const lo = bt.min.clone().max(z.min).sub(m0).divideScalar(H).round(), hi = bt.max.clone().min(z.max).sub(m0).divideScalar(H).round();
      if ((hi.x - lo.x + 1) * (hi.y - lo.y + 1) * (hi.z - lo.z + 1) <= 4) { for (let i = lo.x; i <= hi.x; i++) for (let j = lo.y; j <= hi.y; j++) for (let k = lo.z; k <= hi.z; k++) F[ix(i, j, k)] = 0; continue; }
      for (let i = lo.x; i <= hi.x; i++) for (let j = lo.y; j <= hi.y; j++) for (let k = lo.z; k <= hi.z; k++) {
        e.set(m0.x + i * H, m0.y + j * H, m0.z + k * H); bx.min.copy(e).subScalar(H / 2); bx.max.copy(e).addScalar(H / 2); if (bx.intersectsTriangle(t)) F[ix(i, j, k)] = 0;
      }
    }
    for (const [o2, { pts, r: r2 }] of poses) if (o2 !== o) for (let i = 1; i < pts.length; i++) for (let u = 0; u < 1; u += 0.34) { e.lerpVectors(pts[i - 1], pts[i], u); poser(e); for (const w of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) for (const s of [-1, 1]) poser(e.clone().addScaledVector(q.set(...w), s * Math.max(0, r2 - H / 2))); }
    const edt = (f, m) => { const v = new Int32Array(m), zz = new Float32Array(m + 1), g = new Float32Array(m); let k = 0; v[0] = 0; zz[0] = -1e9; zz[1] = 1e9; for (let a = 1; a < m; a++) { let s; do { s = (f[a] + a * a - f[v[k]] - v[k] * v[k]) / (2 * a - 2 * v[k]); } while (s <= zz[k] && --k >= 0); k++; v[k] = a; zz[k] = s; zz[k + 1] = 1e9; } k = 0; for (let a = 0; a < m; a++) { while (zz[k + 1] < a) k++; g[a] = (a - v[k]) ** 2 + f[v[k]]; } return g; };
    for (let i = 0; i < n[0]; i++) for (let j = 0; j < n[1]; j++) F.set(edt(F.slice(ix(i, j, 0), ix(i, j, 0) + n[2]), n[2]), ix(i, j, 0));
    { const f = new Float32Array(n[1]); for (let i = 0; i < n[0]; i++) for (let k = 0; k < n[2]; k++) { for (let j = 0; j < n[1]; j++) f[j] = F[ix(i, j, k)]; const g = edt(f, n[1]); for (let j = 0; j < n[1]; j++) F[ix(i, j, k)] = g[j]; } }
    { const f = new Float32Array(n[0]); for (let j = 0; j < n[1]; j++) for (let k = 0; k < n[2]; k++) { for (let i = 0; i < n[0]; i++) f[i] = F[ix(i, j, k)]; const g = edt(f, n[0]); for (let i = 0; i < n[0]; i++) F[ix(i, j, k)] = g[i]; } }
    const jeu = (c) => Math.sqrt(F[c]) * H - r; // vide entre le boyau et la pièce la plus proche
    const cout = (c) => { const d = jeu(c); return d < 0.006 ? Infinity : d < 0.016 ? 1.5 : d < 0.04 ? 1 : 1 + Math.min(1.8, (d - 0.04) * 28); };
    const pres = (p) => { const c = p.clone().sub(m0).divideScalar(H).round(); let b = -1, bd = 1e9; for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) for (let k = -5; k <= 5; k++) { const x = c.x + i, y = c.y + j, w = c.z + k; if (x < 0 || y < 0 || w < 0 || x >= n[0] || y >= n[1] || w >= n[2]) continue; const d = i * i + j * j + k * k; if (d < bd && cout(ix(x, y, w)) < 9) { bd = d; b = ix(x, y, w); } } return b; };
    const pt = (c) => new THREE.Vector3(m0.x + Math.floor(c / (n[1] * n[2])) * H, m0.y + (Math.floor(c / n[2]) % n[1]) * H, m0.z + (c % n[2]) * H);
    const haies = [A.p.clone().addScaledVector(A.d, 7.5 * r), ...(op.via ?? []).map((p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p)).applyMatrix4(o.matrixWorld)), B.p.clone().addScaledVector(B.d, 7.5 * r)].map(pres);
    if (haies.some((c) => c < 0)) return null;
    const suite = [];
    for (let h = 1; h < haies.length; h++) {
      const dep = haies[h - 1], but = haies[h], PB = pt(but), G = new Float32Array(N).fill(1e9), D = new Int32Array(N).fill(-1), clos = new Uint8Array(N), tas = [];
      const pousse = (c, f) => { let i = tas.push([f, c]) - 1; while (i) { const j = (i - 1) >> 1; if (tas[j][0] <= tas[i][0]) break; [tas[i], tas[j]] = [tas[j], tas[i]]; i = j; } };
      const tire = () => { const t0 = tas[0], t1 = tas.pop(); if (tas.length) { tas[0] = t1; let i = 0; for (;;) { let j = 2 * i + 1; if (j >= tas.length) break; if (j + 1 < tas.length && tas[j + 1][0] < tas[j][0]) j++; if (tas[i][0] <= tas[j][0]) break; [tas[i], tas[j]] = [tas[j], tas[i]]; i = j; } } return t0[1]; };
      G[dep] = 0; pousse(dep, pt(dep).distanceTo(PB)); let ok = false;
      while (tas.length) {
        const c = tire(); if (clos[c]) continue; clos[c] = 1; if (c === but) { ok = true; break; }
        const i = Math.floor(c / (n[1] * n[2])), j = Math.floor(c / n[2]) % n[1], k = c % n[2];
        for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) for (let g = -1; g <= 1; g++) {
          if (!(a || b || g)) continue; const x = i + a, y = j + b, w = k + g; if (x < 0 || y < 0 || w < 0 || x >= n[0] || y >= n[1] || w >= n[2]) continue;
          const u = ix(x, y, w); if (clos[u]) continue; const co = cout(u); if (co > 9) continue;
          // un coude dans le chemin coûte un peu : le boyau préfère les longues droites
          let vire = 0; if (D[c] >= 0) { const pr = D[c], pi = Math.floor(pr / (n[1] * n[2])), pj = Math.floor(pr / n[2]) % n[1], pk = pr % n[2]; const s = (i - pi) * a + (j - pj) * b + (k - pk) * g, l = Math.hypot(i - pi, j - pj, k - pk) * Math.hypot(a, b, g); if (s / l < 0.99) vire = 0.35 * H * (1.2 - s / l); }
          const f = G[c] + H * Math.hypot(a, b, g) * co + vire; if (f < G[u] - 1e-9) { G[u] = f; D[u] = c; pousse(u, f + pt(u).distanceTo(PB)); }
        }
      }
      if (!ok) return null;
      const ch = []; for (let c = but; c >= 0; c = D[c]) ch.unshift(pt(c)); if (h > 1) ch.shift(); suite.push(...ch);
    }
    // Lissage de l'escalier, puis un point de passage tous les cinq rayons.
    const c0 = (p) => { const u = p.clone().sub(m0).divideScalar(H).round(); return cout(ix(u.x, u.y, u.z)); };
    let l = suite; for (let t = 0; t < 40; t++) l = l.map((p, i) => { if (!i || i === l.length - 1) return p; const m = l[i - 1].clone().add(l[i + 1]).multiplyScalar(0.5).lerp(p, 0.2); return c0(m) < 9 ? m : p; });
    let lg = 0; for (let i = 1; i < l.length; i++) lg += l[i].distanceTo(l[i - 1]);
    const pas = Math.max(0.05, 5 * r), nb = Math.max(2, Math.round(lg / pas)), cu = new THREE.CatmullRomCurve3(l.filter((_, i) => i % 3 === 0 || i === l.length - 1), false, 'centripetal');
    const S = cu.getSpacedPoints(nb), t = [], tp = op.route.pas ?? 0.5;
    for (let s = tp; s < lg - tp * 0.6; s += tp) t.push(S[Math.round((s / lg) * nb)].clone());
    return { via: S.slice(1, -1), tenus: t, lg };
  };
  for (let passe = 0; passe < (L.length > 1 ? 2 : 1); passe++) for (const o of L) {
    const { cle, r, a, b, o: op } = o.userData.axe, M = o.matrixWorld;
    const w = (e) => ({ p: e.p.clone().applyMatrix4(M), d: e.d.clone().transformDirection(M) });
    let via = (op.via ?? []).map((p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p)).applyMatrix4(M)), tenus = (op.tenus ?? []).map((p) => (p.isVector3 ? p.clone() : new THREE.Vector3(...p)).applyMatrix4(M));
    if (op.route) { const it = itineraire(o, w(a), w(b), r, zone[L.indexOf(o)], op); if (it) { via = it.via; tenus = tenus.concat(it.tenus); } else console.log(`${cle} : aucun passage trouvé`); }
    const p = latte(w(a), w(b), r, { ...op, via, tenus, contact: contact(o, op.sol), bas: op.bas && new THREE.Vector3(...op.bas).transformDirection(M).toArray() });
    poses.set(o, { pts: p, r });
    if (passe || L.length === 1) {
      const inv = M.clone().invert(), pts = p.map((e) => e.clone().applyMatrix4(inv));
      const garde = pts.filter((_, i) => i < 5 || i > pts.length - 6 || i % 2 === 0);
      neuf[cle] = garde.flatMap((e) => e.toArray().map((x) => Math.round(x * 1e4)));
      faits.add(cle);
      let lg = 0; for (let i = 1; i < p.length; i++) lg += p[i].distanceTo(p[i - 1]);
      console.log(`${cle.padEnd(16)} ${cadre} L ${lg.toFixed(2)} m, rayon ${p.R.toFixed(1)} r${p.note ? ` — À REVOIR (note ${p.note.toFixed(3)}, étiré ${(p.etire * 100).toFixed(0)} %)` : ''}`);
    }
  }
}
if (!args.length) for (const k of Object.keys(neuf)) if (!faits.has(k)) delete neuf[k];
const txt = readFileSync(ICI, 'utf8').split('export const TRACES')[0];
writeFileSync(ICI, `${txt}export const TRACES = {\n${Object.keys(neuf).sort().map((k) => `  '${k}': [${neuf[k].join(',')}],`).join('\n')}\n};\n`);
console.log(`${faits.size} tracés cuits, ${Object.keys(neuf).length} en tout, ${(readFileSync(ICI).length / 1024).toFixed(0)} ko`);
