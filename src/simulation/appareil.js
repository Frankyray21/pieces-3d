// Appareil : reconnaît le genre d'appareil (téléphone, tablette, ordinateur) et sa force (carte graphique, mémoire,
// processeur, économie de données) pour choisir tout seul la qualité graphique de la simulation (mode Automatique).
// Surveille aussi la batterie : batterie faible et appareil non branché → la simulation se dessine moins souvent.
//
// Les seuils (700 px, 4 Go, 4 cœurs, 20 % de batterie) sont des choix de réglage : valeurs non validées.

let carteMemo; // la carte graphique ne change pas : lue une seule fois

/** Nom de la carte graphique (ex. « ANGLE (Intel, Intel(R) UHD Graphics 620 …) »), ou null si le navigateur le cache.
 *  Lu sur une petite zone de dessin jetable, aussitôt libérée. */
export function carteGraphique() {
  if (carteMemo !== undefined) return carteMemo;
  carteMemo = null;
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl') || c.getContext('experimental-webgl');
    if (gl) {
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      carteMemo = String((ext && gl.getParameter(ext.UNMASKED_RENDERER_WEBGL)) || gl.getParameter(gl.RENDERER) || '') || null;
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch { /* navigateur sans WebGL ou qui refuse : carte inconnue */ }
  return carteMemo;
}

/** Classe de la carte graphique : 'logicielle' (dessin par le processeur, très lent), 'faible' (intégrée ancienne
 *  ou mobile d'entrée de gamme), 'mobile', 'apple', 'normale' ; null si inconnue. */
export function classeCarte(nom) {
  if (!nom) return null;
  const n = nom.toLowerCase();
  if (/swiftshader|llvmpipe|softpipe|software|basic render|microsoft basic/.test(n)) return 'logicielle';
  // Intel intégrées « HD » et « UHD » (les Iris Xe et Arc, plus récentes, restent « normales »)
  if (/intel/.test(n) && /\b(u?hd|gma)\b|hd graphics|uhd graphics/.test(n) && !/iris|arc/.test(n)) return 'faible';
  // intégrées sans numéro : AMD « Radeon Graphics », Vega et R2 à R7, « Intel(R) Graphics » (les 680M, 780M et RX restent « normales »)
  if (/radeon(\(tm\))? (graphics|vega|r[2-7])\b|intel\(r\) graphics/.test(n)) return 'faible';
  // mobiles anciennes : Mali-4xx et Mali-T, PowerVR, Adreno de série 3xx et 4xx
  if (/mali-?(4\d\d|t\d)|powervr|adreno.{0,12}\b[34]\d\d\b/.test(n)) return 'faible';
  if (/adreno|mali|immortalis|xclipse|tegra/.test(n)) return 'mobile';
  if (/apple/.test(n)) return 'apple';
  return 'normale';
}

/** Genre d'appareil : écran tactile (pointeur grossier) dont le plus petit côté de l'écran fait au moins 700 px →
 *  tablette ; tactile plus petit → téléphone ; sinon ordinateur (un portable à écran tactile garde sa souris). */
export function genreAppareil() {
  const tactile = matchMedia('(pointer: coarse)').matches;
  const cote = Math.min(screen.width || innerWidth, screen.height || innerHeight);
  return { tactile, cote, genre: !tactile ? 'ordinateur' : cote >= 700 ? 'tablette' : 'telephone' };
}

const NOMS = { telephone: 'téléphone', tablette: 'tablette', ordinateur: 'ordinateur' };
const ORDRE = ['basse', 'moyenne', 'haute'];
const baisser = (niveau, k = 1) => ORDRE[Math.max(0, ORDRE.indexOf(niveau) - k)];

/** Détection complète et niveau proposé pour le mode Automatique.
 *  → { genre, tactile, carte, classe, memoire, coeurs, economieDonnees, niveau, raison } ; raison : texte court qui
 *  dit pourquoi le niveau est plus bas que d'habitude pour ce genre d'appareil (vide sinon). */
export function detecterAppareil() {
  const { tactile, cote, genre } = genreAppareil();
  const carte = carteGraphique();
  const classe = classeCarte(carte);
  const memoire = navigator.deviceMemory || null; // Go (Chrome et Edge seulement ; plafonné à 8)
  const coeurs = navigator.hardwareConcurrency || 4;
  const economieDonnees = !!navigator.connection?.saveData;
  // niveau habituel du genre d'appareil
  let niveau = genre === 'ordinateur' ? 'haute' : genre === 'tablette' ? 'moyenne' : 'basse';
  const raisons = [];
  if (classe === 'logicielle') { niveau = 'basse'; raisons.push('dessin sans carte graphique'); }
  else {
    if (classe === 'faible') { niveau = baisser(niveau); raisons.push('carte graphique modeste'); }
    if (memoire && memoire <= 4 && genre !== 'telephone') { niveau = baisser(niveau); raisons.push(`mémoire ${memoire} Go`); }
    // (Safari sur iPad ne donne pas le vrai nombre de cœurs : une carte Apple n'est pas jugée là-dessus)
    if (coeurs <= 4 && genre === 'tablette' && classe !== 'apple') { niveau = baisser(niveau); raisons.push(`${coeurs} cœurs`); }
    if (coeurs <= 2 && genre === 'ordinateur') { niveau = baisser(niveau); raisons.push(`${coeurs} cœurs`); }
    if (economieDonnees && niveau !== 'basse') { niveau = baisser(niveau); raisons.push('économie de données'); }
    // petit écran sans tactile (vieux portable, mini-PC) : les ombres fines ne se voient pas
    if (genre === 'ordinateur' && cote < 700 && niveau === 'haute') { niveau = 'moyenne'; raisons.push('petit écran'); }
  }
  return { genre, tactile, carte, classe, memoire, coeurs, economieDonnees, niveau, raison: [...new Set(raisons)].join(', ') };
}

/** Phrase de Réglages : « Appareil détecté : tablette · qualité moyenne choisie automatiquement. » */
export function noteAppareil(q) {
  const qui = `Appareil détecté : ${NOMS[q.appareil] || q.appareil}${q.raison ? ` (${q.raison})` : ''}`;
  return q.auto ? `${qui} · qualité ${q.niveau} choisie automatiquement.` : `${qui} · qualité ${q.niveau} choisie dans Réglages.`;
}

/** Surveille la batterie (si le navigateur la donne : Chrome, Edge, Android). rappel(faible) à chaque changement :
 *  faible = moins de 20 % et non branchée. → fonction qui arrête la surveillance. */
export function surveillerBatterie(rappel) {
  let arret = false, bat = null;
  const lire = () => { if (!arret && bat) rappel(!bat.charging && bat.level < 0.2); };
  navigator.getBattery?.().then((b) => {
    if (arret) return;
    bat = b;
    b.addEventListener('levelchange', lire);
    b.addEventListener('chargingchange', lire);
    lire();
  }).catch(() => { /* batterie non disponible */ });
  return () => {
    arret = true;
    bat?.removeEventListener('levelchange', lire);
    bat?.removeEventListener('chargingchange', lire);
  };
}

/** Note d'économie sous « Qualité graphique » (Réglages), ajoutée après la note de qualité, retirée quand la batterie
 *  remonte ou que l'appareil est branché. */
export function noteEconomie(on) {
  const note = document.getElementById('qualNote');
  let eco = document.getElementById('qualEco');
  if (!on) { eco?.remove(); return; }
  if (!note || eco) return;
  eco = document.createElement('small');
  eco.id = 'qualEco';
  eco.textContent = 'Batterie faible : la simulation se dessine 30 fois par seconde au plus pour économiser la batterie (branchez l\'appareil pour revenir à la normale).';
  note.after(eco);
}
