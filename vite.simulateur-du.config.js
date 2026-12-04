import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import base from './vite.config.js';

// Simulateur d'opérateur des foreuses Sandvik DU : page distincte (simulateur-du/), compilée après le site
// dans le même dossier dist (sans le vider ni recopier public/). Même numéro de version que le site.
export default defineConfig({
  ...base,
  publicDir: false,
  build: {
    ...base.build,
    outDir: 'dist',
    emptyOutDir: false,
    rollupOptions: {
      input: resolve(import.meta.dirname, 'simulateur-du/index.html'),
      output: { inlineDynamicImports: true, entryFileNames: 'assets/simulateur-du-[hash].js', assetFileNames: 'assets/simulateur-du-[name]-[hash][extname]' },
    },
  },
});
