// Boyau contre boyau : distance entre les axes de tous les boyaux de P028, sur les points de boyaux.data.js.
//   node src/refonte/_du311/avance-std/contacts.mjs [jeu en mm, 0 par défaut]     Sort 1 s'il reste une pénétration de plus de 0,4 mm.
import * as THREE from 'three';
import { LIENS, RB } from './reseau.js';
import { DATA } from './boyaux.data.js';
const jeu = (+process.argv[2] || 0) / 1000, T0 = 0.06, G = new Map(), pire = new Map();
const lot = LIENS.map((l) => { const w = DATA[l.id].p, p = []; for (let i = 0; i < w.length; i += 3) p.push(new THREE.Vector3(w[i], w[i + 1], w[i + 2])); return { l, r: RB[l.t], p: new THREE.CatmullRomCurve3(p, false, 'centripetal').getSpacedPoints(p.length * 4) }; });
const cle = (s) => [s.x, s.y, s.z].map((u) => Math.floor(u / T0));
lot.forEach((b, i) => b.p.forEach((s) => { const k = cle(s).join(); if (!G.has(k)) G.set(k, []); G.get(k).push([i, s]); }));
lot.forEach((b, i) => { for (const s of b.p) { const [x, y, z] = cle(s); for (let a = -1; a < 2; a++) for (let c = -1; c < 2; c++) for (let d = -1; d < 2; d++) for (const [j, q] of G.get([x + a, y + c, z + d].join()) || []) { if (j <= i) continue; const e = b.r + lot[j].r + jeu - s.distanceTo(q), k = `${i},${j}`; if (e > 0.0004 && !(pire.get(k)?.e >= e)) pire.set(k, { e, s }); } } });
for (const [k, o] of [...pire].sort((a, b) => b[1].e - a[1].e)) { const [i, j] = k.split(',').map((n) => lot[n].l); console.log(`${(o.e * 1000).toFixed(1)} mm  ${i.id} (${i.a} → ${i.b})  ×  ${j.id} (${j.a} → ${j.b})  en ${o.s.toArray().map((v) => v.toFixed(3)).join(' ')}`); }
console.log(`${lot.length} boyaux, ${pire.size} contacts`); process.exit(pire.size ? 1 : 0);
