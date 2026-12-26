// Contrôle de la lecture à voix haute de la page Simulation (src/simulation/voix.js), sans navigateur : ce qui est dit.
//
//  - un terme écrit en deux langues, « les latches (verrous) » ou « la carotte (core) », est dit une seule fois, en français,
//    avec son article (« le core (carotte) » → « la carotte ») : questions, choix et réponses du quiz, défi, étapes, lignes
//    jaunes, consignes, coupe ;
//  - les unités et les sigles se disent en mots ;
//  - la ligne jaune (« En ce moment ») est dite une fois, d'un trait, après la consigne de sécurité et le titre ; la scène peut
//    attendre la fin de la phrase, mais jamais une voix qui ne répond plus ;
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
  ['jamais les doigts dans l\'arrière de la tête (mandrin, chuck).', 'jamais les doigts dans l\'arrière de la tête (mandrin).'],
  ['Il porte la swivel au rack à rod (support rouge)', 'Il porte la swivel au rack à rod (support rouge)'],
  ['course de 1 808 mm à 900 tr/min', 'course de 1808 millimètres à 900 tours par minute'],
]) verifie(prononcer(ecrit) === dit, `« ${ecrit} » se dit « ${dit} »`, prononcer(ecrit));

// Tout ce que la voix peut lire. Quiz : le module ; le reste : les textes des fichiers (ils ont besoin d'un écran pour tourner).
const lire = (f) => fs.readFileSync(new URL(`../src/simulation/${f}`, import.meta.url), 'utf8');
const bloc = (s, debut) => { const i = s.indexOf(debut); if (i < 0) throw new Error(`introuvable : ${debut}`); return s.slice(i, s.indexOf('\n', s.slice(i).search(/\n {0,2}[}\]];/) + i + 1)); };
const chaines = (s) => [...s.replace(/^\s*\/\/.*$/gm, '').matchAll(/'((?:[^'\\]|\\.)*)'/g)].map((m) => m[1].replace(/\\'/g, '\'').replace(/\\u00a0/g, ' '));
const textes = { quiz: [], défi: ['const TOUCHER = {', 'const CHOIX = [', 'const BON_SENS = [', 'const REFLEXES = ['].flatMap((d) => chaines(bloc(lire('defi.js'), d))),
  étapes: ['stm-1500.js', 'dr1500.js', 'cubex-5200.js'].flatMap((f) => chaines(bloc(lire(f), 'const ETAPES = ['))),
  coupe: [...chaines(bloc(lire('coupe-pedago.js'), 'const IDEES = {')), ...chaines(bloc(lire('coupe-pieces.js'), 'const IDEES_VUES = {'))] };
// (lignes jaunes et consignes : les tables de chaque machine, et les phrases rendues une à une)
const rendues = (s) => [...s.matchAll(/return (?:[^;\n]*\? )?(['`])((?:(?!\1)[^\\\n]|\\.)+)\1/g)].map((m) => m[2].replace(/\\'/g, '\'')).filter((t) => / /.test(t));
textes['lignes jaunes'] = [...['stm-1500.js', 'recup-dr.js'].flatMap((f) => chaines(bloc(lire(f), 'const PHASES = ['))), ...chaines(bloc(lire('stm-1500.js'), 'const TXT_PORTE = {')), ...chaines(bloc(lire('dr1500.js'), 'const TXT_PORTE = {')), ...['stm-1500.js', 'dr1500.js', 'recup-dr.js', 'vidage-carotte.js'].flatMap((f) => rendues(lire(f)))];
textes.consignes = [...['stm-1500.js', 'dr1500.js'].flatMap((f) => chaines(bloc(lire(f), 'const CONSIGNES = {'))), ...['stm-1500.js', 'recup-dr.js'].flatMap((f) => chaines(bloc(lire(f), 'const MANUT = {'))), ...chaines(lire('cubex-5200.js').match(/^const CONSIGNE_.*$/gm).join('\n'))];
for (const etapes of Object.values(QUIZ)) for (const Q of Object.values(etapes).flat()) textes.quiz.push(Q.q, ...Q.choix, Q.pourquoi);
const PERMIS = /^(?:voyant vert|voyant rouge|\d.*|course de .*|la rod qui fore .*|I T H|valeurs? non validées?|arrache-carotte|broche creuse|mandrin|trou descendant|rotation, treuil|support rouge|le Y porte .*|la rod neuve, .*|mandrin ouvert, .*)$/; // précisions, pas des traductions
for (const [ou, l] of Object.entries(textes)) {
  const doubles = l.flatMap((t) => [...prononcer(t).matchAll(/\S* ?\S* \(([^)]*)\)/g)].filter((m) => !PERMIS.test(m[1])).map((m) => m[0]));
  verifie(l.length > 20 && !doubles.length, `${ou} : ${l.length} textes, un seul des deux termes est dit`, [...new Set(doubles)].join('\n    ') || 'textes introuvables');
}

// La file, avec une voix d'essai : finir() termine la phrase en cours.
{
  let dites = [], u = null, voulu = 0, armes = [], surCache = null;
  const synth = { getVoices: () => [{ lang: 'fr-CA' }], speak: (x) => { u = x; dites.push(x.texte); }, cancel: () => { u = null; }, addEventListener() {}, removeEventListener() {}, get speaking() { return !!u; } };
  Object.assign(globalThis, { window: { speechSynthesis: synth }, document: { hidden: false, addEventListener(_, f) { surCache = f; }, removeEventListener() {} }, SpeechSynthesisUtterance: class { constructor(texte) { this.texte = texte; } } });
  const vraie = globalThis.setTimeout;
  globalThis.setTimeout = (f, ms) => { armes.push(f); voulu = ms; return armes.length; };
  const { creerVoix } = await import('../src/simulation/voix.js?file'), finir = () => { const x = u; u = null; x?.onend?.({}); }, vider = () => { for (let k = 0; k < 30 && u; k++) finir(); };
  const V = creerVoix();
  V.surDisponible(() => {});
  V.ligne('Voix coupée.'); verifie(!dites.length && V.ligneEn === 0, 'voix coupée : rien n\'est dit, la scène n\'attend pas');
  V.basculer(true);
  V.dire('Titre.'); V.consigne('Consigne de sécurité : personne dans l\'enceinte.'); V.ligne('Il décroche la clé : la tête (backend) lâche ; il recule.');
  const attend = V.ligneEn; finir(); finir(); finir(); const parle = V.ligneEn; vider();
  verifie(dites.join('|') === 'Titre.|Consigne de sécurité :|personne dans l\'enceinte.|Il décroche la clé : la tête lâche ; il recule.' && attend === 1 && parle === 2 && V.ligneEn === 0, 'ligne jaune : après le titre et la consigne, d\'un trait, une fois', dites.join(' | '));
  dites = []; V.dire('Titre. Le texte de l\'étape. Sa suite.'); V.ligne('Première.'); V.ligne('Deuxième.'); vider();
  verifie(dites.join('|') === 'Titre.|Deuxième.', 'ligne remplacée avant son tour : seule la plus récente est dite, à la place de la fin du texte', dites.join(' | '));
  dites = []; V.ligne('Dernière ligne.'); V.dire('Étape suivante.', true); const coupee = u?.texte; vider();
  verifie(coupee === 'Dernière ligne.' && dites.join('|') === 'Dernière ligne.|Étape suivante.', 'étape finie d\'elle-même : la phrase en cours se termine, puis le titre', dites.join(' | '));
  dites = []; V.ligne('Une ligne.'); V.dire('Étape choisie.'); verifie(u?.texte === 'Étape choisie.' && V.ligneEn === 0, 'étape choisie : le titre tout de suite'); vider();
  V.ligne('Une ligne.'); V.ligne(null, true); verifie(!u && V.ligneEn === 0, 'clic sur la ligne : la voix la laisse');
  V.ligne('Une phrase dont la fin n\'arrive jamais.'); const pendant = V.ligneEn; armes.at(-1)(); V.ligne('La suivante.');
  verifie(pendant === 2 && voulu > 3000 && voulu < 15000 && V.ligneEn === null && u?.texte === 'La suivante.', 'voix qui ne répond plus : on passe à la suite et la scène ne l\'attend plus', `${voulu} ms, ${V.ligneEn}`);
  finir(); V.ligne('Elle répond de nouveau.'); verifie(V.ligneEn === 2, 'une phrase finie : la scène attend de nouveau la voix'); vider();
  V.ligne('Voix en ligne, sans réseau.'); const avant = V.ligneEn, refus = u; u = null; refus.onerror({}); V.ligne('La suivante.');
  verifie(avant === 2 && V.ligneEn === null && u?.texte === 'La suivante.', 'voix refusée (hors ligne) : la ligne n\'est pas comptée comme dite, les yeux la lisent', `${V.ligneEn}`); vider();
  // le film de la coupe part pendant une consigne : elle est laissée (l'écran la redit en entier au retour), aucune phrase du film ne manque
  dites = []; V.dire('Titre.'); V.consigne('Consigne de sécurité : personne dans l\'enceinte. La porte est fermée.'); finir(); finir();
  const laissee = V.laisser(), libre = !u && !V.laisser(); dites = [];
  V.dire('Au bout, la bit (couronne) coupe le roc. Derrière elle, 3 m de core barrel (carottier).'); vider();
  verifie(laissee && libre && dites.join('|') === 'Au bout, la couronne coupe le roc.|Derrière elle, 3 mètres de carottier.', 'film lancé pendant une consigne : elle est laissée, à redire, et le film est dit en entier', dites.join(' | '));
  dites = []; V.consigne('Consigne de sécurité : personne dans l\'enceinte.'); V.consigne('Consigne de sécurité : porte ouverte, voyant rouge.'); vider();
  verifie(dites.join('|') === 'Consigne de sécurité :|porte ouverte, voyant rouge.', 'consigne remplacée pendant son annonce : « Consigne de sécurité » n\'est dit qu\'une fois', dites.join(' | '));
  dites = []; V.ligne('Ligne coupée par un appel.'); document.hidden = true; surCache(); const cachee = u; document.hidden = false; surCache();
  verifie(!cachee && u?.texte === 'Ligne coupée par un appel.' && V.ligneEn === 2, 'page cachée au milieu d\'une ligne : silence, puis elle est redite au retour', dites.join(' | ')); vider();
  dites = []; V.consigne('Consigne de sécurité : personne dans l\'enceinte. La porte est fermée.'); V.ligne('Il attend dehors.'); finir();
  document.hidden = true; surCache(); const muet = !u; document.hidden = false; surCache(); vider();
  verifie(muet && dites.join('|') === 'Consigne de sécurité :|personne dans l\'enceinte.|personne dans l\'enceinte.|La porte est fermée.|Il attend dehors.', 'appel au milieu d\'une consigne : au retour, elle est reprise à la phrase coupée et dite jusqu\'au bout', dites.join(' | '));
  globalThis.setTimeout = vraie;
}
verifie(!/\(\?<[=!]/.test(lire('voix.js')), 'expressions régulières sans regard en arrière (iPadOS 15)');

console.log(failed ? '\nDes phrases se disent mal.' : '\nTout est bon.');
process.exit(failed ? 1 : 0);
