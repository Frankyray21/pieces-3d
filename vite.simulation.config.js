import { defineConfig } from 'vite';
import { resolve } from 'node:path';
import base from './vite.config.js';

// Page Simulation (simulation/) : séparée du catalogue des équipements, compilée après le site dans le même dossier
// dist (sans le vider ni recopier public/). Chaque machine est un morceau chargé à la demande (modèle construit
// seulement quand on lance sa simulation).
export default defineConfig({
  ...base,
  publicDir: false,
  plugins: [],
  build: {
    ...base.build,
    outDir: 'dist',
    emptyOutDir: false,
    rollupOptions: {
      input: resolve(import.meta.dirname, 'simulation/index.html'),
      output: {
        inlineDynamicImports: false,
        entryFileNames: 'assets/simulation-[hash].js',
        chunkFileNames: 'assets/simulation-[name]-[hash].js',
        assetFileNames: 'assets/simulation-[name]-[hash][extname]',
      },
    },
  },
});
