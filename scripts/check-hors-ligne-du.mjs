// Contrôle de l'usage hors ligne du simulateur DU, sans navigateur : le service worker écrit au build
// (dist/simulateur-du/sw.js) est joué avec un cache et un réseau simulés, sur les vrais fichiers de dist/.
//   - ordinateur (sw.js) : fichiers complets, jamais les allégés ; téléphone et tablette (sw.js?leger) : l'inverse ;
//   - première ouverture au téléphone : sous MAX_TELEPHONE, tout compris ;
//   - appareil équipé avant les versions allégées, ou niveau de qualité changé sans réseau : l'autre version du fichier est
//     rendue (la galerie garde son travailleur et sa gaine), et rien de ce que la page demande ne manque ;
//   - passage d'une version à l'autre : seuls les fichiers qui manquent sont téléchargés, un seul cache reste ;
//   - page ouverte depuis le catalogue, première préparation coupée (réseau perdu) : elle reprend au retour du réseau
//     (hors-ligne.js, joué avec un navigateur simulé).
// Usage : npm run build && node scripts/check-hors-ligne-du.mjs [dossier du build, dist par défaut]
import { readFileSync, existsSync } from 'node:fs';
import { registerHooks } from 'node:module';
import { resolve } from 'node:path';
import vm from 'node:vm';

const DIST = resolve(import.meta.dirname, '..', process.argv[2] || 'dist');
const SITE = 'https://exemple.test/site/', BASE = `${SITE}simulateur-du/`;
const MAX_TELEPHONE = 9e6;
const code = readFileSync(resolve(DIST, 'simulateur-du/sw.js'), 'utf8');
let echecs = 0;
const verifier = (ok, texte) => { if (!ok) echecs++; console.log(`${ok ? 'ok ' : 'ÉCHEC'} ${texte}`); };

/** Appareil : ses caches, gardés d'un service worker à l'autre, et son réseau (en ligne ou non). */
function appareil() {
  const caches_ = new Map(), A = { enLigne: true, telecharges: [] };
  const cle = (x) => (typeof x === 'string' ? x : x.url);
  const ouvrir = (nom) => {
    if (!caches_.has(nom)) caches_.set(nom, new Map());
    const m = caches_.get(nom);
    return { match: async (x) => m.get(cle(x))?.clone(), put: async (x, r) => { m.set(cle(x), r); } };
  };
  const caches = { open: async (nom) => ouvrir(nom), keys: async () => [...caches_.keys()], delete: async (nom) => caches_.delete(nom) };
  const fetch = async (x) => {
    if (!A.enLigne) throw new TypeError('pas de réseau');
    const url = cle(x).split('?')[0], p = resolve(DIST, decodeURI(url.slice(SITE.length)));
    if (!existsSync(p)) return new Response('', { status: 404 });
    const o = readFileSync(p); A.telecharges.push([url, o.length]);
    return Object.defineProperties(new Response(o), { url: { value: cle(x) }, type: { value: 'basic' } });
  };
  /** Installe et active le service worker de cette adresse ; rend demander(chemin), une requête de la page. */
  A.installer = async (adresse) => {
    const ecoute = {}; A.telecharges = [];
    const self = { location: { href: BASE + adresse, origin: new URL(BASE).origin }, addEventListener: (t, f) => { ecoute[t] = f; }, skipWaiting: async () => {}, clients: { claim: async () => {}, matchAll: async () => [] } };
    // adresses relatives : comme dans un service worker, « new Request » part de l'adresse du script
    class Demande { constructor(u) { this.url = new URL(cle(u), self.location.href).href; this.method = 'GET'; this.mode = 'cors'; } }
    vm.runInNewContext(code, { self, caches, fetch, Request: Demande, Response, URL, Map, Set, Uint8Array, crypto, setTimeout: (f, ms, ...a) => setTimeout(f, Math.min(ms, 20), ...a), console });
    const jouer = async (type, e = {}) => { const L = []; ecoute[type]({ ...e, waitUntil: (p) => L.push(p) }); for (const p of L) await p; };
    await jouer('install'); await jouer('activate');
    return async (chemin) => { let r = null; const requete = new Demande(BASE + chemin); ecoute.fetch({ request: requete, waitUntil: () => {}, respondWith: (p) => { r = p; } }); const x = await r; return x.ok ? (await x.arrayBuffer()).byteLength : 0; };
  };
  A.fichiers = () => [...caches_.values()].flatMap((m) => [...m.keys()]).map((u) => (u.startsWith(BASE) ? u.slice(BASE.length) : u));
  A.nombre = () => caches_.size;
  return A;
}
const taille = (p) => readFileSync(resolve(DIST, 'simulateur-du', p)).length;
const COMPLETS = ['modeles/T1_Travailleur.glb', 'modeles/gaine_hd.glb'], LEGERS = ['modeles/T1_Travailleur_leger.glb', 'modeles/gaine.glb'];
const Mo = (o) => (o / 1e6).toFixed(2);
const poids = (A) => A.telecharges.reduce((n, [, o]) => n + o, 0);

const ordi = appareil(); await ordi.installer('sw.js');
verifier(COMPLETS.every((p) => ordi.fichiers().includes(p)) && !LEGERS.some((p) => ordi.fichiers().includes(p)), `ordinateur : fichiers complets seulement (${ordi.fichiers().length - 1} fichiers, ${Mo(poids(ordi))} Mo)`);

const tel = appareil(), page = await tel.installer('sw.js?leger');
verifier(LEGERS.every((p) => tel.fichiers().includes(p)) && !COMPLETS.some((p) => tel.fichiers().includes(p)), `téléphone : fichiers allégés seulement (${tel.fichiers().length - 1} fichiers)`);
verifier(poids(tel) < MAX_TELEPHONE, `téléphone, première ouverture : ${Mo(poids(tel))} Mo (moins de ${Mo(MAX_TELEPHONE)})`);
tel.enLigne = false;
verifier(await page('modeles/T1_Travailleur_leger.glb') === taille('modeles/T1_Travailleur_leger.glb'), 'téléphone sans réseau : son travailleur');
verifier(await page('modeles/T1_Travailleur.glb') === taille('modeles/T1_Travailleur_leger.glb') && await page('modeles/gaine_hd.glb') === taille('modeles/gaine.glb'), 'niveau haut choisi sans réseau : la version allégée est rendue');

// téléphone équipé avant les versions allégées : le nouveau sw.js, puis sw.js?leger
const ancien = appareil(); let demander = await ancien.installer('sw.js');
ancien.enLigne = false;
verifier(await demander('modeles/T1_Travailleur_leger.glb') === taille('modeles/T1_Travailleur.glb'), 'téléphone déjà équipé, sans réseau : la version complète est rendue');
ancien.enLigne = true; demander = await ancien.installer('sw.js?leger');
verifier(ancien.telecharges.length === LEGERS.length && ancien.nombre() === 1 && !COMPLETS.some((p) => ancien.fichiers().includes(p)), `puis allégé : ${ancien.telecharges.length} fichiers téléchargés (${Mo(poids(ancien))} Mo), les complets effacés`);

// page ouverte depuis le catalogue : son service worker (portée du site) la couvre aussi, et le navigateur le rend quand le
// simulateur n'a pas (ou plus) le sien
registerHooks({ load: (url, ctx, suite) => { const r = suite(url, ctx); return url.endsWith('/hors-ligne.js') ? { ...r, source: String(r.source).replaceAll('import.meta.env.PROD', 'true') } : r; } });
const cible = (o = {}) => { const L = {}; return Object.assign(o, { addEventListener: (n, f) => { (L[n] ||= []).push(f); }, emettre: (n, e = {}) => { for (const f of L[n] || []) f(e); } }); };
const inscrits = new Map([[SITE, cible({ scope: SITE, active: {}, installing: null, update: async () => {} })]]), poses = [];
const conteneur = cible({
  controller: { scriptURL: `${SITE}sw.js` }, startMessages() {},
  register: async (script) => {
    const w = cible({ state: 'installing', scriptURL: BASE + script });
    inscrits.set(BASE, cible({ scope: BASE, active: null, installing: w, update: async () => {} })); poses.push(w);
    return inscrits.get(BASE);
  },
  getRegistration: async () => inscrits.get(BASE) || inscrits.get(SITE),
});
const etatQR = { dataset: {}, textContent: '' };
globalThis.location = { search: '', href: BASE };
globalThis.localStorage = { getItem: () => null, setItem() {} };
globalThis.document = cible({ visibilityState: 'visible', documentElement: {}, querySelector: (s) => (s === '#qr-etat' ? etatQR : null) });
const { horsLigne } = await import('../src/simulateur-du/hors-ligne.js');
// (après l'import : sans fenêtre, qualite.js garde ses réglages par défaut)
globalThis.window = cible();
Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { onLine: true, serviceWorker: conteneur, storage: { persist: async () => true, persisted: async () => true } } });
const souffle = () => new Promise((r) => { setTimeout(r, 20); });
horsLigne({ toast: () => {}, version: '1' }); await souffle();
inscrits.delete(BASE); poses[0].state = 'redundant'; poses[0].emettre('statechange'); // réseau coupé en route
globalThis.window.emettre('online'); await souffle();
verifier(poses.length === 2 && etatQR.dataset.t !== 'hl_pret', `ouvert depuis le catalogue, préparation coupée : reprise au retour du réseau (${poses.length} installations)`);
conteneur.emettre('message', { data: { type: 'du-sim-pret', version: '1' } });
verifier(etatQR.dataset.t === 'hl_pret', 'puis « prêt hors ligne »');

console.log(echecs ? `\n${echecs} échec(s).` : '\nHors ligne du simulateur DU : tout est bon.');
process.exit(echecs ? 1 : 0);
