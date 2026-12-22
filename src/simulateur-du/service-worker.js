// Service worker du simulateur d'opérateur des foreuses Sandvik DU : le simulateur s'ouvre sans réseau, sous terre.
// Ce fichier est la source : le build (greffon horsLigne de vite.simulateur-du.config.js) l'écrit dans
// dist/simulateur-du/sw.js en y mettant la version du site, l'empreinte de la liste et la liste de tout ce que la page
// charge (chemin relatif à sw.js, empreinte du contenu). Seule la version publiée l'enregistre (hors-ligne.js). Sa
// portée est simulateur-du/ : les autres pages du site Catalogue équipement 3D ne passent jamais par lui.
//
// - Installation : tout est mis en cache (page, code, styles, polices, travailleurs et gaine de ventilation, alarmes et
//   voyants de la console ERIS, manifeste, icônes ; fichiers en deux versions : celle de l'appareil). Un fichier dont l'empreinte n'a pas changé depuis la version déjà
//   installée est repris de son cache, sans nouveau téléchargement. Le service worker ne devient actif qu'avec un
//   cache complet : une page qu'il contrôle est prête hors ligne.
// - Requêtes : le cache d'abord, sans attendre le réseau (sous terre, un réseau présent mais muet ferait attendre).
// - Mise à jour : le navigateur relit sw.js à chaque ouverture avec du réseau. Une nouvelle version publiée s'installe
//   alors en arrière-plan, prend la place de l'ancienne, dont le cache est supprimé, et sert la page au chargement
//   suivant.

// Les trois valeurs suivantes sont écrites par le build (une seule occurrence de chaque jeton dans ce fichier).
const VERSION = __VERSION_SW__;
const EMPREINTE = __EMPREINTE_SW__;
const FICHIERS = __FICHIERS_SW__;

// Fichiers en deux versions, [complète, allégée] : la page demande l'une ou l'autre selon le niveau de qualité de l'appareil
// (qualite.js, scene.js). Un téléphone ou une tablette enregistre sw.js?leger (hors-ligne.js) et ne garde que les versions
// allégées ; un ordinateur ne garde que les complètes : personne ne télécharge les deux. Le build vérifie ces noms.
const VERSIONS = [['modeles/T1_Travailleur.glb', 'modeles/T1_Travailleur_leger.glb'], ['modeles/gaine_hd.glb', 'modeles/gaine.glb']];
const LEGER = new URL(self.location.href).searchParams.has('leger');

// Préfixe propre au simulateur : l'origine (frankyray21.github.io) est partagée avec d'autres sites, dont les caches
// ne sont jamais touchés.
const PREFIXE = 'pieces-3d-simulateur-du-';
const CACHE = `${PREFIXE}v${VERSION}-${EMPREINTE}${LEGER ? '-leger' : ''}`;
const adresse = (chemin) => new URL(chemin, self.location.href).href;
const INUTILES = new Set(VERSIONS.map(([complet, leger]) => (LEGER ? complet : leger)));
const LISTE = new Map(FICHIERS.filter(([chemin]) => !INUTILES.has(chemin)).map(([chemin, empreinte]) => [adresse(chemin), empreinte]));
/** Adresse d'un fichier en deux versions → adresse de l'autre version. */
const AUTRE = new Map(VERSIONS.flatMap(([a, b]) => [[adresse(a), adresse(b)], [adresse(b), adresse(a)]]));
const ATTENTE = 6000; // ms laissées au réseau pour une version que l'appareil n'a pas, quand il a l'autre
const PAGE = adresse('index.html');
const PORTEE = adresse('./');
// Entrée interne du cache : l'empreinte de chaque fichier gardé, relue par la version suivante.
const INVENTAIRE = adresse('inventaire-du-cache.json');
const SIMULTANES = 6;

/**
 * Fichiers des versions précédentes encore bons : { surs : adresse → nom du cache complet qui les garde (inventaire),
 * partiels : noms des caches d'installations interrompues }. Une installation interrompue (page fermée, nouvelle
 * publication pendant le téléchargement) n'est pas perdue : chacun de ses fichiers est repris s'il a la bonne
 * empreinte (vérifiée au contenu). Sans cela, avec des publications rapprochées, une installation un peu longue
 * repartait de zéro à chaque version et l'appareil restait sur une ancienne version.
 */
async function reprenables() {
  const surs = new Map(), partiels = [];
  for (const nom of await caches.keys()) {
    if (!nom.startsWith(PREFIXE) || nom === CACHE) continue;
    try {
      const inventaire = await (await caches.open(nom)).match(INVENTAIRE);
      if (!inventaire) { partiels.push(nom); continue; }
      for (const [url, empreinte] of Object.entries(await inventaire.json())) {
        if (LISTE.get(url) === empreinte) surs.set(url, nom);
      }
    } catch (e) { /* inventaire illisible : ces fichiers seront retéléchargés */ }
  }
  return { surs, partiels };
}

/** Empreinte d'un contenu, calculée comme au build : 12 premiers chiffres hexadécimaux de son SHA-256. */
async function empreinteDe(reponse) {
  const h = new Uint8Array(await crypto.subtle.digest('SHA-256', await reponse.clone().arrayBuffer()));
  return [...h.slice(0, 6)].map((x) => x.toString(16).padStart(2, '0')).join('');
}

/** Met un fichier dans le cache : déjà là (installation reprise), repris d'une version précédente, ou téléchargé. */
async function garder(cache, url, anciens) {
  if (await cache.match(url)) return;
  let r = anciens.surs.has(url) ? await (await caches.open(anciens.surs.get(url))).match(url) : null;
  // installation interrompue d'une version précédente : le fichier n'est repris que si son contenu est le bon
  for (let i = 0; !r && i < anciens.partiels.length; i++) {
    const c = await (await caches.open(anciens.partiels[i])).match(url);
    if (c && await empreinteDe(c) === LISTE.get(url)) r = c;
  }
  if (!r) {
    // no-cache : le serveur confirme la copie du cache HTTP du navigateur (elle n'est pas retéléchargée si elle est
    // à jour), jamais une copie périmée d'une version précédente
    r = await fetch(new Request(url, { cache: 'no-cache' }));
    if (!r.ok) throw new Error(`${url} : ${r.status}`);
    // Juste après une publication, le réseau de diffusion du serveur peut encore rendre l'ancienne version d'un
    // fichier : on le redemande alors à l'origine (adresse marquée de la version, que ses caches n'ont jamais vue),
    // jusqu'à trois fois. Un cache qui mêlerait deux versions ne s'ouvrirait pas sans réseau : sans le bon contenu,
    // l'installation échoue et reprend plus tard (hors-ligne.js).
    for (let essai = 1; await empreinteDe(r) !== LISTE.get(url); essai++) {
      if (essai > 3) throw new Error(`${url} : contenu différent de la version ${VERSION}`);
      await new Promise((ok) => setTimeout(ok, 1500 * essai));
      const u = new URL(url); u.searchParams.set('v', `${VERSION}-${essai}`);
      r = await fetch(new Request(u.href, { cache: 'no-store' }));
      if (!r.ok) throw new Error(`${url} : ${r.status}`);
    }
    // une réponse redirigée ne peut pas servir une navigation : on n'en garde que le contenu (aussi pour une adresse
    // marquée de la version, gardée sous l'adresse normale)
    if (r.redirected || r.url !== url) r = new Response(await r.blob(), { status: r.status, statusText: r.statusText, headers: r.headers });
  }
  await cache.put(url, r);
}

self.addEventListener('install', (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    const anciens = await reprenables();
    const file = [...LISTE.keys()];
    await Promise.all(Array.from({ length: SIMULTANES }, async () => {
      for (let url = file.shift(); url; url = file.shift()) await garder(cache, url, anciens);
    }));
    // l'inventaire est écrit en dernier : il n'existe que pour un cache complet
    await cache.put(INVENTAIRE, new Response(JSON.stringify(Object.fromEntries(LISTE)), { headers: { 'Content-Type': 'application/json' } }));
    // la nouvelle version remplace l'ancienne tout de suite : la page ouverte a déjà chargé son code, elle prendra
    // la nouvelle version à son prochain chargement
    await self.skipWaiting();
  })());
});

self.addEventListener('activate', (e) => {
  e.waitUntil((async () => {
    for (const nom of await caches.keys()) if (nom.startsWith(PREFIXE) && nom !== CACHE) await caches.delete(nom);
    await self.clients.claim();
    // les pages ouvertes affichent « Prêt hors ligne » (ou annoncent la nouvelle version)
    for (const page of await self.clients.matchAll({ type: 'window', includeUncontrolled: true })) page.postMessage({ type: 'du-sim-pret', version: VERSION });
  })());
});

/** Le cache d'abord ; à défaut, le réseau, dont une bonne réponse est gardée pour la prochaine fois (écriture
 *  rattachée à l'événement e : le service worker n'est pas arrêté avant qu'elle soit finie). */
async function servir(e, cle, requete) {
  const cache = await caches.open(CACHE);
  const copie = await cache.match(cle, { ignoreVary: true });
  if (copie) return copie;
  // niveau de qualité changé sans réseau (ou premier passage d'un téléphone équipé avant les versions allégées) : l'autre
  // version du fichier, gardée sur l'appareil, plutôt qu'une galerie sans travailleur ni gaine
  const secours = AUTRE.has(cle) ? await cache.match(AUTRE.get(cle)) : null;
  const r = secours
    ? await Promise.race([fetch(requete).then((x) => (x.ok ? x : null)), new Promise((ok) => setTimeout(ok, ATTENTE, null))]).catch(() => null)
    : await fetch(requete);
  if (!r) return secours;
  if (r.status === 200 && r.type === 'basic') e.waitUntil(cache.put(cle, r.clone()).catch(() => {}));
  return r;
}

self.addEventListener('fetch', (e) => {
  const requete = e.request;
  if (requete.method !== 'GET') return;
  const url = new URL(requete.url);
  if (url.origin !== self.location.origin) return; // aucune adresse externe
  url.hash = '';
  if (requete.mode === 'navigate') {
    // la page du simulateur, quels que soient ses paramètres (?lang=en, ?qualite=mobile…)
    url.search = '';
    if (url.href === PORTEE || url.href === PAGE) e.respondWith(servir(e, PAGE, requete));
    return;
  }
  // tout ce que la page charge est dans la liste ; une autre requête du même site est gardée à son premier passage
  e.respondWith(servir(e, url.href, requete));
});
