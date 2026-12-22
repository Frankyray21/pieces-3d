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

// Liste des fichiers de la page pour l'usage hors ligne (src/simulation/hors-ligne.js) : tout le code de la page (y
// compris les machines chargées à la demande), le dossier de la page marqué de son empreinte (comme fichier()), les
// modèles des compresseurs (option de la Cubex) et l'avatar détaillé des travailleurs (aide-foreur et foreur). Écrite dans dist/beta-k7r2q9/hors-ligne.json, chemins relatifs à la page.
function listeHorsLigne() {
  return {
    name: 'liste-hors-ligne',
    generateBundle(_, bundle) {
      const dossier = resolve(import.meta.dirname, 'public/beta-k7r2q9');
      const emp = empreinteDossier(dossier);
      const publics = [];
      const lire = (d, prefixe) => {
        for (const f of readdirSync(d, { withFileTypes: true })) {
          if (f.isDirectory()) lire(resolve(d, f.name), `${prefixe}${f.name}/`);
          else publics.push(`${prefixe}${f.name}?v=${emp}`);
        }
      };
      lire(dossier, '');
      // polices jamais demandées : copies .woff (tous les navigateurs capables de WebGL 2 lisent .woff2) et alphabets
      // absents des textes en français
      const inutile = (f) => /\.woff$|-(cyrillic|greek|vietnamese)(-ext)?-/.test(f);
      const code = Object.keys(bundle).filter((f) => f.startsWith('assets/') && !inutile(f)).map((f) => `../${f}`);
      const autres = ['../equipment/compresseur-r55/modele.glb', '../equipment/surcompresseur-r55/modele.glb', '../equipment/cubex-mri-5200/vitrine.webp',
        '../simulateur-du/modeles/T1_Travailleur.glb']; // aide-foreur et foreur (personnage.js)
      // empreinte du contenu de ces derniers : ils gardent leur nom d'une version à l'autre, et un appareil déjà
      // préparé ne reprend que ceux qui ont changé (hors-ligne.js)
      const empreintes = Object.fromEntries(autres.map((f) => [f, createHash('sha256').update(readFileSync(resolve(import.meta.dirname, 'public', f.slice(3)))).digest('hex').slice(0, 12)]));
      this.emitFile({ type: 'asset', fileName: 'beta-k7r2q9/hors-ligne.json', source: JSON.stringify({ empreinte: emp, fichiers: ['./', ...code, ...publics, ...autres], empreintes }) });
    },
  };
}

// Page Simulation, version bêta privée (adresse non publiée beta-k7r2q9/, demande de François 2026-12-12) : séparée du catalogue des équipements, compilée après le site dans le même dossier
// dist (sans le vider ni recopier public/). Chaque machine est un morceau chargé à la demande (modèle construit
// seulement quand on lance sa simulation).
export default defineConfig({
  ...base,
  define: { ...base.define, __EMPREINTE_SIM__: JSON.stringify(empreinteDossier(resolve(import.meta.dirname, 'public/beta-k7r2q9'))) },
  publicDir: false,
  plugins: [listeHorsLigne()],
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
