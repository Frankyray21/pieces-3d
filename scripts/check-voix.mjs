// Contrôle de la lecture à voix haute de la page Simulation (src/simulation/voix.js), sans navigateur : ce qui est dit.
//
//  - un terme écrit en deux langues, « les latches (verrous) » ou « la carotte (core) », est dit une seule fois, en français,
//    avec son article (« le core (carotte) » → « la carotte ») : questions, choix et réponses du quiz, défi, étapes, coupe ;
//  - les unités et les sigles se disent en mots ;
//  - un iPad resté à iPadOS 15 sait lire les expressions régulières (pas de regard en arrière).
//
// Usage : node scripts/check-voix.mjs
import fs from 'node:fs';
import { prononcer } from '../src/simulation/voix.js';
import { QUIZ } from '../src/simulation/quiz.js';

let failed = false;
const verifie = (ok, msg, detail = '') => { console.log(`${ok ? '✓' : '✕'} ${msg}${ok || !detail ? '' : ` :\n    ${detail}`}`); if (!ok) failed = true; };

for (const [ecrit, dit] of [
  ['À quoi servent les latches (verrous) de la tête ?', 'À quoi servent les verrous de la tête ?'],
  ['Le treuil remonte l\'inner tube (tube intérieur) au bout du wireline (câble).', 'Le treuil remonte le tube intérieur au bout du câble.'],
  ['Le vissage du spindle (broche) de la tête', 'Le vissage de la broche de la tête'],
  ['À quoi sert le reaming shell (alésoir) ?', 'À quoi sert l\'alésoir ?'],
  ['l\'eau va jusqu\'à la bit (couronne)', 'l\'eau va jusqu\'à la couronne'],
  ['le core (carotte) entre ; il ne peut plus ressortir', 'la carotte entre ; elle ne peut plus ressortir'],
  ['la tête lève un peu les tiges (rods) et la carotte (core) casse', 'la tête lève un peu les tiges et la carotte casse'],
  ['La porte est verrouillée (voyant vert)', 'La porte est verrouillée (voyant vert)'],
  ['course de 1 808 mm à 900 tr/min', 'course de 1808 millimètres à 900 tours par minute'],
]) verifie(prononcer(ecrit) === dit, `« ${ecrit} » se dit « ${dit} »`, prononcer(ecrit));

// Tout ce que la voix peut lire. Quiz : le module ; le reste : les textes des fichiers (ils ont besoin d'un écran pour tourner).
const lire = (f) => fs.readFileSync(new URL(`../src/simulation/${f}`, import.meta.url), 'utf8');
const bloc = (s, debut) => { const i = s.indexOf(debut); if (i < 0) throw new Error(`introuvable : ${debut}`); return s.slice(i, s.indexOf('\n', s.slice(i).search(/\n {0,2}[}\]];/) + i + 1)); };
const chaines = (s) => [...s.replace(/^\s*\/\/.*$/gm, '').matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, '\'').replace(/\\u00a0/g, ' '));
const textes = { quiz: [], défi: ['const TOUCHER = {', 'const CHOIX = [', 'const BON_SENS = [', 'const REFLEXES = ['].flatMap((d) => chaines(bloc(lire('defi.js'), d))),
  étapes: ['stm-1500.js', 'dr1500.js', 'cubex-5200.js'].flatMap((f) => chaines(bloc(lire(f), 'const ETAPES = ['))),
  coupe: [...chaines(bloc(lire('coupe-pedago.js'), 'const IDEES = {')), ...chaines(bloc(lire('coupe-pieces.js'), 'const IDEES_VUES = {'))] };
for (const etapes of Object.values(QUIZ)) for (const Q of Object.values(etapes).flat()) textes.quiz.push(Q.q, ...Q.choix, Q.pourquoi);
const PERMIS = /^(?:voyant vert|voyant rouge|\d.*|course de .*|la rod qui fore .*|I T H|valeurs? non validées?)$/; // précisions, pas des traductions
for (const [ou, l] of Object.entries(textes)) {
  const doubles = l.flatMap((t) => [...prononcer(t).matchAll(/\S* ?\S* \(([^)]*)\)/g)].filter((m) => !PERMIS.test(m[1])).map((m) => m[0]));
  verifie(l.length > 20 && !doubles.length, `${ou} : ${l.length} textes, un seul des deux termes est dit`, [...new Set(doubles)].join('\n    ') || 'textes introuvables');
}
verifie(!/\(\?<[=!]/.test(lire('voix.js')), 'expressions régulières sans regard en arrière (iPadOS 15)');

console.log(failed ? '\nDes phrases se disent mal.' : '\nTout est bon.');
process.exit(failed ? 1 : 0);
