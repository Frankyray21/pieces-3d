// Manuels gardés sur l'appareil pour être lus sous terre, une machine à la fois et sur demande : ils pèsent 165 Mo en
// tout, trop pour tous les garder d'office. La liste des pages (chemin, empreinte, poids) est écrite au build :
// dist/manuels.json (vite.config.js).
//
// Rangement : cache « consultés » du site, chaque page sous son adresse, marquée de son empreinte ; le service worker
// (service-worker.js) la rend sans réseau comme une page déjà lue, et la redemande si le site en publie une autre. Un
// inventaire par machine (adresse « manuel-garde/<id> » du même cache) dit ce qui est gardé et à quelle empreinte : un
// téléchargement interrompu reprend où il était, une page corrigée est seule à refaire.
//
// Applis (APK Android, ordinateur) : elles n'emportent pas les manuels et n'ont pas ce service worker. Les pages
// viennent du site publié, sont rangées sous son adresse, et secourir() les rend aux images absentes de l'app.
import { DANS_APPLI } from './enregistrer.js';

const CACHE = 'pieces-3d-catalogue-consultes';
export const SITE = 'https://frankyray21.github.io/pieces-3d/';
const SIMULTANES = 4;
const adresse = (chemin) => new URL(chemin, DANS_APPLI ? SITE : document.baseURI).href.split('#')[0];
const possible = () => typeof caches !== 'undefined' && (DANS_APPLI || 'serviceWorker' in navigator);

let liste = null;
/** Machines de la liste : { id: { pages, octets, dossiers } } ; null si le site n'en publie pas (développement, version allégée). */
export function machines() {
  if (!possible()) return Promise.resolve(null);
  liste ??= fetch('manuels.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.json() : null)).then((d) => d?.machines || null)
    .catch(() => { liste = null; return null; });
  return liste;
}

/** Fichiers d'une machine : [[chemin, empreinte]]. Le modèle CAO est déjà dans les applis. */
const fichiersDe = (id, m) => Object.entries(m.dossiers).filter(([d]) => !(DANS_APPLI && d === 'cao'))
  .flatMap(([d, noms]) => noms.split(' ').map((x) => { const [nom, e] = x.split(':'); return [`equipment/${id}/${d}/${nom}`, e]; }));

const enCours = new Map(); // id → { arret, faits }
const erreurs = new Map(); // id → 'reseau' | 'plein'
const suiveurs = new Set();
const annoncer = (id) => { for (const fn of suiveurs) fn(id); };
/** fn(id) à chaque changement (avancement, fin, retrait) ; retourne la fonction qui arrête de suivre. */
export function suivreManuels(fn) { suiveurs.add(fn); return () => suiveurs.delete(fn); }

async function inventaire(cache, id) {
  try { return (await (await cache.match(adresse(`manuel-garde/${id}`)))?.json()) || {}; } catch { return {}; }
}
const noter = (cache, id, inv) => cache.put(adresse(`manuel-garde/${id}`), new Response(JSON.stringify(inv), { headers: { 'Content-Type': 'application/json' } }));

/**
 * État du manuel d'une machine, ou null (pas de manuel) : { pages, modele, octets, total, faits, actif, garde, vieux, erreur }.
 * modele : son modèle 3D en fait partie (Cubex CAO, 21 Mo) ; total et faits : fichiers ; garde : tout y est ; vieux :
 * gardé en entier, puis corrigé sur le site.
 */
export async function etatManuel(id) {
  const m = (await machines())?.[id];
  if (!m) return null;
  const fichiers = fichiersDe(id, m);
  if (!fichiers.length) return null;
  const inv = await inventaire(await caches.open(CACHE), id);
  const faits = enCours.get(id)?.faits ?? fichiers.filter(([c, e]) => inv[c] === e).length;
  return {
    pages: m.pages, modele: !!m.dossiers.cao && !DANS_APPLI, octets: m.octets, total: fichiers.length, faits, actif: enCours.has(id), garde: faits === fichiers.length,
    vieux: faits < fichiers.length && fichiers.every(([c]) => inv[c]), erreur: erreurs.get(id) || null,
  };
}

/** Garde (ou reprend, ou met à jour) le manuel d'une machine. Se termine quand tout est gardé, arrêté ou en échec. */
export async function garderManuel(id) {
  const m = (await machines())?.[id];
  if (!m || enCours.has(id)) return;
  const arret = new AbortController();
  const suivi = { arret, faits: 0 };
  enCours.set(id, suivi);
  erreurs.delete(id);
  navigator.storage?.persist?.().catch(() => {});
  const cache = await caches.open(CACHE);
  const inv = await inventaire(cache, id);
  const fichiers = fichiersDe(id, m);
  const file = fichiers.filter(([c, e]) => inv[c] !== e);
  suivi.faits = fichiers.length - file.length;
  annoncer(id);
  let rates = 0; // échecs de suite : le réseau est parti
  const ouvrier = async () => {
    while (file.length && !arret.signal.aborted) {
      const [chemin, e] = file.shift();
      const url = adresse(chemin);
      try {
        const r = await fetch(`${url}?garde=${e}`, { signal: arret.signal, cache: 'no-store' });
        const type = r.headers.get('Content-Type') || '';
        if (!r.ok || /text\/html/.test(type)) throw new Error(`${chemin} : ${r.status}`); // page de connexion d'un réseau public
        await cache.put(url, new Response(await r.blob(), { headers: { 'Content-Type': type, 'X-Empreinte': e } }));
        inv[chemin] = e;
        rates = 0;
        suivi.faits++;
        if (suivi.faits % 25 === 0) await noter(cache, id, inv);
        annoncer(id);
      } catch (err) {
        if (arret.signal.aborted) return;
        if (err?.name === 'QuotaExceededError') { erreurs.set(id, 'plein'); arret.abort(); return; }
        file.push([chemin, e]);
        if (++rates >= 2 * SIMULTANES) { erreurs.set(id, 'reseau'); arret.abort(); return; }
        await new Promise((ok) => { setTimeout(ok, 400 * rates); });
      }
    }
  };
  try {
    await Promise.all(Array.from({ length: SIMULTANES }, ouvrier));
    await noter(cache, id, inv);
  } catch { erreurs.set(id, 'plein'); } finally { enCours.delete(id); annoncer(id); }
}

/** Arrête le téléchargement ; les pages déjà là restent, « Reprendre » continue. */
export const arreterManuel = (id) => enCours.get(id)?.arret.abort();

/** Efface de l'appareil le manuel d'une machine (place libérée). */
export async function retirerManuel(id) {
  arreterManuel(id);
  const m = (await machines())?.[id];
  if (!m) return;
  const cache = await caches.open(CACHE);
  await cache.delete(adresse(`manuel-garde/${id}`));
  await Promise.all(fichiersDe(id, m).map(([c]) => cache.delete(adresse(c))));
  erreurs.delete(id);
  annoncer(id);
}

/**
 * Applis seulement : une image d'équipement absente de l'app est cherchée parmi les manuels gardés, puis sur le site ;
 * si elle n'est nulle part, l'erreur suit son cours (la page affiche son message).
 */
export function secourir() {
  if (!DANS_APPLI) return;
  const local = (src) => /(?:^|\/)(equipment\/.*)$/.exec(new URL(src, document.baseURI).pathname)?.[1];
  document.addEventListener('error', async (e) => {
    const img = e.target;
    const chemin = img instanceof HTMLImageElement && !img.dataset.secours && local(img.src);
    if (!chemin) return;
    e.stopImmediatePropagation();
    img.dataset.secours = '1';
    let gardee = null;
    try { gardee = await (await (await caches.open(CACHE)).match(adresse(chemin)))?.blob(); } catch { /* cache indisponible */ }
    img.src = gardee ? URL.createObjectURL(gardee) : adresse(chemin);
    if (gardee) img.addEventListener('load', () => URL.revokeObjectURL(img.src), { once: true });
  }, true);
}
