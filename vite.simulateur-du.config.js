import { defineConfig } from 'vite';
import { resolve, posix } from 'node:path';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { createHash } from 'node:crypto';
import base from './vite.config.js';

// Usage hors ligne (sous terre, sans réseau) : écrit simulateur-du/sw.js, le service worker de la page (source :
// src/simulateur-du/service-worker.js), avec la version du site (__VERSION__) et la liste de tout ce que la page
// charge, chaque fichier avec l'empreinte de son contenu. Liste tirée du relevé des requêtes de la page dans le
// navigateur (ordinateur et téléphone, français et anglais, fenêtres, scénarios) :
//  - les fichiers de cette passe : page, code, styles, code QR, polices woff2 (toutes les plages de caractères : le
//    navigateur ne charge que celles du texte affiché) ;
//  - public/simulateur-du/ en entier, copié par la première passe : manifeste, icônes, cuttings, travailleurs T1 et T2 et
//    gaine de ventilation des deux qualités (téléphone et ordinateur : l'appareil ne garde que la sienne, VERSIONS du
//    service worker) ;
//  - les données de la console ERIS lues dans equipment/du311-std/ : alarmes et voyants de l'écran.
function horsLigne() {
  const RACINE = import.meta.dirname;
  const empreinte = (contenu) => createHash('sha256').update(contenu).digest('hex').slice(0, 12);
  /** Fichiers d'un dossier de public/, chemins relatifs à public/. */
  const fichiersDe = (dossier) => readdirSync(resolve(RACINE, 'public', dossier), { withFileTypes: true })
    .flatMap((d) => (d.isDirectory() ? fichiersDe(`${dossier}/${d.name}`) : [`${dossier}/${d.name}`]));
  const remplacer = (texte, jeton, valeur) => {
    if (!texte.includes(jeton)) throw new Error(`service-worker.js : ${jeton} introuvable`);
    return texte.replace(jeton, () => valeur);
  };
  let liste = [];
  return {
    name: 'simulateur-du-hors-ligne',
    apply: 'build',
    enforce: 'post', // après l'écriture de la page (vite:build-html)
    generateBundle(_, bundle) {
      liste = [];
      for (const f of Object.values(bundle)) {
        // polices .woff : repli des navigateurs sans woff2, qui n'ont pas non plus de service worker
        if (f.fileName.endsWith('.woff')) continue;
        liste.push([posix.relative('simulateur-du', f.fileName), empreinte(f.type === 'chunk' ? f.code : f.source)]);
      }
      const publics = [
        ...fichiersDe('simulateur-du'),
        'equipment/du311-std/prise-en-main.json',
        ...fichiersDe('equipment/du311-std/prise-en-main').filter((p) => /\/voyant-\d+\.webp$/.test(p)),
      ];
      for (const p of publics) liste.push([posix.relative('simulateur-du', p), empreinte(readFileSync(resolve(RACINE, 'public', p)))]);
      liste.sort((a, b) => a[0].localeCompare(b[0]));
      let source = readFileSync(resolve(RACINE, 'src/simulateur-du/service-worker.js'), 'utf8');
      // fichiers en deux versions : un nom mal écrit laisserait les deux dans la liste (ou aucune) sans que rien ne le dise
      const versions = [...source.match(/^const VERSIONS = (.*);$/m)[1].matchAll(/'([^']+)'/g)].map((m) => m[1]);
      const inconnus = versions.filter((p) => !liste.some(([x]) => x === p));
      if (!versions.length || inconnus.length) throw new Error(`service-worker.js : VERSIONS cite des fichiers absents de la liste : ${inconnus.join(', ')}`);
      source = remplacer(source, '__VERSION_SW__', JSON.stringify(JSON.parse(base.define.__VERSION__)));
      source = remplacer(source, '__EMPREINTE_SW__', JSON.stringify(empreinte(JSON.stringify(liste))));
      source = remplacer(source, '__FICHIERS_SW__', `[\n${liste.map((x) => `  ${JSON.stringify(x)},`).join('\n')}\n]`);
      this.emitFile({ type: 'asset', fileName: 'simulateur-du/sw.js', source });
    },
    // Un fichier de la liste absent de dist/, ou dont le contenu écrit diffère de l'empreinte listée (greffon ou
    // version de Vite qui le transformerait après generateBundle), ferait échouer l'installation sur tous les appareils
    // et laisserait ceux déjà équipés sur l'ancienne version : le build s'arrête.
    writeBundle({ dir }) {
      const fichiers = liste.map(([p, e]) => [posix.join('simulateur-du', p), e]);
      const manquants = fichiers.filter(([p]) => !existsSync(resolve(dir, p))).map(([p]) => p);
      if (manquants.length) throw new Error(`hors ligne : fichiers absents de dist/ (lancer npm run build) : ${manquants.join(', ')}`);
      const differents = fichiers.filter(([p, e]) => empreinte(readFileSync(resolve(dir, p))) !== e).map(([p]) => p);
      if (differents.length) throw new Error(`hors ligne : contenu écrit différent de l'empreinte listée dans sw.js : ${differents.join(', ')}`);
    },
  };
}

// Simulateur d'opérateur des foreuses Sandvik DU : page distincte (simulateur-du/), compilée après le site
// dans le même dossier dist (sans le vider ni recopier public/). Même numéro de version que le site.
export default defineConfig({
  ...base,
  publicDir: false,
  plugins: [horsLigne()],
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
