// Prépare le contenu de l'APK Android « Catalogue équipement 3D » (workflow .github/workflows/apk.yml) : le catalogue des
// équipements (foreuses DD et ITH, dont la BTI LP12, et compresseurs), le Simulateur DU et la page Simulation, sans
// réseau. Copie dans apk/www/ exactement ce que chaque page charge, d'après la liste de son service worker (dist/sw.js
// pour le catalogue, dist/simulateur-du/sw.js pour le simulateur, écrites au build) et, pour la page Simulation
// (simulation/index.html, ouverte par le bouton « Ouvrir la simulation » de l'accueil), en suivant ses références de
// proche en proche (son code, ses polices, les modèles d'équipements qu'elle nomme, et tout son dossier simulation/ :
// place de travail des foreuses au diamant, vignettes) : l'APK n'emporte pas tout le site
// (près de 900 Mo). L'app pour ordinateur (scripts/desktop-www.mjs) reprend ce contenu tel quel. L'app s'ouvre sur le catalogue (index.html du site) ; le simulateur est à un bouton de l'accueil. Les chemins gardent leur place par rapport à dist/
// (simulateur-du/, assets/, equipment/du311-std/...), donc les liens relatifs de la page restent bons.
//
// Usage : npm run build && node scripts/apk-www.mjs
import { readFileSync, readdirSync, mkdirSync, copyFileSync, rmSync, existsSync, statSync } from 'node:fs';
import { resolve, dirname, posix, extname } from 'node:path';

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
/** Page Simulation : ses fichiers (relatifs à dist/), en suivant les références de proche en proche depuis son index.html. */
function pageSimulation() {
  const TEXTE = new Set(['.html', '.js', '.css']);
  const assets = readdirSync(resolve(DIST, 'assets'));
  const aVoir = ['simulation/index.html'];
  const vus = new Set();
  while (aVoir.length) {
    const p = aVoir.pop();
    if (vus.has(p)) continue;
    vus.add(p);
    if (!TEXTE.has(extname(p))) continue;
    const texte = readFileSync(resolve(DIST, p), 'utf8');
    for (const nom of assets) if (texte.includes(nom)) aVoir.push(`assets/${nom}`);
    for (const [m] of texte.matchAll(/equipment\/[\w.-]+\/[\w./-]+\.\w+/g)) {
      if (existsSync(resolve(DIST, m)) && statSync(resolve(DIST, m)).isFile()) aVoir.push(m);
    }
  }
  // Dossier de la page (public/simulation/ : place de travail des foreuses au diamant, vignettes de l'accueil) : ses
  // fichiers sont chargés par des adresses bâties dans le code, que la recherche ci-dessus ne peut pas suivre.
  const dossier = (d) => {
    for (const f of readdirSync(resolve(DIST, d), { withFileTypes: true })) {
      if (f.isDirectory()) dossier(`${d}/${f.name}`);
      else vus.add(`${d}/${f.name}`);
    }
  };
  dossier('simulation');
  if (vus.size < 5) throw new Error(`page Simulation : trop peu de fichiers (${vus.size})`);
  return [...vus];
}
const simulateur = liste('simulateur-du/sw.js', 10);
const catalogue = liste('sw.js', 20);
const simulation = pageSimulation();

rmSync(WWW, { recursive: true, force: true });
const fichiers = new Set([
  ...[...simulateur, 'index.html', 'sw.js'].map((p) => posix.normalize(posix.join('simulateur-du', p))),
  ...catalogue.map((p) => posix.normalize(p)),
  ...simulation.map((p) => posix.normalize(p)),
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
console.log(`apk/www : ${fichiers.size} fichiers copiés (catalogue, simulateur DU et page Simulation)`);
