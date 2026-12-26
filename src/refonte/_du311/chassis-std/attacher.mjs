// Attaches des faisceaux : là où trois boyaux au moins (deux gros) filent côte à côte, une sangle les serre ensemble. Lit boyaux.data.js, écrit
// attaches.data.js. À relancer après toute reprise :   node src/refonte/_du311/chassis-std/attacher.mjs [chassis-tvk]
// Version sur chenilles : 39 sangles au plus, le compte de P012 (rép. 4 : 12, rép. 5 : 12, rép. 6 : 15).
import { writeFileSync } from 'node:fs';
import * as THREE from 'three';
const DOS = process.argv[2] || 'chassis-std', { DATA } = await import(`../${DOS}/boyaux.data.js`), RAYONS = DATA.rayons || (await import(`../${DOS}/liens.js`)).RB, MAX = DOS === 'chassis-tvk' ? 39 : Infinity;
const V3 = THREE.Vector3, ESP = 0.34, L = [];
for (const [id, x] of Object.entries(DATA.boyaux)) { const r = RAYONS[x.t], q = []; for (let i = 0; i < x.p.length; i += 3) q.push(new V3(x.p[i], x.p[i + 1], x.p[i + 2])); const c = new THREE.CatmullRomCurve3(q, false, 'centripetal'), n = Math.ceil(c.getLength() / 0.02), p = c.getSpacedPoints(n); L.push({ id, ou: x.ou, r, p: p.map((o, i) => ({ o, t: p[Math.min(n, i + 1)].clone().sub(p[Math.max(0, i - 1)]).normalize(), libre: i * 0.02 > 8 * r + 0.03 && (n - i) * 0.02 > 8 * r + 0.03 })) }); }
/** Boyaux qui coupent le plan (o, t) près de o et presque d'équerre : [x, y, rayon, boyau]. */
const coupe = (o, t, U, W, large) => { const l = []; for (const b of L) { let best = null; for (const s of b.p) { const d = s.o.clone().sub(o); if (d.lengthSq() > large * large) continue; const h = Math.abs(d.dot(t)); if (h < 0.0105 && (!best || h < best.h)) best = { h, x: d.dot(U), y: d.dot(W), a: Math.abs(s.t.dot(t)), libre: s.libre }; } if (best) l.push({ ...best, r: b.r, b }); } return l; };
const cand = [];
for (const b of L) for (let i = 0; i < b.p.length; i += 3) {
  const s = b.p[i]; if (!s.libre) continue; const U = new V3(...(Math.abs(s.t.y) < 0.8 ? [0, 1, 0] : [1, 0, 0])).cross(s.t).normalize(), W = s.t.clone().cross(U), T = coupe(s.o, s.t, U, W, 0.13), m = [T.find((x) => x.b === b)]; if (!m[0]) continue;
  for (let k = 0; k < m.length; k++) for (const x of T) if (!m.includes(x) && x.a > 0.93 && x.libre && Math.hypot(x.x - m[k].x, x.y - m[k].y) < x.r + m[k].r + 0.011 && Math.hypot(x.x, x.y) < 0.075) m.push(x);
  const gros = m.filter((x) => x.r > 0.014).length; if (m.length < 3 && gros < 2) continue;
  // enveloppe des boyaux serrés ; rien d'autre ne doit la traverser
  const pts = m.flatMap((x) => Array.from({ length: 12 }, (_, k) => [x.x + (x.r + 0.0008) * Math.cos((k * Math.PI) / 6), x.y + (x.r + 0.0008) * Math.sin((k * Math.PI) / 6)])).sort((a, c) => a[0] - c[0] || a[1] - c[1]), tour = (o, a, c) => (a[0] - o[0]) * (c[1] - o[1]) - (a[1] - o[1]) * (c[0] - o[0]), demi = (l) => { const h = []; for (const p of l) { while (h.length > 1 && tour(h.at(-2), h.at(-1), p) <= 0) h.pop(); h.push(p); } h.pop(); return h; }, H = [...demi(pts), ...demi(pts.slice().reverse())];
  if (T.some((x) => !m.includes(x) && H.every((a, k) => tour(a, H[(k + 1) % H.length], [x.x, x.y]) > -(x.r + 0.004) * Math.hypot(H[(k + 1) % H.length][0] - a[0], H[(k + 1) % H.length][1] - a[1])))) continue;
  cand.push({ o: s.o, t: s.t, ou: m.some((x) => x.b.ou === 'm') ? 'm' : m.some((x) => x.b.ou === 'c') ? 'c' : 'g', ids: new Set(m.map((x) => x.b.id)), n: m.length + gros, H: H.map(([x, y]) => s.o.clone().addScaledVector(U, x).addScaledVector(W, y)) });
}
cand.sort((a, b) => b.n - a.n); const pris = [];
for (const c of cand) { if (pris.length >= MAX) break; if (pris.some((o) => o.o.distanceTo(c.o) < (([...c.ids].filter((i) => o.ids.has(i)).length > 1) ? ESP : 0.09))) continue; pris.push(c); }
const f4 = (a) => a.map((v) => Math.round(v * 1e4) / 1e4);
writeFileSync(new URL(`../${DOS}/attaches.data.js`, import.meta.url), `// Écrit par attacher.mjs : sangles des faisceaux, [groupe, sens du faisceau, contour].\nexport const ATTACHES = [\n${pris.map((c) => JSON.stringify([c.ou, f4(c.t.toArray()), f4(c.H.flatMap((p) => p.toArray()))])).join(',\n')}\n];\n`);
console.log(`${pris.length} sangles ; boyaux par sangle : ${pris.map((c) => c.ids.size).join(' ')}`);
