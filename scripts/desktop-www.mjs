// Prépare le contenu de l'app pour ordinateur « Catalogue équipement 3D » (workflow .github/workflows/desktop.yml) :
// le même contenu hors ligne que l'APK Android (apk/www, écrit par scripts/apk-www.mjs : catalogue des équipements
// de la vitrine, Simulateur DU et page Simulation avec ce qu'elle charge). Écrit desktop/www/.
//
// Usage : npm run build && node scripts/apk-www.mjs && node scripts/desktop-www.mjs
import { readdirSync, rmSync, existsSync, cpSync } from 'node:fs';
import { resolve } from 'node:path';

const RACINE = resolve(import.meta.dirname, '..');
const APK = resolve(RACINE, 'apk/www');
const WWW = resolve(RACINE, 'desktop/www');

if (!existsSync(resolve(APK, 'index.html'))) throw new Error('apk/www absent : lancer node scripts/apk-www.mjs');
if (!existsSync(resolve(APK, 'simulation/index.html'))) throw new Error('apk/www sans la page Simulation : relancer node scripts/apk-www.mjs');
rmSync(WWW, { recursive: true, force: true });
cpSync(APK, WWW, { recursive: true });
const compte = (d) => readdirSync(d, { withFileTypes: true }).reduce((n, f) => n + (f.isDirectory() ? compte(resolve(d, f.name)) : 1), 0);
console.log(`desktop/www : contenu de l'APK (${compte(WWW)} fichiers, dont la page Simulation)`);
