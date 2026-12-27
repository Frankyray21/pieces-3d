// Artefact claude.ai « Mécanismes des foreuses » : leçons 3D animées (artefacts-3d/lecons/), code et modèles en un seul fichier.
// Usage : node scripts/build-lecons-mecanismes.mjs → dist-artefacts-3d/mecanismes.html
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { build } from 'vite';
import { sansCopieDePublic } from '../vite.config.js';

const RACINE = resolve(import.meta.dirname, '..');
const lire = (f) => readFileSync(resolve(RACINE, f), 'utf8');

// Chaque feuille citée doit exister dans les données de sa foreuse.
const lecons = lire('artefacts-3d/lecons/lecons.js'), absentes = [];
for (const [, id, feuille] of lecons.matchAll(/\['([a-z0-9-]+)', (?:'(?:[^'\\]|\\.)*'|"[^"]*"), '[cpv]', '(\w+)'/g)) {
  const f = `public/equipment/${id}/data.json`;
  if (!existsSync(resolve(RACINE, f)) || !JSON.parse(lire(f)).assemblies[feuille]) absentes.push(`${id}.${feuille}`);
}
if (absentes.length) throw new Error(`Feuilles introuvables : ${absentes.join(', ')}`);

const r = await build({ root: RACINE, configFile: false, logLevel: 'error', publicDir: false, plugins: [sansCopieDePublic],
  build: { write: false, modulePreload: false, rollupOptions: { input: resolve(RACINE, 'artefacts-3d/lecons/page.js'), output: { format: 'es', inlineDynamicImports: true } } } });
const js = r.output.filter((o) => o.type === 'chunk');
if (js.length !== 1) throw new Error(`${js.length} morceaux de code au lieu d'un`);
const code = js[0].code.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '\\x3C!--');
const page = `<!DOCTYPE html>
<html lang="fr"><head><meta charset="utf-8">
<title>Mécanismes des foreuses</title>
<meta name="claude:search" content="Leçons 3D animées sur les mécanismes hydrauliques et mécaniques des foreuses : pompes, distributeur, soupapes, accumulateur, filtre, vérins, moteurs, réducteurs, frein, têtes de rotation, mandrin, treuil, marteau. Chaque mécanisme s'ouvre, s'anime étape par étape, se compare vu de dehors, avec les foreuses qui le portent (confirmé, probable, à vérifier), les consignes de sécurité et un quiz. Page claire, accents rouges, grande scène 3D. Autres noms : cours d'hydraulique, formation foreur.">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Barlow+Condensed:wght@700&family=IBM+Plex+Sans:wght@400;600&display=swap">
<style>${lire('artefacts-3d/lecons/page.css')}</style></head><body>
${lire('artefacts-3d/lecons/page.html')}<script type="module">${code}</script>
</body></html>
`;
mkdirSync(resolve(RACINE, 'dist-artefacts-3d'), { recursive: true });
writeFileSync(resolve(RACINE, 'dist-artefacts-3d/mecanismes.html'), page);
console.log(`mecanismes.html : ${(page.length / 1024).toFixed(0)} Ko`);
