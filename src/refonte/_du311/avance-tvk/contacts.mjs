// Boyau contre boyau : distance entre les axes de tous les boyaux de l'avance (et leurs raccords droits), sur les points de boyaux.data.js.
//   node src/refonte/_du311/avance-tvk/contacts.mjs [jeu en mm, 0 par défaut]     Sort 1 s'il reste une pénétration.
import * as R from './reseau.js';
const jeu = (+process.argv[2] || 0) / 1000, t = R.toutes(), T0 = 0.06, G = new Map(), trous = [];
const lot = R.LIENS.map((l) => { const b = R.axe(l, t); return { l, r: R.RB[l.t], p: b.p, bouts: b.bouts }; });
// échantillons serrés (moins d'un demi-rayon) le long de chaque axe
lot.forEach((b, i) => { b.s = []; b.p.forEach((q, j) => { if (!j) return; const a = b.p[j - 1], n = Math.ceil(a.distanceTo(q) / (b.r * 0.5)); for (let k = 0; k < n; k++) b.s.push(a.clone().lerp(q, k / n)); }); for (const s of b.s) { const k = [s.x, s.y, s.z].map((u) => Math.floor(u / T0)).join(); if (!G.has(k)) G.set(k, []); G.get(k).push([i, s]); } });
// deux boyaux du même té ou de la même union se touchent au raccord : normal
const voisins = (a, b, s) => [a.p[0], a.p.at(-1)].some((p) => p.distanceTo(s) < 0.03 && [b.p[0], b.p.at(-1)].some((q) => q.distanceTo(p) < 0.045));
const pire = new Map();
lot.forEach((b, i) => { for (const s of b.s) { const [x, y, z] = [s.x, s.y, s.z].map((u) => Math.floor(u / T0)); for (let a = -1; a <= 1; a++) for (let c = -1; c <= 1; c++) for (let d = -1; d <= 1; d++) for (const [j, q] of G.get([x + a, y + c, z + d].join()) || []) { if (j <= i) continue; const e = b.r + lot[j].r + jeu - s.distanceTo(q); if (e > 0.0004 && !voisins(lot[i], lot[j], s)) { const k = `${i},${j}`, o = pire.get(k); if (!o || e > o.e) pire.set(k, { e, s }); } } } });
for (const [k, o] of [...pire].sort((a, b) => b[1].e - a[1].e)) { const [i, j] = k.split(','); trous.push(k); console.log(`${(o.e * 1000).toFixed(1)} mm  ${lot[i].l.id} (${lot[i].l.a} → ${lot[i].l.b})  ×  ${lot[j].l.id} (${lot[j].l.a} → ${lot[j].l.b})  en ${o.s.toArray().map((v) => v.toFixed(3)).join(' ')}`); }
console.log(`${lot.length} boyaux, ${trous.length} contacts`); process.exit(trous.length ? 1 : 0);
