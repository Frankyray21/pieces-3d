// Code 3D d'une machine attendu trop longtemps (réseau figé ou lent) : src/data/morceaux.js, page, réseau et cache simulés.
//   node scripts/check-reseau-lent.mjs
// Réseau figé puis revenu : « Réessayer » redemande les fichiers et la page se recharge. Réseau seulement lent : la première
// réponse sert, rien n'est perdu ni rechargé. Usage normal : aucune demande de plus.
import assert from 'node:assert/strict';

const attendre = (ms = 0) => new Promise((r) => setTimeout(r, ms));
let recharges = 0, demandes = [], recus = new Set(), reseau = () => Promise.reject(new TypeError('réseau coupé'));
globalThis.location = { reload: () => { recharges++; } };
globalThis.document = { querySelector: () => ({ getAttribute: () => 'assets/index-abc.js' }) };
globalThis.sessionStorage = { getItem: () => null, setItem: () => {} };
performance.getEntriesByName = (u) => (recus.has(u.split('/').pop()) ? [{ decodedBodySize: 10 }] : []);
globalThis.fetch = (url, { cache, signal } = {}) => {
  const nom = String(url).split('/').pop();
  demandes.push(`${nom} ${cache}`);
  return new Promise((ok, non) => {
    signal?.addEventListener('abort', () => non(new DOMException('arrêtée', 'AbortError')));
    reseau(nom).then(ok, non);
  });
};
const FICHIERS = {
  'modele-x.js': 'import{a as t}from"./morceaux.js";import{b as e}from"./patine-x.js";import"./plancher-x.js";const a="from the import";',
  'patine-x.js': 'import{c}from"./plancher-x.js";', 'plancher-x.js': 'const p=1;',
};
const revenu = async (nom) => (FICHIERS[nom] ? new Response(FICHIERS[nom]) : new Response('', { status: 404 }));
const { attente, chargerMorceau, relancer, LENT } = await import('../src/data/morceaux.js');

/** Une machine dont le code est en route ; « arrive » et « manque » le font arriver ou échouer. */
function machine(cle) {
  const m = { appels: 0 };
  // Texte lu par relancer() pour connaître le fichier : celui que Vite écrit autour de import("./modele-x.js").
  const importer = () => { m.appels++; return new Promise((ok, non) => { m.arrive = ok; m.manque = non; }); };
  importer.toString = () => '()=>we(()=>import("./modele-x.js").then(t=>t.Q),[],import.meta.url)';
  m.code = chargerMorceau(cle, importer, { encore: true });
  m.relancer = (pret = () => true, bouton = true) => relancer(cle, importer, pret, bouton);
  m.encore = () => chargerMorceau(cle, importer, { encore: true });
  return m;
}
const neuf = () => { recharges = 0; demandes = []; recus = new Set(); };
const essais = {
  'message après 20 s au plus': async () => assert.ok(LENT <= 20000),
  'réseau figé, puis revenu : la page se recharge une fois tous les fichiers reçus': async () => {
    const m = machine('figee'); await attendre(5);
    assert.ok(attente('figee') > 0);
    reseau = () => new Promise(() => {}); const rien = m.relancer(); await attendre(5);
    assert.equal(recharges, 0); // toujours figé
    reseau = revenu; void rien; neuf();
    const autre = machine('figee2'); recus.add('plancher-x.js'); await autre.relancer();
    assert.equal(recharges, 1);
    assert.deepEqual([...demandes].sort(), ['modele-x.js reload', 'patine-x.js reload', 'plancher-x.js force-cache']); // jamais le code de la page
  },
  'réseau lent : la première réponse sert, sans rechargement': async () => {
    const m = machine('lente'); reseau = async (nom) => { await attendre(40); return revenu(nom); };
    const r = m.relancer(); await attendre(10); m.arrive('code');
    assert.equal(await m.code, 'code'); assert.equal(await r, false); await attendre(120);
    assert.equal(recharges, 0); assert.equal(attente('lente'), 0); assert.equal(m.appels, 1);
    assert.equal(await m.encore(), 'code'); assert.equal(m.appels, 1);
    assert.deepEqual(demandes, ['modele-x.js reload']); // la suite de la doublure est abandonnée
  },
  '« Réessayer » touché deux fois : un seul téléchargement à côté': async () => {
    const m = machine('double'); reseau = async (nom) => { await attendre(10); return revenu(nom); };
    await Promise.all([m.relancer(), m.relancer()]);
    assert.equal(demandes.filter((d) => d.startsWith('modele')).length, 1); assert.equal(recharges, 1);
  },
  'la personne est ailleurs ou lit la liste : pas de rechargement, la suite est annoncée': async () => {
    const m = machine('ailleurs'); reseau = revenu;
    assert.equal(await m.relancer(() => false), true); assert.equal(recharges, 0);
  },
  'toujours pas de réseau : rien ne se perd, la première demande court encore': async () => {
    const m = machine('coupee'); reseau = () => Promise.reject(new TypeError('réseau coupé')); await attendre(5);
    assert.equal(await m.relancer(), false); assert.equal(recharges, 0); assert.ok(attente('coupee') > 0);
    m.arrive('code'); assert.equal(await m.code, 'code');
  },
  'échec net, comme avant : retenté seulement sur un geste': async () => {
    const m = machine('echec'); m.manque(new TypeError('coupé')); await assert.rejects(m.code);
    assert.equal(attente('echec'), 0); reseau = () => Promise.reject(new TypeError('réseau coupé'));
    const p = m.encore(); assert.equal(m.appels, 2); m.arrive('code'); assert.equal(await p, 'code');
  },
};
let faux = 0;
for (const [nom, essai] of Object.entries(essais)) {
  neuf();
  try { await essai(); console.log(`✓ ${nom}`); } catch (err) { faux++; console.log(`✕ ${nom}\n  ${err.message}`); }
}
console.log(faux ? `${faux} essai(s) en échec` : 'Tout passe.');
process.exit(faux ? 1 : 0);
