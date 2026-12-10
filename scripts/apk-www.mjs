// Prépare le contenu de l'APK Android du Simulateur DU (workflow .github/workflows/apk.yml).
// Copie dans apk/www/ exactement ce que la page du simulateur charge, d'après la liste de son service worker
// (dist/simulateur-du/sw.js, écrite au build) : l'APK n'emporte pas tout le site (près de 900 Mo), seulement le
// simulateur, et s'ouvre sans réseau sous terre. Les chemins gardent leur place par rapport à dist/
// (simulateur-du/, assets/, equipment/du311-std/...), donc les liens relatifs de la page restent bons.
//
// Usage : npm run build && node scripts/apk-www.mjs
import { readFileSync, mkdirSync, copyFileSync, writeFileSync, rmSync, existsSync } from 'node:fs';
import { resolve, dirname, posix } from 'node:path';

const RACINE = resolve(import.meta.dirname, '..');
const DIST = resolve(RACINE, 'dist');
const WWW = resolve(RACINE, 'apk/www');

const sw = readFileSync(resolve(DIST, 'simulateur-du/sw.js'), 'utf8');
const debut = sw.indexOf('const FICHIERS = [');
if (debut < 0) throw new Error('sw.js : liste FICHIERS introuvable (lancer npm run build)');
const bloc = sw.slice(debut, sw.indexOf('];', debut));
const chemins = [...bloc.matchAll(/^\s*\["([^"]+)",\s*"[0-9a-f]+"\],?$/gm)].map((m) => m[1]);
if (chemins.length < 10) throw new Error(`sw.js : liste trop courte (${chemins.length} fichiers)`);

rmSync(WWW, { recursive: true, force: true });
const fichiers = new Set([...chemins, 'index.html', 'sw.js'].map((p) => posix.normalize(posix.join('simulateur-du', p))));
for (const p of fichiers) {
  if (p.startsWith('..')) throw new Error(`chemin hors de dist/ : ${p}`);
  const src = resolve(DIST, p);
  if (!existsSync(src)) throw new Error(`absent de dist/ : ${p}`);
  const dst = resolve(WWW, p);
  mkdirSync(dirname(dst), { recursive: true });
  copyFileSync(src, dst);
}
// Page d'entrée de l'app : ouvre le simulateur.
writeFileSync(resolve(WWW, 'index.html'), `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta http-equiv="refresh" content="0;url=simulateur-du/index.html"><title>Simulateur DU</title>
<style>html{background:#0e1013}</style></head><body></body></html>
`);
console.log(`apk/www : ${fichiers.size} fichiers du simulateur copiés`);
