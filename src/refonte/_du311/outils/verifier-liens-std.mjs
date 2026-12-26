// Contrôle de chassis-std/liens.js : chaque bout est une prise qui existe (feuille construite), aucune ne sert deux fois (même sous un autre nom),
// grosseurs concordantes. node src/refonte/_du311/outils/verifier-liens-std.mjs [--libres]
import { existsSync, readFileSync } from 'node:fs';
import { execSync } from 'node:child_process';
import { buildProcedural } from '../../../viewer/assembly.js';
import B from '../../du311-std/index.js';
import { LIENS, TES, NOEUDS, RB, CIRCUITS, BOUTS_LIBRES, SANS_BOYAU } from '../chassis-std/liens.js';
const err = [], sans = [], cache = {}, ALIAS = { P178B: 'P178', P178H: 'P178' };
// sorties du mât P028 : fichier de la famille avance-std, sinon sa branche
const f = new URL('../avance-std/sorties.js', import.meta.url), txt = existsSync(f) ? readFileSync(f, 'utf8') : execSync('git show du311/avance-std:src/refonte/_du311/avance-std/sorties.js', { encoding: 'utf8' });
const { SORTIES } = await import('data:text/javascript,' + encodeURIComponent(txt)), MAT = Object.fromEntries(SORTIES.map(([n, , t]) => [n, t]));
const feuille = (id) => (cache[id] ||= (() => { return buildProcedural(B, ALIAS[id] || id)?.view?.prises || {}; })());
const te = Object.fromEntries(TES.map(([p, t]) => [p, t])), vu = new Map(), G = Object.keys(RB).map(Number);
// Grosseurs JIC des listes du manuel (FA01055-10-12 : nez de 12), pour les feuilles dont les prises n'ont pas de champ taille.
const huit = /^(moteur[AB]|retourMine|refoulement)$/, LISTE = {
  P394: (n) => (/^(P|T|A1|B1)$/.test(n) ? 12 : 6), P398: (n) => (/^[PT]$/.test(n) ? 12 : n === 'jauge' ? 0 : 6), P402: (n) => (/^(P|T|A1|B1)$/.test(n) ? 12 : /^[AB]/.test(n) ? 8 : 6),
  P202: (n) => (/^(A|B|MA|MB|C1|C2|AC1|BC2)$/.test(n) ? 12 : 6), P200: () => 6, P408: () => 6, P362: () => 6, P352: () => 6, P382: () => 6, P194: () => 6, P156: () => 6, P178: () => 6, P390: () => 0,
  P338: (n) => (huit.test(n) ? 8 : n === 'entreeEau' ? 16 : 6), P350: (n) => (n === 'aspiration_bas' ? 40 : 32), P376: () => 16, P240: () => 16, P270: () => 16, P188: (n) => ({ sortieForage: 24, entreeAir: 32 })[n] || 0,
  P380: (n) => (n === 'aspiration_100' ? 40 : 32), P234: (n) => (n === 'frein_accu' ? 12 : 6),
  P278: (n) => (/mano/.test(n) ? 4 : ({ collecteur_pompe_60cc: 32, collecteur_pompe_charge: 20, collecteur_drain_accu_frein: 12, collecteur_desaeration: 6, valve_P: 12, valve_T: 8 })[n] || (/^collecteur/.test(n) ? 16 : 6)),
  P168: (n) => { const m = /^pc[GD](\d+)(av|ar)$/.exec(n); return !m ? 6 : m[1] === '3' || m[1] === '4' ? 12 : /^pcD([5-9]|10)a/.test(n) ? (m[2] === 'ar' ? 8 : 6) : 6; },
};
/** Grosseur du nez : champ taille, sinon rayon de boyau r (P292) ; 0 si inconnue. */
const taille = (q, id, n) => q?.taille || LISTE[id]?.(n) || (q?.male && G.find((t) => Math.abs(RB[t] - q.r) < 1e-5)) || 0;
function bout(nom, l, k) {
  const [base, s] = nom.split('/');
  if (NOEUDS[base]) { if (!s || !NOEUDS[base].dirs[s - 1]) return err.push(`${l.id} : sortie absente du nœud ${nom}`); marque(nom, l); return NOEUDS[base].t === l.t || l.reduit === NOEUDS[base].t || err.push(`${l.id} : nœud ${NOEUDS[base].t}, boyau ${l.t}`); }
  if (te[base] !== undefined) { if (!s) return err.push(`${l.id} : ${nom} porte un té, préciser /1 ou /2`); if (te[base] !== l.t) err.push(`${l.id} : té ${te[base]}, boyau ${l.t}`); return marque(nom, l); }
  if (s) return err.push(`${l.id} : pas de té sur ${nom}`);
  const i = base.indexOf('.'), id = base.slice(0, i), n = base.slice(i + 1);
  if (id === 'P028') { if (MAT[n] === undefined) return err.push(`${l.id} : sortie du mât inconnue ${n}`); if (MAT[n] !== l.t) err.push(`${l.id} : mât ${MAT[n]}, boyau ${l.t}`); return marque(nom, l); }
  const q = feuille(id)[n]; if (!q) return err.push(`${l.id} : prise absente ${base}`);
  const g = taille(q, id === 'P178B' || id === 'P178H' ? 'P178' : id, n); if (!g) sans.push(base); else if (g !== l.t) err.push(`${l.id} : ${base} est de ${g}, boyau ${l.t}`);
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
if (sans.length) console.log(`grosseur non vérifiée (orifice nu ou taille absente) : ${sans.join(', ')}`); err.forEach((e) => console.log('✕', e)); console.log(err.length ? `${err.length} erreurs` : '✓ aucun écart'); process.exit(err.length ? 1 : 0);
