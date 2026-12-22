// Contrôle de chassis-std/liens.js : chaque bout est une prise qui existe (feuille construite), aucune ne sert deux fois (même sous un autre nom),
// grosseurs concordantes. node src/refonte/_du311/outils/verifier-liens-std.mjs [--libres]
import { existsSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311-std/index.js';
import { LIENS, TES, NOEUDS, RB, CIRCUITS, BOUTS_LIBRES, SANS_BOYAU } from '../chassis-std/liens.js';
const err = [], cache = {}, ALIAS = { P178B: 'P178', P178H: 'P178' };
// sorties du mât P028 : fichier de la famille avance-std, sinon sa branche
const f = new URL('../avance-std/sorties.js', import.meta.url), txt = existsSync(f) ? readFileSync(f, 'utf8') : execSync('git show du311/avance-std:src/refonte/_du311/avance-std/sorties.js', { encoding: 'utf8' });
const { SORTIES } = await import('data:text/javascript,' + encodeURIComponent(txt)), MAT = Object.fromEntries(SORTIES.map(([n, , t]) => [n, t]));
const feuille = (id) => (cache[id] ||= (() => { return buildProcedural(B, ALIAS[id] || id)?.view?.prises || {}; })());
const te = Object.fromEntries(TES.map(([p, t]) => [p, t])), vu = new Map(), G = Object.keys(RB).map(Number);
/** Grosseur du nez : champ taille, sinon rayon de boyau r (P292) ; 0 si inconnue. */
const taille = (q) => q?.taille || (q?.male && G.find((t) => Math.abs(RB[t] - q.r) < 1e-5)) || 0;
function bout(nom, l, k) {
  const [base, s] = nom.split('/');
  if (NOEUDS[base]) { if (!s || !NOEUDS[base].dirs[s - 1]) return err.push(`${l.id} : sortie absente du nœud ${nom}`); marque(nom, l); return NOEUDS[base].t === l.t || l.reduit === NOEUDS[base].t || err.push(`${l.id} : nœud ${NOEUDS[base].t}, boyau ${l.t}`); }
  if (te[base] !== undefined) { if (!s) return err.push(`${l.id} : ${nom} porte un té, préciser /1 ou /2`); if (te[base] !== l.t) err.push(`${l.id} : té ${te[base]}, boyau ${l.t}`); return marque(nom, l); }
  if (s) return err.push(`${l.id} : pas de té sur ${nom}`);
  const i = base.indexOf('.'), id = base.slice(0, i), n = base.slice(i + 1);
  if (id === 'P028') { if (MAT[n] === undefined) return err.push(`${l.id} : sortie du mât inconnue ${n}`); if (MAT[n] !== l.t) err.push(`${l.id} : mât ${MAT[n]}, boyau ${l.t}`); return marque(nom, l); }
  const q = feuille(id)[n]; if (!q) return err.push(`${l.id} : prise absente ${base}`);
  if (taille(q) && taille(q) !== l.t && !l.nez) err.push(`${l.id} : ${base} est de ${taille(q)}, boyau ${l.t}`);
  marque(`${id}@${q.p.toArray().map((v) => v.toFixed(4))}`, l, base); // la place compte, pas le nom : les alias sont vus
}
function marque(cle, l, nom = cle) { if (vu.has(cle)) err.push(`${l.id} : ${nom} sert déjà à ${vu.get(cle)}`); vu.set(cle, l.id); }
const ids = new Set();
for (const l of LIENS) { if (ids.has(l.id)) err.push(`double : ${l.id}`); ids.add(l.id); if (!RB[l.t]) err.push(`${l.id} : grosseur ${l.t}`); if (!CIRCUITS[l.c]) err.push(`${l.id} : circuit ${l.c}`); if (l.sur === 'déduit' && !l.raison) err.push(`${l.id} : déduit sans raison`); bout(l.a, l, 'a'); bout(l.b, l, 'b'); }
for (const [p, t] of TES) { const i = p.indexOf('.'), q = feuille(p.slice(0, i))[p.slice(i + 1)]; if (!q) err.push(`té sur prise absente ${p}`); else marque(`${p.slice(0, i)}@${q.p.toArray().map((v) => v.toFixed(4))}`, { id: `té ${p}` }, p); for (const s of [1, 2]) if (!vu.has(`${p}/${s}`)) err.push(`té ${p} : sortie ${s} sans boyau`); if (q?.taille && q.taille !== t) err.push(`té ${p} : ${q.taille}`); }
for (const [n, o] of Object.entries(NOEUDS)) o.dirs.forEach((_, i) => { if (!vu.has(`${n}/${i + 1}`)) err.push(`nœud ${n} : sortie ${i + 1} sans boyau`); });
for (const [p, , , , , n] of BOUTS_LIBRES) { const i = p.indexOf('.'), q = feuille(p.slice(0, i))[p.slice(i + 1)]; if (!q) err.push(`bout libre : prise absente ${p}`); else marque(`${p.slice(0, i)}@${q.p.toArray().map((v) => v.toFixed(4))}`, { id: `bout libre ${n}` }, p); }
for (const n of Object.keys(MAT)) if (MAT[n] && !vu.has(`P028.${n}`)) err.push(`sortie du mât sans boyau : ${n}`);
if (process.argv.includes('--libres')) for (const id of Object.keys(cache).sort()) { const s = new Set(), o = []; for (const [n, q] of Object.entries(cache[id])) { const k = `${id}@${q?.p?.toArray?.().map((v) => v.toFixed(4))}`; if (!q?.p || vu.has(k) || s.has(k)) continue; s.add(k); o.push(n); } if (o.length) console.log(id, o.join(' ')); }
const par = {}; for (const l of LIENS) { const p = (par[l.c] ||= [0, 0]); p[l.sur === 'lu' ? 0 : 1]++; }
for (const [c, [a, b]] of Object.entries(par)) console.log(`${c.padEnd(6)} ${String(a + b).padStart(3)}  lu ${a}, déduit ${b}  ${CIRCUITS[c]}`);
const n = LIENS.filter((l) => l.sur === 'lu').length; console.log(`${LIENS.length} liens : ${n} lus, ${LIENS.length - n} déduits ; ${TES.length} tés, ${Object.keys(NOEUDS).length} nœuds, ${SANS_BOYAU.length} lignes sans boyau`);
err.forEach((e) => console.log('✕', e)); console.log(err.length ? `${err.length} erreurs` : '✓ aucun écart'); process.exit(err.length ? 1 : 0);
