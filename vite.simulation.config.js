import { defineConfig } from 'vite';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import base from './vite.config.js';

// Empreinte du dossier de la page (public/beta-k7r2q9/ : place de travail des foreuses au diamant, vignettes de
// l'accueil). Ces fichiers gardent leur nom d'une version à l'autre ; le code ajoute l'empreinte à leur adresse
// (src/simulation/outils.js, fichier()) pour qu'un fichier modifié soit repris malgré les copies gardées par le
// navigateur ou par le service worker du catalogue.
function empreinteDossier(dossier) {
  const h = createHash('sha256');
  const lire = (d, prefixe) => {
    for (const f of readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (f.isDirectory()) lire(resolve(d, f.name), `${prefixe}${f.name}/`);
      else { h.update(`${prefixe}${f.name}\n`); h.update(readFileSync(resolve(d, f.name))); }
    }
  };
  lire(dossier, '');
  return h.digest('hex').slice(0, 10);
}

// Page Simulation, version bêta privée (adresse non publiée beta-k7r2q9/, demande de François 2026-12-12) : séparée du catalogue des équipements, compilée après le site dans le même dossier
// dist (sans le vider ni recopier public/). Chaque machine est un morceau chargé à la demande (modèle construit
// seulement quand on lance sa simulation).
export default defineConfig({
  ...base,
  define: { ...base.define, __EMPREINTE_SIM__: JSON.stringify(empreinteDossier(resolve(import.meta.dirname, 'public/beta-k7r2q9'))) },
  publicDir: false,
  plugins: [],
  build: {
    ...base.build,
    outDir: 'dist',
    emptyOutDir: false,
    rollupOptions: {
      input: resolve(import.meta.dirname, 'beta-k7r2q9/index.html'),
      output: {
        inlineDynamicImports: false,
        entryFileNames: 'assets/simulation-[hash].js',
        chunkFileNames: 'assets/simulation-[name]-[hash].js',
        assetFileNames: 'assets/simulation-[name]-[hash][extname]',
      },
    },
  },
});
