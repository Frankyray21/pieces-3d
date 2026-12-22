// Prépare le contenu de l'APK Android « Catalogue équipement 3D » (workflow .github/workflows/apk.yml) : le catalogue des
// équipements (foreuses DD et ITH, dont la BTI LP12, et compresseurs) et le Simulateur DU, sans réseau. Copie dans
// apk/www/ exactement ce que chaque page charge, d'après la liste de son service worker (dist/sw.js pour le catalogue,
// dist/simulateur-du/sw.js pour le simulateur, écrites au build). La page Simulation est une version bêta privée
// (adresse non publiée, demande de François 2026-12-12) : elle n'est pas dans les apps. L'APK n'emporte pas tout le site
// (près de 900 Mo). L'app pour ordinateur (scripts/desktop-www.mjs) reprend ce contenu tel quel. L'app s'ouvre sur le catalogue (index.html du site) ; le simulateur
// s'ouvre de la fiche de simulation des foreuses Sandvik DU (src/ui/features/simulation.js). Les chemins gardent leur place par rapport à dist/
// (simulateur-du/, assets/, equipment/du311-std/...), donc les liens relatifs de la page restent bons.
//
// Usage : npm run build && node scripts/apk-www.mjs
import { readFileSync, mkdirSync, copyFileSync, rmSync, existsSync } from 'node:fs';
import { resolve, dirname, posix } from 'node:path';

const RACINE = resolve(import.meta.dirname, '..');
const DIST = resolve(RACINE, 'dist');
const WWW = resolve(RACINE, 'apk/www');

/** Chemins de la liste FICHIERS d'un service worker écrit au build (relatifs à son dossier). */
function liste(fichier, min) {
  const sw = readFileSync(resolve(DIST, fichier), 'utf8');
  const debut = sw.indexOf('const FICHIERS = [');
  if (debut < 0) throw new Error(`${fichier} : liste FICHIERS introuvable (lancer npm run build)`);
  const bloc = sw.slice(debut, sw.indexOf('];', debut));
  const chemins = [...bloc.matchAll(/^\s*\["([^"]+)",\s*"[0-9a-f]+"\],?$/gm)].map((m) => m[1]);
  if (chemins.length < min) throw new Error(`${fichier} : liste trop courte (${chemins.length} fichiers)`);
  return chemins;
}
const simulateur = liste('simulateur-du/sw.js', 10);
const catalogue = liste('sw.js', 20);

rmSync(WWW, { recursive: true, force: true });
const fichiers = new Set([
  ...[...simulateur, 'index.html', 'sw.js'].map((p) => posix.normalize(posix.join('simulateur-du', p))),
  ...catalogue.map((p) => posix.normalize(p)),
]);
if (!fichiers.has('index.html')) throw new Error('sw.js : index.html du catalogue absent de la liste');
for (const p of fichiers) {
  if (p.startsWith('..')) throw new Error(`chemin hors de dist/ : ${p}`);
  const src = resolve(DIST, p);
  if (!existsSync(src)) throw new Error(`absent de dist/ : ${p}`);
  const dst = resolve(WWW, p);
  mkdirSync(dirname(dst), { recursive: true });
  copyFileSync(src, dst);
}
console.log(`apk/www : ${fichiers.size} fichiers copiés (catalogue et simulateur DU)`);
