// Prépare le contenu de l'app pour ordinateur « Catalogue équipement 3D » (workflow .github/workflows/desktop.yml) :
// le même contenu hors ligne que l'APK Android (apk/www, écrit par scripts/apk-www.mjs : catalogue des équipements
// de la vitrine et Simulateur DU), plus la page Simulation (simulation/index.html) et ce qu'elle charge : son code
// (dist/assets/simulation-*), ses polices, les modèles d'équipements qu'elle nomme et son propre dossier
// (dist/simulation/ : place de travail des foreuses au diamant, vignettes de l'accueil). Écrit desktop/www/.
//
// Usage : npm run build && node scripts/apk-www.mjs && node scripts/desktop-www.mjs
import { readFileSync, readdirSync, mkdirSync, copyFileSync, rmSync, existsSync, cpSync, statSync } from 'node:fs';
import { resolve, dirname, posix, extname } from 'node:path';

const RACINE = resolve(import.meta.dirname, '..');
const DIST = resolve(RACINE, 'dist');
const APK = resolve(RACINE, 'apk/www');
const WWW = resolve(RACINE, 'desktop/www');

if (!existsSync(resolve(APK, 'index.html'))) throw new Error('apk/www absent : lancer node scripts/apk-www.mjs');
rmSync(WWW, { recursive: true, force: true });
cpSync(APK, WWW, { recursive: true });

// Page Simulation : on suit les références de proche en proche à partir de son index.html.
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
let ajoutes = 0;
for (const p of vus) {
  const p2 = posix.normalize(p);
  if (p2.startsWith('..')) throw new Error(`chemin hors de dist/ : ${p}`);
  const dst = resolve(WWW, p2);
  if (existsSync(dst)) continue;
  mkdirSync(dirname(dst), { recursive: true });
  copyFileSync(resolve(DIST, p2), dst);
  ajoutes++;
}
// Dossier de la page Simulation (public/simulation/) : ses fichiers sont chargés par des adresses bâties dans le code
// (plancher/place-travail.glb, vignettes/<machine>.webp), que la recherche ci-dessus ne peut pas suivre.
const compter = (d) => readdirSync(d, { withFileTypes: true }).reduce((n, f) => n + (f.isDirectory() ? compter(resolve(d, f.name)) : 1), 0);
for (const f of readdirSync(resolve(DIST, 'simulation'), { withFileTypes: true })) {
  if (!f.isDirectory()) continue;
  cpSync(resolve(DIST, 'simulation', f.name), resolve(WWW, 'simulation', f.name), { recursive: true });
  ajoutes += compter(resolve(DIST, 'simulation', f.name));
}
console.log(`desktop/www : contenu de l'APK + ${ajoutes} fichiers de la page Simulation`);
