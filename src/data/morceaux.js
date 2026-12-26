// Code demandé à l'ouverture d'une machine ou d'une animation, un morceau par chose (vite.config.js) : la page démarre sans
// lui. Sans réseau, rien ne change : tous les morceaux sont dans la liste de fichiers gardés (sw.js).
//
// Un morceau peut ne pas venir : réseau coupé, ou site mis à jour pendant que la page était ouverte (les morceaux changent
// alors de nom). Le navigateur garde aussi l'échec en mémoire et le rend tel quel au nouvel essai. Dans ces deux derniers
// cas, la page se recharge d'elle-même, à la même adresse : au plus une fois par minute, jamais en boucle, sauf si la
// personne touche « Réessayer ».
//
// Réseau figé (connexion perdue sans coupure franche) : la demande ne finit ni n'échoue, et le navigateur ne sait pas relancer
// un « import() » en route. relancer() redemande alors les mêmes fichiers à côté, sans abandonner la première demande : sur
// un réseau seulement lent, c'est elle qui sert si elle arrive la première.

const demandes = new Map(); // clé → promesse, gardée après un échec aussi : un échec n'est retenté que sur un geste
const echecs = new Set(); // clés dont le code n'est pas venu
const enRoute = new Map(); // clé → heure de la demande, tant que le code n'est ni reçu ni manqué
const doublures = new Map(); // clé → { arret, vu, pret, fin } : fichiers redemandés à côté ; vu : heure du dernier octet reçu
const TEMOIN = 'pieces3d.recharge';

/** Attente (ms) au-delà de laquelle la personne est prévenue que le réseau est lent ou coupé. */
export const LENT = 15000;
/** Depuis combien de temps (ms) ce code est attendu ; 0 s'il est reçu, manqué ou jamais demandé. */
export const attente = (cle) => (enRoute.has(cle) ? Date.now() - enRoute.get(cle) : 0);

/** Vrai s'il faut recharger la page. deja : ce morceau a déjà manqué ; bouton : la personne a touché « Réessayer ». */
async function aRecharger(deja, bouton) {
  const script = document.querySelector('script[type="module"][src]')?.getAttribute('src');
  if (!script) return false; // page d'une seule pièce (scripts/build-artifact.mjs)
  try {
    const r = await fetch('index.html', { cache: 'no-store' });
    const page = r.ok ? await r.text() : '';
    if (!/assets\/index-[\w-]+\.js/.test(page)) return false; // page de connexion d'un réseau public
    if (!deja && page.includes(script)) return false;
    const recent = Date.now() - (Number(sessionStorage.getItem(TEMOIN)) || 0) < 60000;
    if (recent && !bouton) return false;
    sessionStorage.setItem(TEMOIN, String(Date.now()));
    return true;
  } catch { return false; } // pas de réseau, ou témoin impossible à garder
}

/**
 * Charge un morceau de code, une seule fois ; rejette s'il ne vient pas. encore : la personne redemande la chose (adresse,
 * page rouverte), un échec est retenté ; bouton : elle a touché « Réessayer ».
 */
export function chargerMorceau(cle, importer, { encore = false, bouton = false } = {}) {
  if (!demandes.has(cle) || ((encore || bouton) && echecs.has(cle))) {
    const deja = echecs.delete(cle);
    enRoute.set(cle, Date.now());
    const finie = () => { enRoute.delete(cle); doublures.get(cle)?.arret.abort(); };
    demandes.set(cle, importer().then((code) => { finie(); return code; }, async (err) => {
      finie();
      if (await aRecharger(deja, bouton)) { location.reload(); await new Promise(() => {}); }
      echecs.add(cle);
      throw err;
    }));
  }
  return demandes.get(cle);
}

/** Télécharge un fichier de code et ceux qu'il importe (en tête de fichier) ; déjà reçu, il est relu dans le cache du navigateur. */
async function telecharger(url, vus, d) {
  if (vus.has(url)) return;
  vus.add(url);
  const recu = performance.getEntriesByName(url).some((e) => e.decodedBodySize > 0);
  const r = await fetch(url, { cache: recu ? 'force-cache' : 'reload', signal: d.arret.signal });
  if (!r.ok) throw Object.assign(new Error(`${r.status} ${url}`), { absent: true });
  const lecteur = r.body.getReader(), dec = new TextDecoder();
  let tete = '';
  for (;;) {
    const { done, value } = await lecteur.read();
    d.vu = Date.now();
    if (done) break;
    if (tete.length < 20000) tete += dec.decode(value, { stream: true });
  }
  await Promise.all([...tete.matchAll(/(?:from|import)\s*["'](\.\/[^"']+\.js)["']/g)].map(([, f]) => telecharger(new URL(f, url).href, vus, d)));
}

/**
 * Morceau attendu depuis trop longtemps : ses fichiers sont redemandés à côté. S'ils arrivent avant la première demande, la
 * page se recharge à la même adresse et les prend dans le cache du navigateur. importer : l'importateur du morceau (son texte
 * nomme le fichier) ; pret() : la personne attend encore, et recharger ne lui fait rien perdre ; bouton : elle a touché
 * « Réessayer ». Rend vrai si tout est reçu mais que pret() a refusé.
 */
export function relancer(cle, importer, pret, bouton = false) {
  const avant = doublures.get(cle);
  if (avant && Date.now() - avant.vu < LENT) { avant.pret = pret; return avant.fin; } // elle avance encore
  avant?.arret.abort();
  const d = { arret: new AbortController(), vu: Date.now(), pret };
  doublures.set(cle, d);
  d.fin = redemander(cle, importer, d, bouton).finally(() => { if (doublures.get(cle) === d) doublures.delete(cle); });
  return d.fin;
}

async function redemander(cle, importer, d, bouton) {
  const fichier = /import\(\s*["'`](\.[^"'`]+\.js)["'`]\s*\)/.exec(String(importer))?.[1];
  try {
    if (enRoute.has(cle) && fichier) {
      await telecharger(new URL(fichier, import.meta.url).href, new Set([import.meta.url]), d);
      if (!enRoute.has(cle)) return false;
      if (!d.pret()) return true;
      location.reload();
    } else if (bouton && await aRecharger(true, true) && d.pret()) location.reload(); // code reçu, mais pas ses autres fichiers
  } catch (err) {
    // Fichier renommé par une mise à jour du site : la page neuve le connaît. Pas de réseau : la première demande court toujours.
    if (err.absent && enRoute.has(cle) && await aRecharger(true, bouton) && d.pret()) location.reload();
  }
  return false;
}
