import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';

// Numéro de version du site : nombre de commits de la branche construite. Il augmente de lui-même
// à chaque déploiement sur main (le workflow récupère tout l'historique).
function version() {
  try { return execSync('git rev-list --count HEAD', { encoding: 'utf8' }).trim(); } catch { return '0'; }
}
function dateVersion() {
  try { return execSync('git log -1 --format=%cs', { encoding: 'utf8' }).trim(); } catch { return ''; }
}

export default defineConfig({
  base: './',
  define: {
    __VERSION__: JSON.stringify(version()),
    __VERSION_DATE__: JSON.stringify(dateVersion()),
  },
  server: { host: true, port: 5173 },
  build: {
    chunkSizeWarningLimit: 1500,
    modulePreload: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
});
