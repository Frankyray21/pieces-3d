// Service worker du site Catalogue équipement 3D : le catalogue des équipements s'ouvre sans réseau (sous terre, au chantier).
// Ce fichier est la source : le build (greffon horsLigne de vite.config.js) l'écrit dans dist/sw.js en y mettant la
// version du site, l'empreinte de la liste et la liste des fichiers gardés (chemin relatif à sw.js, empreinte).
// Seule la version publiée l'enregistre (src/hors-ligne/enregistrer.js).
//
// - Installation : la page, le code, les styles, la liste des équipements et, pour chaque équipement de la vitrine
//   (src/data/vitrine.js : foreuses DD et ITH, compresseurs), son image, ses données et son modèle 3D. Un fichier dont
//   l'empreinte n'a pas changé est repris de la version déjà installée, sans nouveau téléchargement. Le service worker
//   ne devient actif qu'avec un cache complet ; il dit son avancement aux pages ouvertes (« catalogue-progres »).
// - Requêtes : le cache d'abord. Ce qui n'est pas dans la liste (pages du manuel, autres équipements, images) est
//   gardé au passage quand on le consulte avec du réseau, et resservi ensuite sans réseau. Les listes de pièces et les
//   modèles des équipements hors liste (.json, .glb) sont redemandés au réseau à chaque ouverture : une liste
//   corrigée (numéro de pièce) doit remplacer la copie gardée. Une page ou une image corrigée aussi : chaque copie porte
//   l'empreinte de son contenu et la version du site ; une page de manuel est redemandée quand son empreinte publiée
//   (manuels.json) a changé, une autre image une fois par version du site.
// - Autres pages du site (page Simulation bêta, anciens visualiseurs des compresseurs) : chacune a son propre fichier. Elles
//   sont demandées au réseau, pour avoir la version publiée ; sans réseau, la copie gardée à la dernière visite.
// - Mise à jour : le navigateur relit sw.js à chaque ouverture avec du réseau ; une nouvelle version s'installe en
//   arrière-plan et sert la page au chargement suivant. Le simulateur DU (simulateur-du/) a son propre service worker.

// Les trois valeurs suivantes sont écrites par le build (une seule occurrence de chaque jeton dans ce fichier).
const VERSION = __VERSION_SW__;
const EMPREINTE = __EMPREINTE_SW__;
const FICHIERS = __FICHIERS_SW__;

// Préfixe propre au catalogue : l'origine est partagée avec d'autres sites, dont les caches ne sont jamais touchés.
const PREFIXE = 'pieces-3d-catalogue-';
const CACHE = `${PREFIXE}v${VERSION}-${EMPREINTE}`;
const PASSAGE = `${PREFIXE}consultes`; // fichiers gardés au passage (hors liste), conservés d'une version à l'autre
const adresse = (chemin) => new URL(chemin, self.location.href).href;
const LISTE = new Map(FICHIERS.map(([chemin, empreinte]) => [adresse(chemin), empreinte]));
const PAGE = adresse('index.html');
const PORTEE = adresse('./');
const SIMULATEUR = adresse('simulateur-du/');
// avatar des travailleurs de la page Simulation : rangé dans le dossier du simulateur DU, demandé d'une page servie ici
const TRAVAILLEUR = adresse('simulateur-du/modeles/T1_Travailleur.glb');
const INVENTAIRE = adresse('inventaire-du-cache.json');
const PAGES_A_PART = adresse('pages-a-part-du-catalogue'); // témoin gardé au passage : voir « activate »
/** L'adresse est-elle celle de la page du catalogue (racine du site ou index.html, sans recherche ni ancre) ? */
const estCatalogue = (url) => { const u = url.split(/[?#]/)[0]; return u === PORTEE || u === PAGE; };
const SIMULTANES = 6;
const ATTENTE = 4000; // ms laissées au réseau quand une copie est déjà gardée

/** Copie gardée d'une demande ; à défaut, celle de la même adresse que le serveur avait marquée « Vary: Origin » : la page
 *  demande son code avec cet en-tête, un téléchargement sans, et la copie doit répondre aux deux. */
const copie = async (cache, demande) => (await cache.match(demande)) || cache.match(demande, { ignoreVary: true });

/** Empreinte d'un contenu, calculée comme au build : 12 premiers chiffres hexadécimaux de son SHA-256. */
async function empreinteDe(reponse) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', await reponse.clone().arrayBuffer()));
  return [...h.slice(0, 6)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Fichiers encore bons des versions précédentes complètes : adresse → nom du cache qui les garde. */
async function reprenables() {
  const surs = new Map();
  for (const nom of await caches.keys()) {
    if (!nom.startsWith(PREFIXE) || nom === CACHE || nom === PASSAGE) continue;
    try {
      const inv = await (await caches.open(nom)).match(INVENTAIRE);
      if (!inv) continue;
      for (const [url, e] of Object.entries(await inv.json())) if (LISTE.get(url) === e) surs.set(url, nom);
    } catch (e) { /* inventaire illisible : ces fichiers seront retéléchargés */ }
  }
  return surs;
}

async function garder(cache, url, surs) {
  if (await copie(cache, url)) return; // installation interrompue puis reprise
  let r = surs.has(url) ? await copie(await caches.open(surs.get(url)), url) : null;
  if (!r) {
    r = await fetch(new Request(url, { cache: 'no-cache' }));
    if (!r.ok) throw new Error(`${url} : ${r.status}`);
    // Juste après une publication, le réseau de diffusion peut rendre l'ancienne version d'un fichier : on le
    // redemande à une adresse marquée de la version, jusqu'à trois fois, sinon l'installation échoue et reprend plus tard.
    for (let essai = 1; await empreinteDe(r) !== LISTE.get(url); essai++) {
      if (essai > 3) throw new Error(`${url} : contenu différent de la version ${VERSION}`);
      r = await fetch(new Request(`${url}?sw=${VERSION}-${essai}`, { cache: 'no-store' }));
      if (!r.ok) throw new Error(`${url} : ${r.status}`);
    }
  }
  await cache.put(url, r);
}

self.addEventListener('install', (ev) => {
  ev.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const surs = await reprenables();
    const urls = [...LISTE.keys()];
    let i = 0, faits = 0;
    const dire = async () => {
      for (const c of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) c.postMessage({ type: 'catalogue-progres', version: VERSION, faits, total: urls.length });
    };
    dire();
    const ouvrier = async () => { while (i < urls.length) { await garder(cache, urls[i++], surs); faits++; dire(); } };
    await Promise.all(Array.from({ length: SIMULTANES }, ouvrier));
    await cache.put(INVENTAIRE, new Response(JSON.stringify(Object.fromEntries(LISTE)), { headers: { 'Content-Type': 'application/json' } }));
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (ev) => {
  ev.waitUntil((async () => {
    let ancienne = false; // une version précédente était installée sur l'appareil
    for (const nom of await caches.keys()) {
      if (nom.startsWith(PREFIXE) && nom !== CACHE && nom !== PASSAGE) { ancienne = true; await caches.delete(nom); }
    }
    await self.clients.claim();
    // Les premières versions rendaient la page du catalogue à la place des autres pages du site (Simulation…). Au
    // premier passage à une version qui les sert, un onglet resté sur une de ces adresses est rechargé, une seule
    // fois par appareil (témoin PAGES_A_PART), pour montrer enfin la bonne page.
    let recharger = false;
    try {
      const passage = await caches.open(PASSAGE);
      recharger = ancienne && !(await passage.match(PAGES_A_PART));
      await passage.put(PAGES_A_PART, new Response('1'));
    } catch (e) { recharger = false; /* témoin impossible à garder (stockage plein) : pas de rechargement */ }
    for (const c of await self.clients.matchAll({ type: 'window' })) {
      if (recharger && c.url.startsWith(PORTEE) && !estCatalogue(c.url)) { c.navigate(c.url.split('#')[0]).catch(() => {}); continue; }
      c.postMessage({ type: 'catalogue-pret', version: VERSION, fichiers: LISTE.size });
    }
  })());
});

/** Empreintes publiées des pages de manuel et des maillages gardés sur demande (manuels.json, écrit au build) : adresse → empreinte. */
let publiees = null;
const empreintesPubliees = () => (publiees ??= (async () => {
  const table = new Map();
  try {
    const { machines } = await (await (await caches.open(CACHE)).match(adresse('manuels.json'))).json();
    for (const [id, m] of Object.entries(machines)) {
      for (const [dossier, fichiers] of Object.entries(m.dossiers)) {
        for (const f of fichiers.split(' ')) { const [nom, e] = f.split(':'); table.set(adresse(`equipment/${id}/${dossier}/${nom}`), e); }
      }
    }
  } catch (e) { /* liste illisible : ces pages suivent la règle des autres images */ }
  return table;
})());

/** La copie gardée au passage est-elle encore celle qui est publiée ? Sinon, le réseau est essayé avant elle. */
async function aJour(copie, url) {
  // polices d'un autre site, code compilé, fichiers marqués « ?v= » : l'adresse change avec le contenu
  if (!url.startsWith(PORTEE) || url.startsWith(adresse('assets/')) || /[?&]v=/.test(url)) return true;
  const publiee = (await empreintesPubliees()).get(url);
  if (publiee) return copie.headers.get('X-Empreinte') === publiee;
  if (url.startsWith(`${PORTEE}equipment/`) && /\.(json|glb|bin)$/.test(url.split('?')[0])) return false; // données : toujours redemandées
  return copie.headers.get('X-Version') === VERSION;
}

/** Garde au passage une réponse du réseau, marquée de l'empreinte de son contenu et de la version du site. */
async function garderAuPassage(passage, req, rep) {
  try {
    if (rep.type === 'opaque') { await passage.put(req, rep); return; }
    const h = new Headers(rep.headers);
    for (const nom of ['vary', 'content-encoding', 'content-length']) h.delete(nom);
    h.set('X-Version', VERSION);
    h.set('X-Empreinte', (await empreinteDe(rep)).slice(0, 8));
    await passage.put(req, new Response(await rep.arrayBuffer(), { status: rep.status, statusText: rep.statusText, headers: h }));
  } catch (e) { /* stockage plein : la page reste servie par le réseau */ }
}

let lent = 0; // moment où le réseau a dépassé ATTENTE : pendant une minute, les copies gardées sont rendues sans l'attendre

/** Cache de la version d'abord, puis fichiers gardés au passage, puis le réseau (gardé au passage s'il répond). */
async function repondre(req, ev) {
  const cache = await caches.open(CACHE);
  const url = req.url.split('#')[0];
  const sansRecherche = url.split('?')[0];
  const r = (await copie(cache, url)) || (LISTE.has(sansRecherche) ? await copie(cache, sansRecherche) : null);
  if (r) return r;
  const passage = await caches.open(PASSAGE);
  const gardee = await copie(passage, req);
  if (gardee && await aJour(gardee, url)) return gardee;
  // Copie peut-être dépassée : le serveur est interrogé (« no-cache »), pas la réserve du navigateur.
  const reseau = fetch(gardee ? new Request(req, { cache: 'no-cache' }) : req).then((rep) => {
    if (rep.ok || rep.type === 'opaque') {
      const rangee = garderAuPassage(passage, req, rep.clone());
      try { ev.waitUntil(rangee); } catch (e) { /* réponse déjà rendue (réseau lent) : la copie se fait sans garantie */ }
    }
    return rep;
  });
  if (!gardee) return reseau;
  // Le réseau d'abord ; coupé, en erreur ou trop lent, la copie.
  const fraiche = reseau.catch(() => null);
  if (Date.now() - lent < 60000) return gardee;
  const delai = new Promise((ok) => { setTimeout(() => ok('lent'), ATTENTE); });
  const reponse = await Promise.race([fraiche, delai]);
  if (reponse === 'lent') lent = Date.now();
  return reponse?.ok ? reponse : gardee;
}

/** Page du site autre que le catalogue (Simulation…) : le réseau d'abord, pour la version publiée ; sans réseau,
 *  la copie gardée à la dernière visite. */
async function autrePage(req) {
  const passage = await caches.open(PASSAGE);
  const cle = req.url.split(/[?#]/)[0];
  try {
    const r = await fetch(req);
    if (r.ok) passage.put(cle, r.clone()).catch(() => {});
    return r;
  } catch (err) {
    const r = await copie(passage, cle);
    if (r) return r;
    throw err;
  }
}

self.addEventListener('fetch', (ev) => {
  const req = ev.request;
  if (req.method !== 'GET' || req.headers.has('range')) return;
  const url = req.url;
  if (url.split(/[?#]/)[0] === TRAVAILLEUR) { ev.respondWith(autrePage(req)); return; } // réseau d'abord, sinon la copie gardée
  if (url.startsWith(SIMULATEUR)) return;
  // liste des fichiers de la page Simulation (src/simulation/hors-ligne.js) : toujours le réseau, jamais gardée
  if (url.split(/[?#]/)[0].endsWith('/hors-ligne.json')) return;
  // page de manuel téléchargée pour être gardée (src/hors-ligne/manuels.js, qui la range elle-même)
  if (/[?&]garde=/.test(url)) return;
  if (req.mode === 'navigate' && url.startsWith(PORTEE)) {
    // Page du catalogue : la copie gardée, sans attendre le réseau. Les autres pages du site ont leur propre fichier.
    if (estCatalogue(url)) ev.respondWith(caches.open(CACHE).then((c) => copie(c, PAGE)).then((r) => r || fetch(req)));
    else ev.respondWith(autrePage(req));
    return;
  }
  const memeSite = url.startsWith(PORTEE);
  const polices = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//.test(url);
  if (!memeSite && !polices) return;
  ev.respondWith(repondre(req, ev));
});

// La page demande où en est l'appareil.
self.addEventListener('message', (ev) => {
  if (ev.data?.type === 'catalogue-etat') ev.source?.postMessage({ type: 'catalogue-pret', version: VERSION, fichiers: LISTE.size, silencieux: true });
});
