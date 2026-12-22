// Contrôle de la recherche et du filtre des listes (src/ui/features/recherche.js), sans navigateur, sur les vraies
// listes de pièces : accents, tirets et espaces indifférents, mots français, faute de frappe.
//
// Usage : node scripts/check-recherche.mjs
import { readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'vite';

const RACINE = join(import.meta.dirname, '..');
globalThis.location ??= { search: '', hash: '', href: 'http://localhost/' }; // lu par src/data/refonte.js, absent de Node
const vite = await createServer({
  root: RACINE, configFile: false, appType: 'custom', logLevel: 'error', cacheDir: join(tmpdir(), 'pieces-3d-check-recherche'),
  server: { middlewareMode: true, hmr: false, ws: false, watch: null }, optimizeDeps: { noDiscovery: true, include: [] },
});
let failed = false;
const verifie = (ok, msg) => { console.log(`${ok ? '✓' : '✕'} ${msg}`); if (!ok) failed = true; };
try {
  const { filtreLignes, motProche } = await vite.ssrLoadModule('/src/ui/features/recherche.js');
  const { assemblies: A, documents } = JSON.parse(readFileSync(join(RACINE, 'public', 'equipment', 'stm-1500', 'data.json'), 'utf8'));
  const lignes = (id) => A[id].parts.map(([ref, pn, , desc, x]) => ({ ref: String(ref), pns: [pn].filter(Boolean), textes: [desc, A[x?.link]?.titleFr].filter(Boolean) }));
  const garde = (id, q) => { const f = filtreLignes(q); return lignes(id).filter(f).map((l) => l.ref); };

  // Filtre d'une liste.
  const tout = lignes('P010').map((l) => l.ref);
  verifie(garde('P010', '').length === tout.length, 'filtre vide : toute la liste');
  const verins = garde('P010', 'vérin');
  verifie(['6', '8', '18'].every((r) => verins.includes(r)), `« vérin » trouve les vérins (CYLINDER) : ${verins.join(', ')}`);
  for (const q of ['verin', 'VÉRIN', ' verin ']) verifie(garde('P010', q).join() === verins.join(), `« ${q} » : même résultat que « vérin »`);
  for (const q of ['UM-064-800AA', 'um064800aa', 'UM 064 800 AA']) verifie(garde('P010', q).join() === '22', `numéro « ${q} » : ligne 22 seulement`);
  verifie(garde('P027', 'écrou').join() === '5' && garde('P027', 'boulon').includes('1'), 'P027 : « écrou » et « boulon » trouvent NUT et BOLT');
  verifie(garde('P010', 'zzzz').length === 0, 'mot inconnu : aucune ligne');

  // Faute de frappe : le mot connu le plus proche, ou rien.
  const vocab = new Map(['verin', 'filtre', 'roulement', 'hydraulique', 'compresseur', 'pompe', 'treuil', 'foreuse'].map((m) => [m, 10]));
  for (const [tape, voulu] of [['verrin', 'verin'], ['flitre', 'filtre'], ['rouleman', 'roulement'], ['hidraulique', 'hydraulique'], ['compreseur', 'compresseur'], ['pomp', 'pompe'], ['zzzzqq', null], ['table', null]]) {
    const m = motProche(tape, vocab);
    verifie(m === voulu, `« ${tape} » → ${m ? `« ${m} »` : 'rien'}`);
  }

  // Pages du manuel jointes par une ligne de leur ensemble.
  const liens = (id) => A[id].parts.map((r) => r[4]?.link).filter(Boolean);
  for (const [de, vers] of [['P010', 'P027'], ['P010', 'P034'], ['P010', 'P036'], ['P023', 'P024']]) verifie(liens(de).includes(vers), `STM-1500 : ${de} mène à ${vers}`);
  verifie(documents.length > 0, 'STM-1500 : schémas et notices présents');
} finally { await vite.close(); }
process.exit(failed ? 1 : 0);
