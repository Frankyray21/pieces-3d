// Contrôle de l'usage sans réseau de la page Simulation (src/simulation/hors-ligne.js), sans navigateur ni build : le vrai
// module et le vrai service worker du site (src/hors-ligne/service-worker.js) jouent sur un petit site d'essai, avec un
// réseau qu'on coupe, des versions qu'on publie et un cache gardé d'une ouverture à l'autre.
//
//  - appareil neuf préparé : sans réseau, la page, tous ses fichiers et le simulateur DU répondent ;
//  - nouvelle version publiée, page ouverte une fois avec réseau, sans rien toucher : elle se range seule, au complet ;
//  - réseau coupé pendant cette mise à jour, page fermée tout de suite, page et liste de versions différentes
//    (publication en cours) : la version d'avant s'ouvre encore, avec tous ses fichiers ;
//  - appareil préparé par une version du site d'avant ces copies : même chose ;
//  - page gardée sans ses fichiers, ou vieil onglet : secourir() (ou le secours écrit dans la page, beta-k7r2q9/index.html,
//    quand le code n'arrive pas du tout) rouvre une version complète, sans tourner en rond ;
//  - l'accueil ne dit « Prête » ou « s'ouvrent quand même » que si c'est vrai ;
//  - serveur qui répond « Vary: Origin » (la page demande son code avec cet en-tête, fetch() sans) et service worker qui
//    range la même réponse après la page : le code gardé répond quand même à la page, même gardé tel quel par une
//    version d'avant ;
//  - ce qui sert la page sans réseau (service worker) encore en installation, ou installation ratée : jamais « Prête ».
//
// Usage : node scripts/check-hors-ligne-simulation.mjs [racine du dépôt à contrôler]
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { createHash, webcrypto } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import vm from 'node:vm';

const RACINE = resolve(process.argv[2] || join(import.meta.dirname, '..'));
const O = 'https://exemple.test/pieces-3d/', PAGE = `${O}beta-k7r2q9/`;
const DOSSIER = mkdtempSync(join(tmpdir(), 'hors-ligne-simulation-'));
let failed = false;
const verifie = (ok, msg, detail = '') => { console.log(`${ok ? '✓' : '✕'} ${msg}${ok || !detail ? '' : ` : ${detail}`}`); if (!ok) failed = true; };
const SECOURS = readFileSync(join(RACINE, 'beta-k7r2q9/index.html'), 'utf8').match(/<script>([\s\S]*?)<\/script>/)?.[1] || '';
const sha = (t) => createHash('sha256').update(t).digest('hex').slice(0, 12);

// ---------------------------------------------------------------- petit site d'essai, version par version

const TRAVAILLEUR = 'simulateur-du/modeles/T1_Travailleur.glb';
const page = (v) => `<!doctype html><html><head><script type="module" crossorigin src="../assets/simulation-${v}.js"></script><link rel="stylesheet" crossorigin href="../assets/simulation-index-commun.css"></head><body><div id="app"></div></body></html>`;
function version(v, travailleur = 'travailleur') {
  const f = {
    'index.html': `catalogue ${v}`, 'beta-k7r2q9/': page(v), 'beta-k7r2q9/index.html': page(v),
    [`assets/simulation-${v}.js`]: `entrée ${v}`, [`assets/simulation-ecran-${v}.js`]: `écran ${v}`, 'assets/simulation-index-commun.css': 'styles', 'assets/simulation-scene-commun.js': 'scène',
    'beta-k7r2q9/place.glb': 'place', [TRAVAILLEUR]: travailleur, 'simulateur-du/': 'simulateur DU', 'simulateur-du/sw.js': '//', 'sw.js': '//',
  };
  const fichiers = ['./', `../assets/simulation-${v}.js`, `../assets/simulation-ecran-${v}.js`, '../assets/simulation-index-commun.css', '../assets/simulation-scene-commun.js', 'place.glb?v=e1', `../${TRAVAILLEUR}`];
  f['beta-k7r2q9/hors-ligne.json'] = JSON.stringify({ empreinte: 'e1', fichiers, empreintes: { [`../${TRAVAILLEUR}`]: sha(travailleur) } });
  return f;
}
const FICHIERS = (v) => JSON.parse(version(v)['beta-k7r2q9/hors-ligne.json']).fichiers.map((x) => new URL(x, PAGE).href);

// ---------------------------------------------------------------- appareil : réseau, caches, service workers, page

/** Cache du navigateur : une copie marquée « Vary: X » ne répond qu'à une demande qui a le même en-tête X. */
class Cache {
  l = []; // { url, entetes de la demande, r }
  trouver(q, { ignoreVary = false } = {}) {
    const url = new URL(typeof q === 'string' ? q : q.url, PAGE).href.split('#')[0], h = q.headers || new Headers();
    return this.l.filter((x) => x.url === url && (ignoreVary || (x.r.headers.get('vary') || '').split(',').every((k) => !k.trim() || h.get(k.trim()) === x.h.get(k.trim()))));
  }
  async match(q, o) { return this.trouver(q, o)[0]?.r.clone(); }
  async put(q, r) {
    if (r.bodyUsed) throw new TypeError('corps déjà lu');
    const vieux = this.trouver(q);
    this.l = [...this.l.filter((x) => !vieux.includes(x)), { url: new URL(typeof q === 'string' ? q : q.url, PAGE).href.split('#')[0], h: q.headers || new Headers(), r }];
  }
  async delete(q, o) { const vieux = this.trouver(q, o); this.l = this.l.filter((x) => !vieux.includes(x)); return vieux.length > 0; }
  async keys() { return this.l.map((x) => ({ url: x.url, headers: x.h })); }
}
class Demande {
  constructor(u, o = {}) { this.url = new URL(typeof u === 'string' ? u : u.url, PAGE).href; this.mode = o.mode || 'cors'; this.method = 'GET'; this.headers = new Headers(o.headers); }
}

/** `vary` : en-tête Vary du serveur ; `retard` : le service worker finit de ranger une réponse après la page (ms). */
function appareil(site, { vary = 'Accept-Encoding', retard = 0 } = {}) {
  const tous = new Map(), local = new Map(), session = new Map(), enregistrements = new Map();
  const A = { site, coupe: false, bloque: null, telecharges: [], recharges: 0, installation: null }; // installation : ce qui retarde ou fait échouer celle du service worker
  const caches = {
    open: async (n) => { if (!tous.has(n)) tous.set(n, new Cache()); return tous.get(n); },
    keys: async () => [...tous.keys()], delete: async (n) => tous.delete(n),
  };
  const reseau = async (q) => {
    const chemin = new URL(typeof q === 'string' ? q : q.url, PAGE).pathname.replace('/pieces-3d/', '');
    if (A.coupe || A.bloque?.(chemin)) throw new TypeError('Failed to fetch');
    A.telecharges.push(chemin);
    return chemin in A.site ? new Response(A.site[chemin], { headers: { Vary: vary } }) : new Response('404', { status: 404 });
  };
  // service worker du site : le vrai fichier, avec une petite liste
  async function installerSite() {
    await A.installation?.();
    const ec = {}, moi = { location: { href: `${O}sw.js` }, addEventListener: (t, f) => { ec[t] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {}, matchAll: async () => [] } };
    const source = readFileSync(join(RACINE, 'src/hors-ligne/service-worker.js'), 'utf8')
      .replace('__VERSION_SW__', '"1"').replace('__EMPREINTE_SW__', '"x"').replace('__FICHIERS_SW__', JSON.stringify([['index.html', sha(A.site['index.html'])]]));
    const lents = !retard ? caches : { ...caches, open: async (n) => { // rangements tardifs
      const c = await caches.open(n);
      return { match: (...a) => c.match(...a), keys: () => c.keys(), delete: (...a) => c.delete(...a), put: async (q, r) => { await new Promise((ok) => { setTimeout(ok, retard); }); return c.put(q, r); } };
    } };
    vm.runInNewContext(source, { self: moi, caches: lents, fetch: reseau, Request: Demande, Response, URL, Map, Object, JSON, Promise, Array, Uint8Array, setTimeout, console, crypto: webcrypto });
    for (const t of ['install', 'activate']) { let p; ec[t]({ waitUntil: (x) => { p = x; } }); await p; }
    return ec;
  }
  const enregistrer = async (u, { scope }) => {
    if (!enregistrements.has(scope)) {
      const reg = { scope, active: null, installing: null }, ecouteurs = [];
      const sw = { state: 'installing', addEventListener: (_, f) => ecouteurs.push(f) };
      reg.installing = sw;
      enregistrements.set(scope, reg);
      (scope === O ? installerSite() : reseau(u)).then((ec) => { reg.fetch = ec.fetch; reg.active = sw; reg.installing = null; sw.state = 'activated'; }, () => { enregistrements.delete(scope); sw.state = 'redundant'; })
        .then(() => ecouteurs.forEach((f) => f()));
    }
    return enregistrements.get(scope);
  };
  const demander = async (q, o) => {
    const req = new Demande(q, o), sw = enregistrements.get(O);
    let p = null;
    if (sw?.active) sw.fetch({ request: req, respondWith: (x) => { p = x; } });
    return p || reseau(req);
  };
  /** Code et styles, comme la page les demande (type=module, crossorigin) : avec l'en-tête Origin. */
  const code_ = (u) => demander(u, /\.(js|css)$/.test(u) ? { headers: { Origin: new URL(O).origin } } : {});
  let n = 0;
  /** Ouvre la page comme un navigateur : la page (service worker ou réseau), son code, puis le module. `fermee` : fermée avant que le code parte. */
  A.ouvrir = async ({ fermee = false } = {}) => {
    const r = await demander(PAGE, { mode: 'navigate' }), html = await r.text();
    const code = html.match(/src="([^"]+)"/)[1];
    await new Promise((ok) => { setTimeout(ok, 0); });
    if (fermee) return null;
    const session_ = { getItem: (k) => session.get(k) ?? null, setItem: (k, v) => session.set(k, v) };
    if (!(await code_(new URL(code, PAGE).href).catch(() => null))?.ok) { // code absent : le secours écrit dans la page
      const etat = {}; let erreur = null;
      vm.runInNewContext(SECOURS, {
        addEventListener: (_, f) => { erreur = f; }, window: {}, document: { getElementById: () => ({ set innerHTML(t) { etat.txt = t; } }) }, caches, sessionStorage: session_, Date, Promise, Number, String,
        location: { href: PAGE, reload: () => { A.recharges++; etat.recharge = true; } },
      });
      erreur?.({ target: { tagName: 'SCRIPT' } });
      await new Promise((ok) => { setTimeout(ok, 50); });
      return { code, etat, v: '(page vide)' };
    }
    const etat = {}, bouton = { addEventListener: (_, f) => { etat.clic = f; } };
    const parts = { '#hlEtat': { setAttribute() {}, set textContent(t) { etat.txt = t; } }, '#hlBouton': bouton, '.sm-hl-jauge': {}, '#hlJauge': { style: {} } };
    const g = {
      caches, fetch: demander, crypto: webcrypto,
      location: { href: PAGE, hash: '', reload: () => { A.recharges++; etat.recharge = true; } },
      navigator: { get onLine() { return !A.coupe; }, serviceWorker: { register: enregistrer, getRegistration: async (u) => enregistrements.get(u) || enregistrements.get(O) } },
      localStorage: { getItem: (k) => local.get(k) ?? null, setItem: (k, v) => local.set(k, v) },
      sessionStorage: session_,
      document: { querySelector: (s) => (s.startsWith('script') ? { getAttribute: () => code } : s === '.sm-accueil' ? {} : null) },
      addEventListener() {},
    };
    for (const [k, v] of Object.entries({ ...g, window: g })) Object.defineProperty(globalThis, k, { value: v, configurable: true, writable: true });
    const f = join(DOSSIER, `page-${++n}.mjs`);
    writeFileSync(f, readFileSync(join(RACINE, 'src/simulation/hors-ligne.js'), 'utf8').replaceAll('import.meta.env.PROD', 'true'));
    const mod = await import(pathToFileURL(f).href);
    const depart = mod.entretenir({ depart: true });
    mod.blocHorsLigne({ querySelector: (s) => parts[s], classList: { toggle: (_, on) => { etat.pret = on; } } });
    await depart;
    const attendre = async () => { await mod.entretenir(); };
    return { code, mod, etat, attendre, preparer: async () => { etat.clic(); await mod.entretenir(); await mod.entretenir(); }, get v() { return code.match(/simulation-(\w+)\.js/)[1]; } };
  };
  /** Sans réseau, tous les fichiers de cette version répondent-ils ? */
  A.manquent = async (v) => { const non = []; for (const u of FICHIERS(v)) if (!(await code_(u).catch(() => null))?.ok) non.push(u.replace(O, '')); return non; };
  A.gardes = async () => (await (await caches.open('pieces-3d-catalogue-consultes')).keys()).map((q) => q.url.replace(O, ''));
  A.duPret = () => !!enregistrements.get(`${O}simulateur-du/`)?.active;
  A.ancien = async (v) => { // préparation d'avant : la page sous deux clés, les fichiers, l'empreinte ; aucune copie de secours
    await enregistrer(`${O}sw.js`, { scope: O });
    while (!enregistrements.get(O).active) await new Promise((ok) => { setTimeout(ok, 5); });
    const c = await caches.open('pieces-3d-catalogue-consultes');
    for (const u of FICHIERS(v)) await c.put(new Demande(u), await reseau(u));
    await c.put(`${PAGE}index.html`, await reseau(PAGE));
    local.set('sim-hors-ligne', sha(A.site['beta-k7r2q9/hors-ligne.json']));
  };
  A.oublierSecours = () => session.clear();
  return A;
}
/** Sans réseau : la page s'ouvre sur la version v, avec tous ses fichiers, après un rechargement de secours au plus. */
async function sousTerre(A, v, nom) {
  A.coupe = true;
  let p = await A.ouvrir();
  if (p.etat?.recharge) p = await A.ouvrir();
  const manque = await A.manquent(v);
  verifie(p.v === v && !p.etat.recharge && !manque.length, `${nom} : sans réseau, la version ${v} s'ouvre avec tous ses fichiers`, `ouverte ${p.code}, manquent ${manque.join(', ') || 'rien'}`);
  verifie(/quand même/.test(p.etat?.txt || '') && p.etat.pret, `${nom} : l'accueil dit que les simulations s'ouvrent`, p.etat?.txt);
  A.coupe = false; A.oublierSecours();
  return p;
}

// ---------------------------------------------------------------- scénarios

{
  const A = appareil(version('v1'));
  let p = await A.ouvrir();
  verifie(/prépare l'appareil/.test(p.etat.txt) && !p.etat.pret && A.telecharges.length < 5, 'appareil neuf : rien n\'est téléchargé sans demande', `${p.etat.txt} ${A.telecharges.length}`);
  await p.preparer();
  verifie(/^Prête/.test(p.etat.txt) && p.etat.pret && A.duPret(), 'appareil neuf : « Prête », simulateur DU compris', p.etat.txt);
  await sousTerre(A, 'v1', 'appareil neuf préparé');
  // nouvelle version : une visite avec réseau suffit
  A.site = version('v2'); A.telecharges.length = 0;
  p = await A.ouvrir();
  verifie(/^Prête/.test(p.etat.txt), 'nouvelle version : la page se remet prête toute seule', p.etat.txt);
  verifie(!A.telecharges.some((f) => /commun|place|Travailleur/.test(f)), 'nouvelle version : seuls les fichiers changés sont téléchargés', A.telecharges.join(', '));
  await sousTerre(A, 'v2', 'nouvelle version');
  // versions suivantes : les vieux fichiers s'en vont, sauf ceux de la version d'avant
  A.site = version('v3', 'travailleur changé'); await A.ouvrir();
  A.site = version('v4', 'travailleur changé'); await A.ouvrir();
  const gardes = await A.gardes();
  verifie(gardes.some((f) => /ecran-v3/.test(f)) && !gardes.some((f) => /ecran-v[12]\b/.test(f)), 'vieilles versions : leurs fichiers s\'en vont', gardes.join(', '));
  await sousTerre(A, 'v4', 'quatrième version');
}
{
  const A = appareil(version('v1'));
  await (await A.ouvrir()).preparer();
  A.site = version('v2');
  await A.ouvrir({ fermee: true });
  await sousTerre(A, 'v1', 'page de la nouvelle version fermée aussitôt');
  A.bloque = (f) => /ecran-v2/.test(f);
  let p = await A.ouvrir();
  verifie(/version d'avant s'ouvre encore/.test(p.etat.txt) && !p.etat.pret, 'mise à jour incomplète : l\'accueil le dit', p.etat.txt);
  await sousTerre(A, 'v1', 'mise à jour coupée en route');
  A.bloque = null;
  A.site = { ...version('v2'), 'beta-k7r2q9/': page('v1') };
  p = await A.ouvrir();
  verifie(/vient d'être mis à jour/.test(p.etat.txt), 'publication en cours (page d\'avant, liste nouvelle) : l\'accueil le dit', p.etat.txt);
  await sousTerre(A, 'v1', 'publication en cours');
  A.site = version('v2');
  await A.ouvrir();
  await sousTerre(A, 'v2', 'mise à jour reprise à la visite suivante');
}
{
  const A = appareil(version('v1'));
  await A.ancien('v1');
  A.site = version('v2');
  A.bloque = (f) => /ecran-v2/.test(f);
  await A.ouvrir();
  A.bloque = null; A.coupe = true;
  const p = await A.ouvrir();
  verifie(p.v === 'v1' && !(await A.manquent('v1')).length, 'préparé par une ancienne version du site, mise à jour coupée : la version d\'avant s\'ouvre', p.code);
  A.coupe = false; A.oublierSecours();
  await A.ouvrir();
  await sousTerre(A, 'v2', 'préparé par une ancienne version du site');
}
{
  const A = appareil(version('v1'));
  const vieux = await A.ouvrir();
  await vieux.preparer();
  A.site = version('v2');
  verifie(await vieux.mod.secourir() && A.recharges === 1, 'vieil onglet après une publication : la page se recharge');
  verifie(!await vieux.mod.secourir() && A.recharges === 1, 'secours : une seule fois, jamais en boucle');
  const p = await A.ouvrir();
  A.oublierSecours();
  verifie(!await p.mod.secourir(), 'page à jour, fichier en panne : pas de rechargement');
}

{ // serveur « Vary: Origin », service worker qui range après la page : appareil neuf, puis préparé par une version d'avant
  const A = appareil(version('v1'), { vary: 'Accept-Encoding, Origin', retard: 4 });
  await (await A.ouvrir()).preparer();
  await sousTerre(A, 'v1', 'Vary: Origin, appareil neuf préparé');
  A.site = version('v2');
  await A.ouvrir();
  await sousTerre(A, 'v2', 'Vary: Origin, nouvelle version');
  const B = appareil(version('v1'), { vary: 'Accept-Encoding, Origin', retard: 4 });
  await B.ancien('v1');
  B.site = version('v2');
  await B.ouvrir();
  await sousTerre(B, 'v2', 'Vary: Origin, préparé par une ancienne version du site');
  // code gardé avec son « Vary: Origin » par une version d'avant, et plus jamais de réseau depuis : le service worker le ressert
  const C = appareil(version('v1'), { vary: 'Accept-Encoding, Origin' });
  await C.ancien('v1');
  C.coupe = true;
  const manque = await C.manquent('v1');
  verifie(!manque.length, 'Vary: Origin, copies d\'une ancienne version : sans réseau, le service worker répond à la page', `manquent ${manque.join(', ')}`);
}

{ // la mise en place (service worker) prend du temps, ou échoue, alors que tous les fichiers sont là
  const A = appareil(version('v1'));
  let finir; A.installation = () => new Promise((ok) => { finir = ok; });
  const p = await A.ouvrir();
  p.etat.clic();
  while (!/mise en place/.test(p.etat.txt)) await new Promise((ok) => { setTimeout(ok, 5); });
  await new Promise((ok) => { setTimeout(ok, 60); });
  verifie(/^Dernière étape : mise en place\. Garde cette page ouverte/.test(p.etat.txt) && !p.etat.pret, 'service worker en installation : l\'accueil dit d\'attendre, pas « Prête »', p.etat.txt);
  finir(); await p.attendre();
  verifie(/^Prête/.test(p.etat.txt) && p.etat.pret, 'service worker en marche : « Prête »', p.etat.txt);
  await sousTerre(A, 'v1', 'mise en place lente');
  const B = appareil(version('v1'));
  B.installation = async () => { throw new Error('installation coupée'); };
  const q = await B.ouvrir();
  await q.preparer();
  verifie(/mise en place n'a pas pu se terminer/.test(q.etat.txt) && !q.etat.pret, 'installation ratée : l\'accueil dit de réessayer, pas « Prête »', q.etat.txt);
  B.installation = null;
  await q.preparer();
  verifie(/^Prête/.test(q.etat.txt), 'installation ratée, puis « Réessayer » : « Prête »', q.etat.txt);
  await sousTerre(B, 'v1', 'installation reprise');
}

rmSync(DOSSIER, { recursive: true, force: true });
console.log(failed ? '\nÉCHEC' : '\nTout est bon.');
process.exit(failed ? 1 : 0);
