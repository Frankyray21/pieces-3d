// Serveur minimal de l'export (aucun greffon du site).
import { resolve } from 'node:path';
const racine = resolve(import.meta.dirname, '../..');
export default { root: racine, configFile: false, cacheDir: `/tmp/vite-${racine.replace(/\W/g, '')}`, server: { hmr: false, watch: null, fs: { strict: false } }, define: { __VERSION__: '"0"' } };
