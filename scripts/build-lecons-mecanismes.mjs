// Artefact claude.ai « Mécanismes des foreuses » : leçons 3D animées (artefacts-3d/lecons/), code et modèles en un seul fichier.
// Usage : node scripts/build-lecons-mecanismes.mjs → dist-artefacts-3d/mecanismes.html ; avec SOLIDES=non, sans les solides déjà calculés (essais : la page les calcule elle-même)
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'vite';
import { sansCopieDePublic } from '../vite.config.js';
import MACHINES from '../artefacts-3d/foreuses.mjs';
import { cuireTout } from './cuire-solides.mjs';

const RACINE = resolve(import.meta.dirname, '..');
const lire = (f) => readFileSync(resolve(RACINE, f), 'utf8');

/** Place d'une feuille sur la machine : vue d'ensemble, puis repères à suivre de sous-assemblage en sous-assemblage. */
function trouver(asm, vue, feuille) {
  const file = [[vue, []]], vus = new Set([vue]);
  for (const [a, chemin] of file) {
    if (a === feuille) return [vue, chemin];
    for (const [ref, , , , plus] of asm[a]?.items || asm[a]?.parts || []) if (plus?.link && !vus.has(plus.link)) { vus.add(plus.link); file.push([plus.link, [...chemin, ref]]); }
  }
  return null;
}
// Chaque feuille citée doit exister dans les données de sa foreuse et avoir une place sur la machine.
const lecons = readdirSync(resolve(RACINE, 'artefacts-3d/lecons')).filter((f) => /^(l-.*|commande|sources|lecons)\.js$/.test(f)).map((f) => lire(`artefacts-3d/lecons/${f}`)).join('\n'), absentes = [], lieux = {}, recueils = {};
for (const [, id, feuille] of lecons.matchAll(/\['([a-z0-9-]+)', (?:'(?:[^'\\]|\\.)*'|"[^"]*"), '[cpv]', '(\w+)'/g)) {
  const { assemblies: asm, documents = [] } = JSON.parse(lire(`public/equipment/${id}/data.json`)), lieu = asm[feuille] && MACHINES[id].vues.map(([v]) => trouver(asm, v, feuille)).find(Boolean);
  const doc = documents.find((d) => d.id === feuille || d.sheets?.includes(feuille)); // un schéma électrique est un document de plusieurs feuilles, sans place sur la machine
  if (lieu) lieux[`${id}.${feuille}`] = lieu; else if (!doc) absentes.push(`${id}.${feuille}`); else if (doc.id !== feuille) recueils[`${id}.${feuille}`] = doc.id;
}
if (absentes.length) throw new Error(`Feuilles introuvables : ${absentes.join(', ')}`);

const ids = Object.keys(MACHINES).filter((id) => !MACHINES[id].numero && lecons.includes(`['${id}', `));
// Titres des feuilles des DU311 : leurs boyaux nomment chaque bout par sa feuille et son orifice.
const feuilles = Object.fromEntries(ids.filter((id) => /^du311/.test(id)).map((id) => [id, Object.fromEntries(Object.entries(JSON.parse(lire(`public/equipment/${id}/data.json`)).assemblies).filter(([, a]) => a.titleFr).map(([k, a]) => [k, a.titleFr]))]));
const donnees = { name: 'machines', enforce: 'pre', resolveId: (s) => (s === 'virtual:machines' ? '\0machines' : null),
  load: (s) => (s === '\0machines' ? `${ids.map((id, i) => `import m${i} from ${JSON.stringify(resolve(RACINE, 'src/refonte', id, 'index.js'))};`).join('\n')}
export const MACHINES = { ${ids.map((id, i) => `${JSON.stringify(id)}: m${i}`).join(', ')} }, LIEUX = ${JSON.stringify(lieux)}, RECUEILS = ${JSON.stringify(recueils)}, FEUILLES = ${JSON.stringify(feuilles)}, ENSEMBLES = ${JSON.stringify(Object.fromEntries(ids.map((id) => [id, MACHINES[id].systemes || MACHINES[id].vues[0][0]])))};` : null) };
const solides = process.env.SOLIDES === 'non' ? '' : cuireTout(); // en même temps que le code
const r = await build({ root: RACINE, configFile: false, logLevel: 'error', publicDir: false, plugins: [donnees, sansCopieDePublic],
  build: { write: false, modulePreload: false, rollupOptions: { input: resolve(RACINE, 'artefacts-3d/lecons/page.js'), output: { format: 'es', inlineDynamicImports: true } } } });
const js = r.output.filter((o) => o.type === 'chunk');
if (js.length !== 1) throw new Error(`${js.length} morceaux de code au lieu d'un`);
const code = js[0].code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '\\x3C!--');
// Les solides déjà taillés, décomprimés avant le code ; sur un navigateur trop ancien, la page les recalcule.
const OUVRIR = `{ const s = document.getElementById('solides'); if (s.textContent && window.DecompressionStream) globalThis.__SOLIDES__ = await new Response(new Blob([Uint8Array.from(atob(s.textContent), (c) => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer(); s.remove(); }
`;
const page = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<title>Mécanismes des foreuses</title>
<meta name="claude:search" content="Leçons 3D animées sur les mécanismes hydrauliques et mécaniques des foreuses : pompes, distributeur, soupapes, accumulateur, filtre, vérins, moteurs, réducteurs, frein, têtes de rotation, mandrin, treuil, marteau. Chaque mécanisme s'ouvre, s'anime étape par étape, se compare vu de dehors, avec les foreuses qui le portent (confirmé, probable, à vérifier), les consignes de sécurité et un quiz. Page claire, accents rouges, grande scène 3D. Autres noms : cours d'hydraulique, formation foreur.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700&family=IBM+Plex+Sans:wght@400;600&display=swap">
<style>${lire('artefacts-3d/lecons/page.css')}</style></head><body>
${lire('artefacts-3d/lecons/page.html')}<script type="text/plain" id="solides">${await solides}</script>
<script type="module">${OUVRIR}${code}</script>
</body></html>
`;
mkdirSync(resolve(RACINE, 'dist-artefacts-3d'), { recursive: true });
writeFileSync(resolve(RACINE, 'dist-artefacts-3d/mecanismes.html'), page);
console.log(`mecanismes.html : ${(page.length / 1024).toFixed(0)} Ko`);
