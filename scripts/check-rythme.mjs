// Coupe du trou, séquence des 20 étapes : le temps de lire. Relit RYTHMES et COUPS (src/simulation/coupe-coups.js), IDEES
// (coupe-pedago.js) et CHAPITRES (coupe.js), sans navigateur, et refuse :
//   1. une phrase affichée moins longtemps qu'il ne faut pour la lire (signes / 15 + 1 s) ;
//   2. un coup (éclat) qui tombe avant que la phrase qui l'annonce soit lue ;
//   3. un « Ralenti ×0,3 » (r) hors de ×0,2 à ×0,45 de la vitesse du dernier morceau sans ralenti, ou un « On revoit ×0,1 » (v)
//      hors de ×0,05 à ×0,2 ;
//   4. un rythme qui ne part pas du début du chapitre ou ne finit pas à sa fin ;
//   5. un film de plus de 350 s (trou de 150 m) ;
//   6. un moment cité (COUPS.x, POSE.x) qui n'existe pas : comparé à rien, il efface une flèche ou un son sans erreur ;
//   7. une explication (ligne du dessous) partie plus de 1 s avant la fin de sa lecture.
// Avertit seulement : explication partie moins de 1 s trop tôt, idée de plus de 9 mots, explication de
// plus de 12 mots (sans compter la traduction entre parenthèses).
//   node scripts/check-rythme.mjs [--tout] [--prof=150]      (--tout : le détail de chaque étape)
import fs from 'node:fs';
import * as C from '../src/simulation/coupe-coups.js';
import { POSE } from '../src/simulation/pression-eau.js';
import { dureeTrajet } from '../src/simulation/coupe-trajet.js';

const { COUPS, ECART_U, SERRE, BUTE_U } = C;
const BIT = await import('../src/simulation/coupe-bit.js').catch(() => ({})); // (mise en scène de la bit, si elle est là : à l'étape 2, la passe n'avance pas à vitesse égale)
const lire = (f) => fs.readFileSync(new URL(`../src/simulation/${f}`, import.meta.url), 'utf8');
const args = process.argv.slice(2), TOUT = args.includes('--tout'), PROF = Number(args.find((a) => a.startsWith('--prof='))?.slice(7)) || 150;
const JEU = 0.05, MAX_FILM = 350, TOT = 1, R_MIN = 0.2, R_MAX = 0.45, V_MIN = 0.05, V_MAX = 0.2;
/** Table écrite en clair dans un module, de debut à fin (ces modules demandent une page : on ne lit que leur texte). Les noms qu'elle
 *  cite viennent des imports du module. */
async function table(f, debut, fin) {
  const src = lire(f), i = src.indexOf(debut), vars = {};
  if (i < 0) throw new Error(`introuvable : ${debut}`);
  const t = src.slice(i + debut.length - 1, src.indexOf(fin, i) + fin.length).replace(/;\s*$/, '');
  for (const [, liste, module] of src.matchAll(/import \{([^}]*)\} from '\.\/([\w-]+\.js)'/g)) for (const q of liste.split(',')) {
    const [a, b = a] = q.trim().split(/\s+as\s+/);
    if (a && new RegExp(`\\b${b}\\b`).test(t)) vars[b] = (await import(`../src/simulation/${module}`).catch(() => ({})))[a];
  }
  return Function(...Object.keys(vars), `return (${t});`)(...Object.values(vars)); // eslint-disable-line no-new-func
}
const coupe = lire('coupe.js');
const CHAPITRES = await table('coupe.js', 'const CHAPITRES = [', '\n];');
const IDEES = await table('coupe-pedago.js', 'const IDEES = {', '\n};');
CHAPITRES.forEach(C.poserRythme);
const part = coupe.match(/c\.objet === 'ti' \? ([\d.]+) : c\.objet === 'tv' \? ([\d.]+) : ([\d.]+)/).slice(1).map(Number); // (dureeContenu : trajets)
const duree = (c) => (c.d === 'T' ? dureeTrajet(PROF) * (c.objet === 'ti' ? part[0] : c.objet === 'tv' ? part[1] : part[2]) : c.d);

// Coups montrés par un éclat ou un départ, par étape, dans l'unité du chapitre (étape 7 : coupe-pedago.js, lecon4)
const COUPS_DE = {
  ecart: [ECART_U[0] + SERRE * (ECART_U[1] - ECART_U[0])], verrous: BUTE_U, appui: [0.4], plein: [COUPS.ferme], leve: [COUPS.fond], casse: [COUPS.casse],
  accroche: [COUPS.accroche], replie: [COUPS.libre], remonte: [COUPS.decolle], surface: [COUPS.dehors, COUPS.repart], pompe: [COUPS.pousse], arrive: [COUPS.toc],
  pression: [POSE.cede], verrouille: [COUPS.clac], reprise: [COUPS.tourne, COUPS.avance],
};
/** Temps (s) où arrive la phrase du moment m. */
function venue(c, m, D) {
  if (c.id !== 'forage' || !BIT.debutForage) return C.arriveePhrase(c, m, D);
  let t = 0;
  while (t < D && BIT.debutForage(t).passe < m) t += 0.01;
  return t;
}
const temps = (t) => t.length / 15 + 1; // s
const mots = (t) => t.replace(/\([^)]*\)/g, '').split(/[\s']+/).filter((m) => /[\p{L}\d]/u.test(m)).length;
const f1 = (v) => v.toFixed(1), refus = [], avis = [];
let film = 0;
CHAPITRES.forEach((c, i) => {
  const D = duree(c), n = i + 1, e = IDEES[c.id], [a, b] = C.bornes(c);
  film += D;
  if (!e) { refus.push(`étape ${n} : pas de phrase (IDEES.${c.id})`); return; }
  const L = (typeof e[0] === 'string' ? [e] : e).map((x) => (typeof x[0] === 'number' ? { de: venue(c, x[0], D), idee: x[1], suite: x[2] } : { de: 0, idee: x[0], suite: x[1] }));
  L.forEach((p, j) => { p.a = L[j + 1]?.de ?? D; });
  if (TOUT) console.log(`\n${n}. ${c.id}, ${f1(D)} s${c.rythme ? ` : ${c.rythme.map((q) => `${f1(q.t1 - q.t0)}${q.marque}`).join(' + ')}` : ''}`);
  for (const p of L) {
    const t = p.a - p.de, l1 = temps(p.idee), l2 = temps(p.idee + p.suite);
    if (TOUT) console.log(`   ${f1(p.de)} → ${f1(p.a)} s (${f1(t)} s, à lire en ${f1(l1)}, tout en ${f1(l2)}) ${p.idee} / ${p.suite}`);
    if (t < l1 - JEU) refus.push(`étape ${n} : « ${p.idee} » reste ${f1(t)} s, il en faut ${f1(l1)}`);
    else if (t < l2 - JEU) (l2 - t > TOT ? refus : avis).push(`étape ${n} : « ${p.suite} » part ${f1(l2 - t)} s trop tôt`);
    if (mots(p.idee) > 9) avis.push(`étape ${n} : « ${p.idee} » a ${mots(p.idee)} mots (9 au plus)`);
    if (mots(p.suite) > 12) avis.push(`étape ${n} : « ${p.suite} » a ${mots(p.suite)} mots (12 au plus)`);
  }
  for (const m of COUPS_DE[c.id] || []) {
    const t = C.tempsA(c, (m - a) / (b - a), D), p = L.filter((x) => x.de <= t).at(-1), l = temps(p.idee);
    if (TOUT) console.log(`   coup à ${f1(t)} s, ${f1(t - p.de)} s après « ${p.idee} »`);
    if (t - p.de < l - JEU) refus.push(`étape ${n} : le coup (${f1(t)} s) tombe ${f1(t - p.de)} s après « ${p.idee} », qui se lit en ${f1(l)} s`);
  }
  if (!c.rythme) return;
  if (Math.abs(c.rythme[0].u0) > 1e-6 || Math.abs(c.rythme.at(-1).u1 - 1) > 1e-6) refus.push(`étape ${n} : le rythme va de ${c.rythme[0].u0.toFixed(3)} à ${c.rythme.at(-1).u1.toFixed(3)} du chapitre, pas de 0 à 1`);
  let vrai = 0; // vitesse (u par seconde) du dernier morceau sans ralenti
  for (const q of c.rythme) {
    const v = (q.u1 - q.u0) / (q.t1 - q.t0), x = v / vrai;
    if (q.marque === 'r') {
      if (!(x >= R_MIN && x <= R_MAX)) refus.push(`étape ${n} : « Ralenti ×0,3 » de ${f1(q.t0)} à ${f1(q.t1)} s va en fait à ×${x.toFixed(2)}`);
    } else if (q.marque === 'v') {
      if (!(x >= V_MIN && x <= V_MAX)) refus.push(`étape ${n} : « On revoit ×0,1 » de ${f1(q.t0)} à ${f1(q.t1)} s va en fait à ×${x.toFixed(2)}`);
    } else { vrai = v; continue; }
    if (TOUT) console.log(`   ${q.marque === 'r' ? 'Ralenti' : 'On revoit'} ${f1(q.t0)} → ${f1(q.t1)} s : ×${x.toFixed(2)}`);
  }
});
for (const f of fs.readdirSync(new URL('../src/simulation/', import.meta.url)).filter((x) => x.endsWith('.js'))) {
  const t = lire(f);
  for (const [nom, T, module] of [['COUPS', COUPS, 'coupe-coups'], ['POSE', POSE, 'pression-eau']]) {
    if (f !== `${module}.js` && !new RegExp(`import \\{[^}]*\\b${nom}\\b[^}]*\\} from './${module}\\.js'`).test(t)) continue; // (d'autres modules ont leur POSE à eux)
    for (const x of new Set([...t.matchAll(new RegExp(`\\b${nom}\\.(\\w+)`, 'g'))].map((q) => q[1]))) if (!(x in T)) refus.push(`${f} : ${nom}.${x} n'existe pas`);
  }
}
if (film > MAX_FILM) refus.push(`film de ${f1(film)} s (${MAX_FILM} au plus)`);
console.log(`${TOUT ? '\n' : ''}Film de ${f1(film)} s (trou de ${PROF} m), ${CHAPITRES.length} étapes.`);
if (avis.length) console.log(`À voir (${avis.length}) :\n  ${avis.join('\n  ')}`);
if (refus.length) { console.error(`REFUSÉ (${refus.length}) :\n  ${refus.join('\n  ')}`); process.exit(1); }
console.log('Rythme : tout se lit.');
