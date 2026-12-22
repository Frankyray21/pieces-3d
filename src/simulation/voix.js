// Lecture à voix haute des étapes (Web Speech API, voix de l'appareil, aucun fichier) : à chaque changement d'étape,
// le titre et le texte sont lus avec une voix française (fr-CA de préférence). Coupée par défaut.
//   - Une phrase à la fois : une voix en ligne (Chrome) s'arrête net après une quinzaine de secondes de texte.
//   - File d'attente : une étape remplace la précédente ; ce que dit un personnage passe dès la fin de la phrase en cours,
//     avant la suite du texte de l'étape (à la fin, il arriverait bien après le geste à l'écran).
//   - prononcer() : unités et sigles écrits comme on les dit.
const SY = typeof window !== 'undefined' ? window.speechSynthesis : null;

const UNITES = [
  ['tr/min', 'tours par minute'], ['L/min', 'litres par minute'], ['cm/min', 'centimètres par minute'], ['m/min', 'mètres par minute'],
  ['coups/s', 'coups par seconde'], ['mm', 'millimètres'], ['cm', 'centimètres'], ['kg', 'kilos'], ['lb', 'livres'], ['psi', 'p s i'],
  ['po', 'pouces'], ['pi', 'pieds'], ['m', 'mètres'],
];
const SIGLES = [[/\bSTM-1500\b/g, 'S T M 1500'], [/\bDR1500-U\b/g, 'D R 1500 U'], [/\bXBH\b/g, 'X B H'], [/\b12HH\b/g, '12 H H'],
  [/\bNQ\b/g, 'N Q'], [/\bITH\b/g, 'I T H'], [/\bMRI\b/g, 'M R I']];

const NON_LU = /\s*\((?:wireline|inner tube(?: gap)?|helper|driller|roller|rods?|rod string|head assembly|core table|pumping in|winch|slip plates|saver sub|spindle|latches|latch retracting case|locking coupling|landing ring|lock nut|lifting dogs|spearhead|core|core lifter(?: case)?|bit|ball|reaming shell|shut-off valves|water swivel|tab cylinders|PRO-OP-[^)]+)\)/g;

// Quiz, défi et coupe : l'anglais est écrit d'abord, comme on le dit sur la place de forage, « les latches (verrous) ». La
// voix dit un seul des deux termes, le français (celui du texte des étapes), avec son article : « la bit (couronne) » → « la
// couronne », « le core (carotte) » → « la carotte », « du spindle (broche) » → « de la broche ».
const ANGLAIS = ['core lifter case', 'core lifter', 'core barrel', 'core table', 'core', 'inner tube gap', 'inner tube', 'outer tube', 'diamond bit', 'bit',
  'latch retracting case', 'latch piston', 'latches', 'locking coupling', 'lock nut', 'lifting dogs', 'landing ring', 'landing shoulder',
  '(?:landing indicator )?bushing', 'ball', 'spearhead', 'spindle', 'thrust bearings', '(?:shut-off )?valves', 'reaming shell', 'waterways', 'gap', 'head assembly',
  'rod string', 'rods?', 'run', 'collar', 'wireline', 'sludge', 'slip plates', 'saver sub', 'tab cylinders', 'water swivel'];
// (sans regard en arrière, ici comme dans phrases() : un iPad resté à iPadOS 15 le refuse et la voix se taisait)
const DEUX_TERMES = new RegExp(`(^|[^\\wÀ-ÿ])(?:(le|la|l'|du|de la|de l'|au|à la|à l'|un|une|ce|cette|son|sa) ?)?(?:${ANGLAIS.join('|')}) \\(([^)]+)\\)`, 'gi');
const FEMININ = /^(?:bague|bille|boue|broche|carotte|couronne|douille|lance|passe|swivel|table|tête|tige)(?![\wÀ-ÿ])/i;
const ARTICLES = [['le ', 'la ', 'l\''], ['du ', 'de la ', 'de l\''], ['au ', 'à la ', 'à l\''], ['un ', 'une ', 'un '], ['ce ', 'cette ', 'cet '], ['son ', 'sa ', 'son ']]; // masculin, féminin, devant une voyelle
const enFrancais = (_, avant, article, nom) => {
  const l = article && ARTICLES.find((x) => x.some((a) => a.trim() === article.toLowerCase()));
  return avant + (l ? l[/^[aeéèêio]/i.test(nom) ? 2 : FEMININ.test(nom) ? 1 : 0] : '') + nom;
};

/** Texte écrit → texte à dire : « 1 808 mm » → « 1808 millimètres », « 1re » → « première » ; un terme écrit en deux langues
 *  est dit une fois, en français ; le numéro des procédures n'est pas lu. (Essai : scripts/check-voix.mjs.) */
export function prononcer(texte) {
  let s = texte.replace(/[\u00a0\u202f]/g, ' ').replace(NON_LU, '').replace(DEUX_TERMES, enFrancais)
    .replace(/(la carotte[^.!?]* [:;] )il /gi, '$1elle ').replace(/(la carotte, encore pris)(?= )/gi, '$1e') // (le core → la carotte : la suite s'accorde)
    .replace(/[«»]/g, '').replace(/(\d) (?=\d{3}\b)/g, '$1')
    .replace(/\b1re\b/g, 'première').replace(/\b(\d+)e\b/g, (_, n) => (n === '2' ? 'deuxième' : `${n}ième`)).replace(/−(?=\d)/g, 'moins ')
    .replace(/(\d)°/g, '$1 degrés');
  for (const [u, dit] of UNITES) s = s.replace(new RegExp(`(\\d) ${u}(?![\\wÀ-ÿ/])`, 'g'), `$1 ${dit}`);
  for (const [de, a] of SIGLES) s = s.replace(de, a);
  return s.replace(/ {2,}/g, ' ').trim();
}
/** Phrases d'un texte (coupé après « . », « ! », « ? », « : » ou « ; » suivis d'une espace). */
const phrases = (texte) => prononcer(texte).replace(/([.!?:;]) +/g, '$1\n').split('\n').filter((x) => /[\wÀ-ÿ]/.test(x));

export function creerVoix() {
  let voix = null, actif = false, ecoute = null;
  let file = [], enCours = null; // { texte, rythme, perso } à dire ; phrase en train d'être dite

  function choisir() {
    if (!SY) return null;
    const v = SY.getVoices().filter((x) => /^fr\b/i.test(x.lang.replace('_', '-')));
    voix = v.find((x) => /fr-CA/i.test(x.lang.replace('_', '-'))) || v[0] || null;
    return voix;
  }

  /** Rappelle `f(disponible)` maintenant puis quand la liste des voix de l'appareil change (elle arrive en retard). */
  function surDisponible(f) {
    if (!SY) { f(false); return; }
    ecoute = () => f(!!choisir());
    SY.addEventListener?.('voiceschanged', ecoute);
    ecoute();
  }

  function suite() {
    if (enCours || !file.length) return;
    const p = file.shift(), u = new SpeechSynthesisUtterance(p.texte);
    u.voice = voix; u.lang = voix.lang; u.rate = p.rythme;
    enCours = u;
    u.onend = u.onerror = () => { if (enCours !== u) return; enCours = null; suite(); };
    SY.speak(u);
  }
  function taire() {
    file = []; enCours = null;
    if (SY && (SY.speaking || SY.pending)) SY.cancel();
  }
  // page cachée : la voix se tait (l'image est arrêtée, elle n'aurait plus de rapport avec l'étape)
  const surCache = () => { if (document.hidden) taire(); };
  if (SY) document.addEventListener('visibilitychange', surCache);

  return {
    surDisponible,
    get actif() { return actif; },
    /** Vrai tant qu'il reste quelque chose à dire. */
    get parle() { return !!enCours || file.length > 0; },
    basculer(on = !actif) { actif = on && !!voix; if (!actif) taire(); return actif; },
    /** Lit le texte (coupe la lecture précédente). */
    dire(texte) {
      if (!actif || !voix) return;
      const consignes = file.filter((p) => p.consigne); // pas encore dites : elles passent après le titre de l'étape qui vient
      taire();
      file = phrases(texte).map((t) => ({ texte: t, rythme: 1 }));
      file.splice(1, 0, ...consignes);
      suite();
    },
    /** Lit une consigne de sécurité dès la fin de la phrase en cours ; elle remplace celle qui attendait encore. */
    consigne(texte) {
      if (!actif || !voix) return;
      file = [...phrases(texte).map((t) => ({ texte: t, rythme: 1, consigne: true })), ...file.filter((p) => !p.consigne)];
      suite();
    },
    /** Dit une courte phrase d'un personnage, après la phrase en cours ; seulement si l'appareil a une voix française. */
    parler(texte) {
      if (!SY || !(voix || choisir())) return;
      file.unshift({ texte: prononcer(texte), rythme: 1.05 });
      suite();
    },
    taire,
    detruire() {
      taire();
      if (SY) document.removeEventListener('visibilitychange', surCache);
      if (SY && ecoute) SY.removeEventListener?.('voiceschanged', ecoute);
      actif = false;
    },
  };
}
