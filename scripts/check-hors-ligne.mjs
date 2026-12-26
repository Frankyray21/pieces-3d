// Contrôle de l'usage sans réseau du catalogue, sans navigateur : le service worker (src/hors-ligne/service-worker.js)
// et les manuels gardés (src/hors-ligne/manuels.js) sont joués avec un réseau et des caches imités ; puis, si le site
// est construit (dist/), les fichiers que la liste annonce sont comparés à ceux qui y sont.
//
// Usage : node scripts/check-hors-ligne.mjs [dossier du site construit, dist/ par défaut]
import { execFileSync } from 'node:child_process';
import { createHash, webcrypto } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import vm from 'node:vm';
import { gzipSync } from 'node:zlib';

const RACINE = resolve(import.meta.dirname, '..');
const MAX_DEPART = 2.5e6; // code chargé à l'ouverture de la page, compressé (octets)
const APPLI = process.argv.includes('--appli'); // relancé par lui-même : mêmes manuels, dans l'application Android
const DIST = resolve(process.argv.slice(2).find((a) => !a.startsWith('--')) || join(RACINE, 'dist'));
const SITE = 'https://frankyray21.github.io/pieces-3d/';
const BASE = APPLI ? 'https://localhost/' : SITE;
let failed = false;
const verifie = (ok, msg) => { console.log(`${ok ? '✓' : '✕'} ${msg}`); if (!ok) failed = true; };
const empreinte = (x) => createHash('sha256').update(x).digest('hex').slice(0, 12);

// ------------------------------------------------------------------ réseau et caches imités
const reseau = { publies: new Map(), coupe: false, delai: 0, demandes: [], apres: null };
const publier = (chemin, corps, type = 'image/webp') => reseau.publies.set(new URL(chemin, SITE).href, { corps, type });
async function fetchImite(req, { signal } = {}) {
  const url = new URL(typeof req === 'string' ? req : req.url, BASE).href;
  reseau.demandes.push(url);
  reseau.apres?.(reseau.demandes.length);
  await new Promise((ok) => { setTimeout(ok, reseau.delai); });
  signal?.throwIfAborted();
  if (reseau.coupe) throw new TypeError('Failed to fetch');
  const f = reseau.publies.get(url.split(/[?#]/)[0]);
  return f ? new Response(f.corps, { headers: { 'Content-Type': f.type } }) : new Response('absent', { status: 404 });
}
class CacheImite {
  m = new Map();
  cle = (r) => new URL(typeof r === 'string' ? r : r.url, BASE).href.split('#')[0];
  async match(r) { return this.m.get(this.cle(r))?.clone(); }
  async put(r, rep) { this.m.set(this.cle(r), new Response(await rep.arrayBuffer(), { status: rep.status, headers: rep.headers })); }
  async delete(r) { return this.m.delete(this.cle(r)); }
}
const lesCaches = new Map();
const caches = {
  open: async (n) => { if (!lesCaches.has(n)) lesCaches.set(n, new CacheImite()); return lesCaches.get(n); },
  keys: async () => [...lesCaches.keys()],
  delete: async (n) => lesCaches.delete(n),
};

/** Une version publiée du service worker, en marche : { evenement(type), demander(chemin), messages }. */
function serviceWorker(version, fichiers) {
  const ecoute = {}, messages = [];
  const page = { url: BASE, postMessage: (d) => messages.push(d), navigate: async () => {} };
  const self = {
    location: { href: `${SITE}sw.js` }, skipWaiting: async () => {}, addEventListener: (t, fn) => { ecoute[t] = fn; },
    clients: { claim: async () => {}, matchAll: async () => [page] },
  };
  const source = readFileSync(join(RACINE, 'src/hors-ligne/service-worker.js'), 'utf8')
    .replace('__VERSION_SW__', JSON.stringify(String(version))).replace('__EMPREINTE_SW__', JSON.stringify(empreinte(JSON.stringify(fichiers))))
    .replace('__FICHIERS_SW__', JSON.stringify(fichiers)).replace('const ATTENTE = 4000;', 'const ATTENTE = 40;');
  vm.runInNewContext(source, { self, caches, fetch: fetchImite, crypto: webcrypto, Response, Request, Headers, URL, setTimeout, Map, Set, Uint8Array, Promise, JSON, Date, Object });
  return {
    messages,
    evenement: async (type) => { const attendus = []; ecoute[type]({ waitUntil: (p) => attendus.push(p) }); await Promise.all(attendus); },
    /** Texte rendu à la page, « laissé au réseau » si le service worker ne s'en occupe pas, « échec » sans réponse. */
    demander: async (chemin) => {
      let reponse = null;
      const attendus = [];
      ecoute.fetch({ request: new Request(new URL(chemin, SITE).href), respondWith: (p) => { reponse = p; }, waitUntil: (p) => attendus.push(p) });
      if (!reponse) return 'laissé au réseau';
      const texte = await reponse.then((r) => r.text(), () => 'échec');
      await Promise.all(attendus);
      return texte;
    },
  };
}
const PAGES = ['P001', 'P002', 'P003', 'P004', 'P005', 'P006', 'P007', 'P008', 'P009', 'P010', 'P011', 'P012'];
/** Publie une version : page, données, pages du manuel (corps par page) ; retourne son service worker. */
function version(n, { corrigees = {}, texture }) {
  const corps = Object.fromEntries(PAGES.map((p) => [p, corrigees[p] || `page ${p}`]));
  for (const [p, c] of Object.entries(corps)) publier(`equipment/m1/pages/${p}.webp`, c);
  publier('equipment/m1/textures/cle.webp', texture);
  publier('equipment/m1/data.json', '{"n":1}', 'application/json');
  publier('index.html', `accueil ${n}`, 'text/html');
  const manuels = JSON.stringify({ machines: { m1: { pages: PAGES.length, octets: 1200, dossiers: { pages: PAGES.map((p) => `${p}.webp:${empreinte(corps[p]).slice(0, 8)}`).join(' ') } } } });
  publier('manuels.json', manuels, 'application/json');
  const liste = ['index.html', 'equipment/m1/data.json', 'manuels.json'].map((p) => [p, empreinte(reseau.publies.get(SITE + p).corps)]);
  return serviceWorker(n, liste);
}
const demandesDepuis = (n, motif) => reseau.demandes.slice(n).filter((u) => motif.test(u)).length;

Object.assign(globalThis, {
  window: APPLI ? { Capacitor: {} } : {}, caches, fetch: fetchImite, HTMLImageElement: class { dataset = {}; addEventListener() {} },
  document: { baseURI: BASE, addEventListener: (t, fn) => { globalThis.auSecours = fn; } },
});
Object.defineProperty(globalThis, 'navigator', { value: { onLine: true, serviceWorker: {} }, configurable: true });
const { etatManuel, garderManuel, retirerManuel, secourir } = await import('../src/hors-ligne/manuels.js');

if (APPLI) {
  // -------------------------------------------------------------- application Android
  version(1, { texture: 'clé' });
  reseau.publies.set(`${BASE}manuels.json`, reseau.publies.get(`${SITE}manuels.json`)); // embarqué dans l'app
  secourir();
  const image = async (chemin) => { const img = new HTMLImageElement(); img.src = BASE + chemin; await globalThis.auSecours({ target: img, stopImmediatePropagation() {} }); return img.src; };
  verifie(await image('equipment/m1/pages/P003.webp') === `${SITE}equipment/m1/pages/P003.webp`, 'application : une page qui n\'y est pas est demandée au site');
  await garderManuel('m1');
  reseau.coupe = true;
  const gardee = await image('equipment/m1/pages/P003.webp');
  verifie((await etatManuel('m1')).garde && gardee.startsWith('blob:'), 'application : manuel gardé, puis réseau coupé : la page vient de l\'appareil');
} else {
  // -------------------------------------------------------------- service worker
  let sw = version(1, { texture: 'clé rouillée' });
  await sw.evenement('install');
  const progres = sw.messages.filter((m) => m.type === 'catalogue-progres');
  verifie(progres.at(-1)?.faits === 3 && progres.at(-1)?.total === 3, 'installation : l\'avancement est dit aux pages ouvertes, jusqu\'au bout');
  await sw.evenement('activate');
  verifie(sw.messages.at(-1)?.type === 'catalogue-pret', 'installation finie : « prêt »');
  await sw.demander('equipment/m1/textures/cle.webp');
  await sw.demander('equipment/m1/pages/P001.webp');
  await sw.demander('equipment/m1/pages/P002.webp');
  reseau.coupe = true;
  verifie(await sw.demander('equipment/m1/pages/P001.webp') === 'page P001', 'sans réseau : une page déjà lue s\'affiche');
  verifie(await sw.demander('equipment/m1/pages/P009.webp') === 'échec', 'sans réseau : une page jamais lue manque (la visionneuse affiche son message)');
  reseau.coupe = false;

  // Une image et une page corrigées sont publiées.
  sw = version(2, { texture: 'clé propre', corrigees: { P002: 'page P002 corrigée' } });
  await sw.evenement('install');
  await sw.evenement('activate');
  reseau.coupe = true;
  verifie(await sw.demander('equipment/m1/textures/cle.webp') === 'clé rouillée', 'mise à jour, sans réseau : la dernière copie reste servie');
  reseau.coupe = false;
  let n = reseau.demandes.length;
  verifie(await sw.demander('equipment/m1/textures/cle.webp') === 'clé propre', 'mise à jour, avec du réseau : l\'image corrigée remplace l\'ancienne');
  verifie(await sw.demander('equipment/m1/pages/P002.webp') === 'page P002 corrigée', 'mise à jour, avec du réseau : la page corrigée remplace l\'ancienne');
  verifie(await sw.demander('equipment/m1/pages/P001.webp') === 'page P001' && !demandesDepuis(n, /P001/), 'page inchangée : servie sans la redemander');
  n = reseau.demandes.length;
  await sw.demander('equipment/m1/textures/cle.webp');
  verifie(!demandesDepuis(n, /cle/), 'image à jour : redemandée une fois par version, pas à chaque affichage');
  sw = version(3, { texture: 'clé 3', corrigees: { P002: 'page P002 corrigée' } });
  await sw.evenement('install');
  await sw.evenement('activate');
  reseau.delai = 400;
  verifie(await sw.demander('equipment/m1/textures/cle.webp') === 'clé propre', 'réseau très lent : la copie gardée est montrée sans attendre');
  reseau.delai = 0;

  // -------------------------------------------------------------- ce que l'accueil annonce (enregistrer.js)
  {
    const inscription = Object.assign(new EventTarget(), { installing: null, active: null, update: async () => {} });
    const serveur = Object.assign(new EventTarget(), {
      controller: null,
      register: async () => { inscription.installing = Object.assign(new EventTarget(), { state: 'installing' }); return inscription; },
    });
    Object.defineProperty(globalThis, 'navigator', { value: { onLine: true, serviceWorker: serveur }, configurable: true });
    window.addEventListener = () => {};
    Object.assign(document, { getElementById: () => null, createElement: () => ({}) });
    const source = readFileSync(join(RACINE, 'src/hors-ligne/enregistrer.js'), 'utf8').replace('import.meta.env.PROD', 'true');
    const page = await import(`data:text/javascript,${encodeURIComponent(source)}`);
    const tour = () => new Promise((ok) => { setTimeout(ok, 5); });
    const recoit = (data) => serveur.dispatchEvent(Object.assign(new Event('message'), { data }));
    let dit = null;
    page.suivre((x) => { dit = { ...x }; });
    page.horsLigne({ toast() {} });
    await tour();
    recoit({ type: 'catalogue-progres', faits: 5, total: 118 });
    verifie(dit.phase === 'preparation' && dit.faits === 5, 'accueil : préparation, avec son avancement');
    const w = inscription.installing;
    Object.assign(w, { state: 'redundant' }).dispatchEvent(new Event('statechange'));
    recoit({ type: 'catalogue-progres', faits: 117, total: 118 });
    verifie(dit.phase === 'echec', 'accueil : téléchargement arrêté, dit même si d\'autres fichiers arrivent encore');
    page.reessayer();
    await tour();
    recoit({ type: 'catalogue-progres', faits: 117, total: 118 });
    verifie(dit.phase === 'preparation' && dit.faits === 117, 'accueil : « Réessayer » reprend la préparation');
    recoit({ type: 'catalogue-pret' });
    recoit({ type: 'catalogue-progres', faits: 3, total: 118 });
    verifie(dit.phase === 'pret', 'accueil : prêt, et une version plus récente qui s\'installe n\'y change rien');
  }

  // -------------------------------------------------------------- manuels gardés
  let e = await etatManuel('m1');
  verifie(e.total === 12 && !e.garde && !e.vieux, `manuel : ${e.total} pages annoncées, pas encore gardé`);
  reseau.coupe = false;
  const depart = reseau.demandes.length;
  reseau.apres = (k) => { if (k > depart + 5) reseau.coupe = true; }; // le réseau se coupe en route
  await garderManuel('m1');
  reseau.apres = null;
  e = await etatManuel('m1');
  verifie(e.erreur === 'reseau' && e.faits > 0 && !e.garde && !e.actif, `coupure en route : arrêté à ${e.faits} pages, et le dit`);
  const recues = e.faits;
  reseau.coupe = false;
  n = reseau.demandes.length;
  await garderManuel('m1');
  e = await etatManuel('m1');
  verifie(e.garde && demandesDepuis(n, /pages/) === 12 - recues, `reprise : les ${12 - recues} pages manquantes seulement, puis « gardé »`);
  reseau.coupe = true;
  const lues = await Promise.all(PAGES.map((p) => sw.demander(`equipment/m1/pages/${p}.webp`)));
  verifie(lues.every((t, i) => t.startsWith(`page ${PAGES[i]}`)), 'réseau coupé : toutes les pages du manuel gardé s\'ouvrent');
  reseau.coupe = false;
  verifie(await sw.demander('equipment/m1/pages/P001.webp?garde=x') === 'laissé au réseau', 'page téléchargée pour être gardée : le service worker n\'y touche pas');
  await retirerManuel('m1');
  reseau.coupe = true;
  verifie(!(await etatManuel('m1')).faits && await sw.demander('equipment/m1/pages/P005.webp') === 'échec', 'manuel retiré : la place est rendue');
  process.stdout.write(execFileSync(process.execPath, [import.meta.filename, '--appli'], { encoding: 'utf8' }));

  // -------------------------------------------------------------- site construit
  if (!existsSync(join(DIST, 'sw.js'))) console.log(`  ${DIST} n'est pas construit : liste des fichiers non contrôlée (npm run build).`);
  else {
    const src = readFileSync(join(DIST, 'sw.js'), 'utf8');
    const liste = [...src.matchAll(/^\s*\["([^"]+)",\s*"([0-9a-f]+)"\],?$/gm)].map((m) => [m[1], m[2]]);
    const noms = new Set(liste.map(([p]) => p));
    const mauvais = liste.filter(([p, emp]) => !existsSync(join(DIST, p)) || empreinte(readFileSync(join(DIST, p))) !== emp).map(([p]) => p);
    verifie(liste.length > 50 && !mauvais.length, `liste gardée d'office : ${liste.length} fichiers, tous présents et à la bonne empreinte${mauvais.length ? ` ; en faute : ${mauvais.slice(0, 5).join(', ')}` : ''}`);
    // Code de la page, d'un morceau à l'autre : celui du départ reste léger (les modèles 3D viennent à l'ouverture de leur
    // machine), et chaque morceau que la page peut demander est gardé.
    const entree = readFileSync(join(DIST, 'index.html'), 'utf8').match(/src="\.\/(assets\/index-[\w-]+\.js)"/)?.[1];
    const depart = new Set(), code = new Set();
    const suivre = (nom, tout) => {
      const vus = tout ? code : depart;
      if (vus.has(nom)) return;
      vus.add(nom);
      const js = existsSync(join(DIST, nom)) ? readFileSync(join(DIST, nom), 'utf8') : '';
      for (const [, f] of js.matchAll(/(?:\bfrom|\bimport)\s*["']\.\/([\w.~-]+\.js)["']/g)) suivre(`assets/${f}`, tout);
      if (tout) for (const [, f] of js.matchAll(/\bimport\(\s*["'`]\.\/([\w.~-]+\.js)["'`]\s*\)/g)) suivre(`assets/${f}`, tout);
    };
    suivre(entree, false);
    suivre(entree, true);
    const compresse = [...depart].reduce((s, p) => s + gzipSync(readFileSync(join(DIST, p))).length, 0);
    verifie(compresse < MAX_DEPART, `code du départ : ${(compresse / 1e6).toFixed(2)} Mo compressés en ${depart.size} fichier${depart.size > 1 ? 's' : ''} (${MAX_DEPART / 1e6} Mo au plus)`);
    const nonGardes = [...code].filter((p) => !noms.has(p));
    const demandes = code.size - depart.size;
    verifie(demandes > 60 && !nonGardes.length, `code des modèles : ${demandes} fichiers demandés à l'ouverture d'une machine ou d'un outil, tous gardés d'office${nonGardes.length ? ` ; sauf ${nonGardes.slice(0, 5).join(', ')}` : ''}`);
    const { machines } = JSON.parse(readFileSync(join(DIST, 'manuels.json'), 'utf8'));
    let absents = 0, total = 0;
    for (const [id, m] of Object.entries(machines)) {
      for (const [d, fichiers] of Object.entries(m.dossiers)) {
        for (const f of fichiers.split(' ')) {
          const [nom, emp] = f.split(':');
          const chemin = join(DIST, 'equipment', id, d, nom);
          total++;
          if (!existsSync(chemin) || empreinte(readFileSync(chemin)).slice(0, 8) !== emp) absents++;
        }
      }
    }
    verifie(!absents, `manuels à garder : ${Object.keys(machines).length} machines, ${total} fichiers, tous publiés${absents ? ` ; ${absents} en faute` : ''}`);
    // La promesse de l'accueil : tous les équipements s'ouvrent sous terre (données, outils déclarés, image de la recherche).
    // Leurs pages sont gardées d'office (feuilles imprimées : elles sont l'objet) ou proposées à garder.
    const { equipment } = JSON.parse(readFileSync(join(DIST, 'equipment', 'index.json'), 'utf8'));
    const requis = (e) => [`${e.id}/data.json`, ...(e.extras || []).map((x) => `${x.includes('/') ? x : `${e.id}/${x}`}.json`)].map((p) => `equipment/${p}`);
    const fermes = equipment.filter((e) => !requis(e).every((p) => noms.has(p)) || ![e.thumbnail, `equipment/${e.id}/vitrine.webp`].some((p) => noms.has(p))).map((e) => e.id);
    verifie(!fermes.length, `sans réseau : les ${equipment.length} équipements de la liste s'ouvrent${fermes.length ? ` ; sauf ${fermes.join(', ')}` : ''}`);
    const pagesDe = (e) => (existsSync(join(DIST, 'equipment', e.id, 'pages')) ? readdirSync(join(DIST, 'equipment', e.id, 'pages')).filter((f) => /\.(webp|jpg)$/.test(f)) : []);
    const sansPages = equipment.filter((e) => !machines[e.id] && !pagesDe(e).every((f) => noms.has(`equipment/${e.id}/pages/${f}`))).map((e) => e.id);
    verifie(!sansPages.length, `pages de chaque équipement : sur l'appareil, ou proposées à garder${sansPages.length ? ` ; sauf ${sansPages.join(', ')}` : ''}`);
    // Images citées par les pages « Prise en main » : gardées d'office (l'exercice des voyants se fait sans réseau).
    for (const id of readdirSync(join(DIST, 'equipment')).filter((x) => existsSync(join(DIST, 'equipment', x, 'prise-en-main')))) {
      const images = readdirSync(join(DIST, 'equipment', id, 'prise-en-main')).map((f) => `equipment/${id}/prise-en-main/${f}`);
      verifie(images.every((p) => noms.has(p)), `${id} : les ${images.length} images de la prise en main sont gardées d'office`);
    }
    const poids = liste.reduce((s, [p]) => s + readFileSync(join(DIST, p)).length, 0);
    console.log(`  Téléchargé d'office : ${(poids / 1e6).toFixed(1)} Mo ; manuels sur demande : ${(Object.values(machines).reduce((s, m) => s + m.octets, 0) / 1e6).toFixed(0)} Mo.`);
  }
}
process.exit(failed ? 1 : 0);
